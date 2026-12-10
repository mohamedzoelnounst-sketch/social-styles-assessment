import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreLetters, quadrantDistribution, dominantQuadrant } from './scoring.ts';

test('letter tally', () => {
  assert.deepEqual(scoreLetters(['T', 'T', 'A', 'C', 'E', 'C']), { T: 2, A: 1, E: 1, C: 2 });
});

test('quadrant distribution sums to 100% and 60 points', () => {
  const d = quadrantDistribution({ T: 10, A: 5, E: 3, C: 12 });
  assert.equal(d.reduce((n, r) => n + r.value, 0), 60);
  assert.ok(Math.abs(d.reduce((n, r) => n + r.percent, 0) - 100) < 1e-9);
  const by = Object.fromEntries(d.map((r) => [r.key, r.value]));
  assert.deepEqual(by, { analytical: 17, driving: 22, amiable: 8, expressive: 13 });
});

test('dominant quadrant equals the largest slice for every possible result', () => {
  for (let t = 0; t <= 15; t++) for (let c = 0; c <= 15; c++) {
    const s = { T: t, A: 15 - t, C: c, E: 15 - c };
    const top = quadrantDistribution(s).sort((x, y) => y.value - x.value);
    assert.equal(dominantQuadrant(s), top[0].key);
    assert.ok(top[0].value > top[1].value, 'no ties at the top');
  }
});
