import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { MoreHorizontal } from 'lucide-react';

export function Panel({ className, children, ...props }: React.ComponentProps<'section'>) {
    return (
        <section className={cn('dash-panel flex h-full min-w-0 flex-col p-5 md:p-6', className)} {...props}>
            {children}
        </section>
    );
}

export function PanelHeading({
    title,
    actionHref,
    actionLabel = 'Buka',
    children,
}: {
    title: string;
    actionHref?: string;
    actionLabel?: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
                <h2 className="text-dash-muted text-[10px] font-semibold tracking-[0.26em] uppercase">{title}</h2>
                {children}
            </div>
            {actionHref && (
                <Link
                    href={actionHref}
                    aria-label={actionLabel}
                    className="text-dash-muted hover:border-dash-accent/40 hover:text-dash-accent focus-visible:ring-dash-accent/70 flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    <MoreHorizontal className="size-4" />
                </Link>
            )}
        </div>
    );
}

export function PanelLegend({ items, trailing }: { items: Array<{ label: string; className: string }>; trailing?: React.ReactNode }) {
    return (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
            {items.map((item) => (
                <span key={item.label} className="text-dash-muted inline-flex items-center gap-1.5 text-[10px] font-medium">
                    <span className={cn('size-1.5 rounded-full', item.className)} />
                    {item.label}
                </span>
            ))}
            {trailing && <span className="text-dash-muted ml-auto text-[10px]">{trailing}</span>}
        </div>
    );
}

export function AvatarStack({ initials, compact = false }: { initials: string[]; compact?: boolean }) {
    if (initials.length === 0) {
        return null;
    }

    return (
        <div className="flex -space-x-1.5" aria-hidden="true">
            {initials.slice(0, 3).map((initialsText, index) => (
                <span
                    key={`${initialsText}-${index}`}
                    className={cn(
                        'flex items-center justify-center rounded-full border border-black/20 bg-[#f0f4e8] font-semibold text-[#0b0d0b]',
                        compact ? 'size-5 text-[8px]' : 'size-6 text-[9px]',
                    )}
                >
                    {initialsText}
                </span>
            ))}
        </div>
    );
}
