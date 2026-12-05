import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { type FormEvent } from 'react';

export default function TwoFactorChallenge() {
    const { data, setData, post, processing, errors } = useForm({ code: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('two-factor.verify'));
    };

    return (
        <AuthLayout title="Verifikasi dua langkah" description="Masukkan kode dari aplikasi authenticator atau salah satu kode pemulihan.">
            <Head title="Verifikasi dua langkah" />

            <form className="flex flex-col gap-6" onSubmit={submit}>
                <div className="grid gap-2">
                    <Label htmlFor="code">Kode verifikasi</Label>
                    <Input
                        id="code"
                        inputMode="text"
                        autoComplete="one-time-code"
                        autoFocus
                        value={data.code}
                        onChange={(event) => setData('code', event.target.value)}
                        placeholder="123456 atau kode pemulihan"
                    />
                    <InputError message={errors.code} />
                </div>

                <Button type="submit" className="w-full" disabled={processing}>
                    {processing && <LoaderCircle className="size-4 animate-spin" />}
                    Verifikasi
                </Button>

                <p className="text-muted-foreground text-center text-sm">
                    <Link href={route('login')} className="underline underline-offset-4">
                        Kembali ke halaman login
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}
