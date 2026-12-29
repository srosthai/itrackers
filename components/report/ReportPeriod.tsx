// Chooses what the report covers: a month, a year or any dates

'use client';

import { Icons, Popover, RangeCalendar } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { addMonths, toISODate } from '@/lib/date';
import { getMonthRange, getYearRange, type DateRange } from '@/lib/report';

export type ReportMode = 'month' | 'year' | 'custom';

interface ReportPeriodProps {
    mode: ReportMode;
    range: DateRange;
    /** Name of the chosen period, e.g. "December 2026" */
    label: string;
    onChange: (mode: ReportMode, range: DateRange) => void;
}

export function ReportPeriod({ mode, range, label, onChange }: ReportPeriodProps) {
    const { t } = useLanguage();
    const today = toISODate(new Date());
    const month = range.start.slice(0, 7);
    const year = range.start.slice(0, 4);

    const modes: { value: ReportMode; label: string; range: DateRange }[] = [
        { value: 'month', label: t('report.month'), range: getMonthRange(today.slice(0, 7)) },
        { value: 'year', label: t('report.year'), range: getYearRange(today.slice(0, 4)) },
        { value: 'custom', label: t('report.custom'), range },
    ];
    const step = (count: number) => (mode === 'year'
        ? onChange(mode, getYearRange(String(Number(year) + count)))
        : onChange(mode, getMonthRange(addMonths(month, count))));
    const arrow = 'w-11 h-11 flex items-center justify-center rounded-xl text-muted hover:text-ink hover:bg-surface transition-colors disabled:opacity-30 disabled:pointer-events-none';

    return (
        <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label={t('period.label')} className="flex flex-1 sm:flex-none gap-1 p-1 rounded-xl bg-surface border border-line">
                {modes.map((m) => (
                    <button
                        key={m.value}
                        type="button"
                        aria-pressed={mode === m.value}
                        onClick={() => mode !== m.value && onChange(m.value, m.range)}
                        className={`flex-1 sm:flex-none px-4 min-h-9 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${mode === m.value
                            ? 'bg-card text-accent shadow-sm ring-1 ring-line-strong'
                            : 'text-muted hover:text-ink'
                            }`}
                    >
                        {m.label}
                    </button>
                ))}
            </div>

            {mode === 'custom' ? (
                <Popover label={label} isActive icon={<Icons.Calendar className="w-4 h-4" />} width={316}>
                    {(close) => (
                        <RangeCalendar
                            start={range.start}
                            end={range.end}
                            onApply={(start, end) => {
                                onChange('custom', { start, end });
                                close();
                            }}
                        />
                    )}
                </Popover>
            ) : (
                <div className="flex flex-1 sm:flex-none items-center justify-between rounded-xl border border-line bg-card">
                    <button type="button" className={arrow} onClick={() => step(-1)} aria-label={t('report.previous')}>
                        <Icons.ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="min-w-32 text-center text-sm font-medium text-ink" aria-live="polite">{label}</span>
                    <button type="button" className={arrow} onClick={() => step(1)} disabled={range.end >= today} aria-label={t('report.next')}>
                        <Icons.ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
