'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCategories } from '@/hooks';
import { useTransaction } from '@/hooks/useTransaction';
import { AttachmentGrid } from '@/components/transactions/AttachmentGrid';
import { TransactionModal } from '@/components/transactions';
import { BottomNavigation } from '@/components/dashboard';
import { ConfirmModal, Icons, LoadError } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { formatDate, isISODate, toISODate } from '@/lib/date';
import { formatCurrency } from '@/lib/utils';

export default function TransactionDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const { t, locale } = useLanguage();
    const { transaction, status, retry, update, remove } = useTransaction(id);
    const { categories, expenseCategories, incomeCategories, isLoading: isLoadingCategories } = useCategories();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const handleDelete = async () => {
        setIsDeleting(true);
        setDeleteError('');
        if (await remove()) {
            router.replace('/transactions');
            return;
        }
        setIsDeleting(false);
        setDeleteError(t('common.deleteError'));
    };

    const formatTimestamp = (value: string) => {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return value;
        const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        return `${formatDate(toISODate(date), locale, { day: 'numeric', month: 'short', year: 'numeric' })}, ${time}`;
    };

    const category = categories.find((c) => c.categoryId === transaction?.categoryId);
    const parent = categories.find((c) => c.categoryId === category?.parentCategoryId);
    const categoryName = isLoadingCategories ? '…'
        : category ? [parent?.name, category.name].filter(Boolean).join(' › ')
            : t('common.uncategorized');

    const isIncome = transaction?.type === 'income';
    const files = transaction?.attachments ?? [];
    const rows = transaction ? [
        { label: t('transactions.category'), value: categoryName },
        {
            label: t('transactions.date'),
            value: isISODate(transaction.date)
                ? formatDate(transaction.date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                : transaction.date || '—',
        },
        { label: t('transactions.note'), value: transaction.note || '—' },
        ...(transaction.createdAt ? [{ label: t('transactions.addedOn'), value: formatTimestamp(transaction.createdAt) }] : []),
        ...(transaction.updatedAt && transaction.updatedAt !== transaction.createdAt
            ? [{ label: t('transactions.updatedOn'), value: formatTimestamp(transaction.updatedAt) }] : []),
    ] : [];

    return (
        <div className="min-h-dvh">
            <div className="sticky top-0 z-20 bg-page/95 backdrop-blur pt-[env(safe-area-inset-top)]">
                <div className="flex items-center gap-2 px-2 sm:px-4 h-16 max-w-3xl">
                    <Link href="/transactions" aria-label={t('transactions.back')} className="p-2.5 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors">
                        <Icons.ChevronLeft className="w-5 h-5" />
                    </Link>
                    <h1 className="text-lg sm:text-xl font-bold text-ink truncate">{t('transactions.detailsTitle')}</h1>
                </div>
            </div>

            <div className="max-w-3xl px-4 pb-28 lg:pb-8">
                {status === 'loading' && (
                    <div className="space-y-4 animate-pulse" aria-hidden="true">
                        <div className="h-44 rounded-2xl bg-surface" />
                        <div className="h-60 rounded-2xl bg-surface" />
                    </div>
                )}

                {status === 'error' && <LoadError onRetry={retry} />}

                {status === 'missing' && (
                    <div className="flex flex-col items-center py-16 text-center">
                        <Icons.Receipt className="w-12 h-12 text-subtle mb-4" />
                        <p className="font-medium text-ink">{t('transactions.notFound')}</p>
                        <p className="mt-1 mb-6 text-sm text-muted">{t('transactions.notFoundHint')}</p>
                        <Link href="/transactions" className="flex items-center px-6 h-11 rounded-xl bg-brand text-on-brand font-bold hover:bg-brand-hover transition-colors">
                            {t('transactions.back')}
                        </Link>
                    </div>
                )}

                {status === 'ready' && transaction && (
                    <div className="space-y-4">
                        <section className="p-6 rounded-2xl bg-card border border-line text-center animate-list-in">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${isIncome ? 'bg-brand/10 text-accent' : 'bg-danger/10 text-danger'}`}>
                                {isIncome ? <Icons.ArrowDown className="w-3.5 h-3.5" /> : <Icons.ArrowUp className="w-3.5 h-3.5" />}
                                {t(`transactions.${transaction.type}`)}
                            </span>
                            <p className={`mt-3 text-3xl sm:text-4xl font-bold tabular-nums break-words ${isIncome ? 'text-accent' : 'text-danger'}`}>
                                {isIncome ? '+' : '-'}{formatCurrency(Number(transaction.amount))}
                            </p>
                            <div className="mt-6 flex justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="flex-1 sm:flex-none sm:min-w-32 h-11 px-4 flex items-center justify-center gap-2 rounded-xl border border-line-strong text-sm font-semibold text-ink hover:bg-surface transition-colors"
                                >
                                    <Icons.Pencil className="w-4 h-4" />
                                    {t('common.edit')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsConfirming(true)}
                                    className="flex-1 sm:flex-none sm:min-w-32 h-11 px-4 flex items-center justify-center gap-2 rounded-xl border border-danger/30 text-sm font-semibold text-danger hover:bg-danger/10 transition-colors"
                                >
                                    <Icons.Trash className="w-4 h-4" />
                                    {t('common.delete')}
                                </button>
                            </div>
                        </section>

                        <section className="px-4 sm:px-5 rounded-2xl bg-card border border-line animate-list-in" style={{ '--i': 1 } as React.CSSProperties}>
                            <dl className="divide-y divide-line">
                                {rows.map((row) => (
                                    <div key={row.label} className="py-3.5 flex justify-between gap-6 text-sm">
                                        <dt className="shrink-0 text-muted">{row.label}</dt>
                                        <dd className="min-w-0 text-right font-medium text-ink whitespace-pre-wrap [overflow-wrap:anywhere]">{row.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>

                        <section className="p-4 sm:p-5 rounded-2xl bg-card border border-line animate-list-in" style={{ '--i': 2 } as React.CSSProperties}>
                            <h2 className="mb-3 font-semibold text-ink">
                                {t('files.label')} <span className="text-subtle font-normal">({files.length})</span>
                            </h2>
                            {files.length > 0
                                ? <AttachmentGrid files={files} />
                                : <p className="text-sm text-muted">{t('files.none')}</p>}
                        </section>
                    </div>
                )}
            </div>

            {isEditing && transaction && (
                <TransactionModal
                    categories={[...expenseCategories, ...incomeCategories]}
                    initialData={transaction}
                    onClose={() => setIsEditing(false)}
                    onSave={update}
                />
            )}

            <ConfirmModal
                isOpen={isConfirming}
                title={t('transactions.deleteTransaction')}
                description={t('transactions.deleteConfirm')}
                confirmText={t('common.delete')}
                loadingText={t('common.deleting')}
                error={deleteError}
                isLoading={isDeleting}
                onClose={() => {
                    setIsConfirming(false);
                    setDeleteError('');
                }}
                onConfirm={handleDelete}
            />

            <BottomNavigation />
        </div>
    );
}
