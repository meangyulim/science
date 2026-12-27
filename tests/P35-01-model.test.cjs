// P35-01 에너지띠와 전기 전도 모형: node --test tests/P35-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P35/01/P35-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('원자 N개가 모이면 계단 하나가 N개로 갈라지고 가운데는 그대로다', () => {
  for (const N of [1, 2, 5, 12]) {
    const L = M.split(N, 1, -7);
    assert.equal(L.length, N);
    near(L.reduce((a, b) => a + b, 0) / N, -7, 1e-9);
    for (let i = 1; i < N; i++) assert.ok(L[i] > L[i - 1]);
    near(L[N - 1] - L[0], M.width(N, 1), 1e-9);
  }
});

test('원자가 많을수록 촘촘해지지만 띠의 폭은 끝없이 늘지 않는다', () => {
  for (let N = 2; N < 60; N++) { assert.ok(M.step(N + 1, 1) < M.step(N, 1)); assert.ok(M.width(N + 1, 1) > M.width(N, 1)); }
  assert.ok(M.width(1e6, 1) <= 2.8 + 1e-9); near(M.width(1e6, 1), 2.8, 1e-6);
  near(M.gap(1e6, 1), 2.2, 1e-6);
});

test('멀리 떨어지면 갈라지지 않고, 가까울수록 띠가 넓어지고 띠 간격이 줄어든다', () => {
  assert.ok(M.width(12, 3) < .02);
  for (let d = 1; d < 2.9; d += .1) { assert.ok(M.width(12, d) > M.width(12, d + .1)); assert.ok(M.gap(12, d) < M.gap(12, d + .1)); }
  near(M.gap(1, 1), 5);
});

test('규소는 1 cm³ 에 약 10¹⁰개, 다이아몬드는 하나도 뛰어넘지 못한다', () => {
  assert.ok(M.count(1, 25) > .99e10 && M.count(1, 25) < 1.01e10);
  assert.ok(M.count(2, 25) < 1e-20); assert.ok(M.count(2, 200) < 1);
  /* 원자 수조 개에 하나꼴 */
  assert.ok(M.ATOMS / M.count(1, 25) > 4e12 && M.ATOMS / M.count(1, 25) < 8e12);
});

test('데우면 규소는 잘 흐르고 구리는 덜 흐른다', () => {
  const si = M.count(1, 100) / M.count(1, 25), cu = M.flow(0, 100) / M.flow(0, 25);
  assert.ok(si > 90 && si < 130, `${si}`);
  near(cu, 298.15 / 373.15, 1e-9);
  assert.equal(M.count(0, 100), M.count(0, 25));
  for (let c = 0; c < 200; c += 25) { assert.ok(M.flow(1, c + 25) > M.flow(1, c)); assert.ok(M.flow(0, c + 25) < M.flow(0, c)); }
});

test('같은 온도에서 띠 간격이 클수록 전류가 작다', () => {
  assert.ok(M.flow(0, 25) > 1e10 * M.flow(1, 25)); assert.ok(M.flow(1, 25) > 1e30 * M.flow(2, 25));
  near(M.flow(0, 25), 1);
});

test('큰 수를 읽기 쉽게 적는다', () => {
  assert.equal(M.sci(8.5e22), '9×10²²'); assert.equal(M.sci(1.02e10), '10¹⁰'); assert.equal(M.sci(1), '1'); assert.equal(M.sci(.8), '0.8');
  assert.equal(M.sci(1e-28, 1), '0'); assert.equal(M.sci(5.1e-12), '5×10⁻¹²'); assert.equal(M.sci(0), '0');
});
