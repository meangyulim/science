/* P12-02 힘과 가속도: 짐수레 밀기(마찰이 있을 때도), 실로 이어 함께 움직이는 수레와 추 (g = 10 m/s²) */
(function (root) {
  'use strict';
  const G = 10;
  /* 알짜힘: 미는 힘에서 마찰력을 뺀다. 멈춘 물체를 마찰력보다 약하게 밀면 0 */
  const net = (F, f = 0) => Math.max(0, F - f);
  const acc = (F, m, f = 0) => net(F, f) / m;
  const speed = (F, m, t, f = 0) => acc(F, m, f) * t;
  const dist = (F, m, t, f = 0) => .5 * acc(F, m, f) * t * t;
  /* 1 kg 이 나누어 받는 힘 (N) 이 곧 가속도 */
  const share = (F, m, part) => F * part / m;

  /* 책상 위의 수레 M 과 도르래 너머로 매단 추 m. 마찰은 없다 */
  const weight = m => m * G;
  const both = (M, m) => weight(m) / (M + m);
  const tension = (M, m) => M * both(M, m);
  /* 추 대신 손으로 F 의 힘을 줄 때 */
  const byHand = (F, M) => F / M;

  const api = {G, net, acc, speed, dist, share, weight, both, tension, byHand};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P12_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
