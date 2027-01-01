/* X56-02 방사성 붕괴: 계산 모형. 브라우저(window.X56_02)와 Node 테스트(tests/X56-02-model.test.cjs)에서 같이 쓴다.
   ① 반감기 T 인 원자핵: 남은 비율 (1/2)^(t/T) = e^(−λt), λ = ln 2 / T. 낱낱의 수명은 씨앗을 정한 난수로 뽑는다.
   ② 어미 → 딸 → 손녀(안정): dN₁ = −λ₁N₁dt, dN₂ = (λ₁N₁ − λ₂N₂)dt. 시간의 단위는 반감기와 같기만 하면 된다 */
(function (root) {
  'use strict';
  const {exp, log, log2, sqrt, abs, expm1, log1p, floor} = Math, LN2 = Math.LN2;
  const C14 = 5700, MO = 66, TC = 6;                                     // 탄소-14(년), 몰리브데넘-99 와 테크네튬-99m(시간, 65.9 와 6.01 을 반올림)
  const lam = T => LN2 / T, left = (t, T) => 2 ** (-t / T);
  const chance = (T, dt = 1) => -expm1(-lam(T) * dt);                    // 지금 있는 원자핵이 dt 안에 붕괴할 확률. 나이는 들어가지 않는다
  const tau = T => T / LN2, age = (q, T) => T * log2(1 / q);             // 평균 수명, 남은 비율 q 에서 나이
  const wob = (N, t, T) => { const p = left(t, T); return sqrt(N * p * (1 - p)); };   // 남은 수가 흔들리는 폭(표준 편차)
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const lives = (N, T, seed) => { const r = rng(seed); return Array.from({length: N}, () => T * log2(1 / (1 - r()))); };   // 수명 N 개
  const alive = (L, t) => L.reduce((a, x) => a + (x > t ? 1 : 0), 0);
  /* 이어지는 붕괴. 두 반감기가 같아도 되는 꼴로 적었다 */
  const phi = x => (abs(x) < 1e-9 ? 1 : -expm1(-x) / x);
  const chain = (t, T1, T2 = TC, N0 = 1000) => { const a = lam(T1), b = lam(T2), N1 = N0 * exp(-a * t), N2 = N1 * a * t * phi((b - a) * t); return {N1, N2, N3: N0 - N1 - N2, A1: a * N1, A2: b * N2}; };
  const tmax = (T1, T2 = TC) => { const a = lam(T1), d = lam(T2) / a - 1; return (abs(d) < 1e-9 ? 1 : log1p(d) / d) / a; };   // 딸이 가장 많은 때 ln(λ₂/λ₁)/(λ₂ − λ₁)
  const even = (T1, T2 = TC) => (T1 > T2 ? T1 / (T1 - T2) : Infinity);   // 오래 지난 뒤 딸의 활동도 ÷ 어미의 활동도
  const milk = (t, P, T1 = MO, T2 = TC, N0 = 1000) => { const k = floor(t / P + 1e-9); return chain(t - k * P, T1, T2, N0 * left(k * P, T1)); };   // P 마다 딸을 모두 짜낼 때
  const api = {LN2, C14, MO, TC, lam, left, chance, tau, age, wob, rng, lives, alive, chain, tmax, even, milk};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X56_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
