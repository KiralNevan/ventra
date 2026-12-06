import { Link } from '@inertiajs/react';
import { ArrowUpRight, MapPin } from '@phosphor-icons/react';
import { CountUp } from './count-up';
import { formatDay, formatMonth, formatWeekday, formatYear } from './format';
import { AvatarStack, Panel } from './panel';
import { type CalendarEvent } from './types';

function countdownLabel(days: number): string {
    if (days === 0) {
        return 'Hari ini';
    }

    if (days === 1) {
        return 'Besok';
    }

    return `H-${days}`;
}

export function NextEventPanel({ event, canManage }: { event: CalendarEvent | null; canManage: boolean }) {
    if (event === null) {
        return (
            <Panel className="justify-center">
                <p className="text-dash-muted text-xs font-medium">Berikutnya</p>
                <p className="font-display text-dash-ink mt-3 text-3xl font-bold tracking-tight">Belum ada acara aktif</p>
                <p className="text-dash-muted mt-2 max-w-md text-sm leading-relaxed">
                    Begitu ada acara berstatus aktif dengan tanggal mendatang, ringkasannya muncul di sini.
                </p>
                {canManage && (
                    <Link
                        href={route('projects.create')}
                        className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90 mt-5 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors"
                    >
                        Buat acara
                        <ArrowUpRight className="size-3.5" />
                    </Link>
                )}
            </Panel>
        );
    }

    const venue = event.venue?.trim();
    const countdown = countdownLabel(event.days_until);
    const donePercent = event.rundown_total > 0 ? (event.rundown_done / event.rundown_total) * 100 : 0;
    const livePercent = event.rundown_total > 0 ? (event.rundown_live / event.rundown_total) * 100 : 0;
    const pendingPercent = event.rundown_total > 0 ? (event.rundown_pending / event.rundown_total) * 100 : 0;

    return (
        <Panel className="overflow-hidden p-0 md:p-0">
            <div className="grid flex-1 grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[210px_minmax(0,1fr)]">
                <div className="bg-foreground/[0.03] flex flex-col p-5 md:p-6">
                    <p className="text-dash-muted text-xs font-medium">Berikutnya</p>

                    <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                        <span className="font-display text-dash-soft block text-[4.8rem] leading-[0.78] font-extrabold tracking-[-0.06em] tabular-nums">
                            {formatDay(event.event_date)}
                        </span>
                        <span className="text-dash-ink mt-3 block text-xs font-semibold tracking-[0.16em] uppercase">
                            {formatMonth(event.event_date)} {formatYear(event.event_date)}
                        </span>
                        <span className="text-dash-muted mt-1 block text-xs">{formatWeekday(event.event_date)}</span>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-5 p-5 md:p-6">
                    <div>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className="bg-dash-accent size-1.5 rounded-full" />
                                <span className="text-dash-muted text-xs font-medium">{event.status_label}</span>
                            </div>

                            <span className="border-dash-accent/20 bg-dash-accent/10 text-dash-accent rounded-full border px-2 py-0.5 text-[11px] font-semibold">
                                {countdown}
                            </span>
                        </div>

                        <h2 className="font-display text-dash-ink mt-3 max-w-2xl text-3xl leading-[0.95] font-bold tracking-[-0.03em] sm:text-4xl">
                            {event.title}
                        </h2>

                        <p className="text-dash-muted mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span>{event.client_name}</span>
                            {venue && (
                                <>
                                    <span className="text-dash-muted/40">/</span>
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin size={12} weight="bold" className="shrink-0" />
                                        {venue}
                                    </span>
                                </>
                            )}
                        </p>
                    </div>

                    <div>
                        <div className="flex items-end justify-between gap-4">
                            <p className="text-dash-muted text-xs font-medium">Kesiapan rundown</p>
                            <div className="flex items-baseline gap-2">
                                <span className="font-display text-dash-soft text-4xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                                    <CountUp value={event.readiness} suffix="%" />
                                </span>
                                <span className="text-dash-muted text-xs">{event.rundown_total} sesi</span>
                            </div>
                        </div>

                        {event.rundown_total === 0 ? (
                            <div className="border-dash-line mt-3 h-1.5 rounded-full border border-dashed" />
                        ) : (
                            <div className="bg-foreground/10 mt-3 flex h-1.5 overflow-hidden rounded-full">
                                {event.rundown_done > 0 && (
                                    <span className="dash-segment bg-dash-accent h-full" style={{ width: `${donePercent}%` }} />
                                )}
                                {event.rundown_live > 0 && (
                                    <span className="dash-segment bg-dash-warn h-full" style={{ width: `${livePercent}%`, animationDelay: '80ms' }} />
                                )}
                                {event.rundown_pending > 0 && (
                                    <span
                                        className="dash-segment bg-dash-dim h-full"
                                        style={{ width: `${pendingPercent}%`, animationDelay: '160ms' }}
                                    />
                                )}
                            </div>
                        )}

                        <div className="text-dash-muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
                            {event.rundown_total === 0 ? (
                                <span>Belum ada sesi rundown</span>
                            ) : (
                                <>
                                    <span>{event.rundown_done} selesai</span>
                                    <span>{event.rundown_live} berjalan</span>
                                    <span>{event.rundown_pending} menunggu</span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-dash-muted flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                            <span className="flex items-center gap-2">
                                <AvatarStack initials={event.crew_initials} compact />
                                {event.crew_count} kru
                            </span>
                            <span>{event.rundown_total} sesi</span>
                        </div>

                        <Link
                            href={route('projects.show', { project: event.id })}
                            className="text-dash-ink focus-visible:ring-dash-accent/70 group hover:text-dash-ink inline-flex items-center gap-3 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            Buka control room
                            <ArrowUpRight
                                size={16}
                                weight="bold"
                                className="text-dash-muted group-hover:text-dash-accent transition-[transform,color] duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none"
                            />
                        </Link>
                    </div>
                </div>
            </div>
        </Panel>
    );
}
