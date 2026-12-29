// POST /api/auth/forgot-password - Email a password reset link

import { after, NextRequest, NextResponse } from 'next/server';
import { isEmailConfigured, sendEmail } from '@/lib/email';
import { getClientIp, isRateLimited } from '@/lib/rate-limit';
import { createResetToken, RESET_EXPIRY_MINUTES } from '@/lib/reset-token';
import { getRowsWhere, SHEETS } from '@/lib/sheets';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const HOUR = 3600;

async function sendResetLink(email: string) {
    const [user] = await getRowsWhere<{ userId: string; email: string; passwordHash: string | null }>(SHEETS.USERS, { email });
    if (!user) return;

    // After "#", so the token never reaches server logs or other sites
    const link = `${SITE_URL}/reset-password#${createResetToken(user.userId, user.passwordHash ?? '')}`;
    const intro = `Someone asked to reset the password for your ${SITE_NAME} account.`;
    const outro = `This link works once and expires in ${RESET_EXPIRY_MINUTES} minutes. If you didn't ask for this, ignore this email and your password stays the same.`;

    await sendEmail({
        to: user.email,
        subject: `Reset your ${SITE_NAME} password`,
        text: `${intro}\n\nChoose a new password:\n${link}\n\n${outro}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0f172a;max-width:480px">
<p>${intro}</p>
<p><a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#22c55e;color:#052e16;font-weight:bold;text-decoration:none">Choose a new password</a></p>
<p style="color:#526077;font-size:14px">${outro}</p>
</div>`,
    });
}

export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
    }

    if (!isEmailConfigured()) {
        console.error('Password reset needs RESEND_API_KEY and EMAIL_FROM');
        return NextResponse.json({ error: 'Password reset is not available right now. Please try again later.' }, { status: 503 });
    }

    if (await isRateLimited('forgot-ip', getClientIp(request.headers), 10, HOUR)
        || await isRateLimited('forgot-email', email, 3, HOUR)) {
        return NextResponse.json({ error: 'Too many requests. Please try again in an hour.' }, { status: 429 });
    }

    // Look up the account after answering: the reply and its timing are the
    // same for every address, so nobody can probe which emails are registered.
    after(async () => {
        try {
            await sendResetLink(email);
        } catch (error) {
            console.error('Could not send password reset email:', error instanceof Error ? error.message : error);
        }
    });

    return NextResponse.json({ success: true });
}
