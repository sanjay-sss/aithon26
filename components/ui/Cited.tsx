import type { Source } from "@/lib/types";
import { Stamp } from "./Stamp";

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export function fmtDate(d: string | null | undefined) {
  if (!d) return "date not recorded";
  const dt = new Date(`${d}T00:00:00+05:30`);
  return Number.isNaN(dt.getTime()) ? d : dateFmt.format(dt);
}

/**
 * One fact with its citation: the fact on the left, the provider stamp on the right.
 * Tap the row to open the source slip: full provider, date and the text as written.
 * Native <details>, so it works in server components with no JavaScript.
 * `showLabel` / `hideLabel` are the accessible names of the toggle (visually the stamp is the cue).
 */
export function Cited({
  source,
  label,
  sub,
  showLabel = "Show source",
  hideLabel = "Hide source",
}: {
  source: Pick<Source, "provider" | "record_date" | "source_text">;
  label: string;
  sub?: string;
  showLabel?: string;
  hideLabel?: string;
}) {
  return (
    <details className="group">
      <summary className="-mx-2 flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-2 py-2 marker:hidden hover:bg-background focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-medium leading-snug">{label}</span>
          {sub && <span className="mt-0.5 block text-sm leading-snug text-muted">{sub}</span>}
        </span>
        <span className="transition-transform group-open:scale-105">
          <Stamp provider={source.provider} date={source.record_date} />
        </span>
        <span className="sr-only group-open:hidden">{showLabel}</span>
        <span className="sr-only hidden group-open:inline">{hideLabel}</span>
      </summary>
      <div className="mb-2 mt-1 rounded-lg border-l-4 border-stamp/50 bg-notice/60 px-3 py-2 text-sm">
        <p className="font-semibold text-notice-ink">
          {source.provider} · {fmtDate(source.record_date)}
        </p>
        <blockquote className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">{source.source_text}</blockquote>
      </div>
    </details>
  );
}
