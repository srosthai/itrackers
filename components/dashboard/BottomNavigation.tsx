// =====================================================
// BOTTOM NAVIGATION COMPONENT
//
// Mobile bottom tab bar
// Only shows on mobile, hidden on desktop
// =====================================================

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/ui';
import { useLanguage } from '@/components/providers';

interface NavItem {
    labelKey: string;
    href: string;
    icon: keyof typeof Icons;
}

const navItems: NavItem[] = [
    { labelKey: 'nav.home', href: '/dashboard', icon: 'Home' },
    { labelKey: 'nav.insights', href: '/transactions', icon: 'ChartBar' },
    { labelKey: 'nav.report', href: '/report', icon: 'Document' },
    { labelKey: 'nav.categories', href: '/categories', icon: 'Tag' },
    { labelKey: 'nav.profile', href: '/profile', icon: 'User' },
];

export function BottomNavigation() {
    const pathname = usePathname();
    const { t } = useLanguage();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-30 lg:hidden print:hidden">
            {/* Navigation bar */}
            <div className="relative bg-card border-t border-line px-2 sm:px-4 safe-area-bottom">
                <div className="flex items-center justify-around py-1.5 sm:py-2">
                    {navItems.map((item) => {
                        const Icon = Icons[item.icon];
                        const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`flex flex-col items-center gap-0.5 py-2 px-1 flex-1 min-w-0 rounded-xl transition-colors touch-manipulation ${isActive
                                    ? 'text-accent'
                                    : 'text-subtle active:text-soft'
                                    }`}
                            >
                                <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                                <span className="text-[11px] font-medium truncate max-w-full text-center">{t(item.labelKey)}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}
