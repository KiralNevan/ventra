import { AppRail } from '@/components/app-rail';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';

export default function AppLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItemType[] }) {
    return (
        <div className="dashboard-theme dash-canvas app-shell text-foreground flex min-h-svh">
            <AppRail />

            <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
                <header className="border-border bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center border-b px-4 backdrop-blur-xl md:px-6">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </header>

                <div className="min-w-0 flex-1">{children}</div>
            </div>
        </div>
    );
}
