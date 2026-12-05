import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Proyek', href: '/projects' },
    { title: 'Proyek Baru', href: '/projects/create' },
];

export default function ProjectsCreate() {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        client_name: '',
        client_phone: '',
        event_date: '',
        venue: '',
        contract_value: '',
        description: '',
        portal_pin: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('projects.store'));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Proyek Baru" />

            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
                        <Link href={route('projects.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-semibold tracking-tight">Proyek Baru</h1>
                    <p className="text-muted-foreground text-sm">Buat acara, lalu bagikan portal ke klien.</p>
                </div>

                <form onSubmit={submit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Informasi Acara</CardTitle>
                            <CardDescription>Data ini tampil di portal klien dan dashboard internal.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-5 md:grid-cols-2">
                            <div className="space-y-2 md:col-span-2">
                                <Label htmlFor="title">Nama Acara</Label>
                                <Input
                                    id="title"
                                    value={data.title}
                                    onChange={(event) => setData('title', event.target.value)}
                                    placeholder="Contoh: Pernikahan Andi & Sari"
                                    required
                                />
                                {errors.title && <p className="text-destructive text-sm">{errors.title}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="client_name">Nama Klien</Label>
                                <Input
                                    id="client_name"
                                    value={data.client_name}
                                    onChange={(event) => setData('client_name', event.target.value)}
                                    placeholder="Nama pengantin / PIC"
                                    required
                                />
                                {errors.client_name && <p className="text-destructive text-sm">{errors.client_name}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="client_phone">Nomor WhatsApp Klien</Label>
                                <Input
                                    id="client_phone"
                                    value={data.client_phone}
                                    onChange={(event) => setData('client_phone', event.target.value)}
                                    placeholder="08xxxxxxxxxx"
                                    required
                                />
                                {errors.client_phone && <p className="text-destructive text-sm">{errors.client_phone}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="event_date">Tanggal Acara</Label>
                                <Input
                                    id="event_date"
                                    type="date"
                                    value={data.event_date}
                                    onChange={(event) => setData('event_date', event.target.value)}
                                    required
                                />
                                {errors.event_date && <p className="text-destructive text-sm">{errors.event_date}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="venue">Venue</Label>
                                <Input
                                    id="venue"
                                    value={data.venue}
                                    onChange={(event) => setData('venue', event.target.value)}
                                    placeholder="Gedung / hotel / lokasi"
                                />
                                {errors.venue && <p className="text-destructive text-sm">{errors.venue}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="contract_value">Nilai Kontrak (Rp)</Label>
                                <Input
                                    id="contract_value"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={data.contract_value}
                                    onChange={(event) => setData('contract_value', event.target.value)}
                                    placeholder="0"
                                />
                                {errors.contract_value && <p className="text-destructive text-sm">{errors.contract_value}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="portal_pin">PIN Portal (opsional)</Label>
                                <Input
                                    id="portal_pin"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={data.portal_pin}
                                    onChange={(event) => setData('portal_pin', event.target.value.replace(/\D/g, '').slice(0, 4))}
                                    placeholder="4 digit"
                                />
                                <p className="text-muted-foreground text-xs">Kosongkan jika klien tidak perlu PIN.</p>
                                {errors.portal_pin && <p className="text-destructive text-sm">{errors.portal_pin}</p>}
                            </div>

                            <div className="space-y-2 md:col-span-2">
                                <Label htmlFor="description">Catatan Internal</Label>
                                <textarea
                                    id="description"
                                    value={data.description}
                                    onChange={(event) => setData('description', event.target.value)}
                                    placeholder="Catatan brief awal, permintaan khusus, dsb."
                                    rows={4}
                                    className="border-input bg-background ring-offset-background focus-visible:ring-ring flex min-h-24 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
                                />
                                {errors.description && <p className="text-destructive text-sm">{errors.description}</p>}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="mt-6 flex justify-end gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('projects.index')}>Batal</Link>
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Buat Proyek'}
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
