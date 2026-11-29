import { createClient } from "@supabase/supabase-js";
import { dispatchMemberPush } from "@/lib/member-push";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret) return Response.json({ error: "Service unavailable" }, { status: 503 });
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > 100_000) return Response.json({ error: "Message too large" }, { status: 413 });
  const userDb = createClient(url, publicKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const { data: auth, error: authError } = await userDb.auth.getUser(authorization.slice(7));
  if (authError || !auth.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let input;
  try { const raw = await request.text(); if (raw.length > 100_000) return Response.json({ error: "Message too large" }, { status: 413 }); input = JSON.parse(raw); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  const args = input?.args;
  if (!args || typeof args.body !== "string" || args.body.trim().length < 1 || args.body.length > 4000) return Response.json({ error: "Invalid message" }, { status: 400 });
  let rpc: string; let params: Record<string, unknown>;
  if (input.action === "contact") {
    rpc = "send_contact_message";
    params = { thread_id: args.thread_id ?? null, subject: args.subject ?? "", body: args.body };
  } else if (input.action === "announce") {
    if (!Array.isArray(args.target_users) || args.target_users.length > 5000 || typeof args.all_users !== "boolean" || typeof args.title !== "string" || args.title.length > 160 || !["message", "update"].includes(args.kind)) return Response.json({ error: "Invalid request" }, { status: 400 });
    rpc = "admin_send_announcement";
    params = { target_users: args.target_users, all_users: args.all_users, title: args.title, body: args.body, kind: args.kind };
  } else return Response.json({ error: "Invalid action" }, { status: 400 });
  // User JWT, rather than the service key, enforces recipient and administrator checks.
  const { data, error } = await userDb.rpc(rpc, params);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  const db = createClient(url, secret, { auth: { persistSession: false } });
  let pushPending = false;
  try {
    // Large announcements are drained by the scheduled dispatcher in bounded batches.
    if (data.ids?.length) { const pushed = await dispatchMemberPush(db, data.ids.slice(0, 500)); pushPending = !pushed.configured || pushed.failed > 0 || data.ids.length > 500; }
  } catch { pushPending = true; }
  return Response.json({ threadId: data.threadId, count: data.count, pushPending });
}
