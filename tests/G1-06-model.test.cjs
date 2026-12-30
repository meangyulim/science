// G1-06 회전 관성 모형: node --test tests/G1-06-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/06/G1-06-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('추를 2배 멀리 두면 회전 관성은 4배, 4초 동안 도는 바퀴 수는 4분의 1', () => {
  near(M.dumb(1, .2), .08); near(M.dumb(1, .4), .32); near(M.dumb(1, .4) / M.dumb(1, .2), 4);
  near(M.turns(M.dumb(1, .2)), 4, .03); near(M.turns(M.dumb(1, .4)), 1, .01);
});

test('힘도 2배, 팔도 2배라서 돌림힘은 4배다. 돌림힘 ÷ 각가속도 = mr²', () => {
  near(M.force(1, .2), 2); near(M.force(1, .4), 4);
  near(M.force(1, .4) * .4 / (M.force(1, .2) * .2), 4);
  for (const [m, r] of [[1, .4], [1.5, .3]]) near(2 * M.force(m, r) * r / M.AL, M.dumb(m, r));
});

test('원판을 잘게 나눌수록 ½MR² 에 다가간다', () => {
  near(M.layers(1), 1); near(M.layers(2), .8125); near(M.layers(4), .6640625);
  let last = 2; for (const n of [1, 2, 4, 8, 16, 32, 64]) { const v = M.layers(n); assert.ok(v < last && v > .5); last = v; }
  near(M.layers(64), .5, .011); near(M.layers(2000), .5, 1e-3);
  near(M.disc(2, .4), .16); near(M.ring(2, .4), .32); near(M.ring(2, .4), M.dumb(1, .4));
});

test('막대: 가운데 1/12 ML², 끝 1/3 ML², 4배', () => {
  near(M.rod(1.2, 1), .1); near(M.shift(M.rod(1.2, 1), 1.2, .5), .4); near(M.shift(M.rod(1.2, 1), 1.2, .5), 1.2 / 3);
  near(M.slices(1.2, 1, 10, 0), .099); near(M.slices(1.2, 1, 10, .5), .399); near(M.slices(1.2, 1, 2000, .5), .4, 1e-6); near(M.slices(1.2, 1, 2000, .25), .175, 1e-6);
  near(M.turns(.1, M.TAU2), 4, .01); near(M.turns(.4, M.TAU2), 1, .01);
});

test('문제의 답', () => {
  near(M.dumb(1, .3) / M.dumb(1, .2), 2.25);
  near(M.disc(1, .4), M.dumb(1, .2));                                 // 원판 1 kg · 0.4 m = 추 0.2 m
  near(M.shift(M.rod(12, 1), 12, .5), 4);                             // 문
  near(M.disc(1.4, .5), M.shift(M.rod(1.2, 1), 1.2, .25));            // 원판 0.175 = 축을 0.25 m 옮긴 막대
});

test('방망이를 10 cm 짧게 잡으면 약 0.7배, 망치는 머리 쪽을 잡으면 10배 넘게 쉽다', () => {
  near(M.bat(.05), .275); near(M.bat(.15), .194); near(M.bat(.15) / M.bat(.05), .705, .001);
  assert.ok(M.hammer(0) / M.hammer(M.HAM.at) > 10); near(M.hammer(0), .0437, 1e-4); near(M.hamCm, .25, 1e-9);
});
