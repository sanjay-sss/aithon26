"use client";

// Voice input for a text box. Tap to record, tap again to stop (or it stops itself at 60 s); a timer shows while
// recording. The audio goes to our own /api/transcribe (Groq Whisper, Gemini as backup) and the words are added to
// the box, so the caregiver can check and edit them before sending. Nothing is saved and the audio is not stored.
// Records with MediaRecorder, so it works the same in Chrome, Edge, Safari (iPhone) and Firefox, and does not stop
// on a pause the way the browser's built-in speech recognition did. Needs https (or localhost) for the microphone.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { transcribeAudio } from "@/lib/api-client";
import { useLang } from "./lang";

const MAX_SECONDS = 60;
/** Shorter than this is a mis-tap, not speech. */
const MIN_MS = 600;

function canRecord() {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

/** Opus in WebM (Chrome, Edge, Firefox) or AAC in MP4 (Safari); both are small and Whisper reads them. */
function pickMimeType(): string {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return options.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

const noop = () => () => {};
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Phase = "idle" | "starting" | "recording" | "transcribing";

export default function MicButton({
  value,
  onChange,
  maxLength,
  className = "",
}: {
  value: string;
  onChange: (text: string) => void;
  maxLength?: number;
  className?: string;
}) {
  const { t, lang } = useLang();
  const v = t.voice;
  const supported = useSyncExternalStore(noop, canRecord, () => false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latest = useRef({ value, onChange, lang, maxLength });
  useEffect(() => {
    latest.current = { value, onChange, lang, maxLength };
  });

  function releaseMic() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }

  // Leaving the screen while recording: stop and free the microphone, don't transcribe.
  useEffect(
    () => () => {
      if (recorder.current) recorder.current.ondataavailable = recorder.current.onstop = null;
      if (recorder.current?.state === "recording") recorder.current.stop();
      releaseMic();
    },
    [],
  );

  // Hide the error after a few seconds.
  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(id);
  }, [error]);

  if (!supported) return null;

  async function start() {
    setError(null);
    setPhase("starting");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      setPhase("idle");
      const name = (err as { name?: string })?.name;
      setError(name === "NotFoundError" || name === "OverconstrainedError" ? v.noMic : v.denied);
      return;
    }

    const mimeType = pickMimeType();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream.current, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48_000 });
    } catch {
      releaseMic();
      setPhase("idle");
      setError(v.failed);
      return;
    }
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.current.push(e.data);
    };
    rec.onstop = () => void finish(rec.mimeType || mimeType || "audio/webm");
    recorder.current = rec;
    rec.start(1000); // a chunk every second, so nothing is lost if the browser hiccups

    startedAt.current = Date.now();
    setSeconds(0);
    setPhase("recording");
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop(); // fires onstop -> finish
    else releaseMic();
  }

  async function finish(mimeType: string) {
    releaseMic();
    recorder.current = null;
    const duration = Date.now() - startedAt.current;
    const audio = new Blob(chunks.current, { type: mimeType });
    chunks.current = [];
    if (duration < MIN_MS || audio.size < 1000) {
      setPhase("idle");
      setError(v.tooShort);
      return;
    }
    setPhase("transcribing");
    try {
      const heard = (await transcribeAudio(audio, latest.current.lang)).trim();
      if (!heard) {
        setError(v.noSpeech);
        return;
      }
      const { value: now, onChange: set, maxLength: max } = latest.current;
      const base = now.trim();
      const next = base ? `${base} ${heard}` : heard;
      set(max ? next.slice(0, max) : next);
    } catch (err) {
      console.error("[voice]", err);
      setError(v.failed);
    } finally {
      setPhase("idle");
    }
  }

  const recording = phase === "recording";
  const busy = phase === "starting" || phase === "transcribing";
  const label = recording ? v.stop : phase === "transcribing" ? v.transcribing : v.start;

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        onClick={recording ? stop : start}
        disabled={busy}
        aria-pressed={recording}
        aria-label={label}
        title={label}
        className={`flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait ${
          recording
            ? "border-red-600 bg-red-600 text-white"
            : "border-line bg-surface text-muted hover:text-ink disabled:opacity-70"
        }`}
      >
        {recording ? (
          <>
            <span className="size-3 rounded-[3px] bg-white" aria-hidden />
            <span>{fmt(seconds)}</span>
          </>
        ) : busy ? (
          <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
        ) : (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        )}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {recording ? v.recording : phase === "transcribing" ? v.transcribing : ""}
      </span>
      {(recording || phase === "transcribing") && (
        <span className="pointer-events-none absolute bottom-full right-0 z-10 mb-2 whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-xs text-white shadow-sm">
          {recording ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" aria-hidden />
              {v.recording}
            </span>
          ) : (
            v.transcribing
          )}
        </span>
      )}
      {error && phase === "idle" && (
        <button
          type="button"
          role="alert"
          onClick={() => setError(null)}
          className="absolute bottom-full right-0 z-10 mb-2 w-60 rounded-lg bg-notice px-3 py-2 text-left text-xs text-notice-ink shadow-sm"
        >
          {error}
        </button>
      )}
    </span>
  );
}
