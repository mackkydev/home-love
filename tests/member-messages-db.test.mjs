import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const admin = '00000000-0000-4000-8000-000000000001';
const member = '00000000-0000-4000-8000-000000000002';
const other = '00000000-0000-4000-8000-000000000003';
const actor = async id => { await db.exec('reset role; set role authenticated'); await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]); };
const value = async (sql,args=[]) => Object.values((await db.query(sql,args)).rows[0])[0];
let thread, memberNotice, house;
before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create role supabase_auth_admin;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email varchar(255),raw_user_meta_data jsonb default '{}',created_at timestamptz default now(),last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth,storage to authenticated,anon,service_role;
    grant execute on function auth.uid() to authenticated,anon,service_role;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,created_at timestamptz default now());
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
    grant all on storage.objects to authenticated,service_role;`);
  for (const name of ['20261010000000_initial.sql','20261010010000_household_invites.sql','20261010020000_admin_signup_control.sql','20261010030000_signup_methods.sql','20261010040000_unique_default_household_names.sql','20261010_push_notifications.sql','20261011010000_household_member_management.sql','20261113000000_admin_accounts_quotas.sql']) {
    await db.exec((await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8')).replace('create extension if not exists pgcrypto;',''));
  }
  await db.exec('grant all on all tables in schema public to authenticated,service_role');
  await db.exec(await readFile(new URL('../supabase/migrations/20261129083417_member_messaging_and_bulk_settings.sql',import.meta.url),'utf8'));
  await db.query('insert into auth.users(id,email) values($1,$2),($3,$4),($5,$6)',[admin,'admin@test.invalid',member,'member@test.invalid',other,'other@test.invalid']);
  await db.query('insert into public.app_admins(user_id) values($1)',[admin]);
  await actor(member); house=await value('select public.ensure_personal_household()');
});
after(async()=>db.close());

test('members cannot bulk administer or send announcements',async()=>{
 await actor(member);
 await assert.rejects(db.query("select public.admin_bulk_settings($1,'{}',false,'users','{\"enabled\":false}')",[[other]]),/ADMIN_REQUIRED/);
 await assert.rejects(db.query("select public.admin_send_announcement($1,false,'Title','Body','message')",[[other]]),/ADMIN_REQUIRED/);
});
test('contact messages reach admins and stay private from other members',async()=>{
 await actor(member);
 const result=await value("select public.send_contact_message(null,'Help','Please help')"); thread=result.threadId;
 assert.equal(result.count,1);
 await actor(other);
 assert.equal((await db.query('select * from public.contact_threads')).rows.length,0);
 assert.equal((await db.query('select * from public.contact_messages')).rows.length,0);
 await assert.rejects(db.query("select public.send_contact_message($1,'','Impersonation')",[thread]),/CONTACT_ACCESS_DENIED/);
 await assert.rejects(db.query("insert into public.contact_messages(thread_id,sender_id,body) values($1,$2,'forged')",[thread,admin]),/permission denied/);
 await actor(admin);
 assert.equal((await db.query('select * from public.member_notifications')).rows.length,1);
 await db.query("select public.send_contact_message($1,'','Administrator reply')",[thread]);
 await actor(member);
 const notices=(await db.query('select * from public.member_notifications')).rows; assert.equal(notices.length,1); memberNotice=notices[0].id;
 assert.equal(notices[0].body,'Administrator reply'); assert.equal(notices[0].read_at,null);
});
test('only the recipient can read or dismiss notices and unread notices survive clearing',async()=>{
 await actor(other); await assert.rejects(db.query('select public.read_member_notice($1)',[memberNotice]),/NOTIFICATION_NOT_FOUND/);
 await actor(member); await db.query('select public.dismiss_member_notices()');
 assert.equal((await db.query('select dismissed_at from public.member_notifications')).rows[0].dismissed_at,null);
 await assert.rejects(db.query('update public.member_notifications set recipient_id=$1',[other]),/permission denied/);
 await db.query('select public.read_member_notice($1)',[memberNotice]); await db.query('select public.dismiss_member_notices()');
 assert.ok((await db.query('select dismissed_at from public.member_notifications')).rows[0].dismissed_at);
});
test('bulk locks selected members, skips acting admin, enforces RLS and restores access',async()=>{
 await actor(admin);
 assert.equal(await value("select public.admin_bulk_settings($1,'{}',false,'users','{\"enabled\":false,\"reason\":\"Paused\"}')",[[admin,member]]),1);
 await actor(member); assert.equal(await value('select public.is_account_enabled()'),false);
 assert.equal((await db.query('select * from public.contact_threads')).rows.length,0);
 await assert.rejects(db.query("select public.send_contact_message(null,'Help','Blocked')"),/ACCOUNT_DISABLED/);
 await actor(admin); await db.query("select public.admin_bulk_settings($1,'{}',false,'users','{\"enabled\":true}')",[[member]]);
 await actor(member); assert.equal(await value('select public.is_account_enabled()'),true);
});
test('member quotas apply to owned homes, preserve names, and invalid batches roll back',async()=>{
 await actor(admin);
 await db.query("select public.admin_bulk_settings($1,'{}',false,'users','{\"max_households\":7,\"max_entries\":25,\"max_storage_bytes\":5242880}')",[[member]]);
 await actor(member); const home=await value('select public.get_household_entitlements($1)',[house]); assert.equal(home.max_entries,25); assert.equal(home.max_storage_bytes,5242880);
 await actor(admin); await assert.rejects(db.query("select public.admin_bulk_settings($1,'{}',false,'users','{\"enabled\":false,\"max_members\":-1}')",[[member]]));
 await actor(member); assert.equal(await value('select public.is_account_enabled()'),true);
});
test('announcements target a chosen member and service-only pending queue requires unsent devices',async()=>{
 await actor(admin);
 const result=await value("select public.admin_send_announcement($1,false,'Update','New version','update')",[[member]]); assert.equal(result.count,1);
 await actor(other); assert.equal((await db.query("select * from public.member_notifications where kind='update'")).rows.length,0);
 await assert.rejects(db.query('select * from public.pending_member_push()'),/permission denied/);
 await actor(member); const notice=(await db.query("select * from public.member_notifications where kind='update'")).rows[0]; assert.equal(notice.title,'Update');
 await db.query("insert into public.push_subscriptions(endpoint,user_id,p256dh,auth_key) values('https://test.invalid/push',$1,'key','auth')",[member]);
 await db.exec('reset role; set role service_role');
 assert.equal((await db.query('select * from public.pending_member_push()')).rows.length,1);
 await db.query("insert into public.member_push_deliveries(notice_id,endpoint,sent_at) values($1,'https://test.invalid/push',now())",[notice.id]);
 assert.equal((await db.query('select * from public.pending_member_push()')).rows.length,0);
});
