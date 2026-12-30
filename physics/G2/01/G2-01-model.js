/* G2-01 전기 선속과 가우스 법칙: 기울인 면을 뚫는 선속, 닫힌 면을 드나드는 전기력선 세기.
   브라우저(window.G2_01)와 Node 테스트(tests/G2-01-model.test.cjs)에서 같이 쓴다.
   전기장 N/C, 넓이 m², 전하 nC, 자리 cm. ε₀ = 8.85×10⁻¹² C²/(N·m²), k = 9×10⁹ N·m²/C².
   전기력선은 전하들이 놓인 평면에서 그린다. 어느 닫힌 선에서나 개수가 꼭 맞도록 1 nC 마다 12개가 고르게 나오는
   평면 모형(세기 ∝ q/r)으로 선의 모양을 잡았다. 전하가 하나면 실제와 똑같은 곧은 선이다. 세기와 선속의 숫자는 모두 공간의 식으로 구한다 */
(function (root) {
  'use strict';
  const {PI, cos, sin, abs, atan2, hypot, floor, round, max, min} = Math;
  const EPS = 8.85e-12, K = 9e9, PER = 12;
  /* ── 한 면 ── */
  const AREA = .2;                                                            // 50 cm × 40 cm 틀
  const facing = (th, A = AREA) => A * cos(th * PI / 180);                    // 전기장 쪽에서 본 넓이
  const through = (E, th, A = AREA) => E * facing(th, A);                     // Φ = EA cosθ
  /* 틀의 너비를 1 로 본 전기력선의 자리. 100 N/C 마다 8개씩, 층마다 조금씩 엇갈리게 */
  const beams = E => { const n = max(1, round(E / 100)), L = []; for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) L.push({y: (i + (j + .5) / n) / 8 - .5, z: (j + .5) / n - .5}); return L; };
  const hits = (E, th) => beams(E).filter(b => abs(b.y) < abs(cos(th * PI / 180)) / 2 - 1e-9).length;

  /* ── 닫힌 면 ── */
  const field = (q, r) => K * q * 1e-9 / (r / 100) ** 2;                      // q nC, r cm → N/C
  const ball = r => 4 * PI * (r / 100) ** 2;                                  // m²
  const gauss = q => q * 1e-9 / EPS;                                          // 속에 든 전하 → 선속
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const held = (P, cs) => cs.reduce((s, c) => s + (c.q && inside(P, c.x, c.y) ? c.q : 0), 0);
  const at2 = (cs, x, y) => { let u = 0, v = 0; for (const c of cs) { const X = x - c.x, Y = y - c.y, r = max(1e-6, X * X + Y * Y); u += c.q * X / r; v += c.q * Y / r; } return [u, v]; };
  /* 전하마다 선이 나오는 각: 흐름 함수가 (k + ½)/12 인 곳. 그래서 다른 전하에 닿는 자리까지 꼭 맞는다 */
  const seeds = (cs, i) => { const c = cs[i], n = PER * abs(c.q), off = cs.reduce((s, d, j) => (j === i || !d.q ? s : s + d.q * atan2(c.y - d.y, c.x - d.x) / (2 * PI)), 0) * PER; return Array.from({length: n}, (_, k) => 2 * PI * (k + .5 - off * Math.sign(c.q)) / n); };
  function trace(cs, i, a, box) {
    const c = cs[i], d = c.q > 0 ? 1 : -1, P = [[c.x, c.y]];
    let x = c.x + .03 * cos(a), y = c.y + .03 * sin(a), end = 'inf';
    P.push([x, y]);
    const dir = (x, y) => { const [u, v] = at2(cs, x, y), r = hypot(u, v) || 1; return [d * u / r, d * v / r]; };
    for (let n = 0; n < 900; n++) {
      let near = 1e9; for (const e of cs) if (e.q) near = min(near, hypot(e.x - x, e.y - y));
      let h = min(1.2, max(.01, near * .15)), a1, b1, a2, b2, a3, b3, a4, b4;
      /* 방향이 크게 꺾이는 곳(전기장이 0 인 자리 둘레)에서는 걸음을 줄인다 */
      for (let q = 0; q < 6; q++, h /= 2) { [a1, b1] = dir(x, y); [a2, b2] = dir(x + a1 * h / 2, y + b1 * h / 2); [a3, b3] = dir(x + a2 * h / 2, y + b2 * h / 2); [a4, b4] = dir(x + a3 * h, y + b3 * h); if (a1 * a4 + b1 * b4 > .985) break; }
      x += (a1 + 2 * a2 + 2 * a3 + a4) * h / 6; y += (b1 + 2 * b2 + 2 * b3 + b4) * h / 6;
      const hit = cs.findIndex((e, j) => j !== i && e.q * c.q < 0 && hypot(e.x - x, e.y - y) < .3);
      if (hit >= 0) { P.push([cs[hit].x, cs[hit].y]); end = hit; break; }
      P.push([x, y]);
      if (x < box[0] || x > box[1] || y < box[2] || y > box[3]) break;
    }
    return {p: P, end};
  }
  const memo = new Map();
  /* 전기력선 모두. p 는 언제나 전기장 방향으로 적는다 */
  function lines(cs, box = [-70, 70, -45, 45]) {
    const L = cs.filter(c => c.q), key = L.map(c => [c.q, c.x.toFixed(2), c.y.toFixed(2)].join()).join(';') + box;
    if (memo.has(key)) return memo.get(key);
    if (memo.size > 60) memo.clear();
    const out = [];
    L.forEach((c, i) => { for (const a of seeds(L, i)) { const t = trace(L, i, a, box); if (c.q > 0) out.push(t.p); else if (t.end === 'inf') out.push(t.p.reverse()); } });
    memo.set(key, out);
    return out;
  }
  /* 선 하나가 닫힌 면을 뚫는 자리: q 는 +1 나감, −1 들어옴 */
  function cross(P, line) {
    const R = [];
    let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    let area = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) area += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    const turn = area > 0 ? 1 : -1;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i];
      if (max(a, c) < x0 || min(a, c) > x1 || max(b, d) < y0 || min(b, d) > y1) continue;
      const hit = [];
      for (let k = 0, j = P.length - 1; k < P.length; j = k++) {
        const [e, f] = P[j], u = P[k][0] - e, v = P[k][1] - f, X = c - a, Y = d - b, D = X * v - Y * u;
        if (!D) continue;
        /* 꼭짓점을 지나는 선도 한 번만 세도록 「어느 쪽에 있는가」로 가린다 */
        const A = u * (b - f) - v * (a - e) > 0, B = u * (d - f) - v * (c - e) > 0, S = X * (f - b) - Y * (e - a) > 0, T = X * (P[k][1] - b) - Y * (P[k][0] - a) > 0;
        if (A === B || S === T) continue;
        const s = ((e - a) * v - (f - b) * u) / D;
        hit.push({s, x: a + X * s, y: b + Y * s, q: D * turn > 0 ? 1 : -1, i});
      }
      hit.sort((m, n) => m.s - n.s);
      R.push(...hit);
    }
    return R;
  }
  const count = (P, L) => { let out = 0, into = 0; for (const l of L) for (const h of cross(P, l)) h.q > 0 ? out++ : into++; return {out, into, net: out - into}; };

  /* ── 면의 모양 (cm) ── */
  const N = 160, ring = r => Array.from({length: N}, (_, i) => [r * cos(2 * PI * i / N), r * sin(2 * PI * i / N)]);
  /* 점들을 잇는 매끈한 닫힌 곡선. 모난 것은 곧게 잇는다 */
  function curve(C, sharp) {
    const n = C.length;
    return Array.from({length: N}, (_, q) => {
      const u = q * n / N, i = floor(u), t = u - i, [a, b, c, d] = [C[(i + n - 1) % n], C[i], C[(i + 1) % n], C[(i + 2) % n]];
      return [0, 1].map(j => (sharp ? b[j] + (c[j] - b[j]) * t : .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    });
  }
  const BOX = [[13, -11], [13, 11], [-13, 11], [-13, -11]], BAG = [[18, 7], [17, 14], [8, 16], [-3, 17], [-13, 14], [-15, 4], [-19, -7], [-11, -14], [2, -13], [11, -17], [19, -13], [21, -5], [18, -1], [15, -6], [10, -8], [9, -3], [12, 3]];
  const HAND = [ring(10), ring(20)].map(R => Array.from({length: 8}, (_, i) => R[i * N / 8])).concat([BAG, BOX]);
  const SHAPE = [ring(10), ring(20), curve(BAG), curve(BOX, 1)];                      // 구, 큰 구, 봉지, 상자

  const api = {EPS, K, PER, AREA, facing, through, beams, hits, field, ball, gauss, inside, held, at2, lines, cross, count, ring, curve, HAND, SHAPE};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
