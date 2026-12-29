// GET /api/files/[...key] - Open one of the current user's files

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isOwnedKey } from '@/lib/attachments';
import { createDownloadUrl, isStorageConfigured } from '@/lib/storage';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const key = (await params).key.join('/');
        // Same answer for "not yours" and "doesn't exist"
        if (!isOwnedKey(key, session.user.id) || !isStorageConfigured()) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        const response = NextResponse.redirect(await createDownloadUrl(key), 302);
        // Shorter than the signed URL's own lifetime
        response.headers.set('Cache-Control', 'private, max-age=240');
        return response;
    } catch (error) {
        console.error('Error opening file:', error);
        return NextResponse.json({ error: 'Failed to open file' }, { status: 500 });
    }
}
