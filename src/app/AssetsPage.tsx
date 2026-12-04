"use client";

import { useId, useState } from "react";
import { assetCategories, reminderTimestamp, type AssetRecord, type AssetType, type RecordReminder } from "@/lib/household-assets";
import Icon from "./Icon";
import RecordListCard from "./RecordListCard";
import RecordAppearance from "./RecordAppearance";
import type { CardPresentation } from "@/lib/card-presentation";
import ConfirmationPopup from "./ConfirmationPopup";
import PhotoCropField from "./PhotoCropField";
import MediaPreview from "./MediaPreview";
import RecordReminderFields from "./RecordReminderFields";
import { useToast } from "./ToastProvider";

type Source = Omit<AssetRecord, "kind"> & { kind: string };
type Language = "th" | "en";
export type AssetEditorTarget = { type: AssetType; entry?: AssetRecord; parentId?: string; householdId: string };

export function AssetRow({ entry, language, onOpen, onEdit, onDelete }: { entry: Source; language: Language; onOpen: (id: string) => void; onEdit?: () => void; onDelete?: () => void }) {
  const en = language === "en";
  const lines = (entry.asset?.fields.filter(field => field.detail.trim()).map(field => ({icon:"file",text:field.title + " · " + field.detail})) ?? []);
  if (entry.note) lines.push({icon:"file",text:entry.note});
  if (entry.reminder) lines.push({icon:"bell",text:entry.reminder.date + " · " + entry.reminder.time});
  return <RecordListCard entry={entry} title={entry.name} icon={entry.asset?.type === "vehicle" ? "car" : entry.assetTopic ? "file" : "home"} language={language} lines={lines} onOpen={() => onOpen(entry.id)}>{onEdit && <button type="button" className="row-icon-button edit-icon-button" onClick={onEdit} aria-label={en ? "Edit" : "แก้ไข"} title={en ? "Edit" : "แก้ไข"}><Icon name="edit" size={16}/></button>}{onDelete && <button type="button" className="row-icon-button delete-icon-button" onClick={onDelete} aria-label={en ? "Delete" : "ลบ"} title={en ? "Delete" : "ลบ"}><Icon name="trash" size={16}/></button>}</RecordListCard>;
}

export default function AssetsPage({ type, entries, language, onAdd, onOpen, onEdit, onRemove }: {
  type: AssetType; entries: Source[]; language: Language; onAdd: () => void; onOpen: (id: string) => void; onEdit: (entry: AssetRecord) => void; onRemove: (entry: AssetRecord) => void;
}) {
  const en = language === "en";
  const assets = entries.filter(entry => entry.asset?.type === type);
  return <section className="feature-page assets-page">
    <header className="feature-heading"><h1>{en ? type === "vehicle" ? "Vehicles" : "House information" : assetCategories[type]}</h1><button type="button" className="primary-button" onClick={onAdd}><Icon name="plus" size={17}/>{en ? type === "vehicle" ? "Add vehicle" : "Add house" : type === "vehicle" ? "เพิ่มรถ" : "เพิ่มบ้าน"}</button></header>
    <div className="asset-list">{assets.map(entry => <AssetRow key={entry.id} entry={entry} language={language} onOpen={onOpen} onEdit={() => onEdit(entry as AssetRecord)} onDelete={() => onRemove(entry as AssetRecord)}/>)}</div>
    {!assets.length && <div className="empty-state"><span><Icon name={type === "vehicle" ? "car" : "home"} size={32}/></span><strong>{en ? "No records yet" : "ยังไม่มีข้อมูล"}</strong><button type="button" className="primary-button" onClick={onAdd}><Icon name="plus" size={16}/>{en ? "Add information" : "เพิ่มข้อมูล"}</button></div>}
  </section>;
}

