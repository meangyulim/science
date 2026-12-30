// G3-09 3D 영상과 화면의 편광 모형: node --test tests/G3-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/09/G3-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('직선 편광 안경은 기울인 각의 sin² 만큼 새고, 원형 편광은 새지 않는다', () => {
  near(M.leak(0, 0), 0); near(M.leak(30, 0), .25); near(M.leak(45, 0), .5); near(M.leak(90, 0), 1); near(M.leak(10, 0), .03, 1e-3); near(M.leak(20, 0), .117, 1e-3);
  for (let t = 0; t <= 90; t += 5) { near(M.own(t, 0) + M.leak(t, 0), 1); near(M.leak(t, 1), 0); near(M.own(t, 1), 1); }
});

test('두 그림이 눈 사이만큼 엇갈리면 스크린까지의 절반 거리에 떠 보인다', () => {
  near(M.pop(10, 6.5), 5); near(M.pop(10, 0), 10); near(M.pop(10, 13), 10 / 3);
});

test('문제: 새는 빛이 7%를 넘지 않는 가장 큰 각은 15°', () => {
  assert.ok(M.leak(15, 0) < .07 && M.leak(20, 0) > .07); near(M.leak(15, 0), .067, 1e-3);
});

test('LCD 화소: 30° 돌리면 1/4, 45°면 절반, 90°면 모두 지나간다', () => { near(M.pixel(30), .25); near(M.pixel(45), .5); near(M.pixel(60), .75); near(M.pixel(90), 1); near(M.pixel(0), 0); assert.equal(M.level(.25), 136); });

test('4분의 1 파장판이 있으면 되돌아온 빛이 편광판에 모두 막힌다', () => {
  near(M.back(0), 1); near(M.back(1), 0);
  const v = M.quarter([[0, 0], [1, 0]]), I = v.map(c => c[0] ** 2 + c[1] ** 2);   // 한 번 지나면 두 성분의 크기가 같고 90° 어긋난 원형 편광
  near(I[0], .5); near(I[1], .5); near(v[0][0] * v[1][0] + v[0][1] * v[1][1], 0);
});

test('1000 lx 에서 검은 곳은 편광판을 붙이면 약 16, 떼면 약 159 cd/m²', () => {
  near(M.black(1, 1000), 15.9, .05); near(M.black(2, 1000), 159.2, .1); near(M.contrast(1, 1000), 32.4, .1); near(M.contrast(2, 1000), 4.14, .01);
});

test('문제: 편광판을 붙이면 10배 밝은 곳에서도 똑같이 보인다', () => {
  near(M.contrast(1, 10000), M.contrast(2, 1000));
  for (const E of M.LUX) assert.ok(M.contrast(1, E) > M.contrast(2, E));
  assert.ok(M.contrast(1, 1) > 10 * M.contrast(0, 1));           // 캄캄한 방에서는 OLED 의 검은색이 LCD 보다 훨씬 검다
});
