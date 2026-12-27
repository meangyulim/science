/* E15-01 전자기 유도: 코일에 넣는 자석, 구리 관 속을 떨어지는 자석. 브라우저(window.E15_01)와 Node 테스트(tests/E15-01-model.test.cjs)에서 같이 쓴다.
   코일: 자석의 자리 x 는 cm(0 이 코일 한가운데), 자기선속은 mWb, 속력은 m/s, 전압은 V. 회로의 저항 100 Ω.
   관: 10 g 자석, g = 10 m/s², 관의 길이 1 m. 막는 힘 = k × 속력, k 는 전기 전도도와 자기장의 제곱에 비례(구리, 0.4 T 에서 1 N·s/m 로 정한 모형) */
(function (root) {
  'use strict';
  const FMAX = .2, STEEP = 4, W = FMAX * 1.5 * 1.25 ** -2.5 / STEEP * 100, OHM = 100;       // 가장 가파른 곳에서 1 m 에 4 mWb
  const flux = x => FMAX * (1 + (x / W) ** 2) ** -1.5;                                           // 코일 한 바퀴를 지나는 자기선속
  const slope = x => -3 * FMAX / W * (x / W) * (1 + (x / W) ** 2) ** -2.5;                       // mWb/cm
  const rate = v => STEEP * v;                                                                  // 가장 빠르게 변할 때의 mWb/s
  const volt = (N, v) => N * rate(v) / 1000;                                                    // V = N ΔΦ/Δt
  const amp = V => V / OHM * 1000;                                                              // mA
  const emf = (N, x, vx) => N * slope(x) * vx * 100 / 1000;                                     // 지금 자리와 속도(m/s, 오른쪽이 +)에서. 들어갈 때 +
  /* 관 */
  const G = 10, MASS = .01, WEIGHT = MASS * G * 1000, COND = [0, .63, 1], NAME = ['유리', '알루미늄', '구리'];
  const drag = (mat, B) => COND[mat] * (B / .4) ** 2;                                           // k, N·s/m
  const hold = (mat, B) => drag(mat, B) * .1 * 1000;                                            // 10 cm/s 로 떨어질 때 막는 힘, mN
  const term = (mat, B) => (COND[mat] ? MASS * G / drag(mat, B) : Infinity);                    // 무게와 같아지는 속력, m/s
  const speed = (u, t) => (u === Infinity ? G * t : u * (1 - Math.exp(-G * t / u)));
  const fallen = (u, t) => (u === Infinity ? G * t * t / 2 : u * t - u * u / G * (1 - Math.exp(-G * t / u)));
  const time = (u, L = 1) => { let a = 0, b = 60; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (fallen(u, c) < L) a = c; else b = c; } return a; };
  const out = (mat, B) => { const u = term(mat, B); return speed(u, time(u)); };                 // 관을 빠져나올 때의 속력, m/s
  const heat = (mat, B) => MASS * G * 1000 - MASS * out(mat, B) ** 2 / 2 * 1000;                 // 1 m 내려오는 동안 관에 생긴 열, mJ
  const api = {FMAX, STEEP, W, flux, slope, rate, volt, amp, emf, WEIGHT, COND, NAME, drag, hold, term, speed, fallen, time, out, heat};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E15_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
