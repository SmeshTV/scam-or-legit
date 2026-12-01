import { cases, type Case, type Verdict } from './cases';

export type { Case, Verdict };

export const TOTAL_CASES = cases.length;

// The answer for a given UTC day, so every player on the planet sees the same
// case and the crowd split means something.
export const caseOfTheDay = (day: string): Case => {
  let hash = 0;
  for (let i = 0; i < day.length; i += 1) {
    hash = (hash * 31 + day.charCodeAt(i)) % 1_000_003;
  }
  return cases[hash % cases.length] ?? cases[0]!;
};

export const todayKey = (now = new Date()): string =>
  now.toISOString().slice(0, 10);

export const yesterdayKey = (now = new Date()): string => {
  const prev = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return prev.toISOString().slice(0, 10);
};

export const tomorrowKey = (now = new Date()): string => {
  const next = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return next.toISOString().slice(0, 10);
};

export const minutesUntilNextDay = (now = new Date()): number => {
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  return Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000));
};

export type Vote = Verdict;

export type ScoreBreakdown = {
  base: number;
  speedBonus: number;
  crowdBonus: number;
  total: number;
};

const BASE = 100;
const SPEED_WINDOW_MS = 20_000;

export const scoreVote = (opts: {
  correct: boolean;
  secondsTaken: number;
  crowdAgreed: boolean;
  difficulty: 1 | 2 | 3;
}): ScoreBreakdown => {
  if (!opts.correct) {
    return { base: 0, speedBonus: 0, crowdBonus: 0, total: 0 };
  }
  const difficultyMultiplier = 1 + (opts.difficulty - 1) * 0.5;
  const base = Math.round(BASE * difficultyMultiplier);
  const speedBonus = opts.secondsTaken * 1000 < SPEED_WINDOW_MS ? 25 : 0;
  const crowdBonus = opts.crowdAgreed ? 0 : 60;
  return {
    base,
    speedBonus,
    crowdBonus,
    total: base + speedBonus + crowdBonus,
  };
};

export type Crowd = {
  scam: number;
  legit: number;
};

export const scamShare = (crowd: Crowd): number => {
  const total = crowd.scam + crowd.legit;
  return total === 0 ? 0 : crowd.scam / total;
};

export type StreakState = {
  lastDay: string | null;
  streak: number;
  best: number;
};

export const advanceStreak = (
  state: StreakState,
  day: string,
  now = new Date()
): StreakState => {
  if (state.lastDay === day) {
    return state;
  }
  const prev = new Date(`${state.lastDay ?? '1970-01-01'}T00:00:00Z`);
  const cur = new Date(`${day}T00:00:00Z`);
  const gapDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
  const streak = gapDays === 1 ? state.streak + 1 : 1;
  void now;
  return { lastDay: day, streak, best: Math.max(state.best, streak) };
};

export const resultCard = (opts: {
  day: string;
  correct: boolean;
  points: number;
  streak: number;
  beatCrowd: boolean;
}): string => {
  const row = opts.correct ? '1/1' : '0/1';
  const icon = opts.correct
    ? opts.beatCrowd
      ? 'hard mode win'
      : 'nailed it'
    : 'learned something';
  return [
    `Scam or Legit #${opts.day}`,
    row + '  ' + opts.points + ' pts  streak ' + opts.streak,
    icon,
  ].join('\n');
};
