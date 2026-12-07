import { landingSections, type LandingSectionId } from '@/components/landing-sections';
import { Link } from '@inertiajs/react';
import { useEffect, useState, type MouseEvent } from 'react';

export function LandingNav({ primaryHref, primaryLabel }: { primaryHref: string; primaryLabel: string }) {
    const [active, setActive] = useState<LandingSectionId>('cara-kerja');
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 12);

            let current: LandingSectionId = 'cara-kerja';

            for (const section of landingSections) {
                const element = document.getElementById(section.id);

                if (element && element.getBoundingClientRect().top <= 140) {
                    current = section.id;
                }
            }

            setActive(current);
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    const jumpTo = (event: MouseEvent<HTMLAnchorElement>, id: LandingSectionId) => {
        const target = document.getElementById(id);

        if (!target) {
            return;
        }

        event.preventDefault();
        setActive(id);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `#${id}`);
    };

    return (
        <nav aria-label="Navigasi utama" className="dashboard-theme fixed inset-x-0 top-0 z-50 hidden md:block">
            <div
                className={`transition-colors duration-300 ${
                    scrolled
                        ? 'border-dash-line dark:bg-dash-bg/85 border-b bg-[#fbfbfa]/85 backdrop-blur-md'
                        : 'border-b border-transparent bg-transparent'
                }`}
            >
                <div className="relative mx-auto flex h-[88px] max-w-[1440px] items-center justify-between px-6 md:px-8 lg:h-[108px] lg:px-11 xl:pr-[72px]">
                    <Link href="/" className="flex items-center" aria-label="Ravlo">
                        <img src="/brand/ravlo-lockup-black.png" alt="Ravlo" className="h-6 w-auto lg:h-[30px] dark:hidden" />
                        <img src="/brand/ravlo-lockup-white.png" alt="Ravlo" className="hidden h-6 w-auto lg:h-[30px] dark:block" />
                    </Link>

                    <div className="border-dash-line bg-dash-panel absolute top-1/2 left-1/2 flex h-[48px] -translate-x-1/2 -translate-y-1/2 items-center gap-[4px] rounded-[13px] border p-1 shadow-[0_1px_2px_rgba(27,28,25,0.1)] lg:h-[56px] lg:gap-[5px]">
                        {landingSections.map((section) => (
                            <a
                                key={section.id}
                                href={`#${section.id}`}
                                onClick={(event) => jumpTo(event, section.id)}
                                aria-current={active === section.id ? 'location' : undefined}
                                className={`grid h-10 shrink-0 place-items-center rounded-[10px] px-3 text-[12px] whitespace-nowrap transition-colors lg:h-12 lg:px-4 lg:text-[13px] ${
                                    active === section.id
                                        ? 'bg-dash-accent text-dash-bg'
                                        : 'text-dash-muted hover:bg-dash-panel-2 hover:text-dash-ink'
                                }`}
                            >
                                {section.label}
                            </a>
                        ))}
                    </div>

                    <Link
                        href={primaryHref}
                        className="border-dash-line bg-dash-panel text-dash-ink hover:bg-dash-panel-2 grid h-11 min-w-[100px] place-items-center rounded-[7px] border px-4 text-xs shadow-[0_1px_2px_rgba(27,28,25,0.1)] transition-colors lg:h-12 lg:min-w-[125px] lg:text-[12.5px]"
                    >
                        {primaryLabel}
                    </Link>
                </div>
            </div>
        </nav>
    );
}

export default LandingNav;
