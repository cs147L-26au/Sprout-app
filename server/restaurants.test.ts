import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRestaurantService, RestaurantProviderError, type CatalogEntry } from './restaurants.ts';
import { createApp } from './app.ts';

const entry: CatalogEntry = {
  id: 'sprout-1', geoapifyPlaceId: 'saved-id', categories: ['coffee'],
  name: 'Saved reference name', coordinates: { latitude: 37.44001, longitude: -122.16001 },
};
const payload = () => ({ features: [{ properties: {
  feature_type: 'details', place_id: 'different-encoded-id', name: 'Coffee Shop',
  lat: 37.44, lon: -122.16,
  categories: ['catering.cafe'], contact: { phone: '555-0100' },
} }] });
const ok = () => ({ ok: true, json: async () => payload() });

test('normalizes provider data, preserves curated identity, and caches/coalesces requests', async () => {
  let calls = 0;
  let clock = 0;
  const get = createRestaurantService({ apiKey: 'test-secret', entries: [entry], now: () => clock,
    cacheTtlMs: 100, fetchImpl: async (url) => {
      calls++;
      assert.equal(url.origin, 'https://api.geoapify.com');
      assert.equal(url.searchParams.get('id'), 'saved-id');
      assert.equal(url.searchParams.get('features'), 'details');
      return ok();
    } });
  const [a, b] = await Promise.all([get(), get()]);
  assert.deepEqual(a, b);
  assert.equal(calls, 1);
  const r = a.restaurants[0];
  assert.equal(r.id, entry.id);
  // Provider updates take precedence over the catalog's reference values.
  assert.equal(r.name, 'Coffee Shop');
  assert.notEqual(r.name, entry.name);
  assert.equal(r.geoapifyPlaceId, entry.geoapifyPlaceId);
  assert.deepEqual(r.coordinates, { latitude: 37.44, longitude: -122.16 });
  assert.equal(r.address.formatted, null);
  assert.ok(r.details);
  assert.equal(r.details.openingHours, null);
  assert.equal(r.details.phone, '555-0100');
  assert.deepEqual(r.curated, { categories: ['coffee'], priceTier: null, photo: null });
  assert.ok(!JSON.stringify(a).includes('test-secret'));
  assert.ok(!('datasource' in r));
  await get();
  assert.equal(calls, 1);
  clock = 101;
  await get();
  assert.equal(calls, 2);
});

test('rejects upstream failures, malformed records, and timeouts without leaking secrets', async () => {
  const wrong = payload(); wrong.features[0].properties.lat = 38;
  const badCoordinates = payload(); badCoordinates.features[0].properties.lat = 100;
  for (const fetchImpl of [
    async () => ({ ok: false, status: 429, json: async () => null }),
    async () => { throw new Error('https://example.com?apiKey=test-secret'); },
    async () => ({ ok: true, json: async () => { throw new SyntaxError('test-secret'); } }),
    async () => ({ ok: true, json: async () => ({ features: [] }) }),
    async () => ({ ok: true, json: async () => wrong }),
    async () => ({ ok: true, json: async () => badCoordinates }),
    async () => { throw new DOMException('test-secret', 'TimeoutError'); },
  ]) {
    const get = createRestaurantService({ apiKey: 'test-secret', entries: [entry], fetchImpl });
    await assert.rejects(get(), (error) => error instanceof RestaurantProviderError && !error.message.includes('test-secret'));
  }
});

test('failed refresh does not cache partial results and next call retries', async () => {
  let fail = true;
  const get = createRestaurantService({ apiKey: 'test-secret', entries: [entry, { ...entry, id: 'sprout-2' }],
    fetchImpl: async () => { if (fail) return { ok: false, json: async () => null }; return ok(); } });
  await assert.rejects(get(), RestaurantProviderError);
  fail = false;
  assert.equal((await get()).restaurants.length, 2);
});

test('HTTP endpoint handles success, query/method errors, health and sanitized failures', async (t) => {
  let failure: Error | undefined;
  let calls = 0;
  const server = createApp({ getRestaurants: async () => {
    calls++;
    if (failure) throw failure;
    return { restaurants: [], attribution: 'test' };
  } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  let response = await fetch(base + '/restaurants');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { restaurants: [], attribution: 'test' });
  assert.equal((await fetch(base + '/restaurants?category=coffee')).status, 400);
  response = await fetch(base + '/restaurants', { method: 'POST' });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET');
  assert.equal(calls, 1);
  failure = new RestaurantProviderError();
  assert.equal((await fetch(base + '/restaurants')).status, 502);
  failure = new Error('test-secret');
  response = await fetch(base + '/restaurants');
  assert.equal(response.status, 500);
  assert.ok(!(await response.text()).includes('test-secret'));
  assert.equal((await fetch(base + '/health')).status, 200);
  assert.equal((await fetch(base + '/missing')).status, 404);
});
