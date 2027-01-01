// X12-02 팽이의 세차 운동 모형: node --test tests/X12-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X12/02/X12-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, sin, cos} = Math, RAD = PI / 180;

test('바퀴: 20 rad/s, 15 cm 이면 0.82 rad/s 로 7.7초에 한 바퀴', () => {
  const b = M.wheel(.15);
  near(M.spinL(b, 20), 3.6); near(M.torque(b), 2.94); near(M.slow(b, 20), .8167, 1e-4);
  near(M.TAU / M.slow(b, 20), 7.69, .01);
  near(M.TAU / M.slow(b, 26), 10, .01);                       // 문제: 26 rad/s 에서 10초
});

test('2배 빨리 돌면 절반 빠르기로, 축이 2배 길면 2배 빠르게 세차한다', () => {
  near(M.slow(M.wheel(.15), 30) / M.slow(M.wheel(.15), 15), .5);
  near(M.slow(M.wheel(.24), 20) / M.slow(M.wheel(.12), 20), 2);
});

test('축이 수평이면 Ω = Mgd/(Iω) 가 정확한 값과 같다', () => near(M.exact(M.wheel(.15), 20, PI / 2), M.slow(M.wheel(.15), 20)));

test('팽이: 기울기를 바꿔도 Ω 가 같고 150 rad/s 에서 2.45 rad/s', () => {
  const b = M.TOP;
  near(M.push(b) * 1e3, 44.1); near(M.slow(b, 150), 2.45);
  for (const a of [10, 25, 50]) near(M.torque(b, a * RAD) / (M.spinL(b, 150) * sin(a * RAD)), 2.45, 1e-9);
  near(M.slow(b, 80) / M.slow(b, 160), 2);
  near(M.push(b) / (b.I * PI), 117, .1);                      // 문제: 1초에 반 바퀴 세차
});

test('빠른 팽이일수록 정확한 값에 가깝다', () => {
  const r = w => M.exact(M.TOP, w, 25 * RAD) / M.slow(M.TOP, w);
  near(r(150), 1.026, .002); near(r(60), 1.227, .003);
  assert.ok(r(1000) < 1.001);
  near(M.upright(M.TOP), 48.9, .1);
});

test('놓은 뒤 푼 길: 에너지가 지켜지고 평균 세차가 Ω 에 가깝다', () => {
  for (const [b, w, a, T] of [[M.TOP, 150, 25, .6], [M.TOP, 60, 25, .8], [M.wheel(.15), 12, 90, 4]]) {
    const R = M.release(b, w, a * RAD, T, {n: 6000}), E = R.energy(0);
    for (let i = 0; i <= 6000; i += 500) near(R.energy(i) / (M.push(b)), E / M.push(b), 1e-6);
    assert.ok(R.P.every(p => p[0] >= a * RAD - 1e-6), '놓은 자리보다 위로 가지 않는다');
  }
  const R = M.release(M.TOP, 200, 25 * RAD, 1.5, {n: 9000}), q = R.at(1.5);
  near(q.ph / 1.5, M.exact(M.TOP, 200, 25 * RAD), .05);
});

test('까딱임의 폭: 빠른 팽이에서 2 J Mgd sinθ/(Iω)²', () => {
  const b = M.TOP, w = 250, a = 25 * RAD, R = M.release(b, w, a, .3, {n: 6000}), top = Math.max(...R.P.map(p => p[0])) - a;
  near(top / (2 * b.J * M.torque(b, a) / M.spinL(b, w) ** 2), 1, .05);
});

test('돌지 않으면 그냥 떨어지고, 마찰이 있으면 까딱임이 잦아들어 고르게 돈다', () => {
  const f = M.release(M.wheel(.15), 0, PI / 2, .6);
  assert.ok(f.at(.45).th > 150 * RAD && f.at(.45).ph === 0);
  const b = M.wheel(.15), R = M.release(b, 12, PI / 2, 6, {c: 3}), t = R.at(6).th;
  near((R.at(6).ph - R.at(5).ph), M.exact(b, 12, t), .01);
  assert.ok(t > PI / 2 && t < 100 * RAD);
});
