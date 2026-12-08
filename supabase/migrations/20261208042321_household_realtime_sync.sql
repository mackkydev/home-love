-- Publish a household-scoped invalidation, including for physical deletes.
create table public.household_sync (
  household_id uuid primary key references public.households(id) on delete cascade,
  revision bigint not null default 1
);
alter table public.household_sync enable row level security;
revoke all on public.household_sync from public, anon, authenticated;
grant select on public.household_sync to authenticated;
create policy household_sync_read on public.household_sync for select to authenticated
  using (public.is_household_member(household_id));

create function public.invalidate_household_sync()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  for target in select distinct id from unnest(array[
    case when tg_op <> 'INSERT' then old.household_id end,
    case when tg_op <> 'DELETE' then new.household_id end
  ]) as ids(id) where id is not null order by id
  loop
    -- A cascading household deletion needs no invalidation.
    insert into public.household_sync(household_id)
      select id from public.households where id = target
      on conflict (household_id) do update set revision = household_sync.revision + 1;
  end loop;
  return null;
end;
$$;
revoke execute on function public.invalidate_household_sync() from public, anon, authenticated;

create trigger entries_household_sync after insert or update or delete on public.entries
  for each row execute function public.invalidate_household_sync();
create trigger categories_household_sync after insert or update or delete on public.household_categories
  for each row execute function public.invalidate_household_sync();
alter publication supabase_realtime add table public.household_sync;

-- Apply a purchase (and its stock/history changes) as one transaction.
-- Compare jsonb on the server so key order never turns a read into a write.
create function public.save_household_changes(target_household uuid, entry_changes jsonb, category_changes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  change record;
  current_value jsonb;
  transfer_ref text;
  slip_hash text;
begin
  if not public.is_household_member(target_household) then
    raise exception 'Household access denied' using errcode = '42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_household::text, 0));

  for change in select * from jsonb_to_recordset(entry_changes) as x(id uuid, before jsonb, after jsonb) order by id
  loop
    select data into current_value from public.entries
      where household_id = target_household and id = change.id for update;
    if current_value is not distinct from change.after then continue; end if;
    if current_value is distinct from change.before then
      raise exception 'HOUSEHOLD_SYNC_CONFLICT' using errcode = '40001';
    end if;
    if change.after ? 'transfer' then
      transfer_ref := nullif(lower(regexp_replace(change.after #>> '{transfer,reference}', '[[:space:]]', '', 'g')), '');
      slip_hash := nullif(change.after #>> '{transfer,slipHash}', '');
      if (transfer_ref is not null or slip_hash is not null) and exists (
        select 1 from public.entries
        where household_id = target_household and id <> change.id and data ? 'transfer'
          and (lower(regexp_replace(data #>> '{transfer,reference}', '[[:space:]]', '', 'g')) = transfer_ref
            or data #>> '{transfer,slipHash}' = slip_hash)
      ) then
        raise exception 'HOUSEHOLD_DUPLICATE_TRANSFER' using errcode = '23505';
      end if;
    end if;
    if change.after is null then
      delete from public.entries where household_id = target_household and id = change.id;
    elsif current_value is null then
      insert into public.entries(id, household_id, data) values (change.id, target_household, change.after);
    else
      update public.entries set data = change.after, updated_at = now()
        where household_id = target_household and id = change.id;
    end if;
  end loop;

  for change in select * from jsonb_to_recordset(category_changes) as x(name text, before jsonb, after jsonb) order by name
  loop
    select jsonb_build_object('name', name, 'icon', icon, 'color', color) into current_value
      from public.household_categories where household_id = target_household and name = change.name for update;
    if current_value is not distinct from change.after then continue; end if;
    if current_value is distinct from change.before then
      raise exception 'HOUSEHOLD_SYNC_CONFLICT' using errcode = '40001';
    end if;
    if change.after is null then
      delete from public.household_categories where household_id = target_household and name = change.name;
    elsif current_value is null then
      insert into public.household_categories(household_id, name, icon, color)
        values (target_household, change.name, change.after->>'icon', change.after->>'color');
    else
      update public.household_categories set icon = change.after->>'icon', color = change.after->>'color'
        where household_id = target_household and name = change.name;
    end if;
  end loop;
end;
$$;
revoke execute on function public.save_household_changes(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_household_changes(uuid, jsonb, jsonb) to authenticated;
