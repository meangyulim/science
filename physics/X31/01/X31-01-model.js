/* X31-01 자유 에너지: 얼음과 물의 G, 온도가 일정한 방에서 기체가 하는 일의 계산 모형. 브라우저(window.X31_01)와 Node 테스트(tests/X31-01-model.test.cjs)에서 같이 쓴다.
   얼음과 물: 1 kg, 녹는열 334 kJ 이 온도에 따라 변하지 않는다고 본다. 소금물은 묽은 용액으로 본다(이온 둘). 절대 온도 = 섭씨 + 273.
   기체: 이상 기체 1몰, 300 K, 처음 부피 10 L, 바깥은 진공. 온도 ℃ · 열 kJ · 엔트로피 J/K · 일 J · 부피 L */
(function (root) {
  'use strict';
  const {log, min, max} = Math;
  const K0 = 273, L = 334, R = 8.314, NACL = 58.44, SF = L * 1000 / K0, SI = 2290 /* 0 ℃ 얼음 1 kg 의 엔트로피 */;
  const K = t => t + K0;
  const room = t => L * 1000 / K(t);                               // 물 1 kg 이 얼 때 방이 얻는 엔트로피
  const mixS = c => R * 2 * c / NACL;                              // 물 1 kg 에 소금 c g 을 녹여 물이 더 갖는 엔트로피
  const water = c => SF + mixS(c);                                 // 얼 때 물이 잃는 엔트로피
  const net = (t, c) => room(t) - water(c);                        // 얼 때 전체 엔트로피 변화
  const dG = (t, c) => -K(t) * net(t, c) / 1000;                   // 얼 때 G 의 변화 (kJ)
  const melt = c => L * 1000 / water(c) - K0;                      // 두 G 가 같은 온도
  const gIce = t => -SI * t / 1000;                                // 0 ℃ 얼음을 0 으로
  const gWater = (t, c) => -(SI + SF) * t / 1000 - K(t) * mixS(c) / 1000;
  const flash = t => min(1, 4.19 * max(0, -t) / L);                // 과냉각 물이 갑자기 얼 때 바로 어는 몫(나온 열로 0 ℃ 가 될 때까지)
  const meltAt = (kJ, s) => kJ * 1000 / s - K0;                    // 녹는점 = 받은 열 ÷ 얻은 엔트로피

  const T = 300, RT = R * T, V0 = 10, U = 1.5 * RT, N = [0, 1, 2, 4, 8, Infinity];
  const drop = V => RT * log(V / V0);                              // F 가 준 만큼 = 얻을 수 있는 가장 큰 일
  const press = V => RT / V;                                       // kPa (J/L)
  /* 추를 n 번에 나누어 덜며 부피를 똑같은 간격으로 늘린다. 0 은 빈 곳으로 */
  const work = (V, n) => { if (!n) return 0; if (n === Infinity) return drop(V); let w = 0; const d = (V - V0) / n; for (let i = 1; i <= n; i++) w += press(V0 + d * i) * d; return w; };
  const lost = (V, n) => drop(V) - work(V, n);
  const made = (V, n) => lost(V, n) / T;                           // 새로 생긴 엔트로피
  const api = {K0, L, R, SF, SI, K, room, mixS, water, net, dG, melt, gIce, gWater, flash, meltAt, T, RT, V0, U, N, drop, press, work, lost, made};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X31_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
