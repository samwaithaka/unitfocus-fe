import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MdChecklist, MdHome, MdInsights, MdPerson, MdTimer, MdToday } from 'react-icons/md';
import type { Block } from '../api/client';
import { clock, useRemaining } from '../lib/timer';

export function Header({ running }: { running: boolean }) {
  return (
    <header>
      <strong className="brand"><img src="/logo.png" alt="" width="36" height="36" />UnitFocus</strong>
      <nav aria-label="Main">
        <NavLink to="/" end><MdHome aria-hidden />Home</NavLink>
        {running && <NavLink to="/timer"><MdTimer aria-hidden />Timer</NavLink>}
        <NavLink to="/tasks"><MdChecklist aria-hidden />Tasks</NavLink>
        <NavLink to="/today"><MdToday aria-hidden />Today</NavLink>
        <NavLink to="/dashboard"><MdInsights aria-hidden />Dashboard</NavLink>
        <NavLink to="/profile"><MdPerson aria-hidden />Profile</NavLink>
      </nav>
    </header>
  );
}

// Stays mounted on every screen, so the end-of-timer alert is never missed.
export function Running({ block }: { block: Block }) {
  const left = useRemaining(block);
  const { pathname } = useLocation();
  const done = left === 0;
  const name = block.blockType === 'FOCUS' ? 'Focus' : 'Break';
  useEffect(() => {
    if (!done) return;
    try { if (Notification.permission === 'granted') new Notification('UnitFocus', { body: `${name} time is up.` }); } catch { /* unsupported */ }
  }, [done, name]);
  return pathname === '/timer' ? null : <Link className="banner" to="/timer">{name} · {clock(left)} · Back to timer</Link>;
}
