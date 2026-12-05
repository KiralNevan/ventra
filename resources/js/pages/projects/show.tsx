import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type ProjectDetail, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarDays, Copy, ExternalLink, MapPin, RefreshCw, Trash2, User } from 'lucide-react';
import { useState } from 'react';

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

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
        case 'ACTIVE':
            return 'default';
        case 'COMPLETED':
            return 'outline';
        case 'CANCELLED':
            return 'destructive';
        default:
            return 'secondary';
    }
}

export default function ProjectShow({ project }: { project: ProjectDetail }) {
    const { flash } = usePage<SharedData>().props;
    const [copied, setCopied] = useState<string | null>(null);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Proyek', href: '/projects' },
        { title: project.title, href: `/projects/${project.id}` },
    ];

    const copy = async (value: string, key: string) => {
        await navigator.clipboard.writeText(value);
        setCopied(key);
        window.setTimeout(() => setCopied(null), 2000);
    };

    const rotate = () => {
        if (confirm('Link lama akan berhenti berfungsi. Lanjutkan?')) {
            router.post(route('projects.tokens.rotate', { project: project.id }));
        }
    };

    const destroy = () => {
        if (confirm('Arsipkan proyek ini? Data tidak langsung terhapus.')) {
            router.delete(route('projects.destroy', { project: project.id }));
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={project.title} />

            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
                        <Link href={route('projects.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                    </Button>
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">{project.title}</h1>
                                <Badge variant={statusVariant(project.status)}>{project.status_label}</Badge>
                            </div>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {project.client_name} ·{' '}
                                {project.event_date ? dateFormatter.format(new Date(project.event_date)) : 'Tanggal belum diisi'}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={rotate}>
                                <RefreshCw className="size-4" />
                                Perbarui Link
                            </Button>
                            <Button variant="destructive" onClick={destroy}>
                                <Trash2 className="size-4" />
                                Arsipkan
                            </Button>
                        </div>
                    </div>
                </div>

                {flash.success && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}

                {(flash.client_url || flash.rundown_url) && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Link Akses</CardTitle>
                            <CardDescription>Salin sekarang. Link ini hanya ditampilkan sekali setelah dibuat/diperbarui.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {flash.client_url && (
                                <div className="flex flex-col gap-2 rounded-md border p-3 md:flex-row md:items-center md:justify-between">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Portal Klien</p>
                                        <p className="text-muted-foreground truncate text-xs">{flash.client_url}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => copy(flash.client_url!, 'client')}>
                                            <Copy className="size-4" />
                                            {copied === 'client' ? 'Tersalin' : 'Salin'}
                                        </Button>
                                        <Button size="sm" asChild>
                                            <a href={flash.client_url} target="_blank" rel="noreferrer">
                                                <ExternalLink className="size-4" />
                                                Buka
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            )}
                            {flash.rundown_url && (
                                <div className="flex flex-col gap-2 rounded-md border p-3 md:flex-row md:items-center md:justify-between">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Live Rundown (Vendor)</p>
                                        <p className="text-muted-foreground truncate text-xs">{flash.rundown_url}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => copy(flash.rundown_url!, 'rundown')}>
                                            <Copy className="size-4" />
                                            {copied === 'rundown' ? 'Tersalin' : 'Salin'}
                                        </Button>
                                        <Button size="sm" asChild>
                                            <a href={flash.rundown_url} target="_blank" rel="noreferrer">
                                                <ExternalLink className="size-4" />
                                                Buka
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Detail Acara</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-start gap-3">
                                <CalendarDays className="text-muted-foreground mt-0.5 size-4" />
                                <div>
                                    <p className="text-muted-foreground text-xs">Tanggal</p>
                                    <p>{project.event_date ? dateFormatter.format(new Date(project.event_date)) : '-'}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <MapPin className="text-muted-foreground mt-0.5 size-4" />
                                <div>
                                    <p className="text-muted-foreground text-xs">Venue</p>
                                    <p>{project.venue || '-'}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <User className="text-muted-foreground mt-0.5 size-4" />
                                <div>
                                    <p className="text-muted-foreground text-xs">Klien</p>
                                    <p>
                                        {project.client_name} · {project.client_phone}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Ringkasan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Nilai kontrak</span>
                                <span className="font-medium">{currency.format(project.contract_value)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Portal PIN</span>
                                <span>{project.has_portal_pin ? 'Aktif' : 'Tidak aktif'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Link kedaluwarsa</span>
                                <span>{project.token_expires_at ? dateFormatter.format(new Date(project.token_expires_at)) : '-'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Versi</span>
                                <span>v{project.version}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {project.description && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Catatan Internal</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground text-sm whitespace-pre-line">{project.description}</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
