// X52-02 교환 관계와 불확정성 모형: node --test tests/X52-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X52/02/X52-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, a, b, n = 40000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
test('곱한 뒤 기울기에서 기울기 뒤 곱하기를 빼면 어느 모양이든 원래 모양이다', () => {
  for (const f of [0, 1, 2]) for (let x = -3; x <= 3; x += .13) {
    const h = 1e-4, d = (M.mul(f, x + h) - M.mul(f, x - h)) / (2 * h), s = (M.psi(f, x + h) - M.psi(f, x - h)) / (2 * h);
    near(M.ab(f, x), d, 1e-6); near(M.ba(f, x), x * s, 1e-6); near(d - x * s, M.psi(f, x), 1e-6); near(M.gap(f, x), M.psi(f, x), 1e-12);
  }
});
test('굽은 정도로 하면 차이가 기울기의 2배다: [x, p²] = 2iħp', () => {
  for (const f of [0, 1, 2]) for (let x = -3; x <= 3; x += .17) { const h = 1e-3, q = (M.mul(f, x + h) - 2 * M.mul(f, x) + M.mul(f, x - h)) / h ** 2; near(M.ab2(f, x), q, 1e-4); near(M.ab2(f, x) - M.ba2(f, x), 2 * M.slope(f, x), 1e-12); }
});
test('문제: 종 모양에서 곱한 뒤 잰 기울기가 0 인 곳은 x = ±1', () => { near(M.ab(0, 1), 0); near(M.ab(0, -1), 0); assert.ok(M.ab(0, .95) > 0 && M.ab(0, 1.05) < 0); });
test('네 모양: 확률의 합 1, 위치의 퍼짐 1, 운동량의 퍼짐은 기울기로 잰 값과 같다', () => {
  for (const f of [0, 1, 2, 3]) {
    near(sum(x => M.ux(f, x) ** 2, -12, 12), 1, 1e-5); near(sum(x => x * x * M.ux(f, x) ** 2, -12, 12), 1, 1e-4);
    near(Math.sqrt(sum(x => M.ud(f, x) ** 2, -12, 12)), M.prod(f), 1e-3);
  }
});
test('운동량의 모양은 푸리에 변환과 같고 확률의 합이 1 이다', () => {
  for (const f of [0, 1, 2, 3]) {
    for (const k of [0, .3, .568, 1.1, 2.3]) near(M.uk(f, k), sum(x => M.ux(f, x) * Math.cos(k * x), -12, 12) / Math.sqrt(2 * Math.PI), 1e-5);
    near(sum(k => M.uk(f, k) ** 2, -60, 60), 1, 1e-4);
    near(Math.sqrt(sum(k => k * k * M.uk(f, k) ** 2, -400, 400, 400000)), M.prod(f), 4e-3);
  }
});
test('두 퍼짐의 곱: 종 0.50, 세모 0.55, 상자 바닥 0.57, 두 봉우리 1.49 (ħ)', () => {
  near(M.prod(0), .5); near(M.prod(1), .5477, 1e-4); near(M.prod(2), .5679, 1e-4); near(M.prod(3), 1.494, 1e-3);
  for (const f of [1, 2, 3]) assert.ok(M.prod(f) > .5); for (let r = .2; r < 6; r += .2) assert.ok(M.twoP(r) > .5); near(M.twoP(0), .5);
  near(M.sp(2, 1 / M.LBOX), Math.PI, 1e-9); near(M.sp(0, .2), 2.5);
});
test('딱 잘린 네모에 가까워질수록 곱이 끝없이 커진다', () => {
  const s = M.slab(.3, .1); near(sum(x => s.x(x) ** 2, -1, 1), 1, 1e-6); near(Math.sqrt(sum(x => x * x * s.x(x) ** 2, -1, 1)), s.sx, 1e-6);
  near(s.k(3), sum(x => s.x(x) * Math.cos(3 * x), -1, 1) / Math.sqrt(2 * Math.PI), 1e-6);
  let p = 0; for (const e of [.1, .01, .001, 1e-4, 1e-6]) { const q = M.slab(.3, e).prod; assert.ok(q > p * 1.5); p = q; } assert.ok(p > 100);
});
test('뽑은 값의 퍼짐과 전자의 속도', () => { const a = M.bells(4000, 7), v = a.reduce((s, x) => s + x * x, 0) / 4000; near(Math.sqrt(v), 1, .03); near(M.speed(5), 578.9, .5); });
