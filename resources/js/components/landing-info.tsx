import { Link } from '@inertiajs/react';
import { ArrowRight, CalendarClock, Check, CheckCircle2, ChevronDown, LockKeyhole, MessageCircle, QrCode, Users, Wallet } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { landingSections } from './landing-sections';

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
        art: 'wedding' as const,
        title: 'Wedding organizer',
        body: 'Brief, vendor, keluarga, dan rundown akad-resepsi yang berubah di menit terakhir.',
    },
    {
        art: 'corporate' as const,
        title: 'Corporate & agency',
        body: 'Multiple stakeholder, termin pembayaran, dan laporan operasional setelah acara.',
    },
    {
        art: 'festival' as const,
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
    'bg-dash-accent text-dash-bg hover:bg-dash-accent/90 group inline-flex h-[52px] items-center gap-2 rounded-[9px] px-6 text-sm font-medium transition-colors';
const secondaryCta =
    'border-dash-line text-dash-ink hover:bg-dash-panel-2 inline-flex h-[52px] items-center rounded-[9px] border px-6 text-sm font-medium transition-colors';

const revealStyle = (index = 0) => ({ transitionDelay: `${index * 65}ms` });

function RundownPreview() {
    const sessions = [
        { time: '16:00', name: 'Registrasi', status: 'Selesai', done: true },
        { time: '17:00', name: 'Akad', status: 'Berjalan', live: true },
        { time: '19:00', name: 'Dinner', status: 'Menunggu' },
    ];

    return (
        <div data-reveal className="relative mx-auto w-full max-w-lg pt-10 pb-8">
            <div aria-hidden className="border-dash-line pointer-events-none absolute inset-x-6 top-0 bottom-10 rounded-t-[999px] border" />

            <div className="border-dash-line bg-dash-panel relative rounded-[18px] border p-4 shadow-[0_30px_80px_-54px_rgba(27,28,25,0.65)] md:p-5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="li-mono text-dash-muted">Rundown · 11 Des 2026</p>
                        <p className="li-serif mt-2 text-2xl leading-none">Gala Dinner</p>
                    </div>
                    <span className="li-mono border-dash-accent/25 text-dash-accent rounded-[6px] border px-2 py-1">H-5</span>
                </div>

                <div className="mt-5 space-y-2">
                    {sessions.map((session) => (
                        <div key={session.name} className="border-dash-line flex items-center gap-3 rounded-[8px] border px-3 py-2">
                            <span className="li-mono text-dash-muted w-10 shrink-0">{session.time}</span>
                            <span className="min-w-0 flex-1 truncate text-xs">{session.name}</span>
                            {session.done ? (
                                <Check className="text-dash-accent size-3.5 shrink-0" />
                            ) : (
                                <span
                                    className={
                                        session.live
                                            ? 'bg-dash-warn size-1.5 shrink-0 rounded-full'
                                            : 'border-dash-muted size-1.5 shrink-0 rounded-full border'
                                    }
                                />
                            )}
                            <span
                                className={`li-mono shrink-0 ${session.done ? 'text-dash-accent' : session.live ? 'text-dash-warn' : 'text-dash-muted'}`}
                            >
                                {session.status}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="border-dash-line mt-5 border-t pt-4">
                    <div className="flex items-center justify-between">
                        <span className="li-mono text-dash-muted">Kesiapan rundown</span>
                        <span className="text-xs font-medium tabular-nums">67%</span>
                    </div>
                    <div className="bg-foreground/10 mt-2 h-1.5 overflow-hidden rounded-full">
                        <div className="landing-meter bg-dash-accent h-full rounded-full" style={{ width: '67%' }} />
                    </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                    <div className="flex -space-x-1.5" aria-hidden>
                        {['DC', 'BS', 'SN'].map((initials) => (
                            <span
                                key={initials}
                                className="border-dash-line bg-dash-panel-2 text-dash-muted flex size-6 items-center justify-center rounded-full border text-[8px] font-semibold"
                            >
                                {initials}
                            </span>
                        ))}
                    </div>
                    <span className="li-mono text-dash-muted">6 kru · 5 sesi</span>
                </div>
            </div>

            <div className="landing-float border-dash-line bg-dash-panel absolute right-3 -bottom-2 w-40 rounded-[12px] border p-3 shadow-[0_18px_40px_-28px_rgba(27,28,25,0.55)] md:-right-5">
                <p className="li-mono text-dash-muted">Portal klien</p>
                <p className="mt-1 text-xs font-medium">PIN 2481</p>
                <p className="li-mono text-dash-accent mt-1">Terkirim</p>
            </div>
        </div>
    );
}

function AudienceArt({ variant }: { variant: 'wedding' | 'corporate' | 'festival' }) {
    return (
        <svg
            viewBox="0 0 260 120"
            className="landing-art text-dash-accent/[0.65] h-24 w-full transition-transform duration-500 group-hover:scale-[1.025]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {variant === 'wedding' && (
                <>
                    <path d="M48 108V58c0-22 18-38 40-38h84c22 0 40 16 40 38v50" />
                    <path d="M34 108h192M120 31v77M88 58h64M120 58v29M108 72h24" />
                    <path d="M120 20v11M114 26h12" />
                    <circle cx="76" cy="46" r="4" />
                    <circle cx="164" cy="46" r="4" />
                    <path d="M48 108V88M212 108V88M40 88h16M204 88h16" />
                </>
            )}
            {variant === 'corporate' && (
                <>
                    <path d="M43 20h174v65H43zM58 35h144v35H58z" />
                    <path d="M86 85v23M174 85v23M68 108h124M98 51h56M126 35v35" />
                    <circle cx="130" cy="52" r="9" />
                    <path d="M130 40v-8M118 52h-8M150 52h8" />
                </>
            )}
            {variant === 'festival' && (
                <>
                    <path d="M38 108V82l52-49 52 49v26M142 108V82l52-49 28 26" />
                    <path d="M44 82h96M148 82h74M28 108h204" />
                    <path d="M84 108V91H64M166 108V91h20M120 108V91" />
                    <path d="M64 33c18 10 38 10 54 0M164 33c18 10 38 10 54 0" />
                    <circle cx="52" cy="52" r="3" />
                    <circle cx="212" cy="52" r="3" />
                </>
            )}
        </svg>
    );
}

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
    const rootRef = useRef<HTMLDivElement>(null);
    const [activeSection, setActiveSection] = useState('cara-kerja');

    useEffect(() => {
        const root = rootRef.current;

        if (!root) {
            return;
        }

        const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            elements.forEach((element) => element.classList.add('is-revealed'));

            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-revealed');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -7% 0px' },
        );

        elements.forEach((element) => observer.observe(element));

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const root = rootRef.current;

        if (!root) {
            return;
        }

        const sections = landingSections
            .map((item) => root.querySelector<HTMLElement>(`#${item.id}`))
            .filter((section): section is HTMLElement => section !== null);

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];

                if (visible) {
                    setActiveSection(visible.target.id);
                }
            },
            { rootMargin: '-28% 0px -58% 0px', threshold: [0, 0.15, 0.5] },
        );

        sections.forEach((section) => observer.observe(section));

        return () => observer.disconnect();
    }, []);

    const jumpTo = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
        const section = rootRef.current?.querySelector<HTMLElement>(`#${id}`);

        if (!section) {
            return;
        }

        event.preventDefault();
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', `#${id}`);
    };

    return (
        <div ref={rootRef} id="landing-info" className="landing-info text-dash-ink">
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400..500&display=swap');
.landing-info{font-family:Inter,system-ui,sans-serif;letter-spacing:-.01em}
.landing-info .li-serif{font-family:Newsreader,'Times New Roman',serif;font-variation-settings:'opsz' 72;font-weight:450;letter-spacing:-.045em}
.landing-info .li-mono{font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.02em}
.landing-info [data-reveal]{opacity:0;transform:translateY(18px);transition:opacity .75s cubic-bezier(.2,.75,.25,1),transform .75s cubic-bezier(.2,.75,.25,1)}
.landing-info [data-reveal].landing-reveal-fade{transform:none}
.landing-info [data-reveal].is-revealed{opacity:1;transform:none}
.landing-info .landing-meter{transform:scaleX(0);transform-origin:left;transition:transform 1.1s cubic-bezier(.2,.75,.25,1) .18s}
.landing-info [data-reveal].is-revealed .landing-meter{transform:scaleX(1)}
.landing-info .landing-float{animation:li-float 5s ease-in-out infinite}
@keyframes li-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@media (prefers-reduced-motion:reduce){.landing-info [data-reveal]{opacity:1;transform:none;transition:none}.landing-info .landing-meter{transform:none;transition:none}.landing-info .landing-float{animation:none}}`}</style>

            <nav aria-label="Navigasi informasi" className="sticky top-0 z-30 py-3 lg:hidden">
                <div className="border-dash-line dark:bg-dash-bg/85 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-0.5 overflow-x-auto rounded-[12px] border bg-[#fbfbfa]/85 p-1 shadow-[0_1px_2px_rgba(27,28,25,0.1)] backdrop-blur-md">
                    {landingSections.map((item) => (
                        <a
                            key={item.id}
                            href={`#${item.id}`}
                            onClick={(event) => jumpTo(event, item.id)}
                            className={`shrink-0 rounded-[9px] px-3 py-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                activeSection === item.id
                                    ? 'bg-dash-accent text-dash-bg'
                                    : 'text-dash-muted hover:bg-dash-panel-2 hover:text-dash-ink'
                            }`}
                        >
                            {item.label}
                        </a>
                    ))}
                </div>
            </nav>

            <section id="cara-kerja" className="border-dash-line relative scroll-mt-28 overflow-hidden border-t">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[url('/landing/venue-backdrop.svg')] bg-[length:1100px_auto] bg-[position:right_top] bg-no-repeat opacity-[0.22] dark:bg-[url('/landing/venue-backdrop-dark.svg')] dark:opacity-[0.14]"
                />
                <div className="relative mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-20">
                        <div data-reveal className="landing-reveal-fade">
                            <p className="li-mono text-dash-muted">Cara kerja</p>
                            <h2 className="li-serif mt-5 max-w-xl text-4xl leading-[0.98] md:text-6xl">
                                Dari brief sampai <span className="whitespace-nowrap">Hari-H</span>, satu alur.
                            </h2>
                            <p className="text-dash-muted mt-6 max-w-md text-sm leading-relaxed">
                                Ravlo bukan cuma rundown. Brief, kru, portal klien, pembayaran, dan laporan disimpan di proyek yang sama.
                            </p>
                            <Link href={ctaHref} className={`${primaryCta} mt-8`}>
                                {ctaLabel}
                                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                        </div>

                        <RundownPreview />
                    </div>

                    <div className="divide-dash-line border-dash-line mt-16 grid divide-y border-t md:grid-cols-3 md:divide-x md:divide-y-0">
                        {steps.map((step, index) => (
                            <div key={step.number} data-reveal style={revealStyle(index)} className="py-6 md:px-6 md:py-7 md:first:pl-0 md:last:pr-0">
                                <span className="li-serif text-dash-accent text-3xl leading-none">{step.number}</span>
                                <h3 className="mt-4 text-sm font-medium">{step.title}</h3>
                                <p className="text-dash-muted mt-2 max-w-xs text-xs leading-relaxed">{step.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="fitur" className="border-dash-line scroll-mt-28 border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div data-reveal className="max-w-2xl">
                        <p className="li-mono text-dash-muted">Fitur</p>
                        <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Yang benar-benar dipakai di lapangan.</h2>
                        <p className="text-dash-muted mt-6 text-sm leading-relaxed">
                            Dibuat untuk EO/WO Indonesia: banyak vendor, banyak perubahan, dan keputusan cepat.
                        </p>
                    </div>

                    <div className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature, index) => (
                            <div
                                key={feature.title}
                                data-reveal
                                style={revealStyle(index)}
                                className="group border-dash-line hover:border-dash-accent/40 border-t pt-5 transition-colors"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <feature.icon
                                        className="text-dash-accent size-4 transition-transform duration-300 group-hover:-translate-y-0.5"
                                        strokeWidth={1.5}
                                    />
                                    <span className="li-mono text-dash-muted">0{index + 1}</span>
                                </div>
                                <h3 className="mt-8 text-lg font-medium tracking-[-0.02em]">{feature.title}</h3>
                                <p className="text-dash-muted mt-2 max-w-xs text-xs leading-relaxed">{feature.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="untuk-siapa" className="border-dash-line scroll-mt-28 border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div data-reveal className="max-w-2xl">
                        <p className="li-mono text-dash-muted">Dibuat untuk</p>
                        <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Satu sistem untuk tim acara yang bergerak cepat.</h2>
                    </div>
                    <div className="mt-14 grid gap-8 md:grid-cols-3">
                        {audiences.map((audience, index) => (
                            <div key={audience.title} data-reveal style={revealStyle(index)} className="group border-dash-line border-t pt-5">
                                <AudienceArt variant={audience.art} />
                                <h3 className="li-serif mt-4 text-2xl">{audience.title}</h3>
                                <p className="text-dash-muted mt-3 text-xs leading-relaxed">{audience.body}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="harga" className="border-dash-line scroll-mt-28 border-t">
                <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
                    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-20">
                        <div data-reveal className="landing-reveal-fade">
                            <p className="li-mono text-dash-muted">Harga</p>
                            <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Mulai gratis, bayar saat ramai.</h2>
                            <p className="text-dash-muted mt-6 max-w-sm text-sm leading-relaxed">
                                Paket bulanan Rp199rb. Pro tahunan Rp1,99jt, lebih hemat dua bulan.
                            </p>
                            <div className="relative z-10 mt-8 flex flex-wrap gap-3">
                                <Link href={ctaHref} className={primaryCta}>
                                    {ctaLabel}
                                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                                </Link>
                                <Link href={secondaryHref} className={secondaryCta}>
                                    {secondaryLabel}
                                </Link>
                            </div>
                        </div>

                        <div className="grid gap-8 md:grid-cols-3">
                            {plans.map((plan, index) => (
                                <div
                                    key={plan.name}
                                    data-reveal
                                    style={revealStyle(index)}
                                    className={`group transition-colors ${
                                        plan.featured
                                            ? 'border-dash-accent hover:bg-dash-accent/[0.035] border-t-2 pt-5'
                                            : 'border-dash-line hover:bg-dash-panel-2/30 border-t pt-5'
                                    }`}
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

            <section id="faq" className="border-dash-line scroll-mt-28 border-t">
                <div className="mx-auto max-w-3xl px-4 py-20 md:py-28">
                    <div data-reveal>
                        <p className="li-mono text-dash-muted">FAQ</p>
                        <h2 className="li-serif mt-5 text-4xl leading-[0.98] md:text-6xl">Pertanyaan yang sering muncul.</h2>
                    </div>

                    <div className="divide-dash-line border-dash-line mt-12 divide-y border-t">
                        {faqs.map((faq, index) => (
                            <details key={faq.question} data-reveal style={revealStyle(index)} className="group py-5">
                                <summary className="li-serif hover:text-dash-accent flex cursor-pointer list-none items-center justify-between gap-4 text-xl transition-colors [&::-webkit-details-marker]:hidden">
                                    {faq.question}
                                    <ChevronDown className="text-dash-muted size-4 shrink-0 transition-transform group-open:rotate-180" />
                                </summary>
                                <p className="text-dash-muted mt-3 max-w-2xl text-xs leading-relaxed">{faq.answer}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className="border-dash-line relative overflow-hidden border-t">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[url('/landing/venue-foreground.svg')] bg-[length:1200px_auto] bg-[position:center_bottom] bg-no-repeat opacity-[0.22] dark:bg-[url('/landing/venue-foreground-dark.svg')] dark:opacity-[0.12]"
                />
                <div data-reveal className="landing-reveal-fade relative mx-auto max-w-6xl px-4 py-20 text-center md:py-28">
                    <CheckCircle2 className="text-dash-accent mx-auto size-5" strokeWidth={1.5} />
                    <h2 className="li-serif mx-auto mt-6 max-w-2xl text-4xl leading-[0.98] md:text-6xl">Acara berikutnya lebih tenang.</h2>
                    <p className="text-dash-muted mx-auto mt-5 max-w-md text-sm leading-relaxed">
                        Mulai dengan satu proyek gratis. Import rundown, bagikan portal klien, dan jalankan Hari-H tanpa grup WhatsApp yang kacau.
                    </p>
                    <div className="relative z-10 mt-8 flex flex-wrap justify-center gap-3">
                        <Link href={ctaHref} className={primaryCta}>
                            {ctaLabel}
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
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
