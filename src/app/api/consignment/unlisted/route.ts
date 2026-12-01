import { guardDept } from "@/lib/auth";
import { UnlistedError, addUnlisted } from "@/lib/consignment/unlisted";

/** Add a stored CSG that no store lists to a store, new or existing. */
export async function POST(req: Request) {
  const denied = await guardDept();
  if (denied) return denied;

  const body = (await req.json().catch(() => null)) as { csgNo?: unknown; store?: unknown; owner?: unknown } | null;
  const csgNo = String(body?.csgNo ?? "").trim();
  if (!csgNo) return Response.json({ error: "Choose a CSG." }, { status: 400 });
  try {
    const result = await addUnlisted({ csgNo, store: String(body?.store ?? ""), owner: String(body?.owner ?? "") });
    return Response.json({ ok: true, ...result });
  } catch (e) {
    return e instanceof UnlistedError
      ? Response.json({ error: e.message }, { status: 422 })
      : Response.json({ error: "Could not add it. Try again." }, { status: 500 });
  }
}
