import { Link } from '@inertiajs/react';
import { Panel, PanelHeading, PanelLegend } from './panel';
import { type ReadinessProject } from './types';

export function ReadinessPanel({ projects }: { projects: ReadinessProject[] }) {
    const maxTotal = Math.max(...projects.map((project) => project.total), 1);
    const totalSessions = projects.reduce((total, project) => total + project.total, 0);
    const totalDone = projects.reduce((total, project) => total + project.done, 0);
    const totalLive = projects.reduce((total, project) => total + project.in_progress, 0);
    const totalPending = projects.reduce((total, project) => total + project.pending, 0);
    const averageReadiness = totalSessions > 0 ? Math.round((totalDone / totalSessions) * 100) : 0;

    return (
        <Panel className="overflow-hidden">
            <PanelHeading title="Kesiapan rundown" actionHref={route('projects.index')} actionLabel="Buka proyek" />

            {projects.length === 0 ? (
                <div className="flex flex-1 flex-col items-start justify-center py-6">
                    <p className="font-display text-dash-ink text-2xl font-bold">Belum ada acara aktif</p>
                    <p className="text-dash-muted mt-2 max-w-sm text-xs leading-relaxed">
                        Rundown setiap acara akan muncul di sini begitu proyek berstatus aktif.
                    </p>
                    <Link
                        href={route('projects.create')}
                        className="bg-dash-accent mt-4 inline-flex items-center rounded-full px-4 py-2 text-xs font-semibold text-[#0b0d0b] transition-colors hover:bg-[#bcc5b3]"
                    >
                        Buat acara
                    </Link>
                </div>
            ) : (
                <>
                    <div className="flex flex-1 items-end gap-4">
                        <div className="dash-scroll flex min-w-0 flex-1 items-end justify-between gap-2 overflow-x-auto pt-1 pb-2">
                            {projects.map((project, index) => {
                                const barHeight = project.total === 0 ? 44 : 54 + (project.total / maxTotal) * 62;

                                return (
                                    <div
                                        key={project.id}
                                        className="flex w-full max-w-[52px] min-w-[40px] flex-1 basis-0 flex-col items-center gap-2"
                                    >
                                        <span className="text-dash-muted text-[9px] font-semibold tabular-nums">{project.readiness}%</span>

                                        <div
                                            className="dash-bar relative w-9 rounded-full border border-white/[0.06] bg-black/35 p-[3px]"
                                            style={{ height: `${barHeight}px`, animationDelay: `${120 + index * 55}ms` }}
                                            title={`${project.title}: ${project.done} selesai, ${project.in_progress} berjalan, ${project.pending} menunggu`}
                                        >
                                            <div className="flex h-full w-full flex-col-reverse gap-[3px] overflow-hidden rounded-full">
                                                {project.done > 0 && (
                                                    <span
                                                        className="bg-dash-accent min-h-[3px] flex-1 rounded-full"
                                                        style={{ flexGrow: project.done }}
                                                    />
                                                )}
                                                {project.in_progress > 0 && (
                                                    <span
                                                        className="bg-dash-warn min-h-[3px] flex-1 rounded-full"
                                                        style={{ flexGrow: project.in_progress }}
                                                    />
                                                )}
                                                {project.pending > 0 && (
                                                    <span
                                                        className="bg-dash-soft min-h-[3px] flex-1 rounded-full"
                                                        style={{ flexGrow: project.pending }}
                                                    />
                                                )}
                                                {project.total === 0 && <span className="flex-1 rounded-full border border-dashed border-white/15" />}
                                            </div>
                                        </div>

                                        <p className="text-dash-muted line-clamp-2 h-7 text-center text-[9px] leading-[1.15]">
                                            {project.short_title}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="hidden w-36 shrink-0 self-stretch border-l border-white/[0.06] pl-5 md:flex">
                            <div className="flex flex-col justify-center">
                                <p className="text-dash-muted text-[9px] font-medium tracking-[0.14em] uppercase">Rata-rata siap</p>
                                <p className="font-display text-dash-accent mt-1 text-3xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                                    {averageReadiness}%
                                </p>
                                <p className="text-dash-muted mt-2 text-[9px] leading-relaxed">Dari {projects.length} acara aktif terdekat.</p>
                            </div>
                        </div>
                    </div>

                    <PanelLegend
                        items={[
                            { label: `Selesai ${totalDone}`, className: 'bg-dash-accent' },
                            { label: `Berjalan ${totalLive}`, className: 'bg-dash-warn' },
                            { label: `Menunggu ${totalPending}`, className: 'bg-dash-soft' },
                        ]}
                        trailing={`${totalSessions} sesi`}
                    />
                </>
            )}
        </Panel>
    );
}
