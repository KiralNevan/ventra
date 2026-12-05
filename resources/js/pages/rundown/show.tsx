import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { type RundownItem } from '@/types';
import { Head } from '@inertiajs/react';
import { CalendarDays, Lock, MapPin } from 'lucide-react';

interface RundownProject {
    title: string;
    event_date: string | null;
    venue: string | null;
    status: string;
    status_label: string;
    timezone: string;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function RundownShow({ project, items }: { project: RundownProject; items: RundownItem[] }) {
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
                        {items.length === 0 ? (
                            <p className="text-muted-foreground text-sm">
                                Rundown belum disusun. Halaman ini akan menampilkan jadwal live pada Hari-H.
                            </p>
                        ) : (
                            <div className="divide-y">
                                {items.map((item) => (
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
