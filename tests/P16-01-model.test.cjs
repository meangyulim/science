// P16-01 열효율과 영구기관 모형: node --test tests/P16-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P16/01/P16-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1000 J 을 받아 700 J 을 버리면 300 J 의 일, 열효율 30%', () => {
  near(M.waste(1000, 70), 700); near(M.work(1000, 70), 300); near(M.eff(1000, 300), 30);
  near(M.eff(800, 800 - 600), 25);
});

test('받은 열은 언제나 일과 버린 열의 합이고, 열효율은 받은 열의 양과 관계없다', () => {
  for (const r of [40, 65, 90]) for (const Q of [500, 800, 1000]) {
    near(M.work(Q, r) + M.waste(Q, r), Q);
    near(M.eff(Q, M.work(Q, r)), 100 - r);
  }
});

test('열을 하나도 버리지 않는 열기관은 없다', () => {
  assert.equal(M.possible(0), false);
  assert.equal(M.possible(40), true);
});

test('100 J 로 민 바퀴는 바퀴마다 5 J 씩 잃으면 20바퀴, 일까지 시키면 더 일찍 멈춘다', () => {
  near(M.turns(100, M.drain(5, 0)), 20);
  near(M.turns(100, M.drain(0, 10)), 10);
  near(M.turns(100, M.drain(3, 2)), 20);
  assert.equal(M.turns(100, 0), Infinity);
});

test('도는 동안 남은 에너지와 빠져나간 에너지의 합이 처음 에너지다', () => {
  for (const t of [0, 3, 11, 39, 40, 99]) { const q = M.spin(100, 5, t); near(q.left + 5 * q.n, 100, 1e-6); near(q.left / 100, q.rate ** 2, 1e-9); }
  near(M.spin(100, 5, 99).n, 20);
  assert.deepEqual([M.spin(100, 0, 7).left, M.spin(100, 0, 7).n], [100, 7]);
});

test('치우친 바퀴는 한 칸 돌 때마다 구슬의 높이가 처음과 같아진다', () => {
  for (const a of [0, .1, .4, .7]) near(M.heightSum(a), M.heightSum(a + Math.PI / 4), 1e-9);
  const p = M.ball(Math.PI / 2), q = M.ball(3 * Math.PI / 2);
  assert.ok(p[0] > 1.4 && q[0] > -1.01 && q[0] < -.99, '오른쪽 구슬이 축에서 더 멀다');
  let right = 0, left = 0;
  for (let i = 0; i < 8; i++) (M.ball(.2 + i * Math.PI / 4)[0] > 0 ? right++ : left++);
  assert.ok(left >= right, '왼쪽에 구슬이 더 많거나 같다');
});

test('물레방아가 퍼 올리는 물은 내려온 물보다 많을 수 없다', () => {
  near(M.fall(10, 2), 200);
  near(M.lifted(10, 2, 0, 0), 10);
  near(M.lifted(10, 2, 40, 0), 8);
  assert.ok(M.lifted(10, 2, 0, 60) < 10);
});
