"use client";
import { useState } from "react";
import { adminRpc, listAdminUsers, listAdminHouses } from "@/lib/admin-api";
import { MB } from "@/lib/usage-limits";
import { messageRequest } from "@/lib/member-messages";
import { useToast } from "./ToastProvider";
import ConfirmDialog from "./ConfirmDialog";

type Choice = { id: string; label: string };
const limits = [
  ["max_households", "จำนวนบ้านต่อสมาชิก", "Homes per member", 0, 1000],
  ["max_storage_bytes", "พื้นที่ต่อบ้าน (MB)", "Storage per home (MB)", 0, 1048576],
  ["max_file_bytes", "ขนาดไฟล์ (MB)", "File size (MB)", 0, 3],
  ["max_entries", "รายการต่อบ้าน", "Records per home", 0, 1000000],
  ["max_members", "สมาชิกต่อบ้าน", "Members per home", 1, 10000],
] as const;

export default function AdminBulkActions({ language, announce = false }: { language: "th" | "en"; announce?: boolean }) {
  const en = language === "en";
  const notify = useToast();
  const [kind, setKind] = useState<"users" | "houses">("users");
  const [all, setAll] = useState(false);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [enabled, setEnabled] = useState("");
  const [uploads, setUploads] = useState("");
  const [reason, setReason] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [messageKind, setMessageKind] = useState("message");
  const [confirm, setConfirm] = useState<Record<string, unknown> | null>(null);
  const settingText = (key: string, value: unknown) => {
    const limit = limits.find(item => item[0] === key);
    const label = limit ? limit[en ? 2 : 1] : key === "enabled" ? (en ? "Access" : "การใช้งาน") : key === "uploads_enabled" ? (en ? "Uploads" : "การอัปโหลด") : (en ? "Reason" : "เหตุผล");
    const text = typeof value === "boolean" ? value ? (en ? "Enabled" : "เปิด") : (en ? "Disabled" : "ปิด") : key.endsWith("_bytes") ? (Number(value) / MB).toLocaleString(en ? "en-GB" : "th-TH", { maximumFractionDigits: 2 }) : String(value);
    return `${label}: ${text}`;
  };
  const load = async (nextPage = 0) => {
    setBusy(true);
    try {
      if (kind === "users") { const result = await listAdminUsers(search, nextPage); setChoices(result.users.map(u => ({ id: u.id, label: `${u.display_name || u.email} (${u.email})` }))); setTotal(result.total); }
      else { const result = await listAdminHouses(search, nextPage); setChoices(result.houses.map(h => ({ id: h.household_id, label: h.name }))); setTotal(result.total); }
      setPage(nextPage);
    } catch (error) { notify(error, "error"); } finally { setBusy(false); }
  };
  const save = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    try {
      if (announce) {
        const result = await messageRequest("announce", confirm);
        notify(en ? `Sent to ${result.count} members` : `ส่งข้อความถึงสมาชิก ${result.count} คนแล้ว`, "success");
        setTitle(""); setBody("");
      } else {
        const count = await adminRpc<number>("admin_bulk_settings", confirm);
        notify(en ? `Updated ${count} records` : `บันทึกการตั้งค่า ${count} รายการแล้ว`, "success");
      }
      setConfirm(null);
    } catch (error) { notify(error, "error"); } finally { setBusy(false); }
  };
  return <section className="admin-bulk-actions">
    <h2>{announce ? (en ? "Send member notifications" : "ส่งข้อความและแจ้งอัปเดต") : (en ? "Manage multiple members and homes" : "จัดการสมาชิกและบ้านหลายรายการ")}</h2>
    {!announce && <label className="form-label">{en ? "Manage" : "จัดการ"}<select value={kind} disabled={busy} onChange={event => { setKind(event.target.value as typeof kind); setChoices([]); setSelected({}); setAll(false); setValues({}); setEnabled(""); setUploads(""); setTotal(0); }}><option value="users">{en ? "Members" : "สมาชิก"}</option><option value="houses">{en ? "Homes" : "บ้าน"}</option></select></label>}
    <label className="form-label">{en ? "Recipients" : "กลุ่มเป้าหมาย"}<select value={all ? "all" : "selected"} disabled={busy} onChange={event => setAll(event.target.value === "all")}><option value="selected">{en ? "Choose one or more" : "เลือกคนเดียวหรือหลายรายการ"}</option><option value="all">{en ? "All" : "ทั้งหมด"}</option></select></label>
    {all ? <p>{en ? "Applies to every member/home, including other pages of results." : "มีผลกับสมาชิก/บ้านทั้งหมด รวมรายการที่อยู่หน้าอื่น"}</p> : <>
      <form className="admin-search" onSubmit={event => { event.preventDefault(); void load(); }}><input aria-label={en ? "Search recipients" : "ค้นหากลุ่มเป้าหมาย"} value={search} onChange={event => setSearch(event.target.value)} placeholder={en ? "Name or email" : "ชื่อหรืออีเมล"}/><button className="secondary-button" disabled={busy}>{en ? "Search / Load" : "ค้นหา / โหลดรายชื่อ"}</button></form>
      <div className="bulk-recipient-list"><label><input type="checkbox" disabled={!choices.length || busy} checked={choices.length > 0 && choices.every(choice => choice.id in selected)} onChange={event => { const next = { ...selected }; for (const choice of choices) { if (event.target.checked) next[choice.id] = choice.label; else delete next[choice.id]; } setSelected(next); }}/>{en ? "Select this page" : "เลือกทั้งหมดในหน้านี้"}</label>{choices.map(choice => <label key={choice.id}><input type="checkbox" disabled={busy} checked={choice.id in selected} onChange={event => { const next = { ...selected }; if (event.target.checked) next[choice.id] = choice.label; else delete next[choice.id]; setSelected(next); }}/>{choice.label}</label>)}</div>
      {total > 25 && <div className="admin-pagination"><button type="button" className="secondary-button" disabled={busy || page === 0} onClick={() => void load(page - 1)}>{en ? "Previous" : "ก่อนหน้า"}</button><span>{page + 1}/{Math.ceil(total / 25)}</span><button type="button" className="secondary-button" disabled={busy || (page + 1) * 25 >= total} onClick={() => void load(page + 1)}>{en ? "Next" : "ถัดไป"}</button></div>}
      <p>{en ? "Selected" : "เลือกแล้ว"} {Object.keys(selected).length} <button type="button" className="text-button" onClick={() => setSelected({})}>{en ? "Clear selection" : "ล้างการเลือก"}</button></p>
    </>}
    <form onSubmit={event => {
      event.preventDefault();
      if (!all && !Object.keys(selected).length) { notify(en ? "Choose at least one recipient" : "กรุณาเลือกอย่างน้อยหนึ่งรายการ", "error"); return; }
      if (announce) { setConfirm({ target_users: Object.keys(selected), all_users: all, title: title.trim(), body: body.trim(), kind: messageKind }); return; }
      const settings: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(values)) if (value !== "") settings[key] = Math.round(Number(value) * (key.endsWith("_bytes") ? MB : 1));
      if (enabled) settings.enabled = enabled === "true";
      if (uploads) settings.uploads_enabled = uploads === "true";
      if (reason.trim() && kind === "users") settings.reason = reason.trim();
      if (!Object.keys(settings).length) { notify(en ? "Enter a setting to change" : "กรุณาระบุค่าที่ต้องการเปลี่ยน", "error"); return; }
      setConfirm({ target_users: kind === "users" ? Object.keys(selected) : [], target_houses: kind === "houses" ? Object.keys(selected) : [], all_targets: all, target_kind: kind, settings });
    }}>
      {announce ? <>
        <label className="form-label">{en ? "Notification type" : "ประเภทข้อความ"}<select value={messageKind} onChange={event => setMessageKind(event.target.value)}><option value="message">{en ? "Message" : "ข้อความทั่วไป"}</option><option value="update">{en ? "App update" : "แจ้งอัปเดตแอป"}</option></select></label>
        <label className="form-label">{en ? "Title" : "หัวข้อ"}<input required maxLength={160} value={title} onChange={event => setTitle(event.target.value)}/></label>
        <label className="form-label">{en ? "Message" : "ข้อความ"}<textarea required maxLength={4000} value={body} onChange={event => setBody(event.target.value)}/></label>
      </> : <>
        <p>{en ? "Blank fields keep their current values. Member quotas apply to homes they own." : "ช่องว่างจะคงค่าเดิม โควตาสมาชิกมีผลกับบ้านที่สมาชิกเป็นเจ้าของ"}</p>
        <label className="form-label">{en ? "Access" : "การใช้งาน"}<select value={enabled} onChange={event => setEnabled(event.target.value)}><option value="">{en ? "Keep current" : "คงเดิม"}</option><option value="false">{en ? "Lock" : "ล็อกการใช้งาน"}</option><option value="true">{en ? "Unlock" : "ปลดล็อก"}</option></select></label>
        <div className="admin-form-grid">{limits.filter(([key]) => kind === "users" || key !== "max_households").map(([key, th, english, min, max]) => <label className="form-label" key={key}>{en ? english : th}<input type="number" min={min} max={max} step={key.endsWith("_bytes") ? "0.01" : "1"} value={values[key] ?? ""} onChange={event => setValues(current => ({ ...current, [key]: event.target.value }))}/></label>)}</div>
        <label className="form-label">{en ? "Uploads" : "การอัปโหลด"}<select value={uploads} onChange={event => setUploads(event.target.value)}><option value="">{en ? "Keep current" : "คงเดิม"}</option><option value="true">{en ? "Allow" : "อนุญาต"}</option><option value="false">{en ? "Disable" : "ปิด"}</option></select></label>
        {kind === "users" && <label className="form-label">{en ? "Reason" : "เหตุผลที่แสดงให้สมาชิก"}<textarea maxLength={500} value={reason} onChange={event => setReason(event.target.value)}/></label>}
        <p>{en ? "Bulk locking skips your administrator account." : "การล็อกเป็นกลุ่มจะข้ามบัญชีผู้ดูแลที่กำลังดำเนินการ"}</p>
      </>}
      <button className="primary-button" disabled={busy} type="submit">{announce ? (en ? "Review message" : "ตรวจสอบก่อนส่ง") : (en ? "Review changes" : "ตรวจสอบก่อนบันทึก")}</button>
    </form>
    {confirm && <ConfirmDialog title={announce ? (en ? "Send notification?" : "ยืนยันส่งแจ้งเตือน?") : (en ? "Apply changes?" : "ยืนยันเปลี่ยนการตั้งค่า?")} confirmLabel={en ? "Confirm" : "ยืนยัน"} cancelLabel={en ? "Cancel" : "ยกเลิก"} busy={busy} onCancel={() => { if (!busy) setConfirm(null); }} onConfirm={() => void save()}><p>{all ? (en ? "All recipients" : "ทั้งหมด") : Object.values(selected).join(", ")}</p>{announce ? <><strong>{title}</strong><p>{body}</p><p>{messageKind === "update" ? (en ? "Accepting opens the app updater." : "เมื่อยอมรับ จะเปิดหน้าโหลดเพื่ออัปเดตแอป") : ""}</p></> : <ul>{Object.entries(confirm.settings as Record<string, unknown>).map(([key, value]) => <li key={key}>{settingText(key, value)}</li>)}</ul>}</ConfirmDialog>}
  </section>;
}
