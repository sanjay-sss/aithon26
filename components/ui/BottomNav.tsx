"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./lang";
import { hasAppChrome } from "./nav";

// Phone navigation: the same three tabs as the mockup (Records, Visit summary, Ask). Home = header logo.
// lg and up use the Sidebar instead. Hidden on the doctor view (/d/...) and the mockup.
const ICONS = {
  records: "M6 3h9l4 4v14H6z M14 3v5h5",
  visit: "M4 6h16M4 12h16M4 18h10",
  chat: "M4 5h16v11H9l-5 4z",
} as const;

function Icon({ d, className = "size-6" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useLang();
  if (!hasAppChrome(pathname)) return null; // doctor view, mockup, marketing / sign-in (nav.ts)

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const tab = (href: string, label: string, icon: string) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-primary ${
          active ? "text-primary" : "text-muted"
        }`}
      >
        <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-primary-soft" : ""}`}>
          <Icon d={icon} className="size-5" />
        </span>
        {label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-end px-2">
        {tab("/records", t.nav.records, ICONS.records)}
        {tab("/visit", t.nav.summary, ICONS.visit)}
        {tab("/chat", t.nav.chat, ICONS.chat)}
      </div>
    </nav>
  );
}
