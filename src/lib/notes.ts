import type {CardPresentation} from "./card-presentation";
import type {RecordReminder} from "./household-assets";
export const notesCategory="โน้ต";
export type NoteRecord={id:string;name:string;kind:"note";category:string;date:string;actor:string;note?:string;reminder?:RecordReminder;cardPresentation?:CardPresentation};
export function filterNotes<T extends {category:string;name:string;date:string;note?:string}>(entries:readonly T[],query:string,date:string) {
  const term=query.trim().toLocaleLowerCase();
  return entries.filter(entry=>entry.category===notesCategory&&(!date||entry.date===date)&&(!term||`${entry.name} ${entry.note??""}`.toLocaleLowerCase().includes(term))).sort((a,b)=>b.date.localeCompare(a.date));
}
