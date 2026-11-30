import { reddit } from '@devvit/web/server';
import { caseOfTheDay, todayKey } from '../../shared/game';

export const createDailyPost = async (titleDay?: string) => {
  const day = titleDay ?? todayKey();
  const gameCase = caseOfTheDay(day);
  return reddit.submitCustomPost({
    title: `Scam or Legit #${day} · difficulty ${gameCase.difficulty} of 3`,
    textFallback: {
      text: `One message a day, decided by the crowd. Today is ${day}. Open the post to play.`,
    },
  });
};
