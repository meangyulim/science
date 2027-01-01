/* X33-02 페르미 에너지: ① 금속 속 자유 전자(전자의 바다) ② 식은 별(백색 왜성)의 계산 모형.
   브라우저(window.X33_02)와 Node 테스트(tests/X33-02-model.test.cjs)에서 같이 쓴다.
   ① 전자끼리, 전자와 원자 사이의 힘을 무시한 자유 전자 모형. 밀도 n 은 10²⁸개/m³, 에너지 eV, 온도 K
   ② 온도 0, 돌지 않음, 전자 하나에 핵자 둘(탄소 · 산소), 뉴턴 중력. 질량은 태양, 반지름은 지구를 1 로 본다 */
(function (root) {
  'use strict';
  const {PI, sqrt, cbrt, exp, asinh, min, max, floor} = Math;
  const HB = 1.054571817e-34, ME = 9.1093837e-31, MN = 1.67492750e-27, KB = 1.380649e-23, Q = 1.602176634e-19, CC = 299792458, G = 6.6743e-11, MU = 1.66053907e-27;
  const SUN = 1.98847e30, RSUN = 6.957e8, EARTH = 6.371e6;

  /* ── 1. 전자의 바다 ── */
  const kF = n => cbrt(3 * PI * PI * n * 1e28) * 1e-9;               // 공의 반지름 nm⁻¹
  const EF = n => (HB * kF(n) * 1e9) ** 2 / (2 * ME) / Q;            // 맨 위 전자의 에너지 eV
  const vF = n => HB * kF(n) * 1e9 / ME / 1000;                      // 맨 위 전자의 빠르기 km/s
  const TF = n => EF(n) * Q / KB;                                    // 그 에너지에 맞는 온도 K
  const kT = T => KB * T / Q;                                        // eV
  const mean = n => .6 * EF(n);                                      // 절대 영도의 평균 에너지 eV
  const mu = (n, T) => EF(n) * (1 - PI * PI / 12 * (kT(T) / EF(n)) ** 2);
  const fill = (E, n, T) => (T < 1 ? (E <= EF(n) ? 1 : 0) : 1 / (exp(max(-600, min(600, (E - mu(n, T)) / kT(T)))) + 1));
  const share = (n, T) => PI * PI / 3 * kT(T) / EF(n);               // 전자의 비열 ÷ 보통 기체의 비열(3/2 k)
  /* 얇은 막에 갇혀 평면으로만 움직이는 전자: 밀도(개/m²)에 비례 */
  const flat = n2 => PI * HB * HB * n2 / ME / Q;
  /* 운동량의 격자점: 가운데에서 가까운 차례. 셋째까지가 자리, 넷째가 거리의 제곱 */
  const grid = R => { const L = [], z = floor(R); for (let a = -z; a <= z; a++) for (let b = -z; b <= z; b++) for (let c = -z; c <= z; c++) { const d = a * a + b * b + c * c; if (d <= R * R) L.push([a, b, c, d]); } return L.sort((p, q) => p[3] - q[3]); };

  /* ── 2. 식은 별 ── x = (맨 위 전자의 운동량)/(mc), y = √(1 + x²) */
  const KC = ME * CC / HB, A = ME * CC * CC * KC ** 3 / (24 * PI * PI);          // 압력의 단위 Pa
  const press = x => A * (x < .02 ? 1.6 * x ** 5 : x * (2 * x * x - 3) * sqrt(1 + x * x) + 3 * asinh(x));
  const dens = x => (KC * x) ** 3 / (3 * PI * PI);                                // 전자의 밀도 /m³
  const speed = x => x / sqrt(1 + x * x);                                         // 빛의 속력의 몇 배
  const B = 2 * MU * KC ** 3 / (3 * PI * PI);                                     // 물질의 밀도 = B x³
  /* 가운데의 y 를 정하고 바깥으로 적분한다: dy/dr = −GmB/(8Ar²), dm/dr = 4πr²Bx³ */
  const AL = sqrt(2 * A / (PI * G)) / B, MS = 4 * PI * B * AL ** 3;
  const star = y0 => {
    const h = .012 / sqrt(y0), F = (r, y, m) => { const x = y > 1 ? sqrt(y * y - 1) : 0; return [r ? -m / (r * r) : 0, r * r * x ** 3]; };
    let r = 1e-6, y = y0, m = 0;
    for (let i = 0; i < 40000; i++) {
      const a = F(r, y, m), b = F(r + h / 2, y + a[0] * h / 2, m + a[1] * h / 2), c = F(r + h / 2, y + b[0] * h / 2, m + b[1] * h / 2), d = F(r + h, y + c[0] * h, m + c[1] * h);
      const Y = y + h * (a[0] + 2 * b[0] + 2 * c[0] + d[0]) / 6;
      if (Y <= 1) { r += (y - 1) / (m / (r * r)); break; }
      y = Y; m += h * (a[1] + 2 * b[1] + 2 * c[1] + d[1]) / 6; r += h;
    }
    return {M: m * MS / SUN, R: r * AL / EARTH, x: sqrt(y0 * y0 - 1)};
  };
  const TAB = Array.from({length: 74}, (_, i) => star(1 + 10 ** (-1.9 + i * .07)));
  const MCH = 2.01824 * MS / SUN;                                                // 전자가 모두 빛만큼 빠를 때의 질량
  /* 질량 M 인 별: 반지름(지구 1), 가운데의 x. 한계를 넘으면 0 */
  const dwarf = M => {
    const L = TAB[TAB.length - 1];
    if (M >= MCH) return {R: 0, x: 1e3};
    if (M >= L.M) { const k = (MCH - M) / (MCH - L.M); return {R: L.R * sqrt(k), x: L.x / sqrt(k)}; }
    if (M <= TAB[0].M) { const k = M / TAB[0].M; return {R: TAB[0].R / cbrt(k), x: TAB[0].x * k ** (2 / 3)}; }
    let i = 1; while (TAB[i].M < M) i++;
    const a = TAB[i - 1], b = TAB[i], k = (M - a.M) / (b.M - a.M);
    return {R: a.R + (b.R - a.R) * k, x: a.x * (b.x / a.x) ** k};
  };
  const radius = M => dwarf(M).R;
  const ne = M => min(999, dens(dwarf(M).x) / 1e36);                              // 가운데의 전자 밀도 10³⁶개/m³
  const beta = M => speed(dwarf(M).x);
  /* 별을 통째로 s 배로 키우거나 줄였을 때, 가운데에서 버티는 압력과 눌러 오는 압력(지금의 압력을 1 로) */
  const hold = (M, s) => { const x = dwarf(M).x; return press(x / s) / press(x); };
  const weigh = s => s ** -4;
  /* 전자가 빛보다 훨씬 느릴 때의 식 R ∝ M^(−1/3)/(m μ^(5/3)). 중성자가 버틴다면 m 은 1839배, 입자 하나에 핵자 하나다 */
  const slow = M => TAB[0].R * cbrt(TAB[0].M / M);                                 // 지구 1
  const neutron = M => slow(M) * EARTH / 1000 * ME / MN * 2 ** (5 / 3);           // km
  const REAL = [['프로키온 B', .592, .01232], ['에리다누스자리 40 B', .573, .01308], ['시리우스 B', 1.018, .008098], ['스타인 2051 B', .675, .0114]].map(([n, M, R]) => ({n, M, R: R * RSUN / EARTH}));
  const api = {HB, ME, KB, Q, kF, EF, vF, TF, kT, mean, mu, fill, share, flat, grid, press, dens, speed, star, MCH, dwarf, radius, ne, beta, hold, weigh, slow, neutron, REAL, SUN, RSUN, EARTH, G, B};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X33_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
