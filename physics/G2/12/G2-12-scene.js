/* G2-12 여러 고리 회로: 전위를 높이로 세운 회로, 두 식이 그리는 두 직선, 휘트스톤 브리지. 계산은 G2-12-model.js
   왼쪽 전지는 12 V 로 두고, 전지마다 이어진 저항은 2 Ω 이다. 전류의 + 방향: I₁ 과 I₂ 는 위 매듭으로 들어오는 쪽, I₃ 은 나가는 쪽 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, times} = Flow, M = window.G2_12;
  const {min, max, abs, round, floor, PI, sin, cos, atan2, hypot, sqrt} = Math, RAD = PI / 180, TAU = 2 * PI;
  const VOL = C.blue, RES = '#7b5a2e', ONE = C.orange, ONET = C.orangeT, TWO = C.plum, SUM = C.green, POS = '#d2473a', WIRE = '#5d6a76', GREY = '#76838f', E1 = 12;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, max(.1, r), a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '252,251,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 30, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 90, h);
  };
  const page = (g, w, h, m, a = '#ebe7f6', b = '#fbf9fe') => { pen.fade(g, 0, 0, w, h, a, b); veil(g, m, h); };
  const plus = (g, x, y, r) => { pen.dot(g, x, y, r, POS); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1, r * .3)); pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', max(1, r * .3)); };
  /* 꺾은 길을 따라 가는 전하. c 는 지금까지 흐른 거리(화소) */
  const flow = (g, pts, c, r, gap) => {
    const seg = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / gap));
    for (let i = 0; i < n; i++) { let a = ((i * tot / n + c) % tot + tot) % tot, z = 0; while (a > seg[z] && z < seg.length - 1) a -= seg[z++]; const u = a / (seg[z] || 1); plus(g, mix(pts[z][0], pts[z + 1][0], u), mix(pts[z][1], pts[z + 1][1], u), r); }
  };
  const amp = v => `${trim(v, 2)} A`;
  const Q = s => M.solve(E1, s.E, s.R);

  /* ══ 1. 실험대: 세워 둔 전지 둘, 저항 토막 둘, 가운데 전구 ══ */
  const cell = (g, x, y0, y1, r, v, c) => {
    const s = g.createLinearGradient(x - r, 0, x + r, 0); s.addColorStop(0, '#2c3a45'); s.addColorStop(.35, '#5b6d7c'); s.addColorStop(1, '#26323c');
    pen.box(g, x - r * .36, y1 - r * .3, r * .72, r * .4, 3, '#c9d1d8'); pen.box(g, x - r, y1, r * 2, y0 - y1, r * .22, s);
    const t = g.createLinearGradient(x - r, 0, x + r, 0); t.addColorStop(0, c[0]); t.addColorStop(.35, c[1]); t.addColorStop(1, c[0]); pen.box(g, x - r, y1 + (y0 - y1) * .3, r * 2, (y0 - y1) * .7, r * .22, t);
    pen.text(g, '+', x, y1 + (y0 - y1) * .16, max(14, r * .8), {halo: 0, c: '#fff', w: 600}); pen.text(g, `${num(v)} V`, x, y1 + (y0 - y1) * .62, max(13, r * .56), {halo: 0, c: '#fff', w: 600});
  };
  const block = (g, x, y, L, t, hot = 0) => { const k = L * .3; pen.box(g, x - L / 2, y - k / 2, L, k, k * .2, '#f3efe6'); g.strokeStyle = '#c9bda6'; g.lineWidth = 1.4; g.setLineDash([]); g.beginPath(); g.roundRect(x - L / 2, y - k / 2, L, k, k * .2); g.stroke(); pen.box(g, x - L * .56, y - k * .28, L * .07, k * .56, 2, '#9aa6b1'); pen.box(g, x + L * .49, y - k * .28, L * .07, k * .56, 2, '#9aa6b1'); pen.text(g, t, x, y + 1, max(13, k * .66), {halo: 0, c: RES, w: 600}); };
  const bulb = (g, x, y, r, b) => {
    const cy = y - 1.7 * r; pen.box(g, x - .95 * r, y - .3 * r, 1.9 * r, .6 * r, r * .15, '#4a5663');
    if (b > .02) { const G = r * (1.5 + 1.6 * b), s = g.createRadialGradient(x, cy, r * .3, x, cy, G); s.addColorStop(0, `rgba(255,206,64,${.3 + .55 * b})`); s.addColorStop(1, 'rgba(255,220,110,0)'); pen.dot(g, x, cy, G, s); }
    pen.box(g, x - .38 * r, y - .95 * r, .76 * r, .68 * r, r * .1, '#b9c2cb'); for (let i = 0; i < 3; i++) pen.line(g, [[x - .38 * r, y - (.82 - i * .17) * r], [x + .38 * r, y - (.88 - i * .17) * r]], '#8794a0', max(1, r * .05));
    const s = g.createRadialGradient(x - r * .3, cy - r * .35, r * .1, x, cy, r); s.addColorStop(0, '#fff'); s.addColorStop(1, b > .02 ? `rgb(255,${round(mix(246, 212, b))},${round(mix(226, 92, b))})` : '#e2e7ee');
    g.beginPath(); g.arc(x, cy, r, .68 * PI, 2.32 * PI); g.lineTo(x + .32 * r, y - .92 * r); g.lineTo(x - .32 * r, y - .92 * r); g.closePath(); g.fillStyle = s; g.fill(); g.strokeStyle = '#8794a0'; g.lineWidth = max(1.6, r * .06); g.stroke();
    pen.line(g, Array.from({length: 25}, (_, i) => [x - r * .42 + i / 24 * r * .84, cy + sin(i / 24 * PI * 6) * r * .16]), b > .02 ? '#d97a14' : '#7b8792', max(1.5, r * .08));
  };
  /* o {dark 답을 가림, q 전류} */
  const board = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, H = h - A.y0, q = Q(s), R = clamp(round(s.R), 1, 10), yb = A.y0 + H * (small ? .88 : .86), yt = A.y0 + H * (small ? .25 : .22), xl = A.x0 + W * .13, xr = A.x0 + W * .87, xm = (xl + xr) / 2, lw = small ? 3.4 : 6, r = small ? 17 : 36, c = m.mem.c || [0, 0, 0], k = small ? 5 : 9, cr = small ? 3.8 : 6.6, gp = small ? 26 : 46;
    page(g, w, h, m); pen.fade(g, 0, yb - (small ? 6 : 12), w, h - yb + 12, '#e4d7c3', '#d6c5a8'); veil(g, m, h);
    pen.line(g, [[xl, yb], [xl, yt], [xr, yt], [xr, yb], [xl, yb]], WIRE, lw); pen.line(g, [[xm, yt], [xm, yb]], WIRE, lw);
    if (!o.dark) { flow(g, [[xm, yb], [xl, yb], [xl, yt], [xm, yt]], c[0] * k, cr, gp); flow(g, [[xm, yb], [xr, yb], [xr, yt], [xm, yt]], c[1] * k, cr, gp); flow(g, [[xm, yt], [xm, yb]], c[2] * k, cr, gp); }
    const L = small ? 54 : 104; block(g, mix(xl, xm, .5), yt, L, '2 Ω'); block(g, mix(xm, xr, .5), yt, L, '2 Ω');
    cell(g, xl, yb - lw, mix(yt, yb, .42), r, E1, ['#2f6b52', '#58a583']); cell(g, xr, yb - lw, mix(yt, yb, .5), r * .92, s.E, ['#8a5a20', '#d19a4a']);
    bulb(g, xm, mix(yt, yb, .82), small ? 16 : 34, o.dark ? 0 : clamp(q.I3 * q.V / 26, .06, 1));
    pen.text(g, `${num(R)} Ω`, xm + (small ? 24 : 46), mix(yt, yb, .84), fs, {al: 'left', c: RES, w: 600});
    pen.dot(g, xm, yt, small ? 5 : 9, C.ink); pen.dot(g, xm, yb, small ? 5 : 9, C.ink);
    const Y = yt - (small ? 18 : 38), arrow = (x, y, v, col, t, vert) => { const l = small ? 24 : 52, d = v < 0 ? -1 : 1; if (vert) pen.arrow(g, x, y - d * l / 2, x, y + d * l / 2, col, small ? 3.6 : 6); else pen.arrow(g, x - d * t * l / 2, y, x + d * t * l / 2, y, col, small ? 3.6 : 6); };
    if (!o.dark) {
      const X1 = mix(xl, xm, .5), X2 = mix(xm, xr, .5); if (abs(q.I1) > .01) arrow(X1 - (small ? 22 : 44), Y, q.I1, ONE, 1); if (abs(q.I2) > .01) arrow(X2 - (small ? 26 : 48), Y, q.I2, TWO, -1);
      pen.text(g, amp(q.I1), X1 - (small ? 4 : 6), Y, fs + (small ? 0 : 3), {al: 'left', c: ONET, w: 600}); pen.text(g, amp(abs(q.I2)), X2 - (small ? 8 : 10), Y, fs + (small ? 0 : 3), {al: 'left', c: TWO, w: 600});
      arrow(xm - (small ? 26 : 56), mix(yt, yb, .34), q.I3, SUM, 1, 1); pen.text(g, amp(q.I3), xm - (small ? 34 : 70), mix(yt, yb, .34), fs + (small ? 0 : 3), {al: 'right', c: SUM, w: 600});
    } else if (o.dark === 1) pen.chip(g, '어느 쪽으로?', mix(xm, xr, .5), Y - (small ? 5 : 0), fs, {c: TWO, W: w});
    else if (o.dark === 3) { const X2 = mix(xm, xr, .5); arrow(X2 - (small ? 32 : 62), Y, 1, '#b7a3c2', -1); pen.text(g, small ? '−0.6 A' : '정한 방향, −0.6 A', X2 - (small ? 14 : 24), Y, fs + (small ? 0 : 2), {al: 'left', c: TWO, w: 600}); }
  };
  /* 매듭을 크게: 2초마다 왼쪽에서 5개, 오른쪽에서 2개가 들어와 아래로 7개 */
  const knot = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, x = A.x0 + W * .47, y = A.y0 + H * .34, lw = small ? 26 : 54, T = 4, t = still ? 3.4 : m.t % (T + 1.2), r = small ? 7 : 14, X0 = A.x0 + W * .03, X1 = A.x0 + W * .94, Y1 = h + lw;
    page(g, w, h, m); const pipe = (p, c, q) => pen.line(g, p, c, q);
    for (const [c, q] of [['#8a6238', lw + (small ? 5 : 9)], ['#dba773', lw]]) { pipe([[small ? -lw : X0, y], [w + lw, y]], c, q); pipe([[x, y], [x, Y1]], c, q); }
    const go = (n, from, col) => { for (let i = 0; i < n; i++) { const t0 = (i + .5) / n * T, u = (t - t0 + 1.1) / 1.1; if (u > 0 && u < 1) plus(g, mix(from[0], x, u), mix(from[1], y, u), r); } };
    go(5, [small ? -r : X0, y]); go(2, [w + r, y]);
    const outs = [...Array.from({length: 5}, (_, i) => (i + .5) / 5 * T), ...Array.from({length: 2}, (_, i) => (i + .5) / 2 * T)].sort((a, b) => a - b); outs.forEach((t0, i) => { const t1 = t0 + (i === 3 ? .12 : 0), u = (t - t1) / 1.1; if (u >= 0 && u < 1) plus(g, x, mix(y, Y1, u), r); });
    const inn = (n, d) => Array.from({length: n}, (_, i) => (i + .5) / n * T).filter(q => t >= q + d).length, a = inn(5, 0), b = inn(2, 0), c = outs.filter(q => t >= q + .1).length;
    const row = (n, N, X, Y, col, al) => { const st = small ? 14 : 28; for (let i = 0; i < N; i++) { const xx = X + (al === 'right' ? -(N - 1 - i) : i) * st; if (i < n) pen.dot(g, xx, Y, small ? 5 : 10, col); else ring(g, xx, Y, small ? 4 : 8, '#cfc8dc', 1.6); } };
    const yy = y - lw / 2 - (small ? 18 : 40); row(a, 5, X0 + (small ? 8 : 20), yy, ONE); row(b, 2, X1 - (small ? 34 : 66), yy, TWO); row(c, 7, x + lw / 2 + (small ? 18 : 40), A.y0 + H * .74, SUM);
    pen.text(g, small ? 'I₁ 2.5 A' : '들어오는 I₁ = 2.5 A', X0 + (small ? 2 : 10), y + lw / 2 + (small ? 18 : 36), fs + (small ? 0 : 3), {al: 'left', halo: 0, c: ONET, w: 600}); pen.text(g, small ? 'I₂ 1 A' : '들어오는 I₂ = 1 A', X1 - (small ? 2 : 10), y + lw / 2 + (small ? 18 : 36), fs + (small ? 0 : 3), {al: 'right', halo: 0, c: TWO, w: 600}); pen.text(g, small ? '나가는 I₃ 3.5 A' : '나가는 I₃ = 3.5 A', x + lw / 2 + (small ? 14 : 32), A.y0 + H * .74 + (small ? 22 : 42), fs + (small ? 0 : 3), {al: 'left', halo: 0, c: SUM, w: 600});
  };

  /* ══ 전위를 높이로 세운 회로 ══ */
  /* 비스듬히 본 모습. 좌우로 놓인 평평한 길은 화면에서도 꼭 수평이다. k 는 앞쪽이 옆으로 밀리는 정도 */
  const eye = (x, y, z, k, e) => { const ce = cos(e), se = sin(e); return p => [x + (p[0] + k * p[2]) * z, y - (p[1] * ce - p[2] * se) * z]; };
  const HS = 2.05 / 15, geo3 = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, z = min(W / 4.95, H / 3.62); return {W, H, z, V: eye(A.x0 + W * .5, A.y0 + H * (small ? .755 : .755), z, -.36, 27 * RAD)}; };
  const lift = (g, a, b, r, c, v, small) => {
    /* 들어 올리는 전지: 바닥에서 전압만큼 높은 기둥 */
    const s = g.createLinearGradient(a[0] - r, 0, a[0] + r, 0); s.addColorStop(0, c[0]); s.addColorStop(.35, c[1]); s.addColorStop(1, c[0]); oval(g, a[0], a[1], r, r * .42, c[0]); g.fillStyle = s; g.fillRect(a[0] - r, b[1], r * 2, a[1] - b[1]); oval(g, a[0], b[1], r, r * .42, '#dfe5ea'); oval(g, a[0], b[1] - r * .16, r * .4, r * .17, '#aab5bf');
    for (let i = 1; i < v; i++) { const y = mix(a[1], b[1], i / v); g.beginPath(); g.ellipse(a[0], y, r, r * .42, 0, .1, PI - .1); g.strokeStyle = i % 3 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.stroke(); }
  };
  const ramp = (g, V, a, b, side, small, c = '#c69a5f') => { const k = .15, P = (p, s) => V([p[0] + side[0] * s, p[1], p[2] + side[1] * s]), n = 9, q = [P(a, -k), P(b, -k), P(b, k), P(a, k)]; pen.area(g, q.map(([x, y]) => [x, y + (small ? 3 : 6)]), 'rgba(90,65,30,.55)'); pen.area(g, q, c); for (let i = 1; i < n; i++) { const p = [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), mix(a[2], b[2], i / n)]; pen.line(g, [P(p, -k), P(p, k)], 'rgba(255,248,230,.65)', small ? 1 : 1.8); } pen.line(g, [q[0], q[1]], '#8a6238', small ? 1.4 : 2.4); pen.line(g, [q[3], q[2]], '#8a6238', small ? 1.4 : 2.4); };
  const raised = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, {V, z} = geo3(m), q = Q(s), a = E1 * HS, b = s.E * HS, v = q.V * HS, lw = small ? 3 : 5.5, c = m.mem.c || [0, 0, 0], dim = o.loop;
    page(g, w, h, m, '#e9e9f6');
    const fl = [[-2.45, 0, -1.45], [2.45, 0, -1.45], [2.45, 0, 1.4], [-2.45, 0, 1.4]].map(V); pen.area(g, fl.map(([x, y]) => [x, y + (small ? 4 : 9)]), '#a9bd98'); pen.area(g, fl, '#dbe8d1');
    /* 바닥의 그림자 */
    const gl = p => pen.line(g, p.map(V), '#c2d3b5', small ? 3 : 6); gl([[-2, 0, 1], [-2, 0, -1], [2, 0, -1], [2, 0, 1]]); gl([[0, 0, -1], [0, 0, 1]]);
    const drop = p => pen.line(g, [V(p), V([p[0], 0, p[2]])], '#8d9c80', small ? 1.2 : 1.8, [4, 4]); drop([-2, a, -1]); drop([0, v, -1]); drop([2, b, -1]);
    const wire = (...p) => pen.line(g, p.map(V), WIRE, lw), al = (on, f) => { g.save(); if (dim && !on) g.globalAlpha = .32; f(); g.restore(); };
    al(1, () => ramp(g, V, [-2, a, -1], [0, v, -1], [0, 1], small)); al(0, () => ramp(g, V, [2, b, -1], [0, v, -1], [0, 1], small));
    const r = z * .2;
    al(1, () => { wire([-2, a, -1], [-2, a, 0]); lift(g, V([-2, 0, 0]), V([-2, a, 0]), r, ['#2f6b52', '#5fae8b'], E1, small); wire([-2, 0, .2], [-2, 0, 1], [0, 0, 1]); });
    al(1, () => ramp(g, V, [0, v, -1], [0, 0, 1], [1, 0], small));
    al(0, () => { wire([2, b, -1], [2, b, 0]); lift(g, V([2, 0, 0]), V([2, b, 0]), r, ['#8a5a20', '#d9a352'], round(s.E), small); wire([2, 0, .2], [2, 0, 1], [0, 0, 1]); });
    const p1 = [[0, 0, 1], [-2, 0, 1], [-2, 0, 0], [-2, a, 0], [-2, a, -1], [0, v, -1]].map(V), p2 = [[0, 0, 1], [2, 0, 1], [2, 0, 0], [2, b, 0], [2, b, -1], [0, v, -1]].map(V), p3 = [[0, v, -1], [0, 0, 1]].map(V), cr = small ? 3.4 : 6, gp = small ? 27 : 46, k = small ? 5 : 9;
    if (!o.loop) { flow(g, p1, c[0] * k, cr, gp); flow(g, p2, c[1] * k, cr, gp); flow(g, p3, c[2] * k, cr, gp); }
    pen.dot(g, ...V([0, v, -1]).slice(0, 2), small ? 4.6 : 8, C.ink); pen.dot(g, ...V([0, 0, 1]).slice(0, 2), small ? 4.6 : 8, C.ink);
    if (o.loop) {
      /* 한 바퀴 걷는 사람 */
      const P = [[0, 0, 1], [-2, 0, 1], [-2, 0, 0], [-2, a, 0], [-2, a, -1], [0, v, -1], [0, 0, 1]], D = [1.2, .7, 1.7, .6, 1.8, 1.8], tot = D.reduce((x, y) => x + y, 0); let t = still ? 5.2 : m.t % (tot + 1), i = 0; t = min(t, tot - 1e-6); while (i < 5 && t > D[i]) t -= D[i++]; const u = t / D[i], p = P[i].map((x, j) => mix(x, P[i + 1][j], u)), xy = V(p), H = p[1] / HS;
      pen.line(g, [...P.slice(0, i + 1), p].map(V), 'rgba(31,127,76,.75)', small ? 3.4 : 6);
      const S = z * .42; walker(g, xy[0], xy[1], S, still ? .4 : m.t * 7); pen.chip(g, `높이 ${trim(H)} V`, xy[0] - S * .3, xy[1] - S * (small ? 1.3 : .95), fs + (small ? 0 : 1), {al: 'right', c: SUM, W: w});
      if (!small) { pen.chip(g, '전지: 12 V 오르기', V([-2, a * .55, 0])[0] + r * 1.4, V([-2, a * .55, 0])[1], 15, {al: 'left', c: '#2f6b52'}); const n = V([-1, (a + v) / 2, -1]); pen.chip(g, `저항 2 Ω: ${trim(E1 - q.V)} V 내려가기`, n[0], n[1] - 42, 15, {c: RES}); const e = V([0, v * .5, 0]); pen.chip(g, `저항 ${num(s.R)} Ω: ${trim(q.V)} V 내려가기`, e[0] + 26, e[1] + 4, 15, {al: 'left', c: RES}); }
      return {V, q};
    }
    /* 높이와 전류 */
    const hi = (p, t, al, dx, dy = 0) => { const n = V(p); pen.chip(g, t, n[0] + dx, n[1] + dy, fs, {al, c: VOL, W: w}); };
    if (o.lab !== 0) {
      hi([-2, a, 0], '12 V', 'center', 0, -r * .7 - (small ? 11 : 20)); hi([2, b, 0], `${num(s.E)} V`, 'center', o.k ? (small ? 0 : 0) : 0, -r * .7 - (small ? (o.k ? 25 : 11) : o.k ? 42 : 20)); hi([0, v, -1], `${trim(q.V)} V`, 'center', 0, -(small ? 17 : 30));
      const at = (p, v, c, dx, dy, al = 'center') => { const n = V(p); pen.text(g, amp(v), n[0] + dx, n[1] + dy, fs + (small ? 0 : 2), {c, w: 600, al}); };
      at([-1, 0, 1], q.I1, ONET, 0, small ? 13 : 24); at([1, 0, 1], q.I2, TWO, 0, small ? 13 : 24); at([0, v * .45, .1], q.I3, SUM, small ? 14 : 28, small ? 2 : 4, 'left');
    }
    return {V, q};
  };
  const walker = (g, x, y, S, t) => { const L = (a, b, c, k) => pen.line(g, [[x + a[0] * S, y - a[1] * S], [x + b[0] * S, y - b[1] * S]], c, k * S), q = sin(t) * .12; L([0, .4], [q, .02], '#33475c', .1); L([0, .4], [-q, .02], '#33475c', .1); L([0, .44], [0, .68], '#d9640c', .2); L([0, .64], [-q * 1.2, .44], '#f1c7a1', .07); L([0, .64], [q * 1.2 + .06, .46], '#f1c7a1', .07); pen.dot(g, x, y - .84 * S, .11 * S, '#f1c7a1'); g.beginPath(); g.arc(x, y - .86 * S, .115 * S, PI, 0); g.fillStyle = '#b3392b'; g.fill(); };

  /* 한 바퀴의 높이를 길게 펼친 그림 둘 */
  const unroll = (g, w, h, m) => {
    const {A, small, fs, s} = m, q = Q(s), x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 30), H = h - A.y0 - (small ? 8 : 26), gp = small ? 6 : 14, ch = (H - gp) / 2;
    page(g, w, h, m);
    [[E1, q.I1, 'I₁', ONE, ONET, '왼쪽 고리', ['#2f6b52', '#5fae8b']], [s.E, q.I2, 'I₂', TWO, TWO, '오른쪽 고리', ['#8a5a20', '#d9a352']]].forEach(([E, I, n, c, ct, t, bc], i) => {
      const y0 = A.y0 + (small ? 0 : 6) + i * (ch + gp), l = small ? 58 : 132, X = u => x0 + l + (W - l - (small ? 8 : 20)) * u, base = y0 + ch - (small ? 13 : 26), Y = v => base - v * (ch - (small ? 30 : 58)) / 12.4;
      card(g, x0, y0, W, ch); pen.text(g, t, x0 + (small ? 6 : 18), y0 + (small ? 14 : 26), small ? 13 : 16, {al: 'left', halo: 0, w: 600});
      pen.text(g, small ? '' : `${num(E)} = 2${n} + ${num(s.R)}I₃`, x0 + 18, y0 + 56, 17, {al: 'left', halo: 0, w: 600, c: VOL}); if (small) { pen.text(g, `${num(E)} =`, x0 + 6, y0 + 36, 13, {al: 'left', halo: 0, w: 600, c: VOL}); pen.text(g, `2${n} + ${num(s.R)}I₃`, x0 + 6, y0 + 54, 13, {al: 'left', halo: 0, w: 600, c: VOL}); }
      pen.line(g, [[X(0), base], [X(1), base]], '#c9c2d8', 1.6);
      const P = [[0, 0], [.1, 0], [.1, E], [.2, E], [.52, q.V], [.62, q.V], [.94, 0], [1, 0]], xy = P.map(([u, v]) => [X(u), Y(v)]); pen.area(g, xy, 'rgba(35,96,196,.09)');
      const bw = small ? 5 : 10; g.fillStyle = bc[1]; g.fillRect(X(.1) - bw, Y(E), bw * 2, base - Y(E)); g.fillStyle = bc[0]; g.fillRect(X(.1) + bw * .4, Y(E), bw * .6, base - Y(E));
      pen.line(g, [xy[0], xy[1]], WIRE, small ? 3 : 5); pen.line(g, [xy[2], xy[3]], WIRE, small ? 3 : 5); pen.line(g, [xy[3], xy[4]], '#c08a45', small ? 5 : 9); pen.line(g, [xy[4], xy[5]], WIRE, small ? 3 : 5); pen.line(g, [xy[5], xy[6]], '#c08a45', small ? 5 : 9); pen.line(g, [xy[6], xy[7]], WIRE, small ? 3 : 5);
      pen.text(g, `+${num(E)} V`, X(.1) + (small ? 9 : 16), Y(E * .42), small ? 13 : 16, {al: 'left', c: bc[0], w: 600});
      pen.text(g, small ? `2${n}` : `2 Ω × ${n}`, X(.27), Y(q.V) + (small ? 8 : 16), small ? 13 : 16, {al: 'left', c: ct, w: 600}); pen.text(g, small ? `${num(s.R)}I₃` : `${num(s.R)} Ω × I₃`, X(.66), base - (small ? 11 : 20), small ? 13 : 16, {al: 'left', c: SUM, w: 600});
      const D = [.6, 1.3, .5, 1.6, .5, 1.8, .4], tot = 6.7; let t1 = still ? 3 : m.t % (tot + .9), j = 0; t1 = min(t1, tot - 1e-6); while (j < 6 && t1 > D[j]) t1 -= D[j++]; const u = t1 / D[j]; walker(g, mix(xy[j][0], xy[j + 1][0], u), mix(xy[j][1], xy[j + 1][1], u) - 1, small ? 24 : 50, m.t * 7);
    });
  };
  /* 두 직선이 만나는 점. 가로 I₁, 세로 I₂ */
  const cross = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, q = Q(s), x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 30), H = h - A.y0 - (small ? 8 : 26), y0 = A.y0 + (small ? 0 : 6), gw = W * (small ? .6 : .58), l = small ? 24 : 46, X = v => x0 + l + (gw - l - (small ? 10 : 22)) * v / 5, Y = v => y0 + (small ? 22 : 40) + (H - (small ? 40 : 76)) * (3 - v) / 5;
    page(g, w, h, m); card(g, x0, y0, gw, H);
    for (let i = -2; i <= 3; i++) { pen.line(g, [[X(0), Y(i)], [X(5), Y(i)]], i ? '#eeebf4' : '#8b97a2', i ? 1.2 : 1.8); pen.text(g, num(i), X(0) - (small ? 5 : 10), Y(i), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } for (let i = 1; i <= 5; i++) { pen.line(g, [[X(i), Y(-2)], [X(i), Y(3)]], '#eeebf4', 1.2); pen.text(g, `${i}`, X(i), Y(0) + (small ? 10 : 15), small ? 13 : 15, {halo: 3, c: C.soft}); }
    pen.line(g, [[X(0), Y(-2)], [X(0), Y(3)]], '#8b97a2', 1.8); pen.text(g, small ? 'I₂ (A)' : 'I₂ (A)', x0 + (small ? 5 : 14), y0 + (small ? 11 : 20), small ? 13 : 16, {al: 'left', halo: 0, c: TWO, w: 600}); pen.text(g, 'I₁ (A)', X(5), Y(-2) + (small ? 9 : 18), small ? 13 : 16, {al: 'right', halo: 0, c: ONET, w: 600});
    const on = still ? 1 : clamp((m.t - .3) / 1.1, 0, 1), on2 = still ? 1 : clamp((m.t - 1.5) / 1.1, 0, 1);
    g.save(); g.beginPath(); g.rect(X(0), Y(3), X(5) - X(0), Y(-2) - Y(3)); g.clip();
    if (s.R > .1) { pen.line(g, [[X(0), Y(M.line1(E1, s.R, 0))], [X(5 * on), Y(M.line1(E1, s.R, 5 * on))]], '#2f8f6b', small ? 3 : 5); pen.line(g, [[X(0), Y(M.line2(s.E, s.R, 0))], [X(5 * on2), Y(M.line2(s.E, s.R, 5 * on2))]], '#c48428', small ? 3 : 5); }
    g.restore();
    if (on2 >= 1 && !o.hide) { const p = [X(q.I1), Y(q.I2)]; pen.line(g, [p, [p[0], Y(0)]], ONE, small ? 1.4 : 2.2, [5, 4]); pen.line(g, [p, [X(0), p[1]]], TWO, small ? 1.4 : 2.2, [5, 4]); pen.dot(g, ...p, small ? 7 : 12, '#fff'); pen.dot(g, ...p, small ? 5 : 9, C.ink); pen.chip(g, `(${trim(q.I1, 2)}, ${trim(q.I2, 2)})`, p[0] + (small ? 8 : 16), p[1] + (q.I2 < 0 ? 1 : -1) * (small ? 13 : 24), small ? 13 : 16, {al: 'left', W: x0 + gw}); }
    const cx = x0 + gw + (small ? 6 : 14), cw = x0 + W - cx; return {cx, cw, y0, H, q, on2};
  };
  const eqs = (g, m, K) => {
    const {small, s} = m, {cx, cw, y0, H, q, on2} = K, px = small ? 13 : 17, a = 2 + s.R, R = s.R, f = v => trim(v, 1);
    card(g, cx, y0, cw, H);
    [['왼쪽 고리', `${E1} = ${f(a)}I₁ + ${f(R)}I₂`, '#1f7253'], ['오른쪽 고리', `${f(s.E)} = ${f(R)}I₁ + ${f(a)}I₂`, '#94601a']].forEach(([t, e, c], i) => { const y = y0 + H * (.12 + i * .235); pen.line(g, [[cx + (small ? 8 : 18), y], [cx + (small ? 22 : 46), y]], i ? '#c48428' : '#2f8f6b', small ? 3 : 5); pen.text(g, t, cx + (small ? 27 : 56), y, small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, e, cx + (small ? 8 : 18), y + (small ? 19 : 32), px, {al: 'left', halo: 0, w: 600, c}); });
    pen.line(g, [[cx + 10, y0 + H * .575], [cx + cw - 10, y0 + H * .575]], '#e4dfec', 1.5);
    [['I₁', q.I1, ONET], ['I₂', q.I2, TWO], ['I₃', q.I3, SUM]].forEach(([n, v, c], i) => { const y = y0 + H * (.66 + i * .118); pen.text(g, n, cx + (small ? 8 : 18), y, px, {al: 'left', halo: 0, w: 600, c}); pen.text(g, on2 >= 1 ? amp(v) : '?', cx + cw - (small ? 8 : 18), y, small ? 14 : 19, {al: 'right', halo: 0, w: 600, c}); if (i === 2 && !small) pen.text(g, 'I₁ + I₂', cx + 52, y, 15, {al: 'left', halo: 0, c: C.soft}); });
  };
  /* 음수의 뜻: 처음 정한 방향(점선)과 실제 방향 */
  const flip = (g, m, K) => {
    const {small, s} = m, {cx, cw, y0, H, q} = K, x = cx + cw * .36, r = small ? 15 : 34, yb = y0 + H * .84, yt = y0 + H * .4, X = cx + cw * .74;
    card(g, cx, y0, cw, H); pen.line(g, [[x, yb], [x, y0 + H * .12]], WIRE, small ? 4 : 7); cell(g, x, yb, yt, r, s.E, ['#8a5a20', '#d19a4a']);
    if (!still || 1) for (let i = 0; i < 3; i++) { const u = ((still ? .3 : m.t * .22) + i / 3) % 1; plus(g, x, mix(y0 + H * .12, yt - r * .4, u), small ? 4 : 7.4); }
    pen.line(g, [[X - (small ? 9 : 22), yb - 4], [X - (small ? 9 : 22), yt + (small ? 14 : 24)]], '#b7a3c2', small ? 2.4 : 4, [6, 5]); pen.area(g, [[X - (small ? 9 : 22), yt], [X - (small ? 16 : 34), yt + (small ? 14 : 25)], [X - (small ? 2 : 10), yt + (small ? 14 : 25)]], '#b7a3c2');
    pen.arrow(g, X + (small ? 12 : 26), yt, X + (small ? 12 : 26), yb - 4, TWO, small ? 5 : 9);
    pen.text(g, '정한', X - (small ? 17 : 24), y0 + H * .29, small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, '실제', X + (small ? 19 : 26), y0 + H * .29, small ? 13 : 15, {halo: 0, c: TWO, w: 600});
    pen.text(g, small ? '0.6 A 충전 중' : '0.6 A로 충전되는 중', cx + cw / 2, y0 + H * .93, small ? 13 : 16, {halo: 0, c: TWO, w: 600});
  };

  const loops = {
    k: '두 고리', nick: '높이와 매듭', s: {E: 9, R: 2}, b: {E: 9, R: 2}, act: 'R', cols: '1fr 1.1fr 1.05fr 1fr',
    n: {
      E: {i: 1, at: [0, 0], n: '오른쪽 전지', u: 'V', min: 3, max: 15, step: 1, x0: 0, c: '#b5741c', t: '#8f5a12'},
      R: {i: 1, at: [0, 1], n: '가운데 저항', u: 'Ω', min: 1, max: 10, step: 1, x0: 0, c: RES},
      V: {at: [1, .5], n: '위 매듭의 높이', u: 'V', d: 1, fmt: v => trim(v), c: VOL, f: s => Q(s).V, lo: () => 0, e: s => `${tint(RES, num(s.R) + ' Ω')} × ${tint(SUM, trim(Q(s).I3, 2) + ' A')}`},
      I1: {at: [2, 0], n: '왼쪽 전류 I₁', u: 'A', d: 2, fmt: v => trim(v, 2), c: ONE, t: ONET, f: s => Q(s).I1, e: s => `(12 V − ${tint(VOL, trim(Q(s).V) + ' V')}) ÷ 2 Ω`},
      I2: {at: [2, 1], n: '오른쪽 전류 I₂', u: 'A', d: 2, fmt: v => trim(v, 2), c: TWO, f: s => Q(s).I2, lo: s => min(0, ...[1, 5, 10].map(R => Q({...s, R}).I2), Q({...s, E: 3}).I2) * 1.1, tag: (s, b) => (Q(s).I2 < -.004 ? '거꾸로' : Q(b).I2 > .004 && (s.E !== b.E || s.R !== b.R) ? times(Q(s).I2 / Q(b).I2) : ''), e: s => `(${tint('#8f5a12', num(s.E) + ' V')} − ${tint(VOL, trim(Q(s).V) + ' V')}) ÷ 2 Ω`},
      I3: {at: [3, .5], n: '가운데 전류 I₃', u: 'A', d: 2, fmt: v => trim(v, 2), c: SUM, f: s => Q(s).I3, lo: () => 0, e: s => { const q = Q(s); return `${tint(ONET, trim(q.I1, 2))} ${q.I2 < -.004 ? '−' : '+'} ${tint(TWO, trim(abs(q.I2), 2))}`; }},
    },
    l: [['E', 'V', '높이면 올라가요'], ['R', 'V'], ['V', 'I1', '높이 차이만큼'], ['V', 'I2'], ['I1', 'I3', '들어온 만큼'], ['I2', 'I3']],
    steps: [
      {
        k: '예상', h: '12 V 옆에 6 V 전지를 이으면<br>6 V 쪽 전류는 어디로 흐를까요?', p: '전지 둘이 전구 하나에 나란히 이어져 있어요. 전지마다 2 Ω 저항이 붙어 있고, 전구는 4 Ω이에요.',
        s: {E: 6, R: 4}, b: {E: 6, R: 4}, show: [], fix: 1, ui: {board: 1, dark: 1}, ask: ['위로 나온다', '흐르지 않는다', '거꾸로 들어간다'],
        a: {h: '6 V 전지로는<br>거꾸로 흘러 들어가요', show: [], ui: {board: 1}, p: ['전지면 언제나 전류를 내보낼 것 같지요. 그런데 옆의 전지가 더 세면 밀려요.', '밀고 버티는 힘이 꼭 맞을 때만 그래요. 지금은 0.6 A가 거꾸로 들어가요.', '맞아요. 센 전지가 약한 전지를 충전하고 있어요. 얼마나 흐르는지는 어떻게 알까요?']},
        go: '어떻게 구할까요?',
      },
      {
        k: '매듭', h: '갈라지는 곳에서는<br>들어온 만큼 나가요', p: '9 V 전지와 2 Ω 전구로 바꾸고 위 매듭을 크게 봤어요. 전하는 매듭에 쌓이지도 사라지지도 않아요. 그래서 2.5 A와 1 A가 들어오면 3.5 A가 나가요. <b>키르히호프 제1법칙</b>이에요.',
        s: {E: 9, R: 2}, b: {E: 9, R: 2}, show: ['I1', 'I2', 'I3'], lit: ['I1', 'I2', 'I3'], fix: 1, ui: {knot: 1},
      },
      {
        k: '한 바퀴', h: '한 바퀴 돌아오면<br>높이가 제자리예요', p: '전위를 높이로 세운 회로예요. 전지에서 올라가고 저항에서 내려가요. 등산로처럼 어디로 돌아도 제자리에 오면 오른 만큼 내려온 거예요. <b>키르히호프 제2법칙</b>이에요.',
        s: {E: 9, R: 2}, b: {E: 9, R: 2}, show: ['V', 'I1', 'I2', 'I3'], lit: ['V'], fix: 1, ui: {raised: 1, loop: 1},
      },
      {
        k: '식 두 개', h: '고리마다 「오른 높이 =<br>내려온 높이」를 적어요', p: '전류를 아직 모른다고 하고 I₁, I₂, I₃으로 적어요. 내려온 높이는 저항 × 전류예요. 매듭에서 I₃ = I₁ + I₂이니 모르는 것은 둘뿐이에요.',
        s: {E: 9, R: 2}, b: {E: 9, R: 2}, show: [], lit: ['E', 'R'], fix: 1, ui: {unroll: 1},
      },
      {
        k: '두 직선', h: '두 식이 함께 맞는 곳은<br>한 점뿐이에요', p: 'I₃ 자리에 I₁ + I₂를 넣으면 식마다 직선 하나가 돼요. 두 직선이 만나는 점이 답이에요. I₁ = 2.5 A, I₂ = 1 A, 더하면 I₃ = 3.5 A예요.',
        s: {E: 9, R: 2}, b: {E: 9, R: 2}, show: ['I1', 'I2', 'I3'], lit: ['I1', 'I2', 'I3'], fix: 1, ui: {cross: 1},
      },
      {
        k: '음수', h: '음수가 나오면<br>방향이 반대라는 뜻이에요', p: '처음의 6 V 전지와 4 Ω으로 풀면 만나는 점이 가로축 아래로 내려가 I₂ = −0.6 A예요. 정한 방향과 반대로 0.6 A가 흘러요. 다시 풀지 않아도 돼요.',
        s: {E: 6, R: 4}, b: {E: 6, R: 4}, show: ['V', 'I1', 'I2', 'I3'], lit: ['I2'], fix: 1, ui: {cross: 1, flip: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const i = Q(s).I2; return abs(i) < .004 ? '높이가 같으면<br>오른쪽 전지는 쉬어요' : i < 0 ? `오른쪽 전지에<br>${amp(-i)}가 거꾸로 들어가요` : `두 전지가 함께<br>${amp(Q(s).I3)}를 내보내요`; }, p: '오른쪽 전지의 손잡이를 끌어 높이를 바꿔 보세요. 비탈이 가파를수록 전류가 세고, 전하는 언제나 비탈 아래로 가요. <b>ΣI = 0, ΣΔV = 0</b>',
        s: {E: 9, R: 4}, b: {E: 9, R: 2}, ui: {raised: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '12 V 전지 둘을 나란히 이으면<br>5 Ω 전구에 흐르는 전류는?', p: '전지마다 2 Ω 저항이 붙어 있어요. 두 전지가 똑같으니 I₁ = I₂이고, 전구에는 둘을 더한 전류가 흘러요.',
            s: {E: 12, R: 5}, b: {E: 12, R: 5}, show: [], fix: 1, ui: {board: 1, dark: 2}, after: {dark: 0}, ask: ['1 A', '2 A', '약 3.4 A'], ok: 1,
            yes: '맞았어요. 2 A예요', yp: '한 고리를 돌면 12 = 2I₁ + 5 × 2I₁ = 12I₁이니 I₁은 1 A예요. 전구에는 1 + 1 = 2 A가 흘러요.',
            why: ['전지 하나에 흐르는 전류예요. 매듭에서 둘이 모이면 얼마일까요?', '', '24 V를 7 Ω에 이은 값이에요. 나란히 이은 두 전지의 높이는 더해지지 않아요.'],
          },
          {
            h: '9 V 전지가 쉬도록<br>가운데 저항을 맞춰 보세요', p: '왼쪽은 12 V 전지와 2 Ω이에요. 오른쪽 전지에 전류가 흐르지 않으려면 위 매듭의 높이가 몇 V여야 할까요?',
            s: {E: 9, R: 2}, b: {E: 9, R: 2}, show: [], fix: ['E'], ui: {board: 1, dark: 2}, btn: '확인하기', after: {board: 0, raised: 1},
            ok: m => m.s.R === 6, yes: '맞았어요. 6 Ω이에요', yp: '매듭의 높이가 9 V면 오른쪽 비탈이 평평해져요. 왼쪽 전류는 (12 − 9) ÷ 2 = 1.5 A이고, 이것이 모두 가운데로 가니 9 ÷ 1.5 = 6 Ω이에요.',
            no: ({s}) => `매듭의 높이가 ${trim(Q(s).V)} V예요. ${s.R < 6 ? '저항을 키우면 매듭이 더 높아져요.' : '9 V보다 높아서 거꾸로 흘러 들어가요.'}`,
          },
          {
            h: '전류가 −0.6 A로 나왔어요.<br>어떻게 할까요?', p: '오른쪽 전지의 전류가 위로 나온다고 정하고 풀었더니 I₂ = −0.6 A가 되었어요. 계산은 틀리지 않았어요.',
            s: {E: 6, R: 4}, b: {E: 6, R: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {board: 1, dark: 3}, after: {dark: 0}, ask: ['바꿔서 다시 푼다', '방향만 반대로 읽는다', '전류를 0으로 본다'], ok: 1,
            yes: '맞았어요. 방향만 반대예요', yp: '크기는 0.6 A가 맞고, 실제로는 전지 속으로 들어가요. 처음에 방향을 어떻게 정해도 답은 같아요.',
            why: ['다시 풀면 +0.6 A가 나와요. 같은 답을 두 번 구하는 셈이에요.', '', '0이 아니라 0.6 A가 흘러요. 음수는 무엇을 알려 줄까요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem.c = m.mem.c || [0, 0, 0]; },
    tick(m, e) { const q = Q(m.s), c = m.mem.c || (m.mem.c = [0, 0, 0]); c[0] += q.I1 * e * 2.2; c[1] += q.I2 * e * 2.2; c[2] += q.I3 * e * 2.2; },
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m), p = G.V([2, m.s.E * HS, 0]); return [{id: 'E', x: p[0], y: p[1] - (m.small ? 3 : 6), r: 36}]; },
    pull(m, id, x, y) { const G = geo3(m), a = G.V([2, 0, 0])[1], b = G.V([2, 15 * HS, 0])[1]; m.set({E: clamp(round((y + (m.small ? 3 : 6) - a) / (b - a) * 15), 3, 15)}, 'E'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.board) return board(g, w, h, m, {dark: ui.dark});
      if (ui.knot) return knot(g, w, h, m);
      if (ui.unroll) return unroll(g, w, h, m);
      if (ui.cross) { const K = cross(g, w, h, m); return ui.flip ? flip(g, m, K) : eqs(g, m, K); }
      raised(g, w, h, m, {loop: ui.loop, k: ui.k});
      for (const k of loops.knobs(m)) pen.knob(g, k.x, k.y, '#b5741c', 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  /* ══ 2. 휘트스톤 브리지. 왼쪽은 100 Ω 과 200 Ω 으로 두고, 오른쪽 위를 돌려 맞춘다 ══ */
  const V0 = M.V0, bri = (s, v = V0) => ({L: M.left(v), B: M.right(s.R, s.X, v), I: M.ig(s.R, s.X, v) * 1000});
  /* 검류계: 바늘은 ±3 mA 까지 움직이고 그 밖에서는 끝에 걸린다 */
  const galv = (g, x, y, r, i, off) => {
    const a = off ? 0 : clamp(i / 3, -1, 1) * 52 * RAD, P = (q, k) => [x + sin(q) * r * k, y + r * .42 - cos(q) * r * k];
    g.save(); g.shadowColor = 'rgba(60,45,110,.25)'; g.shadowBlur = r * .16; g.shadowOffsetY = r * .06; pen.dot(g, x, y, r * 1.08, '#46525e'); g.restore(); pen.dot(g, x, y, r * .95, '#fffdf6');
    for (let j = -6; j <= 6; j++) { const q = j / 6 * 52 * RAD; pen.line(g, [P(q, j % 3 ? .94 : .88), P(q, 1.02)], j ? '#5d6a76' : SUM, j ? max(1, r * .022) : max(2, r * .05)); }
    pen.text(g, '0', ...P(0, 1.19), max(13, r * .2), {halo: 0, c: SUM, w: 600}); pen.text(g, 'G', x, y + r * .7, max(13, r * .24), {halo: 0, c: C.soft, w: 600});
    pen.line(g, [P(a + PI, .1), P(a, .9)], off ? '#b9c2cb' : abs(i) < .02 ? SUM : '#c23a22', max(2, r * .045)); pen.dot(g, ...P(0, 0), r * .085, '#2f3b47');
  };
  const dial = (g, x, y, r, q) => { pen.dot(g, x, y, r, '#33414e'); for (let i = 0; i <= 8; i++) { const a = (-135 + i * 33.75) * RAD; pen.line(g, [[x + sin(a) * r * 1.14, y - cos(a) * r * 1.14], [x + sin(a) * r * 1.34, y - cos(a) * r * 1.34]], '#8a7a5c', max(1, r * .08)); } const a = (-135 + 270 * q) * RAD; pen.line(g, [[x + sin(a) * r * .2, y - cos(a) * r * .2], [x + sin(a) * r * .86, y - cos(a) * r * .86]], '#fff', max(2, r * .16)); };
  /* 실험판. o {hide 모르는 저항, off 검류계를 아직 잇지 않음} */
  const desk = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, H = h - A.y0, q = bri(s), cx = A.x0 + W * .53, cy = A.y0 + H * .5, a = W * (small ? .33 : .3), b = H * .38, lw = small ? 3.2 : 5.5, T = [cx, cy - b], D = [cx, cy + b], L = [cx - a, cy], R = [cx + a, cy], bx = A.x0 + W * .075;
    page(g, w, h, m, '#efe6d6', '#f8f2e6');
    pen.line(g, [T, [bx, T[1]], [bx, D[1]], D], WIRE, lw); for (const [p, n] of [[T, L], [T, R], [L, D], [R, D]]) pen.line(g, [p, n], WIRE, lw);
    const r = min(H * .2, W * .13); pen.line(g, [L, [cx - r, cy]], o.off ? '#cfc4b0' : WIRE, lw, o.off ? [6, 6] : []); pen.line(g, [[cx + r, cy], R], o.off ? '#cfc4b0' : WIRE, lw, o.off ? [6, 6] : []);
    if (!o.off) { const c = (m.mem.b || 0) * (small ? 4 : 7), cr = small ? 3.6 : 6.4, gp = small ? 25 : 44; flow(g, [D, [bx, D[1]], [bx, T[1]], T], c, cr, gp); flow(g, [T, L], c, cr, gp); flow(g, [T, R], c, cr, gp); flow(g, [L, D], c, cr, gp); flow(g, [R, D], c, cr, gp); if (abs(q.I) > .02) { const e = (m.mem.g || 0) * (small ? 4 : 7); flow(g, [L, [cx - r, cy]], e, cr, gp); flow(g, [[cx + r, cy], R], e, cr, gp); } }
    cell(g, bx, mix(T[1], D[1], .74), mix(T[1], D[1], .3), small ? 13 : 28, V0, ['#2f6b52', '#58a583']);
    galv(g, cx, cy, r, q.I, o.off);
    for (const p of [T, D, L, R]) pen.dot(g, ...p, small ? 4.6 : 8, C.ink);
    const M2 = (p, n) => [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2], S = small ? 58 : 108;
    block(g, ...M2(T, L), S, '100 Ω'); block(g, ...M2(L, D), S, '200 Ω');
    const p = M2(T, R), dr = small ? 9 : 19; block(g, ...p, S, `${num(round(s.R))} Ω`); dial(g, p[0] + S * .56 + dr * 1.6, p[1] - (small ? 5 : 8), dr, (s.R - 50) / 150);
    const u = M2(R, D); if (o.hide) { pen.box(g, u[0] - S / 2, u[1] - S * .19, S, S * .38, S * .06, C.plum); pen.text(g, '? Ω', u[0], u[1] + 1, max(13, S * .2), {halo: 0, c: '#fff', w: 600}); } else block(g, ...u, S, `${num(round(s.X))} Ω`);
    if (!o.off) pen.chip(g, abs(q.I) < .005 ? '전류 0' : `${trim(abs(q.I), 1) === '0' ? '거의 0' : trim(abs(q.I), 1) + ' mA'}`, cx, cy + r + (small ? 14 : 24), fs, {c: abs(q.I) < .005 ? SUM : ONET, W: w});
  };
  /* 높이로 세운 브리지 */
  const HB = 2.15 / 6, geoB = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, z = min(W / 4.5, H / (A.x0 ? 3.7 : 3.9)); return {z, V: eye(A.x0 + W * .5, A.y0 + H * (A.x0 ? .75 : .78), z, -.2, 27 * RAD)}; };
  const slope = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, {V, z} = geoB(m), v = m.mem.v || V0, q = bri(s, v), hl = q.L * HB, hr = q.B * HB, ht = v * HB, lw = small ? 3 : 5.5, D = q.L - q.B, T = [0, ht, -1.25], L = [-1.7, hl, 0], R = [1.7, hr, 0], B = [0, 0, 1.25], n1 = [.592, .806], n2 = [-.592, .806];
    page(g, w, h, m, '#e9e9f6'); const fl = [[-2.15, 0, -1.6], [2.15, 0, -1.6], [2.15, 0, 1.55], [-2.15, 0, 1.55]].map(V); pen.area(g, fl.map(([x, y]) => [x, y + (small ? 4 : 9)]), '#a9bd98'); pen.area(g, fl, '#dbe8d1');
    const F = p => V([p[0], 0, p[2]]); for (const p of [[T, L, B], [T, R, B]]) pen.line(g, p.map(F), '#c2d3b5', small ? 3 : 6); pen.line(g, [F(B), F(T)], WIRE, lw);
    const c = (m.mem.b || 0) * (small ? 4 : 7), cr = small ? 3.4 : 6, gp = small ? 26 : 45;
    lift(g, F(T), V(T), z * .19, ['#2f6b52', '#5fae8b'], round(v), small); ramp(g, V, T, L, n1, small); ramp(g, V, T, R, n2, small);
    for (const p of [L, R]) pen.line(g, [V(p), F(p)], '#8d9c80', small ? 1.2 : 1.8, [4, 4]);
    flow(g, [V(T), V(L)], c, cr, gp); flow(g, [V(T), V(R)], c, cr, gp);
    /* 가운데 다리와 구슬 */
    const P = [L, R].map(V), up = small ? 3 : 6, col = abs(D) < .004 ? SUM : ONE; pen.area(g, [[P[0][0], P[0][1] - up], [P[1][0], P[1][1] - up], [P[1][0], P[1][1] + up], [P[0][0], P[0][1] + up]], abs(D) < .004 ? '#cfe6d8' : '#f7d9bf'); pen.line(g, [[P[0][0], P[0][1] + up], [P[1][0], P[1][1] + up]], col, small ? 2 : 3.4);
    const u = abs(D) < .004 ? .5 : (((still ? .62 : (m.mem.g || 0) * .09) % 1) + 1) % 1, r = small ? 8 : 15, bx = mix(P[0][0], P[1][0], u), by = mix(P[0][1], P[1][1], u) - up - r; plus(g, bx, by, r);
    ramp(g, V, L, B, n2, small); ramp(g, V, R, B, n1, small); flow(g, [V(L), V(B)], c, cr, gp); flow(g, [V(R), V(B)], c, cr, gp);
    for (const p of [L, R, B]) pen.dot(g, ...V(p).slice(0, 2), small ? 4.4 : 8, C.ink);
    const t = V(T); pen.chip(g, `${trim(v)} V`, t[0], t[1] - z * .1 - (small ? 11 : 19), fs, {c: VOL, W: w}); pen.chip(g, `${trim(q.L, 2)} V`, P[0][0] - (small ? 12 : 24), P[0][1], fs, {al: 'right', c: VOL, W: w}); pen.chip(g, `${trim(q.B, 2)} V`, P[1][0] + (small ? 12 : 24), P[1][1], fs, {al: 'left', c: VOL, W: w});
    const lab = (a, b, x, dx, dy) => { const p = V([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); pen.text(g, x, p[0] + dx, p[1] + dy, fs, {c: RES, w: 600}); }, e = small ? 1 : 1.9;
    lab(T, L, '100 Ω', -18 * e, -14 * e); lab(T, R, `${num(round(s.R))} Ω`, 18 * e, -14 * e); lab(L, B, '200 Ω', -20 * e, 14 * e); lab(R, B, `${num(round(s.X))} Ω`, 20 * e, 14 * e);
  };
  /* 저항의 비가 같으면 나뉘는 높이도 같다: 6 V 를 둘로 나눈 기둥들 */
  const pillars = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 30), y0 = A.y0 + (small ? 0 : 6), H = h - A.y0 - (small ? 8 : 26), l = small ? 34 : 66, base = y0 + H - (small ? 24 : 44), top = y0 + (small ? 26 : 50), Y = v => mix(base, top, v / 6);
    page(g, w, h, m); card(g, x0, y0, W, H);
    for (const v of [0, 6]) { pen.line(g, [[x0 + l, Y(v)], [x0 + W - 12, Y(v)]], '#d9d3e6', 1.6); pen.text(g, `${v} V`, x0 + l - (small ? 5 : 12), Y(v), small ? 13 : 16, {al: 'right', halo: 0, c: VOL}); }
    const all = [[100, 200], [50, 100], [75, 150], [150, 300], [150, 150]], gw = (W - l - (small ? 8 : 20)) / 5, bw = gw * (small ? .74 : .56), on = still ? 9 : m.t / .55;
    all.forEach(([a, b], i) => {
      const x = x0 + l + gw * (i + .5), v = M.mid(a, b), k = clamp(on - i, 0, 1), bad = i === 4, px = small ? 13 : 17; if (k <= 0) return;
      g.save(); g.globalAlpha = k; pen.box(g, x - bw / 2, top, bw, Y(v) - top, 5, bad ? '#dcd6cb' : '#e6cda4'); pen.box(g, x - bw / 2, Y(v), bw, base - Y(v), 5, bad ? '#c4bdb0' : '#c69a5f'); pen.line(g, [[x - bw / 2, Y(v)], [x + bw / 2, Y(v)]], '#fff', small ? 2 : 3);
      pen.text(g, small ? `${a}` : `${a} Ω`, x, (top + Y(v)) / 2, px, {halo: 0, c: '#5f4520', w: 600}); pen.text(g, small ? `${b}` : `${b} Ω`, x, (base + Y(v)) / 2, px, {halo: 0, c: bad ? '#5f5a50' : '#3f2c10', w: 600});
      pen.text(g, i ? (bad ? '1 : 1' : '1 : 2') : '1 : 2', x, base + (small ? 12 : 22), small ? 13 : 17, {halo: 0, w: 600, c: bad ? C.soft : SUM}); pen.text(g, i ? (small ? ['', '오른쪽', '오른쪽', '오른쪽', '오른쪽'][i] : '오른쪽 후보') : '왼쪽', x, top - (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: i ? C.soft : C.ink, w: i ? 400 : 600}); g.restore();
    });
    if (on > 5) { pen.line(g, [[x0 + l, Y(4)], [x0 + l + gw * 5, Y(4)]], SUM, small ? 2.4 : 4, [8, 6]); pen.text(g, '4 V', x0 + l - (small ? 5 : 12), Y(4), small ? 13 : 17, {al: 'right', halo: 0, c: SUM, w: 600}); const x = x0 + l + gw * 4.5; pen.arrow(g, x + bw * .3, Y(4) + 3, x + bw * .3, Y(3) - 3, '#c23a22', small ? 2.6 : 4.4); }
  };
  /* 전자저울: 위의 둘은 늘고 아래 둘은 줄어든다. 5 kg 짜리에 2 kg */
  const kitchen = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, fy = A.y0 + H * .86, k = still ? 1 : ease((m.t - .4) / 1.1), d = .002 * 2 / 5 * k, out = M.scale(d) * 1000, x = A.x0 + W * (small ? .2 : .19), sw = small ? 104 : 212, z = sw / 212;
    page(g, w, h, m, '#e6edf4', '#f8fafc'); pen.fade(g, 0, fy, w, h - fy, '#dfd0b8', '#cfbc9c'); veil(g, m, h);
    pen.box(g, x - sw / 2, fy - 46 * z, sw, 46 * z, 9 * z, '#e9eef2'); pen.box(g, x - sw / 2, fy - 10 * z, sw, 10 * z, 5 * z, '#b8c3cc'); pen.box(g, x - sw * .3, fy - 39 * z, sw * .6, 27 * z, 4 * z, '#24343b'); pen.text(g, `${num(2 * k, 1)} kg`, x, fy - 25 * z, max(13, 19 * z), {halo: 0, c: '#b9f2c8', w: 600});
    const py = fy - (60 - 3 * k) * z, my = py - 4 * z - 62 * z - (1 - k) * 46 * z; pen.box(g, x - 7 * z, py, 14 * z, fy - 46 * z - py, 1, '#93a0ac'); pen.box(g, x - sw * .53, py - 6 * z, sw * 1.06, 9 * z, 4 * z, '#c9d3db');
    oval(g, x, my, 66 * z, 61 * z, '#5f9e57'); g.save(); g.beginPath(); g.ellipse(x, my, 66 * z, 61 * z, 0, 0, 7); g.clip(); for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(x, my, max(.1, abs(i) * 20 * z), 61 * z, 0, i < 0 ? PI / 2 : -PI / 2, i < 0 ? PI * 1.5 : PI / 2); g.strokeStyle = '#3c7238'; g.lineWidth = 6 * z; g.stroke(); } oval(g, x - 24 * z, my - 28 * z, 20 * z, 11 * z, 'rgba(255,255,255,.25)', -.6); g.restore(); pen.line(g, [[x, my - 60 * z], [x + 4 * z, my - 74 * z]], '#6b5a33', 5 * z);
    /* 속 쇠막대를 크게 */
    const X0 = A.x0 + W * (small ? .39 : .385), X1 = w - (small ? 6 : 30), y0 = A.y0 + (small ? 0 : 6), ch = H - (small ? 8 : 26), cw = X1 - X0; card(g, X0, y0, cw, ch);
    pen.text(g, small ? '속의 쇠막대' : '저울 속의 쇠막대 (휨은 크게 그렸어요)', X0 + (small ? 9 : 20), y0 + (small ? 15 : 28), small ? 13 : 16, {al: 'left', halo: 0, w: 600});
    const bx = X0 + cw * .1, L = cw * .76, by = y0 + ch * .37, th = ch * .13, sag = u => ch * .13 * k * (1.5 * u * u - .5 * u * u * u), N = 24, up = Array.from({length: N + 1}, (_, i) => [bx + L * i / N, by - th / 2 + sag(i / N)]), dn = up.map(([a, b]) => [a, b + th]);
    pen.box(g, bx - cw * .055, by - th * 1.3, cw * .055, th * 2.6, 3, '#6c7a87'); pen.area(g, [...up, ...dn.slice().reverse()], '#c3ccd4'); pen.line(g, up, '#8d9aa5', small ? 1.6 : 2.6); pen.line(g, dn, '#8d9aa5', small ? 1.6 : 2.6);
    const ga = (u0, top) => { const u1 = u0 + .16 * (1 + (top ? 1 : -1) * .22 * k), n = 15, c = top ? POS : C.blue, p = Array.from({length: n + 1}, (_, i) => { const u = mix(u0, u1, i / n), o = (small ? 3.4 : 7) * (i % 2 ? 1 : -1); return [bx + L * u, by + (top ? -1 : 1) * (th / 2 + (small ? 6 : 13)) + sag(u) + o]; }); pen.line(g, p, c, small ? 1.6 : 2.8); }; ga(.08, 1); ga(.32, 1); ga(.08, 0); ga(.32, 0);
    const ex = bx + L, ey = by + sag(1); if (k > .2) pen.arrow(g, ex - 4, ey - th / 2 - (small ? 34 : 74), ex - 4, ey - th / 2 - 4, C.ink, small ? 3.6 : 6); pen.text(g, '2 kg', ex - 4, ey - th / 2 - (small ? 44 : 92), small ? 13 : 16, {halo: 3, w: 600});
    const dr = trim(M.GAUGE * d, 2), tx = bx + L * .04; pen.text(g, small ? `늘어남 +${dr} Ω` : `늘어나요: 350 + ${dr} Ω`, tx, by - th / 2 - (small ? 21 : 42), small ? 13 : 16, {al: 'left', c: '#b03023', w: 600}); pen.text(g, small ? `줄어듦 −${dr} Ω` : `줄어들어요: 350 − ${dr} Ω`, bx + L * (small ? .4 : .5), by + th / 2 + sag(.8) + (small ? 15 : 24), small ? 13 : 16, {al: 'left', c: VOL, w: 600});
    /* 넷으로 만든 브리지 */
    const mx = X0 + cw * (small ? .3 : .27), cy = y0 + ch * .78, a = min(cw * .17, ch * .3), b = ch * .165, T = [mx, cy - b], D = [mx, cy + b], Lp = [mx - a, cy], R = [mx + a, cy], lw = small ? 2.4 : 4;
    for (const [p, n, c] of [[T, Lp, C.blue], [T, R, POS], [Lp, D, POS], [R, D, C.blue]]) { pen.line(g, [p, n], '#9aa6b1', lw); const e = u => [mix(p[0], n[0], u), mix(p[1], n[1], u)]; pen.line(g, [e(.25), e(.75)], c, lw * 2.6); }
    for (const p of [T, D, Lp, R]) pen.dot(g, ...p, small ? 3 : 5.4, C.ink); pen.text(g, 'mV', mx, cy, small ? 13 : 16, {halo: 0, c: C.soft, w: 600});
    const rx = X0 + cw * (small ? .56 : .5); pen.text(g, small ? '두 가운데 차이' : '브리지 두 가운데의 차이', rx, cy - (small ? 13 : 24), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, `${num(out, 1)} mV`, rx, cy + (small ? 9 : 14), small ? 19 : 34, {al: 'left', halo: 0, c: SUM, w: 600});
  };
  const even = s => abs(M.left() - M.right(s.R, s.X)) < 1e-9, hush = s => !!s.q;
  const bridge = {
    k: '브리지', nick: '휘트스톤 브리지', s: {R: 100, X: 150, q: 0}, b: {R: 100, X: 150, q: 0}, act: 'R', cols: '1fr 1.1fr 1.1fr 1fr',
    n: {
      R: {i: 1, at: [0, 0], n: '조절 저항 R₃', u: 'Ω', min: 50, max: 200, step: 5, c: RES},
      X: {i: 1, at: [0, 1], n: '모르는 저항 Rₓ', u: 'Ω', min: 100, max: 300, step: 10, c: C.plum, fmt: (v, s) => (hush(s) ? '?' : num(v))},
      B: {at: [1, .5], n: '오른쪽 가운데 높이', u: 'V', d: 2, fmt: v => trim(v, 2), c: VOL, f: s => M.right(s.R, s.X), e: s => `6 V × ${tint(C.plum, num(s.X))} ÷ (${tint(RES, num(s.R))} + ${tint(C.plum, num(s.X))})`},
      D: {at: [2, .5], n: '왼쪽과의 차이', u: 'V', d: 2, fmt: v => trim(v, 2), c: SUM, f: s => M.left() - M.right(s.R, s.X), tag: s => (even(s) ? '같은 높이' : M.right(s.R, s.X) > M.left() ? '오른쪽이 위' : '왼쪽이 위'), e: s => `4 V − ${tint(VOL, trim(M.right(s.R, s.X), 2) + ' V')}`},
      I: {at: [3, .5], n: '검류계의 전류', u: 'mA', d: 1, fmt: v => trim(v, 1), c: ONE, t: ONET, f: s => bri(s).I, tag: s => (even(s) ? '평형' : ''), e: s => (hush(s) ? '' : `${trim(M.left() - M.right(s.R, s.X), 2)} V ÷ ${num(M.back(s.R, s.X))} Ω`)},
    },
    l: [['R', 'B', '키우면 낮아져요'], ['X', 'B'], ['B', 'D', '왼쪽은 4 V'], ['D', 'I', '차이가 흘려보내요']],
    steps: [
      {
        k: '예상', h: '검류계 바늘은<br>언제 0에 설까요?', p: '저항 넷을 마름모로 잇고 가운데에 작은 전류를 재는 검류계(G)를 놓았어요. 지금은 바늘이 기울어 있어요.',
        s: {R: 150, X: 150}, b: {R: 150, X: 150}, show: [], fix: 1, ui: {desk: 1}, ask: ['넷이 모두 같을 때만', '양쪽의 비가 같을 때', '전지를 뗄 때만'],
        a: {h: '양쪽의 비가 같으면<br>전류가 0이에요', show: [], ui: {desk: 1, bal: 1}, p: ['넷이 같아도 0이 되지만 그때만은 아니에요. 100 : 200과 75 : 150처럼 비만 같으면 돼요.', '맞아요. 100 : 200과 75 : 150이면 바늘이 0에 서요. 왜 비만 같으면 될까요?', '전지가 이어져 있어도 0이 될 수 있어요. 100 : 200과 75 : 150처럼 비가 같을 때예요.']},
        go: '왜 비일까요?',
      },
      {
        k: '높이', h: '가운데 두 곳의 높이가<br>다르면 흘러요', p: '전위를 높이로 세웠어요. 왼쪽은 6 V에서 0 V로 내려오다 4 V를 지나고, 오른쪽은 3.6 V를 지나요. 두 곳을 이은 다리가 기울어 전하가 굴러가요.',
        s: {R: 100, X: 150}, b: {R: 100, X: 150}, show: ['B', 'D', 'I'], lit: ['B', 'D', 'I'], fix: 1, ui: {slope: 1},
      },
      {
        k: '평형', h: '나누는 비가 같으면<br>높이도 같아요', p: '6 V를 저항의 비대로 나눠 가져요. 1 : 2로 나누면 저항이 얼마든 가운데는 4 V예요. 그래서 바늘이 0이 되는 조건은 <b>R₁/R₂ = R₃/Rₓ</b>예요.',
        s: {R: 75, X: 150}, b: {R: 75, X: 150}, show: ['B', 'D', 'I'], lit: ['B', 'D'], fix: 1, ui: {pillars: 1},
      },
      {
        k: '재기', h: '바늘을 0으로 맞추면<br>모르는 저항을 알아요', p: '보라색 저항은 몇 Ω인지 몰라요. 조절 저항을 돌려 바늘을 0에 세워 보세요.',
        s: {R: 60, X: 240, q: 1}, b: {R: 60, X: 240, q: 1}, show: ['I'], lit: ['R', 'X', 'I'], fix: ['X'], ui: {desk: 1, hide: 1, hunt: 1}, need: m => (m.mem.ok || 0) > .5,
        a: {h: '120 Ω에서 0이니<br>모르는 저항은 240 Ω이에요', p: '100 : 200 = 120 : Rₓ이니 Rₓ = 120 × 2 = 240 Ω이에요. 바늘이 0인지만 보면 되니 전지의 전압이 조금 흔들려도 정확해요.', show: ['B', 'D', 'I'], ui: {desk: 1, open: 1}},
      },
      {
        k: '저울', h: '전자저울 속에도<br>브리지가 있어요', p: '쇠막대에 저항 넷을 붙였어요. 휘면 위의 둘은 늘어나 저항이 커지고 아래 둘은 작아져요. 350 Ω에서 겨우 0.28 Ω이 달라져도 5 V를 걸면 두 가운데가 4 mV 벌어져 무게를 알려 줘요.',
        s: {R: 100, X: 200}, b: {R: 100, X: 200}, show: [], lit: [], fix: 1, ui: {kitchen: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const i = bri(s).I; return even(s) ? '비가 같아<br>바늘이 0에 섰어요' : `${i > 0 ? '왼쪽' : '오른쪽'}이 높아<br>${trim(abs(i), 1)} mA가 흘러요`; }, p: '오른쪽 가운데의 손잡이를 끌면 조절 저항이 바뀌어요. 모르는 저항을 바꾼 뒤 다리를 다시 평평하게 만들어 보세요. <b>R₁/R₂ = R₃/Rₓ</b>',
        s: {R: 150, X: 200}, b: {R: 100, X: 200}, ui: {slope: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '130 Ω에서 바늘이 0이에요.<br>모르는 저항은 몇 Ω일까요?', p: '왼쪽은 100 Ω과 200 Ω이에요. 오른쪽의 조절 저항이 130 Ω일 때 검류계의 전류가 0이 되었어요.',
            s: {R: 130, X: 260, q: 1}, b: {R: 130, X: 260, q: 1}, show: [], fix: 1, ui: {desk: 1, hide: 1}, then: m => m.to({q: 0}), after: {hide: 0}, ask: ['65 Ω', '230 Ω', '260 Ω'], ok: 2,
            yes: '맞았어요. 260 Ω이에요', yp: '100 : 200 = 130 : Rₓ이니 Rₓ = 130 × 200 ÷ 100 = 260 Ω이에요.',
            why: ['비를 거꾸로 썼어요. 왼쪽은 위가 100, 아래가 200이에요.', '차이가 100 Ω으로 같아지는 값이에요. 차이가 아니라 비가 같아야 해요.', ''],
          },
          {
            h: '바늘이 0에 서도록<br>조절 저항을 맞춰 보세요', p: '모르는 저항 자리에 온도 센서를 끼웠더니 180 Ω이에요. 검류계를 잇기 전에 먼저 맞춰 두세요.',
            s: {R: 180, X: 180}, b: {R: 180, X: 180}, show: [], fix: ['X'], ui: {desk: 1, off: 1}, btn: '검류계 잇기', after: {off: 0},
            ok: m => m.s.R === 90, yes: '맞았어요. 90 Ω이에요', yp: '왼쪽이 100 : 200 = 1 : 2이니 오른쪽도 1 : 2여야 해요. 180 ÷ 2 = 90 Ω이에요.',
            no: ({s}) => `오른쪽 가운데는 ${trim(M.right(s.R, s.X), 2)} V, 왼쪽은 4 V예요. ${s.R > 90 ? '조절 저항을 줄여야' : '조절 저항을 키워야'} 높이가 맞아요.`,
          },
          {
            h: '바늘이 0일 때 전지를<br>3 V로 바꾸면 어떻게 될까요?', p: '100 : 200 = 75 : 150으로 맞춰서 다리가 평평해요. 전지만 6 V에서 3 V로 바꿔요.',
            s: {R: 75, X: 150}, b: {R: 75, X: 150}, show: [], lit: [], keep: 1, fix: 1, ui: {slope: 1}, after: {v: 3}, ask: ['그대로 0이다', '왼쪽으로 기운다', '오른쪽으로 기운다'], ok: 0,
            yes: '맞았어요. 그대로 0이에요', yp: '두 가운데가 4 V에서 2 V로 똑같이 낮아져요. 나누는 비가 그대로라 높이는 여전히 같아요.',
            why: ['', '왼쪽 가운데는 3 × 200/300 = 2 V예요. 오른쪽도 구해 보세요.', '오른쪽 가운데는 3 × 150/225 = 2 V예요. 왼쪽도 구해 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.ok = m.mem.bal = 0; m.mem.v = m.ui.v || V0; },
    tick(m, e) {
      const q = bri(m.s), a = m.mem, v = m.ui.v || V0; a.b = (a.b || 0) + e * 4; a.g = (a.g || 0) + e * clamp(q.I, -9, 9) * 1.4;
      a.v = still ? v : abs((a.v || V0) - v) < .01 ? v : mix(a.v || V0, v, 1 - Math.exp(-e * 3.5)); if (a.v !== v) m.dirty = true;
      if (m.ui.bal && !a.bal) { a.bal = 1; m.to({R: 75}); }
      if (m.ui.open && m.s.q) m.set({q: 0});
      if (m.ui.hunt) a.ok = even(m.s) && !m.tw ? (a.ok || 0) + max(e, .016) : 0;
    },
    knobs(m) { if (!m.ui.k) return []; const p = geoB(m).V([1.7, M.right(m.s.R, m.s.X) * HB, 0]); return [{id: 'R', x: p[0], y: p[1], r: 36}]; },
    pull(m, id, x, y) { const V = geoB(m).V, a = V([1.7, 0, 0])[1], b = V([1.7, 6 * HB, 0])[1], v = clamp((y - a) / (b - a) * 6, 1.5, 5.6); m.set({R: clamp(round(m.s.X * (6 / v - 1) / 5) * 5, 50, 200)}, 'R'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.desk) return desk(g, w, h, m, {hide: ui.hide, off: ui.off});
      if (ui.pillars) return pillars(g, w, h, m);
      if (ui.kitchen) return kitchen(g, w, h, m);
      slope(g, w, h, m, {k: ui.k});
      for (const k of bridge.knobs(m)) pen.knob(g, k.x, k.y, RES, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  Flow.add('G2-12', {parts: [loops, bridge]});
})();
