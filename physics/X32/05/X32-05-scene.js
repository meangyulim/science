/* X32-05 이상 기체의 분배 함수: ① 열적 물질파의 크기와 겹침(공기, 루비듐, 금속 속 전자) ② 자리와 운동량의 칸을 세어 자유 에너지 · 압력 · 엔트로피까지.
   겹침을 보이는 그림(루비듐, 지도)은 물질파와 사이 거리의 비율이 실제와 같다. 원자의 빠르기는 보기 좋게 바꿨다. 계산은 X32-05-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.X32_05;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, exp, hypot, log10} = Math, TAU = PI * 2;
  const SHADE = 'rgba(55,50,120,.16)', BGA = '231,234,250', BGB = '251,251,255';
  const TEMP = C.red, WAVE = C.plum, MANY = C.blue, OVER = C.orange, OVERT = C.orangeT, KIND = '#7b5a2e', GREY = '#8b97a2', COLD = '#2f6fc0', FREE = C.green, CELL = C.plum;
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  /* 바탕. 넓은 화면에서 글이 놓이는 쪽은 아래 색으로 덮는다 */
  const back = (g, w, h, m, a = BGA, b = BGB) => {
    pen.fade(g, 0, 0, w, h, `rgb(${a})`, `rgb(${b})`);
    const x0 = m.A.x0;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${b},1)`); s.addColorStop(1, `rgba(${b},0)`);
    g.fillStyle = `rgb(${b})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리. tall 은 판을 그리는 높이의 위 끝(넓은 화면에서 너무 길쭉해지지 않게) */
  const room = (m, tall = 999) => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 14), y1 = h - (small ? 6 : 24), H = min(tall, y1 - y0); return {x, y: y0 + (y1 - y0 - H) / 2, w: x1 - x, h: H}; };
  const split = (R, m, k) => { const gap = m.small ? 6 : 16, a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const px = m => (m.small ? 13 : 15);
  /* 위첨자가 있는 글: 10^{23}, 아래첨자: T_{c} */
  const cut = t => t.split(/([\^_]\{[^}]*\})/).filter(Boolean).map(a => (/^[\^_]\{/.test(a) ? {t: a.slice(2, -1), up: a[0] === '^' ? -1 : 1} : {t: a}));
  const richW = (g, t, p, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? p * .7 : p, w), 0);
  const rich = (g, t, x, y, p, o = {}) => {
    const W = richW(g, t, p, o.w || 400), L = cut(t);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    for (const a of L) { const q = a.up ? p * .7 : p; pen.text(g, a.t, X, a.up ? y + p * (a.up < 0 ? -.34 : .28) : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 400); }
    return W;
  };
  const pill = (g, m, t, x, y, c, o = {}) => {
    const p = m.small ? o.ps || 13 : o.px || 16, W = richW(g, t, p) + p * 1.1, h = p * 1.75;
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    X = clamp(X, 5, m.w - W - 5);
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore();
    rich(g, t, X + p * .55, y + .5, p, {al: 'left', w: 600, halo: 0, c});
    return {x: X, w: W, h};
  };
  const note = (g, m, t, x, y, al = 'right') => rich(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  /* 그래프 판. o: x [처음, 끝], y [처음, 끝], xt·yt 눈금 [[값, 글]], xn·yn 축 이름, xc·yc 색 */
  const axes = (g, m, Q, o) => {
    const {small} = m, p = px(m), l = o.l ?? (small ? 30 : 54), r = small ? 12 : 26, t = o.t ?? (small ? 27 : 50), b = o.b ?? (small ? 36 : 54), [x0, x1] = o.x, [y0, y1] = o.y;
    const X = v => Q.x + l + (Q.w - l - r) * (v - x0) / (x1 - x0), Y = v => Q.y + Q.h - b - (Q.h - t - b) * (v - y0) / (y1 - y0);
    if (!o.bare) card(g, Q.x, Q.y, Q.w, Q.h);
    for (const [v, s] of o.yt || []) { pen.line(g, [[X(x0), Y(v)], [X(x1), Y(v)]], '#ebeaee', 1.2); rich(g, s, X(x0) - (small ? 5 : 9), Y(v), p, {al: 'right', halo: 0, c: C.soft}); }
    for (const [v, s] of o.xt || []) { pen.line(g, [[X(v), Y(y0)], [X(v), Y(y0) + 4]], '#98a2ac', 1.4); rich(g, s, X(v), Y(y0) + (small ? 11 : 17), p, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(x0), Y(y1)], [X(x0), Y(y0)], [X(x1), Y(y0)]], '#8b97a2', 1.8);
    if (o.yn) rich(g, o.yn, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), p, {al: 'left', halo: 0, w: 600, c: o.yc || C.soft});
    if (o.xn) rich(g, o.xn, Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 15), p, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    /* f 를 a 부터 b 까지 촘촘히 잇는다 */
    const path = (f, a, c, n = 160) => Array.from({length: n + 1}, (_, i) => { const v = a + (c - a) * i / n; return [X(v), Y(f(v))]; });
    return {X, Y, path, x0: X(x0), x1: X(x1), y0: Y(y0), y1: Y(y1)};
  };
  const mark = (g, m, x, y, c, r = 1) => { const q = (m.small ? 5 : 8.5) * r; pen.dot(g, x, y, q, '#fff'); pen.dot(g, x, y, q * .74, c); };
  /* 탄성 충돌하는 알갱이들(질량이 같은 공). v 는 대표 빠르기(px/초), now 는 장면의 시각. wall 이 1 이면 가운데에 칸막이가 있다 */
  const swarm = (m, id, W, H, n, r, v, now, wall) => {
    const k = `${n}|${round(r)}|${m.small}`, rn = (i, q) => { const z = sin(i * 12.9898 + q * 78.233 + 4.1) * 43758.5453; return z - floor(z); };
    let G = m.mem[id];
    if (!G || G.k !== k) {
      const c = wall ? n / 2 : max(1, round(sqrt(n * W / H))), q = Math.ceil(n / c);
      G = m.mem[id] = {k, t: now, L: Array.from({length: n}, (_, i) => { const a = rn(i, 3) * 6.2832, s = .55 + .9 * rn(i, 4); return {x: clamp(W * ((i % c) + .5 + .5 * (rn(i, 1) - .5)) / c, r, max(r, W - r)), y: clamp(H * (floor(i / c) + .5 + .5 * (rn(i, 2) - .5)) / q, r, max(r, H - r)), u: cos(a) * s, w: sin(a) * s, i}; })};
    }
    let e = clamp(now - G.t, 0, .06);
    G.t = now;
    for (; e > 1e-6; e -= .02) {
      const d = min(e, .02) * v;
      for (const p of G.L) { p.x += p.u * d; p.y += p.w * d; if (p.x < r) { p.x = r; p.u = abs(p.u); } if (p.x > W - r) { p.x = W - r; p.u = -abs(p.u); } if (p.y < r) { p.y = r; p.w = abs(p.w); } if (p.y > H - r) { p.y = H - r; p.w = -abs(p.w); } if (wall) { if (!p.s) p.s = p.x < W / 2 ? -1 : 1; if (p.s < 0 && p.x > W / 2 - r) { p.x = W / 2 - r; p.u = -abs(p.u); } if (p.s > 0 && p.x < W / 2 + r) { p.x = W / 2 + r; p.u = abs(p.u); } } else p.s = 0; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = G.L[i], b = G.L[j], x = b.x - a.x, y = b.y - a.y, D = x * x + y * y; if (D > 4 * r * r || D < 1e-6) continue; const s = sqrt(D), nx = x / s, ny = y / s, q = (a.u - b.u) * nx + (a.w - b.w) * ny, o = (2 * r - s) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (q > 0) { a.u -= q * nx; a.w -= q * ny; b.u += q * nx; b.w += q * ny; } }
    }
    return G.L;
  };
  const KC = ['#4f86cf', '#b45a86', '#b98a1a'], KN = M.KIND.map(k => k.n);
  const heat = T => { const q = log10(T); return q < 1 ? lerp([40, 86, 190], [60, 124, 212], (q + 7) / 8) : q < 1.9 ? lerp([60, 124, 212], [150, 86, 170], (q - 1) / .9) : q < 2.48 ? lerp([150, 86, 170], [206, 66, 56], (q - 1.9) / .58) : lerp([206, 66, 56], [230, 104, 24], (q - 2.48) / .22); };
  /* 세 자리까지 적는 온도와 길이 */
  const sig = v => (v >= 99.5 ? num(v) : v >= 9.95 ? num(v, v % 1 > .04 ? 1 : 0).replace(/\.0$/, '') : trim(v, 2));
  const TX = T => (T < .99e-6 ? [T * 1e9, 'nK'] : T < .99e-3 ? [T * 1e6, 'μK'] : T < .99 ? [T * 1e3, 'mK'] : [T, 'K']), TW = T => { const [v, u] = TX(T); return `${sig(v)} ${u}`; };
  const LX = x => (x < .995e-9 ? [x * 1e12, 'pm'] : x < .995e-6 ? [x * 1e9, 'nm'] : [x * 1e6, 'μm']), two = v => (v >= 99.5 ? num(v) : v >= 9.95 ? num(v) : num(v, 1)), LW = x => { const [v, u] = LX(x); return `${two(v)} ${u}`; };
  const parts = v => { let e = floor(log10(v) + 1e-9), a = v / 10 ** e; if (a >= 9.95) { a /= 10; e++; } return [a, e]; }, UP = e => String(e).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const sciU = (v, d = 1) => { const [a, e] = parts(v); return e > -3 && e < 4 ? (v >= 99.5 ? num(v) : v >= 9.95 ? num(v) : num(v, v < .1 ? 3 : v < 1 ? 2 : 1)) : `${trim(a, d)} × 10${UP(e)}`; }, sciC = (v, d = 1) => { const [a, e] = parts(v); return e > -3 && e < 4 ? sciU(v, d) : `${trim(a, d)} × 10^{${String(e).replace('-', '−')}}`; };
  /* 물질파 구름: 가운데가 진하고 둘레에 물결이 몇 줄 보인다. R 은 반지름(물질파의 절반) */
  const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const cloud = (g, x, y, R, c, o = {}) => {
    if (R < 1.5) { pen.dot(g, x, y, max(.8, R), c); return; }
    const s = g.createRadialGradient(x, y, 0, x, y, R * 1.25), a = o.a ?? .62; s.addColorStop(0, rgba(c, a)); s.addColorStop(.45, rgba(c, a * .52)); s.addColorStop(.8, rgba(c, a * .16)); s.addColorStop(1, rgba(c, 0)); pen.dot(g, x, y, R * 1.25, s);
    if (R > 7) for (let i = 0; i < 3; i++) { const q = ((i / 3 + (o.ph || 0) * .35) % 1); ring(g, x, y, R * 1.1 * q, rgba(c, .5 * sin(q * PI) ** 2), max(1, R * .05)); }
  };
  const glass = (g, x, y, w, h, c, k) => { pen.box(g, x - 7 * k, y - 7 * k, w + 14 * k, h + 14 * k, 12 * k, '#a9b3cc'); pen.box(g, x, y, w, h, 7 * k, '#fdfdff'); g.save(); g.globalAlpha = .1; pen.box(g, x, y, w, h, 7 * k, c); g.restore(); };
  /* 온도계. q 는 0~1 */
  const thermo = (g, x, y, h, q, c, k) => { const r = 11 * k; pen.box(g, x - r * .62, y, r * 1.24, h, r * .6, '#fff'); frame(g, x - r * .62, y, r * 1.24, h, r * .6, '#a9b3cc', 1.8); const H = (h - r) * (.04 + .92 * clamp(q, 0, 1)); pen.box(g, x - r * .34, y + h - H, r * .68, H + r * .5, r * .3, c); pen.dot(g, x, y + h + r * .6, r * 1.18, '#a9b3cc'); pen.dot(g, x, y + h + r * .6, r * .88, c); };

  /* ══ 1. 물질파 ══ */
  const T1 = s => M.temp(s.T), N1 = s => M.dens(s.n), D1 = s => M.over(T1(s), N1(s), s.kind);
  /* 1-1. 식어 가는 기체 */
  const cooling = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), k = small ? .55 : 1, W = R.w * (small ? .76 : .78), q = still ? 1 : key(m.t, [[0, 0], [.8, 0], [5.4, 1], [8.2, 1], [8.9, 0]]), T = 300 * .01 ** q, c = heat(T), x0 = R.x + 8 * k, y0 = R.y + 8 * k, w = W - 16 * k, h = R.h - 16 * k, n = small ? 7 : 9, big = sqrt(w * h / n) * .5;
    mem.v = sqrt(T / 300); glass(g, x0, y0, w, h, c, k); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    const L = swarm(m, 'cool', w, h, n, small ? 9 : 17, h * .36, mem.go); if (done) for (const p of L) cloud(g, x0 + p.x, y0 + p.y, big * .1 * sqrt(300 / T), '#8a4fb0', {ph: mem.ph}); for (const p of L) pen.ball(g, x0 + p.x, y0 + p.y, small ? 4 : 7, c); g.restore();
    const tx = R.x + W + (R.w - W) / 2; thermo(g, tx, R.y + (small ? 32 : 62), R.h - (small ? 54 : 110), (log10(T) + .2) / 2.9, c, small ? .8 : 1.3); pen.text(g, `${num(T)} K`, tx, R.y + (small ? 14 : 30), small ? 15 : 24, {halo: 0, w: 600, c});
    if (!done) pill(g, m, '물질파의 크기는?', x0 + w / 2, y0 + (small ? 16 : 30), WAVE, {px: 18}); else note(g, m, '구름은 실제보다 크게 그렸어요', x0 + w - (small ? 5 : 12), y0 + h - (small ? 11 : 18));
  };
  /* 1-2. 물결을 하나씩 더하기 */
  const NR = 6, ADD = [[0, 0], [.5, 0], [3, 1], [4.6, 1], [4.61, 0], [5, 0], [7.4, 1], [9, 1]];
  const pileUp = (g, m) => {
    const {small} = m, R = room(m, 590), t = still ? 8.5 : m.t % 9, cold = t >= 4.605, s = cold ? 1.05 : 2.9, q = still ? 1 : key(t, ADD) * NR, lam = sqrt(TAU) / s, col = cold ? COLD : TEMP; card(g, R.x, R.y, R.w, R.h);
    const x0 = R.x + (small ? 64 : 150), x1 = R.x + R.w - (small ? 10 : 30), top = R.y + (small ? 24 : 54), hs = R.h * (small ? .36 : .36), rh = (R.h - hs - (small ? 30 : 76)) / NR, X = u => mix(x0, x1, (u + 3.2) / 6.4), N = 220; g.save(); g.beginPath(); g.rect(x0, R.y, x1 - x0, R.h); g.clip();
    for (let j = 0; j < NR; j++) { const on = clamp(q - j, 0, 1), p = (j + .5) * s / 2, a = exp(-p * p / (2 * s * s)), y = top + rh * (j + .5); pen.line(g, [[x0, y], [x1, y]], '#ecebf4', 1); pen.line(g, Array.from({length: N + 1}, (_, i) => { const u = -3.2 + 6.4 * i / N; return [X(u), y - cos(p * u) * a * rh * .42]; }), on > 0 ? rgba(cold ? '#2f6fc0' : '#c23a2b', .25 + .6 * on) : '#d8d9e4', small ? 1.5 : 2.4); }
    const yb = R.y + R.h - (small ? 22 : 46), H = hs - (small ? 30 : 62); pen.line(g, [[X(0), R.y + (small ? 20 : 44)], [X(0), yb]], 'rgba(86,100,114,.35)', 1.4, [4, 4]); const Q = Array.from({length: N + 1}, (_, i) => { const u = -3.2 + 6.4 * i / N; return [X(u), yb - H * M.pile(u, s, max(.001, q * s / 2), 40)]; }); pen.area(g, [[x0, yb], ...Q, [x1, yb]], 'rgba(160,58,148,.14)'); pen.line(g, Q, WAVE, small ? 2.6 : 4.4); pen.line(g, [[x0, yb], [x1, yb]], '#b9b8cc', 1.6); g.restore();
    pen.text(g, cold ? '차가운 기체' : '뜨거운 기체', R.x + (small ? 7 : 18), R.y + (small ? 13 : 28), small ? 13 : 19, {al: 'left', halo: 0, w: 600, c: col}); pen.text(g, '느린 물결', x0 - (small ? 5 : 14), top + rh * .5, px(m), {al: 'right', halo: 0, c: C.soft}); pen.text(g, '빠른 물결', x0 - (small ? 5 : 14), top + rh * (NR - .5), px(m), {al: 'right', halo: 0, c: C.soft}); pen.text(g, q > NR - .02 ? '모두 더함' : '더하는 중', x0 - (small ? 5 : 14), yb - H * .45, px(m), {al: 'right', halo: 0, w: 600, c: WAVE});
    if (q > NR - .02) { const y = yb + (small ? 9 : 20); pen.span(g, X(-lam / 2), y, X(lam / 2), y, WAVE, small ? 2 : 3, small ? 4 : 6); pen.text(g, 'λ', X(lam / 2) + (small ? 9 : 18), y, small ? 15 : 21, {al: 'left', halo: 0, w: 600, c: WAVE}); }
  };
  /* 1-3. 지수 자 위의 세 알갱이 */
  const ruler = (g, m) => {
    const {small, mem} = m, R = room(m, 560), q = still ? 2 : key(m.t, [[0, 0], [1.2, 0], [2.4, 1], [3.8, 1], [5, 2], [7.9, 2], [8.7, 0]]), T = 300 * .01 ** q; card(g, R.x, R.y, R.w, R.h); const x0 = R.x + (small ? 54 : 104), x1 = R.x + R.w - (small ? 20 : 56), yb = R.y + R.h - (small ? 42 : 86), top = R.y + (small ? 30 : 66), X = v => mix(x0, x1, (log10(v) + 11.4) / (small ? 6.9 : 6.2)), lh = (yb - top) / 3;
    pen.text(g, TW(10 ** log10(T)), R.x + R.w / 2, R.y + (small ? 15 : 32), small ? 17 : 27, {halo: 0, w: 600, c: heat(T)}); for (let e = -11; e <= -6; e++) { pen.line(g, [[X(10 ** e), top], [X(10 ** e), yb]], '#eeeef6', 1.4); } pen.line(g, [[x0, yb], [x1 + 6, yb]], '#8b97a2', 1.8);
    [[1e-11, '10 pm'], [1e-10, ''], [1e-9, '1 nm'], [1e-8, ''], [1e-7, '100 nm'], [1e-6, '']].forEach(([v, s]) => { pen.line(g, [[X(v), yb], [X(v), yb + (small ? 4 : 7)]], '#8b97a2', 1.6); pen.text(g, s, X(v), yb + (small ? 12 : 21), px(m), {halo: 0, c: C.soft}); }); pen.text(g, '↑ 원자', X(1e-10), yb + (small ? 28 : 48), px(m), {halo: 0, c: KIND}); pen.text(g, small ? '↑ 세균' : '↑ 세균', X(1e-6), yb + (small ? 28 : 48), px(m), {halo: 0, c: KIND});
    [1, 0, 2].forEach((k, i) => { const y = top + lh * (i + .5), a = X(M.lam(300, k)), b = X(M.lam(T, k)), r = lh * (.2 + .075 * q) * (k === 2 ? 1.25 : 1); pen.text(g, KN[k], R.x + (small ? 7 : 20), y, small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: KC[k]}); pen.line(g, [[x0, y], [x1, y]], '#f0f0f6', 1.4); if (b > a + 3) pen.line(g, [[a, y], [b, y]], rgba(KC[k], .35), small ? 5 : 9); pen.dot(g, a, y, small ? 3 : 5, rgba(KC[k], .6)); cloud(g, b, y, r, KC[k], {a: .8, ph: mem.ph}); pen.dot(g, b, y, small ? 2.6 : 4.4, KC[k]); pen.text(g, LW(M.lam(T, k)), b + r * 1.25 + (small ? 3 : 6), y - (small ? 0 : 0), small ? 13 : 18, {al: 'left', c: KC[k], w: 600, halo: 4}); });
  };
  /* 1-4. 공기 속으로 확대 */
  const NEAR = [[0, 0, .5], [3.1, 1.3, 2.1], [-2.6, 2.3, 1], [-3.3, -1.1, .2], [.9, -3.3, 2.6], [4.3, -2.4, 1.4], [1.2, 4.3, .8], [-.9, -5.9, 1.9], [6.6, 1.7, 2.9], [-6.2, .9, .4], [-5.3, -4, 1.2], [5.3, 4.6, .1], [-5.6, 4.7, 2.3], [8.1, -1.9, .9], [-9.1, 2.2, 1.7], [-8.6, -2.6, 2.4], [9.3, 4, .6]];
  const zoomIn = (g, m) => {
    const {small, mem} = m, R = room(m, 590), q = still ? 0 : key(m.t, [[0, 0], [1.5, 0], [4.6, 1], [7.6, 1], [9, 0]]), f = mix(log10(R.w / R.h * 9.5), log10(.11), q), wd = 10 ** f, z = R.w / wd, cx = R.x + R.w / 2, cy = R.y + R.h / 2; g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); g.fillStyle = '#fdfdff'; g.fillRect(R.x, R.y, R.w, R.h);
    const P = NEAR.map(([x, y, a], i) => [cx + (x + (i ? .12 * sin(mem.ph * .7 + i * 2) : 0)) * z, cy + (y + (i ? .12 * cos(mem.ph * .6 + i) : 0)) * z, a + (i ? mem.ph * .5 * (i % 2 ? 1 : -1) : 0)]), r = .105 * z;
    faint(g, 1 - q * 2.5, () => { pen.line(g, [[P[0][0], P[0][1]], [P[1][0], P[1][1]]], MANY, small ? 2 : 3.4); }); P.forEach(([x, y, a], i) => { if (x < R.x - 400 || x > R.x + R.w + 400) return; if (i && q > .8) return; const al = i ? 1 : clamp(1.15 - q * .95, .16, 1); const two = [-1, 1].map(d => [x + d * cos(a) * r * .52, y + d * sin(a) * r * .52]); if (al >= 1) for (const c of two) pen.ball(g, c[0], c[1], r, '#7fa6dc'); else { g.fillStyle = rgba('#7fa6dc', al * .8); g.beginPath(); for (const c of two) { g.moveTo(c[0] + r, c[1]); g.arc(c[0], c[1], r, 0, TAU); } g.fill('nonzero'); } }); cloud(g, P[0][0], P[0][1], max(1.6, .0095 * z), '#a03a94', {a: .9, ph: mem.ph}); g.restore();
    faint(g, 1 - q * 2.5, () => pill(g, m, '이웃까지 3.4 nm', mix(P[0][0], P[1][0], .5) + (small ? 4 : 10), mix(P[0][1], P[1][1], .5) + (small ? 17 : 30), MANY, {px: 17})); faint(g, q * 4 - 3, () => { const y = cy + .0095 * z * 1.35 + (small ? 8 : 16); pen.span(g, cx - .0095 * z, y, cx + .0095 * z, y, WAVE, small ? 2.2 : 3.6); pill(g, m, '물질파 0.019 nm', cx, y + (small ? 18 : 30), WAVE, {px: 18}); });
    const u = wd > 5 ? 1 : wd > .5 ? .1 : .01, L = u * z, xb = R.x + R.w - (small ? 12 : 26), y = R.y + R.h - (small ? 12 : 28); { const W0 = max(L, small ? 50 : 66); pen.box(g, xb - W0 - 8, y - (small ? 23 : 36), W0 + 16, small ? 32 : 50, 6, 'rgba(255,255,255,.92)'); pen.span(g, xb - W0 / 2 - L / 2, y, xb - W0 / 2 + L / 2, y, C.ink, 2.4, 5); pen.text(g, `${trim(u, 2)} nm`, xb - W0 / 2, y - (small ? 13 : 20), px(m), {w: 600}); } pill(g, m, small ? '300 K 질소' : '300 K, 1기압의 질소 분자', R.x + (small ? 6 : 14), R.y + (small ? 16 : 28), '#3f6fb5', {al: 'left', px: 17});
  };
  /* 실제 비율로 그린 상자: 원자 사이 거리와 물질파 */
  const truth = (g, m, B, n, ratio, kind, o = {}) => {
    const {small, mem} = m, d = sqrt(B.w * B.h / n), R = d * ratio / 2, c = KC[kind], L = swarm(m, 'truth' + n, B.w, B.h, n, d * .2, B.h * .3, mem.go); g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, 10); g.clip();
    if (R * 1.25 < d * 4) for (const p of L) cloud(g, B.x + p.x, B.y + p.y, R, c, {ph: mem.ph, a: ratio > 1 ? .5 : .66}); else { g.fillStyle = rgba(c, .5); g.fillRect(B.x, B.y, B.w, B.h); } if (o.dot !== 0) for (const p of L) pen.dot(g, B.x + p.x, B.y + p.y, max(1.6, d * .035), rgba(c, .95)); g.restore(); return {d, R};
  };
  const meter = (g, m, Q, v, lo, hi) => {
    const {small} = m; card(g, Q.x, Q.y, Q.w, Q.h); const x = Q.x + Q.w * (small ? .58 : .52), bw = small ? 16 : 34, y0 = Q.y + (small ? 34 : 70), y1 = Q.y + Q.h - (small ? 14 : 32), Y = e => mix(y1, y0, (e - lo) / (hi - lo)), e = clamp(log10(v), lo, hi); pen.text(g, small ? '겹침' : '겹침 nλ³', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), px(m) + (small ? 0 : 3), {halo: 0, w: 600, c: OVERT}); g.fillStyle = 'rgba(217,100,12,.1)'; g.fillRect(x - bw / 2, Y(hi), bw, Y(0) - Y(hi)); pen.box(g, x - bw / 2, Y(hi), bw, y1 - Y(hi), 4, 'rgba(120,120,160,.12)'); pen.box(g, x - bw / 2, Y(e), bw, max(1, y1 - Y(e)), 3, e > 0 ? OVER : '#e9ad78');
    for (let i = lo; i <= hi; i++) { pen.line(g, [[x - bw / 2 - 5, Y(i)], [x - bw / 2, Y(i)]], '#8b97a2', 1.4); rich(g, i > -3 && i < 3 ? trim(10 ** i, 2) : `10^{${i < 0 ? '−' + -i : i}}`, x - bw / 2 - (small ? 7 : 11), Y(i), px(m), {al: 'right', halo: 0, c: i ? C.soft : OVERT, w: i ? 400 : 700}); } pen.line(g, [[x - bw / 2 - 3, Y(0)], [x + bw / 2 + (small ? 6 : 14), Y(0)]], OVERT, small ? 2 : 3); mark(g, m, x + bw / 2 + (small ? 5 : 11), Y(e), OVER, .7);
  };
  const overlap = (g, m) => {
    const {small, mem} = m, R = room(m, 580), [L, Q] = split(R, m, small ? .74 : .76), q = still ? .75 : key(m.t, [[0, 0], [.9, 0], [6, 1], [8.3, 1], [9, 0]]), T = 1e-5 * .01 ** q, v = M.over(T, 2.5e19, 1); mem.v = .25 + .75 * sqrt(T / 1e-5); const B = {x: L.x, y: L.y, w: L.w, h: L.h - (small ? 26 : 52)}, y = L.y + L.h - (small ? 9 : 20); card(g, B.x, B.y, B.w, B.h, 12, '#fdfdff'); truth(g, m, B, small ? 14 : 18, M.lam(T, 1) / M.gap(2.5e19), 1); meter(g, m, Q, v, -3, 1);
    pen.text(g, TW(T), L.x + (small ? 4 : 10), y, small ? 15 : 23, {al: 'left', halo: 0, w: 700, c: TEMP}); pen.text(g, v > 1 ? '한 덩어리로 겹쳐요' : '따로따로 날아요', L.x + L.w - (small ? 4 : 10), y, small ? 14 : 20, {al: 'right', halo: 0, w: 600, c: v > 1 ? OVERT : C.soft});
  };
  /* 1-6. 온도–밀도 지도 */
  const EN = [18, 29], ET = [-8, 3], mview = m => split(room(m, 590), m, m.small ? .4 : .44);
  const mbox = m => { const Q = mview(m)[1], {small} = m, l = small ? 43 : 64, r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54; return {x: Q.x + l, y: Q.y + t, w: Q.w - l - r, h: Q.h - t - b}; };
  const mgrip = m => { const B = mbox(m); return {id: 'p', x: B.x + B.w * (log10(N1(m.s)) - EN[0]) / 11, y: B.y + B.h * (1 - (log10(T1(m.s)) - ET[0]) / 11), r: m.small ? 30 : 42, B}; };
  const map = (g, m) => {
    const {s, small} = m, [L, Q] = mview(m), k = round(s.kind), c = KC[k], T = T1(s), n = N1(s), D = axes(g, m, Q, {x: EN, y: ET, xt: [18, 22, 26].map(e => [e, `10^{${e}}`]), yt: [[-6, '1 μK'], [-3, '1 mK'], [0, '1 K'], [2.477, '300 K']], yn: '온도', yc: TEMP, xn: '1 m^{3}에 든 수', xc: MANY, l: small ? 43 : 64}), E = e => log10(M.touch(10 ** e, k));
    g.save(); g.beginPath(); g.rect(D.x0, D.y1, D.x1 - D.x0, D.y0 - D.y1); g.clip(); pen.area(g, [[D.x0, D.Y(E(18))], [D.X(29), D.Y(E(29))], [D.X(29), D.y0 + 500], [D.x0, D.y0 + 500]], rgba(c, .16)); pen.line(g, [[D.x0, D.Y(E(18))], [D.X(29), D.Y(E(29))]], c, small ? 2.4 : 4); g.restore();
    pen.text(g, '고전 기체', D.X(k === 2 ? 20.5 : 21), D.Y(k === 2 ? 1.8 : -1.1), px(m) + (small ? 0 : 2), {c: C.soft, w: 600}); pen.text(g, '양자 기체', D.X(k === 2 ? 25.5 : small ? 26.2 : 26.6), D.Y(k === 2 ? -3 : -6.2), px(m) + (small ? 0 : 2), {c, w: 600});
    const F = M.KIND[k], fx = D.X(log10(F.d)), fy = D.Y(log10(F.T)); ring(g, fx, fy, small ? 6 : 10, KIND, small ? 2 : 3); pen.text(g, small ? ['공기', '얼린 기체', '구리 속'][k] : F.s, k === 1 ? fx + (small ? 10 : 17) : fx - (small ? 10 : 17), fy + (k === 1 ? (small ? 7 : 12) : k === 0 ? (small ? -14 : -24) : (small ? 14 : 24)), px(m), {al: k === 1 ? 'left' : 'right', c: KIND, w: 600});
    const B = {x: L.x, y: L.y, w: L.w, h: L.h - (small ? 42 : 78)}; card(g, B.x, B.y, B.w, B.h, 12, '#fdfdff'); m.mem.v = clamp(.25 + .11 * (log10(T) + 7), .25, 1.3); truth(g, m, B, small ? 9 : 12, M.lam(T, k) / M.gap(n), k); pen.text(g, `${small ? '사이 ' : '사이 거리 '}${LW(M.gap(n))}`, L.x + L.w / 2, L.y + L.h - (small ? 28 : 52), small ? 13.5 : 19, {w: 600, c: MANY, halo: 0}); pen.text(g, `${small ? 'λ ' : '물질파 '}${LW(M.lam(T, k))}`, L.x + L.w / 2, L.y + L.h - (small ? 9 : 20), small ? 13.5 : 19, {w: 600, c: WAVE, halo: 0});
    const K = mgrip(m); pen.knob(g, K.x, K.y, OVER, 'x', m.hot === 'p' || m.hold === 'p', small ? 11 : 14);
  };
  /* 문제 1: 구름이 이웃에 닿게 */
  const reach = (g, m) => {
    const {s, small, ui, mem} = m, R = room(m, 560), T = T1(s), lam = M.lam(T, 1), d0 = M.gap(2.5e19), go = !ui.wait, z = min(R.w / 4.4, R.h / 2.9) / d0, cx = R.x + R.w / 2, cy = R.y + R.h * .46; card(g, R.x, R.y, R.w, R.h, 12, '#fdfdff'); g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); const A = []; for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) A.push([cx + (i + (j % 2 ? .5 : 0) - .25) * d0 * z, cy + j * d0 * z * .87]); A.forEach(a => cloud(g, a[0], a[1], lam * z / 2, KC[1], {ph: mem.ph, a: .6})); A.forEach(a => pen.dot(g, a[0], a[1], small ? 3 : 5, KC[1])); g.restore();
    const a = A[7], b = A[10]; pen.span(g, a[0], a[1], b[0], b[1], MANY, small ? 2.2 : 3.6, small ? 5 : 8); pill(g, m, `사이 ${num(d0 * 1e9)} nm`, (a[0] + b[0]) / 2, a[1] - (small ? 17 : 30), MANY, {px: 17}); pill(g, m, TW(T), R.x + (small ? 8 : 20), R.y + R.h - (small ? 17 : 34), TEMP, {al: 'left', px: 21, ps: 15}); if (go) pill(g, m, `물질파 ${LW(lam)}`, R.x + R.w - (small ? 8 : 20), R.y + R.h - (small ? 17 : 34), WAVE, {al: 'right', px: 19, ps: 14});
  };
  /* 문제 2: 온도 4분의 1, 부피 8분의 1 */
  const squeeze = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), u = done ? (still ? 1 : ease((m.t - .3) / 2.4)) : 0, S = min(R.h * .8, R.w * .42), cx = R.x + R.w * (done ? .3 : .3), cy = R.y + R.h * .5, a = S * (1 - u / 2), n = 9, d = a / 3, r0 = S / 3 * .09; mem.v = 1 - u * .5; glass(g, cx - a / 2, cy - a / 2, a, a, lerp([200, 80, 60], [50, 110, 200], u), small ? .5 : 1); for (let i = 0; i < n; i++) { const x = cx + (i % 3 - 1) * d + d * .16 * sin(mem.go * 2 + i * 1.7), y = cy + (floor(i / 3) - 1) * d + d * .16 * cos(mem.go * 1.8 + i * 2.3); cloud(g, x, y, r0 * (1 + u), '#8a4fb0', {a: .8, ph: mem.ph}); pen.dot(g, x, y, small ? 1.8 : 3, '#8a4fb0'); }
    const X = R.x + R.w * .6, p = small ? 14 : 21, L = done ? [['물질파 λ', '2배', WAVE], ['λ³', '8배', WAVE], ['밀도 n', '8배', MANY], ['겹침 nλ³', '64배', OVERT]] : [['온도', '¼로', TEMP], ['부피', '⅛로', MANY], ['겹침 nλ³', '?', OVERT]], lh = R.h / (L.length + 1.2); card(g, X, R.y + lh * .35, R.x + R.w - X, R.h - lh * .7); L.forEach(([t, v, c], i) => { const on = !done || still ? 1 : ease(m.t * 1.3 - .6 - i * .7); faint(g, on, () => { pen.text(g, t, X + (small ? 10 : 26), R.y + lh * (i + 1.1), p * .85, {al: 'left', halo: 0, w: 600, c}); pen.text(g, v, R.x + R.w - (small ? 10 : 26), R.y + lh * (i + 1.1), p * (i === L.length - 1 ? 1.25 : 1), {al: 'right', halo: 0, w: 700, c}); }); });
  };
  /* 문제 3: 구리 속 전자 */
  const copper = (g, m, done) => {
    const {small, mem} = m, R = room(m, 590), q = done ? (still ? 1 : ease((m.t - .2) / 2.6)) : 0, d = R.h / mix(4.2, 25, q), cx = R.x + R.w / 2, cy = R.y + R.h / 2, nx = Math.ceil(R.w / d / 2) + 1, ny = Math.ceil(R.h / d / 2) + 1; card(g, R.x, R.y, R.w, R.h, 12, '#fdfdff'); g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip();
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) { const x = cx + i * d, y = cy + j * d; if (d > 30) pen.ball(g, x, y, d * .27, '#d08a52'); else pen.dot(g, x, y, d * .25, '#dba070'); }
    if (q < .6) faint(g, 1 - q / .6, () => { for (let i = 0; i < (small ? 12 : 16); i++) { const u = (i * .618 + .03 * mem.ph * (i % 2 ? 1 : -1) + 9) % 1, w = (i * .371 + .05 * mem.ph * (i % 3 ? 1 : -1) + 9) % 1; pen.ball(g, R.x + R.w * u, R.y + R.h * w, small ? 4.5 : 8, MANY); } }); if (q > .2) { cloud(g, cx, cy, d * 19 / 2 * ease(q * 1.4 - .3), '#2360c4', {a: .7, ph: mem.ph * .6}); }
    g.restore(); if (!done) { pill(g, m, '300 K 구리 속의 전자', cx, R.y + (small ? 16 : 32), MANY, {px: 19}); return; } if (q > .97) { const y = cy + d * 9.5 + (small ? -4 : 2), w = d * 9.5; pen.span(g, cx - w, y, cx + w, y, MANY, small ? 2.4 : 4, small ? 5 : 8); pill(g, m, '전자 하나의 물질파 4.3 nm', cx, y - (small ? 18 : 32), MANY, {px: 18}); pill(g, m, '이웃 전자까지 0.23 nm', cx, R.y + (small ? 16 : 32), '#a05a1c', {px: 18}); }
  };

  /* ══ 2. 칸 세기 ══ */
  const HEC = '#4a7fd0', NEC = '#dd7a2e', QC = s => M.cells(s.V, s.T), man = v => (v >= 1e4 ? `${num(v / 1e4)}만` : num(v));
  /* 2-1. 칸막이를 뺐다가 다시 닫기 */
  const mixing = (g, m, done) => {
    const {small, mem} = m, R = room(m, 580), k = small ? .5 : 1, gap = small ? 8 : 20, rw = R.w * (done ? (small ? .7 : .72) : 1), hh = (R.h - gap) / 2, t = m.t;
    [0, 1].forEach(i => {
      const nm = small ? 19 : 34, x = R.x + 7 * k, y = R.y + i * (hh + gap) + nm + 7 * k, w = rw - 14 * k, h = hh - nm - 14 * k, n = small ? 12 : 16, r = small ? 5.5 : 10; glass(g, x, y, w, h, '#8f9ac0', k);
      let open = 0, L; if (done && !still) { const q = mem['mx' + i] || (mem['mx' + i] = {}); if (t > .7 && !q.shut) { open = 1; if (t > 5.2 && mem['mixL' + i]) { const A = mem['mixL' + i]; if (t > 9.5 || (A.filter(p => p.x < w / 2).length === n / 2 && A.filter(p => p.k && p.x < w / 2).length >= n / 6 && A.every(p => abs(p.x - w / 2) > r * 1.05))) { q.shut = 1; open = 0; } } } q.y = (q.y || 0) + ((open ? 1 : 0) - (q.y || 0)) * .12; }
      L = swarm(m, 'mix' + i, w, h, n, r, h * .3 + w * (open ? .24 : .1), mem.go, !open); mem['mixL' + i] = L; L.forEach(p => { if (p.k == null) p.k = p.x < w / 2 ? 0 : 1; }); const lift = done && !still ? (mem['mx' + i].y || 0) : 0; if (still && done && !i) L.forEach((p, j) => { p.k = j % 2; });
      for (const p of L) pen.ball(g, x + p.x, y + p.y, r, i === 0 && p.k ? NEC : HEC); if (lift < .97) pen.box(g, x + w / 2 - 3 * k, y - 7 * k, 6 * k, (h + 14 * k) * (1 - lift) + 1, 2, '#6f7ba0');
      const px0 = small ? 13 : 17, yn = y - 7 * k - (small ? 9 : 16); pen.text(g, '헬륨', x + w * .25, yn, px0, {halo: 0, c: '#3566b4', w: 600}); pen.text(g, i ? '헬륨' : '네온', x + w * .75, yn, px0, {halo: 0, c: i ? '#3566b4' : '#b9560f', w: 600});
      if (done) { const X = R.x + rw + (small ? 6 : 16), W = R.x + R.w - X, on = still || (mem['mx' + i] && mem['mx' + i].shut); card(g, X, y - 7 * k, W, hh - nm); pen.text(g, on ? (i ? '처음과 같아요' : '섞인 채예요') : t < .7 ? '닫혀 있어요' : '열었어요', X + W / 2, y + h * .22, small ? 13 : 17, {halo: 0, w: 600, c: on ? (i ? FREE : TEMP) : C.soft}); pen.text(g, small ? 'ΔS' : '늘어난 엔트로피', X + W / 2, y + h * .5, px(m), {halo: 0, c: C.soft}); pen.text(g, on ? (i ? '0' : '11.5 J/K') : '…', X + W / 2, y + h * .8, small ? 15 : 24, {halo: 0, w: 700, c: on ? (i ? FREE : TEMP) : C.soft}); }
    });
  };
  /* 2-2. 자리 × 운동량의 칸 */
  const phase = (g, m) => {
    const {small, mem} = m, R = room(m, 590), t = still ? 8 : m.t % 9, a = key(t, [[0, 0], [1, 0], [2.3, 1], [8.2, 1], [9, 0]]), b = key(t, [[0, 0], [4, 0], [5.3, 1], [8.2, 1], [9, 0]]), L = 1 + a, pw = 1 + b, l = small ? 40 : 78, x0 = R.x + l, x1 = R.x + R.w - (small ? 10 : 26), y0 = R.y + (small ? 30 : 64), y1 = R.y + R.h - (small ? 24 : 50), cy = (y0 + y1) / 2, cw = (x1 - x0) / 16, NP = 8, ch = (y1 - y0) / NP; card(g, R.x, R.y, R.w, R.h);
    const wx = cw * 8 * L, hp = ch * 2 * pw, sg = hp * 2 / sqrt(TAU); for (let i = 0; i < 16; i++) for (let j = 0; j < NP; j++) { const X = x0 + cw * i, Y = y0 + ch * j, v = abs(Y + ch / 2 - cy), al = X + cw <= x0 + wx + 1 ? 1 : clamp((x0 + wx - X) / cw, 0, 1), q = exp(-v * v / (2 * sg * sg)) * al; pen.box(g, X + 1.2, Y + 1.2, cw - 2.4, ch - 2.4, 2, q > .004 ? rgba('#a03a94', .06 + .5 * q) : '#f3f3f9'); }
    frame(g, x0, cy - hp, wx, hp * 2, 3, WAVE, small ? 2.4 : 4); pen.line(g, [[x0, cy], [x1, cy]], '#8b97a2', 1.4); pen.line(g, [[x0, y0 - 6], [x0, y1]], '#8b97a2', 1.6); pen.box(g, x0 + wx - 2, y0 - (small ? 4 : 8), small ? 5 : 8, y1 - y0 + (small ? 6 : 12), 2, '#6f7ba0'); pen.box(g, x0 - (small ? 5 : 8), y0 - (small ? 4 : 8), small ? 5 : 8, y1 - y0 + (small ? 6 : 12), 2, '#6f7ba0');
    /* 벽 사이를 오가는 분자 */
    if (!still) for (let i = 0; i < 5; i++) { const p = [.45, .8, 1.15, .62, .25][i] * sg, s = (mem.ph * p * 1.9 / (small ? 1 : 1.4) + i * 137) % (2 * wx), go = s < wx; pen.dot(g, x0 + (go ? s : 2 * wx - s), cy + (go ? -p : p), small ? 3 : 5.5, '#fff'); pen.dot(g, x0 + (go ? s : 2 * wx - s), cy + (go ? -p : p), small ? 2.2 : 4, '#3a2f78'); }
    const cells = round(8 * L) * round(4 * pw); pen.text(g, `쓸 수 있는 칸 ${round(8 * L)} × ${round(4 * pw)} = ${cells}`, (x0 + x1) / 2, R.y + (small ? 13 : 28), small ? 13.5 : 19, {halo: 0, w: 600, c: WAVE}); pen.text(g, t < 3.6 ? (a > .05 ? '상자를 2배로' : '') : b > .05 ? '온도를 4배로' : '', x1, y1 + (small ? 13 : 26), small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: t < 3.6 ? MANY : TEMP}); pen.text(g, '자리', x0 + cw * 3, y1 + (small ? 13 : 26), px(m), {halo: 0, c: C.soft}); pen.text(g, small ? '운동' : '운동량', x0 - (small ? 22 : 42), cy - (small ? 8 : 0), px(m), {halo: 0, c: C.soft}); if (small) pen.text(g, '량', x0 - 22, cy + 8, 13, {halo: 0, c: C.soft});
    const uy = y1 + (small ? 13 : 26), ux = x0 + cw * (small ? 6 : 7), uh = min(ch, small ? 13 : 24); pen.box(g, ux, uy - uh / 2, cw - 2, uh, 2, '#ead3ea'); frame(g, ux, uy - uh / 2, cw - 2, uh, 2, WAVE, small ? 1.4 : 2); pen.text(g, '넓이 h', ux + cw + (small ? 2 : 6), uy, px(m), {al: 'left', halo: 0, w: 600});
  };
  /* 2-3. 이름표를 떼면 여섯 장이 한 장 */
  const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], AB = ['가', '나', '다'], ABC = ['#2360c4', '#c23a2b', '#1f7f4c'];
  const tags = (g, m) => {
    const {small} = m, R = room(m, 560), t = still ? 4.2 : m.t % 9, fade = clamp(1 - ease((t - 2.6) / 1.1), 0, 1) * 1, back1 = ease((t - 8.3) / .7), al = max(fade, back1), q = ease((t - 4.3) / 1.5) * (1 - back1), nc = small ? 2 : 3, W = R.w / nc, H = R.h * (small ? .285 : .4), cw = W * .88, ch = H * .82, sk = small ? .46 : .34, sl = small ? .62 : .5;
    PERM.forEach((P, i) => { const a = [R.x + W * (i % nc + .5), R.y + R.h * (small ? .01 : .04) + H * (floor(i / nc) + .5)], b = [R.x + R.w / 2, R.y + R.h * .44], x = mix(a[0], b[0], q), y = mix(a[1], b[1], q), z = 1 + .6 * q, on = still ? 1 : t < 2.6 ? ease(t * 3 - i * .7 + .4) : 1; if (q > .985 && i) return; faint(g, max(on, back1), () => { card(g, x - cw * z / 2, y - ch * z / 2, cw * z, ch * z, small ? 7 : 12); const s = min(cw / 6.6, ch * sk) * z; for (let j = 0; j < 6; j++) { pen.box(g, x + (j - 3) * s * 1.02, y - s / 2, s * .94, s, 2, '#eeeef7'); } [0, 2, 5].forEach((j, n) => { const X = x + (j - 3) * s * 1.02 + s * .47; pen.ball(g, X, y, s * .4, '#8fa4cc'); faint(g, al, () => { pen.ball(g, X, y, s * .4, ABC[P[n]]); pen.text(g, AB[P[n]], X, y + .5, s * sl, {halo: 0, c: '#fff', w: 700}); }); }); }); });
    pen.text(g, t < 2.6 || t > 8.5 ? '이름표를 붙이면 여섯 가지' : t < 4.3 ? '이름표를 떼면 모두 같은 그림' : '상태는 하나. 그래서 3! = 6으로 나눠요', R.x + R.w / 2, R.y + R.h * (small ? .95 : .94), small ? 14 : 21, {halo: 0, w: 600, c: t < 2.6 || t > 8.5 ? C.soft : WAVE});
  };
  /* 2-4. 원자마다 돌아가는 칸 */
  const share = (g, m) => {
    const {small, mem} = m, R = room(m, 580), t = still ? 6 : m.t % 9, u = key(t, [[0, 0], [1.9, 0], [3, 1], [8.2, 1], [9, 0]]), gap = small ? 8 : 20, hh = (R.h - gap) / 2, NX = 12, NY = 4, gw = R.w * (small ? .68 : .68);
    [0, 1].forEach(i => { const Y = R.y + i * (hh + gap); card(g, R.x, Y, R.w, hh); const s = min((gw - (small ? 10 : 30)) / NX, (hh - (small ? 26 : 60)) / NY), x0 = R.x + (small ? 7 : 20), y0 = Y + (small ? 21 : 48), P = (x, y) => [x0 + (x + .5) * s, y0 + (y + .5) * s]; pen.text(g, i ? '헬륨과 헬륨' : '헬륨과 네온', x0, Y + (small ? 11 : 26), small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: i ? HEC : '#b9560f'});
      for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) pen.box(g, x0 + x * s + 1, y0 + y * s + 1, s - 2, s - 2, 2, '#f0f0f8');
      /* 원자 여섯: 다른 기체는 열린 뒤 온 칸을, 같은 기체는 절반씩 */
      const step = floor(mem.ph / 1.3), v = ease((mem.ph / 1.3 - step) * 2.4), spot = (a, st, wide) => { const z = (st * 7 + a * 11) % 24, X = z % 6, y = floor(z / 6); return wide ? [(X * 2 + (st + a) % 2 + (a > 2 ? 1 : 0)) % NX, y] : [X + (a > 2 ? 6 : 0), y]; };
      for (let a = 0; a < 6; a++) { const wide = u > .5, p = P(...spot(a, step, wide)), q = P(...spot(a, step + 1, wide)), c = !i && a > 2 ? NEC : HEC; pen.ball(g, mix(p[0], q[0], v), mix(p[1], q[1], v), s * .36, c); }
      if (u < .99) pen.box(g, x0 + s * 6 - (small ? 1.5 : 3), y0 - 3, small ? 3 : 6, (s * 4 + 6) * (1 - u), 2, '#6f7ba0'); const X = R.x + gw + (R.w - gw) / 2, w = small ? 13 : 17; pen.text(g, '원자마다', X, Y + hh * .24, w, {halo: 0, c: C.soft}); pen.text(g, i ? (u > .5 ? '48 ÷ 6' : '24 ÷ 3') : u > .5 ? '48 ÷ 3' : '24 ÷ 3', X, Y + hh * .48, small ? 14 : 20, {halo: 0, c: C.soft, w: 600}); pen.text(g, i || u < .5 ? '8칸' : '16칸', X, Y + hh * .76, small ? 19 : 32, {halo: 0, w: 700, c: i || u < .5 ? CELL : TEMP}); });
  };
  /* 피스톤 통. 부피에 비례하는 길이 */
  const VM = 80, cyl = (g, m, B, V, T, o = {}) => {
    const {small, mem} = m, k = small ? .55 : 1, x = B.x + 8 * k, h = B.h - 16 * k, y = B.y + 8 * k, full = B.w - 68 * k, w = full * V / VM, c = heat(T); pen.box(g, x - 8 * k, y - 8 * k, full + 16 * k, h + 16 * k, 8 * k, '#b6bfd6'); pen.box(g, x, y, full + 8 * k, h, 3, '#fbfbff'); g.save(); g.globalAlpha = .2; pen.box(g, x, y, w, h, 3, c); g.restore();
    mem.v = sqrt(T / 300); const n = small ? 9 : 12, r = small ? 4.4 : 7.5, L = swarm(m, 'cyl', w, h, n, r, h * .5, mem.go); for (const p of L) pen.ball(g, x + clamp(p.x, r, max(r, w - r)), y + clamp(p.y, r, h - r), r, c); const X = x + w; pen.box(g, X, y, 13 * k, h, 2, '#59647e'); pen.box(g, X + 13 * k, y + h / 2 - 5 * k, full - w + 38 * k, 10 * k, 2, '#8b95ad'); pen.box(g, x + full + 46 * k, y + h / 2 - 17 * k, 8 * k, 34 * k, 3, '#59647e'); return {px: X + 6.5 * k, py: y + h / 2, x, full, y, h, k};
  };
  const fplot = (g, m, Q, T, o = {}) => { const {small} = m, lo = floor(M.free(80, T)) - .5, hi = M.free(10, T) + .6, D = axes(g, m, Q, {x: [5, 84], y: [lo, hi], xt: [20, 40, 60, 80].map(v => [v, `${v}`]), yt: [], yn: small ? '자유 에너지 F' : '자유 에너지 F (kJ)', yc: FREE, xn: '부피 (L)', xc: MANY, l: small ? 14 : 26}); if (!o.bare) pen.line(g, D.path(v => M.free(v, T), 8.2, 84), rgba('#1f7f4c', .35), small ? 2 : 3.4); return D; };
  const tangent = (g, m, D, V, T) => { const sl = -M.press(V, T) / 1000, F = M.free(V, T), d = clamp(1.4 / abs(sl), 5, 16), a = max(5, V - d), b = min(84, V + d); g.save(); g.beginPath(); g.rect(D.x0, D.y1 - 2, D.x1 - D.x0 + 4, D.y0 - D.y1); g.clip(); pen.line(g, [[D.X(a), D.Y(F + sl * (a - V))], [D.X(b), D.Y(F + sl * (b - V))]], OVER, m.small ? 2.6 : 4.4); g.restore(); mark(g, m, D.X(V), D.Y(F), FREE); };
  const SV = [[0, 10], [.7, 10], [5.4, 80], [7.4, 80], [9, 10]];
  const slope = (g, m) => { const {small} = m, R = room(m, 560), [L, Q] = split(R, m, small ? .5 : .5), V = still ? 25 : key(m.t, SV), T = 300, P = M.press(V, T), ph = small ? 62 : 120; cyl(g, m, {x: L.x, y: L.y + (small ? 2 : 6), w: L.w, h: L.h - ph}, V, T); const y = L.y + L.h - ph + (small ? 10 : 24), bw = L.w; card(g, L.x, y, bw, ph - (small ? 10 : 24)); pen.text(g, '압력', L.x + (small ? 8 : 18), y + (small ? 13 : 28), px(m) + (small ? 0 : 2), {al: 'left', halo: 0, w: 600, c: OVERT}); pen.text(g, `${num(P)} kPa`, L.x + bw - (small ? 8 : 18), y + (small ? 13 : 28), small ? 15 : 22, {al: 'right', halo: 0, w: 700, c: OVERT}); pen.box(g, L.x + (small ? 8 : 18), y + (small ? 27 : 54), bw - (small ? 16 : 36), small ? 14 : 24, 3, '#eeeef5'); pen.box(g, L.x + (small ? 8 : 18), y + (small ? 27 : 54), (bw - (small ? 16 : 36)) * P / 260, small ? 14 : 24, 3, OVER);
    const D = fplot(g, m, Q, T); pen.line(g, D.path(v => M.free(v, T), 8.2, V), FREE, small ? 2.6 : 4.4); tangent(g, m, D, V, T); pill(g, m, small ? '기울기 = −P' : '기울기 = −압력', D.X(56), D.Y(M.free(16, T)), OVERT, {px: 17}); };
  /* 2-6. 네온의 엔트로피: 데우며 잰 값과 세어 얻은 값 */
  const BUILD = [['고체 데우기', .148, '#9db8e8'], ['녹이기', .142, '#6f97dc'], ['액체 데우기', .04, '#4f7ccb'], ['끓이기', .67, '#e07a34']];
  const neon = (g, m) => {
    const {small} = m, R = room(m, 590), t = still ? 9 : m.t % 9, N = M.NEON, W = R.w / 2, yb = R.y + R.h - (small ? 24 : 50), top = R.y + (small ? 46 : 92), H = yb - top, Y = v => yb - H * v / 100, bw = W * (small ? .3 : .3), a = clamp((t - .4) / 3, 0, 1) * 96.4, b0 = ease((t - 3.8) / 1.1), b1 = ease((t - 5) / .8), A = R.x + W * .36, B = R.x + W * 1.36, out = clamp((8.95 - t) / .35, 0, 1); card(g, R.x, R.y, R.w, R.h);
    pen.text(g, '재어서', A, R.y + (small ? 13 : 28), small ? 14 : 20, {halo: 0, w: 600, c: TEMP}); pen.text(g, '세어서', B, R.y + (small ? 13 : 28), small ? 14 : 20, {halo: 0, w: 600, c: WAVE}); pen.line(g, [[R.x + 12, yb], [R.x + R.w - 12, yb]], '#8b97a2', 1.8); pen.text(g, small ? '열 ÷ 온도를 더함' : '0 K부터 데우며 열 ÷ 온도를 모두 더함', A + (small ? 12 : 30), yb + (small ? 12 : 26), px(m), {halo: 0, c: C.soft}); pen.text(g, small ? '칸의 수로 셈' : '칸의 수로 셈한 값', B + (small ? 8 : 20), yb + (small ? 12 : 26), px(m), {halo: 0, c: C.soft});
    faint(g, still ? 1 : out, () => { let y = 0; for (const [s, q, c] of BUILD) { const v = q * 96.4, d = clamp(a - y, 0, v); if (d > .2) { g.fillStyle = c; g.fillRect(A - bw / 2, Y(y + d), bw, Y(y) - Y(y + d)); if (d > v * .8 && (v > 8 || !small)) pen.text(g, s, A + bw / 2 + (small ? 5 : 12), Y(y + v / 2) + (v < 8 ? 0 : 0), px(m), {al: 'left', halo: 0, c: C.soft}); } y += v; }
      const q1 = M.R * Math.log(N.q), q2 = 2.5 * M.R; if (b0 > .01) { g.fillStyle = '#a95fa0'; g.fillRect(B - bw / 2, Y(q1 * b0), bw, Y(0) - Y(q1 * b0)); } if (b1 > .01) { g.fillStyle = '#d49acb'; g.fillRect(B - bw / 2, Y(q1 + q2 * b1), bw, Y(q1) - Y(q1 + q2 * b1)); }
      if (b0 > .9) { pen.text(g, `R ln ${num(round(N.q / 100) * 100)}`, B + bw / 2 + (small ? 5 : 12), Y(q1 * .55), px(m), {al: 'left', halo: 0, w: 600, c: WAVE}); if (!small) pen.text(g, '원자마다 칸 수', B + bw / 2 + 12, Y(q1 * .55) + 22, 14, {al: 'left', halo: 0, c: C.soft}); } if (b1 > .9) pen.text(g, '5/2 R', B + bw / 2 + (small ? 5 : 12), Y(q1 + q2 / 2), px(m), {al: 'left', halo: 0, w: 600, c: '#8a4b80'}); if (a > 96) pen.text(g, '96.4', A, Y(96.4) - (small ? 11 : 20), small ? 15 : 25, {halo: 0, w: 700, c: TEMP}); if (b1 > .97) { pen.line(g, [[A + bw / 2, Y(96.4)], [B - bw / 2, Y(96.4)]], GREY, 1.6, [5, 4]); pen.text(g, '96.4', B, Y(96.4) - (small ? 11 : 20), small ? 15 : 25, {halo: 0, w: 700, c: WAVE}); } });
  };
  const vview = m => { const R = room(m, 570), [L, Q] = split(R, m, .5); return {L, Q, B: {x: L.x, y: L.y + (m.small ? 2 : 6), w: L.w, h: L.h - (m.small ? 48 : 100)}}; };
  const vgrip = m => { const {B} = vview(m), k = m.small ? .55 : 1, full = B.w - 68 * k; return {id: 'V', x: B.x + 8 * k + full * m.s.V / VM + 6.5 * k, y: B.y + B.h / 2, r: m.small ? 30 : 42, X: x => (x - B.x - 14.5 * k) / full * VM}; };
  const vplay = (g, m) => { const {s, small} = m, {L, Q, B} = vview(m); cyl(g, m, B, s.V, s.T); const y = L.y + L.h; pen.text(g, `원자마다 ${man(QC(s))} 칸`, L.x + L.w / 2, y - (small ? 29 : 60), small ? 14 : 20, {halo: 0, w: 600, c: CELL}); pen.text(g, `압력 ${num(M.press(s.V, s.T))} kPa`, L.x + L.w / 2, y - (small ? 10 : 26), small ? 14 : 20, {halo: 0, w: 600, c: OVERT}); const D = fplot(g, m, Q, s.T); tangent(g, m, D, s.V, s.T); pill(g, m, `F = ${num(M.free(s.V, s.T), 1)} kJ`, D.X(54), D.Y(M.free(15, s.T)), FREE, {px: 17}); const K = vgrip(m); pen.knob(g, K.x, K.y, MANY, 'x', m.hot === 'V' || m.hold === 'V', small ? 11 : 14); };
  /* 문제 1: 열을 주고받지 않고 식히기 */
  const adia = (g, m) => {
    const {s, small, ui} = m, R = room(m, 560), gap = small ? 8 : 20, hh = (R.h - gap) / 2, go = !ui.wait, u = go ? (still ? 1 : ease(m.t / .9)) : 0, cw = R.w * (small ? .66 : .7), q0 = M.cells(10, 400), q1 = QC(s);
    const one = (i, V, T, id) => { const y = R.y + i * (hh + gap), k = small ? .55 : 1, x = R.x + 8 * k, full = cw - 24 * k, h = hh - 16 * k, w = full * V / VM, r = small ? 4.2 : 7, c = heat(T); pen.box(g, R.x, y, cw, hh, 8 * k, '#cdb89a'); pen.box(g, x, y + 8 * k, full + 8 * k, h, 3, '#fbfbff'); g.save(); g.globalAlpha = .22; pen.box(g, x, y + 8 * k, w, h, 3, c); g.restore(); for (const p of swarm(m, id, w, h, small ? 5 : 7, r, h * .5 * sqrt(T / 300), m.mem.ph)) pen.ball(g, x + clamp(p.x, r, max(r, w - r)), y + 8 * k + clamp(p.y, r, h - r), r, c); pen.box(g, x + w, y + 8 * k, 11 * k, h, 2, '#59647e'); const X = R.x + cw + (R.w - cw) / 2; pen.text(g, `${num(T)} K, ${num(V)} L`, X, y + hh * .24, small ? 14 : 20, {halo: 0, w: 600, c: i ? COLD : TEMP}); pen.text(g, '원자마다', X, y + hh * .5, px(m), {halo: 0, c: C.soft}); return [X, y + hh * .74]; };
    const a = one(0, 10, 400, 'ad0'), b = one(1, s.V, 100, 'ad1'); pen.text(g, `${man(q0)} 칸`, ...a, small ? 15 : 24, {halo: 0, w: 700, c: CELL}); pen.text(g, go ? `${man(q1 * u)} 칸` : '? 칸', ...b, small ? 15 : 24, {halo: 0, w: 700, c: CELL});
  };
  /* 문제 2: E = pc 인 입자들 */
  const fastBand = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), W = R.w / 2, t = still ? 3 : m.t, u = key(t, [[0, 0], [1, 0], [2.6, 1], [5.4, 1], [6.4, 0]]); [['E = p²/2m', sqrt(2), '#4a7fd0', '2.8배', '3/2 kT'], ['E = pc', 2, '#a03a94', '8배', '3 kT']].forEach(([n, f, c, v, e], i) => { const x = R.x + W * i + (i ? (small ? 3 : 8) : 0), w = W - (small ? 3 : 8), cx = x + w / 2, r0 = min(w * .2, (R.h - (small ? 70 : 150)) * .24), cy = R.y + (R.h - (small ? 10 : 30)) * .5 - (small ? 4 : 8), r = r0 * mix(1, f, u); card(g, x, R.y, w, R.h); pen.text(g, n, cx, R.y + (small ? 15 : 32), small ? 15 : 22, {halo: 0, w: 600, c}); const st = r0 / 3; g.save(); for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const d = hypot(a * st, b * st); if (d < r0 * 2.25) pen.dot(g, cx + a * st, cy + b * st, st * .34, d <= r ? rgba(c, .75) : '#e9e9f2'); } g.restore(); ring(g, cx, cy, r, c, small ? 2 : 3.4); ring(g, cx, cy, r0, GREY, 1.4, [4, 4]); const y = R.y + R.h - (small ? 30 : 66); pen.text(g, `온도 ${u < .03 ? 1 : u > .97 ? 2 : num(1 + u, 1)}배`, cx, y, px(m), {halo: 0, c: TEMP, w: 600}); pen.text(g, done ? `칸 ${v}, ${e}` : `운동량 ${u < .03 ? 1 : u > .97 ? ['1.4', '2'][i] : num(mix(1, f, u), 1)}배`, cx, y + (small ? 18 : 34), small ? 14 : 20, {halo: 0, w: 700, c}); }); void mem;
  };
  /* 문제 3: 속력의 껍질 */
  const shells = (g, m, done) => {
    const {small} = m, R = room(m, 570), [L, Q] = split(R, m, small ? .46 : .46), u = still ? 1 : key(m.t, [[0, .03], [.4, .03], [5, 2.6], [6.6, 2.6], [7.4, .03]]), cx = L.x + L.w / 2, cy = L.y + L.h * .5, z = min(L.w, L.h) * .46 / 2.7; card(g, L.x, L.y, L.w, L.h, 12, '#fdfdff'); for (let a = -13; a <= 13; a++) for (let b = -13; b <= 13; b++) { const d = hypot(a, b) / 5; if (d > 2.7) continue; const on = abs(d - u) < .13; pen.dot(g, cx + a * z / 5, cy + b * z / 5, z * .075, on ? OVER : rgba('#a03a94', .1 + .8 * exp(-d * d))); } ring(g, cx, cy, u * z, OVER, small ? 2 : 3.4);
    const D = axes(g, m, Q, {x: [0, 2.7], y: [0, 1.12], xt: [[0, '0'], [1, done ? '1' : ''], [2, done ? '2' : '']], yt: [], yn: done ? (small ? '속력마다의 비율' : '그 속력을 가진 분자의 비율') : '상태 하나에 있을 비율', yc: done ? OVERT : WAVE, xn: done ? 'v ÷ √(2kT/m)' : '속력', xc: C.soft, l: small ? 15 : 28}); const B = v => exp(-v * v); pen.line(g, D.path(B, 0, 2.7), done ? 'rgba(160,58,148,.45)' : WAVE, done ? 2 : small ? 2.6 : 4.4, done ? [6, 5] : 0); if (!done) { mark(g, m, D.X(u), D.Y(B(u)), WAVE); return; }
    pen.line(g, D.path(M.maxwell, 0, 2.7), 'rgba(217,100,12,.3)', small ? 2 : 3.4); pen.line(g, D.path(M.maxwell, 0, u), OVER, small ? 2.8 : 4.6); mark(g, m, D.X(u), D.Y(M.maxwell(u)), OVER); pen.text(g, small ? '껍질의 칸 수를 곱함' : '껍질에 든 칸의 수를 곱한 값', D.x1, D.Y(1.0), px(m), {al: 'right', c: OVERT, w: 600});
  };

  /* 「몇 배」: 아주 크거나 작으면 10의 거듭제곱으로 */
  const ratio = v => (abs(v - 1) < .005 ? '' : v >= .01 && v < 1e4 ? times(v) : `${sciU(v, 0)}배`);
  const wave = {
    k: '물질파', nick: '겹치는 물질파',
    s: {kind: 0, T: 15, n: 74}, b: {kind: 0, T: 15, n: 74}, act: 'T', cols: '1fr 1.1fr 1.25fr',
    n: {
      kind: {i: 1, at: [0, 0], n: '알갱이', opts: KN, c: KIND, tag: () => ''},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: -80, max: 20, step: 1, x0: -80, c: TEMP, fmt: v => sig(TX(M.temp(v))[0]), un: s => TX(T1(s))[1], tag: (s, b) => ratio(T1(s) / T1(b))},
      lam: {at: [1, 0], n: '물질파의 크기 λ', c: WAVE, f: s => log10(M.lam(T1(s), round(s.kind))) + 12, fmt: (x, s) => two(LX(M.lam(T1(s), round(s.kind)))[0]), un: s => LX(M.lam(T1(s), round(s.kind)))[1], lo: () => 0, hi: () => 8.5, e: () => 'h ÷ √(2πmkT)', tag: (s, b) => ratio(M.lam(T1(s), round(s.kind)) / M.lam(T1(b), round(b.kind)))},
      n: {i: 1, at: [1, 1], n: '1 m³에 든 수', u: '개', min: 0, max: 110, step: 1, x0: 0, c: MANY, fmt: v => sciU(M.dens(v), 2), tag: (s, b) => ratio(N1(s) / N1(b))},
      D: {at: [2, .5], n: '겹침 nλ³', c: OVER, t: OVERT, f: s => log10(M.over(T1(s), N1(s), round(s.kind))), fmt: (x, s) => sciU(M.over(T1(s), N1(s), round(s.kind))), lo: () => -16, hi: () => 12, e: s => `(${tint(WAVE, LW(M.lam(T1(s), round(s.kind))))} ÷ 사이 거리 ${tint(MANY, LW(M.gap(N1(s))))})³`, tag: (s, b) => ratio(M.over(T1(s), N1(s), round(s.kind)) / M.over(T1(b), N1(b), round(b.kind)))},
    },
    l: [['kind', 'lam', '가벼울수록 크게'], ['T', 'lam'], ['lam', 'D', '사이 거리와 견주면'], ['n', 'D']],
    enter(m, st) { const q = m.mem; q.ph = q.ph ?? 2; q.go = q.go || 2; q.v = 1; void st; },
    tick(m, e) { const q = m.mem; if (still) return; q.ph = (q.ph || 0) + e; q.go = (q.go || 0) + e * (q.v || 1); },
    touch(m, id) { if (m.ui.reach) m.ui.wait = 1; if (m.ui.map && id === 'kind') m.mem.jump = 1; },
    knobs: m => (m.ui.map ? [mgrip(m)] : []),
    pull(m, id, x, y) { const {B} = mgrip(m); m.set({n: clamp(round(M.dindex(10 ** (18 + 11 * clamp((x - B.x) / B.w, 0, 1)))), 0, 110), T: clamp(round(M.index(10 ** (-8 + 11 * clamp(1 - (y - B.y) / B.h, 0, 1)))), -80, 20)}, abs(y - mgrip(m).y) > abs(x - mgrip(m).x) ? 'T' : m.act); },
    steps: [
      {
        k: '예상', h: '기체를 아주 차갑게 식히면<br>분자의 물질파는 어떻게 될까요?', p: '날아다니는 분자도 물결처럼 퍼져 있어요. 300 K의 기체를 3 K까지 식혀 볼게요.',
        s: {kind: 0, T: 15, n: 74}, show: [], fix: 1, ui: {cool: 1}, ask: ['작아진다', '커진다', '그대로다'],
        a: {h: '차가울수록<br>물질파가 커져요', show: [], ui: {cool: 2}, p: ['차가워지면 움츠러들 것 같지요. 그런데 느린 분자일수록 물결이 길어요.', '맞아요. 느려질수록 물결이 길어져서, 100분의 1로 식히면 10배로 커져요.', '분자 자체의 크기는 그대로예요. 하지만 느려질수록 그 물결은 길어져요.']},
        go: '크기는 어떻게 정해질까요?',
      },
      {
        k: '더하기', h: '빠르기가 다른 물결을 더하면<br>가운데만 남아요', p: '기체의 분자는 여러 운동량의 물결이 볼츠만 비율로 섞인 것이에요. 가운데에서는 마루가 맞고, 멀어지면 어긋나 지워져요. 남은 구름의 폭이 <b>열적 물질파의 크기 λ</b>예요.',
        s: {kind: 0, T: 15, n: 74}, show: ['lam'], lit: ['T', 'lam'], fix: 1, ui: {pile: 1},
      },
      {
        k: '식히기', h: '가볍고 차가울수록<br>물질파가 커요', p: '온도를 100분의 1로 식힐 때마다 10배씩 커져요. 전자는 질소 분자보다 5만 배쯤 가벼워서 같은 온도에서 226배나 커요. 눈금은 한 칸이 10배예요.',
        s: {kind: 2, T: 15, n: 74}, b: {kind: 0, T: 15, n: 74}, act: 'kind', show: ['lam'], lit: ['kind', 'T', 'lam'], fix: 1, ui: {ruler: 1},
      },
      {
        k: '공기', h: '공기의 물질파는 사이 거리의<br>180분의 1밖에 안 돼요', p: '공기를 이루는 질소 분자를 점점 크게 본 모습이에요. 물질파 하나가 차지하는 λ³이 거의 비어 있는 공간에 흩어져 있어요. 분자마다 쓸 수 있는 칸이 약 580만 개라서 고전 기체로 셈해도 돼요.',
        s: {kind: 0, T: 15, n: 74}, fix: 1, ui: {zoom: 1},
      },
      {
        k: '겹치기', h: '물질파가 이웃에 닿으면<br>더는 따로 셀 수 없어요', p: '묽은 루비듐 기체를 10 μK에서 100 nK까지 식혀요. 구름의 크기와 사이 거리의 비율은 실제와 같아요. 겹침 nλ³이 1쯤 되면 누가 누구인지 가릴 수 없는 <b>양자 기체</b>가 돼요.',
        s: {kind: 1, T: -74, n: 14}, b: {kind: 1, T: -60, n: 14}, fix: 1, ui: {over: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const v = D1({...s, kind: round(s.kind)}), d = v ** (1 / 3); return v < 1 ? `사이 거리가 물질파의<br>${sciU(1 / d)}배라서 ${v < .01 ? '고전 기체예요' : '곧 겹쳐요'}` : `물질파가 사이 거리의<br>${sciU(d)}배, 양자 기체예요`; }, p: '손잡이를 끌어 온도와 밀도를 바꿔 보세요. 선을 넘으면 물질파가 겹쳐요. 알갱이가 가벼울수록 선이 위로 올라가요. <b>λ = h/√(2πmkT)</b>',
        s: {kind: 0, T: 15, n: 74}, b: {kind: 0, T: 15, n: 74}, ui: {map: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '물질파가 이웃에 꼭 닿도록<br>루비듐 기체를 식혀 보세요', p: '원자 사이의 거리는 342 nm예요. 물질파의 크기도 342 nm가 되는 온도를 찾아보세요. 300 K에서 λ는 10.8 pm이에요.',
            s: {kind: 1, T: -60, n: 14}, b: {kind: 1, T: -60, n: 14}, show: [], fix: ['kind', 'n'], ui: {reach: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return .8; }, ok: m => abs(Math.log(D1(m.s))) < .15,
            yes: '맞았어요. 300 nK예요', yp: '342 nm는 10.8 pm의 3만 2천 배예요. λ는 1/√T에 비례하니 온도는 3만 2천의 제곱인 10억분의 1, 곧 300 K의 10억분의 1이에요.',
            no: m => (D1(m.s) < 1 ? `${LW(M.lam(T1(m.s), 1))}예요. 아직 이웃에 닿지 않아요.` : `${LW(M.lam(T1(m.s), 1))}예요. 이웃을 넘어 겹쳤어요.`),
          },
          {
            h: '온도를 4분의 1로,<br>부피를 8분의 1로 줄이면?', p: '같은 기체를 식히면서 눌렀어요. 겹침 nλ³은 처음의 몇 배가 될까요?',
            s: {kind: 0, T: 15, n: 74}, show: [], lit: [], keep: 1, fix: 1, ui: {squeeze: 1}, after: {squeeze: 2}, then: m => { m.t = 0; }, ask: ['16배', '32배', '64배'], ok: 2,
            yes: '맞았어요. 64배예요', yp: 'λ는 1/√T에 비례하니 2배, λ³은 8배예요. 부피가 ⅛이면 밀도가 8배이니 8 × 8 = 64배예요.',
            why: ['λ가 2배면 λ³은 몇 배인지 다시 세어 보세요.', 'λ³은 4배가 아니에요. 세 방향으로 모두 2배예요.', ''],
          },
          {
            h: '300 K 구리 속의 전자는<br>고전 기체로 셈해도 될까요?', p: '구리 안에는 마음대로 돌아다니는 전자가 원자마다 하나씩 있어요. 공기와 같은 온도예요.',
            s: {kind: 0, T: 15, n: 74}, show: [], lit: [], keep: 1, fix: 1, ui: {copper: 1}, after: {copper: 2}, then: m => { m.t = 0; }, ask: ['된다, 충분히 뜨거우니까', '안 된다, 이미 겹쳐 있으니까', '된다, 자유롭게 움직이니까'], ok: 1,
            yes: '맞았어요. 이미 심하게 겹쳐 있어요', yp: '전자는 아주 가벼워서 물질파가 4.3 nm나 되는데 이웃 전자까지는 0.23 nm뿐이에요. 겹침이 약 7000이라 상온에서도 양자 기체예요.',
            why: ['뜨거운지 아닌지는 온도만으로 정해지지 않아요. 물질파와 사이 거리를 견주어 보세요.', '', '자유롭게 움직여도 물질파가 겹치면 하나하나를 따로 셀 수 없어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.cool) cooling(g, m, ui.cool === 2); else if (ui.pile) pileUp(g, m); else if (ui.ruler) ruler(g, m); else if (ui.zoom) zoomIn(g, m); else if (ui.over) overlap(g, m); else if (ui.reach) reach(g, m); else if (ui.squeeze) squeeze(g, m, ui.squeeze === 2); else if (ui.copper) copper(g, m, ui.copper === 2); else map(g, m); },
  };

  const count = {
    k: '칸 세기', nick: '칸을 세어 압력까지',
    s: {V: 25, T: 300}, b: {V: 25, T: 300}, act: 'V', cols: '1fr 1.15fr 1.1fr 1fr',
    n: {
      V: {i: 1, at: [0, 0], n: '부피 V', u: 'L', min: 10, max: 80, step: 5, x0: 10, c: MANY},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: 100, max: 500, step: 50, x0: 100, c: TEMP},
      q: {at: [1, .5], n: '원자마다 쓸 수 있는 칸', u: '칸', c: CELL, f: QC, fmt: man, lo: () => 0, e: s => `V/λ³ ÷ 원자 수, λ = ${tint(CELL, LW(M.lamOf(s.T, M.HE)))}`},
      F: {at: [2, .5], n: '자유 에너지 F', u: 'kJ', d: 1, c: FREE, f: s => M.free(s.V, s.T), lo: s => min(M.free(80, s.T), M.free(s.V, 500)) * 1.03, hi: () => 0, e: s => `−RT × (ln ${tint(CELL, man(QC(s)))} + 1)`},
      P: {at: [3, .5], n: '압력 P', u: 'kPa', c: OVER, t: OVERT, f: s => M.press(s.V, s.T), lo: () => 0, e: s => `RT ÷ V = ${tint(TEMP, num(M.R * s.T) + ' J')} ÷ ${tint(MANY, num(s.V) + ' L')}`},
    },
    l: [['V', 'q', '부피가 크면 칸이 늘고'], ['T', 'q'], ['q', 'F', '칸 수의 로그'], ['F', 'P', '부피에 대한 기울기']],
    enter(m, st) { const q = m.mem; q.ph = q.ph ?? 2; q.go = q.go || 2; q.v = 1; q.mx0 = q.mx1 = null; if (st.ui && st.ui.mix) { q.mix0 = q.mix1 = null; } },
    tick(m, e) { const q = m.mem; if (still) return; q.ph = (q.ph || 0) + e; q.go = (q.go || 0) + e * (q.v || 1); },
    touch(m) { if (m.ui.adia) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [vgrip(m)] : []),
    pull(m, id, x) { m.set({V: clamp(round(vgrip(m).X(x) / 5) * 5, 10, 80)}, 'V'); },
    steps: [
      {
        k: '예상', h: '칸막이를 뺐다가 다시 닫으면<br>처음으로 돌아가는 쪽은?', p: '위는 헬륨과 네온, 아래는 양쪽 모두 헬륨이에요. 1몰씩이고 온도와 압력도 모두 같아요. 충분히 기다렸다가 다시 닫아요.',
        s: {V: 25, T: 300}, show: [], fix: 1, ui: {mix: 1}, ask: ['헬륨과 네온', '헬륨과 헬륨', '둘 다 아니다'],
        a: {h: '헬륨끼리는<br>처음과 똑같아요', show: [], ui: {mix: 2}, p: ['헬륨과 네온은 섞인 채로 남아요. 헬륨끼리는 오갔는지 가릴 방법이 없어요.', '맞아요. 헬륨 원자는 서로 똑같아서 자리를 바꾸었는지 가릴 방법이 없어요. 엔트로피도 늘지 않아요.', '원자들은 자리를 바꾸었지만 헬륨끼리는 똑같아서 가릴 방법이 없어요. 처음 상태와 같은 상태예요.'], enter: m => { m.mem.mx0 = m.mem.mx1 = null; }},
        go: '상태를 세어 볼까요?',
      },
      {
        k: '칸', h: '자리와 운동량의 넓이 h마다<br>상태가 하나예요', p: '가로는 자리, 세로는 운동량이에요. 상자를 늘리면 옆으로, 데우면 위아래로 칸이 늘어요. 한 방향의 칸 수는 L ÷ λ이고 세 방향을 곱하면 <b>V/λ³</b>이에요. 칸은 아주 크게 그렸어요.',
        s: {V: 25, T: 300}, show: ['q'], lit: ['V', 'T', 'q'], fix: 1, ui: {phase: 1},
      },
      {
        k: '이름표', h: '똑같은 원자끼리는 바꿔 놓아도<br>한 가지 상태예요', p: '원자 셋에 이름표를 붙이면 여섯 가지로 세지만, 진짜 원자에는 이름표가 없어요. 그래서 N개면 N!로 나눠요. <b>Z = (V/λ³)<sup>N</sup>/N!</b>',
        s: {V: 25, T: 300}, show: ['q'], lit: ['q'], fix: 1, ui: {tags: 1},
      },
      {
        k: '나눠 갖기', h: '원자마다 돌아가는 칸이<br>늘어야 엔트로피가 늘어요', p: '칸막이를 빼면 칸은 모두 2배예요. 헬륨끼리는 나눠 가질 원자도 2배라 그대로 8칸이지만, 네온과 섞이면 저마다 16칸이 돼요. 그래서 1몰씩이면 2R ln 2 = 11.5 J/K 늘어요.',
        s: {V: 25, T: 300}, show: ['q'], lit: ['q'], fix: 1, ui: {share: 1},
      },
      {
        k: '기울기', h: '부피를 늘리면 F가 내려가고<br>그 기울기가 압력이에요', p: '칸이 늘수록 F = −kT ln Z가 내려가요. 가파를수록 피스톤을 세게 밀어요. 벽을 때리는 분자를 하나도 세지 않았는데 <b>P = NkT/V</b>가 나왔어요. 300 K 헬륨 1몰이에요.',
        s: {V: 25, T: 300}, fix: 1, lit: ['V', 'q', 'F', 'P'], ui: {slope: 1},
      },
      {
        k: '견주기', h: '칸을 세기만 했는데<br>잰 엔트로피와 같아요', p: '네온 1몰을 27.2 K의 기체로 만들 때까지 잰 값은 96.4 J/K이에요. λ 속의 h를 써서 칸을 세어도 96.4예요. 왼쪽 막대를 나눈 크기는 어림이에요.',
        s: {V: 25, T: 300}, fix: 1, lit: ['q'], ui: {neon: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `원자마다 ${man(QC(s))} 칸,<br>압력은 ${num(M.press(s.V, s.T))} kPa예요`, p: '헬륨 1몰이에요. 피스톤을 끌어 부피를 바꾸고 온도도 바꿔 보세요. <b>F = −NkT [ln(V/Nλ³) + 1]</b>',
        s: {V: 50, T: 300}, b: {V: 25, T: 300}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '400 K, 10 L의 헬륨을 열 없이<br>100 K로 식혔어요. 부피는?', p: '열을 주고받지 않고 천천히 부풀면 원자마다 쓸 수 있는 칸 수가 그대로예요. 칸 수는 V × T<sup>3/2</sup>에 비례해요. 부피를 맞춰 보세요.',
            s: {V: 20, T: 100}, b: {V: 20, T: 100}, show: [], fix: ['T'], ui: {adia: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return 1.1; }, ok: m => round(m.s.V) === 80,
            yes: '맞았어요. 80 L예요', yp: '온도가 ¼이면 T<sup>3/2</sup>은 ⅛이에요. 부피가 8배여야 칸 수가 그대로 20만 칸이에요. 단열 과정의 TV<sup>2/3</sup> = 일정과 같은 말이에요.',
            no: m => `${num(m.s.V)} L면 ${man(QC(m.s))} 칸뿐이에요. 처음은 20만 칸이었어요.`,
          },
          {
            h: '빛만큼 빠른 입자들은<br>평균 에너지가 얼마일까요?', p: '보통 기체는 E = p²/2m이라 칸 수가 T<sup>3/2</sup>에 비례하고 평균 에너지는 3/2 kT예요. E = pc인 입자들은 온도가 2배면 쓸 수 있는 운동량도 2배예요.',
            s: {V: 25, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 1}, after: {fast: 2}, then: m => { m.t = 0; }, ask: ['3/2 kT', '2 kT', '3 kT'], ok: 2,
            yes: '맞았어요. 3 kT예요', yp: '세 방향이니 칸 수는 T³에 비례해요. U = kT² × d ln Z/dT라서, Z가 T의 a제곱에 비례하면 평균 에너지는 a kT예요. 압력은 칸 수가 여전히 V에 비례하니 똑같이 NkT/V예요.',
            why: ['이것은 E = p²/2m일 때예요. 운동량이 √T가 아니라 T에 비례해요.', '운동량은 세 방향으로 늘어요. 칸 수는 2³배예요.', ''],
          },
          {
            h: '멈춘 상태가 가장 흔하다면<br>가장 흔한 속력도 0일까요?', p: '볼츠만 인자 e<sup>−mv²/2kT</sup>은 v = 0에서 가장 커요. 그렇다면 분자들의 속력 가운데 0이 가장 흔할까요?',
            s: {V: 25, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {shell: 1}, after: {shell: 2}, then: m => { m.t = 0; }, ask: ['0이 가장 흔하다', '0이 아니다', '모든 속력이 고르다'], ok: 1,
            yes: '맞았어요. 0이 아니에요', yp: '속력이 v인 칸은 반지름이 v인 껍질에 있어서 수가 v²에 비례해요. 줄어드는 인자와 곱하면 v = √(2kT/m)에서 가장 커요. 이것이 맥스웰 분포예요.',
            why: ['상태 하나만 보면 맞아요. 그런데 속력이 0인 칸은 가운데 하나뿐이에요.', '', '아주 빠른 상태에는 분자가 거의 없어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.mix) mixing(g, m, ui.mix === 2); else if (ui.phase) phase(g, m); else if (ui.tags) tags(g, m); else if (ui.share) share(g, m); else if (ui.slope) slope(g, m); else if (ui.neon) neon(g, m); else if (ui.adia) adia(g, m); else if (ui.fast) fastBand(g, m, ui.fast === 2); else if (ui.shell) shells(g, m, ui.shell === 2); else vplay(g, m); },
  };

  Flow.add('X32-05', {parts: [wave, count]});
})();
