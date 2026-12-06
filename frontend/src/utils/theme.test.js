import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialTheme, getNextTheme } from './theme.js';

test('resolveInitialTheme honors explicit saved theme over system preference', () => {
  assert.equal(resolveInitialTheme({ savedTheme: 'dark', prefersDark: false }), 'dark');
  assert.equal(resolveInitialTheme({ savedTheme: 'light', prefersDark: true }), 'light');
});

test('resolveInitialTheme falls back to system preference when saved theme is missing or invalid', () => {
  assert.equal(resolveInitialTheme({ savedTheme: null, prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ savedTheme: undefined, prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ savedTheme: 'sepia', prefersDark: true }), 'dark');
});

test('getNextTheme alternates cleanly between light and dark', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
});
