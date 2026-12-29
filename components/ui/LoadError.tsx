'use client';

import { useLanguage } from '@/components/providers';

export function LoadError({ onRetry }: { onRetry: () => void }) {
    const { t } = useLanguage();
    return (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 px-4 text-center">
            <p className="text-sm text-muted max-w-sm">{t('common.loadError')}</p>
            <button type="button" onClick={onRetry} className="px-6 h-11 rounded-xl bg-brand text-on-brand font-bold hover:bg-brand-hover transition-colors">
                {t('common.retry')}
            </button>
        </div>
    );
}
