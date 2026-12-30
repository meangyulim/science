/* G1-08 구르는 운동: 빗면을 굴러 내려오는 물체, 미끄러지다가 구르기 시작하는 볼링공의 계산 모형.
   브라우저(window.G1_08)와 Node 테스트(tests/G1-08-model.test.cjs)에서 같이 쓴다. 단위 m·kg·s·J, g = 10 m/s²
   k = 회전 관성 ÷ MR²: 공 ⅖, 원판 ½, 고리 1, 돌지 않고 미끄러지는 얼음 0. 빗면의 길이는 4 m 로 정해져 있고 물체는 1 kg 이다 */
(function (root) {
  'use strict';
  const G = 10, LEN = 4, MASS = 1, K = [2 / 5, 1 / 2, 1, 0];
  const energy = h => MASS * G * h;                              // 처음에 가진 에너지 mgh
  const part = k => 1 / (1 + k);                                 // 앞으로 가는 몫: ½mv² ÷ (½mv² + ½Iω²)
  const go = (h, k) => energy(h) * part(k);
  const spin = (h, k) => energy(h) - go(h, k);
  const speed = (h, k) => Math.sqrt(2 * G * h / (1 + k));        // 바닥에서의 속력
  const acc = (h, k) => G * h / LEN / (1 + k);                   // g sinθ ÷ (1 + k), sinθ = h ÷ 4
  const time = (h, k) => Math.sqrt(2 * LEN / acc(h, k));
  const at = (h, k, t) => Math.min(LEN, acc(h, k) * t * t / 2);  // t 초 동안 내려온 길이
  /* 같은 질량의 알갱이 n 개를 고르게 채웠을 때 축에서 떨어진 거리(반지름 1). 제곱의 평균이 k 와 같다 */
  const grains = (kind, n) => Array.from({length: n}, (_, i) => { const u = (i + .5) / n; return kind === 2 ? 1 : kind === 1 ? Math.sqrt(u) : Math.sqrt(1 - (1 - u) ** (2 / 3)); });
  /* 볼링공: v0 던진 속력(처음에는 돌지 않는다), mu 마찰 계수 */
  const slow = mu => mu * G;                                     // 앞으로 가는 속력이 1초마다 줄어드는 만큼
  const gain = mu => mu * G / K[0];                              // 테두리가 도는 빠르기 Rω 가 1초마다 느는 만큼: fR = ⅖MR²α
  const tRoll = (v0, mu) => v0 / (slow(mu) + gain(mu));          // v = Rω 가 되는 때. 2v₀ ÷ 7μg
  const vRoll = v0 => v0 * 5 / 7;
  const dRoll = (v0, mu) => (v0 + vRoll(v0)) / 2 * tRoll(v0, mu);
  function state(v0, mu, t) {
    const T = tRoll(v0, mu), q = Math.min(t, T), e = Math.max(0, t - T), V = vRoll(v0);
    return {roll: t >= T, v: v0 - slow(mu) * q, rim: gain(mu) * q, x: v0 * q - slow(mu) * q * q / 2 + V * e, turn: gain(mu) * q * q / 2 + V * e};   // turn: 테두리가 지나간 길이
  }
  const kinetic = (m, v, rim) => m * v * v / 2 + K[0] * m * rim * rim / 2;
  /* 구르는 바퀴의 테두리에 찍은 점(반지름 1): 바닥에 닿은 자리에서 a 만큼 돈 뒤의 자리와 속도(v = 1) */
  const mark = a => ({x: a - Math.sin(a), y: 1 - Math.cos(a), vx: 1 - Math.cos(a), vy: Math.sin(a)});
  const api = {G, LEN, MASS, K, energy, part, go, spin, speed, acc, time, at, grains, slow, gain, tRoll, vRoll, dRoll, state, kinetic, mark};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_08 = api;
})(typeof window !== 'undefined' ? window : globalThis);
