import { useLayoutEffect, useRef, type ReactNode } from "react";

type Props = { labelledBy: string; busy: boolean; onClose: () => void; children: ReactNode; wide?: boolean };

export default function Dialog({ labelledBy, busy, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={labelledBy} aria-busy={busy}
      onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
      onClick={e => { if (!busy && e.target === e.currentTarget) onClose(); }}
      className={"m-auto mt-auto mb-0 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl bg-white text-ink shadow-xl sm:mb-auto sm:rounded-2xl " + (wide ? "max-w-2xl" : "max-w-lg")}>
      {children}
    </dialog>
  );
}
