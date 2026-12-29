// =====================================================
// TRANSACTION FILTER BAR
//
// Search, period (with a range calendar), type and category
// =====================================================

'use client';

import { useState } from 'react';
import { Icons, MenuOption, Popover, RangeCalendar, SearchMenu } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import type { Category } from '@/hooks/useCategories';
import type { TransactionFilters } from '@/hooks/useTransactions';
import { UNCATEGORIZED } from '@/lib/transaction-filter';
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
    const isUncategorized = filters.categoryId === UNCATEGORIZED;
    const isExact = !!filters.isExactCategory && filters.categoryId === parent?.categoryId;
    const hasFilters = !!(filters.period || filters.type || filters.categoryId);

    const selectCategory = (close: () => void, categoryId?: string, isExactCategory?: boolean) => {
        onChange({ categoryId, isExactCategory });
        close();
    };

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
                        onClick={() => onChange({ period: undefined, startDate: undefined, endDate: undefined, type: undefined, categoryId: undefined, isExactCategory: undefined })}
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
                                        onChange({ type, categoryId: undefined, isExactCategory: undefined });
                                        close();
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </Popover>

                <Popover label={parent?.name ?? t(isUncategorized ? 'common.uncategorized' : 'transactions.category')} isActive={!!parent || isUncategorized} width={260}>
                    {(close) => (
                        <SearchMenu
                            options={[
                                { key: 'all', label: t('filter.allCategories'), isSelected: !filters.categoryId, onSelect: () => selectCategory(close) },
                                ...available.flatMap((c) => [
                                    { key: c.categoryId, label: c.name, isSelected: parent === c, onSelect: () => selectCategory(close, c.categoryId) },
                                    ...(c.subcategories ?? []).map((s) => ({
                                        key: s.categoryId,
                                        label: `${c.name} › ${s.name}`,
                                        isSelected: subcategory === s,
                                        onSelect: () => selectCategory(close, s.categoryId),
                                        isSearchOnly: true,
                                    })),
                                ]),
                                { key: UNCATEGORIZED, label: t('common.uncategorized'), isSelected: isUncategorized, onSelect: () => selectCategory(close, UNCATEGORIZED) },
                            ]}
                        />
                    )}
                </Popover>

                {parent && !!parent.subcategories?.length && (
                    <Popover label={subcategory?.name ?? t(isExact ? 'filter.noSubCategory' : 'transactions.subCategory')} isActive={!!subcategory || isExact} width={260}>
                        {(close) => (
                            <SearchMenu
                                options={[
                                    { key: 'all', label: t('filter.allTypes'), isSelected: !subcategory && !isExact, onSelect: () => selectCategory(close, parent.categoryId) },
                                    ...parent.subcategories!.map((s) => ({
                                        key: s.categoryId,
                                        label: s.name,
                                        isSelected: subcategory === s,
                                        onSelect: () => selectCategory(close, s.categoryId),
                                    })),
                                    { key: 'exact', label: t('filter.noSubCategory'), isSelected: isExact, onSelect: () => selectCategory(close, parent.categoryId, true) },
                                ]}
                            />
                        )}
                    </Popover>
                )}
            </div>
        </div>
    );
}

function PeriodPanel({ filters, onChange, close }: Pick<FilterBarProps, 'filters' | 'onChange'> & { close: () => void }) {
    const { t } = useLanguage();
    const [isCustom, setIsCustom] = useState(filters.period === 'custom');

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

    const isCurrent = filters.period === 'custom';
    return (
        <RangeCalendar
            start={isCurrent ? filters.startDate : undefined}
            end={isCurrent ? filters.endDate : undefined}
            onBack={() => setIsCustom(false)}
            onApply={(startDate, endDate) => {
                onChange({ period: 'custom', startDate, endDate });
                close();
            }}
        />
    );
}
