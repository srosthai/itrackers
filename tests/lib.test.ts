// Run with: npm test

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getFileError, isOwnedKey, parseAttachments, MAX_FILE_SIZE } from '../lib/attachments.ts';
import { buildDashboard } from '../lib/dashboard.ts';
import { addDays, addMonths, formatDate, getPeriodRange, isISODate, toISODate } from '../lib/date.ts';
import { parseTransactionInput } from '../lib/transaction-input.ts';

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
