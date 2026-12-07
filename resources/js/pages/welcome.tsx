import { LandingInfo } from '@/components/landing-info';
import { Button } from '@/components/ui/button';
import { RavloLandingScroll } from '@/components/ui/ravlo-landing-scroll';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const [showInfoLink, setShowInfoLink] = useState(true);

    useEffect(() => {
        const onScroll = () => setShowInfoLink(window.scrollY < 40);
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const primaryHref = auth.user ? route('dashboard') : route('login');
    const primaryLabel = auth.user ? 'Dashboard' : 'Masuk';
    const ctaHref = auth.user ? route('dashboard') : route('register');
    const ctaLabel = auth.user ? 'Buka dashboard' : 'Mulai gratis';

    return (
        <>
            <Head title="Ravlo — Event & Crew Operating System" />

            <div className="hidden md:block">
                <RavloLandingScroll registerHref={ctaHref} primaryHref={primaryHref} primaryLabel={primaryLabel} ctaLabel={ctaLabel} />
            </div>

            <div className="dashboard-theme app-shell dark:bg-dash-bg hidden bg-[#fbfbfa] md:block">
                <LandingInfo ctaHref={ctaHref} ctaLabel={ctaLabel} secondaryHref={primaryHref} secondaryLabel={primaryLabel} />
            </div>

            <a
                href="#landing-info"
                className={cn(
                    'dashboard-theme landing-info border-dash-line text-dash-ink hover:bg-dash-panel-2 dark:bg-dash-panel fixed right-5 bottom-5 z-50 hidden items-center gap-2 rounded-[9px] border bg-white px-4 py-2 text-xs font-medium shadow-xl backdrop-blur transition-opacity md:inline-flex',
                    !showInfoLink && 'pointer-events-none opacity-0',
                )}
            >
                Harga & fitur
                <ArrowDown className="size-3.5" />
            </a>

            <div className="dashboard-theme app-shell landing-info text-dash-ink dark:bg-dash-bg min-h-screen bg-[#fbfbfa] md:hidden">
                <header className="border-dash-line border-b">
                    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
                        <Link href="/" className="flex items-center">
                            <img src="/brand/ravlo-lockup-black.png" alt="Ravlo" className="h-7 w-auto dark:hidden" />
                            <img src="/brand/ravlo-lockup-white.png" alt="Ravlo" className="hidden h-7 w-auto dark:block" />
                        </Link>
                        <nav className="flex items-center gap-2">
                            {auth.user ? (
                                <Button asChild className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90">
                                    <Link href={route('dashboard')}>Dashboard</Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild variant="ghost">
                                        <Link href={route('login')}>Masuk</Link>
                                    </Button>
                                    <Button asChild className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90">
                                        <Link href={route('register')}>Daftar</Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                <main>
                    <section className="mx-auto max-w-6xl px-4 py-14">
                        <div className="max-w-3xl">
                            <p className="text-dash-muted mb-3 text-sm font-medium tracking-wide uppercase">Event & Crew Operating System</p>
                            <h1 className="li-serif text-dash-ink text-4xl leading-[0.98]">Rundown acara yang tidak pernah kacau.</h1>
                            <p className="text-dash-muted mt-5 max-w-2xl text-lg">
                                Ravlo menyatukan brief, termin, kru, dan live rundown untuk EO/WO Indonesia. Satu klik geser jadwal, semua vendor
                                langsung tahu.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Button asChild size="lg" className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90">
                                    <Link href={ctaHref}>
                                        {ctaLabel}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                                <Button asChild variant="outline" size="lg">
                                    <Link href={auth.user ? route('projects.create') : route('login')}>{auth.user ? 'Buat Proyek' : 'Masuk'}</Link>
                                </Button>
                            </div>
                        </div>
                    </section>

                    <LandingInfo ctaHref={ctaHref} ctaLabel={ctaLabel} secondaryHref={primaryHref} secondaryLabel={primaryLabel} />
                </main>
            </div>
        </>
    );
}
