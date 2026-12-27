// E12-01 정전기 유도와 유전분극 모형: node --test tests/E12-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E12/01/E12-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('−80 nC 막대를 3 cm 앞에 두면 40 nC 이 쏠리고 14.2 − 8.0 = 6.2 mN 으로 끌린다', () => {
  near(M.moved(-80, 3), 40); near(M.pull(-80, 3), 14.2, .05); near(M.push(-80, 3), 8, 1e-9); near(M.net(-80, 3), 6.2, .05);
});

test('막대의 부호가 바뀌어도 언제나 끌리고, 가까울수록 훨씬 세다', () => {
  for (const q of [-100, -40, 20, 80]) for (let d = 2; d <= 9; d++) { assert.ok(M.net(q, d) > 0); near(M.net(q, d), M.net(-q, d)); if (d < 9) assert.ok(M.net(q, d) > M.net(q, d + 1)); }
  near(M.net(0, 3), 0);
  assert.ok(M.net(-100, 4) > 3 && M.net(-100, 5) < 3);
  near(M.net(-100, 4), 3.9, .05); near(M.net(-100, 5), 1.9, .05); near(M.net(-100, 9), .2, .05);
});

test('풍선이 2배 가까우면 분자가 4배 치우치고 힘도 4배, 전하가 2배면 힘은 4배다', () => {
  near(M.lean(60, 2), 1); near(M.lean(60, 1), 4); near(M.stick(60, 2), 10.125, 1e-9); near(M.stick(60, 1), 40.5, 1e-9);
  near(M.stick(80, 2) / M.stick(40, 2), 4, 1e-9);
  for (const [q, d] of [[20, 1], [60, 3], [100, 5]]) near(M.stick(q, d), 10.125 * q / 60 * M.lean(q, d), 1e-9);
});

test('2 g 풍선은 60 nC 부터 벽에 붙어 있고, 유전 상수가 크면 더 세게 끌리며 금속이 가장 세다', () => {
  near(M.NEED, 40); assert.ok(!M.holds(40, 1)); assert.ok(M.holds(60, 1));
  assert.ok(M.stick(60, 1, 2) < M.stick(60, 1, 5)); assert.ok(M.stick(60, 1, 5) < M.stick(60, 1, 1e9)); near(M.stick(60, 1, 1), 0);
});
