// Theme and language switches, used in the desktop sidebar and the mobile profile page

'use client';

import { Icons } from './Icons';
import { useLanguage, useTheme } from '@/components/providers';

interface SwitchRowProps {
    label: string;
    /** What "on" means, for screen readers. Defaults to the label. */
    ariaLabel?: string;
    icon: React.ReactNode;
    /** Shown inside the switch, on the left and right */
    off: React.ReactNode;
    on: React.ReactNode;
    isOn: boolean;
    onChange: (isOn: boolean) => void;
    /** Smaller row for the sidebar */
    isCompact?: boolean;
}

function SwitchRow({ label, ariaLabel, icon, off, on, isOn, onChange, isCompact = false }: SwitchRowProps) {
    const side = 'relative flex-1 flex items-center justify-center transition-colors';
    return (
        <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label={ariaLabel ?? label}
            onClick={() => onChange(!isOn)}
            className={`w-full flex items-center gap-3 text-sm font-medium text-left transition-colors focus-visible:-outline-offset-2 ${isCompact ? 'px-3 min-h-11 rounded-xl text-muted hover:bg-surface hover:text-ink' : 'px-4 min-h-14 text-ink hover:bg-surface'}`}
        >
            <span className="shrink-0 text-muted">{icon}</span>
            <span className="flex-1 min-w-0">{label}</span>
            <span aria-hidden="true" className="relative flex w-18 h-8 shrink-0 p-0.5 rounded-full bg-surface-hover ring-1 ring-inset ring-line-strong text-xs font-semibold">
                <span className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-brand shadow-sm transition-transform duration-200 motion-reduce:transition-none ${isOn ? 'translate-x-full' : ''}`} />
                <span className={`${side} ${isOn ? 'text-muted' : 'text-on-brand'}`}>{off}</span>
                <span className={`${side} ${isOn ? 'text-on-brand' : 'text-muted'}`}>{on}</span>
            </span>
        </button>
    );
}

export function ThemeToggle({ isCompact }: { isCompact?: boolean }) {
    const { theme, setTheme } = useTheme();
    const { t } = useLanguage();
    const isDark = theme === 'dark';
    return (
        <SwitchRow
            label={t('profile.darkMode')}
            icon={isDark ? <Icons.Moon className="w-5 h-5" /> : <Icons.Sun className="w-5 h-5" />}
            off={<Icons.Sun className="w-4 h-4" />}
            on={<Icons.Moon className="w-4 h-4" />}
            isOn={isDark}
            onChange={(isOn) => setTheme(isOn ? 'dark' : 'light')}
            isCompact={isCompact}
        />
    );
}

export function LanguageToggle({ isCompact }: { isCompact?: boolean }) {
    const { language, setLanguage, t } = useLanguage();
    return (
        <SwitchRow
            label={t('profile.language')}
            ariaLabel={`${t('profile.language')}: ភាសាខ្មែរ (Khmer)`}
            icon={<Icons.Globe className="w-5 h-5" />}
            off="EN"
            on="ខ្មែរ"
            isOn={language === 'km'}
            onChange={(isOn) => setLanguage(isOn ? 'km' : 'en')}
            isCompact={isCompact}
        />
    );
}

/** Icon-only theme switch for the landing page header. */
export function ThemeButton() {
    const { toggleTheme } = useTheme();
    return (
        <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors"
            aria-label="Switch between light and dark mode"
        >
            <Icons.Sun className="w-5 h-5 hidden dark:block" />
            <Icons.Moon className="w-5 h-5 dark:hidden" />
        </button>
    );
}
