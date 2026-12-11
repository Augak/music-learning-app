export type Clef = 'treble' | 'bass';
export type ExerciseType = 'staff' | 'names' | 'scales';
export interface Exercise {
  type: ExerciseType;
  clef?: Clef;
  note?: string;
  key?: string;
  answer: string;
  question: string;
  choices: string[];
}
export function createExercise(type: ExerciseType, clef?: Clef, random?: () => number): Exercise;
export function getStaffStep(note: string, clef: Clef): number;
export function makeNameExercise(random?: () => number): Exercise;
export function makeScaleExercise(random?: () => number): Exercise;
export function makeStaffExercise(clef: Clef, random?: () => number): Exercise;
export const SCALE_NOTES: Record<string, string[]>;
