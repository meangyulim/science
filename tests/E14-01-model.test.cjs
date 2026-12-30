'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E14/01/E14-01-model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('예제: 1만 km/s 로 1 mT 를 가로지르는 전자', () => {
  near(M.force(1, 1), 1.6, 1e-9);           // 1.6×10⁻¹⁵ N
  near(M.radius(1, 1), 5.69, .01);          // 5.7 cm
  near(M.period(1), 35.7, .05);             // 1억분의 3.6초
});
test('멈춘 전하와 자기장에 나란한 전하는 힘을 받지 않는다', () => {
  assert.equal(M.force(0, 1), 0);
  assert.equal(M.force(1, 1, 0), 0);
  near(M.force(1, 1, 30), .8, 1e-9);
});
test('구심력과 로런츠 힘이 같다: mv²/r = qvB', () => {
  for (const [v, B] of [[.5, .5], [1, 1], [2, 1.5]]) near(M.ME * (v * 1e7) ** 2 / (M.radius(v, B) / 100) * 1e15, M.force(v, B), 1e-9);
});
test('빠르기가 2배면 반지름은 2배, 한 바퀴 시간은 그대로', () => {
  near(M.radius(2, 1) / M.radius(1, 1), 2, 1e-9);
  near(M.radius(1, 2) / M.radius(1, 1), .5, 1e-9);
  for (const v of [.5, 1, 2]) near(2 * Math.PI * M.radius(v, 1) / 100 / (v * 1e7) * 1e9, M.period(1), 1e-9);
});
test('나선: 가로지르는 성분만 돌고 나란한 성분은 그대로 간다', () => {
  const a = M.helix(1, 1, 60), b = M.helix(1, 1, 90), c = M.helix(1, 1, 0);
  near(a.vs ** 2 + a.vp ** 2, 1, 1e-9);
  near(a.p, 17.87, .01);
  near(b.p, 0, 1e-9);
  near(b.r, M.radius(1, 1), 1e-9);
  near(c.r, 0, 1e-9);
  near(c.p, 35.7, .05);
});
test('화면 속으로 들어가는 자기장: −전하는 아래로, +전하는 위로 휜다', () => {
  assert.ok(M.turn(5, .3, -1).y < 0 && M.turn(5, .3, 1).y > 0);
  near(M.turn(5, Math.PI, -1).y, -10, 1e-9);
});
