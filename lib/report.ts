// Report calculations and CSV text, kept apart from the page so they can be tested.

import { buildSeries, getChange, getTotals, type CashflowPoint } from './dashboard.ts';
import { addDays, addMonths, daysInMonth, parseISODate } from './date.ts';

export interface ReportTransaction {
    transactionId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number | string;
    categoryId?: string;
    note?: string;
}

interface ReportCategory {
    categoryId: string;
    name: string;
    parentCategoryId?: string;
}

export interface DateRange {
    start: string;
    end: string;
}

export interface ReportRow {
    id: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    note: string;
    category: string;
}

export interface CategoryTotal {
    name: string;
    amount: number;
    /** Part of all income or all expenses, from 0 to 1 */
    share: number;
}

/** Longest range that still gets one bar per day */
const MAX_DAILY_BARS = 31;

export const getMonthRange = (month: string): DateRange => ({ start: `${month}-01`, end: `${month}-${daysInMonth(month)}` });
export const getYearRange = (year: string): DateRange => ({ start: `${year}-01-01`, end: `${year}-12-31` });

export function countDays({ start, end }: DateRange): number {
    // Rounded, because a daylight saving change makes a day 23 or 25 hours long
    return Math.round((parseISODate(end).getTime() - parseISODate(start).getTime()) / 86_400_000) + 1;
}

/** The period just before: a full month or year for those, otherwise the same number of days. */
export function getPreviousRange(range: DateRange): DateRange {
    const month = range.start.slice(0, 7);
    if (range.start === getMonthRange(month).start && range.end === getMonthRange(month).end) {
        return getMonthRange(addMonths(month, -1));
    }
    const year = range.start.slice(0, 4);
    if (range.start === getYearRange(year).start && range.end === getYearRange(year).end) {
        return getYearRange(String(Number(year) - 1));
    }
    return { start: addDays(range.start, -countDays(range)), end: addDays(range.start, -1) };
}

function getChartKeys(range: DateRange): string[] {
    const days = countDays(range);
    if (days <= MAX_DAILY_BARS) return Array.from({ length: days }, (_, i) => addDays(range.start, i));

    const keys: string[] = [];
    for (let month = range.start.slice(0, 7); month <= range.end.slice(0, 7); month = addMonths(month, 1)) keys.push(month);
    return keys;
}

function getCategoryTotals(rows: ReportRow[], type: ReportRow['type']): CategoryTotal[] {
    const totals = new Map<string, number>();
    for (const row of rows) {
        if (row.type === type) totals.set(row.category, (totals.get(row.category) ?? 0) + Math.round(row.amount * 100));
    }
    const sum = [...totals.values()].reduce((a, b) => a + b, 0);
    return [...totals]
        .map(([name, cents]) => ({ name, amount: cents / 100, share: sum ? cents / sum : 0 }))
        .sort((a, b) => b.amount - a.amount);
}

export function buildReport(
    transactions: ReportTransaction[],
    categories: ReportCategory[],
    range: DateRange,
    uncategorizedLabel: string,
) {
    const byId = new Map(categories.map((c) => [c.categoryId, c]));
    const getName = (id?: string) => {
        const category = byId.get(id ?? '');
        if (!category) return uncategorizedLabel;
        const parent = byId.get(category.parentCategoryId ?? '');
        return parent ? `${parent.name} › ${category.name}` : category.name;
    };
    const within = ({ start, end }: DateRange) => transactions.filter((tx) => {
        const day = String(tx.date).slice(0, 10);
        return day >= start && day <= end;
    });

    const current = within(range);
    const rows = current
        .map((tx): ReportRow => ({
            id: tx.transactionId,
            type: tx.type,
            date: String(tx.date).slice(0, 10),
            amount: Number(tx.amount) || 0,
            note: tx.note?.trim() ?? '',
            category: getName(tx.categoryId),
        }))
        .sort((a, b) => b.date.localeCompare(a.date));

    const totals = getTotals(current);
    const previous = getTotals(within(getPreviousRange(range)));
    const compare = (key: keyof typeof totals) => ({
        amount: totals[key],
        previous: previous[key],
        // A percentage makes no sense when the money left was below zero before
        change: previous[key] < 0 ? null : getChange(totals[key], previous[key]),
    });
    const chart: CashflowPoint[] = buildSeries(current, getChartKeys(range));

    return {
        income: compare('income'),
        expense: compare('expense'),
        net: compare('net'),
        chart,
        spending: getCategoryTotals(rows, 'expense'),
        earnings: getCategoryTotals(rows, 'income'),
        rows,
    };
}

export type Report = ReturnType<typeof buildReport>;

function toCell(value: string): string {
    // Excel runs cells that start with these as formulas; a leading ' keeps them as text
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: ReportRow[], headers: { date: string; note: string; category: string; income: string; expense: string }): string {
    const lines = [
        [headers.date, headers.note, headers.category, headers.income, headers.expense],
        ...rows.map((row) => [
            row.date,
            row.note,
            row.category,
            row.type === 'income' ? row.amount.toFixed(2) : '',
            row.type === 'expense' ? row.amount.toFixed(2) : '',
        ]),
    ];
    // The first character tells Excel the file is UTF-8, so Khmer text opens correctly
    return `\uFEFF${lines.map((cells) => cells.map(toCell).join(',')).join('\r\n')}\r\n`;
}
