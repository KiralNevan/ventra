import { landingSections, type LandingSectionId } from '@/components/landing-sections';
import { Link } from '@inertiajs/react';
import { useEffect, useState, type MouseEvent } from 'react';

const storySteps = [
    { id: 'rundown', label: 'Rundown', progress: 0.33 },
    { id: 'brief', label: 'Brief', progress: 0.82 },
    { id: 'portal', label: 'Portal', progress: 1 },
] as const;

type StoryStep = (typeof storySteps)[number]['id'];

const itemClass =
    'grid h-[42px] shrink-0 place-items-center rounded-[10px] px-3 text-[12px] whitespace-nowrap transition-colors xl:h-12 xl:px-4 xl:text-[13px]';
const idleClass = 'text-dash-muted hover:bg-dash-panel-2 hover:text-dash-ink';
const activeClass = 'bg-dash-accent text-dash-bg';

export function LandingNav({ primaryHref, primaryLabel }: { primaryHref: string; primaryLabel: string }) {
    const [activeSection, setActiveSection] = useState<LandingSectionId>('cara-kerja');
    const [storyStep, setStoryStep] = useState<StoryStep>('rundown');
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const scroller = document.querySelector<HTMLElement>('.rvl');

        if (!scroller) {
            return;
        }

        const updateStoryStep = () => {
            const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
            const progress = scroller.scrollTop / max;

            setStoryStep(progress < 0.74 ? 'rundown' : progress < 0.9 ? 'brief' : 'portal');
        };

        updateStoryStep();
        scroller.addEventListener('scroll', updateStoryStep, { passive: true });

        return () => scroller.removeEventListener('scroll', updateStoryStep);
    }, []);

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

            setActiveSection(current);
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    const jumpToSection = (event: MouseEvent<HTMLAnchorElement>, id: LandingSectionId) => {
        const target = document.getElementById(id);

        if (!target) {
            return;
        }

        event.preventDefault();
        setActiveSection(id);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `#${id}`);
    };

    const jumpToStory = (event: MouseEvent<HTMLButtonElement>, step: (typeof storySteps)[number]) => {
        event.preventDefault();
        setStoryStep(step.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const scroller = document.querySelector<HTMLElement>('.rvl');

        if (scroller) {
            const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
            scroller.scrollTo({ top: step.progress * max, behavior: 'smooth' });
        }
    };

    return (
        <nav aria-label="Navigasi utama" className="dashboard-theme fixed inset-x-0 top-0 z-50 hidden lg:block">
            <div
                className={`transition-colors duration-300 ${
                    scrolled
                        ? 'border-dash-line dark:bg-dash-bg/85 border-b bg-[#fbfbfa]/85 backdrop-blur-md'
                        : 'border-b border-transparent bg-transparent'
                }`}
            >
                <div className="relative mx-auto flex h-[96px] max-w-[1440px] items-center justify-between px-8 lg:px-11 xl:h-[108px] xl:pr-[72px]">
                    <Link href="/" className="flex items-center" aria-label="Ravlo">
                        <img src="/brand/ravlo-lockup-black.png" alt="Ravlo" className="h-[26px] w-auto xl:h-[30px] dark:hidden" />
                        <img src="/brand/ravlo-lockup-white.png" alt="Ravlo" className="hidden h-[26px] w-auto xl:h-[30px] dark:block" />
                    </Link>

                    <div className="border-dash-line bg-dash-panel absolute top-1/2 left-1/2 flex h-[50px] -translate-x-1/2 -translate-y-1/2 items-center gap-[3px] rounded-[13px] border p-1 shadow-[0_1px_2px_rgba(27,28,25,0.1)] xl:h-[56px] xl:gap-[5px]">
                        {storySteps.map((step) => (
                            <button
                                key={step.id}
                                type="button"
                                onClick={(event) => jumpToStory(event, step)}
                                aria-pressed={!scrolled && storyStep === step.id}
                                className={`${itemClass} ${!scrolled && storyStep === step.id ? activeClass : idleClass}`}
                            >
                                {step.label}
                            </button>
                        ))}

                        <span aria-hidden className="bg-dash-line mx-1 h-5 w-px shrink-0 xl:h-6" />

                        {landingSections.map((section) => (
                            <a
                                key={section.id}
                                href={`#${section.id}`}
                                onClick={(event) => jumpToSection(event, section.id)}
                                aria-current={scrolled && activeSection === section.id ? 'location' : undefined}
                                className={`${itemClass} ${scrolled && activeSection === section.id ? activeClass : idleClass}`}
                            >
                                {section.label}
                            </a>
                        ))}
                    </div>

                    <Link
                        href={primaryHref}
                        className="border-dash-line bg-dash-panel text-dash-ink hover:bg-dash-panel-2 grid h-11 min-w-[104px] place-items-center rounded-[7px] border px-4 text-xs shadow-[0_1px_2px_rgba(27,28,25,0.1)] transition-colors xl:h-12 xl:min-w-[125px] xl:text-[12.5px]"
                    >
                        {primaryLabel}
                    </Link>
                </div>
            </div>
        </nav>
    );
}

export default LandingNav;
