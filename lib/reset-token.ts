// =====================================================
// PASSWORD RESET TOKENS
//
// Signed, so nothing is stored. The signature covers the
// current password hash: once the password changes, every
// earlier link stops working.
// =====================================================

import { createHmac, timingSafeEqual } from 'node:crypto';

export const RESET_EXPIRY_MINUTES = 30;

function sign(userId: string, expires: string, passwordHash: string): string {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) throw new Error('AUTH_SECRET is not configured');
    return createHmac('sha256', secret)
        .update(JSON.stringify(['password-reset', userId, expires, passwordHash]))
        .digest('base64url');
}

export function createResetToken(userId: string, passwordHash: string, now = Date.now()): string {
    const expires = String(now + RESET_EXPIRY_MINUTES * 60_000);
    return [userId, expires, sign(userId, expires, passwordHash)].join('.');
}

/** The user a token claims to be for. Not proof of anything until verified. */
export function getResetTokenUserId(token: unknown): string | null {
    if (typeof token !== 'string' || token.length > 300) return null;
    const parts = token.split('.');
    return parts.length === 3 && parts[0] ? parts[0] : null;
}

export function verifyResetToken(token: string, passwordHash: string, now = Date.now()): boolean {
    const [userId, expires, signature = ''] = token.split('.');
    const expected = Buffer.from(sign(userId, expires, passwordHash));
    const actual = Buffer.from(signature);
    return actual.length === expected.length && timingSafeEqual(actual, expected) && Number(expires) > now;
}
