// =====================================================
// SINGLE TRANSACTION API
// 
// GET    /api/transactions/[id]  - Get transaction by ID
// PATCH  /api/transactions/[id]  - Update transaction
// DELETE /api/transactions/[id]  - Delete transaction
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRowById, updateRow, deleteRow, SHEETS } from '@/lib/sheets';
import { isOwnedKey, parseAttachments, type Attachment } from '@/lib/attachments';
import { deleteFiles, resolveAttachments } from '@/lib/storage';
import { parseTransactionInput } from '@/lib/transaction-input';

interface Transaction {
    [key: string]: unknown;
    transactionId: string;
    userId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    currency: string;
    categoryId: string;
    note: string;
    tags: string;
    receiptUrl: string;
    createdAt: string;
    updatedAt: string;
}

interface RouteParams {
    params: Promise<{ id: string }>;
}

function getOwnedKeys(attachments: Attachment[], userId: string): string[] {
    return attachments.map((a) => a.key).filter((key) => isOwnedKey(key, userId, 'receipt'));
}

// GET - Get single transaction
export async function GET(request: NextRequest, props: RouteParams) {
    try {
        const session = await auth();
        const { id } = await props.params;

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const transaction = await getRowById<Transaction>(SHEETS.TRANSACTIONS, 'transactionId', id);

        if (!transaction) {
            return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
        }

        if (transaction.userId !== session.user.id) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        return NextResponse.json({ transaction: { ...transaction, amount: Number(transaction.amount), attachments: parseAttachments(transaction.receiptUrl) } });
    } catch (error) {
        console.error('Error fetching transaction:', error);
        return NextResponse.json(
            { error: 'Failed to fetch transaction' },
            { status: 500 }
        );
    }
}

// PATCH - Update transaction
export async function PATCH(request: NextRequest, props: RouteParams) {
    try {
        const session = await auth();
        const { id } = await props.params;

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const transaction = await getRowById<Transaction>(SHEETS.TRANSACTIONS, 'transactionId', id);
        if (!transaction) {
            return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
        }
        if (transaction.userId !== session.user.id) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await request.json().catch(() => null);
        const { data, error } = parseTransactionInput(body, { partial: true });
        if (error !== undefined) {
            return NextResponse.json({ error }, { status: 400 });
        }

        const updates: Partial<Transaction> = { ...data };
        const existing = parseAttachments(transaction.receiptUrl);
        let attachments = existing;

        if (body.attachments !== undefined) {
            const files = await resolveAttachments(body.attachments, session.user.id, existing);
            if ('error' in files) {
                return NextResponse.json({ error: files.error }, { status: 400 });
            }
            attachments = files.attachments;
            // Older rows may hold a plain link here; keep it unless files are added
            if (existing.length > 0 || attachments.length > 0) {
                updates.receiptUrl = attachments.length > 0 ? JSON.stringify(attachments) : '';
            }
        }

        const updatedTransaction = await updateRow<Transaction>(
            SHEETS.TRANSACTIONS,
            'transactionId',
            id,
            updates
        );

        if (!updatedTransaction) {
            return NextResponse.json({ error: 'Failed to update row' }, { status: 500 });
        }

        const keptKeys = new Set(attachments.map((a) => a.key));
        await deleteFiles(getOwnedKeys(existing, session.user.id).filter((key) => !keptKeys.has(key)));

        return NextResponse.json({ success: true, transaction: { ...updatedTransaction, amount: Number(updatedTransaction.amount), attachments } });
    } catch (error) {
        console.error('Error updating transaction:', error);
        return NextResponse.json(
            { error: 'Failed to update transaction' },
            { status: 500 }
        );
    }
}

// DELETE - Delete transaction
export async function DELETE(request: NextRequest, props: RouteParams) {
    try {
        const session = await auth();
        const { id } = await props.params;

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const transaction = await getRowById<Transaction>(SHEETS.TRANSACTIONS, 'transactionId', id);

        if (!transaction || transaction.userId !== session.user.id) {
            return NextResponse.json({ error: 'not found or forbidden' }, { status: 404 });
        }

        await deleteRow(SHEETS.TRANSACTIONS, 'transactionId', id);
        await deleteFiles(getOwnedKeys(parseAttachments(transaction.receiptUrl), session.user.id));

        return NextResponse.json({ success: true, message: 'Transaction deleted' });
    } catch (error) {
        console.error('Error deleting transaction:', error);
        return NextResponse.json(
            { error: 'Failed to delete transaction' },
            { status: 500 }
        );
    }
}
