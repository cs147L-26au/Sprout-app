import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchBusinesses } from '../src/services/restaurantService.ts';

test('fetches business details from the backend and preserves attribution and missing hours', async t => {
  const payload = { restaurants: [{ id: 'garden', distanceMeters: 1609.344, name: 'Provider name', address: { formatted: '123 Main St' }, details: null, curated: { categories: ['coffee'] } }], attribution: 'Geoapify / OpenStreetMap' };
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://business.example/restaurants?latitude=37.4275&longitude=-122.1697');
    return new Response(JSON.stringify(payload));
  });
  assert.deepEqual(await fetchBusinesses('https://business.example/'), payload);
});

test('rejects missing configuration, provider failures and malformed responses', async t => {
  await assert.rejects(fetchBusinesses(''));
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('private diagnostic', { status: 502 }));
  await assert.rejects(fetchBusinesses('https://business.example'), /Could not load/);
  mock.mock.mockImplementation(async () => new Response(JSON.stringify({ restaurants: [{}], attribution: 'test' })));
  await assert.rejects(fetchBusinesses('https://business.example'), /temporarily unavailable/);
});

test('passes cancellation to fetch', async t => {
  const controller = new AbortController();
  controller.abort();
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.signal, controller.signal);
    options.signal.throwIfAborted();
  });
  await assert.rejects(fetchBusinesses('https://business.example', controller.signal), { name: 'AbortError' });
});
