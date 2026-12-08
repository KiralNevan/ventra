import AppLogoIcon from '@/components/app-logo-icon';
import { Head, Link } from '@inertiajs/react';

export default function LegalShow({ title, updatedAt, html }: { title: string; updatedAt: string; html: string }) {
    return (
        <div className="bg-muted/30 min-h-screen">
            <Head title={title} />

            <header className="bg-background border-b">
                <div className="mx-auto flex max-w-3xl items-center justify-between p-4 md:p-6">
                    <Link href={route('home')} className="flex items-center gap-2 font-medium">
                        <AppLogoIcon className="size-8 fill-current" />
                        <span>Ravlo</span>
                    </Link>
                    <Link href={route('register')} className="text-sm underline underline-offset-4">
                        Daftar
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-3xl p-4 md:p-6">
                <article className="bg-background rounded-2xl border p-6 md:p-10">
                    <p className="text-muted-foreground text-xs tracking-wide uppercase">Dokumen legal</p>
                    <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">{title}</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Diperbarui {updatedAt}</p>

                    <div className="legal-content mt-8" dangerouslySetInnerHTML={{ __html: html }} />
                </article>

                <p className="text-muted-foreground mt-6 text-center text-xs">
                    Dengan menggunakan Ravlo, Anda menyetujui{' '}
                    <Link href={route('legal.terms')} className="underline underline-offset-4">
                        Syarat dan Ketentuan
                    </Link>{' '}
                    dan{' '}
                    <Link href={route('legal.privacy')} className="underline underline-offset-4">
                        Kebijakan Privasi
                    </Link>
                    .
                </p>
            </main>
        </div>
    );
}
