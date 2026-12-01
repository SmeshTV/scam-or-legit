import './index.css';

import { useEffect, useMemo, useRef, useState } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { context as clientContext, showShareSheet, showToast } from '@devvit/web/client';

import type { Choice, VoteResponse } from '../shared/types';
import { resultCard } from '../shared/game';
import { useGame } from './hooks/useGame';

type OkVote = Extract<VoteResponse, { ok: true }>;

const channelLabel: Record<string, string> = {
  Text: 'Text message',
  Email: 'Email',
  Chat: 'Chat request',
  Comment: 'Comment reply',
  Call: 'Phone call',
};

const verdictWord = (choice: Choice): string =>
  choice === 'scam' ? 'scam' : 'legit';

export const Bar = (props: { scam: number; legit: number }) => {
  const total = props.scam + props.legit;
  const pct = total === 0 ? 50 : Math.round((props.scam / total) * 100);
  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{pct}% called it a scam</span>
        <span>{100 - pct}% called it legit</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const SignalList = (props: { signals: { label: string; weight: number }[] }) => (
  <ul className="flex flex-col gap-2">
    {props.signals.map((signal) => (
      <li key={signal.label} className="flex items-center gap-3">
        <span className="w-12 shrink-0 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
          {signal.weight > 0 ? `+${signal.weight}` : signal.weight}
        </span>
        <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <span
            className={`block h-full ${
              signal.weight > 0 ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(100, Math.abs(signal.weight) * 2)}%` }}
          />
        </span>
        <span className="text-sm text-gray-800 dark:text-gray-100">
          {signal.label}
        </span>
      </li>
    ))}
  </ul>
);

export const RevealPanel = (props: {
  result: OkVote | null;
  reveal: OkVote['reveal'];
  myVote: Choice | null;
  posted: boolean;
  onComment: () => Promise<void>;
  onCopy: () => Promise<void>;
  onShare: () => void;
}) => {
  const { result, reveal, myVote, posted, onComment, onCopy, onShare } = props;
  const fresh = result && !result.alreadyVoted ? result : null;
  const correct = fresh ? fresh.correct : null;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
      <div
        className={`rounded-xl px-3 py-2 text-sm font-semibold ${
          correct === false
            ? 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200'
            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
        }`}
      >
        {correct === null
          ? `You already answered today: ${myVote ? verdictWord(myVote) : 'unknown'}. It was ${verdictWord(reveal.verdict)}.`
          : correct
            ? `Right. It was ${verdictWord(reveal.verdict)}.${fresh && fresh.beatCrowd ? ' And you went against the crowd.' : ''}`
            : `It was ${verdictWord(reveal.verdict)}. Read the reasons, they stick.`}
      </div>

      <SignalList signals={reveal.signals} />

      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
        {reveal.tip}
      </p>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
        {fresh ? (
          <>
            <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
              base {fresh.breakdown.base}
            </span>
            {fresh.breakdown.speedBonus ? (
              <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
                fast +{fresh.breakdown.speedBonus}
              </span>
            ) : null}
            {fresh.breakdown.crowdBonus ? (
              <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
                against the crowd +{fresh.breakdown.crowdBonus}
              </span>
            ) : null}
          </>
        ) : null}
        <button
          className="rounded-full border border-gray-300 px-3 py-1 font-medium dark:border-gray-600"
          disabled={posted}
          onClick={() => void onComment()}
        >
          {posted ? 'Score posted' : 'Comment my score'}
        </button>
        <button
          className="rounded-full border border-gray-300 px-3 py-1 font-medium dark:border-gray-600"
          onClick={() => void onCopy()}
        >
          Copy result
        </button>
        <button
          className="ml-auto rounded-full bg-gray-900 px-3 py-1 font-medium text-white dark:bg-gray-100 dark:text-gray-900"
          onClick={onShare}
        >
          Share result
        </button>
      </div>
    </section>
  );
};

