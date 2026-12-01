# Scam or Legit

A daily game that lives inside a Reddit post. Once a day every player sees the same suspicious message and has to call it: **scam** or **legit**. After the answer the game shows which signals gave it away, how the rest of the crowd voted, and what the safe move would have been.

Built for [Reddit's Game of the Day hackathon](https://redditgameofday2026.devpost.com/) on Reddit's developer platform, Devvit Web 0.15.

## How the game works

1. A new post appears in the subreddit every day at 00:05 UTC.
2. The post shows one message: a text about a declined card, an email about a customs fee, a chat asking for a seed phrase, a comment offering easy money.
3. The player taps **🚩 SCAM** or **✅ LEGIT**.
4. The reveal shows the verdict, the signals with weights, one practical tip, today's crowd bar, yesterday's crowd, and the points breakdown.
5. One vote per person per day. Streaks, a weekly leaderboard and a report button on every case.

### Scoring

| Part | Points |
| --- | --- |
| Correct answer, difficulty 1, 2, 3 | 100, 150, 200 |
| Answered in under 20 seconds | +25 |
| Right while the majority was wrong | +60 |
| Wrong answer | 0, streak resets |

Difficulty is not decoration. A case is rated 3 when the signals point both ways, so the fast and the contrarian bonuses are what separate careful readers from guessers.

## Where the content comes from

36 cases are written by hand. Every brand, phone number, IBAN, domain and person in them is invented, and the card says so. Links are rendered as plain text on purpose, because "never tap a link in a message like this" is part of what the game teaches.

Players can submit a message that fooled them, from the in-game form or the subreddit menu. Submissions are filtered, length 40 to 700 characters, verdict required, long digit runs and link shapes rejected, and they land in a review pile. A moderator promotes the oldest one with a single menu action, the app runs its own signal heuristics over the text, generates the explanation panel and the difficulty rating, and the case joins the daily rotation. Nothing reaches players without that human step, and every case carries a **Report this case** button.

## Architecture

```
src/shared/cases.ts    36 handwritten cases, signals and tips
src/shared/game.ts     day to case mapping, scoring, streaks, share card
src/shared/engine.ts   signal heuristics used to grade community submissions
src/server/pick.ts     rotation = curated cases + approved community cases
src/server/store.ts    Redis: crowd counters, profiles, weekly board, pile, reports
src/server/routes/     api, cron for the daily post, menu actions, forms, triggers
src/client/splash.tsx  the inline card in the feed
src/client/game.tsx    the expanded game
devvit.json            entrypoints, menu, forms, triggers, cron, permissions
```

Devvit Web means React 19 plus Tailwind 4 in the webview and a Hono server for the API. State lives in Redis: per-day counters, per-player profiles, a sorted set for the weekly board, the review pile, the approved pool and report flags. The daily case is chosen by hashing the UTC date over the rotation, so every player gets the same message and the crowd bar means something. The score thread under each post is created by the app and stickied, and **Comment my score** posts the player's result as the player, not as the bot.

## Commands

```bash
npm install
npm run test:unit     # game logic tests
npm run test:types    # tsc --build
npm run lint
npm run build
```

Live on Reddit, with the Devvit CLI logged in as the app owner:

```bash
./node_modules/.bin/devvit upload
./node_modules/.bin/devvit install r/<subreddit>
./node_modules/.bin/devvit playtest r/<subreddit>
```

## Known limits

- Playtesting apps cannot use global Redis, so all state is scoped per subreddit install.
- When a browser does not pass the Reddit session into the webview, the game still plays and scores, but that player is kept off the leaderboard until a real session arrives.
- One vote per day is enforced per identity. Nothing stops a person with several accounts, which the platform does not let an app solve.

## Team and tools

Solo project by Arman Nurmakhanbetov, u/Smesh_TV. Code, platform research and debugging were done together with an AI assistant, Qoder. The game design, the case writing, the review rules and every product decision are mine, and I can walk through any file in this repo.

---

Русская заметка для тебя: игра в `r/scam_or_legit_dev`, пост дня лежит сверху, механика ровно та, что описана выше.
