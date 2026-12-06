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

function actionValue(action: DashboardAction): string {
    switch (action.kind) {
        case 'payment_overdue':
        case 'payment_pending':
            return compactCurrency(action.amount ?? 0);
        case 'rundown_low':
            return `${action.readiness ?? 0}%`;
        case 'rundown_missing':
        case 'crew_missing':
            return 'Belum ada';
    }
}

function actionContext(action: DashboardAction): string {
    switch (action.kind) {
        case 'payment_overdue':
            return `${action.days ?? 0} hari lewat`;
        case 'payment_pending':
            return 'menunggu';
        case 'rundown_low':
            return `H-${action.days ?? 0}`;
        case 'rundown_missing':
            return `rundown · H-${action.days ?? 0}`;
        case 'crew_missing':
            return `kru · H-${action.days ?? 0}`;
    }
}

export function ActionQueuePanel({ actions }: { actions: DashboardAction[] }) {
    return (
        <Panel className="max-h-[320px] overflow-hidden">
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-dash-muted text-xs font-medium">Perlu tindakan</h2>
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
                <div className="dash-scroll -mr-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
                    {actions.map((action, index) => {
                        const Icon = iconByKind[action.kind];

                        return (
                            <Link
                                key={`${action.kind}-${action.project}-${index}`}
                                href={action.href}
                                className="group flex items-start gap-3 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:outline-none"
                            >
                                <span
                                    className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border transition-[transform,color] duration-200 group-hover:scale-105 group-hover:-rotate-3 motion-reduce:transform-none ${toneByKind[action.kind]}`}
                                >
                                    <Icon className="size-4" strokeWidth={1.8} />
                                </span>

                                <span className="min-w-0 flex-1">
                                    <span className="text-dash-ink block truncate text-[13px] font-semibold transition-colors group-hover:text-white">
                                        {action.title}
                                    </span>
                                    <span className="text-dash-muted mt-0.5 block truncate text-xs">{action.project}</span>
                                </span>

                                <span className="shrink-0 text-right tabular-nums">
                                    <span className="text-dash-ink block text-[13px] font-semibold">{actionValue(action)}</span>
                                    <span className="text-dash-muted mt-0.5 block text-xs">{actionContext(action)}</span>
                                </span>
                            </Link>
                        );
                    })}
                </div>
            )}

            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="text-dash-muted text-[10px]">Prioritas otomatis</span>
                <Link
                    href={route('projects.index')}
                    className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-accent/70 inline-flex items-center gap-1 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    Semua acara
                    <ArrowUpRight className="size-3" />
                </Link>
            </div>
        </Panel>
    );
}
