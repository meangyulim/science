// M31-01 용수철 진자 모형: node --test tests/M31-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M31/01/M31-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('중력과 용수철의 힘을 더하면 벗어난 길이에만 비례한다', () => {
  for (const [m, k] of [[1, 50], [2, 40]]) for (const x of [-.1, -.03, 0, .05, .1]) near(m * M.G - k * (M.stretch(m, k) + x), M.force(k, x));
  near(M.stretch(1, 50), .2);
});

test('50 N/m, 1 kg: 10 cm 벗어나면 5 N, 5 m/s², 언제나 반대쪽', () => {
  near(M.force(50, .1), -5); near(M.accel(50, 1, .1), -5); near(M.accel(50, 1, -.06), 3); assert.equal(Math.abs(M.accel(50, 1, 0)), 0);
  near(M.accel(50, 2, .1), -2.5);
});

test('가속도는 속도가 변하는 빠르기, 속도는 변위가 변하는 빠르기다', () => {
  const [A, k, m, d] = [.1, 50, 1, 1e-5];
  for (let t = 0; t < 1; t += .07) { near((M.pos(A, k, m, t + d) - M.pos(A, k, m, t - d)) / (2 * d), M.vel(A, k, m, t), 1e-6); near((M.vel(A, k, m, t + d) - M.vel(A, k, m, t - d)) / (2 * d), M.acc(A, k, m, t), 1e-5); }
});

test('질량이 4배면 주기는 2배, 용수철 상수가 4배면 절반. 폭과는 상관없다', () => {
  near(M.period(40, 4) / M.period(40, 1), 2); near(M.period(80, 1) / M.period(20, 1), .5);
  near(M.period(40, 1), .993, .001);
  for (const A of [.02, .1]) near(M.pos(A, 40, 1, M.period(40, 1)), A, 1e-12);
});

test('우주에서도 주기로 질량을 알아낸다', () => { for (const m of [20, 65, 90]) near(M.massOf(M.period(600, m), 600), m, 1e-9); });
