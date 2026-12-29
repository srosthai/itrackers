// POST /api/auth/reset-password - Set a new password using an emailed link

import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getPasswordError } from '@/lib/password';
import { clearRateLimit, getClientIp, isRateLimited } from '@/lib/rate-limit';
import { getResetTokenUserId, verifyResetToken } from '@/lib/reset-token';
import { getRowById, updateRow, SHEETS } from '@/lib/sheets';

interface UserRow {
    userId: string;
    email: string;
    passwordHash: string | null;
    [key: string]: unknown;
}

export async function POST(request: NextRequest) {
    try {
        if (await isRateLimited('reset-ip', getClientIp(request.headers), 20, 900)) {
            return NextResponse.json({ error: 'Too many attempts. Please try again in 15 minutes.' }, { status: 429 });
        }

        const body = await request.json().catch(() => null);
        const passwordError = getPasswordError(body?.password);
        if (passwordError) {
            return NextResponse.json({ error: passwordError }, { status: 400 });
        }

        const userId = getResetTokenUserId(body?.token);
        const user = userId ? await getRowById<UserRow>(SHEETS.USERS, 'userId', userId) : null;
        if (!user || !verifyResetToken(body.token, user.passwordHash ?? '')) {
            return NextResponse.json({ error: 'This link has expired or was already used. Please request a new one.' }, { status: 400 });
        }

        const passwordHash = await bcrypt.hash(body.password, 12);
        if (!await updateRow<UserRow>(SHEETS.USERS, 'userId', user.userId, { passwordHash })) {
            throw new Error('User row disappeared during password reset');
        }

        // Someone locked out by failed attempts can sign in right away
        await clearRateLimit('login-email', user.email);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Password reset error:', error);
        return NextResponse.json({ error: 'Could not change your password. Please try again.' }, { status: 500 });
    }
}
