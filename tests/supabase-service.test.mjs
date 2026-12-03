import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseGardenService } from '../src/services/gardenService.ts';
import { createHomeStore } from '../src/data/homeGardens.ts';
import { prototypeDefaults } from '../src/data/mockData.ts';

// Exercise the actual SDK request shapes, ownership filters and aggregate mapping
// with a fake HTTP boundary. Database policy coverage lives in supabase/tests.
const userId = '10000000-0000-0000-0000-000000000001';
function backend({ initialized = true, hasProfile = true } = {}) {
  const requests = [];
  const state = { reaction: false, watered: false, otherWaters: 4, vote: null, failWrite: false, failRead: false, failAfterWrite: false, failReactionRead: false,
    metadata: initialized ? { sprout_starter_initialized: true } : {},
    failMembershipFor: null, failSetupCompletion: false };
  const now = '2026-11-29T00:00:00Z';
  const tables = {
    profiles: hasProfile ? [{ id: userId, name: 'Tester', initials: 'TE' }] : [],
    gardens: [{ id: 'garden', name: 'Garden', categories: 'Coffee', price: '$' }],
    memberships: [],
    ideas: [{ id: 'seed', garden_id: 'garden', author_id: userId, text: 'An idea', status: 'seed', created_at: now, selected_at: null, implemented_at: null, flower_style: 'daisy' }],
    polls: [{ id: 'poll', garden_id: 'garden', question: 'Which?', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], created_at: now, closes_at: null }],
    replies: [{ id: 'reply', author_id: userId, poll_id: 'poll', idea_id: null, text: 'Reply', created_at: now }],
  };
  const client = createClient('https://example.supabase.co', 'test-publishable', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (input, init = {}) => {
      const url = new URL(input instanceof Request ? input.url : input);
      const method = init.method ?? 'GET';
      const body = init.body ? JSON.parse(init.body) : null;
      requests.push({ url, method, body });
      const response = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      const table = url.pathname.split('/').at(-1);
      const filtered = rows => rows.filter(row => [...url.searchParams].every(([key, value]) =>
        !value.startsWith('eq.') || String(row[key]) === value.slice(3)));
      if (table === 'garden_engagement') {
        if (state.failRead) return response({ message: 'Read unavailable', code: 'XX000' }, 500);
        return response(filtered([
          { target_type: 'idea', target_id: 'seed', kind: 'seed_upvote', option_id: null, total: state.reaction ? 8 : 7 },
          { target_type: 'reply', target_id: 'reply', kind: 'reply_upvote', option_id: null, total: 12 },
          { target_type: 'poll', target_id: 'poll', kind: 'vote', option_id: 'a', total: 9 },
          { target_type: 'poll', target_id: 'poll', kind: 'vote', option_id: 'b', total: 4 },
          ...(state.otherWaters + Number(state.watered) > 0
            ? [{ target_type: 'idea', target_id: 'plant', kind: 'water', option_id: null, total: state.otherWaters + Number(state.watered) }] : []),
        ]));
      }
      if (method === 'GET') {
        if (table === 'reactions') {
          if (state.failReactionRead) return response({ message: 'Reaction read unavailable', code: 'XX000' }, 500);
          return response(filtered([
            ...(state.reaction ? [{ user_id: userId, kind: 'seed_upvote', idea_id: 'seed', reply_id: null, created_at: now }] : []),
            ...(state.watered ? [{ user_id: userId, kind: 'water', idea_id: 'plant', reply_id: null, created_at: now }] : []),
          ]));
        }
        if (table === 'poll_votes') return response(state.vote ? [{ user_id: userId, poll_id: 'poll', option_id: state.vote, updated_at: now }] : []);
        return response(tables[table] ?? []);
      }
      if (state.failWrite) return response({ message: 'Write denied', code: '42501' }, 403);
      if (table === 'profiles' && method === 'POST') tables.profiles.push(body);
      if (table === 'memberships') {
        if (method === 'POST') {
          if (body.garden_id === state.failMembershipFor) return response({ message: 'Membership unavailable', code: 'XX000' }, 500);
          if (tables.memberships.some(m => m.user_id === body.user_id && m.garden_id === body.garden_id)) return response({ code: '23505', message: 'Duplicate' }, 409);
          tables.memberships.push({ ...body, joined_at: now, last_visited_at: null });
        } else if (method === 'DELETE') {
          tables.memberships = tables.memberships.filter(m => `eq.${m.garden_id}` !== url.searchParams.get('garden_id') || `eq.${m.user_id}` !== url.searchParams.get('user_id'));
        }
      }
      if (table === 'reactions') {
        const key = body?.kind === 'water' || url.searchParams.get('kind') === 'eq.water' ? 'watered' : 'reaction';
        if (method === 'POST' && state[key]) return response({ code: '23505', message: 'Duplicate' }, 409);
        state[key] = method === 'POST';
      }
      if (table === 'poll_votes') {
        if (method === 'POST' && state.vote) return response({ code: '23505', message: 'Duplicate' }, 409);
        state.vote = body.option_id;
      }
      if (state.failAfterWrite) state.failRead = true;
      return response(null, 200);
    } },
  });
  // Session handling is tested in-app; bypass the SDK's local token requirement here.
  client.auth.getUser = async () => ({ data: { user: { id: userId, user_metadata: { ...state.metadata } } }, error: null });
  client.auth.updateUser = async ({ data }) => {
    if (state.failSetupCompletion) return { data: { user: null }, error: new Error('Setup marker unavailable') };
    Object.assign(state.metadata, data);
    return { data: { user: { id: userId, user_metadata: state.metadata } }, error: null };
  };
  return { client, requests, state, tables };
}

