"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Shows a top progress bar and a small spinner as soon as an in-app link is tapped,
// and hides it when the new page's URL is in place. Needs <Suspense> (useSearchParams).
export default function RouteLoader() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = `${pathname}?${search}`;
  // The URL we were on when a link was tapped (null = idle).
  const [from, setFrom] = useState<string | null>(null);
  const loading = from !== null;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (`${url.pathname}?${url.searchParams.toString()}` === `${window.location.pathname}?${window.location.search.slice(1)}`) return;
      setFrom(here);
    };
    document.addEventListener("click", onClick, true); // capture: Next <Link> calls preventDefault on bubble
    return () => document.removeEventListener("click", onClick, true);
  }, [here]);

  // The new URL is in place: keep the loader up a moment so the change is visible, then hide it.
  useEffect(() => {
    if (from === null || from === here) return;
    const id = setTimeout(() => setFrom(null), 450);
    return () => clearTimeout(id);
  }, [from, here]);

  // Safety net: never leave the loader up if navigation stalls or fails.
  useEffect(() => {
    if (from === null) return;
    const id = setTimeout(() => setFrom(null), 10000);
    return () => clearTimeout(id);
  }, [from]);

  if (!loading) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-0 z-50">
      <span className="sr-only">Loading</span>
      <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-primary-soft">
        <div className="route-bar h-full w-1/3 bg-primary" />
      </div>
      <div className="absolute inset-0 grid place-items-center bg-background/40 backdrop-blur-[1px]">
        <div className="grid size-14 place-items-center rounded-full border border-line bg-surface shadow-lg">
          <span className="size-7 animate-spin rounded-full border-[3px] border-primary-soft border-t-primary motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
