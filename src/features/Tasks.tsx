import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MdAdd, MdEdit, MdPlayArrow } from 'react-icons/md';
import { useNavigate } from 'react-router-dom';
import { ManageTask } from './ManageTask';
import { title } from '../lib/format';
import { api, type Task } from '../api/client';
import { Dialog, ErrorText } from '../components/ui';

export function Tasks() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState<Task>();
  const [all, setAll] = useState(false);
  const nav = useNavigate();
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const start = useMutation({
    mutationFn: (id: number) => api.startBlock(id, 'FOCUS'),
    onSuccess: b => { qc.setQueryData(['active'], b); nav('/timer'); },
  });
  const create = useMutation({
    mutationFn: api.createTask,
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['tasks'] }); setAdding(false); },
  });
  const pending = tasks.data?.filter(t => !t.archived && (all || ['PENDING', 'ACTIVE', 'PAUSED'].includes(t.status)));
  return (
    <main>
      <h1>My Tasks</h1>
      {tasks.isPending && <p>Loading tasks…</p>}
      <ErrorText error={tasks.error ?? start.error} />
      {tasks.error && <button onClick={() => tasks.refetch()}>Try again</button>}
      {pending?.length === 0 && <p>No pending tasks. Add one to start focusing.</p>}
      <label className="check"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} />Show completed and stopped</label>
      <ul>
        {pending?.map(t => (
          <li key={t.id} style={{ borderColor: t.color ?? undefined }}>
            <span>{t.title}<br /><small>{title(t.status)}</small></span>
            <span className="row tight"><button className="icon" title="Manage task" aria-label={`Manage ${t.title}`} onClick={() => setManaging(t)}><MdEdit aria-hidden /></button>
            <button className="icon primary" title="Start focus" disabled={start.isPending} aria-label={`Proceed with ${t.title}`} onClick={() => {
              if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
              start.mutate(t.id);
            }}><MdPlayArrow aria-hidden /></button></span>
          </li>
        ))}
      </ul>
      <button className="primary" onClick={() => { create.reset(); setAdding(true); }}><MdAdd aria-hidden /> Add new</button>
      {managing && <ManageTask key={managing.id} task={managing} onClose={() => setManaging(undefined)} />}
      {adding && (
        <Dialog title="New task" onClose={() => setAdding(false)}>
          <form onSubmit={e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const title = String(f.get('title')).trim();
            if (title) create.mutate({
              title,
              description: String(f.get('description')).trim() || undefined,
              color: String(f.get('color')) || undefined,
            });
          }}>
            <label>Title<input name="title" required maxLength={200} autoFocus /></label>
            <label>Description (optional)<textarea name="description" /></label>
            <label>Colour (optional)
              <select name="color"><option value="">None</option><option value="#4f7d6b">Green</option><option value="#4a6fa5">Blue</option><option value="#a8763e">Amber</option><option value="#8a5a83">Plum</option></select>
            </label>
            <ErrorText error={create.error} />
            <button className="primary" disabled={create.isPending}>Save task</button>
            <button type="button" onClick={() => setAdding(false)}>Cancel</button>
          </form>
        </Dialog>
      )}
    </main>
  );
}