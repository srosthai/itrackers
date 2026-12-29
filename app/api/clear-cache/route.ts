// POST /api/clear-cache - Tell the browser to drop its saved copies of this site's files

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export async function POST() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Only "cache": cookies and settings stay, so the user remains signed in
    return new NextResponse(null, { status: 204, headers: { 'Clear-Site-Data': '"cache"', 'Cache-Control': 'no-store' } });
}
