// X21-02 영상 전하 모형: node --test tests/X21-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X21/02/X21-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, cos, sin, hypot, sqrt} = Math;

test('영상 전하를 두면 판 위는 어디나 0 V 이고 전기장이 판에 수직이다', () => {
  const cs = M.plane(100, 5); for (const y of [0, 1, -3, 8, 30]) { near(M.volt(cs, 0, y), 0, 1e-12); near(M.field(cs, 0, y)[1], 0, 1e-12); assert.ok(M.field(cs, 0, y)[0] < 0); }
});

test('100 nC, 5 cm 면 9 mN. 80 nC 이 4 mN 을 받는 거리는 6 cm', () => { near(M.pull(100, 5), 9); near(M.pull(80, 6), 4); near(M.pull(100, 10), 2.25); near(M.force(100, -100, 10), -9); });

test('판에 모인 전하는 표면의 전기장과 맞고, 모두 더하면 꼭 −q', () => {
  /* σ = ε₀E: 상수를 빼면 E/(4π) */
  for (const y of [0, 2, 7]) near(M.sigma(100, 5, y), M.field(M.plane(100, 5), 0, y)[0] / (4 * PI), 1e-9);
  near(M.rings(100, 5, 5000, 400000), -100, .15); near(M.rings(100, 5, 12, 4000), M.within(100, 5, 12), 1e-4); near(M.within(100, 5, M.part(5)), -50, 1e-9); near(M.part(5), 8.66, .01);
});

test('판에서 떼어 내는 일은 450 μJ, 두 전하를 떼어 내는 일의 절반', () => {
  near(M.peel(100, 5), 450); near(M.split(100, 10), 900); let w = 0; const n = 200000; for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = 5 / u; w += M.pull(100, x) * 5 / u ** 2 / n; } near(w * 10, 450, .01);    // mN·cm = 10 μJ
});

test('직각 판: 영상 셋이면 두 판이 모두 0 V, 힘은 구석 쪽으로 8.2 mN', () => {
  const cs = M.corner(100, 5); for (const u of [.5, 3, 9, 20]) { near(M.volt(cs, 0, u), 0, 1e-12); near(M.volt(cs, u, 0), 0, 1e-12); } const f = M.net(cs); near(hypot(f.x, f.y), 9 * (sqrt(2) - .5), 1e-9); assert.ok(f.x < 0 && f.y < 0); near(hypot(f.x, f.y), 8.23, .01);
  assert.ok(Math.abs(M.volt(cs.slice(0, 3), 0, 3)) > 1);
});

test('공: R²/a 에 −qR/a 를 두면 겉면이 어디나 0 V. 12.5 mN', () => {
  near(M.spot(8, 4), 2); near(M.image(100, 8, 4), -50); near(M.grip(100, 8, 4), 12.5, 1e-9); for (let i = 0; i < 12; i++) { const t = i * .55; near(M.volt(M.ball(100, 8, 4), 4 * cos(t), 4 * sin(t)), 0, 1e-9); const [x, y] = [4 * cos(t), 4 * sin(t)]; near(hypot(x - 8, y) / hypot(x - 2, y), 2, 1e-9); }
  const n = 20000; let s = 0; for (let i = 0; i < n; i++) { const t = PI * (i + .5) / n; s += M.skin(100, 8, 4, t) * 2 * PI * 16 * sin(t) * PI / n; } near(s, -50, 1e-4);
});

test('접지하지 않은 공: 겉면 전위가 고르고 그래도 5.5 mN 으로 당겨진다', () => { const cs = M.ball(100, 8, 4, 1), v = M.volt(cs, 4, 0); for (const t of [1, 2, 3]) near(M.volt(cs, 4 * cos(t), 4 * sin(t)), v, 1e-9); near(cs[1].q + cs[2].q, 0); near(M.grip(100, 8, 4, 1), 5.47, .01); });

test('공에 꽂히는 전기력선은 전체의 R/a', () => {
  for (const [a, R, N, k] of [[8, 4, 12, 12], [12, 3, 12, 6], [8, 6, 12, 18]]) { const cs = M.ball(100, a, R); let h = 0; for (const [x, y] of M.fan(N)) { const p = M.trace(cs, a + x * .2, y * .2, 1, (X, Y) => hypot(X, Y) < R, 300, 4000); if (p.hit) h++; } near(h, k, 0); }
});

test('문제: R 3 cm 면 12 cm 에서 −25 nC, R 6 cm · 9 cm 면 24 mN', () => { near(M.image(100, 12, 3), -25); near(M.spot(9, 6), 4); near(M.grip(100, 9, 6), 24, 1e-9); });

test('공이 아주 크면 판과 같아진다', () => { let p = 0; for (const R of [4, 20, 100, 1000, 1e5]) { const f = M.grip(100, R + 5, R); assert.ok(f > p); p = f; } near(p, 9, .001); });

test('놓은 전하는 에너지를 지키며 끌려간다', () => { const f = x => 90 / x ** 2, P = M.fall(f, 8, .5), i = 90, v = (P[i + 1] - P[i - 1]) * 30; near(v * v / 2, 90 / P[i] - 90 / 8, .05); assert.ok(P.at(-1) === .5); });
