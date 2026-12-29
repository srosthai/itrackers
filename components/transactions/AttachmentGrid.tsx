// Files on a transaction: photo previews, and tiles for PDFs

'use client';

import { useState } from 'react';
import { Icons } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import type { Attachment } from '@/lib/attachments';
import { formatFileSize } from '@/lib/utils';

export function AttachmentGrid({ files }: { files: Attachment[] }) {
    return (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {files.map((file) => <AttachmentTile key={file.key} file={file} />)}
        </ul>
    );
}

function AttachmentTile({ file }: { file: Attachment }) {
    const { t } = useLanguage();
    const [hasFailed, setHasFailed] = useState(false);
    const href = `/api/files/${file.key}`;
    const isImage = file.type.startsWith('image/') && !hasFailed;

    return (
        <li>
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border border-line overflow-hidden bg-surface hover:border-brand transition-colors"
            >
                <span className="flex items-center justify-center aspect-[4/3] bg-surface">
                    {isImage ? (
                        // eslint-disable-next-line @next/next/no-img-element -- private file: the shared image optimizer can't load it
                        <img src={href} alt="" loading="lazy" onError={() => setHasFailed(true)} className="w-full h-full object-cover" />
                    ) : (
                        <Icons.PaperClip className="w-8 h-8 text-subtle" />
                    )}
                </span>
                <span className="block px-3 py-2 bg-card">
                    <span className="block text-sm text-ink truncate">{file.name}</span>
                    <span className="block text-xs text-subtle">{formatFileSize(file.size)}</span>
                    <span className="sr-only">{t('files.opensInNewTab')}</span>
                </span>
            </a>
        </li>
    );
}
