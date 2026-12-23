import type { NextFunction, Request, Response } from 'express';
import { createCheckIn, getCheckInHistory } from '../services/checkInService.js';
import { checkInSchema, paginationSchema } from '../validators/schemas.js';

export const addCheckIn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = checkInSchema.parse(req.body ?? {});
    const result = await createCheckIn(req.params.id as string, req.auth!.userId, input.date);
    res.status(201).json(result);
  } catch (error) { next(error); }
};

export const checkInHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    res.json(await getCheckInHistory(req.params.id as string, req.auth!.userId, page, limit));
  } catch (error) { next(error); }
};
