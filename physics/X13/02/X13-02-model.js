/* X13-02 궤도 방정식: 거리를 뒤집은 1/r 을 각 θ 의 함수로 본다. 브라우저(window.X13_02)와 Node 테스트(tests/X13-02-model.test.cjs)에서 같이 쓴다.
   ① 역제곱 힘: 거리는 AU, 각운동량 L 은 지구(1 AU 의 원)의 몇 배. 1/r = (1/L²)(1 + e cosθ). 시간은 년
   ② 역제곱 힘에 1/r³ 힘을 섞기: GM = 1, L = 1 인 단위. b 는 r = 1 에서 섞인 힘이 중력의 몇 배인지(+ 는 당기는 힘).
      u″ + (1 − b)u = 1 이라서 1/r 이 각에 대해 √(1 − b) 배로 느리게 출렁인다 */
(function (root) {
  'use strict';
  const {sqrt, cos, sin, PI, acos, hypot, min, max, floor} = Math, TAU = 2 * PI, DEG = 180 / PI;
  const mid = L => 1 / (L * L);                                 // 1/r 의 가운데 값 GMm²/L²
  const u = (L, e, th) => mid(L) * (1 + e * cos(th));
  const near = (L, e) => 1 / (mid(L) * (1 + e)), far = (L, e) => (e < 1 ? 1 / (mid(L) * (1 - e)) : Infinity);
  const make = (r1, r2) => { const a = 1 / r1, b = 1 / r2; return {L: 1 / sqrt((a + b) / 2), e: (a - b) / (a + b)}; };   // 두 끝의 거리 → 각운동량과 이심률

  /* 길 u(θ) 를 th0 에서 th1 까지 지날 때의 시간표: dt = r² dθ / h (넓이 속도가 일정하다) */
  function table(f, th0, th1, h, n = 240) {
    const t = [0], d = (th1 - th0) / n, g = q => 1 / f(q) ** 2 / h;
    for (let i = 0; i < n; i++) { const a = th0 + d * i; t.push(t[i] + d * (g(a) + 4 * g(a + d / 2) + g(a + d)) / 6); }
    const T = t[n];
    return {T, th0, th1, at(x) { let a = 0, b = n; x = min(T, max(0, x)); while (b - a > 1) { const c = floor((a + b) / 2); if (t[c] <= x) a = c; else b = c; } return th0 + d * (a + (x - t[a]) / (t[b] - t[a] || 1)); }};
  }
  /* 한 바퀴의 시간표. e 가 1 이상이면 거리 rm 에서 들어와 rm 으로 나간다 */
  function lap(L, e, rm = 6) {
    const lim = e < 1 ? PI : acos(max(-1, (1 / rm / mid(L) - 1) / e));
    return table(q => u(L, e, q), -lim, lim, TAU * L);
  }

  /* ② */
  const stiff = b => 1 - b, swing = b => 360 / sqrt(1 - b), turn = b => swing(b) - 360;
  const u2 = (b, e, th) => (1 + e * cos(sqrt(1 - b) * th)) / (1 - b), near2 = (b, e) => (1 - b) / (1 + e), far2 = (b, e) => (1 - b) / (1 - e);
  const lap2 = (b, e) => table(q => u2(b, e, q), 0, TAU / sqrt(1 - b), 1);
  const mixFor = deg => 1 - (360 / (360 + deg)) ** 2;            // 한 바퀴에 deg 만큼 돌아가게 하려면
  /* 힘을 그대로 적분한 길(확인용): 가장 가까운 자리에서 떠난다 */
  function fly(b, e, T, dt = 1e-3) {
    let r0 = near2(b, e), s = [r0, 0, 0, 1 / r0];
    const f = ([x, y, vx, vy]) => { const r = hypot(x, y), a = -(1 / r ** 2 + b / r ** 3) / r; return [vx, vy, a * x, a * y]; }, add = (p, q, k) => p.map((v, i) => v + q[i] * k), P = [s];
    for (let t = 0; t < T; t += dt) { const a = f(s), c = f(add(s, a, dt / 2)), d = f(add(s, c, dt / 2)), g = f(add(s, d, dt)); s = s.map((v, i) => v + dt * (a[i] + 2 * c[i] + 2 * d[i] + g[i]) / 6); P.push(s); }
    return P;
  }
  const energy = (b, [x, y, vx, vy]) => { const r = hypot(x, y); return (vx * vx + vy * vy) / 2 - 1 / r - b / (2 * r * r); };
  /* 비네 방정식: 길 u(θ) 에서 힘 F(L = m = 1) 을 거꾸로 셈한다 */
  const forceOf = (f, th, d = 1e-3) => -(f(th) ** 2) * ((f(th + d) - 2 * f(th) + f(th - d)) / (d * d) + f(th));

  /* 수성: 100년에 돌아가는 각(″) */
  const MERC = {all: 574, others: 531, left: 43, e: .2056};
  const spread = (sec, dist) => sec / 3600 / DEG * dist;         // 각 sec″ 이 dist 앞에서 벌어지는 길이
  const api = {TAU, DEG, mid, u, near, far, make, table, lap, stiff, swing, turn, u2, near2, far2, lap2, mixFor, fly, energy, forceOf, MERC, spread};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X13_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
