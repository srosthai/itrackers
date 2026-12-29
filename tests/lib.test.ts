// Run with: npm test

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getFileError, isOwnedKey, parseAttachments, MAX_FILE_SIZE } from '../lib/attachments.ts';
import { buildDashboard } from '../lib/dashboard.ts';
import { addDays, addMonths, formatDate, getPeriodRange, isISODate, toISODate } from '../lib/date.ts';
import { getPasswordError } from '../lib/password.ts';
import { clearRateLimit, getClientIp, isRateLimited } from '../lib/rate-limit.ts';
import { buildReport, getMonthRange, getPreviousRange, toCsv } from '../lib/report.ts';
import { createResetToken, getResetTokenUserId, verifyResetToken } from '../lib/reset-token.ts';
import { buildLoginMessage, getDevice, getVisitorLocation, sendLoginAlert } from '../lib/telegram.ts';
import { filterTransactions, summarizeTransactions, UNCATEGORIZED } from '../lib/transaction-filter.ts';
import { cleanSheetAmount, parseTransactionInput } from '../lib/transaction-input.ts';

const ID = '11111111-2222-3333-4444-555555555555';

test('periods use the local calendar day', () => {
    // Early morning in Cambodia is still the previous day in UTC
    const now = new Date(2026, 11, 1, 0, 30);
    assert.equal(toISODate(now), '2026-12-01');
    assert.deepEqual(getPeriodRange('today', now), { startDate: '2026-12-01', endDate: '2026-12-01' });
    assert.deepEqual(getPeriodRange('week', now), { startDate: '2026-11-29', endDate: '2026-12-05' });
    assert.deepEqual(getPeriodRange('month', now), { startDate: '2026-12-01', endDate: '2026-12-31' });
    assert.deepEqual(getPeriodRange('year', now), { startDate: '2026-01-01', endDate: '2026-12-31' });
});

test('date math crosses month and year ends', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addMonths('2026-01', -1), '2025-12');
    assert.equal(isISODate('2028-02-29'), true);
    for (const bad of ['2026-02-30', '2026-2-1', '', null, 'today']) assert.equal(isISODate(bad), false);
});

