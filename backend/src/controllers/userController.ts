import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { timezoneUpdateSchema } from '../validators/schemas.js';

export const updateTimezone = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { timezone } = timezoneUpdateSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(
      req.auth!.userId,
      { $set: { timezone } },
      { new: true, runValidators: true }
    ).lean();
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
    res.json({ user: { id: user._id.toString(), email: user.email, timezone: user.timezone, createdAt: user.createdAt } });
  } catch (error) { next(error); }
};
