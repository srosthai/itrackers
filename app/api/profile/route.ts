// PATCH /api/profile - Update the current user's name and photo

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getFileError, isOwnedKey } from '@/lib/attachments';
import { getRowById, updateRow, SHEETS } from '@/lib/sheets';
import { deleteFiles, getStoredFile } from '@/lib/storage';

const FILES_PATH = '/api/files/';
const MAX_NAME_LENGTH = 80;

interface UserRow {
    userId: string;
    name: string;
    imageUrl: string;
    [key: string]: unknown;
}

export async function PATCH(request: NextRequest) {
    try {
        const session = await auth();
        const userId = session?.user?.id;
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json().catch(() => null);
        const updates: Partial<UserRow> = {};

        if (body?.name !== undefined) {
            const name = typeof body.name === 'string' ? body.name.trim() : '';
            if (!name || name.length > MAX_NAME_LENGTH) {
                return NextResponse.json({ error: `Name must be 1 to ${MAX_NAME_LENGTH} characters` }, { status: 400 });
            }
            updates.name = name;
        }

        // null removes the photo
        if (body?.imageKey === null) {
            updates.imageUrl = '';
        } else if (body?.imageKey !== undefined) {
            const file = isOwnedKey(body.imageKey, userId, 'avatar') ? await getStoredFile(body.imageKey) : null;
            if (!file || getFileError('avatar', file)) {
                return NextResponse.json({ error: 'Photo is missing or not allowed' }, { status: 400 });
            }
            updates.imageUrl = FILES_PATH + body.imageKey;
        }

        if (Object.keys(updates).length === 0) {
            return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
        }

        const user = await getRowById<UserRow>(SHEETS.USERS, 'userId', userId);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const updated = await updateRow<UserRow>(SHEETS.USERS, 'userId', userId, updates);
        if (!updated) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const oldKey = user.imageUrl?.startsWith(FILES_PATH) ? user.imageUrl.slice(FILES_PATH.length) : null;
        if (updates.imageUrl !== undefined && updates.imageUrl !== user.imageUrl && isOwnedKey(oldKey, userId, 'avatar')) {
            await deleteFiles([oldKey]);
        }

        return NextResponse.json({ success: true, user: { name: updated.name, image: updated.imageUrl || null } });
    } catch (error) {
        console.error('Error updating profile:', error);
        return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }
}
