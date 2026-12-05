// POST /api/transcribe  multipart: audio (Blob), language ("en" | "ta"), fast? ("1" = live preview)  ->  { text, provider }
// Voice input for the text boxes (chat, record note, family events). Turns speech into text only: nothing is saved,
// and the caregiver sees and can edit the text before sending. The audio is not stored.
import { connection } from "next/server";
import { transcribe } from "@/lib/ai";

export const maxDuration = 60;

/** Vercel's request limit is 4.5 MB; 60 s of compressed speech is ~0.3–1 MB. */
const MAX_BYTES = 4_000_000;

export async function POST(request: Request) {
  await connection();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Body must be multipart form data" }, { status: 400 });
  }
  const audio = form.get("audio");
  const language = form.get("language") === "ta" ? "ta" : "en";
  const fast = form.get("fast") === "1";
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ error: "audio is missing or empty" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) return Response.json({ error: "Recording is too long" }, { status: 413 });
  const mimeType = audio.type || "audio/webm";
  if (!/^(audio|video)\//.test(mimeType)) return Response.json({ error: "audio must be an audio file" }, { status: 400 });

  try {
    const result = await transcribe(audio, mimeType, language, fast);
    console.log(`[api/transcribe] ${fast ? "preview " : ""}${result.provider} ${result.model}, ${audio.size} bytes, ${result.text.length} chars`);
    return Response.json({ text: result.text, provider: result.provider });
  } catch (err) {
    const status = /429/.test(String(err)) ? 429 : 500;
    if (fast) console.warn("[api/transcribe] preview skipped:", String(err).slice(0, 120));
    else console.error("[api/transcribe]", err);
    return Response.json({ error: err instanceof Error ? err.message : "Could not turn the recording into text" }, { status });
  }
}
