/* X31-02 맥스웰 관계식: ① 고무줄(모양의 수, 늘이면 따뜻, 데우면 세짐) ② 기체(부피를 늘릴 때의 엔트로피를 압력으로 잰다, 이산화 탄소, 속 에너지).
   고무는 사슬의 모양 수만 생각한 이상적인 모형이다. 온도에 따른 색과 분자의 크기 · 빠르기는 보기 좋게 바꿨다. 계산은 X31-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X31_02;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, atan2} = Math;
  const LEN = '#2f6f9f', TMP = C.orange, TMPT = C.orangeT, ENT = C.plum, PULL = C.green, SAME = C.red, NUM = '#5d6b78', VOL = C.blue, PR = '#2b7d6b', INN = '#8a6100', BG = '250,249,248';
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

  /* ══ 1. 고무줄 ══ */
  const heatCol = q => (q >= 0 ? blend('#d8a45c', '#d93a25', q) : blend('#d8a45c', '#3f74c9', -q));
  /* 고리 모양 고무줄: a 에서 b 까지, 늘어날수록 가늘다. q 는 온도의 색(−1~1) */
  const band = (g, a, b, L, q, k) => {
    const d = hypot(b[0] - a[0], b[1] - a[1]), th = k * 1.25 / sqrt(L / 10), H = k * (3.6 - .45 * L / 10) + th; g.save(); g.translate(a[0], a[1]); g.rotate(atan2(b[1] - a[1], b[0] - a[0]));
    g.beginPath(); g.roundRect(-H * .35, -H / 2, d + H * .7, H, H / 2); g.lineWidth = th + 2; g.strokeStyle = 'rgba(110,70,20,.55)'; g.stroke(); g.lineWidth = th; g.strokeStyle = heatCol(q); g.stroke(); g.lineWidth = th * .25; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); g.restore();
  };
  const peg = (g, x, y, r) => { pen.dot(g, x, y, r, '#59656f'); pen.dot(g, x - r * .3, y - r * .3, r * .35, '#c9d2d9'); };
  const ruler = (g, m, x, y, k, to, lab = 1) => { const {small} = m, H = small ? 15 : 25; pen.box(g, x - 4, y, k * to + 8, H, 3, '#f4e3bd'); frame(g, x - 4, y, k * to + 8, H, 3, '#d2b57c', 1); for (let c = 0; c <= to; c += (k < 6 ? 2 : 1)) pen.line(g, [[x + c * k, y + 1], [x + c * k, y + (c % 10 ? (c % 5 ? .2 : .32) : .45) * H]], '#8a6a3a', c % 10 ? 1 : 1.8); if (lab) for (let c = 10; c <= to; c += 10) pen.text(g, `${c}${c === to ? ' cm' : ''}`, x + c * k - (c === to ? (small ? 12 : 18) : 0), y + H + (small ? 9 : 12), small ? 13 : 14, {halo: 0, c: '#6d5126', w: 600}); };
  /* 용수철저울: 왼쪽 고리가 (x, y), 힘 f N. 고리 막대가 힘만큼 빠져나온다 */
  const meter = (g, m, x, y, f, W, o = {}) => {
    const {small} = m, r = (small ? 5 : 9) + f * (small ? 1.8 : 3.6), X = x + r, H = small ? 30 : 50; pen.line(g, [[x, y], [X + 4, y]], '#77838e', small ? 2.4 : 4); peg(g, x, y, small ? 3.4 : 6); pen.box(g, X, y - H / 2, W, H, small ? 6 : 10, '#4f5f6e'); pen.box(g, X + (small ? 4 : 7), y - H * .32, W - (small ? 8 : 14), H * .64, 4, '#fff'); pen.text(g, o.hide ? '? N' : `${num(f, 2)} N`, X + W / 2, y + .5, small ? 14 : 19, {halo: 0, w: 600, c: PULL}); return X + W;
  };
  const dryer = (g, x, y, k, on, t, go = 150) => { g.save(); g.translate(x, y); pen.area(g, [[14 * k, 14 * k], [38 * k, 14 * k], [44 * k, 74 * k], [22 * k, 76 * k]], '#a8483c'); pen.box(g, -2 * k, -22 * k, 74 * k, 44 * k, 22 * k, '#c9574a'); pen.area(g, [[-34 * k, -15 * k], [6 * k, -21 * k], [6 * k, 21 * k], [-34 * k, 15 * k]], '#5d4a48'); pen.dot(g, 52 * k, 0, 12 * k, '#8f3c32'); for (let i = -1; i < 2; i++) pen.line(g, [[45 * k, i * 5 * k], [59 * k, i * 5 * k]], '#e9b6ae', 1.6 * k); g.restore(); if (on > .02) for (let i = 0; i < 24; i++) { const q = still ? i / 24 : (t * .9 + rnd(i, 3)) % 1; spot(g, x - 36 * k - (go - 36 * k) * q, y + (rnd(i, 4) - .5) * (26 + 70 * q) * k, 3.4 * k, on * .85 * sin(PI * min(1, q * 1.08))); } };
  const desk = (g, w, h, m, yf, a = '#eef0f5') => { pen.fade(g, 0, 0, w, h, a, '#fbf9f6'); if (yf) { pen.fade(g, 0, yf, w, h - yf, '#dcc09b', '#cbab83'); g.fillStyle = '#eedcc0'; g.fillRect(0, yf, w, m.small ? 3 : 6); } };
  /* 추를 매단 고무줄 */
  const hang = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 22), F = M.force(30, 300), D = [[0, 300], [1.4, 300], [3.8, 350], [7, 350], [8.6, 300]], T = on ? (still ? 350 : key(t, D)) : 300, L = M.hang(F, T), top = Z.y0 + (small ? 16 : 26), k = (yf - top - (small ? 46 : 84)) / 31, x = Z.x0 + Z.W * (small ? .36 : .38), sw = on ? 0 : still ? 0 : .035 * sin(t * 2.4);
    desk(g, w, h, m, yf); pen.box(g, x - Z.W * .2, top - (small ? 6 : 10), Z.W * .24, small ? 7 : 12, 3, '#8a949e'); pen.box(g, x - Z.W * .2, top - 4, small ? 7 : 12, yf - top + 4, 2, '#a3adb6'); pen.box(g, x - Z.W * .25, yf - (small ? 5 : 9), Z.W * .14, small ? 5 : 9, 2, '#77828d');
    /* 세운 자 */
    const rx = x + (small ? 34 : 70), rw = small ? 15 : 24; pen.box(g, rx, top - 3, rw, k * 31 + 6, 3, '#f4e3bd'); frame(g, rx, top - 3, rw, k * 31 + 6, 3, '#d2b57c', 1); for (let c = 0; c <= 30; c++) if (k > 6 || c % 2 === 0) pen.line(g, [[rx, top + c * k], [rx + (c % 10 ? (c % 5 ? .28 : .42) : .6) * rw, top + c * k]], '#8a6a3a', c % 10 ? 1 : 1.8); for (const c of [10, 20, 30]) pen.text(g, `${c}${c > 29 ? ' cm' : ''}`, rx + rw + (small ? 4 : 7), top + c * k, small ? 13 : 15, {al: 'left', c: '#6d5126', w: 600});
    const P = [x + sin(sw) * L * k, top + cos(sw) * L * k]; band(g, [x, top], P, L, (T - 300) / 50, small ? 4.6 : 8.5); peg(g, x, top, small ? 4 : 7); g.save(); g.translate(P[0], P[1]); g.rotate(-sw); peg(g, 0, 0, small ? 3.4 : 6); const s = small ? .56 : 1; pen.line(g, [[0, 0], [0, 16 * s]], '#77838e', 4 * s); pen.area(g, [[-20 * s, 16 * s], [20 * s, 16 * s], [27 * s, 60 * s], [-27 * s, 60 * s]], '#56636f'); pen.text(g, small ? '추' : '590 g', 0, 40 * s, small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); g.restore();
    pen.line(g, [[P[0] + (small ? 6 : 10), P[1]], [rx, P[1]]], LEN, small ? 1.6 : 2.4, [5, 4]); if (on) { pen.line(g, [[x - (small ? 20 : 36), top + 30 * k], [x + (small ? 20 : 36), top + 30 * k]], '#a8b2bb', 1.6, [4, 4]); pen.chip(g, `${num(L, 1)} cm`, x - (small ? 12 : 24), top + L * k * .5, small ? 14 : 18, {al: 'right', c: LEN, W: w}); }
    const dx = on ? 1 : .5 + .5 * sin(t * .9), wind = on ? (still ? 1 : clamp((T - 300) / 12, 0, 1) * (t % 8.6 < 7 ? 1 : 0)) : 0; dryer(g, Z.x0 + Z.W * (small ? .84 : .82) + (still ? 0 : (1 - dx) * (small ? 10 : 24)), top + Z.H * .34, small ? .62 : 1.2, wind, t, Z.W * (small ? .46 : .42)); if (on) pen.chip(g, `${num(T)} K`, Z.x0 + Z.W * (small ? .86 : .84), top + Z.H * .34 + (small ? 62 : 126), small ? 14 : 18, {c: TMPT, W: w}); veil(g, m.A.x0, h);
  };
  /* 사슬의 모양: 마디 열 개, 뒤로 놓인 마디 k 개. 번호마다 다른 모양 */
  const SHAPE = {};
  const shapeOf = (k, j) => { const id = `${k},${j}`; if (SHAPE[id]) return SHAPE[id]; const d = Array.from({length: 10}, (_, i) => [rnd(i + j * 13, k + 40), i]).sort((a, b) => a[0] - b[0]), s = Array(10).fill(1); for (let i = 0; i < k; i++) s[d[i][1]] = -1; const P = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < 10; i++) { if (i && s[i] !== s[i - 1]) y += rnd(i, j + 9) < .5 ? -1 : 1; x += s[i]; P.push([x, y + (s[i] !== (s[i + 1] ?? s[i]) ? 0 : 0)]); } return SHAPE[id] = P.map(([a, b], i) => [a, b - y * i / 10 + (i % 2 ? .12 : -.12) * (i && i < 10 ? 1 : 0)]); };
  const chain = (g, P, r, c, a = 1) => { g.save(); g.globalAlpha = a; pen.line(g, P, c, r * .9); P.forEach(p => pen.dot(g, p[0], p[1], r, c)); if (a > .9) P.forEach(p => pen.dot(g, p[0] - r * .3, p[1] - r * .3, r * .35, 'rgba(255,255,255,.75)')); g.restore(); };
  const shapes = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 8 : 16, H = (Z.H - gap) / 2, u = Z.W * .062, px = small ? 13 : 16, per = 1.05, t = still ? .5 : m.t; desk(g, w, h, m, 0, '#f3ecf3');
    [[4, '느슨할 때', 210], [1, '당겼을 때', 10]].forEach(([k, nm, n], i) => {
      const y = Z.y0 + i * (H + gap), cy = y + H * .56, x0 = Z.x0 + Z.W * .03 + u * (i ? 1.1 : 3.4), v = u * .55, j = floor(t / per) % 24, q = still ? 0 : ease((t / per % 1 - .62) / .38), A = shapeOf(k, j), B = shapeOf(k, (j + 1) % 24), at = P => P.map(p => [x0 + p[0] * u, cy + p[1] * v]); card(g, Z.x0, y, Z.W, H); pen.text(g, nm, Z.x0 + (small ? 10 : 20), y + (small ? 13 : 25), px + (small ? 0 : 1), {al: 'left', halo: 0, w: 600});
      for (let e = 3; e > 0; e--) { const z = (j - e + 24) % 24; chain(g, at(shapeOf(k, z)), small ? 2.4 : 4.4, '#c9a3c3', .5 - e * .12); }
      const P = A.map((p, e) => [mix(p[0], B[e][0], q) + .05 * sin(t * 7 + e * 2) * (e && e < 10 ? 1 : 0), mix(p[1], B[e][1], q) + .08 * sin(t * 6 + e) * (e && e < 10 ? 1 : 0)]); chain(g, at(P), small ? 3.4 : 6.4, ENT); const X1 = x0 + (10 - 2 * k) * u; for (const X of [x0, X1]) { pen.dot(g, X, cy, small ? 5.4 : 10, 'rgba(47,111,159,.25)'); pen.dot(g, X, cy, small ? 3.6 : 6.6, LEN); } const ys = y + H - (small ? 11 : 24); pen.span(g, x0, ys, X1, ys, LEN, small ? 2 : 3, small ? 3 : 5); if (i) { pen.arrow(g, X1 + (small ? 4 : 8), ys, X1 + (small ? 22 : 52), ys, PULL, small ? 4 : 7); pen.arrow(g, x0 - (small ? 4 : 8), ys, x0 - (small ? 22 : 50), ys, PULL, small ? 4 : 7); }
      const cx = Z.x1 - Z.W * .12; pen.text(g, `${n}가지`, cx, cy - (small ? 2 : 4), small ? 20 : 36, {halo: 0, w: 600, c: ENT});
    }); pen.text(g, small ? '마디 10개' : '마디 10개가 앞이나 뒤로만 놓인다고 보고 셌어요', Z.x1 - (small ? 10 : 20), Z.y0 + (small ? 13 : 25), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 위에는 고무줄, 아래에는 그래프나 장부 */
  const bench = m => { const {small} = m, Z = zone(m), yb = Z.y0 + Z.H * (small ? .17 : .17), x = Z.x0 + (small ? 14 : 30), k = Z.W * (small ? .6 : .62) / 40, y2 = Z.y0 + Z.H * (small ? .47 : .46); return {Z, yb, x, k, y2, H2: Z.y1 - y2, yr: yb + (small ? 17 : 34)}; };
  const WT = 10.4;
  const warmth = (g, w, h, m) => {
    const {small} = m, B = bench(m), {Z, yb, x, k, y2, H2} = B, q = still ? 2 : m.t % WT, px = small ? 13 : 16, L = q < .9 ? 10 : q < 1.25 ? mix(10, 30, ease((q - .9) / .35)) : q < 5.7 ? 30 : q < 6.05 ? mix(30, 10, ease((q - 5.7) / .35)) : 10, c = q < 3.4 ? 0 : q < 5 ? ease((q - 3.4) / 1.6) : q < 8.3 ? 0 : ease((q - 8.3) / 1.6), T = q < 5 ? mix(M.warm(L), 300, c) : mix(M.warm(L, 300, 30), 300, c), sh = M.shape(L), vib = M.CL * Math.log(T / 300); desk(g, w, h, m, 0);
    pen.box(g, x - (small ? 12 : 24), yb - (small ? 20 : 40), small ? 9 : 16, small ? 40 : 80, 2, '#8a949e'); band(g, [x, yb], [x + L * k, yb], L, (T - 300) / .8, small ? 4.6 : 9); peg(g, x, yb, small ? 4 : 7); const X = x + L * k; pen.line(g, [[X, yb], [X + (small ? 16 : 32), yb]], '#8b6a45', small ? 4 : 7); pen.box(g, X + (small ? 13 : 26), yb - (small ? 10 : 20), small ? 8 : 14, small ? 20 : 40, 3, '#a47d50'); peg(g, X, yb, small ? 3.4 : 6); ruler(g, m, x, B.yr, k, 40);
    if (c > 0 && c < 1) for (let i = 0; i < 14; i++) { const p = (m.t * .8 + rnd(i, 5)) % 1, d = q < 5 ? p : 1 - p, e = i % 2 ? 1 : -1; spot(g, x + (X - x) * (i + .5) / 14, yb + e * (small ? 9 + 15 * d : 18 + 34 * d) * (e > 0 ? .55 : 1), small ? 2.2 : 4, .9 * sin(PI * p)); }
    pen.chip(g, `${num(T - 273, 1)} ℃`, Z.x1 - (small ? 4 : 10), yb, small ? 16 : 26, {al: 'right', c: T > 300.1 ? C.red : T < 299.9 ? C.blue : C.soft, W: w}); card(g, Z.x0, y2, Z.W, H2);
    const z = y2 + H2 * .55, kk = H2 * (small ? .28 : .3) / 2.3, bar = (fx, v, nm, col, tc) => { const cx = Z.x0 + Z.W * fx, bw = Z.W * .15, Y = -v * kk; pen.box(g, cx - bw / 2, min(z, z + Y), bw, abs(Y), 3, col); pen.text(g, nm, cx, z + (v > .02 ? 1 : v < -.02 ? -1 : 1) * (small ? 11 : 20), px, {halo: 0, w: 600, c: tc}); pen.text(g, `${v > .005 ? '+' : ''}${num(v, 1)}`, cx, z + Y + (v > .02 ? -1 : v < -.02 ? 1 : -1) * (small ? 9 : 17), small ? 14 : 21, {halo: 0, w: 600, c: tc}); }; pen.line(g, [[Z.x0 + (small ? 8 : 18), z], [Z.x1 - (small ? 8 : 18), z]], '#8b97a2', 1.6);
    bar(.26, sh, '사슬의 모양', '#cf9ac8', ENT); bar(.68, vib, '분자의 떨림', '#f0a468', TMPT); pen.text(g, small ? 'mJ/K' : '엔트로피의 변화 (mJ/K)', Z.x0 + (small ? 8 : 18), y2 + (small ? 11 : 22), px, {al: 'left', halo: 0, w: 600, c: C.soft}); pen.text(g, q < .9 ? '' : q < 3.4 ? '빨리 늘였어요' : q < 5 ? '열이 빠져나가요' : q < 5.7 ? '' : q < 8.3 ? '확 놓았어요' : q < 9.9 ? '열이 들어와요' : '', Z.x1 - (small ? 8 : 18), y2 + (small ? 11 : 22), px, {al: 'right', halo: 0, w: 600, c: q < 5 ? C.red : C.blue}); pen.text(g, small ? '색은 과장했어요' : '색은 온도의 차이를 크게 나타냈어요', Z.x1 - (small ? 2 : 10), B.yr + (small ? 8 : 14), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 힘과 온도(또는 길이)의 그래프 */
  const axes = (g, m, R, o) => {
    const {small} = m, px = small ? 13 : 15, l = R.x + (small ? 26 : 46) + (o.pad ? 13 : 0), r = R.x + R.w - (small ? 12 : 26), t = R.y + (small ? 29 : 40), b = R.y + R.h - (small ? 19 : 36), X = v => l + (r - l) * (v - (o.x0 || 0)) / (o.x1 - (o.x0 || 0)), Y = v => b - (b - t) * (v - (o.y0 || 0)) / (o.y1 - (o.y0 || 0)); card(g, R.x, R.y, R.w, R.h); pen.text(g, o.ny, R.x + (small ? 7 : 14), R.y + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600, c: o.cy});
    for (const v of o.ty || []) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#eceff2', 1.2); pen.text(g, num(v), l - (small ? 3 : 7), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } (o.tx || []).forEach((v, i, A) => pen.text(g, `${num(v, o.dx || 0)}${i === A.length - 1 ? o.ux : ''}`, X(v) - (i === A.length - 1 ? (small ? 5 : 8) : 0), b + (small ? 10 : 17), px, {halo: 0, c: C.soft})); pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', 1.6); return {X, Y, l, r, t, b, px};
  };
  const curve = (f, a, b, n = 50) => Array.from({length: n + 1}, (_, i) => { const v = a + (b - a) * i / n; return f(v); });
  const stiff = (g, w, h, m) => {
    const {small, t} = m, B = bench(m), {Z, yb, x, k, y2, H2} = B, T = still ? 360 : key(t, [[0, 300], [1, 300], [4.2, 360], [6.8, 360], [8.4, 300]]), f = M.force(30, T), X = x + 30 * k, hot = (T - 300) / 60; desk(g, w, h, m, 0); pen.box(g, x - (small ? 12 : 24), yb - (small ? 20 : 40), small ? 9 : 16, small ? 40 : 80, 2, '#8a949e');
    for (let i = 0; i < 18; i++) { const p = still ? .5 : (t * .9 + rnd(i, 6)) % 1; spot(g, x + (X - x) * rnd(i, 7), yb + (small ? 26 : 56) * (1 - p), small ? 2.3 : 4.2, hot * .9 * sin(PI * p)); }
    const jt = still ? 0 : hot * (small ? .8 : 1.6) * sin(t * 15); band(g, [x, yb], [X, yb + jt * .2], 30, hot, small ? 4.6 : 9); peg(g, x, yb, small ? 4 : 7); meter(g, m, X, yb, f, small ? 62 : 120); pen.chip(g, `${num(T)} K`, x + 15 * k, yb - (small ? 21 : 42), small ? 14 : 19, {c: TMPT, W: w}); pen.text(g, small ? '30 cm로 고정' : '길이는 30 cm로 고정', Z.x1 - (small ? 4 : 10), yb, small ? 13 : 16, {al: 'right', c: LEN, w: 600});
    const cw = small ? 0 : Z.W * .36; if (cw) { card(g, Z.x0, y2, cw - 14, H2); const u = (cw - 70) / 8, P = Array.from({length: 11}, (_, i) => { const s = shapeOf(1, floor(still ? 0 : t / 1.6) % 24)[i], n = shapeOf(1, (floor(still ? 0 : t / 1.6) + 1) % 24)[i], q = still ? 0 : ease(((t / 1.6) % 1 - .7) / .3), a = (i && i < 10) ? (.1 + .34 * hot) : 0; return [Z.x0 + 28 + (mix(s[0], n[0], q) + a * .5 * sin(t * (5 + rnd(i, 8) * 4) + i * 2)) * u, y2 + H2 * .55 + (mix(s[1], n[1], q) * .6 + a * sin(t * (6 + rnd(i, 9) * 4) + i * 3)) * u]; }); chain(g, P, 7, ENT); const e = H2 * .55 + y2, xa = Z.x0 + 28, xb = xa + 8 * u, a = 16 + 24 * hot; pen.dot(g, xa, e, 9, LEN); pen.dot(g, xb, e, 9, LEN); pen.arrow(g, xa + 2, e + 42, xa + a * 1.7, e + 42, PULL, 7); pen.arrow(g, xb - 2, e + 42, xb - a * 1.7, e + 42, PULL, 7); pen.text(g, '떨릴수록 양 끝을 안으로 당겨요', Z.x0 + cw / 2 - 7, y2 + 24, 15, {halo: 0, w: 600, c: ENT}); }
    const G = axes(g, m, {x: Z.x0 + cw, y: y2, w: Z.W - cw, h: H2}, {x1: 400, y1: 8.4, ny: '당기는 힘 (N)', cy: PULL, ty: [4, 8], tx: [0, 100, 200, 300, 400], ux: ' K'}); pen.line(g, [[G.X(0), G.Y(0)], [G.X(300), G.Y(M.force(30, 300))]], 'rgba(31,127,76,.55)', small ? 1.8 : 3, [7, 6]); pen.line(g, [[G.X(300), G.Y(M.force(30, 300))], [G.X(T), G.Y(f)]], PULL, small ? 3.4 : 6); pen.dot(g, G.X(0), G.Y(0), small ? 4 : 7, PULL); pen.dot(g, G.X(T), G.Y(f), small ? 6 : 10, '#fff'); pen.dot(g, G.X(T), G.Y(f), small ? 4.6 : 8, PULL); pen.text(g, '0 K이면 0', G.X(small ? 50 : 38), G.Y(small ? 3.3 : 2.7), G.px, {al: 'center', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 두 실험이 같은 숫자를 준다 */
  const same = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 8 : 18, W = (Z.W - gap) / 2, H = Z.H - (small ? 44 : 84), q = still ? 9 : m.t % 10.6, px = small ? 13 : 16, a = ease((q - .7) / 1.6), b = ease((q - 3.6) / 1.6), end = still ? 0 : ease((q - 9.9) / .7), L = mix(29.5, 30.5, a) - end * a, T = 299.5 + b * (1 - end); desk(g, w, h, m, 0);
    [[0, '온도는 그대로, 1 cm 늘이기'], [1, '길이는 그대로, 1 K 데우기']].forEach(([i, nm]) => {
      const x = Z.x0 + i * (W + gap), cx = x + W / 2, yb = Z.y0 + H * (small ? .36 : .34), z = W * (small ? .43 : .52), x0 = x + W * .09, mag = small ? 15 : 34, X = x0 + z + (i ? 0 : (L - 30) * mag); card(g, x, Z.y0, W, H); pen.text(g, small ? (i ? '1 K 데우기' : '1 cm 늘이기') : nm, cx, Z.y0 + (small ? 14 : 27), px, {halo: 0, w: 600, c: i ? TMPT : LEN});
      band(g, [x0, yb], [X, yb], 30, i ? b * .6 : 0, small ? 4 : 7.5); peg(g, x0, yb, small ? 3.6 : 6); const act = i ? b : a, mov = act > 0 && act < 1;
      if (i) meter(g, m, X, yb, M.force(30, T), small ? 58 : 92); else { pen.line(g, [[X, yb], [X + (small ? 14 : 28), yb]], '#8b6a45', small ? 4 : 7); peg(g, X, yb, small ? 3.4 : 5.6); for (const d of [-.5, .5]) pen.line(g, [[x0 + z + d * mag, yb + (small ? 9 : 17)], [x0 + z + d * mag, yb + (small ? 17 : 30)]], LEN, small ? 1.6 : 2.6); pen.text(g, '1 cm', x0 + z, yb + (small ? 26 : 44), px, {halo: 0, w: 600, c: LEN}); }
      for (let e = 0; e < 12; e++) { const p = still ? .5 : (m.t * .9 + rnd(e, 11)) % 1, d = i ? 1 - p : p; spot(g, x0 + z * (e + .5) / 12, yb + (i ? 1 : -1) * (small ? 8 + 18 * d : 14 + 34 * d), small ? 2.2 : 4, (mov ? .95 : 0) * sin(PI * p)); }
      const y1 = Z.y0 + H * (small ? .66 : .62), y2 = Z.y0 + H * (small ? .87 : .86), on = act >= 1 ? 1 : .35 * act; g.save(); g.globalAlpha = on; if (i) { pen.text(g, small ? '힘이 세져요' : '늘어난 힘', cx, y1, px, {halo: 0, c: C.soft, w: 600}); pen.text(g, '19.3 mN', cx, y2, small ? 18 : 32, {halo: 0, w: 600, c: PULL}); } else { pen.text(g, small ? '열 57.8 mJ ÷ 300 K' : '내놓은 열 57.8 mJ ÷ 300 K', cx, y1, px, {halo: 0, c: C.soft, w: 600}); pen.text(g, '0.193 mJ/K', cx, y2, small ? 18 : 32, {halo: 0, w: 600, c: ENT}); } g.restore();
    });
    const u = still ? 1 : ease((q - 5.6) / .8) * (1 - end), y = Z.y1 - (small ? 17 : 32); g.save(); g.globalAlpha = .25 + .75 * u; pen.box(g, Z.x0, y - (small ? 17 : 30), Z.W, small ? 34 : 60, small ? 8 : 12, '#fff'); pen.text(g, small ? '0.193 mJ/K ÷ 1 cm = 19.3 mN/K' : '0.193 mJ/K ÷ 1 cm = 19.3 mJ/(K·m) = 19.3 mN/K', Z.x0 + Z.W / 2, y, small ? 15 : 23, {halo: 0, w: 600, c: SAME}); g.restore(); if (!small) pen.text(g, '1 cm는 크게 그렸어요', Z.x0 + W - 16, Z.y0 + H - 14, 14, {al: 'right', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기: 위는 고무줄, 아래는 두 그래프 */
  const free1 = (g, w, h, m) => {
    const {small, s, t, b} = m, B = bench(m), {Z, yb, x, k, y2, H2} = B, X = x + s.L * k, f = M.force(s.L, s.T), hot = (s.T - 300) / 80; desk(g, w, h, m, 0); pen.box(g, x - (small ? 12 : 24), yb - (small ? 20 : 40), small ? 9 : 16, small ? 40 : 80, 2, '#8a949e'); for (let i = 0; i < 14; i++) { const p = still ? .5 : (t * .7 + rnd(i, 6)) % 1; if (hot > .02) spot(g, x + (X - x) * rnd(i, 7), yb + (small ? 15 : 30) * (1 - p), small ? 2.2 : 3.8, hot * .9 * sin(PI * p)); } const amp = (small ? .7 : 1.5) * (s.T - 260) / 120; band(g, [x, yb], [X, yb + (still ? 0 : amp * .25 * sin(t * 14))], s.L, hot, small ? 4.6 : 9); peg(g, x, yb, small ? 4 : 7); meter(g, m, X, yb, f, small ? 60 : 112); ruler(g, m, x, B.yr, k, 40);
    const gp = small ? 6 : 14, W = (Z.W - gp) / 2, P = axes(g, m, {x: Z.x0, y: y2, w: W, h: H2}, {x0: 10, x1: 40, y0: -5.4, y1: 0, ny: small ? '모양 S (mJ/K)' : '모양의 엔트로피 (mJ/K)', cy: ENT, ty: [-4, -2, 0], tx: [10, 20, 30, 40], ux: ' cm'}), Q = axes(g, m, {x: Z.x0 + W + gp, y: y2, w: W, h: H2}, {x0: 10, x1: 40, y1: 11.2, ny: '당기는 힘 (N)', cy: PULL, ty: [5, 10], tx: [10, 20, 30, 40], ux: ' cm'});
    pen.line(g, curve(v => [P.X(v), P.Y(M.shape(v))], 10, 40), ENT, small ? 2.4 : 4); if (s.T !== b.T) pen.line(g, curve(v => [Q.X(v), Q.Y(M.force(v, b.T))], 10, 40), 'rgba(110,125,138,.6)', small ? 1.8 : 2.6, [6, 5]); pen.line(g, curve(v => [Q.X(v), Q.Y(M.force(v, s.T))], 10, 40), PULL, small ? 2.4 : 4); for (const [A, v, c] of [[P, M.shape(s.L), ENT], [Q, f, PULL]]) { pen.dot(g, A.X(s.L), A.Y(v), small ? 6 : 10, '#fff'); pen.dot(g, A.X(s.L), A.Y(v), small ? 4.6 : 8, c); }
    pen.chip(g, `${num(s.T)} K`, Z.x1 - (small ? 2 : 8), yb, small ? 14 : 20, {al: 'right', c: TMPT, W: w}); for (const K of rubber.knobs(m)) pen.knob(g, K.x, K.y, LEN, 'x', m.hot === 'L' || m.hold === 'L', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제의 장치: 탁자 위의 두 기둥과 전열판. hot 은 전열판이 달아오른 정도 */
  const rig = (g, w, h, m, o) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 10 : 24), x0 = Z.x0 + Z.W * .1, yb = Z.y0 + Z.H * o.y, pole = (x, y) => { pen.box(g, x - (small ? 3 : 5), y, small ? 6 : 10, yf - y, 2, '#a3adb6'); pen.box(g, x - (small ? 14 : 28), yf - (small ? 4 : 8), small ? 28 : 56, small ? 4 : 8, 2, '#77828d'); }; desk(g, w, h, m, yf); pole(x0 - (small ? 8 : 16), yb - (small ? 20 : 40)); if (o.X2) pole(o.X2, yb); pen.box(g, x0 - (small ? 13 : 25), yb - (small ? 22 : 44), small ? 10 : 18, small ? 44 : 88, 3, '#77828d');
    if (o.hot != null) { const a = x0 + o.k * .16, b = x0 + o.k * .84, y = yb + Z.H * .24, H = small ? 9 : 17; pen.box(g, a, y, b - a, H, 3, '#4b5661'); pen.box(g, a + 4, y - (small ? 3 : 5), b - a - 8, small ? 4 : 7, 2, blend('#8d6a5c', '#ff5a2a', o.hot)); for (const x of [a + (b - a) * .15, a + (b - a) * .85]) pen.box(g, x - 3, y + H, small ? 4 : 7, yf - y - H, 0, '#77828d'); if (o.hot > .02) for (let i = 0; i < 20; i++) { const q = still ? .5 : (t * .8 + rnd(i, 6)) % 1; spot(g, a + (b - a) * rnd(i, 7), mix(y - 5, yb + (small ? 9 : 18), q), small ? 2.4 : 4.6, o.hot * .9 * sin(PI * q)); } }
    return {Z, x0, yb, yf, X: x0 + o.k};
  };
  /* 문제 1: 1 K 에 0.02 N 세지는 고무줄 */
  const calo = (g, w, h, m, on) => {
    const {small, t} = m, Z0 = zone(m), k = Z0.W * .5, px = small ? 14 : 19, mag = small ? 36 : 84, bk = small ? 5.6 : 12;
    if (on) { const q = still ? 5 : t % 7, a = q < .8 ? 0 : q < 6.3 ? ease((q - .8) / 2) : 1 - ease((q - 6.3) / .6), mov = a > 0 && a < 1 && q < 4, R = rig(g, w, h, m, {y: .46, k}), {Z, x0, yb, yf} = R, X = R.X + a * mag;
      pen.box(g, x0 - (small ? 2 : 4), yb - Z.H * .2, k + mag + (small ? 26 : 56), yf - yb + Z.H * .2, 6, 'rgba(150,200,238,.45)'); frame(g, x0 - (small ? 2 : 4), yb - Z.H * .2, k + mag + (small ? 26 : 56), yf - yb + Z.H * .2, 6, '#9db9cf', small ? 1.6 : 3); band(g, [x0 + (small ? 6 : 12), yb], [X, yb], 30, 0, bk); peg(g, x0 + (small ? 6 : 12), yb, small ? 4 : 8); pen.line(g, [[X, yb], [X + (small ? 32 : 66), yb]], '#8b6a45', small ? 5 : 9); peg(g, X, yb, small ? 4 : 8);
      for (let e = 0; e < 20; e++) { const p = (t * .8 + rnd(e, 11)) % 1; spot(g, x0 + (X - x0) * (e + .8) / 20, yb + (e % 2 ? 1 : -1) * (small ? 11 + 22 * p : 22 + 48 * p), small ? 2.4 : 5, (mov || still ? .95 : 0) * sin(PI * p)); } const ys = yb + (small ? 24 : 50); pen.span(g, x0 + k, ys, x0 + k + mag, ys, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.text(g, '1 cm', x0 + k + mag / 2, ys + (small ? 15 : 26), px, {halo: 0, w: 600, c: LEN}); pen.text(g, small ? '물 300 K' : '물통 300 K', x0 + (small ? 34 : 74), yf - (small ? 13 : 26), small ? 13 : 17, {halo: 0, w: 600, c: '#1f5f92'});
      if (a >= 1) pen.chip(g, '열 60 mJ', x0 + k * .5, Z.y0 + (small ? 18 : 36), small ? 18 : 30, {c: TMPT, W: w}); if (!small) pen.text(g, '1 cm는 크게 그렸어요', Z.x1, Z.y0 + 24, 14, {al: 'right', halo: 0, c: C.soft}); }
    else { const T = still ? 301 : key(t, [[0, 300], [1, 300], [2.6, 301], [4.6, 301], [6, 300]]), mw = small ? 66 : 140, R = rig(g, w, h, m, {y: .36, k, hot: T - 300, X2: Z0.x0 + Z0.W * .1 + k + (small ? 50 : 105)}), {Z, x0, yb, X} = R; band(g, [x0, yb], [X, yb], 30, (T - 300) * .5, bk); peg(g, x0, yb, small ? 4 : 8); meter(g, m, X, yb, 6 + .02 * (T - 300), mw); pen.chip(g, `${num(T, 1)} K`, x0 + k * .5, Z.y0 + (small ? 18 : 36), px, {c: TMPT, W: w}); } veil(g, m.A.x0, h);
  };
  /* 문제 2: 힘이 1.2배 */
  const goal = (g, w, h, m, on) => {
    const {small, s, ui, t} = m, Z0 = zone(m), k = Z0.W * (small ? .46 : .5), go = on || ui.wait === 0, T = on ? 360 : s.T, u = go && !on && !still ? ease(t / 1.2) : 1, F0 = M.force(30, 300), f = go ? M.force(30, mix(300, T, u)) : F0, hot = (T - 300) / 80, px = small ? 13 : 17, R = rig(g, w, h, m, {y: small ? .25 : .25, k, hot: max(0, hot), X2: Z0.x0 + Z0.W * .1 + k + (small ? 50 : 105)}), {Z, x0, yb, X} = R;
    band(g, [x0, yb], [X, yb + (still ? 0 : .6 * sin(t * 13))], 30, hot, small ? 5.6 : 12); peg(g, x0, yb, small ? 4 : 8); meter(g, m, X, yb, f, small ? 66 : 140, {hide: !go && T !== 300}); pen.chip(g, `${num(T)} K = ${num(T - 273)} ℃`, x0 + k * .5, yb - (small ? 31 : 62), small ? 14 : 19, {c: TMPT, W: w});
    /* 힘의 눈금 */
    const y0 = Z.y0 + Z.H * .63, H = Z.y1 - y0; card(g, Z.x0, y0, Z.W, H); const l = Z.x0 + Z.W * .07, r = Z.x1 - Z.W * .07, y = y0 + H * .52, P = v => l + (r - l) * (v - 5) / 3, e = small ? 6 : 11; pen.box(g, l, y - e, r - l, e * 2, e, '#e7ecef'); pen.box(g, l, y - e, P(f) - l, e * 2, e, '#7fbb98'); for (const [v, n, c] of [[F0, '처음 5.78 N', C.soft], [F0 * 1.2, '1.2배', SAME]]) { pen.line(g, [[P(v), y - e * 1.7], [P(v), y + e * 1.7]], c, small ? 2.4 : 4); pen.text(g, n, P(v), y - (small ? 20 : 38), px, {halo: 0, w: 600, c}); } if (go && u >= 1) pen.text(g, `${num(f / F0, 2)}배`, P(f), y + (small ? 21 : 40), small ? 15 : 23, {halo: 0, w: 600, c: PULL}); veil(g, m.A.x0, h);
  };
  /* 문제 3: 강철줄. 돋보기 속은 원자들 */
  const wire = (g, w, h, m, on) => {
    const {small, t} = m, Z0 = zone(m), k = Z0.W * (small ? .4 : .42), px = small ? 13 : 18, D = small ? 13 : 30, q = still ? 2.4 : t % 8, a = !on ? 0 : q < .9 ? 0 : q < 1.15 ? ease((q - .9) / .25) : q < 7 ? 1 : 1 - ease((q - 7) / .6), c = !on || q < 3.6 ? 0 : ease((q - 3.6) / 2), cold = a * (1 - c) * (q < 7 ? 1 : 0), hq = on ? 0 : still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [5, 1], [6.6, 0]]);
    const R = rig(g, w, h, m, {y: .36, k, hot: on ? null : hq, X2: on ? 0 : Z0.x0 + Z0.W * .1 + k + (small ? 42 : 90)}), {Z, x0, yb} = R, X = R.X + a * D, sag = hq * (small ? 4 : 9), P = curve(u => [mix(x0, X, u), yb + sag * 4 * u * (1 - u)], 0, 1, 30), col = on ? blend('#a9b6c2', '#3f74c9', cold) : blend('#a9b6c2', '#d93a25', hq);
    pen.line(g, [[Z.x1 - min(Z.W * .145, Z.H * .26) * 1.8, Z.y0 + Z.H * (small ? .6 : .5)], [x0 + k * .8, yb + 4]], 'rgba(110,120,130,.55)', 1.4); pen.line(g, P, '#3e4a55', small ? 5.4 : 11); pen.line(g, P, col, small ? 3.8 : 8); pen.line(g, P, 'rgba(255,255,255,.6)', small ? 1 : 2); peg(g, x0, yb, small ? 4 : 8); peg(g, X, yb, small ? 4 : 8);
    if (on) { pen.line(g, [[X, yb], [X + (small ? 20 : 44), yb]], '#8b6a45', small ? 5 : 9); if (a > .5) pen.arrow(g, X + (small ? 22 : 50), yb, X + (small ? 42 : 100), yb, PULL, small ? 5 : 9); if (c > 0 && c < 1) for (let i = 0; i < 16; i++) { const p = (t * .8 + rnd(i, 5)) % 1; spot(g, x0 + k * (i + .5) / 16, yb + (i % 2 ? 1 : -1) * (small ? 8 + 26 * (1 - p) : 16 + 54 * (1 - p)), small ? 2.4 : 4.6, .9 * sin(PI * p)); } }
    else { const r = small ? 9 : 20; pen.line(g, [[X, yb], [X + r, yb]], '#77838e', small ? 2.4 : 4); pen.box(g, X + r, yb - (small ? 15 : 26), small ? 56 : 116, small ? 30 : 52, small ? 6 : 10, '#4f5f6e'); pen.box(g, X + r + (small ? 4 : 7), yb - (small ? 10 : 17), (small ? 56 : 116) - (small ? 8 : 14), small ? 20 : 34, 4, '#fff'); pen.text(g, `${num(mix(50, 38, hq))} N`, X + r + (small ? 28 : 58), yb + .5, small ? 14 : 20, {halo: 0, w: 600, c: PULL}); }
    pen.chip(g, on ? (cold > .3 ? '조금 차가워졌어요' : a > .5 && c >= 1 ? '다시 27 ℃' : '27 ℃') : hq > .5 ? '힘이 약해져요' : '팽팽한 강철줄', x0 + k * .5, Z.y0 + (small ? 16 : 34), px, {c: on ? (cold > .3 ? C.blue : C.soft) : TMPT, W: w});
    /* 원자의 줄 */
    const r = min(Z.W * .145, Z.H * .26), cx = Z.x1 - r - 2, cy = Z.y0 + Z.H * (small ? .62 : .52), gx = r * .46 * (1 + .22 * a), gy = r * .46, vib = (.035 + .035 * hq - .022 * cold) * r; g.save(); pen.dot(g, cx, cy, r, '#fff'); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) pen.ball(g, cx + i * gx + (still ? 0 : vib * sin(t * 9 + i * 2.3 + j)), cy + j * gy + (still ? 0 : vib * sin(t * 8 + i + j * 3.1)), r * .17, '#8ea0b2'); g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#77828d'; g.lineWidth = small ? 2.4 : 4; g.stroke(); pen.text(g, on && a > .5 ? '사이가 벌어져요' : '원자들', cx, cy + r + (small ? 11 : 20), small ? 13 : 16, {w: 600, c: ENT});
    if (!small || on) pen.text(g, small ? '색과 크기는 과장' : '색과 늘어난 길이는 크게 나타냈어요', Z.x0 + (small ? 4 : 10), Z.y1 - 2, small ? 13 : 14, {al: 'left', halo: 0, c: '#5b4024'}); veil(g, m.A.x0, h);
  };

  const rubber = {
    k: '고무줄', nick: '늘이면 따뜻해지는 고무줄',
    s: {L: 30, T: 300}, b: {L: 30, T: 300}, act: 'L', cols: '1fr 1.1fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '늘인 길이', u: 'cm', min: 10, max: 40, step: 1, x0: 10, c: LEN},
      T: {i: 1, at: [0, 1], n: '고무줄의 온도', u: 'K', min: 280, max: 380, step: 10, x0: 280, c: TMP, t: TMPT},
      S: {at: [1, 0], n: '모양의 엔트로피 변화', u: 'mJ/K', d: 2, c: ENT, f: s => M.shape(s.L), lo: () => -5.4, hi: () => .6, tag: () => '', e: s => `원래의 ${tint(LEN, `${trim(s.L / 10, 1)}배`)}로 늘였어요`},
      f: {at: [1, 1], n: '당기는 힘', u: 'N', d: 2, c: PULL, f: s => M.force(s.L, s.T), lo: () => 0, hi: () => 11, e: s => `300 K의 힘 × ${tint(TMPT, num(s.T))} ÷ 300`},
      r: {at: [2, .5], n: '1 K마다 세지는 힘', u: 'mN/K', d: 1, c: SAME, f: s => M.coef(s.L), lo: () => 0, hi: () => 29, e: s => `1 cm마다 줄어드는 엔트로피 ${tint(ENT, `${num(M.coef(s.L) / 100, 3)} mJ/K`)}`},
    },
    l: [['L', 'S', '당기면 모양의 수가 줄어요'], ['L', 'f'], ['T', 'f'], ['S', 'r'], ['f', 'r']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const B = bench(m); return [{id: 'L', x: B.x + m.s.L * B.k, y: B.yb, r: m.small ? 28 : 38}]; },
    pull(m, id, x) { const B = bench(m); m.mem.own = 1; m.set({L: clamp(round((x - B.x) / B.k), 10, 40)}, 'L'); },
    steps: [
      {
        k: '예상', h: '추를 매단 고무줄을<br>데우면 어떻게 될까요?', p: '원래 길이가 10 cm인 고무줄이 590 g 추에 당겨져 30 cm로 늘어나 있어요. 더운 바람을 불어 300 K에서 350 K로 데울 거예요.',
        s: {L: 30, T: 300}, show: [], fix: 1, ui: {hang: 1}, ask: ['더 늘어난다', '그대로다', '줄어들어 추를 올린다'],
        a: {h: '줄어들면서<br>추를 들어 올려요', show: [], ui: {hang: 2}, p: ['쇠나 유리는 데우면 늘어나지요. 팽팽한 고무줄은 거꾸로 30 cm에서 26 cm로 줄어요.', '30 cm에서 26 cm로 줄어요. 데우면 고무줄이 더 세게 당기기 때문이에요.', '맞아요. 30 cm에서 26 cm로 줄어요. 데우면 고무줄이 더 세게 당겨요.']},
        go: '왜 세게 당길까요?',
      },
      {
        k: '모양', h: '당기면 사슬이 만들 수 있는<br>모양이 줄어요', p: '고무는 긴 사슬 분자로 되어 있어요. 느슨하면 이리저리 접힌 모양이 아주 많고, 양 끝을 당기면 거의 펴진 모양 몇 가지만 남아요. 모양의 수가 줄면 엔트로피도 줄어요.',
        s: {L: 30, T: 300}, show: ['S'], lit: ['L', 'S'], fix: 1, ui: {shapes: 1},
      },
      {
        k: '따뜻', h: '빨리 늘이면 따뜻해지고<br>확 놓으면 차가워져요', p: '열이 드나들 새 없이 늘이면 전체 엔트로피는 그대로예요. 사슬의 모양에서 줄어든 만큼 분자의 떨림으로 옮겨 가서 0.8 ℃ 올라요. 입술에 대 보면 느껴져요.',
        s: {L: 30, T: 300}, show: ['S'], lit: ['L', 'S'], fix: 1, ui: {warm: 1},
      },
      {
        k: '세짐', h: '데우면 고무줄이<br>더 세게 당겨요', p: '분자가 세게 떨수록 사슬은 더 세게 오므라들려고 해요. 길이를 30 cm로 붙잡아 두면 힘이 절대 온도에 비례해서 세져요. 모양의 수만 생각한 이상적인 고무예요.',
        s: {L: 30, T: 300}, act: 'T', show: ['S', 'f'], lit: ['T', 'f'], fix: 1, ui: {stiff: 1},
      },
      {
        k: '합치기', h: '다른 두 실험이<br>같은 숫자를 줘요', p: '늘일 때 주는 엔트로피와 데울 때 세지는 힘은 한 관계식의 양쪽이에요. 하나를 재면 다른 하나를 알아요. <b>(∂S/∂L)<sub>T</sub> = −(∂f/∂T)<sub>L</sub></b>',
        s: {L: 30, T: 300}, fix: 1, ui: {same: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.L < 10.5 ? '늘이지 않은 고무줄은<br>당기지 않아요' : `${num(s.L)} cm로 늘이면<br>1 K마다 ${num(M.coef(s.L), 1)} mN씩 세져요`), p: '고무줄의 끝을 끌어 늘이고 온도도 바꿔 보세요. 힘은 길이와 온도를 모두 따르지만 모양의 엔트로피는 길이만 따라요.',
        s: {L: 20, T: 340}, b: {L: 30, T: 300}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '300 K에서 1 cm 더 늘이면<br>내놓는 열은?', p: '길이를 붙잡고 데우면 이 고무줄의 힘은 1 K마다 0.02 N씩 세져요. 이번에는 온도를 300 K으로 두고 천천히 1 cm 더 늘여요.',
            s: {L: 30, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {calo: 1}, after: {calo: 2}, then: m => { m.t = 0; }, ask: ['0.2 mJ', '6 mJ', '60 mJ'], ok: 2,
            yes: '맞았어요. 60 mJ이에요', yp: '관계식에서 1 m마다 줄어드는 엔트로피가 0.02 J/K이니 1 cm면 0.0002 J/K이에요. 여기에 300 K을 곱하면 내놓는 열은 0.06 J이에요.',
            why: ['엔트로피가 줄어든 만큼(0.2 mJ/K)이에요. 열은 여기에 온도를 곱해요.', '자리가 하나 달라요. 1 cm는 0.01 m예요.', ''],
          },
          {
            h: '힘이 처음의 1.2배가<br>되도록 데우세요', p: '길이를 30 cm로 붙잡아 둔 고무줄의 처음 온도는 300 K, 곧 27 ℃예요. 온도를 정하고 확인해 보세요.',
            s: {L: 30, T: 300}, b: {L: 30, T: 300}, act: 'T', show: [], lit: ['T'], fix: ['L'], ui: {goal: 1, wait: 1}, btn: '힘 재기', throw: () => 1.6, after: {goal: 2, wait: 0},
            ok: m => m.s.T === 360, yes: '맞았어요. 360 K이에요', yp: '힘은 절대 온도에 비례하니 300 × 1.2 = 360 K, 곧 87 ℃예요. 27 ℃의 1.2배인 32 ℃로 데우면 힘은 2%도 세지지 않아요.',
            no: ({s}) => (s.T === 300 ? '아직 데우지 않았어요. 온도를 올려 보세요.' : `${num(s.T / 300, 2)}배가 됐어요. 1.2배가 되어야 해요.`),
          },
          {
            h: '팽팽한 강철줄을 확 당기면<br>온도는 어떻게 될까요?', p: '강철줄은 고무줄과 달라요. 길이를 붙잡고 데우면 당기는 힘이 오히려 약해져요.',
            s: {L: 30, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {wire: 1}, after: {wire: 2}, then: m => { m.t = 0; }, ask: ['조금 따뜻해진다', '그대로다', '조금 차가워진다'], ok: 2,
            yes: '맞았어요. 조금 차가워져요', yp: '데울 때 힘이 약해지니 (∂f/∂T)가 음수예요. 그러면 늘일 때 엔트로피는 늘어요. 빨리 당기면 그만큼을 떨림에서 가져와 온도가 내려가요.',
            why: ['고무줄은 그렇지요. 강철줄은 데울 때 힘이 변하는 쪽이 고무줄과 거꾸로예요.', '데울 때 힘이 변하는 물체는 늘일 때 엔트로피도 변해요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.hang) return hang(g, w, h, m, ui.hang > 1);
      if (ui.shapes) return shapes(g, w, h, m);
      if (ui.warm) return warmth(g, w, h, m);
      if (ui.stiff) return stiff(g, w, h, m);
      if (ui.same) return same(g, w, h, m);
      if (ui.calo) return calo(g, w, h, m, ui.calo > 1);
      if (ui.goal) return goal(g, w, h, m, ui.goal > 1);
      if (ui.wire) return wire(g, w, h, m, ui.wire > 1);
      free1(g, w, h, m);
    },
  };

  /* ══ 2. 기체 ══ */
  const GAS = ['이상 기체', '이산화 탄소'], WALL = '#5f7183';
  /* 온도가 변하는 동안 분자가 지나온 위상: 빠르기는 절대 온도의 제곱근에 비례 */
  const phase = (t, K, T0 = 300) => { const P = K[K.length - 1][0], n = 48, s = a => { let v = 0; for (let i = 0; i < n; i++) v += sqrt(key(a * (i + .5) / n * .99999, K) / T0); return v * a / n; }; return floor(t / P) * s(P) + s(t % P); };
  /* 기체가 든 통. 왼쪽 끝이 x, 가운데 높이 y. rigid 면 막힌 통, 아니면 피스톤 */
  const SEED = (() => { let s = 20241; const r = () => { s = (s + 0x6D2B79F5) | 0; let v = Math.imul(s ^ (s >>> 15), 1 | s); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; }; return Array.from({length: 40}, (_, i) => [(i * .618 + .07) % 1, .07 + .12 * r(), r(), .1 + .16 * r(), r() < .5 ? 1 : -1, r() < .5 ? 1 : -1]); })();
  const tube = (g, m, o) => {
    const {small} = m, th = small ? 4 : 8, {x, y, H, L} = o, full = o.full || L, r = o.r || (small ? 3.2 : 6), hot = clamp(((o.T || 300) - 300) / 100, -1, 1), col = hot >= 0 ? blend('#4f86c6', '#e0452c', hot * (o.hk || 1)) : '#4f86c6';
    pen.box(g, x - th, y - H / 2 - th, full + th * (o.rigid ? 2 : 1), H + th * 2, small ? 5 : 8, WALL); pen.box(g, x, y - H / 2, full + (o.rigid ? 0 : th), H, 2, o.rigid ? '#fbfcfe' : '#e4e9ee'); pen.box(g, x, y - H / 2, L, H, 2, blend('#eef5fc', '#fde6de', hot * (o.hk || 1))); if (o.mark) { g.fillStyle = 'rgba(47,110,173,.16)'; g.fillRect(x + o.mark, y - H / 2, max(0, L - o.mark), H); pen.line(g, [[x + o.mark, y - H / 2], [x + o.mark, y + H / 2]], VOL, small ? 1.4 : 2, [5, 4]); }
    const n = o.n || 14, ph = (o.ph ?? m.t) * (o.v || 1);
    for (let i = 0; i < n; i++) { const q = SEED[i], a = tri(q[0] + ph * q[1] * q[4]), b = tri(q[2] + ph * q[3] * q[5]), X = x + r * 1.4 + (L - r * 2.8) * a, Y = y - H / 2 + r * 1.4 + (H - r * 2.8) * b; if (o.co2) co2(g, X, Y, r * .9, rnd(i, 25) * 6 + ph * (.4 + rnd(i, 26)) * (i % 2 ? 1 : -1)); else { pen.dot(g, X, Y, r, col); pen.dot(g, X - r * .3, Y - r * .32, r * .34, 'rgba(255,255,255,.7)'); } }
    if (!o.rigid) { const pw = small ? 7 : 14, X = x + L; pen.box(g, X + pw, y - (small ? 3 : 6), (o.rod ?? 40), small ? 6 : 12, 2, '#9aa6b1'); pen.box(g, X, y - H / 2 + 1, pw, H - 2, 2, '#77838e'); pen.box(g, X + pw + (o.rod ?? 40), y - (small ? 9 : 17), small ? 6 : 11, small ? 18 : 34, 3, '#8b6a45'); }
  };
  const co2 = (g, x, y, r, a) => { const d = r * 1.15; for (const e of [-1, 1]) pen.dot(g, x + e * d * cos(a), y + e * d * sin(a), r * .82, '#d9534a'); pen.dot(g, x, y, r, '#59636d'); pen.dot(g, x - r * .3, y - r * .3, r * .3, 'rgba(255,255,255,.7)'); };
  /* 바늘 압력계. q 는 0~1 */
  const dial = (g, x, y, r, q, u) => { pen.dot(g, x, y, r + r * .16, '#5f7183'); pen.dot(g, x, y, r, '#fff'); for (let i = 0; i < 9; i++) { const a = PI * (.8 + 1.4 * i / 8); pen.line(g, [[x + r * .74 * cos(a), y + r * .74 * sin(a)], [x + r * .9 * cos(a), y + r * .9 * sin(a)]], '#5d6b78', max(1, r * .05)); } const a = PI * (.8 + 1.4 * clamp(q, 0, 1)); pen.line(g, [[x - r * .16 * cos(a), y - r * .16 * sin(a)], [x + r * .7 * cos(a), y + r * .7 * sin(a)]], SAME, max(2, r * .09)); pen.dot(g, x, y, r * .12, SAME); if (u) pen.text(g, u, x, y + r * .56, max(13, r * .34), {halo: 0, c: C.soft, w: 600}); };
  /* 들어오는 열(d = 1)과 나가는 열(d = −1): 통의 아래위에서 */
  const warms = (g, m, x, y, L, H, a, n = 16) => { const {small, t} = m; if (a < .02) return; for (let i = 0; i < n; i++) { const p = still ? .5 : (t * .85 + rnd(i, 31)) % 1, e = i % 2 ? 1 : -1, d = small ? 24 : 44; spot(g, x + L * (i + .5) / n, y + e * (H / 2 + (small ? 6 : 12) + d * (1 - p)), small ? 2.4 : 4.6, .95 * a * sin(PI * p)); } };
  /* 예상: 두 장치 */
  const TW = [[0, 0], [1, 0], [2.8, 1], [5, 1], [6.6, 0]];
  const twin = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 18), gap = small ? 8 : 18, W = (Z.W - gap) / 2, q = still ? 1 : key(t, TW), mv = still ? 1 : (t % 6.6 > 1 && t % 6.6 < 2.8 ? 1 : 0), px = small ? 13 : 17, yc = Z.y0 + Z.H * (small ? .44 : .42), H = Z.H * (small ? .17 : .19); desk(g, w, h, m, yf);
    for (const i of [0, 1]) {
      const x = Z.x0 + i * (W + gap), L = W * (small ? .44 : .46), X = x + W * .16; pen.text(g, i ? (small ? '막고 데우기' : '부피를 막고 데우기') : (small ? '조금 늘리기' : '온도를 두고 조금 늘리기'), x + W / 2, Z.y0 + (small ? 11 : 20), px, {halo: 0, w: 600, c: i ? TMPT : VOL});
      if (i) { const hy = yf - (small ? 18 : 36); pen.box(g, X - 4, hy, L + 8, small ? 8 : 15, 3, '#4b5661'); pen.box(g, X, hy - (small ? 3 : 5), L, small ? 4 : 7, 2, blend('#8d6a5c', '#ff5a2a', mv)); for (const e of [.12, .88]) pen.box(g, X + L * e - 3, hy + 6, small ? 4 : 7, yf - hy - 6, 0, '#77828d'); if (mv) for (let e = 0; e < 14; e++) { const p = still ? .5 : (t * .8 + rnd(e, 33)) % 1; spot(g, X + L * rnd(e, 34), mix(hy - 5, yc + H / 2 + (small ? 8 : 15), p), small ? 2.4 : 4.4, .9 * sin(PI * p)); } for (const e of [.06, .94]) pen.box(g, X + L * e - 3, yc + H / 2, small ? 3 : 6, yf - yc - H / 2, 0, '#98a4ae'); tube(g, m, {x: X, y: yc, L, H, rigid: 1, T: 300 + 40 * q, n: 12}); const r = small ? 15 : 30, dx = X + L + (small ? 26 : 50); pen.line(g, [[X + L, yc], [dx, yc]], WALL, small ? 4 : 7); dial(g, dx, yc, r, .35 + .3 * q); }
      else { const by = yc - H / 2 - (small ? 26 : 48), bh = yf - by; pen.box(g, x + W * .04, by, W * .76, bh, 6, 'rgba(150,200,238,.5)'); frame(g, x + W * .04, by, W * .76, bh, 6, '#9db9cf', small ? 1.6 : 3); tube(g, m, {x: X, y: yc, L: L * (.86 + .14 * q), full: L, H, n: 12, rod: W * .18}); warms(g, m, X, yc, L * .9, H, mv, 14); pen.text(g, small ? '물 300 K' : '물통 300 K', x + W * .42, yf - (small ? 11 : 22), small ? 13 : 16, {halo: 0, w: 600, c: '#1f5f92'}); }
      if (on) pen.chip(g, i ? '16.6 kPa/K' : '16.6 J/K/L', x + W * (i ? .42 : .42), Z.y0 + (small ? 35 : 58), small ? 15 : 24, {c: i ? PR : ENT, W: w});
    } if (!small) pen.text(g, '움직임은 크게 나타냈어요', Z.x0 + W * .42, yf + 21, 14, {halo: 0, c: '#5b4024'}); veil(g, m.A.x0, h);
  };
  /* 압력: 두 통과 P–T 직선 */
  const HEAT = [[0, 300], [.9, 300], [4.2, 400], [6.6, 400], [8.2, 300]];
  const tanks = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), T = still ? 400 : key(t, HEAT), ph = still ? 3 : phase(t, HEAT), px = small ? 13 : 16; desk(g, w, h, m, 0);
    const lw = small ? Z.W : Z.W * .42, bh = small ? Z.H * .36 : Z.H, U = small ? lw * .18 : lw * .34, HH = small ? bh * .46 : Z.H * .15;
    [[.5, '#c76a1f', 0], [1, VOL, 1]].forEach(([V, c, i]) => { const x = small ? Z.x0 + (i ? lw * .4 : lw * .02) + 4 : Z.x0 + 16, y = small ? Z.y0 + bh * .42 : Z.y0 + Z.H * (i ? .7 : .22), L = U * V * 2 * (small ? .9 : 1); tube(g, m, {x, y, L, H: HH, rigid: 1, T, ph, n: 14}); const r = small ? 12 : 26, dx = x + L + (small ? 20 : 44); pen.line(g, [[x + L, y], [dx, y]], WALL, small ? 3 : 6); dial(g, dx, y, r, M.press(V, T) / 7200); pen.text(g, `${trim(V, 1)} L`, x + L / 2, y + HH / 2 + (small ? 14 : 26), px + (small ? 0 : 2), {w: 600, c}); });
    const G = axes(g, m, small ? {x: Z.x0, y: Z.y0 + bh, w: Z.W, h: Z.H - bh} : {x: Z.x0 + lw + 14, y: Z.y0, w: Z.W - lw - 14, h: Z.H}, {x1: 450, y1: 7400, ny: '압력 (kPa)', cy: PR, pad: 1, ty: [3000, 6000], tx: [0, 100, 200, 300, 400], ux: ' K'});
    for (const [V, c, nm] of [[.5, '#c76a1f', '16.6'], [1, VOL, '8.3']]) { const p = M.press(V, T); pen.line(g, [[G.X(0), G.Y(0)], [G.X(300), G.Y(M.press(V, 300))]], c, small ? 1.6 : 2.6, [6, 6]); pen.line(g, [[G.X(300), G.Y(M.press(V, 300))], [G.X(T), G.Y(p)]], c, small ? 3.2 : 5.5); pen.dot(g, G.X(T), G.Y(p), small ? 5.6 : 9, '#fff'); pen.dot(g, G.X(T), G.Y(p), small ? 4.2 : 7, c); pen.text(g, `1 K마다 ${nm} kPa`, V < 1 ? G.X(215) - (small ? 8 : 16) : G.X(335), G.Y(M.press(V, V < 1 ? 215 : 335)) + (V < 1 ? -2 : small ? 19 : 42), px, {w: 600, c, al: V < 1 ? 'right' : 'center'}); } pen.chip(g, `${num(T)} K`, small ? Z.x1 - 2 : Z.x0 + 16 + lw * .2, small ? Z.y0 + bh * .42 : Z.y0 + Z.H * .47, small ? 14 : 20, {al: small ? 'right' : 'center', c: TMPT, W: w}); veil(g, m.A.x0, h);
  };
  /* 엔트로피: 같은 0.1 L 를 더한다 */
  const ADD = [[0, 0], [1, 0], [3.4, .1], [6.2, .1], [7.8, 0]];
  const rooms = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), dV = still ? .1 : key(t, ADD), c = t % 7.8, mv = still ? 1 : c > 1 && c < 3.4 ? sin(PI * (c - 1) / 2.4) : 0, gap = small ? 8 : 16, H = (Z.H - gap) / 2, px = small ? 13 : 17, U = Z.W * (small ? .46 : .5); desk(g, w, h, m, 0);
    [.5, 1].forEach((V, i) => { const y = Z.y0 + i * (H + gap), HH = H * (small ? .36 : .38), yc = y + H * .6, x = Z.x0 + (small ? 16 : 34); card(g, Z.x0, y, Z.W, H); const d = M.S(V + dV, 0) - M.S(V, 0); pen.text(g, `${trim(V, 1)} L에 0.1 L 더하기`, x - 4, y + (small ? 15 : 28), px, {al: 'left', halo: 0, w: 600, c: VOL}); tube(g, m, {x, y: yc, L: U * (V + dV), full: U * 1.1, H: HH, mark: U * V, n: 16, rod: small ? 14 : 30}); warms(g, m, x, yc, U * V, HH * .5, mv, 12);
      const bx = Z.x1 - Z.W * .15, bw = Z.W * .11, yb = y + H - (small ? 9 : 20), k = (H - (small ? 42 : 88)) / 1.6; pen.box(g, bx - bw / 2, yb - 1.6 * k, bw, 1.6 * k, 4, '#f1eaf1'); pen.box(g, bx - bw / 2, yb - d * k, bw, d * k, 4, '#c98ac1'); pen.line(g, [[bx - bw * .8, yb], [bx + bw * .8, yb]], '#8b97a2', 1.6); pen.text(g, `+${num(d, 2)} J/K`, bx, y + (small ? 15 : 30), small ? 15 : 23, {halo: 0, w: 600, c: dV >= .0999 ? ENT : 'rgba(150,80,140,.55)'}); }); veil(g, m.A.x0, h);
  };
  /* 고리: 압력–부피와 온도–엔트로피에서 한 바퀴 */
  const V1 = .5, V2 = .6, T1 = 300, T2 = 330, CV = 1.5 * M.R, SS = (V, T) => M.S(V, 0) - M.S(V1, 0) + CV * Math.log(T / T1);
  const spotOf = u => { u = clamp(u, 0, 4); const i = min(3, floor(u)), q = u - i; return i === 0 ? [V1, mix(T1, T2, q)] : i === 1 ? [mix(V1, V2, q), T2] : i === 2 ? [V2, mix(T2, T1, q)] : [mix(V2, V1, q), T1]; };
  const loops = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), q = still ? 7.4 : t % 8.6, u = clamp((q - .5) / 1.4, 0, 4), done = u >= 4, gap = small ? 6 : 14, W = (Z.W - gap) / 2, H = Z.H - (small ? 40 : 82), px = small ? 13 : 16; desk(g, w, h, m, 0);
    const A = axes(g, m, {x: Z.x0, y: Z.y0, w: W, h: H}, {x0: .46, x1: .64, y0: 3900, y1: 5700, ny: '압력 (kPa)', cy: PR, pad: 1, ty: [4000, 5000], tx: [.5, .6], dx: 1, ux: small ? '' : ' L'}), B = axes(g, m, {x: Z.x0 + W + gap, y: Z.y0, w: W, h: H}, {x0: -.5, x1: 3.3, y0: 290, y1: 340, ny: '온도 (K)', cy: TMPT, ty: [300, 330], tx: [0, 1, 2, 3], ux: small ? '' : ' J/K'}); pen.text(g, small ? '부피' : '부피 (L)', A.r, A.b - (small ? 8 : 15), px, {al: 'right', halo: 0, w: 600, c: VOL}); pen.text(g, small ? '엔트로피' : '엔트로피 (처음과의 차)', B.r, B.b - (small ? 8 : 15), px, {al: 'right', halo: 0, w: 600, c: ENT});
    const pt = [v => { const [V, T] = spotOf(v); return [A.X(V), A.Y(M.press(V, T))]; }, v => { const [V, T] = spotOf(v); return [B.X(SS(V, T)), B.Y(T)]; }];
    pt.forEach((f, i) => { pen.line(g, curve(f, 0, 4, 80), '#c9d1d8', small ? 1.6 : 2.4, [5, 5]); const P = curve(f, 0, max(u, .001), max(2, round(u * 20))); g.beginPath(); P.forEach((p, e) => (e ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = done ? 'rgba(217,60,45,.24)' : 'rgba(217,60,45,.1)'; g.fill(); pen.line(g, P, SAME, small ? 2.8 : 5); const p = f(u); pen.dot(g, p[0], p[1], small ? 5.6 : 10, '#fff'); pen.dot(g, p[0], p[1], small ? 4.2 : 7.6, SAME); if (done) pen.text(g, small ? '45.5 J' : '넓이 45.5 J', (i ? B : A).r + (small ? 5 : 10), Z.y0 + (small ? 11 : 22), small ? 15 : 22, {al: 'right', halo: 0, w: 600, c: SAME}); });
    const y = Z.y1 - (small ? 16 : 32); g.save(); g.globalAlpha = done ? 1 : .32; pen.box(g, Z.x0, y - (small ? 16 : 30), Z.W, small ? 32 : 60, small ? 8 : 12, '#fff'); if (small) pen.text(g, '455 kPa × 0.1 L = 30 K × 1.52 J/K', Z.x0 + Z.W / 2, y, 15, {halo: 0, w: 600}); else pen.text(g, '높이 약 455 kPa × 너비 0.1 L = 높이 30 K × 너비 1.52 J/K', Z.x0 + Z.W / 2, y, 21, {halo: 0, w: 600}); g.restore(); veil(g, m.A.x0, h);
  };
  /* 이산화 탄소의 P–T 직선 */
  const real = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), T = still ? 400 : key(t, HEAT), ph = still ? 3 : phase(t, HEAT), px = small ? 13 : 16, lw = small ? Z.W : Z.W * .4, bh = small ? Z.H * .32 : Z.H, HH = small ? bh * .56 : Z.H * .26, L = small ? lw * .34 : lw * .62; desk(g, w, h, m, 0);
    const x = Z.x0 + (small ? 10 : 20), y = small ? Z.y0 + bh * .44 : Z.y0 + Z.H * .24; tube(g, m, {x, y, L, H: HH, rigid: 1, co2: 1, ph, n: small ? 9 : 11, T, r: small ? 3.2 : 7}); const r = small ? 12 : 26, dx = x + L + (small ? 20 : 44); pen.line(g, [[x + L, y], [dx, y]], WALL, small ? 3 : 6); dial(g, dx, y, r, M.press(.5, T, 1) / 7200);
    /* 서로 끌리는 두 분자 */
    const R0 = small ? bh * .46 : min(lw * .25, Z.H * .17), cx = small ? Z.x1 - R0 - 6 : Z.x0 + lw * .42, cy = small ? y : Z.y0 + Z.H * .71, d = R0 * (.5 + .06 * (still ? 0 : sin(t * 2.2))); pen.dot(g, cx, cy, R0, '#fff'); for (let i = 0; i < 4; i++) { const e = still ? .5 : (t * .7 + i / 4) % 1; pen.dot(g, cx - d * .5 + d * i / 3, cy, small ? 1.6 : 3, `rgba(138,97,0,${.35 + .5 * sin(PI * e)})`); } const rm = R0 * (small ? .25 : .19); co2(g, cx - d, cy, rm, 1.2 + .3 * (still ? 0 : sin(t * 1.7))); co2(g, cx + d, cy, rm, 1.9 + .3 * (still ? 0 : sin(t * 1.3))); if (!small) for (const e of [-1, 1]) pen.arrow(g, cx + e * d * .98, cy + R0 * .46, cx + e * d * .28, cy + R0 * .46, INN, 6); g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.strokeStyle = '#77828d'; g.lineWidth = small ? 2 : 4; g.stroke(); if (!small) pen.text(g, '서로 끌어당겨요', cx, cy + R0 + 22, 16, {w: 600, c: INN}); pen.chip(g, `${num(T)} K`, small ? dx + r + (small ? 32 : 0) : x + L / 2, small ? y : y + HH / 2 + 34, small ? 13 : 19, {c: TMPT, W: w});
    const G = axes(g, m, small ? {x: Z.x0, y: Z.y0 + bh, w: Z.W, h: Z.H - bh} : {x: Z.x0 + lw + 12, y: Z.y0, w: Z.W - lw - 12, h: Z.H}, {x1: 450, y0: -2000, y1: 7400, ny: '압력 (kPa)', cy: PR, pad: 1, ty: [0, 3000, 6000], tx: [0, 100, 200, 300, 400], ux: ' K'}); pen.line(g, [[G.l, G.Y(0)], [G.r, G.Y(0)]], '#aab4bd', 1.6);
    for (const [k, c, nm] of [[0, '#8492a0', small ? '이상 기체 16.6' : '이상 기체는 1 K마다 16.6'], [1, SAME, small ? '이산화 탄소 18.2' : '이산화 탄소는 1 K마다 18.2']]) { const p = M.press(.5, T, k); pen.line(g, [[G.X(0), G.Y(M.press(.5, 0, k))], [G.X(300), G.Y(M.press(.5, 300, k))]], c, small ? 1.6 : 2.6, [6, 6]); pen.line(g, [[G.X(300), G.Y(M.press(.5, 300, k))], [G.X(T), G.Y(p)]], c, small ? 3.2 : 5.5); pen.dot(g, G.X(0), G.Y(M.press(.5, 0, k)), small ? 3.6 : 6, c); pen.dot(g, G.X(T), G.Y(p), small ? 5.6 : 9, '#fff'); pen.dot(g, G.X(T), G.Y(p), small ? 4.2 : 7, c); pen.text(g, nm, k ? G.X(small ? 265 : 285) : G.X(small ? 130 : 145), k ? G.Y(small ? 900 : 1150) : G.Y(small ? 4700 : 4900), px, {w: 600, c: k ? SAME : '#566370'}); } if (!small) pen.text(g, '점선은 직선을 이어 그은 것이에요', G.r, G.Y(-1500), 14, {al: 'right', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 속 에너지: 10 mL 늘릴 때의 장부 */
  const PAY = [[0, 0], [.9, 0], [3.6, 1], [6.4, 1], [7.8, 0]];
  const purse = (g, w, h, m) => {
    const {small, t} = m, Z = zone(m), q = still ? 1 : key(t, PAY), c = t % 7.8, mv = still ? 1 : c > .9 && c < 3.6 ? sin(PI * (c - .9) / 2.7) : 0, gap = small ? 8 : 16, H = (Z.H - gap) / 2, px = small ? 13 : 16; desk(g, w, h, m, 0);
    [[0, 49.9, 49.9, 0], [1, 54.5, 40, 14.6]].forEach(([k, Q, Wk, Uk], i) => {
      const y = Z.y0 + i * (H + gap), x = Z.x0 + (small ? 14 : 32), Lm = Z.W * (small ? .25 : .27), HH = H * (small ? .4 : .42), yc = y + H * .6; card(g, Z.x0, y, Z.W, H); pen.text(g, GAS[k], x - 4, y + (small ? 15 : 28), px + (small ? 0 : 1), {al: 'left', halo: 0, w: 600}); tube(g, m, {x, y: yc, L: Lm * (.84 + .16 * q), full: Lm, H: HH, n: small ? 8 : 10, co2: k, rod: small ? 10 : 24, r: small ? (k ? 2.8 : 3.2) : (k ? 5 : 6)}); warms(g, m, x, yc, Lm * .85, HH * .7, mv, 8);
      const bx = Z.x0 + Z.W * (small ? .53 : .47), bw = Z.x1 - (small ? 10 : 24) - bx, u = bw / 62, th = small ? 19 : 36, y1 = y + H * (small ? .36 : .34), y2 = y + H * (small ? .74 : .74), lab = (v, xx, yy, n, cc) => { if (v * u > (small ? 24 : 44)) pen.text(g, n, xx + v * u / 2, yy, px, {halo: 0, w: 600, c: cc}); }; pen.box(g, bx, y1 - th / 2, Q * q * u, th, 4, '#f4b184'); lab(Q * q, bx, y1, q > .999 ? `${small ? '' : '받은 '}열 ${num(Q, 1)} J` : '열', '#7c3b08'); pen.box(g, bx, y2 - th / 2, Wk * q * u, th, 4, '#9cc4ea'); lab(Wk * q, bx, y2, q > .999 ? `${small ? '' : '한 '}일 ${num(Wk, 1)} J` : '일', '#1c4f80'); if (Uk) { pen.box(g, bx + Wk * q * u, y2 - th / 2, Uk * q * u, th, 4, '#e8c86a'); if (q > .999) { pen.text(g, `${small ? '' : '떼어 놓는 데 '}${num(Uk, 1)} J`, bx + (Wk + Uk / 2) * u, y2 + th / 2 + (small ? 9 : 16), px, {halo: 0, w: 600, c: INN}); } }
    }); if (!small) pen.text(g, '움직임은 크게 나타냈어요', Z.x0 + Z.W - 20, Z.y0 + 24, 14, {al: 'right', halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기: 위는 통, 아래는 기울기가 같은 두 그래프 */
  const free2G = m => { const {small} = m, Z = zone(m), x = Z.x0 + (small ? 12 : 28), yc = Z.y0 + Z.H * (small ? .18 : .17); return {Z, x, yc, k: Z.W * (small ? .7 : .74) / 2, HH: Z.H * (small ? .22 : .2), y2: Z.y0 + Z.H * (small ? .41 : .4)}; };
  const free2 = (g, w, h, m) => {
    const {small, s} = m, F = free2G(m), {Z, x, yc, k, HH, y2} = F, V = s.V, d = M.slope(V, s.g), px = small ? 13 : 16; desk(g, w, h, m, 0); tube(g, m, {x, y: yc, L: V * k, full: 2 * k, H: HH, n: 14, co2: s.g, r: small ? 3 : 5.6, rod: max(small ? 16 : 32, (2 - V) * k + (small ? 12 : 26))}); for (let i = 0; i <= 8; i++) { const X = x + i * k / 4, Y = yc + HH / 2 + (small ? 5 : 9); pen.line(g, [[X, Y], [X, Y + (small ? 4 : 7) * (i % 4 ? .6 : 1)]], C.soft, 1.4); if (i % 4 === 0) pen.text(g, i < 8 ? num(i / 4) : '2 L', X, Y + (small ? 12 : 19), px, {halo: 0, w: 600, c: VOL}); }
    const gp = small ? 6 : 14, W = (Z.W - gp) / 2, H = Z.y1 - y2, ymax = 13600, P = axes(g, m, {x: Z.x0, y: y2, w: W, h: H}, {x1: 450, y1: ymax, ny: small ? '압력' : '압력 (kPa)', cy: PR, pad: 1, tx: [0, 300], ux: ' K', ty: small ? [] : [5000, 10000]}), lo = M.S(.3, s.g), Q = axes(g, m, {x: Z.x0 + W + gp, y: y2, w: W, h: H}, {x1: 2.15, y0: lo - 2, y1: lo + 20, ny: small ? '엔트로피' : '엔트로피 (J/K)', cy: ENT, tx: [0, 1, 2], ux: ' L'});
    g.save(); g.beginPath(); g.rect(P.l, P.t - 6, P.r - P.l, P.b - P.t + 6); g.clip(); if (V !== m.b.V || s.g !== m.b.g) pen.line(g, [[P.X(0), P.Y(0)], [P.X(450), P.Y(M.press(m.b.V, 450, m.b.g))]], 'rgba(110,125,138,.6)', small ? 1.8 : 2.6, [6, 5]); pen.line(g, [[P.X(0), P.Y(M.press(V, 0, s.g))], [P.X(450), P.Y(M.press(V, 450, s.g))]], PR, small ? 2.8 : 5); g.restore(); pen.line(g, curve(v => [Q.X(v), Q.Y(M.S(v, s.g))], .3, 2.1), ENT, small ? 2.6 : 4.4);
    const Sv = M.S(V, s.g), a = .3, e1 = max(-V, -(Sv - lo + 1.6) / d, -.5), e2 = min(a + .15, (lo + 19 - Sv) / d); pen.line(g, [[Q.X(V + e1), Q.Y(Sv + d * e1)], [Q.X(V + e2), Q.Y(Sv + d * e2)]], SAME, small ? 2 : 3.4); pen.dot(g, Q.X(V), Q.Y(Sv), small ? 5.6 : 9, '#fff'); pen.dot(g, Q.X(V), Q.Y(Sv), small ? 4.2 : 7, ENT); pen.dot(g, P.X(300), P.Y(M.press(V, 300, s.g)), small ? 5.6 : 9, '#fff'); pen.dot(g, P.X(300), P.Y(M.press(V, 300, s.g)), small ? 4.2 : 7, PR);
    for (const [G, n, c] of [[P, 'kPa/K', PR], [Q, small ? 'J/K/L' : 'J/K/L', ENT]]) pen.text(g, `기울기 ${num(d, 1)}${small ? '' : ` ${n}`}`, G.r + (small ? 5 : 10), y2 + (small ? 11 : 20), small ? 13 : 18, {al: 'right', halo: 0, w: 600, c}); for (const K of gasbox.knobs(m)) pen.knob(g, K.x, K.y, VOL, 'x', m.hot === 'V' || m.hold === 'V', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제 1: 커다란 통 */
  const drum = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), H = Z.H * .36, yc = Z.y0 + Z.H * .48, x = Z.x0 + Z.W * .08, full = Z.W * .62, px = small ? 14 : 19; desk(g, w, h, m, yf);
    if (on) { const q = still ? 1 : key(t, [[0, 0], [.8, 0], [3.4, 1], [6.4, 1], [7.8, 0]]), c = t % 7.8, mv = still ? 1 : c > .8 && c < 3.4 ? sin(PI * (c - .8) / 2.6) : 0, L = full * (.84 + .16 * q); for (const e of [.1, .8]) pen.box(g, x + full * e, yc + H / 2, small ? 6 : 12, yf - yc - H / 2, 0, '#98a4ae'); tube(g, m, {x, y: yc, L, full, H, mark: full * .84, n: 26, rod: Z.W * .08}); warms(g, m, x, yc, full * .84, H * .55, mv, 18); pen.span(g, x + full * .84, yc + H / 2 + (small ? 17 : 32), x + full, yc + H / 2 + (small ? 17 : 32), VOL, small ? 2.4 : 4, small ? 4 : 7); pen.text(g, '2 L', x + full * .92, yc + H / 2 + (small ? 32 : 58), px, {w: 600, c: VOL}); pen.chip(g, '300 K', x + full * .18, Z.y0 + (small ? 18 : 34), px, {c: TMPT, W: w}); if (q > .999) pen.chip(g, '들어온 열 300 J', x + full * .68, Z.y0 + (small ? 18 : 34), small ? 17 : 27, {c: TMPT, W: w}); }
    else { const q = still ? 1 : key(t, TW), mv = still ? 1 : t % 6.6 > 1 && t % 6.6 < 2.8 ? 1 : 0, hy = yf - (small ? 14 : 28); pen.box(g, x + full * .1, hy, full * .66, small ? 8 : 15, 3, '#4b5661'); pen.box(g, x + full * .12, hy - (small ? 3 : 5), full * .62, small ? 4 : 7, 2, blend('#8d6a5c', '#ff5a2a', mv)); if (mv) for (let e = 0; e < 18; e++) { const p = still ? .5 : (t * .9 + rnd(e, 33)) % 1; spot(g, x + full * (.14 + .58 * rnd(e, 34)), mix(hy - 5, yc + H / 2 + (small ? 8 : 15), p), small ? 2.4 : 4.6, .9 * sin(PI * p)); } for (const e of [.01, .8]) pen.box(g, x + full * e, yc + H / 2, small ? 5 : 10, yf - yc - H / 2, 0, '#98a4ae'); tube(g, m, {x, y: yc, L: full * .84, H, rigid: 1, T: 300 + 30 * q, n: 26}); const r = small ? 24 : 52, dx = x + full * .84 + r + (small ? 16 : 32); pen.line(g, [[x + full * .84, yc], [dx, yc]], WALL, small ? 4 : 8); dial(g, dx, yc, r, .3 + .22 * q); pen.chip(g, `${num(300 + q, 1)} K`, x + full * .42, Z.y0 + (small ? 18 : 34), px, {c: TMPT, W: w}); pen.chip(g, `+${num(.5 * q, 2)} kPa`, x + full * .84 + (small ? 11 : 20), yc - r - (small ? 22 : 40), px, {al: 'left', c: PR, W: w}); } veil(g, m.A.x0, h);
  };
  /* 문제 2: 2 ℃ 물 */
  const OPEN = Array.from({length: 7}, (_, i) => i < 6 ? [cos(PI / 3 * i), sin(PI / 3 * i)] : [0, 0]);
  const cold = (g, w, h, m, on) => {
    const {small, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), px = small ? 13 : 18; desk(g, w, h, m, yf); const bx = Z.x0 + Z.W * .12, bw = Z.W * .3, c = t % 8, q = still ? 1 : on ? key(t, [[0, 0], [1, 0], [3, 1], [6.4, 1], [8, 0]]) : key(t, [[0, 0], [1, 0], [3.2, 1], [5.4, 1], [7, 0]]), top = Z.y0 + Z.H * .42, r = min(Z.W * .2, Z.H * .36), cx = Z.x1 - r - (small ? 4 : 14), cy = Z.y0 + Z.H * .48;
    if (on) { const yb = top + q * (small ? 8 : 16), mv = still ? 1 : c > 1 && c < 3 ? 1 : 0; pen.box(g, bx - (small ? 5 : 9), Z.y0 + Z.H * .2, bw + (small ? 10 : 18), yf - Z.y0 - Z.H * .2, 4, WALL); pen.box(g, bx, Z.y0 + Z.H * .2, bw, yf - Z.y0 - Z.H * .2 - (small ? 5 : 9), 0, '#eef1f4'); pen.box(g, bx, yb, bw, yf - yb - (small ? 5 : 9), 0, '#8fc3ea'); pen.box(g, bx, yb - (small ? 12 : 24), bw, small ? 12 : 24, 2, '#77838e'); pen.arrow(g, bx + bw / 2, yb - (small ? 54 : 112), bx + bw / 2, yb - (small ? 14 : 28), PULL, (small ? 5 : 9) * (.6 + .4 * q)); if (mv) for (let i = 0; i < 12; i++) { const p = still ? .5 : (t * .8 + rnd(i, 35)) % 1, e = i % 2; spot(g, e ? bx + bw + (small ? 22 : 44) * (1 - p) + 6 : bx - (small ? 22 : 44) * (1 - p) - 6, mix(top + 14, yf - 14, rnd(i, 36)), small ? 2.4 : 4.6, .9 * sin(PI * p)); } pen.text(g, '2 ℃', bx + bw / 2, mix(yb, yf, .5), small ? 15 : 24, {halo: 0, w: 600, c: '#1f5f92'}); pen.text(g, small ? '엔트로피 +' : '성긴 짜임이 무너져요', cx, cy + r + (small ? 12 : 24), px, {w: 600, c: ENT}); }
    else { const tw = small ? 7 : 13, tx = bx + bw / 2, yt = mix(top - Z.H * .22, top - Z.H * .1, q); pen.box(g, bx - 3, top - 3, bw + 6, yf - top + 3, 10, '#c3ccd4'); pen.box(g, bx, top, bw, yf - top - 3, 8, '#8fc3ea'); pen.box(g, tx - tw / 2 - 2, Z.y0 + Z.H * .06, tw + 4, top - Z.y0 - Z.H * .06 + 2, 2, '#c3ccd4'); pen.box(g, tx - tw / 2, Z.y0 + Z.H * .06, tw, top - Z.y0 - Z.H * .06 + 4, 0, '#fbfcfe'); pen.box(g, tx - tw / 2, yt, tw, top - yt + 5, 0, '#4f9ad6'); pen.text(g, `${num(2 + 1.5 * q, 1)} ℃`, bx + bw / 2, mix(top, yf, .5), small ? 15 : 24, {halo: 0, w: 600, c: '#1f5f92'}); pen.line(g, [[tx - tw - 3, top - Z.H * .22], [tx + tw + 3, top - Z.H * .22]], C.soft, 1.6, [4, 3]); pen.text(g, small ? '줄어요' : '데우면 줄어요', tx + tw + (small ? 6 : 12), mix(yt, top - Z.H * .22, .1), px, {al: 'left', w: 600, c: VOL}); pen.text(g, '물 분자', cx, cy + r + (small ? 12 : 24), px, {w: 600, c: ENT}); }
    const k = on ? q : .25 * q; pen.dot(g, cx, cy, r, '#eef6fd'); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); const a = r * .3; for (const [ox, oy, e] of [[-.48, -.3, 0], [.5, .22, 1], [-.42, .62, 2], [.42, -.72, 3]]) { const P = OPEN.slice(0, 6).map(([X, Y], i) => { const z = e * 6 + i; return [cx + ox * r + (X * (1 - .3 * k) + (rnd(z, 41) - .5) * 1.1 * k) * a + (still ? 0 : sin(t * 5 + z) * (.04 + .07 * k) * a), cy + oy * r + (Y * (1 - .3 * k) + (rnd(z, 42) - .5) * 1.1 * k) * a + (still ? 0 : sin(t * 6 + z * 1.7) * (.04 + .07 * k) * a)]; }); pen.line(g, [...P, P[0]], `rgba(70,130,190,${.75 * (1 - k)})`, small ? 1.4 : 2.4, [3, 3]); P.forEach(p => { pen.dot(g, p[0], p[1], r * .075, '#d9534a'); pen.dot(g, p[0] - r * .02, p[1] - r * .025, r * .026, 'rgba(255,255,255,.75)'); }); } g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#77828d'; g.lineWidth = small ? 2.4 : 4; g.stroke(); veil(g, m.A.x0, h);
  };
  /* 문제 3: 1 K 데울 때의 압력 */
  const pick = (g, w, h, m, on) => {
    const {small, s, ui, t} = m, Z = zone(m), yf = Z.y1 - (small ? 8 : 20), go = on || ui.wait === 0, V = on ? .4 : s.V, u = on || still ? 1 : go ? ease(t / 1.3) : 0, H = Z.H * .3, yc = Z.y0 + Z.H * .5, x = Z.x0 + Z.W * .07, k = Z.W * .56 / 1, L = min(V, 1) * k, px = small ? 14 : 19; desk(g, w, h, m, yf); for (const e of [0, L - (small ? 5 : 10)]) pen.box(g, x + e, yc + H / 2, small ? 5 : 10, yf - yc - H / 2, 0, '#98a4ae'); const hw = L - (small ? 20 : 44), hx = x + (small ? 10 : 22), hy = yf - (small ? 14 : 28); pen.box(g, hx, hy, hw, small ? 8 : 15, 3, '#4b5661'); pen.box(g, hx + 3, hy - (small ? 3 : 5), hw - 6, small ? 4 : 7, 2, blend('#8d6a5c', '#ff5a2a', go && (on || u < 1) ? 1 : 0)); if (go && (u < 1 || on)) for (let e = 0; e < 14; e++) { const p = still ? .5 : (t * .9 + rnd(e, 33)) % 1; spot(g, hx + hw * rnd(e, 34), mix(hy - 5, yc + H / 2 + (small ? 8 : 15), p), small ? 2.4 : 4.6, .9 * sin(PI * p)); }
    tube(g, m, {x, y: yc, L, H, rigid: 1, T: 300 + 20 * u, n: 16}); pen.text(g, `${num(V, 1)} L${V > 1 ? '(길이는 줄여 그림)' : ''}`, x + L / 2, yc - H / 2 - (small ? 17 : 32), px, {al: V < .45 && small ? 'center' : 'center', w: 600, c: VOL}); const r = small ? 38 : 84, dx = Z.x1 - r - (small ? 12 : 30), dP = M.slope(V, 0); pen.line(g, [[x + L, yc], [dx, yc]], WALL, small ? 4 : 7); dial(g, dx, yc, r, clamp(dP * u / 32, 0, 1)); const a = PI * (.8 + 1.4 * 20.8 / 32); pen.area(g, [[dx + r * .92 * cos(a), yc + r * .92 * sin(a)], [dx + r * 1.28 * cos(a - .1), yc + r * 1.28 * sin(a - .1)], [dx + r * 1.28 * cos(a + .1), yc + r * 1.28 * sin(a + .1)]], PULL); pen.text(g, '20.8 kPa', dx, yc - r - (small ? 20 : 42), px, {w: 600, c: PULL}); pen.text(g, go && u >= 1 ? `+${num(dP, 1)} kPa` : '+? kPa', dx, yc + r + (small ? 18 : 36), small ? 16 : 23, {w: 600, c: SAME}); pen.text(g, `${num(300 + u, 1)} K`, x + k * .2, Z.y0 + (small ? 14 : 28), px, {w: 600, c: TMPT}); veil(g, m.A.x0, h);
  };

  const D = s => M.slope(s.V, s.g);
  const gasbox = {
    k: '기체', nick: '재기 쉬운 것으로 바꾸기',
    s: {V: .5, g: 0}, b: {V: .5, g: 0}, act: 'V', cols: '1fr 1.15fr 1.1fr',
    n: {
      V: {i: 1, at: [0, 0], n: '기체의 부피', u: 'L', d: 1, min: .3, max: 2, step: .1, x0: .3, c: VOL},
      g: {i: 1, at: [0, 1], n: '기체 1몰', opts: ['이상 기체', 'CO₂'], c: NUM},
      P: {at: [1, 0], n: '1 K마다 오르는 압력', u: 'kPa/K', d: 1, c: PR, f: D, lo: () => 0, hi: () => 34, e: s => (s.g ? `8.314 ÷ (${tint(VOL, num(s.V, 1))} − 0.043)` : `8.314 ÷ ${tint(VOL, num(s.V, 1))}`)},
      S: {at: [1, 1], n: '1 L마다 느는 엔트로피', u: 'J/K/L', d: 1, c: ENT, f: s => M.gain(s.V, s.g), lo: () => 0, hi: () => 34, e: () => '압력의 기울기와 언제나 같아요'},
      U: {at: [2, .5], n: '1 L마다 느는 속 에너지', u: 'J/L', c: INN, f: s => (s.g ? M.inner(s.V, 300, 1) : 0), lo: () => 0, hi: () => 4200, tag: () => '', e: s => `300 K × ${tint(PR, num(D(s), 1))} − ${num(M.press(s.V, 300, s.g))} kPa`},
    },
    l: [['V', 'P'], ['V', 'S'], ['g', 'P'], ['g', 'S'], ['P', 'U'], ['S', 'U']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const F = free2G(m); return [{id: 'V', x: F.x + m.s.V * F.k + (m.small ? 3 : 7), y: F.yc, r: m.small ? 28 : 38}]; },
    pull(m, id, x) { const F = free2G(m); m.mem.own = 1; m.set({V: clamp(round((x - F.x - (m.small ? 3 : 7)) / F.k * 10) / 10, .3, 2)}, 'V'); },
    steps: [
      {
        k: '예상', h: '전혀 다른 두 실험에서<br>잰 숫자는 어떨까요?', p: '300 K, 0.5 L인 기체 1몰이에요. 한쪽은 온도를 두고 조금 늘리며 1 L마다 느는 엔트로피를, 다른 쪽은 부피를 막고 데우며 1 K마다 오르는 압력을 재요. 움직임은 크게 그렸어요.',
        s: {V: .5, g: 0}, show: [], fix: 1, ui: {twin: 1}, ask: ['엔트로피 쪽이 크다', '압력 쪽이 크다', '언제나 똑같다'],
        a: {h: '숫자가 16.6으로<br>똑같아요', show: [], ui: {twin: 2}, p: ['한쪽은 열을, 다른 쪽은 압력을 쟀는데도 같아요. 기체의 종류와 부피를 바꿔도 마찬가지예요.', '한쪽은 열을, 다른 쪽은 압력을 쟀는데도 같아요. 기체의 종류와 부피를 바꿔도 마찬가지예요.', '맞아요. 한쪽은 열을, 다른 쪽은 압력을 쟀는데도 같아요. 기체의 종류와 부피를 바꿔도 마찬가지예요.']},
        go: '압력부터 볼까요?',
      },
      {
        k: '압력', h: '좁은 통일수록 데울 때<br>압력이 빨리 올라요', p: '부피를 막고 데우면 분자가 빨라져 벽을 세게 두드려요. 0.5 L 통은 1 L 통보다 벽에 자주 부딪쳐서 압력의 기울기도 2배예요.',
        s: {V: .5, g: 0}, show: ['P'], lit: ['V', 'P'], fix: 1, ui: {tanks: 1},
      },
      {
        k: '엔트로피', h: '좁은 방일수록 넓힐 때<br>엔트로피가 많이 늘어요', p: '온도를 그대로 두고 똑같이 0.1 L씩 넓혀 줘요. 좁은 방에서는 분자가 있을 자리가 훨씬 큰 비율로 늘어서 엔트로피가 2배쯤 더 늘어요.',
        s: {V: .5, g: 0}, show: ['P', 'S'], lit: ['V', 'S'], fix: 1, ui: {rooms: 1},
      },
      {
        k: '고리', h: '한 바퀴 돌면<br>두 그림의 넓이가 같아요', p: '제자리로 돌아오면 속 에너지도 처음과 같으니, 한 일(왼쪽 넓이)과 받은 열(오른쪽 넓이)이 같아야 해요. 그래서 두 기울기가 같아요. <b>(∂S/∂V)<sub>T</sub> = (∂P/∂T)<sub>V</sub></b>',
        s: {V: .5, g: 0}, show: ['P', 'S'], lit: ['P', 'S'], fix: 1, ui: {loops: 1},
      },
      {
        k: '진짜 기체', h: '이산화 탄소(CO₂)도<br>두 숫자가 같아요', p: '분자가 자리를 차지하니 직선이 더 가팔라요. 서로 끌어당겨서 압력은 더 낮고요. 그래도 1 K마다 18.2 kPa, 1 L마다 18.2 J/K로 같아요. 반데르발스 식으로 셈했어요.',
        s: {V: .5, g: 1}, show: ['P', 'S'], lit: ['g', 'P', 'S'], fix: 1, ui: {real: 1},
      },
      {
        k: '속 에너지', h: '압력계만으로<br>속 에너지를 알아내요', p: '10 mL 늘릴 때 받은 열에서 한 일을 빼요. 이상 기체는 남는 것이 없고, 이산화 탄소는 분자를 떼어 놓는 데 14.6 J이 들어가요. <b>(∂U/∂V)<sub>T</sub> = T(∂P/∂T)<sub>V</sub> − P</b>',
        s: {V: .5, g: 1}, fix: 1, ui: {purse: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${GAS[s.g]} ${num(s.V, 1)} L에서<br>두 기울기는 ${num(D(s), 1)}이에요`, p: '피스톤을 끌어 부피를 바꾸고 기체도 바꿔 보세요. 두 그래프의 기울기는 언제나 같고, 넓어질수록 작아져요.',
        s: {V: 1, g: 1}, b: {V: .5, g: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '300 K에서 2 L 늘릴 때<br>들어오는 열은?', p: '커다란 통에 든 기체를 부피를 막고 데우니 1 K마다 압력이 0.5 kPa씩 올라요. 이번에는 300 K을 지키며 천천히 2 L 늘려요. 2 L는 통에 비하면 아주 작아요.',
            s: {V: .5, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {drum: 1}, after: {drum: 2}, then: m => { m.t = 0; }, ask: ['1 J', '150 J', '300 J'], ok: 2,
            yes: '맞았어요. 300 J이에요', yp: '관계식에서 엔트로피는 1 L마다 0.5 J/K씩 늘어요. 2 L면 1 J/K이고, 여기에 300 K을 곱하면 300 J이에요.',
            why: ['늘어난 엔트로피가 1 J/K이에요. 열은 여기에 온도를 곱해요.', '1 L를 늘릴 때의 열이에요. 2 L를 늘려요.', ''],
          },
          {
            h: '2 ℃ 물을 꽉 누르면<br>엔트로피는 어떻게 될까요?', p: '물은 0 ℃와 4 ℃ 사이에서 데우면 오히려 부피가 줄어요. 온도는 2 ℃로 지키면서 눌러요. 압력으로 쓴 관계식은 <b>(∂S/∂P)<sub>T</sub> = −(∂V/∂T)<sub>P</sub></b>예요.',
            s: {V: .5, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cold: 1}, after: {cold: 2}, then: m => { m.t = 0; }, ask: ['줄어든다', '그대로다', '늘어난다'], ok: 2,
            yes: '맞았어요. 늘어나요', yp: '데울 때 부피가 줄면 (∂V/∂T)가 음수라서 앞의 −와 만나 양수가 돼요. 누르면 얼음처럼 성긴 짜임이 무너져 더 어수선해지고 열도 받아들여요.',
            why: ['보통 물질은 그래요. 2 ℃ 물은 데울 때 부피가 변하는 쪽이 거꾸로예요.', '데울 때 부피가 변하는 물질은 누를 때 엔트로피도 변해요.', ''],
          },
          {
            h: '압력이 20.8 kPa 오르는<br>부피를 찾으세요', p: '이상 기체 1몰을 늘리며 재니 1 L마다 20.8 J/K의 비율로 엔트로피가 늘었어요. 같은 부피의 막힌 통에서 1 K 데우면 압력이 20.8 kPa 올라야 해요.',
            s: {V: .7, g: 0}, b: {V: .5, g: 0}, act: 'V', show: [], lit: ['V'], fix: ['g'], ui: {goal: 1, pick: 1, wait: 1}, btn: '1 K 데우기', throw: () => 1.7, after: {pick: 2, wait: 0},
            ok: m => abs(m.s.V - .4) < .02, yes: '맞았어요. 0.4 L예요', yp: '이상 기체 1몰은 1 K마다 8.314 ÷ V만큼 압력이 올라요. 8.314 ÷ 20.8 = 0.4 L예요.',
            no: ({s}) => `${num(s.V, 1)} L에서는 ${num(M.slope(s.V, 0), 1)} kPa 올랐어요. ${s.V > .4 ? '더 좁아야 해요.' : '더 넓어야 해요.'}`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.twin) return twin(g, w, h, m, ui.twin > 1);
      if (ui.tanks) return tanks(g, w, h, m);
      if (ui.rooms) return rooms(g, w, h, m);
      if (ui.loops) return loops(g, w, h, m);
      if (ui.real) return real(g, w, h, m);
      if (ui.purse) return purse(g, w, h, m);
      if (ui.drum) return drum(g, w, h, m, ui.drum > 1);
      if (ui.cold) return cold(g, w, h, m, ui.cold > 1);
      if (ui.pick) return pick(g, w, h, m, ui.pick > 1);
      free2(g, w, h, m);
    },
  };

  Flow.add('X31-02', {parts: [rubber, gasbox]});
})();
