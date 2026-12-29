// =====================================================
// CONFIRM MODAL COMPONENT
//
// Reusable dialog for destructive confirmations
// =====================================================

'use client';

import { Sheet } from './Sheet';
import { useLanguage } from '@/components/providers';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    title: string;
    description: string;
    confirmText?: string;
    loadingText?: string;
    isLoading?: boolean;
    error?: string;
}

export function ConfirmModal({ isOpen, onClose, onConfirm, title, description, confirmText, loadingText, isLoading = false, error }: ConfirmModalProps) {
    const { t } = useLanguage();
    if (!isOpen) return null;

    return (
        <Sheet title={title} onClose={onClose} busy={isLoading}>
            <p className="text-sm text-muted leading-relaxed">{description}</p>
            {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
            <div className="flex gap-3 mt-6">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isLoading}
                    className="flex-1 h-12 rounded-xl border border-line-strong text-muted hover:text-ink hover:bg-surface font-semibold transition active:scale-[0.98] disabled:opacity-50"
                >
                    {t('common.cancel')}
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    disabled={isLoading}
                    className="flex-1 h-12 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition active:scale-[0.98] disabled:opacity-50"
                >
                    {isLoading ? loadingText || t('common.loading') : confirmText || t('common.confirm')}
                </button>
            </div>
        </Sheet>
    );
}
