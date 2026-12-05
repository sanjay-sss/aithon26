"use client";

// A text box with a built-in mic: one soft rounded surface that lights up when focused,
// a live waveform while the caregiver is speaking, and a character counter. Used for the record note and family events.
import { useState } from "react";
import MicButton, { type Phase } from "./MicButton";
import { useLang } from "./lang";

export default function VoiceField({
  id,
  value,
  onChange,
  maxLength,
  placeholder,
  rows = 3,
  required,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
  placeholder?: string;
  rows?: number;
  required?: boolean;
}) {
  const { t } = useLang();
  const [phase, setPhase] = useState<Phase>("idle");
  const listening = phase === "recording";
  const writing = phase === "transcribing";

  return (
    <div
      className={`rounded-3xl border bg-surface transition-[box-shadow,border-color,background-color] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 ${
        listening ? "border-primary bg-primary-soft ring-4 ring-primary/15" : "border-line"
      }`}
    >
      <textarea
        id={id}
        required={required}
        rows={rows}
        maxLength={maxLength}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full resize-none rounded-t-3xl bg-transparent px-4 pb-1 pt-3.5 text-base leading-relaxed placeholder:text-muted/70 focus:outline-none"
      />
      <div className="flex min-h-14 items-center justify-between gap-3 px-3 pb-2.5 pl-4">
        {listening || writing ? (
          <span role="status" className="flex min-w-0 items-center gap-2 text-sm font-medium text-primary">
            {listening ? <Wave /> : <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
            <span className="truncate">{listening ? t.voice.recording : t.voice.transcribing}</span>
          </span>
        ) : (
          <span className="text-xs tabular-nums text-muted">
            {value.length}/{maxLength}
          </span>
        )}
        <MicButton value={value} onChange={onChange} maxLength={maxLength} onPhaseChange={setPhase} />
      </div>
    </div>
  );
}

/** Five bars that bounce while recording (still when the user prefers reduced motion). */
export function Wave() {
  return (
    <span aria-hidden className="flex h-5 items-center gap-0.5">
      {[0, 120, 240, 120, 0].map((d, i) => (
        <span
          key={i}
          className="w-1 origin-center animate-[wave_0.9s_ease-in-out_infinite] rounded-full bg-primary motion-reduce:animate-none"
          style={{ animationDelay: `${d}ms`, height: "100%" }}
        />
      ))}
    </span>
  );
}
