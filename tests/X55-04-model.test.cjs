// X55-04 동일 입자 모형: node --test tests/X55-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X55/04/X55-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const two = (f, N = 160) => { let s = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s += f((i + .5) / N, (j + .5) / N); return s / N / N; };
const one = (f, N = 2000) => { let s = 0; for (let i = 0; i < N; i++) s += f((i + .5) / N); return s / N; };

test('두 입자를 찾을 확률의 합은 세 종류 모두 1', () => {
  for (const [a, b] of M.PAIR) for (const k of [0, 1, 2]) near(two((x, y) => M.prob(k, a, b, x, y)), 1, 1e-9);
});
test('자리를 바꾸면 더한 모양은 그대로, 뺀 모양은 부호만 바뀌고 같은 자리에서 0', () => {
  for (const [a, b] of M.PAIR) for (const [x, y] of [[.2, .7], [.31, .44], [.9, .15]]) {
    near(M.psi(1, a, b, x, y), M.psi(1, a, b, y, x)); near(M.psi(2, a, b, x, y), -M.psi(2, a, b, y, x));
    near(M.psi(2, a, b, x, x), 0); near(M.prob(1, a, b, x, x), 2 * M.prob(0, a, b, x, x));
  }
  assert.ok(Math.abs(M.prob(0, 1, 2, .2, .7) - M.prob(0, 1, 2, .7, .2)) > .1);
  /* 같은 상태 둘을 빼면 어디서나 0 */
  near(two((x, y) => M.prob(2, 1, 1, x, y)), 0);
});
test('같은 자리 확률: 구별되는 둘의 2배와 0배', () => {
  for (const [a, b] of M.PAIR) for (const k of [0, 1, 2]) near(one(x => M.prob(k, a, b, x, x)), M.same(k), 1e-6);
});
test('제곱 평균 거리의 식은 수치 적분과 같고 더한 < 구별 < 뺀 차례', () => {
  for (const [a, b] of M.PAIR) {
    near(one(x => M.phi(a, x) * x * M.phi(b, x)), M.xab(a, b), 1e-6); near(one(x => x * x * M.phi(a, x) ** 2), M.x2n(a), 1e-6);
    for (const k of [0, 1, 2]) near(two((x, y) => (x - y) ** 2 * M.prob(k, a, b, x, y)), M.dist2(k, a, b), 1e-4);
  }
  for (const [a, b] of [[1, 2], [2, 3]]) assert.ok(M.dist2(1, a, b) < M.dist2(0, a, b) && M.dist2(0, a, b) < M.dist2(2, a, b));
  near(M.dist2(0, 1, 2), .1033, 1e-4); near(M.xab(1, 2), -.1801, 1e-4); near(M.dist2(2, 1, 2), .1682, 1e-4); near(M.dist2(1, 1, 2), .0384, 1e-4);
  near(M.dist(1, 1, 2), .196, 1e-3); near(M.dist(0, 1, 2), .321, 1e-3); near(M.dist(2, 1, 2), .410, 1e-3); near(M.dist(2, 2, 3), .473, 1e-3);
  /* 1과 3은 좌우 대칭이 같아 ⟨x⟩ 가 0 이고 셋이 같다 */
  near(M.xab(1, 3), 0); near(M.dist2(1, 1, 3), M.dist2(2, 1, 3)); near(M.dist(0, 1, 3), .332, 1e-3);
  /* 맞추기의 답은 하나뿐 */
  let c = 0; for (const [a, b] of M.PAIR) for (const k of [0, 1, 2]) if (M.dist(k, a, b) > .46) c++; assert.equal(c, 1);
});
test('사이 거리의 분포는 합이 1, 제곱 평균이 맞고, 뽑은 점도 그 거리를 따른다', () => {
  for (const k of [0, 1, 2]) {
    near(one(r => M.sep(k, 1, 2, r), 300), 1, 2e-3); near(one(r => r * r * M.sep(k, 1, 2, r), 300), M.dist2(k, 1, 2), 1e-3);
    const p = M.sample(k, 1, 2, 4000).slice(0, 4000); near(Math.sqrt(p.reduce((s, [x, y]) => s + (x - y) ** 2, 0) / 4000), M.dist(k, 1, 2), .012);
  }
  for (const [a, b] of M.PAIR) for (const k of [0, 1, 2]) for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) assert.ok(M.prob(k, a, b, i / 60, j / 60) < 8.1);
});
test('N 개의 바닥 에너지', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => M.units(0, n)), [1, 2, 6, 10, 19, 28]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => M.units(1, n)), [1, 5, 14, 30, 55, 91]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => M.units(2, n)), [1, 2, 3, 4, 5, 6]);
  const h = 6.62607e-34, m = 9.10938e-31, e = 1.602177e-19; near(M.E1, h * h / (8 * m * 1e-18) / e, 1e-4);
  near(M.energy(0, 5), 7.14, .01); near(M.energy(1, 3), 5.26, .01);
  /* 14E₁ 을 만드는 답은 스핀이 나란한 셋 하나뿐 */
  let c = 0; for (const f of [0, 1, 2]) for (let n = 1; n <= 6; n++) if (M.units(f, n) === 14) c++; assert.equal(c, 1);
  /* 많아지면 전자의 에너지는 N³/12 에 가까워진다 */
  near(M.units(0, 400) / (400 ** 3 / 12), 1, .01);
});
