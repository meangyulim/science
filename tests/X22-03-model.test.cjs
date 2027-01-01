// X22-03 전류 밀도와 유동 속도 모형: node --test tests/X22-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X22/03/X22-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('구리 1 mm³ 에 움직이는 전하가 13.6 C, 10 A 가 2.5 mm² 로 흐르면 0.29 mm/s, 1 m 에 57분', () => {
  near(M.NQ, 13.6, 1e-9); near(M.dens(10, 2.5), 4); near(M.drift(10, 2.5), .2941, 1e-4); near(M.minutes(M.drift(10, 2.5)), 56.7, .1);
  near(M.drift(1, 1), .0735, 1e-4); near(M.minutes(M.drift(1, 1), 5) / 60, 18.9, .05);
});

test('문제: 6.8 A 와 2 mm² 는 0.25 mm/s, 나란히 가는 전류는 단면적에 비례해 5 A', () => {
  near(M.drift(6.8, 2), .25); near(M.drift(5, 2.5), M.drift(2, 1));
  near(M.drift(10, 1) / M.drift(10, 4), 4);              // 굵기가 바뀌는 도선
  assert.ok(M.sway(M.drift(10, 2.5)) < .001);            // 60 Hz 에서는 0.001 mm 도 못 간다
});

test('드루데: τ 는 20 °C 에서 약 25 fs, v = qEτ/m 이 옴의 법칙 J = E/ρ 와 같다', () => {
  near(M.tau(20), 24.9, .05); near(M.speed(.02, 20), .0875, .001);
  for (const [E, T] of [[.02, 20], [.07, 150], [.1, -50]]) near(M.flow(E, T), E / M.rho(T) * 1e-6, 1e-9);
  near(1.76e11 * .02 * 2.5e-14 * 1000, .088, 1e-9);      // 문제
  near(M.free(20), 39, .3); assert.ok(Math.abs(M.free(20) / M.ATOM - 153) < 2);
});

test('온도: 구리는 276 °C 에서 전류가 절반, 200 °C 에서 τ 가 15 fs. 규소는 100 °C 에서 저항이 약 100분의 1', () => {
  near(M.flow(.05, 276.4) / M.flow(.05, 20), .5, 1e-3); near(M.tau(200), 14.6, .1); near(M.rho(100) / M.rho(20), 1.312, 1e-6);
  const r = 1 / M.silicon(100); assert.ok(r > 70 && r < 130, r); near(M.silicon(20), 1, 1e-9);
});

test('제멋대로인 비행을 모으면 평균 속도가 aτ, 부딪히는 간격이 늘 같다면 그 절반', () => {
  const F = M.flights(5, 200000); let x = 0; for (const f of F) x += f.d * f.d / 2; near(x / F.total, 1, .02); near(F.total / F.length, 1, .01);
  near(.5, (1 * 1 / 2) / 1);                             // 간격이 모두 τ 이면 ½aτ²/τ
});

test('자취: 전기장이 없을 때와 있을 때의 차이는 옆으로 밀린 거리뿐이다', () => {
  const F = M.flights(3, 40), T = F.total * .8, a = M.path(F, 1, 0, T), b = M.path(F, 1, .3, T), p = a[a.length - 1], q = b[b.length - 1];
  near(p[1], q[1], 1e-9); let s = 0; for (const f of F) { const d = Math.min(f.d, Math.max(0, T - f.t)); s += .3 * d * d / 2; } near(q[0] - p[0], s, 1e-9);
});