export function AssetDetail({ entry, entries, language, onOpen, onEdit, onAddTopic, onDelete }: {
  entry: AssetRecord; entries: Source[]; language: Language; onOpen: (id: string) => void;
  onEdit: () => void; onAddTopic: () => void; onDelete: () => void;
}) {
  const en = language === "en";
  const parent = entries.find(item => item.id === entry.assetTopic?.parentId);
  const topics = entries.filter(item => item.assetTopic?.parentId === entry.id);
  return <div className="asset-detail">
    <article className="asset-profile feature-card">
      {entry.photo ? <MediaPreview className="asset-cover" source={entry.photo} name={entry.name} language={language}/> : entry.asset && <span className="asset-profile-icon"><Icon name={entry.asset.type === "vehicle" ? "car" : "home"} size={52}/></span>}
      <h2>{entry.name}</h2>
      {parent && <button type="button" className="text-button" onClick={() => onOpen(parent.id)}><Icon name="back" size={16}/>{parent.name}</button>}
      {entry.asset && <dl className="asset-fields">{entry.asset.fields.filter(field => field.detail).map(field => <div key={field.id}><dt>{field.title}</dt><dd>{field.detail}</dd></div>)}</dl>}
      {entry.note && <p className="asset-description">{entry.note}</p>}
      {entry.reminder && <div className="asset-reminder-summary"><Icon name="bell" size={18}/><div><strong>{en ? "Reminder" : "แจ้งเตือน"} · {entry.reminder.date} · {entry.reminder.time}</strong>{entry.reminder.message && <p>{entry.reminder.message}</p>}</div></div>}
      <div className="feature-actions"><button type="button" className="row-icon-button edit-icon-button" onClick={onEdit} aria-label={en ? "Edit" : "แก้ไข"} title={en ? "Edit" : "แก้ไข"}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" onClick={onDelete} aria-label={en ? "Delete" : "ลบ"} title={en ? "Delete" : "ลบ"}><Icon name="trash" size={16}/></button></div>
    </article>
    {entry.asset && <section><header className="section-heading"><div><h2>{en ? "Details" : "รายละเอียด"}</h2><p>{en ? "Records and reminders for this profile" : "รายละเอียดและการแจ้งเตือนของรายการนี้"}</p></div><button type="button" className="primary-button" onClick={onAddTopic}><Icon name="plus" size={16}/>{en ? "Add topic" : "เพิ่มหัวข้อ"}</button></header><div className="asset-list">{topics.map(topic => <AssetRow key={topic.id} entry={topic} language={language} onOpen={onOpen}/>)}</div>{!topics.length && <p className="feature-card">{en ? "Add topics such as insurance, tax, or maintenance." : "เพิ่มหัวข้อ เช่น ประกัน ภาษี หรือการบำรุงรักษา"}</p>}</section>}
  </div>;
}

