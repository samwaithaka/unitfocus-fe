import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MdLocalFireDepartment } from 'react-icons/md';
import { api } from '../api/client';
import { duration } from '../lib/format';

const GOAL = 25 * 60;

export function StreakCard() {
  const { data: s, error, refetch } = useQuery({ queryKey: ['streak'], queryFn: api.streak });
  if (error && !s) return <p><button onClick={() => refetch()}>Couldn’t load your streak. Try again</button></p>;
  if (!s) return <p>Loading your streak…</p>;
  const percent = s.todayMet ? 100 : Math.min(100, (s.todayFocusSeconds / GOAL) * 100);
  return (
    <Link to="/dashboard" className="streak">
      <div className="streak-ring" style={{ background: `conic-gradient(var(--accent) ${percent}%, var(--line) 0)` }}>
        <div>
          <MdLocalFireDepartment aria-hidden />
          <b>{s.currentStreak}</b>
          <small>day streak</small>
        </div>
      </div>
      <p>{s.todayMet ? 'Today’s goal is met. Nice work.'
        : s.todayFocusSeconds > 0 ? `${duration(s.todayFocusSeconds)} of 25m today. Keep going.`
        : 'A 25-minute focus today counts towards your streak.'}</p>
      <small>Longest: {s.longestStreak} {s.longestStreak === 1 ? 'day' : 'days'}</small>
    </Link>
  );
}
