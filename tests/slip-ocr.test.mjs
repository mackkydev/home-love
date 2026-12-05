import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const transfers=loadTs('src/lib/transfers.ts',{});

function reader(text){
  const calls={recognized:0,terminated:0};
  const modes=[],recognizedModes=[];
  const worker={setParameters:async()=>{},recognize:async image=>{recognizedModes.push(image.mode);const output=Array.isArray(text)?text[Math.min(calls.recognized,text.length-1)]:text;calls.recognized++;return {data:{text:output,confidence:98}};},terminate:async()=>{calls.terminated++;}};
  const {readSlip}=loadTs('src/lib/slip-ocr.ts',{'./transfers':transfers,'./slip-image':{prepareSlipImage:async(_file,mode)=>{modes.push(mode);return {mode};}}},{window:{Tesseract:{createWorker:async()=>worker}},DOMException});
  return {calls,readSlip,modes,recognizedModes};
}

test('high OCR confidence cannot bypass review for an unexpected reference character',async()=>{
  const {readSlip,calls}=reader('4 ธ.ค. 2569 07:44\nจำนวนเงิน 25.00 บาท\nผู้โอน: นาย ตัวอย่าง ก\nผู้รับ: ร้านตัวอย่าง\nเลขที่รายการ::\nสแกน\n09999999999999เ12345 |');
  const result=await readSlip({},()=>{},new AbortController().signal);
  assert.equal(transfers.slipFieldCount(result.parsed),6);
  assert.equal(result.parsed.reference,'09999999999999เ12345');
  assert.equal(result.parsed.requiresReview,true);
  assert.equal(result.confidence,0);
  assert.deepEqual(calls,{recognized:2,terminated:1});
});

test('a complete labeled slip keeps the single-pass path',async()=>{
  const {readSlip,calls,modes}=reader('4 ธ.ค. 2569 07:44\nจำนวนเงิน 25.00 บาท\nผู้โอน: นาย ตัวอย่าง ก\nผู้รับ: ร้านตัวอย่าง\nเลขอ้างอิง: ABC123456789');
  const result=await readSlip({},()=>{},new AbortController().signal);
  assert.equal(transfers.slipFieldCount(result.parsed),6);
  assert.equal(result.confidence,98);
  assert.deepEqual(calls,{recognized:1,terminated:1});
  assert.deepEqual(modes,['background']);
});

test('incomplete cleaned images retry grayscale and combine the missing fields',async()=>{
  const {readSlip,modes,recognizedModes}=reader(['4 ธ.ค. 2569 07:44\nจำนวนเงิน 25.00 บาท\nผู้โอน: นาย ตัวอย่าง ก\nผู้รับ: ร้านตัวอย่าง','4 ธ.ค. 2569 07:44\nจำนวนเงิน 25.00 บาท\nเลขอ้างอิง: ABC123456789']);
  const result=await readSlip({},()=>{},new AbortController().signal);
  assert.equal(transfers.slipFieldCount(result.parsed),6);
  assert.equal(result.parsed.sender,'นาย ตัวอย่าง ก');
  assert.equal(result.parsed.reference,'ABC123456789');
  assert.deepEqual(modes,['background','contrast']);
  assert.deepEqual(recognizedModes,modes);
});
