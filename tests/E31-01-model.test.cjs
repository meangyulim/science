// E31-01 확률 파동 모형: node --test tests/E31-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E31/01/E31-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = w => { let s = 0; for (let x = -38; x <= 38; x += 4) s += M.prob(x, w); return s; };

test('스크린을 칸으로 다 덮으면 찍힐 확률의 합이 1이다', () => { for (const w of [0, 1, 2]) near(sum(w), 1, 1e-3); });

test('두 틈이면 10 mm마다 밝고 그 사이는 어둡다. 틈을 하나 막으면 어둡던 자리의 확률이 오히려 커진다', () => {
  near(M.power(0), 100);
  for (const x of [10, 20]) assert.ok(M.power(x) > 5 * M.power(x + 5) && M.power(x) > 5 * M.power(x - 5), `${x}`);
  assert.ok(M.power(5) < 1);
  assert.ok(M.prob(5, 1) > 3 * M.prob(5, 0));
  assert.ok(M.prob(5, 1) / 2 > M.prob(5, 0), '판에 막히는 전자가 늘어난 것까지 세어도 커진다');
});

test('하나하나는 제멋대로여도 많이 보내면 확률대로 모인다', () => {
  const r = M.dice(7), hit = n => { let k = 0; for (let i = 0; i < n; i++) if (Math.abs(M.place(r(), 0)) < 2) k++; return k; };
  const p = M.prob(0, 0);
  near(hit(20000) / 20000, p, .01);
  assert.ok(p > .1 && p < .25);
});

test('막대의 눈금은 1, 2, 5, 10 … 10000', () => assert.deepEqual([0, 1, 2, 3, 6, 9, 12].map(M.count), [1, 2, 5, 10, 100, 1000, 10000]));

test('등이 밝을수록 많이 들키고, 들킨 만큼 어두운 줄이 메워진다', () => {
  near(M.seen(0), 0); assert.ok(M.seen(10) > .97);
  near(M.dark(0), 0); near(M.dark(3), 49, .5);
  for (let b = 0; b < 10; b++) assert.ok(M.dark(b + 1) > M.dark(b));
  for (const b of [1, 3, 6]) near(M.watched(5, b) / M.watched(0, b) * 100, M.dark(b), 9);
  near(M.watched(12, 4), M.seen(4) * M.dens(12, 2) + M.missed(4) * M.dens(12, 0));
});
