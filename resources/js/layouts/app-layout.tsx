import { AppRail } from '@/components/app-rail';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { useInitials } from '@/hooks/use-initials';
import { type BreadcrumbItem as BreadcrumbItemType, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export default function AppLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItemType[] }) {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();

    return (
        <div className="bg-background flex min-h-svh">
            <AppRail />

            <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
                <header className="border-sidebar-border/50 bg-background flex h-16 shrink-0 items-center gap-3 border-b px-4 md:px-6">
                    <div className="min-w-0 flex-1">
                        <Breadcrumbs breadcrumbs={breadcrumbs} />
                    </div>

                    <Link
                        href={route('profile.edit')}
                        aria-label={`${getInitials(auth.user.name)} — Buka pengaturan profil`}
                        className="bg-primary text-primary-foreground focus-visible:ring-ring flex size-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                        {getInitials(auth.user.name)}
                    </Link>
                </header>

                {children}
            </div>
        </div>
    );
}
