/* M22-02 이상 기체: 단단한 통의 압력과 열기구의 계산 모형. 브라우저(window.M22_02)와 Node 테스트(tests/M22-02-model.test.cjs)에서 같이 쓴다.
   온도 c 는 섭씨, 부피 V 는 L, 압력은 기압(1기압 = 101325 Pa). 절대 온도는 섭씨 + 273 으로 셈한다.
   통에는 27 °C, 1 L 일 때 1기압인 만큼의 공기가 들어 있다. 바깥 공기는 27 °C, 1 m³ 에 1.2 kg 으로 본다 */
(function (root) {
  'use strict';
  const R = 8.314, NA = 6.022e23, ATM = 101325, AIR = 0.029, OUT = 27, RHO = 1.2;
  const K = c => c + 273;                                       // 절대 온도
  const MOL = ATM * 1e-3 / (R * K(OUT));                        // 통 속 공기의 양(몰)
  const pressure = (c, V) => MOL * R * K(c) / (V * 1e-3) / ATM; // PV = nRT
  const speed = c => Math.sqrt(3 * R * K(c) / AIR);             // 분자의 평균 빠르기(제곱평균제곱근) m/s
  const crowd = V => MOL * NA / V;                              // 1 L 에 든 분자 수
  const heatP = (P, c1, c2) => P * K(c2) / K(c1);               // 부피가 그대로일 때
  const heatV = (V, c1, c2) => V * K(c2) / K(c1);               // 압력이 그대로일 때
  const squeeze = (P1, V1, P2) => P1 * V1 / P2;                 // 온도가 그대로일 때
  const deep = d => 1 + d / 10;                                 // 물속 d m 의 압력(기압)
  const rho = c => RHO * K(OUT) / K(c);                         // 1기압 공기 1 m³ 의 질량 kg
  const lift = (c, V) => V * (RHO - rho(c));                    // 밀려난 바깥 공기 − 풍선 속 공기 kg
  /* 벽 1 cm² 를 1초에 때리는 횟수: n·v̄/4 */
  const hits = c => { const n = ATM / (R * K(c)) * NA, v = Math.sqrt(8 * R * K(c) / (Math.PI * AIR)); return n * v / 4 / 1e4; };
  const api = {K, OUT, RHO, pressure, speed, crowd, heatP, heatV, squeeze, deep, rho, lift, hits};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M22_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
