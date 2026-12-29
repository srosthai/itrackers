// Choose several files, and view or remove the ones already attached

'use client';

import { useRef, useState } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '@/components/providers';
import { MAX_ATTACHMENTS, RECEIPT_TYPES, getFileError, type Attachment } from '@/lib/attachments';

interface FilePickerProps {
    saved: Attachment[];
    pending: File[];
    onSavedChange: (saved: Attachment[]) => void;
    onPendingChange: (pending: File[]) => void;
    disabled?: boolean;
}

const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function FilePicker({ saved, pending, onSavedChange, onPendingChange, disabled = false }: FilePickerProps) {
    const { t } = useLanguage();
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const count = saved.length + pending.length;
    const isFull = count >= MAX_ATTACHMENTS;

    const addFiles = (list: FileList) => {
        const files = [...list];
        const valid = files.filter((file) => !getFileError('receipt', file));
        const room = MAX_ATTACHMENTS - count;

        if (valid.length < files.length) setError(t('files.notAllowed'));
        else if (valid.length > room) setError(t('files.tooMany'));
        else setError('');

        onPendingChange([...pending, ...valid.slice(0, room)]);
    };

    const row = (key: string, name: string, size: number, onRemove: () => void, href?: string) => (
        <li key={key} className="flex items-center gap-3 pl-3 pr-1 py-1 rounded-xl bg-surface border border-line animate-fade-in">
            <Icons.PaperClip className="w-4 h-4 shrink-0 text-subtle" />
            {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate text-sm text-accent hover:underline">{name}</a>
            ) : (
                <span className="flex-1 min-w-0 truncate text-sm text-ink">{name}</span>
            )}
            <span className="text-xs text-subtle shrink-0">{formatSize(size)}</span>
            <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                className="p-2.5 rounded-lg text-subtle hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                aria-label={`${t('files.remove')} ${name}`}
            >
                <Icons.X className="w-4 h-4" />
            </button>
        </li>
    );

    return (
        <div>
            <span className="block text-sm font-medium text-muted mb-1">
                {t('files.label')} <span className="text-subtle">({count}/{MAX_ATTACHMENTS})</span>
            </span>

            <input
                ref={inputRef}
                type="file"
                multiple
                hidden
                accept={RECEIPT_TYPES.join(',')}
                onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = '';
                }}
            />
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled || isFull}
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    addFiles(e.dataTransfer.files);
                }}
                className={`w-full px-4 py-4 flex flex-col items-center gap-1 rounded-xl border border-dashed transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${isDragging
                    ? 'border-brand bg-brand/10'
                    : 'border-line-strong hover:border-brand hover:bg-brand/5'
                    }`}
            >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                    <Icons.Upload className="w-4 h-4 text-accent" />
                    {t('files.add')}
                </span>
                <span className="text-xs text-subtle">{t('files.hint')}</span>
            </button>

            {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}

            {count > 0 && (
                <ul className="mt-2 space-y-2">
                    {saved.map((file) => row(file.key, file.name, file.size,
                        () => onSavedChange(saved.filter((f) => f.key !== file.key)), `/api/files/${file.key}`))}
                    {pending.map((file, i) => row(`${file.name}-${file.lastModified}-${i}`, file.name, file.size,
                        () => onPendingChange(pending.filter((_, index) => index !== i))))}
                </ul>
            )}
        </div>
    );
}
