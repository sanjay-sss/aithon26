// Sign-in state for the caregiver app (browser only).
// Signed in = this browser TAB went through the login page: a Supabase email/password login, or "Continue to the
// demo" so the pitch never depends on sign-in. Kept in sessionStorage, so every fresh visit to the site starts at
// the home page (/welcome) -> Log in -> app, while a refresh inside the app keeps you in. Log out ends it.
// This gates the screens only: the demo database itself is open (synthetic data). Per-user access (RLS) is a next step.
import { supabase } from "./supabase";

const KEY = "caretrail-signed-in";

/** Call after a successful login, or from "Continue to the demo". */
export function enterApp() {
  sessionStorage.setItem(KEY, "1");
}

/** "Continue to the demo" on the login page. */
export const startDemo = enterApp;

export async function isSignedIn(): Promise<boolean> {
  localStorage.removeItem("caretrail-demo"); // old long-lived flag: it skipped the home page on every visit
  return sessionStorage.getItem(KEY) === "1";
}

export async function signOut() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem("caretrail-demo");
  await supabase?.auth.signOut();
}
