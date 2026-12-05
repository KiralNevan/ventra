import HeadingSmall from '@/components/heading-small';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Copy, Mail, Trash2, UserPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Anggota', href: '/settings/members' }];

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

export default function Members({
    organization,
    members,
    invitations,
    roles,
}: {
    organization: { id: string; name: string; slug: string };
    members: Member[];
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

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Anggota organisasi" description={`Kelola akses untuk ${organization.name}.`} />

                    {flash.success && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                    )}

                    {flash.invite_url && (
                        <div className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <p className="text-sm font-medium">Link undangan</p>
                                <p className="text-muted-foreground truncate text-xs">{flash.invite_url}</p>
                            </div>
                            <Button size="sm" variant="outline" onClick={copyInvite}>
                                <Copy className="size-4" />
                                {copied ? 'Tersalin' : 'Salin link'}
                            </Button>
                        </div>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Undang anggota</CardTitle>
                            <CardDescription>Kirim link undangan secara manual via WhatsApp atau email.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="flex-1 space-y-2">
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
                                <div className="w-full space-y-2 sm:w-48">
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
                                <Button type="submit" disabled={processing}>
                                    <UserPlus className="size-4" />
                                    Undang
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Anggota aktif</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="divide-y">
                                {members.map((member) => (
                                    <div key={member.id} className="flex items-center justify-between gap-3 py-3">
                                        <div>
                                            <p className="text-sm font-medium">{member.name}</p>
                                            <p className="text-muted-foreground text-xs">{member.email}</p>
                                        </div>
                                        <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>{member.role_label}</Badge>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Undangan menunggu</CardTitle>
                            <CardDescription>Link berlaku 7 hari.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {invitations.length === 0 ? (
                                <p className="text-muted-foreground text-sm">Tidak ada undangan menunggu.</p>
                            ) : (
                                <div className="divide-y">
                                    {invitations.map((invitation) => (
                                        <div key={invitation.id} className="flex items-center justify-between gap-3 py-3">
                                            <div className="flex items-center gap-3">
                                                <Mail className="text-muted-foreground size-4" />
                                                <div>
                                                    <p className="text-sm font-medium">{invitation.email}</p>
                                                    <p className="text-muted-foreground text-xs">
                                                        {invitation.role_label} · kedaluwarsa{' '}
                                                        {invitation.expires_at ? dateFormatter.format(new Date(invitation.expires_at)) : '-'}
                                                    </p>
                                                </div>
                                            </div>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                title="Batalkan"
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
            </SettingsLayout>
        </AppLayout>
    );
}
