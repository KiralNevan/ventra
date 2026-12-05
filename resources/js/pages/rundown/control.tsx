import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type RundownItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Lock, Megaphone, Play, Square, Undo2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';

interface ControlProject {
    id: string;
    title: string;
    event_date: string | null;
    venue: string | null;
    version: number;
}

interface Broadcast {
    id: string;
    message: string;
    severity: string;
    created_at: string | null;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function RundownControl({
    project,
    items,
    broadcast,
}: {
    project: ControlProject;
    items: RundownItem[];
    broadcast: Broadcast | null;
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Proyek', href: '/projects' },
        { title: project.title, href: `/projects/${project.id}` },
        { title: 'Kontrol Rundown', href: `/projects/${project.id}/rundown/control` },
    ];

    const broadcastForm = useForm({ message: '', severity: 'info' });
    const [lastShift, setLastShift] = useState<{ itemId: string; minutes: number } | null>(null);

    const shift = (itemId: string, minutes: number) => {
        setLastShift({ itemId, minutes });
        router.patch(
            route('projects.rundown.shift', { project: project.id }),
            { from_item_id: itemId, shift_minutes: minutes },
            { preserveScroll: true },
        );
    };

    const undoShift = () => {
        if (!lastShift) {
            return;
        }

        router.patch(
            route('projects.rundown.shift', { project: project.id }),
            { from_item_id: lastShift.itemId, shift_minutes: -lastShift.minutes },
            { preserveScroll: true, onSuccess: () => setLastShift(null) },
        );
    };

    const setStatus = (itemId: string, status: string) => {
        router.patch(route('projects.rundown.status', { project: project.id, item: itemId }), { item_status: status }, { preserveScroll: true });
    };

    const sendBroadcast = (event: FormEvent) => {
        event.preventDefault();
        broadcastForm.post(route('projects.rundown.broadcast', { project: project.id }), {
            preserveScroll: true,
            onSuccess: () => broadcastForm.reset(),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Kontrol Rundown — ${project.title}`} />

            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
                            <Link href={route('projects.show', { project: project.id })}>
                                <ArrowLeft className="size-4" />
                                Kembali
                            </Link>
                        </Button>
                        <h1 className="text-2xl font-semibold tracking-tight">{project.title}</h1>
                        <p className="text-muted-foreground text-sm">
                            {project.event_date ? dateFormatter.format(new Date(project.event_date)) : '-'} · {project.venue || '-'} · v
                            {project.version}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {lastShift && (
                            <Button size="sm" variant="outline" onClick={undoShift}>
                                <Undo2 className="size-4" />
                                Undo
                            </Button>
                        )}
                        <Badge variant="outline">Show Control</Badge>
                    </div>
                </div>

                {broadcast && (
                    <div
                        className={`rounded-lg border p-3 text-sm ${
                            broadcast.severity === 'danger'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : broadcast.severity === 'warning'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-sky-200 bg-sky-50 text-sky-800'
                        }`}
                    >
                        <p className="font-medium">Broadcast aktif</p>
                        <p>{broadcast.message}</p>
                    </div>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Megaphone className="size-4" />
                            Broadcast Darurat
                        </CardTitle>
                        <CardDescription>Pesan tampil di layar semua vendor.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={sendBroadcast} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                            <div className="flex-1 space-y-1">
                                <Label htmlFor="message">Pesan</Label>
                                <Input
                                    id="message"
                                    value={broadcastForm.data.message}
                                    onChange={(event) => broadcastForm.setData('message', event.target.value)}
                                    placeholder="Contoh: Akad dimulai 10 menit lagi."
                                    required
                                />
                                {broadcastForm.errors.message && <p className="text-destructive text-xs">{broadcastForm.errors.message}</p>}
                            </div>
                            <div className="w-full space-y-1 sm:w-36">
                                <Label htmlFor="severity">Level</Label>
                                <select
                                    id="severity"
                                    value={broadcastForm.data.severity}
                                    onChange={(event) => broadcastForm.setData('severity', event.target.value)}
                                    className="border-input bg-background flex h-10 w-full rounded-md border px-3 py-2 text-sm"
                                >
                                    <option value="info">Info</option>
                                    <option value="warning">Peringatan</option>
                                    <option value="danger">Darurat</option>
                                </select>
                            </div>
                            <Button type="submit" disabled={broadcastForm.processing}>
                                Kirim
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Sesi Acara</CardTitle>
                        <CardDescription>Geser sesi yang molor; sesi setelah fixed anchor tidak ikut bergeser.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {items.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Belum ada rundown. Import di halaman proyek.</p>
                        ) : (
                            items.map((item) => (
                                <div key={item.id} className="rounded-lg border p-3">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <p className="text-sm font-medium">
                                                {item.start}–{item.end} · {item.session_name}
                                                {item.fixed_anchor && (
                                                    <Badge variant="outline" className="ml-2">
                                                        <Lock className="mr-1 size-3" />
                                                        Fixed
                                                    </Badge>
                                                )}
                                            </p>
                                            <div className="mt-1 flex flex-wrap gap-1">
                                                {item.target_roles.map((role) => (
                                                    <Badge key={role} variant="secondary" className="text-[10px]">
                                                        {role}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                        <Badge variant="outline">{item.item_status}</Badge>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <span className="text-muted-foreground text-xs">Geser:</span>
                                        {[-30, -15, -5].map((minutes) => (
                                            <Button
                                                key={minutes}
                                                size="sm"
                                                variant="ghost"
                                                disabled={item.fixed_anchor}
                                                onClick={() => shift(item.id, minutes)}
                                            >
                                                {minutes}m
                                            </Button>
                                        ))}
                                        {[5, 15, 30].map((minutes) => (
                                            <Button
                                                key={minutes}
                                                size="sm"
                                                variant="outline"
                                                disabled={item.fixed_anchor}
                                                onClick={() => shift(item.id, minutes)}
                                            >
                                                +{minutes}m
                                            </Button>
                                        ))}
                                        <Button size="sm" variant="ghost" onClick={() => setStatus(item.id, 'IN_PROGRESS')}>
                                            <Play className="size-4" />
                                            Mulai
                                        </Button>
                                        <Button size="sm" variant="ghost" onClick={() => setStatus(item.id, 'DONE')}>
                                            <Square className="size-4" />
                                            Selesai
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
