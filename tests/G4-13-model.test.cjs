// G4-13 기본 상호작용: node --test tests/G4-13-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/13/G4-13-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), rel = (a, b, e) => near(a / b, 1, e);

test('닿는 거리 ħc/mc²: 파이온 1.4 fm, W 0.0025 fm, 1000 MeV 면 0.2 fm, 힉스 0.0016 fm', () => {
  near(M.reach(M.MASS.pi), 1.41, .01); near(M.reach(M.MASS.W), .00245, .00001); near(M.reach(1000), .2, .003); near(M.reach(125000), .00158, .00001); near(M.reach(100), 2, .03);
  rel(M.time(M.MASS.pi) * M.CFM, M.reach(M.MASS.pi), .001);             // 거리 = 빛의 빠르기 × 시간
  near(M.time(M.MASS.pi), 4.7e-24, .1e-24);
});

test('질량이 10배면 닿는 거리와 시간은 10분의 1, 에너지와 시간의 곱은 그대로', () => { for (const m of [10, 139.57, 8000]) { rel(M.reach(m) / M.reach(10 * m), 10, 1e-9); rel(m * M.time(m), M.HBAR, 1e-12); } });

test('유카와의 거꾸로 셈: 핵력이 2 fm 쯤 닿으면 전자의 200배쯤, 실제 파이온은 273배', () => { near(M.HBARC / 2 / M.MASS.e, 193, 1); near(M.MASS.pi / M.MASS.e, 273, 1); });

test('남는 힘의 몫은 유카와 퍼텐셜을 미분한 것과 같고, 질량이 없으면 1', () => {
  const V = (r, R) => -Math.exp(-r / R) / r, h = 1e-6;
  for (const m of [50, 140, 1000]) for (const r of [.3, 1, 4]) { const R = M.reach(m); rel(M.keep(r, m), (V(r + h, R) - V(r - h, R)) / 2 / h * r * r, 1e-6); }
  near(M.keep(5, 1e-9), 1, 1e-9); near(M.keep(M.reach(140), 140), 2 / Math.E, 1e-12); assert.ok(M.keep(1, M.MASS.W) < 1e-100);
});

test('배에서 공을 던지고 받으면 운동량의 합이 그대로이고 두 배가 서로 멀어진다', () => { const [a, b] = M.boats(200, 10, 6); near(200 * a + 210 * b, 0, 1e-9); assert.ok(a < 0 && b > 0); near(a, -.3, 1e-9); near(200 * a + 10 * 6, 0, 1e-9); });

test('두 양성자의 전기력은 중력의 약 1.2×10³⁶배이고 거리와 상관없다', () => { near(M.RATIO / 1e36, 1.24, .01); for (const r of [1, 10, 1e5]) rel(M.elec(r) / M.grav(r), M.RATIO, 1e-9); });

test('양성자와 전자 사이에서는 약 2.3×10³⁹배(양성자가 전자보다 1836배 무거워서)', () => { near(M.RATIO_E / 1e39, 2.27, .01); rel(M.RATIO_E / M.RATIO, M.MP / M.ME, 1e-9); near(M.MP / M.ME, 1836, .5); });

test('중력 화살표가 원자 하나(10⁻¹⁰ m)면 전기력 화살표는 약 130억 광년', () => near(1e-10 * M.RATIO / M.LY / 1e8, 130, 2));

test('전기력: 1 fm 에서 약 231 N, 거리가 2배면 4분의 1', () => { near(M.elec(1), 230.7, .1); rel(M.elec(1) / M.elec(2), 4, 1e-12); });

test('강한 힘(리드 모형): 1 fm 근처에서 약 25,000 N 으로 끌고, 0.8 fm 안쪽은 밀고, 멀어지면 빠르게 준다', () => {
  let best = 0, at = 0; for (let r = .6; r < 4; r += .01) if (M.strong(r) > best) { best = M.strong(r); at = r; }
  near(best, 25000, 300); near(at, 1.05, .03); assert.ok(M.strong(.7) < 0 && M.strong(.9) > 0);
  near(M.strong(1) / M.elec(1), 104.5, 1); near(M.strong(1) / 9.8 / 1000, 2.46, .02); near(M.strong(2) / M.elec(2), 42, 1);
  const h = 1e-5; for (const r of [.8, 1.3, 3]) rel(M.strong(r), (M.pot(r + h) - M.pot(r - h)) / 2 / h * 160.2177, 1e-5);
  assert.ok(M.strong(5) < M.strong(1) / 200);
});

test('끌림과 밂이 뒤바뀌는 거리는 약 5.6 fm, 우라늄 핵 지름 약 15 fm 은 그보다 크다', () => { near(M.CROSS, 5.63, .02); assert.ok(M.net(5) > 0 && M.net(6) < 0); near(2 * 1.2 * Math.cbrt(238), 14.9, .1); });

test('약한 힘(어림)은 1 fm 에서 사실상 0, 0.002 fm 안에서는 전기력과 비슷하다', () => { assert.ok(M.weak(1) < 1e-100); assert.ok(M.weak(.002) / M.elec(.002) > .7); });
