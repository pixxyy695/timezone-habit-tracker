import { Router } from 'express';
import { updateTimezone } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

export const userRouter = Router();
userRouter.patch('/timezone', requireAuth, updateTimezone);
