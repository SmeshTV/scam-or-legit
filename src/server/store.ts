import { redis } from '@devvit/web/server';

const g = redis.global;

export const dayVotesKey = (day: string, choice: 'scam' | 'legit'): string =>
  `sol:day:${day}:${choice}`;

export const dayPlayersKey = (day: string): string => `sol:day:${day}:players`;

export const userKey = (username: string, field: string): string =>
  `sol:u:${username}:${field}`;

export const weekKey = (week: string): string => `sol:lb:${week}`;

export const QUEUE_KEY = 'sol:queue';

const asNumber = (value: string | null | undefined): number => {
  const parsed = Number.parseInt(value ?? '0', 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const readCrowd = async (
  day: string
): Promise<{ scam: number; legit: number; players: number }> => {
  const [scam, legit, players] = await g.mGet([
    dayVotesKey(day, 'scam'),
    dayVotesKey(day, 'legit'),
    dayPlayersKey(day),
  ]);
  return {
    scam: asNumber(scam),
    legit: asNumber(legit),
    players: asNumber(players),
  };
};

export type UserProfile = {
  points: number;
  streak: number;
  best: number;
  correct: number;
  played: number;
  lastDay: string;
  saved: number;
};

export const emptyProfile = (): UserProfile => ({
  points: 0,
  streak: 0,
  best: 0,
  correct: 0,
  played: 0,
  lastDay: '',
  saved: 0,
});

export const readProfile = async (username: string): Promise<UserProfile> => {
  const fields = ['points', 'streak', 'best', 'correct', 'played', 'lastDay', 'saved'];
  const values = await g.mGet(fields.map((f) => userKey(username, f)));
  const out = emptyProfile();
  fields.forEach((field, index) => {
    const raw = values[index] ?? '';
    if (field === 'lastDay') {
      out.lastDay = raw;
    } else {
      out[field as 'points'] = asNumber(raw);
    }
  });
  return out;
};

export const writeProfile = async (
  username: string,
  profile: UserProfile
): Promise<void> => {
  await g.mSet({
    [userKey(username, 'points')]: String(profile.points),
    [userKey(username, 'streak')]: String(profile.streak),
    [userKey(username, 'best')]: String(profile.best),
    [userKey(username, 'correct')]: String(profile.correct),
    [userKey(username, 'played')]: String(profile.played),
    [userKey(username, 'lastDay')]: profile.lastDay,
    [userKey(username, 'saved')]: String(profile.saved),
  });
};

export const readVoteToday = async (
  username: string,
  day: string
): Promise<'scam' | 'legit' | null> => {
  const raw = await g.get(userKey(username, `voted:${day}`));
  return raw === 'scam' || raw === 'legit' ? raw : null;
};

export const writeVoteToday = async (
  username: string,
  day: string,
  choice: 'scam' | 'legit'
): Promise<void> => {
  const key = userKey(username, `voted:${day}`);
  await g.set(key, choice);
  await g.expire(key, 60 * 60 * 24 * 30);
};

export const bumpCrowd = async (
  day: string,
  choice: 'scam' | 'legit'
): Promise<void> => {
  await Promise.all([
    g.incrBy(dayVotesKey(day, choice), 1),
    g.incrBy(dayPlayersKey(day), 1),
  ]);
};

export const addScore = async (
  week: string,
  username: string,
  points: number
): Promise<number> => g.zIncrBy(weekKey(week), username, points);

export const topOfWeek = async (
  week: string,
  limit: number
): Promise<{ username: string; points: number }[]> => {
  const rows = await g.zRange(weekKey(week), 0, limit - 1, {
    by: 'rank',
    reverse: true,
  });
  return rows.map((row) => ({ username: row.member, points: row.score }));
};

export const queueLength = async (): Promise<number> =>
  (await readQueue()).length;

export type QueuedCase = {
  id: string;
  day: string;
  author: string;
  sender: string;
  body: string;
  verdict: 'scam' | 'legit';
};

export const readQueue = async (): Promise<QueuedCase[]> => {
  const raw = await g.get(QUEUE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedCase[]) : [];
  } catch {
    return [];
  }
};

export const pushQueue = async (entry: QueuedCase): Promise<number> => {
  const list = await readQueue();
  const next = [entry, ...list].slice(0, 40);
  await g.set(QUEUE_KEY, JSON.stringify(next));
  await g.expire(QUEUE_KEY, 60 * 60 * 24 * 120);
  return next.length;
};
