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
