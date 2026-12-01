import { OUTLETS_PATH, fmtInt } from "@/lib/consignment/analyze";
import type { Placed } from "@/lib/consignment/unlisted";

/** Says which store a single-CSG upload was put on. */
export function PlacedNote({ items }: { items: Placed[] }) {
  return items.map(p => (
    <p key={p.csgNo} className="mt-1 text-ink">
      {p.csgNo} added to <span className="font-semibold">{p.outlet}</span>
      {p.isNew ? ` (new store, salesman ${p.owner})` : ""}: {fmtInt(p.units)} {p.units === 1 ? "box" : "boxes"}.{" "}
      <a href={`${OUTLETS_PATH}/${encodeURIComponent(p.outletKey)}`} className="font-semibold underline">Open the store</a>
    </p>
  ));
}
