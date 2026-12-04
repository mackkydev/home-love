import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const options = loadTs('src/lib/dropdown-options.ts',{});
const { categoryDeletionState } = loadTs('src/lib/custom-categories.ts',{'./dropdown-options':options});

test('only empty custom categories can be deleted', () => {
  const categories=[{name:'สัตว์เลี้ยง'}];
  assert.deepEqual(categoryDeletionState(categories,[],'สัตว์เลี้ยง'),{isCustom:true,count:0,canDelete:true});
  assert.equal(categoryDeletionState(categories,[],'ยาและสุขภาพ').canDelete,false);
  assert.equal(categoryDeletionState(categories,[{category:'สัตว์เลี้ยง'}],'สัตว์เลี้ยง').canDelete,false);
  assert.equal(categoryDeletionState(categories,[{category:'เอกสาร'}],'สัตว์เลี้ยง').canDelete,true);
});

test('all records and shopping references must be removed before their custom category', () => {
  const categories=[{name:'Pet care'}];
  const records=[{category:'  PET care  '},{category:'รายการที่ต้องซื้อ',shopping:{targetCategory:'Pet care'}},{category:'อื่น ๆ'}];
  assert.deepEqual(categoryDeletionState(categories,records,'pet care'),{isCustom:true,count:2,canDelete:false});
  assert.equal(categoryDeletionState(categories,records.slice(1),'Pet care').canDelete,false);
  assert.equal(categoryDeletionState(categories,records.slice(2),'Pet care').canDelete,true);
  assert.equal(records.length,3);
});
