'use client';

import { useState } from 'react';
import { Icons, ConfirmModal, LoadError } from '@/components/ui';
import { useCategories, Category } from '@/hooks';
import { CategoryListItem, CategoryModal } from '@/components/categories';
import { BottomNavigation, FloatingActionButton, Page } from '@/components/dashboard';
import { useLanguage } from '@/components/providers';

type CategoryTab = 'expense' | 'income';

export default function CategoriesPage() {
    const { t } = useLanguage();
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<CategoryTab>('expense');

    // Modal States
    const [isCatModalOpen, setIsCatModalOpen] = useState(false);

    // Delete State
    const [deletingItem, setDeletingItem] = useState<{ id: string, name: string } | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    // Edit States
    const [editingCategory, setEditingCategory] = useState<Category | undefined>(undefined);

    const {
        categories,
        expenseCategories,
        incomeCategories,
        isLoading,
        error,
        refresh,
        addCategory,
        updateCategory,
        deleteCategory
    } = useCategories();

    // Filter categories based on active tab
    const activeCategories = activeTab === 'expense' ? expenseCategories : incomeCategories;
    const filteredCategories = activeCategories.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase())
    );

    const handleAdd = () => {
        setEditingCategory(undefined);
        setIsCatModalOpen(true);
    };

    const handleEditCategory = (category: Category) => {
        setEditingCategory(category);
        setIsCatModalOpen(true);
    };

    const handleDeleteCategory = (category: Category) => {
        setDeletingItem({ id: category.categoryId, name: category.name });
    };

    const handleConfirmDelete = async () => {
        if (!deletingItem) return;
        setIsDeleting(true);
        setDeleteError('');
        const success = await deleteCategory(deletingItem.id);
        setIsDeleting(false);
        if (success) setDeletingItem(null);
        else setDeleteError(t('common.deleteError'));
    };

    return (
        <div className="min-h-dvh">
            <Page
                title={t('categories.title')}
                actions={
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="hidden lg:flex items-center gap-2 h-11 px-5 rounded-xl bg-brand text-on-brand text-sm font-bold hover:bg-brand-hover transition-colors"
                    >
                        <Icons.Plus className="w-4 h-4" />
                        {t('categories.newCategory')}
                    </button>
                }
                toolbar={
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div role="group" aria-label={t('filter.type')} className="flex gap-1 p-1 rounded-xl bg-surface border border-line">
                            {(['expense', 'income'] as const).map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    aria-pressed={activeTab === type}
                                    onClick={() => setActiveTab(type)}
                                    className={`flex-1 sm:flex-none px-5 min-h-9 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === type
                                        ? 'bg-card text-accent shadow-sm ring-1 ring-line-strong'
                                        : 'text-muted hover:text-ink'
                                        }`}
                                >
                                    {t(`transactions.${type}`)}
                                </button>
                            ))}
                        </div>
                        <div className="relative flex-1">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-subtle" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('categories.search')}
                                aria-label={t('categories.search')}
                                className="w-full h-11 pl-10 pr-4 bg-surface text-ink rounded-xl border border-line-strong focus:border-brand focus:outline-none placeholder:text-subtle text-sm transition-colors"
                            />
                        </div>
                    </div>
                }
            >
                {/* Not overflow-hidden: the last row's menu opens past the edge */}
                <div className="rounded-2xl bg-card border border-line divide-y divide-line">
                    {isLoading ? (
                        // Skeleton items while loading
                        Array.from({ length: 5 }).map((_, i) => (
                            <CategoryItemSkeleton key={i} delay={i * 100} />
                        ))
                    ) : error ? (
                        <LoadError onRetry={refresh} />
                    ) : filteredCategories.length > 0 ? (
                        filteredCategories.map((cat, i) => (
                            <CategoryListItem
                                key={cat.categoryId}
                                index={i}
                                category={cat}
                                onEdit={handleEditCategory}
                                onDelete={handleDeleteCategory}
                            />
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center py-10 sm:py-12 text-center px-4">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-surface flex items-center justify-center mb-3 sm:mb-4">
                                <Icons.Tag className="w-7 h-7 sm:w-8 sm:h-8 text-subtle" />
                            </div>
                            <p className="text-ink font-medium mb-1 text-sm sm:text-base">{t('categories.noCategories')}</p>
                            <p className="text-xs sm:text-sm text-subtle mb-3 sm:mb-4">
                                {t('categories.emptyHint')}
                            </p>
                            <button
                                onClick={handleAdd}
                                className="px-5 sm:px-6 py-2 bg-brand text-on-brand font-bold rounded-xl text-sm sm:text-base active:bg-brand-hover transition-colors touch-manipulation"
                            >
                                {t('categories.add')} {activeTab === 'expense' ? t('transactions.expense') : t('transactions.income')}
                            </button>
                        </div>
                    )}
                </div>
            </Page>

            {/* Modals */}
            {isCatModalOpen && <CategoryModal
                onClose={() => setIsCatModalOpen(false)}
                onSave={async (data) => {
                    if (editingCategory) {
                        return await updateCategory(editingCategory.categoryId, data);
                    } else {
                        return await addCategory(data);
                    }
                }}
                initialData={editingCategory}
                categories={categories}
                type={activeTab}
            />}

            <ConfirmModal
                isOpen={!!deletingItem}
                onClose={() => {
                    setDeletingItem(null);
                    setDeleteError('');
                }}
                error={deleteError}
                onConfirm={handleConfirmDelete}
                title={t('categories.deleteCategory')}
                description={t('categories.deleteConfirm')}
                confirmText={t('common.delete')}
                isLoading={isDeleting}
            />

            {/* Mobile Nav */}
            <div className="lg:hidden">
                <FloatingActionButton onClick={handleAdd} />
                <BottomNavigation />
            </div>
        </div>
    );
}

// =====================================================
// SKELETON LOADER (Item Only)
// =====================================================

function CategoryItemSkeleton({ delay = 0 }: { delay?: number }) {
    return (
        <div
            className="p-3 sm:px-5 flex items-center gap-3"
            style={{ animationDelay: `${delay}ms` }}
        >
            {/* Icon */}
            <div className="w-10 h-10 rounded-xl bg-line-strong animate-pulse" />

            {/* Name & Subcategory */}
            <div className="flex-1 min-w-0">
                <div className="w-24 h-4 rounded bg-line-strong mb-1.5 animate-pulse" />
                <div className="w-16 h-3 rounded bg-line-strong/50 animate-pulse" />
            </div>

            {/* Amount */}
            <div className="w-16 h-4 rounded bg-line-strong/60 animate-pulse" />

            {/* Action Button */}
            <div className="w-8 h-8 rounded-lg bg-line-strong/50 animate-pulse" />
        </div>
    );
}
