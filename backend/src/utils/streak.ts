import { compareLocalDates, isValidLocalDate, previousLocalDay } from './localDay.js';

export type StreakResult = { currentStreak: number; longestStreak: number };

export const calculateStreaks = (localDates: string[], localToday: string): StreakResult => {
  if (!isValidLocalDate(localToday)) throw new Error('localToday must be YYYY-MM-DD');

  const sorted = [...new Set(localDates.filter(isValidLocalDate))]
    .filter((date) => compareLocalDates(date, localToday) <= 0)
    .sort(compareLocalDates);
  if (sorted.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longestStreak = 1;
  let run = 1;
  for (let index = 1; index < sorted.length; index += 1) {
    const current = sorted[index]!;
    const prior = sorted[index - 1]!;
    run = previousLocalDay(current) === prior ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }

  const dateSet = new Set(sorted);
  let cursor = dateSet.has(localToday) ? localToday : previousLocalDay(localToday);
  let currentStreak = 0;
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = previousLocalDay(cursor);
  }
  return { currentStreak, longestStreak };
};
