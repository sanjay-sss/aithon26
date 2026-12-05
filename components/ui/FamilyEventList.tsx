import type { FamilyEventItem } from "@/lib/types";
import { fmtDate } from "./Cited";

/**
 * C26: what the family reported, newest first. Deliberately NOT styled like a cited fact (no provider stamp):
 * these are the caregiver's words, so every list carries the "not from a document" label.
 * No hooks, so it works in the caregiver screens and in the server-rendered doctor view (which passes English labels).
 */
export function FamilyEventList({ items, title, note }: { items: FamilyEventItem[]; title: string; note: string }) {
  if (items.length === 0) return null;
  return (
    <section className="rounded-2xl border border-dashed border-line bg-background p-4 sm:p-5">
      {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
      <p className="mb-2 text-xs text-muted">{note}</p>
      <ol className="flex flex-col divide-y divide-line">
        {items.map((e, i) => (
          <li key={i} className="flex gap-3 py-2.5">
            <span className="w-20 shrink-0 pt-0.5 text-sm tabular-nums text-muted">{fmtDate(e.event_date).replace(/ 20\d\d$/, "")}</span>
            <p className="min-w-0 flex-1 whitespace-pre-wrap leading-snug">“{e.text}”</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
