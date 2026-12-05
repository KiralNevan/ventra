import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated, type ProjectSummary } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { CalendarDays, MapPin, Plus, Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Proyek', href: '/projects' },
];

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

export default function ProjectsIndex({
    projects,
    filters,
    canManage,
}: {
    projects: Paginated<ProjectSummary>;
    filters: { search: string };
    canManage: boolean;
}) {
    const [search, setSearch] = useState(filters.search ?? '');

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(route('projects.index'), { search }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Proyek" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Proyek</h1>
                        <p className="text-muted-foreground text-sm">Semua acara yang dikelola organisasi ini.</p>
                    </div>
                    <Button asChild>
                        <Link href={route('projects.create')}>
                            <Plus className="size-4" />
                            Proyek Baru
                        </Link>
                    </Button>
                </div>

                <form onSubmit={submitSearch} className="flex max-w-md gap-2">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari judul atau nama klien..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>

                {projects.data.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                            <CalendarDays className="text-muted-foreground size-10" />
                            <div>
                                <p className="font-medium">Belum ada proyek</p>
                                <p className="text-muted-foreground text-sm">Buat proyek pertama untuk mulai mengelola acara.</p>
                            </div>
                            <Button asChild>
                                <Link href={route('projects.create')}>Buat Proyek</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {projects.data.map((project) => (
                            <Link key={project.id} href={route('projects.show', { project: project.id })}>
                                <Card className="hover:bg-accent/40 h-full transition-colors">
                                    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                                        <div>
                                            <CardTitle className="text-base leading-snug">{project.title}</CardTitle>
                                            <p className="text-muted-foreground mt-1 text-sm">{project.client_name}</p>
                                        </div>
                                        <Badge variant={statusVariant(project.status)}>{project.status_label}</Badge>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div className="text-muted-foreground flex items-center gap-2">
                                            <CalendarDays className="size-4" />
                                            {project.event_date ? dateFormatter.format(new Date(project.event_date)) : 'Tanggal belum diisi'}
                                        </div>
                                        <div className="text-muted-foreground flex items-center gap-2">
                                            <MapPin className="size-4" />
                                            {project.venue || 'Venue belum diisi'}
                                        </div>
                                        <div className="font-medium">{canManage ? currency.format(project.contract_value) : '—'}</div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>
                )}

                {projects.last_page > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {projects.links.map((link) => (
                            <Button
                                key={link.label}
                                asChild={link.url !== null}
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                disabled={link.url === null}
                            >
                                {link.url ? (
                                    <Link href={link.url} dangerouslySetInnerHTML={{ __html: link.label }} />
                                ) : (
                                    <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                )}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
