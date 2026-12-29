// Share of spending per category: a ring plus a readable list

import { formatCurrency } from '@/lib/utils';

export interface DonutSlice {
    name: string;
    amount: number;
}

interface CategoryDonutProps {
    slices: DonutSlice[];
    totalLabel: string;
    otherLabel: string;
    emptyLabel: string;
}

const COLORS = ['#22c55e', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899', '#94a3b8'];
const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CategoryDonut({ slices, totalLabel, otherLabel, emptyLabel }: CategoryDonutProps) {
    const total = slices.reduce((sum, s) => sum + s.amount, 0);
    if (total <= 0) {
        return <p className="min-h-56 flex items-center justify-center text-sm text-subtle">{emptyLabel}</p>;
    }

    // Five biggest, with the rest combined so the ring stays readable
    const shown = slices.length > COLORS.length
        ? [...slices.slice(0, COLORS.length - 1), { name: otherLabel, amount: slices.slice(COLORS.length - 1).reduce((sum, s) => sum + s.amount, 0) }]
        : slices;
    const arcs = shown.map((slice, i) => ({
        ...slice,
        share: slice.amount / total,
        offset: shown.slice(0, i).reduce((sum, s) => sum + s.amount, 0) / total,
    }));

    return (
        <div className="flex flex-col sm:flex-row xl:flex-col items-center gap-5">
            <div className="relative w-44 h-44 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                    {arcs.map((arc, i) => (
                        <circle
                            key={i}
                            cx="50"
                            cy="50"
                            r={RADIUS}
                            fill="none"
                            stroke={COLORS[i]}
                            strokeWidth="11"
                            strokeDasharray={`${Math.max(0.5, arc.share * CIRCUMFERENCE - (arcs.length > 1 ? 1 : 0))} ${CIRCUMFERENCE}`}
                            strokeDashoffset={-arc.offset * CIRCUMFERENCE}
                        />
                    ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-subtle">{totalLabel}</span>
                    <span className="text-lg font-bold text-ink tabular-nums">{formatCurrency(total)}</span>
                </div>
            </div>
            <ul className="w-full space-y-2.5">
                {arcs.map((arc, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i] }} />
                        <span className="flex-1 min-w-0 truncate text-soft">{arc.name}</span>
                        <span className="text-xs text-subtle tabular-nums">{Math.round(arc.share * 100)}%</span>
                        <span className="font-medium text-ink tabular-nums">{formatCurrency(arc.amount)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
