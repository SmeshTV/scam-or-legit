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
  const pool = await readPool();
  const all: AnyCase[] = [...cases, ...pool];
  const chosen = all[hashDay(day) % all.length] ?? all[0] ?? cases[0];
  if (!chosen) {
    throw new Error('case rotation is empty');
  }
  return chosen;
};

export const rotationSize = async (): Promise<number> =>
  cases.length + (await readPool()).length;
