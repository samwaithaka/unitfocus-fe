import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, ApiError } from './api/client';
import { AuthGate } from './auth/AuthGate';
import { Header, Running } from './components/Shell';
import { Today } from './features/Today';
import { AccountPage } from './features/Account';
import { StreakCard } from './features/StreakCard';
import { Dashboard } from './features/Dashboard';
import { logOut } from './auth/firebase';
import { CompleteProfile } from './features/Profile';
import { ErrorText } from './components/ui';
import { Tasks } from './features/Tasks';
import { StalePrompt, Timer } from './features/Timer';
import { isStale } from './lib/timer';

export default function App() {
  return <AuthGate><Account /></AuthGate>;
}

function Account() {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false });
  if (me.data) return <Signed />;
  if (me.error instanceof ApiError && me.error.status === 404) return <CompleteProfile />;
  return (
    <main>
      {me.error ? <>
        <ErrorText error={me.error} />
        <button onClick={() => me.refetch()}>Try again</button>
        <button onClick={() => void logOut()}>Sign out</button>
      </> : <p>Loading…</p>}
    </main>
  );
}

function Signed() {
  const active = useQuery({ queryKey: ['active'], queryFn: api.activeBlock });
  const nav = useNavigate();
  const loaded = active.data !== undefined;
  // Resume the running block's screen on first load.
  useEffect(() => { if (loaded && active.data) nav('/timer', { replace: true }); }, [loaded]);
  // Decided once, from the first load only.
  const [stale, setStale] = useState<boolean>();
  if (active.data !== undefined && stale === undefined) setStale(!!active.data && isStale(active.data));

  if (active.data === undefined) return (
    <main>
      {active.error ? <>
        <ErrorText error={active.error} />
        <button onClick={() => active.refetch()}>Try again</button>
      </> : <p>Loading…</p>}
    </main>
  );
  const block = active.data;
  if (block && stale) return <StalePrompt block={block} onDone={() => setStale(false)} />;
  return (
    <>
      <Header running={!!block} />
      {block && <Running key={block.id} block={block} />}
      <Routes>
        <Route path="/" element={<main className="center home"><h1>What are we working on?</h1><Link className="button primary" to="/tasks">Let's go!</Link><StreakCard /></main>} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/today" element={<Today />} />
        <Route path="/profile" element={<AccountPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/timer" element={block ? <Timer key={block.id} block={block} /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}