import { AppRail } from '@/components/app-rail';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';

export default function AppLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItemType[] }) {
    return (
        <div className="bg-background flex min-h-svh">
            <AppRail />

            <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
                <header className="border-sidebar-border/50 bg-background flex h-16 shrink-0 items-center border-b px-4 md:px-6">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </header>

                {children}
            </div>
        </div>
    );
}
