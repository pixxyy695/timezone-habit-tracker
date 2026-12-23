'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { BackfillModal } from '@/components/BackfillModal';
import { HabitCard } from '@/components/HabitCard';
import { HabitForm } from '@/components/HabitForm';
import { api, ApiError } from '@/lib/api';
import type { Habit } from '@/types';

type DashboardData = { timezone: string; localToday: string; habits: Habit[] };

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState(''); 
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<'create' | 'edit' | 'backfill' | null>(null);
  const [selected, setSelected] = useState<Habit | null>(null); 
  const [busyId, setBusyId] = useState(''); const [modalError, setModalError] = useState('');
  const load = useCallback(async () => { 
    try { setData(await api<DashboardData>('/habits')); setError(''); 
    } 
    catch (caught) { 
      setError(caught instanceof ApiError ? caught.message : 'Could not load habits.'); 
    } 
  }, []);
  useEffect(() => { void load(); }, [load]);
  const fail = (caught: unknown) => setModalError(caught instanceof ApiError ? caught.message : 'The action could not be completed.');

  const saveHabit = async (value: { name: string; description?: string }) => {
    setBusyId('modal'); setModalError('');
    try { await api(selected ? `/habits/${selected.id}` : '/habits', { method: selected ? 'PATCH' : 'POST', body: JSON.stringify(value) }); setModal(null); setSelected(null); await load(); }
    catch (caught) { fail(caught); } finally { setBusyId(''); }
  };
  const checkIn = async (habit: Habit, date?: string) => {
    setBusyId(habit.id); setModalError(''); setError('');
    try { await api(`/habits/${habit.id}/check-ins`, { method: 'POST', body: JSON.stringify(date ? { date } : {}) }); setModal(null); setSelected(null); setNotice(date ? `Added ${date} to ${habit.name}.` : `${habit.name} is complete for today.`); await load(); }
    catch (caught) {
      if (date) fail(caught);
      else setError(caught instanceof ApiError ? caught.message : 'Could not check in.');
    }
    finally { setBusyId(''); }
  };
  const remove = async (habit: Habit) => {
    if (!window.confirm(`Delete “${habit.name}” and all of its history? This cannot be undone.`)) return;
    setBusyId(habit.id);
    try { await api(`/habits/${habit.id}`, { method: 'DELETE' }); setNotice(`${habit.name} was deleted.`); await load(); }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Could not delete habit.'); } finally { setBusyId(''); }
  };

  return <AppShell><div className="page-head"><div><div className="eyebrow">Daily practice</div><h1>Your habits</h1>{data && <div className="date-pill">◷ {data.localToday} · {data.timezone}</div>}</div><button className="btn btn-primary" onClick={() => { setSelected(null); setModalError(''); setModal('create'); }}>＋ New habit</button></div>{error && <div className="error" style={{ marginBottom: 20 }}>{error}</div>}{notice && <div className="success" style={{ marginBottom: 20 }}>{notice}</div>}<div className="habit-grid">{!data ? <><div className="skeleton" /><div className="skeleton" /></> : data.habits.length === 0 ? <div className="empty"><div className="empty-icon">✓</div><h2>Start with one small promise</h2><p>Create a habit, check in on your local day, and let consistency compound.</p><button className="btn btn-primary" onClick={() => setModal('create')}>Create your first habit</button></div> : data.habits.map((habit) => <HabitCard key={habit.id} habit={habit} busy={busyId === habit.id} onCheckIn={() => void checkIn(habit)} onBackfill={() => { setSelected(habit); setModalError(''); setModal('backfill'); }} onEdit={() => { setSelected(habit); setModalError(''); setModal('edit'); }} onDelete={() => void remove(habit)} />)}</div>{(modal === 'create' || modal === 'edit') && <HabitForm habit={modal === 'edit' ? selected ?? undefined : undefined} busy={busyId === 'modal'} error={modalError} onClose={() => { setModal(null); setSelected(null); }} onSubmit={saveHabit} />}{modal === 'backfill' && selected && data && <BackfillModal habitName={selected.name} localToday={data.localToday} busy={busyId === selected.id} error={modalError} onClose={() => { setModal(null); setSelected(null); }} onSubmit={(date) => checkIn(selected, date)} />}</AppShell>;
}
