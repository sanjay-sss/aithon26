// Server-side record reads (spec v4). Used by /api/summary, /api/share and /api/chat.
// Summary and chat use CONFIRMED records only; ai_read records are listed as "not yet checked".
import { normalizeExtracted } from "./normalize";
import { supabase } from "./supabase";
import type { FamilyEventItem, MedicalRecord, RecordStatus } from "./types";

async function recordsWithStatus(status: RecordStatus): Promise<MedicalRecord[]> {
  if (!supabase) throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)");
  const { data, error } = await supabase
    .from("records")
    .select("*")
    .eq("status", status)
    .order("record_date", { ascending: true, nullsFirst: true });
  if (error) throw new Error(`Could not read records: ${error.message}`);
  // Clean on read too, so a hand-edited or half-filled row can't break the rules.
  return (data as MedicalRecord[]).map((r) => ({ ...r, extracted: normalizeExtracted(r.extracted) }));
}

/** Confirmed records, oldest first. The only source for the summary, the share and the chatbot. */
export function getConfirmedRecords(): Promise<MedicalRecord[]> {
  return recordsWithStatus("confirmed");
}

/** ai_read records (AI has read them, caregiver hasn't confirmed yet): for "not yet checked". */
export function getUncheckedRecords(): Promise<MedicalRecord[]> {
  return recordsWithStatus("ai_read");
}

/**
 * C26: events the family reported, newest first (at most 20). Added to the summary and the share AFTER buildSummary:
 * they are the caregiver's words, so they never feed the summary rules, the gap checks or the chatbot.
 * Returns [] if the events table isn't there yet (supabase/events.sql not run), so the summary still works.
 */
export async function getFamilyEvents(): Promise<FamilyEventItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("events")
    .select("event_date, text")
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.warn("[events] not available:", error.message);
    return [];
  }
  return data as FamilyEventItem[];
}
