import { useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { useQueryClient } from '@tanstack/react-query';
import { FcGoogle } from 'react-icons/fc';
import { auth, signIn } from './firebase';
import { setReauth } from '../api/client';
import { Dialog, ErrorText } from '../components/ui';

function GoogleButton({ onDone }: { onDone?: (u: User) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  return (
    <>
      <button disabled={busy} onClick={async () => {
        setBusy(true); setError(null);
        try { onDone?.((await signIn()).user); }
        catch { setError(new Error('Sign-in didn’t finish. Please try again.')); }
        setBusy(false);
      }}><FcGoogle aria-hidden /> Sign in with Google</button>
      <ErrorText error={error} />
    </>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>();
  const [expired, setExpired] = useState<{ uid?: string; done: () => void }>();
  useEffect(() => onAuthStateChanged(auth, u => { if (!u) qc.clear(); setUser(u); }), [qc]);
  useEffect(() => setReauth(() => new Promise<void>(done => setExpired({ uid: auth.currentUser?.uid, done }))), []);

  if (user === undefined) return <main><p>Loading…</p></main>;
  if (!user) return <main className="center"><h1>UnitFocus</h1><p>Manage distractions and focus at work.</p><GoogleButton /></main>;
  return (
    <div key={user.uid}>
      {children}
      {expired && (
        <Dialog title="Please sign in again">
          <p>Your session ended. A running block is kept safe.</p>
          <GoogleButton onDone={u => {
            // A different account must not inherit this one's screen or requests.
            if (u.uid !== expired.uid) { location.reload(); return; }
            expired.done(); setExpired(undefined);
          }} />
        </Dialog>
      )}
    </div>
  );
}
