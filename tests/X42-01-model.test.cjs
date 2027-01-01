// X42-01 여러 겹의 막 모형: node --test tests/X42-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X42/01/X42-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('흡수가 없으면 몇 겹이든, 어떤 색이든, 비스듬해도 R + T = 1', () => {
  for (const N of [0, 1, 3, 8, 15]) for (const nh of [1.5, 2, 2.4]) for (const lam of [400, 470, 550, 700]) near(M.mirR(N, nh, lam) + M.mirT(N, nh, lam), 1);
  for (const n of [1, 1.22, 1.38, 2.4]) for (const d of [0, 50, 137, 300]) for (const s of [0, .5, .9]) for (const p of [0, 1]) { const o = M.stack([[n, d]], 1, 1.5, 550, s, p); near(o.R + o.T, 1); near(o.r[0] ** 2 + o.r[1] ** 2, o.R); near(1.5 / 1 * (o.t[0] ** 2 + o.t[1] ** 2) * (s ? 0 : 1), s ? 0 : o.T); }
});

test('한 겹: 전달 행렬이 (r₁ + r₂e^−2iδ)/(1 + r₁r₂e^−2iδ) 와 같다', () => {
  for (const n of [1.2, 1.38, 2]) for (const d of [30, 100, 210]) { const p = M.r(1, n), q = M.r(n, 1.5), w = 4 * Math.PI * n * d / 550, c = Math.cos(w); near(M.filmR(n, d, 550), (p * p + q * q + 2 * p * q * c) / (1 + p * p * q * q + 2 * p * q * c)); }
});

test('막이 없거나 막 속 파장의 절반이면 유리의 4%, λ/4 이면 가장 적고, n₁ = √n_s 이면 0', () => {
  near(M.filmR(1.38, 0, 550), .04); near(M.filmR(1.38, 550 / 1.38 / 2, 550), .04); near(M.filmR(2, 137.5, 550), .04);
  near(M.quarter(1.38, 550), 99.64, .01); near(M.filmR(1.38, M.quarter(1.38, 550), 550), .0141, 1e-4); near(M.turn(1.38, M.quarter(1.38, 550), 550), 180);
  near(M.filmR(Math.sqrt(1.5), M.quarter(Math.sqrt(1.5), 550), 550), 0, 1e-12);
  for (let d = 0; d <= 199; d++) assert.ok(M.filmR(1.38, d, 550) >= M.filmR(1.38, M.quarter(1.38, 550), 550) - 1e-12 && M.filmR(1.38, d, 550) <= .04 + 1e-12);
});

test('문제: 1.25인 막에서 600 nm 빛은 120 nm, 굴절률 4인 바닥에는 2, 막 속 파장의 절반은 막이 없는 것과 같다', () => {
  near(M.quarter(1.25, 600), 120); let best = 0; for (let d = 0; d <= 200; d++) if (M.filmR(1.25, d, 600) < M.filmR(1.25, best, 600)) best = d; assert.equal(best, 120);
  near(M.filmR(2, 100, 800, 4), 0, 1e-12); near(-M.r(1, 2), 1 / 3); near(-M.r(2, 4), 1 / 3); near(M.filmR(1, 0, 800, 4), .36);
});

test('두 화살표의 합은 정확한 값과 가깝다(여러 번 오간 빛은 아주 적다)', () => {
  for (const n of [1.1, 1.22, 1.38, 1.5]) for (const d of [0, 50, 100, 160]) { const [a, b] = M.two(n, d, 550); near((a[0] + b[0]) ** 2 + (a[1] + b[1]) ** 2, M.filmR(n, d, 550), 6e-4); }
});

test('거울: λ/4 더미의 반사율은 닫힌 식과 같고 겹을 늘리면 1 에 다가간다', () => {
  for (const N of [0, 1, 2, 5, 8, 12]) for (const nh of [1.6, 2, 2.4]) near(M.mirR(N, nh), M.closed(N, nh), 1e-9);
  near(M.mirR(0, 2.4), .04); near(M.mirR(1, 2.4), .37035, 1e-5); assert.ok(M.mirR(8, 2.4) > .999); assert.ok(M.mirR(7, 2.4) < .999);
  for (let N = 1; N < 15; N++) assert.ok(M.mirR(N, 2.4) > M.mirR(N - 1, 2.4));
});

test('기준 색에서는 경계의 화살표가 모두 같은 쪽을 향하고, 다른 색에서는 휘어 짧아진다', () => {
  for (const [x, y] of M.chain(4, 2.4)) { assert.ok(x < 0); near(y, 0, 1e-9); }
  const len = l => { const A = M.chain(6, 2.4, l); return Math.hypot(A.reduce((s, q) => s + q[0], 0), A.reduce((s, q) => s + q[1], 0)); }; assert.ok(len(550) > 2 * len(420));
  assert.ok(M.mirR(8, 2.4, 550) > .999 && M.mirR(8, 2.4, 700) < .4);
});

test('문제: 2.4 로 99% 를 넘기려면 6쌍, 굴절률의 비가 2인 거울은 두 쌍을 더하면 새는 빛이 1/16', () => {
  assert.equal(M.need(.99, 2.4), 6); assert.ok(M.mirR(5, 2.4) < .99 && M.mirR(6, 2.4) > .99);
  const a = 1 - M.closed(5, 2.8, 1.4), b = 1 - M.closed(7, 2.8, 1.4); near(a * 100, .26, .001); near(b * 100, .016, .0005); near(a / b, 16, .05);
});

test('막 더미 속의 전기장은 경계에서 이어지고, 거울이면 깊을수록 작아진다', () => {
  const L = M.pairs(6, 2.4); let Z = 0; for (const q of [[0, 0], ...L]) { Z += q[1]; const a = M.field(L, 1, 1.5, 550, Z - 1e-7), b = M.field(L, 1, 1.5, 550, Z + 1e-7); near(a[0], b[0], 1e-5); near(a[1], b[1], 1e-5); }
  const e = Math.hypot(...M.field(L, 1, 1.5, 550, Z + 50)); near(1.5 * e * e, M.mirT(6, 2.4), 1e-9);
});

test('색: 모두 되돌리면 흰색, 무반사 막은 보랏빛, 딱정벌레는 눕혀 보면 더 짧은 파장', () => {
  for (const v of M.tone(() => 1)) assert.ok(v >= 250); const [R, G, B] = M.tone(l => M.filmR(1.38, 100, l), 1); assert.ok(R > G && B > G + 20, `${R},${G},${B}`);
  const peak = a => { let b = 400; for (let l = 400; l <= 700; l++) if (M.bugR(l, a) > M.bugR(b, a)) b = l; return b; }; near(peak(0), 560, 8); assert.ok(peak(50) < peak(0) - 50, `${peak(0)} ${peak(50)}`);
  const c = M.tone(l => M.bugR(l, 0), .9), d = M.tone(l => M.bugR(l, 60), .9); assert.ok(c[1] > c[2] && d[2] > c[2], `${c} ${d}`);
});
