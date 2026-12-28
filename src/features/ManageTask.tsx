import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Task } from '../api/client';
import { Dialog, ErrorText } from '../components/ui';
import { title } from '../lib/format';

export function ManageTask({ task, onClose }: { task: Task; onClose: () => void }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['tasks'] });
  const save = useMutation({ mutationFn: (b: Parameters<typeof api.updateTask>[1]) => api.updateTask(task.id, b), onSuccess: async () => { await refresh(); onClose(); } });
  const archive = useMutation({ mutationFn: () => api.archiveTask(task.id), onSuccess: async () => { await refresh(); onClose(); } });
  const remarks = useQuery({ queryKey: ['remarks', task.id], queryFn: () => api.remarks(task.id) });
  const add = useMutation({ mutationFn: (note: string) => api.addRemark(task.id, note), onSuccess: () => qc.invalidateQueries({ queryKey: ['remarks', task.id] }) });
  const busy = save.isPending || archive.isPending;
  return (
    <Dialog title="Manage task" onClose={onClose}>
      <form onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save.mutate({ title: String(f.get('title')).trim(), description: String(f.get('description')), status: f.get('status') as Task['status'], color: task.color ?? undefined });
      }}>
        <label>Title<input name="title" required maxLength={200} defaultValue={task.title} /></label>
        <label>Description<textarea name="description" defaultValue={task.description ?? ''} /></label>
        <label>Status<select name="status" defaultValue={task.status}>
          {['PENDING', 'ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED'].map(s => <option key={s} value={s}>{title(s)}</option>)}
        </select></label>
        <ErrorText error={save.error ?? archive.error} />
        <button className="primary" disabled={busy}>Save changes</button>
      </form>
      <h3>Remarks</h3>
      {remarks.isPending && <p>Loading…</p>}
      <ErrorText error={remarks.error ?? add.error} />
      {remarks.data?.length === 0 && <p>No remarks yet.</p>}
      {remarks.data?.map(r => <p key={r.id}>{r.note}<br /><small>{new Date(r.createdAt).toLocaleString()}</small></p>)}
      <form onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        const note = String(new FormData(form).get('note')).trim();
        if (note) add.mutate(note, { onSuccess: () => form.reset() });
      }}>
        <label>New remark<textarea name="note" required /></label>
        <button disabled={add.isPending}>Add remark</button>
      </form>
      <p className="row">
        <button disabled={busy} onClick={e => { const b = e.currentTarget; if (b.dataset.sure) archive.mutate(); else { b.dataset.sure = '1'; b.textContent = 'Confirm archive'; } }}>Archive</button>
        <button onClick={onClose}>Close</button>
      </p>
    </Dialog>
  );
}
