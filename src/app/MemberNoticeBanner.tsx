"use client";
import type { MemberNotice } from "@/lib/member-messages";
import Icon from "./Icon";

export default function MemberNoticeBanner({ items, language, onRead }: { items: MemberNotice[]; language: "th" | "en"; onRead: (notice: MemberNotice) => void }) {
  const notice = items.find(item => !item.read_at);
  if (!notice) return null;
  const en = language === "en";
  return <aside className="member-notice-banner" role="status" aria-live="polite"><Icon name="bell" size={20}/><div><strong>{notice.title}</strong><p>{notice.body}</p><small>{items.filter(item => !item.read_at).length} {en ? "unread" : "ข้อความที่ยังไม่อ่าน"}</small></div><button type="button" className="primary-button" onClick={() => onRead(notice)}>{notice.kind === "update" ? (en ? "Accept update" : "ยอมรับอัปเดต") : (en ? "Read" : "อ่าน")}</button></aside>;
}
