"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cloud } from "@/lib/cloud";
import type { MemberNotice } from "@/lib/member-messages";
import { useToast } from "./ToastProvider";

export function useMemberMessages(userId: string) {
  const [items, setItems] = useState<MemberNotice[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [forUser, setForUser] = useState("");
  const sequence = useRef({ value: 0 });
  const notify = useToast();
  const refresh = useCallback(async () => {
    const request = ++sequence.current.value;
    if (!cloud || !userId) { setItems([]); setLoaded(false); return; }
    const rows: MemberNotice[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await cloud.from("member_notifications").select("id,title,body,kind,thread_id,read_at,dismissed_at,created_at").eq("recipient_id", userId).is("dismissed_at", null).order("created_at", { ascending: false }).order("id").range(offset, offset + 999);
      if (request !== sequence.current.value) return;
      if (error) { setLoaded(false); return; }
      rows.push(...data);
      if (data.length < 1000) break;
    }
    if (request === sequence.current.value) { setItems(rows); setForUser(userId); setLoaded(true); }
  }, [userId]);
  useEffect(() => {
    const generation = sequence.current;
    const initial = setTimeout(() => void refresh(), 0);
    const visible = () => { if (!document.hidden) void refresh(); };
    const timer = setInterval(visible, 15_000);
    window.addEventListener("member-messages-changed", visible);
    document.addEventListener("visibilitychange", visible);
    return () => { ++generation.value; clearTimeout(initial); clearInterval(timer); window.removeEventListener("member-messages-changed", visible); document.removeEventListener("visibilitychange", visible); };
  }, [refresh]);
  const markRead = async (id: string) => {
    if (!cloud) return false;
    const { error } = await cloud.rpc("read_member_notice", { notice_id: id });
    if (error) { notify(error, "error"); return false; }
    setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    return true;
  };
  const clearRead = async () => {
    if (!cloud) return;
    const { error } = await cloud.rpc("dismiss_member_notices");
    if (error) throw error;
    await refresh();
  };
  const visibleItems = forUser === userId ? items : [];
  return { items: visibleItems, loaded: forUser === userId && loaded, refresh, markRead, clearRead, unread: visibleItems.filter(item => !item.read_at).length, readCount: visibleItems.filter(item => item.read_at).length };
}
