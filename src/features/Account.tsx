import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { logOut } from '../auth/firebase';
import { Dialog, ErrorText } from '../components/ui';
import { DEFAULTS, LENGTH, saveLengths } from '../lib/timer';

function TimerSettings() {
  const [minutes, setMinutes] = useState({ FOCUS: String(LENGTH.FOCUS / 60), BREAK: String(LENGTH.BREAK / 60) });
  const [message, setMessage] = useState('');
  const apply = (next: typeof DEFAULTS, text: string) => {
    saveLengths(next);
    setMinutes({ FOCUS: String(next.FOCUS / 60), BREAK: String(next.BREAK / 60) });
    setMessage(text);
  };
  const field = (key: 'FOCUS' | 'BREAK', label: string, max: number) => (
    <label>{label}<input type="number" required min={1} max={max} step={1} value={minutes[key]}
      onChange={e => { setMinutes({ ...minutes, [key]: e.target.value }); setMessage(''); }} /></label>
  );
  return (
    <form className="card" onSubmit={e => {
      e.preventDefault();
      apply({ FOCUS: Number(minutes.FOCUS) * 60, BREAK: Number(minutes.BREAK) * 60 }, 'Saved. Applies from your next block.');
    }}>
      <h2>Timers</h2>
      {field('FOCUS', 'Focus (minutes)', 180)}
      {field('BREAK', 'Break (minutes)', 60)}
      <small>Saved on this device only.</small>
      {message && <p role="status">{message}</p>}
      <button className="primary">Save timers</button>
      <button type="button" onClick={() => apply(DEFAULTS, 'Defaults restored.')}>Use defaults (50 and 10)</button>
    </form>
  );
}

export function AccountPage() {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });
  const save = useMutation({ mutationFn: api.updateMe, onSuccess: u => { qc.setQueryData(['me'], u); } });
  const remove = useMutation({ mutationFn: api.deleteMe, onSuccess: () => logOut() });
  const u = me.data;
  if (!u) return <main><p>Loading…</p><ErrorText error={me.error} /></main>;
  return (
    <main>
      <h1>Profile</h1>
      <p>{u.email}</p>
      <form className="card" onChange={() => { if (!save.isPending) save.reset(); }} onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k)).trim();
        save.mutate({ fullName: get('fullName'), phone: get('phone'), timeZone: get('timeZone') });
      }}>
        <label>Full name<input name="fullName" required maxLength={100} defaultValue={u.fullName} /></label>
        <label>Phone<input name="phone" type="tel" required maxLength={16} defaultValue={u.phone} /></label>
        <label>Time zone<input name="timeZone" readOnly value={u.timeZone} style={{ color: 'var(--muted)', background: 'var(--tint)' }} /></label>
        <ErrorText error={save.error} />
        {save.isSuccess && <p role="status">Saved.</p>}
        <button className="primary" disabled={save.isPending}>Save changes</button>
      </form>
      <TimerSettings />
      <p className="row">
        <button onClick={() => void logOut()}>Sign out</button>
        <button onClick={() => setConfirming(true)}>Delete account</button>
      </p>
      {confirming && (
        <Dialog title="Delete your account?" onClose={() => setConfirming(false)}>
          <p>This removes your UnitFocus account. You may not be able to get your data back.</p>
          <ErrorText error={remove.error} />
          <button disabled={remove.isPending} onClick={() => remove.mutate()}>Delete account</button>
          <button className="primary" onClick={() => setConfirming(false)}>Keep it</button>
        </Dialog>
      )}
    </main>
  );
}