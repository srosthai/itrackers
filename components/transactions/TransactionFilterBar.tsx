// =====================================================
// TRANSACTION FILTER BAR
//
// Search, period (with a range calendar), type and category
// =====================================================

'use client';

import { useState } from 'react';
import { Calendar, Icons, MenuOption, Popover } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import type { Category } from '@/hooks/useCategories';
import type { TransactionFilters } from '@/hooks/useTransactions';
import { formatDate, getPeriodRange, type Period } from '@/lib/date';

const PERIODS: Period[] = ['today', 'week', 'month', 'year'];

interface FilterBarProps {
    filters: TransactionFilters;
    onChange: (changes: Partial<TransactionFilters>) => void;
    /** Top-level categories with their subcategories */
    categories: Category[];
}

export function TransactionFilterBar({ filters, onChange, categories }: FilterBarProps) {
    const { t, locale } = useLanguage();

    const available = categories.filter((c) => !filters.type || c.type === filters.type);
    const parent = available.find((c) =>
        c.categoryId === filters.categoryId || c.subcategories?.some((s) => s.categoryId === filters.categoryId));
    const subcategory = parent?.subcategories?.find((s) => s.categoryId === filters.categoryId);
    const hasFilters = !!(filters.period || filters.type || filters.categoryId);

    const formatDay = (day: string) => formatDate(day, locale, { month: 'short', day: 'numeric' });
    const periodLabel = filters.period === 'custom' && filters.startDate && filters.endDate
        ? `${formatDay(filters.startDate)} – ${formatDay(filters.endDate)}`
        : t(filters.period ? `period.${filters.period}` : 'period.label');

    return (
        <div className="space-y-3 px-4 pb-4 border-b border-line">
            <div className="relative">
                <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-subtle" />
                <input
                    type="search"
                    value={filters.search ?? ''}
                    onChange={(e) => onChange({ search: e.target.value })}
                    placeholder={t('transactions.search')}
                    aria-label={t('transactions.search')}
                    className="w-full h-11 pl-10 pr-4 bg-surface text-ink rounded-xl border border-line-strong focus:border-brand focus:outline-none placeholder:text-subtle text-sm transition-colors"
                />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
                {hasFilters && (
                    <button
                        type="button"
                        onClick={() => onChange({ period: undefined, startDate: undefined, endDate: undefined, type: undefined, categoryId: undefined })}
                        className="flex items-center justify-center w-10 h-10 rounded-full border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20 transition-colors shrink-0"
                        aria-label={t('filter.clear')}
                    >
                        <Icons.X className="w-4 h-4" />
                    </button>
                )}

                <Popover label={periodLabel} isActive={!!filters.period} icon={<Icons.Calendar className="w-4 h-4" />} width={316}>
                    {(close) => <PeriodPanel filters={filters} onChange={onChange} close={close} />}
                </Popover>

                <Popover label={filters.type ? t(`transactions.${filters.type}`) : t('filter.type')} isActive={!!filters.type}>
                    {(close) => (
                        <div className="p-1">
                            {[undefined, 'income', 'expense'].map((type) => (
                                <MenuOption
                                    key={type ?? 'all'}
                                    label={type ? t(`transactions.${type}`) : t('filter.allTypes')}
                                    isSelected={filters.type === type}
                                    onClick={() => {
                                        onChange({ type, categoryId: undefined });
                                        close();
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </Popover>

                <Popover label={parent?.name ?? t('transactions.category')} isActive={!!parent}>
                    {(close) => (
                        <div className="p-1">
                            {[undefined, ...available].map((category) => (
                                <MenuOption
                                    key={category?.categoryId ?? 'all'}
                                    label={category?.name ?? t('filter.allCategories')}
                                    isSelected={parent?.categoryId === category?.categoryId}
                                    onClick={() => {
                                        onChange({ categoryId: category?.categoryId });
                                        close();
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </Popover>

                {parent && !!parent.subcategories?.length && (
                    <Popover label={subcategory?.name ?? t('transactions.subCategory')} isActive={!!subcategory}>
                        {(close) => (
                            <div className="p-1">
                                {[undefined, ...parent.subcategories!].map((sub) => (
                                    <MenuOption
                                        key={sub?.categoryId ?? 'all'}
                                        label={sub?.name ?? t('filter.allTypes')}
                                        isSelected={subcategory?.categoryId === sub?.categoryId}
                                        onClick={() => {
                                            onChange({ categoryId: sub?.categoryId ?? parent.categoryId });
                                            close();
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </Popover>
                )}
            </div>
        </div>
    );
}

function PeriodPanel({ filters, onChange, close }: Pick<FilterBarProps, 'filters' | 'onChange'> & { close: () => void }) {
    const { t, locale } = useLanguage();
    const [isCustom, setIsCustom] = useState(filters.period === 'custom');
    const [start, setStart] = useState(filters.period === 'custom' ? filters.startDate : undefined);
    const [end, setEnd] = useState(filters.period === 'custom' ? filters.endDate : undefined);

    if (!isCustom) {
        return (
            <div className="p-1">
                <MenuOption
                    label={t('period.all')}
                    isSelected={!filters.period}
                    onClick={() => {
                        onChange({ period: undefined, startDate: undefined, endDate: undefined });
                        close();
                    }}
                />
                {PERIODS.map((period) => (
                    <MenuOption
                        key={period}
                        label={t(`period.${period}`)}
                        isSelected={filters.period === period}
                        onClick={() => {
                            onChange({ period, ...getPeriodRange(period) });
                            close();
                        }}
                    />
                ))}
                <MenuOption label={t('period.custom')} isSelected={filters.period === 'custom'} hasMore onClick={() => setIsCustom(true)} />
            </div>
        );
    }

    const selectDay = (day: string) => {
        if (!start || end) {
            setStart(day);
            setEnd(undefined);
        } else if (day < start) {
            setStart(day);
            setEnd(start);
        } else {
            setEnd(day);
        }
    };

    const format = (day: string) => formatDate(day, locale, { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <div className="p-3">
            <div className="flex items-center gap-1 mb-2">
                <button type="button" onClick={() => setIsCustom(false)} className="p-2 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors" aria-label={t('period.label')}>
                    <Icons.ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium text-ink" aria-live="polite">
                    {!start ? t('period.pickStart') : !end ? t('period.pickEnd') : `${format(start)} – ${format(end)}`}
                </span>
            </div>
            <Calendar start={start} end={end} onSelect={selectDay} />
            <button
                type="button"
                disabled={!start || !end}
                onClick={() => {
                    onChange({ period: 'custom', startDate: start, endDate: end });
                    close();
                }}
                className="mt-3 w-full h-11 rounded-xl bg-brand text-on-brand font-semibold text-sm hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                {t('period.apply')}
            </button>
        </div>
    );
}
