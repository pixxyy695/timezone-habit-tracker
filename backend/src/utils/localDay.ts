import { DateTime, IANAZone } from 'luxon';
import { AppError } from './errors.js';

const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isValidTimezone = (timezone: string): boolean =>
  IANAZone.isValidZone(timezone) && timezone.includes('/');

export const assertValidTimezone = (timezone: string): void => {
  if (!isValidTimezone(timezone)) {
    throw new AppError(400, 'INVALID_TIMEZONE', 'Provide a valid IANA timezone such as Asia/Kolkata.');
  }
};

export const isValidLocalDate = (localDate: string): boolean => {
  if (!LOCAL_DATE_PATTERN.test(localDate)) return false;
  const parsed = DateTime.fromISO(localDate, { zone: 'UTC' });
  return parsed.isValid && parsed.toISODate() === localDate;
};

export const assertValidLocalDate = (localDate: string): void => {
  if (!isValidLocalDate(localDate)) {
    throw new AppError(400, 'INVALID_DATE', 'Date must be a real calendar date in YYYY-MM-DD format.');
  }
};

export const getLocalToday = (timezone: string, now: Date = new Date()): string => {
  assertValidTimezone(timezone);
  const value = DateTime.fromJSDate(now, { zone: 'utc' }).setZone(timezone).toISODate();
  if (!value) throw new AppError(400, 'INVALID_DATE', 'Could not determine the local date.');
  return value;
};

export const localDateFromInstant = (date: Date, timezone: string): string => {
  assertValidTimezone(timezone);
  const value = DateTime.fromJSDate(date, { zone: 'utc' }).setZone(timezone).toISODate();
  if (!value) throw new AppError(400, 'INVALID_DATE', 'Could not convert this instant to a local date.');
  return value;
};

export const compareLocalDates = (a: string, b: string): number => {
  assertValidLocalDate(a);
  assertValidLocalDate(b);
  return a.localeCompare(b);
};

export const previousLocalDay = (localDate: string): string => {
  assertValidLocalDate(localDate);
  const value = DateTime.fromISO(localDate, { zone: 'UTC' }).minus({ days: 1 }).toISODate();
  if (!value) throw new AppError(400, 'INVALID_DATE', 'Could not calculate the previous local day.');
  return value;
};

export const nextLocalDay = (localDate: string): string => {
  assertValidLocalDate(localDate);
  const value = DateTime.fromISO(localDate, { zone: 'UTC' }).plus({ days: 1 }).toISODate();
  if (!value) throw new AppError(400, 'INVALID_DATE', 'Could not calculate the next local day.');
  return value;
};

export const isFutureLocalDate = (
  localDate: string,
  timezone: string,
  now: Date = new Date()
): boolean => compareLocalDates(localDate, getLocalToday(timezone, now)) > 0;

export const localDateToUtcInstant = (localDate: string, timezone: string): Date => {
  assertValidLocalDate(localDate);
  assertValidTimezone(timezone);
  const localNoon = DateTime.fromISO(localDate, { zone: timezone }).set({
    hour: 12, minute: 0, second: 0, millisecond: 0
  });
  if (!localNoon.isValid) {
    throw new AppError(400, 'INVALID_DATE', 'This date cannot be represented in the selected timezone.');
  }
  return localNoon.toUTC().toJSDate();
};
