# Ventra Realtime Gateway

Rust/axum SSE gateway for live rundown updates.

It subscribes to Redis `ventra:events` and fans out snapshot events to connected
vendors. Laravel keeps the 5-second polling fallback, so a gateway outage never
takes the rundown page down.

## Why Rust

The PHP SSE fallback is intentionally simple and holds a PHP worker per
connection. At 50 concurrent events × 100 vendors, polling/SSE needs a separate
process. This gateway is that process.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /health` | Health + Redis/subscriber status |
| `GET /stream/{project_id}?token=...` | SSE stream for one project |
| `POST /publish` | Dev-only publisher when `REDIS_URL` is empty |

SSE events use the same shape as the Laravel snapshot:

```text
event: snapshot
id: 12
data: {"version":12,"items":[...],"broadcast":null}
```

`connected` is sent immediately. A comment heartbeat is sent every 15 seconds.

## Token contract

Laravel's `RealtimeTokenService` creates a short-lived HMAC token:

```text
base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, REALTIME_SECRET))
payload = {"project_id":"...","exp":1760000000}
```

The gateway verifies the signature, expiry, and that the token's `project_id`
matches the URL. Set `REALTIME_SECRET` to the same value in Laravel and here.

## Run locally

```bash
cd rust-gateway
cp .env.example .env
cargo run
```

Without Redis, the gateway runs in dev mode and you can publish an event:

```bash
curl -X POST http://127.0.0.1:8081/publish \
  -H "content-type: application/json" \
  -H "x-realtime-secret: dev-realtime-secret" \
  -d '{"project_id":"project-1","event":"snapshot","data":{"version":2,"items":[]}}'
```

Then point an SSE client at `/stream/project-1?token=...`.

With Redis:

```bash
docker run --rm -p 6379:6379 redis:7
REDIS_URL=redis://127.0.0.1:6379 cargo run
```

Laravel publishes to Redis only when `REALTIME_RUST_ENABLED=true`.

## Laravel wiring

```env
REALTIME_DRIVER=rust
REALTIME_RUST_ENABLED=true
REALTIME_RUST_URL=http://127.0.0.1:8081
REALTIME_SECRET=dev-realtime-secret
```

`REALTIME_DRIVER=rust` makes the rundown page connect to this gateway. If the
gateway is down, the page's 5-second snapshot polling still works.

## Production notes

- Run one or more gateway replicas behind a load balancer; Redis fan-out works
  across replicas.
- Use a strong `REALTIME_SECRET` (32+ random bytes) and the same value in both
  services.
- Set `REALTIME_CORS_ORIGIN` to the exact web origin.
- The gateway does not replay missed events from `Last-Event-ID`; clients poll
  the Laravel snapshot endpoint as the recovery path. Add a Redis stream if
  replay is required later.
- `POST /publish` is a development helper. Keep it private at the edge (or
  remove it) in production; Redis is the production ingress.

## Verify

```bash
cargo test
cargo build --release
```
