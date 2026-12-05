// POST /api/summary  { visit_type, language } -> Summary   (spec v4, "Visit summary")
// Rules are code (lib/summary.ts), not AI. buildSummary uses confirmed records and lists ai_read ones as "not yet checked".
import { connection } from "next/server";
import { getConfirmedRecords, getFamilyEvents, getUncheckedRecords } from "@/lib/records";
import { buildSummary } from "@/lib/summary";
import type { Lang, Summary, SummaryRequest, VisitType } from "@/lib/types";

const VISIT_TYPES: VisitType[] = ["new_specialist", "emergency", "follow_up"];

export async function POST(request: Request) {
  await connection();

  let body: Partial<SummaryRequest>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const visitType = body.visit_type;
  if (!visitType || !VISIT_TYPES.includes(visitType)) {
    return Response.json({ error: "visit_type must be new_specialist, emergency or follow_up" }, { status: 400 });
  }
  if (body.language !== undefined && body.language !== "en" && body.language !== "ta") {
    return Response.json({ error: "language must be en or ta" }, { status: 400 });
  }
  const language: Lang = body.language ?? "en";

  try {
    const records = [...(await getConfirmedRecords()), ...(await getUncheckedRecords())];
    // Family events are attached after the rules run: shown apart, never part of them (C26).
    const summary: Summary = { ...buildSummary(records, visitType, language), family_events: await getFamilyEvents() };
    return Response.json(summary);
  } catch (err) {
    console.error("[api/summary]", err);
    return Response.json({ error: err instanceof Error ? err.message : "Could not build the summary" }, { status: 500 });
  }
}
