import { describe, expect, it } from 'vitest';
import {
  getLocalToday,
  assertValidTimezone,
  isValidLocalDate,
  isValidTimezone,
  localDateFromInstant,
  localDateToUtcInstant,
  nextLocalDay,
  previousLocalDay
} from '../src/utils/localDay.js';
import { calculateStreaks } from '../src/utils/streak.js';

describe('local-day utilities', () => {
  it('converts the assignment instant to the next Kolkata local date', () => {
    expect(localDateFromInstant(new Date('2026-03-11T21:30:00Z'), 'Asia/Kolkata')).toBe('2026-03-12');
  });

  it('rejects abbreviations and accepts IANA region zones', () => {
    expect(isValidTimezone('Asia/Kolkata')).toBe(true);
    expect(isValidTimezone('America/New_York')).toBe(true);
    expect(isValidTimezone('IST')).toBe(false);
    expect(isValidTimezone('EST')).toBe(false);
    expect(isValidTimezone('GMT+5:30')).toBe(false);
    expect(() => assertValidTimezone('IST')).toThrowError(expect.objectContaining({ code: 'INVALID_TIMEZONE' }));
  });

  it('strictly validates real ISO calendar dates', () => {
    expect(isValidLocalDate('2026-02-28')).toBe(true);
    expect(isValidLocalDate('2026-02-30')).toBe(false);
    expect(isValidLocalDate('26-2-3')).toBe(false);
  });

  it('determines today from the user timezone, not UTC', () => {
    const instant = new Date('2026-08-23T19:30:00Z');
    expect(getLocalToday('Asia/Kolkata', instant)).toBe('2026-08-24');
    expect(getLocalToday('America/New_York', instant)).toBe('2026-08-23');
  });

  it('uses local noon for a backfilled UTC audit instant', () => {
    expect(localDateToUtcInstant('2026-08-20', 'Asia/Kolkata').toISOString()).toBe('2026-08-20T06:30:00.000Z');
  });

  it('performs calendar arithmetic across DST spring-forward', () => {
    expect(nextLocalDay('2026-03-07')).toBe('2026-03-08');
    expect(nextLocalDay('2026-03-08')).toBe('2026-03-09');
    expect(localDateToUtcInstant('2026-03-08', 'America/New_York').toISOString()).toBe('2026-03-08T16:00:00.000Z');
    expect(calculateStreaks(['2026-03-07', '2026-03-08', '2026-03-09'], '2026-03-09').currentStreak).toBe(3);
  });

  it('performs calendar arithmetic across DST fall-back', () => {
    expect(previousLocalDay('2026-11-02')).toBe('2026-11-01');
    expect(localDateToUtcInstant('2026-11-01', 'America/New_York').toISOString()).toBe('2026-11-01T17:00:00.000Z');
    expect(calculateStreaks(['2026-10-31', '2026-11-01', '2026-11-02'], '2026-11-02').currentStreak).toBe(3);
  });
});
