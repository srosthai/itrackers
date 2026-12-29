// =====================================================
// USE DASHBOARD HOOK
//
// Fetches and manages dashboard data
// =====================================================

'use client';

import { useCallback, useEffect, useState } from 'react';
import { toISODate } from '@/lib/date';
import { forgetPageCache, pageCache } from './pageCache';
import type { CategoryTotal, DashboardData } from '@/lib/dashboard';

export interface RecentTransaction {
    transactionId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    categoryId: string;
    categoryName: string | null;
    note: string;
}

/** The name is null for transactions without a category */
export type NamedCategoryTotal = CategoryTotal & { name: string | null };

export interface DashboardResponse {
    stats: DashboardData['stats'];
    cashflow: DashboardData['cashflow'];
    spendByCategory: NamedCategoryTotal[];
    incomeByCategory: NamedCategoryTotal[];
    recentTransactions: RecentTransaction[];
}

export function useDashboard() {
    const [month, setMonth] = useState(() => toISODate(new Date()).slice(0, 7));
    const [data, setData] = useState<DashboardResponse | null>(() => pageCache.dashboard.get(month) ?? null);
    const [hasError, setHasError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetch(`/api/dashboard/stats?month=${month}&today=${toISODate(new Date())}`, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error('Failed to fetch dashboard data');
                return response.json();
            })
            .then((result: DashboardResponse) => {
                pageCache.dashboard.set(month, result);
                setData(result);
                setHasError(false);
            })
            .catch((error) => {
                if (error.name === 'AbortError') return;
                // Never leave old totals on screen, e.g. after signing out in another tab
                forgetPageCache();
                setData(null);
                setHasError(true);
            });

        // Ignore a slow answer for a month the user already left
        return () => controller.abort();
    }, [month, attempt]);

    const changeMonth = useCallback((next: string) => {
        setData(pageCache.dashboard.get(next) ?? null);
        setHasError(false);
        setMonth(next);
    }, []);

    const retry = useCallback(() => {
        setHasError(false);
        setAttempt((n) => n + 1);
    }, []);

    return { data, month, hasError, changeMonth, retry };
}
