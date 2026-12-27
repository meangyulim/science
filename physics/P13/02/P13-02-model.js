/* P13-02 충돌과 운동량 보존 — 계산 모형. 브라우저(window.P13_02)와 Node 테스트(tests/P13-02-model.test.cjs)에서 같이 쓴다.
   SI 단위(kg, m, s). 한 직선 위의 충돌이고 오른쪽이 +. 바깥에서 받는 힘(마찰)은 없다고 본다. */
(function (root) {
  'use strict';
  const momentum = (m, v) => m * v;
  // 부딪친 뒤 붙어서 함께 움직일 때의 속도
  const stick = (m1, v1, m2, v2 = 0) => (m1 * v1 + m2 * v2) / (m1 + m2);
  // 붙을 때 주고받은 운동량: 물체 2 가 얻은 만큼 물체 1 이 잃는다
  const given = (m1, v1, m2, v2 = 0) => m2 * (stick(m1, v1, m2, v2) - v2);
  // 튕겨서 따로 움직일 때: 물체 1 의 나중 속도 u1 을 알면 물체 2 의 나중 속도
  const other = (m1, v1, m2, v2, u1) => (m1 * v1 + m2 * v2 - m1 * u1) / m2;
  // t = 0 에 부딪친다고 볼 때 물체 1 의 자리(부딪친 곳이 0)
  const place = (v, u, t) => (t < 0 ? v : u) * t;

  const api = {momentum, stick, given, other, place};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P13_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
