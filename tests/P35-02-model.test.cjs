// P35-02 p-n 접합 다이오드 모형: node --test tests/P35-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P35/02/P35-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('규소 1억 개에 인 하나만 섞어도 전류를 나르는 전자가 2만 5천 배가 된다', () => {
  near(M.doped(1) / 5e14, 1); near(M.more(1), 25000, 1e-6); near(M.more(4), 100000, 1e-6); near(M.more(0), 1);
});

test('바깥 전자가 다섯이면 하나 남고, 셋이면 하나 모자란다', () => {
  assert.equal(M.spare(5), 1); assert.equal(M.spare(3), -1); assert.equal(M.spare(4), 0);
});

test('순방향이면 턱이 낮아지고 역방향이면 높아진다', () => {
  near(M.wall(0), .7); near(M.wall(.5), .2); near(M.wall(-1), 1.7); assert.equal(M.wall(.9), 0);
  near(M.empty(0), 1); assert.ok(M.empty(.5) < 1 && M.empty(-1) > 1.5);
});

test('0.7 V 쯤에서 갑자기 흐르고 거꾸로는 거의 흐르지 않는다', () => {
  assert.ok(M.current(.4) < .02, `${M.current(.4)}`);
  assert.ok(M.current(.7) > .5 && M.current(.7) < 5, `${M.current(.7)}`);
  assert.ok(M.current(1) > 20 && M.current(1) < 35, `${M.current(1)}`);
  for (let v = 0; v < 1.15; v += .05) assert.ok(M.current(v + .05) > M.current(v));
  for (const v of [-.2, -1, -1.2]) assert.ok(Math.abs(M.current(v)) < 1e-5);
  assert.equal(M.current(0), 0);
});

test('교류에서 한쪽만 지나간다', () => {
  assert.equal(M.half(-5), 0); near(M.half(5), 4.3); near(M.full(-5), 3.6); near(M.full(5), 3.6);
});

test('띠 간격이 클수록 파장이 짧다', () => {
  near(M.wave(1.9), 652.6, .1); near(M.wave(2.7), 459.3, .1);
  assert.equal(M.name(1.9), '빨간빛'); assert.equal(M.name(2.4), '초록빛'); assert.equal(M.name(2.7), '파란빛'); assert.equal(M.name(1.4), '적외선'); assert.equal(M.name(3.4), '자외선');
  assert.ok(M.glows(1.9, 2)); assert.ok(!M.glows(2.7, 2));
});
