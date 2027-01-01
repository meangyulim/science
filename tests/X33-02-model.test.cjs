// X33-02 페르미 에너지 모형: node --test tests/X33-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X33/02/X33-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('구리(8.5×10²⁸/m³)는 7.0 eV, 1570 km/s(빛의 0.5%), 약 8만 K 이다', () => {
  near(M.EF(8.5), 7.05, .01); near(M.vF(8.5), 1575, 2); near(M.vF(8.5) * 1000 / 299792458, .0053, 1e-4); near(M.TF(8.5), 81800, 100); near(M.kF(8.5), 13.6, .01);
  near(M.EF(18), 11.6, .05); near(M.EF(2.5), 3.12, .01);
});

test('운동량의 격자점을 실제로 세어도 공의 부피와 맞고, 전자가 8배면 반지름 2배 · 에너지 4배다', () => {
  const G = M.grid(5.25); assert.equal(G.filter(p => p[3] <= 5).length, 57); assert.equal(G.filter(p => p[3] <= 22).length, 461);
  const big = M.grid(20).length; near(big / (4 / 3 * Math.PI * 8000), 1, .01);
  near(M.kF(16) / M.kF(2), 2, 1e-12); near(M.EF(16) / M.EF(2), 4, 1e-12);
});

test('문제: 밀도 2 에서 에너지를 4배로 하는 눈금은 16 하나뿐이다', () => { const ok = []; for (let n = 1; n <= 20; n += .5) if (Math.abs(M.EF(n) / M.EF(2) - 4) < .05) ok.push(n); assert.deepEqual(ok, [16]); });

const sum = (f, a, b, n = 200000) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + d * (i + .5)); return s * d; };
test('문제: 0 K 의 평균 에너지를 직접 더하면 3/5 E_F, 평면이면 밀도에 비례', () => {
  const E = M.EF(8.5); near(sum(e => e * Math.sqrt(e), 0, E) / sum(Math.sqrt, 0, E) / E, .6, 1e-6); near(M.mean(8.5), 4.23, .01);
  near(M.flat(2e18) / M.flat(1e18), 2, 1e-12); near(M.flat(1e18), .239, .001);
});

test('비열의 근사식은 분포를 직접 더해 얻은 값과 1% 안에서 같다', () => {
  const n = 8.5, E = M.EF(n), U = T => sum(e => e * Math.sqrt(e) * M.fill(e, n, T), 0, 2 * E) / (2 / 3 * E ** 1.5), c = (U(3100) - U(2900)) / 200 / (1.5 * M.kT(1));
  near(c / M.share(n, 3000), 1, .01); near(M.share(n, 300), .0121, 1e-4); near(M.share(n, 1000), .040, 5e-4);
  near(sum(e => Math.sqrt(e) * M.fill(e, n, 3000), 0, 2 * E) / (2 / 3 * E ** 1.5), 1, 1e-4);      // 전자의 수는 그대로
});

test('문제: 100만 배 드문 전자의 페르미 온도는 약 8 K', () => near(M.TF(8.5e-6), 8.18, .02));

test('축퇴압: 느린 전자는 n^(5/3), 빠른 전자는 n^(4/3)', () => {
  near(M.press(.02) / M.press(.01), 32, .02); near(M.press(4000) / M.press(2000), 16, 1e-3);
  /* 압력은 에너지의 부피에 대한 기울기: ∫ p³v/(3π²ħ³) dp 를 직접 더한 값과 견준다 */
  const H = M.HB, c = 299792458, p0 = M.ME * c, x = 1.3, direct = sum(q => (q * p0) ** 3 * M.speed(q) * c * p0, 0, x, 20000) / (3 * Math.PI ** 2 * H ** 3);
  near(M.press(x) / direct, 1, 1e-6);
});

test('별을 안쪽부터 적분한 크기가 실제로 잰 백색 왜성과 3% 안에서 맞는다', () => { for (const q of M.REAL) near(M.radius(q.M) / q.R, 1, .05); near(M.radius(.573), 1.43, .01); near(M.radius(1.018), .876, .005); });

test('무거울수록 작고 한계는 약 1.46배, 한계에 다가가면 전자는 빛만큼 빨라진다', () => {
  near(M.MCH, 1.456, .002); for (let m = .22; m < 1.45; m += .02) assert.ok(M.radius(m) < M.radius(m - .02) && M.beta(m) > M.beta(m - .02), m);
  assert.equal(M.radius(1.46), 0); assert.ok(M.beta(1.44) > .99 && M.beta(.6) < .8);
});

test('표로 이은 값은 따로 적분한 별과 같다: 질량은 눈금을 절반으로 나눠도 그대로', () => { const a = M.star(1.5); near(M.radius(a.M) / a.R, 1, 2e-3); near(M.dwarf(a.M).x / a.x, 1, 5e-3); });

test('비기는 크기에서 두 압력이 같고, 작으면 버티는 쪽, 크면 누르는 쪽이 이긴다', () => { near(M.hold(.6, 1), M.weigh(1), 1e-12); assert.ok(M.hold(.6, .9) > M.weigh(.9) && M.hold(.6, 1.2) < M.weigh(1.2)); });

test('문제: 지구만 한 백색 왜성은 0.9배 남짓, 질량 8배면 반지름 절반, 중성자면 약 14 km', () => {
  const ok = []; for (let m = 20; m <= 150; m += 2) if (Math.abs(M.radius(m / 100) - 1) < .02) ok.push(m); assert.deepEqual(ok, [90, 92]);
  near(M.slow(.08) / M.slow(.01), .5, 1e-12); near(M.slow(1.4) * M.EARTH / 1000, 7900, 10); near(M.neutron(1.4), 13.6, .1); near(.91 * M.SUN / (4 / 3 * Math.PI * M.EARTH ** 3) / 1e9, 1.67, .01);
});
