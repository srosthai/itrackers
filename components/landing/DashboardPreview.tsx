// Product showcase: the real dashboard components with example data

'use client';

import { CashflowChart } from '@/components/dashboard/CashflowChart';
import { CategoryDonut } from '@/components/dashboard/CategoryDonut';
import { StatCard } from '@/components/dashboard/StatCard';
import { formatCurrency } from '@/lib/utils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CASHFLOW = [
    [1850, 1240], [1850, 1105], [2100, 1390], [1850, 1180], [1950, 1460], [2300, 1275],
    [1850, 1520], [2050, 1330], [1850, 1090], [2400, 1410], [1950, 1225], [2650, 1685],
].map(([income, expense], i) => ({ key: MONTHS[i], income, expense }));
const SPENDING = [
    { name: 'Rent', amount: 620 },
    { name: 'Food & Drinks', amount: 415 },
    { name: 'Transport', amount: 240 },
    { name: 'Shopping', amount: 225 },
    { name: 'Utilities', amount: 185 },
];

const sum = (key: 'income' | 'expense') => CASHFLOW.reduce((total, p) => total + p[key], 0);
const latest = CASHFLOW[11];
const previous = CASHFLOW[10];
const change = (now: number, before: number) => ((now - before) / before) * 100;

export function DashboardPreview() {
    return (
        <figure className="rounded-2xl sm:rounded-3xl border border-line-strong bg-page shadow-2xl overflow-hidden text-left">
            <figcaption className="flex items-center gap-2 px-4 h-11 border-b border-line bg-surface">
                <span className="flex gap-1.5" aria-hidden="true">
                    {[0, 1, 2].map((i) => <span key={i} className="w-2.5 h-2.5 rounded-full bg-line-strong" />)}
                </span>
                <span className="flex-1 text-center text-xs text-subtle">I-Tracker dashboard, example data</span>
            </figcaption>
            <div className="p-3 sm:p-6 space-y-3 sm:space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <StatCard label="Balance" value={formatCurrency(sum('income') - sum('expense'))} icon="Wallet" hint="All time" />
                    <StatCard label="Income" value={formatCurrency(latest.income)} icon="ArrowDown" tone="income" change={change(latest.income, previous.income)} hint="vs last month" />
                    <StatCard label="Expense" value={formatCurrency(latest.expense)} icon="ArrowUp" tone="expense" goodWhen="down" change={change(latest.expense, previous.expense)} hint="vs last month" />
                    <StatCard label="Profit" value={formatCurrency(latest.income - latest.expense)} icon="TrendingUp" tone="info" change={change(latest.income - latest.expense, previous.income - previous.expense)} hint="vs last month" />
                </div>
                <div className="grid xl:grid-cols-3 gap-3 sm:gap-4">
                    <div className="xl:col-span-2 min-w-0 flex flex-col rounded-2xl bg-card border border-line p-4 sm:p-5">
                        <p className="font-semibold text-ink mb-4">Cash flow</p>
                        <CashflowChart
                            data={CASHFLOW}
                            formatLabel={(key) => key}
                            labels={{ income: 'Income', expense: 'Expense', net: 'Net', empty: '' }}
                        />
                    </div>
                    <div className="min-w-0 rounded-2xl bg-card border border-line p-4 sm:p-5">
                        <p className="font-semibold text-ink mb-4">Spending by category</p>
                        <CategoryDonut slices={SPENDING} totalLabel="Expense" otherLabel="Other" emptyLabel="" />
                    </div>
                </div>
            </div>
        </figure>
    );
}
