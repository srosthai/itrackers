// POST /api/uploads - Get a signed URL to upload one file

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getFileError } from '@/lib/attachments';
import { createUpload, isStorageConfigured } from '@/lib/storage';

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json().catch(() => null);
        const kind = body?.kind;
        if (kind !== 'receipt' && kind !== 'avatar') {
            return NextResponse.json({ error: 'Invalid upload kind' }, { status: 400 });
        }

        const fileError = getFileError(kind, { size: body.size, type: body.type });
        if (fileError) {
            return NextResponse.json(
                { error: fileError === 'type' ? 'File type is not allowed' : 'File must be 10 MB or smaller' },
                { status: 400 },
            );
        }

        if (!isStorageConfigured()) {
            return NextResponse.json({ error: 'File storage is not set up yet' }, { status: 503 });
        }

        return NextResponse.json(await createUpload(session.user.id, kind, { size: body.size, type: body.type }));
    } catch (error) {
        console.error('Error creating upload:', error);
        return NextResponse.json({ error: 'Failed to start upload' }, { status: 500 });
    }
}
