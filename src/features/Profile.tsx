import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { auth, logOut } from '../auth/firebase';
import { ErrorText } from '../components/ui';

export function CompleteProfile() {
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: api.register, onSuccess: u => qc.setQueryData(['me'], u) });
  return (
    <main>
      <h1>Complete your profile</h1>
      <p>Signed in as {auth.currentUser?.email}</p>
      <form onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save.mutate({ phone: String(f.get('phone')).trim(), fullName: String(f.get('fullName')).trim() });
      }}>
        <label>Full name<input name="fullName" required maxLength={100} autoComplete="name" defaultValue={auth.currentUser?.displayName ?? ''} /></label>
        <label>Phone<input name="phone" type="tel" required maxLength={16} autoComplete="tel" /></label>
        <ErrorText error={save.error} />
        <button className="primary" disabled={save.isPending}>Save and continue</button>
        <button type="button" onClick={() => void logOut()}>Use another account</button>
      </form>
    </main>
  );
}
