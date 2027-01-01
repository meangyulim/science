/* X22-02 동축 케이블: ① 심과 그물 사이(1/r 로 성겨지는 전기장, 띠를 더한 전압, 2배마다 같은 전압, 너무 가는 심의 불꽃) ② 1 m 의 전기 용량(2배짜리 껍질을 잇기, 절연체, 두 겹, 평행판의 극한).
   1부는 속이 공기인 동축선에 3 kV 를 건다. +전하는 붉은색, −전하는 푸른색, 전기장은 자주색. 길이는 mm. 계산은 X22-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X22_02;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, atan2, log} = Math, TAU = PI * 2;
  const COP = '#a8581f', NET = '#5a6f84', LOG = C.green, EF = C.plum, VOL = C.blue, CAP = '#1c6f8c', INS = '#8a6a1c', POS = '#d2443a', NEG = '#2f6fc4', GREY = '#8b97a2', HOT = C.red;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '249,250,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const rnd = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const band = (g, x, y, a, b, c) => { g.beginPath(); g.arc(x, y, max(0, b), 0, TAU); g.arc(x, y, max(0, a), TAU, 0, true); g.fillStyle = c; g.fill(); };
  const charge = (g, x, y, r, s) => { pen.dot(g, x, y, r, s > 0 ? POS : NEG); const q = r * .55, w = max(1.1, r * .3); pen.line(g, [[x - q, y], [x + q, y]], '#fff', w); if (s > 0) pen.line(g, [[x, y - q], [x, y + q]], '#fff', w); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.5) * r, y + sin(a + 2.5) * r], [x + cos(a - 2.5) * r, y + sin(a - 2.5) * r]], c);
  const faded = (g, a, f) => { if (a <= .004) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const room = (g, w, h, desk) => { pen.fade(g, 0, 0, w, h, '#e6ebf8', '#fafbfe'); if (desk) { pen.fade(g, 0, desk, w, h - desk, '#dcc8a6', '#cbb389'); g.fillStyle = '#b89c6e'; g.fillRect(0, desk, w, 2); } };

  /* ── 케이블의 단면 ── S 는 1 mm 의 길이(px) */
  const MAT = ['#eef5fb', '#f3ecdc', '#efe3c6'];
  const core = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, max(.5, r)); s.addColorStop(0, '#f6cfa6'); s.addColorStop(.45, '#d98a4c'); s.addColorStop(1, '#a8581f'); pen.dot(g, x, y, r, s); };
  const foam = (g, x, y, a, b) => { g.save(); g.beginPath(); g.arc(x, y, b, 0, TAU); g.arc(x, y, a, TAU, 0, true); g.clip(); for (let i = 0; i < 90; i++) { const q = rnd(i, 4) * TAU, r = mix(a, b, sqrt(rnd(i, 7))); pen.dot(g, x + r * cos(q), y + r * sin(q), (.02 + .035 * rnd(i, 9)) * b, 'rgba(255,255,255,.85)'); } g.restore(); };
  /* 그물: 비껴 엮은 가는 줄 */
  const braid = (g, x, y, r, w) => { band(g, x, y, r, r + w, '#aab6c1'); const n = 36; g.beginPath(); for (let i = 0; i < n; i++) for (const d of [-1, 1]) { const a = i * TAU / n; g.moveTo(x + r * cos(a), y + r * sin(a)); g.lineTo(x + (r + w) * cos(a + d * .11), y + (r + w) * sin(a + d * .11)); } g.strokeStyle = '#7c8c9b'; g.lineWidth = max(.8, w * .16); g.stroke(); ring(g, x, y, r, '#6f8090', max(1, w * .16)); };
  const face = (g, x, y, S, a, b, o = {}) => {
    const w = o.nw || max(4, S * .28), j = o.jw ?? w * 1.25;
    if (j) { g.save(); g.shadowColor = 'rgba(30,40,70,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.dot(g, x, y, b * S + w + j, '#38434e'); g.restore(); ring(g, x, y, b * S + w + j * .6, 'rgba(255,255,255,.12)', j * .3); }
    pen.dot(g, x, y, b * S, MAT[o.mat || 0]); if (o.mat === 1) foam(g, x, y, a * S, b * S);
    braid(g, x, y, b * S, w); if (o.core !== 0) core(g, x, y, max(2, a * S));
    return {out: b * S + w + j, w};
  };
  /* 심의 +와 그물 안쪽의 − */
  const pairs = (g, x, y, S, a, b, n, r, o = {}) => { for (let i = 0; i < n; i++) { const q = (i + .5) * TAU / n, al = clamp((o.k ?? n) - i, 0, 1); faded(g, al, () => { charge(g, x + max(r * 1.05, a * S - r * 1.1) * cos(q), y + max(r * 1.05, a * S - r * 1.1) * sin(q), r, 1); charge(g, x + (b * S - r * 1.1) * cos(q), y + (b * S - r * 1.1) * sin(q), r, -1); }); } };
  const spokes = (g, x, y, r0, r1, n, c, w, hd, at = .6) => { for (let i = 0; i < n; i++) { const q = (i + .5) * TAU / n, k = mix(r0, r1, at); pen.line(g, [[x + r0 * cos(q), y + r0 * sin(q)], [x + r1 * cos(q), y + r1 * sin(q)]], c, w); if (hd) head(g, x + k * cos(q), y + k * sin(q), q, hd, c); } };
  /* 케이블의 몸통: 단면 뒤로 비스듬히 이어진다 */
  const body = (g, x, y, r, dx, dy, c = ['#55616d', '#2f3943']) => { const L = hypot(dx, dy), n = [-dy / L * r, dx / L * r], s = g.createLinearGradient(x - n[0], y - n[1], x + n[0], y + n[1]); s.addColorStop(0, c[1]); s.addColorStop(.35, c[0]); s.addColorStop(1, c[1]); pen.area(g, [[x + n[0], y + n[1]], [x + n[0] + dx, y + n[1] + dy], [x - n[0] + dx, y - n[1] + dy], [x - n[0], y - n[1]]], s); };

  /* ── 그래프 틀 ── */
  const plot = (g, m, x, y, w, h, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? (o.l || 30) : (o.L || 54), pb = small ? 35 : 54, pt = small ? 25 : 42, rr = small ? 12 : 24, x0 = o.x0 || 0;
    card(g, x, y, w, h);
    const X = v => x + l + (w - l - rr) * (v - x0) / (o.x1 - x0), Y = v => y + h - pb - (h - pb - pt) * v / o.y1;
    for (const [v, t] of o.yt) { pen.line(g, [[X(x0), Y(v)], [x + w - rr + 4, Y(v)]], '#e8ebf3', 1.3); pen.text(g, t ?? `${v}`, X(x0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const [v, t] of o.xt) { pen.line(g, [[X(v), Y(0)], [X(v), Y(0) + (small ? 4 : 6)]], GREY, 1.5); pen.text(g, t ?? `${v}`, X(v), Y(0) + (small ? 12 : 17), px, {halo: 0, c: C.soft}); }
    pen.text(g, o.yn, x + (small ? 8 : 16), y + (small ? 13 : 21), px, {al: 'left', halo: 0, c: o.yc || EF, w: 600}); pen.text(g, o.xn, x + w - (small ? 8 : 16), y + h - (small ? 9 : 15), px, {al: 'right', halo: 0, c: o.xc || NET, w: 600});
    const axis = () => pen.line(g, [[X(x0), y + pt - 6], [X(x0), Y(0)], [x + w - rr + 6, Y(0)]], '#8b97a2', 1.8);
    axis();
    return {X, Y, axis, pt: y + pt, px};
  };
  const curve = (P, f, a, b, n = 90) => Array.from({length: n + 1}, (_, i) => { const v = mix(a, b, i / n); return [P.X(v), P.Y(f(v))]; });
  const under = (g, P, f, a, b, c) => pen.area(g, [[P.X(a), P.Y(0)], ...curve(P, f, a, b, 40), [P.X(b), P.Y(0)]], c);

  /* ══ 1. 원통 사이 ══ */
  const two = (m, b = 4) => { const {w, h, A, small} = m, H = h - A.y0, R = small ? H / 2 - 5 : min(H / 2 - 16, (w - A.x0) * .25), S = R / (b + .28 * 2.25), cx = A.x0 + R + (small ? 6 : 22), cy = A.y0 + H / 2 + (small ? 0 : 2), gx = cx + R + (small ? 8 : 32), gy = A.y0 + (small ? 4 : 18); return {H, R, S, cx, cy, gx, gy, gw: w - (small ? 6 : 22) - gx, gh: h - gy - (small ? 6 : 20)}; };
  const EA = s => M.top(s.a, s.b), LN = s => M.ln(s.a, s.b);

  /* 그물 바깥의 +알갱이 */
  const shield = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.out > 1, W = w - A.x0, H = h - A.y0, cx = A.x0 + W * (small ? .31 : .33), cy = A.y0 + H * (small ? .53 : .53), R = H * (small ? .33 : .32), S = R / 4, r0 = R * (small ? 1.62 : 1.6), T = on ? 9.2 : 8, t = still ? 6 : m.t % T, er = small ? 7.5 : 13, t1 = on ? 2.5 : 3.3, px = small ? 13 : 16;
    room(g, w, h);
    const k = still ? 1 : ease((t - t1) / .9) * (1 - ease((t - T + .55) / .5)), bare = 1 - k, far = hypot(W, H);
    const dx = -R * 3.1 * bare, dy = R * .74 * bare, fx = cx + dx, fy = cy + dy; body(g, cx, cy, S * .9, -R * 3.4, R * .81, ['#d98a4c', '#9a4f1a']);
    if (k > .01) { body(g, fx, fy, R * 1.15, -R * 2.3, R * .55); face(g, fx, fy, S, 1, 4, {core: 0}); body(g, cx, cy, S * .9, dx * .999 - .01, dy * .999, ['#d98a4c', '#9a4f1a']); }
    if (on) faded(g, bare, () => spokes(g, cx, cy, S, far, 16, 'rgba(160,58,148,.55)', small ? 1.4 : 2.3, small ? 5 : 9, small ? .3 : .28));
    if (on) faded(g, k * 6 - 5, () => spokes(g, cx, cy, S, R, 16, EF, small ? 1.5 : 2.5, small ? 4.6 : 8));
    core(g, cx, cy, S);
    const n = 8, cr = small ? 3.4 : 6; for (let i = 0; i < n; i++) { const q = (i + .5) * TAU / n; charge(g, cx + (S - cr) * cos(q), cy + (S - cr) * sin(q), cr, 1); } if (k > .01) for (let i = 0; i < n; i++) { const q = (i + .5) * TAU / n; charge(g, fx + (R - cr * 1.1) * cos(q), fy + (R - cr * 1.1) * sin(q), cr, -1); }
    /* 알갱이: 맨 심일 때는 1/r 로 밀려난다 */
    const u = t < t1 ? M.where(max(0, t - .5) * (small ? .6 : .8)) : 1, back = clamp((t - t1) / .3, 0, 1), x = t < t1 ? cx + r0 * u : cx + r0, L = (small ? 44 : 84);
    if (t < t1 && !still) faded(g, x > w - er - 8 ? max(0, 1 - (x - w + er + 8) / 30) : 1, () => { pen.arrow(g, x, cy, x + L / u + er, cy, POS, small ? 4 : 7); charge(g, x, cy, er, 1); });
    else faded(g, back * (t > T - .5 && !still ? 1 - (t - T + .5) / .5 : 1) || (t > T - .5 ? 0 : .01), () => {
      if (on) { const z = ease((t - t1 - .9) / .8); if (z > .02) { const d = small ? 9 : 17; pen.arrow(g, x, cy - d, x + L * z, cy - d, POS, small ? 3.6 : 6.4); pen.arrow(g, x + L * z, cy + d, x, cy + d, NEG, small ? 3.6 : 6.4); if (z > .9) { pen.chip(g, small ? '심이 밀어요' : '심의 +가 밀어요', x + (small ? 10 : 18), cy - (small ? 32 : 52), px, {al: 'left', c: POS, W: w}); pen.chip(g, small ? '그물이 당겨요' : '그물의 −가 당겨요', x + (small ? 10 : 18), cy + (small ? 32 : 52), px, {al: 'left', c: NEG, W: w}); } } }
      charge(g, x, cy, er, 1); if (!on) pen.text(g, '?', x + (small ? 26 : 46), cy, small ? 26 : 46, {c: POS, w: 700});
    });
    if (!on) pen.chip(g, '심', cx, cy + S + (small ? 15 : 24), small ? 13 : 15, {c: COP}); if (!small) faded(g, k * 6 - 5, () => pen.chip(g, '그물', cx, cy + R * 1.155 + 20, 15, {c: NET}));
    veil(g, A.x0, h);
  };
  /* 고리가 커지면 같은 수의 선이 성겨진다 */
  const sparse = (g, w, h, m) => {
    const {small} = m, G = two(m), {S, cx, cy} = G, r = still ? 4 : key(m.t, [[0, 1], [.9, 1], [4.2, 4], [6.8, 4], [8, 1]]), N = 16, f = v => M.field(1, 4, v), q0 = -.5 * TAU / N, px = small ? 13 : 16; room(g, w, h);
    face(g, cx, cy, S, 1, 4); spokes(g, cx, cy, S, 4 * S, N, EF, small ? 1.5 : 2.5, small ? 4.6 : 8, .62);
    ring(g, cx, cy, r * S, 'rgba(31,127,76,.5)', small ? 1.8 : 3); g.beginPath(); g.arc(cx, cy, r * S, q0, q0 + TAU / N); g.strokeStyle = LOG; g.lineWidth = small ? 5 : 9; g.stroke();
    for (let i = 0; i < N; i++) { const q = (i + .5) * TAU / N; pen.dot(g, cx + r * S * cos(q), cy + r * S * sin(q), small ? 2.4 : 4.4, LOG); }
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 4.4, y1: 2.5, xt: [[1], [2], [3], [4]], yt: [[1], [2]], yn: small ? '전기장' : '전기장 (kV/mm)', xn: small ? 'r (mm)' : '가운데에서 잰 거리 r (mm)', l: 24, L: 40});
    pen.line(g, [[P.X(1), P.Y(0)], [P.X(1), P.Y(2.35)]], 'rgba(168,88,31,.5)', 1.5, [4, 4]); pen.line(g, curve(P, f, 1, 4), 'rgba(160,58,148,.25)', small ? 2.4 : 4); if (r > 1.01) pen.line(g, curve(P, f, 1, r), EF, small ? 3 : 5);
    for (const v of [1, 2, 4]) if (r >= v - .004) { pen.dot(g, P.X(v), P.Y(f(v)), small ? 3.4 : 5.4, EF); pen.chip(g, num(f(v), 2), P.X(v) + (v > 3 ? (small ? -4 : -6) : small ? 7 : 12), P.Y(f(v)) - (small ? 15 : 24) + (v < 2 ? (small ? 12 : 16) : 0), px, {al: v > 3 ? 'center' : 'left', c: EF, W: w}); }
    pen.dot(g, P.X(r), P.Y(f(r)), small ? 6 : 9, '#fff'); pen.dot(g, P.X(r), P.Y(f(r)), small ? 4.4 : 6.6, LOG); veil(g, m.A.x0, h);
  };
  /* 케이블을 길이로 자른 모습: 그래프 아래에 같은 눈금으로 놓는다 */
  const cut = (g, m, P, y, hh, a, b, o = {}) => {
    const {small} = m, {X} = P, rr = small ? 4 : 7; pen.box(g, X(0), y, X(b) - X(0), hh, 0, MAT[o.mat || 0]); if (o.c) { g.fillStyle = MAT[2]; g.fillRect(X(a), y, X(o.c) - X(a), hh); }
    const s = g.createLinearGradient(0, y, 0, y + hh); s.addColorStop(0, '#a8581f'); s.addColorStop(.4, '#eab07c'); s.addColorStop(1, '#a8581f'); g.fillStyle = s; g.fillRect(X(0), y, X(a) - X(0), hh); const nw = min(X(b + .3) - X(b), 20); g.fillStyle = '#aab6c1'; g.fillRect(X(b), y, nw, hh); g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(X(b), y + hh * i / 5); g.lineTo(X(b) + nw, y + hh * (i + 1) / 5); g.moveTo(X(b) + nw, y + hh * i / 5); g.lineTo(X(b), y + hh * (i + 1) / 5); } g.strokeStyle = '#7c8c9b'; g.lineWidth = 1.2; g.stroke();
    for (const i of small ? [.5] : [.25, .75]) { charge(g, X(a) - rr * 1.2, y + hh * i, rr, 1); charge(g, X(b) - rr * 1.2, y + hh * i, rr, -1); }
  };
  /* 얇은 띠를 더하면 전압 */
  const strips = (g, w, h, m, o = {}) => {
    const {A, small} = m, N = 12, a = 1, b = 4, T = 8.4, t = still ? 6 : m.t % T, px = small ? 13 : 16, W = w - A.x0, gw = small ? 92 : 178, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 3 : 14), cw = W - gw - (small ? 18 : 48), cut0 = small ? 24 : 50, H = h - y - (small ? 5 : 18), two2 = o.two, f = v => (two2 ? M.field2(2.3, 1, 2, 1, 4, v) : M.field(a, b, v)), n = clamp((t - .7) / .36, 0, N), out = still ? 1 : 1 - ease((t - T + .5) / .45), ok = n >= N - 1e-6;
    room(g, w, h); const P = plot(g, m, x, y, cw, H - cut0 - (small ? 5 : 12), {x1: 4.5, y1: two2 ? 1.8 : 2.5, xt: [[1], [2], [3], [4]], yt: two2 ? [[.5], [1], [1.5]] : [[1], [2]], yn: small ? '전기장 (kV/mm)' : '전기장 (kV/mm)', xn: small ? 'r (mm)' : '가운데에서 잰 거리 r (mm)', l: two2 ? 32 : 24, L: two2 ? 48 : 40});
    let sum = 0; const seg = []; for (let i = 0; i < N; i++) { const r0 = a + (b - a) * i / N, r1 = a + (b - a) * (i + 1) / N, k = clamp(n - i, 0, 1), dv = two2 ? (() => { const q = M.cap2(2.3, 1, 2, 1, 4) / M.K0 * 3; return q * log(r1 / r0) / (r1 < 2.001 ? 2.3 : 1); })() : M.pot(a, b, r0) - M.pot(a, b, r1); seg.push([dv * k, two2 && i < 4]); if (k > 0) faded(g, k * out, () => { under(g, P, v => f(clamp(v, r0 + 1e-6, r1 - 1e-6)), r0, r1, two2 ? (i < 4 ? `rgba(138,106,28,${i % 2 ? .5 : .66})` : `rgba(35,96,196,${i % 2 ? .36 : .5})`) : `rgba(217,100,12,${i % 2 ? .42 : .6})`); }); sum += dv * k; }
    if (two2) { pen.line(g, curve(P, f, 1, 2 - 1e-6), EF, small ? 3 : 5); pen.line(g, curve(P, f, 2 + 1e-6, 4), EF, small ? 3 : 5); pen.line(g, [[P.X(2), P.Y(f(2 - 1e-6))], [P.X(2), P.Y(f(2 + 1e-6))]], EF, small ? 1.6 : 2.4, [4, 4]); } else pen.line(g, curve(P, f, a, b), EF, small ? 3 : 5); P.axis();
    cut(g, m, P, y + H - cut0, cut0 - (small ? 2 : 4), a, b, {c: two2 ? 2 : 0});
    if (two2) { const yy = y + H - cut0 / 2 - (small ? 1 : 2); pen.text(g, small ? 'PE' : '폴리에틸렌(PE)', (P.X(1) + P.X(2)) / 2, yy, small ? 13 : 15, {halo: 0, c: INS, w: 600}); pen.text(g, '공기', (P.X(2) + P.X(4)) / 2, yy, small ? 13 : 15, {halo: 0, c: VOL, w: 600}); }
    /* 전압 눈금 */
    const gx = x + cw + (small ? 7 : 24), gy = y, gh = H, bw = small ? 22 : 46, bx = gx + gw / 2 - bw / 2 + (small ? 11 : 16), b0 = gy + gh - (small ? 12 : 24), u = (gh - (small ? 60 : 104)) / 3; card(g, gx, gy, gw - (small ? 2 : 4), gh); pen.text(g, small ? '전압' : '더한 전압', gx + gw / 2, gy + (small ? 13 : 22), px, {halo: 0, c: VOL, w: 600}); pen.box(g, bx, b0 - 3 * u, bw, 3 * u, 3, '#edf1f5');
    let z = b0; faded(g, out, () => seg.forEach(([v, q], i) => { const d = v * u; if (d > .2) { g.fillStyle = two2 ? (q ? `rgba(138,106,28,${i % 2 ? .6 : .78})` : `rgba(35,96,196,${i % 2 ? .5 : .66})`) : `rgba(217,100,12,${i % 2 ? .55 : .75})`; g.fillRect(bx, z - d, bw, d); z -= d; } }));
    for (let i = 0; i <= 3; i++) { pen.line(g, [[bx - (small ? 4 : 7), b0 - i * u], [bx, b0 - i * u]], GREY, 1.6); pen.text(g, `${i}`, bx - (small ? 9 : 15), b0 - i * u, px - 1 < 13 ? 13 : 15, {halo: 0, c: C.soft}); }
    pen.text(g, ok && out > .5 ? '3 kV' : `${num(sum * (out > .5 ? 1 : 0), 1)} kV`, gx + gw / 2, gy + (small ? 30 : 50), small ? 14 : 20, {halo: 0, w: 600, c: ok && out > .5 ? VOL : 'rgba(35,96,196,.5)'});
    if (two2 && ok && out > .9) for (const [v, c, q] of [[.455, INS, '0.9'], [1.95, VOL, '2.1']]) pen.text(g, q, bx + bw + (small ? 12 : 21), b0 - v * u, small ? 13 : 17, {halo: 0, w: 600, c});
    veil(g, A.x0, h);
  };
  /* 창 [k, 2k]: 어디에 대어도 넓이가 같다 */
  const ratio = (g, w, h, m) => {
    const {small} = m, G = two(m), {S, cx, cy} = G, k = still ? 2 : key(m.t, [[0, 1], [1.3, 1], [3.7, 2], [6.2, 2], [7.6, 1]]), f = v => M.field(1, 4, v), px = small ? 13 : 16, c = 'rgba(217,100,12,.34)'; room(g, w, h);
    face(g, cx, cy, S, 1, 4); spokes(g, cx, cy, S, 4 * S, 16, 'rgba(160,58,148,.4)', small ? 1.2 : 2); band(g, cx, cy, k * S, 2 * k * S, c); for (const v of [k, 2 * k]) ring(g, cx, cy, v * S, C.orange, small ? 2 : 3.4); if (k > 1.02) core(g, cx, cy, S);
    pen.chip(g, '1.5 kV', cx, cy - 1.5 * k * S, px, {c: C.orangeT});
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 4.4, y1: small ? 2.5 : 2.95, xt: [[1], [2], [3], [4]], yt: [[1], [2]], yn: small ? '전기장' : '전기장 (kV/mm)', xn: small ? 'r (mm)' : '가운데에서 잰 거리 r (mm)', l: 24, L: 40});
    under(g, P, f, k, 2 * k, c); for (const v of [k, 2 * k]) pen.line(g, [[P.X(v), P.Y(0)], [P.X(v), P.Y(f(v))]], C.orange, small ? 2 : 3); pen.line(g, curve(P, f, 1, 4), EF, small ? 3 : 5); P.axis();
    pen.chip(g, small ? '늘 1.5 kV' : `${num(k, 1)} mm에서 ${num(2 * k, 1)} mm까지 1.5 kV`, P.X(4.4), P.Y(small ? 2.3 : 2.68), px, {al: 'right', c: C.orangeT, W: w}); veil(g, m.A.x0, h);
  };
  /* 불꽃: 심의 표면에서 그물까지 갈라지는 길. 1초에 두 번쯤만 모양이 바뀐다 */
  const spark = (g, cx, cy, r0, r1, t, small, k) => { const s = floor(t * 2.2); for (let j = 0; j < 5; j++) { const q = j * TAU / 5 + rnd(s, j) * .9, P = []; for (let i = 0; i <= 7; i++) { const r = mix(r0, r1, i / 7), a = q + (i && i < 7 ? (rnd(s * 7 + j, i) - .5) * .32 : 0); P.push([cx + r * cos(a), cy + r * sin(a)]); } pen.line(g, P, `rgba(255,214,90,${.55 * k})`, small ? 5 : 9); pen.line(g, P, `rgba(240,110,30,${.95 * k})`, small ? 1.7 : 2.8); } };
  const limit = (g, m, P, x1, t = 1) => { pen.line(g, [[P.X(0), P.Y(M.AIR)], [P.X(x1), P.Y(M.AIR)]], HOT, m.small ? 1.6 : 2.4, [7, 5]); };
  const thin = (g, w, h, m) => {
    const {small} = m, G = two(m), {S, cx, cy} = G, a = still ? .22 : key(m.t, [[0, 1.5], [.6, 1.5], [2.1, .22], [4.1, .22], [5.3, 1.5], [5.9, 1.5], [7, 3.28], [8.6, 3.28], [9.6, 1.5]]), e = M.top(a, 4), px = small ? 13 : 16, hot = clamp((e - M.AIR) / .25, 0, 1); room(g, w, h);
    face(g, cx, cy, S, a, 4); spokes(g, cx, cy, a * S, 4 * S, 16, `rgba(160,58,148,${.25 + .5 * min(1, e / 3)})`, small ? 1.4 : 2.3); if (hot > 0) spark(g, cx, cy, a * S, 4 * S, still ? 0 : m.t, small, hot);
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 3.8, y1: 4.7, xt: [[1], [2], [3]], yt: [[1], [2], [3], [4]], yn: small ? '심 표면 전기장' : '심 표면의 전기장 (kV/mm)', xn: small ? '심 a (mm)' : '심의 반지름 a (mm)', xc: COP, l: 24, L: 40}), f = v => M.top(v, 4), P1 = Array.from({length: 120}, (_, i) => .165 + 3.4 * i / 119).filter(v => f(v) <= 4.7);
    g.fillStyle = 'rgba(194,58,43,.08)'; g.fillRect(P.X(0), P.Y(4.7), P.X(3.8) - P.X(0), P.Y(3) - P.Y(4.7)); limit(g, m, P, 3.8); pen.line(g, P1.map(v => [P.X(v), P.Y(f(v))]), EF, small ? 3 : 5); P.axis();
    pen.text(g, small ? '불꽃' : '공기에 불꽃이 튀어요', P.X(1.8), P.Y(3.75), small ? 13 : 15, {c: HOT, w: 600, halo: 0}); pen.dot(g, P.X(a), P.Y(min(4.7, e)), small ? 6 : 10, '#fff'); pen.dot(g, P.X(a), P.Y(min(4.7, e)), small ? 4.4 : 7.4, hot > .5 ? HOT : EF); veil(g, m.A.x0, h);
  };
  /* 전위의 언덕: 심의 꼭대기가 3 kV, 그물이 0 */
  const RAD = Array.from({length: 7}, (_, i) => 4 ** (i / 6));
  const hill = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, cx = A.x0 + W * (small ? .5 : .47), cy = A.y0 + H * (small ? .65 : .635), z = min(W / 9.6, H / 6.3), yaw = still ? .4 : m.t * .1, pit = .5, cb = cos(pit), sb = sin(pit), hz = z * 1.08, px = small ? 13 : 16, N = 30;
    const Q = (r, q, v) => [cx + r * cos(q + yaw) * z, cy - v * hz * cb + r * sin(q + yaw) * z * sb], dep = (r, q) => r * sin(q + yaw); room(g, w, h);
    g.beginPath(); g.ellipse(cx, cy + 5, 4.35 * z, 4.35 * z * sb, 0, 0, TAU); g.fillStyle = 'rgba(70,85,120,.16)'; g.fill();
    const F = []; for (let i = 0; i < 6; i++) for (let j = 0; j < N; j++) { const q0 = j * TAU / N, q1 = (j + 1) * TAU / N, v0 = 3 - i * .5, v1 = v0 - .5; F.push([dep((RAD[i] + RAD[i + 1]) / 2, (q0 + q1) / 2), [Q(RAD[i], q0, v0), Q(RAD[i + 1], q0, v1), Q(RAD[i + 1], q1, v1), Q(RAD[i], q1, v0)], i, sin((q0 + q1) / 2 + yaw + .7)]); } F.sort((a, b) => a[0] - b[0]);
    const ball = still ? .9 : clamp((m.t % 5.2 - .5) / 2.9, 0, 1), rb = M.where(ball * M.when(4)), vb = M.pot(1, 4, rb), qb = 1.15 - yaw, B = Q(rb, qb, vb), db = dep(rb, qb);
    for (const [, p, i, l] of F) { const u = (6 - i) / 6; pen.area(g, p, `rgba(${round(mix(118, 226, u) + l * 10)},${round(mix(160, 142, u) + l * 10)},${round(mix(222, 132, u) + l * 10)},.94)`); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .8; g.stroke(); if (i % 2) pen.line(g, [p[1], p[2]], i > 4 ? '#5a6f84' : 'rgba(255,255,255,.95)', i > 4 ? (small ? 3 : 6) : small ? 1.3 : 2.4); }
    const topP = Array.from({length: 41}, (_, j) => Q(1, j * TAU / 40, 3)); pen.area(g, topP, '#d98a4c'); pen.line(g, topP, COP, small ? 1.4 : 2.4);
    const way = Array.from({length: 41}, (_, j) => { const r = mix(1, rb, j / 40); return Q(r, qb, M.pot(1, 4, r)); }); pen.line(g, way, 'rgba(255,255,255,.95)', small ? 3.4 : 6); pen.line(g, way, POS, small ? 1.7 : 3); charge(g, B[0], B[1] - (small ? 5 : 9), small ? 6.5 : 11, 1);
    const L = (r, v, t, c, s, dy = 0) => { const p = [cx + s * r * z, cy - v * hz * cb]; pen.chip(g, t, p[0] + s * (small ? 6 : 14), p[1] + dy, px, {al: s > 0 ? 'left' : 'right', c, W: w}); };
    L(1, 3, small ? '심 3 kV' : '심의 전위 3 kV', COP, -1, -2); L(4, 0, small ? '그물 0' : '그물 0 kV', NET, 1, small ? 10 : 18); L(1.587, 2, '2 kV', VOL, 1); L(2.52, 1, '1 kV', VOL, 1); veil(g, A.x0, h);
  };
  /* 바꿔 보기와 문제에 쓰는 단면과 그래프 */
  const geoF = m => two(m, 6);
  const freeA = (g, w, h, m) => {
    const {small, s, b} = m, G = geoF(m), {S, cx, cy} = G, px = small ? 13 : 16, e = EA(s), hot = clamp((e - M.AIR) / .2, 0, 1); room(g, w, h);
    face(g, cx, cy, S, s.a, s.b); const n = clamp(round(8 * e * s.a / 2.16 * 2), 6, 60); spokes(g, cx, cy, s.a * S, s.b * S, n, 'rgba(160,58,148,.5)', small ? 1.1 : 1.9); if (hot) spark(g, cx, cy, s.a * S, s.b * S, still ? 0 : m.t, small, hot);
    const u = still ? .45 : clamp((m.t % 3.4 - .3) / 2.5, 0, 1), rb = s.a * M.where(u * M.when(s.b / s.a)), q = 2.55; if (!hot) charge(g, cx + rb * S * cos(q), cy + rb * S * sin(q), small ? 5.5 : 9, 1);
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 6.4, y1: 4.2, xt: [[2], [4], [6]], yt: [[1], [2], [3], [4]], yn: small ? '전기장 (kV/mm)' : '전기장 (kV/mm)', xn: small ? 'r (mm)' : '가운데에서 잰 거리 r (mm)', l: 24, L: 40}), f = v => M.field(s.a, s.b, clamp(v, s.a, s.b)), cl = v => min(4.2, f(v));
    under(g, P, cl, s.a, s.b, 'rgba(35,96,196,.16)'); limit(g, m, P, 6.4); pen.line(g, curve(P, cl, s.a, s.b), EF, small ? 3 : 5); P.axis(); if (b.a !== s.a || b.b !== s.b) { const f0 = v => min(4.2, M.field(b.a, b.b, clamp(v, b.a, b.b))); pen.line(g, curve(P, f0, b.a, b.b), 'rgba(120,132,145,.6)', small ? 1.6 : 2.4, [6, 5]); }
    pen.dot(g, P.X(s.a), P.Y(cl(s.a)), small ? 5 : 8, hot ? HOT : EF); pen.chip(g, '넓이는 늘 3 kV', P.X(6.4), P.Y(3) + (small ? 17 : 28), px, {al: 'right', c: VOL, W: w}); for (const K of tube.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'a' ? COP : NET, K.q, m.hot === K.id || m.hold === K.id, small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 가장 약한 굵기 찾기 */
  const tune = (g, w, h, m) => {
    const {small, s, ui} = m, G = geoF(m), {S, cx, cy} = G, go = ui.wait === 0, k = go || ui.tune > 1 ? (still ? 1 : ease(m.t / 1.2)) : 0, px = small ? 13 : 16; room(g, w, h);
    face(g, cx, cy, S, s.a, s.b); if (k) spokes(g, cx, cy, s.a * S, mix(s.a, s.b, k) * S, 16, 'rgba(160,58,148,.55)', small ? 1.3 : 2.2); else if (!still) ring(g, cx, cy, s.a * S + (small ? 3 : 5), `rgba(168,88,31,${.35 + .25 * sin(m.t * 3)})`, 2);
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 2.9, y1: 3.2, xt: [[1], [2]], yt: [[1], [2], [3]], yn: small ? '심 표면 전기장' : '심 표면의 전기장 (kV/mm)', xn: small ? '심 a (mm)' : '심의 반지름 a (mm)', xc: COP, l: 24, L: 40}), f = v => M.top(v, s.b);
    if (ui.tune > 1) pen.line(g, curve(P, f, .34, 2.6), EF, small ? 2.6 : 4); P.axis(); for (const a of m.mem.try || []) pen.dot(g, P.X(a), P.Y(min(3.2, f(a))), small ? 3.6 : 6, 'rgba(120,132,145,.75)');
    const e = f(s.a), E1 = min(3.2, e * k); pen.line(g, [[P.X(s.a), P.Y(0)], [P.X(s.a), P.Y(E1)]], EF, small ? 5 : 10); pen.dot(g, P.X(s.a), P.Y(E1), small ? 5 : 8, EF); if (k > .95) pen.chip(g, `${num(e, 2)} kV/mm`, P.X(2.9), P.Y(2.6), px, {al: 'right', c: EF, W: w}); else if (!k) pen.text(g, '?', P.X(s.a), P.Y(1.5), small ? 24 : 44, {c: EF, w: 700});
    if (ui.k) for (const K of tube.knobs(m)) pen.knob(g, K.x, K.y, COP, K.q, m.hot === K.id || m.hold === K.id, small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 그물을 2배로 키우면 */
  const wider = (g, w, h, m) => {
    const {small, ui} = m, G = geoF(m), {S, cx, cy} = G, on = ui.wide > 1, b = still ? 6 : key(m.t, [[0, 3], [1.1, 3], [3, 6], [6, 6], [7.2, 3]]), px = small ? 13 : 16; room(g, w, h);
    face(g, cx, cy, S, 1.5, b); const e = M.top(1.5, b); if (on) spokes(g, cx, cy, 1.5 * S, b * S, 24, `rgba(160,58,148,${.25 + .22 * e})`, small ? 1.2 : 2);
    const P = plot(g, m, G.gx, G.gy, G.gw, G.gh, {x1: 6.4, y1: 3.3, xt: [[1.5, '1.5'], [3], [6]], yt: [[1], [2], [3]], yn: small ? '전기장 (kV/mm)' : '전기장 (kV/mm)', xn: small ? 'r (mm)' : '가운데에서 잰 거리 r (mm)', l: 24, L: 40});
    if (!on) { const f = v => M.field(1.5, 3, v); pen.line(g, curve(P, f, 1.5, 3 - 1e-9), 'rgba(120,132,145,.7)', small ? 2.4 : 4); pen.text(g, '?', P.X(4.5), P.Y(1.6), small ? 30 : 56, {c: EF, w: 700}); pen.chip(g, num(M.top(1.5, 3), 2), P.X(1.5) + (small ? 7 : 12), P.Y(2.885) - (small ? 2 : 4), px, {al: 'left', c: GREY}); P.axis(); return veil(g, m.A.x0, h); }
    const f = v => M.field(1.5, b, min(v, b - 1e-9)); pen.line(g, curve(P, v => M.field(1.5, 3, min(v, 3 - 1e-9)), 1.5, 3), 'rgba(120,132,145,.6)', small ? 2 : 3, [6, 5]); under(g, P, f, 1.5, b, 'rgba(35,96,196,.16)'); pen.line(g, curve(P, f, 1.5, b), EF, small ? 3 : 5); P.axis(); pen.dot(g, P.X(1.5), P.Y(e), small ? 5 : 8, EF); pen.chip(g, num(e, 2), P.X(1.5) + (small ? 9 : 16), P.Y(e) - (small ? 5 : 8), px, {al: 'left', c: EF}); veil(g, m.A.x0, h);
  };
  /* 심 +3, 그물 −1 */
  const uneven = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.uneven > 1, W = w - A.x0, H = h - A.y0, R = H * .3, S = R / 4, cx = A.x0 + W * .5, cy = A.y0 + H * .5, nw = small ? 18 : 32, r = small ? 5 : 9, k = on ? (still ? 1 : ease((m.t % 9 - .6) / 1.8) * (1 - ease((m.t % 9 - 8.4) / .5))) : 0; room(g, w, h);
    if (k) faded(g, k, () => { spokes(g, cx, cy, S * 1.2, R, 12, EF, small ? 1.5 : 2.6, small ? 4.6 : 8); spokes(g, cx, cy, R + nw, hypot(W, H), 8, EF, small ? 1.5 : 2.6, small ? 5 : 9, small ? .2 : .17); });
    band(g, cx, cy, R, R + nw, '#dde4ea'); faded(g, .45, () => braid(g, cx, cy, R, nw)); ring(g, cx, cy, R, '#73838f', 2); ring(g, cx, cy, R + nw, '#73838f', 2); core(g, cx, cy, S * 1.2);
    for (let i = 0; i < 6; i++) { const q = (i + .5) * TAU / 6; charge(g, cx + (S * 1.2 - r) * cos(q), cy + (S * 1.2 - r) * sin(q), r, 1); }
    /* 그물: 처음에는 −2개가 고르게. 옮겨 가면 안쪽 −6, 바깥쪽 +4 */
    const mid = R + nw / 2, wob = still ? 0 : .05 * sin(m.t * 1.7); if (k < 1) faded(g, 1 - k, () => { for (let i = 0; i < 2; i++) { const q = i * PI + .6 + wob; charge(g, cx + mid * cos(q), cy + mid * sin(q), r, -1); } });
    if (k) faded(g, k, () => { for (let i = 0; i < 6; i++) { const q = (i + .5) * TAU / 6, z = mix(mid, R + r * .9, k); charge(g, cx + z * cos(q), cy + z * sin(q), r, -1); } for (let i = 0; i < 4; i++) { const q = (i + .5) * TAU / 4, z = mix(mid, R + nw - r * .9, k); charge(g, cx + z * cos(q), cy + z * sin(q), r, 1); } });
    const px = small ? 13 : 17, L = (t, x, y, c, al) => pen.chip(g, t, x, y, px, {al, c, W: w}), bx = cx + R + nw + (small ? 12 : 40); L('심 +3 nC', cx - R - nw - (small ? 8 : 34), cy, POS, 'right'); if (!on || k < .05) L(small ? '그물 −1 nC' : '그물 전체 −1 nC', bx, cy - (on ? 0 : small ? 18 : 30), NEG, 'left'); else if (k > .9) { L(small ? '안쪽 −3 nC' : '안쪽 면 −3 nC', bx, cy - (small ? 14 : 20), NEG, 'left'); L(small ? '바깥 +2 nC' : '바깥 면 +2 nC', bx, cy + (small ? 14 : 20), POS, 'left'); } if (!on) pen.text(g, '?', bx + (small ? 34 : 64), cy + (small ? 20 : 34), small ? 32 : 58, {c: EF, w: 700}); veil(g, A.x0, h);
  };

  const mm = (c, v, d = 2) => tint(c, `${trim(v, d)} mm`);
  const tube = {
    k: '원통 사이', nick: '심과 그물 사이',
    s: {a: 1, b: 4}, b: {a: 1, b: 4}, act: 'a', cols: '1.1fr 1.05fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '심의 반지름 a', u: 'mm', d: 1, fmt: v => trim(v, 1), min: .2, max: 2.6, step: .1, x0: .2, c: COP},
      b: {i: 1, at: [0, 1], n: '그물의 반지름 b', u: 'mm', d: 1, fmt: v => trim(v, 1), min: 3, max: 6, step: .5, x0: 3, c: NET},
      L: {at: [1, 1], n: '비의 로그 ln(b/a)', d: 2, c: LOG, f: LN, e: s => `ln(${tint(NET, trim(s.b, 1))} ÷ ${tint(COP, trim(s.a, 1))})`},
      E: {at: [2, .5], n: '심 표면의 전기장', u: 'kV/mm', d: 2, c: EF, col: s => (EA(s) > M.AIR ? HOT : EF), f: EA, lo: () => 0, hi: () => 5.6, e: s => `3 kV ÷ (${mm(COP, s.a, 1)} × ${tint(LOG, num(LN(s), 2))})`},
    },
    l: [['a', 'E', '가늘수록 몰려요'], ['a', 'L'], ['b', 'L'], ['L', 'E']],
    enter(m, st) { m.mem.own = 0; if (!st || !st.btn) m.mem.try = []; else m.mem.try = m.mem.try || []; },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { const {ui, s, small} = m; if (!ui.k) return []; const {S, cx, cy} = geoF(m), K = [{id: 'a', q: -.75, x: cx + s.a * S * cos(-.75), y: cy + s.a * S * sin(-.75), r: small ? 24 : 32}]; if (ui.k > 1) K.push({id: 'b', q: .75, x: cx + s.b * S * cos(.75), y: cy + s.b * S * sin(.75), r: small ? 26 : 34}); return K; },
    pull(m, id, x, y) { const {S, cx, cy} = geoF(m), r = hypot(x - cx, y - cy) / S; m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; if (id === 'a') m.set({a: clamp(round(r * 10) / 10, .2, 2.6)}, 'a'); else m.set({b: clamp(round(r * 2) / 2, 3, 6)}, 'b'); },
    steps: [
      {
        k: '예상', h: '그물 바깥에 놓은<br>+알갱이는 어떻게 될까요?', p: '굵은 구리 심에 +전하가 있어요. 심만 있으면 알갱이가 밀려나요. 이제 같은 양의 −전하를 띤 촘촘한 그물을 둘러씌워요.',
        s: {a: 1, b: 4}, show: [], fix: 1, ui: {out: 1}, ask: ['바깥으로 밀려난다', '안쪽으로 끌려간다', '아무 힘도 받지 않는다'],
        a: {h: '그물 바깥에는<br>전기장이 없어요', show: [], ui: {out: 2}, p: ['그물이 없을 때는 그래요. 그물을 씌우면 심이 미는 만큼 그물이 당겨서 힘이 0이 돼요.', '그물이 더 가까워도 더 세게 당기지는 않아요. 심이 미는 힘과 똑같아서 지워져요.', '맞아요. 심이 미는 만큼 그물이 당겨서 지워져요. 안테나선의 신호가 밖으로 새지 않는 까닭이에요.']},
        go: '그럼 그물 안쪽은요?',
      },
      {
        k: '퍼짐', h: '바깥으로 갈수록<br>전기력선이 성겨져요', p: '3 kV를 걸면 심에서 나온 선 16개가 그물까지 그대로 가요. 둘레가 2배 길어지면 선의 간격도 2배라서 전기장은 절반이에요. 그래서 전기장은 1/r로 줄어요.',
        s: {a: 1, b: 4}, show: ['E'], lit: ['a', 'E'], fix: 1, ui: {sparse: 1},
      },
      {
        k: '띠', h: '얇은 띠를 모두 더하면<br>심과 그물의 전압이에요', p: '띠 하나의 넓이는 그 자리의 전기장에 띠의 폭을 곱한 값, 곧 띠를 건널 때 줄어드는 전압이에요. 심에서 그물까지 더하면 3 kV가 돼요. <b>V = ∫E dr</b>',
        s: {a: 1, b: 4}, show: ['E'], lit: ['E'], fix: 1, ui: {strips: 1},
      },
      {
        k: '같은 비', h: '2배 멀어질 때마다<br>같은 전압이 줄어요', p: '1 mm에서 2 mm까지도, 2 mm에서 4 mm까지도 1.5 kV예요. 폭이 2배가 되면 높이는 절반이 되니까요. 전압을 정하는 것은 거리의 차가 아니라 비라서 ln(b/a)로 적어요.',
        s: {a: 1, b: 4}, show: ['L', 'E'], lit: ['a', 'b', 'L'], fix: 1, ui: {ratio: 1},
      },
      {
        k: '가는 심', h: '심이 너무 가늘면<br>표면에서 불꽃이 튀어요', p: '같은 전압이면 가는 심의 둘레에 선이 몰리고, 너무 굵어도 틈이 좁아져 세져요. 그 사이 a = b ÷ 2.72일 때 가장 약해요. 공기는 약 3 kV/mm까지 버틴다고 보았어요.',
        s: {a: 1.5, b: 4}, show: ['L', 'E'], lit: ['a', 'L', 'E'], fix: 1, ui: {thin: 1},
      },
      {
        k: '합치기', h: '전위는 심 곁에서 가파르고<br>그물 쪽으로 완만해져요', p: '비탈의 기울기가 전기장이에요. 심 표면에서 3 kV ÷ (1 mm × 1.39) = 2.16 kV/mm로 가장 가팔라요. 흰 고리는 1 kV마다 그었고, 바깥으로 갈수록 간격이 넓어져요.',
        s: {a: 1, b: 4}, fix: 1, ui: {hill: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (EA(s) > M.AIR ? `심 표면이 ${num(EA(s), 2)} kV/mm라<br>불꽃이 튀어요` : abs(s.a - M.best(s.b)) < .06 ? '그물의 1 ÷ 2.72일 때<br>심 표면이 가장 약해요' : `심 표면의 전기장은<br>${num(EA(s), 2)} kV/mm예요`), p: '심과 그물의 가장자리를 끌어 보세요. 전압은 3 kV 그대로라 그래프 아래의 넓이는 늘 같아요. <b>E = V / (r ln(b/a))</b>',
        s: {a: .6, b: 4}, b: {a: 1, b: 4}, ui: {free: 1, k: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '심 표면의 전기장이<br>가장 약한 굵기를 찾으세요', p: '그물의 반지름은 5.5 mm, 전압은 3 kV예요. 심의 굵기를 정하고 전압을 걸어 보세요.',
            s: {a: 1, b: 5.5}, b: {a: 1, b: 5.5}, show: [], lit: ['a'], keep: 1, fix: ['b'], ui: {tune: 1, k: 1, wait: 1}, btn: '전압 걸기', throw: () => 1.6, after: {tune: 2, k: 0, wait: 0},
            ok: m => { m.mem.try = [...(m.mem.try || []), m.s.a]; return abs(m.s.a - M.best(5.5)) < .15; }, yes: '맞았어요. 약 2 mm예요', yp: 'a ln(b/a)를 a로 미분해 0으로 두면 ln(b/a) = 1이에요. 그래서 a = b/e = 5.5 ÷ 2.72 = 2.02 mm예요. 이때 E = V/a라서 약 1.5 kV/mm예요.',
            no: ({s}) => `${num(M.top(s.a, 5.5), 2)} kV/mm예요. ${s.a < 2 ? '아직 심에 선이 몰려 있어요. 더 굵게 해 보세요.' : '틈이 좁아져 다시 세졌어요. 조금 가늘게 해 보세요.'}`,
          },
          {
            h: '그물을 2배로 키우면<br>심 표면의 전기장은?', p: '심의 반지름은 1.5 mm, 전압은 3 kV 그대로예요. 그물의 반지름만 3 mm에서 6 mm로 키워요.',
            s: {a: 1.5, b: 3}, b: {a: 1.5, b: 3}, show: [], lit: ['a', 'b'], keep: 1, fix: 1, ui: {wide: 1}, after: {wide: 2}, then: m => { m.t = 0; }, ask: ['절반', '3분의 1', '4분의 1'], ok: 0,
            yes: '맞았어요. 절반이에요', yp: 'b/a가 2에서 4가 되면 ln 2에서 ln 4 = 2 ln 2로 2배예요. 전압과 a가 그대로이니 E = V/(a ln(b/a))는 2.89에서 1.44 kV/mm로 절반이 돼요.',
            why: ['', '틈이 1.5 mm에서 4.5 mm로 3배가 된 것은 맞아요. 전기장이 고른 평행판이라면 그 답이에요.', '거리의 제곱으로 약해진다고 본 값이에요. 그것은 점전하 둘레의 전기장이에요.'],
          },
          {
            h: '그물의 바깥쪽 면에는<br>전하가 얼마나 있을까요?', p: '1 m마다 심에는 +3 nC이 있고, 어디에도 잇지 않은 그물에는 모두 합쳐 −1 nC이 있어요.',
            s: {a: 1, b: 4}, b: {a: 1, b: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {uneven: 1}, after: {uneven: 2}, then: m => { m.t = 0; }, ask: ['−1 nC', '0 nC', '+2 nC'], ok: 2,
            yes: '맞았어요. +2 nC이에요', yp: '도체 속은 전기장이 0이라 심의 선이 모두 안쪽 면에서 끝나요. 안쪽 면이 −3 nC이니 바깥쪽 면은 −1 − (−3) = +2 nC이에요. 이때는 바깥에도 전기장이 있어요.',
            why: ['그물의 전하가 모두 바깥쪽 면에 있다고 본 값이에요. 심의 전하가 안쪽 면으로 −전하를 끌어당겨요.', '심과 그물의 전하가 크기까지 같을 때의 답이에요. 이번에는 합이 +2 nC이에요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.out) return shield(g, w, h, m);
      if (ui.sparse) return sparse(g, w, h, m);
      if (ui.strips) return strips(g, w, h, m);
      if (ui.ratio) return ratio(g, w, h, m);
      if (ui.thin) return thin(g, w, h, m);
      if (ui.hill) return hill(g, w, h, m);
      if (ui.tune) return tune(g, w, h, m);
      if (ui.wide) return wider(g, w, h, m);
      if (ui.uneven) return uneven(g, w, h, m);
      return freeA(g, w, h, m);
    },
  };
  /* ══ 2. 1 m 의 전기 용량 ══ 심 지름이 아니라 반지름 a, 그물의 안쪽 반지름 b */
  const MN = ['공기', '발포 폴리에틸렌', '폴리에틸렌'], MS = ['공기', '발포', 'PE'], er = s => M.EPS[round(s.k)], CC = s => M.cap(er(s), s.a, s.b);
  const geoC = (m, b = 6) => two(m, b);
  /* −전하와 선을 n 개까지 켠다. 하나가 선 하나 */
  const load = (g, x, y, S, a, b, n, on, small, c = EF) => { for (let i = 0; i < n; i++) { const q = (i + .5) * TAU / n - PI / 2, k = clamp(on - i, 0, 1), r = small ? 4 : 7; if (k <= 0) break; faded(g, k, () => { pen.line(g, [[x + a * S * cos(q), y + a * S * sin(q)], [x + b * S * cos(q), y + b * S * sin(q)]], c, small ? 1.4 : 2.4); charge(g, x + (b * S - r) * cos(q), y + (b * S - r) * sin(q), r, -1); if (a * S > r * 2.2) charge(g, x + (a * S - r * .9) * cos(q), y + (a * S - r * .9) * sin(q), r * .9, 1); }); } };
  const halve = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.half > 1, W = w - A.x0, H = h - A.y0, R = min(H * .32, W * .175), S = R / 4, cy = A.y0 + H * (small ? .42 : .45), px = small ? 13 : 16, t = still ? 5 : m.t % 8, a2 = on || still ? .5 : key(m.t, [[0, 1], [1.2, 1], [3, .5], [5.6, .5], [6.8, 1]]); room(g, w, h);
    [[.27, 1, 12, '40 pF'], [.76, a2, 8, '27 pF']].forEach(([f, a, n, c], i) => { const x = A.x0 + W * f + (small ? 0 : 12); face(g, x, cy, S, a, 4); if (on) load(g, x, cy, S, a, 4, n, still ? n : clamp((t - .5) * 5, 0, n) * (1 - ease((t - 7.5) / .5)), small); const y = cy + R * 1.16 + (small ? 16 : 30); pen.chip(g, on ? (small ? c : `1 m에 ${c}`) : `심 ${i ? trim(a, 1) : 1} mm`, x, y, px + (on ? 2 : 0), {c: on ? CAP : COP, W: w}); });
    if (!on) pen.text(g, '?', A.x0 + W * .515 + (small ? 0 : 12), cy, small ? 32 : 58, {c: CAP, w: 700}); else faded(g, still ? 1 : ease((t - 2.9) / .4) * (1 - ease((t - 7.3) / .3)), () => pen.text(g, '12 : 8', A.x0 + W * .515 + (small ? 0 : 12), cy + R * 1.16 + (small ? 16 : 30), small ? 16 : 22, {c: EF, w: 700})); veil(g, A.x0, h);
  };
  /* 껍질을 벗긴 케이블 끝. x 는 심의 끝, dir 은 케이블이 이어지는 쪽 */
  const strip = (g, x, y, z, d, len) => {
    const seg = (a, b, r, c) => { const s = g.createLinearGradient(0, y - r, 0, y + r); s.addColorStop(0, c[1]); s.addColorStop(.32, c[0]); s.addColorStop(1, c[1]); g.fillStyle = s; g.fillRect(min(x + d * a, x + d * b), y - r, abs(b - a), r * 2); };
    seg(z * 9, len, z * 3.1, ['#5b6672', '#2f3943']); seg(z * 6.2, z * 9, z * 2.3, ['#d7dee5', '#8b99a6']); g.beginPath(); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const u = x + d * z * (6.2 + i * .35); g.moveTo(u, y - k * z * 2.3); g.lineTo(u + d * z * .35, y + k * z * 2.3); } g.strokeStyle = 'rgba(100,115,130,.6)'; g.lineWidth = 1; g.stroke(); seg(z * 2.6, z * 6.2, z * 1.9, ['#fdf8ea', '#d9cba6']); seg(0, z * 2.6, max(1.6, z * .42), ['#f0b27a', '#a8581f']);
  };
  const reel = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, desk = A.y0 + H * .74, R = H * (small ? .25 : .27), cx = A.x0 + R + (small ? 8 : 26), cy = desk - R - 4, x0 = cx, x1 = w - (small ? 42 : 70), u = (x1 - cx - R * .9) / 3, L = still ? 3 : key(m.t, [[0, 1], [1.3, 1], [2.5, 2], [3.8, 2], [5, 3], [7.4, 3], [8.6, 1]]), y = desk - (small ? 9 : 14), z = small ? 3 : 4.6, px = small ? 13 : 16, s0 = cx + R * .9, C1 = CC(m.s); room(g, w, h, desk);
    /* 자 */
    for (let i = 0; i <= 3; i++) { const x = s0 + u * i; pen.line(g, [[x, desk + 2], [x, desk + (small ? 9 : 16)]], '#6b5630', 2); pen.text(g, i ? `${i} m` : '0', x, desk + (small ? 20 : 32), px, {halo: 0, c: '#5d4a28', w: 600}); }
    /* 타래: 풀려 나간 만큼 얇아지고 돈다 */
    const rr = R * (.86 - .05 * L), ang = -L * u / rr; pen.dot(g, cx, cy, R, '#c79a62'); pen.dot(g, cx, cy, R * .93, '#dcb47c'); pen.dot(g, cx, cy, rr, '#2f3943'); for (let i = 1; i < 5; i++) ring(g, cx, cy, rr * (1 - i * .13), 'rgba(255,255,255,.13)', 1.5); pen.dot(g, cx, cy, R * .36, '#c79a62'); for (let i = 0; i < 3; i++) { const q = ang + i * TAU / 3; pen.dot(g, cx + R * .2 * cos(q), cy + R * .2 * sin(q), R * .07, '#8a6236'); } pen.dot(g, cx, cy, R * .07, '#5d6670');
    /* 나온 케이블 */
    const ex = s0 + u * L; pen.line(g, [[cx, cy + rr - z * 3.1], [cx + R * .5, y], [s0, y]], '#39444f', z * 6.2); strip(g, ex + z * 9, y, z, -1, ex + z * 9 - s0 + 2);
    for (let i = 0; i < 3; i++) { const k = clamp((L - i) * 1.4 - .4, 0, 1); faded(g, k, () => { const a = s0 + u * i + 3, b = s0 + u * (i + 1) - 3, yy = y - (small ? 22 : 36); pen.span(g, a, yy, b, yy, CAP, small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? `${num(C1, 1)}` : `${num(C1, 1)} pF`, (a + b) / 2, yy - (small ? 15 : 23), px, {c: CAP}); }); }
    /* 측정기와 집게 줄 */
    const mw = small ? 112 : 204, mh = small ? 44 : 78, mx = s0 + u * 1.5 - mw / 2 + (small ? 6 : 0), my = A.y0 + (small ? 4 : 18); for (const [c, d] of [['#c8402f', 0], ['#2b3640', 1]]) { g.beginPath(); g.moveTo(mx + 3, my + mh * (.4 + d * .25)); g.bezierCurveTo(mx - (mx - cx) * .55, my + mh * (.35 + d * .3), cx + d * 5, cy - R * 1.1, cx + d * 4 - 2, cy); g.strokeStyle = c; g.lineWidth = small ? 1.8 : 3; g.stroke(); } pen.box(g, mx, my, mw, mh, small ? 7 : 12, '#46525f'); pen.box(g, mx + mw * .06, my + mh * .14, mw * .88, mh * .72, 5, '#dff0e4'); pen.text(g, `${num(C1 * L, 1)} pF`, mx + mw / 2, my + mh * .5, small ? 17 : 29, {halo: 0, c: '#1f4d37', w: 700}); veil(g, A.x0, h);
  };
  /* 2배짜리 껍질을 떼어 줄지어 세운다 */
  const SHC = ['#f3c9a0', '#bfe0c8', '#c6d6f2'];
  const shells = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, gap = small ? 20 : 62, S = min((W - (small ? 30 : 60) - gap * 2) / 14, H * (small ? .68 : .7) / 8), T = 10, t = still ? 3.6 : m.t % T, k = still ? 1 : ease((t - .9) / 1.3) * (1 - ease((t - 8.6) / 1.2)), drop = still ? 0 : ease((t - 4.9) / .7) * (1 - ease((t - 8.3) / .3)), cy = A.y0 + H * (small ? .42 : .44), px = small ? 13 : 17, R = [.5, 1, 2, 4], tot = 14 * S + gap * 2, l = A.x0 + (W - tot) / 2, X = [l + S, l + 2 * S + gap + 2 * S, l + 6 * S + gap * 2 + 4 * S], mid = A.x0 + W / 2; room(g, w, h);
    const ax = i => mix(mid, X[i], k), al = i => (i ? 1 : 1 - drop);
    if (k > .5) faded(g, (k - .5) * 2, () => { const a = l - (small ? 12 : 26), b = l + tot + (small ? 12 : 26); pen.line(g, [[drop > .5 ? X[1] - 2 * S - gap * .6 : a, cy], [b, cy]], '#5d6a76', small ? 2 : 3.4); });
    for (let i = 2; i >= 0; i--) faded(g, al(i), () => { const x = ax(i); if (k > .02) pen.dot(g, x, cy, R[i + 1] * S, '#eef1f8'); band(g, x, cy, R[i] * S, R[i + 1] * S, SHC[i]); ring(g, x, cy, R[i + 1] * S, '#5a6f84', small ? 2 : 3.4); ring(g, x, cy, R[i] * S, COP, small ? 2 : 3.4); if (k < .98 && i === 0) faded(g, 1 - k, () => core(g, mid, cy, .5 * S)); const n = [3, 3, 3][i] * 4; for (let j = 0; j < n; j++) { const q = (j + .5) * TAU / n, r0 = R[i] * S, r1 = R[i + 1] * S; if (r1 - r0 > (small ? 8 : 12)) pen.line(g, [[x + r0 * cos(q), cy + r0 * sin(q)], [x + r1 * cos(q), cy + r1 * sin(q)]], 'rgba(160,58,148,.45)', small ? 1.1 : 1.8); } });
    if (k > .96) { const y = cy + 4 * S + (small ? 15 : 30); ['0.5 → 1', '1 → 2', '2 → 4'].forEach((s, i) => faded(g, al(i), () => { pen.chip(g, '80 pF', X[i], cy - R[i + 1] * S - (small ? 13 : 20), px, {c: CAP}); if (!small) pen.text(g, s + ' mm', X[i], cy + R[i + 1] * S + 18, 14, {c: C.soft, w: 600}); })); const y2 = h - (small ? 18 : 26), tx = small ? mid : X[0] + (X[1] - X[0]) * .5 - S; faded(g, 1, () => pen.chip(g, drop > .5 ? '80 ÷ 2 = 40 pF' : '80 ÷ 3 = 27 pF', small ? mid : max(tx, A.x0 + 120), small ? y2 : A.y0 + 40, small ? 15 : 20, {c: CAP, W: w})); if (!small) pen.text(g, drop > .5 ? '심이 1 mm면 껍질 둘' : '심이 0.5 mm면 껍질 셋', max(tx, A.x0 + 120), A.y0 + 76, 15, {c: COP, w: 600}); } else if (small) pen.chip(g, '2배씩 커지는 껍질 셋', mid, h - 18, 13, {c: C.soft}); else pen.chip(g, '반지름이 2배씩 커지는 껍질 셋', mid, cy + 4 * S + 30, 16, {c: C.soft}); veil(g, A.x0, h);
  };
  /* 절연체를 채우면 분자가 분극되고 전하가 더 모인다 */
  const fill = (g, w, h, m) => {
    const {small} = m, G = two(m), {S, cx, cy} = G, T = 9.6, t = still ? 7 : m.t % T, k1 = ease((t - 1.2) / 1.1), k2 = ease((t - 4) / 1.1), end = still ? 0 : ease((t - T + .7) / .6), a = 2, b = 4, px = small ? 13 : 16, lv = (1 + .5 * k1 + .8 * k2) * (1 - end) + end, cw = (c0, k) => { if (k <= 0) return; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, b * S, -PI / 2, -PI / 2 + TAU * k); g.closePath(); g.fillStyle = c0; g.fill(); }; room(g, w, h);
    face(g, cx, cy, S, a, b, {core: 0}); faded(g, 1 - end, () => { cw('#f1e5c9', k1); if (k1 >= 1 && k2 < 1) foam(g, cx, cy, a * S, b * S); cw('#e6d3a2', k2); });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 20; i++) { const q = (i + j * .5) * TAU / 20, f = ((q + PI / 2) % TAU) / TAU, on = k2 > f || (k1 > f && i % 2 === j % 2); if (!on || end > .5) continue; const r = (a + .62 + j * .78) * S, x = cx + r * cos(q), y = cy + r * sin(q), dq = q + .18 * (still ? 0 : sin(m.t * 3 + i * 2.1 + j)), L = S * .2; faded(g, 1 - end * 2, () => { pen.line(g, [[x - L * cos(dq), y - L * sin(dq)], [x, y]], '#7fa9dd', S * .22); pen.line(g, [[x, y], [x + L * cos(dq), y + L * sin(dq)]], '#e79a90', S * .22); }); }
    core(g, cx, cy, a * S); const n = lv * 10, r = small ? 4.6 : 7.4; for (let i = 0; i < n - .01; i++) { const k = clamp(n - i, 0, 1), q = i * TAU / n - PI / 2; faded(g, k, () => { charge(g, cx + (a * S - r * 1.1) * cos(q), cy + (a * S - r * 1.1) * sin(q), r, 1); charge(g, cx + (b * S - r * .9) * cos(q), cy + (b * S - r * .9) * sin(q), r, -1); }); }
    const x = G.gx, y = G.gy, W = G.gw, H = G.gh; card(g, x, y, W, H); pen.text(g, small ? '1 m의 용량' : '1 m의 전기 용량 (pF)', x + (small ? 8 : 16), y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: CAP, w: 600});
    const b0 = y + H - (small ? 24 : 42), u = (b0 - y - (small ? 42 : 72)) / 185; [[1, 80, 1], [1.5, 120, k1], [2.3, 185, k2]].forEach(([, v, k], i) => { const X = x + W * (.2 + .3 * i), bw = W * .2, q = i ? k * (1 - end) : 1; pen.box(g, X - bw / 2, b0 - 185 * u, bw, 185 * u, 3, '#f1f4f7'); if (q > .01) pen.box(g, X - bw / 2, b0 - v * u * q, bw, v * u * q, 3, i === (end > .5 || k1 < .5 ? 0 : k2 < .5 ? 1 : 2) ? CAP : 'rgba(28,111,140,.4)'); if (q > .98) pen.text(g, `${v}`, X, b0 - v * u - (small ? 9 : 14), px, {halo: 0, c: CAP, w: 600}); pen.text(g, MS[i], X, b0 + (small ? 12 : 20), px, {halo: 0, c: INS, w: 600}); }); pen.line(g, [[x + 8, b0], [x + W - 8, b0]], GREY, 1.6); veil(g, m.A.x0, h);
  };
  /* 틈이 얇아질수록 평평해 보인다. 틈의 폭이 늘 같은 크기로 보이게 다가간다 */
  const flat = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, b = 1.5, a = still ? 1.4 : 1.5 - key(m.t, [[0, 1.1], [1, 1.1], [4.4, .1], [7.2, .1], [8.6, 1.1]]), vw = W * (small ? .52 : .55), gp = small ? 62 : 128, S = gp / (b - a), xm = A.x0 + vw * (small ? .62 : .6), cx = xm - (a + b) / 2 * S, cy = A.y0 + H / 2, px = small ? 13 : 16, r = small ? 5.5 : 9; room(g, w, h);
    g.save(); g.beginPath(); g.rect(A.x0 ? A.x0 - 70 : 0, 0, vw + (A.x0 ? 70 : 0), h); g.clip(); const nw = small ? 14 : 26; pen.dot(g, cx, cy, b * S + nw * 2, '#38434e'); pen.dot(g, cx, cy, b * S + nw, '#aab6c1'); ring(g, cx, cy, b * S + nw * .5, 'rgba(110,128,144,.5)', nw * .3, [5, 6]); pen.dot(g, cx, cy, b * S, MAT[0]);
    const s = g.createLinearGradient(cx - a * S, 0, cx + a * S, 0); s.addColorStop(0, '#b8642a'); s.addColorStop(1, '#e09a60'); pen.dot(g, cx, cy, a * S, s);
    const dy = small ? 30 : 46, n = ceil2(min(H / dy, TAU * b * S / dy)); for (let i = -n; i <= n; i++) { const q = (i + .5) * dy / (b * S); if (abs(q) > PI) continue; const c = cos(q), d = sin(q); pen.line(g, [[cx + a * S * c, cy + a * S * d], [cx + b * S * c, cy + b * S * d]], EF, small ? 1.5 : 2.6); head(g, cx + (a + b) / 2 * S * c, cy + (a + b) / 2 * S * d, q, small ? 4.6 : 8, EF); charge(g, cx + (a * S - r) * c, cy + (a * S - r) * d, r, 1); charge(g, cx + (b * S - r) * c, cy + (b * S - r) * d, r, -1); }
    g.restore();
    const x = A.x0 + vw + (small ? 7 : 20), P = plot(g, m, x, A.y0 + (small ? 3 : 18), w - x - (small ? 6 : 22), H - (small ? 8 : 38), {x1: 4, x0: 1, y1: 1.12, xt: [[1], [2], [3], [4]], yt: [[.5, '0.5'], [1]], yn: small ? '평행판 ÷ 원통' : '평행판 식 ÷ 원통 식', yc: CAP, xn: 'b/a', xc: LOG, l: 32, L: 46}), f = v => (v < 1.0001 ? 1 : log(v) / (v - 1)); pen.line(g, curve(P, f, 1, 4), CAP, small ? 3 : 5); const v = b / a; pen.dot(g, P.X(v), P.Y(f(v)), small ? 6 : 9, '#fff'); pen.dot(g, P.X(v), P.Y(f(v)), small ? 4.4 : 6.8, C.orange); pen.chip(g, num(f(v), 2), P.X(v) + (v > 2.9 ? 0 : small ? 8 : 14), P.Y(f(v)) - (small ? 15 : 25), px, {al: v > 2.9 ? 'center' : 'left', c: C.orangeT, W: w}); pen.text(g, small ? `틈 ${num(b - a, 1)} mm` : `심과 그물의 틈 ${num(b - a, 1)} mm`, P.X(2.5), P.Y(.18), px + 1, {halo: 0, c: INS, w: 600}); veil(g, A.x0, h);
  };
  const ceil2 = v => Math.ceil(v / 2) + 1;
  /* 바꿔 보기와 굵기 맞추기 */
  const freeC = (g, w, h, m) => {
    const {small, s, ui} = m, G = geoC(m), {S, cx, cy} = G, px = small ? 13 : 16, v = CC(s), n = clamp(round(v / 5), 2, 64), tune2 = ui.aim, go = ui.wait === 0 || ui.aim > 1, k = tune2 ? (go ? (still ? 1 : clamp(m.t / 1.2, 0, 1)) : 0) : m.mem.own || still ? 1 : min(1, (m.t % 6) / 1.8) * (1 - ease((m.t % 6 - 5.5) / .5)); room(g, w, h);
    face(g, cx, cy, S, s.a, s.b, {mat: round(s.k)}); load(g, cx, cy, S, s.a, s.b, n, k * n, small, n > 30 ? 'rgba(160,58,148,.4)' : EF);
    const x = G.gx, y = G.gy, W = G.gw, H = G.gh; card(g, x, y, W, H); const b0 = y + H - (small ? 24 : 42);
    if (tune2) { const u = (b0 - y - (small ? 40 : 66)) / 100, bw = W * .28, X = x + W * .42; pen.text(g, small ? '1 m의 용량' : '1 m의 전기 용량', x + W / 2, y + (small ? 13 : 24), px, {halo: 0, c: CAP, w: 600}); pen.box(g, X - bw / 2, b0 - 100 * u, bw, 100 * u, 3, '#eef2f6'); const q = min(100, v) * k; if (q > .5) pen.box(g, X - bw / 2, b0 - q * u, bw, q * u, 3, CAP); const yy = b0 - 40 * u; pen.line(g, [[x + W * .18, yy], [x + W * .66, yy]], HOT, small ? 2 : 3, [7, 5]); pen.text(g, '40 pF', x + W * .69, yy, px, {al: 'left', halo: 3, c: HOT, w: 600}); if (k > .95) pen.chip(g, `${num(v, 1)} pF`, X, b0 - q * u - (small ? 15 : 24), px, {c: CAP}); pen.line(g, [[x + W * .18, b0], [x + W * .66, b0]], GREY, 1.6); pen.text(g, '공기', X, b0 + (small ? 12 : 20), px, {halo: 0, c: INS, w: 600}); }
    else { pen.text(g, small ? '1 m의 용량 (pF)' : '1 m의 전기 용량 (pF)', x + (small ? 8 : 16), y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: CAP, w: 600}); const L = M.EPS.map(e => M.cap(e, s.a, s.b)), u = (b0 - y - (small ? 42 : 72)) / L[2]; L.forEach((c, i) => { const X = x + W * (.2 + .3 * i), bw = W * .2, me = i === round(s.k); pen.box(g, X - bw / 2, b0 - c * u, bw, c * u, 3, me ? CAP : '#cfdbe2'); pen.text(g, num(c), X, b0 - c * u - (small ? 9 : 14), px, {halo: 0, c: me ? CAP : C.soft, w: 600}); pen.text(g, MS[i], X, b0 + (small ? 12 : 20), px, {halo: 0, c: me ? INS : C.soft, w: 600}); }); pen.line(g, [[x + 8, b0], [x + W - 8, b0]], GREY, 1.6); }
    for (const K of wireC.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'a' ? COP : NET, K.q, m.hot === K.id || m.hold === K.id, small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 자로 재는 RG-59 */
  const gauge = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.rg > 1, W = w - A.x0, H = h - A.y0, z = min(W / 26, H / 15), x = A.x0 + W * .13, y = A.y0 + H * (small ? .44 : .45), px = small ? 13 : 17; room(g, w, h);
    strip(g, x, y, z * 1.45, 1, w - x + 20); const u = still ? 1 : key(m.t, [[0, 0], [1.6, 0], [2.4, 1], [4.6, 1], [5.4, 0]]), zz = z * 1.45, gx = x + mix(1.3, 4.4, u) * zz, rr = mix(max(1.6, zz * .42), zz * 1.9, ease(u * 2.7));
    /* 물린 자 */
    for (const d of [-1, 1]) { pen.area(g, [[gx - zz * .3, y + d * rr], [gx + zz * .3, y + d * rr], [gx + zz * .55, y + d * zz * 4.1], [gx - zz * .55, y + d * zz * 4.1]], '#9aa7b3'); pen.line(g, [[gx - zz * .3, y + d * rr], [gx + zz * .3, y + d * rr]], '#5d6a76', 2); } pen.box(g, gx - zz * .9, y + zz * 3.9, zz * 1.8, zz * .7, 3, '#7d8b98'); pen.chip(g, u > .5 ? '절연체 3.71 mm' : '심 0.56 mm', gx + (small ? 0 : 0), y - zz * 4.1 - (small ? 8 : 12), px, {c: u > .5 ? INS : COP, W: w});
    const X = x + zz * 9 + (w - x - zz * 9) * .48; if (on) { pen.chip(g, '1 m에 약 68 pF', X, y - zz * 3.1 - (small ? 20 : 36), px + 3, {c: CAP, W: w}); const n = 7; for (let i = 0; i < n; i++) { const a = x + zz * 9.6 + (w - x - zz * 10.5) * (i + .5) / n, k = still ? 1 : clamp(m.t * 3 - i, 0, 1); faded(g, k, () => { charge(g, a, y, small ? 6 : 11, 1); for (const d of [-1, 1]) charge(g, a, y + d * zz * 2.35, small ? 5 : 9, -1); }); } } else pen.text(g, '?', X, y - zz * 3.1 - (small ? 20 : 40), small ? 30 : 52, {c: CAP, w: 700});
    pen.text(g, small ? '폴리에틸렌(2.3)' : '심과 그물 사이는 폴리에틸렌(유전 상수 2.3)', X, y + zz * 3.1 + (small ? 18 : 34), small ? 13 : 16, {c: INS, w: 600}); veil(g, A.x0, h);
  };
  /* 두 겹에 걸리는 전압 */
  const layer = (g, w, h, m) => {
    const {small, ui} = m, on = ui.lay > 1, G = two(m), {S, cx, cy} = G, px = small ? 13 : 17, k = on ? (still ? 1 : ease((m.t - .4) / 1.6)) : 0; room(g, w, h); face(g, cx, cy, S, 1, 4); band(g, cx, cy, S, 2 * S, '#dfcf9f'); ring(g, cx, cy, 2 * S, INS, small ? 1.6 : 2.6); core(g, cx, cy, S);
    const u = still ? .5 : m.t * .25 % 1; for (let i = 0; i < 12; i++) { const q = (i + .5) * TAU / 12; pen.line(g, [[cx + S * cos(q), cy + S * sin(q)], [cx + 4 * S * cos(q), cy + 4 * S * sin(q)]], 'rgba(160,58,148,.3)', small ? 1.1 : 1.8); } const q0 = PI * .75, rb = mix(1.1, 3.9, u); charge(g, cx + rb * S * cos(q0), cy + rb * S * sin(q0), small ? 5 : 9, 1); pen.text(g, '유전 상수 2', cx, cy - 1.5 * S, small ? 13 : 16, {c: '#6d5210', w: 600, halo: 3, hc: '#e9dcb4'}); pen.text(g, '공기', cx, cy - 2.9 * S, small ? 13 : 16, {c: VOL, w: 600});
    const x = G.gx, y = G.gy, W = G.gw, H = G.gh, b0 = y + H - (small ? 14 : 28), U = (b0 - y - (small ? 36 : 62)) / 3, bw = W * .26, X = x + W * .36; card(g, x, y, W, H); pen.text(g, small ? '합쳐서 3 kV' : '합쳐서 3 kV', x + W / 2, y + (small ? 15 : 26), px, {halo: 0, c: VOL, w: 600}); pen.box(g, X - bw / 2, b0 - 3 * U, bw, 3 * U, 3, '#eef2f6');
    const v = mix(1.5, 1, k); if (k > .01) faded(g, min(1, k * 3), () => { g.fillStyle = 'rgba(138,106,28,.72)'; g.fillRect(X - bw / 2, b0 - v * U, bw, v * U); g.fillStyle = 'rgba(35,96,196,.6)'; g.fillRect(X - bw / 2, b0 - 3 * U, bw, (3 - v) * U); }); if (k > .96) { pen.text(g, '1 kV', X, b0 - .5 * U, px, {halo: 0, c: '#fff', w: 700}); pen.text(g, '2 kV', X, b0 - 2 * U, px, {halo: 0, c: '#fff', w: 700}); pen.text(g, small ? '절연체' : '절연체 쪽', X + bw * .65, b0 - .5 * U, px, {al: 'left', halo: 0, c: INS, w: 600}); pen.text(g, small ? '공기' : '공기 쪽', X + bw * .65, b0 - 2 * U, px, {al: 'left', halo: 0, c: VOL, w: 600}); } else if (!on) pen.text(g, '?', X, b0 - 1.5 * U, small ? 30 : 56, {c: VOL, w: 700}); veil(g, m.A.x0, h);
  };
  /* 통째로 2배 */
  const whole = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.big > 1, W = w - A.x0, H = h - A.y0, R = min(H * .27, W * .17), S = R / 6, cy = A.y0 + H * (small ? .42 : .44), k = still ? 2 : key(m.t, [[0, 1], [1, 1], [2.8, 2], [6.4, 2], [7.6, 1]]), px = small ? 13 : 16; room(g, w, h);
    [[.18, 1], [.7, k]].forEach(([f, q], i) => { const x = A.x0 + W * f + (small ? 0 : 10); face(g, x, cy, S, 1 * q, 3 * q, {mat: 1, nw: max(4, S * .5 * q), jw: max(5, S * .6 * q)}); if (on) load(g, x, cy, S, q, 3 * q, 10, 10, small); pen.chip(g, i ? '통째로 2배' : '처음', x, cy + 3 * q * S + max(9, S * 1.1 * q) + (small ? 15 : 24), px, {c: i ? NET : C.soft, W: w}); }); const X = A.x0 + W * .385 + (small ? 0 : 10); if (!on) pen.text(g, '?', X, cy, small ? 32 : 58, {c: CAP, w: 700}); else pen.text(g, '10 : 10', X, cy, small ? 15 : 24, {c: EF, w: 700}); veil(g, A.x0, h);
  };

  const wireC = {
    k: '전기 용량', nick: '1 m의 전기 용량',
    s: {a: 1, b: 4, k: 0}, b: {a: 1, b: 4, k: 0}, act: 'a', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '심의 반지름 a', u: 'mm', d: 2, fmt: v => trim(v, 2), min: .2, max: 1.4, step: .05, x0: .2, c: COP},
      b: {i: 1, at: [0, 1], n: '그물의 반지름 b', u: 'mm', d: 2, fmt: v => trim(v, 2), min: 1.5, max: 6, step: .1, x0: 1.5, c: NET},
      k: {i: 1, at: [1, 0], n: '절연체', opts: ['공기', '발포', 'PE'], c: INS},
      L: {at: [1, 1], n: '비의 로그 ln(b/a)', d: 2, c: LOG, f: LN, e: s => `ln(${tint(NET, trim(s.b, 2))} ÷ ${tint(COP, trim(s.a, 2))})`},
      C: {at: [2, .5], n: '1 m의 전기 용량', u: 'pF', c: CAP, f: CC, e: s => `55.6 × ${tint(INS, trim(er(s), 1))} ÷ ${tint(LOG, num(LN(s), 2))}`},
    },
    l: [['a', 'L'], ['b', 'L'], ['k', 'C', '유전 상수만큼'], ['L', 'C']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.aim) m.ui.wait = 1; },
    knobs(m) { const {ui, s, small} = m; if (!ui.k) return []; const {S, cx, cy} = geoC(m), K = []; if (ui.k > 1) K.push({id: 'a', q: -.75, x: cx + s.a * S * cos(-.75), y: cy + s.a * S * sin(-.75), r: small ? 24 : 32}); K.push({id: 'b', q: .75, x: cx + s.b * S * cos(.75), y: cy + s.b * S * sin(.75), r: small ? 26 : 34}); return K; },
    pull(m, id, x, y) { const {S, cx, cy} = geoC(m), r = hypot(x - cx, y - cy) / S; m.mem.own = 1; if (m.ui.aim) m.ui.wait = 1; if (id === 'a') m.set({a: clamp(round(r * 20) / 20, .2, 1.4)}, 'a'); else m.set({b: clamp(round(r * 10) / 10, 1.5, 6)}, 'b'); },
    steps: [
      {
        k: '예상', h: '심을 절반으로 가늘게 하면<br>전기 용량은 어떻게 될까요?', p: '그물은 그대로 두고 심의 반지름만 1 mm에서 0.5 mm로 줄여요. 전기 용량은 같은 전압에서 모이는 전하로 견줘요.',
        s: {a: .5, b: 4, k: 0}, show: [], fix: 1, ui: {half: 1}, ask: ['절반이 된다', '3분의 2가 된다', '2배가 된다'],
        a: {h: '3분의 2로<br>조금만 줄어요', show: ['C'], ui: {half: 2}, p: ['절반까지는 줄지 않아요. 같은 전압에 12개가 모이던 전하가 8개 모여요.', '맞아요. 같은 전압에 12개가 모이던 전하가 8개 모여요. 왜 절반이 아닐까요?', '심이 가늘면 선이 몰려 전압이 금방 커져요. 그래서 같은 전압에는 전하가 덜 모여요.']},
        go: '왜 3분의 2일까요?',
      },
      {
        k: '길이', h: '전기 용량은<br>케이블의 길이만큼 늘어나요', p: '1 m를 더 풀 때마다 같은 만큼 늘어요. 그래서 케이블은 1 m의 전기 용량으로 견줘요. 영상 신호에 쓰는 RG-59 케이블을 셈하면 약 68 pF이고, 제품의 자료에는 67 pF로 적혀 있어요.',
        s: {a: .28, b: 1.855, k: 2}, show: ['C'], lit: ['C'], fix: 1, ui: {reel: 1},
      },
      {
        k: '껍질', h: '심이 절반이면<br>껍질이 하나 더 늘어요', p: '반지름이 2배로 커지는 껍질은 안쪽이든 바깥쪽이든 모두 80 pF예요. 전압이 차례로 나뉘니 직렬로 이은 셈이에요. 둘이면 40 pF, 셋이면 27 pF예요.',
        s: {a: .5, b: 4, k: 0}, b: {a: 1, b: 4, k: 0}, show: ['L', 'C'], lit: ['a', 'L', 'C'], fix: 1, ui: {shell: 1},
      },
      {
        k: '절연체', h: '절연체를 채우면<br>전하가 유전 상수만큼 더 모여요', p: '분자마다 −쪽이 심 쪽으로 쏠려 심의 +전하를 가려요. 같은 전압을 지키려면 전하가 더 와야 해요. 폴리에틸렌(PE)은 2.3배, 거품을 넣어 부풀린 발포는 약 1.5배예요.',
        s: {a: 1.4, b: 2.8, k: 2}, b: {a: 1.4, b: 2.8, k: 0}, act: 'k', show: ['L', 'C'], lit: ['k', 'C'], fix: 1, ui: {fill: 1},
      },
      {
        k: '두 겹', h: '절연체가 두 겹이면<br>구간마다 나눠 더해요', p: '안쪽은 폴리에틸렌, 바깥쪽은 공기라서 경계를 넘으면 전기장이 2.3배로 뛰어요. 두 구간은 비가 같아도 전압은 0.9 kV와 2.1 kV로 나뉘어요. ln에 1/ε을 곱해 더하는 것과 같아요.',
        s: {a: 1, b: 4, k: 0}, show: [], lit: [], fix: 1, ui: {two: 1},
      },
      {
        k: '얇은 틈', h: '틈이 얇아지면<br>평행판 축전기와 같아져요', p: '휜 정도가 틈에 견주어 작아지면 두 면은 나란한 판과 다름없어요. 넓이 2πa, 간격 b − a인 평행판으로 셈한 값이 틈 0.1 mm에서는 원통의 식과 3%만 달라요.',
        s: {a: 1.4, b: 1.5, k: 0}, show: ['L', 'C'], lit: ['L', 'C'], fix: 1, ui: {flat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${MN[round(s.k)]} 케이블은<br>1 m에 ${num(CC(s))} pF예요`, p: '심과 그물의 가장자리를 끌고 절연체를 바꿔 보세요. a와 b가 얼마인지가 아니라 둘의 비가 전기 용량을 정해요. <b>C/L = 2πε / ln(b/a)</b>',
        s: {a: 1, b: 4, k: 1}, b: {a: 1, b: 4, k: 0}, ui: {free: 1, k: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 케이블 1 m의<br>전기 용량은 얼마일까요?', p: '심의 지름 0.56 mm, 절연체의 지름 3.71 mm예요. 2πε₀은 1 m에 55.6 pF이고 ln(3.71/0.56) = 1.89예요.',
            s: {a: .28, b: 1.855, k: 2}, b: {a: .28, b: 1.855, k: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {rg: 1}, after: {rg: 2}, then: m => { m.t = 0; }, ask: ['약 29 pF', '약 68 pF', '약 242 pF'], ok: 1,
            yes: '맞았어요. 약 68 pF예요', yp: '55.6 × 2.3 ÷ 1.89 = 67.7 pF예요. 지름의 비나 반지름의 비나 같으니 그대로 넣어도 돼요. 제품의 자료에 적힌 값은 66.9 pF/m예요.',
            why: ['심과 그물 사이를 공기로 채웠다고 본 값이에요. 절연체의 유전 상수를 곱해 보세요.', '', 'ln을 나누지 않고 곱한 값이에요. 비가 커질수록 전기 용량은 줄어야 해요.'],
          },
          {
            h: '1 m에 40 pF가 되도록<br>그물의 크기를 정하세요', p: '심의 반지름은 1 mm이고 속은 공기예요. 2πε₀ = 55.6 pF/m이고 e의 1.39제곱이 약 4예요.',
            s: {a: 1, b: 2.5, k: 0}, b: {a: 1, b: 2.5, k: 0}, act: 'b', show: [], lit: ['b'], keep: 1, fix: ['a', 'k'], ui: {aim: 1, k: 1, wait: 1}, btn: '재어 보기', throw: () => 1.5, after: {aim: 2, k: 0, wait: 0},
            ok: ({s}) => abs(s.b - 4) < .06, yes: '맞았어요. 4 mm예요', yp: 'ln(b/a) = 55.6 ÷ 40 = 1.39이니 b/a = 4예요. 로그라서 전기 용량을 절반인 20 pF로 줄이려면 b/a가 4² = 16이 되어야 해요.',
            no: ({s}) => (s.b < 4 ? `${num(CC(s), 1)} pF예요. 더 줄이려면 그물이 멀어져야 해요.` : `${num(CC(s), 1)} pF예요. 조금 가까이 당겨 보세요.`),
          },
          {
            h: '공기층에 걸리는 전압은<br>몇 kV일까요?', p: '1 mm에서 2 mm까지는 유전 상수가 2인 절연체, 2 mm에서 4 mm까지는 공기예요. 심과 그물 사이의 전압은 3 kV예요.',
            s: {a: 1, b: 4, k: 0}, b: {a: 1, b: 4, k: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {lay: 1}, after: {lay: 2}, then: m => { m.t = 0; }, ask: ['1 kV', '1.5 kV', '2 kV'], ok: 2,
            yes: '맞았어요. 2 kV예요', yp: '두 구간 모두 비가 2라서 ln 2가 같아요. 전압은 ln 2 ÷ ε에 비례하니 절연체 : 공기 = 1 : 2예요. 공기층이 더 큰 전압을 떠안아 먼저 불꽃이 튀기 쉬워요.',
            why: ['절연체 쪽에 걸리는 전압이에요. 유전 상수가 크면 전기장은 약해져요.', '두 구간의 비가 같은 것은 맞아요. 둘 다 공기라면 그 답이에요.', ''],
          },
          {
            h: '심도 그물도 2배로 키우면<br>1 m의 전기 용량은?', p: '절연체는 그대로 두고 케이블을 통째로 2배 굵게 만들어요.',
            s: {a: 1, b: 3, k: 1}, b: {a: 1, b: 3, k: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {big: 1}, after: {big: 2}, then: m => { m.t = 0; }, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '마주 보는 넓이가 2배가 되지만 간격도 2배로 벌어져요. b/a가 같으면 ln(b/a)도 같아요. 그래서 굵기가 달라도 비만 맞추면 같은 케이블처럼 이을 수 있어요.',
            why: ['간격이 2배로 벌어진 것만 센 값이에요. 마주 보는 넓이는 어떻게 되었나요?', '', '마주 보는 넓이가 2배가 된 것만 센 값이에요. 간격도 함께 벌어졌어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.half) return halve(g, w, h, m);
      if (ui.reel) return reel(g, w, h, m);
      if (ui.shell) return shells(g, w, h, m);
      if (ui.fill) return fill(g, w, h, m);
      if (ui.two) return strips(g, w, h, m, {two: 1});
      if (ui.flat) return flat(g, w, h, m);
      if (ui.rg) return gauge(g, w, h, m);
      if (ui.lay) return layer(g, w, h, m);
      if (ui.big) return whole(g, w, h, m);
      return freeC(g, w, h, m);
    },
  };

  Flow.add('X22-02', {parts: [tube, wireC]});
})();
