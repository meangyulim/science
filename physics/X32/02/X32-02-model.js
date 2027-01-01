/* X32-02 볼츠만 분포와 분배 함수: 계산 모형. 브라우저(window.X32_02)와 Node 테스트(tests/X32-02-model.test.cjs)에서 같이 쓴다.
   에너지 칸의 간격이 d (meV)로 고르고 위로 끝없이 이어진 사다리. 큰 열원과 온도 T (K)로 열평형을 이룬다.
   칸 n 의 막대 e^(−nd/kT), 모두 더하면 Z = 1/(1 − r), r = e^(−d/kT). 에너지의 기준은 바닥 칸(0) */
(function (root) {
  'use strict';
  const {exp, log, sqrt} = Math;
  const KB = .08617333;                                                  // meV/K
  const kT = T => KB * T, ratio = (d, T) => exp(-d / kT(T));
  const Z = (d, T) => 1 / (1 - ratio(d, T)), p = (n, d, T) => ratio(d, T) ** n / Z(d, T);
  const U = (d, T) => d / (exp(d / kT(T)) - 1);                          // 평균 에너지
  const spread = (d, T) => { const r = ratio(d, T); return d * sqrt(r) / (1 - r); };   // 흩어진 정도(표준 편차)
  const heat = (d, T) => (spread(d, T) / kT(T)) ** 2;                    // 열용량, k 를 단위로
  const F = (d, T) => -kT(T) * log(Z(d, T)), TS = (d, T) => U(d, T) - F(d, T);
  const lnZ = (d, b) => -log(1 - exp(-d * b));                           // b = 1/kT (1/meV)
  /* 칸마다의 에너지 E 와 겹친 수 g 를 적은 일반적인 계. 에너지는 kT 를 단위로 */
  const sum = (E, g) => E.reduce((a, e, i) => a + (g ? g[i] : 1) * exp(-e), 0), part = (i, E, g) => (g ? g[i] : 1) * exp(-E[i]) / sum(E, g);
  /* 크기가 정해진 열원(원자 N 개, 알갱이 q 개)이 k 개를 내주면 방법의 수가 몇 배가 되나 */
  const give = (N, q, k) => { let v = 1; for (let i = 0; i < k; i++) v *= (q - i) / (q - i + N - 1); return v; };
  /* 사람 하나를 한 번 움직인다: 반반으로 위나 아래를 고르고, 위로는 r 의 확률로만 오른다 */
  const step = (n, r, u, v) => (u < .5 ? (v < r ? n + 1 : n) : n > 0 ? n - 1 : 0);
  const crowd = (N, d, T) => Array.from({length: N}, (_, i) => Math.floor(log(1 - (i + .5) / N) / log(ratio(d, T))));   // 고르게 뽑은 N 명의 칸
  const scale = (T = 290, m = 4.8e-26, g = 9.8) => 1.380649e-23 * T / (m * g);                                         // 공기의 비율이 37% 로 주는 높이(m)
  const api = {KB, kT, ratio, Z, p, U, spread, heat, F, TS, lnZ, sum, part, give, step, crowd, scale};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X32_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
