// Desktop sidebar around every signed-in page

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Avatar, Icons, LanguageToggle, ThemeToggle, type IconName } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { BottomNavigation } from './BottomNavigation';

const navItems: { key: string; href: string; icon: IconName }[] = [
    { key: 'nav.home', href: '/dashboard', icon: 'Home' },
    { key: 'nav.insights', href: '/transactions', icon: 'ChartBar' },
    { key: 'nav.categories', href: '/categories', icon: 'Tag' },
    { key: 'nav.report', href: '/report', icon: 'Document' },
    { key: 'nav.profile', href: '/profile', icon: 'User' },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { data: session } = useSession();
    const { t } = useLanguage();

    return (
        <div className="min-h-dvh bg-page print:min-h-0">
            <aside className="hidden lg:flex print:hidden! fixed inset-y-0 left-0 w-64 flex-col bg-page border-r border-line z-30">
                <Link href="/dashboard" className="flex items-center px-6 h-16 shrink-0 border-b border-line">
                    <Image src="/i-tracker.png" alt="I-Tracker" width={976} height={263} sizes="160px" className="h-10 w-auto" priority />
                </Link>

                <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const Icon = Icons[item.icon];
                        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition active:scale-[0.98] ${isActive
                                    ? 'bg-brand/10 text-accent'
                                    : 'text-muted hover:bg-surface hover:text-ink'
                                    }`}
                            >
                                <Icon className="w-5 h-5" />
                                {t(item.key)}
                            </Link>
                        );
                    })}
                </nav>

                <div className="px-4 py-4 space-y-1 border-t border-line">
                    <ThemeToggle isCompact />
                    <LanguageToggle isCompact />
                    <Link href="/profile" className="flex items-center gap-3 mt-2 px-3 py-3 rounded-xl bg-surface hover:bg-surface-hover transition-colors">
                        <Avatar name={session?.user?.name} image={session?.user?.image} />
                        <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium text-ink truncate">{session?.user?.name || 'User'}</span>
                            <span className="block text-xs text-subtle truncate">{session?.user?.email}</span>
                        </span>
                    </Link>
                </div>
            </aside>

            <main className="lg:pl-64 print:pl-0!">{children}</main>
            <BottomNavigation />
        </div>
    );
}
