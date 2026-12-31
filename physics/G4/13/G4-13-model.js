/* G4-13 기본 상호작용. 브라우저(window.G4_13)와 Node 테스트(tests/G4-13-model.test.cjs)에서 같이 쓴다.
   1. 주고받기: 질량 m 인 입자가 전하는 힘이 닿는 거리의 어림 R = ħc/mc². 유카와 꼴 힘에 남는 몫 (1 + r/R)e^(−r/R).
   2. 네 가지 힘: 두 양성자 사이. 전기력과 중력은 역제곱, 강한 힘은 리드의 퍼텐셜(1968, 유카와 꼴 세 항을 더한 모형),
      약한 힘은 W 입자 질량의 유카와 꼴이라고 어림. 길이는 fm, 질량은 MeV/c², 힘은 N */
(function (root) {
  'use strict';
  const {exp, sqrt, log10, PI} = Math;
  const HBARC = 197.327, HBAR = 6.582e-22, CFM = 2.998e23;                // MeV·fm, MeV·s, fm/s
  const MASS = {e: .511, pi: 139.57, p: 938.272, W: 80400, Higgs: 125000};
  const reach = m => HBARC / m;                                            // fm
  const time = m => HBAR / m;                                              // s
  const keep = (r, m) => { const x = r / reach(m); return (1 + x) * exp(-x); };   // 질량이 없을 때에 견준 힘
  /* 배 두 척: 배 M, 공 mb, 던지는 빠르기 u(땅에 견준). 던진 배와 받은 배의 빠르기 */
  const boats = (M, mb, u) => [-mb * u / M, mb * u / (M + mb)];
  /* ── 2 ── */
  const G0 = 6.6743e-11, K0 = 8.98755e9, E0 = 1.602177e-19, MP = 1.672622e-27, ME = 9.10938e-31, FM = 1e-15;
  const elec = r => K0 * E0 * E0 / (r * FM) ** 2, grav = r => G0 * MP * MP / (r * FM) ** 2;
  const RATIO = K0 * E0 * E0 / (G0 * MP * MP), RATIO_E = K0 * E0 * E0 / (G0 * MP * ME);
  const MU = .7, REID = [[-10.463, 1], [-1650.6, 4], [6484.2, 7]], N0 = 160.2177;   // 1 MeV/fm = 160.2 N
  const pot = r => { const x = MU * r; return REID.reduce((a, [v, n]) => a + v * exp(-n * x) / x, 0); };
  /* 끌어당기는 쪽이 + */
  const strong = r => { const x = MU * r; return N0 * REID.reduce((a, [v, n]) => a - v * MU * exp(-n * x) * (n * x + 1) / (x * x), 0); };
  /* 약한 힘: 세기는 전자기력과 같은 크기라고 두고 W 의 질량으로 줄인다(어림) */
  const weak = r => elec(r) * keep(r, MASS.W);
  const net = r => strong(r) - elec(r);                                    // 두 양성자에 걸리는 합(+ 끌림)
  let a = 3, b = 9; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (net(c) > 0) a = c; else b = c; }
  const CROSS = (a + b) / 2;
  const LY = 9.4607e15;
  const api = {HBARC, HBAR, CFM, MASS, reach, time, keep, boats, elec, grav, RATIO, RATIO_E, pot, strong, weak, net, CROSS, LY, ME, MP};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_13 = api;
})(typeof window !== 'undefined' ? window : globalThis);
