import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canMatch, validReceivers } from './match.js';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

// Play a whole exchange in random order with random valid picks.
function playExchange(ids) {
  const picks = [];
  const order = [...ids].sort(() => Math.random() - 0.5);
  for (const giver of order) {
    const options = validReceivers(giver, ids, picks);
    assert.ok(options.length > 0, `${giver} was left with nobody to draw`);
    picks.push({ giver_id: giver, receiver_id: options[Math.floor(Math.random() * options.length)] });
  }
  return picks;
}

test('a full exchange always completes with a valid result', () => {
  for (let run = 0; run < 500; run++) {
    const picks = playExchange(IDS);
    assert.equal(new Set(picks.map(p => p.giver_id)).size, IDS.length);
    assert.equal(new Set(picks.map(p => p.receiver_id)).size, IDS.length);
    assert.ok(picks.every(p => p.giver_id !== p.receiver_id), 'someone drew themselves');
  }
});

test('works for small groups too', () => {
  for (const n of [2, 3]) {
    for (let run = 0; run < 50; run++) playExchange(IDS.slice(0, n));
  }
});

test('never offers yourself', () => {
  assert.ok(!validReceivers('a', IDS, []).includes('a'));
});

test('avoids the dead end where the last person would be left with only themselves', () => {
  const ids = ['a', 'b', 'c'];
  // a drew b. b must now draw c (not a), otherwise c would be left with only c.
  assert.deepEqual(validReceivers('b', ids, [{ giver_id: 'a', receiver_id: 'b' }]), ['c']);
});

test('canMatch basics', () => {
  assert.equal(canMatch([], []), true);
  assert.equal(canMatch(['a'], ['a']), false);
  assert.equal(canMatch(['a', 'b'], ['a', 'b']), true);
});

// Exhaustive check: walk every reachable state of the draw, trying every person
// who hasn't spun yet and every receiver the wheel could give them.
// At each step the spinner must have at least one option, and every finished
// draw must give each person exactly one gift. Size: 7 people as in family.json.
test('every possible order of spins and every possible pick ends with everyone giving and getting exactly one gift', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const seen = new Set();
  let finished = 0;

  const walk = picks => {
    const key = picks.map(p => p.giver_id + p.receiver_id).sort().join(',');
    if (seen.has(key)) return;
    seen.add(key);

    const gave = new Set(picks.map(p => p.giver_id));
    const pending = ids.filter(id => !gave.has(id));
    if (pending.length === 0) {
      finished++;
      assert.equal(new Set(picks.map(p => p.receiver_id)).size, ids.length, 'someone got two gifts');
      assert.ok(picks.every(p => p.giver_id !== p.receiver_id), 'someone drew themselves');
      return;
    }
    for (const giver of pending) {
      const options = validReceivers(giver, ids, picks);
      assert.ok(options.length > 0, `stuck: ${giver} has nobody to draw after ${key}`);
      for (const r of options) walk([...picks, { giver_id: giver, receiver_id: r }]);
    }
  };

  walk([]);
  // Every possible "nobody draws themselves" arrangement of 7 people is reachable: there are 1854.
  assert.equal(finished, 1854);
});
