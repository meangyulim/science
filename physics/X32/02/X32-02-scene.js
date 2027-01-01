/* X32-02 볼츠만 분포와 분배 함수: ① 사다리(칸마다 선 사람, 열원이 잃는 방법, 같은 배수, 온도, 간격) ② 분배 함수(이어 붙인 막대, 비율, 쓰는 칸, 기울기, 출렁임, 자유 에너지).
   사람 하나가 열원에 닿은 작은 계 하나, 칸의 높이가 그 계의 에너지(meV). 간격이 고른 사다리로 본다. 계산은 X32-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X32_02;
  const {min, max, abs, floor, round, PI, sin, cos, exp, log, sqrt, hypot} = Math, TAU = PI * 2;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(110,60,50,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  /* 그림이 들어갈 자리와 좌우로 나누기 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k, R = room(m)) => { const gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const stack = (m, k, R = room(m)) => { const gap = m.small ? 6 : 14, a = R.h * k; return [{...R, h: a}, {x: R.x, y: R.y + a + gap, w: R.w, h: R.h - a - gap}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al, bg: o.bg});
  const word = (g, m, t, x, y, c = C.soft, o = {}) => pen.text(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {al: o.al, c, halo: o.halo ?? 0, w: o.w ?? 600, hc: o.hc});
  const poly = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const rnd = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return v - floor(v); };
  const DC = C.green, KC = C.orange, KT = C.orangeT, RC = C.plum, PC = C.blue, WOOD = '#9a6b3c', WOODL = '#e2c195', EN = '#a86400';
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0e6', '#fdfaf6');
  const hex = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const coin = (g, x, y, r) => { pen.dot(g, x, y, r, '#b86f00'); pen.dot(g, x, y, r * .86, '#ffbf36'); if (r > 3) pen.dot(g, x - r * .3, y - r * .32, r * .24, '#fff1c4'); };
  /* 칸마다의 색: 아래는 푸르고 위로 갈수록 붉다 */
  const LEV = ['#2f6fc6', '#6a5bbd', '#a03a94', '#c8455f', '#d9640c', '#dd8a1e', '#cf9f2e'], lev = n => LEV[min(n, LEV.length - 1)];
  const hotCol = T => { const u = clamp(log(T / 100) / log(10), 0, 1), P = [[70, 130, 205], [160, 170, 200], [228, 140, 110], [208, 58, 36]], k = u * 3, i = min(2, floor(k)); return P[i].map((v, j) => round(mix(v, P[i + 1][j], k - i))); }, css = (c, a = 1) => `rgba(${c.join()},${a})`;
  const KTT = T => M.kT(T), pc = v => `${num(v * 100, v < .0995 ? 1 : 0)}%`;
  const ctext = T => css(hotCol(T).map(v => round(v * .8)));
  /* 열원: 떨리는 원자로 꽉 찬 큰 덩어리 */
  const bath = (g, m, B, T, o = {}) => {
    const {small} = m, c = hotCol(T), p = o.p || (small ? 8.5 : 15), t = still ? 0 : m.t, A = p * .26 * sqrt(clamp(T / 700, .05, 1)), r = p * .26, nx = floor(B.w / p), ny = max(1, floor(B.h / p)), ox = B.x + (B.w - nx * p) / 2, oy = B.y + (B.h - ny * p) / 2; pen.box(g, B.x, B.y, B.w, B.h, small ? 6 : 10, '#fff'); pen.box(g, B.x, B.y, B.w, B.h, small ? 6 : 10, css(c, .3));
    g.beginPath(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = ox + p * (i + .5) + A * sin(8 * t + i * 1.9 + j * 2.7), Y = oy + p * (j + .5); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } g.fillStyle = css(c, .75); g.fill(); if (o.lab !== 0) pill(g, m, o.lab || `열원 ${num(T)} K`, o.lx ?? B.x + B.w / 2, o.ly ?? B.y + B.h / 2, ctext(T), {px: 17});
  };
  const person = (g, x, y, h, c, up) => {
    const r = h * .15, w = h * .2; pen.line(g, [[x - h * .09, y], [x - h * .05, y - h * .34]], '#46535f', h * .1); pen.line(g, [[x + h * .09, y], [x + h * .05, y - h * .34]], '#46535f', h * .1); pen.line(g, [[x - h * .1, y - h * .6], [x - h * (up ? .26 : .2), y - h * (up ? .86 : .4)]], '#edbd95', h * .08); pen.line(g, [[x + h * .1, y - h * .6], [x + h * (up ? .26 : .2), y - h * (up ? .86 : .4)]], '#edbd95', h * .08);
    pen.box(g, x - w * .62, y - h * .69, w * 1.24, h * .38, w * .36, c); pen.dot(g, x, y - h * .83, r, '#edbd95'); g.beginPath(); g.arc(x, y - h * .855, r * 1.05, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };
  /* 사다리 자리. E0 은 보이는 에너지 범위(meV) */
  const stand = (m, B, d, o = {}) => { const {small} = m, bw = small ? 15 : 30, top = B.y + (o.top ?? (small ? 16 : 30)), y0 = B.y + B.h, E0 = o.E0 || 140, k = (y0 - top) / E0, x0 = B.x + (o.lx ?? (small ? 32 : 66)), xs = x0 + bw + (small ? 6 : 14), N = o.N || 40, xe = B.x + B.w - (o.re ?? (small ? 44 : 84)); const ph = min(small ? 24 : 42, d * k * .8), pitch = min((xe - xs) / (N * (o.fill || .98)), ph * .62); return {B, d, k, y0, top, x0, bw, xs, xe, ph, pitch, N, E0, Y: E => y0 - E * k}; };
  const ladder = (g, m, G, o = {}) => {
    const {small} = m, n = floor((G.y0 - G.top + 6) / (G.d * G.k)); for (let i = 0; i <= n; i++) { const y = G.Y(i * G.d); pen.line(g, [[G.xs - 4, y], [G.xe, y]], WOODL, small ? 2 : 3.4); pen.line(g, [[G.x0, y], [G.x0 + G.bw, y]], WOOD, small ? 3 : 6); }
    for (const q of [0, 1]) { pen.line(g, [[G.x0 + q * G.bw, G.y0 + (small ? 2 : 4)], [G.x0 + q * G.bw, G.top - (small ? 8 : 16)]], WOOD, small ? 3.4 : 6.5); pen.line(g, [[G.x0 + q * G.bw - 1, G.y0], [G.x0 + q * G.bw - 1, G.top - (small ? 7 : 15)]], '#c59660', small ? 1.2 : 2); }
    if (o.num !== 0) for (let i = 0; i <= n; i++) { const e = i * G.d * G.k; if (G.y0 - e < G.top - 1 || (G.d * G.k < (small ? 18 : 19) && i % 2)) continue; if (o.skip && o.skip(i)) continue; pen.text(g, o.txt ? o.txt(i) : `${num(i * G.d)}`, G.x0 - (small ? 6 : 12), G.y0 - e, small ? 13 : 15, {al: 'right', halo: 3, c: DC, w: 600, hc: '#fdf7f0'}); } return n;
  };
  const unit = (g, m, G) => word(g, m, 'meV', G.x0 - (m.small ? 6 : 12), G.top - (m.small ? 11 : 20), DC, {al: 'right'});
  const ruler = (g, m, G, T, o = {}) => { const {small} = m, k = KTT(T) * G.k, x = o.x ?? G.xe + (small ? 9 : 18), y = o.y ?? G.y0, top = max(G.top, y - k); pen.span(g, x, y, x, top, KC, small ? 2.4 : 4, small ? 4 : 7); const yc = min((y + top) / 2, y - (small ? 18 : 28)), xt = x + (small ? 8 : 14); pen.text(g, 'kT', xt, yc - (small ? 7 : 11), small ? 13 : 17, {al: 'left', halo: 3, c: KT, w: 700}); pen.text(g, `${num(KTT(T))}`, xt, yc + (small ? 7 : 11), small ? 13 : 17, {al: 'left', halo: 3, c: KT, w: 700}); };
  /* 사람들. q.P = [{n, x, y}], q.R 칸마다 온 차례대로 */
  const gather = ns => { const q = {P: ns.map(n => ({n})), R: []}; q.P.forEach((p, i) => (q.R[p.n] = q.R[p.n] || []).push(i)); return q; };
  const hop = (q, i, n) => { const p = q.P[i]; if (n === p.n) return; const r = q.R[p.n]; r.splice(r.indexOf(i), 1); p.n = n; (q.R[n] = q.R[n] || []).push(i); };
  const live = (q, e, rate, d, T) => { const r = M.ratio(d, T); q.P.forEach((p, i) => { if (Math.random() < rate * e) hop(q, i, M.step(p.n, r, Math.random(), Math.random())); }); };
  const crowd = (g, m, G, q, o = {}) => {
    const e = clamp(m.t - (q.t ?? m.t), 0, .05), f = still || q.t == null ? 1 : 1 - exp(-e * 9); q.t = m.t; const list = [];
    q.R.forEach((r, n) => r && r.forEach((i, k) => { const p = q.P[i], tx = G.xs + G.pitch * (k + .5), ty = G.Y(n * G.d); if (p.x == null || q.k !== G.k || q.d !== G.d) { p.x = p.x == null || q.k !== G.k ? tx : p.x + (tx - p.x) * f; p.y = ty; } else { p.x += (tx - p.x) * f; p.y += (ty - p.y) * f; } if (p.y > G.top - G.ph * .2) list.push([p, n, abs(ty - p.y) > G.ph * .25]); })); q.k = G.k; q.d = G.d;
    if (o.bar) for (let n = 0; n * G.d * G.k < G.y0 - G.top + 6; n++) { const w = G.N * M.p(n, G.d, o.bar) * G.pitch; pen.box(g, G.xs, G.Y(n * G.d) - G.ph * 1.02, w, G.ph * 1.02, 3, hex(lev(n), .17)); }
    for (const [p, n, mv] of list) person(g, p.x, p.y - 1, G.ph, lev(n), mv); return list.length;
  };
  const plan = (m, d, o = {}) => { const R = room(m), hb = m.small ? 26 : 46, B = {x: R.x, y: R.y, w: R.w, h: R.h - hb - (m.small ? 3 : 5)}, G = stand(m, B, d, o); return {R, G, H: {x: R.x + (m.small ? 0 : 20), y: B.y + B.h + (m.small ? 3 : 5), w: R.w - (m.small ? 0 : 40), h: hb}}; };

  /* 1-1. 고르게 섰던 사람들 */
  const first = (g, m, done) => { const {small, mem} = m, {G, H} = plan(m, 26); bath(g, m, H, 300); ladder(g, m, G); unit(g, m, G); if (done) { crowd(g, m, G, mem.q, {bar: m.t > 6 ? 300 : 0}); return; } crowd(g, m, {...G, pitch: G.ph * .7}, mem.q); const n = 5; for (let i = 0; i < n; i++) pen.text(g, '? 명', mix(G.xs, G.xe, .55), G.Y(26 * i) - G.ph * .45, small ? 14 : 20, {halo: 0, c: C.soft, w: 600}); };
  /* 1-2. 한 칸 오를 때 열원이 잃는 것 */
  const taking = (g, m) => {
    const {small} = m, R = room(m), P = 1.75, t = still ? P * 3 + 1.6 : m.t % (P * 4 + 1.6), k = min(3, floor(t / P)), z = k ? ease((t - k * P) / .9) : 0, s = k ? k - 1 + z : 0, out = clamp((t - P * 4 - 1) / .6, 0, 1), d = 26, r = M.ratio(d, 300), fw = small ? .27 : .3, A = {x: R.x, y: R.y + (small ? 2 : 10), w: R.w * fw, h: R.h - (small ? 2 : 14)}, L = {x: A.x + A.w, y: R.y, w: R.w * (small ? .27 : .25), h: R.h - (small ? 4 : 10)}, Q = {x: L.x + L.w + (small ? 4 : 14), y: R.y, w: R.x + R.w - L.x - L.w - (small ? 4 : 14), h: R.h};
    bath(g, m, A, 300, {p: small ? 11 : 20, lab: '열원 300 K', ly: A.y + (small ? 15 : 28)}); const G = stand(m, L, d, {E0: 92, lx: small ? 30 : 60, re: 2, N: 1}); ladder(g, m, G); const yp = G.Y(d * s), xp = (G.xs + G.xe) / 2; faint(g, 1 - out, () => { person(g, xp, yp - 1, small ? 30 : 56, lev(round(s)), z > .05 && z < .95); for (let i = 0; i < k; i++) { const u = i === k - 1 ? ease((t - k * P) / .8) : 1, x0 = A.x + A.w * (.3 + .2 * i), y0 = A.y + A.h * (.72 - .17 * i), x1 = xp + (i - (k - 1) / 2) * (small ? 11 : 21), y1 = yp - (small ? 39 : 74); coin(g, mix(x0, x1, u), mix(y0, y1, u) - sin(PI * u) * (small ? 14 : 30), small ? 5 : 9.5); } });
    card(g, Q.x, Q.y, Q.w, Q.h); const pt = small ? 36 : 64, pb = small ? 34 : 56, y0 = Q.y + Q.h - pb, H = Q.h - pt - pb, cw = (Q.w - (small ? 10 : 26)) / 4, xx = i => Q.x + (small ? 5 : 13) + cw * (i + .5); word(g, m, small ? '열원의 방법의 수' : '남은 에너지를 열원이 나누는 방법', Q.x + Q.w / 2, Q.y + (small ? 15 : 27), C.ink, {px: 16}); pen.line(g, [[Q.x + 8, y0], [Q.x + Q.w - 8, y0]], '#8b97a2', 1.6);
    for (let i = 0; i < 4; i++) { const v = r ** i, on = i <= k ? (i === k && k ? z : 1) : 0; pen.box(g, xx(i) - cw * .32, y0 - H * v, cw * .64, H * v, 2, '#f1eef3'); pen.box(g, xx(i) - cw * .32, y0 - H * v * on, cw * .64, H * v * on, 2, lev(i)); faint(g, on, () => pen.text(g, trim(v, 2), xx(i), y0 - H * v - (small ? 9 : 14), small ? 13.5 : 18, {halo: 0, c: lev(i), w: 700})); pen.text(g, `${i}칸`, xx(i), y0 + (small ? 10 : 17), small ? 13 : 15, {halo: 0, c: i === k ? C.ink : C.soft, w: i === k ? 700 : 500}); } word(g, m, small ? '사람이 오른 칸' : '사람이 올라간 칸', Q.x + Q.w / 2, Q.y + Q.h - (small ? 10 : 17), DC);
  };
  /* 1-3. 한 칸마다 같은 배수 */
  const factor = (g, m) => {
    const {small} = m, {G, H} = plan(m, 26, {re: small ? 8 : 20, E0: 126}), P = 1.5, t = still ? P * 4 : m.t % (P * 4 + 2), k = min(3, floor(t / P)), u = t >= P * 4 ? 1 : ease((t - k * P - .15) / .95), r = M.ratio(26, 300), W = G.xe - G.xs, bh = min(small ? 20 : 36, 26 * G.k * .62), L = i => W * r ** i; bath(g, m, H, 300); ladder(g, m, G); unit(g, m, G);
    pen.line(g, poly(E => [G.xs + W * exp(-E / KTT(300)), G.Y(E) - bh * .5], 0, 122, 50), hex(KC, .6), small ? 1.6 : 2.6, [6, 5]);
    for (let i = 0; i <= 4; i++) { const y = G.Y(26 * i), a = i <= k || t >= P * 4 ? 1 : 0; if (a) { pen.box(g, G.xs, y - bh - 1, max(2, L(i)), bh, 3, lev(i)); const tx = `${trim(r ** i, i > 3 ? 3 : 2)}`; if (L(i) > (small ? 60 : 100)) pen.text(g, tx, G.xs + (small ? 8 : 14), y - bh / 2 - 1, small ? 14 : 19, {al: 'left', halo: 0, c: '#fff', w: 700}); else pen.text(g, tx, G.xs + L(i) + (small ? 8 : 14), y - bh / 2 - 1, small ? 14 : 19, {al: 'left', halo: 4, hc: '#fdf7f0', c: lev(i), w: 700}); } }
    if (t < P * 4) { const y = G.Y(26 * (k + u)), w = L(k) * mix(1, r, clamp(u * 1.4 - .2, 0, 1)); pen.box(g, G.xs, y - bh - 1, max(2, w), bh, 3, hex(lev(k + 1), .85)); pill(g, m, '× 0.37', min(G.xe - (small ? 30 : 60), G.xs + w + (small ? 82 : 140)), y - bh / 2, RC, {px: 19}); }
  };
  /* 1-4. 온도 */
  const warming = (g, m) => { const {T} = this1(m), {G, H} = plan(m, 26); bath(g, m, H, T); ladder(g, m, G); unit(g, m, G); crowd(g, m, G, m.mem.q, {bar: T}); ruler(g, m, G, T); };
  const this1 = m => ({T: m.ui.warm ? (still ? 600 : key(m.t, [[0, 150], [1.4, 150], [4.2, 600], [7.6, 600], [9, 150]])) : m.ui.first ? 300 : m.s.T, d: m.ui.first || m.ui.warm ? 26 : m.s.d});
  /* 1-5. 넓은 사다리와 촘촘한 사다리 */
  const spacing = (g, m) => {
    const {small, mem} = m, R = room(m), hb = small ? 26 : 46, D = split(m, .5, {...R, h: R.h - hb - (small ? 3 : 5)}), h = {x: R.x, y: R.y + R.h - hb, w: R.w, h: hb}; bath(g, m, h, 300); [[52, mem.q, '간격 52'], [13, mem.q2, '간격 13']].forEach(([d, q, nm], i) => { const G0 = stand(m, D[i], d, {N: 30, E0: 126, re: i ? (small ? 34 : 70) : 4, lx: small ? 30 : 56}), G = {...G0, ph: min(G0.ph, small ? 15 : 30), pitch: min((G0.xe - G0.xs) / 27, (small ? 15 : 30) * .55)}; ladder(g, m, G); crowd(g, m, G, q, {bar: 300}); const W = 30 * M.p(0, d, 300) * G.pitch; pen.line(g, poly(E => [G.xs + W * exp(-E / KTT(300)), G.Y(E) - G.ph * .5], 0, 120, 40), hex(KC, .8), small ? 1.8 : 3, [6, 5]); pill(g, m, nm + (small ? '' : ' meV'), G.xs + (G.xe - G.xs) * .66, G.top + (small ? 2 : 6), DC, {px: 17}); if (i) ruler(g, m, G, 300); });
  };
  /* 바꿔 보기 · 문제 */
  const KN = (m, G) => ({x: G.x0 + G.bw / 2, y: G.Y(G.d)});
  const bench = (g, m, o = {}) => { const {s, mem, small} = m, {G, H} = plan(m, s.d, {E0: 150}); bath(g, m, H, s.T); ladder(g, m, G, {skip: i => false}); unit(g, m, G); crowd(g, m, G, mem.q, {bar: o.bar === 0 ? 0 : s.T}); if (o.bar !== 0) ruler(g, m, G, s.T); if (o.knob) { const k = KN(m, G); mem.at = {...k, k: G.k, y0: G.y0}; pen.knob(g, k.x, k.y, DC, 'y', m.hot || m.hold, small ? 11 : 14); } return G; };
  const gapQ = (g, m, done) => { const {small, mem} = m, {G, H} = plan(m, 60, {E0: 100}); bath(g, m, H, 300); ladder(g, m, G); unit(g, m, G); crowd(g, m, G, mem.q, {bar: done ? 300 : 0}); ruler(g, m, G, 300); const w = G.xe - G.xs; if (!done) pen.text(g, '아래 칸의 ? %', G.xs + w * .5, G.Y(60) - G.ph * .5, small ? 16 : 24, {halo: 0, c: RC, w: 700}); else pill(g, m, '아래 칸의 약 10%', G.xs + w * .5, G.Y(60) - G.ph * .6, RC, {px: 19}); };
  const zeroQ = (g, m, done) => {
    const {small, mem} = m, R = room(m), hb = small ? 26 : 46, D = split(m, .5, {...R, h: R.h - hb - (small ? 3 : 5)}); bath(g, m, {x: R.x, y: R.y + R.h - hb, w: R.w, h: hb}, 300); [[mem.q, 0], [mem.q2, 100]].forEach(([q, e0], i) => { const G0 = stand(m, D[i], 26, {N: 30, E0: 126, re: 4, lx: small ? 34 : 62}), G = {...G0, ph: min(G0.ph, small ? 17 : 34), pitch: min((G0.xe - G0.xs) / 27, (small ? 17 : 34) * .55)}; ladder(g, m, G, {txt: n => `${e0 + 26 * n}`}); if (!i || done) crowd(g, m, G, q, {bar: 300}); else for (let n = 0; n < 5; n++) pen.text(g, '?', G.xs + (G.xe - G.xs) * .4, G.Y(26 * n) - G.ph * .5, small ? 16 : 26, {halo: 0, c: RC, w: 700}); pill(g, m, e0 ? '바닥을 100으로' : '바닥을 0으로', G.xs + (G.xe - G.xs) * .62, G.top + (small ? 0 : 4), DC, {px: 17}); });
  };
  /* 공기: 높이마다의 분자 */
  const air = (g, m, done) => {
    const {small, mem} = m, R = room(m), B = {x: R.x + (small ? 44 : 96), y: R.y + (small ? 4 : 10), w: R.w - (small ? 50 : 120), h: R.h - (small ? 16 : 34)}, top = 28, Y = z => B.y + B.h - B.h * z / top, H = M.scale() / 1000; g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, 8); g.clip(); pen.fade(g, B.x, B.y, B.w, B.h, '#5d86bd', '#a9cbe8', '#dcebf6');
    if (done) { const x = B.x + B.w * .2, w = B.w * .17, y = Y(8.85); pen.area(g, [[x - w, Y(0)], [x - w * .55, Y(4.2)], [x - w * .3, Y(5.4)], [x, y], [x + w * .22, Y(6.6)], [x + w * .5, Y(4.6)], [x + w, Y(0)]], '#7d8fa3'); pen.area(g, [[x - w * .3, Y(5.4)], [x, y], [x + w * .22, Y(6.6)], [x + w * .08, Y(6)], [x - w * .06, Y(6.5)], [x - w * .16, Y(5.7)]], '#f5f9fc'); }
    mem.air.forEach((a, i) => pen.dot(g, B.x + B.w * (.02 + .96 * (((a.x % 1) + 1) % 1)), Y(a.z) - 3, small ? 2.6 : 4.6, i % 5 ? '#23406e' : '#b3402c')); g.restore(); pen.box(g, B.x, B.y + B.h, B.w, small ? 5 : 9, 2, '#7d9a5c');
    for (const z of [0, 10, 20]) { pen.line(g, [[B.x - (small ? 5 : 8), Y(z)], [B.x, Y(z)]], '#7c8893', 1.6); pen.text(g, done || !z ? (small ? `${z}` : `${z} km`) : '', B.x - (small ? 9 : 14), Y(z), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft, w: 600}); } const y = Y(H); pen.line(g, [[B.x, y], [B.x + B.w, y]], '#fff', small ? 1.8 : 3, [8, 6]); pill(g, m, done ? `${small ? '' : '비율 37%, '}약 8.5 km` : '비율이 37%가 되는 높이 ?', B.x + B.w * (done ? .7 : .5), y - (small ? 16 : 28), KT, {px: 18}); if (done) word(g, m, small ? '에베레스트' : '에베레스트 8.8 km', B.x + B.w * .2, Y(0) - (small ? 11 : 20), '#fff', {px: 15}); word(g, m, '점 하나는 아주 많은 분자예요', B.x + B.w - (small ? 8 : 16), B.y + (small ? 13 : 22), '#fff', {al: 'right', w: 500}); if (small) word(g, m, 'km', B.x - 9, B.y + 8, C.soft, {al: 'right'});
  };

  const rungs = {
    k: '사다리', nick: '에너지 사다리', s: {T: 300, d: 26}, b: {T: 300, d: 26}, act: 'T', cols: '1fr .9fr 1.15fr 1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: 'K', min: 100, max: 1000, step: 10, x0: 0, c: C.red},
      d: {i: 1, at: [0, 1], n: '칸의 간격', u: 'meV', min: 10, max: 80, step: 2, x0: 0, c: DC},
      kT: {at: [1, 0], n: '열의 크기 kT', u: 'meV', d: 1, c: KC, t: KT, f: s => KTT(s.T), e: s => `0.0862 × ${tint(C.red, num(s.T) + ' K')}`},
      r: {at: [2, .5], n: '한 칸 위는 아래의', u: '배', d: 2, c: RC, lo: () => 0, hi: () => 1, f: s => M.ratio(s.d, max(s.T, 1)), e: s => `e<sup>−${tint(DC, num(s.d))}/${tint(KT, num(KTT(s.T), 1))}</sup>`},
      p0: {at: [3, .5], n: '바닥에 선 비율', u: '%', c: PC, lo: () => 0, hi: () => 100, f: s => 100 * M.p(0, s.d, max(s.T, 1)), e: s => `1 − ${tint(RC, num(M.ratio(s.d, s.T), 2))}`},
    },
    l: [['T', 'kT'], ['kT', 'r'], ['d', 'r', '칸의 간격을 kT로 나눠요'], ['r', 'p0', '위로 끝없는 사다리']],
    steps: [
      {
        k: '예상', h: '마음대로 오르내리면<br>칸마다 몇 명씩 서게 될까요?', p: '사람 하나가 뜨거운 열원에 닿은 작은 계예요. 선 칸이 그 계의 에너지고요. 열원과 에너지를 주고받으며 오르내려요.',
        s: {T: 300, d: 26}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['칸마다 똑같이 선다', '높은 칸일수록 적게 선다', '모두 바닥으로 내려온다'],
        a: {h: '높은 칸일수록<br>적게 서요', show: [], ui: {first: 2}, enter: m => { m.mem.q = gather(Array.from({length: 40}, (_, i) => i % 5)); }, p: ['고르게 세워 놓아도 곧 아래로 몰려요. 그래도 위 칸이 비지는 않아요.', '맞아요. 고르게 세워 놓아도 곧 아래로 몰려요. 그래도 위 칸이 비지는 않아요.', '대부분 내려오지만 몇 명은 늘 위에 있어요. 열원이 에너지를 조금씩 내주기 때문이에요.']}, go: '왜 위가 적을까요?',
      },
      {
        k: '열원', h: '한 칸 오를 때마다<br>열원의 방법이 줄어요', p: '한 칸 오르려면 열원에서 26 meV를 가져가야 해요. 그러면 열원이 남은 에너지를 나눌 방법이 0.37배로 줄어요. 방법이 적은 모습은 그만큼 드물게 나와요.',
        s: {T: 300, d: 26}, show: ['kT', 'r'], lit: ['d', 'kT', 'r'], fix: 1, ui: {take: 1},
      },
      {
        k: '배수', h: '몇 번째 칸이든<br>똑같은 배수로 줄어요', p: '열원은 아주 커서 몇 번을 내줘도 줄어드는 배수가 같아요. 그래서 1, 0.37, 0.13으로 이어져요. 이 비율을 <b>볼츠만 인자 e<sup>−E/kT</sup></b>라고 해요.',
        s: {T: 300, d: 26}, show: ['kT', 'r'], lit: ['d', 'kT', 'r'], fix: 1, ui: {fac: 1},
      },
      {
        k: '온도', h: '뜨거워지면<br>높은 칸에도 많이 올라가요', p: 'kT는 열원이 쉽게 내주는 에너지의 크기예요. 150 K에서는 13 meV라 한 칸도 버겁고, 600 K에서는 52 meV라 두 칸도 쉽게 올라요.',
        s: {T: 600, d: 26}, show: ['kT', 'r', 'p0'], lit: ['T', 'kT', 'r', 'p0'], fix: 1, ui: {warm: 1},
      },
      {
        k: '간격', h: '칸이 넓으면 바닥에 몰리고<br>촘촘하면 퍼져 서요', p: '비율을 정하는 것은 몇 번째 칸인지가 아니라 에너지의 높이예요. 그래서 줄어드는 곡선은 똑같고, 그 아래에 칸이 몇 개 들어가는지만 달라요.',
        s: {T: 300, d: 52}, act: 'd', show: ['kT', 'r', 'p0'], lit: ['d', 'r', 'p0'], fix: 1, ui: {gap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `한 칸 오를 때마다<br>${pc(M.ratio(s.d, s.T))}로 줄어요`, p: '첫 칸의 손잡이를 끌어 간격을 바꾸고 막대로 온도를 바꿔 보세요. 옅은 막대는 오래 지켜본 평균이에요. <b>p ∝ e<sup>−E/kT</sup></b>',
        s: {T: 400, d: 30}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '위 칸에 아래 칸의 절반이<br>서도록 온도를 맞춰 보세요', p: '간격은 36 meV예요. 절반이 되는 kT를 먼저 구해 보세요. k = 0.0862 meV/K, ln 2 = 0.693이에요.',
            s: {T: 300, d: 36}, b: {T: 300, d: 36}, show: [], fix: ['d'], ui: {half: 1}, after: {half: 2}, btn: '확인하기', ok: m => abs(M.ratio(m.s.d, m.s.T) - .5) < .003, no: m => (M.ratio(m.s.d, m.s.T) < .5 ? '위 칸에 선 사람이 아직 절반보다 적어요.' : '위 칸에 선 사람이 절반보다 많아졌어요.'),
            yes: '맞았어요. 약 600 K이에요', yp: '36/kT = ln 2이니 kT = 36 ÷ 0.693 = 52 meV예요. 52 ÷ 0.0862로 약 600 K이 나와요.',
          },
          {
            h: '300 K에서 60 meV 위 칸에는<br>아래 칸의 몇 %가 있을까요?', p: '300 K에서 kT는 약 26 meV예요. e<sup>−2.3</sup>은 약 0.1이에요.',
            s: {T: 300, d: 60}, b: {T: 300, d: 60}, show: [], lit: [], keep: 1, fix: 1, ui: {ten: 1}, after: {ten: 2}, then: m => { m.mem.q = gather(M.crowd(40, 60, 300)); }, ask: ['약 10%', '약 43%', '약 90%'], ok: 0,
            yes: '맞았어요. 약 10%예요', yp: '60 ÷ 26 = 2.3이라서 e<sup>−2.3</sup> = 0.1이에요. 간격이 kT의 2.3배면 열에 하나만 올라가요.',
            why: ['', '26 ÷ 60을 그대로 적은 값이에요. 나눈 값을 e의 지수에 넣어야 해요.', '올라가지 못한 쪽을 센 값이에요.'],
          },
          {
            h: '바닥의 에너지를 0이 아니라<br>100 meV로 잡으면 달라질까요?', p: '모든 칸의 에너지가 100씩 커졌어요. 온도와 간격은 그대로예요.',
            s: {T: 300, d: 26}, b: {T: 300, d: 26}, show: [], lit: [], keep: 1, fix: 1, ui: {zero: 1}, after: {zero: 2}, ask: ['바닥에 더 몰린다', '비율은 그대로이다', '위 칸에 더 많아진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '모든 막대가 똑같이 e<sup>−100/kT</sup>배가 돼요. 비율을 구하려고 나누면 지워져요. 칸 사이의 차이만 중요해요.',
            why: ['에너지가 커지면 드물어지는 것은 맞아요. 그런데 모든 칸이 똑같은 배수로 줄어요.', '', '사람을 위로 올린 것이 아니라 0을 어디로 볼지만 바꿨어요.'],
          },
          {
            h: '공기 분자가 37%로 줄어드는<br>높이는 얼마일까요?', p: '높이 h에서 분자의 에너지는 mgh예요. 공기가 어디서나 290 K이라고 보면 kT = 4.0 × 10<sup>−21</sup> J, 분자 하나는 4.8 × 10<sup>−26</sup> kg이에요.',
            s: {T: 300, d: 26}, b: {T: 300, d: 26}, show: [], lit: [], keep: 1, fix: 1, ui: {air: 1}, after: {air: 2}, ask: ['약 0.85 km', '약 8.5 km', '약 85 km'], ok: 1,
            yes: '맞았어요. 약 8.5 km예요', yp: 'mgh = kT인 높이예요. 4.0 × 10<sup>−21</sup> ÷ (4.8 × 10<sup>−26</sup> × 9.8) = 8500 m이에요. 에베레스트 꼭대기의 공기가 약 3분의 1인 까닭이에요.',
            why: ['건물 몇 층 높이마다 공기가 눈에 띄게 줄지는 않아요. 10의 몇 제곱인지 다시 세어 보세요.', '', '인공위성이 도는 높이에 가까워요. 10의 몇 제곱인지 다시 세어 보세요.'],
          },
        ],
      },
    ],
    enter(m) {
      const {ui, s} = m; m.mem = {}; const C0 = (d, T, N = 40) => gather(M.crowd(N, d, T)); if (ui.first) m.mem.q = gather([1]); else if (ui.warm) m.mem.q = C0(26, still ? 600 : 150); else if (ui.gap) { m.mem.q = C0(52, 300, 30); m.mem.q2 = C0(13, 300, 30); } else if (ui.zero) { m.mem.q = C0(26, 300, 30); m.mem.q2 = C0(26, 300, 30); } else if (ui.ten) m.mem.q = gather(Array(40).fill(0).slice(0, 36)); else if (ui.air) { const H = M.scale() / 1000; m.mem.air = Array.from({length: 110}, (_, i) => ({z: -H * log(1 - (i + .5) / 110), x: rnd(i, 5), v: rnd(i, 6) - .5})); } else m.mem.q = C0(m.step && m.step.s ? s.d : s.d, s.T);
    },
    tick(m, e) {
      const {ui, mem} = m; if (still && !ui.free && !ui.half) return; const {T, d} = this1(m);
      if (ui.air && mem.air) { const H = M.scale() / 1000, D = 5; for (const a of mem.air) { a.z += -D / H * e + sqrt(2 * D * e) * (sqrt(-2 * log(1 - Math.random())) * cos(TAU * Math.random())); if (a.z < 0) a.z = -a.z; a.x += a.v * e * .05; } return; }
      if (!mem.q || ui.take || ui.fac) return; if (ui.ten === 1) return; if (ui.first === 1) { mem.c = (mem.c || 0) + e; if (mem.c > .8) { mem.c = 0; const n = mem.q.P[0].n; hop(mem.q, 0, clamp(n + (Math.random() < .5 ? 1 : -1), 0, 4) === n ? (n ? n - 1 : 1) : clamp(n + (Math.random() < .5 ? 1 : -1), 0, 4)); } return; }
      if (ui.gap) { live(mem.q, e, 1.6, 52, 300); live(mem.q2, e, 1.6, 13, 300); return; } if (ui.zero) { live(mem.q, e, 1.6, 26, 300); if (ui.zero === 2) live(mem.q2, e, 1.6, 26, 300); return; }
      if (still) { const c = `${round(d)},${round(T)}`; if (mem.c !== c) { mem.c = c; mem.q = gather(M.crowd(40, d, T)); } return; } live(mem.q, e, ui.warm ? 3.4 : ui.first ? 1.5 : 2.2, ui.ten ? 60 : d, ui.ten ? 300 : T);
    },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 'd', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x, y) { const k = m.mem.at; m.set({d: clamp(round((k.y0 - y) / k.k / 2) * 2, 10, 80)}, 'd'); },
    draw(g, w, h, m) {
      const {ui, mem, s} = m; back(g, w, h); if (!mem.q && !ui.air) mem.q = gather(M.crowd(40, s.d, s.T)); if (ui.first) first(g, m, ui.first === 2); else if (ui.take) taking(g, m); else if (ui.fac) factor(g, m); else if (ui.warm) warming(g, m); else if (ui.gap) spacing(g, m); else if (ui.ten) gapQ(g, m, ui.ten === 2); else if (ui.zero) zeroQ(g, m, ui.zero === 2); else if (ui.air) air(g, m, ui.air === 2); else if (ui.half) bench(g, m, {bar: ui.half === 2 ? 1 : 0}); else bench(g, m, {knob: ui.free});
    },
  };

  /* ══ 2. 분배 함수 ══ 칸마다 e^(−E/kT) 길이의 막대. 모두 이은 길이가 Z (바닥 막대를 1 로) */
  const ZC = '#8a4a1f', R3 = M.ratio(26, 300), Z3 = M.Z(26, 300);
  const plank = (g, x, y, w, h, c, a = 1) => { if (w < .6) return; faint(g, a, () => { pen.box(g, x, y, w, h, min(4, w * .3), c); pen.box(g, x + 1, y + h * .12, max(0, w - 2), h * .16, 1, 'rgba(255,255,255,.28)'); }); };
  const gauge = (g, m, x, y, L1, top, o = {}) => { const {small} = m; pen.line(g, [[x, y], [x + L1 * top, y]], '#8b97a2', 1.7); for (let i = 0; i <= top + .001; i++) { pen.line(g, [[x + L1 * i, y - 4], [x + L1 * i, y + 4]], '#8b97a2', 1.7); pen.text(g, `${i}`, x + L1 * i, y + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: C.soft}); } void o; };
  /* 2-1. 막대를 내려 이어 붙인다 */
  const chain = (g, m, done) => {
    const {small} = m, R = room(m), [A, B] = stack(m, small ? .6 : .62), d = 26, G = stand(m, A, d, {E0: 118, re: small ? 6 : 20}), L1 = (R.w - (small ? 30 : 90)) / 2.15, W = min(L1, G.xe - G.xs), bh = min(small ? 17 : 32, d * G.k * .68), n = done ? 14 : 3, T0 = i => .5 + (done ? 2.6 : 2.4) * (1 - (done ? .62 : .72) ** i) / (1 - (done ? .62 : .72)) * .42, t = still ? 99 : m.t % (done ? 8.6 : 6.4), end = done ? 8.1 : 5.9, out = clamp((t - end) / .5, 0, 1); ladder(g, m, G); unit(g, m, G);
    const x0 = B.x + (small ? 15 : 45), yb = B.y + B.h * (small ? .36 : .38), h = small ? 24 : 42; gauge(g, m, x0, yb + h * .75, L1, 2); let x = x0; for (let i = 0; i < n; i++) { const w = L1 * R3 ** i, u = clamp((t - T0(i)) / .75, 0, 1), k = ease(u), y0 = G.Y(d * i) - bh - 1; if (i < 5) plank(g, G.xs, y0, W * R3 ** i, bh, lev(i), u > 0 ? .22 : 1); if (u > 0) plank(g, mix(G.xs, x, k), mix(max(y0, G.top - bh), yb - h / 2, k), mix(W * R3 ** i, w, k), mix(bh, h, k), lev(i), 1 - out); if (i < 3 && !small && u > .9) pen.text(g, trim(R3 ** i, 2), x + w / 2, yb, 17, {halo: 0, c: '#fff', w: 700}); x += w; }
    if (!done) { for (let i = 3; i < 5; i++) plank(g, G.xs, G.Y(d * i) - bh - 1, W * R3 ** i, bh, lev(i)); pen.text(g, '?', x + (small ? 16 : 30), yb, small ? 22 : 38, {halo: 0, c: ZC, w: 700}); } else { const q = clamp((t - 3.1) / .7, 0, 1) * (1 - out); faint(g, q, () => { pen.line(g, [[x0 + L1 * Z3, yb - h * .9], [x0 + L1 * Z3, yb + h * .75]], ZC, small ? 2 : 3); pill(g, m, `${num(Z3, 2)}에서 멈춰요`, x0 + L1 * Z3, yb - h * .9 - (small ? 11 : 18), ZC, {px: 18}); }); }
  };
  /* 2-2. Z 로 나누기 */
  const share = (g, m) => {
    const {small} = m, R = room(m), t = still ? 5 : m.t % 8.4, k = key(t, [[0, 0], [1.3, 0], [3.2, 1], [7.9, 1], [8.4, 0]]), L1 = (R.w - (small ? 20 : 60)) / 1.64, x0 = R.x + (small ? 10 : 30), h = small ? 38 : 64, y1 = R.y + R.h * .27, y2 = R.y + R.h * .74, y = mix(y1, y2, k), f = mix(1, 1 / Z3, k); const px = small ? 14 : 20;
    word(g, m, '막대를 모두 이은 길이', x0, y1 - h * .5 - (small ? 13 : 24), ZC, {al: 'left', px: 17}); pen.text(g, `Z = ${num(Z3, 2)}`, x0 + L1 * Z3, y1 - h * .5 - (small ? 13 : 24), small ? 15 : 21, {al: 'right', halo: 0, c: ZC, w: 700}); let x = x0, X = x0; for (let i = 0; i < 12; i++) { const w = L1 * R3 ** i; plank(g, x, y1 - h / 2, w, h, lev(i), .32); if (i < 3) pen.text(g, trim(R3 ** i, 2), x + w / 2, y1, px, {halo: 0, c: lev(i), w: 700}); x += w; }
    faint(g, k > .95 ? 1 : k * 1.05, () => { const yy = y2 + h / 2 + (small ? 10 : 18); pen.line(g, [[x0, yy], [x0 + L1, yy]], '#8b97a2', 1.7); for (let i = 0; i <= 4; i++) { const q = x0 + L1 * i / 4; pen.line(g, [[q, yy - 4], [q, yy + 4]], '#8b97a2', 1.7); pen.text(g, `${i * 25}%`, q, yy + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: C.soft, al: i ? 'center' : 'left'}); } word(g, m, '칸마다의 비율', x0, y2 - h * .5 - (small ? 13 : 24), PC, {al: 'left', px: 17}); });
    if (k > .01) for (let i = 0; i < 12; i++) { const w = L1 * R3 ** i * f; plank(g, X, y - h / 2, w, h, lev(i), min(1, k * 4)); if (i < 3) faint(g, clamp((k - .85) / .15, 0, 1), () => pen.text(g, pc(R3 ** i / Z3), X + w / 2, y, i === 2 ? (small ? 13 : 16) : px, {halo: 0, c: '#fff', w: 700})); X += w; }
    const a = clamp((k - .9) / .1, 0, 1); faint(g, a, () => pen.text(g, `÷ ${num(Z3, 2)}`, x0 + L1 * .5, (y1 + y2) / 2 - (small ? 2 : 4), small ? 16 : 24, {halo: 0, c: ZC, w: 700}));
  };
  /* 2-3. 지금 쓸 수 있는 칸의 수 */
  const usable = (g, m) => {
    const {small} = m, T = still ? 700 : key(m.t, [[0, 60], [1.4, 60], [4.8, 900], [7.6, 900], [9, 60]]), d = 26, {R, H} = plan(m, d), B0 = {x: R.x, y: R.y, w: R.w * (small ? .46 : .44), h: R.h - H.h - (small ? 3 : 5)}, G = stand(m, B0, d, {re: 4}), r = M.ratio(d, T), Z = M.Z(d, T), bh = min(small ? 17 : 30, d * G.k * .68), n = ladder(g, m, G); unit(g, m, G); bath(g, m, H, T); for (let i = 0; i <= n; i++) { const a = r ** i, y = G.Y(d * i) - bh - 1, W = G.xe - G.xs; pen.box(g, G.xs, y, W, bh, 4, 'rgba(70,60,80,.07)'); pen.box(g, G.xs, y, W, bh, 4, hex(lev(i), a * .96)); if (a > .004) pen.text(g, trim(a, 2), G.xs + W / 2, y + bh / 2, small ? 13 : 16, {halo: 0, c: a > .45 ? '#fff' : C.ink, w: 600}); }
    /* 상자 네 개에 차례로 채운다 */
    const Q = {x: B0.x + B0.w + (small ? 10 : 30), y: R.y + (small ? 2 : 8), w: R.w - B0.w - (small ? 12 : 40), h: B0.h - (small ? 2 : 8)}; card(g, Q.x, Q.y, Q.w, Q.h); const pt = small ? 46 : 84, gp = small ? 7 : 16, s = min((Q.w - gp * 5) / 4, Q.h - pt - gp * 1.5), x0 = Q.x + (Q.w - 4 * s - 3 * gp) / 2, hh = min(s * 1.5, Q.h - pt - gp * 1.6), y0 = Q.y + pt + (Q.h - pt - hh) / 2 - (small ? 4 : 8); pen.text(g, `Z = ${num(Z, 2)}`, Q.x + Q.w / 2, Q.y + (small ? 17 : 32), small ? 18 : 28, {halo: 0, c: ZC, w: 700}); word(g, m, '온전한 칸으로 치면', Q.x + Q.w / 2, Q.y + (small ? 36 : 62), C.soft, {px: 15});
    for (let b = 0; b < 4; b++) { const x = x0 + b * (s + gp); pen.box(g, x - 2, y0 - 2, s + 4, hh + 4, 5, '#d9c7b5'); pen.box(g, x, y0, s, hh, 4, '#fdfaf6'); } let z = 0; for (let i = 0; i < 40 && z < 4; i++) { let a = z, e = min(4, z + r ** i); z += r ** i; while (a < e - 1e-6) { const b = floor(a + 1e-9), q = min(e, b + 1); pen.box(g, x0 + b * (s + gp), y0 + hh * (1 - (q - b)), s, hh * (q - a) + .5, 1, lev(i)); a = q; } }
  };
  /* 2-4. ln Z 의 기울기 */
  const graph = (g, m, Q, o) => { const {small} = m, px = small ? 13 : 15, pl = small ? 14 : 30, pt = small ? 30 : 54, pb = small ? 24 : 42, X = v => Q.x + pl + (Q.w - pl - (small ? 12 : 26)) * (v - o.x[0]) / (o.x[1] - o.x[0]), y0 = Q.y + Q.h - pb, Y = v => y0 - (Q.h - pt - pb) * (v - o.y[0]) / (o.y[1] - o.y[0]); card(g, Q.x, Q.y, Q.w, Q.h); word(g, m, o.title, Q.x + (small ? 8 : 18), Q.y + (small ? 14 : 26), o.tc, {al: 'left'}); pen.line(g, [[X(o.x[0]), Q.y + pt - 8], [X(o.x[0]), y0], [X(o.x[1]) + 6, y0]], '#8b97a2', 1.7); word(g, m, o.xt, Q.x + Q.w - (small ? 8 : 18), Q.y + Q.h - (small ? 11 : 20), o.xc, {al: 'right'}); if (o.xl) word(g, m, o.xl, X(o.x[0]), Q.y + Q.h - (small ? 11 : 20), C.soft, {al: 'left', w: 500}); void px; return {X, Y, y0}; };
  const mark = (g, m, x, y, c) => { pen.dot(g, x, y, m.small ? 5.6 : 9, '#fff'); pen.dot(g, x, y, m.small ? 4.2 : 7, c); };
  const meanBar = (g, m, G, U, c, tx) => { const {small} = m, y = G.Y(U); pen.line(g, [[G.x0, y], [G.xe, y]], c, small ? 2.2 : 3.4, [7, 5]); pill(g, m, tx, G.xe, y - (small ? 13 : 22), c, {al: 'right', px: 17}); };
  const bars2 = (g, m, G, T, d, o = {}) => { const {small} = m, W = (G.xe - G.xs) * (o.k || .96), bh = min(small ? 15 : 28, d * G.k * .6); for (let i = 0; i * d * G.k < G.y0 - G.top + 6; i++) plank(g, G.xs, G.Y(i * d) - (o.mid ? bh / 2 : bh + 1), W * (o.p ? M.p(i, d, T) : M.ratio(d, T) ** i), bh, lev(i), o.a ?? 1); };
  const slope = (g, m) => {
    const {small} = m, b = still ? .0387 : key(m.t, [[0, .0774], [1.2, .0774], [4.2, .0387], [5.6, .0387], [7.6, .0166], [8.8, .0166], [9.6, .0774]]), T = 1 / b / M.KB, d = 26, {R, H} = plan(m, d), A = {x: R.x, y: R.y, w: R.w * (small ? .46 : .45), h: R.h - H.h - (small ? 12 : 22)}, G = stand(m, A, d, {re: small ? 2 : 6, E0: 112}), U = M.U(d, T); ladder(g, m, G); unit(g, m, G); bath(g, m, H, T); bars2(g, m, G, T, d, {mid: 1}); meanBar(g, m, G, U, KT, `평균 ${num(U)}`);
    const Q = {x: A.x + A.w + (small ? 8 : 22), y: R.y, w: R.w - A.w - (small ? 8 : 22), h: A.h}, K = graph(g, m, Q, {x: [0, .085], y: [0, 1.5], title: 'ln Z', tc: ZC, xt: '1/kT', xc: KT, xl: '뜨거움'}); g.save(); g.beginPath(); g.rect(Q.x, Q.y + (small ? 22 : 38), Q.w, Q.h); g.clip(); pen.line(g, poly(v => [K.X(v), K.Y(M.lnZ(d, v))], .0085, .084, 80), ZC, small ? 2.6 : 4.2); const y = M.lnZ(d, b), dd = min(.022, b * .8, .086 - b); pen.line(g, [[K.X(b - dd), K.Y(y + U * dd)], [K.X(b + dd), K.Y(y - U * dd)]], C.red, small ? 2.4 : 3.8); g.restore(); mark(g, m, K.X(b), K.Y(y), ZC); pill(g, m, `기울기 −${num(U)}`, K.X(.055), K.Y(1.12), C.red, {px: 18});
  };
  /* 2-5. 계 하나의 에너지가 출렁인다 */
  const wobble = (g, m) => {
    const {small, mem} = m, [A, B] = split(m, small ? .54 : .54), T = mem.T ?? 40, d = 26, K = graph(g, m, A, {x: [-6, 0], y: [0, 135], title: small ? '계 하나의 에너지' : '계 하나의 에너지가 출렁이는 모습', tc: PC, xt: '시간', xc: C.soft}), U = M.U(d, T), sg = M.spread(d, T), L = mem.log || []; for (let i = 0; i <= 5; i++) pen.line(g, [[K.X(-6), K.Y(26 * i)], [K.X(0), K.Y(26 * i)]], '#f0ebe4', 1.2);
    const P = []; for (let i = 0; i < L.length; i++) { const [t0, n] = L[i], x0 = max(-6, t0 - mem.now), x1 = i + 1 < L.length ? L[i + 1][0] - mem.now : 0; if (x1 < -6) continue; P.push([K.X(x0), K.Y(26 * n)], [K.X(x1), K.Y(26 * n)]); } if (P.length > 1) pen.line(g, P, PC, small ? 1.8 : 2.8); pen.box(g, K.X(-6), K.Y(U + sg), K.X(0) - K.X(-6), K.Y(max(0, U - sg)) - K.Y(U + sg), 2, 'rgba(160,58,148,.14)'); pill(g, m, `σ = ${num(sg)} meV`, K.X(small ? -2.4 : -3), K.Y(118), RC, {px: 17});
    const Q = graph(g, m, B, {x: [0, 320], y: [0, 19], title: small ? '평균 에너지 U' : '평균 에너지 U', tc: KT, xt: '온도', xc: C.red}), c = M.heat(d, T) * M.KB, dd = min(64, T * .8, 328 - T); pen.line(g, poly(v => [Q.X(v), Q.Y(v < 8 ? 0 : M.U(d, v))], 0, 320, 80), KC, small ? 2.6 : 4.2); pen.line(g, [[Q.X(T - dd), Q.Y(U - c * dd)], [Q.X(T + dd), Q.Y(U + c * dd)]].map(p => [p[0], min(p[1], Q.y0 + 20)]), C.red, small ? 2.4 : 3.8); mark(g, m, Q.X(T), Q.Y(U), KC); pill(g, m, `기울기 ${num(M.heat(d, T), 2)} k`, Q.X(small ? 130 : 100), Q.Y(16), C.red, {px: 18});
  };
  /* 2-6. 자유 에너지 */
  const freeE = (g, m) => {
    const {small} = m, [A, B] = split(m, small ? .58 : .56), T = still ? 600 : key(m.t, [[0, 100], [1, 100], [4.6, 600], [7.6, 600], [8.8, 100]]), d = 26, U = M.U(d, T), TS = M.TS(d, T), F = M.F(d, T), kt = M.kT(T), lz = log(M.Z(d, T)); card(g, A.x, A.y, A.w, A.h); const yt = A.y + (small ? 40 : 72), yb = A.y + A.h - (small ? 12 : 26), Y = v => yt + (yb - yt) * (46 - v) / 100, cw = A.w / 3, X = i => A.x + cw * (i + .5), bw = min(cw * .46, 84); pen.line(g, [[A.x + 10, Y(0)], [A.x + A.w - 10, Y(0)]], '#8b97a2', 1.7); pen.text(g, '0', A.x + (small ? 8 : 16), Y(0) - (small ? 9 : 13), small ? 13 : 15, {halo: 0, c: C.soft}); [['평균 U', KT], [small ? '−TS' : '빼기 TS', C.red], ['F', PC]].forEach(([nm, c], i) => word(g, m, nm, X(i), A.y + (small ? 15 : 27), c, {px: 18, ps: 14}));
    pen.box(g, X(0) - bw / 2, Y(U), bw, Y(0) - Y(U), 2, KC); pen.box(g, X(1) - bw / 2, Y(U), bw, Y(U - TS) - Y(U), 2, hex(C.red, .8)); pen.box(g, X(2) - bw / 2, Y(0), bw, Y(F) - Y(0), 2, PC); pen.line(g, [[X(0) + bw / 2, Y(U)], [X(1) - bw / 2, Y(U)]], '#8b97a2', 1.4, [4, 4]); pen.line(g, [[X(1) + bw / 2, Y(F)], [X(2) - bw / 2, Y(F)]], '#8b97a2', 1.4, [4, 4]); const lab = (v, x, y, c) => pen.text(g, num(v), x, y, small ? 14 : 19, {halo: 3, c, w: 700}); lab(U, X(0), Y(U) - (small ? 10 : 15), KT); lab(-TS, X(1), Y(U) - (small ? 10 : 15), C.red); lab(F, X(2), Y(0) - (small ? 10 : 15), PC);
    card(g, B.x, B.y, B.w, B.h); const s = min((B.w - (small ? 40 : 90)) / 56, (B.h - (small ? 74 : 130)) / 62), x = B.x + (B.w - 56 * s) / 2 + (small ? 8 : 16), y = B.y + B.h - (small ? 30 : 52), w = kt * s, h = lz * 62 * s; word(g, m, 'kT × ln Z의 넓이', B.x + B.w / 2, B.y + (small ? 15 : 27), PC, {px: 17}); pen.box(g, x, y - h, w, h, 2, hex(PC, .75)); pen.span(g, x, y + (small ? 6 : 11), x + w, y + (small ? 6 : 11), KC, small ? 2 : 3, 4); word(g, m, `kT ${num(kt)}`, x + max(w / 2, small ? 20 : 30), y + (small ? 19 : 32), KT, {px: 17}); pen.span(g, x - (small ? 6 : 12), y, x - (small ? 6 : 12), y - h, ZC, small ? 2 : 3, 4); word(g, m, `ln Z ${num(lz, 2)}`, x + (small ? 0 : 6), y - h - (small ? 11 : 20), ZC, {al: 'left', px: 17}); if (w > (small ? 34 : 60) && h > (small ? 24 : 40)) pen.text(g, num(-F), x + w / 2, y - h / 2, small ? 17 : 26, {halo: 0, c: '#fff', w: 700});
  };
  /* 바꿔 보기: 사다리의 막대와 이은 길이 */
  const wall = (g, m, o = {}) => {
    const {small, s, mem} = m, R = room(m), hb = small ? 24 : 42, [A, B] = stack(m, small ? .58 : .6, {...R, h: R.h - hb - (small ? 3 : 5)}), T = s.T, d = s.d, Z = M.Z(d, T), r = M.ratio(d, T), G = stand(m, A, d, {E0: small ? 144 : 130, re: small ? 44 : 84}), top = Z < 1.95 ? 2 : Z < 3.9 ? 4 : Z < 7.9 ? 8 : 16, L1 = (R.w - (small ? 30 : 80)) / top, bh = min(small ? 17 : 32, d * G.k * .68); bath(g, m, {x: R.x + (small ? 0 : 20), y: R.y + R.h - hb, w: R.w - (small ? 0 : 40), h: hb}, T); ladder(g, m, G); unit(g, m, G); ruler(g, m, G, T); const W = G.xe - G.xs, u = still ? 9 : m.t * 1.1 % 7.2;
    for (let i = 0; i * d * G.k < G.y0 - G.top + 6; i++) plank(g, G.xs, G.Y(i * d) - bh - 1, W * r ** i, bh, lev(i)); const x0 = B.x + (small ? 15 : 40), y = B.y + B.h * (small ? .42 : .4), h = small ? 24 : 42; gauge(g, m, x0, y + h * .75, L1, top); let x = x0; if (o.hide) { plank(g, x0, y - h / 2, L1, h, lev(0)); pen.text(g, '+ ?', x0 + L1 + (small ? 24 : 44), y, small ? 19 : 32, {halo: 0, c: ZC, w: 700}); for (let i = 0; i < 1; i++) void i; }
    else { for (let i = 0; i < 90 && L1 * r ** i > .4; i++) { const w = L1 * r ** i, k = clamp((u - .3 - .32 * min(i, 6)) / .6, 0, 1); plank(g, x, y - h / 2, w, h, lev(i)); if (!still && i * d * G.k < G.y0 - G.top && k > 0 && k < 1) { const e = ease(k); plank(g, mix(G.xs, x, e), mix(G.Y(i * d) - bh - 1, y - h / 2, e), mix(W * r ** i, w, e), mix(bh, h, e), lev(i), .6); } x += w; } pill(g, m, `Z = ${num(Z, 2)}`, x + (small ? 10 : 18), y, ZC, {al: 'left', px: 19}); } if (o.knob) { const k = KN(m, G); mem.at = {...k, k: G.k, y0: G.y0}; pen.knob(g, k.x, k.y, DC, 'y', m.hot || m.hold, small ? 11 : 14); }
  };
  /* 문제 1: 위 칸이 세 겹 */
  const triple = (g, m, done) => {
    const {small, mem} = m, R = room(m), yb = R.y + R.h * .9, yu = R.y + R.h * .46, W = R.w, h = small ? 27 : 50, x0 = R.x + W * .05, L = W * .26, gap = W * .05, X = i => x0 + i * (L + gap), t = m.t; pen.line(g, [[X(0), yb], [X(1) + L * .78, yb]], WOOD, small ? 4 : 7); for (let i = 0; i < 3; i++) pen.line(g, [[X(i), yu], [X(i) + L, yu]], WOOD, small ? 4 : 7); pen.arrow(g, X(2) + L * .16, yb, X(2) + L * .16, yu + 8, DC, small ? 3 : 5); pen.text(g, '막대 0.2', X(2) + L * .16 + (small ? 8 : 16), (yb + yu) / 2 + 2, small ? 14 : 18, {al: 'left', halo: 0, c: DC, w: 600});
    const q = mem.tri, LL = X(1) + L * .78 - X(0); if (q) q.forEach((p, i) => { const s = p.s, row = q.slice(0, i).filter(z => z.s === s).length, tx = X(s ? s - 1 : 0) + (s ? L : LL) * (.03 + .94 * (row + .5) / (s ? 7 : 24)), ty = s ? yu : yb; p.x = p.x == null || still ? tx : p.x + (tx - p.x) * .16; p.y = p.y == null || still ? ty : p.y + (ty - p.y) * .16; if (done || !s) person(g, p.x, p.y - (small ? 2 : 4), h, lev(s ? 2 : 0), abs(ty - p.y) > h * .2); }); if (!done) for (let i = 0; i < 3; i++) pen.text(g, '?', X(i) + L / 2, yu - h * .5, small ? 20 : 34, {halo: 0, c: RC, w: 700}); else { pill(g, m, '셋을 합치면 37.5%', X(1) + L / 2, yu - h - (small ? 16 : 30), RC, {px: 20}); pill(g, m, '62.5%', X(0) + LL / 2, yb - h - (small ? 14 : 26), PC, {px: 20}); } void t;
  };
  /* 문제 3: 두 겹 바닥을 식히기 */
  const twin = (g, m, done) => { const {small} = m, T = still ? (done ? 20 : 300) : done ? key(m.t, [[0, 300], [3, 12], [200, 12]]) : key(m.t, [[0, 300], [1, 300], [3.4, 150], [5, 150], [6.4, 300]]), {R, H} = plan(m, 40), B0 = {x: R.x, y: R.y, w: R.w * .5, h: R.h - H.h - (small ? 3 : 5)}, L = R.w * .44, h = small ? 20 : 36, x0 = R.x + (small ? 8 : 30), ys = [H.y - 6 - h, H.y - 6 - h - B0.h * .42, H.y - 6 - h - B0.h * .78], a = [1, exp(-40 / KTT(T)), exp(-90 / KTT(T))]; bath(g, m, H, T); const gs = [2, 1, 1]; let Z = 0; ys.forEach((y, i) => { for (let j = 0; j < gs[i]; j++) { const x = x0 + j * (L * .5 + (small ? 6 : 12)), w = L * .5; pen.box(g, x, y, w, h, 4, 'rgba(70,60,80,.08)'); pen.box(g, x, y, w, h, 4, hex(lev(i * 2), a[i] * .95)); pen.text(g, i ? trim(a[i], 2) : '1', x + w / 2, y + h / 2, small ? 14 : 18, {halo: 0, c: a[i] > .45 ? '#fff' : C.ink, w: 700}); Z += a[i]; } }); word(g, m, '똑같은 에너지의 바닥 두 칸', x0, ys[0] - (small ? 10 : 18), PC, {al: 'left', px: 16}); const q = {x: R.x + R.w * .56, y: R.y + R.h * .12, w: R.w * .42, h: R.h * .52}; card(g, q.x, q.y, q.w, q.h); word(g, m, '분배 함수', q.x + q.w / 2, q.y + q.h * .24, ZC, {px: 18}); pen.text(g, done ? `Z = ${num(Z, 2)}` : 'Z = ?', q.x + q.w / 2, q.y + q.h * .6, small ? 24 : 42, {halo: 0, c: ZC, w: 700}); };
  /* 문제 4: 두 계의 짝 */
  const product = (g, m, done) => {
    const {small} = m, R = room(m), A = [1, .5, .25], B = [1, .4], za = 1.75, zb = 1.4, s = min((R.w - (small ? 120 : 260)) / za, (R.h - (small ? 80 : 150)) / zb), x0 = R.x + (R.w - za * s) / 2 + (small ? 16 : 30), y0 = R.y + (small ? 50 : 86), t = still ? 99 : m.t % 8.5, th = small ? 13 : 24; word(g, m, `계 ㄱ의 막대, 합 1.75`, x0 + za * s / 2, y0 - th - (small ? 22 : 36), PC, {px: 17}); let x = x0; A.forEach((a, i) => { plank(g, x, y0 - th - (small ? 5 : 9), a * s, th, lev(i)); x += a * s; }); let y = y0; B.forEach((b, j) => { pen.box(g, x0 - th - (small ? 5 : 9), y, th, b * s, 4, [DC, '#5a9a6e'][j]); y += b * s; }); word(g, m, '계 ㄴ,', x0 - th - (small ? 10 : 20), y0 + zb * s / 2 - (small ? 8 : 13), DC, {al: 'right', px: 17}); word(g, m, '합 1.4', x0 - th - (small ? 10 : 20), y0 + zb * s / 2 + (small ? 8 : 13), DC, {al: 'right', px: 17});
    let k = 0, yy = y0; B.forEach((b, j) => { let xx = x0; A.forEach((a, i) => { const u = done ? (still ? 1 : ease((t - .4 - k * .5) / .5)) : 0, w = a * s, h = b * s; pen.box(g, xx + 1, yy + 1, w - 2, h - 2, 3, '#efe7de'); if (u > 0) { faint(g, u, () => { pen.box(g, xx + 1, yy + 1, w - 2, h - 2, 3, hex(ZC, .32 + .5 * a * b)); if (w > 30 && h > 20) pen.text(g, trim(a * b, 2), xx + w / 2, yy + h / 2, min(small ? 14 : 19, max(13, w * .36)), {halo: 0, c: '#fff', w: 700}); }); } k++; xx += w; }); yy += b * s; }); if (!done) { const p = floor((still ? 0 : m.t) / .9) % 6, i = p % 3, j = floor(p / 3), q = x0 + A.slice(0, i).reduce((a, b) => a + b, 0) * s, r = y0 + B.slice(0, j).reduce((a, b) => a + b, 0) * s; g.strokeStyle = C.red; g.lineWidth = small ? 2 : 3.4; g.strokeRect(q + 2, r + 2, A[i] * s - 4, B[j] * s - 4); pen.text(g, '?', x0 + s / 2, y0 + s / 2, small ? 36 : 64, {halo: 0, c: ZC, w: 700}); } else pill(g, m, '넓이 1.75 × 1.4 = 2.45', x0 + za * s / 2, y0 + zb * s + (small ? 15 : 30), ZC, {px: 19});
  };

  const whole = {
    k: '분배 함수', nick: '하나로 모은 분배 함수', s: {T: 300, d: 26}, b: {T: 300, d: 26}, act: 'T', fork: 'Z', cols: '1fr 1.1fr 1.1fr 1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: 'K', min: 100, max: 1000, step: 10, x0: 0, c: C.red},
      d: {i: 1, at: [0, 1], n: '칸의 간격', u: 'meV', min: 10, max: 80, step: 2, x0: 0, c: DC},
      Z: {at: [1, .5], n: '분배 함수 Z', u: '칸', d: 2, c: ZC, lo: () => 0, f: s => M.Z(s.d, max(s.T, 8)), e: s => { const r = M.ratio(s.d, s.T); return `1 + ${num(r, 2)} + ${num(r * r, 2)} + …`; }},
      U: {at: [2, 0], n: '평균 에너지', u: 'meV', d: 1, c: KC, t: KT, lo: () => 0, f: s => M.U(s.d, max(s.T, 8)), e: s => `${tint(DC, num(s.d))} ÷ (e<sup>${num(s.d / KTT(s.T), 2)}</sup> − 1)`},
      F: {at: [2, 1], n: '자유 에너지', u: 'meV', d: 1, c: PC, hi: () => 0, lo: s => 1.1 * min(M.F(s.d, 1000), M.F(s.d, s.T)), f: s => M.F(s.d, max(s.T, 8)), e: s => `−${num(KTT(s.T), 1)} × ln ${tint(ZC, num(M.Z(s.d, s.T), 2))}`},
      C: {at: [3, 0], n: '열용량', u: 'k', d: 2, c: C.red, lo: () => 0, hi: () => 1.1, f: s => M.heat(s.d, max(s.T, 8)), e: s => `(σ ÷ kT)² = (${num(M.spread(s.d, s.T))} ÷ ${num(KTT(s.T))})²`},
    },
    l: [['T', 'Z'], ['d', 'Z'], ['Z', 'U', '로그로'], ['Z', 'F'], ['U', 'C', '데울 때 느는 정도']],
    steps: [
      {
        k: '예상', h: '막대를 모두 이어 붙이면<br>얼마나 길어질까요?', p: '칸마다 e<sup>−E/kT</sup> 길이의 막대가 있어요. 바닥 막대가 1이고 한 칸 오를 때마다 0.37배예요. 사다리는 위로 끝없이 이어져요.',
        s: {T: 300, d: 26}, show: [], lit: [], fix: 1, ui: {chain: 1}, ask: ['끝없이 길어진다', '어떤 길이에서 멈춘다', '3개를 이으면 끝이다'],
        a: {h: '1.58에서<br>멈춰요', show: [], ui: {chain: 2}, p: ['칸은 끝이 없지만 막대가 너무 빨리 짧아져요. 더해도 더해도 1.58을 넘지 못해요.', '맞아요. 칸은 끝이 없어도 막대가 빨리 짧아져서 1.58을 넘지 못해요.', '넷째, 다섯째 막대도 있어요. 다만 아주 짧아서 더해도 1.58까지만 가요.']}, go: '이 길이는 무엇일까요?',
      },
      {
        k: '비율', h: '모두 이은 길이로 나누면<br>칸마다의 비율이 돼요', p: '바닥은 1 ÷ 1.58 = 63%, 한 칸 위는 0.37 ÷ 1.58 = 23%예요. 모두 더하면 꼭 100%가 되지요. 이 길이를 <b>분배 함수 Z</b>라고 해요.',
        s: {T: 300, d: 26}, show: ['Z'], lit: ['T', 'd', 'Z'], fix: 1, ui: {share: 1},
      },
      {
        k: '쓰는 칸', h: 'Z는 지금 쓸 수 있는<br>칸의 수쯤 돼요', p: '60 K에서는 바닥만 쓰니 1이에요. 900 K이 되면 위 칸까지 쓰며 3.5가 돼요. 잘 못 올라가는 칸은 0.37칸처럼 덜 세는 셈이에요.',
        s: {T: 900, d: 26}, show: ['Z'], lit: ['T', 'd', 'Z'], fix: 1, ui: {use: 1},
      },
      {
        k: '평균', h: 'ln Z의 기울기가<br>평균 에너지예요', p: '식히면 막대가 짧아지는데 높은 칸일수록 더 많이 짧아져요. 그래서 Z가 줄어드는 정도에 칸의 에너지가 담겨요. <b>U = −Δln Z ÷ Δ(1/kT)</b>',
        s: {T: 300, d: 26}, show: ['Z', 'U'], lit: ['T', 'Z', 'U'], fix: 1, ui: {slope: 1},
      },
      {
        k: '출렁임', h: '크게 출렁이는 온도일수록<br>열을 많이 받아요', p: '찬 계는 바닥에 붙어 있어 조금 데워도 그대로예요. 오르내리는 폭 σ가 커지면 U도 가파르게 늘어요. <b>C = k(σ/kT)²</b>',
        s: {T: 300, d: 26}, show: ['Z', 'U', 'C'], lit: ['T', 'U', 'C'], fix: 1, ui: {wob: 1},
      },
      {
        k: '자유 에너지', h: '쓸 수 있는 칸이 늘면<br>자유 에너지는 내려가요', p: 'U에서 TS를 뺀 것이 F예요. Z 하나만 알면 <b>F = −kT ln Z</b>로 바로 나와요. 오른쪽 네모의 넓이가 F의 크기예요.',
        s: {T: 600, d: 26}, show: ['Z', 'U', 'F'], lit: ['T', 'Z', 'U', 'F'], fix: 1, ui: {free2: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const z = M.Z(s.d, s.T); return z < 1.05 ? '바닥 한 칸만<br>쓰고 있어요' : `Z = ${num(z, 2)}<br>약 ${num(z, 1)}칸을 쓰는 셈이에요`; }, p: '온도를 올리거나 간격을 좁혀 보세요. 아래의 이은 막대가 길어지고 자유 에너지가 내려가요. <b>Z = Σ e<sup>−E/kT</sup></b>',
        s: {T: 500, d: 26}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '위 칸이 세 겹이면<br>위에 있을 비율은 얼마일까요?', p: '바닥은 한 칸, 그 위에 에너지가 똑같은 칸이 셋이에요. 위 칸 하나의 e<sup>−E/kT</sup>은 0.2예요.',
            s: {T: 300, d: 26}, show: [], lit: [], keep: 1, fix: 1, ui: {tri: 1}, after: {tri: 2}, then: m => { m.mem.tri.forEach((p, i) => { p.s = i % 8 < 5 ? 0 : 1 + i % 3; }); }, ask: ['약 17%', '37.5%', '60%'], ok: 1,
            yes: '맞았어요. 37.5%예요', yp: 'Z = 1 + 3 × 0.2 = 1.6이에요. 위는 셋을 합쳐 0.6이니 0.6 ÷ 1.6 = 37.5%예요. 겹친 칸은 겹친 만큼 더 세요.',
            why: ['위 칸을 하나로 센 0.2 ÷ 1.2예요. 똑같은 에너지의 칸이 셋이나 있어요.', '', '막대를 더하기만 했어요. 모두 더한 길이로 나눠야 비율이 돼요.'],
          },
          {
            h: 'Z가 1.5가 되도록<br>온도를 맞춰 보세요', p: '간격은 38 meV예요. 1 ÷ (1 − r) = 1.5이면 r은 얼마일까요? k = 0.0862 meV/K, ln 3 = 1.10이에요.',
            s: {T: 250, d: 38}, b: {T: 250, d: 38}, show: [], fix: ['d'], ui: {aim: 1}, after: {aim: 2}, btn: '확인하기', ok: m => abs(M.Z(m.s.d, m.s.T) - 1.5) < .01, no: m => (M.Z(m.s.d, m.s.T) < 1.5 ? '아직 1.5보다 짧아요. 위 칸을 더 써야 해요.' : '1.5보다 길어졌어요. 위 칸을 너무 많이 써요.'),
            yes: '맞았어요. 약 400 K이에요', yp: 'r = 1/3이라서 38/kT = ln 3 = 1.10이에요. kT = 34.5 meV이니 34.5 ÷ 0.0862로 약 400 K이 나와요.',
          },
          {
            h: '바닥이 두 겹인 계를<br>아주 차갑게 식히면 Z는?', p: '가장 낮은 에너지의 칸이 둘이에요. 그 에너지를 0으로 잡고 0 K에 가까이 식혀요.',
            s: {T: 300, d: 26}, show: [], lit: [], keep: 1, fix: 1, ui: {twin: 1}, after: {twin: 2}, then: m => { m.t = 0; }, ask: ['0에 가까워진다', '1에 가까워진다', '2에 가까워진다'], ok: 2,
            yes: '맞았어요. 2에 가까워져요', yp: '위 칸은 모두 사라져도 바닥 두 칸은 온전히 남아요. 그래서 엔트로피도 0이 아니라 k ln 2가 남아요.',
            why: ['위 칸의 막대만 0이 돼요. 에너지가 0인 바닥의 막대는 늘 1이에요.', '바닥이 한 겹일 때의 값이에요. 이 계는 바닥 칸이 둘이에요.', ''],
          },
          {
            h: '두 계를 함께 보면<br>전체의 Z는 어떻게 될까요?', p: '서로 밀고 당기지 않는 두 계예요. ㄱ의 Z는 1.75, ㄴ의 Z는 1.4예요. 두 계의 칸을 하나씩 짝지어 보세요.',
            s: {T: 300, d: 26}, show: [], lit: [], keep: 1, fix: 1, ui: {pro: 1}, after: {pro: 2}, then: m => { m.t = 0; }, ask: ['더해서 3.15', '곱해서 2.45', '큰 쪽인 1.75'], ok: 1,
            yes: '맞았어요. 곱해서 2.45예요', yp: '짝마다 에너지가 더해지니 막대는 곱해져요. 모두 더하면 네모의 넓이 Z₁Z₂예요. 로그를 취하면 자유 에너지는 F₁ + F₂로 더해져요.',
            why: ['ㄱ의 칸 하나마다 ㄴ의 칸을 모두 짝지을 수 있어요. 나란히 놓는 것이 아니에요.', '', 'ㄴ이 어느 칸에 있는지도 함께 세어야 해요.'],
          },
        ],
      },
    ],
    enter(m) {
      const {ui} = m; m.mem = {}; if (ui.tri) m.mem.tri = Array.from({length: 24}, () => ({s: 0})); if (ui.wob) { m.mem.now = 0; m.mem.n = 0; m.mem.T = still ? 300 : 40; m.mem.log = still ? poly(i => [-6 + i * .1, [0, 0, 1, 0, 2, 1, 0, 0, 1, 3, 2, 1, 0][floor(i * 1.7) % 13]], 0, 59, 59) : [[-6, 0]]; }
    },
    tick(m, e) {
      const {ui, mem} = m; if (still) return; if (ui.wob && mem.log) { mem.now += e; mem.T = key(mem.now, [[0, 40], [1, 40], [3, 300], [8, 300], [9, 40]]); for (let k = 0; k < 2; k++) if (Math.random() < e * 16) { const n = M.step(mem.n, M.ratio(26, mem.T), Math.random(), Math.random()); if (n !== mem.n) { mem.n = n; mem.log.push([mem.now, n]); while (mem.log.length > 2 && mem.log[1][0] < mem.now - 6.2) mem.log.shift(); } } }
      if (ui.tri === 2 && mem.tri) { mem.c = (mem.c || 0) + e; if (mem.c > .5) { mem.c = 0; const p = mem.tri, up = p.filter(q => q.s), dn = p.filter(q => !q.s); if (up.length >= 9) up[floor(Math.random() * up.length)].s = 0; else dn[floor(Math.random() * dn.length)].s = [1, 2, 3].sort((a, b) => p.filter(q => q.s === a).length - p.filter(q => q.s === b).length)[0]; } }
    },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 'd', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x, y) { const k = m.mem.at; m.set({d: clamp(round((k.y0 - y) / k.k / 2) * 2, 10, 80)}, 'd'); },
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h); if (ui.chain) chain(g, m, ui.chain === 2); else if (ui.share) share(g, m); else if (ui.use) usable(g, m); else if (ui.slope) slope(g, m); else if (ui.wob) wobble(g, m); else if (ui.free2) freeE(g, m); else if (ui.tri) triple(g, m, ui.tri === 2); else if (ui.twin) twin(g, m, ui.twin === 2); else if (ui.pro) product(g, m, ui.pro === 2); else if (ui.aim) wall(g, m, {hide: ui.aim === 1}); else wall(g, m, {knob: ui.free});
    },
  };
  Flow.add('X32-02', {parts: [rungs, whole]});
})();
