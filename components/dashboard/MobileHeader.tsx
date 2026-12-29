// Greeting on the phone dashboard

'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Avatar } from '@/components/ui';
import { useLanguage } from '@/components/providers';

export function MobileHeader() {
    const { t } = useLanguage();
    const { data: session } = useSession();

    return (
        <Link href="/profile" className="flex items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
            <Avatar name={session?.user?.name} image={session?.user?.image} className="w-11 h-11 text-sm" />
            <span className="min-w-0">
                <span className="block text-xs text-subtle">{t('dashboard.welcome')}</span>
                <span className="block text-sm font-semibold text-ink truncate">{session?.user?.name || 'User'}</span>
            </span>
        </Link>
    );
}
