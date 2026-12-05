import { Link } from '@inertiajs/react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ListChecks, ReceiptText, UsersRound, type LucideIcon } from 'lucide-react';
import { compactCurrency } from './format';
import { Panel } from './panel';
import { type DashboardAction, type DashboardActionKind } from './types';

const toneByKind: Record<DashboardActionKind, string> = {
    payment_overdue: 'border-dash-danger/25 bg-dash-danger/10 text-dash-danger',
    payment_pending: 'border-dash-warn/25 bg-dash-warn/10 text-dash-warn',
    rundown_low: 'border-dash-warn/25 bg-dash-warn/10 text-dash-warn',
    rundown_missing: 'border-dash-warn/25 bg-dash-warn/10 text-dash-warn',
    crew_missing: 'border-dash-accent/25 bg-dash-accent/10 text-dash-accent',
};

const iconByKind: Record<DashboardActionKind, LucideIcon> = {
    payment_overdue: AlertTriangle,
    payment_pending: ReceiptText,
    rundown_low: ListChecks,
    rundown_missing: ListChecks,
    crew_missing: UsersRound,
};

function actionDetail(action: DashboardAction): string {
    switch (action.kind) {
        case 'payment_overdue':
            return `${compactCurrency(action.amount ?? 0)} · ${action.days ?? 0} hari`;
        case 'payment_pending':
            return `${compactCurrency(action.amount ?? 0)} menunggu`;
        case 'rundown_low':
            return `${action.readiness ?? 0}% · H-${action.days ?? 0}`;
        case 'rundown_missing':
            return `Belum ada sesi · H-${action.days ?? 0}`;
        case 'crew_missing':
            return `H-${action.days ?? 0}`;
    }
}

export function ActionQueuePanel({ actions }: { actions: DashboardAction[] }) {
    return (
        <Panel>
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-dash-muted text-[11px] font-medium">Perlu tindakan</h2>
                    <p className="text-dash-muted mt-1 text-xs">Hal yang paling dekat atau paling berdampak.</p>
                </div>
                {actions.length > 0 && (
                    <span className="border-dash-warn/20 bg-dash-warn/10 text-dash-warn flex min-w-6 items-center justify-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                        {actions.length}
                    </span>
                )}
            </div>

            {actions.length === 0 ? (
                <div className="flex flex-1 flex-col justify-center py-5">
                    <CheckCircle2 className="text-dash-accent size-5" strokeWidth={1.8} />
                    <p className="text-dash-ink mt-3 text-sm font-medium">Tidak ada yang urgent</p>
                    <p className="text-dash-muted mt-1 max-w-xs text-xs leading-relaxed">
                        Semua acara terdekat masih terpantau. Tetap cek kalender untuk perubahan tanggal.
                    </p>
                </div>
            ) : (
                <div className="flex flex-1 flex-col">
                    {actions.map((action, index) => {
                        const Icon = iconByKind[action.kind];

                        return (
                            <Link
                                key={`${action.kind}-${action.project}-${index}`}
                                href={action.href}
                                className="group flex items-start gap-3 border-t border-white/[0.06] py-3 transition-colors first:border-t-0 first:pt-0 last:pb-0 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:outline-none"
                            >
                                <span
                                    className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border ${toneByKind[action.kind]}`}
                                >
                                    <Icon className="size-3.5" strokeWidth={1.8} />
                                </span>

                                <span className="min-w-0 flex-1">
                                    <span className="text-dash-ink block truncate text-[11px] font-semibold">{action.title}</span>
                                    <span className="text-dash-muted mt-0.5 block truncate text-[10px]">{action.project}</span>
                                </span>

                                <span className="text-dash-muted shrink-0 pt-0.5 text-right text-[10px] tabular-nums">{actionDetail(action)}</span>
                            </Link>
                        );
                    })}
                </div>
            )}

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                <span className="text-dash-muted text-[9px]">Prioritas otomatis</span>
                <Link
                    href={route('projects.index')}
                    className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-accent/70 inline-flex items-center gap-1 text-[10px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    Semua acara
                    <ArrowUpRight className="size-3" />
                </Link>
            </div>
        </Panel>
    );
}
