// G4-08 파동 묶음과 불확정성 모형: node --test tests/G4-08-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/08/G4-08-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
/* 제곱의 표준 편차: 폭의 뜻을 그대로 셈한다 */
const spread = (f, L, n = 40000) => { let s0 = 0, s1 = 0, s2 = 0; for (let i = 0; i <= n; i++) { const x = -L + 2 * L * i / n, p = f(x) ** 2; s0 += p; s1 += p * x; s2 += p * x * x; } return Math.sqrt(s2 / s0 - (s1 / s0) ** 2); };

test('폭은 제곱의 표준 편차이고, 종 모양이면 Δx·Δk = 1/2 이다', () => {
  for (const dk of [.5, 1, 2.5, 4]) {
    near(spread(q => M.mixAt(q, dk), dk * 12), dk, 1e-6);
    near(spread(x => M.env(x, dk), 8 / dk), 1 / (2 * dk), 1e-6);
    near(M.width(dk) * dk, .5);
  }
  near(M.width(2.5), .2); near(M.width(4), .125); near(M.width(1), .5);
});

test('세모와 두 뭉치로 섞으면 곱이 1/2 보다 크다', () => {
  for (const f of [1, 2]) for (const dk of [1, 2]) {
    near(spread(q => M.mixAt(q, dk, f), dk * 12), dk, 1e-4);
    near(spread(x => M.env(x, dk, f), f === 1 ? 400 / dk : 12 / dk, 400000), M.width(dk, f), f === 1 ? 2e-3 : 1e-6);
    assert.ok(M.product(f) > .5);
  }
  near(M.product(1), .5477, 1e-4); near(M.product(2), .769, 1e-3);
});

test('테두리는 섞은 물결을 정말로 더한 모양과 같다', () => {
  for (const f of [0, 1, 2]) for (const x of [0, .1, .33, .7, 1.4]) {
    let s = 0, n = 0; const dk = 1.5; for (let q = -20; q <= 20; q += .002) { s += M.mixAt(q, dk, f) * Math.cos(q * x); n += M.mixAt(q, dk, f); }
    near(s / n, M.env(x, dk, f), 1e-3);
  }
});

test('물결 아홉을 더하면 가운데만 남고, 하나는 어디서나 같다', () => {
  near(M.comb(0, 9, 1), 1);
  const top = (n, a, b) => { let v = 0; for (let x = a; x < b; x += .002) v = Math.max(v, Math.abs(M.comb(x, n, 1))); return v; };
  assert.ok(top(9, 1, 5) < .3); near(top(1, 1, 5), 1, 1e-3);
});

test('0.1 nm 에 모은 전자의 Δp 는 5.3×10⁻²⁵ kg·m/s, 속력의 퍼짐은 579 km/s', () => {
  near(M.momentum(5), 5.27, .01); near(M.width(5), .1);
  near(M.dv(.1), 578.8, .2);
  near(M.momentum(5) * 1e-25 / M.ME / 1000, M.dv(.1), 1e-6);
  near(M.momentum(2.5) * 1e-25 * M.width(2.5) * 1e-9 / M.HB, .5, 1e-9);
});

test('짧게 자른 물결에는 다른 파수가 섞인다', () => {
  near(M.cut(M.K0, 3), 1, 1e-9);
  assert.ok(M.cut(M.K0 * 1.15, 3) > .5 && M.cut(M.K0 * 1.15, 40) < .06);
});

test('퍼지는 묶음도 확률의 합은 1이고, 폭은 √(σ² + (Δv·t)²) 이다', () => {
  for (const [a, m] of [[.1, M.ME], [.2, M.ME], [.1, M.MP]]) for (const t of [0, .5, 1, 2]) {
    const c = M.group(M.K0, m) * 1e-3 * t, L = M.later(a, t, m) * 9, n = 40000; let s0 = 0, s1 = 0, s2 = 0;
    for (let i = 0; i <= n; i++) { const x = c - L + 2 * L * i / n, [u, v] = M.psi(x, t, a, M.K0, m), p = (u * u + v * v) * 2 * L / n; s0 += p; s1 += p * x; s2 += p * x * x; }
    near(s0, 1, 1e-6); near(s1, c, 1e-6); near(Math.sqrt(s2 - s1 * s1), M.later(a, t, m), 1e-6);
  }
  near(M.gap(.1, 1), .579, 1e-3); near(M.later(.1, 1), .587, 1e-3);
});

test('식으로 구한 묶음이 파수마다 따로 달린 물결의 합과 같다', () => {
  const a = .2, t = .8, dk = 1 / (2 * a), w = k => M.HB * (k * 1e9) ** 2 / (2 * M.ME) * 1e-15;   // ω(1/fs)
  for (const x of [1.2, 1.8, 2.3]) {
    let u = 0, v = 0; const h = .002; for (let q = -20; q <= 20; q += h) { const k = M.K0 + q, A = (2 * Math.PI * dk * dk) ** -.25 * Math.exp(-((q / (2 * dk)) ** 2)) / Math.sqrt(2 * Math.PI), p = k * x - w(k) * t; u += A * Math.cos(p) * h; v += A * Math.sin(p) * h; }
    const [U, V] = M.psi(x, t, a); near(u, U, 1e-4); near(v, V, 1e-4);
  }
});

test('전자의 묶음은 속 물결의 2배로 가고, 앞쪽 물결이 더 짧다', () => {
  const w = k => M.HB * (k * 1e9) ** 2 / (2 * M.ME), k = 20, h = 1e-4;
  near((w(k + h) - w(k - h)) / (2 * h * 1e9) / 1000, M.group(k), 1e-3);
  near(w(k) / (k * 1e9) / 1000, M.phase(k), 1e-6); near(M.group(k) / M.phase(k), 2);
  near(M.group(20), 2315, 1);
  assert.ok(M.local(.5, 1, .1) > M.K0 && M.local(-.5, 1, .1) < M.K0);
});

test('폭이 2배가 되는 때: 전자 0.2 nm 는 1.2 fs, 양성자는 1836배, 먼지는 약 1000년', () => {
  near(M.twice(.2) * 1e15, 1.197, .002); near(M.later(.2, 1.197), .4, 1e-3);
  near(M.twice(.1) * 1e15, .299, .001);
  near(M.twice(.1, M.MP) / M.twice(.1), 1836, 1);
  const year = 3.156e7; near(M.twice(1000, 1e-12) / year, 1040, 5);
  assert.ok(M.twice(1000, .145) > 1e4 * 4.35e17);   // 야구공 1 μm: 우주의 나이의 1만 배
});

test('5 fs 짜리 600 nm 빛에는 약 100 nm 폭의 색이 섞인다', () => {
  const c = 299.792458, T = 5, l = 600, df = 2 * Math.LN2 / Math.PI / T;   // 밝기 기준 반값 폭: Δt·Δf = 0.44, c 는 nm/fs
  near(2 * Math.LN2 / Math.PI, .441, .001); near(l * l / c * df, 106, 1);
});
