// X41-02 분산과 군속도 모형: node --test tests/X41-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X41/02/X41-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), {PI, sqrt, cos, sin, exp} = Math;

test('8 m 와 10 m 물결: 무리의 길이 40 m, 무리는 물마루의 절반쯤', () => {
  const p = M.two(8, 10, 1e3); near(p.L, 40); near(p.c, 3.72, .01); near(p.u, 1.868, .01); near(p.u / p.c, .502, .002);
});

test('두 물결의 합은 겉모양과 물마루의 곱이고, 겉모양은 무리의 빠르기로 간다', () => {
  const p = M.two(8, 12, 3);
  for (let x = -20; x < 30; x += 1.7) for (const t of [0, 2.3, 7]) near(Math.abs(M.eta(p, x, t)), M.env(p, x, t) * Math.abs(cos((p.k1 + p.k2) / 2 * (x - p.c * t))), 1e-9);
});

test('깊은 물에서는 무리가 꼭 절반, 아주 얕은 물에서는 함께 간다', () => {
  const k = M.K(8); near(M.group(k) / (M.omega(k) / k), .5, 1e-9); near(M.group(k, .02) / (M.omega(k, .02) / k), 1, 1e-3); near(M.omega(k, .02) / k, sqrt(M.G * .02), 1e-3);
  const e = 1e-5; for (const h of [.5, 2, 10]) near(M.group(k, h), (M.omega(k + e, h) - M.omega(k - e, h)) / 2 / e, 1e-6);
});

test('문제: 물마루 2.6 m/s 이지만 무리는 1 m/s', () => { const p = M.pair(4, 12, 6, 14); near(p.u, 1); near(p.c, 2.6); });
test('문제: 무리의 길이가 24 m 인 물결은 12 m 하나뿐', () => { for (let b = 9; b <= 16; b++) assert.equal(Math.abs(M.two(8, b, 10).L - 24) < .01, b === 12); });
test('문제: 깊은 물에서 물마루 4 m/s 인 물결의 무리는 1 km 를 500초에 간다', () => { const k = M.G / 16; near(M.omega(k) / k, 4); near(1000 / M.group(k), 500, 1e-6); });

test('돌이 만든 물결: 처음에는 움푹 파인 자리, 나중에는 앞쪽의 물결이 더 길다', () => {
  const a = M.splash(0, 30, 600); near(a[0], -1, .01); near(a[200], 0, .01);
  const b = M.splash(9, 30, 600), z = []; for (let i = 1; i <= 600; i++) if (b[i - 1] * b[i] < 0) z.push(i * .05);
  const gap = z.slice(1).map((v, i) => [v, v - z[i]]), back = gap.find(([x]) => x > 4)[1], front = gap.filter(([x]) => x < 22).pop()[1]; assert.ok(front > back * 2, `${back} ${front}`);
});

test('펄스의 폭은 여러 파를 직접 더한 것과 같다', () => {
  for (const [T, B, z] of [[20, 20, 20], [10, 20, 20], [30, 20, 60]]) {
    let n = 0, v = 0; const S = M.width(T, B, z);
    for (let x = -4 * S; x <= 4 * S; x += S / 20) { let a = 0, b = 0; for (let q = -5 / T; q <= 5 / T; q += .02 / T) { const w = exp(-q * q * T * T / 2), f = B * z * q * q / 2 - q * x; a += w * cos(f); b += w * sin(f); } const I = a * a + b * b; n += I; v += I * x * x; }
    near(sqrt(2 * v / n), S, S * .01);
  }
});

test('펄스의 밝기를 모두 더한 값은 그대로다', () => { const A = z => { let s = 0; for (let x = -900; x < 900; x++) s += M.bright(x, 20, 20, z); return s; }; near(A(0), A(20), 1e-6); near(A(0), A(80), 1e-6); });
test('문제: 20 km 뒤에 가장 좁은 것은 20 ps', () => { let b = 0, w = 1e9; for (let T = 6; T <= 40; T += 2) if (M.width(T, 20) < w) { w = M.width(T, 20); b = T; } assert.equal(b, 20); near(w, 28.28, .01); });
test('문제: 30 ps 가 40 ps 벌어지면 50 ps', () => { near(M.slip(30, 20, 60), 40); near(M.width(30, 20, 60), 50); });
