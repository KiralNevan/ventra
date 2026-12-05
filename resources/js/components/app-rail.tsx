import AppLogoIcon from '@/components/app-logo-icon';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Database,
    FolderKanban,
    LayoutGrid,
    LogOut,
    MessageCircle,
    Settings,
    ShieldCheck,
    WalletCards,
    type LucideIcon,
} from 'lucide-react';

type RailItem = {
    label: string;
    href: string;
    icon: LucideIcon;
};

const settingsPaths = [
    '/settings',
    '/settings/profile',
    '/settings/password',
    '/settings/appearance',
    '/settings/two-factor',
    '/settings/members',
    '/settings/crew',
];

function isCurrent(url: string, href: string): boolean {
    if (href === '/dashboard') {
        return url === '/dashboard';
    }

    return url === href || url.startsWith(`${href}/`);
}

function RailLink({ item, active }: { item: RailItem; active: boolean }) {
    return (
        <Link
            href={item.href}
            prefetch
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'group relative flex size-10 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101112] focus-visible:outline-none',
                active
                    ? 'border-[#dedbd1] bg-[#dedbd1] text-[#0b0d0b] shadow-[0_8px_18px_-10px_rgba(222,219,209,0.7)]'
                    : 'border-white/[0.05] bg-white/[0.035] text-[#9b9a94] hover:bg-white/[0.08] hover:text-[#ece9e1]',
            )}
        >
            <item.icon className="size-4" strokeWidth={1.8} />
            <span className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-lg border border-white/10 bg-[#17181a] px-2.5 py-1.5 text-[10px] font-medium whitespace-nowrap text-[#ece9e1] shadow-xl group-hover:block group-focus-visible:block">
                {item.label}
            </span>
        </Link>
    );
}

