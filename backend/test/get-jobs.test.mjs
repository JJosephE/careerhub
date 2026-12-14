import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHandler } from '../get-jobs/index.mjs';

const jobs = [
  { id: 'a', profileId: 'tech', datePosted: '2026-01-01' },
  { id: 'b', profileId: 'tech', datePosted: '2026-03-01' },
];
const event = (qs) => ({ queryStringParameters: qs });

test('returns the profile’s jobs, newest first, with JSON and cache headers', async () => {
  const seen = [];
  const handler = buildHandler(async (p) => { seen.push(p); return [...jobs]; });
  const res = await handler(event({ profile: 'tech' }));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(seen, ['tech']);
  assert.equal(res.headers['Content-Type'], 'application/json');
  assert.match(res.headers['Cache-Control'], /max-age=300/);
  assert.deepEqual(JSON.parse(res.body).map((j) => j.id), ['b', 'a']);
});

test('returns an empty array when the profile has no jobs', async () => {
  const res = await buildHandler(async () => [])(event({ profile: 'legal' }));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), []);
});

for (const qs of [undefined, {}, { profile: '' }, { profile: 'admin' }, { profile: 'TECH' }, { profile: 'tech,legal' }]) {
  test(`rejects invalid profile ${JSON.stringify(qs)} with 400 and never queries`, async () => {
    let called = false;
    const res = await buildHandler(async () => { called = true; return []; })(event(qs));
    assert.equal(res.statusCode, 400);
    assert.equal(called, false);
  });
}

test('hides internal errors from the caller and logs them', async (t) => {
  const logged = [];
  t.mock.method(console, 'error', (msg) => logged.push(msg));
  const handler = buildHandler(async () => { throw Object.assign(new Error('secret table detail'), { name: 'AccessDeniedException' }); });
  const res = await handler(event({ profile: 'tech' }));
  assert.equal(res.statusCode, 500);
  assert.doesNotMatch(res.body, /secret|AccessDenied/);
  assert.match(logged[0], /AccessDeniedException/);
});

test('handles an event with no query string at all', async () => {
  const res = await buildHandler(async () => [])({});
  assert.equal(res.statusCode, 400);
});
