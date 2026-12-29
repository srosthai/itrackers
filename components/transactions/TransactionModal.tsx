// =====================================================
// TRANSACTION MODAL
//
// Add/Edit transaction form with file attachments
// =====================================================

'use client';

import { useState } from 'react';
import { DatePicker, FilePicker, Select, Sheet, SheetActions } from '@/components/ui';
import type { Transaction } from '@/hooks/useTransactions';
import type { Category } from '@/hooks/useCategories';
import { useLanguage } from '@/components/providers';
import { toISODate } from '@/lib/date';
import { uploadFile } from '@/lib/upload-client';

type TransactionType = 'expense' | 'income';

const MAX_AMOUNT = 99999999.99;

interface TransactionModalProps {
    onClose: () => void;
    onSave: (data: Partial<Transaction>) => Promise<boolean>;
    initialData?: Transaction;
    defaultType?: TransactionType;
    /** Top-level categories with their subcategories */
    categories: Category[];
}

/** Mount it to open and unmount it to close, so each opening starts fresh. */
export function TransactionModal({ onClose, onSave, initialData, defaultType = 'expense', categories }: TransactionModalProps) {
    const { t } = useLanguage();
    const [type, setType] = useState<TransactionType>(initialData?.type ?? defaultType);
    const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '');
    const [date, setDate] = useState(initialData?.date.slice(0, 10) ?? toISODate(new Date()));
    const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? '');
    const [note, setNote] = useState(initialData?.note ?? '');
    const [saved, setSaved] = useState(initialData?.attachments ?? []);
    const [pending, setPending] = useState<File[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const parents = categories.filter((c) => c.type === type);
    const parent = parents.find((c) => c.categoryId === categoryId || c.subcategories?.some((s) => s.categoryId === categoryId));
    const subcategories = parent?.subcategories ?? [];
    const toOption = (c: Category) => ({ value: c.categoryId, label: c.name, color: c.color });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const value = Number(amount);
        if (!(value > 0) || value > MAX_AMOUNT) return;

        setIsSubmitting(true);
        setError('');

        // Keep what did upload, so a retry only sends the files that failed
        const results = await Promise.allSettled(pending.map((file) => uploadFile('receipt', file)));
        const attachments = [...saved, ...results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))];
        const failed = results.find((r) => r.status === 'rejected');
        setSaved(attachments);
        setPending(pending.filter((_, i) => results[i].status === 'rejected'));

        if (failed) {
            setError(failed.reason instanceof Error ? failed.reason.message : t('common.saveError'));
            setIsSubmitting(false);
            return;
        }

        const success = await onSave({ type, amount: value, date, categoryId, note, attachments });
        setIsSubmitting(false);
        if (success) onClose();
        else setError(t('common.saveError'));
    };

    return (
        <Sheet
            title={initialData ? t('transactions.editTransaction') : t('transactions.newTransaction')}
            onClose={onClose}
            busy={isSubmitting}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex p-1 bg-surface rounded-xl" role="group" aria-label={t('filter.type')}>
                    {(['expense', 'income'] as const).map((option) => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={type === option}
                            onClick={() => {
                                setType(option);
                                setCategoryId('');
                            }}
                            className={`flex-1 h-10 text-sm font-medium rounded-lg transition-colors ${type === option
                                ? option === 'expense' ? 'bg-danger/15 text-danger' : 'bg-brand/20 text-accent'
                                : 'text-muted hover:text-ink'
                                }`}
                        >
                            {t(`transactions.${option}`)}
                        </button>
                    ))}
                </div>

                <div>
                    <label htmlFor="amount-input" className="block text-sm font-medium text-muted mb-1">{t('transactions.amount')}</label>
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true">$</span>
                        <input
                            id="amount-input"
                            type="number"
                            inputMode="decimal"
                            min="0.01"
                            max={MAX_AMOUNT}
                            step="0.01"
                            required
                            data-autofocus={initialData ? undefined : ''}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-full h-12 pl-8 pr-4 bg-surface border border-line-strong rounded-xl text-ink text-lg font-bold placeholder:text-subtle focus:border-brand focus:outline-none"
                        />
                    </div>
                </div>

                <Select
                    isSearchable
                    label={t('transactions.category')}
                    value={parent?.categoryId ?? ''}
                    onChange={setCategoryId}
                    options={parents.map(toOption)}
                    placeholder={t('transactions.selectCategory')}
                />

                {parent && subcategories.length > 0 && (
                    <Select
                        isSearchable
                        label={t('transactions.subCategory')}
                        value={categoryId === parent.categoryId ? '' : categoryId}
                        onChange={(value) => setCategoryId(value || parent.categoryId)}
                        options={[{ value: '', label: t('transactions.none') }, ...subcategories.map(toOption)]}
                    />
                )}

                <DatePicker label={t('transactions.date')} value={date} onChange={setDate} />

                <div>
                    <label htmlFor="note-input" className="block text-sm font-medium text-muted mb-1">{t('transactions.noteOptional')}</label>
                    <input
                        id="note-input"
                        type="text"
                        maxLength={500}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={t('transactions.details')}
                        className="w-full h-12 px-4 bg-surface border border-line-strong rounded-xl text-ink placeholder:text-subtle focus:border-brand focus:outline-none"
                    />
                </div>

                <FilePicker saved={saved} pending={pending} onSavedChange={setSaved} onPendingChange={setPending} disabled={isSubmitting} />

                {error && <p role="alert" className="text-sm text-danger">{error}</p>}

                <SheetActions onCancel={onClose} busy={isSubmitting} disabled={!(Number(amount) > 0)} submitLabel={t('common.save')} />
            </form>
        </Sheet>
    );
}
