import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toItem, shiftDatesToToday } from '../scripts/make-seed.mjs';

test('converts values to DynamoDB attribute values', () => {
  assert.deepEqual(
    toItem({ s: 'x', n: 87, b: true, z: null, l: ['a'], m: { k: 1 } }),
    { s: { S: 'x' }, n: { N: '87' }, b: { BOOL: true }, z: { NULL: true }, l: { L: [{ S: 'a' }] }, m: { M: { k: { N: '1' } } } },
  );
});

test('shifts dates so the newest listing is today, keeping gaps and nulls', () => {
  const out = shiftDatesToToday(
    [
      { datePosted: '2025-12-30', applicationDeadline: '2026-01-05' },
      { datePosted: '2025-12-25', applicationDeadline: null },
    ],
    new Date(2026, 2, 1), // 1 March 2026, local
  );
  assert.deepEqual(out, [
    { datePosted: '2026-03-01', applicationDeadline: '2026-03-07' },
    { datePosted: '2026-02-24', applicationDeadline: null },
  ]);
});
