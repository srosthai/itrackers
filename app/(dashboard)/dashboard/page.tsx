'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useDashboard } from '@/hooks';
import {
    BottomNavigation,
    CashflowChart,
    CategoryDonut,
    FloatingActionButton,
    MobileHeader,
    Page,
    RecentTransactions,
    StatCard,
} from '@/components/dashboard';
import { Icons, LoadError } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { addMonths, formatDate, toISODate } from '@/lib/date';
import { UNCATEGORIZED } from '@/lib/transaction-filter';
import { formatCurrency } from '@/lib/utils';

type ChartPeriod = 'week' | 'month' | 'year';

export default function DashboardPage() {
    const { t, locale } = useLanguage();
    const { data, month, hasError, changeMonth, retry } = useDashboard();
    const [showBalance, setShowBalance] = useState(true);
    const [period, setPeriod] = useState<ChartPeriod>('month');

    const currentMonth = toISODate(new Date()).slice(0, 7);
    const monthName = formatDate(`${month}-01`, locale, { month: 'long', year: 'numeric' });

    // Keys are days ("2026-12-25"), or months ("2026-12") in the year view
    const formatLabel = (key: string, long = false) => {
        if (key.length === 7) {
            return formatDate(`${key}-01`, locale, long ? { month: 'long', year: 'numeric' } : { month: 'short' });
        }
        if (long) return formatDate(key, locale, { weekday: 'short', day: 'numeric', month: 'short' });
        return period === 'week' ? formatDate(key, locale, { weekday: 'short' }) : String(Number(key.slice(8)));
    };

    const periods: { value: ChartPeriod; label: string }[] = [
        { value: 'week', label: t('dashboard.last7days') },
        { value: 'month', label: formatDate(`${month}-01`, locale, { month: 'short' }) },
        { value: 'year', label: month.slice(0, 4) },
    ];

    const donuts = data ? [
        { type: 'income', title: t('dashboard.incomeByCategory'), totals: data.incomeByCategory, totalLabel: t('dashboard.income'), emptyLabel: t('dashboard.noIncome') },
        { type: 'expense', title: t('dashboard.spendByCategory'), totals: data.spendByCategory, totalLabel: t('dashboard.expense'), emptyLabel: t('dashboard.noSpending') },
    ] : [];

    const stats = data?.stats;
    const comparison = (change: number | null) => (change === null ? t('dashboard.noComparison') : t('dashboard.vsLastMonth'));
    const BalanceIcon = showBalance ? Icons.Eye : Icons.EyeOff;
    const monthButton = 'w-10 h-10 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors disabled:opacity-30 disabled:pointer-events-none';

    return (
        <div className="min-h-dvh">
            <Page
                title={t('dashboard.title')}
                mobileHeader={<MobileHeader />}
                actions={
                    <div className="flex items-center gap-3">
                        <div className="flex items-center rounded-xl border border-line bg-card">
                            <button type="button" className={monthButton} onClick={() => changeMonth(addMonths(month, -1))} aria-label={t('calendar.previousMonth')}>
                                <Icons.ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="min-w-28 sm:min-w-32 text-center text-sm font-medium text-ink" aria-live="polite">{monthName}</span>
                            <button type="button" className={monthButton} onClick={() => changeMonth(addMonths(month, 1))} disabled={month >= currentMonth} aria-label={t('calendar.nextMonth')}>
                                <Icons.ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        <Link href="/transactions?action=add&type=expense" className="hidden lg:flex items-center gap-2 h-10 px-4 rounded-xl bg-brand text-on-brand text-sm font-bold hover:bg-brand-hover transition-colors">
                            <Icons.Plus className="w-4 h-4" />
                            {t('transactions.addTransaction')}
                        </Link>
                    </div>
                }
            >
                {hasError && !data ? <LoadError onRetry={retry} /> : !data || !stats ? <DashboardSkeleton /> : (
                    <div className="space-y-4 lg:space-y-6">
                        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
                            {[
                                <StatCard
                                    key="balance"
                                    label={t('dashboard.totalBalance')}
                                    value={showBalance ? formatCurrency(stats.totalBalance.amount) : '••••••'}
                                    icon="Wallet"
                                    hint={t('dashboard.allTime')}
                                    action={
                                        <button
                                            type="button"
                                            onClick={() => setShowBalance(!showBalance)}
                                            className="p-1.5 rounded-lg text-subtle hover:text-ink transition-colors"
                                            aria-label={showBalance ? t('dashboard.hideBalance') : t('dashboard.showBalance')}
                                        >
                                            <BalanceIcon className="w-4 h-4" />
                                        </button>
                                    }
                                />,
                                <StatCard key="income" label={t('dashboard.income')} value={formatCurrency(stats.income.amount)} icon="ArrowDown" tone="income" change={stats.income.change} hint={comparison(stats.income.change)} />,
                                <StatCard key="expense" label={t('dashboard.expense')} value={formatCurrency(stats.expense.amount)} icon="ArrowUp" tone="expense" change={stats.expense.change} goodWhen="down" hint={comparison(stats.expense.change)} />,
                                <StatCard key="profit" label={t('dashboard.profit')} value={formatCurrency(stats.netProfit.amount)} icon="TrendingUp" tone="info" change={stats.netProfit.change} hint={comparison(stats.netProfit.change)} />,
                            ].map((card, i) => (
                                <div key={card.key} className="animate-list-in min-w-0" style={{ '--i': i } as React.CSSProperties}>{card}</div>
                            ))}
                        </div>

                        <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
                            {donuts.map((donut, i) => (
                                <section key={donut.type} className="min-w-0 rounded-2xl bg-card border border-line p-4 sm:p-5 animate-list-in" style={{ '--i': 4 + i } as React.CSSProperties}>
                                    <h2 className="font-semibold text-ink mb-4">{donut.title}</h2>
                                    <CategoryDonut
                                        slices={donut.totals.map((c) => ({
                                            name: c.name || t('common.uncategorized'),
                                            amount: c.amount,
                                            href: `/transactions?month=${month}&type=${donut.type}&category=${encodeURIComponent(c.categoryId || UNCATEGORIZED)}&exact=1`,
                                        }))}
                                        totalLabel={donut.totalLabel}
                                        otherLabel={t('dashboard.other')}
                                        otherHref={`/transactions?month=${month}&type=${donut.type}`}
                                        emptyLabel={donut.emptyLabel}
                                    />
                                </section>
                            ))}
                        </div>

                        <section className="min-w-0 flex flex-col rounded-2xl bg-card border border-line p-4 sm:p-5 animate-list-in" style={{ '--i': 6 } as React.CSSProperties}>
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <h2 className="font-semibold text-ink">{t('dashboard.cashflow')}</h2>
                                <div role="group" aria-label={t('period.label')} className="flex gap-1 p-1 rounded-lg bg-surface border border-line">
                                    {periods.map((p) => (
                                        <button
                                            key={p.value}
                                            type="button"
                                            aria-pressed={period === p.value}
                                            onClick={() => setPeriod(p.value)}
                                            className={`px-3 h-8 text-xs font-medium rounded-md transition-colors ${period === p.value ? 'bg-brand text-on-brand' : 'text-muted hover:text-ink'}`}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex gap-4 mb-3 text-xs text-muted">
                                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-brand" />{t('dashboard.income')}</span>
                                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-danger" />{t('dashboard.expense')}</span>
                            </div>
                            <CashflowChart
                                key={`${period}-${month}`}
                                data={data.cashflow[period]}
                                formatLabel={formatLabel}
                                labels={{ income: t('dashboard.income'), expense: t('dashboard.expense'), net: t('dashboard.net'), empty: t('chart.noData') }}
                            />
                        </section>

                        <RecentTransactions transactions={data.recentTransactions} />
                    </div>
                )}
            </Page>

            <FloatingActionButton />
            <BottomNavigation />
        </div>
    );
}

function DashboardSkeleton() {
    return (
        <div className="space-y-4 lg:space-y-6 animate-pulse" aria-hidden="true">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
                {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 sm:h-36 rounded-2xl bg-surface" />)}
            </div>
            <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
                <div className="h-72 rounded-2xl bg-surface" />
                <div className="h-72 rounded-2xl bg-surface" />
            </div>
            <div className="h-96 rounded-2xl bg-surface" />
            <div className="h-72 rounded-2xl bg-surface" />
        </div>
    );
}
