import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPlanPrice, validateWorkEmail, filterFaqItems } from './landing.js';

test('formatPlanPrice computes monthly, annual 20% discount, free, and custom plans', () => {
  assert.deepEqual(formatPlanPrice(0, 'monthly'), {
    amount: '$0',
    cadence: 'free forever for core workspaces',
  });
  assert.deepEqual(formatPlanPrice(49, 'monthly'), {
    amount: '$49',
    cadence: 'per workspace / month, billed monthly',
  });
  assert.deepEqual(formatPlanPrice(49, 'annual'), {
    amount: '$39',
    cadence: 'per workspace / month, billed annually',
  });
  assert.deepEqual(formatPlanPrice(null, 'annual'), {
    amount: 'Custom',
    cadence: 'tailored SLA & VPC deployment',
  });
});

test('validateWorkEmail rejects empty/invalid inputs and normalizes valid emails', () => {
  assert.equal(validateWorkEmail('').valid, false);
  assert.equal(validateWorkEmail('not-an-email').valid, false);
  assert.equal(validateWorkEmail('user@domain').valid, false);
  const ok = validateWorkEmail('  CFO@AcmeCorp.io ');
  assert.equal(ok.valid, true);
  assert.equal(ok.email, 'cfo@acmecorp.io');
  assert.equal(ok.error, null);
});

test('filterFaqItems filters across question, answer, and topic case-insensitively', () => {
  const sample = [
    { id: '1', topic: 'Auditing', question: 'How does Gemini scan?', answer: 'Debounced background scan.' },
    { id: '2', topic: 'Exports', question: 'Are CSVs safe?', answer: 'RFC-4180 formula safe.' },
  ];
  assert.equal(filterFaqItems(sample, '').length, 2);
  assert.equal(filterFaqItems(sample, 'csv').length, 1);
  assert.equal(filterFaqItems(sample, 'debounced')[0].id, '1');
  assert.equal(filterFaqItems(sample, 'nonexistent').length, 0);
});
