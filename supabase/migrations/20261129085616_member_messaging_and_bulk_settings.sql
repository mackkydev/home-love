-- Apply after admin_accounts_quotas. All writes go through validated RPCs.
create table public.contact_threads (
 id uuid primary key default gen_random_uuid(), member_id uuid not null references auth.users(id) on delete cascade,
 subject text not null check(length(subject) between 1 and 160), updated_at timestamptz not null default now()
);
create index contact_threads_member on public.contact_threads(member_id,updated_at desc);
create table public.contact_messages (
 id uuid primary key default gen_random_uuid(), thread_id uuid not null references public.contact_threads(id) on delete cascade,
 sender_id uuid not null references auth.users(id), body text not null check(length(body) between 1 and 4000), created_at timestamptz not null default now()
);
create index contact_messages_thread on public.contact_messages(thread_id,created_at);
create table public.member_notifications (
 id uuid primary key default gen_random_uuid(), recipient_id uuid not null references auth.users(id) on delete cascade,
 sender_id uuid not null references auth.users(id), title text not null check(length(title) between 1 and 160),
 body text not null check(length(body) between 1 and 4000), kind text not null check(kind in ('message','update','contact')),
 thread_id uuid references public.contact_threads(id) on delete cascade, created_at timestamptz not null default now(), read_at timestamptz, dismissed_at timestamptz
);
create index member_notifications_inbox on public.member_notifications(recipient_id,created_at desc);
create index member_notifications_pending on public.member_notifications(created_at) where read_at is null;
create table public.member_push_deliveries (
 notice_id uuid not null references public.member_notifications(id) on delete cascade,
 endpoint text not null references public.push_subscriptions(endpoint) on delete cascade,
 claimed_at timestamptz not null default now(), sent_at timestamptz,
 primary key(notice_id,endpoint)
);
alter table public.contact_threads enable row level security;
alter table public.contact_messages enable row level security;
alter table public.member_notifications enable row level security;
alter table public.member_push_deliveries enable row level security;
revoke all on public.contact_threads,public.contact_messages,public.member_notifications,public.member_push_deliveries from anon,authenticated;
grant select on public.contact_threads,public.contact_messages,public.member_notifications to authenticated;
grant all on public.contact_threads,public.contact_messages,public.member_notifications,public.member_push_deliveries to service_role;
create policy contact_threads_read on public.contact_threads for select to authenticated using (public.is_account_enabled() and (member_id=(select auth.uid()) or public.is_app_admin()));
create policy contact_messages_read on public.contact_messages for select to authenticated using (exists(select 1 from public.contact_threads t where t.id=thread_id));
create policy member_notifications_read on public.member_notifications for select to authenticated using (recipient_id=(select auth.uid()) and public.is_account_enabled());

