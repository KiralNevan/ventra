import { useEffect, useRef, useState } from 'react';

export function CountUp({
    value,
    suffix = '',
    duration = 650,
    className,
}: {
    value: number;
    suffix?: string;
    duration?: number;
    className?: string;
}) {
    const [display, setDisplay] = useState(0);
    const frame = useRef<number | null>(null);

    useEffect(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduceMotion) {
            setDisplay(value);

            return;
        }

        const start = performance.now();

        const tick = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);

            setDisplay(Math.round(value * eased));

            if (progress < 1) {
                frame.current = requestAnimationFrame(tick);
            }
        };

        frame.current = requestAnimationFrame(tick);

        return () => {
            if (frame.current !== null) {
                cancelAnimationFrame(frame.current);
            }
        };
    }, [duration, value]);

    return (
        <span className={className} aria-label={`${value}${suffix}`}>
            <span aria-hidden="true">
                {display}
                {suffix}
            </span>
        </span>
    );
}
