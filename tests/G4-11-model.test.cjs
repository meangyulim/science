// G4-11 양자점과 나노 물리 모형: node --test tests/G4-11-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/11/G4-11-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('상수를 기본 상수로 다시 셈해도 같다', () => {
  const h = 6.62607e-34, m = 9.10938e-31, e = 1.602177e-19;
  near(h * h / 8 / m / e * 1e18, M.BOX, 1e-4);
  near(8.98755e9 * e * 1e9, M.KE2, 1e-4);
  near(h * 2.997925e8 / e * 1e9, M.HC, .01);
});

test('반지름 2.4 nm 인 셀렌화 카드뮴은 1.74 + 0.50 + 0.15 − 0.10 = 2.29 eV, 약 542 nm 의 초록빛을 낸다', () => {
  near(M.elec(0, 2.4), .502, .001); near(M.hole(0, 2.4), .145, .001); near(M.pull(0, 2.4), .101, .001);
  near(M.energy(0, 2.4), 2.29, .005); near(M.wave(0, 2.4), 542, 1);
});

test('작아질수록 언제나 푸른 쪽(짧은 파장)으로 간다', () => {
  for (const i of [0, 1]) for (let R = 1.8; R < 5; R += .1) assert.ok(M.wave(i, R) < M.wave(i, R + .1), `${i} ${R}`);
  near(M.wave(0, 4), 648, 1.5); near(M.wave(0, 1.9), 469, 1.5);
});

test('반지름이 절반이면 가둔 에너지는 4배다: 3 nm 에서 0.32 eV, 1.5 nm 에서 1.29 eV', () => {
  near(M.elec(0, 1.5) / M.elec(0, 3), 4); near(M.elec(0, 3), .32, .005); near(M.elec(0, 1.5), 1.29, .005);
  near(M.elec(0, 4), .18, .002); near(M.elec(0, 2), .72, .005);
});

test('486 nm 청록빛은 반지름 2.0 nm 에서만 맞고, 더할 에너지는 0.81 eV 다', () => {
  const ok = []; for (let k = 18; k <= 50; k++) if (Math.abs(M.wave(0, k / 10) - 486) < 6) ok.push(k / 10);
  assert.deepEqual(ok, [2]); near(M.more(0, 2), .81, .005); near(M.conf(0), 3.73, .005); near(M.coul(0), .24, .005);
});

test('황화 카드뮴은 아무리 키워도 본래 띠 간격 2.42 eV(약 512 nm)보다 붉어지지 않는다', () => {
  near(M.HC / M.MATS[1].g, 512, 1);
  for (let R = 1.8; R <= 5; R += .1) assert.ok(M.energy(1, R) > 2.42 && M.wave(1, R) < 512, `${R}`);
});

test('모형은 작은 알갱이일수록 실제보다 에너지를 크게 셈한다', () => {
  near(M.realD(530), 2.7, .05); near(M.realD(630), 6.2, .1);
  let last = 9; for (const D of [2.5, 3, 4, 5, 6, 7]) { const d = M.energy(0, D / 2) - M.realE(D); assert.ok(d > 0 && d < last, `${D} ${d}`); last = d; }
  near(M.energy(0, 1.5), 3.2, .05); near(M.realE(3), 2.26, .03);
});

test('갇힌 파동의 파장은 지름과 같고, 그 운동량으로 셈한 에너지가 모형과 같다', () => {
  const R = 2, lam = 2 * R * 1e-9, h = 6.62607e-34, m = .13 * 9.10938e-31;
  near((h / lam) ** 2 / 2 / m / 1.602177e-19, M.elec(0, R), 1e-3);
  near(M.psi(0), 1); near(M.psi(1), 0); near(M.psi(-.5), M.psi(.5));
});

test('금 원자 약 287개(지름 약 2.1 nm)에서 계단 사이가 방의 열에너지 0.026 eV 와 같아진다', () => {
  near(M.KT, .0257, 1e-4); near(M.EDGE, 287, 1); near(M.size(287), 2.1, .02);
  near(M.step(100), .074, .001); near(M.step(1000), .0074, .0001); assert.ok(M.hops(100) < 1 && M.hops(1000) > 3);
});

test('껍질이 꽉 찬 알갱이에서 겉의 원자를 맞게 센다', () => {
  for (const [N, s] of [[13, 12], [55, 42], [147, 92], [309, 162], [1415, 492]]) near(M.skin(N) * N, s, 1e-6 * N);
  for (let n = 1; n < 9; n += .5) assert.ok(M.skin(10 ** (n + .5)) < M.skin(10 ** n));
});

test('1 cm 주사위를 10 nm 로 자르면 겉넓이가 100만 배, 6 cm² 가 600 m² 가 된다', () => {
  const n = 1e7 / 10; near(n ** 3 * 6 * (1e-8) ** 2, 600, 1e-6); near(n, 1e6);
});

test('머리카락 굵기에 트랜지스터가 약 1,700개 늘어선다', () => near(M.HAIR / M.PITCH, 1667, 1));
