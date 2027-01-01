/* X13-01 유효 퍼텐셜: ① 태양을 도는 1 kg 의 돌 ② 힘이 1/rⁿ 일 때 원 궤도의 안정. 브라우저(window.X13_01)와 Node 테스트(tests/X13-01-model.test.cjs)에서 같이 쓴다.
   ① 거리 AU, 에너지 ×10⁸ J, 시간 년. l 은 지구의 각운동량을 1 로 한 값. U(r) = K l²/2r² − K/r, K = GM/(1 AU) = 8.87 ×10⁸ J/kg
   ② 원 궤도의 반지름 · 그곳의 힘 · 질량을 1 로 둔 단위. r″ = L²/r³ − 1/rⁿ, φ′ = L/r², 한 바퀴는 2π */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, sinh, cosh, tanh, acos, acosh, asinh, atan, PI, abs, min, max, floor, log} = Math, TAU = 2 * PI;
  const K = 8.8713, GM = TAU * TAU;
  const grav = r => -K / r, wall = (r, l) => K * l * l / (2 * r * r), veff = (r, l) => wall(r, l) + grav(r);
  const ring = l => l * l, bed = l => -K / (2 * l * l);        // 골짜기 바닥의 자리와 높이
  const ecc = (l, h) => l * sqrt(max(0, 2 * h / K));           // 바닥에서 h 만큼 올라왔을 때의 이심률
  const near = (l, h) => l * l / (1 + ecc(l, h)), far = (l, h) => { const e = ecc(l, h); return e < 1 ? l * l / (1 - e) : Infinity; };
  /* 궤도 하나. at(t) 는 가장 가까운 점을 지난 뒤 t 년의 거리 · 돈 각 · 두 속도(지구 속력의 배) */
  function orbit(l, e0) {
    let e = e0; if (abs(e - 1) < 1e-4) e = 1.0001;
    const p = l * l, a = p / (1 - e * e), n = sqrt(GM / abs(a) ** 3), T = e < 1 ? TAU / n : Infinity;
    const pt = f => { const r = p / (1 + e * cos(f)); return {f, r, vt: l / r, vr: e * sin(f) / l}; };
    const at = t => {
      let M = n * t, f;
      if (e < 1) {
        M -= TAU * Math.round(M / TAU); let E = M + e * sin(M);
        for (let i = 0; i < 40; i++) { const d = (E - e * sin(E) - M) / (1 - e * cos(E)); E -= d; if (abs(d) < 1e-12) break; }
        f = 2 * Math.atan2(sqrt(1 + e) * sin(E / 2), sqrt(1 - e) * cos(E / 2));
      } else {
        let F = asinh(M / e);
        for (let i = 0; i < 60; i++) { const d = (e * sinh(F) - F - M) / (e * cosh(F) - 1); F -= d; if (abs(d) < 1e-12) break; }
        f = 2 * atan(sqrt((e + 1) / (e - 1)) * tanh(F / 2));
      }
      return pt(f);
    };
    /* 가장 가까운 점에서 거리 R 까지 가는 데 걸리는 시간 */
    const until = R => { if (e < 1) { if (R >= a * (1 + e)) return T / 2; const E = acos(max(-1, min(1, (1 - R / a) / (e || 1e-9)))); return (E - e * sin(E)) / n; } const F = acosh(max(1, (1 - R / a) / e)); return (e * sinh(F) - F) / n; };
    return {l, e, p, a, n, T, near: p / (1 + e), far: e < 1 ? p / (1 - e) : Infinity, b: e < 1 ? a * sqrt(1 - e * e) : Infinity, pt, at, until};
  }
  /* 거리 R 에서 가만히 놓은 돌: r = R/2 (1 + cos η). 돌려주는 값은 거리(AU) */
  const drop = (R, t) => { const w = sqrt(R ** 3 / (8 * GM)), M = t / w; if (M >= PI) return 0; let y = min(PI, M / 2 + .1); for (let i = 0; i < 40; i++) y = min(PI, max(0, y - (y + sin(y) - M) / max(1e-6, 1 + cos(y)))); return R / 2 * (1 + cos(y)); };
  const dropTime = R => PI * sqrt(R ** 3 / (8 * GM));

  /* ② */
  const pull = (r, n) => r ** -n, out = r => r ** -3;          // 안으로 당기는 힘, 바깥으로 버티는 몫(각운동량은 원 궤도의 값)
  const well = (r, n, L = 1) => L * L / (2 * r * r) + (abs(n - 1) < 1e-9 ? log(r) : -1 / ((n - 1) * r ** (n - 1)));
  const bend = n => 3 - n;                                     // 원 궤도 자리에서 유효 퍼텐셜의 두 번째 미분
  const beat = n => (n < 3 ? sqrt(3 - n) : 0);                 // 한 바퀴 도는 동안 출렁이는 횟수
  const kept = {};
  /* 거리 r0 에 가만히(반지름 방향 속도 0) 옮겨 놓은 뒤의 길. T 는 시간, 너무 가깝거나 멀면 멈춘다 */
  function track(n, r0, o = {}) {
    const L = o.L || 1, T = o.T || 6 * PI, lo = o.lo || .16, hi = o.hi || 3, key = [n, r0, L, T, lo, hi].join();
    if (kept[key]) return kept[key];
    const N = o.N || 3000, h = T / N, f = y => [y[1], L * L / y[0] ** 3 - y[0] ** -n, L / (y[0] * y[0])], add = (y, d, q) => [y[0] + d[0] * q, y[1] + d[1] * q, y[2] + d[2] * q], P = [[r0, 0, 0]];
    let end = 0;
    for (let i = 0; i < N; i++) {
      let y = P[i]; const m = max(1, Math.ceil(2 / max(.05, y[0] ** 2)));
      for (let j = 0; j < m; j++) { const q = h / m, a = f(y), b = f(add(y, a, q / 2)), c = f(add(y, b, q / 2)), d = f(add(y, c, q)); y = y.map((v, k) => v + q / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k])); if (y[0] < lo) break; }
      P.push(y);
      if (y[0] < lo) { end = -1; break; }
      if (y[0] > hi) { end = 1; break; }
    }
    const last = (P.length - 1) * h, at = t => { const x = max(0, min(P.length - 1, t / h)), i = min(P.length - 2, floor(x)), u = x - i, A = P[i], B = P[i + 1]; return {r: A[0] + (B[0] - A[0]) * u, v: A[1] + (B[1] - A[1]) * u, f: A[2] + (B[2] - A[2]) * u}; };
    return (kept[key] = {P, h, end, last, at, energy: i => P[i][1] ** 2 / 2 + well(P[i][0], n, L)});
  }
  const api = {K, GM, TAU, grav, wall, veff, ring, bed, ecc, near, far, orbit, drop, dropTime, pull, out, well, bend, beat, track};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X13_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
