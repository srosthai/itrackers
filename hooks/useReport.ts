// Loads every transaction once, so changing the report's dates is instant

'use client';

import { useCallback, useEffect, useState } from 'react';
import { forgetPageCache, pageCache } from './pageCache';
import type { ReportTransaction } from '@/lib/report';

export function useReport() {
    const [transactions, setTransactions] = useState<ReportTransaction[] | null>(pageCache.report);
    const [hasError, setHasError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetch('/api/transactions', { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error('Failed to fetch transactions');
                return response.json();
            })
            .then((result) => {
                pageCache.report = result.transactions ?? [];
                setTransactions(pageCache.report);
            })
            .catch((error) => {
                if (error.name === 'AbortError') return;
                // Never leave old totals on screen, e.g. after signing out in another tab
                forgetPageCache();
                setTransactions(null);
                setHasError(true);
            });

        return () => controller.abort();
    }, [attempt]);

    const retry = useCallback(() => {
        setHasError(false);
        setAttempt((n) => n + 1);
    }, []);

    return { transactions, hasError, retry };
}
