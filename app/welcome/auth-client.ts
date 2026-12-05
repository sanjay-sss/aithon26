// The login and sign-up pages use the app's one browser Supabase client, so the session they create
// is the same one the app checks (lib/auth.ts). Publishable key only.
export { supabase as authClient } from "@/lib/supabase";
