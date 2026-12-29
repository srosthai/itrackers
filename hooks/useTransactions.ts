// =====================================================
// USE TRANSACTIONS HOOK
// 
// Fetches and manages transaction list with filtering
// =====================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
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

export function useTransactions(): UseTransactionsReturn {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [filters, setFilters] = useState<TransactionFilters>({});

    const fetchTransactions = useCallback(async () => {
        setIsLoading(true);
        try {
            // Build query params
            const params = new URLSearchParams();
            if (filters.categoryId) params.append('categoryId', filters.categoryId);
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            if (filters.type) params.append('type', filters.type);

            const res = await fetch(`/api/transactions?${params.toString()}`);
            if (!res.ok) throw new Error('Failed to fetch transactions');

            const data = await res.json();
            setTransactions(data.transactions || []);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setIsLoading(false);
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
