import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env.js';
import { User } from '../models/User.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';
import { AppError } from '../utils/errors.js';

const publicUser = (user: { _id: { toString(): string }; email: string; timezone: string; createdAt: Date }) => ({
  id: user._id.toString(), email: user.email, timezone: user.timezone, createdAt: user.createdAt
});

const tokenFor = (id: string) => jwt.sign(
  { sub: id },
  getJwtSecret(),
  { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] }
);

const duplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({ email: input.email, passwordHash, timezone: input.timezone });
    res.status(201).json({ user: publicUser(user), token: tokenFor(user._id.toString()) });
  } catch (error) {
    if (duplicateKey(error)) return next(new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.'));
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await User.findOne({ email: input.email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }
    res.json({ user: publicUser(user), token: tokenFor(user._id.toString()) });
  } catch (error) { next(error); }
};

export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.auth!.userId).lean();
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
};
