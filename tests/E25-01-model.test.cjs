// E25-01 레이저 모형: node --test tests/E25-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E25/01/E25-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('모두 들떠 있으면 지날 때마다 1, 2, 4, 8로 는다', () => {
  assert.deepEqual([0, 1, 2, 3].map(n => M.count(100, n)), [1, 2, 4, 8]);
});

test('들뜬 원자가 꼭 절반이면 그대로, 절반보다 적으면 줄어든다', () => {
  for (const n of [1, 5, 20]) near(M.count(50, n), 1);
  assert.ok(M.count(45, 5) < 1); assert.ok(M.count(55, 5) > 1);
  near(M.gain(30) * M.gain(70), 1);
});

test('열 번 지나 100개를 넘기려면 들뜬 원자가 85%는 되어야 한다', () => {
  assert.ok(M.count(80, 10) < 100); assert.ok(M.count(85, 10) > 100);
});

test('레이저는 100 m 앞에서 지름 10 cm쯤, 손전등은 17 m 넘게 퍼진다', () => {
  near(M.wide(1, 100), 10.3, .01); assert.ok(M.wide(0, 100) > 1700 && M.wide(0, 100) < 1800);
});

test('빛은 천 배 적어도 100 m 앞 1 cm²에는 레이저가 29배 많이 닿는다', () => {
  assert.equal(M.POWER[0] / M.POWER[1], 1000);
  near(M.onto(1, 100) / M.onto(0, 100), 29, .1);
  assert.ok(M.onto(0, 1) > M.onto(1, 1));
  near(M.onto(1, 1), 1000);                                                   // 가까이서는 한 줄기가 모두 1 cm² 안에 든다
});

test('거리 막대의 칸과 칸 사이가 이어진다', () => {
  M.DIST.forEach((d, i) => near(M.dist(i), d, 1e-9 * d));
  for (let x = 0; x < 9; x += .25) assert.ok(M.dist(x) < M.dist(x + .25));
});

test('달까지 다녀온 2.56초는 약 38만 km이다', () => {
  assert.ok(Math.abs(M.range(2.56) - 384000) < 1000);
});

test('깜빡임 여덟 번을 글자로 읽는다', () => {
  assert.equal(M.letter(M.code([0, 1, 0, 0, 1, 0, 0, 0])), 'H'); assert.equal(M.letter(M.code([0, 1, 0, 0, 0, 0, 0, 1])), 'A');
  assert.equal(M.code([1, 1, 1, 1, 1, 1, 1, 1]), 255); assert.equal(M.letter(200), '');
});
