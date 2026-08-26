import { Schema, model, Types } from 'mongoose';

export interface ICheckIn {
  habitId: Types.ObjectId;
  userId: Types.ObjectId;
  checkedInAt: Date;
  localDate: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

const checkInSchema = new Schema<ICheckIn>(
  {
    habitId: { type: Schema.Types.ObjectId, ref: 'Habit', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    checkedInAt: { type: Date, required: true },
    localDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    timezone: { type: String, required: true }
  },
  { timestamps: true, versionKey: false }
);

checkInSchema.index({ habitId: 1, localDate: 1 }, { unique: true });
checkInSchema.index({ habitId: 1, localDate: -1 });

export const CheckIn = model<ICheckIn>('CheckIn', checkInSchema);
