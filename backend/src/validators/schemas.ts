import { z } from 'zod';
import { isValidTimezone } from '../utils/localDay.js';

const timezone = z.string().refine(isValidTimezone, { message: 'Provide a valid IANA timezone.' });

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
  timezone
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1)
});

export const habitCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional()
});

export const habitUpdateSchema = habitCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const checkInSchema = z.object({ date: z.string().optional() });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const timezoneUpdateSchema = z.object({ timezone });
