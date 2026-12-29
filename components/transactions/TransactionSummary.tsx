// Totals for the transactions that match the current filters

'use client';

import { StatCard } from '@/components/dashboard/StatCard';
import { useLanguage } from '@/components/providers';
import type { Transaction } from '@/hooks/useTransactions';
import { summarizeTransactions } from '@/lib/transaction-filter';
import { formatCurrency } from '@/lib/utils';

export function TransactionSummary({ transactions }: { transactions: Transaction[] }) {
    const { t } = useLanguage();
    const { count, income, expense, net, average, largest } = summarizeTransactions(transactions);
    const type = transactions[0]?.type;
    const isOneType = transactions.every((tx) => tx.type === type);

    const countCard = <StatCard key="count" label={t('summary.count')} value={String(count)} icon="Receipt" />;
    // Income, expense and net say nothing useful when only one of them is listed
    const cards = isOneType ? [
        <StatCard
            key="total"
            label={t(type === 'income' ? 'summary.totalIncome' : 'summary.totalExpense')}
            value={formatCurrency(type === 'income' ? income : expense)}
            icon={type === 'income' ? 'ArrowDown' : 'ArrowUp'}
            tone={type}
        />,
        countCard,
        <StatCard key="average" label={t('summary.average')} value={formatCurrency(average)} icon="Wallet" tone="info" />,
        <StatCard key="largest" label={t('summary.largest')} value={formatCurrency(largest)} icon="TrendingUp" tone="info" />,
    ] : [
        <StatCard key="income" label={t('summary.totalIncome')} value={formatCurrency(income)} icon="ArrowDown" tone="income" />,
        <StatCard key="expense" label={t('summary.totalExpense')} value={formatCurrency(expense)} icon="ArrowUp" tone="expense" />,
        <StatCard key="net" label={t('dashboard.net')} value={formatCurrency(net)} icon="Wallet" tone="info" />,
        countCard,
    ];

    return (
        <section aria-label={t('summary.title')} className="grid grid-cols-2 xl:grid-cols-4 gap-3 px-2.5 sm:px-2 pt-4">
            {cards}
        </section>
    );
}
