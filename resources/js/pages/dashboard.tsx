import AppLogoIcon from '@/components/app-logo-icon';
import { diffDays, initialsOf, parseDateOnly } from '@/components/dashboard/format';
import { PaymentPanel } from '@/components/dashboard/payment-panel';
import { ReadinessPanel } from '@/components/dashboard/readiness-panel';
import { SchedulePanel } from '@/components/dashboard/schedule-panel';
import { StatusPanel } from '@/components/dashboard/status-panel';
import { TimelinePanel } from '@/components/dashboard/timeline-panel';
import {
    type DashboardStats,
    type PaymentSummary,
    type ReadinessProject,
    type StatusBreakdown,
    type TimelineProject,
} from '@/components/dashboard/types';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import DashboardLayout from '@/layouts/dashboard-layout';
import { type Organization, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarDays, Check, ChevronDown, Layers3, Plus, Search, UserRound } from 'lucide-react';
import { useState } from 'react';

const periodOptions = [
    { value: '14', label: '2 minggu' },
    { value: '28', label: '4 minggu' },
    { value: '42', label: '6 minggu' },
];

const statusOptions = [
    { value: 'ALL', label: 'Semua status' },
    { value: 'ACTIVE', label: 'Aktif' },
    { value: 'DRAFT', label: 'Draft' },
];

