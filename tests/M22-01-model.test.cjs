// M22-01 상태 변화와 숨은열 모형: node --test tests/M22-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M22/01/M22-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('−20 °C 얼음 100 g 을 모두 김으로: 4.2 + 33.4 + 42 + 226 = 305.6 kJ', () => {
  near(M.total(.1), 305.6, 1e-9);
  near(M.AT[0] * .1, 4.2); near((M.AT[1] - M.AT[0]) * .1, 33.4, 1e-9); near((M.AT[2] - M.AT[1]) * .1, 42, 1e-9);
});

test('녹는 동안은 0 °C, 끓는 동안은 100 °C 그대로다', () => {
  for (const Q of [5, 20, 37]) { const s = M.heat(Q, .1); assert.equal(s.T, 0); assert.equal(s.k, 1); }
  for (const Q of [80, 190, 300]) { const s = M.heat(Q, .1); assert.equal(s.T, 100); assert.equal(s.k, 3); }
  near(M.heat(42, .2).melt, .503, .001); near(M.heat(62.8, .1).T, 60, 1e-9);
});

test('끊어진 곳 없이 이어지고, 온도는 내려가지 않는다', () => {
  let p = -21; for (let Q = 0; Q <= 300; Q += .5) { const s = M.heat(Q, .1); assert.ok(s.T >= p - 1e-9); p = s.T; }
  for (const q of M.AT) near(M.heat(q - 1e-7, 1).T, M.heat(q + 1e-7, 1).T, 1e-5);
});

test('0 °C 얼음 1 kg 을 녹여 20 °C 물로: 334 + 84 = 418 kJ, 끓이는 숨은열은 녹는 숨은열의 약 7배', () => {
  near(M.MELT + M.WATER * 20, 418); near(M.BOIL / M.MELT, 6.77, .01);
  near(M.BOIL / (M.WATER * 100), 5.4, .02);
});

test('땀 100 g 은 243 kJ 을 가져가고, 60 kg 인 사람의 체온 1.2 °C 만큼이다', () => {
  near(M.dry(100), 243); near(M.cool(100, 60), 1.157, .001); near(M.cool(170, 60), 1.967, .001);
});

test('100 °C 김 1 g 은 100 °C 물 1 g 보다 약 9배 많은 열을 준다', () => near(M.scald.steam(1) / M.scald.water(1), 9.15, .01));

test('25 °C, 습도 50% 방에서 젖은 온도계는 약 18 °C 까지 내려간다', () => near(M.wet(25, 50), 18, .3));

test('25 °C 주스 300 g: 얼음 100 g 은 0 °C 까지, 0 °C 물 100 g 은 약 19 °C 까지 식힌다', () => {
  const has = M.WATER * .3 * 25;
  near(has, 31.5); near(M.MELT * .1, 33.4);
  assert.ok(M.MELT * .1 > has && 1 - has / (M.MELT * .1) < .06, '얼음이 거의 다 녹고 0 °C 에 머문다');
  near(.3 * 25 / .4, 18.75);
});

test('35 °C 날 젖은 온도계: 습도 40% 는 약 25 °C, 90% 는 약 34 °C', () => { near(M.wet(35, 40), 25, .6); near(M.wet(35, 90), 34, .6); });
