// G2-15 리액턴스와 임피던스 모형: node --test tests/G2-15-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/15/G2-15-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('60 Hz 에서는 코일도 축전기도 약 38 Ω, 전류는 2.6 A', () => {
  near(M.XL(60), 37.7, .05); near(M.XC(60), 37.9, .05); for (const k of [0, 1, 2]) near(M.alone(k, 60), 2.65, .03);
});

test('진동수가 2배면 코일의 방해는 2배, 축전기의 방해는 절반', () => {
  near(M.XL(120) / M.XL(60), 2); near(M.XC(120) / M.XC(60), .5); near(M.XL(120), 75.4, .05); near(M.XC(120), 18.9, .05); near(M.oppose(0, 120), M.oppose(0, 30));
});

test('코일의 전압은 전류의 기울기, 축전기의 전류는 전압의 기울기. 전류는 ¼주기 늦거나 앞선다', () => {
  const d = (f, u) => (f(u + 1e-6) - f(u - 1e-6)) / 2e-6 / 2 / Math.PI;
  for (const u of [.05, .2, .43, .8]) {
    near(d(x => M.wave(1, x).i, u), M.wave(1, u).v, 1e-6); near(d(x => M.wave(2, x).v, u), M.wave(2, u).i, 1e-6);
    near(M.wave(1, u + .25).i, M.wave(1, u).v, 1e-9); near(M.wave(2, u - .25).i, M.wave(2, u).v, 1e-9); near(M.wave(0, u).i, M.wave(0, u).v);
  }
  near(M.lag(1, 60), 4.17, .01); near(M.lag(2, 60), -4.17, .01); near(M.lag(0, 60), 0);
});

test('기전력은 코일을 지나는 자기력선의 기울기라, 하나도 지나지 않을 때 가장 크다', () => {
  near(M.flux(0), 0); near(M.emf(0), 1); near(M.flux(Math.PI / 2), 1); near(M.emf(Math.PI / 2), 0);
});

test('100 Hz, 30 Ω: 방해 30 · 63 · 23 Ω 을 이으면 50 Ω, 전류 2.0 A, 전압은 60 · 125 · 45 V', () => {
  near(M.XL(100), 62.8, .05); near(M.XC(100), 22.7, .05); near(M.net(100), 40.1, .05); near(M.Z(100, 30), 50.1, .05); near(M.I(100, 30), 2, .01); near(M.phase(100, 30), 53.2, .1);
  const p = M.parts(100, 30); near(p.R, 60, .2); near(p.L, 125, .6); near(p.C, 45, .5); near(p.R + p.L + p.C, 230, 1);
  near(Math.hypot(p.R, p.L - p.C), 100, 1e-9);
});

test('순간 전압은 언제나 그냥 더하면 전원의 전압이다', () => {
  for (const [f, R] of [[100, 30], [40, 20], [60, 50]]) for (let a = 0; a < 6.3; a += .37) { const v = M.now(f, R, a); near(v.R + v.L + v.C, 100 * Math.sin(a + M.phase(f, R) * Math.PI / 180), 1e-9); }
});

test('공진: 약 60 Hz 에서 저항만 남아 3.3 A 로 가장 크다', () => {
  near(M.f0(), 60.2, .05); near(M.Z(M.f0(), 30), 30, 1e-9); near(M.I(60, 30), 3.33, .01);
  for (const f of [30, 45, 55, 66, 90, 120]) assert.ok(M.I(f, 30) < M.I(60, 30));
});

test('문제: 40 Hz 에서 코일의 전류 4.0 A, 40 Ω 과 30 Ω 을 이으면 50 Ω, 콘센트는 약 311 V, 10 μF 은 100 Hz 에서 159 Ω', () => {
  near(M.alone(1, 40), 4, .03); near(Math.hypot(40, 30), 50); near(M.net(89), 30, .5); near(M.Z(89, 40), 50, .3);
  near(M.peak(220), 311, .2); near(M.XC(100, 10e-6), 159, .3); near(M.XC(2000, 10e-6), 7.96, .01);
});

test('화면의 다른 값: 60 Hz 코일 2.7 A, 40 Hz·30 Ω 은 44 Ω·2.3 A, 꼭대기가 겹친다고 하는 59~61 Hz 의 어긋남은 4° 안쪽', () => {
  near(M.alone(1, 60), 2.65, .01); near(M.alone(0, 60), 2.63, .01); near(M.Z(40, 30), 43.6, .2); near(M.I(40, 30), 2.3, .02);
  for (const f of [59, 60, 61]) assert.ok(Math.abs(M.phase(f, 30)) < 4); assert.ok(Math.abs(M.phase(62, 30)) > 4);
});
