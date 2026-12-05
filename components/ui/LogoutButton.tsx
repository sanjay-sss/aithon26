"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth";
import { useLang } from "./lang";

/** Log out of the caregiver app and go back to the marketing page. */
export default function LogoutButton({ className = "" }: { className?: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signOut();
        router.replace("/welcome");
      }}
      className={`min-h-11 rounded-lg px-3 text-sm font-medium text-muted hover:bg-background hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 ${className}`}
    >
      {t.common.logout}
    </button>
  );
}
