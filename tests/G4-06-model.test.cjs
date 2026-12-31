// G4-06 콤프턴 효과 모형: node --test tests/G4-06-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/06/G4-06-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('운동량과 에너지가 함께 보존된다 (벡터 삼각형이 닫힌다)', () => {
  for (const L of [5, 10, 25, 70.8]) for (let a = 0; a <= 180; a += 15) {
    const h = M.hit(L, a), rad = Math.PI / 180;
    near(h.Q.x + h.e.x, h.p, 1e-9); near(h.Q.y + h.e.y, 0, 1e-9);                       // 가로, 세로
    /* 전자의 에너지: 운동량에서 구한 값 = 광자가 잃은 값 */
    near(Math.sqrt(h.pe ** 2 + M.MC2 ** 2) - M.MC2, h.p - h.q, 1e-8);
    /* 전자가 튀는 각: cot φ = (1 + E/mc²) tan(θ/2) */
    if (a > 0 && a < 180) near(1 / Math.tan(h.phi * rad), (1 + h.p / M.MC2) * Math.tan(a / 2 * rad), 1e-9);
    assert.ok(h.phi >= -1e-9 && h.phi <= 90 + 1e-9, '전자는 앞쪽으로만 튄다');
  }
});

test('두 보존을 함께 지키는 파장은 하나뿐이고 그것이 λ + (h/mc)(1 − cos θ)', () => {
  for (const [L, a] of [[10, 90], [10, 60], [40, 135], [70.8, 90]]) {
    const f = W => M.need(L, a, W).K - (M.energy(L) - M.energy(W));
    let lo = L, hi = L + 8; assert.ok(f(lo) > 0 && f(hi) < 0);
    for (let i = 0; i < 80; i++) { const c = (lo + hi) / 2; if (f(c) > 0) lo = c; else hi = c; }
    near(lo, M.after(L, a), 1e-6);
  }
});

test('늘어난 파장은 처음 파장과 상관없다', () => {
  near(M.shift(90), 2.43, .005); near(M.shift(60), 1.21, .005); near(M.shift(120), 3.64, .005); near(M.shift(180), 4.85, .005); near(M.shift(0), 0);
  for (const L of [5, 10, 40, 70.8, 500000]) near(M.after(L, 90) - L, M.LC, 1e-6);
  near(6.62607015e-34 / (9.1093837e-31 * 299792458) * 1e12, M.LC, 1e-5);
  near(6.62607015e-34 / (299792458 * M.LC * 1e-12) * 1e31, 9.109, .001);                 // 기울기에서 얻는 전자의 질량
});

test('10 pm 광자가 90° 로 튕기면 124.0 keV 가 99.8 과 24.2 로 나뉜다', () => {
  const h = M.hit(10, 90);
  near(h.p, 124, .05); near(h.q, 99.8, .05); near(h.K, 24.2, .05); near(h.W, 12.43, .005); near(h.phi, 38.8, .05);
  near(M.after(10, 180), 14.85, .005);
});

test('1923년 실험: 70.8 pm → 90° 에서 계산 73.2 pm (잰 값 73.0 pm)', () => {
  near(M.after(M.MO, 90), 73.2, .05); near(M.shift(90) / M.MO * 100, 3.4, .05);
  near(M.shift(135), 4.14, .01); near(M.shift(45), .71, .005);
  near(M.shift(90) / 500000 * 100, .0005, .00002);                                       // 500 nm 초록빛
});

test('탄소 원자 전체에 맞으면 거의 그대로다', () => {
  near(M.shift(90, M.CARBON), .00011, .00001); near(M.shift(90, M.PROTON) * 1000, 1.32, .01);
});

test('측정 그래프의 두 봉우리가 제자리에 있고, 0° 에서는 하나다', () => {
  for (const a of [45, 90, 135]) {
    const f = x => M.scan(x, M.MO, a); let tops = 0;
    for (let x = 69; x < 78; x += .01) if (f(x) > f(x - .01) && f(x) >= f(x + .01)) { tops++; assert.ok(Math.min(Math.abs(x - M.MO), Math.abs(x - M.after(M.MO, a))) < .13, `${a}° ${x}`); }
    assert.equal(tops, 2, `${a}°`);
  }
  near(M.scan(M.MO, M.MO, 0), 1); near(M.bragg(70.8), 6.7, .01); near(M.bragg(73.2), 6.93, .01);
});
