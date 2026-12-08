import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { LoaderCircle, Trash2, Upload } from 'lucide-react';
import { type FormEvent } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Pengaturan', href: '/settings/profile' },
    { title: 'Organisasi', href: '/settings/organization' },
];

export default function OrganizationSettings({
    organization,
    upload_max_kb: uploadMaxKb,
}: {
    organization: { id: string; name: string; logo_url: string | null; white_label: boolean };
    upload_max_kb: number;
}) {
    const { data, setData, post, processing, errors, reset } = useForm<{ logo: File | null }>({
        logo: null,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('organization.logo.update'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const removeLogo = () => {
        if (confirm('Hapus logo organisasi?')) {
            router.delete(route('organization.logo.destroy'), { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Organisasi" />

            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-3xl font-bold tracking-[-0.035em]">Organisasi</h1>
                        <Badge variant={organization.white_label ? 'default' : 'secondary'}>
                            {organization.white_label ? 'White-label aktif' : 'Starter'}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm">Logo kustom untuk workspace, portal klien, dan rundown vendor.</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Upload className="text-muted-foreground size-4" />
                            Logo organisasi
                        </CardTitle>
                        <CardDescription>
                            PNG, JPG, atau WebP. Maksimal {Math.round(uploadMaxKb / 1024)} MB. Disarankan latar transparan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="bg-muted/40 flex min-h-32 items-center justify-center rounded-xl border border-dashed p-6">
                            {organization.logo_url ? (
                                <img src={organization.logo_url} alt={organization.name} className="max-h-24 max-w-64 object-contain" />
                            ) : (
                                <p className="text-muted-foreground text-sm">Belum ada logo.</p>
                            )}
                        </div>

                        {organization.white_label ? (
                            <form onSubmit={submit} className="space-y-3">
                                <div className="grid gap-2">
                                    <Label htmlFor="logo">Unggah logo</Label>
                                    <Input
                                        id="logo"
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(event) => setData('logo', event.target.files?.[0] ?? null)}
                                    />
                                    {errors.logo && <p className="text-destructive text-sm">{errors.logo}</p>}
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <Button type="submit" disabled={processing || data.logo === null}>
                                        {processing && <LoaderCircle className="size-4 animate-spin" />}
                                        Simpan logo
                                    </Button>

                                    {organization.logo_url && (
                                        <Button type="button" variant="outline" onClick={removeLogo}>
                                            <Trash2 className="size-4" />
                                            Hapus logo
                                        </Button>
                                    )}
                                </div>
                            </form>
                        ) : (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                <p className="font-medium">White-label tersedia di paket Pro.</p>
                                <p className="mt-1 text-amber-800">
                                    Upgrade untuk mengganti logo Ravlo dengan logo {organization.name} di portal klien dan rundown vendor.
                                </p>
                                <Button asChild size="sm" className="mt-3">
                                    <Link href={route('billing.index')}>Lihat paket</Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
