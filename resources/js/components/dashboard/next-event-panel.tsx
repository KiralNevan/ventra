import { Link } from '@inertiajs/react';
import { ArrowUpRight, MapPin } from 'lucide-react';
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
                <p className="text-dash-muted text-xs font-medium">Acara berikutnya</p>
                <p className="font-display text-dash-ink mt-3 text-3xl font-bold tracking-tight">Belum ada acara aktif</p>
                <p className="text-dash-muted mt-2 max-w-md text-sm leading-relaxed">
                    Begitu ada acara berstatus aktif dengan tanggal mendatang, ringkasannya muncul di sini.
                </p>
                {canManage && (
                    <Link
                        href={route('projects.create')}
                        className="bg-dash-accent mt-5 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#0b0d0b] transition-colors hover:bg-[#d8d3c6]"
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

    return (
        <Panel className="overflow-hidden p-0 md:p-0">
            <div className="grid flex-1 grid-cols-1 md:grid-cols-[176px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)_236px]">
                <div className="flex flex-col border-b border-white/[0.07] p-5 md:border-r md:border-b-0 lg:p-6">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-dash-muted text-xs font-medium">Berikutnya</p>
                        <span className="border-dash-accent/20 bg-dash-accent/10 text-dash-accent rounded-full border px-2 py-0.5 text-[11px] font-semibold">
                            {countdown}
                        </span>
                    </div>

                    <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                        <span className="font-display text-dash-soft block text-[4.8rem] leading-[0.78] font-extrabold tracking-[-0.06em] tabular-nums">
                            {formatDay(event.event_date)}
                        </span>
                        <span className="text-dash-ink mt-3 block text-xs font-semibold tracking-[0.16em] uppercase">
                            {formatMonth(event.event_date)} {formatYear(event.event_date)}
                        </span>
                        <span className="text-dash-muted mt-1 block text-xs">{formatWeekday(event.event_date)}</span>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-7 p-5 md:p-6">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="bg-dash-accent size-1.5 rounded-full" />
                            <span className="text-dash-muted text-xs font-medium">{event.status_label}</span>
                        </div>

                        <h2 className="font-display text-dash-ink mt-3 text-3xl leading-[0.95] font-bold tracking-[-0.03em] sm:text-4xl">
                            {event.title}
                        </h2>

                        <p className="text-dash-muted mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span>{event.client_name}</span>
                            {venue && (
                                <>
                                    <span className="text-white/20">/</span>
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin className="size-3 shrink-0" />
                                        {venue}
                                    </span>
                                </>
                            )}
                        </p>
                    </div>

                    <div className="text-dash-muted flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                        <span className="flex items-center gap-2">
                            <AvatarStack initials={event.crew_initials} compact />
                            {event.crew_count} kru
                        </span>
                        <span>{event.rundown_total} sesi</span>
                        <span>{event.readiness}% rundown siap</span>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-6 border-t border-white/[0.07] p-5 md:col-span-2 md:flex-row md:items-end md:gap-8 md:p-6 lg:col-span-1 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l">
                    <div className="md:flex-1">
                        <p className="text-dash-muted text-xs font-medium">Kesiapan rundown</p>
                        <div className="mt-3 flex items-end gap-2">
                            <span className="font-display text-dash-soft text-5xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                                {event.readiness}%
                            </span>
                            <span className="text-dash-muted mb-1 text-xs">{event.rundown_total} sesi</span>
                        </div>
                        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                            <div className="bg-dash-accent h-full rounded-full transition-[width]" style={{ width: `${event.readiness}%` }} />
                        </div>
                    </div>

                    <Link
                        href={route('projects.show', { project: event.id })}
                        className="text-dash-ink focus-visible:ring-dash-accent/70 group inline-flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-[13px] font-semibold transition-colors hover:text-white focus-visible:ring-2 focus-visible:outline-none md:shrink-0 md:border-t-0 md:pt-0 lg:border-t lg:pt-4"
                    >
                        Buka control room
                        <ArrowUpRight className="text-dash-muted group-hover:text-dash-accent size-4 transition-colors" />
                    </Link>
                </div>
            </div>
        </Panel>
    );
}
