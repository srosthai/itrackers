// =====================================================
// FILE STORAGE (Cloudflare R2, private bucket)
//
// The browser uploads straight to R2 with a short-lived
// signed URL, so files never pass through our server.
// =====================================================

import { AwsV4Signer } from 'aws4fetch';
import { MAX_ATTACHMENTS, UPLOAD_FOLDERS, getFileError, isOwnedKey, type Attachment, type UploadKind } from './attachments';

const UPLOAD_EXPIRY_SECONDS = 300;
const DOWNLOAD_EXPIRY_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 10_000;

function getConfig() {
    const { R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
    if (!R2_ACCOUNT_ID || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return null;
    return {
        baseUrl: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
    };
}

export function isStorageConfigured(): boolean {
    return getConfig() !== null;
}

async function signUrl(method: string, key: string, expires: number, options: { headers?: Record<string, string>; query?: Record<string, string> } = {}) {
    const config = getConfig();
    if (!config) throw new Error('File storage is not configured. Set the R2_* environment variables.');

    const url = new URL(`${config.baseUrl}/${key}`);
    url.searchParams.set('X-Amz-Expires', String(expires));
    for (const [name, value] of Object.entries(options.query ?? {})) url.searchParams.set(name, value);

    const signed = await new AwsV4Signer({
        method,
        url: url.toString(),
        headers: options.headers,
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        service: 's3',
        region: 'auto',
        signQuery: true,
        allHeaders: true,
    }).sign();

    return signed.url.toString();
}

/** The signature covers type and size, so the URL can't be used for a different file. */
export async function createUpload(userId: string, kind: UploadKind, file: { size: number; type: string }) {
    const key = `${UPLOAD_FOLDERS[kind]}/${userId}/${crypto.randomUUID()}`;
    const url = await signUrl('PUT', key, UPLOAD_EXPIRY_SECONDS, {
        headers: { 'content-type': file.type, 'content-length': String(file.size) },
    });
    return { key, url };
}

export function createDownloadUrl(key: string): Promise<string> {
    return signUrl('GET', key, DOWNLOAD_EXPIRY_SECONDS, { query: { 'response-content-disposition': 'inline' } });
}

/** Read size and type from R2 itself instead of trusting the browser. */
export async function getStoredFile(key: string): Promise<{ size: number; type: string } | null> {
    const response = await fetch(await signUrl('HEAD', key, 60), {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Storage HEAD failed with status ${response.status}`);
    return {
        size: Number(response.headers.get('content-length')),
        type: response.headers.get('content-type') ?? '',
    };
}

/** Best effort: a leftover file must not fail the user's request. */
export async function deleteFiles(keys: string[]): Promise<void> {
    if (keys.length === 0 || !isStorageConfigured()) return;
    const results = await Promise.allSettled(keys.map(async (key) => {
        const response = await fetch(await signUrl('DELETE', key, 60), {
            method: 'DELETE',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`status ${response.status}`);
    }));
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed > 0) console.error(`Could not delete ${failed} stored file(s)`);
}

/** Check the attachments sent by a client. Files already on the record are kept as stored. */
export async function resolveAttachments(
    input: unknown,
    userId: string,
    existing: Attachment[] = [],
): Promise<{ attachments: Attachment[] } | { error: string }> {
    if (!Array.isArray(input)) return { error: 'Attachments must be a list' };
    if (input.length > MAX_ATTACHMENTS) return { error: `You can attach up to ${MAX_ATTACHMENTS} files` };

    const attachments = await Promise.all(input.map(async (item): Promise<Attachment | null> => {
        const key = item?.key;
        if (!isOwnedKey(key, userId, 'receipt')) return null;

        const saved = existing.find((a) => a.key === key);
        if (saved) return saved;

        const file = await getStoredFile(key);
        if (!file || getFileError('receipt', file)) return null;
        return { key, name: String(item.name || 'file').slice(0, 120), ...file };
    }));

    if (attachments.some((a) => a === null)) return { error: 'One of the files is missing or not allowed' };
    const unique = new Map(attachments.map((a) => [a!.key, a!]));
    return { attachments: [...unique.values()] };
}