test('Khmer dates do not depend on browser locale data', () => {
    assert.equal(formatDate('2026-12-29', 'km-KH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), 'អង្គារ 29 ធ្នូ 2026');
    assert.equal(formatDate('2026-12-29', 'en-US', { month: 'short', day: 'numeric' }), 'Dec 29');
});

test('dashboard totals, chart and categories', () => {
    const result = buildDashboard([
        { type: 'income', date: '2026-12-25', amount: '110', categoryId: 'a' },
        { type: 'expense', date: '2026-12-25', amount: '0.1', categoryId: 'b' },
        { type: 'expense', date: '2026-12-31', amount: '0.2', categoryId: 'c' },
        { type: 'expense', date: '2026-11-30', amount: 0.6, categoryId: 'b' },
    ], '2026-12', '2026-12-29');

    assert.equal(result.stats.income.amount, 110);
    assert.equal(result.stats.expense.amount, 0.3);
    assert.equal(result.stats.totalBalance.amount, 109.1);
    assert.equal(result.stats.income.change, null, 'no invented +100% without a previous month');
    assert.equal(result.stats.expense.change, -50);
    assert.equal(result.cashflow.month.length, 31);
    assert.deepEqual(result.cashflow.month[24], { key: '2026-12-25', income: 110, expense: 0.1 });
    assert.deepEqual(result.cashflow.week.map((p) => p.key).slice(-1), ['2026-12-29']);
    assert.equal(result.cashflow.year[10].expense, 0.6);
    assert.deepEqual(result.spendByCategory.map((c) => c.categoryId), ['c', 'b']);
    assert.deepEqual(result.incomeByCategory, [{ categoryId: 'a', amount: 110 }]);
});

test('formatted sheet amounts are still numbers', () => {
    assert.equal(cleanSheetAmount('$1,234.50'), '1234.50');
    assert.equal(cleanSheetAmount('12.5'), '12.5');
    assert.equal(cleanSheetAmount(null), null);
});

test('transaction input is validated on create and edit', () => {
    const valid = { type: 'income', amount: '12.345', date: '2026-12-01', note: ' hi ' };
    assert.deepEqual(parseTransactionInput(valid).data, { type: 'income', amount: 12.35, date: '2026-12-01', note: 'hi' });
    for (const bad of [{ amount: -5 }, { amount: 0 }, { amount: '' }, { amount: null }, { amount: true }, { amount: [] }, { amount: Infinity }, { type: 'x' }, { date: '2026-13-01' }, { currency: 'BTC' }]) {
        assert.ok(parseTransactionInput({ ...valid, ...bad }).error, JSON.stringify(bad));
        assert.ok(parseTransactionInput(bad, { partial: true }).error, JSON.stringify(bad));
    }
    assert.deepEqual(parseTransactionInput({ note: 'x' }, { partial: true }).data, { note: 'x' });
    assert.ok(parseTransactionInput(null).error);
});

test("users can only reach their own files", () => {
    assert.equal(isOwnedKey(`receipts/usr_1/${ID}`, 'usr_1', 'receipt'), true);
    assert.equal(isOwnedKey(`receipts/usr_2/${ID}`, 'usr_1', 'receipt'), false);
    assert.equal(isOwnedKey(`avatars/usr_1/${ID}`, 'usr_1', 'receipt'), false);
    assert.equal(isOwnedKey(`receipts/usr_1/../usr_2/${ID}`, 'usr_1'), false);
    assert.equal(isOwnedKey(`receipts/usr_1/${ID}?x=1`, 'usr_1'), false);
    assert.equal(isOwnedKey(undefined, 'usr_1'), false);
});

test('file rules', () => {
    assert.equal(getFileError('receipt', { size: 10, type: 'application/pdf' }), null);
    assert.equal(getFileError('avatar', { size: 10, type: 'application/pdf' }), 'type');
    assert.equal(getFileError('receipt', { size: 10, type: 'text/html' }), 'type');
    assert.equal(getFileError('receipt', { size: 10, type: 'image/svg+xml' }), 'type');
    assert.equal(getFileError('receipt', { size: MAX_FILE_SIZE + 1, type: 'image/png' }), 'size');
    assert.equal(getFileError('receipt', { size: 0, type: 'image/png' }), 'size');
});

test('stored attachments survive bad or old cell values', () => {
    const file = { key: 'k', name: 'n', size: 1, type: 'image/png' };
    assert.deepEqual(parseAttachments(JSON.stringify([file])), [file]);
    for (const raw of [null, '', 'https://example.com/a.png', '[broken', '[null]']) assert.deepEqual(parseAttachments(raw), []);
});

test('reset links expire, work once and cannot be forged', () => {
    process.env.AUTH_SECRET = 'test-only';
    const now = Date.now();
    const token = createResetToken('usr_1', 'old-hash', now);
    assert.equal(getResetTokenUserId(token), 'usr_1');
    assert.equal(verifyResetToken(token, 'old-hash', now), true);
    assert.equal(verifyResetToken(token, 'new-hash', now), false, 'dead once the password changed');
    assert.equal(verifyResetToken(token, 'old-hash', now + 31 * 60_000), false, 'expired');
    const [, expires, signature] = token.split('.');
    assert.equal(verifyResetToken(`usr_2.${expires}.${signature}`, 'old-hash', now), false);
    assert.equal(verifyResetToken(`usr_1.${Number(expires) + 1}.${signature}`, 'old-hash', now), false);
    for (const bad of [null, '', 'a.b', '.1.x', 'x'.repeat(400)]) assert.equal(getResetTokenUserId(bad), null);
});

test('rate limit blocks after the limit and can be cleared', async () => {
    for (let i = 0; i < 3; i++) assert.equal(await isRateLimited('t', 'a', 3, 60), false);
    assert.equal(await isRateLimited('t', 'a', 3, 60), true);
    assert.equal(await isRateLimited('t', 'b', 3, 60), false);
    await clearRateLimit('t', 'a');
    assert.equal(await isRateLimited('t', 'a', 3, 60), false);
});

test('visitor IP is only taken from Cloudflare', () => {
    const ip = (peer: string, visitor: string) => getClientIp(new Headers({ 'x-forwarded-for': peer, 'cf-connecting-ip': visitor }));
    assert.equal(ip('172.70.1.1', '203.0.113.9'), '203.0.113.9');
    assert.equal(ip('2606:4700::1', '203.0.113.9'), '203.0.113.9');
    assert.equal(ip('198.51.100.7', '203.0.113.9'), '198.51.100.7', 'faked header is ignored');
    assert.equal(getClientIp(new Headers()), 'unknown');
});

test('password rules', () => {
    assert.equal(getPasswordError('12345678'), null);
    for (const bad of [undefined, 12345678, 'short', 'ក'.repeat(25)]) assert.ok(getPasswordError(bad));
});

test('category filter and totals', () => {
    const categories = [{ categoryId: 'food' }, { categoryId: 'lunch', parentCategoryId: 'food' }, { categoryId: 'pay' }];
    const list = [
        { type: 'expense' as const, amount: '0.1', categoryId: 'food', note: 'Market' },
        { type: 'expense' as const, amount: 0.2, categoryId: 'lunch', note: 'Rice' },
        { type: 'income' as const, amount: 10, categoryId: 'pay' },
        { type: 'expense' as const, amount: 5, categoryId: 'deleted' },
    ];
    const amounts = (filters: Parameters<typeof filterTransactions>[1]) => filterTransactions(list, filters, categories).map((tx) => Number(tx.amount));
    assert.deepEqual(amounts({ categoryId: 'food' }), [0.1, 0.2], 'includes subcategories');
    assert.deepEqual(amounts({ categoryId: 'food', isExactCategory: true }), [0.1]);
    assert.deepEqual(amounts({ categoryId: 'lunch' }), [0.2]);
    assert.deepEqual(amounts({ categoryId: UNCATEGORIZED }), [5]);
    assert.deepEqual(amounts({ categoryId: 'food', search: ' RICE ' }), [0.2]);

    assert.deepEqual(summarizeTransactions(list), { count: 4, income: 10, expense: 5.3, net: 4.7, largest: 10, average: 3.83 });
    assert.equal(summarizeTransactions(list.slice(0, 2)).expense, 0.3, 'no floating point drift');
    assert.deepEqual(summarizeTransactions([]), { count: 0, income: 0, expense: 0, net: 0, largest: 0, average: 0 });
});

test('report compares with the period before', () => {
    assert.deepEqual(getPreviousRange(getMonthRange('2026-03')), { start: '2026-02-01', end: '2026-02-28' });
    assert.deepEqual(getPreviousRange({ start: '2026-01-01', end: '2026-12-31' }), { start: '2025-01-01', end: '2025-12-31' });
    assert.deepEqual(getPreviousRange({ start: '2026-01-05', end: '2026-01-07' }), { start: '2026-01-02', end: '2026-01-04' });

    const categories = [{ categoryId: 'food', name: 'Food' }, { categoryId: 'lunch', name: 'Lunch', parentCategoryId: 'food' }];
    const tx = (transactionId: string, type: 'income' | 'expense', date: string, amount: string, categoryId = '') => ({ transactionId, type, date, amount, categoryId });
    const report = buildReport([
        tx('1', 'expense', '2026-03-01', '30', 'lunch'),
        tx('2', 'expense', '2026-03-31', '10', 'deleted'),
        tx('3', 'income', '2026-03-15', '100'),
        tx('4', 'expense', '2026-02-28', '20', 'food'),
        tx('5', 'expense', '2026-04-01', '999', 'food'),
    ], categories, getMonthRange('2026-03'), 'None');

    assert.deepEqual(report.expense, { amount: 40, previous: 20, change: 100 });
    assert.deepEqual(report.income, { amount: 100, previous: 0, change: null });
    assert.deepEqual(report.net, { amount: 60, previous: -20, change: null });
    assert.deepEqual(report.rows.map((r) => r.category).sort(), ['Food › Lunch', 'None', 'None']);
    assert.deepEqual(report.rows.map((r) => r.id), ['2', '3', '1']);
});

test('CSV opens safely in Excel', () => {
    const row = { id: '1', type: 'expense' as const, date: '2026-03-01', amount: 1.5, category: 'Food', note: '' };
    const headers = { date: 'Date', note: 'Note', category: 'Category', income: 'Income', expense: 'Expense' };
    const csv = toCsv([{ ...row, note: '=1+1' }, { ...row, note: 'Rice, "big"', type: 'income' }], headers);
    assert.equal(csv, '\uFEFFDate,Note,Category,Income,Expense\r\n2026-03-01,\'=1+1,Food,,1.50\r\n2026-03-01,"Rice, ""big""",Food,1.50,\r\n');
});

test('login alert shows who and where, and never breaks a login', async (t) => {
    const now = new Date('2026-12-29T01:05:00Z');
    const abroad = getVisitorLocation(new Headers({ 'x-vercel-ip-city': 'New%20York', 'x-vercel-ip-country': 'US', 'x-vercel-ip-timezone': 'America/New_York' }));
    const text = buildLoginMessage({ userId: 'usr_1', name: 'A\nB', email: 'a@example.com', provider: 'google', ip: '203.0.113.7', ...abroad }, now);
    assert.match(text, /Name: A B\n/);
    assert.match(text, /IP: 203\.0\.113\.7/);
    assert.match(text, /From: New York, United States/);
    assert.match(text, /Their time: 28 Dec 2026, 20:05 \(America\/New_York, GMT-5\)/);
    assert.match(text, /Your time: 29 Dec 2026, 08:05 \(Asia\/Phnom_Penh, GMT\+7\)/);

    // Behind Cloudflare, Vercel's headers describe Cloudflare; without it, cf- headers can be faked
    const both = { 'x-vercel-ip-country': 'SG', 'x-vercel-ip-city': 'Singapore', 'cf-ipcountry': 'KH', 'cf-ipcity': 'Phnom Penh', 'cf-timezone': 'Asia/Phnom_Penh' };
    assert.deepEqual(getVisitorLocation(new Headers({ ...both, 'x-forwarded-for': '172.64.0.1' })), { location: 'Phnom Penh, Cambodia', timeZone: 'Asia/Phnom_Penh' });
    assert.equal(getVisitorLocation(new Headers({ ...both, 'x-forwarded-for': '203.0.113.7' })).location, 'Singapore, Singapore');

    assert.equal(getDevice('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'), 'Chrome on Android');
    assert.equal(getDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'), 'Edge on Windows');
    assert.equal(getDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'), 'Safari on iPhone');
    assert.equal(getDevice(null), 'Unknown');

    const unknown = buildLoginMessage({ ...getVisitorLocation(new Headers({ 'x-vercel-ip-city': '%', 'x-vercel-ip-country': '??' })), timeZone: 'Nowhere' }, now);
    assert.match(unknown, /From: %, \?\?/);
    assert.doesNotMatch(unknown, /Their time/);

    const request = t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
    const log = t.mock.method(console, 'error', () => {});
    delete process.env.TELEGRAM_BOT_TOKEN;
    await sendLoginAlert({});
    assert.equal(request.mock.callCount(), 0, 'off until configured');

    process.env.TELEGRAM_BOT_TOKEN = 'test-token';
    process.env.TELEGRAM_CHAT_ID = '1';
    await sendLoginAlert({});
    assert.equal(request.mock.callCount(), 1);
    assert.ok(!JSON.stringify(log.mock.calls[0].arguments).includes('test-token'));
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
});
