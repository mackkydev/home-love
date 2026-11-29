import type { ClipboardState } from "./password-clipboard";
import type { AppLanguage, ToastKind } from "./app-errors";

export function clipboardFeedback(state: ClipboardState, language: AppLanguage): { message: string; kind: ToastKind; canClear: boolean } | null {
  const en = language === "en";
  switch (state.status) {
    case "idle": return null;
    case "copied": return { message: en ? "Password copied. The clipboard will be cleared in 1 minute when allowed." : "คัดลอกรหัสผ่านแล้ว ระบบจะพยายามล้างคลิปบอร์ดใน 1 นาที", kind: "success", canClear: true };
    case "cleared": return { message: en ? "Clipboard cleared" : "ล้างคลิปบอร์ดแล้ว", kind: "success", canClear: false };
    case "changed": return { message: en ? "Clipboard contents changed. Your newer clipboard data was kept." : "คลิปบอร์ดเปลี่ยนเป็นข้อมูลอื่นแล้ว ระบบเก็บข้อมูลใหม่ไว้", kind: "info", canClear: false };
    case "error": return { message: en ? "Copy failed. Allow clipboard access and use HTTPS." : "คัดลอกไม่สำเร็จ กรุณาอนุญาตคลิปบอร์ดหรือเปิดผ่าน HTTPS", kind: "error", canClear: false };
    case "blocked": return { message: en ? "Automatic clipboard clearing was blocked. Clear it manually." : "เบราว์เซอร์ไม่อนุญาตให้ล้างคลิปบอร์ดอัตโนมัติ กรุณากดล้างคลิปบอร์ด", kind: "error", canClear: true };
  }
}
