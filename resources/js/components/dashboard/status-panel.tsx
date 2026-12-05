import { Check, TrendingUp } from 'lucide-react';
import { Panel, PanelHeading } from './panel';
import { type StatusBreakdown } from './types';

const dotTone: Record<string, string> = {
    ACTIVE: 'bg-dash-accent',
    COMPLETED: 'bg-dash-soft',
    DRAFT: 'bg-dash-warn',
    CANCELLED: 'bg-white/25',
};

function buildDots(breakdown: StatusBreakdown[], total: number): string[] {
    if (total === 0) {
        return Array.from({ length: 100 }, () => 'bg-white/[0.07]');
    }

    const dots: string[] = [];
    let remaining = 100;

    breakdown.forEach((entry, index) => {
        const isLast = index === breakdown.length - 1;
        const share = isLast ? remaining : Math.min(remaining, Math.round((entry.count / total) * 100));
        const tone = dotTone[entry.status] ?? 'bg-white/15';

        for (let dot = 0; dot < share; dot += 1) {
            dots.push(tone);
        }

        remaining -= share;
    });

    while (dots.length < 100) {
        dots.push('bg-white/[0.07]');
    }

    return dots.slice(0, 100);
}

export function StatusPanel({ breakdown, total }: { breakdown: StatusBreakdown[]; total: number }) {
    const active = breakdown.find((entry) => entry.status === 'ACTIVE');
    const completed = breakdown.find((entry) => entry.status === 'COMPLETED');
    const dots = buildDots(breakdown, total);

    return (
        <Panel>
            <PanelHeading title="Status proyek" actionHref={route('projects.index')} actionLabel="Buka proyek" />

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <div className="flex items-start gap-1">
                        <span className="font-display text-dash-accent text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">
                            {active?.percent ?? 0}%
                        </span>
                        <TrendingUp className="text-dash-accent/80 mt-1.5 size-3.5" strokeWidth={2.4} />
                    </div>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Aktif</p>
                    <p className="text-dash-ink mt-0.5 text-xs">{active?.count ?? 0} acara berjalan</p>
                </div>

                <div>
                    <div className="flex items-start gap-1">
                        <span className="font-display text-dash-soft text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">
                            {completed?.percent ?? 0}%
                        </span>
                        <Check className="text-dash-soft/70 mt-1.5 size-3.5" strokeWidth={2.4} />
                    </div>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Selesai</p>
                    <p className="text-dash-ink mt-0.5 text-xs">{completed?.count ?? 0} acara tuntas</p>
                </div>
            </div>

            <div className="mt-5 flex justify-center">
                <div className="grid w-[170px] grid-cols-10 gap-[5px] rounded-2xl border border-white/[0.05] bg-black/20 p-2.5" aria-hidden="true">
                    {dots.map((tone, index) => (
                        <span key={index} className={`aspect-square rounded-full ${tone}`} />
                    ))}
                </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                {breakdown.map((entry) => (
                    <div key={entry.status} className="flex items-center gap-2 text-[10px]">
                        <span className={`size-1.5 shrink-0 rounded-full ${dotTone[entry.status] ?? 'bg-white/15'}`} />
                        <span className="text-dash-muted truncate">{entry.label}</span>
                        <span className="text-dash-ink ml-auto font-semibold tabular-nums">{entry.count}</span>
                    </div>
                ))}
            </div>
            <p className="sr-only">{breakdown.map((entry) => `${entry.label}: ${entry.count} proyek`).join(', ')}</p>

            <div className="text-dash-muted mt-auto flex items-center justify-between border-t border-white/[0.06] pt-3 text-[10px]">
                <span>Total portofolio</span>
                <span className="text-dash-ink font-semibold">{total} proyek</span>
            </div>
        </Panel>
    );
}
