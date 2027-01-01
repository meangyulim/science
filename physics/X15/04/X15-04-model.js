/* X15-04 해밀턴 방정식: 진자의 위상 평면. 길이 2.5 m, 추 0.16 kg, g = 10 m/s² 이라 ml² = 1 kg·m², mgl = 4 J, ω₀ = 2 rad/s.
   H(θ, p) = p²/2 + 4(1 − cos θ). 에너지는 맨 아래에서 잰다. 저항은 ṗ 에 −γp 로 넣는다 */
(root => {
  'use strict';
  const {PI, sin, cos, sqrt, abs, min, max, floor, ceil, round, acos, atan, exp, hypot} = Math, U0 = 4, W0 = 2, TOP = 2 * U0, TAU = 2 * PI;
  const H = (q, p) => p * p / 2 + U0 * (1 - cos(q)), qdot = p => p, pdot = (q, p = 0, g = 0) => -U0 * sin(q) - g * p;
  const wrap = q => q - TAU * round(q / TAU);
  /* 가장 크게 벌어지는 각. 8 J 을 넘으면 꼭대기를 지나 한쪽으로 돈다 */
  const reach = E => (E >= TOP ? PI : acos(max(-1, 1 - E / U0)));
  const agm = (a, b) => { for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, sqrt(a * b)]; return a; };
  /* 한 바퀴의 시간: 고리를 돌아오는 시간, 넘어가는 진자는 2π 를 도는 시간 */
  const period = E => (E < TOP ? TAU / (W0 * agm(1, cos(reach(E) / 2))) : TAU / (sqrt(2 * E) * agm(1, sqrt(1 - TOP / E))));
  const step = (q, p, h, g) => {
    const a1 = p, b1 = -U0 * sin(q) - g * p, p2 = p + b1 * h / 2, a2 = p2, b2 = -U0 * sin(q + a1 * h / 2) - g * p2, p3 = p + b2 * h / 2, a3 = p3, b3 = -U0 * sin(q + a2 * h / 2) - g * p3, p4 = p + b3 * h, b4 = -U0 * sin(q + a3 * h) - g * p4;
    return [q + h * (a1 + 2 * a2 + 2 * a3 + p4) / 6, p + h * (b1 + 2 * b2 + 2 * b3 + b4) / 6];
  };
  const store = n => { let K = new Map(); return (id, make) => { if (K.has(id)) return K.get(id); if (K.size >= n) K = new Map(); const v = make(); K.set(id, v); return v; }; };
  /* 진자 하나의 길. 저항이 없으면 한 바퀴를 풀어 되풀이한다 */
  const keep = store(80), DT = .01;
  const track = (q0, p0) => keep(`${round(q0 * 1e4)}|${round(p0 * 1e4)}`, () => {
    const E = H(q0, p0), spin = E > TOP, T = abs(E - TOP) < 1e-6 ? 12 : min(40, period(E)), n = ceil(T / DT), h = T / n, X = [[q0, p0]]; for (let i = 0; i < n; i++) X.push(step(...X[i], h, 0));
    const turn = spin ? TAU * Math.sign(p0) : 0;
    return {E, T, spin, X, at(t) { const k = floor(t / T), u = (t - k * T) / h, i = min(n - 1, floor(u)), f = u - i; return [X[i][0] + (X[i + 1][0] - X[i][0]) * f + k * turn, X[i][1] + (X[i + 1][1] - X[i][1]) * f]; }};
  });
  /* 갈림선 위의 길: 맨 아래를 t = 0 에 지난다 */
  const edge = t => [4 * atan(exp(W0 * t)) - PI, 2 * W0 / Math.cosh(W0 * t)];

  /* ── ② 무리: 네모(θ 0.5 rad × p 1)의 둘레 점을 모두 흘려 보낸다 ── */
  const DQ = .5, DP = 1, SPOT = [[.75, 0], [1.9, 0], [0, 4]], AREA0 = DQ * DP, TMAX = 8;
  /* 네모의 둘레를 u = 0…4 로 센다 */
  const rim = (c, u) => { const [a, b] = SPOT[c], k = min(3, floor(u)), f = u - k, x = DQ / 2 * [2 * f - 1, 1, 1 - 2 * f, -1][k], y = DP / 2 * [-1, 2 * f - 1, 1, 1 - 2 * f][k]; return [a + x, b + y]; };
  const square = (c, n = 480) => Array.from({length: n}, (_, i) => rim(c, 4 * i / n));
  const area = P => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return abs(s) / 2; };
  const girth = P => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += hypot(b[0] - a[0], b[1] - a[1]); } return s; };
  const keepS = store(10), stat = new Map();
  /* 이웃한 두 점이 흐르는 동안 0.3 넘게 벌어지면 그 사이에 점을 더 넣는다. 갈림선에 걸친 곳은 되풀이할 때마다 간격이 절반씩 준다 */
  const grow = (c, g, FR, sub, gap) => {
    const n = round(TMAX / FR), h = FR / sub, ride = u => { let [q, p] = rim(c, u); const F = [q, p]; for (let i = 0; i < n; i++) { for (let j = 0; j < sub; j++) [q, p] = step(q, p, h, g); F.push(q, p); } return {u, F}; }, wide = (A, B) => { for (let i = 0; i <= n; i += 2) if (hypot(A.F[2 * i] - B.F[2 * i], A.F[2 * i + 1] - B.F[2 * i + 1]) > gap) return true; return false; };
    let L = Array.from({length: 120}, (_, i) => ride(i / 30)); for (let r = 0; r < 40 && L.length < 1500; r++) { const Z = []; L.forEach((A, i) => { const B = L[(i + 1) % L.length]; Z.push(A); if (wide(A, B)) Z.push(ride((A.u + (i + 1 < L.length ? B.u : 4)) / 2)); }); if (Z.length === L.length) break; L = Z; }
    return {n: L.length, at(t) { const u = min(n, max(0, t / FR)), i = min(n - 1, floor(u)), f = u - i, a = 2 * i; return L.map(({F}) => [F[a] + (F[a + 2] - F[a]) * f, F[a + 1] + (F[a + 3] - F[a + 1]) * f]); }};
  };
  const swarm = (c, g) => keepS(`${c}|${round(g * 1e3)}`, () => grow(c, g, .05, 2, .3));
  /* 둘레가 처음의 몇 배인가. 저항 0.05 마다 성기게 셈해 두고 그 사이는 잇는다 */
  const FL = .1, lengths = (c, k) => { const id = c + '|' + k; if (!stat.has(id)) { const S = grow(c, k * .05, FL, 1, .8), L0 = girth(S.at(0)); stat.set(id, Array.from({length: round(TMAX / FL) + 1}, (_, i) => girth(S.at(i * FL)) / L0)); } return stat.get(id); };
  const stretch = (c, g, t) => { const x = min(8, max(0, g / .05)), k = min(7, floor(x + 1e-9)), f = x - k, u = min(TMAX, max(0, t)) / FL, i = min(round(TMAX / FL) - 1, floor(u)), r = u - i, one = j => { const L = lengths(c, j); return L[i] + (L[i + 1] - L[i]) * r; }; return f < 1e-6 ? one(k) : one(k) * (1 - f) + one(k + 1) * f; };
  const shrink = (g, t) => exp(-g * t);
  /* 무리 안의 진자 24개. 네모 안에 4 × 6 으로 놓고 저마다 흘려 보낸다 */
  const keepC = store(40), crew = (c, g) => keepC(`${c}|${round(g * 1e3)}`, () => {
    const FR = .05, n = round(TMAX / FR), [a, b] = SPOT[c], L = Array.from({length: 24}, (_, i) => { let q = a + DQ * ((i % 4 + .5) / 4 - .5), p = b + DP * ((floor(i / 4) + .5) / 6 - .5); const F = [q, p]; for (let j = 0; j < n; j++) { for (let k = 0; k < 2; k++) [q, p] = step(q, p, FR / 2, g); F.push(q, p); } return F; });
    return {at(t) { const u = min(n, max(0, t / FR)), i = min(n - 1, floor(u)), f = u - i, a = 2 * i; return L.map(F => [F[a] + (F[a + 2] - F[a]) * f, F[a + 1] + (F[a + 3] - F[a + 1]) * f]); }};
  });

  /* 번갈아 밀기: 옆으로(θ += pτ), 위아래로(p −= 4 sin θ · τ). 밀기마다 넓이가 그대로다 */
  const slideQ = (P, s) => P.map(([q, p]) => [q + p * s, p]), slideP = (P, s) => P.map(([q, p]) => [q, p - U0 * sin(q) * s]);
  const split = (P, T, n) => { for (let i = 0; i < n; i++) P = slideP(slideQ(P, T / n), T / n); return P; };
  const flow = (P, T, g = 0) => { const n = max(1, ceil(T / .02)); return P.map(([q, p]) => { for (let i = 0; i < n; i++) [q, p] = step(q, p, T / n, g); return [q, p]; }); };
  /* 푸아송 괄호 {A, H} = ∂A/∂θ · p − ∂A/∂p · 4 sin θ (수치 미분) */
  const bracket = (A, q, p, e = 1e-4) => (A(q + e, p) - A(q - e, p)) / 2 / e * p - (A(q, p + e) - A(q, p - e)) / 2 / e * U0 * sin(q);
  /* 용수철 진자의 고리 넓이 2πE/ω */
  const loop = (m, k, E) => PI * sqrt(2 * E / k) * sqrt(2 * m * E);

  const api = {U0, W0, TOP, H, qdot, pdot, wrap, reach, period, step, track, edge, DQ, DP, SPOT, AREA0, TMAX, square, area, girth, swarm, crew, stretch, shrink, slideQ, slideP, split, flow, bracket, loop};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X15_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
