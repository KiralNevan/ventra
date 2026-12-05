import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'WA Outbox', href: '/settings/whatsapp' },
];

type Template = {
    key: string;
    label: string;
    body: string;
};

type ProjectOption = {
    id: string;
    title: string;
    client_name: string;
    client_phone: string;
    status: string;
    event_date: string | null;
};

type OutboxMessage = {
    id: string;
    recipient_name: string | null;
    recipient_phone: string;
    template_key: string;
    message: string;
    status: string;
    gateway: string;
    attempts: number;
    last_error: string | null;
    project_title: string | null;
    scheduled_at_label: string | null;
    sent_at_label: string | null;
    created_at_label: string | null;
};

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
        case 'SENT':
            return 'default';
        case 'PENDING':
            return 'secondary';
        case 'FAILED':
            return 'destructive';
        default:
            return 'outline';
    }
}

export default function WhatsAppOutbox({
    messages,
    filters,
    templates,
    projects,
    driver,
    reminders_enabled,
}: {
    messages: Paginated<OutboxMessage>;
    filters: { status: string; template: string };
    templates: Template[];
    projects: ProjectOption[];
    driver: string;
    reminders_enabled: boolean;
}) {
    const { flash } = usePage<SharedData>().props;
    const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
    const [templateKey, setTemplateKey] = useState(templates[0]?.key ?? 'portal_link');
    const [recipientName, setRecipientName] = useState(projects[0]?.client_name ?? '');
    const [recipientPhone, setRecipientPhone] = useState(projects[0]?.client_phone ?? '');
    const [customBody, setCustomBody] = useState('');
    const [scheduledAt, setScheduledAt] = useState('');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');

    const selectedTemplate = templates.find((template) => template.key === templateKey);

    const selectProject = (id: string) => {
        setProjectId(id);
        const project = projects.find((item) => item.id === id);
        setRecipientName(project?.client_name ?? '');
        setRecipientPhone(project?.client_phone ?? '');
    };

    const submit = () => {
        router.post(route('whatsapp.store'), {
            project_id: projectId,
            template_key: templateKey,
            recipient_name: recipientName,
            recipient_phone: recipientPhone,
            custom_body: templateKey === 'custom' ? customBody : undefined,
            scheduled_at: scheduledAt || undefined,
        });
    };

    const applyFilter = (status: string) => {
        setStatusFilter(status);
        router.get(route('whatsapp.index'), { status }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="WA Outbox" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <MessageCircle className="size-6" />
                            WhatsApp outbox
                        </h1>
                        <p className="text-muted-foreground text-sm">Kirim link, pengingat, dan pesan manual dengan riwayat pengiriman.</p>
                    </div>
                    <Badge variant="outline">Driver: {driver}</Badge>
                </div>

                {flash.success && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}
                {flash.error && (
                    <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">{flash.error}</div>
                )}

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    Reminder otomatis {reminders_enabled ? 'aktif' : 'nonaktif'}: H-7, H-1, dan pembayaran H-3. Driver `log` hanya menulis ke log
                    server; isi `FONNTE_TOKEN` atau `WABLAS_TOKEN` dan set `WHATSAPP_DRIVER` untuk pengiriman nyata.
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.05fr_1.4fr]">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Kirim pesan</CardTitle>
                            <CardDescription>Pilih proyek dan template. Nomor otomatis memakai nomor klien.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="gap-2">
                                <Label>Proyek</Label>
                                <Select value={projectId} onValueChange={selectProject}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih proyek" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {projects.map((project) => (
                                            <SelectItem key={project.id} value={project.id}>
                                                {project.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="gap-2">
                                <Label>Template</Label>
                                <Select value={templateKey} onValueChange={setTemplateKey}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {templates.map((template) => (
                                            <SelectItem key={template.key} value={template.key}>
                                                {template.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="gap-2">
                                    <Label htmlFor="wa-name">Nama penerima</Label>
                                    <Input id="wa-name" value={recipientName} onChange={(event) => setRecipientName(event.target.value)} />
                                </div>
                                <div className="gap-2">
                                    <Label htmlFor="wa-phone">Nomor WhatsApp</Label>
                                    <Input
                                        id="wa-phone"
                                        value={recipientPhone}
                                        onChange={(event) => setRecipientPhone(event.target.value)}
                                        placeholder="08xxxxxxxxxx"
                                    />
                                </div>
                            </div>

                            <div className="gap-2">
                                <Label htmlFor="wa-schedule">Jadwal kirim (opsional)</Label>
                                <Input
                                    id="wa-schedule"
                                    type="datetime-local"
                                    value={scheduledAt}
                                    onChange={(event) => setScheduledAt(event.target.value)}
                                />
                                <p className="text-muted-foreground text-xs">Kosongkan untuk langsung masuk antrean.</p>
                            </div>

                            {templateKey === 'custom' && (
                                <div className="gap-2">
                                    <Label htmlFor="wa-body">Isi pesan</Label>
                                    <textarea
                                        id="wa-body"
                                        value={customBody}
                                        onChange={(event) => setCustomBody(event.target.value)}
                                        rows={5}
                                        className="border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                        placeholder="Tulis pesan..."
                                    />
                                </div>
                            )}

                            {selectedTemplate && templateKey !== 'custom' && (
                                <div className="bg-muted/50 rounded-lg border p-3">
                                    <p className="text-muted-foreground mb-1 text-xs font-medium">Preview template</p>
                                    <p className="text-muted-foreground text-xs whitespace-pre-wrap">{selectedTemplate.body}</p>
                                </div>
                            )}

                            <Button className="w-full" onClick={submit} disabled={!projectId || !recipientPhone}>
                                <Send className="size-4" />
                                Masukkan ke outbox
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <div>
                                <CardTitle className="text-base">Riwayat pengiriman</CardTitle>
                                <CardDescription>{messages.total} pesan</CardDescription>
                            </div>
                            <Select value={statusFilter || 'ALL'} onValueChange={(value) => applyFilter(value === 'ALL' ? '' : value)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Semua status</SelectItem>
                                    <SelectItem value="PENDING">Menunggu</SelectItem>
                                    <SelectItem value="SENT">Terkirim</SelectItem>
                                    <SelectItem value="FAILED">Gagal</SelectItem>
                                </SelectContent>
                            </Select>
                        </CardHeader>
                        <CardContent>
                            {messages.data.length === 0 ? (
                                <p className="text-muted-foreground py-12 text-center text-sm">Belum ada pesan di outbox.</p>
                            ) : (
                                <div className="space-y-3">
                                    {messages.data.map((message) => (
                                        <div key={message.id} className="rounded-lg border p-3">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="font-medium">{message.recipient_name || message.recipient_phone}</p>
                                                    <p className="text-muted-foreground text-xs">
                                                        {message.recipient_phone} · {message.project_title ?? 'Tanpa proyek'} · {message.template_key}
                                                    </p>
                                                </div>
                                                <Badge variant={statusVariant(message.status)}>{message.status}</Badge>
                                            </div>
                                            <p className="text-muted-foreground mt-2 line-clamp-2 text-xs whitespace-pre-wrap">{message.message}</p>
                                            <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px]">
                                                <span>Dibuat: {message.created_at_label}</span>
                                                {message.scheduled_at_label && <span>Jadwal: {message.scheduled_at_label}</span>}
                                                {message.sent_at_label && <span>Terkirim: {message.sent_at_label}</span>}
                                                <span>Percobaan: {message.attempts}</span>
                                                <span>Gateway: {message.gateway}</span>
                                            </div>
                                            {message.last_error && <p className="text-destructive mt-2 text-xs">Error: {message.last_error}</p>}
                                            {message.status === 'FAILED' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="mt-2"
                                                    onClick={() => router.post(route('whatsapp.retry', { message: message.id }))}
                                                >
                                                    <RefreshCw className="size-3.5" />
                                                    Coba lagi
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {messages.last_page > 1 && (
                                <div className="mt-5 flex flex-wrap items-center gap-2">
                                    {messages.links.map((link) => (
                                        <Button
                                            key={link.label}
                                            asChild={link.url !== null}
                                            variant={link.active ? 'default' : 'outline'}
                                            size="sm"
                                            disabled={link.url === null}
                                        >
                                            {link.url ? (
                                                <Link href={link.url} dangerouslySetInnerHTML={{ __html: link.label }} />
                                            ) : (
                                                <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                            )}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
