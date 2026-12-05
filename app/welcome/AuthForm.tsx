"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startDemo } from "@/lib/auth";
import { authClient } from "./auth-client";
import { PRODUCT_NAME } from "./brand";

// Sign-in and sign-up with Supabase email/password; the app (AuthGate) needs this session or "Continue to the demo".
// The demo button stays as a fallback so the pitch never depends on sign-in working.
type Mode = "login" | "signup";

const COPY = {
  login: {
    title: "Welcome back",
    sub: "Log in to open your family's records.",
    button: "Log in",
    switchText: "New here?",
    switchLink: "Create an account",
    switchHref: "/welcome/signup",
  },
  signup: {
    title: "Create your account",
    sub: "Set up in a minute. You can add records after.",
    button: "Create account",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchHref: "/welcome/login",
  },
} as const;

const field =
  "min-h-12 w-full rounded-xl border border-[var(--c-line)] bg-white px-4 text-base text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--c-primary)]";

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const c = COPY[mode];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!authClient) {
      setError("Sign-in is not set up on this device. Use \"Continue to the demo\" below.");
      return;
    }
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    if (!email || password.length < 6) {
      setError("Enter your email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    const { data, error: err } =
      mode === "login"
        ? await authClient.auth.signInWithPassword({ email, password })
        : await authClient.auth.signUp({ email, password, options: { data: { name } } });
    if (err) {
      setBusy(false);
      setError(err.message);
      return;
    }
    if (mode === "signup" && !data.session) {
      setBusy(false);
      setInfo("Account created. Check your email to confirm, then log in.");
      return;
    }
    router.push("/");
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Link href="/welcome" className="font-[family-name:var(--font-welcome-serif)] text-xl font-semibold text-[var(--c-dark)]">
        {PRODUCT_NAME}
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-welcome-serif)] text-3xl font-semibold">{c.title}</h1>
        <p className="text-[var(--c-muted)]">{c.sub}</p>
      </div>

      <div className="rounded-xl bg-[var(--c-check-soft)] px-4 py-3 text-sm text-[var(--c-check)]">
        Demo with synthetic data. Your account only signs you in. Do not enter real patient details.
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <label className="flex flex-col gap-1.5 text-sm font-semibold" htmlFor="name">
            Your name
            <input id="name" name="name" type="text" autoComplete="name" placeholder="Your name" className={field} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-semibold" htmlFor="email">
          Email
          <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold" htmlFor="password">
          Password
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="Password"
            className={field}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-[var(--c-check-soft)] px-4 py-3 text-sm text-[var(--c-check)]">
            {error}
          </p>
        )}
        {info && (
          <p role="status" className="rounded-xl bg-[var(--c-ok-soft)] px-4 py-3 text-sm text-[var(--c-ok)]">
            {info}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-1 inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--c-primary)] px-6 text-base font-semibold text-white hover:bg-[var(--c-dark)] disabled:opacity-60"
        >
          {busy ? "Opening…" : c.button}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          startDemo();
          router.push("/");
        }}
        className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[var(--c-primary)] px-6 text-base font-semibold text-[var(--c-primary)] hover:bg-[var(--c-tint)]"
      >
        Continue to the demo
      </button>

      <p className="text-sm text-[var(--c-muted)]">
        {c.switchText}{" "}
        <Link href={c.switchHref} className="font-semibold text-[var(--c-primary)] underline">
          {c.switchLink}
        </Link>
      </p>

      <p className="text-xs text-[var(--c-muted)]">Demo with synthetic data. Not a real patient.</p>
    </div>
  );
}
