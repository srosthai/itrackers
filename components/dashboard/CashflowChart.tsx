// =====================================================
// CASH FLOW CHART
//
// Income and expense bars with a money axis and tooltip.
// Drawn at the container's real size, so bars and text
// never stretch.
// =====================================================

'use client';

import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import type { CashflowPoint } from '@/lib/dashboard';

interface CashflowChartProps {
    data: CashflowPoint[];
    /** Short axis label, and full label for the tooltip */
    formatLabel: (key: string, long?: boolean) => string;
    labels: { income: string; expense: string; net: string; empty: string };
}

const PADDING = { top: 12, right: 4, bottom: 26, left: 46 };
const TICKS = 4;

/** Round up to a tidy axis maximum: 1, 2, 2.5, 5 or 10 times a power of ten. */
function getAxisMax(value: number): number {
    if (value <= 0) return TICKS;
    const step = value / TICKS;
    const magnitude = 10 ** Math.floor(Math.log10(step));
    const nice = [1, 2, 2.5, 5, 10].find((n) => n * magnitude >= step) ?? 10;
    return nice * magnitude * TICKS;
}

const formatTick = (value: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(value);

export function CashflowChart({ data, formatLabel, labels }: CashflowChartProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
    const [active, setActive] = useState<number | null>(null);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => setSize({
            width: Math.floor(entry.contentRect.width),
            height: Math.floor(entry.contentRect.height),
        }));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const isEmpty = data.every((p) => p.income === 0 && p.expense === 0);
    const max = getAxisMax(Math.max(...data.map((p) => Math.max(p.income, p.expense))));
    const plotWidth = Math.max(0, width - PADDING.left - PADDING.right);
    const plotHeight = height - PADDING.top - PADDING.bottom;
    const slot = plotWidth / data.length;
    const barWidth = Math.max(2, Math.min(18, slot * 0.36));
    const baseline = PADDING.top + plotHeight;
    const toHeight = (value: number) => (value / max) * plotHeight;
    const labelEvery = Math.max(1, Math.ceil(44 / Math.max(slot, 1)));
    const point = active === null ? null : data[active];

    const moveTo = (clientX: number, element: Element) => {
        const x = clientX - element.getBoundingClientRect().left - PADDING.left;
        const index = Math.floor(x / slot);
        setActive(index >= 0 && index < data.length ? index : null);
    };

    return (
        <div ref={containerRef} className="relative w-full flex-1 min-h-65">
            {isEmpty ? (
                <p className="absolute inset-0 flex items-center justify-center text-sm text-subtle">{labels.empty}</p>
            ) : width > 0 && (
                <svg
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label={`${labels.income} ${formatCurrency(data.reduce((s, p) => s + p.income, 0))}, ${labels.expense} ${formatCurrency(data.reduce((s, p) => s + p.expense, 0))}`}
                    onPointerMove={(e) => moveTo(e.clientX, e.currentTarget)}
                    onPointerDown={(e) => moveTo(e.clientX, e.currentTarget)}
                    onPointerLeave={(e) => {
                        // A tap keeps the tooltip open on touch screens
                        if (e.pointerType === 'mouse') setActive(null);
                    }}
                    className="absolute inset-0 touch-pan-y print:w-full print:h-full"
                >
                    {Array.from({ length: TICKS + 1 }, (_, i) => {
                        const y = baseline - (i / TICKS) * plotHeight;
                        return (
                            <g key={i}>
                                <line x1={PADDING.left} x2={width - PADDING.right} y1={y} y2={y} className="stroke-line" strokeDasharray={i === 0 ? undefined : '3 4'} />
                                <text x={PADDING.left - 8} y={y + 4} textAnchor="end" className="fill-subtle text-[11px] tabular-nums">
                                    {formatTick((i / TICKS) * max)}
                                </text>
                            </g>
                        );
                    })}

                    {active !== null && (
                        <rect x={PADDING.left + active * slot} y={PADDING.top} width={slot} height={plotHeight} rx={6} className="fill-ink/5" />
                    )}

                    {data.map((p, i) => {
                        const center = PADDING.left + (i + 0.5) * slot;
                        return (
                            <g key={p.key}>
                                {p.income > 0 && (
                                    <rect x={center - barWidth - 0.5} y={baseline - toHeight(p.income)} width={barWidth} height={toHeight(p.income)} rx={Math.min(4, barWidth / 2)} className="fill-brand animate-bar" style={{ '--i': i } as React.CSSProperties} />
                                )}
                                {p.expense > 0 && (
                                    <rect x={center + 0.5} y={baseline - toHeight(p.expense)} width={barWidth} height={toHeight(p.expense)} rx={Math.min(4, barWidth / 2)} className="fill-danger animate-bar" style={{ '--i': i } as React.CSSProperties} />
                                )}
                                {i % labelEvery === 0 && (
                                    <text x={center} y={height - 8} textAnchor="middle" className="fill-subtle text-[11px]">
                                        {formatLabel(p.key)}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>
            )}

            {point && active !== null && !isEmpty && (
                <div
                    className="absolute top-0 z-10 w-40 px-3 py-2 rounded-xl bg-card border border-line-strong shadow-lg text-xs pointer-events-none"
                    style={{ left: Math.max(0, Math.min(width - 160, PADDING.left + (active + 0.5) * slot - 80)) }}
                >
                    <p className="font-semibold text-ink mb-1">{formatLabel(point.key, true)}</p>
                    <p className="flex justify-between gap-2 text-muted">{labels.income}<span className="text-accent font-medium tabular-nums">{formatCurrency(point.income)}</span></p>
                    <p className="flex justify-between gap-2 text-muted">{labels.expense}<span className="text-danger font-medium tabular-nums">{formatCurrency(point.expense)}</span></p>
                    <p className="flex justify-between gap-2 text-muted">{labels.net}<span className="text-ink font-medium tabular-nums">{formatCurrency(point.income - point.expense)}</span></p>
                </div>
            )}
        </div>
    );
}
