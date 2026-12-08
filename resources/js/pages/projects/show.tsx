import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import {
    type BreadcrumbItem,
    type BriefData,
    type ChangeRequestData,
    type CrewAssignmentData,
    type CrewMemberData,
    type ExpenseData,
    type PaymentTermData,
    type PlanUsage,
    type ProfitData,
    type ProjectDetail,
    type ProjectFile,
    type RundownItem,
    type SharedData,
    type SourceProject,
} from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Copy,
    Download,
    ExternalLink,
    FileText,
    Image,
    ListOrdered,
    Lock,
    MapPin,
    Pencil,
    Plus,
    QrCode,
    RefreshCw,
    Trash2,
    Upload,
    User,
    Users,
    Wallet,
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
    brief,
    terms,
    changeRequests,
    crewMembers,
    crewAssignments,
    expenses,
    profit,
    canManage,
    quota,
}: {
    project: ProjectDetail;
    files: ProjectFile[];
    rundownItems: RundownItem[];
    sourceProjects: SourceProject[];
    brief: BriefData | null;
    terms: PaymentTermData[];
    changeRequests: ChangeRequestData[];
    crewMembers: CrewMemberData[];
    crewAssignments: CrewAssignmentData[];
    expenses: ExpenseData[];
    profit: ProfitData;
    canManage: boolean;
    quota: PlanUsage | null;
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
                    <div className="flex flex-col gap-4">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{project.title}</h1>
                                <Badge variant={statusVariant(project.status)}>{project.status_label}</Badge>
                            </div>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {project.client_name} ·{' '}
                                {project.event_date ? dateFormatter.format(new Date(project.event_date)) : 'Tanggal belum diisi'}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild variant="outline">
                                <Link href={route('projects.rundown.control', { project: project.id })}>
                                    <ListOrdered className="size-4" />
                                    Kontrol Rundown
                                </Link>
                            </Button>
                            {canManage && (
                                <>
                                    <Button variant="outline" asChild>
                                        <a href={route('projects.qr.rundown', { project: project.id })} target="_blank" rel="noreferrer">
                                            <QrCode className="size-4" />
                                            QR Rundown
                                        </a>
                                    </Button>
                                    {project.status !== 'COMPLETED' && (
                                        <Button variant="outline" onClick={() => router.post(route('projects.complete', { project: project.id }))}>
                                            <CheckCircle2 className="size-4" />
                                            Tandai Selesai
                                        </Button>
                                    )}
                                    <Button variant="outline" onClick={rotate}>
                                        <RefreshCw className="size-4" />
                                        Perbarui Link
                                    </Button>
                                    <Button variant="destructive" onClick={destroy}>
                                        <Trash2 className="size-4" />
                                        Arsipkan
                                    </Button>
                                </>
                            )}
                        </div>
                        {canManage && project.rundown_qr_expires_at && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                QR rundown berlaku sampai {dateFormatter.format(new Date(project.rundown_qr_expires_at))}.
                            </p>
                        )}
                    </div>
                </div>

                {flash.success && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}

                {flash.error && (
                    <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">
                        {flash.error}
                        {flash.upgrade_url && (
                            <Link href={flash.upgrade_url} className="ml-2 font-semibold underline">
                                Buka tagihan
                            </Link>
                        )}
                    </div>
                )}

                {quota && !quota.plan.is_pro && quota.remaining === 0 && project.status !== 'ACTIVE' && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                        <p className="font-medium">Kuota paket Starter sudah terpakai.</p>
                        <p className="mt-1 text-amber-800">
                            Aktifkan acara ini dengan Pay-Per-Event {currency.format(59000)}, atau upgrade ke Pro untuk proyek aktif tanpa batas.
                        </p>
                        <Link href={route('billing.index', { project: project.id })} className="mt-2 inline-block font-semibold underline">
                            Buka tagihan
                        </Link>
                    </div>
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

                    {canManage && (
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
                    )}
                </div>

                {canManage && project.description && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Catatan Internal</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground text-sm whitespace-pre-line">{project.description}</p>
                        </CardContent>
                    </Card>
                )}

                {canManage && (
                    <>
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

                        <TermsCard projectId={project.id} terms={terms} />

                        <ChangeRequestsCard projectId={project.id} changeRequests={changeRequests} />

                        <ProfitCard profit={profit} />

                        <CrewCard projectId={project.id} crewMembers={crewMembers} crewAssignments={crewAssignments} />

                        <ExpensesCard projectId={project.id} expenses={expenses} />
                    </>
                )}

                <BriefCard projectId={project.id} brief={brief} canManage={canManage} />

                <Card>
                    <CardHeader>
                        <CardTitle>Rundown</CardTitle>
                        <CardDescription>Import dari CSV atau salin dari acara sebelumnya.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <RundownImportForm projectId={project.id} />
                        <RundownCopyForm projectId={project.id} sourceProjects={sourceProjects} />
                        <RundownList projectId={project.id} items={rundownItems} canManage={canManage} />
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
            <p className="text-sm font-medium">Import Rundown</p>
            <p className="text-muted-foreground text-xs">
                Format CSV atau Excel (.xlsx). Header: <code>order,session,start,end,roles,notes</code>. Jam format <code>HH:MM</code>. Roles
                dipisahkan koma.{' '}
                <a href="/sample_rundown.csv" download className="text-primary underline underline-offset-2">
                    Download template
                </a>
            </p>
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
                <Input
                    type="file"
                    accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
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

