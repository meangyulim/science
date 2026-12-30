// G3-03 뉴턴 링과 무반사 코팅 모형: node --test tests/G3-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/03/G3-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('반지름 2 m 렌즈의 틈은 1 mm 바깥에서 250 nm, 2배 바깥에서 4배', () => {
  near(M.gap(2, 1), 250); near(M.gap(2, 2), 1000); near(M.gap(2, 3), 2250);
  const exact = r => (2 - Math.sqrt(4 - r * r * 1e-6)) * 1e9;          // 공의 모양 그대로 셈한 값과 견준다
  near(exact(3), M.gap(2, 3), .01);
});

test('500 nm 빛의 어두운 고리는 1, 2, 3 mm 에 1째, 4째, 9째', () => {
  near(M.ring(1, 500, 2), 1); near(M.ring(4, 500, 2), 2); near(M.ring(9, 500, 2), 3); near(M.ring(2, 500, 2), Math.SQRT2);
  for (let m = 0; m < 12; m++) { near(M.bright(M.gap(2, M.ring(m, 500, 2)), 500), 0, 1e-9); near(M.gap(2, M.ring(m, 500, 2)), m * 250, 1e-9); }
  near(M.bright(125, 500), 1);
});

test('바깥으로 갈수록 고리 사이가 좁아진다', () => { for (let m = 1; m < 20; m++) assert.ok(M.ring(m + 1, 500, 2) - M.ring(m, 500, 2) < M.ring(m, 500, 2) - M.ring(m - 1, 500, 2)); });

test('고리를 재면 렌즈의 반지름을 안다', () => { near(M.radius(2, 4, 500), 2); near(M.radius(2.5, 4, 625), 2.5); near(M.ring(4, 625, 2.5), 2.5); });

test('틈에 물이 차면 고리가 0.87배로 오므라든다', () => { near(M.ring(4, 500 / M.WATER, 2) / M.ring(4, 500, 2), .867, .001); });

test('유리 면은 약 4.3 %, 100 nm 막을 입히면 약 1.3 % 를 되돌려 보낸다', () => {
  near(M.bare() * 100, 4.258, .001); near(M.reflect(0, 550), M.bare(), 1e-12);
  near(M.reflect(100, 550) * 100, 1.26, .01); near(M.best(550), 99.64, .01);
  near(M.reflect(M.best(550), 550), ((M.r1 - M.r2) / (1 - M.r1 * M.r2)) ** 2, 1e-12);
  near(M.r1, .1597, 1e-4); near(M.r2, .0483, 1e-4); near((M.r1 - M.r2) ** 2 * 100, 1.24, .01);
});

test('두 면에서 되돌아온 빛을 끝없이 더한 값과 같다', () => {
  const t = 73, lam = 610, p = 2 * Math.PI * M.late(t, lam); let re = M.r1, im = 0, a = (1 - M.r1 ** 2) * M.r2, k = 1;
  for (let i = 0; i < 40; i++) { re += a * Math.cos(k * p); im -= a * Math.sin(k * p); a *= -M.r1 * M.r2; k++; }
  near(re * re + im * im, M.reflect(t, lam), 1e-12);
});

test('초록에 맞춘 막은 빨강과 보라를 더 되돌려 자줏빛으로 보인다', () => {
  assert.ok(M.reflect(100, 420) > 1.4 * M.reflect(100, 550) && M.reflect(100, 680) > 1.1 * M.reflect(100, 550));
  const [r, g, b] = M.tone(100); assert.ok(r > g + 5 && b > g + 20, `${r},${g},${b}`);   // 옅은 자줏빛. 화면에서는 진하게 그린다
});

test('문제: 690 nm 에는 125 nm, 450 nm 에는 80 nm 쯤', () => {
  near(M.best(690), 125); near(M.best(450), 81.5, .05);
  for (const t of [80, 85, 245]) assert.ok(M.reflect(t, 450) < .013); for (const t of [60, 100, 120, 200]) assert.ok(M.reflect(t, 450) > .013);
});

test('유리 면 20개를 지나면 42 % 만 남고, 입히면 78 % 가 남는다', () => { near(M.pass(M.bare(), 20) * 100, 41.9, .1); near(M.pass(M.reflect(100, 550), 20) * 100, 77.6, .1); });
