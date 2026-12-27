// P14-01 역학적 에너지 보존 모형: node --test tests/P14-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P14/01/P14-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('20 m 내려오면 20 m/s, 45 m 내려오면 30 m/s', () => {
  near(M.speed(30, 10), 20);
  near(M.speed(45, 0), 30);
  near(M.speed(40, 35), 10);
  assert.equal(M.drop(30, 10), 20);
  assert.equal(M.drop(20, 35), 0);
});

test('레일 어디에서나 운동 에너지와 위치 에너지의 합이 같다', () => {
  for (const [H, h, v0, m] of [[30, 10, 0, 500], [45, 40, 0, 1000], [30, 20, 10, 750]]) {
    const E = M.potential(m, H) + M.kinetic(m, v0);
    for (let x = 0; x <= M.XE; x += .7) { const y = M.yAt(x, H, h); near(M.potential(m, y) + M.kinetic(m, M.speed(H, y, v0)), E, 1e-6); }
  }
});

test('질량이 달라도 같은 높이에서 속력이 같다', () => {
  for (const m of [500, 1000, 1500]) near(Math.sqrt(2 * (M.potential(m, 30) - M.potential(m, 10)) / m), 20);
});

test('레일이 이어져 있고 꼭대기 높이가 맞다', () => {
  for (const [H, h] of [[10, 45], [45, 0], [30, 35]]) {
    near(M.yAt(0, H, h), H); near(M.yAt(M.XA, H, h), 0); near(M.yAt(M.XB, H, h), h); near(M.yAt(M.XE, H, h), 0);
    for (let x = 0; x < M.XE; x += .05) assert.ok(Math.abs(M.yAt(x + .05, H, h) - M.yAt(x, H, h)) < .16);
  }
  near(M.yAt(M.xDown(40, 12), 40, 5), 12, 1e-9);
});

test('출발점보다 높은 언덕은 못 넘고 꼭 출발한 높이에서 되돌아온다', () => {
  const R = M.ride(30, 35);
  assert.equal(R.back, 1);
  const p = M.posAt(R, R.T);
  near(p.y, 30, .15);
  assert.ok(p.x < M.XB);
  near(M.posAt(R, 2 * R.T - .001).x, 0, .05);
  assert.equal(M.posAt(R, R.T + 1).dir, -1);
  assert.equal(M.ride(30, 29).back, 0);
  near(M.posAt(M.ride(30, 29), 999).x, M.XE, .01);
});

test('처음부터 10 m/s 로 달리면 5 m 더 높은 곳까지 간다', () => {
  assert.equal(M.reach(30, 10), 35);
  assert.equal(M.ride(30, 34, 10).back, 0);
  assert.equal(M.ride(30, 36, 10).back, 1);
});
