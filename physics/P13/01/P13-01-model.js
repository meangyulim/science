/* P13-01 작용 반작용과 분리 — 계산 모형. 브라우저(window.P13_01)와 Node 테스트(tests/P13-01-model.test.cjs)에서 같이 쓴다.
   SI 단위(kg, m, s, N). 한 직선 위의 운동이고 오른쪽이 +. 얼음 위의 마찰은 없다고 본다. */
(function (root) {
  'use strict';
  // ── 서로 밀기: 둘이 받는 힘 F 는 크기가 같고 방향이 반대, 미는 시간 T 도 같다
  const impulse = (F, T) => F * T;                       // 각자 얻는 운동량의 크기
  const speed = (F, T, m) => impulse(F, T) / m;          // 밀린 뒤의 속력
  // 밀기 시작한 뒤 t 초까지 밀려난 거리: 미는 동안은 등가속도, 손을 뗀 뒤로는 등속
  function moved(F, T, m, t) {
    if (t <= 0) return 0;
    const a = F / m;
    return t <= T ? a * t * t / 2 : a * T * T / 2 + a * T * (t - T);
  }
  // 정지해 있던 두 물체가 나뉠 때: 한쪽이 (mA, vA) 이면 다른 쪽의 속력
  const other = (mA, vA, mB) => mA * vA / mB;

  // ── 움직이다 나뉘기: (m1 + m2) v0 = m1 v1 + m2 v2
  const lost = (m2, v0, v2) => m2 * (v0 - v2);           // 뒷부분이 잃은 운동량
  const front = (m1, m2, v0, v2) => ((m1 + m2) * v0 - m2 * v2) / m1;
  const total = parts => parts.reduce((s, [m, v]) => s + m * v, 0);

  const api = {impulse, speed, moved, other, lost, front, total};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P13_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
