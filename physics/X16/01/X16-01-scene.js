/* X16-01 베르누이 방정식: ① 좁은 목(연속 방정식, 미는 힘, 압력이 한 일, 세 몫의 합, 벤투리관) ② 피토관(멈춘 공기, 옆 구멍, 속력계, 높은 하늘).
   물은 5배 느리게 보여 준다. 점성과 소용돌이가 없는 고른 흐름으로 셈한다. 계산은 X16-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X16_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt} = Math, TAU = PI * 2;
  const AREA = C.green, VIN = '#3f7f86', LIFT = '#8a6100', SPD = C.orange, SPDT = C.orangeT, PR = C.plum, COL = C.blue, GREY = '#8b97a2', RHOC = '#5b6fa8';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '248,250,253') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const rnd = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, q) => { const A = hex(a), B = hex(b); q = clamp(q, 0, 1); return `rgb(${A.map((v, i) => round(mix(v, B[i], q))).join()})`; };

  /* ══ 1. 좁은 목 ══ 길이의 단위는 cm. 가로 0~100, 세로는 넓은 관의 가운데가 0 */
  const SLOW = .2, TUBE = [14, 53, 90], WIDE = 14, NECK = 53, TOTAL = v => M.cm(M.P1 + M.head(v));
  const W2 = s => M.speed2(s.a, s.v), P2 = s => M.press(s.a, s.v, s.z), H2 = s => M.cm(P2(s));
  /* tall 은 세로로 담을 길이, low 는 관 가운데 아래로 남길 길이, W 는 쓸 폭 */
  const geo = (m, o = {}) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 12), x1 = A.x0 + (w - A.x0) * (o.W || 1) - (small ? 4 : 16), top = A.y0 + (small ? 0 : 6), bot = h - (small ? 4 : 16), k = min((x1 - x0) / 100, (bot - top) / (o.tall || 57)), X0 = (x0 + x1) / 2 - 50 * k, Y0 = o.cy != null ? mix(top, bot, o.cy) : bot - (o.low || 11) * k;
    return {k, X0, Y0, x0, x1, top, bot, X: c => X0 + c * k, Y: c => Y0 - c * k, xa: (x0 - X0) / k - 3, xb: (x1 - X0) / k + (o.W ? 0 : 5)};
  };
  const lab = (g, w, h, m, yb) => {
    pen.fade(g, 0, 0, w, h, '#eaf1f8', '#fafcfe');
    g.strokeStyle = 'rgba(150,175,205,.15)'; g.lineWidth = 1; g.beginPath();
    const q = m.small ? 26 : 52; for (let x = m.A.x0; x < w; x += q) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y < h; y += q) { g.moveTo(m.A.x0, y); g.lineTo(w, y); } g.stroke();
    if (yb < h) { pen.fade(g, 0, yb, w, h - yb, '#cfd6de', '#b7c0ca'); pen.box(g, 0, yb, w, m.small ? 2 : 4, 0, '#a6b1bd'); }
  };
  const lane = (m, G, a) => { const q = m.mem, k = [a.toFixed(2), G.xa.toFixed(1), G.xb.toFixed(1)].join(); if (q.lk !== k) { q.lk = k; q.L = M.lane(a, G.xa, G.xb); } return q.L; };
  /* 물이 흐르는 관. s 는 {a, v, z}, 압력이 높은 곳이 짙다 */
  const pipe = (g, m, G, s, o = {}) => {
    const {small} = m, {k, X, Y} = G, L = lane(m, G, s.a), n = 110, xs = Array.from({length: n + 1}, (_, i) => mix(G.xa, G.xb, i / n)), R = xs.map(x => M.radius(x, s.a)), H = xs.map(x => s.z * M.neck(x)), up = xs.map((x, i) => [X(x), Y(H[i] + R[i])]), dn = xs.map((x, i) => [X(x), Y(H[i] - R[i])]);
    /* 받침과 들어 올리는 잭 */
    if (o.legs !== 0) {
      for (const x of [20, 86]) { const y = Y(-M.radius(x, s.a)); pen.box(g, X(x) - 1.2 * k, y, 2.4 * k, max(0, G.bot + 20 - y), 2, '#93a0ad'); pen.box(g, X(x) - 2.6 * k, y - .3 * k, 5.2 * k, 1.3 * k, 2, '#7d8a97'); }
      const y = Y(s.z - M.radius(NECK, s.a)), yb = Y(-11); pen.box(g, X(NECK) - 4 * k, yb - 1.4 * k, 8 * k, 1.6 * k, 2, '#7d8a97');
      const c = max(2, .7 * k), d = yb - 1.4 * k - y - k; for (const e of [-1, 1]) pen.line(g, [[X(NECK) - e * 3 * k, yb - 1.4 * k], [X(NECK) + e * 3 * k, y + k]], e > 0 ? '#c08a3a' : '#a87428', c); if (d > 0) pen.dot(g, X(NECK), y + k + d / 2, c * .9, '#6b4d1c'); pen.box(g, X(NECK) - 4.6 * k, y, 9.2 * k, 1.1 * k, 2, '#8a6420');
    }
    const f = g.createLinearGradient(X(G.xa), 0, X(G.xb), 0); for (let i = 0; i <= 14; i++) { const x = mix(G.xa, G.xb, i / 14); f.addColorStop(i / 14, blend('#e3f1fb', '#86bbe4', o.flat ? .55 : M.at(x, s.a, s.v, s.z).p / 4200)); }
    pen.area(g, [...up, ...dn.slice().reverse()], f);
    /* 물 덩어리(물들인 물): [q0, q1, 색, 관 폭의 몫] */
    for (const [a, b, c, q = 1] of o.slug || []) { const u = L.pos(a), v = L.pos(b), P = Array.from({length: 25}, (_, i) => mix(u, v, i / 24)); pen.area(g, [...P.map(x => [X(x), Y(s.z * M.neck(x) + q * M.radius(x, s.a))]), ...P.reverse().map(x => [X(x), Y(s.z * M.neck(x) - q * M.radius(x, s.a))])], c); }
    /* 알갱이. 꼬리의 길이는 속력에 비례한다 */
    const N = o.n || (small ? 80 : 150), dir = o.dir || 1, tail = s.v * 100 * M.A1 * .022 / L.V, ph = o.ph ?? (m.mem.ph || 0);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = small ? 1.7 : 2.6; g.beginPath();
    for (let i = 0; i < N; i++) {
      const e = (rnd(i, 2) * 2 - 1) * .88, sp = o.real ? 1.7 * (1 - e * e) + .06 : 1, q = (((rnd(i, 1) + dir * ph * sp) % 1) + 1) % 1, x = L.pos(q), y = s.z * M.neck(x) + e * M.radius(x, s.a), x2 = L.pos(q - dir * max(tail, 1e-5) * sp), y2 = s.z * M.neck(x2) + e * M.radius(x2, s.a);
      g.moveTo(X(x2), Y(y2)); g.lineTo(X(x) + .1, Y(y));
    }
    g.stroke();
    pen.line(g, up, '#8aa9c4', small ? 2 : 3.4); pen.line(g, dn, '#8aa9c4', small ? 2 : 3.4);
    pen.line(g, xs.map((x, i) => [X(x), Y(H[i] + R[i] * .72)]), 'rgba(255,255,255,.55)', small ? 1.4 : 2.6);
    return L;
  };
  /* 관 위에 세운 가는 관. lv 는 넓은 관의 가운데에서 잰 물의 높이(cm) */
  const stand = (g, m, G, s, x, lv, o = {}) => {
    const {k, X, Y} = G, b = s.z * M.neck(x) + M.radius(x, s.a), r = (o.r || (m.small ? 1.25 : 1)) * k, t = o.top || 46, y = Y(max(b, min(lv, t)));
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(X(x) - r, Y(t), r * 2, Y(b) - Y(t)); g.fillStyle = '#86bbe4'; g.fillRect(X(x) - r, y, r * 2, Y(b) - y + k * .5);
    for (const e of [-1, 1]) pen.line(g, [[X(x) + e * r, Y(t)], [X(x) + e * r, Y(b)]], '#8aa9c4', m.small ? 1.4 : 2.2);
    if (lv > b) pen.line(g, [[X(x) - r + 1, y], [X(x) + r - 1, y]], COL, m.small ? 2.4 : 3.6);
    return y;
  };
  /* 종이로 감싼 관 */
  const sleeve = (g, m, G, s, x, up = 0) => {
    const {k, X, Y} = G, b = s.z * M.neck(x) + M.radius(x, s.a) + 1, q = 1 - ease(up); if (q <= 0) return;
    const w = (m.small ? 3.4 : 3) * k, y = Y(46.6), hh = (Y(b) - y) * q; pen.box(g, X(x) - w, y, w * 2, hh, 4, '#ecdcbf'); pen.box(g, X(x) - w, y, w * .5, hh, 3, 'rgba(255,255,255,.4)'); pen.line(g, [[X(x) + w * .7, y + 3], [X(x) + w * .7, y + hh - 3]], 'rgba(150,115,60,.35)', 1.4);
    if (q > .6) pen.text(g, '?', X(x), y + hh * .4, m.small ? 22 : 38, {w: 700, c: '#8a6420', halo: 0});
  };
  const slowNote = (g, m, t = '5배 느리게 보여 줘요') => { if (!m.small) pen.text(g, t, m.w - 20, m.h - 11, 14, {al: 'right', c: '#4c5965', halo: 0}); };
  /* 지금 장면에서 들어오는 속력. 예상의 답에서는 물을 세웠다가 흘리고, 재기에서는 밸브를 여닫는다 */
  const vNow = m => {
    const {ui, s, t} = m;
    if (still || m.mem.own) return s.v;
    if (ui.open) return s.v * key(t, [[0, 0], [1.2, 0], [3.2, 1], [7.4, 1], [8.8, 0]]);
    if (ui.meter) return key(t, [[0, .15], [.5, .15], [2.6, .4], [5.2, .4], [6.8, .58], [7.6, .58], [9.4, .15]]);
    return s.v;
  };
  const DQ = 800;   // 0.1초에 지나가는 물 0.8 L
  /* 0.1초마다의 자국과 두 원기둥 */
  const slugs = (g, w, h, m) => {
    const {s, small} = m, G = geo(m, {cy: small ? .6 : .62, tall: 46}), {k, X, Y} = G, L = lane(m, G, s.a), dq = DQ / L.V, q0 = L.vol(43), n0 = -floor(q0 / dq), N = floor((1 - q0) / dq), T = (N - n0) * .1 / SLOW, all = T + 1.6, t = still ? T * .62 : m.t % all, q = q0 + (n0 + t / T * (N - n0)) * dq, fade = still ? 1 : min(1, (all - t) / .6), px = small ? 13 : 16;
    lab(g, w, h, m, h + 9);
    pipe(g, m, G, s, {legs: 0, slug: [[q - dq, q, 'rgba(238,128,40,.72)']], ph: (still ? 0 : m.t * SLOW * M.A1 * s.v * 100 / L.V)});
    /* 앞면이 0.1초마다 남긴 자국 */
    const yt = Y(-9.2), b = Y(-12.4); g.save(); g.globalAlpha = fade;
    pen.line(g, [[X(0), b], [X(100), b]], '#b7c2cd', 1.6);
    for (let i = n0; i <= N; i++) { const a = q0 + i * dq, x = L.pos(a); if (a <= q + 1e-9 && x > 0 && x < 100) pen.line(g, [[X(x), yt], [X(x), b]], SPDT, small ? 1.8 : 2.8); }
    const xw = L.pos(q0 + (n0 + 3) * dq), first = q > q0 + (n0 + 4) * dq, neck = q > q0 + dq;
    if (first) { const x = L.pos(q0 + (n0 + 4) * dq); pen.span(g, X(xw), Y(-15), X(x), Y(-15), VIN, small ? 2.2 : 3.4, small ? 4 : 6); pen.text(g, '5 cm', X((xw + x) / 2), Y(-15) + (small ? 13 : 21), px, {w: 600, c: VIN}); }
    if (neck) { const x = L.pos(q0 + dq); pen.span(g, X(43), Y(-15), X(x), Y(-15), SPDT, small ? 2.2 : 3.4, small ? 4 : 6); pen.text(g, '20 cm', X((43 + x) / 2), Y(-15) + (small ? 13 : 21), px, {w: 600, c: SPDT}); }
    g.restore();
    /* 같은 부피의 두 원기둥 */
    const cyl = (cx, r, len, y, on, t1) => { if (on <= 0) return; g.save(); g.globalAlpha = on * fade; const e = r * .32, a = cx - len / 2, z = cx + len / 2; pen.box(g, a, y - r, len, r * 2, 0, '#f3a765'); oval(g, a, y, e, r, '#f3a765'); oval(g, z, y, e, r, '#fbd3ac'); g.strokeStyle = SPDT; g.lineWidth = small ? 1.4 : 2.2; g.beginPath(); g.ellipse(z, y, e, r, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(a, y - r); g.lineTo(z, y - r); g.moveTo(a, y + r); g.lineTo(z, y + r); g.stroke(); g.beginPath(); g.ellipse(a, y, e, r, 0, PI / 2, PI * 1.5); g.stroke(); pen.text(g, t1, cx, G.top + (small ? 9 : 16), px, {w: 600}); g.restore(); };
    const yc = small ? G.top + 47 : G.top + 90; cyl(X(16), M.radius(0, 160) * k, 5 * k, yc, first ? 1 : 0, small ? '160 × 5' : '160 cm² × 5 cm'); cyl(X(54), M.radius(53, 40) * k, 20 * k, yc, neck ? 1 : 0, small ? '40 × 20' : '40 cm² × 20 cm'); if (neck) { g.save(); g.globalAlpha = fade; pen.chip(g, '둘 다 0.8 L', X(35), yc, px, {c: SPDT, W: w}); g.restore(); }
    slowNote(g, m); veil(g, m.A.x0, h);
  };
  /* 물 덩어리의 앞뒤를 누르는 압력 */
  const push = (g, w, h, m) => {
    const {s, small} = m, G = geo(m), {k, X, Y} = G, L = lane(m, G, s.a), dq = 460 / L.V, rate = SLOW * M.A1 * s.v * 100 / L.V, q0 = L.vol(12), q1 = L.vol(84), T = (q1 - q0) / rate, t = still ? T * .47 : m.t % (T + .5), q = q0 + min(t, T) * rate, f = still ? 1 : min(1, t * 3, (T + .5 - t) * 3), xa = L.pos(q), xb = L.pos(q + dq), xc = L.pos(q + dq / 2), pa = M.at(xa, s.a, s.v), pb = M.at(xb, s.a, s.v), u = M.at(xc, s.a, s.v).u;
    lab(g, w, h, m, G.bot + 20);
    pipe(g, m, G, s);
    const lv = Array.from({length: 101}, (_, i) => [X(i), Y(M.cm(M.at(i, s.a, s.v).p))]); for (const x of [5, 12, 19, 26, 31, 36, 41, 47, 53, 59, 65, 70, 75, 81, 88, 95]) stand(g, m, G, s, x, M.cm(M.at(x, s.a, s.v).p), {r: small ? .9 : .7}); pen.line(g, lv, PR, small ? 1.6 : 2.4, [6, 5]);
    pen.chip(g, '압력', X(small ? 22 : 24), Y(small ? 44 : 43.6), small ? 13 : 16, {c: PR, W: w});
    g.save(); g.globalAlpha = f; const S = Array.from({length: 17}, (_, i) => mix(xa, xb, i / 16)), hh = x => M.radius(x, s.a) * .52; pen.area(g, [...S.map(x => [X(x), Y(hh(x))]), ...S.reverse().map(x => [X(x), Y(-hh(x))])], 'rgba(238,128,40,.9)');
    const l = p => p / 4000 * 12 * k, wd = small ? 4 : 8; pen.arrow(g, X(xa) - l(pa.p), Y(0), X(xa), Y(0), PR, wd); pen.arrow(g, X(xb) + l(pb.p), Y(0), X(xb), Y(0), PR, wd);
    const ys = Y(-9.4); pen.arrow(g, X(xc) - u * 5 * k, ys, X(xc) + u * 5 * k, ys, SPD, wd); g.restore();
    if (small) pen.text(g, '속력', X(8), ys, 13, {w: 600, c: SPDT}); else pen.text(g, '덩어리의 속력', X(8), ys, 15, {w: 600, c: SPDT});
    slowNote(g, m); veil(g, m.A.x0, h);
  };
  /* 압력이 한 일의 셈 */
  const workOn = (g, w, h, m) => {
    const {s, small} = m, G = geo(m, {tall: small ? 40 : 46, low: small ? 13.5 : 12}), {k, X, Y} = G, L = lane(m, G, s.a), dq = DQ / L.V, T = 7, t = m.t % T, u = still ? 1 : clamp((t - .7) / 2.6, 0, 1), f = still ? 1 : min(1, (T - t) * 2.5, t * 4 + .2), qa = L.vol(16), qb = L.vol(42), xa = L.pos(qa + u * dq), xb = L.pos(qb + u * dq), r1 = M.radius(16, s.a), r2 = M.radius(50, s.a), q = M.work(s.a, s.v, .8 * u), px = small ? 13 : 16;
    lab(g, w, h, m, G.bot + 20);
    pipe(g, m, G, s, {ph: .3 + u * dq, slug: [[qa + u * dq, qb + u * dq, 'rgba(35,96,196,.24)']]});
    g.save(); g.globalAlpha = f;
    const wd = small ? 4 : 8, y = Y(0); pen.line(g, [[X(xa), Y(r1)], [X(xa), Y(-r1)]], PR, wd * .7); pen.line(g, [[X(xb), Y(r2)], [X(xb), Y(-r2)]], PR, wd * .7);
    pen.arrow(g, X(xa) - 12 * k, y, X(xa) - 2, y, PR, wd); pen.arrow(g, X(xb) + 12 * k * M.press(s.a, s.v) / 4000, y, X(xb) + 2, y, PR, wd);
    const ys = Y(-r1) + (small ? 9 : 16); if (u > .15) { pen.span(g, X(16), ys, X(xa), ys, VIN, small ? 2.2 : 3.4, small ? 4 : 6); pen.span(g, X(42), ys, X(xb), ys, SPDT, small ? 2.2 : 3.4, small ? 4 : 6); }
    if (u > .95) { pen.text(g, '5 cm', X(18.5), ys + (small ? 12 : 20), px, {w: 600, c: VIN}); pen.text(g, '20 cm', X(small ? 47 : 48), ys + (small ? 12 : 20), px, {w: 600, c: SPDT}); }
    g.restore();
    /* 막대 셋 */
    const bx = G.x0, by = G.top, bw = G.x1 - G.x0, bh = Y(r1) - by - (small ? 10 : 30), lw = small ? 132 : 210, rw = small ? 44 : 74, z = (bw - lw - rw) / 3.2, rowh = (bh - (small ? 10 : 24)) / 3, th = min(rowh * .62, small ? 18 : 34);
    card(g, bx, by, bw, bh);
    [['뒤에서 밀어 준 일', 0, q.into, PR], ['앞을 밀어내는 데', q.into - q.out, q.into, '#c78abf'], ['빨라지는 데 남은 몫', 0, q.k2 - q.k1, SPD]].forEach(([n, a, b, c], i) => {
      const y = by + (small ? 5 : 12) + rowh * (i + .5); pen.text(g, n, bx + (small ? 8 : 18), y, px, {al: 'left', halo: 0, w: 600, c: i > 1 ? SPDT : PR});
      pen.box(g, bx + lw, y - th / 2, 3.2 * z, th, 4, '#eef2f6'); if (b - a > .01) pen.box(g, bx + lw + a * z, y - th / 2, (b - a) * z, th, min(4, (b - a) * z / 2), c); pen.text(g, `${i === 1 ? '−' : ''}${num(b - a, 1)} J`, bx + bw - (small ? 7 : 16), y, px, {al: 'right', halo: 0, w: 600, c: i > 1 ? SPDT : PR});
    });
    if (u > 0) for (const e of [q.into - q.out]) pen.line(g, [[bx + lw + e * z, by + rowh * 1.1], [bx + lw + e * z, by + rowh * 2.9]], 'rgba(90,100,115,.5)', 1.6, [4, 4]);
    veil(g, m.A.x0, h);
  };
  /* 물기둥의 높이로 잰 세 몫: 높이 + 압력 + 속력 */
  const stack = (g, m, G, s, x, o = {}) => {
    const {k, X, Y} = G, {small} = m, q = M.at(x, s.a, s.v, s.z), p = M.cm(q.p), all = TOTAL(s.v), r = (small ? 1.7 : 1.5) * k, px = small ? 13 : 15, seg = (a, b, c) => { if (b - a > .02) { g.fillStyle = c; g.fillRect(X(x) - r, Y(b), r * 2, Y(a) - Y(b)); } };
    pen.box(g, X(x) - r - 2, Y(all) - 2, r * 2 + 4, Y(0) - Y(all) + 4, 3, '#fff'); seg(0, q.h, LIFT); seg(q.h, q.h + p, PR); seg(q.h + p, all, SPD);
    if (o.n !== 0) {
      const side = o.side || (x > 70 ? -1 : 1), a = {al: side > 0 ? 'left' : 'right', W: m.w}, cx = X(x) + side * (r + (small ? 5 : 9)), y1 = max(Y(q.h + p + (all - q.h - p) / 2), Y(all) + (small ? 14 : 18)), y2 = Y(q.h + p / 2), y3 = min(Y(q.h / 2), Y(0) + (small ? 2 : 0));
      pen.chip(g, `속력 ${num(all - q.h - p, 1)}`, cx, y1, px, {...a, c: SPDT}); pen.chip(g, `압력 ${num(p, 1)}`, cx, max(y2, y1 + (small ? 25 : 30)), px, {...a, c: PR}); if (q.h > .4) pen.chip(g, `높이 ${num(q.h, 1)}`, cx, y3, px, {...a, c: LIFT});
    }
  };
  const totalLine = (g, m, G, s, o = {}) => {
    const {X, Y} = G, all = TOTAL(s.v), {small} = m;
    pen.line(g, [[X(0), Y(0)], [X(100), Y(0)]], 'rgba(60,75,90,.45)', 1.6, [5, 5]);
    pen.line(g, [[X(0), Y(all)], [X(100), Y(all)]], C.ink, small ? 1.8 : 2.6, [8, 5]); pen.text(g, `합 ${num(all, 1)} cm`, X(o.x ?? 1), Y(all) - (small ? 10 : 15), small ? 13 : 16, {al: 'left', w: 600, c: C.ink});
  };
  /* 높이 차와 속력의 그래프 */
  const plot = (g, m, B, s, v) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 52, r = small ? 10 : 22, t = small ? 26 : 46, b = small ? 34 : 56, X = u => B.x + l + (B.w - l - r) * u / .62, Y = d => B.y + B.h - b - (B.h - t - b) * d / 30, D = u => (M.head(M.speed2(s.a, u)) - M.head(u)) / 100;
    card(g, B.x, B.y, B.w, B.h); pen.text(g, small ? '높이 차 (cm)' : '물 높이의 차 (cm)', B.x + (small ? 6 : 14), B.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: COL}); pen.text(g, '속력 v₁ (m/s)', B.x + B.w - (small ? 6 : 14), B.y + B.h - (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c: VIN});
    for (const d of [10, 20, 30]) { pen.line(g, [[X(0), Y(d)], [X(.62), Y(d)]], '#e8edf2', 1.2); pen.text(g, `${d}`, X(0) - (small ? 4 : 8), Y(d), px, {al: 'right', halo: 0, c: C.soft}); } for (const u of small ? [.2, .4, .6] : [.1, .2, .3, .4, .5, .6]) pen.text(g, `${u}`, X(u), Y(0) + (small ? 9 : 14), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(31)], [X(0), Y(0)], [X(.62), Y(0)]], GREY, 1.8); pen.line(g, Array.from({length: 61}, (_, i) => [X(i / 100), Y(D(i / 100))]), 'rgba(35,96,196,.35)', small ? 2.4 : 4);
    pen.line(g, [[X(0), Y(D(v))], [X(v), Y(D(v))]], COL, small ? 2 : 3, [6, 4]); pen.arrow(g, X(v), Y(D(v)), X(v), Y(0), VIN, small ? 2.6 : 4.4); pen.dot(g, X(v), Y(D(v)), small ? 4.6 : 8, COL);
  };
  const diff = (g, m, G, s, lv1, lv2, t) => { const {X, Y, k} = G, x = X(NECK) - (m.small ? 4 : 3.4) * k, r = 1.4 * k; pen.line(g, [[X(WIDE) + r, Y(lv1)], [x + (m.small ? 3 : 7), Y(lv1)]], COL, m.small ? 1.4 : 2, [5, 4]); pen.span(g, x, Y(lv1), x, Y(lv2), COL, m.small ? 2.4 : 3.6, m.small ? 4 : 6); if (t) pen.chip(g, t, x - (m.small ? 6 : 12), (Y(lv1) + Y(lv2)) / 2, m.small ? 13 : 16, {al: 'right', c: COL, W: m.w}); };

  const neck = {
    k: '좁은 목', nick: '좁은 목',
    s: {a: 40, v: .5, z: 0}, b: {a: 160, v: .5, z: 0}, act: 'a', cols: '1.1fr 1.05fr 1.05fr 1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '좁은 곳의 단면적 A₂', u: 'cm²', min: 40, max: 160, step: 5, x0: 40, c: AREA},
      v: {i: 1, at: [0, 1], n: '들어오는 속력 v₁', u: 'm/s', d: 2, fmt: x => trim(x, 2), min: .2, max: .6, step: .05, x0: 0, c: VIN},
      w: {at: [1, 0], n: '좁은 곳의 속력 v₂', u: 'm/s', d: 2, c: SPD, t: SPDT, f: W2, lo: () => 0, hi: () => 2.5, e: s => `160 × ${tint(VIN, trim(s.v, 2))} ÷ ${tint(AREA, trim(s.a))}`},
      z: {i: 1, at: [1, 1], n: '들어 올린 높이 h', u: 'cm', min: 0, max: 8, step: 1, c: LIFT},
      p: {at: [2, .5], n: '좁은 곳의 압력 P₂', u: 'Pa', c: PR, f: P2, lo: () => 0, hi: () => 4400, e: s => `4000 − ${tint(SPDT, num(M.head(W2(s)) - M.head(s.v)))} − ${tint(LIFT, num(100 * s.z))}`},
      H: {at: [3, .5], n: '좁은 곳의 물기둥', u: 'cm', d: 1, c: COL, f: H2, lo: () => 0, hi: () => 44, e: s => `${tint(PR, num(P2(s)) + ' Pa')} ÷ 100`},
    },
    l: [['a', 'w', '좁을수록 빨라요'], ['v', 'w'], ['w', 'p'], ['z', 'p'], ['p', 'H', '1 cm마다 100 Pa']],
    enter(m) { m.mem.own = 0; m.mem.ph = m.mem.ph || 0; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { const q = m.mem; if (q.L && e) q.ph = (q.ph || 0) + e * SLOW * vNow(m) * 100 * M.A1 / q.L.V; },
    knobs(m) { const {ui, s} = m; if (!ui.k) return []; const G = geo(m), K = []; if (ui.k < 2) K.push({id: 'a', x: G.X(53), y: G.Y(s.z + M.radius(NECK, s.a)), r: m.small ? 24 : 34}); K.push({id: 'z', x: G.X(NECK), y: G.Y(s.z - M.radius(NECK, s.a)) + (m.small ? 12 : 20), r: m.small ? 24 : 34}); return K; },
    pull(m, id, x, y) { const G = geo(m), c = (G.Y0 - y) / G.k; m.mem.own = 1; if (id === 'a') { const r = clamp(c - m.s.z, 3, 7.2); m.set({a: clamp(round(PI * r * r / 5) * 5, 40, 160)}, 'a'); } else m.set({z: clamp(round(c + M.radius(NECK, m.s.a) + (m.small ? 12 : 20) / G.k), 0, 8)}, 'z'); },
    steps: [
      {
        k: '예상', h: '관이 좁아지는 곳에서는<br>물기둥이 얼마나 높을까요?', p: '흐르는 물 위에 가는 관을 세웠어요. 그 자리의 압력이 클수록 물이 높이 올라와요. 가운데 관은 종이로 감싸 두었어요.',
        s: {a: 40, v: .5, z: 0}, show: [], fix: 1, ui: {hide: 1}, ask: ['눌려서 더 높다', '양옆과 똑같다', '오히려 더 낮다'],
        a: {h: '좁은 곳의 물기둥이<br>오히려 낮아요', show: ['H'], ui: {open: 1}, p: ['좁으면 눌릴 것 같지요. 그런데 물이 흐르기 시작하면 가운데만 내려가요.', '물이 멈춰 있을 때는 맞아요. 흐르기 시작하면 가운데만 내려가요.', '맞아요. 멈춰 있을 때는 셋이 같다가, 흐르기 시작하면 가운데만 내려가요.']},
        go: '왜 낮을까요?',
      },
      {
        k: '속력', h: '단면적이 4분의 1이면<br>4배 빠르게 지나가요', p: '물은 줄어들지 않으니 0.1초마다 똑같이 0.8 L가 지나가요. 좁은 곳에서는 길게 늘어나 20 cm를 가요. <b>A₁v₁ = A₂v₂</b>',
        s: {a: 40, v: .5, z: 0}, show: ['w'], lit: ['a', 'v', 'w'], fix: 1, ui: {slug: 1},
      },
      {
        k: '미는 힘', h: '뒤에서 더 세게 밀어야<br>물 덩어리가 빨라져요', p: '자주색 화살표는 덩어리의 앞뒤를 누르는 압력이에요. 관이 좁아지는 동안에는 뒤쪽 화살표가 더 길어요. 앞쪽 압력이 낮으니까 빨라진 거예요.',
        s: {a: 40, v: .5, z: 0}, show: ['w', 'p'], lit: ['w', 'p'], fix: 1, ui: {push: 1},
      },
      {
        k: '일', h: '압력이 한 일이<br>빨라지는 데 쓰여요', p: '뒤에서는 4000 Pa로 0.8 L를 밀어 넣고, 앞에서는 2125 Pa로 0.8 L를 밀어내요. 그 차이가 운동 에너지로 남아요. <b>(P₁ − P₂)ΔV</b>',
        s: {a: 40, v: .5, z: 0}, show: ['w', 'p'], lit: ['w', 'p'], fix: 1, ui: {work: 1},
      },
      {
        k: '세 몫', h: '압력, 속력, 높이를 더하면<br>어디서나 같아요', p: '셋을 모두 물기둥의 높이(cm)로 재서 쌓았어요. 좁은 곳을 8 cm 들어 올리면 높이의 몫만큼 압력이 또 줄어요. 합은 그대로 41.3 cm예요.',
        s: {a: 40, v: .5, z: 8}, act: 'z', b: {a: 40, v: .5, z: 0}, show: ['w', 'p', 'H'], fix: 1, ui: {sum: 1},
      },
      {
        k: '재기', h: '물 높이의 차만 보고<br>속력을 알 수 있어요', p: '밸브를 여닫으면 차이가 속력의 제곱을 따라가요. 12 cm 차이가 나면 v₁은 0.4 m/s예요. 이렇게 흐름을 재는 관을 <b>벤투리관</b>이라고 해요.',
        s: {a: 40, v: .4, z: 0}, act: 'v', b: {a: 40, v: .4, z: 0}, fix: 1, ui: {meter: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.a > 159 ? (s.z ? '굵기가 같으면<br>높이만큼만 압력이 낮아요' : '굵기도 높이도 같으면<br>압력도 같아요') : `${trim(M.A1 / s.a, 2)}배 빨라진 곳은<br>압력이 ${num(M.P1 - P2(s))} Pa 낮아요`), p: '좁은 곳의 윗벽과 아래 받침을 끌어 보세요. 문질러 잃는 에너지가 없다고 셈했어요. <b>P + ½ρv² + ρgh = 일정</b>',
        s: {a: 60, v: .5, z: 0}, b: {a: 160, v: .5, z: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '좁은 곳의 압력은<br>몇 Pa 낮을까요?', p: '물이 0.5 m/s로 들어와 단면적이 절반인 곳을 지나가요. 물의 밀도는 1000 kg/m³이고 높이는 같아요.',
            s: {a: 80, v: .5, z: 0}, b: {a: 80, v: .5, z: 0}, show: [], lit: ['a', 'v'], keep: 1, fix: 1, ui: {hide: 1}, after: {hide: 0, diff: 1}, ask: ['125 Pa', '375 Pa', '500 Pa'], ok: 1,
            yes: '맞았어요. 375 Pa이에요', yp: '속력이 2배인 1 m/s가 돼요. ½ × 1000 × (1² − 0.5²) = 375 Pa이고, 물기둥으로는 3.75 cm예요.',
            why: ['속력의 차를 먼저 구하고 제곱한 값이에요. 제곱한 다음에 빼야 해요.', '', '들어올 때의 운동 에너지를 빼지 않은 값이에요.'],
          },
          {
            h: '좁은 곳의 압력이 2200 Pa이<br>되게 들어 올리세요', p: '물은 0.4 m/s로 들어와 4배 빨라져요. 넓은 곳의 압력은 4000 Pa이에요. 받침의 높이를 정하고 종이를 걷어 보세요.',
            s: {a: 40, v: .4, z: 0}, b: {a: 40, v: .4, z: 0}, act: 'z', show: ['w'], lit: ['z', 'w'], fix: ['a', 'v'], ui: {hide: 1, k: 2, goal: 1, wait: 1}, btn: '종이 걷기', throw: () => 1.8, after: {hide: 0, k: 0, goal: 0, wait: 0, free: 1},
            ok: ({s}) => s.z === 6, yes: '맞았어요. 6 cm예요', yp: '빨라지느라 ½ × 1000 × (1.6² − 0.4²) = 1200 Pa이 줄었어요. 남은 600 Pa은 높이로 줄여야 하니 1000 × 10 × h = 600에서 h = 0.06 m예요.',
            no: ({s}) => `지금은 ${num(P2(s))} Pa이에요. ${s.z < 6 ? '더 들어 올려야 해요.' : '조금 내려야 해요.'}`,
          },
          {
            h: '물을 거꾸로 흘리면<br>좁은 곳의 물기둥은?', p: '같은 관에 같은 양의 물을 오른쪽에서 왼쪽으로 흘려보내요.',
            s: {a: 40, v: .5, z: 0}, b: {a: 40, v: .5, z: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {hide: 1, back: 1}, after: {hide: 0, diff: 1}, ask: ['양옆보다 높아진다', '여전히 낮다', '양옆과 같아진다'], ok: 1,
            yes: '맞았어요. 여전히 낮아요', yp: '식에는 속력의 제곱이 들어 있어서 방향이 바뀌어도 그대로예요. 어느 쪽에서 오든 좁은 곳에 들어갈 때 빨라지고 나올 때 느려져요.',
            why: ['방향이 바뀌어도 좁은 곳에서 빨라지는 것은 같아요.', '', '좁은 곳에서 여전히 4배 빠르게 지나가요. 속력이 다르면 압력도 달라요.'],
          },
          {
            h: '굵기가 같은 긴 관인데 왜<br>물기둥이 점점 낮아질까요?', p: '실제 관에 물을 흘려 보면 이렇게 돼요. 관은 수평이고 새는 곳도 없어요.',
            s: {a: 160, v: .5, z: 0}, b: {a: 160, v: .5, z: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {real: 1}, after: {real: 2}, ask: ['물이 점점 빨라져서', '물이 점점 느려져서', '문지르며 에너지를 잃어서'], ok: 2,
            yes: '맞았어요. 끈적임 때문이에요', yp: '물은 관의 벽과 서로를 문지르며 에너지를 잃어요. 그만큼 압력이 줄어요. 이런 흐름에는 베르누이 방정식을 그대로 쓸 수 없어요.',
            why: ['굵기가 같으면 어디서나 같은 속력으로 지나가요.', '느려지면 뒤에서 오는 물이 쌓여야 해요. 굵기가 같으면 속력도 같아요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m;
      if (ui.slug) return slugs(g, w, h, m);
      if (ui.push) return push(g, w, h, m);
      if (ui.work) return workOn(g, w, h, m);
      const v = vNow(m), q = {...s, v}, px = small ? 13 : 16;
      if (ui.meter) {
        const G = geo(m, {W: small ? .56 : .6}); lab(g, w, h, m, G.bot + 20); const l2 = M.cm(M.press(s.a, v)); g.save(); g.beginPath(); g.rect(0, 0, G.x1, h); g.clip(); pipe(g, m, G, q, {n: small ? 60 : 110}); g.restore();
        stand(g, m, G, q, WIDE, 40); stand(g, m, G, q, NECK, l2); diff(g, m, G, q, 40, l2, `${num(40 - l2)} cm`); const bx = G.x1 + (small ? 4 : 10); plot(g, m, {x: bx, y: G.top + (small ? 0 : 6), w: w - bx - (small ? 5 : 18), h: G.bot - G.top - (small ? 0 : 20)}, s, v); slowNote(g, m); return veil(g, A.x0, h);
      }
      const G = geo(m), {X, Y, k} = G; lab(g, w, h, m, G.bot + 20);
      if (ui.sum || ui.free) {
        pipe(g, m, G, q); const x = ui.free ? 62 : still ? NECK : key(m.t, [[0, 8], [.8, 8], [3.4, NECK], [5.6, NECK], [7.6, 90], [8.4, 90], [9.4, 8]]), tubes = ui.free ? [WIDE, 45, 90] : [];
        if (ui.sum) pen.line(g, Array.from({length: 101}, (_, i) => { const e = M.at(i, s.a, v, s.z); return [X(i), Y(e.h + M.cm(e.p))]; }), 'rgba(160,58,148,.45)', small ? 1.8 : 3);
        totalLine(g, m, G, q, {x: ui.free ? 22 : 1}); for (const e of tubes) { const c = M.at(e, s.a, v, s.z); stand(g, m, G, q, e, c.h + M.cm(c.p)); }
        stack(g, m, G, q, x, {side: ui.sum && x < 70 || ui.free ? 1 : 0});
        if (ui.free) { const c = s.z + H2(s); pen.chip(g, `${num(H2(s), 1)} cm`, X(45) - (small ? 7 : 12), max(Y(c) + (small ? 14 : 20), Y(38)), px, {al: 'right', c: COL, W: w}); for (const K of neck.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'a' ? AREA : LIFT, 'y', m.hot === K.id || m.hold === K.id, small ? 9.5 : 13); }
        slowNote(g, m); return veil(g, A.x0, h);
      }
      if (ui.real) {
        pipe(g, m, G, q, {real: 1, flat: 1, dir: 1}); const lv = x => 40 - (x - 14) * .16;
        if (ui.real > 1) { const u = still ? 1 : key(m.t, [[0, 0], [.4, 0], [2.6, 1], [7, 1], [7.8, 0]]), e = mix(14, 90, u); pen.line(g, [[X(8), Y(40)], [X(96), Y(40)]], 'rgba(60,75,90,.5)', 1.6, [6, 5]); pen.area(g, [[X(14), Y(40)], [X(e), Y(40)], [X(e), Y(lv(e))]], 'rgba(194,58,43,.28)'); if (u > .9) pen.chip(g, small ? '잃은 몫' : '문질러 잃은 몫', X(small ? 72 : 74), Y(40) - (small ? 11 : 17), px, {c: C.red, W: w}); }
        for (const e of [14, 33, 52, 71, 90]) stand(g, m, G, q, e, lv(e)); pen.line(g, [[X(14), Y(lv(14))], [X(90), Y(lv(90))]], 'rgba(35,96,196,.55)', small ? 1.6 : 2.4, [6, 5]); slowNote(g, m); return veil(g, A.x0, h);
      }
      /* 예상, 답, 문제 */
      const dir = ui.back ? -1 : 1; if (ui.back) pipe(g, m, G, q, {dir}); else pipe(g, m, G, q);
      const mid = s.z + M.cm(M.press(s.a, v, s.z)); stand(g, m, G, q, WIDE, 40); stand(g, m, G, q, 90, 40); stand(g, m, G, q, NECK, mid);
      const lift = ui.wait === 0 && ui.goal ? clamp(m.t / .9, 0, 1) : 0;
      if (ui.hide) sleeve(g, m, G, s, NECK, lift);
      const y0 = Y(10.6); pen.arrow(g, X(ui.back ? 32 : 22), y0, X(ui.back ? 32 - 10 : 22 + 10 * v / .5), y0, VIN, small ? 3.4 : 6);
      if (ui.open || ui.diff) {
        const off = v < .03; pen.chip(g, '40 cm', X(WIDE) - (small ? -7 : -14), Y(40) + (small ? 0 : 0), px, {al: 'left', c: COL, W: w}); pen.chip(g, `${num(mid, ui.diff && s.a > 60 ? 2 : 0)} cm`, X(NECK) + (small ? 9 : 16), Y(mid), px, {al: 'left', c: COL, W: w});
        if (ui.open) pen.chip(g, off ? '멈춘 물' : '흐르는 물', X(72), Y(small ? 27 : 24), px + 1, {c: off ? C.soft : SPDT, W: w});
        if (ui.diff) { pen.line(g, [[X(NECK) + 1.4 * k, Y(40)], [X(90) - 1.4 * k, Y(40)]], COL, small ? 1.4 : 2, [5, 4]); pen.span(g, X(74), Y(40), X(74), Y(mid), PR, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, `${num(M.P1 - M.press(s.a, v))} Pa`, X(74), Y(mid) + (small ? 17 : 26), px, {c: PR, W: w}); }
      } else if (!ui.goal) pen.chip(g, '40 cm', X(WIDE) + (small ? 7 : 14), Y(40), px, {al: 'left', c: COL, W: w});
      if (ui.goal) { pen.chip(g, '목표 2200 Pa', X(74), Y(30), px, {c: PR, W: w}); if (lift > .8) pen.chip(g, `${num(P2(s))} Pa`, X(NECK) + (small ? 9 : 16), Y(mid), px, {al: 'left', c: PR, W: w}); pen.chip(g, '4000 Pa', X(WIDE) + (small ? 7 : 14), Y(40), px, {al: 'left', c: PR, W: w}); if (ui.k) for (const K of neck.knobs(m)) pen.knob(g, K.x, K.y, LIFT, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13); pen.chip(g, `${num(s.z)} cm`, X(NECK) + (small ? 26 : 50), Y(-8), px, {al: 'left', c: LIFT, W: w}); }
      slowNote(g, m); veil(g, A.x0, h);
    },
  };
  /*PART2*/
  Flow.add('X16-01', {parts: [neck]});
})();
