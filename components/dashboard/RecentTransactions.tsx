// Latest transactions on the dashboard

'use client';

import Link from 'next/link';
import { FORWARD, Icons } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import type { RecentTransaction } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/date';
import { formatCurrency } from '@/lib/utils';

export function RecentTransactions({ transactions }: { transactions: RecentTransaction[] }) {
    const { t, locale } = useLanguage();

    return (
        <section className="rounded-2xl bg-card border border-line p-4 sm:p-5 animate-list-in" style={{ '--i': 6 } as React.CSSProperties}>
            <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-ink">{t('dashboard.recentTransactions')}</h2>
                {transactions.length > 0 && (
                    <Link href="/transactions" className="text-sm font-medium text-accent hover:underline">{t('dashboard.seeAll')}</Link>
                )}
            </div>

            {transactions.length === 0 ? (
                <div className="py-8 text-center">
                    <Icons.Receipt className="w-12 h-12 mx-auto text-subtle mb-3" />
                    <p className="text-sm text-muted">{t('dashboard.noTransactions')}</p>
                    <p className="text-xs text-subtle mt-1">{t('dashboard.addFirst')}</p>
                </div>
            ) : (
                <ul className="divide-y divide-line">
                    {transactions.map((tx) => {
                        const isIncome = tx.type === 'income';
                        const Icon = isIncome ? Icons.ArrowDown : Icons.ArrowUp;
                        const category = tx.categoryName || t('common.uncategorized');
                        return (
                            <li key={tx.transactionId}>
                                <Link href={`/transactions/${tx.transactionId}`} transitionTypes={FORWARD} className="flex items-center gap-3 py-3 -mx-2 px-2 rounded-xl hover:bg-surface active:bg-surface transition-colors">
                                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isIncome ? 'bg-brand/15 text-accent' : 'bg-danger/10 text-danger'}`}>
                                    <Icon className="w-4 h-4" />
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-medium text-ink truncate">{tx.note || category}</span>
                                    <span className="block text-xs text-subtle truncate">
                                        {category} · {formatDate(tx.date, locale, { month: 'short', day: 'numeric' })}
                                    </span>
                                </span>
                                <span className={`text-sm font-semibold tabular-nums ${isIncome ? 'text-accent' : 'text-danger'}`}>
                                    {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
