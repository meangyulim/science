/* G2-15 리액턴스와 임피던스. 브라우저(window.G2_15)와 Node 테스트(tests/G2-15-model.test.cjs)에서 같이 쓴다.
   전원 전압의 최댓값은 언제나 100 V. 코일 0.1 H, 축전기 70 μF 이면 60 Hz 에서 둘 다 약 38 Ω. 진동수 Hz, 방해 Ω, 전류 A, 각 °
   하나씩 이을 때의 저항은 38 Ω. 전류가 전압보다 늦으면 각이 + */
(function (root) {
  'use strict';
  const {PI, sqrt, hypot, atan2, cos, sin, SQRT2} = Math, TAU = 2 * PI, DEG = 180 / PI;
  const V = 100, L = .1, C = 70e-6, R1 = 38;
  const XL = (f, l = L) => TAU * f * l;                                // 유도 리액턴스 2πfL
  const XC = (f, c = C) => 1 / (TAU * f * c);                          // 용량 리액턴스 1/(2πfC)
  /* ── 하나씩: k 0 저항, 1 코일, 2 축전기 ── */
  const oppose = (k, f) => (k === 1 ? XL(f) : k === 2 ? XC(f) : R1);
  const alone = (k, f) => V / oppose(k, f);
  const lag = (k, f) => (k === 1 ? 1 : k === 2 ? -1 : 0) * 1000 / f / 4;   // 전류가 늦는 시간 (ms). 축전기는 앞서니 −
  /* 지나간 때 u (주기의 몫) 의 전압과 전류, 최댓값의 몫 */
  const wave = (k, u) => ({v: sin(TAU * u), i: sin(TAU * u - (k === 1 ? 1 : k === 2 ? -1 : 0) * PI / 2)});
  /* ── 합치기 ── */
  const net = f => XL(f) - XC(f);
  const Z = (f, R) => hypot(R, net(f));
  const I = (f, R) => V / Z(f, R);
  const phase = (f, R) => atan2(net(f), R) * DEG;
  const parts = (f, R) => { const i = I(f, R); return {R: i * R, L: i * XL(f), C: i * XC(f)}; };   // 저마다의 전압의 최댓값
  /* 전류의 각이 a (라디안) 일 때 저마다의 순간 전압. 코일은 ¼바퀴 앞, 축전기는 ¼바퀴 뒤 */
  const now = (f, R, a) => { const p = parts(f, R); return {R: p.R * sin(a), L: p.L * cos(a), C: -p.C * cos(a)}; };
  const f0 = (l = L, c = C) => 1 / (TAU * sqrt(l * c));
  /* ── 발전기: 코일 면이 자기력선과 나란할 때부터 돌린 각 a. 지나는 자기력선은 sin a, 기전력은 그 기울기 cos a ── */
  const flux = a => sin(a), emf = a => cos(a);
  const peak = rms => rms * SQRT2, rms = p => p / SQRT2;
  const api = {V, L, C, R1, XL, XC, oppose, alone, lag, wave, net, Z, I, phase, parts, now, f0, flux, emf, peak, rms};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_15 = api;
})(typeof window !== 'undefined' ? window : globalThis);
