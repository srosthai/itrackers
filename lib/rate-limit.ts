// =====================================================
// RATE LIMITING
//
// Counts attempts in Upstash Redis, shared by all server
// instances. Without Redis each instance counts on its
// own: weaker, but still slows down password guessing.
// =====================================================

import { createHash } from 'node:crypto';
import { BlockList, isIP } from 'node:net';

const REQUEST_TIMEOUT_MS = 2_000;
const MAX_LOCAL_KEYS = 10_000;

// https://www.cloudflare.com/ips
const cloudflare = new BlockList();
for (const range of [
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
    '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
    '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
    '2a06:98c0::/29', '2c0f:f248::/32',
]) {
    const [address, prefix] = range.split('/');
    cloudflare.addSubnet(address, Number(prefix), address.includes(':') ? 'ipv6' : 'ipv4');
}

const getPeer = (headers: Headers) => headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';

/** Whether the request really came through Cloudflare. If not, its cf- headers can be faked. */
export function isFromCloudflare(headers: Headers): boolean {
    const peer = getPeer(headers);
    const version = isIP(peer);
    return !!version && cloudflare.check(peer, version === 6 ? 'ipv6' : 'ipv4');
}

/**
 * Vercel sets x-forwarded-for to whoever connected to it, which is Cloudflare for
 * the public domain. cf-connecting-ip has the visitor, but anyone calling Vercel
 * directly can fake it, so it only counts when Cloudflare made the connection.
 */
export function getClientIp(headers: Headers): string {
    const peer = getPeer(headers);
    if (!isIP(peer)) return 'unknown';

    const visitor = headers.get('cf-connecting-ip') ?? '';
    return isIP(visitor) && isFromCloudflare(headers) ? visitor : peer;
}

// Hashed, so emails and IP addresses are not stored
const getKey = (action: string, id: string) =>
    `rate:${action}:${createHash('sha256').update(id).digest('hex').slice(0, 32)}`;

async function redis(commands: (string | number)[][]): Promise<unknown[] | null> {
    // Vercel's Upstash integration uses the KV_ names
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    if (!url || !token) return null;

    try {
        const response = await fetch(`${url.replace(/\/$/, '')}/multi-exec`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify(commands),
            cache: 'no-store',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`status ${response.status}`);
        const results: { result?: unknown }[] = await response.json();
        return results.map((r) => r.result);
    } catch (error) {
        console.error('Rate limit store unavailable, counting locally:', error instanceof Error ? error.message : error);
        return null;
    }
}

const local = new Map<string, { count: number; expires: number }>();

function countLocally(key: string, windowSeconds: number): number {
    const now = Date.now();
    let entry = local.get(key);
    if (!entry || entry.expires <= now) {
        if (local.size >= MAX_LOCAL_KEYS) {
            for (const [k, v] of local) if (v.expires <= now) local.delete(k);
            if (local.size >= MAX_LOCAL_KEYS) local.delete(local.keys().next().value!);
        }
        entry = { count: 0, expires: now + windowSeconds * 1000 };
        local.set(key, entry);
    }
    return ++entry.count;
}

/** Record one attempt. True when there were more than `limit` in the window. */
export async function isRateLimited(action: string, id: string, limit: number, windowSeconds: number): Promise<boolean> {
    const key = getKey(action, id);
    const results = await redis([['SET', key, 0, 'EX', windowSeconds, 'NX'], ['INCR', key]]);
    const count = typeof results?.[1] === 'number' ? results[1] : countLocally(key, windowSeconds);
    return count > limit;
}

export async function clearRateLimit(action: string, id: string): Promise<void> {
    const key = getKey(action, id);
    local.delete(key);
    await redis([['DEL', key]]);
}
