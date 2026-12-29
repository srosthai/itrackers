// =====================================================
// CUSTOM SELECT COMPONENT
// 
// Styled dropdown replacing native <select>
// =====================================================

'use client';

import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/components/providers';
import { Icons } from './Icons';
import { matchesSearch, MenuSearch } from './MenuSearch';

interface Option {
    value: string;
    label: string;
    icon?: keyof typeof Icons;
    color?: string;
}

interface SelectProps {
    label?: string;
    value: string;
    onChange: (value: string) => void;
    options: Option[];
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    /** Show a search box above the options */
    isSearchable?: boolean;
}

export function Select({ label, value, onChange, options, placeholder = 'Select...', className = '', disabled = false, isSearchable = false }: SelectProps) {
    const { t } = useLanguage();
    const [search, setSearch] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const selectedOption = options.find(opt => opt.value === value);

    const shownOptions = options.filter((opt) => matchesSearch(opt.label, search));
    const select = (next: string) => {
        onChange(next);
        setIsOpen(false);
    };

    // Click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className={`relative ${className}`} ref={dropdownRef}>
            {label && <label className={`block text-sm font-medium mb-1 ${disabled ? 'text-subtle' : 'text-muted'}`}>{label}</label>}

            <button
                type="button"
                onClick={() => {
                    setSearch('');
                    setIsOpen(!isOpen);
                }}
                aria-expanded={isOpen}
                disabled={disabled}
                className={`w-full h-11 sm:h-12 px-4 bg-surface border rounded-xl flex items-center justify-between transition-colors ${
                    disabled
                        ? 'border-line opacity-50 cursor-not-allowed'
                        : isOpen
                            ? 'border-brand'
                            : 'border-line-strong'
                }`}
            >
                <span className={selectedOption ? 'text-ink' : 'text-subtle'}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <Icons.ChevronDown className={`w-5 h-5 text-subtle transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isOpen && !disabled && (
                <div className="absolute top-full left-0 right-0 mt-2 z-50 max-h-48 sm:max-h-60 overflow-y-auto overscroll-contain bg-surface border border-line-strong rounded-xl shadow-xl">
                    {isSearchable && <MenuSearch value={search} onChange={setSearch} onEnter={() => shownOptions[0] && select(shownOptions[0].value)} />}
                    {shownOptions.length > 0 ? shownOptions.map((opt) => {
                        const Icon = opt.icon ? Icons[opt.icon] : null;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => select(opt.value)}
                                className={`w-full flex items-center justify-between px-4 py-2.5 sm:py-3 text-left hover:bg-brand/10 transition-colors ${value === opt.value ? 'text-accent bg-brand/5' : 'text-soft'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    {opt.color && (
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: opt.color }} />
                                    )}
                                    {Icon && <Icon className="w-4 h-4" />}
                                    <span className="text-sm font-medium">{opt.label}</span>
                                </div>
                                {value === opt.value && <Icons.Check className="w-4 h-4" />}
                            </button>
                        );
                    }) : (
                        <div className="p-4 text-center text-sm text-subtle">{search ? t('common.noResults') : '—'}</div>
                    )}
                </div>
            )}
        </div>
    );
}
