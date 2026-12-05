// Sign-in state for the caregiver app (browser only).
// A Supabase email/password session, or the "Continue to the demo" fallback so the pitch never depends on sign-in.
// This gates the screens only: the demo database itself is open (synthetic data). Per-user access (RLS) is a next step.
import { supabase } from "./supabase";

const DEMO_KEY = "caretrail-demo";

/** "Continue to the demo" on the login page. */
export function startDemo() {
  localStorage.setItem(DEMO_KEY, "1");
}

export async function isSignedIn(): Promise<boolean> {
  if (localStorage.getItem(DEMO_KEY) === "1") return true;
  if (!supabase) return true; // auth not configured: never lock the demo out
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

export async function signOut() {
  localStorage.removeItem(DEMO_KEY);
  await supabase?.auth.signOut();
}
