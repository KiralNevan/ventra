import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Head, Link, router } from '@inertiajs/react';
import { Building2 } from 'lucide-react';

interface Invitation {
    organization_name: string;
    email: string;
    role: string;
    role_label: string;
    expires_at: string | null;
}

interface CurrentUser {
    name: string;
    email: string;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function InvitationAccept({
    token,
    invitation,
    currentUser,
}: {
    token: string;
    invitation: Invitation;
    currentUser: CurrentUser | null;
}) {
    const emailMatches = currentUser?.email?.toLowerCase() === invitation.email.toLowerCase();

    const accept = () => {
        router.post(route('invitations.accept', { token }));
    };

    return (
        <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
            <Head title={`Undangan ${invitation.organization_name}`} />
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
                        <Building2 className="size-6" />
                    </div>
                    <CardTitle>Undangan Bergabung</CardTitle>
                    <CardDescription>
                        {invitation.organization_name} mengundang Anda sebagai <strong>{invitation.role_label}</strong>.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="rounded-lg border p-3 text-sm">
                        <p className="text-muted-foreground text-xs">Email yang diundang</p>
                        <p className="font-medium">{invitation.email}</p>
                        {invitation.expires_at && (
                            <p className="text-muted-foreground mt-1 text-xs">
                                Berlaku sampai {dateFormatter.format(new Date(invitation.expires_at))}
                            </p>
                        )}
                    </div>

                    {currentUser === null ? (
                        <div className="space-y-3">
                            <p className="text-muted-foreground text-sm">
                                Masuk atau daftar dengan email <strong>{invitation.email}</strong> untuk menerima undangan.
                            </p>
                            <div className="flex gap-2">
                                <Button asChild className="flex-1">
                                    <Link href={route('login')}>Masuk</Link>
                                </Button>
                                <Button asChild variant="outline" className="flex-1">
                                    <Link href={route('register')}>Daftar</Link>
                                </Button>
                            </div>
                        </div>
                    ) : emailMatches ? (
                        <Button className="w-full" onClick={accept}>
                            Gabung ke {invitation.organization_name}
                        </Button>
                    ) : (
                        <div className="space-y-2">
                            <p className="text-destructive text-sm">
                                Anda masuk sebagai {currentUser.email}. Undangan ini ditujukan untuk {invitation.email}.
                            </p>
                            <Button asChild variant="outline" className="w-full">
                                <Link href={route('dashboard')}>Kembali ke Dashboard</Link>
                            </Button>
                        </div>
                    )}

                    <p className="text-muted-foreground text-center text-xs">Powered by Ventra</p>
                </CardContent>
            </Card>
        </div>
    );
}
