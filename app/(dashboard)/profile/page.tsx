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

    const sectionTitle = 'text-xs font-bold text-subtle uppercase tracking-widest px-2 mb-3';

    return (
        <div className="min-h-dvh">
            <div className="px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
                <h1 className="text-xl font-bold text-ink">{t('profile.title')}</h1>
            </div>

            <div className="max-w-3xl px-4 pb-28 space-y-6">
                {status === 'loading' ? (
                    <div className="h-28 rounded-2xl bg-surface animate-pulse" aria-hidden="true" />
                ) : (
                    <section className="flex flex-wrap items-center gap-4 p-4 sm:p-5 bg-card rounded-2xl border border-line animate-list-in">
                        <Avatar name={session?.user?.name} image={session?.user?.image} className="w-16 h-16 text-xl" />
                        <div className="flex-1 min-w-40">
                            <h2 className="text-lg font-bold text-ink truncate">{session?.user?.name || 'User'}</h2>
                            <p className="text-sm text-muted truncate">{session?.user?.email}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="w-full sm:w-auto h-11 px-4 flex items-center justify-center gap-2 rounded-xl border border-line-strong text-sm font-semibold text-ink hover:bg-surface transition-colors"
                        >
                            <Icons.Pencil className="w-4 h-4" />
                            {t('profile.edit')}
                        </button>
                    </section>
                )}

                {/* On desktop these switches are in the sidebar */}
                <section className="lg:hidden animate-list-in" style={{ '--i': 1 } as React.CSSProperties}>
                    <h2 className={sectionTitle}>{t('profile.appearance')}</h2>
                    <div className="p-4 space-y-4 bg-card rounded-2xl border border-line">
                        <ThemeToggle />
                        <LanguageToggle />
                    </div>
                </section>

                <section className="animate-list-in" style={{ '--i': 2 } as React.CSSProperties}>
                    <h2 className={sectionTitle}>{t('profile.general')}</h2>
                    <Link href="/categories" className="flex items-center gap-4 p-4 bg-card rounded-2xl border border-line hover:bg-surface transition-colors">
                        <span className="w-10 h-10 rounded-xl bg-brand/15 flex items-center justify-center">
                            <Icons.Tag className="w-5 h-5 text-accent" />
                        </span>
                        <span className="flex-1">
                            <span className="block text-sm font-semibold text-ink">{t('profile.categories')}</span>
                            <span className="block text-xs text-subtle">{t('profile.categoriesDesc')}</span>
                        </span>
                        <Icons.ChevronRight className="w-5 h-5 text-subtle" />
                    </Link>
                </section>

                <section className="animate-list-in" style={{ '--i': 3 } as React.CSSProperties}>
                    <h2 className={sectionTitle}>{t('profile.account')}</h2>
                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="w-full flex items-center gap-4 p-4 bg-danger/10 rounded-2xl border border-danger/20 hover:bg-danger/15 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        <span className="w-10 h-10 rounded-xl bg-danger/15 flex items-center justify-center">
                            <Icons.Logout className="w-5 h-5 text-danger" />
                        </span>
                        <span className="text-sm font-semibold text-danger">
                            {isLoggingOut ? t('profile.loggingOut') : t('profile.logout')}
                        </span>
                    </button>
                </section>
            </div>

            {isEditing && <ProfileModal onClose={() => setIsEditing(false)} />}
            <BottomNavigation />
        </div>
    );
}
