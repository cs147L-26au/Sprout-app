import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockDatabase } from '../src/data/mockData.ts';
import { createMockGardenService } from '../src/services/gardenService.ts';
import { createHomeStore } from '../src/data/homeGardens.ts';
import { ideaStage } from '../src/types/model.ts';
import { plantVisual, flowerSvgForStyle } from '../src/data/plantSvg.ts';
import { homeFeed } from '../src/data/homeGardens.ts';

const service = (options = {}) => createMockGardenService({ latencyMs: 0, ...options });

test('the populated Home starts with the Figma poll, discussion, and topping poll', async () => {
  const data = await service().load();
  assert.deepEqual(homeFeed(data).slice(0, 3).map(p => p.id), ['halloween-poll', 'oat-milk', 'topping-poll']);
});

test('mock records have valid references and unique user interactions', () => {
  const db = createMockDatabase();
  const users = new Set(db.profiles.map(p => p.id));
  const ideas = new Map(db.ideas.map(i => [i.id, i]));
  assert.equal(ideas.size, db.ideas.length);
  assert.equal(new Set(db.ideas.map(i => `${i.gardenId}:${i.text}`)).size, db.ideas.length);
  for (const i of db.ideas) {
    assert.ok(users.has(i.authorId));
    assert.ok(db.gardens.some(g => g.id === i.gardenId));
  }
  const keys = db.reactions.map(r => `${r.userId}:${r.kind}:${r.ideaId ?? r.replyId}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const r of db.reactions) {
    assert.ok(users.has(r.userId));
    assert.ok(r.kind === 'reply_upvote' ? db.replies.some(v => v.id === r.replyId) : ideas.has(r.ideaId));
  }
  assert.equal(new Set(db.pollVotes.map(v => `${v.userId}:${v.pollId}`)).size, db.pollVotes.length);
});

test('waters are user-owned, idempotent, and shrink plants without flowering', async () => {
  const s = service();
  const first = await s.load();
  const target = first.plants.find(p => p.id === 'cold-brew');
  assert.equal(target.waters, 2);
  assert.equal(ideaStage(target.status, target.waters), 'sprout');
  // Removing my absent reaction must not remove someone else's water.
  let data = await s.execute({ type: 'water', ideaId: target.id, active: false });
  assert.equal(data.plants.find(p => p.id === target.id).waters, 2);
  data = await s.execute({ type: 'water', ideaId: target.id, active: true });
  data = await s.execute({ type: 'water', ideaId: target.id, active: true });
  const grown = data.plants.find(p => p.id === target.id);
  assert.equal(grown.waters, 3);
  assert.equal(ideaStage(grown.status, grown.waters), 'growing');
  data = await s.execute({ type: 'water', ideaId: target.id, active: false });
  assert.equal(data.plants.find(p => p.id === target.id).waters, 2);
  assert.equal(ideaStage('selected', 10000), 'budding');
  assert.equal(ideaStage('implemented', 0), 'flower');
  assert.equal(ideaStage('seed', 100), 'seed');
  for (const bloom of data.blooms) {
    const plant = data.plants.find(p => p.id === bloom.id);
    assert.equal(plantVisual(plant), flowerSvgForStyle(plant.flowerStyle));
    await assert.rejects(s.execute({ type: 'water', ideaId: bloom.id, active: true }));
  }
});

test('new ideas retain authorship and are seeds; promotions are not user commands', async () => {
  const s = service({ userId: 'kelly' });
  const before = await s.load();
  const gardenId = before.gardens[0].id;
  const data = await s.execute({ type: 'addSeed', gardenId, text: '  More vegan options  ' });
  const seed = data.seeds[0];
  assert.equal(seed.text, 'More vegan options');
  assert.equal(seed.authorId, 'kelly');
  assert.equal(seed.upvotes, 1);
  assert.ok(!data.plants.some(p => p.id === seed.id));
  assert.ok(!data.blooms.some(p => p.id === seed.id));
  await assert.rejects(s.execute({ type: 'water', ideaId: seed.id, active: true }));
  await assert.rejects(s.execute({ type: 'addSeed', gardenId: 'missing', text: 'Hello' }));
  await assert.rejects(s.execute({ type: 'addSeed', gardenId, text: ' ' }));
  assert.equal((await s.load()).seeds.length, before.seeds.length + 1);
});

test('poll votes switch without double counting and remain separate from growth', async () => {
  const s = service();
  await s.execute({ type: 'vote', pollId: 'halloween-poll', optionId: 'cookies' });
  await s.execute({ type: 'vote', pollId: 'halloween-poll', optionId: 'cookies' });
  const data = await s.execute({ type: 'vote', pollId: 'halloween-poll', optionId: 'latte' });
  const poll = data.plants.find(p => p.id === 'halloween-poll');
  assert.deepEqual(poll.options.map(o => o.votes), [29, 22, 34]);
  assert.equal(data.votes[poll.id], 'latte');
  await assert.rejects(s.execute({ type: 'vote', pollId: poll.id, optionId: 'invalid' }));
  await assert.rejects(s.execute({ type: 'water', ideaId: poll.id, active: true }));
  const db = createMockDatabase();
  db.polls[0].closesAt = '2000-01-01T00:00:00.000Z';
  await assert.rejects(service({ database: db }).execute({ type: 'vote', pollId: db.polls[0].id, optionId: db.polls[0].options[0].id }));
});

test('membership, visits and reply interactions are scoped to the current user', async () => {
  const s = service();
  const first = await s.load();
  const gardenId = first.joinedIds[0];
  let data = await s.execute({ type: 'membership', gardenId, joined: false });
  assert.ok(!homeFeed(data).some(p => p.restaurantId === gardenId));
  data = await s.execute({ type: 'membership', gardenId, joined: true });
  data = await s.execute({ type: 'membership', gardenId, joined: true });
  assert.equal(data.joinedIds.filter(id => id === gardenId).length, 1);
  data = await s.execute({ type: 'visit', gardenId });
  assert.ok(data.lastViewed[gardenId]);
  data = await s.execute({ type: 'reply', targetId: 'oat-milk', text: '  Great idea  ' });
  const reply = data.plants.find(p => p.id === 'oat-milk').replies.at(-1);
  assert.equal(reply.authorId, 'dom');
  assert.equal(reply.text, 'Great idea');
  data = await s.execute({ type: 'reply_upvote', replyId: reply.id, active: true });
  assert.ok(data.votedReplies.includes(reply.id));
  await assert.rejects(s.execute({ type: 'reply_upvote', replyId: 'missing', active: true }));
  await assert.rejects(s.execute({ type: 'reply', targetId: 'missing', text: 'Hello' }));
  const other = await service({ userId: 'kelly' }).load();
  assert.deepEqual(other.joinedIds, []);
  assert.deepEqual(other.votedReplies, []);
});

test('returned snapshots cannot mutate service state', async () => {
  const s = service();
  const data = await s.load();
  data.gardens.length = 0;
  data.plants[0].title = 'Changed';
  const fresh = await s.load();
  assert.ok(fresh.gardens.length);
  assert.notEqual(fresh.plants[0].title, 'Changed');
});

test('async store exposes loading, handles failures and permits retry without losing data', async () => {
  let fail = true;
  const s = service({ beforeRequest: () => { if (fail) throw new Error('Offline'); } });
  const store = createHomeStore(s);
  const request = store.load();
  assert.equal(store.getSnapshot().loading, true);
  assert.equal(await request, false);
  assert.equal(store.getSnapshot().data, null);
  assert.equal(store.getSnapshot().error, 'Offline');
  fail = false;
  assert.equal(await store.load(), true);
  const initial = store.getSnapshot().data;
  fail = true;
  const command = { type: 'addSeed', gardenId: initial.gardens[0].id, text: 'Saved on retry' };
  const saving = store.execute(command);
  assert.equal(store.getSnapshot().pending, true);
  assert.equal(await saving, false);
  assert.equal(store.getSnapshot().data, initial);
  assert.equal(store.getSnapshot().pending, false);
  fail = false;
  assert.equal(await store.execute(command), true);
  assert.equal(store.getSnapshot().data.seeds[0].text, command.text);
});

test('queued writes and reloads preserve the latest result after a failed request', async () => {
  const store = createHomeStore(service());
  await store.load();
  const failed = store.execute({ type: 'reply', targetId: 'missing', text: 'Hello' });
  const first = store.execute({ type: 'vote', pollId: 'halloween-poll', optionId: 'cookies' });
  const second = store.execute({ type: 'vote', pollId: 'halloween-poll', optionId: 'latte' });
  const reload = store.load();
  assert.deepEqual(await Promise.all([failed, first, second, reload]), [false, true, true, true]);
  assert.equal(store.getSnapshot().data.votes['halloween-poll'], 'latte');
  assert.equal(store.getSnapshot().pending, false);
});
