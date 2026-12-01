// CSG files that are stored but that no outlet lists: the workbook has neither
// the number nor, sometimes, the store. Adding one puts its stock on a store (a
// new one if need be) so it shows in search and in the totals. Pages and routes
// call guardDept() / the (dash) layout first.
import { prisma } from "@/lib/db";
import { docKey, outletKey } from "./analyze";
import { addOutletLines, loadCsgOutlets, loadSnapshot } from "./store";

export type UnlistedCsg = { csgNo: string; store: string; boxes: number; csgDate: string | null };

/** A message that can be shown to the user. */
export class UnlistedError extends Error {}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const isCsg = (no: string) => !/^CS[RA]/i.test(no);

/** Newest upload first. Never throws: without the tables there is nothing to list. */
export async function loadUnlisted(): Promise<UnlistedCsg[]> {
  try {
    const listed = await loadCsgOutlets();
    // An empty map means the workbook could not be read, not that nothing is listed.
    if (!listed.size) return [];
    const docs = await prisma.consignmentDoc.findMany({
      orderBy: { uploadedAt: "desc" }, select: { csgNo: true, toCounter: true, lineTotal: true, docDate: true },
    });
    return docs
      .filter(d => isCsg(d.csgNo) && !listed.has(docKey(d.csgNo)))
      .map(d => ({ csgNo: d.csgNo, store: clean(d.toCounter), boxes: d.lineTotal, csgDate: d.docDate?.toISOString().slice(0, 10) ?? null }));
  } catch {
    return [];
  }
}

/** The stored CSG with this number, with the lines on it. */
async function findDoc(key: string) {
  const hit = (await prisma.consignmentDoc.findMany({ select: { id: true, csgNo: true } }))
    .find(d => isCsg(d.csgNo) && docKey(d.csgNo) === key);
  return hit
    ? prisma.consignmentDoc.findUnique({ where: { id: hit.id }, include: { lines: { select: { description: true, qty: true } } } })
    : null;
}

/** A CSG that an upload put on a store by itself. */
export type Placed = { csgNo: string; outlet: string; outletKey: string; owner: string; isNew: boolean; units: number };

const squash = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * A file that holds one CSG is a deliberate upload of that CSG, so it goes onto
 * the store named on it without being asked. Returns null, leaving it for the
 * Outlets page, whenever the document does not settle the question: no store on
 * it, a name that only partly matches a store (the ERP cuts names short), or a
 * new store whose salesman the workbook does not know. Never throws: the file is
 * already saved by then.
 */
export async function placeUploaded(csgNo: string): Promise<Placed | null> {
  try {
    const doc = await findDoc(docKey(csgNo));
    const snap = await loadSnapshot();
    if (!doc || !snap) return null;
    const want = squash(doc.toCounter);
    if (!want) return null;

    const stores = [...snap.outlets, ...snap.lines];
    const known = stores.find(s => squash(s.outlet) === want);
    if (!known && stores.some(s => { const have = squash(s.outlet); return have && (have.startsWith(want) || want.startsWith(have)); })) return null;
    const owner = stores.find(s => s.owner && squash(s.owner) === squash(doc.salesperson))?.owner ?? "";

    const added = await addUnlisted({ csgNo: doc.csgNo, store: known?.outlet ?? doc.toCounter, owner });
    return {
      csgNo: added.csgNo, outlet: added.outlet, outletKey: added.outletKey, isNew: added.isNew, units: added.units,
      owner: known?.owner ?? owner,
    };
  } catch {
    return null;
  }
}

/**
 * Put a stored CSG on a store. A store already listed keeps its own name,
 * salesman and place; a new one needs a salesman the workbook knows.
 */
export async function addUnlisted(input: { csgNo: string; store: string; owner: string }) {
  const key = docKey(input.csgNo);
  const name = clean(input.store);
  if (!name || name.length > 80) throw new UnlistedError("Enter the store name (80 letters at most).");

  const doc = await findDoc(key);
  if (!doc) throw new UnlistedError("That CSG file is no longer stored. Upload it again.");
  const at = (await loadCsgOutlets()).get(key);
  if (at) throw new UnlistedError(`${doc.csgNo} is already listed at ${at.join(", ")}.`);

  const snap = await loadSnapshot();
  if (!snap) throw new UnlistedError("Upload the workbook first.");
  const want = outletKey(name);
  const known = snap.outlets.find(o => outletKey(o.outlet) === want) ?? snap.lines.find(l => outletKey(l.outlet) === want);
  if (!known) {
    const owners = new Set([...snap.lines, ...snap.outlets].map(o => o.owner));
    if (!owners.has(input.owner)) throw new UnlistedError("Choose the salesman for this new store.");
  }
  const store = known
    ? { outlet: known.outlet, owner: known.owner, state: known.state, town: known.town }
    : { outlet: name, owner: input.owner, state: "", town: "" };

  const added = await addOutletLines(store, [{ csgNo: doc.csgNo, docDate: doc.docDate?.toISOString().slice(0, 10) ?? null, lines: doc.lines }]);
  if (!added.lines) throw new UnlistedError(`${doc.csgNo} has no boxes on it, so there is nothing to add.`);
  return { csgNo: doc.csgNo, outlet: store.outlet, outletKey: outletKey(store.outlet), isNew: !known, ...added };
}
