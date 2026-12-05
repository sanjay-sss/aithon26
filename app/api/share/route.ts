// POST /api/share  { visit_type } -> { code, url, expires_at }   (spec v4, "Share")
// Saves a self-contained ENGLISH summary snapshot that expires in 24h. The doctor view reads it via get_share.
import { randomInt } from "node:crypto";
import { connection } from "next/server";
import { getConfirmedRecords, getFamilyEvents, getUncheckedRecords } from "@/lib/records";
import { buildSummary } from "@/lib/summary";
import { supabase } from "@/lib/supabase";
import type { ShareRequest, ShareResponse, VisitType } from "@/lib/types";

const VISIT_TYPES: VisitType[] = ["new_specialist", "emergency", "follow_up"];
const CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const TTL_MS = 24 * 60 * 60 * 1000;

function newCode(length = 8): string {
  let code = "";
  for (let i = 0; i < length; i++) code += CODE_CHARS[randomInt(CODE_CHARS.length)];
  return code;
}

export async function POST(request: Request) {
  await connection();

  let body: Partial<ShareRequest>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const visitType = body.visit_type;
  if (!visitType || !VISIT_TYPES.includes(visitType)) {
    return Response.json({ error: "visit_type must be new_specialist, emergency or follow_up" }, { status: 400 });
  }
  if (!supabase) {
    return Response.json({ error: "Supabase is not configured" }, { status: 500 });
  }

  try {
    const records = [...(await getConfirmedRecords()), ...(await getUncheckedRecords())];
    // Family events go in the snapshot, labelled for the doctor as reported by the family (C26).
    const summary = { ...buildSummary(records, visitType, "en"), family_events: await getFamilyEvents() };
    const code = newCode();
    const expires_at = new Date(Date.now() + TTL_MS).toISOString();

    // No .select(): share_links has no select policy (nobody can list shares).
    const { error } = await supabase.from("share_links").insert({ code, visit_type: visitType, summary, expires_at });
    if (error) throw new Error(`Could not save the share: ${error.message}`);

    const url = `${new URL(request.url).origin}/d/${code}`;
    return Response.json({ code, url, expires_at } satisfies ShareResponse);
  } catch (err) {
    console.error("[api/share]", err);
    return Response.json({ error: err instanceof Error ? err.message : "Could not create the share" }, { status: 500 });
  }
}
