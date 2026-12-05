"use client";

// Voice input with the browser's own speech recognition (Web Speech API): free, no key, no backend.
// Tamil (ta-IN) or English (en-IN), following the app's language switch. Fills a text box; nothing is sent until
// the caregiver taps Ask / continues. Hidden in browsers without support (e.g. Firefox).
// Note: Chrome sends the audio to Google's speech service to turn it into text (fine for our synthetic demo).
import { useRef, useState, useSyncExternalStore } from "react";
import { useLang } from "./lang";

// Minimal types: the Web Speech API is not in every TypeScript DOM lib.
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

export default function MicButton({
  value,
  onChange,
  className = "",
}: {
  value: string;
  onChange: (text: string) => void;
  className?: string;
}) {
  const { t, lang } = useLang();
  const supported = useSyncExternalStore(noop, () => !!getCtor(), () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  if (!supported) return null;

  function start() {
    const Ctor = getCtor();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = lang === "ta" ? "ta-IN" : "en-IN";
    r.interimResults = true; // words appear while speaking
    r.continuous = false; // stops after a pause
    r.maxAlternatives = 1;
    const base = value.trim();
    r.onresult = (e) => {
      let heard = "";
      for (let i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript;
      onChange(base ? `${base} ${heard.trim()}` : heard.trim());
    };
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? t.voice.denied : t.voice.failed);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      setError(t.voice.failed);
    }
  }

  function stop() {
    rec.current?.stop();
    setListening(false);
  }

  return (
    <span className={`relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        aria-label={listening ? t.voice.stop : t.voice.start}
        title={listening ? t.voice.stop : t.voice.start}
        className={`grid min-h-12 min-w-12 place-items-center rounded-xl border focus-visible:outline-2 focus-visible:outline-primary ${
          listening ? "animate-pulse border-primary bg-primary text-white motion-reduce:animate-none" : "border-line bg-surface text-muted hover:text-ink"
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {listening ? t.voice.listening : ""}
      </span>
      {error && (
        <span role="alert" className="absolute bottom-full right-0 mb-2 w-56 rounded-lg bg-notice px-3 py-2 text-xs text-notice-ink shadow-sm">
          {error}
        </span>
      )}
    </span>
  );
}
