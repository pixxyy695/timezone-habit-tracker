import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export type ErrorCode =
  | 'INVALID_TIMEZONE' | 'INVALID_DATE' | 'FUTURE_CHECKIN'
  | 'CHECKIN_BEFORE_HABIT_CREATION' | 'DUPLICATE_CHECKIN'
  | 'HABIT_NOT_FOUND' | 'FORBIDDEN' | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS' | 'VALIDATION_ERROR'
  | 'EMAIL_ALREADY_EXISTS' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export class AppError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (_req: Request, _res: Response, next: NextFunction) =>
  next(new AppError(404, 'NOT_FOUND', 'The requested endpoint does not exist.'));

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  void _next;
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request contains invalid values.',
        details: error.issues.map(({ path, message }) => ({ path: path.join('.'), message }))
      }
    });
  }
  if (error instanceof AppError) {
    return res.status(error.status).json({
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) }
    });
  }
  console.error(error);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' }
  });
};
