// =====================================================
// USE LOGIN FORM HOOK
// 
// Encapsulates all login form state and logic
// Separates concerns from UI component
// =====================================================

'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';

// Auth.js sends failed sign-ins back to /login?error=<code>
const SIGN_IN_ERRORS: Record<string, string> = {
    Unavailable: 'We could not load your account. Please try again in a moment.',
    AccessDenied: 'Google sign-in was cancelled or not allowed.',
    Configuration: 'Sign-in is not set up correctly. Please contact support.',
};

function getSignInError(code: string): string {
    return SIGN_IN_ERRORS[code] ?? 'Google sign-in failed. Please try again.';
}

interface UseLoginFormReturn {
    // Form state
    email: string;
    password: string;
    showPassword: boolean;
    error: string;

    // Loading states
    isEmailLoading: boolean;
    isGoogleLoading: boolean;
    isLoading: boolean;

    // Actions
    setEmail: (email: string) => void;
    setPassword: (password: string) => void;
    togglePasswordVisibility: () => void;
    handleEmailLogin: (e: React.FormEvent) => Promise<void>;
    handleGoogleLogin: () => Promise<void>;
    clearError: () => void;
}

export function useLoginForm(): UseLoginFormReturn {
    const router = useRouter();

    // Form state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    // Loading states (separate for each action)
    const [isEmailLoading, setIsEmailLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const isLoading = isEmailLoading || isGoogleLoading;

    useEffect(() => {
        const code = new URLSearchParams(window.location.search).get('error');
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is only known in the browser
        if (code) setError(getSignInError(code));
    }, []);

    const togglePasswordVisibility = useCallback(() => {
        setShowPassword((prev) => !prev);
    }, []);

    const clearError = useCallback(() => {
        setError('');
    }, []);

    const handleEmailLogin = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsEmailLoading(true);

        try {
            const result = await signIn('credentials', {
                email,
                password,
                redirect: false,
            });

            if (result?.error) {
                setError(result.code === 'too_many_attempts'
                    ? 'Too many attempts. Wait 15 minutes, or reset your password.'
                    : result.error === 'CredentialsSignin'
                    ? 'Email or password is incorrect. If you signed up with Google, use Continue with Google.'
                    : 'We could not sign you in. Please try again in a moment.');
                setIsEmailLoading(false);
            } else {
                router.push('/dashboard');
                router.refresh();
            }
        } catch (err) {
            setError('An unexpected error occurred. Please try again.');
            setIsEmailLoading(false);
        }
    }, [email, password, router]);

    const handleGoogleLogin = useCallback(async () => {
        setIsGoogleLoading(true);
        await signIn('google', { callbackUrl: '/dashboard' });
        // Note: This won't execute because signIn redirects
    }, []);

    return {
        // Form state
        email,
        password,
        showPassword,
        error,

        // Loading states
        isEmailLoading,
        isGoogleLoading,
        isLoading,

        // Actions
        setEmail,
        setPassword,
        togglePasswordVisibility,
        handleEmailLogin,
        handleGoogleLogin,
        clearError,
    };
}
