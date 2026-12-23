import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { getJwtSecret } from '../config/env.js';
import { AppError } from '../utils/errors.js';

type TokenPayload = { sub: string };

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), getJwtSecret()) as TokenPayload;
    if (!payload.sub || !Types.ObjectId.isValid(payload.sub)) throw new Error('Invalid subject');
    req.auth = { userId: new Types.ObjectId(payload.sub) };
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'The access token is invalid or expired.'));
  }
};
