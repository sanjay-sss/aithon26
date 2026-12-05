"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./lang";
import { hasAppChrome, ICONS, isActive } from "./nav";

// Phone navigation: a bottom tab bar, within thumb reach. Desktop uses the Sidebar instead.
export default function BottomNav() {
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
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {items.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium leading-tight focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                  active ? "text-primary" : "text-muted"
                }`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-primary-soft" : ""}`}>
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                    <path d={it.icon} />
                  </svg>
                </span>
                <span className="line-clamp-2 max-w-full px-1 text-center">{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
