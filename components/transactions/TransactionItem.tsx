// =====================================================
// TRANSACTION ITEM
//
// Single transaction row with icon, details, and amount
// Includes Action Menu (Edit/Delete)
// =====================================================

'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { FORWARD, Icons } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { formatDate } from '@/lib/date';
import { formatCurrency } from '@/lib/utils';

interface TransactionItemProps {
    /** Address of the details page */
    href: string;
    note: string;
    categoryName: string;
    amount: number;
    type: 'income' | 'expense';
    date?: string; // ISO date string
    fileCount?: number;
    onEdit?: () => void;
    onDelete?: () => void;
}

export function TransactionItem({ href, note, categoryName, amount, type, date, fileCount = 0, onEdit, onDelete }: TransactionItemProps) {
    const { t, locale } = useLanguage();
    const isIncome = type === 'income';

    const formattedAmount = formatCurrency(amount);

    // Format date for display
    const formattedDate = date
        ? formatDate(date, locale, {
            month: 'short',
            day: 'numeric',
        })
        : '';

    // Menu State
    const [showMenu, setShowMenu] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Close menu on scroll/resize
    useEffect(() => {
        const handleScroll = () => { if (showMenu) setShowMenu(false); };
        window.addEventListener('scroll', handleScroll, true);
        window.addEventListener('resize', handleScroll);
        return () => {
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleScroll);
        }
    }, [showMenu]);

    // Click outside handler
    useEffect(() => {
        if (!showMenu) return;
        function handleClickOutside(event: MouseEvent) {
            if (buttonRef.current && buttonRef.current.contains(event.target as Node)) {
                return;
            }
            const target = event.target as Element;
            if (!target.closest('.action-menu-portal')) {
                setShowMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showMenu]);

    const handleToggleMenu = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!showMenu && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            // Position menu: Align right edge with button right edge, below button (above it on the last rows)
            const menuWidth = 140;
            const menuHeight = 100;
            const isNearBottom = rect.bottom + menuHeight > window.innerHeight;
            setCoords({
                top: isNearBottom ? rect.top - menuHeight + 4 : rect.bottom + 4,
                left: rect.right - menuWidth,
            });
            setShowMenu(true);
        } else {
            setShowMenu(false);
        }
    };

    // Determine Icon & Color base
    let Icon = Icons.Receipt;
    let bgClass = 'bg-surface';
    let iconClass = 'text-muted';

    if (isIncome) {
        Icon = Icons.BankNotes;
        bgClass = 'bg-brand/10';
        iconClass = 'text-accent';
    } else if (categoryName.toLowerCase().includes('food')) {
        Icon = Icons.Receipt;
        bgClass = 'bg-orange-500/10';
        iconClass = 'text-orange-500';
    } else if (categoryName.toLowerCase().includes('transport') || categoryName.toLowerCase().includes('car')) {
        Icon = Icons.ArrowsRightLeft; // Fallback icon
        bgClass = 'bg-blue-500/10';
        iconClass = 'text-blue-500';
    } else if (categoryName.toLowerCase().includes('shopping')) {
        Icon = Icons.Tag;
        bgClass = 'bg-purple-500/10';
        iconClass = 'text-purple-500';
    }

    return (
        <div className="flex items-center gap-3 sm:gap-4 py-3 pl-4 pr-2 sm:pl-5 sm:pr-3 hover:bg-surface/50 active:bg-surface/50 transition-colors">
            <Link href={href} transitionTypes={FORWARD} className="flex flex-1 min-w-0 items-center gap-3 sm:gap-4 text-left rounded-lg">
            {/* Icon */}
            <span className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${bgClass}`}>
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${iconClass}`} />
            </span>

            {/* Details */}
            <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-ink truncate mb-0.5">
                    {note || categoryName}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-subtle">
                    <span className="truncate">{categoryName}{formattedDate && ` · ${formattedDate}`}</span>
                    {fileCount > 0 && (
                        <span className="flex items-center gap-0.5 shrink-0 text-muted">
                            <Icons.PaperClip className="w-3.5 h-3.5" />
                            <span aria-hidden="true">{fileCount}</span>
                            <span className="sr-only">{fileCount} {t('files.count')}</span>
                        </span>
                    )}
                </span>
            </span>
            </Link>

            {/* Amount & Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold tabular-nums ${isIncome ? 'text-accent' : 'text-danger'}`}>
                        {isIncome ? '+' : '-'}{formattedAmount}
                    </p>
                </div>

                <button
                    ref={buttonRef}
                    type="button"
                    onClick={handleToggleMenu}
                    aria-label={`${t('common.edit')} / ${t('common.delete')}`}
                    aria-expanded={showMenu}
                    className={`p-2.5 rounded-full hover:bg-ink/10 active:bg-ink/10 text-subtle hover:text-ink active:text-ink transition-colors touch-manipulation ${showMenu ? 'bg-ink/10 text-ink' : ''}`}
                >
                    <Icons.DotsVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
            </div>

            {/* Action Menu Portal */}
            {showMenu && typeof document !== 'undefined' && createPortal(
                <div
                    // The menu sits at the end of the page, so keyboard focus has to be moved into it
                    ref={(el) => el?.querySelector('button')?.focus({ preventScroll: true })}
                    onKeyDown={(e) => {
                        if (e.key !== 'Escape' && e.key !== 'Tab') return;
                        if (e.key === 'Tab' && !e.shiftKey && e.target === e.currentTarget.querySelector('button')) return;
                        e.preventDefault();
                        setShowMenu(false);
                        buttonRef.current?.focus();
                    }}
                    className="action-menu-portal fixed z-[9999] bg-surface border border-line-strong rounded-xl shadow-xl overflow-hidden min-w-[140px] animate-scale-up"
                    style={{
                        top: coords.top,
                        left: coords.left,
                    }}
                >
                    <button
                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onEdit?.(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-soft hover:bg-ink/5 hover:text-ink transition-colors text-left"
                    >
                        <Icons.Pencil className="w-4 h-4" />
                        {t('common.edit')}
                    </button>
                    <div className="h-px bg-line-strong" />
                    <button
                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onDelete?.(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-danger hover:bg-danger/10 hover:text-danger transition-colors text-left"
                    >
                        <Icons.Trash className="w-4 h-4" />
                        {t('common.delete')}
                    </button>
                </div>,
                document.body
            )}
        </div>
    );
}
