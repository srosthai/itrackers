// Last loaded data for Home and Report. Pages show it at once and refresh it quietly.
// Kept in memory only: signing in or out reloads the page, which clears it.

import type { ReportTransaction } from '@/lib/report';
import type { DashboardResponse } from './useDashboard';

export const pageCache = {
    dashboard: new Map<string, DashboardResponse>(),
    report: null as ReportTransaction[] | null,
};

/** Call after changing transactions or categories, so old totals are never shown. */
export function forgetPageCache() {
    pageCache.dashboard.clear();
    pageCache.report = null;
}
