/* X22-03 전류 밀도와 유동 속도: 구리 도선 속 전자의 쏠림과 드루데 모형. 브라우저(window.X22_03)와 Node 테스트(tests/X22-03-model.test.cjs)에서 같이 쓴다.
   전류 A, 단면적 mm², 전류 밀도 A/mm², 유동 속력 mm/s, 전기장 V/m, 온도 °C, 부딪히는 사이의 평균 시간 τ 는 fs(10⁻¹⁵ 초).
   구리: 움직이는 전자 8.5×10²⁸ /m³, 20 °C 비저항 1.68×10⁻⁸ Ω·m, 1 °C 마다 0.39% 커진다고 본다 */
(function (root) {
  'use strict';
  const {exp, log, PI, max} = Math;
  const Q = 1.6e-19, ME = 9.11e-31, N = 8.5e28, NQ = N * Q * 1e-9 /* C/mm³ = 13.6 */, RHO = 1.68e-8, AL = .0039, VF = 1.57e6 /* m/s */, ATOM = .2556 /* nm, 이웃 원자의 간격 */;
  const dens = (I, S) => I / S;                                    // A/mm²
  const drift = (I, S) => I / S / NQ;                              // mm/s
  const minutes = (v, L = 1) => L * 1000 / v / 60;                 // L m 를 가는 데 걸리는 분
  const sway = (v, f = 60) => v / (2 * PI * f);                    // 교류에서 흔들리는 폭(mm): 최대 유동 속력 v
  const rho = T => RHO * (1 + AL * (T - 20));
  const tau = T => ME / (N * Q * Q * rho(T)) * 1e15;               // fs
  const speed = (E, T) => Q * E * tau(T) * 1e-15 / ME * 1000;      // mm/s, v = qEτ/m
  const flow = (E, T) => NQ * speed(E, T);                         // A/mm²
  const free = T => VF * tau(T) * 1e-15 * 1e9;                     // 한 번 부딪히고 다음까지 나는 거리(nm)
  /* 순수한 규소의 저항(20 °C 를 1 로): 전자 수 ∝ T^1.5 exp(−Eg/2kT), 이동도 ∝ T^−2.4 */
  const KB = 8.617e-5, EG = 1.12, K = T => T + 273.15;
  const many = T => (K(T) / K(20)) ** 1.5 * exp(EG / 2 / KB * (1 / K(20) - 1 / K(T)));
  const silicon = T => 1 / (many(T) * (K(T) / K(20)) ** -2.4);
  /* 늘 같은 차례로 나오는 난수와 비행: 걸리는 시간은 평균 1 인 지수 분포, 방향은 제멋대로 */
  const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const flights = (seed, n) => { const r = dice(seed), L = []; let t = 0; for (let i = 0; i < n; i++) { const d = -log(max(1e-9, 1 - r())), q = r() * 2 * PI; L.push({t, d, q}); t += d; } L.total = t; return L; };
  /* 시각 t 까지 간 자리. u 는 나는 빠르기, a 는 x 쪽으로 미는 가속도. 부딪힐 때마다 얻은 속도를 잃는다 */
  const path = (F, u, a, t) => { const P = [[0, 0]]; let x = 0, y = 0, g = 0; for (const f of F) { if (f.t >= t) break; const d = Math.min(f.d, t - f.t); const m = a ? 6 : 1; for (let i = 1; i <= m; i++) { const s = d * i / m; P.push([x + u * Math.cos(f.q) * s + a * s * s / 2, y + u * Math.sin(f.q) * s]); } [x, y] = P[P.length - 1]; g = a * d; } P.gain = g; return P; };
  const api = {Q, ME, N, NQ, RHO, AL, VF, ATOM, dens, drift, minutes, sway, rho, tau, speed, flow, free, many, silicon, dice, flights, path};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X22_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
