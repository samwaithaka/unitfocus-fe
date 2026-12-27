import { useEffect, useRef, type ReactNode } from 'react';

export function Dialog({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose?.(); }}>
      <h2>{title}</h2>{children}
    </dialog>
  );
}
export const ErrorText = ({ error }: { error: Error | null }) =>
  error ? <p className="error" role="alert">{error.message}</p> : null;
