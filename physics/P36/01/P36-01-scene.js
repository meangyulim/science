/* P36-01 시간 팽창: ① 땅과 우주선의 빛 시계 ② 뮤온과 GPS.
   땅의 1초를 화면에서는 0.5초쯤으로 줄여 보여 주고, 빛은 어디서나 화면에서 같은 빠르기로 움직인다. 계산은 P36-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P36_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp} = Math;
  const VEL = C.blue, WAY = '#b57605', LIGHT = '#f0a818', TICK = C.plum, EARTH = C.orange, EARTHT = C.orangeT, OWN = C.green, TK = .5;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const SKY = '248,248,254';
  const stars = (g, w, h, a = 1) => { for (let i = 0; i < 46; i++) pen.dot(g, (i * 137.5 + 40) % w, (i * 71.3 + 13) % h, i % 5 ? 1.1 : 1.9, `rgba(255,255,255,${.9 * a})`); };

  /* 사람. suit 1 이면 우주복 */
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.suit ? '#ee935a' : o.c || '#5a8fc8', q = o.face || 1;
    L([-.09, .03], [-.05, .38], o.suit ? '#d97b42' : '#3b4a5c', .12); L([.09, .03], [.05, .38], o.suit ? '#d97b42' : '#3b4a5c', .12);
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c);
    L([-.11 * q, .64], [-.2 * q, .42], c, .09); L([.1 * q, .64], o.up ? [.27 * q, .82] : [.24 * q, .5], c, .09);
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1');
    if (o.suit) { g.beginPath(); g.arc(x, y - .82 * s, .16 * s, 0, 7); g.fillStyle = 'rgba(196,222,246,.45)'; g.fill(); g.strokeStyle = '#8fa3bd'; g.lineWidth = .04 * s; g.stroke(); }
    else { g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill(); }
  };
  /* 거울 두 장. (x, y) 는 가운데, H 는 거울 사이 */
  const mirrors = (g, x, y, H, wd, lit) => {
    for (const q of [-1, 1]) { const Y = y + q * H / 2; pen.box(g, x - wd / 2, q < 0 ? Y - wd * .14 : Y, wd, wd * .14, wd * .04, '#7d8b99'); pen.box(g, x - wd / 2 + 1, q < 0 ? Y - wd * .045 : Y, wd - 2, wd * .045, 1, '#dff0ff'); if (lit && lit[q < 0 ? 0 : 1] > 0) { g.save(); g.globalAlpha = lit[q < 0 ? 0 : 1]; pen.box(g, x - wd / 2 - 2, Y - (q < 0 ? wd * .16 : 0) - 1, wd + 4, wd * .16 + 2, 3, '#ffd76a'); g.restore(); } }
  };
  const glow = (g, x, y, r) => { const s = g.createRadialGradient(x, y, 0, x, y, r * 3); s.addColorStop(0, 'rgba(255,196,60,.85)'); s.addColorStop(1, 'rgba(255,196,60,0)'); pen.dot(g, x, y, r * 3, s); pen.dot(g, x, y, r, '#fff4c8'); pen.dot(g, x, y, r * .62, LIGHT); };
  /* 우주선: 가운데는 속이 보이는 방 */
  const ship = (g, x, y, L, H, o = {}) => {
    const a = L / 2, b = H / 2, P = (u, v) => [x + u * a, y + v * b];
    if (o.fire) { const f = still ? 1 : 1 + .12 * sin(o.t * 30); g.beginPath(); g.moveTo(...P(-.94, -.34)); g.quadraticCurveTo(...P(-1.2, -.2), ...P(-1.28 * f - .1 * o.fire, 0)); g.quadraticCurveTo(...P(-1.2, .2), ...P(-.94, .34)); g.closePath(); g.fillStyle = '#f59a3a'; g.fill(); g.beginPath(); g.moveTo(...P(-.94, -.18)); g.quadraticCurveTo(...P(-1.08, 0), ...P(-1.14 * f, 0)); g.quadraticCurveTo(...P(-1.08, 0), ...P(-.94, .18)); g.closePath(); g.fillStyle = '#ffe08a'; g.fill(); }
    pen.area(g, [P(-.9, -.62), P(-1.02, -1.18), P(-.78, -1.18), P(-.5, -.8)], '#4d6fb0'); pen.area(g, [P(-.9, .62), P(-1.02, 1.18), P(-.78, 1.18), P(-.5, .8)], '#3f5f9c');
    g.beginPath(); g.moveTo(...P(-.94, -.56)); g.quadraticCurveTo(...P(-.9, -1), ...P(-.6, -1)); g.lineTo(...P(.42, -1)); g.quadraticCurveTo(...P(.84, -.86), ...P(1, 0)); g.quadraticCurveTo(...P(.84, .86), ...P(.42, 1)); g.lineTo(...P(-.6, 1)); g.quadraticCurveTo(...P(-.9, 1), ...P(-.94, .56)); g.closePath();
    const s = g.createLinearGradient(0, y - b, 0, y + b); s.addColorStop(0, '#ffffff'); s.addColorStop(.55, '#e9edf5'); s.addColorStop(1, '#c3ccda'); g.fillStyle = s; g.fill(); g.strokeStyle = '#a9b5c6'; g.lineWidth = max(1.2, H * .012); g.stroke();
    g.beginPath(); g.moveTo(...P(.62, -.72)); g.quadraticCurveTo(...P(.86, -.5), ...P(.93, 0)); g.lineTo(...P(.62, 0)); g.closePath(); g.fillStyle = '#9cc6ee'; g.fill();
    pen.box(g, x - .56 * a, y - .82 * b, 1.06 * a, 1.64 * b, H * .06, '#eef4fd');
    g.strokeStyle = '#8ea3c4'; g.lineWidth = max(1.2, H * .014); g.beginPath(); g.roundRect(x - .56 * a, y - .82 * b, 1.06 * a, 1.64 * b, H * .06); g.stroke();
    pen.box(g, x - .56 * a, y + .72 * b, 1.06 * a, .1 * b, 1, '#b4c2d6');
    pen.box(g, x - .92 * a, y - .1 * b, .3 * a, .2 * b, 3, '#4d6fb0');
  };
  const field = (g, w, h, m, yb) => {
    pen.fade(g, 0, 0, w, yb, '#b9c3ec', '#e6e2f5', '#fdf0e6');
    stars(g, w, (yb) * .55);
    pen.fade(g, 0, yb, w, h - yb, '#c4c3d6', '#adabc6');
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((i * .13 + .06) * w, yb + (h - yb) * (.35 + (i % 3) * .22), m.small ? 12 : 26, m.small ? 2 : 4, 0, 0, 7); g.fillStyle = 'rgba(130,128,165,.28)'; g.fill(); }
  };

  /* ── 빛 시계 ── */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 6), x1 = w - (small ? 4 : 12), top = A.y0 + (small ? 6 : 12), yb = h - (small ? 16 : 34), H = yb - top, hc = H * .31, SH = hc / .7, SL = SH * 1.72;
    return {x0, x1, top, yb, hc, SH, SL, sy: top + SH / 2 + (small ? 14 : 24), c: 2 * hc / TK, gx: x0 + (small ? 30 : 60), gy: yb - hc / 2 - (small ? 8 : 16), W: x1 - x0};
  };
  /* 달리는 우주선과 땅의 시계. o.trail 빛이 지나간 길, o.cnt 두 시계의 값, o.q 값을 가린다 */
  const flight = (g, w, h, m, o) => {
    const {s, small, fs} = m, G = geo(m), {x0, x1, yb, hc, SH, SL, sy, c, gx, gy} = G, b = s.v / 100, gam = M.gamma(b), all = o.n || s.t, cyc = all * TK + 2.4, px = small ? 13 : 16;
    field(g, w, h, m, yb);
    let t = still ? all * TK : o.once ? min(m.t, all * TK) : m.t % cyc; t = min(t, all * TK);
    const N = t / TK, from = x0 + SL * .52, span = x1 - x0 + SL * 1.1, run = b * c * t, lap = floor((run + from - x0 + SL * .55) / span), sx = from + run - lap * span, tl = max(0, (lap * span - from + x0 - SL * .55) / (b * c || 1));
    const one = TK / 2, Y = u => sy + hc / 2 - u * hc, at = q => M.photon(q / one, b), X = q => from + b * c * q - lap * span;
    /* 빛이 지나간 길 */
    if (o.trail && b) {
      const P = []; let k = Math.ceil(tl / (one * gam)); if (tl < t) P.push([X(tl), Y(at(tl).y)]);
      for (; k * one * gam < t; k++) P.push([X(k * one * gam), Y(k % 2)]);
      P.push([X(t), Y(at(t).y)]);
      pen.line(g, P, 'rgba(255,255,255,.8)', small ? 5 : 8); pen.line(g, P, WAY, small ? 2.4 : 3.6);
    }
    ship(g, sx, sy, SL, SH, {fire: b, t: m.t});
    person(g, sx - SL * .2, sy + SH * .36, SH * .46, {suit: 1});
    const pS = at(t), pE = M.photon(t / one, 0), hit = p => [max(0, 1 - (1 - p.y) * 5), max(0, 1 - p.y * 5)];
    mirrors(g, sx, sy, hc, small ? 26 : 46, hit(pS));
    if (o.trail && b) pen.line(g, [[X(max(tl, floor(t / (one * gam)) * one * gam)), Y(floor(t / (one * gam)) % 2)], [sx, Y(pS.y)]], WAY, small ? 2.4 : 3.6);
    glow(g, sx, Y(pS.y), small ? 4 : 7);
    /* 땅의 시계와 사람 */
    pen.box(g, gx - (small ? 15 : 27), gy + hc / 2, small ? 30 : 54, yb - gy - hc / 2, 3, '#8f8db0');
    pen.box(g, gx - (small ? 17 : 31), gy - hc / 2 - (small ? 5 : 9), small ? 34 : 62, hc + (small ? 5 : 9), small ? 4 : 7, 'rgba(238,244,253,.75)');
    mirrors(g, gx, gy, hc, small ? 26 : 46, hit(pE));
    if (o.trail) pen.line(g, [[gx, gy + hc / 2], [gx, gy - hc / 2]], 'rgba(181,118,5,.45)', small ? 2 : 3);
    glow(g, gx, gy + hc / 2 - pE.y * hc, small ? 4 : 7);
    person(g, gx + (small ? 32 : 62), yb, small ? 46 : 84, {up: 1});
    if (o.cnt || o.q) {
      const f = (v, e) => (o.q ? '?' : `${num(v, 1)}초`), big = small ? 14 : 20, L = (x, y, n, v, cc, al) => { const T = `${n} ${v}`; pen.chip(g, T, x, y, big, {c: cc, W: w, al}); };
      L(clamp(sx, x0 + SL * .3, x1 - SL * .3), sy + SH * .5 + (small ? 16 : 30), small ? '우주선' : '우주선의 시계', f(N / gam), OWN);
      L(gx + (small ? 50 : 98), gy - (small ? 4 : 2), small ? '땅' : '땅의 시계', f(N), EARTHT, 'left');
    }
    if (o.v !== 0) { const y = sy - SH * .5 - (small ? 7 : 12); if (b) pen.arrow(g, sx - SL * .1, y, sx - SL * .1 + b * (small ? 62 : 120), y, VEL, small ? 3.4 : 6); if (!small) pen.chip(g, b ? `빛의 ${num(s.v)}%` : '멈춤', sx - SL * .1 - 10, y, 16, {al: 'right', c: VEL, W: w}); }
    return G;
  };
  /* 공의 속력은 더해지고 빛의 속력은 더해지지 않는다 */
  const lanes = (g, w, h, m) => {
    const {A, small} = m, px = small ? 13 : 16, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0, H = h - top, y1 = top + H * .42, y2 = top + H * .94, T = 3.6, t = still ? 2.2 : m.t % T;
    pen.fade(g, 0, 0, w, y1, '#dcebfa', '#f7fbff'); pen.fade(g, 0, y1, w, h - y1, '#a9b5e4', '#e4e1f5');
    g.save(); g.beginPath(); g.rect(0, y1 + 4, w, h); g.clip(); stars(g, w, h); g.restore();
    pen.box(g, 0, y1 - (small ? 7 : 12), w, small ? 8 : 14, 0, '#c9d2b8'); pen.line(g, [[0, y1 - (small ? 7 : 12)], [w, y1 - (small ? 7 : 12)]], '#8c9a78', small ? 2 : 3);
    /* 트럭 위에서 던진 공 */
    const u = W / (small ? 5.4 : 5.2), k = small ? .5 : 1, tx = x0 + W * .02 + u * .75 * t, gy = y1 - (small ? 7 : 12), bx = tx + 62 * k + u * .28 * max(0, t - .35);
    pen.box(g, tx - 54 * k, gy - 30 * k, 106 * k, 15 * k, 3, '#c26a3d'); pen.box(g, tx + 54 * k, gy - 52 * k, 36 * k, 38 * k, 6 * k, '#d9824f'); pen.box(g, tx + 66 * k, gy - 46 * k, 19 * k, 15 * k, 3, '#d8ecfb');
    for (const q of [-34, 66]) { pen.dot(g, tx + q * k, gy - 9 * k, 10 * k, '#2b3640'); pen.dot(g, tx + q * k, gy - 9 * k, 4 * k, '#dbe3ea'); }
    person(g, tx - 4 * k, gy - 30 * k, 62 * k, {up: 1, c: '#4f9a6b'});
    if (t > .35) pen.ball(g, bx, gy - 82 * k + 0 * t, 8 * k, '#e2574c');
    pen.chip(g, '트럭 30 m/s', x0 + 2, top + (small ? 12 : 24), px, {al: 'left', c: '#9a4c22'});
    pen.chip(g, small ? '공 30 + 10 = 40 m/s' : '땅에서 본 공은 30 + 10 = 40 m/s', x1, top + (small ? 12 : 24), px, {al: 'right', c: '#b2382e', W: w});
    /* 우주선 앞에서 비춘 빛 */
    const L = small ? 92 : 190, Hs = L * .42, sy = y1 + (y2 - y1) * .58, sx = x0 + L * .55 + u * .8 * t * .72, l0 = x0 + L * .55 + L * .5, lx = l0 + u * t * .72, gx = l0 + u * 1.8 * t * .72;
    ship(g, sx, sy, L, Hs, {fire: .8, t: m.t});
    const a = sx + L * .5, beam = g.createLinearGradient(a, 0, lx, 0);
    if (lx > a + 2) { beam.addColorStop(0, 'rgba(255,205,90,.75)'); beam.addColorStop(1, 'rgba(255,205,90,.25)'); pen.area(g, [[a - 2, sy - Hs * .1], [lx, sy - Hs * .34], [lx, sy + Hs * .34], [a - 2, sy + Hs * .1]], beam); pen.line(g, [[lx, sy - Hs * .4], [lx, sy + Hs * .4]], LIGHT, small ? 3 : 5); }
    if (gx < x1 - 4 && t > .3) { pen.line(g, [[gx, sy - Hs * .4], [gx, sy + Hs * .4]], 'rgba(90,100,125,.6)', small ? 1.6 : 2.6, [5, 5]); if (!small) pen.text(g, '더했다면 여기', gx, sy - Hs * .4 - 14, 14, {c: C.soft}); }
    pen.chip(g, '우주선 빛의 80%', x0 + 2, y1 + (small ? 17 : 30), px, {al: 'left', c: VEL});
    pen.chip(g, small ? '빛은 그대로 30만 km/s' : '땅에서 본 빛은 그대로 1초에 30만 km', x1, y1 + (small ? 17 : 30), px, {al: 'right', c: WAY, W: w});
  };
  /* 우주선 안에서 본 빛 시계 */
  const inside = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 8 : 18), x1 = w - (small ? 8 : 26), top = A.y0 + (small ? 4 : 12), yb = h - (small ? 10 : 26), H = yb - top, cx = mix(x0, x1, small ? .5 : .52), hc = H * .62, cy = top + H * .47, T = TK * 2.6, t = still ? T * .3 : m.t, p = M.photon(t / (T / 2), 0);
    pen.fade(g, 0, 0, w, h, '#dfe6f4', '#eef2fa');
    /* 방: 벽판과 둥근 창 */
    pen.box(g, x0, top, x1 - x0, H, small ? 14 : 26, '#f6f8fd'); g.strokeStyle = '#c3cfe0'; g.lineWidth = small ? 2 : 4; g.beginPath(); g.roundRect(x0, top, x1 - x0, H, small ? 14 : 26); g.stroke();
    for (const q of [.16, .84]) { const x = mix(x0, x1, q), r = small ? 20 : 44; g.save(); g.beginPath(); g.arc(x, top + H * .3, r, 0, 7); g.clip(); pen.fade(g, x - r, top, r * 2, H, '#8e9ddb', '#c8c9ee'); for (let i = 0; i < 9; i++) pen.dot(g, x - r + ((i * 37 + 9 + (still ? 0 : 400 - m.t * 90 % 400)) % (r * 2)), top + H * .3 - r + (i * 23 + 7) % (r * 2), 1.4, '#fff'); g.restore(); g.beginPath(); g.arc(x, top + H * .3, r, 0, 7); g.strokeStyle = '#a9b8cf'; g.lineWidth = small ? 3 : 6; g.stroke(); }
    pen.box(g, x0 + 4, yb - H * .1, x1 - x0 - 8, H * .09, 6, '#cdd8e8');
    const wd = small ? 58 : 120;
    pen.box(g, cx - wd * .62, cy - hc / 2 - wd * .2, wd * 1.24, hc + wd * .4, 10, 'rgba(214,230,248,.65)');
    pen.line(g, [[cx, cy + hc / 2], [cx, cy - hc / 2]], 'rgba(181,118,5,.4)', small ? 2.4 : 4);
    mirrors(g, cx, cy, hc, wd, [max(0, 1 - (1 - p.y) * 6), max(0, 1 - p.y * 6)]);
    glow(g, cx, cy + hc / 2 - p.y * hc, small ? 6 : 11);
    person(g, cx + (small ? 84 : 190), yb - H * .08, H * (small ? .56 : .52), {suit: 1, face: -1, up: 1});
    const px = small ? 13 : 16;
    pen.chip(g, '거울', cx - wd * .72, cy - hc / 2, px, {al: 'right', c: C.soft}); pen.chip(g, '거울', cx - wd * .72, cy + hc / 2, px, {al: 'right', c: C.soft});
    pen.chip(g, `${(p.n % 9) + 1}번째`, cx - wd * .72, cy, small ? 14 : 20, {al: 'right', c: OWN});
  };
  /* 두 길을 펴서 견준다 */
  const compare = (g, w, h, m) => {
    const {A, small, s} = m, b = s.v / 100, k = M.gamma(b), x0 = A.x0 + (small ? 8 : 22), x1 = w - (small ? 8 : 26), W = x1 - x0, top = A.y0 + (small ? 4 : 12), yb = h - (small ? 8 : 24), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#eceefa', '#fbf6f0');
    const ch = (yb - top) * .56, L = min(ch * .62, small ? 74 : 170), T = 2.6, t = still ? T * .8 : m.t % (T + 1), q = min(t / T, 1) * k, cw = W * .5 - (small ? 4 : 10);
    [['우주선에서 본 길', 0, OWN], ['땅에서 본 길', 1, EARTHT]].forEach(([n, i, c]) => {
      const x = x0 + i * (cw + (small ? 8 : 20)), bw = i * b * k * L, cx = x + cw / 2, y1 = top + ch - (small ? 14 : 34), y0 = y1 - L, d = min(q, i ? k : 1), u = d / (i ? k : 1);
      card(g, x, top, cw, ch); pen.text(g, n, cx, top + (small ? 13 : 24), px, {halo: 0, w: 600, c});
      if (i) { pen.line(g, [[cx - bw / 2, y1], [cx + bw / 2, y1]], 'rgba(35,96,196,.55)', small ? 1.6 : 2.4, [5, 4]); if (!small) pen.text(g, '그동안 우주선이 간 거리', cx, y1 + 18, 14, {halo: 0, c: VEL}); }
      mirrors(g, cx - bw / 2, (y0 + y1) / 2, L, small ? 24 : 46); if (i && bw > 3) mirrors(g, cx + bw / 2, (y0 + y1) / 2, L, small ? 24 : 46);
      pen.line(g, [[cx - bw / 2, y1], [cx + bw / 2, y0]], 'rgba(181,118,5,.28)', small ? 3 : 5); pen.line(g, [[cx - bw / 2, y1], [mix(cx - bw / 2, cx + bw / 2, u), mix(y1, y0, u)]], WAY, small ? 3 : 5);
      glow(g, mix(cx - bw / 2, cx + bw / 2, u), mix(y1, y0, u), small ? 4.5 : 8);
    });
    /* 곧게 편 길: 빛은 같은 빠르기로 간다 */
    const by = top + ch + (small ? 14 : 30), lx = x0 + (small ? 52 : 110), U = (x1 - lx - (small ? 46 : 96)) / 1.7, hh = small ? 13 : 24;
    [['우주선', 1, OWN], ['땅', k, EARTHT]].forEach(([n, l, c], i) => {
      const y = by + i * (hh + (small ? 12 : 24)) + hh / 2, d = min(q, l);
      pen.text(g, n, lx - (small ? 8 : 16), y, px, {al: 'right', halo: 0, w: 600, c});
      pen.box(g, lx, y - hh / 2, U * l, hh, 4, 'rgba(240,168,24,.24)'); pen.box(g, lx, y - hh / 2, U * d, hh, 4, 'rgba(240,168,24,.75)');
      glow(g, lx + U * d, y, small ? 4 : 7); if (d >= l - 1e-6) pen.text(g, `${trim(l, 2)}배`, lx + U * l + (small ? 7 : 14), y, small ? 13.5 : 18, {al: 'left', halo: 0, w: 600, c: WAY});
    });
  };
  /* 땅의 고속 열차 */
  const train = (g, w, h, m) => {
    const {A, small} = m, yb = h - (small ? 34 : 74), k = small ? .5 : 1, x0 = A.x0, px = small ? 14 : 19;
    pen.fade(g, 0, 0, w, yb, '#d6e8f8', '#f8fbf4');
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x0 + (w - x0) * (.05 + i * .25), yb, 150 * k, (46 + (i % 2) * 26) * k, 0, PI, 0); g.fillStyle = i % 2 ? '#cfe2c6' : '#dbe9d0'; g.fill(); }
    pen.fade(g, 0, yb, w, h - yb, '#c9c1ae', '#b3aa94'); pen.box(g, 0, yb - 4 * k, w, 6 * k, 0, '#8b8f97');
    for (let x = -((still ? 0 : m.t * 300) % (46 * k)); x < w; x += 46 * k) pen.box(g, x, yb + 5 * k, 24 * k, 7 * k, 1, '#8c7d67');
    const L = min(w - x0 - 40 * k, 760 * k), a = x0 + (w - x0 - L) / 2, H = 92 * k, y = yb - H - 6 * k;
    g.beginPath(); g.moveTo(a, y); g.lineTo(a + L - 150 * k, y); g.quadraticCurveTo(a + L - 30 * k, y + 14 * k, a + L, y + H * .86); g.quadraticCurveTo(a + L, y + H, a + L - 18 * k, y + H); g.lineTo(a, y + H); g.closePath(); g.fillStyle = '#eef2f7'; g.fill();
    g.beginPath(); g.moveTo(a, y + H * .62); g.lineTo(a + L - 26 * k, y + H * .62); g.quadraticCurveTo(a + L - 2, y + H * .74, a + L, y + H * .9); g.lineTo(a + L - 10 * k, y + H); g.lineTo(a, y + H); g.closePath(); g.fillStyle = '#3f68b0'; g.fill();
    for (let i = 0; i < 8; i++) if (i * 66 * k + 60 * k < L - 190 * k) pen.box(g, a + 20 * k + i * 66 * k, y + H * .2, 46 * k, 26 * k, 5 * k, '#9db7d4');
    pen.area(g, [[a + L - 138 * k, y + 12 * k], [a + L - 92 * k, y + 17 * k], [a + L - 52 * k, y + 34 * k], [a + L - 128 * k, y + 34 * k]], '#53657c');
    pen.chip(g, '시속 300 km', a + L * .5, y - (small ? 18 : 34), px, {c: VEL, W: w});
  };

  const clock = {
    k: '빛 시계', nick: '빛 시계',
    s: {v: 80, t: 10}, b: {v: 80, t: 10}, act: 'v', cols: '1.1fr 1.05fr 1.05fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', u: '', min: 0, max: 90, step: 10, x0: 0, c: VEL, fmt: x => (abs(x) < .5 ? '멈춤' : `빛의 ${num(x)}%`)},
      t: {i: 1, at: [0, 1], n: '땅에서 지난 시간', u: '초', min: 5, max: 20, step: 5, x0: 0, c: EARTH, t: EARTHT},
      L: {at: [1, 0], n: '땅에서 본 빛의 길', u: '배', d: 2, fmt: x => trim(x, 2), c: LIGHT, t: WAY, f: s => M.path(s.v / 100), lo: () => 0, tag: () => '', e: () => '우주선에서 본 길의 몇 배'},
      T: {at: [2, 0], n: '똑딱 한 번에 걸린 시간', u: '배', d: 2, fmt: x => trim(x, 2), c: TICK, f: s => M.gamma(s.v / 100), lo: () => 0, tag: () => '', e: () => '땅의 시계로 재었을 때'},
      o: {at: [3, .5], n: '우주선의 시계가 간 시간', u: '초', d: 1, fmt: x => trim(x, 1), c: OWN, f: s => M.own(s.t, s.v / 100), lo: () => 0, e: s => `${tint(EARTHT, num(s.t) + '초')} ÷ ${tint(TICK, trim(M.gamma(s.v / 100), 2))}`},
    },
    l: [['v', 'L', '빠를수록 비스듬해요'], ['L', 'T', '빛의 속력은 그대로'], ['T', 'o', '천천히 똑딱여요'], ['t', 'o']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '아주 빠른 우주선의 시계는<br>땅의 시계와 똑같이 갈까요?', p: '우주선이 빛의 80% 속력으로 날아가요. 땅과 우주선에 똑같은 시계를 두었어요. 땅에서 10초가 지나는 동안 우주선의 시계는 얼마나 갈까요?',
        s: {v: 80, t: 10}, show: [], fix: 1, ui: {run: 1, q: 1}, ask: ['똑같이 10초', '10초보다 적게', '10초보다 많이'],
        a: {h: '우주선의 시계는<br>6초밖에 가지 않아요', show: ['o'], ui: {run: 1, cnt: 1}, p: ['누구에게나 시간이 똑같이 흐를 것 같지요. 그런데 땅에서 재면 우주선의 시계가 느리게 가요. 시계가 고장 난 것이 아니에요.', '맞아요. 시계가 고장 난 것이 아니라 시간이 느리게 흘러요. 왜 그런지 볼까요?', '시간이 달라지는 것은 맞아요. 땅에서 재면 우주선의 시계가 더 느리게 가요.']},
        go: '왜 느려질까요?',
      },
      {
        k: '빛의 속력', h: '빛의 속력은<br>누가 재어도 똑같아요', p: '달리는 트럭에서 던진 공은 트럭의 속력만큼 더 빨라요. 그런데 날아가는 우주선에서 비춘 빛은 더 빨라지지 않아요. 땅에서 재어도 우주선에서 재어도 1초에 30만 km예요.',
        s: {v: 80, t: 10}, show: [], lit: ['v'], fix: 1, ui: {c: 1},
      },
      {
        k: '빛 시계', h: '빛이 거울 사이를 한 번<br>오르내리면 똑딱 한 번', p: '빛의 속력은 변하지 않으니 가장 믿을 만한 시계예요. 우주선 안에서 보면 빛은 곧게 올라갔다가 곧게 내려와요.',
        s: {v: 80, t: 10}, show: [], lit: [], fix: 1, ui: {box: 1},
      },
      {
        k: '비스듬한 길', h: '땅에서 보면 빛이<br>비스듬히 더 먼 길을 가요', p: '빛이 올라가는 동안 우주선도 앞으로 나아가요. 그래서 땅에서 보면 빛은 톱니 모양으로 가요. 빛의 80%로 날면 길이 1.67배예요.',
        s: {v: 80, t: 10}, show: ['L'], lit: ['v', 'L'], fix: 1, ui: {run: 1, trail: 1},
      },
      {
        k: '똑딱', h: '같은 속력으로 더 먼 길을 가니<br>더 오래 걸려요', p: '아래 막대는 두 길을 곧게 편 거예요. 빛은 두 막대를 똑같은 빠르기로 달려요. 길이 1.67배면 걸리는 시간도 1.67배예요.',
        s: {v: 80, t: 10}, show: ['L', 'T'], lit: ['L', 'T'], fix: 1, ui: {cmp: 1},
      },
      {
        k: '합치기', h: '땅에서 10초가 지나면<br>우주선에서는 6초가 지나요', p: '땅에서 재면 우주선의 시계는 천천히 똑딱여요. 심장도, 책을 읽는 것도 모두 함께 느려져요. 이것을 <b>시간 팽창</b>이라고 해요.',
        s: {v: 80, t: 10}, fix: 1, ui: {run: 1, trail: 1, cnt: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < .5 ? '멈춰 있으면<br>두 시계가 똑같이 가요' : `땅에서 ${num(s.t)}초가 지나면<br>우주선에서는 ${trim(M.own(s.t, s.v / 100), 1)}초가 지나요`), p: '속력을 바꿔 보세요. 빛의 30%까지는 거의 차이가 없다가 빛의 속력에 가까워지면 크게 느려져요.',
        s: {v: 60, t: 10}, b: {v: 60, t: 10}, ui: {run: 1, trail: 1, cnt: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '우주선에 탄 사람은<br>시간이 느려졌다고 느낄까요?', p: '땅에서 재면 우주선의 시계가 느리게 가요. 그 안에 있는 사람은 어떻게 느낄까요?',
            s: {v: 80, t: 10}, b: {v: 80, t: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {run: 1}, after: {run: 0, box: 1}, ask: ['느낀다. 시계가 느리게 보인다', '못 느낀다. 평소와 똑같다', '못 느낀다. 시계가 멈춰 보인다'], ok: 1,
            yes: '맞았어요. 평소와 똑같아요', yp: '우주선 안에서 보면 빛은 곧게 오르내려요. 시계도 심장도 평소대로예요. 우주선에서 보면 움직이는 것은 땅이니, 오히려 땅의 시계가 느리게 가요.',
            why: ['우주선 안에서 본 빛은 비스듬히 갈까요, 곧게 갈까요?', '', '우주선 안에서도 빛은 1초에 30만 km로 움직여요. 멈추지 않아요.'],
          },
          {
            h: '땅의 10초가 우주선에서는<br>8초가 되게 하세요', p: '우주선의 속력을 정하고 날려 보세요.',
            s: {v: 40, t: 10}, b: {v: 40, t: 10}, show: [], fix: ['t'], ui: {run: 1, wait: 1, once: 1}, btn: '날리기', throw: m => { m.t = 0; return m.s.t * TK + .4; }, after: {cnt: 1, trail: 1, once: 0, wait: 0},
            ok: m => m.s.v === 60, yes: '맞았어요. 빛의 60%예요', yp: '이때 땅에서 본 빛의 길은 1.25배예요. 똑딱 한 번이 1.25배 걸리니 10 ÷ 1.25 = 8초만 가요.',
            no: ({s}) => `우주선의 시계가 ${trim(M.own(s.t, s.v / 100), 1)}초 갔어요. ${s.v < 60 ? '더 빨라야 해요.' : '조금 느려야 해요.'}`,
          },
          {
            h: '고속 열차를 타도<br>시간이 느려질까요?', p: '시속 300 km로 달리는 열차에 탔어요. 열차에서 내려 땅의 시계와 견주어 봐요.',
            s: {v: 0, t: 10}, b: {v: 0, t: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {ktx: 1}, ask: ['전혀 느려지지 않는다', '느려지지만 너무 적어서 모른다', '절반으로 느려진다'], ok: 1,
            yes: '맞았어요. 아주 조금 느려져요', yp: '열차의 속력은 빛의 100만분의 1도 안 돼요. 1년 내내 달려도 100만분의 1초쯤 느려질 뿐이라 느낄 수 없어요.',
            why: ['움직이는 시계는 모두 느려져요. 얼마나 느려지는지가 문제예요.', '', '그러려면 빛의 속력의 87%쯤으로 달려야 해요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.c) lanes(g, w, h, m);
      else if (ui.box) inside(g, w, h, m);
      else if (ui.cmp) compare(g, w, h, m);
      else if (ui.ktx) train(g, w, h, m);
      else flight(g, w, h, m, {trail: ui.trail, cnt: ui.cnt || ui.once && !ui.wait, q: ui.q, once: ui.once && !ui.wait, v: 1});
      veil(g, A.x0, h, SKY);
    },
  };

  /* ── 뮤온과 GPS ── */
  const SP = [.9, .99, .999], NAME = ['빛의 90%', '빛의 99%', '빛의 99.9%'], MU = '#a03a94', sp = s => SP[s.v];
  const RND = [13, 4, 21, 9, 17, 1, 23, 7, 15, 11, 19, 3, 20, 6, 12, 22, 0, 16, 8, 18, 2, 14, 10, 5];   // 24개가 사라지는 차례
  const fall = (g, w, h, m, o) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 4 : 8), yb = h - (small ? 18 : 40), px = small ? 13 : 16, top10 = top + (yb - top) * .16, Y = km => yb - (yb - top10) * km / 10;
    pen.fade(g, 0, 0, w, yb, '#a7b6ea', '#d3dcf6', '#eef5fb'); stars(g, w, (yb - top) * .3);
    /* 산과 땅 */
    const X = k => x0 + (x1 - x0) * k;
    pen.area(g, [[A.x0 - 40, yb], [X(.06), Y(1.2)], [X(.14), Y(2)], [X(.22), Y(1.1)], [X(.33), Y(1.7)], [X(.45), yb]], '#b7cdbf'); pen.area(g, [[X(.52), yb], [X(.66), Y(1.4)], [X(.74), Y(.9)], [X(.86), Y(1.9)], [w, Y(.9)], [w, yb]], '#a9c4b3');
    pen.fade(g, 0, yb, w, h - yb, '#93b184', '#7f9f72');
    const ax = x0 + (small ? 20 : 34);
    pen.line(g, [[ax, Y(0)], [ax, Y(10)]], '#64758a', small ? 1.4 : 2);
    for (const v of [0, 5, 10]) { pen.line(g, [[ax - 4, Y(v)], [ax + 4, Y(v)]], '#64758a', small ? 1.4 : 2); pen.text(g, small ? `${v}` : `${v} km`, ax + (small ? 7 : 11), Y(v) + (v ? 0 : small ? -8 : -12), small ? 13 : 15, {al: 'left', c: '#3f4f63', w: 600}); }
    const lane = (cx, lw, reach, ti, c) => {
      const T = 2.4, t = still ? T : m.t % (T + 1.3);
      for (let i = 0; i < 24; i++) {
        const u = (RND[i] + .5) / 24, d = min(10, -Math.log(1 - u) * reach / 1000), go = i / 24 * .8, k = clamp((t - go) / 1.4, 0, 1) * 10, x = cx - lw / 2 + lw * (i + .5) / 24 + (i % 3 - 1) * lw / 110, live = k < d || d >= 10, y = Y(10 - min(k, d));
        if (t < go) continue;
        pen.line(g, [[x, Y(10)], [x, y]], 'rgba(160,58,148,.28)', small ? 1.4 : 2.4);
        if (live) pen.dot(g, x, y, small ? 2.6 : 4.6, MU); else if (!still && (t - go) / 1.4 * 10 - d < 1.6) { g.save(); g.globalAlpha = .6; g.beginPath(); g.arc(x, y, small ? 5 : 9, 0, 7); g.strokeStyle = MU; g.lineWidth = 1.6; g.stroke(); g.restore(); }
      }
      pen.chip(g, ti, cx, Y(10) - (small ? 13 : 24), px, {c, W: w});
      const r = min(reach / 1000, 10), yy = Y(10 - r); pen.span(g, cx + lw / 2 + (small ? 7 : 15), Y(10), cx + lw / 2 + (small ? 7 : 15), yy, c, small ? 2 : 3, small ? 3 : 5);
      pen.chip(g, reach < 1000 ? `${num(round(reach / 10) * 10)} m` : `${trim(reach / 1000, 1)} km`, cx + lw / 2 + (small ? 7 : 15), min((Y(10) + yy) / 2 + (small ? 13 : 22), yb - 20), px, {c, W: w});
    };
    const one = o.one, lw = small ? 92 : 210;
    if (o.ask) {
      const cx = X(.58), W2 = small ? 150 : 330;
      for (let i = 0; i < 24; i++) { const x = cx - W2 / 2 + W2 * (i + .5) / 24, y = Y(10) + (small ? 5 : 9) * sin(i * 2.4 + (still ? 0 : m.t * 3)); pen.dot(g, x, y, small ? 2.6 : 4.6, MU); }
      for (const q of [-.32, 0, .32]) pen.arrow(g, cx + q * W2, Y(9.1), cx + q * W2, Y(6.9), MU, small ? 3 : 5);
      pen.text(g, '?', cx, Y(4.4), small ? 34 : 60, {c: MU, w: 600}); pen.chip(g, '하늘에서 생긴 뮤온', cx, Y(10) - (small ? 16 : 30), px, {c: MU, W: w});
    }
    else { lane(X(one ? .55 : .32), lw, M.reach0(sp(s)), small ? '안 느려진다면' : '시간이 느려지지 않는다면', '#5d6b78'); if (!one) lane(X(small ? .76 : .74), lw, M.reach(sp(s)), '실제로는', MU); }
    pen.box(g, X(.48) - (small ? 14 : 26), yb - (small ? 9 : 16), small ? 28 : 52, small ? 9 : 16, 3, '#5c6b7a'); pen.box(g, X(.48) - (small ? 9 : 17), yb - (small ? 13 : 23), small ? 18 : 34, small ? 5 : 8, 2, '#8fb7de');
    if (!small) pen.text(g, '검출기', X(.48), yb + 18, 14, {c: '#2f4a2a', w: 600});
  };
  const gps = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0, H = h - top, px = small ? 13 : 16, cx = x0 + W * (small ? .3 : .33), R = H * (small ? 1.15 : 1.25), cy = top + H * .66 + R;
    pen.fade(g, 0, 0, w, h, '#9fb0ea', '#dfe3f8'); stars(g, w, h * .7);
    const s = g.createRadialGradient(cx, cy, R * .7, cx, cy, R * 1.06); s.addColorStop(0, '#5fa3dc'); s.addColorStop(.93, '#8cc4ee'); s.addColorStop(.945, 'rgba(255,255,255,.75)'); s.addColorStop(1, 'rgba(255,255,255,0)'); pen.dot(g, cx, cy, R * 1.06, s);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); for (const [a, r, u] of [[-1.7, .3, .1], [-1.42, .16, .07], [-1.2, .24, .11], [-1.95, .2, .1]]) { g.beginPath(); g.ellipse(cx + cos(a) * R * .93, cy + sin(a) * R * .95, R * r, R * u, a + PI / 2, 0, 7); g.fillStyle = '#7dba7f'; g.fill(); } g.restore();
    const q = small ? .5 : 1, me = [cx, cy - R];
    [-.5, .04, .5].forEach((d, i) => {
      const a = -PI / 2 + d * (small ? .5 : .43) + (still ? 0 : .03 * sin(m.t * .5 + i)), rr = R + H * .47, x = cx + cos(a) * rr, y = cy + sin(a) * rr + abs(d) * H * .08;
      const k = still ? .5 : (m.t * .6 + i * .33) % 1; pen.line(g, [[x, y], me], 'rgba(255,255,255,.55)', small ? 1.2 : 2, [5, 5]); pen.dot(g, mix(x, me[0], k), mix(y, me[1], k), small ? 2.6 : 4.4, LIGHT);
      g.save(); g.translate(x, y); g.rotate(d * .5); for (const e of [-1, 1]) { pen.box(g, e < 0 ? -62 * q : 17 * q, -12 * q, 45 * q, 24 * q, 2, '#3e63b8'); for (let j = 1; j < 4; j++) pen.line(g, [[(e < 0 ? -62 : 17) * q + j * 11 * q, -12 * q], [(e < 0 ? -62 : 17) * q + j * 11 * q, 12 * q]], '#8fa9e4', 1); }
      pen.box(g, -17 * q, -17 * q, 34 * q, 34 * q, 4 * q, '#e8c56a'); pen.dot(g, 0, 0, 11 * q, '#fff'); const r = still ? 0 : m.t * 2; pen.line(g, [[0, 0], [sin(r) * 8 * q, -cos(r) * 8 * q]], C.ink, 1.8 * q + .4); pen.line(g, [[0, 0], [5 * q, 0]], C.ink, 1.8 * q + .4); g.restore();
    });
    /* 휴대폰 */
    pen.box(g, me[0] - 13 * q, me[1] - 40 * q, 26 * q, 46 * q, 5 * q, '#26323d'); pen.box(g, me[0] - 10 * q, me[1] - 36 * q, 20 * q, 36 * q, 2, '#dff0e4'); pen.dot(g, me[0], me[1] - 20 * q, 4 * q, C.red);
    /* 오른쪽: 하루에 어긋나는 시간 */
    const bx = x0 + W * (small ? .58 : .63), bw = x1 - bx, by = top + (small ? 6 : 22), bh = small ? H - 14 : min(H * .84, 340); card(g, bx, by, bw, bh);
    pen.text(g, small ? '하루에' : '위성의 시계는 하루에', bx + (small ? 8 : 20), by + (small ? 15 : 28), px, {al: 'left', halo: 0, w: 600});
    const L = [['빠르게 날아서', -7, VEL], ['중력이 약해서', 45, EARTHT], ['합치면', 38, C.red]], ux = (bw - (small ? 16 : 40)) / 56, zx = bx + (small ? 8 : 20) + 9 * ux;
    pen.line(g, [[zx, by + (small ? 28 : 50)], [zx, by + bh - (small ? 8 : 18)]], '#b9c4cf', 1.6);
    L.forEach(([n, v, c], i) => { if (o.q && i === 2) return; const y = by + (small ? 43 : 82) + i * (bh - (small ? 48 : 96)) / 2.55, k = still ? 1 : clamp((m.t - .3 - i * .8) / .6, 0, 1); pen.text(g, n, zx + (small ? 4 : 8), y - (small ? 9 : 18), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.box(g, v < 0 ? zx + v * ux * k : zx, y, abs(v) * ux * k, small ? 17 : 22, 3, c); if (k > .8) pen.text(g, `${abs(v)} μs ${v < 0 ? '늦게' : '빨리'}`, v < 0 ? zx + (small ? 5 : 10) : zx + (small ? 5 : 10), y + (small ? 8.5 : 11), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: v < 0 ? c : '#fff'}); });
  };
  const muon = {
    k: '뮤온과 GPS', nick: '뮤온과 GPS',
    s: {v: 2}, b: {v: 2}, act: 'v', cols: '1.15fr 1.1fr 1.2fr',
    n: {
      v: {i: 1, at: [0, .5], n: '뮤온의 속력 (빛의 몇 %)', opts: ['90%', '99%', '99.9%'], c: VEL},
      l: {at: [1, .5], n: '땅에서 잰 평균 수명', u: 'μs', d: 1, fmt: x => trim(x, 1), c: TICK, f: s => M.life(sp(s)) * 1e6, tag: () => '', e: s => `${tint(OWN, '2.2 μs')}의 ${trim(M.gamma(sp(s)), 1)}배`},
      d: {at: [2, .5], n: '그동안 가는 거리', u: 'km', d: 1, fmt: x => trim(x, 1), c: MU, f: s => M.reach(sp(s)) / 1000, tag: () => '', e: s => `1초에 약 30만 km × ${tint(TICK, trim(M.life(sp(s)) * 1e6, 1) + ' μs')}`},
    },
    l: [['v', 'l', '빠를수록 시간이 느려져요'], ['l', 'd', '오래 살아서 멀리 가요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '하늘 높이 생긴 뮤온이<br>땅까지 올 수 있을까요?', p: '우주에서 온 입자가 공기와 부딪치면 10 km쯤 위에서 뮤온이라는 입자가 생겨요. 뮤온은 100만분의 2.2초(2.2 μs)쯤 살고 사라져요. 빛의 속력으로 가도 660 m밖에 못 가는 시간이에요.',
        s: {v: 2}, show: [], fix: 1, ui: {ask: 1}, ask: ['거의 다 오다가 사라진다', '많은 수가 땅에 닿는다'],
        a: {h: '많은 뮤온이<br>땅에 닿아요', show: [], ui: {both: 1}, p: ['시간이 느려지지 않는다면 맞는 말이에요. 그런데 검출기를 놓아 보면 땅에서도 뮤온이 아주 많이 잡혀요.', '맞아요. 땅에 검출기를 놓으면 뮤온이 아주 많이 잡혀요. 어떻게 이렇게 멀리 올까요?']},
      },
      {
        k: '긴 수명', h: '빠른 뮤온은 시간이 느려져서<br>22배 오래 살아요', p: '빛의 99.9%로 나는 뮤온의 시계는 땅에서 재면 22배 느리게 가요. 그래서 수명이 49 μs로 늘어나고 14.7 km나 갈 수 있어요. 시간 팽창을 보여 주는 증거예요.',
        s: {v: 2}, fix: 1, ui: {both: 1},
      },
      {
        k: 'GPS', h: '길 찾기 앱도 위성의<br>시계를 고쳐서 써요', p: 'GPS 위성은 빠르게 날아서 시계가 하루에 7 μs 늦어요. 중력이 약한 곳이라 45 μs 빨라지기도 해요. 둘을 합친 38 μs를 고치지 않으면 위치가 하루에 10 km 넘게 어긋나요.',
        s: {v: 2}, show: [], lit: [], fix: 1, ui: {gps: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.reach(sp(s)) > 1e4 ? `${NAME[s.v]}로 나는 뮤온은<br>땅까지 올 수 있어요` : `${NAME[s.v]}로 나는 뮤온은<br>${trim(M.reach(sp(s)) / 1000, 1)} km쯤 가고 사라져요`), p: '99%와 99.9%는 속력이 거의 같아 보여요. 그런데 느려지는 시간은 3배 넘게 차이가 나요. 평균보다 오래 사는 뮤온은 더 멀리 가기도 해요.',
        s: {v: 1}, b: {v: 2}, ui: {both: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '시계가 38 μs 틀리면<br>거리는 얼마나 틀릴까요?', p: 'GPS는 위성에서 온 전파가 걸린 시간으로 거리를 재요. 전파는 빛의 속력으로 1초에 30만 km를 가요. 38 μs는 100만분의 38초예요.',
            s: {v: 2}, b: {v: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {gps: 1}, ask: ['약 1 cm', '약 100 m', '약 11 km'], ok: 2,
            yes: '맞았어요. 약 11 km예요', yp: '30만 km × 100만분의 38 = 11.4 km예요. 아주 작은 시간 차이도 빛에게는 먼 거리예요. 상대성 이론을 모르면 길 찾기 앱을 만들 수 없어요.',
            why: ['빛은 1 cm를 가는 데 100억분의 1초도 걸리지 않아요.', '빛이 100 m를 가는 데는 0.33 μs면 돼요. 38 μs는 그보다 훨씬 길어요.', ''],
          },
          {
            h: '10 km를 넘게 가려면<br>얼마나 빨라야 할까요?', p: '뮤온이 평균 수명 동안 10 km를 넘게 가야 해요. 속력을 고르고 쏘아 보세요.',
            s: {v: 0}, b: {v: 0}, show: [], ui: {one: 1, wait: 1}, btn: '쏘기', throw: m => { m.ui.one = 0; m.t = 0; return 2.8; }, after: {both: 1, one: 0},
            ok: m => m.s.v === 2, yes: '맞았어요. 빛의 99.9%예요', yp: '빛의 속력에 바짝 다가가야 시간이 이만큼 느려져요. 입자 가속기에서도 빠르게 도는 입자가 오래 사는 것을 재어 볼 수 있어요.',
            no: ({s}) => `평균 ${trim(M.reach(sp(s)) / 1000, 1)} km를 가고 사라졌어요. 더 빨라야 해요.`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.gps) gps(g, w, h, m, {}); else fall(g, w, h, m, {ask: ui.ask, one: ui.one});
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('P36-01', {parts: [clock, muon]});
})();
