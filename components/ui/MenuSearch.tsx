// Search box at the top of a dropdown list

'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/components/providers';
import { Icons } from './Icons';

interface MenuSearchProps {
    value: string;
    onChange: (value: string) => void;
    /** Enter picks the first result */
    onEnter: () => void;
}

export function matchesSearch(label: string, search: string) {
    return label.toLowerCase().includes(search.trim().toLowerCase());
}

export function MenuSearch({ value, onChange, onEnter }: MenuSearchProps) {
    const { t } = useLanguage();
    const inputRef = useRef<HTMLInputElement>(null);

    // Ready to type with a mouse; on phones this would cover the list with the keyboard
    useEffect(() => {
        if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true });
    }, []);

    return (
        <div className="sticky top-0 z-10 p-2 bg-card border-b border-line">
            <div className="relative">
                <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-subtle" />
                <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                        e.preventDefault();
                        if (value.trim()) onEnter();
                    }}
                    placeholder={t('common.searchList')}
                    aria-label={t('common.searchList')}
                    autoComplete="off"
                    className="w-full h-10 pl-9 pr-3 bg-surface text-ink rounded-lg border border-line-strong focus:border-brand focus:outline-none placeholder:text-subtle text-base sm:text-sm"
                />
            </div>
        </div>
    );
}
