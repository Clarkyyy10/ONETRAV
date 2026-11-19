import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/database.types";

type DB = SupabaseClient<Database>;

/** Peso decimal string/number to integer centavos. */
export function pesosToCentavos(input: string | number): number {
  const n = typeof input === "string" ? parseFloat(input) : input;
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

/** Append an audit record. Best-effort: logging never blocks the main write. */
export async function logActivity(
  supabase: DB,
  entry: {
    tripId?: string;
    groupId?: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId?: string;
    kind: string;
    text: string;
  },
): Promise<void> {
  try {
    const { error } = await supabase.from("activity_logs").insert({
      trip_id: entry.tripId ?? null,
      group_id: entry.groupId ?? null,
      actor_user_id: entry.actorId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      metadata: { kind: entry.kind, text: entry.text } as Json,
    });
    // Don't fail the user's action, but never lose an audit gap silently.
    if (error) {
      console.error("[activity_log] insert failed", {
        action: entry.action,
        tripId: entry.tripId,
        code: error.code,
        message: error.message,
      });
    }
  } catch (err) {
    console.error("[activity_log] insert threw", { action: entry.action, tripId: entry.tripId, err });
  }
}

/**
 * Ensure the user has a group to hang trips off. Returns a group id the user
 * owns, creating a personal group (and owner membership) on first use.
 */
export async function ensureGroup(
  supabase: DB,
  userId: string,
  userName: string,
): Promise<string | null> {
  if (!userId) return null;
  const { data, error } = await supabase.rpc("ensure_personal_group", {
    p_name: userName,
  });
  return error ? null : data;
}
