'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthLayout } from '@/components/AuthLayout';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/types';

const commonZones = ['Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'];

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const initialZone = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Kolkata';
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState(initialZone); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const data = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, timezone }) });
      setSession(data.token, data.user); router.push('/dashboard');
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Could not create your account.'); }
    finally { setBusy(false); }
  };
  return <AuthLayout><div className="auth-card"><div className="eyebrow">Start your record</div><h2>Create account</h2><p className="subtle">Your timezone defines today and keeps every streak honest.</p><form className="stack" onSubmit={submit}>{error && <div className="error" role="alert">{error}</div>}<div className="field"><label htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div><div className="field"><label htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></div><div className="field"><label htmlFor="timezone">IANA timezone</label><input id="timezone" className="input" list="timezone-options" required value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Asia/Kolkata" /><datalist id="timezone-options">{commonZones.map((zone) => <option key={zone} value={zone} />)}</datalist></div><button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></form></div></AuthLayout>;
}
