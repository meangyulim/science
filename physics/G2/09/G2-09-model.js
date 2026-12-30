/* G2-09 자체 유도: 전지 · 저항 · 코일 회로를 켤 때와 끊을 때의 계산 모형.
   브라우저(window.G2_09)와 Node 테스트(tests/G2-09-model.test.cjs)에서 같이 쓴다. 단위 V·Ω·H·A·s·J
   전지는 10 V. 저항은 회로 전체의 저항(전구와 코일의 저항을 합친 것)이고 값이 바뀌지 않는다고 본다 */
(function (root) {
  'use strict';
  const V = 10, {exp} = Math;
  /* 켤 때: V = RI + L ΔI/Δt */
  const top = R => V / R;
  const tau = (L, R) => L / R;
  const amp = (L, R, t) => top(R) * (1 - exp(-t / tau(L, R)));
  const back = (L, R, t) => V - R * amp(L, R, t);                // 코일이 버티는 전압
  const slope = (L, R, t) => back(L, R, t) / L;                  // 1초에 바뀌는 전류
  /* 짧은 시간 dt 마다 지금의 기울기로 곧게 가기 */
  const hops = (L, R, dt, n) => { const P = [[0, 0]]; for (let i = 1, I = 0; i <= n; i++) { I += (V - R * I) / L * dt; P.push([i * dt, I]); } return P; };
  /* 끊을 때 */
  const energy = (L, I) => L * I * I / 2;
  const kick = (L, I, dt) => L * I / dt;                         // 전류가 dt 동안 고르게 0 이 될 때
  /* 전류를 n 번에 나눠 키우며 한 일: 막대 하나는 L × 지금 전류 × 늘린 전류 */
  const work = (L, I, n) => { let s = 0; for (let i = 0; i < n; i++) s += L * I * (i + .5) / n * I / n; return s; };
  const wound = k => k * k;                                      // 감은 수가 k 배일 때 자체 유도 계수
  const api = {V, top, tau, amp, back, slope, hops, energy, kick, work, wound};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
