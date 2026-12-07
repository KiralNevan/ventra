import { Button } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { ArrowRight, CalendarClock, Check, CheckCircle2, ChevronDown, LockKeyhole, MessageCircle, QrCode, Users, Wallet } from 'lucide-react';

const steps = [
    {
        number: '01',
        title: 'Susun acara & brief',
        body: 'Buat proyek, isi tanggal dan venue, lalu kunci brief H-3. Revisi setelahnya otomatis jadi change request.',
    },
    {
        number: '02',
        title: 'Siapkan kru & portal',
        body: 'Tugaskan kru, kirim link portal klien, dan import rundown dari CSV. Klien cukup buka link dan PIN.',
    },
    {
        number: '03',
        title: 'Jalankan Hari-H',
        body: 'Geser sesi sekali klik, semua vendor melihat update. Pantau check-in kru, pembayaran, dan profit dari satu layar.',
    },
];

const features = [
    {
        icon: CalendarClock,
        title: 'Live rundown',
        body: 'Auto-shift, undo, fixed anchor, dan sinkronisasi vendor tanpa refresh.',
    },
    {
        icon: LockKeyhole,
        title: 'Brief terkunci',
        body: 'Brief dikunci H-3; perubahan setelahnya tercatat sebagai change request berbayar.',
    },
    {
        icon: Users,
        title: 'Kru & check-in',
        body: 'Database kru, fee default, penugasan per acara, dan check-in lewat QR/magic link.',
    },
    {
        icon: MessageCircle,
        title: 'WhatsApp outbox',
        body: 'Kirim portal, reminder H-7/H-1, dan pesan manual dengan riwayat pengiriman.',
    },
    {
        icon: Wallet,
        title: 'Termin & profit',
        body: 'Pantau tagihan klien, fee kru, pengeluaran, dan margin proyek dalam satu tempat.',
    },
    {
        icon: QrCode,
        title: 'Portal & QR',
        body: 'Portal klien tanpa login, rundown publik lewat QR, dan snapshot acara yang aman.',
    },
];

const audiences = [
    {
        title: 'Wedding organizer',
        body: 'Brief, vendor, keluarga, dan rundown akad-resepsi yang berubah di menit terakhir.',
    },
    {
        title: 'Corporate & agency',
        body: 'Multiple stakeholder, termin pembayaran, dan laporan operasional setelah acara.',
    },
    {
        title: 'Festival & komunitas',
        body: 'Banyak sesi, banyak kru, dan kebutuhan update cepat untuk vendor di lapangan.',
    },
];

const faqs = [
    {
        question: 'Apakah klien perlu membuat akun?',
        answer: 'Tidak. Klien membuka link portal dan memasukkan PIN 4 digit kalau diaktifkan. Brief, rundown, dan termin terlihat tanpa login.',
    },
    {
        question: 'Bisa import rundown yang sudah ada?',
        answer: 'Bisa. Unduh template CSV, isi kolom order, session, start, end, roles, dan notes, lalu import. Format jam memakai HH:MM.',
    },
    {
        question: 'Apakah bisa white-label?',
        answer: 'Portal white-label dan logo kustom tersedia di paket Pro. Paket Starter memakai penanda “Powered by Ravlo”.',
    },
    {
        question: 'Bagaimana keamanan dan retensi data?',
        answer: 'Data terpisah per organisasi, akses berbasis peran, signed URL untuk file, audit log, dan opsi 2FA. Retensi default 12 bulan.',
    },
    {
        question: 'Apakah tetap bisa dipakai saat internet tidak stabil?',
        answer: 'Ravlo adalah PWA. Halaman yang sudah dibuka tetap tersedia dari cache, sementara update live memakai SSE dengan polling sebagai fallback.',
    },
];

const plans = [
    {
        name: 'Starter',
        price: 'Gratis',
        note: 'Untuk mencoba alur kerja',
        points: ['1 proyek aktif', 'Portal klien + live rundown', 'Branding “Powered by Ravlo”'],
        featured: false,
    },
    {
        name: 'Pay-Per-Event',
        price: 'Rp59rb',
        note: 'per acara',
        points: ['1 proyek penuh', 'White-label portal', 'Cocok untuk musim sepi'],
        featured: true,
    },
    {
        name: 'Pro',
        price: 'Rp199rb',
        note: 'per bulan',
        points: ['Proyek tak terbatas', 'Logo kustom', 'Rekap operasional & profit'],
        featured: false,
    },
];

