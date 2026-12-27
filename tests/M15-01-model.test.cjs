// M15-01 탈출 속도 모형: node --test tests/M15-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M15/01/M15-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const [MOON, TITAN, MARS, EARTH, JUP] = M.BODY, [H2, HE, H2O, N2, CO2] = M.GAS;

test('질량과 반지름으로 셈한 탈출 속도가 표의 값과 맞는다', () => {
  for (const b of M.BODY) near(M.escape(b.M, b.R), b.ve, .06);
  near(M.escape(5.97, 6371 / 4) / M.escape(5.97, 6371), 2, 1e-9);       // 질량이 같고 반지름이 ¼ 이면 2배
});

test('가진 운동 에너지가 꺼내는 에너지와 같아지는 속력이 탈출 속도다', () => {
  near(M.cost(EARTH.ve), 62.7, .05); near(M.kin(EARTH.ve), M.cost(EARTH.ve));
  assert.equal(M.top(11.2, EARTH), Infinity); assert.ok(Number.isFinite(M.top(11, EARTH)));
  near(M.cost(EARTH.ve) / M.PETROL, 2, .05); near(M.cost(JUP.ve) / M.PETROL, 55, 1);
});

test('5 km/s 로 쏘면 달은 빠져나가고 지구에서는 1,600 km 쯤에서 돌아온다', () => {
  assert.equal(M.top(5, MOON), Infinity); near(M.top(5, EARTH), 1586, 5); near(M.left(5, MOON), 4.39, .01);
  near(M.speedAt(5, EARTH, M.top(5, EARTH)), 0, 1e-6);
});

test('올라가는 시간표: 꼭대기는 가운데에 있고 땅으로 돌아온다. 처음 속력도 맞는다', () => {
  const c = M.climb(5, EARTH, 1e4);
  near(M.at(c, c.T / 2), M.top(5, EARTH), 2); near(M.at(c, c.T), 0, 1e-6);
  near(M.at(c, c.T * .01) / (c.T * .01), 5, .5);
  const o = M.climb(5, MOON, 9000);
  assert.ok(o.out); near(M.at(o, o.T), 9000, 60);
  for (const b of M.BODY) for (let v = 1; v <= 12; v += .2) { const q = M.climb(+v.toFixed(1), b, 1e4); assert.ok(q.P.every(p => p.every(Number.isFinite)) && q.T > 0); }
});

test('같은 온도에서 가벼운 분자가 빠르다: 수소는 질소보다 √14배', () => {
  near(M.molecule(2, 300) / M.molecule(28, 300), Math.sqrt(14), 1e-9);
  near(M.molecule(28, 293), .51, .01); near(M.molecule(2, 293), 1.91, .01);
});

test('달은 모두 놓치고, 지구는 수소와 헬륨만 놓치고, 목성은 모두 붙잡는다', () => {
  for (const g of M.GAS) { assert.equal(M.keeps(MOON, g), false); assert.equal(M.keeps(JUP, g), true); }
  assert.deepEqual(M.GAS.map(g => M.keeps(EARTH, g)), [false, false, true, true, true]);
  assert.deepEqual(M.GAS.map(g => M.keeps(MARS, g)), [false, false, true, true, true]);
  assert.equal(M.keeps(TITAN, N2), true); assert.equal(M.keeps(TITAN, H2), false);
});
