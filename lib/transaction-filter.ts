// Search and category filtering, and the totals for whatever is shown

/** Category filter value for transactions whose category is empty or was deleted */
export const UNCATEGORIZED = 'none';

interface FilterableTransaction {
    type: 'income' | 'expense';
    amount: number | string;
    categoryId?: string;
    note?: string;
}

interface FilterableCategory {
    categoryId: string;
    parentCategoryId?: string;
}

interface ListFilters {
    search?: string;
    categoryId?: string;
    /** Leave out transactions in the category's subcategories */
    isExactCategory?: boolean;
}

export function filterTransactions<T extends FilterableTransaction>(
    transactions: T[],
    { search, categoryId, isExactCategory }: ListFilters,
    categories: FilterableCategory[],
): T[] {
    const parents = new Map(categories.map((c) => [c.categoryId, c.parentCategoryId]));
    const text = search?.trim().toLowerCase();

    return transactions.filter((tx) => {
        const id = tx.categoryId ?? '';
        if (categoryId === UNCATEGORIZED) {
            if (parents.has(id)) return false;
        } else if (categoryId && id !== categoryId && (isExactCategory || parents.get(id) !== categoryId)) {
            return false;
        }
        return !text || !!tx.note?.toLowerCase().includes(text) || String(tx.amount).includes(text);
    });
}

export function summarizeTransactions(transactions: Pick<FilterableTransaction, 'type' | 'amount'>[]) {
    let income = 0;
    let expense = 0;
    let largest = 0;
    for (const { type, amount } of transactions) {
        // Whole cents, so long lists don't pick up rounding errors
        const cents = Math.round((Number(amount) || 0) * 100);
        if (type === 'income') income += cents;
        else expense += cents;
        largest = Math.max(largest, cents);
    }
    const count = transactions.length;
    return {
        count,
        income: income / 100,
        expense: expense / 100,
        net: (income - expense) / 100,
        largest: largest / 100,
        average: count ? Math.round((income + expense) / count) / 100 : 0,
    };
}
