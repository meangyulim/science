// X53-03 사각 장벽의 투과율 모형: node --test tests/X53-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X53/03/X53-03-model.js');
const near = (a, b, e = 1e-9, t = '') => assert.ok(Math.abs(a - b) <= e, `${t} ${a} ≠ ${b}`);

test('정확한 투과율 1/(1 + V₀² sinh²(κa)/4E(V₀−E)) 과 어림한 식', () => {
  const E = 2, V = 5, a = .3, k = Math.sqrt(2 * 510998.95 * (V - E)) / 197.327;   // ħc = 197.327 eV·nm
  near(M.kap(E, V), k, 2e-3);
  near(M.T(E, V, a), 1 / (1 + V * V * Math.sinh(k * a) ** 2 / (4 * E * (V - E))), 1e-4);
  near(M.T(2, 5, .3), .0185, 1e-4); near(M.T(2, 5, .3) / M.T(2, 5, .6), 203, 1);      // 예상: 폭이 두 배면 약 200분의 1
  near(M.T(2, 5, .3) / M.T(2, 5, .4), 5.8, .1);                                      // 0.1 nm 마다 약 6분의 1
  near(M.Tap(2, 5, .1) / M.T(2, 5, .1), 1.34, .01);                                  // 얇으면 어림이 크게 빗나간다
  near(M.Tap(2, 5, .5) / M.T(2, 5, .5), 1, 1e-3);
  near(Math.exp(2 * M.kap(1, 5) * .1), 7.8, .05);                                    // 문제: 4 eV 모자라면 약 8분의 1
});

test('파동 함수를 두 면에서 이어 푼 값과 같고, 되돌아온 몫과 합이 1 이다', () => {
  for (const [E, V, a] of [[2, 5, .3], [1, 8, .6], [6, 5, .4], [7.35, 5, .4], [11, 3, .9], [4.999999, 5, .4]]) {
    const w = M.wave(E, V, a); near(w.T, M.T(E, V, a), 1e-5); near(w.R + w.T, 1, 1e-9);
    for (const x of [0, a]) { const h = 1e-6, p = w.at(x - h), q = w.at(x + h), r = w.at(x - 2 * h), s = w.at(x + 2 * h); near(p[0], q[0], 1e-3); near(p[1], q[1], 1e-3); near((p[0] - r[0]) / h, (s[0] - q[0]) / h, 2e-2); }
    const P = w.at(a + .1); near(P[0] ** 2 + P[1] ** 2, w.T, 1e-9);
  }
});

test('벽보다 에너지가 높을 때: 일부는 되돌아오고, 반 파장이 딱 들어가면 모두 지나간다', () => {
  near(M.T(6, 5, .4), .55, .005);
  near(M.halfWave(7.35, 5), .4, .001); assert.ok(M.T(7.35, 5, .4) > .99999);
  near(M.halfWave(9.5, 8), .5, .001); assert.ok(M.T(9.5, 8, .5) > .9999 && M.T(9.5, 8, 1) > .999);
  assert.ok(M.T(9.5, 8, .45) < .95 && M.T(9.5, 8, .55) < .95);                        // 맞추기: 눈금 한 칸만 어긋나도 떨어진다
  near(M.T(5, 5, .4), 1 / (1 + (M.K1 * .4) ** 2 * 5 / 4), 1e-12); near(M.T(5.00001, 5, .4), M.T(5, 5, .4), 1e-4); near(M.T(5, 5, .4), .16, .005);
});

test('알파 붕괴: 얇은 네모 벽으로 잘라 곱한 값이 가모프의 식과 같다', () => {
  for (const q of M.REAL) { near(M.lgSum(q.E, q.z, 4000), M.lgP(q.E, q.z), 2e-3); near(M.lgSum(q.E, q.z, 12), M.lgP(q.E, q.z), .06); }
  near(M.coul(90, M.R0), 28.8, .05); near(M.exit(4.27, 90), 60.7, .05);
  near(M.lgP(4.27, 90), -39.1, .05); near(M.lgP(8.95, 82), -14.2, .05);
  near(M.knock(4.27) / 1e20, 8, .1);
});

test('모형의 반감기는 실제 핵 아홉 가운데 여덟에서 열 배 안으로 맞는다', () => {
  const off = M.REAL.map(q => Math.abs(M.lgHalf(q.E, q.z) - Math.log10(q.t)));
  assert.equal(off.filter(v => v < 1).length, 8); assert.ok(Math.max(...off) < 1.5);
  const [u, p] = ['U', 'Po'].map(i => M.REAL.find(q => q.id === i));
  assert.ok(u.t / p.t > 1e23 && p.E / u.E < 2.1);
  const s = Math.log(2) / (1e21 * 1e-38) / M.YEAR; assert.ok(s > 2.1e9 && s < 2.3e9);   // 문제: 약 20억 년
  const t = 10 ** M.lgHalf(6.1, 82); assert.ok(t > 60 && t < 600);                      // 맞추기: 1분과 10분 사이
});
