"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A button in the top bar that opens a panel under it: the app switcher on the left and the account
 * menu on the right. Closes on a click outside or Escape, not on a click inside, so a dialog opened
 * from the panel keeps working.
 */
// `id` is fixed by the caller: React's useId can number the panel differently on the server and in
// the browser (a hydration mismatch); each menu appears once per page.
export function TopMenu({ id, button, label, className, panelClass, children }: {
  id: string; button: React.ReactNode; label: string; className: string; panelClass: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className="tm" ref={box}>
      <button type="button" className={className} aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen(o => !o)}>
        {button}
      </button>
      <div id={id} className={`tm-panel ${panelClass}`} hidden={!open}>{children}</div>
    </div>
  );
}
