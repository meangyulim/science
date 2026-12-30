/* G2-03 전위와 전기장: 대전된 금속 공 둘레의 전위 · 기울기 · 전기장, 두 공의 전위를 수로 더하기와 전기장을 화살표로 더하기.
   브라우저(window.G2_03)와 Node 테스트(tests/G2-03-model.test.cjs)에서 같이 쓴다.
   단위: 전하 nC, 거리 m, 전위 kV, 전기장 kV/m, 일 μJ(1 nC × 1 kV), 힘 μN(1 nC × 1 kV/m). k = 9 × 10⁹ N·m²/C² → 0.009 kV·m/nC
   실에 매단 알갱이: 1 mg 에 +1 nC, g = 10 m/s² 이라 10 kV/m 에서 45° 기운다 */
(function (root) {
  'use strict';
  const {hypot, atan, PI} = Math;
  const K = .009, BALL = .05;                                          // 금속 공의 반지름 5 cm
  const kq = q => K * q;                                               // kV·m
  const V = (q, r) => kq(q) / r, E = (q, r) => kq(q) / r ** 2;
  /* 두 자리 a, b 사이에서 1 m 마다 떨어지는 전위: (kq/a − kq/b) ÷ (b − a) = kq/(ab) */
  const drop = (q, a, b) => V(q, a) - V(q, b);
  const chord = (q, a, b) => (Math.abs(b - a) < 1e-9 ? E(q, a) : drop(q, a, b) / (b - a));
  const slope = (q, r) => -E(q, r);
  const lean = e => atan(e / 10);                                      // 알갱이를 매단 실이 기운 각 (rad)
  /* 전기장 그래프를 a 에서 b 까지 n 조각으로 잘라 모으기 */
  const strips = (q, a, b, n) => Array.from({length: n}, (_, i) => { const d = (b - a) / n, r = a + d * (i + .5); return {a: a + d * i, d, E: E(q, r), dV: E(q, r) * d}; });
  const total = L => L.reduce((s, k) => s + k.dV, 0);
  /* 금속 상자(6 kV) 와 접지한 벽 사이. x 는 m */
  const BOX = {V: 6, a: .4, b: .8, end: 1.1};
  const step = x => (x <= BOX.a ? BOX.V : x >= BOX.b ? 0 : BOX.V * (BOX.b - x) / (BOX.b - BOX.a));
  const stepE = x => (x > BOX.a && x < BOX.b ? BOX.V / (BOX.b - BOX.a) : 0);

  /* ── 전하 여럿 ── cs 는 [{q, x, y}] */
  const HALF = .3;                                                     // 가운데에서 두 공까지 30 cm
  const pair = (a, b) => [{q: a, x: -HALF, y: 0}, {q: b, x: HALF, y: 0}];
  function at(cs, x, y = 0) {
    const parts = cs.map(c => { const dx = x - c.x, dy = y - c.y, r = hypot(dx, dy) || 1e-9, e = E(c.q, r); return {r, V: V(c.q, r), Ex: e * dx / r, Ey: e * dy / r, E: Math.abs(e)}; });
    const S = k => parts.reduce((s, p) => s + p[k], 0), Ex = S('Ex'), Ey = S('Ey');
    return {V: S('V'), Ex, Ey, E: hypot(Ex, Ey), parts};
  }
  const work = (q, dV) => q * dV;                                      // nC × kV = μJ
  /* 길을 따라 (전기장이 미는 힘에 맞서) 조금씩 한 일을 더한다 */
  function along(cs, path, q = 1) {
    const out = [0];
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = path[i - 1], [x2, y2] = path[i], n = 12; let w = 0;
      for (let k = 0; k < n; k++) { const u = (k + .5) / n, p = at(cs, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u); w -= q * (p.Ex * (x2 - x1) + p.Ey * (y2 - y1)) / n; }
      out.push(out[i - 1] + w);
    }
    return out;
  }
  /* 전하 q 를 반지름 R 인 고리에 고르게 펴면 가운데의 전위는 조각마다 거리가 같아 그대로 더해진다 */
  const ring = (q, R, n = 24) => Array.from({length: n}, (_, i) => ({q: q / n, x: R * Math.cos(2 * PI * i / n), y: R * Math.sin(2 * PI * i / n)}));
  const api = {K, BALL, kq, V, E, drop, chord, slope, lean, strips, total, BOX, step, stepE, HALF, pair, at, work, along, ring};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