test('a fresh guest gets the demo profile and memberships once, even after leaving every garden', async () => {
  const { client, state, tables } = backend({ initialized: false, hasProfile: false });
  const service = createSupabaseGardenService(client, userId);
  const data = await service.load();
  assert.deepEqual(data.joinedIds, prototypeDefaults.joinedIds);
  assert.deepEqual(tables.profiles, [{ id: userId, name: 'Dominic Cheng', initials: 'DC' }]);
  assert.ok(tables.memberships.every(m => m.user_id === userId));
  assert.deepEqual(data.votes, {});
  assert.deepEqual(data.watered, []);
  assert.equal(state.metadata.sprout_starter_initialized, true);
  for (const gardenId of data.joinedIds) await service.execute({ type: 'membership', gardenId, joined: false });
  const restarted = await createSupabaseGardenService(client, userId).load();
  assert.deepEqual(restarted.joinedIds, []);
});

test('initializing an existing guest preserves their name, membership history and interactions', async () => {
  const { client, state, tables } = backend({ initialized: false });
  const existing = { user_id: userId, garden_id: prototypeDefaults.joinedIds[1], joined_at: '2026-01-01', last_visited_at: '2026-02-01' };
  tables.memberships.push(existing, { ...existing, garden_id: 'garden' });
  state.vote = 'b'; state.reaction = true;
  const data = await createSupabaseGardenService(client, userId).load();
  assert.equal(data.users.find(u => u.id === userId).name, 'Tester');
  assert.equal(data.joinedIds.length, 5);
  assert.deepEqual(tables.memberships[0], existing);
  assert.equal(data.votes.poll, 'b');
  assert.deepEqual(data.votedSeeds, ['seed']);
});

test('partial starter setup retries without duplicate memberships or an early completion marker', async () => {
  for (const failure of ['membership', 'marker']) {
    const { client, state, tables } = backend({ initialized: false });
    if (failure === 'membership') state.failMembershipFor = prototypeDefaults.joinedIds[1];
    else state.failSetupCompletion = true;
    await assert.rejects(createSupabaseGardenService(client, userId).load(), /unavailable/);
    assert.equal(state.metadata.sprout_starter_initialized, undefined);
    assert.equal(tables.memberships.length, failure === 'membership' ? 1 : 4);
    state.failMembershipFor = null; state.failSetupCompletion = false;
    const data = await createSupabaseGardenService(client, userId).load();
    assert.deepEqual(data.joinedIds, prototypeDefaults.joinedIds);
    assert.equal(tables.memberships.length, 4);
    assert.equal(state.metadata.sprout_starter_initialized, true);
  }
});

