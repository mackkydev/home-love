import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { loadTs } from './load-ts.mjs';

test('PWA navigation revalidates online and serves only the cached home shell offline', async () => {
  const { GET } = loadTs('src/app/sw.js/route.ts', {});
  const handlers = {};
  const deleted = [];
  const files = new Map([['/', new Response('offline shell')]]);
  const origin = 'https://home.example';
  let network = new Response('fresh shell');
  let cacheMode;
  runInNewContext(await GET().text(), {
    URL, Response,
    self: {
      location: new URL(origin),
      addEventListener: (name, handler) => { handlers[name] = handler; },
      clients: { claim: async () => {} },
    },
    caches: {
      keys: async () => ['different-app', 'our-home-shell-old'],
      delete: async key => deleted.push(key),
      open: async () => ({
        match: async key => files.get(key)?.clone(),
        put: async (key, response) => files.set(key, response),
      }),
    },
    fetch: async (_request, options) => {
      cacheMode = options.cache;
      if (!network) throw new Error('offline');
      return network;
    },
  });
  const request = (url, mode = 'navigate') => {
    let promise;
    handlers.fetch({ request: { method: 'GET', url, mode }, respondWith: result => { promise = result; } });
    return promise;
  };
  let activation;
  handlers.activate({ waitUntil: result => { activation = result; } });
  await activation;
  assert.deepEqual(deleted, ['our-home-shell-old']);
  assert.equal(await (await request(origin + '/')).text(), 'fresh shell');
  assert.equal(cacheMode, 'no-cache');
  network = new Response('filtered response');
  assert.equal(await (await request(origin + '/?item=123')).text(), 'filtered response');
  network = null;
  assert.equal(await (await request(origin + '/?item=123')).text(), 'fresh shell');
  assert.equal(request(origin + '/admin'), undefined);
  assert.equal(request(origin + '/api/records', 'cors'), undefined);
  assert.equal(request(origin + '/?_rsc=1', 'cors'), undefined);
  assert.equal(request('https://project.supabase.co/rest/v1/entries', 'cors'), undefined);
});
