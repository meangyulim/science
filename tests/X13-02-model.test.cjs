// X13-02 궤도 방정식 모형: node --test tests/X13-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X13/02/X13-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, hypot, atan2, sqrt} = Math;

test('각운동량 1, 이심률 0.6 이면 0.625 AU 와 2.5 AU 사이를 오간다', () => {
  near(M.mid(1), 1); near(M.near(1, .6), .625); near(M.far(1, .6), 2.5);
  near(M.mid(1.25), .64); assert.equal(M.far(1, 1), Infinity);
});

test('0.4 AU 와 1.6 AU 를 오가려면 L 0.8, e 0.6. 1 AU 와 3 AU 면 90°에서 1.5 AU', () => {
  const a = M.make(.4, 1.6); near(a.L, .8); near(a.e, .6);
  const b = M.make(1, 3); near(b.e, .5); near(1 / M.u(b.L, b.e, PI / 2), 1.5);
});

test('시간표의 한 바퀴가 케플러 제3법칙과 같고 r = L² 이면 원', () => {
  for (const [L, e] of [[1, 0], [1, .6], [.8, .3], [1.25, .6]]) near(M.lap(L, e).T, (L * L / (1 - e * e)) ** 1.5, 2e-4);
  const q = M.lap(1, .6); near(q.at(0), -PI); near(q.at(q.T / 2), 0, 1e-3); near(q.at(q.T), PI);
  const w = M.lap(1, 1.2, 6); near(1 / M.u(1, 1.2, w.th1), 6, 1e-9);
});

test('섞인 힘 19% 는 한 번 오가는 데 400°, −44% 는 300°, 36% 는 450°', () => {
  near(M.swing(.19), 400); near(M.turn(.19), 40); near(M.swing(-.44), 300); near(M.swing(.36), 450); near(M.mixFor(90), .36); near(M.swing(0), 360);
});

test('힘을 그대로 적분해도 같은 각에서 다시 가장 가까워지고, 에너지와 각운동량이 그대로다', () => {
  for (const [b, e] of [[.19, .5], [-.21, .4], [.36, .6], [0, .5]]) {
    const T = M.lap2(b, e).T, P = M.fly(b, e, T * 1.08, 1e-3), E0 = M.energy(b, P[0]);
    let th = 0, best = [9, 0];
    for (let i = 1; i < P.length; i++) {
      const [x, y, vx, vy] = P[i], [a, c] = P[i - 1]; th += atan2(a * y - c * x, a * x + c * y);
      if (i > P.length * .6 && hypot(x, y) < best[0]) best = [hypot(x, y), th];
      if (i % 97 === 0) { near(M.energy(b, P[i]), E0, 1e-8); near(x * vy - y * vx, 1, 1e-9); near(1 / hypot(x, y), M.u2(b, e, th), 1e-6); }
    }
    near(best[1] * 180 / PI, M.swing(b), .2); near(best[0], M.near2(b, e), 1e-6);
  }
});

test('궤도에서 힘을 거꾸로 셈하면 닫힌 타원은 1/r², 1/r 이 곧은 선인 나선은 1/r³', () => {
  const E = t => M.u(1, .6, t), S = t => .4 + .15 * t;
  for (const t of [.3, 1.4, 2.8]) { near(M.forceOf(E, t) / E(t) ** 2, -1, 1e-5); near(M.forceOf(S, t) / S(t) ** 3, -1, 1e-5); }
});

test('43″ 는 100 m 앞에서 약 2 cm', () => { near(M.spread(43, 100), .0208, 1e-4); assert.equal(M.MERC.others + M.MERC.left, M.MERC.all); });
