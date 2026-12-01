import { cases, type Case } from '../shared/cases';
import { readPool, type DynamicCase } from './store';

export type AnyCase = Case | DynamicCase;

const hashDay = (day: string): number => {
  let hash = 0;
  for (let i = 0; i < day.length; i += 1) {
    hash = (hash * 31 + day.charCodeAt(i)) % 1_000_003;
  }
  return hash;
};

/**
 * Handwritten cases first, then everything the community got approved, so the
 * rotation grows without ever losing the curated set.
 */
export const pickCase = async (day: string): Promise<AnyCase> => {
  const { gameCase } = await locateCase(day);
  return gameCase;
};

export const locateCase = async (
  day: string
): Promise<{ gameCase: AnyCase; number: number; size: number }> => {
  const pool = await readPool();
  const all: AnyCase[] = [...cases, ...pool];
  const index = hashDay(day) % all.length;
  const gameCase = all[index] ?? all[0] ?? cases[0];
  if (!gameCase) {
    throw new Error('case rotation is empty');
  }
  return { gameCase, number: index + 1, size: all.length };
};

export const rotationSize = async (): Promise<number> =>
  cases.length + (await readPool()).length;
