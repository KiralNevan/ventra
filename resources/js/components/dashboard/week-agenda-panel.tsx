import { Link } from '@inertiajs/react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { addDays, formatDay, formatMonth, formatWeekday, parseDateOnly } from './format';
import { Panel } from './panel';
import { type CalendarEvent } from './types';

function dateKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

function eventDot(event: CalendarEvent): string {
    if (event.status === 'CANCELLED') {
        return 'bg-foreground/25';
    }

    if (event.status === 'DRAFT') {
        return 'bg-dash-dim';
    }

    if (event.status === 'COMPLETED') {
        return 'bg-dash-soft';
    }

    if (event.days_until >= 0 && event.days_until <= 7 && event.readiness < 60) {
        return 'bg-dash-warn';
    }

    return 'bg-dash-accent';
}

export function WeekAgendaPanel({ events, today, onOpenCalendar }: { events: CalendarEvent[]; today: string; onOpenCalendar: () => void }) {
    const todayDate = parseDateOnly(today);
    const days = Array.from({ length: 7 }, (_, index) => addDays(todayDate, index));

    const eventsByDate = new Map<string, CalendarEvent[]>();

    for (const event of events) {
        if (event.status === 'CANCELLED') {
            continue;
        }

        const key = event.event_date;
        const list = eventsByDate.get(key) ?? [];
        list.push(event);
        eventsByDate.set(key, list);
    }

    const eventCount = days.reduce((total, day) => total + (eventsByDate.get(dateKey(day))?.length ?? 0), 0);

    return (
        <Panel>
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-dash-muted text-xs font-medium">7 hari ke depan</h2>
                    <p className="text-dash-muted mt-1 text-xs">Acara yang paling dekat untuk dipantau.</p>
                </div>

                <button
                    type="button"
                    onClick={onOpenCalendar}
                    className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-accent/70 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    Buka kalender
                    <ArrowUpRight size={12} weight="bold" />
                </button>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {days.map((day, index) => {
                    const key = dateKey(day);
                    const dayEvents = (eventsByDate.get(key) ?? []).slice().sort((first, second) => first.title.localeCompare(second.title));
                    const isToday = index === 0;

                    return (
                        <section
                            key={key}
                            className={
                                isToday
                                    ? 'border-dash-accent/25 bg-dash-accent/[0.045] hover:border-dash-accent/40 hover:bg-dash-accent/[0.065] rounded-2xl border p-3 transition-colors duration-200 motion-reduce:transition-none'
                                    : 'border-dash-line bg-foreground/[0.03] hover:border-foreground/20 hover:bg-foreground/[0.04] rounded-2xl border p-3 transition-colors duration-200 motion-reduce:transition-none'
                            }
                        >
                            <p className="text-dash-muted text-[10px] font-medium">{formatWeekday(day)}</p>
                            <p className="font-display text-dash-ink mt-2 text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">
                                {formatDay(day)}
                            </p>
                            <p className="text-dash-muted mt-1 text-[9px] font-semibold tracking-[0.12em] uppercase">{formatMonth(day)}</p>

                            <div className="mt-3 space-y-1.5">
                                {dayEvents.length === 0 && <span className="text-dash-muted/50 block text-[10px]">—</span>}

                                {dayEvents.slice(0, 2).map((event) => (
                                    <Link
                                        key={event.id}
                                        href={route('projects.show', { project: event.id })}
                                        className="group border-dash-line bg-foreground/[0.03] hover:bg-foreground/[0.07] focus-visible:ring-dash-accent/70 flex items-center gap-1.5 rounded-md border px-1.5 py-1 transition-[transform,background-color,border-color] duration-200 hover:translate-x-0.5 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transform-none"
                                        title={`${event.title} · ${event.client_name}`}
                                    >
                                        <span
                                            className={`size-1.5 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125 motion-reduce:transform-none ${eventDot(event)}`}
                                        />
                                        <span className="text-dash-muted group-hover:text-dash-ink truncate text-[9px] font-medium transition-colors">
                                            {event.title}
                                        </span>
                                    </Link>
                                ))}

                                {dayEvents.length > 2 && <span className="text-dash-muted block text-[9px]">+{dayEvents.length - 2} acara</span>}
                            </div>
                        </section>
                    );
                })}
            </div>

            <p className="text-dash-muted mt-4 text-[10px]">
                {eventCount > 0 ? `${eventCount} acara dalam 7 hari ke depan` : 'Tidak ada acara dalam 7 hari ke depan'}
            </p>
        </Panel>
    );
}
