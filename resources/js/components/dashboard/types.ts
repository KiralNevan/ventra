export type StatusBreakdown = {
    status: string;
    label: string;
    count: number;
    percent: number;
};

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
    total: number;
    done: number;
    in_progress: number;
    pending: number;
    readiness: number;
};

export type TimelineProject = {
    id: string;
    title: string;
    client_name: string;
    event_date: string;
    created_at: string | null;
    status: string;
    status_label: string;
    days_until: number;
    readiness: number;
    rundown_total: number;
    crew_count: number;
    crew_initials: string[];
};

export type DashboardStats = {
    total_projects: number;
    active_projects: number;
    upcoming_projects: number;
    contract_value: number;
};
