/* P21-01 전하와 전위차: 두 금속판 사이의 전하와 두 전하 사이의 힘. 브라우저(window.P21_01)와 Node 테스트(tests/P21-01-model.test.cjs)에서 같이 쓴다.
   전하량 μC, 전위차 V, 에너지 μJ (1 μC × 1 V = 1 μJ). 알갱이의 질량은 2 mg, 무게와 공기는 없다고 본다.
   두 전하 사이의 힘은 1 μC 둘이 10 cm 떨어져 있을 때를 1 F₀ 로 본 배수로만 적는다. */
(function (root) {
  'use strict';
  const MASS = 2e-6;                                                 // kg
  const work = (q, V) => Math.abs(q) * V;                            // μJ. (+)는 낮은 쪽으로, (−)는 높은 쪽으로 가니 늘 0 이상
  const speed = W => Math.sqrt(2 * W * 1e-6 / MASS);                 // ½mv² = W
  const side = q => (q > 0 ? 1 : q < 0 ? -1 : 0);                    // 1 낮은 쪽으로, −1 높은 쪽으로
  /* 가만히 놓은 뒤 t/T 때 지나온 몫(0~1): 힘이 일정하니 시간의 제곱 */
  const gone = k => Math.min(1, Math.max(0, k)) ** 2;
  const force = (Q, q, r) => Q * q / (r / 10) ** 2;                  // F₀. (+)면 밀어내고 (−)면 끌어당긴다
  const api = {MASS, work, speed, side, gone, force};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P21_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
