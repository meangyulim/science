'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const M = require('../physics/X22/04/X22-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 mA, 0.4 T, 0.5 mm 면 25 m/s, 10 V/m, 40 mV 다', () => {
  near(M.speed(10, .5), 25, 1e-9); near(M.side(25, .4), 10); near(M.volt(10, .4, .5), 40, 1e-9);
  near(M.side(M.speed(10, .5), .4) * M.W, M.volt(10, .4, .5), 1e-9);
});
test('폭은 지워지고 두께가 얇으면 커진다', () => {
  for (const w of [2, 4, 8]) near(M.speed(10, .5, M.N1, w) * .4 * w, 40, 1e-9);
  near(M.volt(10, .4, .125), 160, 1e-9); near(M.volt(20, .4, .5), 80, 1e-9);
});
test('나르는 것의 부호가 달라도 같은 쪽으로 휘고 전압의 부호만 뒤집힌다', () => {
  for (const I of [1, -1]) for (const B of [1, -1]) assert.equal(M.push(1, M.go(1, I), B), M.push(-1, M.go(-1, I), B));
  assert.equal(M.push(-1, M.go(-1, 1), 1), -1);
  near(M.volt(10, .4, .5, 1e21, 1), -M.volt(10, .4, .5, 1e21, -1)); near(M.volt(10, .4, .5, 1e21), 50, 1e-9);
  near(M.volt(-10, -.4, .5), 40, 1e-9);
});
test('문제의 값', () => {
  near(M.volt(8, .5, .2), 100, 1e-9); near(M.volt(12, .6, .4), 90, 1e-9); near(M.tilt(40, 60), 20, 1e-9); near(M.tilt(40, 90), 0, 1e-9);
  near(M.count(8, .5, .1, 50) / 1e21, 5, 1e-9); near(M.volt(10, .4, .5, 2e21, 1), -25, 1e-9); near(M.heading(30, 40), 53.13, .01);
});
test('구리로 만들면 약 1억분의 1이다', () => { const r = M.volt(10, .4, .5, 1e21) / M.volt(10, .4, .5, M.CU); near(r / 8.5e7, 1, 1e-9); near(M.volt(10, .4, .5, M.CU) * 1e6, .588, .001); });
test('쌓일수록 남은 힘이 줄어 비긴다', () => { assert.equal(M.pile(-1, 1), 0); near(M.pile(1, 1), .632, .001); const d = (M.pile(1.001, 1) - M.pile(1, 1)) / .001; near(d, 1 - M.pile(1, 1), .001); });
