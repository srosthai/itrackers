import { Icons, type IconName } from '@/components/ui/Icons';

type Tone = 'neutral' | 'income' | 'expense' | 'info';

interface StatCardProps {
    label: string;
    value: string;
    icon: IconName;
    tone?: Tone;
    /** Line under the value */
    hint?: string;
    /** Percent change. `goodWhen` decides the color: less spending is good. */
    change?: number | null;
    goodWhen?: 'up' | 'down';
    action?: React.ReactNode;
}

const TONES: Record<Tone, { value: string; icon: string }> = {
    neutral: { value: 'text-ink', icon: 'bg-brand/15 text-accent' },
    income: { value: 'text-accent', icon: 'bg-brand/15 text-accent' },
    expense: { value: 'text-danger', icon: 'bg-danger/10 text-danger' },
    info: { value: 'text-ink', icon: 'bg-info/10 text-info' },
};

export function StatCard({ label, value, icon, tone = 'neutral', hint, change, goodWhen = 'up', action }: StatCardProps) {
    const Icon = Icons[icon];
    const isGood = change != null && (goodWhen === 'up' ? change >= 0 : change <= 0);

    return (
        <div className="h-full min-w-0 rounded-2xl bg-card border border-line p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                <span className="flex items-center gap-1 text-xs sm:text-sm text-muted">{label}{action}</span>
                <span className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[tone].icon}`}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </span>
            </div>
            <p className={`text-lg sm:text-2xl font-bold tabular-nums break-words ${TONES[tone].value}`}>{value}</p>
            {(hint || change != null) && <p className="mt-1 text-xs text-subtle">
                {change != null && (
                    <span className={`font-semibold ${isGood ? 'text-accent' : 'text-danger'}`}>
                        {change > 0 ? '+' : ''}{change.toFixed(1)}%{' '}
                    </span>
                )}
                {hint}
            </p>}
        </div>
    );
}