const navigation = [
    { label: 'Ringkasan', href: '/dashboard' },
    { label: 'Proyek', href: '/projects' },
    { label: 'Kru', href: '/settings/crew' },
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
                    className="group text-dash-muted focus-visible:ring-dash-lime/70 focus-visible:ring-offset-dash-bg inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] pr-3 pl-4 text-[11px] font-medium transition-colors hover:border-white/20 hover:bg-white/[0.055] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
                        {option.value === value && <Check className="text-dash-lime size-3.5" />}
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
    statusBreakdown,
    readiness,
    timeline,
}: {
    organization: Organization;
    today: string;
    todayLabel: string;
    roleLabel: string;
    canManage: boolean;
    stats: DashboardStats;
    payment: PaymentSummary | null;
    statusBreakdown: StatusBreakdown[];
    readiness: ReadinessProject[];
    timeline: TimelineProject[];
}) {
    const { auth } = usePage<SharedData>().props;
    const [rangeDays, setRangeDays] = useState(42);
    const [statusFilter, setStatusFilter] = useState('ALL');

    const activePeriod = periodOptions.find((option) => option.value === String(rangeDays))?.label ?? '6 minggu';
    const activeStatus = statusOptions.find((option) => option.value === statusFilter)?.label ?? 'Semua status';
    const todayDate = parseDateOnly(today);

    const filteredTimeline = timeline.filter((project) => {
        const daysUntil = diffDays(todayDate, parseDateOnly(project.event_date));

        if (daysUntil < -7 || daysUntil > rangeDays) {
            return false;
        }

        return statusFilter === 'ALL' || project.status === statusFilter;
    });

    return (
        <DashboardLayout>
            <Head title="Control Room" />

            <header className="flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 md:px-6">
                <div className="flex min-w-0 items-center gap-2">
                    <SidebarTrigger className="text-dash-muted hover:text-dash-ink size-9 rounded-full border border-white/10 bg-white/[0.035] hover:bg-white/[0.07]" />

                    <Link href="/dashboard" className="mr-1 hidden items-center gap-2 sm:flex">
                        <span className="bg-dash-lime flex size-8 items-center justify-center rounded-full text-[#071006]">
                            <AppLogoIcon className="size-5" />
                        </span>
                        <span className="font-display text-dash-ink text-[11px] font-bold tracking-[0.26em] uppercase">Ravlo</span>
                    </Link>

                    <nav className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.035] p-1" aria-label="Navigasi utama">
                        {navigation.map((item) => {
                            const isActive = item.href === '/dashboard';

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={
                                        isActive
                                            ? 'text-dash-ink rounded-full bg-black/55 px-3 py-2 text-[11px] font-semibold shadow-inner ring-1 ring-white/10'
                                            : 'text-dash-muted hover:text-dash-ink rounded-full px-3 py-2 text-[11px] font-medium transition-colors hover:bg-white/[0.05]'
                                    }
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <Link
                        href={route('projects.index')}
                        aria-label="Cari proyek"
                        className="text-dash-muted hover:text-dash-ink focus-visible:ring-dash-lime/70 focus-visible:ring-offset-dash-bg hidden size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] transition-colors hover:border-white/20 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:flex"
                    >
                        <Search className="size-4" />
                    </Link>
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden text-right sm:block">
                        <p className="text-dash-ink text-[11px] font-semibold">{auth.user.name}</p>
                        <p className="text-dash-muted mt-0.5 text-[10px]">{auth.user.email}</p>
                    </div>

                    <Link
                        href={route('profile.edit')}
                        aria-label={`${initialsOf(auth.user.name)} — Buka pengaturan profil`}
                        className="border-dash-lime/30 bg-dash-lime font-display focus-visible:ring-dash-lime/70 focus-visible:ring-offset-dash-bg relative flex size-10 items-center justify-center rounded-full border text-xs font-bold text-[#071006] transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                        {initialsOf(auth.user.name)}
                        <span className="border-dash-bg bg-dash-ink absolute right-0.5 bottom-0.5 size-2 rounded-full border" />
                    </Link>
                </div>
            </header>

            <div className="flex-1 px-4 pb-6 md:px-6 lg:px-8">
                <div className="dash-rise flex flex-col gap-5 pt-7 2xl:flex-row 2xl:items-end 2xl:justify-between">
                    <div className="min-w-0">
                        <div className="text-dash-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-medium tracking-[0.08em] uppercase">
                            <CalendarDays className="text-dash-lime/80 size-3.5" />
                            <span>{todayLabel}</span>
                            <span className="text-white/20">/</span>
                            <span className="text-dash-ink/80">{organization.name}</span>
                            <span className="border-dash-lime/20 bg-dash-lime/10 text-dash-lime rounded-full border px-2 py-0.5 text-[8px] font-semibold tracking-[0.14em]">
                                {organization.plan_tier}
                            </span>
                        </div>

                        <h1 className="font-display text-dash-ink mt-3 text-[2.9rem] leading-[0.88] font-extrabold tracking-[-0.04em] uppercase sm:text-6xl xl:text-[4.6rem]">
                            Control Room
                        </h1>
                        <p className="text-dash-muted mt-3 max-w-xl text-xs leading-relaxed sm:text-sm">
                            Satu layar untuk melihat runway acara, kesiapan rundown, dan arus pembayaran.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <FilterMenu
                            label="Periode"
                            value={activePeriod}
                            icon={CalendarDays}
                            options={periodOptions}
                            onSelect={(value) => setRangeDays(Number(value))}
                        />
                        <FilterMenu label="Acara" value={activeStatus} icon={Layers3} options={statusOptions} onSelect={setStatusFilter} />

                        <div className="text-dash-muted inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 text-[11px] font-medium">
                            <UserRound className="size-3.5 opacity-70" />
                            <span>Peran</span>
                            <span className="text-dash-ink font-semibold">{roleLabel}</span>
                        </div>

                        {canManage && (
                            <Link
                                href={route('projects.create')}
                                className="bg-dash-lime focus-visible:ring-dash-lime/70 focus-visible:ring-offset-dash-bg inline-flex h-11 items-center gap-2 rounded-full px-5 text-[11px] font-bold text-[#071006] transition-colors hover:bg-[#d8ff78] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                <Plus className="size-3.5" strokeWidth={2.6} />
                                Acara baru
                            </Link>
                        )}
                    </div>
                </div>

                <div className="mt-6 grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-12">
                    <div className="dash-rise h-full min-w-0 xl:col-span-3" style={{ animationDelay: '70ms' }}>
                        {canManage && payment ? (
                            <PaymentPanel payment={payment} />
                        ) : (
                            <SchedulePanel timeline={timeline} today={today} upcoming={stats.upcoming_projects} active={stats.active_projects} />
                        )}
                    </div>

                    <div className="dash-rise h-full min-w-0 xl:col-span-3" style={{ animationDelay: '130ms' }}>
                        <StatusPanel breakdown={statusBreakdown} total={stats.total_projects} />
                    </div>

                    <div
                        className="dash-rise h-full min-w-0 sm:col-span-2 xl:col-span-6 xl:col-start-1 xl:row-start-2"
                        style={{ animationDelay: '190ms' }}
                    >
                        <ReadinessPanel projects={readiness} />
                    </div>

                    <div
                        className="dash-rise h-full min-h-[540px] min-w-0 sm:col-span-2 xl:col-span-6 xl:col-start-7 xl:row-span-2 xl:row-start-1"
                        style={{ animationDelay: '250ms' }}
                    >
                        <TimelinePanel projects={filteredTimeline} today={today} rangeDays={rangeDays} />
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
