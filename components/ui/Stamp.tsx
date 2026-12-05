import { fmtDate } from "./Cited";

const ABBR: Record<string, string> = { Government: "Govt", Hospital: "Hosp", Diagnostics: "Diag", Laboratory: "Lab" };

/** "Kovai Government Hospital" -> "Kovai Govt"; "Local clinic, Peelamedu" -> "Local clinic". Fits the stamp without "…". */
export function shortProvider(provider: string) {
  return provider
    .replace(/,.*$/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => ABBR[w] ?? w)
    .join(" ");
}

/** The provider stamp: who wrote it and when, like a clinic's rubber stamp. Used wherever a fact has a source. */
export function Stamp({ provider, date }: { provider: string; date: string | null }) {
  return (
    <span className="inline-block w-[5.75rem] shrink-0 -rotate-[1.5deg] rounded-md border-[1.5px] border-stamp/80 bg-notice px-1.5 py-1 text-center text-[11px] leading-tight text-stamp">
      <b className="block truncate font-semibold">{shortProvider(provider)}</b>
      <span className="tabular-nums">{date ? fmtDate(date).replace(/ 20\d\d$/, "") : "–"}</span>
    </span>
  );
}
