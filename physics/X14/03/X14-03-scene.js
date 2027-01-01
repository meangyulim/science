/* X14-03 강제 진동과 공명: ① 흔들리는 건물(고유 진동수, 자라기, 봉우리, 어긋남과 저항이라는 두 벽) ② 늦는 박자(손으로 흔드는 용수철, 늦는 각, 힘과 속도, Q).
   건물: 땅의 가속도 크기는 그대로 두고 빠르기만 바꾼다. 흔들리는 폭은 땅에서 본 꼭대기의 자리이고, 주기는 층마다 약 0.1초로 어림했다. 계산은 X14-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X14_03;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, log} = Math, TAU = PI * 2;
  const FREQ = C.green, DRAG = C.red, OFF = '#3f7f86', WID = C.plum, GREY = '#8b97a2', SKY = '246,249,253';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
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
  const curve = (g, f, a, b, X, Y, c, wd, dash, n = 160) => { if (b - a > 1e-6) pen.line(g, Array.from({length: n + 1}, (_, i) => { const u = mix(a, b, i / n); return [X(u), Y(f(u))]; }), c, wd, dash); };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 14), bot = h - (small ? 8 : 20); return {x0, x1, W: x1 - x0, top, bot, H: bot - top}; };

  /* ══ 1. 흔들리는 건물 ══ */
  const ACC = .5, B3 = [[5, C.green, '#dcebe0'], [8, C.orange, '#f9e2cd'], [12, C.blue, '#d9e4f5']], W0 = TAU * M.own(8), AMP = (f, g, w0 = W0) => 100 * M.amp(TAU * f, g, w0, ACC);
  const st = (ph, f, g, w0 = W0) => 100 * M.steady(ph, TAU * f, g, w0, ACC).x, soil = (ph, f) => 100 * ACC / (TAU * f) ** 2 * cos(ph);   /* cm */
  const sweepF = t => key(t, [[0, .55], [.6, .55], [2.6, .83], [3.4, .83], [5.2, 1.25], [6.2, 1.25], [8.4, 2], [9.4, 2], [10.8, 2.5], [11.4, 2.5], [12.6, .55]]);
  const wallF = t => key(t, [[0, .9], [.5, .9], [3, 1.25], [5.4, 1.25], [7.2, 1.6], [7.8, 1.6], [8.9, .9]]);
  const nowF = m => (still || m.mem.own ? m.s.f : m.ui.sweep ? sweepF(m.t) : m.ui.wall ? wallF(m.t) : m.s.f);

  const sky = (g, w, h, m, yb) => {
    const {A, small} = m, q = small ? .5 : 1, W = w - A.x0;
    pen.fade(g, 0, 0, w, yb, '#d6e6f7', '#f8fbfe');
    for (const [a, b, r] of [[.12, .3, 1], [.52, .17, .8], [.86, .33, 1.1]]) for (const [dx, dy, s] of [[-26, 4, 13], [0, 0, 19], [24, 4, 14]]) pen.dot(g, A.x0 + W * a + dx * q * r, A.y0 + (yb - A.y0) * b + dy * q * r, s * q * r, 'rgba(255,255,255,.85)');
    g.beginPath(); g.moveTo(0, yb); for (let i = 0; i <= 40; i++) g.lineTo(A.x0 + W * i / 40, yb - (yb - A.y0) * (.1 + .05 * sin(i * .5) + .03 * sin(i * 1.3))); g.lineTo(w, yb); g.closePath(); g.fillStyle = '#cfe0d3'; g.fill();
  };
  /* 땅. dx 만큼 옆으로 밀린다. wave 는 다가오는 지진파의 앞머리 자리 */
  const land = (g, w, h, m, yb, dx, wave, fade = 1) => {
    const {A, small} = m, W = w - A.x0, f = wave ? x => { const d = (wave - x) / (small ? 46 : 96); return d > 0 && d < 3 ? sin(d * PI * 2) * sin(d / 3 * PI) * (small ? 4 : 8) * fade : 0; } : () => 0, P = Array.from({length: 91}, (_, i) => { const x = A.x0 - 30 + (W + 60) * i / 90; return [x + dx, yb + f(x)]; });
    pen.area(g, [...P, [w + 40, h + 5], [A.x0 - 40, h + 5]], '#b98f63'); pen.line(g, P, '#7da86a', small ? 4 : 8);
    for (let i = 0; i < 22; i++) { const x = A.x0 + W * ((i * .618) % 1) + dx, y = mix(yb + (small ? 8 : 18), h, (i * .381) % 1); pen.box(g, x, y + f(x), (small ? 6 : 13) + (i % 3) * 3, small ? 2.4 : 5, 2, i % 2 ? '#a47b50' : '#cba577'); }
  };
  /* 층마다 밀리며 휘는 건물. off 는 꼭대기가 밀린 거리(px) */
  const tower = (g, x, yb, n, fl, bw, off, c, lt, o = {}) => {
    const H = n * fl, D = y => off * (y / H) ** 1.25, S = [];
    for (let i = 0; i < n; i++) {
      const a = i * fl, b = a + fl, p = D(a), q = D(b);
      pen.area(g, [[x - bw / 2 + p, yb - a], [x + bw / 2 + p, yb - a], [x + bw / 2 + q, yb - b], [x - bw / 2 + q, yb - b]], lt);
      const k = max(2, round(bw / fl / .95)), r = (p + q) / 2;
      for (let j = 0; j < k; j++) { const w = bw / k; if (i || j !== k >> 1) pen.box(g, x - bw / 2 + w * j + w * .24 + r, yb - b + fl * .26, w * .52, fl * .48, 1, (i * 7 + j * 5) % 4 ? '#8fb0cc' : '#ffe39a'); else pen.box(g, x - bw / 2 + w * j + w * .2, yb - fl * .74, w * .6, fl * .74, 1, '#7a5a3c'); }
      S.push([p, a]);
    }
    S.push([D(H), H]);
    if (o.brace) for (let i = 0; i < n; i += 2) { const p = D(i * fl), q = D(min(n, i + 2) * fl), a = yb - i * fl, b = yb - min(n, i + 2) * fl; pen.line(g, [[x - bw / 2 + p, a], [x + bw / 2 + q, b]], o.brace, max(1.6, fl * .13)); pen.line(g, [[x + bw / 2 + p, a], [x - bw / 2 + q, b]], o.brace, max(1.6, fl * .13)); }
    pen.line(g, S.map(([d, y]) => [x - bw / 2 + d, yb - y]), c, max(1.6, fl * .12)); pen.line(g, S.map(([d, y]) => [x + bw / 2 + d, yb - y]), c, max(1.6, fl * .12));
    pen.box(g, x - bw / 2 - fl * .15 + off, yb - H - fl * .2, bw + fl * .3, fl * .26, 1, c); pen.line(g, [[x + off, yb - H - fl * .2], [x + off, yb - H - fl * .8]], c, max(1.2, fl * .08));
    return {x: x + off, y: yb - H - fl * .2};
  };
  /* 세 건물의 자리. R {x, w} */
  const cityGeo = (m, R) => { const {small, h} = m, Z = zone(m), yb = h - (small ? 26 : 52), fl = (yb - Z.top - (small ? 20 : 40)) / 13; return {yb, fl, bw: min(fl * 3.1, R.w * .2), X: [.17, .47, .81].map(k => R.x + R.w * k), k: fl * .2}; };
  /* v: 꼭대기의 자리(cm) 셋, dx: 땅(cm) */
  const city = (g, w, h, m, R, v, dx, o = {}) => {
    const {small} = m, G = cityGeo(m, R), px = small ? 13 : 16; sky(g, w, h, m, G.yb); land(g, w, h, m, G.yb, dx * G.k, o.wave, o.fade);
    B3.forEach(([n, c, lt], i) => {
      if (o.ref) pen.line(g, [[G.X[i] + dx * G.k, G.yb], [G.X[i] + dx * G.k, G.yb - n * G.fl - G.fl]], 'rgba(60,80,100,.25)', 1.4, [4, 4]);
      const t = tower(g, G.X[i] + dx * G.k, G.yb, n, G.fl, G.bw, clamp(v[i] * G.k, -G.bw * 2.6, G.bw * 2.6), o.dim && o.dim !== n ? '#a9b4bf' : c, o.dim && o.dim !== n ? '#eceff2' : lt);
      if (o.tag !== 0) pen.chip(g, o.tag ? o.tag(n, i) : `${n}층`, G.X[i], G.yb + (small ? 13 : 28), px, {c, W: w});
      if (o.rope) o.rope(t, i, G);
    });
    return G;
  };
  const times = m => { const G = cityGeo(m, {x: 0, w: 300}); return round(G.k * 100 / (G.fl / 3.3) / 10) * 10; };
  const bigNote = (g, m, l) => { if (!m.small) pen.text(g, `흔들림은 약 ${times(m)}배 크게 그렸어요`, l ? zone(m).x0 : zone(m).x1, m.h - 12, 14, {al: l ? 'left' : 'right', c: '#fff', halo: 0}); };
  const live = m => (still || !m.mem.Y ? B3.map(([n]) => st(M.lag(TAU * m.s.f, m.s.g, W0), m.s.f, m.s.g, TAU * M.own(n))) : m.mem.Y.map(q => q.x * 100));
  const groundX = m => (still ? soil(M.lag(TAU * m.s.f, m.s.g, W0), m.s.f) : soil(m.mem.ph, m.s.f));

  /* 진동수와 폭의 곡선 */
  const FA = .4, FB = 2.6;
  const chart = (g, m, B, L, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 26 : 46, hi = o.hi || 9, pb = small ? 37 : 48, pt = small ? 24 : 38, X = f => B.x + l + (B.w - l - (small ? 9 : 20)) * (f - FA) / (FB - FA), Y = a => B.y + B.h - pb - (B.h - pb - pt) * min(a, hi * 1.04) / hi;
    card(g, B.x, B.y, B.w, B.h); pen.text(g, small ? '폭 (cm)' : '흔들리는 폭 (cm)', B.x + (small ? 6 : 14), B.y + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: WID}); pen.text(g, small ? '1초에 흔드는 횟수' : '땅이 1초에 흔들리는 횟수 (Hz)', B.x + B.w - (small ? 7 : 16), B.y + B.h - (small ? 9 : 14), px, {al: 'right', halo: 0, w: 600, c: FREQ});
    const dv = hi > 14 ? 10 : hi > 6 ? 4 : 2; for (let a = dv; a <= hi; a += dv) { pen.line(g, [[X(FA), Y(a)], [X(FB), Y(a)]], '#e8edf2', 1.2); pen.text(g, `${a}`, X(FA) - (small ? 4 : 8), Y(a), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const f of [1, 2]) pen.text(g, `${f}`, X(f), Y(0) + (small ? 10 : 14), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(FA), Y(0)], [X(FB), Y(0)]], GREY, 1.8);
    if (o.under) o.under(X, Y);
    L.forEach(q => { curve(g, f => AMP(f, q.g, q.w0), FA, FB, X, Y, q.c, q.wd || (small ? 2.2 : 3.4), q.dash); });
    if (o.f) { pen.line(g, [[X(o.f), Y(0)], [X(o.f), Y(hi)]], 'rgba(31,127,76,.6)', small ? 1.4 : 2, [5, 4]); L.forEach(q => { if (q.dot !== 0) pen.dot(g, X(o.f), Y(AMP(o.f, q.g, q.w0)), small ? 4.4 : 8, q.c); }); }
    return {X, Y};
  };
  /* 맞을 때와 어긋날 때 */
  const grow = (g, w, h, m) => {
    const {small, A} = m, Z = zone(m), lw = small ? 106 : 236, px = small ? 13 : 16, t = still ? 6.4 : m.t % 9, T = 7, u = min(t, 8.2), g0 = .4, fd = t > 8.2 ? 1 - (t - 8.2) / .8 : 1, F = [1.25, 1.7], y = (f, v) => 100 * M.start(v, TAU * f, g0, W0, ACC, -PI / 2).x * (v === u ? fd : 1), G = cityGeo(m, {x: Z.x0, w: lw}), fl = G.fl * 1.36, cx = Z.x0 + lw * .5, k = fl * .2, dx = soil(TAU * 1.25 * u - PI / 2, 1.25) * fd * k;
    sky(g, w, h, m, G.yb); land(g, w, h, m, G.yb, dx); tower(g, cx + dx, G.yb, 8, fl, fl * 3.1, y(1.25, u) * k, C.orange, '#f9e2cd'); pen.chip(g, '8층', cx, G.yb + (small ? 13 : 28), px, {c: C.orangeT, W: w});
    const B = {x: Z.x0 + lw + (small ? 6 : 16), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x; card(g, B.x, B.y, B.w, B.h);
    F.forEach((f, i) => {
      const cy = B.y + B.h * (i ? .77 : .33), a = B.x + (small ? 10 : 24), b = B.x + B.w - (small ? 10 : 24), X = v => a + (b - a) * v / T, s = B.h * (small ? .016 : .0185), c = i ? '#76838f' : C.orange;
      pen.text(g, i ? (small ? '어긋날 때 · 1초에 1.7번' : '박자가 어긋날 때 · 1초에 1.7번') : (small ? '맞을 때 · 1초에 1.25번' : '박자가 맞을 때 · 1초에 1.25번'), a, B.y + B.h * (i ? .57 : 0) + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: i ? '#5a6671' : C.orangeT});
      pen.line(g, [[a, cy], [b, cy]], '#c3ccd5', 1.4, [5, 4]); g.save(); g.globalAlpha = fd;
      if (!i) for (const e of [1, -1]) curve(g, v => e * AMP(1.25, g0) * (1 - exp(-g0 * v)), 0, min(u, T), X, v => cy - v * s, 'rgba(160,58,148,.7)', small ? 1.5 : 2.2, [6, 5], 50);
      curve(g, v => 100 * M.start(v, TAU * f, g0, W0, ACC, -PI / 2).x, 0, min(u, T), X, v => cy - v * s, c, small ? 2 : 3.2, 0, 260); g.restore();
    });
    pen.text(g, '시간', B.x + B.w - (small ? 8 : 20), B.y + B.h - (small ? 10 : 16), px, {al: 'right', halo: 3, c: C.soft});
  };
  /* 두 벽: 어긋남과 저항이 만드는 직각삼각형 */
  const walls = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), lw = small ? 92 : 200, px = small ? 13 : 16, f = nowF(m), om = TAU * f, d = M.off(om, W0), r = M.drag(om, s.g), A = AMP(f, s.g), G = cityGeo(m, {x: Z.x0, w: lw}), fl = G.fl * 1.3, cx = Z.x0 + lw * .5, k = fl * .2, ph = still ? M.lag(om, s.g, W0) : m.mem.ph, dx = soil(ph, f) * k;
    sky(g, w, h, m, G.yb); land(g, w, h, m, G.yb, dx); tower(g, cx + dx, G.yb, 8, fl, fl * 2.9, st(ph, f, s.g) * k, C.orange, '#f9e2cd'); pen.chip(g, `${num(f, 2)} Hz`, cx, G.yb + (small ? 13 : 28), px, {c: FREQ, W: w});
    const B = {x: Z.x0 + lw + (small ? 4 : 14), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x; card(g, B.x, B.y, B.w, B.h);
    const u = (B.w - (small ? 26 : 60)) / 74, ox = B.x + (small ? 14 : 30) + 41 * u, oy = B.y + B.h * (small ? .5 : .52), Zx = clamp(ox + d * u, B.x + 8, B.x + B.w - 8), Zy = oy - r * u;
    pen.line(g, [[B.x + (small ? 8 : 16), oy], [B.x + B.w - (small ? 8 : 16), oy]], '#c9d2da', 1.6);
    pen.line(g, Array.from({length: 41}, (_, i) => { const o = TAU * mix(.9, 1.6, i / 40); return [ox + M.off(o, W0) * u, oy - M.drag(o, s.g) * u]; }), 'rgba(160,58,148,.25)', small ? 2 : 3);
    if (abs(d * u) > 2) pen.line(g, [[ox, oy], [Zx, oy]], OFF, small ? 5 : 9); pen.line(g, [[Zx, oy], [Zx, Zy]], DRAG, small ? 5 : 9); pen.line(g, [[ox, oy], [Zx, Zy]], WID, small ? 2.6 : 4.4); pen.dot(g, ox, oy, small ? 4 : 7, C.ink);
    const y1 = B.y + (small ? 15 : 28); pen.chip(g, small ? '저항' : '저항의 몫 2γω', d > 6 ? B.x + (small ? 6 : 16) : B.x + B.w - (small ? 6 : 16), y1, px, {al: d > 6 ? 'left' : 'right', c: DRAG, W: w}); pen.text(g, small ? '느릴 때 →' : '땅이 느릴 때 →', B.x + B.w - (small ? 7 : 16), oy + (small ? 15 : 26), px, {al: 'right', c: OFF, w: 600}); pen.text(g, small ? '← 빠를 때' : '← 땅이 빠를 때', B.x + (small ? 7 : 16), oy + (small ? 15 : 26), px, {al: 'left', c: OFF, w: 600});
    pen.text(g, small ? '어긋남' : '어긋난 정도', B.x + B.w * .5, oy + (small ? 15 : 26), px, {c: OFF, w: 600});
    /* 폭: 0.5 를 빗변으로 나눈 값 */
    const y2 = B.y + B.h * (small ? .84 : .82), a = B.x + (small ? 10 : 24), L = B.w - (small ? 20 : 48); pen.text(g, `폭 = 0.5 ÷ ${num(Math.hypot(d, r), 1)} = ${num(A, 1)} cm`, a, y2 - (small ? 17 : 32), px, {al: 'left', halo: 0, w: 600, c: WID}); pen.box(g, a, y2 - (small ? 5 : 9), L, small ? 10 : 18, 4, '#eef1f4'); pen.box(g, a, y2 - (small ? 5 : 9), L * A / 4.4, small ? 10 : 18, 4, WID);
  };
  /* 저항을 키우며 곡선이 눕는다 */
  const damp = (g, w, h, m) => {
    const {small, s, b} = m, Z = zone(m), lw = small ? 92 : 200, px = small ? 13 : 16, gm = still || m.mem.own ? s.g : key(m.t, [[0, b.g], [.8, b.g], [4, s.g], [7.4, s.g], [8.6, b.g]]), G = cityGeo(m, {x: Z.x0, w: lw}), fl = G.fl * (small ? 1.12 : 1.3), cx = Z.x0 + lw * .5, k = fl * .2, ph = still ? M.lag(TAU * s.f, gm, W0) : m.mem.ph, dx = soil(ph, s.f) * k, pk = M.peak(gm, W0) / TAU;
    sky(g, w, h, m, G.yb); land(g, w, h, m, G.yb, dx); tower(g, cx + dx, G.yb, 8, fl, fl * 2.9, st(ph, s.f, gm) * k, C.orange, '#f9e2cd', {brace: `rgba(194,58,43,${clamp((gm - b.g) / 1.2, 0, .85)})`}); pen.chip(g, `γ ${num(gm, 1)}`, cx, G.yb + (small ? 13 : 28), px, {c: DRAG, W: w});
    const B = {x: Z.x0 + lw + (small ? 4 : 14), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x;
    const q = chart(g, m, B, [{g: b.g, w0: W0, c: '#c0c8d0', dot: 0}, {g: gm, w0: W0, c: C.orange}], {under: (X, Y) => { pen.line(g, [[X(1.25), Y(0)], [X(1.25), Y(8.6)]], '#a9b3bd', 1.6, [5, 4]); }}), x = q.X(pk), y = q.Y(AMP(pk, gm));
    pen.line(g, [[x, y], [x, q.Y(0)]], WID, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, x, y, small ? 4.4 : 8, WID); pen.chip(g, `봉우리 ${num(pk, 2)}${small ? '' : ' Hz'}`, max(x - (small ? 6 : 12), q.X(FA) + (small ? 78 : 130)), small && y < B.y + 60 ? y + 12 : y - (small ? 14 : 24), px, {al: 'right', c: WID, W: w}); pen.chip(g, small ? '1.25' : '고유 1.25 Hz', q.X(1.25) + (small ? 6 : 12), B.y + (small ? 38 : 60), px, {al: 'left', c: '#6d7883', W: w});
  };
  /* 흔드는 받침대 위의 얇은 모형 건물. y, X 는 cm */
  const rig = (g, w, h, m, X, y, k, o = {}) => {
    const {small, A} = m, Z = zone(m), yb = h - (small ? 44 : 92), cx = Z.x0 + Z.W * .5, H = yb - Z.top - (small ? 26 : 56), n = 5, bw = small ? 46 : 104, D = i => y * k * (i / n) ** 1.25;
    pen.fade(g, 0, 0, w, h, '#eaf0f7', '#fbfcfe'); pen.fade(g, 0, h - (small ? 14 : 28), w, small ? 14 : 28, '#cfd6de', '#b7c0ca');
    const px = cx + X * k, tw = bw * 2.3; pen.box(g, cx - tw * .95, h - (small ? 26 : 52), tw * 1.9, small ? 12 : 24, 3, '#6d7986'); for (const e of [-.55, -.2, .2, .55]) pen.dot(g, cx + tw * e + X * k * .5, h - (small ? 30 : 61), small ? 4 : 8, '#aab4be'); pen.box(g, px - tw / 2, yb, tw, small ? 10 : 22, 3, '#8b97a4');
    const mx = cx + tw * .95 + (small ? 12 : 26); pen.box(g, mx - (small ? 11 : 24), h - (small ? 42 : 86), small ? 24 : 52, small ? 28 : 58, 4, '#5c6875'); pen.line(g, [[px + tw / 2, yb + (small ? 5 : 11)], [mx - (small ? 8 : 18), yb + (small ? 5 : 11)]], '#5c6875', small ? 3 : 6);
    if (o.ref) pen.line(g, [[cx, Z.top + 4], [cx, yb]], 'rgba(31,127,76,.6)', small ? 1.6 : 2.4, [6, 5]);
    for (const e of [-1, 1]) pen.line(g, Array.from({length: 21}, (_, i) => { const u = i / 20 * n; return [px + e * bw / 2 + D(u), yb - H * u / n]; }), '#e0a054', small ? 2.4 : 4.4);
    for (let i = 1; i <= n; i++) pen.box(g, px - bw / 2 - 3 + D(i), yb - H * i / n - (small ? 2.4 : 5), bw + 6, small ? 5 : 10, 2, i === n ? '#c23a2b' : '#b87b36');
    if (o.cover) { pen.box(g, cx - bw * 1.3, Z.top - 2, bw * 2.6, H * .94, 6, '#c9ab7f'); g.strokeStyle = '#a5845a'; g.lineWidth = small ? 1.6 : 3; g.strokeRect(cx - bw * 1.3, Z.top - 2, bw * 2.6, H * .94); pen.text(g, '?', cx, Z.top + H * .45, small ? 30 : 64, {halo: 0, w: 700, c: '#fff'}); }
    return {cx, top: yb - H, x: px + D(n), yb, H, px};
  };

  const reset = m => { m.mem.Y = B3.map(() => ({x: 0, v: 0})); m.mem.ph = -PI / 2; };
  const bld = {
    k: '건물', nick: '흔들리는 건물',
    s: {f: 1.25, g: .4}, b: {f: 1.25, g: .4}, act: 'f', cols: '1.15fr 1.05fr 1.2fr',
    n: {
      f: {i: 1, at: [0, 0], n: '땅이 흔들리는 진동수', u: 'Hz', d: 2, min: .4, max: 2.6, step: .05, x0: .4, c: FREQ},
      g: {i: 1, at: [0, 1], n: '건물의 저항 γ', u: '/s', d: 1, min: .2, max: 3, step: .1, x0: 0, c: DRAG},
      d: {at: [1, 0], n: '어긋난 정도', u: '/s²', d: 1, c: OFF, f: s => abs(M.off(TAU * s.f, W0)), tag: () => '', e: s => `| 7.85² − ${tint(FREQ, num(TAU * s.f, 2))}² |`},
      r: {at: [1, 1], n: '저항의 몫', u: '/s²', d: 1, c: DRAG, f: s => M.drag(TAU * s.f, s.g), e: s => `2 × ${tint(DRAG, num(s.g, 1))} × ${tint(FREQ, num(TAU * s.f, 2))}`},
      A: {at: [2, .5], n: '8층 건물이 흔들리는 폭', u: 'cm', d: 1, c: WID, f: s => AMP(s.f, s.g), lo: () => 0, hi: s => max(8.6, AMP(M.peak(s.g, W0) / TAU, s.g) * 1.08), tag: (s, b) => { const k = AMP(s.f, s.g) / AMP(b.f, b.g); return abs(k - 1) < .005 ? '그대로' : k < .1 ? `${num(k, 2)}배` : `${trim(k, 1)}배`; }, e: s => `0.5 m/s² ÷ √(${tint(OFF, num(abs(M.off(TAU * s.f, W0)), 1))}² + ${tint(DRAG, num(M.drag(TAU * s.f, s.g), 1))}²)`},
    },
    l: [['f', 'd', '고유 진동수와 견줘요'], ['f', 'r'], ['g', 'r'], ['d', 'A', '작을수록 크게'], ['r', 'A']],
    enter(m) { m.mem.own = 0; reset(m); },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    tick(m, e) {
      const q = m.mem; if (!q.Y) reset(m);
      const f = nowF(m), g = m.s.g; if (m.ui.wait === 1) return reset(m);
      if (m.ui.sim && !still) { const n = max(1, Math.ceil(e / .005)), d = e / n; for (let i = 0; i < n; i++) { q.Y.forEach((y, j) => M.step(y, q.ph, TAU * f, g, TAU * M.own(B3[j][0]), ACC, d)); q.ph += TAU * f * d; } } else q.ph += TAU * f * e;
    },
    knobs(m) { if (!m.ui.k) return []; const q = chartAt(m); return [{id: 'f', x: q.X(m.s.f), y: q.Y(AMP(m.s.f, m.s.g)), r: m.small ? 30 : 42}]; },
    pull(m, id, x) { const q = chartAt(m); m.mem.own = 1; m.set({f: clamp(round((FA + (x - q.X(FA)) / (q.X(FB) - q.X(FA)) * (FB - FA)) * 20) / 20, FA, FB)}, 'f'); },
    steps: [
      {
        k: '예상', h: '지진이 오면 어느 건물이<br>가장 크게 흔들릴까요?', p: '땅이 1초에 1.25번씩 옆으로 흔들릴 거예요. 튼튼하기는 셋이 모두 같아요. 땅과 건물의 흔들림은 크게 그렸어요.',
        s: {f: 1.25, g: .4}, show: [], fix: 1, ui: {quake: 1}, ask: ['가장 높은 12층', '가운데 8층', '셋 다 비슷하게'],
        a: {h: '8층 건물만<br>크게 흔들려요', show: ['A'], ui: {sim: 1, ref: 1}, enter: reset, p: ['높다고 늘 크게 흔들리지는 않아요. 이번 땅의 박자는 8층과 맞아요.', '맞아요. 이번 땅의 박자가 하필 8층과 맞아요.', '같은 땅 위에서도 8층만 점점 크게 흔들려요.']},
        go: '왜 8층일까요?',
      },
      {
        k: '고유', h: '건물마다 저절로<br>흔들리는 빠르기가 있어요', p: '꼭대기를 줄로 당겼다 놓으면 5층은 1초에 2번, 8층은 1.25번, 12층은 0.83번 흔들려요. 높을수록 느려요. 한 층마다 주기가 약 0.1초씩 길어진다고 어림했어요.',
        s: {f: 1.25, g: .4}, show: [], lit: [], fix: 1, ui: {snap: 1},
      },
      {
        k: '박자', h: '박자가 맞으면<br>흔들릴 때마다 더 커져요', p: '땅이 미는 때와 건물이 돌아오는 때가 맞으면 흔들림이 쌓여요. 저항이 빼앗는 만큼과 같아지면 더는 자라지 않아요. 어긋나면 밀다가 막다가 해서 자라지 못해요.',
        s: {f: 1.25, g: .4}, show: ['d', 'A'], lit: ['f', 'd', 'A'], fix: 1, ui: {grow: 1},
      },
      {
        k: '곡선', h: '땅의 빠르기를 바꿔 가면<br>건물마다 봉우리가 하나예요', p: '느린 흔들림에는 12층이, 빠른 흔들림에는 5층이 크게 흔들려요. 이렇게 고유한 진동수와 맞아 크게 흔들리는 것을 <b>공명</b>이라고 해요.',
        s: {f: 1.25, g: .4}, show: ['d', 'A'], lit: ['f', 'd', 'A'], fix: 1, ui: {sweep: 1},
      },
      {
        k: '저항', h: '저항이 크면<br>봉우리가 낮고 넓어져요', p: '흔들림을 막는 장치를 달면 봉우리가 내려앉아요. 꼭대기의 자리도 고유 진동수보다 조금 아래인 √(ω₀² − 2γ²)로 옮겨 가요.',
        s: {f: 1.25, g: 2}, b: {f: 1.25, g: .4}, act: 'g', show: ['r', 'A'], lit: ['g', 'r', 'A'], fix: 1, ui: {damp: 1},
      },
      {
        k: '두 벽', h: '어긋남과 저항, 두 벽이<br>흔들림을 막아요', p: '가로가 어긋난 정도, 세로가 저항의 몫이에요. 폭은 0.5 m/s²를 빗변으로 나눈 값이에요. 박자가 맞으면 가로가 0이 되고, 저항만 남아 막아요.',
        s: {f: 1.25, g: .8}, b: {f: 1.25, g: .8}, fix: 1, ui: {wall: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { return `1초에 ${trim(s.f, 2)}번 흔들면<br>8층은 ${num(AMP(s.f, s.g), 1)} cm씩 흔들려요`; }, p: '곡선 위의 점을 좌우로 끌어 땅의 빠르기를 바꿔 보세요. 저항도 바꿔 보세요. <b>A = (F₀/m) ÷ √((ω₀² − ω²)² + 4γ²ω²)</b>',
        s: {f: 1.05, g: .4}, b: {f: 1.25, g: .4}, ui: {sim: 1, ref: 1, ch: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '공명할 때 꼭대기는<br>몇 cm씩 흔들릴까요?', p: '흔드는 받침대 위의 모형이에요. ω₀ = 10 rad/s, γ = 0.5 /s예요. 이제 받침대를 ω₀와 같은 빠르기로, 가속도 크기 F₀/m = 2 m/s²로 흔들어요.',
            s: {f: 1.25, g: .5}, b: {f: 1.25, g: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {lab: 1}, after: {lab: 2}, then: m => { m.t = 0; }, ask: ['2 cm', '20 cm', '끝없이 커진다'], ok: 1,
            yes: '맞았어요. 20 cm예요', yp: 'ω = ω₀이면 어긋남이 0이라 저항만 남아요. 2 ÷ (2 × 0.5 × 10) = 0.2 m예요. 가만히 밀 때의 2 cm보다 Q = 10배 커요.',
            why: ['F₀/m을 ω₀²으로 나눈 값이에요. 아주 천천히 밀 때의 폭이에요.', '', '저항이 없을 때의 이야기예요. 저항이 있으면 빼앗기는 만큼과 같아지는 곳에서 멈춰요.'],
          },
          {
            h: '12층 건물만 크게<br>흔들리는 빠르기를 찾으세요', p: '땅의 진동수를 정하고 흔들어 보세요. 저항은 그대로예요.',
            s: {f: 1.7, g: .4}, b: {f: 1.7, g: .4}, show: [], lit: ['f'], fix: ['g'], ui: {tune: 1, wait: 1, sim: 1, ref: 1}, after: {tune: 0, wait: 0}, btn: '흔들기', throw: m => { reset(m); return 6; },
            ok: ({s}) => AMP(s.f, s.g, TAU * M.own(12)) > .85 * AMP(M.peak(s.g, TAU * M.own(12)) / TAU, s.g, TAU * M.own(12)), yes: '맞았어요. 약 0.83 Hz예요', yp: '12층의 주기는 약 0.1 × 12 = 1.2초이니 1초에 1 ÷ 1.2 = 0.83번이에요. 높은 건물은 느린 흔들림에 약해요.',
            no: ({s}) => (s.f > .85 ? (abs(s.f - 1.25) < .16 ? '8층이 흔들렸어요. 12층은 8층보다 느리게 흔들리는 건물이에요.' : '아직 너무 빨라요. 높은 건물일수록 느리게 흔들려요.') : '너무 느려요. 1.2초에 한 번보다 느리지 않게 해 보세요.'),
          },
          {
            h: '8층 건물을 더 단단하게<br>고치면 덜 흔들릴까요?', p: '이번 땅은 1초에 1.6번 흔들려요. 고유 진동수가 1.25 Hz인 건물에 버팀대를 대서 1.6 Hz가 됐어요. 저항은 그대로예요.',
            s: {f: 1.6, g: .4}, b: {f: 1.6, g: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {stiff: 1}, after: {stiff: 2}, ask: ['단단해져서 덜 흔들린다', '더 크게 흔들린다', '똑같이 흔들린다'], ok: 1,
            yes: '맞았어요. 약 5배 크게 흔들려요', yp: '단단하게 하니 고유 진동수가 땅의 박자와 맞아 버렸어요. 폭은 1.2 cm에서 6.2 cm가 돼요. 튼튼함보다 박자를 피하는 것이 먼저예요.',
            why: ['가만히 밀 때는 그래요. 흔들 때는 고유 진동수가 땅의 박자와 얼마나 가까운지가 더 중요해요.', '', '고유 진동수가 달라졌으니 어긋난 정도도 달라졌어요.'],
          },
          {
            h: '받침대를 아주 빠르게 흔들면<br>모형의 꼭대기는 어떻게 될까요?', p: '모형의 고유 진동수보다 훨씬 빠르게 흔들고 있어요. 가림판 뒤의 꼭대기를 생각해 보세요.',
            s: {f: 2.6, g: .4}, b: {f: 2.6, g: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 1}, after: {fast: 2}, ask: ['받침대와 함께 움직인다', '거의 제자리에 남는다', '받침대보다 훨씬 크게 흔들린다'], ok: 1,
            yes: '맞았어요. 거의 제자리예요', yp: 'ω가 아주 크면 분모에 ω²만 남아 땅에서 본 폭이 땅이 움직인 거리와 같아져요. 방향은 반대라서 꼭대기는 제자리예요. 지진계가 이 원리로 땅의 움직임을 재요.',
            why: ['아주 천천히 흔들 때의 이야기예요.', '', '박자가 맞을 때의 이야기예요. 지금은 훨씬 빨라요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, A, small} = m, Z = zone(m), px = small ? 13 : 16, all = {x: Z.x0, w: Z.W};
      if (ui.grow) grow(g, w, h, m);
      else if (ui.wall) walls(g, w, h, m);
      else if (ui.damp) damp(g, w, h, m);
      else if (ui.quake) {
        /* 지진파의 앞머리가 건물 바로 앞까지 와서 사그라든다 */
        const t = still ? 2.8 : m.t % 5, R = far(m), G = cityGeo(m, R), end = G.X[0] - G.bw / 2 - (small ? 5 : 10), at = mix(A.x0 - (small ? 6 : 14), end, clamp(t / 3.4, 0, 1)); city(g, w, h, m, R, [0, 0, 0], 0, {wave: at, fade: t > 3.4 ? 1 - ease((t - 3.4) / 1.4) : 1});
        pen.chip(g, '지진파', Z.x0 + (small ? 0 : 4), G.yb - (small ? 26 : 52), px, {al: 'left', c: '#8a5a2b', W: w});
      }
      else if (ui.snap) {
        /* 당겼다 놓기 */
        const t = still ? 1.6 : m.t % 8, H = 1.2, d = 6, v = B3.map(([n]) => (t < H ? d * ease(t / .9) : 100 * M.free(t - H, s.g, TAU * M.own(n), d / 100, 0).x * (t > 7.4 ? 1 - (t - 7.4) / .6 : 1)));
        const G = city(g, w, h, m, far(m), v, 0, {rope: (p, i, G) => { if (t < H) { pen.line(g, [[p.x + G.bw / 2, p.y + G.fl * .3], [G.X[i] + G.bw * 1.25, G.yb - (small ? 3 : 6)]], '#7a5a3c', small ? 1.6 : 2.6); pen.box(g, G.X[i] + G.bw * 1.25 - 4, G.yb - (small ? 7 : 13), 8, small ? 7 : 13, 2, '#7a5a3c'); } }});
        B3.forEach(([n, c], i) => { const k = t < H ? 0 : floor((t - H) * M.own(n) + 1e-6), y = G.yb - n * G.fl - G.fl * 1.9; pen.chip(g, small ? `${k}번` : `${k}번 흔들림`, G.X[i], max(y, Z.top + (small ? 8 : 14)), px, {c, W: w}); });
        if (!small) pen.chip(g, `${num(max(0, min(t, 7.4) - H), 1)}초`, Z.x0 + 4, Z.top + 16, px, {al: 'left', c: C.ink, W: w});
      } else if (ui.sweep) {
        const f = nowF(m), ph = still ? M.lag(TAU * f, s.g, W0) : m.mem.ph, lw = Z.W * (small ? .5 : .54), R = {x: Z.x0, w: lw * .95}; city(g, w, h, m, R, B3.map(([n]) => st(ph, f, s.g, TAU * M.own(n))), soil(ph, f), {ref: 1});
        chart(g, m, {x: Z.x0 + lw + (small ? 6 : 16), y: Z.top, w: Z.W - lw - (small ? 6 : 16), h: Z.H}, B3.map(([n, c]) => ({g: s.g, w0: TAU * M.own(n), c})), {f, hi: 13});
      } else if (ui.lab) {
        const go = ui.lab > 1, T = 9, t = still ? 5 : go ? m.t % T : m.t, om = go ? 10 : 3.2, k = small ? 3 : 6.4, fd = go && t > T - .8 && !still ? (T - t) / .8 : 1, y = go ? 100 * M.start(t, 10, .5, 10, 2, -PI / 2).x * fd : 100 * M.steady(om * t, om, .5, 10, .05 * om * om).x, D = go ? 2 : 5, q = rig(g, w, h, m, D * (go ? sin(om * t) * fd : cos(om * t)), y, k, {ref: 1});
        for (const e of go ? [-20, 0, 20] : []) { pen.line(g, [[q.cx + e * k, q.top - (small ? 8 : 16)], [q.cx + e * k, q.top - (small ? 16 : 32)]], WID, small ? 1.8 : 3); if (e) pen.chip(g, '20 cm', q.cx + e * k + (e < 0 ? -1 : 1) * (small ? 6 : 12), q.top - (small ? 13 : 25), px, {al: e < 0 ? 'right' : 'left', c: WID, W: w}); }
        if (!go) pen.chip(g, '박자가 맞으면 몇 cm?', q.cx, q.top - (small ? 15 : 28), px, {c: WID, W: w});
      } else if (ui.fast) {
        const om = 9, ph = still ? 0 : om * m.t, D = small ? 6 : 6, k = small ? 3.4 : 7, y = 100 * M.steady(ph, om, .1, 1.2, D / 100 * om * om).x, q = rig(g, w, h, m, D * cos(ph), y, k, {ref: ui.fast > 1, cover: ui.fast < 2});
        if (ui.fast > 1) { pen.chip(g, '꼭대기는 제자리', q.cx + (small ? 34 : 74), q.top + (small ? 2 : 0), px, {al: 'left', c: C.red, W: w}); }
      } else if (ui.stiff) {
        const two = ui.stiff > 1, f = 1.6, ph = still ? 1.4 : m.mem.ph, G = cityGeo(m, all), fl = G.fl * 1.3, bw = fl * 3, k = fl * .2, dx = soil(ph, f) * k; sky(g, w, h, m, G.yb); land(g, w, h, m, G.yb, dx);
        (two ? [[.2, 1.25, 0], [.6, 1.6, 1]] : [[.5, 1.25, 0]]).forEach(([a, f0, br]) => { const x = Z.x0 + Z.W * a, v = st(ph, f, .4, TAU * f0); tower(g, x + dx, G.yb, 8, fl, bw, v * k, C.orange, '#f9e2cd', {brace: br ? '#7b5a36' : 0}); pen.chip(g, `고유 ${f0} Hz`, x, G.yb + (small ? 13 : 28), px, {c: C.orangeT, W: w}); if (two) pen.chip(g, `${num(AMP(f, .4, TAU * f0), 1)} cm`, x, G.yb - 8 * fl - fl * 1.7, small ? 14 : 18, {c: WID, W: w}); });
      } else {
        /* 바꿔 보기 · 맞춰 보기 · 예상의 답 */
        const lw = ui.ch ? Z.W * (small ? .46 : .5) : Z.W, v = ui.wait === 1 ? [0, 0, 0] : live(m), dx = ui.wait === 1 ? 0 : groundX(m); city(g, w, h, m, ui.ch ? {x: Z.x0, w: lw} : far(m), v, dx, {ref: ui.ref, dim: ui.ch ? 8 : 0});
        if (ui.ch) { const q = chartAt(m), hi = q.hi; chart(g, m, q.B, [{g: m.b.g, w0: W0, c: '#c0c8d0', dot: 0}, {g: s.g, w0: W0, c: C.orange}], {f: s.f, hi}); pen.knob(g, q.X(s.f), q.Y(AMP(s.f, s.g)), WID, 'x', m.hot === 'f' || m.hold === 'f', small ? 11 : 13); }
      }
      if (!ui.lab && !ui.fast && !ui.quake) bigNote(g, m, ui.snap || ui.sim && !ui.ch || ui.tune);
      veil(g, A.x0, h, SKY);
    },
  };
  /* 예상: 왼쪽에 지진파가 올 자리를 둔다 */
  const far = m => { const Z = zone(m); return {x: Z.x0 + Z.W * .17, w: Z.W * .83}; };
  const chartAt = m => {
    const Z = zone(m), {small, s} = m, lw = Z.W * (small ? .46 : .5), B = {x: Z.x0 + lw + (small ? 6 : 16), y: Z.top, w: Z.W - lw - (small ? 6 : 16), h: Z.H}, hi = max(9, AMP(M.peak(s.g, W0) / TAU, s.g) * 1.12), l = small ? 26 : 46, pb = small ? 30 : 48, pt = small ? 24 : 38;
    return {B, hi, X: f => B.x + l + (B.w - l - (small ? 9 : 20)) * (f - FA) / (FB - FA), Y: a => B.y + B.h - pb - (B.h - pb - pt) * min(a, hi * 1.04) / hi};
  };

  /* ══ 2. 늦는 박자 ══ 손으로 용수철 위쪽을 2 cm 씩 흔든다. ω₀ = 6 rad/s. 위가 + */
  const O0 = 6, HAND = 2, HD = C.green, WT = C.orange, WTT = C.orangeT, LAG = C.blue, QC = '#8a6100', FO = O0 * O0 * HAND, WX = s => M.amp(s.w, s.g, O0, FO), LG = s => M.lag(s.w, s.g, O0), QF = s => M.Q(s.g, O0), deg = a => a * 180 / PI;
  const wall = (g, w, h, m) => {
    const {A, small} = m, q = small ? .5 : 1; pen.fade(g, 0, 0, w, h, '#f1eef7', '#fcfbfe');
    g.strokeStyle = 'rgba(165,150,200,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = A.x0; x < w; x += 48 * q) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y < h; y += 48 * q) { g.moveTo(A.x0, y); g.lineTo(w, y); } g.stroke();
  };
  const spring = (g, x, y1, y2, r, n, wd, c = '#9aa9bd') => {
    const a = y1 + r * .8, b = y2 - r * .8, D = (b - a) / (n * 2); pen.line(g, [[x, y1], [x, a]], '#6f7f90', wd); pen.line(g, [[x, b], [x, y2]], '#6f7f90', wd);
    for (let i = 0; i < n * 2; i++) if (i % 2) pen.line(g, [[x + r, a + D * i], [x - r, a + D * (i + 1)]], '#73849a', wd * .85);
    for (let i = 0; i < n * 2; i++) if (!(i % 2)) { const p = [[x - r, a + D * i], [x + r, a + D * (i + 1)]]; pen.line(g, p, '#5c6b7c', wd * 1.4); pen.line(g, p, c, wd); }
  };
  /* 손, 용수철, 추. u 는 손의 자리, x 는 추의 자리(cm). R {cx, top, H, z} */
  const hang = (g, m, R, u, x, o = {}) => {
    const {small} = m, q = o.q || 1, {cx, top, H, z} = R, hy = top + H * .16 - u * z, wy = top + H * .56 - x * z, r = (small ? 13 : 25) * q, k = (small ? .55 : 1) * q;
    if (o.ref !== 0) { pen.line(g, [[cx - r * 1.9, top + H * .56], [cx + r * 1.9, top + H * .56]], '#a9b3bd', small ? 1.2 : 1.8, [5, 4]); pen.line(g, [[cx - r * 1.9, top + H * .16], [cx + r * 1.9, top + H * .16]], '#a9b3bd', small ? 1.2 : 1.8, [5, 4]); }
    spring(g, cx, hy + 6 * k, wy - r * .9, (small ? 7 : 13) * q, 9, (small ? 1.6 : 2.8) * q);
    pen.line(g, [[cx + 5 * k, m.A.x0 ? top + 6 : top - 40 * k], [cx + 3 * k, hy - 18 * k]], '#5a86b8', 26 * k);   /* 넓은 화면에서는 소매가 맨 위 막대에 닿지 않게 */ pen.line(g, [[cx + 3 * k, hy - 20 * k], [cx + 2 * k, hy - 8 * k]], '#f0c39c', 18 * k); pen.box(g, cx - 13 * k, hy - 12 * k, 28 * k, 20 * k, 8 * k, '#f0c39c'); for (let i = 0; i < 3; i++) pen.line(g, [[cx - 5 * k + i * 7 * k, hy - 8 * k], [cx - 5 * k + i * 7 * k, hy + 5 * k]], '#d9a57c', 1.4 * k);
    pen.ball(g, cx, wy, r, '#e07b2a'); pen.box(g, cx - r * .24, wy - r * 1.22, r * .48, r * .34, 2, '#7d5a36');
    const ar = (X, y, v, c) => { if (abs(v) > 4) pen.arrow(g, X, y, X, y - v, c, (small ? 3.6 : 6.4) * q); };
    if (o.vh) ar(cx - r * 1.6, hy, o.vh, HD); if (o.vw) ar(cx + r * 1.6, wy, o.vw, WT); if (o.F) ar(cx - r * 1.55, wy, o.F, HD); if (o.V) ar(cx + r * 1.55, wy, o.V, C.blue);
    return {hy, wy, r, zero: top + H * .56};
  };
  /* 두 바늘: 초록은 손, 주황은 추. 위가 가장 높은 때 */
  const dial = (g, m, x, y, R, ph, d, o = {}) => {
    const {small} = m, T = (a, r) => [x + r * sin(a), y - r * cos(a)]; pen.dot(g, x, y, R + (small ? 3 : 6), '#fff'); g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = '#c9ced9'; g.lineWidth = small ? 1.8 : 3; g.stroke();
    for (let i = 0; i < 4; i++) pen.line(g, [T(i * PI / 2, R), T(i * PI / 2, R * .88)], '#a9b0bd', small ? 1.4 : 2.2);
    if (d > .01) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * .56, ph - d - PI / 2, ph - PI / 2); g.closePath(); g.fillStyle = 'rgba(35,96,196,.2)'; g.fill(); }
    pen.arrow(g, x, y, ...T(ph, R * .94), HD, small ? 3 : 5.4); pen.arrow(g, x, y, ...T(ph - d, R * .84), WT, small ? 3 : 5.4); pen.dot(g, x, y, small ? 3 : 5, C.ink);
    if (o.n) { const a = ph - d / 2; pen.text(g, `${num(deg(d))}°`, x + R * .34 * sin(a), y - R * .34 * cos(a), small ? 13 : 16, {w: 700, c: LAG}); }
  };
  const steady = (ph, w, g) => ({u: HAND * cos(ph), ...M.steady(ph, w, g, O0, FO), d: M.lag(w, g, O0), A: M.amp(w, g, O0, FO)});
  /* 흔들린 기록: 왼쪽 끝이 지금 */
  const rec = (g, m, B, w, gm, ph, z, cy) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 8 : 16, a = B.x + l, b = B.x + B.w - (small ? 8 : 18), T = TAU / w, span = T * (small ? 1.9 : 2.3), v = (b - a) / span, d = M.lag(w, gm, O0), A = M.amp(w, gm, O0, FO), X = s => a + s * v;
    card(g, B.x, B.y, B.w, B.h); pen.line(g, [[a, cy], [b, cy]], '#c3ccd5', 1.4, [5, 4]);
    curve(g, s => HAND * cos(ph - w * s), 0, span, X, y => cy - y * z, HD, small ? 2.2 : 3.6); curve(g, s => A * cos(ph - w * s - d), 0, span, X, y => cy - y * z, WT, small ? 2.4 : 4); pen.dot(g, a, cy - HAND * cos(ph) * z, small ? 4 : 7, HD); pen.dot(g, a, cy - A * cos(ph - d) * z, small ? 4 : 7, WT);
    /* 손이 가장 높던 때와 추가 가장 높던 때 */
    const y0 = cy - A * z - (small ? 12 : 24); for (let n = 0; n < 4; n++) { const s1 = (((ph % TAU) + TAU) % TAU) / w + n * T, s2 = s1 - d / w; if (s1 > span * .98 || s2 < 0) continue; g.save(); g.globalAlpha = clamp(min(s2 / span, (span * .98 - s1) / span) * 12, 0, 1); pen.line(g, [[X(s1), cy - HAND * z], [X(s1), y0]], HD, small ? 1.3 : 2, [4, 4]); pen.line(g, [[X(s2), cy - A * z], [X(s2), y0]], WT, small ? 1.3 : 2, [4, 4]); pen.span(g, X(s2), y0, X(s1), y0, LAG, small ? 2 : 3.4, small ? 4 : 6); pen.text(g, small ? '¼' : '¼박자', X((s1 + s2) / 2), y0 - (small ? 11 : 17), px, {w: 600, c: LAG}); g.restore(); }
    pen.text(g, '지금', a, B.y + B.h - (small ? 10 : 16), px, {al: 'left', halo: 3, c: C.soft}); pen.text(g, '지나간 때 →', b, B.y + B.h - (small ? 10 : 16), px, {al: 'right', halo: 3, c: C.soft});
  };
  /* 손의 힘이 추를 미는 일률: 위는 가는 쪽으로, 아래는 거꾸로 */
  const work = (g, m, B, w, gm, ph, name, c) => {
    const {small} = m, px = small ? 13 : 15, a = B.x + (small ? 6 : 14), b = B.x + B.w - (small ? 6 : 14), cy = B.y + B.h * (small ? .76 : .72), T = 2.4, d = M.lag(w, gm, O0), k = B.h * (small ? .4 : .46), f = s => cos(ph - w * s) * -sin(ph - w * s - d), n = small ? 70 : 130, P = i => { const s = T * i / n; return [a + (b - a) * i / n, f(s)]; }, L = Array.from({length: n + 1}, (_, i) => P(i));
    card(g, B.x, B.y, B.w, B.h, 8); for (const [e, col] of [[1, 'rgba(31,127,76,.55)'], [-1, 'rgba(194,58,43,.6)']]) pen.area(g, [[a, cy], ...L.map(([x, v]) => [x, cy - (v * e > 0 ? v * k : 0)]), [b, cy]], col);
    pen.line(g, [[a, cy], [b, cy]], GREY, 1.6); pen.text(g, name, B.x + B.w / 2, B.y + (small ? 12 : 18), px, {w: 600, c});
  };
  /* 두 추를 함께 흔들다가 함께 멈춘다 */
  const ring = (g, w, h, m) => {
    const {small} = m, Z = zone(m), t = still ? 5.4 : m.t % 10.4, t1 = 6, fd = t > 9.6 ? 1 - (t - 9.6) / .8 : 1, L = [[1.5, C.blue, 'Q = 2'], [.3, C.orange, 'Q = 10']], u = t < t1 ? HAND * sin(O0 * t) * min(1, t / .1) : HAND * sin(O0 * t1) * exp(-(t - t1) * 12), lw = small ? 134 : 270, z = Z.H * .0135, px = small ? 13 : 16;
    const f = (g0, v) => { if (v < t1) return M.start(v, O0, g0, O0, FO, -PI / 2).x; const e = M.start(t1, O0, g0, O0, FO, -PI / 2); return M.free(v - t1, g0, O0, e.x, e.v).x; };
    wall(g, w, h, m);
    const B = {x: Z.x0 + lw + (small ? 4 : 14), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x; card(g, B.x, B.y, B.w, B.h); const X = v => B.x + (small ? 10 : 24) + (B.w - (small ? 20 : 48)) * v / 9.4;
    pen.box(g, X(0), B.y + 4, X(t1) - X(0), B.h - 8, 4, 'rgba(31,127,76,.07)'); pen.text(g, small ? '흔드는 동안' : '손으로 흔드는 동안', X(t1 / 2), B.y + B.h - (small ? 10 : 18), px, {c: HD, w: 600}); pen.text(g, '멈춘 뒤', X(7.7), B.y + B.h - (small ? 10 : 18), px, {c: C.soft, w: 600});
    L.forEach(([g0, c, n], i) => {
      hang(g, m, {cx: Z.x0 + lw * (.27 + .48 * i), top: Z.top, H: Z.H, z}, u * fd, f(g0, min(t, 9.6)) * fd, {q: .86}); pen.chip(g, n, Z.x0 + lw * (.27 + .48 * i), Z.bot - (small ? 8 : 12), px, {c: i ? WTT : c, W: w});
      const cy = B.y + B.h * (i ? .6 : .17), s = B.h * .0122; pen.line(g, [[X(0), cy], [X(9.4), cy]], '#c3ccd5', 1.4, [5, 4]); g.save(); g.globalAlpha = fd; curve(g, v => f(g0, v), 0, min(t, 9.4), X, v => cy - v * s, c, small ? 1.8 : 3, 0, 280); g.restore();
    });
  };
  /* 폭과 늦는 각의 두 곡선 */
  const WA = 1, WB = 14, two = (g, m, B, s, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 32 : 54, gp = small ? 4 : 12, h1 = o.one ? B.h : (B.h - gp) * .52, X = w => B.x + l + (B.w - l - (small ? 9 : 20)) * (w - WA) / (WB - WA), hi = o.hi || max(12, FO / (2 * s.g * sqrt(36 - s.g * s.g)) * 1.1), top = B.y + (small ? 24 : 38), y0 = B.y + h1 - (o.one ? (small ? 28 : 46) : small ? 10 : 16), Y = a => y0 - (y0 - top) * min(a / hi, 1.03), sv = {X, Y, hi, y0};
    if (o.at) return sv;
    card(g, B.x, B.y, B.w, h1); pen.text(g, small ? '추의 폭 (cm)' : '추가 흔들리는 폭 (cm)', B.x + (small ? 6 : 14), B.y + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: WID});
    const dv = hi > 14 ? 10 : 5; for (let a = dv; a <= hi; a += dv) { pen.line(g, [[X(WA), Y(a)], [X(WB), Y(a)]], '#e8edf2', 1.2); pen.text(g, `${a}`, X(WA) - (small ? 4 : 8), Y(a), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(WA), y0], [X(WB), y0]], GREY, 1.8); if (o.old) curve(g, w => M.amp(w, o.old.g, O0, FO), WA, WB, X, Y, '#c0c8d0', small ? 1.8 : 2.6); curve(g, w => M.amp(w, s.g, O0, FO), WA, WB, X, Y, WID, small ? 2.4 : 4); pen.line(g, [[X(s.w), y0], [X(s.w), Y(M.amp(s.w, s.g, O0, FO))]], WID, small ? 1.4 : 2.2, [4, 4]); pen.dot(g, X(s.w), Y(M.amp(s.w, s.g, O0, FO)), small ? 4.6 : 8, WID);
    if (o.one) { for (const v of small ? [6] : [6, 12]) pen.text(g, `${v}`, X(v), y0 + (small ? 9 : 14), px, {halo: 0, c: C.soft}); pen.text(g, small ? '손의 ω' : '손이 흔드는 빠르기 ω (rad/s)', B.x + B.w - (small ? 7 : 16), B.y + B.h - (small ? 8 : 13), px, {al: 'right', halo: small ? 3 : 0, w: 600, c: HD}); return sv; }
    const b2 = B.y + h1 + gp, h2 = B.h - h1 - gp, t2 = b2 + (small ? 24 : 38), z0 = b2 + h2 - (small ? 18 : 30), D = a => z0 - (z0 - t2) * a / PI; card(g, B.x, b2, B.w, h2); pen.text(g, small ? '늦는 각' : '추가 늦는 각', B.x + (small ? l + 5 : 14), b2 + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: LAG});
    for (const [a, t] of [[PI, '180°'], [PI / 2, '90°']]) { pen.line(g, [[X(WA), D(a)], [X(WB), D(a)]], '#e8edf2', 1.2); pen.text(g, t, X(WA) - (small ? 2 : 8), D(a), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[X(WA), z0], [X(WB), z0]], GREY, 1.8);
    for (const v of small ? [6, 12] : [6]) pen.text(g, `${v}`, X(v), z0 + (small ? 9 : 14), px, {halo: 0, c: C.soft}); pen.text(g, small ? 'ω' : '손이 흔드는 빠르기 ω', X(WB), z0 + (small ? 9 : 15), px, {al: 'right', halo: 0, w: 600, c: HD}); pen.line(g, [[X(6), Y(hi * .98)], [X(6), z0]], 'rgba(120,132,145,.45)', 1.5, [4, 4]);
    curve(g, w => M.lag(w, s.g, O0), WA, WB, X, D, LAG, small ? 2.4 : 4); pen.dot(g, X(s.w), D(M.lag(s.w, s.g, O0)), small ? 4.6 : 8, LAG); return sv;
  };
  /* 저항이 0 으로 갈 때의 늦는 각 */
  const cliff = (g, w, h, m, go) => {
    const {small} = m, Z = zone(m), px = small ? 13 : 16, gm = still ? (go ? .004 : .9) : go ? exp(key(m.t, [[0, log(.9)], [.6, log(.9)], [4, log(.004)], [8, log(.004)], [8.8, log(.9)]])) : .9, l = small ? 40 : 70, X = v => Z.x0 + l + (Z.W - l - (small ? 16 : 40)) * (v - 3) / 6, y0 = Z.bot - (small ? 26 : 50), t2 = Z.top + (small ? 32 : 56), D = a => y0 - (y0 - t2) * a / PI, om = still ? 5.7 : key(m.t, [[0, 4], [.4, 4], [3, 5.7], [6, 5.7], [7, 4]]);
    wall(g, w, h, m); card(g, Z.x0, Z.top, Z.W, Z.H); pen.text(g, '늦는 각', Z.x0 + (small ? 8 : 18), Z.top + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600, c: LAG}); for (const [a, t] of [[PI, '180°'], [PI / 2, '90°'], [0, '0°']]) { pen.line(g, [[X(3), D(a)], [X(9), D(a)]], a ? '#e8edf2' : GREY, a ? 1.2 : 1.8); pen.text(g, t, X(3) - (small ? 5 : 10), D(a), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(6), D(PI)], [X(6), y0]], 'rgba(120,132,145,.6)', 1.6, [4, 4]); pen.text(g, 'ω₀', X(6), y0 + (small ? 12 : 20), px, {w: 600, c: OFF}); pen.text(g, small ? 'ω →' : '손이 흔드는 빠르기 ω →', X(9), y0 + (small ? 12 : 20), px, {al: 'right', halo: 0, w: 600, c: HD});
    curve(g, v => M.lag(v, gm, O0), 3, 9, X, D, LAG, small ? 2.6 : 4.4, 0, 420); pen.dot(g, X(om), D(M.lag(om, gm, O0)), small ? 5 : 9, LAG); pen.chip(g, `γ ${gm < .01 ? '거의 0' : num(gm, 2)}`, Z.x1 - (small ? 8 : 20), Z.top + (small ? 16 : 28), px, {al: 'right', c: DRAG, W: w});
    if (!go) pen.chip(g, '저항이 0이면?', X(4.2), D(PI * .6), px, {c: LAG, W: w});
  };
  /* 그네: 가장 빠를 때 민다 */
  const swingK = (g, w, h, m, go) => {
    const {small, A} = m, Z = zone(m), W = w - A.x0, yb = h - (small ? 16 : 34), top = Z.top + (small ? 6 : 14), L = (yb - top) * .78, cx = Z.x0 + Z.W * .5, T = 2.4, t = still ? T * .75 : m.t % (T * 5), am = go ? mix(.3, .62, t / (T * 5)) * (t > T * 4.7 ? mix(1, .3 / .62, ease((t - T * 4.7) / (T * .3))) : 1) : .46, om = TAU / T, th = am * cos(om * t), v = -sin(om * t), px = small ? 13 : 17, P = [cx + L * sin(th), top + L * cos(th)];
    pen.fade(g, 0, 0, w, yb, '#cfe5f8', '#f5fafd'); pen.fade(g, 0, yb, w, h - yb, '#a9cf8f', '#8dbb75'); for (let i = 0; i < 7; i++) { const x = A.x0 + W * (i + .4) / 7, r = small ? 15 : 34; pen.dot(g, x, yb - r * .7, r, i % 2 ? '#b9dba8' : '#a9d097'); }
    for (const e of [-1, 1]) { pen.line(g, [[cx + e * L * .82, yb + 4], [cx + e * L * .62, top]], '#b5603f', small ? 4 : 9); } pen.line(g, [[cx - L * .66, top], [cx + L * .66, top]], '#c97049', small ? 5 : 10);
    g.beginPath(); g.arc(cx, top, L, PI / 2 - .62, PI / 2 + .62); g.strokeStyle = 'rgba(70,89,106,.25)'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(cx, top); g.rotate(-th); const s = L * .3, l = small ? 2 : 3.6; pen.line(g, [[-2, 0], [-2, L]], '#6b7782', l * .7);
    pen.box(g, -s * .34, L, s * .7, s * .09, 2, '#7a5a3c'); const lean = clamp(v, -1, 1) * .18; pen.line(g, [[-s * .08, L - s * .06], [s * .34, L - s * .08]], '#3d5b86', s * .17); pen.line(g, [[s * .34, L - s * .08], [s * (.4 + lean), L + s * .3]], '#3d5b86', s * .14); pen.box(g, s * (.32 + lean), L + s * .27, s * .24, s * .1, s * .05, '#cf5a43');
    pen.line(g, [[-s * .08, L - s * .1], [-s * (.1 + lean * .6), L - s * .58]], '#e9b03c', s * .26); pen.line(g, [[-s * .1, L - s * .5], [0, L - s * .72]], '#f0c39c', s * .08); pen.dot(g, -s * (.1 + lean * .8), L - s * .84, s * .17, '#f0c39c'); g.beginPath(); g.arc(-s * (.1 + lean * .8), L - s * .87, s * .18, PI * .95, PI * 2.05); g.fillStyle = '#4b3526'; g.fill(); g.restore();
    if (go && v > .82) { const l2 = small ? 46 : 96; pen.arrow(g, P[0] - s * .55 - l2, P[1] - s * .4, P[0] - s * .5, P[1] - s * .4, HD, small ? 5 : 9); pen.chip(g, '지금 밀어요', P[0] - s * .5 - l2, P[1] - s * .4 - (small ? 18 : 32), px, {c: HD, W: w}); }
    if (go) pen.chip(g, '맨 아래에서 힘 × 속력이 가장 커요', cx, top + (small ? 20 : 34), px, {c: C.blue, W: w});
  };

  const sweepW = t => key(t, [[0, 1.5], [.6, 1.5], [3.2, 6], [5.6, 6], [8, 11], [9, 11], [10.4, 1.5]]);
  const nowW = m => (still || m.mem.own || !m.ui.sum ? m.s.w : sweepW(m.t));
  const beat = {
    k: '박자', nick: '늦는 박자',
    s: {w: 6, g: .6}, b: {w: 6, g: .6}, act: 'w', cols: '1.15fr 1.05fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '손이 흔드는 빠르기 ω', u: 'rad/s', d: 1, min: 1, max: 14, step: .5, x0: 1, c: HD},
      g: {i: 1, at: [0, 1], n: '저항 γ', u: '/s', d: 1, min: .3, max: 3, step: .1, x0: 0, c: DRAG},
      d: {at: [1, 0], n: '추가 늦는 각 δ', u: '°', c: LAG, f: s => deg(LG(s)), lo: () => 0, hi: () => 190, tag: () => '', e: s => `한 박자의 ${num(deg(LG(s)) / 360, 2)}만큼`},
      q: {at: [1, 1], n: 'Q', u: '', d: 1, c: QC, f: QF, e: s => `6 ÷ (2 × ${tint(DRAG, num(s.g, 1))})`},
      A: {at: [2, .5], n: '추가 흔들리는 폭', u: 'cm', d: 1, c: WID, f: WX, lo: () => 0, tag: (s, b) => { const k = WX(s) / WX(b); return abs(k - 1) < .005 ? '그대로' : `${num(k, k < .95 ? 2 : 1)}배`; }, e: s => `2 cm × ${tint(QC, num(QF(s), 1))} × (6 ÷ ${tint(HD, trim(s.w, 1))}) × sin ${tint(LAG, num(deg(LG(s))) + '°')}`},
    },
    l: [['w', 'd', '빠를수록 늦어요'], ['g', 'q', '작을수록 커요'], ['d', 'A', '4분의 1 박자일 때 크게'], ['q', 'A']],
    enter(m) { m.mem.own = 0; m.mem.ph = 0; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + nowW(m) * e; },
    knobs(m) { if (!m.ui.k) return []; const q = two(null, m, side(m), m.s, {one: 1, at: 1}); return [{id: 'w', x: q.X(m.s.w), y: q.Y(WX(m.s)), r: m.small ? 30 : 42}]; },
    pull(m, id, x) { const q = two(null, m, side(m), m.s, {one: 1, at: 1}); m.mem.own = 1; m.set({w: clamp(round((WA + (x - q.X(WA)) / (q.X(WB) - q.X(WA)) * (WB - WA)) * 2) / 2, WA, WB)}, 'w'); },
    steps: [
      {
        k: '예상', h: '손을 아주 빠르게 흔들면<br>추는 어떻게 움직일까요?', p: '용수철 위쪽을 잡고 천천히 오르내리니 추가 손과 함께 움직여요. 이제 이 추가 저절로 흔들리는 빠르기보다 훨씬 빠르게 흔들어요.',
        s: {w: 1.5, g: .6}, show: [], fix: 1, ui: {one: 1}, ask: ['손과 함께 더 크게 움직인다', '손과 반대로 조금만 움직인다', '전혀 움직이지 않는다'],
        a: {h: '손과 반대로<br>조금만 움직여요', s: {w: 10, g: .6}, show: ['A'], ui: {one: 1, vv: 1}, p: ['추는 따라가지 못해요. 올라가려고 하면 손은 벌써 내려가고 있어요.', '맞아요. 추가 뒤늦게 올라갈 때 손은 벌써 내려가고 있어요.', '거의 제자리지만 조금은 움직여요. 그것도 손과 반대로요.']},
        go: '왜 반대일까요?',
      },
      {
        k: '셋', h: '느리면 함께, 빠르면 반대로,<br>그 사이는 4분의 1 박자 늦어요', p: '초록 바늘이 손, 주황 바늘이 추예요. 바늘이 위를 가리킬 때 가장 높이 있어요. 빨리 흔들수록 추가 점점 더 늦어져요.',
        s: {w: 6, g: .6}, show: ['d', 'A'], lit: ['w', 'd'], fix: 1, ui: {trio: 1},
      },
      {
        k: '늦음', h: '공명에서는 손보다<br>4분의 1 박자 늦어요', p: '손이 가장 높이 올라간 뒤 4분의 1 박자가 지나야 추가 가장 높이 올라가요. 이때 추는 손보다 5배 크게 흔들려요.',
        s: {w: 6, g: .6}, show: ['d', 'A'], lit: ['w', 'd', 'A'], fix: 1, ui: {rec: 1},
      },
      {
        k: '밀기', h: '공명에서는 손의 힘이<br>늘 가는 쪽으로 밀어요', p: '초록이 손이 더해 주는 힘, 파랑이 추의 속도예요. 4분의 1 박자 늦으면 둘은 언제나 같은 쪽이에요. 다른 빠르기에서는 거꾸로 밀 때가 있어 덜 자라요.',
        s: {w: 6, g: .6}, show: ['d', 'A'], lit: ['d', 'A'], fix: 1, ui: {push: 1},
      },
      {
        k: 'Q', h: '저항이 작을수록<br>크게 자라고 오래 남아요', p: '공명에서 추는 손의 Q배로 흔들려요. <b>Q = ω₀/2γ</b> 손을 멈춰도 Q가 큰 추는 오래 흔들려요. 와인 잔이 맞는 소리에 울고, 라디오가 방송 하나만 고르는 것도 Q가 커서예요.',
        s: {w: 6, g: .3}, b: {w: 6, g: .6}, act: 'g', lit: ['g', 'q', 'A'], fix: 1, ui: {ring: 1},
      },
      {
        k: '합치기', h: '늦는 각이 흔들리는<br>폭을 정해요', p: '힘 가운데 속도 쪽으로 미는 몫이 sin δ예요. 그래서 90° 늦을 때 가장 크게 흔들리고, 0°나 180°에 가까우면 작아요.',
        s: {w: 6, g: .6}, fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = deg(LG(s)); return `추가 ${num(d)}° 늦고<br>손의 ${num(WX(s) / HAND, 1)}배로 흔들려요`; }, p: '곡선 위의 점을 좌우로 끌어 손의 빠르기를 바꿔 보세요. 저항이 크면 봉우리가 어떻게 되나요? <b>tan δ = 2γω ÷ (ω₀² − ω²)</b>',
        s: {w: 5, g: .6}, b: {w: 6, g: .6}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '손을 1 cm씩 흔들면<br>추는 몇 cm씩 흔들릴까요?', p: 'ω₀ = 10 rad/s, γ = 0.25 /s인 추를 공명하는 빠르기로 흔들어요. 지금은 아직 천천히 흔들고 있어요.',
            s: {w: 6, g: .3}, b: {w: 6, g: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.t = 0; }, ask: ['10 cm', '20 cm', '40 cm'], ok: 1,
            yes: '맞았어요. 20 cm예요', yp: 'Q = ω₀/2γ = 10 ÷ 0.5 = 20이에요. 공명에서는 손의 Q배로 흔들려요. 다 자라는 데에는 1/γ = 4초의 몇 배가 걸려요.',
            why: ['Q를 다시 구해 보세요. 2γ는 0.5예요.', '', 'ω₀를 γ로 나눈 값이에요. Q에는 2가 하나 더 있어요.'],
          },
          {
            h: '추가 손보다 딱 4분의 1<br>박자 늦게 움직이게 하세요', p: '두 바늘이 직각이 되도록 손의 빠르기를 바꾸고 확인해 보세요.',
            s: {w: 3, g: .8}, b: {w: 3, g: .8}, show: [], lit: ['w'], fix: ['g'], ui: {tune: 1}, after: {tune: 2}, btn: '확인',
            ok: ({s}) => abs(s.w - 6) < .26, yes: '맞았어요. ω = 6 rad/s예요', yp: '저항이 얼마든 ω = ω₀이면 꼭 90° 늦어요. 그래서 늦는 각을 보면 고유 진동수를 알아낼 수 있어요.',
            no: ({s}) => (s.w < 6 ? `아직 ${num(deg(LG(s)))}°만 늦어요. 더 빠르게 흔들어 보세요.` : `${num(deg(LG(s)))}°나 늦어요. 조금 천천히 흔들어 보세요.`),
          },
          {
            h: '그네를 크게 키우려면<br>언제 밀어야 할까요?', p: '같은 힘으로 아주 짧게 한 번씩 밀어요. 앞쪽으로 밀 거예요.',
            s: {w: 6, g: .6}, b: {w: 6, g: .6}, show: [], lit: [], keep: 1, fix: 1, ui: {kid: 1}, after: {kid: 2}, then: m => { m.t = 0; }, ask: ['뒤쪽 끝에서 멈춘 순간', '앞으로 가장 빠르게 지나는 순간', '앞쪽 끝에서 멈춘 순간'], ok: 1,
            yes: '맞았어요. 가장 빠를 때예요', yp: '힘이 하는 일의 빠르기는 힘 × 속력이에요. 멈춘 순간에는 속력이 0이라 그 짧은 동안 거의 일을 하지 못해요. 공명에서 힘이 속도와 발을 맞추는 까닭도 같아요.',
            why: ['그 순간의 속력은 0이에요. 힘 × 속력이 얼마일까요?', '', '멈췄다가 곧 뒤로 가는 순간이에요. 앞으로 밀면 오히려 막게 돼요.'],
          },
          {
            h: '저항이 0에 가까우면, 공명보다<br>조금 느릴 때 몇 도 늦을까요?', p: '저항이 있을 때의 곡선이에요. 저항을 0에 가깝게 줄이면 곡선이 어떻게 될지 생각해 보세요.',
            s: {w: 6, g: .9}, b: {w: 6, g: .9}, show: [], lit: [], keep: 1, fix: 1, ui: {cliff: 1}, after: {cliff: 2}, then: m => { m.t = 0; }, ask: ['0°에 가깝다', '90°에 가깝다', '180°에 가깝다'], ok: 0,
            yes: '맞았어요. 거의 0°예요', yp: 'tan δ = 2γω ÷ (ω₀² − ω²)에서 γ가 0이면 δ는 0°나 180°뿐이에요. 느리면 0°, 빠르면 180°로, ω₀에서 갑자기 바뀌어요.',
            why: ['', '꼭 ω = ω₀일 때만 90°예요. 조금이라도 느리면 어떻게 될까요?', 'ω₀보다 빠르게 흔들 때의 값이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m, Z = zone(m), px = small ? 13 : 16, ph = still ? 1.1 : m.mem.ph || 0;
      if (ui.kid) return swingK(g, w, h, m, ui.kid > 1), veil(g, A.x0, h, '246,250,252');
      if (ui.cliff) return cliff(g, w, h, m, ui.cliff > 1), veil(g, A.x0, h, '250,249,253');
      if (ui.ring) return ring(g, w, h, m), veil(g, A.x0, h, '250,249,253');
      wall(g, w, h, m);
      const z = Z.H * .0168;
      if (ui.one) {
        const q = steady(ph, s.w, s.g), cx = Z.x0 + Z.W * .42, H = Z.H * 1.26, k = small ? 26 : 56, D = {cx, top: Z.top, H, z: z * 1.7}, sp = v => (v > 0 ? 1 : -1) * k * clamp(abs(v) * 1.5, 0, 1);
        hang(g, m, D, q.u, q.x, ui.vv ? {vh: sp(-sin(ph)), vw: sp(-sin(ph - q.d))} : {});
        const X = cx + (small ? 60 : 130); pen.chip(g, '손', X, Z.top + H * .16, px, {al: 'left', c: HD, W: w}); pen.chip(g, '추', X, Z.top + H * .56, px, {al: 'left', c: WTT, W: w});
        if (ui.vv && !small) pen.text(g, '화살표는 움직이는 방향이에요', X, Z.top + H * .72, 15, {al: 'left', c: C.soft});
      } else if (ui.trio) {
        [[1.5, '천천히', '거의 함께'], [6, '공명', '¼박자 늦게'], [10, '빠르게', '거의 반대로']].forEach(([v, a, b], i) => {
          const cx = Z.x0 + Z.W * (i + .5) / 3, p = still ? 1.1 : v * m.t, q = steady(p, v, .6), H = Z.H * .78, r = small ? 25 : 52; hang(g, m, {cx: cx - r * .95, top: Z.top, H, z: H * .0168}, q.u, q.x, {q: .84}); dial(g, m, cx + r * .95, Z.top + Z.H * (small ? .46 : .46), r, p, q.d); pen.chip(g, `${a} ω = ${v}`.replace(small ? / ω.*/ : /$^/, ''), cx + r * .5, Z.bot - (small ? 32 : 54), px, {c: C.ink, W: w}); pen.chip(g, b, cx + r * .5, Z.bot - (small ? 8 : 16), px, {c: LAG, W: w});
        });
      } else if (ui.rec) {
        const lw = small ? 96 : 190, q = steady(ph, 6, .6), D = {cx: Z.x0 + lw * .5, top: Z.top, H: Z.H, z}, e = hang(g, m, D, q.u, q.x), B = {x: Z.x0 + lw + (small ? 4 : 14), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x; rec(g, m, B, 6, .6, ph, z, e.zero);
        pen.line(g, [[D.cx + e.r, e.wy], [B.x + (small ? 8 : 16), e.wy]], 'rgba(217,100,12,.4)', small ? 1.2 : 1.8, [5, 4]); const R = small ? 24 : 46; dial(g, m, B.x + B.w - R - (small ? 10 : 26), Z.top + R + (small ? 6 : 16), R, ph, q.d);
        if (!small) { pen.text(g, '손', B.x + 40, B.y + 26, 15, {w: 600, c: HD}); pen.text(g, '추', B.x + 72, B.y + 26, 15, {w: 600, c: WTT}); }
      } else if (ui.push) {
        [[4.5, '공명보다 느릴 때', '#5a6671'], [6, '공명', WTT]].forEach(([v, n, c], i) => {
          const W = (Z.W - (small ? 6 : 16)) / 2, x = Z.x0 + i * (W + (small ? 6 : 16)), hh = Z.H * .32, p = still ? 1.1 : v * m.t, q = steady(p, v, .6), H = Z.H - hh - (small ? 4 : 10), k = small ? 30 : 62;
          hang(g, m, {cx: x + W * .5, top: Z.top, H: H * 1.02, z: H * .0168}, q.u, q.x, {F: cos(p) * k, V: q.v / (6 * 10) * k, q: .9}); work(g, m, {x, y: Z.bot - hh, w: W, h: hh}, v, .6, p, n, c);
          if (!i) pen.chip(g, small ? '힘' : '손이 더하는 힘', x + W * .5 - (small ? 32 : 62), Z.top + H * .62, px, {al: 'right', c: HD, W: w}); else pen.chip(g, '속도', x + W * .5 + (small ? 32 : 62), Z.top + H * .62, px, {al: 'left', c: C.blue, W: w});
        });
      } else if (ui.calc) {
        const go = ui.calc > 1, T = 12, t = still ? 9 : go ? m.t % T : m.t, fd = go && !still && t > T - .8 ? (T - t) / .8 : 1, om = go ? 10 : 2.4, u = go ? sin(om * t) * fd : cos(om * t), x = go ? M.start(t, 10, .25, 10, 100, -PI / 2).x * fd : M.steady(om * t, om, .25, 10, 100).x, D = {cx: Z.x0 + Z.W * .45, top: Z.top, H: Z.H, z: Z.H * .0165}, e = hang(g, m, D, u, x), X = D.cx + (small ? 40 : 90);
        for (const v of go ? [20, 0, -20] : []) { pen.line(g, [[X - (small ? 6 : 12), e.zero - v * D.z], [X + (small ? 6 : 12), e.zero - v * D.z]], WID, small ? 2 : 3.4); if (v) pen.chip(g, '20 cm', X + (small ? 12 : 24), e.zero - v * D.z, px, {al: 'left', c: WID, W: w}); }
        pen.chip(g, '손 1 cm', D.cx - (small ? 26 : 56), e.hy, px, {al: 'right', c: HD, W: w}); if (!go) pen.chip(g, '공명하면 몇 cm?', X, e.zero, px, {al: 'left', c: WID, W: w});
      } else if (ui.tune) {
        const q = steady(ph, s.w, s.g), H = Z.H; hang(g, m, {cx: Z.x0 + Z.W * .26, top: Z.top, H, z}, q.u, q.x); const R = small ? 66 : 128; dial(g, m, Z.x0 + Z.W * .68, Z.top + H * .5, R, ph, q.d, {n: ui.tune > 1}); pen.chip(g, '손', Z.x0 + Z.W * .68 - R * .35, Z.top + H * .5 + R + (small ? 13 : 28), px, {c: HD, W: w}); pen.chip(g, '추', Z.x0 + Z.W * .68 + R * .35, Z.top + H * .5 + R + (small ? 13 : 28), px, {c: WTT, W: w});
      } else {
        const v = nowW(m), S = {w: v, g: s.g}, q = steady(ph, v, s.g), B = side(m), R = small ? 25 : 48, D = {cx: Z.x0 + (B.x - Z.x0) * .47, top: Z.top, H: Z.H, z: min(z, Z.H * .36 / max(q.A, 1))}; hang(g, m, D, q.u, q.x);
        if (ui.sum) { two(g, m, B, S); return veil(g, A.x0, h, '250,249,253'); }
        const c = two(g, m, B, S, {one: 1, old: m.b.g !== s.g ? m.b : 0}); dial(g, m, B.x + B.w - R - (small ? 9 : 26), B.y + R + (small ? 7 : 20), R, ph, q.d);
        if (ui.k) pen.knob(g, c.X(s.w), c.Y(WX(s)), WID, 'x', m.hot === 'w' || m.hold === 'w', small ? 11 : 13);
      }
      veil(g, A.x0, h, '250,249,253');
    },
  };
  const side = m => { const Z = zone(m), lw = m.small ? 96 : Z.W * .27; return {x: Z.x0 + lw, y: Z.top, w: Z.W - lw, h: Z.H}; };

  Flow.add('X14-03', {parts: [bld, beat]});
})();
