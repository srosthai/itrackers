import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/PageTransition';

export const metadata: Metadata = {
    title: 'Sign in',
    description: 'Sign in to I-Tracker to record income and expenses and see where your money goes.',
    alternates: { canonical: '/login' },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return <PageTransition>{children}</PageTransition>;
}
