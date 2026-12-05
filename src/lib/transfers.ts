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

export type ParsedSlip = { amount?: number; date?: string; time?: string; sender?: string; receiver?: string; reference?: string; requiresReview?: boolean };
function slipLabel(words:string[]) {
  return words.map(word=>{const pattern=Array.from(word).map(char=>/[A-Za-z]/.test(char)?char:char.replace(/[.*+?^$\{}()[\]|]/g,"\\$&")).join("\\s*");return /^[A-Za-z]/.test(word)?"\\b"+pattern+"\\b":pattern;}).join("|");
}
export function parseSlipText(raw: string): ParsedSlip {
  const text=raw.normalize("NFC").replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-0xe50)).replace(/\u0e4d\u0e32/g,"ำ").replace(/\r/g,"").replace(/[\u200b-\u200d\ufeff]/g,"").replace(/\u00a0/g," ");
  const lines=text.split("\n").map(line=>line.trim()).filter(Boolean),result:ParsedSlip={};
  const amountValue=(value:string)=>{
    const m=value.match(/(?:^|[^\d])((?:\d{1,3}(?:[, ]\d{3})+|\d+)\s*[.]\s*\d{2})(?!\d)/);
    if(!m)return undefined;const n=Number(m[1].replace(/[ ,]/g,""));return n>0&&n<1e12?n:undefined;
  };
  const amountLabel=new RegExp(slipLabel(["จำนวนเงิน","ยอดเงิน","ยอดโอน","จำนวน","amount","total"]),"i");
  const fee=/ค่าธรรมเนียม|fee/i;
  for(let i=0;i<lines.length;i++){
    if(fee.test(lines[i]))continue;
    if(amountLabel.test(lines[i])){
      // A separate fee label ends the amount block, including its following value.
      const block:string[]=[];for(let j=i;j<Math.min(lines.length,i+3)&&!fee.test(lines[j]);j++)block.push(lines[j]);
      const nearby=block.join(" ");
      const integer=nearby.match(/(?:จำนวนเงิน|ยอดเงิน|ยอดโอน|amount|total)\s*[:：]?\s*(?:THB|฿)?\s*(\d[\d,]*)\s*(?:บาท|THB|฿)/i);
      if(integer){const n=Number(integer[1].replaceAll(",",""));if(n>0&&n<1e12){result.amount=n;break;}}
      const n=amountValue(nearby);if(n!==undefined){result.amount=n;break;}
    }
  }
  if(result.amount===undefined){
    for(let i=0;i<lines.length;i++){
      if(fee.test(lines[i])||i>0&&fee.test(lines[i-1]))continue;
      if(/บาท|THB|฿/i.test(lines[i])){const n=amountValue(lines.slice(Math.max(0,i-1),i+2).join(" "));if(n!==undefined){result.amount=n;break;}}
    }
  }
  // Some bank slips print a large decimal amount without a currency or amount label.
  if(result.amount===undefined){
    const candidates=lines.filter((line,i)=>!fee.test(line)&&!(i>0&&fee.test(lines[i-1]))&&/^\s*[\d, ]+\s*\.\s*\d{2}\s*$/.test(line)).map(amountValue).filter((n):n is number=>n!==undefined);
    if(new Set(candidates).size===1)result.amount=candidates[0];
  }
  const dateText=text.normalize("NFKC").replace(/[。·•,]/g,".");
  const dates=new Set<string>();
  const addDate=(day:string,month:number,yearText:string)=>{
    let year=Number(yearText.replace(/\s/g,""));if(year<100)year+=year>=60?2500:2000;if(year>2400)year-=543;
    const value=String(year)+"-"+String(month).padStart(2,"0")+"-"+day.padStart(2,"0");if(validTransferDate(value))dates.add(value);
  };
  // Do not consume a following clock (e.g. "25 07:46") as a four-digit year.
  const yearPattern="(?:[12]\\s*\\d\\s*\\d\\s*\\d|\\d\\s*\\d)";
  const yearEnd="(?!\\d|\\s*:)";
  const era="(?:(?:พ[.\\s]*ศ|ค[.\\s]*ศ)[.\\s]*)?";
  const numeric=new RegExp("(?<!\\d)(\\d{1,2})\\s*[/.-]\\s*(\\d{1,2})\\s*[/.-]\\s*"+era+"("+yearPattern+")"+yearEnd,"g");
  for(const m of dateText.matchAll(numeric))addDate(m[1],Number(m[2]),m[3]);
  const months=[["มค","มกราคม"],["กพ","กุมภาพันธ์"],["มีค","มีนาคม"],["เมย","เมษายน"],["พค","พฤษภาคม"],["มิย","มิถุนายน"],["กค","กรกฎาคม"],["สค","สิงหาคม"],["กย","กันยายน"],["ตค","ตุลาคม"],["พย","พฤศจิกายน"],["ธค","ธันวาคม"]];
  for(let month=0;month<months.length;month++){
    const pattern=months[month].map(name=>Array.from(name).join("[.\\s]*")).join("|");
    const named=new RegExp("(?<!\\d)(\\d{1,2})\\s*(?:"+pattern+")[.\\s]*"+era+"("+yearPattern+")"+yearEnd,"g");
    for(const m of dateText.matchAll(named))addDate(m[1],month+1,m[2]);
  }
  const english=new RegExp("(?<!\\d)(\\d{1,2})\\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[.\\s]+("+yearPattern+")"+yearEnd,"gi");
  for(const m of dateText.matchAll(english))addDate(m[1],["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[2].toLowerCase())+1,m[3]);
  for(const m of dateText.matchAll(/(?<!\d)((?:19|20|25)\d{2})\s*[-/]\s*(\d{1,2})\s*[-/]\s*(\d{1,2})(?!\d)/g))addDate(m[3],Number(m[2]),m[1]);
  if(dates.size===1)result.date=dates.values().next().value;
  const time=text.match(/\b([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?:\s*:\s*[0-5]\d)?\b/);if(time)result.time=time[1].padStart(2,"0")+":"+time[2];
  const senderLabels=["ชื่อผู้โอน","ผู้โอนเงิน","ผู้โอน","โอนจาก","จากบัญชี","จาก","sender","from"];
  const receiverLabels=["ชื่อผู้รับโอน","ชื่อผู้รับ","ผู้รับโอน","ผู้รับเงิน","ผู้รับ","ไปยังบัญชี","ไปยัง","ถึง","receiver","recipient","to"];
  const referenceLabels=["หมายเลขอ้างอิง","เลขที่อ้างอิง","เลขอ้างอิงรายการ","เลขอ้างอิง","เลขที่ทำรายการ","หมายเลขรายการ","เลขที่รายการ","รหัสรายการ","รหัสอ้างอิง","transaction id","transaction ref","reference no","reference id","reference","transref"];
  const label=(words:string[])=>new RegExp("^(?:"+slipLabel(words)+")\\s*[:：]?\\s*(.*)$","i");
  const anyLabel=new RegExp("^(?:"+slipLabel([...senderLabels,...receiverLabels,...referenceLabels,"จำนวนเงิน","จำนวน","ยอดเงิน","ยอดโอน","ค่าธรรมเนียม","วันที่","เวลา","amount","total","fee","date","time"])+")","i");
  const isBank=(value:string)=>/^(?:ธนาคาร|กสิกรไทย|ไทยพาณิชย์|กรุงไทย|กรุงเทพ|กรุงศรี|ทหารไทย|ออมสิน|พร้อมเพย์|K[ -]?PLUS|KASIKORN|SCB|Krungthai|Bangkok Bank|PromptPay|ttb|bank\b)/i.test(value);
  const isName=(value:string)=>value.length>=2&&value.length<160&&/[a-zก-๙]/i.test(value)&&!anyLabel.test(value)&&!isBank(value)&&!/^[-xX*\d\s.,/():]+$/.test(value)&&!/^\d/.test(value);
  const party=(words:string[])=>{for(let i=0;i<lines.length;i++){const m=lines[i].match(label(words));if(!m)continue;const inline=m[1]?.trim();if(inline&&isName(inline))return inline;for(let j=i+1;j<Math.min(lines.length,i+5);j++){if(anyLabel.test(lines[j]))break;if(isName(lines[j]))return lines[j];}}return undefined;};
  result.sender=party(senderLabels);result.receiver=party(receiverLabels);
  // Honorifics provide a safe fallback for unlabeled bank layouts; never guess a party from a bank name.
  const names=lines.filter(value=>/^(?:นาย|นางสาว|นาง|น\.ส\.|Mr\.?\s|Mrs\.?\s|Ms\.?\s)/i.test(value)&&isName(value));
  const billPayment=/จ่าย\s*บิล|ชำระ\s*(?:บิล|เงิน)|bill\s*payment/i.test(text);
  if(names.length===2&&!billPayment){result.sender??=names[0];result.receiver??=names[1];}
  // Bill receipts often show one payer and a merchant, without From/To labels.
  if(billPayment){
    const cleanName=(value:string)=>value.replace(/[|¦]/g,"").replace(/\s+/g," ").trim();
    const merchantIndexes=lines.flatMap((line,index)=>/^(?:[0oO•●○◦]\s*)?(?:ร้านค้า|ร้าน|บริษัท|ห้างหุ้นส่วน)/.test(line)?[index]:[]);
    if(merchantIndexes.length===1){
      const index=merchantIndexes[0];
      let merchant=cleanName(lines[index].replace(/^[0oO•●○◦]\s*/,""));
      for(let j=index+1;j<Math.min(lines.length,index+3)&&merchant.split("(").length>merchant.split(")").length;j++){
        const continuation=cleanName(lines[j]);if(!isName(continuation))break;merchant+=" "+continuation;
      }
      if(!result.receiver){result.receiver=merchant;result.requiresReview=true;}
      const payers=names.filter(name=>lines.indexOf(name)<index);
      if(!result.sender&&payers.length===1){result.sender=cleanName(payers[0]);result.requiresReview=true;}
    }
  }
  const referenceLabel=new RegExp("^(?:"+slipLabel(referenceLabels)+")[\\s:：#|]*(.*)$","i");
  const scanInstruction=/^(?:สแกน(?:เพื่อตรวจสอบสลิป)?|ตรวจสอบสลิป|scan(?:\s+to\s+verify)?|verify\s+slip)$/i;
  for(let i=0;i<lines.length&&!result.reference;i++){
    const match=lines[i].match(referenceLabel);if(!match)continue;
    const block=[match[1],...lines.slice(i+1,i+7)];
    for(const line of block){
      const value=line.replace(/[|¦]/g,"").trim();
      if(!value||scanInstruction.test(value)||!/[A-Za-zก-๙0-9]/.test(value))continue;
      if(anyLabel.test(value))break;
      const compact=value.replace(/\s/g,"");
      if(!/^[A-Z0-9ก-๙-]{6,80}$/i.test(compact)||!/[0-9]/.test(compact))break;
      result.reference=compact;
      // Preserve unexpected Thai OCR glyphs instead of guessing replacement digits.
      if(/[ก-๙]/.test(compact))result.requiresReview=true;
      break;
    }
  }
  return result;
}

export function slipFieldCount(parsed:ParsedSlip){return [parsed.amount,parsed.date,parsed.time,parsed.sender,parsed.receiver,parsed.reference].filter(value=>value!==undefined&&value!=="").length;}

type SlipReading={text:string;confidence:number;parsed:ParsedSlip};
export function combineSlipReadings(first:SlipReading,second:SlipReading):SlipReading {
  const preferSecond=slipFieldCount(second.parsed)>slipFieldCount(first.parsed)||slipFieldCount(second.parsed)===slipFieldCount(first.parsed)&&second.confidence>first.confidence;
  const primary=preferSecond?second:first,fallback=preferSecond?first:second,parsed={...primary.parsed};
  let conflict=false;
  for(const key of ["amount","date","time","sender","receiver","reference"] as const){
    const a=primary.parsed[key],b=fallback.parsed[key];
    if(a===undefined||a===""){if(b!==undefined&&b!=="")Object.assign(parsed,{[key]:b});}
    else if(b!==undefined&&b!==""&&a!==b)conflict=true;
  }
  // Conflicting names or numbers must be reviewed before automatic saving.
  if(first.parsed.requiresReview||second.parsed.requiresReview)parsed.requiresReview=true;
  return {...primary,parsed,confidence:conflict||parsed.requiresReview?0:Math.min(first.confidence,second.confidence)};
}
