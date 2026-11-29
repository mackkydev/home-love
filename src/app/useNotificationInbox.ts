"use client";

import { useEffect, useRef, useState } from "react";
import { cloud } from "@/lib/cloud";
import { dismissReadNotifications, inboxKeys, loadNotificationReads, saveNotificationReads } from "@/lib/notification-inbox";
import { useToast } from "./ToastProvider";

const emptyKeys = new Set<string>();
type Inbox = { scope: string; read: Set<string>; dismissed: Set<string>; loaded: boolean };

export function useNotificationInbox(userId: string, householdId: string, ready: boolean, language: "th" | "en") {
  const notify = useToast();
  const scope = JSON.stringify([userId, householdId]);
  const [inbox, setInbox] = useState<Inbox>({ scope: "", read: emptyKeys, dismissed: emptyKeys, loaded: false });
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const current = useRef(inbox);
  const generation = useRef(0);
  const operation = useRef(false);
  const activeScope = useRef("");
  const en = language === "en";

  useEffect(() => {
    let active = true;
    activeScope.current = scope;
    generation.current++;
    const commit = (read: Set<string>, dismissed: Set<string>) => {
      const next = { scope, read, dismissed, loaded: true };
      current.current = next;
      setInbox(next);
    };
    const load = async () => {
      if (!ready || operation.current || (cloud && (!userId || !householdId))) return;
      const version = generation.current;
      try {
        const keys = cloud ? inboxKeys(await loadNotificationReads(cloud, { userId, householdId })) : {
          read: new Set<string>(JSON.parse(localStorage.getItem(`home-love-alert-reads-${householdId}`) || "[]")),
          dismissed: new Set<string>(JSON.parse(localStorage.getItem(`home-love-alert-dismissed-${householdId}`) || "[]")),
        };
        if (active && version === generation.current && !operation.current) commit(keys.read, keys.dismissed);
      } catch { /* Keep the last loaded inbox and retry when the app becomes visible. */ }
    };
    void load();
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    const timer = setInterval(onVisible, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; activeScope.current = ""; generation.current++; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [scope, userId, householdId, ready, reload]);

  const mutate = async (kind: "read" | "dismiss", keys: string[] = []) => {
    if (operation.current || activeScope.current !== scope || !ready || (cloud && (!userId || !householdId))) return;
    if (kind === "read" && !keys.length) return;
    if (!current.current.loaded || current.current.scope !== scope) return;
    operation.current = true;
    setBusy(true);
    const version = ++generation.current;
    const stillCurrent = () => activeScope.current === scope && generation.current === version;
    try {
      const previous = current.current.scope === scope ? current.current : { read: emptyKeys, dismissed: emptyKeys };
      const read = kind === "read" ? new Set([...previous.read, ...keys]) : previous.read;
      const dismissed = kind === "dismiss" ? new Set([...previous.dismissed, ...read]) : previous.dismissed;
      if (cloud) {
        if (kind === "read") await saveNotificationReads(cloud, { userId, householdId }, keys);
        else await dismissReadNotifications(cloud, { userId, householdId });
      } else {
        localStorage.setItem(`home-love-alert-${kind === "read" ? "reads" : "dismissed"}-${householdId}`, JSON.stringify([...(kind === "read" ? read : dismissed)]));
      }
      if (!stillCurrent()) return;
      const next = { scope, read, dismissed, loaded: true };
      current.current = next;
      setInbox(next);
      if (kind === "dismiss") notify(en ? "All read notifications deleted" : "ลบการแจ้งเตือนที่อ่านแล้วทั้งหมดแล้ว", "success");
    } catch {
      if (stillCurrent()) notify(kind === "dismiss"
        ? (en ? "Could not delete read notifications. Please try again." : "ลบการแจ้งเตือนที่อ่านแล้วไม่สำเร็จ กรุณาลองอีกครั้ง")
        : (en ? "Could not save read status" : "บันทึกสถานะการอ่านไม่สำเร็จ"), "error");
    } finally {
      operation.current = false;
      setBusy(false);
      if (activeScope.current && activeScope.current !== scope) setReload((value) => value + 1);
    }
  };
  const read = inbox.scope === scope ? inbox.read : emptyKeys;
  const dismissed = inbox.scope === scope ? inbox.dismissed : emptyKeys;
  return {
    read, dismissed, busy,
    readCount: [...read].filter((key) => !dismissed.has(key)).length,
    loaded: inbox.scope === scope && inbox.loaded,
    markRead: (keys: string[]) => mutate("read", keys),
    clearRead: () => mutate("dismiss"),
  };
}
