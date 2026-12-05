const compactNumber = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
});

const dayFormatter = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
});

const monthFormatter = new Intl.DateTimeFormat('id-ID', {
    month: 'short',
});

const weekdayFormatter = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
});

const yearFormatter = new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
});

export function compactCurrency(value: number): string {
    return `Rp ${compactNumber.format(value)}`;
}

export function parseDateOnly(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);

    return next;
}

export function diffDays(from: Date, to: Date): number {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());

    return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

export function formatShortDate(value: string | Date): string {
    return shortDateFormatter.format(typeof value === 'string' ? parseDateOnly(value) : value);
}

export function formatDay(value: string | Date): string {
    return dayFormatter.format(typeof value === 'string' ? parseDateOnly(value) : value);
}

export function formatMonth(value: string | Date): string {
    return monthFormatter.format(typeof value === 'string' ? parseDateOnly(value) : value).toUpperCase();
}

export function formatWeekday(value: string | Date): string {
    return weekdayFormatter.format(typeof value === 'string' ? parseDateOnly(value) : value);
}

export function formatYear(value: string | Date): string {
    return yearFormatter.format(typeof value === 'string' ? parseDateOnly(value) : value);
}

export function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

export function initialsOf(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return 'VT';
    }

    return parts
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}
