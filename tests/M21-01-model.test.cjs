// M21-01 열의 이동과 단열 모형: node --test tests/M21-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M21/01/M21-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('벽돌 벽 10 m², 20 cm, 온도 차 20 °C 면 1초에 700 J, 10시간이면 7 kWh', () => {
  near(M.flow(M.K.brick, 10, 20, .2), 700, 1e-9);
  near(M.night(700), 7);
  near(M.flow(M.K.wood, 10, 20, .4), 70, 1e-9);
});

test('두께가 2배면 절반, 온도 차가 2배면 2배', () => {
  for (const k of Object.values(M.K)) { near(M.flow(k, 10, 20, .4) * 2, M.flow(k, 10, 20, .2), 1e-9); near(M.flow(k, 10, 40, .2), 2 * M.flow(k, 10, 20, .2), 1e-9); }
});

test('벽돌은 단열재보다 20배 잘 새므로 벽돌 20 cm 와 단열재 1 cm 가 같다', () => {
  near(M.K.brick / M.K.foam, 20, 1e-9);
  near(M.same(M.K.brick, 20, M.K.foam), 1, 1e-9);
  assert.ok(M.K.glass / M.K.air > 30);
});

test('보온병: 한 길만 막으면 거의 다 식고, 모두 막아야 6시간 뒤 약 70 °C', () => {
  const T = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([g, c]) => M.after(g, c, 6));
  assert.ok(T[0] < 21.5 && T[1] < 30 && T[2] < 30, T.join());
  near(T[3], 70, 1);
  assert.ok(M.after(1, 1, 8) > 60 && M.after(1, 0, 8) < 30);
});

test('진공은 전도와 대류만 막고, 은빛 벽은 복사만 막는다', () => {
  assert.equal(M.cond(1), 0); assert.ok(M.cond(0) > 14 && M.cond(0) < 15.5);
  near(M.rad(0) / M.rad(1), 60, 1e-6);
  near(M.rad(0), .9 * 5.67e-8 * .035 * (363 ** 4 - 293 ** 4), 1e-9);
  assert.equal(M.after(1, 1, 5, 20), 20);
});

test('같은 20 °C 라도 손이 닿은 자리는 쇠가 약 21 °C, 나무가 약 30 °C 가 된다', () => {
  near(M.touch('steel'), 21, .2); near(M.touch('wood'), 29.7, .3);
});
