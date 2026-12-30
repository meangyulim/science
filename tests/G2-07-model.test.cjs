// G2-07 비오–사바르 법칙 모형: node --test tests/G2-07-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/07/G2-07-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const MU = 4e-7 * Math.PI;

test('6 cm 앞의 1 cm 조각은 2.5 μT, 8 cm 옆의 조각은 그 0.216배', () => {
  near(M.bit(9, 6, 0), 2.5);
  near(M.dist(6, 8), 10); near(M.sine(6, 8), .6);
  near(M.piece(9, 10), .9);                                      // 거리만 세면 0.36배
  near(M.bit(9, 6, 8) / M.bit(9, 6, 0), .216); near(M.bit(9, 6, 8), .54);
  near(M.bit(9, 6, 0) * 1e-6, MU / 4 / Math.PI * 9 * .01 / .06 ** 2, 1e-15);
});

test('조각을 잘게 나눠 더하면 식과 같고, 길어질수록 μ₀I/2πr 에 다가간다', () => {
  for (const [I, r, x] of [[9, 6, 8], [9, 9, 12], [15, 3, 20], [3, 12, 5]]) {
    let s = 0; const n = 20000, d = 2 * x / n;
    for (let i = 0; i < n; i++) s += M.bit(I, r, -x + (i + .5) * d, d);
    near(s, M.upto(I, r, x), 1e-6);
  }
  near(M.long(9, 6), 30); near(M.long(9, 6) * 1e-6, MU * 9 / (2 * Math.PI * .06), 1e-15);
  near(M.upto(9, 6, 8), 24); near(M.share(6, 8), .8);
  near(M.upto(9, 6, 1e6), 30, 1e-6);
});

test('자기장의 절반은 가운데 약 7 cm 가 만든다', () => {
  near(M.upto(9, 6, M.half(6)), 15); near(2 * M.half(6), 6.93, .01);
});

test('조각의 그림자를 모두 이으면 지름이 되어, 긴 도선은 지름만 한 토막 하나와 같다', () => {
  near(M.piece(9, 6, 1, 12), M.long(9, 6));                      // 길이 2r 인 토막이 r 만큼 떨어진 것
  const a = 4, b = 4.001;                                        // 조각 하나의 그림자: r·Δ(x/d)
  near(M.piece(9, 6, 1, 6 * (M.share(6, b) - M.share(6, a))), M.bit(9, 6, (a + b) / 2, b - a), 1e-8);
});

test('문제: 9 cm 에서 16 μT 는 12 cm 까지, 5 cm 에서 10 A 는 40 μT', () => {
  near(M.long(9, 9), 20); near(M.upto(9, 9, 12), 16);
  near(M.long(10, 5), 40);
});

test('고리 한가운데: 조각 63개가 1 μT 씩, 반지름이 2배면 절반', () => {
  near(M.ringBit(10, 10, 0), 1); near(M.around(10), 62.83, .01); near(M.ring(10, 10, 0), 62.83, .01);
  near(M.ring(10, 5, 0) / M.ring(10, 10, 0), 2);
  for (const R of [3, 6, 12]) near(M.ring(10, R, 0) * 1e-6, MU * 10 / (2 * R / 100), 1e-13);
});

test('축을 따라 멀어지면 μ₀IR²/2(R²+x²)^(3/2)', () => {
  for (const [R, x] of [[6, 8], [10, 10], [4, 20]]) near(M.ring(10, R, x) * 1e-6, MU * 10 * (R / 100) ** 2 / (2 * ((R / 100) ** 2 + (x / 100) ** 2) ** 1.5), 1e-13);
  near(M.ringBit(10, 6, 8), 1); near(M.keep(6, 8), .6); near(M.ring(10, 6, 8), 22.6, .05);
  /* 조각의 화살표를 실제로 더하면 옆 성분이 지워진다 */
  const n = 360, S = [0, 0, 0], R = 6, x = 8;
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, l = [0, -Math.sin(a), Math.cos(a)], q = [x, -R * Math.cos(a), -R * Math.sin(a)], d = Math.hypot(...q); [l[1] * q[2] - l[2] * q[1], l[2] * q[0] - l[0] * q[2], l[0] * q[1] - l[1] * q[0]].forEach((v, k) => { S[k] += M.K * 10 * (2 * Math.PI * R / n) * v / d ** 3; }); }
  near(S[0], M.ring(10, 6, 8), 1e-9); near(S[1], 0); near(S[2], 0);
});

test('헬름홀츠 코일: 반지름만큼 띄우면 가운데가 가장 고르다', () => {
  const bend = R => { const f = x => M.pair(10, R, 10, x), h = .01; return (f(h) - 2 * f(0) + f(-h)) / h / h; };
  near(bend(10), 0, 1e-4); assert.ok(bend(7) > .1); assert.ok(bend(13) < -.1);
  const flat = M.pair(10, 10, 10, 3) / M.pair(10, 10, 10, 0); near(flat, 1, .01);
});

test('문제: 반지름 8 cm 는 약 79 μT, 100번 감아 2 A 를 흘린 10 cm 고리는 약 1.26 mT, 반원은 절반', () => {
  near(M.ring(10, 8, 0), 78.54, .01);
  near(100 * M.ring(2, 10, 0), 1256.6, .1); near(100 * M.long(2, 10), 400);
  near(M.piece(10, 6, 0), 0);                                    // 가운데를 겨누는 곧은 부분
});
