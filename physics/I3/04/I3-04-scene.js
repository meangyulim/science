/* I3-04 동시성의 상대성: ① 달리는 기차의 앞뒤에 친 번개 둘 ② 굴보다 긴 기차와 두 문.
   길이의 비율은 눈금대로, 사람과 기차의 높이는 크게 그린다. 1 μs(100만분의 1초)를 몇 초로 늘여 보여 준다. 두 빛의 색은 구별하려고 다르게 칠했다. 계산은 I3-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.I3_04;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math;
  const VEL = C.blue, LEN = '#7b5a2e', FRONT = C.plum, BACK = C.orange, BACKT = C.orangeT, DIFF = C.red, GROUND = '#2f7484', RIDE = C.green, GREY = '#76838f', TT = '#46596a';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const frame = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = 'rgba(90,100,130,.3)'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f1f2fb', '#fafafd');
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 16), y0 = A.y0 + (small ? 0 : 4), y1 = h - (small ? 6 : 16); return {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; };
  const rows = (B, n, gap) => { const h = (B.h - gap * (n - 1)) / n; return Array.from({length: n}, (_, i) => ({x: B.x, y: B.y + i * (h + gap), w: B.w, h})); };
  const us = (v, d = 2) => `${trim(v, d)} μs`;
  /* 사람 */
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.c || '#5a8fc8', q = o.face || 1;
    L([-.09, .03], [-.05, .38], '#3b4a5c', .12); L([.09, .03], [.05, .38], '#3b4a5c', .12);
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c);
    L([-.11 * q, .64], [-.2 * q, .42], c, .09); L([.1 * q, .64], o.up ? [.27 * q, .82] : [.22 * q, .46], c, .09);
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1'); g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = o.hair || '#4b3526'; g.fill();
  };
  const cloud = (g, x, y, r, c = '#8f96b4') => { for (const [a, b, q] of [[-1.3, .1, .62], [-.6, -.3, .85], [.25, -.4, 1], [1.1, 0, .7], [0, .15, .9]]) pen.dot(g, x + a * r, y + b * r, q * r, c); for (const [a, b, q] of [[-.7, -.5, .5], [.2, -.65, .6]]) pen.dot(g, x + a * r, y + b * r, q * r, 'rgba(255,255,255,.28)'); };
  /* 번개. k 는 밝기 0~1 */
  const bolt = (g, x, y0, y1, k, c, small) => {
    if (k <= .02) return;
    const P = [[0, 0], [-.32, .26], [.12, .3], [-.22, .58], [.16, .6], [0, 1]].map(([a, b]) => [x + a * (y1 - y0) * .34, y0 + b * (y1 - y0)]);
    g.save(); g.globalAlpha = k; g.lineJoin = 'miter';
    const s = g.createRadialGradient(x, y1, 0, x, y1, small ? 22 : 46); s.addColorStop(0, 'rgba(255,236,150,.95)'); s.addColorStop(1, 'rgba(255,236,150,0)'); pen.dot(g, x, y1, small ? 22 : 46, s);
    pen.line(g, P, c, small ? 6 : 11); pen.line(g, P, '#fff6cf', small ? 3 : 5.4); g.restore();
  };
  const scorch = (g, x, y, r) => { g.save(); g.translate(x, y); for (const [k, c] of [[1.15, 'rgba(60,45,38,.35)'], [.8, 'rgba(45,34,30,.75)'], [.42, '#1f1917']]) pen.area(g, Array.from({length: 22}, (_, i) => { const q = r * k * (i % 2 ? .62 : 1 + .28 * sin(i * 2.7)); return [cos(i * PI / 11) * q, sin(i * PI / 11) * q * .72]; }), c); pen.dot(g, 0, 0, r * .16, '#e8792a'); g.restore(); };
  /* 기차. (x, y) 는 가운데 바닥, L 길이, H 높이, k 는 가로로 줄어든 정도. dir −1 이면 왼쪽으로 달린다 */
  const train = (g, x, y, L, H, k = 1, o = {}) => {
    const l = L / k;
    g.save(); g.translate(x, y); g.scale(k * (o.dir || 1), 1);
    const a = l / 2, n = min(H * 1.3, l * .24);
    oval(g, 0, H * .02, a * .98, H * .05, 'rgba(30,40,70,.28)');
    for (let i = 0; i < 6; i++) { const q = -a + l * (.09 + i * .164); pen.box(g, q - H * .16, -H * .13, H * .32, H * .1, 2, '#4a5563'); pen.dot(g, q - H * .1, -H * .05, H * .06, '#2b343c'); pen.dot(g, q + H * .1, -H * .05, H * .06, '#2b343c'); }
    g.beginPath(); g.moveTo(-a + H * .12, -H); g.lineTo(a - n, -H); g.quadraticCurveTo(a - n * .28, -H * .92, a, -H * .3); g.quadraticCurveTo(a, -H * .12, a - H * .14, -H * .12); g.lineTo(-a + H * .08, -H * .12); g.quadraticCurveTo(-a, -H * .12, -a, -H * .22); g.lineTo(-a, -H * .86); g.quadraticCurveTo(-a, -H, -a + H * .12, -H); g.closePath();
    const s = g.createLinearGradient(0, -H, 0, 0); s.addColorStop(0, '#ffffff'); s.addColorStop(.6, '#eaeef5'); s.addColorStop(1, '#c4cddb'); g.fillStyle = s; g.fill();
    g.save(); g.clip(); g.fillStyle = '#3f68b0'; g.fillRect(-a, -H * .3, l, H * .1); g.fillStyle = '#f0b01e'; g.fillRect(-a, -H * .2, l, H * .03); g.restore();
    pen.area(g, [[a - n * .92, -H * .9], [a - n * .5, -H * .82], [a - n * .24, -H * .58], [a - n * .78, -H * .58]], '#53657c');
    const wn = max(2, floor((a - n - H * .75) / (H * .5)));
    for (const q of [-1, 1]) for (let i = 0; i < wn; i++) { const u = q * (H * .72 + (i + .5) * (a - (q > 0 ? n : H * .2) - H * .72) / wn); pen.box(g, u - H * .15, -H * .8, H * .3, H * .3, H * .05, '#9db7d4'); }
    /* 한가운데의 유리방 */
    pen.box(g, -H * .52, -H * 1.02, H * 1.04, H * .74, H * .1, '#e2effb'); g.strokeStyle = '#7f95b8'; g.lineWidth = max(1.2, H * .03); g.beginPath(); g.roundRect(-H * .52, -H * 1.02, H * 1.04, H * .74, H * .1); g.stroke();
    if (o.man !== 0) person(g, 0, -H * .3, H * .74, {c: '#ee935a', face: o.dir || 1});
    for (const [q, on] of [[1, o.bf], [-1, o.bb]]) if (on) scorch(g, q * (a - H * .1), q > 0 ? -H * .4 : -H * .7, H * .2);
    g.restore();
  };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  /* 시계: r 은 μs, 바늘은 위가 0 */
  const dial = (g, x, y, r, v, c, o = {}) => {
    pen.dot(g, x, y, r * 1.12, o.burn ? '#4b403a' : '#8794a0'); pen.dot(g, x, y, r, '#fffdf6');
    for (let i = -10; i <= 10; i++) { const t = i / 10 * PI * .8, b = i % 5 === 0; pen.line(g, [[x + sin(t) * r * (b ? .74 : .82), y - cos(t) * r * (b ? .74 : .82)], [x + sin(t) * r * .92, y - cos(t) * r * .92]], '#8794a0', b ? 2 : 1); }
    if (o.burn) { for (const [a, l] of [[2.3, .9], [3.6, .7], [.6, .55]]) pen.line(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + .3) * r * .7, y + sin(a + .3) * r * .7], [x + cos(a) * r * (1 - l * .6), y + sin(a) * r * (1 - l * .6)]], 'rgba(60,45,40,.5)', 1.6); }
    const t = clamp(v, -1.1, 1.1) * PI * .8; pen.line(g, [[x - sin(t) * r * .14, y + cos(t) * r * .14], [x + sin(t) * r * .72, y - cos(t) * r * .72]], c, max(2, r * .07)); pen.dot(g, x, y, r * .08, '#23303b');
  };
  /* 사건마다 잠깐 멈추는 시계. ev: [[때, 멈추는 초]] */
  const clock = (m, t0, t1, ev, o = {}) => {
    const rate = o.rate || 3.4, rest = o.rest ?? 2.2, E = ev.slice().sort((a, b) => a[0] - b[0]);
    const all = (t1 - t0) * rate + E.reduce((a, e) => a + e[1], 0) + rest;
    if (still) return {t: t1, p: 1, end: 1};
    let u = o.once ? min(m.t, all - .01) : m.t % max(all, o.all || 0), t = t0;
    for (let i = 0; i < E.length; i++) { const d = (E[i][0] - t) * rate; if (u < d) return {t: t + u / rate}; u -= d; if (u < E[i][1]) return {t: E[i][0], p: u / E[i][1], i, at: 1}; u -= E[i][1]; t = E[i][0]; }
    t = min(t1, t + u / rate); return {t, end: t >= t1};
  };

  /* ══ 1. 번개 둘 ══ (길이의 단위는 L₀, 시간의 단위는 L₀/c) */
  const land = (g, B, off, k, small, yb) => {
    pen.fade(g, B.x, B.y, B.w, yb - B.y, '#aeb5dc', '#dfe0f2', '#f8ecdf');
    const S = B.w * .3 * k;
    for (let i = floor(off / S) - 1; i * S - off < B.w + S * 2; i++) { const x = B.x + i * S - off, h = B.h * (.12 + .05 * (((i % 3) + 3) % 3)); g.beginPath(); g.ellipse(x, yb, S * .62, h, 0, PI, 0); g.fillStyle = i % 2 ? '#b9cbb4' : '#c6d6bd'; g.fill(); }
    pen.fade(g, B.x, yb, B.w, B.y + B.h - yb, '#cfc6b4', '#b9ae98');
    const T = (small ? 15 : 30) * k; for (let x = -((off % T) + T) % T; x < B.w; x += T) pen.box(g, B.x + x, yb + (small ? 1 : 2), T * .45, small ? 3 : 6, 1, '#8c7d67');
    g.fillStyle = '#7d8590'; g.fillRect(B.x, yb - (small ? 1 : 2), B.w, small ? 2 : 4);
  };
  /* 빛의 앞면: 번개가 친 자리에서 둥글게 퍼진다 */
  const shine = (g, x, y, r, d, c, small) => {
    if (r <= 1) return;
    const a = min(.6, (small ? 26 : 56) / r), mid = d > 0 ? 0 : PI;
    for (const [w, k] of [[small ? 7 : 13, .22], [small ? 3 : 5.4, .95]]) { g.beginPath(); g.arc(x, y, r, mid - a, mid + a); g.strokeStyle = c; g.globalAlpha = k; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
    g.globalAlpha = 1;
    Flow.light.packet(g, x + d * max(r - (small ? 13 : 24), 0), y, mid, d > 0 ? 2.02 : 3.05, 0, small);
  };
  const LF = '#8a4fd0', LB = '#e2781c';
  /* view 0 땅에서, 1 기차에서. o.t 지금 시각 */
  const rail = (g, B, m, view, o) => {
    const {small, s} = m, b = o.v ?? s.v / 100, L0 = s.L, G = M.gamma(b), K = B.w * .55, tall = B.h > (small ? 150 : 300), yb = B.y + B.h * (tall ? .66 : .7), H = min(B.h * (tall ? .24 : .36), K * .22), hy = yb - H * .8, px = small ? 13 : 16, t = o.t;
    const X0 = B.x + B.w * (view ? .5 : .3), cx = view ? X0 : X0 + b * t * K, len = view ? K : K / G, k = view ? 1 : 1 / G;
    const sF = view ? -b / 2 : 0, sB = view ? b / 2 : 0, xF = X0 + (view ? K / 2 : K / G / 2), xB = X0 - (view ? K / 2 : K / G / 2);   // 번개의 때와 자리
    const mF = view ? (1 - b) / 2 : 1 / G / 2 / (1 + b), mB = view ? (1 + b) / 2 : 1 / G / 2 / (1 - b), st = 1 / G / 2;             // 만난 때
    const px0 = view ? X0 - b * t * K : X0, kg = view ? 1 / G : 1;
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => {
      land(g, B, view ? b * t * K + B.w * 3 : B.w * .13, kg, small, yb);
      const top = B.y + (small ? 10 : 20), cr = small ? 10 : 24;
      for (const [x, T] of [[xF, sF], [xB, sB]]) { const u = view ? x - b * (t - T) * K : x; cloud(g, u, top, cr, t >= T - .02 ? '#7b83a8' : '#a3aac6'); }
      for (const [x, T] of [[xF, sF], [xB, sB]]) if (t >= T) scorch(g, view ? x - b * (t - T) * K : x, yb + (small ? 5 : 11), small ? 7 : 14);
      train(g, cx, yb, len, H, k, {bf: t >= sF, bb: t >= sB});
      /* 땅에 선 사람 */
      const fy = B.y + B.h * .985, ph = tall ? B.h * .27 : B.h * .34; g.save(); g.translate(px0, 0); g.scale(kg, 1); pen.box(g, -ph * .42, fy - ph * .05, ph * .84, ph * .1, 2, '#8d8571'); person(g, 0, fy - ph * .04, ph, {c: '#2f8f8a', up: !view}); g.restore();
      for (const [x, T, d, c, mt] of [[xF, sF, -1, LF, view ? mF : max(mF, st)], [xB, sB, 1, LB, view ? mB : max(mB, st)]]) if (t >= T && t < mt + .12) { g.save(); g.globalAlpha = 1; shine(g, x, hy, (t - T) * K, d, c, small); g.restore(); }
      for (const [x, T] of [[xF, sF], [xB, sB]]) bolt(g, x, top + cr * .6, yb - H * (x > X0 ? .55 : .95), t < T ? 0 : t === T ? 1 : max(0, 1 - (t - T) * 6), x > X0 ? LF : LB, small);
    });
    frame(g, B.x, B.y, B.w, B.h, small ? 9 : 12);
    const top = B.y + (small ? 13 : 24);
    if (o.name !== 0) pen.chip(g, view ? '기차에서 본 모습' : '땅에서 본 모습', B.x + (small ? 5 : 12), top, px, {al: 'left', c: view ? RIDE : GROUND});
    return {X0, cx, yb, H, hy, K, b, G, xF, xB, sF, sB, mF, mB, st, len, px, U: L0 / M.c};
  };
  const gRun = (b, o = {}) => { const G = M.gamma(b), st = .5 / G; return [-.16, st / (1 - b) + .06, [[0, o.p0 ?? .9], [st / (1 + b), o.pf ?? 1.1], ...(b > .01 ? [[st, o.ps ?? .5], [st / (1 - b), o.pb ?? 1.1]] : [])]]; };
  const tRun = (b, o = {}) => [-b / 2 - .16, (1 + b) / 2 + .06, [[-b / 2, .9], ...(b > .01 ? [[b / 2, .9]] : []), [(1 - b) / 2, o.p ?? 1], ...(b > .01 ? [[(1 + b) / 2, 1]] : [])]];
  /* 땅에서 본 모습. ui.eye 1 땅의 사람, 2 기차 사람 */
  const groundView = (g, w, h, m, o) => {
    const {small, s} = m, B = o.B || area(m), b = s.v / 100, run = gRun(b, o.who === 1 ? {pf: 0, pb: 0, ps: 2.4} : {}), q = o.freeze != null ? {t: o.freeze} : clock(m, run[0], o.who === 1 ? .5 / M.gamma(b) + .1 : run[1], run[2].filter(e => o.who !== 1 || e[0] <= .5 / M.gamma(b)), {all: o.all, once: o.once});
    if (!o.B) back(g, w, h);
    const R = rail(g, B, m, 0, {t: q.t}), {X0, yb, H, K, px, U} = R, W = m.w, dy = small ? 13 : 22, yt = yb - H - dy;
    if (q.t >= 0 && o.who === 1) {
      const y = yb + (small ? 13 : 28); pen.span(g, X0 + 2, y, R.xF, y, GROUND, small ? 2 : 3, small ? 4 : 7); pen.span(g, R.xB, y, X0 - 2, y, GROUND, small ? 2 : 3, small ? 4 : 7);
      for (const x of [R.xF, R.xB]) pen.chip(g, `${num(M.short(s.L, b) / 2)} m`, (x + X0) / 2, y, small ? 13 : 16, {c: GROUND});
      if (q.t >= R.st - 1e-9) pen.chip(g, '두 빛을 함께 받았어요', X0 + (small ? 26 : 54), B.y + B.h * (small ? .92 : .9), px, {al: 'left', c: GROUND, W});
    }
    if (o.who === 2) {
      if (q.t >= R.mF - 1e-9) { const x = X0 + b * R.mF * K; pen.chip(g, small ? '앞의 빛' : `앞의 빛 ${us(M.meetFront(s.L, b))}`, x, yt, px, {c: FRONT, W}); }
      if (q.t >= R.mB - 1e-9 && b > .01) { const x = X0 + b * R.mB * K; pen.chip(g, small ? '뒤의 빛' : `뒤의 빛 ${us(M.meetBack(s.L, b))}`, x, yt - (abs(x - X0 - b * R.mF * K) < (small ? 66 : 170) ? (small ? 24 : 32) : 0), px, {c: BACKT, W}); }
    }
    if (o.v) { const y = B.y + B.h - (small ? 12 : 26), x = B.x + B.w - (small ? 8 : 18); if (b) pen.chip(g, `빛의 ${num(s.v)}%`, x, y, px, {al: 'right', c: VEL, W}); }
    return R;
  };
  const trainView = (g, w, h, m, o) => {
    const {small, s} = m, B = o.B || area(m), b = s.v / 100, run = tRun(b), q = o.freeze != null ? {t: o.freeze} : clock(m, ...run, {all: o.all, once: o.once});
    if (!o.B) back(g, w, h);
    const R = rail(g, B, m, 1, {t: q.t}), {yb, H, px, U} = R, W = m.w, S = M.struck(s.L, b), dy = small ? 13 : 24;
    if (o.time !== 0) {
      if (q.t >= R.sF - 1e-9) pen.chip(g, us(S.front), min(R.xF, B.x + B.w - 40), yb - H - dy, px, {c: FRONT, W});
      if (q.t >= R.sB - 1e-9) pen.chip(g, us(S.back), max(R.xB, B.x + 40), yb - H - dy, px, {c: BACKT, W});
    }
    if (o.meet) { const L = [[R.mF, `앞의 빛 ${us(M.meetFront(s.L, b))}`, FRONT], [R.mB, `뒤의 빛 ${us(M.meetBack(s.L, b))}`, BACKT]].filter(e => q.t >= e[0] - 1e-9); L.forEach(([, t, c], i) => pen.chip(g, t, R.X0, yb - H - dy - (L.length - 1 - i) * (small ? 24 : 32), px, {c, W})); }
    if (o.span && q.t >= R.sF) { const y = yb + (small ? 12 : 26); pen.span(g, R.X0 + 2, y, R.xF, y, RIDE, small ? 2 : 3, small ? 4 : 7); pen.span(g, R.xB, y, R.X0 - 2, y, RIDE, small ? 2 : 3, small ? 4 : 7); for (const x of [R.xF, R.xB]) pen.chip(g, `${num(s.L / 2)} m`, (x + R.X0) / 2, y, small ? 13 : 16, {c: RIDE}); }
    return {...R, t: q.t};
  };
  /* 기차의 시간표: 번개가 친 때부터 빛이 온 때까지 */
  const table = (g, B, m, tnow, o = {}) => {
    const {small, s} = m, b = s.v / 100, px = small ? 13 : 16, U = s.L / M.c, x0 = B.x + (small ? 34 : 104), x1 = B.x + B.w - (small ? 12 : 30), X = t => x0 + (x1 - x0) * (t + .52) / 1.62, y0 = B.y + B.h * .78, r = B.h * .13;
    card(g, B.x, B.y, B.w, B.h, small ? 9 : 12);
    pen.line(g, [[x0, y0], [x1, y0]], '#8b97a2', 1.8);
    for (const t of [-.5, 0, .5, 1]) { pen.line(g, [[X(t), y0 - 4], [X(t), y0 + 4]], '#8b97a2', 1.8); pen.text(g, `${trim(t * U, 2)}`, X(t), y0 + (small ? 10 : 18), px, {halo: 0, c: C.soft}); }
    pen.text(g, small ? 'μs' : '기차 시계 (μs)', x1, y0 - (small ? 9 : 14), px, {al: 'right', halo: 0, c: C.soft});
    [['앞', -b / 2, FRONT, FRONT], ['뒤', b / 2, BACK, BACKT]].forEach(([n, t, c, ct], i) => {
      const y = B.y + B.h * (.2 + i * .3), e = clamp(tnow, t, t + .5);
      pen.text(g, small ? n : `${n}의 번개`, x0 - (small ? 18 : 10), y, px, {al: small ? 'center' : 'right', halo: 0, w: 600, c: ct});
      if (tnow < t) return;
      pen.box(g, X(t), y - r, max(2, X(e) - X(t)), r * 2, 3, c); pen.line(g, [[X(t), y + r], [X(t), y0]], ct, 1.4, [3, 3]);
      if (e >= t + .5) { pen.text(g, small ? us(M.half(s.L)) : `빛이 온 시간 ${us(M.half(s.L))}`, X(t + .25), y, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); pen.dot(g, X(t + .5), y, small ? 4 : 6, ct); }
    });
    if (tnow > b / 2 && b > .01 && o.d !== 0) { const y = y0 - (small ? 0 : 0), h = y0; pen.span(g, X(-b / 2), h, X(b / 2), h, DIFF, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, us(M.gap(s.L, b)), X(0), h - (small ? 1 : 0) + (small ? 11 : 20), small ? 13.5 : 17, {c: DIFF}); }
  };
  const inTrain = (g, w, h, m) => {
    const {small, s} = m, Q = area(m), gap = small ? 5 : 10, h1 = Q.h * .54; back(g, w, h);
    const R = trainView(g, w, h, m, {B: {...Q, h: h1}, span: 1, time: 0});
    table(g, {x: Q.x, y: Q.y + h1 + gap, w: Q.w, h: Q.h - h1 - gap}, m, R.t);
  };
  /* 번개에 맞아 멈춘 시계 */
  const burnt = (g, w, h, m) => {
    const {small, s} = m, Q = area(m), b = s.v / 100, S = M.struck(s.L, b); back(g, w, h);
    const h1 = Q.h * .5, B = {...Q, h: h1}, R = rail(g, B, m, 0, {t: 0}), r = min((Q.h - h1) * .3, Q.w * .12), cy = Q.y + h1 + (Q.h - h1) * .5 + (small ? 2 : 4), px = small ? 13 : 16;
    [[R.xB, Q.x + Q.w * .22, S.back, BACK, BACKT, '뒤의 시계'], [R.xF, Q.x + Q.w * .72, S.front, FRONT, FRONT, '앞의 시계']].forEach(([x, cx, v, c, ct, n]) => {
      const y = R.yb - R.H * .5; pen.area(g, [[x - 3, y], [x + 3, y], [cx + r * .5, cy - r], [cx - r * .5, cy - r]], 'rgba(70,89,106,.16)'); dial(g, x, y, small ? 7 : 13, v / (s.L / M.c), c, {burn: 1});
      dial(g, cx, cy, r, v / (s.L / M.c), c, {burn: 1});
      const tx = cx + r * 1.3; pen.text(g, n, tx, cy - (small ? 14 : 24), px, {al: 'left', halo: 0}); pen.text(g, us(v), tx, cy + (small ? 9 : 14), small ? 18 : 30, {al: 'left', halo: 0, w: 600, c: ct});
    });
  };
  /* 길이와 속력에 따라: 빛이 기차를 가로지르는 시간 가운데 속력의 비만큼 */
  const sizes = (g, w, h, m) => {
    const {small} = m, Q = area(m), px = small ? 13 : 16; back(g, w, h);
    const L = [[400, 0, small ? '고속 열차 약 400 m' : '고속 열차 약 400 m, 시속 300 km', '1조분의 0.4초'], [300, .6, small ? '300 m, 60%' : '300 m 기차, 빛의 60%', 0], [600, .6, small ? '600 m, 60%' : '600 m 기차, 빛의 60%', 0], [600, .8, small ? '600 m, 80%' : '600 m 기차, 빛의 80%', 0]], R = rows(Q, 4, small ? 5 : 10), K = (Q.w - (small ? 76 : 250)) / 2;
    L.forEach(([l, b, n, z], i) => {
      const B = R[i], x = B.x + (small ? 8 : 20), y = B.y + B.h * .68, H = min(B.h * .34, small ? 15 : 34), T = l / M.c; card(g, B.x, B.y, B.w, B.h, small ? 8 : 12);
      pen.text(g, n, x, B.y + B.h * .26, px, {al: 'left', halo: 0, w: 600});
      train(g, B.x + B.w - (small ? 44 : 92), B.y + B.h * (small ? .44 : .43), l / 600 * (small ? 70 : 150), small ? 11 : 24, 1, {man: 0});
      pen.box(g, x, y - H / 2, K * T, H, 3, 'rgba(240,176,30,.3)'); if (b) pen.box(g, x, y - H / 2, K * T * b, H, 3, DIFF); else pen.line(g, [[x + 1, y - H / 2], [x + 1, y + H / 2]], DIFF, 1);
      pen.text(g, z || us(T * b), b ? x + K * T * b / 2 : x + K * T + (small ? 6 : 12), y, small ? 13 : 17, {al: b ? 'center' : 'left', halo: 0, w: 600, c: b ? '#fff' : DIFF});
      if (b) pen.text(g, small ? us(T) : `빛이 가로지르는 시간 ${us(T)}`, x + K * T + (small ? 5 : 12), y, small ? 13 : 15, {al: 'left', halo: 0, c: '#8a5a00'});
    });
  };
  const both = (g, w, h, m, o = {}) => { const {small, s} = m, [P, Q] = rows(area(m), 2, small ? 5 : 10); back(g, w, h); const all = 11.5; groundView(g, w, h, m, {B: P, who: 2, all, ...o}); trainView(g, w, h, m, {B: Q, meet: 1, all, ...o}); };

  const spd = x => (abs(x) < .5 ? '멈춤' : `빛의 ${num(x)}%`);
  const flash = {
    k: '번개', nick: '번개 둘',
    s: {v: 60, L: 300}, b: {v: 60, L: 300}, act: 'v', cols: '1.05fr 1.1fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '기차의 속력', u: '', min: 0, max: 80, step: 10, x0: 0, c: VEL, fmt: spd},
      L: {i: 1, at: [0, 1], n: '기차의 제 길이', u: 'm', min: 300, max: 900, step: 100, x0: 0, c: LEN},
      f: {at: [1, 0], n: '앞의 빛을 만난 때', u: 'μs', d: 2, c: FRONT, f: s => M.meetFront(s.L, s.v / 100), fmt: x => trim(x, 2), lo: () => 0, hi: s => M.half(s.L) * 2, e: s => `${tint(LEN, us(M.half(s.L)))} × (1 − ${tint(VEL, trim(s.v / 100, 1))})`},
      r: {at: [1, 1], n: '뒤의 빛을 만난 때', u: 'μs', d: 2, c: BACK, t: BACKT, f: s => M.meetBack(s.L, s.v / 100), fmt: x => trim(x, 2), lo: () => 0, hi: s => M.half(s.L) * 2, e: s => `${tint(LEN, us(M.half(s.L)))} × (1 + ${tint(VEL, trim(s.v / 100, 1))})`},
      d: {at: [2, .5], n: '기차에서 잰 번개의 시간 차', u: 'μs', d: 2, c: DIFF, f: s => M.gap(s.L, s.v / 100), fmt: x => trim(x, 2), lo: () => 0, tag: (s, b) => { const k = M.gap(s.L, s.v / 100) / (M.gap(b.L, b.v / 100) || 1); return b.v < 1 || abs(k - 1) < .005 ? '' : s.v < 1 ? '' : Flow.times(k); }, e: s => `${tint(BACKT, trim(M.meetBack(s.L, s.v / 100), 2))} − ${tint(FRONT, trim(M.meetFront(s.L, s.v / 100), 2))}`},
    },
    l: [['v', 'f', '다가가서 먼저'], ['L', 'f'], ['v', 'r'], ['L', 'r', '멀어져서 나중'], ['f', 'd', '빛이 온 시간은 같아요'], ['r', 'd']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '땅에서는 동시에 친 두 번개,<br>기차에서도 동시일까요?', p: '빛의 60%로 달리는 기차의 앞뒤에 번개가 쳤어요. 땅에 선 사람에게는 분명히 동시였어요. 기차 한가운데에 탄 사람에게는 어땠을까요?',
        show: [], fix: 1, ui: {hit: 1}, ask: ['똑같이 동시', '앞이 먼저', '뒤가 먼저'],
        a: {h: '기차에서는 앞의 번개가<br>먼저 쳤어요', show: [], ui: {ride: 1}, p: ['당연히 그럴 것 같지요. 그런데 기차에서 재면 앞이 먼저, 뒤가 나중이에요. 눈이 속은 것이 아니에요.', '맞아요. 기차에서 재면 앞이 먼저, 뒤가 나중이에요. 눈이 속은 것이 아니에요. 왜 그런지 볼까요?', '동시가 아닌 것은 맞아요. 기차에서 재면 앞이 먼저, 뒤가 나중이에요. 눈이 속은 것이 아니에요.']},
        go: '왜 다를까요?',
      },
      {
        k: '땅에서', h: '땅에서는 두 빛이<br>한꺼번에 도착해요', p: '번개가 남긴 그을린 자국까지 앞뒤로 똑같이 120 m예요. 빛의 속력도 같으니, 함께 도착했다면 동시에 친 거예요. 달리는 기차는 땅에서 재면 240 m로 짧아요. 사람은 크게 그렸어요.',
        show: [], fix: 1, ui: {who: 1},
      },
      {
        k: '마중', h: '기차에 탄 사람은<br>앞의 빛을 먼저 만나요', p: '빛이 오는 동안 기차가 앞으로 가요. 앞의 빛은 마중 나가서 먼저 만나고, 뒤의 빛은 달아나다가 나중에 만나요. 시각은 그 사람의 시계로 읽었고, 1 μs는 100만분의 1초예요.',
        show: ['f', 'r'], lit: ['v', 'f', 'r'], fix: 1, ui: {who: 2},
      },
      {
        k: '기차에서', h: '빛이 온 시간을 빼도<br>0.6 μs 차이가 남아요', p: '기차에서 재면 앞뒤 끝까지 똑같이 150 m이고, 빛의 속력도 똑같아요. 두 빛 모두 오는 데 0.5 μs 걸렸으니 앞의 번개가 정말로 먼저 친 거예요. 늦게 보여서가 아니에요.',
        fix: 1, ui: {table: 1},
      },
      {
        k: '멈춘 시계', h: '번개에 멈춘 두 시계가<br>다른 시각을 가리켜요', p: '기차 앞뒤의 시계가 번개에 맞아 멈췄어요. 나중에 두 사람이 함께 들여다봐도 앞은 −0.3 μs, 뒤는 0.3 μs예요. 땅에서는 기차의 앞 시계가 늦게 맞춰져 있다고 말하지요.',
        show: ['f', 'r', 'd'], lit: ['d'], fix: 1, ui: {burnt: 1},
      },
      {
        k: '합치기', h: '길고 빠른 기차일수록<br>더 크게 어긋나요', p: '노란 막대는 빛이 기차를 가로지르는 시간이에요. 거기에 속력의 비를 곱한 만큼 어긋나요. 식으로는 <b>vL₀/c²</b>, L₀은 기차에서 잰 제 길이예요. 고속 열차에서는 너무 작아서 아무도 몰라요.',
        show: ['f', 'r', 'd'], lit: ['v', 'L', 'd'], fix: 1, ui: {sizes: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < .5 ? '멈춘 기차에서는<br>똑같이 동시예요' : `기차에서는 앞의 번개가<br>${us(M.gap(s.L, s.v / 100))} 먼저 쳤어요`), p: '위는 땅에서, 아래는 기차에서 본 같은 일이에요. 속력을 0으로 하면 두 그림이 같아져요. 기차에서 앞뒤의 빛이 온 시간은 언제나 같아요.',
        s: {v: 60, L: 600}, b: {v: 60, L: 300}, ui: {both: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 번개의 시간 차가<br>1.6 μs가 되게 달리세요', p: '기차의 제 길이는 600 m예요. 빛은 1 μs에 300 m를 가요. 기차의 속력을 정하세요.',
            s: {v: 20, L: 600}, b: {v: 20, L: 600}, show: [], fix: ['L'], ui: {hit: 1, v: 1}, btn: '달리기', throw: m => { m.ui.hit = 0; m.ui.ride = 1; m.ui.once = 1; return 5.8; }, after: {hit: 0, ride: 1, once: 1},
            ok: m => m.s.v === 80, yes: '맞았어요. 빛의 80%예요', yp: '빛이 600 m 기차를 가로지르는 데 2 μs 걸려요. 2 × 0.8 = 1.6 μs예요.',
            no: m => { m.ui.hit = 1; m.ui.ride = 0; return `시간 차가 ${us(M.gap(600, m.s.v / 100))}예요. ${m.s.v < 80 ? '더 빨라야 해요.' : '조금 느려야 해요.'}`; },
          },
          {
            h: '제 길이가 900 m인 기차가<br>빛의 80%로 달리면 시간 차는?', p: '땅에서는 앞뒤의 번개가 동시에 쳤어요. 기차에서 잰 시간 차를 구해 보세요. 빛은 1 μs에 300 m를 가요.',
            s: {v: 80, L: 900}, b: {v: 80, L: 900}, show: [], keep: 1, fix: 1, ui: {hit: 1}, after: {hit: 0, table: 1}, then: m => { m.t = 0; }, ask: ['1.44 μs', '2.4 μs', '3 μs'], ok: 1,
            yes: '맞았어요. 2.4 μs예요', yp: '900 m는 빛이 3 μs 동안 가는 거리예요. 3 × 0.8 = 2.4 μs예요. <b>vL₀/c²</b>의 L₀은 기차에 탄 사람이 잰 제 길이예요.',
            why: ['땅에서 잰 짧은 길이 540 m를 넣었어요. 기차에서 셈할 때는 기차에서 잰 길이를 써요.', '', '빛이 기차를 가로지르는 시간이에요. 속력의 비를 곱해야 해요.'],
          },
          {
            h: '빛이 오는 데 걸린 시간을<br>빼고 셈하면 어떻게 될까요?', p: '기차에 탄 사람이 말해요. “빛이 늦게 와서 그렇게 보였을 뿐이야. 오는 시간을 빼면 동시일 거야.”',
            s: {v: 60, L: 300}, b: {v: 60, L: 300}, show: [], keep: 1, lit: [], fix: 1, ui: {ride: 1}, after: {ride: 0, table: 1}, then: m => { m.t = 0; }, ask: ['동시가 된다', '그래도 앞이 먼저다', '뒤가 먼저가 된다'], ok: 1,
            yes: '맞았어요. 그래도 앞이 먼저예요', yp: '기차에서 보면 두 빛이 온 거리도, 속력도 같아서 똑같이 0.5 μs를 빼요. 그래서 0.6 μs 차이가 그대로 남아요.',
            why: ['기차에서 재면 앞뒤 끝까지의 거리가 같아요. 두 빛에서 빼는 시간이 다를까요?', '', '앞뒤에서 똑같은 시간을 빼요. 순서가 바뀔까요?'],
          },
          {
            h: '기차에서 동시에 친 두 번개는<br>땅에서 어느 쪽이 먼저일까요?', p: '이번에는 기차 한가운데에 탄 사람이 두 빛을 함께 받았어요. 땅에서 보면 기차는 여전히 오른쪽으로 달려요.',
            s: {v: 60, L: 300}, b: {v: 60, L: 300}, show: [], keep: 1, lit: [], fix: 1, ui: {swap: 1}, after: {swap: 2}, then: m => { m.t = 0; }, ask: ['앞이 먼저', '뒤가 먼저', '똑같이 동시'], ok: 1,
            yes: '맞았어요. 뒤가 먼저예요', yp: '땅에서 보면 가운데 사람은 뒤의 빛에서 달아나고 앞의 빛으로 다가가요. 그런데도 함께 만났으니 뒤의 빛이 먼저 떠난 거예요.',
            why: ['앞의 빛은 마중 나가 만나니 짧게 와요. 함께 도착하려면 먼저 떠난 쪽은 어디일까요?', '', '땅에서 보면 두 빛이 온 거리가 서로 달라요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s} = m;
      if (ui.table) inTrain(g, w, h, m);
      else if (ui.burnt) burnt(g, w, h, m);
      else if (ui.sizes) sizes(g, w, h, m);
      else if (ui.both) both(g, w, h, m);
      else if (ui.ride) trainView(g, w, h, m, {once: ui.once});
      else if (ui.swap) swapped(g, w, h, m, ui.swap === 2);
      else if (ui.who) groundView(g, w, h, m, {who: ui.who, v: 1});
      else { const R = groundView(g, w, h, m, {freeze: 0, v: 1}); pen.chip(g, '동시에!', R.X0, R.yb - R.H - (m.small ? 34 : 70), m.small ? 14 : 19, {c: GROUND}); if (!ui.v) pen.chip(g, '?', R.X0 + (m.small ? 30 : 66), R.yb - R.H * .75, m.small ? 14 : 20, {c: RIDE}); }
    },
  };
  /* 기차에서 동시인 번개를 땅에서 본 모습: 뒤가 먼저 */
  const swapped = (g, w, h, m, show) => {
    const {small, s} = m, B = area(m), b = s.v / 100, G = M.gamma(b), px = small ? 13 : 16, yb = B.y + B.h * .66, H = B.h * .22, hy = yb - H * .8; back(g, w, h);
    /* 단위 L₀, L₀/c. 땅에서 번개의 때 ∓γβ/2, 자리 ±γ/2 */
    const tB = -G * b / 2, tF = G * b / 2, tm = G / 2, q = show ? clock(m, tB - .12, tm + .06, [[tB, 1], [tF, 1], [tm, 1.6]], {rate: 3}) : {t: 0}, K = B.w * .55, X0 = B.x + B.w * .42, X = x => X0 + x * K, t = q.t;
    if (!show) { const R = rail(g, B, m, 1, {t: 0, v: 0, name: 0}); pen.chip(g, '기차에서는 동시에', R.X0, R.yb - R.H - (small ? 32 : 66), small ? 14 : 19, {c: RIDE}); bolt(g, R.xF, B.y + 20, yb - R.H * .55, 1, LF, small); bolt(g, R.xB, B.y + 20, yb - R.H * .95, 1, LB, small); return; }
    clip(g, B.x, B.y, B.w, B.h, 12, () => {
      land(g, B, B.w * .13, 1, small, yb); const top = B.y + (small ? 10 : 20), cr = small ? 10 : 24;
      for (const [x, T, c] of [[G / 2, tF, LF], [-G / 2, tB, LB]]) { cloud(g, X(x), top, cr, t >= T ? '#7b83a8' : '#a3aac6'); if (t >= T) scorch(g, X(x), yb + (small ? 5 : 11), small ? 7 : 14); }
      train(g, X(b * t), yb, K / G, H, 1 / G, {bf: t >= tF, bb: t >= tB});
      for (const [x, T, d, c] of [[G / 2, tF, -1, LF], [-G / 2, tB, 1, LB]]) { if (t >= T && t < tm + .05) shine(g, X(x), hy, (t - T) * K, d, c, small); bolt(g, X(x), top + cr * .6, yb - H * (x > 0 ? .55 : .95), t < T ? 0 : t === T ? 1 : max(0, 1 - (t - T) * 6), c, small); }
    });
    frame(g, B.x, B.y, B.w, B.h, 12); pen.chip(g, '땅에서 본 모습', B.x + (small ? 5 : 12), B.y + (small ? 13 : 24), px, {al: 'left', c: GROUND});
    if (t >= tB) pen.chip(g, '뒤가 먼저', X(-G / 2), yb + B.h * .17, small ? 13 : 17, {c: BACKT, W: m.w}); if (t >= tF) pen.chip(g, '앞이 나중', X(G / 2), yb + B.h * .17, small ? 13 : 17, {c: FRONT, W: m.w}); if (t >= tm - 1e-9) pen.chip(g, '함께 도착', X(b * tm), yb - H - (small ? 14 : 26), small ? 13 : 17, {c: RIDE, W: m.w});
  };

  /* ══ 2. 굴보다 긴 기차 ══ */
  const DIN = BACK, DOUT = FRONT;                       // 들어온 문 · 나가는 문
  const gate = (g, x, y0, y1, wd, q, c, small, k = 1) => {
    const h = y1 - y0, d = h * q; pen.box(g, x - wd * .75 * k, y0 - (small ? 9 : 20), wd * 1.5 * k, small ? 9 : 20, 2, '#56616e');
    g.save(); g.beginPath(); g.rect(x - wd * k, y0, wd * 2 * k, h); g.clip(); pen.box(g, x - wd / 2 * k, y0 - h + d, wd * k, h, 2, c); for (let i = 0; i < 6; i++) pen.line(g, [[x - wd / 2 * k, y0 - h + d + h * (i + .7) / 6], [x + wd / 2 * k, y0 - h + d + h * (i + .3) / 6]], 'rgba(255,255,255,.7)', small ? 1.6 : 3); g.restore();
  };
  const boom = (g, x, y, r) => { pen.area(g, Array.from({length: 20}, (_, i) => { const q = r * (i % 2 ? .5 : 1); return [x + cos(i * PI / 10) * q, y + sin(i * PI / 10) * q]; }), '#f0b01e'); pen.area(g, Array.from({length: 20}, (_, i) => { const q = r * (i % 2 ? .3 : .62); return [x + cos(i * PI / 10 + .1) * q, y + sin(i * PI / 10 + .1) * q]; }), '#c23a2b'); };
  /* view 0 땅에서(굴이 서 있다), 1 기차에서(굴이 다가온다). t 는 μs, shut [나가는 문, 들어온 문] 은 닫힌 정도 */
  const tunnel = (g, B, m, view, o) => {
    const {small} = m, b = o.b, G = M.gamma(b), dir = o.dir || 1, K = B.w * (o.zoom || .5) / 300, cx = B.x + B.w * .5, X = x => cx + dir * x * K, yb = B.y + B.h * (o.yb || .8), H = min(B.h * .4, B.w * .115), px = small ? 13 : 16;
    const hc = view ? -b * M.c * o.t : 0, hl = (view ? M.hole(b) : M.HOLE) / 2, tc = view ? 0 : b * M.c * o.t, tl = (view ? M.TRAIN : M.short(M.TRAIN, b)) / 2, kh = view ? 1 / G : 1;
    const xo = X(hc + hl), xi = X(hc - hl), y0 = yb - H * 1.32, wd = small ? 6 : 12, [so, si] = o.shut || [0, 0];
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => {
      land(g, B, (view ? b * M.c * o.t * K * dir : 0) + B.w * 4.1, kh, small, yb);
      /* 산을 잘라 속을 보인다 */
      const L = min(xo, xi), R = max(xo, xi), c = (L + R) / 2, hw = (R - L) / 2, mh = min(yb - B.y - (small ? 8 : 16), H * 2.5);
      g.beginPath(); g.moveTo(L - hw * .34, yb); g.quadraticCurveTo(L - hw * .02, yb - mh * .72, c - hw * .35, yb - mh); g.quadraticCurveTo(c + hw * .1, yb - mh * 1.08, c + hw * .5, yb - mh * .86); g.quadraticCurveTo(R + hw * .06, yb - mh * .6, R + hw * .34, yb); g.closePath(); g.fillStyle = '#93a987'; g.fill();
      for (const [a, z] of [[-.55, .82], [-.2, .95], [.3, .92], [.66, .74]]) { const x = c + a * hw, y = yb - mh * z * .98; pen.area(g, [[x - H * .16 * kh, y + H * .2], [x + H * .16 * kh, y + H * .2], [x, y - H * .28]], '#6f8d66'); }
      pen.box(g, L, y0, R - L, yb - y0, [small ? 5 : 10, small ? 5 : 10, 0, 0], '#5d6270'); pen.box(g, L, y0 + (small ? 3 : 6), R - L, yb - y0 - (small ? 3 : 6), [small ? 4 : 8, small ? 4 : 8, 0, 0], '#e9e2d2');
      for (let i = 0; i < 5; i++) pen.box(g, L + (R - L) * (i + .5) / 5 - (small ? 4 : 9) * kh, y0 + (small ? 4 : 9), (small ? 8 : 18) * kh, small ? 2 : 4, 1, '#f6d774');
      g.fillStyle = '#7d8590'; g.fillRect(B.x, yb - (small ? 1 : 2), B.w, small ? 2 : 4);
      train(g, X(tc), yb, tl * 2 * K, H, view ? 1 : 1 / G, {dir});
      gate(g, xo, y0, yb, wd, so, DOUT, small, kh); gate(g, xi, y0, yb, wd, si, DIN, small, kh);
      if (o.hit) for (const [x, q] of [[xo, so], [xi, si]]) if (q > .5) boom(g, x, yb - H * .5, H * .5);
    });
    frame(g, B.x, B.y, B.w, B.h, small ? 9 : 12);
    if (o.name !== 0) pen.chip(g, view ? '기차에서 본 모습' : '땅에서 본 모습', B.x + (small ? 5 : 12), B.y + (small ? 13 : 24), px, {al: 'left', c: view ? RIDE : GROUND});
    if (o.len) {
      const y = yb + (small ? 10 : 22), z = B.y + B.h - yb > (small ? 34 : 70);
      pen.span(g, X(tc) - tl * K, y, X(tc) + tl * K, y, view ? RIDE : LEN, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `기차 ${num(tl * 2)} m`, X(tc) - (z ? 0 : tl * K * .5), y, small ? 13 : 16, {c: view ? RIDE : LEN, W: m.w});
      if (o.len > 1) { const y2 = y0 - (small ? 7 : 14); pen.span(g, min(xo, xi), y2, max(xo, xi), y2, TT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `굴 ${num(hl * 2)} m`, (xo + xi) / 2, y2, small ? 13 : 16, {c: TT, W: m.w}); }
    }
    return {X, xo, xi, y0, yb, H, K, hc, hl, tc, tl, px};
  };
  const snap = q => (q == null ? 0 : min(1, sin(PI * clamp(q, 0, 1)) * 2.2));
  /* 문 두 개의 사건을 차례로. 땅에서는 한 번에 멈추고, 기차에서는 두 번 멈춘다 */
  const passG = (m, b, o) => { const T = .42 / max(b, .1), q = clock(m, -T, T, [[0, 1.7]], {rate: 4.2 * max(b, .1), rest: .5, all: o.all, once: o.once}), k = still ? 1 : q.at ? snap(q.p) : 0; return {t: (still ? 0 : q.t) * 300 / M.c, shut: [k, k], on: q.at || still, past: q.t > 0 || still}; };
  const passT = (m, b, o) => { const d = M.doors(b), a = d.out.t, z = d.into.t, T = max(.42 / max(b, .1), z + .12), q = clock(m, -T, T, b > .01 ? [[a, 1.5], [z, 1.5]] : [[0, 1.5]], {rate: 4.2 * max(b, .1), rest: .5, all: o.all, once: o.once}), k = still ? 1 : q.at ? snap(q.p) : 0, one = b <= .01; return {t: still ? a : q.t, shut: one ? [k, k] : still ? [1, 0] : [q.i === 0 ? k : 0, q.i === 1 ? k : 0], n: q.at ? q.i : -1, past: [q.t >= a - 1e-9, q.t >= z - 1e-9]}; };
  const doorChip = (g, m, R, B, which, txt) => { const x = which ? R.xi : R.xo; pen.chip(g, txt, x, R.y0 - (m.small ? 20 : 44), R.px, {c: which ? BACKT : FRONT, W: m.w}); };
  const holeG = (g, w, h, m, o = {}) => {
    const {s, small} = m, b = s.v / 100, B = o.B || area(m), q = o.stop != null ? {t: o.stop, shut: [0, 0]} : passG(m, b, o), hit = M.room(b) < -1e-9 && q.on;
    if (!o.B) back(g, w, h);
    const R = tunnel(g, B, m, 0, {b, t: q.t, shut: q.shut, len: o.len ?? 2, hit, zoom: o.zoom, yb: o.yb});
    if (q.on && !o.quiet) pen.chip(g, hit ? '부딪쳐요!' : small ? '두 문이 동시에' : '두 문이 동시에 닫혔다 열려요', B.x + B.w / 2, B.y + (small ? 13 : 24) + (o.B || !small ? 0 : 0), small ? 13 : 17, {c: hit ? DIFF : GROUND, W: w});
    return R;
  };
  const holeT = (g, w, h, m, o = {}) => {
    const {s, small} = m, b = s.v / 100, B = o.B || area(m), q = o.stop != null ? {t: o.stop, shut: o.shut || [0, 0], n: -1, past: [0, 0]} : passT(m, b, o), d = M.doors(b), hit = M.room(b) < -1e-9 && (q.n >= 0 || still), late = [d.out.t, d.into.t];
    if (!o.B) back(g, w, h);
    const R = tunnel(g, B, m, 1, {b, t: q.t, shut: q.shut, len: o.len ?? 2, hit, dir: o.dir, zoom: o.zoom, yb: o.yb});
    if (o.time !== 0 && b > .01) { const L = [[0, '나가는 문'], [1, '들어온 문']].filter(([i]) => q.past[i]); L.forEach(([i, n]) => pen.chip(g, `${small ? (i ? '②' : '①') : (i ? '② ' : '① ') + n} ${us(late[i])}`, B.x + B.w - (small ? 5 : 12), B.y + (small ? 13 : 24) + i * (small ? 24 : 33), R.px, {al: 'right', c: i ? BACKT : FRONT})); }
    return R;
  };
  /* 멈춰 있을 때 위아래로 놓고 견준다 */
  const still0 = (g, w, h, m) => {
    const {small} = m, B = area(m), K = B.w * .56 / 300, cx = B.x + B.w / 2, px = small ? 13 : 17; back(g, w, h);
    clip(g, B.x, B.y, B.w, B.h, 12, () => {
      const y1 = B.y + B.h * .5, y2 = B.y + B.h * .86, H = min(B.h * .2, B.w * .115), hw = 120 * K, y0 = y1 - H * 1.32, mh = min(y1 - B.y - 8, H * 2.3);
      land(g, B, B.w * 4.1, 1, small, y1); g.fillStyle = '#c4baa5'; g.fillRect(B.x, y1 + (small ? 6 : 12), B.w, B.h);
      g.beginPath(); g.moveTo(cx - hw * 1.34, y1); g.quadraticCurveTo(cx - hw, y1 - mh * .72, cx - hw * .35, y1 - mh); g.quadraticCurveTo(cx + hw * .1, y1 - mh * 1.08, cx + hw * .5, y1 - mh * .86); g.quadraticCurveTo(cx + hw * 1.06, y1 - mh * .6, cx + hw * 1.34, y1); g.closePath(); g.fillStyle = '#93a987'; g.fill();
      pen.box(g, cx - hw, y0, hw * 2, y1 - y0, [8, 8, 0, 0], '#5d6270'); pen.box(g, cx - hw, y0 + (small ? 3 : 6), hw * 2, y1 - y0 - (small ? 3 : 6), [6, 6, 0, 0], '#e9e2d2'); for (let i = 0; i < 5; i++) pen.box(g, cx - hw + hw * 2 * (i + .5) / 5 - (small ? 4 : 9), y0 + (small ? 4 : 9), small ? 8 : 18, small ? 2 : 4, 1, '#f6d774');
      gate(g, cx + hw, y0, y1, small ? 6 : 12, .12, DOUT, small); gate(g, cx - hw, y0, y1, small ? 6 : 12, .12, DIN, small);
      g.fillStyle = '#8c7d67'; for (let x = B.x; x < B.x + B.w; x += small ? 15 : 30) g.fillRect(x, y2 + 2, small ? 7 : 14, small ? 3 : 6); g.fillStyle = '#7d8590'; g.fillRect(B.x, y2 - 1, B.w, small ? 2 : 4);
      train(g, cx, y2, 300 * K, H, 1);
      for (const q of [-1, 1]) pen.line(g, [[cx + q * hw, y1], [cx + q * hw, y2]], 'rgba(70,89,106,.6)', 1.6, [5, 5]);
    });
    frame(g, B.x, B.y, B.w, B.h, 12);
    const H = min(B.h * .2, B.w * .115), y = B.y + B.h * .5 - H * .62; pen.span(g, cx - 120 * K + 8, y, cx + 120 * K - 8, y, TT, small ? 2 : 3, small ? 4 : 7); pen.chip(g, '굴 240 m', cx, y, px, {c: TT});
    const z = B.y + B.h * (small ? .94 : .945); pen.span(g, cx - 150 * K, z, cx + 150 * K, z, LEN, small ? 2 : 3, small ? 4 : 7); pen.chip(g, '기차 300 m', cx, z, px, {c: LEN}); pen.chip(g, '둘 다 멈춰 있을 때', B.x + (small ? 5 : 12), B.y + (small ? 13 : 24), small ? 13 : 16, {al: 'left', c: C.soft});
  };
  /* 기차에서 본 세 순간 */
  const strip = (g, w, h, m) => {
    const {small, s} = m, b = s.v / 100, d = M.doors(b), R = rows(area(m), 3, small ? 4 : 8), k = still ? 3 : m.t % 7.5 / 1.5; back(g, w, h);
    [[d.out.t, '나가는 문이 먼저', FRONT], [0, '문은 둘 다 열려 있어요', TT], [d.into.t, '들어온 문이 나중에', BACKT]].forEach(([t, n, c], i) => {
      const on = k > i, q = still ? 1 : clamp((k - i - .25) * 2.2, 0, 1);
      tunnel(g, R[i], m, 1, {b, t, shut: [i === 0 ? q : 0, i === 2 ? q : 0], name: 0, zoom: small ? .42 : .44, yb: .84});
      pen.chip(g, us(t), R[i].x + (small ? 4 : 12), R[i].y + (small ? 13 : 22), small ? 13 : 16, {al: 'left', c});
      if (on) pen.chip(g, small ? ['나가는 문', '열림', '들어온 문'][i] : n, R[i].x + R[i].w - (small ? 4 : 12), R[i].y + (small ? 13 : 22), small ? 13 : 16, {al: 'right', c});
    });
  };
  const pair = (g, w, h, m, o = {}) => { const {small} = m, [P, Q] = rows(area(m), 2, small ? 5 : 10), all = 8.4; back(g, w, h); holeG(g, w, h, m, {B: P, all, once: o.once, len: o.len ?? 1}); holeT(g, w, h, m, {B: Q, all, once: o.once, len: o.len ?? 1}); };
  /* 닫아 둔 문에 끼인 기차 */
  const crush = (g, w, h, m, show) => {
    const {small} = m, B = area(m); back(g, w, h);
    if (!show) { const R = tunnel(g, B, m, 0, {b: .8, t: 0, shut: [1, 1], len: 0}); pen.chip(g, '문을 열지 않으면?', B.x + B.w / 2, B.y + (small ? 13 : 24), small ? 13 : 17, {c: DIFF, W: w}); return R; }
    const u = still ? 1 : clamp(m.t / 1.2, 0, 1), R = tunnel(g, B, m, 0, {b: .8, t: .1 * u, shut: [1, 1], len: 0});
    if (u >= 1) { clip(g, B.x, B.y, B.w, B.h, 12, () => { boom(g, R.xo - (small ? 6 : 14), R.yb - R.H * .5, R.H * .62); const x = R.X(R.tc + R.tl), H = R.H; for (let i = 0; i < 5; i++) pen.line(g, [[x - H * (.35 + i * .32), R.yb - H], [x - H * (.5 + i * .32), R.yb - H * .55], [x - H * (.33 + i * .32), R.yb - H * .15]], 'rgba(70,80,95,.75)', small ? 1.6 : 3); }); pen.chip(g, small ? '앞이 부딪쳐요' : '앞 끝부터 찌그러져요', B.x + B.w / 2, B.y + (small ? 13 : 24), small ? 13 : 17, {c: DIFF, W: w}); }
  };

  const hole = {
    k: '긴 기차', nick: '긴 기차와 짧은 굴',
    s: {v: 80}, b: {v: 80}, act: 'v', cols: '1fr 1.05fr 1.2fr', fork: 'v',
    n: {
      v: {i: 1, at: [0, .5], n: '기차의 속력', u: '', min: 0, max: 90, step: 10, x0: 0, c: VEL, fmt: spd},
      a: {at: [1, 0], n: '땅에서 잰 기차', u: 'm', c: LEN, f: s => M.short(M.TRAIN, s.v / 100), lo: () => 0, e: s => `300 m ÷ ${trim(M.gamma(s.v / 100), 2)}`},
      z: {at: [1, 1], n: '기차에서 잰 굴', u: 'm', c: TT, f: s => M.hole(s.v / 100), lo: () => 0, e: s => `240 m ÷ ${trim(M.gamma(s.v / 100), 2)}`},
      r: {at: [2, 0], n: '굴에 남는 길이', u: 'm', c: GROUND, f: s => M.room(s.v / 100), fmt: x => num(x), e: s => { const x = M.room(s.v / 100), a = tint(LEN, num(M.short(M.TRAIN, s.v / 100)) + ' m'); return `240 m − ${a}${x < -.5 ? ', 못 들어가요' : ''}`; }},
      d: {at: [2, 1], n: '두 문의 시간 차', u: 'μs', d: 2, c: DIFF, f: s => M.doorGap(s.v / 100), fmt: x => trim(x, 2), lo: () => 0, e: s => `${trim(M.gamma(s.v / 100), 2)} × ${tint(VEL, trim(s.v / 100, 1))} × 0.8 μs`},
    },
    l: [['v', 'a', '빠른 쪽이 짧아져요'], ['v', 'z'], ['a', 'r'], ['z', 'd', '짧아도 괜찮은 까닭']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '300 m 기차가 240 m 굴에<br>쏙 들어갈 수 있을까요?', p: '굴의 앞뒤에는 문이 있어요. 기차가 빛의 80%로 지나가는 동안, 두 문을 동시에 닫았다가 바로 열어요. 기차가 문에 닿지 않을 수 있을까요?',
        show: [], fix: 1, ui: {rest: 1}, ask: ['절대로 안 된다', '들어가는 순간이 있다'],
        a: {h: '180 m로 짧아진 기차가<br>쏙 들어가요', show: ['a', 'r'], ui: {g: 1}, p: ['멈춰 있을 때는 그래요. 그런데 땅에서 재면 달리는 기차는 180 m예요. 60 m나 남아서 두 문을 동시에 닫을 수 있어요.', '맞아요. 땅에서 재면 달리는 기차는 180 m예요. 60 m나 남아서 두 문을 동시에 닫을 수 있어요.']},
        go: '기차에서 보면요?',
      },
      {
        k: '기차 눈', h: '기차에서 보면 굴이<br>오히려 144 m로 짧아요', p: '기차에 탄 사람에게는 기차가 그대로 300 m이고, 굴이 빛의 80%로 다가와요. 기차의 앞뒤가 굴 밖으로 삐죽 나와요. 이때 두 문이 함께 닫히면 부딪치고 말 거예요.',
        show: ['a', 'r', 'z'], lit: ['v', 'z'], fix: 1, ui: {short: 1},
      },
      {
        k: '문 순서', h: '기차에서는 두 문이<br>따로 닫혀요', p: '나가는 문이 먼저 닫혔다 열려요. 기차의 앞이 닿기 50 m 전이에요. 굴이 더 다가와 기차 뒤 끝까지 삼킨 다음에야 들어온 문이 닫혀요. 그래서 부딪치지 않아요.',
        show: ['a', 'r', 'z', 'd'], lit: ['z', 'd'], fix: 1, ui: {strip: 1},
      },
      {
        k: '합치기', h: '말은 달라도<br>부딪치지 않는 것은 같아요', p: '땅에서는 “기차가 짧아져서”, 기차에서는 “문이 따로 닫혀서”라고 말해요. 땅에서 동시인 두 문은 240 m 떨어져 있으니 <b>γvD/c²</b> = 1.67 × 0.8 × 0.8 = 1.07 μs만큼 어긋나요.',
        fix: 1, ui: {pair: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.room(s.v / 100) > .5 ? `빛의 ${num(s.v)}%면<br>쏙 들어가요` : M.room(s.v / 100) > -.5 ? '빛의 60%면<br>딱 맞게 들어가요' : `${s.v < 1 ? '멈춘 채로는' : `빛의 ${num(s.v)}%로는`}<br>문에 부딪쳐요`), p: '속력을 바꿔 보세요. 땅에서 부딪치면 기차에서도 부딪치고, 땅에서 무사하면 기차에서도 무사해요. 두 사람의 답이 다른 때는 없어요.',
        s: {v: 90}, b: {v: 80}, ui: {pair: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '땅에서 재어 기차가 굴에<br>딱 맞게 달리게 하세요', p: '기차의 제 길이는 300 m, 굴은 240 m예요. 두 문을 동시에 닫을 때 앞뒤가 딱 맞아야 해요.',
            s: {v: 20}, b: {v: 20}, show: [], ui: {rest: 1}, btn: '달리기', throw: m => { m.ui.rest = 0; m.ui.g = 1; m.ui.once = 1; return 3.1; }, after: {rest: 0, g: 0, once: 0, pair: 1},
            ok: m => m.s.v === 60, yes: '맞았어요. 빛의 60%예요', yp: '240 ÷ 300 = 0.8배로 짧아져야 해요. √(1 − 0.6²) = 0.8이지요.',
            no: m => { m.ui.rest = 1; m.ui.g = 0; const a = M.short(300, m.s.v / 100); return `땅에서 재니 기차가 ${num(a)} m예요. ${m.s.v < 60 ? '더 빨라야 해요.' : '조금 느려야 해요.'}`; },
          },
          {
            h: '빛의 60%로 달리면 기차에서 잰<br>두 문의 시간 차는?', p: '땅에서 동시에 닫힌 두 문은 240 m 떨어져 있어요. 빛은 240 m를 0.8 μs에 가요. γ는 1.25예요.',
            s: {v: 60}, b: {v: 60}, show: [], keep: 1, fix: 1, ui: {short: 1, q: 1}, after: {short: 0, t: 1}, then: m => { m.t = 0; }, ask: ['0.48 μs', '0.6 μs', '0.8 μs'], ok: 1,
            yes: '맞았어요. 0.6 μs예요', yp: '<b>γvD/c²</b> = 1.25 × 0.6 × 0.8 μs = 0.6 μs예요. 땅에서 잰 거리 D를 쓸 때는 γ를 곱해요. 이때는 기차가 굴에 딱 맞으니, 제 길이 300 m로 vL₀/c²을 셈해도 0.6 × 1 μs로 같아요.',
            why: ['0.6 × 0.8이에요. 땅에서 잰 거리를 쓸 때는 γ도 곱해야 해요.', '', '빛이 240 m를 가는 시간이에요. 속력의 비와 γ를 곱해 보세요.'],
          },
          {
            h: '기차가 거꾸로 왼쪽으로 달리면<br>기차에서는 어느 문이 먼저?', p: '이번에도 땅에서는 두 문이 동시에 닫혔다가 열려요.',
            s: {v: 80}, b: {v: 80}, show: [], lit: [], keep: 1, fix: 1, ui: {short: 1, rev: 1, q: 1}, after: {short: 0, t: 1}, then: m => { m.t = 0; }, ask: ['왼쪽 문', '오른쪽 문', '두 문이 동시에'], ok: 0,
            yes: '맞았어요. 나가는 문이 먼저예요', yp: '왼쪽으로 달리면 왼쪽이 나가는 문이에요. 번개와 똑같이, 땅에서 동시인 일은 기차가 달려가는 쪽에서 먼저 일어나요.',
            why: ['', '왼쪽으로 달리면 오른쪽은 들어온 문이에요. 번개는 앞과 뒤 가운데 어디가 먼저였나요?', '기차에서도 동시라면 굴 밖으로 나온 기차가 부딪쳐요.'],
          },
          {
            h: '문을 다시 열지 않고<br>닫아 두면 어떻게 될까요?', p: '땅에서 보면 180 m로 짧아진 기차가 굴 안에 다 들어온 순간 두 문이 닫혔어요.',
            s: {v: 80}, b: {v: 80}, show: [], lit: [], keep: 1, fix: 1, ui: {crush: 1}, after: {crush: 2}, then: m => { m.t = 0; }, ask: ['180 m로 줄어든 채 멈춘다', '앞이 문에 부딪쳐 부서진다'], ok: 1,
            yes: '맞았어요. 결국 부딪쳐요', yp: '짧아진 것은 달리고 있기 때문이에요. 멈추면 다시 300 m라서 240 m 굴에 들어갈 수 없어요. 앞 끝이 멈춰도 그 소식은 빛보다 느리게 전해져서 뒤쪽은 계속 밀고 들어와요.',
            why: ['짧아진 것은 달리고 있기 때문이에요. 멈춘 기차의 길이는 얼마일까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      if (ui.rest) still0(g, w, h, m);
      else if (ui.g) holeG(g, w, h, m, {once: ui.once});
      else if (ui.short) { const R = holeT(g, w, h, m, {stop: 0, time: 0, shut: ui.q ? [0, 0] : [.3, .3], dir: ui.rev ? -1 : 1}); if (!ui.q) for (const x of [R.xo, R.xi]) { const y = R.yb - R.H * .5, z = R.H * .26; for (const q of [-1, 1]) { pen.line(g, [[x - z, y - q * z], [x + z, y + q * z]], '#fff', small ? 6 : 11); } for (const q of [-1, 1]) pen.line(g, [[x - z, y - q * z], [x + z, y + q * z]], DIFF, small ? 3 : 6); } else { pen.chip(g, '?', R.xo, R.y0 - (small ? 22 : 46), small ? 14 : 20, {c: FRONT}); pen.chip(g, '?', R.xi, R.y0 - (small ? 22 : 46), small ? 14 : 20, {c: BACKT}); } if (ui.rev) { const y = area(m).y + (small ? 13 : 24); pen.arrow(g, w - (small ? 20 : 50), y, w - (small ? 64 : 150), y, VEL, small ? 3 : 5); } }
      else if (ui.strip) strip(g, w, h, m);
      else if (ui.pair) pair(g, w, h, m, {});
      else if (ui.t) holeT(g, w, h, m, {dir: ui.rev ? -1 : 1});
      else if (ui.crush) crush(g, w, h, m, ui.crush === 2);
      else pair(g, w, h, m);
    },
  };
  Flow.add('I3-04', {parts: [flash, hole]});
})();
