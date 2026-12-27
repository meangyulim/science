/* M21-02 열팽창: ① 늘어나는 레일과 다리의 틈 ② 휘는 바이메탈(경보기 · 다리미).
   늘어나는 길이는 아주 작아서 그림에서는 크게 부풀리고, 부풀렸다고 화면에 적는다. 계산은 M21-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M21_02, K = M.A;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math;
  const HEAT = C.red, MATC = '#5b6875', EACH = C.plum, LEN = C.green, GROW = C.orange, GROWT = C.orangeT, GAP = C.blue, BG = '254,251,247';
  const ID = ['invar', 'steel', 'alum'], NM = ['인바', '철', '알루미늄'], G0 = 15;
  const mm = (v, d = 1) => trim(v * 1000, d);
  const rnd = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7 + 9.3) * 43758.5453; return v - floor(v); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(90,50,30,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ring = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  /* 온도에 따라 붉어지는 금속 */
  const TONE = {steel: [150, 162, 174], alum: [196, 206, 215], invar: [128, 146, 142], brass: [222, 176, 74], iron: [120, 130, 140]};
  const metal = (id, dT, a = 0) => { const k = clamp(dT / 60, 0, 1) * .42, c = TONE[id]; return `rgb(${[0, 1, 2].map(i => round(clamp(mix(c[i], [236, 96, 52][i], k) + a, 0, 255))).join()})`; };
  const bar = (g, x, y, w, h, id, dT, r = 2) => { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, metal(id, dT, 46)); s.addColorStop(.35, metal(id, dT, 12)); s.addColorStop(1, metal(id, dT, -34)); pen.box(g, x, y, w, h, r, s); };
  const sun = (g, x, y, r, t) => { for (let i = 0; i < 10; i++) { const a = i * PI / 5 + (still ? 0 : t * .2); pen.line(g, [[x + cos(a) * r * 1.35, y + sin(a) * r * 1.35], [x + cos(a) * r * 1.75, y + sin(a) * r * 1.75]], '#ffc83d', r * .16); } pen.dot(g, x, y, r, '#ffcf52'); };
  const thermo = (g, x, yb, len, T, lo, hi, small) => {
    const r = small ? 5 : 9, wd = small ? 5 : 9, y = yb - r - (len - r) * clamp((T - lo) / (hi - lo), 0, 1);
    pen.box(g, x - wd * .8, yb - len, wd * 1.6, len, wd * .8, '#fff'); pen.dot(g, x, yb, r * 1.35, '#fff');
    g.strokeStyle = '#aab4be'; g.lineWidth = small ? 1.2 : 1.8; g.beginPath(); g.roundRect(x - wd * .8, yb - len, wd * 1.6, len - r * .7, wd * .8); g.stroke();
    pen.dot(g, x, yb, r, C.red); pen.line(g, [[x, yb], [x, y]], C.red, wd * .62);
  };
  const flame = (g, x, y, s, t) => { for (const [d, k, c] of [[0, 1, '#f0702c'], [-.32, .7, '#f58f33'], [.34, .74, '#f58f33'], [0, .58, '#ffd45c']]) { const h = s * k * (still ? 1 : 1 + sin(t * 9 + d * 9 + k * 5) * .12), X = x + d * s, r = s * .26 * k; g.beginPath(); g.moveTo(X, y - h); g.bezierCurveTo(X + r * 1.6, y - h * .45, X + r * 1.3, y, X, y); g.bezierCurveTo(X - r * 1.3, y, X - r * 1.6, y - h * .45, X, y - h); g.fillStyle = c; g.fill(); } };

  /* ── 철로: 위에서 본 모습과 이음매를 크게 본 모습 ── */
  const each = s => K[ID[s.mat]] * s.dT * 1000, grow = s => M.grow(K[ID[s.mat]], s.L, s.dT) * 1000, left = s => G0 - grow(s);
  const track = (g, w, h, m, o = {}) => {
    const {A, small, s, fs} = m, x0 = A.x0 + (small ? 0 : 2), x1 = w, W = x1 - x0, top = A.y0, H = h - top, solo = o.solo, y1 = solo ? h : top + H * (small ? .44 : .47), cy = solo ? top + H * .56 : (top + y1) / 2 + (small ? 2 : 0), q = small ? .5 : 1, id = o.id || ID[s.mat], dT = o.dT ?? s.dT, k = still || !o.grow ? 1 : clamp(m.t / 1.8, 0, 1);
    const over = o.over ?? max(0, -left(s)), f = M.bow(over / 1000, s.L || 25) * k, gd = small ? 17 : 34, amp = clamp(f * (small ? 60 : 130), 0, solo ? H * .26 : (y1 - top) * .3), cx = x0 + W * .5;
    pen.fade(g, 0, 0, w, solo ? h : y1, '#dfe9c9', '#cfdcb4');
    for (let i = 0; i < (small ? 26 : 60); i++) pen.dot(g, rnd(i) * w, rnd(i, 2) * (solo ? h : y1), (small ? 2 : 4) * (.5 + rnd(i, 3)), 'rgba(120,150,84,.28)');
    /* 자갈길 */
    const bh = gd * 3.1; pen.box(g, -4, cy - bh / 2, w + 8, bh, 0, '#cbbfae'); for (let i = 0; i < (small ? 90 : 220); i++) pen.dot(g, rnd(i, 5) * w, cy - bh / 2 + rnd(i, 6) * bh, (small ? 1.6 : 3) * (.6 + rnd(i, 7) * .7), ['#b5a896', '#d8cdbd', '#a89a88'][i % 3]);
    const B = x => amp * sin(clamp((x - (cx - W * .3)) / (W * .6), 0, 1) * PI) ** 2 * sin((x - cx) / (W * .6) * 2 * PI * 1.0 + PI / 2);
    for (let x = -gd * .2; x < w + gd; x += gd * .82) { const y = cy + B(x) * .5; pen.box(g, x - gd * .15, y - gd * 1.1, gd * .3, gd * 2.2, 2, '#8a6a4c'); }
    const gp = o.nogap ? 0 : clamp(o.g ?? left(s), 0, 30) * (small ? .5 : .9);
    for (const d of [-1, 1]) for (const e of [-1, 1]) {
      const P = []; for (let i = 0; i <= 40; i++) { const x = e < 0 ? mix(-5, cx - gp / 2, i / 40) : mix(cx + gp / 2, w + 5, i / 40); P.push([x, cy + d * gd * .62 + B(x)]); }
      g.save(); g.lineCap = 'butt'; pen.line(g, P, 'rgba(60,50,40,.28)', gd * .3, [9999, 1]); pen.line(g, P, metal(id, dT, -18), gd * .24, [9999, 1]); pen.line(g, P, metal(id, dT, 60), gd * .09, [9999, 1]); g.restore();
    }
    if (o.sun) sun(g, w - (small ? 26 : 60), top + (small ? 18 : 34), small ? 11 : 22, m.t);
    if (solo) { if (o.q) pen.text(g, '?', cx, cy, small ? 40 : 76, {w: 600, c: HEAT, halo: 8}); if (amp > 3) for (const e of [-1, 1]) pen.arrow(g, cx + e * W * (small ? .47 : .46), cy - gd * 1.7, cx + e * W * .27, cy - gd * 1.7, HEAT, small ? 4 : 8); return; }
    /* 이음매를 크게: 옆에서 본 레일 두 토막 */
    pen.fade(g, 0, y1, w, h - y1, '#eef3f8', '#dfe6ee'); g.fillStyle = '#b9a88f'; g.fillRect(0, y1 - 1, w, small ? 2 : 4);
    const yt = y1 + (h - y1) * (small ? .34 : .34), rh = (h - y1) * (small ? .36 : .4), z = small ? 4.2 : 9, open = clamp(o.grow ? mix(15, left(s), k) : left(s), 0, 15) * z, hot = left(s) < -.01 && k > .98, cap = min(open, 15 * z), rx = cx;
    for (const e of [-1, 1]) {
      const a = e < 0 ? -5 : rx + cap / 2, b = e < 0 ? rx - cap / 2 : w + 5;
      const s1 = g.createLinearGradient(0, yt, 0, yt + rh); s1.addColorStop(0, metal(id, dT, 60)); s1.addColorStop(.24, metal(id, dT, 14)); s1.addColorStop(.27, metal(id, dT, -40)); s1.addColorStop(.32, metal(id, dT, -8)); s1.addColorStop(.8, metal(id, dT, -22)); s1.addColorStop(.84, metal(id, dT, 26)); s1.addColorStop(1, metal(id, dT, -30));
      pen.box(g, a, yt, b - a, rh, 2, s1); pen.box(g, a, yt + rh, b - a, small ? 7 : 16, 0, '#8a6a4c');
      if (dT > 3) pen.arrow(g, rx + e * (cap / 2 + (small ? 70 : 190)), yt + rh * .55, rx + e * (cap / 2 + (small ? 14 : 34)), yt + rh * .55, 'rgba(255,255,255,.9)', small ? 4 : 9);
    }
    /* 처음 끝 자리와 틈 */
    const sp = yt - (small ? 8 : 16); for (const e of [-1, 1]) pen.line(g, [[rx + e * 7.5 * z, yt - (small ? 6 : 12)], [rx + e * 7.5 * z, yt + rh]], 'rgba(90,105,120,.65)', small ? 1.4 : 2, [5, 4]);
    if (cap > 2) pen.span(g, rx - cap / 2, sp, rx + cap / 2, sp, GAP, small ? 2 : 3, small ? 4 : 6);
    if (hot) { const gl = g.createRadialGradient(rx, yt + rh / 2, 2, rx, yt + rh / 2, rh); gl.addColorStop(0, 'rgba(255,90,40,.75)'); gl.addColorStop(1, 'rgba(255,90,40,0)'); pen.dot(g, rx, yt + rh / 2, rh, gl); }
    if (o.val !== 0) pen.chip(g, hot ? `${trim(-left(s), 1)} mm 모자라요` : `남은 틈 ${trim(left(s), 1)} mm`, rx, small ? y1 + 13 : y1 + 28, small ? 14 : 19, {c: hot ? HEAT : GAP, W: w});
    if (!small) { pen.chip(g, `레일의 온도 ${num(10 + s.dT)} °C`, w - 18, y1 + 28, 16, {al: 'right', c: HEAT, W: w}); pen.chip(g, `${NM[s.mat]} 레일 ${num(s.L)} m`, x0 + 16, y1 + 28, 16, {al: 'left', c: LEN}); pen.text(g, '이음매를 크게 본 모습', w - 20, h - 14, 14, {al: 'right', c: C.soft}); }
    else pen.chip(g, `${num(10 + s.dT)} °C`, w - 5, y1 + 13, 13, {al: 'right', c: HEAT, W: w});
  };

  /* 알갱이 사이가 벌어진다 */
  const grid = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0, yb = h - (small ? 8 : 40), cw = (x1 - x0 - (small ? 8 : 22)) / 2, H = yb - top, px = small ? 13 : 17, n = small ? 5 : 6, nv = small ? 4 : 5, d0 = min((cw - (small ? 30 : 60)) / (n * 1.16), (H - (small ? 50 : 96)) / (nv * 1.12)), r = d0 * .3, t = still ? 1 : m.t;
    pen.fade(g, 0, 0, w, h, '#fdf4ec', '#f5f7fb');
    [['차가울 때', 1, .05, '#4a7fd0', GAP], ['뜨거울 때', 1.15, .2, '#e8602a', HEAT]].forEach(([ti, z, a, c, tc], i) => {
      const x = x0 + i * (cw + (small ? 8 : 22)), cx = x + cw / 2, cy = top + H * (small ? .56 : .54), d = d0 * z, d1 = d0, P = (u, v) => { const p = u * 2.4 + v * 4.1; return [cx + (u - (n - 1) / 2) * d + d0 * a * sin(t * 12 + p), cy + (v - (nv - 1) / 2) * d + d0 * a * cos(t * 10.4 + p * 1.7)]; };
      card(g, x, top, cw, H, 12, i ? '#fff5ef' : '#f3f8fe'); pen.chip(g, ti, cx, top + (small ? 16 : 28), px, {c: tc});
      for (let u = 0; u < n; u++) for (let v = 0; v < nv; v++) { const p = P(u, v); if (u < n - 1) pen.line(g, [p, P(u + 1, v)], 'rgba(130,140,155,.4)', small ? 1.6 : 2.8); if (v < nv - 1) pen.line(g, [p, P(u, v + 1)], 'rgba(130,140,155,.4)', small ? 1.6 : 2.8); }
      for (let u = 0; u < n; u++) for (let v = 0; v < nv; v++) pen.ball(g, ...P(u, v), r, c);
      const hw = d1 * n / 2, hh = d1 * nv / 2; g.setLineDash([6, 5]); g.strokeStyle = 'rgba(80,95,110,.75)'; g.lineWidth = small ? 1.4 : 2.2; g.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2); g.setLineDash([]);
      if (i) for (const e of [-1, 1]) pen.arrow(g, cx + e * hw, cy + hh * .02, cx + e * (hw * z + (small ? 5 : 10)), cy + hh * .02, GROWT, small ? 3.4 : 6);
    });
    if (!small) pen.text(g, '떨림과 벌어진 정도는 크게 부풀려 그렸어요', (x0 + x1) / 2, h - 20, 14, {c: C.soft});
  };

  /* 막대의 끝을 돋보기로: L [재료, 이름, 늘어난 mm], top 은 눈금 끝(mm) */
  const ends = (g, w, h, m, L, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 0 : 4), yb = h - (small ? 20 : 48), n = L.length, gap = small ? 6 : 14, hh = (yb - top - gap * (n - 1)) / n, px = small ? 13 : 17, zx = x0 + (x1 - x0) * (small ? .43 : .46), k = still ? 1 : clamp(m.t / 2, 0, 1), dT = o.dT * k;
    pen.fade(g, 0, 0, w, h, '#fdf4ec', '#f5f7fb');
    L.forEach(([id, name, v], i) => {
      const y = top + i * (hh + gap), bh = min(hh * .42, small ? 34 : 74), by = y + hh * (n > 1 ? .6 : .56) - bh / 2, sx = zx + (small ? 16 : 34), S = (x1 - sx - (small ? 34 : 70)) / o.top, X = u => sx + u * S;
      card(g, x0, y, x1 - x0, hh, small ? 8 : 12);
      /* 왼쪽: 막대 전체 */
      bar(g, x0 + (small ? 8 : 18), by, zx - x0 - (small ? 26 : 54), bh, id, dT, 3); pen.chip(g, name, x0 + (small ? 6 : 14), y + (small ? 13 : 24), px, {al: 'left', c: MATC});
      if (o.name && !small) pen.text(g, o.name, x0 + 18 + (zx - x0 - 54) / 2, by + bh / 2, 17, {w: 600, halo: 0, c: '#fff'});
      /* 오른쪽: 크게 본 끝 */
      g.save(); g.beginPath(); g.roundRect(zx, y + (small ? 3 : 6), x1 - zx - (small ? 3 : 6), hh - (small ? 6 : 12), small ? 6 : 10); g.clip(); g.fillStyle = '#eef4fa'; g.fillRect(zx, y, x1 - zx, hh);
      bar(g, zx - 4, by, X(v * k) - zx + 4, bh, id, dT, 1);
      pen.line(g, [[X(0), by - (small ? 6 : 12)], [X(0), by + bh + (small ? 3 : 6)]], 'rgba(80,95,110,.8)', small ? 1.4 : 2, [5, 4]);
      const ty = by + bh + (small ? 5 : 10); for (let u = 0; u <= o.top + 1e-9; u += o.st) { const big = abs(u / o.big - round(u / o.big)) < 1e-6; pen.line(g, [[X(u), ty], [X(u), ty + (big ? (small ? 7 : 14) : small ? 4 : 8)]], '#76838f', big ? 2 : 1.2); if (big && (!small || n < 3) && ty + (small ? 21 : 34) < y + hh - 3) pen.text(g, trim(u, 2), X(u), ty + (small ? 14 : 26), small ? 13 : 14, {c: C.soft, halo: 0}); }
      g.restore();
      pen.chip(g, `${trim(v * k, v < .1 ? 3 : 2)} mm`, X(v * k) + (small ? 6 : 14), by + bh * .5, small ? 14 : 20, {al: 'left', c: GROWT, W: x1 + 4});
      pen.line(g, [[zx - (small ? 18 : 36), by - 2], [zx, y + (small ? 5 : 12)]], '#b8c4cf', 1.4, [5, 4]); pen.line(g, [[zx - (small ? 18 : 36), by + bh + 2], [zx, y + hh - (small ? 5 : 12)]], '#b8c4cf', 1.4, [5, 4]);
    });
    pen.text(g, `${num(o.dT)} °C 올렸을 때 오른쪽 끝을 크게 본 모습이에요`, (x0 + x1) / 2, h - (small ? 9 : 22), small ? 13 : 15, {c: C.soft});
  };

  /* 다리와 톱니 이음매 */
  const bridge = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, H = h - top, q = small ? .5 : 1, k = still ? 1 : (1 - cos(clamp((m.t % 7) / 3 - .25, 0, 1) * PI)) / 2 * (m.t % 7 < 5.6 ? 1 : 1 - (m.t % 7 - 5.6) / 1.4), dy = top + H * (small ? .3 : .3), wy = top + H * (small ? .5 : .5), jx = x0 + W * .5;
    pen.fade(g, 0, 0, w, wy, '#cfe3f6', '#f4f9fd'); sun(g, w - (small ? 24 : 58), top + (small ? 12 : 26), small ? 9 : 19, m.t);
    for (const [u, r] of [[.12, 150], [.5, 210], [.86, 170]]) { g.beginPath(); g.ellipse(x0 + W * u, wy, r * q * 1.3, r * q * .5, 0, PI, 0); g.fillStyle = '#cfe0cf'; g.fill(); }
    pen.fade(g, 0, wy, w, h - wy, '#8fc2e4', '#6fa9d2');
    for (const u of [.02, .27, .5, .73, .98]) pen.box(g, x0 + W * u - 11 * q, dy + 10 * q, 22 * q, wy - dy + 4 * q, 2, '#a3adb7');
    const g1 = 5 * q * (1.6 - k); for (const e of [-1, 1]) { const a = e < 0 ? -5 : jx + g1, b = e < 0 ? jx - g1 : w + 5; pen.box(g, a, dy, b - a, 16 * q, 2, '#8d98a4'); pen.box(g, a, dy - 5 * q, b - a, 7 * q, 1, '#56616c'); pen.line(g, [[a, dy - 18 * q], [b, dy - 18 * q]], '#aab5bf', 2.4 * q + .6); for (let x = e < 0 ? jx - g1 - 4 : jx + g1 + 4; e < 0 ? x > -5 : x < w + 5; x += e * 34 * q) pen.line(g, [[x, dy - 18 * q], [x, dy - 4 * q]], '#aab5bf', 2 * q + .4); }
    const cx = x0 + ((still ? .2 : m.t * .07) % 1.1) * W; for (const [d, c] of [[0, '#d6573f'], [W * .4, '#3f73b5']]) { const x = x0 + (cx - x0 + d) % (W * 1.1); pen.box(g, x - 26 * q, dy - 20 * q, 52 * q, 12 * q, 4 * q, c); pen.box(g, x - 14 * q, dy - 30 * q, 28 * q, 12 * q, 4 * q, c); pen.dot(g, x - 14 * q, dy - 8 * q, 5 * q, '#2b3640'); pen.dot(g, x + 14 * q, dy - 8 * q, 5 * q, '#2b3640'); }
    /* 위에서 본 톱니 이음매 */
    const bx = x0 + W * (small ? .14 : .16), bw = W * (small ? .72 : .68), by = top + H * (small ? .55 : .56), bh = h - by - (small ? 8 : 24); pen.line(g, [[jx - 8 * q, dy + 16 * q], [bx + 10, by]], '#fff', small ? 1.6 : 2.4, [6, 5]); pen.line(g, [[jx + 8 * q, dy + 16 * q], [bx + bw - 10, by]], '#fff', small ? 1.6 : 2.4, [6, 5]);
    card(g, bx, by, bw, bh, small ? 8 : 12, '#59646f'); g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, small ? 8 : 12); g.clip();
    pen.line(g, [[bx, by + bh * .06], [bx + bw, by + bh * .06]], '#f2c94c', small ? 2 : 4); const mid = bx + bw / 2, op = (small ? 40 : 92) * (1 - k * .82), nt = 5, th = bh * .86 / nt, dp = small ? 46 : 110;
    g.fillStyle = '#2c343c'; g.fillRect(mid - dp / 2 - op / 2, by + bh * .1, dp + op, bh);
    for (const e of [-1, 1]) for (let i = 0; i < nt; i++) { const y = by + bh * .11 + i * th; const X = mid + e * (op / 2 + dp / 2); if (e < 0) pen.area(g, [[X - 2, y], [X, y], [X + dp, y + th * .25], [X + dp, y + th * .32], [X, y + th * .56], [X - 2, y + th * .56]], metal('steel', 50 * k, 20)); else pen.area(g, [[X + 2, y + th * .46], [X, y + th * .46], [X - dp, y + th * .75], [X - dp, y + th * .82], [X, y + th * 1.04], [X + 2, y + th * 1.04]], metal('steel', 50 * k, 20)); }
    for (const e of [-1, 1]) { const X = mid + e * (op / 2 + dp / 2); bar(g, e < 0 ? X - (small ? 14 : 30) : X, by + bh * .1, small ? 14 : 30, bh, 'steel', 50 * k, 0); }
    g.restore();
    const px = small ? 13 : 16; pen.chip(g, k > .5 ? '여름' : '겨울', bx + (small ? 6 : 14), by + bh * .5, px, {al: 'left', c: k > .5 ? HEAT : GAP}); pen.chip(g, small ? `${num(60 * k)} mm` : `다리가 ${num(60 * k)} mm 늘어남`, bx + bw - (small ? 6 : 14), by + bh * .5, px, {al: 'right', c: GROWT, W: w});
  };

  /* 높은 철탑 */
  const tower = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 16 : 36), H = yb - top - (small ? 8 : 16), cx = x0 + W * (small ? .3 : .3), q = small ? .5 : 1, y0 = yb - H, X = u => (small ? 4 : 8) + (small ? 26 : 62) * (1 - u) ** 1.5;
    pen.fade(g, 0, 0, w, yb, '#bfdcf4', '#f3f9fd', '#fdf6e8'); sun(g, w - (small ? 26 : 62), top + (small ? 16 : 36), small ? 11 : 23, m.t); pen.fade(g, 0, yb, w, h, '#b9cf9d', '#a6c08a');
    for (let i = 0; i < 12; i++) { const bh = (24 + rnd(i) * 60) * q; pen.box(g, x0 + W * i / 12, yb - bh, W / 13, bh, 1, i % 2 ? '#d5dfe8' : '#c7d4e0'); }
    const c = '#8a5a44', n = 13; for (const e of [-1, 1]) pen.line(g, Array.from({length: 21}, (_, i) => [cx + e * X(i / 20), yb - H * .94 * i / 20]), c, small ? 2.4 : 5);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; pen.line(g, [[cx - X(a), yb - H * .94 * a], [cx + X(b), yb - H * .94 * b]], c, small ? 1 : 2); pen.line(g, [[cx + X(a), yb - H * .94 * a], [cx - X(b), yb - H * .94 * b]], c, small ? 1 : 2); pen.line(g, [[cx - X(b), yb - H * .94 * b], [cx + X(b), yb - H * .94 * b]], c, small ? 1.2 : 2.4); }
    pen.line(g, [[cx, yb - H * .93], [cx, y0]], c, small ? 2 : 4); pen.dot(g, cx, y0, small ? 2.4 : 5, C.red);
    const sx = cx - (small ? 42 : 96); pen.span(g, sx, yb, sx, y0, LEN, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '300 m', sx, yb - H * .5, small ? 14 : 18, {c: LEN, W: w});
    /* 오른쪽: 꼭대기를 크게 */
    const R = small ? 62 : 138, bx = x0 + W * (small ? .72 : .7), by = top + (h - top) * (small ? .52 : .52); pen.line(g, [[cx + 4, y0], [bx - R * .8, by - R * .6]], '#fff', 2, [6, 5]);
    g.save(); g.beginPath(); g.arc(bx, by, R, 0, 7); g.clip(); pen.fade(g, bx - R, by - R, R * 2, R * 2, '#d6e9f8', '#f7fbfe'); const up = on ? (still ? 1 : clamp(m.t / 1.6, 0, 1)) * R * .72 : 0, pw = R * .3, py = by + R * .32;
    g.setLineDash([6, 5]); g.strokeStyle = 'rgba(80,95,110,.8)'; g.lineWidth = 2; g.strokeRect(bx - R * .42 - pw / 2, py, pw, R); g.setLineDash([]); bar(g, bx - R * .42 - pw / 2, py - up, pw, R * 1.4, 'iron', on ? 40 : 0, 3);
    if (on) { pen.span(g, bx - R * .05, py, bx - R * .05, py - up, GROWT, small ? 2.2 : 3.4, small ? 4 : 7); pen.box(g, bx + R * .3, py - R * .77, R * .38, R * .77, R * .06, '#2b3640'); pen.box(g, bx + R * .33, py - R * .72, R * .32, R * .66, R * .03, '#bcdcf5'); } else pen.text(g, '?', bx + R * .28, by, small ? 34 : 64, {w: 600, c: GROWT});
    g.restore(); ring(g, bx, by, R, '#fff', small ? 4 : 8); ring(g, bx, by, R + (small ? 2 : 4), '#a9bccd', small ? 1.4 : 2.4); if (on) pen.chip(g, '약 14 cm', bx, by + R * .66, small ? 14 : 20, {c: GROWT, W: w});
    if (!small) pen.chip(g, '40 °C 오르면', bx, by - R - 26, 16, {c: HEAT, W: w});
  };

  /* 구멍 뚫린 쇠판 */
  const plate = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 14 : 34), H = yb - top, S = min(H * (small ? .66 : .6), W * .3), px = small ? 14 : 18, k = on ? 1 + .17 * (still ? 1 : clamp(m.t / 1.8, 0, 1)) : 1;
    pen.fade(g, 0, 0, w, h, '#fdf4ec', '#f3f5f9');
    [[.27, 0, '데우기 전', 1], [.74, 1, on ? '데운 뒤' : '데우면?', k]].forEach(([u, hot, n, z]) => {
      const cx = x0 + W * u, cy = top + H * (small ? .54 : .5), a = S * z / 2, r = S * .27 * z, f = hot && on ? 60 : hot ? 14 : 0;
      if (hot) for (let i = -2; i <= 2; i++) flame(g, cx + i * S * .22, yb + (small ? 6 : 12), S * .24, m.t + i);
      g.save(); g.shadowColor = 'rgba(50,40,30,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.beginPath(); g.roundRect(cx - a, cy - a, a * 2, a * 2, small ? 5 : 10); g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 2 * PI, true); const s = g.createLinearGradient(cx - a, cy - a, cx + a, cy + a); s.addColorStop(0, metal('steel', f, 40)); s.addColorStop(1, metal('steel', f, -26)); g.fillStyle = s; g.fill('evenodd'); g.restore();
      if (hot && on) { g.setLineDash([6, 5]); g.strokeStyle = '#3d4a56'; g.lineWidth = small ? 1.6 : 2.6; g.strokeRect(cx - S / 2, cy - S / 2, S, S); g.beginPath(); g.arc(cx, cy, S * .27, 0, 7); g.stroke(); g.setLineDash([]); for (let i = 0; i < 4; i++) { const b = i * PI / 2 + PI / 4; pen.arrow(g, cx + cos(b) * r * 1.02, cy + sin(b) * r * 1.02, cx + cos(b) * (r + S * .15), cy + sin(b) * (r + S * .15), GROWT, small ? 3 : 6); } }
      if (hot && !on) pen.text(g, '?', cx, cy, small ? 32 : 60, {w: 600, c: HEAT});
      pen.chip(g, n, cx, top + (small ? 14 : 22), px, {c: hot ? HEAT : GAP});
    });
    if (on && !small) pen.text(g, '커진 정도는 크게 부풀려 그렸어요', x0 + W * .27, yb - 4, 14, {c: C.soft});
  };

  const rail = {
    k: '철로', nick: '철로와 다리의 틈',
    s: {dT: 50, mat: 1, L: 25}, b: {dT: 50, mat: 1, L: 25}, act: 'dT', cols: '1.05fr 1.1fr 1.1fr 1.05fr',
    n: {
      dT: {i: 1, at: [0, 0], n: '오른 온도', u: '°C', min: 0, max: 60, step: 5, x0: 0, c: HEAT},
      mat: {i: 1, at: [0, 1], n: '레일의 재료', opts: NM, c: MATC},
      e: {at: [1, 0], n: '1 m마다 늘어난 길이', u: 'mm', fmt: x => trim(x, 2), c: EACH, f: each, lo: () => 0, e: s => `1 °C에 ${tint(MATC, trim(K[ID[s.mat]] * 1000, 4) + ' mm')} × ${tint(HEAT, num(s.dT))}`},
      L: {i: 1, at: [1, 1], n: '처음 길이', u: 'm', min: 5, max: 100, step: 5, x0: 0, c: LEN},
      D: {at: [2, .5], n: '늘어난 길이', u: 'mm', fmt: x => trim(x, 1), c: GROW, t: GROWT, f: grow, lo: () => 0, e: s => `${tint(EACH, trim(each(s), 2) + ' mm')} × ${tint(LEN, num(s.L) + ' m')}`},
      G: {at: [3, .5], n: '남은 틈', c: GAP, col: s => (left(s) < -.01 ? HEAT : GAP), f: left, fmt: x => trim(abs(x), 1), un: s => (left(s) < -.01 ? 'mm 모자라요' : 'mm'), tag: () => '', e: s => `15 mm − ${tint(GROWT, trim(grow(s), 1) + ' mm')}`},
    },
    l: [['dT', 'e', '뜨거울수록 벌어져요'], ['mat', 'e', '재료마다 달라요'], ['e', 'D'], ['L', 'D', '길수록 많이'], ['D', 'G', '틈을 메워요']],
    steps: [
      {
        k: '예상', h: '틈 없이 이은 철로는<br>한여름에 어떻게 될까요?', p: '레일은 단단한 쇠예요. 햇볕을 받은 레일은 60 °C 가까이 뜨거워져요.',
        s: {dT: 50, mat: 1, L: 25}, show: [], fix: 1, ui: {top: 1}, ask: ['아무 일도 없다', '녹아서 납작해진다', '옆으로 휘어진다'],
        a: {h: '늘어날 자리가 없어서<br>옆으로 휘어요', show: [], ui: {top: 2}, enter: m => { m.t = 0; }, p: ['쇠는 단단해서 그대로일 것 같지요. 그런데 레일은 뜨거워지면 길어져요. 밀어낼 자리가 없으면 옆으로 휘어요.', '쇠는 1,500 °C쯤 되어야 녹아요. 녹지는 않지만 길어져요. 밀어낼 자리가 없으면 옆으로 휘어요.', '맞아요. 레일은 뜨거워지면 길어져요. 밀어낼 자리가 없으면 옆으로 휘어요. 기차가 지나가면 큰일이 나요.']},
        go: '왜 길어질까요?',
      },
      {
        k: '알갱이', h: '알갱이가 더 크게 떨면서<br>서로 멀어져요', p: '알갱이가 커지는 것이 아니에요. 떨림이 커지면 이웃과 부딪치는 자리가 멀어져서 사이가 벌어져요. 모든 방향으로 조금씩 커져요. 이것이 <b>열팽창</b>이에요.',
        s: {dT: 50, mat: 1, L: 25}, show: [], lit: ['dT'], fix: 1, ui: {grid: 1},
      },
      {
        k: '1 m마다', h: '철 1 m는 50 °C 오르면<br>0.6 mm 늘어나요', p: '1 °C 오를 때 1 m마다 0.012 mm씩이에요. 눈으로는 보이지 않을 만큼 작아요. 온도가 2배로 오르면 늘어난 길이도 2배예요.',
        s: {dT: 50, mat: 1, L: 25}, show: ['e'], lit: ['dT', 'e'], fix: 1, ui: {end: 1},
      },
      {
        k: '재료', h: '알루미늄은 철보다<br>2배 많이 늘어나요', p: '재료마다 알갱이가 서로 붙잡는 힘이 달라서 늘어나는 정도도 달라요. 인바는 거의 늘어나지 않게 만든 합금이라 정밀한 자와 시계에 써요.',
        s: {dT: 50, mat: 2, L: 25}, b: {dT: 50, mat: 1, L: 25}, act: 'mat', show: ['e'], lit: ['mat', 'e'], fix: 1, ui: {end: 3},
      },
      {
        k: '길이', h: '100 m 다리는<br>60 mm나 늘어나요', p: '1 m마다 0.6 mm씩이니 100 m면 60 mm예요. 그래서 다리 위에는 톱니처럼 맞물린 이음매를 두어요. 겨울에는 벌어지고 여름에는 좁아져요.',
        s: {dT: 50, mat: 1, L: 100}, b: {dT: 50, mat: 1, L: 100}, act: 'L', show: ['e', 'D'], lit: ['e', 'L', 'D'], fix: 1, ui: {bridge: 1},
      },
      {
        k: '틈', h: '15 mm 틈이<br>50 °C에서 꼭 닫혀요', p: '10 °C인 날에 25 m 레일을 놓으면서 15 mm를 띄웠어요. 한여름에 레일이 60 °C가 되면 0.6 × 25 = 15 mm가 늘어나 꼭 맞아요. 기차의 덜컹 소리가 이 틈에서 나요.',
        s: {dT: 50, mat: 1, L: 25}, fix: 1, ui: {grow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!s.dT ? '온도가 그대로면<br>틈도 15 mm 그대로예요' : left(s) < -.01 ? `${trim(-left(s), 1)} mm가 모자라서<br>레일이 휘어요` : `${num(s.dT)} °C 오르면<br>틈이 ${trim(left(s), 1)} mm 남아요`), p: '온도, 재료, 길이를 바꿔 보세요. 처음 틈은 15 mm예요. 휜 모습은 부풀려 그렸어요. <b>ΔL = αL₀ΔT</b>',
        s: {dT: 30, mat: 1, L: 25}, b: {dT: 50, mat: 1, L: 25}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '높이 300 m인 철탑은<br>여름에 얼마나 높아질까요?', p: '겨울보다 40 °C 뜨거워졌다고 해요. 철 1 m는 1 °C마다 0.012 mm씩 늘어나요.',
            s: {dT: 40, mat: 1, L: 25}, b: {dT: 40, mat: 1, L: 25}, show: [], lit: [], keep: 1, fix: 1, ui: {tower: 1}, after: {tower: 2}, ask: ['약 1.4 mm', '약 1.4 cm', '약 14 cm'], ok: 2,
            yes: '맞았어요. 약 14 cm예요', yp: '0.012 × 300 × 40 = 144 mm예요. 휴대폰 하나 길이쯤이에요. 실제 탑은 해가 비치는 쪽만 더 늘어나 살짝 기울기도 해요.',
            why: ['1 m가 늘어난 길이만 세었어요. 탑은 300 m예요.', '144라는 숫자는 맞아요. 단위가 mm인 것을 다시 보세요.', ''],
          },
          {
            h: '50 °C가 올라도 틈이<br>3 mm 남게 해 보세요', p: '철 레일이고 처음 틈은 15 mm예요. 레일의 길이를 정하고 데워 보세요.',
            s: {dT: 50, mat: 1, L: 40}, b: {dT: 50, mat: 1, L: 40}, act: 'L', show: [], fix: ['dT', 'mat'], ui: {wait: 1}, btn: '데워 보기', throw: m => { m.ui.wait = 0; m.ui.grow = 1; m.t = 0; return 2.2; }, after: {wait: 0, grow: 0},
            ok: m => abs(left(m.s) - 3) < .1, yes: '맞았어요. 20 m예요', yp: '12 mm만 늘어나야 해요. 1 m마다 0.6 mm씩이니 12 ÷ 0.6 = 20 m예요.',
            no: ({s}) => (left(s) < -.01 ? `${trim(-left(s), 1)} mm가 모자라서 휘었어요. 레일이 너무 길어요.` : `틈이 ${trim(left(s), 1)} mm 남았어요. ${left(s) > 3 ? '더 길어도 돼요.' : '조금 더 짧아야 해요.'}`),
          },
          {
            h: '구멍 뚫린 쇠판을 데우면<br>구멍은 어떻게 될까요?', p: '쇠판 전체를 고르게 데워요.',
            s: {dT: 50, mat: 1, L: 25}, b: {dT: 50, mat: 1, L: 25}, show: [], lit: [], keep: 1, fix: 1, ui: {hole: 1}, after: {hole: 2}, ask: ['작아진다', '커진다', '그대로다'], ok: 1,
            yes: '맞았어요. 구멍도 커져요', yp: '모든 알갱이 사이가 똑같이 벌어지니 사진을 확대한 것처럼 구멍도 함께 커져요. 안 열리는 쇠 뚜껑에 뜨거운 물을 부으면 헐거워지는 까닭이에요.',
            why: ['쇠가 구멍 안쪽으로 밀고 들어올까요? 구멍 가장자리에 줄지어 선 알갱이의 사이를 생각해 보세요.', '', '구멍 가장자리에 줄지어 선 알갱이의 사이도 벌어져요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s} = m;
      if (ui.top) track(g, w, h, m, {solo: 1, nogap: 1, id: 'steel', dT: ui.top === 2 ? 50 : 20, over: ui.top === 2 ? 14 : 0, grow: 1, q: ui.top === 1, sun: 1});
      else if (ui.grid) grid(g, w, h, m);
      else if (ui.end) ends(g, w, h, m, ui.end === 1 ? [['steel', '철', .6]] : [['invar', '인바', .06], ['steel', '철', .6], ['alum', '알루미늄', 1.2]], {dT: 50, top: ui.end === 1 ? 1 : 1.5, st: .1, big: .5, name: '1 m'});
      else if (ui.bridge) bridge(g, w, h, m);
      else if (ui.tower) tower(g, w, h, m, ui.tower === 2);
      else if (ui.hole) plate(g, w, h, m, ui.hole === 2);
      else if (ui.wait) track(g, w, h, {...m, s: {...s, dT: 0}}, {val: 1});
      else track(g, w, h, m, {grow: ui.grow, val: 1});
      veil(g, A.x0 && A.x0 + (ui.grid || ui.end || ui.tower || ui.hole ? 0 : 42), h, BG);
    },
  };

  /* ══ 2. 바이메탈 ══ */
  const DIFF = C.plum, TIP = C.green, FAR = C.blue, RING = C.red, PB = ['invar', 'steel', 'brass'], PN = ['인바', '철', '황동'];
  const dif = s => M.differ(K.brass, K[PB[s.mat]], s.dT) * 1000, tipY = s => dif(s) * M.TIMES, rings = s => tipY(s) >= s.c - 1e-9;
  /* 휜 띠. (x, y) 는 붙잡은 자리, L 길이, d 끝이 움직인 거리(px, 위가 +), th 두께. 위층 a, 아래층 b */
  const strip = (g, x, y, L, d, th, a, b, dT) => {
    const kp = 2 * d / (L * L), N = 28, P = (s, n) => { const f = kp * s; return [x + (abs(kp) < 1e-7 ? s : sin(f) / kp) - sin(f) * n, y - (abs(kp) < 1e-7 ? 0 : (1 - cos(f)) / kp) - cos(f) * n]; };
    const lay = (n0, n1, id) => { const A = []; for (let i = 0; i <= N; i++) A.push(P(L * i / N, n1)); for (let i = N; i >= 0; i--) A.push(P(L * i / N, n0)); pen.area(g, A, metal(id, dT)); pen.line(g, A.slice(0, N + 1), metal(id, dT, 44), max(1, th * .07)); };
    dT *= .4; lay(0, th / 2, a); lay(-th / 2, 0, b); return {tip: P(L, 0), up: P(L, th / 2), down: P(L, -th / 2), at: P};
  };
  const clampBox = (g, x, y, q) => { pen.box(g, x - 34 * q, y - 34 * q, 40 * q, 68 * q, 5 * q, '#56626e'); pen.box(g, x - 28 * q, y - 28 * q, 28 * q, 12 * q, 3 * q, '#7d8995'); for (const e of [-1, 1]) { pen.dot(g, x - 14 * q, y + e * 23 * q, 5 * q, '#c4cdd6'); pen.line(g, [[x - 17 * q, y + e * 23 * q], [x - 11 * q, y + e * 23 * q]], '#56626e', 1.6 * q + .4); } };
  const wall = (g, w, h, a = '#fdf3ea', b = '#f6f7fb') => pen.fade(g, 0, 0, w, h, a, b);

  /* 딱 붙인 띠를 데운다 */
  const bent = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, H = h - top, q = small ? .55 : 1, L = W * (small ? .7 : .68), x = x0 + W * (small ? .15 : .14), y = top + H * (small ? .66 : .66), k = o.on ? (still ? 1 : clamp(m.t / 2.4, 0, 1)) : 0, th = small ? 22 : 44, d = H * .42 * k, px = small ? 13 : 17;
    wall(g, w, h); pen.fade(g, 0, h - (small ? 12 : 26), w, 40, '#dcc2a4', '#c9ab88');
    for (let i = 0; i < 5; i++) flame(g, x + L * (.2 + i * .17), h - (small ? 11 : 24), (small ? 26 : 52) * (o.on ? 1 : .8), m.t + i);
    if (o.on) pen.line(g, [[x, y], [x + L + (small ? 12 : 30), y]], 'rgba(90,105,120,.55)', small ? 1.4 : 2, [6, 5]);
    const S = strip(g, x, y, L, d, th, 'invar', 'brass', 50 * k); clampBox(g, x, y, small ? .7 : 1.3);
    if (!o.on) { pen.text(g, '?', x + L * .55, y - th * 1.6, small ? 34 : 60, {w: 600, c: HEAT}); }
    const l1 = S.at(L * .42, th * .5 + (small ? 14 : 24)), l2 = S.at(L * .5, -th * .5 - (small ? 14 : 24)); pen.chip(g, o.on && !small ? '인바: 안쪽 짧은 길' : '인바', l1[0], l1[1], px, {c: '#4d655f'}); pen.chip(g, o.on && !small ? '황동: 바깥쪽 긴 길' : '황동', l2[0], l2[1], px, {c: '#94690f'});
    if (o.y && k > .9) { const X = S.tip[0] + (small ? 12 : 26); pen.span(g, X, y, X, S.tip[1], TIP, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '6.7 mm', X, (y + S.tip[1]) / 2, small ? 14 : 19, {c: TIP, W: w}); }
    if (o.on && !small) pen.chip(g, '휜 정도와 두께는 크게 부풀려 그렸어요', w - 18, top + 12, 14, {al: 'right', c: C.soft, W: w});
  };
  /* 종 */
  const bell = (g, x, y, r, on, t) => {
    const a = on && !still ? sin(t * 46) * .1 : 0; g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -r * .14, -r * 1.22, r * .28, r * .3, 2, '#7b5a2e'); g.beginPath(); g.moveTo(-r, r * .55); g.quadraticCurveTo(-r * .72, r * .2, -r * .66, -r * .3); g.quadraticCurveTo(-r * .5, -r, 0, -r); g.quadraticCurveTo(r * .5, -r, r * .66, -r * .3); g.quadraticCurveTo(r * .72, r * .2, r, r * .55); g.closePath(); g.fillStyle = on ? '#e25a3c' : '#d9a93a'; g.fill(); pen.box(g, -r * 1.08, r * .5, r * 2.16, r * .16, r * .08, on ? '#b93f26' : '#b98822'); pen.dot(g, 0, r * .8, r * .17, '#7b5a2e'); pen.box(g, -r * .42, -r * .62, r * .16, r * .8, r * .08, 'rgba(255,255,255,.4)'); g.restore();
    if (on) for (const e of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x, y, r * (1.35 + i * .3), e < 0 ? PI - .5 : -.5, e < 0 ? PI + .5 : .5); g.strokeStyle = `rgba(210,70,44,${.8 - i * .3})`; g.lineWidth = r * .09; g.stroke(); }
  };
  /* 화재 경보기. 거리 1 mm 는 띠 길이의 1/100 의 두 배로 그린다 */
  const alarm = (g, w, h, m, o = {}) => {
    const {A, small, s, fs} = m, x0 = A.x0, W = w - x0, top = A.y0 + (small ? 2 : 8), yb = h - (small ? 12 : 30), H = yb - top, q = small ? .55 : 1, L = W * (small ? .44 : .45), x = x0 + W * (small ? .12 : .13), y = top + H * (small ? .56 : .6), u = L / 100 * 2, cyc = o.loop && !still ? clamp((m.t % 5.5) / 2.6, 0, 1) : o.run && !still ? clamp(m.t / 2.4, 0, 1) : o.cold ? 0 : 1, dT = s.dT * cyc, z = {...s, dT}, Y = tipY(z), on = rings(z), d = min(Y, s.c) * u, th = small ? 11 : 20, px = small ? 13 : 16;
    wall(g, w, yb, '#eef3f9', '#fbf6f1'); pen.fade(g, 0, yb, w, h - yb, '#dcc2a4', '#c9ab88');
    const tipX = x + L * .985, cy = y - s.c * u - th / 2, bx = x0 + W * (small ? .8 : .79), by = top + H * (small ? .27 : .27), r = small ? 22 : 46, batX = x0 + W * (small ? .8 : .79), batY = top + H * (small ? .82 : .82), wd = small ? 2.4 : 4, live = on ? '#e2583a' : '#8d99a5';
    /* 회로 */
    pen.line(g, [[tipX, cy - 24 * q], [tipX, top + (small ? 5 : 12)], [bx, top + (small ? 5 : 12)], [bx, by - r]], live, wd);
    pen.line(g, [[bx, by + r * .9], [bx, batY - 16 * q]], live, wd); pen.line(g, [[batX, batY + 16 * q], [batX, yb - 5 * q], [x - 16 * q, yb - 5 * q], [x - 16 * q, y + 30 * q]], live, wd);
    if (on && !still) for (let i = 0; i < 6; i++) { const v = (m.t * .5 + i / 6) % 1; pen.dot(g, mix(batX, x - 16 * q, v), yb - 5 * q, small ? 2.4 : 4, '#ffd45c'); pen.dot(g, mix(tipX, bx, v), top + (small ? 5 : 12), small ? 2.4 : 4, '#ffd45c'); }
    pen.box(g, batX - 34 * q, batY - 16 * q, 68 * q, 32 * q, 4 * q, '#3f4a55'); pen.box(g, batX + 34 * q, batY - 6 * q, 6 * q, 12 * q, 2, '#c4cdd6'); pen.box(g, batX + 8 * q, batY - 16 * q, 26 * q, 32 * q, 4 * q, '#e0803a');
    bell(g, bx, by, r, on, m.t);
    /* 불 */
    const hot = clamp(dT / 60, 0, 1.2); for (let i = 0; i < 4; i++) if (dT > 4) flame(g, x + L * (.25 + i * .19), yb - 1, (small ? 34 : 74) * (.35 + hot * .5), m.t + i);
    /* 접점과 띠 */
    pen.box(g, tipX - 15 * q, cy - 40 * q, 30 * q, 16 * q, 3 * q, '#7d8995'); pen.box(g, tipX - 5 * q, cy - 26 * q, 10 * q, 20 * q, 2, '#9aa6b1'); pen.dot(g, tipX, cy - 4 * q, 7 * q, on ? '#ffb02e' : '#c98b2e');
    pen.line(g, [[x, y], [tipX + (small ? 22 : 46), y]], 'rgba(90,105,120,.5)', small ? 1.2 : 1.8, [5, 5]);
    const S = strip(g, x, y, L, d, th, PB[s.mat], 'brass', dT); clampBox(g, x, y, small ? .55 : .95);
    if (on) { const gl = g.createRadialGradient(tipX, cy, 1, tipX, cy, 26 * q); gl.addColorStop(0, 'rgba(255,190,60,.9)'); gl.addColorStop(1, 'rgba(255,190,60,0)'); pen.dot(g, tipX, cy, 26 * q, gl); }
    const X = tipX + (small ? 17 : 34); pen.span(g, X, y - th / 2, X, cy, FAR, small ? 1.8 : 2.6, small ? 3 : 5); pen.chip(g, `${trim(s.c, 1)} mm`, X + (small ? 5 : 10), (y - th / 2 + cy) / 2, px, {al: 'left', c: FAR, W: w});
    pen.chip(g, `${small ? '' : '둘레 '}${num(20 + dT)} °C`, x - (small ? 20 : 40), top + (small ? 14 : 24), small ? 14 : 19, {al: 'left', c: HEAT, W: w}); if (!small) { pen.chip(g, PN[s.mat], x + L * .3, y - th - 22, 15, {c: '#4d655f'}); pen.text(g, '황동', x + L * .3, y + th + 12, 15, {c: '#94690f', w: 600}); pen.text(g, '움직인 거리와 두께는 부풀렸어요', w - 20, h - 13, 14, {al: 'right', c: '#6b5a45', halo: 0}); }
    if (!small || on) pen.chip(g, on ? '울려요' : '조용해요', bx, by + r * (small ? 1.65 : 1.5), px, {c: on ? RING : C.soft, W: w});
  };
  /* 다리미의 온도 조절 */
  const iron = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, q = small ? .5 : 1, P0 = 7, on0 = 4, f = t => { const v = t % P0; return v < on0 ? mix(170, 200, v / on0) : mix(200, 170, (v - on0) / (P0 - on0)); }, t = still ? 2 : m.t, T = f(t), on = t % P0 < on0, iw = W * (small ? .52 : .54), x = x0 + (small ? 2 : 12);
    wall(g, w, h); pen.fade(g, 0, yb, w, h - yb, '#cfd9e6', '#b9c6d6'); pen.box(g, 0, yb, w, small ? 3 : 6, 0, '#e6edf5');
    const sy = yb - 16 * q, bh = H * (small ? .5 : .5), by = sy - bh;
    /* 몸통과 손잡이 */
    g.beginPath(); g.moveTo(x, sy); g.lineTo(x, by + 14 * q); g.quadraticCurveTo(x, by, x + 16 * q, by); g.lineTo(x + iw * .62, by); g.quadraticCurveTo(x + iw * .92, by + bh * .2, x + iw, sy); g.closePath(); g.fillStyle = '#e9f0f8'; g.fill(); g.strokeStyle = '#8aa3c0'; g.lineWidth = small ? 2 : 4; g.stroke();
    g.beginPath(); g.moveTo(x + iw * .06, by + 2); g.quadraticCurveTo(x + iw * .02, by - H * .27, x + iw * .3, by - H * .26); g.lineTo(x + iw * .56, by - H * .22); g.quadraticCurveTo(x + iw * .7, by - H * .16, x + iw * .62, by + 2); g.strokeStyle = '#4f79b4'; g.lineWidth = small ? 11 : 24; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    pen.area(g, [[x - 4 * q, sy], [x + iw + 6 * q, sy], [x + iw + 18 * q, yb], [x - 4 * q, yb]], metal('iron', (T - 120) * .8, 20));
    /* 전열선 */
    const P = []; for (let i = 0; i <= 26; i++) P.push([x + iw * (.08 + .74 * i / 26), sy - (small ? 8 : 16) + (i % 2 ? -1 : 1) * (small ? 4 : 8)]); pen.line(g, P, on ? '#f0582a' : '#9aa6b1', small ? 2.4 : 5); if (on) pen.line(g, P, 'rgba(255,180,80,.5)', small ? 6 : 12);
    /* 띠와 접점: 황동이 위라서 뜨거우면 아래로 휜다 */
    const sx = x + iw * .12, L = iw * .5, y = by + bh * .34, th = small ? 8 : 16, d = -(small ? 11 : 24) * clamp((T - 168) / 30, 0, 1.1) * (on ? .55 : 1) - (on ? 0 : small ? 3 : 7); strip(g, sx, y, L, d, th, 'brass', 'invar', 40); clampBox(g, sx, y, small ? .36 : .6);
    const cx = sx + L * .97; pen.box(g, cx - 5 * q, by + 8 * q, 10 * q, y - by - th / 2 - 8 * q - (on ? 0 : 0), 2, '#7d8995'); if (on) { pen.dot(g, cx, y - th / 2, 9 * q, '#ffb02e'); }
    pen.chip(g, on ? '전기가 이어졌어요' : '전기가 끊겼어요', x + iw * .5, small ? top + 9 : by - H * .38 + 4, small ? 13 : 16, {c: on ? HEAT : GAP, W: w});
    /* 온도 그래프 */
    const gx = x0 + W * (small ? .57 : .61), gw = x1 - gx, gy = top + (small ? 0 : 10), gh = H * (small ? .92 : .78), l = small ? 32 : 50, X = v => gx + l + (gw - l - (small ? 8 : 18)) * v / 14, Y = v => gy + gh - (small ? 26 : 44) - (gh - (small ? 52 : 92)) * (v - 150) / 70; card(g, gx, gy, gw, gh);
    pen.text(g, '바닥의 온도 (°C)', gx + (small ? 7 : 14), gy + (small ? 13 : 23), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: HEAT}); pen.text(g, '시간', gx + gw - (small ? 7 : 16), gy + gh - (small ? 9 : 16), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
    for (const v of [170, 200]) { pen.line(g, [[X(0), Y(v)], [X(14), Y(v)]], '#d5dee7', small ? 1.4 : 2, [5, 5]); pen.text(g, `${v}`, X(0) - (small ? 4 : 8), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[X(0), Y(218)], [X(0), Y(150)], [X(14), Y(150)]], '#8b97a2', 1.8);
    const from = max(0, t - 11), Q = []; for (let v = from; v <= t + 1e-6; v += .1) Q.push([X(v - from), Y(f(v))]); Q.push([X(t - from), Y(T)]); if (Q.length > 1) pen.line(g, Q, HEAT, small ? 2.6 : 4.4); pen.dot(g, X(t - from), Y(T), small ? 4 : 7, HEAT);
  };
  /* 콘크리트 속의 철근 */
  const beam = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 10 : 26), W = w - x0 - (small ? 40 : 90), top = A.y0, H = h - top, y = top + H * (small ? .3 : .3), bh = H * .4, q = small ? .5 : 1, ex = (small ? 22 : 50) * (on ? (still ? 1 : (1 - cos(m.t * 1.3)) / 2) : 0), L = W - (small ? 22 : 40) + ex, px = small ? 13 : 17, f = on ? 30 * ex / (small ? 22 : 50) : 0;
    wall(g, w, h, '#dcebf8', '#fbf6ee'); sun(g, w - (small ? 24 : 60), top + (small ? 14 : 30), small ? 10 : 21, m.t);
    pen.box(g, x0, y, L * .72, bh, 2, '#c2c6ca'); for (let i = 0; i < (small ? 60 : 140); i++) pen.dot(g, x0 + rnd(i) * L * .71, y + 4 + rnd(i, 1) * (bh - 8), (small ? 1.6 : 3.2) * (.5 + rnd(i, 2)), ['#a9aeb4', '#d5d8db', '#969ca3'][i % 3]);
    for (let i = 0; i < 9; i++) { const a = y + bh * i / 9; pen.area(g, [[x0 + L * .72 - 1, a], [x0 + L * (.72 + .025 * (i % 2 ? 1 : .3)), a + bh / 18], [x0 + L * .72 - 1, a + bh / 9]], '#c2c6ca'); }
    for (const v of [.22, .5, .78]) { const Y = y + bh * v, r = small ? 5 : 11; bar(g, x0 + L * .71, Y - r, L * .29, r * 2, 'steel', f, 2); for (let X = x0 + L * .73; X < x0 + L - 4; X += r * 1.5) pen.line(g, [[X, Y - r], [X + r * .6, Y + r]], 'rgba(70,82,94,.55)', small ? 1.2 : 2.2); pen.line(g, [[x0 + 4, Y], [x0 + L * .7, Y]], 'rgba(90,100,112,.35)', r * 1.1, [r * 2, r]); }
    pen.chip(g, '콘크리트', x0 + L * .2, y - (small ? 15 : 28), px, {c: C.soft}); pen.chip(g, '철근', x0 + L * .86, y - (small ? 15 : 28), px, {c: MATC, W: w});
    if (on) { const Y = y + bh + (small ? 18 : 40); pen.line(g, [[x0 + W - (small ? 22 : 40), y - 6], [x0 + W - (small ? 22 : 40), y + bh + 8]], 'rgba(80,95,110,.7)', 2, [5, 4]); pen.chip(g, small ? '콘크리트 약 0.012 mm' : '콘크리트 1 m는 1 °C에 약 0.012 mm', small ? w / 2 : x0 + L * .28, Y, px, {c: C.soft, W: w}); pen.chip(g, small ? '철 0.012 mm' : '철 1 m는 1 °C에 0.012 mm', small ? w / 2 : x0 + L * .78, small ? Y + 27 : Y, px, {c: GROWT, W: w}); } else pen.text(g, '?', x0 + L * .5, y + bh + H * .16, small ? 30 : 56, {w: 600, c: HEAT});
  };
  /* 두꺼운 유리컵 */
  const cup = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, top = A.y0, yb = h - (small ? 14 : 38), H = yb - top, cx = x0 + W * .5, a = H * .36, ch = H * .62, th = H * .1, y = yb - ch, k = on ? (still ? 1 : clamp(m.t / 1.8, 0, 1)) : 0, px = small ? 13 : 17;
    wall(g, w, yb, '#fdf1e6', '#fffaf5'); pen.fade(g, 0, yb, w, h - yb, '#dcc2a4', '#c9ab88');
    const U = (o, c) => { g.beginPath(); g.moveTo(cx - a + o, y); g.lineTo(cx - a + o, yb - o); g.lineTo(cx + a - o, yb - o); g.lineTo(cx + a - o, y); g.lineTo(cx + a - th, y); g.lineTo(cx + a - th, yb - th * 1.2); g.lineTo(cx - a + th, yb - th * 1.2); g.lineTo(cx - a + th, y); g.closePath(); g.fillStyle = c; g.fill(); };
    const wy = y + ch * (on ? .16 : .5); pen.fade(g, cx - a + th, wy, (a - th) * 2, yb - th * 1.2 - wy, '#f6b98c', '#ef9a64');
    U(0, '#bfe0ee'); if (on) { for (const [o, al] of [[th * .3, .28], [th * .52, .4], [th * .74, .55]]) U(o, `rgba(238,92,44,${al * k})`); }
    g.strokeStyle = 'rgba(90,150,180,.8)'; g.lineWidth = small ? 1.6 : 3; g.beginPath(); g.moveTo(cx - a, y); g.lineTo(cx - a, yb); g.lineTo(cx + a, yb); g.lineTo(cx + a, y); g.stroke();
    /* 주전자 물줄기 */
    if (!on) { const sx = cx + a * .2; pen.box(g, sx - (small ? 5 : 10), top - 10, small ? 10 : 20, wy - top + 14, 4, 'rgba(240,160,110,.85)'); const kx = sx + (small ? 62 : 128), ky = top + (small ? 8 : 20), z = small ? .5 : 1; pen.area(g, [[sx - 4 * z, ky - 16 * z], [sx + 14 * z, ky - 22 * z], [kx - 38 * z, ky + 30 * z], [kx - 46 * z, ky + 52 * z]], '#7d8995'); g.beginPath(); g.arc(kx + 62 * z, ky + 16 * z, 26 * z, -1.5, 1.6); g.strokeStyle = '#4a545f'; g.lineWidth = 11 * z; g.stroke(); pen.box(g, kx - 52 * z, ky - 24 * z, 112 * z, 84 * z, 26 * z, '#8d99a5'); pen.box(g, kx - 40 * z, ky - 15 * z, 70 * z, 15 * z, 7 * z, 'rgba(255,255,255,.35)'); }
    for (let i = -1; i < 2; i++) { const P = []; for (let j = 0; j <= 12; j++) P.push([cx + i * a * .4 + sin(j * .8 - (still ? 0 : m.t * 2) + i) * (small ? 3 : 6), y - 4 - j * (small ? 3 : 7)]); if (on) pen.line(g, P, 'rgba(160,130,115,.4)', small ? 2.4 : 5); }
    if (on) {
      const cr = clamp((m.t - 1.4) / .5, 0, 1) || (still ? 1 : 0); if (cr) { const X = cx + a; for (const pts of [[[0, .3], [-.34, .34], [-.5, .3], [-1, .36]], [[-.34, .34], [-.5, .44], [-.9, .5]], [[0, .62], [-.4, .66], [-.62, .6], [-1, .68]]]) pen.line(g, pts.map(p => [X + p[0] * th, y + ch * p[1]]), '#2f4858', small ? 2 : 4); }
      for (const e of [-1, 1]) for (const v of [.3, .7]) { const Y = y + ch * mix(.2, .84, v), X = cx - a + th * .6; pen.arrow(g, X, Y, X, Y + e * (small ? 15 : 34), '#fff', small ? 3 : 6); }
      pen.line(g, [[cx - a - (small ? 8 : 16), y + ch * .62], [cx - a + th * .7, y + ch * .62]], HEAT, small ? 1.6 : 2.6); pen.chip(g, small ? '안쪽만 늘어남' : '안쪽은 뜨거워서 늘어나요', cx - a - (small ? 6 : 14), y + ch * .62, px, {al: 'right', c: HEAT, W: w}); pen.chip(g, small ? '겉은 아직 차가움' : '바깥쪽은 아직 차가워요', cx - a - (small ? 6 : 14), y + ch * .2, px, {al: 'right', c: GAP, W: w});
    } else pen.chip(g, '두꺼운 유리컵', cx - a - (small ? 6 : 14), y + ch * .5, px, {al: 'right', c: C.soft, W: w});
  };

  const twin = {
    k: '바이메탈', nick: '휘는 두 금속',
    s: {dT: 50, mat: 0, c: 5}, b: {dT: 50, mat: 0, c: 5}, act: 'dT', cols: '1.05fr 1.15fr 1.1fr 1fr',
    n: {
      dT: {i: 1, at: [0, 0], n: '오른 온도', u: '°C', min: 0, max: 80, step: 5, x0: 0, c: HEAT},
      mat: {i: 1, at: [0, 1], n: '황동에 붙인 금속', opts: PN, c: MATC},
      d: {at: [1, .5], n: '늘어난 길이의 차이', u: 'mm', fmt: x => trim(x, 2), c: DIFF, f: dif, lo: () => 0, e: s => (s.mat > 1.5 ? '같은 금속이라 차이가 없어요' : `10 cm 황동 ${trim(K.brass * .1 * s.dT * 1000, 3)} − ${PN[round(s.mat)]} ${trim(K[PB[round(s.mat)]] * .1 * s.dT * 1000, 3)}`)},
      y: {at: [2, 0], n: '끝이 움직인 거리', u: 'mm', fmt: x => trim(x, 1), c: TIP, f: tipY, lo: () => 0, e: s => `${tint(DIFF, trim(dif(s), 3) + ' mm')} × 75`},
      c: {i: 1, at: [2, 1], n: '접점까지의 거리', u: 'mm', d: 1, fmt: x => trim(x, 1), min: 1, max: 10, step: .5, x0: 0, c: FAR},
      R: {at: [3, .5], n: '경보기', c: RING, col: s => (rings(s) ? RING : '#5b6875'), f: s => (rings(s) ? 1 : 0), fmt: x => (x > .5 ? '울려요' : '조용해요'), tag: () => '', plain: 1, e: s => (rings(s) ? '띠가 접점에 닿았어요' : `${trim(s.c - tipY(s), 1)} mm 남았어요`)},
    },
    l: [['dT', 'd', '뜨거울수록 벌어져요'], ['mat', 'd'], ['d', 'y', '휘어서 커져요'], ['y', 'R', '닿으면 이어져요'], ['c', 'R']],
    steps: [
      {
        k: '예상', h: '황동과 인바를 딱 붙이고<br>데우면 어떻게 될까요?', p: '황동은 데우면 잘 늘어나고, 인바는 거의 늘어나지 않아요. 두 띠를 떨어지지 않게 붙였어요.',
        s: {dT: 50, mat: 0, c: 5}, show: [], fix: 1, ui: {bent: 1}, ask: ['곧게 늘어난다', '황동 쪽으로 휜다', '인바 쪽으로 휜다'],
        a: {h: '덜 늘어나는<br>인바 쪽으로 휘어요', show: [], ui: {bent: 2}, p: ['한쪽만 늘어나는데 둘이 붙어 있어요. 곧게는 있을 수 없어서 덜 늘어나는 인바 쪽으로 휘어요.', '많이 늘어난 황동은 더 긴 길이 필요해요. 그래서 황동이 바깥쪽, 인바가 안쪽이 되게 휘어요.', '맞아요. 많이 늘어난 황동이 바깥쪽, 인바가 안쪽이 돼요. 이렇게 붙인 띠를 <b>바이메탈</b>이라고 해요.']},
      },
      {
        k: '따로', h: '따로 데우면<br>0.09 mm 차이가 나요', p: '10 cm 띠를 50 °C 올리면 황동은 0.095 mm, 인바는 0.006 mm 늘어나요. 차이는 머리카락 굵기만큼이에요.',
        s: {dT: 50, mat: 0, c: 5}, show: ['d'], lit: ['dT', 'mat', 'd'], fix: 1, ui: {two: 1},
      },
      {
        k: '붙이면', h: '붙이면 끝이<br>6.7 mm나 움직여요', p: '운동장의 바깥 줄이 안쪽 줄보다 길듯, 긴 황동은 바깥 길로 가고 짧은 인바는 안쪽 길로 가요. 얇고 긴 띠일수록 많이 휘어요. 두께 1 mm, 길이 10 cm면 차이가 75배로 커져요.',
        s: {dT: 50, mat: 0, c: 5}, show: ['d', 'y'], lit: ['d', 'y'], fix: 1, ui: {bent: 3},
      },
      {
        k: '경보기', h: '뜨거워지면 휘어서<br>경보를 울려요', p: '불이 나서 뜨거워지면 띠가 휘어 5 mm 떨어진 접점에 닿아요. 전기가 이어지고 종이 울려요. 전기 없이도 온도를 알아채는 스위치예요.',
        s: {dT: 50, mat: 0, c: 5}, fix: 1, ui: {loop: 1},
      },
      {
        k: '다리미', h: '다리미에서는 휘면<br>전기가 끊겨요', p: '바닥이 뜨거워지면 띠가 휘어 접점에서 떨어져요. 식으면 다시 펴져서 전기가 이어져요. 그래서 온도가 정해 둔 곳 가까이에 머물러요.',
        s: {dT: 50, mat: 0, c: 5}, show: ['d', 'y'], lit: [], fix: 1, ui: {iron: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (tipY(s) < .05 ? (s.mat > 1.5 ? '같은 금속끼리 붙이면<br>휘지 않아요' : '온도가 그대로면<br>띠도 곧게 펴져 있어요') : `${num(s.dT)} °C 오르면 ${trim(tipY(s), 1)} mm 휘어서<br>${rings(s) ? '경보가 울려요' : '접점에 닿지 못해요'}`), p: '온도, 붙인 금속, 접점까지의 거리를 바꿔 보세요. 늘어나는 정도가 많이 다른 짝일수록 잘 휘어요.',
        s: {dT: 30, mat: 0, c: 5}, b: {dT: 50, mat: 0, c: 5}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '35 °C 오를 때는 조용하고<br>40 °C 오르면 울리게 해 보세요', p: '황동과 인바를 붙인 띠예요. 접점까지의 거리를 맞추고 데워 보세요. 50 °C 오르면 6.7 mm 휘어요.',
            s: {dT: 40, mat: 0, c: 8}, b: {dT: 40, mat: 0, c: 8}, act: 'c', show: [], fix: ['dT', 'mat'], ui: {cold: 1}, btn: '데워 보기', throw: m => { m.ui.cold = 0; m.ui.run = 1; m.t = 0; return 2.8; }, after: {cold: 0, run: 0},
            ok: m => tipY(m.s) >= m.s.c && tipY({...m.s, dT: 35}) < m.s.c, yes: '맞았어요. 5 mm예요', yp: '40 °C면 5.3 mm, 35 °C면 4.7 mm 휘어요. 그 사이인 5 mm에 접점을 두면 40 °C가 되기 바로 전에 울려요.',
            no: ({s}) => (tipY(s) < s.c ? `40 °C에서 ${trim(tipY(s), 1)} mm만 휘어서 닿지 못했어요.` : `너무 가까워요. 35 °C만 올라도 ${trim(tipY({...s, dT: 35}), 1)} mm 휘어서 울려요.`),
          },
          {
            h: '철근 콘크리트가 더워져도<br>갈라지지 않는 까닭은?', p: '콘크리트 속에 철근을 넣어 건물을 지어요. 여름에는 둘 다 뜨거워져요.',
            s: {dT: 50, mat: 0, c: 5}, b: {dT: 50, mat: 0, c: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {beam: 1}, after: {beam: 2}, ask: ['철이 열을 막아 줘서', '둘이 늘어나는 정도가 비슷해서', '콘크리트는 늘어나지 않아서'], ok: 1,
            yes: '맞았어요. 거의 같이 늘어나요', yp: '콘크리트와 철은 늘어나는 정도가 우연히도 거의 같아요. 알루미늄을 넣었다면 2배로 늘어나 콘크리트를 갈라지게 했을 거예요.',
            why: ['철은 열을 잘 전하는 재료예요.', '', '콘크리트도 늘어나요. 그래서 건물과 다리에도 틈을 두어요.'],
          },
          {
            h: '두꺼운 유리컵에 끓는 물을 부으면<br>왜 금이 가기 쉬울까요?', p: '얇은 유리컵은 오히려 잘 견뎌요.',
            s: {dT: 50, mat: 0, c: 5}, b: {dT: 50, mat: 0, c: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {cup: 1}, after: {cup: 2}, ask: ['안쪽만 먼저 늘어나서', '유리가 물에 녹아서', '물의 무게를 못 견뎌서'], ok: 0,
            yes: '맞았어요. 안쪽만 먼저 늘어나요', yp: '유리는 열을 천천히 전해서 두꺼우면 바깥쪽이 한참 차가워요. 늘어나려는 안쪽이 그대로인 바깥쪽을 잡아당겨 금이 가요. 내열 유리는 보통 유리의 3분의 1쯤만 늘어나서 잘 견뎌요.',
            why: ['', '유리는 600 °C가 넘어야 물러져요. 물에도 녹지 않아요.', '찬물을 가득 부어도 멀쩡해요. 뜨거운 물은 무엇이 다를까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.bent) bent(g, w, h, m, {on: ui.bent > 1, y: ui.bent === 3});
      else if (ui.two) ends(g, w, h, m, [['brass', '황동', .095], ['invar', '인바', .006]], {dT: 50, top: .13, st: .01, big: .05, name: '10 cm'});
      else if (ui.iron) iron(g, w, h, m);
      else if (ui.beam) beam(g, w, h, m, ui.beam === 2);
      else if (ui.cup) cup(g, w, h, m, ui.cup === 2);
      else alarm(g, w, h, m, {loop: ui.loop, run: ui.run, cold: ui.cold});
      veil(g, A.x0, h, BG);
    },
  };
  Flow.add('M21-02', {parts: [rail, twin]});
})();
