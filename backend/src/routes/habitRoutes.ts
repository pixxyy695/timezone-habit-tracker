import { Router } from 'express';
import { addCheckIn, checkInHistory } from '../controllers/checkInController.js';
import { createHabit, deleteHabit, getHabit, listHabits, updateHabit } from '../controllers/habitController.js';
import { requireAuth } from '../middleware/auth.js';

export const habitRouter = Router();
habitRouter.use(requireAuth);
habitRouter.get('/', listHabits);
habitRouter.post('/', createHabit);
habitRouter.get('/:id/check-ins', checkInHistory);
habitRouter.post('/:id/check-ins', addCheckIn);
habitRouter.get('/:id', getHabit);
habitRouter.patch('/:id', updateHabit);
habitRouter.delete('/:id', deleteHabit);
