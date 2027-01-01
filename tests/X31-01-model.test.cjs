// X31-01 자유 에너지 모형: node --test tests/X31-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X31/01/X31-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('얼 때의 다툼: −10 ℃ 에서는 방이 더 얻고, 0 ℃ 에서는 같고, 10 ℃ 에서는 덜 얻는다', () => {
  near(M.room(-10), 1270, .5); near(M.water(0), 1223, .5); near(M.room(10), 1180, .5);
  near(M.net(-10, 0), 46.5, .2); near(M.net(0, 0), 0); assert.ok(M.net(10, 0) < 0);
});

test('전체 엔트로피가 는 만큼 × T 가 G 가 준 만큼이고, 두 직선의 차이와 같다', () => {
  near(M.dG(-10, 0), -12.2, .1); near(M.dG(10, 0), 12.2, .1);
  for (const c of [0, 40, 100]) for (let t = -20; t <= 20; t += 5) near(M.gIce(t) - M.gWater(t, c), M.dG(t, c), 1e-9);
  /* 직선의 기울기는 −S */
  near((M.gIce(1) - M.gIce(0)) * 1000, -M.SI, 1e-9); near((M.gWater(1, 50) - M.gWater(0, 50)) * 1000, -(M.SI + M.water(50)), 1e-9);
});

test('소금: 두 직선이 만나는 온도가 내려간다. −4 ℃ 의 얼음을 녹이는 가장 적은 소금은 10 g 간격에서 70 g', () => {
  near(M.melt(0), 0); near(M.melt(100), -6.2, .1);
  near(M.gIce(M.melt(60)), M.gWater(M.melt(60), 60), 1e-9);
  const c = []; for (let i = 0; i <= 100; i += 10) if (M.melt(i) <= -4) c.push(i); assert.equal(c[0], 70);
  /* 어는점 내림 상수 1.86 ℃·kg/mol 과 맞는다 */
  near(-M.melt(10) / (2 * 10 / 58.44), 1.86, .03);
});

test('열용량까지 넣어 정확히 셈해도 −20 ℃ 에서 G 의 차이는 7% 안쪽으로 맞는다', () => {
  const T = 253, ci = 2.1, cw = 4.2, H = M.L + (cw - ci) * (T - 273), S = M.L / 273 + (cw - ci) * Math.log(T / 273);
  assert.ok(Math.abs((T * S - H) / M.dG(-20, 0) - 1) < .07);
});

test('과냉각 −8 ℃ 의 물은 10% 만 얼어도 0 ℃ 가 된다 · 갈륨은 약 29 ℃', () => { near(M.flash(-8), .1, .003); near(M.meltAt(80, 265), 29, .2); });

test('300 K 의 기체 1몰: 2배로 부풀 때 가장 큰 일 1729 J, 한 번에 1247 J, 빈 곳으로는 0', () => {
  near(M.drop(20), 1729, 1); near(M.work(20, 1), 1247, 1); near(M.work(20, 8), 1653, 1); assert.equal(M.work(20, 0), 0);
  let w = 0; for (const n of [0, 1, 2, 4, 8, 64, 4096]) { const x = M.work(20, n); assert.ok(x >= w && x < M.drop(20)); w = x; }
  near(M.work(20, 4096), M.drop(20), .4); near(M.work(20, Infinity), M.drop(20));
});

test('놓친 일은 T × 새로 생긴 엔트로피. 빈 곳으로 퍼지면 R ln 2', () => { near(M.made(20, 0), M.R * Math.log(2), 1e-9); near(M.lost(20, 1), 482, 1); });

test('문제의 답: 30 L 로 한 번에 부풀면 1663 J, 가장 큰 일의 90% 를 넘는 가장 적은 횟수는 4번', () => {
  near(M.work(30, 1), 1663, 1); near(M.drop(30), 2740, 1);
  assert.equal([1, 2, 4, 8].find(n => M.work(20, n) / M.drop(20) > .9), 4);
  near(M.work(20, 2) / M.drop(20), .84, .005); near(M.work(20, 4) / M.drop(20), .915, .005);
});
