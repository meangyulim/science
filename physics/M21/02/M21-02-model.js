/* M21-02 열팽창: 늘어나는 레일과 다리, 휘는 바이메탈의 계산 모형. 브라우저(window.M21_02)와 Node 테스트(tests/M21-02-model.test.cjs)에서 같이 쓴다.
   길이 m, 온도 °C. a 는 1 °C 오를 때 1 m 가 늘어나는 길이(m) */
(function (root) {
  'use strict';
  /* 선팽창 계수 1/°C (상온의 대표값) */
  const A = {steel: 12e-6, alum: 24e-6, invar: 1.2e-6, brass: 19e-6, concrete: 12e-6, glass: 9e-6, heatglass: 3.3e-6};
  const grow = (a, L, dT) => a * L * dT;                        // 늘어난 길이 m
  /* 이음매 틈: 레일이 양쪽으로 늘어나므로 틈마다 레일 하나가 늘어난 만큼 닫힌다 */
  const gap = (g0, a, L, dT) => g0 - grow(a, L, dT);
  /* 틈이 모자랄 때 옆으로 휜 모습: 활처럼 휜 길이 = 남는 길이. 얕은 포물선 s ≈ L + 8f²/(3L) */
  const bow = (over, L) => (over > 0 ? Math.sqrt(3 * L * over / 8) : 0);

  /* 바이메탈: 길이 L, 전체 두께 h, 두 층의 두께와 단단하기가 같다고 본다(티모셴코). 굽은 정도 1/R = 3ΔaΔT/(2h), 끝이 움직인 거리 = L²/(2R) */
  const STRIP = {L: .1, h: .001};
  const differ = (a1, a2, dT, L = STRIP.L) => (a1 - a2) * L * dT;
  const curve = (a1, a2, dT, h = STRIP.h) => 3 * (a1 - a2) * dT / (2 * h);
  const tip = (a1, a2, dT, L = STRIP.L, h = STRIP.h) => curve(a1, a2, dT, h) * L * L / 2;
  const TIMES = 3 * STRIP.L / (4 * STRIP.h);                    // 끝이 움직인 거리 ÷ 길이 차 = 75
  const api = {A, grow, gap, bow, STRIP, differ, curve, tip, TIMES};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M21_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
