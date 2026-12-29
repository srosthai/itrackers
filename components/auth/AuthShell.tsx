// Page frame and form fields for the password reset pages

'use client';

import { useId } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export function AuthShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
    return (
        <main className="min-h-dvh bg-page flex flex-col px-6 py-12 sm:py-20 max-w-md mx-auto w-full">
            <Link href="/" className="self-center">
                <Image src="/i-tracker.png" alt="I-Tracker" width={976} height={263} sizes="180px" className="h-12 w-auto" priority />
            </Link>
            <h1 className="mt-8 text-2xl font-bold text-ink text-center">{title}</h1>
            <p className="mt-2 mb-8 text-sm text-muted text-center">{description}</p>
            {children}
            <p className="mt-8 text-center">
                <Link href="/login" className="text-accent font-medium hover:underline">Back to login</Link>
            </p>
        </main>
    );
}

interface AuthFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
    label: string;
    onChange: (value: string) => void;
}

export function AuthField({ label, onChange, ...input }: AuthFieldProps) {
    const id = useId();
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-ink mb-2">{label}</label>
            <input
                {...input}
                id={id}
                required
                onChange={(e) => onChange(e.target.value)}
                className="w-full h-14 px-4 bg-surface text-ink placeholder:text-subtle rounded-xl border border-line-strong focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none transition-colors"
            />
        </div>
    );
}

export function AuthError({ message }: { message: string }) {
    if (!message) return null;
    return <p role="alert" className="p-4 bg-danger/10 border border-danger/20 rounded-xl text-danger text-sm">{message}</p>;
}

export const authButton = 'w-full h-14 flex items-center justify-center bg-brand hover:bg-brand-hover text-on-brand font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

/** Send a form and return an error message, or null when it worked. */
export async function postForm(url: string, body: Record<string, string>): Promise<string | null> {
    const fallback = 'Something went wrong. Check your connection and try again.';
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (response.ok) return null;
        const data = await response.json().catch(() => null);
        return data?.error || fallback;
    } catch {
        return fallback;
    }
}
