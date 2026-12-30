// G2-13 RC 회로 모형: node --test tests/G2-13-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/13/G2-13-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 kΩ × 100 μF = 1초. 1초에 6.3 V, 2초에 8.6 V, 3초에 9.5 V', () => {
  near(M.tau(10, 100), 1);
  near(M.volt(1, 10, 100), 6.3, .05); near(M.volt(2, 10, 100), 8.6, .05); near(M.volt(3, 10, 100), 9.5, .05); near(M.volt(5, 10, 100), 9.9, .05);
  near(M.volt(2, 10, 100) - M.volt(1, 10, 100), 2.3, .05);
});

test('처음 전류는 V/R, 남은 전압이 절반이면 전류도 절반', () => {
  near(M.current(0, 10, 100), 1); near(M.current(0, 20, 100), .5);
  const t = M.until(5, 10, 100);
  near(t, Math.log(2)); near(M.current(t, 10, 100), .5); near(M.current(2 * t, 10, 100), .25);
});

test('전하의 기울기가 전류이고, 계단을 잘게 나누면 곡선에 다가간다', () => {
  for (const t of [.2, 1, 2.6]) near((M.charge(t + 1e-6, 10, 100) - M.charge(t - 1e-6, 10, 100)) / 2e-6 / 1000, M.current(t, 10, 100), 1e-6);
  const err = dt => { const p = M.stairs(dt, 1, 10, 100).at(-1); near(p[0], 1, 1e-9); return Math.abs(p[1] - M.charge(1, 10, 100)); };
  assert.ok(err(.5) > err(.25) && err(.25) > err(.1) && err(.1) > err(.01)); assert.ok(err(.001) < .5);
  const P = M.stairs(.5, 2, 10, 100);   // 화면의 첫 계단: 0.5초 동안 1 mA → 500 μC, 다음은 250 μC
  near(P[1][1], 500); near(P[2][1], 750); near(P[3][1], 875);
});

test('저항이 2배거나 용량이 2배면 2배 천천히 찬다', () => {
  for (const t of [.4, 1, 3]) { near(M.volt(2 * t, 20, 100), M.volt(t, 10, 100)); near(M.volt(2 * t, 10, 200), M.volt(t, 10, 100)); }
  near(M.charge(1e3, 10, 200), 2000); near(M.charge(1e3, 20, 100), 1000);
});

test('문제: 와이퍼는 20 kΩ × 150 μF = 3초, 4 V 찬 20 kΩ 회로의 전류는 0.3 mA', () => {
  near(M.tau(20, 150), 3); near(M.volt(3, 20, 150), 6.32, .01);
  near(M.current(M.until(4, 20, 100), 20, 100), .3);
  near(M.current(0, 20, 100) * 20, 10);   // 닫는 순간 저항의 전압
});

test('전지가 준 10 mJ 의 절반은 저항의 크기와 상관없이 열이 된다', () => {
  near(M.supplied(100), 10); near(M.stored(100), 5);
  for (const R of [1, 10, 30]) near(M.heat(R, 100), 5, 1e-3);
});

test('제세동기: 200 J, 50 Ω 이면 처음 40 A, 약 3.5 ms 마다 절반', () => {
  near(M.E0, 200); near(M.Q0, .2); near(M.span(50), 5); near(M.half(50), 3.47, .005); near(M.half(100), 6.93, .005);
  near(M.amp(0, 50), 40); near(M.amp(0, 100), 20);
  for (const n of [1, 2, 3, 4]) near(M.left(n * M.half(50), 50), 2000 / 2 ** n, 1e-9);
});

test('합치기: 5 ms 에 736 V, 14.7 A, 173 J. 문제: 10.5 ms 에 245 V, RC 뒤에 37%', () => {
  near(M.left(5, 50), 736, .5); near(M.amp(5, 50), 14.7, .05); near(M.given(5, 50), 173, .5);
  near(M.left(10.5, 50), 245, .5); near(M.left(5, 50) / 2000, .37, .003);
});

test('전류 그래프의 넓이는 저항과 상관없이 0.2 C, 열을 모두 더하면 200 J. 접선은 RC 뒤에 바닥에 닿는다', () => {
  for (const R of [50, 100]) {
    let q = 0, W = 0; const n = 60000, dt = 200 / n;
    for (let i = 0; i < n; i++) { const I = M.amp((i + .5) * dt, R); q += I * dt / 1000; W += I * I * R * dt / 1000; }
    near(q, .2, 1e-4); near(W, 200, 1e-2);
  }
  for (const t of [0, 3, 8]) { const k = (M.left(t + 1e-5, 50) - M.left(t - 1e-5, 50)) / 2e-5; near(-M.left(t, 50) / k, 5, 1e-5); }
});
