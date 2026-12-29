// Totals shown on the public landing page. Real counts only, no personal data.

import { countIds, SHEETS } from './sheets';

export async function getPublicStats(): Promise<{ users: number; transactions: number } | null> {
    try {
        const [users, transactions] = await Promise.all([countIds(SHEETS.USERS), countIds(SHEETS.TRANSACTIONS)]);
        return { users, transactions };
    } catch (error) {
        // The page still works without the numbers
        console.error('Could not load public stats:', error instanceof Error ? error.message : error);
        return null;
    }
}
