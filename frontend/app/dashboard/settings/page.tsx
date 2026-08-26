'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/types';

const zones = ['Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [timezone, setTimezone] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user) setTimezone(user.timezone);
  }, [user]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api<{ user: User }>('/users/timezone', { method: 'PATCH', body: JSON.stringify({ timezone }) }); updateUser(result.user); setNotice('Timezone updated. Dashboard dates will now use this timezone.');
    }
    catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update timezone.');
    }
    finally {
      setBusy(false);
    }
  };
  return <AppShell><div className="page-head"><div><div className="eyebrow">Preferences</div><h1>Timezone settings</h1><p className="subtle">Control how Daymark determines your current local day.</p></div></div><section className="settings-card"><div className="current-zone"><span>Current timezone</span><code>{user?.timezone ?? 'Loading…'}</code></div><div className="settings-note">Changing your timezone affects the definition of today and future check-ins. Existing historical check-ins, their local dates, and the timezone used when they were recorded remain unchanged.</div><form className="stack" onSubmit={save}>{error && <div className="error" role="alert">{error}</div>}{notice && <div className="success" role="status">{notice}</div>}<div className="field"><label htmlFor="timezone">Change timezone</label><input id="timezone" className="input" list="settings-zones" required value={timezone} onChange={(event) => setTimezone(event.target.value)} placeholder="America/New_York" /><datalist id="settings-zones">{zones.map((zone) => <option key={zone} value={zone} />)}</datalist><small className="subtle">Use a full IANA name, not abbreviations such as IST or EST.</small></div><div><button className="btn btn-primary" disabled={busy || timezone === user?.timezone}>{busy ? 'Saving…' : 'Save timezone'}</button></div></form></section></AppShell>;
}
