/* P23-01 축전기의 에너지 저장: 사진 플래시와, 두 판의 거리로 누름을 알아내는 장치. 브라우저(window.P23_01)와 Node 테스트(tests/P23-01-model.test.cjs)에서 같이 쓴다.
   고시에 따라 전기 용량, 축전기의 연결, 유전체는 다루지 않는다. 그래서 「1 V 마다 0.4 mC 이 모이는 축전기」 하나만 쓴다. */
(function (root) {
  'use strict';
  const PER = .4;                                                    // 1 V 마다 모이는 전하 (mC)
  const LUMP = 10;                                                   // 전하 한 덩이 (mC)
  const charge = V => PER * V;                                       // 모은 전하 (mC)
  const energy = V => charge(V) * V / 2 / 1000;                      // 저장된 에너지 (J)
  const lumps = V => charge(V) / LUMP;                               // 덩이 수
  const step = LUMP / PER;                                           // 한 덩이가 모일 때마다 오르는 전압 (V)
  const climb = k => (k + .5) * step;                                // k 번째(0 부터) 덩이를 끌어올리는 동안의 평균 전압
  const power = (V, ms) => energy(V) / ms;                           // 번쩍이는 동안의 전력 (kW)
  const RIGHT = 8;                                                   // 사진이 알맞게 나오는 에너지 (J)

  /* 두 판의 거리 d (mm). 같은 전압에서 가까울수록 전하가 더 모인다. 화면에는 많고 적음만 보인다 */
  const near = d => 1 / d;
  const count = d => Math.round(8 / d);                              // 그림에 그리는 전하의 수
  const NEED = 8;                                                    // 눌렸다고 알아차리는 수
  const on = d => count(d) >= NEED;
  const api = {PER, LUMP, charge, energy, lumps, step, climb, power, RIGHT, near, count, NEED, on};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P23_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
