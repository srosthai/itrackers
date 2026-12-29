// =====================================================
// CALENDAR + DATE PICKER
//
// Themed replacement for the browser's date input.
// Picks one day, or a start and end day.
// =====================================================

'use client';

import { useRef, useState } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '@/components/providers';
import { addDays, addMonths, daysInMonth, formatDate, parseISODate, toISODate } from '@/lib/date';

interface CalendarProps {
    start?: string;
    /** Leave out for single-day picking */
    end?: string;
    onSelect: (day: string) => void;
}

export function Calendar({ start, end, onSelect }: CalendarProps) {
    const { t, locale } = useLanguage();
    const today = toISODate(new Date());
    const [focused, setFocused] = useState(end || start || today);
    const gridRef = useRef<HTMLDivElement>(null);
    const month = focused.slice(0, 7);

    const leadingBlanks = parseISODate(`${month}-01`).getDay();
    const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
    // 2023-01-01 was a Sunday
    const weekdays = Array.from({ length: 7 }, (_, i) =>
        formatDate(`2023-01-0${i + 1}`, locale, { weekday: 'narrow' }));

    const changeMonth = (count: number) => {
        const target = addMonths(month, count);
        const day = Math.min(Number(focused.slice(8)), daysInMonth(target));
        setFocused(`${target}-${String(day).padStart(2, '0')}`);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = addDays(focused, step);
        setFocused(next);
        requestAnimationFrame(() => gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus());
    };

    const navButton = 'w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-hover transition-colors';

    return (
        <div className="w-full select-none">
            <div className="flex items-center justify-between mb-2">
                <button type="button" className={navButton} onClick={() => changeMonth(-1)} aria-label={t('calendar.previousMonth')}>
                    <Icons.ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-ink" aria-live="polite">
                    {formatDate(`${month}-01`, locale, { month: 'long', year: 'numeric' })}
                </span>
                <button type="button" className={navButton} onClick={() => changeMonth(1)} aria-label={t('calendar.nextMonth')}>
                    <Icons.ChevronRight className="w-4 h-4" />
                </button>
            </div>

            <div className="grid grid-cols-7 text-center text-xs text-subtle mb-1" aria-hidden="true">
                {weekdays.map((day, i) => <span key={i} className="py-1">{day}</span>)}
            </div>

            <div ref={gridRef} className="grid grid-cols-7 gap-y-1" onKeyDown={handleKeyDown}>
                {days.map((day, i) => {
                    const isEdge = day === start || day === end;
                    const inRange = !!start && !!end && day > start && day < end;
                    return (
                        <button
                            key={day}
                            type="button"
                            data-day={day}
                            tabIndex={day === focused ? 0 : -1}
                            style={i === 0 ? { gridColumnStart: leadingBlanks + 1 } : undefined}
                            onClick={() => {
                                setFocused(day);
                                onSelect(day);
                            }}
                            aria-pressed={isEdge || inRange}
                            aria-current={day === today ? 'date' : undefined}
                            aria-label={formatDate(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                            className={`h-10 text-sm tabular-nums transition-colors ${isEdge
                                ? 'rounded-lg bg-brand text-on-brand font-bold'
                                : inRange
                                    ? 'bg-brand/15 text-ink'
                                    : `rounded-lg hover:bg-surface-hover ${day === today ? 'text-accent font-bold ring-1 ring-inset ring-brand/40' : 'text-ink'}`
                                }`}
                        >
                            {Number(day.slice(8))}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

interface DatePickerProps {
    label: string;
    value: string;
    onChange: (day: string) => void;
}

/** Opens in place rather than floating, so a scrolling sheet never cuts it off. */
export function DatePicker({ label, value, onChange }: DatePickerProps) {
    const { t, locale } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const today = toISODate(new Date());

    const text = formatDate(value, locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    const select = (day: string) => {
        onChange(day);
        setIsOpen(false);
    };

    return (
        <div>
            <span className="block text-sm font-medium text-muted mb-1">{label}</span>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-label={`${label}: ${text}`}
                className={`w-full h-12 px-4 flex items-center justify-between bg-surface border rounded-xl text-ink transition-colors ${isOpen ? 'border-brand' : 'border-line-strong'}`}
            >
                {text}
                <Icons.Calendar className="w-5 h-5 text-subtle" />
            </button>
            {isOpen && (
                <div className="mt-2 p-3 bg-surface border border-line-strong rounded-xl animate-scale-up">
                    <Calendar start={value} onSelect={select} />
                    {value !== today && (
                        <button type="button" onClick={() => select(today)} className="mt-2 w-full h-9 rounded-lg text-sm font-medium text-accent hover:bg-brand/10 transition-colors">
                            {t('period.today')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
