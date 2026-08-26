import { Types } from 'mongoose';
import { CheckIn } from '../models/CheckIn.js';
import { Habit, type IHabit } from '../models/Habit.js';
import { User } from '../models/User.js';
import { getLocalToday } from '../utils/localDay.js';
import { AppError } from '../utils/errors.js';
import { calculateStreaks } from '../utils/streak.js';

export const getOwnedHabit = async (habitId: string, userId: Types.ObjectId) => {
  if (!Types.ObjectId.isValid(habitId)) {
    throw new AppError(404, 'HABIT_NOT_FOUND', 'Habit not found.');
  }
  const habit = await Habit.findById(habitId).lean();
  assertHabitOwnership(habit, userId);
  return habit;
};

export function assertHabitOwnership(
  habit: { userId: Types.ObjectId } | null,
  userId: Types.ObjectId
): asserts habit is { userId: Types.ObjectId } {
  if (!habit) throw new AppError(404, 'HABIT_NOT_FOUND', 'Habit not found.');
  if (!habit.userId.equals(userId)) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this habit.');
  }
}

const habitView = (habit: IHabit & { _id: Types.ObjectId }, dates: string[], localToday: string) => {
  const streaks = calculateStreaks(dates, localToday);
  return {
    id: habit._id.toString(),
    name: habit.name,
    ...(habit.description ? { description: habit.description } : {}),
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
    checkedInToday: dates.includes(localToday),
    ...streaks
  };
};

export const listHabitsWithState = async (userId: Types.ObjectId) => {
  const user = await User.findById(userId).lean();
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
  const localToday = getLocalToday(user.timezone);
  const habits = await Habit.find({ userId }).sort({ createdAt: -1 }).lean();
  const ids = habits.map((habit) => habit._id);
  const checkIns = ids.length
    ? await CheckIn.find({ habitId: { $in: ids } }).select('habitId localDate').lean()
    : [];
  const byHabit = new Map<string, string[]>();
  for (const item of checkIns) {
    const key = item.habitId.toString();
    byHabit.set(key, [...(byHabit.get(key) ?? []), item.localDate]);
  }
  return {
    timezone: user.timezone,
    localToday,
    habits: habits.map((habit) => habitView(habit, byHabit.get(habit._id.toString()) ?? [], localToday))
  };
};

export const getHabitWithState = async (habitId: string, userId: Types.ObjectId) => {
  const [habit, user] = await Promise.all([
    getOwnedHabit(habitId, userId),
    User.findById(userId).lean()
  ]);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
  const dates = await CheckIn.find({ habitId: habit._id }).distinct('localDate') as string[];
  return habitView(habit, dates, getLocalToday(user.timezone));
};
