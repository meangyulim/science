// X54-06 라모어 세차와 자기 공명 모형: node --test tests/X54-06-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/06/X54-06-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const vec = (a, b, e = 1e-6) => a.forEach((x, i) => near(x, b[i], e));
const TAU = 2 * Math.PI, len = v => Math.hypot(...v);
/* 여기서는 시간의 단위를 μs 로 잡아 γ = 2π × 42.58 rad/(μs·T) */
const g = TAU * M.G;
test('dM/dt = γ M × B 를 수치로 풀면 ω = γB 로 돌고, 기운 각과 무관하며 길이와 z 성분이 그대로다', () => {
  for (const B of [.5, 1, 3]) for (const th of [10, 30, 60, 90, 130]) {
    const T = 1 / M.larmor(B), v0 = M.precess(th, 0);
    vec(M.solve(v0, () => [0, 0, B], g, T, 4000), v0);                          // 꼭 한 바퀴
    const q = M.solve(v0, () => [0, 0, B], g, T * .3, 4000); vec(q, M.precess(th, .3)); near(len(q), 1, 1e-9); near(q[2], v0[2], 1e-9);
  }
});
test('양성자(γ > 0)는 B 를 위로 두면 위에서 보아 시계 방향, B 를 뒤집으면 반시계 방향', () => {
  const v0 = [1, 0, 0], T = 1 / M.larmor(1) / 8;
  assert.ok(M.solve(v0, () => [0, 0, 1], g, T, 500)[1] < -.5); assert.ok(M.solve(v0, () => [0, 0, -1], g, T, 500)[1] > .5); assert.ok(M.precess(90, 1 / 8)[1] < -.5);
});
test('돌림힘과 도는 원이 함께 커져 진동수는 B 에만 달렸다: 30° → 90°, B 2배면 돌림힘 4배, 진동수 2배', () => {
  for (const th of [10, 45, 90]) near(M.torque(2, th) / M.side(th), 2); near(M.torque(2, 90) / M.torque(1, 30), 4); near(M.larmor(2) / M.larmor(1), 2);
  near(M.larmor(1.5), 63.87, 1e-9); near(M.larmor(3), 127.74, 1e-9);
});
test('hf 와 위아래의 에너지 차가 같다. 1 T, 300 K 에서 백만 개에 약 3개 더 많다', () => {
  near(M.gap(1), 2.821e-26, 1e-29); near(M.excess(1, 300) * 1e6, 3.4, .05); near(M.gap(2) / M.gap(1), 2);
});
test('박자가 맞으면 눕는 각은 γB₁t', () => {
  for (const b1 of [5, 10, 20]) for (const us of [100, 300, 587]) { const a = M.flip(b1, us); near(M.tilt(0, b1, us), a <= 180 ? a : 360 - a, 1e-6); near(a, M.G * b1 * 1e-6 * us * 360, 1e-9); }
  near(M.quarter(10), 587.13, .01); near(M.quarter(5), 1174.26, .01); near(M.flip(10, M.quarter(10)), 90); near(M.flip(5, 1170), 89.7, .05);
  assert.ok(M.rot(0, 10, M.quarter(10))[1] > .999);                            // B₁ 이 x′ 이면 시계 방향으로 돌아 +y′ 로 눕는다
  near(M.quarter(10) * 1e-6 * M.larmor(1) * 1e6, 25000, 1);                    // 그동안 세차는 꼭 25000바퀴
});
test('어긋나면 가장 많이 뒤집힌 정도는 ω₁²/(ω₁² + Δ²)', () => {
  for (const b1 of [5, 10, 20]) for (const D of [0, 200, -425.8, 850, 1277.4]) {
    let hi = 0; const T = 1e6 / M.eff(D, b1); for (let i = 0; i <= 2000; i++) { const v = M.rot(D, b1, T * i / 2000); near(len(v), 1, 1e-9); hi = Math.max(hi, (1 - v[2]) / 2); } near(hi, M.most(D, b1), 1e-6);
  }
  near(M.most(425.8, 10), .5); near(M.most(3 * 425.8, 10), .1, 1e-12); near(M.most(850, 10), .2, .001); near(M.most(0, 1), 1);
});
/* 밖에서 본 문제를 그대로 적분한다. 계산을 줄이려고 B₀ 를 40배 센 B₁ 쯤으로 작게 잡는다(식은 어떤 비에서도 정확하다) */
const B1 = 10e-6, B0 = 400e-6;
const lab = (D, us, field) => M.solve([0, 0, 1], field, g, us, 60000);
test('함께 도는 자리에서 본 것을 돌려 놓으면 밖에서 수치로 푼 것과 같다', () => {
  for (const D of [0, 425.8, -850]) for (const us of [300, 587, 1000]) {
    const f = M.larmor(B0) + D * 1e-6, a = lab(D, us, t => [B1 * Math.cos(TAU * f * t), -B1 * Math.sin(TAU * f * t), B0]);
    vec(a, M.out(M.rot(D, 10, us), f * us), 2e-5); near(len(a), 1, 1e-7);
  }
});
test('직선으로 흔드는 전파는 반대로 도는 둘의 합이고, 거꾸로 도는 반쪽만으로는 거의 눕지 않는다', () => {
  const f = M.larmor(B0), us = M.quarter(10);
  const same = lab(0, us, t => [B1 * Math.cos(TAU * f * t), -B1 * Math.sin(TAU * f * t), B0]), back = lab(0, us, t => [B1 * Math.cos(TAU * f * t), B1 * Math.sin(TAU * f * t), B0]), line = lab(0, us, t => [2 * B1 * Math.cos(TAU * f * t), 0, B0]);
  near(same[2], 0, 1e-4); assert.ok(back[2] > .999); near(line[2], 0, .03);
});
test('자리마다 다른 자기장: 10 mT/m 이면 1 cm 에 4.258 kHz, 8.5 kHz 는 약 2 cm', () => {
  near(M.shift(10, 1), 4.258, 1e-9); near(M.where(10, 8.5), 2, .01); near(M.shift(10, -3), -12.774, 1e-9);
});
