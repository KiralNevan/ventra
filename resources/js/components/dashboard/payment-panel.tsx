import { Link } from '@inertiajs/react';
import { compactCurrency } from './format';
import { Panel, PanelHeading, PanelLegend } from './panel';
import { type PaymentSummary } from './types';

export function PaymentPanel({ payment }: { payment: PaymentSummary | null }) {
    if (payment === null || payment.billed_total === 0) {
        return (
            <Panel>
                <PanelHeading title="Pembayaran" actionHref={route('projects.index')} actionLabel="Buka proyek">
                    <p className="text-dash-muted mt-1 text-xs">Tagihan klien, penerimaan, dan sisa pembayaran.</p>
                </PanelHeading>

                <div className="flex flex-1 flex-col justify-center py-4">
                    <p className="font-display text-dash-ink text-3xl font-bold tracking-tight">Belum ada termin</p>
                    <p className="text-dash-muted mt-2 max-w-56 text-xs leading-relaxed">
                        Tambahkan termin di proyek supaya arus pembayaran klien terlihat di sini.
                    </p>
                    <Link
                        href={route('projects.index')}
                        className="border-dash-accent/30 bg-dash-accent/10 text-dash-accent hover:bg-dash-accent/15 mt-4 inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors"
                    >
                        Atur termin
                    </Link>
                </div>
            </Panel>
        );
    }

    const maxValue = Math.max(...payment.trend.map((point) => Math.max(point.booked, point.paid)), 1);
    const outstandingRate = Math.max(0, 100 - payment.collection_rate);

    return (
        <Panel>
            <PanelHeading title="Pembayaran" actionHref={route('projects.index')} actionLabel="Buka proyek">
                <p className="text-dash-muted mt-1 text-xs">Arus tagihan dan penerimaan enam bulan terakhir.</p>
            </PanelHeading>

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-dash-muted text-[11px]">Diterima</p>
                    <p className="font-display text-dash-accent mt-1 text-3xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                        {compactCurrency(payment.collected_total)}
                    </p>
                    <p className="text-dash-muted mt-1.5 text-[11px]">dari {compactCurrency(payment.billed_total)} ditagihkan</p>
                </div>

                <div className="text-right">
                    <p className="text-dash-muted text-[11px]">Sisa tagihan</p>
                    <p className="text-dash-ink mt-1 text-sm font-semibold">{compactCurrency(payment.outstanding_total)}</p>
                    <p className="text-dash-muted mt-0.5 text-[11px]">{outstandingRate}% dari total</p>
                </div>
            </div>

            <div className="mt-5">
                <div className="bg-foreground/10 h-1.5 overflow-hidden rounded-full">
                    <div className="dash-segment bg-dash-accent h-full rounded-full" style={{ width: `${payment.collection_rate}%` }} />
                </div>
                <div className="text-dash-muted mt-1.5 flex justify-between text-[10px]">
                    <span>{payment.collection_rate}% terkumpul</span>
                    <span>{outstandingRate}% sisa</span>
                </div>
            </div>

            <div className="mt-6">
                <div className="flex items-baseline justify-between gap-3">
                    <p className="text-dash-muted text-[11px]">Enam bulan terakhir</p>
                    <p className="text-dash-muted text-[10px]">nilai kontrak / diterima</p>
                </div>

                <div
                    className="border-dash-line mt-3 flex h-32 items-end gap-2 border-b pb-2"
                    role="img"
                    aria-label={`Arus pembayaran enam bulan: ${payment.trend.map((point) => `${point.label} ${compactCurrency(point.paid)} diterima`).join(', ')}`}
                >
                    {payment.trend.map((point, index) => {
                        const bookedHeight = Math.max(2, (point.booked / maxValue) * 100);
                        const paidHeight = Math.max(2, (point.paid / maxValue) * 100);

                        return (
                            <div key={point.label} className="flex h-full flex-1 flex-col justify-end gap-2">
                                <div className="flex flex-1 items-end justify-center gap-1">
                                    <span
                                        className="dash-bar-grow bg-foreground/15 w-2 rounded-t-sm"
                                        style={{ height: `${bookedHeight}%`, animationDelay: `${index * 55}ms` }}
                                        title={`${point.label}: nilai kontrak ${compactCurrency(point.booked)}`}
                                    />
                                    <span
                                        className="dash-bar-grow bg-dash-accent w-2 rounded-t-sm"
                                        style={{ height: `${paidHeight}%`, animationDelay: `${index * 55 + 70}ms` }}
                                        title={`${point.label}: diterima ${compactCurrency(point.paid)}`}
                                    />
                                </div>
                                <span className="text-dash-muted text-center text-[10px]">{point.label}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {payment.pending_total > 0 && (
                <p className="text-dash-muted mt-3 text-[11px]">
                    <span className="text-dash-warn font-semibold">{compactCurrency(payment.pending_total)}</span> menunggu verifikasi
                </p>
            )}

            <PanelLegend
                items={[
                    { label: 'Nilai kontrak', className: 'bg-foreground/20' },
                    { label: 'Diterima', className: 'bg-dash-accent' },
                ]}
            />
        </Panel>
    );
}
