/* G1-06 회전 관성: 아령 막대, 고리와 원판, 축을 옮긴 막대. 브라우저(window.G1_06)와 Node 테스트(tests/G1-06-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N·m. 아령의 막대와 도는 틀은 질량이 없다고 보고, 마찰도 없다 */
(function (root) {
  'use strict';
  const TAU = .25, TAU2 = .314, T = 4, AL = 10;             // 아령 · 막대를 돌리는 돌림힘, 돌리는 시간, 힘을 견줄 때 1초마다 빨라지는 정도(rad/s²)
  const force = (m, r) => m * r * AL;                      // 추 하나를 축 둘레로 빨라지게 하는 힘: a = rα
  const dumb = (m, r) => 2 * m * r * r;
  const ring = (M, R) => M * R * R, disc = (M, R) => M * R * R / 2;
  /* 원판을 겹 N 개로 나눠, 겹마다 질량이 모두 바깥 테두리에 있다고 치고 더한 값 ÷ MR² */
  const layer = (i, N) => (2 * i - 1) / (N * N) * (i / N) ** 2;                 // i = 1 … N
  const layers = N => { let s = 0; for (let i = 1; i <= N; i++) s += layer(i, N); return s; };
  const rod = (M, L) => M * L * L / 12;
  /* 막대를 N 토막 내어 축(가운데에서 d)까지의 거리로 더하기 */
  const slices = (M, L, N, d) => { let s = 0; for (let i = 0; i < N; i++) s += M / N * ((i + .5) / N * L - L / 2 + d) ** 2; return s; };
  const shift = (Ic, M, d) => Ic + M * d * d;              // 평행축 정리
  const turns = (I, tau = TAU, t = T) => tau / I * t * t / 2 / (2 * Math.PI);
  const spin = (I, tau, t) => tau / I * t * t / 2;         // 돈 각(rad)
  /* 모형 방망이: 0.9 kg, 끝에서 질량중심까지 0.55 m. g 는 끝에서 손까지 */
  const BAT = {M: .9, Ic: .05, cm: .55, L: .84}, bat = g => shift(BAT.Ic, BAT.M, BAT.cm - g);
  /* 모형 망치: 자루 0.3 m · 0.15 kg, 머리 0.5 kg 은 자루 끝에서 0.28 m. a 는 자루 끝에서 잡은 곳까지 */
  const HAM = {h: .15, L: .3, H: .5, at: .28}, hammer = a => shift(rod(HAM.h, HAM.L), HAM.h, HAM.L / 2 - a) + HAM.H * (HAM.at - a) ** 2, hamCm = (HAM.h * HAM.L / 2 + HAM.H * HAM.at) / (HAM.h + HAM.H);
  const api = {TAU, TAU2, T, AL, force, dumb, ring, disc, layer, layers, rod, slices, shift, turns, spin, BAT, bat, HAM, hammer, hamCm};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_06 = api;
})(typeof window !== 'undefined' ? window : globalThis);
