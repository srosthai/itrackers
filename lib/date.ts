// Calendar-day helpers. Dates are "YYYY-MM-DD" strings in the user's own
// timezone; Date#toISOString would shift them to UTC (a day early in Cambodia).

export function toISODate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

export function parseISODate(value: string): Date {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    return new Date(year, month - 1, day);
}

export function isISODate(value: unknown): value is string {
    return typeof value === 'string'
        && /^\d{4}-\d{2}-\d{2}$/.test(value)
        && toISODate(parseISODate(value)) === value;
}

export function addDays(value: string, days: number): string {
    const date = parseISODate(value);
    date.setDate(date.getDate() + days);
    return toISODate(date);
}

/** Shift a "YYYY-MM" month. */
export function addMonths(month: string, count: number): string {
    const [year, monthNumber] = month.split('-').map(Number);
    return toISODate(new Date(year, monthNumber - 1 + count, 1)).slice(0, 7);
}

export function daysInMonth(month: string): number {
    const [year, monthNumber] = month.split('-').map(Number);
    return new Date(year, monthNumber, 0).getDate();
}

// Chrome ships without Khmer date names and silently falls back to English
const KHMER_MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
const KHMER_WEEKDAYS = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
const KHMER_WEEKDAYS_NARROW = ['អា', 'ច', 'អ', 'ពុ', 'ព្រ', 'សុ', 'ស'];

type DateFormat = Pick<Intl.DateTimeFormatOptions, 'weekday' | 'day' | 'month' | 'year'>;

/** Format a "YYYY-MM-DD" day for display. */
export function formatDate(value: string, locale: string, format: DateFormat): string {
    const date = parseISODate(value);
    if (!locale.startsWith('km')) return date.toLocaleDateString(locale, format);

    const weekdays = format.weekday === 'narrow' ? KHMER_WEEKDAYS_NARROW : KHMER_WEEKDAYS;
    return [
        format.weekday && weekdays[date.getDay()],
        format.day && date.getDate(),
        format.month && KHMER_MONTHS[date.getMonth()],
        format.year && date.getFullYear(),
    ].filter(Boolean).join(' ');
}

export type Period = 'today' | 'week' | 'month' | 'year';

export function getPeriodRange(period: Period, now = new Date()): { startDate: string; endDate: string } {
    const today = toISODate(now);
    const year = now.getFullYear();
    const month = now.getMonth();

    switch (period) {
        case 'today':
            return { startDate: today, endDate: today };
        case 'week': {
            const startDate = addDays(today, -now.getDay());
            return { startDate, endDate: addDays(startDate, 6) };
        }
        case 'month':
            return {
                startDate: toISODate(new Date(year, month, 1)),
                endDate: toISODate(new Date(year, month + 1, 0)),
            };
        case 'year':
            return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
    }
}
