// M24-01 열기관의 순환 과정 모형: node --test tests/M24-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M24/01/M24-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('고리가 둘러싼 넓이가 한 바퀴에 한 일이다', () => {
  for (const [Q, r] of [[1000, 10], [600, 6], [1200, 14]]) near(M.area(M.loop(Q, r, 4000)), M.work(Q, r), .2);
});

test('밀어 준 일 − 눌러 준 일 = 남은 일, 두 일은 곡선 아래의 넓이', () => {
  const side = (Q, r, a, n = 4000) => { let s = 0, p = M.at(Q, r, a); for (let i = 1; i <= n; i++) { const c = M.at(Q, r, a + i / n * .999999); s += (p.P + c.P) / 2 * (c.V - p.V) * 100; p = c; } return Math.abs(s); };
  near(side(1000, 10, 1), M.pressing(10), .2); near(side(1000, 10, 2.4), M.pushing(1000, 10), .2);
  near(M.pushing(1000, 10) - M.pressing(10), M.work(1000, 10), 1e-9);
});

test('받은 열 = 한 일 + 버린 열, 버린 열은 0 이 되지 않는다', () => {
  for (let r = 6; r <= 14; r++) { near(M.work(1000, r) + M.waste(1000, r), 1000); assert.ok(M.waste(1000, r) > 500); }
  near(M.work(1000, 10), 369, .1);
});

test('더 세게 누를수록 열효율이 커지고, 연료의 양과는 상관없다', () => {
  for (let r = 6; r < 14; r++) assert.ok(M.eff(r + 1) > M.eff(r));
  assert.ok(M.eff(12) < .4 && M.eff(13) >= .4);
  near(M.work(1200, 10) / 1200, M.work(400, 10) / 400);
});

test('네 행정이 차례로 이어지고 압력이 끊어지지 않는다', () => {
  let p = M.at(1000, 10, 0), k = [];
  for (let q = 0; q < M.TURN; q += .001) { const c = M.at(1000, 10, q); assert.ok(Math.abs(c.P - p.P) < 1 && Math.abs(c.V - p.V) < .01, `${q}`); if (k.at(-1) !== c.k) k.push(c.k); p = c; }
  assert.deepEqual(k, [0, 1, 2, 3]);
  assert.ok(M.squeezed(14) + M.jump(1200, 14) < 90);
});

test('같은 1 kWh: 석탄 28 kg 에서 0.35 kg 으로, 이산화탄소 68 kg 에서 0.34 kg 으로', () => {
  near(M.fuel(0, 1), 27.9, .05); near(M.fuel(3, 1), .35, .005); near(M.co2(0, 1), 68.1, .1); near(M.co2(4, 1), .337, .001);
  for (let i = 1; i < 5; i++) assert.ok(M.co2(i, 1) < M.co2(i - 1, 1) && M.ENG[i].e > M.ENG[i - 1].e && M.ENG[i].y > M.ENG[i - 1].y);
  /* 열효율 40% 를 60% 로 바꾸면 연료는 3분의 1 이 줄어든다 */
  near(1 - (1 / .6) / (1 / .4), 1 / 3);
  assert.ok(M.co2(4, 10) < 5 && M.co2(3, 10) > 5);
});
