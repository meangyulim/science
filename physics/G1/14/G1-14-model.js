/* G1-14 몰비열과 단열 과정: 계산 모형. 브라우저(window.G1_14)와 Node 테스트(tests/G1-14-model.test.cjs)에서 같이 쓴다.
   R = 8.31 J/(mol·K). 기체 1몰을 1 K 데울 때 에너지를 담는 몫마다 ½R 씩 든다: 나는 방향 셋, 이원자는 도는 방향 둘을 더해 다섯.
   피스톤이 자유로우면 1 K 마다 밀어 올리는 일 R 이 더 들어서 몫이 둘 늘어난 셈이 된다: C_P = C_V + R.
   압축 발화기: 10 cm³, 10⁵ Pa, 300 K 인 공기(γ = 1.4). 처음의 PV 가 1 J 이라 일은 (r^0.4 − 1)/0.4 J (단열), ln r J (등온). r = V₁/V₂ */
(function (root) {
  'use strict';
  const R = 8.31, G = 1.4, T0 = 300, PV = 1, BURN = 673, {pow, log} = Math;
  const inner = gas => (gas ? 5 : 3), cups = (gas, free) => inner(gas) + (free ? 2 : 0);   // gas 0 단원자(헬륨), 1 이원자(질소)
  const molar = (gas, free) => cups(gas, free) * R / 2;       // 몰비열
  const rise = (Q, gas, free) => Q / molar(gas, free);        // 1몰의 온도가 오른 값
  const push = (Q, gas, free) => (free ? R * rise(Q, gas, 1) : 0);   // 피스톤을 민 일
  const hot = (r, slow, T = T0, g = G) => (slow ? T : T * pow(r, g - 1));   // 나중 온도
  const press = (r, slow, g = G) => (slow ? r : pow(r, g));   // 처음의 몇 배 압력
  const work = (r, slow) => (slow ? PV * log(r) : PV / (G - 1) * (pow(r, G - 1) - 1));   // 공기가 받은 일(J)
  /* 조금씩 눌러 더하기: 열이 나가지 못하면 그때마다 받은 일 P·dV 가 온도로 간다. n 번에 나누어 r 까지 */
  const bit = (r, n) => { let T = T0, V = 1; const d = (1 - 1 / r) / n; for (let i = 0; i < n; i++) { const e = (G - 1) * d / (V - d / 2); T *= (1 + e / 2) / (1 - e / 2); V -= d; } return T; };
  const drop = (T, p, g) => T * pow(p, (g - 1) / g);          // 압력이 p 배가 되도록 단열 팽창했을 때의 온도
  const need = T => pow(T / T0, 1 / (G - 1));                 // 온도 T 가 되려면 몇 분의 1로
  const api = {R, G, T0, PV, BURN, inner, cups, molar, rise, push, hot, press, work, bit, drop, need};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_14 = api;
})(typeof window !== 'undefined' ? window : globalThis);
