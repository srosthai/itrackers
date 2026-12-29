// =====================================================
// CATEGORY MODAL
//
// Add/Edit category form with i18n support
// =====================================================

'use client';

import { useState } from 'react';
import { Select, Sheet, SheetActions } from '@/components/ui';
import { Category } from '@/hooks/useCategories';
import { useLanguage } from '@/components/providers';

interface CategoryModalProps {
    onClose: () => void;
    onSave: (data: Partial<Category>) => Promise<boolean>;
    categories: Category[];
    initialData?: Category;
    type?: 'expense' | 'income';
}

/** Mount it to open and unmount it to close, so each opening starts fresh. */
export function CategoryModal({ onClose, onSave, categories, initialData, type = 'expense' }: CategoryModalProps) {
    const { t } = useLanguage();
    const [name, setName] = useState(initialData?.name ?? '');
    const [selectedType, setSelectedType] = useState<'expense' | 'income'>(initialData?.type ?? type);
    const [parentCategoryId, setParentCategoryId] = useState(initialData?.parentCategoryId ?? '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        setIsSubmitting(true);
        setError('');
        const success = await onSave({
            name,
            type: selectedType,
            parentCategoryId
        });
        setIsSubmitting(false);

        if (success) onClose();
        else setError(t('common.saveError'));
    };

    // Filter potential parents
    const potentialParents = categories.filter(c =>
        c.type === selectedType &&
        c.categoryId !== initialData?.categoryId &&
        !c.parentCategoryId
    ).map(c => ({
        value: c.categoryId,
        label: c.name,
        color: c.color
    }));

    // Add "None" option
    const parentOptions = [
        { value: '', label: t('categories.noneTopLevel'), color: undefined },
        ...potentialParents
    ];

    return (
        <Sheet title={initialData ? t('categories.editCategory') : t('categories.newCategory')} onClose={onClose} busy={isSubmitting}>
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                    {/* Type Selection */}
                    <div className="flex p-1 bg-surface rounded-xl" role="radiogroup" aria-label={t('transactions.category')}>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={selectedType === 'expense'}
                            onClick={() => {
                                setSelectedType('expense');
                                setParentCategoryId('');
                            }}
                            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                                selectedType === 'expense'
                                    ? 'bg-danger/20 text-danger'
                                    : 'text-muted hover:text-ink'
                            }`}
                        >
                            {t('transactions.expense')}
                        </button>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={selectedType === 'income'}
                            onClick={() => {
                                setSelectedType('income');
                                setParentCategoryId('');
                            }}
                            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                                selectedType === 'income'
                                    ? 'bg-brand/20 text-accent'
                                    : 'text-muted hover:text-ink'
                            }`}
                        >
                            {t('transactions.income')}
                        </button>
                    </div>

                    {/* Name Input */}
                    <div>
                        <label htmlFor="category-name" className="block text-sm font-medium text-muted mb-1">
                            {t('categories.name')}
                        </label>
                        <input
                            id="category-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('categories.namePlaceholder')}
                            className="w-full h-11 sm:h-12 px-4 bg-surface border border-line-strong rounded-xl text-ink focus:border-brand focus:outline-none"
                            data-autofocus
                        />
                    </div>

                    {/* Parent Category Select */}
                    <div>
                        <Select
                            isSearchable
                            label={t('categories.parentCategory')}
                            value={parentCategoryId}
                            onChange={setParentCategoryId}
                            options={parentOptions}
                            placeholder={t('categories.selectParent')}
                        />
                        <p className="text-xs text-subtle mt-1">{t('categories.parentHint')}</p>
                    </div>

                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}

                    <SheetActions onCancel={onClose} busy={isSubmitting} disabled={!name.trim()} submitLabel={t('common.save')} />
                </form>
        </Sheet>
    );
}
