import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Head } from '@inertiajs/react';
import { CalendarDays, MapPin } from 'lucide-react';

interface PortalProject {
    title: string;
    client_name: string;
    event_date: string | null;
    venue: string | null;
    contract_value: number;
    status: string;
    status_label: string;
    timezone: string;
}

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function PortalShow({ project }: { project: PortalProject }) {
    return (
        <div className="bg-muted/30 min-h-screen">
            <Head title={`Portal ${project.title}`} />

            <header className="bg-background border-b">
                <div className="mx-auto flex max-w-3xl items-center justify-between p-4 md:p-6">
                    <div>
                        <p className="text-muted-foreground text-xs tracking-wide uppercase">Portal Klien</p>
                        <h1 className="text-xl font-semibold">{project.title}</h1>
                    </div>
                    <Badge variant={project.status === 'CANCELLED' ? 'destructive' : 'default'}>{project.status_label}</Badge>
                </div>
            </header>

            <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4 md:p-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Ringkasan Acara</CardTitle>
                        <CardDescription>Informasi utama acara Anda.</CardDescription>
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
                        <div>
                            <p className="text-muted-foreground text-xs">Nama Klien</p>
                            <p className="text-sm">{project.client_name}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-xs">Nilai Kontrak</p>
                            <p className="text-sm font-medium">{currency.format(project.contract_value)}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Brief & Pembayaran</CardTitle>
                        <CardDescription>Fitur brief, change request, dan termin akan tampil di sini.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            Saat ini portal masih dalam tahap awal. Hubungi EO Anda untuk detail brief dan pembayaran.
                        </p>
                    </CardContent>
                </Card>

                <p className="text-muted-foreground text-center text-xs">Powered by Ventra</p>
            </main>
        </div>
    );
}
