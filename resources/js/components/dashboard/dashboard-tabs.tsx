import { cn } from '@/lib/utils';

export type DashboardView = 'jadwal' | 'kalender' | 'keuangan';

const tabs: Array<{ id: DashboardView; label: string }> = [
    { id: 'jadwal', label: 'Jadwal' },
    { id: 'kalender', label: 'Kalender' },
    { id: 'keuangan', label: 'Keuangan' },
];

export function DashboardTabs({
    view,
    onChange,
    showFinance,
}: {
    view: DashboardView;
    onChange: (view: DashboardView) => void;
    showFinance: boolean;
}) {
    const items = showFinance ? tabs : tabs.filter((tab) => tab.id !== 'keuangan');
    const activeIndex = Math.max(
        0,
        items.findIndex((tab) => tab.id === view),
    );

    const move = (direction: number) => {
        const next = items[(activeIndex + direction + items.length) % items.length];
        onChange(next.id);
    };

    return (
        <div
            role="tablist"
            aria-label="Tampilan dashboard"
            className="relative grid w-full max-w-sm rounded-full border border-white/10 bg-white/[0.025] p-1"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
            <span
                aria-hidden="true"
                className="absolute inset-y-1 left-1 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-transform duration-200 ease-out motion-reduce:transition-none"
                style={{
                    width: `calc((100% - 0.5rem) / ${items.length})`,
                    transform: `translateX(${activeIndex * 100}%)`,
                }}
            />

            {items.map((tab) => {
                const active = tab.id === view;

                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        id={`dashboard-tab-${tab.id}`}
                        aria-controls={`dashboard-panel-${tab.id}`}
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(tab.id)}
                        onKeyDown={(event) => {
                            if (event.key === 'ArrowRight') {
                                event.preventDefault();
                                move(1);
                            }

                            if (event.key === 'ArrowLeft') {
                                event.preventDefault();
                                move(-1);
                            }
                        }}
                        className={cn(
                            'relative z-10 flex h-9 items-center justify-center rounded-full px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:outline-none',
                            active ? 'text-dash-ink' : 'text-dash-muted hover:text-dash-ink',
                        )}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
