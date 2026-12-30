/* G2-12 여러 고리 회로: 전지 둘과 저항 셋인 회로, 휘트스톤 브리지.
   브라우저(window.G2_12)와 Node 테스트(tests/G2-12-model.test.cjs)에서 같이 쓴다. 단위 V·Ω·A
   왼쪽 가지: 전지 E1 과 2 Ω, 오른쪽 가지: 전지 E2 와 2 Ω, 가운데 가지: R3. 전류는 I₁, I₂ 가 위 매듭으로 들어오는 쪽,
   I₃ 가 나가는 쪽을 + 로 한다 */
(function (root) {
  'use strict';
  const RA = 2, RB = 2;
  const det = (a, b, c, d) => a * d - b * c;
  /* 두 고리의 식: E1 = (RA + R3) I₁ + R3 I₂,  E2 = R3 I₁ + (RB + R3) I₂ */
  function solve(E1, E2, R3, ra = RA, rb = RB) {
    const a = ra + R3, b = R3, c = R3, d = rb + R3, D = det(a, b, c, d);
    const I1 = det(E1, b, E2, d) / D, I2 = det(a, E1, c, E2) / D, I3 = I1 + I2;
    return {I1, I2, I3, V: I3 * R3};
  }
  const node = (E1, E2, R3, ra = RA, rb = RB) => (E1 / ra + E2 / rb) / (1 / ra + 1 / rb + 1 / R3);   // 위 매듭의 높이
  const line1 = (E1, R3, I1, ra = RA) => (E1 - (ra + R3) * I1) / R3;                                 // 왼쪽 고리의 식이 그리는 직선: I₁ → I₂
  const line2 = (E2, R3, I1, rb = RB) => (E2 - R3 * I1) / (rb + R3);
  const rest = (E1, E2, ra = RA) => E2 / ((E1 - E2) / ra);                                            // E2 에 전류가 흐르지 않는 가운데 저항

  /* 휘트스톤 브리지: 전지 V0, 왼쪽 R1(위)·R2(아래), 오른쪽 R3(위)·X(아래), 가운데 검류계 G */
  const V0 = 6, R1 = 100, R2 = 200, G = 50;
  const mid = (up, down, v = V0) => v * down / (up + down);      // 검류계를 떼었을 때 중간의 전위
  const par = (a, b) => a * b / (a + b);
  const left = (v = V0) => mid(R1, R2, v);
  const right = (R3, X, v = V0) => mid(R3, X, v);
  const back = (R3, X) => par(R1, R2) + par(R3, X) + G;          // 가운데 길로 본 저항
  const ig = (R3, X, v = V0) => (left(v) - right(R3, X, v)) / back(R3, X);   // 왼쪽 → 오른쪽이 +
  const balance = X => X * R1 / R2;
  /* 다섯 가지를 매듭의 식 둘로 직접 푼 것(확인용) */
  function full(R3, X, v = V0) {
    const a = 1 / R1 + 1 / R2 + 1 / G, b = -1 / G, c = -1 / G, d = 1 / R3 + 1 / X + 1 / G, D = det(a, b, c, d);
    const L = det(v / R1, b, v / R3, d) / D, R = det(a, v / R1, c, v / R3) / D;
    return {L, R, g: (L - R) / G};
  }
  /* 체중계: 350 Ω 금속박 넷. 가장 무거울 때 d(0.2%)만큼 둘은 늘고 둘은 준다 */
  const GAUGE = 350, scale = (d, v = 5) => v * ((GAUGE * (1 + d)) / (2 * GAUGE) - (GAUGE * (1 - d)) / (2 * GAUGE));
  const api = {RA, RB, solve, node, line1, line2, rest, V0, R1, R2, G, mid, left, right, back, ig, balance, full, GAUGE, scale};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_12 = api;
})(typeof window !== 'undefined' ? window : globalThis);
