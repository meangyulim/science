// X24-01 직선 전류 옆의 고리 모형: node --test tests/X24-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X24/01/X24-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = a => a.reduce((x, y) => x + y, 0);

test('100 A 도선에서 10 cm 떨어진 곳은 200 μT, 20 cm 는 100 μT', () => {
  near(M.field(100, 10), 200); near(M.field(100, 20), 100);
  near(M.field(100, 10), 4e-7 * Math.PI * 100 / (2 * Math.PI * .1) * 1e6, 1e-9);
});

test('띠로 잘라 더한 값이 잘게 자를수록 ln 식에 다가간다', () => {
  const f = M.flux(100, 10, 10); near(f, 2 * Math.LN2);
  for (const q of [0, .5]) {
    const e = [2, 5, 25, 4000].map(n => Math.abs(sum(M.strips(100, 10, 10, n, q)) - f));
    for (let i = 1; i < e.length; i++) assert.ok(e[i] < e[i - 1]);
    assert.ok(e[3] < 2e-4);
  }
  near(sum(M.strips(100, 10, 10, 2)), 1.667, .001); near(sum(M.strips(100, 10, 10, 5)), 1.491, .001);
});

test('두 변의 기전력 차와 선속이 줄어드는 빠르기가 같다', () => {
  near(M.side(100, 10, 10, 1), 20); near(M.side(100, 20, 10, 1), 10); near(M.emf(100, 10, 10, 1), 10);
  for (const [I, r, a, v] of [[100, 10, 10, 1], [70, 5, 15, 2.5], [100, 30, 8, .5]]) {
    const h = 1e-4, rate = -(M.flux(I, r + h, a) - M.flux(I, r - h, a)) / (2 * h) * 100 * v;
    near(M.emf(I, r, a, v), rate, 1e-5); near(M.emf(I, r, a, v), M.side(I, r, a, v) - M.side(I, r + a, a, v), 1e-9);
  }
});

test('문제: 50 A, 5 cm, 한 변 5 cm, 2 m/s 는 10 μV. 3 m/s 로 10 μV 가 되는 곳은 20 cm', () => {
  near(M.side(50, 5, 5, 2), 20); near(M.side(50, 10, 5, 2), 10); near(M.emf(50, 5, 5, 2), 10);
  near(M.emf(100, 20, 10, 3), 10);
  assert.ok(M.emf(100, 19, 10, 3) > 10.4 && M.emf(100, 21, 10, 3) < 9.6);
});

test('문제: 비스듬히 끌면 멀어지는 조각만 센다. 아주 멀면 거리의 제곱에 반비례한다', () => {
  near(M.emf(100, 10, 10, Math.SQRT1_2) / M.emf(100, 10, 10, 1), .707, 1e-3);
  near(M.emf(100, 2000, 10, 1) / M.emf(100, 1000, 10, 1), .25, .002);
});

test('고리가 아주 크면 먼 변은 잊어도 된다', () => near(M.emf(100, 10, 1e6, 1) / M.side(100, 10, 1e6, 1), 1, 1e-4));

test('상호 인덕턴스는 13.9 nH 이고, 100 A 를 0.01초에 끊으면 평균 139 μV', () => {
  near(M.mutual(10, 10), 13.86, .01); near(M.flux(100, 10, 10) / 100 * 1000, M.mutual(10, 10), 1e-9);
  near(M.induced(10, 10, 100 / .01), 138.6, .1);
});

test('M 이 절반이 되는 거리는 20 cm 가 아니라 약 24 cm 이고, 멀면 a/r 에 가까워진다', () => {
  const m = r => M.mutual(r, 10) / M.mutual(10, 10);
  near(m(10 / (Math.SQRT2 - 1)), .5, 1e-9); near(m(24), .5, .016); assert.ok(m(20) > .58);
  near(M.mutual(1000, 10) / (2 * 10 * 10 / 1000), 1, .01);
});

test('고리가 받는 힘은 이긴 일과 생긴 전기 에너지가 같다 (렌츠)', () => {
  /* i = ε/R, 힘 × 속력 = ε i. nN·m/s 와 μV·mA 는 둘 다 nW */
  const R = 1, v = 2, e = M.emf(100, 10, 10, v), i = e / R; near(M.pull(100, 10, 10, i) * v, e * i, 1e-9);
});

test('도선이 한가운데 위를 지나면 알짜 선속이 0 이다', () => { near(M.across(100, 10, 5), 0); assert.ok(M.across(100, 10, 3) > 0); });

test('1000 A 전력선 20 m 아래에 세운 1 m 고리에는 약 3.9 mV 뿐이다', () => near(M.line(1000, 20, 1), 3.87, .01));
