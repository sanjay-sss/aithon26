"use client";

// Caregiver screens need sign-in (or "Continue to the demo"); otherwise go to the marketing page first.
// Public without sign-in: the marketing and login pages, the doctor view (/d/...) and the mockup (see nav.ts).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isSignedIn } from "@/lib/auth";
import { hasAppChrome } from "./nav";

export default function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = !hasAppChrome(pathname);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (isPublic) return;
    let cancelled = false;
    isSignedIn().then((ok) => {
      if (cancelled) return;
      if (ok) setAllowed(true);
      else router.replace("/welcome");
    });
    return () => {
      cancelled = true;
    };
  }, [isPublic, pathname, router]);

  if (isPublic || allowed) return <>{children}</>;
  return null; // checking (a moment), or on the way to /welcome
}
