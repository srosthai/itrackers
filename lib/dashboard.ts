// Pure dashboard calculations, kept apart from the API route so they can be tested.

import { addDays, addMonths, daysInMonth } from './date.ts';

export interface DashboardTransaction {
    type: 'income' | 'expense';
    date: string;
    amount: number | string;
    categoryId?: string;
}

/** One bar pair in the cash flow chart. `key` is a day or a month. */
export interface CashflowPoint {
    key: string;
    income: number;
    expense: number;
}

export interface CategoryTotal {
    categoryId: string;
    amount: number;
}

const toCents = (amount: number | string) => Math.round((Number(amount) || 0) * 100);

function buildSeries(transactions: DashboardTransaction[], keys: string[]): CashflowPoint[] {
    const points = new Map(keys.map((key) => [key, { key, income: 0, expense: 0 }]));
    const keyLength = keys[0]?.length ?? 10;

    for (const tx of transactions) {
        const point = points.get(String(tx.date).slice(0, keyLength));
        if (point) point[tx.type === 'income' ? 'income' : 'expense'] += toCents(tx.amount);
    }

    return [...points.values()].map((p) => ({ ...p, income: p.income / 100, expense: p.expense / 100 }));
}

export function getTotals(transactions: DashboardTransaction[]) {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
        if (tx.type === 'income') income += toCents(tx.amount);
        else if (tx.type === 'expense') expense += toCents(tx.amount);
    }
    return { income: income / 100, expense: expense / 100, net: (income - expense) / 100 };
}

/** Percent change, or null when there is nothing to compare with. */
export function getChange(current: number, previous: number): number | null {
    return previous === 0 ? null : ((current - previous) / Math.abs(previous)) * 100;
}

/** Total per category for one type, biggest first. */
function getCategoryTotals(transactions: DashboardTransaction[], type: DashboardTransaction['type']): CategoryTotal[] {
    const totals = new Map<string, number>();
    for (const tx of transactions) {
        if (tx.type !== type) continue;
        const id = tx.categoryId || '';
        totals.set(id, (totals.get(id) ?? 0) + toCents(tx.amount));
    }
    return [...totals]
        .map(([categoryId, cents]) => ({ categoryId, amount: cents / 100 }))
        .sort((a, b) => b.amount - a.amount);
}

export function buildDashboard(transactions: DashboardTransaction[], month: string, today: string) {
    const inMonth = (target: string) => transactions.filter((tx) => String(tx.date).startsWith(target));
    const monthTransactions = inMonth(month);
    const current = getTotals(monthTransactions);
    const previous = getTotals(inMonth(addMonths(month, -1)));

    const year = month.slice(0, 4);

    return {
        stats: {
            income: { amount: current.income, change: getChange(current.income, previous.income) },
            expense: { amount: current.expense, change: getChange(current.expense, previous.expense) },
            netProfit: { amount: current.net, change: getChange(current.net, previous.net) },
            totalBalance: { amount: getTotals(transactions).net },
        },
        cashflow: {
            week: buildSeries(transactions, Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))),
            month: buildSeries(
                monthTransactions,
                Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
            ),
            year: buildSeries(transactions, Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)),
        },
        spendByCategory: getCategoryTotals(monthTransactions, 'expense'),
        incomeByCategory: getCategoryTotals(monthTransactions, 'income'),
    };
}

export type DashboardData = ReturnType<typeof buildDashboard>;
