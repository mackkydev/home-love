import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { runConcurrent } from "./notification-reminders";

export async function dispatchMemberPush(db: SupabaseClient, noticeIds?: string[]) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return { sent: 0, failed: 0, configured: false };
  webpush.setVapidDetails("https://home-love-pi.vercel.app", publicKey, privateKey);
  const { data: notices, error } = noticeIds
    ? await db.from("member_notifications").select("id,recipient_id,title,body,kind,thread_id").is("read_at", null).is("dismissed_at", null).in("id", noticeIds).limit(500)
    : await db.rpc("pending_member_push");
  if (error) throw error;
  if (!notices?.length) return { sent: 0, failed: 0, configured: true };
  const rows = notices as { id: string; recipient_id: string; title: string; body: string; kind: string; thread_id: string | null }[];
  const userIds = [...new Set(rows.map(row => row.recipient_id))];
  const [{ data: subscriptions, error: deviceError }, { data: access, error: accessError }] = await Promise.all([
    db.from("push_subscriptions").select("endpoint,user_id,p256dh,auth_key").in("user_id", userIds),
    db.from("user_access").select("user_id,enabled").in("user_id", userIds),
  ]);
  if (deviceError || accessError) throw deviceError ?? accessError;
  const disabled = new Set(access?.filter(row => !row.enabled).map(row => row.user_id));
  let sent = 0; let failed = 0;
  const tasks: (() => Promise<void>)[] = [];
  for (const notice of rows) {
    if (disabled.has(notice.recipient_id)) continue;
    for (const device of subscriptions ?? []) {
      if (device.user_id !== notice.recipient_id) continue;
      tasks.push(async () => {
        // A lease allows a crashed request to be retried by the scheduled sender.
        const { error: cleanupError } = await db.from("member_push_deliveries").delete().eq("notice_id", notice.id).eq("endpoint", device.endpoint).is("sent_at", null).lt("claimed_at", new Date(Date.now() - 120_000).toISOString());
        if (cleanupError) { failed++; return; }
        const { error: claimError } = await db.from("member_push_deliveries").insert({ notice_id: notice.id, endpoint: device.endpoint });
        if (claimError) { if (claimError.code !== "23505") failed++; return; }
        try {
          const url = notice.kind === "update" ? "/?appUpdate=1" : notice.thread_id ? `/?contact=${notice.thread_id}` : "/";
          await webpush.sendNotification({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth_key } }, JSON.stringify({ title: notice.title, body: notice.body, key: `member:${notice.id}`, url }), { TTL: 86400, urgency: "high", timeout: 10_000 });
          const { error: sentError } = await db.from("member_push_deliveries").update({ sent_at: new Date().toISOString() }).eq("notice_id", notice.id).eq("endpoint", device.endpoint);
          if (sentError) failed++; else sent++;
        } catch (cause) {
          failed++;
          await db.from("member_push_deliveries").delete().eq("notice_id", notice.id).eq("endpoint", device.endpoint);
          const status = typeof cause === "object" && cause && "statusCode" in cause ? Number(cause.statusCode) : 0;
          if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("endpoint", device.endpoint);
        }
      });
    }
  }
  await runConcurrent(tasks);
  return { sent, failed, configured: true };
}
