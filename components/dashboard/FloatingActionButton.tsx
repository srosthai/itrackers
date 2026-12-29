// =====================================================
// FLOATING ACTION BUTTON (FAB)
//
// Quick add transaction button
// Phones and tablets; desktop pages have a button in the header
// =====================================================

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Icons } from '@/components/ui';
import { useLanguage } from '@/components/providers';

interface FABProps {
    onClick?: () => void;
}

export function FloatingActionButton({ onClick }: FABProps) {
    const { t } = useLanguage();
    const [isExpanded, setIsExpanded] = useState(false);

    const handleClick = () => {
        if (onClick) {
            onClick();
        } else {
            setIsExpanded(!isExpanded);
        }
    };

    return (
        <div className="lg:hidden fixed right-3 sm:right-4 z-30 fab-position">
            {/* Quick action menu */}
            {isExpanded && (
                <div className="absolute bottom-16 right-0 flex flex-col gap-2 sm:gap-3 animate-scale-up origin-bottom-right">
                    <Link
                        href="/transactions?action=add&type=expense"
                        className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 bg-surface rounded-xl border border-line-strong hover:bg-surface-hover active:bg-surface-hover transition-colors shadow-lg touch-manipulation"
                        onClick={() => setIsExpanded(false)}
                    >
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-danger/20 flex items-center justify-center">
                            <Icons.ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-danger" />
                        </div>
                        <span className="text-xs sm:text-sm font-medium text-ink whitespace-nowrap">{t('fab.addExpense')}</span>
                    </Link>
                    <Link
                        href="/transactions?action=add&type=income"
                        className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 bg-surface rounded-xl border border-line-strong hover:bg-surface-hover active:bg-surface-hover transition-colors shadow-lg touch-manipulation"
                        onClick={() => setIsExpanded(false)}
                    >
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand/20 flex items-center justify-center">
                            <Icons.ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent" />
                        </div>
                        <span className="text-xs sm:text-sm font-medium text-ink whitespace-nowrap">{t('fab.addIncome')}</span>
                    </Link>
                </div>
            )}

            {/* Main FAB button */}
            <button
                onClick={handleClick}
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-brand hover:bg-brand-hover active:bg-brand-hover shadow-lg shadow-brand/30 flex items-center justify-center transition-all duration-200 active:scale-95 touch-manipulation ${isExpanded ? 'rotate-45' : ''
                    }`}
                aria-label={t('common.add')}
                aria-expanded={onClick ? undefined : isExpanded}
            >
                <Icons.Plus className="w-6 h-6 sm:w-7 sm:h-7 text-on-brand" />
            </button>

            {/* Backdrop */}
            {isExpanded && (
                <div
                    className="fixed inset-0 -z-10"
                    onClick={() => setIsExpanded(false)}
                />
            )}
        </div>
    );
}
