"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitch from "./LanguageSwitch";
import { useLang } from "./lang";
import { hasAppChrome } from "./nav";

// Phone header: one slim row (name, SYNTHETIC tag, language). Tabs live in BottomNav; desktop uses the Sidebar.
// Hidden on the doctor view, the mockup and the marketing / sign-in pages (see nav.ts).
export default function SiteHeader() {
  const pathname = usePathname();
  const { t } = useLang();
  if (!hasAppChrome(pathname)) return null;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur lg:hidden">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-white">
            {t.appName.charAt(0)}
          </span>
          <span className="truncate text-[15px] font-semibold text-ink">{t.appName}</span>
          <span className="shrink-0 rounded bg-notice px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-notice-ink">
            {t.landing.synthetic}
          </span>
        </Link>
        <LanguageSwitch compact />
      </div>
    </header>
  );
}
