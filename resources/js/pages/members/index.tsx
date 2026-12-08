import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Paginated, type SharedData } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Copy, Mail, Trash2, UserPlus, Users } from 'lucide-react';
import { type FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Anggota', href: '/members' }];

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

interface Member {
    id: string;
    name: string | null;
    email: string | null;
    role: string;
    role_label: string;
    joined_at: string | null;
}

interface PendingInvitation {
    id: string;
    email: string;
    role: string;
    role_label: string;
    expires_at: string | null;
}

interface RoleOption {
    value: string;
    label: string;
}

export default function MembersIndex({
    organization,
    members,
    invitations,
    roles,
}: {
    organization: { id: string; name: string; slug: string };
    members: Paginated<Member>;
    invitations: PendingInvitation[];
    roles: RoleOption[];
}) {
    const { flash } = usePage<SharedData>().props;
    const [copied, setCopied] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        role: 'show_director',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('members.invite'), {
            preserveScroll: true,
            onSuccess: () => reset('email'),
        });
    };

    const copyInvite = async () => {
        if (!flash.invite_url) return;
        await navigator.clipboard.writeText(flash.invite_url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Anggota" />

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-3xl font-bold tracking-[-0.035em]">Anggota</h1>
                        <Badge variant="secondary">{members.total} aktif</Badge>
                    </div>
                    <p className="text-muted-foreground text-sm">Kelola akses dan undangan untuk {organization.name}.</p>
                </div>

                {flash.success && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                )}

                {flash.invite_url && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <p className="text-sm font-medium">Link undangan</p>
                            <p className="text-muted-foreground mt-0.5 truncate text-xs">{flash.invite_url}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={copyInvite}>
                            <Copy className="size-4" />
                            {copied ? 'Tersalin' : 'Salin link'}
                        </Button>
                    </div>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <UserPlus className="text-muted-foreground size-4" />
                            Undang anggota
                        </CardTitle>
                        <CardDescription>Kirim link undangan secara manual via WhatsApp atau email.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row md:items-end">
                            <div className="flex-1 space-y-1.5">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(event) => setData('email', event.target.value)}
                                    placeholder="nama@email.com"
                                    required
                                />
                                {errors.email && <p className="text-destructive text-sm">{errors.email}</p>}
                            </div>
                            <div className="w-full space-y-1.5 md:w-56">
                                <Label htmlFor="role">Role</Label>
                                <select
                                    id="role"
                                    value={data.role}
                                    onChange={(event) => setData('role', event.target.value)}
                                    className="border-input bg-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-hidden"
                                >
                                    {roles.map((role) => (
                                        <option key={role.value} value={role.value}>
                                            {role.label}
                                        </option>
                                    ))}
                                </select>
                                {errors.role && <p className="text-destructive text-sm">{errors.role}</p>}
                            </div>
                            <Button type="submit" className="md:mb-0" disabled={processing}>
                                <UserPlus className="size-4" />
                                Undang
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
                    <Card>
                        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Users className="text-muted-foreground size-4" />
                                    Anggota aktif
                                </CardTitle>
                                <CardDescription>Siapa saja yang punya akses ke workspace.</CardDescription>
                            </div>
                            <Badge variant="outline">{members.total}</Badge>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-1">
                                {members.data.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
                                    >
                                        <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase">
                                            {(member.name ?? member.email ?? '?').slice(0, 2)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{member.name}</p>
                                            <p className="text-muted-foreground mt-0.5 truncate text-xs">{member.email}</p>
                                        </div>
                                        <div className="hidden shrink-0 text-right sm:block">
                                            <p className="text-muted-foreground text-[10px]">
                                                {member.joined_at ? dateFormatter.format(new Date(member.joined_at)) : '-'}
                                            </p>
                                        </div>
                                        <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>{member.role_label}</Badge>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Mail className="text-muted-foreground size-4" />
                                Undangan menunggu
                            </CardTitle>
                            <CardDescription>Link berlaku 7 hari.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {invitations.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                                    <Mail className="text-muted-foreground size-7" />
                                    <p className="text-sm font-medium">Tidak ada undangan</p>
                                    <p className="text-muted-foreground max-w-xs text-xs">Undangan yang belum diterima akan tampil di sini.</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {invitations.map((invitation) => (
                                        <div
                                            key={invitation.id}
                                            className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
                                        >
                                            <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
                                                <Mail className="size-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">{invitation.email}</p>
                                                <p className="text-muted-foreground mt-0.5 text-xs">
                                                    {invitation.role_label} / kedaluwarsa{' '}
                                                    {invitation.expires_at ? dateFormatter.format(new Date(invitation.expires_at)) : '-'}
                                                </p>
                                            </div>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                title="Batalkan"
                                                aria-label={`Batalkan undangan ${invitation.email}`}
                                                onClick={() => {
                                                    if (confirm('Batalkan undangan ini?')) {
                                                        router.delete(route('members.invitations.destroy', { invitation: invitation.id }), {
                                                            preserveScroll: true,
                                                        });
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
