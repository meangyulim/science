// X32-04 에너지 등분배와 비열 모형: node --test tests/X32-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X32/04/X32-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const at = T => M.temp(Math.round(M.index(T)));

test('온도 눈금: 열 칸에 10배, 번호와 온도가 서로 되돌아간다', () => {
  assert.deepEqual([0, 3, 10, 14, 20, 30].map(M.temp), [10, 20, 100, 250, 1000, 10000]);
  for (const T of [20, 150, 300, 6000]) { near(at(T), T, 1e-9); near(M.temp(M.index(T * 1.07)), T * 1.07, 1e-6); }
});
test('수소의 비열은 3/2 R → 5/2 R → 7/2 R 로 오르고, 잰 값과 맞는다', () => {
  near(M.cv(50, 0), 1.5 * M.R, .1); near(M.cv(300, 0), 20.5, .2); near(M.cv(1e5, 0), 3.5 * M.R, .02);
  for (const [T, c] of M.H2) if (T <= 1000) near(M.cv(T, 0), c, T > 700 ? .5 : .35);      // 1000 K 아래에서 2.5% 안쪽
  for (let i = 3; i < 30; i++) assert.ok(M.cv(M.temp(i + 1), 0) >= M.cv(M.temp(i), 0) - .02, '줄곧 오른다');
});
test('질소는 상온에서 이미 돌고, 떨기는 잠들어 있다', () => { near(M.cv(300, 1), 2.5 * M.R, .05); assert.ok(M.shake(300, 1) < .01); near(M.rot(100, 1), 1, .001); });
test('떨기 한 칸은 300 K 의 21배, 300 K 에서 떠는 수소는 약 10억 개에 하나', () => { near(M.GAS[0].vib / 300, 21, 1e-9); near(M.excited(300, 0) * 1e9, .76, .01); near(M.excited(2000, 0), .043, .001); });
test('문제: 두 계단의 한가운데(16.6)에 0.5 안쪽인 눈금은 150 K 뿐', () => {
  const ok = []; for (let i = 3; i <= 30; i++) if (Math.abs(M.cv(M.temp(i), 0) - 2 * M.R) < .5) ok.push(M.temp(i)); assert.deepEqual(ok, [150]);
});
test('표면에 붙은 원자: 미끄러지기 둘 + 떨기 둘 = 2R', () => near(4 * M.R / 2, 16.6, .05));

test('아인슈타인 고체: 뜨거우면 3R, 차면 0, T = θ 이면 92%', () => {
  near(M.DP, 24.9, .05); near(M.solid(300, 0), 24.8, .1); near(M.solid(300, 2), 6.1, .05); assert.ok(M.solid(10, 1) < 1e-4); near(M.osc(1), .9207, 1e-4);
  near(100 / M.solid(300, 0), 4, .05); near(100 / M.solid(300, 1), 4.2, .05); near(100 / M.solid(300, 2), 16.4, .1);
});
test('비열은 평균 에너지의 기울기다', () => { for (const u of [.15, .4, 1, 3]) near((M.mean(u + 1e-4) - M.mean(u - 1e-4)) / 2e-4, M.osc(1 / u), 1e-5); });
test('문제: 구리의 비열이 절반인 눈금은 80 K, kT = ħω/ln2 이면 3/2 ħω', () => {
  const ok = []; for (let i = 0; i <= 22; i++) if (Math.abs(M.solid(M.temp(i), 1) - M.DP / 2) < 1) ok.push(M.temp(i)); assert.deepEqual(ok, [80]);
  near(M.mean(1 / Math.LN2), 1.5, 1e-12); near(M.mean(0), .5); near(M.mean(50) / 50, 1, 1e-3);
});
test('구리의 잰 값: 아주 찬 곳에서는 T³, 모형은 너무 빨리 줄어든다', () => {
  const c = Object.fromEntries(M.CU); near(c[20] / c[10], 8.3, .05); assert.ok(M.solid(20, 1) < .05 * c[20]); near(M.solid(80, 1), c[80], .6); near(M.debye(.02) / M.debye(.01), 8, .05); near(M.debye(20 / 343) * M.DP, c[20], .1);
});
test('열로 흔들리는 추: 넓든 좁든 x² 의 평균이 1', () => { for (const w of [4, 9]) { const L = M.jitter(3, w, 60000, .02); near(L.reduce((a, p) => a + p[0] ** 2, 0) / L.length, 1, .08); near(L.reduce((a, p) => a + p[1] ** 2, 0) / L.length, 1, .08); } });
