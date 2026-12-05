import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Organization, type ProjectSummary } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays, FolderKanban, Plus, TrendingUp, Wallet } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
        case 'ACTIVE':
            return 'default';
        case 'COMPLETED':
            return 'outline';
        case 'CANCELLED':
            return 'destructive';
        default:
            return 'secondary';
    }
}

export default function Dashboard({
    organization,
    stats,
    recentProjects,
    canManage,
}: {
    organization: Organization;
    stats: { total_projects: number; active_projects: number; upcoming_projects: number; contract_value: number };
    recentProjects: ProjectSummary[];
    canManage: boolean;
}) {
    const cards = [
        { label: 'Total Proyek', value: stats.total_projects, icon: FolderKanban },
        { label: 'Proyek Aktif', value: stats.active_projects, icon: CalendarDays },
        { label: 'Acara Mendatang', value: stats.upcoming_projects, icon: TrendingUp },
        ...(canManage ? [{ label: 'Nilai Kontrak', value: currency.format(stats.contract_value), icon: Wallet }] : []),
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">{organization.name}</h1>
                        <p className="text-muted-foreground text-sm">Ringkasan operasional acara.</p>
                    </div>
                    <Button asChild>
                        <Link href={route('projects.create')}>
                            <Plus className="size-4" />
                            Proyek Baru
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {cards.map((card) => (
                        <Card key={card.label}>
                            <CardContent className="flex items-center gap-4 p-5">
                                <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
                                    <card.icon className="size-5" />
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-xs">{card.label}</p>
                                    <p className="text-xl font-semibold">{card.value}</p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle>Acara Terdekat</CardTitle>
                        <Button asChild variant="outline" size="sm">
                            <Link href={route('projects.index')}>Lihat Semua</Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {recentProjects.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 py-10 text-center">
                                <CalendarDays className="text-muted-foreground size-8" />
                                <p className="text-muted-foreground text-sm">Belum ada proyek. Buat proyek pertama untuk mulai.</p>
                                <Button asChild size="sm">
                                    <Link href={route('projects.create')}>Buat Proyek</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {recentProjects.map((project) => (
                                    <Link
                                        key={project.id}
                                        href={route('projects.show', { project: project.id })}
                                        className="hover:bg-accent/40 flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">{project.title}</p>
                                            <p className="text-muted-foreground truncate text-sm">
                                                {project.client_name} ·{' '}
                                                {project.event_date ? dateFormatter.format(new Date(project.event_date)) : '-'}
                                            </p>
                                        </div>
                                        <Badge variant={statusVariant(project.status)}>{project.status_label}</Badge>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
