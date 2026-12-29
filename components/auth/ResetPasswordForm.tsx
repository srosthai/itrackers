'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MIN_PASSWORD_LENGTH } from '@/lib/password';
import { AuthError, AuthField, AuthShell, authButton, postForm } from './AuthShell';

export function ResetPasswordForm() {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isDone, setIsDone] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmation) {
            setError('Passwords do not match');
            return;
        }
        setIsSaving(true);
        const problem = await postForm('/api/auth/reset-password', { token: window.location.hash.slice(1), password });
        setError(problem ?? '');
        setIsDone(!problem);
        setIsSaving(false);
    };

    if (isDone) {
        return (
            <AuthShell title="Password changed" description="You can now sign in with your new password.">
                <Link href="/login" className={authButton}>Sign in</Link>
            </AuthShell>
        );
    }

    return (
        <AuthShell title="Choose a new password" description={`Use at least ${MIN_PASSWORD_LENGTH} characters, and not a password you use elsewhere.`}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <AuthError message={error} />
                <AuthField label="New password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={password} onChange={setPassword} />
                <AuthField label="Confirm new password" type="password" autoComplete="new-password" value={confirmation} onChange={setConfirmation} />
                <button type="submit" disabled={isSaving} className={authButton}>{isSaving ? 'Saving...' : 'Change password'}</button>
                <p className="text-sm text-center text-muted">
                    Link expired? <Link href="/forgot-password" className="text-accent font-medium hover:underline">Get a new one</Link>
                </p>
            </form>
        </AuthShell>
    );
}
