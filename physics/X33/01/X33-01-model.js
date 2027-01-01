/* X33-01 페르미 분포와 보스 분포: ① 한 칸의 평균 채움 n̄ = 1/(e^{(ε−μ)/kT} ± 1) ② 고른 상자에 든 루비듐-87(서로 밀지 않는 보손)이 바닥 칸에 몰리는 비율. 브라우저(window.X33_01)와 Node 테스트(tests/X33-01-model.test.cjs)에서 같이 쓴다.
   kind 0 페르미온, 1 보손, 2 고전 입자. 에너지는 meV, ②의 온도는 nK, 밀도 d 는 1 cm³에 10¹³개가 하나 */
(function (root) {
  'use strict';
  const {PI, sqrt, log, exp, pow, max, min} = Math;
  const H = 6.62607e-34, K = 1.380649e-23, U = 1.66054e-27, KM = .0861733;        // KM: 볼츠만 상수(meV/K)
  /* ── ① ── */
  const LOW = 20;                                                   // 보손과 고전 입자는 μ 보다 이만큼 위의 칸부터 본다
  const fill = (x, k) => (k === 0 ? 1 / (exp(x) + 1) : k === 1 ? 1 / (exp(x) - 1) : exp(-x));
  const gapE = (e, k) => (k === 0 ? e : max(LOW, e));
  const mean = (e, T, k) => fill(gapE(e, k) / (KM * T), k);
  /* 알갱이 둘을 칸 셋에: [첫째의 칸, 둘째의 칸] */
  const ROWS = [[0, 0], [1, 1], [2, 2], [0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]];
  const ways = k => ROWS.filter(([a, b]) => (k === 2 ? true : k === 1 ? a <= b : a < b));
  const meet = k => { const W = ways(k); return W.filter(([a, b]) => a === b).length / W.length; };
  /* 한 칸에 n 개가 있을 가중치 w^n 에서 평균 */
  const ledger = (w, N) => { let Z = 0, S = 0; for (let n = 0; n <= N; n++) { Z += w ** n; S += n * w ** n; } return S / Z; };
  /* 칸 두 개(0, ε)에 보손 둘: 위 칸에 0, 1, 2개 있을 확률 */
  const pair = w => { const Z = 1 + w + w * w; return [1 / Z, w / Z, w * w / Z]; };
  /* ── ② ── */
  const RB = 86.9092 * U, Z32 = 2.6123753;
  const lam = T => H / sqrt(2 * PI * RB * K * T * 1e-9);            // m
  const room = T => Z32 / lam(T) ** 3 / 1e19;                       // 위 칸들의 정원(1 cm³에 10¹³개)
  const crit = d => H * H / (2 * PI * RB * K) * pow(d * 1e19 / Z32, 2 / 3) * 1e9;     // 몰리기 시작하는 온도(nK)
  const ground = (T, d) => max(0, 1 - pow(T / crit(d), 1.5));
  /* g_{3/2}(e^{−a}) */
  const poly = a => { if (a < .8) return -3.5449077 * sqrt(a) + Z32 + 1.4603545 * a - .1039432 * a * a + .0042475 * a ** 3; let s = 0; for (let l = 1; l < 40; l++) s += exp(-a * l) / pow(l, 1.5); return s; };
  /* t = T/T_c 일 때 a = −μ/kT. 몰린 뒤에는 0 */
  const depth = t => { if (t <= 1) return 0; const g = Z32 / pow(t, 1.5); let a = 0, b = 20; for (let i = 0; i < 46; i++) { const c = (a + b) / 2; if (poly(c) > g) a = c; else b = c; } return (a + b) / 2; };
  /* 위 칸에 있는 입자의 에너지(kT 단위)를 아래에서 u 째로. 표는 a 마다 한 번 */
  const TAB = new Map();
  const table = a => { const k = Math.round(a * 200); if (TAB.has(k)) return TAB.get(k); const q = k / 200, N = 180, L = [0]; for (let i = 0; i < N; i++) { const s = 4 * (i + .5) / N; L.push(L[i] + s * s / (exp(min(60, s * s + q)) - 1 || 1e-9)); } if (TAB.size > 900) TAB.clear(); TAB.set(k, L); return L; };
  const energy = (u, a) => { const L = table(a), N = L.length - 1, v = u * L[N]; let p = 0, q = N; while (q - p > 1) { const c = (p + q) >> 1; if (L[c] <= v) p = c; else q = c; } const s = 4 * (p + (v - L[p]) / (L[q] - L[p] || 1)) / N; return s * s; };
  /* 한 변 L(m) 상자에서 바닥 칸과 바로 위 칸의 차이(nK) */
  const gap = L => 3 * H * H / (8 * RB * L * L) / K * 1e9;
  const api = {KM, LOW, Z32, RB, fill, gapE, mean, ROWS, ways, meet, ledger, pair, lam, room, crit, ground, poly, depth, energy, gap};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X33_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
