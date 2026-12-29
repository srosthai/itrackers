// =====================================================
// USE TRANSACTIONS HOOK
// 
// Fetches and manages transaction list with filtering
// =====================================================

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Attachment } from '@/lib/attachments';

export interface Transaction {
    transactionId: string;
    userId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    currency: string;
    categoryId?: string;
    note?: string;
    tags?: string;
    attachments?: Attachment[];
    createdAt?: string;
    updatedAt?: string;
}

interface TransactionsStats {
    totalIncome: number;
    totalExpense: number;
}

export interface TransactionFilters {
    type?: string;
    categoryId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    period?: string; // 'today' | 'week' | 'month' | 'year' | 'custom'
}

interface UseTransactionsReturn {
    // Data
    transactions: Transaction[];
    stats: TransactionsStats;

    // State
    isLoading: boolean;
    error: string | null;
    filters: TransactionFilters;

    // Actions
    setFilters: (filters: TransactionFilters | ((prev: TransactionFilters) => TransactionFilters)) => void;
    refresh: () => Promise<void>;
    addTransaction: (data: Partial<Transaction>) => Promise<boolean>;
    updateTransaction: (id: string, data: Partial<Transaction>) => Promise<boolean>;
    deleteTransaction: (id: string) => Promise<boolean>;

    // Transactions keyed by day (YYYY-MM-DD), newest first
    groupedTransactions: Record<string, Transaction[]>;
}

// Kept while the app is open, so coming back from a transaction's page shows the
// same filters and list at once. Signing in or out reloads the page, which clears it.
let lastFilters: TransactionFilters = {};
let lastTransactions: Transaction[] | null = null;
// Only the newest request may change the list; slower, older answers are ignored
let latestRequest = 0;

/** Call after changing a transaction elsewhere, so the old list isn't shown again. */
export function forgetTransactionList() {
    lastTransactions = null;
    latestRequest++;
}

/** A transaction from the last loaded list, to show while its page loads. */
export function getListedTransaction(id: string): Transaction | null {
    return lastTransactions?.find((tx) => tx.transactionId === id) ?? null;
}

export function useTransactions(): UseTransactionsReturn {
    const [transactions, setTransactions] = useState<Transaction[]>(lastTransactions ?? []);
    const [isLoading, setIsLoading] = useState(!lastTransactions);
    const isShowingLastList = useRef(!!lastTransactions);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [filters, setFilters] = useState<TransactionFilters>(lastFilters);

    useEffect(() => {
        lastFilters = filters;
    }, [filters]);

    const fetchTransactions = useCallback(async () => {
        // The first load after coming back refreshes quietly behind the last list
        if (!isShowingLastList.current) setIsLoading(true);
        isShowingLastList.current = false;
        const request = ++latestRequest;
        try {
            // Build query params
            const params = new URLSearchParams();
            if (filters.categoryId) params.append('categoryId', filters.categoryId);
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            if (filters.type) params.append('type', filters.type);

            const res = await fetch(`/api/transactions?${params.toString()}`);
            if (request !== latestRequest) return;
            if (!res.ok) {
                lastTransactions = null;
                throw new Error('Failed to fetch transactions');
            }

            const data = await res.json();
            if (request !== latestRequest) return;
            setTransactions(data.transactions || []);
            lastTransactions = data.transactions || [];
            setError(null);
        } catch (err) {
            if (request !== latestRequest) return;
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            if (request === latestRequest) setIsLoading(false);
        }
    }, [filters.categoryId, filters.startDate, filters.endDate, filters.type]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    const addTransaction = async (data: Partial<Transaction>) => {
        try {
            const res = await fetch('/api/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) throw new Error('Failed to create transaction');
            await fetchTransactions(); // Refresh list
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    const updateTransaction = async (id: string, data: Partial<Transaction>) => {
        try {
            const res = await fetch(`/api/transactions/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) throw new Error('Failed to update transaction');
            await fetchTransactions();
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    const deleteTransaction = async (id: string) => {
        try {
            const res = await fetch(`/api/transactions/${id}`, {
                method: 'DELETE',
            });
            if (!res.ok) {
                throw new Error('Failed to delete transaction');
            }
            await fetchTransactions();
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    // Derived state: Stats
    const stats = transactions.reduce(
        (acc, t) => {
            if (t.type === 'income') acc.totalIncome += Number(t.amount);
            if (t.type === 'expense') acc.totalExpense += Number(t.amount);
            return acc;
        },
        { totalIncome: 0, totalExpense: 0 }
    );

    const groupedTransactions = transactions
        .filter(t => {
            if (!filters.search) return true;
            const search = filters.search.toLowerCase();
            return t.note?.toLowerCase().includes(search) || t.amount.toString().includes(search);
        })
        .reduce((groups, t) => {
            const key = t.date.slice(0, 10);
            if (!groups[key]) groups[key] = [];
            groups[key].push(t);
            return groups;
        }, {} as Record<string, Transaction[]>);

    return {
        transactions,
        stats,
        isLoading,
        error,
        filters,
        setFilters,
        refresh: fetchTransactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        groupedTransactions,
    };
}
