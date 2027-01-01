/* X32-03 두 준위 계: 계산 모형. 브라우저(window.X32_03)와 Node 테스트(tests/X32-03-model.test.cjs)에서 같이 쓴다.
   칸이 0 과 ε 둘뿐인 계 N 개. 서로 밀고 당기지 않는다고 본다. 전자 자석(g = 2)은 ε = 2μ_B B 라서 ε/k = 1.343 K × B(T).
   에너지와 온도는 모두 K 로 잰다(g = ε/k). w 는 위 칸의 비율, 비열은 자석 하나마다 k 를 단위로 */
(function (root) {
  'use strict';
  const {exp, log, tanh, abs} = Math;
  const MUB = 5.7883818e-5, KB = 8.617333e-5, PER = 2 * MUB / KB, MEV = KB * 1000;   // eV/T, eV/K, K/T, meV/K
  const gap = B => PER * B;
  const up = (g, T) => 1 / (exp(g / T) + 1), align = (g, T) => tanh(g / T / 2);       // 위 칸의 비율, 나란한 정도(나란한 쪽 − 반대쪽)
  const curie = (g, T) => g / T / 2;
  const temp = (g, w) => (w <= 0 ? 0 : w >= 1 ? -0 : g / log((1 - w) / w));           // 위 칸의 비율에서 온도. 절반이면 무한대
  const S = w => (w <= 0 || w >= 1 ? 0 : -(w * log(w) + (1 - w) * log(1 - w)));        // 엔트로피(자석 하나, k 를 단위로)
  const heatW = w => (w <= 0 || w >= 1 ? 0 : log((1 - w) / w) ** 2 * w * (1 - w));     // 위 칸의 비율로 적은 비열
  const heat = (g, T) => { const x = g / T; return x > 300 ? 0 : x * x * exp(x) / (exp(x) + 1) ** 2; };
  const PEAK = (() => { let a = .3, b = .6; for (let i = 0; i < 80; i++) { const c = a + (b - a) / 3, d = b - (b - a) / 3; if (heat(1, c) < heat(1, d)) a = c; else b = d; } return (a + b) / 2; })();   // kT/ε
  /* 1 씩 데울 때마다 새로 올라간 비율 */
  const slices = (g, n, d = 1) => Array.from({length: n}, (_, i) => up(g, (i + 1) * d) - (i ? up(g, i * d) : 0));
  /* 크기가 같은 두 덩어리를 붙였을 때: 에너지가 합해져 비율이 같아진다 */
  const meet = (a, b) => (a + b) / 2;
  const api = {MUB, KB, PER, MEV, gap, up, align, curie, temp, S, heatW, heat, PEAK, slices, meet, abs};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X32_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
