// Theme and language switches, used in the desktop sidebar and the mobile profile page

'use client';

import { Icons } from './Icons';
import { useLanguage, useTheme } from '@/components/providers';

interface SegmentedProps<T extends string> {
    label: string;
    value: T;
    options: { value: T; label: string; icon?: React.ReactNode }[];
    onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex gap-1 p-1 rounded-xl bg-surface border border-line">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className={`flex-1 min-h-10 lg:min-h-8 px-2 flex items-center justify-center gap-1.5 rounded-lg text-sm lg:text-xs font-medium transition-colors ${value === option.value
                        ? 'bg-card text-accent shadow-sm ring-1 ring-line-strong'
                        : 'text-muted hover:text-ink'
                        }`}
                >
                    {option.icon}
                    {option.label}
                </button>
            ))}
        </div>
    );
}

export function ThemeToggle() {
    const { theme, setTheme } = useTheme();
    const { t } = useLanguage();
    return (
        <Segmented
            label={t('profile.appearance')}
            value={theme}
            onChange={setTheme}
            options={[
                { value: 'light', label: t('profile.lightMode'), icon: <Icons.Sun className="w-4 h-4" /> },
                { value: 'dark', label: t('profile.darkMode'), icon: <Icons.Moon className="w-4 h-4" /> },
            ]}
        />
    );
}

export function LanguageToggle() {
    const { language, setLanguage, t } = useLanguage();
    return (
        <Segmented
            label={t('profile.language')}
            value={language}
            onChange={setLanguage}
            options={[
                { value: 'en', label: 'English' },
                { value: 'km', label: 'ខ្មែរ' },
            ]}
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
