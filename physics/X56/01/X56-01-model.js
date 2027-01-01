/* X56-01 아인슈타인 계수와 레이저: 계산 모형. 브라우저(window.X56_01)와 Node 테스트(tests/X56-01-model.test.cjs)에서 같이 쓴다.
   1부: 두 칸(축퇴도 같음)의 원자와 열평형의 빛. f 는 조(10¹²) Hz, T 는 K, 빠르기는 모두 A 를 단위로(원자 100개가 평균 수명 1/A 동안 오르내린 수).
   2부: 속도식. p 는 퍼 올리는 빠르기(원자 하나, A 를 단위로), w 는 레이저 빛이 일으키는 빠르기, k 는 빨리 내려오는 칸의 빠르기(끝없이 크면 식이 간단해진다).
   한 번 왕복에 늘어나는 몫 = G × (위 − 아래), 잃는 몫 L. G = 50% 는 연습용으로 정한 값 */
(function (root) {
  'use strict';
  const {exp, log, PI, max, expm1} = Math;
  const H = 6.62607015e-34, KB = 1.380649e-23, CC = 299792458, EV = 1.602176634e-19, G = .5;
  const HK = H / KB * 1e12, x = (f, T) => HK * f / T;                       // hf/k_BT (f 는 조 Hz)
  const eV = f => H * f * 1e12 / EV;
  const ratio = (f, T) => exp(-x(f, T)), up = (f, T) => 1 / (exp(x(f, T)) + 1);   // N₂/N₁, N₂/(N₁+N₂)
  const occ = (f, T) => 1 / expm1(x(f, T));                                // 유도 방출 ÷ 자발 방출 = B u/A
  const AB = f => 8 * PI * H * (f * 1e12) ** 3 / CC ** 3 * 1e15;              // A/B, 10⁻¹⁵ J·s/m³
  const u = (f, T) => AB(f) * occ(f, T);                                     // 빛의 세기 u(f), 10⁻¹⁵ J·s/m³
  const planck = (f, T) => { const F = f * 1e12; return 8 * PI * F * F / CC ** 3 * (H * F / expm1(x(f, T))) * 1e15; };
  /* 위 칸의 비율이 w2, 빛이 n(= B u/A)일 때 세 화살표 */
  const lanes = (w2, n) => ({abs: 100 * (1 - w2) * n, spon: 100 * w2, stim: 100 * w2 * n});
  /* 원자의 비율은 그대로 두고 빛만 늘거나 주는 상자: dn/dt = N₂(1 + n) − N₁n */
  const level = w2 => w2 / (1 - 2 * w2), grow = (w2, n0, t) => level(w2) + (n0 - level(w2)) * exp(-(1 - 2 * w2) * t);
  const even = f => HK * f / log(2);                                         // 두 내려오기가 같아지는 온도
  /* 2부. 칸의 수 lv = 2, 3, 4. 다 자란 상태(빛이 자라기 전). 돌려주는 값은 [N₁, N₂, 그 밖…] 의 비율 */
  const fill = (lv, p) => (lv === 2 ? {lo: (1 + p) / (1 + 2 * p), up: p / (1 + 2 * p), base: 0} : lv === 3 ? {lo: 1 / (1 + p), up: p / (1 + p), base: 0} : {lo: 0, up: p / (1 + p), base: 1 / (1 + p)});
  const inv = (lv, p) => { const q = fill(lv, p); return q.up - q.lo; };
  const gain = (lv, p) => G * inv(lv, p);
  const hold = L => L / G;                                                   // 문턱에서의 위 − 아래
  const thr = (lv, L) => { const d = hold(L); return lv === 2 || d >= 1 ? Infinity : lv === 3 ? (1 + d) / (1 - d) : d / (1 - d); };
  /* 레이저 빛까지 비긴 상태: 문턱을 넘으면 위 − 아래가 hold(L) 에 묶인다. out 은 원자 하나가 1/A 동안 거울로 내보내는 광자 */
  const laser = (lv, p, L) => {
    if (!(p > thr(lv, L))) return {...fill(lv, p), d: inv(lv, p), out: 0, w: 0};
    const d = hold(L), q = lv === 3 ? {lo: (1 - d) / 2, up: (1 + d) / 2, base: 0} : {lo: 0, up: d, base: 1 - d}, out = p * (lv === 3 ? q.lo : q.base) - q.up;
    return {...q, d, out, w: out / d};
  };
  /* 속도식을 그대로 푼다(4차 룽게 쿠타). N 은 칸마다의 비율, 끝 칸은 빛 w. k 는 빠른 칸, c 는 거울 사이 빛이 바뀌는 빠르기, L 이 없으면 레이저 빛이 없다 */
  const rate = (lv, p, L, k, c) => N => {
    if (lv === 2) { const [a, b] = N, F = p * (a - b) - b; return [-F, F, 0]; }
    if (lv === 3) { const [a, b, d, w] = N, P = p * (a - d), S = L ? w * (b - a) : 0; return [b + S - P, k * d - b - S, P - k * d, L ? c * (G * (b - a) - L) * w + 1e-9 : 0]; }
    const [o, a, b, d, w] = N, P = p * (o - d), S = L ? w * (b - a) : 0; return [k * a - P, b + S - k * a, k * d - b - S, P - k * d, L ? c * (G * (b - a) - L) * w + 1e-9 : 0];
  };
  const solve = (lv, p, {L = 0, k = 200, c = 200, T = 30, h = .002, w = 1e-6, each} = {}) => {
    const f = rate(lv, p, L, k, c), add = (a, b, s) => a.map((v, i) => v + b[i] * s); let N = lv === 2 ? [1, 0, 0] : lv === 3 ? [1, 0, 0, w] : [1, 0, 0, 0, w];
    for (let i = 0, n = Math.round(T / h); i < n; i++) { const a = f(N), b = f(add(N, a, h / 2)), q = f(add(N, b, h / 2)), d = f(add(N, q, h)); N = N.map((v, j) => max(0, v + h / 6 * (a[j] + 2 * b[j] + 2 * q[j] + d[j]))); if (each) each((i + 1) * h, N); }
    return N;
  };
  const api = {H, KB, CC, G, HK, x, eV, ratio, up, occ, AB, u, planck, lanes, level, grow, even, fill, inv, gain, hold, thr, laser, rate, solve};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X56_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
