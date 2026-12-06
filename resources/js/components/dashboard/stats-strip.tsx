import { CalendarDots, Gauge, ListChecks, UsersThree } from '@phosphor-icons/react';
import { CountUp } from './count-up';
import { type DashboardStats, type ReadinessProject } from './types';

export function DashboardStatsStrip({ stats, readiness }: { stats: DashboardStats; readiness: ReadinessProject[] }) {
    const totalSessions = readiness.reduce((total, project) => total + project.total, 0);
    const doneSessions = readiness.reduce((total, project) => total + project.done, 0);
    const averageReadiness = totalSessions > 0 ? Math.round((doneSessions / totalSessions) * 100) : 0;
    const lowReadiness = readiness.filter((project) => project.readiness < 60).length;

    const items = [
        {
            label: 'Acara',
            value: stats.active_projects,
            suffix: '',
            hint: 'aktif',
            secondaryValue: stats.upcoming_projects,
            secondaryLabel: 'mendatang',
            icon: CalendarDots,
        },
        {
            label: 'Sesi rundown',
            value: totalSessions,
            suffix: '',
            hint: `${doneSessions} sesi selesai`,
            icon: ListChecks,
        },
        {
            label: 'Kru terlibat',
            value: stats.crew_members,
            suffix: '',
            hint: 'di acara yang sedang aktif',
            icon: UsersThree,
        },
        {
            label: 'Rata-rata siap',
            value: averageReadiness,
            suffix: '%',
            hint: lowReadiness > 0 ? `${lowReadiness} acara di bawah 60%` : 'Semua acara di atas 60%',
            icon: Gauge,
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {items.map((item) => (
                <section
                    key={item.label}
                    className="dash-panel group flex min-w-0 flex-col justify-between gap-4 p-5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-white/[0.14] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-6"
                >
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-dash-muted text-[11px] font-medium">{item.label}</p>
                        <item.icon
                            size={18}
                            weight="duotone"
                            className="text-dash-muted group-hover:text-dash-ink shrink-0 transition-[transform,color] duration-200 group-hover:scale-110 motion-reduce:transform-none"
                        />
                    </div>

                    {item.secondaryValue !== undefined ? (
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <p className="font-display text-dash-ink text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">
                                    <CountUp value={item.value} suffix={item.suffix} />
                                </p>
                                <p className="text-dash-muted mt-1.5 text-[10px]">{item.hint}</p>
                            </div>
                            <div>
                                <p className="font-display text-dash-ink text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">
                                    <CountUp value={item.secondaryValue} />
                                </p>
                                <p className="text-dash-muted mt-1.5 text-[10px]">{item.secondaryLabel}</p>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <p className="font-display text-dash-ink text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">
                                <CountUp value={item.value} suffix={item.suffix} />
                            </p>
                            <p className="text-dash-muted mt-1.5 text-[10px]">{item.hint}</p>
                        </div>
                    )}
                </section>
            ))}
        </div>
    );
}
