import { cloud } from "./cloud";

export type MemberNotice = { id: string; title: string; body: string; kind: "message" | "update" | "contact"; thread_id: string | null; read_at: string | null; dismissed_at: string | null; created_at: string };
export type ContactThread = { id: string; member_id: string; subject: string; updated_at: string };
export type ContactMessage = { id: string; thread_id: string; sender_id: string; body: string; created_at: string };

export async function messageRequest(action: "announce" | "contact", args: Record<string, unknown>) {
  if (!cloud) throw new Error("Sign in required");
  const { data } = await cloud.auth.getSession();
  const response = await fetch("/api/member-messages", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ action, args }) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Could not send message");
  window.dispatchEvent(new Event("member-messages-changed"));
  return result as { threadId?: string; count: number; pushPending: boolean };
}
