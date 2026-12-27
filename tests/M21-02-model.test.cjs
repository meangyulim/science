// M21-02 열팽창 모형: node --test tests/M21-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M21/02/M21-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('25 m 철 레일은 50 °C 오르면 15 mm 늘어나 15 mm 틈이 꼭 닫힌다', () => {
  near(M.grow(M.A.steel, 25, 50), .015); near(M.gap(.015, M.A.steel, 25, 50), 0);
  near(M.grow(M.A.steel, 1, 50), .0006); near(M.grow(M.A.steel, 100, 50), .06);
});

test('300 m 철탑은 40 °C 오르면 약 14 cm 높아진다', () => near(M.grow(M.A.steel, 300, 40), .144, 1e-9));

test('늘어난 길이는 처음 길이와 온도 변화에 비례하고, 알루미늄은 철의 2배다', () => {
  near(M.grow(M.A.steel, 40, 30) / M.grow(M.A.steel, 20, 30), 2, 1e-9);
  near(M.grow(M.A.steel, 40, 60) / M.grow(M.A.steel, 40, 30), 2, 1e-9);
  near(M.A.alum / M.A.steel, 2, 1e-9);
});

test('구멍도 판과 같은 비율로 커진다', () => {
  const r = 1 + M.A.steel * 100, plate = 200 * r, hole = 80 * r, rim = 60 * r;
  near(plate - 2 * rim, hole, 1e-9); assert.ok(hole > 80);
});

test('틈이 모자란 길이 5 mm 가 25 m 레일을 20 cm 넘게 휘게 한다', () => {
  assert.ok(M.bow(.005, 25) > .2 && M.bow(.005, 25) < .23); assert.equal(M.bow(-1, 25), 0);
});

test('바이메탈: 황동과 인바 10 cm 는 50 °C 에 0.09 mm 차이, 끝은 75배인 6.7 mm 움직인다', () => {
  near(M.differ(M.A.brass, M.A.invar, 50) * 1000, .089, 1e-9); near(M.TIMES, 75);
  near(M.tip(M.A.brass, M.A.invar, 50), 75 * M.differ(M.A.brass, M.A.invar, 50), 1e-12);
  near(M.tip(M.A.brass, M.A.invar, 50) * 1000, 6.675, 1e-6); assert.equal(M.tip(M.A.brass, M.A.brass, 80), 0);
});
