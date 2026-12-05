import { cn } from '@/lib/utils';
import { type PaymentTrendPoint } from './types';

const WIDTH = 320;
const HEIGHT = 82;

type Point = { x: number; y: number };

function toPoints(values: number[]): Point[] {
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = max - min || 1;
    const step = WIDTH / Math.max(values.length - 1, 1);

    return values.map((value, index) => ({
        x: index * step,
        y: HEIGHT - 6 - ((value - min) / span) * (HEIGHT - 14),
    }));
}

function smoothPath(points: Point[]): string {
    if (points.length < 2) {
        return '';
    }

    let path = `M ${points[0].x} ${points[0].y}`;

    for (let index = 0; index < points.length - 1; index += 1) {
        const previous = points[index - 1] ?? points[index];
        const current = points[index];
        const next = points[index + 1];
        const afterNext = points[index + 2] ?? next;

        const controlOneX = current.x + (next.x - previous.x) / 6;
        const controlOneY = current.y + (next.y - previous.y) / 6;
        const controlTwoX = next.x - (afterNext.x - current.x) / 6;
        const controlTwoY = next.y - (afterNext.y - current.y) / 6;

        path += ` C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${next.x} ${next.y}`;
    }

    return path;
}

export function Sparkline({ trend, className }: { trend: PaymentTrendPoint[]; className?: string }) {
    const bookedPath = smoothPath(toPoints(trend.map((point) => point.booked)));
    const paidPath = smoothPath(toPoints(trend.map((point) => point.paid)));
    const paidPoints = toPoints(trend.map((point) => point.paid));
    const lastPoint = paidPoints[paidPoints.length - 1];

    return (
        <div className={cn('mt-4', className)}>
            <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                preserveAspectRatio="none"
                className="h-24 w-full overflow-visible"
                role="img"
                aria-label="Tren nilai kontrak dan pembayaran enam bulan terakhir"
            >
                <defs>
                    <linearGradient id="paid-area" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#c9c4b8" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#c9c4b8" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {trend.length > 1 && (
                    <>
                        <path d={`${paidPath} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`} fill="url(#paid-area)" />
                        <path
                            d={bookedPath}
                            fill="none"
                            stroke="#b7a38e"
                            strokeWidth="1.5"
                            strokeDasharray="4 5"
                            vectorEffect="non-scaling-stroke"
                            opacity="0.75"
                        />
                        <path d={paidPath} fill="none" stroke="#c9c4b8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                        {lastPoint && <circle cx={lastPoint.x} cy={lastPoint.y} r="3" fill="#c9c4b8" />}
                    </>
                )}
            </svg>

            <div className="text-dash-muted mt-2 flex justify-between text-[9px] font-medium tracking-[0.16em] uppercase">
                {trend.map((point) => (
                    <span key={point.label}>{point.label}</span>
                ))}
            </div>
        </div>
    );
}
