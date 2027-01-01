/* X16-02 토리첼리와 사이펀: ① 구멍 난 물통(깊이와 속력, 떨어지는 시간, 같은 곳에 닿는 짝, 줄어드는 물) ② 사이펀(어항의 호스, 관 속의 압력, 약 10 m 의 한계).
   끈적임으로 잃는 에너지는 없다고 본다. 물의 흐름은 느리게 보여 준다. 계산은 X16-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X16_02;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, atan2} = Math, TAU = PI * 2;
  const HOLE = '#8a6100', LVL = C.blue, SPD = C.orange, SPDT = C.orangeT, TIM = '#3f7f86', DIS = C.plum, GREY = '#8b97a2', WATER = '#6aa9dc', PR = C.plum, TOPC = '#5b6fa8', DROP = C.green;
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

  /* ══ 1. 구멍 난 물통 ══ 길이는 cm. 물통의 오른쪽 벽이 x = 0, 바닥이 y = 0 */
  const SLOW = .16, TW = 30;
  const V1 = s => M.out(s.H - s.y), T1 = s => (s.y < s.H ? M.fall(s.y) : 0), R1 = s => M.reach(s.H, s.y);
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 4 : 18), top = A.y0 + (small ? 0 : 2), bot = h - (small ? 4 : 12), low = small ? 25 : 40, k = min((bot - low - top) / 109, (x1 - x0) / 150), Yb = bot - low, Xw = x0 + 37 * k + (x1 - x0 - 150 * k) * .4;
    return {k, x0, x1, top, bot, Yb, Xw, X: c => Xw + c * k, Y: c => Yb - c * k};
  };
  const yard = (g, w, h, m, G) => {
    const {small, A} = m, {Yb} = G, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, Yb, '#dcedf8', '#f4f9f0');
    for (let i = 0; i < 9; i++) { const x = A.x0 + (w - A.x0) * (i + .35) / 9, s = (26 + rnd(i, 1) * 22) * q; pen.dot(g, x, Yb - s * .55, s, 'rgba(164,203,150,.5)'); pen.dot(g, x + s * .9, Yb - s * .3, s * .7, 'rgba(178,213,162,.5)'); }
    pen.fade(g, 0, Yb, w, h - Yb, '#dcc9a6', '#cdb78f'); g.strokeStyle = 'rgba(140,110,65,.25)'; g.lineWidth = 1.2; g.beginPath(); for (let x = A.x0; x < w; x += 74 * q) { g.moveTo(x, Yb); g.lineTo(x, h); } g.stroke();
    /* 물받이와 자 */
    const {X, Y, k} = G; pen.box(g, X(2), Yb - (small ? 2 : 4), 108 * k, small ? 7 : 13, small ? 2 : 4, '#7d93a6'); pen.box(g, X(3), Yb - (small ? 1 : 2), 106 * k, small ? 4 : 8, 2, '#a9d2ee');
    for (let i = 0; i <= 10; i++) pen.line(g, [[X(i * 10), Yb + (small ? 6 : 11)], [X(i * 10), Yb + (small ? (i % 5 ? 9 : 12) : i % 5 ? 16 : 21)]], '#6b5630', i % 5 ? 1.2 : 2); for (const i of [0, 50, 100]) pen.text(g, `${i}${i > 99 ? ' cm' : ''}`, X(i), Yb + (small ? 19 : 31), small ? 13 : 14, {halo: 0, c: '#5d4a28', w: 600});
  };
  /* 물통. H 는 물의 높이. o.c 는 액체의 색 */
  const tank = (g, m, G, H, o = {}) => {
    const {small, t} = m, {X, Y, k} = G, l = X(-TW), W = TW * k, c = o.c || ['#a5d3f1', '#5f9fd3'], ys = Y(H), rip = still ? 0 : (small ? .7 : 1.3);
    pen.box(g, l, Y(107), W, 107 * k, 0, 'rgba(255,255,255,.5)');
    if (H > .3) { const s = g.createLinearGradient(0, ys, 0, G.Yb); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); const P = Array.from({length: 19}, (_, i) => [l + W * i / 18, ys + rip * sin(i * .9 + t * 3.4)]); pen.area(g, [...P, [l + W, G.Yb], [l, G.Yb]], s); pen.line(g, P, 'rgba(255,255,255,.95)', small ? 1.4 : 2.4); }
    for (let i = 10; i <= 100; i += 10) pen.line(g, [[l, Y(i)], [l + (i % 50 ? 2 : 3.4) * k, Y(i)]], 'rgba(35,60,85,.6)', i % 50 ? 1.2 : 2); for (const i of [50, 100]) pen.text(g, `${i}`, l - (small ? 5 : 9), Y(i), small ? 13 : 14, {al: 'right', c: '#4c5965', w: 600});
    for (const x of [l, X(0)]) pen.line(g, [[x, Y(107)], [x, G.Yb]], '#7f9db5', small ? 2 : 3.6); pen.line(g, [[l, G.Yb], [X(0), G.Yb]], '#7f9db5', small ? 3 : 5);
    /* 물을 채우는 꼭지 */
    if (o.tap) { const x = X(-22), y = Y(106.5), r = small ? 2.4 : 5; const lx = l - (small ? 37 : max(46, 12 * k)); pen.line(g, [[lx, G.Yb], [lx, y - r * 2], [x, y - r * 2], [x, y + r]], '#8a96a2', r * 2); g.fillStyle = 'rgba(120,180,224,.85)'; const wob = still ? 0 : sin(t * 13) * .4; g.fillRect(x - r * .62 + wob, y + r, r * 1.24, max(0, ys - y - r)); for (let i = 0; i < 6; i++) { const q = still ? i / 6 : (t * .9 + i / 6) % 1; pen.dot(g, x + sin(i * 2.4 + t * 3) * 3 * k * q, ys + (2 + q * 13) * k, (1 - q) * (small ? 1.7 : 3), 'rgba(255,255,255,.7)'); } }
  };
  const cork = (g, m, G, y, d = 0, a = 1) => { const {X, Y, k} = G, r = m.small ? 3.4 : 6; g.save(); g.globalAlpha = a; pen.box(g, X(d) - r * .4, Y(y) - r, r * 2.2, r * 2, 2, '#b98350'); pen.box(g, X(d) + r * 1.1, Y(y) - r * 1.25, r * .8, r * 2.5, 2, '#93623a'); g.restore(); };
  /* 물줄기. front(초)까지만 나온 모습도 그린다 */
  const jet = (g, m, G, y, H, o = {}) => {
    const u = M.out(H - y), T = M.fall(y), {X, Y} = G, {small} = m; if (H - y <= .2) return;
    const e = min(T, o.front ?? T), P = t => [X(u * t * 100), Y(y - 500 * t * t)], n = 28, wd = o.wd || (small ? 3.6 : 6.6);
    g.save(); g.globalAlpha = o.a ?? 1; pen.line(g, Array.from({length: n + 1}, (_, i) => P(e * i / n)), o.c || WATER, wd, o.dash);
    if (!o.dash) { const gap = .034, ph = ((o.ph ?? (still ? .4 : m.t * SLOW / gap)) % 1 + 1) % 1; for (let i = 0; (i + ph) * gap < e; i++) { const p = P((i + ph) * gap), q = P(max(0, (i + ph) * gap - .008)); pen.line(g, [q, p], 'rgba(255,255,255,.9)', wd * .34); } }
    if (e >= T - 1e-6 && !o.dash) for (let i = 0; i < 5; i++) { const q = still ? .4 : (m.t * 1.7 + i / 5) % 1, d = (i - 2) * 1.7; pen.dot(g, X(u * T * 100 + d * q * 2), G.Yb - (small ? 3 : 6) * sin(q * PI) - 1, (small ? 1.2 : 2.2) * (1 - q * .5), o.c || '#9ccbec'); }
    g.restore(); return P;
  };
  const span = (g, m, G, y, v, x, c, t, side = 1, at = .5) => { const {X, Y} = G; pen.span(g, X(x), Y(y), X(x), Y(v), c, m.small ? 2.2 : 3.4, m.small ? 4 : 6); if (t) pen.chip(g, t, X(x) + side * (m.small ? 6 : 11), mix(Y(y), Y(v), at), m.small ? 13 : 16, {al: side > 0 ? 'left' : 'right', c, W: m.w}); };
  const floorSpan = (g, m, G, R, t, up) => { const {X, Yb} = G, {small} = m, c = DIS; if (R < 2) return; const y = up || Yb - (small ? 9 : 16); pen.span(g, X(0) + 2, y, X(R), y, c, small ? 2.4 : 3.6, small ? 4 : 6); if (t) pen.chip(g, t, X(R) + (small ? 6 : 12), y - (small ? 3 : 4), small ? 13 : 16, {al: 'left', c, W: m.w}); };
  const slow1 = (g, m, t) => { if (!m.small) pen.text(g, t || '물줄기는 약 6배 느리게 보여 줘요', m.w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 3}); };

  /* 떨어지는 공과 견주기 */
  const ballOn = (g, w, h, m) => {
    const G = geo(m), {X, Y, k} = G, {small} = m, px = small ? 13 : 16, L = [80, 50, 20], K = 4.6, T = 7.4, t = still ? 99 : m.t % T, tf = clamp((t - .8) * .2, 0, M.fall(100)), yb = 100 - 500 * tf * tf, xb = 101, f = still ? 1 : min(1, (T - t) * 2.5);
    yard(g, w, h, m, G); tank(g, m, G, 100, {tap: 1}); for (const y of L) jet(g, m, G, y, 100, {a: .38, wd: small ? 2.6 : 4.4});
    pen.line(g, [[X(-TW), Y(100)], [X(xb + 5), Y(100)]], 'rgba(35,96,196,.6)', 1.6, [6, 5]); pen.line(g, [[X(xb), Y(103)], [X(xb), G.Yb]], 'rgba(90,100,112,.35)', small ? 1.4 : 2);
    for (const y of L) { const v = M.out(100 - y), on = yb <= y + .5; pen.line(g, [[X(0), Y(y)], [X(xb), Y(y)]], 'rgba(90,100,112,.35)', 1.3, [4, 5]); pen.arrow(g, X(1), Y(y), X(1 + v * K), Y(y), SPD, small ? 4 : 7); pen.chip(g, `${trim(v, 1)} m/s`, X(2 + v * K) + (small ? 3 : 8), Y(y), px, {al: 'left', c: SPDT, W: w});
      if (on) { g.save(); g.globalAlpha = f; pen.ball(g, X(xb), Y(y), (small ? 4.5 : 8), '#c96a58', .5); pen.arrow(g, X(xb), Y(y), X(xb), Y(y - v * K), C.red, small ? 4 : 7); pen.chip(g, `${trim(v, 1)} m/s`, X(xb) - (small ? 8 : 15), Y(y - v * K * .5), px, {al: 'right', c: C.red, W: w}); g.restore(); } }
    if (yb > 1) pen.ball(g, X(xb), Y(yb), small ? 5.5 : 10, '#d9483b'); if (!small) pen.text(g, '약 5배 느리게 보여 줘요', X(94), Y(100) - 14, 14, {al: 'right', c: '#4c5965', halo: 3}); veil(g, m.A.x0, h);
  };
  /* 위의 물 한 켜가 사라지고 구멍으로 나온다 */
  const swap = (g, w, h, m) => {
    const G = geo(m), {X, Y, k} = G, {small} = m, px = small ? 13 : 16, T = 6.6, t = still ? 3.2 : m.t % T, u = ease((t - .8) / 1.7), fly = max(0, t - 2.5) * .11, th = 6, back = ease((t - T + .7) / .7), H = 100 - th * u * (1 - back), tf = min(fly, M.fall(20)), bl = 100 * M.out(80) * tf, by = 20 - 500 * tf * tf;
    yard(g, w, h, m, G); tank(g, m, G, H); jet(g, m, G, 20, 100, {a: .45, front: .2});
    g.save(); g.globalAlpha = (1 - u) * (t < .4 && !still ? t / .4 : 1); g.fillStyle = SPD; g.fillRect(X(-TW) + 2, Y(100), TW * k - 4, th * k); g.restore(); if (u > .02 && u < 1) for (let i = 0; i < 3; i++) { const q = (u + i / 3) % 1; pen.dot(g, X(-15 + 13 * q), Y(94 - 74 * q), small ? 2 : 3.4, 'rgba(238,128,40,.75)'); }
    const r = 7 * sqrt(u) * k; if (u > .05 && back < .1) { pen.ball(g, X(bl + 3 * u) , Y(max(by, 7)), r, '#f08a34', 1 - back * 10); if (u > .98 && tf < .16) pen.arrow(g, X(bl + 3) + r, Y(by), X(bl + 3) + r + (small ? 26 : 50), Y(by), SPD, small ? 4 : 7); }
    span(g, m, G, 100, 20, 5, HOLE, '80 cm', 1, small ? .82 : .5);
    /* 세 몫을 견주는 막대 */
    const x = X(small ? 33 : 34), y = Y(98), W = min(w - x - (small ? 6 : 22), 90 * k + 60), hh = (small ? 50 : 52) * k, a = small ? 42 : 70, z = (W - a - (small ? 10 : 24)) / 1.55, bh = small ? 17 : 30; card(g, x, y, W, hh);
    [['수면', 1, HOLE, '높이'], ['구멍', u * (1 - back), SPD, '속력']].forEach(([n, q, c, s], i) => { const Yy = y + hh * (.29 + i * .42); pen.text(g, n, x + (small ? 7 : 18), Yy, px, {al: 'left', halo: 0, w: 600}); pen.box(g, x + a, Yy - bh / 2, z * .55, bh, 3, '#cdd6de'); pen.text(g, '대기압', x + a + z * .275, Yy, px, {halo: 0, c: '#46525e'}); if (q > .01) pen.box(g, x + a + z * .55, Yy - bh / 2, z * q, bh, 3, c); if (q > .7) pen.text(g, s, x + a + z * (.55 + q / 2), Yy, px, {halo: 0, w: 600, c: '#fff'}); });
    slow1(g, m); veil(g, m.A.x0, h);
  };
  /* 함께 나온 두 물방울 */
  const race = (g, w, h, m) => {
    const G = geo(m), {X, Y} = G, {small} = m, px = small ? 13 : 16, T = 6.4, t = still ? 99 : m.t % T, tt = clamp((t - .7) * .12, 0, .4), f = still ? 1 : min(1, (T - t) * 2.5);
    yard(g, w, h, m, G); tank(g, m, G, 100, {tap: 1});
    for (const [y, c] of [[80, TIM], [20, SPD]]) { const u = M.out(100 - y), TT = M.fall(y), a = min(tt, TT), P = q => [X(u * q * 100), Y(y - 500 * q * q)]; pen.line(g, Array.from({length: 25}, (_, i) => P(TT * i / 24)), 'rgba(106,169,220,.4)', small ? 2 : 3.4, [5, 5]);
      g.save(); g.globalAlpha = f; for (let i = 0; i * .05 <= a + 1e-6; i++) pen.dot(g, ...P(i * .05), small ? 3.4 : 6, c); pen.ball(g, ...P(a), small ? 6 : 11, c); g.restore();
      const yy = y > 50 ? Y(y) - (small ? 14 : 24) : Y(y) - (small ? 15 : 26); pen.chip(g, `${trim(u)} m/s × ${num(a, 2)}초`, X(small ? (y > 50 ? 44 : 72) : 4), small ? Y(y > 50 ? 84 : 42) : yy, px, {al: 'left', c: y > 50 ? TIM : SPDT, W: w}); }
    if (tt >= .399) { g.save(); g.globalAlpha = f; floorSpan(g, m, G, 80, '80 cm'); g.restore(); }
    slow1(g, m, '약 8배 느리게 보여 줘요. 점은 0.05초마다 찍었어요'); veil(g, m.A.x0, h);
  };
  /* 지름이 물의 높이인 원 */
  const ring = (g, w, h, m) => {
    const G = geo(m), {X, Y, k} = G, {small} = m, y = still ? 80 : key(m.t, [[0, 50], [.9, 50], [2.6, 80], [4.6, 80], [6.8, 20], [8.8, 20], [10.2, 50]]), R = M.reach(100, y), c = R / 2;
    yard(g, w, h, m, G); g.beginPath(); g.arc(X(50), Y(50), 50 * k, 0, 7); g.fillStyle = 'rgba(160,58,148,.07)'; g.fill(); g.strokeStyle = 'rgba(160,58,148,.55)'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([7, 6]); g.stroke(); g.setLineDash([]);
    tank(g, m, G, 100, {tap: 1}); if (abs(y - 50) > 2) jet(g, m, G, 100 - y, 100, {a: .3, wd: small ? 2.4 : 4}); jet(g, m, G, y, 100);
    pen.line(g, [[X(0), Y(y)], [X(50 - c), Y(y)]], 'rgba(160,58,148,.5)', 1.4, [3, 4]); pen.line(g, [[X(50 - c), Y(y)], [X(50 + c), Y(y)]], DIS, small ? 3.4 : 6); for (const e of [-1, 1]) pen.dot(g, X(50 + e * c), Y(y), small ? 3.6 : 6, DIS); pen.dot(g, X(50), Y(50), small ? 2 : 3.4, 'rgba(160,58,148,.6)');
    pen.chip(g, `${num(R)} cm`, X(50), Y(y) - (small ? 14 : 22), small ? 13 : 16, {c: DIS, W: w}); floorSpan(g, m, G, R, `${num(R)} cm`); slow1(g, m); veil(g, m.A.x0, h);
  };
  /* 줄어드는 물. u 는 다 빠지는 시간에서 지난 몫 */
  const drain = (g, w, h, m) => {
    const G = geo(m), {X, Y, k} = G, {small, ui} = m, px = small ? 13 : 16, half = ui.half; let u, f = 1;
    if (half === 1) u = still ? 0 : key(m.t, [[0, 0], [.8, 0], [3.4, 1 / 6], [5.4, 1 / 6], [6.4, 0]]);
    else if (half) { const t = still ? 3 : m.t % 9.4; u = t < .8 ? 0 : t < 3.6 ? (t - .8) / 2.8 * .5 : t < 6 ? .5 : t < 8.4 ? .5 + (t - 6) / 2.4 * .5 : 1 - ease(t - 8.4); }
    else { const t = still ? 5.2 : m.t % 9.4; u = t < .7 ? 0 : t < 6.7 ? (t - .7) / 6 : t < 8.3 ? 1 : 1 - ease((t - 8.3) / 1.1); if (t > 8.3 && !still) f = 1 - ease((t - 8.3) / .5); }
    const d = M.left(80, u), H = 20 + d; yard(g, w, h, m, G); tank(g, m, G, H); jet(g, m, G, 20, H, {ph: still ? .4 : m.t * SLOW / .034});
    if (!half) {
      g.save(); g.globalAlpha = f; for (let i = 0; i <= 5; i++) if (u >= i / 5 - 1e-6) { const z = 20 + M.left(80, i / 5); pen.line(g, [[X(-TW) + 2, Y(z)], [X(0) - 2, Y(z)]], HOLE, small ? 1.6 : 2.6); if (i) pen.text(g, `${11 - 2 * i}`, X(-11), Y(z + (M.left(80, (i - 1) / 5) - M.left(80, i / 5)) / 2), i > 3 && small ? 13 : small ? 14 : i > 4 ? 14 : 20, {w: 700, c: HOLE, halo: 4}); const R = M.reach(z, 20); if (i < 5) { pen.dot(g, X(R), G.Yb - (small ? 9 : 16), small ? 3.6 : 6.4, DIS); } }
      g.restore(); pen.chip(g, `${num(u * 6, 1)}분`, X(60), Y(80), px + 1, {c: C.ink, W: w}); if (!small) pen.text(g, '수면이 내려가는 모습만 60배 빠르게 보여 줘요', w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 3});
    } else {
      pen.chip(g, `${num(u * 6, u * 6 % 1 > .05 && u * 6 % 1 < .95 ? 1 : 0)}분`, X(60), Y(80), px + 2, {c: C.ink, W: w}); span(g, m, G, 20, H, 5, HOLE, half > 1 && abs(u - .5) < .001 ? '20 cm' : u < .001 ? '80 cm' : '');
      pen.line(g, [[X(-TW), Y(100)], [X(0), Y(100)]], 'rgba(138,97,0,.55)', 1.6, [5, 4]); if (!small) pen.text(g, '수면이 내려가는 모습만 60배 빠르게 보여 줘요', w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 3});
    }
    veil(g, m.A.x0, h);
  };

  const hole = {
    k: '물통', nick: '구멍 난 물통',
    s: {y: 50, H: 100}, b: {y: 50, H: 100}, act: 'y', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      y: {i: 1, at: [0, 0], n: '구멍의 높이 y', u: 'cm', min: 5, max: 95, step: 5, x0: 0, c: HOLE},
      H: {i: 1, at: [0, 1], n: '물의 높이 H', u: 'cm', min: 40, max: 100, step: 10, x0: 0, c: LVL},
      v: {at: [1, 0], n: '나오는 속력 v', u: 'm/s', d: 1, c: SPD, t: SPDT, f: V1, lo: () => 0, hi: () => 4.7, e: s => (s.y < s.H ? `√(2 × 10 × ${trim((s.H - s.y) / 100, 2)})` : '구멍이 수면보다 위')},
      t: {at: [1, 1], n: '떨어지는 시간 t', u: '초', d: 2, c: TIM, f: T1, lo: () => 0, hi: () => .48, e: s => (s.y < s.H ? `√(2 × ${tint(HOLE, trim(s.y / 100, 2))} ÷ 10)` : '물이 나오지 않아요')},
      R: {at: [2, .5], n: '닿는 거리 R', u: 'cm', c: DIS, f: R1, lo: () => 0, hi: () => 108, e: s => `${tint(SPDT, num(V1(s), 1) + ' m/s')} × ${tint(TIM, num(T1(s), 2) + '초')}`},
    },
    l: [['y', 'v', '낮을수록 깊어요'], ['H', 'v'], ['y', 't'], ['v', 'R'], ['t', 'R']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.pair) m.ui.wait = 1; },
    knobs(m) { const {ui, s, small} = m; if (!ui.k) return []; const G = geo(m), K = [{id: 'y', x: G.X(0), y: G.Y(s.y), r: small ? 26 : 36}]; if (ui.k < 2) K.push({id: 'H', x: G.X(-TW * .55), y: G.Y(s.H), r: small ? 24 : 34}); return K; },
    pull(m, id, x, y) { const G = geo(m), c = (G.Yb - y) / G.k; m.mem.own = 1; if (m.ui.pair) m.ui.wait = 1; if (id === 'y') m.set({y: clamp(round(c / 5) * 5, 5, 95)}, 'y'); else m.set({H: clamp(round(c / 10) * 10, 40, 100)}, 'H'); },
    steps: [
      {
        k: '예상', h: '어느 구멍에서 나온 물이<br>가장 멀리 갈까요?', p: '물이 100 cm까지 차 있고 꼭지에서 물이 계속 들어와요. 바닥에서 80 cm, 50 cm, 20 cm 높이에 마개가 있어요.',
        s: {y: 50, H: 100}, show: [], fix: 1, ui: {three: 1}, ask: ['위쪽 80 cm', '가운데 50 cm', '아래쪽 20 cm'],
        a: {h: '가운데 구멍이<br>가장 멀리 가요', show: ['R'], ui: {three: 2}, p: ['높아서 오래 날지만 물이 느리게 나와요. 80 cm에 닿아요.', '맞아요. 위쪽과 아래쪽은 똑같이 80 cm에 닿아요. 왜 그럴까요?', '가장 빠르게 나오지만 금세 바닥에 닿아요. 80 cm까지만 가요.']},
        go: '왜 가운데일까요?',
      },
      {
        k: '속력', h: '물은 수면에서 떨어진 공과<br>같은 속력으로 나와요', p: '공이 구멍의 높이를 지날 때의 속력과 물의 속력이 같아요. 방향만 옆으로 바뀐 셈이에요. 속력은 수면에서 잰 깊이만 정해요. <b>v = √(2gh)</b>',
        s: {y: 20, H: 100}, show: ['v'], lit: ['y', 'H', 'v'], fix: 1, ui: {ball: 1},
      },
      {
        k: '바뀜', h: '위에서 사라진 물의 높이가<br>나오는 속력이 돼요', p: '물이 조금 나오면 줄어드는 것은 수면의 물이에요. 수면도 구멍도 대기압과 맞닿아 있어 압력은 서로 지워지고, 높이의 몫이 고스란히 속력의 몫이 돼요.',
        s: {y: 20, H: 100}, show: ['v'], lit: ['v'], fix: 1, ui: {swap: 1},
      },
      {
        k: '시간', h: '아래쪽은 빠르지만<br>먼저 바닥에 닿아요', p: '20 cm 구멍의 물은 2배 빠르고, 80 cm 구멍의 물은 2배 오래 날아요. 곱하면 둘 다 0.8 m예요.',
        s: {y: 20, H: 100}, b: {y: 80, H: 100}, show: ['v', 't', 'R'], fix: 1, ui: {race: 1},
      },
      {
        k: '짝', h: '닿는 거리는<br>원을 가로로 자른 길이예요', p: '지름이 물의 높이인 원을 그리고 구멍 높이에서 잘라 보세요. 가운데가 가장 길고, 위아래로 같은 만큼 떨어진 구멍은 같은 곳에 닿아요. <b>R = 2√(y(H − y))</b>',
        s: {y: 80, H: 100}, show: ['v', 't', 'R'], lit: ['y', 'R'], fix: 1, ui: {ring: 1},
      },
      {
        k: '줄어들기', h: '물이 줄면 물줄기도<br>점점 짧아져요', p: '꼭지를 잠갔어요. 같은 시간마다 금을 그으면 수면은 9 : 7 : 5 : 3 : 1로 덜 내려가요. 속력은 고르게 줄어서 닿는 자리(자주색 점)는 똑같은 간격으로 다가와요.',
        s: {y: 20, H: 100}, act: 'H', show: ['v', 't', 'R'], lit: ['H', 'v', 'R'], fix: 1, ui: {drain: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.y >= s.H ? '구멍이 수면보다 높으면<br>물이 나오지 않아요' : abs(s.y - s.H / 2) < .1 ? `물 높이의 절반에 뚫으면<br>${num(R1(s))} cm로 가장 멀리 가요` : `${num(s.y)} cm에 뚫으면<br>${num(R1(s))} cm까지 가요`), p: '구멍과 수면을 끌어 보세요. 옅은 물줄기는 같은 곳에 닿는 짝이에요. 구멍에서 잃는 에너지는 없다고 보았어요. <b>R = 2√(y(H − y))</b>',
        s: {y: 70, H: 100}, b: {y: 50, H: 100}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 구멍에서 나온 물은<br>몇 cm까지 갈까요?', p: '물의 높이는 50 cm, 구멍은 바닥에서 5 cm 높이에 있어요.',
            s: {y: 5, H: 50}, b: {y: 5, H: 50}, show: [], lit: ['y', 'H'], keep: 1, fix: 1, ui: {q: 1}, after: {q: 2}, then: m => { m.t = 0; }, ask: ['15 cm', '30 cm', '45 cm'], ok: 1,
            yes: '맞았어요. 30 cm예요', yp: '깊이가 45 cm이니 v = √(2 × 10 × 0.45) = 3 m/s예요. 떨어지는 시간은 √(2 × 0.05 ÷ 10) = 0.1초라서 3 × 0.1 = 0.3 m예요.',
            why: ['√(y(H − y))만 구한 값이에요. 앞에 붙는 수를 확인해 보세요.', '', '수면에서 구멍까지의 깊이예요. 깊이로 속력을, 구멍의 높이로 시간을 구해요.'],
          },
          {
            h: '90 cm 구멍과 같은 곳에<br>닿는 구멍을 찾으세요', p: '위쪽 구멍의 물이 빨간 표시에 닿고 있어요. 다른 구멍의 높이를 정하고 마개를 뽑아 보세요.',
            s: {y: 50, H: 100}, b: {y: 50, H: 100}, show: [], lit: ['y'], fix: ['H'], ui: {pair: 1, k: 2, wait: 1}, btn: '마개 뽑기', throw: ({s}) => .4 + M.fall(s.y) / SLOW + .5, after: {pair: 2, k: 0, wait: 0},
            ok: ({s}) => s.y === 10, yes: '맞았어요. 10 cm예요', yp: '위에서 10 cm 떨어진 구멍의 짝은 아래에서 10 cm 떨어진 구멍이에요. 둘 다 2 × √(10 × 90) = 60 cm에 닿아요.',
            no: ({s}) => (s.y === 90 ? '그것은 지금 물이 나오는 구멍이에요. 다른 구멍을 찾아 보세요.' : `${num(R1(s))} cm까지 갔어요. 60 cm에 닿아야 해요.`),
          },
          {
            h: '물 대신 수은을 채우면<br>닿는 거리는 어떻게 될까요?', p: '수은은 물보다 13.6배 무거워요. 점선은 물을 채웠을 때의 물줄기예요.',
            s: {y: 50, H: 100}, b: {y: 50, H: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {hg: 1}, after: {hg: 2}, then: m => { m.t = 0; }, ask: ['훨씬 멀어진다', '똑같다', '훨씬 짧아진다'], ok: 1,
            yes: '맞았어요. 똑같아요', yp: 'ρgh = ½ρv²에서 양쪽의 ρ가 지워져요. 압력이 13.6배 세지만 밀어야 할 질량도 13.6배예요. 무거운 공과 가벼운 공이 같이 떨어지는 것과 같아요.',
            why: ['압력이 13.6배인 것은 맞아요. 그런데 밀려 나오는 수은도 그만큼 무거워요.', '', '무거운 만큼 미는 압력도 커져요.'],
          },
          {
            h: '3분이 지나면 깊이는<br>몇 cm 남을까요?', p: '구멍 위로 80 cm 깊이의 물이 있어요. 꼭지를 잠그고 물을 빼면 구멍 높이까지 다 빠지는 데 6분이 걸려요.',
            s: {y: 20, H: 100}, b: {y: 20, H: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {half: 1}, after: {half: 2}, then: m => { m.t = 0; }, ask: ['40 cm', '20 cm', '10 cm'], ok: 1,
            yes: '맞았어요. 20 cm예요', yp: '속력은 시간에 따라 고르게 줄어서 3분 뒤에는 절반이에요. 깊이는 속력의 제곱에 비례하니 4분의 1인 20 cm가 남아요.',
            why: ['내내 같은 빠르기로 줄어든다고 본 값이에요. 처음에는 더 빨리 빠져요.', '', '속력이 절반일 때의 깊이를 구해 보세요. 8분의 1은 아니에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, t} = m;
      if (ui.ball) return ballOn(g, w, h, m);
      if (ui.swap) return swap(g, w, h, m);
      if (ui.race) return race(g, w, h, m);
      if (ui.ring) return ring(g, w, h, m);
      if (ui.drain || ui.half) return drain(g, w, h, m);
      const G = geo(m), {X, Y, k} = G, px = small ? 13 : 16; yard(g, w, h, m, G);
      if (ui.three) {
        tank(g, m, G, 100, {tap: 1}); const T = 8.6, tt = still ? 5 : t % T, open = ui.three > 1 ? clamp((tt - .8) / .4, 0, 1) : 0, fr = max(0, tt - 1.1) * SLOW, end = still ? 0 : ease((tt - T + .6) / .6);
        for (const y of [80, 50, 20]) { if (ui.three > 1 && open >= 1) jet(g, m, G, y, 100, {front: fr, a: 1 - end}); const wob = ui.three < 2 && !still ? .25 * max(0, sin(t * 2.2 + y)) : 0; if (open < 1 || end > 0) cork(g, m, G, y, wob + (end > 0 ? 0 : open * 7), end > 0 ? end : 1 - open); if (ui.three < 2) pen.chip(g, `${y} cm`, X(6) + (small ? 4 : 8), Y(y), px, {al: 'left', c: HOLE, W: w}); }
        if (ui.three > 1 && fr > .33 && end < .1) for (const [R, n, c] of [[80, '80 cm', DIS], [100, '100 cm', DIS]]) { const y = Y(R > 90 ? 40 : 56); pen.line(g, [[X(R), y + (small ? 6 : 10)], [X(R), G.Yb]], c, small ? 1.4 : 2, [4, 4]); pen.chip(g, n, X(R) - (small ? (R < 90 ? 8 : -4) : 0), y - (small ? 4 : 6), px, {c, W: w}); }
        slow1(g, m); return veil(g, m.A.x0, h);
      }
      if (ui.q) {
        tank(g, m, G, s.H, {}); if (ui.q > 1) { const e = still ? 9 : max(0, (t % 7) - .6) * SLOW; jet(g, m, G, s.y, s.H, {front: e}); if (e > .1) floorSpan(g, m, G, R1(s), '30 cm', Y(small ? 14 : 11)); } else cork(g, m, G, s.y, still ? 0 : .3 * max(0, sin(t * 2.2)));
        span(g, m, G, s.H, s.y, 5, LVL, '45 cm', 1, small ? .3 : .5); pen.chip(g, '5 cm', X(-TW / 2), Y(s.y), px, {c: HOLE, W: w}); if (ui.q < 2) for (let i = 0; i < 8; i++) { const q = still ? i / 8 : (t * .22 + i / 8) % 1; pen.dot(g, X(-27 + rnd(i, 3) * 24), Y(4 + q * 45), (small ? 1.2 : 2.2) * (.5 + q * .5), 'rgba(255,255,255,.7)'); } slow1(g, m); return veil(g, m.A.x0, h);
      }
      if (ui.hg) {
        tank(g, m, G, 100, {c: ['#d3d9df', '#8c97a3']}); const u = ui.hg > 1 ? (still ? 9 : max(0, (t % 7.4) - .8) * SLOW) : 0; jet(g, m, G, 50, 100, {dash: [7, 6], c: 'rgba(35,96,196,.75)', wd: small ? 2 : 3}); if (u > 0) jet(g, m, G, 50, 100, {front: u, c: '#8c97a3'}); else cork(g, m, G, 50, still ? 0 : .3 * max(0, sin(t * 2.2)));
        pen.text(g, '수은', X(-TW / 2), Y(24), small ? 14 : 20, {w: 700, halo: 0, c: '#3b4650'}); pen.chip(g, '물이었을 때', X(small ? 52 : 50), Y(58), px, {c: C.blue, W: w}); if (u > M.fall(50)) floorSpan(g, m, G, 100, small ? '' : '100 cm'); slow1(g, m); return veil(g, m.A.x0, h);
      }
      if (ui.pair) {
        tank(g, m, G, 100, {tap: 1}); jet(g, m, G, 90, 100); const go = ui.wait === 0, u = still && go ? 9 : go ? max(0, t - .4) * SLOW : 0; pen.dot(g, X(60), G.Yb - 1, small ? 5 : 9, 'rgba(194,58,43,.35)'); pen.dot(g, X(60), G.Yb - 1, small ? 3 : 5, C.red); pen.chip(g, '60 cm', X(60) + (small ? 9 : 16), G.Yb - (small ? 13 : 24), px, {al: 'left', c: C.red, W: w}); pen.chip(g, '90 cm', X(small ? 9 : 8), Y(small ? 99 : 98), px, {al: 'left', c: HOLE, W: w});
        if (ui.pair > 1) { const e = still ? 9 : (t % 6) * SLOW; jet(g, m, G, s.y, 100, {front: e}); } else if (go) jet(g, m, G, s.y, 100, {front: u}); else if (s.y !== 90) cork(g, m, G, s.y);
        if (ui.k) { const K = hole.knobs(m)[0]; if (!go) pen.chip(g, `${num(s.y)} cm`, X(0) + (small ? 18 : 30), Y(s.y) + (s.y > 80 ? (small ? 22 : 34) : 0), px, {al: 'left', c: HOLE, W: w}); pen.knob(g, K.x, K.y, HOLE, 'y', m.hot === 'y' || m.hold === 'y', small ? 10 : 13); } slow1(g, m); return veil(g, m.A.x0, h);
      }
      /* 바꿔 보기 */
      tank(g, m, G, s.H, {tap: 1}); const mate = s.H - s.y; if (mate > 3 && abs(mate - s.y) > 2) { jet(g, m, G, mate, s.H, {a: .35, wd: small ? 2.4 : 4}); pen.text(g, `${num(mate)}`, X(-3), Y(mate), px, {al: 'right', w: 600, c: 'rgba(138,97,0,.8)', halo: 3}); }
      if (s.y < s.H) { jet(g, m, G, s.y, s.H); floorSpan(g, m, G, R1(s), `${num(R1(s))} cm`); if (s.H - s.y > 6) span(g, m, G, s.H, s.y, 6, SPDT, `깊이 ${num(s.H - s.y)} cm`); }
      for (const K of hole.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'y' ? HOLE : LVL, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13); slow1(g, m); veil(g, m.A.x0, h);
    },
  };
  /* ══ 2. 사이펀 ══ 길이는 m. 물을 대는 쪽의 수면이 y = 0. 관은 (xi, yi)에서 올라가 높이 u 를 넘어 (xo, yo)로 내려간다 */
  const V2 = s => M.speed(s.h, s.u), PT = s => M.top(s.h, s.u), Q2 = s => M.litre(s.h, s.u), CUT = M.P0 / M.RHOG - M.PV / M.RHOG;
  const bend = (xi, yi, xo, yo, u, rc) => {
    const r = min(rc, abs(xo - xi) / 2), d = xo > xi ? 1 : -1, P = [], seg = (a, b, n) => { for (let i = 0; i < n; i++) P.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); }, arc = (cx, a0, a1) => { for (let i = 0; i < 12; i++) { const a = mix(a0, a1, i / 12); P.push([cx + d * r * cos(a), u - r + r * sin(a)]); } };
    seg([xi, yi], [xi, u - r], 14); arc(xi + d * r, PI, PI / 2); if (abs(xo - xi) > 2 * r + 1e-6) seg([xi + d * r, u], [xo - d * r, u], 8); arc(xo - d * r, PI / 2, 0); seg([xo, u - r], [xo, yo], 16); P.push([xo, yo]);
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return {P, S, L: S[S.length - 1]};
  };
  const on = (B, s) => { const {P, S} = B; s = clamp(s, 0, B.L); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [mix(P[i - 1][0], P[i][0], k), mix(P[i - 1][1], P[i][1], k)]; };
  const pcol = p => blend('#f4eef5', '#a03a94', p / 112);
  /* 관. o.fill 물이 든 구간들 [처음, 끝], o.col(y) 압력의 색, v 알갱이의 속력, o.gap 알갱이의 간격(m) */
  const hose = (g, m, G, B, wd, o = {}) => {
    const {X, Y} = G, {small} = m, F = o.fill || [[0, B.L]], pts = (a, b) => { const L = [on(B, a)]; for (let i = 0; i < B.S.length; i++) if (B.S[i] > a && B.S[i] < b) L.push(B.P[i]); L.push(on(B, b)); return L.map(p => [X(p[0]), Y(p[1])]); }, st = (p, c, w) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.stroke(); }, all = pts(0, B.L);
    st(all, '#7f9db5', wd + (small ? 2.6 : 4.4)); st(all, '#f3f8fc', wd);
    g.save(); g.globalAlpha *= o.a ?? 1;
    for (const [a, b] of F) if (b - a > 1e-4) { if (o.col) { const n = 40; for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, min(1, (i + 1.15) / n)); st(pts(p, q), o.col((on(B, p)[1] + on(B, q)[1]) / 2), wd); } } else st(pts(a, b), o.c || WATER, wd); }
    const gap = o.gap || .06, ph = o.ph ?? (m.mem.ph || 0), tr = clamp(abs(o.v || 0) * (o.tr || .012), 0, gap * .7) * Math.sign(o.v || 1); g.strokeStyle = o.dot || 'rgba(255,255,255,.95)'; g.lineWidth = max(1.6, wd * .26); g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < B.L / gap + 1; i++) { const s = (((i * gap + ph) % B.L) + B.L) % B.L, e = i % 2 ? .22 : -.22; if (!F.some(([a, b]) => s >= a && s <= b)) continue; const p = on(B, s), q = on(B, s - tr), n = on(B, s + .002), dx = n[0] - p[0], dy = n[1] - p[1], l = hypot(dx, dy) || 1, ox = -dy / l * e * wd, oy = -dx / l * e * wd; g.moveTo(X(q[0]) + ox, Y(q[1]) + oy); g.lineTo(X(p[0]) + ox + .1, Y(p[1]) + oy); }
    g.stroke(); g.restore();
  };
  const stream = (g, m, x, y0, y1, wd, k = 1) => { if (k < .02 || y1 <= y0) return; const w = wd * (.45 + .4 * k), t = still ? 0 : m.t, P = Array.from({length: 9}, (_, i) => { const u = i / 8, q = w * (1 - .35 * u) / 2 + (i ? .5 * sin(t * 15 + i * 1.7) : 0); return [q, mix(y0, y1, u)]; }); pen.area(g, [...P.map(([q, y]) => [x - q, y]), ...P.reverse().map(([q, y]) => [x + q, y])], 'rgba(106,169,220,.92)'); pen.line(g, [[x - w * .12, y0 + 2], [x - w * .1, y1 - 2]], 'rgba(255,255,255,.7)', max(1, w * .18)); for (let i = 0; i < 4; i++) { const q = still ? .4 : (t * 2 + i / 4) % 1; pen.dot(g, x + (i - 1.5) * wd * .5 * (1 + q), y1 - wd * .7 * sin(q * PI), wd * .13, 'rgba(200,228,246,.95)'); } };

  /* ── 어항 ── */
  const geoA = (m, o = {}) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 4 : 18), top = A.y0 + (small ? 0 : 6), z = min((h - top) / (o.span || 1.33), (x1 - x0) / (o.wide || 1.62)), Xw = x0 + (o.l || .74) * z + (x1 - x0 - (o.wide || 1.62) * z) * .4; return {z, x0, x1, Xw, X: c => Xw + c * z, Y: c => top + ((o.top || .5) - c) * z}; };
  const roomA = (g, w, h, m, yf) => { const {A, small} = m; pen.fade(g, 0, 0, w, h, '#f7f0e4', '#f2e7d6'); const q = small ? .5 : 1, x = w - 150 * q; pen.box(g, x, (small ? 14 : 84), 112 * q, 84 * q, 4, '#d9c4a0'); pen.box(g, x + 6 * q, (small ? 14 : 84) + 6 * q, 100 * q, 72 * q, 2, '#cfe4f2'); pen.dot(g, x + 74 * q, (small ? 14 : 84) + 26 * q, 9 * q, '#f7d779'); pen.area(g, [[x + 6 * q, (small ? 14 : 84) + 78 * q], [x + 40 * q, (small ? 14 : 84) + 40 * q], [x + 66 * q, (small ? 14 : 84) + 62 * q], [x + 84 * q, (small ? 14 : 84) + 46 * q], [x + 106 * q, (small ? 14 : 84) + 78 * q]], '#9cc79c'); pen.fade(g, 0, yf, w, h - yf, '#cda97a', '#bd9564'); pen.box(g, 0, yf - 5 * q, w, 5 * q, 0, '#e6d3b3'); };
  const fish = (g, x, y, s, d, c) => { g.save(); g.translate(x, y); g.scale(d * s, s); pen.area(g, [[-.8, 0], [-1.45, -.45], [-1.3, 0], [-1.45, .45]], c); oval(g, 0, 0, .95, .5, c); oval(g, .1, .1, .6, .22, 'rgba(255,255,255,.35)'); pen.dot(g, .55, -.1, .13, '#fff'); pen.dot(g, .59, -.1, .07, '#23303b'); g.restore(); };
  /* 유리 상자: 왼쪽 l, 오른쪽 r, 바닥 b, 높이 hh, 물 깊이 d (m) */
  const glass = (g, m, G, l, r, b, hh, d, o = {}) => {
    const {X, Y, z} = G, {small, t} = m, a = X(l), W = (r - l) * z, ys = Y(b + d), yb = Y(b), rip = still ? 0 : small ? .6 : 1.1; pen.box(g, a, Y(b + hh), W, hh * z, 2, 'rgba(255,255,255,.42)'); const s = g.createLinearGradient(0, ys, 0, yb); s.addColorStop(0, o.c ? o.c[0] : '#abd8f3'); s.addColorStop(1, o.c ? o.c[1] : '#70afde'); const P = Array.from({length: 17}, (_, i) => [a + W * i / 16, ys + rip * sin(i + t * 3)]);
    pen.area(g, [...P, [a + W, yb], [a, yb]], s); if (o.sand !== 0) pen.area(g, [[a, yb], [a, yb - .03 * z], ...Array.from({length: 9}, (_, i) => [a + W * i / 8, yb - (.03 + .008 * sin(i * 2)) * z]), [a + W, yb]], '#dcc38f');
    if (o.life) { for (const [q, n, l2] of [[.12, 3, .16], [.2, 2, .11]]) for (let i = 0; i < n; i++) { const x = a + W * q + i * .022 * z, sw = still ? 0 : sin(t * 1.6 + i) * .012 * z; g.beginPath(); g.moveTo(x, yb - .025 * z); g.quadraticCurveTo(x + sw, yb - l2 * .6 * z, x + sw * 2, yb - (l2 + i * .012) * z); g.strokeStyle = i % 2 ? '#5fa35a' : '#7cb96f'; g.lineWidth = .012 * z; g.lineCap = 'round'; g.stroke(); }
      [[.36, .16, '#f08a34', .5], [.5, .1, '#e2574a', .37]].forEach(([q, y, c, sp], i) => { const p = still ? .3 + i : t * sp + i * 2, dx = sin(p) * W * .17; fish(g, a + W * q + dx, yb - (y + .01 * sin(p * 2.3)) * z, .034 * z, cos(p) > 0 ? 1 : -1, c); }); }
    pen.line(g, P, 'rgba(255,255,255,.95)', small ? 1.3 : 2.2); g.strokeStyle = '#8fb0c6'; g.lineWidth = small ? 2 : 3.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(a, Y(b + hh)); g.lineTo(a, yb); g.lineTo(a + W, yb); g.lineTo(a + W, Y(b + hh)); g.stroke();
  };
  const table = (g, G, l, r, y, yf) => { const {X, Y, z} = G; for (const x of [l + .05, r - .09]) pen.box(g, X(x), Y(y), .04 * z, yf - Y(y), 2, '#9a6f41'); pen.box(g, X(l), Y(y), (r - l) * z, .035 * z, 3, '#b98650'); };
  const pail = (g, m, G, x, wd, b, hh, d) => { const {X, Y, z} = G, a = X(x - wd / 2), W = wd * z, k = .016 * z; pen.area(g, [[a, Y(b + hh)], [a + W, Y(b + hh)], [a + W - k, Y(b)], [a + k, Y(b)]], 'rgba(214,228,238,.75)'); const e = k * (1 - d / hh); if (d > .002) pen.area(g, [[a + e, Y(b + d)], [a + W - e, Y(b + d)], [a + W - k, Y(b)], [a + k, Y(b)]], '#86bde6'); pen.line(g, [[a, Y(b + hh)], [a + k, Y(b)], [a + W - k, Y(b)], [a + W, Y(b + hh)]], '#7f95a8', m.small ? 1.8 : 3); };
  /* 지금 장면의 어항 호스: 꼭대기 u, 출구 h, 물의 앞쪽 끝 */
  const scA = m => {
    const {ui, s, t} = m, o = {u: s.u, h: s.h, v: V2(s), run: 1};
    if (still || m.mem.own) return o;
    if (ui.tank > 1) o.u = key(t, [[0, .2], [1.4, .2], [3, .4], [7.2, .4], [8.6, .2]]);
    if (ui.low) { o.h = key(t, [[0, 0], [1, 0], [3.8, .45], [7.6, .45], [8.8, 0]]); o.v = M.speed(o.h); }
    return o;
  };
  const DEEP = .2, FLOOR = -.8;
  const tankOn = (g, w, h, m) => {
    const {ui, small, t} = m, G = geoA(m), {X, Y, z} = G, px = small ? 13 : 16, yf = Y(FLOOR), o = scA(m), wd = small ? 7 : 13, B = bend(-.12, -DEEP, .12, -o.h, o.u, .12); roomA(g, w, h, m, yf); table(g, G, -.72, .03, -.335, yf);
    let F = null, a = 1, st = 1;
    if (ui.go) { const T = 9.4, q = still ? 6 : t % T, s0 = DEEP, sA = B.L - o.h + .05, f = q < 1 ? s0 : q < 3.7 ? s0 + (sA - s0) * (floor((q - 1) / .9) + ease(((q - 1) % .9) / .45)) / 3 : sA + (B.L - sA) * min(1, ((q - 3.7) / .7) ** 2); st = q > 4.4 && q < 8.6 ? 1 : 0; a = q > 8.6 ? 1 - (q - 8.6) / .8 : 1; F = [[0, q > 8.6 ? B.L : f]]; m.mem.pump = q > 1 && q < 3.7 ? sin(((q - 1) % .9) / .9 * PI) : 0; if (q > 8.6) { hose(g, m, G, B, wd, {fill: [[0, s0]], v: 0}); } }
    pail(g, m, G, .12, .24, FLOOR, .2, .09); stream(g, m, X(.12), Y(-o.h), Y(FLOOR + .09), wd, ui.go ? st : min(1, o.v / 3)); if (ui.go && F && a < 1) { g.save(); hose(g, m, G, B, wd, {fill: [[0, DEEP]], v: 0}); g.restore(); } else hose(g, m, G, B, wd, {fill: F, v: ui.go ? 3 * st : o.v, gap: small ? .075 : .06});
    glass(g, m, G, -.68, 0, -.3, .36, .3, {life: 1}); /* 어항 속의 호스는 물 너머로 비쳐 보인다 */ g.save(); g.globalAlpha = .55; g.beginPath(); g.rect(X(-.68), Y(0), .68 * z, .3 * z); g.clip(); hose(g, m, G, B, wd, {fill: a < 1 ? [[0, DEEP]] : F, v: ui.go ? 3 * st : o.v, gap: small ? .075 : .06}); g.restore();
    if (ui.go) { const p = m.mem.pump || 0, y = Y(-.27), W = (small ? 13 : 24) * (1 - .3 * p), H = (small ? 15 : 28); oval(g, X(.12), y, W, H, '#c96a4e'); oval(g, X(.12) - W * .3, y - H * .2, W * .28, H * .45, 'rgba(255,255,255,.35)'); if (p > .05) for (const e of [-1, 1]) pen.arrow(g, X(.12) + e * (W + (small ? 20 : 38)), y, X(.12) + e * (W + 3), y, C.soft, small ? 3 : 5); const q = still ? 6 : t % 9.4; pen.chip(g, q < 1 ? '공기가 차 있어요' : q < 3.7 ? '펌프로 끌어올려요' : q < 8.6 ? '저절로 흘러요' : '공기가 차 있어요', X(small ? .42 : .52), Y(small ? .31 : .28), px, {c: q > 3.7 && q < 8.6 ? SPDT : C.soft, W: w}); pen.line(g, [[X(0), Y(0)], [X(.34), Y(0)]], LVL, 1.6, [6, 5]); if (!small || 1) pen.text(g, '수면의 높이', X(.35) , Y(0), px, {al: 'left', c: LVL, w: 600}); }
    else {
      pen.line(g, [[X(0), Y(0)], [X(.34), Y(0)]], LVL, 1.6, [6, 5]); if (o.h > .02) { pen.span(g, X(.28), Y(0), X(.28), Y(-o.h), DROP, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, `${num(o.h, 2)} m`, X(.28) + (small ? 7 : 13), Y(-o.h / 2), px, {al: 'left', c: DROP, W: w}); }
      if (ui.tank) { pen.span(g, X(-.2), Y(0), X(-.2), Y(o.u), TOPC, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, `${num(o.u, 2)} m`, X(-.2) - (small ? 7 : 13), Y(o.u / 2 + .03), px, {al: 'right', c: TOPC, W: w}); }
      if (ui.tank !== 1) pen.chip(g, `${num(o.v, 1)} m/s`, X(.28) - (small ? 0 : 4), Y(-.56), px + 1, {al: 'left', c: SPDT, W: w});
    }
    if (!small) pen.text(g, '물의 흐름은 약 8배 느리게 보여 줘요', w - 20, h - 11, 14, {al: 'right', c: '#5d4526', halo: 0}); veil(g, m.A.x0, h, '249,247,243');
  };
  /* 두 물통: 한쪽을 들어 올렸다 내린다. 차이는 다 같아질 때까지 √차이의 빠르기로 줄어든다 */
  const duo = t => {
    const E = .24, T = 11.4, q = still ? 2.6 : t % T, up = q < .6 ? 0 : q < 1.4 ? ease((q - .6) / .8) : q < 6 ? 1 : q < 6.8 ? 1 - ease((q - 6) / .8) : 0;
    const go = q < 1.4 ? E : M.level(E, 3.2, q - 1.4), bk = q < 6.8 ? E : M.level(E, 3.2, q - 6.8); const z1 = q < 6 ? .2 - (E - go) / 2 : .08 + (E - bk) / 2, d = q < 6 ? up * E - 2 * (.2 - z1) : up * E + 2 * z1 - .4;
    return {e: up * E, z1, z2: .4 - z1, d, v: q >= 1.4 && q < 4.6 ? sqrt(20 * go) : q >= 6.8 && q < 10 ? -sqrt(20 * bk) : 0};
  };
  const two = (g, w, h, m) => {
    const {small} = m, G = geoA(m, {span: 1.02, wide: 1.4, l: .7, top: .8}), {X, Y, z} = G, px = small ? 13 : 16, yf = Y(-.14), D = duo(m.t), wd = small ? 7 : 13; roomA(g, w, h, m, yf + 60); pen.box(g, X(-.76), Y(0), 1.52 * z, .05 * z, 4, '#b98650'); pen.box(g, X(-.76), Y(-.05), 1.52 * z, h, 0, '#c79a63');
    if (D.e > .003) { pen.box(g, X(-.64), Y(D.e), .52 * z, D.e * z, 2, '#d9b27c'); for (let i = 1; i < 3; i++) pen.line(g, [[X(-.64), Y(D.e * i / 3)], [X(-.12), Y(D.e * i / 3)]], 'rgba(150,105,50,.4)', 1.4); }
    const B = bend(-.17, D.e + .035, .17, .035, .72, .1), inner = f => { g.save(); g.beginPath(); g.rect(X(-.66), Y(D.e + D.z1), .56 * z, D.z1 * z); g.rect(X(.1), Y(D.z2), .56 * z, D.z2 * z); g.clip(); g.globalAlpha = .55; f(); g.restore(); }, draw = () => hose(g, m, G, B, wd, {v: D.v, gap: small ? .08 : .065, tr: .014}); draw(); glass(g, m, G, -.66, -.1, D.e, .38, D.z1, {}); glass(g, m, G, .1, .66, 0, .38, D.z2, {}); inner(draw);
    const y1 = Y(D.e + D.z1), y2 = Y(D.z2), xs = X(0); pen.line(g, [[X(-.1), y1], [X(.09), y1]], LVL, 1.6, [5, 4]); pen.line(g, [[X(-.09), y2], [X(.1), y2]], LVL, 1.6, [5, 4]); if (abs(D.d) > .012) pen.span(g, xs, y1, xs, y2, DROP, small ? 2.4 : 3.6, small ? 4 : 6);
    const stop = abs(D.d) < .004; pen.chip(g, stop ? '멈췄어요' : `차이 ${num(abs(D.d), 2)} m`, X(0), Y(.72) + (small ? 26 : 44), px, {c: stop ? C.soft : DROP, W: w}); if (abs(D.v) > .1) pen.arrow(g, X(0) - Math.sign(D.v) * (small ? 24 : 46), Y(.72) - (small ? 12 : 22), X(0) + Math.sign(D.v) * (small ? 24 : 46), Y(.72) - (small ? 12 : 22), SPD, small ? 3.4 : 6); if (!small) pen.text(g, '물이 옮겨 가는 시간은 줄여서 보여 줘요', X(0), Y(-.1), 14, {c: '#4a3415', halo: 0}); veil(g, m.A.x0, h, '249,247,243');
  };
  /* 안지름이 1배, 2배인 호스 */
  const pair2 = (g, w, h, m, done) => {
    const {small, t} = m, G = geoA(m, {wide: 1.8, span: 1.45}), {X, Y, z} = G, px = small ? 13 : 16, yf = Y(FLOOR), T = 7.4, q = still ? 5 : t % T, u = still ? .9 : clamp((q - .6) / 4.6, 0, 1) * (1 - ease((q - T + .7) / .7)); roomA(g, w, h, m, yf); table(g, G, -.72, .03, -.335, yf);
    [[-.1, .13, 1, small ? 5 : 9, 1], [-.24, .54, 4, small ? 10 : 18, done ? 1 : 0]].forEach(([xi, xo, k, wd, go], i) => { const B = bend(xi, -DEEP, xo, -.45, i ? .34 : .2, .12), d = go ? .26 * u * k / 4 : 0; pail(g, m, G, xo, .22, FLOOR, .28, d); if (go) stream(g, m, X(xo), Y(-.45), Y(FLOOR + max(d, .004)), wd, 1); hose(g, m, G, B, wd, {v: go * 3, gap: small ? .075 : .06, ph: go ? null : 0}); g.save(); if (!go) { pen.box(g, X(xo) - wd * .5 - (small ? 5 : 9), Y(-.4), wd + (small ? 10 : 18), small ? 6 : 10, 2, '#c23a2b'); } g.restore(); const end = done && u > .97; pen.text(g, end ? (i ? '물 4배' : '물 1배') : i ? '안지름 2배' : '안지름 1배', X(xo), (Y(FLOOR) + h) / 2 + 1, px, {c: '#4a3415', halo: 0, w: 600}); });
    glass(g, m, G, -.68, 0, -.3, .36, .3, {life: 1}); g.save(); g.globalAlpha = .5; g.beginPath(); g.rect(X(-.68), Y(0), .68 * z, .3 * z); g.clip(); hose(g, m, G, bend(-.24, -DEEP, .54, -.45, .34, .12), small ? 10 : 18, {v: done * 3, gap: small ? .075 : .06, ph: done ? null : 0}); hose(g, m, G, bend(-.1, -DEEP, .13, -.45, .2, .12), small ? 5 : 9, {v: 3, gap: small ? .075 : .06}); g.restore(); if (!small) pen.text(g, '물의 흐름은 약 8배 느리게 보여 줘요', w - 20, h - 18, 14, {al: 'right', c: '#4a3415', halo: 0}); veil(g, m.A.x0, h, '249,247,243');
  };

  /* ── 높은 받침대를 넘는 관 ── */
  const XI = 5.5, XO = 10.6;
  const geoT = (m, W = 1) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 2 : 6), top = A.y0 + (small ? 2 : 4), ww = (w - x0) * W, z = min((h - top) / 15.2, ww / 15.4), off = x0 + (ww - 15.4 * z) / 2, y0 = top + 11 * z; return {z, x0, top, xe: x0 + ww, X: c => off + c * z, Y: c => y0 - c * z}; };
  const field = (g, w, h, m, G, u) => {
    const {X, Y, z} = G, {small, t, A} = m; pen.fade(g, 0, 0, w, h, '#d3e8f8', '#f5faf4'); for (let i = 0; i < 6; i++) { const x = A.x0 + (w - A.x0) * (i + .5) / 6; oval(g, x, Y(-.4), 5.5 * z, (2.2 + rnd(i, 4)) * z, 'rgba(168,205,170,.45)'); }
    const L = A.x0 - 40, R = w + 40; pen.area(g, [[L, Y(.1)], [X(1.8), Y(.1)], [X(2.6), Y(-1.7)], [X(6.1), Y(-1.7)], [X(6.4), Y(.1)], [X(9.3), Y(.1)], [X(9.9), Y(-4)], [X(14.6), Y(-4)], [X(15), Y(-3.3)], [R, Y(-3.2)], [R, h + 40], [L, h + 40]], '#c8b183'); pen.line(g, [[L, Y(.1)], [X(1.8), Y(.1)]], '#86b871', .22 * z); pen.line(g, [[X(6.4), Y(.1)], [X(9.3), Y(.1)]], '#86b871', .22 * z); pen.line(g, [[X(15), Y(-3.3)], [R, Y(-3.2)]], '#86b871', .22 * z);
    const wave = (a, b, y, bt, s0, s1) => { const P = Array.from({length: 13}, (_, i) => [X(mix(a, b, i / 12)), Y(y) + (still ? 0 : sin(i * 1.3 + t * 2.6) * (small ? .5 : 1))]); pen.area(g, [...P, [X(s1), Y(bt)], [X(s0), Y(bt)]], '#7fbbe6'); pen.line(g, P, 'rgba(255,255,255,.9)', small ? 1.2 : 2); }; wave(1.85, 6.38, 0, -1.65, 2.6, 6.1); wave(9.85, 14.7, -3.6, -3.95, 9.9, 14.6);
    /* 사람 */
    const px = X(small && !m.ui.press ? -1 : .9), gy = Y(.12), s = 1.7 * z; pen.line(g, [[px - .05 * s, gy], [px - .03 * s, gy - .4 * s]], '#3f5570', .1 * s); pen.line(g, [[px + .07 * s, gy], [px + .03 * s, gy - .4 * s]], '#3f5570', .1 * s); pen.box(g, px - .13 * s, gy - .8 * s, .26 * s, .42 * s, .07 * s, '#d9804a'); pen.dot(g, px, gy - .9 * s, .1 * s, '#f0c39c');
    /* 받침대 */
    const a = X(7.1), b = X(8.9), y1 = Y(max(.3, u - .28)), y0 = Y(.1), n = max(1, round((u - .3) / 1.5)); if (y0 - y1 > 3) { for (let i = 0; i < n; i++) { const p = mix(y0, y1, i / n), q = mix(y0, y1, (i + 1) / n); pen.line(g, [[a, p], [b, q]], '#c9a26c', small ? 1.2 : 2.2); pen.line(g, [[b, p], [a, q]], '#c9a26c', small ? 1.2 : 2.2); pen.line(g, [[a, q], [b, q]], '#a87d45', small ? 1.4 : 2.6); } for (const x of [a, b]) pen.line(g, [[x, y0], [x, y1]], '#a87d45', small ? 2.2 : 4.4); } pen.box(g, X(6.9), y1 - .06 * z, 2.2 * z, .16 * z, 2, '#8a6230');
  };
  /* 끊긴 뒤: 틈이 벌어지며 양쪽 물이 떨어진다. d 는 떨어진 거리(m) */
  const fillT = (B, h, u, d) => { const y = u - d, S = B.S, P = B.P, mid = (XI + XO) / 2; let a = 0, b = B.L; for (let i = 0; i < S.length; i++) if (P[i][0] < mid && P[i][1] <= max(0, y)) a = S[i]; for (let i = S.length - 1; i >= 0; i--) if (P[i][0] > mid && P[i][1] <= y) b = S[i]; if (d < .01) { a = B.L / 2; b = a; } return y < -h ? [[0, a]] : [[0, a], [b, B.L]]; };
  const breakT = u0 => { const L = []; for (let i = 0; i <= 200; i++) L.push(i); return L.find(i => mix(3, 9, ease(i / 200)) >= CUT - u0) / 200; };
  const scT = m => {
    const {ui, s, t} = m, bad = M.broken(s.h, s.u), o = {u: s.u, h: s.h, v: V2(s), d: bad ? 20 : 0, p: PT(s)};
    if (ui.cut && !still && !m.mem.own) { const T = 9.6, q = t % T, k0 = breakT(s.h), tb = .8 + 3.6 * k0; o.u = q < 8 ? mix(3, 9, ease((q - .8) / 3.6)) : mix(9, 3, ease((q - 8) / 1.2)); o.d = q < tb ? 0 : q < 8.9 ? 2.2 * (q - tb) ** 2 : 0; o.v = q < tb ? M.speed(s.h) : 0; o.p = q < tb ? M.top(s.h, o.u) : M.PV * max(0, 1 - (q - tb)); o.a = q > 9.2 ? (q - 9.2) / .4 : q > 8.9 ? 0 : 1; o.gone = q > tb && q < 8.9; if (q > 8.9) { o.p = M.top(s.h, o.u); o.v = 0; } }
    return o;
  };
  const tower = (g, w, h, m) => {
    const {ui, small, s, t, mem} = m, G = geoT(m, ui.press ? (small ? .6 : .6) : 1), {X, Y, z} = G, px = small ? 13 : 16, o = scT(m), wd = small ? 6 : 11, B = bend(XI, -.9, XO, -o.h, o.u, .8); field(g, w, h, m, G, o.u);
    const shut = ui.goal && ui.wait !== 0, v = shut ? 0 : o.v, col = ui.flat ? null : y => pcol(M.inside(o.h, y)); if (v > .1) stream(g, m, X(XO), Y(-o.h), Y(-3.6), wd, min(1, .5 + v / 8)); if (shut) pen.box(g, X(XO) - wd, Y(-o.h) - (small ? 5 : 9), wd * 2, small ? 5 : 9, 2, '#c23a2b');
    hose(g, m, G, B, wd, {fill: o.d > 0 ? fillT(B, o.h, o.u, o.d) : null, v, col, a: o.a, gap: small ? 1.3 : 1.1, tr: .12, c: ui.flat ? WATER : undefined, dot: ui.flat ? undefined : 'rgba(255,255,255,.95)'});
    if (!small || !ui.press) { pen.line(g, [[X(6.4), Y(0)], [X(ui.press ? 12.4 : 13.4), Y(0)]], LVL, 1.6, [6, 5]); }
    const dim = (x, a, b, c, tx, side) => { pen.span(g, X(x), Y(a), X(x), Y(b), c, small ? 2.2 : 3.4, small ? 4 : 6); if (tx) pen.chip(g, tx, X(x) + side * (small ? 6 : 12), small && ui.press ? Y(b * .72) : (Y(a) + Y(b)) / 2, px, {al: side > 0 ? 'left' : 'right', c, W: w}); };
    if (o.h > .15 && !(small && ui.press)) dim(12, 0, -o.h, DROP, `h ${trim(o.h, 2)} m`, 1); if (o.u > .5) dim(4.4, 0, o.u, TOPC, `h′ ${trim(o.u, 1)} m`, -1);
    /* 꼭대기의 거품과 압력 */
    if (o.p < 25 && !o.gone && o.d === 0 && !ui.flat && (ui.cut || ui.free)) for (let i = 0; i < 7; i++) { const q = still ? i / 7 : (t * .8 + i / 7) % 1; pen.dot(g, X(mix(6.6, 9.6, (i * .37 + q * .3) % 1)), Y(o.u) + (rnd(i, 3) - .6) * wd * .5, wd * .2 * (1 - o.p / 25) * (.5 + q), '#fff'); }
    if (ui.press) {
      const T = 7.2, q = still ? .5 : clamp((t % T - .5) / 5.6, 0, 1), P = on(B, q * B.L), p = M.inside(o.h, P[1]), x = G.xe + (small ? 2 : 8), W = w - x - (small ? 6 : 20), l = small ? 12 : 26, gx = v2 => x + l + (W - l - (small ? 14 : 30)) * v2 / 110; card(g, x, Y(10.7), W, Y(-3.9) - Y(10.7)); pen.text(g, small ? '압력(kPa)' : '관 속의 압력 (kPa)', x + (small ? 7 : 16), Y(10.7) + (small ? 13 : 22), px, {al: 'left', halo: 0, w: 600, c: PR}); for (const v2 of small ? [0, 100] : [0, 50, 100]) { pen.line(g, [[gx(v2), Y(8.7)], [gx(v2), Y(-2.6)]], v2 === 100 ? '#9aa6b2' : '#e3e8ed', v2 === 100 ? 1.8 : 1.4, v2 === 100 ? [6, 5] : null); pen.text(g, `${v2}`, gx(v2), Y(-2.6) + (small ? 9 : 15), px, {halo: 0, c: C.soft}); } pen.text(g, '대기압', gx(100) - (small ? 3 : 8), Y(8.2), px, {al: 'right', halo: 0, c: C.soft});
      pen.line(g, [[gx(M.inside(o.h, o.u)), Y(o.u)], [gx(100), Y(-o.h)]], pcol(80), small ? 2.4 : 4); pen.line(g, [[X(P[0]), Y(P[1])], [gx(p), Y(P[1])]], SPD, small ? 1.3 : 1.8, [5, 4]); for (const a of [X(P[0]), gx(p)]) { pen.dot(g, a, Y(P[1]), small ? 5.6 : 10, '#fff'); pen.dot(g, a, Y(P[1]), small ? 4.2 : 7.6, SPD); } pen.chip(g, `${num(p)}`, gx(p) + (p > 60 ? -1 : 1) * (small ? 8 : 16), Y(P[1]) + (P[1] > 6 ? 0 : 0), px, {al: p > 60 ? 'right' : 'left', c: PR, W: w});
    } else if (ui.ask) pen.chip(g, ui.ask > 1 ? '25 kPa' : '? kPa', X(8), Y(o.u) - (small ? 17 : 28), px + 1, {c: PR, W: w});
    else if (!ui.goal) pen.chip(g, o.gone || (o.d > 0 && !o.gone) ? '끊겼어요' : `${num(o.p)} kPa`, X(8), Y(o.u) + (o.u > 9.4 && !small ? 30 : 0) - (o.u > 9.4 && !small ? 0 : small ? (ui.k ? 24 : 15) : 26), px + 1, {c: o.d > 0 ? C.red : PR, W: w});
    if (!shut && !ui.press && v > .1) pen.chip(g, `${num(v, 1)} m/s`, X(XO) - (small ? 10 : 20), Y(-3) + (small ? 0 : 2), px, {al: 'right', c: SPDT, W: w}); if (ui.goal) pen.chip(g, '목표 6 m/s', X(13), Y(4), px + 1, {c: SPDT, W: w});
    if (ui.k) for (const K of siphon.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'u' ? TOPC : DROP, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13);
    if (!small && !ui.press) pen.text(g, '물의 흐름은 약 3배 느리게 보여 줘요', w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 0}); veil(g, m.A.x0, h);
  };
  /* 수은 사이펀 */
  const mercury = (g, w, h, m, done) => {
    const {small, t} = m, G = geoA(m, {span: 1.18, wide: 1.3, l: .62, top: .98}), {X, Y, z} = G, px = small ? 13 : 16, T = 8.4, q = still ? 6 : t % T, u = !done ? .25 : still ? .9 : q < 6.8 ? mix(.25, .9, ease((q - .6) / 3.4)) : mix(.9, .25, ease((q - 6.8) / 1.1)), cut = done && q < 7.9 && (still || (q < 6.8 && u >= .757)), k = still ? 1 : clamp((q - 2.95) / 1.1, 0, 1), wd = small ? 6 : 11, B = bend(-.2, -.06, .2, -.06, u, .08), lv = [0, -.02], silver = ['#dfe4e8', '#939ea9'];
    pen.fade(g, 0, 0, w, h, '#e9eff5', '#fafcfd'); pen.box(g, 0, Y(-.12), w, h, 0, '#d2bb95'); pen.box(g, 0, Y(-.12), w, small ? 3 : 5, 0, '#b99c6c');
    /* 받침대와 자 */
    pen.box(g, X(-.02), Y(max(u, .1)) , .04 * z, Y(-.12) - Y(max(u, .1)), 2, '#aab5bf'); pen.box(g, X(-.09), Y(-.1), .18 * z, .02 * z, 2, '#7d8a97'); const xr = X(.5); pen.box(g, xr, Y(.95), (small ? 12 : 22), .95 * z, 2, '#f7edd6'); for (let i = 0; i <= 9; i++) { pen.line(g, [[xr, Y(i / 10)], [xr + (small ? 6 : 11), Y(i / 10)]], '#8a6a46', 1.4); if (i % 2 === 0) pen.text(g, `${i * 10}${i === 8 ? ' cm' : ''}`, xr + (small ? 17 : 32), Y(i / 10), small ? 13 : 14, {al: 'left', c: '#6b4d2c'}); }
    let F = null; if (cut) { const top = mix(u, .757, ease(k)); const mid = B.L / 2; let a = 0, b = B.L; for (let i = 0; i < B.S.length; i++) { if (B.S[i] < mid && B.P[i][1] <= top) a = B.S[i]; } for (let i = B.S.length - 1; i >= 0; i--) if (B.S[i] > mid && B.P[i][1] <= top) b = B.S[i]; F = [[0, a], [b, B.L]]; }
    const v = done && (u > .757 || q > 6.8) ? 0 : 1; hose(g, m, G, B, wd, {fill: F, c: '#9aa5b0', v, gap: .09, tr: .03}); for (const [x, l] of [[-.33, 0], [.07, 1]]) glass(g, m, G, x, x + .26, -.1, .16, .1 + lv[l], {c: silver, sand: 0}); g.save(); g.globalAlpha = .4; g.beginPath(); g.rect(X(-.4), Y(-.01), .9 * z, .1 * z); g.clip(); hose(g, m, G, B, wd, {fill: F, c: '#9aa5b0', v, gap: .09, tr: .03}); g.restore();
    if (done) { pen.line(g, [[X(-.4), Y(.757)], [xr, Y(.757)]], C.red, small ? 1.6 : 2.4, [7, 5]); pen.chip(g, '76 cm', X(-.42), Y(.757), px, {c: C.red, W: w}); if (cut && k > .5) pen.chip(g, '끊겼어요', small ? X(-.42) : X(0), small ? Y(.757) + 26 : Y(u) - 26, px, {c: C.red, W: w}); } else pen.chip(g, '어디까지 올릴 수 있을까?', X(0), Y(.45), px, {c: TOPC, W: w}); veil(g, m.A.x0, h);
  };

  const siphon = {
    k: '사이펀', nick: '사이펀',
    s: {h: .45, u: .2}, b: {h: .45, u: .2}, act: 'h', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      h: {i: 1, at: [0, 0], n: '출구가 수면보다 낮은 정도 h', u: 'm', d: 2, fmt: x => trim(x, 2), min: 0, max: 3, step: .05, c: DROP},
      u: {i: 1, at: [0, 1], n: '꼭대기가 수면보다 높은 정도 h′', u: 'm', d: 1, fmt: x => trim(x, 1), min: .2, max: 10, step: .1, x0: 0, c: TOPC},
      v: {at: [1, 0], n: '나오는 속력 v', u: 'm/s', d: 1, c: SPD, t: SPDT, f: V2, lo: () => 0, hi: () => 8.4, e: s => (M.broken(s.h, s.u) ? '물기둥이 끊겼어요' : `√(2 × 10 × ${tint(DROP, trim(s.h, 2))})`)},
      p: {at: [1, 1], n: '꼭대기의 압력', u: 'kPa', c: PR, f: PT, lo: () => 0, hi: () => 105, e: s => `100 − 10 × (${tint(DROP, trim(s.h, 2))} + ${tint(TOPC, trim(s.u, 1))})${s.h + s.u > 10 ? ' → 0' : ''}`},
      q: {at: [2, .5], n: '1초에 나오는 물', u: 'L', d: 1, c: LVL, f: Q2, lo: () => 0, hi: () => 8.4, e: s => (M.broken(s.h, s.u) ? '압력이 모자라 끊겨요' : `관의 넓이 10 cm² × ${tint(SPDT, num(V2(s), 1) + ' m/s')}`)},
    },
    l: [['h', 'v', '낮출수록 빨라요'], ['h', 'p'], ['u', 'p'], ['v', 'q'], ['p', 'q']],
    enter(m) { m.mem.own = 0; m.mem.ph = m.mem.ph || 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    tick(m, e) {
      if (!e) return; const {ui, t} = m; let v = 0;
      if (ui.two) v = duo(t).v * .12; else if (ui.hg) v = ui.hg > 1 && t % 8.4 > 3 && t % 8.4 < 7.9 ? 0 : .1; else if (ui.go) v = t % 9.4 > 4.4 && t % 9.4 < 8.6 ? .38 : 0; else if (ui.fat || ui.tank || ui.low) v = (ui.fat ? 3 : scA(m).v) * .125; else v = ui.goal && ui.wait !== 0 ? 0 : scT(m).v * .32;
      m.mem.ph = (m.mem.ph || 0) + e * v;
    },
    knobs(m) { const {ui, s, small} = m; if (!ui.k) return []; const G = geoT(m), K = [{id: 'h', x: G.X(XO), y: G.Y(-s.h), r: small ? 28 : 38}]; if (ui.k < 2) K.push({id: 'u', x: G.X(8), y: G.Y(s.u), r: small ? 28 : 38}); return K; },
    pull(m, id, x, y) { const G = geoT(m), c = (G.Y(0) - y) / G.z; m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; if (id === 'h') m.set({h: clamp(round(-c * 10) / 10, 0, 3)}, 'h'); else m.set({u: clamp(round(c * 10) / 10, .2, 10)}, 'u'); },
    steps: [
      {
        k: '예상', h: '호스의 꼭대기를 2배 높이면<br>물이 나오는 속력은?', p: '호스를 어항 벽 너머로 걸치니 물이 저절로 넘어와요. 출구는 그대로 두고, 넘어가는 꼭대기만 0.2 m에서 0.4 m로 높일 거예요.',
        s: {h: .45, u: .2}, show: [], fix: 1, ui: {tank: 1}, ask: ['힘들어서 느려진다', '그대로다', '높아서 빨라진다'],
        a: {h: '속력은<br>그대로예요', s: {u: .4}, show: ['v'], ui: {tank: 2}, p: ['더 높이 올라가야 하니 느려질 것 같지요. 그런데 올라간 만큼 다시 내려와서 주고받은 에너지가 지워져요.', '맞아요. 올라간 만큼 다시 내려와서 주고받은 에너지가 지워져요.', '내려오는 길이 길어진 것은 맞아요. 그런데 올라가는 길도 똑같이 길어졌어요.']},
        go: '무엇이 속력을 정할까요?',
      },
      {
        k: '속력', h: '출구가 수면보다<br>낮은 만큼 빨라져요', p: '출구가 수면과 같은 높이면 흐르지 않아요. 0.45 m 낮추면 3 m/s예요. 물통에 구멍을 낸 것과 똑같이 수면과 출구의 높이 차만 속력을 정해요. <b>v = √(2gh)</b>',
        s: {h: .45, u: .2}, show: ['v'], lit: ['h', 'v'], fix: 1, ui: {low: 1},
      },
      {
        k: '시작', h: '수면보다 아래까지 내려오면<br>그다음은 저절로 흘러요', p: '공기가 찬 호스를 걸쳐 두기만 하면 물은 넘어오지 않아요. 펌프로 끌어올린 물이 수면의 높이를 지나 내려오는 순간부터 스스로 흘러요.',
        s: {h: .45, u: .2}, show: ['v'], lit: ['h', 'v'], fix: 1, ui: {go: 1},
      },
      {
        k: '압력', h: '꼭대기의 압력은<br>대기압보다 훨씬 낮아요', p: '언덕만큼 큰 사이펀이에요. 관 속에서는 1 m 올라갈 때마다 10 kPa씩 낮아져요. 수면을 누르는 대기압이 물을 관 속으로 밀어 올려 줘요. <b>P = P₀ − ρg(h + h′)</b>',
        s: {h: 2, u: 5}, b: {h: 2, u: 5}, act: 'u', show: ['v', 'p'], lit: ['h', 'u', 'p'], fix: 1, ui: {press: 1},
      },
      {
        k: '끊김', h: '너무 높으면 압력이 바닥나서<br>물기둥이 끊겨요', p: '압력이 0에 가까워지면 물이 차가운데도 끓어 거품이 생기고, 이어져 있던 물이 끊겨요. 보통 물은 h와 h′를 더해 약 10 m가 한계예요.',
        s: {h: 1, u: 9}, b: {h: 1, u: 3}, act: 'u', show: ['v', 'p', 'q'], fix: 1, ui: {cut: 1},
      },
      {
        k: '멈춤', h: '두 수면이 같아지면<br>저절로 멈춰요', p: '출구가 다른 물통에 잠겨 있으면 두 수면의 차이가 h예요. 물이 옮겨 갈수록 차이가 줄어 점점 느려지다가 멈춰요. 한쪽을 들어 올리거나 내리면 다시 흘러요.',
        s: {h: .25, u: .5}, b: {h: .25, u: .5}, show: ['v', 'p', 'q'], lit: ['h', 'v'], fix: 1, ui: {two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.broken(s.h, s.u) ? '합이 약 10 m를 넘어서<br>물기둥이 끊겼어요' : s.h < .01 ? '출구가 수면과 같은 높이면<br>흐르지 않아요' : `${trim(s.h, 2)} m 낮추면<br>${num(V2(s), 1)} m/s로 나와요`), p: '꼭대기와 출구를 끌어 보세요. 꼭대기를 옮기면 압력만 달라지고 속력은 그대로예요. <b>v = √(2gh), P = P₀ − ρg(h + h′)</b>',
        s: {h: 1.8, u: 4}, b: {h: 1, u: 4}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '흐르는 동안 꼭대기의<br>압력은 몇 kPa일까요?', p: '꼭대기는 수면보다 6 m 높고, 출구는 수면보다 1.5 m 낮아요. 대기압은 100 kPa, 물의 밀도는 1000 kg/m³이에요.',
            s: {h: 1.5, u: 6}, b: {h: 1.5, u: 6}, show: [], lit: ['h', 'u'], keep: 1, fix: 1, ui: {ask: 1, flat: 1}, after: {ask: 2, flat: 0}, ask: ['25 kPa', '40 kPa', '85 kPa'], ok: 0,
            yes: '맞았어요. 25 kPa이에요', yp: '높이로 60 kPa, 빨라지느라 ½ρv² = ρgh로 15 kPa이 줄어요. 100 − 60 − 15 = 25 kPa이에요. 흐름이 멈춰 있다면 40 kPa이지요.',
            why: ['', '물이 멈춰 있을 때의 값이에요. 관 속의 물은 흐르고 있어요.', '속력의 몫만 뺀 값이에요. 6 m 올라간 몫도 빼야 해요.'],
          },
          {
            h: '6 m/s로 나오도록<br>출구의 높이를 맞추세요', p: '마개를 막아 둔 사이펀이에요. 출구를 옮긴 다음 마개를 열어 보세요.',
            s: {h: .6, u: 3}, b: {h: .6, u: 3}, show: [], lit: ['h'], fix: ['u'], ui: {goal: 1, k: 2, wait: 1, flat: 1}, btn: '마개 열기', throw: () => 1.8, after: {goal: 0, k: 0, wait: 0, flat: 0, free: 1},
            ok: ({s}) => abs(s.h - 1.8) < .026, yes: '맞았어요. 1.8 m예요', yp: 'v² = 2gh에서 36 = 20 × h라서 h = 1.8 m예요. 꼭대기의 높이는 셈에 들어가지 않아요.',
            no: ({s}) => `${num(V2(s), 1)} m/s로 나왔어요. ${s.h < 1.8 ? '더 낮춰야 해요.' : '조금 올려야 해요.'}`,
          },
          {
            h: '수은을 옮기는 사이펀은<br>어디까지 넘을 수 있을까요?', p: '1기압에서 수은이 간신히 흐를 만큼만 출구를 낮췄어요. 수은은 물보다 13.6배 무거워요.',
            s: {h: .45, u: .2}, show: [], lit: [], keep: 1, fix: 1, ui: {hg: 1}, after: {hg: 2}, then: m => { m.t = 0; }, ask: ['약 76 cm', '약 10 m', '약 140 m'], ok: 0,
            yes: '맞았어요. 약 76 cm예요', yp: '1기압이 받칠 수 있는 물기둥은 10.3 m예요. 수은은 13.6배 무거우니 10.3 ÷ 13.6 = 0.76 m예요.',
            why: ['', '물일 때의 값이에요. 무거운 액체는 1 m 올라갈 때 압력이 더 많이 줄어요.', '13.6을 곱한 값이에요. 무거울수록 높이 올라가기 쉬울까요?'],
          },
          {
            h: '안지름이 2배인 호스로 바꾸면<br>1초에 나오는 물은?', p: '같은 어항에 굵기가 다른 두 호스를 걸었어요. 출구의 높이는 같아요.',
            s: {h: .45, u: .2}, show: [], lit: [], keep: 1, fix: 1, ui: {fat: 1}, after: {fat: 2}, then: m => { m.t = 0; }, ask: ['그대로', '2배', '4배'], ok: 2,
            yes: '맞았어요. 4배예요', yp: '속력은 높이 차만 정하니 둘 다 3 m/s예요. 안지름이 2배면 단면적이 4배라서 같은 시간에 4배가 지나가요.',
            why: ['속력은 그대로예요. 그런데 지나가는 길이 넓어졌어요.', '넓이는 안지름의 몇 배로 커질까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.tank || ui.low || ui.go) return tankOn(g, w, h, m);
      if (ui.two) return two(g, w, h, m);
      if (ui.fat) return pair2(g, w, h, m, ui.fat > 1 ? 1 : 0);
      if (ui.hg) return mercury(g, w, h, m, ui.hg > 1);
      tower(g, w, h, m);
    },
  };
  Flow.add('X16-02', {parts: [hole, siphon]});
})();
