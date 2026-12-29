// Loads every transaction once, so changing the report's dates is instant

'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ReportTransaction } from '@/lib/report';

export function useReport() {
    const [transactions, setTransactions] = useState<ReportTransaction[] | null>(null);
    const [hasError, setHasError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetch('/api/transactions', { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error('Failed to fetch transactions');
                return response.json();
            })
            .then((result) => setTransactions(result.transactions ?? []))
            .catch((error) => {
                if (error.name !== 'AbortError') setHasError(true);
            });

        return () => controller.abort();
    }, [attempt]);

    const retry = useCallback(() => {
        setHasError(false);
        setAttempt((n) => n + 1);
    }, []);

    return { transactions, hasError, retry };
}
