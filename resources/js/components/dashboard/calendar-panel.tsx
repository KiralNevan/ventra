import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { CaretLeft, CaretRight, Palette } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { addDays, formatDay, formatMonth, parseDateOnly } from './format';
import { Panel } from './panel';
import { type CalendarEvent } from './types';

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const monthFormatter = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

const statusKey = [
    {
        label: 'Aktif',
        hint: 'Acara berjalan normal.',
        tone: 'border-dash-accent/25 bg-dash-accent/10 text-dash-accent',
    },
    {
        label: 'Perlu perhatian',
        hint: 'Kurang dari 7 hari dan rundown di bawah 60%.',
        tone: 'border-dash-warn/30 bg-dash-warn/10 text-dash-warn',
    },
    {
        label: 'Selesai',
        hint: 'Acara sudah tuntas.',
        tone: 'border-dash-soft/15 bg-dash-soft/[0.07] text-dash-soft/80',
    },
    {
        label: 'Draft',
        hint: 'Belum diaktifkan.',
        tone: 'border-dash-line bg-dash-dim/50 text-dash-muted',
    },
    {
        label: 'Batal',
        hint: 'Acara dibatalkan.',
        tone: 'border-dash-line bg-foreground/[0.03] text-dash-muted line-through',
    },
];

function dateKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

function startOfWeekMonday(date: Date): Date {
    const offset = (date.getDay() + 6) % 7;

    return addDays(date, -offset);
}

function toneFor(event: CalendarEvent): string {
    if (event.status === 'CANCELLED') {
        return 'border-dash-line bg-foreground/[0.03] text-dash-muted line-through';
    }

    if (event.status === 'DRAFT') {
        return 'border-dash-line bg-dash-dim/50 text-dash-muted';
    }

    if (event.status === 'COMPLETED') {
        return 'border-dash-soft/15 bg-dash-soft/[0.07] text-dash-soft/80';
    }

    if (event.days_until >= 0 && event.days_until <= 7 && event.readiness < 60) {
        return 'border-dash-warn/30 bg-dash-warn/10 text-dash-warn';
    }

    return 'border-dash-accent/25 bg-dash-accent/10 text-dash-accent hover:bg-dash-accent/15';
}

