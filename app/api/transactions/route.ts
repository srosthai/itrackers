// =====================================================
// TRANSACTIONS API
//
// GET    /api/transactions      - Get transactions (with filters)
// POST   /api/transactions      - Create new transaction
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRowsWhere, addRow, SHEETS } from '@/lib/sheets';
import { generateId } from '@/lib/utils';
import { isISODate } from '@/lib/date';
import { parseAttachments } from '@/lib/attachments';
import { resolveAttachments } from '@/lib/storage';
import { parseTransactionInput } from '@/lib/transaction-input';

export interface Transaction {
    [key: string]: unknown;
    transactionId: string;
    userId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    currency: string;
    categoryId?: string;
    note?: string;
    tags?: string;
    receiptUrl?: string;
    createdAt: string;
    updatedAt: string;
}

// GET - List transactions filterable by date range, category
export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const searchParams = request.nextUrl.searchParams;
        const categoryId = searchParams.get('categoryId');
        const type = searchParams.get('type');
        const fromDate = searchParams.get('startDate');
        const toDate = searchParams.get('endDate');

        // Validate type filter if provided
        if (type && type !== 'income' && type !== 'expense') {
            return NextResponse.json({ error: 'Invalid type filter' }, { status: 400 });
        }

        const allTransactions = await getRowsWhere<Transaction>(SHEETS.TRANSACTIONS, {
            userId: session.user.id,
        });

        // A row without a date (edited by hand in the sheet) can't be placed in any list
        let filtered = allTransactions.filter(t => t.date);

        if (categoryId) filtered = filtered.filter(t => t.categoryId === categoryId);
        if (type) filtered = filtered.filter(t => t.type === type);

        if (isISODate(fromDate)) {
            filtered = filtered.filter(t => new Date(t.date) >= new Date(fromDate));
        }
        if (isISODate(toDate)) {
            filtered = filtered.filter(t => new Date(t.date) <= new Date(toDate));
        }

        // Sort by date desc
        filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return NextResponse.json({
            transactions: filtered.map((tx) => ({ ...tx, attachments: parseAttachments(tx.receiptUrl) })),
        });
    } catch (error) {
        console.error('Error fetching transactions:', error);
        return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
    }
}

// POST - Create transaction
export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json().catch(() => null);
        const { data, error } = parseTransactionInput(body);
        if (error !== undefined) {
            return NextResponse.json({ error }, { status: 400 });
        }

        const files = await resolveAttachments(body.attachments ?? [], session.user.id);
        if ('error' in files) {
            return NextResponse.json({ error: files.error }, { status: 400 });
        }

        const now = new Date().toISOString();
        const transaction: Transaction = {
            transactionId: generateId('tx'),
            userId: session.user.id,
            type: data.type!,
            date: data.date!,
            amount: data.amount!,
            currency: data.currency ?? 'USD',
            categoryId: data.categoryId || undefined,
            note: data.note ?? '',
            tags: data.tags ?? '',
            receiptUrl: files.attachments.length > 0 ? JSON.stringify(files.attachments) : '',
            createdAt: now,
            updatedAt: now,
        };

        await addRow(SHEETS.TRANSACTIONS, transaction);

        return NextResponse.json({ success: true, transaction: { ...transaction, attachments: files.attachments } }, { status: 201 });
    } catch (error) {
        console.error('Error creating transaction:', error);
        return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
    }
}
