export function StreakStats({ current, longest }: { current: number; longest: number }) {
  return (
    <div className="stats" aria-label="Streak statistics">
      <div className="stat"><div className="stat-label">Current streak</div><div className="stat-value">{current}<small>{current === 1 ? 'day' : 'days'}</small></div></div>
      <div className="stat"><div className="stat-label">Longest streak</div><div className="stat-value">{longest}<small>{longest === 1 ? 'day' : 'days'}</small></div></div>
    </div>
  );
}
