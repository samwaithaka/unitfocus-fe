import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { MdEditNote, MdFreeBreakfast, MdPlayArrow, MdStop } from 'react-icons/md';
import { api, type Block } from '../api/client';
import { Dialog, ErrorText } from '../components/ui';
import { clock, useRemaining } from '../lib/timer';

export function useFinish(block: Block) {
  const qc = useQueryClient();
  const nav = useNavigate();
  return useMutation({
    mutationFn: (s: 'COMPLETED' | 'ABANDONED') => api.finishBlock(block.id, s),
    onSuccess: () => { nav('/'); qc.setQueryData(['active'], null); },
    onError: () => qc.invalidateQueries({ queryKey: ['active'] }),
  });
}

export function Timer({ block }: { block: Block }) {
  const qc = useQueryClient();
  const focus = block.blockType === 'FOCUS';
  const left = useRemaining(block);
  const [dialog, setDialog] = useState<'impulse' | 'stop' | null>(null);
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const title = tasks.data?.find(t => t.id === block.taskId)?.title ?? 'Current task';
  const titleTr = title.length > 15
  ? title.slice(0, 15) + '...'
  : title;
  const swap = useMutation({
    mutationFn: () => api.startBlock(block.taskId, focus ? 'BREAK' : 'FOCUS'),
    onSuccess: b => qc.setQueryData(['active'], b),
  });
  const finish = useFinish(block);
  const impulse = useMutation({
    mutationFn: (note: string) => api.addImpulse(block.id, note),
    onSuccess: () => { setDialog(null); void qc.invalidateQueries({ queryKey: ['impulses'] }); },
  });
  const done = left === 0;
  const message = focus ? 'Focus time is up. Take a break when you’re ready.' : 'Break is over. Go back when you’re ready.';
  const parked = useQuery({ queryKey: ['impulses'], queryFn: api.unresolved, enabled: !focus });
  const resolve = useMutation({ mutationFn: api.resolve, onSuccess: () => qc.invalidateQueries({ queryKey: ['impulses'] }) });
  const busy = swap.isPending || finish.isPending;
  return (
    <main className="center">
      <h1>{titleTr}</h1>
      <p>{focus ? 'Focus' : 'Break'}</p>
      <div className="clock" role="timer">{clock(left)}</div>
      <p role="status">{done ? message : ''}</p>
      <ErrorText error={swap.error ?? finish.error} />
      <div className="row">
        {focus && <button className="primary" disabled={busy} onClick={() => { impulse.reset(); setDialog('impulse'); }}><MdEditNote aria-hidden /> Impulse</button>}
        <button disabled={busy} onClick={() => swap.mutate()}>{focus ? <><MdFreeBreakfast aria-hidden /> Break</> : <><MdPlayArrow aria-hidden /> Back to focus</>}</button>
        <button disabled={busy} onClick={() => setDialog('stop')}><MdStop aria-hidden /> Stop</button>
      </div>
      {!focus && (
        <section className="card">
          <h2>Parked impulses</h2>
          {parked.isPending && <p>Loading…</p>}
          <ErrorText error={parked.error ?? resolve.error} />
          {parked.data?.length === 0 && <p>Nothing parked. Enjoy your break.</p>}
          <ul>{parked.data?.map(i => <li key={i.id}><span>{i.note}</span>
            <button disabled={resolve.isPending} onClick={() => resolve.mutate(i.id)}>Resolve</button></li>)}</ul>
        </section>
      )}
      {dialog === 'impulse' && (
        <Dialog title="Note the impulse" onClose={() => setDialog(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const note = String(new FormData(e.currentTarget).get('note')).trim();
            if (note) impulse.mutate(note);
          }}>
            <label>What came up?<textarea name="note" required autoFocus /></label>
            <ErrorText error={impulse.error} />
            <button className="primary" disabled={impulse.isPending}>Save</button>
            <button type="button" onClick={() => setDialog(null)}>Cancel</button>
          </form>
        </Dialog>
      )}
      {dialog === 'stop' && (
        <Dialog title="Stop this block" onClose={() => setDialog(null)}>
          <ErrorText error={finish.error} />
          <button className="primary" disabled={busy} onClick={() => finish.mutate('COMPLETED')}>Completed</button>
          <button disabled={busy} onClick={() => finish.mutate('ABANDONED')}>Abandoned</button>
          <button onClick={() => setDialog(null)}>Keep going</button>
        </Dialog>
      )}
    </main>
  );
}

export function StalePrompt({ block, onDone }: { block: Block; onDone: () => void }) {
  const finish = useFinish(block);
  const end = (s: 'COMPLETED' | 'ABANDONED') => finish.mutate(s, { onSuccess: onDone });
  return (
    <Dialog title="You left a block running">
      <p>It started {new Date(block.startedAt).toLocaleString()}. How did it end?</p>
      <ErrorText error={finish.error} />
      <button className="primary" disabled={finish.isPending} onClick={() => end('COMPLETED')}>Completed</button>
      <button disabled={finish.isPending} onClick={() => end('ABANDONED')}>Abandoned</button>
    </Dialog>
  );
}
