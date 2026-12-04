"use client";
import {useState} from "react";
import {withinDateRange,type TransferInfo,type TransferRecord} from "@/lib/transfers";
import type {CardPresentation} from "@/lib/card-presentation";
import MoneyPage from "./MoneyPage";
import RecordListCard from "./RecordListCard";
import {TransferRow} from "./TransferPage";
import Icon from "./Icon";

type FinanceEntry={id:string;name:string;category:string;date:string;price?:number;transaction?:"income"|"expense";note?:string;actor:string;transfer?:TransferInfo;photo?:string;photos?:string[];cardPresentation?:CardPresentation};
export default function FinancePage<T extends FinanceEntry>({entries,language,onAdd,onOpen,onEdit,onRemove}:{entries:T[];language:"th"|"en";onAdd:()=>void;onOpen:(id:string)=>void;onEdit:(entry:T)=>void;onRemove:(entry:T)=>void}) {
  const en=language==="en",[type,setType]=useState<"all"|"income"|"expense">("all"),[start,setStart]=useState(""),[end,setEnd]=useState("");
  const income=(entry:T)=>entry.transfer?entry.transfer.direction==="incoming":entry.transaction==="income"||entry.category==="รายรับ";
  const period=entries.filter(entry=>withinDateRange(entry.date,start,end));
  const total=(isIncome:boolean)=>period.filter(entry=>income(entry)===isIncome).reduce((sum,entry)=>sum+(entry.transfer?.amount??entry.price??0),0);
  const records=period.filter(entry=>type==="all"||income(entry)===(type==="income")).sort((a,b)=>b.date.localeCompare(a.date));
  return <MoneyPage title={en?"Income & expenses":"รายรับ-รายจ่าย"} addLabel={en?"Add transaction":"เพิ่มรายรับ-รายจ่าย"} language={language} onAdd={onAdd} totals={[{label:en?"Income":"รายรับ",amount:total(true)},{label:en?"Expenses":"รายจ่าย",amount:total(false)}]} start={start} end={end} onStart={setStart} onEnd={setEnd} empty={!records.length?(en?"No transactions in this period":"ยังไม่มีรายรับ-รายจ่ายในช่วงนี้"):undefined} filters={<div className="filter-chips" role="group" aria-label={en?"Transaction type":"ประเภทรายรับ-รายจ่าย"}>{(["all","income","expense"] as const).map(value=><button type="button" key={value} className={`filter-chip${type===value?" selected":""}`} aria-pressed={type===value} onClick={()=>setType(value)}>{value==="all"?(en?"All":"ทั้งหมด"):value==="income"?(en?"Income":"รายรับ"):(en?"Expenses":"รายจ่าย")}</button>)}</div>}>
    {records.map(entry=>entry.transfer?<TransferRow key={entry.id} entry={entry as unknown as TransferRecord} language={language} onOpen={()=>onOpen(entry.id)} onEdit={()=>onEdit(entry)} onRemove={()=>onRemove(entry)}/>:<RecordListCard key={entry.id} entry={entry} title={entry.name} icon="wallet" category={income(entry)?(en?"Income":"รายรับ"):(en?"Expense":"รายจ่าย")} language={language} onOpen={()=>onOpen(entry.id)} lines={[{icon:"wallet",text:(income(entry)?"+":"−")+"฿"+(entry.price??0).toLocaleString("th-TH",{minimumFractionDigits:2})},{icon:"calendar",text:entry.date},...(entry.note?[{icon:"file",text:entry.note}]:[])]}><button type="button" className="row-icon-button edit-icon-button" aria-label={en?"Edit":"แก้ไข"} onClick={()=>onEdit(entry)}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" aria-label={en?"Delete":"ลบ"} onClick={()=>onRemove(entry)}><Icon name="trash" size={16}/></button></RecordListCard>)}
  </MoneyPage>;
}
