// E23-01 편광 모형: node --test tests/E23-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E23/01/E23-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('두 판을 돌릴수록 어두워지고 90°에서 캄캄하다', () => {
  for (let a = 0; a < 90; a += 5) assert.ok(M.light(a, 0) > M.light(a + 5, 0));
  near(M.light(0, 0), 1); near(M.light(90, 0), 0);
  assert.equal(M.word(M.light(90, 0)), '캄캄하다'); assert.equal(M.word(M.light(45, 0)), '절반쯤'); assert.equal(M.word(M.light(0, 0)), '그대로 밝다');
});

test('흔들림이 절반이면 60°이고, 이때 밝기는 절반보다 어둡다', () => {
  near(M.swing(60, 0), .5); near(M.light(60, 0), .25); near(M.light(45, 0), .5);
});

test('엇갈린 두 판 사이에 45° 판을 끼우면 다시 빛이 나온다', () => {
  near(M.light(90, 0), 0); near(M.light(90, 1), .25);
  assert.equal(M.word(M.light(90, 1)), '많이 어둡다');
});

test('액정은 전압이 없으면 90° 돌려 밝고, 전압을 끝까지 걸면 못 돌려 캄캄하다', () => {
  near(M.turn(0), 90); near(M.turn(100), 0);
  near(M.pixel(0, 0), 1); near(M.pixel(100, 0), 0);
  for (let v = 10; v < 90; v += 5) assert.ok(M.pixel(v, 0) > M.pixel(v + 5, 0));
});

test('앞 편광판을 90° 돌려 붙이면 밝은 곳과 어두운 곳이 뒤바뀐다', () => {
  for (let v = 0; v <= 100; v += 10) near(M.pixel(v, 0) + M.pixel(v, 1), 1);
});

test('세 칸을 256단계로 나누면 약 1677만 색이다', () => {
  assert.equal(M.COLORS, 16777216); assert.equal(M.level(1), 255); assert.equal(M.level(0), 0);
  assert.equal(M.name(255, 255, 0), '노랑'); assert.equal(M.name(255, 0, 0), '빨강'); assert.equal(M.name(255, 255, 255), '하양'); assert.equal(M.name(0, 0, 0), '검정');
});
