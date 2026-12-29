// Filter chip that opens a floating panel, kept inside the screen

'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from './Icons';

interface PopoverProps {
    label: string;
    icon?: React.ReactNode;
    isActive?: boolean;
    width?: number;
    children: (close: () => void) => React.ReactNode;
}

const MARGIN = 12;

export function Popover({ label, icon, isActive = false, width = 220, children }: PopoverProps) {
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const isOpen = position !== null;

    useEffect(() => {
        if (!isOpen) return;
        const close = () => setPosition(null);
        const closeIfOutside = (e: Event) => {
            const target = e.target as Node;
            if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
        };
        const closeOnEscape = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            close();
            buttonRef.current?.focus();
        };
        document.addEventListener('pointerdown', closeIfOutside);
        document.addEventListener('keydown', closeOnEscape);
        window.addEventListener('scroll', closeIfOutside, true);
        window.addEventListener('resize', close);
        return () => {
            document.removeEventListener('pointerdown', closeIfOutside);
            document.removeEventListener('keydown', closeOnEscape);
            window.removeEventListener('scroll', closeIfOutside, true);
            window.removeEventListener('resize', close);
        };
    }, [isOpen]);

    const toggle = () => {
        if (isOpen || !buttonRef.current) return setPosition(null);
        const rect = buttonRef.current.getBoundingClientRect();
        const maxLeft = document.documentElement.clientWidth - width - MARGIN;
        setPosition({ top: rect.bottom + 8, left: Math.max(MARGIN, Math.min(rect.left, maxLeft)) });
    };

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={toggle}
                aria-expanded={isOpen}
                className={`shrink-0 h-10 px-4 flex items-center gap-2 rounded-full border text-sm whitespace-nowrap transition-colors ${isActive
                    ? 'bg-brand/10 border-brand text-accent'
                    : 'bg-surface border-line-strong text-soft hover:border-subtle'
                    }`}
            >
                {icon}
                <span className="max-w-40 truncate">{label}</span>
                <Icons.ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {position && createPortal(
                <div
                    ref={panelRef}
                    style={{ ...position, width, maxHeight: `calc(100dvh - ${position.top + MARGIN}px)` }}
                    className="fixed z-40 overflow-y-auto overscroll-contain rounded-xl bg-card border border-line-strong shadow-xl animate-scale-up"
                >
                    {children(() => setPosition(null))}
                </div>,
                document.body,
            )}
        </>
    );
}

interface MenuOptionProps {
    label: string;
    isSelected: boolean;
    onClick: () => void;
    hasMore?: boolean;
}

export function MenuOption({ label, isSelected, onClick, hasMore = false }: MenuOptionProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={isSelected}
            className={`w-full min-h-10 px-3 flex items-center justify-between gap-2 rounded-lg text-sm text-left transition-colors hover:bg-surface ${isSelected ? 'text-accent font-medium' : 'text-soft'}`}
        >
            <span className="truncate">{label}</span>
            {hasMore ? <Icons.ChevronRight className="w-3 h-3 shrink-0 text-subtle" /> : isSelected && <Icons.Check className="w-4 h-4 shrink-0" />}
        </button>
    );
}
