import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Database, Download, FileSpreadsheet, MessageCircle, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Data & export', href: '/settings/data' },
];

type ProjectOption = { id: string; title: string; event_date: string | null };

export default function DataIndex({
    projects,
    retention_months,
    counts,
}: {
    projects: ProjectOption[];
    retention_months: number;
    counts: { projects: number; audit_logs: number; whatsapp_messages: number };
}) {
    const [projectId, setProjectId] = useState(projects[0]?.id ?? '');

    const download = (url: string) => {
        window.location.href = url;
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Data & export" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                        <Database className="size-6" />
                        Data & export
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Unduh data organisasi dalam CSV. Retensi data mengikuti kebijakan yang disepakati.
                    </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    Retensi saat ini: <strong>{retention_months} bulan</strong>. Audit log, WhatsApp outbox, rundown open, dan proyek yang sudah
                    dihapus akan dibersihkan otomatis setiap bulan setelah melewati masa retensi.
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Proyek</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{counts.projects}</p>
                            <p className="text-muted-foreground text-xs">proyek di organisasi ini</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Audit log</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{counts.audit_logs}</p>
                            <p className="text-muted-foreground text-xs">entri aktivitas</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">WA Outbox</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold">{counts.whatsapp_messages}</p>
                            <p className="text-muted-foreground text-xs">pesan tersimpan</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <FileSpreadsheet className="size-4" />
                                Export proyek
                            </CardTitle>
                            <CardDescription>ID, judul, klien, kontak, tanggal, venue, nilai kontrak, dan status.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={() => download(route('data.projects'))}>
                                <Download className="size-4" />
                                Unduh proyek CSV
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ShieldCheck className="size-4" />
                                Export audit log
                            </CardTitle>
                            <CardDescription>Jejak aksi sensitif, aktor, status HTTP, dan IP.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button variant="outline" onClick={() => download(route('data.audit'))}>
                                <Download className="size-4" />
                                Unduh audit CSV
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <MessageCircle className="size-4" />
                                Export WA outbox
                            </CardTitle>
                            <CardDescription>Riwayat pesan, status, gateway, percobaan, dan error.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button variant="outline" onClick={() => download(route('data.whatsapp'))}>
                                <Download className="size-4" />
                                Unduh WA CSV
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Download className="size-4" />
                                Export rundown
                            </CardTitle>
                            <CardDescription>Pilih proyek untuk mengunduh rundown dalam format CSV.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <Select value={projectId} onValueChange={setProjectId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih proyek" />
                                </SelectTrigger>
                                <SelectContent>
                                    {projects.map((project) => (
                                        <SelectItem key={project.id} value={project.id}>
                                            {project.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button variant="outline" disabled={!projectId} onClick={() => download(route('data.rundown', { project: projectId }))}>
                                <Download className="size-4" />
                                Unduh rundown CSV
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                <Badge variant="outline" className="w-fit">
                    CSV memakai UTF-8 BOM agar terbaca di Excel
                </Badge>
            </div>
        </AppLayout>
    );
}
