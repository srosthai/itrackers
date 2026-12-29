// Tells the site owner on Telegram when someone logs in. Does nothing until both settings are filled in.

import { isFromCloudflare } from './rate-limit.ts';

const REQUEST_TIMEOUT_MS = 10_000;

export interface LoginAlert {
    userId?: string;
    name?: string | null;
    email?: string | null;
    provider?: string;
    ip?: string;
    /** For example "Chrome on Android" */
    device?: string;
    /** For example "Phnom Penh, Cambodia" */
    location?: string;
    /** Where the person is, for example "Asia/Phnom_Penh" */
    timeZone?: string;
}

const OWNER_TIME_ZONE = 'Asia/Phnom_Penh';

/**
 * Location of a visitor, worked out from their IP address by Cloudflare or Vercel. Behind Cloudflare,
 * Vercel only sees Cloudflare's own location. Cloudflare sends the city and time zone once
 * "Add visitor location headers" is on (Rules > Settings > Managed Transforms).
 */
export function getVisitorLocation(headers: Headers): Pick<LoginAlert, 'location' | 'timeZone'> {
    const names = isFromCloudflare(headers)
        ? { country: 'cf-ipcountry', city: 'cf-ipcity', timeZone: 'cf-timezone' }
        : { country: 'x-vercel-ip-country', city: 'x-vercel-ip-city', timeZone: 'x-vercel-ip-timezone' };
    const code = headers.get(names.country);
    let city = headers.get(names.city) ?? '';
    let country = code ?? '';
    try {
        // Vercel sends city names URL-encoded, e.g. "Phnom%20Penh"
        city = decodeURIComponent(city);
        if (code) country = new Intl.DisplayNames('en', { type: 'region' }).of(code) ?? code;
    } catch {
        // Show them as they came
    }
    return {
        location: [city, country].filter(Boolean).join(', ') || undefined,
        timeZone: headers.get(names.timeZone) ?? undefined,
    };
}

/** A readable name for the browser and system. Order matters: Edge and Opera also call themselves Chrome. */
export function getDevice(userAgent: string | null): string {
    const find = (names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(userAgent ?? ''))?.[1];
    const browser = find([[/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
    const system = find([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']]);
    return [browser, system].filter(Boolean).join(' on ') || 'Unknown';
}

/** "29 Dec 2026, 08:05 (Asia/Phnom_Penh, GMT+7)", or nothing for an unknown time zone. */
function formatTime(date: Date, timeZone: string): string | null {
    try {
        const time = date.toLocaleString('en-GB', { timeZone, dateStyle: 'medium', timeStyle: 'short' });
        const offset = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' })
            .formatToParts(date).find((part) => part.type === 'timeZoneName')?.value;
        return `${time} (${timeZone}, ${offset})`;
    } catch {
        return null;
    }
}

export function buildLoginMessage({ userId, name, email, provider, ip, device, location, timeZone }: LoginAlert, now = new Date()): string {
    // Users choose their own name, so keep it short and on one line
    const shownName = name?.replace(/\s+/g, ' ').trim().slice(0, 60) || 'No name';
    const theirTime = timeZone && timeZone !== OWNER_TIME_ZONE ? formatTime(now, timeZone) : null;
    return [
        '🔔 New login on I-Tracker',
        '',
        `👤 Name: ${shownName}`,
        `✉️ Email: ${email || 'Unknown'}`,
        `🆔 User ID: ${userId || 'Unknown'}`,
        `🔑 Login with: ${provider === 'google' ? 'Google' : 'Email and password'}`,
        `📱 Device: ${device || 'Unknown'}`,
        '',
        `🌐 IP: ${ip || 'Unknown'}`,
        `📍 From: ${location || 'Unknown'}`,
        ...(theirTime ? [`🕒 Their time: ${theirTime}`] : []),
        `🕒 ${theirTime ? 'Your time' : 'Time'}: ${formatTime(now, OWNER_TIME_ZONE)}`,
    ].join('\n');
}

/** Never throws: a Telegram problem must not affect the login. */
export async function sendLoginAlert(alert: LoginAlert): Promise<void> {
    const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = process.env;
    if (!token || !chatId) return;
    try {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // Plain text, so a name can't add formatting or a link preview
            body: JSON.stringify({ chat_id: chatId, text: buildLoginMessage(alert), link_preview_options: { is_disabled: true } }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) console.error('Telegram login alert failed with status', response.status);
    } catch {
        // The error itself is not logged, because the address contains the bot's token
        console.error('Telegram login alert could not be sent');
    }
}
