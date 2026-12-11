'use strict';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SCALE_NOTES = {
  C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  G: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'],
  D: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯'],
  A: ['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯'],
  F: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'],
  'B♭': ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'],
};
const DISPLAY_ACCIDENTALS = { natural: '', sharp: '♯', flat: '♭' };

function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pick(items, random = Math.random) {
  return items[Math.floor(random() * items.length)];
}

function makeChoices(answer, pool, random = Math.random, count = 4) {
  const distractors = shuffled([...new Set(pool.filter((item) => item !== answer))], random)
    .slice(0, count - 1);
  return shuffled([answer, ...distractors], random);
}

function noteIndex(note) {
  const match = /^([A-G])(\d+)$/.exec(note);
  if (!match) throw new Error(`Invalid natural pitch: ${note}`);
  return Number(match[2]) * 7 + LETTERS.indexOf(match[1]);
}

function getStaffStep(note, clef) {
  const bottomLine = clef === 'treble' ? 'E4' : clef === 'bass' ? 'G2' : null;
  if (!bottomLine) throw new Error(`Unsupported clef: ${clef}`);
  return noteIndex(note) - noteIndex(bottomLine);
}

function makeStaffExercise(clef, random = Math.random) {
  const notes = clef === 'treble'
    ? ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5']
    : ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'];
  const answer = pick(notes, random);
  return {
    type: 'staff',
    clef,
    note: answer,
    answer,
    question: `Name the note shown in ${clef} clef.`,
    choices: makeChoices(answer, notes, random),
  };
}

function makeNameExercise(random = Math.random) {
  const letter = pick(LETTERS, random);
  const accidental = pick(['natural', 'sharp', 'flat'], random);
  const answer = `${letter}${DISPLAY_ACCIDENTALS[accidental]}4`;
  const accidentalWords = { natural: 'natural', sharp: 'sharp', flat: 'flat' };
  return {
    type: 'names',
    answer,
    question: `How do you write ${letter} ${accidentalWords[accidental]} in octave 4?`,
    choices: makeChoices(answer, ['natural', 'sharp', 'flat'].map((kind) => `${letter}${DISPLAY_ACCIDENTALS[kind]}4`), random),
  };
}

function scaleLabel(notes) {
  return notes.join(' · ');
}

function makeScaleExercise(random = Math.random) {
  const keys = Object.keys(SCALE_NOTES);
  const key = pick(keys, random);
  const answer = scaleLabel(SCALE_NOTES[key]);
  const pool = keys.map((keyName) => scaleLabel(SCALE_NOTES[keyName]));
  return {
    type: 'scales',
    key,
    answer,
    question: `Choose the notes of the ${key} major scale, ascending.`,
    choices: makeChoices(answer, pool, random),
  };
}

function createExercise(type, clef = 'treble', random = Math.random) {
  if (type === 'staff') return makeStaffExercise(clef, random);
  if (type === 'names') return makeNameExercise(random);
  if (type === 'scales') return makeScaleExercise(random);
  throw new Error(`Unsupported exercise type: ${type}`);
}

module.exports = {
  createExercise,
  getStaffStep,
  makeNameExercise,
  makeScaleExercise,
  makeStaffExercise,
  SCALE_NOTES,
};
