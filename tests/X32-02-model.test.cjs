// X32-02 볼츠만 분포와 분배 함수 모형: node --test tests/X32-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X32/02/X32-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const N = [...Array(400).keys()];

test('300 K, 26 meV: kT 25.9 meV, 한 칸에 0.37배, Z 1.58, 바닥 63%, 그다음 23%', () => {
  near(M.kT(300), 25.85, .01); near(M.ratio(26, 300), .366, .001); near(M.Z(26, 300), 1.577, .001); near(M.p(0, 26, 300), .634, .001); near(M.p(1, 26, 300), .232, .001);
  near(M.kT(150), 12.9, .05); near(M.kT(600), 51.7, .05);
});

test('닫힌 식이 하나씩 더한 값과 같고 확률의 합은 1', () => {
  for (const [d, T] of [[26, 300], [10, 800], [80, 120], [38, 400]]) {
    const w = N.map(n => Math.exp(-n * d / M.kT(T))), z = w.reduce((a, b) => a + b), u = w.reduce((a, b, n) => a + b * n * d, 0) / z, u2 = w.reduce((a, b, n) => a + b * (n * d) ** 2, 0) / z;
    near(M.Z(d, T), z, 1e-9 * z); near(M.U(d, T), u, 1e-8 * (1 + u)); near(M.spread(d, T), Math.sqrt(u2 - u * u), 1e-6); near(N.reduce((a, n) => a + M.p(n, d, T), 0), 1, 1e-9);
  }
});

test('U 는 −∂ln Z/∂β, 열용량은 dU/dT 와 흩어진 정도에서 같은 값, S = −∂F/∂T', () => {
  for (const [d, T] of [[26, 300], [26, 60], [50, 700]]) {
    const b = 1 / M.kT(T), h = 1e-6; near(-(M.lnZ(d, b + h) - M.lnZ(d, b - h)) / 2 / h, M.U(d, T), 1e-4 * M.U(d, T)); near(M.lnZ(d, b), Math.log(M.Z(d, T)), 1e-12);
    near((M.U(d, T + .01) - M.U(d, T - .01)) / .02 / M.KB, M.heat(d, T), 1e-5); near(-(M.F(d, T + .01) - M.F(d, T - .01)) / .02 * T, M.TS(d, T), 1e-3);
  }
  near(M.U(26, 300), 15, .05); near(M.F(26, 300), -11.77, .01);
});

test('열원이 크면 내줄 때마다 같은 배수, 작으면 배수가 달라진다', () => {
  const r = 1 / Math.E, n = 1e5, q = Math.round(n * r / (1 - r)); for (const k of [1, 2, 3, 4]) near(M.give(n, q, k), r ** k, 1e-4); assert.ok(Math.abs(M.give(3, 6, 2) - M.give(3, 6, 1) ** 2) > .02);
});

test('오르내리는 규칙의 평형이 볼츠만 분포다', () => {
  const r = M.ratio(26, 300), L = 40; let p = Array(L).fill(1 / L);
  for (let i = 0; i < 6000; i++) { const q = Array(L).fill(0); p.forEach((v, n) => { q[M.step(n, r, 0, 0) < L ? n + 1 < L ? n + 1 : n : n] += v * .5 * r; q[n] += v * .5 * (1 - r); q[n ? n - 1 : 0] += v * .5; }); p = q; }
  for (let n = 0; n < 8; n++) near(p[n], M.p(n, 26, 300), 1e-6);
  assert.equal(M.step(0, r, .9, 0), 0); assert.equal(M.step(3, r, .1, r - .01), 4); assert.equal(M.step(3, r, .1, r + .01), 3);
  const c = M.crowd(40, 26, 300); assert.equal(c.filter(n => n === 0).length, 25);
});

test('문제: 36 meV 는 600 K 에서 절반, 60 meV 는 300 K 에서 약 10%, 공기는 약 8.5 km', () => {
  near(M.ratio(36, 600), .5, .002); assert.ok(Math.abs(M.ratio(36, 590) - .5) > .004 && Math.abs(M.ratio(36, 610) - .5) > .004); near(M.ratio(60, 300), .098, .001); near(M.scale() / 1000, 8.5, .05);
});

test('문제: 세 겹 위 칸이면 37.5%, Z = 1.5 는 38 meV 에서 400 K, 두 겹 바닥을 식히면 2, 두 계의 Z 는 곱', () => {
  near(M.part(1, [0, Math.log(5)], [1, 3]), .375, 1e-12); near(M.Z(38, 400), 1.5, .005); assert.ok(Math.abs(M.Z(38, 390) - 1.5) > .015 && Math.abs(M.Z(38, 410) - 1.5) > .015);
  near(M.sum([0, 60], [2, 5]), 2, 1e-12); const A = [0, .7, 1.3], B = [0, .4]; near(M.sum(A.flatMap(a => B.map(b => a + b))), M.sum(A) * M.sum(B), 1e-12);
});

test('극한: 차면 Z 는 1, 아주 뜨거우면 Z 는 kT/d, U 는 kT 에 가까워진다', () => { near(M.Z(26, 30), 1, 1e-4); near(M.Z(1, 5000) / (M.kT(5000)), 1, .002); near(M.U(1, 5000) / M.kT(5000), 1, .002); near(M.heat(1, 5000), 1, 1e-5); });
