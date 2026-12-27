// P21-01 전하와 전위차 모형: node --test tests/P21-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P21/01/P21-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1 μC 이 100 V, 400 V 를 지나면 100 μJ, 400 μJ 을 얻어 10 m/s, 20 m/s 가 된다', () => {
  near(M.work(1, 100), 100); near(M.speed(100), 10);
  near(M.work(1, 400), 400); near(M.speed(400), 20);
  near(M.speed(M.work(3, 300)), 30);
});

test('전위차가 2배면 에너지는 2배, 속력은 √2배', () => {
  near(M.work(2, 400) / M.work(2, 200), 2);
  near(M.speed(M.work(2, 400)) / M.speed(M.work(2, 200)), Math.SQRT2);
});

test('(−)전하는 반대로 가지만 얻는 에너지는 같다', () => {
  assert.equal(M.side(2), 1); assert.equal(M.side(-2), -1); assert.equal(M.side(0), 0);
  near(M.work(-2, 300), M.work(2, 300));
});

test('한가운데에서 놓으면 전위차의 절반만 지난다', () => near(M.work(2, 400 / 2), 400));

test('가만히 놓은 전하는 시간의 제곱에 비례해 나아간다', () => { near(M.gone(.5), .25); near(M.gone(1), 1); near(M.gone(1.4), 1); });

test('두 전하 사이의 힘: 거리 2배면 4분의 1, 종류가 다르면 끌어당긴다', () => {
  near(M.force(1, 1, 10), 1); near(M.force(1, 1, 20), .25); near(M.force(1, 2, 10), 2);
  near(M.force(3, 1, 30), 1 / 3); near(M.force(2, 2, 20), 1); near(M.force(2, 2, 40), .25);
  assert.ok(M.force(1, -1, 10) < 0);
  const k = 9e9; near(k * 1e-6 * 2e-6 / .2 ** 2 / (k * 1e-6 * 1e-6 / .1 ** 2), M.force(1, 2, 20), 1e-12);   // 쿨롱 법칙과 견주기
});
