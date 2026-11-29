export type AppLanguage = "th" | "en";
export type ToastKind = "success" | "error" | "info";

export function messageText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "message" in value && typeof value.message === "string") return value.message;
  return "";
}

const messages = {
  credentials: ["อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบ หรือกดลืมรหัสผ่าน", "Incorrect email or password. Check your details or choose Forgot password."],
  pin: ["PIN ไม่ถูกต้อง กรุณาลองใหม่", "Incorrect PIN. Please try again."],
  email: ["กรุณากรอกอีเมลให้ถูกต้อง", "Enter a valid email address."],
  password: ["กรุณากรอกรหัสผ่าน", "Enter your password."],
  mismatch: ["รหัสผ่านทั้งสองช่องไม่ตรงกัน", "Passwords do not match."],
  weak: ["รหัสผ่านไม่ตรงตามเงื่อนไข กรุณาใช้รหัสที่ยาวและคาดเดายากขึ้น", "This password does not meet the requirements. Use a longer, stronger password."],
  confirm: ["กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ", "Confirm your email before signing in."],
  banned: ["บัญชีถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ", "This account is disabled. Contact the administrator."],
  rate: ["ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่", "Too many attempts. Wait a moment and try again."],
  expired: ["ลิงก์หรือรหัสยืนยันหมดอายุ กรุณาขอลิงก์ใหม่", "This verification link or code has expired. Request a new link."],
  session: ["การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่", "Your session has expired. Sign in again."],
  signup: ["ขณะนี้ไม่เปิดรับสมัครด้วยวิธีนี้ กรุณาเลือกวิธีเข้าสู่ระบบอื่น", "Registration with this method is unavailable. Choose another sign-in method."],
  exists: ["มีบัญชีอีเมลนี้แล้ว กรุณาเข้าสู่ระบบ หรือกดลืมรหัสผ่าน", "This email is already registered. Sign in or choose Forgot password."],
  same: ["กรุณาตั้งรหัสผ่านใหม่ให้ต่างจากรหัสเดิม", "Choose a password different from your current password."],
  network: ["เชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่", "Connection failed. Check your internet connection and try again."],
  access: ["คุณไม่มีสิทธิ์ทำรายการนี้ กรุณาติดต่อผู้ดูแลบ้าน", "You do not have permission for this action. Contact the household administrator."],
  storage: ["พื้นที่จัดเก็บไม่เพียงพอ กรุณาลบไฟล์ที่ไม่ใช้แล้วลองใหม่", "Storage is full. Remove unused files and try again."],
  duplicate: ["มีรายการนี้แล้ว กรุณาตรวจสอบข้อมูลก่อนบันทึก", "This record already exists. Check the details before saving."],
  service: ["ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง", "The service is unavailable. Please try again later."],
  noAdmin: ["ยังไม่มีผู้ดูแลที่รับข้อความได้ กรุณาลองใหม่ภายหลัง", "No administrator is available to receive messages. Please try again later."],
  recipients: ["กรุณาเลือกผู้รับอย่างน้อยหนึ่งคน", "Choose at least one recipient."],
  generic: ["ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง", "Could not complete this action. Please try again."],
} as const;
type ErrorKey = keyof typeof messages;

const codes: Record<string, ErrorKey> = {
  invalid_credentials: "credentials", email_address_invalid: "email", validation_failed: "email",
  email_not_confirmed: "confirm", user_banned: "banned", weak_password: "weak", same_password: "same",
  over_request_rate_limit: "rate", over_email_send_rate_limit: "rate", over_sms_send_rate_limit: "rate",
  otp_expired: "expired", flow_state_expired: "expired", session_not_found: "session", refresh_token_not_found: "session", refresh_token_already_used: "session", bad_jwt: "session",
  signup_disabled: "signup", email_provider_disabled: "signup", user_already_exists: "exists", email_exists: "exists",
  "42501": "access", "23505": "duplicate", storage_quota_exceeded: "storage", request_timeout: "network", unexpected_failure: "service",
};

