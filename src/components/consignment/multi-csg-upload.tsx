"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Placed } from "@/lib/consignment/unlisted";
import { PlacedNote } from "./placed-note";

type Done = {
  read: number; added: number; updated: number; unchanged: number;
  replaced: { csgNo: string; was: string }[];
  noOutlet: string[];
  placed: Placed[];
  outlets: { name: string; csgs: number }[];
  warnings: string[];
};
type Row =
  | { name: string; state: "waiting" | "sending" }
  | ({ name: string; state: "ok" } & Done)
  | { name: string; state: "error"; error: string };

const n = (x: number, one: string, many = `${one}s`) => `${x.toLocaleString("en-MY")} ${x === 1 ? one : many}`;

// Takes files with one CSG each, or the ERP's CSG "page" export with many. Every
// document is filed under its CSG number, so it shows up in Details on the
// outlet the workbook lists that CSG under. A single CSG the workbook does not
// list is added to the store named on it.
export function MultiCsgUpload({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);

  async function sendAll(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setRows(files.map(f => ({ name: f.name, state: "waiting" })));
    const set = (i: number, r: Row) => setRows(prev => prev.map((p, j) => (j === i ? r : p)));
    // One request per file, in turn, so each file reports on its own.
    for (let i = 0; i < files.length; i++) {
      set(i, { name: files[i].name, state: "sending" });
      try {
        const body = new FormData();
        body.set("file", files[i]);
        const res = await fetch("/api/consignment/docs/multi", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        set(i, res.ok
          ? { name: files[i].name, state: "ok", read: json.read ?? 0, added: json.added ?? 0, updated: json.updated ?? 0, unchanged: json.unchanged ?? 0, replaced: json.replaced ?? [], noOutlet: json.noOutlet ?? [], placed: json.placed ?? [], outlets: json.outlets ?? [], warnings: json.warnings ?? [] }
          : { name: files[i].name, state: "error", error: json.error ?? "Upload failed." });
      } catch {
        set(i, { name: files[i].name, state: "error", error: "Upload failed. Check your connection and try again." });
      }
    }
    setBusy(false);
    router.refresh();
  }

  const ok = rows.filter((r): r is Extract<Row, { state: "ok" }> => r.state === "ok");
  const failed = rows.filter(r => r.state === "error").length;
  const sum = (k: "read" | "added" | "updated" | "unchanged") => ok.reduce((s, r) => s + r[k], 0);
  const noOutlet = ok.flatMap(r => r.noOutlet);
  const outlets = new Map<string, number>();
  for (const r of ok) for (const o of r.outlets) outlets.set(o.name, (outlets.get(o.name) ?? 0) + o.csgs);
  // A CSG that two files of this batch both held: the later file's copy is the one kept.
  const names = new Set(rows.map(r => r.name));
  const twice = ok.flatMap(r => r.replaced.filter(x => names.has(x.was) && x.was !== r.name).map(x => ({ ...x, now: r.name })));

  return (
    <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="multi-csg-h">
      <div className={onClose ? "flex flex-col gap-3" : "flex flex-wrap items-start justify-between gap-x-6 gap-y-2"}>
        <div>
          <div className="flex items-center justify-between gap-4">
            <h2 id="multi-csg-h" className="font-display text-lg font-semibold text-ink">Upload CSG files</h2>
            {onClose && (
              <button
                type="button" onClick={onClose}
                className="rounded px-2 py-1 text-sm font-semibold text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                Close
              </button>
            )}
          </div>
          <p className="mt-0.5 max-w-[62ch] text-sm text-ink-2">
            A file can hold one CSG or many (the ERP&apos;s CSG page export). Each CSG is filed to its outlet by its number
            and shows under Details there. A file with one CSG that the workbook does not list yet is added to the store
            named on it. A CSG is kept once, however often it is uploaded.
          </p>
        </div>
        <label
          onDragOver={e => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); if (!busy) sendAll([...e.dataTransfer.files]); }}
          className={`flex min-w-[15rem] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed px-5 py-3 text-sm transition-colors focus-within:border-brand hover:border-brand ${over ? "border-brand bg-quiet" : "border-line-strong"} ${busy ? "opacity-60" : ""}`}
        >
          <span className="font-semibold text-ink">{busy ? "Filing the CSGs…" : "Drop the .xlsx file or click to choose"}</span>
          <span className="text-xs text-ink-2">Any number of CSGs per file · 4 MB max · more than one file is fine</span>
          <input
            type="file" accept=".xlsx" multiple className="sr-only" disabled={busy}
            onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ""; sendAll(f); }}
          />
        </label>
      </div>

      <div role="status" aria-live="polite">
        {rows.length > 0 && (
          <div className="mt-4 text-sm text-ink-2">
            {!busy && (
              <div className="rounded-lg bg-quiet px-4 py-3">
                <p className={`font-semibold ${failed ? "text-danger" : "text-ok"}`}>
                  {n(sum("read"), "CSG")} read from {n(ok.length, "file")}{failed ? `, ${failed} could not be read` : ""}.
                </p>
                <p className="mt-1 text-ink">
                  {n(sum("added"), "new CSG")} filed to {n(outlets.size, "outlet")}
                  {sum("updated") > 0 && <>, {n(sum("updated"), "CSG")} updated</>}
                  {sum("unchanged") > 0 && <>, {n(sum("unchanged"), "CSG")} already stored and unchanged</>}.
                </p>
                <PlacedNote items={ok.flatMap(r => r.placed)} />
                {noOutlet.length > 0 && (
                  <p className="mt-1 text-warn">
                    {n(noOutlet.length, "CSG")} not in the workbook, so no outlet shows {noOutlet.length === 1 ? "it" : "them"} yet: {noOutlet.slice(0, 12).join(", ")}{noOutlet.length > 12 ? ` and ${noOutlet.length - 12} more` : ""}.{" "}
                    <a href="/consignment/outlets" className="font-semibold underline">Add {noOutlet.length === 1 ? "it" : "them"} to a store on the Outlets page</a>.
                  </p>
                )}
                {twice.length > 0 && (
                  <p className="mt-1 text-warn">
                    In more than one file, kept once (the later file&apos;s copy): {twice.slice(0, 8).map(t => `${t.csgNo} (${t.was} and ${t.now})`).join(", ")}{twice.length > 8 ? ` and ${twice.length - 8} more` : ""}.
                  </p>
                )}
              </div>
            )}
            <ul className="mt-3 flex flex-col gap-1.5">
              {rows.map((r, i) => (
                <li key={i}>
                  <span className="font-semibold text-ink">{r.name}</span>{" "}
                  {r.state === "waiting" && <span className="text-muted">Waiting</span>}
                  {r.state === "sending" && <span>Reading…</span>}
                  {r.state === "error" && <span className="text-danger">{r.error}</span>}
                  {r.state === "ok" && (
                    <>
                      <span className="text-ok">
                        {n(r.read, "CSG")}: {r.added} new{r.updated ? `, ${r.updated} updated` : ""}{r.unchanged ? `, ${r.unchanged} unchanged` : ""}
                      </span>
                      {r.warnings.length > 0 && (
                        <ul className="mt-0.5 list-disc pl-5 text-warn">{r.warnings.map((w, j) => <li key={j}>{w}</li>)}</ul>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
            {!busy && outlets.size > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer font-semibold text-ink">Outlets filled ({outlets.size})</summary>
                <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
                  {[...outlets].sort(([a], [b]) => a.localeCompare(b)).map(([name, c]) => (
                    <li key={name} className="flex justify-between gap-3 border-b border-line py-1">
                      <span className="truncate text-ink">{name}</span>
                      <span className="tabular-nums">{c}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
