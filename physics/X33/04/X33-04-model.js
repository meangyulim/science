/* X33-04 광자 기체: ① 벽의 온도가 정하는 빛의 양과 압력(U = aVT⁴, P = U/3V) ② 열이 드나들지 않고 늘어나는 빛(VT³ 일정, T ∝ 1/a).
   브라우저(window.X33_04)와 Node 테스트(tests/X33-04-model.test.cjs)에서 같이 쓴다.
   ① 온도 K, 부피 L, 에너지 μJ, 압력 mPa ② 처음은 우주가 투명해진 때(3000 K), 길이가 늘어난 배수 a */
(function (root) {
  'use strict';
  const {PI, exp, log, pow, round, floor, max, min} = Math;
  const SIG = 5.670374419e-8, CC = 299792458, KB = 1.380649e-23, H = 6.62607015e-34, WIEN = 2897.771955, Z3 = 1.2020569;
  const A = 4 * SIG / CC;                                           // J/(m³ K⁴)
  /* ── 1. 빛으로 찬 상자 ── */
  const dens = T => A * T ** 4 * 1e3;                               // μJ/L
  const press = T => A * T ** 4 / 3 * 1e3;                          // mPa
  const energy = (T, V) => dens(T) * V;                             // μJ
  const NC = 16 * PI * Z3 * (KB / (H * CC)) ** 3;                   // 1 m³, 1 K³ 마다 광자 수
  const count = (T, V) => NC * T ** 3 * V * 1e-3;                   // V 는 L
  const heat = (U, k) => U * (k - 1) * 4 / 3;                       // 온도를 그대로 두고 부피를 k 배로 늘릴 때 벽이 주는 에너지
  const entropy = (U, T) => 4 * U / (3 * T);
  /* 태양 한가운데: 1500만 K, 전체 압력 2.65×10¹⁶ Pa. 밀도를 그대로 두고 온도만 바꾼다 */
  const SUN = {T: 1.5e7, P: 2.65e16}, lightP = T => A * T ** 4 / 3, gasP = T => SUN.P * T / SUN.T, share = T => lightP(T) / gasP(T);
  const tie = SUN.T * pow(1 / share(SUN.T), 1 / 3);                 // 두 압력이 같아지는 온도
  /* ── 2. 늘어나는 빛 ── */
  const T0 = 3000, AS = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 1100], KM = AS.length - 1;
  const grow = k => { k = max(0, min(KM, k)); const i = min(KM - 1, floor(k)); return exp(log(AS[i]) + (log(AS[i + 1]) - log(AS[i])) * (k - i)); };
  const temp = a => T0 / a, peak = T => WIEN / T;                   // K, μm
  const many = a => NC * temp(a) ** 3 * a ** 3 * 1e-6;              // 처음에 1 cm³ 였던 곳의 광자 수
  const gasT = (a, g) => T0 * pow(a, -3 * (g - 1));                 // TV^{γ−1} 일정
  /* 광자의 수를 x = hf/kT 로 나눈 것: x²/(eˣ − 1). q 째 광자의 x */
  const spec = x => (x < 1e-6 ? x : x * x / (exp(x) - 1)), SUM = [0];
  for (let i = 0; i < 1500; i++) SUM.push(SUM[i] + spec((i + .5) / 100));
  const pick = q => { const v = q * SUM[1500]; let a = 0, b = 1500; while (b - a > 1) { const c = (a + b) >> 1; if (SUM[c] <= v) a = c; else b = c; } return (a + (v - SUM[a]) / (SUM[b] - SUM[a])) / 100; };
  const api = {A, NC, Z3, dens, press, energy, count, heat, entropy, SUN, lightP, gasP, share, tie, T0, AS, KM, grow, temp, peak, many, gasT, spec, pick};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X33_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
