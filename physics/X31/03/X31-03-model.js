/* X31-03 클라페롱 식: 끓는점과 녹는점의 계산 모형. 브라우저(window.X31_03)와 Node 테스트(tests/X31-03-model.test.cjs)에서 같이 쓴다.
   김: 이상 기체로 보고, 액체의 부피를 무시하고, 증발열은 온도에 따라 그대로라고 본다. 압력은 기압, 온도는 ℃ 로 주고받고 속에서 kPa · K 로 센다.
   고체: 녹는열과 부피의 차이를 그대로 두고 잇는다. 이산화 탄소의 세중점과 녹는점 선의 기울기는 Span · Wagner(1996) 값 */
(function (root) {
  'use strict';
  const {exp, log} = Math, R = 8.314, ATM = 101.325 /* kPa */, K0 = 273.15;
  /* 끓음: L 증발열 kJ/kg, mol 몰질량 g/mol, T0 1기압에서 끓는 온도 K */
  const BOIL = [{L: 2257, mol: 18.015, T0: 373.15}, {L: 838, mol: 46.07, T0: 351.4}];
  const bk = k => BOIL[k].L * BOIL[k].mol / R;                       // LM/R (K)
  const vap = (t, k = 0) => exp(-bk(k) * (1 / (t + K0) - 1 / BOIL[k].T0));   // t ℃ 에서의 증기압(기압)
  const boil = (P, k = 0) => 1 / (1 / BOIL[k].T0 - log(P) / bk(k)) - K0;     // P 기압에서 끓는 온도(℃)
  const vol = (P, k = 0) => R * (boil(P, k) + K0) / (BOIL[k].mol * P * ATM); // 그때 김 1 kg 의 부피(m³)
  const rise = (P, k = 0) => BOIL[k].L / ((boil(P, k) + K0) * vol(P, k));    // 클라페롱 식: 1 ℃ 마다 오르는 증기압(kPa)
  const gap = (P, k = 0) => BOIL[k].L / (boil(P, k) + K0);           // 1 ℃ 올릴 때 벌어지는 자유 에너지(kJ/kg)
  const air = h => exp(-h / 8000);                                   // 높이 h m 의 공기압(기압)
  /* 녹음: L 녹는열 kJ/kg, a 고체 부피, b 액체 부피 L/kg, T0 ℃ 와 P0 기압에서 시작 */
  const MELT = [{L: 334, a: 1.0905, b: 1.0002, T0: 0, P0: 1}, {L: 205, a: .6461, b: .8485, T0: -56.56, P0: 5.11}];
  const grow = k => MELT[k].b - MELT[k].a;                           // 녹을 때 늘어나는 부피(L/kg)
  const need = (k = 0) => MELT[k].L * 1000 / ((MELT[k].T0 + K0) * grow(k)) / ATM;   // 녹는점을 1 ℃ 올리는 데 드는 압력(기압)
  const melt = (P, k = 0) => MELT[k].T0 + (P - MELT[k].P0) / need(k);       // P 기압에서 녹는 온도(℃)
  const ice = d => 916.5 * 9.81 * d / 1e3 / ATM;                     // 얼음 d m 밑의 압력(기압)
  const blade = (kg, cm2) => kg * 9.8 / (cm2 / 1e4) / 1e3 / ATM;     // 스케이트 날 밑의 압력(기압)
  const api = {R, ATM, K0, BOIL, MELT, vap, boil, vol, rise, gap, air, grow, need, melt, ice, blade};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X31_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
