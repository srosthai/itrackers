'use client';

import { useState } from 'react';
import { AuthError, AuthField, AuthShell, authButton, postForm } from './AuthShell';

export function ForgotPasswordForm() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [isSent, setIsSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSending(true);
        const problem = await postForm('/api/auth/forgot-password', { email });
        setError(problem ?? '');
        setIsSent(!problem);
        setIsSending(false);
    };

    if (isSent) {
        return (
            <AuthShell title="Check your email" description={`If ${email.trim()} has an account, a reset link is on its way.`}>
                <p role="status" className="text-sm text-muted text-center">
                    The link expires in 30 minutes. If you don&apos;t see it, check your spam folder.
                </p>
            </AuthShell>
        );
    }

    return (
        <AuthShell title="Forgot your password?" description="Enter your email and we'll send you a link to choose a new one.">
            <form onSubmit={handleSubmit} className="space-y-5">
                <AuthError message={error} />
                <AuthField label="Email Address" type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={setEmail} />
                <button type="submit" disabled={isSending} className={authButton}>{isSending ? 'Sending...' : 'Send reset link'}</button>
            </form>
        </AuthShell>
    );
}
