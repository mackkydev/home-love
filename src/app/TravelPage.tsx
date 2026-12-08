"use client";
import ErrorFeedback from "./ErrorFeedback";

import { useEffect, useLayoutEffect, useId, useRef, useState } from "react";
import { isInTrip, isTravelRecord, travelSelection, type CalendarInfo, type TravelInfo, type TravelRecord, type TravelSelection } from "@/lib/travel";
import { externalWebUrl } from "@/lib/web-url";
import PhotoCropField from "./PhotoCropField";
import Icon from "./Icon";
import EmptyState from "./EmptyState";
import RecordListCard from "./RecordListCard";
import RecordAppearance from "./RecordAppearance";
import ConfirmationPopup from "./ConfirmationPopup";
import ConfirmDialog from "./ConfirmDialog";
import TripDateTabs from "./TripDateTabs";
import MediaPreview from "./MediaPreview";

type Language = "th" | "en";
type SourceRecord = Omit<TravelRecord, "kind" | "calendar" | "travel"> & { kind: string; calendar?: CalendarInfo; travel?: TravelInfo; photos?: string[] };
function dateText(date: string, language: Language) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(language === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" });
}


function TravelEditor({ entry, trip, date, relatedDates, language, onSave, onCancel }: {
  entry?: TravelRecord;
  trip?: TravelRecord;
  date: string;
  relatedDates: string[];
  language: Language;
  onSave: (entry: TravelRecord) => void;
  onCancel: () => void;
}) {
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const [draft, setDraft] = useState({
    name: entry?.name ?? "", date: entry?.date ?? date, endDate: entry?.calendar.end ?? date,
    time: (entry?.travel.kind === "trip" ? entry.travel.startTime : undefined) ?? entry?.calendar.time ?? "09:00",
    endTime: entry?.travel.endTime ?? "",
    details: entry?.travel.details ?? "",
    contact: entry?.travel.kind === "stop" ? entry.travel.contact ?? "" : "",
    map: entry?.calendar.locationUrl ?? "", remindMinutes: entry?.calendar.remindMinutes ?? 15,
    reminderTime: entry?.calendar.time ?? "09:00", photo: entry?.photo,
  });
  const [cardPresentation,setCardPresentation] = useState(entry?.cardPresentation);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const cancel = () => { dialogRef.current?.close(); onCancel(); };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.date || !draft.time) return;
    const map = draft.map.trim();
    const locationUrl = externalWebUrl(map);
    if (map && !locationUrl) {
      setError(ui("ใส่ลิงก์แผนที่ที่ขึ้นต้นด้วย https:// หรือ http://", "Enter a map link starting with https:// or http://."));
      return;
    }
    if ((trip || draft.endDate === draft.date) && draft.endTime && draft.endTime < draft.time) {
      setError(ui("เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่ม", "The end time must be at or after the start time."));
      return;
    }
    const base = {
      id: entry?.id ?? crypto.randomUUID(),
      name: draft.name.trim(),
      date: draft.date,
      category: "บันทึกแจ้งเตือน",
      kind: "calendar" as const,
      actor: entry?.actor ?? "คุณ",
      photo: draft.photo, cardPresentation,
    };
    const travelDetails = { endTime: draft.endTime || undefined, details: draft.details.trim() || undefined };
    if (trip) {
      if (!isInTrip(draft.date, trip.calendar)) { setError(ui("เลือกวันที่ในช่วงเดินทาง", "Choose a date within the trip.")); return; }
      dialogRef.current?.close();
      onSave({
        ...base,
        calendar: { type: "appointment", start: draft.date, time: draft.time, remindMinutes: draft.remindMinutes, message: "", locationUrl },
        travel: { kind: "stop", tripId: trip.id, ...travelDetails, contact: draft.contact.trim() || undefined },
      });
      return;
    }
    if (!draft.endDate || draft.endDate < draft.date || !draft.reminderTime) { setError(ui("ตรวจสอบช่วงวันเดินทางและเวลาแจ้งเตือน", "Check the trip dates and reminder time.")); return; }
    if (relatedDates.some((day) => day < draft.date || day > draft.endDate)) {
      setError(ui("ย้ายหรือลบรายการที่อยู่นอกช่วงใหม่ก่อนเปลี่ยนวันเดินทาง", "Move or remove stops outside the new dates before changing the trip."));
      return;
    }
    dialogRef.current?.close();
    onSave({
      ...base,
      calendar: {
        type: "appointment", start: draft.date, end: draft.endDate, time: draft.reminderTime, remindMinutes: 0, message: "", locationUrl,
        recurrence: draft.date === draft.endDate ? undefined : { frequency: "daily", interval: 1, until: draft.endDate },
      },
      travel: { kind: "trip", startTime: draft.time, ...travelDetails },
    });
  };

  return <dialog ref={dialogRef} className="feature-dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); cancel(); }} onClick={(event) => { if (event.target === event.currentTarget) cancel(); }}>
    <form className="feature-card feature-dialog-form" onSubmit={save}>
    <h2 id={titleId}>{trip ? (entry ? ui("แก้ไขสถานที่", "Edit stop") : ui("เพิ่มสถานที่", "Add stop")) : (entry ? ui("แก้ไขการเดินทาง", "Edit trip") : ui("สร้างแผนเดินทาง", "Plan a trip"))}</h2>
    {error && <ErrorFeedback message={error}/>}
    <label className="form-label">{trip ? ui("ชื่อสถานที่", "Place name") : ui("หัวข้อการเดินทาง", "Trip title")}<input autoFocus required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })}/></label>
    {trip ? <label className="form-label">{ui("วันที่ไป", "Visit date")}<input required type="date" min={trip.date} max={trip.calendar.end ?? trip.date} value={draft.date} onInput={(event) => setDraft({ ...draft, date: event.currentTarget.value })}/></label>
      : <div className="feature-field-grid">
        <label className="form-label">{ui("วันเริ่มเดินทาง", "First day")}<input required type="date" value={draft.date} onInput={(event) => { const value = event.currentTarget.value; setDraft({ ...draft, date: value, endDate: value > draft.endDate ? value : draft.endDate }); }}/></label>
        <label className="form-label">{ui("วันสิ้นสุด", "Last day")}<input required type="date" min={draft.date} value={draft.endDate} onInput={(event) => setDraft({ ...draft, endDate: event.currentTarget.value })}/></label>
      </div>}
    <div className="feature-field-grid">
      <label className="form-label">{ui("เวลาเริ่ม", "Start time")}<input required type="time" value={draft.time} onInput={(event) => setDraft({ ...draft, time: event.currentTarget.value })}/></label>
      <label className="form-label">{ui("เวลาสิ้นสุด", "End time")}<input type="time" value={draft.endTime} onInput={(event) => setDraft({ ...draft, endTime: event.currentTarget.value })}/></label>
    </div>
    <label className="form-label">{trip ? ui("รายละเอียดสถานที่", "Place details") : ui("รายละเอียดการเดินทาง", "Trip details")}<textarea rows={3} maxLength={2000} value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })}/></label>
    {trip && <label className="form-label">{ui("ข้อมูลติดต่อ", "Contact information")}<textarea rows={2} maxLength={1000} value={draft.contact} onChange={(event) => setDraft({ ...draft, contact: event.target.value })}/></label>}
    <label className="form-label">{ui("ลิงก์ Google Maps", "Google Maps link")}<input type="url" maxLength={2048} placeholder="https://maps.app.goo.gl/…" value={draft.map} onChange={(event) => setDraft({ ...draft, map: event.target.value })}/></label>
    {trip ? <label className="form-label">{ui("แจ้งเตือนสถานที่", "Stop reminder")}<select value={draft.remindMinutes} onChange={(event) => setDraft({ ...draft, remindMinutes: Number(event.target.value) })}>
        <option value={0}>{ui("เมื่อถึงเวลา", "At start time")}</option>
        <option value={15}>{ui("ล่วงหน้า 15 นาที", "15 minutes before")}</option>
        <option value={60}>{ui("ล่วงหน้า 1 ชั่วโมง", "1 hour before")}</option>
      </select></label>
      : <label className="form-label">{ui("เวลาแจ้งเตือนแผนแต่ละวัน", "Daily trip reminder time")}<input required type="time" value={draft.reminderTime} onInput={(event) => setDraft({ ...draft, reminderTime: event.currentTarget.value })}/></label>}
    <PhotoCropField value={draft.photo} onChange={(photo) => setDraft((current) => ({ ...current, photo }))} language={language}
      label={trip ? ui("เลือกรูปสถานที่", "Choose place photo") : ui("เลือกรูปปก", "Choose cover photo")} maxBytes={1024 * 1024}
      hint={ui("ระบบย่อรูปให้ไม่เกิน 1 MB", "Photos are resized to 1 MB or less.")}/>
    <RecordAppearance initiallyOpen entry={{photo:draft.photo,cardPresentation}} icon="luggage" language={language} onChange={setCardPresentation}/>
    <div className="feature-actions feature-dialog-actions">
      <button type="submit" className="primary-button"><Icon name="check" size={16}/>{ui("บันทึก", "Save")}</button>
      <button type="button" className="secondary-button" onClick={cancel}><Icon name="close" size={16}/>{ui("ยกเลิก", "Cancel")}</button>
    </div>
    </form>
  </dialog>;
}

