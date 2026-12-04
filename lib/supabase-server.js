// Supabase client for server routes. Next.js can keep the answers of fetch()
// calls in its own data cache; a shared-cache lookup or a credit counter must
// never be served from that, so every request is sent with cache: "no-store".
import { createClient } from "@supabase/supabase-js";

export function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init = {}) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
