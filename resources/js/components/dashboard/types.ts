export type PaymentTrendPoint = {
    label: string;
    booked: number;
    paid: number;
};

export type PaymentSummary = {
    billed_total: number;
    collected_total: number;
    outstanding_total: number;
    pending_total: number;
    collection_rate: number;
    trend: PaymentTrendPoint[];
};

export type ReadinessProject = {
    id: string;
    title: string;
    short_title: string;
    event_date: string | null;
    days_until: number;
    total: number;
    done: number;
    in_progress: number;
    pending: number;
    readiness: number;
    crew_count: number;
    crew_initials: string[];
};

export type CalendarEvent = {
    id: string;
    title: string;
    client_name: string;
    venue: string | null;
    description: string | null;
    event_date: string;
    status: string;
    status_label: string;
    days_until: number;
    readiness: number;
    rundown_total: number;
    rundown_done: number;
    rundown_live: number;
    rundown_pending: number;
    crew_count: number;
    crew_initials: string[];
};

export type DashboardStats = {
    total_projects: number;
    active_projects: number;
    upcoming_projects: number;
    contract_value: number;
    crew_members: number;
};

export type DashboardActionKind = 'payment_overdue' | 'payment_pending' | 'rundown_low' | 'rundown_missing' | 'crew_missing';

export type DashboardAction = {
    kind: DashboardActionKind;
    title: string;
    project: string;
    href: string;
    amount?: number;
    days?: number;
    readiness?: number;
};
