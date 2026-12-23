'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthLayout } from '@/components/AuthLayout';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const data = await api<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setSession(data.token, data.user); router.push('/dashboard');
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Could not log in.'); }
    finally { setBusy(false); }
  };

  return <AuthLayout><div className="auth-card"><div className="eyebrow">Welcome back</div><h2>Sign in</h2><p className="subtle">Continue building the routines that matter.</p><form className="stack" onSubmit={submit}>{error && <div className="error" role="alert">{error}</div>}<div className="field"><label htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div><div className="field"><label htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></div><button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><p className="auth-switch">New to Daymark? <Link href="/register">Create an account</Link></p></form></div></AuthLayout>;
}
