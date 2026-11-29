// Run against the local preview only: node tests/alphabet-api.mjs
import assert from 'node:assert/strict';
const base = 'http://localhost:3000';
const json = { 'Content-Type': 'application/json' };
async function register() {
  const response = await fetch(`${base}/api/profile`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({
      action: 'register',
      username: `qa_${crypto.randomUUID().slice(0, 10)}`,
      password: '4826',
    }),
  });
  assert.equal(response.status, 200);
  return response.headers.get('set-cookie').split(';')[0];
}
const cookie = await register();
const headers = { ...json, Cookie: cookie };
const before = await (await fetch(`${base}/api/profile`, { headers })).json();
assert.equal((await fetch(`${base}/api/alphabet-race`)).status, 401);
async function post(value) {
  return fetch(`${base}/api/alphabet-race`, {
    method: 'POST',
    headers,
    body: JSON.stringify(value),
  });
}
const run = {
  id: crypto.randomUUID(),
  elapsedMs: 5000,
  mistakes: 2,
  completedLetters: 26,
};
assert.equal((await post({ ...run, completedLetters: 25 })).status, 400);
assert.equal((await post({ ...run, elapsedMs: -1 })).status, 400);
assert.equal((await post(null)).status, 400);
assert.equal((await post(run)).status, 200);
// Retrying a run cannot replace its original time or turn it into a flawless run.
assert.equal(
  (await post({ ...run, elapsedMs: 1000, mistakes: 0 })).status,
  200,
);
let records = await (
  await fetch(`${base}/api/alphabet-race`, { headers })
).json();
assert.deepEqual(records, {
  fastest: { elapsedMs: 5000, mistakes: 2 },
  flawlessMs: null,
});
assert.equal(
  (
    await post({
      ...run,
      id: crypto.randomUUID(),
      elapsedMs: 7000,
      mistakes: 0,
    })
  ).status,
  200,
);
records = await (await fetch(`${base}/api/alphabet-race`, { headers })).json();
assert.deepEqual(records, {
  fastest: { elapsedMs: 5000, mistakes: 2 },
  flawlessMs: 7000,
});
assert.equal((await post({ ...run, mode: 'invalid' })).status, 400);
assert.equal(
  (await fetch(`${base}/api/alphabet-race?mode=invalid`, { headers })).status,
  400,
);
assert.deepEqual(
  await (
    await fetch(`${base}/api/alphabet-race?mode=guided`, { headers })
  ).json(),
  { fastest: null, flawlessMs: null },
);
assert.equal(
  (
    await post({
      ...run,
      id: crypto.randomUUID(),
      mode: 'guided',
      elapsedMs: 1500,
      mistakes: 0,
    })
  ).status,
  200,
);
assert.deepEqual(
  await (
    await fetch(`${base}/api/alphabet-race?mode=guided`, { headers })
  ).json(),
  { fastest: { elapsedMs: 1500, mistakes: 0 }, flawlessMs: 1500 },
);
assert.deepEqual(
  await (
    await fetch(`${base}/api/alphabet-race?mode=blind`, { headers })
  ).json(),
  records,
);
const other = await register();
const isolated = await (
  await fetch(`${base}/api/alphabet-race`, { headers: { Cookie: other } })
).json();
assert.deepEqual(isolated, { fastest: null, flawlessMs: null });
const after = await (await fetch(`${base}/api/profile`, { headers })).json();
assert.equal(after.profile.currentLesson, before.profile.currentLesson);
assert.deepEqual(
  after.profile.completedLessons,
  before.profile.completedLessons,
);
console.log(
  'PASS: authentication, invalid input, idempotent save, separate guided/blind records, separate speed/flawless records, player isolation, unchanged lesson progress',
);
