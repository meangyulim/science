// P36-02 길이 수축 모형: node --test tests/P36-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P36/02/P36-02-model.js');
const T = require('../physics/P36/01/P36-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('8광년 떨어진 별에 빛의 80%로: 땅에서는 10년, 우주선에서는 6년, 4.8광년', () => {
  near(M.earth(8, .8), 10); near(M.ship(8, .8), 6); near(M.seen(8, .8), 4.8);
  near(M.seen(10, .6), 8);
});

test('시간으로 구한 거리와 길이 수축이 같다', () => {
  for (const b of [.1, .5, .8, .9]) near(M.seen(12, b), M.length(12, b));
});

test('100 m 우주선은 60%에서 80 m, 80%에서 60 m로 재어진다', () => {
  near(M.length(100, .6), 80); near(M.length(100, .8), 60); near(M.length(100, 0), 100);
});

test('뮤온이 보면 10 km 가 약 450 m, 제 수명 동안 갈 수 있는 거리보다 짧다', () => {
  near(M.length(10000, .999), 447, 1); assert.ok(M.length(10000, .999) < T.reach0(.999));
});

test('비행기로 서울에서 부산까지 325 km 는 약 0.1 μm 짧아진다', () => {
  const b = 250 / T.C, d = 325e3 * b * b / 2; assert.ok(d > 1e-7 && d < 1.3e-7);
});

test('80%로 지나가는 100 m 우주선은 기둥 앞을 0.25 μs 만에 지난다', () => {
  near(M.pass(100, .8), .25, 1e-3); near(M.pass(100, .8) * .8 * T.C / 1e6, 60, 1e-6);
});
