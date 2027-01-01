// X32-03 두 준위 계 모형: node --test tests/X32-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X32/03/X32-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1 T 에서 간격은 1.34 K (0.116 meV), 1 K 이면 위 칸은 20.7%', () => { near(M.gap(1), 1.343, .001); near(M.gap(1) * M.MEV, .1158, .0002); near(M.up(M.gap(1), 1), .207, .001); near(M.up(M.gap(3), 3), M.up(M.gap(1), 1), 1e-12); });

test('닫힌 식이 Z = 1 + e^(−ε/kT) 에서 나온 값과 같다', () => {
  for (const [g, T] of [[10, 4.2], [1.3, .5], [5, 60]]) {
    const z = b => Math.log(1 + Math.exp(-g * b)), h = 1e-5, b = 1 / T; near(-(z(b + h) - z(b - h)) / 2 / h / g, M.up(g, T), 1e-7);
    near(g * (M.up(g, T + 1e-4) - M.up(g, T - 1e-4)) / 2e-4, M.heat(g, T), 1e-6); near(M.heatW(M.up(g, T)), M.heat(g, T), 1e-9); near(M.temp(g, M.up(g, T)), T, 1e-8); near(1 - 2 * M.up(g, T), M.align(g, T), 1e-12);
  }
});

test('비열은 kT = 0.417ε 에서 0.439 k 로 가장 크고 그때 위 칸은 8.3%. 간격이 달라도 높이는 같다', () => { near(M.PEAK, .417, .001); near(M.heat(10, 10 * M.PEAK), .4392, 1e-4); near(M.heat(3, 3 * M.PEAK), .4392, 1e-4); near(M.up(1, M.PEAK), .0833, 1e-4); assert.ok(M.heat(10, .5) < 1e-5 && M.heat(10, 200) < .001); });

test('10 K 간격을 1 K 씩 데우면 4 K 에서 5 K 사이에 가장 많이 올라간다', () => { const v = M.slices(10, 14); assert.equal(v.indexOf(Math.max(...v)), 4); near(v[4] * 1000, 43.3, .1); near(v[3] * 1000, 41.5, .1); near(v.reduce((a, b) => a + b, 0), M.up(10, 14), 1e-12); });

test('1/T 은 S 를 에너지로 나눈 기울기: 절반에서 0, 넘으면 음수', () => { for (const w of [.1, .3, .7, .9]) near((M.S(w + 1e-6) - M.S(w - 1e-6)) / 2e-6 / 10, 1 / M.temp(10, w), 1e-6); near(M.S(.5), Math.log(2), 1e-12); assert.ok(M.temp(10, .6) < 0 && M.temp(10, .4) > 0); near(M.temp(10, .8), -7.2, .05); near(M.temp(10, .1), 4.55, .01); near(M.temp(10, M.meet(.8, .1)), 49.8, .1); });

test('음의 온도인 쪽에서 열이 나올 때 전체 엔트로피가 는다', () => { for (const [a, b] of [[.8, .1], [.9, .7], [.6, .45]]) { const d = .01; assert.ok(M.S(a - d) + M.S(b + d) > M.S(a) + M.S(b)); } const a = M.up(1, -1), b = M.up(1, -10); assert.ok(a > b); near(a, .731, .001); near(b, .525, .001); });

test('문제: 3.6 T 에서 10% 는 2.2 K, e^(−x) = 1/4 이면 1/5, 1만 개 가운데 약 22개, −5 K 는 73%, 봉우리 4.2 K 는 0.86 meV', () => {
  near(M.up(M.gap(3.6), 2.2), .1, .0005); assert.ok(Math.abs(M.up(M.gap(3.6), 2.1) - .1) > .005 && Math.abs(M.up(M.gap(3.6), 2.3) - .1) > .005); near(M.up(Math.log(4), 1), .2, 1e-12); near(1e4 * M.align(M.gap(1), 300), 22.4, .1);
  near(M.temp(5, .73), -5.03, .01); assert.ok(Math.abs(M.temp(5, .72) + 5) > .2 && Math.abs(M.temp(5, .74) + 5) > .2); near(4.17 / M.PEAK * M.MEV, .862, .002);
});

test('극한: 아주 뜨거우면 반반, 퀴리 근사는 kT 가 간격의 3배를 넘으면 1% 안쪽', () => { near(M.up(1.343, 300), .5, .0012); assert.ok(M.up(1.343, .1) < 2e-6); near(M.curie(1, 3) / M.align(1, 3), 1, .01); assert.ok(M.curie(1, 1) / M.align(1, 1) > 1.05); });
