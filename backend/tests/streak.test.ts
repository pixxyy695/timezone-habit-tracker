import { describe, expect, it } from 'vitest';
import { calculateStreaks } from '../src/utils/streak.js';

describe('calculateStreaks', () => {
  it('returns zeroes for no dates', () => {
    expect(calculateStreaks([], '2026-08-24')).toEqual({ currentStreak: 0, longestStreak: 0 });
  });

  it('handles one local day', () => {
    expect(calculateStreaks(['2026-08-24'], '2026-08-24')).toEqual({ currentStreak: 1, longestStreak: 1 });
  });

  it('calculates consecutive dates ending today', () => {
    expect(calculateStreaks(['2026-08-22', '2026-08-23', '2026-08-24'], '2026-08-24'))
      .toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it('keeps the current streak alive through yesterday', () => {
    expect(calculateStreaks(['2026-08-21', '2026-08-22', '2026-08-23'], '2026-08-24'))
      .toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it('returns a dead current streak after a missed yesterday', () => {
    expect(calculateStreaks(['2026-08-20', '2026-08-21', '2026-08-22'], '2026-08-24'))
      .toEqual({ currentStreak: 0, longestStreak: 3 });
  });

  it('resets longest streak across a gap', () => {
    expect(calculateStreaks(['2026-08-10', '2026-08-11', '2026-08-13'], '2026-08-13'))
      .toEqual({ currentStreak: 1, longestStreak: 2 });
  });

  it('recomputes after backfill merges two runs', () => {
    const before = calculateStreaks(['2026-08-20', '2026-08-21', '2026-08-23', '2026-08-24'], '2026-08-24');
    const after = calculateStreaks(['2026-08-20', '2026-08-21', '2026-08-22', '2026-08-23', '2026-08-24'], '2026-08-24');
    expect(before).toEqual({ currentStreak: 2, longestStreak: 2 });
    expect(after).toEqual({ currentStreak: 5, longestStreak: 5 });
  });

  it('deduplicates dates and ignores future dates defensively', () => {
    expect(calculateStreaks(['2026-08-23', '2026-08-24', '2026-08-24', '2026-08-25'], '2026-08-24'))
      .toEqual({ currentStreak: 2, longestStreak: 2 });
  });
});
