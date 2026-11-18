import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialHomeState, reduceHome, homeFeed, gardenSummary } from '../src/data/homeGardens.ts';

test('voting twice is idempotent and switching moves one vote', () => {
  const initial = createInitialHomeState();
  const vote = { type: 'vote', plantId: 'halloween-poll', optionId: 'cookies' };
  const first = reduceHome(initial, vote);
  assert.equal(reduceHome(first, vote), first);
  const changed = reduceHome(first, { ...vote, optionId: 'latte' });
  assert.deepEqual(changed.plants[0].options.map(o => o.votes), [29, 22, 34]);
  assert.deepEqual(initial.plants[0].options.map(o => o.votes), [29, 21, 34]);
  assert.equal(reduceHome(first, { ...vote, optionId: 'missing' }), first);
});
test('watering toggles without changing other plants', () => {
  const initial = createInitialHomeState();
  const action = { type: 'water', plantId: 'oat-milk' };
  const watered = reduceHome(initial, action);
  assert.equal(watered.plants[1].waters, 4);
  assert.equal(reduceHome(watered, action).plants[1].waters, 3);
  assert.equal(reduceHome(initial, { ...action, plantId: 'halloween-poll' }), initial);
});
test('replies reject blank text and preserve author identity', () => {
  const initial = createInitialHomeState();
  const action = { type: 'reply', plantId: 'oat-milk', reply: { id: 'new', authorId: 'wrong', text: '   ', createdAt: '2026-11-18', upvotes: 0 } };
  assert.equal(reduceHome(initial, action), initial);
  const updated = reduceHome(initial, { ...action, reply: { ...action.reply, text: ' Yes please ' } });
  assert.equal(updated.plants[1].replies.length, 3);
  assert.equal(updated.plants[1].replies[2].text, 'Yes please');
  assert.equal(updated.plants[1].replies[2].authorId, initial.currentUserId);
});
test('membership filters feed and rejoining restores it', () => {
  const initial = createInitialHomeState();
  const restaurantId = initial.plants[0].restaurantId;
  const left = reduceHome(initial, { type: 'membership', restaurantId });
  assert.ok(!homeFeed(left).some(p => p.restaurantId === restaurantId));
  assert.deepEqual(homeFeed(reduceHome(left, { type: 'membership', restaurantId })), homeFeed(initial));
});
test('visiting clears new seeds and notifications track individual reads', () => {
  const initial = createInitialHomeState();
  const restaurantId = initial.seeds[0].restaurantId;
  assert.equal(gardenSummary(initial, restaurantId).update, '2 new seeds');
  const visited = reduceHome(initial, { type: 'visit', restaurantId, at: '2099-01-01' });
  assert.equal(gardenSummary(visited, restaurantId).update, 'Poll open');
  const read = reduceHome(initial, { type: 'read', activityId: 'activity-1' });
  assert.deepEqual(read.activity.map(a => a.read), [true, false]);
  assert.ok(reduceHome(read, { type: 'read' }).activity.every(a => a.read));
});
