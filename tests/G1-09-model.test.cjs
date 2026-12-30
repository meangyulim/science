// G1-09 각운동량 보존 모형: node --test tests/G1-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/09/G1-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('팔을 0.8 m 에서 0.2 m 로 오므리면 회전 관성 4 → 1, 빠르기 6 → 24 rad/s', () => {
  near(M.inertia(.8), 4); near(M.inertia(.2), 1); near(M.angmom(6), 24);
  near(M.omega(.8, 6), 6); near(M.omega(.2, 6), 24);
});

test('Iω 는 그대로이고 회전 운동 에너지는 72 J 에서 288 J 로 늘어난다', () => {
  for (const r of [.2, .35, .5, .8]) for (const w of [3, 6, 9]) near(M.inertia(r) * M.omega(r, w), M.angmom(w));
  near(M.energy(.8, 6), 72); near(M.energy(.2, 6), 288); near(M.work(.2, 6), 216);
});

test('늘어난 에너지는 팔을 조금씩 당긴 일을 더한 값과 같다', () => {
  let W = 0; const n = 40000, d = .6 / n;
  for (let i = 0; i < n; i++) { const r = .8 - (i + .5) * d; W += M.ARM * r * M.omega(r, 6) ** 2 * d; }   // 당기는 힘 mω²r
  near(W, 216, 1e-3);
});

test('합치기 · 문제: 0.4 m 면 회전 관성 1.6, 15 rad/s, 180 J', () => {
  near(M.inertia(.4), 1.6); near(M.omega(.4, 6), 15); near(M.energy(.4, 6), 180);
});

test('실에 맨 공: 거리가 절반이면 속력은 2배, 각속도는 4배이고 1초에 쓸고 간 넓이는 같다', () => {
  const w = t => (M.swept(t + 1e-6) - M.swept(t - 1e-6)) / 2e-6;
  for (const t of [1, 4.5, 5.7, 6.9, 8]) near(M.rope(t) ** 2 * w(t), 1, 1e-6);
  near(M.rope(8), .5); near(w(8), 4, 1e-6); near(M.rope(8) * w(8), 2, 1e-6);
  near(M.swept(M.T1), 4); near(M.swept(M.T2 - 1e-9), M.swept(M.T2 + 1e-9), 1e-6);
});

test('20 rad/s 로 도는 바퀴를 뒤집으면 사람이 8 을 받아 의자가 2 rad/s 로 돈다', () => {
  near(M.wheelL(20), 4); near(M.upL(180, 20), -4); near(M.manL(180, 20), 8); near(M.chair(180, 20), 2);
  for (const a of [0, 40, 90, 130, 180]) near(M.upL(a, 20) + M.manL(a, 20), 4);
  near(M.manL(90, 20), 4); near(M.chair(90, 20), 1); near(M.chair(0, 20), 0);
  near(M.torque(8, 2), 4); near(M.torque(8, 1), 8);
});

test('문제: 30 rad/s 면 3 rad/s, 1.5 rad/s 로 돌리려면 120°, 별이 100분의 1 로 줄면 1만 배', () => {
  near(M.wheelL(30), 6); near(M.chair(180, 30), 3); near(M.chair(120, 20), 1.5); near(M.shrink(.01), 1e4, 1e-6);
});
