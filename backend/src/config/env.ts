import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/habit-tracker'),
  JWT_SECRET: z.string().min(16).optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:3000')
});

export const env = schema.parse(process.env);

export const getJwtSecret = (): string => {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET is required to run authentication.');
  return env.JWT_SECRET;
};