export function AssetEditor({ target, language, today, onSave, onCancel }: {
  target: AssetEditorTarget; language: Language; today: string; onSave: (entry: AssetRecord) => void; onCancel: () => void;
}) {
  const titleId = useId();
  const en = language === "en";
  const topic = Boolean(target.parentId || target.entry?.assetTopic);
  const notify = useToast();
  const [name, setName] = useState(target.entry?.name ?? "");
  const [note, setNote] = useState(target.entry?.note ?? "");
  const [photo, setPhoto] = useState(target.entry?.photo ?? "");
  const [cardPresentation,setCardPresentation] = useState<CardPresentation | undefined>(target.entry?.cardPresentation);
  const [reminder, setReminder] = useState<RecordReminder | undefined>(target.entry?.reminder);
  const [fields, setFields] = useState(target.entry?.asset?.fields ?? (target.type === "vehicle" ? [en ? "Brand / model" : "ยี่ห้อ / รุ่น", en ? "License plate" : "ทะเบียนรถ", en ? "Year / color" : "ปี / สี", en ? "Owner" : "เจ้าของรถ"] : [en ? "Address" : "ที่อยู่", en ? "House number" : "เลขที่บ้าน", en ? "Owner" : "เจ้าของบ้าน", en ? "Contact" : "เบอร์ติดต่อ"]).map((title, index) => ({ id: `field-${index}`, title, detail: "" })));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    if (reminder && !Number.isFinite(reminderTimestamp(reminder))) { notify(en ? "Choose a valid reminder date and time" : "กรุณาระบุวันที่และเวลาแจ้งเตือนให้ถูกต้อง", "error"); return; }
    if (fields.some(field => field.detail.trim() && !field.title.trim())) { notify(en ? "Give every field a title" : "กรุณาระบุชื่อหัวข้อข้อมูล", "error"); return; }
    onSave({ ...target.entry, cardPresentation, id: target.entry?.id ?? crypto.randomUUID(), name: name.trim(), kind: "note", category: assetCategories[target.type], date: target.entry?.date ?? today, actor: target.entry?.actor ?? "คุณ", note: note.trim() || undefined, photo: topic ? undefined : photo || undefined, photos: !topic && photo ? [photo] : [],
      asset: topic ? undefined : { type: target.type, fields: fields.filter(field => field.title.trim()).map(field => ({ ...field, title: field.title.trim(), detail: field.detail.trim() })) },
      assetTopic: topic ? { parentId: target.parentId ?? target.entry!.assetTopic!.parentId } : undefined, reminder });
  };
  return <ConfirmationPopup labelledBy={titleId} onCancel={onCancel}><form className="asset-editor record-form" onSubmit={submit}>
    <header className="modal-top"><h2 id={titleId}>{target.entry ? en ? "Edit information" : "แก้ไขข้อมูล" : topic ? en ? "Add topic" : "เพิ่มหัวข้อ" : en ? target.type === "vehicle" ? "Add vehicle" : "Add house" : target.type === "vehicle" ? "เพิ่มข้อมูลรถ" : "เพิ่มข้อมูลบ้าน"}</h2><button type="button" className="icon-button" onClick={onCancel} aria-label={en ? "Close" : "ปิด"}><Icon name="close"/></button></header>
    {!topic && <PhotoCropField label={en ? target.type === "vehicle" ? "Vehicle photo" : "House photo" : target.type === "vehicle" ? "รูปรถ" : "รูปบ้าน"} value={photo} onChange={value => setPhoto(value ?? "")} language={language} aspect={16 / 9} maxBytes={1024 * 1024}/>}
    <RecordAppearance initiallyOpen entry={{photo:topic ? undefined : photo,cardPresentation}} icon={topic ? "file" : target.type === "vehicle" ? "car" : "home"} language={language} onChange={setCardPresentation}/>
    <label className="form-label">{topic ? en ? "Topic title" : "ชื่อหัวข้อ" : en ? "Name" : "ชื่อรายการ"}<input autoFocus required maxLength={200} value={name} onChange={event => setName(event.target.value)} placeholder={en ? topic ? "e.g. Insurance renewal" : target.type === "vehicle" ? "e.g. ZEEKR 7X" : "e.g. Our house" : topic ? "เช่น ต่อประกัน" : target.type === "vehicle" ? "เช่น ZEEKR 7X" : "เช่น บ้านของเรา"}/></label>
    {!topic && <section className="asset-editor-fields"><h3>{en ? "Basic information" : "ข้อมูลพื้นฐาน"}</h3>{fields.map((field, index) => <div className="asset-field-editor" key={field.id}><label className="form-label">{en ? "Field title" : "หัวข้อ"}<input value={field.title} onChange={event => setFields(current => current.map((item, i) => i === index ? { ...item, title: event.target.value } : item))}/></label><label className="form-label">{en ? "Details" : "รายละเอียด"}<input value={field.detail} onChange={event => setFields(current => current.map((item, i) => i === index ? { ...item, detail: event.target.value } : item))}/></label><button type="button" className="icon-button" aria-label={`${en ? "Remove field" : "ลบหัวข้อ"} ${field.title}`} onClick={() => setFields(current => current.filter((_, i) => i !== index))}><Icon name="trash" size={17}/></button></div>)}<button type="button" className="secondary-button" onClick={() => setFields(current => [...current, { id: crypto.randomUUID(), title: "", detail: "" }])}><Icon name="plus" size={16}/>{en ? "Add field" : "เพิ่มหัวข้อข้อมูลพื้นฐาน"}</button></section>}
    <label className="form-label">{en ? "Details" : "รายละเอียด"}<textarea rows={topic ? 6 : 3} value={note} onChange={event => setNote(event.target.value)}/></label>
    <RecordReminderFields value={reminder} onChange={setReminder} language={language}/>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onCancel}>{en ? "Cancel" : "ยกเลิก"}</button><button type="submit" className="primary-button">{en ? "Save" : "บันทึก"}</button></div>
  </form></ConfirmationPopup>;
}
