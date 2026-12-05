"use client";

// Voice input for a text box. Tap to record, speak as long as you like, tap again to stop (or it stops itself at
// 60 s). Words appear in the box WHILE you speak (live preview every ~2 s with the fast Whisper model); on stop the
// whole recording is transcribed once more with the accurate model and replaces the preview. The caregiver can
// check and edit the text before sending. Nothing is saved and the audio is not stored.
// Records with MediaRecorder, so it works the same in Chrome, Edge, Safari (iPhone) and Firefox, and does not stop
// on a pause the way the browser's built-in speech recognition did. Needs https (or localhost) for the microphone.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { transcribeAudio } from "@/lib/api-client";
import { useLang } from "./lang";

const MAX_SECONDS = 60;
/** Shorter than this is a mis-tap, not speech. */
const MIN_MS = 600;
/** Live preview: first one after 1.5 s of audio, then at most one every 2 s (and only one request at a time). */
const PREVIEW_FIRST_MS = 1500;
const PREVIEW_EVERY_MS = 2000;
/** After a failed preview (e.g. rate limit), pause previews; the final transcription on stop still runs. */
const PREVIEW_BACKOFF_MS = 8000;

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

export type Phase = "idle" | "starting" | "recording" | "transcribing";

export default function MicButton({
  value,
  onChange,
  maxLength,
  className = "",
  onPhaseChange,
}: {
  value: string;
  onChange: (text: string) => void;
  maxLength?: number;
  className?: string;
  /** Lets the parent show its own "listening" look (e.g. the composer's waveform). */
  onPhaseChange?: (phase: Phase) => void;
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
  const mime = useRef("audio/webm");
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Live preview state. session changes on every start/stop, so a late preview reply is ignored.
  const session = useRef(0);
  const live = useRef(false);
  const base = useRef(""); // what was in the box before this recording; the transcript is added after it
  const preview = useRef(""); // latest live preview text
  const previewState = useRef({ inFlight: false, lastAt: 0, sentChunks: 0, pausedUntil: 0 });
  const latest = useRef({ value, onChange, lang, maxLength });
  useEffect(() => {
    latest.current = { value, onChange, lang, maxLength };
  });
  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  function write(text: string) {
    const { onChange: set, maxLength: max } = latest.current;
    const next = base.current ? `${base.current} ${text}` : text;
    set(max ? next.slice(0, max) : next);
  }

  function releaseMic() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }

  // Leaving the screen while recording: stop and free the microphone, don't transcribe.
  useEffect(
    () => () => {
      session.current++;
      live.current = false;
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

  /** Send the audio so far for a quick transcription and show it in the box. Called from the timer. */
  function maybePreview() {
    const p = previewState.current;
    const now = Date.now();
    if (!live.current || p.inFlight || now < p.pausedUntil) return;
    if (now - startedAt.current < PREVIEW_FIRST_MS || now - p.lastAt < PREVIEW_EVERY_MS) return;
    const n = chunks.current.length;
    if (n === 0 || n === p.sentChunks) return; // nothing new since the last preview
    const mine = session.current;
    // All chunks from the start: the first one carries the file header, so the prefix is a valid file.
    const audio = new Blob(chunks.current.slice(0, n), { type: mime.current });
    p.inFlight = true;
    p.lastAt = now;
    p.sentChunks = n;
    transcribeAudio(audio, latest.current.lang, true)
      .then((text) => {
        if (mine !== session.current || !live.current || !text.trim()) return;
        preview.current = text.trim();
        write(preview.current);
      })
      .catch(() => {
        p.pausedUntil = Date.now() + PREVIEW_BACKOFF_MS;
      })
      .finally(() => {
        p.inFlight = false;
      });
  }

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
    session.current++;
    chunks.current = [];
    mime.current = rec.mimeType || mimeType || "audio/webm";
    base.current = latest.current.value.trim();
    preview.current = "";
    previewState.current = { inFlight: false, lastAt: 0, sentChunks: 0, pausedUntil: 0 };
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.current.push(e.data);
    };
    rec.onstop = () => void finish();
    recorder.current = rec;
    rec.start(500); // a chunk every half second: feeds the live preview, and nothing is lost if the browser hiccups

    startedAt.current = Date.now();
    live.current = true;
    setSeconds(0);
    setPhase("recording");
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
      else maybePreview();
    }, 250);
  }

  function stop() {
    live.current = false;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop(); // fires onstop -> finish
    else releaseMic();
  }

  async function finish() {
    releaseMic();
    recorder.current = null;
    const mine = ++session.current; // previews still in flight are ignored from here on
    const duration = Date.now() - startedAt.current;
    const audio = new Blob(chunks.current, { type: mime.current });
    chunks.current = [];
    if (duration < MIN_MS || audio.size < 1000) {
      setPhase("idle");
      setError(v.tooShort);
      return;
    }
    setPhase("transcribing");
    try {
      const heard = (await transcribeAudio(audio, latest.current.lang)).trim();
      if (mine !== session.current) return;
      // The final pass re-reads the whole recording, but if it comes back much shorter than the live text it dropped
      // words (seen in the logs): keep the live text then, so words never vanish from the box.
      const best = heard.length >= preview.current.length * 0.7 ? heard : preview.current;
      if (best) write(best);
      else setError(v.noSpeech);
    } catch (err) {
      console.error("[voice]", err);
      if (!preview.current) setError(v.failed); // the live preview text stays in the box
    } finally {
      if (mine === session.current) setPhase("idle");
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
        className={`relative flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-sm font-semibold tabular-nums transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait ${
          recording ? "bg-primary px-4 text-white" : "bg-primary-soft text-primary hover:bg-primary hover:text-white disabled:opacity-70"
        }`}
      >
        {recording && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-primary/30 motion-reduce:hidden" />}
        {recording ? (
          <>
            <span className="relative size-3 rounded-[3px] bg-white" aria-hidden />
            <span className="relative">{fmt(seconds)}</span>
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
      {error && phase === "idle" && (
        <button
          type="button"
          role="alert"
          onClick={() => setError(null)}
          className="absolute bottom-full right-0 z-10 mb-2 w-60 rounded-xl bg-notice px-3 py-2 text-left text-xs text-notice-ink shadow-lg"
        >
          {error}
        </button>
      )}
    </span>
  );
}
