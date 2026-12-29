// Share of spending per category: a ring plus a readable list. Both open the category's transactions.

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icons } from '@/components/ui/Icons';
import { formatCurrency } from '@/lib/utils';

export interface DonutSlice {
    name: string;
    amount: number;
    /** Without it the slice is display only, as on the landing page */
    href?: string;
}

interface CategoryDonutProps {
    slices: DonutSlice[];
    totalLabel: string;
    otherLabel: string;
    /** Where the combined "other" slice leads */
    otherHref?: string;
    emptyLabel: string;
}

const COLORS = ['#22c55e', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899', '#94a3b8'];
const RADIUS = 42;
/** Space between slices, as a share of the ring */
const GAP = 0.004;

/** Part of the ring, as two arcs so that a full circle also works. */
function arcPath(offset: number, share: number) {
    const point = (position: number) => {
        const angle = position * 2 * Math.PI;
        return `${(50 + RADIUS * Math.cos(angle)).toFixed(3)} ${(50 + RADIUS * Math.sin(angle)).toFixed(3)}`;
    };
    const arcTo = (position: number) => `A ${RADIUS} ${RADIUS} 0 0 1 ${point(position)}`;
    return `M ${point(offset)} ${arcTo(offset + share / 2)} ${arcTo(offset + share)}`;
}

export function CategoryDonut({ slices, totalLabel, otherLabel, otherHref, emptyLabel }: CategoryDonutProps) {
    const router = useRouter();
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const total = slices.reduce((sum, s) => sum + s.amount, 0);
    if (total <= 0) {
        return <p className="min-h-56 flex items-center justify-center text-sm text-subtle">{emptyLabel}</p>;
    }

    // Five biggest, with the rest combined so the ring stays readable
    const shown = slices.length > COLORS.length
        ? [...slices.slice(0, COLORS.length - 1), { name: otherLabel, href: otherHref, amount: slices.slice(COLORS.length - 1).reduce((sum, s) => sum + s.amount, 0) }]
        : slices;
    const arcs = shown.map((slice, i) => ({
        ...slice,
        share: slice.amount / total,
        offset: shown.slice(0, i).reduce((sum, s) => sum + s.amount, 0) / total,
    }));

    const active = activeIndex === null ? undefined : arcs[activeIndex];
    const dim = (i: number) => (activeIndex === null || activeIndex === i ? '' : 'opacity-35');

    return (
        <div className="@container" onPointerLeave={() => setActiveIndex(null)}>
            <div className="flex flex-col @sm:flex-row items-center gap-5 @sm:gap-6">
                <div className="relative w-44 h-44 shrink-0">
                    {/* Mouse and touch shortcut; the list below has the same links for keyboards and screen readers */}
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                        {arcs.map((arc, i) => (
                            <path
                                key={i}
                                d={arcPath(arc.offset, Math.max(0.002, arc.share - (arcs.length > 1 ? GAP : 0)))}
                                fill="none"
                                stroke={COLORS[i]}
                                strokeWidth="11"
                                className={`transition-opacity ${arc.href ? 'cursor-pointer' : ''} ${dim(i)}`}
                                onPointerEnter={() => setActiveIndex(i)}
                                onClick={() => arc.href && router.push(arc.href)}
                            />
                        ))}
                    </svg>
                    <div className="absolute inset-0 px-8 flex flex-col items-center justify-center pointer-events-none">
                        <span className="max-w-full truncate text-xs text-subtle">{active?.name ?? totalLabel}</span>
                        <span className="text-lg font-bold text-ink tabular-nums">{formatCurrency(active?.amount ?? total)}</span>
                    </div>
                </div>
                <ul className="w-full min-w-0">
                    {arcs.map((arc, i) => {
                        const content = (
                            <>
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i] }} />
                                <span className="flex-1 min-w-0 truncate text-soft">{arc.name}</span>
                                <span className="text-xs text-subtle tabular-nums">{Math.round(arc.share * 100)}%</span>
                                <span className="font-medium text-ink tabular-nums">{formatCurrency(arc.amount)}</span>
                            </>
                        );
                        return (
                            <li key={i} onPointerEnter={() => setActiveIndex(i)}>
                                {arc.href ? (
                                    <Link
                                        href={arc.href}
                                        onFocus={() => setActiveIndex(i)}
                                        onBlur={() => setActiveIndex(null)}
                                        className="flex items-center gap-2.5 -mx-2 px-2 min-h-10 rounded-lg text-sm hover:bg-surface transition-colors"
                                    >
                                        {content}
                                        <Icons.ChevronRight className="w-4 h-4 text-subtle" />
                                    </Link>
                                ) : <span className="flex items-center gap-2.5 py-1.5 text-sm">{content}</span>}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}