export function localizeAppError(value: unknown, language: AppLanguage): string {
  const select = (key: ErrorKey) => messages[key][language === "en" ? 1 : 0];
  const text = messageText(value).trim();
  const code = value && typeof value === "object" && "code" in value ? String(value.code) : "";
  if (codes[code]) return select(codes[code]);
  for (const [key, translations] of Object.entries(messages)) if (translations.some((message) => message === text)) return select(key as ErrorKey);
  const rules: [RegExp, ErrorKey][] = [
    [/NO_ADMIN_AVAILABLE/i, "noAdmin"],
    [/SELECT_RECIPIENTS/i, "recipients"],
    [/MESSAGE_RATE_LIMIT/i, "rate"],
    [/ADMIN_REQUIRED|CONTACT_ACCESS_DENIED/i, "access"],
    [/ACCOUNT_DISABLED/i, "banned"],
    [/invalid pin|incorrect pin|wrong pin/i, "pin"],
    [/invalid login credentials|invalid credentials|incorrect email or password/i, "credentials"],
    [/passwords? (do not|don't) match|รหัสผ่าน.*ไม่ตรงกัน/i, "mismatch"],
    [/email not confirmed|email.*not.*verified/i, "confirm"],
    [/invalid email|email address.*invalid/i, "email"],
    [/user.*banned|account.*disabled|บัญชี.*ถูก.*(ปิด|ระงับ)/i, "banned"],
    [/too many|rate limit|for security purposes.*seconds/i, "rate"],
    [/token.*expired|otp.*expired|link.*expired/i, "expired"],
    [/refresh token|jwt.*expired|session.*(expired|missing|not found)/i, "session"],
    [/weak password|password should|password.*at least|password.*too short/i, "weak"],
    [/new password.*different|same password/i, "same"],
    [/already registered|user already exists/i, "exists"],
    [/signup.*(disabled|unavailable)|registration.*unavailable/i, "signup"],
    [/failed to fetch|fetch failed|network|timeout|timed out|load failed|connection.*failed/i, "network"],
    [/row.level security|permission denied|not authorized|unauthorized|forbidden/i, "access"],
    [/quota|storage.*full|not enough.*space|พื้นที่.*เต็ม/i, "storage"],
    [/duplicate key|unique constraint/i, "duplicate"],
    [/invalid api key|service unavailable|database error|internal server error/i, "service"],
  ];
  for (const [pattern, key] of rules) if (pattern.test(text)) return select(key);
  if (!text || /\[object Object\]|relation .* does not exist|PGRST\d+|SQLSTATE|schema cache/i.test(text)) return select("generic");
  // Keep friendly messages already written in the selected language; translate unknown backend text safely.
  if (language === "th") return /[\u0e00-\u0e7f]/.test(text) ? text.replace(/:\s*[A-Za-z][\s\S]*$/, "") : select("generic");
  return /[\u0e00-\u0e7f]/.test(text) ? select("generic") : text;
}

export function toastKind(message: unknown, kind?: ToastKind): ToastKind {
  if (kind) return kind;
  return /error|failed|invalid|could not|cannot|unavailable|incorrect|denied|ไม่สำเร็จ|ไม่ได้|ไม่ถูกต้อง|ไม่ตรงกัน|ผิดพลาด|กรุณา|เกิน|พื้นที่.*เต็ม/i.test(messageText(message)) ? "error" : "info";
}

export const toastDurationMs = (kind: ToastKind) => kind === "error" ? 5000 : 3500;

export function fieldValidationMessage(validity: Pick<ValidityState, "valueMissing" | "typeMismatch" | "tooShort" | "tooLong" | "rangeUnderflow" | "rangeOverflow">, type: string, language: AppLanguage): string {
  const en = language === "en";
  if (validity.valueMissing) return en ? "Complete the required fields." : "กรุณากรอกข้อมูลที่จำเป็นให้ครบ";
  if (validity.typeMismatch && type === "email") return authValidationMessage("email", language);
  if (validity.typeMismatch && type === "url") return en ? "Enter a valid web address." : "กรุณากรอกลิงก์ให้ถูกต้อง";
  if (validity.tooShort || validity.tooLong) return en ? "Use the required number of characters." : "กรุณากรอกข้อมูลให้ครบตามจำนวนตัวอักษรที่กำหนด";
  if (validity.rangeUnderflow || validity.rangeOverflow) return en ? "Enter a value within the allowed range." : "กรุณากรอกค่าให้อยู่ในช่วงที่กำหนด";
  return en ? "Check the format of this field." : "กรุณาตรวจสอบรูปแบบข้อมูลในช่องนี้";
}

export function validateAuthInput(mode: "login" | "signup" | "magic" | "forgot", recovery: boolean, email: string, password: string, confirmation: string): ErrorKey | null {
  if (!recovery && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "email";
  if ((recovery || mode === "login" || mode === "signup") && !password) return "password";
  if ((recovery || mode === "signup") && password.length < 8) return "weak";
  if ((recovery || mode === "signup") && password !== confirmation) return "mismatch";
  return null;
}

export function authValidationMessage(key: ErrorKey, language: AppLanguage): string { return messages[key][language === "en" ? 1 : 0]; }
