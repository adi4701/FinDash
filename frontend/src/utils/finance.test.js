import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  mergeMonthlyTrends,
  buildCategoryBreakdown,
  computeSavingsRate,
  getDateRangeParams,
  getInitials,
} from './finance.js';

test('formatCurrency formats signed and unsigned USD amounts', () => {
  assert.equal(formatCurrency(5700), '$5,700.00');
  assert.equal(formatCurrency(450, { signed: true }), '+$450.00');
  assert.equal(formatCurrency(-1200, { signed: true }), '-$1,200.00');
});

test('mergeMonthlyTrends combines income and expense for the same month and sorts chronologically', () => {
  const raw = [
    { _id: { year: 2026, month: 12, type: 'expense' }, total: 1650 },
    { _id: { year: 2026, month: 11, type: 'income' }, total: 4000 },
    { _id: { year: 2026, month: 12, type: 'income' }, total: 5700 },
  ];
  const merged = mergeMonthlyTrends(raw);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].key, '2026-11');
  assert.equal(merged[0].income, 4000);
  assert.equal(merged[0].expense, 0);
  assert.equal(merged[1].key, '2026-12');
  assert.equal(merged[1].income, 5700);
  assert.equal(merged[1].expense, 1650);
  assert.equal(merged[1].net, 4050);
});

test('buildCategoryBreakdown computes shares and sorts descending', () => {
  const raw = [
    { _id: { type: 'expense', category: 'Rent' }, total: 1000 },
    { _id: { type: 'income', category: 'Salary' }, total: 3000 },
  ];
  const result = buildCategoryBreakdown(raw);
  assert.equal(result[0].category, 'Salary');
  assert.equal(result[0].share, 75);
  assert.equal(result[1].category, 'Rent');
  assert.equal(result[1].share, 25);
});

test('computeSavingsRate handles positive and zero income', () => {
  assert.equal(computeSavingsRate(5000, 1500), 70);
  assert.equal(computeSavingsRate(0, 500), null);
});

test('getDateRangeParams returns startDate for month and 90d and empty object for all', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z');
  assert.deepEqual(getDateRangeParams('all', fixedNow), {});
  assert.equal(getDateRangeParams('month', fixedNow).startDate, '2026-12-01T00:00:00.000Z');
  assert.ok(getDateRangeParams('90d', fixedNow).startDate);
});

test('getInitials extracts clean two-letter monograms', () => {
  assert.equal(getInitials('Admin User'), 'AU');
  assert.equal(getInitials('Treasury'), 'TR');
  assert.equal(getInitials(''), '?');
});
