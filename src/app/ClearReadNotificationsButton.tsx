"use client";

import Icon from "./Icon";

export default function ClearReadNotificationsButton({ language, disabled, busy, onClear }: {
  language: "th" | "en"; disabled: boolean; busy: boolean; onClear: () => void;
}) {
  return <button type="button" className="clear-read-notifications" disabled={disabled || busy} onClick={onClear}>
    <Icon name="trash" size={18}/><span>{busy
      ? (language === "en" ? "Saving…" : "กำลังบันทึก…")
      : (language === "en" ? "Delete all read notifications" : "ลบการแจ้งเตือนที่อ่านแล้วทั้งหมด")}</span>
  </button>;
}
