// The report itself. The same markup is shown on screen and printed to PDF.

'use client';

import { CashflowChart } from '@/components/dashboard/CashflowChart';
import { StatCard } from '@/components/dashboard/StatCard';
import { useLanguage } from '@/components/providers';
import { formatDate } from '@/lib/date';
import type { CategoryTotal, Report } from '@/lib/report';
import { formatCurrency } from '@/lib/utils';

const section = 'rounded-2xl bg-card border border-line p-4 sm:p-5';

export function ReportView({ report, previousLabel }: { report: Report; previousLabel: string }) {
    const { t, locale } = useLanguage();

    const compare = ({ previous }: Report['income']) => (previous === 0
        ? `${t('report.noPrevious')} (${previousLabel})`
        : `${t('report.versus')} ${formatCurrency(previous)} (${previousLabel})`);

    // Keys are days ("2026-12-25") or months ("2026-12")
    const formatKey = (key: string, long = false) => {
        if (key.length === 7) return formatDate(`${key}-01`, locale, long ? { month: 'long', year: 'numeric' } : { month: 'short' });
        return long ? formatDate(key, locale, { weekday: 'short', day: 'numeric', month: 'short' }) : String(Number(key.slice(8)));
    };

    return (
        <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 break-inside-avoid">
                <StatCard label={t('summary.totalIncome')} value={formatCurrency(report.income.amount)} icon="ArrowDown" tone="income" change={report.income.change} hint={compare(report.income)} />
                <StatCard label={t('summary.totalExpense')} value={formatCurrency(report.expense.amount)} icon="ArrowUp" tone="expense" change={report.expense.change} goodWhen="down" hint={compare(report.expense)} />
                <StatCard label={t('report.left')} value={formatCurrency(report.net.amount)} icon="Wallet" tone="info" change={report.net.change} hint={compare(report.net)} />
            </div>

            <section className={`${section} break-inside-avoid`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h2 className="font-semibold text-ink">{t('dashboard.cashflow')}</h2>
                    <div className="flex gap-4 text-xs text-muted">
                        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-brand" />{t('dashboard.income')}</span>
                        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-danger" />{t('dashboard.expense')}</span>
                    </div>
                </div>
                <div className="flex h-65">
                    <CashflowChart
                        key={`${report.chart[0]?.key}-${report.chart.length}`}
                        data={report.chart}
                        formatLabel={formatKey}
                        labels={{ income: t('dashboard.income'), expense: t('dashboard.expense'), net: t('dashboard.net'), empty: t('chart.noData') }}
                    />
                </div>
            </section>

            <div className="grid sm:grid-cols-2 gap-4 items-start">
                <CategoryTotals title={t('report.moneyOut')} totals={report.spending} barClass="bg-danger" emptyLabel={t('report.noExpense')} />
                <CategoryTotals title={t('report.moneyIn')} totals={report.earnings} barClass="bg-brand" emptyLabel={t('report.noIncome')} />
            </div>

            <section className={section}>
                <h2 className="font-semibold text-ink mb-2">
                    {t('report.allTransactions')} <span className="text-subtle font-normal">({report.rows.length})</span>
                </h2>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-xs text-subtle border-b border-line-strong">
                            <th scope="col" className="py-2 pr-3 text-left font-medium">{t('transactions.date')}</th>
                            <th scope="col" className="py-2 pr-3 text-left font-medium">{t('report.details')}</th>
                            <th scope="col" className="py-2 text-right font-medium">{t('transactions.amount')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {report.rows.map((row) => (
                            <tr key={row.id} className="break-inside-avoid align-top">
                                <td className="py-2.5 pr-3 text-muted whitespace-nowrap">{formatDate(row.date, locale, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                <td className="py-2.5 pr-3 [overflow-wrap:anywhere]">
                                    <span className="block text-ink">{row.note || row.category}</span>
                                    {row.note && row.note !== row.category && <span className="block text-xs text-subtle">{row.category}</span>}
                                </td>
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

function CategoryTotals({ title, totals, barClass, emptyLabel }: { title: string; totals: CategoryTotal[]; barClass: string; emptyLabel: string }) {
    return (
        <section className={section}>
            <h2 className="font-semibold text-ink mb-3">{title}</h2>
            {totals.length === 0 ? <p className="text-sm text-muted">{emptyLabel}</p> : (
                <ul className="space-y-3">
                    {totals.map((total) => (
                        <li key={total.name} className="break-inside-avoid">
                            <div className="flex items-baseline gap-2 text-sm">
                                <span className="flex-1 min-w-0 text-soft [overflow-wrap:anywhere]">{total.name}</span>
                                <span className="text-xs text-subtle tabular-nums">{Math.round(total.share * 100)}%</span>
                                <span className="font-medium text-ink tabular-nums">{formatCurrency(total.amount)}</span>
                            </div>
                            <div className="mt-1.5 h-1.5 rounded-full bg-surface overflow-hidden" aria-hidden="true">
                                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${total.share * 100}%` }} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
