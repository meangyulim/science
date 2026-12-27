/* P13-03 충격량과 안전장치 — 계산 모형. 브라우저(window.P13_03)와 Node 테스트(tests/P13-03-model.test.cjs)에서 같이 쓴다.
   SI 단위(kg, m, s, N). 힘은 멈추는(미는) 동안의 평균 힘으로 센다. */
(function (root) {
  'use strict';
  const change = (m, v, u = 0) => m * Math.abs(v - u);   // 운동량이 변한 크기 = 충격량의 크기
  const avgForce = (I, t) => I / t;                      // 평균 힘
  const timeFor = (I, F) => I / F;                       // 평균 힘이 F 가 되게 하는 시간
  // 평균 힘으로 고르게 멈출 때 t 초의 속력과 그동안 간 거리 (T 초에 멈춘다)
  const speedAt = (v, T, t) => (t <= 0 ? v : t >= T ? 0 : v * (1 - t / T));
  const wentAt = (v, T, t) => (t <= 0 ? v * t : t >= T ? v * T / 2 : v * t - v * t * t / (2 * T));
  // 멈춰 있던 물체를 힘 F 로 t 초 동안 밀었을 때의 속력과 거리
  const speedUp = (F, t, m) => F * t / m;
  const pushed = (F, t, m) => F * t * t / (2 * m);

  const api = {change, avgForce, timeFor, speedAt, wentAt, speedUp, pushed};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P13_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
