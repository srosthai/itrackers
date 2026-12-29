// Loads one transaction, and edits or deletes it

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { forgetTransactionList, getListedTransaction, type Transaction } from './useTransactions';

type Status = 'loading' | 'ready' | 'missing' | 'error';

export function useTransaction(id: string) {
    const [transaction, setTransaction] = useState<Transaction | null>(() => getListedTransaction(id));
    const [status, setStatus] = useState<Status>(transaction ? 'ready' : 'loading');
    const [attempt, setAttempt] = useState(0);
    const loading = useRef<AbortController | null>(null);
    const url = `/api/transactions/${encodeURIComponent(id)}`;

    useEffect(() => {
        const controller = new AbortController();
        loading.current = controller;

        fetch(url, { signal: controller.signal })
            .then(async (response) => {
                // Someone else's transaction looks the same as one that doesn't exist
                if (response.status === 404 || response.status === 403) {
                    setStatus('missing');
                    return;
                }
                if (!response.ok) throw new Error('Failed to fetch transaction');
                setTransaction((await response.json()).transaction);
                setStatus('ready');
            })
            .catch((error) => {
                // Keep showing the copy from the list if refreshing it fails
                if (error.name !== 'AbortError') setStatus((s) => (s === 'ready' ? s : 'error'));
            });

        return () => controller.abort();
    }, [url, attempt]);

    const retry = useCallback(() => {
        setStatus('loading');
        setAttempt((n) => n + 1);
    }, []);

    const update = async (data: Partial<Transaction>): Promise<boolean> => {
        // A slower load must not bring the old values back
        loading.current?.abort();
        try {
            const response = await fetch(url, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) return false;
            setTransaction((await response.json()).transaction);
            forgetTransactionList();
            return true;
        } catch {
            return false;
        }
    };

    const remove = async (): Promise<boolean> => {
        loading.current?.abort();
        try {
            const response = await fetch(url, { method: 'DELETE' });
            if (response.ok) forgetTransactionList();
            return response.ok;
        } catch {
            return false;
        }
    };

    return { transaction, status, retry, update, remove };
}
