"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitch from "./LanguageSwitch";
import LogoutButton from "./LogoutButton";
import { Logo } from "./Logo";
import { useLang } from "./lang";
import { hasAppChrome, ICONS, isActive } from "./nav";

// Desktop navigation (lg and up). Phones use SiteHeader + BottomNav.
// Hidden on the doctor view, the mockup and the marketing / sign-in pages (see nav.ts).

export default function Sidebar() {
  const pathname = usePathname();
  const { t } = useLang();
  if (!hasAppChrome(pathname)) return null;

  const items = [
    { href: "/", label: t.nav.home, icon: ICONS.home },
    { href: "/records", label: t.nav.records, icon: ICONS.records },
    { href: "/visit", label: t.nav.summary, icon: ICONS.visit },
    { href: "/chat", label: t.nav.chat, icon: ICONS.chat },
  ];

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <Link href="/" aria-label={t.appName} className="w-fit px-1">
        <Logo className="h-16" />
      </Link>

      <Link
        href="/visit?type=emergency"
        className="mt-6 flex min-h-12 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-white hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t.home.emergency}
      </Link>

      <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
        {items.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${
                active ? "bg-primary-soft text-primary" : "text-muted hover:bg-background hover:text-ink"
              }`}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                <path d={it.icon} />
              </svg>
              {it.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <LanguageSwitch />
        <LogoutButton className="w-fit" />
      </div>
    </aside>
  );
}
