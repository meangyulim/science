/* X14-01 평형점 근처의 진동: 작은 흔들림의 어림, 정확한 주기, 처음 조건 */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const M = require(path.join(__dirname, '../physics/X14/01/X14-01-model.js'));
const {PI, sqrt, abs, cos, sin} = Math, near = (a, b, e) => assert.ok(abs(a - b) <= e, `${a} ≠ ${b} (±${e})`);
const QS = [0, 1, 2, 3, 4, 5];

test('바닥은 모두 U = 0, 힘 0 이고 힘은 −dU/dx, 굽은 정도는 U″ 이다', () => {
  for (const q of QS) {
    near(M.U(q, 0), 0, 1e-12); near(M.F(q, 0), 0, 1e-12); const h = 1e-4;
    for (const x of [-.4, .1, .7]) near(M.F(q, x), -(M.U(q, x + h) - M.U(q, x - h)) / 2 / h, 1e-5);
    near((M.U(q, h) - 2 * M.U(q, 0) + M.U(q, -h)) / h / h, M.curv(q), 1e-5);
  }
  assert.deepEqual([0, 1, 2, 3].map(q => +M.curv(q).toFixed(9)), [4, 1, 9, 4]);
  for (const x of [-.3, .2, .5]) near(M.U(5, x), (1 + x) ** 4 - 2 * (1 + x) ** 2 + 1, 1e-12);       // 문제의 U = x⁴ − 2x²
});

test('흔들리는 동안 에너지가 그대로이고 왼쪽 끝의 높이도 같다', () => {
  for (const q of QS) for (const A of [.1, .5, 1]) {
    const w = M.swing(q, A), E = M.U(q, A);
    w.X.forEach((x, i) => near(M.U(q, x) + w.V[i] ** 2 / 2, E, 2e-6 * (1 + E))); near(M.U(q, w.left), E, 2e-3 * E); near(w.at(0), A, 1e-9); near(w.at(w.T), A, 1e-6);
  }
});

test('적분한 주기가 풀이로 구한 주기와 같다', () => {
  for (const q of [0, 1, 2, 3, 4]) for (const A of [.05, .3, .55, 1, 1.2]) near(M.swing(q, A).T, M.period(q, 1, A), 2e-4 * M.period(q, 1, A));
  near(M.period(1, 1, 1), 2 * PI * 1.0663, 1e-3); near(M.period(4, 1, 1), 3.7081, 1e-3);                  // 진자 1 rad, U = x⁴
});

test('폭이 작아지면 어디서나 2π√(m/U″) 로 간다', () => {
  for (const q of [0, 1, 2, 3, 5]) { near(M.period(q, 1, .01) / M.small(q, 1), 1, 2e-4); near(M.ratio(q, .001), 1, 0); }
  near(M.small(0, 1), PI, 1e-12); near(M.small(1, 1), 2 * PI, 1e-12); near(M.small(2, 1), 2 * PI / 3, 1e-12); near(M.small(0, 4) / M.small(0, 1), 2, 1e-12);
  for (const q of [0, 1, 2]) assert.ok(M.bend(q, 1 / 32) < .035 && M.bend(q, 1 / 32) < M.bend(q, .5));
});

test('문제의 답: 2 rad/s, 10% 늦어지는 폭 약 0.55 m, 깊이만 다른 골짜기, 평평한 바닥', () => {
  near(sqrt(M.curv(5) / 2), 2, 1e-12);
  assert.deepEqual([.4, .45, .5, .55, .6, .65].filter(A => abs(M.ratio(0, A) - 1.1) < .02), [.5, .55]);
  near(M.small(3, 1), M.small(0, 1), 1e-12); near(M.period(4, 1, .5), 2 * M.period(4, 1, 1), 1e-9);
  near(M.ratio(0, 1), 1.29, .005); near(M.ratio(1, 1), 1.066, .001); assert.ok(M.ratio(2, 1) < .85);
});

test('처음 조건: 진폭 · 위상으로 쓴 식이 처음 자리와 속도로 푼 해와 같다', () => {
  for (const [x, v, w] of [[6, -16, 2], [3, 12, 3], [-5, 20, 2.5], [0, -8, 4], [7, 0, 2]]) {
    near(M.pos(x, v, w, 0), x, 1e-12); near(M.vel(x, v, w, 0), v, 1e-12);
    for (const t of [.2, 1.1, 3]) { near(M.pos(x, v, w, t), x * cos(w * t) + v / w * sin(w * t), 1e-12); near(M.pos(x, v, w, t) ** 2 + (M.vel(x, v, w, t) / w) ** 2, M.amp(x, v, w) ** 2, 1e-9); }
    near(M.pos(x, v, w, PI / w), -x, 1e-12); near(M.pos(x, v, w, PI / 2 / w), v / w, 1e-12);            // 반 바퀴 뒤에는 속도와 상관없이 −x₀, 4분의 1바퀴 뒤에는 v₀/ω
  }
  near(M.amp(6, -16, 2), 10, 1e-12); near(M.amp(3, 12, 3), 5, 1e-12); near(M.phase(0, -8, 2) * 180 / PI, 90, 1e-9); near(M.pos(5, 14, 2, PI / 4), 7, 1e-12);
});
