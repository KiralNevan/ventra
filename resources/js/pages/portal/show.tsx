import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type BriefData, type ChangeRequestData, type PaymentTermData } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { CalendarDays, CheckCircle2, FileText, Lock, MapPin, MessageCircle, Upload } from 'lucide-react';
import { type FormEvent } from 'react';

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

interface ContractData {
    has_file: boolean;
    url: string | null;
    accepted_at: string | null;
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

export default function PortalShow({
    token,
    organization,
    project,
    brief,
    terms,
    changeRequests,
    contract,
    whatsappConsent,
    paymentInstructions,
}: {
    token: string;
    organization: { name: string; logo_url: string | null; white_label: boolean } | null;
    project: PortalProject;
    brief: BriefData | null;
    terms: PaymentTermData[];
    changeRequests: ChangeRequestData[];
    contract: ContractData;
    whatsappConsent: { granted: boolean; at: string | null };
    paymentInstructions: string;
}) {
    const crForm = useForm({ description: '' });

    const lockBrief = () => {
        if (confirm('Kunci brief final? Perubahan berikutnya harus lewat change request.')) {
            router.post(route('portal.brief.lock', { token }), {}, { preserveScroll: true });
        }
    };

    const acceptContract = () => {
        if (confirm('Setujui kontrak ini?')) {
            router.post(route('portal.contract.accept', { token }), {}, { preserveScroll: true });
        }
    };

    const submitChangeRequest = (event: FormEvent) => {
        event.preventDefault();
        crForm.post(route('portal.change-requests.store', { token }), {
            preserveScroll: true,
            onSuccess: () => crForm.reset(),
        });
    };

    const updateWhatsAppConsent = (consent: boolean) => {
        if (!consent && !confirm('Cabut persetujuan notifikasi WhatsApp?')) {
            return;
        }

        router.post(route('portal.whatsapp-consent', { token }), { consent }, { preserveScroll: true });
    };

    return (
        <div className="bg-muted/30 min-h-screen">
            <Head title={`Portal ${project.title}`} />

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
                                {organization?.white_label ? organization.name : 'Portal Klien'}
                            </p>
                            <h1 className="truncate text-xl font-semibold">{project.title}</h1>
                        </div>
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
                        <CardTitle>Kontrak</CardTitle>
                        <CardDescription>Unduh dan setujui kontrak acara.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {contract.has_file && contract.url ? (
                            <>
                                <Button asChild variant="outline">
                                    <a href={contract.url} target="_blank" rel="noreferrer">
                                        <FileText className="size-4" />
                                        Unduh Kontrak
                                    </a>
                                </Button>
                                {contract.accepted_at ? (
                                    <p className="text-sm text-emerald-700">Disetujui pada {dateFormatter.format(new Date(contract.accepted_at))}</p>
                                ) : (
                                    <Button onClick={acceptContract}>Setujui Kontrak</Button>
                                )}
                            </>
                        ) : (
                            <p className="text-muted-foreground text-sm">Kontrak belum diunggah oleh EO.</p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                        <div>
                            <CardTitle>Brief</CardTitle>
                            <CardDescription>Brief final akan dikunci sebelum Hari-H.</CardDescription>
                        </div>
                        {brief && (
                            <Badge variant={brief.is_locked ? 'default' : 'secondary'}>{brief.is_locked ? 'Terkunci' : brief.status_label}</Badge>
                        )}
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {brief ? (
                            <>
                                <p className="text-sm whitespace-pre-line">{brief.content || 'Brief masih kosong.'}</p>
                                {!brief.is_locked && (
                                    <Button size="sm" variant="outline" onClick={lockBrief}>
                                        <Lock className="size-4" />
                                        Kunci Brief
                                    </Button>
                                )}
                            </>
                        ) : (
                            <p className="text-muted-foreground text-sm">EO belum menyiapkan brief.</p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Termin Pembayaran</CardTitle>
                        <CardDescription>{paymentInstructions}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {terms.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Belum ada termin.</p>
                        ) : (
                            <div className="space-y-3">
                                {terms.map((term) => (
                                    <PortalTermRow key={term.id} token={token} term={term} />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Change Request</CardTitle>
                        <CardDescription>Perubahan setelah brief dikunci diajukan lewat sini.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {changeRequests.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Belum ada change request.</p>
                        ) : (
                            <div className="space-y-2">
                                {changeRequests.map((changeRequest) => (
                                    <div key={changeRequest.id} className="rounded-lg border p-3">
                                        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                                            <div>
                                                <p className="text-sm font-medium">{changeRequest.description}</p>
                                                <p className="text-muted-foreground text-xs">
                                                    {changeRequest.requested_by === 'CLIENT' ? 'Diajukan klien' : 'Diajukan EO'} ·{' '}
                                                    {currency.format(changeRequest.extra_fee)}
                                                </p>
                                            </div>
                                            <Badge variant={changeRequest.status === 'APPLIED' ? 'default' : 'secondary'}>
                                                {changeRequest.status_label}
                                            </Badge>
                                        </div>
                                        {changeRequest.can_approve && (
                                            <Button
                                                size="sm"
                                                className="mt-2"
                                                onClick={() =>
                                                    router.post(
                                                        route('portal.change-requests.approve', {
                                                            token,
                                                            changeRequest: changeRequest.id,
                                                        }),
                                                        {},
                                                        { preserveScroll: true },
                                                    )
                                                }
                                            >
                                                Setujui
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <form onSubmit={submitChangeRequest} className="space-y-2 rounded-lg border p-4">
                            <Label htmlFor="cr_description">Ajukan perubahan</Label>
                            <Input
                                id="cr_description"
                                value={crForm.data.description}
                                onChange={(event) => crForm.setData('description', event.target.value)}
                                placeholder="Contoh: tambah 20 kursi"
                                required
                            />
                            {crForm.errors.description && <p className="text-destructive text-sm">{crForm.errors.description}</p>}
                            <Button type="submit" size="sm" disabled={crForm.processing}>
                                Ajukan Change Request
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MessageCircle className="text-muted-foreground size-4" />
                            Notifikasi WhatsApp
                        </CardTitle>
                        <CardDescription>Pengingat acara dan pembayaran hanya dikirim jika Anda menyetujuinya.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {whatsappConsent.granted ? (
                            <>
                                <p className="text-sm text-emerald-700">
                                    Disetujui
                                    {whatsappConsent.at ? ` pada ${dateFormatter.format(new Date(whatsappConsent.at))}` : ''}.
                                </p>
                                <Button size="sm" variant="outline" onClick={() => updateWhatsAppConsent(false)}>
                                    Cabut persetujuan
                                </Button>
                            </>
                        ) : (
                            <>
                                <p className="text-muted-foreground text-sm">
                                    Kami tidak mengirim pesan otomatis tanpa persetujuan Anda. Persetujuan dapat dicabut kapan saja.
                                </p>
                                <Button size="sm" onClick={() => updateWhatsAppConsent(true)}>
                                    Setujui notifikasi WhatsApp
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs">
                    {!organization?.white_label && <span>Powered by Ravlo</span>}
                    <a href={route('legal.terms')} className="underline underline-offset-4">
                        Syarat &amp; Ketentuan
                    </a>
                    <a href={route('legal.privacy')} className="underline underline-offset-4">
                        Kebijakan Privasi
                    </a>
                </div>
            </main>
        </div>
    );
}

function PortalTermRow({ token, term }: { token: string; term: PaymentTermData }) {
    const { data, setData, post, processing, reset } = useForm<{ file: File | null }>({ file: null });

    const upload = (event: FormEvent) => {
        event.preventDefault();
        post(route('portal.terms.proof', { token, term: term.id }), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="rounded-lg border p-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="text-sm font-medium">{term.label}</p>
                    <p className="text-muted-foreground text-xs">
                        {currency.format(term.amount)} · jatuh tempo {term.due_date ? dateFormatter.format(new Date(term.due_date)) : '-'}
                    </p>
                </div>
                <Badge variant={term.status === 'PAID' ? 'default' : term.status === 'PENDING' ? 'secondary' : 'outline'}>{term.status_label}</Badge>
            </div>

            {term.proof_url && (
                <a href={term.proof_url} target="_blank" rel="noreferrer" className="text-primary mt-2 inline-block text-xs underline">
                    Lihat bukti yang diunggah
                </a>
            )}

            {term.can_upload && (
                <form onSubmit={upload} className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <Input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        onChange={(event) => setData('file', event.target.files?.[0] ?? null)}
                        className="text-sm"
                    />
                    <Button type="submit" size="sm" variant="outline" disabled={processing || !data.file}>
                        <Upload className="size-4" />
                        Upload Bukti
                    </Button>
                </form>
            )}

            {term.status === 'PAID' && (
                <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700">
                    <CheckCircle2 className="size-3.5" /> Lunas
                </p>
            )}
        </div>
    );
}
