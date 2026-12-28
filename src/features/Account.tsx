import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, timeZone } from '../api/client';
import { logOut } from '../auth/firebase';
import { Dialog, ErrorText } from '../components/ui';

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
        <label>Time zone<input name="timeZone" required maxLength={32} defaultValue={u.timeZone} /></label>
        <small>This device is set to {timeZone()}.</small>
        <ErrorText error={save.error} />
        {save.isSuccess && <p role="status">Saved.</p>}
        <button className="primary" disabled={save.isPending}>Save changes</button>
      </form>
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
