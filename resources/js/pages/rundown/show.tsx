import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Head } from '@inertiajs/react';
import { CalendarDays, MapPin } from 'lucide-react';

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

export default function RundownShow({ project, items }: { project: RundownProject; items: unknown[] }) {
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
                            <p className="text-muted-foreground text-sm">{items.length} sesi tersedia.</p>
                        )}
                    </CardContent>
                </Card>

                <p className="text-muted-foreground text-center text-xs">Powered by Ventra</p>
            </main>
        </div>
    );
}
