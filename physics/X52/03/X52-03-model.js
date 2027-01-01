/* X52-03 기댓값의 시간 변화: 고른 힘과 골짜기 속 전자 파동 묶음의 계산 모형. 브라우저(window.X52_03)와 Node 테스트(tests/X52-03-model.test.cjs)에서 같이 쓴다.
   단위 nm · fs · eV. 운동량은 eV·fs/nm, 질량은 eV·fs²/nm² (전자 5.686). 처음 모양은 폭(표준편차) s 인 종 모양.
   고른 힘: 닫힌 식. 골짜기: 진동자 상태 N 개로 H 를 적어 대각화하고, 에너지 상태의 합으로 시간 변화를 셈한다(시간을 잘게 나누는 적분이 아니다) */
(function (root) {
  'use strict';
  const {sqrt, exp, PI, cos, sin, abs} = Math;
  const HB = 0.6582, ME = 5.686;                       // ħ (eV·fs), 전자의 질량 (0.511 MeV ÷ c²)

  /* ── 고른 힘 F(아래로 센 힘, eV/nm). 위를 + 로 잡는다 ── */
  const pMean = (p0, F, t) => p0 - F * t;
  const xMean = (p0, F, t) => (p0 * t - F * t * t / 2) / ME;
  const width = (s, t) => s * sqrt(1 + (HB * t / (2 * ME * s * s)) ** 2);       // 힘이 들어 있지 않다
  const bell = (x, c, s) => exp(-((x - c) ** 2) / (2 * s * s)) / (s * sqrt(2 * PI));
  const pWidth = s => HB / (2 * s);                    // 운동량의 폭. 고른 힘에서는 변하지 않는다
  const top = (p0, F) => p0 * p0 / (2 * ME * F);

  /* ── 골짜기. q = 0 용수철 F = −Kx, q = 1 x⁴ 골짜기 F = −Cx³. 둘 다 6 nm 에서 0.06 eV/nm ── */
  const X0 = 6, K = 0.01, B = 0.06 / 216;
  const force = (q, x) => (q ? -B * x ** 3 : -K * x);
  const pot = (q, x) => (q ? B * x ** 4 / 4 : K * x * x / 2);
  const meanForce0 = (q, c, s) => (q ? -B * (c ** 3 + 3 * c * s * s) : -K * c);   // 종 모양의 ⟨x³⟩ = c³ + 3cs²
  const period = (q, a) => (q ? 7.416299 / (a * sqrt(B / ME)) : 2 * PI / sqrt(K / ME));
  /* 점 입자(고전)의 길. 룽게–쿠타 */
  function path(q, a, T, n) {
    const dt = T / n / 8, X = [a], P = [0]; let x = a, p = 0;
    for (let i = 1; i <= n * 8; i++) {
      const k1 = p / ME, l1 = force(q, x), k2 = (p + l1 * dt / 2) / ME, l2 = force(q, x + k1 * dt / 2), k3 = (p + l2 * dt / 2) / ME, l3 = force(q, x + k2 * dt / 2), k4 = (p + l3 * dt) / ME, l4 = force(q, x + k3 * dt);
      x += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6; p += dt * (l1 + 2 * l2 + 2 * l3 + l4) / 6;
      if (i % 8 === 0) { X.push(x); P.push(p); }
    }
    return {X, P};
  }
  /* 대칭 행렬의 고윳값과 고유 벡터(야코비) */
  function eigen(A) {
    const n = A.length, V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 14; sw++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        const a = A[p][q]; if (abs(a) < 1e-16) continue;
        const th = (A[q][q] - A[p][p]) / (2 * a), t = (th < 0 ? -1 : 1) / (abs(th) + sqrt(th * th + 1)), c = 1 / sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const u = A[k][p], v = A[k][q]; A[k][p] = c * u - s * v; A[k][q] = s * u + c * v; }
        const Ap = A[p], Aq = A[q];
        for (let k = 0; k < n; k++) { const u = Ap[k], v = Aq[k]; Ap[k] = c * u - s * v; Aq[k] = s * u + c * v; }
        for (let k = 0; k < n; k++) { const R = V[k], u = R[p], v = R[q]; R[p] = c * u - s * v; R[q] = s * u + c * v; }
      }
    }
    return {E: A.map((r, i) => r[i]), V};
  }
  const N = 84, NX = 241, L = 15, DX = 2 * L / (NX - 1), xs = Array.from({length: NX}, (_, i) => -L + DX * i), wells = [];
  /* 골짜기 하나의 에너지 상태 N 개를 칸마다 적어 둔다 */
  function well(q) {
    if (wells[q]) return wells[q];
    const w = 0.045, l = sqrt(HB / (ME * w)), M = N + 6, X = Array.from({length: M}, () => new Float64Array(M));
    for (let i = 0; i + 1 < M; i++) X[i][i + 1] = X[i + 1][i] = l * sqrt((i + 1) / 2);
    const mul = (a, b) => a.map(r => { const o = new Float64Array(M); for (let k = 0; k < M; k++) if (r[k]) for (let j = 0; j < M; j++) o[j] += r[k] * b[k][j]; return o; });
    const X2 = mul(X, X), Vm = q ? mul(X2, X2).map(r => r.map(v => v * B / 4)) : X2.map(r => r.map(v => v * K / 2));
    const phi = [];
    xs.forEach((x, i) => { const z = x / l; let a = (PI ** -.25) / sqrt(l) * exp(-z * z / 2), b = 0; for (let n = 0; n < N; n++) { (phi[n] = phi[n] || new Float64Array(NX))[i] = a; const c = sqrt(2 / (n + 1)) * z * a - sqrt(n / (n + 1)) * b; b = a; a = c; } });
    const st = [];
    for (const par of [0, 1]) {
      const id = []; for (let n = par; n < N; n += 2) id.push(n);
      const H = id.map(i => id.map(j => Vm[i][j] - (ME * w * w / 2) * X2[i][j] + (i === j ? HB * w * (i + .5) : 0)));
      const {E, V} = eigen(H);
      E.forEach((e, k) => { const f = new Float64Array(NX); id.forEach((n, r) => { const c = V[r][k], h = phi[n]; if (abs(c) > 1e-12) for (let i = 0; i < NX; i++) f[i] += c * h[i]; }); st.push({E: e, f}); });
    }
    return (wells[q] = st.sort((a, b) => a.E - b.E));
  }
  /* 처음 가운데 c, 폭 s 인 묶음을 상태들로 나눈다. 아주 작은 몫은 버리고 합이 1 이 되게 한다 */
  function split(q, c, s) {
    let list = well(q).map(u => { let a = 0; for (let i = 0; i < NX; i++) a += u.f[i] * sqrt(bell(xs[i], c, s)) * DX; return {E: u.E, f: u.f, c: a}; }).filter(u => u.c * u.c > 1e-7);
    const z = list.reduce((a, u) => a + u.c * u.c, 0);
    list.forEach(u => { u.c /= sqrt(z); });
    return {list, kept: z};
  }
  function density(pk, t) {
    const re = new Float64Array(NX), im = new Float64Array(NX), P = new Float64Array(NX);
    for (const u of pk.list) { const a = u.c * cos(u.E * t / HB), b = -u.c * sin(u.E * t / HB), f = u.f; for (let i = 0; i < NX; i++) { re[i] += a * f[i]; im[i] += b * f[i]; } }
    for (let i = 0; i < NX; i++) P[i] = re[i] * re[i] + im[i] * im[i];
    return {P, re, im};
  }
  /* 기댓값: 확률의 합, 자리, 폭, 힘, 위치 에너지, 운동량, 운동 에너지 */
  function means(q, d) {
    let n = 0, x = 0, x2 = 0, F = 0, V = 0, p = 0, T = 0; const {P, re, im} = d;
    for (let i = 0; i < NX; i++) { const w = P[i] * DX, X = xs[i]; n += w; x += w * X; x2 += w * X * X; F += w * force(q, X); V += w * pot(q, X); }
    for (let i = 2; i < NX - 2; i++) {
      const g = a => (8 * (a[i + 1] - a[i - 1]) - a[i + 2] + a[i - 2]) / (12 * DX), a = g(re), b = g(im);
      p += HB * (re[i] * b - im[i] * a) * DX; T += HB * HB * (a * a + b * b) / (2 * ME) * DX;
    }
    return {n, x, s: sqrt(x2 - x * x), F, V, p, T};
  }
  /* 장면에서 쓰는 미리 셈한 묶음: n + 1 장의 확률과 기댓값, 점 입자의 길 */
  const TM = 240, NF = 160, runs = {};
  function run(q, s) {
    const k = q + ',' + s;
    if (runs[k]) return runs[k];
    const pk = split(q, X0, s), D = [], A = []; let peak = 0;
    for (let i = 0; i <= NF; i++) { const d = density(pk, TM * i / NF); D.push(Float32Array.from(d.P)); A.push(means(q, d)); for (const v of d.P) if (v > peak) peak = v; }
    return (runs[k] = {D, A, C: path(q, X0, TM, NF), peak, E: pk.list.reduce((a, u) => a + u.c * u.c * u.E, 0)});
  }
  /* t(fs) 에서 어긋난 거리 (nm) */
  const at = (a, t) => { const u = Math.max(0, Math.min(NF, t / TM * NF)), i = Math.min(NF - 1, Math.floor(u)); return a[i] + (a[i + 1] - a[i]) * (u - i); };
  /* 공(점 입자)이 처음으로 반대쪽 끝(−6 nm)에 닿는 때에 묶음의 가운데가 떨어져 있는 거리 (nm) */
  const gaps = {};
  const gap = (q, s) => { const k = q + ',' + s.toFixed(2); if (gaps[k] == null) gaps[k] = q ? abs(means(q, density(split(q, X0, s), period(q, X0) / 2)).x + X0) : 0; return gaps[k]; };
  const api = {gap, HB, ME, pMean, xMean, width, bell, pWidth, top, X0, K, B, force, pot, meanForce0, period, path, well, split, density, means, run, at, TM, NF, NX, L, DX, xs};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X52_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
