// POST /api/medicine  { generic, language } -> MedicineInfo   ("About this medicine", the ✨ button per medicine)
// All code, no AI: a fixed general description, the decoded instructions and his record history (lib/medicine.ts).
import { connection } from "next/server";
import { buildMedicineInfo } from "@/lib/medicine";
import { getConfirmedRecords } from "@/lib/records";

export async function POST(request: Request) {
  await connection();

  let body: { generic?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const generic = typeof body.generic === "string" ? body.generic.trim().slice(0, 100) : "";
  if (!generic) return Response.json({ error: "generic is required, e.g. \"Atorvastatin\"" }, { status: 400 });
  const language = body.language === "ta" ? "ta" : "en";

  try {
    return Response.json(buildMedicineInfo(await getConfirmedRecords(), generic, language));
  } catch (err) {
    console.error("[api/medicine]", err);
    return Response.json({ error: err instanceof Error ? err.message : "Could not load this medicine" }, { status: 500 });
  }
}
