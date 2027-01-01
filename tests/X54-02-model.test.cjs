// X54-02 수소의 지름 방향 확률 모형: node --test tests/X54-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/02/X54-02-model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('지름 방향 확률의 합은 1이고, 같은 l 의 다른 상태는 겹치지 않는다', () => {
  for (const {n, l} of M.ST) for (const Z of [1, 2, 3]) near(M.add(r => M.P(n, l, r, Z), 0, M.far(n, Z) * 1.6, 6000), 1, 1e-6);
  for (const [a, b, l] of [[1, 2, 0], [1, 3, 0], [2, 3, 0], [2, 3, 1]]) near(M.add(r => r * r * M.R(a, l, r) * M.R(b, l, r), 0, 90, 8000), 0, 1e-6);
});

test('확률은 밀도 곱하기 껍질의 넓이이고, 1s 의 밀도는 핵에서 1/π 로 가장 크다', () => {
  for (const {n, l} of M.ST) for (const r of [.3, 1, 4.4, 9]) near(M.P(n, l, r), M.D(n, l, r) * M.area(r), 1e-12);
  near(M.D(1, 0, 0), 1 / Math.PI, 1e-12); near(M.P(1, 0, 0), 0);
  assert.ok(M.D(1, 0, .1) < M.D(1, 0, 0)); near(M.R(2, 0, .7), (1 - .35) * Math.exp(-.35) / Math.SQRT2, 1e-12);
});

test('가장 잘 발견되는 거리: 1s, 2p, 3d 는 n²a₀/Z 이고 2s 는 (3 + √5)a₀', () => {
  near(M.top(1, 0), 1, 1e-4); near(M.top(2, 1), 4, 1e-4); near(M.top(3, 2), 9, 1e-4);
  near(M.top(2, 0), 3 + Math.sqrt(5), 1e-4); near(M.top(3, 1), 12, 1e-3); near(M.top(2, 1, 2), 2, 1e-4); near(M.top(1, 0, 2), .5, 1e-4);
  near(M.peaks(2, 0)[0], 3 - Math.sqrt(5), 1e-4);
});

test('평균 거리는 (3n² − l(l+1))a₀/2Z 이다', () => {
  for (const {n, l} of M.ST) for (const Z of [1, 2, 3]) near(M.add(r => r * M.P(n, l, r, Z), 0, M.far(n, Z) * 1.6, 6000), M.mean(n, l, Z), 1e-4);
  near(M.mean(1, 0), 1.5); near(M.mean(2, 0), 6); near(M.mean(2, 1), 5); near(M.mean(3, 1), 12.5);
});

test('마디의 수는 n − l − 1 이고 2s 의 마디는 2a₀ 에 있다', () => {
  for (const {n, l} of M.ST) for (const Z of [1, 2, 3]) { assert.equal(M.nodes(n, l, Z).length, n - l - 1); assert.equal(M.peaks(n, l, Z).length, n - l); }
  near(M.nodes(2, 0)[0], 2, 1e-9); near(M.nodes(3, 1)[0], 6, 1e-9);
});

test('a₀ 안에서 발견될 확률: 1s 는 1 − 5e⁻² ≈ 32%, 2s 는 약 3.4%, 2p 는 약 0.37%', () => {
  near(M.within(1, 0, 1), 1 - 5 * Math.exp(-2), 1e-9); near(M.in1s(1), .3233, 1e-4);
  near(M.within(2, 0, 1), .0343, 1e-4); near(M.within(2, 1, 1), .00366, 1e-5);
  near(1 - M.in1s(1.5), .423, 1e-3);
});

test('문제: 마디가 1개이고 평균이 12.5a₀ 인 상태는 3p 하나뿐이다', () => {
  const hit = []; for (const {n, l, k} of M.ST) for (const Z of [1, 2, 3]) if (M.nodes(n, l, Z).length === 1 && Math.abs(M.mean(n, l, Z) - 12.5) < .01) hit.push(k + Z);
  assert.deepEqual(hit, ['3p1']);
});

test('고전 입자가 되돌아오는 곳에서 유효 퍼텐셜이 에너지와 같고, 2s 만 핵까지 간다', () => {
  for (const u of [0, .5]) near(M.veff(1, M.swing(2, 1, u)), M.level(2), 1e-6);
  near(M.swing(2, 0, 0), 0, 1e-6); near(M.swing(2, 0, .5), 8, 1e-6); near(M.swing(2, 1, 0), 4 - 2 * Math.SQRT2, 1e-6);
  near(M.seen(0), 3); near(M.seen(8), 1, 1e-9); near(M.seen(M.swing(2, 1, 0)), 1.1, .02);
});

test('잰 거리의 평균과 a₀ 안의 몫이 셈한 값과 맞는다', () => {
  const F = M.finds(1, 0, 1000); near(F.reduce((a, b) => a + b, 0) / 1000, 1.5, .02); near(F.filter(r => r < 1).length / 1000, .323, .005);
  const a = M.finds(2, 0, 1000).filter(r => r < 1).length, b = M.finds(2, 1, 1000).filter(r => r < 1).length; assert.equal(a, 34); assert.equal(b, 4);
});
