"use client";
import {useCallback,useSyncExternalStore} from "react";
import type {TransferRecord} from "@/lib/transfers";
const empty:TransferRecord[]=[];
const cache=new Map<string,{raw:string|null;records:TransferRecord[]}>();
export const privateTransferStorageKey=(scope:string)=>"home-love-private-transfers-v1:"+scope;
function snapshot(scope:string){
  try{const raw=localStorage.getItem(privateTransferStorageKey(scope));const saved=cache.get(scope);if(saved?.raw===raw)return saved.records;const parsed=raw?JSON.parse(raw):[];const records:Array<TransferRecord>=Array.isArray(parsed)?parsed.filter(record=>record&&typeof record.id==="string"&&record.transfer):[];cache.set(scope,{raw,records});return records;}catch{return empty;}
}
export function usePrivateTransfers(scope:string){
  const subscribe=useCallback((notify:()=>void)=>{const storage=(event:StorageEvent)=>{if(event.key===privateTransferStorageKey(scope)||event.key===null)notify();};window.addEventListener("storage",storage);window.addEventListener("home-love:private-transfers",notify);return()=>{window.removeEventListener("storage",storage);window.removeEventListener("home-love:private-transfers",notify);};},[scope]);
  const records=useSyncExternalStore(subscribe,()=>snapshot(scope),()=>empty);
  const write=(next:TransferRecord[])=>{localStorage.setItem(privateTransferStorageKey(scope),JSON.stringify(next));window.dispatchEvent(new Event("home-love:private-transfers"));};
  return {records,save:(entry:TransferRecord)=>{const current=snapshot(scope);write([{...entry,transfer:{...entry.transfer,visibility:"private"}},...current.filter(item=>item.id!==entry.id)]);},remove:(id:string)=>write(snapshot(scope).filter(item=>item.id!==id))};
}
