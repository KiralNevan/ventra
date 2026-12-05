import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="dashboard-theme dark bg-dash-bg min-h-svh">
            <AppShell variant="sidebar">
                <AppSidebar />
                <AppContent
                    variant="sidebar"
                    className="dash-canvas text-dash-ink min-h-svh min-w-0 border-white/8 md:rounded-[28px] md:border md:shadow-[0_40px_120px_-60px_rgba(0,0,0,1)]"
                >
                    {children}
                </AppContent>
            </AppShell>
        </div>
    );
}
