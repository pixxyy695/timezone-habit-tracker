import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { authRouter } from './routes/authRoutes.js';
import { habitRouter } from './routes/habitRoutes.js';
import { userRouter } from './routes/userRoutes.js';
import { errorHandler, notFound } from './utils/errors.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: false }));
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/habits', habitRouter);
app.use('/api/users', userRouter);
app.use(notFound);
app.use(errorHandler);
