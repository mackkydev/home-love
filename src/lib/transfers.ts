import type { CardPresentation } from "./card-presentation";
export const transferCategory = "รายการโอน";
export type TransferDirection = "incoming" | "outgoing" | "internal";
export type TransferInfo = {
  visibility?: "private" | "household"; ownerId?: string;
  direction: TransferDirection; amount: number; time: string; sender: string; receiver: string;
  senderBank?: string; receiverBank?: string; reference?: string; slipHash?: string;
  ocrText?: string; ocrConfidence?: number; source: "manual" | "ocr";
};
export type TransferRecord = { id: string; name: string; category: string; kind: "note"; date: string; actor: string; price?: number; transaction?: "income" | "expense"; note?: string; photo?: string; photos?: string[]; cardPresentation?: CardPresentation; transfer: TransferInfo };
export function transferDirectionLabel(direction: TransferDirection, language: "th" | "en") {
  return language === "en" ? ({incoming:"Received",outgoing:"Sent",internal:"Between own accounts"})[direction] : ({incoming:"รับโอน",outgoing:"โอนจ่าย",internal:"โอนระหว่างบัญชีตัวเอง"})[direction];
}
export function validTransferDate(date: string) { const ms=Date.parse(date+"T00:00:00Z"); return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date; }
export function withinDateRange(date: string, start: string, end: string) { return (!start || date >= start) && (!end || date <= end); }
export function transferDuplicate(entries: readonly {id:string;transfer?:TransferInfo}[], candidate: {id:string;transfer:TransferInfo}) {
  const ref=candidate.transfer.reference?.replace(/\s/g,"").toLowerCase();
  return entries.find(entry=>entry.id!==candidate.id && entry.transfer && ((ref && entry.transfer.reference?.replace(/\s/g,"").toLowerCase()===ref) || (candidate.transfer.slipHash && entry.transfer.slipHash===candidate.transfer.slipHash)));
}

export type ParsedSlip = { amount?: number; date?: string; time?: string; sender?: string; receiver?: string; reference?: string };
export function parseSlipText(raw: string): ParsedSlip {
  const text=raw.replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-0xe50)).replace(/\r/g,"");
  const result: ParsedSlip={};
  const lines=text.split("\n").map(line=>line.trim()).filter(Boolean);
  const amountPatterns=[/(?:จำนวนเงิน|ยอดเงิน|ยอดโอน|amount|total)\s*[:：]?\s*(?:THB|฿)?\s*([\d,]+\.\d{2})(?:\s*(?:บาท|THB))?/i,/(?:฿|THB)\s*([\d,]+\.\d{2})/i,/([\d,]+\.\d{2})\s*(?:บาท|THB)/i];
  for(const pattern of amountPatterns){const m=text.match(pattern);if(m){const n=Number(m[1].replaceAll(",",""));if(Number.isFinite(n)&&n>0&&n<1e12){result.amount=n;break;}}}
  const numeric=text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/);
  const months=["มค","กพ","มีค","เมย","พค","มิย","กค","สค","กย","ตค","พย","ธค"];
  const thai=text.match(/(\d{1,2})\s*(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)\s*(\d{2,4})/);
  if(numeric||thai){const day=Number((numeric??thai)![1]);const month=numeric?Number(numeric[2]):months.indexOf(thai![2].replaceAll(".",""))+1;let year=Number((numeric??thai)![3]);if(year<100)year+=year>=60?2500:2000;if(year>2400)year-=543;const date=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;if(validTransferDate(date))result.date=date;}
  const iso=text.match(/\b20\d{2}-\d{2}-\d{2}\b/);if(iso&&validTransferDate(iso[0]))result.date=iso[0];
  const time=text.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/);if(time)result.time=time[1].padStart(2,"0")+":"+time[2];
  const party=(label:RegExp)=>{for(let i=0;i<lines.length;i++){const m=lines[i].match(label);if(m){const value=(m[1]?.trim()||lines[i+1]||"").replace(/^[:：]\s*/,"");if(value&&value.length<160&&!/^\d/.test(value))return value;}}};
  result.sender=party(/^(?:ผู้โอน|ชื่อผู้โอน|จาก|sender|from)\s*[:：]?\s*(.*)$/i);
  result.receiver=party(/^(?:ผู้รับ|ชื่อผู้รับ|ไปยัง|ถึง|receiver|recipient|to)\s*[:：]?\s*(.*)$/i);
  const ref=text.match(/(?:เลข(?:ที่|หมายเลข)?(?:รายการ|อ้างอิง)|รหัส(?:รายการ|อ้างอิง)|หมายเลขรายการ|transaction\s*(?:id|ref)|reference(?:\s*(?:no|id))?|transref)\s*[:：#]?\s*([A-Z0-9][A-Z0-9\-]{5,79})/i);if(ref)result.reference=ref[1];
  return result;
}
