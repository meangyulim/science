// X16-02 토리첼리와 사이펀 모형: node --test tests/X16-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X16/02/X16-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('구멍 80 · 50 · 20 cm: 가운데가 가장 멀고 위아래 짝은 같은 곳에 닿는다', () => {
  near(M.reach(100, 80), 80); near(M.reach(100, 50), 100); near(M.reach(100, 20), 80);
  for (let y = 5; y < 100; y += 5) { near(M.reach(100, y), M.reach(100, 100 - y), 1e-9); assert.ok(M.reach(100, y) <= 100 + 1e-9); }
  assert.equal(M.reach(40, 60), 0);
});

test('닿는 거리는 속력 × 떨어지는 시간이고 원의 현의 길이와 같다', () => {
  for (const [H, y] of [[100, 20], [60, 45], [70, 5]]) { near(M.out(H - y) * M.fall(y) * 100, M.reach(H, y), 1e-9); near(2 * Math.sqrt((H / 2) ** 2 - (y - H / 2) ** 2), M.reach(H, y), 1e-9); near(M.jet(H, y, M.fall(y)).y, 0, 1e-9); }
});

test('문제의 답: 물 50 cm · 구멍 5 cm 는 30 cm, 90 cm 의 짝은 10 cm, 절반의 시간에 깊이는 4분의 1', () => {
  near(M.out(45), 3); near(M.fall(5), .1); near(M.reach(50, 5), 30);
  near(M.reach(100, 90), 60); near(M.reach(100, 10), 60);
  near(M.left(80, .5), 20);
  near(M.empty(80, 900), 360);
});

test('물이 빠지는 식이 적분과 맞고, 같은 시간마다 9 : 7 : 5 : 3 : 1 로 내려간다', () => {
  const ratio = 900, T = M.empty(80, ratio); let d = 80; const n = 40000, dt = T / 2 / n;
  for (let i = 0; i < n; i++) d -= M.out(d) / ratio * 100 * dt;
  near(d, 20, .01);
  const z = [0, .2, .4, .6, .8, 1].map(u => M.left(80, u)), s = z.slice(1).map((v, i) => (z[i] - v) / 3.2); [9, 7, 5, 3, 1].forEach((k, i) => near(s[i], k, 1e-9));
});

test('사이펀: 0.45 m 면 3 m/s 이고 꼭대기의 높이와 관계없다', () => {
  near(M.speed(.45, .2), 3); near(M.speed(.45, .4), 3); near(M.speed(1.8, 5), 6);
  assert.equal(M.speed(0, .3), 0);
});

test('꼭대기의 압력: 1.5 m 내리고 6 m 넘으면 25 kPa, 출구에서는 다시 대기압', () => {
  near(M.top(1.5, 6), 25); near(M.top(2, 5), 30);
  near(M.inside(2, -2), M.P0); near(M.inside(2, 5), M.top(2, 5));
  /* 베르누이: 수면과 관 속의 어디서나 압력 + ½ρv² + ρgy 가 같다 (kPa) */
  for (const y of [-1, 0, 3]) near(M.inside(2, y) + M.speed(2) ** 2 / 2 + 10 * y, M.P0, 1e-9);
});

test('물은 두 높이의 합이 약 10 m 를 넘으면 끊긴다. 수은은 약 76 cm', () => {
  assert.ok(!M.broken(2, 7.7) && M.broken(2, 7.8));
  assert.equal(M.speed(2, 8), 0); assert.equal(M.litre(2, 8), 0);
  near(M.limit(M.HG), .757, .001);
});
