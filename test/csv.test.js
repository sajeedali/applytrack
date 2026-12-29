import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/lib/csv.js';
import { makeApplication } from '../src/lib/model.js';

test('quotes commas, quotes and newlines', () => {
  const app = makeApplication({ title: 'Dev, Senior', company: 'He said "hi"', url: 'https://x.test' });
  app.notes = 'line one\nline two';
  const csv = toCsv([app]);
  const row = csv.split('\r\n')[1];
  assert.match(row, /"Dev, Senior"/);
  assert.match(row, /"He said ""hi"""/);
  assert.match(row, /"line one\nline two"/);
});

test('header row and a BOM for Excel', () => {
  const csv = toCsv([]);
  assert.ok(csv.startsWith('﻿Role,Company,Location,Salary,Status,Saved,Applied,URL,Source,Notes'));
});

test('dates are exported as plain yyyy-mm-dd', () => {
  const app = makeApplication({ title: 'Dev' });
  app.appliedAt = '2026-11-01T10:30:00.000Z';
  const row = toCsv([app]).split('\r\n')[1];
  assert.match(row, /,2026-11-01,/);
});
