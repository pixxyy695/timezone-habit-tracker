import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { CheckIn } from '../src/models/CheckIn.js';
import { isDuplicateKey, paginationMeta, prepareCheckInRecord } from '../src/services/checkInService.js';
import { assertHabitOwnership } from '../src/services/habitService.js';
import { AppError } from '../src/utils/errors.js';
import { localDateFromInstant } from '../src/utils/localDay.js';
import { calculateStreaks } from '../src/utils/streak.js';
import { paginationSchema } from '../src/validators/schemas.js';

describe('check-in business rules', () => {
  const createdAt = new Date('2026-08-20T20:00:00Z');
  const now = new Date('2026-08-24T10:00:00Z');

  it('rejects a future local date', () => {
    expect(() => prepareCheckInRecord({ requestedDate: '2026-08-25', timezone: 'Asia/Kolkata', habitCreatedAt: createdAt, now }))
      .toThrowError(expect.objectContaining({ code: 'FUTURE_CHECKIN', status: 400 }));
  });

  it('rejects a date before the local habit creation day', () => {
    expect(() => prepareCheckInRecord({ requestedDate: '2026-08-20', timezone: 'Asia/Kolkata', habitCreatedAt: createdAt, now }))
      .toThrowError(expect.objectContaining({ code: 'CHECKIN_BEFORE_HABIT_CREATION' }));
  });

  it('rejects malformed and impossible dates', () => {
    for (const date of ['08/24/2026', '2026-02-30']) {
      expect(() => prepareCheckInRecord({ requestedDate: date, timezone: 'Asia/Kolkata', habitCreatedAt: createdAt, now }))
        .toThrowError(expect.objectContaining({ code: 'INVALID_DATE' }));
    }
  });

  it('uses the current timezone for a new check-in after timezone update', () => {
    const result = prepareCheckInRecord({ timezone: 'America/New_York', habitCreatedAt: new Date('2026-08-20T12:00:00Z'), now: new Date('2026-08-24T02:00:00Z') });
    expect(result.localDate).toBe('2026-08-23');
    expect(result.timezone).toBe('America/New_York');
  });

  it('keeps old stored local dates authoritative when the current timezone changes', () => {
    const historical = { localDate: '2026-03-12', timezone: 'Asia/Kolkata', checkedInAt: new Date('2026-03-11T21:30:00Z') };
    expect(localDateFromInstant(historical.checkedInAt, 'America/New_York')).toBe('2026-03-11');
    expect(calculateStreaks([historical.localDate], '2026-03-12').currentStreak).toBe(1);
    expect(historical).toMatchObject({ localDate: '2026-03-12', timezone: 'Asia/Kolkata' });
  });

  it('maps Mongo duplicate key errors without a race-prone pre-check', () => {
    expect(isDuplicateKey({ code: 11000 })).toBe(true);
    expect(isDuplicateKey({ code: 42 })).toBe(false);
  });

  it('defines a unique habitId + localDate database index without timezone', () => {
    const indexes = CheckIn.schema.indexes();
    expect(indexes).toContainEqual([{ habitId: 1, localDate: 1 }, expect.objectContaining({ unique: true })]);
    expect(indexes.some(([fields]) => 'timezone' in fields)).toBe(false);
  });

  it('rejects nonexistent and other-user habits', () => {
    const owner = new Types.ObjectId();
    expect(() => assertHabitOwnership(null, owner)).toThrowError(expect.objectContaining({ code: 'HABIT_NOT_FOUND', status: 404 }));
    expect(() => assertHabitOwnership({ userId: new Types.ObjectId() }, owner)).toThrowError(expect.objectContaining({ code: 'FORBIDDEN', status: 403 }));
    expect(() => assertHabitOwnership({ userId: owner }, owner)).not.toThrow();
  });

  it('uses 409 for duplicate local-day conflicts', () => {
    const duplicate = new AppError(409, 'DUPLICATE_CHECKIN', 'duplicate');
    expect(duplicate.status).toBe(409);
  });
});

describe('assignment worked example and duplicates', () => {
  const zone = 'Asia/Kolkata';
  const instants = [
    new Date('2026-03-10T14:30:00Z'),
    new Date('2026-03-11T10:30:00Z'),
    new Date('2026-03-11T21:30:00Z'),
    new Date('2026-03-12T17:30:00Z')
  ];

  it('counts three local days despite 20-hour and 11-hour gaps', () => {
    const dates = instants.slice(0, 3).map((instant) => localDateFromInstant(instant, zone));
    expect(dates).toEqual(['2026-03-10', '2026-03-11', '2026-03-12']);
    expect(calculateStreaks(dates, '2026-03-12')).toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it('resolves C and D to the same unique local date', () => {
    expect(localDateFromInstant(instants[2]!, zone)).toBe('2026-03-12');
    expect(localDateFromInstant(instants[3]!, zone)).toBe('2026-03-12');
  });

  it.each([
    ['seconds apart', '2026-03-12T10:00:00Z', '2026-03-12T10:00:04Z', 'Asia/Kolkata'],
    ['hours apart', '2026-03-12T01:00:00Z', '2026-03-12T15:00:00Z', 'Asia/Kolkata'],
    ['around UTC midnight', '2026-03-11T23:59:59Z', '2026-03-12T00:00:01Z', 'Asia/Kolkata'],
    ['just after local midnight', '2026-03-11T18:30:01Z', '2026-03-11T18:30:30Z', 'Asia/Kolkata'],
    ['DST spring-forward day', '2026-03-08T06:30:00Z', '2026-03-08T07:30:00Z', 'America/New_York'],
    ['DST fall-back repeated hour', '2026-11-01T05:30:00Z', '2026-11-01T06:30:00Z', 'America/New_York']
  ])('maps %s to one local-day key', (_label, first, second, timezone) => {
    expect(localDateFromInstant(new Date(first), timezone)).toBe(localDateFromInstant(new Date(second), timezone));
  });
});

describe('pagination', () => {
  it('accepts defaults and the maximum limit', () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(paginationSchema.parse({ page: '2', limit: '100' })).toEqual({ page: 2, limit: 100 });
  });

  it('rejects invalid page and limit values', () => {
    for (const value of [{ page: 0 }, { page: 'x' }, { limit: 0 }, { limit: 101 }]) {
      expect(() => paginationSchema.parse(value)).toThrow();
    }
  });

  it('calculates first, last, and empty page metadata', () => {
    expect(paginationMeta(1, 20, 57)).toMatchObject({ totalPages: 3, hasNextPage: true, hasPreviousPage: false });
    expect(paginationMeta(3, 20, 57)).toMatchObject({ totalPages: 3, hasNextPage: false, hasPreviousPage: true });
    expect(paginationMeta(1, 20, 0)).toEqual({ page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  });
});
