import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import {
  minutesUntilNextDay,
  scoreVote,
  scamShare,
  todayKey,
} from '../../shared/game';
import { locateCase, type AnyCase } from '../pick';
import { yesterdayKey } from '../../shared/game';
import type {
  InitResponse,
  ReportResponse,
  ScoreCommentResponse,
  SubmitResponse,
  VoteResponse,
} from '../../shared/types';
import { resultCommentText } from '../comment';
import {
  addScore,
  markReport,
  bumpCrowd,
  emptyProfile,
  pushQueue,
  queueLength,
  readReported,
  readThread,
  readCrowd,
  readProfile,
  readVoteToday,
  topOfWeek,
  writeProfile,
  writeVoteToday,
} from '../store';
import { isoWeek, rankOf } from '../util';

export const api = new Hono();

// Some browsers keep the Reddit session out of the app webview, usually when
// third-party cookies are blocked. The Reddit page still tells the app who is
// looking, so that handle is accepted as a last-resort key for scores.
const fallbackIdentity = (raw: unknown): string | null => {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  return /^[A-Za-z0-9_-]{1,40}$/.test(trimmed) ? `u:${trimmed}` : null;
};

const publicCase = (gameCase: AnyCase, day: string) => {
  return {
    id: gameCase.id,
    day,
    channel: gameCase.channel,
    sender: gameCase.sender,
    subject: gameCase.subject,
    body: gameCase.body,
    difficulty: gameCase.difficulty,
  };
};

const revealOf = (gameCase: AnyCase) => {
  return {
    verdict: gameCase.verdict,
    signals: gameCase.signals,
    tip: gameCase.tip,
  };
};

api.get('/init', async (c) => {
  const day = todayKey();
  const week = isoWeek(day);
  const { gameCase, number, size } = await locateCase(day);
  const userId = context.userId ?? null;
  const username = context.username ?? null;
  const player = userId ?? username ?? fallbackIdentity(c.req.query('clientId'));
  console.log(
    `init v${context.appVersion} userId=${String(userId)} username=${String(
      username
    )} player=${String(player)} fallback=${String(
      fallbackIdentity(c.req.query('clientId'))
    )}`
  );

  try {
    const [crowd, queue, yesterday] = await Promise.all([
      readCrowd(day),
      queueLength(),
      readCrowd(yesterdayKey()),
    ]);
    const reported = player ? await readReported(player, day) : false;
    const rotation = size;

    if (!player) {
      const body: InitResponse = {
        type: 'init',
        ok: true,
        signedIn: false,
        username: null,
        caseOfTheDay: publicCase(gameCase, day),
        myVote: null,
        crowd,
        profile: emptyProfile(),
        rank: null,
        top: await topOfWeek(week, 5),
        week,
        minutesLeft: minutesUntilNextDay(),
        queue,
        rotation,
        caseNumber: number,
        yesterday,
        boarded: Boolean(userId ?? username),
        reported,
      };
      return c.json<InitResponse>(body);
    }

    const [profile, myVote, top] = await Promise.all([
      readProfile(player),
      readVoteToday(player, day),
      topOfWeek(week, 25),
    ]);

    const body: InitResponse = {
      type: 'init',
      ok: true,
      signedIn: true,
      username: username ?? userId,
      caseOfTheDay: publicCase(gameCase, day),
      myVote,
      crowd,
      profile,
      rank: await rankOf(week, player, profile.points),
      top,
      week,
      minutesLeft: minutesUntilNextDay(),
      queue,
      rotation,
      caseNumber: number,
      yesterday,
      boarded: Boolean(userId ?? username),
      reported,
    };
    console.log(
      `init ok player=${String(player)} top=${body.top.length} crowd=${body.crowd.players} rotation=${body.rotation}`
    );
    return c.json<InitResponse>(body);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    console.log(`init FAILED: ${message}`);
    return c.json<InitResponse>(
      {
        type: 'init',
        ok: false,
        message,
        signedIn: false,
        username: null,
        caseOfTheDay: publicCase(gameCase, day),
        myVote: null,
        crowd: { scam: 0, legit: 0, players: 0 },
        profile: emptyProfile(),
        rank: null,
        top: [],
        week,
        minutesLeft: minutesUntilNextDay(),
        queue: 0,
        rotation: 0,
        caseNumber: 0,
        yesterday: { scam: 0, legit: 0, players: 0 },
        boarded: false,
        reported: false,
      },
      400
    );
  }
});

