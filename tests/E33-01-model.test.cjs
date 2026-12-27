// E33-01 터널 효과 모형: node --test tests/E33-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E33/01/E33-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('에너지가 벽보다 낮아도 확률이 0이 아니고, 벽이 없으면 모두 지난다', () => {
  for (const U of [1.5, 2, 3]) for (let L = .1; L <= 1; L += .1) { const p = M.pass(L, U); assert.ok(p > 0 && p < 1); }
  near(M.pass(0, 2), 1);
});

test('두께가 조금만 늘어도 몇 배씩 준다. 2 eV 벽은 0.1 nm마다 약 3분의 1', () => {
  near(M.pass(.4, 2) * 1000, 64, 1.5); near(M.pass(.5, 2) * 1000, 23.5, 1);
  for (let L = .3; L < .9; L += .1) { const k = M.pass(L, 2) / M.pass(L + .1, 2); assert.ok(k > 2.4 && k < 3, `${k}`); }
  assert.ok(M.pass(.4, 3) < M.pass(.4, 2));
});

test('남은 확률 파동의 진폭을 제곱하면 통과할 확률이고, 벽 안에서 끊어지지 않고 준다', () => {
  near(M.left(.4, 2) ** 2, M.pass(.4, 2)); near(M.amp(0, .4, 2), 1); near(M.amp(.4, .4, 2), M.left(.4, 2)); near(M.amp(2, .4, 2), M.left(.4, 2));
  for (let z = 0; z < .4; z += .05) assert.ok(M.amp(z + .05, .4, 2) < M.amp(z, .4, 2));
});

test('STM: 0.1 nm 다가가면 전류가 10배, 높이를 맞추면 어디서나 전류가 같다', () => {
  near(M.current(.6), 1); near(M.current(.5), 10, 1e-9); near(M.gapFor(10), .5);
  for (let x = 0; x <= 3.6; x += .07) near(M.current(M.gap(x, M.follow(x))), 1, 1e-9);
});

test('바늘은 얹힌 원자에서 가장 높고 빠진 자리에서 가장 낮다', () => {
  const X = Array.from({length: 331}, (_, i) => .15 + i / 100), top = X.reduce((a, b) => (M.follow(b) > M.follow(a) ? b : a)), low = X.reduce((a, b) => (M.follow(b) < M.follow(a) ? b : a));
  near(top, M.EXTRA, .02); near(low, M.HOLE, .02);
});
