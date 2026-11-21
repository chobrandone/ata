import { resetDb } from "@/lib/data/store";

/** Test-only: resets the demo store. Returns 404 unless ATA_E2E=1. */
export async function POST() {
  if (process.env.ATA_E2E !== "1") return new Response("Not found", { status: 404 });
  resetDb();
  return Response.json({ ok: true });
}
