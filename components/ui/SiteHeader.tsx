"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitch from "./LanguageSwitch";
import LogoutButton from "./LogoutButton";
import { Logo } from "./Logo";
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
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-1.5">
        <Link href="/" aria-label={t.appName} className="flex min-w-0 items-center">
          <Logo className="h-10" />
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <LanguageSwitch compact />
          <LogoutButton className="px-2" />
        </div>
      </div>
    </header>
  );
}
