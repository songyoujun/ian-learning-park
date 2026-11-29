import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORD_GRADES,
  WORD_UNITS,
  findWordUnit,
  newWordRound,
  updateWordInput,
  wordAccuracy,
} from '../lib/common-words.ts';

test('K–5 includes 360 original curated words in 36 stable groups', () => {
  assert.deepEqual(
    WORD_GRADES.map((grade) => grade.id),
    ['k', 'g1', 'g2', 'g3', 'g4', 'g5'],
  );
  assert.equal(WORD_UNITS.length, 36);
  assert.equal(new Set(WORD_UNITS.map((unit) => unit.id)).size, 36);
  for (const grade of WORD_GRADES) {
    const words = grade.units.flatMap((unit) => unit.words);
    assert.equal(words.length, 60, grade.id);
    assert.equal(
      new Set(words.map((entry) => entry.word)).size,
      60,
      `no duplicates in ${grade.id}`,
    );
    for (const unit of grade.units) {
      assert.equal(unit.words.length, 10);
      assert.equal(findWordUnit(unit.id), unit);
      for (const entry of unit.words) {
        assert.match(entry.word, /^[A-Za-z]+$/);
        assert.ok(entry.meaning.trim());
      }
    }
  }
  assert.equal(findWordUnit('invalid'), undefined);
  assert.equal(findWordUnit(null), undefined);
});

test('calendar contains all correctly capitalized weekdays and months', () => {
  const all = new Set(
    WORD_UNITS.flatMap((unit) => unit.words.map((entry) => entry.word)),
  );
  for (const word of [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]) {
    assert.ok(all.has(word), word);
  }
});

test('correct words advance automatically; wrong letters and pasted text do not', () => {
  const unit = WORD_UNITS[0];
  let state = newWordRound();
  state = updateWordInput(state, 'A', unit.words);
  assert.equal(state.typed, '');
  assert.equal(state.mistakes, 1);
  state = updateWordInput(state, 'a', unit.words);
  assert.equal(state.typed, '', 'completed word clears the input immediately');
  assert.equal(state.index, 1);
  state = updateWordInput(state, 'i', unit.words);
  assert.equal(state.mistakes, 2);
  assert.equal(state.typed, '');
  state = updateWordInput(state, 'I', unit.words);
  assert.equal(state.index, 2, 'uppercase I advances automatically');
  assert.equal(updateWordInput(state, 'the', unit.words), state);
  state = updateWordInput(state, 't', unit.words);
  assert.equal(state.index, 2, 'partial word does not advance');
  state = updateWordInput(state, '', unit.words);
  assert.equal(state.typed, '');
  for (let index = state.index; index < unit.words.length; index++) {
    for (const character of unit.words[index].word)
      state = updateWordInput(state, state.typed + character, unit.words);
    assert.equal(
      state.index,
      index + 1,
      'each final letter advances exactly once',
    );
    assert.equal(state.typed, '');
  }
  assert.equal(state.index, 10);
  assert.equal(state.mistakes, 2);
  assert.equal(updateWordInput(state, 'a', unit.words), state);
  assert.equal(wordAccuracy(unit, 0), 100);
  const chars = unit.words.reduce((sum, entry) => sum + entry.word.length, 0);
  assert.equal(wordAccuracy(unit, chars), 50);
});

test('continuous input advances through every grade without clicks or Enter', () => {
  for (const unit of WORD_UNITS) {
    let state = newWordRound();
    for (const entry of unit.words) {
      for (const character of entry.word) {
        state = updateWordInput(state, state.typed + character, unit.words);
      }
    }
    assert.equal(state.index, unit.words.length, unit.id);
    assert.equal(state.typed, '');
    assert.equal(state.mistakes, 0);
    assert.equal(
      updateWordInput(state, 'x', unit.words),
      state,
      'finished round stays frozen',
    );
  }
});
