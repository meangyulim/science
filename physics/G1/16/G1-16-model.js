/* G1-16 엔트로피와 자발적 과정: 계산 모형. 브라우저(window.G1_16)와 Node 테스트(tests/G1-16-model.test.cjs)에서 같이 쓴다.
   물의 비열 4200 J/(kg·K), 절대 온도 = 섭씨 + 273, R = 8.31. 물이 담긴 통은 열이 새지 않는다고 본다.
   온도가 자꾸 변하면 열을 조금씩 나누어 그때그때의 온도로 나눈 값을 더한다: Σ mcΔT/T → mc ln(T나중/T처음).
   진공으로 퍼진 기체는 천천히 되눌러 처음으로 돌려놓고, 그때 버린 열 ÷ 온도로 늘어났던 엔트로피를 구한다: nRT ln r ÷ T */
(function (root) {
  'use strict';
  const C = 4200, K = 273, R = 8.31, T0 = 300, KB = 1.38e-23, NA = 6.02e23, {log, sqrt} = Math;
  const meet = (a, z, m = 1, n = 1) => (m * a + n * z) / (m + n);                    // 나중 온도(℃)
  const heat = (a, z, m = 1, n = 1) => m * C * (a - meet(a, z, m, n));               // 옮겨 간 열
  const change = (from, to, m = 1) => m * C * log((to + K) / (from + K));            // 엔트로피 변화(J/K)
  const lose = (a, z, m = 1, n = 1) => -change(a, meet(a, z, m, n), m), gain = (a, z, m = 1, n = 1) => change(z, meet(a, z, m, n), n);
  const total = (a, z, m = 1, n = 1) => gain(a, z, m, n) - lose(a, z, m, n);
  /* 1 kg 씩일 때 열을 n 조각으로: 조각마다 뜨거운 쪽이 잃은 값과 찬 쪽이 얻은 값. 온도는 그 조각 동안의 가운데 온도 */
  const slices = (a, z, n = 3) => { const d = (a - z) / 2 / n, q = C * d; return Array.from({length: n}, (_, i) => { const h = a + K - d * (i + .5), c = z + K + d * (i + .5); return {q, h, c, lose: q / h, gain: q / c}; }); };
  const best = (a, z, m = 1) => { const A = a + K, Z = z + K, f = sqrt(A * Z); return m * C * (A + Z - 2 * f); };   // 두 물 사이에 카르노 기관을 두면 얻을 수 있었던 일
  const back = (n, r, T = T0) => n * R * T * log(r);     // 되돌리는 데 드는 일 = 버리는 열
  const spread = (n, r) => n * R * log(r);               // 퍼지면서 늘어난 엔트로피
  const cool = (r, T = T0) => T * Math.pow(r, -2 / 3), shove = (n, r, T = T0) => 1.5 * n * R * (T - cool(r, T));   // 헬륨이 열 없이 피스톤을 밀며 부풀 때의 온도와 한 일
  const count = r => KB * NA * log(r);                   // 분자마다 자리가 r 배: k ln r 을 1몰만큼
  const api = {C, K, R, T0, KB, NA, meet, heat, change, lose, gain, total, slices, best, back, spread, cool, shove, count};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_16 = api;
})(typeof window !== 'undefined' ? window : globalThis);
