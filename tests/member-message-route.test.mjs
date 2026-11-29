import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';
function setup({signedIn=true,rpcError=null,pushFails=false}={}) {
 const calls=[];
 const client={auth:{getUser:async()=>({data:{user:signedIn?{id:'member'}:null},error:null})},rpc:async(name,args)=>{calls.push([name,args]);return {data:rpcError?null:{ids:['authorized-notice'],threadId:'thread',count:1},error:rpcError};}};
 const route=loadTs('src/app/api/member-messages/route.ts',{
  '@supabase/supabase-js':{createClient:(url,key,options)=>{calls.push(['client',key,options]);return client;}},
  '@/lib/member-push':{dispatchMemberPush:async(db,ids)=>{calls.push(['push',ids]);if(pushFails)throw Error('offline');return {sent:1,failed:0,configured:true};}},
 },{process:{env:{NEXT_PUBLIC_SUPABASE_URL:'https://test.invalid',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SECRET_KEY:'server-only'}}});
 return {route,calls};
}
const request=(body,authorization='Bearer user-token')=>new Request('https://test.invalid/api/member-messages',{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json'},body:JSON.stringify(body)});
const input={action:'contact',args:{body:'Hello',thread_id:null,subject:'Help'}};
test('message endpoint verifies authentication before invoking any message RPC',async()=>{
 const {route,calls}=setup({signedIn:false});assert.equal((await route.POST(request(input))).status,401);assert.equal(calls.some(call=>call[0]==='send_contact_message'),false);
});
test('message RPC runs with caller JWT and push recipients come only from the RPC result',async()=>{
 const {route,calls}=setup();assert.equal((await route.POST(request({...input,args:{...input.args,recipient_id:'victim'}}))).status,200);
 assert.equal(calls[0][1],'public');assert.equal(calls[0][2].global.headers.Authorization,'Bearer user-token');
 assert.deepEqual(calls.find(call=>call[0]==='send_contact_message')[1],input.args);
 assert.deepEqual(calls.find(call=>call[0]==='push')[1],['authorized-notice']);
});
test('a saved message remains successful when push needs a scheduled retry',async()=>{
 const {route}=setup({pushFails:true});const response=await route.POST(request(input));assert.equal(response.status,200);assert.equal((await response.json()).pushPending,true);
});
test('failed recipient authorization never attempts a push',async()=>{
 const {route,calls}=setup({rpcError:{message:'ADMIN_REQUIRED'}});assert.equal((await route.POST(request({action:'announce',args:{title:'Title',body:'Body',all_users:true,target_users:[],kind:'update'}}))).status,400);assert.equal(calls.some(call=>call[0]==='push'),false);
});
