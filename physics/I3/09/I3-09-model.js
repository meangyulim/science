/* I3-09 상대론적 운동량과 에너지: 전자 가속(베르토치 1964)과 에너지 삼각형의 계산 모형. 브라우저(window.I3_09)와 Node 테스트(tests/I3-09-model.test.cjs)에서 같이 쓴다.
   에너지는 MeV, 운동량은 MeV/c, 속력은 빛의 속력을 1 로 잰 값 */
(function (root) {
  'use strict';
  const C = 299792458, ME = .511, MP = 938.3;                   // 멈춘 전자와 양성자의 에너지 mc²
  const REST = [0, ME, MP];                                     // 광자, 전자, 양성자
  const TRACK = 8.4;                                            // 베르토치 실험에서 전자가 난 거리(m)
  /* 베르토치가 잰 값: [운동 에너지 MeV, (속력/c)²] */
  const DATA = [[.5, .752], [1, .828], [1.5, .922], [4.5, .974], [15, 1]];
  /* ── 운동 에너지 K 를 준 입자 ── */
  const gam = (K, m = ME) => 1 + K / m;
  const mom = (K, m = ME) => Math.sqrt(K * (K + 2 * m));        // E² = (pc)² + (mc²)² 에서
  const beta = (K, m = ME) => mom(K, m) / (K + m);
  const newton = (K, m = ME) => Math.sqrt(2 * K / m);           // ½mv² = K
  const flight = b => TRACK / (b * C) * 1e9;                    // 8.4 m 를 가는 시간(ns)
  /* 운동량 q 는 mc 의 몇 배인지로 잰다 */
  const betaP = q => q / Math.sqrt(1 + q * q), gamP = q => Math.sqrt(1 + q * q);
  /* 같은 힘으로 조금씩 밀 때 한 일: 속력 × 늘어난 운동량을 n 조각으로 나눠 더한다(mc² 의 몇 배) */
  function strips(q, n) {
    const d = q / n, a = [];
    let sum = 0;
    for (let i = 0; i < n; i++) { const b = betaP((i + .5) * d); sum += b * d; a.push([i * d, d, b, sum]); }
    return a;
  }
  const easy = g => 1 / g ** 3;                                 // 앞으로 밀 때 빨라지는 정도(멈췄을 때 = 1)
  /* ── 에너지 삼각형: 가로 pc, 세로 mc², 빗변 E ── */
  const total = (p, m) => Math.hypot(p, m);
  const kin = (p, m) => (p ? p * p / (total(p, m) + m) : 0);
  const speed = (p, m) => (p || m ? p / total(p, m) : 0);       // v/c = pc/E
  /* 빛과 1초 동안 겨루면 뒤지는 거리(m): 1 − v/c = 1/(γ²(1 + v/c)) */
  const behind = g => C / (g * g * (1 + Math.sqrt(1 - 1 / (g * g))));
  const PAIR = 2 * ME;                                          // 전자와 양전자를 만드는 데 드는 에너지
  const api = {C, ME, MP, REST, TRACK, DATA, gam, mom, beta, newton, flight, betaP, gamP, strips, easy, total, kin, speed, behind, PAIR};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.I3_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
