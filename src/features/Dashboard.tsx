import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { api } from '../api/client';
import { ErrorText } from '../components/ui';
import { day, duration, title } from '../lib/format';

function Panel<T>({ name, q, children }: { name: string; q: UseQueryResult<T>; children: (d: T) => ReactNode }) {
  return (
    <section className="card">
      <h2>{name}</h2>
      {q.isPending && <p>Loading…</p>}
      {q.error && <><ErrorText error={q.error} /><button onClick={() => q.refetch()}>Try again</button></>}
      {q.data !== undefined && children(q.data)}
    </section>
  );
}
const WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const MARK = { MET: '✓', EXEMPT: '–', MISSED: '·' };
const monday = -((new Date().getDay() + 6) % 7);

export function Dashboard() {
  const qc = useQueryClient();
  const streak = useQuery({ queryKey: ['streak'], queryFn: api.streak });
  const history = useQuery({ queryKey: ['history'], queryFn: () => api.history(day(monday - 28), day()) });
  const weekly = useQuery({ queryKey: ['weekly'], queryFn: api.weekly });
  const records = useQuery({ queryKey: ['records'], queryFn: api.records });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: api.sessions });
  const exemptions = useQuery({ queryKey: ['exemptions'], queryFn: api.exemptions });
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });
  const changed = () => qc.invalidateQueries();
  const addOff = useMutation({ mutationFn: api.addExemption, onSuccess: changed });
  const removeOff = useMutation({ mutationFn: api.removeExemption, onSuccess: changed });
  const setDays = useMutation({ mutationFn: api.workingDays, onSuccess: changed });
  const working = me.data?.workingDays?.split(',') ?? [];
  return (
    <main>
      <h1>Your focus</h1>
      <Panel name="Streak" q={streak}>{s => <>
        <p><b>{s.currentStreak}</b> current · <b>{s.longestStreak}</b> longest</p>
        <label>{s.todayMet ? 'Today’s goal is met. Nice work.' : `Today: ${duration(s.todayFocusSeconds)} of 25m`}
          <progress max={1500} value={s.todayMet ? 1500 : s.todayFocusSeconds} /></label>
      </>}</Panel>
      <Panel name="Last five weeks" q={history}>{h => <>
        <div className="cal">{Array.from({ length: 29 - monday }, (_, i) => {
          const date = day(monday - 28 + i);
          const status = h.find(x => x.date === date)?.status;
          const label = `${date}: ${status ? title(status) : 'No record'}`;
          return <span key={date} className={status} title={label} aria-label={label} role="img">{Number(date.slice(8))} {status && MARK[status]}</span>;
        })}</div>
        <p><small>✓ met · – day off · · missed</small></p>
      </>}</Panel>
      <Panel name="This week" q={weekly}>{w => {
        const top = Math.max(1, ...w.days.map(d => d.focusSeconds));
        const c = w.current, p = w.previous;
        const rows = [
          ['Focus time', duration(c.focusSeconds), duration(p.focusSeconds)],
          ['Average block', duration(c.averageBlockSeconds), duration(p.averageBlockSeconds)],
          ['Longest block', duration(c.longestBlockSeconds), duration(p.longestBlockSeconds)],
          ['Follow-through', `${c.followThroughBlocks} of ${c.plannedBlocks}`, `${p.followThroughBlocks} of ${p.plannedBlocks}`],
          ['Parked impulses', c.parkedImpulses, p.parkedImpulses],
        ];
        return <>
          <div className="bars">{w.days.map(d => <div key={d.date}><small>{duration(d.focusSeconds)}</small><i style={{ height: `${(d.focusSeconds / top) * 6}rem` }} /><small>{new Date(d.date + 'T12:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</small></div>)}</div>
          <table><thead><tr><th /><th>This week</th><th>Last week</th></tr></thead>
            <tbody>{rows.map(([n, a, b]) => <tr key={n}><th scope="row">{n}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
        </>;
      }}</Panel>
      <Panel name="Records" q={records}>{r => <p>Longest block <b>{duration(r.longestBlockSeconds)}</b> · Longest streak <b>{r.longestStreak}</b></p>}</Panel>
      <Panel name="Sessions, last 28 days" q={sessions}>{s => <>
        {s.bestSessionId == null && <p>A few more blocks are needed to pick your best session.</p>}
        <ul>{s.sessions.map(x => <li key={x.sessionId} className={x.sessionId === s.bestSessionId ? 'best' : ''}>
          <span>{x.title}{x.sessionId === s.bestSessionId && ' ★ Best'}</span>
          <small>{duration(x.totals.focusSeconds)} · {x.totals.focusBlocks} blocks · avg {duration(x.totals.averageBlockSeconds)}</small>
        </li>)}</ul>
      </>}</Panel>
      <Panel name="Days off" q={exemptions}>{list => <>
        <ErrorText error={addOff.error ?? removeOff.error} />
        {list.length === 0 && <p>No days off added.</p>}
        <ul>{list.map(x => <li key={x.date}><span>{x.date} {x.reason}</span>
          {x.date >= day(-1) && <button disabled={removeOff.isPending} onClick={() => removeOff.mutate(x.date)}>Remove</button>}</li>)}</ul>
        <form onSubmit={e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          addOff.mutate({ date: String(f.get('date')), reason: String(f.get('reason')).trim() || undefined });
        }}>
          <label>Date<input type="date" name="date" min={day(-1)} required /></label>
          <label>Reason (optional)<input name="reason" /></label>
          <button disabled={addOff.isPending}>Add day off</button>
        </form>
        <h3>Working days</h3>
        <ErrorText error={setDays.error} />
        <div className="row">{WEEK.map(d => <label key={d} className="check"><input type="checkbox" checked={working.includes(d)} disabled={setDays.isPending}
          onChange={() => setDays.mutate(WEEK.filter(x => (x === d) !== working.includes(x)))} />{title(d).slice(0, 3)}</label>)}</div>
      </>}</Panel>
    </main>
  );
}