create function public.read_member_notice(notice_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_account_enabled() then raise exception 'ACCOUNT_DISABLED'; end if;
 update public.member_notifications set read_at=coalesce(read_at,now()) where id=notice_id and recipient_id=auth.uid();
 if not found then raise exception 'NOTIFICATION_NOT_FOUND'; end if;
end; $$;
create function public.dismiss_member_notices() returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_account_enabled() then raise exception 'ACCOUNT_DISABLED'; end if;
 update public.member_notifications set dismissed_at=now() where recipient_id=auth.uid() and read_at is not null and dismissed_at is null;
end; $$;

create function public.send_contact_message(thread_id uuid, subject text, body text) returns jsonb language plpgsql security definer set search_path='' as $$
declare thread public.contact_threads; message_id uuid; notice_ids jsonb;
begin
 if not public.is_account_enabled() then raise exception 'ACCOUNT_DISABLED'; end if;
 if length(trim(body)) not between 1 and 4000 then raise exception 'INVALID_MESSAGE'; end if;
 perform pg_advisory_xact_lock(hashtextextended('contact:'||auth.uid()::text,0));
 if (select count(*) from public.contact_messages where sender_id=auth.uid() and created_at>now()-interval '1 minute')>=10 then raise exception 'MESSAGE_RATE_LIMIT'; end if;
 if thread_id is null then
  if length(trim(subject)) not between 1 and 160 then raise exception 'INVALID_SUBJECT'; end if;
  if not exists(select 1 from public.app_admins a left join public.user_access u on u.user_id=a.user_id where coalesce(u.enabled,true) and a.user_id<>auth.uid()) then raise exception 'NO_ADMIN_AVAILABLE'; end if;
  insert into public.contact_threads(member_id,subject) values(auth.uid(),trim(subject)) returning * into thread;
 else
  select * into thread from public.contact_threads t where t.id=thread_id for update;
  if not found or (thread.member_id<>auth.uid() and not public.is_app_admin()) then raise exception 'CONTACT_ACCESS_DENIED'; end if;
 end if;
 insert into public.contact_messages(thread_id,sender_id,body) values(thread.id,auth.uid(),trim(body)) returning id into message_id;
 update public.contact_threads t set updated_at=clock_timestamp() where t.id=thread.id;
 if thread.member_id=auth.uid() then
  with inserted as (
   insert into public.member_notifications(recipient_id,sender_id,title,body,kind,thread_id)
   select a.user_id,auth.uid(),thread.subject,trim(body),'contact',thread.id from public.app_admins a left join public.user_access u on u.user_id=a.user_id where coalesce(u.enabled,true) and a.user_id<>auth.uid() returning id
  ) select coalesce(jsonb_agg(id),'[]') into notice_ids from inserted;
 else
  insert into public.member_notifications(recipient_id,sender_id,title,body,kind,thread_id) values(thread.member_id,auth.uid(),thread.subject,trim(body),'contact',thread.id) returning jsonb_build_array(id) into notice_ids;
 end if;
 return jsonb_build_object('threadId',thread.id,'ids',notice_ids,'count',jsonb_array_length(notice_ids));
end; $$;

create function public.admin_send_announcement(target_users uuid[], all_users boolean, title text, body text, kind text default 'message') returns jsonb language plpgsql security definer set search_path='' as $$
declare notice_ids jsonb;
begin
 perform private.require_admin();
 if length(trim(title)) not between 1 and 160 or length(trim(body)) not between 1 and 4000 or kind not in ('message','update') or kind is null then raise exception 'INVALID_MESSAGE'; end if;
 if all_users is not true and coalesce(cardinality(target_users),0)=0 then raise exception 'SELECT_RECIPIENTS'; end if;
 perform pg_advisory_xact_lock(hashtextextended('announce:'||auth.uid()::text,0));
 if exists(select 1 from public.admin_audit_log where actor_id=auth.uid() and action='announcement' and created_at>now()-interval '5 seconds') then raise exception 'MESSAGE_RATE_LIMIT'; end if;
 with inserted as (
  insert into public.member_notifications(recipient_id,sender_id,title,body,kind)
  select u.id,auth.uid(),trim(title),trim(body),kind from auth.users u left join public.user_access a on a.user_id=u.id
  where coalesce(a.enabled,true) and (all_users is true or u.id=any(target_users)) returning id
 ) select coalesce(jsonb_agg(id),'[]') into notice_ids from inserted;
 insert into public.admin_audit_log(actor_id,action,details) values(auth.uid(),'announcement',jsonb_build_object('count',jsonb_array_length(notice_ids),'kind',kind));
 return jsonb_build_object('ids',notice_ids,'count',jsonb_array_length(notice_ids));
end; $$;

create function public.admin_bulk_settings(target_users uuid[], target_houses uuid[], all_targets boolean, target_kind text, settings jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare u record; h record; affected integer:=0; merged jsonb;
begin
 perform private.require_admin();
 if target_kind not in ('users','houses') or target_kind is null then raise exception 'INVALID_SETTINGS'; end if;
 if settings is null or settings='{}'::jsonb or jsonb_typeof(settings)<>'object' then raise exception 'INVALID_SETTINGS'; end if;
 if exists(select 1 from jsonb_object_keys(settings) k where k not in ('enabled','reason','max_households','max_storage_bytes','max_file_bytes','max_entries','max_members','uploads_enabled','plan_key','subscription_status','expires_at')) then raise exception 'INVALID_SETTINGS'; end if;
 if all_targets is not true and ((target_kind='users' and coalesce(cardinality(target_users),0)=0) or (target_kind='houses' and coalesce(cardinality(target_houses),0)=0)) then raise exception 'SELECT_RECIPIENTS'; end if;
 if target_kind='users' then
  for u in select a.id,coalesce(s.enabled,true) enabled,coalesce(s.max_households,3) max_households,coalesce(s.reason,'') reason from auth.users a left join public.user_access s on s.user_id=a.id where all_targets is true or a.id=any(target_users) order by a.id loop
   -- Skip the acting administrator in a bulk lock, retaining a working administrator.
   if settings ? 'enabled' and (settings->>'enabled')::boolean=false and u.id=auth.uid() then continue; end if;
   perform public.admin_set_user_access(u.id,coalesce((settings->>'enabled')::boolean,u.enabled),coalesce((settings->>'max_households')::integer,u.max_households),coalesce(settings->>'reason',u.reason));
   affected:=affected+1;
  end loop;
 end if;
 if settings ?| array['max_storage_bytes','max_file_bytes','max_entries','max_members','uploads_enabled','plan_key','subscription_status','expires_at'] or target_kind='houses' then
  for h in select l.*,a.name from public.household_limits l join public.households a on a.id=l.household_id where
   (target_kind='houses' and (all_targets is true or l.household_id=any(target_houses))) or
   (target_kind='users' and exists(select 1 from public.household_members m where m.household_id=l.household_id and m.role='owner' and (all_targets is true or m.user_id=any(target_users)))) order by l.household_id loop
   merged:=jsonb_build_object('name',h.name,'enabled',h.enabled,'plan_key',h.plan_key,'subscription_status',h.subscription_status,'expires_at',h.expires_at,'uploads_enabled',h.uploads_enabled,'max_storage_bytes',h.max_storage_bytes,'max_file_bytes',h.max_file_bytes,'max_entries',h.max_entries,'max_members',h.max_members);
   merged:=merged || (settings - array['reason','max_households']);
   if target_kind='users' then merged:=jsonb_set(merged,'{enabled}',to_jsonb(h.enabled)); end if;
   perform public.admin_save_household(h.household_id,merged);
   if target_kind='houses' then affected:=affected+1; end if;
  end loop;
 end if;
 return affected;
end; $$;

revoke all on function public.read_member_notice(uuid),public.dismiss_member_notices(),public.send_contact_message(uuid,text,text),public.admin_send_announcement(uuid[],boolean,text,text,text),public.admin_bulk_settings(uuid[],uuid[],boolean,text,jsonb) from public,anon;
grant execute on function public.read_member_notice(uuid),public.dismiss_member_notices(),public.send_contact_message(uuid,text,text),public.admin_send_announcement(uuid[],boolean,text,text,text),public.admin_bulk_settings(uuid[],uuid[],boolean,text,jsonb) to authenticated;

create function public.pending_member_push() returns setof public.member_notifications language sql security invoker set search_path='' as $$
 select n.* from public.member_notifications n
 where n.read_at is null and n.dismissed_at is null
 and not exists(select 1 from public.user_access a where a.user_id=n.recipient_id and not a.enabled)
 and exists(select 1 from public.push_subscriptions s where s.user_id=n.recipient_id and not exists(
  select 1 from public.member_push_deliveries d where d.notice_id=n.id and d.endpoint=s.endpoint and (d.sent_at is not null or d.claimed_at>now()-interval '2 minutes')
 )) order by n.created_at limit 500;
$$;
revoke all on function public.pending_member_push() from public,anon,authenticated;
grant execute on function public.pending_member_push() to service_role;
