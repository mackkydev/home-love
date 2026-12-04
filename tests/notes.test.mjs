import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {filterNotes}=loadTs('src/lib/notes.ts',{});
test('notes search titles and details, combine with date and exclude other categories',()=>{
  const notes=[{category:'โน้ต',name:'พบช่าง',note:'ซ่อมประตู',date:'2026-12-05'},{category:'โน้ต',name:'ซื้อของ',note:'อาหารแมว',date:'2026-12-04'},{category:'เอกสาร',name:'ประตู',date:'2026-12-05'}];
  assert.equal(filterNotes(notes,'ประตู','2026-12-05').length,1);assert.equal(filterNotes(notes,'ประตู','2026-12-04').length,0);assert.equal(filterNotes(notes,'','')[0].name,'พบช่าง');assert.equal(filterNotes(notes,' ซื้อของ ','').length,1);
});
