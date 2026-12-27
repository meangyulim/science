// P25-01 스피커 모형: node --test tests/P25-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P25/01/P25-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1 A 면 5 N, 소리의 폭은 2 Pa', () => { near(M.push(1), 5); near(M.loud(1), 2, .01); near(M.push(-1), -5); });

test('전류가 2배면 힘도 소리의 폭도 2배이고, 횟수와는 상관없다', () => {
  near(M.loud(2) / M.loud(1), 2, 1e-12);
  near(M.swing(1, 220) / M.swing(1, 440), 4, 1e-9);        // 높은 음일수록 조금만 떨어도 된다
  assert.ok(M.swing(1, 440) < 1e-4);
});

test('코일을 50번에서 100번으로 감으면 힘은 1.56배, 소리는 1.1배쯤이다', () => {
  near(M.pull(.2, 100) / M.pull(.2, 50), 1.56, .005);
  near(M.kit(.2, 100, 1) / M.kit(.2, 50, 1), 1.11, .005);
});

test('자석이 2배로 세면 소리도 2배다', () => near(M.kit(.4, 100, 1) / M.kit(.2, 100, 1), 2, 1e-12));

test('종이컵 스피커는 100번쯤 감을 때 가장 크다', () => {
  let best = 0; for (let N = 20; N <= 200; N += 20) if (M.kit(.2, N, 1) > M.kit(.2, best || 20, 1)) best = N;
  assert.equal(best, 100);
});

test('가볍고 단단한 종이컵이 비닐과 플라스틱보다 크다', () => {
  const p = [0, 1, 2].map(k => M.kit(.2, 100, k)); assert.ok(p[1] > 1.8 * p[0] && p[1] > 1.8 * p[2]);
});
