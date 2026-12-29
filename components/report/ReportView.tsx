// The report itself: totals, then every transaction. The same markup is shown on screen and printed to PDF.

'use client';

import { StatCard } from '@/components/dashboard/StatCard';
import { useLanguage } from '@/components/providers';
import { formatDate } from '@/lib/date';
import type { Report } from '@/lib/report';
import { formatCurrency } from '@/lib/utils';

export function ReportView({ report, previousLabel }: { report: Report; previousLabel: string }) {
    const { t, locale } = useLanguage();

    const compare = ({ previous }: Report['income']) => (previous === 0
        ? undefined
        : `${t('report.versus')} ${formatCurrency(previous)} (${previousLabel})`);

    return (
        <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 break-inside-avoid">
                <StatCard label={t('summary.totalIncome')} value={formatCurrency(report.income.amount)} icon="ArrowDown" tone="income" change={report.income.change} hint={compare(report.income)} />
                <StatCard label={t('summary.totalExpense')} value={formatCurrency(report.expense.amount)} icon="ArrowUp" tone="expense" change={report.expense.change} goodWhen="down" hint={compare(report.expense)} />
                <StatCard label={t('report.left')} value={formatCurrency(report.net.amount)} icon="Wallet" tone="info" change={report.net.change} hint={compare(report.net)} />
            </div>

            <section className="rounded-2xl bg-card border border-line p-4 sm:p-5 print:border-0 print:p-0">
                <h2 className="font-semibold text-ink mb-2">
                    {t('report.allTransactions')} <span className="text-subtle font-normal">({report.rows.length})</span>
                </h2>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-xs text-subtle border-b border-line-strong">
                            <th scope="col" className="py-2 pr-3 text-left font-medium">{t('transactions.date')}</th>
                            <th scope="col" className="py-2 pr-3 text-left font-medium">{t('report.details')}</th>
                            <th scope="col" className="hidden sm:table-cell py-2 pr-3 text-left font-medium">{t('transactions.category')}</th>
                            <th scope="col" className="py-2 text-right font-medium">{t('transactions.amount')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {report.rows.map((row) => (
                            <tr key={row.id} className="break-inside-avoid align-top">
                                <td className="py-2.5 pr-3 text-muted whitespace-nowrap">{formatDate(row.date, locale, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                <td className="py-2.5 pr-3 [overflow-wrap:anywhere]">
                                    <span className="block text-ink">{row.note || row.category}</span>
                                    {row.note && row.note !== row.category && <span className="block sm:hidden text-xs text-subtle">{row.category}</span>}
                                </td>
                                <td className="hidden sm:table-cell py-2.5 pr-3 text-muted [overflow-wrap:anywhere]">{row.category}</td>
                                <td className={`py-2.5 text-right font-medium tabular-nums whitespace-nowrap ${row.type === 'income' ? 'text-accent' : 'text-danger'}`}>
                                    {row.type === 'income' ? '+' : '-'}{formatCurrency(row.amount)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
}
