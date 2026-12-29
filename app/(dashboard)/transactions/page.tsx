'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTransactions, useCategories, Transaction } from '@/hooks';
import { TransactionFilterBar, TransactionItem, TransactionModal, TransactionsSkeleton, TransactionSummary } from '@/components/transactions';
import { Icons, ConfirmModal, LoadError } from '@/components/ui';
import { BottomNavigation, FloatingActionButton, Page } from '@/components/dashboard';
import { useLanguage } from '@/components/providers';
import { addDays, daysInMonth, formatDate, isISODate, toISODate } from '@/lib/date';
import { filterTransactions } from '@/lib/transaction-filter';

function TransactionsContent() {
    const { t, locale } = useLanguage();
    const searchParams = useSearchParams();
    const router = useRouter();
    const {
        transactions,
        isLoading,
        error,
        filters,
        setFilters,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        refresh
    } = useTransactions();

    const { categories, expenseCategories, incomeCategories, isLoading: isLoadingCategories } = useCategories();

    const shownTransactions = filterTransactions(transactions, filters, categories);
    const transactionsByDay = new Map<string, Transaction[]>();
    for (const tx of shownTransactions) {
        const day = tx.date.slice(0, 10);
        transactionsByDay.set(day, [...(transactionsByDay.get(day) ?? []), tx]);
    }

    // Combine expense and income categories with their subcategories for the filter
    const categoriesWithSubs = [...expenseCategories, ...incomeCategories];

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTx, setEditingTx] = useState<Transaction | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [defaultType, setDefaultType] = useState<'expense' | 'income'>('expense');

    // Links can open the add form, or show one month's income or spending (from the dashboard charts)
    useEffect(() => {
        const action = searchParams.get('action');
        const type = searchParams.get('type');

        if (action === 'add') {
            if (type === 'income' || type === 'expense') {
                setDefaultType(type);
            }
            setIsModalOpen(true);
            // Clear query params after opening modal
            router.replace('/transactions', { scroll: false });
        }

        const month = searchParams.get('month');
        if (isISODate(`${month}-01`)) {
            setFilters({
                period: 'custom',
                startDate: `${month}-01`,
                endDate: `${month}-${daysInMonth(month!)}`,
                type: type === 'income' ? 'income' : 'expense',
                categoryId: searchParams.get('category') || undefined,
                isExactCategory: searchParams.has('exact'),
            });
            router.replace('/transactions', { scroll: false });
        }
    }, [searchParams, router, setFilters]);

    // Helper Name Lookups
    const getCategoryName = (id?: string) => categories.find(c => c.categoryId === id)?.name || t('common.uncategorized');

    const today = toISODate(new Date());
    const getDayLabel = (day: string) => {
        if (day === today) return t('period.today');
        if (day === addDays(today, -1)) return t('period.yesterday');
        return formatDate(day, locale, { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const handleAdd = () => {
        setDefaultType('expense');
        setIsModalOpen(true);
    };

    const handleEdit = (tx: Transaction) => {
        setEditingTx(tx);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        setDeleteId(id);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingTx(null);
    };

    return (
        <div className="min-h-dvh">
            <Page
                title={t('transactions.title')}
                actions={
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="hidden lg:flex items-center gap-2 h-11 px-5 rounded-xl bg-brand text-on-brand text-sm font-bold hover:bg-brand-hover transition-colors"
                    >
                        <Icons.Plus className="w-4 h-4" />
                        {t('transactions.addTransaction')}
                    </button>
                }
                toolbar={
                    <TransactionFilterBar
                        filters={filters}
                        onChange={(changes) => setFilters((prev) => ({ ...prev, ...changes }))}
                        categories={categoriesWithSubs}
                    />
                }
            >
                {isLoading || (filters.categoryId && isLoadingCategories) ? (
                    <TransactionsSkeleton />
                ) : error ? (
                    <LoadError onRetry={refresh} />
                ) : shownTransactions.length > 0 ? (
                    <div className="space-y-4 lg:space-y-6">
                        <TransactionSummary transactions={shownTransactions} />
                        <div className="rounded-2xl bg-card border border-line overflow-hidden">
                            {[...transactionsByDay].map(([day, txs], groupIndex) => (
                                <div key={day} className="animate-list-in" style={{ '--i': groupIndex } as React.CSSProperties}>
                                    <h2 className="px-4 sm:px-5 py-2 bg-surface text-xs font-semibold text-muted">
                                        {getDayLabel(day)}
                                    </h2>
                                    <div className="divide-y divide-line">
                                        {txs.map(tx => (
                                            <TransactionItem
                                                key={tx.transactionId}
                                                href={`/transactions/${tx.transactionId}`}
                                                note={tx.note || ''}
                                                categoryName={getCategoryName(tx.categoryId)}
                                                amount={tx.amount}
                                                type={tx.type}
                                                date={tx.date}
                                                fileCount={tx.attachments?.length}
                                                onEdit={() => handleEdit(tx)}
                                                onDelete={() => handleDelete(tx.transactionId)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 sm:py-20 text-center px-4">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-surface flex items-center justify-center mb-3 sm:mb-4">
                            <Icons.Receipt className="w-7 h-7 sm:w-8 sm:h-8 text-subtle" />
                        </div>
                        <p className="text-ink font-medium mb-1 text-sm sm:text-base">{t('transactions.noTransactions')}</p>
                        <p className="text-xs sm:text-sm text-subtle mb-3 sm:mb-4">{t('transactions.tryAdjusting')}</p>
                        <button
                            onClick={handleAdd}
                            className="px-5 sm:px-6 py-2 bg-brand text-on-brand font-bold rounded-xl text-sm sm:text-base active:bg-brand-hover transition-colors touch-manipulation"
                        >
                            {t('transactions.addTransaction')}
                        </button>
                    </div>
                )}
            </Page>

            {isModalOpen && <TransactionModal
                key={editingTx?.transactionId ?? 'new'}
                categories={categoriesWithSubs}
                initialData={editingTx || undefined}
                defaultType={defaultType}
                onClose={handleCloseModal}
                onSave={async (data) => {
                    if (editingTx) {
                        return await updateTransaction(editingTx.transactionId, data);
                    } else {
                        return await addTransaction(data);
                    }
                }}
            />}

            <ConfirmModal
                isOpen={!!deleteId}
                title={t('transactions.deleteTransaction')}
                description={t('transactions.deleteConfirm')}
                confirmText={t('common.delete')}
                loadingText={t('common.deleting')}
                error={deleteError}
                isLoading={isDeleting}
                onClose={() => {
                    setDeleteId(null);
                    setDeleteError('');
                }}
                onConfirm={async () => {
                    if (deleteId) {
                        setIsDeleting(true);
                        setDeleteError('');
                        const success = await deleteTransaction(deleteId);
                        setIsDeleting(false);
                        if (success) setDeleteId(null);
                        else setDeleteError(t('common.deleteError'));
                    }
                }}
            />

            <div className="lg:hidden">
                <FloatingActionButton />
                <BottomNavigation />
            </div>
        </div>
    );
}

export default function TransactionsPage() {
    const { t } = useLanguage();
    return (
        <Suspense fallback={<Page title={t('transactions.title')}><TransactionsSkeleton /></Page>}>
            <TransactionsContent />
        </Suspense>
    );
}
