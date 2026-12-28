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
      <button
  disabled={busy}
  onClick={async () => {
    console.log('Google button clicked');

    setBusy(true);
    setError(null);

    try {
      console.log('Starting Firebase sign-in...');

      const result = await signIn();

      console.log('Firebase sign-in result:', result);

      onDone?.(result.user);

    } catch (err) {
      console.error('Google sign-in failed:', err);

      const code = (err as { code?: string }).code ?? String(err);

      setError(
        new Error(`Sign-in didn’t finish (${code}). Please try again.`)
      );
    } finally {
      setBusy(false);
    }
  }}
>
  <FcGoogle aria-hidden />
  Sign in with Google
</button>
      {busy && <p role="status">Waiting for the Google window… If you don’t see one, allow pop-ups or open this page in Chrome or Safari, then reload.</p>}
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
  if (!user) return <main className="center"><img className="logo" src="/logo.png" alt="" width="128" height="128" /><h1>UnitFocus</h1><p>Manage distractions and focus at work.</p><GoogleButton /></main>;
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