function RundownList({ projectId, items, canManage }: { projectId: string; items: RundownItem[]; canManage: boolean }) {
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const move = (index: number, direction: number) => {
        const target = index + direction;

        if (target < 0 || target >= items.length) {
            return;
        }

        const ids = items.map((item) => item.id);
        [ids[index], ids[target]] = [ids[target], ids[index]];

        router.post(route('projects.rundown.reorder', { project: projectId }), { ids }, { preserveScroll: true });
    };

    const remove = (item: RundownItem) => {
        if (confirm(`Hapus sesi "${item.session_name}"?`)) {
            router.delete(route('projects.rundown.items.destroy', { project: projectId, item: item.id }), { preserveScroll: true });
        }
    };

    return (
        <div className="space-y-3">
            {canManage && (
                <div className="flex justify-end">
                    <Button size="sm" variant={adding ? 'outline' : 'default'} onClick={() => setAdding(!adding)}>
                        {adding ? (
                            'Tutup'
                        ) : (
                            <>
                                <Plus className="size-4" /> Tambah sesi
                            </>
                        )}
                    </Button>
                </div>
            )}

            {adding && <RundownForm projectId={projectId} onDone={() => setAdding(false)} />}

            {items.length === 0 ? (
                <p className="text-muted-foreground text-sm">Rundown belum disusun. Tambah sesi, import CSV, atau salin dari acara sebelumnya.</p>
            ) : (
                <div className="divide-y rounded-lg border">
                    {items.map((item, index) => (
                        <div key={item.id}>
                            <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:justify-between">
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
                                <div className="flex items-center gap-1">
                                    <Badge variant="outline">{item.item_status}</Badge>
                                    {canManage && (
                                        <>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                disabled={index === 0}
                                                onClick={() => move(index, -1)}
                                                title="Naikkan"
                                            >
                                                <ChevronUp className="size-4" />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                disabled={index === items.length - 1}
                                                onClick={() => move(index, 1)}
                                                title="Turunkan"
                                            >
                                                <ChevronDown className="size-4" />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                onClick={() => setEditingId(editingId === item.id ? null : item.id)}
                                                title="Edit"
                                            >
                                                <Pencil className="size-4" />
                                            </Button>
                                            <Button size="icon" variant="ghost" onClick={() => remove(item)} title="Hapus">
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                            {editingId === item.id && (
                                <div className="bg-muted/30 border-t p-3">
                                    <RundownForm projectId={projectId} item={item} onDone={() => setEditingId(null)} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function RundownForm({ projectId, item, onDone }: { projectId: string; item?: RundownItem; onDone: () => void }) {
    const { data, setData, post, patch, processing, errors, reset } = useForm({
        session_name: item?.session_name ?? '',
        start: item?.start ?? '09:00',
        end: item?.end ?? '10:00',
        target_roles: item?.target_roles.join(', ') ?? 'ALL',
        fixed_anchor: item?.fixed_anchor ?? false,
        notes: item?.notes ?? '',
        item_status: item?.item_status ?? 'PENDING',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                if (!item) {
                    reset();
                }
                onDone();
            },
        };

        if (item) {
            patch(route('projects.rundown.items.update', { project: projectId, item: item.id }), options);
        } else {
            post(route('projects.rundown.items.store', { project: projectId }), options);
        }
    };

    return (
        <form onSubmit={submit} className="bg-background space-y-3 rounded-lg border p-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`session-${item?.id ?? 'new'}`}>Nama sesi</Label>
                    <Input
                        id={`session-${item?.id ?? 'new'}`}
                        value={data.session_name}
                        onChange={(event) => setData('session_name', event.target.value)}
                        placeholder="Akad Nikah"
                    />
                    {errors.session_name && <p className="text-destructive text-xs">{errors.session_name}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor={`start-${item?.id ?? 'new'}`}>Mulai</Label>
                    <Input
                        id={`start-${item?.id ?? 'new'}`}
                        type="time"
                        value={data.start}
                        onChange={(event) => setData('start', event.target.value)}
                    />
                    {errors.start && <p className="text-destructive text-xs">{errors.start}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor={`end-${item?.id ?? 'new'}`}>Selesai</Label>
                    <Input id={`end-${item?.id ?? 'new'}`} type="time" value={data.end} onChange={(event) => setData('end', event.target.value)} />
                    {errors.end && <p className="text-destructive text-xs">{errors.end}</p>}
                </div>
                <div className="space-y-1">
                    <Label htmlFor={`roles-${item?.id ?? 'new'}`}>Role</Label>
                    <Input
                        id={`roles-${item?.id ?? 'new'}`}
                        value={data.target_roles}
                        onChange={(event) => setData('target_roles', event.target.value)}
                        placeholder="MC, Sound, ALL"
                    />
                </div>
                <div className="space-y-1">
                    <Label htmlFor={`status-${item?.id ?? 'new'}`}>Status</Label>
                    <select
                        id={`status-${item?.id ?? 'new'}`}
                        value={data.item_status}
                        onChange={(event) => setData('item_status', event.target.value)}
                        className="border-input bg-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-hidden"
                    >
                        <option value="PENDING">Menunggu</option>
                        <option value="IN_PROGRESS">Berjalan</option>
                        <option value="DONE">Selesai</option>
                    </select>
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                    <Checkbox checked={data.fixed_anchor} onCheckedChange={(checked) => setData('fixed_anchor', checked === true)} />
                    <Label>Fixed anchor — sesi ini tidak ikut bergeser</Label>
                </div>
                <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`notes-${item?.id ?? 'new'}`}>Catatan internal</Label>
                    <textarea
                        id={`notes-${item?.id ?? 'new'}`}
                        value={data.notes}
                        onChange={(event) => setData('notes', event.target.value)}
                        rows={2}
                        className="border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                    />
                </div>
            </div>
            <Button type="submit" size="sm" disabled={processing}>
                {item ? 'Simpan perubahan' : 'Tambah sesi'}
            </Button>
        </form>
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

function BriefCard({ projectId, brief, canManage }: { projectId: string; brief: BriefData | null; canManage: boolean }) {
    const { data, setData, put, processing, errors } = useForm({
        content: brief?.content ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        put(route('projects.brief.update', { project: projectId }), { preserveScroll: true });
    };

    const lock = () => {
        if (confirm('Kunci brief final? Perubahan berikutnya harus lewat change request.')) {
            router.post(route('projects.brief.lock', { project: projectId }), {}, { preserveScroll: true });
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                    <CardTitle>Brief</CardTitle>
                    <CardDescription>Brief final dikunci H-3; revisi setelahnya menjadi change request.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={brief?.is_locked ? 'default' : 'secondary'}>{brief?.status_label ?? 'Belum ada'}</Badge>
                    {canManage && !brief?.is_locked && (
                        <Button size="sm" variant="outline" onClick={lock}>
                            <Lock className="size-4" />
                            Kunci
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="space-y-2">
                    <textarea
                        value={data.content}
                        onChange={(event) => setData('content', event.target.value)}
                        disabled={brief?.is_locked || !canManage}
                        rows={6}
                        placeholder="Tulis brief acara: konsep, kebutuhan vendor, catatan klien..."
                        className="border-input bg-background focus-visible:ring-ring flex min-h-32 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-hidden disabled:opacity-70"
                    />
                    {errors.content && <p className="text-destructive text-sm">{errors.content}</p>}
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-xs">Versi {brief?.version ?? 0}</p>
                        {canManage && !brief?.is_locked && (
                            <Button type="submit" size="sm" disabled={processing}>
                                Simpan Brief
                            </Button>
                        )}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

function TermsCard({ projectId, terms }: { projectId: string; terms: PaymentTermData[] }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        label: '',
        amount: '',
        due_date: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.terms.store', { project: projectId }), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Termin Pembayaran</CardTitle>
                <CardDescription>Bagi nilai kontrak menjadi beberapa termin.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {terms.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Belum ada termin.</p>
                ) : (
                    <div className="divide-y rounded-lg border">
                        {terms.map((term) => (
                            <div key={term.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm font-medium">{term.label}</p>
                                    <p className="text-muted-foreground text-xs">
                                        {currency.format(term.amount)} · jatuh tempo{' '}
                                        {term.due_date ? dateFormatter.format(new Date(term.due_date)) : '-'}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant={term.status === 'PAID' ? 'default' : term.status === 'PENDING' ? 'secondary' : 'outline'}>
                                        {term.status_label}
                                    </Badge>
                                    {term.proof_url && (
                                        <Button asChild size="sm" variant="outline">
                                            <a href={term.proof_url} target="_blank" rel="noreferrer">
                                                Bukti
                                            </a>
                                        </Button>
                                    )}
                                    {term.can_verify && (
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                router.post(
                                                    route('projects.terms.verify', { project: projectId, term: term.id }),
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            Verifikasi
                                        </Button>
                                    )}
                                    {term.can_delete && (
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => {
                                                if (confirm('Hapus termin ini?')) {
                                                    router.delete(route('projects.terms.destroy', { project: projectId, term: term.id }), {
                                                        preserveScroll: true,
                                                    });
                                                }
                                            }}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <form onSubmit={submit} className="grid gap-2 rounded-lg border p-4 md:grid-cols-[1fr_150px_150px_auto]">
                    <div className="space-y-1">
                        <Label htmlFor="term_label">Label</Label>
                        <Input
                            id="term_label"
                            value={data.label}
                            onChange={(event) => setData('label', event.target.value)}
                            placeholder="DP 50%"
                            required
                        />
                        {errors.label && <p className="text-destructive text-xs">{errors.label}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="term_amount">Nominal</Label>
                        <Input
                            id="term_amount"
                            type="number"
                            min={0}
                            step={1000}
                            value={data.amount}
                            onChange={(event) => setData('amount', event.target.value)}
                            required
                        />
                        {errors.amount && <p className="text-destructive text-xs">{errors.amount}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="term_due">Jatuh Tempo</Label>
                        <Input
                            id="term_due"
                            type="date"
                            value={data.due_date}
                            onChange={(event) => setData('due_date', event.target.value)}
                            required
                        />
                        {errors.due_date && <p className="text-destructive text-xs">{errors.due_date}</p>}
                    </div>
                    <div className="flex items-end">
                        <Button type="submit" disabled={processing}>
                            <Plus className="size-4" />
                            Tambah
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

function ChangeRequestsCard({ projectId, changeRequests }: { projectId: string; changeRequests: ChangeRequestData[] }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        description: '',
        extra_fee: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.change-requests.store', { project: projectId }), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Change Request</CardTitle>
                <CardDescription>Perubahan setelah brief dikunci harus disetujui dan dibayar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {changeRequests.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Belum ada change request.</p>
                ) : (
                    <div className="space-y-2">
                        {changeRequests.map((changeRequest) => (
                            <ChangeRequestRow key={changeRequest.id} projectId={projectId} changeRequest={changeRequest} />
                        ))}
                    </div>
                )}

                <form onSubmit={submit} className="grid gap-2 rounded-lg border p-4 md:grid-cols-[1fr_150px_auto]">
                    <div className="space-y-1">
                        <Label htmlFor="cr_description">Deskripsi perubahan</Label>
                        <Input
                            id="cr_description"
                            value={data.description}
                            onChange={(event) => setData('description', event.target.value)}
                            placeholder="Contoh: tambah photobooth"
                            required
                        />
                        {errors.description && <p className="text-destructive text-xs">{errors.description}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="cr_fee">Biaya (Rp)</Label>
                        <Input
                            id="cr_fee"
                            type="number"
                            min={0}
                            step={1000}
                            value={data.extra_fee}
                            onChange={(event) => setData('extra_fee', event.target.value)}
                        />
                        {errors.extra_fee && <p className="text-destructive text-xs">{errors.extra_fee}</p>}
                    </div>
                    <div className="flex items-end">
                        <Button type="submit" disabled={processing}>
                            <Plus className="size-4" />
                            Ajukan
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

function ChangeRequestRow({ projectId, changeRequest }: { projectId: string; changeRequest: ChangeRequestData }) {
    const { data, setData, patch, processing } = useForm({
        extra_fee: String(changeRequest.extra_fee),
    });

    const saveFee = () => {
        patch(route('projects.change-requests.fee', { project: projectId, changeRequest: changeRequest.id }), {
            preserveScroll: true,
        });
    };

    return (
        <div className="flex flex-col gap-2 rounded-lg border p-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="text-sm font-medium">{changeRequest.description}</p>
                    <p className="text-muted-foreground text-xs">
                        Diajukan oleh {changeRequest.requested_by === 'CLIENT' ? 'Klien' : 'EO'} · {currency.format(changeRequest.extra_fee)}
                    </p>
                </div>
                <Badge variant={changeRequest.status === 'APPLIED' ? 'default' : 'secondary'}>{changeRequest.status_label}</Badge>
            </div>

            {changeRequest.payment_status_label && <p className="text-muted-foreground text-xs">Pembayaran: {changeRequest.payment_status_label}</p>}

            <div className="flex flex-wrap items-center gap-2">
                {changeRequest.can_set_fee && (
                    <div className="flex items-center gap-2">
                        <Input
                            type="number"
                            min={0}
                            step={1000}
                            value={data.extra_fee}
                            onChange={(event) => setData('extra_fee', event.target.value)}
                            className="h-8 w-32"
                        />
                        <Button size="sm" variant="outline" onClick={saveFee} disabled={processing}>
                            Set biaya
                        </Button>
                    </div>
                )}
                {changeRequest.can_approve && (
                    <Button
                        size="sm"
                        onClick={() =>
                            router.post(
                                route('projects.change-requests.approve', { project: projectId, changeRequest: changeRequest.id }),
                                {},
                                { preserveScroll: true },
                            )
                        }
                    >
                        Setujui
                    </Button>
                )}
                {changeRequest.status !== 'APPLIED' && changeRequest.status !== 'REJECTED' && (
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                            router.post(
                                route('projects.change-requests.reject', { project: projectId, changeRequest: changeRequest.id }),
                                {},
                                { preserveScroll: true },
                            )
                        }
                    >
                        Tolak
                    </Button>
                )}
            </div>
        </div>
    );
}

function ProfitCard({ profit }: { profit: ProfitData }) {
    const items = [
        { label: 'Pendapatan proyek', value: currency.format(profit.revenue), icon: Wallet },
        { label: 'Biaya kru', value: currency.format(profit.crew_cost), icon: Users },
        { label: 'Pengeluaran', value: currency.format(profit.expense_cost), icon: FileText },
        { label: 'Kas masuk', value: currency.format(profit.cash_in), icon: CheckCircle2 },
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle>Profit Proyek</CardTitle>
                <CardDescription>Profit berdasarkan kontrak + change request − biaya.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                    {items.map((item) => (
                        <div key={item.label} className="flex items-center gap-3 rounded-lg border p-3">
                            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-md">
                                <item.icon className="size-4" />
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs">{item.label}</p>
                                <p className="text-sm font-medium">{item.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex items-end justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                    <div>
                        <p className="text-xs text-emerald-700">Profit bersih</p>
                        <p className="text-2xl font-semibold text-emerald-800">{currency.format(profit.profit)}</p>
                    </div>
                    <p className="text-sm text-emerald-700">Margin {profit.margin_percent}%</p>
                </div>
            </CardContent>
        </Card>
    );
}

function CrewCard({
    projectId,
    crewMembers,
    crewAssignments,
}: {
    projectId: string;
    crewMembers: CrewMemberData[];
    crewAssignments: CrewAssignmentData[];
}) {
    const { flash } = usePage<SharedData>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        crew_member_id: '',
        agreed_fee: '',
        transport_allowance: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.crew.store', { project: projectId }), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Kru & Fee</CardTitle>
                <CardDescription>Deteksi bentrok otomatis dalam organisasi ini.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {flash.checkin_url && (
                    <div className="rounded-lg border p-3 text-sm">
                        <p className="font-medium">Link check-in kru</p>
                        <p className="text-muted-foreground truncate text-xs">{flash.checkin_url}</p>
                        <Button asChild size="sm" variant="outline" className="mt-2">
                            <a href={flash.checkin_url} target="_blank" rel="noreferrer">
                                Buka
                            </a>
                        </Button>
                    </div>
                )}

                {crewAssignments.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Belum ada kru yang ditugaskan.</p>
                ) : (
                    <div className="divide-y rounded-lg border">
                        {crewAssignments.map((assignment) => (
                            <div key={assignment.id} className="flex items-center justify-between gap-3 p-3">
                                <div>
                                    <p className="text-sm font-medium">{assignment.crew_name}</p>
                                    <p className="text-muted-foreground text-xs">
                                        {assignment.crew_role} · {currency.format(assignment.agreed_fee + assignment.transport_allowance)}
                                        {assignment.checked_in_at ? ' · sudah check-in' : ''}
                                    </p>
                                </div>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => {
                                        if (confirm('Hapus penugasan kru ini?')) {
                                            router.delete(route('projects.crew.destroy', { project: projectId, assignment: assignment.id }), {
                                                preserveScroll: true,
                                            });
                                        }
                                    }}
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {crewMembers.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                        Belum ada kru di database. Tambahkan di{' '}
                        <a href={route('crew.index')} className="text-primary underline">
                            Pengaturan → Kru
                        </a>
                        .
                    </p>
                ) : (
                    <form onSubmit={submit} className="grid gap-2 rounded-lg border p-4 md:grid-cols-[1fr_140px_140px_auto]">
                        <div className="space-y-1">
                            <Label htmlFor="crew_member_id">Kru</Label>
                            <select
                                id="crew_member_id"
                                value={data.crew_member_id}
                                onChange={(event) => {
                                    const member = crewMembers.find((item) => item.id === event.target.value);
                                    setData('crew_member_id', event.target.value);
                                    if (member) setData('agreed_fee', String(member.default_fee));
                                }}
                                className="border-input bg-background flex h-10 w-full rounded-md border px-3 py-2 text-sm"
                            >
                                <option value="">Pilih kru...</option>
                                {crewMembers.map((member) => (
                                    <option key={member.id} value={member.id}>
                                        {member.full_name} — {member.skill_role}
                                    </option>
                                ))}
                            </select>
                            {errors.crew_member_id && <p className="text-destructive text-xs">{errors.crew_member_id}</p>}
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="agreed_fee">Fee</Label>
                            <Input
                                id="agreed_fee"
                                type="number"
                                min={0}
                                step={1000}
                                value={data.agreed_fee}
                                onChange={(event) => setData('agreed_fee', event.target.value)}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="transport_allowance">Transport</Label>
                            <Input
                                id="transport_allowance"
                                type="number"
                                min={0}
                                step={1000}
                                value={data.transport_allowance}
                                onChange={(event) => setData('transport_allowance', event.target.value)}
                            />
                        </div>
                        <div className="flex items-end">
                            <Button type="submit" disabled={processing || data.crew_member_id === ''}>
                                <Plus className="size-4" />
                                Tugaskan
                            </Button>
                        </div>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}

function ExpensesCard({ projectId, expenses }: { projectId: string; expenses: ExpenseData[] }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        category: '',
        vendor_name: '',
        amount: '',
        notes: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.expenses.store', { project: projectId }), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Pengeluaran</CardTitle>
                <CardDescription>Biaya vendor dan operasional proyek.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {expenses.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Belum ada pengeluaran.</p>
                ) : (
                    <div className="divide-y rounded-lg border">
                        {expenses.map((expense) => (
                            <div key={expense.id} className="flex items-center justify-between gap-3 p-3">
                                <div>
                                    <p className="text-sm font-medium">
                                        {expense.category} {expense.vendor_name ? `— ${expense.vendor_name}` : ''}
                                    </p>
                                    <p className="text-muted-foreground text-xs">{currency.format(expense.amount)}</p>
                                </div>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => {
                                        if (confirm('Hapus pengeluaran ini?')) {
                                            router.delete(route('projects.expenses.destroy', { project: projectId, expense: expense.id }), {
                                                preserveScroll: true,
                                            });
                                        }
                                    }}
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                <form onSubmit={submit} className="grid gap-2 rounded-lg border p-4 md:grid-cols-[1fr_1fr_140px_1fr_auto]">
                    <div className="space-y-1">
                        <Label htmlFor="expense_category">Kategori</Label>
                        <Input
                            id="expense_category"
                            value={data.category}
                            onChange={(event) => setData('category', event.target.value)}
                            placeholder="Dekorasi"
                            required
                        />
                        {errors.category && <p className="text-destructive text-xs">{errors.category}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="expense_vendor">Vendor</Label>
                        <Input
                            id="expense_vendor"
                            value={data.vendor_name}
                            onChange={(event) => setData('vendor_name', event.target.value)}
                            placeholder="Nama vendor"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="expense_amount">Nominal</Label>
                        <Input
                            id="expense_amount"
                            type="number"
                            min={0}
                            step={1000}
                            value={data.amount}
                            onChange={(event) => setData('amount', event.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="expense_notes">Catatan</Label>
                        <Input
                            id="expense_notes"
                            value={data.notes}
                            onChange={(event) => setData('notes', event.target.value)}
                            placeholder="Opsional"
                        />
                    </div>
                    <div className="flex items-end">
                        <Button type="submit" disabled={processing}>
                            <Plus className="size-4" />
                            Catat
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
