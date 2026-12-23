import { Schema, model, Types } from 'mongoose';

export interface IHabit {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300 }
  },
  { timestamps: true, versionKey: false }
);

export const Habit = model<IHabit>('Habit', habitSchema);
