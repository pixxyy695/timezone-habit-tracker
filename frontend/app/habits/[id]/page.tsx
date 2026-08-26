'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Pagination } from '@/components/Pagination';
import { StreakStats } from '@/components/StreakStats';
import { api, ApiError } from '@/lib/api';
import type { CheckIn, Habit, PaginationState } from '@/types';

type HistoryData = {
  habit: Habit;
  timezone: string;
  localToday: string;
  checkIns: CheckIn[];
  pagination: PaginationState;
};

export default function HabitHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState(1); const [data, setData] = useState<HistoryData | null>(null); const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await api<HistoryData>(`/habits/${id}/check-ins?page=${page}&limit=20`)); setError(''); }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Could not load history.'); }
  }, [id, page]);
  useEffect(() => { void load(); }, [load]);
  return <AppShell><Link className="nav-link" href="/dashboard">← Back to habits</Link>{error && <div className="error" style={{ marginTop: 22 }}>{error}</div>}{!data ? <div className="skeleton" style={{ marginTop: 24 }} /> : <><div className="page-head" style={{ marginTop: 18 }}><div><div className="eyebrow">Habit history</div><h1>{data.habit.name}</h1><p className="subtle">{data.habit.description ?? 'Your full record of local-day completions.'}</p></div><div className="date-pill">◷ Today is {data.localToday} · {data.timezone}</div></div><section className="detail-card"><StreakStats current={data.habit.currentStreak} longest={data.habit.longestStreak} />{data.checkIns.length === 0 ? <div className="empty" style={{ marginTop: 22 }}><div className="empty-icon">○</div><h2>No check-ins yet</h2><p>Complete this habit from the dashboard to begin its record.</p></div> : <><div className="table-wrap"><table className="history-table"><thead><tr><th>Local date</th><th>Recorded instant (UTC)</th><th>Timezone used</th></tr></thead><tbody>{data.checkIns.map((item) => <tr key={item.id}><td><strong>{item.localDate}</strong></td><td>{new Date(item.checkedInAt).toISOString().replace('.000Z', 'Z')}</td><td>{item.timezone}</td></tr>)}</tbody></table></div><Pagination pagination={data.pagination} onPage={setPage} /></>}</section></>}</AppShell>;
}
