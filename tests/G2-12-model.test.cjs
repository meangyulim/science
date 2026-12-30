// G2-12 여러 고리 회로 모형: node --test tests/G2-12-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/12/G2-12-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('12 V, 9 V, 가운데 2 Ω: 2.5 A 와 1 A 가 모여 3.5 A, 매듭의 높이 7 V', () => {
  const q = M.solve(12, 9, 2); near(q.I1, 2.5); near(q.I2, 1); near(q.I3, 3.5); near(q.V, 7); near(M.node(12, 9, 2), 7);
});

test('12 V, 6 V, 가운데 4 Ω: 약한 전지에는 −0.6 A 가 흐른다', () => {
  const q = M.solve(12, 6, 4); near(q.I1, 2.4); near(q.I2, -.6); near(q.I3, 1.8); near(q.V, 7.2);
});

test('매듭의 법칙과 두 고리의 법칙이 언제나 맞고, 전지가 준 만큼 저항이 쓴다', () => {
  for (const E1 of [3, 9, 15]) for (const E2 of [3, 7, 12]) for (const R of [1, 4, 10]) {
    const q = M.solve(E1, E2, R);
    near(q.I1 + q.I2, q.I3); near(E1 - M.RA * q.I1 - R * q.I3, 0); near(E2 - M.RB * q.I2 - R * q.I3, 0); near(E1 - M.RA * q.I1 + M.RB * q.I2 - E2, 0);
    near(M.node(E1, E2, R), q.V); near(E1 * q.I1 + E2 * q.I2, M.RA * q.I1 ** 2 + M.RB * q.I2 ** 2 + R * q.I3 ** 2);
    near(M.line1(E1, R, q.I1), q.I2); near(M.line2(E2, R, q.I1), q.I2);   // 두 직선이 만나는 점
  }
});

test('문제: 12 V 둘과 5 Ω 이면 2 A, 9 V 전지가 쉬려면 6 Ω', () => {
  const q = M.solve(12, 12, 5); near(q.I1, 1); near(q.I3, 2); near(M.rest(12, 9), 6); near(M.solve(12, 9, 6).I2, 0); near(M.solve(12, 9, 6).I1, 1.5);
});

test('브리지: R₁/R₂ = R₃/Rₓ 이면 가운데 전류가 0 이고 전지의 전압과 상관없다', () => {
  for (const X of [120, 180, 240, 300]) for (const v of [3, 6, 9]) near(M.ig(M.balance(X), X, v), 0);
  near(M.right(75, 150), 4); near(M.left(), 4); near(M.right(100, 150), 3.6); near(M.balance(260), 130); near(M.balance(180), 90);
});

test('브리지의 가운데 전류: 떼어 놓고 구한 값과 다섯 가지를 모두 푼 값이 같다', () => {
  for (const [r, x] of [[50, 100], [100, 150], [150, 300], [200, 120]]) { const q = M.full(r, x); near(M.ig(r, x), q.g, 1e-12); assert.equal(Math.sign(M.ig(r, x)), Math.sign(M.left() - M.right(r, x))); }
});

test('체중계의 금속박 넷: 0.2% 늘고 줄면 5 V 전지에서 10 mV', () => { near(M.scale(.002) * 1000, 10, 1e-9); near(M.scale(0), 0); near(M.scale(.001) * 1000, 5, 1e-9); });

test('5 kg 짜리 전자저울에 2 kg: 350 Ω 이 0.28 Ω 바뀌고 5 V 에서 4 mV', () => { const d = .002 * 2 / 5; near(M.GAUGE * d, .28, 1e-9); near(M.scale(d) * 1000, 4, 1e-9); near(M.balance(240), 120); });