export const Game = () => {
  const { data, loading, error, vote, submit, postScore, report } = useGame();
  const [stored, setStored] = useState<{ day: string; value: OkVote } | null>(
    null
  );
  const [pending, setPending] = useState<Choice | null>(null);
  const [posted, setPosted] = useState(false);
  const [reported, setReported] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [sender, setSender] = useState('');
  const [body, setBody] = useState('');
  const [verdict, setVerdict] = useState<Choice>('scam');
  const caseDay = data?.caseOfTheDay?.day ?? '';
  const clock = useRef<{ day: string; at: number }>({ day: caseDay, at: 0 });

  useEffect(() => {
    if (!caseDay) {
      return;
    }
    clock.current = { day: caseDay, at: Date.now() };
  }, [caseDay]);

  const crowd = data?.crowd ?? { scam: 0, legit: 0, players: 0 };
  const profile = data?.profile;

  const accuracy = useMemo(() => {
    if (!profile || profile.played === 0) {
      return null;
    }
    return Math.round((profile.correct / profile.played) * 100);
  }, [profile]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-500 dark:text-gray-400">
        Loading today’s case
      </div>
    );
  }

  if (!data || !data.caseOfTheDay) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-lg font-semibold">Nothing to play yet</p>
        <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
      </div>
    );
  }

  const gameCase = data.caseOfTheDay;
  const result = stored && stored.day === gameCase.day ? stored.value : null;
  const reveal = result ? result.reveal : null;
  const answered = Boolean(data.myVote);

  const onVote = async (choice: Choice) => {
    if (!data.signedIn) {
      showToast('Sign in with Reddit first, otherwise the score has nowhere to live');
      return;
    }
    setPending(choice);
    const seconds =
      clock.current.day === gameCase.day && clock.current.at > 0
        ? Math.round((Date.now() - clock.current.at) / 1000)
        : 600;
    const response = await vote(choice, seconds);
    setPending(null);
    if (response && response.ok) {
      setStored({ day: gameCase.day, value: response });
      if (!response.alreadyVoted) {
        showToast(
          response.correct ? `+${response.points} points` : 'Missed it this time'
        );
      }
    } else if (response) {
      showToast(response.message);
    }
  };

  const onCopy = async () => {
    if (!profile) {
      return;
    }
    const fresh = result && !result.alreadyVoted ? result : null;
    try {
      await navigator.clipboard.writeText(
        resultCard({
          day: gameCase.day,
          correct: fresh ? fresh.correct : true,
          points: profile.points,
          streak: profile.streak,
          beatCrowd: fresh ? fresh.beatCrowd : false,
        })
      );
      showToast('Result copied, paste it anywhere');
    } catch {
      showToast('Clipboard is blocked here, use Share instead');
    }
  };

  const onReport = async () => {
    const response = await report();
    if (response?.ok) {
      setReported(true);
      showToast(response.message);
    } else {
      showToast(response?.message ?? 'Reporting is unavailable right now');
    }
  };

  const onComment = async () => {
    const result = await postScore();
    if (result?.ok) {
      setPosted(true);
      showToast(result.message);
    } else {
      showToast(result?.message ?? 'Could not reach the score thread');
    }
  };

  const onShare = () => {
    if (!profile) {
      return;
    }
    const fresh = result && !result.alreadyVoted ? result : null;
    void showShareSheet({
      title: 'Scam or Legit',
      text: resultCard({
        day: gameCase.day,
        correct: fresh ? fresh.correct : true,
        points: profile.points,
        streak: profile.streak,
        beatCrowd: fresh ? fresh.beatCrowd : false,
      }),
    });
  };

  const onSubmit = async () => {
    const response = await submit(sender, body, verdict);
    if (response?.ok) {
      showToast(response.message);
      setFormOpen(false);
      setSender('');
      setBody('');
    } else {
      showToast(response?.message ?? 'Could not save that');
    }
  };

  return (
    <div className="min-h-screen bg-white p-4 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Scam or Legit</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              case #{data.caseNumber} · difficulty {gameCase.difficulty} of 3 · next in{' '}
              {Math.floor(data.minutesLeft / 60)}h {data.minutesLeft % 60}m
            </p>
          </div>
          {data.signedIn && profile ? (
            <div className="text-right text-xs text-gray-600 dark:text-gray-300">
              <p className="text-base font-semibold">{profile.points}</p>
              <p>
                streak {profile.streak} · best {profile.best}
              </p>
              {data.rank ? <p>rank #{data.rank} this week</p> : null}
            </div>
          ) : null}
        </header>

        <section className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
          <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
            1. read the message
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
            2. call it
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
            3. see the signs and the crowd
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-800">
            one case a day, faster and against the crowd pays more
          </span>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {channelLabel[gameCase.channel] ?? gameCase.channel}
          </p>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
            {gameCase.sender}
          </p>
          {gameCase.subject ? (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Subject: {gameCase.subject}
            </p>
          ) : null}
          <p className="mt-3 font-mono text-sm leading-relaxed whitespace-pre-wrap">
            {gameCase.body}
          </p>
          <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
            Fictional example, no real company or person. Links are shown as text
            on purpose, never tap a link from a message like this.
          </p>
        </section>

        {!answered && !reveal ? (
          <section className="flex gap-3">
            <button
              className="flex-1 rounded-xl bg-rose-600 px-4 py-4 text-base font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              disabled={pending !== null}
              onClick={() => void onVote('scam')}
            >
              {pending === 'scam' ? 'Checking…' : '🚩 SCAM'}
            </button>
            <button
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-4 text-base font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              disabled={pending !== null}
              onClick={() => void onVote('legit')}
            >
              {pending === 'legit' ? 'Checking…' : '✅ LEGIT'}
            </button>
          </section>
        ) : null}

        {reveal ? (
          <RevealPanel
            result={result}
            reveal={reveal}
            myVote={data.myVote}
            posted={posted}
            onComment={onComment}
            onCopy={onCopy}
            onShare={onShare}
          />
        ) : null}

        <section className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            The crowd today · {crowd.players} answers
          </p>
          <Bar scam={crowd.scam} legit={crowd.legit} />
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            {data.yesterday.players > 0
              ? `Yesterday ${Math.round((data.yesterday.scam / Math.max(1, data.yesterday.scam + data.yesterday.legit)) * 100)}% of players called it a scam.`
              : 'No history yet, today is the first crowd.'}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              className="rounded-full border border-gray-300 px-3 py-1 text-xs dark:border-gray-600"
              onClick={() => void onReport()}
            >
              {data.reported || reported ? 'Reported' : 'Report this case'}
            </button>
            {!data.boarded ? (
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                scores count, leaderboard needs a Reddit session
              </span>
            ) : null}
          </div>
        </section>

        {data.top.length ? (
          <section className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Weekly board {data.week}
            </p>
            <ol className="flex flex-col gap-1 text-sm">
              {data.top.slice(0, 5).map((row, index) => (
                <li
                  key={row.username}
                  className={`flex justify-between ${
                    row.username === data.username
                      ? 'font-semibold text-blue-600 dark:text-blue-300'
                      : ''
                  }`}
                >
                  <span>
                    {index + 1}. u/{row.username}
                  </span>
                  <span className="font-mono">{row.points}</span>
                  {row.username === data.username && !data.boarded ? (
                    <span className="text-[10px] text-gray-500">not on board</span>
                  ) : null}
                </li>
              ))}
            </ol>
            {accuracy !== null ? (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Your accuracy {accuracy}% over {profile?.played ?? 0} cases
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-2xl border border-dashed border-gray-300 p-4 dark:border-gray-600">
          {!formOpen ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Got a message that fooled you? Send it, good ones become a case.{' '}
                {data.queue} waiting, {data.rotation} cases in rotation.
              </p>
              <button
                className="shrink-0 rounded-full border border-gray-300 px-3 py-1 text-sm font-medium dark:border-gray-600"
                onClick={() => setFormOpen(true)}
              >
                Submit
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <input
                className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
                placeholder="Who sent it"
                value={sender}
                onChange={(event) => setSender(event.target.value)}
              />
              <textarea
                className="min-h-24 rounded-lg border border-gray-300 bg-transparent px-3 py-2 font-mono text-sm dark:border-gray-600"
                placeholder="Paste the message, names and links removed"
                value={body}
                onChange={(event) => setBody(event.target.value)}
              />
              <div className="flex items-center gap-2">
                {(['scam', 'legit'] as const).map((option) => (
                  <button
                    key={option}
                    className={`rounded-full px-3 py-1 text-sm ${
                      verdict === option
                        ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                        : 'border border-gray-300 dark:border-gray-600'
                    }`}
                    onClick={() => setVerdict(option)}
                  >
                    {verdictWord(option)}
                  </button>
                ))}
                <button
                  className="ml-auto rounded-full bg-blue-600 px-4 py-1 text-sm font-medium text-white"
                  onClick={() => void onSubmit()}
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </section>

        {!data.signedIn ? (
          <p className="text-center text-xs text-gray-500 dark:text-gray-400">
            You can read the case without an account. Sign in on Reddit to keep
            points and a streak. If this is wrong, the page still knows you:
            u/{clientContext.username ?? 'nobody'}.
          </p>
        ) : null}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);
