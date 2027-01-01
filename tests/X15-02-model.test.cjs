// X15-02 라그랑주 방정식 모형: node --test tests/X15-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X15/02/X15-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {RAD} = M, D = a => a * RAD;

test('쐐기 1 kg, 30°: 빗면으로 8 m/s², 쐐기는 3.46 m/s², 땅에서 본 빗면 쪽 가속도는 5 그대로', () => {
  near(M.down(D(30), 1), 8); near(M.back(D(30), 1), 2 * Math.sqrt(3)); near(M.pull(D(30)), 5);
  near(M.down(D(30), 1) - M.back(D(30), 1) * Math.cos(D(30)), 5); near(M.back(D(30), 1) * Math.cos(D(30)), 3);
});

test('두 라그랑주 방정식을 만족한다', () => {
  for (const th of [15, 30, 45, 60]) for (const m of [.5, 1, 4, 10]) {
    const q = M.down(D(th), m), X = -M.back(D(th), m);
    near((m + 1) * X + q * Math.cos(D(th)), 0);               // X 의 식: 가로 운동량이 그대로
    near(q + X * Math.cos(D(th)), 10 * Math.sin(D(th)));      // q 의 식
  }
});

test('뉴턴의 법칙으로 푼 값과 같다: 수직항력이 쐐기를 민다', () => {
  for (const th of [20, 30, 55]) for (const m of [.5, 1, 3]) {
    const N = M.press(D(th), m); near(N * Math.sin(D(th)), m * M.back(D(th), m), 1e-12);
    const ax = -M.back(D(th), m) + M.down(D(th), m) * Math.cos(D(th)), ay = -M.down(D(th), m) * Math.sin(D(th));
    near(N * Math.sin(D(th)), ax, 1e-12); near(N * Math.cos(D(th)) - 10, ay, 1e-12);
  }
  near(M.press(D(30), 1), 6.928, 1e-3);
});

test('1 m 내려왔을 때: 4 와 1.73 m/s, 토막 8 + 1.5 − 6 = 3.5 J, 쐐기 1.5 J, 잃은 5 J', () => {
  const s = M.slide(D(30), 1, 1); near(s.t, .5); near(s.qd, 4); near(s.Xd, -Math.sqrt(3)); near(s.own, 8); near(s.ride, 1.5); near(s.mix, -6); near(s.block, 3.5); near(s.wedge, 1.5); near(s.lost, 5); near(s.v, Math.sqrt(7)); near(s.vx, Math.sqrt(3));
  for (const [th, m, q] of [[40, 2, .7], [20, .5, 1.3], [60, 6, .4]]) { const r = M.slide(D(th), m, q); near(r.block + r.wedge, r.lost, 1e-12); near(r.own + r.ride + r.mix, r.block, 1e-12); near(m * r.Xd + r.vx, 0, 1e-12); }
});

test('문제: 0.5 kg 쐐기면 10 m/s², 3 kg 이면 0.3 m 물러난다', () => {
  near(M.down(D(30), .5), 10); near(M.shift(D(30), 3, M.WAY), .3); near(M.WAY * Math.cos(D(30)), 1.2);
  near(-M.slide(D(30), 3, M.WAY).X, .3, 1e-12);
});

test('극한: 무거운 쐐기면 g sinθ, 아주 가벼운 쐐기면 토막이 곧장 떨어진다', () => {
  near(M.down(D(30), 1e9), 5, 1e-6); near(M.back(D(30), 1e9), 0, 1e-6);
  const q = M.down(D(30), 1e-9); near(q * Math.sin(D(30)), 10, 1e-6); near(q * Math.cos(D(30)) - M.back(D(30), 1e-9), 0, 1e-6);
});

test('고리 20 cm: 경계 7.07 rad/s, 10 rad/s 면 60°, 깊이는 g/ω²', () => {
  near(M.edge(.2), 7.0711, 1e-4); near(M.seat(5, .2), 0); near(M.seat(7, .2), 0); near(M.seat(10, .2) / RAD, 60);
  near(M.depth(10, .16), .1); near(M.depth(10, .24), .1); near(M.depth(10, .08), .08);
  for (const R of [.12, .2, .4]) near(R * Math.cos(M.seat(12, R)), 10 / 144);
});

test('60° 에서 높이의 몫 100 mJ, 도는 몫 150 mJ. 자리에서는 유효 퍼텐셜이 평평하고 가장 낮다', () => {
  near(M.lift(D(60), .2), .1); near(M.spin(D(60), 10, .2), .15);
  for (const [w, R] of [[10, .2], [5, .2], [14, .1], [6, .4]]) { const a = M.seat(w, R), U = x => M.veff(x, w, R); assert.ok(U(a + .05) > U(a) && U(a - .05) > U(a)); near(M.acc(a, 0, w, R), 0, 1e-9); }
  assert.ok(M.veff(.05, 10, .2) < M.veff(0, 10, .2));       // 맨 아래는 봉우리
});

test('작은 떨림: 10 rad/s 면 0.73초, 7.5 rad/s 면 1.83초, 5 rad/s 로 돌 때 맨 아래에서는 5 rad/s', () => {
  near(2 * Math.PI / M.rate(10, .2), .7255, 1e-3); near(2 * Math.PI / M.rate(7.5, .2), 1.829, 2e-3); near(M.rate(5, .2), 5);
  for (const [w, R] of [[10, .2], [7.5, .2], [5, .2]]) {
    const a0 = M.seat(w, R), L = M.run(a0 + .01, w, R, 3); let c = [];
    for (let i = 1; i < L.A.length; i++) if ((L.A[i - 1] - a0) * (L.A[i] - a0) < 0) c.push(i * L.h);
    near(c[2] - c[0], 2 * Math.PI / M.rate(w, R), .02);
  }
});

test('저항이 없으면 ½mR²θ̇² + 유효 퍼텐셜이 그대로이고, 저항이 있으면 자리에 닿는다', () => {
  const L = M.run(.3, 10, .2, 6), k0 = M.kept(.3, 0, 10, .2); for (let i = 0; i < L.A.length; i += 50) near(M.kept(L.A[i], L.V[i], 10, .2), k0, 1e-9);
  near(M.run(.05, 10, .2, 8, 5).A.at(-1) / RAD, 60, .01); near(M.run(.4, 5, .2, 8, 5).A.at(-1), 0, 1e-3);
});

test('문제: 45° 에 세우려면 8.4 rad/s 쯤, 아주 빨리 돌려도 90° 를 넘지 못한다', () => {
  near(Math.sqrt(10 / (.2 * Math.SQRT1_2)), 8.409, 1e-3); near(M.seat(8.4, .2) / RAD, 44.9, .1); assert.ok(M.seat(100, .2) / RAD < 90 && M.seat(100, .2) / RAD > 89);
});
