// X14-03 강제 진동과 공명 모형: node --test tests/X14-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X14/03/X14-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), TAU = 2 * Math.PI;

test('오래 흔들면 x = A cos(ωt − δ) 가 된다: 가만히 있던 추를 직접 적분해서 견준다', () => {
  for (const [w, g, w0, f] of [[6, .6, 6, 72], [4, .6, 6, 72], [10, 1, 6, 72], [7.85, .4, 7.854, .5]]) {
    const q = {x: 0, v: 0}, dt = .002, n = Math.round(24 / g / dt);
    for (let i = 0; i < n; i++) { if (i === 700) { const e = M.start(i * dt, w, g, w0, f); near(q.x, e.x, 1e-7); near(q.v, e.v, 1e-6); } M.step(q, w * i * dt, w, g, w0, f, dt); }
    const s = M.steady(w * n * dt, w, g, w0, f); near(q.x, s.x, 1e-6); near(q.v, s.v, 1e-5);
  }
});

test('봉우리는 √(ω₀² − 2γ²) 에 있고, 저항이 크면 낮아지고 왼쪽으로 간다', () => {
  for (const [g, w0] of [[.4, 7.854], [2, 7.854], [.6, 6]]) {
    const p = M.peak(g, w0), A = M.amp(p, g, w0, 1);
    assert.ok(p < w0 && A > M.amp(p * 1.001, g, w0, 1) && A > M.amp(p * .999, g, w0, 1));
  }
  near(M.peak(2, TAU * 1.25) / TAU, 1.167, 1e-3);
  assert.ok(M.amp(M.peak(2, 8), 2, 8, 1) < M.amp(M.peak(.4, 8), .4, 8, 1) / 4);
});

test('주기 0.1초 × 층수인 세 건물: 1.25 Hz 로 흔들면 8층만 크게 흔들린다', () => {
  const A = n => 100 * M.amp(TAU * 1.25, .4, TAU * M.own(n), .5);
  near(M.own(8), 1.25); near(A(8), 7.96, .01);
  assert.ok(A(5) < .6 && A(12) < 1.6);
});

test('늦는 각: 느리면 0°, 공명에서 90°, 빠르면 180° 에 가깝다', () => {
  const d = w => M.lag(w, .6, 6) * 360 / TAU;
  assert.ok(d(.5) < 2); near(d(6), 90); assert.ok(d(60) > 178);
  near(M.lag(5.99, 1e-9, 6), 0, 1e-6);
});

test('공명에서 흔들리는 폭은 손이 흔드는 폭의 Q 배이고, 늦는 각의 사인이 폭을 정한다', () => {
  near(M.amp(6, .6, 6, 36 * 2), 2 * M.Q(.6, 6)); near(M.Q(.6, 6), 5);
  for (const w of [1.5, 4, 6, 10]) near(M.amp(w, .6, 6, 72), 2 * M.Q(.6, 6) * 6 / w * Math.sin(M.lag(w, .6, 6)));
});

test('힘이 하는 일과 저항이 빼앗는 일이 같다. 공명에서는 힘이 한 번도 거꾸로 일하지 않는다', () => {
  for (const w of [2, 6, 9]) {
    const n = 4000; let F = 0, R = 0, low = 0;
    for (let i = 0; i < n; i++) { const ph = TAU * i / n, {v} = M.steady(ph, w, .6, 6, 72), p = 72 * Math.cos(ph) * v; F += p / n; R += 2 * .6 * v * v / n; low = Math.min(low, p); }
    near(F, R, 1e-6); near(F, M.power(w, .6, 6, 72), 1e-6);
    if (w === 6) near(low, 0, 1e-9); else assert.ok(low < -1);
  }
});

test('문제: ω₀ = 10, γ = 0.5, F₀/m = 2 이면 공명에서 20 cm, 가만히 밀면 2 cm', () => { near(M.amp(10, .5, 10, 2), .2); near(M.amp(0, .5, 10, 2), .02); });
test('문제: 12층 건물은 0.8 이나 0.85 Hz 에서 가장 크게 흔들린다', () => {
  const A = f => M.amp(TAU * f, .4, TAU * M.own(12), .5), P = M.peak(.4, TAU * M.own(12)) / TAU, top = A(P);
  assert.ok(A(.8) > .85 * top && A(.85) > .85 * top && A(.75) < .85 * top && A(.9) < .85 * top);
});
test('문제: 1.6 Hz 로 흔들리는 땅에서 1.25 Hz 건물을 1.6 Hz 로 고치면 약 5배 크게 흔들린다', () => {
  const A = f0 => M.amp(TAU * 1.6, .4, TAU * f0, .5); near(A(1.6) / A(1.25), 5, .1);
});
test('문제: 아주 빠르게 흔들면 땅에서 본 꼭대기는 땅과 반대로 움직여 제자리에 남는다', () => {
  const D = .03, w = 16, g = .15, w0 = 2, f = D * w * w;
  for (const ph of [0, 1, 2, 3]) assert.ok(Math.abs(D * Math.cos(ph) + M.steady(ph, w, g, w0, f).x) < .05 * D);
});
test('문제: ω₀ = 10 rad/s, γ = 0.25 /s 이면 Q = 20', () => near(M.Q(.25, 10), 20));
