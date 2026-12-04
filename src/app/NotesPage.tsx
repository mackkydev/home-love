"use client";
import {useState} from "react";
import {filterNotes,notesCategory,type NoteRecord} from "@/lib/notes";
import {reminderTimestamp,type RecordReminder} from "@/lib/household-assets";
import Icon from "./Icon";
import EmptyState from "./EmptyState";
import RecordListCard from "./RecordListCard";
import RecordReminderFields from "./RecordReminderFields";
import ConfirmationPopup from "./ConfirmationPopup";
import {useToast} from "./ToastProvider";

export default function NotesPage({entries,language,onAdd,onOpen,onEdit,onRemove}:{entries:NoteRecord[];language:"th"|"en";onAdd:()=>void;onOpen:(id:string)=>void;onEdit:(entry:NoteRecord)=>void;onRemove:(entry:NoteRecord)=>void}) {
  const en=language==="en",[query,setQuery]=useState(""),[date,setDate]=useState("");
  const notes=filterNotes(entries,query,date);
  return <section className="feature-page notes-page"><header className="feature-heading"><h1>{en?"Notes":notesCategory}</h1><button type="button" className="primary-button" onClick={onAdd}><Icon name="plus" size={18}/>{en?"Add note":"เพิ่มโน้ต"}</button></header>
    <div className="notes-filters"><label>{en?"Search notes":"ค้นหาโน้ต"}<input type="search" placeholder={en?"Title or note details":"หัวข้อหรือรายละเอียดโน้ต"} value={query} onChange={event=>setQuery(event.target.value)}/></label><label>{en?"Date":"วันที่"}<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label>{(query||date)&&<button type="button" className="secondary-button" onClick={()=>{setQuery("");setDate("");}}>{en?"Clear filters":"ล้างตัวกรอง"}</button>}</div>
    <div className="transfer-list">{notes.length?notes.map(entry=><RecordListCard key={entry.id} entry={entry} title={entry.name} icon="file" category={en?"Notes":notesCategory} language={language} onOpen={()=>onOpen(entry.id)} lines={[{icon:"calendar",text:entry.date},...(entry.note?[{icon:"file",text:entry.note}]:[]),...(entry.reminder?[{icon:"bell",text:entry.reminder.date+" · "+entry.reminder.time}]:[])]}><button type="button" className="row-icon-button edit-icon-button" aria-label={en?"Edit note":"แก้ไขโน้ต"} onClick={()=>onEdit(entry)}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" aria-label={en?"Delete note":"ลบโน้ต"} onClick={()=>onRemove(entry)}><Icon name="trash" size={16}/></button></RecordListCard>):<EmptyState icon="file" title={query||date?(en?"No matching notes":"ไม่พบโน้ตที่ตรงกับตัวกรอง"):(en?"No notes yet":"ยังไม่มีโน้ต")} description={en?"Write down important details and set a reminder.":"จดเรื่องสำคัญและตั้งวันแจ้งเตือนได้"} action={en?"Add note":"เพิ่มโน้ต"} onAction={onAdd}/>}</div>
  </section>;
}

export function NoteEditor({entry,language,today,actor,onSave,onCancel}:{entry?:NoteRecord;language:"th"|"en";today:string;actor:string;onSave:(entry:NoteRecord)=>void;onCancel:()=>void}) {
  const en=language==="en",notify=useToast(),[name,setName]=useState(entry?.name??""),[details,setDetails]=useState(entry?.note??""),[date,setDate]=useState(entry?.date??today),[reminder,setReminder]=useState<RecordReminder|undefined>(entry?.reminder);
  return <ConfirmationPopup labelledBy="note-editor-title" onCancel={onCancel}><form className="transfer-editor record-form note-editor" onSubmit={event=>{event.preventDefault();if(!name.trim())return;if(reminder&&!Number.isFinite(reminderTimestamp(reminder))){notify(en?"Choose a valid reminder date and time":"กรุณาระบุวันที่และเวลาแจ้งเตือนให้ถูกต้อง","error");return;}onSave({...entry,id:entry?.id??crypto.randomUUID(),kind:"note",category:notesCategory,name:name.trim(),note:details.trim()||undefined,date,actor:entry?.actor??actor,reminder});}}><header className="modal-top"><h2 id="note-editor-title">{entry?(en?"Edit note":"แก้ไขโน้ต"):(en?"Add note":"เพิ่มโน้ต")}</h2><button type="button" className="icon-button" aria-label={en?"Close":"ปิด"} onClick={onCancel}><Icon name="close"/></button></header>
    <label className="form-label">{en?"Title":"หัวข้อ"}<input autoFocus required maxLength={200} value={name} onChange={event=>setName(event.target.value)}/></label><label className="form-label">{en?"Note details":"รายละเอียดโน้ต"}<textarea rows={7} value={details} onChange={event=>setDetails(event.target.value)}/></label><label className="form-label">{en?"Date":"วันที่"}<input type="date" required value={date} onChange={event=>setDate(event.target.value)}/></label><RecordReminderFields value={reminder} onChange={setReminder} language={language}/>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onCancel}>{en?"Cancel":"ยกเลิก"}</button><button type="submit" className="primary-button"><Icon name="check" size={17}/>{en?"Save note":"บันทึกโน้ต"}</button></div>
  </form></ConfirmationPopup>;
}

export function NoteDetail({entry,language,onEdit,onRemove}:{entry:NoteRecord;language:"th"|"en";onEdit:()=>void;onRemove:()=>void}) {
  const en=language==="en";
  return <section className="feature-card transfer-detail"><h2>{entry.name}</h2><small>{entry.date}</small><h3>{en?"Note details":"รายละเอียดโน้ต"}</h3><div className="note-details">{entry.note||"—"}</div>{entry.reminder&&<p><Icon name="bell" size={16}/> {entry.reminder.date} · {entry.reminder.time} {entry.reminder.message}</p>}<div className="feature-actions"><button type="button" className="row-icon-button edit-icon-button" aria-label={en?"Edit note":"แก้ไขโน้ต"} onClick={onEdit}><Icon name="edit"/></button><button type="button" className="row-icon-button delete-icon-button" aria-label={en?"Delete note":"ลบโน้ต"} onClick={onRemove}><Icon name="trash"/></button></div></section>;
}
