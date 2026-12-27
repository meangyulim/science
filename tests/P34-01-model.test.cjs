// P34-01 에너지 준위와 선 스펙트럼 모형: node --test tests/P34-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P34/01/P34-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('n = 2 로 떨어지면 656, 486, 434, 410 nm 네 선이 나온다', () => {
  assert.deepEqual([3, 4, 5, 6].map(n => Math.round(M.line(n, 2))), [656, 486, 434, 410]);
  assert.deepEqual([3, 4, 5, 6].map(n => M.name(M.line(n, 2))), ['빨간빛', '청록빛', '파란빛', '보랏빛']);
  near(M.drop(3, 2), 1.89, .002); near(M.drop(4, 2), 2.55, 1e-9);
});

test('n = 1 로 떨어지면 모두 자외선, n = 3 으로 떨어지면 모두 적외선이다', () => {
  for (let n = 2; n <= 30; n++) { assert.equal(M.name(M.line(n, 1)), '자외선'); assert.ok(M.line(n, 1) < 122); }
  for (let n = 4; n <= 30; n++) { assert.equal(M.name(M.line(n, 3)), '적외선'); assert.ok(M.line(n, 3) > 800); }
  near(M.drop(2, 1), 10.2);
});

test('높은 계단일수록 사이가 좁아지고, 이어서 떨어진 것과 한 번에 떨어진 것의 에너지가 같다', () => {
  for (let n = 2; n < 20; n++) assert.ok(M.drop(n + 1, n) < M.drop(n, n - 1));
  near(M.drop(4, 3) + M.drop(3, 2) + M.drop(2, 1), M.drop(4, 1));
  assert.equal(M.drop(2, 2), 0); assert.equal(M.drop(2, 3), 0); assert.equal(M.wave(0), 0);
});

test('n = 4 에서 바닥까지 내려오는 동안 나올 수 있는 빛은 6가지다', () => {
  assert.equal(M.kinds(4), 6); assert.equal(M.kinds(2), 1); assert.equal(M.kinds(3), 3);
  const all = new Set(); for (let n = 2; n <= 4; n++) for (let k = 1; k < n; k++) all.add(M.drop(n, k).toFixed(4));
  assert.equal(all.size, 6);
});

test('계단 차이와 꼭 맞는 광자만 받는다', () => {
  assert.equal(M.lift(1, 10.2), 2); assert.equal(M.lift(1, 11), 0); assert.equal(M.lift(2, 1.89), 3); assert.equal(M.lift(2, 2.55), 4);
});

test('잰 수소 선과 보어 식의 차이는 1 nm 보다 작고, 헬륨에는 맞지 않는다', () => {
  M.LINES.H.forEach(([L], i) => near(L, M.line(3 + i, 2), .5));
  const B = M.bohrHe();
  assert.ok(B.length > 4 && Math.round(B[0]) === 469);
  /* 가장 밝은 노란 선 587.6 nm 둘레에는 셈한 선이 없다 */
  assert.ok(B.every(v => Math.abs(v - 587.6) > 20));
  assert.ok(M.LINES.He.slice(0, 4).every(([L]) => B.every(v => Math.abs(v - L) > 5)));
});

test('햇빛의 검은 선에서 수소와 나트륨의 선을 찾을 수 있다', () => {
  for (const [L] of M.LINES.H.slice(0, 3)) assert.ok(M.SUN.some(([v, e]) => e === 'H' && Math.abs(v - L) < .5));
  assert.ok(M.SUN.some(([v, e]) => e === 'Na' && Math.abs(v - M.LINES.Na[0][0]) < .5));
});
