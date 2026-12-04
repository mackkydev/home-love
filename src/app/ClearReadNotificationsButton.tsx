"use client";

import Icon from "./Icon";

export default function ClearReadNotificationsButton({ language, disabled, busy, onClear, compact = false }: {
  language: "th" | "en"; disabled: boolean; busy: boolean; onClear: () => void; compact?: boolean;
}) {
  return <button type="button" className="clear-read-notifications" disabled={disabled || busy} onClick={onClear} title={language === "en" ? "Delete all read notifications" : "ลบการแจ้งเตือนที่อ่านแล้วทั้งหมด"} aria-label={language === "en" ? "Delete all read notifications" : "ลบการแจ้งเตือนที่อ่านแล้วทั้งหมด"}>
    <Icon name="trash" size={18}/><span>{busy
      ? (language === "en" ? "Saving…" : "กำลังบันทึก…")
      : compact ? (language === "en" ? "Delete read" : "ลบที่อ่านแล้ว") : (language === "en" ? "Delete all read notifications" : "ลบการแจ้งเตือนที่อ่านแล้วทั้งหมด")}</span>
  </button>;
}
