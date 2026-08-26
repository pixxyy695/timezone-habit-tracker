'use client';

import { useEffect, useState } from 'react';
import type { Habit } from '@/types';

export function HabitForm({ habit, busy, error, onClose, onSubmit }: {
  habit?: Habit;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (value: { name: string; description?: string }) => Promise<void>;
}) {
  const [name, setName] = useState(habit?.name ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  useEffect(() => { document.getElementById('habit-name')?.focus(); }, []);
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title" onSubmit={(event) => { event.preventDefault(); void onSubmit({ name, ...(description ? { description } : {}) }); }}>
        <div className="modal-head"><div><div className="eyebrow">Your routine</div><h2 id="habit-modal-title">{habit ? 'Edit habit' : 'Create a habit'}</h2></div><button className="icon-btn" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="stack">
          {error && <div className="error" role="alert">{error}</div>}
          <div className="field"><label htmlFor="habit-name">Habit name</label><input id="habit-name" className="input" value={name} maxLength={80} required onChange={(event) => setName(event.target.value)} placeholder="Read for 30 minutes" /></div>
          <div className="field"><label htmlFor="habit-description">Description <span className="subtle">(optional)</span></label><textarea id="habit-description" className="input" value={description} maxLength={300} onChange={(event) => setDescription(event.target.value)} placeholder="A little context helps the habit feel intentional." /></div>
        </div>
        <div className="modal-actions"><button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : habit ? 'Save changes' : 'Create habit'}</button></div>
      </form>
    </div>
  );
}
