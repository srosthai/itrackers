// =====================================================
// CATEGORY LIST ITEM
//
// Displays category with expandable subcategories
// Action menu with Edit/Delete options
// Shows total transaction amount per category
// =====================================================

'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Icons } from '@/components/ui';
import { Category } from '@/hooks/useCategories';
import { useLanguage } from '@/components/providers';

interface CategoryListItemProps {
    category: Category;
    /** Position in the list, for the cascade animation */
    index?: number;
    onEdit?: (category: Category) => void;
    onDelete?: (category: Category) => void;
}

export function CategoryListItem({ category, index = 0, onEdit, onDelete }: CategoryListItemProps) {
    const { t } = useLanguage();
    const [isExpanded, setIsExpanded] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const menuRefs = useRef<Map<string, HTMLDivElement>>(new Map());

    const hasSubcategories = category.subcategories && category.subcategories.length > 0;
    const subcategoryCount = category.subcategories?.length || 0;

    // Color based on type
    const accentColor = category.type === 'income' ? '#22c55e' : '#ef4444';
    const accentBg = category.type === 'income' ? 'bg-brand/15' : 'bg-danger/15';

    // Format currency
    const formatAmount = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    };

    // Calculate total including subcategories
    const getTotalAmount = (): number => {
        let total = category.totalAmount || 0;
        if (category.subcategories) {
            category.subcategories.forEach(sub => {
                total += sub.totalAmount || 0;
            });
        }
        return total;
    };

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (openMenuId) {
                const menuElement = menuRefs.current.get(openMenuId);
                if (menuElement && !menuElement.contains(event.target as Node)) {
                    setOpenMenuId(null);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [openMenuId]);

    const toggleMenu = useCallback((e: React.MouseEvent, menuId: string) => {
        e.stopPropagation();
        setOpenMenuId(prev => prev === menuId ? null : menuId);
    }, []);

    const handleEdit = useCallback((e: React.MouseEvent, cat: Category) => {
        e.stopPropagation();
        setOpenMenuId(null);
        onEdit?.(cat);
    }, [onEdit]);

    const handleDelete = useCallback((e: React.MouseEvent, cat: Category) => {
        e.stopPropagation();
        setOpenMenuId(null);
        onDelete?.(cat);
    }, [onDelete]);

    const setMenuRef = useCallback((id: string) => (el: HTMLDivElement | null) => {
        if (el) {
            menuRefs.current.set(id, el);
        } else {
            menuRefs.current.delete(id);
        }
    }, []);

    const renderMenu = (cat: Category, isSubcategory = false) => {
        const menuId = cat.categoryId;
        const isOpen = openMenuId === menuId;

        if (!onEdit && !onDelete) return null;

        return (
            <div className="relative" ref={setMenuRef(menuId)}>
                <button
                    onClick={(e) => toggleMenu(e, menuId)}
                    className={`${isSubcategory ? 'p-1.5' : 'p-1.5 sm:p-2'} text-subtle hover:text-ink active:text-ink hover:bg-ink/10 active:bg-ink/10 rounded-lg transition-colors touch-manipulation`}
                    aria-label={t('common.edit')}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                >
                    <Icons.DotsVertical className={isSubcategory ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'} />
                </button>

                {isOpen && (
                    <div
                        className={`absolute right-0 top-full mt-1 z-50 ${isSubcategory ? 'min-w-[120px]' : 'min-w-[140px]'} bg-surface border border-line-strong rounded-xl shadow-2xl overflow-hidden`}
                        role="menu"
                    >
                        {onEdit && (
                            <button
                                onClick={(e) => handleEdit(e, cat)}
                                className={`w-full flex items-center gap-3 ${isSubcategory ? 'px-3 py-2.5 text-xs' : 'px-4 py-3 text-sm'} text-soft hover:bg-line-strong hover:text-ink transition-colors`}
                                role="menuitem"
                            >
                                <Icons.Pencil className={isSubcategory ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                                {t('common.edit')}
                            </button>
                        )}
                        {onDelete && (
                            <button
                                onClick={(e) => handleDelete(e, cat)}
                                className={`w-full flex items-center gap-3 ${isSubcategory ? 'px-3 py-2.5 text-xs' : 'px-4 py-3 text-sm'} text-danger hover:bg-danger/10 transition-colors`}
                                role="menuitem"
                            >
                                <Icons.Trash className={isSubcategory ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                                {t('common.delete')}
                            </button>
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className={`first:rounded-t-2xl last:rounded-b-2xl animate-list-in relative ${openMenuId ? 'z-10' : ''}`} style={{ '--i': index } as React.CSSProperties}>
            {/* Parent Category */}
            <div
                className={`flex items-center gap-2.5 sm:gap-3 p-3 sm:px-5 rounded-[inherit] transition-colors touch-manipulation ${
                    hasSubcategories ? 'cursor-pointer hover:bg-surface/50 active:bg-surface/50' : ''
                } ${isExpanded && hasSubcategories ? 'rounded-b-none' : ''}`}
                onClick={() => hasSubcategories && setIsExpanded(!isExpanded)}
            >
                {/* Icon */}
                <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center ${accentBg}`}
                    style={{ color: accentColor }}
                >
                    <Icons.Tag className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>

                {/* Name & Info */}
                <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-ink truncate">{category.name}</p>
                    <div className="flex items-center gap-2 text-[10px] sm:text-xs text-subtle">
                        {hasSubcategories && (
                            <span>
                                {subcategoryCount} {t(subcategoryCount === 1 ? 'categories.oneSub' : 'categories.manySubs')}
                            </span>
                        )}
                    </div>
                </div>

                {/* Amount */}
                <div className="text-right mr-0.5 sm:mr-1">
                    <p className={`text-xs sm:text-sm font-semibold ${category.type === 'income' ? 'text-accent' : 'text-danger'}`}>
                        {formatAmount(getTotalAmount())}
                    </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 sm:gap-1">
                    {renderMenu(category)}

                    {hasSubcategories && (
                        <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${category.name}: ${t('categories.manySubs')}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsExpanded(!isExpanded);
                            }}
                            className="p-1.5 sm:p-2 rounded-lg text-subtle hover:text-ink transition-colors"
                        >
                            <Icons.ChevronDown
                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                }`}
                            />
                        </button>
                    )}
                </div>
            </div>

            {/* Subcategories */}
            {isExpanded && hasSubcategories && (
                <div className="border-t border-line rounded-b-[inherit] animate-fade-in">
                    {category.subcategories!.map((sub, subIndex) => (
                        <div
                            key={sub.categoryId}
                            className={`flex items-center gap-2.5 sm:gap-3 px-3 sm:px-5 py-2 sm:py-2.5 last:rounded-b-[inherit] hover:bg-surface/50 active:bg-surface/50 transition-colors touch-manipulation ${
                                subIndex !== category.subcategories!.length - 1 ? 'border-b border-line-strong/50' : ''
                            }`}
                        >
                            {/* Indent + connector */}
                            <div className="w-9 sm:w-10 flex justify-center">
                                <div className="w-4 h-4 sm:w-5 sm:h-5 border-l-2 border-b-2 border-line-strong rounded-bl-md" />
                            </div>

                            {/* Subcategory Icon */}
                            <div
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center bg-surface"
                                style={{ color: accentColor }}
                            >
                                <Icons.Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-60" />
                            </div>

                            {/* Name */}
                            <p className="flex-1 text-xs sm:text-sm text-soft truncate">{sub.name}</p>

                            {/* Subcategory Amount */}
                            <p className={`text-[10px] sm:text-xs font-medium ${category.type === 'income' ? 'text-accent/70' : 'text-danger/70'}`}>
                                {formatAmount(sub.totalAmount || 0)}
                            </p>

                            {/* Subcategory Actions */}
                            {renderMenu(sub, true)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
