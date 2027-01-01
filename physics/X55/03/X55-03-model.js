/* X55-03 변분 원리: 고른 모양의 평균 에너지(운동 + 위치)와 진짜 바닥 에너지, 헬륨의 보이는 전하.
   1부는 전자 하나: 길이 nm, 에너지 eV. 골짜기 0 용수철(ħω = 1 eV), 1 상자(너비 1 nm), 2 비탈(벽 오른쪽으로 1 nm 마다 1 eV)
   모양 0 종, 1 세모. 2부의 길이는 보어 반지름, 에너지는 eV */
(function (root) {
  'use strict';
  const {sqrt, exp, PI, abs, min, max} = Math;
  const HBAR = 1.054571817e-34, ME = 9.1093837e-31, QE = 1.602176634e-19;
  const H = HBAR * HBAR / ME / QE * 1e18;               // ħ²/m = 0.0762 eV·nm²
  const HW = 1, A0 = sqrt(H / HW), BOX = 1, F = 1, C = BOX / 2;
  const add = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
  const erf = x => { let t = x, s = x; for (let n = 1; n < 200 && abs(t) > 1e-17 * abs(s); n++) { t *= 2 * x * x / (2 * n + 1); s += t; } return 2 / sqrt(PI) * exp(-x * x) * s; };
  const V = (pot, x) => (pot === 0 ? .5 * HW * (x / A0) ** 2 : pot === 1 ? (abs(x) <= C ? 0 : Infinity) : x >= 0 ? F * x : Infinity);
  /* 진짜 바닥 에너지. 비탈은 에어리 함수의 첫 0 */
  const AIRY = 2.338107410459767;
  const TRUE = [HW / 2, PI * PI * H / 2 / BOX ** 2, AIRY * (H * F * F / 2) ** (1 / 3)];
  /* 세모의 밑변 절반: 용수철과 비탈에서는 종 모양과 퍼진 정도(평균 자리)가 같게 잡는다 */
  const half = (pot, w) => (pot === 0 ? sqrt(5) * w : pot === 1 ? min(sqrt(5) * w, C) : 2 * w / sqrt(PI));
  /* 고른 모양 (넓이를 1로 맞추기 전)과 그 기울기, 있는 범위 */
  const shape = (pot, sh, w) => {
    if (sh) { const h = half(pot, w), c = pot === 2 ? h : 0; return {a: c - h, b: c + h, mid: c, f: x => max(0, 1 - abs(x - c) / h), d: x => (abs(x - c) >= h ? 0 : x < c ? 1 / h : -1 / h)}; }
    if (pot === 2) return {a: 0, b: 9 * w, mid: w, f: x => (x > 0 ? x * exp(-x * x / 2 / w / w) : 0), d: x => (x > 0 ? (1 - x * x / w / w) * exp(-x * x / 2 / w / w) : 0)};
    const q = pot === 1 ? exp(-C * C / 2 / w / w) : 0, L = pot === 1 ? C : 9 * w;
    return {a: -L, b: L, mid: 0, f: x => (abs(x) < L ? exp(-x * x / 2 / w / w) - q : 0), d: x => (abs(x) < L ? -x / w / w * exp(-x * x / 2 / w / w) : 0)};
  };
  /* 식으로 셈한 평균 운동, 위치, 합 */
  const mean = (pot, sh, w) => {
    let K, U;
    if (sh) { const h = half(pot, w); K = 1.5 * H / h / h; U = pot === 0 ? HW * h * h / 20 / A0 / A0 : pot === 1 ? 0 : F * h; }
    else if (pot === 0) { K = H / 4 / w / w; U = HW * w * w / 4 / A0 / A0; }
    else if (pot === 2) { K = .75 * H / w / w; U = F * 2 * w / sqrt(PI); }
    else { const q = exp(-C * C / 2 / w / w), i2 = w * sqrt(PI) * erf(C / w), i1 = w * sqrt(2 * PI) * erf(C / w / sqrt(2)); K = H / 2 * (i2 / 2 - C * q * q) / w / w / (i2 - 2 * q * i1 + 2 * C * q * q); U = 0; }
    return {K, U, E: K + U};
  };
  /* 모양의 제곱의 넓이 (이 값의 제곱근으로 나누면 확률의 넓이가 1) */
  const area = (pot, sh, w) => {
    if (sh) return 2 * half(pot, w) / 3;
    if (pot === 2) return sqrt(PI) * w ** 3 / 4;
    const q = pot === 1 ? exp(-C * C / 2 / w / w) : 0;
    return pot === 0 ? sqrt(PI) * w : w * sqrt(PI) * erf(C / w) - 2 * q * w * sqrt(2 * PI) * erf(C / w / sqrt(2)) + 2 * C * q * q;
  };
  /* 진짜 바닥 상태의 모양 (넓이 1): 비탈은 벽에서 출발해 작은 걸음으로 잇는다 */
  const SLOPE = (() => { const h = .002, n = 950, k = 2 * h * h / H, P = [0, h]; for (let i = 1; i < n; i++) P.push(max(0, 2 * P[i] - P[i - 1] + k * (F * i * h - TRUE[2]) * P[i])); const s = sqrt(P.reduce((a, v) => a + v * v * h, 0)); let z = P.findIndex((v, i) => i > 700 && v > P[i - 1]); if (z < 0) z = n; return {h, P: P.map((v, i) => (i >= z ? 0 : v / s))}; })();
  const real = (pot, x) => { if (pot === 0) return phi(0, x / A0) / sqrt(A0); if (pot === 1) return abs(x) < C ? sqrt(2 / BOX) * Math.cos(PI * x / BOX) : 0; const i = x / SLOPE.h, k = Math.floor(i); return x <= 0 || k + 1 >= SLOPE.P.length ? 0 : SLOPE.P[k] + (SLOPE.P[k + 1] - SLOPE.P[k]) * (i - k); };
  /* 같은 값을 모양에서 바로 더해 얻는다 */
  const tally = (pot, sh, w) => {
    const q = shape(pot, sh, w), P = [[q.a, q.mid], [q.mid, q.b]], I = f => P.reduce((s, [a, b]) => s + add(f, a + 1e-12, b - 1e-12, 4000), 0);
    const n = I(x => q.f(x) ** 2), K = H / 2 * I(x => q.d(x) ** 2) / n, U = pot === 1 ? 0 : I(x => V(pot, x) * q.f(x) ** 2) / n;
    return {K, U, E: K + U, n};
  };
  const low = (f, a, b) => { const g = (sqrt(5) - 1) / 2; for (let i = 0; i < 90; i++) { const c = b - g * (b - a), d = a + g * (b - a); if (f(c) < f(d)) b = d; else a = c; } return (a + b) / 2; };
  const BEST = [0, 1, 2].map(p => [0, 1].map(h => { const w = low(v => mean(p, h, v).E, .08, p === 1 && h ? C / sqrt(5) : 1.2); return {w, E: mean(p, h, w).E}; }));
  /* 용수철의 진짜 상태 n 이 고른 모양에 섞인 몫 |cₙ|² (ξ = x / a) */
  const phi = (n, x) => { let a = 0, b = PI ** -.25 * exp(-x * x / 2); for (let i = 0; i < n; i++) { const c = sqrt(2 / (i + 1)) * x * b - sqrt(i / (i + 1)) * a; a = b; b = c; } return b; };
  const share = (n, sh, w) => { const q = shape(0, sh, w), L = min(q.b, 12 * A0), N = add(x => q.f(x) ** 2, 0, q.b, 2000) * 2; return n % 2 ? 0 : (2 * add(x => q.f(x) * phi(n, x / A0), 0, L, 2000)) ** 2 / A0 / N; };
  /* 종 모양이면 몫을 식으로: z = w / a */
  const shareBell = (n, w) => { if (n % 2) return 0; const z = w / A0, t = ((z * z - 1) / (z * z + 1)) ** 2; let c = 2 * z / (1 + z * z); for (let k = 1; k <= n / 2; k++) c *= (2 * k - 1) / (2 * k) * t; return c; };

  /* ── 헬륨 ── */
  const HA = 27.2114, ION = [24.587, 54.418], REAL = -(ION[0] + ION[1]);
  /* 핵 N, 전자 둘이 저마다 보이는 전하 Z 의 1s 모양: 운동, 핵이 당김, 서로 밀침 */
  const atom = (Z, N = 2) => ({K: HA * Z * Z, A: -2 * N * Z * HA, R: .625 * Z * HA});
  const energy = (Z, rep = 1, N = 2) => { const q = atom(Z, N); return q.K + q.A + (rep ? q.R : 0); };
  const bestZ = (rep = 1, N = 2) => N - (rep ? 5 / 16 : 0);
  const P = (r, Z) => 4 * Z ** 3 * r * r * exp(-2 * Z * r);
  const inner = (r, Z) => 1 - exp(-2 * Z * r) * (1 + 2 * Z * r + 2 * Z * Z * r * r);   // 반지름 r 안에 든 다른 전자의 몫
  const seen = (r, Z) => 2 - inner(r, Z);
  /* 1/r₁₂ 의 평균을 껍질끼리 더해 얻는다 (단위 1/a₀) */
  const push = Z => { const L = 14 / Z; return add(r => P(r, Z) * (r > 0 ? inner(r, Z) / r : 0), 0, L, 4000) * 2; };
  /* 서로 피하는 모양 e^(-Z(r₁+r₂))(1 + c r₁₂): s = r₁ + r₂, t = r₁ - r₂, u = r₁₂ 로 잰 적분. 모두 다항식 × e^(-2Zs) */
  const shy = (Z, c, N = 2) => {
    const fac = n => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
    const I = (a, b, d) => 1 / (b + 1) / (b + d + 2) * fac(a + b + d + 2) / (2 * Z) ** (a + b + d + 3);   // ∫ sᵃ tᵇ uᵈ e^(-2Zs), 0 ≤ t ≤ u ≤ s
    const sq = (a, b, d) => I(a, b, d) + 2 * c * I(a, b, d + 1) + c * c * I(a, b, d + 2), on = (a, b, d) => I(a, b, d) + c * I(a, b, d + 1);
    const n = sq(2, 0, 1) - sq(0, 2, 1);
    const k = Z * Z * n + c * c * (I(2, 0, 1) - I(0, 2, 1)) - 2 * Z * c * (on(1, 0, 2) - on(1, 2, 0));
    return HA * (k - 4 * N * sq(1, 0, 1) + sq(2, 0, 0) - sq(0, 2, 0)) / n;
  };
  const SHY = (() => { let Z = 1.8, c = .3; for (let i = 0; i < 30; i++) { Z = low(v => shy(v, c), 1.4, 2.2); c = low(v => shy(Z, v), 0, 1); } return {Z, c, E: shy(Z, c)}; })();
  /* 1s 의 거리 뽑기: 0 ~ 1 사이의 수를 거리로 */
  const draw = (u, Z) => { let a = 0, b = 14 / Z; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (inner(c, Z) < u) a = c; else b = c; } return a; };

  const api = {H, HW, A0, BOX, F, TRUE, V, shape, half, mean, area, real, tally, BEST, phi, share, shareBell, add, erf, low, HA, ION, REAL, atom, energy, bestZ, P, inner, seen, push, shy, SHY, draw};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X55_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
