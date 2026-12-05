import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { addDays, clamp, diffDays, formatDay, formatMonth, formatShortDate, parseDateOnly } from './format';
import { AvatarStack, Panel, PanelHeading, PanelLegend } from './panel';
import { type TimelineProject } from './types';

type Tone = 'lime' | 'amber' | 'bone' | 'draft' | 'muted';

const toneClass: Record<Tone, string> = {
    lime: 'border border-dash-lime/50 bg-dash-lime text-[#071006]',
    amber: 'border border-dash-amber/50 bg-dash-amber text-[#1a0f04]',
    bone: 'border border-dash-bone/60 bg-dash-bone text-[#0a0f08]',
    draft: 'border border-dashed border-white/20 bg-dash-dim text-dash-bone',
    muted: 'border border-dashed border-white/15 bg-transparent text-dash-muted',
};

function toneFor(project: TimelineProject): Tone {
    if (project.status === 'CANCELLED') {
        return 'muted';
    }

    if (project.status === 'DRAFT') {
        return 'draft';
    }

    if (project.status === 'COMPLETED') {
        return 'bone';
    }

    if (project.days_until >= 0 && project.days_until <= 7 && project.readiness < 60) {
        return 'amber';
    }

    return 'lime';
}

function countdownFor(daysUntil: number): string {
    if (daysUntil === 0) {
        return 'Hari ini';
    }

    if (daysUntil > 0) {
        return `H-${daysUntil}`;
    }

    return `${Math.abs(daysUntil)} hari lalu`;
}

