import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    project,
    items: initialItems,
    broadcast: initialBroadcast,
}: {
    token: string;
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
        const cacheKey = `rundown:${token}`;

        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed.items)) setItems(parsed.items);
                if (parsed.broadcast !== undefined) setBroadcast(parsed.broadcast);
            }
        } catch {
            // ignore corrupt cache
        }

        let active = true;

        const load = async () => {
            try {
                const response = await fetch(route('rundown.snapshot', { token }), {
                    headers: { Accept: 'application/json' },
                });

                if (!response.ok) throw new Error('Snapshot failed');

                const data = await response.json();
                if (!active) return;

                setItems(data.items);
                setBroadcast(data.broadcast);
                setOffline(false);
                localStorage.setItem(cacheKey, JSON.stringify({ items: data.items, broadcast: data.broadcast, version: data.version }));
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
    }, [token]);

    return (
        <div className="bg-muted/30 min-h-screen">
            <Head title={`Rundown ${project.title}`} />

            <header className="bg-background border-b">
                <div className="mx-auto flex max-w-3xl items-center justify-between p-4 md:p-6">
                    <div>
                        <p className="text-muted-foreground text-xs tracking-wide uppercase">Live Rundown</p>
                        <h1 className="text-xl font-semibold">{project.title}</h1>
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

                <p className="text-muted-foreground text-center text-xs">Powered by Ventra</p>
            </main>
        </div>
    );
}
