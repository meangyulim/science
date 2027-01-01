// X43-01 페르마의 원리 모형: node --test tests/X43-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X43/01/X43-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('구조 요원: 36 m 에서 6.5 + 13 = 19.5초로 가장 빠르고 sin θ / v 가 같다', () => {
  const r = M.rescue(36); near(r.t1, 6.5); near(r.t2, 13); near(r.t, 19.5); near(r.s1, 12 / 13); near(r.s2, 4 / 13); near(r.k1, r.k2); near(M.best(), 36, 1e-6);
  for (let x = 0; x <= 44; x += .5) assert.ok(M.rescue(x).t >= 19.5 - 1e-9);
  near(M.rescue(M.straight()).t, 22.19, .01); near(M.rescue(44).t, 20.12, .01);
});
test('바닥은 평평하다: 4 m 빗나가도 0.2초 안쪽, 비탈에서는 1초 넘게 벌어진다', () => {
  assert.ok(M.rescue(32).t - 19.5 < .2 && M.rescue(40).t - 19.5 < .2); assert.ok(M.rescue(12).t - M.rescue(20).t > 1);
});
test('기울기 = sin θ₁/v₁ − sin θ₂/v₂, 20 m 에서 1 m 옮기면 약 0.2초 준다', () => {
  for (const x of [5, 20, 40]) near(M.rescue(x).slope, (M.rescue(x + 1e-4).t - M.rescue(x - 1e-4).t) / 2e-4, 1e-6);
  near(M.rescue(21).t - M.rescue(20).t, -.21, .01); near(M.rescue(20).s1, .8);
});
test('극한: 빠르기가 같으면 곧은 길, 오리발(3 m/s)이면 약 30 m, 모래가 아주 빠르면 수직', () => {
  near(M.best(4, 4), M.straight(), 1e-6); console.log('오리발', M.best(6, 3), M.rescue(M.best(6, 3), 6, 3)); near(M.rescue(M.best(6000, 2), 6000, 2).s2, 0, .001);
});
test('렌즈: 두께 4.8 cm 이면 모든 높이의 광학 거리가 31.2 cm', () => {
  near(M.EDGE, 31.2); for (let y = 0; y <= 6; y += .5) near(M.path(y, 4.8, 1.5).o, 31.2, 1e-9);
  near(M.gap(0, 1.5), 80); near(M.gap(4.8, 1.5), 0, 1e-9); near(M.need(1.75), 3.2); for (let y = 0; y <= 6; y += 1) near(M.path(y, 3.2, 1.75).o, 31.2, 1e-9);
});
test('렌즈: 스넬 법칙으로 따라간 빛도 그때만 한 점에 모인다', () => {
  for (const [D, n] of [[4.8, 1.5], [3.2, 1.75]]) for (const y of [-5.5, -2, 1, 4, 5.8]) near(M.trace(y, D, n).hit, 0, 1e-6);
  assert.ok(M.trace(4, 3, 1.5).hit > 1); assert.ok(M.trace(4, 6, 1.5).hit < -1);
  for (let D = 0; D <= 7.2; D += .4) for (const n of [1.3, 1.5, 2]) for (const y of [0, 2, 4, 6]) assert.ok(M.trace(y, D, n).pts.flat().every(isFinite), `${D} ${n} ${y}`);
});
test('신기루: 처진 포물선 가운데 0.15 가 가장 빠르고 곧은 길보다 길다', () => {
  const t = M.air(.15), f = M.air(0); near(f.T, 1, 1e-9); near(t.T, .9605, .001); assert.ok(t.L > 1.04); for (const s of [0, .05, .1, .14, .16, .2, .25]) assert.ok(M.air(s).T >= t.T - 1e-9, s);
});
test('거울: 평평하면 가장 짧고 타원이면 모두 같고 더 휘면 가장 길다', () => {
  for (const x of [1, 3, 5, -4]) { assert.ok(M.bounce(x, 0) > 20); near(M.bounce(x, 1), 20, 1e-9); assert.ok(M.bounce(x, 2) < 20); } near(M.bounce(0, 2), 20);
});
