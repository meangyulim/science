/* X15-01 최소 작용의 원리: 위로 던진 공과 세 점의 계산 모형. 브라우저(window.X15_01)와 Node 테스트(tests/X15-01-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N·J, g = 10 m/s², 공 0.3 kg. 높이 0 은 손의 자리. S = (운동 에너지를 시간에 대해 더한 값) − (위치 에너지를 시간에 대해 더한 값)
   ① 길: y(τ) = 4Hτ(1 − τ) + 점 다섯 개를 끌어 더한 매끄러운 곡선(τ = t/T). 점 사이는 양 끝 두 칸이 한 식인 3차 곡선이라 포물선을 그대로 담는다
   ② 세 점: 시간 간격 h 로 찍은 앞 · 가운데 · 뒤 높이. 조각마다 곧게 간다고 보고 S 를 셈한다 */
(function (root) {
  'use strict';
  const G = 10, MB = .3, N = 6;
  /* 풀이: 가우스 소거 */
  function solve(A, b) {
    const n = b.length, a = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
      [a[i], a[p]] = [a[p], a[i]];
      for (let k = i + 1; k < n; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j <= n; j++) a[k][j] -= f * a[i][j]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let v = a[i][n]; for (let j = i + 1; j < n; j++) v -= a[i][j] * x[j]; x[i] = v / a[i][i]; }
    return x;
  }
  /* 마디 값 일곱 개 → 마디의 굽은 정도(2차 도함수). 첫째와 둘째 칸, 다섯째와 여섯째 칸은 한 식이다 */
  const H1 = 1 / N;
  function bends(Y) {
    const A = [], b = [];
    for (let i = 0; i <= N; i++) {
      const r = Array(N + 1).fill(0);
      if (i === 0) { r[0] = 1; r[1] = -2; r[2] = 1; b.push(0); }
      else if (i === N) { r[N] = 1; r[N - 1] = -2; r[N - 2] = 1; b.push(0); }
      else { r[i - 1] = 1; r[i] = 4; r[i + 1] = 1; b.push(6 * (Y[i + 1] - 2 * Y[i] + Y[i - 1]) / (H1 * H1)); }
      A.push(r);
    }
    return solve(A, b);
  }
  function eval1(Y, B, u) {
    const i = Math.max(0, Math.min(N - 1, Math.floor(u * N))), a = (i + 1) * H1 - u, c = u - i * H1;
    return {
      y: (B[i] * a ** 3 + B[i + 1] * c ** 3) / (6 * H1) + (Y[i] / H1 - B[i] * H1 / 6) * a + (Y[i + 1] / H1 - B[i + 1] * H1 / 6) * c,
      d: (-B[i] * a * a + B[i + 1] * c * c) / (2 * H1) - (Y[i] / H1 - B[i] * H1 / 6) + (Y[i + 1] / H1 - B[i + 1] * H1 / 6),
    };
  }
  /* 점 하나만 1 만큼 올린 곡선 다섯 개 */
  const BASE = Array.from({length: N - 1}, (_, k) => { const Y = Array.from({length: N + 1}, (_, i) => (i === k + 1 ? 1 : 0)); return {Y, B: bends(Y)}; });
  const TAU = Array.from({length: N - 1}, (_, k) => (k + 1) / N);
  const shape = u => 4 * u * (1 - u);
  /* 가우스 적분(칸마다 세 점): 3차 곡선의 도함수 제곱은 4차라 어긋남이 없다 */
  const GP = [[-Math.sqrt(.6), 5 / 9], [0, 8 / 9], [Math.sqrt(.6), 5 / 9]], integ = f => { let s = 0; for (let i = 0; i < N; i++) for (const [x, w] of GP) s += w * H1 / 2 * f((i + (x + 1) / 2) * H1); return s; };
  const all = [{y: shape, d: u => 4 - 8 * u}, ...BASE.map(q => ({y: u => eval1(q.Y, q.B, u).y, d: u => eval1(q.Y, q.B, u).d}))];
  const KM = all.map(a => all.map(b => integ(u => a.d(u) * b.d(u)))), UM = all.map(a => integ(a.y));
  /* 길 하나. H 꼭대기 높이, T 걸리는 시간, e 점 다섯 개를 더 올린 높이 */
  const heights = (H, e) => TAU.map((u, i) => H * shape(u) + e[i]);
  function path(H, T, e = [0, 0, 0, 0, 0]) {
    const Y = [0, ...e, 0], B = e.some(v => v) ? bends(Y) : null;
    return {T, at(t) { const u = Math.max(0, Math.min(1, t / T)), q = B ? eval1(Y, B, u) : {y: 0, d: 0}; return {y: H * shape(u) + q.y, v: (H * (4 - 8 * u) + q.d) / T}; }};
  }
  function parts(H, T, e = [0, 0, 0, 0, 0], m = MB, g = G) {
    const c = [H, ...e]; let k = 0, u = 0;
    for (let i = 0; i < 6; i++) { u += c[i] * UM[i]; for (let j = 0; j < 6; j++) k += c[i] * c[j] * KM[i][j]; }
    const K = m / (2 * T) * k, U = m * g * T * u;
    return {K, U, S: K - U};
  }
  const best = (T, g = G) => g * T * T / 8;                          // S 가 가장 작은 꼭대기 높이
  const least = (T, m = MB, g = G) => -m * g * g * T ** 3 / 24;       // 그때의 S
  /* 진짜 길을 혹 n 개로 a(m) 만큼 흔들 때 S 가 커지는 값. w2 = k/m (고른 중력이면 0) */
  const sway = (a, n, T, m = MB, w2 = 0) => m * a * a * T / 4 * ((n * Math.PI / T) ** 2 - w2);
  /* 모든 길에 쓰는 셈: 작은 조각으로 나눠 더한다 */
  function sum(y, T, m = MB, U = x => MB * G * x, n = 4000) {
    let K = 0, P = 0; const h = T / n;
    for (let i = 0; i < n; i++) { const a = y(i * h), b = y((i + 1) * h); K += m * (b - a) ** 2 / (2 * h); P += U(y((i + .5) * h)) * h; }
    return {K, U: P, S: K - P};
  }

  /* ── ② 세 점 ── f: 0 힘 없음, 1 중력, 2 용수철(손의 자리가 원래 길이) */
  const HH = .4, KS = 1.5, X0 = 0, X2 = 4.8;
  const force = (f, x) => [0, -MB * G, -KS * x][f], pot = (f, x) => [0, MB * G * x, KS * x * x / 2][f];
  function three(f, x, a = X0, b = X2, h = HH) {
    const v1 = (x - a) / h, v2 = (b - x) / h, acc = (v2 - v1) / h, F = force(f, x), k = MB / 2 * (v1 * v1 + v2 * v2) * h, u = pot(f, x) * h;
    return {v1, v2, a: acc, F, k, u, S: k - u, slope: (F - MB * acc) * h};    // slope = dS/dx
  }
  /* 이웃한 두 점 사이에서 S 가 가장 작은(기울기가 0인) 가운데 높이 */
  const seat = (f, a, b, h) => (f === 2 ? (a + b) / 2 / (1 - KS * h * h / (2 * MB)) : (a + b) / 2 - (f === 1 ? -G * h * h / 2 : 0));
  const total = (f, X, h) => { let s = 0; for (let i = 1; i < X.length; i++) s += MB / 2 * (X[i] - X[i - 1]) ** 2 / h - (pot(f, X[i]) + pot(f, X[i - 1])) / 2 * h; return s; };
  /* 점마다 차례로 제자리에 놓기를 되풀이한 기록. 한 점을 옮길 때마다 한 장 */
  function settle(f, X, h, rounds) {
    const x = X.slice(), out = [{x: x.slice(), i: -1, S: total(f, x, h)}];
    for (let r = 0; r < rounds; r++) for (let i = 1; i < x.length - 1; i++) { x[i] = seat(f, x[i - 1], x[i + 1], h); out.push({x: x.slice(), i, S: total(f, x, h)}); }
    return out;
  }
  /* 처음 0 m 에서 떠나 T 초 뒤 b 에 닿는 진짜 길 */
  const W = Math.sqrt(KS / MB);
  const truth = (f, t, T, b) => [b * t / T, b * t / T + G * t * (T - t) / 2, b * Math.sin(W * t) / Math.sin(W * T)][f];
  /* 다음 사진의 높이: x₊ = 2x − x₋ + (F/m)h² */
  const next = (f, a, x, h = HH) => 2 * x - a + force(f, x) / MB * h * h;
  /* U = αx⁴ 골짜기를 오가는 공: 한 바퀴를 1 로 본 자리(폭 1). 한 번만 적분해 둔다 */
  const QT = (() => { const h = 1e-3, A = [1]; let x = 1, v = 0; while (A.length < 20000) { v -= x ** 3 * h / 2; x += v * h; v -= x ** 3 * h / 2; if (x <= 0) break; A.push(x); } return A; })();
  const quart = u => { const w = ((u % 1) + 1) % 1, q = w < .25 ? w : w < .5 ? .5 - w : w < .75 ? w - .5 : 1 - w, x = QT[Math.min(QT.length - 1, Math.round(q * 4 * (QT.length - 1)))]; return w < .25 || w >= .75 ? x : -x; };
  const api = {quart, G, MB, N, TAU, HH, KS, X0, X2, W, shape, heights, path, parts, best, least, sway, sum, force, pot, three, seat, total, settle, truth, next};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X15_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
