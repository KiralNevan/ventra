import http from 'node:http';
import crypto from 'node:crypto';

const base = process.env.GATEWAY_URL ?? 'http://127.0.0.1:8081';
const secret = process.env.REALTIME_SECRET ?? 'dev-realtime-secret';
const projectId = process.env.PROJECT_ID ?? 'load-test';
const connections = Number(process.env.CONNECTIONS ?? 100);
const timeoutMs = Number(process.env.TIMEOUT_MS ?? 15000);

function base64url(value) {
    return Buffer.from(value).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function token() {
    const payload = base64url(JSON.stringify({ project_id: projectId, exp: Math.floor(Date.now() / 1000) + 300 }));
    const signature = crypto.createHmac('sha256', secret).update(payload).digest();
    return `${payload}.${base64url(signature)}`;
}

function get(path) {
    const url = new URL(path, base);

    return new Promise((resolve, reject) => {
        const request = http.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`HTTP ${response.statusCode}`));
                return;
            }

            resolve({ request, response });
        });

        request.on('error', reject);
    });
}

const tokenValue = token();
const clients = [];
let connected = 0;
let snapshots = 0;
let failed = 0;

const allConnected = new Promise((resolve, reject) => {
    const deadline = setTimeout(() => reject(new Error(`Only ${connected}/${connections} SSE clients connected`)), timeoutMs);

    for (let index = 0; index < connections; index += 1) {
        get(`/stream/${projectId}?token=${encodeURIComponent(tokenValue)}`)
            .then(({ request, response }) => {
                clients.push(request);
                response.setEncoding('utf8');
                let buffer = '';
                let sawConnected = false;
                let sawSnapshot = false;

                response.on('data', (chunk) => {
                    buffer += chunk;

                    if (!sawConnected && buffer.includes('event: connected')) {
                        sawConnected = true;
                        connected += 1;

                        if (connected === connections) {
                            clearTimeout(deadline);
                            resolve();
                        }
                    }

                    if (!sawSnapshot && buffer.includes('event: snapshot')) {
                        sawSnapshot = true;
                        snapshots += 1;
                    }
                });
            })
            .catch(() => {
                failed += 1;
            });
    }
});

try {
    await allConnected;
    console.log(`connected: ${connected}/${connections} (failed: ${failed})`);

    const payload = JSON.stringify({
        project_id: projectId,
        event: 'snapshot',
        data: { version: 1, items: [], broadcast: null },
    });

    const publish = await fetch(`${base}/publish`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'x-realtime-secret': secret,
        },
        body: payload,
    });

    if (!publish.ok) {
        throw new Error(`Publish failed: ${publish.status}`);
    }

    const started = Date.now();

    while (snapshots < connections && Date.now() - started < timeoutMs) {
        await new Promise((resolve) => setTimeout(resolve, 25));
    }

    console.log(`snapshot received: ${snapshots}/${connections} in ${Date.now() - started}ms`);

    if (snapshots < connections) {
        process.exitCode = 1;
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    for (const client of clients) {
        client.destroy();
    }
}
