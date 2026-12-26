/* P14-02 용수철의 위치 에너지: 용수철로 공을 쏘아 올리는 장치의 계산 모형. 브라우저(window.P14_02)와 Node 테스트(tests/P14-02-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N·J, g = 10 m/s². 용수철의 질량과 마찰은 없다고 본다. x 는 원래 길이에서 눌린(늘어난) 길이.
   높이 y 는 눌린 자리에서 잰다: ½kx² = ½mv² + mgy + ½k(x − y)² */
(function (root) {
  'use strict';
  const G = 10;
  const force = (k, x) => k * x;                                // 훅 법칙
  const energy = (k, x) => k * x * x / 2;                       // 힘-길이 그래프 아래의 삼각형 넓이
  const height = (k, x, m) => energy(k, x) / (m * G);           // 눌린 자리에서 꼭대기까지
  const squash = (m, v, k) => v * Math.sqrt(m / k);             // ½mv² = ½kx² → 수레가 멈출 때까지 눌리는 길이
  /* 놓은 뒤 y 만큼 올라갔을 때의 에너지. sp 용수철, ke 운동, pe 높이 */
  function share(k, x, m, y) {
    const left = Math.max(0, x - y), sp = energy(k, left), pe = m * G * y;
    return {sp, pe, ke: Math.max(0, energy(k, x) - sp - pe)};
  }
  const speedAt = (k, x, m, y) => Math.sqrt(2 * share(k, x, m, y).ke / m);
  /* 공을 놓은 뒤의 시간표. 용수철에 붙어 있는 동안은 단진동, 떠난 뒤는 위로 던진 공 */
  function shot(k, x, m) {
    const w = Math.sqrt(k / m), sag = m * G / k, A = x - sag, t1 = Math.acos(Math.max(-1, Math.min(1, -sag / A))) / w;   // 원래 길이에 닿는 때
    const v1 = speedAt(k, x, m, x), T = t1 + v1 / G, H = height(k, x, m);
    return {t1, v1, T, H, y: t => (t <= 0 ? 0 : t < t1 ? A * (1 - Math.cos(w * t)) : t < T ? x + v1 * (t - t1) - G * (t - t1) ** 2 / 2 : Math.max(0, H - G * (t - T) ** 2 / 2)), land: T + Math.sqrt(2 * H / G)};
  }
  const api = {G, force, energy, height, squash, share, speedAt, shot};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P14_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
