// G3-08 브루스터 각 모형: node --test tests/G3-08-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/08/G3-08-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('브루스터 각은 물 약 53°, 유리 약 56°, 다이아몬드 약 68°', () => {
  near(M.brewster(1.33), 53.06, .01); near(M.brewster(1.5), 56.31, .01); near(M.brewster(2.42), 67.55, .01);
  near(M.sunUp(1.33), 36.94, .01);
});

test('그 각에서는 위아래로 흔들리는 빛이 튕기지 않고 두 광선이 직각이다', () => {
  for (const n of M.N) { const b = M.brewster(n); near(M.Rp(b, n), 0, 1e-15); near(M.gap(b, n), 90, 1e-9); near(M.left(b, n), 0, 1e-12); near(M.toward(b, n), 0, 1e-15); assert.ok(M.Rs(b, n) > .07); }
  near(M.Rs(M.brewster(1.33), 1.33), .077, 1e-3); near(M.Rs(M.brewster(1.5), 1.5), .148, 1e-3);
});

test('곧게 들어오면 두 빛이 똑같이 튕기고, 스치면 모두 튕긴다', () => {
  for (const n of M.N) { near(M.Rs(0, n), ((n - 1) / (n + 1)) ** 2); near(M.Rp(0, n), M.Rs(0, n)); near(M.left(0, n), .5); near(M.Rs(89.9999, n), 1, 1e-4); near(M.Rp(89.9999, n), 1, 1e-4); }
});

test('어느 각에서나 수평으로 흔들리는 빛이 더 많이 튕긴다', () => {
  for (const n of M.N) for (let a = 1; a < 90; a++) { assert.ok(M.Rs(a, n) > M.Rp(a, n)); if (a > 1) assert.ok(M.Rs(a, n) > M.Rs(a - 1, n)); }
});

test('화면에 적는 값: 45°에서 5.2%와 0.3%, 60°에서 선글라스는 약 4%만 남긴다', () => {
  near(M.Rs(45, 1.33) * 100, 5.23, .02); near(M.Rp(45, 1.33) * 100, .27, .02);
  near(M.Rs(60, 1.33) * 100, 11.4, .1); near(M.Rp(60, 1.33) * 100, .4, .05); near(M.left(60, 1.33) * 100, 3.7, .1);
});

test('프레넬 식의 두 반사 계수의 비는 두 광선이 이루는 각의 코사인을 따른다', () => {
  for (let a = 1; a < 89; a += 4) { const n = 1.5, r = M.bend(a, n); near(Math.abs(M.rp(a, n) / M.rs(a, n)), Math.abs(Math.cos((a + r) * M.RAD) / Math.cos((a - r) * M.RAD)), 1e-9); near(M.toward(a, n), Math.cos(M.gap(a, n) * M.RAD) ** 2, 1e-12); }
});

test('문제: 브루스터 각이 60°인 유리의 굴절률은 1.73, 다이아몬드의 두 광선은 67°나 68°에서 직각에 가장 가깝다', () => {
  near(M.index(60), 1.732, 1e-3); near(M.index(M.brewster(1.5)), 1.5);
  assert.ok(Math.abs(M.gap(67, 2.42) - 90) < 1 && Math.abs(M.gap(68, 2.42) - 90) < 1 && Math.abs(M.gap(66, 2.42) - 90) > 1 && Math.abs(M.gap(69, 2.42) - 90) > 1);
});

test('문제: 56° 로 세운 창을 열 번 지나면 수평 빛은 약 20%, 위아래 빛은 거의 그대로 남는다', () => {
  near((1 - M.Rs(M.brewster(1.5), 1.5)) ** 10, .20, .005); near((1 - M.Rp(56, 1.5)) ** 10, 1, 1e-3);
});
