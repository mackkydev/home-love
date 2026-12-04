"use client";
/* eslint-disable @next/next/no-img-element -- Thumbnails preview local and private household photos. */

import { useId, useState } from "react";
import { cardPhotos, iconChoices, type CardPresentation, type CardSource } from "@/lib/card-presentation";
import Icon from "./Icon";
import GoogleIconPicker from "./GoogleIconPicker";

export function IconPicker({ value, onChange, language }: { value: string; onChange: (value: string) => void; language: "th" | "en" }) {
  const en = language === "en";
  const [googleOpen, setGoogleOpen] = useState(false);
  return <div className="icon-choice-field"><div className="icon-picker" role="group" aria-label={en ? "Choose an icon" : "เลือกไอคอน"}>{iconChoices.map(([name, th, english]) => <button type="button" key={name} aria-label={en ? english : th} title={en ? english : th} aria-pressed={value === name} className={value === name ? "selected" : ""} onClick={() => onChange(name)}><Icon name={name} size={24}/><span>{en ? english : th}</span></button>)}</div><button type="button" className="secondary-button google-icon-launch" onClick={()=>setGoogleOpen(true)}><Icon name={value.startsWith("material:") ? value : "grid"} size={22}/>{value.startsWith("material:") ? value.slice(9) : en ? "More Google Icons / paste code" : "Google Icons เพิ่มเติม / วางโค้ด"}</button>{googleOpen && <GoogleIconPicker value={value} language={language} onSelect={onChange} onClose={()=>setGoogleOpen(false)}/>}</div>;
}

export default function RecordAppearance({ entry, icon, language, onChange, initiallyOpen = false }: {
  entry: CardSource; icon: string; language: "th" | "en"; onChange: (value: CardPresentation) => void; initiallyOpen?: boolean;
}) {
  const id = useId();
  const en = language === "en";
  const photos = cardPhotos(entry);
  const value = entry.cardPresentation ?? { mode: photos.length ? "photo" : "icon" };
  const mode = value.mode;
  return <details className="record-appearance feature-card" open={initiallyOpen}><summary id={id}><span>{en ? "List appearance" : "รูปหรือไอคอนที่แสดงในหน้ารายการ"}</span><Icon name="chevrons-down" size={18}/></summary>
    <div className="appearance-mode" role="group" aria-label={en ? "Display as" : "แสดงเป็น"}><button type="button" aria-pressed={mode === "icon"} onClick={() => onChange({ ...value, mode: "icon" })}><Icon name="grid" size={18}/>{en ? "Icon" : "ไอคอน"}</button><button type="button" aria-pressed={mode === "photo"} onClick={() => onChange({ ...value, mode: "photo" })}><Icon name="camera" size={18}/>{en ? "Photo" : "รูปภาพ"}</button></div>
    {mode === "photo" ? photos.length ? <div className="appearance-photo-picker" role="group" aria-label={en ? "Choose list photo" : "เลือกรูปแสดงในรายการ"}>{photos.map((photo, index) => <button type="button" key={`${photo}:${index}`} aria-label={`${en ? "Photo" : "รูปที่"} ${index + 1}`} aria-pressed={(value.photoIndex ?? 0) === index} onClick={() => onChange({ ...value, photoIndex: index })}>{!photo.startsWith("storage:") ? <img src={photo} alt=""/> : <Icon name="camera" size={25}/>}<span>{index + 1}</span></button>)}</div> : <p>{en ? "Add a photo to this record first. Its icon is shown until a photo is available." : "เพิ่มรูปในรายการนี้ก่อน ระบบจะแสดงไอคอนจนกว่าจะมีรูปภาพ"}</p> : <IconPicker value={value.icon || icon} onChange={name => onChange({ ...value, icon: name })} language={language}/>}
  </details>;
}
