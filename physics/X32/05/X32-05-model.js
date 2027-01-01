/* X32-05 이상 기체의 분배 함수: ① 열적 물질파의 크기 λ = h/√(2πmkT) 와 겹침 nλ³ ② 칸의 수 V/λ³ 에서 F 와 압력, 엔트로피. 브라우저(window.X32_05)와 Node 테스트(tests/X32-05-model.test.cjs)에서 같이 쓴다.
   온도와 밀도의 막대는 눈금의 번호다: 1 → 1.25 → 1.5 → 2 … 로 열 칸에 10배. 온도는 번호 0 이 10 K, 밀도는 번호 0 이 10¹⁸/m³ */
(function (root) {
  'use strict';
  const {PI, sqrt, log, exp, floor, pow, cbrt} = Math;
  const H = 6.62607e-34, K = 1.380649e-23, U = 1.66054e-27, NA = 6.02214e23, R = 8.314;
  const STEP = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
  const tick = i => STEP[((i % 10) + 10) % 10] * pow(10, floor(i / 10));
  const step = i => { const a = floor(i + 1e-9), q = i - a; return q < 1e-6 ? tick(a) : tick(a) * pow(tick(a + 1) / tick(a), q); };
  const back = v => { let a = floor(10 * Math.log10(v)) - 2; while (tick(a + 1) <= v * (1 + 1e-9)) a++; return a + log(v / tick(a)) / log(tick(a + 1) / tick(a)); };
  const temp = i => 10 * step(i), index = T => back(T / 10), dens = i => 1e18 * step(i), dindex = n => back(n / 1e18);
  const KIND = [{n: '질소', m: 28.0134 * U, T: 300, d: 2.5e25, s: '방 안의 공기'}, {n: '루비듐', m: 86.9092 * U, T: 2.5e-7, d: 2.5e19, s: '얼린 루비듐 기체'}, {n: '전자', m: 9.10938e-31, T: 300, d: 8.5e28, s: '구리 속 전자'}];
  const lamOf = (T, m) => H / sqrt(2 * PI * m * K * T);
  const lam = (T, k) => lamOf(T, KIND[k].m);
  const gap = n => 1 / cbrt(n);                                     // 이웃까지의 거리
  const over = (T, n, k) => n * lam(T, k) ** 3;
  /* 겹침이 1 이 되는 온도 */
  const touch = (n, k) => H * H * pow(n, 2 / 3) / (2 * PI * KIND[k].m * K);
  /* 운동량의 퍼짐이 s 인 물결들을 p = 0 부터 P 까지 더한 것(다 더하면 가운데가 1). x 에서의 높이 */
  function pile(x, s, P, N = 48) { let a = 0; for (let i = 0; i < N; i++) { const p = P * (i + .5) / N; a += exp(-p * p / (2 * s * s)) * Math.cos(p * x); } return a * P / N / (s * sqrt(PI / 2)); }
  /* ── 헬륨 1몰: V(L), T(K) ── */
  const HE = 4.002602 * U;
  const cells = (V, T, m = HE, N = NA) => V * 1e-3 / lamOf(T, m) ** 3 / N;     // 원자마다 돌아가는 칸 V/(Nλ³)
  const free = (V, T, m = HE) => -R * T * (log(cells(V, T, m)) + 1) / 1000;     // kJ. F = −kT ln(qᴺ/N!)
  const press = (V, T) => R * T / V;                                            // kPa
  const entropy = (V, T, m = HE) => R * (log(cells(V, T, m)) + 2.5);            // J/K
  /* 네온 1몰, 끓는점 27.2 K, 1기압. 0 K 부터 데우며 Q/T 를 더해 잰 값 96.40 J/K (Suzuki, Binghamton 대학 강의록) */
  const NEON = {T: 27.2, m: 20.1797 * U, got: 96.40};
  NEON.V = R * NEON.T / 101.325; NEON.q = cells(NEON.V, NEON.T, NEON.m); NEON.S = entropy(NEON.V, NEON.T, NEON.m);
  /* 표준 몰 엔트로피(1 bar, 298.15 K)의 표 값: NIST Chemistry WebBook */
  const NOBLE = [{n: '헬륨', M: 4.002602, S: 126.15}, {n: '네온', M: 20.1797, S: 146.33}, {n: '아르곤', M: 39.948, S: 154.84}];
  const counted = i => entropy(R * 298.15 / 100, 298.15, NOBLE[i].M * U);
  /* 속력 분포: u = v ÷ √(2kT/m). 껍질의 넓이 × 볼츠만 인자 */
  const maxwell = u => 4 / sqrt(PI) * u * u * exp(-u * u);
  const mix = R * log(2) * 2;                                       // 1몰씩의 다른 기체를 섞을 때 늘어나는 엔트로피
  const api = {H, K, U, NA, R, KIND, NEON, NOBLE, HE, tick, step, temp, index, dens, dindex, lamOf, lam, gap, over, touch, pile, cells, free, press, entropy, counted, maxwell, mix};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X32_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
