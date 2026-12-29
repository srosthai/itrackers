'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useCategories } from '@/hooks';
import { useReport } from '@/hooks/useReport';
import { BottomNavigation, Page } from '@/components/dashboard';
import { ReportPeriod, type ReportMode } from '@/components/report/ReportPeriod';
import { ReportView } from '@/components/report/ReportView';
import { Icons, LoadError } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { formatDate, toISODate } from '@/lib/date';
import { buildReport, getMonthRange, getPreviousRange, toCsv, type DateRange } from '@/lib/report';

export default function ReportPage() {
    const { t, locale } = useLanguage();
    const { data: session } = useSession();
    const { transactions, hasError, retry } = useReport();
    const { categories, isLoading: isLoadingCategories, error: categoriesError, refresh: refreshCategories } = useCategories();
    const [{ mode, range }, setPeriod] = useState<{ mode: ReportMode; range: DateRange }>(() => ({
        mode: 'month',
        range: getMonthRange(toISODate(new Date()).slice(0, 7)),
    }));

    // Without category names, everything would be exported as uncategorized
    const isMissingCategories = !!categoriesError && categories.length === 0;
    const uncategorized = t('common.uncategorized');
    const report = useMemo(
        () => (transactions && !isLoadingCategories && !isMissingCategories ? buildReport(transactions, categories, range, uncategorized) : null),
        [transactions, categories, isLoadingCategories, isMissingCategories, range, uncategorized],
    );

    const formatRange = ({ start, end }: DateRange) => {
        if (mode === 'month') return formatDate(start, locale, { month: 'long', year: 'numeric' });
        if (mode === 'year') return start.slice(0, 4);
        const format = (day: string) => formatDate(day, locale, { day: 'numeric', month: 'short', year: 'numeric' });
        return start === end ? format(start) : `${format(start)} – ${format(end)}`;
    };
    const label = formatRange(range);

    const fileDates = mode === 'month' ? range.start.slice(0, 7) : mode === 'year' ? range.start.slice(0, 4) : `${range.start}-to-${range.end}`;
    const fileName = `itracker-report-${fileDates}`;

    // Browsers suggest the page title as the name of the saved PDF
    useEffect(() => {
        let title = '';
        const setName = () => {
            title = document.title;
            document.title = fileName;
        };
        const restoreName = () => {
            if (title) document.title = title;
        };
        window.addEventListener('beforeprint', setName);
        window.addEventListener('afterprint', restoreName);
        return () => {
            window.removeEventListener('beforeprint', setName);
            window.removeEventListener('afterprint', restoreName);
        };
    }, [fileName]);

    const downloadCsv = () => {
        if (!report) return;
        const csv = toCsv(report.rows, {
            date: t('transactions.date'),
            note: t('transactions.note'),
            category: t('transactions.category'),
            income: t('dashboard.income'),
            expense: t('dashboard.expense'),
        });
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName}.csv`;
        link.click();
        // Some phones start the download a moment after the click
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
    };

    const hasRows = !!report?.rows.length;
    const exportButton = 'flex-1 sm:flex-none h-11 px-5 flex items-center justify-center gap-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

    return (
        <div className="min-h-dvh print:min-h-0">
            <Page
                title={t('report.title')}
                actions={
                    <div className="flex w-full sm:w-auto gap-2">
                        <button type="button" onClick={downloadCsv} disabled={!hasRows} className={`${exportButton} border border-line-strong text-ink hover:bg-surface`}>
                            <Icons.Download className="w-4 h-4" />
                            {t('report.csv')}
                        </button>
                        <button type="button" onClick={() => window.print()} disabled={!hasRows} className={`${exportButton} bg-brand text-on-brand hover:bg-brand-hover`}>
                            <Icons.Document className="w-4 h-4" />
                            {t('report.pdf')}
                        </button>
                    </div>
                }
                toolbar={
                    <>
                        <p className="text-xs text-subtle sm:text-right">{t('report.exportHint')}</p>
                        <ReportPeriod mode={mode} range={range} label={label} onChange={(nextMode, nextRange) => setPeriod({ mode: nextMode, range: nextRange })} />
                    </>
                }
            >
                <header className="hidden print:flex items-end justify-between gap-6 mb-5 pb-4 border-b border-line-strong">
                    <div>
                        <Image src="/i-tracker.png" alt="I-Tracker" width={976} height={263} sizes="160px" className="h-9 w-auto mb-3" loading="eager" />
                        <p className="text-xl font-bold text-ink">{t('report.title')}: {label}</p>
                    </div>
                    <div className="text-right text-xs text-muted">
                        <p className="font-medium text-ink">{session?.user?.name}</p>
                        <p>{t('report.createdOn')} {formatDate(toISODate(new Date()), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                </header>

                {(hasError && !transactions) || (isMissingCategories && !isLoadingCategories) ? (
                    <LoadError
                        onRetry={() => {
                            if (hasError) retry();
                            if (isMissingCategories) refreshCategories();
                        }}
                    />
                ) : !report ? (
                    <div className="space-y-4 animate-pulse" aria-hidden="true">
                        <div className="grid sm:grid-cols-3 gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-2xl bg-surface" />)}</div>
                        <div className="h-80 rounded-2xl bg-surface" />
                    </div>
                ) : hasRows ? (
                    <ReportView report={report} previousLabel={formatRange(getPreviousRange(range))} />
                ) : (
                    <div className="flex flex-col items-center py-16 text-center">
                        <Icons.Document className="w-12 h-12 text-subtle mb-4" />
                        <p className="font-medium text-ink">{t('report.empty')}</p>
                        <p className="mt-1 text-sm text-muted">{t('report.emptyHint')}</p>
                    </div>
                )}
            </Page>

            <BottomNavigation />
        </div>
    );
}
