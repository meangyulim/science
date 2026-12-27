/* M31-01 용수철 진자: 단진동의 계산 모형. 브라우저(window.M31_01)와 Node 테스트(tests/M31-01-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N, g = 10 m/s². 변위 x 는 매달려 멈춰 있는 자리에서 잰 길이(아래가 +). 용수철의 질량과 마찰은 없다고 본다 */
(function (root) {
  'use strict';
  const G = 10;
  const stretch = (m, k) => m * G / k;                                        // 매달았을 때 늘어난 길이 x₀: kx₀ = mg
  const force = (k, x) => -k * x;                                             // 중력과 용수철의 힘을 더한 것: mg − k(x₀ + x) = −kx
  const accel = (k, m, x) => -k * x / m;
  const omega = (k, m) => Math.sqrt(k / m);
  const period = (k, m) => 2 * Math.PI * Math.sqrt(m / k);
  /* A 만큼 당겼다 놓은 뒤 t 초 */
  const pos = (A, k, m, t) => A * Math.cos(omega(k, m) * t);
  const vel = (A, k, m, t) => -A * omega(k, m) * Math.sin(omega(k, m) * t);
  const acc = (A, k, m, t) => accel(k, m, pos(A, k, m, t));
  const massOf = (T, k) => k * (T / (2 * Math.PI)) ** 2;                       // 주기로 알아낸 질량
  const api = {G, stretch, force, accel, omega, period, pos, vel, acc, massOf};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M31_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
