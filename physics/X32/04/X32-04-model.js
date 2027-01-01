/* X32-04 에너지 등분배와 비열: ① 온도에 따라 깨어나는 기체의 자유도 ② 아인슈타인 고체. 브라우저(window.X32_04)와 Node 테스트(tests/X32-04-model.test.cjs)에서 같이 쓴다.
   온도 막대의 값 i 는 눈금의 번호다: 10 → 12.5 → 15 → 20 … 으로 열 칸에 10배. 특성 온도는 한 칸의 에너지를 k 로 나눈 값(K).
   수소의 도는 몫은 보통 수소(홀수 칸 3 : 짝수 칸 1, 서로 바뀌지 않음)로 셈한다. 쪼개지거나 어는 것은 넣지 않았다 */
(function (root) {
  'use strict';
  const {exp, log, floor, max, min, pow, round} = Math;
  const R = 8.314, KB = .0861733;                                   // J/(mol·K), meV/K
  const STEP = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
  const tick = i => STEP[((i % 10) + 10) % 10] * pow(10, floor(i / 10) + 1);
  /* 번호 사이는 지수로 잇는다 */
  function temp(i) { const a = floor(i + 1e-9), q = i - a; return q < 1e-6 ? tick(a) : tick(a) * pow(tick(a + 1) / tick(a), q); }
  function index(T) { let a = -10; while (tick(a + 1) <= T * (1 + 1e-9)) a++; return a + log(T / tick(a)) / log(tick(a + 1) / tick(a)); }
  const GAS = [{n: '수소', rot: 85, vib: 6300, odd: .75}, {n: '질소', rot: 2.88, vib: 3390, odd: 1 / 3}];
  /* 진동자 하나의 비열 / k. x = 한 칸 ÷ kT */
  const osc = x => (x < 1e-4 ? 1 : x > 600 ? 0 : x * x * exp(-x) / (1 - exp(-x)) ** 2);
  const quanta = x => (x > 600 ? 0 : 1 / (exp(x) - 1));
  /* 짝수(또는 홀수) 칸만 오르내리는 아령의 비열 / k */
  function ladder(T, th, from) {
    let z = 0, a = 0, b = 0;
    for (let J = from; J < 400; J += 2) { const e = J * (J + 1) * th / T, w = (2 * J + 1) * exp(-e); z += w; a += w * e; b += w * e * e; if (e > 40) break; }
    return b / z - (a / z) ** 2;
  }
  const memo = {};
  function rot(T, gas) {
    const g = GAS[gas];
    if (T > 40 * g.rot) return 1;
    const k = gas + '|' + T.toPrecision(5);
    return k in memo ? memo[k] : (memo[k] = g.odd * ladder(T, g.rot, 1) + (1 - g.odd) * ladder(T, g.rot, 0));
  }
  const vib = (T, gas) => osc(GAS[gas].vib / T);
  const spin = (T, gas) => 2 * rot(T, gas), shake = (T, gas) => 2 * vib(T, gas);       // 깨어난 몫의 수(0~2)
  const awake = (T, gas) => 3 + spin(T, gas) + shake(T, gas);
  const cv = (T, gas) => awake(T, gas) * R / 2;
  /* 떨기 한 칸 이상에 있는 분자의 비율 */
  const excited = (T, gas) => exp(-GAS[gas].vib / T);
  /* 보통 수소의 Cp°(cal/(mol·K)): Woolley 등, J. Res. NBS 41 (1948), 표 4 */
  const H2 = [[20, 4.968], [30, 4.968], [40, 4.969], [50, 4.978], [60, 5.005], [80, 5.148], [100, 5.393], [120, 5.678], [150, 6.067], [200, 6.518], [250, 6.77], [300, 6.894], [400, 6.975], [500, 6.993], [700, 7.036], [1000, 7.219], [1500, 7.72], [2000, 8.195], [3000, 8.859]].map(([T, c]) => [T, c * 4.184 - R]);

  /* ── 고체 ── */
  const MAT = [{n: '납', th: 73, M: 207.2, rho: 11.34}, {n: '구리', th: 240, M: 63.55, rho: 8.96}, {n: '다이아몬드', th: 1320, M: 12.01, rho: 3.51}];
  const DP = 3 * R;                                                 // 뒬롱–프티 24.9
  const hw = mat => KB * MAT[mat].th, kT = T => KB * T;             // meV
  const ratio = (T, mat) => MAT[mat].th / T;
  const solid = (T, mat) => DP * osc(ratio(T, mat));
  /* 진동자 하나의 평균 에너지 ÷ ħω. u = kT/ħω */
  const mean = u => .5 + (u < 1e-3 ? 0 : quanta(1 / u));
  const side = mat => Math.cbrt(MAT[mat].M / MAT[mat].rho);         // 1몰 덩어리의 한 변(cm)
  /* 데바의 비열 / 3R */
  function debye(t) { if (t <= 0) return 0; const N = 200, a = min(1 / t, 60); let s = 0; for (let i = 0; i < N; i++) { const x = a * (i + .5) / N; s += x ** 4 * exp(-x) / (1 - exp(-x)) ** 2; } return 3 * t ** 3 * s * a / N; }
  /* 구리의 Cp(J/(mol·K)): Furukawa 등, NSRDS-NBS 18 (1968), 표 2 */
  const CU = [[5, .00943], [10, .0555], [15, .184], [20, .462], [25, .963], [30, 1.693], [35, 2.638], [40, 3.74], [50, 6.154], [60, 8.595], [80, 12.85], [100, 16.01], [150, 20.51]];
  /* 잰 값 사이를 잇는다(로그 눈금에서 곧게). 5 K 아래는 T³ */
  function copper(T) { if (T <= 5) return CU[0][1] * (T / 5) ** 3; let k = 0; while (k < CU.length - 2 && T > CU[k + 1][0]) k++; const [a, c] = CU[k], [b, d] = CU[k + 1]; return c * pow(d / c, log(T / a) / log(b / a)); }
  /* 늘 같은 난수 */
  const rnd = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233 + 1.7) * 43758.5453; return v - floor(v); };
  /* 열로 흔들리는 용수철 추(랑주뱅): 퍼진 정도 1, 진동수 w 인 자리와 빠르기를 미리 만들어 둔다 */
  function jitter(seed, w, N, dt, fr = .5) {
    let x = .3, v = 0, k = seed * 1000;
    const g = () => { k += 2; return Math.sqrt(-2 * log(max(1e-9, rnd(k, 1)))) * Math.cos(6.28318 * rnd(k, 2)); }, o = [], c = exp(-fr * dt), s = Math.sqrt(1 - c * c);
    for (let i = 0; i < N; i++) { v -= w * x * dt * w / 2; x += v * dt / 2; v = c * v + s * w * g(); x += v * dt / 2; v -= w * x * dt * w / 2; o.push([x, v / w]); }
    return o;
  }
  const api = {R, KB, DP, GAS, MAT, H2, CU, tick, temp, index, osc, quanta, ladder, rot, vib, spin, shake, awake, cv, excited, hw, kT, ratio, solid, mean, side, debye, copper, rnd, jitter, round};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X32_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
