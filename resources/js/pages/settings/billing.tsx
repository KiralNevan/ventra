import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Check, CreditCard, Download, FileText, Sparkles } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Tagihan', href: '/settings/billing' },
];

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

type PlanSummary = {
    tier: string;
    label: string;
    active_project_limit: number | null;
    white_label: boolean;
    is_pro: boolean;
    expires_at: string | null;
    expires_at_label: string | null;
};

type Usage = {
    plan: PlanSummary;
    active_projects: number;
    active_limit: number | null;
    remaining: number | null;
    total_projects: number;
    ppe_credits: number;
};

type PlanOption = {
    key: string;
    label: string;
    amount: number;
    description: string;
    highlight: boolean;
    duration_days: number | null;
};

type Invoice = {
    id: string;
    number: string;
    type: string;
    type_label: string;
    project_title: string | null;
    amount: number;
    due_date: string | null;
    status: string;
    status_label: string;
    paid_at: string | null;
    pdf_url: string;
    can_mark_paid: boolean;
    payment_url: string | null;
    payment_instructions: string | null;
};

type ProjectOption = {
    id: string;
    title: string;
    status: string;
    event_date: string | null;
};

function invoiceVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
        case 'PAID':
            return 'default';
        case 'OPEN':
            return 'secondary';
        case 'VOID':
        case 'EXPIRED':
            return 'destructive';
        default:
            return 'outline';
    }
}

