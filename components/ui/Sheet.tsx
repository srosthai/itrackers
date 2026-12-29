// =====================================================
// SHEET
//
// Bottom sheet on phones, centered dialog on larger
// screens. Built on <dialog>, so the browser handles focus
// trapping, Escape and blocking the page behind it.
// =====================================================

'use client';

import { useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '@/components/providers';

interface SheetProps {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    /** Block closing while saving */
    busy?: boolean;
}

export function Sheet({ title, onClose, children, busy = false }: SheetProps) {
    const { t } = useLanguage();
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        // Otherwise the browser focuses the close button first
        (dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? dialog)?.focus();
        return () => dialog?.close();
    }, []);

    const requestClose = () => {
        if (!busy) onClose();
    };

    return (
        <dialog
            ref={ref}
            tabIndex={-1}
            aria-label={title}
            onCancel={(e) => {
                e.preventDefault();
                requestClose();
            }}
            onMouseDown={(e) => {
                if (e.target === ref.current) requestClose();
            }}
            className="sheet outline-none rounded-t-3xl sm:rounded-2xl border border-line bg-page text-ink shadow-2xl overflow-y-auto overscroll-contain"
        >
            <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
                <div className="flex items-center justify-between gap-4 mb-5">
                    <h2 className="text-lg sm:text-xl font-bold">{title}</h2>
                    <button
                        type="button"
                        onClick={requestClose}
                        disabled={busy}
                        className="-mr-2 p-2 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors disabled:opacity-50"
                        aria-label={t('common.close')}
                    >
                        <Icons.X className="w-5 h-5" />
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}

interface SheetActionsProps {
    onCancel: () => void;
    busy: boolean;
    disabled?: boolean;
    submitLabel: string;
}

export function SheetActions({ onCancel, busy, disabled = false, submitLabel }: SheetActionsProps) {
    const { t } = useLanguage();
    return (
        <div className="flex gap-3 pt-2">
            <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="flex-1 h-12 rounded-xl border border-line-strong text-muted hover:text-ink hover:bg-surface font-semibold transition active:scale-[0.98] disabled:opacity-50"
            >
                {t('common.cancel')}
            </button>
            <button
                type="submit"
                disabled={busy || disabled}
                className="flex-1 h-12 rounded-xl bg-brand text-on-brand font-bold hover:bg-brand-hover transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {busy ? t('transactions.saving') : submitLabel}
            </button>
        </div>
    );
}
