'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, router, user]);
  if (loading || !user) return <div className="shell-main"><div className="skeleton" /></div>;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/dashboard"><span className="brand-mark">✓</span> Daymark</Link>
        <nav className="nav" aria-label="Main navigation">
          <Link className="nav-link" aria-current={pathname === '/dashboard' ? 'page' : undefined} href="/dashboard">⌂ <span>Habits</span></Link>
          <Link className="nav-link" aria-current={pathname === '/dashboard/settings' ? 'page' : undefined} href="/dashboard/settings">⚙ <span>Settings</span></Link>
          <button className="btn btn-ghost" onClick={() => { logout(); router.push('/login'); }}>Log out</button>
        </nav>
      </header>
      <main className="shell-main">{children}</main>
    </div>
  );
}
