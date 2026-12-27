// M22-02 이상 기체 모형: node --test tests/M22-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M22/02/M22-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('PV / T 는 언제나 같다', () => {
  near(M.pressure(27, 1), 1);
  for (const c of [-73, 27, 127, 327]) for (const V of [.5, 1, 2]) near(M.pressure(c, V) * V / M.K(c), 1 / 300, 1e-12);
});

test('27 °C 에서 327 °C 로 데우면 압력이 2배, 54 °C 로는 1.09배뿐이다', () => {
  near(M.pressure(327, 1), 2); near(M.pressure(54, 1), 1.09, 1e-9); near(M.pressure(-273, 1), 0);
});

test('압력은 모인 정도 × 빠르기² 에 비례한다', () => {
  for (const [c, V] of [[327, 1], [27, .5], [127, 2]]) near(M.crowd(V) / M.crowd(1) * (M.speed(c) / M.speed(27)) ** 2, M.pressure(c, V), 1e-9);
  near(M.speed(27), 508, 1); near(M.crowd(1) / 1e22, 2.45, .01); near(M.hits(27) / 1e23, 2.9, .05);
});

test('예제: 27 °C 에서 3기압인 타이어가 −3 °C 가 되면 2.7기압', () => near(M.heatP(3, 27, -3), 2.7));
test('예제: 물속 20 m 에서 2 cm³ 인 공기 방울은 물 위에서 6 cm³', () => near(M.squeeze(M.deep(20), 2, M.deep(0)), 6));

test('열기구: 127 °C 로 데우면 공기가 1.33배로 늘고 2000 m³ 가 600 kg 을 든다', () => {
  near(M.heatV(1, 27, 127), 4 / 3); near(M.rho(127), .9); near(M.lift(127, 2000), 600, 1e-9); near(M.lift(27, 2000), 0);
  assert.ok(M.lift(107, 3000) < 800 && M.lift(117, 3000) >= 800);
});
