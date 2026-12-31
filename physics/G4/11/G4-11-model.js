/* G4-11 양자점과 나노 물리. 브라우저(window.G4_11)와 Node 테스트(tests/G4-11-model.test.cjs)에서 같이 쓴다. 에너지 eV, 길이 nm.
   1. 양자점: 효과적 질량 모형(브루스 식). E = 본래 띠 간격 + h²/8R²·(1/mₑ + 1/mₕ) − 1.786 e²/(4πε₀εR). 벽이 끝없이 높은 공 모양 방에 전자와 빈자리(양공)가 갇혔다고 본다.
      벽이 실제로는 끝없이 높지 않아서 작은 알갱이일수록 에너지가 실제보다 크게 나온다. 실제 크기는 유 등(2003)이 전자 현미경으로 재어 맞춘 식을 쓴다.
   2. 금 알갱이: 계단 사이 δ = 4E_F/3N(구보), 겉의 원자는 꽉 찬 껍질 모형 N = (10n³+15n²+11n+3)/3, 겉 10n²+2. */
(function (root) {
  'use strict';
  const {PI, exp, cbrt, min, max} = Math;
  const BOX = .37603, KE2 = 1.43996, HC = 1239.84;                    // h²/8mₑ (eV·nm²), e²/4πε₀ (eV·nm), hc (eV·nm)
  const MATS = [
    {name: '셀렌화 카드뮴', g: 1.74, me: .13, mh: .45, ep: 10.6},
    {name: '황화 카드뮴', g: 2.42, me: .19, mh: .8, ep: 5.5},
  ];
  const elec = (i, R) => BOX / MATS[i].me / R / R;                    // 갇힌 전자의 에너지
  const hole = (i, R) => BOX / MATS[i].mh / R / R;                    // 갇힌 빈자리(양공)의 에너지
  const pull = (i, R) => 1.786 * KE2 / MATS[i].ep / R;                // 전자와 빈자리가 서로 끌어당겨 줄어드는 몫
  const more = (i, R) => elec(i, R) + hole(i, R) - pull(i, R);
  const energy = (i, R) => MATS[i].g + more(i, R);
  const wave = (i, R) => HC / energy(i, R);
  const conf = i => BOX * (1 / MATS[i].me + 1 / MATS[i].mh);          // 1/R² 앞의 수
  const coul = i => 1.786 * KE2 / MATS[i].ep;                         // 1/R 앞의 수
  /* 실제로 잰 셀렌화 카드뮴 알갱이의 지름(nm). 빛의 파장 l(nm) 450 ~ 660 에서 쓴다 */
  const realD = l => 1.6122e-9 * l ** 4 - 2.6575e-6 * l ** 3 + 1.6242e-3 * l * l - .4277 * l + 41.57;
  const realE = D => { let a = 440, b = 670; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (realD(m) < D) a = m; else b = m; } return HC / a; };
  /* 공 속에 갇힌 전자의 파동. x 는 가운데에서 잰 거리를 반지름으로 나눈 값(−1 ~ 1) */
  const psi = x => (Math.abs(x) >= 1 ? 0 : Math.abs(x) < 1e-6 ? 1 : Math.sin(PI * x) / (PI * x));

  const EF = 5.53, DENS = 59, KT = 8.617e-5 * 298.15, RHO = 19.3;     // 금의 페르미 에너지, 1 nm³ 속의 원자, 방(25 °C)의 열에너지, g/cm³
  const step = N => 4 * EF / 3 / N;
  const size = N => cbrt(6 * N / PI / DENS);
  const hops = N => KT / step(N);
  const EDGE = 4 * EF / 3 / KT;                                       // 계단 사이가 방의 열에너지와 같아지는 원자의 수
  const shells = N => { let a = 0, b = 1e4; for (let i = 0; i < 70; i++) { const n = (a + b) / 2; if ((10 * n ** 3 + 15 * n * n + 11 * n + 3) / 3 < N) a = n; else b = n; } return a; };
  const skin = N => { const n = shells(N); return min(1, (10 * n * n + 2) / N); };
  const spread = N => 6 / (RHO * 1e6) / (size(N) * 1e-9);             // 금 1 g 을 이런 알갱이로 나눴을 때 겉넓이의 합(m²)
  const HAIR = 80000, PITCH = 48;                                     // 머리카락 굵기, 트랜지스터가 늘어선 간격(nm)
  const api = {BOX, KE2, HC, MATS, elec, hole, pull, more, energy, wave, conf, coul, realD, realE, psi, EF, KT, step, size, hops, EDGE, shells, skin, spread, HAIR, PITCH};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_11 = api;
})(typeof window !== 'undefined' ? window : globalThis);
