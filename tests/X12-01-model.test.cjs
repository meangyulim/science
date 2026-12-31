// X12-01 물리 진자 모형: node --test tests/X12-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X12/01/X12-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, sqrt, sin, cos} = Math;

test('1 m 막대의 끝을 걸면 T = 2π√(2L/3g) = 1.64초', () => {
  near(M.period(.5), 2 * PI * sqrt(2 / (3 * 9.8)));
  near(M.period(.5), 1.64, .003);
  near(M.inertia(1.2, .5), .4);
  near(M.turnBack(1.2, .5), 5.88);
  near(2 * PI * sqrt(M.inertia(1.2, .5) / M.turnBack(1.2, .5)), M.period(.5));
});

test('d = k = 0.29 m 에서 가장 짧고, 가운데로 가면 끝없이 길어진다', () => {
  const k = sqrt(M.K2);
  near(k, .2887, 1e-4);
  near(M.equal(k), 2 * k);
  for (let d = .02; d <= .5; d += .01) assert.ok(M.period(d) >= M.period(k) - 1e-12);
  near(M.period(k), 1.525, .001);
  near(M.period(.1), 1.94, .003);
  near(M.period(.03), 3.36, .01);
  assert.ok(M.period(1e-4) > 50);
});

test('주기가 같은 두 자리의 거리가 같은 주기의 단진자 길이다 (케이터 진자)', () => {
  for (const d of [.5, .4, .35]) {
    const e = M.twin(d);
    near(M.period(d), M.period(e));
    near(M.thread(d + e), M.period(d));
  }
  near(.5 + M.twin(.5), 2 / 3);
  near(4 * PI ** 2 * (2 / 3) / M.period(.5) ** 2, 9.8);
  near(M.twin(.4), .208, .001);                       // 문제: 21 cm
});

test('질량이 모두 테두리에 있는 굴렁쇠를 걸면 길이 2R 인 단진자와 같다', () => near(M.equal(.3, .09), .6));

test('질량이 한 점에 모이면 단진자가 된다', () => near(M.period(.7, 0), M.thread(.7)));

test('큰 각의 주기: 90° 에서 약 1.18배, 푼 길의 에너지가 지켜진다', () => {
  near(M.stretch(PI / 2), 1.1803, 1e-4);
  near(M.stretch(.2), 1 + .2 ** 2 / 16, 1e-5);
  const A = PI / 2, f = M.shape(A), Q = 2 * PI * M.stretch(A), h = 1e-3;
  near(f(0), A); near(f(.25), 0, 1e-6); near(f(.5), -A, 1e-9);
  for (const u of [.05, .12, .2, .33, .6]) { const v = (f(u + h) - f(u - h)) / (2 * h * Q); near(v * v / 2 - cos(f(u)), -cos(A), 2e-3); }
  near(M.swing(2, .2, 1), -.2, 1e-3);
});

test('방망이: 34, 46, 58, 70 cm 를 맞으면 손의 속도는 4, 2, 0, −2 m/s', () => {
  near(M.sweet(.46), .58, 1e-4);
  [[.34, 4], [.46, 2], [.58, 0], [.70, -2]].forEach(([x, v]) => near(M.hand(x, .46), v, .005));
  near(M.sweet(.5), .61, .001);
  near(M.slide, 2);
});

test('손이 가만히 있는 자리는 I/(Md) 이고, 못에 걸었을 때 못이 받는 충격량도 0 이다', () => {
  const {M: m, J} = M.BAT;
  for (const d of [.36, .46, .55]) {
    const x = M.sweet(d), I = M.inertia(m, d, M.KB);
    near(x, I / (m * d));
    near(M.hand(x, d), 0);
    near(m * d * (J * x / I) - J, 0);                 // 질량중심의 운동량 = 공이 준 것뿐
  }
  near(.9 * 2 / 3, .6);                               // 문: 폭 90 cm → 경첩에서 60 cm
  near(M.equal(.45, .9 ** 2 / 12), .6);
});
