import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Copy, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: '2FA', href: '/settings/two-factor' },
];

export default function TwoFactor({
    enabled,
    secret,
    qr_data_uri,
    confirmed_at,
    recovery_codes_count,
    recovery_codes,
}: {
    enabled: boolean;
    secret: string | null;
    otpauth_url: string | null;
    qr_data_uri: string | null;
    confirmed_at: string | null;
    recovery_codes_count: number;
    recovery_codes: string[];
}) {
    const { flash } = usePage<SharedData>().props;
    const enableForm = useForm({ code: '' });
    const disableForm = useForm({ password: '' });
    const [copied, setCopied] = useState(false);

    const copyRecoveryCodes = async () => {
        await navigator.clipboard.writeText(recovery_codes.join('\n'));
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Autentikasi dua faktor" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Autentikasi dua faktor" description="Tambahkan lapisan keamanan kedua untuk akun owner/admin." />

                    {flash.success && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{flash.success}</div>
                    )}
                    {flash.error && (
                        <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">{flash.error}</div>
                    )}

                    {enabled ? (
                        <>
                            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                                <CheckCircle2 className="mt-0.5 size-5" />
                                <div>
                                    <p className="font-medium">2FA aktif</p>
                                    <p className="text-sm text-emerald-800">Diaktifkan {confirmed_at ?? '—'}.</p>
                                    <p className="mt-1 text-xs text-emerald-700">{recovery_codes_count} kode pemulihan tersisa.</p>
                                </div>
                            </div>

                            {recovery_codes.length > 0 && (
                                <Card className="border-amber-300">
                                    <CardHeader>
                                        <CardTitle className="text-base">Simpan kode pemulihan ini</CardTitle>
                                        <CardDescription>Kode hanya ditampilkan sekali. Gunakan jika aplikasi authenticator hilang.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="bg-muted grid grid-cols-2 gap-2 rounded-lg p-3 font-mono text-sm">
                                            {recovery_codes.map((code) => (
                                                <span key={code}>{code}</span>
                                            ))}
                                        </div>
                                        <Button variant="outline" size="sm" onClick={copyRecoveryCodes}>
                                            <Copy className="size-4" />
                                            {copied ? 'Tersalin' : 'Salin semua'}
                                        </Button>
                                    </CardContent>
                                </Card>
                            )}

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Nonaktifkan 2FA</CardTitle>
                                    <CardDescription>Masukkan password untuk mematikan autentikasi dua faktor.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            disableForm.post(route('two-factor.disable'), { preserveScroll: true });
                                        }}
                                        className="space-y-3"
                                    >
                                        <div>
                                            <Label htmlFor="disable-password">Password</Label>
                                            <Input
                                                id="disable-password"
                                                type="password"
                                                value={disableForm.data.password}
                                                onChange={(event) => disableForm.setData('password', event.target.value)}
                                                autoComplete="current-password"
                                            />
                                            <InputError message={disableForm.errors.password} className="mt-2" />
                                        </div>
                                        <Button type="submit" variant="destructive" disabled={disableForm.processing}>
                                            Nonaktifkan 2FA
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </>
                    ) : (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ShieldCheck className="size-4" />
                                    Aktifkan 2FA
                                </CardTitle>
                                <CardDescription>
                                    Scan QR dengan Google Authenticator, Authy, atau aplikasi TOTP lain, lalu masukkan kode 6 digit.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                <div className="flex flex-col items-start gap-5 sm:flex-row">
                                    {qr_data_uri && (
                                        <img
                                            src={qr_data_uri}
                                            alt="QR code autentikasi dua faktor"
                                            className="size-44 rounded-xl border bg-white p-2"
                                        />
                                    )}
                                    <div className="space-y-2">
                                        <p className="text-muted-foreground text-xs">Tidak bisa scan? Masukkan kode ini secara manual:</p>
                                        <code className="bg-muted block rounded-md px-3 py-2 font-mono text-sm tracking-widest">{secret}</code>
                                        <p className="text-muted-foreground text-xs">Kode berubah setiap 30 detik.</p>
                                    </div>
                                </div>

                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        enableForm.post(route('two-factor.enable'), { preserveScroll: true });
                                    }}
                                    className="max-w-xs space-y-3"
                                >
                                    <div>
                                        <Label htmlFor="two-factor-code">Kode 6 digit</Label>
                                        <Input
                                            id="two-factor-code"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            value={enableForm.data.code}
                                            onChange={(event) => enableForm.setData('code', event.target.value)}
                                            placeholder="123456"
                                        />
                                        <InputError message={enableForm.errors.code} className="mt-2" />
                                    </div>
                                    <Button type="submit" disabled={enableForm.processing}>
                                        Aktifkan 2FA
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
