// Online copy of a person's progress. Every signed-in user (guest or member)
// has one row in user_data; row level security lets a user see only their own.
import { supabase, cloudEnabled } from "./supabase-browser";
import { ensureSession } from "./auth";

export { cloudEnabled };

export async function loadCloudData() {
  if (!supabase) return null;
  const session = await ensureSession();
  if (!session) return null;

  const { data, error } = await supabase
    .from("user_data")
    .select("payload")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (error) throw error;
  return data?.payload || null;
}

export async function saveCloudData(payload) {
  if (!supabase) return { enabled: false };
  const session = await ensureSession();
  if (!session) return { enabled: false };

  const { error } = await supabase.from("user_data").upsert(
    { user_id: session.user.id, payload, updated_at: new Date().toISOString() },
    { onConflict: "user_id" }
  );

  if (error) throw error;
  return { enabled: true };
}
