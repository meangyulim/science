// G1-08 구르는 운동 모형: node --test tests/G1-08-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/08/G1-08-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const [BALL, DISK, HOOP, ICE] = M.K;

test('앞으로 가는 몫과 도는 몫: 공 5:2, 원판 2:1, 고리 1:1, 얼음은 모두 앞으로', () => {
  near(M.go(.7, BALL), 5); near(M.spin(.7, BALL), 2);
  near(M.go(1.2, DISK), 8); near(M.spin(1.2, DISK), 4);
  near(M.go(1.2, HOOP), 6); near(M.spin(1.2, HOOP), 6);
  near(M.go(1.2, ICE), 12); near(M.spin(1.2, ICE), 0);
});

test('1.2 m 에서 놓으면 원판은 2초 만에 4 m/s, 차례는 얼음 · 공 · 원판 · 고리', () => {
  near(M.speed(1.2, DISK), 4); near(M.acc(1.2, DISK), 2); near(M.time(1.2, DISK), 2);
  const t = [ICE, BALL, DISK, HOOP].map(k => M.time(1.2, k));
  assert.deepEqual([...t].sort((a, b) => a - b), t);
  near(t[0], 1.633, .001); near(t[1], 1.932, .001); near(t[3], 2.309, .001);
});

test('힘으로 구한 속력과 에너지로 구한 속력이 같다', () => {
  for (const h of [.3, .7, 1.2, 1.5]) for (const k of M.K) {
    near(M.acc(h, k) * M.time(h, k), M.speed(h, k)); near(M.speed(h, k) ** 2 / 2, M.go(h, k));
    near(M.at(h, k, M.time(h, k)), M.LEN); near(k * M.go(h, k), M.spin(h, k));
  }
});

test('문제: 0.7 m 에서 굴린 공은 √10 m/s, 고리는 0.9 m 에서 3 m/s', () => {
  near(M.speed(.7, BALL), Math.sqrt(10)); near(M.speed(.7, ICE), 3.742, .001); near(M.speed(.7, HOOP), 2.646, .001);
  near(M.speed(.9, HOOP), 3); near(M.energy(.9), 9);
});

test('볼링공: 7 m/s, 마찰 계수 0.1 이면 2초 뒤 12 m 자리에서 5 m/s 로 구르기 시작한다', () => {
  near(M.tRoll(7, .1), 2); near(M.vRoll(7), 5); near(M.dRoll(7, .1), 12);
  near(M.slow(.1), 1); near(M.gain(.1), 2.5);
  const s = M.state(7, .1, 2); near(s.v, 5); near(s.rim, 5); near(s.x, 12);
  near(M.state(7, .1, 3).x, 17); near(M.state(7, .1, 3).v, 5);
});

test('구를 때의 속력은 마찰 계수와 상관없고 걸리는 시간은 2v₀ ÷ 7μg 이다', () => {
  for (const v of [3, 5.5, 8]) for (const mu of [.1, .15, .3]) {
    const T = M.tRoll(v, mu), s = M.state(v, mu, T);
    near(T, 2 * v / (7 * mu * 10)); near(s.v, 5 * v / 7); near(s.rim, s.v);
  }
  near(M.vRoll(3.5), 2.5); near(M.tRoll(7, .2), 1);
});

test('미끄러지는 동안 에너지의 7분의 2 가 열이 되고 각운동량(바닥의 점 기준)은 그대로다', () => {
  near(M.kinetic(7, 5, 5) / M.kinetic(7, 7, 0), 5 / 7);
  for (const t of [0, .5, 1.3, 2, 4]) { const s = M.state(7, .1, t); near(s.v + .4 * s.rim, 7); }
});

test('구르는 바퀴: 바닥에 닿은 점은 멈춰 있고 꼭대기는 2배로 간다', () => {
  const a = M.mark(0), b = M.mark(Math.PI), c = M.mark(2 * Math.PI);
  near(Math.hypot(a.vx, a.vy), 0); near(b.vx, 2); near(b.y, 2); near(c.x, 2 * Math.PI); near(c.y, 0);
});

test('알갱이로 채운 공 · 원판 · 고리: 축에서 떨어진 거리의 제곱을 평균하면 ⅖ · ½ · 1', () => {
  for (const i of [0, 1, 2]) near(M.grains(i, 400).reduce((a, r) => a + r * r, 0) / 400, M.K[i], .002);
});
