// Rules for uploaded files, shared by the browser and the server.
// A transaction's files are stored as JSON in the sheet's receiptUrl column,
// so the live spreadsheet needs no new column.

export interface Attachment {
    key: string;
    name: string;
    size: number;
    type: string;
}

export const MAX_ATTACHMENTS = 10;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const RECEIPT_TYPES = [...IMAGE_TYPES, 'application/pdf'];

export type UploadKind = 'receipt' | 'avatar';

export const UPLOAD_FOLDERS: Record<UploadKind, string> = { receipt: 'receipts', avatar: 'avatars' };

export function getFileError(kind: UploadKind, file: { size: unknown; type: unknown }): 'type' | 'size' | null {
    const allowed = kind === 'avatar' ? IMAGE_TYPES : RECEIPT_TYPES;
    if (typeof file.type !== 'string' || !allowed.includes(file.type)) return 'type';
    if (typeof file.size !== 'number' || !Number.isInteger(file.size) || file.size <= 0 || file.size > MAX_FILE_SIZE) return 'size';
    return null;
}

/** True only for keys this app generated for this user and kind. */
export function isOwnedKey(key: unknown, userId: string, kind?: UploadKind): key is string {
    if (typeof key !== 'string') return false;
    const [folder, owner, id, ...rest] = key.split('/');
    const folders = kind ? [UPLOAD_FOLDERS[kind]] : Object.values(UPLOAD_FOLDERS);
    return rest.length === 0
        && folders.includes(folder)
        && owner === userId
        && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? '');
}

export function parseAttachments(raw: unknown): Attachment[] {
    if (typeof raw !== 'string' || !raw.startsWith('[')) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed)
            ? parsed.filter((a): a is Attachment => typeof a?.key === 'string' && typeof a?.name === 'string')
            : [];
    } catch {
        return [];
    }
}
