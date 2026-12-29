// The frame every signed-in page shares: one width, title on the left, buttons on the right, filters below

import Link from 'next/link';
import { BACK, Icons } from '@/components/ui';

interface PageProps {
    title: string;
    actions?: React.ReactNode;
    /** Row below the title, for filters or dates */
    toolbar?: React.ReactNode;
    /** Shown above the title on phones; it handles the space for the phone's status bar */
    mobileHeader?: React.ReactNode;
    back?: { href: string; label: string };
    children: React.ReactNode;
}

export function Page({ title, actions, toolbar, mobileHeader, back, children }: PageProps) {
    return (
        <>
            {mobileHeader && <div className="lg:hidden print:hidden">{mobileHeader}</div>}
            <div className={`max-w-5xl mx-auto px-4 lg:px-6 pb-28 lg:pb-8 lg:pt-6 print:p-0 ${mobileHeader ? '' : 'pt-[max(1rem,env(safe-area-inset-top))]'}`}>
                <div className="space-y-4 mb-4 lg:mb-6 print:hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 min-h-11">
                        <div className="flex items-center gap-1 min-w-0">
                            {back && (
                                <Link href={back.href} transitionTypes={BACK} aria-label={back.label} className="-ml-2.5 p-2.5 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors">
                                    <Icons.ChevronLeft className="w-5 h-5" />
                                </Link>
                            )}
                            <h1 className="text-xl lg:text-2xl font-bold text-ink truncate">{title}</h1>
                        </div>
                        {actions}
                    </div>
                    {toolbar}
                </div>
                {children}
            </div>
        </>
    );
}
