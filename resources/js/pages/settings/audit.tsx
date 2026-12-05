import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Search, ShieldCheck } from 'lucide-react';
import { type FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Audit log', href: '/settings/audit' },
];

type AuditRow = {
    id: string;
    action: string;
    subject_label: string | null;
    subject_type: string | null;
    subject_id: string | null;
    ip_address: string | null;
    user: { name: string; email: string } | null;
    status: number | null;
    metadata: Record<string, unknown> | null;
    created_at: string | null;
    created_at_label: string | null;
};

function statusVariant(status: number | null): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === null) {
        return 'outline';
    }

    if (status >= 500) {
        return 'destructive';
    }

    if (status >= 400) {
        return 'secondary';
    }

    return 'default';
}

export default function AuditIndex({ logs, filters }: { logs: Paginated<AuditRow>; filters: { action: string; from: string; to: string } }) {
    const [action, setAction] = useState(filters.action ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(route('audit.index'), { action, from, to }, { preserveState: true, replace: true });
    };

    const reset = () => {
        setAction('');
        setFrom('');
        setTo('');
        router.get(route('audit.index'), {}, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Audit log" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <ShieldCheck className="size-6" />
                            Audit log
                        </h1>
                        <p className="text-muted-foreground text-sm">Jejak aksi sensitif di organisasi ini.</p>
                    </div>
                    <Badge variant="outline">{logs.total} entri</Badge>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Filter</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row md:items-end">
                            <div className="flex-1">
                                <label className="text-muted-foreground mb-1.5 block text-xs" htmlFor="audit-action">
                                    Aksi
                                </label>
                                <div className="relative">
                                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                    <Input
                                        id="audit-action"
                                        value={action}
                                        onChange={(event) => setAction(event.target.value)}
                                        placeholder="projects.store, auth.login..."
                                        className="pl-9"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-muted-foreground mb-1.5 block text-xs" htmlFor="audit-from">
                                    Dari
                                </label>
                                <Input id="audit-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                            </div>
                            <div>
                                <label className="text-muted-foreground mb-1.5 block text-xs" htmlFor="audit-to">
                                    Sampai
                                </label>
                                <Input id="audit-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                            </div>
                            <div className="flex gap-2">
                                <Button type="submit">Terapkan</Button>
                                <Button type="button" variant="outline" onClick={reset}>
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Aktivitas terbaru</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {logs.data.length === 0 ? (
                            <div className="text-muted-foreground flex flex-col items-center gap-2 py-14 text-center text-sm">
                                <ShieldCheck className="size-8" />
                                <p>Belum ada aktivitas yang cocok dengan filter ini.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[860px] text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b text-left text-xs">
                                            <th className="py-2 pr-3 font-medium">Waktu</th>
                                            <th className="py-2 pr-3 font-medium">Aktor</th>
                                            <th className="py-2 pr-3 font-medium">Aksi</th>
                                            <th className="py-2 pr-3 font-medium">Subjek</th>
                                            <th className="py-2 pr-3 font-medium">Status</th>
                                            <th className="py-2 font-medium">IP</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.data.map((log) => (
                                            <tr key={log.id} className="border-b last:border-0">
                                                <td className="text-muted-foreground py-3 pr-3 text-xs whitespace-nowrap">{log.created_at_label}</td>
                                                <td className="py-3 pr-3">
                                                    <p className="font-medium">{log.user?.name ?? 'Sistem'}</p>
                                                    <p className="text-muted-foreground text-xs">{log.user?.email ?? '—'}</p>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <code className="bg-muted rounded px-1.5 py-0.5 text-[11px]">{log.action}</code>
                                                </td>
                                                <td className="max-w-56 py-3 pr-3">
                                                    <p className="truncate">{log.subject_label ?? '—'}</p>
                                                    <p className="text-muted-foreground truncate text-xs">{log.subject_type ?? '—'}</p>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    {log.status !== null ? (
                                                        <Badge variant={statusVariant(log.status)}>{log.status}</Badge>
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </td>
                                                <td className="text-muted-foreground py-3 text-xs">{log.ip_address ?? '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {logs.last_page > 1 && (
                            <div className="mt-5 flex flex-wrap items-center gap-2">
                                {logs.links.map((link) => (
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
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