export default function BillingIndex({
    usage,
    plans,
    invoices,
    projects,
    selected_project_id,
    manual_instructions,
    midtrans_enabled,
}: {
    usage: Usage;
    plans: PlanOption[];
    invoices: Paginated<Invoice>;
    projects: ProjectOption[];
    selected_project_id: string;
    manual_instructions: string;
    midtrans_enabled: boolean;
}) {
    const { flash } = usePage<SharedData>().props;
    const [ppeProject, setPpeProject] = useState(selected_project_id || projects[0]?.id || '');
    const [checkoutError, setCheckoutError] = useState<string | null>(null);

    const checkout = (plan: string) => {
        setCheckoutError(null);

        if (plan === 'PAY_PER_EVENT' && !ppeProject) {
            setCheckoutError('Pilih proyek yang akan diaktifkan terlebih dahulu.');
            return;
        }

        router.post(route('billing.checkout'), {
            plan,
            project_id: plan === 'PAY_PER_EVENT' ? ppeProject : undefined,
        });
    };

    const markPaid = (invoice: Invoice) => {
        if (confirm(`Tandai invoice ${invoice.number} sebagai lunas?`)) {
            router.post(route('billing.invoices.mark-paid', { invoice: invoice.id }));
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tagihan" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <CreditCard className="size-6" />
                            Tagihan & paket
                        </h1>
                        <p className="text-muted-foreground text-sm">Kelola paket, kuota acara, dan invoice Ravlo.</p>
                    </div>
                    <Badge variant={usage.plan.is_pro ? 'default' : 'outline'}>{usage.plan.label}</Badge>
                </div>

                {flash.success && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}
                {flash.error && (
                    <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">{flash.error}</div>
                )}
                {(flash.billing_instructions || (!midtrans_enabled && manual_instructions)) && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                        <p className="font-medium">Instruksi pembayaran</p>
                        <p className="mt-1 text-amber-800">{flash.billing_instructions || manual_instructions}</p>
                        {!midtrans_enabled && (
                            <p className="mt-1 text-xs text-amber-700">Midtrans belum dikonfigurasi, jadi checkout memakai transfer manual.</p>
                        )}
                    </div>
                )}
                {checkoutError && (
                    <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">{checkoutError}</div>
                )}

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Paket aktif</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{usage.plan.label}</p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                {usage.plan.is_pro ? `Berlaku sampai ${usage.plan.expires_at_label ?? 'tanpa batas'}` : 'Gratis untuk 1 proyek aktif'}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Kuota proyek aktif</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">
                                {usage.active_projects}
                                <span className="text-muted-foreground text-base font-normal">
                                    {usage.active_limit === null ? ' / tanpa batas' : ` / ${usage.active_limit}`}
                                </span>
                            </p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                {usage.remaining === null ? 'Pro: bebas menambah acara.' : `${usage.remaining} slot tersisa di paket Starter.`}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Kredit Pay-Per-Event</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{usage.ppe_credits}</p>
                            <p className="text-muted-foreground mt-1 text-xs">Invoice PPE yang sudah lunas.</p>
                        </CardContent>
                    </Card>
                </div>

                <div>
                    <h2 className="mb-1 text-lg font-semibold">Pilih paket</h2>
                    <p className="text-muted-foreground mb-4 text-sm">Upgrade kapan saja. Invoice lama tetap tersimpan.</p>

                    <div className="grid gap-4 lg:grid-cols-3">
                        {plans.map((plan) => (
                            <Card key={plan.key} className={plan.highlight ? 'border-primary/40 shadow-sm' : undefined}>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            {plan.highlight && <Sparkles className="text-primary size-4" />}
                                            {plan.label}
                                        </CardTitle>
                                        {plan.duration_days && <Badge variant="outline">{plan.duration_days} hari</Badge>}
                                    </div>
                                    <CardDescription>{plan.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <p className="text-2xl font-semibold">
                                        {currency.format(plan.amount)}
                                        {plan.duration_days && (
                                            <span className="text-muted-foreground text-sm font-normal"> / {plan.duration_days} hari</span>
                                        )}
                                    </p>

                                    {plan.key === 'PAY_PER_EVENT' && (
                                        <Select value={ppeProject} onValueChange={setPpeProject}>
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
                                    )}

                                    <Button className="w-full" variant={plan.highlight ? 'default' : 'outline'} onClick={() => checkout(plan.key)}>
                                        <Check className="size-4" />
                                        {plan.key === 'PAY_PER_EVENT' ? 'Beli kredit acara' : `Pilih ${plan.label}`}
                                    </Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FileText className="size-4" />
                            Invoice
                        </CardTitle>
                        <CardDescription>Unduh invoice PDF atau tandai pembayaran manual sebagai lunas.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {invoices.data.length === 0 ? (
                            <p className="text-muted-foreground py-8 text-center text-sm">Belum ada invoice.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b text-left text-xs">
                                            <th className="py-2 pr-3 font-medium">Nomor</th>
                                            <th className="py-2 pr-3 font-medium">Paket</th>
                                            <th className="py-2 pr-3 font-medium">Proyek</th>
                                            <th className="py-2 pr-3 font-medium">Nominal</th>
                                            <th className="py-2 pr-3 font-medium">Jatuh tempo</th>
                                            <th className="py-2 pr-3 font-medium">Status</th>
                                            <th className="py-2 font-medium">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {invoices.data.map((invoice) => (
                                            <tr key={invoice.id} className="border-b last:border-0">
                                                <td className="py-3 pr-3 font-medium">{invoice.number}</td>
                                                <td className="py-3 pr-3">{invoice.type_label}</td>
                                                <td className="text-muted-foreground max-w-44 truncate py-3 pr-3">{invoice.project_title ?? '—'}</td>
                                                <td className="py-3 pr-3">{currency.format(invoice.amount)}</td>
                                                <td className="text-muted-foreground py-3 pr-3 text-xs">{invoice.due_date ?? '—'}</td>
                                                <td className="py-3 pr-3">
                                                    <Badge variant={invoiceVariant(invoice.status)}>{invoice.status_label}</Badge>
                                                </td>
                                                <td className="py-3">
                                                    <div className="flex flex-wrap gap-2">
                                                        <Button asChild size="sm" variant="outline">
                                                            <a href={invoice.pdf_url} target="_blank" rel="noreferrer">
                                                                <Download className="size-3.5" />
                                                                PDF
                                                            </a>
                                                        </Button>
                                                        {invoice.payment_url && (
                                                            <Button asChild size="sm" variant="outline">
                                                                <a href={invoice.payment_url} target="_blank" rel="noreferrer">
                                                                    Bayar
                                                                </a>
                                                            </Button>
                                                        )}
                                                        {invoice.can_mark_paid && (
                                                            <Button size="sm" onClick={() => markPaid(invoice)}>
                                                                Tandai lunas
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {invoices.last_page > 1 && (
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                {invoices.links.map((link) => (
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

                <p className="text-muted-foreground text-xs">
                    Butuh bantuan? Buka{' '}
                    <Link className="underline" href={route('audit.index')}>
                        audit log
                    </Link>{' '}
                    untuk melihat aktivitas pembayaran dan perubahan paket.
                </p>
            </div>
        </AppLayout>
    );
}
