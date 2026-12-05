import { CalendarDays, Gauge, ListChecks, UsersRound } from 'lucide-react';
import { type DashboardStats, type ReadinessProject } from './types';

export function DashboardStatsStrip({ stats, readiness }: { stats: DashboardStats; readiness: ReadinessProject[] }) {
    const totalSessions = readiness.reduce((total, project) => total + project.total, 0);
    const doneSessions = readiness.reduce((total, project) => total + project.done, 0);
    const averageReadiness = totalSessions > 0 ? Math.round((doneSessions / totalSessions) * 100) : 0;
    const lowReadiness = readiness.filter((project) => project.readiness < 60).length;

    const items = [
        {
            label: 'Acara aktif',
            value: stats.active_projects,
            hint: `${stats.upcoming_projects} acara mendatang`,
            icon: CalendarDays,
        },
        {
            label: 'Sesi rundown',
            value: totalSessions,
            hint: `${doneSessions} sesi selesai`,
            icon: ListChecks,
        },
        {
            label: 'Kru terlibat',
            value: stats.crew_members,
            hint: 'di acara yang sedang aktif',
            icon: UsersRound,
        },
        {
            label: 'Rata-rata siap',
            value: `${averageReadiness}%`,
            hint: lowReadiness > 0 ? `${lowReadiness} acara di bawah 60%` : 'Semua acara di atas 60%',
            icon: Gauge,
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {items.map((item) => (
                <section key={item.label} className="dash-panel flex min-w-0 flex-col justify-between gap-4 p-4 md:p-5">
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-dash-muted text-[11px] font-medium">{item.label}</p>
                        <item.icon className="text-dash-muted size-4 shrink-0" strokeWidth={1.7} />
                    </div>

                    <div>
                        <p className="font-display text-dash-ink text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">{item.value}</p>
                        <p className="text-dash-muted mt-1.5 text-[10px]">{item.hint}</p>
                    </div>
                </section>
            ))}
        </div>
    );
}