export function AppRail() {
    const page = usePage<SharedData>();
    const { auth } = page.props;
    const getInitials = useInitials();
    const url = page.url.split('?')[0];
    const canManage = auth.role === 'owner' || auth.role === 'admin';

    const mainItems: RailItem[] = [
        { label: 'Ringkasan', href: '/dashboard', icon: LayoutGrid },
        { label: 'Proyek', href: '/projects', icon: FolderKanban },
        ...(canManage
            ? [
                  { label: 'Tagihan', href: '/settings/billing', icon: WalletCards },
                  { label: 'WA Outbox', href: '/settings/whatsapp', icon: MessageCircle },
                  { label: 'Analitik', href: '/settings/analytics', icon: BarChart3 },
                  { label: 'Audit', href: '/settings/audit', icon: ShieldCheck },
                  { label: 'Data', href: '/settings/data', icon: Database },
              ]
            : []),
    ];

    const settingsItem: RailItem = { label: 'Pengaturan', href: '/settings/profile', icon: Settings };
    const settingsActive = settingsPaths.includes(url);
    const mobileItems = canManage ? [...mainItems.slice(0, 5), settingsItem] : [mainItems[0], mainItems[1], settingsItem];

    return (
        <>
            <aside className="sticky top-0 hidden h-svh w-[96px] shrink-0 py-3 pl-3 md:block">
                <div className="relative flex h-full flex-col items-center rounded-[30px] border border-white/[0.06] bg-[linear-gradient(180deg,#0d0e0f_0%,#101112_48%,#0b0c0d_100%)] py-4 shadow-[inset_0_2px_3px_rgba(255,255,255,0.035),inset_0_-28px_52px_-34px_rgba(0,0,0,0.95),inset_14px_0_36px_-26px_rgba(0,0,0,1),10px_22px_54px_-38px_rgba(0,0,0,0.95)] ring-1 ring-black/40 ring-inset">
                    <Link
                        href="/dashboard"
                        prefetch
                        aria-label="Ravlo dashboard"
                        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/[0.06] bg-[#dedbd1] text-[#0b0d0b] shadow-[inset_0_-2px_6px_rgba(0,0,0,0.18),0_6px_16px_-8px_rgba(0,0,0,0.8)] transition-colors hover:bg-[#eeeae1] focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101112] focus-visible:outline-none"
                    >
                        <AppLogoIcon className="size-6" />
                    </Link>

                    <div className="mt-auto flex w-full flex-col items-center gap-2.5 px-2.5 pb-0.5">
                        <nav
                            aria-label="Navigasi utama"
                            className="flex w-full flex-col items-center gap-1 rounded-[24px] border border-white/[0.04] bg-black/35 p-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.03)]"
                        >
                            {mainItems.map((item) => (
                                <RailLink key={item.href} item={item} active={isCurrent(url, item.href)} />
                            ))}
                        </nav>

                        <div className="flex w-full flex-col items-center gap-1 rounded-[24px] border border-white/[0.04] bg-black/35 p-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.03)]">
                            <Link
                                href={route('profile.edit')}
                                prefetch
                                aria-label={`${getInitials(auth.user.name)} — Buka pengaturan profil`}
                                className="group relative flex size-10 items-center justify-center rounded-full border border-[#dedbd1]/35 bg-[#dedbd1] text-[#0b0d0b] transition-colors hover:bg-[#eeeae1] focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101112] focus-visible:outline-none"
                            >
                                <span className="font-display text-[11px] font-bold">{getInitials(auth.user.name)}</span>
                                <span className="absolute right-0.5 bottom-0.5 size-2 rounded-full border border-[#101112] bg-[#b7a38e]" />
                                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden w-40 rounded-lg border border-white/10 bg-[#17181a] px-2.5 py-2 text-left shadow-xl group-hover:block group-focus-visible:block">
                                    <span className="text-dash-ink block truncate text-[10px] font-semibold">{auth.user.name}</span>
                                    <span className="text-dash-muted mt-0.5 block truncate text-[9px]">{auth.user.email}</span>
                                </span>
                            </Link>

                            <Link
                                href={settingsItem.href}
                                prefetch
                                aria-label={settingsItem.label}
                                aria-current={settingsActive ? 'page' : undefined}
                                className={cn(
                                    'group relative flex size-10 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101112] focus-visible:outline-none',
                                    settingsActive
                                        ? 'border-[#dedbd1] bg-[#dedbd1] text-[#0b0d0b] shadow-[0_8px_18px_-10px_rgba(222,219,209,0.7)]'
                                        : 'border-white/[0.05] bg-white/[0.035] text-[#9b9a94] hover:bg-white/[0.08] hover:text-[#ece9e1]',
                                )}
                            >
                                <Settings className="size-4" strokeWidth={1.8} />
                                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-lg border border-white/10 bg-[#17181a] px-2.5 py-1.5 text-[10px] font-medium whitespace-nowrap text-[#ece9e1] shadow-xl group-hover:block group-focus-visible:block">
                                    {settingsItem.label}
                                </span>
                            </Link>

                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                aria-label="Keluar"
                                className="group relative flex size-10 items-center justify-center rounded-full border border-white/[0.05] bg-white/[0.035] text-[#9b9a94] transition-colors hover:bg-[#2a2320] hover:text-[#d7b1a6] focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101112] focus-visible:outline-none"
                            >
                                <LogOut className="size-4" strokeWidth={1.8} />
                                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-lg border border-white/10 bg-[#17181a] px-2.5 py-1.5 text-[10px] font-medium whitespace-nowrap text-[#ece9e1] shadow-xl group-hover:block group-focus-visible:block">
                                    Keluar
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>
            </aside>

            <nav className="fixed inset-x-3 bottom-3 z-50 rounded-[26px] border border-white/[0.08] bg-[#131415]/92 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_22px_44px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl md:hidden">
                <div className="flex items-stretch justify-around">
                    {mobileItems.map((item) => {
                        const active = isCurrent(url, item.href) || (item.href === settingsItem.href && settingsActive);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                aria-label={item.label}
                                aria-current={active ? 'page' : undefined}
                                className="group flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 pt-0.5 pb-1 transition-colors focus-visible:ring-2 focus-visible:ring-[#dedbd1]/70 focus-visible:outline-none"
                            >
                                <span
                                    className={cn(
                                        'flex h-8 w-11 items-center justify-center rounded-full transition-colors',
                                        active
                                            ? 'bg-[#dedbd1] text-[#0b0d0b]'
                                            : 'text-[#8f938d] group-hover:bg-white/[0.06] group-hover:text-[#ece9e1]',
                                    )}
                                >
                                    <item.icon className="size-[17px]" strokeWidth={1.8} />
                                </span>
                                <span
                                    className={cn(
                                        'max-w-full truncate text-[8px] font-medium max-[359px]:hidden',
                                        active ? 'text-[#ece9e1]' : 'text-[#8f938d] group-hover:text-[#ece9e1]',
                                    )}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}
