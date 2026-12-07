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

const primaryCta =
    'bg-dash-accent text-dash-bg hover:bg-dash-accent/90 inline-flex h-[52px] items-center gap-2 rounded-[9px] px-6 text-sm font-medium transition-colors';
const secondaryCta =
    'border-dash-line text-dash-ink hover:bg-dash-panel-2 inline-flex h-[52px] items-center rounded-[9px] border px-6 text-sm font-medium transition-colors';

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
        <div id="landing-info" className="landing-info text-dash-ink">
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400..500&display=swap');
.landing-info{font-family:Inter,system-ui,sans-serif;letter-spacing:-.01em}
.landing-info .li-serif{font-family:Newsreader,'Times New Roman',serif;font-variation-settings:'opsz' 72;font-weight:450;letter-spacing:-.045em}
.landing-info .li-mono{font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.02em}`}</style>

            <section className="border-dash-line border-t">
                <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 md:py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
                    <div>
                        <p className="li-mono text-dash-muted">Cara kerja</p>
                        <h2 className="li-serif mt-5 max-w-xl text-4xl leading-[0.98] md:text-6xl">
                            Dari brief sampai <span className="whitespace-nowrap">Hari-H</span>, satu alur.
                        </h2>
                        <p className="text-dash-muted mt-6 max-w-md text-sm leading-relaxed">
                            Ravlo bukan cuma rundown. Brief, kru, portal klien, pembayaran, dan laporan disimpan di proyek yang sama.
                        </p>
                        <Link href={ctaHref} className={`${primaryCta} mt-8`}>
                            {ctaLabel}
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>

                    <div className="divide-dash-line divide-y">
                        {steps.map((step) => (
                            <div key={step.number} className="grid grid-cols-[54px_minmax(0,1fr)] gap-4 py-6 first:pt-0 last:pb-0">
                                <span className="li-serif text-dash-accent text-3xl leading-none">{step.number}</span>
                                <div>
                                    <h3 className="text-sm font-medium">{step.title}</h3>
                                    <p className="text-dash-muted mt-2 text-xs leading-relaxed">{step.body}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="fitur" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div className="max-w-2xl">
                        <p className="li-mono text-dash-muted">Fitur</p>
                        <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Yang benar-benar dipakai di lapangan.</h2>
                        <p className="text-dash-muted mt-6 text-sm leading-relaxed">
                            Dibuat untuk EO/WO Indonesia: banyak vendor, banyak perubahan, dan keputusan cepat.
                        </p>
                    </div>

                    <div className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature, index) => (
                            <div key={feature.title} className="border-dash-line border-t pt-5">
                                <div className="flex items-center justify-between gap-3">
                                    <feature.icon className="text-dash-accent size-4" strokeWidth={1.5} />
                                    <span className="li-mono text-dash-muted">0{index + 1}</span>
                                </div>
                                <h3 className="mt-8 text-lg font-medium tracking-[-0.02em]">{feature.title}</h3>
                                <p className="text-dash-muted mt-2 max-w-xs text-xs leading-relaxed">{feature.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="untuk-siapa" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div className="max-w-2xl">
                        <p className="li-mono text-dash-muted">Dibuat untuk</p>
                        <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Satu sistem untuk tim acara yang bergerak cepat.</h2>
                    </div>
                    <div className="mt-14 grid gap-8 md:grid-cols-3">
                        {audiences.map((audience) => (
                            <div key={audience.title} className="border-dash-line border-t pt-5">
                                <h3 className="li-serif text-2xl">{audience.title}</h3>
                                <p className="text-dash-muted mt-3 text-xs leading-relaxed">{audience.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="harga" className="border-dash-line border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-20">
                        <div>
                            <p className="li-mono text-dash-muted">Harga</p>
                            <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Mulai gratis, bayar saat ramai.</h2>
                            <p className="text-dash-muted mt-6 max-w-sm text-sm leading-relaxed">
                                Paket bulanan Rp199rb. Pro tahunan Rp1,99jt, lebih hemat dua bulan.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link href={ctaHref} className={primaryCta}>
                                    {ctaLabel}
                                    <ArrowRight className="size-4" />
                                </Link>
                                <Link href={secondaryHref} className={secondaryCta}>
                                    {secondaryLabel}
                                </Link>
                            </div>
                        </div>

                        <div className="grid gap-8 md:grid-cols-3">
                            {plans.map((plan) => (
                                <div
                                    key={plan.name}
                                    className={plan.featured ? 'border-dash-accent border-t-2 pt-5' : 'border-dash-line border-t pt-5'}
                                >
                                    <div className="flex min-h-5 items-center justify-between gap-2">
                                        <h3 className="li-mono text-dash-muted">{plan.name}</h3>
                                        {plan.featured && <span className="li-mono text-dash-accent">Fleksibel</span>}
                                    </div>
                                    <p className="li-serif mt-7 text-4xl leading-none">{plan.price}</p>
                                    <p className="text-dash-muted mt-2 text-xs">{plan.note}</p>
                                    <ul className="text-dash-muted mt-6 space-y-2 text-xs">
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
                    </div>
                </div>
            </section>

            <section id="faq" className="border-dash-line border-t">
                <div className="mx-auto max-w-3xl px-4 py-20 md:py-28">
                    <p className="li-mono text-dash-muted">FAQ</p>
                    <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Pertanyaan yang sering muncul.</h2>

                    <div className="divide-dash-line border-dash-line mt-12 divide-y border-t">
                        {faqs.map((faq) => (
                            <details key={faq.question} className="group py-5">
                                <summary className="li-serif flex cursor-pointer list-none items-center justify-between gap-4 text-xl [&::-webkit-details-marker]:hidden">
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
                <div className="mx-auto max-w-6xl px-4 py-20 text-center md:py-28">
                    <CheckCircle2 className="text-dash-accent mx-auto size-5" strokeWidth={1.5} />
                    <h2 className="li-serif mx-auto mt-6 max-w-2xl text-4xl leading-[0.98] md:text-6xl">Acara berikutnya lebih tenang.</h2>
                    <p className="text-dash-muted mx-auto mt-5 max-w-md text-sm leading-relaxed">
                        Mulai dengan satu proyek gratis. Import rundown, bagikan portal klien, dan jalankan Hari-H tanpa grup WhatsApp yang kacau.
                    </p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <Link href={ctaHref} className={primaryCta}>
                            {ctaLabel}
                            <ArrowRight className="size-4" />
                        </Link>
                        <Link href={secondaryHref} className={secondaryCta}>
                            {secondaryLabel}
                        </Link>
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
