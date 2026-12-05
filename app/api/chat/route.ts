// POST /api/chat  { question, language } -> { answer, record_ids }   (spec v4, "Ask your records")
// Answers only from CONFIRMED records. Medical-advice questions get the fixed NO_ADVICE_REPLY.
import { connection } from "next/server";
import { askAIJson } from "@/lib/ai";
import { CHAT_SYSTEM, chatPrompt, NO_ADVICE_REPLY, NOT_IN_RECORDS_REPLY, SYMPTOM_REPLY } from "@/lib/prompts";
import { getConfirmedRecords } from "@/lib/records";
import { buildSummary } from "@/lib/summary";
import type { ChatRequest, ChatResponse, Lang } from "@/lib/types";

export const maxDuration = 60;

const FIXED_REPLIES = [...Object.values(NO_ADVICE_REPLY), ...Object.values(NOT_IN_RECORDS_REPLY), ...Object.values(SYMPTOM_REPLY)];

export async function POST(request: Request) {
  await connection();

  let body: Partial<ChatRequest>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const language: Lang = body.language === "ta" ? "ta" : "en";
  if (!question) return Response.json({ error: "question is required" }, { status: 400 });
  if (question.length > 1000) return Response.json({ error: "question is too long" }, { status: 413 });

  try {
    const records = await getConfirmedRecords();
    if (records.length === 0) {
      return Response.json({ answer: NOT_IN_RECORDS_REPLY[language], record_ids: [] } satisfies ChatResponse);
    }

    const recordsJson = JSON.stringify(
      records.map((r) => ({ id: r.id, provider: r.provider, type: r.type, record_date: r.record_date, extracted: r.extracted })),
    );
    // Current medicines come from the summary rules (code), so chat and summary always list the same ones.
    const currentMedicinesJson = JSON.stringify(
      buildSummary(records, "new_specialist").medicines.map((m) => ({
        generic: m.generic, name_as_written: m.name, dose: m.dose, frequency: m.frequency,
        provider: m.provider, record_date: m.record_date, record_id: m.record_id,
      })),
    );
    const out = await askAIJson<Partial<ChatResponse>>(chatPrompt(question, language, recordsJson, currentMedicinesJson), CHAT_SYSTEM);

    let answer = typeof out.answer === "string" && out.answer.trim() ? out.answer.trim() : NOT_IN_RECORDS_REPLY[language];
    const isFixed = FIXED_REPLIES.some((f) => answer.includes(f));
    // Fixed replies are always the exact wording, in the language the caregiver asked in.
    if (isFixed) {
      const has = (r: Record<Lang, string>) => Object.values(r).some((f) => answer.includes(f));
      answer = has(SYMPTOM_REPLY) ? SYMPTOM_REPLY[language] : has(NO_ADVICE_REPLY) ? NO_ADVICE_REPLY[language] : NOT_IN_RECORDS_REPLY[language];
    }
    const known = new Set(records.map((r) => r.id));
    const record_ids = isFixed
      ? []
      : Array.isArray(out.record_ids)
        ? [...new Set(out.record_ids.filter((id): id is string => typeof id === "string" && known.has(id)))]
        : [];

    return Response.json({ answer, record_ids } satisfies ChatResponse);
  } catch (err) {
    console.error("[api/chat]", err);
    return Response.json({ error: err instanceof Error ? err.message : "Chat failed" }, { status: 500 });
  }
}
