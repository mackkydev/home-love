"use client";
/* eslint-disable @next/next/no-img-element -- Record images include data URLs and private household signed URLs. */

import { createContext, useContext, useId, useState } from "react";
import { cardVisual, type CardSource } from "@/lib/card-presentation";
import Icon from "./Icon";

const RecordPeople = createContext<readonly string[]>([]);
export function RecordPeopleProvider({ people, children }: { people: readonly string[]; children: React.ReactNode }) {
  return <RecordPeople.Provider value={people}>{children}</RecordPeople.Provider>;
}

export default function RecordListCard({ entry, title, icon, category, owner, lines, language, onOpen, children, accessory }: {
  entry: CardSource; title: string; icon: string; category?: string; owner?: string;
  lines: { icon: string; text: string }[]; language: "th" | "en"; onOpen: () => void;
  children?: React.ReactNode; accessory?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const people = useContext(RecordPeople);
  const personColor = Math.max(0, people.indexOf(owner ?? "")) % 6;
  const visual = cardVisual(entry, icon);
  const en = language === "en";
  return <article className={`record-list-card${expanded ? " is-open" : ""}`}>
    <button type="button" className="record-card-open" onClick={onOpen} aria-label={`${en ? "View details" : "ดูรายละเอียด"} ${title}`}>
      <span className={`record-card-visual${visual.photo ? " is-photo" : ""}`}>{visual.photo ? <img src={visual.photo} alt=""/> : <Icon name={visual.icon} size={42}/>}</span>
      <span className="record-card-copy"><span className="record-card-title" title={title}>{title}</span>{(category || owner) && <span className="record-card-tags">{category && <span className="record-card-category">{category}</span>}{owner && <span className="record-card-owner" data-person-color={personColor} title={owner}><Icon name="user" size={13}/><span>{owner}</span></span>}</span>}{lines.slice(0, 2).map((line, index) => <span className="record-card-line" key={index} title={line.text}><Icon name={line.icon} size={14}/><span>{line.text}</span></span>)}</span>
    </button>
    {accessory && <div className="record-card-accessory">{accessory}</div>}
    <div className="record-card-expanded" id={detailsId} hidden={!expanded}>{lines.length > 0 && <dl className="record-expanded-summary">{lines.map((line, index) => <div key={index}><dt><Icon name={line.icon} size={15}/></dt><dd>{line.text}</dd></div>)}</dl>}<div className="record-card-actions"><button type="button" className="secondary-button record-details-button" onClick={onOpen}><Icon name="file" size={16}/>{en ? "View details" : "ดูรายละเอียด"}</button>{children}</div></div>
    <button type="button" className="record-card-toggle" aria-label={`${expanded ? en ? "Collapse" : "ย่อข้อมูล" : en ? "Expand" : "ขยายข้อมูล"} ${title}`} aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded(current => !current)}><Icon name={expanded ? "chevrons-up" : "chevrons-down"} size={19}/></button>
  </article>;
}
