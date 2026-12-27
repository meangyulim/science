/* M22-02 이상 기체: ① 전열선을 감은 주사기 속 공기의 압력 ② 열기구. 분자의 수와 빠르기는 눈에 보이게 줄여 그린다. 계산은 M22-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M22_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, exp} = Math, TAU = PI * 2;
  const HEAT = C.orange, HEATT = C.orangeT, VOL = C.green, FAST = C.plum, MANY = C.blue, PUSH = C.red, GREY = '#76838f', RHO = '#7b5a2e';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(70,50,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h);
  };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  /* 온도의 색: 차가우면 파랑, 27 °C 는 푸른 자주, 뜨거우면 주황 */
  const heat = c => (c < 27 ? lerp([110, 110, 200], [48, 96, 190], (27 - c) / 100) : c < 160 ? lerp([110, 110, 200], [186, 84, 150], (c - 27) / 133) : lerp([186, 84, 150], [226, 86, 28], (c - 160) / 167));
  const rgba = (c, a) => c.replace('rgb', 'rgba').replace(')', `,${a})`);
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const kel = c => `${num(M.K(c))} K`, deg = c => `${num(c)} °C`, atm = p => `${trim(p, 2)}기압`;

  /* ── 실험실 ── */
  const room = (g, w, h, m, yb) => {
    const {small} = m;
    pen.fade(g, 0, 0, w, yb, '#fcebe0', '#fff9f5');
    if (!small && !m.ui.pong && !m.ui.pet) {
      const x = w - 250, y = m.A.y0 + 96; pen.box(g, x, y, 220, 9, 3, '#d9b596'); for (const z of [22, 190]) pen.area(g, [[x + z, y + 9], [x + z + 10, y + 9], [x + z, y + 28]], '#c9a07e');
      [[30, 46, '#cfe0f3', '#8fb3dc'], [78, 60, '#f7dcc4', '#e9a06a'], [126, 40, '#dcd3ef', '#a99ad6'], [168, 54, '#d9ead2', '#94bf86']].forEach(([z, H, a, b]) => { const X = x + z; pen.box(g, X - 5, y - H, 10, H * .5, 2, a); pen.area(g, [[X - 5, y - H * .55], [X + 5, y - H * .55], [X + 17, y], [X - 17, y]], a); pen.area(g, [[X - 11, y - H * .25], [X + 11, y - H * .25], [X + 17, y], [X - 17, y]], b); });
    }
    pen.fade(g, 0, yb, w, h - yb, '#dcc0a6', '#cfae90'); g.fillStyle = '#bd9674'; g.fillRect(0, yb, w, small ? 2 : 4);
  };
  const crowd = n => Array.from({length: n}, (_, i) => ({x: (i * .7549 + .1) % 1, y: (i * .5698 + .2) % 1, a: i * 2.399 + .4, f: 0}));
  const fly = (L, e, c, W, H, small) => L.forEach(p => {
    const v = (small ? 58 : 118) * sqrt(max(1, M.K(c)) / 300);
    p.x += cos(p.a) * v * e / W; p.y += sin(p.a) * v * e / H; p.f = max(0, p.f - e * 3.4);
    if (p.x < 0 || p.x > 1) { p.a = PI - p.a; p.x = clamp(p.x, 0, 1); p.f = 1; }
    if (p.y < 0 || p.y > 1) { p.a = -p.a; p.y = clamp(p.y, 0, 1); p.f = 1; }
  });
  const sg = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 26), W = x1 - x0, top = A.y0 + (small ? 0 : 4), yb = h - (small ? 14 : 34), H = yb - top;
    const bh = H * (small ? .4 : .42), by = yb - (small ? 22 : 46) - bh / 2, bx = x0 + (small ? 14 : 28), L = W * (small ? .63 : .64), r = small ? 41 : clamp(H * .2, 62, 88);
    return {x0, x1, W, top, yb, H, bh, by, bx, L, r, gx: bx + r * (small ? .9 : .95), gy: top + r + (small ? 2 : 8), wl: small ? 4 : 7};
  };
  /* 압력계: 0 ~ 4기압 */
  const gauge = (g, x, y, r, P, m, o = {}) => {
    const A = p => PI * .8 + clamp(p, 0, 4.2) / 4 * PI * 1.4, px = max(13, r * .19);
    g.save(); g.shadowColor = 'rgba(60,45,35,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.dot(g, x, y, r, '#8c97a2'); g.restore();
    pen.dot(g, x, y, r * .92, '#fff');
    ring(g, x, y, r * .78, '#e4e9ee', r * .1, A(0), A(4)); ring(g, x, y, r * .78, 'rgba(194,58,43,.5)', r * .1, A(0), A(P));
    for (let p = 0; p <= 4; p++) { const a = A(p), tiny = r < 36; pen.line(g, [[x + cos(a) * r * .84, y + sin(a) * r * .84], [x + cos(a) * r * .68, y + sin(a) * r * .68]], '#55636f', max(1.2, r * .025)); if (!tiny || p % 2 === 0) pen.text(g, p, x + cos(a) * r * .48, y + sin(a) * r * .48, px, {halo: 0, c: C.soft}); }
    if (o.old != null && abs(o.old - P) > .01) { const a = A(o.old); pen.line(g, [[x, y], [x + cos(a) * r * .7, y + sin(a) * r * .7]], '#c3ccd4', max(2, r * .05)); }
    const j = still ? 0 : sin(m.t * 23) * .006, a = A(P) + j; pen.line(g, [[x - cos(a) * r * .16, y - sin(a) * r * .16], [x + cos(a) * r * .72, y + sin(a) * r * .72]], PUSH, max(2.4, r * .055)); pen.dot(g, x, y, r * .09, '#3f4c58');
    if (r > 50) pen.text(g, '기압', x, y + r * .62, px, {halo: 0, c: C.soft});
  };
  /* 전열선을 감은 주사기. o.P 압력, o.V 부피(L), o.c 온도, o.free 피스톤이 자유롭다 */
  const syringe = (g, w, h, m, o) => {
    const {small, fs} = m, G = sg(m), {x0, x1, top, yb, bh, by, bx, L, r, gx, gy, wl} = G, q = m.mem, y0 = by - bh / 2, y1 = by + bh / 2, px = bx + L * o.V / 2, col = heat(o.c), k = small ? .5 : 1;
    room(g, w, h, m, yb);
    /* 받침 */
    for (const u of [.12, .86]) { pen.area(g, [[bx + L * u - 12 * k, yb], [bx + L * u + 12 * k, yb], [bx + L * u + 7 * k, y1 + wl], [bx + L * u - 7 * k, y1 + wl]], '#a07e5e'); pen.box(g, bx + L * u - 26 * k, yb - 7 * k, 52 * k, 8 * k, 3, '#8a6a4c'); }
    /* 관과 압력계 */
    pen.line(g, [[bx + 10 * k, y0], [bx + 10 * k, y0 - 12 * k], [gx, y0 - 12 * k], [gx, gy + r * .8]], '#9aa6b1', small ? 5 : 9); pen.line(g, [[bx + 10 * k, y0], [bx + 10 * k, y0 - 12 * k], [gx, y0 - 12 * k], [gx, gy + r * .8]], '#dfe5ea', small ? 2 : 4);
    /* 통과 기체 */
    pen.box(g, bx - wl, y0 - wl, L + wl * 2 + 6 * k, bh + wl * 2, small ? 5 : 9, 'rgba(150,175,196,.45)'); pen.box(g, bx, y0, L + 8 * k, bh, small ? 3 : 5, '#f7fafc');
    const f = clamp((o.c - 27) / 300, 0, 1), cold = clamp((27 - o.c) / 100, 0, 1);
    g.fillStyle = f ? `rgba(255,${round(mix(236, 190, f))},${round(mix(226, 150, f))},.95)` : `rgba(${round(mix(255, 205, cold))},${round(mix(240, 226, cold))},${round(mix(232, 247, cold))},.95)`; g.fillRect(bx, y0, px - bx, bh);
    const mr = small ? 3.4 : 5.8; Object.assign(q, {gw: px - bx - mr * 2, gh: bh - mr * 2});
    g.save(); g.beginPath(); g.rect(bx, y0, px - bx, bh); g.clip();
    (q.p || []).slice(0, small ? 18 : 28).forEach(p => {
      const a = bx + mr + p.x * (px - bx - mr * 2), b = y0 + mr + p.y * (bh - mr * 2), z = (small ? 7 : 14) * M.K(o.c) / 300;
      if (p.f > .05) pen.dot(g, a, b, mr * (1 + p.f * 1.3), `rgba(255,206,70,${p.f * .75})`);
      pen.line(g, [[a - cos(p.a) * z, b - sin(p.a) * z], [a, b]], rgba(col, .32), mr * 1.1); pen.ball(g, a, b, mr, col);
    });
    g.restore();
    /* 전열선: 뜨거우면 빛나고 차가우면 서리 */
    for (let i = 0, n = small ? 15 : 24; i <= n; i++) for (const y of [y0 - wl, y1 + wl]) {
      const x = bx + (L + 4 * k) * i / n, R = small ? 3.2 : 5.4;
      if (f > .02) pen.dot(g, x, y, R * 2.1, `rgba(255,150,60,${f * .3})`);
      pen.dot(g, x, y, R, cold ? lerp([150, 160, 170], [150, 200, 238], cold) : lerp([150, 132, 122], [240, 96, 30], f * 1.15)); if (cold > .3 && i % 2) for (let j = 0; j < 3; j++) pen.line(g, [[x + cos(j * PI / 3) * R * 1.5, y + sin(j * PI / 3) * R * 1.5], [x - cos(j * PI / 3) * R * 1.5, y - sin(j * PI / 3) * R * 1.5]], '#fff', 1.2);
    }
    /* 피스톤과 손잡이 */
    const rod = small ? 62 : 120, pw = small ? 8 : 15, hx = min(px + pw + rod, x1 - 5 * k);
    pen.box(g, px, y0 + 1, pw, bh - 2, 2, '#4f5c69'); pen.box(g, px + 2 * k, y0 + 1, 3 * k, bh - 2, 1, '#8a97a3');
    pen.box(g, px + pw, by - 7 * k, hx - px - pw, 14 * k, 2, '#8b98a5'); pen.box(g, hx - 4 * k, by - bh * .3, 12 * k, bh * .6, 4 * k, '#5d6a76');
    if (o.free) {
      const l = small ? 40 : 76;
      for (const u of [-.27, .27]) { pen.arrow(g, px - 4 * k - l, by + u * bh, px - 3 * k, by + u * bh, PUSH, small ? 4 : 7); pen.arrow(g, px + pw + 4 * k + l, by + u * bh, px + pw + 3 * k, by + u * bh, GREY, small ? 4 : 7); }
    }
    if (o.was != null && abs(o.was - o.V) > .02) { const x = bx + L * o.was / 2; pen.line(g, [[x, y0 - 2], [x, y1 + 2]], '#8b97a2', small ? 1.6 : 2.4, [6, 5]); }
    if (o.gauge !== 0) gauge(g, gx, gy, r, o.P, m, {old: o.old});
    /* 글자표 */
    const tx = gx + r + (small ? 10 : 30);
    pen.box(g, tx, gy - r * .78, small ? 7 : 13, r * 1.1, 6, '#fff'); const tl = clamp((o.c + 100) / 440, .05, 1) * r * 1.02; pen.box(g, tx + (small ? 1.6 : 3), gy + r * .32 - tl, small ? 3.8 : 7, tl, 2, C.red); pen.dot(g, tx + (small ? 3.5 : 6.5), gy + r * .42, small ? 6.5 : 12, C.red);
    pen.chip(g, deg(o.c), tx + (small ? 15 : 30), gy - r * (small ? .5 : .42), fs + (small ? 0 : 4), {al: 'left', c: HEATT, W: w});
    if (o.kel) pen.chip(g, `절대 온도 ${kel(o.c)}`, tx + (small ? 15 : 30), gy + r * (small ? .2 : .12), small ? 13 : fs, {al: 'left', c: C.soft, W: w});
    if (o.gauge !== 0 && !small) pen.chip(g, atm(o.P), gx, gy + r + 4, fs + 3, {c: PUSH, W: w});
    pen.chip(g, `${trim(o.V, 2)} L`, bx + L * o.V / 4, y1 + (small ? 13 : 26), small ? 13 : fs, {c: VOL});
    return G;
  };

  /* ── 벽을 때리는 분자. 자리와 미는 힘을 시간의 함수로 셈한다 ── */
  const SHOT = Array.from({length: 26}, (_, i) => ({T: 1.5 + (i * .618 % 1) * 1.5, o: i * .7549 % 1 * 3, y: (i * .381 + .05) % 1, k: i % 2 ? 1 : -1}));
  const wall = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), W = x1 - x0, top = A.y0 + (small ? 2 : 6), yb = h - (small ? 8 : 24), H = yb - top, t = still ? 6.35 : m.t + 6, hy = H * (small ? .56 : .6), wx = x1 - W * (small ? .2 : .2), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#fcebe0', '#fffaf6');
    pen.box(g, x0, top, wx - x0, hy, small ? 6 : 12, 'rgba(250,226,214,.75)');
    const list = small ? SHOT.slice(0, 17) : SHOT, force = u => list.reduce((s, p) => { const d = ((u + p.o) % p.T) - p.T / 2; return s + exp(-d * d / .0032); }, 0);
    list.forEach(p => {
      const u = (t + p.o) % p.T / p.T, d = abs(u - .5) * 2, X = wx - (small ? 5 : 8) - d * (wx - x0 - 16), Y = top + hy * (.1 + p.y * .8) + p.k * (u - .5) * hy * .16, r = small ? 3.6 : 6.2, on = max(0, 1 - abs(u - .5) * 22);
      g.save(); g.beginPath(); g.rect(x0, top, wx - x0, hy); g.clip();
      pen.line(g, [[X - (small ? 10 : 20) * (u < .5 ? 1 : -1), Y - p.k * 2], [X, Y]], 'rgba(150,80,160,.28)', r); pen.ball(g, X, Y, r, 'rgb(158,86,168)'); g.restore();
      if (on > 0) { for (let j = 0; j < 7; j++) { const a = PI / 2 + PI * j / 6, z = (small ? 8 : 15) * (1.2 - on * .5); pen.line(g, [[wx + cos(a) * z * .5, Y + sin(a) * z * .5], [wx + cos(a) * z, Y + sin(a) * z]], `rgba(240,160,30,${on})`, small ? 1.6 : 2.8); } }
    });
    /* 벽과 용수철 저울 */
    const F = force(t), mean = list.reduce((s, p) => s + .1003 / p.T, 0), sx = still ? 0 : clamp(F - mean, -1, 3) * (small ? .5 : 1.1);
    pen.box(g, wx + sx, top, small ? 8 : 15, hy, 3, '#5d6a76'); pen.box(g, x1 - (small ? 8 : 16), top, small ? 8 : 16, hy, 3, '#a07e5e');
    for (const u of [.25, .75]) { const a = wx + sx + (small ? 8 : 15), b = x1 - (small ? 8 : 16), P = []; for (let i = 0; i <= 14; i++) P.push([mix(a, b, i / 14), top + hy * u + (i % 14 ? (i % 2 ? 1 : -1) * (small ? 5 : 10) : 0)]); pen.line(g, P, '#8d98a4', small ? 2 : 3.6); }
    pen.chip(g, '벽', wx + (small ? 6 : 12), top + (small ? 12 : 22), px, {al: 'left', c: C.soft});
    pen.arrow(g, wx + (small ? 12 : 22), top + hy * .5, wx + (small ? 46 : 104), top + hy * .5, PUSH, small ? 5 : 9);
    /* 미는 힘의 기록 */
    const gy = top + hy + (small ? 10 : 22), gh = yb - gy; card(g, x0, gy, W, gh, small ? 6 : 12);
    const lx = x0 + (small ? 62 : 120), rx = x1 - (small ? 8 : 20), base = gy + gh - (small ? 9 : 20), sc = (gh - (small ? 18 : 40)) / 3.4, P = [];
    pen.text(g, small ? '미는 힘' : '벽을 미는 힘', x0 + (small ? 9 : 18), gy + gh / 2, px, {al: 'left', halo: 0, w: 600, c: PUSH});
    pen.line(g, [[lx, base], [rx, base]], '#c5ced6', 1.6);
    for (let i = 0, n = small ? 90 : 170; i <= n; i++) P.push([mix(lx, rx, i / n), base - min(3.4, force(t - 3.2 * (1 - i / n))) * sc]);
    pen.area(g, [[lx, base], ...P, [rx, base]], 'rgba(194,58,43,.14)'); pen.line(g, P, PUSH, small ? 1.8 : 2.8);
    const my = base - mean * sc; pen.line(g, [[lx, my], [rx, my]], C.ink, small ? 1.6 : 2.4, [7, 5]); pen.text(g, '평균', rx - (small ? 4 : 8), my - (small ? 9 : 13), px, {al: 'right', w: 600});
  };

  /* ── 찌그러진 탁구공. d 는 찌그러진 정도 1 → 0 ── */
  const pong = (g, x, y, R, d, c, m, t) => {
    const a0 = -PI * .62, a1 = -PI * .12, P = [];
    for (let i = 0; i <= 60; i++) { const a = a1 + (TAU - (a1 - a0)) * i / 60; P.push([cos(a), sin(a)]); }
    for (let i = 1; i < 24; i++) { const u = i / 24, a = mix(a0, a1, u), k = 1 - d * .82 * sin(PI * u) ** 1.15; P.push([cos(a) * k, sin(a) * k]); }
    const Q = P.map(p => [x + p[0] * R, y + p[1] * R]);
    g.save(); g.shadowColor = 'rgba(60,45,35,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 4; pen.area(g, Q, '#fff'); g.restore();
    const s = g.createRadialGradient(x - R * .4, y - R * .4, R * .1, x, y, R * 1.05); s.addColorStop(0, '#fffaf0'); s.addColorStop(.7, '#ffe2b8'); s.addColorStop(1, '#f3b878'); pen.area(g, Q, s); pen.line(g, [...Q, Q[0]], '#d8924a', max(1.6, R * .035));
    /* 속의 공기 */
    g.save(); g.beginPath(); Q.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
    const v = sqrt(M.K(c) / 300), r = R * .055;
    for (let i = 0; i < 20; i++) { const X = x + sin(i * 1.9 + t * (1.1 + i % 3 * .3) * v * 1.6) * R * .8, Y = y + sin(i * 2.7 + t * (1.3 + i % 4 * .22) * v * 1.6) * R * .8; pen.ball(g, X, Y, r, heat(c)); }
    g.restore();
    if (d > .02) pen.line(g, Array.from({length: 23}, (_, i) => { const u = (i + 1) / 24, a = mix(a0, a1, u), k = 1 - d * .82 * sin(PI * u) ** 1.15; return [x + cos(a) * k * R, y + sin(a) * k * R]; }), 'rgba(170,100,40,.55)', max(2, R * .05));
  };
  const cup = (g, w, h, m, o) => {
    const {A, small, fs} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 14 : 40), k = small ? .5 : 1, H = yb - A.y0, cx = x0 + W * (small ? .5 : .5), cw = min(W * .46, small ? 168 : 360), ch = H * .72, y0 = yb - ch, wy = y0 + ch * .2, t = still ? 1 : m.t;
    room(g, w, h, m, yb);
    const q = o.hot ? (still ? 1 : clamp((m.t - .7) / 2.6, 0, 1)) : 0, d = 1 - q * q * (3 - 2 * q), c = mix(27, 90, o.hot ? clamp(m.t / 1.6, 0, 1) || (still ? 1 : 0) : 0), R = min(cw * .36, ch * .37);
    /* 유리컵과 물 */
    pen.box(g, cx - cw / 2, y0, cw, ch, 10 * k, 'rgba(255,255,255,.55)');
    if (o.hot) { pen.fade(g, cx - cw / 2 + 5 * k, wy, cw - 10 * k, yb - wy - 7 * k, 'rgba(214,232,246,.95)', 'rgba(158,202,234,.95)'); for (let i = 0; i < 9; i++) { const u = (i * .37 + t * .35) % 1; pen.dot(g, cx + (i * .618 % 1 - .5) * cw * .86, mix(yb - 14 * k, wy, u), (2 + i % 3) * k * 1.3, 'rgba(255,255,255,.75)'); } }
    pong(g, cx, o.hot ? wy + R * .42 + (still ? 0 : sin(t * 1.7) * 2 * k) : yb - R - 8 * k, R, d, c, m, t);
    if (o.hot) { g.save(); g.globalAlpha = .42; pen.fade(g, cx - cw / 2 + 5 * k, wy, cw - 10 * k, yb - wy - 7 * k, 'rgba(214,232,246,1)', 'rgba(158,202,234,1)'); g.restore(); pen.line(g, [[cx - cw / 2 + 5 * k, wy], [cx + cw / 2 - 5 * k, wy]], 'rgba(255,255,255,.9)', 3 * k); }
    for (const z of [-1, 1]) pen.line(g, [[cx + z * cw / 2, y0], [cx + z * cw / 2, yb - 4 * k]], '#a9bccb', small ? 3 : 5); pen.line(g, [[cx - cw / 2, yb - 3 * k], [cx + cw / 2, yb - 3 * k]], '#a9bccb', small ? 4 : 8);
    if (o.hot) for (let i = 0; i < 3; i++) { const P = []; for (let j = 0; j <= 14; j++) P.push([cx + (i - 1) * cw * .28 + sin(j * .7 + t * 2.4 + i * 2) * 7 * k, y0 - 6 * k - j * (small ? 2 : 4)]); pen.line(g, P, 'rgba(190,140,115,.35)', small ? 2.4 : 5); }
    pen.chip(g, o.hot ? '뜨거운 물 90 °C' : '찌그러진 탁구공', cx + cw / 2 + (small ? -6 : 26), y0 + (small ? 16 : 40), small ? 13 : 17, {al: 'left', c: o.hot ? HEATT : C.ink, W: w});
    if (o.hot && q > .15 && q < 1) for (const a of [-1.35, -.95, -.55]) pen.arrow(g, cx + cos(a) * R * .3, wy + R * .42 + sin(a) * R * .3, cx + cos(a) * R * (.8 - d * .3), wy + R * .42 + sin(a) * R * (.8 - d * .3), PUSH, small ? 3 : 5);
  };

  /* ── 압력–온도 직선 ── */
  const plot = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 6), y1 = h - (small ? 6 : 22), px = small ? 13 : 15;
    pen.fade(g, 0, 0, w, h, '#fcebe0', '#fffaf6'); card(g, x0, y0, x1 - x0, y1 - y0);
    const l = x0 + (small ? 26 : 58), r = x1 - (small ? 16 : 44), b = y1 - (small ? 42 : 86), t = y0 + (small ? 26 : 56), X = c => mix(l, r, (c + 273) / 620), Y = p => mix(b, t, p / 2.1);
    for (const p of [1, 2]) { pen.line(g, [[X(-273), Y(p)], [r, Y(p)]], '#eceff2', 1.4); pen.text(g, small ? p : `${p}기압`, X(-273) - (small ? 6 : 8), Y(p), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, '압력', x0 + (small ? 8 : 16), y0 + (small ? 13 : 24), px + (small ? 0 : 1), {al: 'left', halo: 0, w: 600, c: PUSH});
    pen.line(g, [[X(-273), t - 8], [X(-273), b], [r + 6, b]], '#8b97a2', 1.8);
    /* 섭씨 눈금과 절대 온도 눈금 */
    const row = small ? 11 : 20;
    for (const c of small ? [-273, 27, 327] : [-273, -173, -73, 27, 127, 227, 327]) { pen.line(g, [[X(c), b], [X(c), b + 5]], '#8b97a2', 1.6); pen.text(g, small ? (c === 327 ? '327 °C' : num(c)) : deg(c), X(c) + (small && c < 0 ? 8 : 0), b + row, px, {halo: 0, c: HEATT, w: 600}); pen.text(g, small ? (c === 327 ? '600 K' : num(M.K(c))) : kel(c), X(c) + (small && c < 0 ? 2 : 0), b + row * (small ? 2.5 : 2.4), px, {halo: 0, c: C.soft}); }
    const T = still ? 9 : m.t, a = clamp((T - .4) / 2.4, 0, 1), z = clamp((T - 3.2) / 1.5, 0, 1), c = mix(-73, 327, a);
    pen.line(g, [[X(-73), Y(200 / 300)], [X(c), Y(M.K(c) / 300)]], PUSH, small ? 3.4 : 5.5);
    if (z > 0) { const e = mix(-73, -273, z); pen.line(g, [[X(-73), Y(2 / 3)], [X(e), Y(M.K(e) / 300)]], 'rgba(194,58,43,.55)', small ? 2.4 : 4, [8, 7]); if (z >= 1) { pen.dot(g, X(-273), Y(0), small ? 5 : 8, '#fff'); ring(g, X(-273), Y(0), small ? 5 : 8, PUSH, small ? 2.4 : 4); if (!small) pen.chip(g, '−273 °C에서 압력이 0', X(-273) + 14, Y(.62), 16, {al: 'left', c: PUSH}); } }
    for (const [q, n, dy, al] of [[27, '1기압', 1, 'left'], [54, '1.09기압', -1, 'right'], [327, '2기압', -1, 'right']]) if (c >= q - .5) { pen.dot(g, X(q), Y(M.K(q) / 300), small ? 5 : 8, '#fff'); pen.dot(g, X(q), Y(M.K(q) / 300), small ? 3.6 : 6, PUSH); pen.chip(g, `${deg(q)} ${n}`, X(q) + (al === 'left' ? (small ? 8 : 14) : q === 327 ? (small ? 6 : 10) : -(small ? 6 : 12)), Y(M.K(q) / 300) + dy * (small ? 15 : 26), small ? 13 : 16, {al, c: q === 54 ? C.ink : PUSH, W: w}); }
  };

  /* ── 문제의 그림 ── */
  const tire = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), W = x1 - x0, y0 = A.y0 + (small ? 2 : 6), yb = h - (small ? 12 : 32), gap = small ? 8 : 20, cw = (W - gap) / 2, k = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#f6efe9', '#fffaf6');
    [[27, 3, '정비소 안 27 °C'], [-3, 2.7, '눈 내린 아침 −3 °C']].forEach(([c, P, n], i) => {
      const x = x0 + i * (cw + gap), H = yb - y0, cx = x + cw * (small ? .5 : .36), R = min(H * .3, cw * .3), cy = yb - R - 18 * k + (i ? 3 * k : 0);
      g.save(); g.beginPath(); g.roundRect(x, y0, cw, H, 12 * k); g.clip();
      pen.fade(g, x, y0, cw, H, i ? '#cbdcf0' : '#f8dcc6', i ? '#eef4fb' : '#fff3ea'); pen.box(g, x, yb - 18 * k, cw, 20 * k, 0, i ? '#fff' : '#cfae90');
      if (i) for (let j = 0; j < 22; j++) { const u = (j * .37 + (still ? 0 : m.t * .11)) % 1; pen.dot(g, x + ((j * .618 + sin(u * 6 + j) * .02) % 1) * cw, y0 + u * H, (1.4 + j % 3) * (small ? .8 : 1.3), '#fff'); }
      const sq = i ? .93 : 1; oval(g, cx, cy + R * (1 - sq) * .5, R, R * sq, '#2b343d'); for (let j = 0; j < 30; j++) { const a = j * TAU / 30; pen.line(g, [[cx + cos(a) * R * .93, cy + sin(a) * R * .93 * sq], [cx + cos(a) * R, cy + sin(a) * R * sq]], '#56636f', 1.6 * k + .4); }
      pen.dot(g, cx, cy, R * .6, '#aab6c1'); pen.dot(g, cx, cy, R * .52, '#dfe5ea'); for (let j = 0; j < 5; j++) { const a = j * TAU / 5 - PI / 2; pen.line(g, [[cx, cy], [cx + cos(a) * R * .48, cy + sin(a) * R * .48]], '#8f9ca8', R * .1); } pen.dot(g, cx, cy, R * .13, '#6b7885');
      g.restore();
      const gr = small ? 30 : min(66, cw * .19), gx = small ? x + cw - gr - 6 : x + cw - gr - 18, gy = y0 + gr + (small ? 26 : 62);
      if (!i || o.done) { gauge(g, gx, gy, gr, P, m); } else { pen.dot(g, gx, gy, gr, '#8c97a2'); pen.dot(g, gx, gy, gr * .92, '#fff'); pen.text(g, '?', gx, gy, gr * 1.1, {halo: 0, w: 600, c: PUSH}); }
      if (!i || o.done) pen.chip(g, `${num(P, 1)}기압`, small ? gx - 4 : gx, gy + gr + (small ? 11 : 24), small ? 13 : 17, {c: PUSH, W: w});
      pen.chip(g, small ? n.replace('정비소 안', '안').replace('눈 내린 아침', '바깥') : n, x + 8 * k + 4, y0 + (small ? 14 : 26), small ? 13 : 16, {al: 'left', c: i ? '#2b5f9e' : HEATT});
    });
  };
  /* 페트병: d 만큼 찌그러진다 */
  const bottle = (g, x, y, s, d, o = {}) => {
    const P = [], n = 26, W = u => (u < .1 ? .13 : u < .3 ? mix(.13, .36, sin((u - .1) / .2 * PI / 2)) : .36), dent = (u, z) => (u > .3 && u < .95 ? d * .15 * sin((u - .3) / .65 * PI) * (1 + .45 * sin(u * 26 + z)) : 0);
    for (let i = 0; i <= n; i++) { const u = i / n; P.push([x - (W(u) - dent(u, 0)) * s * .8, y - s * (1 - u) * 1.55]); } for (let i = n; i >= 0; i--) { const u = i / n; P.push([x + (W(u) - dent(u, 2)) * s * .8, y - s * (1 - u) * 1.55]); }
    pen.area(g, P, o.hot ? 'rgba(255,214,190,.75)' : 'rgba(205,226,242,.8)'); pen.line(g, [...P, P[0]], '#7f9fb8', max(1.6, s * .018)); pen.box(g, x - s * .13, y - s * 1.66, s * .26, s * .15, s * .03, '#3f79c0');
    for (let i = 0; i < 4; i++) { const u = .42 + i * .13, a = (W(u) - dent(u, 0)) * s * .8, b = (W(u) - dent(u, 2)) * s * .8; pen.line(g, [[x - a, y - s * (1 - u) * 1.55], [x + b, y - s * (1 - u) * 1.55 + d * s * .06 * (i % 2 ? 1 : -1)]], 'rgba(110,150,180,.55)', max(1.2, s * .014)); }
  };
  const pet = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), W = w - x0 - (small ? 6 : 26), yb = h - (small ? 14 : 40), H = yb - A.y0, s = min(H * .5, W * .3), k = small ? .5 : 1, q = still ? 1 : clamp((m.t - .5) / 2.2, 0, 1);
    room(g, w, h, m, yb);
    [[.27, 0, '뜨거운 물로 헹구고 뚜껑을 닫음', '뜨거운 공기'], [.75, o.done || o.now ? q : 1, '찬 곳에 둠', '식은 공기']].forEach(([u, d, n, a], i) => {
      const x = x0 + W * u; bottle(g, x, yb, s, i ? (still ? 1 : d) : 0, {hot: !i});
      const c = i ? 7 : 80, v = sqrt(M.K(c) / 300), t = still ? 1 : m.t; for (let j = 0; j < 13; j++) pen.ball(g, x + sin(j * 1.9 + t * (1.1 + j % 3 * .3) * v * 1.5) * s * .19, yb - s * .56 + sin(j * 2.7 + t * (1.3 + j % 4 * .2) * v * 1.5) * s * .46, s * .026, heat(i ? -40 : 260));
      pen.chip(g, small ? (i ? '식힌 뒤' : '뜨거울 때') : n, x, A.y0 + (small ? 12 : 26), small ? 13 : 16, {c: i ? '#2b5f9e' : HEATT, W: w});
      if (i && o.done) for (const z of [-1, 1]) for (const v2 of [.4, .75]) pen.arrow(g, x + z * s * .56, yb - s * v2, x + z * s * .3, yb - s * v2, GREY, small ? 4 : 7);
    });
    if (o.done && !small) pen.chip(g, '바깥 공기가 눌러요', x0 + W * .75, yb - 6, 16, {c: C.soft, W: w});
  };

  const P1 = s => M.pressure(s.T, s.V), near1 = v => abs(v - 1) < .005;
  const can = {
    k: '압력', nick: '단단한 통의 압력',
    s: {T: 27, V: 1}, b: {T: 27, V: 1}, act: 'T', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      T: {i: 1, at: [0, 0], n: '공기의 온도', u: '°C', min: -73, max: 327, step: 50, x0: -273, c: HEAT, t: HEATT, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '통의 부피', u: 'L', d: 1, min: .5, max: 2, step: .1, x0: .5, c: VOL},
      u: {at: [1, 0], n: '분자의 빠르기', u: 'm/s', c: FAST, f: s => M.speed(s.T), lo: () => 0, e: s => `절대 온도 ${tint(HEATT, kel(s.T))}의 제곱근에 비례`},
      d: {at: [1, 1], n: '1 L에 든 분자', u: '개', c: MANY, f: s => M.crowd(s.V) / 1e22, fmt: x => `${trim(x, 1)}×10²²`, lo: () => 0, e: s => `같은 분자가 ${tint(VOL, trim(s.V, 1) + ' L')}에`},
      P: {at: [2, .5], n: '압력', u: '기압', d: 2, fmt: x => trim(x, 2), c: PUSH, f: P1, lo: () => 0, e: s => `${tint(HEATT, `절대 온도 ${trim(M.K(s.T) / 300, 2)}배`)} ÷ ${tint(VOL, `부피 ${trim(s.V, 1)}배`)}`},
    },
    l: [['T', 'u', '뜨거울수록 빨라요'], ['V', 'd', '좁힐수록 촘촘해요'], ['u', 'P', '더 세게, 더 자주'], ['d', 'P', '더 자주']],
    enter(m) { m.mem.p = m.mem.p || crowd(28); },
    steps: [
      {
        k: '예상', h: '찌그러진 탁구공을<br>뜨거운 물에 넣으면?', p: '구멍은 나지 않고 움푹 들어가기만 했어요. 뜨거운 물에 넣으면 어떻게 될까요?',
        s: {T: 27, V: 1}, show: [], fix: 1, ui: {pong: 1}, ask: ['더 찌그러진다', '그대로다', '다시 펴진다'],
        a: {h: '안에서 밀어내<br>다시 펴져요', show: [], ui: {pong: 2}, p: ['뜨거워서 물러지니 더 찌그러질 것 같지요. 그런데 안에 갇힌 공기가 벽을 밀어내요.', '구멍이 없으니 그대로일 것 같지요. 그런데 안에 갇힌 공기가 달라졌어요.', '맞아요. 안에 갇힌 공기가 벽을 밀어내요. 공기는 왜 더 세게 밀까요?']},
        go: '공기가 어떻게 밀까요?',
      },
      {
        k: '때리기', h: '공기 분자가 벽을 때리는 것이<br>모여 압력이 돼요', p: '한 번 때리는 힘은 아주 작아요. 하지만 실제로는 벽 1 cm²를 1초에 약 3 × 10²³번이나 때려요. 그래서 꾸준히 미는 힘처럼 느껴져요.',
        s: {T: 27, V: 1}, show: ['P'], lit: ['P'], fix: 1, ui: {wall: 1},
      },
      {
        k: '데우기', h: '데우면 분자가 빨라져서<br>더 세게, 더 자주 때려요', p: '분자가 1.41배 빨라지면 때리는 세기도 1.41배, 1초에 때리는 횟수도 1.41배예요. 그래서 압력은 1.41 × 1.41 = 2배가 돼요.',
        s: {T: 327, V: 1}, show: ['u', 'P'], lit: ['T', 'u', 'P'], fix: ['V'], ui: {},
      },
      {
        k: '좁히기', h: '절반으로 좁히면<br>2배 자주 때려요', p: '온도는 그대로라 분자의 빠르기도 그대로예요. 하지만 같은 수의 분자가 2배 촘촘해져서 압력이 2배예요.',
        s: {T: 27, V: .5}, act: 'V', show: ['u', 'd', 'P'], lit: ['V', 'd', 'P'], fix: ['T'], ui: {k: 1},
      },
      {
        k: '−273 °C', h: '섭씨로 2배가 되어도<br>압력은 2배가 아니에요', p: '27 °C에서 54 °C로 데우면 압력은 1.09배뿐이에요. 직선을 늘이면 −273 °C에서 압력이 0이 돼요. 그래서 여기서부터 세는 <b>절대 온도(K)</b>를 써요. 섭씨온도에 273을 더하면 돼요.',
        s: {T: 27, V: 1}, show: ['P'], lit: ['T', 'P'], fix: 1, ui: {plot: 1},
      },
      {
        k: '합치기', h: '절대 온도 2배, 부피 절반이면<br>압력은 4배예요', p: '압력은 절대 온도에 비례하고 부피에 반비례해요. 공기의 양이 그대로면 <b>PV ÷ T</b>가 언제나 같아요.',
        s: {T: 327, V: .5}, fix: 1, ui: {kel: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (near1(P1(s)) ? `${deg(s.T)}, ${trim(s.V, 1)} L에서<br>1기압이에요` : `${deg(s.T)}, ${trim(s.V, 1)} L에서<br>${atm(P1(s))}이에요`), p: '손잡이를 끌거나 온도를 바꿔 보세요. 데워도 압력이 그대로인 짝을 찾을 수 있을까요? <b>PV = nRT</b>',
        s: {T: 127, V: 1}, ui: {k: 1, kel: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '27 °C에서 3기압인 타이어가<br>−3 °C가 되면 몇 기압일까요?', p: '타이어의 부피는 거의 그대로이고 공기도 새지 않았어요.',
            s: {T: 27, V: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {tire: 1}, after: {tire: 2}, ask: ['3기압 그대로', '2.7기압', '−0.3기압'], ok: 1,
            yes: '맞았어요. 2.7기압이에요', yp: '절대 온도로 바꾸면 300 K에서 270 K로 0.9배예요. 그래서 3 × 0.9 = 2.7기압이에요. 추운 아침에 타이어 경고등이 켜지는 까닭이에요.',
            why: ['분자가 느려지면 벽을 때리는 세기도 줄어들어요.', '', '섭씨온도로 비례식을 세웠어요. 압력은 0보다 작아질 수 없어요. 절대 온도로 바꿔 보세요.'],
          },
          {
            h: '327 °C로 데우고도<br>1기압이 되게 하세요', p: '손잡이를 끌어 부피를 맞추고 확인을 눌러 보세요.',
            s: {T: 327, V: 1}, b: {T: 327, V: 1}, act: 'V', show: [], fix: ['T'], ui: {k: 1, hide: 1}, btn: '확인', ok: m => abs(m.s.V - 2) < .01, after: {hide: 0, kel: 1},
            yes: '맞았어요. 2 L예요', yp: '절대 온도가 2배가 됐으니 부피도 2배로 늘려야 압력이 그대로예요.',
            no: ({s}) => `${atm(P1(s))}이에요. ${P1(s) > 1 ? '분자가 아직 너무 자주 때려요.' : '너무 넓어요.'}`,
          },
          {
            h: '뜨거운 페트병을 닫아 두면<br>왜 저절로 찌그러질까요?', p: '뜨거운 물로 헹군 뒤 뚜껑을 꼭 닫아 찬 곳에 두었어요.',
            s: {T: 27, V: 1}, b: {T: 27, V: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {pet: 1}, after: {pet: 2}, ask: ['안의 공기가 새어 나가서', '바깥 공기가 무거워져서', '식은 공기가 약하게 밀어서'], ok: 2,
            yes: '맞았어요. 공기가 식어서예요', yp: '안의 공기가 식으면 분자가 느려져 벽을 약하게 때려요. 그대로인 바깥 공기의 압력이 병을 안으로 눌러요. 탁구공이 펴진 것과 반대예요.',
            why: ['뚜껑을 꼭 닫아서 공기가 드나들지 못했어요.', '바깥 공기의 압력은 거의 그대로예요. 달라진 것은 어느 쪽일까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k || m.ui.wall) return []; const G = sg(m), px = G.bx + G.L * m.s.V / 2, k = m.small ? .5 : 1; return [{id: 'V', x: min(px + (m.small ? 70 : 135), G.x1 - 5 * k), y: G.by, r: 40}]; },
    grab(m) { const G = sg(m); m.mem.dx = null; m.mem.G = G; },
    pull(m, id, x) { const G = sg(m), px = G.bx + G.L * m.s.V / 2; if (m.mem.dx == null) m.mem.dx = x - px; m.set({V: clamp(round((x - m.mem.dx - G.bx) / G.L * 20) / 10, .5, 2)}, 'V'); },
    tick(m, e) { const q = m.mem; if (q.p && q.gw) fly(q.p, e, m.s.T, q.gw, q.gh, m.small); },
    draw(g, w, h, m) {
      const {s, b, ui} = m;
      if (ui.pong) cup(g, w, h, m, {hot: ui.pong === 2});
      else if (ui.wall) wall(g, w, h, m);
      else if (ui.plot) plot(g, w, h, m);
      else if (ui.tire) tire(g, w, h, m, {done: ui.tire === 2});
      else if (ui.pet) pet(g, w, h, m, {done: ui.pet === 2, now: 1});
      else {
        const G = syringe(g, w, h, m, {c: s.T, V: s.V, P: ui.hide ? P1(b) : P1(s), old: ui.hide ? null : P1(b), was: b.V, kel: ui.kel, gauge: ui.hide ? 0 : 1});
        if (ui.hide) { pen.dot(g, G.gx, G.gy, G.r, '#8c97a2'); pen.dot(g, G.gx, G.gy, G.r * .92, '#fff'); pen.text(g, '?', G.gx, G.gy, G.r, {halo: 0, w: 600, c: PUSH}); }
        if (ui.k) { const K = can.knobs(m)[0]; pen.knob(g, K.x, K.y, VOL, 'x', m.hot === 'V' || m.hold === 'V', m.small ? 11 : 14); }
      }
    },
  };

  /* ══ 2. 열기구 ══ */
  const SKY = '250,252,255', LOAD = 600;
  const hills = (g, w, h, m, yb) => {
    const {A, small} = m, k = small ? .5 : 1, W = w - A.x0;
    pen.fade(g, 0, 0, w, yb, '#a9cdf0', '#dcebf9', '#fdf3ea');
    for (const [u, v, s] of [[.1, .16, 1], [.86, .3, .8], [.56, .1, .6]]) for (const [a, b, r] of [[0, 0, 26], [28, -8, 30], [58, 2, 22], [30, 8, 26]]) oval(g, A.x0 + W * u + a * k * s, A.y0 + (yb - A.y0) * v + b * k * s, r * k * s * 1.25, r * k * s * .72, 'rgba(255,255,255,.75)');
    for (const [u, a, b, c] of [[.12, 300, 74, '#bcd4b4'], [.5, 360, 56, '#c9dcbd'], [.92, 330, 92, '#b3cdaa']]) { g.beginPath(); g.ellipse(A.x0 + W * u, yb, a * k, b * k, 0, PI, 0); g.fillStyle = c; g.fill(); }
    pen.fade(g, 0, yb, w, h - yb, '#a4c58f', '#8fb37b');
  };
  /* 풍선의 모양: (x, y) 는 풍선 가운데, R 은 반지름 */
  const shape = (g, x, y, R) => { g.beginPath(); g.moveTo(x - R * .2, y + R * 1.32); g.bezierCurveTo(x - R * .62, y + R * .86, x - R, y + R * .55, x - R, y); g.bezierCurveTo(x - R, y - R * .56, x - R * .56, y - R, x, y - R); g.bezierCurveTo(x + R * .56, y - R, x + R, y - R * .56, x + R, y); g.bezierCurveTo(x + R, y + R * .55, x + R * .62, y + R * .86, x + R * .2, y + R * 1.32); g.closePath(); };
  const DOTS = Array.from({length: 96}, (_, i) => [rnd(i, 1) * 2 - 1, rnd(i, 2) * 2.3 - 1, i]);
  const balloon = (g, x, y, R, c, m, o = {}) => {
    const k = R / 100, t = still ? 1 : m.t, by = y + R * 1.62;
    for (const z of [-1, 1]) pen.line(g, [[x + z * R * .19, y + R * 1.3], [x + z * R * .13, by]], '#7a5b3d', max(1, k * 1.8));
    g.save(); shape(g, x, y, R); g.fillStyle = '#fff'; g.fill(); g.clip();
    const cs = ['#f6b7a6', '#fbe0a4', '#b9d6f2', '#fbe0a4', '#f6b7a6']; for (let i = 0; i < 5; i++) { const a = [-1, -.72, -.28, .28, .72, 1]; g.fillStyle = cs[i]; g.beginPath(); g.moveTo(x + a[i] * R * .22, y + R * 1.34); g.quadraticCurveTo(x + a[i] * R * 1.18, y + R * .1, x + a[i] * R * .1, y - R); g.lineTo(x + a[i + 1] * R * .1, y - R); g.quadraticCurveTo(x + a[i + 1] * R * 1.18, y + R * .1, x + a[i + 1] * R * .22, y + R * 1.34); g.closePath(); g.fill(); }
    if (o.mol) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x - R, y - R, R * 2, R * 2.4); const n = round(DOTS.length * M.rho(c) / M.RHO), v = sqrt(M.K(c) / 300); for (const [a, b, i] of DOTS) if (i < n) pen.ball(g, x + (a + sin(t * v * 1.5 + i) * .05) * R, y + (b + cos(t * v * 1.7 + i * 2) * .05) * R, max(2, k * 3.1), heat(27 + (c - 27) * 2.4)); }
    g.restore(); shape(g, x, y, R); g.strokeStyle = '#c98a6a'; g.lineWidth = max(1.2, k * 1.8); g.stroke();
    if (c > 30) { const s = k * (18 + (c - 27) * .22) * (still ? 1 : 1 + sin(t * 17) * .1); for (const [q, cc] of [[1, '#f0862b'], [.6, '#ffd45c']]) { g.beginPath(); g.moveTo(x - 6 * k * q, by - 4 * k); g.quadraticCurveTo(x - 9 * k * q, by - s * .6 * q, x, by - 4 * k - s * q); g.quadraticCurveTo(x + 9 * k * q, by - s * .6 * q, x + 6 * k * q, by - 4 * k); g.closePath(); g.fillStyle = cc; g.fill(); } }
    /* 바구니와 사람 */
    for (const [z, cc] of [[-.055, '#4f7fc0'], [.055, '#c8553d']]) { pen.box(g, x + z * R - 5 * k, by + 3 * k, 10 * k, 14 * k, 3 * k, cc); pen.dot(g, x + z * R, by - 1 * k, 4.6 * k, '#f1c7a1'); }
    pen.box(g, x - R * .16, by + 9 * k, R * .32, 21 * k, 3 * k, '#a9743c'); for (let i = 1; i < 4; i++) pen.line(g, [[x - R * .16, by + 9 * k + i * 5 * k], [x + R * .16, by + 9 * k + i * 5 * k]], '#8a5b2b', max(.8, k)); pen.box(g, x - R * .18, by + 7 * k, R * .36, 5 * k, 2 * k, '#7f5528');
    return by + 30 * k;
  };
  const og = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), yb = h - (small ? 16 : 40), W = x1 - x0, H = yb - A.y0; return {x0, x1, W, yb, H, top: A.y0, R0: H * (small ? .235 : .232)}; };
  const L2 = s => M.lift(s.T, s.V);
  const flight = (g, w, h, m, o) => {
    const {s, small, fs} = m, G = og(m), {x0, W, yb, H, top, R0} = G, load = m.ui.load || LOAD, R = R0 * (s.V / 2000) ** .28, cx = x0 + W * (small ? .3 : .34), up = clamp((o.hide ? 0 : (L2(s) - load) / 400 + (L2(s) >= load - .5 ? .6 : 0)), 0, 1), q = m.mem; q.want = up;
    const a = still ? up : q.a ?? up, room2 = max(0, yb - top - R * 2.92 - (small ? 3 : 8)), y = yb - R * 1.92 - a * room2 + (a > .1 && !still ? sin(m.t * 1.4) * 2 : 0);
    hills(g, w, h, m, yb);
    if (o.out) for (const [i] of DOTS.map((_, i) => [i])) { const X = x0 + rnd(i, 3) * W, Y = top + rnd(i, 4) * (yb - top); if (((X - cx) / R) ** 2 + ((Y - y - R * .12) / (R * 1.25)) ** 2 > 1.12) pen.ball(g, X, Y, small ? 2 : 3.2, heat(27), .8); }
    oval(g, cx, yb + 2, R * .3 * (1 - a * .4), small ? 2.4 : 5, 'rgba(50,80,40,.25)');
    balloon(g, cx, y, R, s.T, m, {mol: o.mol});
    if (o.spill && s.T > 30) for (const z of [-1, 1]) { pen.arrow(g, cx + z * R * .2, y + R * 1.24, cx + z * R * .62, y + R * 1.52, HEATT, small ? 3 : 6); }
    if (o.spill) pen.chip(g, '넘친 공기', cx + R * .7, y + R * 1.5, small ? 13 : 16, {al: 'left', c: HEATT, W: w});
    pen.chip(g, deg(s.T), cx, y - R * .1, small ? 14 : 20, {c: HEATT});
    if (!o.card && !small) pen.chip(g, '바깥 27 °C', x0 + W * .72, top + H * .14, 16, {c: '#4c5fae'});
    if (o.card) {
      /* 밀려난 바깥 공기와 속 공기의 질량 */
      const bx = x0 + W * (small ? .56 : .62), bw = G.x1 - bx, bh = small ? H * .9 : min(H * .84, 330), byy = top + (small ? 2 : 12), px = small ? 13 : 15; card(g, bx, byy, bw, bh);
      const A1 = s.V * M.RHO, A2 = s.V * M.rho(s.T), base = byy + bh - (small ? 25 : 46), sc = (bh - (small ? 60 : 118)) / 4800, wd = bw * .36, X1 = bx + bw * .27, X2 = bx + bw * .73;
      pen.text(g, small ? '같은 크기의 공기' : '같은 크기만큼의 공기', bx + bw / 2, byy + (small ? 13 : 24), px, {halo: 0, w: 600});
      pen.box(g, X1 - wd / 2, base - A1 * sc, wd, A1 * sc, 4, '#8a93d6'); pen.box(g, X2 - wd / 2, base - A2 * sc, wd, A2 * sc, 4, HEAT);
      pen.line(g, [[X1 - wd / 2, base], [X2 + wd / 2, base]], '#8b97a2', 1.8);
      pen.text(g, `${num(A1)} kg`, X1, base - A1 * sc / 2, small ? 13 : 17, {halo: 0, w: 600, c: '#fff'}); pen.text(g, `${num(A2)} kg`, X2, base - A2 * sc / 2, small ? 13 : 17, {halo: 0, w: 600, c: '#fff'});
      pen.text(g, '바깥', X1, base + (small ? 11 : 20), px, {halo: 0, c: C.soft}); pen.text(g, '풍선 속', X2, base + (small ? 11 : 20), px, {halo: 0, c: C.soft});
      if (L2(s) > 1) {
        const y2 = base - A2 * sc, y1 = base - A1 * sc; pen.box(g, X2 - wd / 2, y1, wd, y2 - y1, 3, 'rgba(47,125,59,.16)'); pen.line(g, [[X1 + wd / 2, y1], [X2 + wd / 2, y1]], LIFT, 1.6, [5, 4]);
        pen.text(g, small ? `${num(L2(s))} kg` : `차이 ${num(L2(s))} kg`, X2, y1 - (small ? 9 : 14), small ? 13 : 17, {halo: 0, w: 600, c: LIFT});
      }
    }
    if (o.goal) pen.chip(g, `${load} kg`, cx + R * .24, y + R * 1.78, small ? 13 : 16, {al: 'left', c: C.ink, W: w});
  };
  const LIFT = '#2f7d3b';
  /* 잠수부와 공기 방울 */
  const sea = (g, w, h, m, o = {}) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, top = A.y0 + (small ? 12 : 34), yb = h - (small ? 18 : 40), Y = d => mix(top + (small ? 12 : 30), yb - (small ? 26 : 56), d / 30), px = small ? 13 : 16, k = small ? .5 : 1, D = o.quiz ? [0, 20] : [0, 10, 20, 30];
    pen.fade(g, 0, 0, w, Y(0), '#dcecfb', '#f4f9fe'); pen.fade(g, 0, Y(0), w, h - Y(0), '#a5d2f0', '#5f9fd2', '#3f76ad');
    { const P = []; for (let x = 0; x <= w; x += 12) P.push([x, Y(0) + sin(x * .03 + (still ? 0 : m.t * 1.4)) * 3 * k]); pen.line(g, P, 'rgba(255,255,255,.85)', 4 * k); }
    pen.fade(g, 0, yb, w, h - yb, '#dcc79c', '#cdb583'); for (let i = 0; i < 5; i++) { const x = x0 + W * (.62 + i * .09); for (let j = 0; j < 3; j++) pen.line(g, [[x + j * 5 * k, yb], [x + j * 9 * k - 6 * k + sin(m.t + i) * 3 * k, yb - (26 + j * 9) * k]], ['#5fa06a', '#7fb77a', '#4b8a60'][j], 4 * k); }
    const bx = x0 + W * (small ? .46 : .42), rr = v => (small ? 11 : 23) * Math.cbrt(v);
    D.forEach(d => {
      const y = Y(d), v = 4 / M.deep(d) * (o.quiz ? .75 : 1); pen.line(g, [[x0 + (small ? 88 : 180), y], [x1, y]], 'rgba(255,255,255,.4)', 1.4, [6, 6]);
      pen.chip(g, `${d ? d + ' m' : '물 위'} ${num(M.deep(d))}기압`, x0 + 4, y, px, {al: 'left', c: '#2a5a8a'});
      if (o.quiz && !d && !o.done) { pen.text(g, '?', bx, y - (small ? 2 : 4), small ? 24 : 44, {w: 600, c: VOL}); return; }
      const r = rr(v); pen.dot(g, bx, y, r, 'rgba(255,255,255,.55)'); ring(g, bx, y, r, '#fff', small ? 1.8 : 3); oval(g, bx - r * .35, y - r * .38, r * .22, r * .15, '#fff', -.6);
      pen.chip(g, `${trim(o.quiz ? 6 / M.deep(d) : 4 / M.deep(d), 2)} cm³`, bx + r + (small ? 7 : 14), y, px, {al: 'left', c: VOL, W: w});
    });
    if (!still && !o.quiz) { const u = m.t % 5 / 5, d = 30 * (1 - u), r = rr(4 / M.deep(d)) * .9, x = x0 + W * (small ? .8 : .74) + sin(m.t * 3) * 5 * k; pen.dot(g, x, Y(d), r, 'rgba(255,255,255,.4)'); ring(g, x, Y(d), r, 'rgba(255,255,255,.95)', small ? 1.6 : 2.6); }
    /* 잠수부 */
    const X = x0 + W * (small ? .86 : .88), Yd = Y(o.quiz ? 20 : 29), s = k * 1.15, j = still ? 0 : sin(m.t * 4) * 5;
    pen.line(g, [[X + 20 * s, Yd + 4 * s], [X + 52 * s, Yd + (8 + j) * s]], '#26384a', 11 * s); pen.line(g, [[X + 20 * s, Yd + 6 * s], [X + 50 * s, Yd + (16 - j) * s]], '#26384a', 11 * s); pen.area(g, [[X + 50 * s, Yd + (6 + j) * s], [X + 76 * s, Yd + (2 + j * 1.6) * s], [X + 72 * s, Yd + (16 + j) * s]], '#f0a33a'); pen.area(g, [[X + 48 * s, Yd + (15 - j) * s], [X + 72 * s, Yd + (16 - j * 1.6) * s], [X + 66 * s, Yd + (28 - j) * s]], '#f0a33a');
    pen.box(g, X - 14 * s, Yd - 8 * s, 40 * s, 20 * s, 9 * s, '#34506e'); pen.box(g, X - 6 * s, Yd - 19 * s, 30 * s, 12 * s, 6 * s, '#e2b13c'); pen.dot(g, X - 23 * s, Yd - 2 * s, 11 * s, '#f1c7a1'); pen.box(g, X - 34 * s, Yd - 9 * s, 14 * s, 10 * s, 3 * s, '#26384a'); pen.box(g, X - 32 * s, Yd - 7 * s, 9 * s, 6 * s, 2 * s, '#bfe0f3'); pen.line(g, [[X - 6 * s, Yd + 8 * s], [X - 24 * s, Yd + 18 * s]], '#34506e', 8 * s);
  };
  /* 겨울과 여름의 바깥 공기 */
  const season = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 2 : 6), yb = h - (small ? 10 : 30), gap = small ? 8 : 20, cw = (x1 - x0 - gap) / 2, H = yb - y0, R = min(H * .27, cw * .3), k = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#eef4fb', '#fdfbf8');
    [[-3, '추운 아침 −3 °C', '#c9dcf2', '#f4f8fd', 0], [33, '더운 낮 33 °C', '#a9d3f2', '#fdf0da', 1]].forEach(([c, n, a, b, i]) => {
      const x = x0 + i * (cw + gap), cx = x + cw * .5; g.save(); g.beginPath(); g.roundRect(x, y0, cw, H, 12 * k); g.clip(); pen.fade(g, x, y0, cw, H, a, b); pen.box(g, x, yb - 16 * k, cw, 18 * k, 0, i ? '#a4c58f' : '#fff');
      const N = round(74 * 300 / M.K(c) * (i ? .86 : 1.12)); for (let j = 0; j < N; j++) pen.ball(g, x + rnd(j, 5) * cw, y0 + rnd(j, 6) * H, small ? 2.1 : 3.6, heat(i ? 60 : -40), .85);
      balloon(g, cx, y0 + H * .4, R, 100, m, {mol: 0}); g.restore();
      pen.chip(g, small ? n.replace('추운 아침', '아침').replace('더운 낮', '낮') : n, x + (small ? 6 : 14), y0 + (small ? 14 : 26), small ? 13 : 16, {al: 'left', c: i ? HEATT : '#2b5f9e'});
      if (m.ui.season === 2) pen.chip(g, `1 m³에 ${num(M.rho(c), 2)} kg`, cx, yb - (small ? 14 : 28), small ? 13 : 17, {c: C.ink});
    });
  };

  const air = {
    k: '열기구', nick: '열기구',
    s: {T: 127, V: 2000}, b: {T: 27, V: 2000}, act: 'T', cols: '1.15fr .95fr 1.05fr 1.15fr',
    n: {
      T: {i: 1, at: [0, 0], n: '풍선 속 공기의 온도', u: '°C', min: 27, max: 127, step: 10, x0: 27, c: HEAT, t: HEATT, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '풍선의 크기', u: 'm³', min: 1000, max: 4000, step: 500, x0: 0, c: VOL},
      x: {at: [1, 0], n: '공기가 늘어난 정도', u: '배', d: 2, fmt: x => trim(x, 2), c: FAST, f: s => M.heatV(1, 27, s.T), tag: () => '', lo: () => .9, e: s => `${tint(HEATT, kel(s.T))} ÷ 300 K`},
      r: {at: [2, 0], n: '속 공기 1 m³의 질량', u: 'kg', d: 3, fmt: x => trim(x, 3), c: RHO, f: s => M.rho(s.T), lo: () => 0, e: s => `1.2 kg ÷ ${tint(FAST, trim(M.heatV(1, 27, s.T), 2))}`},
      L: {at: [3, .5], n: '들어 올리는 질량', u: 'kg', c: LIFT, f: L2, lo: () => 0, tag: () => '', e: s => `(1.2 − ${tint(RHO, trim(M.rho(s.T), 3))}) × ${tint(VOL, num(s.V))}`},
    },
    l: [['T', 'x', '늘어나요'], ['x', 'r', '넘친 만큼 가벼워요'], ['r', 'L', '바깥 공기와의 차이'], ['V', 'L', '클수록 많이']],
    enter(m, st) { m.mem.p = m.mem.p || crowd(28); m.mem.a = st.k === '예상' ? 0 : m.mem.a ?? 0; m.mem.x = 1; },
    steps: [
      {
        k: '예상', h: '열기구 속 공기를 데우면<br>속 공기의 무게는 어떻게 될까요?', p: '열기구 풍선은 아래가 열려 있어요. 버너로 풍선 속 공기를 데워요.',
        s: {T: 27, V: 2000}, show: [], fix: 1, ui: {fly: 1, hide: 1}, ask: ['무거워진다', '그대로다', '가벼워진다'],
        a: {h: '속 공기가 가벼워져서<br>떠올라요', s: {T: 127}, show: [], ui: {fly: 1, hide: 0}, p: ['데우면 부푸니까 무거워질 것 같지요. 그런데 떠올랐어요. 속 공기가 가벼워졌어요.', '넣은 것은 열뿐이니 그대로일 것 같지요. 그런데 떠올랐어요. 풍선 아래가 열려 있어요.', '맞아요. 속 공기가 가벼워졌어요. 줄어든 공기는 어디로 갔을까요?']},
        go: '왜 가벼워질까요?',
      },
      {
        k: '늘어나기', h: '압력이 그대로면<br>데운 만큼 부피가 늘어요', p: '피스톤이 자유로우면 안팎의 압력이 같아질 때까지 밀려나요. 300 K에서 400 K로 1.33배 데우면 부피도 1.33배예요.',
        s: {T: 127, V: 2000}, show: ['x'], lit: ['T', 'x'], fix: 1, ui: {syr: 1},
      },
      {
        k: '넘친 공기', h: '늘어난 공기가 아래로 넘쳐<br>속 공기가 성글어져요', p: '풍선의 크기는 정해져 있어요. 그래서 늘어난 만큼 아래로 빠져나가요. 1 m³에 1.2 kg이던 공기가 0.9 kg이 돼요.',
        s: {T: 127, V: 2000}, show: ['x', 'r'], lit: ['x', 'r'], fix: 1, ui: {fly: 1, mol: 1, out: 1, spill: 1, hide: 1},
      },
      {
        k: '뜨는 힘', h: '바깥 공기보다 600 kg 가벼워서<br>600 kg을 들어 올려요', p: '풍선 크기만큼의 바깥 공기는 2400 kg, 속 공기는 1800 kg이에요. 그 차이만큼 바구니와 사람, 풍선 천을 들 수 있어요.',
        s: {T: 127, V: 2000}, fix: 1, ui: {fly: 1, mol: 1, card: 1},
      },
      {
        k: '잠수부', h: '반대로 압력이 줄면<br>부피가 커져요', p: '물속 30 m에서 내쉰 1 cm³의 공기 방울은 물 위에서 4 cm³가 돼요. 그래서 잠수부는 올라올 때 숨을 참으면 안 돼요. 허파 속 공기가 부풀거든요.',
        s: {T: 127, V: 2000}, show: [], lit: [], fix: 1, ui: {sea: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (L2(s) >= LOAD - .5 ? `${num(L2(s))} kg까지 들 수 있어서<br>600 kg 열기구가 떠올라요` : `${num(L2(s))} kg밖에 못 들어서<br>600 kg 열기구가 뜨지 않아요`), p: '온도와 풍선의 크기를 바꿔 보세요. 바구니와 사람, 풍선 천을 모두 더한 질량은 600 kg이에요.',
        s: {T: 97, V: 2500}, ui: {fly: 1, mol: 1, card: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '물속 20 m의 2 cm³ 공기 방울은<br>물 위에서 몇 cm³가 될까요?', p: '물속 20 m의 압력은 3기압, 물 위는 1기압이에요. 물의 온도는 같다고 봐요.',
            s: {T: 27, V: 2000}, b: {T: 27, V: 2000}, show: [], lit: [], keep: 1, fix: 1, ui: {sea: 2}, after: {sea: 3}, ask: ['약 0.7 cm³', '3 cm³', '6 cm³'], ok: 2,
            yes: '맞았어요. 6 cm³예요', yp: '온도가 그대로면 압력 × 부피가 그대로예요. 3 × 2 = 1 × 6이에요.',
            why: ['누르는 압력이 줄었어요. 방울은 커질까요, 작아질까요?', '압력이 3분의 1이 됐어요. 부피는 몇 배가 될까요?', ''],
          },
          {
            h: '3000 m³ 풍선으로<br>800 kg을 띄워 보세요', p: '온도를 맞추고 띄우기를 눌러 보세요.',
            s: {T: 77, V: 3000}, b: {T: 77, V: 3000}, show: [], fix: ['V'], ui: {fly: 1, mol: 1, hide: 1, load: 800, goal: 1}, btn: '띄우기', throw: m => { m.ui.hide = 0; return 1.8; }, after: {hide: 0, card: 1}, ok: m => L2(m.s) >= 800,
            yes: ({s}) => `맞았어요. ${num(s.T)} °C면 떠올라요`, yp: ({s}) => `속 공기 1 m³가 ${trim(M.rho(s.T), 3)} kg으로 가벼워져 ${num(L2(s))} kg까지 들어요. 실제 열기구의 속 공기도 100 °C쯤이에요.`,
            no: ({s, ui}) => { ui.hide = 1; return `${num(L2(s))} kg밖에 못 들어요. 속 공기가 더 가벼워야 해요.`; },
          },
          {
            h: '열기구는 언제<br>더 쉽게 뜰까요?', p: '풍선 속 공기를 똑같이 100 °C로 데웠어요.',
            s: {T: 97, V: 2000}, b: {T: 97, V: 2000}, show: [], lit: [], keep: 1, fix: 1, ui: {season: 1}, after: {season: 2}, ask: ['추운 겨울 아침', '더운 여름 낮', '언제나 똑같다'], ok: 0,
            yes: '맞았어요. 추운 겨울 아침이에요', yp: '바깥 공기도 차가울수록 촘촘해서 무거워요. 바깥과 속의 차이가 클수록 많이 들어 올려요.',
            why: ['', '더운 날에는 바깥 공기도 늘어나 가벼워요. 속 공기와 차이가 줄어요.', '들어 올리는 힘은 바깥 공기와 속 공기의 차이예요. 바깥 공기도 온도에 따라 달라져요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem; if (q.p && q.gw && m.ui.syr) fly(q.p, e, m.s.T, q.gw, q.gh, m.small);
      q.a = (q.a ?? 0) + clamp((q.want ?? 0) - (q.a ?? 0), -e * .55, e * .55); q.x = (q.x ?? 1) + clamp(M.heatV(1, 27, m.s.T) - (q.x ?? 1), -e * .2, e * .2);
    },
    draw(g, w, h, m) {
      const {s, ui, A, small, fs} = m;
      if (ui.syr) {
        const V = still ? M.heatV(1, 27, s.T) : m.mem.x ?? 1, G = syringe(g, w, h, m, {c: 27 + (V - 1) * 300, V, P: 1, free: 1, was: 1, kel: 1}), px = small ? 13 : 16;
        if (!small) { pen.text(g, '속 공기가 미는 힘', G.bx + G.L * V / 2 - 8, G.by - G.bh / 2 - 24, px, {al: 'right', c: PUSH, w: 600}); pen.text(g, '바깥 공기가 미는 힘', G.bx + G.L * V / 2 + 24, G.by - G.bh / 2 - 24, px, {al: 'left', c: '#55636f', w: 600}); }
        return;
      }
      if (ui.sea) sea(g, w, h, m, {quiz: ui.sea > 1, done: ui.sea === 3});
      else if (ui.season) season(g, w, h, m);
      else flight(g, w, h, m, {mol: ui.mol, out: ui.out, spill: ui.spill, card: ui.card, hide: ui.hide, goal: ui.goal});
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('M22-02', {parts: [can, air]});
})();
