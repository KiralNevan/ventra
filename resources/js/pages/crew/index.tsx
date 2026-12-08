import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated, type SharedData } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Trash2, UserPlus, Users } from 'lucide-react';
import { type FormEvent } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Kru', href: '/crew' }];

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

export default function CrewIndex({
    organization,
    members,
}: {
    organization: { id: string; name: string };
    members: Paginated<CrewMember>;
}) {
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

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-3xl font-bold tracking-[-0.035em]">Kru</h1>
                        <Badge variant="secondary">{members.total} terdaftar</Badge>
                    </div>
                    <p className="text-muted-foreground text-sm">Database kru lepas untuk {organization.name}.</p>
                </div>

                {flash.success && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}

                <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <UserPlus className="text-muted-foreground size-4" />
                                Tambah kru
                            </CardTitle>
                            <CardDescription>Simpan nama, peran, dan fee default.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="full_name">Nama</Label>
                                    <Input id="full_name" value={data.full_name} onChange={(e) => setData('full_name', e.target.value)} required />
                                    {errors.full_name && <p className="text-destructive text-xs">{errors.full_name}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Telepon</Label>
                                    <Input id="phone" value={data.phone} onChange={(e) => setData('phone', e.target.value)} required />
                                    {errors.phone && <p className="text-destructive text-xs">{errors.phone}</p>}
                                </div>
                                <div className="space-y-1.5">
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
                                <div className="space-y-1.5 sm:col-span-2">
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
                                <div className="sm:col-span-2">
                                    <Button type="submit" disabled={processing}>
                                        <UserPlus className="size-4" />
                                        Tambah Kru
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Users className="text-muted-foreground size-4" />
                                    Daftar kru
                                </CardTitle>
                                <CardDescription>Semua kru yang bisa ditugaskan ke acara.</CardDescription>
                            </div>
                            <Badge variant="outline">{members.total}</Badge>
                        </CardHeader>
                        <CardContent>
                            {members.data.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                    <Users className="text-muted-foreground size-8" />
                                    <p className="text-sm font-medium">Belum ada kru</p>
                                    <p className="text-muted-foreground max-w-xs text-xs">Tambahkan kru pertama lewat form di samping.</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {members.data.map((member) => (
                                        <div
                                            key={member.id}
                                            className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
                                        >
                                            <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase">
                                                {member.full_name.slice(0, 2)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">{member.full_name}</p>
                                                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                                    {member.skill_role} / {member.phone}
                                                </p>
                                            </div>
                                            <p className="text-muted-foreground hidden shrink-0 text-xs tabular-nums sm:block">
                                                {currency.format(member.default_fee)}
                                            </p>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                aria-label={`Hapus ${member.full_name}`}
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

                {members.last_page > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {members.links.map((link) => (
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
