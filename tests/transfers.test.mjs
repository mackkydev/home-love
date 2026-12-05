import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {parseSlipText,transferDuplicate,withinDateRange,validTransferDate,combineSlipReadings}=loadTs('src/lib/transfers.ts',{});
test('slips provide amount, Buddhist date, time, parties and transfer reference',()=>{
  const result=parseSlipText('โอนเงินสำเร็จ\nจำนวนเงิน 1,250.75 บาท\n4 ธ.ค. 2569 14:25\nผู้โอน: ทดสอบ ผู้โอน\nผู้รับ: ทดสอบ ผู้รับ\nเลขอ้างอิง ABC123456789');
  assert.deepEqual(result,{amount:1250.75,date:'2026-12-04',time:'14:25',sender:'ทดสอบ ผู้โอน',receiver:'ทดสอบ ผู้รับ',reference:'ABC123456789'});
});
test('uncertain OCR never invents missing fields or accepts an invalid date',()=>{
  assert.deepEqual(parseSlipText('ข้อความอ่านไม่ชัด'),{sender:undefined,receiver:undefined});
  assert.equal(parseSlipText('amount THB 20.00\n31/02/2569').date,undefined);
  assert.equal(parseSlipText('04/12/26\nTHB 50.00').date,'2026-12-04');
  assert.equal(parseSlipText('2026-12-04\n฿ 50.00').date,'2026-12-04');
});
test('references and file hashes prevent duplicates but allow editing the same record',()=>{
  const existing=[{id:'a',transfer:{reference:'AB 123456',slipHash:'one'}}];
  assert.equal(transferDuplicate(existing,{id:'b',transfer:{reference:'ab123456'}})?.id,'a');
  assert.equal(transferDuplicate(existing,{id:'b',transfer:{slipHash:'one'}})?.id,'a');
  assert.equal(transferDuplicate(existing,{id:'a',transfer:{reference:'AB123456',slipHash:'one'}}),undefined);
  assert.equal(transferDuplicate(existing,{id:'b',transfer:{reference:'OTHER000'}}),undefined);
});
test('date filters include both endpoints and work with one open endpoint',()=>{
  assert.equal(withinDateRange('2026-12-04','2026-12-04','2026-12-06'),true);
  assert.equal(withinDateRange('2026-12-06','2026-12-04','2026-12-06'),true);
  assert.equal(withinDateRange('2026-12-03','2026-12-04',''),false);
  assert.equal(validTransferDate('2026-02-29'),false);
});

test('bank-style multiline labels fill fields and do not mistake fees or bank names for parties',()=>{
  const slip='โอนเงินสำเร็จ\n4 ธ. ค. 69 19 : 42 : 10\nจาก\nธนาคารกสิกรไทย\nนาย ทดสอบ ต้นทาง\nxxx-x-12345-x\nไปยัง\nกรุงไทย\nนางสาว ทดสอบ ปลายทาง\nจำนวนเงิน\n1,250.75 บาท\nค่าธรรมเนียม\n0.00 บาท\nเลขที่ทำรายการ\n20261204ABC123456';
  assert.deepEqual(parseSlipText(slip),{amount:1250.75,date:'2026-12-04',time:'19:42',sender:'นาย ทดสอบ ต้นทาง',receiver:'นางสาว ทดสอบ ปลายทาง',reference:'20261204ABC123456'});
});

test('unlabeled bank layouts, full month names and spaced OCR labels are recognized',()=>{
  const result=parseSlipText('โอนสำเร็จ\n04 ธันวาคม 2569\nนาย ตัวอย่าง ต้นทาง\nนางสาว ตัวอย่าง ปลายทาง\n500.00\nจํา น ว น เ งิ น\n500.00 บาท\nเลขที่อ้างอิง: AB 1234 5678');
  assert.equal(result.amount,500);assert.equal(result.date,'2026-12-04');assert.equal(result.sender,'นาย ตัวอย่าง ต้นทาง');assert.equal(result.receiver,'นางสาว ตัวอย่าง ปลายทาง');assert.equal(result.reference,'AB12345678');
  assert.equal(parseSlipText('4 December 2026\nAmount 250 บาท').date,'2026-12-04');
  assert.equal(parseSlipText('4 December 2026\nAmount 250 บาท').amount,250);
  assert.equal(parseSlipText('1250.00\n50.00').amount,undefined);
});

test('English labels do not match prefixes or consume metadata as party names',()=>{
  const parsed=parseSlipText('Total: 500.00 THB\nFrom\nAmount: 500.00\nTo\nReference: ABC123456');
  assert.equal(parsed.sender,undefined);
  assert.equal(parsed.receiver,undefined);
  assert.equal(parseSlipText('Today\nTotal 500.00 THB').receiver,undefined);
});

test('a fee on a following line never replaces a missing or integer transfer amount',()=>{
  assert.equal(parseSlipText('จำนวนเงิน\nค่าธรรมเนียม\n25.00 บาท').amount,undefined);
  assert.equal(parseSlipText('จำนวนเงิน 500 บาท\nค่าธรรมเนียม\n25.00 บาท').amount,500);
});

test('reference reading stops at another field when the reference is missing',()=>{
  assert.equal(parseSlipText('Reference\nAmount 500 THB').reference,undefined);
  assert.equal(parseSlipText('เลขอ้างอิง\nจำนวนเงิน 500 บาท').reference,undefined);
});

