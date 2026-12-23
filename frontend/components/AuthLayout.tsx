import Link from 'next/link';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <section className="auth-art">
        <Link className="brand" href="/"><span className="brand-mark">✓</span> Daymark</Link>
        <div className="auth-copy"><div className="eyebrow">Consistency, in your timezone</div><h1>Small days.<br />Real momentum.</h1><p>Daymark treats a streak the way you live it: by your own local calendar days, not a server clock somewhere else.</p></div>
        <div className="auth-proof"><span>Local-day accurate</span><span>Backfill friendly</span><span>DST safe</span></div>
      </section>
      <section className="auth-panel">{children}</section>
    </div>
  );
}
