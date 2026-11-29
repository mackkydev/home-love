import type { SupabaseClient } from "@supabase/supabase-js";

export type NotificationRead = { occurrence_key: string; dismissed_at: string | null };
export type NotificationScope = { userId: string; householdId: string };

export async function loadNotificationReads(client: SupabaseClient, scope: NotificationScope) {
  const rows: NotificationRead[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("notification_reads")
      .select("occurrence_key,dismissed_at").eq("user_id", scope.userId).eq("household_id", scope.householdId)
      .order("read_at", { ascending: false }).order("occurrence_key", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

export async function saveNotificationReads(client: SupabaseClient, scope: NotificationScope, keys: string[]) {
  const { error } = await client.from("notification_reads").upsert(keys.map((occurrence_key) => ({
    occurrence_key, user_id: scope.userId, household_id: scope.householdId,
  })), { onConflict: "user_id,household_id,occurrence_key", ignoreDuplicates: true });
  if (error) throw error;
}

export async function dismissReadNotifications(client: SupabaseClient, scope: NotificationScope) {
  // Keep read markers: deleting them would turn dismissed notifications into unread ones.
  const { error } = await client.from("notification_reads").update({ dismissed_at: new Date().toISOString() })
    .eq("user_id", scope.userId).eq("household_id", scope.householdId).is("dismissed_at", null);
  if (error) throw error;
}

export function inboxKeys(rows: NotificationRead[]) {
  return {
    read: new Set(rows.map((row) => row.occurrence_key)),
    dismissed: new Set(rows.filter((row) => row.dismissed_at).map((row) => row.occurrence_key)),
  };
}
