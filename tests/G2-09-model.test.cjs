// G2-09 자체 유도 모형: node --test tests/G2-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/09/G2-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('닫는 순간 10 V 는 모두 코일에 걸리고 전류는 1초에 10 A 의 빠르기로 는다', () => {
  near(M.amp(1, 5, 0), 0); near(M.back(1, 5, 0), 10); near(M.slope(1, 5, 0), 10); near(M.slope(2, 5, 0), 5);
});

test('전류의 기울기 × L 과 저항의 전압을 더하면 언제나 10 V', () => {
  for (const [L, R] of [[1, 5], [2, 4], [.5, 10]]) for (const t of [.05, .2, .6]) {
    const d = 1e-6, k = (M.amp(L, R, t + d) - M.amp(L, R, t - d)) / 2 / d;
    near(k, M.slope(L, R, t), 1e-5); near(L * k + R * M.amp(L, R, t), 10, 1e-5);
  }
});

test('0.1초마다 셈하면 1, 1.5, 1.75 A, 더 잘게 나누면 매끈한 곡선', () => {
  assert.deepEqual(M.hops(1, 5, .1, 3).map(p => +p[1].toFixed(6)), [0, 1, 1.5, 1.75]);
  const P = M.hops(1, 5, .0001, 2000); near(P[2000][1], M.amp(1, 5, .2), 1e-3);
});

test('L/R 초에 63 %, 다섯 배가 지나면 거의 2 A', () => {
  near(M.tau(1, 5), .2); near(M.amp(1, 5, .2) / 2, .632, .001); near(M.amp(1, 5, 1), 2, .02);
  near(M.tau(2, 5), .4);                                          // 맞추기 문제
});

test('1 A 가 흐를 때 코일은 5 V, 다 자라면 0 V', () => {
  const t = .2 * Math.log(2); near(M.amp(1, 5, t), 1); near(M.back(1, 5, t), 5); near(M.back(1, 5, 9), 0, 1e-9);
});

test('0.5 H 에 2 A 면 1 J, 막대를 더한 넓이가 ½LI²', () => {
  near(M.energy(.5, 2), 1); near(M.work(.5, 2, 4), 1); near(M.work(.5, 2, 400), 1, 1e-9);
  near(M.energy(.4, 3), 1.8); near(M.energy(.5, 4) / M.energy(.5, 2), 4);
});

test('1 ms 에 끊으면 1000 V, 10 ms 면 100 V. 쏟아지는 에너지는 쌓인 에너지와 같다', () => {
  near(M.kick(.5, 2, .001), 1000); near(M.kick(.5, 2, .01), 100); near(M.kick(.5, 2, .002), 500);
  near(M.kick(.5, 2, .001) * 2 / 2 * .001, M.energy(.5, 2));     // 전압 × 평균 전류 × 시간
});

test('감은 수가 2배면 자체 유도 계수는 4배', () => near(M.wound(2), 4));
