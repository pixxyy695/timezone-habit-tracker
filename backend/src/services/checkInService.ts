import type { Types } from 'mongoose';
import { CheckIn } from '../models/CheckIn.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import {
  assertValidLocalDate,
  compareLocalDates,
  getLocalToday,
  isFutureLocalDate,
  localDateFromInstant,
  localDateToUtcInstant
} from '../utils/localDay.js';
import { calculateStreaks } from '../utils/streak.js';
import { getOwnedHabit } from './habitService.js';

export const isDuplicateKey = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

export const prepareCheckInRecord = ({
  requestedDate,
  timezone,
  habitCreatedAt,
  now = new Date()
}: {
  requestedDate?: string;
  timezone: string;
  habitCreatedAt: Date;
  now?: Date;
}) => {
  const localToday = getLocalToday(timezone, now);
  const localDate = requestedDate ?? localToday;
  assertValidLocalDate(localDate);
  if (isFutureLocalDate(localDate, timezone, now)) {
    throw new AppError(400, 'FUTURE_CHECKIN', 'Check-ins cannot be created for future local dates.');
  }
  const habitCreationDate = localDateFromInstant(habitCreatedAt, timezone);
  if (compareLocalDates(localDate, habitCreationDate) < 0) {
    throw new AppError(
      400,
      'CHECKIN_BEFORE_HABIT_CREATION',
      'A check-in cannot be created before the habit existed in your local timezone.'
    );
  }
  return {
    localToday,
    localDate,
    timezone,
    checkedInAt: localDate === localToday ? now : localDateToUtcInstant(localDate, timezone)
  };
};

export const paginationMeta = (page: number, limit: number, total: number) => {
  const totalPages = Math.ceil(total / limit);
  return {
    page, limit, total, totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
};

export const createCheckIn = async (
  habitId: string,
  userId: Types.ObjectId,
  requestedDate?: string,
  now: Date = new Date()
) => {
  const [habit, user] = await Promise.all([
    getOwnedHabit(habitId, userId),
    User.findById(userId).lean()
  ]);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');

  const { localToday, localDate, checkedInAt } = prepareCheckInRecord({
    requestedDate,
    timezone: user.timezone,
    habitCreatedAt: habit.createdAt,
    now
  });

  try {
    const checkIn = await CheckIn.create({
      habitId: habit._id,
      userId,
      localDate,
      timezone: user.timezone,
      checkedInAt
    });
    const dates = await CheckIn.find({ habitId: habit._id }).distinct('localDate') as string[];
    return {
      checkIn: {
        id: checkIn._id.toString(),
        localDate: checkIn.localDate,
        checkedInAt: checkIn.checkedInAt,
        timezone: checkIn.timezone
      },
      checkedInToday: dates.includes(localToday),
      ...calculateStreaks(dates, localToday)
    };
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new AppError(
        409,
        'DUPLICATE_CHECKIN',
        'This habit has already been checked in for this local day.'
      );
    }
    throw error;
  }
};

export const getCheckInHistory = async (
  habitId: string,
  userId: Types.ObjectId,
  page: number,
  limit: number
) => {
  const [habit, user] = await Promise.all([
    getOwnedHabit(habitId, userId),
    User.findById(userId).lean()
  ]);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');

  const filter = { habitId: habit._id };
  const [records, total, allDates] = await Promise.all([
    CheckIn.find(filter).sort({ localDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    CheckIn.countDocuments(filter),
    CheckIn.find(filter).distinct('localDate') as Promise<string[]>
  ]);
  const localToday = getLocalToday(user.timezone);
  return {
    habit: {
      id: habit._id.toString(),
      name: habit.name,
      ...(habit.description ? { description: habit.description } : {}),
      createdAt: habit.createdAt,
      checkedInToday: allDates.includes(localToday),
      ...calculateStreaks(allDates, localToday)
    },
    timezone: user.timezone,
    localToday,
    checkIns: records.map((record) => ({
      id: record._id.toString(),
      localDate: record.localDate,
      checkedInAt: record.checkedInAt,
      timezone: record.timezone
    })),
    pagination: paginationMeta(page, limit, total)
  };
};
