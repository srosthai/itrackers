// =====================================================
// DASHBOARD STATS API
//
// GET /api/dashboard/stats?month=YYYY-MM&today=YYYY-MM-DD
// `today` is the user's local date; the server runs in UTC.
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { buildDashboard, type CategoryTotal } from '@/lib/dashboard';
import { isISODate, toISODate } from '@/lib/date';
import { getAllRows, getRowsWhere, SHEETS } from '@/lib/sheets';

interface Transaction {
    [key: string]: unknown;
    transactionId: string;
    userId: string;
    type: 'income' | 'expense';
    date: string;
    amount: number;
    categoryId: string;
    note: string;
}

interface Category {
    [key: string]: unknown;
    categoryId: string;
    userId: string;
    name: string;
}

const RECENT_LIMIT = 8;

export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        const userId = session?.user?.id;
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = request.nextUrl;
        const todayParam = searchParams.get('today');
        const today = isISODate(todayParam) ? todayParam : toISODate(new Date());
        const month = searchParams.get('month') || today.slice(0, 7);
        if (!isISODate(`${month}-01`)) {
            return NextResponse.json({ error: 'Month must be in YYYY-MM format' }, { status: 400 });
        }

        const [rows, categories] = await Promise.all([
            getRowsWhere<Transaction>(SHEETS.TRANSACTIONS, { userId }),
            getAllRows<Category>(SHEETS.CATEGORIES),
        ]);
        const transactions = rows.filter((tx) => tx.date);

        const names = new Map(
            categories.filter((c) => c.userId === userId || c.userId === 'global').map((c) => [c.categoryId, c.name]),
        );
        const { stats, cashflow, spendByCategory, incomeByCategory } = buildDashboard(
            // Deleted categories are counted together as uncategorized
            transactions.map((tx) => ({ ...tx, categoryId: names.has(tx.categoryId) ? tx.categoryId : '' })),
            month,
            today,
        );

        const addName = (c: CategoryTotal) => ({ ...c, name: names.get(c.categoryId) ?? null });

        return NextResponse.json({
            month,
            stats,
            cashflow,
            spendByCategory: spendByCategory.map(addName),
            incomeByCategory: incomeByCategory.map(addName),
            recentTransactions: transactions
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, RECENT_LIMIT)
                .map(({ transactionId, type, date, amount, categoryId, note }) => ({
                    transactionId, type, date, amount: Number(amount), categoryId, note,
                    categoryName: names.get(categoryId) ?? null,
                })),
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        return NextResponse.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
    }
}
