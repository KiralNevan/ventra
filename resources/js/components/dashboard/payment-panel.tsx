import { Link } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { compactCurrency } from './format';
import { Panel, PanelHeading, PanelLegend } from './panel';
import { Sparkline } from './sparkline';
import { type PaymentSummary } from './types';

export function PaymentPanel({ payment }: { payment: PaymentSummary | null }) {
    if (payment === null || payment.billed_total === 0) {
        return (
            <Panel>
                <PanelHeading title="Pembayaran" actionHref={route('projects.index')} actionLabel="Buka proyek" />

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

                <div className="mt-4 flex h-20 items-end gap-1" aria-hidden="true">
                    {Array.from({ length: 24 }).map((_, index) => (
                        <span key={index} className="flex-1 rounded-full bg-white/[0.045]" style={{ height: `${12 + ((index * 7) % 38)}%` }} />
                    ))}
                </div>
            </Panel>
        );
    }

    const outstandingRate = Math.max(0, 100 - payment.collection_rate);

    return (
        <Panel>
            <PanelHeading title="Pembayaran" actionHref={route('projects.index')} actionLabel="Buka proyek" />

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <div className="flex items-start gap-1">
                        <span className="font-display text-dash-accent text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">
                            {payment.collection_rate}%
                        </span>
                        <ArrowUpRight className="text-dash-accent/80 mt-1 size-4" strokeWidth={2.4} />
                    </div>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Dana masuk</p>
                    <p className="text-dash-ink mt-0.5 text-xs font-medium">{compactCurrency(payment.collected_total)}</p>
                </div>

                <div>
                    <div className="flex items-start gap-1">
                        <span className="font-display text-dash-warn text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">
                            {outstandingRate}%
                        </span>
                        <ArrowDownRight className="text-dash-warn/80 mt-1 size-4" strokeWidth={2.4} />
                    </div>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Sisa tagihan</p>
                    <p className="text-dash-ink mt-0.5 text-xs font-medium">{compactCurrency(payment.outstanding_total)}</p>
                </div>
            </div>

            <Sparkline trend={payment.trend} />

            <PanelLegend
                items={[
                    { label: 'Diterima', className: 'bg-dash-accent' },
                    { label: 'Nilai kontrak', className: 'bg-dash-warn' },
                ]}
                trailing={payment.pending_total > 0 ? `${compactCurrency(payment.pending_total)} menunggu verifikasi` : undefined}
            />
        </Panel>
    );
}
