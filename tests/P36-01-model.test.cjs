// P36-01 시간 팽창 모형: node --test tests/P36-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P36/01/P36-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('빛의 60%, 80%로 가면 10초 동안 8초, 6초만 간다', () => {
  near(M.own(10, .6), 8); near(M.own(10, .8), 6); near(M.own(10, 0), 10);
});

test('땅에서 본 빛도 언제나 빛의 속력으로 간다', () => {
  for (const b of [0, .3, .6, .8, .9]) for (let t = .01; t < M.gamma(b) - .02; t += .1) {
    const p = M.photon(t, b), q = M.photon(t + .01, b);
    near(Math.hypot(q.x - p.x, q.y - p.y) / .01, 1, 1e-6);
  }
});

test('비스듬한 길이 길어진 만큼 똑딱이 느려진다', () => {
  for (const b of [.6, .8]) { assert.equal(M.photon(20 - 1e-9, b).n, Math.floor(M.own(10, b) - 1e-6)); near(M.path(b), M.gamma(b)); }
  near(M.photon(M.gamma(.8), .8).y, 1, 1e-9);
});

test('뮤온: 그냥은 약 660 m, 빛의 99.9%면 시간이 느려져 10 km 넘게 간다', () => {
  near(M.reach0(.999), 659, 1); near(M.gamma(.999), 22.4, .05);
  assert.ok(M.reach(.999) > 14000 && M.reach(.999) < 15000);
  assert.ok(M.reach(.99) < 5000 && M.reach(.99) > 4500); assert.ok(M.reach(.9) < 1400);
});

test('GPS: 빠르기로 7, 중력으로 45, 합쳐 하루 38 μs, 빛이 가는 거리로 약 11 km', () => {
  assert.equal(M.GPS.gravity - M.GPS.speed, M.GPS.net);
  near(M.GPS.drift / 1000, 11.4, .05);
  /* 위성의 속력 3.87 km/s 로 셈한 하루의 차이도 약 7 μs */
  near((M.gamma(3870 / M.C) - 1) * 86400 * 1e6, 7.2, .1);
});
