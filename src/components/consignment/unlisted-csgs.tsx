"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { OUTLETS_PATH, fmtDate, fmtInt, outletKey, type OutletRef } from "@/lib/consignment/analyze";
import type { UnlistedCsg } from "@/lib/consignment/unlisted";
import { fieldCls } from "./filter-selects";

type Added = { csgNo: string; outlet: string; outletKey: string };

/**
 * CSG files that are saved but on no store, so search cannot find them. A search
 * that matches one shows it straight away; otherwise the list stays folded.
 * Each can be added to the store named on the file, or to another one.
 */
export function UnlistedCsgs({ items, stores, owners, needle }: {
  items: UnlistedCsg[]; stores: OutletRef[]; owners: string[]; /** The outlet search, lower case. */ needle: string;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<Added[]>([]);
  const panel = useId();
  const listId = useId();
  const matching = needle ? items.filter(i => i.store.toLowerCase().includes(needle) || i.csgNo.toLowerCase().includes(needle)) : [];
  const shown = matching.length ? matching : open ? items : [];
  const names = [...new Set(stores.map(s => s.outlet))].sort((a, b) => a.localeCompare(b));

  if (!items.length && !done.length) return null;

  return (
    <section aria-label="Uploaded CSG files on no store" className="rounded-xl border border-warn/40 bg-surface">
      <div role="status" aria-live="polite">
        {done.map(d => (
          <p key={d.csgNo} className="border-b border-line px-4 py-2.5 text-sm font-semibold text-ok">
            {d.csgNo} is now on {d.outlet}.{" "}
            <a href={`${OUTLETS_PATH}/${encodeURIComponent(d.outletKey)}`} className="text-ink-2 underline hover:text-ink">Open the store</a>
          </p>
        ))}
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <p className="text-sm text-ink">
            <span className="font-semibold text-warn">
              {matching.length
                ? `${matching.length} uploaded ${matching.length === 1 ? "CSG matches" : "CSGs match"} your search but ${matching.length === 1 ? "is" : "are"} on no store yet.`
                : `${items.length} uploaded ${items.length === 1 ? "CSG is" : "CSGs are"} on no store yet.`}
            </span>{" "}
            <span className="text-ink-2">The workbook does not list {(matching.length || items.length) === 1 ? "it" : "them"}.</span>
          </p>
          {!matching.length && (
            <button
              type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(o => !o)}
              className="rounded-lg border border-line-strong px-3 py-1.5 text-sm font-semibold text-ink-2 hover:border-brand hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
            >
              {open ? "Hide" : "Show them"}
            </button>
          )}
        </div>
      )}
      <datalist id={listId}>{names.map(n => <option key={n} value={n} />)}</datalist>
      <ul id={panel}>
        {shown.map(i => (
          <Row key={i.csgNo} item={i} stores={stores} owners={owners} listId={listId} onDone={a => setDone(d => [...d, a])} />
        ))}
      </ul>
    </section>
  );
}

function Row({ item, stores, owners, listId, onDone }: {
  item: UnlistedCsg; stores: OutletRef[]; owners: string[]; listId: string; onDone: (a: Added) => void;
}) {
  const router = useRouter();
  const [store, setStore] = useState(item.store);
  const [owner, setOwner] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const known = stores.find(s => outletKey(s.outlet) === outletKey(store));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/consignment/unlisted", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csgNo: item.csgNo, store, owner }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(json.error ?? "Could not add it.");
      else { onDone({ csgNo: json.csgNo, outlet: json.outlet, outletKey: json.outletKey }); router.refresh(); }
    } catch {
      setError("Could not add it. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="border-t border-line px-4 py-3">
      <form onSubmit={add} className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <div className="w-40">
          <p className="font-mono text-[0.8125rem] font-semibold text-ink">{item.csgNo}</p>
          <p className="text-sm tabular-nums text-ink-2">{fmtInt(item.boxes)} boxes, {fmtDate(item.csgDate)}</p>
        </div>
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs text-ink-2">
          Store
          <input list={listId} value={store} onChange={e => setStore(e.target.value)} required maxLength={80} className={fieldCls} />
        </label>
        <div className="flex w-48 flex-col gap-1 text-xs text-ink-2">
          {known ? (
            <>
              Salesman
              <p className="py-1.5 text-sm text-ink">{known.owner || "None listed"}</p>
            </>
          ) : (
            <label className="flex flex-col gap-1">
              Salesman (new store)
              <select value={owner} onChange={e => setOwner(e.target.value)} required className={fieldCls}>
                <option value="">Choose</option>
                {owners.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
          )}
        </div>
        <button
          type="submit" disabled={busy}
          className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        >
          {busy ? "Adding…" : "Add to store"}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </li>
  );
}
