// X31-02 맥스웰 관계식 모형: node --test tests/X31-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X31/02/X31-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('30 cm 로 늘인 고무줄: 5.78 N, 모양의 엔트로피 −2.22 mJ/K, 빨리 늘이면 0.8 ℃ 따뜻해진다', () => {
  near(M.force(30, 300), 5.78, .005); near(M.shape(30), -2.22, .005); near(M.warm(30) - 300, .76, .01);
  near(M.warm(10, 300, 30) - 300, -.76, .01); near(M.shape(10), 0); near(M.force(10, 300), 0);
});

test('고무줄의 맥스웰 관계식: 늘일 때 주는 엔트로피와 데울 때 세지는 힘이 같다', () => {
  for (const L of [12, 20, 30, 38]) for (const T of [290, 330]) { const h = 1e-4, a = -(M.shape(L + h) - M.shape(L - h)) / (2 * h) * 100 /* mJ/K/m */, b = (M.force(L, T + h) - M.force(L, T - h)) / (2 * h) * 1000 /* mN/K */; near(a, b, 1e-4); near(a, M.coef(L), 1e-4); }
  near(M.coef(30), 19.3, .05); near(M.shape(29.5) - M.shape(30.5), .193, .0005);
});

test('늘이며 한 일은 모두 열로 나온다 (온도가 그대로면 내부 에너지도 그대로)', () => {
  let w = 0; const n = 4000, a = 10, b = 30; for (let i = 0; i < n; i++) { const L = a + (b - a) * (i + .5) / n; w += M.force(L, 300) * (b - a) / n * 10; } near(w, M.stretchHeat(10, 30, 300), .01);
});

test('추를 매단 고무줄을 350 K 로 데우면 26 cm 로 줄어든다', () => { const f = M.force(30, 300); near(M.hang(f, 300), 30, 1e-6); near(M.hang(f, 350), 26.2, .1); });

test('사슬의 모양 수: 마디 열 개, 끝이 2 마디 앞 210가지, 8 마디 앞 10가지', () => { assert.equal(M.ways(10, 2), 210); assert.equal(M.ways(10, 8), 10); let s = 0; for (let x = -10; x <= 10; x++) s += M.ways(10, Math.abs(x)); assert.equal(s, 1024); });

test('문제의 답: 0.02 N/K 이면 300 K 에서 1 cm 늘일 때 60 mJ, 힘이 1.2배가 되는 온도는 360 K', () => { near(300 * .02 * .01 * 1000, 60, 1e-9); near(M.force(30, 360) / M.force(30, 300), 1.2, 1e-12); });

test('기체의 맥스웰 관계식: 이상 기체도 이산화 탄소도 두 숫자가 같다', () => {
  for (const g of [0, 1]) for (const V of [.3, .5, 1, 2]) { const h = 1e-5; near((M.S(V + h, g) - M.S(V - h, g)) / (2 * h), (M.press(V, 300 + h, g) - M.press(V, 300 - h, g)) / (2 * h), 1e-3); near(M.slope(V, g), M.gain(V, g)); }
  near(M.slope(.5, 0), 16.6, .05); near(M.slope(.5, 1), 18.2, .05); near(M.slope(.4, 0), 20.8, .05);
});

test('내부 에너지: 이상 기체는 0, 이산화 탄소는 a/V² = 1456 J/L', () => { near(M.inner(.5, 300, 0), 0, 1e-9); near(M.inner(.5, 300, 1), 1456, 1e-6); near(M.inner(2, 300, 1), 91, 1e-6); });

test('두 등온선과 두 부피 사이의 고리: P–V 의 넓이와 T–S 의 넓이가 같다', () => {
  const n = 20000; let w = 0; for (let i = 0; i < n; i++) { const V = .5 + .1 * (i + .5) / n; w += (M.press(V, 330, 0) - M.press(V, 300, 0)) * .1 / n; }
  near(w, M.loop(.5, .6, 300, 330), 1e-4); near(w, 30 * (M.S(.6, 0) - M.S(.5, 0)), 1e-4); near(w, 45.5, .05);
});

test('문제의 답: 1 K 마다 0.5 kPa 오르는 기체를 300 K 에서 2 L 늘리면 300 J', () => near(300 * .5 * 2, 300));
