'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E15/01/E15-01-model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('예제: 500번 감은 코일에 1 m/s 로 넣으면 2 V, 20 mA', () => {
  near(M.rate(1), 4, 1e-9);
  near(M.volt(500, 1), 2, 1e-9);
  near(M.amp(M.volt(500, 1)), 20, 1e-9);
});
test('유도 전압은 자기선속 그래프의 기울기다', () => {
  for (const x of [-9, -4, -2.1, 3]) near(M.slope(x), (M.flux(x + 1e-4) - M.flux(x - 1e-4)) / 2e-4, 1e-6);
  const top = Math.max(...Array.from({length: 400}, (_, i) => M.emf(500, -i / 20, 1)));
  near(top, M.volt(500, 1), 1e-3);
});
test('가만히 있으면 0, 뺄 때는 넣을 때와 반대', () => {
  assert.equal(M.emf(500, -3, 0), 0);
  assert.ok(M.emf(500, -3, 1) > 0 && M.emf(500, -3, -1) < 0);
  near(M.emf(500, -3, 1), -M.emf(500, -3, -1), 1e-12);
});
test('빠르기나 감은 수가 2배면 전압도 2배', () => {
  near(M.volt(500, 2) / M.volt(500, 1), 2, 1e-9);
  near(M.volt(1000, 1) / M.volt(500, 1), 2, 1e-9);
});
test('구리 관: 무게와 막는 힘이 같아지는 10 cm/s, 1 m 에 약 10초', () => {
  near(M.hold(2, .4), M.WEIGHT, 1e-9);
  near(M.term(2, .4), .1, 1e-9);
  near(M.time(M.term(2, .4)), 10.01, .01);
  near(M.time(Infinity), Math.sqrt(.2), 1e-6);
  near(M.out(0, .4), Math.sqrt(20), 1e-4);
});
test('알루미늄 관에서는 0.5 T 로 해야 구리 관과 거의 같다', () => {
  near(M.time(M.term(1, .5)), 9.9, .1);
  assert.ok(M.time(M.term(1, .4)) < 7);
});
test('줄어든 위치 에너지는 운동 에너지와 열로 나뉜다', () => {
  near(M.heat(2, .4), 99.95, .01);
  near(M.heat(0, .4), 0, 1e-3);
});