export default function TravelPage({ entries, language, today, selection, onSelect, onSave, onRemove, onCalendar, onEditorChange }: {
  entries: SourceRecord[];
  language: Language;
  today: string;
  selection: TravelSelection | null;
  onSelect: (selection: TravelSelection | null) => void;
  onEditorChange: (open: boolean) => void;
  onSave: (entry: TravelRecord) => void;
  onRemove: (entry: TravelRecord) => void;
  onCalendar: (date: string) => void;
}) {
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const dayTabsId = useId();
  const records = entries.filter(isTravelRecord);
  const trips = records.filter((entry) => entry.travel.kind === "trip").sort((a, b) => b.date.localeCompare(a.date));
  const trip = trips.find((entry) => entry.id === selection?.id);
  const tripInfo = trip?.travel.kind === "trip" ? trip.travel : undefined;
  const tripMap = externalWebUrl(trip?.calendar.locationUrl ?? "");
  const end = trip?.calendar.end ?? trip?.date ?? today;
  const selectedDate = selection?.date ?? trip?.date ?? today;
  const date = isInTrip(selectedDate, trip?.calendar) ? selectedDate : trip?.date ?? today;
  const tripStops = records.filter((entry) => entry.travel.kind === "stop" && entry.travel.tripId === trip?.id);
  const dayStops = tripStops.filter((entry) => entry.date === date).sort((a, b) => a.calendar.time.localeCompare(b.calendar.time));
  const [editor, setEditor] = useState<{ kind: "trip" | "stop"; entry?: TravelRecord } | null>(null);
  const editorOpen = Boolean(editor);
  useLayoutEffect(() => {
    onEditorChange(editorOpen);
    return () => onEditorChange(false);
  }, [editorOpen, onEditorChange]);
  const [removing, setRemoving] = useState<TravelRecord | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [stopDetailId, setStopDetailId] = useState<string | null>(null);
  const stopDetail = tripStops.find(entry => entry.id === stopDetailId);
  useEffect(() => { const add = () => { setRemoving(null); setEditor({kind: trip ? "stop" : "trip"}); }; window.addEventListener("home-love:add",add); return () => window.removeEventListener("home-love:add",add); }, [trip]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  const navigate = (next: TravelSelection | null) => { setEditor(null); setRemoving(null); onSelect(next); };
  const addTrip = () => { navigate(null); setEditor({ kind: "trip" }); };
  const save = (entry: TravelRecord) => { onSave(entry); navigate(travelSelection(entry)); };

  return <section className="feature-page travel-page">
    <header className="feature-heading">
      <div><h1>{ui("แผนเดินทาง", "Travel planner")}</h1>{!trip && <p>{ui("จัดแผนรายวันและดูเวลาเดินทางในปฏิทินของบ้าน", "Plan each day and see your itinerary on the household calendar.")}</p>}</div>
      {trip ? <button type="button" className="secondary-button" onClick={() => navigate(null)}><Icon name="luggage" size={16}/>{ui("ดูทุกการเดินทาง", "All trips")}</button>
        : <button type="button" className="primary-button" onClick={addTrip}><Icon name="plus" size={16}/>{ui("สร้างแผนเดินทาง", "Plan a trip")}</button>}
    </header>
    {stopDetail && <ConfirmationPopup labelledBy="travel-stop-detail-title" onCancel={() => setStopDetailId(null)}><section className="feature-card item-info-dialog"><header className="section-heading"><h2 id="travel-stop-detail-title">{ui("รายละเอียด", "Details")}</h2><button type="button" className="icon-button" onClick={() => setStopDetailId(null)} aria-label={ui("ปิด", "Close")}><Icon name="close"/></button></header><h3>{stopDetail.name}</h3>{stopDetail.photo && <MediaPreview source={stopDetail.photo} name={stopDetail.name} language={language}/>}<p>{stopDetail.travel.details}</p><RecordAppearance entry={stopDetail} icon="map" language={language} onChange={cardPresentation => onSave({ ...stopDetail, cardPresentation })}/><div className="feature-actions"><button type="button" className="row-icon-button edit-icon-button" onClick={() => {setEditor({kind:"stop",entry:stopDetail});setStopDetailId(null);}} aria-label={ui("แก้ไข", "Edit")} title={ui("แก้ไข", "Edit")}><Icon name="edit" size={16}/></button></div></section></ConfirmationPopup>}
    {removing && <ConfirmDialog title={ui("ยืนยันการลบ", "Confirm deletion")} confirmLabel={ui("ยืนยันลบ", "Delete")} cancelLabel={ui("ยกเลิก", "Cancel")} onCancel={() => setRemoving(null)} onConfirm={() => { onRemove(removing); navigate(removing.travel.kind === "trip" ? null : { id: removing.travel.tripId, date }); }}><strong>{removing.name}</strong><p>{removing.travel.kind === "trip" ? ui("ลบทริปพร้อมสถานที่และการแจ้งเตือนทั้งหมดในทริปนี้?", "Delete this trip and all of its stops and reminders?") : ui("ลบสถานที่นี้ออกจากแผนและปฏิทิน?", "Remove this stop from the trip and calendar?")}</p></ConfirmDialog>}
    {editor && (editor.kind === "trip" || trip) && <TravelEditor key={editor.entry?.id ?? editor.kind} entry={editor.entry} trip={editor.kind === "stop" ? trip : undefined} date={date}
      relatedDates={tripStops.map((stop) => stop.date)} language={language} onSave={save} onCancel={() => setEditor(null)}/>}
    {!trip ? trips.length ? <ul className="travel-trips">
      {trips.map(item => <li key={item.id}><RecordListCard entry={item} title={item.name} icon="luggage" category={ui("แผนเดินทาง", "Travel planner")} language={language} lines={[{icon:"calendar",text:dateText(item.date,language)+(item.calendar.end && item.calendar.end !== item.date ? " – "+dateText(item.calendar.end,language):"")},...(item.travel.details ? [{icon:"file",text:item.travel.details}]:[])]} onOpen={() => navigate({id:item.id})}><button type="button" className="row-icon-button edit-icon-button" onClick={() => setEditor({kind:"trip",entry:item})} aria-label={ui("แก้ไข", "Edit")} title={ui("แก้ไข", "Edit")}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" onClick={() => setRemoving(item)} aria-label={ui("ลบ", "Delete")} title={ui("ลบ", "Delete")}><Icon name="trash" size={16}/></button></RecordListCard></li>)}
    </ul> : !editor && <EmptyState icon="luggage" title={ui("ยังไม่มีแผนเดินทาง","No trips planned yet.")} action={ui("เพิ่มแผนเดินทาง","Add trip")} onAction={()=>setEditor({kind:"trip"})}/> : <>
      <article className="feature-card travel-overview">
        {trip.photo && <MediaPreview source={trip.photo} name={trip.name} language={language} className="travel-cover-preview"/>}
        <div><h2>{trip.name}</h2><p>{dateText(trip.date, language)}{tripInfo?.startTime && " " + tripInfo.startTime}
          {(end !== trip.date || tripInfo?.endTime) && <> – {end !== trip.date && dateText(end, language)}{tripInfo?.endTime && " " + tripInfo.endTime}</>}</p>
          {tripInfo?.details && <p className="travel-overview-details">{tripInfo.details}</p>}
          <div className="feature-actions">
            {tripMap && <a className="secondary-button" href={tripMap} target="_blank" rel="noopener noreferrer"><Icon name="map" size={16}/>{ui("เปิด Google Maps", "Open Google Maps")}<Icon name="external" size={14}/></a>}
            <button type="button" className="secondary-button" onClick={() => onCalendar(date)}><Icon name="calendar" size={16}/>{ui("ดูในปฏิทิน", "View calendar")}</button>
            <button type="button" className="row-icon-button edit-icon-button" onClick={() => setEditor({ kind: "trip", entry: trip })} aria-label={ui("แก้ไขทริป", "Edit trip")} title={ui("แก้ไขทริป", "Edit trip")}><Icon name="edit" size={16}/></button>
            <button type="button" className="row-icon-button delete-icon-button" onClick={() => { setEditor(null); setRemoving(trip); }} aria-label={ui("ลบทริป", "Delete trip")} title={ui("ลบทริป", "Delete trip")}><Icon name="trash" size={16}/></button>
          </div>
        </div>
      </article>
      <RecordAppearance entry={trip} icon="luggage" language={language} onChange={cardPresentation => onSave({ ...trip, cardPresentation })}/>
      <section className="travel-day">
        <div className="travel-day-bar">
          <h3><Icon name="calendar" size={18}/>{ui("แผนรายวัน", "Daily itinerary")}</h3>
          <button type="button" className="primary-button" onClick={() => { setRemoving(null); setEditor({ kind: "stop" }); }}><Icon name="plus" size={16}/>{ui("เพิ่มสถานที่", "Add stop")}</button>
        </div>
        <TripDateTabs id={dayTabsId} start={trip.date} end={end} value={date} language={language} onChange={(nextDate) => navigate({ id: trip.id, date: nextDate })}/>
        <div role="tabpanel" id={`${dayTabsId}-panel`} aria-labelledby={`${dayTabsId}-${date}`}>
        {dayStops.length ? <ol className="travel-stops">
          {dayStops.map((stop) => {
            if (stop.travel.kind !== "stop") return null;
            const location = externalWebUrl(stop.calendar.locationUrl ?? "");
            const past = Date.parse(`${stop.date}T${stop.travel.endTime || stop.calendar.time}:00+07:00`) < now;
            return <li key={stop.id}><RecordListCard entry={stop} title={stop.name} icon="map" category={past ? ui("ผ่านแล้ว", "Passed") : ui("จุดแวะ", "Trip stop")} language={language} lines={[{icon:"clock",text:stop.calendar.time+(stop.travel.endTime ? " – "+stop.travel.endTime:"")},...(stop.travel.details ? [{icon:"file",text:stop.travel.details}]:[])]} onOpen={() => setStopDetailId(stop.id)}>{location && <a className="secondary-button" href={location} target="_blank" rel="noopener noreferrer"><Icon name="map" size={16}/>{ui("เปิดแผนที่", "Open map")}</a>}<div className="record-management"><button type="button" className="row-icon-button edit-icon-button" onClick={() => setEditor({kind:"stop",entry:stop})} aria-label={ui("แก้ไข", "Edit")} title={ui("แก้ไข", "Edit")}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" onClick={() => setRemoving(stop)} aria-label={ui("ลบ", "Delete")} title={ui("ลบ", "Delete")}><Icon name="trash" size={16}/></button></div></RecordListCard></li>;
          })}
        </ol> : <EmptyState icon="map" title={ui("ยังไม่มีสถานที่ในวันนี้","No stops planned for this day.")} action={ui("เพิ่มสถานที่","Add stop")} onAction={()=>setEditor({kind:"stop"})}/>}
        </div>
      </section>
    </>}
  </section>;
}
