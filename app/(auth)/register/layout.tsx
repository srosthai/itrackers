import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/PageTransition';

export const metadata: Metadata = {
    title: 'Create a free account',
    description: 'Create a free I-Tracker account with your email or Google. Track income, expenses and receipts in English or Khmer.',
    alternates: { canonical: '/register' },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
    return <PageTransition>{children}</PageTransition>;
}
