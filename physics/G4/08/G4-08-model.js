/* G4-08 파동 묶음과 불확정성: 여러 파수를 섞어 만든 묶음의 폭과 퍼짐. 브라우저(window.G4_08)와 Node 테스트(tests/G4-08-model.test.cjs)에서 같이 쓴다.
   길이는 nm, 파수 k = 2π/λ 는 1/nm, 시간은 fs, 속력은 km/s(1 km/s = 0.001 nm/fs), 운동량의 퍼짐은 10⁻²⁵ kg·m/s.
   폭은 모두 확률(물결의 제곱)의 표준 편차다. 종 모양(가우스)으로 섞으면 Δx·Δk = 1/2 로 가장 작다 */
(function (root) {
  'use strict';
  const HB = 1.054572e-34, ME = 9.10938e-31, MP = 1.672622e-27, {sqrt, exp, cos, sin, PI, abs, hypot, atan2} = Math;
  const K0 = 20;                                                              // 가운데 파수(1/nm). 파장 0.314 nm
  /* ── 섞는 모양 셋: 0 종, 1 세모, 2 두 뭉치 ── */
  const R2 = 2, E2 = exp(-R2 * R2 / 2);                                       // 두 뭉치 사이의 거리(뭉치 하나의 폭의 몇 배)
  const twinS = dk => dk / sqrt((1 + R2 * R2 + E2) / (1 + E2));               // 전체 폭이 dk 가 되는 뭉치 하나의 폭
  const PROD = [.5, sqrt(.3), .5 * sqrt((1 + R2 * R2 + E2) * (1 + (1 - R2 * R2) * E2)) / (1 + E2)];
  /* 파수가 가운데에서 q 만큼 떨어진 물결을 얼마나 넣는지(가장 큰 것이 1쯤) */
  function mixAt(q, dk, f = 0) {
    if (f === 1) { const a = dk * sqrt(10); return Math.max(0, 1 - abs(q) / a); }
    if (f === 2) { const s = twinS(dk), d = R2 * s; return exp(-(((q - d) / (2 * s)) ** 2)) + exp(-(((q + d) / (2 * s)) ** 2)); }
    return exp(-((q / (2 * dk)) ** 2));
  }
  /* 다 더한 물결의 테두리(가운데가 1). 부호가 있다 */
  function env(x, dk, f = 0) {
    if (f === 1) { const u = dk * sqrt(10) * x / 2; return abs(u) < 1e-6 ? 1 : (sin(u) / u) ** 2; }
    if (f === 2) { const s = twinS(dk); return exp(-((s * x) ** 2)) * cos(R2 * s * x); }
    return exp(-((dk * x) ** 2));
  }
  const product = (f = 0) => PROD[f];                                         // Δx·Δk
  const width = (dk, f = 0) => PROD[f] / dk;                                  // → 묶음의 폭 Δx (nm)
  const momentum = dk => HB * dk * 1e9 / 1e-25;                               // Δp = ħΔk
  /* 파수가 δ 씩 다른 물결 n 개를 똑같이 더해 n 으로 나눈 값 */
  const comb = (x, n, d, k0 = K0) => { let y = 0; for (let j = 0; j < n; j++) y += cos((k0 + (j - (n - 1) / 2) * d) * x); return y / n; };
  /* 물결 하나를 m 번만 출렁이게 잘랐을 때 파수 k 의 몫(가운데가 1쯤) */
  const cut = (k, m, k0 = K0) => { const T = m * PI / k0, a = (k - k0) * T, b = (k + k0) * T, S = u => (abs(u) < 1e-9 ? 1 : sin(u) / u); return abs(S(a) + S(b)); };

  /* ── 퍼지기: 아무 힘도 받지 않는 입자 ── */
  const dv = (a, m = ME) => HB / (2 * m * a * 1e-9) / 1000;                   // 처음 폭 → 속력의 퍼짐(km/s)
  const gap = (a, t, m = ME) => dv(a, m) * t * 1e-3;                          // t fs 동안 벌어진 거리(nm)
  const later = (a, t, m = ME) => hypot(a, gap(a, t, m));                     // t fs 뒤의 폭
  const slow = (a, m = ME) => 2 * m * (a * 1e-9) ** 2 / HB;                    // 벌어진 거리가 처음 폭과 같아지는 때(초)
  const twice = (a, m = ME) => sqrt(3) * slow(a, m);                          // 폭이 2배가 되는 때(초)
  const group = (k, m = ME) => HB * k * 1e9 / m / 1000;                       // 묶음의 속력 dω/dk
  const phase = (k, m = ME) => group(k, m) / 2;                               // 속 물결의 속력 ω/k
  /* 가운데가 파수 k0, 처음 폭이 a 인 묶음의 t fs 뒤. 처음 자리에서 잰 x 에서의 [실수부, 허수부]. 제곱의 합을 모두 더하면 1 */
  function psi(x, t, a, k0 = K0, m = ME) {
    const b = t * 1e-15 / slow(a, m), v = group(k0, m) * 1e-3, z = x - v * t, q = 1 + b * b, w = hypot(1, b);
    const A = (2 * PI * a * a) ** -.25 / sqrt(w), e = exp(-z * z / (4 * a * a * q)), ph = k0 * x - v * k0 * t / 2 + b * z * z / (4 * a * a * q) - atan2(b, 1) / 2;
    return [A * e * cos(ph), A * e * sin(ph)];
  }
  /* 그때 묶음의 가운데에서 z 떨어진 곳의 파수: 앞은 크고(짧은 물결) 뒤는 작다 */
  const local = (z, t, a, k0 = K0, m = ME) => { const b = t * 1e-15 / slow(a, m); return k0 + b * z / (2 * a * a * (1 + b * b)); };
  const api = {HB, ME, MP, K0, R2, twinS, mixAt, env, product, width, momentum, comb, cut, dv, gap, later, slow, twice, group, phase, psi, local};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_08 = api;
})(typeof window !== 'undefined' ? window : globalThis);
