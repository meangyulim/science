/* X11-03 환산 질량: 행성 때문에 흔들리는 별과 두 원자가 떨리는 분자의 계산 모형. 브라우저(window.X11_03)와 Node 테스트(tests/X11-03-model.test.cjs)에서 같이 쓴다.
   1부: 별의 질량은 태양과 같고 행성은 원을 돈다. mp 는 목성의 몇 배, a 는 둘 사이의 거리(AU), 우리는 궤도면 안에서 옆으로 본다
   2부: 질량 u(원자 질량 단위), 결합의 세기 k(N/m). 조화 진동으로 본다 */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, atan2, PI, abs} = Math;
  const reduced = (a, b) => a * b / (a + b);

  /* ── 1부 ── */
  const SUN = 1047.6;                                    // 태양의 질량 ÷ 목성의 질량
  const AU = 1.495979e11, YEAR = 3.15576e7, RSUN = 69.57; // m, s, 만 km
  /* T 주기(년), r1 별에서 도는 중심까지(만 km), v1 별의 속력(m/s), v2 행성의 속력(m/s), mu 환산 질량(목성의 배) */
  function pair(mp, a) {
    const T = sqrt(a ** 3 / (1 + mp / SUN)), q = mp / (SUN + mp), w = 2 * PI / (T * YEAR);
    return {T, q, r1: a * AU * q / 1e7, r2: a * AU * (1 - q) / 1e7, v1: w * a * AU * q, v2: w * a * AU * (1 - q), mu: reduced(mp, SUN)};
  }
  /* 찌그러진 궤도: e 는 이심률, M 은 평균 이각. 긴반지름을 1 로 본 거리 r 과 각 th */
  function kepler(e, M) {
    let E = M;
    for (let i = 0; i < 12; i++) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
    const x = cos(E) - e, y = sqrt(1 - e * e) * sin(E);
    return {r: 1 - e * cos(E), th: atan2(y, x), x, y};
  }
  /* 두 물체를 일정한 힘 F 로 서로 당기기: 다가가는 가속도와 간격이 d 만큼 줄어드는 시간 */
  const pull = (m1, m2, F, d) => { const a1 = F / m1, a2 = F / m2; return {a1, a2, a: a1 + a2, t: sqrt(2 * d / (a1 + a2))}; };

  /* ── 2부 ── */
  const UU = 1.66053907e-27, LIGHT = 2.99792458e10;      // kg, cm/s
  const K = sqrt(1 / UU) / (2 * PI) / 1e12;              // f[THz] = K √(k/μ)
  const freq = (k, mu) => K * sqrt(k / mu);
  const wave = f => f * 1e12 / LIGHT;                    // 흡수선 자리 cm⁻¹
  /* 늘어난 길이 x 일 때 두 원자의 자리 변화(왼쪽, 오른쪽). 도는 중심은 가만히 있다 */
  const split = (m1, m2, x) => [-x * m2 / (m1 + m2), x * m1 / (m1 + m2)];

  const api = {reduced, SUN, AU, YEAR, RSUN, pair, kepler, pull, K, freq, wave, split, near: (a, b, e) => abs(a - b) <= e};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X11_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
