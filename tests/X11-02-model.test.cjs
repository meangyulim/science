// X11-02 로켓 방정식 모형: node --test tests/X11-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X11/02/X11-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('80 kg 을 한 번에 던지면 8 m/s, 둘로 나누면 4 + 6.7 = 10.7 m/s', () => {
  near(M.gain(.8, 1) * 10, 8);
  const q = M.throws(.8, 2, 10); near(q[0].dv, 4); near(q[1].dv, 40 / 6); near(q[1].v, 10.6667, 1e-4); near(M.gain(.8, 2) * 10, q[1].v);
});

test('던질 때마다 운동량이 보존되고 썰매에서 본 짐의 속력은 언제나 u 다', () => {
  for (const n of [1, 2, 10]) {
    let v = 0;
    for (const q of M.throws(.8, n, 10)) { near(q.m * v, q.after * q.v + q.d * q.load, 1e-9); near(q.v - q.load, 10); v = q.v; }
  }
});

test('나눌수록 커지다가 u ln(m0/m) 에 닿고 넘지 않는다', () => {
  const L = M.gain(.8, Infinity); near(L, Math.log(5));
  let a = 0; for (const n of [1, 2, 5, 10, 40, 1000]) { const g = M.gain(.8, n); assert.ok(g > a && g < L); a = g; }
  near(M.gain(.8, 100000), L, 1e-4);
});

test('추진력이 100 N 으로 그대로일 때 직접 적분한 속력과 같다', () => {
  let m = 100, v = 0; const h = 1e-4;
  for (let t = 0; t < 8 - 1e-9; t += h) { v += M.thrust(10, 10) / (m - 5 * h) * h; m -= 10 * h; }
  near(v, M.speedAt(20, 10), 1e-3); near(M.thrust(10, 10) / 100, 1); near(M.thrust(10, 10) / 20, 5);
});

test('절반이 될 때마다 똑같이 6.9 m/s 씩 는다', () => {
  near(M.speedAt(50, 10), 6.931, 1e-3); near(M.speedAt(25, 10) - M.speedAt(50, 10), M.speedAt(50, 10)); near(M.speedAt(12.5, 10), 3 * M.speedAt(50, 10));
});

test('문제: 90%, 20 m/s 면 46 m/s. 63% 면 u 와 같은 속력', () => {
  near(M.gain(.9, Infinity) * 20, 46, .06); near(M.gain(.63, Infinity) * 10, 10, .06); near(M.gain(1 - 1 / Math.E, Infinity), 1);
  near(M.gain(.7, Infinity) * 10, 12, .05);
});

test('단을 나눠도 연료와 통의 무게는 그대로인데 마지막 속력은 는다', () => {
  const R = [1, 2, 3].map(n => M.rocket(n, .1, .02));
  for (const q of R) { near(q.list.reduce((a, s) => a + s.fuel, 0), 88.2, 1e-9); near(q.list.reduce((a, s) => a + s.tank, 0), 9.8, 1e-9); near(q.list.at(-1).m2, 2, 1e-9); near(q.v, q.list.reduce((a, s) => a + M.U * Math.log(s.m0 / s.m1), 0), 1e-9); for (const s of q.list) near(s.m1 - s.m2, s.tank, 1e-9); }
  near(R[0].v, 7.48, .01); near(R[1].v, 10.37, .01); near(R[2].v, 11.2, .01); near(R[0].list[0].m1, 11.8);
  assert.ok(R[0].v < M.NEED && R[1].v > M.NEED);
  near(M.limit(.1, .02), 12.32, .01); near(M.rocket(3000, .1, .02).v, M.limit(.1, .02), .01);
});

test('문제: 두 단 모두 5배 가벼워지고 3 km/s 면 9.6 km/s 쯤', () => {
  near(2 * 3 * Math.log(5), 9.66, .01); near(3 * Math.log(10), 6.9, .01);
});

test('문제: 두 단 로켓이 9.4 km/s 를 넘는 통의 비율은 13% 까지', () => {
  assert.ok(M.rocket(2, .13, .02).v >= M.NEED); assert.ok(M.rocket(2, .14, .02).v < M.NEED);
  for (let e = 5; e <= 20; e++) assert.ok(M.rocket(1, e / 100, .02).v < M.NEED + .01, `한 단 ${e}%`);
});

test('지구 둘레의 길: 원 궤도 속력이면 원, 느리면 땅에 닿고 빠르면 더 멀리 돈다', () => {
  near(M.circ, 7.79, .01); near(M.orbit(M.circ).ec, 0, 1e-9); assert.equal(M.orbit(M.circ + .01).down, null);
  const a = M.orbit(M.rocket(1, .1, .02).v - M.LOSS); assert.ok(a.down > .2 && a.down < 1.2); near(a.r(a.down), M.RE, 1e-6); near(a.r(0), M.R0, 1e-9);
  const b = M.orbit(M.rocket(2, .1, .02).v - M.LOSS); assert.equal(b.down, null); assert.ok(b.far > M.R0);
  for (const q of [0, 1, 2]) { const h = M.R0 * 8, o = M.orbit(8), r = o.r(q), vt = h / r, vr = (h / o.l) * o.ec * Math.sin(q); near((vt * vt + vr * vr) / 2 - 398600 / r, 32 - 398600 / M.R0, 1e-6); }
});

test('바꿔 보기의 글: 한 단으로 오르려면 통 5% 에 짐 1.5 t 까지, 통 6% 면 1 t 도 못 싣는다', () => {
  assert.ok(M.rocket(1, .05, .015).v >= M.NEED); assert.ok(M.rocket(1, .05, .02).v < M.NEED); assert.ok(M.rocket(1, .06, .01).v < M.NEED);
});