api.post('/vote', async (c) => {
  console.log(
    `vote entry v${context.appVersion} userId=${String(context.userId)} username=${String(
      context.username
    )} postId=${String(context.postId)}`
  );
  const payload = await c.req.json<{
    choice?: string;
    secondsTaken?: number;
    clientId?: string;
  }>();
  const username =
    context.userId ??
    context.username ??
    fallbackIdentity(payload.clientId) ??
    null;
  if (!username) {
    return c.json<VoteResponse>(
      { type: 'vote', ok: false, message: 'Sign in with Reddit to keep your score.' },
      401
    );
  }

  const choice = payload.choice;
  if (choice !== 'scam' && choice !== 'legit') {
    return c.json<VoteResponse>(
      { type: 'vote', ok: false, message: 'Pick one of the two buttons.' },
      400
    );
  }
  const seconds = Number.isFinite(payload.secondsTaken)
    ? Math.max(0, Math.min(600, Number(payload.secondsTaken)))
    : 600;

  console.log(
    `vote v${context.appVersion} userId=${String(context.userId)} username=${String(
      context.username
    )} as=${String(username)}`
  );
  const day = todayKey();
  const week = isoWeek(day);
  const { gameCase } = await locateCase(day);
  const crowdBefore = await readCrowd(day);

  try {
    const already = await readVoteToday(username, day);
    if (already) {
      const [profile, crowd, top] = await Promise.all([
        readProfile(username),
        readCrowd(day),
        topOfWeek(week, 25),
      ]);
      void top;
      return c.json<VoteResponse>({
        type: 'vote',
        ok: true,
        alreadyVoted: true,
        crowd,
        myVote: already,
        reveal: revealOf(gameCase),
        profile,
        rank: await rankOf(week, username, profile.points),
      });
    }

    const correct = gameCase.verdict === choice;
    const crowdTotal = crowdBefore.scam + crowdBefore.legit;
    const crowdAgreed =
      crowdTotal === 0
        ? true
        : (choice === 'scam') === (scamShare(crowdBefore) >= 0.5);

    const earned = scoreVote({
      correct,
      secondsTaken: seconds,
      crowdAgreed,
      difficulty: gameCase.difficulty,
    });

    await bumpCrowd(day, choice);
    await writeVoteToday(username, day, choice);

    const previous = await readProfile(username);
    const streak =
      previous.lastDay === day
        ? previous.streak
        : nextStreak(previous.lastDay, day, previous.streak);

    const profile = {
      points: previous.points + earned.total,
      streak: correct ? streak : 0,
      best: Math.max(previous.best, correct ? streak : previous.streak),
      correct: previous.correct + (correct ? 1 : 0),
      played: previous.played + 1,
      lastDay: day,
      saved: previous.saved,
    };

    await writeProfile(username, profile);
    const boarded = Boolean(context.userId ?? context.username);
    if (earned.total > 0 && boarded) {
      await addScore(week, username, earned.total);
    }

    const crowd = await readCrowd(day);
    const top = await topOfWeek(week, 25);

    return c.json<VoteResponse>({
      type: 'vote',
      ok: true,
      alreadyVoted: false,
      correct,
      points: earned.total,
      breakdown: {
        base: earned.base,
        speedBonus: earned.speedBonus,
        crowdBonus: earned.crowdBonus,
      },
      crowd,
      beatCrowd: correct && !crowdAgreed,
      profile,
      rank: boarded ? await rankOf(week, username, profile.points, top) : null,
      reveal: revealOf(gameCase),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    return c.json<VoteResponse>(
      { type: 'vote', ok: false, message },
      500
    );
  }
});

api.post('/score-comment', async (c) => {
  const player = context.userId ?? context.username ?? null;
  if (!player) {
    return c.json<ScoreCommentResponse>({
      type: 'score-comment',
      ok: false,
      message: 'Sign in on Reddit to post your score.',
      permalink: null,
    });
  }

  const day = todayKey();
  const voted = await readVoteToday(player, day);
  if (!voted) {
    return c.json<ScoreCommentResponse>({
      type: 'score-comment',
      ok: false,
      message: 'Answer today’s case first, then your score is worth posting.',
      permalink: null,
    });
  }

  const threadId = await readThread(day);
  if (!threadId) {
    return c.json<ScoreCommentResponse>({
      type: 'score-comment',
      ok: false,
      message: 'The score thread for today is not open yet.',
      permalink: null,
    });
  }

  try {
    const profile = await readProfile(player);
    const text = resultCommentText(day, profile, voted);
    const comment = await reddit.submitComment({
      id: threadId as `t1_${string}`,
      text,
      runAs: 'USER',
    });
    return c.json<ScoreCommentResponse>({
      type: 'score-comment',
      ok: true,
      message: 'Your score is in the thread.',
      permalink: comment.permalink ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    console.log(`score comment FAILED: ${message}`);
    return c.json<ScoreCommentResponse>(
      { type: 'score-comment', ok: false, message: 'Could not post that comment.', permalink: null },
      500
    );
  }
});

api.post('/report', async (c) => {
  const player =
    context.userId ??
    context.username ??
    fallbackIdentity((await c.req.json().catch(() => ({})))?.clientId);
  if (!player) {
    return c.json<ReportResponse>({
      type: 'report',
      ok: false,
      message: 'Sign in on Reddit to report a case.',
    });
  }
  const day = todayKey();
  const count = await markReport(day, player);
  return c.json<ReportResponse>({
    type: 'report',
    ok: true,
    message:
      count === 1
        ? 'Reported. A moderator sees this case in the pile.'
        : `${count} players reported today's case.`,
  });
});

api.post('/submit', async (c) => {
  const username = context.username ?? 'anonymous';
  const payload = await c.req.json<{
    sender?: string;
    body?: string;
    verdict?: string;
  }>();
  const body = (payload.body ?? '').trim();
  const sender = (payload.sender ?? '').trim();
  const verdict = payload.verdict;

  if (body.length < 40 || body.length > 700) {
    return c.json<SubmitResponse>({
      type: 'submit',
      ok: false,
      message: 'Write between 40 and 700 characters so it reads like a real message.',
      queue: await queueLength(),
    });
  }
  if (verdict !== 'scam' && verdict !== 'legit') {
    return c.json<SubmitResponse>({
      type: 'submit',
      ok: false,
      message: 'Mark whether the message is a scam or legit.',
      queue: await queueLength(),
    });
  }
  if (/\d{6,}|[a-z0-9+/]{20,}/i.test(body)) {
    return c.json<SubmitResponse>({
      type: 'submit',
      ok: false,
      message: 'Strip long number runs and links, keep the wording only.',
      queue: await queueLength(),
    });
  }

  const day = todayKey();
  const queue = await pushQueue({
    id: `${day}-${Math.random().toString(36).slice(2, 8)}`,
    day,
    author: username,
    sender: sender.slice(0, 60) || 'Unknown sender',
    body,
    verdict,
  });

  return c.json<SubmitResponse>({
    type: 'submit',
    ok: true,
    message: 'Added to the review pile. A good one becomes tomorrow’s case.',
    queue,
  });
});

const nextStreak = (lastDay: string, day: string, current: number): number => {
  if (!lastDay) {
    return 1;
  }
  const prev = new Date(`${lastDay}T00:00:00Z`).getTime();
  const cur = new Date(`${day}T00:00:00Z`).getTime();
  const gap = Math.round((cur - prev) / 86_400_000);
  return gap === 1 ? current + 1 : 1;
};
