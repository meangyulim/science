/* G2-10 변위 전류와 맥스웰 방정식: 일정한 전류로 충전하는 둥근 평행판 축전기와, 네 가지 법칙의 크기.
   브라우저(window.G2_10)와 Node 테스트(tests/G2-10-model.test.cjs)에서 같이 쓴다. 단위 m·A·s·V·T
   판의 반지름은 10 cm. 전기장은 판 사이에만 고르게 있고(가장자리에서 새는 것은 없다고 본다) 도선은 아주 길다고 본다 */
(function (root) {
  'use strict';
  const {PI, min} = Math, EPS0 = 8.8541878e-12, MU0 = 4e-7 * PI, R = .1;
  const PLATE = PI * R * R;
  const rate = I => I / (EPS0 * PLATE);                          // 전기장이 1초에 커지는 양: E = q/(ε₀S)
  const area = r => PI * min(r, R) ** 2;                         // 반지름 r 인 고리 속에서 전기장이 지나는 넓이
  const fluxRate = (I, r) => rate(I) * area(r);                  // 고리 속 전기 선속이 1초에 느는 양
  const disp = (I, r) => EPS0 * fluxRate(I, r);                  // 변위 전류
  const field = (i, r) => MU0 * i / (2 * PI * r);                // 둘러싼 전류 i 가 r 떨어진 둘레에 만드는 자기장
  const gap = (I, r) => field(disp(I, r), r);                    // 판 사이
  const wire = (I, r) => field(I, r);                            // 도선 둘레
  /* 네 가지 식: 장이 닫힌 면에서 나가는 합, 고리를 한 바퀴 도는 합 */
  const gauss = q => q / EPS0;                                   // 전하 q(C) → 나가는 전기 선속(V·m)
  const faraday = dphi => dphi;                                  // 1초에 변한 자기선속(Wb) → 한 바퀴 전압(V). 크기만
  const ampere = i => MU0 * i;                                   // 전류나 변위 전류 i(A) → 한 바퀴 더한 자기장(T·m)
  const LIGHT = 1 / Math.sqrt(MU0 * EPS0);
  const api = {EPS0, MU0, R, PLATE, LIGHT, rate, area, fluxRate, disp, field, gap, wire, gauss, faraday, ampere};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_10 = api;
})(typeof window !== 'undefined' ? window : globalThis);
