import { ActionQueuePanel } from '@/components/dashboard/action-queue-panel';
import { CalendarPanel } from '@/components/dashboard/calendar-panel';
import { DashboardTabs, type DashboardView } from '@/components/dashboard/dashboard-tabs';
import { NextEventPanel } from '@/components/dashboard/next-event-panel';
import { PaymentPanel } from '@/components/dashboard/payment-panel';
import { ReadinessPanel } from '@/components/dashboard/readiness-panel';
import { DashboardStatsStrip } from '@/components/dashboard/stats-strip';
import {
    type CalendarEvent,
    type DashboardAction,
    type DashboardStats,
    type PaymentSummary,
    type ReadinessProject,
} from '@/components/dashboard/types';
import { WeekAgendaPanel } from '@/components/dashboard/week-agenda-panel';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import DashboardLayout from '@/layouts/dashboard-layout';
import { type Organization } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays, Check, ChevronDown, Layers3, Plus, UserRound } from 'lucide-react';
import { useState } from 'react';

const statusOptions = [
    { value: 'ALL', label: 'Semua status' },
    { value: 'ACTIVE', label: 'Aktif' },
    { value: 'DRAFT', label: 'Draft' },
];

function FilterMenu({
    label,
    value,
    icon: Icon,
    options,
    onSelect,
}: {
    label: string;
    value: string;
    icon: typeof CalendarDays;
    options: Array<{ value: string; label: string }>;
    onSelect: (value: string) => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className="group text-dash-muted focus-visible:ring-dash-accent/70 focus-visible:ring-offset-dash-bg inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] pr-3 pl-4 text-xs font-medium transition-colors hover:border-white/20 hover:bg-white/[0.055] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                    <Icon className="size-3.5 opacity-70" />
                    <span>{label}</span>
                    <span className="text-dash-ink font-semibold">{value}</span>
                    <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="text-dash-ink min-w-44 rounded-2xl border-white/10 bg-[#111811] p-1.5 shadow-2xl shadow-black/50"
            >
                {options.map((option) => (
                    <DropdownMenuItem
                        key={option.value}
                        onSelect={() => onSelect(option.value)}
                        className="text-dash-muted focus:text-dash-ink flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2 text-xs focus:bg-white/[0.07]"
                    >
                        {option.label}
                        {option.value === value && <Check className="text-dash-accent size-3.5" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function Dashboard({
    organization,
    today,
    todayLabel,
    roleLabel,
    canManage,
    stats,
    payment,
    actions,
    readiness,
    calendarEvents,
}: {
    organization: Organization;
    today: string;
    todayLabel: string;
    roleLabel: string;
    canManage: boolean;
    stats: DashboardStats;
    payment: PaymentSummary | null;
    actions: DashboardAction[];
    readiness: ReadinessProject[];
    calendarEvents: CalendarEvent[];
}) {
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [activeView, setActiveView] = useState<DashboardView>('jadwal');

    const activeStatus = statusOptions.find((option) => option.value === statusFilter)?.label ?? 'Semua status';

    const filteredCalendarEvents = calendarEvents.filter((project) => statusFilter === 'ALL' || project.status === statusFilter);
    const nextEvent =
        calendarEvents
            .filter((project) => project.status === 'ACTIVE' && project.days_until >= 0)
            .sort((first, second) => first.days_until - second.days_until || first.event_date.localeCompare(second.event_date))[0] ?? null;

    return (
        <DashboardLayout>
            <Head title="Control Room" />

            <div className="flex-1 px-4 pb-6 md:px-6 lg:px-8">
                <div className="dash-rise flex flex-col gap-5 pt-8 2xl:flex-row 2xl:items-end 2xl:justify-between">
                    <div className="min-w-0">
                        <div className="text-dash-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-medium tracking-[0.08em] uppercase">
                            <span className="text-dash-ink/80">{organization.name}</span>
                            <span className="border-dash-accent/20 bg-dash-accent/10 text-dash-accent rounded-full border px-2 py-0.5 text-[9px] font-semibold tracking-[0.14em]">
                                {organization.plan_tier}
                            </span>
                            <span className="text-white/20">/</span>
                            <span>{stats.active_projects} aktif</span>
                            <span className="text-white/20">/</span>
                            <span>{stats.upcoming_projects} mendatang</span>
                        </div>

                        <h1 className="font-display text-dash-ink mt-3 text-[2.25rem] leading-[0.9] font-extrabold tracking-[-0.04em] uppercase sm:text-6xl xl:text-[4.6rem]">
                            Control Room
                        </h1>
                        <p className="text-dash-muted mt-3 max-w-xl text-xs leading-relaxed sm:text-sm">
                            Ringkasan acara terdekat dan hal yang perlu dibereskan hari ini.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <div className="text-dash-muted inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 text-xs font-medium">
                            <CalendarDays className="size-3.5 opacity-70" />
                            <span>Tanggal</span>
                            <span className="text-dash-ink font-semibold">{todayLabel}</span>
                        </div>
                        <FilterMenu label="Acara" value={activeStatus} icon={Layers3} options={statusOptions} onSelect={setStatusFilter} />

                        <div className="text-dash-muted inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 text-xs font-medium">
                            <UserRound className="size-3.5 opacity-70" />
                            <span>Peran</span>
                            <span className="text-dash-ink font-semibold">{roleLabel}</span>
                        </div>

                        {canManage && (
                            <Link
                                href={route('projects.create')}
                                className="bg-dash-accent focus-visible:ring-dash-accent/70 focus-visible:ring-offset-dash-bg inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-bold text-[#0b0d0b] transition-colors hover:bg-[#bcc5b3] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                <Plus className="size-3.5" strokeWidth={2.6} />
                                Acara baru
                            </Link>
                        )}
                    </div>
                </div>

                <div className="dash-rise mt-6" style={{ animationDelay: '50ms' }}>
                    <DashboardStatsStrip stats={stats} readiness={readiness} />
                </div>

                <div className="mt-4 grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-12">
                    <div className="dash-rise min-w-0 sm:col-span-2 xl:col-span-8 xl:col-start-1 xl:row-start-1" style={{ animationDelay: '70ms' }}>
                        <NextEventPanel event={nextEvent} canManage={canManage} />
                    </div>

                    <div className="dash-rise min-w-0 sm:col-span-2 xl:col-span-4 xl:col-start-9 xl:row-start-1" style={{ animationDelay: '120ms' }}>
                        <ActionQueuePanel actions={actions} />
                    </div>
                </div>

                <div className="dash-rise mt-5" style={{ animationDelay: '170ms' }}>
                    <DashboardTabs view={activeView} onChange={setActiveView} showFinance={canManage && payment !== null} />

                    <div
                        key={activeView}
                        id={`dashboard-panel-${activeView}`}
                        role="tabpanel"
                        aria-labelledby={`dashboard-tab-${activeView}`}
                        className="dash-tab-panel mt-4"
                    >
                        {activeView === 'jadwal' && (
                            <div className="grid gap-4 xl:grid-cols-12">
                                <div className="min-w-0 xl:col-span-7">
                                    <WeekAgendaPanel events={filteredCalendarEvents} today={today} onOpenCalendar={() => setActiveView('kalender')} />
                                </div>
                                <div className="min-w-0 xl:col-span-5">
                                    <ReadinessPanel projects={readiness} />
                                </div>
                            </div>
                        )}

                        {activeView === 'kalender' && <CalendarPanel events={filteredCalendarEvents} today={today} />}

                        {activeView === 'keuangan' && canManage && payment !== null && (
                            <div className="mx-auto w-full max-w-4xl">
                                <PaymentPanel payment={payment} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
