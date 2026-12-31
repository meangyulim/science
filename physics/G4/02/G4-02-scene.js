/* G4-02 로런츠 변환과 시공간 도표: ① 도표를 만들고 두 눈금으로 읽기 ② 누구에게나 같은 간격.
   가로는 거리(광초), 세로는 시간(초)이고 눈금 한 칸의 크기가 같아서 빛은 45° 선이 된다. 간격은 시간² − 거리² 으로 정한다. 계산은 G4-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2, cosh, sinh} = Math;
  const VEL = C.blue, DIST = '#7b5a2e', TIME = '#2f7484', TS = C.plum, XS = C.orange, XST = C.orangeT, GAM = C.red, SAME = C.green, LIGHT = '#e09a12', LIGHTT = '#94610a', GREY = '#76838f';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f1f2fb', '#fafafd');
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 16), y0 = A.y0 + (small ? 0 : 4), y1 = h - (small ? 6 : 16); return {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1, a1 < a0); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const night = (g, x, y, w, h) => { pen.fade(g, x, y, w, h, '#222b52', '#3d4a7c'); const n = clamp(round(w * h / 2200), 6, 90); for (let i = 0; i < n; i++) pen.dot(g, x + (i * .7549 + .13) % 1 * w, y + (i * .5698 + .2) % 1 * h, i % 5 ? .9 : 1.6, 'rgba(255,255,255,.7)'); };
  const earth = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); s.addColorStop(0, '#8fd0f5'); s.addColorStop(1, '#3179c4'); pen.dot(g, x, y, r, s); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); for (const [a, b, u, v, q] of [[-.35, -.35, .42, .3, .4], [.1, .32, .3, .4, -.2], [.62, -.1, .26, .4, .3]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, u * r, v * r, q, 0, 7); g.fillStyle = '#74b27a'; g.fill(); } g.restore(); };
  /* 우주선. 언제나 오른쪽(거리 쪽)으로 난다 */
  const ship = (g, x, y, L, o = {}) => {
    const a = L / 2, b = L * .23, P = (u, v) => [x + u * a, y + v * b];
    if (o.fire) { const f = still ? 1 : 1 + .12 * sin(o.t * 30); pen.area(g, [P(-.92, -.4), P(-1.32 * f, 0), P(-.92, .4)], '#f59a3a'); pen.area(g, [P(-.92, -.2), P(-1.12 * f, 0), P(-.92, .2)], '#ffe08a'); }
    pen.area(g, [P(-.9, -.6), P(-1.02, -1.3), P(-.74, -1.3), P(-.42, -.85)], '#4d6fb0'); pen.area(g, [P(-.9, .6), P(-1.02, 1.3), P(-.74, 1.3), P(-.42, .85)], '#3f5f9c');
    g.beginPath(); g.moveTo(...P(-.94, -.56)); g.quadraticCurveTo(...P(-.9, -1), ...P(-.6, -1)); g.lineTo(...P(.3, -1)); g.quadraticCurveTo(...P(.8, -.86), ...P(1, 0)); g.quadraticCurveTo(...P(.8, .86), ...P(.3, 1)); g.lineTo(...P(-.6, 1)); g.quadraticCurveTo(...P(-.9, 1), ...P(-.94, .56)); g.closePath();
    const s = g.createLinearGradient(0, y - b, 0, y + b); s.addColorStop(0, '#ffffff'); s.addColorStop(.55, '#e9edf5'); s.addColorStop(1, '#bfc9d8'); g.fillStyle = s; g.fill(); g.strokeStyle = '#8fa0b8'; g.lineWidth = max(1, L * .012); g.stroke();
    for (const u of [-.42, -.04, .34]) { pen.dot(g, ...P(u, -.08), b * .36, '#5b7bb5'); pen.dot(g, ...P(u, -.08), b * .25, '#cfe6fb'); }
  };
  const burst = (g, x, y, r, k = 1) => { for (let i = 0; i < 14; i++) { const a = i * PI / 7, c = ['#f0b01e', '#e2574c', '#f59a3a'][i % 3]; pen.line(g, [[x + cos(a) * r * .28 * k, y + sin(a) * r * .28 * k], [x + cos(a) * r * k * (i % 2 ? .72 : 1), y + sin(a) * r * k * (i % 2 ? .72 : 1)]], c, max(1.4, r * .09)); pen.dot(g, x + cos(a) * r * k * (i % 2 ? .8 : 1.1), y + sin(a) * r * k * (i % 2 ? .8 : 1.1), max(1.2, r * .07), c); } pen.dot(g, x, y, r * .22, '#fff3c4'); };
  const glow = (g, x, y, r) => { const s = g.createRadialGradient(x, y, 0, x, y, r * 2.6); s.addColorStop(0, 'rgba(255,206,80,.95)'); s.addColorStop(1, 'rgba(255,206,80,0)'); pen.dot(g, x, y, r * 2.6, s); pen.dot(g, x, y, r * .8, '#fff6d2'); };
  const dial = (g, x, y, r, v, c) => { pen.dot(g, x, y, r * 1.1, '#5f6d7a'); pen.dot(g, x, y, r * .97, '#fff'); for (let i = 0; i < 10; i++) { const t = i * PI / 5; pen.line(g, [[x + sin(t) * r * .8, y - cos(t) * r * .8], [x + sin(t) * r * .92, y - cos(t) * r * .92]], '#8794a0', i % 5 ? 1.2 : 2.4); } const t = v / 10 * 2 * PI; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .78, -PI / 2, -PI / 2 + t); g.closePath(); g.globalAlpha = .16; g.fillStyle = c; g.fill(); g.globalAlpha = 1; pen.line(g, [[x, y], [x + sin(t) * r * .74, y - cos(t) * r * .74]], c, max(2, r * .07)); pen.dot(g, x, y, r * .08, '#23303b'); };
  const run = (m, T, rest = 2.2, once) => { if (still) return {q: 1, end: 1}; const all = T + rest, u = once ? min(m.t, all - .01) : m.t % all; return {q: clamp(u / T, 0, 1), end: u >= T}; };

  /* ── 도표 ── o: x0 t0 왼쪽 아래의 값, n 세로로 보이는 칸 수. 눈금 한 칸은 가로와 세로가 같다 */
  const plane = (g, B, m, o) => {
    const {small} = m, u = B.h / o.n, X = x => B.x + (x - o.x0) * u, Y = t => B.y + B.h - (t - o.t0) * u, P = (x, t) => [X(x), Y(t)], x1 = o.x0 + B.w / u, t1 = o.t0 + o.n, px = small ? 13 : 15, b = o.b, r = small ? 9 : 12;
    card(g, B.x, B.y, B.w, B.h, r);
    clip(g, B.x, B.y, B.w, B.h, r, () => {
      if (o.zone) o.zone(X, Y, x1, t1);
      for (let i = Math.ceil(o.x0); i <= x1; i++) pen.line(g, [[X(i), B.y], [X(i), B.y + B.h]], '#e4e9f0', 1);
      for (let i = Math.ceil(o.t0); i <= t1; i++) pen.line(g, [[B.x, Y(i)], [B.x + B.w, Y(i)]], '#e4e9f0', 1);
      if (o.grid && b > .001) for (let i = -12; i <= 24; i++) for (const [p, q, c] of [[[i, -30], [i, 40], XS], [[-30, i], [40, i], TS]]) { const a = M.earth(...p, b), z = M.earth(...q, b); g.save(); g.globalAlpha = .26 * o.grid; pen.line(g, [P(a.x, a.t), P(z.x, z.t)], c, small ? 1 : 1.5); g.restore(); }
      if (o.light) for (const s of o.light === 2 ? [1, -1] : [1]) { pen.line(g, [P(-30 * s, -30), P(30 * s, 30)], 'rgba(240,176,30,.3)', small ? 5 : 9); pen.line(g, [P(-30 * s, -30), P(30 * s, 30)], LIGHT, small ? 1.6 : 2.4); }
      /* 땅의 두 축 */
      pen.line(g, [[X(0), B.y], [X(0), B.y + B.h]], o.own ? TS : TIME, small ? 2 : 3); pen.line(g, [[B.x, Y(0)], [B.x + B.w, Y(0)]], o.own ? XS : DIST, small ? 2 : 3);
      if (o.axes && b > .001) {
        const a = M.earth(0, -30, b), z = M.earth(0, 40, b), c = M.earth(-30, 0, b), d = M.earth(40, 0, b);
        pen.line(g, [P(a.x, a.t), P(z.x, z.t)], TS, small ? 2.4 : 3.8); if (o.axes > 1) pen.line(g, [P(c.x, c.t), P(d.x, d.t)], XS, small ? 2.4 : 3.8);
      }
    });
    if (o.num !== 0) {
      const step = u < 30 ? 2 : u < 48 ? (small ? 2 : 1) : 1;
      for (let i = Math.ceil(o.x0 + .3); i <= x1 - .4; i++) if (i && i % step === 0) pen.text(g, `${num(i)}`, X(i), Y(0) + (small ? 9 : 13), small ? 13 : 14, {c: o.own ? XST : DIST, halo: 3});
      for (let i = Math.ceil(o.t0 + .3); i <= t1 - .5; i++) if (i && i % step === 0) pen.text(g, `${num(i)}`, X(0) - (small ? 6 : 9), Y(i), small ? 13 : 14, {al: 'right', c: o.own ? TS : TIME, halo: 3});
      if (o.lab !== 0) { pen.text(g, small ? '시간(초)' : '시간 (초)', X(0) + (small ? 5 : 9), B.y + (small ? 11 : 17), px, {al: 'left', w: 600, c: o.own ? TS : TIME, halo: 3}); pen.text(g, small ? '거리(광초)' : '거리 (광초)', B.x + B.w - (small ? 4 : 10), Y(0) - (small ? 9 : 14), px, {al: 'right', w: 600, c: o.own ? XST : DIST, halo: 3}); }
    }
    return {X, Y, P, u, x1, t1};
  };
  /* 우주선 축의 눈금: 우주선 시계로 1초, 우주선 자로 1광초마다 */
  const ticks = (g, D, m, b, o = {}) => { const {small} = m; for (let i = o.from ?? 1; i <= (o.to ?? 7); i++) { if (!i) continue; for (const k of o.x ? [0, 1] : [0]) { const p = k ? M.earth(i, 0, b) : M.earth(0, i, b); if (p.x > D.x1 - .3 || p.t > D.t1 - .3) continue; const q = D.P(p.x, p.t); pen.dot(g, q[0], q[1], small ? 3 : 5, '#fff'); ring(g, q[0], q[1], small ? 3 : 5, k ? XS : TS, small ? 1.6 : 2.4); if ((!small || i % 2 === 0) && !(o.skip && hypot(p.x - o.skip.x, p.t - o.skip.t) < .75)) pen.text(g, `${i}`, q[0] + (k ? (small ? 4 : 6) : small ? 9 : 14), q[1] + (k ? (small ? -10 : -15) : small ? 3 : 4), small ? 13 : 14, {c: k ? XST : TS, w: 600, halo: 3}); } } };
  const split = (m, n, wide) => { const {small} = m, Q = area(m), gap = small ? 5 : 12, W = min(Q.w * (small ? .64 : .62), Q.h * (wide || 1.06)); return [{x: Q.x, y: Q.y, w: W, h: Q.h}, {x: Q.x + W + gap, y: Q.y, w: Q.w - W - gap, h: Q.h}]; };
  const star = (g, p, small) => burst(g, p[0], p[1], small ? 9 : 16);
  const lines = (g, B, m, L) => { const {small} = m; L.forEach(([t, y, px, c, w]) => pen.text(g, t, B.x + B.w / 2, B.y + B.h * y, small ? px[0] : px[1], {halo: 0, c: c || C.ink, w: w ? 600 : 500})); };
  /* 두 눈금으로 읽은 값 */
  const readout = (g, B, m, s, o = {}) => {
    const {small} = m, b = s.v / 100, p = M.ship(s.x, s.t, b), gap = small ? 5 : 12, h = (B.h - gap) / 2, d = v => trim(v, 2);
    [['땅에서 잰 값', s.x, s.t, DIST, TIME, 1], [b < .001 ? '멈춘 우주선' : '우주선에서 잰 값', p.x, p.t, XST, TS, o.ship ?? 1]].forEach(([n, x, t, cx, ct, on], i) => {
      const y = B.y + i * (h + gap), K = {x: B.x, y, w: B.w, h}; card(g, K.x, y, B.w, h, small ? 9 : 12);
      if (small) { lines(g, K, m, [[n, .17, [13, 16], C.soft], [on ? `${d(x)}광초` : '?', .47, [18, 26], cx, 1], [on ? `${d(t)}초` : '?', .78, [18, 26], ct, 1]]); return; }
      if (i) ship(g, B.x + 46, y + 36, 58, {}); else earth(g, B.x + 40, y + 36, 18);
      pen.text(g, n, B.x + 84, y + 37, 17, {al: 'left', halo: 0, w: 600});
      pen.text(g, '거리', B.x + 26, y + h * .52, 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, on ? `${d(x)}광초` : '?', B.x + B.w - 26, y + h * .52, 28, {al: 'right', halo: 0, c: cx, w: 600});
      pen.text(g, '시간', B.x + 26, y + h * .8, 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, on ? `${d(t)}초` : '?', B.x + B.w - 26, y + h * .8, 28, {al: 'right', halo: 0, c: ct, w: 600});
    });
  };

  /* ══ 1. 도표 ══ */
  /* 우주에서 본 모습: 우주선이 3광초를 가는 동안 */
  const trip = (g, w, h, m, o) => {
    const {small} = m, B = area(m), b = .6, r = o.wait ? {q: 0} : run(m, 4.2, 2.6), t = r.q * 5, x0 = B.x + B.w * .13, K = B.w * .245, X = x => x0 + x * K, cy = B.y + B.h * .47, px = small ? 13 : 17; back(g, w, h);
    clip(g, B.x, B.y, B.w, B.h, 12, () => {
      night(g, B.x, B.y, B.w, B.h);
      const ry = B.y + B.h * .84; pen.line(g, [[X(0), ry], [X(3.4), ry]], 'rgba(255,255,255,.8)', small ? 1.6 : 2.4); for (let i = 0; i <= 3; i++) { pen.line(g, [[X(i), ry - 5], [X(i), ry + 5]], '#fff', small ? 1.6 : 2.4); pen.text(g, i ? `${i}광초` : '0', X(i), ry + (small ? 13 : 20), px - 1, {halo: 0, c: '#fff'}); }
      pen.line(g, [[X(0), cy], [X(3), cy]], 'rgba(255,255,255,.3)', 1.6, [5, 6]);
      earth(g, X(0), cy, small ? 19 : 42);
      const fx = X(3), fy = cy - (small ? 38 : 84); pen.line(g, [[fx, fy + (small ? 8 : 18)], [fx, fy + (small ? 20 : 44)]], '#d9c08a', small ? 2 : 3.4); pen.box(g, fx - (small ? 4 : 8), fy - (small ? 8 : 18), small ? 8 : 16, small ? 17 : 36, 3, '#e2574c'); pen.area(g, [[fx - (small ? 6 : 12), fy - (small ? 7 : 16)], [fx + (small ? 6 : 12), fy - (small ? 7 : 16)], [fx, fy - (small ? 18 : 38)]], '#f0b01e');
      if (r.q >= .999) burst(g, fx, fy - (small ? 4 : 8), small ? 26 : 62, still ? 1 : .8 + .2 * sin(m.t * 9));
      ship(g, X(b * t), cy, small ? 52 : 118, {fire: 1, t: m.t});
    });
    pen.chip(g, `땅의 시계 ${num(t, 1)}초`, X(0) + (small ? -14 : -50), B.y + (small ? 16 : 34), px, {al: 'left', c: TIME, W: w});
    pen.chip(g, o.wait ? '우주선의 시계 ?' : `우주선의 시계 ${num(t / M.gamma(b), 1)}초`, clamp(X(b * t), B.x + 70, B.x + B.w - 90), cy + (small ? 25 : 58), px, {c: TS, W: w});
    if (!o.wait && r.q >= .999) pen.chip(g, '바로 옆에서!', X(3) + (small ? -36 : -90), B.y + (small ? 16 : 34), px, {al: 'right', c: XST});
  };
  /* 1초마다 찍은 사진을 위로 쌓기 */
  const pile = (g, w, h, m) => {
    const {small} = m, [B, K] = split(m), T = 6, k = still ? T + 2 : m.t % 9.5 / .75, n = min(T, floor(k)), join = clamp((k - T - .6) / 1, 0, 1), O = {x0: -1, t0: -.8, n: 7.8}; back(g, w, h);
    const D = plane(g, B, m, {...O, num: 0});
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => {
      for (let i = 0; i <= n; i++) { const y = D.Y(i), H = D.u * .84; g.save(); g.globalAlpha = 1 - .72 * join; clip(g, B.x + 3, y - H / 2, B.w - 6, H, 3, () => night(g, B.x + 3, y - H / 2, B.w - 6, H)); g.restore(); earth(g, D.X(0), y, D.u * .3); ship(g, D.X(.6 * i), y, D.u * (i ? .92 : .8), {}); glow(g, D.X(i), y, D.u * .13); }
      if (join) { g.save(); g.globalAlpha = join; for (const [x, c] of [[0, TIME], [.6, TS], [1, LIGHT]]) pen.line(g, [D.P(0, 0), D.P(x * T, T)], c, small ? 2.6 : 4.4); g.restore(); }
    });
    for (let i = 0; i <= n; i++) pen.text(g, `${i}초`, B.x + (small ? 3 : 8), D.Y(i), small ? 13 : 14, {al: 'left', c: TIME, w: 600, halo: 3});
    if (join === 1) { pen.chip(g, '지구', D.X(0) + (small ? 14 : 22), D.Y(6) - D.u * .62, small ? 13 : 15, {c: TIME, W: w}); pen.chip(g, '우주선', D.X(3.5), D.Y(6) - D.u * .62, small ? 13 : 15, {c: TS}); pen.chip(g, '빛', D.X(6), D.Y(6) - D.u * .62, small ? 13 : 15, {c: LIGHTT}); }
    /* 지금 찍은 사진 */
    card(g, K.x, K.y, K.w, K.h); const pw = K.w - (small ? 12 : 28), ph = pw * .66, x = K.x + (K.w - pw) / 2, y = K.y + K.h * .5 - ph * .5; pen.text(g, `${n}초에 찍은 사진`, K.x + K.w / 2, y - (small ? 14 : 26), small ? 13 : 17, {halo: 0, w: 600, c: TIME});
    clip(g, x, y, pw, ph, 5, () => { night(g, x, y, pw, ph); const X = v => x + pw * (.1 + v * .13); earth(g, X(0), y + ph * .56, pw * .07); ship(g, X(.6 * n), y + ph * .56, pw * .2, {fire: 1, t: m.t}); glow(g, X(n), y + ph * .3, small ? 3 : 6); });
    pen.text(g, small ? '빛은 1초에 1광초' : '빛은 1초에 1광초씩 가요', K.x + K.w / 2, y + ph + (small ? 14 : 28), small ? 13 : 16, {halo: 0, c: LIGHTT});
  };
  const WIN = {x0: -1, t0: -1, n: 9.4};
  /* 우주선의 시간 축 */
  const own = (g, w, h, m) => {
    const {small, s} = m, b = s.v / 100, G = M.gamma(b), [B, K] = split(m), r = run(m, 5.2, 2.4), t = r.q * 7.5; back(g, w, h);
    const D = plane(g, B, m, {...WIN, light: 1});
    pen.line(g, [D.P(0, 0), D.P(b * t, t)], TS, small ? 3 : 5);
    for (let i = 1; i * G <= t + 1e-9; i++) { const p = D.P(b * G * i, G * i); if (i === 4) { pen.line(g, [[D.X(0), p[1]], p], TIME, small ? 1.6 : 2.4, [5, 4]); } pen.dot(g, p[0], p[1], small ? 4 : 7, '#fff'); ring(g, p[0], p[1], small ? 4 : 7, TS, small ? 2 : 3); pen.text(g, `${i}초`, p[0] + (small ? 10 : 15), p[1] + (small ? 4 : 5), small ? 13 : 16, {al: 'left', c: TS, w: 600}); }
    ship(g, ...D.P(b * t, t), small ? 24 : 46, {fire: 1, t: m.t});
    card(g, K.x, K.y, K.w, K.h); const R = min(K.w * .28, K.h * .14), cx = K.x + K.w / 2;
    [[t, TIME, '땅의 시계', .24], [t / G, TS, '우주선의 시계', .74]].forEach(([v, c, n, y]) => { const Y = K.y + K.h * y; pen.text(g, n, cx, Y - R - (small ? 12 : 26), small ? 13 : 17, {halo: 0, w: 600, c}); dial(g, cx, Y, R, v, c); pen.text(g, `${num(v, 1)}초`, cx, Y + R + (small ? 12 : 24), small ? 15 : 22, {halo: 0, c, w: 600}); });
  };
  /* 빛을 보냈다가 되돌려 받아 「지금」을 정한다 */
  const echo = (g, w, h, m) => {
    const {small, s} = m, b = s.v / 100, [B, K] = split(m), r = run(m, 5, 3), A = M.earth(0, -2, b), E = M.earth(2, 0, b), Z = M.earth(0, 2, b), t = mix(A.t, Z.t, r.q), wd = small ? 2.4 : 4; back(g, w, h);
    const D = plane(g, B, m, {x0: -2.6, t0: -3.3, n: 7.2, axes: 1, b, lab: 1}), done = r.q >= .999;
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => {
      const e = min(t, E.t), k = (e - A.t); pen.line(g, [D.P(A.x, A.t), D.P(A.x + k, A.t + k)], LIGHT, wd * 1.1); if (t > E.t) { const q = t - E.t; pen.line(g, [D.P(E.x, E.t), D.P(E.x - q, E.t + q)], LIGHT, wd * 1.1); }
      if (done) { const a = M.earth(-9, 0, b), z = M.earth(9, 0, b); pen.line(g, [D.P(a.x, a.t), D.P(z.x, z.t)], XS, wd * 1.2); const th = Math.atan(b); g.globalAlpha = .9; ring(g, D.X(0), D.Y(0), D.u * 1.15, GAM, small ? 2.4 : 4, -PI / 2, -PI / 2 + th); ring(g, D.X(0), D.Y(0), D.u * 1.15, GAM, small ? 2.4 : 4, 0, -th); g.globalAlpha = 1; }
    });
    const lit = [[A, '−2초'], [Z, '2초']]; lit.forEach(([p, n], i) => { if (t < p.t - 1e-9) return; const q = D.P(p.x, p.t); pen.dot(g, q[0], q[1], small ? 4 : 7, '#fff'); ring(g, q[0], q[1], small ? 4 : 7, TS, small ? 2 : 3); if (small) pen.chip(g, n, q[0] + (i ? -28 : 0), q[1] + (i ? 0 : 17), 13, {c: TS, W: w}); else if (i) pen.chip(g, `받은 때 ${n}`, q[0] - 14, q[1], 15, {al: 'right', c: TS}); else pen.chip(g, `보낸 때 ${n}`, q[0], q[1] + 25, 15, {c: TS}); });
    if (t >= E.t) { const q = D.P(E.x, E.t); pen.box(g, q[0] - (small ? 2 : 4), q[1] - (small ? 8 : 16), small ? 5 : 9, small ? 16 : 32, 2, '#7d8b99'); pen.dot(g, q[0], q[1], small ? 4 : 6, XS); pen.chip(g, '거울', q[0] + (small ? 8 : 14), q[1] + (small ? 1 : 0), small ? 13 : 15, {al: 'left', c: C.soft, W: B.x + B.w}); }
    if (!done) { const q = t < E.t ? D.P(A.x + t - A.t, t) : D.P(E.x - (t - E.t), t); glow(g, q[0], q[1], small ? 4 : 7); ship(g, ...D.P(b * t, t), small ? 24 : 44, {fire: 1, t: m.t}); }
    if (done) { pen.chip(g, small ? '「지금」' : '우주선의 「지금」', small ? B.x + B.w - 30 : D.X(3.1), small ? D.Y(2.55) : D.Y(3.1 * b) - 24, small ? 13 : 16, {c: XST, W: B.x + B.w}); if (!small) pen.chip(g, '같은 각', D.X(1.35), D.Y(-.42) + 6, 15, {c: GAM}); }
    /* 우주선의 시계로 본 한가운데 */
    card(g, K.x, K.y, K.w, K.h); const cx = K.x + K.w / 2, y0 = K.y + K.h * .84, y1 = K.y + K.h * .26, Y = v => mix(y0, y1, (v + 2) / 4), X = K.x + K.w * (small ? .2 : .24); pen.text(g, '우주선의 시계', cx, K.y + K.h * .1, small ? 13 : 17, {halo: 0, w: 600, c: TS}); pen.line(g, [[X, y0], [X, y1]], TS, small ? 3 : 5);
    [[-2, '빛을 보냄', '−2초', C.ink, A.t], [0, '한가운데', '0초', XST, Z.t], [2, '빛을 받음', '2초', C.ink, Z.t]].forEach(([v, n, q, c, on]) => { const y = Y(v), ok = t >= on - 1e-6; pen.dot(g, X, y, small ? 5 : 8, '#fff'); ring(g, X, y, small ? 5 : 8, ok ? v ? TS : XS : '#c5ced6', small ? 2 : 3.4); if (!ok) return; pen.text(g, n, X + (small ? 12 : 24), y - (small ? 9 : 13), small ? 13 : 16, {al: 'left', halo: 0, c}); pen.text(g, q, X + (small ? 12 : 24), y + (small ? 8 : 13), small ? 14 : 20, {al: 'left', halo: 0, c: v ? TS : XST, w: 600}); });
  };
  /* 사건을 두 눈금으로 읽기. mode 1 따라가 읽기, 2 식 */
  const event = (g, w, h, m, o = {}) => {
    const {small, s} = m, b = s.v / 100, G = M.gamma(b), p = M.ship(s.x, s.t, b), [B, K] = split(m), T = M.earth(0, p.t, b), X = M.earth(p.x, 0, b), k = o.still || still ? 9 : m.t % 8.5, wd = small ? 2 : 3.2; back(g, w, h);
    const D = plane(g, B, m, {...WIN, light: 1, b, axes: o.axes ?? 2, grid: o.grid ?? 1}), E = D.P(s.x, s.t);
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => {
      if (o.read) { pen.line(g, [E, D.P(0, s.t)], TIME, wd, [6, 4]); pen.line(g, [E, D.P(s.x, 0)], DIST, wd, [6, 4]); if (k > 1.6 && b > .001) { pen.line(g, [E, D.P(T.x, T.t)], TS, wd * 1.3); pen.line(g, [E, D.P(X.x, X.t)], XS, wd * 1.3); } }
      if (o.gap) { pen.line(g, [D.P(b * s.t, s.t), E], XS, small ? 5 : 9); if (k > 2) pen.line(g, [D.P(s.x, b * s.x), E], TS, small ? 5 : 9); pen.line(g, [D.P(0, s.t), D.P(b * s.t, s.t)], DIST, wd, [5, 4]); if (k > 2) pen.line(g, [D.P(s.x, 0), D.P(s.x, b * s.x)], TIME, wd, [5, 4]); }
    });
    if (b > .001 && o.axes !== 0) { ticks(g, D, m, b, {x: (o.axes ?? 2) > 1, skip: s}); if (!small) { const lf = b > .55, t = 7.85; pen.text(g, '우주선의 시간', D.X(b * t) + (lf ? -10 : 12), D.Y(t), 15, {al: lf ? 'right' : 'left', c: TS, w: 600}); if ((o.axes ?? 2) > 1) { const up = b < .35, v = up ? D.x1 - 1.6 : D.x1 - 110 / D.u; pen.text(g, '우주선의 거리', B.x + B.w - 12, D.Y(b * v) + (up ? -34 : 16), 15, {al: 'right', c: XST, w: 600}); } } }
    if (o.read && k > 1.6 && b > .001) for (const [q, c] of [[T, TS], [X, XS]]) if (q.t > WIN.t0 + .2 && q.x > WIN.x0 + .2 && q.t < D.t1 - .2) pen.dot(g, ...D.P(q.x, q.t), small ? 4.4 : 7, c);
    if (o.read) for (const [q, c] of [[[0, s.t], TIME], [[s.x, 0], DIST]]) pen.dot(g, ...D.P(...q), small ? 3.6 : 6, c);
    if (o.gap) { pen.chip(g, `${trim(b * s.t, 1)}`, (D.X(0) + D.X(b * s.t)) / 2, E[1], small ? 13 : 15, {c: DIST}); if (k > 2) { pen.chip(g, `${trim(b * s.x, 1)}`, E[0], (D.Y(0) + D.Y(b * s.x)) / 2, small ? 13 : 15, {c: TIME}); pen.chip(g, `${trim(s.t - b * s.x, 1)}`, E[0], (D.Y(b * s.x) + E[1]) / 2, small ? 13 : 16, {c: TS}); } pen.text(g, `${trim(s.x - b * s.t, 1)}`, (D.X(b * s.t) + E[0]) / 2, E[1] + (small ? 13 : 20), small ? 13 : 16, {c: XST, w: 600}); }
    if (o.aim) { const q = D.P(b * s.t, s.t); pen.line(g, [q, E], XS, wd * 1.3, [6, 4]); ship(g, q[0], q[1], small ? 24 : 44, {fire: 1, t: m.t}); }
    if (!o.knob) star(g, E, small);
    if (o.gap) {
      card(g, K.x, K.y, K.w, K.h);
      const a = trim(s.x - b * s.t, 1), c = trim(s.t - b * s.x, 1), v = trim(b, 1);
      lines(g, K, m, [['선까지의 가로 거리', .09, [13, 16], C.soft], [`${trim(s.x)} − ${v} × ${trim(s.t)} = ${a}`, .19, [13, 18]], [`× ${trim(G, 2)}`, .29, [14, 18], GAM, 1], [`${trim(p.x, 2)}광초`, .41, [19, 30], XST, 1], ...(k > 2 ? [['줄까지의 세로 시간', .57, [13, 16], C.soft], [`${trim(s.t)} − ${v} × ${trim(s.x)} = ${c}`, .67, [13, 18]], [`× ${trim(G, 2)}`, .77, [14, 18], GAM, 1], [`${trim(p.t, 2)}초`, .89, [19, 30], TS, 1]] : [])]);
      pen.line(g, [[K.x + 14, K.y + K.h * .495], [K.x + K.w - 14, K.y + K.h * .495]], C.line, 1.4);
    } else readout(g, K, m, s, {ship: o.ship ?? (o.read ? k > 1.6 : 0)});
    return {D, E};
  };
  /* 멈춘 사람의 선은 어느 것 */
  const which = (g, w, h, m, show) => {
    const {small} = m, Q = area(m), W = min(Q.w, Q.h * 1.35), B = {x: Q.x + (Q.w - W) / 2, y: Q.y, w: W, h: Q.h}; back(g, w, h);
    const D = plane(g, B, m, {x0: -1.2, t0: -1, n: 8, light: 1}), wd = small ? 3.4 : 6;
    [[[2.5, 0], [2.5, 6.3], '가', SAME], [[0, 0], [3.6, 6], '나', TS], [[0, 3], [7.4, 3], '다', GAM]].forEach(([a, z, n, c], i) => { const on = !show || !i; g.save(); g.globalAlpha = on ? 1 : .35; pen.line(g, [D.P(...a), D.P(...z)], show ? c : GREY, wd); g.restore(); const q = D.P(...z); pen.dot(g, q[0], q[1], small ? 11 : 18, '#fff'); ring(g, q[0], q[1], small ? 11 : 18, show ? c : GREY, 2); pen.text(g, n, q[0], q[1] + 1, small ? 14 : 19, {halo: 0, w: 600}); });
    if (show) { const t = still ? 3 : m.t * 1.2 % 6; earth(g, ...D.P(2.5, t), small ? 9 : 17); pen.chip(g, '언제나 2.5광초 자리에', D.X(2.5) + (small ? 14 : 26), D.Y(4.6), small ? 13 : 16, {al: 'left', c: SAME, W: w}); }
  };

  const spd = x => (abs(x) < .5 ? '멈춤' : `빛의 ${num(x)}%`), sh = s => M.ship(s.x, s.t, s.v / 100), v2 = x => trim(x, 2), gs = s => tint(GAM, trim(M.gamma(s.v / 100), 2)), vs = s => tint(VEL, trim(s.v / 100, 1));
  const chart = {
    k: '도표', nick: '시공간 도표',
    s: {v: 60, x: 5, t: 7}, b: {v: 60, x: 5, t: 7}, act: 'v', cols: '1fr 1fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', u: '', min: 0, max: 90, step: 10, x0: 0, c: VEL, fmt: spd},
      x: {i: 1, at: [0, 1], n: '땅에서 잰 거리', u: '광초', d: 1, fmt: x => trim(x), min: 0, max: 8, step: .5, x0: 0, c: DIST},
      t: {i: 1, at: [1, 1], n: '땅에서 잰 시간', u: '초', d: 1, fmt: x => trim(x), min: 0, max: 8, step: .5, x0: 0, c: TIME},
      g: {at: [1, 0], n: '늘이는 배수 γ', u: '배', d: 2, fmt: v2, c: GAM, f: s => M.gamma(s.v / 100), lo: () => 0, e: s => `1 ÷ √(1 − ${trim(s.v / 100, 1)}²)`},
      T: {at: [2, 0], n: '우주선에서 잰 시간', u: '초', d: 2, fmt: v2, c: TS, f: s => sh(s).t, e: s => `${gs(s)} × (${tint(TIME, trim(s.t))} − ${vs(s)} × ${tint(DIST, trim(s.x))})`},
      X: {at: [2, 1], n: '우주선에서 잰 거리', u: '광초', d: 2, fmt: v2, c: XS, t: XST, f: s => sh(s).x, e: s => `${gs(s)} × (${tint(DIST, trim(s.x))} − ${vs(s)} × ${tint(TIME, trim(s.t))})`},
    },
    l: [['v', 'g', '빠를수록 커요'], ['g', 'T'], ['g', 'X'], ['x', 'T'], ['x', 'X'], ['t', 'T'], ['t', 'X']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '우주선에 탄 사람은 폭죽이<br>언제 어디서 터졌다고 할까요?', p: '지구를 스쳐 지난 우주선이 빛의 60%로 날아가요. 5초 뒤, 3광초 떨어진 곳에서 폭죽이 터졌어요. 1광초는 빛이 1초 동안 가는 거리예요.',
        s: {v: 60, x: 3, t: 5}, b: {v: 60, x: 3, t: 5}, show: [], fix: 1, ui: {trip: 1, wait: 1}, ask: ['5초에, 3광초 앞', '5초에, 바로 옆', '4초에, 바로 옆'],
        a: {h: '「4초에, 바로 옆에서<br>터졌어요」라고 해요', show: [], ui: {trip: 1}, p: ['그것은 땅에서 잰 값이에요. 우주선은 5초 동안 3광초를 갔으니 폭죽 바로 옆이에요. 우주선의 시계는 느리게 가서 4초예요.', '바로 옆인 것은 맞아요. 우주선의 시계는 느리게 가서 4초를 가리켜요. 같은 일인데 시간도 거리도 달라요.', '맞아요. 우주선은 폭죽 바로 옆을 지나고, 우주선의 시계는 느리게 가서 4초예요. 같은 일인데 시간도 거리도 달라요.']},
        go: '한눈에 보려면?',
      },
      {
        k: '사진 쌓기', h: '1초마다 찍은 사진을<br>위로 쌓으면 도표가 돼요', p: '가로는 거리, 위로 갈수록 나중이에요. 가만히 있는 지구는 곧은 세로선, 날아가는 우주선은 기운 선이 돼요. 빛은 1초에 1광초를 가니 45° 선이에요. 이것이 <b>시공간 도표</b>예요.',
        s: {v: 60, x: 5, t: 7}, show: [], lit: ['v'], fix: 1, ui: {pile: 1},
      },
      {
        k: '시간 축', h: '우주선이 지나간 선이<br>우주선의 시간 축이에요', p: '우주선에 탄 사람에게 자기 자리는 언제나 0이에요. 그래서 기운 선 위에 우주선의 시계로 1초마다 눈금을 찍어요. 우주선의 4초는 땅의 5초라서 눈금이 1.25배로 벌어져요.',
        s: {v: 60, x: 5, t: 7}, show: ['g'], lit: ['v', 'g'], fix: 1, ui: {own: 1},
      },
      {
        k: '지금 줄', h: '우주선의 「지금」은<br>똑같이 기운 줄이에요', p: '2초 전에 보낸 빛이 2초 뒤에 돌아왔다면, 빛은 한가운데인 0초에 거울에 닿은 거예요. 그 자리와 우주선을 이은 줄이 우주선의 「지금」이에요. 두 축은 빛의 선 쪽으로 같은 각만큼 기울어요.',
        s: {v: 60, x: 5, t: 7}, show: ['g'], lit: ['v'], fix: 1, ui: {echo: 1},
      },
      {
        k: '두 눈금', h: '폭죽 하나를<br>두 눈금으로 읽어요', p: '땅의 눈금은 곧은 줄을 따라, 우주선의 눈금은 기운 줄을 따라 읽어요. 땅에서 5광초, 7초인 폭죽이 우주선에서는 1광초, 5초예요.',
        s: {v: 60, x: 5, t: 7}, show: ['g', 'T', 'X'], lit: ['x', 't', 'T', 'X'], fix: 1, ui: {read: 1},
      },
      {
        k: '계산', h: '축에서 떨어진 만큼을<br>1.25배 하면 돼요', p: '우주선은 7초 동안 4.2광초를 갔으니 폭죽까지 0.8광초 남아요. 「지금」 줄은 5광초 앞에서 3초 올라와 있으니 4초 남아요. 두 값에 γ를 곱해요. 이것이 <b>로런츠 변환</b>이에요.',
        s: {v: 60, x: 5, t: 7}, fix: 1, ui: {gap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = sh(s); return s.v < .5 ? '멈춰 있으면<br>두 눈금이 똑같아요' : `우주선에서는 ${v2(p.t)}초에<br>${v2(p.x)}광초 자리예요`; }, p: '폭죽을 끌어 옮기고 속력을 바꿔 보세요. 빛보다 훨씬 느리면 두 눈금이 겹쳐서 t′ = t, x′ = x − vt가 돼요. 식은 <b>t′ = γ(t − vx/c²)</b>, <b>x′ = γ(x − vt)</b>예요.',
        s: {v: 40, x: 5, t: 7}, b: {v: 60, x: 5, t: 7}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '우주선 바로 옆에서<br>폭죽이 터지게 하세요', p: '폭죽은 땅에서 재어 4광초 떨어진 곳에서 5초에 터져요. 우주선에서 잰 거리가 0이 되는 속력을 찾아보세요.',
            s: {v: 30, x: 4, t: 5}, b: {v: 30, x: 4, t: 5}, show: [], fix: ['x', 't'], ui: {aim: 1}, btn: '확인하기', after: {aim: 0, read: 1, all: 1},
            ok: m => m.s.v === 80, yes: '맞았어요. 빛의 80%예요', yp: '5초에 4광초를 가려면 4 ÷ 5 = 0.8이에요. 이때 우주선의 시계는 5 × 0.6 = 3초를 가리켜요.',
            no: ({s}) => `폭죽이 터질 때 우주선은 ${trim(s.v / 100 * 5, 1)}광초 자리에 있어요. ${s.v < 80 ? '더 빨라야 해요.' : '너무 빨라요.'}`,
          },
          {
            h: '빛의 80%로 나는 우주선에서<br>이 폭죽은 몇 초에 터졌을까요?', p: '땅에서 재면 5광초 떨어진 곳에서 4초에 터졌어요. γ는 1.67이에요.',
            s: {v: 80, x: 5, t: 4}, b: {v: 80, x: 5, t: 4}, show: ['g'], fix: 1, ui: {plain: 1}, after: {plain: 0, read: 1, all: 1}, ask: ['0초', '4초', '약 6.7초'], ok: 0,
            yes: '맞았어요. 0초예요', yp: '1.67 × (4 − 0.8 × 5) = 0초예요. 땅에서는 4초 뒤의 일인데, 우주선에서는 지구를 스쳐 지나던 바로 그 순간의 일이에요.',
            why: ['', '땅에서 잰 시간이에요. 「지금」 줄이 5광초 앞에서 얼마나 올라와 있는지 빼 보세요.', '1.67 × 4예요. 거리 때문에 빼는 몫 0.8 × 5를 잊었어요.'],
          },
          {
            h: '제자리에 가만히 있는 것은<br>어느 선일까요?', p: '도표의 가로는 거리, 세로는 시간이에요. 선 위의 점은 그때 있던 자리예요.',
            s: {v: 60, x: 5, t: 7}, b: {v: 60, x: 5, t: 7}, show: [], lit: [], keep: 1, fix: 1, ui: {which: 1}, after: {which: 2}, ask: ['가: 세로선', '나: 기운 선', '다: 가로선'], ok: 0,
            yes: '맞았어요. 세로선이에요', yp: '시간이 흘러도 거리가 그대로니 세로로 곧게 올라가요. 위로 날아간다는 뜻이 아니에요. 가로선은 한순간에 모든 곳에 있다는 뜻이라 아무도 그릴 수 없어요.',
            why: ['', '시간이 갈수록 거리가 늘어나요. 오른쪽으로 움직이는 것의 선이에요.', '3초라는 한순간에 0광초부터 7광초까지 모두 있어야 해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const B = split(m)[0], u = B.h / WIN.n; return [{id: 'e', x: B.x + (m.s.x - WIN.x0) * u, y: B.y + B.h - (m.s.t - WIN.t0) * u, r: 34}]; },
    pull(m, id, x, y) { const B = split(m)[0], u = B.h / WIN.n, r = v => clamp(round(v * 2) / 2, 0, 8), a = r((x - B.x) / u + WIN.x0), b = r((B.y + B.h - y) / u + WIN.t0); m.set({x: a, t: b}, abs(a - m.s.x) > abs(b - m.s.t) ? 'x' : b !== m.s.t ? 't' : m.act); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.trip) trip(g, w, h, m, {wait: ui.wait});
      else if (ui.pile) pile(g, w, h, m);
      else if (ui.own) own(g, w, h, m);
      else if (ui.echo) echo(g, w, h, m);
      else if (ui.which) which(g, w, h, m, ui.which === 2);
      else if (ui.gap) event(g, w, h, m, {gap: 1, grid: .5});
      else if (ui.plain) event(g, w, h, m, {axes: 0, grid: 0, ship: 0, still: 1});
      else if (ui.aim) event(g, w, h, m, {axes: 1, grid: 0, ship: 0, still: 1, aim: 1});
      else {
        event(g, w, h, m, {read: 1, still: ui.free || ui.all, ship: ui.free || ui.all ? 1 : undefined, knob: ui.k});
        for (const k of chart.knobs(m)) { burst(g, k.x, k.y, m.small ? 15 : 26); pen.dot(g, k.x, k.y, m.small ? 8 : 12, '#fff'); ring(g, k.x, k.y, m.small ? 8 : 12, GAM, m.hot === k.id || m.hold === k.id ? 5 : 3); }
      }
    },
  };
  /* ══ 2. 간격 ══ */
  /* 큰 네모에서 작은 네모를 뺀 넓이 */
  const squares = (g, x, y, K, tt, xx, m, o = {}) => {
    const {small} = m, a = abs(tt), b = abs(xx), S = a * a - b * b, big = max(a, b) * K, lit = min(a, b) * K, plus = S >= 0, c = abs(S) < 1e-9 ? LIGHTT : plus ? SAME : GAM, px = small ? 13 : 16;
    pen.box(g, x, y - big, big, big, 3, plus ? 'rgba(46,138,87,.2)' : 'rgba(200,60,50,.16)', c, small ? 1.6 : 2.4);
    if (lit > .5) { pen.box(g, x + big - lit, y - big, lit, lit, 2, '#fff', plus ? XS : TS, small ? 1.6 : 2.4); g.save(); g.beginPath(); g.rect(x + big - lit, y - big, lit, lit); g.clip(); for (let i = -big; i < big * 2; i += small ? 7 : 11) pen.line(g, [[x + big - lit + i, y - big], [x + big - lit + i - lit, y - big + lit]], plus ? 'rgba(225,110,30,.4)' : 'rgba(150,60,150,.35)', 1.4); g.restore(); }
    if (lit > (small ? 26 : 44)) pen.text(g, trim((lit / K) ** 2, 1), x + big - lit / 2, y - big + lit / 2, px, {c: plus ? XST : TS, w: 600});
    const free = big - lit; if (free > (small ? 18 : 30)) pen.text(g, trim(S, 1), x + big / 2, lit > .5 ? y - free / 2 : y - big / 2, small ? 17 : 28, {c: abs(S) < 1e-9 ? LIGHTT : plus ? '#1f6b43' : GAM, w: 600});
    if (o.side !== 0) pen.text(g, `${plus ? '시간' : '거리'} ${trim(max(a, b), 2)}`, x + big / 2, y + (small ? 10 : 17), px, {c: plus ? TS : XST, w: 600, halo: 0});
    return big;
  };
  const who = [['땅', 0], ['빛의 60%', .6], ['빛의 80%', .8]];
  const three = (g, w, h, m, show) => {
    const {small} = m, B = area(m), gap = small ? 5 : 14, W = (B.w - gap * 2) / 3; back(g, w, h);
    who.forEach(([n, b], i) => {
      const x = B.x + i * (W + gap), cx = x + W / 2, p = M.ship(3, 5, b), Y = k => B.y + B.h * k; card(g, x, B.y, W, B.h, small ? 9 : 12);
      if (i) ship(g, cx, Y(.13), small ? 44 : 84, {fire: 1, t: m.t}); else earth(g, cx, Y(.13), small ? 14 : 27);
      pen.text(g, i ? `${n} 우주선`.replace(small ? ' 우주선' : '', '') : '땅', cx, Y(.27), small ? 13 : 18, {halo: 0, w: 600});
      pen.text(g, '시간', cx, Y(.37), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, `${trim(p.t, 2)}초`, cx, Y(.46), small ? 17 : 26, {halo: 0, c: i ? TS : TIME, w: 600});
      pen.text(g, '거리', cx, Y(.57), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, `${trim(abs(p.x), 2)}광초`, cx, Y(.66), small ? 17 : 26, {halo: 0, c: i ? XST : DIST, w: 600});
      pen.line(g, [[x + 12, Y(.735)], [x + W - 12, Y(.735)]], C.line, 1.4);
      if (show) { pen.text(g, `${trim(p.t ** 2, 1)} − ${trim(p.x ** 2, 1)}`, cx, Y(.8), small ? 14 : 19, {halo: 0}); pen.text(g, '16', cx, Y(.905), small ? 22 : 34, {halo: 0, c: SAME, w: 600}); } else pen.text(g, '?', cx, Y(.86), small ? 24 : 38, {halo: 0, c: C.mute, w: 600});
    });
  };
  /* 속력을 바꾸는 동안 넓이가 그대로 */
  const areaSame = (g, w, h, m) => {
    const {small} = m, Q = area(m), gap = small ? 5 : 12, L = {x: Q.x, y: Q.y, w: Q.w * .5 - gap / 2, h: Q.h}, R = {x: Q.x + Q.w * .5 + gap / 2, y: Q.y, w: Q.w * .5 - gap / 2, h: Q.h}, b = still ? .8 : .45 - .45 * cos(m.t * .75), p = M.ship(3, 5, b), px = small ? 13 : 16; back(g, w, h);
    card(g, L.x, L.y, L.w, L.h); card(g, R.x, R.y, R.w, R.h);
    const top = small ? 26 : 52, K = min((L.w - (small ? 20 : 60)) / 5.4, (L.h - top - (small ? 24 : 46)) / 5.4), y = L.y + L.h - (small ? 22 : 40); pen.text(g, `빛의 ${num(b * 100)}%`, L.x + L.w / 2, L.y + (small ? 14 : 27), small ? 14 : 19, {halo: 0, c: VEL, w: 600});
    squares(g, L.x + (L.w - max(abs(p.t), 0) * K) / 2, y, K, p.t, p.x, m);
    /* 속력에 따른 세 값 */
    const x0 = R.x + (small ? 10 : 34), x1 = R.x + R.w - (small ? 10 : 30), y0 = R.y + R.h - (small ? 24 : 46), y1 = R.y + (small ? 24 : 44), X = v => mix(x0, x1, v / .9), Y = v => mix(y0, y1, v / 30), T = [], D = [], N = [];
    for (let i = 0; i <= 45; i++) { const q = M.ship(3, 5, i / 50); T.push([X(i / 50), Y(q.t ** 2)]); D.push([X(i / 50), Y(q.x ** 2)]); N.push([X(i / 50), Y(16)]); }
    pen.line(g, [[x0, y1], [x0, y0], [x1, y0]], C.ink, small ? 1.4 : 2); pen.line(g, T, TS, small ? 2 : 3); pen.line(g, D, XS, small ? 2 : 3); pen.line(g, N, SAME, small ? 4 : 7);
    for (const [v, c] of [[p.t ** 2, TS], [p.x ** 2, XS], [16, SAME]]) pen.dot(g, X(b), Y(v), small ? 4.4 : 7, c);
    pen.text(g, '시간²', X(.1), Y(25) - (small ? 5 : 14), px, {al: 'left', c: TS, w: 600}); pen.text(g, '거리²', X(.12), Y(9) + (small ? 4 : 2), px, {al: 'left', c: XST, w: 600}); pen.text(g, '뺀 값 16', X(.52), Y(16) - (small ? 11 : 18), px, {c: '#1f6b43', w: 600}); pen.text(g, small ? '우주선의 속력' : '우주선의 속력 (0에서 빛의 90%까지)', (x0 + x1) / 2, y0 + (small ? 12 : 22), px - 1 + (small ? 1 : 0), {halo: 0, c: VEL});
  };
  const flipShip = (g, x, y, L, o, left) => { if (!left) return ship(g, x, y, L, o); g.save(); g.translate(x, y); g.scale(-1, 1); ship(g, 0, 0, L, o); g.restore(); };
  const full = (g, B, m, n, t0, o) => plane(g, B, m, {x0: -B.w / (B.h / n) / 2, t0, n, ...o});
  /* 여러 우주선의 시계가 4초를 가리킨 자리 */
  const curve = (g, w, h, m) => {
    const {small} = m, B = area(m), r = run(m, 6, 3), t = r.q * 7.2; back(g, w, h);
    const D = full(g, B, m, 8.6, -.8, {light: 2});
    clip(g, B.x, B.y, B.w, B.h, 12, () => { const P = []; for (let i = -40; i <= 40; i++) { const a = i / 40 * 1.35, x = 4 * sinh(a), y = 4 * cosh(a); if (y <= t) P.push(D.P(x, y)); } if (P.length > 1) { pen.line(g, P, 'rgba(46,138,87,.22)', small ? 9 : 16); pen.line(g, P, SAME, small ? 2.6 : 4.4); } });
    for (const b of [-.8, -.6, -.3, 0, .3, .6, .8]) { const G = M.gamma(b), T = min(t, 4 * G), q = D.P(b * T, T), hit = t >= 4 * G - 1e-9, L = small ? 22 : 44; pen.line(g, [D.P(0, 0), q], TS, small ? 1.6 : 2.6); if (!hit) flipShip(g, q[0], q[1], L, {fire: b, t: m.t}, b < 0); else { pen.dot(g, q[0], q[1], small ? 4.5 : 8, '#fff'); ring(g, q[0], q[1], small ? 4.5 : 8, TS, small ? 2 : 3.4); if (!small || b === 0 || abs(b) === .6) pen.chip(g, '4초', q[0], q[1] - (small ? 16 : 25), small ? 13 : 15, {c: TS}); } }
    if (!small) for (const b of [-.8, -.6, .6, .8]) { const fast = abs(b) > .7, y = fast ? 5.1 : 3.4, q = D.P(b * y, y); pen.text(g, `${num(abs(b) * 100)}%`, q[0] + (b > 0 ? 1 : -1) * (fast ? 25 : -25), q[1] + 4, 15, {c: VEL, w: 600}); }
    if (t < 4) pen.chip(g, '우주선 일곱 대가 함께 출발', B.x + B.w / 2, B.y + (small ? 34 : 60), small ? 13 : 16, {c: TS});
  };
  /* 빛이 닿는 곳과 닿지 않는 곳 */
  const zones = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 17; back(g, w, h);
    const D = full(g, B, m, 8.2, -1, {light: 2, zone: (X, Y) => { pen.area(g, [[X(0), Y(0)], [X(-20), Y(20)], [X(20), Y(20)]], 'rgba(46,138,87,.14)'); for (const s of [1, -1]) pen.area(g, [[X(0), Y(0)], [X(20 * s), Y(20)], [X(20 * s), Y(-20)]], 'rgba(200,60,50,.1)'); }});
    const k = still ? 1 : clamp((m.t % 7) / 4, 0, 1);
    pen.dot(g, ...D.P(0, 0), small ? 4 : 7, C.ink);
    for (const [x, t, c, n, al] of [[2, 5, '#1f6b43', '5² − 2² = 21', 'left'], [4, 4, LIGHTT, '4² − 4² = 0', 'left'], [5, 2, GAM, '2² − 5² = −21', 'left']]) { const p = D.P(x, t); if (c !== GAM) glow(g, ...D.P(x * k, x * k), small ? 3 : 5); burst(g, p[0], p[1], small ? 9 : 17); if (small && t === 2) pen.chip(g, n, p[0], p[1] + 19, 13, {c, W: B.x + B.w}); else pen.chip(g, n, p[0] + (small ? 14 : 24), p[1] + (small ? (t === 5 ? -8 : 7) : 0), small ? 13 : 16, {al, c, W: B.x + B.w}); }
    pen.chip(g, small ? '빛이 닿는 곳' : '빛이 닿는 곳: 시간이 이겨요', D.X(-.2), D.Y(6.3), px, {al: 'right', c: '#1f6b43', W: w}); pen.chip(g, small ? '빛도 못 닿는 곳' : '빛도 못 닿는 곳: 거리가 이겨요', D.X(small ? -7.4 : -2.4), D.Y(1.4), px, {al: small ? 'left' : 'right', c: GAM, W: w});
  };
  /* 속력을 올리면 「지금」 줄이 폭죽을 넘어가는가 */
  const order = (g, w, h, m) => {
    const {small} = m, Q = area(m), gap = small ? 5 : 14, W = (Q.w - gap) / 2, r = run(m, 5, 2.4), b = r.q * .8, px = small ? 13 : 16; back(g, w, h);
    [[5, 3, '빛도 못 닿는 짝'], [3, 5, '빛이 닿는 짝']].forEach(([x, t, n], i) => {
      const B = {x: Q.x + i * (W + gap), y: Q.y, w: W, h: Q.h}, n0 = 7.9, D = plane(g, B, m, {x0: small ? -.7 : -1, t0: -1.7, n: n0, light: 1, lab: small ? 0 : 1}), y = b * x, tp = M.ship(x, t, b).t, c = tp < -1e-9 ? GAM : TS;
      clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => { const a = M.earth(-9, 0, b), z = M.earth(14, 0, b); pen.line(g, [D.P(a.x, a.t), D.P(z.x, z.t)], XS, small ? 2.6 : 4.4); if (abs(t - y) > .02) pen.line(g, [D.P(x, y), D.P(x, t)], c, small ? 5 : 9); });
      burst(g, ...D.P(x, t), small ? 10 : 18); pen.dot(g, ...D.P(0, 0), small ? 4 : 7, C.ink);
      pen.chip(g, n, B.x + B.w / 2 + (small ? 14 : 20), B.y + (small ? 12 : 22), px, {c: i ? '#1f6b43' : GAM, W: B.x + B.w}); pen.chip(g, `${small ? '' : '빛의 '}${num(b * 100)}% 우주선: ${trim(tp, 2)}초`, B.x + B.w / 2 + (small ? 4 : 10), B.y + B.h - (small ? 13 : 26), small ? 13 : 19, {c});
    });
  };
  /* 우주선의 눈금으로 다시 그린 도표에서 쌍곡선을 따라 움직인다 */
  const hyp = (S, a) => S > 1e-9 ? [sqrt(S) * sinh(a), sqrt(S) * cosh(a)] : S < -1e-9 ? [sqrt(-S) * cosh(a), sqrt(-S) * sinh(a)] : [a * 6, a * 6];
  const slideBox = (m, s) => { const [B, K] = split(m, 2, 1.2); let hi = 6.5, lo = -1, le = -3, ri = 5; for (let v = 0; v <= .9; v += .1) { const p = M.ship(s.x, s.t, v); hi = max(hi, p.t + 1); lo = min(lo, p.t - 1); le = min(le, p.x - 1); ri = max(ri, p.x + 1.4); } const n = max(hi - lo, (ri - le) * B.h / B.w), u = B.h / n, x0 = le - (B.w / u - (ri - le)) / 2; return {B, K, n, u, x0, t0: lo}; };
  const slide = (g, w, h, m, o = {}) => {
    const {small, s} = m, b = s.v / 100, p = M.ship(s.x, s.t, b), S = M.interval(s.x, s.t), F = slideBox(m, s), {B, K} = F; back(g, w, h);
    const D = plane(g, B, m, {x0: F.x0, t0: F.t0, n: F.n, light: 2, own: 1});
    clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => { const P = []; for (let i = -60; i <= 60; i++) P.push(D.P(...hyp(S, i / 20))); pen.line(g, P, 'rgba(46,138,87,.22)', small ? 8 : 14); pen.line(g, P, SAME, small ? 2.4 : 4); });
    const q = D.P(s.x, s.t), e = D.P(p.x, p.t); if (b > .001) { pen.dot(g, q[0], q[1], small ? 4 : 7, '#fff'); ring(g, q[0], q[1], small ? 4 : 7, GREY, small ? 1.6 : 2.4); if (!small) pen.text(g, '땅에서 잰 자리', min(q[0] + 13, B.x + B.w - 108), q[1] + 20, 15, {al: 'left', c: C.soft}); }
    burst(g, e[0], e[1], small ? 13 : 24); if (o.knob) { pen.dot(g, e[0], e[1], small ? 8 : 12, '#fff'); ring(g, e[0], e[1], small ? 8 : 12, GAM, m.hot || m.hold ? 5 : 3); }
    card(g, K.x, K.y, K.w, K.h, small ? 9 : 12); const mx = max(abs(p.t), abs(p.x), .5), k = min((K.w - (small ? 18 : 60)) / mx, (K.h - (small ? 62 : 120)) / mx, (small ? 24 : 56)), big = mx * k, cy = K.y + (small ? 28 : 58) + (K.h - (small ? 62 : 120)) / 2 + big / 2;
    pen.text(g, small ? '시간² − 거리²' : '우주선의 시간² − 거리²', K.x + K.w / 2, K.y + (small ? 14 : 28), small ? 13 : 17, {halo: 0, w: 600}); squares(g, K.x + (K.w - big) / 2, cy, k, p.t, p.x, m);
    pen.text(g, `= ${trim(S, 2)}`, K.x + K.w / 2, K.y + K.h - (small ? 13 : 26), small ? 17 : 26, {halo: 0, w: 600, c: abs(S) < 1e-9 ? LIGHTT : S > 0 ? '#1f6b43' : GAM});
  };
  const pairs = [[5, 2, '가'], [4, 4, '나'], [2, 5, '다']];
  const pick = (g, w, h, m, show) => {
    const {small} = m, Q = area(m), W = min(Q.w, Q.h * 1.3), B = {x: Q.x + (Q.w - W) / 2, y: Q.y, w: W, h: Q.h}; back(g, w, h);
    const D = plane(g, B, m, {x0: -1.2, t0: -1, n: 7.8, light: show ? 1 : 0}), b = .8;
    if (show) clip(g, B.x, B.y, B.w, B.h, 12, () => { const z = M.earth(12, 0, b); pen.line(g, [D.P(0, 0), D.P(z.x, z.t)], XS, small ? 2.6 : 4.4); });
    pen.dot(g, ...D.P(0, 0), small ? 4 : 7, C.ink);
    pairs.forEach(([x, t, n], i) => { const p = D.P(x, t); burst(g, p[0], p[1], small ? 10 : 18); pen.chip(g, show ? `${n}: ${trim(M.ship(x, t, b).t, 2)}초` : n, p[0] + (small ? 13 : 26), p[1], small ? 14 : 18, {al: 'left', c: show && !i ? GAM : C.ink, W: B.x + B.w}); });
    if (show) pen.chip(g, small ? '80%의 「지금」' : '빛의 80%로 나는 우주선의 「지금」', D.X(small ? 1.9 : 3.4), D.Y(small ? .7 : .75), small ? 13 : 15, {al: 'left', c: XST, W: B.x + B.w});
  };
  /* 두 폭죽을 모두 지나온 시계 */
  const clock = (g, w, h, m, show) => {
    const {small, s} = m, [B, K] = split(m), T = M.own(s.x, s.t); back(g, w, h);
    const D = plane(g, B, m, {x0: -1.2, t0: -1, n: 7.4, light: 1}), e = D.P(s.x, s.t), k = still ? .6 : m.t % 4 / 4;
    if (show) clip(g, B.x, B.y, B.w, B.h, small ? 9 : 12, () => { const P = []; for (let i = -30; i <= 30; i++) P.push(D.P(...hyp(16, i / 20))); pen.line(g, P, SAME, small ? 2.4 : 4); });
    pen.line(g, [[D.X(0), e[1]], e], TIME, small ? 1.6 : 2.4, [5, 4]); pen.line(g, [D.P(0, 0), e], s.x > s.t ? GREY : TS, small ? 3 : 5); burst(g, ...D.P(0, 0), small ? 9 : 16); burst(g, e[0], e[1], small ? 9 : 16); if (s.x < s.t) ship(g, ...D.P(s.x * k, s.t * k), small ? 24 : 44, {fire: 1, t: m.t});
    card(g, K.x, K.y, K.w, K.h, small ? 9 : 12); const cx = K.x + K.w / 2, R = min(K.w * .3, K.h * .2); pen.text(g, '우주선의 시계', cx, K.y + K.h * .13, small ? 13 : 17, {halo: 0, w: 600, c: TS}); dial(g, cx, K.y + K.h * .46, R, show ? T : 0, TS); pen.text(g, show ? `${trim(T, 2)}초` : '?', cx, K.y + K.h * .82, small ? 20 : 30, {halo: 0, w: 600, c: TS});
  };
  /* 갔다가 돌아온 여행자 */
  const twins = (g, w, h, m, show) => {
    const {small} = m, [B, K] = split(m), r = show ? run(m, 4.5, 2.4) : {q: still ? .3 : m.t % 6 / 6}, t = r.q * 10, x = t < 5 ? .6 * t : .6 * (10 - t), wd = small ? 3 : 5; back(g, w, h);
    const D = plane(g, B, m, {x0: -1.6, t0: -.8, n: 12.6, lab: 0});
    pen.text(g, small ? '시간(년)' : '시간 (년)', D.X(0) + (small ? 5 : 9), B.y + (small ? 11 : 17), small ? 13 : 15, {al: 'left', w: 600, c: TIME}); pen.text(g, small ? '거리(광년)' : '거리 (광년)', B.x + B.w - (small ? 4 : 10), D.Y(0) - (small ? 9 : 14), small ? 13 : 15, {al: 'right', w: 600, c: DIST});
    pen.line(g, [D.P(0, 0), D.P(0, 10)], TIME, wd); pen.line(g, [D.P(0, 0), D.P(3, 5), D.P(0, 10)], TS, wd);
    if (show) for (let i = 0; i <= 10; i++) { if (i <= t + 1e-9) pen.dot(g, ...D.P(0, i), small ? 3.6 : 6, TIME); const a = i * 1.25; if (a <= t + 1e-9 && i <= 8) { const q = D.P(a < 5 ? .6 * a : .6 * (10 - a), a); pen.dot(g, q[0], q[1], small ? 3.6 : 6, '#fff'); ring(g, q[0], q[1], small ? 3.6 : 6, TS, small ? 1.8 : 2.8); if (i && (!small || i % 2 === 0)) pen.text(g, `${i}`, q[0] + (small ? 9 : 15), q[1], small ? 13 : 15, {c: TS, w: 600}); } }
    earth(g, D.X(0), D.Y(t), small ? 8 : 14); flipShip(g, ...D.P(x, t), small ? 24 : 44, {fire: 1, t: m.t}, t > 5);
    card(g, K.x, K.y, K.w, K.h, small ? 9 : 12); const cx = K.x + K.w / 2; [['지구의 쌍둥이', '10년', TIME, .14], ['다녀온 쌍둥이', show ? '8년' : '?', TS, .6]].forEach(([n, v, c, y]) => { pen.text(g, n, cx, K.y + K.h * y, small ? 13 : 17, {halo: 0, w: 600, c}); pen.text(g, v, cx, K.y + K.h * (y + .17), small ? 24 : 38, {halo: 0, w: 600, c}); });
  };

  const par = x => (x < -.004 ? `(${trim(x, 2)})` : trim(x, 2));
  const span = {
    k: '간격', nick: '모두에게 같은 간격',
    s: {v: 60, x: 3, t: 5}, b: {v: 60, x: 3, t: 5}, act: 'v', cols: '1fr 1fr 1fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', u: '', min: 0, max: 90, step: 10, x0: 0, c: VEL, fmt: spd},
      t: {i: 1, at: [0, 1], n: '땅에서 잰 시간', u: '초', d: 1, fmt: x => trim(x), min: 0, max: 6, step: .5, x0: 0, c: TIME},
      x: {i: 1, at: [1, 1], n: '땅에서 잰 거리', u: '광초', d: 1, fmt: x => trim(x), min: 0, max: 6, step: .5, x0: 0, c: DIST},
      T: {at: [2, 0], n: '우주선에서 잰 시간', u: '초', d: 2, fmt: v2, c: TS, f: s => sh(s).t, e: s => `${gs(s)} × (${tint(TIME, trim(s.t))} − ${vs(s)} × ${tint(DIST, trim(s.x))})`},
      X: {at: [2, 1], n: '우주선에서 잰 거리', u: '광초', d: 2, fmt: v2, c: XS, t: XST, f: s => sh(s).x, e: s => `${gs(s)} × (${tint(DIST, trim(s.x))} − ${vs(s)} × ${tint(TIME, trim(s.t))})`},
      S: {at: [3, .5], n: '시간² − 거리²', u: '', d: 2, fmt: v2, c: SAME, lo: () => -40, hi: () => 40, f: s => M.interval(s.x, s.t), e: s => { const p = sh(s); return `${tint(TS, par(p.t))}² − ${tint(XST, par(p.x))}²`; }},
    },
    l: [['v', 'T', '속력에 따라 달라져요'], ['v', 'X'], ['t', 'T'], ['t', 'X'], ['x', 'T'], ['x', 'X'], ['T', 'S'], ['X', 'S']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '누가 재도 똑같은 값은<br>없을까요?', p: '같은 폭죽을 셋이 쟀더니 시간도 거리도 달랐어요. 시간은 초로, 거리는 광초로 쟀어요.',
        s: {v: 60, x: 3, t: 5}, show: [], fix: 1, ui: {three: 1}, ask: ['시간 + 거리', '시간² − 거리²', '없다'],
        a: {h: '시간² − 거리²은<br>누가 재도 16이에요', show: [], ui: {three: 2}, p: ['더하면 땅은 8, 60% 우주선은 4라서 달라요. 제곱해서 빼면 25 − 9도, 16 − 0도 똑같이 16이에요.', '맞아요. 25 − 9도, 16 − 0도, 18.8 − 2.8도 16이에요. 시간과 거리는 달라도 이 값은 같아요.', '시간도 거리도 다르지만 제곱해서 빼면 25 − 9도, 16 − 0도 똑같이 16이에요.']},
        go: '정말 늘 그럴까요?',
      },
      {
        k: '넓이', h: '두 네모가 함께 커져서<br>남는 넓이가 같아요', p: '큰 네모는 시간², 빗금 친 네모는 거리²이에요. 속력이 바뀌면 둘 다 바뀌지만 초록 넓이는 그대로예요. 이 값을 <b>시공간 간격</b>이라고 해요. 여기서는 시간² − 거리²으로 정해요.',
        s: {v: 60, x: 3, t: 5}, show: ['T', 'X', 'S'], lit: ['T', 'X', 'S'], fix: 1, ui: {area: 1},
      },
      {
        k: '쌍곡선', h: '4초가 된 자리를 이으면<br>쌍곡선이에요', p: '같은 곳에서 출발한 우주선들의 시계가 4초가 된 자리예요. 빠를수록 땅에서는 늦게, 멀리서 4초가 돼요. 자리는 달라도 모두 시간² − 거리² = 16이에요.',
        s: {v: 60, x: 3, t: 5}, show: ['T', 'X', 'S'], lit: ['S'], fix: 1, ui: {curve: 1},
      },
      {
        k: '세 구역', h: '간격의 부호는 빛이<br>닿는지를 알려 줘요', p: '0초에 떠난 빛이 닿을 수 있으면 시간이 이겨서 +, 빛의 선 위면 0이에요. 빛도 못 닿는 곳은 거리가 이겨서 −예요. 간격은 누가 재도 같으니 구역도 누구에게나 같아요.',
        s: {v: 60, x: 3, t: 5}, show: ['T', 'X', 'S'], lit: ['S'], fix: 1, ui: {zones: 1},
      },
      {
        k: '순서', h: '빛도 못 닿는 두 일은<br>순서가 바뀔 수 있어요', p: '속력을 올리면 우주선의 「지금」 줄이 왼쪽 폭죽을 넘어가서 먼저 일어난 일이 돼요. 오른쪽 폭죽은 넘지 못해요. 원인이 결과에 닿으려면 빛보다 빠를 수 없으니, 원인과 결과의 순서는 뒤집히지 않아요.',
        s: {v: 80, x: 5, t: 3}, b: {v: 60, x: 5, t: 3}, show: ['T', 'X', 'S'], lit: ['v', 'T'], fix: 1, ui: {order: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const S = M.interval(s.x, s.t); return `속력을 바꿔도<br>간격은 ${trim(S, 2)}${/[013678]$/.test(trim(S, 2)) ? '이에요' : '예요'}`; }, p: '이번에는 우주선의 눈금으로 그린 도표예요. 폭죽을 끌거나 속력을 바꾸면 폭죽이 초록 선을 따라서만 움직여요. 식은 <b>(ct)² − x² = (ct′)² − x′²</b>이에요.',
        s: {v: 80, x: 3, t: 5}, b: {v: 0, x: 3, t: 5}, ui: {slide: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '우주선의 시계가<br>4초를 가리키게 하세요', p: '우주선이 첫 폭죽과 둘째 폭죽을 모두 스쳐 가요. 땅에서 잰 시간 차는 5초예요. 두 폭죽의 거리를 정하세요. 우주선에게는 두 폭죽의 거리가 0이에요.',
            s: {v: 0, x: 1, t: 5}, b: {v: 0, x: 1, t: 5}, act: 'x', show: [], lit: ['x'], fix: ['v', 't'], ui: {clock: 1}, btn: '재어 보기', after: {clock: 2},
            ok: m => m.s.x === 3, yes: '맞았어요. 3광초예요', yp: '5² − 3² = 16 = 4²이에요. 우주선은 바로 옆에서 두 폭죽을 보니 거리는 0이고, 16이 모두 시간²이에요.',
            no: ({s}) => s.x >= 5 ? '5초에 이 거리를 가려면 빛만큼 빠르거나 더 빨라야 해요.' : `√(5² − ${trim(s.x)}²) = ${trim(M.own(s.x, 5), 2)}초예요. ${s.x < 3 ? '더 멀어야 해요.' : '너무 멀어요.'}`,
          },
          {
            h: '빛의 60%로 갔다 오면<br>여행자는 몇 살 더 먹을까요?', p: '쌍둥이 한 명이 우주선을 타고 다녀왔어요. 지구에서 재면 가는 데 5년, 오는 데 5년이 걸렸고 가장 먼 곳은 3광년이었어요.',
            s: {v: 60, x: 3, t: 5}, b: {v: 60, x: 3, t: 5}, show: [], lit: [], fix: 1, ui: {twin: 1}, after: {twin: 2}, ask: ['8살', '10살', '12.5살'], ok: 0,
            yes: '맞았어요. 8살이에요', yp: '가는 동안 √(5² − 3²) = 4년, 오는 동안도 4년이에요. 도중에 돌아선 쪽은 한 명뿐이라 둘의 처지가 달라요. 도표에서 꺾인 선은 길어 보여도 시간은 더 짧아요.',
            why: ['', '지구에 있던 쌍둥이가 먹은 나이예요. 5² − 3²을 셈해 보세요.', '10에 1.25를 곱했어요. 여행자의 시계는 느리게 가니 10년보다 짧아야 해요.'],
          },
          {
            h: '순서가 바뀌어 보일 수 있는<br>폭죽은 어느 것일까요?', p: '땅에서 재면 셋 모두 지구의 폭죽보다 나중에 터졌어요. 가는 2초 뒤 5광초, 나는 4초 뒤 4광초, 다는 5초 뒤 2광초 떨어진 곳이에요.',
            s: {v: 80, x: 5, t: 2}, b: {v: 80, x: 5, t: 2}, show: [], lit: [], fix: 1, ui: {pick: 1}, after: {pick: 2}, ask: ['가 폭죽', '나 폭죽', '다 폭죽'], ok: 0,
            yes: '맞았어요. 가 폭죽이에요', yp: '2² − 5² = −21이라 빛도 못 닿아요. 빛의 80%로 나는 우주선에서는 −3.33초, 곧 지구의 폭죽보다 먼저 터졌어요.',
            why: ['', '4² − 4² = 0이에요. 빛의 선은 누구에게나 빛의 선이라 순서가 그대로예요.', '5² − 2² = 21이에요. 지구에서 떠난 빛이 먼저 닿을 수 있어서 순서가 바뀌지 않아요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const F = slideBox(m, m.s), p = sh(m.s); return [{id: 'p', x: F.B.x + (p.x - F.x0) * F.u, y: F.B.y + F.B.h - (p.t - F.t0) * F.u, r: 34}]; },
    pull(m, id, x, y) { const F = slideBox(m, m.s), X = (x - F.B.x) / F.u + F.x0, T = (F.B.y + F.B.h - y) / F.u + F.t0; let best = 0, d = 1e9; for (let v = 0; v <= 90; v += 10) { const p = M.ship(m.s.x, m.s.t, v / 100), e = hypot(p.x - X, p.t - T); if (e < d) { d = e; best = v; } } m.set({v: best}, 'v'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.three) three(g, w, h, m, ui.three === 2);
      else if (ui.area) areaSame(g, w, h, m);
      else if (ui.curve) curve(g, w, h, m);
      else if (ui.zones) zones(g, w, h, m);
      else if (ui.order) order(g, w, h, m);
      else if (ui.clock) clock(g, w, h, m, ui.clock === 2);
      else if (ui.twin) twins(g, w, h, m, ui.twin === 2);
      else if (ui.pick) pick(g, w, h, m, ui.pick === 2);
      else slide(g, w, h, m, {knob: ui.k});
    },
  };
  Flow.add('G4-02', {parts: [chart, span]});
})();
