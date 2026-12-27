/* E11-01 등전위면: 대전된 금속 덩어리와 접지한 금속판 사이의 등전위선 지도, 점전하 둘레의 등전위선. 브라우저(window.E11_01)와 Node 테스트(tests/E11-01-model.test.cjs)에서 같이 쓴다.
   길이 cm, 전위 V, 전기장 V/m, 전하 μC(지도) · nC(점전하), 힘 mN. k = 9 × 10⁹ N·m²/C²
   지도: 원점의 전하와 판(x = −A) 너머의 거울 전하가 만드는 전위. 이웃한 선의 번호 n 이 1 씩 바뀌고 n = 6 인 등전위면을 금속 덩어리의 겉면으로 삼는다. */
(function (root) {
  'use strict';
  const {hypot, PI, cos, sin} = Math;
  const A = 11.55, UNIT = 5 / 24, TOP = 6, K = 9e9;                 // A 판까지의 거리(cm), UNIT 선 하나 사이의 전위(1/A 단위)

  /* ── 지도 ── */
  const level = (x, y) => (1 / hypot(x / A, y / A) - 1 / hypot(x / A + 2, y / A)) / UNIT;      // 등전위선의 번호
  const slope = (x, y) => {                                                                      // 번호가 줄어드는 쪽(전기장의 방향)과 그 세기(1/cm)
    const u = x / A, v = y / A, a = hypot(u, v) ** 3, b = hypot(u + 2, v) ** 3, ex = (u / a - (u + 2) / b) / UNIT / A, ey = (v / a - v / b) / UNIT / A, e = hypot(ex, ey);
    return {x: ex / e, y: ey / e, e};
  };
  const radius = (n, th) => {                                                                    // 전하에서 th 쪽으로 번호 n 인 선까지
    let a = .01, b = 200;
    if (cos(th) < 0) b = Math.min(b, A / -cos(th));
    for (let i = 0; i < 60; i++) { const r = (a + b) / 2; if (level(r * cos(th), r * sin(th)) > n) a = r; else b = r; }
    return (a + b) / 2;
  };
  const ring = (n, N = 120) => Array.from({length: N}, (_, i) => { const t = 2 * PI * i / N, r = radius(n, t); return [r * cos(t), r * sin(t)]; });
  /* 전기력선을 따라 번호가 to 인 선에 닿을 때까지의 길 */
  const run = (x, y, to, h = .02) => {
    const s = level(x, y) > to ? 1 : -1, p = [[x, y]];
    let L = 0;
    for (let i = 0; i < 4000; i++) {
      const a = slope(x, y), b = slope(x + s * a.x * h / 2, y + s * a.y * h / 2), X = x + s * b.x * h, Y = y + s * b.y * h, l0 = level(x, y), l1 = level(X, Y);
      if ((l1 - to) * s <= 0) { const k = (l0 - to) / (l0 - l1); p.push([x + (X - x) * k, y + (Y - y) * k]); return {L: L + h * k, p}; }
      x = X; y = Y; L += h;
      if (i % 8 === 7) p.push([x, y]);
    }
    return {L, p};
  };
  /* P 는 번호 2 와 3 인 선 사이(번호 2.5)를 걷는다. gap 은 그 자리에서 두 선 사이의 거리 */
  const MID = 2.5;
  const spot = th => { const r = radius(MID, th), x = r * cos(th), y = r * sin(th), u = run(x, y, 3), d = run(x, y, 2); return {th, x, y, dir: slope(x, y), gap: u.L + d.L, up: u.p, down: d.p}; };
  const memo = {};
  const at = gap => {                                                                            // 간격이 gap 인 자리(지도 위쪽 절반)
    const k = gap.toFixed(3);
    if (memo[k]) return memo[k];
    let a = 0, b = PI;
    for (let i = 0; i < 30; i++) { const t = (a + b) / 2; if (spot(t).gap > gap) a = t; else b = t; }
    return (memo[k] = spot((a + b) / 2));
  };
  const field = (dV, gap) => dV / (gap / 100);                                                   // V/m
  const push = (E, q = 1) => q * E / 1000;                                                       // μC × V/m = μN → mN
  const work = (q, dV) => q * dV;                                                                // μC × V = μJ

  /* ── 점전하: Q nC, r cm ── */
  const kQ = Q => K * Q * 1e-9;                                                                  // V·m
  const E = (Q, r) => kQ(Q) / (r / 100) ** 2, V = (Q, r) => kQ(Q) / (r / 100), rOf = (Q, v) => kQ(Q) / v * 100;
  const gap = (Q, r, dV = 10) => dV / E(Q, r) * 100;                                             // 이웃한 선까지 약 몇 cm

  /* ── 전하 여럿의 등전위선: 네모 칸마다 값이 지나는 자리를 잇는다 ── */
  const volt = (cs, x, y) => cs.reduce((s, c) => s + c.q / Math.max(.05, hypot(x - c.x, y - c.y)), 0);
  const pull = (cs, x, y) => cs.reduce((s, c) => { const dx = x - c.x, dy = y - c.y, r = Math.max(.05, hypot(dx, dy)); return [s[0] + c.q * dx / r ** 3, s[1] + c.q * dy / r ** 3]; }, [0, 0]);
  const iso = (cs, v, [x0, x1, y0, y1], nx = 110, ny = 70) => {
    const out = [], X = i => x0 + (x1 - x0) * i / nx, Y = j => y0 + (y1 - y0) * j / ny, f = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) f.push(volt(cs, X(i), Y(j)) - v);
    const F = (i, j) => f[j * (nx + 1) + i];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = [], e = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i + 1, j + 1, i, j + 1], [i, j + 1, i, j]];
      for (const [a, b, c, d] of e) { const u = F(a, b), w = F(c, d); if (u > 0 !== w > 0) { const k = u / (u - w); p.push([X(a + (c - a) * k), Y(b + (d - b) * k)]); } }
      for (let k = 0; k + 1 < p.length; k += 2) out.push([p[k], p[k + 1]]);
    }
    return out;
  };
  const api = {A, UNIT, TOP, MID, K, level, slope, radius, ring, run, spot, at, field, push, work, kQ, E, V, rOf, gap, volt, pull, iso};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E11_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
