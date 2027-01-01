/* X53-04 양자 조화 진동자: 에너지 칸, 쏘기 방법, 고전에서 갈 수 없는 곳의 확률, 분자의 용수철 상수.
   ξ = x / a, a = √(ħ/mω), e = E / ħω 로 잰다. ψ″ = (ξ² − 2e)ψ */
(function (root) {
  'use strict';
  const {sqrt, exp, PI, abs, max} = Math;
  const HBAR = 1.054571817e-34, ME = 9.1093837e-31, QE = 1.602176634e-19, CC = 2.99792458e10, AMU = 1.66053907e-27;
  /* 전자가 용수철 상수 k (N/m) 에 매였을 때: 한 칸(eV), 길이의 자 a(nm) */
  const hw = k => HBAR * sqrt(k / ME) / QE;
  const unit = k => sqrt(HBAR / sqrt(k * ME)) * 1e9;
  const level = n => n + .5;
  /* 넓이의 합이 1 인 n 번째 파동 함수 (ξ 로 잰 것) */
  const phi = (n, x) => {
    let a = 0, b = PI ** -.25 * exp(-x * x / 2);
    for (let i = 0; i < n; i++) { const c = sqrt(2 / (i + 1)) * x * b - sqrt(i / (i + 1)) * a; a = b; b = c; }
    return b;
  };
  const rho = (n, x) => phi(n, x) ** 2;
  const edge = n => sqrt(2 * n + 1);
  const add = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
  /* 고전에서 갈 수 없는 곳에서 찾을 확률 */
  const OUT = new Map();
  const outside = n => { n = max(0, Math.round(n)); if (!OUT.has(n)) OUT.set(n, 1 - add(x => rho(n, x), -edge(n), edge(n), 4000)); return OUT.get(n); };
  /* 고전 진동자의 확률 밀도와 [-x, x] 에 있을 확률 */
  const classic = (n, x) => { const d = 2 * n + 1 - x * x; return d > 0 ? 1 / (PI * sqrt(d)) : 0; };
  /* 쏘기: 왼쪽 -L 에서 0 으로 잦아드는 길로 출발해 오른쪽으로 이어 그린다(누메로프). [[ξ, ψ], …] */
  const shoot = (e, L = 5, h = .02) => {
    const q = x => x * x - 2 * e, N = Math.round(2 * L / h), c = h * h / 12, P = [[-L, 1e-6], [-L + h, 1e-6 * exp(sqrt(q(-L + h / 2)) * h)]];
    for (let i = 1; i < N; i++) {
      const x = -L + i * h, [, a] = P[i - 1], [, b] = P[i];
      P.push([x + h, (2 * b * (1 + 5 * c * q(x)) - a * (1 - c * q(x - h))) / (1 - c * q(x + h))]);
    }
    return P;
  };
  const tail = (e, L = 5) => { const P = shoot(e, L); return P[P.length - 1][1]; };
  /* 꼬리의 부호가 바뀌는 곳을 반으로 좁혀 간 맞는 에너지 */
  const find = (a, b, L = 6) => { let s = tail(a, L); for (let i = 0; i < 50; i++) { const c = (a + b) / 2, t = tail(c, L); if (t * s > 0) { a = c; s = t; } else b = c; } return (a + b) / 2; };
  const near = e => { const n = Math.round(e - .5); return n >= 0 && abs(e - n - .5) < .02 ? n : null; };
  /* 폭이 바닥 상태의 s 배인 종 모양: 운동, 위치, 모두 (ħω 로 잰 것) */
  const cost = s => ({K: .25 / (s * s), U: .25 * s * s, E: .25 / (s * s) + .25 * s * s});
  /* 분자: 이름, 두 원자의 질량(u), 흡수선(cm⁻¹) */
  const MOL = [{n: 'CO', a: 'C', b: 'O', ma: 12, mb: 15.9949, v: 2143}, {n: 'NO', a: 'N', b: 'O', ma: 14.0031, mb: 15.9949, v: 1876}, {n: 'HCl', a: 'H', b: 'Cl', ma: 1.00783, mb: 34.9689, v: 2886}];
  const mu = (a, b) => a * b / (a + b);
  const omega = v => 2 * PI * CC * v;
  const spring = (v, u) => u * AMU * omega(v) ** 2;
  const quantum = v => HBAR * omega(v) / QE;
  const size = (v, u) => sqrt(HBAR / (u * AMU * omega(v))) * 1e12;   // pm
  const shift = (v, u1, u2) => v * sqrt(u1 / u2);
  /* |ψ|² 대로 뽑은 자리 (늘 같은 난수) */
  const finds = (n, N, seed = 7) => {
    const L = edge(n) + 3.2, K = 1600, C = [0]; for (let i = 0; i < K; i++) C.push(C[i] + rho(n, -L + (i + .5) * 2 * L / K));
    let r = seed; const out = [];
    for (let i = 0; i < N; i++) { r = (r * 48271) % 2147483647; const u = r / 2147483647 * C[K]; let a = 0, b = K; while (b - a > 1) { const c = (a + b) >> 1; if (C[c] <= u) a = c; else b = c; } out.push(-L + (a + (u - C[a]) / (C[b] - C[a] || 1)) * 2 * L / K); }
    return out;
  };
  const api = {hw, unit, level, phi, rho, edge, add, outside, classic, shoot, tail, find, near, cost, MOL, mu, omega, spring, quantum, size, shift, finds};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X53_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
