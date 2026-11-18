import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRestaurantService, RestaurantProviderError, type CatalogEntry } from './restaurants.ts';
import { createApp } from './app.ts';
import categoryLabels from '../src/data/restaurantCategories.json' with { type: 'json' };
import catalog from './data/curated-restaurants.json' with { type: 'json' };
import { normalizeRestaurant } from './restaurants.ts';
import { parseRestaurantFilters, filterRestaurants, distanceMeters, InvalidRestaurantQuery } from './restaurantFilters.ts';

const entry: CatalogEntry = {
  id: 'sprout-1', geoapifyPlaceId: 'saved-id', categories: ['coffee'],
  priceTier: 2,
  photo: { kind: 'asset', assetKey: 'test-coffee', alt: 'Test cafe', attribution: null, sourceUrl: null },
  name: 'Saved reference name', coordinates: { latitude: 37.44001, longitude: -122.16001 },
};
const payload = () => ({ features: [{ properties: {
  feature_type: 'details', place_id: 'different-encoded-id', name: 'Coffee Shop',
  lat: 37.44, lon: -122.16,
  catering: { cuisine: 'provider-cuisine-should-not-be-used' },
  formatted: 'Live provider address',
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
  assert.equal(r.address.formatted, 'Live provider address');
  assert.ok(r.details);
  assert.equal(r.details.openingHours, null);
  assert.equal(r.details.phone, '555-0100');
  assert.deepEqual(r.curated, {
    categories: ['coffee'], priceTier: entry.priceTier, photo: entry.photo,
  });
  assert.ok(!('cuisine' in r.details));
  assert.ok(!JSON.stringify(a).includes('test-secret'));
  assert.ok(!('datasource' in r));
  assert.ok(!('geoapifyCategories' in r));
  assert.ok(!('cuisine' in r.curated));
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
  assert.equal((await fetch(base + '/restaurants?category=unknown')).status, 400);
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


test('query validation accepts supported combinations and rejects invalid inputs', () => {
  const parse = (query: string) => parseRestaurantFilters(new URLSearchParams(query));
  assert.deepEqual(parse(''), {});
  assert.deepEqual(parse('category=all'), {});
  assert.deepEqual(parse('category=boba'), { category: 'boba' });
  assert.deepEqual(parse('latitude=0&longitude=0&radiusMeters=0.5'), {
    origin: { latitude: 0, longitude: 0 }, radiusMeters: 0.5,
  });
  assert.ok(parse('latitude=-90&longitude=180').origin);
  for (const query of [
    'category=', 'category=Coffee', 'category=unknown', 'category=coffee&category=food',
    'latitude=1', 'longitude=1', 'radiusMeters=5', 'latitude=91&longitude=0',
    'latitude=0&longitude=-181', 'latitude=&longitude=0', 'latitude=NaN&longitude=0',
    'latitude=Infinity&longitude=0', 'latitude=0x10&longitude=0',
    'latitude=0&longitude=0&radiusMeters=0', 'latitude=0&longitude=0&radiusMeters=-1',
    'latitude=0&longitude=0&radiusMeters=Infinity', 'latitude=0&latitude=1&longitude=0',
    'sort=nearest',
  ]) assert.throws(() => parse(query), InvalidRestaurantQuery, query);
});

test('distance calculation handles known distances, identical points, and the date line', () => {
  assert.equal(distanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0 }), 0);
  const oneDegree = distanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 });
  assert.ok(Math.abs(oneDegree - 111195) < 1);
  const crossing = distanceMeters({ latitude: 0, longitude: 179.9 }, { latitude: 0, longitude: -179.9 });
  assert.ok(Math.abs(crossing - 22239) < 1);
});

function filterFixture() {
  const restaurant = normalizeRestaurant(entry, payload());
  return { attribution: 'test', restaurants: [
    { ...restaurant, id: 'far', coordinates: { latitude: 0, longitude: 0.02 } },
    { ...restaurant, id: 'food', coordinates: { latitude: 0, longitude: 0.001 },
      curated: { ...restaurant.curated, categories: ['food'] as ['food'] } },
    { ...restaurant, id: 'near', coordinates: { latitude: 0, longitude: 0.01 } },
    { ...restaurant, id: 'tie', coordinates: { latitude: 0, longitude: 0.01 } },
  ] };
}

test('filters by curated category and inclusive radius, sorts nearest first without changing cache', () => {
  const list = filterFixture();
  const before = JSON.stringify(list);
  const origin = { latitude: 0, longitude: 0 };
  const sorted = filterRestaurants(list, { origin });
  assert.deepEqual(sorted.restaurants.map(r => r.id), ['food', 'near', 'tie', 'far']);
  const radius = distanceMeters(origin, list.restaurants[2].coordinates);
  const filtered = filterRestaurants(list, { origin, category: 'coffee', radiusMeters: radius });
  assert.deepEqual(filtered.restaurants.map(r => r.id), ['near', 'tie']);
  assert.equal(filterRestaurants(list, { origin, radiusMeters: 1 }).restaurants.length, 0);
  assert.equal(filterRestaurants(list, { category: 'boba' }).restaurants.length, 0);
  const categoryOnly = filterRestaurants(list, { category: 'coffee' });
  assert.deepEqual(categoryOnly.restaurants.map(r => r.id), ['far', 'near', 'tie']);
  assert.ok(categoryOnly.restaurants.every(r => r.distanceMeters === null));
  assert.equal(JSON.stringify(list), before);
});

test('HTTP filtering returns distances and rejects invalid requests before loading restaurants', async (t) => {
  let calls = 0;
  const list = filterFixture();
  const server = createApp({ getRestaurants: async () => { calls++; return list; } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/restaurants`;
  assert.equal((await fetch(base + '?radiusMeters=100')).status, 400);
  assert.equal(calls, 0);
  const response = await fetch(base + '?category=coffee&latitude=0&longitude=0&radiusMeters=1500');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.restaurants.map((r: { id: string }) => r.id), ['near', 'tie']);
  assert.ok(body.restaurants.every((r: { distanceMeters: number }) => r.distanceMeters > 1100 && r.distanceMeters < 1200));
  const unfiltered = await (await fetch(base)).json();
  assert.deepEqual(unfiltered.restaurants.map((r: { id: string }) => r.id), ['far', 'food', 'near', 'tie']);
  assert.ok(unfiltered.restaurants.every((r: { distanceMeters: null }) => r.distanceMeters === null));
});


test('unset curated fields remain null without falling back to provider cuisine', () => {
  const result = normalizeRestaurant({ ...entry, priceTier: null, photo: null }, payload());
  assert.deepEqual(result.curated, {
    categories: ['coffee'], priceTier: null, photo: null,
  });
  assert.ok(result.details && !('cuisine' in result.details));
});


test('master categories drive request validation and all catalog assignments', () => {
  for (const category of Object.keys(categoryLabels)) {
    assert.equal(parseRestaurantFilters(new URLSearchParams({ category })).category, category);
  }
  for (const business of catalog.restaurants) {
    assert.ok(business.categories.length > 0);
    assert.equal(new Set(business.categories).size, business.categories.length);
    for (const category of business.categories) assert.ok(Object.hasOwn(categoryLabels, category));
    assert.ok(!('cuisine' in business));
  }
  assert.equal(catalog.restaurants.length, 11);
  assert.ok(!catalog.restaurants.some(business => business.id === 'zero-and-stanford'));
  assert.deepEqual(catalog.restaurants.find(business => business.id === 'goodthing-coffee-palo-alto')?.categories, ['coffee']);
});
