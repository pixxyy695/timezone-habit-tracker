'use client';

import Link from 'next/link';
import type { Habit } from '@/types';
import { StreakStats } from './StreakStats';

export function HabitCard({ habit, busy, onCheckIn, onBackfill, onEdit, onDelete }: {
  habit: Habit;
  busy: boolean;
  onCheckIn: () => void;
  onBackfill: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className={`habit-card ${habit.checkedInToday ? 'done' : ''}`}>
      <div className="card-top">
        <div><h2>{habit.name}</h2><p>{habit.description ?? 'A daily promise to yourself.'}</p></div>
        <span className={`status ${habit.checkedInToday ? 'done' : ''}`}>{habit.checkedInToday ? '✓ Complete' : '○ Not yet'}</span>
      </div>
      <StreakStats current={habit.currentStreak} longest={habit.longestStreak} />
      <div className="card-actions">
        <button className={habit.checkedInToday ? 'btn btn-secondary' : 'btn btn-accent'} disabled={habit.checkedInToday || busy} onClick={onCheckIn}>{busy ? 'Saving…' : habit.checkedInToday ? 'Completed today' : 'Check in for today'}</button>
        <Link className="btn btn-ghost" href={`/habits/${habit.id}`}>History</Link>
        <button className="btn btn-ghost" onClick={onBackfill}>Backfill</button>
        <button className="btn btn-ghost" onClick={onEdit} aria-label={`Edit ${habit.name}`}>Edit</button>
        <button className="btn btn-danger" onClick={onDelete} aria-label={`Delete ${habit.name}`}>Delete</button>
      </div>
    </article>
  );
}
