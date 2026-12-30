/* G1-09 각운동량 보존: 팔을 오므리는 피겨 선수, 회전 의자에서 뒤집는 자전거 바퀴의 계산 모형.
   브라우저(window.G1_09)와 Node 테스트(tests/G1-09-model.test.cjs)에서 같이 쓴다. 단위 m·kg·s·J·rad
   선수: 몸통과 다리 0.8 kg·m² 에, 손끝까지의 거리 r 에 비례해 멀어지는 팔 5r² 을 더한다. 얼음의 마찰은 없다
   의자: 바퀴의 회전 관성 0.2, 사람과 의자 4 kg·m². 축의 마찰은 없다. 위로 향하는 것을 + 로 한다 */
(function (root) {
  'use strict';
  const OPEN = .8, SHUT = .2, CORE = .8, ARM = 5, RAD = Math.PI / 180;
  const inertia = r => CORE + ARM * r * r;
  const angmom = w0 => inertia(OPEN) * w0;                       // 팔을 벌리고 w0 로 돌 때. 그 뒤로는 그대로
  const omega = (r, w0) => angmom(w0) / inertia(r);
  const energy = (r, w0) => inertia(r) * omega(r, w0) ** 2 / 2;
  const work = (r, w0) => energy(r, w0) - energy(OPEN, w0);      // 팔을 당긴 일
  /* 실에 맨 공: 거리 1 에서 각속도 1 로 돌다가 T1 부터 T2 까지 고르게 당겨 거리가 절반이 된다. r²θ' = 1 */
  const T1 = 4, T2 = 7, PULL = .5 / (T2 - T1);
  const rope = t => (t < T1 ? 1 : t < T2 ? 1 - PULL * (t - T1) : .5);
  const swept = t => (t < T1 ? t : t < T2 ? T1 + (1 / rope(t) - 1) / PULL : T1 + 1 / PULL + 4 * (t - T2));   // 돈 각
  /* 바퀴 뒤집기: th 바퀴의 축을 기울인 각(°), ww 바퀴가 도는 빠르기 */
  const WHEEL = .2, CHAIR = 4;
  const wheelL = ww => WHEEL * ww;
  const upL = (th, ww) => wheelL(ww) * Math.cos(th * RAD);
  const manL = (th, ww) => wheelL(ww) - upL(th, ww);             // 모두 더하면 언제나 처음 값
  const chair = (th, ww) => manL(th, ww) / CHAIR;
  const torque = (dL, dt) => dL / dt;                            // 평균 돌림힘
  /* 반지름이 k 배가 된 별이 도는 빠르기 */
  const shrink = k => 1 / (k * k);
  const api = {OPEN, SHUT, CORE, ARM, inertia, angmom, omega, energy, work, T1, T2, rope, swept, WHEEL, CHAIR, wheelL, upL, manL, chair, torque, shrink};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
