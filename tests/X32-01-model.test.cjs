// X32-01 상태 수와 온도 모형: node --test tests/X32-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X32/01/X32-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('원자 셋에 알갱이 셋이면 10가지: 늘어놓은 수와 식이 같다', () => {
  assert.equal(M.ways(3, 3), 10);
  for (let N = 1; N < 6; N++) for (let q = 0; q < 7; q++) { const L = M.list(N, q); assert.equal(L.length, M.ways(N, q)); assert.equal(new Set(L.map(String)).size, L.length); for (const s of L) assert.equal(s.reduce((a, b) => a + b, 0), q); }
});

test('3 + 3 원자가 6개를 나누면 28 63 90 100 90 63 28, 합은 한 덩어리로 센 462', () => {
  assert.deepEqual(M.all(3, 3, 6), [28, 63, 90, 100, 90, 63, 28]);
  for (const [L, R, q] of [[3, 3, 6], [5, 3, 6], [2, 7, 9]]) assert.equal(M.all(L, R, q).reduce((a, b) => a + b, 0), M.ways(L + R, q));
});

test('아무 원자에서나 아무 원자로 건너뛰면 상태마다 똑같이 자주 나온다', () => {
  /* 상태 사이의 이동 확률이 앞뒤로 같다: i → j 로 갈 수 있으면 j → i 로도 같은 확률로 돌아온다 */
  const L = M.list(4, 3), at = new Map(L.map((s, i) => [String(s), i])), P = L.map(() => L.map(() => 0));
  L.forEach((s, k) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) { const r = [...s]; if (r[i]) { r[i]--; r[j]++; } P[k][at.get(String(r))] += 1 / 12; } });
  let p = L.map((_, i) => (i ? 0 : 1)); for (let n = 0; n < 400; n++) p = p.map((_, j) => p.reduce((a, v, i) => a + v * P[i][j], 0));
  for (const v of p) near(v, 1 / L.length, 1e-9);
});

test('문제: 원자 4개 알갱이 5개는 56가지, 왼쪽 원자가 5개면 4개일 때가 가장 많다(70 × 6 = 420)', () => {
  assert.equal(M.ways(4, 5), 56); assert.deepEqual(M.all(5, 3, 6), [28, 105, 225, 350, 420, 378, 210]); assert.equal(M.top(5, 3, 6), 4);
});

test('봉우리의 너비는 원자 수의 제곱근에 반비례한다: 1만 배면 100분의 1', () => {
  near(M.width(3e4) / M.width(3), .01, 1e-12);
  for (const N of [300, 30000]) { let s = 0, v = 0; const w = M.width(N); for (let i = -60; i <= 60; i++) { const x = i * w / 10, p = M.shape(N, .5 + x); s += p; v += p * x * x; } near(Math.sqrt(v / s) / w, 1, .01); }
});

test('ln Ω 의 기울기가 1/T: 한 알의 배수와 온도 식이 맞는다', () => {
  for (const [N, q] of [[100, 300], [300, 100], [200, 160]]) { near(Math.log(M.ways(4, 9)), M.S(4, 9), 1e-9); near(M.S(N, q + 1) - M.S(N, q), Math.log(M.gain(N, q)), 1e-8); near(M.S(N, q - 1) - M.S(N, q), Math.log(M.lose(N, q)), 1e-8); near(M.TH / (M.S(N, q + .5) - M.S(N, q - .5)), M.T(N, q), .015 * M.T(N, q)); }
  near(M.T(100, 300), 723, .1); near(M.T(300, 100), 150, .1); near(M.T(100, 100), 300, .1); near(M.T(300, 300), 300, .1);
  near(M.lose(100, 300), .75, .01); near(M.gain(300, 100), 3.96, .01); near(M.lose(100, 300) * M.gain(300, 100), 2.98, .01);
});

test('전체 S 가 가장 큰 자리에서 두 온도가 같다', () => {
  for (const [A, B] of [[100, 300], [200, 300], [50, 300]]) { let k = 0, b = -1; for (let a = 5; a < 396; a += .5) { const s = M.S(A, a) + M.S(B, 400 - a); if (s > b) { b = s; k = a; } } near(k, M.meet(A, B, 400), 2.5); near(M.T(A, M.meet(A, B, 400)), M.T(B, 400 - M.meet(A, B, 400)), 1e-9); }
  near(M.meet(200, 300, 400), 160); near(M.T(200, 160), 256.5, .1);
});

test('열은 뜨거운 쪽에서 흐르고 전체 S 는 줄지 않는다', () => {
  const P = M.relax(100, 300, 400, 300, .25, .02, 900); near(P.at(-1), 100, .5);
  for (let i = 1; i < P.length; i++) { assert.ok(P[i] <= P[i - 1] + 1e-9); assert.ok(M.S(100, P[i]) + M.S(300, 400 - P[i]) >= M.S(100, P[i - 1]) + M.S(300, 400 - P[i - 1]) - 1e-9 || P[i] < 101.5); }
});

test('벽은 압력이 같아지는 2 : 1 에서 멈춘다', () => near(M.wall(20, 10, .25, .06, 2.4, .02, 600).at(-1), 2 / 3, .003));

test('아주 뜨거우면 진동자 하나의 평균 에너지는 kT, 원자마다 100개면 0.5% 안쪽', () => {
  const t = 1 / Math.log(1.01); near(M.mean(t), 100, 1e-9); near(100 / t, 1, .006); assert.ok(M.mean(.1) < 1e-4);
});

test('자릿수: 92378 과 17자리 수를 곱하면 22자리', () => {
  const a = M.digits(10, 10), b = M.digits(30, 30); assert.equal(String(a), '92378'); assert.equal(String(b).length, 17); assert.equal(String(a * b).length, 22); near(Number(b) / M.ways(30, 30), 1, 1e-9);
  near(M.S(10, 10), 11.43, .01); near(M.S(30, 30), 38.62, .01);
});
