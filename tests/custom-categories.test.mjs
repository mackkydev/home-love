import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
const options = loadTs('src/lib/dropdown-options.ts',{});
const { categoryDeletionState,renameCategoryRecords } = loadTs('src/lib/custom-categories.ts',{'./dropdown-options':options});

test('only empty custom categories can be deleted', () => {
  const categories=[{name:'สัตว์เลี้ยง'}];
  assert.deepEqual(categoryDeletionState(categories,[],'สัตว์เลี้ยง'),{isCustom:true,count:0,canDelete:true});
  assert.equal(categoryDeletionState(categories,[],'ยาและสุขภาพ').canDelete,false);
  assert.equal(categoryDeletionState(categories,[{category:'สัตว์เลี้ยง'}],'สัตว์เลี้ยง').canDelete,false);
  assert.equal(categoryDeletionState(categories,[{category:'เอกสาร'}],'สัตว์เลี้ยง').canDelete,true);
});

test('renaming a category retains its records and updates shopping references',()=>{
  const source=[{category:'Pet care',name:'Food'},{category:'รายการที่ต้องซื้อ',shopping:{targetCategory:'PET CARE',quantity:2}},{category:'อื่น ๆ'}];
  const result=renameCategoryRecords(source,'Pet care','สัตว์เลี้ยง');
  assert.equal(result[0].category,'สัตว์เลี้ยง');assert.equal(result[1].shopping.targetCategory,'สัตว์เลี้ยง');assert.equal(result[1].shopping.quantity,2);assert.equal(result[2].category,'อื่น ๆ');
  assert.equal(source[0].category,'Pet care');assert.equal(source[1].shopping.targetCategory,'PET CARE');
});

test('all records and shopping references must be removed before their custom category', () => {
  const categories=[{name:'Pet care'}];
  const records=[{category:'  PET care  '},{category:'รายการที่ต้องซื้อ',shopping:{targetCategory:'Pet care'}},{category:'อื่น ๆ'}];
  assert.deepEqual(categoryDeletionState(categories,records,'pet care'),{isCustom:true,count:2,canDelete:false});
  assert.equal(categoryDeletionState(categories,records.slice(1),'Pet care').canDelete,false);
  assert.equal(categoryDeletionState(categories,records.slice(2),'Pet care').canDelete,true);
  assert.equal(records.length,3);
});
