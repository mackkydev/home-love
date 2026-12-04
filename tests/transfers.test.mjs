import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {parseSlipText,transferDuplicate,withinDateRange,validTransferDate}=loadTs('src/lib/transfers.ts',{});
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
