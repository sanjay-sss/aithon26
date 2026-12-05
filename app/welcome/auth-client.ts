// Browser Supabase client for the login and sign-up pages only.
// Accepts the publishable key under either name (PUBLISHABLE_KEY, or the older ANON_KEY the shared lib/supabase.ts reads).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const authClient: SupabaseClient | null = url && key ? createClient(url, key) : null;
