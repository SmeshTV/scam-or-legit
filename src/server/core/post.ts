import { reddit, redis } from '@devvit/web/server';
import { todayKey } from '../../shared/game';
import { pickCase } from '../pick';

export const createDailyPost = async (titleDay?: string) => {
  const day = titleDay ?? todayKey();
  const gameCase = await pickCase(day);
  const post = await reddit.submitCustomPost({
    title: `Scam or Legit · today's case · difficulty ${gameCase.difficulty} of 3 · fictional example`,
    textFallback: {
      text: `One message a day, decided by the crowd. Today is ${day}. Open the post to play.`,
    },
  });

  const thread = await reddit.submitComment({
    id: post.id,
    text: [
      'Score thread. Reply to this comment with your result and nobody will judge you.',
      '',
      `Today is ${day}, difficulty ${gameCase.difficulty} of 3. One vote per person per day.`,
    ].join(String.fromCharCode(10)),
  });
  await thread.distinguish(true);
  await redis.set(`sol:day:${day}:thread`, String(thread.id));

  return post;
};
