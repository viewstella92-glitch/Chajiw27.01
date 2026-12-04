// Supabase client for server routes.
//
// - Next.js can keep the answers of fetch() calls in its own data cache; a
//   shared-cache lookup or a credit counter must never be served from that, so
//   every request is sent with cache: "no-store".
// - If SUPABASE_SECRET_KEY is set (Vercel environment variable, server only,
//   never NEXT_PUBLIC_), the client uses it. That key bypasses row level
//   security, which lets the database refuse every write that comes from the
//   public key in the browser (cache tables, credit counters).
// - Without the secret key the client falls back to the public key so the app
//   keeps working until the key is set. Check with usingSecretKey().
import { createClient } from "@supabase/supabase-js";

export function usingSecretKey() {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

export function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init = {}) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

// Who is calling? Reads "Authorization: Bearer <access token>" and asks
// Supabase Auth whether the token is real. Returns { id, isAnonymous } or null.
// The token comes from the browser, so it is never trusted without this check.
export async function verifiedUser(req) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 4000) return null;
  const db = serverClient();
  if (!db) return null;
  try {
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return { id: data.user.id, isAnonymous: Boolean(data.user.is_anonymous) };
  } catch {
    return null;
  }
}
