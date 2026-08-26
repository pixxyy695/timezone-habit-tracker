'use client';

import { useState } from 'react';

export function BackfillModal({ habitName, localToday, busy, error, onClose, onSubmit }: {
  habitName: string;
  localToday: string;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (date: string) => Promise<void>;
}) {
  const [date, setDate] = useState('');
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="backfill-title" onSubmit={(event) => { event.preventDefault(); void onSubmit(date); }}>
        <div className="modal-head"><div><div className="eyebrow">{habitName}</div><h2 id="backfill-title">Log a missed day</h2></div><button className="icon-btn" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="stack">
          <p className="subtle">Choose a past local calendar date. The server will validate it using your timezone.</p>
          {error && <div className="error" role="alert">{error}</div>}
          <div className="field"><label htmlFor="backfill-date">Completion date</label><input id="backfill-date" className="input" type="date" max={localToday} value={date} required onChange={(event) => setDate(event.target.value)} /></div>
        </div>
        <div className="modal-actions"><button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add check-in'}</button></div>
      </form>
    </div>
  );
}