export function LandingInfo({
    ctaHref,
    ctaLabel,
    secondaryHref,
    secondaryLabel,
}: {
    ctaHref: string;
    ctaLabel: string;
    secondaryHref: string;
    secondaryLabel: string;
}) {
    return (
        <div id="landing-info" className="text-dash-ink">
            <section id="cara-kerja" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
                    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
                        <div>
                            <p className="text-dash-muted text-xs font-medium">Cara kerja</p>
                            <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.04em] md:text-4xl">
                                Dari brief sampai Hari-H, satu alur.
                            </h2>
                            <p className="text-dash-muted mt-4 max-w-md text-sm leading-relaxed">
                                Ravlo bukan cuma rundown. Brief, kru, portal klien, pembayaran, dan laporan disimpan di proyek yang sama.
                            </p>
                            <Button asChild className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90 mt-6">
                                <Link href={ctaHref}>
                                    {ctaLabel}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                            {steps.map((step) => (
                                <div key={step.number} className="border-dash-line dark:bg-dash-panel rounded-[26px] border bg-white p-5">
                                    <span className="font-display text-dash-accent text-2xl font-bold">{step.number}</span>
                                    <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                                    <p className="text-dash-muted mt-2 text-xs leading-relaxed">{step.body}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section id="fitur" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
                    <div className="max-w-2xl">
                        <p className="text-dash-muted text-xs font-medium">Fitur</p>
                        <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.04em] md:text-4xl">Yang benar-benar dipakai di lapangan.</h2>
                        <p className="text-dash-muted mt-4 text-sm leading-relaxed">
                            Dibuat untuk EO/WO Indonesia: banyak vendor, banyak perubahan, dan keputusan cepat.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {features.map((feature) => (
                            <div key={feature.title} className="border-dash-line dark:bg-dash-panel rounded-[26px] border bg-white p-5">
                                <div className="bg-dash-accent/10 text-dash-accent flex size-10 items-center justify-center rounded-xl">
                                    <feature.icon className="size-5" />
                                </div>
                                <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                                <p className="text-dash-muted mt-2 text-xs leading-relaxed">{feature.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="untuk-siapa" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
                    <div className="max-w-2xl">
                        <p className="text-dash-muted text-xs font-medium">Dibuat untuk</p>
                        <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.04em] md:text-4xl">
                            Satu sistem untuk tim acara yang bergerak cepat.
                        </h2>
                    </div>
                    <div className="mt-10 grid gap-3 md:grid-cols-3">
                        {audiences.map((audience) => (
                            <div key={audience.title} className="border-dash-line dark:bg-dash-panel rounded-[26px] border bg-white p-5">
                                <h3 className="text-sm font-semibold">{audience.title}</h3>
                                <p className="text-dash-muted mt-2 text-xs leading-relaxed">{audience.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="harga" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-dash-muted text-xs font-medium">Harga</p>
                        <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.04em] md:text-4xl">Mulai gratis, bayar saat ramai.</h2>
                        <p className="text-dash-muted mt-4 text-sm leading-relaxed">
                            Paket bulanan tersedia Rp199rb. Pro tahunan Rp1,99jt, lebih hemat dua bulan.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-3 md:grid-cols-3">
                        {plans.map((plan) => (
                            <div
                                key={plan.name}
                                className={
                                    plan.featured
                                        ? 'border-dash-accent/60 bg-dash-accent/[0.05] rounded-[26px] border p-5 md:p-6'
                                        : 'border-dash-line dark:bg-dash-panel rounded-[26px] border bg-white p-5 md:p-6'
                                }
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h3 className="text-sm font-semibold">{plan.name}</h3>
                                    {plan.featured && (
                                        <span className="bg-dash-accent text-dash-bg rounded-full px-2 py-0.5 text-[9px] font-semibold">
                                            Fleksibel
                                        </span>
                                    )}
                                </div>
                                <p className="font-display mt-5 text-4xl font-bold tracking-[-0.04em]">{plan.price}</p>
                                <p className="text-dash-muted mt-1 text-xs">{plan.note}</p>
                                <ul className="text-dash-muted mt-5 space-y-2 text-xs">
                                    {plan.points.map((point) => (
                                        <li key={point} className="flex items-start gap-2">
                                            <Check className="text-dash-accent mt-0.5 size-3.5 shrink-0" />
                                            {point}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <Button asChild className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90">
                            <Link href={ctaHref}>
                                {ctaLabel}
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href={secondaryHref}>{secondaryLabel}</Link>
                        </Button>
                    </div>
                </div>
            </section>

            <section id="faq" className="border-dash-line border-t">
                <div className="mx-auto max-w-3xl px-4 py-16 md:py-24">
                    <div className="text-center">
                        <p className="text-dash-muted text-xs font-medium">FAQ</p>
                        <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.04em] md:text-4xl">Pertanyaan yang sering muncul.</h2>
                    </div>

                    <div className="divide-dash-line mt-10 divide-y">
                        {faqs.map((faq) => (
                            <details key={faq.question} className="group py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                                    {faq.question}
                                    <ChevronDown className="text-dash-muted size-4 shrink-0 transition-transform group-open:rotate-180" />
                                </summary>
                                <p className="text-dash-muted mt-3 max-w-2xl text-xs leading-relaxed">{faq.answer}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-16 text-center md:py-20">
                    <div className="bg-dash-accent/10 text-dash-accent mx-auto flex size-12 items-center justify-center rounded-2xl">
                        <CheckCircle2 className="size-6" />
                    </div>
                    <h2 className="font-display mt-5 text-3xl font-bold tracking-[-0.04em] md:text-4xl">Acara berikutnya lebih tenang.</h2>
                    <p className="text-dash-muted mx-auto mt-4 max-w-xl text-sm leading-relaxed">
                        Mulai dengan satu proyek gratis. Import rundown, bagikan portal klien, dan jalankan Hari-H tanpa grup WhatsApp yang kacau.
                    </p>
                    <div className="mt-7 flex flex-wrap justify-center gap-3">
                        <Button asChild size="lg" className="bg-dash-accent text-dash-bg hover:bg-dash-accent/90">
                            <Link href={ctaHref}>
                                {ctaLabel}
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href={secondaryHref}>{secondaryLabel}</Link>
                        </Button>
                    </div>
                </div>
            </section>

            <footer className="border-dash-line border-t">
                <div className="text-dash-muted mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs md:flex-row">
                    <p>© {new Date().getFullYear()} Ravlo. Event & Crew Operating System.</p>
                    <p>Dibuat untuk EO/WO Indonesia.</p>
                    <div className="flex items-center gap-4">
                        <Link href={secondaryHref} className="hover:text-dash-ink transition-colors">
                            {secondaryLabel}
                        </Link>
                        <Link href={ctaHref} className="text-dash-ink font-medium hover:underline">
                            {ctaLabel}
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
