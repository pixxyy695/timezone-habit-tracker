import type { NextFunction, Request, Response } from 'express';
import { CheckIn } from '../models/CheckIn.js';
import { Habit } from '../models/Habit.js';
import { getHabitWithState, getOwnedHabit, listHabitsWithState } from '../services/habitService.js';
import { habitCreateSchema, habitUpdateSchema } from '../validators/schemas.js';

export const listHabits = async (req: Request, res: Response, next: NextFunction) => {
  try { res.json(await listHabitsWithState(req.auth!.userId)); } catch (error) { next(error); }
};

export const createHabit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = habitCreateSchema.parse(req.body);
    const habit = await Habit.create({ ...input, userId: req.auth!.userId });
    res.status(201).json({ habit: await getHabitWithState(habit._id.toString(), req.auth!.userId) });
  } catch (error) { next(error); }
};

export const getHabit = async (req: Request, res: Response, next: NextFunction) => {
  try { res.json({ habit: await getHabitWithState(req.params.id as string, req.auth!.userId) }); } catch (error) { next(error); }
};

export const updateHabit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = habitUpdateSchema.parse(req.body);
    const habit = await getOwnedHabit(req.params.id as string, req.auth!.userId);
    await Habit.updateOne({ _id: habit._id }, { $set: input });
    res.json({ habit: await getHabitWithState(habit._id.toString(), req.auth!.userId) });
  } catch (error) { next(error); }
};

export const deleteHabit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const habit = await getOwnedHabit(req.params.id as string, req.auth!.userId);
    await Habit.deleteOne({ _id: habit._id });
    await CheckIn.deleteMany({ habitId: habit._id });
    res.status(204).send();
  } catch (error) { next(error); }
};
