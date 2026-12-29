'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { BottomNavigation } from '@/components/dashboard';
import { ProfileModal } from '@/components/profile/ProfileModal';
import { Avatar, Icons, LanguageToggle, ThemeToggle } from '@/components/ui';
import { useLanguage } from '@/components/providers';

export default function ProfilePage() {
    const { data: session, status } = useSession();
    const { t } = useLanguage();
    const [isEditing, setIsEditing] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await signOut({ callbackUrl: '/login' });
    };

    const row = 'w-full flex items-center justify-between gap-4 px-4 min-h-14 text-sm font-medium';

    return (
        <div className="min-h-dvh">
            <div className="px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
                <h1 className="text-xl font-bold text-ink">{t('profile.title')}</h1>
            </div>

            <div className="max-w-xl px-4 pb-28 space-y-6">
                {status === 'loading' ? (
                    <div className="h-14 rounded-2xl bg-surface animate-pulse" aria-hidden="true" />
                ) : (
                    <section className="flex items-center gap-4 animate-list-in">
                        <Avatar name={session?.user?.name} image={session?.user?.image} className="w-14 h-14 text-lg" />
                        <div className="flex-1 min-w-0">
                            <h2 className="font-semibold text-ink truncate">{session?.user?.name || 'User'}</h2>
                            <p className="text-sm text-muted truncate">{session?.user?.email}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            aria-label={t('profile.edit')}
                            className="shrink-0 w-11 h-11 flex items-center justify-center rounded-xl text-muted hover:text-ink hover:bg-surface transition-colors"
                        >
                            <Icons.Pencil className="w-5 h-5" />
                        </button>
                    </section>
                )}

                <div className="rounded-2xl bg-card border border-line divide-y divide-line overflow-hidden animate-list-in" style={{ '--i': 1 } as React.CSSProperties}>
                    {/* On desktop these switches are in the sidebar */}
                    <div className={`${row} py-2 text-ink lg:hidden`}>
                        <span>{t('profile.appearance')}</span>
                        <div className="w-48"><ThemeToggle /></div>
                    </div>
                    <div className={`${row} py-2 text-ink lg:hidden`}>
                        <span>{t('profile.language')}</span>
                        <div className="w-48"><LanguageToggle /></div>
                    </div>
                    <Link href="/categories" className={`${row} text-ink hover:bg-surface transition-colors`}>
                        {t('profile.categories')}
                        <Icons.ChevronRight className="w-4 h-4 text-subtle" />
                    </Link>
                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className={`${row} text-danger hover:bg-danger/10 transition-colors disabled:opacity-70 disabled:cursor-not-allowed`}
                    >
                        {isLoggingOut ? t('profile.loggingOut') : t('profile.logout')}
                    </button>
                </div>
            </div>

            {isEditing && <ProfileModal onClose={() => setIsEditing(false)} />}
            <BottomNavigation />
        </div>
    );
}
