import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const lib = loadTs('src/lib/notification-inbox.ts', {});
const scope = { userId: 'user-a', householdId: 'house-a' };
function clientFor(pages = [], error = null) {
  const calls = [];
  const query = {};
  for (const name of ['select', 'eq', 'order', 'range', 'update', 'is', 'upsert']) {
    query[name] = (...args) => { calls.push([name, ...args]); return query; };
  }
  query.then = (resolve) => resolve({ data: pages.shift() ?? [], error });
  return { calls, from(name) { calls.push(['from', name]); return query; } };
}

test('read and dismissed markers stay separate; unread occurrences remain visible', () => {
  const keys = lib.inboxKeys([{ occurrence_key: 'read', dismissed_at: null }, { occurrence_key: 'gone', dismissed_at: '2026-11-29T00:00:00Z' }]);
  assert.deepEqual([...keys.read], ['read', 'gone']);
  assert.deepEqual([...keys.dismissed], ['gone']);
  assert.deepEqual(['unread', 'read', 'gone'].filter(key => !keys.dismissed.has(key)), ['unread', 'read']);
});

test('clearing only updates read markers scoped to current user and household', async () => {
  const client = clientFor();
  await lib.dismissReadNotifications(client, scope);
  assert.deepEqual(client.calls.filter(([name]) => name === 'eq'), [['eq', 'user_id', 'user-a'], ['eq', 'household_id', 'house-a']]);
  assert.deepEqual(client.calls.find(([name]) => name === 'is'), ['is', 'dismissed_at', null]);
  assert.ok(Date.parse(client.calls.find(([name]) => name === 'update')[1].dismissed_at));
  assert.equal(client.calls.some(([name]) => name === 'delete'), false);
});

test('read markers beyond the first 1000 survive reloads', async () => {
  const first = Array.from({ length: 1000 }, (_, i) => ({ occurrence_key: String(i), dismissed_at: '2026-11-29' }));
  const client = clientFor([first, [{ occurrence_key: 'old', dismissed_at: '2026-11-28' }]]);
  const rows = await lib.loadNotificationReads(client, scope);
  assert.equal(rows.length, 1001);
  assert.ok(lib.inboxKeys(rows).dismissed.has('old'));
  assert.deepEqual(client.calls.filter(([name]) => name === 'range'), [['range', 0, 999], ['range', 1000, 1999]]);
  assert.equal(client.calls.filter(([name, column]) => name === 'eq' && column === 'user_id').length, 2);
});

test('marking an existing dismissed occurrence read cannot restore it', async () => {
  const client = clientFor();
  await lib.saveNotificationReads(client, scope, ['one']);
  const [, rows, options] = client.calls.find(([name]) => name === 'upsert');
  assert.deepEqual(rows, [{ occurrence_key: 'one', user_id: 'user-a', household_id: 'house-a' }]);
  assert.equal(options.ignoreDuplicates, true);
  assert.equal('dismissed_at' in rows[0], false);
});

test('persistence failures reject instead of reporting success', async () => {
  for (const operation of [c => lib.loadNotificationReads(c, scope), c => lib.dismissReadNotifications(c, scope), c => lib.saveNotificationReads(c, scope, ['one'])]) {
    await assert.rejects(operation(clientFor([], new Error('offline'))), /offline/);
  }
});

function hookHarness(overrides = {}) {
  const slots = [], pending = [], events = {}, messages = [];
  let index = 0, args = ['user-a', 'house-a', true, 'th'];
  const react = {
    useState(value) { const i = index++; slots[i] ??= { value }; return [slots[i].value, next => { slots[i].value = typeof next === 'function' ? next(slots[i].value) : next; }]; },
    useRef(value) { const i = index++; return slots[i] ??= { current: value }; },
    useEffect(fn, deps) { const i = index++, previous = slots[i]; if (!previous || deps.some((v, n) => v !== previous.deps[n])) { previous?.cleanup?.(); slots[i] = { deps }; pending.push(() => { slots[i].cleanup = fn(); }); } },
  };
  const api = { ...lib, loadNotificationReads: async () => [{ occurrence_key: 'read', dismissed_at: null }], dismissReadNotifications: async () => {}, ...overrides };
  const hook = loadTs('src/app/useNotificationInbox.ts', { react, '@/lib/cloud': { cloud: {} }, '@/lib/notification-inbox': api, './ToastProvider': { useToast: () => (...m) => messages.push(m) } }, {
    document: { visibilityState: 'visible', addEventListener: (name, fn) => { events[name] = fn; }, removeEventListener: name => { delete events[name]; } },
    setInterval: () => 1, clearInterval: () => {},
  }).useNotificationInbox;
  return { messages, events, render(nextArgs = args) { args = nextArgs; index = 0; const result = hook(...args); pending.splice(0).forEach(fn => fn()); return result; } };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('clear persists before hiding; failed clears retain read notifications and show an error toast', async () => {
  let fail = true;
  const h = hookHarness({ dismissReadNotifications: async () => { if (fail) throw Error('offline'); } });
  h.render(); await tick();
  let inbox = h.render(); assert.equal(inbox.readCount, 1);
  await inbox.clearRead(); inbox = h.render();
  assert.equal(inbox.readCount, 1); assert.equal(inbox.dismissed.size, 0); assert.equal(h.messages.at(-1)[1], 'error');
  fail = false;
  await inbox.clearRead(); inbox = h.render();
  assert.equal(inbox.readCount, 0); assert.ok(inbox.read.has('read')); assert.ok(inbox.dismissed.has('read')); assert.equal(h.messages.at(-1)[1], 'success');
});

test('pending loads cannot resurrect a cleared notification', async () => {
  let finishLoad;
  let count = 0;
  const h = hookHarness({ loadNotificationReads: async () => ++count === 1 ? [{ occurrence_key: 'read', dismissed_at: null }] : new Promise(resolve => { finishLoad = resolve; }) });
  h.render(); await tick();
  const inbox = h.render(); h.events.visibilitychange();
  await inbox.clearRead();
  finishLoad([{ occurrence_key: 'read', dismissed_at: null }]); await tick();
  assert.ok(h.render().dismissed.has('read'));
});

test('switching household during clear cannot hide the next household notifications', async () => {
  let finishClear;
  const h = hookHarness({ dismissReadNotifications: () => new Promise(resolve => { finishClear = resolve; }) });
  h.render(); await tick();
  const pending = h.render().clearRead();
  let next = h.render(['user-a', 'house-b', true, 'en']);
  assert.equal(next.read.size, 0);
  finishClear(); await pending;
  h.events.visibilitychange(); await tick(); next = h.render();
  assert.equal(next.readCount, 1); assert.equal(next.dismissed.size, 0); assert.equal(h.messages.length, 0);
});
