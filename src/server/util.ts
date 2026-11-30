import { topOfWeek } from './store';

/** ISO-8601 week number, used as the leaderboard bucket. */
export const isoWeek = (day: string): string => {
  const date = new Date(`${day}T00:00:00Z`);
  const target = new Date(date.valueOf());
  const dayNumber = (date.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNumber + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDayNumber = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNumber + 3);
  const week =
    1 +
    Math.round(
      (target.valueOf() - firstThursday.valueOf()) / (7 * 24 * 3600 * 1000)
    );
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

/** Position of a player on the weekly board, or null when unranked. */
export const rankOf = async (
  week: string,
  username: string,
  points: number,
  already?: { username: string; points: number }[]
): Promise<number | null> => {
  if (points <= 0) {
    return null;
  }
  const rows = already ?? (await topOfWeek(week, 200));
  const index = rows.findIndex((row) => row.username === username);
  if (index >= 0) {
    return index + 1;
  }
  const wider = rows.length >= 200 ? rows : await topOfWeek(week, 200);
  const again = wider.findIndex((row) => row.username === username);
  return again >= 0 ? again + 1 : null;
};
