// Calendar for choosing a first and last day

'use client';

import { useState } from 'react';
import { useLanguage } from '@/components/providers';
import { formatDate } from '@/lib/date';
import { Calendar } from './Calendar';
import { Icons } from './Icons';

interface RangeCalendarProps {
    start?: string;
    end?: string;
    onApply: (start: string, end: string) => void;
    onBack?: () => void;
}

export function RangeCalendar({ start: initialStart, end: initialEnd, onApply, onBack }: RangeCalendarProps) {
    const { t, locale } = useLanguage();
    const [start, setStart] = useState(initialStart);
    const [end, setEnd] = useState(initialEnd);

    const selectDay = (day: string) => {
        if (!start || end) {
            setStart(day);
            setEnd(undefined);
        } else if (day < start) {
            setStart(day);
            setEnd(start);
        } else {
            setEnd(day);
        }
    };

    const format = (day: string) => formatDate(day, locale, { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <div className="p-3">
            <div className="flex items-center gap-1 min-h-8 mb-2">
                {onBack && (
                    <button type="button" onClick={onBack} className="p-2 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors" aria-label={t('period.label')}>
                        <Icons.ChevronLeft className="w-4 h-4" />
                    </button>
                )}
                <span className="text-sm font-medium text-ink" aria-live="polite">
                    {!start ? t('period.pickStart') : !end ? t('period.pickEnd') : `${format(start)} – ${format(end)}`}
                </span>
            </div>
            <Calendar start={start} end={end} onSelect={selectDay} />
            <button
                type="button"
                disabled={!start || !end}
                onClick={() => start && end && onApply(start, end)}
                className="mt-3 w-full h-11 rounded-xl bg-brand text-on-brand font-semibold text-sm hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                {t('period.apply')}
            </button>
        </div>
    );
}
