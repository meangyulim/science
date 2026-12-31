// X13-01 유효 퍼텐셜 모형: node --test tests/X13-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X13/01/X13-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, sqrt} = Math;

test('K = GM/(1 AU) = 8.87 ×10⁸ J/kg, 골짜기 바닥은 l² AU 이고 기울기가 0 이다', () => {
  near(M.K, 1.32712e20 / 1.495979e11 / 1e8, 1e-3);
  for (const l of [.7, 1, 1.24, 1.4]) {
    const r = M.ring(l), h = 1e-5;
    near((M.veff(r + h, l) - M.veff(r - h, l)) / (2 * h), 0, 1e-6);
    near(M.veff(r, l), M.bed(l));
    assert.ok(M.veff(r * 1.1, l) > M.bed(l) && M.veff(r * .9, l) > M.bed(l));
  }
  near(M.ring(1.2), 1.44); near(M.ring(1.2345), 1.524, 1e-3);   // 문제: 1.44배, 화성
});

test('에너지 선과 만나는 두 곳이 가장 가까운 곳과 먼 곳이다', () => {
  for (const [l, h] of [[1, 1.1], [.8, 2], [1.3, .7]]) { const E = M.bed(l) + h; near(M.veff(M.near(l, h), l), E, 1e-9); near(M.veff(M.far(l, h), l), E, 1e-9); }
  near(M.near(1, 1.1), .67, .005); near(M.far(1, 1.1), 1.99, .005);
  near(M.grav(M.near(1, 1.1)) + M.wall(M.near(1, 1.1), 1), -3.34, .005);
  assert.equal(M.far(1, 4.5), Infinity);
});

test('궤도를 따라 세 몫의 합이 그대로이고 케플러 제3법칙이 선다', () => {
  for (const [l, e] of [[1, .498], [.45, .7975], [1, 1.3]]) {
    const o = M.orbit(l, e), E = q => M.K * q.vr ** 2 / 2 + M.wall(q.r, l) + M.grav(q.r), E0 = E(o.at(0));
    for (const t of [.05, .2, .4, .7]) near(E(o.at(t)), E0, 1e-8);
    const h = 1e-5, q = o.at(.2), a = o.at(.2 - h), b = o.at(.2 + h);
    near((b.r - a.r) / (2 * h) / (2 * PI), q.vr, 1e-5); near(q.r * (b.f - a.f) / (2 * h) / (2 * PI), q.vt, 1e-5);
    near(o.at(o.until(.9)).r, .9, 1e-8);
  }
  near(M.orbit(1, 0).T, 1); near(M.orbit(sqrt(1.524), 0).T, 1.881, .001);
});

test('가만히 놓으면 65일 만에 태양에 떨어지고, 옆으로 0.45배로 밀면 0.11 AU 까지만 다가간다', () => {
  near(M.dropTime(1) * 365.25, 64.6, .1); near(M.drop(1, 0), 1, 1e-6); assert.equal(M.drop(1, 1), 0);
  const o = M.orbit(.45, 1 - .45 ** 2); near(o.far, 1); near(o.near, .1127, 1e-4);
  const h = 1e-4, v = (M.drop(1, .1 + h) - M.drop(1, .1 - h)) / (2 * h); near(v * v / 2 - M.GM / M.drop(1, .1), -M.GM, 1e-3);
});

test('힘이 1/rⁿ 일 때 원 궤도 자리의 굽은 정도는 3 − n', () => {
  const h = 1e-4;
  for (const n of [-1, 0, 1, 2, 2.5, 3, 4, 5]) { near((M.well(1 + h, n) - 2 * M.well(1, n) + M.well(1 - h, n)) / h ** 2, 3 - n, 1e-5); near(M.pull(1, n) - M.out(1), 0); }
});

test('n < 3 이면 되돌아오고, n > 3 이면 달아나거나 떨어지고, n = 3 이면 그 자리에 머문다', () => {
  const span = P => [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0]))];
  for (const n of [-1, 1, 2]) { const [a, b] = span(M.track(n, 1.1).P); assert.ok(a > .88 && b < 1.11, `${n}: ${a}, ${b}`); }
  assert.equal(M.track(4, 1.03, {T: 40}).end, 1); assert.equal(M.track(4, .97, {T: 40}).end, -1);
  const [a, b] = span(M.track(3, 1.1).P); near(a, 1.1, 1e-9); near(b, 1.1, 1e-9);
  assert.equal(M.track(3, 1, {L: .97, T: 60}).end, -1); assert.equal(M.track(3, 1, {L: 1.03, T: 60}).end, 1);
});

test('한 바퀴에 출렁이는 횟수는 √(3 − n), 푼 길의 에너지가 지켜진다', () => {
  for (const [n, k] of [[-1, 2], [2, 1], [2.75, .5]]) {
    near(M.beat(n), k);
    const R = M.track(n, 1.01, {T: 8 * PI, N: 8000}), P = R.P; let up = [];
    for (let i = 1; i < P.length - 1; i++) if (P[i][0] > P[i - 1][0] && P[i][0] >= P[i + 1][0]) up.push(P[i][2]);
    near(2 * PI / up[0], k, .02);
    for (let i = 0; i < P.length; i += 1000) near(R.energy(i), R.energy(0), 1e-9);
  }
  const R = M.track(4, .97, {T: 40}); near(R.energy(R.P.length - 2), R.energy(0), 1e-4);
});

test('U = −k/r 의 원 궤도 반지름은 L²/(mk)', () => { const m = 2, k = 5, L = 3, r = L * L / (m * k); near(L * L / (m * r ** 3), k / r ** 2); });
