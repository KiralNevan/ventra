import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
    currentOrganization: Organization | null;
    role: string | null;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface Flash {
    success: string | null;
    error: string | null;
    client_url: string | null;
    rundown_url: string | null;
    invite_url: string | null;
    checkin_url: string | null;
    billing_instructions: string | null;
    upgrade_url: string | null;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface Organization {
    id: string;
    name: string;
    slug: string;
    plan_tier: string;
    logo_url: string | null;
    white_label: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

export interface PlanSummary {
    tier: string;
    label: string;
    active_project_limit: number | null;
    white_label: boolean;
    is_pro: boolean;
    expires_at: string | null;
    expires_at_label: string | null;
}

export interface PlanUsage {
    plan: PlanSummary;
    active_projects: number;
    active_limit: number | null;
    remaining: number | null;
    total_projects: number;
    ppe_credits: number;
}

export interface ProjectSummary {
    id: string;
    title: string;
    client_name: string;
    event_date: string | null;
    venue: string | null;
    status: string;
    status_label: string;
    contract_value: number;
}

export interface ProjectDetail extends ProjectSummary {
    client_phone: string;
    description: string | null;
    timezone: string;
    version: number;
    has_portal_pin: boolean;
    token_expires_at: string | null;
    rundown_qr_expires_at: string | null;
    created_at: string | null;
}

export interface ProjectFile {
    id: string;
    category: string;
    name: string;
    mime_type: string | null;
    size: number;
    url: string;
}

export interface RundownItem {
    id: string;
    order_index: number;
    session_name: string;
    start: string | null;
    end: string | null;
    target_roles: string[];
    fixed_anchor: boolean;
    notes: string | null;
    item_status: string;
}

export interface SourceProject {
    id: string;
    title: string;
    event_date: string | null;
}

export interface BriefData {
    content: string;
    status: string;
    status_label: string;
    version: number;
    locked_at: string | null;
    is_locked: boolean;
}

export interface PaymentTermData {
    id: string;
    label: string;
    amount: number;
    due_date: string | null;
    status: string;
    status_label: string;
    proof_url: string | null;
    can_verify?: boolean;
    can_delete?: boolean;
    can_upload?: boolean;
}

export interface ChangeRequestData {
    id: string;
    description: string;
    extra_fee: number;
    status: string;
    status_label: string;
    requested_by: string;
    can_approve?: boolean;
    can_set_fee?: boolean;
    can_approve_client?: boolean;
    payment_status?: string | null;
    payment_status_label?: string | null;
}

export interface CrewMemberData {
    id: string;
    full_name: string;
    skill_role: string;
    default_fee: number;
}

export interface CrewAssignmentData {
    id: string;
    crew_name: string | null;
    crew_role: string | null;
    agreed_fee: number;
    transport_allowance: number;
    checked_in_at: string | null;
}

export interface ExpenseData {
    id: string;
    category: string;
    vendor_name: string | null;
    amount: number;
    notes: string | null;
}

export interface ProfitData {
    revenue: number;
    change_request_revenue: number;
    crew_cost: number;
    expense_cost: number;
    cost: number;
    profit: number;
    cash_in: number;
    margin_percent: number;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    flash: Flash;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    current_organization_id: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}
