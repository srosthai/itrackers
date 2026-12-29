'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { BottomNavigation, Page } from '@/components/dashboard';
import { ProfileModal } from '@/components/profile/ProfileModal';
import { Avatar, ConfirmModal, Icons, LanguageToggle, ThemeToggle, type IconName } from '@/components/ui';
import { useLanguage } from '@/components/providers';

/** Set just before the reload, so the page can say it worked */
const CLEARED_KEY = 'cacheCleared';

type CacheStatus = 'idle' | 'clearing' | 'cleared' | 'error';

export default function ProfilePage() {
    const { data: session, status } = useSession();
    const { t } = useLanguage();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const [cacheStatus, setCacheStatus] = useState<CacheStatus>('idle');

    useEffect(() => {
        if (!sessionStorage.getItem(CLEARED_KEY)) return;
        sessionStorage.removeItem(CLEARED_KEY);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser, after the page loads
        setCacheStatus('cleared');
    }, []);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        setLogoutError('');
        try {
            await signOut({ callbackUrl: '/login' });
        } catch {
            setIsLoggingOut(false);
            setLogoutError(t('common.loadError'));
        }
    };

    const handleClearCache = async () => {
        setCacheStatus('clearing');
        try {
            const response = await fetch('/api/clear-cache', { method: 'POST', signal: AbortSignal.timeout(15_000) });
            if (!response.ok) throw new Error('Failed to clear cache');
            sessionStorage.setItem(CLEARED_KEY, '1');
            // Loading the page again also drops the lists kept in memory
            window.location.reload();
        } catch {
            setCacheStatus('error');
        }
    };

    const isClearing = cacheStatus === 'clearing';

    return (
        <div className="min-h-dvh">
            <Page title={t('profile.title')}>
                {status === 'loading' ? (
                    <div className="h-28 rounded-2xl bg-surface animate-pulse" aria-hidden="true" />
                ) : (
                    <section className="flex flex-wrap items-center gap-4 p-5 rounded-2xl bg-card border border-line animate-list-in">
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

                <div className="grid lg:grid-cols-2 items-start gap-6 mt-6">
                    <Group title={t('profile.preferences')} index={1}>
                        <ThemeToggle />
                        <LanguageToggle />
                    </Group>

                    <Group title={t('profile.shortcuts')} index={2}>
                        <Link href="/categories" className={`${rowClass} hover:bg-surface`}>
                            <RowContent icon="Tag" label={t('profile.categories')} hint={t('profile.categoriesHint')} />
                            <Icons.ChevronRight className="w-4 h-4 text-subtle" />
                        </Link>
                        <Link href="/report" className={`${rowClass} hover:bg-surface`}>
                            <RowContent icon="Document" label={t('nav.report')} hint={t('profile.reportHint')} />
                            <Icons.ChevronRight className="w-4 h-4 text-subtle" />
                        </Link>
                    </Group>

                    <Group
                        title={t('profile.help')}
                        index={3}
                        status={
                            <>
                                {cacheStatus === 'cleared' && <p className="mt-2 text-accent">{t('profile.cacheCleared')}</p>}
                                {cacheStatus === 'error' && <p className="mt-2 text-danger">{t('profile.clearCacheError')}</p>}
                            </>
                        }
                    >
                        <button type="button" onClick={handleClearCache} disabled={isClearing} className={`${rowClass} hover:bg-surface disabled:opacity-70`}>
                            <RowContent
                                icon="Refresh"
                                iconClass={isClearing ? 'animate-spin' : ''}
                                label={isClearing ? t('profile.clearing') : t('profile.clearCache')}
                                hint={t('profile.clearCacheHint')}
                            />
                        </button>
                    </Group>
                    <Group title={t('profile.account')} index={4}>
                        <button type="button" onClick={() => setIsConfirming(true)} className={`${rowClass} text-danger hover:bg-danger/10`}>
                            <Icons.Logout className="w-5 h-5 shrink-0" />
                            <span className="text-sm font-semibold">{t('profile.logout')}</span>
                        </button>
                    </Group>
                </div>
            </Page>

            {isEditing && <ProfileModal onClose={() => setIsEditing(false)} />}
            <ConfirmModal
                isOpen={isConfirming}
                title={`${t('profile.logout')}?`}
                description={t('profile.logoutConfirm')}
                confirmText={t('profile.logout')}
                loadingText={t('profile.loggingOut')}
                isLoading={isLoggingOut}
                error={logoutError}
                onClose={() => {
                    setIsConfirming(false);
                    setLogoutError('');
                }}
                onConfirm={handleLogout}
            />
            <BottomNavigation />
        </div>
    );
}

const rowClass = 'w-full flex items-center gap-3 px-4 py-3 min-h-14 text-left transition-colors focus-visible:-outline-offset-2';

function RowContent({ icon, label, hint, iconClass = '' }: { icon: IconName; label: string; hint: string; iconClass?: string }) {
    const Icon = Icons[icon];
    return (
        <>
            <Icon className={`w-5 h-5 shrink-0 text-muted ${iconClass}`} />
            <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium text-ink">{label}</span>
                <span className="block text-xs text-subtle">{hint}</span>
            </span>
        </>
    );
}

function Group({ title, index, status, children }: { title: string; index: number; status?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="animate-list-in" style={{ '--i': index } as React.CSSProperties}>
            <h2 className="px-1 mb-2 text-sm font-medium text-muted">{title}</h2>
            <div className="rounded-2xl bg-card border border-line divide-y divide-line overflow-hidden">{children}</div>
            {status && <div aria-live="polite" className="px-1 text-sm">{status}</div>}
        </section>
    );
}
