import test from 'node:test';
import assert from 'node:assert/strict';
import { ALPHABET, advanceRace, newRace } from '../lib/alphabet-race.ts';
import { macKeyboardRows, shiftedKeys } from '../lib/mac-keyboard.ts';

test('only lowercase letters in order advance; first a starts and z freezes timer', () => {
  let state = newRace('ready');
  state = advanceRace(state, 'A', 50);
  assert.equal(state.index, 0);
  assert.equal(state.mistakes, 1);
  assert.equal(state.startedAt, null);
  state = advanceRace(state, 'a', 1000);
  state = advanceRace(state, 'c', 1050);
  assert.equal(state.index, 1);
  assert.equal(state.mistakes, 2);
  assert.equal(advanceRace(state, 'Backspace', 1080), state);
  for (let i = 1; i < 26; i++)
    state = advanceRace(state, ALPHABET[i], 1000 + i * 100);
  assert.equal(state.phase, 'finished');
  assert.equal(state.index, 26);
  assert.equal(state.elapsedMs, 2500);
  assert.equal(advanceRace(state, 'a', 9000), state);
  assert.deepEqual(newRace('ready'), {
    phase: 'ready',
    index: 0,
    mistakes: 0,
    startedAt: null,
    elapsedMs: 0,
    feedback: '',
  });
});

test('idle ignores typing and rapid sequential input does not lose letters', () => {
  const idle = newRace();
  assert.equal(advanceRace(idle, 'a', 0), idle);
  let state = newRace('ready');
  for (const [i, letter] of [...ALPHABET].entries())
    state = advanceRace(state, letter, i);
  assert.equal(state.phase, 'finished');
  assert.equal(state.elapsedMs, 25);
  assert.equal(state.mistakes, 0);
});

test('Mac ANSI has complete printable rows and correct physical stagger', () => {
  const expected = [
    '`1234567890-=',
    'qwertyuiop[]\\',
    "asdfghjkl;'",
    'zxcvbnm,./',
  ];
  expected.forEach((row, i) =>
    assert.equal(
      macKeyboardRows[i]
        .filter((k) => k.base.length === 1)
        .map((k) => k.base)
        .join(''),
      row,
    ),
  );
  for (const row of macKeyboardRows)
    assert.equal(
      row.reduce((sum, k) => sum + (k.units ?? 4), 0),
      60,
    );
  const position = (key) => {
    for (const row of macKeyboardRows) {
      let x = 0;
      for (const k of row) {
        if (k.base === key) return x / 4;
        x += k.units ?? 4;
      }
    }
  };
  assert.equal(position('q') - position('1'), 0.5);
  assert.equal(position('a') - position('q'), 0.25);
  assert.equal(position('z') - position('a'), 0.5);
  assert.equal(position('j') - position('u'), 0.25);
  assert.equal(position('Backspace'), 13);
  assert.equal(position(' '), 4.25);
  assert.deepEqual(
    shiftedKeys,
    Object.fromEntries(
      [...'~!@#$%^&*()_+{}|:"<>?'].map((s, i) => [
        s,
        "`1234567890-=[]\\;',./"[i],
      ]),
    ),
  );
});
