/* X55-02 두 상태의 섞임 모형. 폭 0.4 nm, 깊이 2 eV 인 네모 우물 두 개(1차원)에 든 전자 하나.
   r 은 마주 보는 두 벽 사이의 거리(nm), dv 는 오른쪽 우물이 더 깊은 정도(eV). 에너지는 eV, 시간은 fs */
((root) => {
  'use strict';
  const {PI, sin, cos, sqrt, abs, exp, sinh, cosh, max, min} = Math;
  const H = 4.135667696, HBAR = H / (2 * PI), K = 26.2468, W = .4, V0 = 2;      // h(eV·fs), 2m/ħ²(1/eV·nm²), 우물의 폭과 깊이
  const bis = (f, a, b) => { let fa = f(a); for (let i = 0; i < 46; i++) { const c = (a + b) / 2, fc = f(c); if ((fc > 0) === (fa > 0)) { a = c; fa = fc; } else b = c; } return (a + b) / 2; };
  const remember = (f, size = 900) => { const M = new Map(); return (...q) => { const k = q.map(v => Math.round(v * 1e6)).join(); if (M.has(k)) return M.get(k); if (M.size > size) M.clear(); const v = f(...q); M.set(k, v); return v; }; };

  /* 우물 하나의 바닥 상태: k tan(kW/2) = κ */
  const one = remember(D => { const g = E => { const k = sqrt(K * (E + D)), q = sqrt(-K * E); return k * sin(k * W / 2) - q * cos(k * W / 2); }; return bis(g, -D + 1e-9, min(-1e-9, -D + (PI / W) ** 2 / K)); });
  const E0 = one(V0);
  /* 우물 하나의 모양(가운데가 0). 전체 확률 1 */
  const shape1 = remember(D => { const E = one(D), k = sqrt(K * (E + D)), q = sqrt(-K * E), c = cos(k * W / 2), n = 1 / sqrt(W / 2 + sin(k * W) / (2 * k) + c * c / q); return {E, k, q, f: x => (abs(x) < W / 2 ? n * cos(k * x) : n * c * exp(-q * (abs(x) - W / 2)))}; });

  /* 우물 둘의 진짜 해: 왼쪽 끝에서 잦아드는 모양으로 출발해 이음매마다 값과 기울기를 이어 간다 */
  const step = (E, V, L, a, b) => { const s = K * (V - E); if (s > 0) { const q = sqrt(s), c = cosh(q * L), d = sinh(q * L); return [a * c + b * d / q, a * q * d + b * c]; } const k = sqrt(-s), c = cos(k * L), d = sin(k * L); return [a * c + b * d / k, -a * k * d + b * c]; };
  const walls = (r, dv) => [[-V0 + dv / 2, W], [0, r], [-V0 - dv / 2, W]];
  const miss = (r, dv, E) => { let a = 1, b = sqrt(-K * E); for (const [V, L] of walls(r, dv)) [a, b] = step(E, V, L, a, b); return b + sqrt(-K * E) * a; };
  const levels = remember((r, dv = 0) => {
    const f = E => miss(r, dv, E), lo = -V0 - abs(dv) / 2 + 1e-6, mid = (one(V0 - dv / 2) + one(V0 + dv / 2)) / 2, N = 260, G = [mid];
    for (let i = 0; i <= N; i++) G.push(lo + (-1e-6 - lo) * i / N);
    G.sort((a, b) => a - b);
    const R = []; let p = f(G[0]);
    for (let i = 1; i < G.length && R.length < 2; i++) { const q = f(G[i]); if ((q > 0) !== (p > 0)) R.push(bis(f, G[i - 1], G[i])); p = q; }
    return R;
  }, 3000);
  /* 진짜 파동 함수. i 는 0(낮은 쪽) 또는 1(높은 쪽). x 는 두 우물의 한가운데가 0, 왼쪽 우물에서 양수 */
  const wave = remember((r, dv, i) => {
    const E = levels(r, dv)[i], q = sqrt(-K * E), x0 = -r / 2 - W, x1 = r / 2 + W, S = []; let a = 1, b = q, x = x0;
    for (const [V, L] of walls(r, dv)) { S.push([x, a, b, V, L]); [a, b] = step(E, V, L, a, b); x += L; }
    const end = a, raw = x => { if (x <= x0) return exp(q * (x - x0)); if (x >= x1) return end * exp(-q * (x - x1)); for (let j = 2; j >= 0; j--) if (x >= S[j][0]) return step(E, S[j][3], x - S[j][0], S[j][1], S[j][2])[0]; return 0; };
    const N = 800, h = (x1 - x0) / N; let s = (1 + end * end) / (2 * q); for (let j = 0; j < N; j++) s += raw(x0 + (j + .5) * h) ** 2 * h;
    const n = 1 / sqrt(s); return x => n * raw(x);
  }, 300);

  /* 2×2 표: 이어 주는 세기 Δ(똑같은 두 우물이 갈라진 간격의 절반), 따로일 때의 에너지 차 ε = a − d */
  const delta = r => { const [a, b] = levels(r, 0); return (b - a) / 2; };
  const eps = dv => one(V0 - dv / 2) - one(V0 + dv / 2);
  const half = (D, e) => sqrt(D * D + e * e / 4);
  const gap = (D, e) => 2 * half(D, e);
  const eig = (a, d, b) => { const m = (a + d) / 2, h = sqrt(((a - d) / 2) ** 2 + b * b); return [m - h, m + h]; };
  const midOf = r => { const [a, b] = levels(r, 0); return (a + b) / 2; };                 // 갈라진 두 줄의 한가운데
  const pair = (r, dv) => { const m = midOf(r), e = eps(dv); return eig(m + e / 2, m - e / 2, delta(r)); };
  /* 낮은 상태에서 왼쪽에 있을 확률 */
  const leftLow = (D, e) => .5 * (1 - e / 2 / half(D, e));
  /* 따로인 두 모양을 그대로 섞은 표(겹친 정도 S 까지 넣은 셈). 진짜 해와 견주는 데 쓴다 */
  const lcao = (r, dv = 0) => {
    const c = (r + W) / 2, L = shape1(V0 - dv / 2), R = shape1(V0 + dv / 2), N = 4000, X = 3, h = 2 * X / N; let S = 0, aa = 0, dd = 0, bb = 0;
    for (let i = 0; i < N; i++) { const x = -X + (i + .5) * h, p = L.f(x + c), q = R.f(x - c); S += p * q * h; if (abs(x - c) < W / 2) aa -= (V0 + dv / 2) * p * p * h; if (abs(x + c) < W / 2) { dd -= (V0 - dv / 2) * q * q * h; bb -= (V0 - dv / 2) * p * q * h; } }
    const a = L.E + aa, d = R.E + dd, b = R.E * S + bb, A = 1 - S * S, B = a + d - 2 * b * S, C = a * d - b * b, D = sqrt(B * B - 4 * A * C);
    return [(B - D) / (2 * A), (B + D) / (2 * A)];
  };

  /* 왼쪽에서 출발한 전자. 진폭은 [실수, 허수]. 두 에너지의 한가운데를 0 으로 둔다 */
  const amp = (D, e, t) => { const w = half(D, e), u = w * t / HBAR, c = cos(u), s = sin(u); return {l: [c, -e / 2 / w * s], r: [0, D / w * s]}; };
  const right = (D, e, t) => D * D / half(D, e) ** 2 * sin(half(D, e) * t / HBAR) ** 2;
  const most = (D, e) => D * D / half(D, e) ** 2;
  const period = (D, e = 0) => H / gap(D, e);
  /* Δ 가 되는 두 우물의 거리 */
  const reach = remember(D => bis(r => delta(r) - D, .05, 1.2));
  /* 시각 t 의 확률 구름: 똑같은 두 우물의 두 해로 만든 왼쪽 모양과 오른쪽 모양을 진폭만큼 더한다 */
  const cloud = (D, e, t) => { const r = reach(D), p = wave(r, 0, 0), q = wave(r, 0, 1), A = amp(D, e, t); return x => { const u = p(x), v = q(x), l = (u + v) * Math.SQRT1_2, k = (u - v) * Math.SQRT1_2; return (A.l[0] * l + A.r[0] * k) ** 2 + (A.l[1] * l + A.r[1] * k) ** 2; }; };

  /* 수소 분자 이온: 두 1s 모양을 더하고 뺀 셈(R 은 nm, 에너지는 떨어져 있을 때를 0 으로 한 eV) */
  const A0 = .0529177, HA = 27.2114;
  const ion = (Rn, sg) => { const R = Rn / A0, x = exp(-R), S = x * (1 + R + R * R / 3), J = (1 - (1 + R) * x * x) / R, k = (1 + R) * x; return HA * (1 / R - (J + sg * k) / (1 + sg * S)); };
  const ionS = Rn => { const R = Rn / A0; return exp(-R) * (1 + R + R * R / 3); };
  const ionMin = () => { let b = .1; for (let R = .08; R < .25; R += .0002) if (ion(R, 1) < ion(b, 1)) b = R; return b; };
  /* 암모니아의 뒤집힘 */
  const NH3 = {f: 23.87, gap: H * 23.87e-6, T: 1000 / 23.87};                         // GHz, eV, ps
  const api = {H, HBAR, K, W, V0, E0, one, shape1, levels, wave, delta, eps, half, gap, eig, midOf, pair, leftLow, lcao, amp, right, most, period, reach, cloud, ion, ionS, ionMin, NH3, A0};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X55_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
