// Edit the user's name and photo

'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Avatar, Sheet, SheetActions } from '@/components/ui';
import { useLanguage } from '@/components/providers';
import { IMAGE_TYPES, getFileError } from '@/lib/attachments';
import { uploadFile } from '@/lib/upload-client';

export function ProfileModal({ onClose }: { onClose: () => void }) {
    const { data: session, update } = useSession();
    const { t } = useLanguage();
    const inputRef = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(session?.user?.name ?? '');
    const [photo, setPhoto] = useState<File | null>(null);
    const [image, setImage] = useState<string | null>(session?.user?.image ?? null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    // Free the preview when it's replaced or the sheet closes
    useEffect(() => () => {
        if (image?.startsWith('blob:')) URL.revokeObjectURL(image);
    }, [image]);

    const handlePhoto = (file?: File) => {
        if (!file) return;
        if (getFileError('avatar', file)) {
            setError(t('profile.photoError'));
            return;
        }
        setError('');
        setPhoto(file);
        setImage(URL.createObjectURL(file));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError('');
        try {
            const changes: { name: string; imageKey?: string | null } = { name: name.trim() };
            if (photo) changes.imageKey = (await uploadFile('avatar', photo)).key;
            else if (!image && session?.user?.image) changes.imageKey = null;

            const response = await fetch('/api/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(changes),
            });
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.error);
            }
            // Refresh the name and photo everywhere, without signing in again
            await update({});
            onClose();
        } catch (err) {
            setError((err instanceof Error && err.message) || t('common.saveError'));
            setIsSaving(false);
        }
    };

    return (
        <Sheet title={t('profile.edit')} onClose={onClose} busy={isSaving}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-4">
                    <Avatar name={name} image={image} className="w-20 h-20 text-2xl" />
                    <div className="flex flex-col items-start gap-1">
                        <input
                            ref={inputRef}
                            type="file"
                            hidden
                            accept={IMAGE_TYPES.join(',')}
                            onChange={(e) => {
                                handlePhoto(e.target.files?.[0]);
                                e.target.value = '';
                            }}
                        />
                        <button type="button" onClick={() => inputRef.current?.click()} disabled={isSaving} className="h-10 px-4 rounded-xl border border-line-strong text-sm font-semibold text-ink hover:bg-surface transition-colors disabled:opacity-50">
                            {t('profile.changePhoto')}
                        </button>
                        {image && (
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => {
                                    setPhoto(null);
                                    setImage(null);
                                }}
                                className="h-10 px-4 text-sm font-medium text-danger hover:underline disabled:opacity-50"
                            >
                                {t('profile.removePhoto')}
                            </button>
                        )}
                    </div>
                </div>

                <div>
                    <label htmlFor="profile-name" className="block text-sm font-medium text-muted mb-1">{t('profile.name')}</label>
                    <input
                        id="profile-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full h-12 px-4 bg-surface border border-line-strong rounded-xl text-ink focus:border-brand focus:outline-none"
                    />
                </div>

                <div>
                    <label htmlFor="profile-email" className="block text-sm font-medium text-muted mb-1">{t('profile.email')}</label>
                    <input
                        id="profile-email"
                        type="email"
                        readOnly
                        value={session?.user?.email ?? ''}
                        aria-describedby="profile-email-hint"
                        className="w-full h-12 px-4 bg-surface/50 border border-line rounded-xl text-muted focus:outline-none"
                    />
                    <p id="profile-email-hint" className="mt-1 text-xs text-subtle">{t('profile.emailHint')}</p>
                </div>

                {error && <p role="alert" className="text-sm text-danger">{error}</p>}

                <SheetActions onCancel={onClose} busy={isSaving} disabled={!name.trim()} submitLabel={t('common.save')} />
            </form>
        </Sheet>
    );
}
