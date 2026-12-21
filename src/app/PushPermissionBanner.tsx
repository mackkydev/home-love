"use client";

import Icon from "./Icon";
import type { PhoneHint, PhonePermission } from "./usePhoneNotifications";

export default function PushPermissionBanner({ language, enabled, permission, hint, busy, onEnable }: {
  language: "th" | "en"; enabled: boolean; permission: PhonePermission; hint: PhoneHint; busy: boolean; onEnable: () => void;
}) {
  const en = language === "en";
  if (enabled || permission === "granted") return null;
  return <aside className="push-permission-banner" role="status" aria-live="polite">
    <Icon name="bell" size={19}/><div><strong>{en ? "Enable phone notifications" : "เปิดรับการแจ้งเตือนบนโทรศัพท์"}</strong>
      <p>{hint === "ios-install" ? (en ? "In Safari, share → Add to Home Screen, then open the app icon to allow notifications." : "เปิดผ่าน Safari กดแชร์ → เพิ่มไปยังหน้าจอโฮม แล้วเปิดไอคอนแอปเพื่ออนุญาตแจ้งเตือน")
        : hint === "unsupported" ? (en ? "Open the app in an updated browser that supports Web Push." : "เปิดแอปด้วยเบราว์เซอร์เวอร์ชันใหม่ที่รองรับ Web Push")
        : permission === "denied" ? (en ? "Notifications are blocked. Allow them in your browser's site settings or phone Settings → Notifications, then return here." : "สิทธิ์ถูกปิดอยู่ กรุณาเปิดในการตั้งค่าเว็บไซต์ของเบราว์เซอร์ หรือการตั้งค่าโทรศัพท์ → การแจ้งเตือน แล้วกลับเข้าแอป")
        : (en ? "Receive reminders and administrator messages even when the app is closed." : "รับแจ้งเตือนและข้อความจากผู้ดูแลได้แม้ปิดแอป")}</p></div>
    <button type="button" className="primary-button" disabled={busy} onClick={onEnable}>{busy ? (en ? "Enabling…" : "กำลังเปิด…") : permission === "denied" || hint ? (en ? "Check permission" : "ตรวจสอบสิทธิ์") : (en ? "Allow notifications" : "ยอมรับแจ้งเตือน")}</button>
  </aside>;
}
