// G2-10 변위 전류와 맥스웰 방정식 모형: node --test tests/G2-10-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/10/G2-10-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const like = (a, b, e = 1e-3) => assert.ok(Math.abs(a / b - 1) <= e, `${a} ≠ ${b}`);

test('판을 모두 두른 고리의 변위 전류는 도선의 전류와 같다', () => {
  for (const I of [1, 2, 5]) for (const r of [.1, .13, .2]) { near(M.disp(I, r), I); near(M.gap(I, r), M.wire(I, r), 1e-15); }
  like(M.rate(2), 7.19e12); like(M.fluxRate(2, .1), 2 / 8.854e-12);
});

test('전기 선속이 느는 만큼 판에 전하가 쌓인다: ε₀ΔΦ = Δq', () => {
  const I = 2, dt = 1e-9, n = 1000; let E = 0;
  for (let i = 0; i < n; i++) E += M.rate(I) * dt / n;
  like(M.EPS0 * E * M.PLATE, I * dt, 1e-9);
});

test('판 안쪽에서는 반지름에 비례하고, 밖에서는 반비례하며, 판의 가장자리에서 가장 세다', () => {
  near(M.disp(4, .05), 1);                                       // 넓이가 4분의 1
  near(M.gap(4, .05) * 1e6, 4, 1e-6); near(M.gap(4, .1) * 1e6, 8, 1e-6); near(M.wire(4, .05) * 1e6, 16, 1e-6);   // 문제
  near(M.gap(2, .05) * 1e6, 2, 1e-6); near(M.gap(2, .1) * 1e6, 4, 1e-6); near(M.gap(2, .2) * 1e6, 2, 1e-6);
  let best = 0; for (let r = 2; r <= 20; r++) if (M.gap(2, r / 100) > M.gap(2, best / 100 || 1e-6)) best = r;
  assert.equal(best, 10);
});

test('고리를 잘게 나눠 더한 자기장은 μ₀ × 둘러싼 전류', () => {
  for (const r of [.04, .1, .17]) { let s = 0; for (let i = 0; i < 720; i++) s += M.gap(3, r) * 2 * Math.PI * r / 720; like(s, M.ampere(M.disp(3, r)), 1e-9); }
});

test('네 가지 식의 크기: 1 nC → 113 V·m, 0.06 Wb 를 0.02초에 → 3 V, 1 A → 1.26 μT·m', () => {
  like(M.gauss(1e-9), 113, 2e-3); near(M.faraday(.06 / .02), 3); like(M.ampere(1) * 1e6, 1.26, 4e-3);
  like(M.LIGHT, 2.998e8, 1e-4);
});
