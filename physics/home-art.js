/* 첫 화면의 과목 그림 다섯: HomeArt.P(g, 너비, 높이, 시각(초), 색). 색은 {main 본색, hot 눈에 띄는 색, shade 그늘}
   P 튀는 공, M 타원 궤도, E 자석의 자기력선, G 두 물결의 간섭, X 진자의 위상 공간 */
const HomeArt = (() => {
  const P2 = Math.PI * 2, {sin, cos, abs, min, max, sqrt, floor, PI} = Math;
  const dot = (g, x, y, r, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, P2); g.fill(); g.globalAlpha = 1; };
  const line = (g, P, c, w, a = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.globalAlpha = 1; };
  const fill = (g, P, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.globalAlpha = 1; };
  const run = (f, a, b, n) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));

  /* 물리학: 튀는 공. 튈 때마다 높이가 줄어든다 */
  function P(g, w, h, t, c) {
    const y0 = h * .9, H = h * .74, keep = .72, hops = 5;
    const span = []; let s = 0; for (let k = 0; k < hops; k++) { const d = sqrt(keep ** k); span.push([s, d, H * keep ** k]); s += d; }
    const at = u => { const q = u * s, [a, d, top] = span.find(([a, d]) => q <= a + d) || span[hops - 1], z = (q - a) / d; return [w * (-.1 + 1.14 * u), y0 - 4 * top * z * (1 - z)]; };
    fill(g, [[0, y0], [w, y0], [w, h], [0, h]], c.shade);
    line(g, run(at, 0, 1, 240), c.main, max(2, w * .006), .35);
    const r = min(w, h) * .062;
    for (let i = 0; i < 26; i++) { const [x, y] = at(i / 26); dot(g, x, y - r, r * .62, c.main, .42); }
    const [x, y] = at((t * .11) % 1); dot(g, x, y - r, r * 1.35, c.hot);
  }
  /* 역학과 에너지: 타원 궤도. 행성 가까이에서 빨라지고, 같은 시간에 쓸고 간 넓이가 같다 */
  function M(g, w, h, t, c) {
    const a = min(w * .56, h * .62), e = .62, b = a * sqrt(1 - e * e), cx = w * .5, cy = h * .56, tilt = -.42;
    const E = m => { let x = m; for (let i = 0; i < 9; i++) x -= (x - e * sin(x) - m) / (1 - e * cos(x)); return x; };
    const at = m => { const k = E(m), x = a * (cos(k) - e), y = b * sin(k); return [cx + a * e * .55 + x * cos(tilt) - y * sin(tilt), cy + x * sin(tilt) + y * cos(tilt)]; };
    const F = [cx + a * e * .55, cy], m0 = t * .55;
    for (let k = 0; k < 8; k++) { const q = k * P2 / 8 + .2; fill(g, [F, ...run(at, q, q + P2 / 24, 14)], c.main, .2); }
    line(g, run(at, 0, P2, 200), c.main, max(2, w * .007));
    fill(g, [F, ...run(at, m0 - P2 / 24, m0, 14)], c.hot, .85);
    const r = min(w, h) * .13;
    dot(g, F[0], F[1], r, c.main); g.save(); g.beginPath(); g.arc(F[0], F[1], r, 0, P2); g.clip(); dot(g, F[0] + r * .5, F[1] + r * .45, r, '#ffc9a8', .9); g.restore();
    const [x, y] = at(m0); dot(g, x, y, r * .36, c.hot);
  }
  /* 전자기와 양자: 막대자석의 자기력선을 따라 흐르는 점 */
  function E(g, w, h, t, c) {
    const cx = w * .5, cy = h * .52, u = min(w, h) * .5;
    g.save(); g.translate(cx, cy); g.rotate(-.5);
    const at = (L, z, s) => { const r = L * sin(z) ** 2; return [s * r * sin(z) * 1.05, -r * cos(z) * 1.05]; };
    [.55, .95, 1.5, 2.3, 3.6].forEach((L, i) => [-1, 1].forEach(s => {
      line(g, run(z => at(L * u, z, s), .03, PI - .03, 90), c.main, max(1.6, w * .005), .85 - i * .09);
      for (let k = 0; k < 3; k++) { const z = .2 + ((t * .09 / sqrt(L) + k / 3 + i * .17) % 1) * (PI - .4), [x, y] = at(L * u, z, s); dot(g, x, y, max(3, u * .035), c.hot); }
    }));
    const a = u * .15, b = u * .46;
    g.fillStyle = c.hot; g.fillRect(-a, -b, a * 2, b); g.fillStyle = c.main; g.fillRect(-a, 0, a * 2, b);
    g.restore();
  }
  /* 고급 물리학: 두 물결이 겹친 무늬. 겹쳐서 커지는 줄에 점 */
  function G(g, w, h, t, c) {
    const lam = min(w, h) * .13, d = min(w, h) * .2, y = h * 1.02, S = [[w * .5 - d, y], [w * .5 + d, y]], far = Math.hypot(w, h) * 1.1;
    for (const [sx, sy] of S) for (let r = (t * .35 % 1) * lam; r < far; r += lam) { g.globalAlpha = .62 * max(.25, 1 - r / far); g.strokeStyle = c.main; g.lineWidth = max(1.6, w * .006); g.beginPath(); g.arc(sx, sy, r, 0, P2); g.stroke(); }
    g.globalAlpha = 1;
    const p = t * .35 % 1;
    for (let i = 1; i < 22; i++) for (let k = -4; k <= 4; k++) { const r1 = (i + p) * lam, r2 = (i + k + p) * lam; if (r2 <= 0) continue; const x = (r1 * r1 - r2 * r2) / (4 * d), q = r1 * r1 - (x + d) ** 2; if (q > 0) dot(g, w * .5 + x, y - sqrt(q), max(2.4, lam * .13), c.hot, 1 - .6 * (i / 22)); }
    S.forEach(([x]) => dot(g, x, y, lam * .3, c.main));
  }
  /* 임용 물리: 진자의 각과 각속도. 안쪽은 흔들림, 바깥은 계속 돎 */
  function X(g, w, h, t, c) {
    const k = w / 9.2, v = h / 6.4, X0 = w * .5, Y0 = h * .52, xy = (q, p) => [X0 + q * k, Y0 - p * v];
    for (const H of [-.75, -.3, .25, .7]) { const q0 = Math.acos(-H), U = run(a => { const q = q0 * sin(a), p = sqrt(max(0, 2 * (H + cos(q)))); return [q, cos(a) >= 0 ? p : -p]; }, 0, P2, 160); for (const s of [-1, 0, 1]) line(g, U.map(([q, p]) => xy(q + s * P2, p)), c.main, max(1.6, w * .005), .55); }
    for (const s of [-1, 1]) { line(g, run(q => xy(q, s * 2 * abs(cos(q / 2))), -5, 5, 200), c.hot, max(2, w * .007)); for (const H of [1.5, 2.6, 4]) line(g, run(q => xy(q, s * sqrt(2 * (H + cos(q)))), -5, 5, 160), c.main, max(1.6, w * .005), .55); }
    const go = (q, p, n) => { const D = .02; for (let i = 0; i < n; i++) { p -= sin(q) * D / 2; q += p * D; p -= sin(q) * D / 2; } return [q, p]; };
    const r = min(w, h) * .042, n = floor((t * 1.1 % 40) / .02);
    [[1.3, 0], [2.3, 0]].forEach(([q, p]) => { const z = go(q, p, n); dot(g, ...xy(...z), r, c.hot); });
    [2.35, 2.9].forEach((p, i) => { let [q, z] = go(0, p, n); q = ((q + 5 + i * 3) % 10 + 10) % 10 - 5; dot(g, ...xy(q, sqrt(max(0, 2 * (p * p / 2 - 1 + cos(q))))), r, c.main); });
  }

  return {P, M, E, G, X};
})();
