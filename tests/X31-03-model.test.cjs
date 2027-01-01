const test = require('node:test'), assert = require('node:assert/strict');
const M = require('../physics/X31/03/X31-03-model.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b} (±${e})`);

test('1기압에서 물은 100 ℃, 에탄올은 78 ℃ 에서 끓는다', () => { near(M.boil(1, 0), 100, 1e-9); near(M.boil(1, 1), 78.25, .01); });
test('끓는점과 증기압은 서로 거꾸로다', () => { for (const k of [0, 1]) for (const P of [.3, .7, 1.4, 2.2]) near(M.vap(M.boil(P, k), k), P, 1e-9); });
test('클라페롱 식의 기울기가 증기압 곡선의 기울기와 같다', () => { for (const k of [0, 1]) for (const P of [.33, 1, 2]) { const t = M.boil(P, k), d = (M.vap(t + .01, k) - M.vap(t - .01, k)) / .02 * M.ATM; near(M.rise(P, k), d, 1e-3); } });
test('100 ℃ 의 숫자: 1.70 m³, 6.05 kJ, 3.56 kPa', () => { near(M.vol(1), 1.70, .005); near(M.gap(1), 6.05, .005); near(M.rise(1), 3.56, .005); near(M.vol(1) * M.rise(1), M.gap(1), 1e-9); });
test('산과 압력솥', () => { near(M.air(8849), .331, .001); near(M.boil(M.air(8849)), 71, .1); near(M.boil(M.air(1947)), 93.2, .1); near(M.boil(2), 120.8, .1); });
test('1 ℃ 낮추는 높이는 약 300 m', () => { const d = (1 - M.air(100)) * M.ATM; near(d, 1.26, .01); near(M.boil(M.air(300)), 99, .1); });
test('110 ℃ 는 1.4기압', () => { near(M.boil(1.4), 109.8, .05); assert.ok(M.boil(1.3) < 108.5 && M.boil(1.5) > 111.5); });
test('50 ℃ 물의 증기압은 공기압의 약 8분의 1', () => near(M.vap(50), .13, .01));
test('얼음은 누르면 녹는점이 내려가고 이산화 탄소는 올라간다', () => { near(M.need(0), -133.6, .1); near(M.need(1), 46.1, .2); assert.ok(M.melt(200, 0) < -1.4 && M.melt(200, 1) > M.melt(10, 1)); });
test('이산화 탄소의 기울기는 측정값 4.676 MPa/K 와 맞는다', () => near(M.need(1) * M.ATM / 1000, .51795 * 1955.539 / 216.592, .02));
test('−2 ℃ 얼음을 녹이는 가장 약한 압력은 270기압', () => { assert.ok(M.melt(270) <= -2 && M.melt(260) > -2); });
test('얼음 밑 호수와 스케이트', () => { near(M.ice(3759) * M.ATM / 1000, 33.8, .05); near(M.melt(M.ice(3759)), -2.49, .02); near(M.blade(70, 6), 11.3, .05); near(M.melt(1 + M.blade(70, 6)), -.084, .002); });
test('문제: 300 K, 60 kJ/kg, 0.1 L/kg 이면 1 ℃ 에 약 20기압', () => near(60e3 / (300 * 1e-4) / 101325, 19.7, .1));
