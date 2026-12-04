"use client";

import type { RecordReminder } from "@/lib/household-assets";
import Icon from "./Icon";

export default function RecordReminderFields({ value, onChange, language }: {
  value?: RecordReminder; onChange: (value: RecordReminder | undefined) => void; language: "th" | "en";
}) {
  const en = language === "en";
  return <fieldset className="record-reminder-fields">
    <label className="reminder-toggle"><Icon name="bell" size={19}/><span>{en ? "Set a reminder" : "ตั้งแจ้งเตือน"}</span><input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked ? { date: "", time: "09:00" } : undefined)}/></label>
    {value && <>
      <div className="form-row"><label className="form-label">{en ? "Reminder date" : "วันที่แจ้งเตือน"}<input type="date" required value={value.date} onChange={event => onChange({ ...value, date: event.target.value })}/></label><label className="form-label">{en ? "Time (Thailand)" : "เวลา (ประเทศไทย)"}<input type="time" required value={value.time} onChange={event => onChange({ ...value, time: event.target.value })}/></label></div>
      <label className="form-label">{en ? "Reminder message" : "ข้อความแจ้งเตือน"}<input value={value.message ?? ""} onChange={event => onChange({ ...value, message: event.target.value })} placeholder={en ? "Optional message" : "ระบุข้อความเพิ่มเติม (ถ้ามี)"}/></label>
    </>}
  </fieldset>;
}
