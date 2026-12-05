import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type ProjectDetail, type ProjectFile, type RundownItem, type SharedData, type SourceProject } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarDays,
    Clock,
    Copy,
    Download,
    ExternalLink,
    FileText,
    Image,
    Lock,
    MapPin,
    RefreshCw,
    Trash2,
    Upload,
    User,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';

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

export default function ProjectShow({
    project,
    files,
    rundownItems,
    sourceProjects,
}: {
    project: ProjectDetail;
    files: ProjectFile[];
    rundownItems: RundownItem[];
    sourceProjects: SourceProject[];
}) {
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

                <Card>
                    <CardHeader>
                        <CardTitle>Dokumen Proyek</CardTitle>
                        <CardDescription>Kontrak dan moodboard. File disimpan privat dan diakses lewat signed URL.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <FileUploadCard
                                projectId={project.id}
                                category="contract"
                                title="Kontrak"
                                description="PDF kontrak yang sudah ditandatangani."
                                accept="application/pdf"
                            />
                            <FileUploadCard
                                projectId={project.id}
                                category="moodboard"
                                title="Moodboard"
                                description="JPG, PNG, atau WebP."
                                accept="image/jpeg,image/png,image/webp"
                            />
                        </div>
                        <FileList projectId={project.id} files={files} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Rundown</CardTitle>
                        <CardDescription>Import dari CSV atau salin dari acara sebelumnya.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <RundownImportForm projectId={project.id} />
                        <RundownCopyForm projectId={project.id} sourceProjects={sourceProjects} />
                        <RundownList items={rundownItems} />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

function FileUploadCard({
    projectId,
    category,
    title,
    description,
    accept,
}: {
    projectId: string;
    category: 'contract' | 'moodboard';
    title: string;
    description: string;
    accept: string;
}) {
    const { data, setData, post, processing, errors, reset } = useForm<{ file: File | null; category: string }>({
        file: null,
        category,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();

        post(route('projects.files.store', { project: projectId }), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="space-y-2 rounded-lg border p-4">
            <p className="text-sm font-medium">{title}</p>
            <p className="text-muted-foreground text-xs">{description}</p>
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
                <Input type="file" accept={accept} onChange={(event) => setData('file', event.target.files?.[0] ?? null)} className="text-sm" />
                <Button type="submit" size="sm" disabled={processing || !data.file}>
                    <Upload className="size-4" />
                    {processing ? 'Mengunggah...' : 'Upload'}
                </Button>
            </form>
            {errors.file && <p className="text-destructive text-sm">{errors.file}</p>}
        </div>
    );
}

function FileList({ projectId, files }: { projectId: string; files: ProjectFile[] }) {
    if (files.length === 0) {
        return <p className="text-muted-foreground text-sm">Belum ada dokumen yang diunggah.</p>;
    }

    return (
        <div className="divide-y">
            {files.map((file) => (
                <div key={file.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="bg-muted flex size-9 items-center justify-center rounded-md">
                            {file.mime_type?.startsWith('image/') ? <Image className="size-4" /> : <FileText className="size-4" />}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{file.name}</p>
                            <p className="text-muted-foreground text-xs">
                                {file.category === 'contract' ? 'Kontrak' : 'Moodboard'} · {formatBytes(file.size)}
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-1">
                        <Button asChild size="icon" variant="ghost">
                            <a href={file.url} title="Download">
                                <Download className="size-4" />
                            </a>
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            title="Hapus"
                            onClick={() => {
                                if (confirm('Hapus dokumen ini?')) {
                                    router.delete(route('projects.files.destroy', { project: projectId, file: file.id }), {
                                        preserveScroll: true,
                                    });
                                }
                            }}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}

function RundownImportForm({ projectId }: { projectId: string }) {
    const { data, setData, post, processing, errors, reset } = useForm<{ file: File | null }>({ file: null });

    const submit = (event: FormEvent) => {
        event.preventDefault();

        post(route('projects.rundown.import', { project: projectId }), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="space-y-2 rounded-lg border p-4">
            <p className="text-sm font-medium">Import CSV</p>
            <p className="text-muted-foreground text-xs">
                Header: <code>order,session,start,end,roles,notes</code>. Jam format <code>HH:MM</code>. Roles dipisahkan koma.{' '}
                <a href="/sample_rundown.csv" download className="text-primary underline underline-offset-2">
                    Download template
                </a>
            </p>
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
                <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) => setData('file', event.target.files?.[0] ?? null)}
                    className="text-sm"
                />
                <Button type="submit" size="sm" disabled={processing || !data.file}>
                    <Upload className="size-4" />
                    {processing ? 'Mengimpor...' : 'Import'}
                </Button>
            </form>
            {errors.file && <p className="text-destructive text-sm">{errors.file}</p>}
        </div>
    );
}

function RundownCopyForm({ projectId, sourceProjects }: { projectId: string; sourceProjects: SourceProject[] }) {
    const { data, setData, post, processing } = useForm<{ source_project_id: string }>({ source_project_id: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.rundown.copy', { project: projectId }), { preserveScroll: true });
    };

    if (sourceProjects.length === 0) {
        return <p className="text-muted-foreground text-sm">Belum ada proyek lain untuk dijadikan sumber rundown.</p>;
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
                <Label htmlFor="source_project_id">Salin dari acara sebelumnya</Label>
                <select
                    id="source_project_id"
                    value={data.source_project_id}
                    onChange={(event) => setData('source_project_id', event.target.value)}
                    className="border-input bg-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-hidden"
                >
                    <option value="">Pilih acara...</option>
                    {sourceProjects.map((source) => (
                        <option key={source.id} value={source.id}>
                            {source.title} {source.event_date ? `(${source.event_date})` : ''}
                        </option>
                    ))}
                </select>
            </div>
            <Button type="submit" size="sm" disabled={processing || data.source_project_id === ''}>
                <Copy className="size-4" />
                Salin
            </Button>
        </form>
    );
}

function RundownList({ items }: { items: RundownItem[] }) {
    if (items.length === 0) {
        return <p className="text-muted-foreground text-sm">Rundown belum disusun. Import CSV atau salin dari acara sebelumnya.</p>;
    }

    return (
        <div className="divide-y rounded-lg border">
            {items.map((item) => (
                <div key={item.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex gap-3">
                        <div className="text-muted-foreground flex w-24 shrink-0 items-center gap-1 text-sm tabular-nums">
                            <Clock className="size-3.5" />
                            {item.start}–{item.end}
                        </div>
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
    );
}

function formatBytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