test('upvotes write personal reaction rows and display shared counts across service instances', async () => {
  const { client, requests, state } = backend();
  let service = createSupabaseGardenService(client, userId);
  let result = await service.execute({ type: 'seed_upvote', ideaId: 'seed', active: true });
  assert.equal(state.reaction, true);
  assert.equal(result.seeds[0].upvotes, 8);
  assert.deepEqual(result.votedSeeds, ['seed']);
  const insert = requests.find(r => r.url.pathname.endsWith('/reactions') && r.method === 'POST');
  assert.deepEqual(insert.body, { user_id: userId, kind: 'seed_upvote', idea_id: 'seed' });
  service = createSupabaseGardenService(client, userId);
  result = await service.load();
  assert.equal(result.seeds[0].upvotes, 8);
  assert.equal(result.plants[0].replies[0].upvotes, 12);
  result = await service.execute({ type: 'seed_upvote', ideaId: 'seed', active: false });
  assert.equal(result.seeds[0].upvotes, 7);
  assert.deepEqual(result.votedSeeds, []);
  const deletion = requests.find(r => r.method === 'DELETE');
  assert.equal(deletion.url.searchParams.get('user_id'), `eq.${userId}`);
  assert.equal(deletion.url.searchParams.get('idea_id'), 'eq.seed');
  assert.equal(deletion.url.searchParams.get('kind'), 'eq.seed_upvote');
});

test('poll switching updates only the allowed option column and reads aggregate totals', async () => {
  const { client, requests } = backend();
  const service = createSupabaseGardenService(client, userId);
  await service.execute({ type: 'vote', pollId: 'poll', optionId: 'a' });
  const result = await service.execute({ type: 'vote', pollId: 'poll', optionId: 'b' });
  assert.equal(result.votes.poll, 'b');
  assert.deepEqual(result.plants[0].options.map(o => o.votes), [9, 4]);
  const patch = requests.find(r => r.method === 'PATCH');
  assert.deepEqual(patch.body, { option_id: 'b' });
  assert.equal(patch.url.searchParams.get('user_id'), `eq.${userId}`);
  assert.equal(patch.url.searchParams.get('poll_id'), 'eq.poll');
});

function wateringBackend() {
  const result = backend();
  result.tables.gardens.push({ id: 'other-garden', name: 'Other garden', categories: 'Food', price: '$' });
  result.tables.ideas.push(
    { ...result.tables.ideas[0], id: 'plant', status: 'selected', selected_at: '2026-11-29T00:00:00Z' },
    { ...result.tables.ideas[0], id: 'other-plant', garden_id: 'other-garden', status: 'selected', selected_at: '2026-11-29T00:00:00Z' },
  );
  return result;
}