export function TimelinePanel({ projects, today, rangeDays }: { projects: TimelineProject[]; today: string; rangeDays: number }) {
    const todayDate = parseDateOnly(today);
    const windowStart = addDays(todayDate, -7);
    const windowEnd = addDays(todayDate, rangeDays);
    const totalDays = Math.max(diffDays(windowStart, windowEnd), 1);
    const todayPercent = clamp((diffDays(windowStart, todayDate) / totalDays) * 100, 0, 100);
    const ticks = Array.from({ length: 5 }, (_, index) => addDays(windowStart, Math.round((totalDays * index) / 4)));

    return (
        <Panel className="p-0 md:p-0">
            <div className="p-5 pb-0 md:p-6 md:pb-0">
                <PanelHeading title="Timeline acara" actionHref={route('projects.index')} actionLabel="Buka semua proyek">
                    <p className="text-dash-muted mt-2 text-xs">Runway persiapan menuju hari-H. Bar menunjukkan kesiapan rundown.</p>
                </PanelHeading>
            </div>

            {projects.length === 0 ? (
                <div className="flex flex-1 flex-col items-start justify-center px-5 py-12 md:px-6">
                    <p className="font-display text-dash-ink text-2xl font-bold">Tidak ada acara di periode ini</p>
                    <p className="text-dash-muted mt-2 max-w-sm text-xs leading-relaxed">
                        Coba ubah filter periode atau status, atau buat acara baru untuk mulai menyusun runway.
                    </p>
                    <Link
                        href={route('projects.index')}
                        className="border-dash-lime/30 bg-dash-lime/10 text-dash-lime hover:bg-dash-lime/15 mt-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors"
                    >
                        Lihat semua acara
                        <ArrowUpRight className="size-3" />
                    </Link>
                </div>
            ) : (
                <>
                    <div
                        className="dash-scroll mt-5 overflow-x-auto px-5 pb-1 md:px-6"
                        tabIndex={0}
                        aria-label="Timeline acara, geser ke samping bila layar sempit"
                    >
                        <div className="min-w-[420px]">
                            <div className="grid grid-cols-[170px_minmax(0,1fr)] gap-4">
                                <div className="flex items-end pb-2">
                                    <span className="text-dash-muted text-[9px] font-medium tracking-[0.18em] uppercase">Acara</span>
                                </div>
                                <div className="relative h-9">
                                    {ticks.map((tick, index) => {
                                        const percent = (diffDays(windowStart, tick) / totalDays) * 100;
                                        const alignment = index === 0 ? '' : index === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2';

                                        return (
                                            <span
                                                key={tick.toISOString()}
                                                className={cn(
                                                    'text-dash-muted absolute bottom-0 text-[9px] font-medium tracking-[0.08em] uppercase',
                                                    alignment,
                                                )}
                                                style={{ left: `${percent}%` }}
                                            >
                                                {formatShortDate(tick)}
                                            </span>
                                        );
                                    })}

                                    <span
                                        className="text-dash-lime absolute top-0 -translate-x-1/2 text-[8px] font-semibold tracking-[0.14em] uppercase"
                                        style={{ left: `${todayPercent}%` }}
                                    >
                                        Hari ini
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-[170px_minmax(0,1fr)] gap-4">
                                <div>
                                    {projects.map((project) => (
                                        <div key={project.id} className="flex h-14 items-center gap-2.5 border-t border-white/[0.055] pr-2">
                                            <div className="w-9 shrink-0 rounded-xl border border-white/[0.06] bg-white/[0.035] py-1 text-center">
                                                <span className="font-display text-dash-ink block text-base leading-none font-bold tracking-tight tabular-nums">
                                                    {formatDay(project.event_date)}
                                                </span>
                                                <span className="text-dash-muted mt-0.5 block text-[7px] font-semibold tracking-[0.12em] uppercase">
                                                    {formatMonth(project.event_date)}
                                                </span>
                                            </div>

                                            <div className="min-w-0">
                                                <Link
                                                    href={route('projects.show', { project: project.id })}
                                                    className="text-dash-ink hover:text-dash-lime focus-visible:ring-dash-lime/70 block truncate text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                                >
                                                    {project.title}
                                                </Link>
                                                <p className="text-dash-muted mt-0.5 truncate text-[9px]">
                                                    {project.client_name} · {countdownFor(project.days_until)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="relative">
                                    {ticks.map((tick, index) => {
                                        const percent = (diffDays(windowStart, tick) / totalDays) * 100;

                                        return (
                                            <span
                                                key={`${tick.toISOString()}-line`}
                                                className={cn(
                                                    'pointer-events-none absolute inset-y-0 border-l border-dashed border-white/[0.055]',
                                                    index === 0 && 'border-white/[0.08]',
                                                )}
                                                style={{ left: `${percent}%` }}
                                            />
                                        );
                                    })}

                                    <span
                                        className="border-dash-lime/30 pointer-events-none absolute inset-y-0 z-0 border-l border-dashed"
                                        style={{ left: `${todayPercent}%` }}
                                    />

                                    {projects.map((project) => {
                                        const eventDate = parseDateOnly(project.event_date);
                                        const createdDate = project.created_at ? parseDateOnly(project.created_at) : addDays(eventDate, -7);
                                        const startDate =
                                            createdDate < windowStart ? windowStart : createdDate > eventDate ? addDays(eventDate, -1) : createdDate;
                                        const endDate = eventDate > windowEnd ? windowEnd : eventDate;
                                        const left = clamp((diffDays(windowStart, startDate) / totalDays) * 100, 0, 98);
                                        const right = clamp((diffDays(windowStart, endDate) / totalDays) * 100, left + 4, 100);
                                        const width = Math.max(right - left, 4);
                                        const tone = toneFor(project);
                                        const showLabel = width > 9;
                                        const showCountdown = width > 16;
                                        const showAvatars = width > 30;
                                        const visibleLabel = project.status === 'CANCELLED' ? 'Batal' : `${project.readiness}%`;
                                        const countdown = countdownFor(project.days_until);
                                        const visibleText = `${showLabel ? visibleLabel : ''}${showCountdown ? countdown : ''}${showAvatars ? project.crew_initials.join('') : ''}`;
                                        const accessibleLabel =
                                            visibleText !== ''
                                                ? `${visibleText} — ${project.title}, ${project.crew_count} kru`
                                                : `${project.title}, ${project.crew_count} kru, ${countdown}`;

                                        return (
                                            <div key={project.id} className="relative z-10 flex h-14 items-center border-t border-white/[0.055]">
                                                <Link
                                                    href={route('projects.show', { project: project.id })}
                                                    className={cn(
                                                        'group focus-visible:ring-dash-lime/70 absolute top-1/2 flex h-8 -translate-y-1/2 items-center gap-2 overflow-hidden rounded-full px-2.5 shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)] transition-[filter] hover:brightness-105 focus-visible:ring-2 focus-visible:outline-none',
                                                        toneClass[tone],
                                                    )}
                                                    style={{ left: `${left}%`, width: `${width}%` }}
                                                    title={`${project.title} — ${project.readiness}% rundown siap, ${project.crew_count} kru, ${countdown}`}
                                                    aria-label={accessibleLabel}
                                                >
                                                    {showLabel && <span className="shrink-0 text-[10px] font-bold tabular-nums">{visibleLabel}</span>}

                                                    {(showCountdown || showAvatars) && (
                                                        <span className="ml-auto flex shrink-0 items-center gap-1.5 overflow-hidden">
                                                            {showCountdown && (
                                                                <span className="text-[8px] font-semibold opacity-70">{countdown}</span>
                                                            )}
                                                            {showAvatars && <AvatarStack initials={project.crew_initials} compact />}
                                                        </span>
                                                    )}
                                                </Link>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-5 pt-4 md:p-6 md:pt-4">
                        <PanelLegend
                            items={[
                                { label: 'Siap', className: 'bg-dash-lime' },
                                { label: 'Perlu perhatian', className: 'bg-dash-amber' },
                                { label: 'Selesai', className: 'bg-dash-bone' },
                                { label: 'Draft', className: 'bg-dash-dim' },
                                { label: 'Batal', className: 'bg-white/25' },
                            ]}
                            trailing={`${projects.length} acara`}
                        />
                    </div>
                </>
            )}
        </Panel>
    );
}
