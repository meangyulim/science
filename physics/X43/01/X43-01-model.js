/* X43-01 페르마의 원리 모형. 브라우저(window.X43_01)와 Node 테스트(tests/X43-01-model.test.cjs)에서 같이 쓴다.
   ① 구조 요원(m, 초): 요원은 물가에서 A = 15 m 떨어진 모래 위, 물에 빠진 사람은 옆으로 DX = 44 m, 물가에서 B = √(26² − 8²) ≈ 24.7 m.
      모래 6 m/s, 물 2 m/s 이면 36 m 자리로 들어갈 때 39/6 + 26/2 = 19.5초로 가장 빠르다(sin θ₁ = 12/13, sin θ₂ = 4/13)
   ② 렌즈(cm, 나노초): 빛이 떠나는 점과 모이는 점은 28.8 cm 떨어져 있고 렌즈는 그 한가운데, 반지름 6 cm. 빛은 공기에서 1나노초에 30 cm.
      면은 y² = a·u + b·u² 꼴. 유리 1.5, 가운데 두께 4.8 cm 이면 속에서 빛이 가로로 나란히 가는 쌍곡면이라 모든 길의 광학 거리가 정확히 31.2 cm
   ③ 뜨거운 땅: n² 이 높이에 대해 고르게 커지는 공기. 빛의 길은 포물선이고 눈높이의 굴절률을 1 로 둔다
   ④ 거울: 두 점이 (±C, 0), 거울의 꼭대기가 (0, H) */
(function (root) {
  'use strict';
  const {sqrt, hypot, abs, min, max, cos, sin, atan, asin} = Math;
  const A = 15, DX = 44, B = sqrt(26 * 26 - 8 * 8);
  /* ① */
  function rescue(x, v1 = 6, v2 = 2, d = DX) {
    const L1 = hypot(A, x), L2 = hypot(B, d - x), s1 = x / L1, s2 = (d - x) / L2;
    return {L1, L2, s1, s2, t1: L1 / v1, t2: L2 / v2, t: L1 / v1 + L2 / v2, k1: s1 / v1, k2: s2 / v2, slope: s1 / v1 - s2 / v2};
  }
  function best(v1 = 6, v2 = 2, d = DX) {
    let a = 0, b = d;
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (rescue(c, v1, v2, d).slope > 0) b = c; else a = c; }
    return (a + b) / 2;
  }
  const straight = (d = DX) => d * A / (A + B);
  /* ② */
  const HALF = 14.4, RAD = 6, EDGE = 2 * hypot(HALF, RAD), LIGHT = 30;
  function lens(D, n) {
    const U = D / 2, b = U > .01 ? min(n * n - 1, 30 / (U * U)) : 0, a = U > .01 ? (RAD * RAD - b * U * U) / U : 1e9, p = HALF - U;
    /* 높이 y 에서 면이 꼭대기보다 뒤로 물러난 길이 */
    const u = y => (U > .01 ? (-a + sqrt(a * a + 4 * b * y * y)) / (2 * b) : 0);
    return {U, p, u, x: y => p + u(y), thick: y => max(0, 2 * (U - u(y))), slope: y => (U > .01 ? 2 * y / (a + 2 * b * u(y)) : 0)};
  }
  /* 높이 y 로 지나는 길: 공기 속 길이, 유리 속 길이, 광학 거리(cm), 시간(나노초) */
  function path(y, D, n) {
    const q = lens(D, n), x = q.x(y), air = 2 * hypot(x, y), glass = q.thick(y), o = air + n * glass;
    return {air, glass, o, t: o / LIGHT, x, pts: [[0, 0], [x, y], [2 * HALF - x, y], [2 * HALF, 0]]};
  }
  /* 가운데로 온 빛이 가장자리로 온 빛보다 얼마나 먼저인가(피코초) */
  const delay = (D, n) => (n - 1) * D, gap = (D, n) => (EDGE - 2 * HALF - delay(D, n)) / LIGHT * 1000, need = n => (EDGE - 2 * HALF) / (n - 1);
  /* 진짜 빛: 면에서 스넬 법칙으로 꺾인다. 떠나는 점에서 첫 면의 높이 y 를 지나는 빛을 끝까지 따라간다 */
  function trace(y, D, n, end = 2 * HALF) {
    const q = lens(D, n), x1 = q.x(y), P = [[0, 0], [x1, y]], L = hypot(x1, y), d = [x1 / L, y / L];
    const bend = (d, N, r) => { const c = -(d[0] * N[0] + d[1] * N[1]), k = 1 - r * r * (1 - c * c); if (k < 0) return null; const f = r * c - sqrt(k); return [r * d[0] + f * N[0], r * d[1] + f * N[1]]; };
    const unit = (a, b) => { const l = hypot(a, b); return [a / l, b / l]; };
    if (D > .02) {
      const e = bend(d, unit(-1, q.slope(y)), 1 / n), G = s => { const X = x1 + e[0] * s, Y = y + e[1] * s; return X - (2 * HALF - q.x(Y)); };
      let a = 0, b = 2 * D + .01; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (G(c) > 0) b = c; else a = c; }
      const X = x1 + e[0] * a, Y = y + e[1] * a, f = bend(e, unit(-1, -q.slope(Y)), n); P.push([X, Y]); if (!f) return {pts: P, hit: null};
      const s = (end - X) / f[0]; P.push([end, Y + f[1] * s]); return {pts: P, hit: Y + f[1] * s};
    }
    P.push([end, y * end / x1]); return {pts: P, hit: y * end / x1};
  }
  /* ③ 두 점 사이 거리를 1 로 두고 가운데가 sag 만큼 처진 포물선. 땅 쪽 공기가 빠르면 dir = 1 */
  const SAG = .15, TH = atan(4 * SAG), AL = sin(2 * TH);
  function air(sag, N = 400) {
    let T = 0, L = 0;
    for (let i = 0; i < N; i++) { const x = (i + .5) / N, y = -4 * sag * x * (1 - x), d = -4 * sag * (1 - 2 * x), l = hypot(1, d) / N; L += l; T += sqrt(max(.05, 1 + 2 * AL * y)) * l; }
    return {T, L};
  }
  /* 처진 정도가 sag 인 길을 따라 시각 0~1 사이의 자리를 담은 표 */
  function run(sag, N = 200) {
    const P = [[0, 0, 0]]; let T = 0;
    for (let i = 0; i < N; i++) { const x = (i + .5) / N, y = -4 * sag * x * (1 - x), d = -4 * sag * (1 - 2 * x); T += sqrt(max(.05, 1 + 2 * AL * y)) * hypot(1, d) / N; const X = (i + 1) / N; P.push([X, -4 * sag * X * (1 - X), T]); }
    return P;
  }
  /* ④ 거울: 0 평평, 1 타원, 2 더 많이 휜 거울 */
  const C = 8, H = 6, EA = hypot(C, H);
  const mirror = (x, kind) => (kind === 0 ? H : kind === 1 ? H * sqrt(max(0, 1 - x * x / (EA * EA))) : H - 1.25 * H * x * x / (EA * EA));
  const bounce = (x, kind) => { const y = mirror(x, kind); return hypot(x + C, y) + hypot(x - C, y); };

  const api = {A, B, DX, rescue, best, straight, HALF, RAD, EDGE, LIGHT, lens, path, delay, gap, need, trace, SAG, AL, air, run, C, H, EA, mirror, bounce};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X43_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