test('watering and undo refresh only the target reaction and shared count, preserving other data', async () => {
  const { client, requests, state } = wateringBackend();
  const store = createHomeStore(createSupabaseGardenService(client, userId));
  await store.load();
  const before = store.getSnapshot().data;
  for (const [active, otherWaters] of [[true, 4], [true, 9], [false, 9], [false, 0]]) {
    requests.length = 0;
    state.otherWaters = otherWaters;
    assert.equal(await store.execute({ type: 'water', ideaId: 'plant', active }), true);
    const data = store.getSnapshot().data;
    assert.deepEqual(data.watered, active ? ['plant'] : []);
    assert.equal(data.plants.find(p => p.id === 'plant').waters, otherWaters + Number(active));
    for (const key of Object.keys(before).filter(key => !['plants', 'watered'].includes(key))) {
      assert.equal(data[key], before[key], `${key} should remain untouched`);
    }
    assert.equal(data.plants.find(p => p.id === 'other-plant'), before.plants.find(p => p.id === 'other-plant'));
    assert.equal(data.plants.find(p => p.id === 'poll'), before.plants.find(p => p.id === 'poll'));
    assert.equal(requests.length, 3, 'one write and two scoped reads, with no full reload');
    const mine = requests.find(r => r.method === 'GET');
    assert.ok(mine.url.pathname.endsWith('/reactions'));
    assert.equal(mine.url.searchParams.get('user_id'), `eq.${userId}`);
    assert.equal(mine.url.searchParams.get('idea_id'), 'eq.plant');
    assert.equal(mine.url.searchParams.get('kind'), 'eq.water');
    const totals = requests.find(r => r.url.pathname.endsWith('/garden_engagement'));
    assert.deepEqual(totals.body, { p_garden_id: 'garden' });
    assert.equal(totals.url.searchParams.get('target_type'), 'eq.idea');
    assert.equal(totals.url.searchParams.get('target_id'), 'eq.plant');
    assert.equal(totals.url.searchParams.get('kind'), 'eq.water');
  }
  assert.deepEqual(before.watered, []);
  assert.equal(before.plants.find(p => p.id === 'plant').waters, 4, 'previous snapshots are not mutated');
});

test('scoped water failures preserve visible data and distinguish rejected writes from saved changes', async () => {
  for (const failure of ['failWrite', 'failAfterWrite', 'failReactionRead']) {
    const { client, state } = wateringBackend();
    const store = createHomeStore(createSupabaseGardenService(client, userId));
    await store.load();
    const before = store.getSnapshot().data;
    state[failure] = true;
    const saved = failure !== 'failWrite';
    assert.equal(await store.execute({ type: 'water', ideaId: 'plant', active: true }), saved);
    assert.equal(state.watered, saved);
    assert.equal(store.getSnapshot().data, before);
    assert.equal(store.getSnapshot().pending, false);
    assert.match(store.getSnapshot().error, saved ? /saved/ : /Write denied/);
    state[failure] = false;
    state.failRead = false;
    assert.equal(await store.execute({ type: 'water', ideaId: 'plant', active: true }), true);
    assert.deepEqual(store.getSnapshot().data.watered, ['plant']);
    assert.equal(store.getSnapshot().data.plants.find(p => p.id === 'plant').waters, 5);
  }
});

test('write failure does not change the visible data or report success', async () => {
  const { client, state } = backend();
  const store = createHomeStore(createSupabaseGardenService(client, userId));
  await store.load();
  const before = store.getSnapshot().data;
  state.failWrite = true;
  assert.equal(await store.execute({ type: 'seed_upvote', ideaId: 'seed', active: true }), false);
  assert.equal(store.getSnapshot().data, before);
  assert.match(store.getSnapshot().error, /Write denied/);
});

test('a committed write with failed refresh is reported as saved, preventing duplicate submission', async () => {
  const { client, state } = backend();
  const store = createHomeStore(createSupabaseGardenService(client, userId));
  await store.load();
  state.failAfterWrite = true;
  assert.equal(await store.execute({ type: 'seed_upvote', ideaId: 'seed', active: true }), true);
  assert.equal(state.reaction, true);
  assert.match(store.getSnapshot().error, /saved/);
  state.failRead = false;
  assert.equal(await store.load(), true);
  assert.equal(store.getSnapshot().data.seeds[0].upvotes, 8);
});

test('switching accounts discards old in-flight results and queued writes', async () => {
  let finish;
  let oldWrites = 0;
  const oldService = { load: () => new Promise(resolve => { finish = resolve; }), execute: async () => { oldWrites++; } };
  const store = createHomeStore(oldService);
  const oldLoad = store.load();
  const queued = store.execute({ type: 'read' });
  await Promise.resolve();
  store.setService({ load: async () => ({ currentUserId: 'new' }), execute: async () => ({ currentUserId: 'new' }) });
  await store.load();
  finish({ currentUserId: 'old' });
  assert.equal(await oldLoad, false);
  assert.equal(await queued, false);
  assert.equal(oldWrites, 0);
  assert.equal(store.getSnapshot().data.currentUserId, 'new');
});
