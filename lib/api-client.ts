// Data functions for the screens (Sarvesh's 13:25 task list). Screens call these; no fetch code in screens.
// Each function throws an Error on failure, so a screen can catch and show t.common.tryAgain.
// Everything here is browser-safe: the AI runs only inside our own /api routes, and Supabase uses the public anon key.
import type { MedicineInfo } from "./medicine";
import { normalizeExtracted } from "./normalize";
import { supabase } from "./supabase";
import type {
  ChatResponse,
  ExtractRequest,
  ExtractResponse,
  FamilyEvent,
  Lang,
  MedicalRecord,
  RecordStatus,
  ShareResponse,
  SharedSnapshot,
  Summary,
  VisitType,
} from "./types";

/** What the review screen saves: the AI's reading after the caregiver has checked and edited it. */
export type RecordDraft = Omit<ExtractResponse, "provider"> & {
  provider: string;
  caregiver_note?: string | null; // C18: shown as "Added by Lakshmi"; never a cited fact
  photo?: Blob | null; // the resized photo from extractRecord, stored privately (doctors never see photos)
};

/** extractRecord's result: the AI's reading plus the resized photo, ready to pass on to saveRecord. */
export type ExtractResult = ExtractResponse & { photo: Blob };

function db() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error(`${path} returned ${res.status}`);
  }
  if (!res.ok || (data && typeof data === "object" && "error" in data)) {
    const msg = (data as { error?: unknown })?.error;
    throw new Error(typeof msg === "string" ? msg : `${path} returned ${res.status}`);
  }
  return data as T;
}

// ---------- Records ----------

/** All records, newest first, including status ("confirmed" or "ai_read" = not yet checked). */
export async function getRecords(): Promise<MedicalRecord[]> {
  const { data, error } = await db()
    .from("records")
    .select("*")
    .order("record_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load records: ${error.message}`);
  return (data as MedicalRecord[]).map((r) => ({ ...r, extracted: normalizeExtracted(r.extracted) }));
}

/** C26: events the family reported, newest first. Throws if the events table is missing (run supabase/events.sql). */
export async function getEvents(): Promise<FamilyEvent[]> {
  const { data, error } = await db()
    .from("events")
    .select("*")
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load events: ${error.message}`);
  return data as FamilyEvent[];
}

/** C26: save one event. date = YYYY-MM-DD; text is the caregiver's own words (max 500 characters). */
export async function addEvent(date: string, text: string): Promise<void> {
  const clean = text.trim().slice(0, 500);
  if (!clean) throw new Error("Event text is empty");
  const { error } = await db().from("events").insert({ event_date: date, text: clean });
  if (error) throw new Error(`Could not save the event: ${error.message}`);
}

/** Longest side of the photo sent to the AI and stored. */
const MAX_SIDE = 1600;

/** Resize any phone photo to a JPEG of at most 1600 px on the longest side. */
async function resizeToJpeg(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the photo");
  ctx.fillStyle = "#fff"; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not prepare the photo"))), "image/jpeg", 0.85),
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Could not read the photo"));
    reader.readAsDataURL(blob);
  });
}

/**
 * AI reads one photo of a medical document. Nothing is saved: the caregiver checks it on the review screen first.
 * caregiverNote (C18) is only a hint for provider/type/date; the document always wins.
 * Takes 5–10 s, sometimes 20+ s.
 */
export async function extractRecord(file: Blob, caregiverNote?: string): Promise<ExtractResult> {
  const photo = await resizeToJpeg(file);
  const body: ExtractRequest = { imageBase64: await blobToBase64(photo), mimeType: "image/jpeg" };
  const note = caregiverNote?.trim();
  if (note) body.caregiver_note = note;
  const result = await post<ExtractResponse>("/api/extract", body);
  return { ...result, photo };
}

/** Save the checked record. "confirmed" = used by the summary, share and chat; "ai_read" = saved for later. */
export async function saveRecord(draft: RecordDraft, status: RecordStatus): Promise<MedicalRecord> {
  const client = db();

  // The photo is optional: if the upload fails, the record is still saved without it.
  let photo_path: string | null = null;
  if (draft.photo) {
    const path = `${crypto.randomUUID()}.jpg`;
    const { error } = await client.storage.from("records").upload(path, draft.photo, { contentType: "image/jpeg" });
    if (error) console.warn("[saveRecord] photo not stored:", error.message);
    else photo_path = path;
  }

  const row = {
    provider: draft.provider.trim() || "Provider not stated",
    type: draft.type,
    record_date: draft.record_date || null,
    language: draft.language,
    extracted: normalizeExtracted(draft.extracted),
    status,
    photo_path,
    caregiver_note: draft.caregiver_note?.trim() || null,
  };

  let { data, error } = await client.from("records").insert(row).select().single();
  // Until the C18 column exists (alter table public.records add column caregiver_note text), save without the note.
  if (error && /caregiver_note/.test(error.message)) {
    const { caregiver_note: _skipped, ...withoutNote } = row; // eslint-disable-line @typescript-eslint/no-unused-vars
    ({ data, error } = await client.from("records").insert(withoutNote).select().single());
  }
  if (error) throw new Error(`Could not save the record: ${error.message}`);
  const saved = data as MedicalRecord;
  return { ...saved, extracted: normalizeExtracted(saved.extracted) };
}

// ---------- Visit, share, chat ----------

/** Summary of confirmed records for one visit type (rules computed in code). */
export function getSummary(visitType: VisitType, language: Lang): Promise<Summary> {
  return post<Summary>("/api/summary", { visit_type: visitType, language });
}

/** Create a 24-hour doctor link. Call only after the caregiver taps Share on the consent screen (C1). */
export function createShare(visitType: VisitType): Promise<ShareResponse> {
  return post<ShareResponse>("/api/share", { visit_type: visitType });
}

/** Ask about the confirmed records. Advice questions get the fixed no-advice reply (record_ids = []). */
export function askChat(question: string, language: Lang): Promise<ChatResponse> {
  return post<ChatResponse>("/api/chat", { question, language });
}

/**
 * "About this medicine" (✨ button next to a medicine). Pass the medicine's `generic` (e.g. "Atorvastatin").
 * No AI, < 1 s: general description (fixed list), decoded instructions ("0-0-1" -> "1 at night"), record history.
 */
export function getMedicineInfo(generic: string, language: Lang): Promise<MedicineInfo> {
  return post<MedicineInfo>("/api/medicine", { generic, language });
}

/**
 * Voice input: turn a recording (from MediaRecorder) into text. Returns "" when nothing was said. Takes 1-4 s.
 * fast = live preview while still recording (quicker model, no backup); the final call on stop leaves it false.
 */
export async function transcribeAudio(audio: Blob, language: Lang, fast = false): Promise<string> {
  const form = new FormData();
  form.append("audio", audio, "voice");
  form.append("language", language);
  if (fast) form.append("fast", "1");
  const res = await fetch("/api/transcribe", { method: "POST", body: form });
  const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
  if (!res.ok || !data || data.error) throw new Error(data?.error ?? `/api/transcribe returned ${res.status}`);
  return data.text ?? "";
}

/** The doctor's snapshot for a share code, or null when the code is unknown or expired. Works on the server too. */
export async function getShare(code: string): Promise<SharedSnapshot> {
  const { data, error } = await db().rpc("get_share", { p_code: code });
  if (error) throw new Error(`Could not load the summary: ${error.message}`);
  return (data ?? null) as SharedSnapshot;
}
