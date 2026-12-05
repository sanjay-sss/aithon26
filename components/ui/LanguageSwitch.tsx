"use client";

import { useLang } from "./lang";
import { languages } from "@/lib/strings";
import type { Lang } from "@/lib/types";

// compact: short labels for the phone header ("EN" / "த"); the full name stays as the accessible label.
const SHORT: Record<Lang, string> = { en: "EN", ta: "த" };

export default function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, t, setLang } = useLang();
  return (
    <div role="group" aria-label={t.lang.label} className="inline-flex shrink-0 rounded-full border border-line bg-surface p-0.5 text-sm">
      {(Object.keys(languages) as Lang[]).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          aria-label={compact ? languages[code].lang[code] : undefined}
          onClick={() => setLang(code)}
          className={`rounded-full font-medium transition-colors ${compact ? "min-h-8 min-w-10 px-2.5" : "min-h-9 px-3"} ${
            lang === code ? "bg-primary text-white" : "text-muted hover:text-ink"
          }`}
        >
          {compact ? SHORT[code] : languages[code].lang[code]}
        </button>
      ))}
    </div>
  );
}
