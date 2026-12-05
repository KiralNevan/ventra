import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Trash2, UserPlus } from 'lucide-react';
import { type FormEvent } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Kru', href: '/settings/crew' }];

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

interface CrewMember {
    id: string;
    full_name: string;
    phone: string;
    skill_role: string;
    default_fee: number;
}

export default function CrewSettings({ organization, members }: { organization: { id: string; name: string }; members: CrewMember[] }) {
    const { flash } = usePage<SharedData>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        full_name: '',
        phone: '',
        skill_role: '',
        default_fee: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('crew.store'), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Kru" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Database kru" description={`Kru lepas untuk ${organization.name}.`} />

                    {flash.success && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah kru</CardTitle>
                            <CardDescription>Nama, peran, dan fee default.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="full_name">Nama</Label>
                                    <Input id="full_name" value={data.full_name} onChange={(e) => setData('full_name', e.target.value)} required />
                                    {errors.full_name && <p className="text-destructive text-xs">{errors.full_name}</p>}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="phone">Telepon</Label>
                                    <Input id="phone" value={data.phone} onChange={(e) => setData('phone', e.target.value)} required />
                                    {errors.phone && <p className="text-destructive text-xs">{errors.phone}</p>}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="skill_role">Peran</Label>
                                    <Input
                                        id="skill_role"
                                        value={data.skill_role}
                                        onChange={(e) => setData('skill_role', e.target.value)}
                                        placeholder="MC / Fotografer / Sound"
                                        required
                                    />
                                    {errors.skill_role && <p className="text-destructive text-xs">{errors.skill_role}</p>}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="default_fee">Fee default (Rp)</Label>
                                    <Input
                                        id="default_fee"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={data.default_fee}
                                        onChange={(e) => setData('default_fee', e.target.value)}
                                    />
                                    {errors.default_fee && <p className="text-destructive text-xs">{errors.default_fee}</p>}
                                </div>
                                <div className="md:col-span-2">
                                    <Button type="submit" disabled={processing}>
                                        <UserPlus className="size-4" />
                                        Tambah Kru
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Daftar kru</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {members.length === 0 ? (
                                <p className="text-muted-foreground text-sm">Belum ada kru.</p>
                            ) : (
                                <div className="divide-y">
                                    {members.map((member) => (
                                        <div key={member.id} className="flex items-center justify-between gap-3 py-3">
                                            <div>
                                                <p className="text-sm font-medium">{member.full_name}</p>
                                                <p className="text-muted-foreground text-xs">
                                                    {member.skill_role} · {member.phone} · {currency.format(member.default_fee)}
                                                </p>
                                            </div>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                onClick={() => {
                                                    if (confirm('Hapus kru ini?')) {
                                                        router.delete(route('crew.destroy', { crewMember: member.id }), { preserveScroll: true });
                                                    }
                                                }}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
