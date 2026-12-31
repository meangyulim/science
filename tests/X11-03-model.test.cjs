// X11-03 환산 질량 모형: node --test tests/X11-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X11/03/X11-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('환산 질량: 같으면 절반, 한쪽이 아주 무거우면 가벼운 쪽, 언제나 가벼운 쪽보다 작다', () => {
  near(M.reduced(2, 2), 1); near(M.reduced(3, 1), .75); near(M.reduced(1, 1e9), 1, 1e-8); near(M.reduced(12, 16), 6.857, 1e-3);
  for (let a = 1; a <= 40; a++) for (let b = 1; b <= 40; b++) assert.ok(M.reduced(a, b) < Math.min(a, b) && M.reduced(a, b) >= Math.min(a, b) / 2);
});

test('태양과 목성: 약 12.5 m/s, 11.9년, 도는 중심은 태양 표면 바로 밖', () => {
  const p = M.pair(1, 5.2); near(p.v1, 12.5, .06); near(p.T, 11.86, .02); near(p.r1, 74.2, .2); assert.ok(p.r1 > M.RSUN && p.r1 < 1.1 * M.RSUN);
  near(p.q * M.SUN, 1 - p.q, 1e-12); near(p.v1 * M.SUN, p.v2, 1e-6);
});

test('두 물체를 따로 적분한 상대 운동이 질량 μ 인 물체 하나의 운동과 같다', () => {
  const m1 = 2, m2 = 1, G = 1, mu = M.reduced(m1, m2);
  let A = [0, 0, 0, -.25], B = [1, 0, 0, .5], S = [1, 0, 0, .75]; const h = 1e-4;
  const acc = (dx, dy) => { const r = Math.hypot(dx, dy), F = G * m1 * m2 / r ** 3; return [F * dx, F * dy]; };
  const kick = q => { const [fx, fy] = acc(B[0] - A[0], B[1] - A[1]); A[2] += fx / m1 * q; A[3] += fy / m1 * q; B[2] -= fx / m2 * q; B[3] -= fy / m2 * q; const [gx, gy] = acc(S[0], S[1]); S[2] -= gx / mu * q; S[3] -= gy / mu * q; };
  for (let i = 0; i < 30000; i++) { kick(h / 2); for (const p of [A, B, S]) { p[0] += p[2] * h; p[1] += p[3] * h; } kick(h / 2); }
  near(B[0] - A[0], S[0], 1e-6); near(B[1] - A[1], S[1], 1e-6); near(m1 * A[0] + m2 * B[0], 1, 1e-6);
});

test('찌그러진 궤도: 가까울 때 1 − e, 멀 때 1 + e, 같은 시간에 쓸고 간 넓이가 같다', () => {
  near(M.kepler(.4, 0).r, .6); near(M.kepler(.4, Math.PI).r, 1.4);
  const area = u => { const a = M.kepler(.4, u), b = M.kepler(.4, u + .01); return (a.x * b.y - a.y * b.x) / 2; };
  near(area(.3), area(2.6), 1e-6);
});

test('3 kg 와 1 kg 를 3 N 으로 당기면 0.75 kg 하나를 당긴 것과 같은 때에 만난다', () => {
  const p = M.pull(3, 1, 3, 2); near(p.a1, 1); near(p.a2, 3); near(p.a, 3 / M.reduced(3, 1)); near(p.t, 1); near(p.a1 / 2 * p.t ** 2 + p.a2 / 2 * p.t ** 2, 2);
});

test('문제: 거리가 4분의 1이면 별의 속력은 2배, 관측한 별은 목성 3배와 4 AU', () => {
  near(M.pair(1, 1.3).v1 / M.pair(1, 5.2).v1, 2, 1e-6); near(M.pair(3, 4).T, 8, .02); near(M.pair(3, 4).v1, 42.6, .2);
  near(M.pair(1, 1.3).r1 / M.pair(1, 5.2).r1, .25); near(M.pair(1, 5.2).T / M.pair(1, 1.3).T, 8);
});

test('H–Cl 은 약 87 THz, D–Cl 은 약 0.72배', () => {
  const h = M.freq(480, M.reduced(1, 35)), d = M.freq(480, M.reduced(2, 35)); near(h, 86.8, .1); near(d, 62.2, .1); near(d / h, .717, .002);
  near(M.wave(h), 2886, 15); near(M.wave(86.52), 2886, 1); near(M.wave(62.7), 2091, 1); near(M.K, 3.906, .001);
});

test('떨림: 두 원자의 운동량이 언제나 반대로 같고, 고정점에서 자른 두 용수철의 박자가 서로 같다', () => {
  const [a, b] = M.split(1, 3, 1); near(a, -.75); near(b, .25); near(1 * a + 3 * b, 0);
  const k = 480; near(k * (1 + 3) / 3 / 1, k / M.reduced(1, 3), 1e-9); near(k * (1 + 3) / 1 / 3, k / M.reduced(1, 3), 1e-9);
});

test('두 원자를 직접 적분한 주기가 √(k/μ) 와 같다', () => {
  let x1 = -.75, x2 = .25, v1 = 0, v2 = 0, t = 0; const h = 1e-4, k = 4;
  for (;;) { const o = x2 - x1, F = k * o; v1 += F / 1 * h; v2 -= F / 3 * h; x1 += v1 * h; x2 += v2 * h; t += h; if (o > 0 && x2 - x1 <= 0) break; }
  near(t, Math.PI / 2 / Math.sqrt(k / .75), 1e-3);
});

test('문제: Cl 이 35 에서 37 로 바뀌면 약 0.1%, 2 u 와 2 u 면 1 u 하나와 같다', () => {
  const r = M.freq(480, M.reduced(1, 37)) / M.freq(480, M.reduced(1, 35)); near(1 - r, .0008, .0001);
  near(M.reduced(2, 2), 1); assert.ok(M.reduced(2, 3) > 1.19 && M.reduced(2, 1) < .67);
});
