// Validation for creating and editing transactions. Both routes use it,
// so an edit can't store something a create would reject.

import { isISODate } from './date.ts';

const MAX_AMOUNT = 999999999.99;
const CURRENCIES = ['USD', 'KHR'];
const MAX_NOTE_LENGTH = 500;
const MAX_TAGS_LENGTH = 200;

export interface TransactionInput {
    type?: 'income' | 'expense';
    date?: string;
    amount?: number;
    currency?: string;
    categoryId?: string;
    note?: string;
    tags?: string;
}

type Result = { data: TransactionInput; error?: undefined } | { error: string; data?: undefined };

/** Someone may format the sheet's amount column, so "$1,234.50" can come back instead of 1234.5. */
export function cleanSheetAmount(value: unknown): unknown {
    return typeof value === 'string' ? value.replace(/[^\d.-]/g, '') : value;
}

export function parseTransactionInput(body: unknown, { partial = false } = {}): Result {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Invalid request body' };
    const input = body as Record<string, unknown>;
    const data: TransactionInput = {};

    if (!partial || input.type !== undefined) {
        if (input.type !== 'income' && input.type !== 'expense') return { error: 'Type must be "income" or "expense"' };
        data.type = input.type;
    }

    if (!partial || input.amount !== undefined) {
        const isNumeric = typeof input.amount === 'number' || (typeof input.amount === 'string' && input.amount.trim() !== '');
        const amount = isNumeric ? Math.round(Number(input.amount) * 100) / 100 : NaN;
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
            return { error: `Amount must be between 0.01 and ${MAX_AMOUNT}` };
        }
        data.amount = amount;
    }

    if (!partial || input.date !== undefined) {
        if (!isISODate(input.date)) return { error: 'Date must be a real date in YYYY-MM-DD format' };
        data.date = input.date;
    }

    if (input.currency !== undefined) {
        if (!CURRENCIES.includes(input.currency as string)) return { error: 'Unsupported currency' };
        data.currency = input.currency as string;
    }

    if (input.categoryId !== undefined) data.categoryId = String(input.categoryId ?? '').slice(0, 100);
    if (input.note !== undefined) data.note = String(input.note ?? '').trim().slice(0, MAX_NOTE_LENGTH);
    if (input.tags !== undefined) {
        const tags = Array.isArray(input.tags) ? input.tags.join(',') : String(input.tags ?? '');
        data.tags = tags.trim().slice(0, MAX_TAGS_LENGTH);
    }

    return { data };
}
