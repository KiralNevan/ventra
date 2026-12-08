import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { loadRundownCache, saveRundownCache } from '@/lib/rundown-cache';
import { type RundownItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CalendarDays, Lock, MapPin, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface RundownProject {
    title: string;
    event_date: string | null;
    venue: string | null;
    status: string;
    status_label: string;
    timezone: string;
}

interface Broadcast {
    id: string;
    message: string;
    severity: string;
    created_at: string | null;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function RundownShow({
    token,
    snapshot_url: snapshotUrl,
    stream_url: streamUrl,
    organization,
    project,
    items: initialItems,
    broadcast: initialBroadcast,
}: {
    token: string;
    snapshot_url: string;
    stream_url: string | null;
    organization: { name: string; logo_url: string | null; white_label: boolean } | null;
    project: RundownProject;
    items: RundownItem[];
    broadcast: Broadcast | null;
}) {
    const [items, setItems] = useState<RundownItem[]>(initialItems);
    const [broadcast, setBroadcast] = useState<Broadcast | null>(initialBroadcast);
    const [offline, setOffline] = useState(false);
    const [roleFilter, setRoleFilter] = useState('ALL');

    const roles = Array.from(new Set(items.flatMap((item) => item.target_roles))).sort();
    const visibleItems = roleFilter === 'ALL' ? items : items.filter((item) => item.target_roles.includes(roleFilter));

    useEffect(() => {
        let active = true;

        const hydrate = async () => {
            const cached = await loadRundownCache<{ items: RundownItem[]; broadcast: Broadcast | null; version?: number }>(token);

            if (!active || !cached) {
                return;
            }

            if (Array.isArray(cached.items)) setItems(cached.items);
            if (cached.broadcast !== undefined) setBroadcast(cached.broadcast);
        };

        hydrate();

        const load = async () => {
            try {
                const response = await fetch(snapshotUrl, {
                    headers: { Accept: 'application/json' },
                });

                if (!response.ok) throw new Error('Snapshot failed');

                const data = await response.json();
                if (!active) return;

                setItems(data.items);
                setBroadcast(data.broadcast);
                setOffline(false);
                void saveRundownCache(token, { items: data.items, broadcast: data.broadcast, version: data.version });
            } catch {
                if (active) setOffline(true);
            }
        };

        load();
        const interval = window.setInterval(load, 5000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [token, snapshotUrl]);

    useEffect(() => {
        if (!streamUrl || typeof EventSource === 'undefined') {
            return;
        }

        const source = new EventSource(streamUrl);
        const onSnapshot = (event: MessageEvent<string>) => {
            try {
                const data = JSON.parse(event.data) as { items: RundownItem[]; broadcast: Broadcast | null; version: number };
                setItems(data.items);
                setBroadcast(data.broadcast);
                setOffline(false);
                void saveRundownCache(token, data);
            } catch {
                // Ignore malformed events; polling remains the fallback.
            }
        };

        source.addEventListener('snapshot', onSnapshot as EventListener);
        source.onerror = () => setOffline(true);

        return () => {
            source.removeEventListener('snapshot', onSnapshot as EventListener);
            source.close();
        };
    }, [streamUrl, token]);

    return (
        <div className="bg-muted/30 min-h-screen">
            <Head title={`Rundown ${project.title}`} />

            <header className="bg-background border-b">
                <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 p-4 md:p-6">
                    <div className="flex min-w-0 items-center gap-3">
                        {organization?.logo_url && (
                            <img
                                src={organization.logo_url}
                                alt={organization.name}
                                className="max-h-10 max-w-10 shrink-0 rounded-lg object-contain"
                            />
                        )}
                        <div className="min-w-0">
                            <p className="text-muted-foreground truncate text-xs tracking-wide uppercase">
                                {organization?.white_label ? organization.name : 'Live Rundown'}
                            </p>
                            <h1 className="truncate text-xl font-semibold">{project.title}</h1>
                        </div>
                    </div>
                    <Badge variant={project.status === 'CANCELLED' ? 'destructive' : 'default'}>{project.status_label}</Badge>
                </div>
            </header>

            <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4 md:p-6">
                {offline && (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        <WifiOff className="size-4" />
                        Mode offline — menampilkan jadwal terakhir. Akan sinkron saat sinyal kembali.
                    </div>
                )}

                {broadcast && (
                    <div
                        className={`rounded-lg border p-3 text-sm ${
                            broadcast.severity === 'danger'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : broadcast.severity === 'warning'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-sky-200 bg-sky-50 text-sky-800'
                        }`}
                    >
                        {broadcast.message}
                    </div>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Informasi Acara</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <div className="flex items-start gap-3">
                            <CalendarDays className="text-muted-foreground mt-0.5 size-4" />
                            <div>
                                <p className="text-muted-foreground text-xs">Tanggal</p>
                                <p className="text-sm">{project.event_date ? dateFormatter.format(new Date(project.event_date)) : '-'}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <MapPin className="text-muted-foreground mt-0.5 size-4" />
                            <div>
                                <p className="text-muted-foreground text-xs">Venue</p>
                                <p className="text-sm">{project.venue || '-'}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Jadwal</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-3 flex items-center gap-2">
                            <span className="text-muted-foreground text-xs">Filter peran:</span>
                            <select
                                value={roleFilter}
                                onChange={(event) => setRoleFilter(event.target.value)}
                                className="border-input bg-background flex h-8 rounded-md border px-2 text-sm"
                            >
                                <option value="ALL">Semua</option>
                                {roles.map((role) => (
                                    <option key={role} value={role}>
                                        {role}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {items.length === 0 ? (
                            <p className="text-muted-foreground text-sm">
                                Rundown belum disusun. Halaman ini akan menampilkan jadwal live pada Hari-H.
                            </p>
                        ) : visibleItems.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Tidak ada sesi untuk peran ini.</p>
                        ) : (
                            <div className="divide-y">
                                {visibleItems.map((item) => (
                                    <div key={item.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="flex gap-3">
                                            <span className="text-muted-foreground w-24 shrink-0 text-sm tabular-nums">
                                                {item.start}–{item.end}
                                            </span>
                                            <div>
                                                <p className="text-sm font-medium">
                                                    {item.session_name}
                                                    {item.fixed_anchor && (
                                                        <Badge variant="outline" className="ml-2 align-middle">
                                                            <Lock className="mr-1 size-3" />
                                                            Fixed
                                                        </Badge>
                                                    )}
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {item.target_roles.map((role) => (
                                                        <Badge key={role} variant="secondary" className="text-[10px]">
                                                            {role}
                                                        </Badge>
                                                    ))}
                                                </div>
                                                {item.notes && <p className="text-muted-foreground mt-1 text-xs">{item.notes}</p>}
                                            </div>
                                        </div>
                                        <Badge variant="outline">{item.item_status}</Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <p className="text-muted-foreground text-center text-xs">Powered by Ravlo</p>
            </main>
        </div>
    );
}
