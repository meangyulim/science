// X13-03 은하의 회전 속력 모형: node --test tests/X13-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X13/03/X13-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {sqrt, PI, hypot, cos, sin} = Math;

test('껍질이 안쪽을 당기는 힘은 0이고, 바깥에서는 한가운데에 모인 것과 같다', () => {
  for (const p of [0, .3, .5, .9]) near(M.shell(p), 0, 1e-4);
  near(M.shell(2), -1 / 4, 1e-5); near(M.shell(3), -1 / 9, 1e-5);
  /* 마주 보는 두 조각: 벽의 넓이는 거리²에 비례하고 벽과 이루는 각은 같다 */
  for (const th of [0, .7, 1.5, 2.4]) { const a = M.reach(.5, th), b = M.reach(.5, th + PI), n = (d, t) => (.5 * cos(t) + d); near(Math.abs(n(a, th)), Math.abs(n(b, th + PI)), 1e-9); }
  near(M.reach(.5, 0), .5); near(M.reach(.5, PI), 1.5);
});

test('고른 지구에서 중력은 중심까지의 거리에 비례한다', () => {
  near(M.inside(3185, 0), .125); near(M.grav(3185, 0), 4.9); near(M.grav(6370 / 4, 0), 2.45); near(M.grav(0, 0), 0);
  near(M.grav(6370, 1), 9.8); near(M.inside(6370, 1), 1);
});

test('핵이 무거운 지구는 핵의 표면에서 중력이 약 10.7 m/s² 로 지표보다 세다', () => {
  near(M.grav(M.CORE, 1), 10.68, .02); near(.33 / .55 ** 2, 1.09, .001);
  for (let r = 3480; r <= 6370; r += 100) assert.ok(M.grav(r, 1) > 9.2 && M.grav(r, 1) < 10.8);
});

test('고른 지구의 터널은 약 84분에 오가고 자리는 코사인을 따른다. 크기가 달라도 밀도가 같으면 같다', () => {
  near(M.LOOP / 60, 84.4, .1); const f = M.fall(0); near(f.T, M.LOOP, 1); near(M.fall(0, 2000).T, f.T, 1);
  for (const t of [500, 1700, 2500, 4000]) near(f.at(t), M.R * cos(M.OM * t), 1);
  near(M.fall(1).one / 60, 38.9, .2);                              // 실제 지구를 자세히 셈하면 38.2분
  near(2 * PI * sqrt(M.R * 500 / (M.G0 / 2)), M.LOOP, 1e-6);       // 반지름 절반, 지표 중력 절반
});

test('NGC 3198: 보이는 질량만으로는 10만 광년에서 약 66 km/s, 보이지 않는 질량 1300억을 더하면 약 150 km/s', () => {
  near(M.vOf(M.seen(10), 10), 66.3, .3); near(M.speed(10, 1300), 150.5, .5); near(M.halo(10, 1300), 1300, 1e-9);
  assert.ok(M.vOf(M.seen(14), 14) < M.vOf(M.seen(5), 5) && M.vOf(M.seen(5), 5) < M.vOf(M.seen(2), 2));
  for (let r = 4; r <= 14; r++) near(M.speed(r, 1300), 150, 1.5);
  for (const D of [1200, 1300, 1400]) assert.ok(M.miss(D) < 9, D); for (const D of [0, 1000, 1100, 1500, 1600]) assert.ok(M.miss(D) > 9, D);
});

test('속력이 같으면 안쪽 질량은 거리에 비례한다. 한가운데에 몰려 있으면 4배 멀 때 속력이 절반', () => {
  near(M.need(150, 12) / M.need(150, 4), 3); near(M.vOf(1000, 12) / M.vOf(1000, 3), .5);
});

test('보이는 질량만 있으면 150 km/s 로 가던 10만 광년 자리의 별은 벗어난다', () => {
  assert.ok(M.vOf(M.seen(10), 10) * sqrt(2) < 150);
  const P = M.flee(10, 150, 0, 1), Q = M.flee(10, M.speed(10, 1300), 1300, 1), E = ([x, y, u, w]) => (u * u + w * w) / 2, r = q => hypot(q[0], q[1]);
  assert.ok(r(P[P.length - 1]) > 100); for (const q of Q) near(r(q), 10, 1e-3);
  for (const q of P) near(q[0] * q[3] - q[1] * q[2], 1500, 1e-5);   // 각운동량
  assert.ok(E(P[P.length - 1]) > 0);
});
