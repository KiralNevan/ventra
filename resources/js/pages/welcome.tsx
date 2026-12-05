import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CalendarClock, CheckCircle2, Wallet } from 'lucide-react';

const features = [
    {
        title: 'Live Rundown',
        description: 'Satu klik geser jadwal, semua vendor langsung sinkron di Hari-H.',
        icon: CalendarClock,
    },
    {
        title: 'Kunci Brief H-3',
        description: 'Revisi setelah brief dikunci otomatis menjadi change request berbayar.',
        icon: CheckCircle2,
    },
    {
        title: 'Termin & Profit',
        description: 'Pantau pembayaran klien, fee kru, dan profit proyek dalam satu tempat.',
        icon: Wallet,
    },
];

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <div className="bg-background min-h-screen">
            <Head title="Ravlo — Event & Crew Operating System" />

            <header className="border-b">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-6">
                    <Link href="/" className="flex items-center">
                        <img src="/brand/ravlo-lockup-black.png" alt="Ravlo" className="h-7 w-auto dark:hidden" />
                        <img src="/brand/ravlo-lockup-white.png" alt="Ravlo" className="hidden h-7 w-auto dark:block" />
                    </Link>
                    <nav className="flex items-center gap-2">
                        {auth.user ? (
                            <Button asChild>
                                <Link href={route('dashboard')}>Dashboard</Link>
                            </Button>
                        ) : (
                            <>
                                <Button asChild variant="ghost">
                                    <Link href={route('login')}>Masuk</Link>
                                </Button>
                                <Button asChild>
                                    <Link href={route('register')}>Daftar</Link>
                                </Button>
                            </>
                        )}
                    </nav>
                </div>
            </header>

            <main>
                <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
                    <div className="max-w-3xl">
                        <p className="text-muted-foreground mb-3 text-sm font-medium tracking-wide uppercase">Event & Crew Operating System</p>
                        <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Rundown acara yang tidak pernah kacau.</h1>
                        <p className="text-muted-foreground mt-5 max-w-2xl text-lg">
                            Ravlo menyatukan brief, termin, kru, dan live rundown untuk EO/WO Indonesia. Satu klik geser jadwal, semua vendor langsung
                            tahu.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Button asChild size="lg">
                                <Link href={auth.user ? route('dashboard') : route('register')}>
                                    {auth.user ? 'Buka Dashboard' : 'Mulai Gratis'}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="lg">
                                <Link href={auth.user ? route('projects.create') : route('login')}>{auth.user ? 'Buat Proyek' : 'Masuk'}</Link>
                            </Button>
                        </div>
                    </div>
                </section>

                <section className="bg-muted/30 border-y">
                    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3 md:px-6">
                        {features.map((feature) => (
                            <Card key={feature.title}>
                                <CardHeader>
                                    <div className="bg-primary/10 text-primary mb-2 flex size-10 items-center justify-center rounded-lg">
                                        <feature.icon className="size-5" />
                                    </div>
                                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
                    <div className="mb-8 text-center">
                        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Harga sederhana, sesuai ritme acara.</h2>
                        <p className="text-muted-foreground mt-2 text-sm">
                            Mulai gratis. Bayar per acara saat sedang ramai, atau langganan saat sudah rutin.
                        </p>
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Starter</CardTitle>
                                <p className="text-3xl font-semibold">Gratis</p>
                            </CardHeader>
                            <CardContent className="text-muted-foreground space-y-2 text-sm">
                                <p>1 proyek aktif</p>
                                <p>Portal klien + live rundown</p>
                                <p>Branding “Powered by Ravlo”</p>
                            </CardContent>
                        </Card>
                        <Card className="border-primary">
                            <CardHeader>
                                <CardTitle className="text-lg">Pay-Per-Event</CardTitle>
                                <p className="text-3xl font-semibold">
                                    Rp59rb<span className="text-muted-foreground text-sm font-normal">/acara</span>
                                </p>
                            </CardHeader>
                            <CardContent className="text-muted-foreground space-y-2 text-sm">
                                <p>1 proyek penuh</p>
                                <p>White-label portal</p>
                                <p>Cocok untuk musim sepi</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Pro</CardTitle>
                                <p className="text-3xl font-semibold">
                                    Rp199rb<span className="text-muted-foreground text-sm font-normal">/bulan</span>
                                </p>
                            </CardHeader>
                            <CardContent className="text-muted-foreground space-y-2 text-sm">
                                <p>Proyek tak terbatas</p>
                                <p>Logo kustom</p>
                                <p>Rekap operasional</p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6">
                    <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Siap mengelola acara berikutnya?</h2>
                    <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm">
                        Mulai dengan satu proyek gratis. Import rundown, bagikan portal klien, dan jalankan Hari-H dengan lebih tenang.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href={auth.user ? route('dashboard') : route('register')}>
                            {auth.user ? 'Buka Dashboard' : 'Daftar Sekarang'}
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </section>
            </main>

            <footer className="border-t">
                <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm md:flex-row md:px-6">
                    <p>© {new Date().getFullYear()} Ravlo. Event & Crew Operating System.</p>
                    <p>Dibuat untuk EO/WO Indonesia.</p>
                </div>
            </footer>
        </div>
    );
}
