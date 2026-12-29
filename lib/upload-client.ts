import type { Attachment, UploadKind } from './attachments';

/** Upload one file from the browser. Throws if any step fails. */
export async function uploadFile(kind: UploadKind, file: File): Promise<Attachment> {
    const response = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, size: file.size, type: file.type }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.error || 'Upload failed');

    const upload = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
    if (!upload.ok) throw new Error('Upload failed');

    return { key: data.key, name: file.name, size: file.size, type: file.type };
}
