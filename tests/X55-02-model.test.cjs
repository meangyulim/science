// X55-02 두 상태의 섞임 모형: node --test tests/X55-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X55/02/X55-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, a = -3, b = 3, N = 6000) => { let s = 0; const h = (b - a) / N; for (let i = 0; i < N; i++) s += f(a + (i + .5) * h) * h; return s; };
/* 따로 셈한 방법: 격자로 나눈 슈뢰딩거 방정식을 누메로프로 쏘아 본다 */
const shoot = (r, dv, E) => { const X = 2.4, N = 24000, h = 2 * X / N, V = x => { const a = Math.abs(x); return a > r / 2 && a < r / 2 + M.W ? (x < 0 ? -M.V0 + dv / 2 : -M.V0 - dv / 2) : 0; }; let p = 0, q = 1e-8; for (let i = 1; i < N; i++) { const n = 2 * q - p + h * h * M.K * (V(-X + i * h) - E) * q; p = q; q = n; } return q; };

test('우물 하나: 바닥 상태 −1.228 eV, 둘째 묶인 상태는 없고, 모양의 확률은 1', () => {
  near(M.E0, -1.2279, 1e-4); assert.ok(Math.sqrt(M.K * M.V0) * M.W / 2 < Math.PI / 2); near(sum(x => M.shape1(M.V0).f(x) ** 2), 1, 1e-4);
});

test('두 우물의 진짜 해: 다른 방법(격자로 쏘기)에서도 그 에너지에서 꼬리가 뒤집힌다', () => {
  for (const [r, dv] of [[.25, 0], [.25, .3], [.4, -.2]]) for (const E of M.levels(r, dv)) assert.ok(shoot(r, dv, E - .002) * shoot(r, dv, E + .002) < 0, `${r} ${dv} ${E}`);
});

test('진짜 해의 확률은 1 이고 두 모양은 직교한다. 똑같은 우물이면 반반', () => {
  for (const [r, dv] of [[.2, 0], [.3, .2], [.5, -.4]]) {
    const a = M.wave(r, dv, 0), b = M.wave(r, dv, 1);
    near(sum(x => a(x) ** 2), 1, 1e-3); near(sum(x => b(x) ** 2), 1, 2e-3); near(sum(x => a(x) * b(x)), 0, 2e-3);
  }
  near(sum(x => M.wave(.25, 0, 0)(x) ** 2, -3, 0), .5, 1e-3); near(M.wave(.25, 0, 1)(0), 0, 1e-6);
});

test('가까울수록 크게 갈라지고, 멀면 우물 하나의 에너지로 돌아간다', () => {
  for (let r = .15; r < .6; r += .05) assert.ok(M.delta(r) > M.delta(r + .05));
  near(M.delta(.25), .108, 5e-4); near(M.levels(1.1, 0)[0], M.E0, 2e-3); near(M.levels(1.1, 0)[1], M.E0, 2e-3);
});

test('2×2 표의 고윳값은 진짜 해와 가깝다: 간격은 1% 안, 자리는 0.006 eV 안', () => {
  for (const r of [.2, .25, .3, .4, .6]) for (const dv of [-.6, -.3, 0, .1, .4, .6]) {
    const L = M.levels(r, dv), P = M.pair(r, dv);
    near((P[1] - P[0]) / (L[1] - L[0]), 1, .01); near(P[0], L[0], .006); near(P[1], L[1], .006);
    near(P[1] - P[0], M.gap(M.delta(r), M.eps(dv)), 1e-9);
  }
  for (const r of [.25, .4]) { const L = M.levels(r, 0), Q = M.lcao(r, 0); near(Q[0], L[0], .002); near(Q[1], L[1], .004); }
});

