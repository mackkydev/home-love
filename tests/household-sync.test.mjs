import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const uid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [alice, bob, outsider, house, otherHouse, shopping, stock, extra] = [1, 2, 3, 4, 5, 6, 7, 8].map(uid);
const sql = name => readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8');

test('two members share create, edit, purchase and delete while stale and foreign writes are rejected', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key);
      create schema storage;
      create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(bucket_id text, name text);
      create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1, '/')$$;
      create function auth.uid() returns uuid language sql stable as
        $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
      create publication supabase_realtime;
    `);
    await db.exec((await sql('20261010000000_initial.sql')).replace('create extension if not exists pgcrypto;', ''));
    await db.exec('grant select, insert, update, delete on all tables in schema public to authenticated');
    await db.exec(await sql('20261208042321_household_realtime_sync.sql'));
    await db.query('insert into auth.users values ($1), ($2), ($3)', [alice, bob, outsider]);
    await db.query('insert into public.households(id, created_by) values ($1, $2), ($3, $4)', [house, alice, otherHouse, outsider]);
    await db.query("insert into public.household_members(household_id,user_id,role) values ($1,$2,'owner'),($1,$3,'member'),($4,$5,'owner')", [house, alice, bob, otherHouse, outsider]);

    const as = async user => {
      await db.exec('set role authenticated');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
    };
    const change = (id, before, after) => ({ id, before, after });
    const save = (entries, categories = [], target = house) =>
      db.query('select public.save_household_changes($1,$2::jsonb,$3::jsonb)', [target, JSON.stringify(entries), JSON.stringify(categories)]);
    const read = async () => (await db.query('select data from public.entries where household_id=$1 order by id', [house])).rows.map(row => row.data);
    const signal = async () => (await db.query('select revision from public.household_sync where household_id=$1', [house])).rows[0]?.revision;
    const item = { id: shopping, kind: 'shopping', shopping: { quantity: 1 } };
    const edited = { ...item, name: 'Rice' };
    const bought = { ...edited, shopping: { quantity: 1, completedAt: '2026-12-08' } };
    const stocked = { id: stock, kind: 'item', purchases: [{ quantity: 1 }] };
    const category = { name: 'Groceries', icon: 'cart', color: 'green' };

    await as(alice);
    await save([change(shopping, null, item)], [{ name: category.name, before: null, after: category }]);
    const afterCreate = await signal();
    await as(bob);
    assert.deepEqual(await read(), [item]);
    await save([change(shopping, item, edited)]);
    await as(alice);
    assert.deepEqual(await read(), [edited]);
    assert.ok(await signal() > afterCreate);

    await save([change(shopping, edited, bought), change(stock, null, stocked)]);
    const afterPurchase = await signal();
    await save([change(shopping, edited, bought), change(stock, null, stocked)]);
    assert.equal(await signal(), afterPurchase);
    await as(bob);
    assert.deepEqual((await read()).filter(record => record.kind === 'shopping' && !record.shopping.completedAt), []);
    assert.deepEqual(await read(), [bought, stocked]);
    await assert.rejects(save([change(stock, stocked, null), change(extra, { id: extra }, { id: extra, name: 'stale' })]), /HOUSEHOLD_SYNC_CONFLICT/);
    assert.deepEqual(await read(), [bought, stocked]);
    assert.equal(await signal(), afterPurchase);
    await assert.rejects(save([change(shopping, edited, { ...bought, buyer: 'Bob' })]), /HOUSEHOLD_SYNC_CONFLICT/);
    await save([change(shopping, bought, null)], [{ name: category.name, before: category, after: null }]);
    assert.ok(await signal() > afterPurchase);
    await as(alice);
    assert.deepEqual(await read(), [stocked]);
    assert.equal((await db.query('select name from public.household_categories')).rows.length, 0);
    await save([change(extra, null, { id: extra, transfer: { reference: 'AB 123' } })]);
    await as(bob);
    await assert.rejects(save([change(shopping, null, { id: shopping, transfer: { reference: 'ab123' } })]), /HOUSEHOLD_DUPLICATE_TRANSFER/);

    await as(outsider);
    assert.deepEqual(await read(), []);
    assert.equal(await signal(), undefined);
    await assert.rejects(save([change(stock, stocked, null)]), /Household access denied/);
    await assert.rejects(db.query('insert into public.household_sync(household_id) values ($1)', [otherHouse]), /permission denied/);
    await db.exec('reset role');
    assert.deepEqual((await db.query("select tablename from pg_publication_tables where pubname='supabase_realtime'")).rows, [{ tablename: 'household_sync' }]);
    await db.query('delete from public.households where id = $1', [house]);
  } finally {
    await db.close();
  }
});
