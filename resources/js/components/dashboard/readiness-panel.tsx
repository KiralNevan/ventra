import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { CaretDown } from '@phosphor-icons/react';
import { useState } from 'react';
import { CountUp } from './count-up';
import { formatShortDate } from './format';
import { AvatarStack, Panel, PanelHeading, PanelLegend } from './panel';
import { type ReadinessProject } from './types';

function dayLabel(days: number): string {
    if (days === 0) {
        return 'Hari ini';
    }

    return days === 1 ? 'Besok' : `H-${days}`;
}

export function ReadinessPanel({ projects }: { projects: ReadinessProject[] }) {
    const [expanded, setExpanded] = useState(false);
    const visibleProjects = expanded ? projects : projects.slice(0, 3);
    const totalSessions = projects.reduce((total, project) => total + project.total, 0);
    const totalDone = projects.reduce((total, project) => total + project.done, 0);
    const totalLive = projects.reduce((total, project) => total + project.in_progress, 0);
    const totalPending = projects.reduce((total, project) => total + project.pending, 0);
    const averageReadiness = totalSessions > 0 ? Math.round((totalDone / totalSessions) * 100) : 0;

    return (
        <Panel>
            <PanelHeading title="Kesiapan rundown" actionHref={route('projects.index')} actionLabel="Buka proyek">
                <p className="text-dash-muted mt-1 text-xs">Progres sesi dan kru dari acara terdekat.</p>
            </PanelHeading>

            {projects.length === 0 ? (
                <div className="flex flex-1 flex-col justify-center py-5">
                    <p className="font-display text-dash-ink text-2xl font-bold">Belum ada acara aktif</p>
                    <p className="text-dash-muted mt-2 max-w-sm text-xs leading-relaxed">
                        Rundown setiap acara akan muncul di sini begitu proyek berstatus aktif.
                    </p>
                    <Link
                        href={route('projects.create')}
                        className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90 mt-4 inline-flex w-fit items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors"
                    >
                        Buat acara
                    </Link>
                </div>
            ) : (
                <>
                    <div className="flex items-end justify-between gap-4">
                        <p className="text-dash-muted text-xs">Rata-rata dari {projects.length} acara terdekat</p>
                        <span className="font-display text-dash-soft text-2xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                            <CountUp value={averageReadiness} suffix="%" />
                        </span>
                    </div>

                    <div key={expanded ? 'expanded' : 'collapsed'} className="dash-tab-panel mt-4 flex flex-1 flex-col gap-4">
                        {visibleProjects.map((project, index) => {
                            const donePercent = project.total > 0 ? (project.done / project.total) * 100 : 0;
                            const livePercent = project.total > 0 ? (project.in_progress / project.total) * 100 : 0;
                            const pendingPercent = project.total > 0 ? (project.pending / project.total) * 100 : 0;

                            return (
                                <Link
                                    key={project.id}
                                    href={route('projects.show', { project: project.id })}
                                    className="group focus-visible:ring-dash-accent/70 block transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    <div className="flex items-baseline justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-dash-ink truncate text-[13px] font-semibold" title={project.title}>
                                                {project.title}
                                            </p>
                                            <p className="text-dash-muted mt-0.5 text-xs">
                                                {project.event_date ? formatShortDate(project.event_date) : 'Tanggal belum diisi'}
                                                <span className="text-dash-muted/40"> / </span>
                                                {dayLabel(project.days_until)}
                                                <span className="text-dash-muted/40"> / </span>
                                                {project.total} sesi
                                            </p>
                                        </div>
                                        <span className="font-display text-dash-soft group-hover:text-dash-accent shrink-0 text-xl leading-none font-bold tracking-[-0.03em] tabular-nums transition-colors">
                                            <CountUp value={project.readiness} suffix="%" />
                                        </span>
                                    </div>

                                    {project.total === 0 ? (
                                        <div className="border-dash-line mt-2 h-1.5 rounded-full border border-dashed" />
                                    ) : (
                                        <div className="bg-foreground/10 mt-2 flex h-1.5 overflow-hidden rounded-full">
                                            {project.done > 0 && (
                                                <span
                                                    className="dash-segment bg-dash-accent h-full"
                                                    style={{ width: `${donePercent}%`, animationDelay: `${index * 60}ms` }}
                                                />
                                            )}
                                            {project.in_progress > 0 && (
                                                <span
                                                    className="dash-segment bg-dash-warn h-full"
                                                    style={{ width: `${livePercent}%`, animationDelay: `${index * 60 + 80}ms` }}
                                                />
                                            )}
                                            {project.pending > 0 && (
                                                <span
                                                    className="dash-segment bg-dash-dim h-full"
                                                    style={{ width: `${pendingPercent}%`, animationDelay: `${index * 60 + 160}ms` }}
                                                />
                                            )}
                                        </div>
                                    )}

                                    <div className="text-dash-muted mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
                                        {project.total === 0 ? (
                                            <span>Belum ada sesi rundown</span>
                                        ) : (
                                            <>
                                                <span>{project.done} selesai</span>
                                                <span>{project.in_progress} berjalan</span>
                                                <span>{project.pending} menunggu</span>
                                            </>
                                        )}

                                        <span className="ml-auto flex items-center gap-1.5">
                                            {project.crew_count > 0 ? (
                                                <>
                                                    <AvatarStack initials={project.crew_initials} compact />
                                                    <span>{project.crew_count} kru</span>
                                                </>
                                            ) : (
                                                <span>Belum ada kru</span>
                                            )}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {projects.length > 3 && (
                        <button
                            type="button"
                            onClick={() => setExpanded((current) => !current)}
                            aria-expanded={expanded}
                            className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-accent/70 mt-4 inline-flex w-fit items-center gap-1.5 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {expanded ? 'Ringkas daftar' : `Lihat semua ${projects.length} acara`}
                            <CaretDown size={14} weight="bold" className={cn('transition-transform', expanded && 'rotate-180')} />
                        </button>
                    )}

                    <PanelLegend
                        items={[
                            { label: `Selesai ${totalDone}`, className: 'bg-dash-accent' },
                            { label: `Berjalan ${totalLive}`, className: 'bg-dash-warn' },
                            { label: `Menunggu ${totalPending}`, className: 'bg-dash-dim' },
                        ]}
                        trailing={`${totalSessions} sesi`}
                    />
                </>
            )}
        </Panel>
    );
}