test('비껴가는 준위: 깊이가 같을 때 가장 좁고(2Δ), 멀리서는 따로일 때의 차 ε 로 간다', () => {
  const D = M.delta(.3); near(M.gap(D, 0), 2 * D); for (const e of [-.5, -.1, .1, .5]) assert.ok(M.gap(D, e) > 2 * D && M.gap(D, e) > Math.abs(e));
  near(M.gap(.001, .5), .5, 1e-5); near(M.leftLow(D, 0), .5); assert.ok(M.leftLow(D, -.5) > .95 && M.leftLow(D, .5) < .05);
});

test('문제의 답: −1.0 과 −1.4, 옆자리 −0.15 이면 간격 0.50 eV. 0.22 eV 는 거리 0.25 nm 하나뿐', () => {
  const [a, b] = M.eig(-1, -1.4, -.15); near(b - a, .5); near((a + b) / 2, -1.2);
  const ok = []; for (let i = 3; i <= 12; i++) if (Math.abs(2 * M.delta(i * .05) - .216) < .01) ok.push(i * 5); assert.deepEqual(ok, [25]);
});

test('오가는 확률: 합은 1, Δ²/(Δ² + (ε/2)²) sin², 주기 h/2Δ', () => {
  for (const [D, e] of [[.1, 0], [.1, .2], [.15, .4]]) for (const t of [0, 1.7, 6, 13]) {
    const A = M.amp(D, e, t), l = A.l[0] ** 2 + A.l[1] ** 2, r = A.r[0] ** 2 + A.r[1] ** 2;
    near(l + r, 1, 1e-12); near(r, M.right(D, e, t), 1e-12); near(M.right(D, e, t + M.period(D, e)), r, 1e-9); assert.ok(r <= M.most(D, e) + 1e-12);
  }
  near(M.period(.1), 20.678, 1e-3); near(M.right(.1, 0, M.period(.1) / 2), 1); near(M.period(.1) / 2, 10.34, 5e-3);
  near(M.most(.1, .2), .5); near(M.most(.1, .4), .2); near(M.most(.15, .3), .5); assert.ok(M.period(.1, .4) < M.period(.1, 0));
});

test('진폭은 2×2 슈뢰딩거 방정식을 한 걸음씩 푼 값과 같다', () => {
  const D = .1, e = .15, dt = .0005, h = M.HBAR; let L = [1, 0], R = [0, 0];
  const f = (a, b) => { const hl = [0, 1].map(i => e / 2 * a[i] - D * b[i]), hr = [0, 1].map(i => -D * a[i] - e / 2 * b[i]); return [[hl[1] / h, -hl[0] / h], [hr[1] / h, -hr[0] / h]]; };
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];
  for (let i = 0; i < 16000; i++) { const [p, q] = f(L, R), [u, v] = f(add(L, p, dt / 2), add(R, q, dt / 2)); L = add(L, u, dt); R = add(R, v, dt); }
  const A = M.amp(D, e, 8); near(L[0], A.l[0], 1e-5); near(L[1], A.l[1], 1e-5); near(R[0], A.r[0], 1e-5); near(R[1], A.r[1], 1e-5);
});

test('확률 구름의 넓이는 늘 1, 반 주기 뒤에는 오른쪽에 모인다', () => {
  for (const t of [0, 4, 10.34]) near(sum(M.cloud(.1, 0, t)), 1, 2e-3);
  assert.ok(sum(M.cloud(.1, 0, 0), -3, 0) > .97); assert.ok(sum(M.cloud(.1, 0, 10.34), 0, 3) > .97); near(M.delta(M.reach(.1)), .1, 1e-6);
});

test('수소 분자 이온(두 모양만 섞은 어림): 0.132 nm 에서 −1.76 eV, 뺀 모양은 묶이지 않는다. 암모니아는 41.9 ps', () => {
  near(M.ionMin(), .132, 1e-3); near(M.ion(M.ionMin(), 1), -1.76, 5e-3); for (let R = .05; R < .5; R += .01) assert.ok(M.ion(R, -1) > 0);
  near(M.NH3.gap, 9.87e-5, 1e-7); near(M.NH3.T, 41.9, .05);
});
