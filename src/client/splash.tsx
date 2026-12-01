import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { context, requestExpandedMode } from '@devvit/web/client';

import { useGame } from './hooks/useGame';

export const Splash = () => {
  const { data, loading } = useGame();
  const crowd = data?.crowd ?? { scam: 0, legit: 0, players: 0 };
  const total = crowd.scam + crowd.legit;
  const pct = total === 0 ? 50 : Math.round((crowd.scam / total) * 100);
  const gameCase = data?.caseOfTheDay;

  return (
    <div className="flex flex-col gap-3 bg-white p-4 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-bold tracking-tight">Scam or Legit</h1>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          case #{data?.caseNumber ?? 0} · fictional example
        </span>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-300">
        {loading
          ? 'Loading today’s message'
          : `One real-looking message a day. ${gameCase?.sender ?? ''} wants something. Scam or legit, and you can see how the crowd called it.`}
      </p>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {data && data.signedIn
            ? `${data.profile.points} pts · streak ${data.profile.streak}`
            : `${crowd.players} answers so far`}
        </span>
        <button
          className="rounded-full bg-[#d93900] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#c23300] dark:bg-orange-600 dark:hover:bg-orange-700"
          onClick={(event) => requestExpandedMode(event.nativeEvent, 'game')}
        >
          {data?.myVote ? 'See the answer' : 'Play today'}
        </button>
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-300">
        {data && data.yesterday.players > 0
          ? `Yesterday ${Math.round((data.yesterday.scam / Math.max(1, data.yesterday.scam + data.yesterday.legit)) * 100)}% of players called it a scam.`
          : 'Today is day one of the crowd.'}
      </p>

      <ul className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
        <li>1. A message arrives. Someone wants something.</li>
        <li>2. You call it scam or legit, in one tap.</li>
        <li>3. You see the signs that gave it away, and how the crowd voted.</li>
        <li>Faster answers and going against the crowd pay more points.</li>
      </ul>

      <p className="text-[10px] text-gray-400 dark:text-gray-500">
        Hey {context.username ?? 'you'} · {data?.rotation ?? 36} cases in rotation,
        all fictional · {data?.queue ?? 0} waiting for review
      </p>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
