// X23-02 자기 모멘트 모형: node --test tests/X23-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X23/02/X23-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('50번 감은 20 cm² 고리에 1 A 면 0.1 A·m², 돌림힘은 많아야 1 mN·m', () => {
  near(M.moment(1, 20), .1); near(M.torque(1, 20, 90), 1); near(M.energy(1, 20, 0), -1); near(M.energy(1, 20, 180), 1);
  near(M.SA * M.SB * 1e4, 20);
});

test('네 변의 힘을 더하면 0 이고, 돌림힘을 더하면 μ × B 가 된다', () => {
  for (const th of [0, 30, 60, 90, 140, 180]) {
    const S = M.sides(1, th), F = [0, 1, 2].map(i => S.reduce((s, q) => s + q.F[i], 0)), T = S.reduce((s, q) => M.cross(q.at, q.F).map((v, i) => s[i] + v), [0, 0, 0]);
    F.forEach(v => near(v, 0, 1e-12)); near(T[0], 0, 1e-12); near(T[2], 0, 1e-12); near(T[1], M.torque(1, 20, th), 1e-12);
  }
  near(Math.abs(M.sides(1, 60)[0].F[2]), 25);
});

test('돌림힘은 에너지 곡선의 기울기다', () => { for (const th of [20, 75, 130]) near((M.energy(1, 20, th + .01) - M.energy(1, 20, th - .01)) / (.02 * Math.PI / 180), M.torque(1, 20, th), 1e-6); });

test('문제: 1.2 A 를 30° 로 붙들면 0.6 mN·m, 2 A 고리를 60° 에서 180° 로 돌리는 일은 3 mJ', () => {
  near(M.torque(1.2, 20, 30), .6, 1e-12); near(M.energy(2, 20, 180) - M.energy(2, 20, 60), 3, 1e-12);
  let W = 0; for (let i = 0; i < 12000; i++) W += M.torque(2, 20, 60 + (i + .5) / 100) * Math.PI / 18000; near(W, 3, 1e-6);
});

test('작은 흔들림은 0.63초, 크게 흔들면 늦어지고 에너지는 그대로다', () => {
  near(M.period0(1, 20), .6283, 1e-4); near(M.period(1, 20, 10) / M.period0(1, 20), 1.0019, 1e-4); near(M.period(1, 20, 120) / M.period0(1, 20), 1.3729, 1e-3);
  const S = M.swing(120, 100), n = Math.round(M.period(1, 20, 120) / S.dt); near(S.P[n], 120, .02);
  for (let i = 0; i < S.P.length; i += 211) near(S.V[i] ** 2 / 2 - 100 * Math.cos(S.P[i] * Math.PI / 180), -100 * Math.cos(120 * Math.PI / 180), 1e-4);
});

test('같은 길이를 두 번 감은 원의 모멘트는 한 번 감은 원의 절반', () => near(M.wound(1, 2) / M.wound(1, 1), .5));

test('고르지 않은 자기장: 기울기는 센 쪽(가운데)을 향한다', () => { for (const x of [.3, 1, 2]) { near((M.axis(x + 1e-5) - M.axis(x - 1e-5)) / 2e-5, M.slope(x), 1e-6); assert.ok(M.slope(x) < 0 && M.slope(-x) > 0); } });

test('고리 0.5, 원판 0.25, 공 0.2 μA·m² 이지만 비율은 모두 q/2m', () => {
  near(M.mu(0, 100), .5, 1e-12); near(M.mu(1, 100), .25, 1e-12); near(M.mu(2, 100), .2, 1e-12); near(M.ang(0, 100), 10, 1e-12); near(M.ang(1, 100), 5, 1e-12);
  for (const k of [0, 1, 2]) for (const w of [20, 100, 240]) near(M.ratio(k, w), M.Q / (2 * M.MASS) * 1e3, 1e-9);
  near(M.mu(1, 200), M.mu(0, 100), 1e-12); near(M.current(100), 15.915, .001);
});

test('원판과 공: 얇은 고리로 나눠 더해도 같다', () => {
  const s = M.rings(5, 100); near(s.reduce((a, r) => a + r.mu, 0), .25, 1e-12); near(s.reduce((a, r) => a + r.L, 0), 5, 1e-12); near(s.reduce((a, r) => a + r.q, 0), 1, 1e-12);
  s.forEach(r => near(r.mu / r.L, .05, 1e-12));
  let I = 0, V = 0; const n = 400; for (let i = 0; i < n; i++) { const z = -1 + (2 * i + 1) / n, r2 = 1 - z * z; V += r2; I += r2 * r2 / 2; } near(I / V, 2 / 5, 1e-4);   // 공을 원판으로 잘라 더한 회전 관성 계수
});

test('전하만 고리에 있고 질량은 원판이면 비율이 2배', () => { near(M.mixed(0, 1), 2, 1e-12); for (const k of [0, 1, 2]) near(M.mixed(k, k), 1, 1e-12); });

test('수소의 전자: 2.2 × 10⁶ m/s, 5.3 × 10⁻¹¹ m 이면 약 9.3 × 10⁻²⁴ A·m²(보어 자석)', () => {
  near(M.orbit(2.2e6, 5.3e-11) * 1e24, 9.34, .01); near(M.bohr * 1e24, 9.274, .01);
  assert.ok(M.surface() > 100 && M.surface() < 200, String(M.surface()));
});

test('세차: 길이와 기운 각이 그대로이고, 비율이 2배면 2배 빨리 돈다', () => {
  const go = w => { let v = [Math.sin(.6), Math.cos(.6), 0]; for (let i = 0; i < 1000; i++) v = M.precess(v, w, .001); return v; };
  const a = go(1), b = go(2); near(Math.hypot(...a), 1, 1e-9); near(a[1], Math.cos(.6), 1e-9); near(Math.abs(Math.atan2(a[2], a[0])), 1, 1e-6); near(Math.abs(Math.atan2(b[2], b[0])), 2, 1e-6);
});
