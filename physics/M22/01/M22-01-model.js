/* M22-01 상태 변화와 숨은열: 얼음을 데우는 과정과 땀 · 김의 계산 모형. 브라우저(window.M22_01)와 Node 테스트(tests/M22-01-model.test.cjs)에서 같이 쓴다.
   질량 kg, 열 kJ, 온도 °C. 받은 열은 모두 얼음 · 물 · 김이 받는다고 본다 */
(function (root) {
  'use strict';
  const T0 = -20, ICE = 2.1, WATER = 4.2, MELT = 334, BOIL = 2260;     // kJ/(kg·°C), kJ/kg
  const SKIN = 2430, BODY = 3.5;                                        // 살갗 온도에서 물이 마르는 숨은열, 몸의 비열
  /* 1 kg 을 기준으로 한 네 고비: 얼음이 0 °C, 다 녹음, 100 °C, 다 끓음 */
  const AT = [-T0 * ICE, -T0 * ICE + MELT, -T0 * ICE + MELT + 100 * WATER, -T0 * ICE + MELT + 100 * WATER + BOIL];
  /* 열 Q(kJ) 를 받은 m(kg) 의 모습. melt 녹은 몫, boil 끓은 몫 0~1, k 단계 0 얼음 1 녹는 중 2 물 3 끓는 중 4 김 */
  function heat(Q, m) {
    const q = Q / m;
    if (q <= AT[0]) return {T: T0 + q / ICE, melt: 0, boil: 0, k: 0};
    if (q < AT[1]) return {T: 0, melt: (q - AT[0]) / MELT, boil: 0, k: 1};
    if (q <= AT[2]) return {T: (q - AT[1]) / WATER, melt: 1, boil: 0, k: 2};
    if (q < AT[3] - 1e-6) return {T: 100, melt: 1, boil: (q - AT[2]) / BOIL, k: 3};
    return {T: 100, melt: 1, boil: 1, k: 4};
  }
  const total = m => AT[3] * m;
  /* 땀 g 그램이 마르며 가져가는 열(kJ), 몸무게 M(kg) 의 체온으로 치면 몇 °C */
  const dry = g => SKIN * g / 1000;
  const cool = (g, M) => dry(g) / (BODY * M);
  /* 1 g 이 살갗(34 °C)에 주는 열(kJ): 100 °C 물, 100 °C 김 */
  const scald = {water: g => WATER * (100 - 34) * g / 1000, steam: g => (BOIL + WATER * (100 - 34)) * g / 1000};
  /* 젖은 온도계의 온도(Stull 2011 의 어림식). T °C, H 습도 % */
  const wet = (T, H) => T * Math.atan(.151977 * Math.sqrt(H + 8.313659)) + Math.atan(T + H) - Math.atan(H - 1.676331) + .00391838 * H ** 1.5 * Math.atan(.023101 * H) - 4.686035;
  const api = {T0, ICE, WATER, MELT, BOIL, SKIN, BODY, AT, heat, total, dry, cool, scald, wet};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M22_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
