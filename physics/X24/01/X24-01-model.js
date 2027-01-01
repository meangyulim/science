/* X24-01 직선 전류 옆의 고리의 계산 모형. 브라우저(window.X24_01)와 Node 테스트(tests/X24-01-model.test.cjs)에서 같이 쓴다.
   긴 직선 도선과 같은 평면에 놓인 한 변 a 의 정사각형 고리. r 은 도선에서 가까운 변까지의 거리.
   길이 cm, 전류 A, 속력 m/s, 자기장 μT, 선속 μWb, 기전력 μV, 상호 인덕턴스 nH. μ₀/2π = 2×10⁻⁷ T·m/A */
(function (root) {
  'use strict';
  const {log, PI, sin, cos} = Math;
  const field = (I, x) => 20 * I / x;                                   // μT. 100 A 에서 10 cm 떨어진 곳은 200 μT
  const flux = (I, r, a) => .002 * I * a * log((r + a) / r);            // μWb. 띠의 합 ∫ B a dx
  /* 띠 n 개의 선속. 띠마다 도선 쪽 끝(q = 0)이나 가운데(q = .5)의 자기장을 쓴다 */
  const strips = (I, r, a, n, q = 0) => Array.from({length: n}, (_, i) => field(I, r + a * (i + q) / n) * a * a / n * 1e-4);
  const side = (I, x, a, v) => field(I, x) * a / 100 * v;               // 한 변에 생기는 기전력 B a v, μV
  const emf = (I, r, a, v) => .2 * I * a * a * v / (r * (r + a));       // 가까운 변 − 먼 변 = −dΦ/dt, μV
  const mutual = (r, a) => 2 * a * log((r + a) / r);                    // M = Φ/I, nH
  const induced = (r, a, k) => mutual(r, a) * k / 1000;                 // 전류가 1초에 k (A/s) 변할 때, μV
  /* 고리에 전류 i (mA) 가 흐를 때 두 변이 받는 힘의 차, nN. i 가 시계 방향이면 도선 쪽으로 당겨진다 */
  const pull = (I, r, a, i) => (field(I, r) - field(I, r + a)) * a / 100 * i;
  /* 도선이 고리의 안쪽을 지날 때(왼쪽 변에서 s 떨어진 곳)의 알짜 선속, μWb */
  const across = (I, a, s) => .002 * I * a * log((a - s) / s);
  /* 전력선: 높이 h (m) 의 도선 아래 세워 둔 한 변 b (m) 의 고리, 60 Hz. 고리의 아래 변이 땅에 닿는다. mV (실효값) */
  const line = (I, h, b, f = 60) => 2e-7 * b * log(h / (h - b)) * 2 * PI * f * I * 1000;
  const api = {field, flux, strips, side, emf, mutual, induced, pull, across, line, sin, cos};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X24_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
