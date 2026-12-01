import type { Choice } from '../shared/types';
import type { UserProfile } from './store';

/**
 * The comment the player posts into the daily score thread. Short, honest, no
 * spoilers about the answer, because the thread sits under a public post.
 */
export const resultCommentText = (
  day: string,
  profile: UserProfile,
  choice: Choice
): string => {
  const accuracy =
    profile.played > 0
      ? Math.round((profile.correct / profile.played) * 100)
      : 0;
  return [
    `Scam or Legit ${day}`,
    `Called it ${choice === 'scam' ? 'a scam' : 'legit'}`,
    `${profile.points} points total, streak ${profile.streak}, accuracy ${accuracy}%`,
    '',
    'No spoilers in the reply, that is the whole game.',
  ].join(String.fromCharCode(10));
};
