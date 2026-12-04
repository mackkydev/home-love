import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
test('private records stay in device storage scoped to an account and household',()=>{
  const storage=new Map();const keys=[];const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>{keys.push(key);storage.set(key,value);}};
  const window={addEventListener(){},removeEventListener(){},dispatchEvent(){}};
  const react={useCallback:callback=>callback,useSyncExternalStore:(_subscribe,getSnapshot)=>getSnapshot()};
  const {usePrivateTransfers}=loadTs('src/app/usePrivateTransfers.ts',{react},{localStorage,window});
  const record={id:'private-a',name:'Private slip',transfer:{visibility:'household',amount:100}};
  usePrivateTransfers('account-a:house-a').save(record);
  assert.equal(usePrivateTransfers('account-a:house-a').records[0].transfer.visibility,'private');
  assert.equal(usePrivateTransfers('account-b:house-a').records.length,0);
  assert.equal(usePrivateTransfers('account-a:house-b').records.length,0);
  assert.ok(keys.every(key=>key.startsWith('home-love-private-transfers-v1:')));
  usePrivateTransfers('account-a:house-a').remove('private-a');
  assert.equal(usePrivateTransfers('account-a:house-a').records.length,0);
});
test('a failed private write fails visibly instead of falling back to shared storage',()=>{
  const storage={getItem:()=>null,setItem:()=>{throw new Error('Quota exceeded');}};
  const {usePrivateTransfers}=loadTs('src/app/usePrivateTransfers.ts',{react:{useCallback:f=>f,useSyncExternalStore:(_s,g)=>g()}},{localStorage:storage,window:{dispatchEvent(){}}});
  assert.throws(()=>usePrivateTransfers('full').save({id:'x',transfer:{}}),/Quota/);
});