test('conflicting OCR passes require review even if both confidence scores are high',()=>{
  const first={text:'first',confidence:95,parsed:{amount:500,sender:'นาย ทดสอบ ต้นทาง'}};
  const second={text:'second',confidence:96,parsed:{amount:500,sender:'นาย ทดสอบ คนอื่น',receiver:'นางสาว ทดสอบ ปลายทาง'}};
  const result=combineSlipReadings(first,second);
  assert.equal(result.confidence,0);
  assert.equal(result.parsed.sender,second.parsed.sender);
  assert.equal(result.parsed.receiver,second.parsed.receiver);
});

test('compatible OCR passes fill missing fields while keeping conservative confidence',()=>{
  const first={text:'first',confidence:90,parsed:{amount:500,date:'2026-12-04',sender:'นาย ทดสอบ'}};
  const second={text:'second',confidence:85,parsed:{amount:500,receiver:'ผู้รับ ทดสอบ',reference:'ABC123456'}};
  const result=combineSlipReadings(first,second);
  assert.equal(result.confidence,85);
  assert.deepEqual(result.parsed,{amount:500,date:'2026-12-04',sender:'นาย ทดสอบ',receiver:'ผู้รับ ทดสอบ',reference:'ABC123456'});
});

// Synthetic names and numbers preserve the reported OCR layout without storing a real slip.
const billText=`จ่ายบิลสําเร็จ
I<+
3 ธ.ค. 69 07:44 น.
นาย ตัวอย่าง ก
ธ.กสิกรไทย
ง/
XXX-X-X0000-x
๐ ร้านค้าตัวอย่าง (ร้านกาแฟ | |
โบราน)
09999999999999999999
เพห61
จํานวน:
25.00 un
ง
=
[=]
ค่าธรรมเนียม:
0.00 บาท ก
[=]:
-—
เลขที่รายการ::
สแกน
09999999999999เ12345 |
ตรวจสอบสลิป`;

test('bill payments map the single payer and wrapped merchant name into their fields',()=>{
  const parsed=parseSlipText(billText);
  assert.equal(parsed.sender,'นาย ตัวอย่าง ก');
  assert.equal(parsed.receiver,'ร้านค้าตัวอย่าง (ร้านกาแฟ โบราน)');
  assert.equal(parsed.amount,25);
  assert.equal(parsed.date,'2026-12-03');
  assert.equal(parsed.time,'07:44');
});

test('reference blocks skip scan instructions and punctuation without truncating OCR characters',()=>{
  const parsed=parseSlipText(billText);
  assert.equal(parsed.reference,'09999999999999เ12345');
  assert.equal(parsed.requiresReview,true);
  assert.equal(parseSlipText('เลขที่รายการ::\nสแกน\nABC123456789 |\nตรวจสอบสลิป').reference,'ABC123456789');
  assert.equal(parseSlipText('เลขอ้างอิง\nสแกน\nค่าธรรมเนียม\n25.00 บาท\n1234567890').reference,undefined);
});

test('bill fallback does not guess roles from an unrelated single name or ambiguous payers',()=>{
  assert.equal(parseSlipText('นาย ตัวอย่าง ก\nธ.กสิกรไทย').sender,undefined);
  assert.equal(parseSlipText('จ่ายบิลสำเร็จ\nนาย ตัวอย่าง ก\nนาย ตัวอย่าง ข\nร้านค้าตัวอย่าง').sender,undefined);
  const parsed=parseSlipText('จ่ายบิลสำเร็จ\nผู้โอน: ผู้จ่ายที่ระบุ\nผู้รับ: ร้านที่ระบุ\nนาย ตัวอย่าง ก\nร้านค้าตัวอย่าง');
  assert.equal(parsed.sender,'ผู้จ่ายที่ระบุ');assert.equal(parsed.receiver,'ร้านที่ระบุ');
});

test('review flags survive combining OCR passes and prevent a confident result',()=>{
  const reading={text:'bill',confidence:98,parsed:parseSlipText(billText)};
  const combined=combineSlipReadings(reading,{...reading,confidence:96});
  assert.equal(combined.parsed.requiresReview,true);
  assert.equal(combined.confidence,0);
});

test('Thai slip dates tolerate spaced years, era labels, Unicode dots and line breaks',()=>{
  for(const text of ['4 ธ.ค. 6 9 07:46 น.','4 ธ.ค. 2 5 6 9','4 ธ.ค.\n25 69\n07:46','4 ธันวาคม พ.ศ. 2569','๔ ธ.ค. พ . ศ . ๖ ๙','4 ธ,ค, 69','4 ธ。ค。69','04／12／2569','4 ธ.ค. ๒๕๖๙','4 December 20 26']){
    assert.equal(parseSlipText(text).date,'2026-12-04',text);
  }
});

test('dates never consume the clock as part of a year or borrow a missing year',()=>{
  assert.equal(parseSlipText('4 ธ.ค. 25 07:46').date,'2025-12-04');
  for(const text of ['4 ธ.ค.','4 ธ.ค. 07:46','4 ธ.ค. 256','31 เม.ย. 2569','29 ก.พ. 2569','2026120407460012345'])assert.equal(parseSlipText(text).date,undefined,text);
  assert.equal(parseSlipText('29 ก.พ. 2567').date,'2024-02-29');
});

test('multiple different dates remain unresolved, while repeated readings of one date agree',()=>{
  assert.equal(parseSlipText('4 ธ.ค. 69\n5 ธ.ค. 69').date,undefined);
  assert.equal(parseSlipText('4 ธ.ค. 69\n04/12/2569').date,'2026-12-04');
});
