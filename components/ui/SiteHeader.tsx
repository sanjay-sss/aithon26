"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitch from "./LanguageSwitch";
import LogoutButton from "./LogoutButton";
import { useLang } from "./lang";
import { hasAppChrome } from "./nav";

// Phone header: brand + language switch. Navigation lives in BottomNav; lg and up use the Sidebar.
// Hidden on the doctor view (/d/...), which is English-only and read-only, and on the mockup.
export default function SiteHeader() {
  const pathname = usePathname();
  const { t } = useLang();
  if (!hasAppChrome(pathname)) return null; // doctor view, mockup, marketing / sign-in (nav.ts)

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold text-ink">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm text-white" aria-hidden>
            R
          </span>
          <span className="truncate">{t.appName}</span>
          <span className="shrink-0 rounded bg-notice px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-notice-ink">
            {t.landing.synthetic}
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <LanguageSwitch compact />
          <LogoutButton className="px-2" />
        </div>
      </div>
    </header>
  );
}
