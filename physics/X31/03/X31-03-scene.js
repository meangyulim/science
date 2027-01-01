/* X31-03 클라페롱 식: ① 끓는점(증기압, 거품, 두 자유 에너지의 높이, 산과 압력솥) ② 얼음의 녹는점(부피가 줄며 녹는다, 얼음 밑 호수, 스케이트, 이산화 탄소).
   김은 이상 기체로, 증발열과 녹는열은 온도에 따라 그대로라고 보고 셈한다. 분자와 거품의 크기 · 빠르기는 보기 좋게 바꿨다. 계산은 X31-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X31_03;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math;
  const PRS = C.green, TMP = C.orange, TMPT = C.orangeT, VOL = C.blue, VAP = C.plum, SAME = C.red, NUM = '#5d6b78', WAT = '#2f7fb8', ICE = '#3b8fb5', BG = '250,249,248';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(70,50,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const veil = (g, x0, h, c = BG) => {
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
  const rnd = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 5.3) * 43758.5453; return v - floor(v); };
  const tri = u => abs(2 * (u - floor(u)) - 1);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, q) => { const A = hex(a), B = hex(b); q = clamp(q, 0, 1); return `rgb(${A.map((v, i) => round(mix(v, B[i], q))).join()})`; };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 14), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const spot = (g, x, y, r, a) => pen.dot(g, x, y, r, `rgba(232,100,30,${clamp(a, 0, 1)})`);

  const axes = (g, m, R, o) => {
    const {small} = m, px = small ? 13 : 15, l = R.x + (small ? 26 : 46) + (o.pad ? 13 : 0), r = R.x + R.w - (small ? 12 : 26), t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36), X = v => l + (r - l) * (v - (o.x0 || 0)) / (o.x1 - (o.x0 || 0)), Y = v => b - (b - t) * (v - (o.y0 || 0)) / (o.y1 - (o.y0 || 0)); card(g, R.x, R.y, R.w, R.h); pen.text(g, o.ny, R.x + (small ? 7 : 14), R.y + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600, c: o.cy});
    for (const v of o.ty || []) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#eceff2', 1.2); pen.text(g, num(v, o.dy || 0), l - (small ? 3 : 7), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } (o.tx || []).forEach((v, i, A) => pen.text(g, `${num(v, o.dx || 0)}${i === A.length - 1 ? o.ux : ''}`, X(v) - (i === A.length - 1 ? (small ? 5 : 8) : 0), b + (small ? 10 : 17), px, {halo: 0, c: C.soft})); pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', 1.6); return {X, Y, l, r, t, b, px};
  };
  const curve = (f, a, b, n = 50) => Array.from({length: n + 1}, (_, i) => { const v = a + (b - a) * i / n; return f(v); });
  /* ══ 1. 끓는점 ══ */
  const LIQ = ['#8fc3ea', '#d3b9e6'];
  const thermo = (g, x, yb, H, t, k, lo, hi, mark) => { pen.box(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#fff'); frame(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#9fb0bd', 1.3); const u = clamp((t - lo) / (hi - lo), .03, 1); pen.box(g, x - 2.6 * k, yb - H * u, 5.2 * k, H * u, 2, '#d23f31'); pen.dot(g, x, yb, 8.5 * k, '#fff'); pen.dot(g, x, yb, 7.5 * k, '#d23f31'); if (mark != null) { const y = yb - H * (mark - lo) / (hi - lo); pen.line(g, [[x - 9 * k, y], [x + 9 * k, y]], SAME, 2.4); } };
  const wisp = (g, x, y, s, t, a) => { if (a < .02) return; for (let i = 0; i < 7; i++) { const q = still ? (i + .5) / 7 : (t * .42 + i / 7) % 1; pen.dot(g, x + (i % 3 - 1) * s * .42 + sin(q * 6 + i * 2) * s * .14, y - q * s * 1.15, s * (.1 + .16 * q), `rgba(214,222,232,${.8 * a * sin(PI * min(1, q * 1.05))})`); } };
  /* 속이 보이는 냄비와 불. q 는 끓는 정도 */
  const pot = (g, x, yb, s, o) => {
    const {t, q = 0} = o, H = s * 1.05, y0 = yb - H, k = s / 60, yw = yb - H * .72; if (o.fire !== 0) { pen.box(g, x - s * .6, yb + s * .3, s * 1.2, s * .12, 3, '#4b5661'); for (let i = 0; i < 5; i++) { const X = x + (i - 2) * s * .24, f = s * (.24 + (still ? 0 : .04 * sin(t * 13 + i * 2))); pen.area(g, [[X - s * .08, yb + s * .3], [X, yb + s * .3 - f], [X + s * .08, yb + s * .3]], '#4f9ae8'); } for (const e of [-1, 1]) pen.line(g, [[x + e * s * .78, yb + s * .42], [x + e * s * .62, yb + 2 * k]], '#59656f', 5 * k); }
    wisp(g, x, o.lid ? y0 - s * .34 : yw - s * .05, s * (o.lid ? .5 : 1), t, q);
    pen.box(g, x - s, y0, s * 2, H, 10 * k, '#8d99a5'); pen.box(g, x - s + 6 * k, y0, s * 2 - 12 * k, H - 6 * k, 7 * k, '#eef2f6'); pen.box(g, x - s + 6 * k, yw, s * 2 - 12 * k, yb - 6 * k - yw, 6 * k, LIQ[o.k || 0]); for (const e of [-1, 1]) pen.box(g, x + e * s * 1.16 - s * .18, y0 + H * .2, s * .36, 9 * k, 4 * k, '#59656f');
    if (q > .02) for (let i = 0; i < 12; i++) { const u = still ? rnd(i, 1) : (t * (.7 + .4 * rnd(i, 2)) + rnd(i, 1)) % 1, X = x + (rnd(i, 3) - .5) * s * 1.7, r = s * (.03 + .065 * u); g.beginPath(); g.arc(X, mix(yb - 12 * k, yw + r * .4, u), r, 0, 7); g.fillStyle = `rgba(255,255,255,${.75 * q})`; g.fill(); g.strokeStyle = `rgba(60,120,170,${.7 * q})`; g.lineWidth = 1; g.stroke(); }
    if (o.lid) { pen.box(g, x - s * 1.04, y0 - s * .12, s * 2.08, s * .16, 5 * k, '#6f7c88'); pen.box(g, x - s * .8, y0 - s * .24, s * 1.6, s * .14, 6 * k, '#8d99a5'); pen.box(g, x - s * .07, y0 - s * .36, s * .14, s * .14, 2, '#59656f'); }
  };
  /* 뒤쪽 경치: 0 바닷가, 1 에베레스트, 2 한라산, 3 부엌 */
  const land = (g, x, y, w, h, k) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); const yf = y + h * .84, P = L => L.map(([a, b]) => [x + w * a, y + h * b]);
    if (k === 0) { pen.fade(g, x, y, w, h, '#cfe6f8', '#f2f8fc'); pen.fade(g, x, y + h * .56, w, h * .3, '#5f9fce', '#86bade'); pen.fade(g, x, yf, w, h * .2, '#ecd9ae', '#dcc28c'); }
    else if (k === 1) { pen.fade(g, x, y, w, h, '#5f86bb', '#c6d9ec'); pen.area(g, P([[0, .7], [.16, .42], [.3, .56], [.52, .16], [.7, .44], [.82, .34], [1, .6], [1, 1], [0, 1]]), '#7d8ea3'); pen.area(g, P([[.52, .16], [.62, .31], [.56, .36], [.5, .3], [.44, .36], [.42, .33]]), '#fff'); pen.area(g, P([[.16, .42], [.21, .47], [.15, .52], [.11, .5]]), '#fff'); pen.area(g, P([[.82, .34], [.89, .43], [.81, .46], [.76, .4]]), '#fff'); pen.fade(g, x, yf, w, h * .2, '#f4f8fc', '#d5e2ee'); }
    else if (k === 2) { pen.fade(g, x, y, w, h, '#c3def3', '#eff6fb'); pen.area(g, P([[0, .74], [.2, .58], [.4, .4], [.47, .42], [.55, .42], [.61, .39], [.8, .56], [1, .72], [1, 1], [0, 1]]), '#7ca07a'); pen.area(g, P([[.4, .4], [.47, .42], [.55, .42], [.61, .39], [.7, .47], [.3, .49]]), '#5f8163'); pen.fade(g, x, yf, w, h * .2, '#b8c79a', '#9db07e'); }
    else { pen.fade(g, x, y, w, h, '#f6eee4', '#fbf6ee'); g.strokeStyle = 'rgba(200,178,150,.35)'; g.lineWidth = 1.2; for (let i = 1; i < 8; i++) { const a = y + h * .84 * i / 6; if (a < yf) { g.beginPath(); g.moveTo(x, a); g.lineTo(x + w, a); g.stroke(); } const b = x + w * i / 8; g.beginPath(); g.moveTo(b, y); g.lineTo(b, yf); g.stroke(); } pen.fade(g, x, yf, w, h * .2, '#c9a77c', '#b28e62'); }
    g.restore(); return yf;
  };
  const dial = (g, x, y, r, q, u) => { pen.dot(g, x, y, r + r * .16, '#5f7183'); pen.dot(g, x, y, r, '#fff'); for (let i = 0; i < 9; i++) { const a = PI * (.8 + 1.4 * i / 8); pen.line(g, [[x + r * .74 * cos(a), y + r * .74 * sin(a)], [x + r * .9 * cos(a), y + r * .9 * sin(a)]], '#5d6b78', max(1, r * .05)); } const a = PI * (.8 + 1.4 * clamp(q, 0, 1)); pen.line(g, [[x - r * .16 * cos(a), y - r * .16 * sin(a)], [x + r * .7 * cos(a), y + r * .7 * sin(a)]], SAME, max(2, r * .09)); pen.dot(g, x, y, r * .12, SAME); if (u) pen.text(g, u, x, y + r * .56, max(13, r * .3), {halo: 0, c: C.soft, w: 600}); };
  const back = (g, w, h, m, yf) => { pen.fade(g, 0, 0, w, h, '#eef2f6', '#fbf9f6'); if (yf) { pen.fade(g, 0, yf, w, h - yf, '#dcc09b', '#cbab83'); g.fillStyle = '#eedcc0'; g.fillRect(0, yf, w, m.small ? 3 : 6); } };
  /* 예상: 바닷가와 에베레스트 */
  const camps = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), gap = small ? 8 : 16, W = (Z.W - gap) / 2, q = still ? 6 : t % 8.6, heat = clamp(20 + (q - .6) * 25, 20, 100) * (q > 8 ? 1 - (q - 8) / .6 : 1) + (q > 8 ? 20 * (q - 8) / .6 : 0), px = small ? 13 : 18; back(g, w, h, m, 0);
    for (const i of [0, 1]) {
      const x = Z.x0 + i * (W + gap), yf = land(g, x, Z.y0, W, Z.H, i), Tb = i ? M.boil(M.air(8849)) : 100, T = on ? min(heat, Tb) : i ? 20 : 100, boil = on ? clamp((heat - Tb) / 4 + (Tb === 100 ? (heat > 99.9 ? 1 : 0) : 0), 0, 1) : i ? 0 : 1, s = min(W * .23, Z.H * .15), yb = yf - s * .42; if (!still) for (let e = 0; e < 16; e++) { const u = (t * (i ? .3 : .12) + rnd(e, 41)) % 1; if (i) pen.dot(g, x + 4 + (W - 8) * ((rnd(e, 42) + u * .35) % 1), mix(Z.y0 + 6, yf, u), small ? 1.4 : 2.6, 'rgba(255,255,255,.85)'); else pen.line(g, [[x + 6 + (W - 40) * ((rnd(e, 42) + u) % 1), mix(Z.y0 + Z.H * .6, yf - 8, (e % 5) / 4.5)], [x + 6 + (W - 40) * ((rnd(e, 42) + u) % 1) + (small ? 9 : 20), mix(Z.y0 + Z.H * .6, yf - 8, (e % 5) / 4.5)]], 'rgba(255,255,255,.5)', 1.6); } for (let e = 0; e < 8; e++) { const u = still ? .5 : (t * .9 + rnd(e, 43)) % 1; spot(g, x + W * .4 + (rnd(e, 44) - .5) * s * 1.5, yb + s * (.3 - .42 * u), small ? 2 : 3.8, .9 * sin(PI * u)); } pot(g, x + W * .4, yb, s, {t, q: boil}); thermo(g, x + W * .82, yf - (small ? 10 : 20), Z.H * .42, T, small ? 1 : 1.9, 0, 110);
      pen.chip(g, `${i ? '에베레스트' : '바닷가'}${small ? '' : i ? ' 0.33기압' : ' 1기압'}`, x + W / 2, Z.y0 + (small ? 16 : 30), px, {W: w}); if (small) pen.chip(g, i ? '0.33기압' : '1기압', x + W / 2, Z.y0 + 43, 13, {c: PRS, W: w}); const ty = yf - Z.H * .42 - (small ? 26 : 50); pen.chip(g, on || !i ? `${num(T)} ℃` : '? ℃', x + W * (small ? .78 : .82), ty + (small ? 4 : 0), small ? 15 : 24, {c: on && i && boil > .5 ? SAME : TMPT, W: w}); if (on && boil > .5) pen.chip(g, '끓어요', x + W * .4, yb - s * 2.15, px, {c: VAP, W: w});
    } veil(g, m.A.x0, h);
  };
  /* 막힌 병 속의 증기압 */
  const HOT = [[0, 70], [1.1, 70], [4.2, 100], [6.8, 100], [8.4, 70]];
  const PT = (g, m, R, o = {}) => axes(g, m, R, {x0: 40, x1: 130, y1: 2.4, ny: '압력 (기압)', cy: PRS, ty: [1, 2], tx: [40, 60, 80, 100, 120], ux: ' ℃', ...o});
  const sealed = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), T = still ? 100 : key(t, HOT), P = M.vap(T), lw = small ? Z.W * .46 : Z.W * .42, yf = Z.y1 - (small ? 6 : 18); back(g, w, h, m, yf); const x = Z.x0 + (small ? 4 : 14), W = lw - (small ? 16 : 40), y = Z.y0 + Z.H * (small ? .2 : .16), yb = yf - Z.H * (small ? .1 : .11), H = yb - y, yw = y + H * .66, th = small ? 4 : 8, hot = (T - 70) / 30;
    pen.box(g, x + W * .1, yf - Z.H * .05, W * .8, Z.H * .05, 3, '#4b5661'); pen.box(g, x + W * .13, yf - Z.H * .06, W * .74, small ? 4 : 7, 2, blend('#8d6a5c', '#ff5a2a', still ? 1 : clamp(hot * 1.3, 0, 1))); for (let i = 0; i < 12; i++) { const p = still ? .5 : (t * .9 + rnd(i, 6)) % 1; spot(g, x + W * (.15 + .7 * rnd(i, 7)), mix(yf - Z.H * .06, yb + th, p), small ? 2.2 : 4.2, hot * .9 * sin(PI * p)); }
    pen.box(g, x - th, y - th, W + th * 2, H + th * 2, small ? 8 : 14, '#93a5b5'); pen.box(g, x, y, W, H, small ? 5 : 9, '#f7fafd'); pen.box(g, x, yw, W, yb - yw, small ? 5 : 9, LIQ[0]); g.fillStyle = LIQ[0]; g.fillRect(x, yw, W, (yb - yw) / 2);
    const r = small ? 3 : 6, n = 34; for (let i = 0; i < 26; i++) { const X = x + r * 1.4 + (W - r * 2.8) * ((i * .618 + .1) % 1), Y = yw + r * 1.5 + (yb - yw - r * 3) * ((i * .3247 + .2) % 1); pen.dot(g, X + (still ? 0 : sin(t * 3 + i * 2) * r * .5), Y + (still ? 0 : sin(t * 3.4 + i * 3) * r * .4), r, '#4a8fc7'); }
    for (let i = 0; i < n; i++) { const on = clamp(P * n - i, 0, 1); if (on < .02) continue; const u = still ? .2 + .6 * rnd(i, 11) : (t * (.26 + .2 * rnd(i, 12)) + rnd(i, 11)) % 1, H0 = (yw - y - r * 2) * (.55 + .45 * rnd(i, 13)), X = x + r * 1.4 + (W - r * 2.8) * tri(rnd(i, 14) + u * .5 * (rnd(i, 15) - .5)), Y = yw - r * .6 - H0 * (1 - abs(2 * u - 1)); g.globalAlpha = on; pen.dot(g, X, Y, r, VAP); pen.dot(g, X - r * .3, Y - r * .3, r * .34, 'rgba(255,255,255,.75)'); g.globalAlpha = 1; }
    const gx = x + W * .5, gy = y - (small ? 22 : 44); pen.line(g, [[gx, gy], [gx, y]], '#5f7183', small ? 4 : 7); dial(g, gx, gy, small ? 15 : 32, P * .72); pen.chip(g, `${num(T)} ℃`, x + W / 2, yw + (yb - yw) * .5, small ? 14 : 20, {c: TMPT, W: w});
    const G = PT(g, m, {x: Z.x0 + lw, y: Z.y0, w: Z.W - lw, h: Z.H}, {x0: 50, x1: 110, y1: 1.45, ty: [.5, 1], dy: 1, tx: small ? [60, 80, 100] : [60, 70, 80, 90, 100], ny: '증기압 (기압)'}); pen.line(g, curve(v => [G.X(v), G.Y(M.vap(v))], 50, 109), 'rgba(135,70,150,.3)', small ? 2 : 3, [6, 5]); pen.line(g, curve(v => [G.X(v), G.Y(M.vap(v))], 70, max(70.01, T)), VAP, small ? 3.2 : 5.5); pen.dot(g, G.X(T), G.Y(P), small ? 6 : 10, '#fff'); pen.dot(g, G.X(T), G.Y(P), small ? 4.6 : 8, VAP); pen.chip(g, `${num(P, 2)}기압`, max(G.X(T) - (small ? 7 : 14), G.l + (small ? 68 : 110)), G.Y(P) - (small ? 23 : 34), small ? 14 : 20, {al: 'right', c: VAP, W: w}); veil(g, m.A.x0, h);
  };
  /* 거품 안팎의 압력 */
  const BT = [[0, 90], [.8, 90], [3.4, 100], [7.4, 100], [8.4, 90]], BR = [[0, .3], [.8, .3], [3.4, .46], [5, 1], [7.2, 1], [7.4, 1], [8.4, .3]];
  const bubble = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), c = still ? 6 : t % 8.4, T = key(c, BT), P = M.vap(T), yw = Z.y0 + Z.H * .17, yf = Z.y1 - (small ? 8 : 20), px = small ? 13 : 18; back(g, w, h, m, 0); pen.box(g, Z.x0 - 4, yw - Z.H * .1, Z.W + 8, yf - yw + Z.H * .1 + 4, 12, '#93a5b5'); pen.box(g, Z.x0 + 3, yw - Z.H * .11, Z.W - 6, yf - yw + Z.H * .1 + 1, 9, '#f7fafd'); pen.fade(g, Z.x0 + 3, yw, Z.W - 6, yf - yw - 3, '#a9d3f0', '#86bde6');
    const R = min(Z.W * .17, (yf - yw) * .245), wob = still ? 0 : .02 * sin(t * 7), r = R * (key(c, BR) + (T < 99.5 ? .05 * sin(t * 6) : wob)), cx = Z.x0 + Z.W * .5, cy = yw + (yf - yw) * .5, La = R * .62; for (let i = 0; i < 9; i++) { const u = still ? rnd(i, 1) : (t * .35 + rnd(i, 1)) % 1, X = Z.x0 + Z.W * (i % 2 ? .05 + .14 * rnd(i, 3) : .81 + .14 * rnd(i, 3)), full = T > 99.5; pen.dot(g, X, mix(yf - 8, full ? yw + 6 : mix(yf, yw, .35), u), (small ? 3 : 6) * (full ? .5 + u : 1 - u), 'rgba(255,255,255,.7)'); }
    pen.dot(g, cx, cy, r, 'rgba(255,255,255,.94)'); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#5b93bd'; g.lineWidth = small ? 1.8 : 3; g.stroke(); const nm = round(14 * clamp(r / R, .25, 1)); for (let i = 0; i < nm; i++) { const a = i * 2.4 + (still ? 0 : t * (.5 + .5 * rnd(i, 5)) * (i % 2 ? 1 : -1)), q = r * .74 * sqrt(tri(rnd(i, 4) + (still ? 0 : t * .21))); pen.dot(g, cx + q * cos(a), cy + q * sin(a), small ? 2.2 : 4.4, VAP); }
    for (let i = 0; i < 8; i++) { const a = PI / 4 * i + PI / 8, k = cos(a), l = sin(a), o = r + (small ? 3 : 6); pen.arrow(g, cx + k * (o + La), cy + l * (o + La), cx + k * o, cy + l * o, PRS, small ? 3.4 : 6.5); } for (let i = 0; i < 4; i++) { const a = PI / 2 * i, k = cos(a), l = sin(a), o = r + (small ? 3 : 6); pen.arrow(g, cx + k * o, cy + l * o, cx + k * (o + La * P), cy + l * (o + La * P), VAP, small ? 4 : 8); }
    pen.chip(g, `물 ${num(T)} ℃`, Z.x0 + Z.W * .5, yw - (small ? 8 : 16), px + 1, {c: TMPT, W: w}); const yy = yf - (small ? 16 : 32); pen.chip(g, `김 ${num(P, 2)}기압`, Z.x0 + (small ? 6 : 16), yy, px, {al: 'left', c: VAP, W: w}); pen.chip(g, `${small ? '' : '바깥 '}공기 1기압`, Z.x1 - (small ? 6 : 16), yy, px, {al: 'right', c: PRS, W: w}); veil(g, m.A.x0, h);
  };
  /* 두 승강대: 물질 1 kg 의 자유 에너지 G 를 높이로 나타낸다. L = {names, icons, a, b 높이(−1~1)} */
  const lifts = (g, m, R, o) => {
    const {small} = m, px = small ? 13 : 17, k = R.h * .3, y0 = R.y + R.h * (o.base || .5); card(g, R.x, R.y, R.w, R.h); pen.line(g, [[R.x + 10, y0], [R.x + R.w - 10, y0]], '#aab7c2', 1.6, [6, 6]); if (!small) pen.text(g, 'G가 높음', R.x + 14, R.y + 22, 14, {al: 'left', halo: 0, c: C.soft});
    o.L.forEach(([nm, c, v, icon], i) => { const cx = R.x + R.w * (i ? .74 : .27), W = R.w * .3, y = y0 - v * k; for (const e of [-1, 1]) pen.line(g, [[cx + e * W * .5, R.y + 10], [cx + e * W * .5, R.y + R.h - 10]], '#dfe5ea', small ? 3 : 6); icon(cx, y, min(W * .34, R.h * .13)); pen.box(g, cx - W * .5 - (small ? 2 : 4), y, W + (small ? 4 : 8), small ? 7 : 13, 3, c); pen.text(g, nm, cx, y + (small ? 18 : 32), px, {w: 600, c}); });
    if (o.gap && abs(o.L[1][2] - o.L[0][2]) > .25) { const x = R.x + R.w * .505, a = y0 - o.L[0][2] * k, b = y0 - o.L[1][2] * k; pen.span(g, x, a, x, b, SAME, small ? 2 : 3.4, small ? 4 : 7); pen.text(g, o.gap, x, (a + b) / 2, small ? 14 : 21, {w: 600, c: SAME}); }
  };
  const LT = [[0, 0], [1, 0], [2.7, 1], [4, 1], [5.8, 1], [8, 1], [8.8, 0]], LP = [[0, 0], [4.1, 0], [5.8, 1], [8, 1], [8.8, 0]];
  const edge = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), c = still ? 3.4 : t % 8.8, a = key(c, LT), b = key(c, LP), d = -a + b, hh = small ? 34 : 74, hb = small ? 0 : 30, px = small ? 14 : 20, mv = (c > 1 && c < 2.7) ? 1 : (c > 4.1 && c < 5.8) ? 2 : 0; back(g, w, h, m, 0);
    const beaker = (x, y, s) => { pen.box(g, x - s * .62, y - s * 1.3, s * 1.24, s * 1.3, 4, '#c3d0da'); pen.box(g, x - s * .54, y - s * 1.3, s * 1.08, s * 1.22, 3, '#f7fafd'); pen.box(g, x - s * .54, y - s * .86, s * 1.08, s * .78, 3, LIQ[0]); }, cloud = (x, y, s) => { for (const [X, Y, r] of [[-.62, -.5, .46], [0, -.78, .62], [.62, -.5, .46], [0, -.4, .4]]) pen.dot(g, x + X * s, y + Y * s, r * s, '#d9cfe8'); for (let i = 0; i < 6; i++) pen.dot(g, x + sin(i * 2.3 + (still ? 0 : t * 1.3)) * s * .8, y - s * (.55 + .3 * sin(i * 1.7 + (still ? 0 : t * 1.7))), s * .09, VAP); };
    lifts(g, m, {x: Z.x0, y: Z.y0 + hh, w: Z.W, h: Z.H - hh - hb}, {L: [['물 1 kg', WAT, 0, beaker], ['김 1 kg', VAP, d, cloud]], gap: '6.05 kJ'}); const yc = Z.y0 + hh / 2 - (small ? 3 : 8), on = (v, s, x, k) => pen.chip(g, s, x, yc, px + (mv === k ? 1 : 0), {c: v, W: w}); on(TMPT, `${num(100 + a, 1)} ℃`, Z.x0 + Z.W * .27, 1); on(PRS, `${num(M.ATM + 3.56 * b, 1)} kPa`, Z.x0 + Z.W * .74, 2);
    pen.text(g, c < 1 || c > 8.4 ? '높이가 같아요' : c < 2.7 ? (small ? '데우기' : '1 ℃ 데우기') : c < 4.1 ? '김이 낮아요' : c < 5.8 ? (small ? '누르기' : '3.6 kPa 누르기') : '다시 같아요', Z.x0 + Z.W * .505, yc, small ? 14 : 20, {w: 600, c: mv === 1 ? TMPT : mv === 2 ? PRS : C.ink}); if (!small) pen.text(g, '물의 높이를 기준으로 그렸어요', Z.x0 + Z.W / 2, Z.y1 - 8, 14, {al: 'center', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 작은 삼각형을 이어 곡선으로 */
  const stairs = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), c = still ? 8 : t % 9, n = 13, u = clamp((c - .6) / .4, 0, n), px = small ? 13 : 17; back(g, w, h, m, 0); const G = PT(g, m, {x: Z.x0, y: Z.y0, w: Z.W, h: Z.H}, {x0: 55, x1: 130, tx: [60, 80, 100, 120], y1: 2.5}); pen.line(g, curve(v => [G.X(v), G.Y(M.vap(v))], 55, 127), 'rgba(135,70,150,.16)', small ? 5 : 9);
    for (let i = 0; i < Math.ceil(u); i++) { const q = clamp(u - i, 0, 1), a = 60 + 5 * i, b = a + 5 * q, pa = M.vap(a), pb = mix(pa, M.vap(a + 5), q), cur = i === Math.ceil(u) - 1; pen.area(g, [[G.X(a), G.Y(pa)], [G.X(b), G.Y(pa)], [G.X(b), G.Y(pb)]], cur ? 'rgba(232,140,60,.55)' : 'rgba(232,140,60,.2)'); pen.line(g, [[G.X(a), G.Y(pa)], [G.X(b), G.Y(pa)]], TMP, small ? 1.6 : 2.6); pen.line(g, [[G.X(b), G.Y(pa)], [G.X(b), G.Y(pb)]], PRS, small ? 1.8 : 3); pen.line(g, [[G.X(a), G.Y(pa)], [G.X(b), G.Y(pb)]], VAP, small ? 2.8 : 5); }
    const i = clamp(Math.ceil(u) - 1, 0, n - 1), a = 60 + 5 * i, d = (M.vap(a + 5) - M.vap(a)) * M.ATM / 5; pen.dot(g, G.X(100), G.Y(1), small ? 4 : 7, '#fff'); pen.dot(g, G.X(100), G.Y(1), small ? 3 : 5.4, SAME); pen.chip(g, `${num(a)} ℃ 근처`, G.l + (small ? 12 : 30), G.t + (small ? 10 : 24), small ? 14 : 20, {al: 'left', c: TMPT, W: w}); pen.chip(g, `1 ℃마다 ${num(d, 1)} kPa`, G.l + (small ? 12 : 30), G.t + (small ? 38 : 70), small ? 14 : 20, {al: 'left', c: VAP, W: w}); veil(g, m.A.x0, h);
  };
  /* 곡선 위의 네 곳 */
  const SPOT = [[M.air(8849), '에베레스트', 1], [M.air(1947), '한라산', 2], [1, '바닷가', 0], [2, '압력솥', 3]];
  const split = m => { const {small} = m, Z = zone(m), a = small ? Z.H * .42 : Z.W * .36; return {Z, V: small ? {x: Z.x0, y: Z.y0, w: Z.W, h: a - 7} : {x: Z.x1 - a, y: Z.y0, w: a, h: Z.H}, R: small ? {x: Z.x0, y: Z.y0 + a, w: Z.W, h: Z.H - a} : {x: Z.x0, y: Z.y0, w: Z.W - a - 14, h: Z.H}}; };
  const stove = (g, m, V, kind, T, P, o) => { const {small, t} = m, yf = land(g, V.x, V.y, V.w, V.h, kind), s = small ? V.h * .29 : min(V.w * .2, V.h * .15), cx = V.x + V.w * (small ? .36 : .42); pot(g, cx, yf - s * .42, s, {t, q: o.q ?? 1, lid: P > 1.05, k: o.k}); thermo(g, V.x + V.w * (small ? .62 : .84), yf - (small ? 9 : 20), V.h * (small ? .6 : .42), T, small ? 1 : 1.9, 30, 130); pen.chip(g, `${num(T)} ℃`, small ? V.x + V.w * .82 : V.x + V.w * .78, small ? V.y + V.h * .66 : yf - V.h * .42 - 46, small ? 17 : 26, {c: TMPT, W: m.w}); pen.chip(g, `${num(P, o.n ? (P % 1 ? 2 : 0) : 1)}기압`, small ? V.x + V.w * .82 : V.x + V.w * .5, small ? V.y + V.h * .3 : V.y + 74, small ? 14 : 20, {c: PRS, W: m.w}); if (o.n) pen.chip(g, o.n, small ? V.x + 44 : V.x + V.w * .5, V.y + (small ? 17 : 32), small ? 13 : 20, {W: m.w}); };
  const places = (g, w, h, m) => {
    const {small, t} = m, S = split(m), c = still ? 0 : (t / 2.1) % 4, i = floor(c), q = ease((c - i - .74) / .26), A = SPOT[i], B = SPOT[(i + 1) % 4], Ta = M.boil(A[0]), Tb = M.boil(B[0]), T = mix(Ta, Tb, q), N = q > .5 ? B : A; back(g, w, h, m, 0); const G = PT(g, m, S.R); pen.line(g, curve(v => [G.X(v), G.Y(M.vap(v))], 40, 125), VAP, small ? 3 : 5);
    for (const [P, nm] of SPOT) { const X = G.X(M.boil(P)), Y = G.Y(P), on = N[1] === nm; pen.line(g, [[G.l, Y], [X, Y], [X, G.b]], on ? 'rgba(31,127,76,.75)' : 'rgba(120,135,148,.3)', on ? (small ? 1.8 : 3) : 1.2, [5, 4]); pen.dot(g, X, Y, small ? 3.4 : 6, on ? SAME : '#8b97a2'); if (!small || on) pen.text(g, nm, X - (small ? 7 : 13), Y - (small ? 9 : 17), G.px + (on && !small ? 2 : 0), {al: 'right', w: 600, c: on ? SAME : C.soft}); } const X = G.X(T), Y = G.Y(M.vap(T)); pen.dot(g, X, Y, small ? 6 : 10, '#fff'); pen.dot(g, X, Y, small ? 4.6 : 8, SAME); stove(g, m, S.V, N[2], q > 0 && q < 1 ? T : M.boil(N[0]), N[0], {n: N[1]}); veil(g, m.A.x0, h);
  };
  const free3 = (g, w, h, m) => {
    const {small, s} = m, S = split(m), T = M.boil(s.P, s.k); back(g, w, h, m, 0); const G = PT(g, m, S.R); for (const k of [1 - s.k, s.k]) { pen.line(g, curve(v => [G.X(v), G.Y(M.vap(v, k))], 40, M.boil(2.36, k)), k === s.k ? VAP : 'rgba(120,135,148,.45)', k === s.k ? (small ? 3 : 5) : (small ? 1.8 : 3)); } const X = G.X(T), Y = G.Y(s.P); pen.line(g, [[G.l, Y], [X, Y], [X, G.b]], 'rgba(31,127,76,.75)', small ? 1.8 : 3, [5, 4]); pen.text(g, '에탄올', G.X(M.boil(1.7, 1)) - (small ? 6 : 12), G.Y(1.7), G.px, {al: 'right', w: 600, c: s.k ? VAP : C.soft}); pen.text(g, '물', G.X(M.boil(.62, 0)) + (small ? 9 : 18), G.Y(.62), G.px, {al: 'left', w: 600, c: s.k ? C.soft : VAP});
    stove(g, m, S.V, 3, T, s.P, {k: s.k}); for (const K of boilp.knobs(m)) pen.knob(g, K.x, K.y, PRS, 'y', m.hot === 'P' || m.hold === 'P', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제 1: 산을 오르며 */
  const hike = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), q = still ? 1 : key(t, on ? [[0, 0], [.7, 0], [4.2, 1], [7, 1], [8.2, 0]] : [[0, 0], [1, 0], [2.8, 1], [5.2, 1], [6.6, 0]]), H = on ? 300 * q : 100 * q, px = small ? 13 : 18, X = v => Z.x0 + Z.W * (.08 + .56 * v / 300), Y = v => Z.y1 - Z.H * (.12 + .5 * v / 300); pen.fade(g, 0, 0, w, h, '#cfe4f5', '#f6faf9'); const yr = Y(0); pen.area(g, [[0, h], [0, yr + 6], [X(0), yr], [X(300), Y(300)], [X(330), Y(306)], [w, Y(240)], [w, h]], '#8fae86'); pen.line(g, [[0, yr + 6], [X(0), yr], [X(300), Y(300)], [X(330), Y(306)], [w, Y(240)]], '#64875f', small ? 2.4 : 4);
    for (const v of [0, 100, 200, 300]) { pen.dot(g, X(v), Y(v), small ? 3 : 5, '#fff'); pen.text(g, v ? `${v} m` : '0 m', X(v) + (small ? 6 : 12), Y(v) + (small ? 14 : 26), px, {al: 'left', w: 600, halo: 'rgba(255,255,255,.75)', c: '#33502f'}); }
    const x = X(H), y = Y(H), k = small ? .62 : 1.2, st = still || q === 0 || q === 1 ? 0 : sin(t * 9); pen.line(g, [[x, y - 18 * k], [x + 7 * k * st, y]], '#374657', 4.4 * k); pen.line(g, [[x, y - 18 * k], [x - 7 * k * st, y]], '#26323f', 4.4 * k); pen.box(g, x - 13 * k, y - 38 * k, 9 * k, 18 * k, 4 * k, '#3a7d54'); pen.box(g, x - 6 * k, y - 39 * k, 12 * k, 23 * k, 5 * k, '#c9574a'); pen.dot(g, x, y - 45 * k, 6.6 * k, '#f0c9a4'); pen.box(g, x - 7 * k, y - 52 * k, 14 * k, 5 * k, 3 * k, '#c9574a');
    const dx = Z.x1 - Z.W * .15, r = small ? 24 : 46, dy = Z.y0 + r + (small ? 34 : 62); dial(g, dx, dy, r, .7 - .0012 * H, ''); pen.chip(g, `${num(M.ATM - .012 * H, 1)} kPa`, dx - (small ? 4 : 0), Z.y0 + (small ? 14 : 26), px, {c: PRS, W: w}); if (on) pen.chip(g, `끓는 온도 ${num(100 - .012 * H / 3.6, 1)} ℃`, Z.x0 + Z.W * .3, Z.y0 + (small ? 14 : 28), small ? 15 : 24, {c: TMPT, W: w}); veil(g, m.A.x0, h, '230,239,246');
  };
  /* 문제 2: 압력솥의 추 */
  const cooker = (g, w, h, m, on) => {
    const {small, s, ui, t} = m, Z = zone(m), go = on || ui.wait === 0, P = on ? 1.4 : s.P, u = on || still ? 1 : go ? ease(t / 1.4) : 0, Tb = M.boil(P), T = go ? mix(60, Tb, u) : 60, yf = (back(g, w, h, m, 0), land(g, Z.x0, Z.y0, Z.W, Z.H, 3)), S = min(Z.W * .2, Z.H * .25), cx = Z.x0 + Z.W * .36, yb = yf - S * .42, px = small ? 14 : 20; pot(g, cx, yb, S, {t, q: go ? clamp((u - .8) / .2, 0, 1) : 0, lid: 1}); const k = .1 + .13 * clamp(P, .3, 2.2), yt = yb - S * 1.05 - S * .36; pen.box(g, cx - S * k, yt - S * k * 1.1, S * k * 2, S * k * 1.15, 3, '#4b5661');
    pen.chip(g, `${num(P, 1)}기압에서 끓게 하는 추`, cx, yt - S * .36 - (small ? 20 : 36), px, {c: PRS, W: w}); const tx = Z.x0 + Z.W * .76, ty = yf - (small ? 12 : 24), H = Z.H * .56, lo = 50, hi = 130; thermo(g, tx, ty, H, T, small ? 1.3 : 2.4, lo, hi, 110); pen.text(g, '110 ℃', tx + (small ? 15 : 28), ty - H * 60 / 80, px, {al: 'left', w: 600, c: SAME}); pen.chip(g, go ? `${num(T)} ℃` : '60 ℃', tx, Z.y0 + (small ? 16 : 32), small ? 16 : 25, {c: TMPT, W: w}); veil(g, m.A.x0, h);
  };
  /* 문제 3: 주사기 */
  const syringe = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), q = still ? 1 : on ? key(t, [[0, 0], [.8, 0], [2.4, 1], [6, 1], [7.4, 0]]) : 0, hover = still || on ? 0 : key(t, [[0, 0], [1, 0], [2, 1], [3.4, 1], [4.6, 0]]), y = Z.y0 + Z.H * .52, H = Z.H * .3, x = Z.x0 + Z.W * .16, L = Z.W * .5, wl = L * .36, px = L * (.38 + .5 * q), sm = small ? 13 : 18; back(g, w, h, m, 0); card(g, Z.x0, Z.y0, Z.W, Z.H);
    pen.box(g, x - Z.W * .07, y - H * .1, Z.W * .08, H * .2, 2, '#b9cbd8'); pen.box(g, x - Z.W * .1, y - H * .2, Z.W * .05, H * .4, 4, '#c9574a'); pen.box(g, x - 3, y - H / 2 - 3, L + 6, H + 6, 8, '#a9bccb'); pen.box(g, x, y - H / 2, L, H, 6, '#f4f8fb'); const lv = y - H / 2 + H * (1 - min(1, L * .38 / px)), bo = clamp((q - .25) / .4, 0, 1); pen.box(g, x, lv, px, y + H / 2 - lv, 4, '#9fccee'); if (bo > .02) { for (let i = 0; i < 16; i++) { const u = still ? rnd(i, 1) : (t * (.7 + .4 * rnd(i, 2)) + rnd(i, 1)) % 1, r = (small ? 2 : 4) + (small ? 3.4 : 7) * u; g.beginPath(); g.arc(x + 8 + (px - 16) * rnd(i, 3), mix(y + H / 2 - 5, lv + 2, u), r, 0, 7); g.fillStyle = `rgba(255,255,255,${.8 * bo})`; g.fill(); g.strokeStyle = `rgba(60,120,170,${.7 * bo})`; g.lineWidth = 1; g.stroke(); } }
    for (let i = 1; i < 10; i++) pen.line(g, [[x + L * i / 10, y - H / 2], [x + L * i / 10, y - H / 2 + H * (i % 5 ? .1 : .18)]], '#7d93a5', 1.4); const pw = small ? 9 : 18; pen.box(g, x + px + pw, y - H * .12, L * .62 + hover * 6, H * .24, 3, '#dbe5ec'); frame(g, x + px + pw, y - H * .12, L * .62 + hover * 6, H * .24, 3, '#a9bccb', 1.4); pen.box(g, x + px, y - H / 2 + 1, pw, H - 2, 3, '#4f5f6e'); pen.box(g, x + px + pw + L * .62, y - H * .34, small ? 7 : 13, H * .68, 3, '#a9bccb');
    if (on && q > .05 && q < .999 && t % 7.4 < 2.5) pen.arrow(g, x + L * .7, y - H * .8, x + L, y - H * .8, PRS, small ? 5 : 9); if (!on) pen.arrow(g, x + L * .72 + hover * 6, y - H * .8, x + L * .98 + hover * 10, y - H * .8, PRS, small ? 5 : 9); pen.chip(g, '50 ℃ 물', x + L * .2, Z.y0 + Z.H * .14, sm, {c: TMPT, W: w}); if (on && bo > .9) pen.chip(g, '끓어요', x + L * .62, Z.y0 + Z.H * .14, small ? 16 : 26, {c: VAP, W: w}); pen.text(g, on && bo > .9 ? (small ? '안의 압력 약 0.13기압' : '안의 압력은 50 ℃ 물의 증기압인 약 0.13기압이에요') : '입구는 막았어요', Z.x0 + Z.W / 2, Z.y0 + Z.H * .86, sm, {halo: 0, w: 600, c: on && bo > .9 ? PRS : C.soft}); veil(g, m.A.x0, h);
  };

  const SUB = ['물', '에탄올'];
  const boilp = {
    k: '끓는점', nick: '압력솥과 산 위',
    s: {P: 1, k: 0}, b: {P: 1, k: 0}, act: 'P', cols: '1fr .95fr 1.05fr 1fr',
    n: {
      P: {i: 1, at: [0, 0], n: '바깥의 압력', u: '기압', d: 1, min: .3, max: 2.2, step: .1, x0: .3, c: PRS},
      k: {i: 1, at: [0, 1], n: '끓이는 액체', opts: SUB, c: NUM},
      v: {at: [1, .5], n: '김 1 kg의 부피', u: 'm³', d: 2, c: VOL, f: s => M.vol(s.P, s.k), lo: () => 0, hi: () => 5.5, e: s => `압력이 ${tint(PRS, `${num(s.P, 1)}기압`)}일 때`},
      r: {at: [2, .5], n: '1 ℃마다 오르는 증기압', u: 'kPa', d: 2, c: VAP, f: s => M.rise(s.P, s.k), lo: () => 0, hi: () => 7.5, e: s => `${num(M.BOIL[s.k].L)} ÷ (${num(M.boil(s.P, s.k) + M.K0)} × ${tint(VOL, num(M.vol(s.P, s.k), 2))})`},
      T: {at: [3, .5], n: '끓는 온도', u: '℃', c: TMP, t: TMPT, f: s => M.boil(s.P, s.k), lo: () => 40, hi: () => 130, tag: (s, b) => { const d = M.boil(s.P, s.k) - M.boil(b.P, b.k); return abs(d) < .5 ? '' : `${d > 0 ? '+' : '−'}${num(abs(d))} ℃`; }, e: s => `증기압이 ${tint(PRS, `${num(s.P, 1)}기압`)}이 되는 온도`},
    },
    l: [['P', 'v'], ['k', 'v'], ['v', 'r'], ['r', 'T', '기울기를 이어 가요']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const {small} = m, R = split(m).R, l = R.x + (small ? 26 : 46), r = R.x + R.w - (small ? 12 : 26), t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36); return [{id: 'P', x: l + (r - l) * (M.boil(m.s.P, m.s.k) - 40) / 90, y: b - (b - t) * m.s.P / 2.4, r: small ? 28 : 38}]; },
    pull(m, id, x, y) { const {small} = m, R = split(m).R, t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36); m.mem.own = 1; m.set({P: clamp(round((b - y) / (b - t) * 24) / 10, .3, 2.2)}, 'P'); },
    steps: [
      {
        k: '예상', h: '에베레스트 꼭대기에서<br>물은 몇 도에서 끓을까요?', p: '높이 8849 m인 꼭대기는 공기의 압력이 바닷가의 3분의 1이에요. 같은 냄비와 같은 불로 물을 끓여요.',
        s: {P: 1, k: 0}, show: [], fix: 1, ui: {camps: 1}, ask: ['약 33 ℃', '약 71 ℃', '그대로 100 ℃'],
        a: {h: '약 71 ℃에서<br>먼저 끓어요', show: [], ui: {camps: 2}, p: ['압력이 3분의 1이 되어도 끓는 온도는 3분의 1이 되지 않아요. 약 71 ℃에서 끓고, 불을 더 때도 그보다 뜨거워지지 않아요.', '맞아요. 약 71 ℃에서 끓고, 불을 더 때도 그보다 뜨거워지지 않아요. 그래서 높은 산에서는 밥이 설익어요.', '끓는 온도는 공기가 누르는 압력에 따라 달라요. 약 71 ℃에서 끓고, 불을 더 때도 그보다 뜨거워지지 않아요.']},
        go: '왜 먼저 끓을까요?',
      },
      {
        k: '증기압', h: '데울수록 김이<br>훨씬 세게 밀어요', p: '막힌 병 속에서는 물에서 뛰쳐나가는 분자와 되돌아오는 분자의 수가 같아질 때까지 김이 차요. 그때 김의 압력이 증기압이에요. 70 ℃에서 100 ℃로 데우면 3배로 커져요.',
        s: {P: 1, k: 0}, show: [], fix: 1, ui: {sealed: 1},
      },
      {
        k: '거품', h: '증기압이 공기압과 같아지면<br>거품이 자라요', p: '물속에 생긴 김 거품은 바깥의 압력에 눌려 찌그러져요. 김이 미는 압력이 바깥과 같아지는 온도부터 거품이 자라서 떠올라요. 이것이 끓음이에요.',
        s: {P: 1, k: 0}, show: ['T'], lit: ['P', 'T'], fix: 1, ui: {bubble: 1},
      },
      {
        k: '경계선', h: '1 ℃ 데워 벌어진 차이를<br>3.6 kPa이 메워요', p: '끓는점에서는 물과 김의 자유 에너지 G가 같아요. 데우면 어수선한 김 쪽이 더 내려가고, 누르면 부피가 큰 김 쪽이 올라와 다시 같아져요. <b>dP/dT = L/(TΔv)</b>',
        s: {P: 1, k: 0}, show: ['v', 'r'], lit: ['v', 'r'], fix: 1, ui: {edge: 1},
      },
      {
        k: '계단', h: '작은 기울기를 이어 붙이면<br>끓는점의 곡선이 돼요', p: '온도를 5 ℃ 올릴 때마다 그 자리의 기울기만큼 압력을 올려 가요. 뜨거울수록 김이 빽빽해져 부피가 작고, 그래서 기울기가 점점 가팔라져요.',
        s: {P: 1, k: 0}, show: ['v', 'r', 'T'], lit: ['r', 'T'], fix: 1, ui: {stairs: 1},
      },
      {
        k: '합치기', h: '산 위와 압력솥이<br>한 곡선 위에 있어요', p: '바깥의 압력이 낮으면 일찍 끓고, 압력솥처럼 높으면 더 뜨거워진 뒤에 끓어요. 김을 이상 기체로, 증발열을 그대로로 보고 셈했는데 실제와 1 ℃쯤 안에서 맞아요.',
        s: {P: 1, k: 0}, fix: 1, ui: {places: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.P, 1)}기압에서 ${s.k ? '에탄올은' : '물은'}<br>${num(M.boil(s.P, s.k))} ℃에서 끓어요`, p: '곡선 위의 점을 위아래로 끌어 압력을 바꾸고 액체도 바꿔 보세요. 압력을 2배로 올려도 끓는 온도는 20 ℃쯤만 올라요.',
        s: {P: 2, k: 0}, b: {P: 1, k: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '끓는 온도가 1 ℃ 낮아지려면<br>몇 m 올라가야 할까요?', p: '100 ℃ 근처에서 물의 증기압은 1 ℃마다 3.6 kPa씩 변해요. 바닷가에서 산으로 올라가면 공기의 압력은 100 m마다 약 1.2 kPa씩 낮아져요.',
            s: {P: 1, k: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {hike: 1}, after: {hike: 2}, then: m => { m.t = 0; }, ask: ['약 100 m', '약 300 m', '약 1000 m'], ok: 1,
            yes: '맞았어요. 약 300 m예요', yp: '증기압이 3.6 kPa 낮아도 끓으려면 공기도 3.6 kPa 낮아져야 해요. 3.6 ÷ 1.2 = 3이니 300 m예요.',
            why: ['100 m로는 1.2 kPa만 낮아져요. 3.6 kPa이 낮아져야 해요.', '', '그러면 압력이 12 kPa쯤 낮아져 끓는 온도가 3 ℃ 넘게 내려가요.'],
          },
          {
            h: '110 ℃에서 끓도록<br>압력을 맞추세요', p: '압력솥의 추가 무거울수록 김이 더 높은 압력에서 빠져나가요. 압력을 정하고 물을 끓여 보세요.',
            s: {P: 1, k: 0}, b: {P: 1, k: 0}, act: 'P', show: [], lit: ['P'], fix: ['k'], ui: {goal: 1, cooker: 1, wait: 1}, btn: '끓이기', throw: () => 1.9, after: {cooker: 2, wait: 0},
            ok: m => abs(m.s.P - 1.4) < .02, yes: '맞았어요. 1.4기압이에요', yp: '100 ℃에서 10 ℃ 올라가요. 1 ℃마다 3.6 kPa씩이면 36 kPa이지만, 갈수록 가팔라져서 실제로는 42 kPa쯤 더 필요해요.',
            no: ({s}) => `${num(s.P, 1)}기압에서는 ${num(M.boil(s.P))} ℃에서 끓어요. ${s.P > 1.4 ? '압력을 낮춰 보세요.' : '압력을 더 높여 보세요.'}`,
          },
          {
            h: '미지근한 물을 주사기에 넣고<br>세게 당기면?', p: '50 ℃ 물을 주사기에 조금 넣고 공기를 모두 뺀 뒤 입구를 막았어요. 불에는 올리지 않고 피스톤만 힘껏 당겨요.',
            s: {P: 1, k: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {syringe: 1}, after: {syringe: 2}, then: m => { m.t = 0; }, ask: ['아무 일도 없다', '물이 얼어붙는다', '거품이 나며 끓는다'], ok: 2,
            yes: '맞았어요. 끓어요', yp: '당기면 안의 압력이 뚝 떨어져요. 50 ℃ 물의 증기압인 약 0.13기압까지 낮아지면 데우지 않아도 거품이 자라요.',
            why: ['안의 압력이 크게 낮아져요. 증기압과 견주어 보세요.', '증발하며 조금 식기는 하지만 얼 만큼은 아니에요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m; m.w = w;
      if (ui.camps) return camps(g, w, h, m, ui.camps > 1);
      if (ui.sealed) return sealed(g, w, h, m);
      if (ui.bubble) return bubble(g, w, h, m);
      if (ui.edge) return edge(g, w, h, m);
      if (ui.stairs) return stairs(g, w, h, m);
      if (ui.places) return places(g, w, h, m);
      if (ui.hike) return hike(g, w, h, m, ui.hike > 1);
      if (ui.cooker) return cooker(g, w, h, m, ui.cooker > 1);
      if (ui.syringe) return syringe(g, w, h, m, ui.syringe > 1);
      free3(g, w, h, m);
    },
  };

  /* ══ 2. 얼음의 녹는점 ══ */
  const SOL = [['#dff0f8', '#9cc9de', '#9fccee'], ['#f2f4f6', '#b3bcc5', '#c9d6ee'], ['#f6ecd2', '#d2ba82', '#ecd28f']];
  /* 강철 통과 누르개. f 녹은 정도, dv 모두 녹을 때 부피의 변화, k 0 얼음(뜬다) 1 이산화 탄소 2 양초(가라앉는다) */
  const vise = (g, cx, yb, W, H, o) => {
    const {f = 0, dv = 0, k = 0, t = 0, small} = o, th = small ? 9 : 18, h = H * .6 * (1 + dv * f), y = yb - h, [a, b, l] = SOL[k]; pen.box(g, cx - W / 2 - th, yb - H, W + th * 2, H + th, small ? 5 : 9, '#77838e'); pen.box(g, cx - W / 2 - th + 2, yb - H + 2, th * .3, H + th - 4, 2, 'rgba(255,255,255,.35)'); g.fillStyle = '#eef1f4'; g.fillRect(cx - W / 2, yb - H - 1, W, H + 1); pen.box(g, cx - W / 2, y, W, h, 2, l);
    if (f < .995) { const s = sqrt(1 - f), w = W * mix(1, s, min(1, f * 6)), hh = h * s, X = cx - w / 2 + (f > .05 && !still ? W * .02 * sin(t * 1.6) : 0), Y = k === 0 ? y : yb - hh; pen.box(g, X, Y, w, hh, f > .02 ? (small ? 6 : 12) : 2, a); frame(g, X + 1, Y + 1, w - 2, hh - 2, f > .02 ? (small ? 6 : 12) : 2, b, small ? 1.4 : 2.4); for (const [p, q, r, e] of [[.18, .25, .4, .5], [.55, .2, .75, .42], [.3, .7, .5, .85], [.68, .62, .86, .8]]) pen.line(g, [[X + w * p, Y + hh * q], [X + w * r, Y + hh * e]], 'rgba(255,255,255,.85)', small ? 1.4 : 2.6); }
    if (o.ram !== 0) { const ph = small ? 9 : 18, y = yb - h - (o.lift || 0); pen.box(g, cx - W / 2 + 1, y - ph, W - 2, ph, 2, '#59656f'); pen.box(g, cx - W * .13, y - ph - H * .55, W * .26, H * .55, 3, '#98a4ae'); pen.box(g, cx - W * .28, y - ph - H * .6, W * .56, small ? 7 : 14, 3, '#59656f'); } return {y, h};
  };
  const PSC = P => num(P) + '기압';
  /* 예상: −1 ℃ 얼음을 누른다 */
  const squeeze = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), c = still ? 5.4 : t % 9, P = on ? key(c, [[0, 1], [.8, 1], [2.6, 200], [6.6, 200], [7.4, 1], [9, 1]]) : 1, f = on ? key(c, [[0, 0], [2.3, 0], [4.4, 1], [6.9, 1], [8.4, 0], [9, 0]]) : 0, W = min(Z.W * .34, Z.H * .5), H = Z.H * .46, cx = Z.x0 + Z.W * .38, th = small ? 9 : 18, yb = yf - th, px = small ? 14 : 20; back(g, w, h, m, yf); const bob = on || still ? 0 : -H * .24 * key(t, [[0, 1], [.5, 1], [1.7, 0], [3.2, 0], [4.4, 1]]), V = vise(g, cx, yb, W, H, {f, dv: -.083, t, small, lift: -bob}); if (!on || (c > .8 && c < 6.6)) pen.arrow(g, cx, V.y - H * .62 - (small ? 52 : 104) + bob, cx, V.y - H * .62 - (small ? 20 : 36) + bob, PRS, (small ? 5 : 9) * (.7 + .3 * P / 200));
    const r = small ? 25 : 54, dx = Z.x0 + Z.W * .8, dy = yb - H * .5; pen.line(g, [[cx + W / 2 + th, dy], [dx, dy]], '#77838e', small ? 5 : 9); dial(g, dx, dy, r, P / 260); pen.chip(g, on ? PSC(P) : '200기압으로?', dx, dy - r - (small ? 18 : 34), px, {c: PRS, W: w}); pen.chip(g, '−1 ℃', dx, dy + r + (small ? 18 : 34), px, {c: C.blue, W: w}); if (on && f > .05) pen.chip(g, f > .97 ? '모두 녹았어요' : c < 6.9 ? '녹아요' : '다시 얼어요', cx, V.y + V.h * .5, px, {c: WAT, W: w}); veil(g, m.A.x0, h);
  };
  /* 얼면 부푼다 */
  const HEXP = {};
  const packs = (W, H) => { const id = `${round(W)},${round(H)}`; if (HEXP[id]) return HEXP[id]; const a = sqrt(W * H / 46), I = []; for (let r = 0; r < 60; r++) for (let c = -1; c < 40; c++) { const x = c * a * .866 * 1 + (floor((r + 1) / 2) % 2 ? a * .433 : 0) + a * .3, y = a * .25 + floor(r / 2) * a * 1.5 * .72 + (r % 2 ? a * .36 : 0); if (x > a * .15 && x < W - a * .15 && y < H * 1.09 - a * .15) I.push([x, H * 1.09 - y]); } const top = max(...I.map(p => p[1])), low = min(...I.map(p => p[1])), xr = max(...I.map(p => p[0])), xl = min(...I.map(p => p[0])); I.forEach(p => { p[1] = a * .25 + (p[1] - low) * (H * 1.09 - a * .5) / (top - low); p[0] = a * .25 + (p[0] - xl) * (W - a * .5) / (xr - xl); }); const n = I.length, L = []; for (let i = 0; i < n; i++) L.push([a * .22 + (W - a * .44) * ((i * .7549 + .2) % 1), a * .2 + (H - a * .4) * (i + .5) / n]); const by = (p, q) => q[1] - p[1]; I.sort(by); L.sort(by); for (let k = 0; k < 60; k++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = L[j][0] - L[i][0], dy = L[j][1] - L[i][1], d = sqrt(dx * dx + dy * dy) || 1, q = a * .66 - d; if (q > 0) { const u = dx / d * q * .25, v = dy / d * q * .25; L[i][0] = clamp(L[i][0] - u, a * .2, W - a * .2); L[j][0] = clamp(L[j][0] + u, a * .2, W - a * .2); L[i][1] = clamp(L[i][1] - v, a * .2, H - a * .2); L[j][1] = clamp(L[j][1] + v, a * .2, H - a * .2); } } return HEXP[id] = {I, L, a, B: I.flatMap((p, i) => I.map((q, j) => [i, j]).filter(([, j]) => j > i && Math.hypot(I[j][0] - p[0], I[j][1] - p[1]) < a * .8))}; };
  const swell = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), c = still ? 4 : t % 8.6, q = key(c, [[0, 0], [1.2, 0], [3.4, 1], [5.8, 1], [7.6, 0], [8.6, 0]]), W = Z.W * (small ? .56 : .5), H = Z.H * .68, x = Z.x0 + Z.W * .08, yb = yf - (small ? 5 : 9), th = small ? 5 : 9, hh = H * (1 + .09 * q), K = packs(W, H), px = small ? 14 : 20; back(g, w, h, m, yf); pen.box(g, x - th, yb - H * 1.24, W + th * 2, H * 1.24 + th, small ? 6 : 10, '#b6c5d1'); pen.box(g, x, yb - H * 1.24 - 2, W, H * 1.24 + 2, 3, '#f7fafd'); pen.box(g, x, yb - hh, W, hh, 2, blend('#a9d3f0', '#e3f1f8', q)); g.save(); g.beginPath(); g.rect(x, yb - hh, W, hh); g.clip();
    const A = K.L.map(([a, b], i) => { const I = K.I[i], k = ease(q), j = still ? 0 : (1 - .75 * k) * K.a * .07; return [x + mix(a, I[0], k) + j * sin(t * 6 + i * 2.1), yb - H * (1 + .09 * q) + mix(b, I[1] , k) * 1 + j * sin(t * 7 + i * 3.3)]; }); if (q > .6) for (const [i, j] of K.B) pen.line(g, [A[i], A[j]], `rgba(80,150,190,${.7 * (q - .6) / .4})`, small ? 1.4 : 2.6); const r = K.a * .17; A.forEach(p => { pen.dot(g, p[0], p[1], r, '#4a8fc7'); pen.dot(g, p[0] - r * .3, p[1] - r * .3, r * .34, 'rgba(255,255,255,.8)'); }); g.restore();
    const X = x + W + th; for (const [v, n] of [[1, '1.00 L'], [1.09, '1.09 L']]) { const Y = yb - H * v, on = v > 1 ? q > .97 : q < .03; pen.line(g, [[X, Y], [X + (small ? 14 : 30), Y]], on ? VOL : '#9fb0bd', on ? 3 : 2); pen.text(g, n, X + (small ? 18 : 38), Y + (v > 1 ? -1 : 1) * (small ? 4 : 5), on ? px + 2 : px, {al: 'left', w: 600, c: on ? VOL : C.soft}); } pen.chip(g, q > .97 ? '얼음 1 kg' : q < .03 ? '물 1 kg' : c < 4 ? '얼어요' : '녹아요', X + Z.W * (small ? .17 : .18), yb - H * .55, px + 1, {c: q > .5 ? ICE : WAT, W: w}); pen.chip(g, '0 ℃', X + Z.W * (small ? .17 : .18), yb - H * .55 + (small ? 32 : 54), px, {c: TMPT, W: w}); veil(g, m.A.x0, h);
  };
  /* 두 승강대: 누르고, 식힌다 */
  const push = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), c = still ? 3.4 : t % 8.8, a = key(c, LT), b = key(c, LP), hh = small ? 34 : 74, hb = small ? 0 : 30, px = small ? 14 : 20, yc = Z.y0 + hh / 2 - (small ? 3 : 8); back(g, w, h, m, 0); const sq = 1 - .09 * a;
    const beaker = (x, y, s) => { pen.box(g, x - s * .62, y - s * 1.3, s * 1.24, s * 1.3, 4, '#c3d0da'); pen.box(g, x - s * .54, y - s * 1.3, s * 1.08, s * 1.22, 3, '#f7fafd'); pen.box(g, x - s * .54, y - s * .92, s * 1.08, s * .84, 3, LIQ[0]); }, cube = (x, y, s) => { const d = s * .28, r = s * .6; pen.area(g, [[x - r, y - 2 * r], [x - r + d, y - 2 * r - d], [x + r + d, y - 2 * r - d], [x + r, y - 2 * r]], '#f3fafd'); pen.area(g, [[x + r, y - 2 * r], [x + r + d, y - 2 * r - d], [x + r + d, y - d], [x + r, y]], '#a9d0e2'); pen.box(g, x - r, y - 2 * r, 2 * r, 2 * r, 2, '#cfe7f2'); pen.line(g, [[x - r * .5, y - r * 1.5], [x + r * .1, y - r * .9]], '#fff', small ? 1.6 : 3); };
    lifts(g, m, {x: Z.x0, y: Z.y0 + hh, w: Z.W, h: Z.H - hh - hb}, {L: [['물 1 kg', WAT, 0, beaker], ['얼음 1 kg', ICE, a - b, cube]], gap: '1.22 kJ', base: .66}); pen.chip(g, PSC(1 + 134 * a), Z.x0 + Z.W * .27, yc, px, {c: PRS, W: w}); pen.chip(g, `${num(-b, 1)} ℃`, Z.x0 + Z.W * .74, yc, px, {c: C.blue, W: w}); pen.text(g, c < 1 || c > 8.4 ? '높이가 같아요' : c < 2.7 ? '누르기' : c < 4.1 ? (small ? '얼음이 높아요' : '얼음이 높아서 녹아요') : c < 5.8 ? '식히기' : '다시 같아요', Z.x0 + Z.W * .505, yc, small ? 14 : 20, {w: 600, c: c > 1 && c < 2.7 ? PRS : c > 4.1 && c < 5.8 ? C.blue : C.ink}); if (!small) pen.text(g, '물의 높이를 기준으로 그렸어요', Z.x0 + Z.W / 2, Z.y1 - 8, 14, {halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 얼음 밑의 호수 */
  const LAKE = 3759;
  const lake = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), c = still ? 6 : t % 8.8, q = key(c, [[0, 0], [.8, 0], [5, 1], [7.8, 1], [8.8, 0]]), d = LAKE * q, sw = small ? Z.W * .52 : Z.W * .5, y0 = Z.y0 + Z.H * .13, y1 = Z.y0 + Z.H * .84, px = small ? 13 : 18, x = Z.x0; back(g, w, h, m, 0); g.save(); g.beginPath(); g.roundRect(x, Z.y0, sw, Z.H, 12); g.clip(); pen.fade(g, x, Z.y0, sw, y0 - Z.y0, '#bcd9ef', '#e9f3fa'); pen.fade(g, x, y0, sw, y1 - y0, '#f4fafd', '#a9cfe2', '#7fb2cc'); for (let i = 1; i < 9; i++) pen.line(g, curve(u => [x + sw * u, mix(y0, y1, i / 9) + 3 * sin(u * 7 + i)], 0, 1, 20), 'rgba(255,255,255,.4)', 1.4); pen.fade(g, x, y1, sw, Z.H, '#2f6f9f', '#1f5077'); for (let i = 0; i < 4; i++) pen.line(g, curve(u => [x + sw * u, y1 + Z.H * (.035 + .03 * i) + 2 * sin(u * 12 + i * 2 + (still ? 0 : t * 1.5))], 0, 1, 24), 'rgba(255,255,255,.25)', 1.4); g.restore();
    const bx = x + sw * .3, Y = mix(y0, y1, q); pen.line(g, [[bx, y0], [bx, Y]], '#33485a', small ? 2 : 3); pen.box(g, bx - (small ? 15 : 28), y0 - (small ? 7 : 14), small ? 30 : 56, small ? 7 : 14, 2, '#c9574a'); pen.box(g, bx - (small ? 4 : 8), Y - (small ? 12 : 24), small ? 8 : 16, small ? 16 : 30, 3, '#e9a13a'); pen.chip(g, `${num(round(d / 10) * 10)} m`, bx + (small ? 11 : 20), clamp(Y - 4, y0 + 14, y1 - 14), px, {al: 'left', W: w}); pen.text(g, small ? '얼음 밑 호수' : '보스토크 호수(남극)', x + sw / 2, Z.y0 + Z.H * .945, px, {halo: 0, w: 600, c: '#fff'});
    const gx = x + sw + (small ? 7 : 16), R = {x: gx, y: Z.y0, w: Z.x1 - gx, h: Z.H}; card(g, R.x, R.y, R.w, R.h); const X = T => R.x + R.w * (.86 - .66 * (-T) / 3), P = 1 + M.ice(d), T = M.melt(P); pen.text(g, '녹는점', R.x + R.w / 2, R.y + (small ? 13 : 26), px, {halo: 0, w: 600, c: ICE}); for (const v of [0, -1, -2, -3]) { pen.line(g, [[X(v), y0], [X(v), y1]], '#eceff2', 1.2); pen.text(g, `${num(v)}${v ? '' : ' ℃'}`, X(v), y1 + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: C.soft}); } pen.line(g, [[X(M.melt(1)), y0], [X(M.melt(1 + M.ice(LAKE))), y1]], 'rgba(59,143,181,.3)', small ? 2 : 3, [6, 5]); pen.line(g, [[X(0), y0], [X(T), Y]], ICE, small ? 3.4 : 6); pen.dot(g, X(T), Y, small ? 6 : 10, '#fff'); pen.dot(g, X(T), Y, small ? 4.6 : 8, ICE); pen.chip(g, PSC(P), R.x + R.w * .36, mix(y0, y1, .16), px, {c: PRS, W: w}); pen.chip(g, `${num(T, 1)} ℃`, R.x + R.w * .36, mix(y0, y1, .16) + (small ? 29 : 48), px + (small ? 1 : 4), {c: ICE, W: w}); veil(g, m.A.x0, h);
  };
  /* 스케이트 */
  const skate = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), cut = Z.y0 + Z.H * .52, gy = cut - (small ? 16 : 30), c = still ? 5 : t % 8, px = small ? 13 : 18; back(g, w, h, m, 0); g.save(); g.beginPath(); g.roundRect(Z.x0, Z.y0, Z.W, cut - Z.y0, 12); g.clip(); pen.fade(g, Z.x0, Z.y0, Z.W, gy - Z.y0, '#dfe9f3', '#f5f8fb'); pen.box(g, Z.x0, gy - Z.H * .13, Z.W, Z.H * .09, 0, '#c9574a'); pen.box(g, Z.x0, gy - Z.H * .04, Z.W, Z.H * .04, 0, '#eef2f5'); pen.fade(g, Z.x0, gy, Z.W, cut - gy, '#e8f4fa', '#bfdcea');
    const u = still ? .5 : (t / 4) % 1, x = Z.x0 + Z.W * mix(-.12, 1.12, u), k = Z.H * (small ? .0026 : .0027), s = still ? .6 : sin(t * 3.1), y = gy + 5 * k; pen.line(g, [[x - 60 * k, y + 3 * k], [x - 8 * k, y + 3 * k]], 'rgba(255,255,255,.9)', 2.4 * k); const L = (a, b, q, r) => pen.line(g, [[x + a[0] * k, y - a[1] * k], [x + b[0] * k, y - b[1] * k]], q, r * k); L([0, 56], [-10 - 12 * s, 30], '#26323f', 8); L([-10 - 12 * s, 30], [-20 - 22 * s, 12 + 9 * abs(s)], '#26323f', 7); L([-27 - 22 * s, 9 + 9 * abs(s)], [-11 - 22 * s, 9 + 9 * abs(s)], '#8a949e', 3); L([0, 56], [12, 32], '#374657', 9); L([12, 32], [2, 8], '#374657', 8); L([-5, 5], [13, 5], '#59656f', 6); L([-8, 1], [17, 1], '#8a949e', 3); L([0, 56], [13, 88], '#2f6f9f', 16); L([12, 84], [30 + 10 * s, 66], '#2a638e', 6); L([12, 84], [-12 - 10 * s, 70], '#2a638e', 6); pen.dot(g, x + 19 * k, y - 104 * k, 10 * k, '#f0c9a4'); pen.area(g, [[x + 8 * k, y - 106 * k], [x + 12 * k, y - 117 * k], [x + 24 * k, y - 116 * k], [x + 29 * k, y - 106 * k]], '#c9574a'); g.restore(); pen.chip(g, '−5 ℃ 얼음판', Z.x0 + (small ? 8 : 16), Z.y0 + (small ? 15 : 28), px, {al: 'left', c: C.blue, W: w});
    const y0 = cut + (small ? 8 : 16), H = Z.y1 - y0; card(g, Z.x0, y0, Z.W, H); const l = Z.x0 + (small ? 12 : 28), bw = Z.W - (small ? 24 : 56), th = small ? 15 : 28, v = ease((c - .5) / 1.8) * (c > 7.5 ? 1 - ease((c - 7.5) / .5) : 1); [['얼음을 녹이려면', 669, '#a8c8b5', PRS], ['스케이트 날', 11.3, SAME, SAME]].forEach(([n, P, q, tc], i) => { const Y = y0 + H * (i ? .76 : .3), full = bw / 680; pen.text(g, n, l, Y - th / 2 - (small ? 9 : 16), px, {al: 'left', halo: 0, w: 600, c: tc}); pen.box(g, l, Y - th / 2 + 3, bw, th, 4, '#f0f3f5'); pen.box(g, l, Y - th / 2 + 3, max(3, P * full * v), th, 4, q); if (v > .99) pen.text(g, `${num(P)}기압`, i ? l + P * full + (small ? 8 : 14) : l + bw - (small ? 8 : 16), Y + 3, small ? 14 : 20, {al: i ? 'left' : 'right', halo: 0, w: 600, c: i ? SAME : '#1d4f33'}); }); veil(g, m.A.x0, h);
  };
  /* 뜨는 고체와 가라앉는 고체 */
  const jar = (g, cx, yb, W, H, k, o) => { const {small, t} = o, th = small ? 4 : 8; pen.box(g, cx - W / 2 - th, yb - H, W + 2 * th, H + th, small ? 5 : 9, '#9fb0bd'); pen.box(g, cx - W / 2, yb - H - 1, W, H + 1, 3, '#f7fafd'); pen.box(g, cx - W / 2, yb - H * .84, W, H * .84, 3, SOL[k][2]); const s = W * .48, b = still ? 0 : sin(t * 1.9) * H * .012, y = o.y != null ? o.y : k ? yb - s * .8 - 2 : yb - H * .84 - s * .1 + b; pen.box(g, cx - s / 2, y, s, s * .8, small ? 5 : 10, SOL[k][0]); frame(g, cx - s / 2, y, s, s * .8, small ? 5 : 10, SOL[k][1], small ? 1.5 : 2.6); pen.line(g, [[cx - s * .28, y + s * .22], [cx + s * .02, y + s * .42]], '#fff', small ? 1.6 : 3); };
  const PD = (g, m, R) => axes(g, m, R, {x0: -5, x1: 11.5, y1: 540, ny: '압력 (기압)', cy: PRS, ty: [200, 400], tx: [0, 5, 10], ux: ' ℃'});
  const TD = (P, k) => M.melt(P, k) - M.MELT[k].T0;
  const both = (g, G, m, hi) => { for (const k of [0, 1]) { const c = hi == null || hi === k ? (k ? VAP : ICE) : 'rgba(120,135,148,.5)'; pen.line(g, [[G.X(TD(M.MELT[k].P0, k)), G.Y(M.MELT[k].P0)], [G.X(TD(510, k)), G.Y(510)]], c, m.small ? 2.6 : 4.6); } pen.line(g, [[G.X(0), G.b], [G.X(0), G.t]], '#c3ccd4', 1.4, [5, 5]); };
  const oppo = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), P = still ? 400 : key(t, [[0, 10], [.8, 10], [3.8, 400], [6.4, 400], [7.8, 10]]), jw = small ? Z.W * .2 : Z.W * .19, px = small ? 13 : 16, yf = Z.y1 - (small ? 8 : 18); back(g, w, h, m, yf); const jh = Z.H * .5, yb = yf - (small ? 5 : 9), R = {x: Z.x0 + jw + (small ? 8 : 22), y: Z.y0, w: Z.W - 2 * (jw + (small ? 8 : 22)), h: Z.H - (small ? 14 : 34)}; for (const k of [0, 1]) { const cx = k ? Z.x1 - jw / 2 : Z.x0 + jw / 2, W = jw - (small ? 12 : 26); jar(g, cx, yb, W, jh, k, {small, t}); pen.text(g, k ? (small ? 'CO₂' : '이산화 탄소') : '물', cx, yb - jh - (small ? 41 : 76), px + 1, {w: 600, c: k ? VAP : ICE}); pen.text(g, k ? (small ? '가라앉음' : '고체가 가라앉아요') : (small ? '뜸' : '얼음이 떠요'), cx, yb - jh - (small ? 20 : 42), px, {w: 600, c: C.soft}); }
    const G = PD(g, m, R); pen.text(g, small ? '녹는점 변화' : '녹는점의 변화', G.r, G.b - (small ? 10 : 18), G.px, {al: 'right', w: 600, c: TMPT}); pen.line(g, [[G.l, G.Y(P)], [max(G.X(TD(P, 1)), G.l), G.Y(P)]], 'rgba(31,127,76,.55)', small ? 1.6 : 2.6, [5, 4]); both(g, G, m); for (const k of [0, 1]) { const X = G.X(TD(P, k)), Y = G.Y(P); pen.dot(g, X, Y, small ? 6 : 10, '#fff'); pen.dot(g, X, Y, small ? 4.6 : 8, k ? VAP : ICE); if (P > 90) pen.text(g, `${k ? '+' : ''}${num(TD(P, k), 1)} ℃`, k ? X - (small ? 9 : 16) : X + (small ? 8 : 15), Y - (small ? 13 : 24), small ? 14 : 20, {al: k ? 'right' : 'left', w: 600, c: k ? VAP : ICE}); } veil(g, m.A.x0, h);
  };
  const free4 = (g, w, h, m) => {
    const {small, s, t} = m, S = split(m), V = S.V, k = s.k; back(g, w, h, m, 0); const G = PD(g, m, S.R); both(g, G, m, k); pen.text(g, small ? '녹는점 변화' : '녹는점의 변화', G.r, G.b - (small ? 10 : 18), G.px, {al: 'right', w: 600, c: TMPT}); const X = G.X(TD(s.P, k)), Y = G.Y(s.P); pen.line(g, [[G.l, Y], [X, Y], [X, G.b]], 'rgba(31,127,76,.75)', small ? 1.8 : 3, [5, 4]); pen.text(g, '물', G.X(TD(480, 0)) - (small ? 7 : 13), G.Y(480), G.px, {al: 'right', w: 600, c: k ? C.soft : ICE}); pen.text(g, small ? 'CO₂' : '이산화 탄소', G.X(TD(460, 1)) - (small ? 7 : 13), G.Y(470), G.px, {al: 'right', w: 600, c: k ? VAP : C.soft});
    pen.box(g, V.x, V.y, V.w, V.h, 12, '#e7edf2'); const W = small ? V.h * .62 : V.w * .46, H = small ? V.h * .5 : V.h * .36, cx = V.x + V.w * (small ? .25 : .5), yb = V.y + V.h * (small ? .86 : .88), q = still ? .5 : .5 + .2 * sin(t * .9); vise(g, cx, yb, W, H, {f: q, dv: k ? .31 : -.083, k, t, small}); pen.chip(g, PSC(s.P), small ? V.x + V.w * .7 : cx, V.y + (small ? V.h * .3 : 34), small ? 15 : 22, {c: PRS, W: w}); pen.chip(g, `${small ? '' : '녹는점 '}${num(M.melt(s.P, k), 1)} ℃`, small ? V.x + V.w * .7 : cx, small ? V.y + V.h * .68 : V.y + 84, small ? 18 : 24, {c: TMPT, W: w}); for (const K of frost.knobs(m)) pen.knob(g, K.x, K.y, PRS, 'y', m.hot === 'P' || m.hold === 'P', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제 1: 어떤 고체 */
  const calc = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), W = min(Z.W * .32, Z.H * .5), H = Z.H * .46, cx = Z.x0 + Z.W * .36, th = small ? 9 : 18, yb = yf - th, px = small ? 14 : 20, r = small ? 25 : 54, dx = Z.x0 + Z.W * .8, dy = yb - H * .5; back(g, w, h, m, yf); const c = still ? 4 : t % 8, f = on ? .5 : key(c, [[0, 0], [1, 0], [3.4, 1], [5.6, 1], [7.4, 0], [8, 0]]), q = on ? key(c, [[0, 0], [.8, 0], [3, 1], [6.4, 1], [8, 0]]) : 0; const V = vise(g, cx, yb, W, H, {f, dv: .1, k: 2, t, small}); if (on && q > .02 && c < 6.4) pen.arrow(g, cx, V.y - H * .62 - (small ? 52 : 104), cx, V.y - H * .62 - (small ? 20 : 36), PRS, small ? 5 : 9); pen.line(g, [[cx + W / 2 + th, dy], [dx, dy]], '#77838e', small ? 5 : 9); dial(g, dx, dy, r, .1 + .65 * q); if (on) { pen.chip(g, `+${num(20 * q)}기압`, dx, dy - r - (small ? 18 : 34), px + 2, {c: PRS, W: w}); pen.chip(g, `녹는점 ${num(300 + q, 1)} K`, dx - (small ? 8 : 0), dy + r + (small ? 18 : 34), px, {c: TMPT, W: w}); } else { pen.chip(g, '300 K', dx, dy - r - (small ? 18 : 34), px, {c: TMPT, W: w}); pen.chip(g, f > .97 ? '+0.1 L' : f < .03 ? '고체 1 kg' : c < 5 ? '녹아요' : '굳어요', dx, dy + r + (small ? 18 : 34), px, {c: VOL, W: w}); } veil(g, m.A.x0, h);
  };
  /* 문제 2: −2 ℃ 얼음 */
  const crush = (g, w, h, m, on) => {
    const {small, s, ui, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), go = on || ui.wait === 0, P = on ? 270 : s.P, u = on || still ? 1 : go ? clamp(t / 1.9, 0, 1) : 0, Pn = go ? mix(1, P, ease(u * 2)) : 1, ok = M.melt(P) <= -2, f = go && ok ? ease(u * 2 - 1) : 0, W = min(Z.W * .34, Z.H * .5), H = Z.H * .46, cx = Z.x0 + Z.W * .38, th = small ? 9 : 18, yb = yf - th, px = small ? 14 : 20, r = small ? 25 : 54, dx = Z.x0 + Z.W * .8, dy = yb - H * .5; back(g, w, h, m, yf); const V = vise(g, cx, yb, W, H, {f, dv: -.083, t, small}); pen.arrow(g, cx, V.y - H * .62 - (small ? 52 : 104), cx, V.y - H * .62 - (small ? 20 : 36), PRS, (small ? 4 : 7) * (.6 + P / 500)); pen.line(g, [[cx + W / 2 + th, dy], [dx, dy]], '#77838e', small ? 5 : 9); dial(g, dx, dy, r, Pn / 520); pen.chip(g, PSC(go ? Pn : P), dx, dy - r - (small ? 18 : 34), px + 1, {c: PRS, W: w}); pen.chip(g, '−2 ℃', dx, dy + r + (small ? 18 : 34), px, {c: C.blue, W: w}); if (go && u >= 1) pen.chip(g, ok ? '녹았어요' : '그대로예요', cx, V.y + V.h * .5, px, {c: ok ? WAT : C.soft, W: w}); veil(g, m.A.x0, h);
  };
  /* 문제 3: 양초 */
  const wax = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), px = small ? 14 : 20; back(g, w, h, m, yf);
    if (on) { const c = still ? 4.4 : t % 8, q = key(c, [[0, 0], [.8, 0], [2.4, 1], [6.2, 1], [7, 0], [8, 0]]), f = key(c, [[0, 1], [1.6, 1], [3.8, 0], [6.5, 0], [7.8, 1], [8, 1]]), W = min(Z.W * .34, Z.H * .5), H = Z.H * .46, cx = Z.x0 + Z.W * .38, th = small ? 9 : 18, yb = yf - th, r = small ? 25 : 54, dx = Z.x0 + Z.W * .8, dy = yb - H * .5, V = vise(g, cx, yb, W, H, {f, dv: .13, k: 2, t, small}); if (c > .8 && c < 6.2) pen.arrow(g, cx, V.y - H * .62 - (small ? 48 : 96), cx, V.y - H * .62 - (small ? 18 : 34), PRS, small ? 5 : 9); pen.line(g, [[cx + W / 2 + th, dy], [dx, dy]], '#77838e', small ? 5 : 9); dial(g, dx, dy, r, .08 + .66 * q); pen.chip(g, f < .03 ? '굳었어요' : q > .5 && c < 6.2 ? '굳어요' : '녹은 양초', dx, dy - r - (small ? 18 : 34), px, {c: INKW, W: w}); pen.text(g, small ? '온도는 그대로' : '온도는 그대로예요', dx, dy + r + (small ? 17 : 32), px - 1, {w: 600, c: TMPT}); }
    else { const c = still ? 3.6 : t % 6.4, W = Z.W * .34, H = Z.H * .62, cx = Z.x0 + Z.W * .42, yb = yf - (small ? 5 : 9), sz = W * .48, top = yb - H * .84, yd = c < .8 ? top - sz * 1.05 : mix(top - sz * 1.05, yb - sz * .8 - 2, min(1, ((c - .8) / 2.2) ** 1.4)); jar(g, cx, yb, W, H, 2, {small, t, y: yd}); pen.chip(g, '녹은 양초', cx + W / 2 + (small ? 14 : 34), yb - H * .5, px, {al: 'left', c: INKW, W: w}); pen.chip(g, '굳은 조각', cx + W / 2 + (small ? 14 : 34), yb - H * .5 + (small ? 34 : 58), px, {al: 'left', c: INKW, W: w}); } veil(g, m.A.x0, h);
  };
  const INKW = '#7a5a12';

  const frost = {
    k: '녹는점', nick: '얼음의 녹는점',
    s: {P: 100, k: 0}, b: {P: 100, k: 0}, act: 'P', cols: '1fr .95fr 1.05fr 1fr',
    n: {
      P: {i: 1, at: [0, 0], n: '누르는 압력', u: '기압', min: 10, max: 500, step: 10, x0: 0, c: PRS},
      k: {i: 1, at: [0, 1], n: '녹이는 고체', opts: ['물', 'CO₂'], c: NUM},
      v: {at: [1, .5], n: '녹을 때의 부피 변화', u: 'L/kg', d: 2, c: VOL, f: s => M.grow(s.k), lo: () => -.12, hi: () => .25, tag: () => '', e: s => (s.k ? '녹으면 부풀어요' : '녹으면 줄어들어요')},
      r: {at: [2, .5], n: '1 ℃ 올리는 데 드는 압력', u: '기압', c: VAP, f: s => M.need(s.k), lo: () => -160, hi: () => 80, tag: () => '', e: s => `${num(M.MELT[s.k].L)} ÷ (${num(M.MELT[s.k].T0 + M.K0)} × ${tint(VOL, num(M.grow(s.k), 2))}), 단위는 기압으로`},
      T: {at: [3, .5], n: '녹는점', u: '℃', d: 1, c: TMP, t: TMPT, f: s => M.melt(s.P, s.k), lo: s => (s.k ? -60 : -5), hi: s => (s.k ? -40 : 1), tag: () => '', e: s => (s.k ? '−56.6 ℃와 5.1기압에서 시작해요' : '0 ℃와 1기압에서 시작해요')},
    },
    l: [['k', 'v'], ['v', 'r', '줄면 음수예요'], ['r', 'T'], ['P', 'T']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const {small} = m, R = split(m).R, l = R.x + (small ? 26 : 46), r = R.x + R.w - (small ? 12 : 26), t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36); return [{id: 'P', x: l + (r - l) * (TD(m.s.P, m.s.k) + 5) / 16.5, y: b - (b - t) * m.s.P / 540, r: small ? 28 : 38}]; },
    pull(m, id, x, y) { const {small} = m, R = split(m).R, t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36); m.mem.own = 1; m.set({P: clamp(round((b - y) / (b - t) * 54) * 10, 10, 500)}, 'P'); },
    steps: [
      {
        k: '예상', h: '−1 ℃ 얼음을 아주 세게<br>누르면 어떻게 될까요?', p: '단단한 강철 통에 −1 ℃ 얼음을 넣고 200기압으로 눌러요. 온도는 −1 ℃로 지켜요.',
        s: {P: 100, k: 0}, show: [], fix: 1, ui: {squeeze: 1}, ask: ['더 단단해질 뿐이다', '녹아서 물이 된다', '더 차가워진다'],
        a: {h: '녹아서<br>물이 돼요', show: [], ui: {squeeze: 2}, p: ['보통 물질은 그렇지만 얼음은 달라요. 누르면 −1 ℃에서도 녹고, 놓으면 다시 얼어요.', '맞아요. 얼음은 누르면 −1 ℃에서도 녹고, 놓으면 다시 얼어요.', '온도는 지키고 있어요. 얼음은 누르면 −1 ℃에서도 녹고, 놓으면 다시 얼어요.']},
        go: '얼음은 왜 다를까요?',
      },
      {
        k: '부피', h: '물은 얼면<br>9% 부풀어요', p: '얼음은 분자가 빈틈 많은 모양으로 늘어서요. 그래서 물 1 kg은 1.00 L인데 얼음 1 kg은 1.09 L예요. 누르면 부피가 작은 물 쪽이 유리해져요.',
        s: {P: 100, k: 0}, show: ['v'], lit: ['k', 'v'], fix: 1, ui: {swell: 1},
      },
      {
        k: '누르기', h: '134기압을 누르면<br>1 ℃ 낮은 데서 녹아요', p: '누르면 부피가 큰 얼음의 G가 더 많이 올라가요. 1 ℃ 식혀야 다시 같아져요. 물로 갈 때 부피가 줄어서 Δv가 음수이고, 그래서 기울기도 음수예요. <b>dP/dT = L/(TΔv)</b>',
        s: {P: 140, k: 0}, show: ['v', 'r', 'T'], lit: ['v', 'r'], fix: 1, ui: {push: 1},
      },
      {
        k: '호수', h: '두꺼운 얼음 밑에는<br>영하의 호수가 있어요', p: '남극 얼음 3.8 km의 무게가 밑을 330기압 넘게 눌러요. 셈한 녹는점은 −2.5 ℃이고, 실제로 잰 호수의 온도는 약 −2.7 ℃예요.',
        s: {P: 330, k: 0}, show: ['r', 'T'], lit: ['P', 'T'], fix: 1, ui: {lake: 1},
      },
      {
        k: '스케이트', h: '스케이트 날이 눌러도<br>0.1 ℃밖에 못 낮춰요', p: '70 kg인 사람이 6 cm² 날로 서면 약 11기압이에요. 얼음이 미끄러운 까닭은 따로 있어요. 얼음 겉에는 물처럼 움직이는 얇은 층이 있고, 미끄러질 때의 마찰열도 도와요.',
        s: {P: 10, k: 0}, show: ['r', 'T'], lit: ['P', 'T'], fix: 1, ui: {skate: 1},
      },
      {
        k: '반대', h: '이산화 탄소(CO₂)는 누르면<br>녹는점이 올라가요', p: '이산화 탄소는 보통 물질처럼 녹을 때 부풀어요. 그래서 고체가 액체 속에 가라앉고, 경계선도 오른쪽으로 기울어요. 물이 특별한 쪽이에요.',
        s: {P: 400, k: 1}, b: {P: 100, k: 0}, fix: 1, ui: {oppo: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.P)}기압에서 ${s.k ? '이산화 탄소는' : '얼음은'}<br>${num(M.melt(s.P, s.k), 1)} ℃에서 녹아요`, p: '직선 위의 점을 위아래로 끌고 고체도 바꿔 보세요. 녹는열과 부피의 차이가 압력에 따라 그대로라고 보고 곧은 선으로 그렸어요.',
        s: {P: 300, k: 0}, b: {P: 100, k: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '녹는점을 1 K 올리려면<br>얼마나 더 눌러야 할까요?', p: '300 K에서 녹는 고체가 있어요. 1 kg이 녹을 때 60 kJ을 받고 부피는 0.1 L 늘어요. 1기압은 약 100 kPa이고, 1 kPa × 1 L = 1 J이에요.',
            s: {P: 100, k: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.t = 0; }, ask: ['약 2기압', '약 20기압', '약 200기압'], ok: 1,
            yes: '맞았어요. 약 20기압이에요', yp: '60000 J ÷ 300 K = 200 J/K이에요. 이것을 0.1 L로 나누면 1 K마다 2000 kPa, 곧 약 20기압이에요.',
            why: ['자리를 다시 세어 보세요. 60 kJ은 60000 J이에요.', '', '200은 J/K으로 잰 값이에요. 0.1 L로 나누고 기압으로 바꿔요.'],
          },
          {
            h: '−2 ℃ 얼음을 녹이는<br>가장 약한 압력은?', p: '1기압에서 0 ℃인 녹는점은 134기압 더 누를 때마다 1 ℃씩 내려가요. 압력을 정하고 눌러 보세요.',
            s: {P: 100, k: 0}, b: {P: 100, k: 0}, act: 'P', show: [], lit: ['P'], fix: ['k'], ui: {goal: 1, crush: 1, wait: 1}, btn: '누르기', throw: () => 2.4, after: {crush: 2, wait: 0},
            ok: m => m.s.P === 270, yes: '맞았어요. 270기압이에요', yp: '녹는점을 2 ℃ 낮추려면 134 × 2 = 268기압을 더 눌러야 해요. 260기압으로는 조금 모자라요.',
            no: ({s}) => (s.P > 270 ? '녹기는 했어요. 더 약한 압력으로도 녹는지 찾아보세요.' : `${num(s.P)}기압에서 녹는점은 ${num(M.melt(s.P), 1)} ℃예요. −2 ℃까지 내려와야 해요.`),
          },
          {
            h: '굳은 조각이 가라앉는 양초는<br>누르면 녹는점이 어떻게 될까요?', p: '녹은 양초에 굳은 양초 조각을 넣으면 바닥으로 가라앉아요. 이 양초를 세게 눌러요.',
            s: {P: 100, k: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {wax: 1}, after: {wax: 2}, then: m => { m.t = 0; }, ask: ['내려간다', '그대로다', '올라간다'], ok: 2,
            yes: '맞았어요. 올라가요', yp: '가라앉으니 고체가 더 빽빽하고, 녹을 때 부피가 늘어요. Δv가 양수라서 누르면 녹는점이 올라가고, 녹은 양초는 그 자리에서 굳어요.',
            why: ['얼음처럼 고체가 떠야 그래요. 이 조각은 가라앉아요.', '녹을 때 부피가 변하면 녹는점도 압력에 따라 변해요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m; m.w = w;
      if (ui.squeeze) return squeeze(g, w, h, m, ui.squeeze > 1);
      if (ui.swell) return swell(g, w, h, m);
      if (ui.push) return push(g, w, h, m);
      if (ui.lake) return lake(g, w, h, m);
      if (ui.skate) return skate(g, w, h, m);
      if (ui.oppo) return oppo(g, w, h, m);
      if (ui.calc) return calc(g, w, h, m, ui.calc > 1);
      if (ui.crush) return crush(g, w, h, m, ui.crush > 1);
      if (ui.wax) return wax(g, w, h, m, ui.wax > 1);
      free4(g, w, h, m);
    },
  };

  Flow.add('X31-03', {parts: [boilp, frost]});
})();
