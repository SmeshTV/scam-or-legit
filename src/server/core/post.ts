import { reddit } from '@devvit/web/server';
import { todayKey } from '../../shared/game';
import { pickCase } from '../pick';

export const createDailyPost = async (titleDay?: string) => {
  const day = titleDay ?? todayKey();
  const gameCase = await pickCase(day);
  return reddit.submitCustomPost({
    title: `Scam or Legit #${day} · difficulty ${gameCase.difficulty} of 3`,
    textFallback: {
      text: `One message a day, decided by the crowd. Today is ${day}. Open the post to play.`,
    },
  });
};
