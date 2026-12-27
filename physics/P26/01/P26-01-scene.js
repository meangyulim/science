/* P26-01 무선 충전: 충전 패드에서 휴대폰으로 건너가는 에너지와, 전지 없이 대답하는 카드. 계산은 P26-01-model.js
   자기장이 뒤집히는 모습은 아주 느리게 보여 준다. 전력과 전압은 모형의 값이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P26_01;
  const {min, max, abs, round, PI, sin, cos, sqrt, floor, sign} = Math, TAU = PI * 2;
  const DIST = C.blue, OFF = '#1f7a86', MAG = C.orange, MAGT = C.orangeT, PW = C.green, TIME = C.plum, HEAT = '#d0483a', CU = '#cf8246', VOLT = '#9a6b00', CHIP = C.green, TILT = '#1f7a86', REPLY = C.plum;
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), nb = '\u00a0';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const edge = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (c) { g.fillStyle = c; g.fill(); } };
  const veil = (g, A, h, c = '253,252,255') => { if (!A.x0) return; const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); };
  /* 윗글자 뒤로 자기력선이 지나가지 않게 덮는 안개 */
  const haze = (g, w, y0, y1, c) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, w, y0 + 1); g.fillStyle = s; g.fillRect(0, y0, w, y1 - y0); };
  const wire = (g, x, y, r, d) => {
    pen.dot(g, x, y, r, CU); edge(g, '#8a4f22', max(.8, r * .16));
    if (abs(d) < .08 || r < 3.4) return;
    if (d > 0) pen.dot(g, x, y, r * .34, '#4a2508'); else { const q = r * .5; pen.line(g, [[x - q, y - q], [x + q, y + q]], '#4a2508', max(1, r * .24)); pen.line(g, [[x + q, y - q], [x - q, y + q]], '#4a2508', max(1, r * .24)); }
  };
  const P = s => M.power(s.d, s.o), K = s => M.share(s.d, s.o), T = s => M.hours(s.d, s.o);
  const clock = h => { const m = round(h * 60); return `${floor(m / 60)}시간${m % 60 ? ' ' + m % 60 + '분' : ''}`; };

  /* ── 1. 충전 패드: 옆에서 잘라 본 모습 ── */
  const gap = d => (d < 3.5 ? '얇은 케이스만큼' : d < 7.5 ? '두꺼운 케이스만큼' : d < 14.5 ? '카드 지갑 케이스만큼' : '책 한 권만큼');
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, f = h - (small ? 12 : 26), s = small ? min(2.45, (f - A.y0) / 74) : min(7, (W - 90) / 112, (f - A.y0) / 58), cx = A.x0 + (small ? W * .42 : W * .43), top = f - 10 * s;
    return {W, f, s, cx, top, y0: top + 2 * s, R: M.R * s};
  };
  const desk = (g, w, h, m, G) => {
    pen.fade(g, 0, 0, w, G.f, '#fdf1e3', '#fffaf3');
    pen.fade(g, 0, G.f, w, h - G.f, '#d9b88c', '#c49d6b');
    veil(g, m.A, h, '255,252,248');
  };
  /* 패드 코일이 만든 자기장. 두 전선이 만드는 자기력선은 원이다. 휴대폰 코일을 지나는 선만 진하다 */
  const field = (g, m, G, k, lim) => {
    const {s} = m, {cx, y0, R} = G, H = (s.d + M.DEEP) * G.s, o = s.o * G.s, n = m.small ? 6 : 8, a = abs(k), lw = m.small ? 1.8 : 2.8;
    g.save(); g.beginPath(); g.rect(m.A.x0 - 40, 0, m.w + 40, y0 + 3 * G.s); g.clip();
    if (lim) { g.beginPath(); g.rect(m.A.x0 - 40, lim, m.w + 40, m.h); g.clip(); }
    const lines = [];
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
      const x = R * (i + .5) / n, c = (x * x + R * R) / (2 * x), r = sqrt(max(0, c * c - R * R)); let on = false;
      if (r > H) { const e = sqrt(r * r - H * H), I = v => abs(q * v - o) < R; on = I(c - e) !== I(c + e); }
      lines.push([q, c, r, on, x]);
    }
    for (const pass of [false, true]) for (const [q, c, r, on, x] of lines) {
      if (on !== pass) continue;
      const col = on ? `rgba(217,100,12,${.25 + .7 * a})` : `rgba(160,140,120,${.12 + .3 * a})`;
      g.beginPath(); g.arc(cx + q * c, y0, r, 0, TAU); edge(g, col, on ? lw : lw * .7);
      if (a > .25 && r > 14) { const t = PI + q * 0, X = cx + q * c + cos(q > 0 ? PI + .42 : -.42) * r, Y = y0 + sin(q > 0 ? PI + .42 : -.42) * r, u = q > 0 ? [-sin(.42), -cos(.42)] : [sin(.42), -cos(.42)], v = k > 0 ? 1 : -1, z = m.small ? 4.5 : 8; const ux = (q > 0 ? sin(.42) : -sin(.42)) * v, uy = -cos(.42) * v; pen.area(g, [[X + ux * z, Y + uy * z], [X - uy * z * .55 - ux * z * .5, Y + ux * z * .55 - uy * z * .5], [X + uy * z * .55 - ux * z * .5, Y - ux * z * .55 - uy * z * .5]], col); }
    }
    g.restore();
  };
  const pad = (g, m, G, k, o = {}) => {
    const {cx, top, f, s} = G, L = 50 * s;
    pen.line(g, [[cx + L - 4, f - 3 * s], [cx + L + 6 * s, f - 1.5 * s], [m.w + 10, f - 1.5 * s]], '#4b5865', 2.4 * s * .8);
    g.save(); g.shadowColor = 'rgba(70,45,15,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4; pen.box(g, cx - L, top, 2 * L, 10 * s, 4 * s, '#3b4752'); g.restore();
    pen.box(g, cx - L + 1.4 * s, top + 1 * s, 2 * L - 2.8 * s, 7.6 * s, 3 * s, '#e9edf1');
    pen.box(g, cx - 27 * s, top + 4.6 * s, 54 * s, 2 * s, 2, '#7d8894');
    for (const q of [-1, 1]) for (let i = -1; i < 3; i++) wire(g, cx + q * (M.R + (i - .5) * 3.1) * s, top + 2.7 * s, 1.45 * s, q * k);
    pen.dot(g, cx - L + 5.5 * s, top + 4.7 * s, 1.1 * s, o.led || '#2fa866');
  };
  /* 휴대폰을 옆에서 자른 모습. (x, y) 는 뒷면의 가운데 */
  const phone = (g, m, G, x, y, o = {}) => {
    const {s} = G, L = 37 * s, h = 9 * s, d = m.s.d * s, b = m.small;
    if (o.wrap !== false) { g.beginPath(); g.roundRect(x - L - 2 * s, y - h * .8, 2 * L + 4 * s, h * .8 + max(d, .6 * s), [2 * s, 2 * s, 3 * s, 3 * s]); g.fillStyle = 'rgba(92,118,190,.42)'; g.fill(); edge(g, 'rgba(70,92,160,.6)', b ? 1 : 1.6); }
    g.save(); g.shadowColor = 'rgba(30,30,50,.28)'; g.shadowBlur = 8; pen.box(g, x - L, y - h, 2 * L, h, 3 * s, '#5b6773'); g.restore();
    pen.box(g, x - L + 1.1 * s, y - h + 1 * s, 2 * L - 2.2 * s, h - 2 * s, 2.2 * s, '#f3f5f7');
    pen.box(g, x - L + 1.1 * s, y - h + .5 * s, 2 * L - 2.2 * s, 1.7 * s, 1 * s, '#27323c');
    const bw = 40 * s, bx = x - bw / 2, by = y - h + 2.7 * s, bh = 2.8 * s, lv = clamp(o.level ?? .4, 0, 1);
    pen.box(g, bx, by, bw, bh, 1 * s, '#cfd6dd'); pen.box(g, bx, by, max(2, bw * lv), bh, 1 * s, '#3fae6d');
    for (const q of [-1, 1]) for (let i = -1; i < 3; i++) wire(g, x + q * (M.R + (i - .5) * 3.1) * s, y - 1.75 * s, 1.3 * s, q * (o.k || 0));
  };
  /* 패드가 쓰는 10 W 가 어디로 가는지 */
  const split = (g, m, G, p) => {
    const {small, A, w} = m, x = A.x0 + (small ? 8 : 26), L = w - x - (small ? 8 : 40), H = small ? 19 : 32, y = A.y0 + (small ? 18 : 40), a = L * p / 10, fs = small ? 13 : 17;
    pen.text(g, `패드가 쓰는 전기 ${M.PAD}${nb}W`, x, y - (small ? 10 : 18), fs, {al: 'left', w: 600});
    pen.box(g, x, y, L, H, 6, HEAT); g.save(); g.beginPath(); g.roundRect(x, y, L, H, 6); g.clip(); g.fillStyle = PW; g.fillRect(x, y, a, H); g.restore();
    const t = still ? 0 : m.t;
    pen.text(g, `${small ? '' : '휴대폰으로 '}${num(p, 1)}${nb}W`, x + min(a / 2, L - 40), y + H / 2, fs, {halo: a < 60 ? 3 : 0, c: a < 60 ? C.ink : '#fff', w: 700});
    pen.text(g, `${small ? '열 ' : '열로 '}${num(10 - p, 1)}${nb}W`, x + (a + L) / 2, y + H / 2, fs, {halo: 0, c: '#fff', w: 700});
    return y + H;
  };
  const shimmer = (g, x, y, r, t, z) => { for (let i = 0; i < 3; i++) { const u = ((still ? .4 : t * .5) + i / 3) % 1; g.globalAlpha = sin(u * PI) * .8; pen.line(g, Array.from({length: 13}, (_, j) => [x + (i - 1) * r + sin(j * .9 + i) * 3 * z, y - u * 16 * z - j * 2.4 * z]), HEAT, 2.2 * z); } g.globalAlpha = 1; };
  const scene1 = (g, w, h, m) => {
    const {s, ui, small, A, fs} = m, G = geo(m), {cx, top, s: z} = G, ph = still ? 0 : m.mem.ph || 0, k = ui.off ? 0 : cos(ph), x = cx + s.o * z, y = top - s.d * z, p = P(s);
    desk(g, w, h, m, G);
    if (ui.metal) return metal(g, w, h, m, G, k);
    pad(g, m, G, k, {led: ui.off ? '#9aa5b0' : '#2fa866'});
    phone(g, m, G, x, y, {k: ui.off ? 0 : k * clamp(K(s) * 1.3, 0, 1), level: .35 + (still || ui.off ? 0 : (m.t * p * .006) % .6)});
    if (!ui.off) { field(g, m, G, k); const e = A.y0 + (small ? 14 : 24) + (ui.bar ? (small ? 40 : 72) : 0); haze(g, w, e, e + (small ? 26 : 60), '254,243,230'); veil(g, A, h, '255,252,248'); }
    if (ui.slide) { const X = cx + 20 * z, yy = y - 13 * z; g.setLineDash([6, 5]); g.beginPath(); g.roundRect(X - 37 * z, y - 9 * z, 74 * z, 9 * z, 3 * z); edge(g, 'rgba(40,60,90,.45)', 2); g.setLineDash([]); pen.arrow(g, cx, yy, X, yy, OFF, small ? 3 : 5); pen.chip(g, '2 cm', (cx + X) / 2, yy - (small ? 15 : 24), small ? 13 : 17, {c: OFF}); }
    if (ui.heat && 10 - p > 2) for (const q of [-1, 1]) shimmer(g, cx + q * 43 * z, top - 1 * z, small ? 6 : 14, m.t + (q > 0 ? .3 : 0), small ? .55 : 1.2);
    /* 어긋난 거리, 사이 거리 */
    if (ui.dim) {
      if (s.o > 2) { const yy = y - 11.5 * z; pen.line(g, [[cx, y - 14 * z], [cx, top + 2 * z]], 'rgba(31,122,134,.6)', 1.6, [5, 4]); pen.arrow(g, cx, yy, x, yy, OFF, small ? 2.6 : 4); pen.chip(g, `${num(s.o)}${nb}mm`, (cx + x) / 2, yy - (small ? 13 : 20), small ? 13 : 16, {c: OFF}); }
      if (s.d > 3) { const X = x + 41 * z; pen.line(g, [[X, top], [X, y]], DIST, small ? 2.4 : 4); for (const Y of [top, y]) pen.line(g, [[X - 4, Y], [X + 4, Y]], DIST, small ? 2 : 3); pen.chip(g, `${num(s.d)}${nb}mm`, X + (small ? 6 : 10), (top + y) / 2, small ? 13 : 16, {al: 'left', c: DIST, W: w}); }
    }
    if (ui.names && !small) { pen.text(g, '휴대폰 코일', x, y - 1.9 * z, 14.5, {c: '#8a4f22', w: 700}); pen.text(g, '패드 코일', cx, top + 2.5 * z, 14.5, {c: '#8a4f22', w: 700}); }
    if (ui.bar) split(g, m, G, p); else if (ui.w) pen.chip(g, `${num(p, 1)}${nb}W`, x + (ui.dim && s.o > 2 ? 25 * z : 0), y - 14 * z, small ? 15 : 24, {c: PW});
    if (!ui.off) pen.text(g, small ? '아주 느린 화면' : '자기장이 뒤집히는 모습을 아주 느리게 보여 줘요', w - (small ? 6 : 20), ui.k ? A.y0 + (small ? (ui.bar ? 50 : 6) : (ui.bar ? 92 : 14)) : A.y0 + (small ? (ui.bar ? 50 : 6) : (ui.bar ? 92 : 14)), small ? 13 : 14.5, {al: 'right', c: C.soft});
    if (ui.k) pen.knob(g, x, y - 4.5 * z, OFF, 'xy', m.hot === 'o' || m.hold === 'o', small ? 12 : 15);
  };
  /* 금속판이 낀 모습 */
  const metal = (g, w, h, m, G, k) => {
    const {ui, small, s} = m, {cx, top, s: z} = G, hot = ui.metal > 1 ? 1 : 0, y = top - s.d * z, my = top - 1.7 * z, L = 26 * z, t = m.t;
    pad(g, m, G, k * (1 - hot * .5), {led: hot ? (still || t % 1 < .6 ? '#e0402f' : '#7a2a22') : '#2fa866'});
    phone(g, m, G, cx, y, {k: 0, level: .35});
    field(g, m, G, k, my);
    if (hot) { const q = g.createRadialGradient(cx, my, 2, cx, my, L * 1.5); q.addColorStop(0, 'rgba(255,90,40,.55)'); q.addColorStop(1, 'rgba(255,90,40,0)'); g.save(); g.scale(1, .28); g.translate(0, my / .28 - my); g.fillStyle = q; g.fillRect(cx - L * 1.5, my - L * 1.5, L * 3, L * 3); g.restore(); }
    pen.box(g, cx - L, my - 1 * z, 2 * L, 2 * z, 1.5, hot ? '#e2673f' : '#aab4be'); pen.box(g, cx - L, my - 1 * z, 2 * L, .7 * z, 1.5, hot ? '#f59a6a' : '#dfe5ea');
    /* 금속판을 위에서 본 모습 */
    const X = m.A.x0 + (small ? 78 : G.W * .43), Y = m.A.y0 + (small ? 44 : 108), a = small ? 62 : 190, b = small ? 27 : 74;
    pen.area(g, [[X - a * .5, Y + b * .6], [cx - L, my], [cx + L, my], [X + a * .5, Y + b * .6]], 'rgba(208,72,58,.10)');
    oval(g, X, Y + (small ? 3 : 7), a, b, hot ? '#a84327' : '#7d8894'); oval(g, X, Y, a, b, hot ? '#f0a27e' : '#ccd4db');
    for (let i = 1; i < 4; i++) { oval(g, X, Y, a * i / 4.4, b * i / 4.4); edge(g, hot ? '#a02a18' : '#6b7681', small ? 1.8 : 3); for (const q of [0, PI]) { const u = q + (still ? .6 : m.mem.sp || 0) * (4 - i) * .5; const px = X + cos(u) * a * i / 4.4, py = Y + sin(u) * b * i / 4.4; pen.dot(g, px, py, small ? 2.4 : 5, hot ? '#7a1408' : '#4b5865'); } }
    pen.chip(g, small ? '금속판' : '금속판을 크게 본 모습', X, Y + b + (small ? 9 : 20), small ? 13 : 16, {W: w});
    if (hot) { shimmer(g, X, Y - b * .7, small ? 14 : 44, t, small ? .7 : 1.4); pen.chip(g, small ? '소용돌이 전류' : '소용돌이치는 전류로 뜨거워져요', X + a + (small ? 6 : 16), Y - (small ? 6 : 16), small ? 13 : 17, {al: 'left', c: HEAT, W: w}); pen.chip(g, '충전이 멈춰요', X + a + (small ? 6 : 16), Y + (small ? 18 : 28), small ? 13 : 17, {al: 'left', W: w}); }
  };
  /* 선으로 충전할 때와 견주기 */
  const versus = (g, w, h, m, G) => {
    const {ui, small, A} = m, show = ui.vs > 1, x = A.x0 + (small ? 14 : 60), L = w - x - (small ? 14 : 70), y0 = A.y0 + (small ? 14 : 44), rh = (G.f - y0) / 2, fs = small ? 14 : 19;
    [['선으로 충전', 17, 2], ['패드로 충전', 22, 7]].forEach(([n, tot, lost], i) => {
      const y = y0 + rh * i, H = small ? 28 : 58, k = L / 25;
      pen.text(g, n, x, y + (small ? 7 : 14), fs, {al: 'left', w: 600});
      const Y = y + (small ? 20 : 38);
      pen.box(g, x, Y, 15 * k, H, 6, PW); pen.text(g, `전지에 15${nb}Wh`, x + 7.5 * k, Y + H / 2, small ? 13 : 18, {halo: 0, c: '#fff', w: 700});
      if (show) { pen.box(g, x + 15 * k + 2, Y, lost * k, H, 6, HEAT); pen.text(g, i ? `열 7${nb}Wh` : '열', x + (15 + lost / 2) * k + 2, Y + H / 2, small ? 13 : 18, {halo: 0, c: '#fff', w: 700}); } else pen.text(g, '+ ?', x + 15 * k + (small ? 12 : 22), Y + H / 2, small ? 16 : 26, {al: 'left', c: HEAT, w: 700});
      if (i) { const X = w - (small ? 56 : 130), yy = y + (small ? 10 : 18), q = small ? .5 : 1; pen.box(g, X - 50 * q, yy, 100 * q, 11 * q, 5 * q, '#4b5865'); pen.box(g, X - 38 * q, yy - 11 * q, 76 * q, 9 * q, 4 * q, '#7a8fb8'); for (const v of [-1, 1]) pen.line(g, Array.from({length: 9}, (_, j) => [X + v * 14 * q + sin(j * .8) * 3 * q, yy - 16 * q - j * 1.6 * q]), HEAT, 2 * q); }
      if (!i) { const X = w - (small ? 30 : 80), yy = y + (small ? 6 : 12); pen.box(g, X - (small ? 14 : 24), yy - (small ? 5 : 9), small ? 14 : 24, small ? 10 : 18, 3, '#4b5865'); pen.box(g, X, yy - (small ? 3 : 5), small ? 7 : 12, small ? 6 : 10, 1, '#aab4be'); pen.line(g, [[X - (small ? 14 : 24), yy], [X - (small ? 60 : 150), yy]], '#4b5865', small ? 3 : 5); }
    });
  };
  /* 자석 고리로 가운데를 맞추는 모습(위에서 본 그림) */
  const snap = (g, w, h, m, G) => {
    const {ui, small, A} = m, show = ui.snap > 1, W = w - A.x0, r = (G.f - A.y0) * (small ? .4 : .37), cx = A.x0 + W * .46, cy = A.y0 + (G.f - A.y0) * .5, u = show ? (still ? 1 : smooth((m.t - .5) / .7)) : 0, X = cx + mix(small ? 38 : 88, 0, u), Y = cy + mix(small ? -14 : -30, 0, u);
    const ring = (x, y, a, seed) => { for (let i = 0; i < 18; i++) { const t0 = i / 18 * TAU + .04, t1 = (i + 1) / 18 * TAU - .04; g.beginPath(); g.arc(x, y, a, t0, t1); edge(g, (i + seed) % 2 ? '#d2473a' : '#3b6cc0', small ? 6 : 13); } }, coil = (x, y, a, c) => { for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x, y, a - i * (small ? 3.4 : 7), 0, TAU); edge(g, c, small ? 1.8 : 3.6); } };
    g.save(); g.shadowColor = 'rgba(70,45,15,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.dot(g, cx, cy, r, '#eef1f4'); g.restore(); edge(g, '#aab4be', 2);
    coil(cx, cy, r * .62, CU); if (show) ring(cx, cy, r * .82, 0);
    g.save(); g.globalAlpha = .82; pen.box(g, X - r * .98, Y - r * 1.12, r * 1.96, r * 2.24, r * .22, '#dfe7f3'); g.globalAlpha = 1; g.beginPath(); g.roundRect(X - r * .98, Y - r * 1.12, r * 1.96, r * 2.24, r * .22); edge(g, '#5b6773', small ? 2 : 4); g.restore();
    coil(X, Y, r * .62, '#a95f2c'); if (show) ring(X, Y, r * .82, 1);
    const lx = small ? w - 8 : cx + r * 1.5;
    if (show) pen.chip(g, '자석 고리', lx, cy - (small ? 30 : 60), small ? 13 : 18, {al: small ? 'right' : 'left', c: C.red, W: w});
    pen.chip(g, small ? '두 코일' : '패드 코일과 휴대폰 코일', lx, cy + (small ? 30 : 60), small ? 13 : 18, {al: small ? 'right' : 'left', c: '#8a4f22', W: w});
  };
  const pads = {
    k: '충전 패드', nick: '충전 패드',
    s: {d: 2, o: 0}, b: {d: 2, o: 0}, act: 'o', cols: '1fr 1.45fr 1.1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '패드에서 떨어진 거리', u: 'mm', min: 0, max: 20, step: 1, x0: 0, c: DIST, e: s => gap(s.d)},
      o: {i: 1, at: [0, 1], n: '옆으로 어긋난 거리', u: 'mm', min: 0, max: 25, step: 1, x0: 0, c: OFF},
      k: {at: [1, .5], n: '휴대폰 코일을 지나는 자기장', u: '%', c: MAG, t: MAGT, f: s => K(s) * 100, e: () => '패드가 만든 자기장 가운데'},
      p: {at: [2, 0], n: '건너가는 전력', u: 'W', d: 1, c: PW, f: P, e: () => `패드는 ${M.PAD}${nb}W를 써요`},
      T: {at: [2, 1], n: '다 채우는 시간', u: '시간', d: 1, c: TIME, f: T, e: s => `15 Wh ÷ ${tint(PW, num(P(s), 1) + ' W')}`},
    },
    l: [['d', 'k', '멀수록 적어요'], ['o', 'k', '어긋날수록 적어요'], ['k', 'p', '많이 지날수록 커요'], ['k', 'T']],
    tick(m, e) { m.mem.ph = ((m.mem.ph || 0) + e * 2.6) % (TAU * 1000); m.mem.sp = ((m.mem.sp || 0) + e * 2.4 * cos(m.mem.ph)) % (TAU * 1000); },
    steps: [
      {
        k: '예상', h: '휴대폰을 옆으로 2 cm<br>밀어 놓으면 어떻게 될까요?', p: '패드와 휴대폰을 옆에서 잘라 본 모습이에요. 둘 다 속에 납작한 코일이 들어 있고, 선으로 이어져 있지 않아요.',
        s: {d: 2, o: 0}, show: [], fix: 1, ui: {off: 1, slide: 1, names: 1}, ask: ['똑같이 충전된다', '충전이 훨씬 느려진다', '휴대폰의 전기가 패드로 빠져나간다'],
        a: {
          h: '건너가는 전력이<br>절반도 안 돼요', show: ['p'], s: {d: 2, o: 20}, ui: {w: 1, dim: 1},
          p: ['패드 위에 얹혀 있기는 해요. 하지만 두 코일의 가운데가 어긋났어요.', '맞아요. 두 코일의 가운데가 어긋나서 휴대폰 코일에 닿는 것이 줄었어요.', '빠져나가지는 않아요. 휴대폰으로 건너오는 것이 줄었을 뿐이에요.'],
        },
        go: '무엇이 건너갈까요?',
      },
      {
        k: '건너기', h: '자기장이 두 코일을<br>이어 줘요', p: '패드 코일의 전류는 1초에 10만 번 넘게 방향을 바꿔요. 그때마다 자기장이 뒤집히고, 그 자기장이 지나는 휴대폰 코일에도 전류가 흘러요.',
        s: {d: 2, o: 0}, show: ['k'], lit: ['k'], fix: 1, ui: {names: 1},
      },
      {
        k: '몫', h: '어긋날수록 자기장이<br>휴대폰을 비켜 가요', p: '주황 선은 휴대폰 코일을 지나는 자기장, 회색 선은 비켜 가는 자기장이에요. 2 cm 어긋나니 지나는 몫이 3분의 1로 줄었어요.',
        s: {d: 2, o: 20}, act: 'o', show: ['k'], lit: ['o', 'k'], fix: 1, ui: {dim: 1},
      },
      {
        k: '거리', h: '두꺼운 케이스를 끼워도<br>자기장이 덜 닿아요', p: '패드 코일의 자기장은 가까이에서 되돌아가요. 1 cm만 떨어져도 휴대폰 코일을 지나는 몫이 절반 아래로 줄어요.',
        s: {d: 10, o: 0}, act: 'd', show: ['k', 'p'], lit: ['d', 'k', 'p'], fix: 1, ui: {dim: 1, w: 1},
      },
      {
        k: '열', h: '건너가지 못한 에너지는<br>열이 돼요', p: '패드는 여전히 10 W를 쓰는데 휴대폰은 3.3 W만 받아요. 나머지 6.7 W는 코일과 패드를 데워요. 무선 충전이 따끈한 까닭이에요.',
        s: {d: 2, o: 20}, act: 'o', show: ['k', 'p'], lit: ['p'], fix: 1, ui: {bar: 1, heat: 1},
      },
      {
        k: '시간', h: '전력이 절반이면<br>두 배 오래 걸려요', p: '15 Wh 전지를 빈 채로 놓았다고 해요. 잘 맞추면 2시간 10분쯤, 2 cm 어긋나면 4시간 30분쯤 걸려요.',
        s: {d: 2, o: 20}, act: 'o', show: ['k', 'p', 'T'], lit: ['p', 'T'], fix: 1, ui: {dim: 1, w: 1},
      },
      {
        k: '금속', h: '금속이 끼면 휴대폰 대신<br>금속이 뜨거워져요', p: '뒤집히는 자기장이 금속 속에 소용돌이치는 전류를 만들어요. 그 전류가 금속을 데우니, 요즘 패드는 금속을 알아채고 충전을 멈춰요.',
        s: {d: 4, o: 0}, b: {d: 4, o: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {metal: 2},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `다 채우는 데<br>${clock(T(s))} 걸려요`, p: '휴대폰의 손잡이를 끌어 보세요. 옆으로 밀거나 위로 들 수 있어요. 전력은 반지름 2 cm 코일로 셈한 모형의 값이에요.',
        s: {d: 5, o: 10}, b: {d: 2, o: 0}, ui: {k: 1, bar: 1, heat: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두꺼운 케이스를 끼운 채<br>4 W로 충전해 보세요', p: '케이스 때문에 8 mm 떨어져 있어요. 옆으로 몇 mm까지 어긋나도 될까요?',
            s: {d: 8, o: 24}, b: {d: 8, o: 24}, act: 'o', show: ['k'], fix: ['d'], ui: {dim: 1}, btn: '재어 보기', after: {w: 1},
            ok: ({s}) => abs(P(s) - 4) < .1, yes: ({s}) => `맞았어요. ${num(s.o)} mm까지예요`, yp: '두꺼운 케이스를 끼우면 조금만 어긋나도 티가 나요. 얇은 케이스였다면 18 mm쯤 어긋나도 4 W가 건너가요.',
            no: ({s}) => (P(s) < 4 ? '4 W가 안 돼요. 가운데로 더 옮겨 보세요.' : '4 W보다 많이 건너가요. 조금 더 어긋나도 괜찮아요.'),
          },
          {
            h: '같은 전지를 채울 때<br>어느 쪽이 전기를 더 쓸까요?', p: '선으로 충전할 때와 패드로 충전할 때를 견줘요.',
            s: {d: 2, o: 0}, b: {d: 2, o: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {vs: 1}, after: {vs: 2}, ask: ['선으로 충전할 때', '패드로 충전할 때', '똑같다'], ok: 1,
            yes: '맞았어요. 패드로 충전할 때예요', yp: '코일 사이를 건너며 열로 새는 만큼 콘센트에서 더 가져와야 해요. 편리함의 값을 에너지로 치르는 셈이에요. 길이는 모형으로 어림한 값이에요.',
            why: ['선에서도 열이 조금 나지만, 코일 사이를 건널 때 더 많이 새요.', '', '전지에 담기는 양은 같아요. 열로 새는 양도 같을까요?'],
          },
          {
            h: '요즘 패드에는 자석 고리가<br>들어 있어요. 왜 넣었을까요?', p: '휴대폰을 가까이 대면 찰칵 하고 붙어요.',
            s: {d: 2, o: 0}, b: {d: 2, o: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {snap: 1}, after: {snap: 2}, ask: ['자석이 전기를 보내려고', '두 코일의 가운데를 맞추려고', '휴대폰을 식히려고'], ok: 1,
            yes: '맞았어요. 가운데를 맞춰 줘요', yp: '코일이 어긋나면 전력이 줄고 열이 나니, 자석이 끌어당겨 늘 제자리에 놓이게 해요. 에너지는 여전히 코일의 뒤집히는 자기장이 날라요.',
            why: ['붙박이 자석의 자기장은 뒤집히지 않아서 전류를 만들지 못해요.', '', '자석은 열을 식히지 못해요. 다만 열이 덜 나게는 해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'o', x: G.cx + m.s.o * G.s, y: G.top - (m.s.d + 4.5) * G.s, r: 44}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({o: clamp(round((x - G.cx) / G.s), 0, 25), d: clamp(round((G.top - y) / G.s - 4.5), 0, 20)}, abs(x - G.cx - m.s.o * G.s) > abs(y - G.top + (m.s.d + 4.5) * G.s) ? 'o' : m.act); },
    draw(g, w, h, m) {
      if (m.ui.vs || m.ui.snap) { const G = geo(m); desk(g, w, h, m, G); return (m.ui.vs ? versus : snap)(g, w, h, m, G); }
      scene1(g, w, h, m);
    },
  };

  /* ── 2. 전지 없는 카드 ── */
  const V = s => M.volt(s.d, s.a), ON = s => V(s) >= M.NEED - 1e-9, BITS = [1, 0, 1, 1, 0, 0, 1, 0];
  const place = m => { const {w, h, A, small} = m, H = h - A.y0, W = w - A.x0, z = small ? 11.4 : min(25, H / 18, W / 30); return {z, W, H, x: A.x0 + (small ? 44 : 112), y: A.y0 + H * (small ? .55 : .53)}; };
  const far = s => max(s.d + 2.4, 2.4 + 3.9 * sin(s.a * PI / 180));   // 돌린 카드가 단말기와 겹쳐 보이지 않게 그린다
  /* 비스듬히 놓인 판 위에 그린다. a 는 세로축으로 돌린 각도 */
  const plate = (g, x, y, a, fn) => { g.save(); g.transform(.52 * cos(a) + sin(a), -.27 * cos(a), 0, 1, x, y); fn(); g.restore(); };
  const loops = (g, a, b, n, d, c, lw) => { for (let i = 0; i < n; i++) { g.beginPath(); g.roundRect(-a + i * d, -b + i * d, 2 * (a - i * d), 2 * (b - i * d), d * 2.4); edge(g, c, lw); } };
  const reader = (g, x, y, z, o = {}) => {
    const D = 1.6 * z, a = 5 * z, u = [.52, -.27], y0 = -7.9 * z, y1 = 5.3 * z, P = (q, v, e) => [x + q * a * u[0] - e, y + q * a * u[1] + v];
    const s = g.createLinearGradient(x - 3 * z, 0, x - 1 * z, 0); s.addColorStop(0, '#e0a92c'); s.addColorStop(.4, '#ffdf86'); s.addColorStop(1, '#d99a2b'); g.fillStyle = s; g.fillRect(x - 3 * z, 0, 2 * z, 3000);
    g.save(); g.shadowColor = 'rgba(40,40,70,.35)'; g.shadowBlur = 16; g.shadowOffsetX = -3; pen.area(g, [P(-1, y0, D), P(-1, y1, D), P(-1, y1, 0), P(1, y1, 0), P(1, y0, D)], '#26313b'); g.restore();
    pen.area(g, [P(-1, y0, D), P(1, y0, D), P(1, y0, 0), P(-1, y0, 0)], '#6b7b8a'); pen.area(g, [P(-1, y0, D), P(-1, y1, D), P(-1, y1, 0), P(-1, y0, 0)], '#33404c');
    plate(g, x, y, 0, () => {
      pen.box(g, -a, y0, 2 * a, y1 - y0, .25 * z, '#4b5b6a'); pen.box(g, -4.5 * z, -7.3 * z, 9 * z, 2.6 * z, .4 * z, o.ok ? '#d6f5e2' : '#dfe9f2');
      loops(g, 4.2 * z, 4.2 * z, 4, .42 * z, o.live ? '#f0a05a' : '#8a7a68', max(1, .16 * z));
      pen.text(g, o.text || '카드를 대세요', 0, -6 * z, max(z * 1.3, 9), {halo: 0, c: o.ok ? '#0f7a45' : '#33404c', w: 700});
    });
  };
  const cardArt = (g, x, y, z, a, o = {}) => plate(g, x, y, a * PI / 180, () => {
    const W = 4.28 * z, H = 2.7 * z;
    g.save(); g.shadowColor = 'rgba(40,40,70,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.beginPath(); g.roundRect(-W, -H, 2 * W, 2 * H, .4 * z);
    const s = g.createLinearGradient(-W, -H, W, H); if (o.solid) { s.addColorStop(0, '#3f7fd1'); s.addColorStop(1, '#6a5bc7'); } else { s.addColorStop(0, 'rgba(226,238,252,.95)'); s.addColorStop(1, 'rgba(214,220,246,.95)'); } g.fillStyle = s; g.fill(); g.restore();
    g.beginPath(); g.roundRect(-W, -H, 2 * W, 2 * H, .4 * z); edge(g, o.solid ? 'rgba(255,255,255,.35)' : '#8fa3c4', max(1, .1 * z));
    if (o.solid) { pen.dot(g, W * .55, -H * .1, H * .42, 'rgba(255,255,255,.22)'); pen.box(g, -W * .82, H * .45, W * .9, H * .16, 2, 'rgba(255,255,255,.6)'); pen.box(g, -W * .82, H * .7, W * .55, H * .12, 2, 'rgba(255,255,255,.4)'); pen.text(g, '교통카드', -W * .42, -H * .5, z * 1.05, {halo: 0, c: '#fff', w: 700}); return; }
    loops(g, W - .35 * z, H - .35 * z, 4, .26 * z, o.open ? '#c9b5a2' : CU, max(1, .14 * z));
    if (o.on) { const q = g.createRadialGradient(W * .42, H * .1, 0, W * .42, H * .1, 1.7 * z); q.addColorStop(0, 'rgba(60,200,120,.75)'); q.addColorStop(1, 'rgba(60,200,120,0)'); pen.dot(g, W * .42, H * .1, 1.7 * z, q); }
    pen.line(g, [[W * .42, H * .1], [W * .78, H * .5]], CU, max(1, .14 * z)); pen.line(g, [[W * .42, H * .1], [W * .74, H * .72]], CU, max(1, .14 * z));
    pen.box(g, W * .42 - .55 * z, H * .1 - .55 * z, 1.1 * z, 1.1 * z, .15 * z, o.on ? '#1c8f54' : '#4b5865'); pen.box(g, W * .42 - .28 * z, H * .1 - .28 * z, .56 * z, .56 * z, .08 * z, o.on ? '#a8f0c6' : '#8794a0');
  });
  /* 단말기 코일의 자기력선: 위아래 두 전선이 만드는 원 */
  const lines = (g, x, y, R, n, k, lw, x1) => {
    const a = abs(k);
    g.save(); g.beginPath(); g.rect(x, 0, x1 - x, 2000); g.clip();
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
      const v = R * (i + .5) / n, c = (v * v + R * R) / (2 * v), r = sqrt(c * c - R * R), col = `rgba(217,100,12,${.12 + .5 * a})`;
      g.beginPath(); g.arc(x, y + q * c, r, 0, TAU); edge(g, col, lw);
      if (r > 16 && a > .25) { const u = q * PI / 2 * -1 + q * .62, X = x + cos(u) * r, Y = y + q * c + sin(u) * r, d = k > 0 ? 1 : -1, tx = -sin(u) * q * d, ty = cos(u) * q * d, z = lw * 2.7; pen.area(g, [[X + tx * z, Y + ty * z], [X - ty * z * .55 - tx * z * .5, Y + tx * z * .55 - ty * z * .5], [X + ty * z * .55 - tx * z * .5, Y - tx * z * .55 - ty * z * .5]], col); }
    }
    g.restore();
  };
  const hall = (g, w, h, m, c = ['#e7effb', '#fafcff', '253,254,255']) => { pen.fade(g, 0, 0, w, h, c[0], c[1]); veil(g, m.A, h, c[2]); };
  const scene2 = (g, w, h, m) => {
    const {s, ui, small, A} = m, G = place(m), {z, x, y} = G, ph = still ? 0 : m.mem.ph || 0, k = ui.off ? 0 : cos(ph), on = !ui.off && !ui.foil && ON(s), cx = x + far(s) * z, b = still ? 3 : floor(m.t * 1.6) % 11, read = on && (!ui.reply || b >= 8);
    hall(g, w, h, m);
    if (!ui.off) { lines(g, x, y, 4.1 * z, small ? 5 : 7, k, small ? 1.6 : 2.6, w); haze(g, w, A.y0 + (small ? 2 : 24), A.y0 + (small ? 26 : 80), '232,240,251'); veil(g, A, h, '253,254,255'); }
    reader(g, x, y, z, {live: !ui.off, ok: read && !ui.mute, text: read && !ui.mute ? '삑! 읽었어요' : ui.reply && on ? '읽는 중' : '카드를 대세요'});
    const bit = ui.reply && on && b < 8 ? BITS[b] : 1;
    cardArt(g, cx, y, z, s.a, {solid: ui.solid, on, open: ui.reply && !bit});
    if (ui.foil) { plate(g, cx + .5 * z, y + .2 * z, 0, () => { const q = g.createLinearGradient(-4 * z, -3 * z, 4 * z, 3 * z); for (let i = 0; i < 9; i++) q.addColorStop(i / 8, i % 2 ? '#f0f3f6' : '#a9b3bd'); pen.box(g, -4.8 * z, -3.2 * z, 9.6 * z, 6.4 * z, .3 * z, q); for (let i = 0; i < 6; i++) pen.line(g, [[(-4 + i * 1.6) * z, -3 * z], [(-3.4 + i * 1.5) * z, -.6 * z], [(-4.2 + i * 1.6) * z, 3 * z]], 'rgba(90,105,120,.35)', 1.4); }); if (ui.foil > 1) pen.chip(g, small ? '금속에 막혀요' : '포일에 생긴 전류가 자기장을 막아요', cx + (small ? 0 : 2 * z), y + 5.6 * z, small ? 13 : 17, {c: HEAT, W: w}); else pen.chip(g, '알루미늄 포일', cx + (small ? 0 : 2 * z), y + 5.6 * z, small ? 13 : 17, {W: w}); }
    if (ui.dim) { const Y = y + 6.6 * z; pen.line(g, [[x + 2.4 * z, Y], [cx, Y]], DIST, small ? 2 : 3.4); for (const X of [x + 2.4 * z, cx]) pen.line(g, [[X, Y - 5], [X, Y + 5]], DIST, small ? 2 : 3); pen.chip(g, `${num(s.d)}${nb}cm`, max(x + 4.4 * z, (x + 2.4 * z + cx) / 2), Y + (small ? 0 : 0), small ? 13 : 17, {c: DIST}); }
    if (ui.lab) pen.chip(g, on ? '칩이 켜졌어요' : '칩이 꺼졌어요', cx + (small ? 1 : 2) * z, y - 6.1 * z, small ? 13 : 18, {c: on ? CHIP : C.soft, W: w});
    if (ui.v) pen.chip(g, `${num(V(s), 1)}${nb}V`, cx + (small ? 1 : 2) * z, y + 5.2 * z, small ? 13 : 18, {c: VOLT, W: w});
    if (ui.parts) { const X = cx + 3.4 * z, L = small ? 14 : 46; pen.line(g, [[cx + 1.1 * z, y - .4 * z], [X + L, y - 3.3 * z]], C.ink, 1.6); pen.chip(g, '칩', X + L, y - 3.3 * z, small ? 13 : 18, {al: 'left', c: CHIP, W: w}); pen.line(g, [[cx + 2 * z, y + 1.2 * z], [X + L, y + 2.4 * z]], C.ink, 1.6); pen.chip(g, small ? '코일' : '가장자리를 도는 코일', X + L, y + 2.4 * z, small ? 13 : 18, {al: 'left', c: '#8a4f22', W: w}); if (!small) pen.text(g, '전지는 없어요', X + L + 4, y + 5.4 * z, 17, {al: 'left', c: C.soft}); }
    if (ui.reply) talk(g, m, G, on, b);
    if (ui.k) pen.knob(g, cx, y, DIST, 'x', m.hot === 'd' || m.hold === 'd', small ? 12 : 15);
    if (!ui.off && !ui.reply && !small) pen.text(g, '자기장이 뒤집히는 모습을 아주 느리게 보여 줘요', w - 20, A.y0 + 14, 14.5, {al: 'right', c: C.soft});
  };
  /* 칩이 코일을 켰다 껐다 할 때 단말기 코일의 전압 */
  const talk = (g, m, G, on, b) => {
    const {small, w, A, h} = m, W = small ? 196 : min(430, G.W * .5), H = small ? 142 : 250, x = w - W - (small ? 6 : 26), y = A.y0 + (small ? 30 : 60), px = small ? 13 : 17, u = (W - (small ? 16 : 40)) / 8, X = x + (small ? 8 : 20), Y = y + H * .46, a = H * .19, n = still ? 8 : min(b + 1, 8);
    card(g, x, y, W, H);
    pen.text(g, small ? '단말기 코일의 전압' : '단말기 코일의 전압이 커졌다 작아져요', X, y + (small ? 14 : 24), px, {al: 'left', halo: 0, c: VOLT, w: 600});
    for (let i = 0; i < 8; i++) {
      const v = BITS[i], xx = X + i * u;
      if (i % 2) { g.fillStyle = 'rgba(110,90,170,.06)'; g.fillRect(xx, y + (small ? 26 : 42), u, H - (small ? 34 : 56)); }
      if (i < n) { pen.line(g, Array.from({length: 33}, (_, j) => [xx + j / 32 * u, Y - a * (v ? 1 : .4) * sin(j / 32 * 4 * TAU)]), VOLT, small ? 1.3 : 2.2); pen.text(g, `${v}`, xx + u / 2, y + H - (small ? 20 : 34), small ? 17 : 28, {halo: 0, c: REPLY, w: 700}); }
    }
  };
  /* 도난 방지 문 */
  const gate = (g, w, h, m) => {
    const {small, A, ui} = m, f = h - (small ? 14 : 34), H = f - A.y0, W = w - A.x0, z = small ? H / 235 : min(1.75, H / 260), cx = A.x0 + W * (small ? .5 : .48), t = still ? 1.4 : m.t % 4.6, X = cx + mix(small ? -150 : -250, small ? 118 : 210, smooth(t / 4)) * (small ? .9 : 1), near = abs(X + 34 * z - cx) < 60 * z, blink = near && (still || floor(m.t * 6) % 2 === 0);
    pen.fade(g, 0, 0, w, f, '#fdeee9', '#fffaf6'); pen.fade(g, 0, f, w, h - f, '#d8d3cc', '#c4bdb3');
    for (let i = 0; i < (small ? 3 : 4); i++) { const x = A.x0 + W * (.62 + i * .13), y = f - 150 * z; if (x > w - 20) continue; pen.line(g, [[x - 60 * z, y], [x + 60 * z, y]], '#b9a596', 3 * z); for (let q = 0; q < 3; q++) { const X = x + (q - 1) * 24 * z, c = ['#d9b8c4', '#b9c9de', '#cfd8b4', '#e3cfa6'][(i + q) % 4]; pen.line(g, [[X, y], [X, y + 8 * z]], '#b9a596', 1.6 * z); pen.area(g, [[X - 4 * z, y + 8 * z], [X + 4 * z, y + 8 * z], [X + 12 * z, y + 18 * z], [X + 9 * z, y + 26 * z], [X + 9 * z, y + 62 * z], [X - 9 * z, y + 62 * z], [X - 9 * z, y + 26 * z], [X - 12 * z, y + 18 * z]], c); } }
    veil(g, A, h, '255,252,250');
    const G = 82 * z, D = 26 * z, panel = (x, c) => { pen.area(g, [[x - 7 * z, f], [x - 7 * z, f - 170 * z], [x + D, f - 170 * z - D * .6], [x + D, f - D * .6]], '#e9eef3'); pen.line(g, [[x - 7 * z, f], [x - 7 * z, f - 170 * z], [x + D, f - 170 * z - D * .6], [x + D, f - D * .6]], '#8794a0', 3 * z); g.save(); g.transform(D + 7 * z, -D * .6, 0, 1, x - 7 * z, f - 85 * z); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(.5, 0, .36 - i * .07, (66 - i * 8) * z, 0, 0, TAU); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.restore(); } g.restore(); for (let i = 0; i < 3; i++) { pen.line(g, Array.from({length: 33}, (_, j) => { const u = j / 32 * TAU, q = .5 + cos(u) * (.36 - i * .07); return [x - 7 * z + q * (D + 7 * z), f - 85 * z + sin(u) * (66 - i * 8) * z - q * D * .6]; }), CU, 2 * z); } pen.dot(g, x + D * .4, f - 178 * z - D * .3, 6 * z, c); };
    panel(cx - G, blink ? '#e0402f' : '#8fc7a5');
    /* 사람과 가방 */
    const st = still ? .5 : sin(m.t * 5) * (t < 4 ? 1 : 0), P = (a, b) => [X + a * z, f + b * z];
    pen.line(g, [P(-2, -72), P(-2 + st * 16, -4), P(8 + st * 16, -4)], '#33475e', 13 * z); pen.line(g, [P(-2, -72), P(-2 - st * 16, -4), P(8 - st * 16, -4)], '#41597a', 13 * z);
    pen.box(g, X - 17 * z, f - 128 * z, 32 * z, 62 * z, 13 * z, '#e08b3e'); pen.dot(g, X, f - 146 * z, 15 * z, '#f0c39c'); g.beginPath(); g.arc(X - 2 * z, f - 150 * z, 15.5 * z, PI * .85, PI * 1.95); g.closePath(); g.fillStyle = '#4b3526'; g.fill();
    pen.line(g, [P(0, -116), P(20, -90), P(34, -80)], '#c8772f', 9 * z); pen.dot(g, ...P(35, -79), 5 * z, '#f0c39c');
    pen.line(g, [P(26, -58), P(30, -78), P(40, -78), P(44, -58)], '#7a5a3a', 2.4 * z); pen.box(g, X + 20 * z, f - 60 * z, 32 * z, 38 * z, 3 * z, '#fdf6ea'); edge(g, '#b9976a', 1.6 * z);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.rect(X + (27 + i * 2.6) * z, f - (50 - i * 2.6) * z, (18 - i * 5.2) * z, (18 - i * 5.2) * z); edge(g, near ? HEAT : CU, 1.5 * z); }
    if (near) for (let i = 0; i < 3; i++) { const u = ((still ? .5 : m.t * 1.4) + i / 3) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(X + 36 * z, f - 41 * z, (14 + u * 44) * z, 0, TAU); edge(g, HEAT, 2.4 * z); } g.globalAlpha = 1;
    panel(cx + G * .72, blink ? '#e0402f' : '#8fc7a5');
    pen.chip(g, near ? '삐삐! 꼬리표가 떨려요' : '코일이 든 문', cx, A.y0 + (small ? 13 : 22), small ? 13 : 18, {c: near ? HEAT : C.ink, W: w});
    pen.chip(g, small ? '꼬리표' : '계산하지 않은 물건의 꼬리표', X + 36 * z, f - (small ? 8 : 12) * z, small ? 13 : 15, {c: '#8a4f22', W: w});
  };
  /* 바다를 건너는 전파 */
  const world = (g, w, h, m) => {
    const {small, A} = m, W = w - A.x0, H = h - A.y0, sea = A.y0 + H * .66, X = u => A.x0 + W * u, z = small ? .62 : 1.35, t = still ? .5 : m.t, i = still ? 0 : floor(t / 3.6) % 3;
    pen.fade(g, 0, 0, w, sea, '#cfe0f7', '#fdf3e4'); pen.fade(g, 0, sea, w, h - sea, '#5f93c9', '#3b6aa6');
    for (let j = 0; j < 7; j++) pen.line(g, Array.from({length: 25}, (_, q) => [X(j % 2 ? .1 : .3) + q * W * .026, sea + (12 + j * 17) * z + sin(q * .9 + t + j) * 2.4]), 'rgba(255,255,255,.28)', 1.6);
    pen.area(g, [[X(-.02), h], [X(-.02), sea - 34 * z], [X(.07), sea - 40 * z], [X(.14), sea - 6 * z], [X(.19), h]], '#7fa66a'); pen.area(g, [[X(1), h], [X(1), sea - 42 * z], [X(.92), sea - 34 * z], [X(.87), sea - 4 * z], [X(.83), h]], '#86ab70');
    const mast = (x, y, H) => { pen.line(g, [[x - 13 * z, y], [x, y - H], [x + 13 * z, y]], '#5b4a3a', 3 * z); for (let q = 1; q < 4; q++) pen.line(g, [[x - 13 * z * (1 - q / 4), y - H * q / 4], [x + 13 * z * (1 - q / 4), y - H * q / 4]], '#5b4a3a', 2 * z); };
    const Lx = X(.065), Ly = sea - 38 * z, Rx = X(.945), Ry = sea - 38 * z, top = 96 * z;
    mast(Lx, Ly, top); mast(Rx, Ry, top * .8);
    /* 배 */
    const sx = X(.5), sy = sea + 6 * z, sh = (x, y, k, c) => { pen.area(g, [[x - 62 * k, y - 14 * k], [x + 66 * k, y - 16 * k], [x + 52 * k, y + 8 * k], [x - 54 * k, y + 8 * k]], c); pen.box(g, x - 40 * k, y - 27 * k, 78 * k, 13 * k, 2, '#fdf6ea'); for (let q = 0; q < 4; q++) { pen.box(g, x + (-29 + q * 17) * k, y - 50 * k, 9 * k, 24 * k, 1, '#d9853b'); pen.box(g, x + (-29 + q * 17) * k, y - 50 * k, 9 * k, 6 * k, 1, '#2b3640'); } pen.line(g, [[x - 50 * k, y - 16 * k], [x - 50 * k, y - 62 * k]], '#5b4a3a', 2 * k); pen.line(g, [[x + 52 * k, y - 16 * k], [x + 52 * k, y - 62 * k]], '#5b4a3a', 2 * k); pen.line(g, [[x - 50 * k, y - 62 * k], [x + 52 * k, y - 62 * k]], '#5b4a3a', 1.2 * k); };
    if (i < 2) sh(sx, sy, z * .95, '#2b3640');
    else { const k = z * .95; pen.area(g, [[sx - 72 * k, sy - 12 * k], [sx + 78 * k, sy - 16 * k], [sx + 62 * k, sy + 8 * k], [sx - 64 * k, sy + 8 * k]], '#2f5f94'); for (let a = 0; a < 6; a++) for (let b = 0; b < 3 - (a % 2); b++) pen.box(g, sx + (-38 + a * 17) * k, sy - (24 + b * 10) * k, 16 * k, 9.4 * k, 1, ['#d2694a', '#e0ab3a', '#4f9a8a', '#7a8fb8'][(a + b * 2) % 4]); pen.box(g, sx - 66 * k, sy - 52 * k, 20 * k, 40 * k, 2, '#fdfdfd'); pen.box(g, sx - 63 * k, sy - 47 * k, 14 * k, 5 * k, 1, '#2b3640'); }
    if (i === 1) sh(X(.74), sy + 12 * z, z * .55, '#8d3b32');
    if (i === 2) { const px = X(.3), py = A.y0 + H * .2; pen.box(g, px - 9 * z, py - 8 * z, 18 * z, 16 * z, 3 * z, '#8d99a6'); for (const q of [-1, 1]) pen.box(g, px + q * 24 * z - 13 * z, py - 6 * z, 26 * z, 12 * z, 2, '#3b6cc0'); }
    const [ox, oy, dir] = i === 0 ? [Lx, Ly - top, 1] : i === 1 ? [sx + 50 * z, sy - 60 * z, 1] : [X(.3), A.y0 + H * .2 + 10 * z, 0];
    const far = i === 0 ? Rx - Lx : i === 1 ? X(.74) - sx : H * .6;
    for (let q = 0; q < 4; q++) { const u = ((still ? .4 : t * .45) + q / 4) % 1; g.globalAlpha = (1 - u) * .9; g.beginPath(); if (dir) g.arc(ox, oy, u * far, -.42, .42); else g.arc(ox, oy, u * far, PI / 2 - .75, PI / 2 + .75); edge(g, MAG, small ? 2.2 : 4); } g.globalAlpha = 1;
    veil(g, A, h, '253,252,250');
    const txt = [['1901년', small ? '대서양을 건넌 신호' : '모스 부호가 대서양을 건너요'], ['1912년', small ? '타이태닉호의 구조 요청' : '타이태닉호가 무선으로 구조를 청해요'], ['오늘', small ? '와이파이와 위성' : '와이파이, 이동 전화, 위성으로 늘 이어져요']][i];
    pen.chip(g, `${txt[0]}  ${txt[1]}`, X(.52), A.y0 + (small ? 14 : 30), small ? 13 : 19, {W: w});
    for (let q = 0; q < 3; q++) pen.dot(g, X(.5) + (q - 1) * (small ? 12 : 20), h - (small ? 9 : 20), small ? 3 : 5, q === i ? '#fff' : 'rgba(255,255,255,.4)');
  };
  /* 와이파이로는 왜 충전하지 못할까 */
  const wifi = (g, w, h, m) => {
    const {small, A, ui} = m, show = ui.wifi > 1, W = w - A.x0, f = h - (small ? 14 : 36), z = small ? .62 : 1.4, x = A.x0 + (small ? 52 : 130), y = f - 30 * z, px = w - (small ? 44 : 130), py = f - 52 * z, ox = x + 26 * z, oy = y - 40 * z;
    pen.fade(g, 0, 0, w, f, '#f0ebfa', '#fcfaff'); pen.fade(g, 0, f, w, h - f, '#e2c9a4', '#cfae80');
    for (let q = 0; q < 6; q++) { const u = ((still ? .3 : m.t * .22) + q / 6) % 1, r = u * W * .92; g.save(); g.beginPath(); g.rect(0, 0, w, f); g.clip(); g.globalAlpha = (1 - u) * .75; g.beginPath(); g.arc(ox, oy, r, 0, TAU); edge(g, '#7a5fc0', (1 - u) * (small ? 6 : 12) + 1); g.restore(); }
    if (!small) haze(g, w, A.y0 - 16, A.y0 + 40, '240,235,250'); veil(g, A, h);
    pen.box(g, x - 40 * z, y, 80 * z, 26 * z, 7 * z, '#f7f9fb'); edge(g, '#9aa5b0', 2 * z); for (const q of [-1, 1]) pen.line(g, [[x + q * 26 * z, y], [x + q * 30 * z, y - 46 * z]], '#4b5865', 6 * z); for (let i = 0; i < 4; i++) pen.dot(g, x + (-18 + i * 12) * z, y + 14 * z, 2.6 * z, '#3fae6d');
    pen.line(g, [[px - 26 * z, f], [px + 20 * z, f]], '#8d6a43', 6 * z);
    pen.box(g, px - 19 * z, py - 40 * z, 40 * z, 86 * z, 7 * z, '#2b3640'); pen.box(g, px - 16 * z, py - 35 * z, 34 * z, 74 * z, 3 * z, '#eaf1f8'); pen.box(g, px - 9 * z, py - 12 * z, 18 * z, 30 * z, 3 * z, '#cfd6dd'); pen.box(g, px - 9 * z, py + 10 * z, 18 * z, 8 * z, 3 * z, '#d0483a'); pen.box(g, px - 4 * z, py - 16 * z, 8 * z, 5 * z, 1, '#cfd6dd');
    pen.chip(g, `내보내는 전력 0.1${nb}W`, x + (small ? 16 : 0), y - (small ? 74 : 72) * z, small ? 13 : 17, {W: w});
    pen.chip(g, show ? (small ? '닿는 것은 천만분의 1' : '휴대폰에 닿는 것은 천만분의 1쯤') : '닿는 전력은?', px, py - (small ? 66 : 62) * z, small ? 13 : 17, {c: show ? HEAT : C.ink, W: w});
  };
  const cardPart = {
    k: '전지 없는 카드', nick: '전지 없는 카드',
    s: {d: 4, a: 0}, b: {d: 4, a: 0}, act: 'd', cols: '1fr 1.45fr .9fr',
    n: {
      d: {i: 1, at: [0, 0], n: '단말기까지의 거리', u: 'cm', min: 0, max: 15, step: 1, x0: 0, c: DIST},
      a: {i: 1, at: [0, 1], n: '카드를 돌린 각도', u: '도', min: 0, max: 90, step: 5, x0: 0, c: TILT},
      v: {at: [1, .5], n: '카드 코일의 전압', u: 'V', d: 1, c: VOLT, f: V, e: () => `칩은 ${M.NEED}${nb}V가 넘어야 켜져요`},
      c: {at: [2, 0], n: '카드 속의 칩', c: CHIP, plain: 1, f: s => (ON(s) ? 1 : 0), fmt: x => (x > .5 ? '켜짐' : '꺼짐'), tag: () => ''},
      r: {at: [2, 1], n: '단말기가 받은 답', c: REPLY, plain: 1, f: s => (ON(s) ? 1 : 0), fmt: x => (x > .5 ? '카드 번호' : '없음'), tag: () => ''},
    },
    l: [['d', 'v', '멀수록 약해요'], ['a', 'v', '비스듬할수록 약해요'], ['v', 'c', '충분하면 깨어나요'], ['v', 'r']],
    tick(m, e) { m.mem.ph = ((m.mem.ph || 0) + e * 2.6) % (TAU * 1000); },
    steps: [
      {
        k: '예상', h: '교통카드 속에는<br>전지가 들어 있을까요?', p: '카드를 단말기에 대면 카드가 번호를 알려 줘요. 그런데 카드를 충전한 적은 한 번도 없지요.',
        s: {d: 4, a: 0}, show: [], fix: 1, ui: {solid: 1, off: 1}, ask: ['종이처럼 얇은 전지가 있다', '전지 없이 코일과 칩만 있다', '단말기가 카드 겉의 번호를 본다'],
        a: {
          h: '코일과 작은 칩<br>둘뿐이에요', show: [], ui: {off: 1, parts: 1, solid: 0},
          p: ['카드를 비춰 보면 전지는 없어요. 가장자리를 여러 바퀴 도는 코일과 칩만 있어요.', '맞아요. 가장자리를 여러 바퀴 도는 코일과 작은 칩만 있어요.', '지갑 속에 넣은 채 대도 읽히니 겉을 보는 것은 아니에요. 속에는 코일과 칩이 있어요.'],
        },
        go: '전기는 어디서 올까요?',
      },
      {
        k: '깨우기', h: '단말기의 자기장이<br>칩을 깨워요', p: '단말기 코일은 1초에 1356만 번 뒤집히는 자기장을 만들어요. 카드가 다가오면 카드 코일에 전류가 생기고, 그 전기로 칩이 켜져요.',
        s: {d: 4, a: 0}, show: ['v', 'c'], lit: ['v', 'c'], fix: 1, ui: {lab: 1, v: 1, mute: 1},
      },
      {
        k: '대답', h: '칩이 코일을 켰다 껐다 하며<br>번호를 알려요', p: '카드 코일이 전기를 많이 쓰거나 적게 쓰면 단말기 코일의 전압도 함께 바뀌어요. 단말기는 그 크고 작음을 1과 0으로 읽어요.',
        s: {d: 4, a: 0}, show: ['v', 'c', 'r'], lit: ['v', 'c', 'r'], fix: 1, ui: {reply: 1},
      },
      {
        k: '거리', h: '10 cm를 넘으면<br>칩이 깨어나지 못해요', p: '멀어질수록 카드 코일을 지나는 자기장이 재빨리 줄어요. 그래서 옆 사람 가방 속의 카드가 함께 찍히지 않아요.',
        s: {d: 12, a: 0}, act: 'd', show: ['v', 'c', 'r'], lit: ['d', 'v', 'c'], fix: 1, ui: {lab: 1, v: 1, dim: 1},
      },
      {
        k: '방향', h: '카드를 옆으로 세우면<br>가까워도 안 읽혀요', p: '자기장이 코일을 뚫고 지나가야 전류가 생겨요. 90도로 세우면 자기장이 카드 옆을 스쳐 지나가기만 해요.',
        s: {d: 6, a: 90}, b: {d: 6, a: 0}, act: 'a', show: ['v', 'c', 'r'], lit: ['a', 'v', 'c'], fix: 1, ui: {lab: 1, v: 1},
      },
      {
        k: '센서', h: '가게의 문도<br>대답하는 코일을 찾아요', p: '물건의 꼬리표에도 코일이 들어 있어요. 문의 자기장에 꼬리표가 함께 떨리면 경보가 울려요. 금속 탐지기는 꼬리표 대신 금속에 생긴 전류를 찾아요.',
        s: {d: 4, a: 0}, b: {d: 4, a: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {gate: 1},
      },
      {
        k: '세상', h: '선이 사라지자<br>바다 건너도 이어졌어요', p: '1901년에 무선 신호가 대서양을 건넜고, 1912년에는 타이태닉호의 구조 요청을 듣고 달려온 배가 700명 남짓을 구했어요. 이제는 누구나 주머니에 무선 통신기를 넣고 다녀요.',
        s: {d: 4, a: 0}, b: {d: 4, a: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {world: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (ON(s) ? '칩이 깨어나<br>번호를 답해요' : '전기가 모자라<br>칩이 잠들어 있어요'), p: '카드를 끌어 멀리하거나 각도를 바꿔 보세요. 전압은 모형으로 셈한 값이에요.',
        s: {d: 7, a: 30}, b: {d: 4, a: 0}, ui: {lab: 1, v: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '카드가 읽히는<br>가장 먼 거리를 찾아보세요', p: '카드 코일의 전압이 3 V가 넘어야 칩이 켜져요. 각도는 0도예요.',
            s: {d: 2, a: 0}, b: {d: 2, a: 0}, act: 'd', show: ['v'], fix: ['a'], ui: {dim: 1, k: 1, mute: 1}, btn: '찍어 보기', after: {lab: 1, mute: 0},
            ok: ({s}) => s.d === 10, yes: '맞았어요. 10 cm예요', yp: '10 cm에서는 3.2 V로 겨우 켜지고 11 cm에서는 2.7 V라 꺼져요. 실제 교통카드도 10 cm 안에서 읽히도록 정해 두었어요.',
            no: ({s}) => (s.d > 10 ? '전압이 3 V가 안 돼서 칩이 꺼졌어요.' : '읽혀요. 그런데 조금 더 멀어도 읽힐까요?'),
          },
          {
            h: '카드를 알루미늄 포일로 싸면<br>어떻게 될까요?', p: '단말기에 바짝 대 볼게요.',
            s: {d: 4, a: 0}, b: {d: 4, a: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {foil: 1}, after: {foil: 2}, ask: ['더 잘 읽힌다', '읽히지 않는다', '그대로 읽힌다'], ok: 1,
            yes: '맞았어요. 읽히지 않아요', yp: '뒤집히는 자기장이 포일에 전류를 만들고, 그 전류가 자기장을 막아서 카드 코일까지 닿지 않아요. 충전 패드에 금속이 끼면 안 되는 까닭과 같아요.',
            why: ['포일은 자기장을 모아 주지 않아요. 충전 패드에 금속이 끼었을 때를 떠올려 보세요.', '', '종이나 가죽이라면 그대로 읽혀요. 포일은 전류가 흐르는 금속이에요.'],
          },
          {
            h: '와이파이로 휴대폰을<br>충전하지 못하는 까닭은?', p: '와이파이도 선 없이 휴대폰까지 닿아요.',
            s: {d: 4, a: 0}, b: {d: 4, a: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {wifi: 1}, after: {wifi: 2}, ask: ['사방으로 퍼져 닿는 에너지가 아주 적다', '와이파이는 에너지를 나르지 않는다', '휴대폰에 안테나가 없다'], ok: 0,
            yes: '맞았어요. 거의 다 다른 데로 퍼져요', yp: '신호가 아주 잘 잡힐 때도 휴대폰에 닿는 것은 천만분의 1쯤이에요. 0과 1을 알아듣기에는 넉넉하지만 전지를 채우기에는 턱없이 모자라요.',
            why: ['', '전파도 에너지를 날라요. 그 에너지가 어디로 퍼지는지 그림을 보세요.', '안테나가 있으니 와이파이를 쓸 수 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = place(m); return [{id: 'd', x: G.x + far(m.s) * G.z, y: G.y, r: 44}]; },
    pull(m, id, x) { const G = place(m); m.set({d: clamp(round((x - G.x) / G.z - 2.4), 0, 15)}, 'd'); },
    draw(g, w, h, m) { const u = m.ui; (u.gate ? gate : u.world ? world : u.wifi ? wifi : scene2)(g, w, h, m); },
  };
  Flow.add('P26-01', {parts: [pads, cardPart]});
})();
