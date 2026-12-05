import { addDays, diffDays, parseDateOnly } from './format';
import { Panel, PanelHeading, PanelLegend } from './panel';
import { type TimelineProject } from './types';

export function SchedulePanel({
    timeline,
    today,
    upcoming,
    active,
}: {
    timeline: TimelineProject[];
    today: string;
    upcoming: number;
    active: number;
}) {
    const todayDate = parseDateOnly(today);
    const days = Array.from({ length: 28 }, (_, index) => addDays(todayDate, index));
    const nextProject = timeline
        .filter((project) => project.days_until >= 0 && project.status === 'ACTIVE')
        .sort((first, second) => first.days_until - second.days_until)[0];

    const counts = days.map(
        (day) => timeline.filter((project) => project.status !== 'CANCELLED' && diffDays(day, parseDateOnly(project.event_date)) === 0).length,
    );
    const maxCount = Math.max(...counts, 1);

    return (
        <Panel>
            <PanelHeading title="Jadwal" actionHref={route('projects.index')} actionLabel="Buka proyek" />

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <span className="font-display text-dash-lime text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">
                        {upcoming}
                    </span>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Acara mendatang</p>
                </div>
                <div>
                    <span className="font-display text-dash-bone text-[2.1rem] leading-none font-bold tracking-[-0.04em] tabular-nums">{active}</span>
                    <p className="text-dash-muted mt-2 text-[10px] font-medium tracking-[0.12em] uppercase">Sedang berjalan</p>
                </div>
            </div>

            <div className="mt-5 flex h-24 items-end gap-[3px] rounded-2xl border border-white/[0.05] bg-black/20 p-3">
                {days.map((day, index) => {
                    const count = counts[index];
                    const height = count > 0 ? 34 + (count / maxCount) * 66 : 10;

                    return (
                        <span
                            key={day.toISOString()}
                            className={`flex-1 rounded-full ${count > 0 ? 'bg-dash-lime' : 'bg-white/[0.06]'}`}
                            style={{ height: `${height}%` }}
                            title={`${day.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}: ${count} acara`}
                        />
                    );
                })}
            </div>

            <div className="text-dash-muted mt-2 flex justify-between text-[9px] font-medium tracking-[0.14em] uppercase">
                <span>Hari ini</span>
                <span>4 minggu</span>
            </div>

            <PanelLegend
                items={[{ label: 'Hari acara', className: 'bg-dash-lime' }]}
                trailing={nextProject ? `Berikutnya: ${nextProject.title}` : 'Belum ada acara'}
            />
        </Panel>
    );
}
