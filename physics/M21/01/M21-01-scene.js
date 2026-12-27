/* M21-01 열의 이동과 단열: ① 겨울 집의 벽을 지나는 열(전도) ② 보온병이 막는 세 갈래 길(전도 · 대류 · 복사).
   주황 띠의 굵기가 1초에 새는 열이다. 계산은 M21-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M21_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math;
  const MATC = '#7b5a2e', LEN = C.green, EASY = C.plum, COLD = C.blue, HOT = C.orange, HOTT = C.orangeT, NIGHT = C.red;
  const A0 = 10, ID = ['foam', 'wood', 'brick'], NM = ['단열재', '나무', '벽돌'], WARM = '255,250,245';
  const J = v => (v < 9.95 ? trim(v, 1) : num(v).replace(/\B(?=(\d{3})+$)/g, ','));
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(90,50,30,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const rnd = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7 + 9.3) * 43758.5453; return v - floor(v); };
  /* 온도의 색: −20 °C 파랑 → 자주 → 90 °C 주황 */
  const rgb = (T, a = 1) => { const k = clamp((T + 10) / 90, 0, 1), [p, q, z] = k < .4 ? [[66, 124, 214], [150, 104, 180], k / .4] : [[150, 104, 180], [230, 92, 34], (k - .4) / .6]; return `rgba(${[0, 1, 2].map(i => round(mix(p[i], q[i], z))).join()},${a})`; };
  const wavy = (g, x1, y, x2, a, n, c, wd, ph) => { const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40; P.push([mix(x1, x2, u), y + a * sin(u * n * 2 * PI - ph) * min(1, u * 8, (1 - u) * 8)]); } pen.line(g, P, c, wd); };
  const thermo = (g, x, yb, len, T, lo, hi, small) => {
    const r = small ? 5 : 9, wd = small ? 5 : 9, y = yb - r - (len - r) * clamp((T - lo) / (hi - lo), 0, 1);
    pen.box(g, x - wd * .8, yb - len, wd * 1.6, len, wd * .8, '#fff'); pen.dot(g, x, yb, r * 1.35, '#fff');
    g.strokeStyle = '#aab4be'; g.lineWidth = small ? 1.2 : 1.8; g.beginPath(); g.roundRect(x - wd * .8, yb - len, wd * 1.6, len - r * .7, wd * .8); g.stroke();
    for (let i = 1; i < 5; i++) pen.line(g, [[x + wd * .2, yb - r - (len - r) * i / 5], [x + wd * .72, yb - r - (len - r) * i / 5]], '#aab4be', 1);
    pen.dot(g, x, yb, r, C.red); pen.line(g, [[x, yb], [x, y]], C.red, wd * .62);
  };
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.c || '#5a8fc8', q = o.face || 1;
    if (o.sit) { L([-.02, .16], [.26 * q, .16], '#3b4a5c', .13); L([.26 * q, .16], [.28 * q, .03], '#3b4a5c', .12); y += .28 * s; }
    else { L([-.09, .03], [-.05, .38], '#3b4a5c', .12); L([.09, .03], [.05, .38], '#3b4a5c', .12); }
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c);
    L([-.11 * q, .64], [-.18 * q, .42], c, .09); L([.1 * q, .64], o.palm ? [.3 * q, .62] : [.24 * q, .5], c, .09);
    if (o.palm) { L([.1 * q, .56], [.3 * q, .5], c, .08); pen.dot(g, x + .33 * q * s, y - .62 * s, .05 * s, '#f1c7a1'); pen.dot(g, x + .33 * q * s, y - .5 * s, .05 * s, '#f1c7a1'); }
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1');
    g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = o.hair || '#4b3526'; g.fill();
  };
  /* 불꽃 */
  const flame = (g, x, y, s, t) => { for (const [d, k, c] of [[0, 1, '#f0702c'], [-.32, .7, '#f58f33'], [.34, .74, '#f58f33'], [0, .58, '#ffd45c']]) { const h = s * k * (still ? 1 : 1 + sin(t * 9 + d * 9 + k * 5) * .12), X = x + d * s, r = s * .26 * k; g.beginPath(); g.moveTo(X, y - h); g.bezierCurveTo(X + r * 1.6, y - h * .45, X + r * 1.3, y, X, y); g.bezierCurveTo(X - r * 1.3, y, X - r * 1.6, y - h * .45, X, y - h); g.fillStyle = c; g.fill(); } };

  /* ── 재료의 단면 ── */
  const slab = (g, x, y, w, h, id, z = 1) => {
    if (w < .5) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (id === 'brick') {
      g.fillStyle = '#e5cbb9'; g.fillRect(x, y, w, h);
      const bh = 21 * z, bw = 48 * z;
      for (let i = 0, Y = y; Y < y + h; Y += bh, i++) for (let X = x - (i % 2 ? bw / 2 : 0); X < x + w; X += bw) pen.box(g, X + 1.3 * z, Y + 1.3 * z, bw - 2.6 * z, bh - 2.6 * z, 2 * z, (i * 3 + round((X - x) / bw)) % 4 ? '#c76f51' : '#bd6145');
    } else if (id === 'wood') {
      pen.fade(g, x, y, w, h, '#d9ae78', '#cc9d64');
      for (let i = 0, X = x + 5 * z; X < x + w; X += 11 * z, i++) { const P = []; for (let k = 0; k <= 12; k++) P.push([X + sin(k * .8 + i * 1.7) * 2.6 * z, y + h * k / 12]); pen.line(g, P, i % 3 ? 'rgba(150,100,52,.45)' : 'rgba(128,80,38,.6)', 1.5 * z); }
    } else if (id === 'foam') {
      g.fillStyle = '#fbf3da'; g.fillRect(x, y, w, h);
      const d = 13 * z;
      for (let i = 0, Y = y + d * .4; Y < y + h + d; Y += d * .87, i++) for (let X = x + (i % 2 ? d / 2 : 0); X < x + w + d; X += d) { g.beginPath(); g.arc(X, Y, d * .42, 0, 7); g.fillStyle = '#fffdf4'; g.fill(); g.strokeStyle = '#e3cf98'; g.lineWidth = 1.3 * z; g.stroke(); }
    } else if (id === 'glass') { g.fillStyle = 'rgba(170,214,236,.85)'; g.fillRect(x, y, w, h); pen.line(g, [[x + w * .3, y], [x + w * .3, y + h]], 'rgba(255,255,255,.8)', max(1, w * .16)); }
    else { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#dfe6ec'); s.addColorStop(.5, '#aeb9c4'); s.addColorStop(1, '#8a97a4'); g.fillStyle = s; g.fillRect(x, y, w, h); }
    g.restore();
  };
  /* 새는 열의 띠: 굵기 t. 안에서 주황, 밖으로 나가며 옅어진다 */
  const leak = (g, x1, x2, y, t, m, o = {}) => {
    const T = max(1.4, t), hd = min(max(T * .75, m.small ? 7 : 12), m.small ? 26 : 52), s = g.createLinearGradient(x1, 0, x2, 0), xe = x2 - hd;
    s.addColorStop(0, o.c1 || 'rgba(238,122,44,.3)'); s.addColorStop(.25, o.c1 || 'rgba(238,122,44,.82)'); s.addColorStop(1, o.c2 || 'rgba(240,140,70,.75)');
    pen.area(g, [[x1, y - T / 2], [xe, y - T / 2], [xe, y - T / 2 - max(3, hd * .3)], [x2, y], [xe, y + T / 2 + max(3, hd * .3)], [xe, y + T / 2], [x1, y + T / 2]], s);
    const n = max(1, min(6, round(T / (m.small ? 8 : 12)))), gap = m.small ? 22 : 36, u = still ? 8 : m.t * (m.small ? 34 : 60) % gap;
    for (let k = 0; k < n; k++) for (let d = u + (k % 2) * gap / 2; d < xe - x1; d += gap) pen.dot(g, x1 + d, y + ((k + .5) / n - .5) * T * .8, m.small ? 1.5 : 2.6, T < 4 ? HOT : 'rgba(255,255,255,.92)');
  };
  const snow = (g, x0, y0, w, h, m) => { for (let i = 0; i < (m.small ? 16 : 34); i++) { const x = x0 + (i * 137.5 + 20 * sin((still ? 0 : m.t) * .7 + i)) % w, y = y0 + (i * 71.3 + (still ? 0 : m.t * (14 + i % 5 * 5))) % h; if (x > x0) pen.dot(g, x, y, (i % 3 ? 1.6 : 2.6) * (m.small ? .7 : 1), 'rgba(255,255,255,.9)'); } };
  const pine = (g, x, y, s) => { pen.box(g, x - s * .05, y - s * .16, s * .1, s * .16, 1, '#6d5442'); for (const [a, b, k] of [[.12, .52, .34], [.34, .76, .27], [.56, 1, .19]]) { pen.area(g, [[x - s * k, y - s * a], [x + s * k, y - s * a], [x, y - s * b]], '#4c7a72'); pen.area(g, [[x - s * k * .5, y - s * (a + (b - a) * .5)], [x + s * k * .5, y - s * (a + (b - a) * .5)], [x, y - s * b]], '#eef5fa'); } };

  /* ── 겨울 집 ── */
  const house = (g, w, h, m, o = {}) => {
    const {A, small, s, fs} = m, x0 = A.x0, W = w - x0, z = small ? 2.3 : W / 165, yb = h - (small ? 20 : 44), xi = x0 + W * (small ? .43 : .46), d = s.d * z, xo = xi + d, id = ID[s.mat], Q = q1(s), top = A.y0, H = yb - top, q = small ? .5 : 1, Tout = 20 - s.T;
    const rf = small ? 0 : top - 14; pen.fade(g, 0, yb, w, h - yb, '#c9b29a', '#b89f86');
    g.save(); g.beginPath(); g.rect(0, rf, w, h); g.clip();
    pen.fade(g, 0, 0, xi, yb, '#fde9d8', '#fff6ec'); pen.fade(g, 0, yb, xi, h - yb, '#d9b189', '#c99e74');
    for (let x = xi - 40 * q; x > x0 - 60; x -= 62 * q) pen.line(g, [[x, 0], [x, yb]], 'rgba(230,180,140,.25)', 7 * q);
    pen.fade(g, xo, 0, w - xo, yb, '#6d83b8', '#a9b9dc', '#dfe7f4'); pen.fade(g, xo, yb - 6 * q, w - xo, h - yb + 6 * q, '#f7fafd', '#dbe5f0');
    g.save(); g.beginPath(); g.rect(xo, 0, w - xo, yb); g.clip();
    pen.dot(g, w - (small ? 26 : 62), top + (small ? 14 : 30), small ? 9 : 19, '#fdf3cf'); pine(g, w - (small ? 24 : 70), yb, small ? 62 : 150); if (w - xo > (small ? 110 : 260)) pine(g, xo + (w - xo) * .42, yb, small ? 44 : 104); snow(g, xo, 0, max(20, w - xo), yb, m); g.restore();
    slab(g, xi, 0, d, yb + (small ? 6 : 12), id, small ? .62 : 1.1);
    pen.line(g, [[xi, 0], [xi, yb]], 'rgba(120,70,40,.5)', small ? 1.5 : 2.5); pen.line(g, [[xo, 0], [xo, yb]], 'rgba(70,90,130,.5)', small ? 1.5 : 2.5);
    g.restore();
    if (rf) { pen.fade(g, 0, 0, w, rf, '#fffaf5', '#fdf1e7'); pen.box(g, x0 - 20, rf - 5, xo - x0 + 34, 11, 3, '#8a6242'); }
    /* 전기난로 */
    const hx = xi - (small ? 58 : 150), hw = small ? 40 : 88, hh = small ? 46 : 104, glow = clamp(.3 + Q / 1400, .3, 1);
    const s1 = g.createRadialGradient(hx, yb - hh * .6, 4, hx, yb - hh * .6, hh * 1.3); s1.addColorStop(0, `rgba(255,150,70,${.5 * glow})`); s1.addColorStop(1, 'rgba(255,150,70,0)'); pen.dot(g, hx, yb - hh * .6, hh * 1.3, s1);
    pen.box(g, hx - hw / 2, yb - hh, hw, hh - 5 * q, 7 * q, '#6a7683'); pen.box(g, hx - hw / 2 + 5 * q, yb - hh + 6 * q, hw - 10 * q, hh - 20 * q, 4 * q, '#3e4650');
    for (let i = 0; i < 4; i++) pen.line(g, [[hx - hw / 2 + 11 * q, yb - hh + (18 + i * 20) * q], [hx + hw / 2 - 11 * q, yb - hh + (18 + i * 20) * q]], `rgb(255,${round(190 - glow * 70)},${round(120 - glow * 70)})`, 6 * q);
    for (const a of [-1, 1]) pen.line(g, [[hx + a * hw * .32, yb - 6 * q], [hx + a * hw * .42, yb]], '#4a545f', 4 * q);
    if (!small) person(g, x0 + (hx - hw / 2 - x0) * .52, yb, 122, {c: '#c9713f'});
    /* 벽 속의 온도 비탈 */
    const ty = T => top + (small ? 26 : 58) + (20 - T) / 40 * H * (small ? .34 : .38);
    if (o.line !== 0) {
      pen.line(g, [[xi - (small ? 26 : 60), ty(20)], [xi, ty(20)], [xo, ty(Tout)], [min(w - 6, xo + (small ? 26 : 60)), ty(Tout)]], '#fff', small ? 6 : 10);
      const sg = g.createLinearGradient(xi, 0, max(xo, xi + 1), 0); sg.addColorStop(0, rgb(80)); sg.addColorStop(1, rgb(-20));
      pen.line(g, [[xi - (small ? 26 : 60), ty(20)], [xi, ty(20)], [xo, ty(Tout)], [min(w - 6, xo + (small ? 26 : 60)), ty(Tout)]], sg, small ? 3.4 : 5.6);
      pen.chip(g, '20 °C', xi - (small ? 6 : 14), ty(20) - (small ? 15 : 26), fs, {al: 'right', c: HOTT, W: w}); pen.chip(g, `${num(Tout)} °C`, xo + (small ? 6 : 14), ty(Tout) - (small ? 15 : 26), fs, {al: 'left', c: COLD, W: w});
    }
    /* 새는 열 */
    const t = min(Q * (small ? .062 : .13), H * (small ? .3 : .34)), y = yb - (small ? 38 : 88);
    leak(g, hx + hw / 2 + 3, min(w - 6, xo + (small ? 56 : 150)), y, t, m);
    if (o.val !== 0) pen.chip(g, `1초에 ${J(Q)} J`, clamp((xi + xo) / 2, x0 + 60, w - 80), y + max(t / 2, 6) + (small ? 15 : 26), small ? 14 : 19, {c: HOTT, W: w});
    if (small) return;
    pen.span(g, xi, h - 16, xo, h - 16, LEN, 3, 6); pen.chip(g, `${num(s.d)} cm`, (xi + xo) / 2, h - 18, 16, {c: LEN});
  };

  /* 같은 방의 쇠와 나무 */
  const palm = (g, x, y, z, c = '#f1c39c') => {
    g.save(); g.translate(x, y); g.scale(z, z);
    pen.line(g, [[62, -34], [108, -86]], '#6b93cf', 40); pen.line(g, [[48, -26], [82, -62]], c, 26);
    g.beginPath(); g.moveTo(-62, -4); g.quadraticCurveTo(-68, -16, -52, -17); g.lineTo(-4, -22); g.quadraticCurveTo(24, -42, 54, -38); g.quadraticCurveTo(72, -22, 56, -8); g.quadraticCurveTo(38, 0, 20, 0); g.lineTo(-54, 0); g.quadraticCurveTo(-61, 0, -62, -4); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#d39a70'; g.lineWidth = 1.8; g.stroke();
    pen.line(g, [[-46, -8], [2, -11]], '#dca57c', 1.8); g.beginPath(); g.moveTo(14, -24); g.quadraticCurveTo(-8, -22, -14, -10); g.strokeStyle = '#d39a70'; g.lineWidth = 2; g.stroke();
    g.restore();
  };
  const blocks = (g, w, h, m, o) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 22), W = x1 - x0, yb = h - (small ? 24 : 66), top = A.y0, q = small ? .52 : 1, bw = min(W * .4, small ? 150 : 300), bh = small ? 62 : 132, by = yb - bh;
    pen.fade(g, 0, 0, w, yb, '#fdeadb', '#fffaf5'); pen.fade(g, 0, yb, w, h - yb, '#d8b48f', '#c49b72'); pen.box(g, 0, yb, w, small ? 4 : 8, 0, '#e7c7a4');
    [['steel', '쇠', .25], ['wood', '나무', .75]].forEach(([id, n, u]) => {
      const x = x0 + W * u, L = x - bw / 2;
      g.save(); g.shadowColor = 'rgba(70,40,20,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4; pen.box(g, L, by, bw, bh, small ? 4 : 8, '#999'); g.restore();
      g.save(); g.beginPath(); g.roundRect(L, by, bw, bh, small ? 4 : 8); g.clip(); slab(g, L, by, bw, bh, id, small ? .7 : 1.2);
      if (o.flow) {
        /* 손에서 들어온 열이 퍼진 자리: 쇠는 깊이, 나무는 겉만 */
        const k = still ? 1 : min(1, m.t / 2.6), R = id === 'steel' ? bw * .72 * sqrt(k) : bh * .24 * sqrt(k), hx = x - bw * .04, sx = small ? 26 : 56, s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        s.addColorStop(0, 'rgba(240,96,30,.85)'); s.addColorStop(.45, `rgba(244,130,60,${id === 'steel' ? .5 : .7})`); s.addColorStop(1, 'rgba(250,170,110,0)');
        g.save(); g.translate(hx, by); g.scale(R + sx, R); pen.dot(g, 0, 0, 1, s); g.restore();
        if (id === 'steel') for (const a of [-1.25, -.85, -.4, .05, .5, .95, 1.3]) { const r0 = bh * .16, r1 = bh * (.34 + .2 * abs(a)) * k + r0; pen.arrow(g, hx + sin(a) * r0 * 1.8, by + cos(a) * r0, hx + sin(a) * r1 * 1.9, by + cos(a) * r1, 'rgba(200,70,20,.85)', small ? 3 : 6); }
        else pen.arrow(g, hx, by + bh * .08, hx, by + bh * .3, 'rgba(200,70,20,.85)', small ? 2.4 : 4);
      }
      g.restore();
      palm(g, x - bw * .02, by, small ? .55 : 1.12);
      if (small && o.flow) pen.chip(g, n, L + 5, by + 13, 14, {al: 'left'}); else pen.chip(g, n, L + (small ? 5 : 10), yb - (small ? 13 : 24), small ? 14 : 18, {al: 'left'});
      if (o.meter) { const tx = L + bw - (small ? 15 : 34); thermo(g, tx, by + bh * .72, small ? 66 : 150, 20, 0, 50, small); pen.chip(g, '20 °C', tx - (small ? 9 : 18), by + bh * .72, small ? 14 : 19, {al: 'right', c: C.red, W: w}); }
      if (o.flow) pen.chip(g, `닿은 자리 약 ${num(M.touch(id))} °C`, small ? x : L + bw - 12, small ? by + bh * .8 : yb - 24, small ? 13 : 17, {al: small ? 'center' : 'right', c: id === 'steel' ? COLD : HOTT, W: w});
    });
  };

  /* 떨림이 옆으로 전해진다 */
  const atoms = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 10), top = A.y0 + (small ? 26 : 44), yb = h - (small ? 12 : 40), a = small ? 44 : 104, X0 = x0 + a, X1 = x1 - a, nx = small ? 12 : 13, ny = small ? 5 : 6, dx = (X1 - X0) / nx, dy = (yb - top) / ny, t = still ? 60 : m.t, r = min(dx, dy) * .27;
    const bg = g.createLinearGradient(x0, 0, x1, 0); bg.addColorStop(0, '#fcd9c0'); bg.addColorStop(.2, '#fdeee2'); bg.addColorStop(.8, '#eaf1fb'); bg.addColorStop(1, '#c9dcf4'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    card(g, X0, top, X1 - X0, yb - top, 8, 'rgba(255,255,255,.72)');
    /* 앞서 나간 자리까지만 떨린다. 다 퍼지면 고른 비탈 */
    const front = min(nx + 3, t * 2.6), amp = i => { const f = clamp((front - i) / 3, 0, 1); return f * (1 - .86 * i / (nx - 1)); };
    const P = (i, k) => { const q = amp(i), z = i * 2.39 + k * 4.17; return [X0 + dx * (i + .5) + q * dx * .3 * sin((still ? 0 : t) * 15 + z), top + dy * (k + .5) + q * dy * .26 * cos((still ? 0 : t) * 13 + z * 1.7)]; };
    const all = Array.from({length: nx}, (_, i) => Array.from({length: ny}, (_, k) => P(i, k)));
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) { if (i < nx - 1) pen.line(g, [all[i][k], all[i + 1][k]], 'rgba(130,140,155,.45)', small ? 1.6 : 2.6); if (k < ny - 1) pen.line(g, [all[i][k], all[i][k + 1]], 'rgba(130,140,155,.45)', small ? 1.6 : 2.6); }
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) pen.ball(g, all[i][k][0], all[i][k][1], r, rgb(-14 + 96 * amp(i)));
    for (let k = 0; k < 3; k++) { const y = mix(top, yb, .2 + k * .3); pen.arrow(g, x0 + (small ? 6 : 16), y, X0 - (small ? 4 : 10), y, 'rgba(232,96,34,.85)', small ? 3.4 : 7); if (front > nx) pen.arrow(g, X1 + (small ? 4 : 10), y, x1 - (small ? 6 : 16), y, 'rgba(120,110,180,.8)', small ? 2.6 : 5); }
    const px = small ? 13 : 16;
    pen.chip(g, '따뜻한 방 쪽', x0 + 2, top - (small ? 13 : 22), px, {al: 'left', c: HOTT}); pen.chip(g, '추운 바깥쪽', x1 - 2, top - (small ? 13 : 22), px, {al: 'right', c: COLD, W: w});
    if (!small) pen.text(g, '알갱이의 크기와 떨림은 크게 부풀려 그렸어요', (X0 + X1) / 2, yb + 20, 14, {c: C.soft});
  };

  /* 벽 여러 장을 위아래로 견준다. L: [재료, 두께, 이름, 가림] */
  const rows = (g, w, h, m, L, o = {}) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 18), top = A.y0 + (small ? 0 : 6), yb = h - (small ? 6 : 16), n = L.length, gap = small ? 6 : 14, hh = (yb - top - gap * (n - 1)) / n, z = small ? 2.5 : 5, side = o.side && !small ? 210 : 0, X1 = x1 - side, xi = x0 + (X1 - x0) * (small ? .4 : .33), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#fff5ec', '#f5f7fc');
    L.forEach(([id, d, name, hide], i) => {
      const y = top + i * (hh + gap), xo = xi + d * z, Q = M.flow(M.K[id], A0, s.T, d / 100), t = min(Q * (small ? .05 : .11), hh * .62), yc = y + hh * .56;
      g.save(); g.beginPath(); g.roundRect(x0, y, X1 - x0, hh, small ? 8 : 12); g.clip();
      g.fillStyle = '#fde3cf'; g.fillRect(x0, y, xi - x0 + 1, hh); g.fillStyle = '#cfdef4'; g.fillRect(xo - 1, y, X1 - xo + 1, hh);
      if (hide) { g.fillStyle = '#fbf3da'; g.fillRect(xi, y, 8 * z, hh); g.fillStyle = '#cfdef4'; g.fillRect(xi + 8 * z, y, X1, hh); pen.text(g, '?', xi + 4 * z, y + hh / 2, small ? 24 : 40, {w: 600, c: LEN}); }
      else {
        slab(g, xi, y, d * z, hh, id, small ? .62 : 1);
        leak(g, xi - (small ? 40 : 90), xo + (small ? 44 : 100), yc, t, m);
        if (d < 3) { slab(g, xi, y, d * z, hh, id, .5); pen.line(g, [[xi, y], [xi, y + hh]], '#c9a94e', 1.4); pen.line(g, [[xo, y], [xo, y + hh]], '#c9a94e', 1.4); }
        if (o.line) { const Y = T => y + hh * (.12 + .3 * (20 - T) / 20); const p = [[xi - (small ? 20 : 50), Y(20)], [xi, Y(20)], [xo, Y(20 - s.T)], [xo + (small ? 20 : 50), Y(20 - s.T)]]; pen.line(g, p, '#fff', small ? 5 : 8); pen.line(g, p, C.red, small ? 2.6 : 4.4); }
        pen.chip(g, small ? `${J(Q)} J` : `1초에 ${J(Q)} J`, X1 - (small ? 5 : 14), yc, small ? 14 : 19, {al: 'right', c: HOTT, W: w});
      }
      g.restore();
      pen.chip(g, name, x0 + (small ? 5 : 12), y + (small ? 14 : 24), px, {al: 'left', c: MATC});
    });
    if (side) {
      const R = 84, cx = X1 + side / 2 + 8, cy = top + R + 34;
      pen.line(g, [[xi + s.d * z, top + hh * .1], [cx - R * .55, cy - R * .84]], '#b9a26a', 2, [6, 5]);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#fffdf4'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      for (const [a, b, r] of [[-46, -40, 44], [42, -34, 42], [-2, 40, 46], [-82, 40, 36], [80, 46, 38], [0, -112, 40]]) { g.beginPath(); g.arc(cx + a, cy + b, r, 0, 7); g.strokeStyle = '#dcc583'; g.lineWidth = 7; g.stroke(); for (let i = 0; i < 4; i++) { const u = (still ? 0 : m.t * (1 + i * .23)) + i * 1.9 + a; pen.ball(g, cx + a + cos(u) * r * .55 * sin(u * .7 + i), cy + b + sin(u * 1.3) * r * .55, 4.6, '#7da6d8'); } }
      g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#b9a26a'; g.lineWidth = 4; g.stroke();
      pen.chip(g, '단열재 속의 갇힌 공기', cx, cy + R + 24, 15, {c: MATC, W: w});
    }
  };

  /* 홑창과 이중창 */
  const panes = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 18), top = A.y0, yb = h - (small ? 6 : 18), cw = (x1 - x0 - (small ? 8 : 20)) / 2, px = small ? 13 : 17, H = yb - top;
    pen.fade(g, 0, 0, w, h, '#fff5ec', '#f5f7fc');
    [['홑창', 0], ['이중창', 1]].forEach(([n, two], i) => {
      const x = x0 + i * (cw + (small ? 8 : 20)), xm = x + cw * .46, gw = small ? 7 : 14, gp = two ? (small ? 34 : 78) : 0, xe = xm + gw + (two ? gp + gw : 0), fy = small ? 18 : 40;
      g.save(); g.beginPath(); g.roundRect(x, top, cw, H, 12); g.clip(); g.fillStyle = '#fde3cf'; g.fillRect(x, top, cw, H); pen.fade(g, xe, top, cw, H, '#9db2dc', '#dfe8f6'); snow(g, xe, top, x + cw - xe, H, m);
      pen.box(g, xm - 6, top, xe - xm + 12, fy, 0, '#a9784c'); pen.box(g, xm - 6, yb - fy, xe - xm + 12, fy, 0, '#a9784c');
      if (two) { g.fillStyle = '#eef6fb'; g.fillRect(xm + gw, top + fy, gp, H - fy * 2); }
      const yc = top + H * .6; leak(g, xm - (small ? 40 : 90), xe + (small ? 36 : 82), yc, two ? (o.on ? (small ? 5 : 9) : (small ? 5 : 9)) : (small ? 34 : 74), m);
      slab(g, xm, top + fy, gw, H - fy * 2, 'glass'); if (two) slab(g, xm + gw + gp, top + fy, gw, H - fy * 2, 'glass');
      if (two && o.on) for (let k = 0; k < (small ? 9 : 16); k++) { const u = (still ? 0 : m.t * .8) + k * 2.1, a = xm + gw + 7 + (sin(u) * .5 + .5) * (gp - 14), b = top + fy + 10 + ((k * .618) % 1) * (H - fy * 2 - 20) + sin(u * 1.7) * 6; pen.ball(g, a, b, small ? 2.8 : 5, rgb(mix(60, -10, (a - xm - gw) / gp))); }
      g.restore();
      pen.chip(g, n, x + (small ? 6 : 14), top + (small ? 16 : 30), px, {al: 'left', c: MATC});
      if (two && o.on) pen.chip(g, '갇힌 공기', (xm + xe) / 2, yb - fy - (small ? 14 : 22), small ? 13 : 15, {c: COLD, W: w});
    });
  };

  const g1 = s => M.K[ID[s.mat]] * A0 / (s.d / 100), q1 = s => g1(s) * s.T, e1 = s => M.night(q1(s));
  const wall = {
    k: '집의 벽', nick: '벽으로 새는 열',
    s: {mat: 2, d: 20, T: 20}, b: {mat: 2, d: 20, T: 20}, act: 'mat', cols: '1.05fr 1.1fr 1.1fr 1.05fr',
    n: {
      mat: {i: 1, at: [0, 0], n: '벽의 재료', opts: NM, c: MATC},
      d: {i: 1, at: [0, 1], n: '벽의 두께', u: 'cm', min: 5, max: 40, step: 5, x0: 0, c: LEN},
      G: {at: [1, 0], n: '1 °C 차이마다 새는 열', u: 'W', fmt: x => J(x), c: EASY, f: g1, lo: () => 0, e: s => `${tint(MATC, trim(M.K[ID[s.mat]], 3))} × 10 m² ÷ ${tint(LEN, trim(s.d / 100, 2) + ' m')}`},
      T: {i: 1, at: [1, 1], n: '벽 안팎의 온도 차', u: '°C', min: 5, max: 40, step: 5, x0: 0, c: COLD},
      Q: {at: [2, .5], n: '1초에 새는 열', u: 'J', fmt: x => J(x), c: HOT, t: HOTT, f: q1, lo: () => 0, e: s => `${tint(EASY, J(g1(s)) + ' W')} × ${tint(COLD, num(s.T) + ' °C')}`},
      E: {at: [3, .5], n: '10시간 난방할 전기', u: 'kWh', fmt: x => trim(x, x < 1 ? 2 : 1), c: NIGHT, f: e1, lo: () => 0, e: s => `${tint(HOTT, J(q1(s)) + ' W')} × 10시간`},
    },
    l: [['mat', 'G', '재료마다 달라요'], ['d', 'G', '두꺼울수록 적게'], ['G', 'Q'], ['T', 'Q', '차이만큼 세게'], ['Q', 'E', '새는 만큼 채워요']],
    touch(m) { m.t = max(m.t, 3); },
    steps: [
      {
        k: '예상', h: '밤새 한방에 둔 쇠와 나무,<br>온도는 어느 쪽이 낮을까요?', p: '방은 20 °C예요. 손을 대 보면 쇠가 훨씬 차갑게 느껴져요. 온도계로 재면 어떨까요?',
        s: {mat: 2, d: 20, T: 20}, show: [], fix: 1, ui: {block: 1}, ask: ['쇠가 더 낮다', '나무가 더 낮다', '둘 다 똑같다'],
        a: {h: '둘 다 20 °C로<br>똑같아요', show: [], ui: {block: 1, meter: 1}, p: ['손은 그렇게 느껴요. 그런데 온도계로 재면 똑같아요. 같은 방에 오래 두면 모두 방과 같은 온도가 돼요.', '온도계로 재면 똑같아요. 같은 방에 오래 두면 모두 방과 같은 온도가 돼요.', '맞아요. 같은 방에 오래 두면 모두 방과 같은 온도가 돼요. 그런데 손은 왜 다르게 느낄까요?']},
        go: '왜 쇠만 차가울까요?',
      },
      {
        k: '손의 열', h: '쇠는 손의 열을<br>빠르게 빼앗아 가요', p: '쇠로 들어간 열은 금세 멀리 퍼져서 손이 닿은 자리도 차가워져요. 나무는 열이 겉에 머물러서 닿은 자리가 곧 따뜻해져요. 손은 온도보다 열이 빠져나가는 빠르기를 느껴요.',
        s: {mat: 2, d: 20, T: 20}, show: [], lit: ['mat'], fix: 1, ui: {block: 1, flow: 1},
      },
      {
        k: '전도', h: '떨림이 이웃 알갱이로<br>차례차례 전해져요', p: '뜨거운 쪽의 알갱이가 크게 떨면서 옆 알갱이를 흔들어요. 알갱이는 제자리에 있고 떨림만 옮겨 가요. 이것이 <b>전도</b>예요. 쇠에서는 돌아다니는 전자도 열을 날라서 더 빨라요.',
        s: {mat: 2, d: 20, T: 20}, show: [], lit: ['T'], fix: 1, ui: {atom: 1},
      },
      {
        k: '두께', h: '벽이 2배 두꺼우면<br>새는 열은 절반이에요', p: '빨간 선은 벽 속의 온도예요. 똑같이 20 °C를 내려가도 두꺼운 벽에서는 비탈이 완만해요. 비탈이 완만할수록 열이 천천히 흘러요.',
        s: {mat: 1, d: 40, T: 20}, b: {mat: 1, d: 20, T: 20}, act: 'd', show: ['G', 'Q'], lit: ['d', 'G', 'Q'], fix: 1, ui: {thick: 1},
      },
      {
        k: '재료', h: '벽돌로는 단열재보다<br>20배 많은 열이 새요', p: '단열재는 거의 다 작은 방에 갇힌 공기예요. 공기는 알갱이가 드문드문 있어서 떨림을 잘 전하지 못해요. 갇혀 있으니 돌아다니며 열을 나르지도 못해요.',
        s: {mat: 2, d: 20, T: 20}, b: {mat: 0, d: 20, T: 20}, act: 'mat', show: ['G', 'Q'], lit: ['mat', 'G', 'Q'], fix: 1, ui: {three: 1},
      },
      {
        k: '합치기', h: '1초에 700 J씩 새니<br>하룻밤에 7 kWh가 들어요', p: '벽돌 벽 10 m²에서는 1 °C 차이마다 1초에 35 J이 새요. 20 °C 차이면 700 J이에요. 방을 따뜻하게 지키려면 난로가 밤새 그만큼 채워야 해요.',
        s: {mat: 2, d: 20, T: 20}, fix: 1, ui: {},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${NM[s.mat]} ${num(s.d)} cm로 막으면<br>1초에 ${J(q1(s))} J이 새요`, p: '재료, 두께, 온도 차를 바꿔 보세요. 벽 넓이는 10 m²이고, 벽 겉의 온도로 셈했어요. <b>Q/t = kAΔT/d</b>',
        s: {mat: 1, d: 20, T: 20}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '벽돌 20 cm만큼 막으려면<br>단열재는 몇 cm면 될까요?', p: '같은 두께라면 벽돌은 단열재보다 20배 많은 열을 흘려보내요.',
            s: {mat: 2, d: 20, T: 20}, b: {mat: 2, d: 20, T: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {same: 1}, after: {same: 2}, ask: ['1 cm', '20 cm', '400 cm'], ok: 0,
            yes: '맞았어요. 1 cm면 돼요', yp: '20배 잘 막으니 두께는 20분의 1이면 돼요. 그래서 요즘 집은 두꺼운 벽돌 대신 얇은 단열재를 벽 속에 넣어요.',
            why: ['', '두께가 같으면 단열재가 20배 잘 막아요. 그렇게 두꺼울 필요가 있을까요?', '단열재가 벽돌보다 잘 막는 재료인지 못 막는 재료인지 다시 보세요.'],
          },
          {
            h: '나무 벽으로 새는 열을<br>1초에 70 J로 줄여 보세요', p: '온도 차는 20 °C예요. 두께를 정하고 재어 보세요.',
            s: {mat: 1, d: 10, T: 20}, b: {mat: 1, d: 10, T: 20}, act: 'd', show: [], fix: ['mat', 'T'], ui: {hide: 1}, btn: '재어 보기', ok: m => m.s.d === 40, after: {hide: 0},
            yes: '맞았어요. 40 cm예요', yp: '10 cm일 때 280 J이 새요. 4분의 1로 줄이려면 두께가 4배여야 해요. 단열재라면 10 cm로 똑같이 막을 수 있어요.',
            no: ({s}) => `1초에 ${J(q1(s))} J이 새요. ${s.d < 40 ? '더 두꺼워야 해요.' : ''}`,
          },
          {
            h: '이중창은 유리 사이에<br>왜 틈을 둘까요?', p: '유리 두 장을 딱 붙이지 않고 1 cm 넘게 띄워요.',
            s: {mat: 2, d: 20, T: 20}, b: {mat: 2, d: 20, T: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {pane: 1}, after: {pane: 2}, ask: ['갇힌 공기로 열을 막으려고', '유리를 두껍게 하려고', '바람이 잘 통하게 하려고'], ok: 0,
            yes: '맞았어요. 공기가 열을 막아요', yp: '공기가 열을 전하는 정도는 유리의 30분의 1쯤이에요. 그래서 유리를 두껍게 하는 것보다 공기를 가두는 쪽이 훨씬 잘 막아요. 겹쳐 입은 옷과 새의 깃털도 같아요.',
            why: ['', '유리는 열을 꽤 잘 전해요. 두 장을 딱 붙이면 조금밖에 나아지지 않아요.', '바람이 통하면 데운 공기가 빠져나가요. 이중창의 틈은 꼭 막혀 있어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s} = m;
      if (ui.block) blocks(g, w, h, m, {meter: ui.meter, flow: ui.flow});
      else if (ui.atom) atoms(g, w, h, m);
      else if (ui.thick) rows(g, w, h, m, [['wood', 20, '나무 20 cm'], ['wood', 40, '나무 40 cm']], {line: 1});
      else if (ui.three) rows(g, w, h, m, [['foam', 20, '단열재 20 cm'], ['wood', 20, '나무 20 cm'], ['brick', 20, '벽돌 20 cm']], {side: 1});
      else if (ui.same) rows(g, w, h, m, [['brick', 20, '벽돌 20 cm'], ['foam', 1, ui.same === 2 ? '단열재 1 cm' : '단열재 ? cm', ui.same === 1]]);
      else if (ui.pane) panes(g, w, h, m, {on: ui.pane === 2});
      else house(g, w, h, m, {val: ui.hide ? 0 : 1});
      veil(g, A.x0, h, WARM);
    },
  };

  /* ══ 2. 보온병 ══ */
  const GAP = C.blue, COAT = '#56646f', AIR = '#2f8a86', RAY = C.plum, SUM = C.orange, SUMT = C.orangeT, HOUR = C.green, END = C.red, BG = '253,251,248';
  const curve = [0, 1].map(a => [0, 1].map(b => Array.from({length: 49}, (_, i) => M.after(a, b, i / 4))));
  const atH = (a, b, h) => { const k = clamp(h * 4, 0, 48), i = min(47, floor(k)); return mix(curve[a][b][i], curve[a][b][i + 1], k - i); };
  const gi = s => (s.gap > .5 ? 1 : 0), ci = s => (s.coat > .5 ? 1 : 0), Tt = s => atH(gi(s), ci(s), s.t);
  const tone = c => (c ? ['#f3f6f9', '#b3bfca'] : ['#4c545d', '#2b323a']);
  const tea = T => { const k = clamp((T - 15) / 75, 0, 1); return `rgb(${round(mix(150, 226, k))},${round(mix(190, 120, k))},${round(mix(214, 62, k))})`; };
  /* 보온병의 단면. x 가운데, yb 바닥, H 높이 */
  const flask = (g, x, yb, H, m, o) => {
    const a = H * .23, wo = H * .016, gp = H * .05, wi = H * .014, by = yb - H * .84, bh = H * .84, r = H * .06, k = H / 300;
    g.save(); g.shadowColor = 'rgba(60,40,30,.28)'; g.shadowBlur = 12 * k + 3; g.shadowOffsetY = 4 * k; pen.box(g, x - a, by, a * 2, bh, r, '#3f73b5'); g.restore();
    const s = g.createLinearGradient(x - a, 0, x + a, 0); s.addColorStop(0, '#2f5f9e'); s.addColorStop(.28, '#77a5dc'); s.addColorStop(.6, '#3f73b5'); s.addColorStop(1, '#2a5490'); pen.box(g, x - a, by, a * 2, bh, r, s);
    if (o.cut) {
      const [c1, c2] = tone(o.coat), ia = a - wo, iy = by + wo, ih = bh - wo * 2;
      pen.box(g, x - ia, iy, ia * 2, ih, r * .85, c2); pen.box(g, x - ia + wi, iy + wi, ia * 2 - wi * 2, ih - wi * 2, r * .75, o.gap ? '#f6f5fb' : '#d8e9f6');
      if (!o.gap) for (let i = 0; i < (m.small ? 20 : 34); i++) { const u = (still ? 0 : m.t * (.7 + i % 3 * .2)) + i * 2.4, q = i % 5, px = q === 4 ? x + (i / 34 - .5) * ia * 1.5 : (q % 2 ? 1 : -1) * (ia - gp / 2) + x + sin(u) * gp * .24, py = q === 4 ? yb - wo - gp * .5 : iy + ih * (.1 + .8 * ((i * .618 + (still ? 0 : m.t * .02 * (i % 2 ? 1 : -1)) + 9) % 1)); pen.dot(g, px, py, max(1.3, 2.6 * k), '#6d9fce'); }
      const ja = ia - gp, jy = iy + gp * .4, jh = ih - gp * 1.35, sg = g.createLinearGradient(x - ja, 0, x + ja, 0); sg.addColorStop(0, c2); sg.addColorStop(.3, c1); sg.addColorStop(1, c2);
      pen.box(g, x - ja, jy, ja * 2, jh, r * .6, sg); pen.box(g, x - ja + wi, jy + wi * .5, ja * 2 - wi * 2, jh - wi * 1.5, r * .5, '#fffdfb');
      const ly = jy + jh * .16; g.save(); g.beginPath(); g.roundRect(x - ja + wi, jy + wi, ja * 2 - wi * 2, jh - wi * 2, r * .5); g.clip(); g.fillStyle = o.ice ? '#bfe0f6' : tea(o.T); g.fillRect(x - ja, ly, ja * 2, jh);
      pen.line(g, Array.from({length: 13}, (_, i) => [x - ja + ja * 2 * i / 12, ly + sin(i * 1.1 + (still ? 0 : m.t * 2)) * 1.6 * k]), 'rgba(255,255,255,.7)', 2.4 * k + .6);
      if (o.ice) for (const [u, v, e] of [[-.42, .1, .2], [.1, .06, -.25], [.48, .16, .3], [-.12, .3, .1]]) { g.save(); g.translate(x + ja * u, ly + jh * v); g.rotate(e); pen.box(g, -15 * k, -15 * k, 30 * k, 30 * k, 6 * k, 'rgba(255,255,255,.75)'); g.strokeStyle = '#8fc0e2'; g.lineWidth = 1.6 * k + .4; g.stroke(); g.restore(); }
      g.restore();
    } else pen.box(g, x - a * .74, by + bh * .1, a * .2, bh * .74, a * .1, 'rgba(255,255,255,.35)');
    pen.box(g, x - a * .68, yb - H * .9, a * 1.36, H * .08, 3 * k, '#c9d2da'); pen.box(g, x - a * .8, yb - H, a * 1.6, H * .12, 7 * k, '#d6573f'); pen.box(g, x - a * .7, yb - H * .985, a * .3, H * .09, 3 * k, 'rgba(255,255,255,.3)');
    return {a, by, bh, k};
  };
  const table = (g, w, h, m) => { const yb = h - (m.small ? 18 : 46); pen.fade(g, 0, 0, w, yb, '#fdf1e8', '#fffdfa'); pen.fade(g, 0, yb, w, h - yb, '#dcb992', '#c9a176'); pen.box(g, 0, yb, w, m.small ? 3 : 6, 0, '#ebd0b0'); return yb; };

  /* 보온병과 식는 그래프 */
  const bottle = (g, w, h, m, o = {}) => {
    const {A, small, s, b, fs, ui} = m, yb = table(g, w, h, m), x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0 + (small ? 0 : 4), H = yb - top - (small ? 2 : 6), a = gi(s), c = ci(s), x = x0 + (small ? 58 : W * .19), wait = ui.wait === 1, run = ui.wait === 2 ? clamp(m.t / 2.2, 0, 1) : 1, hNow = wait ? 0 : s.t * run, T = atH(a, c, hNow);
    const F = flask(g, x, yb, H, m, {cut: 1, gap: a, coat: c, T}), xe = x + F.a, L = small ? 46 : W * .17, px = small ? 13 : 15, now = o.live ? T : 90;
    /* 새는 길 셋 */
    const cd = M.cond(a, now), rd = M.rad(c, now), yr = yb - H * .6, yc = yb - H * .27;
    if (rd > .05) for (let i = 0; i < (rd > 5 ? 3 : 1); i++) { const y = yr + (i - (rd > 5 ? 1 : 0)) * (small ? 9 : 17), wd = rd > 5 ? (small ? 2.6 : 4.6) : 1.2; wavy(g, xe + 3, y, xe + L * .86, small ? 2.6 : 5, 3, RAY, wd, still ? 0 : m.t * 6); pen.area(g, [[xe + L, y], [xe + L * .84, y - wd * 1.6], [xe + L * .84, y + wd * 1.6]], RAY); }
    if (cd > .05) leak(g, xe + 2, xe + L, yc, cd * (small ? 1.1 : 2.3), m, {c1: 'rgba(47,138,134,.75)', c2: 'rgba(47,138,134,.55)'});
    if (small) { pen.chip(g, `복사 ${trim(M.rad(c), 1)} J`, xe + 4, yr - 22, px, {al: 'left', c: RAY}); pen.chip(g, a ? '전도·대류 0' : `전도·대류 ${trim(M.cond(a), 1)}`, xe + 4, yc - 23, px, {al: 'left', c: AIR}); }
    else { pen.chip(g, `복사 ${trim(M.rad(c), 1)} J`, xe + 10, yr - 42, px, {al: 'left', c: RAY}); pen.chip(g, `전도 · 대류 ${trim(M.cond(a), 1)} J`, xe + 10, yc - 38, px, {al: 'left', c: AIR}); }
    /* 그래프 */
    const gx = small ? x0 + W * .56 : x0 + W * .5, gw = x1 - gx, gh = small ? H - 2 : min(H * .92, 350), l = small ? 27 : 46, pt = small ? 26 : 46, pbm = small ? 28 : 46;
    card(g, gx, top, gw, gh); const X = v => gx + l + (gw - l - (small ? 10 : 22)) * v / 12, Y = v => top + gh - pbm - (gh - pt - pbm) * v / 100, q = small ? 13 : 15;
    pen.text(g, '온도 (°C)', gx + (small ? 6 : 14), top + (small ? 12 : 22), q, {al: 'left', halo: 0, c: END, w: 600}); pen.text(g, '시간', gx + gw - (small ? 7 : 16), top + gh - (small ? 9 : 16), q, {al: 'right', halo: 0, c: HOUR, w: 600});
    for (const v of [20, 60, 100]) { pen.line(g, [[X(0), Y(v)], [X(12), Y(v)]], '#e8edf2', 1.2); pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), q, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [0, 6]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 9 : 15), q, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(100)], [X(0), Y(0)], [X(12), Y(0)]], '#8b97a2', 1.8);
    const path = (p, r, to) => { const P = []; for (let i = 0; i <= 48 && i / 4 <= to; i++) P.push([X(i / 4), Y(curve[p][r][i])]); P.push([X(to), Y(atH(p, r, to))]); return P; };
    if ((gi(b) !== a || ci(b) !== c) && !ui.wait) pen.line(g, path(gi(b), ci(b), 12), '#a7b1bb', small ? 1.8 : 2.6, [6, 5]);
    if (!ui.wait) pen.line(g, path(a, c, 12), 'rgba(194,58,43,.3)', small ? 2.4 : 4);
    if (ui.goal) { pen.line(g, [[X(0), Y(ui.goal)], [X(12), Y(ui.goal)]], HOUR, small ? 1.8 : 2.6, [7, 5]); }
    if (!wait) { pen.line(g, path(a, c, hNow), END, small ? 3 : 5); pen.line(g, [[X(hNow), Y(0)], [X(hNow), Y(T)]], HOUR, small ? 1.4 : 2, [4, 4]); }
    pen.dot(g, X(hNow), Y(T), small ? 4.4 : 7, END); if (T > 74) pen.chip(g, `${num(T)} °C`, X(hNow) + (small ? 9 : 16), Y(T) - (hNow > .1 ? small ? 8 : 14 : 0), small ? 14 : 19, {al: 'left', c: END, W: w}); else pen.chip(g, `${num(T)} °C`, clamp(X(hNow), X(1.6), X(10.2)), Y(T) - (small ? 16 : 26), small ? 14 : 19, {c: END, W: w});
  };

  /* 모닥불: 열의 세 갈래 길 */
  const camp = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 24 : 62), q = small ? .5 : 1, cx = x0 + W * .5, S = small ? 74 : 158, t = m.t, px = small ? 14 : 19;
    pen.fade(g, 0, 0, w, yb, '#c9d6f1', '#f3e4ea', '#ffeedd'); for (const [u, r, c] of [[.05, 190, '#b7c8c9'], [.42, 240, '#c5d2cf'], [.9, 220, '#b9cac8']]) { g.beginPath(); g.ellipse(x0 + W * u, yb, r * q * 1.4, r * q * .62, 0, PI, 0); g.fillStyle = c; g.fill(); }
    pen.fade(g, 0, yb, w, h - yb, '#cdbf98', '#b7a77f');
    const gl = g.createRadialGradient(cx, yb - S * .4, 4, cx, yb - S * .4, S * 1.6); gl.addColorStop(0, 'rgba(255,170,80,.5)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); pen.dot(g, cx, yb - S * .4, S * 1.6, gl);
    /* 떠오르는 뜨거운 공기 */
    for (const d of [-.34, 0, .34]) { const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16; P.push([cx + d * S * (1 + u * .7) + sin(u * 8 - (still ? 0 : t * 2.4) + d * 5) * S * .07, yb - S * (1.02 + u * (small ? 1.05 : .95))]); } pen.line(g, P.slice(0, 15), 'rgba(226,96,40,.55)', small ? 3 : 7); const e = P[16], f = P[14]; pen.arrow(g, f[0], f[1], mix(f[0], e[0], 1.6), mix(f[1], e[1], 1.6), 'rgba(226,96,40,.75)', small ? 3 : 7); }
    for (let i = 0; i < 9; i++) { const u = ((still ? .4 : t * .28) + i * .117) % 1; pen.dot(g, cx + sin(i * 2.4 + u * 5) * S * .4, yb - S * (.6 + u * 1.4), (small ? 1.6 : 3) * (1 - u * .6), `rgba(255,140,40,${1 - u})`); }
    /* 돌과 장작 */
    for (let i = 0; i < 7; i++) pen.dot(g, cx + (i - 3) * S * .24, yb + 4 * q, S * .1, i % 2 ? '#9aa0a6' : '#868d95');
    for (const [a, b] of [[-1, 1], [1, -1]]) { pen.line(g, [[cx + a * S * .46, yb - 4 * q], [cx + b * S * .34, yb - S * .2]], '#7a5233', 20 * q); pen.dot(g, cx + a * S * .46, yb - 4 * q, 10 * q, '#c99a66'); }
    flame(g, cx - S * .16, yb - S * .06, S * .8, t); flame(g, cx + S * .2, yb - S * .06, S * .72, t + 2); flame(g, cx, yb - S * .04, S, t + 1);
    /* 쇠꼬챙이를 든 사람 */
    const lx = x0 + W * (small ? .13 : .14), ph = small ? 96 : 190, hx = lx + ph * .24, hy = yb - ph * .5, ex = cx - S * .05, ey = yb - S * .34;
    person(g, lx, yb, ph, {c: '#4f8f6b'});
    const sg = g.createLinearGradient(hx, 0, ex, 0); sg.addColorStop(0, '#8a96a3'); sg.addColorStop(.35, '#a98f8a'); sg.addColorStop(.75, '#e5682e'); sg.addColorStop(1, '#ffb04a'); pen.line(g, [[hx - 8 * q, hy - 2 * q], [ex, ey]], sg, 8 * q); pen.dot(g, hx, hy, 9 * q, '#f1c7a1');
    for (let i = 0; i < 4; i++) { const u = ((still ? .5 : t * .22) + i / 4) % 1; pen.dot(g, mix(ex, hx, u), mix(ey, hy, u) - 12 * q, (small ? 2 : 4) * (1 - u * .4), `rgba(232,88,30,${1 - u * .5})`); }
    /* 불을 쬐는 사람과 적외선 */
    const rx = x0 + W * (small ? .87 : .86); person(g, rx, yb, ph, {c: '#c9713f', face: -1, palm: 1});
    for (let i = 0; i < 3; i++) { const y0 = yb - S * (.3 + i * .2), y1 = yb - ph * (.42 + i * .16); const P = [], a = cx + S * .46, z = rx - ph * .38; for (let k = 0; k <= 36; k++) { const u = k / 36; P.push([mix(a, z, u), mix(y0, y1, u) + sin(u * 26 - (still ? 0 : t * 8)) * (small ? 2.6 : 5)]); } pen.line(g, P, RAY, small ? 1.8 : 3.4); }
    pen.chip(g, '전도', (hx + ex) / 2 - (small ? 8 : 24), (hy + ey) / 2 - (small ? 22 : 40), px, {c: MATC, W: w}); pen.chip(g, '대류', cx, A.y0 + (small ? 8 : 20), px, {c: SUMT}); pen.chip(g, '복사', (cx + S * .46 + rx - ph * .38) / 2, yb - ph * .84, px, {c: RAY, W: w});
  };

  /* 냄비 속의 대류 */
  const pot = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 18 : 44), top = A.y0, cx = x0 + W * .5, pw = small ? 236 : min(W * .66, 500), fy = yb - (small ? 30 : 62), ph = fy - top - (small ? 14 : 34), py = fy - ph, q = small ? .5 : 1, t = still ? 1 : m.t;
    pen.fade(g, 0, 0, w, yb, '#fdf1e6', '#fffaf4'); pen.fade(g, 0, yb, w, h - yb, '#c9ced4', '#aab2ba');
    pen.box(g, cx - pw * .36, yb - 12 * q, pw * .72, 12 * q, 4 * q, '#4a545f'); for (let i = -3; i <= 3; i++) flame(g, cx + i * pw * .085, yb - 11 * q, (small ? 21 : 46) * (1 - abs(i) * .05), t + i);
    for (const a of [-1, 1]) { pen.line(g, [[cx + a * pw * .5, py + ph * .3], [cx + a * (pw * .5 + 34 * q), py + ph * .3]], '#6b7682', 13 * q); }
    pen.box(g, cx - pw / 2, py, pw, ph, 18 * q, '#c4ced7'); pen.box(g, cx - pw / 2 + 7 * q, py + 3 * q, pw - 14 * q, ph - 10 * q, 13 * q, '#fdfeff');
    const wy = py + ph * .14, wh = ph - ph * .14 - 8 * q, iw = pw - 14 * q; g.save(); g.beginPath(); g.roundRect(cx - iw / 2, wy, iw, wh, [0, 0, 13 * q, 13 * q]); g.clip(); pen.fade(g, cx - iw / 2, wy, iw, wh, '#cbe3f7', '#d9dff5', '#f7d6cb');
    /* 두 고리: 가운데에서 올라가고 가장자리에서 내려온다 */
    for (const d of [-1, 1]) for (let i = 0; i < (small ? 34 : 64); i++) {
      const k = .22 + .78 * sqrt(rnd(i, d)), u = -(t * .55 / (.6 + k * .5) + rnd(i, d + 5) * 2 * PI), ox = cx + d * iw * .25, X = ox - d * cos(u) * iw * .225 * k, Yy = wy + wh / 2 + sin(u) * wh * .43 * k;
      /* u 가 줄면서: 가운데(cos=1) 쪽에서는 위로 */
      const near = (1 + cos(u)) / 2, low = clamp((Yy - wy) / wh, 0, 1); pen.ball(g, X, Yy, small ? 3 : 5.6, rgb(8 + 76 * clamp(near * .75 + low * .35, 0, 1)));
    }
    g.restore();
    const ar = (x, a, b, c) => pen.arrow(g, x, a, x, b, c, small ? 4 : 9); ar(cx, wy + wh * .8, wy + wh * .26, 'rgba(226,84,30,.85)'); for (const d of [-1, 1]) ar(cx + d * iw * .44, wy + wh * .24, wy + wh * .74, 'rgba(58,112,200,.85)');
    const px = small ? 13 : 17; pen.chip(g, '데워진 물', cx, wy + wh * .13, px, {c: SUMT}); for (const d of small ? [1] : [-1, 1]) pen.chip(g, '식은 물', cx + d * iw * (small ? .38 : .4), wy + wh * .88, px, {c: COLD, W: w});
  };

  /* 두 벽 사이를 크게 본 모습 */
  const between = (g, w, h, m, ray) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 18), top = A.y0, yb = h - (small ? 6 : 18), gap = small ? 8 : 20, cw = (x1 - x0 - gap) / 2, H = yb - top, wl = small ? 34 : 72, px = small ? 14 : 18, t = still ? 1.3 : m.t;
    pen.fade(g, 0, 0, w, h, '#fdf3ea', '#f6f6fb');
    [0, 1].forEach(i => {
      const x = x0 + i * (cw + gap), a = x + wl, z = x + cw - wl, D = z - a, vac = ray || i, [c1, c2] = ray && !i ? tone(0) : tone(1);
      g.save(); g.beginPath(); g.roundRect(x, top, cw, H, 12); g.clip(); g.fillStyle = vac ? '#f7f6fc' : '#e3f0f9'; g.fillRect(x, top, cw, H);
      /* 속벽(뜨겁다)과 바깥벽 */
      for (const [X, L] of [[x, 1], [z, 0]]) { const s = g.createLinearGradient(X, 0, X + wl, 0); s.addColorStop(L ? 0 : 1, c2); s.addColorStop(L ? 1 : 0, c1); g.fillStyle = s; g.fillRect(X, top, wl, H); const hot = ray ? (i ? (L ? .5 : 0) : L ? .26 : .18) : L ? .5 : i ? 0 : .3; g.fillStyle = `rgba(240,96,30,${hot})`; g.fillRect(X, top, wl, H); }
      if (!ray && !i) for (let k = 0; k < (small ? 16 : 30); k++) { const u = (t * (.3 + k % 4 * .07) + rnd(k) * 2) % 2, go = u < 1, v = go ? u : 2 - u, y = top + H * (.18 + .64 * (k + .5) / (small ? 16 : 30)) + sin(t + k) * 5, X = a + 6 + v * (D - 12); if (!still) pen.line(g, [[X - (go ? 1 : -1) * (small ? 8 : 17), y], [X, y]], go ? 'rgba(232,96,34,.35)' : 'rgba(70,124,210,.35)', small ? 2 : 4); pen.ball(g, X, y, small ? 3.2 : 6, go ? '#e8602a' : '#4a7fd0'); }
      if (ray) for (let k = 0; k < 4; k++) {
        const y = top + H * (.3 + k * .185), n = small ? 3 : 4, ph = t * 7;
        if (!i) { wavy(g, a + 3, y, z - (small ? 10 : 20), small ? 4 : 8, n, RAY, small ? 2.6 : 5, ph); pen.area(g, [[z - 1, y], [z - (small ? 11 : 22), y - (small ? 5 : 10)], [z - (small ? 11 : 22), y + (small ? 5 : 10)]], RAY); }
        else if (k % 2 === 0) { const e = small ? 7 : 15; wavy(g, a + 3, y - e, z - 4, small ? 3 : 6, n, 'rgba(160,58,148,.75)', small ? 1.8 : 3.2, ph); wavy(g, a + (small ? 10 : 20), y + e, z - 4, small ? 3 : 6, n, 'rgba(160,58,148,.75)', small ? 1.8 : 3.2, -ph); pen.area(g, [[a + 2, y + e], [a + (small ? 10 : 20), y + e - (small ? 4 : 8)], [a + (small ? 10 : 20), y + e + (small ? 4 : 8)]], RAY); }
      }
      g.restore();
      const cx = (a + z) / 2; pen.chip(g, ray ? (i ? '은빛 벽' : '검은 벽') : i ? '진공' : '공기', cx, top + (small ? 16 : 30), px, {c: ray ? COAT : GAP});
      if (!ray && i) pen.text(g, '텅 비었어요', cx, top + H * .52, small ? 14 : 20, {c: C.soft});
      pen.chip(g, `1초에 ${trim(ray ? M.rad(i) : M.cond(i), 1)} J`, cx, yb - (small ? 16 : 30), px, {c: ray ? RAY : AIR});
      if (!small) { pen.text(g, '속벽', x + wl / 2, yb - 22, 15, {w: 600}); pen.text(g, '바깥벽', z + wl / 2, yb - 22, 15, {w: 600}); }
    });
  };

  /* 병 넷의 여섯 시간 뒤 */
  const four = (g, w, h, m) => {
    const {A, small} = m, yb = table(g, w, h, m), x0 = A.x0 + (small ? 2 : 6), W = w - x0 - (small ? 2 : 14), top = A.y0, H = min((yb - top) * (small ? .68 : .74), 330), k = still ? 1 : clamp(m.t / 2.6, 0, 1), hh = 6 * k;
    [['공기, 검정', 0, 0], ['공기, 은빛', 0, 1], ['진공, 검정', 1, 0], ['진공, 은빛', 1, 1]].forEach(([n, a, c], i) => {
      const x = x0 + W * (i + .5) / 4, T = atH(a, c, hh); flask(g, x, yb, H, m, {cut: 1, gap: a, coat: c, T});
      pen.chip(g, `${num(T)} °C`, x, yb - H - (small ? 15 : 26), small ? 15 : 24, {c: T > 40 ? END : COLD, W: w}); pen.text(g, small ? n.replace(', ', '·') : n, x, h - (small ? 8 : 20), small ? 13 : 16, {w: 600});
    });
    pen.chip(g, `${num(hh)}시간 뒤`, w - (small ? 6 : 18), top + (small ? 6 : 14), small ? 13 : 16, {al: 'right', c: HOUR, W: w});
  };

  /* 온돌방 */
  const ondol = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0 + (small ? 2 : 8), yf = h - (small ? 40 : 96), q = small ? .5 : 1, t = still ? 1 : m.t, cx = (x0 + x1) / 2;
    pen.fade(g, 0, 0, w, h, '#eef2f8', '#e8e2dc'); pen.box(g, x0, top, W, yf - top, 0, on ? '#fdeadb' : '#f6efe6'); pen.box(g, x0 - 4, top - 9 * q, W + 8, 14 * q, 3, '#8a6242');
    for (const u of [.2, .8]) { const bw = small ? 62 : 128, bh = small ? 74 : 158, X = x0 + W * u - bw / 2, Y = top + (yf - top) * .2; pen.box(g, X, Y, bw, bh, 2, '#8f6a48'); pen.box(g, X + 5 * q, Y + 5 * q, bw - 10 * q, bh - 10 * q, 1, '#fffaf0'); for (let i = 1; i < 4; i++) { pen.line(g, [[X + bw * i / 4, Y], [X + bw * i / 4, Y + bh]], '#a9835e', 3 * q); pen.line(g, [[X, Y + bh * i / 4], [X + bw, Y + bh * i / 4]], '#a9835e', 3 * q); } }
    pen.box(g, x0, yf, W, 12 * q, 0, '#e3b572'); for (let X = x0, i = 0; X < x1; X += 62 * q, i++) pen.box(g, X + 2, yf + 12 * q, 58 * q, h, 3, i % 2 ? '#a49a90' : '#948a80');
    g.save(); g.beginPath(); g.rect(x0, yf + 26 * q, W, h); g.clip(); for (let i = 0; i < 4; i++) wavy(g, x0, yf + (34 + i * 14) * q, x1, 4 * q, 5, 'rgba(240,100,36,.75)', 5 * q, t * 3 + i); g.restore();
    person(g, cx, yf, small ? 88 : 178, {sit: 1, c: '#7a86c4'});
    if (on) for (const d of [-1, 1]) {
      const ox = cx + d * W * .27, rx = W * .17, ry = (yf - top) * .36, oy = (top + yf) / 2, P = u => [ox - d * cos(u) * rx, oy + sin(u) * ry];
      for (let i = 0; i < (small ? 14 : 24); i++) { const u = -(t * .5 + i * 2 * PI / (small ? 14 : 24)), [X, Y] = P(u); pen.ball(g, X, Y, small ? 3 : 5.5, rgb(10 + 70 * (1 + cos(u)) / 2)); }
      pen.arrow(g, cx + d * W * .12, yf - (yf - top) * .25, cx + d * W * .12, top + (yf - top) * .3, 'rgba(226,84,30,.8)', small ? 3.4 : 7); pen.arrow(g, cx + d * W * .455, top + (yf - top) * .3, cx + d * W * .455, yf - (yf - top) * .25, 'rgba(58,112,200,.8)', small ? 3.4 : 7);
    } else { pen.text(g, '?', cx - W * .27, (top + yf) / 2, small ? 26 : 48, {c: SUMT, w: 600}); pen.text(g, '?', cx + W * .27, (top + yf) / 2, small ? 26 : 48, {c: SUMT, w: 600}); }
  };
  /* 한여름의 얼음물 */
  const icy = (g, w, h, m, on) => {
    const {A, small} = m, yb = table(g, w, h, m), x0 = A.x0, W = w - x0, top = A.y0, H = yb - top - (small ? 4 : 10), x = x0 + W * .5, q = small ? .5 : 1; pen.fade(g, 0, 0, w, yb, '#cfe6f8', '#fff8e6');
    pen.dot(g, w - (small ? 40 : 96), top + (small ? 26 : 58), small ? 17 : 36, '#ffcf52'); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + (still ? 0 : m.t * .2), r = small ? 23 : 48; pen.line(g, [[w - (small ? 40 : 96) + cos(a) * r, top + (small ? 26 : 58) + sin(a) * r], [w - (small ? 40 : 96) + cos(a) * r * 1.3, top + (small ? 26 : 58) + sin(a) * r * 1.3]], '#ffcf52', small ? 2.4 : 5); }
    const F = flask(g, x, yb, H, m, {cut: 1, gap: 1, coat: 1, ice: 1}); pen.chip(g, '밖은 33 °C', x0 + W * (small ? .16 : .17), top + (small ? 16 : 40), small ? 14 : 18, {c: SUMT, W: w});
    for (const d of [-1, 1]) for (const v of [.25, .5, .75]) { const y = yb - H * .8 * v, a = x + d * (F.a + (small ? 74 : 170)), z = x + d * (F.a + (small ? 6 : 12)); if (on) { pen.arrow(g, a, y - 6 * q, z, y - 6 * q, 'rgba(226,96,40,.85)', small ? 3.4 : 7); pen.arrow(g, z + d * 2, y - 2 * q, z + d * (small ? 40 : 92), y + 34 * q, 'rgba(226,96,40,.5)', small ? 2.6 : 5); } else pen.arrow(g, a, y, mix(a, z, .6), y, 'rgba(226,96,40,.6)', small ? 3 : 6); }
  };
  const closed = (g, w, h, m) => {
    const {A, small} = m, yb = table(g, w, h, m), x0 = A.x0, W = w - x0, top = A.y0, H = yb - top - (small ? 6 : 14), x = x0 + W * .4;
    flask(g, x, yb, H, m, {cut: m.ui.open, gap: 1, coat: 1, T: 90}); const cx = x0 + W * .72, s = small ? .5 : 1.05, cy = yb;
    /* 갓 따른 찻잔 */
    pen.box(g, cx - 46 * s, cy - 62 * s, 92 * s, 62 * s, [6 * s, 6 * s, 26 * s, 26 * s], '#fff'); g.strokeStyle = '#d5bfae'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(cx - 46 * s, cy - 62 * s, 92 * s, 62 * s, [6 * s, 6 * s, 26 * s, 26 * s]); g.stroke(); g.beginPath(); g.arc(cx + 50 * s, cy - 36 * s, 17 * s, -1.5, 1.6); g.lineWidth = 8 * s; g.stroke(); g.beginPath(); g.ellipse(cx, cy - 60 * s, 41 * s, 6 * s, 0, 0, 7); g.fillStyle = '#c98444'; g.fill();
    for (let i = -1; i < 2; i++) { const P = []; for (let k = 0; k <= 14; k++) P.push([cx + i * 20 * s + sin(k * .7 - (still ? 0 : m.t * 2) + i) * 7 * s, cy - 74 * s - k * 7 * s]); pen.line(g, P, 'rgba(150,130,120,.4)', 5 * s); }
    pen.chip(g, '여섯 시간 뒤', cx, cy - (small ? 104 : 214), small ? 14 : 18, {c: HOUR, W: w});
  };

  const Qs = s => M.leak(gi(s), ci(s));
  const jug = {
    k: '보온병', nick: '보온병이 막는 길',
    s: {gap: 1, coat: 1, t: 6}, b: {gap: 0, coat: 0, t: 6}, act: 'gap', cols: '1fr 1.15fr 1.15fr 1.1fr',
    n: {
      gap: {i: 1, at: [0, 0], n: '두 벽 사이', opts: ['공기', '진공'], c: GAP},
      coat: {i: 1, at: [0, 1], n: '벽의 겉', opts: ['검정', '은빛'], c: COAT},
      cd: {at: [1, 0], n: '전도와 대류로 새는 열', u: 'J', fmt: x => trim(x, 1), c: AIR, f: s => M.cond(gi(s)), lo: () => 0, tag: (s, b) => (gi(s) === gi(b) ? '' : gi(s) ? '막힘' : '열림'), e: () => '물이 90 °C일 때 1초에'},
      rd: {at: [1, 1], n: '복사로 새는 열', u: 'J', fmt: x => trim(x, 1), c: RAY, f: s => M.rad(ci(s)), lo: () => 0, tag: (s, b) => (ci(s) === ci(b) ? '' : ci(s) ? '60분의 1' : '60배'), e: () => '물이 90 °C일 때 1초에'},
      Q: {at: [2, 0], n: '모두 더한 열', u: 'J', fmt: x => trim(x, 1), c: SUM, t: SUMT, f: Qs, lo: () => 0, e: s => `${tint(AIR, trim(M.cond(gi(s)), 1))} + ${tint(RAY, trim(M.rad(ci(s)), 1))} + 마개 2`},
      t: {i: 1, at: [2, 1], n: '지난 시간', u: '시간', min: 1, max: 12, step: 1, x0: 0, c: HOUR},
      T: {at: [3, .5], n: '차의 온도', u: '°C', c: END, f: Tt, lo: () => 0, hi: () => 95, tag: () => '', e: () => '처음 90 °C, 방 20 °C'},
    },
    l: [['gap', 'cd', '비우면 막혀요'], ['coat', 'rd', '비추면 막혀요'], ['cd', 'Q'], ['rd', 'Q'], ['Q', 'T', '새는 만큼 식어요'], ['t', 'T']],
    touch(m) { if (m.ui.wait === 2) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '보온병 속의 차는 어떻게<br>여섯 시간이나 뜨거울까요?', p: '컵에 따른 차는 한두 시간이면 식어 버려요. 보온병에는 전기도 불도 없는데 저녁까지 뜨거워요.',
        s: {gap: 1, coat: 1, t: 6}, show: [], fix: 1, ui: {shut: 1}, ask: ['병이 스스로 열을 내서', '열이 나갈 길을 막아서', '차를 아주 뜨겁게 담아서'],
        a: {h: '벽이 두 겹이고<br>그 사이가 텅 비어 있어요', show: [], ui: {shut: 1, open: 1}, p: ['병은 열을 내지 않아요. 잘라 보면 벽이 두 겹이고 그 사이에는 공기조차 없어요. 열이 나갈 길을 막은 거예요.', '맞아요. 잘라 보면 벽이 두 겹이고 그 사이에는 공기조차 없어요. 안쪽 벽은 거울처럼 반짝여요.', '뜨겁게 담아도 컵에서는 금세 식어요. 잘라 보면 벽이 두 겹이고 그 사이에는 공기조차 없어요. 열이 나갈 길을 막은 거예요.']},
        go: '어떤 길이 있을까요?',
      },
      {
        k: '세 갈래', h: '열은 세 가지 길로<br>옮겨 가요', p: '불에 넣은 쇠꼬챙이는 손잡이까지 뜨거워져요. <b>전도</b>예요. 데워진 공기는 위로 올라가며 열을 날라요. <b>대류</b>예요. 불에 닿지 않은 손도 따뜻해져요. <b>복사</b>예요.',
        s: {gap: 0, coat: 0, t: 6}, show: [], lit: [], fix: 1, ui: {fire: 1},
      },
      {
        k: '대류', h: '데워진 물이 떠오르고<br>식은 물이 가라앉아요', p: '물이나 공기는 데우면 부풀어서 가벼워져요. 알갱이가 직접 자리를 옮기며 열을 나르는 것이 전도와 달라요. 그래서 물과 공기처럼 흐르는 것에서만 일어나요.',
        s: {gap: 0, coat: 0, t: 6}, show: [], lit: [], fix: 1, ui: {pot: 1},
      },
      {
        k: '진공', h: '벽 사이를 텅 비우면<br>전도와 대류가 막혀요', p: '공기가 있으면 알갱이가 뜨거운 벽에서 열을 받아 바깥벽에 전해 줘요. 진공에는 열을 나를 알갱이가 없어요.',
        s: {gap: 1, coat: 0, t: 6}, b: {gap: 0, coat: 0, t: 6}, act: 'gap', show: ['cd'], lit: ['gap', 'cd'], fix: 1, ui: {air: 1},
      },
      {
        k: '은빛 벽', h: '은빛 벽은 적외선을<br>되돌려 보내요', p: '모든 물체는 눈에 안 보이는 적외선을 내요. 햇볕이 우주를 건너오듯 진공도 건너가요. 은빛 벽은 적외선을 조금만 내고, 온 것은 거울처럼 되돌려 보내요.',
        s: {gap: 1, coat: 1, t: 6}, b: {gap: 1, coat: 0, t: 6}, act: 'coat', show: ['cd', 'rd'], lit: ['coat', 'rd'], fix: 1, ui: {ray: 1},
      },
      {
        k: '합치기', h: '모든 길을 막아야<br>여섯 시간 뒤에도 70 °C예요', p: '한 길만 막으면 남은 길로 열이 다 빠져나가요. 물통의 구멍 둘 가운데 하나만 막은 것과 같아요. 마개로는 조금 새어서 보온병의 차도 천천히 식어요.',
        s: {gap: 1, coat: 1, t: 6}, b: {gap: 1, coat: 1, t: 6}, fix: 1, ui: {four: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (gi(s) && ci(s) ? `길을 모두 막으면<br>${num(s.t)}시간 뒤에 ${num(Tt(s))} °C예요` : gi(s) || ci(s) ? `${gi(s) ? '복사' : '전도와 대류'}를 막지 않으면<br>${num(s.t)}시간 뒤에 ${num(Tt(s))} °C예요` : `하나도 막지 않으면<br>${num(s.t)}시간 뒤에 ${num(Tt(s))} °C예요`), p: '벽 사이와 벽의 겉, 지난 시간을 바꿔 보세요. 회색 점선은 하나도 막지 않은 병이에요. 차 0.5 kg이 식는 모습을 모형으로 셈했어요.',
        s: {gap: 1, coat: 0, t: 6}, b: {gap: 0, coat: 0, t: 6}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '여덟 시간 뒤에도 60 °C가<br>넘는 병을 만들어 보세요', p: '벽 사이와 벽의 겉을 고르고 차를 담아 두세요.',
            s: {gap: 0, coat: 0, t: 8}, b: {gap: 0, coat: 0, t: 8}, act: 'gap', show: [], fix: ['t'], ui: {wait: 1, goal: 60}, btn: '차를 담아 두기', throw: m => { m.ui.wait = 2; m.t = 0; return 2.5; }, after: {wait: 0},
            ok: m => Tt(m.s) > 60, yes: '맞았어요. 진공과 은빛 벽이에요', yp: '전도와 대류는 진공으로, 복사는 은빛 벽으로 막았어요. 우주선과 냉동 탱크도 같은 방법으로 온도를 지켜요.',
            no: ({s}) => `${num(Tt(s))} °C로 식었어요. ${gi(s) ? '적외선이 나가는 길이 남았어요.' : ci(s) ? '공기가 열을 나르는 길이 남았어요.' : '두 길이 모두 열려 있어요.'}`,
          },
          {
            h: '온돌은 바닥만 데우는데<br>왜 방 전체가 따뜻해질까요?', p: '바닥 밑으로 뜨거운 물이나 연기가 지나가요.',
            s: {gap: 1, coat: 1, t: 6}, b: {gap: 1, coat: 1, t: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {room: 1}, after: {room: 2}, ask: ['공기가 열을 잘 전도해서', '데워진 공기가 돌아서', '천장이 스스로 열을 내서'], ok: 1,
            yes: '맞았어요. 대류 덕분이에요', yp: '바닥에서 데워진 공기가 올라가고 식은 공기가 내려와 다시 데워져요. 그래서 난방은 아래에, 에어컨은 위에 두는 것이 좋아요. 앉은 몸에는 전도로도 열이 와요.',
            why: ['공기는 열을 잘 전하지 못해요. 단열재 속에 가두어 쓸 정도예요.', '', '천장은 데우지 않았어요. 무엇이 열을 위로 날랐을까요?'],
          },
          {
            h: '한여름에 얼음물을<br>보온병에 담으면 어떻게 될까요?', p: '보온병은 뜨거운 것을 뜨겁게 지키는 병이에요.',
            s: {gap: 1, coat: 1, t: 6}, b: {gap: 1, coat: 1, t: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {ice: 1}, after: {ice: 2}, ask: ['따뜻해져서 금세 녹는다', '컵에 담은 것과 똑같이 녹는다', '오랫동안 차갑다'], ok: 2,
            yes: '맞았어요. 오랫동안 차가워요', yp: '보온병은 열을 만드는 것이 아니라 길을 막아요. 나가는 열도 들어오는 열도 똑같이 막으니 차가운 것은 차갑게 남아요. 잘 단열한 집이 여름에도 시원한 까닭이에요.',
            why: ['병은 열을 내지 않아요. 얼음을 녹이는 열은 어디에서 올까요?', '컵은 세 갈래 길이 모두 열려 있어요. 보온병은 어떨까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.shut) closed(g, w, h, m);
      else if (ui.fire) camp(g, w, h, m);
      else if (ui.pot) pot(g, w, h, m);
      else if (ui.air) between(g, w, h, m, 0);
      else if (ui.ray) between(g, w, h, m, 1);
      else if (ui.four) four(g, w, h, m);
      else if (ui.room) ondol(g, w, h, m, ui.room === 2);
      else if (ui.ice) icy(g, w, h, m, ui.ice === 2);
      else bottle(g, w, h, m);
      veil(g, A.x0, h, BG);
    },
  };
  Flow.add('M21-01', {parts: [wall, jug]});
})();
