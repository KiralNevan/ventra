import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Activity, BarChart3, Eye, MessageCircle, Wallet } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Analytics', href: '/settings/analytics' },
];

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

type Summary = {
    total_projects: number;
    active_projects: number;
    completed_projects: number;
    rundown_opens: number;
    unique_viewers: number;
    billed_total: number;
    collected_total: number;
    outstanding_total: number;
    wa_sent: number;
    wa_failed: number;
    wa_pending: number;
    invoice_paid_total: number;
    invoice_paid_count: number;
};

type OpenPoint = { date: string; label: string; count: number };
type TopProject = { project_id: string; title: string; opens: number };

export default function AnalyticsIndex({
    summary,
    opens_series,
    top_projects,
    period_days,
    plan,
}: {
    summary: Summary;
    opens_series: OpenPoint[];
    top_projects: TopProject[];
    period_days: number;
    plan: { label: string; is_pro: boolean };
}) {
    const maxOpens = Math.max(...opens_series.map((point) => point.count), 1);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Analytics" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <BarChart3 className="size-6" />
                            Analytics
                        </h1>
                        <p className="text-muted-foreground text-sm">Metrik operasional dan engagement {period_days} hari terakhir.</p>
                    </div>
                    <Badge variant={plan.is_pro ? 'default' : 'outline'}>Paket {plan.label}</Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <Eye className="size-4" />
                                Rundown dibuka
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold">{summary.rundown_opens}</p>
                            <p className="text-muted-foreground mt-1 text-xs">{summary.unique_viewers} penonton unik (IP)</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <Wallet className="size-4" />
                                Dana masuk
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{currency.format(summary.collected_total)}</p>
                            <p className="text-muted-foreground mt-1 text-xs">Sisa {currency.format(summary.outstanding_total)}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <MessageCircle className="size-4" />
                                WhatsApp terkirim
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold">{summary.wa_sent}</p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                {summary.wa_pending} antre · {summary.wa_failed} gagal
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                                <Activity className="size-4" />
                                Portofolio
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold">{summary.active_projects}</p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                aktif · {summary.completed_projects} selesai · {summary.total_projects} total
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Rundown dibuka per hari</CardTitle>
                            <CardDescription>14 hari terakhir. Satu kunjungan dihitung maksimal sekali per 30 menit per perangkat.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex h-56 items-end gap-1.5">
                                {opens_series.map((point) => (
                                    <div key={point.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                                        <div className="flex w-full flex-1 items-end">
                                            <div
                                                className="bg-primary/80 w-full rounded-t-md"
                                                style={{ height: `${Math.max((point.count / maxOpens) * 100, point.count > 0 ? 6 : 1)}%` }}
                                                title={`${point.label}: ${point.count} kunjungan`}
                                            />
                                        </div>
                                        <span className="text-muted-foreground text-[9px]">{point.label}</span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Proyek paling banyak dibuka</CardTitle>
                            <CardDescription>Berdasarkan kunjungan rundown 30 hari terakhir.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {top_projects.length === 0 ? (
                                <p className="text-muted-foreground py-8 text-center text-sm">Belum ada kunjungan rundown.</p>
                            ) : (
                                <div className="divide-y">
                                    {top_projects.map((project) => (
                                        <div key={project.project_id} className="flex items-center justify-between gap-3 py-3">
                                            <Link
                                                href={route('projects.show', { project: project.project_id })}
                                                className="truncate text-sm hover:underline"
                                            >
                                                {project.title}
                                            </Link>
                                            <Badge variant="secondary">{project.opens}</Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium">Nilai kontrak</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xl font-semibold">{currency.format(summary.billed_total)}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium">Invoice Ventra lunas</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xl font-semibold">{currency.format(summary.invoice_paid_total)}</p>
                            <p className="text-muted-foreground text-xs">{summary.invoice_paid_count} invoice</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium">Buka WA Outbox</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Link href={route('whatsapp.index')} className="text-sm font-medium hover:underline">
                                Lihat antrean dan riwayat pengiriman
                            </Link>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
