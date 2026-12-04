"use client";
import type {ReactNode} from "react";
import Icon from "./Icon";
import EmptyState from "./EmptyState";

export default function MoneyPage({title,addLabel,language,onAdd,totals,start,end,onStart,onEnd,filters,children,empty,icon="wallet"}:{title:string;addLabel:string;language:"th"|"en";onAdd:()=>void;totals:{label:string;amount:number}[];start:string;end:string;onStart:(value:string)=>void;onEnd:(value:string)=>void;filters:ReactNode;children:ReactNode;empty?:string;icon?:string}) {
  const en=language==="en";
  return <section className="feature-page transfer-page"><header className="feature-heading"><h1>{title}</h1><button type="button" className="primary-button" onClick={onAdd}><Icon name="plus" size={18}/>{addLabel}</button></header>
    <div className="transfer-totals">{totals.map(total=><div key={total.label}><small>{total.label}</small><strong>฿{total.amount.toLocaleString("th-TH",{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div>)}</div>
    <div className="finance-date-filters"><label>{en?"Start date":"วันที่เริ่มต้น"}<input type="date" value={start} max={end||undefined} onChange={event=>onStart(event.target.value)}/></label><label>{en?"End date":"วันที่สิ้นสุด"}<input type="date" value={end} min={start||undefined} onChange={event=>onEnd(event.target.value)}/></label>{(start||end)&&<button type="button" className="secondary-button" onClick={()=>{onStart("");onEnd("");}}>{en?"Clear":"ล้าง"}</button>}</div>
    {filters}<div className="transfer-list">{empty?<EmptyState icon={icon} title={empty} action={addLabel} onAction={onAdd}/>:children}</div>
  </section>;
}
