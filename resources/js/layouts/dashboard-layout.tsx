import { AppRail } from '@/components/app-rail';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="dashboard-theme dash-canvas text-foreground flex min-h-svh">
            <AppRail />
            <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">{children}</div>
        </div>
    );
}
