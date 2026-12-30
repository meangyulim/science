/* G2-07 비오–사바르 법칙: 도선을 1 cm 조각으로 나누어 저마다 만드는 자기장을 더하는 계산 모형.
   브라우저(window.G2_07)와 Node 테스트(tests/G2-07-model.test.cjs)에서 같이 쓴다. 길이는 cm, 전류는 A, 자기장은 μT
   조각 하나: ΔB = (μ₀/4π) I Δl sin θ / d², μ₀/4π = 10⁻⁷ T·m/A. 가는 도선으로 보고, 지구 자기장은 빼고 센다 */
(function (root) {
  'use strict';
  const K = 10;                                                  // 10⁻⁷ 을 cm 와 μT 로 옮긴 값: 10⁻⁷ × 0.01 m ÷ (0.01 m)² = 10 μT
  const {hypot, sqrt, PI} = Math;
  const piece = (I, d, sin = 1, l = 1) => K * I * l * sin / (d * d);
  /* 곧은 도선: r 만큼 떨어진 센서, 바로 앞에서 x 만큼 옆에 있는 조각 */
  const dist = (r, x) => hypot(r, x);
  const sine = (r, x) => r / dist(r, x);
  const bit = (I, r, x, l = 1) => piece(I, dist(r, x), sine(r, x), l);
  const long = (I, r) => 2 * K * I / r;                          // 끝없이 긴 도선: μ₀I/2πr
  const upto = (I, r, x) => long(I, r) * x / dist(r, x);         // 양쪽으로 x 까지 더한 합
  const share = (r, x) => x / dist(r, x);                        // 끝없이 긴 도선의 몇 배
  const half = r => r / sqrt(3);                                 // 절반이 모이는 자리
  /* 고리: 반지름 R, 축을 따라 x 떨어진 곳 */
  const around = R => 2 * PI * R;                                // 1 cm 조각의 수
  const ringBit = (I, R, x) => piece(I, hypot(R, x));
  const keep = (R, x) => R / hypot(R, x);                        // 축 방향으로 남는 몫
  const ring = (I, R, x) => ringBit(I, R, x) * keep(R, x) * around(R);
  const pair = (I, R, gap, x) => ring(I, R, x - gap / 2) + ring(I, R, x + gap / 2);   // 나란한 고리 둘, x 는 가운데에서 잰다
  const api = {K, piece, dist, sine, bit, long, upto, share, half, around, ringBit, keep, ring, pair};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_07 = api;
})(typeof window !== 'undefined' ? window : globalThis);
