/* M22-01 상태 변화와 숨은열: ① 얼음을 끝까지 데우기(온도와 준 열의 그래프가 두 곳에서 평평하다) ② 마르는 땀과 뜨거운 김.
   받은 열은 모두 얼음 · 물 · 김이 받는다고 본다. 계산은 M22-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M22_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math;
  const HEAT = C.red, IN = C.orange, INT = C.orangeT, MASS = C.blue, EACH = C.plum, ST = C.green, BG = '253,251,248';
  const rnd = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7 + 9.3) * 43758.5453; return v - floor(v); };
  const ease = u => (1 - cos(clamp(u, 0, 1) * PI)) / 2;
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(70,50,40,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ring = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const room = (g, w, h, yb, small, a = '#eaf2fa', b = '#fbf8f4') => { pen.fade(g, 0, 0, w, yb, a, b); pen.fade(g, 0, yb, w, h - yb, '#dcc2a4', '#c9ab88'); pen.box(g, 0, yb, w, small ? 3 : 6, 0, '#ecd8bf'); };
  const wavy = (g, x, y, len, a, c, wd, t) => { const P = []; for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([x + a * sin(u * 7 - (still ? 0 : t * 2.4)) * min(1, u * 4), y - len * u]); } pen.line(g, P, c, wd); };
  const thermo = (g, x, yb, len, T, lo, hi, small, k = 1) => {
    const r = (small ? 5 : 9) * k, wd = (small ? 5 : 9) * k, y = yb - r - (len - r) * clamp((T - lo) / (hi - lo), 0, 1);
    pen.box(g, x - wd * .8, yb - len, wd * 1.6, len, wd * .8, '#fff'); pen.dot(g, x, yb, r * 1.35, '#fff');
    g.strokeStyle = '#aab4be'; g.lineWidth = small ? 1.2 : 1.8; g.beginPath(); g.roundRect(x - wd * .8, yb - len, wd * 1.6, len - r * .7, wd * .8); g.stroke();
    for (let i = 1; i < 5; i++) pen.line(g, [[x + wd * .2, yb - r - (len - r) * i / 5], [x + wd * .72, yb - r - (len - r) * i / 5]], '#aab4be', 1);
    pen.dot(g, x, yb, r, C.red); pen.line(g, [[x, yb], [x, y]], C.red, wd * .62);
  };
  const cube = (g, x, y, a, rot = 0) => { if (a < 1) return; g.save(); g.translate(x, y); g.rotate(rot); const s = g.createLinearGradient(-a / 2, -a / 2, a / 2, a / 2); s.addColorStop(0, '#f8fdff'); s.addColorStop(.55, '#cfe8f7'); s.addColorStop(1, '#a5cfea'); pen.box(g, -a / 2, -a / 2, a, a, a * .16, s); g.strokeStyle = 'rgba(110,165,205,.8)'; g.lineWidth = max(1, a * .045); g.beginPath(); g.roundRect(-a / 2, -a / 2, a, a, a * .16); g.stroke(); pen.line(g, [[-a * .3, -a * .12], [-a * .3, -a * .3], [-a * .08, -a * .3]], '#fff', max(1.2, a * .07)); g.restore(); };
  const drop = (g, x, y, r, c = '#4d9fe0') => { g.beginPath(); g.moveTo(x, y - r * 1.7); g.bezierCurveTo(x + r * .5, y - r * .8, x + r, y - r * .3, x + r, y + r * .15); g.arc(x, y + r * .15, r, 0, PI); g.bezierCurveTo(x - r, y - r * .3, x - r * .5, y - r * .8, x, y - r * 1.7); g.fillStyle = c; g.fill(); pen.dot(g, x - r * .3, y + r * .1, r * .24, 'rgba(255,255,255,.75)'); };

  /* ══ 1. 얼음 데우기 ══ */
  const at = s => M.heat(s.Q, s.m / 1000), KN = ['얼음', '녹는 중', '물', '끓는 중', '모두 김'];
  const sName = v => { const k = floor(v + 1e-9), f = (v - k) / .9; return k === 1 ? `${num(round(f * 100))}% 녹음` : k === 3 ? `${num(round(f * 100))}% 끓음` : KN[clamp(k, 0, 4)]; };
  const sVal = s => { const z = at(s); return z.k + (z.k === 1 ? z.melt * .9 : z.k === 3 ? z.boil * .9 : 0); };

  /* 전열판 위의 비커. (cx, yb) 는 전열판 바닥, H 는 비커 높이 */
  const pot = (g, cx, yb, H, z, mass, m, o = {}) => {
    const {small} = m, t = still ? 1 : m.t, ph = H * (small ? .2 : .17), bw = H * .82, y1 = yb - ph, y0 = y1 - H, x0 = cx - bw / 2, x1 = cx + bw / 2, lw = small ? 2 : 3.6;
    if (o.plate !== 0) {
      pen.box(g, cx - bw * .72, y1 + ph * .18, bw * 1.44, ph * .72, ph * .16, '#47535f'); pen.box(g, cx - bw * .66, y1, bw * 1.32, ph * .26, ph * .1, '#2c353e'); pen.box(g, cx - bw * .5, y1 + ph * .02, bw, ph * .14, ph * .06, o.off ? '#66727d' : '#ff6a35');
      if (!o.off) { const gl = g.createRadialGradient(cx, y1, 2, cx, y1, bw * .7); gl.addColorStop(0, 'rgba(255,120,60,.42)'); gl.addColorStop(1, 'rgba(255,120,60,0)'); pen.dot(g, cx, y1, bw * .7, gl); }
      pen.dot(g, cx + bw * .56, y1 + ph * .56, ph * .17, '#cfd7de'); pen.box(g, cx - bw * .62, y1 + ph * .42, bw * .1, ph * .26, 2, o.off ? '#66727d' : '#ffb02e');
    }
    const left = 1 - z.boil, full = H * .27 * mass / 100, hw = full * left * (z.k ? .12 + .88 * z.melt : 0), sy = y1 - lw - hw;
    g.save(); g.beginPath(); g.roundRect(x0, y0 - 4, bw, H + 4, [0, 0, H * .09, H * .09]); g.clip(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x0, y0, bw, H);
    if (hw > .5) { pen.fade(g, x0, sy, bw, hw + 6, '#a9d6f2', '#74b7e4'); pen.line(g, [[x0, sy], [x1, sy]], 'rgba(255,255,255,.85)', small ? 1.4 : 2.4); }
    /* 거품 */
    const b = z.k === 3 ? 1 : z.k === 2 ? clamp((z.T - 60) / 40, 0, 1) * .4 : 0; if (b > .02 && hw > 4) for (let i = 0; i < 26 * b; i++) { const u = (t * (.5 + rnd(i, 1) * .6) + rnd(i)) % 1, r = (small ? 1.6 : 3.4) * (.5 + u) * (.6 + b * .8); pen.dot(g, mix(x0 + bw * .1, x1 - bw * .1, rnd(i, 2)) + sin(t * 5 + i) * 2, y1 - lw - hw * u, r, 'rgba(255,255,255,.72)'); }
    /* 얼음 조각 */
    if (z.melt < 1) { const n = round(mass / 25), per = 4, a = min(bw * .23, full * .56) * Math.cbrt(max(0, 1 - z.melt)) * 1.02, f = ease(z.melt * 4); for (let i = n - 1; i >= 0; i--) { const row = floor(i / per), col = i % per, px = x0 + bw * (.145 + .237 * col) + (row % 2 ? bw * .012 : -bw * .012), py = y1 - lw - a * (.52 + row * .98), fy = min(py, sy + a * (.1 + .62 * (row % 2)) + (still ? 0 : sin(t * 1.6 + i * 1.3) * (small ? .7 : 1.6)) + row * a * .2); cube(g, px, z.melt ? mix(py, fy, f) : py, a, (rnd(i, 4) - .5) * .3 * f); } }
    g.restore();
    /* 유리 */
    g.beginPath(); g.moveTo(x0 - lw * 1.4, y0); g.lineTo(x0, y0 + lw); g.lineTo(x0, y1 - H * .09); g.quadraticCurveTo(x0, y1, x0 + H * .09, y1); g.lineTo(x1 - H * .09, y1); g.quadraticCurveTo(x1, y1, x1, y1 - H * .09); g.lineTo(x1, y0); g.strokeStyle = 'rgba(112,140,165,.85)'; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
    for (let i = 1; i < 5; i++) pen.line(g, [[x1 - bw * .05, y1 - H * .18 * i], [x1 - bw * (i % 2 ? .13 : .18), y1 - H * .18 * i]], 'rgba(112,140,165,.7)', small ? 1 : 1.8); pen.line(g, [[x0 + bw * .07, y0 + H * .1], [x0 + bw * .07, y0 + H * .45]], 'rgba(255,255,255,.85)', small ? 2 : 4);
    /* 김 */
    if (z.k === 3 || (z.k === 2 && z.T > 70)) for (let i = 0; i < 7; i++) { const u = (t * .33 + i / 7) % 1; pen.dot(g, cx + (rnd(i, 8) - .5) * bw * .7 + sin(t + i) * 4, y0 + H * .08 - u * H * .4, H * (.05 + .09 * u), `rgba(214,224,233,${(z.k === 3 ? .75 : .3) * (1 - u)})`); }
    if (o.th !== 0) { const x = cx + bw * .2, l = H * .98; thermo(g, x, y1 - H * .12, l, z.T, -25, 115, small, small ? .8 : 1); }
    return {x0, x1, y0, y1, bw, sy};
  };

  /* 알갱이를 크게 본 모습: 얼음은 줄 맞춰 끈으로 묶이고, 물은 끈이 풀려 돌아다니고, 김은 따로 날아간다 */
  const zoom = (g, cx, cy, R, z, m) => {
    const t = still ? 1.3 : m.t, d = R * .43, r = R * .115, nx = 6, ny = 5, W = .85 + clamp((z.T + 20) / 120, 0, 1) * 1.3, P = [];
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); pen.fade(g, cx - R, cy - R, R * 2, R * 2, z.k > 2 ? '#fff8f2' : '#f1f8fe', '#ffffff');
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const id = j * nx + i, u = id / (nx * ny), lx = (i - (nx - 1) / 2 + (j % 2 ? .25 : -.25)) * d, ly = (j - (ny - 1) / 2) * d * .88, sh = R * .04 * W, a = rnd(id) * 6.3, v = 1.1 * W;
      const rankM = (i + rnd(id, 3) * 1.6) / (nx + .8), rankB = (j + rnd(id, 4) * 1.4) / (ny + .6), li = z.k > 1 ? 1 : clamp((z.melt - rankM) * 6, 0, 1), ga = z.k > 3 ? 1 : clamp((z.boil - rankB) * 6, 0, 1);
      let x = lx + sh * sin(t * 13 + a), y = ly + sh * cos(t * 11.4 + a * 2);
      if (li) { const X = lx * .94 + d * .42 * sin(t * v + a) + d * .24 * sin(t * v * 1.9 + a * 3), Y = ly * .9 + R * .06 + d * .4 * cos(t * v * .9 + a * 1.7) + d * .2 * sin(t * v * 2.1 + a); x = mix(x, X, li); y = mix(y, Y, li); }
      if (ga) { const q = 2.6 * R, sp = R * (.75 + rnd(id, 5) * .6), X = ((rnd(id, 6) * q + cos(a) * sp * t) % q + q) % q - q / 2, Y = ((rnd(id, 7) * q + sin(a) * sp * t) % q + q) % q - q / 2; if (ga >= 1) { if (id % 3) { x = X; y = Y; } else { x = y = 9e3; } } else y -= ga * d; }
      P.push({x: cx + x, y: cy + y, li, ga, i, j});
    }
    for (const a of P) for (const b of P) if ((a.j === b.j && b.i === a.i + 1) || (b.j === a.j + 1 && (b.i === a.i || b.i === a.i + (a.j % 2 ? 1 : -1)))) { const f = max(a.li, b.li), h = max(a.ga, b.ga), fl = f < 1 ? 1 - f : 0; if (h > .5) continue; const D = Math.hypot(a.x - b.x, a.y - b.y); if (fl > .05) pen.line(g, [[a.x, a.y], [b.x, b.y]], `rgba(70,110,160,${.85 * fl})`, max(1.4, R * .035)); else if (D < d * .95) pen.line(g, [[a.x, a.y], [b.x, b.y]], 'rgba(90,130,175,.38)', max(1, R * .018)); }
    for (const p of P) if (abs(p.x - cx) < R * 1.2) pen.ball(g, p.x, p.y, r, p.ga > .5 ? '#e8743a' : p.li > .5 ? '#3f95d8' : '#6fa3cf');
    g.restore(); ring(g, cx, cy, R, '#fff', m.small ? 4 : 7); ring(g, cx, cy, R + (m.small ? 2 : 3.5), '#a9bccd', m.small ? 1.3 : 2.2);
  };

  /* 온도와 준 열의 그래프. X 는 가로축의 끝(kJ) */
  const NICE = [1, 2, 5, 10, 20, 50, 100];
  const tq = (g, x, y, w, h, m, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 31 : 56, bt = small ? 34 : 54, tp = small ? 24 : 42, k = o.mass / 1000, gx = x + l, gw = w - l - (small ? 9 : 24), gy = y + tp, gh = h - tp - bt, xs = v => gx + gw * v / o.X, ys = T => gy + gh * (1 - (T + 25) / 140), z = M.heat(o.Q, k);
    card(g, x, y, w, h, small ? 8 : 12); pen.text(g, '온도 (°C)', x + (small ? 6 : 16), y + (small ? 12 : 22), px, {al: 'left', w: 600, c: HEAT, halo: 0}); pen.text(g, '준 열 (kJ)', x + w - (small ? 7 : 20), y + h - (small ? 8 : 14), px, {al: 'right', w: 600, c: INT, halo: 0});
    for (const T of [-20, 0, 100]) { pen.line(g, [[gx, ys(T)], [gx + gw, ys(T)]], T === -20 ? '#e8edf2' : '#cfd9e2', small ? 1.2 : 1.8, [6, 5]); pen.text(g, `${T < 0 ? '−' : ''}${abs(T)}`, gx - (small ? 4 : 9), ys(T) + (small && T === -20 ? 3 : 0), px, {al: 'right', c: C.soft, halo: 0}); }
    pen.line(g, [[gx, gy - 4], [gx, gy + gh], [gx + gw, gy + gh]], '#8b97a2', small ? 1.4 : 2.2);
    const st = NICE.find(v => o.X / v <= (small ? 4.2 : 7.5)) || 100; for (let v = st; v <= o.X * .985; v += st) { pen.line(g, [[xs(v), gy + gh], [xs(v), gy + gh + (small ? 3 : 6)]], '#8b97a2', 1.4); if (xs(v) < x + w - (small ? 74 : 110) || !small) pen.text(g, `${v}`, xs(v), gy + gh + (small ? 11 : 17), px, {c: C.soft, halo: 0}); }
    const J = [0, ...M.AT.map(q => q * k)], TT = [-20, 0, 0, 100, 100];
    g.save(); g.beginPath(); g.rect(gx - 2, y, gw + (small ? 7 : 16), h); g.clip();
    const cut = o.Q; for (let i = 0; i < 4; i++) { const a = J[i], b = J[i + 1], flat = i % 2, c = flat ? IN : HEAT, T = q => mix(TT[i], TT[i + 1], (q - a) / (b - a)); if (!o.hide && b > cut) pen.line(g, [[xs(max(a, cut)), ys(T(max(a, cut)))], [xs(b), ys(TT[i + 1])]], '#c6d0d9', small ? 2.6 : 5, [small ? 5 : 9, small ? 5 : 8]); if (a < cut) { const e = min(b, cut); if (flat) { g.fillStyle = 'rgba(235,130,50,.12)'; g.fillRect(xs(a), ys(TT[i]), xs(e) - xs(a), gy + gh - ys(TT[i])); } pen.line(g, [[xs(a), ys(TT[i])], [xs(e), ys(T(e))]], c, small ? 3.6 : 7); } }
    g.restore();
    /* 구간 이름 */
    if (!o.hide) for (const [i, n] of [[1, small ? '녹는 중' : '녹는 중: 0 °C 그대로'], [3, small ? '끓는 중' : '끓는 중: 100 °C 그대로']]) { const a = xs(J[i]), b = xs(min(J[i + 1], o.X)), mid = (a + b) / 2, need = small ? 52 : 180; if (b - a > need && J[i] < cut) pen.chip(g, n, mid, ys(TT[i]) - (small ? 17 : 28), px, {c: INT, W: x + w}); }
    if (o.q) pen.text(g, '?', gx + gw * .55, gy + gh * .42, small ? 40 : 78, {w: 600, c: HEAT});
    const X = xs(min(o.Q, o.X)), Y = ys(z.T); pen.line(g, [[X, Y], [X, gy + gh]], 'rgba(120,135,150,.6)', 1.4, [4, 4]); pen.dot(g, X, Y, small ? 6.5 : 12, '#fff'); pen.dot(g, X, Y, small ? 4.6 : 8.5, HEAT);
    if (o.tip !== 0) { const T = round(z.T), lab = `${T < 0 ? '−' : ''}${abs(T)} °C`; pen.chip(g, lab, X + (X > x + w * .72 ? -1 : 1) * (small ? 9 : 18), Y + (z.T > 60 || z.k === 1 ? 1 : -1) * (small ? 16 : 29), small ? 14 : 19, {al: X > x + w * .72 ? 'right' : 'left', c: HEAT, W: x + w}); }
  };

  /* 비커 + 알갱이 + 그래프 */
  const cook = (g, w, h, m, o) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 4 : 6), x1 = w - (small ? 5 : 20), W = x1 - x0, top = A.y0 + (small ? 1 : 2), yb = h - (small ? 10 : 26), k = o.from != null && !still ? ease(m.t / (o.dur || 2.6)) : 1, Q = o.from != null ? mix(o.from, s.Q, k) : s.Q, X = o.X0 ? mix(o.X0, o.X, still ? 1 : ease(m.t / 1.6)) : o.X, z = M.heat(Q, s.m / 1000), zw = W * (small ? .38 : .34), H = yb - top, cx = x0 + zw * .5;
    room(g, w, h, yb - (small ? 5 : 14), small);
    const bH = H * (small ? .42 : .43), P = pot(g, cx, yb, bH, z, s.m, m, {off: o.off}), R = min(H * (small ? .2 : .19), zw * .42), zy = top + R + (small ? 4 : 8);
    if (o.zoom !== 0) { const zx = x0 + (small ? R + 3 : R + 12); const ty = z.k === 3 ? P.sy : P.y1 - bH * .1; pen.line(g, [[zx + R * .6, zy + R * .8], [cx - P.bw * .12, ty]], 'rgba(110,130,150,.7)', small ? 1.4 : 2, [5, 5]); zoom(g, zx, zy, R, z, m); pen.chip(g, `${num(Q < 10 ? round(Q * 10) / 10 : round(Q))} kJ`, x0 + zw - (small ? 1 : 12), zy + (small ? R * .1 : R * .2), small ? 13 : 18, {al: 'right', c: INT}); }
    tq(g, x0 + zw + (small ? 3 : 6), top, W - zw - (small ? 3 : 6), yb - top - (small ? 8 : 22), m, {X, mass: s.m, Q, hide: o.hide, q: o.q, tip: o.tip});
  };

  /* 네 구간에 든 열을 쌓은 막대 */
  const stack = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 8 : 18), x1 = w - (small ? 8 : 24), W = x1 - x0, top = A.y0 + (small ? 2 : 8), yb = h - (small ? 10 : 28), H = yb - top, V = [4.2, 33.4, 42, 226], CO = ['#8fb6dc', IN, HEAT, '#e58a2c'], N = small ? ['얼음', '녹기', '물', '끓기'] : ['얼음 데우기', '녹이기', '물 데우기', '모두 끓이기'], px = small ? 13 : 16, by = top + (small ? 26 : 46), bh = H * .2, k = still ? 1 : clamp(m.t / 2.6, 0, 1);
    room(g, w, h, yb - (small ? 5 : 14), small);
    pen.span(g, x0, by - (small ? 7 : 14), x1, by - (small ? 7 : 14), C.soft, small ? 1.6 : 2.4, small ? 3 : 5); pen.chip(g, '모두 306 kJ', x0 + W / 2, by - (small ? 10 : 18), small ? 14 : 18, {c: INT});
    card(g, x0, by, W, bh, small ? 5 : 9); let x = x0; const cw = (W - (small ? 12 : 36)) / 4, cy0 = by + bh + H * (small ? .14 : .13), fill = k * 305.6; let acc = 0;
    g.save(); g.beginPath(); g.roundRect(x0, by, W, bh, small ? 5 : 9); g.clip();
    V.forEach((v, i) => { const bw = W * v / 305.6, on = clamp((fill - acc) / v, 0, 1); pen.box(g, x, by, bw * on, bh, 0, CO[i]); if (i) pen.line(g, [[x, by], [x, by + bh]], '#fff', small ? 1.6 : 3); if (on === 1 && i === 3) pen.text(g, `${num(v)} kJ`, x + bw / 2, by + bh / 2, small ? 16 : 24, {w: 700, c: '#fff', halo: 0}); acc += v; x += bw; }); g.restore();
    x = x0; V.forEach((v, i) => {
      const bw = W * v / 305.6, cx = x0 + i * (cw + (small ? 4 : 12)), ch = yb - (small ? 4 : 12) - cy0; pen.line(g, [[x + bw / 2, by + bh], [x + bw / 2, by + bh + H * .04], [cx + cw / 2, cy0 - H * .03], [cx + cw / 2, cy0]], CO[i], small ? 1.8 : 3); card(g, cx, cy0, cw, ch, small ? 7 : 11);
      const z = [{T: -10, melt: 0, boil: 0, k: 0}, {T: 0, melt: .5, boil: 0, k: 1}, {T: 50, melt: 1, boil: 0, k: 2}, {T: 100, melt: 1, boil: .3, k: 3}][i], bH = min(ch * .5, cw * .74);
      pot(g, cx + cw / 2, cy0 + ch - (small ? 23 : 46), bH, z, 200, m, {th: 0, plate: small ? 0 : 1}); pen.text(g, N[i], cx + cw / 2, cy0 + (small ? 12 : 22), px, {w: 600, halo: 4}); pen.text(g, `${trim(v, 1)} kJ`, cx + cw / 2, cy0 + ch - (small ? 11 : 22), small ? 14 : 19, {w: 700, c: i === 0 ? '#3f6f9f' : i % 2 ? INT : HEAT, halo: 0}); x += bw;
    });
  };

  /* 얼음 넣은 잔과 찬물 넣은 잔 */
  const glass = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, gh = H * (small ? .62 : .6), gw = gh * .66, k = on ? (still ? 1 : ease(m.t / 2.6)) : 0, px = small ? 13 : 17; room(g, w, h, yb, small, '#eaf4fb', '#fdfaf4');
    [[.27, '0 °C 얼음 100 g', 1, 0], [.74, '0 °C 물 100 g', 0, 19]].forEach(([u, n, ice, T1]) => {
      const cx = x0 + W * u - (small ? 8 : 24), y0 = yb - gh, lv = y0 + gh * .2, T = mix(25, T1, k); g.save(); g.beginPath(); g.moveTo(cx - gw / 2, y0); g.lineTo(cx - gw * .4, yb - 2); g.lineTo(cx + gw * .4, yb - 2); g.lineTo(cx + gw / 2, y0); g.closePath(); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - gw, y0, gw * 2, gh); pen.fade(g, cx - gw, lv, gw * 2, gh, '#ffd27a', '#f7a94a');
      if (ice) for (let i = 0; i < 4; i++) cube(g, cx + (i - 1.5) * gw * .19, lv + gh * (i % 2 ? .2 : .06) + (still ? 0 : sin(m.t * 1.5 + i) * 1.5), gw * .24 * (1 - k * .75), (rnd(i) - .5) * .6); g.restore();
      g.beginPath(); g.moveTo(cx - gw / 2, y0); g.lineTo(cx - gw * .4, yb - 2); g.lineTo(cx + gw * .4, yb - 2); g.lineTo(cx + gw / 2, y0); g.strokeStyle = 'rgba(112,140,165,.9)'; g.lineWidth = small ? 2 : 3.6; g.stroke();
      if (!ice && !on) { pen.line(g, [[cx + gw * .1, top + 4], [cx + gw * .1, lv]], 'rgba(120,185,230,.85)', small ? 6 : 13); }
      thermo(g, cx + gw * .5 + (small ? 16 : 38), yb - (small ? 9 : 18), gh * .9, T, -5, 32, small); pen.chip(g, n, cx + (small ? 6 : 10), top + (small ? 13 : 24), px, {c: ice ? '#3f6f9f' : MASS, W: w}); pen.chip(g, on ? `${num(round(T))} °C` : '25 °C', cx, yb - gh * .28, small ? 15 : 22, {c: HEAT});
    });
  };
  /* 얼음 1 kg → 20 °C 물 */
  const bottle = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 8 : 26), W = x1 - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, a = H * (small ? .32 : .34), px = small ? 13 : 17, by = top + (small ? 26 : 48), bh = H * .17; room(g, w, h, yb, small, '#eaf4fb', '#fdfaf4');
    const u = W / 418, k = still ? 1 : clamp(m.t / 2, 0, 1), y1 = yb - a; for (const [c, n, T, i] of [[x0 + W * .16, '얼음', '0 °C', 0], [x0 + W * .5, '물', '0 °C', 1], [x0 + W * .84, '물', '20 °C', 2]]) {
      if (!i) cube(g, c, yb - a / 2, a); else { pen.box(g, c - a * .5, yb - a * .82, a, a * .82, a * .08, 'rgba(255,255,255,.7)'); pen.fade(g, c - a * .46, yb - a * .6, a * .92, a * .57, '#a9d6f2', '#74b7e4'); g.strokeStyle = 'rgba(112,140,165,.9)'; g.lineWidth = small ? 2 : 3.4; g.beginPath(); g.moveTo(c - a * .5, yb - a * .82); g.lineTo(c - a * .5, yb - 2); g.lineTo(c + a * .5, yb - 2); g.lineTo(c + a * .5, yb - a * .82); g.stroke(); }
      pen.chip(g, `${T} ${n}`, c, y1 - (small ? 11 : 22), px, {c: i > 1 ? HEAT : '#3f6f9f', W: w});
    }
    for (const [p, q, c] of [[.25, .41, IN], [.59, .75, HEAT]]) pen.arrow(g, x0 + W * p, yb - a * .45, x0 + W * q, yb - a * .45, c, small ? 5 : 10);
    if (on) { pen.box(g, x0, by, W, bh, small ? 5 : 9, 'rgba(255,255,255,.7)'); pen.box(g, x0, by, 334 * u * min(1, k * 1.25), bh, small ? 5 : 9, IN); if (k > .8) pen.box(g, x0 + 334 * u, by, 84 * u * (k - .8) * 5, bh, small ? 5 : 9, HEAT); pen.text(g, small ? '녹이기 334 kJ' : '모두 녹이기 334 kJ', x0 + 167 * u, by + bh / 2, small ? 14 : 20, {w: 700, c: '#fff', halo: 0}); if (k > .98) pen.text(g, '84 kJ', x0 + 376 * u, by + bh / 2, small ? 14 : 20, {w: 700, c: '#fff', halo: 0}); }
    else pen.text(g, '?', x0 + W * .5, by + bh * .6, small ? 30 : 60, {w: 600, c: INT});
  };

  const ice = {
    k: '얼음', nick: '김이 될 때까지 데우기',
    s: {Q: 60, m: 100}, b: {Q: 60, m: 100}, act: 'Q', cols: '1.15fr 1.1fr 1.2fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '준 열', u: 'kJ', d: 1, fmt: x => trim(x, 1), min: 0, max: 310, step: 1, x0: 0, c: IN, t: INT},
      m: {i: 1, at: [0, 1], n: '얼음의 양', u: 'g', min: 100, max: 300, step: 50, x0: 100, c: MASS},
      q: {at: [1, .5], n: '1 kg마다 받은 열', u: 'kJ', fmt: x => round(x).toLocaleString('en-US'), c: EACH, f: s => s.Q / s.m * 1000, lo: () => 0, e: s => `${tint(INT, trim(s.Q, 1) + ' kJ')} ÷ ${tint(MASS, trim(s.m / 1000, 2) + ' kg')}`},
      T: {at: [2, 0], n: '온도', u: '°C', fmt: x => (round(x) < 0 ? '−' : '') + abs(round(x)), c: HEAT, f: s => at(s).T, lo: () => -25, hi: () => 110, tag: () => '', e: s => ['1 °C에 2.1 kJ씩 (1 kg)', '녹는 동안 그대로예요', '1 °C에 4.2 kJ씩 (1 kg)', '끓는 동안 그대로예요', '비커의 물이 모두 날아갔어요'][at(s).k]},
      S: {at: [2, 1], n: '상태', c: ST, f: sVal, fmt: sName, tag: () => '', plain: 1, e: s => { const z = at(s), g0 = s.m; return z.k === 1 ? `얼음 ${num(round(g0 * (1 - z.melt)))} g, 물 ${num(round(g0 * z.melt))} g` : z.k === 3 ? `남은 물 ${num(round(g0 * (1 - z.boil)))} g` : z.k === 4 ? `김 ${num(g0)} g` : `${KN[z.k]} ${num(g0)} g`; }},
    },
    l: [['Q', 'q', '줄수록 쌓여요'], ['m', 'q', '많으면 나눠 받아요'], ['q', 'T', '오르다 멈춰요'], ['q', 'S']],
    steps: [
      {
        k: '예상', h: '−20 °C 얼음을 계속 데우면<br>온도는 어떻게 될까요?', p: '전열판의 세기는 그대로예요. 물이 끓을 때까지 똑같이 데워요.',
        s: {Q: 90, m: 100}, b: {Q: 90, m: 100}, show: [], fix: 1, ui: {start: 1}, ask: ['쉬지 않고 오른다', '멈췄다가 다시 오른다', '녹을 때 조금 내려간다'],
        a: {h: '녹는 동안 멈췄다가<br>다시 올라요', show: [], ui: {first: 1}, enter: m => { m.t = 0; }, p: ['똑같이 데우니 계속 오를 것 같지요. 그런데 0 °C에서 얼음이 다 녹을 때까지 멈춰요. 100 °C에서도 다시 멈춰요.', '맞아요. 0 °C에서 얼음이 다 녹을 때까지 멈춰요. 그리고 100 °C에서 끓기 시작하면 다시 멈춰요.', '내려가지는 않아요. 0 °C에서 얼음이 다 녹을 때까지 멈춰요. 100 °C에서도 다시 멈춰요.']},
        go: '왜 멈출까요?',
      },
      {
        k: '얼음', h: '−20 °C 얼음 100 g은<br>4.2 kJ이면 0 °C가 돼요', p: '알갱이는 끈으로 묶인 듯 줄을 맞추고 있어요. 받은 열만큼 더 크게 떨어요. 얼음 1 kg은 2.1 kJ마다 1 °C씩 올라요.',
        s: {Q: 4.2, m: 100}, b: {Q: 4.2, m: 100}, show: ['q', 'T'], lit: ['Q', 'q', 'T'], fix: 1, ui: {from: 0, X: 10},
      },
      {
        k: '녹기', h: '녹는 동안에는<br>0 °C에 머물러요', p: '받은 열이 알갱이를 더 빠르게 하지 않고 서로 묶은 끈을 푸는 데 쓰여요. 온도계에 나타나지 않아 <b>숨은열</b>이라고 해요. 얼음 1 kg을 모두 녹이는 데 334 kJ이 들어요.',
        s: {Q: 25, m: 100}, b: {Q: 25, m: 100}, show: ['q', 'T', 'S'], lit: ['q', 'T', 'S'], fix: 1, ui: {from: 4.2, X0: 10, X: 45, dur: 4},
      },
      {
        k: '물', h: '다 녹으면 온도가<br>다시 올라요', p: '이제 받은 열이 알갱이를 더 빠르게 해요. 물 1 kg은 4.2 kJ마다 1 °C씩 올라요. 물 100 g이 0 °C에서 100 °C가 되는 데 42 kJ이 들어요.',
        s: {Q: 79.6, m: 100}, b: {Q: 79.6, m: 100}, show: ['q', 'T', 'S'], lit: ['q', 'T'], fix: 1, ui: {from: 25, X0: 45, X: 95, dur: 4},
      },
      {
        k: '끓기', h: '끓는 동안에도<br>100 °C에 머물러요', p: '알갱이를 완전히 떼어 날려 보내는 데 열이 쓰여요. 물 1 kg을 모두 김으로 바꾸는 데 2,260 kJ이 들어요. 녹일 때의 약 7배예요. 그래서 끓는 국은 불을 줄여도 온도가 같아요.',
        s: {Q: 193, m: 100}, b: {Q: 193, m: 100}, show: ['q', 'T', 'S'], lit: ['q', 'T', 'S'], fix: 1, ui: {from: 79.6, X0: 95, X: 310, dur: 5},
      },
      {
        k: '합치기', h: '306 kJ 가운데 226 kJ이<br>끓이는 데 들어요', p: '−20 °C 얼음 100 g을 모두 김으로 바꿀 때예요. 온도를 올리는 데 든 열은 다 합쳐도 46 kJ뿐이에요. 상태를 바꾸는 데 훨씬 많은 열이 들어요.',
        s: {Q: 306, m: 100}, b: {Q: 306, m: 100}, fix: 1, ui: {stack: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const z = at(s), T = round(z.T); return z.k === 1 ? `${round(z.melt * 100)}%가 녹았고<br>온도는 0 °C 그대로예요` : z.k === 3 ? `${round(z.boil * 100)}%가 날아갔고<br>온도는 100 °C 그대로예요` : z.k === 4 ? '모두 김이 되어<br>비커가 비었어요' : `${num(s.m)} g이 모두 ${KN[z.k]}이고<br>${T < 0 ? '−' : ''}${abs(T)} °C예요`; }, p: '준 열과 얼음의 양을 바꿔 보세요. 양이 2배면 그래프의 구간이 모두 2배로 길어져요. <b>Q = cmΔT, Q = mL</b>',
        s: {Q: 120, m: 100}, b: {Q: 60, m: 100}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '같은 100 g이면 무엇이<br>주스를 더 차게 할까요?', p: '25 °C 주스 300 g에 넣고 저어요.',
            s: {Q: 60, m: 100}, b: {Q: 60, m: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {glass: 1}, after: {glass: 2}, ask: ['0 °C 얼음', '0 °C 물', '둘이 똑같다'], ok: 0,
            yes: '맞았어요. 얼음이에요', yp: '얼음은 녹으면서 1 g마다 334 J을 더 가져가요. 얼음을 넣은 주스는 0 °C 가까이까지, 찬물을 넣은 주스는 19 °C쯤까지 내려가요.',
            why: ['', '둘 다 0 °C인데, 하나는 할 일이 더 남아 있어요. 녹으려면 무엇이 필요할까요?', '온도는 같지만 상태가 달라요. 얼음이 녹으려면 열을 받아야 해요.'],
          },
          {
            h: '물이 절반만 남을 때까지<br>끓여 보세요', p: '−20 °C 얼음 100 g에서 시작해요. 100 °C 물이 될 때까지 80 kJ, 그 물을 모두 김으로 바꾸는 데 226 kJ이 들어요.',
            s: {Q: 80, m: 100}, b: {Q: 80, m: 100}, act: 'Q', show: [], fix: ['m'], ui: {wait: 1}, btn: '데워 보기', throw: m => { m.ui.wait = 0; m.ui.run = 1; m.t = 0; return 2.8; }, after: {wait: 0, run: 0},
            ok: m => abs(at(m.s).boil - .5) < .051, yes: '맞았어요. 절반쯤 남았어요', yp: '80 kJ에 226 kJ의 절반인 113 kJ을 더하면 193 kJ이에요.',
            no: ({s}) => { const z = at(s); return z.k < 3 ? '아직 끓지 않아요. 100 °C까지 데우는 열보다 더 필요해요.' : z.boil < .5 ? `물이 ${round(100 - z.boil * 100)} g 남았어요. 더 데워야 해요.` : `물이 ${round(100 - z.boil * 100)} g만 남았어요. 너무 많이 데웠어요.`; },
          },
          {
            h: '0 °C 얼음 1 kg을 20 °C 물로<br>만드는 데 드는 열은?', p: '녹이는 데 1 kg마다 334 kJ, 물을 데우는 데 1 kg마다 1 °C에 4.2 kJ이 들어요.',
            s: {Q: 60, m: 100}, b: {Q: 60, m: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {ton: 1}, after: {ton: 2}, ask: ['84 kJ', '334 kJ', '418 kJ'], ok: 2,
            yes: '맞았어요. 418 kJ이에요', yp: '녹이는 데 334 kJ, 20 °C까지 데우는 데 4.2 × 20 = 84 kJ이에요. 녹이는 열이 4배쯤 돼요.',
            why: ['0 °C 물을 데우는 열만 세었어요. 얼음은 먼저 녹아야 해요.', '녹이는 열만 세었어요. 녹은 물은 아직 0 °C예요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.start) cook(g, w, h, {...m, s: {...m.s, Q: 0}}, {X: 95, hide: 1, q: 1});
      else if (ui.first) cook(g, w, h, m, {from: 0, X: 95, dur: 5});
      else if (ui.stack) stack(g, w, h, m);
      else if (ui.glass) glass(g, w, h, m, ui.glass === 2);
      else if (ui.ton) bottle(g, w, h, m, ui.ton === 2);
      else if (ui.wait) cook(g, w, h, {...m, s: {...m.s, Q: 0}}, {X: 310, hide: 1, off: 1});
      else if (ui.run) cook(g, w, h, m, {from: 0, X: 310, dur: 2.6});
      else cook(g, w, h, m, {from: ui.from, X0: ui.X0, X: ui.X || 310, dur: ui.dur});
      veil(g, A.x0, h, BG);
    },
  };

  /* ══ 2. 땀과 김 ══ */
  const SW = C.blue, BD = '#5b6875', TK = C.plum, ONE = C.orange, ONET = C.orangeT, DN = C.green, SKINC = '#f1c7a1';
  const take = s => M.dry(s.w), one = s => M.BODY * s.M, down = s => M.cool(s.w, s.M);
  /* 사람. (x, y) 는 발, s 는 키. wet 0~1 은 땀 */
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.c || '#5a8fc8', b = o.big || 1, up = o.run ? .02 * sin((still ? 0 : o.t) * 9) : 0; y -= up * s;
    const sw = o.run ? .07 : .04; const v = o.run ? sin((still ? 1 : o.t) * 7) : 0, l1 = .1 * max(0, v), l2 = .1 * max(0, -v); L([-.05 * b, .4], [-.08, .03 + l1], SKINC, .1 * b); L([.05 * b, .4], [.08, .03 + l2], SKINC, .1 * b); L([-.12, .02 + l1], [-.06, .02 + l1], '#3b4a5c', .05); L([.06, .02 + l2], [.12, .02 + l2], '#3b4a5c', .05);
    pen.box(g, x - .13 * b * s, y - .47 * s, .26 * b * s, .14 * s, .04 * s, '#3b4a5c'); L([-.12 * b, .66], [-.2 * b - sw * .4, .45], SKINC, .075 * b); L([.12 * b, .66], [.2 * b + sw * .4, .45], SKINC, .075 * b);
    pen.box(g, x - .15 * b * s, y - .73 * s, .3 * b * s, .34 * s, .08 * s, c); pen.dot(g, x, y - .84 * s, .115 * s, SKINC); g.beginPath(); g.arc(x, y - .855 * s, .12 * s, PI, 0); g.fillStyle = '#3f3a3a'; g.fill();
    pen.dot(g, x - .04 * s, y - .83 * s, .012 * s, '#3f3a3a'); pen.dot(g, x + .04 * s, y - .83 * s, .012 * s, '#3f3a3a'); g.beginPath(); g.arc(x, y - (o.sad ? .765 : .8) * s, .03 * s, o.sad ? PI + .4 : .4, o.sad ? -.4 : PI - .4); g.strokeStyle = '#a0563f'; g.lineWidth = max(1.2, .012 * s); g.stroke();
    for (let i = 0; i < round((o.wet || 0) * 11); i++) { const q = [[-.09, .8], [.1, .84], [-.17, .58], [.18, .55], [-.06, .62], [.07, .5], [.12, .68], [-.12, .7], [-.06, .25], [.07, .22], [0, .74]][i]; drop(g, x + q[0] * s * b, y - q[1] * s, max(2, .02 * s)); }
  };
  /* 마르며 떠나는 김 */
  const vapor = (g, x, y, W, H, n, t, small, c = '120,175,220') => { for (let i = 0; i < n; i++) { const u = ((still ? .4 : t) * (.22 + rnd(i, 1) * .14) + rnd(i)) % 1; pen.dot(g, x + (rnd(i, 2) - .5) * W * (1 + u * .5) + sin(u * 7 + i) * 4, y - u * H, (small ? 1.7 : 3.2) * (1 - u * .4), `rgba(${c},${.85 * (1 - u)})`); } };

  /* 마른 온도계와 젖은 온도계 */
  const wetdry = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, k = on ? (still ? 1 : ease(m.t / 3.4)) : 0, px = small ? 13 : 17, L = H * .7, by = yb - H * .19; room(g, w, h, yb, small);
    /* 선풍기 */
    const fx = x0 + W * (small ? .15 : .14), fy = top + H * .42, R = min(H * .24, W * .12); pen.line(g, [[fx, fy], [fx, yb - 4]], '#8d99a5', small ? 4 : 9); pen.box(g, fx - R * .7, yb - (small ? 6 : 12), R * 1.4, small ? 6 : 12, 4, '#66727d'); pen.dot(g, fx, fy, R, 'rgba(255,255,255,.85)'); for (let i = 0; i < 3; i++) { g.save(); g.translate(fx, fy); g.rotate((still ? 0 : m.t * 7) + i * 2 * PI / 3); g.beginPath(); g.ellipse(R * .46, 0, R * .42, R * .2, .3, 0, 7); g.fillStyle = 'rgba(94,150,205,.75)'; g.fill(); g.restore(); } ring(g, fx, fy, R, '#8d99a5', small ? 2.4 : 4.5); ring(g, fx, fy, R * .55, 'rgba(141,153,165,.5)', 1.4); pen.dot(g, fx, fy, R * .15, '#56626e');
    for (let i = 0; i < 3; i++) { const u = ((still ? .4 : m.t) * .5 + i / 3) % 1, x = fx + R * 1.3 + u * W * .2; wavyH(g, x, fy + (i - 1) * R * .7, small ? 22 : 54, small ? 2 : 4, `rgba(110,150,190,${.7 * sin(u * PI)})`, small ? 1.6 : 3); }
    [[.46, '마른 온도계', 0], [.79, '젖은 온도계', 1]].forEach(([u, n, wt]) => {
      const x = x0 + W * u, T = wt ? mix(25, 18, k) : 25; pen.box(g, x - (small ? 17 : 38), top + H * .13, small ? 34 : 76, L + H * .02, small ? 6 : 12, 'rgba(255,255,255,.8)'); thermo(g, x, by, L, T, 5, 32, small, 1.15);
      if (wt) { const cw = small ? 9 : 19, cy = by - H * .08; g.beginPath(); g.moveTo(x - cw, cy); g.quadraticCurveTo(x, cy - 5, x + cw, cy); g.lineTo(x + cw * .75, yb - H * .07); g.lineTo(x - cw * .75, yb - H * .07); g.closePath(); g.fillStyle = '#dcebf6'; g.fill(); g.strokeStyle = '#9dbdd6'; g.lineWidth = 1.4; g.stroke(); for (let i = 1; i < 4; i++) pen.line(g, [[x - cw * .8, cy + H * .04 * i], [x + cw * .8, cy + H * .04 * i]], 'rgba(130,170,200,.6)', 1.2); pen.box(g, x - cw * 1.7, yb - H * .085, cw * 3.4, H * .085, 3, '#8fc6ea'); vapor(g, x, cy, cw * 3.4, H * .3, small ? 9 : 16, m.t, small); }
      pen.chip(g, n, x, top + (small ? 11 : 22), px, {c: wt ? SW : C.soft, W: w}); pen.chip(g, wt && !on ? '?' : `${num(round(T))} °C`, x + (small ? 13 : 30), by - L * .6, small ? 15 : 22, {al: 'left', c: HEAT, W: w});
    });
  };
  const wavyH = (g, x, y, len, a, c, wd) => { const P = []; for (let i = 0; i <= 16; i++) P.push([x + len * i / 16, y + a * sin(i / 16 * 7)]); pen.line(g, P, c, wd); };

  /* 물낯에서 빠른 알갱이가 떠난다 */
  const evap = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), W = x1 - x0, top = A.y0 + (small ? 2 : 6), yb = h - (small ? 8 : 26), H = yb - top, sy = top + H * .5, r = small ? 6.5 : 13, nx = small ? 11 : 15, d = W / nx, ny = small ? 4 : 4, t = still ? 1.6 : m.t, px = small ? 13 : 17;
    pen.fade(g, 0, 0, w, h, '#eef6fd', '#fbf9f5'); card(g, x0, top, W, H, small ? 9 : 14, '#f6fbff'); g.save(); g.beginPath(); g.roundRect(x0, top, W, H, small ? 9 : 14); g.clip(); pen.fade(g, x0, sy - r, W, H, '#cbe6f8', '#a4d0ee');
    const dy = (yb - sy) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const id = j * nx + i, a = rnd(id) * 6.3, cold = clamp(t / 6, 0, 1), v = 1.8 - cold * .7, x = x0 + d * (i + .5 + (j % 2 ? .25 : -.25)) + d * .24 * sin(t * v * 1.3 + a) + d * .1 * sin(t * 3 * v + a), y = sy + dy * (j + .45) + dy * .2 * cos(t * v * 1.6 + a); pen.ball(g, x, y, r, rnd(id, 9) > .72 + cold * .24 ? '#ea7140' : '#4596d8'); }
    const n = small ? 5 : 7; for (let i = 0; i < n; i++) { const u = (t * .24 + i / n) % 1, X = x0 + W * (.1 + .8 * rnd(i, 3)) + u * W * .1 * (i % 2 ? 1 : -1), Y = sy - r - u * H * .62; if (u > .05) pen.line(g, [[X - W * .018 * (i % 2 ? 1 : -1), Y + H * .13], [X, Y + r * 1.1]], 'rgba(234,113,64,.4)', small ? 2.4 : 5); pen.ball(g, X, Y, r, '#ea7140'); }
    g.restore(); pen.chip(g, small ? '빠른 알갱이가 떠나요' : '빠른 알갱이는 끈을 끊고 떠나요', x0 + W * .5, top + (small ? 14 : 28), px, {c: ONET}); pen.chip(g, small ? '느린 알갱이가 남아요' : '느린 알갱이가 남아 물이 차가워져요', x0 + W * .5, yb - (small ? 13 : 26), px, {c: SW});
  };

  /* 땀 100 g 이 가져간 열 = 얼음 730 g */
  const sweat = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 12 : 32), H = yb - top, px = small ? 13 : 17; pen.fade(g, 0, 0, w, yb, '#d9ecfa', '#fbf7ee'); pen.fade(g, 0, yb, w, h - yb, '#d9795a', '#c9694b'); for (let i = 0; i < 3; i++) pen.line(g, [[0, yb + (h - yb) * (.3 + i * .3)], [w, yb + (h - yb) * (.3 + i * .3)]], 'rgba(255,255,255,.55)', 1.4);
    pen.dot(g, w - (small ? 24 : 60), top + (small ? 16 : 36), small ? 11 : 23, '#ffcf52'); const x = x0 + W * (small ? .2 : .2); person(g, x, yb, H * .9, {run: 1, t: m.t, wet: 1, c: '#ef7d4f'}); vapor(g, x, yb - H * .55, H * .46, H * .42, small ? 16 : 30, m.t, small);
    const cx = x0 + W * (small ? .42 : .42), cw = w - cx - (small ? 7 : 26), cy = top + H * (small ? .17 : .19), ch = H * (small ? .75 : .7); card(g, cx, cy, cw, ch, small ? 8 : 13); const a = min(cw * .112, ch * .24);
    drop(g, cx + cw * .17, cy + ch * .4, ch * .13); pen.text(g, '땀 100 g', cx + cw * .17, cy + ch * .68, px, {w: 600, c: SW, halo: 0}); pen.text(g, '=', cx + cw * .37, cy + ch * .38, small ? 22 : 42, {w: 600, c: C.soft, halo: 0});
    for (let i = 0; i < 7; i++) cube(g, cx + cw * .5 + (i % 4) * a * 1.08 + (i > 3 ? a * .54 : 0), cy + ch * (i > 3 ? .22 : .46), a * .98, 0); pen.text(g, '얼음 730 g 녹이기', cx + cw * .66, cy + ch * .68, px, {w: 600, c: '#3f6f9f', halo: 0}); pen.text(g, small ? '가져가는 열이 243 kJ' : '둘 다 243 kJ이 들어요', cx + cw * .5, cy + ch * .88, small ? 14 : 19, {w: 700, c: TK, halo: 0});
  };

  /* 가져간 열을 1 °C 만큼씩 나누기 */
  const body = (g, w, h, m, o = {}) => {
    const {A, small, s} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 12 : 32), H = yb - top, px = small ? 13 : 16, k = o.wait ? 0 : o.run ? (still ? 1 : ease(m.t / 2)) : 1, Q = take(s) * k, c1 = one(s), dT = Q / c1; room(g, w, h, yb, small);
    const x = x0 + W * (small ? .15 : .16); person(g, x, yb, H * .86, {wet: s.w ? clamp(s.w / 200, .1, 1) : 0, big: .8 + (s.M - 40) / 40 * .5, c: '#5a8fc8'}); if (!o.wait && s.w) vapor(g, x, yb - H * .5, H * .44, H * .42, round((small ? 5 : 8) + s.w / (small ? 20 : 11)), m.t, small); pen.chip(g, `${num(s.M)} kg`, x, yb - H * .1, px, {c: BD, W: w});
    const cx = x0 + W * (small ? .32 : .33), cw = w - cx - (small ? 7 : 26), cy = top + H * (small ? .03 : .04), ch = H * (small ? .93 : .88), X0 = cx + (small ? 10 : 28), bw = cw - (small ? 20 : 56), u = bw / 760, by = cy + ch * .44, bh = ch * .24; card(g, cx, cy, cw, ch, small ? 8 : 13);
    pen.text(g, small ? '땀이 가져간 열' : '땀이 마르며 가져간 열', X0, cy + (small ? 14 : 28), px, {al: 'left', w: 600, c: TK, halo: 0}); pen.text(g, o.wait ? '? kJ' : `${num(round(Q))} kJ`, X0, cy + (small ? 36 : 66), small ? 20 : 34, {al: 'left', w: 700, c: TK, halo: 0});
    pen.box(g, X0, by, bw, bh, small ? 4 : 8, '#eef1f5'); if (Q > 0) { g.save(); g.beginPath(); g.roundRect(X0, by, bw, bh, small ? 4 : 8); g.clip(); pen.fade(g, X0, by, Q * u, bh, '#b95fb4', '#96398f'); g.restore(); }
    for (let i = 1; i * c1 <= 760; i++) { const xx = X0 + i * c1 * u; pen.line(g, [[xx, by - (small ? 4 : 8)], [xx, by + bh + (small ? 5 : 10)]], ONET, small ? 1.8 : 3); pen.text(g, `${i} °C`, xx, by + bh + (small ? 14 : 28), px, {c: ONET, w: 600, halo: 0}); }
    pen.span(g, X0, by - (small ? 8 : 22), X0 + c1 * u, by - (small ? 8 : 22), ONE, small ? 1.6 : 2.6, small ? 3 : 5); if (!small) pen.text(g, `1 °C에 ${num(c1)} kJ`, X0 + c1 * u + 12, by - 24, px, {al: 'left', c: ONET, halo: 0});
    pen.text(g, o.wait ? '식은 체온은?' : small ? `체온 ${trim(dT, 1)} °C만큼` : `체온으로 치면 ${trim(dT, 1)} °C만큼이에요`, cx + cw / 2, cy + ch - (small ? 13 : 28), small ? 15 : 22, {w: 700, c: DN, halo: 0});
  };

  /* 김 1 g 과 물 1 g */
  const hand = (g, x, y, s) => { pen.box(g, x - s * .5, y, s * 1.05, s * .24, s * .11, SKINC); pen.box(g, x - s * .98, y + s * .03, s * .6, s * .19, s * .06, '#5a8fc8'); for (let i = 0; i < 3; i++) pen.line(g, [[x + s * (.2 + i * .02), y + s * (.07 + i * .055)], [x + s * .5, y + s * (.07 + i * .055)]], 'rgba(190,130,95,.55)', max(1, s * .012)); pen.line(g, [[x - s * .05, y + s * .02], [x + s * .1, y - s * .06]], SKINC, s * .1); };
  const scald = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), W = x1 - x0, top = A.y0 + (small ? 2 : 6), yb = h - (small ? 8 : 26), H = yb - top, gap = small ? 6 : 16, cw = (W - gap) / 2, px = small ? 13 : 17, k = still ? 1 : clamp(m.t / 2.2, 0, 1), mx = 2.7; pen.fade(g, 0, 0, w, h, '#fdf2ea', '#fbf8f4');
    [['100 °C 물 1 g', .28, 0, HEAT], ['100 °C 김 1 g', 2.54, 1, ONET]].forEach(([n, v, st, c], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, s = min(cw * .5, H * .44), hy = top + H * .5; card(g, x, top, cw, H, small ? 8 : 13); pen.chip(g, n, cx, top + (small ? 14 : 28), px, {c});
      hand(g, cx + s * .15, hy, s); if (!st) { const u = still ? 1 : min(1, m.t * 1.4 % 3); drop(g, cx + s * .1, mix(top + H * .22, hy - s * .05, ease(u)), s * .085, '#ef8a55'); } else { for (let j = 0; j < 10; j++) { const u = ((still ? .5 : m.t) * .5 + j / 10) % 1; pen.dot(g, cx + s * .1 + (rnd(j) - .5) * s * .6, mix(top + H * .22, hy - s * .04, u), s * (.13 - u * .05), `rgba(200,212,222,${.7 * sin(u * PI)})`); } for (let j = 0; j < 6; j++) drop(g, cx - s * .2 + j * s * .12, hy - s * .02 + (j % 2) * s * .03, s * .028, '#ef8a55'); }
      const bx = x + (small ? 10 : 28), bw = cw - (small ? 20 : 56), by = yb - H * (small ? .25 : .26), bh = H * .13, kk = min(k * 2.54, v); pen.box(g, bx, by, bw, bh, 4, '#eef1f5'); if (st) { pen.box(g, bx, by, bw * min(kk, 2.26) / mx, bh, 4, IN); if (kk > 2.26) pen.box(g, bx + bw * 2.26 / mx, by, bw * (kk - 2.26) / mx, bh, 2, HEAT); } else pen.box(g, bx, by, bw * kk / mx, bh, 4, HEAT);
      pen.text(g, `${trim(kk, 2)} kJ`, cx, yb - (small ? 11 : 24), small ? 15 : 21, {w: 700, c, halo: 0}); if (st && k > .95) pen.text(g, small ? '숨은열 2.26' : '물로 바뀌며 내놓는 숨은열', bx + bw * 1.13 / mx, by + bh / 2, small ? 13 : 16, {w: 600, c: '#fff', halo: 0});
    });
  };

  /* 에어컨: 안에서 마르고 밖에서 맺힌다 */
  const aircon = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 12 : 32), H = yb - top, q = small ? .5 : 1, px = small ? 13 : 16, wx = x0 + W * .52, ww = 26 * q, t = still ? .6 : m.t; const cy = top - (small ? 4 : 14); pen.fade(g, 0, 0, w, yb, '#fff3e2', '#fff8ee'); pen.fade(g, 0, cy, wx, yb - cy, '#e3f0fb', '#f7fbff'); pen.fade(g, 0, yb, wx, h - yb, '#dcc2a4', '#c9ab88'); pen.fade(g, wx, yb, w - wx, h - yb, '#bcd3a2', '#a5c088'); pen.box(g, wx - ww / 2, cy, ww, h - cy, 0, '#b9a694'); pen.box(g, 0, cy, wx + ww, 9 * q, 0, '#a3917f');
    pen.dot(g, w - 40 * q, top + 34 * q, 21 * q, '#ffcf52');
    const ax = x0 + W * .1, aw = W * .32, ay = top + H * .13, ah = H * .26, ox = x0 + W * .64, ow = W * .27, oy = top + H * .38, oh = H * .5; g.save(); g.shadowColor = 'rgba(60,70,90,.25)'; g.shadowBlur = 10; pen.box(g, ax, ay, aw, ah, 9 * q, '#fdfeff'); pen.box(g, ox, oy, ow, oh, 6 * q, '#e6ebf0'); g.restore(); pen.box(g, ax + aw * .07, ay + ah * .84, aw * .86, ah * .1, 2, '#9fb3c6');
    const fx = ox + ow * .3, fy = oy + oh * .52, R = min(ow * .24, oh * .36); pen.dot(g, fx, fy, R, '#cfd7df'); for (let i = 0; i < 4; i++) { g.save(); g.translate(fx, fy); g.rotate(t * 5 + i * PI / 2); g.beginPath(); g.ellipse(R * .48, 0, R * .4, R * .17, .3, 0, 7); g.fillStyle = '#7f8c98'; g.fill(); g.restore(); } ring(g, fx, fy, R, '#97a4b0', 3 * q);
    /* 관: 안쪽 코일과 바깥 코일 */
    const ci = [], co = [], n = 5; for (let i = 0; i <= n; i++) { const x = ax + aw * (.12 + .74 * i / n); ci.push([x, ay + ah * (i % 2 ? .68 : .22)]); } for (let i = 0; i <= n; i++) co.push([ox + ow * (i % 2 ? .9 : .64), oy + oh * (.14 + .72 * i / n)]);
    const y1 = ay + ah * (n % 2 ? .68 : .22), hot = [ci[n], [wx, ci[n][1]], [wx + ww, ci[n][1]], [ox + ow * .64, ci[n][1]], co[0]], cold = [co[n], [co[n][0], yb - 6 * q], [ax + aw * .02, yb - 6 * q], [ax + aw * .02, ci[0][1]], ci[0]], loop = [...ci, ...hot.slice(1, -1), ...co, ...cold.slice(1, -1), ci[0]];
    const seg = (P, c) => pen.line(g, P, c, 7 * q + 1.5); seg(cold, '#3f8fd6'); seg(hot, '#e2703f'); const cg = g.createLinearGradient(ci[0][0], 0, ci[n][0], 0); cg.addColorStop(0, '#3f8fd6'); cg.addColorStop(1, '#e2703f'); seg(ci, cg); const og = g.createLinearGradient(0, co[0][1], 0, co[n][1]); og.addColorStop(0, '#e2703f'); og.addColorStop(1, '#3f8fd6'); seg(co, og);
    let len = 0; const D = loop.map((p, i) => (i ? len += Math.hypot(p[0] - loop[i - 1][0], p[1] - loop[i - 1][1]) : 0)); for (let v = (t * 46 * q) % (26 * q); v < len; v += 26 * q) { const i = max(1, D.findIndex(d => d >= v)), a = (v - D[i - 1]) / (D[i] - D[i - 1] || 1); pen.dot(g, mix(loop[i - 1][0], loop[i][0], a), mix(loop[i - 1][1], loop[i][1], a), 2.2 * q + .5, '#fff'); }
    /* 열의 흐름 */
    for (const u of [.25, .5, .75]) { pen.arrow(g, ax + aw * u, ay + ah + H * .24, ax + aw * u, ay + ah + H * .05, HEAT, 8 * q); } for (const u of [.3, .55]) { pen.arrow(g, ox + ow * u, oy - H * .02, ox + ow * u, oy - H * .19, HEAT, 8 * q); }
    pen.chip(g, small ? '액체가 기체로' : '액체가 기체로: 방의 열을 가져가요', ax + aw * .08, ay + ah + H * .33, px, {al: 'left', c: SW, W: wx}); pen.chip(g, small ? '기체가 액체로' : '기체가 액체로: 열을 내놓아요', ox + ow / 2, top + H * .1, px, {c: ONET, W: w});
    pen.chip(g, '방 안', wx - ww / 2 - (small ? 5 : 14), yb - H * .11, px, {al: 'right', c: C.soft}); pen.chip(g, '바깥', wx + ww + (small ? 5 : 14), yb - H * .11, px, {al: 'left', c: C.soft});
  };

  /* 마른 날과 습한 날 */
  const humid = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 5 : 14), x1 = w - (small ? 5 : 20), gap = small ? 6 : 14, cw = (x1 - x0 - gap) / 2, top = A.y0 + 2, yb = h - (small ? 8 : 26), H = yb - top, px = small ? 13 : 17; pen.fade(g, 0, 0, w, h, '#f3f7fb', '#fbf8f4');
    [['마른 날: 습도 40%', 0, '25 °C'], ['습한 날: 습도 90%', 1, '34 °C']].forEach(([n, hu, T], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw * (small ? .34 : .36), s = H * .74; g.save(); g.beginPath(); g.roundRect(x, top, cw, H, small ? 9 : 14); g.clip(); pen.fade(g, x, top, cw, H, hu ? '#cfdde6' : '#dff0fd', hu ? '#e6ecee' : '#fff7e6'); pen.fade(g, x, yb - H * .08, cw, H * .08, '#b9cf9d', '#a6c08a');
      for (let j = 0; j < (hu ? (small ? 60 : 110) : (small ? 14 : 24)); j++) pen.dot(g, x + ((rnd(j) * cw + (still ? 0 : m.t * (4 + rnd(j, 2) * 7))) % cw), top + rnd(j, 3) * H * .9, small ? 1.6 : 3, 'rgba(84,150,205,.55)');
      person(g, cx, yb - H * .03, s, {wet: hu ? 1 : .45, sad: hu, c: hu ? '#7c8ea0' : '#ef9a4f'}); vapor(g, cx, yb - s * .5, s * .5, s * .5, hu ? 2 : small ? 14 : 26, m.t, small); g.restore();
      pen.chip(g, small ? n.slice(0, 4) + ' ' + n.slice(-3) : n, x + cw / 2, top + (small ? 14 : 28), px, {c: hu ? BD : ONET}); if (on) { const tx = x + cw * (small ? .74 : .72); thermo(g, tx, yb - H * .2, H * .5, hu ? 34 : 25, 5, 42, small); pen.chip(g, T, tx, yb - H * .1, small ? 15 : 20, {c: HEAT}); } else if (hu) pen.text(g, '?', x + cw * .76, top + H * .5, small ? 34 : 62, {w: 600, c: SW});
    });
  };
  /* 주전자 다섯 */
  const kettle = (g, x, y, s, c, t, boil) => { pen.line(g, [[x + s * .34, y - s * .3], [x + s * .62, y - s * .56]], c, s * .12); g.beginPath(); g.moveTo(x - s * .42, y); g.quadraticCurveTo(x - s * .5, y - s * .62, x, y - s * .64); g.quadraticCurveTo(x + s * .5, y - s * .62, x + s * .42, y); g.closePath(); g.fillStyle = c; g.fill(); pen.box(g, x - s * .1, y - s * .74, s * .2, s * .12, s * .05, '#39444f'); g.beginPath(); g.arc(x, y - s * .56, s * .4, PI * 1.12, PI * 1.88); g.strokeStyle = '#39444f'; g.lineWidth = s * .07; g.stroke(); pen.line(g, [[x - s * .28, y - s * .14], [x - s * .24, y - s * .42]], 'rgba(255,255,255,.55)', s * .06); if (boil) for (let i = 0; i < 4; i++) { const u = ((still ? .4 : t) * .4 + i / 4) % 1; pen.dot(g, x + s * (.66 + u * .14), y - s * (.6 + u * .5), s * (.05 + .08 * u), `rgba(205,216,226,${.85 * (1 - u)})`); } };
  const kettles = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 8 : 24), W = x1 - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, px = small ? 13 : 17; room(g, w, h, yb, small, '#fdf1e6', '#fffaf5');
    const s = min(H * .5, W * .25), ax = x0 + W * .16; kettle(g, ax, yb - 2, s, '#c9583a', m.t, 1); pen.chip(g, small ? '다 끓여 없애기' : '물 1 kg을 다 끓여 없애기', ax + (small ? 12 : 20), yb - s * 1.22, px, {c: ONET, W: w}); pen.text(g, '=', x0 + W * .39, yb - s * .36, small ? 24 : 46, {w: 600, c: C.soft});
    const bx = x0 + W * .46, bw = x1 - bx, z = min(bw / 3.5, H * .34); if (on) { for (let i = 0; i < 5; i++) { const a = still ? 1 : clamp(m.t * 1.6 - i * .5, 0, 1); if (a <= 0) continue; g.globalAlpha = a; kettle(g, bx + bw * (i < 3 ? .14 + i * .34 : .31 + (i - 3) * .34) - z * .06, i < 3 ? yb - 2 : yb - z * 1.05, z, '#4a86c4', m.t, 1); g.globalAlpha = 1; } pen.chip(g, small ? '0 °C 물 끓이기 5번' : '0 °C 물 1 kg을 끓이기 5번', bx + bw / 2, yb - z * 2.12 - (small ? 4 : 10), px, {c: SW, W: w}); } else { kettle(g, bx + bw * .3, yb - 2, z * 1.3, '#4a86c4', m.t, 0); pen.text(g, '× ?', bx + bw * .72, yb - z * .55, small ? 26 : 52, {w: 600, c: SW}); pen.chip(g, small ? '0 °C 물 끓이기' : '0 °C 물 1 kg을 100 °C로', bx + bw * .45, yb - s * 1.22, px, {c: SW, W: w}); }
  };

  const wet = {
    k: '땀과 김', nick: '식히는 땀과 뜨거운 김',
    s: {w: 100, M: 60}, b: {w: 100, M: 60}, act: 'w', cols: '1.1fr 1.15fr 1.1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '마른 땀', u: 'g', min: 0, max: 300, step: 10, x0: 0, c: SW},
      M: {i: 1, at: [0, 1], n: '몸무게', u: 'kg', min: 40, max: 80, step: 5, x0: 40, c: BD},
      Q: {at: [1, 0], n: '가져간 열', u: 'kJ', fmt: x => num(round(x)), c: TK, f: take, lo: () => 0, e: s => `1 g에 2.43 kJ × ${tint(SW, num(s.w) + ' g')}`},
      C: {at: [1, 1], n: '체온 1 °C만큼의 열', u: 'kJ', fmt: x => num(round(x)), c: ONE, t: ONET, f: one, lo: () => 0, e: s => `1 kg에 3.5 kJ × ${tint(BD, num(s.M) + ' kg')}`},
      D: {at: [2, .5], n: '체온으로 치면', u: '°C만큼', fmt: x => trim(x, 1), c: DN, f: down, lo: () => 0, e: s => `${tint(TK, num(round(take(s))) + ' kJ')} ÷ ${tint(ONET, num(round(one(s))) + ' kJ')}`},
    },
    l: [['w', 'Q', '마르며 가져가요'], ['M', 'C', '무거울수록 많이'], ['Q', 'D', '많을수록 식어요'], ['C', 'D']],
    steps: [
      {
        k: '예상', h: '젖은 천을 감은 온도계는<br>몇 도를 가리킬까요?', p: '방은 25 °C이고 습도는 50%예요. 천을 적신 물도 25 °C예요. 선풍기로 바람을 보내요.',
        s: {w: 100, M: 60}, show: [], fix: 1, ui: {wet: 1}, ask: ['25 °C 그대로다', '25 °C보다 높다', '25 °C보다 낮다'],
        a: {h: '18 °C쯤까지<br>내려가요', show: [], ui: {wet: 2}, enter: m => { m.t = 0; }, p: ['방도 물도 25 °C이니 그대로일 것 같지요. 그런데 물이 마르면서 열을 가져가서 젖은 쪽만 차가워져요.', '바람은 데우지 않아요. 물이 마르면서 열을 가져가서 젖은 쪽만 차가워져요.', '맞아요. 물이 마르면서 열을 가져가서 젖은 쪽만 차가워져요. 물놀이 뒤에 추운 것도 같은 까닭이에요.']},
      },
      {
        k: '마르기', h: '빠른 알갱이가 떠나면<br>남은 물은 차가워져요', p: '끓지 않아도 물낯에서는 가장 빠른 알갱이가 끈을 끊고 떠나요. 느린 알갱이만 남으니 온도가 내려가요. 물 1 g이 마를 때 2.4 kJ쯤을 가져가요.',
        s: {w: 100, M: 60}, show: [], lit: ['w'], fix: 1, ui: {evap: 1},
      },
      {
        k: '땀', h: '땀 100 g이 마르면<br>243 kJ을 가져가요', p: '얼음 730 g을 녹이는 열과 같아요. 여름에 한 시간 달리면 땀이 1 kg 가까이 나기도 해요. 흘러 떨어진 땀은 열을 거의 가져가지 못해요.',
        s: {w: 100, M: 60}, show: ['Q'], lit: ['w', 'Q'], fix: 1, ui: {sweat: 1},
      },
      {
        k: '체온', h: '60 kg인 사람의 체온<br>1.2 °C만큼이에요', p: '몸무게 1 kg을 1 °C 낮추려면 3.5 kJ쯤을 빼내야 해요. 60 kg이면 210 kJ이에요. 몸은 쉬지 않고 열을 내서, 땀이 없다면 체온이 계속 올라요.',
        s: {w: 100, M: 60}, fix: 1, ui: {},
      },
      {
        k: '김', h: '김 1 g은 끓는 물 1 g보다<br>9배 많은 열을 줘요', p: '100 °C 김이 살갗에 닿으면 물로 바뀌면서 숨은열을 내놓아요. 그 뒤에 100 °C 물처럼 한 번 더 식어요. 그래서 냄비 뚜껑을 열 때 김을 조심해야 해요.',
        s: {w: 100, M: 60}, show: ['Q', 'C', 'D'], lit: [], fix: 1, ui: {scald: 1},
      },
      {
        k: '에어컨', h: '에어컨은 방의 열을<br>밖으로 실어 날라요', p: '관 속의 액체가 방 안에서 기체가 되며 열을 가져가고, 밖에서 다시 액체가 되며 열을 내놓아요. 냉장고도 같은 방법을 써요.',
        s: {w: 100, M: 60}, show: ['Q', 'C', 'D'], lit: [], fix: 1, ui: {air: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.w ? `땀 ${num(s.w)} g은 체온<br>${trim(down(s), 1)} °C만큼을 식혀요` : '마른 땀이 없으면<br>가져간 열도 없어요'), p: '마른 땀과 몸무게를 바꿔 보세요. 몸이 새로 내는 열은 빼고, 땀이 가져간 열만 셌어요. <b>Q = mL</b>',
        s: {w: 200, M: 60}, b: {w: 100, M: 60}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '체온 2 °C만큼을<br>땀으로 식혀 보세요', p: '60 kg인 사람이에요. 1 °C마다 210 kJ을 빼내야 하고, 땀 1 g은 마르며 2.43 kJ을 가져가요.',
            s: {w: 80, M: 60}, b: {w: 80, M: 60}, act: 'w', show: ['C'], fix: ['M'], ui: {wait: 1}, btn: '땀 말리기', throw: m => { m.ui.wait = 0; m.ui.run = 1; m.t = 0; return 2.3; }, after: {wait: 0, run: 0},
            ok: m => abs(down(m.s) - 2) < .1, yes: '맞았어요. 170 g쯤이에요', yp: '2 °C면 420 kJ이에요. 420 ÷ 2.43은 약 173 g이에요. 종이컵 하나쯤 되는 양이에요.',
            no: ({s}) => `${num(round(take(s)))} kJ을 가져가서 ${trim(down(s), 1)} °C만큼이에요. ${down(s) < 2 ? '더 말라야 해요.' : '조금 줄여 보세요.'}`,
          },
          {
            h: '습한 날에는 왜 땀이 나도<br>시원하지 않을까요?', p: '두 날 모두 35 °C이고 땀은 똑같이 나요.',
            s: {w: 100, M: 60}, b: {w: 100, M: 60}, show: [], lit: [], keep: 1, fix: 1, ui: {hum: 1}, after: {hum: 2}, ask: ['땀이 잘 마르지 않아서', '땀이 더 뜨거워서', '공기가 더 뜨거워서'], ok: 0,
            yes: '맞았어요. 땀이 마르지 못해요', yp: '공기에 물 알갱이가 가득하면 떠난 만큼 다시 돌아와요. 젖은 온도계가 마른 날에는 25 °C까지, 습한 날에는 34 °C까지만 내려가요.',
            why: ['', '땀은 두 날 모두 살갗과 온도가 비슷해요.', '두 날 모두 35 °C예요. 다른 것은 습도예요.'],
          },
          {
            h: '물 1 kg을 끓여 없애는 열이면<br>0 °C 물 1 kg을 몇 번 끓일까요?', p: '끓여 없애는 데 2,260 kJ, 0 °C에서 100 °C까지 데우는 데 420 kJ이 들어요.',
            s: {w: 100, M: 60}, b: {w: 100, M: 60}, show: [], lit: [], keep: 1, fix: 1, ui: {ket: 1}, after: {ket: 2}, ask: ['약 1번', '약 2번', '약 5번'], ok: 2,
            yes: '맞았어요. 약 5번이에요', yp: '2,260 ÷ 420은 약 5.4예요. 국을 끓일 때 뚜껑을 덮으면 김으로 날아가는 열을 크게 아낄 수 있어요.',
            why: ['두 열이 비슷하지 않아요. 2,260을 420으로 나눠 보세요.', '2번이면 840 kJ이에요. 아직 많이 남아요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.wet) wetdry(g, w, h, m, ui.wet === 2);
      else if (ui.evap) evap(g, w, h, m);
      else if (ui.sweat) sweat(g, w, h, m);
      else if (ui.scald) scald(g, w, h, m);
      else if (ui.air) aircon(g, w, h, m);
      else if (ui.hum) humid(g, w, h, m, ui.hum === 2);
      else if (ui.ket) kettles(g, w, h, m, ui.ket === 2);
      else body(g, w, h, m, {wait: ui.wait, run: ui.run});
      veil(g, A.x0, h, BG);
    },
  };
  Flow.add('M22-01', {parts: [ice, wet]});
})();
