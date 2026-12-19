'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createExercise, getStaffStep, makeScaleExercise, SCALE_NOTES } = require('../src/music.js');

const fixedRandom = () => 0.37;

test('staff positions use the correct treble and bass bottom lines', () => {
  assert.equal(getStaffStep('E4', 'treble'), 0);
  assert.equal(getStaffStep('F4', 'treble'), 1);
  assert.equal(getStaffStep('G2', 'bass'), 0);
  assert.equal(getStaffStep('A2', 'bass'), 1);
});

test('staff-note questions offer a unique correct answer in either clef', () => {
  for (const clef of ['treble', 'bass']) {
    const exercise = createExercise('staff', clef, fixedRandom);
    assert.equal(exercise.type, 'staff');
    assert.equal(exercise.clef, clef);
    assert.ok(exercise.choices.includes(exercise.answer));
    assert.equal(new Set(exercise.choices).size, exercise.choices.length);
    assert.equal(exercise.choices.length, 4);
  }
});

test('note-name question has readable, distinct notation choices', () => {
  const exercise = createExercise('names', 'treble', fixedRandom);
  assert.match(exercise.question, /octave 4/);
  assert.ok(exercise.choices.includes(exercise.answer));
  assert.equal(new Set(exercise.choices).size, exercise.choices.length);
  assert.match(exercise.answer, /^[A-G][♯♭]?4$/);
});

test('major-scale data includes correctly spelled common sharp and flat keys', () => {
  assert.deepEqual(SCALE_NOTES.G, ['G', 'A', 'B', 'C', 'D', 'E', 'F♯']);
  assert.deepEqual(SCALE_NOTES.F, ['F', 'G', 'A', 'B♭', 'C', 'D', 'E']);
  assert.deepEqual(SCALE_NOTES['B♭'], ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A']);
  const exercise = makeScaleExercise(fixedRandom);
  assert.ok(exercise.choices.includes(exercise.answer));
  assert.equal(new Set(exercise.choices).size, exercise.choices.length);
  assert.equal(exercise.answer.split(' · ').length, 7);
});

test('all configured major scales follow the major-step pattern', () => {
  const naturalSemitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const expectedIntervals = [2, 2, 1, 2, 2, 2];
  for (const [key, notes] of Object.entries(SCALE_NOTES)) {
    const pitches = notes.map((note) => {
      const match = /^([A-G])([♯♭])?$/.exec(note);
      assert.ok(match, `Valid scale spelling: ${key} ${note}`);
      return (naturalSemitones[match[1]] + (match[2] === '♯' ? 1 : match[2] === '♭' ? -1 : 0) + 12) % 12;
    });
    const ascending = [pitches[0]];
    for (const pitch of pitches.slice(1)) {
      let next = pitch;
      while (next <= ascending.at(-1)) next += 12;
      ascending.push(next);
    }
    assert.deepEqual(ascending.slice(1).map((pitch, i) => pitch - ascending[i]), expectedIntervals, key);
  }
});

test('generated exercises always include exactly one correct choice', () => {
  let seed = 123456789;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 80; i += 1) {
    const type = ['staff', 'names', 'scales'][i % 3];
    const clef = i % 2 ? 'treble' : 'bass';
    const exercise = createExercise(type, clef, random);
    assert.equal(exercise.choices.filter((choice) => choice === exercise.answer).length, 1);
    assert.equal(new Set(exercise.choices).size, exercise.choices.length);
  }
});

test('unsupported exercise type and clef fail clearly', () => {
  assert.throws(() => createExercise('melody'), /Unsupported exercise type/);
  assert.throws(() => getStaffStep('E4', 'alto'), /Unsupported clef/);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeServiceUrl } = require('../src/service-url.cjs');

test('normalizes a configured HTTPS service base URL', () => {
  assert.equal(normalizeServiceUrl(' https://music.example/api/ '), 'https://music.example/api');
});

test('allows localhost HTTP for local development', () => {
  assert.equal(normalizeServiceUrl('http://127.0.0.1:8000/'), 'http://127.0.0.1:8000');
});

test('an empty value clears the configured service URL', () => {
  assert.equal(normalizeServiceUrl('  '), '');
});

test('rejects malformed URLs and unsupported protocols', () => {
  assert.throws(() => normalizeServiceUrl('not a url'), /valid full service URL/);
  assert.throws(() => normalizeServiceUrl('ftp://music.example'), /http:\/\/ or https:\/\//);
});

test('rejects embedded credentials and URL parameters', () => {
  assert.throws(() => normalizeServiceUrl('https://user:secret@music.example'), /usernames and passwords/);
  assert.throws(() => normalizeServiceUrl('https://music.example?token=secret'), /query string or fragment/);
  assert.throws(() => normalizeServiceUrl('https://music.example/#private'), /query string or fragment/);
});
