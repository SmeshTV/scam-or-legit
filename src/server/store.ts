import { redis } from '@devvit/web/server';
import { analyze, tipsFor } from '../shared/engine';

const g = redis;

export const readThread = async (day: string): Promise<string | null> =>
  (await g.get(`sol:day:${day}:thread`)) ?? null;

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

export const readCrowdFor = async (
  day: string
): Promise<{ scam: number; legit: number; players: number }> => readCrowd(day);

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

export const POOL_KEY = 'sol:pool';

export const pushQueue = async (entry: QueuedCase): Promise<number> => {
  const list = await readQueue();
  const next = [entry, ...list].slice(0, 40);
  await g.set(QUEUE_KEY, JSON.stringify(next));
  await g.expire(QUEUE_KEY, 60 * 60 * 24 * 120);
  return next.length;
};

const buildDynamicCase = async (
  entry: QueuedCase,
  moderator: string
): Promise<DynamicCase> => {
  const analysis = analyze(entry.body);
  const clarity = Math.abs(analysis.score);
  const difficulty: 1 | 2 | 3 = clarity >= 70 ? 1 : clarity >= 35 ? 2 : 3;
  return {
    id: entry.id,
    channel: 'Chat',
    sender: entry.sender,
    body: entry.body,
    verdict: entry.verdict,
    difficulty,
    signals: analysis.signals,
    tip: tipsFor(entry.verdict),
    addedBy: moderator,
    addedDay: entry.day,
  };
};

export type DynamicCase = {
  id: string;
  channel: 'Chat';
  sender: string;
  subject?: string;
  body: string;
  verdict: 'scam' | 'legit';
  difficulty: 1 | 2 | 3;
  signals: { label: string; weight: number }[];
  tip: string;
  addedBy: string;
  addedDay: string;
};

export const readPool = async (): Promise<DynamicCase[]> => {
  const raw = await g.get(POOL_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DynamicCase[]) : [];
  } catch {
    return [];
  }
};

export const writePool = async (list: DynamicCase[]): Promise<void> => {
  await g.set(POOL_KEY, JSON.stringify(list.slice(-60)));
  await g.expire(POOL_KEY, 60 * 60 * 24 * 365);
};

/** Moves one queued submission into the daily rotation. */
export const promoteQueueEntry = async (
  id: string,
  moderator: string
): Promise<{ ok: boolean; message: string; pool: number }> => {
  const queue = await readQueue();
  const entry = queue.find((item) => item.id === id) ?? queue[0];
  if (!entry) {
    return { ok: false, message: 'Nothing is waiting in the pile', pool: 0 };
  }

  const rest = queue.filter((item) => item.id !== entry.id);
  await g.set(QUEUE_KEY, JSON.stringify(rest));

  const pool = await readPool();
  pool.push(await buildDynamicCase(entry, moderator));
  await writePool(pool);
  return { ok: true, message: `Case ${entry.id} is now in rotation`, pool: pool.length };
};

export const rejectQueueEntry = async (
  id: string
): Promise<{ ok: boolean; message: string; queue: number }> => {
  const queue = await readQueue();
  const target = queue.find((item) => item.id === id) ?? queue[0];
  if (!target) {
    return { ok: false, message: 'The pile is already empty', queue: 0 };
  }
  const rest = queue.filter((item) => item.id !== target.id);
  await g.set(QUEUE_KEY, JSON.stringify(rest));
  return { ok: true, message: `Removed ${target.id} from the pile`, queue: rest.length };
};

export const reportKey = (day: string): string => `sol:day:${day}:reports`;

export const markReport = async (day: string, player: string): Promise<number> => {
  const key = reportKey(day);
  const raw = (await g.get(key)) ?? '[]';
  let list: string[] = [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      list = parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    list = [];
  }
  if (!list.includes(player)) {
    list.push(player);
    await g.set(key, JSON.stringify(list));
    await g.expire(key, 60 * 60 * 24 * 30);
  }
  return list.length;
};

export const readReported = async (player: string, day: string): Promise<boolean> => {
  const raw = await g.get(reportKey(day));
  if (!raw) {
    return false;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.includes(player);
  } catch {
    return false;
  }
};
