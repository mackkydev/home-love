"use client";
import { useId, useState } from "react";
import { parseMaterialIcon, searchMaterialIcons } from "@/lib/material-icons";
import ConfirmationPopup from "./ConfirmationPopup";
import Icon from "./Icon";

export default function GoogleIconPicker({ value, language, onSelect, onClose }: {
  value: string; language: "th" | "en"; onSelect: (value: string) => void; onClose: () => void;
}) {
  const id = useId();
  const en = language === "en";
  const [query, setQuery] = useState("");
  const [code, setCode] = useState(value.startsWith("material:") ? value.slice(9) : "");
  const [limit, setLimit] = useState(96);
  const names = searchMaterialIcons(query);
  const parsed = parseMaterialIcon(code);
  const choose = (name: string) => { onSelect("material:" + name); onClose(); };
  return <ConfirmationPopup labelledBy={id} onCancel={onClose}><section className="google-icon-dialog">
    <header className="section-heading"><div><h2 id={id}>Google Icons</h2><p>{en ? "Choose an icon without leaving the app" : "เลือกไอคอนได้ภายในแอป"}</p></div><button type="button" className="icon-button" aria-label={en ? "Close icon picker" : "ปิดตัวเลือกไอคอน"} onClick={onClose}><Icon name="close"/></button></header>
    <label className="form-label">{en ? "Paste an icon name or Google span code" : "วางชื่อไอคอน หรือโค้ด span จาก Google"}<input value={code} maxLength={2000} placeholder="pets หรือ <span class=…>pets</span>" onChange={event => setCode(event.target.value)} onKeyDown={event => { if(event.key === "Enter") { event.preventDefault(); if(parsed) choose(parsed); } }}/></label>
    <div className="google-icon-code-preview">{parsed ? <><Icon name={"material:" + parsed} size={34}/><span>{parsed}</span></> : <span>{code.trim() ? en ? "Icon not found. Search the catalog below." : "ไม่พบไอคอนนี้ ลองค้นหาจากรายการด้านล่าง" : en ? "A preview appears here" : "ตัวอย่างไอคอนจะแสดงที่นี่"}</span>}<button type="button" className="primary-button" disabled={!parsed} onClick={()=>{if(parsed)choose(parsed);}}>{en ? "Use this icon" : "ใช้ไอคอนนี้"}</button></div>
    <label className="form-label">{en ? "Search icons" : "ค้นหาไอคอน"}<input value={query} placeholder={en ? "e.g. pets, car, home" : "เช่น สัตว์ บ้าน รถ หรือ pets"} onChange={event=>{setQuery(event.target.value);setLimit(96);}} onKeyDown={event=>{if(event.key==="Enter")event.preventDefault();}}/></label>
    <p className="google-icon-result-count">{names.length} {en ? "icons" : "ไอคอน"}</p>
    <div className="google-icon-grid" role="group" aria-label={en ? "Google icon results" : "รายการ Google Icons"}>{names.slice(0,limit).map(name=><button type="button" key={name} title={name} aria-label={name} aria-pressed={value === "material:" + name} onClick={()=>choose(name)}><Icon name={"material:"+name} size={28}/><span>{name.replaceAll("_"," ")}</span></button>)}</div>
    {!names.length && <p>{en ? "Try another word or paste an icon name above." : "ลองคำอื่น หรือวางชื่อไอคอนในช่องด้านบน"}</p>}
    {limit < names.length && <button type="button" className="secondary-button google-icon-more" onClick={()=>setLimit(current=>current+96)}>{en ? "Show more icons" : "แสดงไอคอนเพิ่ม"}</button>}
  </section></ConfirmationPopup>;
}
