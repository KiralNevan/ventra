import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { BarChart3, Database, FolderKanban, Github, LayoutGrid, ListTodo, MessageCircle, ShieldCheck, WalletCards } from 'lucide-react';
import AppLogo from './app-logo';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        url: '/dashboard',
        icon: LayoutGrid,
    },
    {
        title: 'Proyek',
        url: '/projects',
        icon: FolderKanban,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        url: 'https://github.com/KiralNevan/ventra',
        icon: Github,
    },
    {
        title: 'Roadmap',
        url: 'https://github.com/KiralNevan/ventra/blob/main/todo.md',
        icon: ListTodo,
    },
];

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const canManage = auth.role === 'owner' || auth.role === 'admin';
    const items = canManage
        ? [
              ...mainNavItems,
              {
                  title: 'Tagihan',
                  url: '/settings/billing',
                  icon: WalletCards,
              },
              {
                  title: 'WA Outbox',
                  url: '/settings/whatsapp',
                  icon: MessageCircle,
              },
              {
                  title: 'Analytics',
                  url: '/settings/analytics',
                  icon: BarChart3,
              },
              {
                  title: 'Audit',
                  url: '/settings/audit',
                  icon: ShieldCheck,
              },
              {
                  title: 'Data',
                  url: '/settings/data',
                  icon: Database,
              },
          ]
        : mainNavItems;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={items} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
