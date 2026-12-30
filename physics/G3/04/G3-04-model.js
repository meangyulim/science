/* G3-04 마이컬슨 간섭계: 거울을 옮긴 거리와 지나간 무늬의 수, 공기를 뺀 유리관, 중력파 검출기의 계산 모형. 브라우저(window.G3_04)와 Node 테스트(tests/G3-04-model.test.cjs)에서 같이 쓴다.
   거울을 옮긴 거리 d 는 μm, 파장은 nm. 중력파의 세기 h 는 10⁻²¹ 을 1 로, 팔의 길이 L 은 km, 두 팔의 길이 차 hL 은 10⁻¹⁸ m 를 1 로 센다 */
(function (root) {
  'use strict';
  const {PI, cos, abs, exp, max} = Math, HAIR = 80, FOIL = 15, PROTON = 1700, LASER = 1064;      // 머리카락 · 포일 μm, 양성자 지름 10⁻¹⁸ m, 검출기의 레이저 nm
  const path = d => 2 * d;                                                 // 왕복해서 두 배
  const count = (d, lam) => path(d) * 1000 / lam;                          // 지나간 무늬의 수
  const moved = (N, lam) => N * lam / 2000;                                // 무늬 N 개가 지나가는 동안 거울이 옮긴 거리(μm)
  const center = N => cos(PI * N) ** 2;                                    // 스크린 한가운데의 밝기
  const RING = 3.4;
  const ring = (N, r) => cos(PI * (N - RING * r * r)) ** 2;                // 가운데에서 r(0~1) 떨어진 곳의 밝기. N 이 늘면 고리가 바깥으로 밀려난다
  /* 길이 len(m)인 유리관의 공기를 뺄 때 */
  const AIR = 1.00027;
  const airCount = (n, len, lam) => 2 * (n - 1) * len / (lam * 1e-9);
  const airIndex = (N, len, lam) => 1 + N * lam * 1e-9 / (2 * len);
  /* ── 중력파 ── */
  const stretch = (L, h) => L * h;                                         // 10⁻²¹ × 10³ m = 10⁻¹⁸ m
  const shift = (L, h, n) => n * stretch(L, h) * 1e-18 / (LASER * 1e-9) * 1e9;   // 빛이 어긋난 정도(10⁻⁹ 파장)
  const travel = (L, n) => L * n;                                          // 팔 속에서 빛이 달린 길(km)
  /* 두 블랙홀이 합쳐질 때의 떨림: 가장 간단한(뉴턴) 식. 질량은 두 블랙홀의 처프 질량 30 태양 질량, 합쳐지기까지 남은 시간 tau 초 */
  const TM = 30 * 4.925491e-6, TOP = 250;
  const freq = tau => (5 / (256 * tau)) ** .375 * TM ** -.625 / PI;
  const tEnd = 5 / 256 * (TOP * PI * TM ** .625) ** (-8 / 3);              // 250 Hz 에 닿는 때
  const turn = tau => -((5 * TM) ** -.625) * tau ** .625;                  // 합쳐지기 tau 초 전에 두 블랙홀이 돌아간 각(라디안)
  function chirp(t) {                                                      // t = 0 에 가장 세다. 가장 셀 때를 1 로
    if (t <= 0) { const tau = tEnd - t, ph = 2 * (turn(tau) - turn(tEnd)); return (freq(tau) / TOP) ** (2 / 3) * cos(ph); }
    return exp(-t / .004) * cos(2 * PI * TOP * t);
  }
  const api = {HAIR, FOIL, PROTON, LASER, AIR, RING, path, count, moved, center, ring, airCount, airIndex, stretch, shift, travel, freq, tEnd, turn, chirp};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