export function CalendarPanel({ events, today }: { events: CalendarEvent[]; today: string }) {
    const todayDate = parseDateOnly(today);
    const [viewMonth, setViewMonth] = useState(() => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));

    const monthLabel = monthFormatter.format(viewMonth);
    const gridStart = startOfWeekMonday(viewMonth);
    const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
    const eventsByDate = useMemo(() => {
        const map = new Map<string, CalendarEvent[]>();

        for (const event of events) {
            const list = map.get(event.event_date) ?? [];
            list.push(event);
            map.set(event.event_date, list);
        }

        return map;
    }, [events]);

    const monthKey = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}`;
    const monthEvents = events.filter((event) => event.event_date.startsWith(monthKey));

    const moveMonth = (offset: number) => {
        setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + offset, 1));
    };

    const resetMonth = () => {
        setViewMonth(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
    };

    return (
        <Panel className="p-0 md:p-0">
            <div className="flex flex-col gap-3 p-5 pb-4 md:flex-row md:items-start md:justify-between md:p-6 md:pb-4">
                <div className="min-w-0">
                    <h2 className="text-dash-muted text-xs font-medium">Kalender acara</h2>
                    <p className="text-dash-muted mt-2 text-xs">Klik acara untuk membuka proyek.</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => moveMonth(-1)}
                        className="text-dash-muted hover:text-dash-ink border-dash-line bg-foreground/[0.04] hover:border-foreground/20 flex size-8 items-center justify-center rounded-full border transition-colors"
                        aria-label="Bulan sebelumnya"
                    >
                        <CaretLeft size={16} weight="bold" />
                    </button>
                    <span className="text-dash-ink min-w-32 text-center text-xs font-semibold">{monthLabel}</span>
                    <button
                        type="button"
                        onClick={() => moveMonth(1)}
                        className="text-dash-muted hover:text-dash-ink border-dash-line bg-foreground/[0.04] hover:border-foreground/20 flex size-8 items-center justify-center rounded-full border transition-colors"
                        aria-label="Bulan berikutnya"
                    >
                        <CaretRight size={16} weight="bold" />
                    </button>
                    <button
                        type="button"
                        onClick={resetMonth}
                        className="text-dash-muted hover:text-dash-ink border-dash-line bg-foreground/[0.04] hover:border-foreground/20 ml-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors"
                    >
                        Hari ini
                    </button>
                </div>
            </div>

            <div className="space-y-2 px-5 pb-4 md:hidden">
                {monthEvents.length === 0 ? (
                    <p className="text-dash-muted border-dash-line rounded-xl border border-dashed px-4 py-8 text-center text-xs">
                        Belum ada acara bulan ini.
                    </p>
                ) : (
                    monthEvents
                        .slice()
                        .sort((first, second) => first.event_date.localeCompare(second.event_date) || first.title.localeCompare(second.title))
                        .map((event) => (
                            <Link
                                key={event.id}
                                href={route('projects.show', { project: event.id })}
                                className="border-dash-line bg-foreground/[0.03] hover:bg-foreground/[0.05] flex items-start gap-3 rounded-xl border p-3 transition-colors"
                            >
                                <div className="border-dash-line bg-foreground/[0.04] flex w-10 shrink-0 flex-col items-center rounded-lg border py-1">
                                    <span className="font-display text-dash-ink text-base leading-none font-bold tabular-nums">
                                        {formatDay(event.event_date)}
                                    </span>
                                    <span className="text-dash-muted mt-0.5 text-[8px] font-semibold tracking-[0.1em] uppercase">
                                        {formatMonth(event.event_date)}
                                    </span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-dash-ink truncate text-[13px] font-semibold">{event.title}</p>
                                    <p className="text-dash-muted mt-0.5 truncate text-[11px]">{event.client_name}</p>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                        <span className={cn('rounded-full border px-1.5 py-0.5 text-[9px] font-medium', toneFor(event))}>
                                            {event.status_label}
                                        </span>
                                        <span className="text-dash-muted text-[10px]">{event.readiness}% rundown siap</span>
                                    </div>
                                </div>
                            </Link>
                        ))
                )}
            </div>

            <div className="dash-scroll hidden flex-1 overflow-x-auto px-5 pb-4 md:block md:px-6">
                <div key={monthKey} className="dash-tab-panel flex h-full min-w-[520px] flex-col">
                    <div className="border-dash-line grid grid-cols-7 border-t border-l">
                        {weekdays.map((weekday) => (
                            <div
                                key={weekday}
                                className="text-dash-muted border-dash-line flex h-8 items-center border-r border-b px-2 text-[10px] font-semibold tracking-[0.16em] uppercase"
                            >
                                {weekday}
                            </div>
                        ))}
                    </div>

                    <div className="border-dash-line grid flex-1 auto-rows-[minmax(88px,1fr)] grid-cols-7 border-l">
                        {days.map((day) => {
                            const key = dateKey(day);
                            const dayEvents = (eventsByDate.get(key) ?? []).sort((first, second) => first.title.localeCompare(second.title));
                            const isCurrentMonth = day.getMonth() === viewMonth.getMonth();
                            const isToday = key === today;

                            return (
                                <div
                                    key={key}
                                    className={cn(
                                        'border-dash-line hover:bg-foreground/[0.03] min-h-[88px] border-r border-b p-2 transition-colors duration-200 motion-reduce:transition-none',
                                        !isCurrentMonth && 'bg-foreground/[0.02]',
                                        isToday && 'bg-dash-soft/[0.035]',
                                    )}
                                >
                                    <div className="mb-1.5 flex items-center justify-between">
                                        <span
                                            className={cn(
                                                'flex size-6 items-center justify-center rounded-full text-[11px] tabular-nums',
                                                isToday
                                                    ? 'bg-dash-soft text-dash-bg font-bold'
                                                    : isCurrentMonth
                                                      ? 'text-dash-ink/80'
                                                      : 'text-dash-muted/50',
                                            )}
                                        >
                                            {day.getDate()}
                                        </span>
                                        {dayEvents.length > 2 && (
                                            <span className="text-dash-muted text-[9px] font-medium">+{dayEvents.length - 2}</span>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        {dayEvents.slice(0, 2).map((event) => (
                                            <Link
                                                key={event.id}
                                                href={route('projects.show', { project: event.id })}
                                                title={`${event.title} — ${event.client_name} · ${event.status_label} · ${event.readiness}% rundown siap`}
                                                aria-label={`${event.title}, ${event.client_name}, ${event.status_label}, ${event.readiness}% rundown siap`}
                                                className={cn(
                                                    'focus-visible:ring-dash-accent/70 block truncate rounded-md border px-2 py-1 text-[10px] font-medium transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transform-none',
                                                    toneFor(event),
                                                )}
                                            >
                                                {event.title}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-6">
                <span className="text-dash-muted text-[11px]">{monthEvents.length} acara bulan ini</span>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-accent/70 inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <Palette size={14} weight="bold" />
                            Arti warna
                        </button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                        align="end"
                        sideOffset={8}
                        className="dashboard-theme text-dash-ink border-dash-line bg-popover w-72 rounded-2xl p-2 shadow-2xl shadow-black/50"
                    >
                        <DropdownMenuLabel className="px-2 pt-1 pb-2">
                            <span className="text-dash-ink block text-xs font-semibold">Arti warna kalender</span>
                            <span className="text-dash-muted mt-1 block text-[10px] leading-relaxed font-normal">
                                Warna mengikuti status dan urgensi acara.
                            </span>
                        </DropdownMenuLabel>

                        <DropdownMenuSeparator className="bg-foreground/10" />

                        <div className="space-y-1 p-1">
                            {statusKey.map((item) => (
                                <div key={item.label} className="flex items-center gap-3 rounded-lg px-1.5 py-2">
                                    <span
                                        className={cn(
                                            'flex h-6 w-20 shrink-0 items-center justify-center truncate rounded-md border px-1.5 text-[9px] font-medium',
                                            item.tone,
                                        )}
                                    >
                                        Acara
                                    </span>
                                    <span className="min-w-0">
                                        <span className="text-dash-ink block text-[11px] font-semibold">{item.label}</span>
                                        <span className="text-dash-muted mt-0.5 block text-[10px] leading-snug">{item.hint}</span>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </Panel>
    );
}
