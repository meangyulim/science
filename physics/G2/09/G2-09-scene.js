/* G2-09 자체 유도
   ① 켤 때: 10 V 전지 · 전구 · 코일. 10 V 를 전구와 코일이 나눠 쓴다. 실제로는 1초도 안 걸리는 일을 5배 천천히 보여 준다.
   ② 끊을 때: 전류가 0 이 되는 동안 코일이 만드는 전압과, 자기장에 쌓여 있던 에너지. 계산은 G2-09-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_09;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor, exp, log10} = Math, TAU = PI * 2;
  const COIL = '#1d7c86', RES = '#b34f05', TIME = C.green, TAUC = '#56647a', AMP = '#9a6b00', VOLT = C.plum, EN = C.orange, ENT = C.orangeT, MAG = C.orange, CU = '#c97d47', CUD = '#8a4f22', GO = '#ffd34d', WIRE = '#7a5a34';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const ring = (g, x, y, a, b, c, w, a0 = 0, a1 = TAU) => { g.beginPath(); g.ellipse(x, y, a, b, 0, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  const veil = (g, m, h, c = '250,249,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 22, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 82, h);
  };
  const room = (g, w, h, y) => { pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe'); if (y >= h) return; pen.fade(g, 0, y, w, h - y, '#dcc7a2', '#c9ae80'); g.fillStyle = '#b8986a'; g.fillRect(0, y, w, 2.4); };
  const chain = (g, m, x, W, R, o = {}) => {
    const {small, A, h} = m, y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 26), H = (y1 - y0) / R.length;
    card(g, x, y0, W, y1 - y0);
    R.forEach(([n, v, c], i) => {
      const y = y0 + H * (i + .5), last = i === R.length - 1;
      if (i) pen.line(g, [[x + (small ? 8 : 18), y - H / 2], [x + W - (small ? 8 : 18), y - H / 2]], last ? '#8b97a2' : '#e6e1f0', last ? 2 : 1.2);
      pen.text(g, n, x + W / 2, y - (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, v, x + W / 2, y + (small ? 10 : 14), small ? 15 : 22, {halo: 0, c, w: 600});
    });
  };
  /* 전구. k 는 밝기 0~1 */
  const bulb = (g, x, y, r, k) => {
    if (k > .01) { const s = g.createRadialGradient(x, y, r * .2, x, y, r * 3.1); s.addColorStop(0, `rgba(255,205,70,${.85 * k})`); s.addColorStop(1, 'rgba(255,215,90,0)'); pen.dot(g, x, y, r * 3.1, s); }
    pen.box(g, x - r * .46, y + r * .78, r * .92, r * .75, r * .12, '#8794a0'); for (const q of [.95, 1.17]) pen.line(g, [[x - r * .46, y + r * q], [x + r * .46, y + r * q]], '#5f6b78', max(1, r * .07));
    pen.dot(g, x, y, r, `rgb(255,${round(mix(250, 222, k))},${round(mix(240, 120, k))})`); ring(g, x, y, r, r, '#8794a0', max(1.4, r * .09));
    pen.line(g, [[x - r * .24, y + r * .8], [x - r * .38, y - r * .1]], '#8794a0', max(1, r * .06)); pen.line(g, [[x + r * .24, y + r * .8], [x + r * .38, y - r * .1]], '#8794a0', max(1, r * .06));
    pen.line(g, Array.from({length: 17}, (_, i) => [x + (i / 16 - .5) * r * .76, y - r * .1 + sin(i * 1.57) * r * .13]), k > .3 ? '#e07b12' : '#9a6a3a', max(1.2, r * .09));
  };
  /* 철심에 감은 코일. 가운데 (x, y), 길이 L, 반지름 R */
  const coil = (g, x, y, L, R, n, o = {}) => {
    const rx = R * .26, wd = L / n * .72, X = i => x - L / 2 + L * (i + .5) / n;
    if (o.core !== 0) { pen.box(g, x - L * .64, y - R * .5, L * 1.28, R, R * .16, '#8794a0'); pen.box(g, x - L * .64, y - R * .5, L * 1.28, R * .24, R * .12, '#b7c1ca'); }
    for (let i = 0; i < n; i++) { ring(g, X(i), y, rx, R, CUD, wd + max(1, wd * .22), -PI / 2, PI / 2); ring(g, X(i), y, rx, R, CU, wd, -PI / 2, PI / 2); }
  };
  /* 철심에서 나와 돌아가는 자기력선. k 는 0~1 세기, n 은 한쪽의 줄 수 */
  const lines = (g, x, y, L, R, k, n, small) => {
    for (let i = 0; i < n; i++) {
      const f = clamp(k * n - i, 0, 1); if (f < .03) continue;
      const a = L * .64 + 6 + i * R * .34, b = R * (1.25 + i * .42);
      for (const q of [-1, 1]) { g.save(); g.globalAlpha *= f; const P = Array.from({length: 41}, (_, j) => { const t = PI * j / 40; return [x + a * cos(t) * (1 + .16 * sin(t) ** 2), y + q * (R * .12 * (i + 1) + b * sin(t) ** .8)]; }); pen.line(g, P, MAG, small ? 1.5 : 2.6); const u = P[20], v = P[21]; head(g, u[0], u[1], atan2(v[1] - u[1], v[0] - u[0]), small ? 4.4 : 8, MAG); g.restore(); }
    }
  };
  /* 불꽃 */
  const spark = (g, x1, y1, x2, y2, k, t) => {
    if (k < .02) return;
    const n = 9, a = atan2(y2 - y1, x2 - x1), L = hypot(x2 - x1, y2 - y1), P = s => Array.from({length: n + 1}, (_, i) => { const u = i / n, j = i % n ? sin(i * 12.9 + s * 78.2) * L * .17 : 0; return [x1 + (x2 - x1) * u - sin(a) * j, y1 + (y2 - y1) * u + cos(a) * j]; });
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, s = g.createRadialGradient(mx, my, 1, mx, my, L * 1.5); s.addColorStop(0, `rgba(150,190,255,${.75 * k})`); s.addColorStop(1, 'rgba(150,190,255,0)'); pen.dot(g, mx, my, L * 1.5, s);
    const q = still ? 1 : floor(t * 18); g.save(); g.globalAlpha *= k; pen.line(g, P(q), '#5d8df0', max(3, L * .1)); pen.line(g, P(q), '#fff', max(1.4, L * .045)); pen.line(g, P(q + 5), 'rgba(120,165,255,.8)', max(1, L * .03)); g.restore();
  };
  /* 전원 장치: 가운데 (x, y) */
  const supply = (g, x, y, k, t) => {
    pen.box(g, x - 50 * k, y - 27 * k, 100 * k, 54 * k, 7 * k, '#4a5866'); pen.box(g, x - 50 * k, y - 27 * k, 100 * k, 6 * k, 4 * k, '#66778a'); pen.box(g, x - 38 * k, y - 15 * k, 50 * k, 26 * k, 3 * k, '#12241c');
    pen.text(g, t, x - 13 * k, y - 1.5 * k, 15 * k, {halo: 0, c: '#7df0a8', w: 600}); pen.dot(g, x + 27 * k, y - 4 * k, 7 * k, '#d8dfe6'); pen.line(g, [[x + 27 * k, y - 4 * k], [x + 31 * k, y - 9 * k]], '#4a5866', 2 * k);
    for (const [q, c] of [[-1, '#2b3640'], [1, C.red]]) pen.dot(g, x + q * 41 * k, y + 19 * k, 4.4 * k, c);
  };
  /* 네모난 회로: 왼쪽 위 전구, 오른쪽 위 코일, 아래 전원과 스위치. on 은 스위치 */
  const loop = (g, m, B, s, I, o = {}) => {
    const {small} = m, k = B.k, x0 = B.x, x1 = B.x + B.w, y0 = B.y, y1 = B.y + B.h, lw = small ? 2.4 : 4.4, bx = mix(x0, x1, .24), cx = mix(x0, x1, .69), sx = mix(x0, x1, .24), px = mix(x0, x1, .66), sl = 40 * k;
    pen.line(g, [[sx - sl / 2, y1], [x0, y1], [x0, y0], [x1, y0], [x1, y1], [sx + sl / 2, y1]], WIRE, lw); 
    if (o.field !== 0) lines(g, cx, y0, 92 * k, 25 * k, I / 2.5, 3, small);
    coil(g, cx, y0, 92 * k, 25 * k, max(4, round(4 + s.L * 4)));
    if (o.neon) { const ny = y0 + B.h * .46; pen.line(g, [[cx - 74 * k, y0], [cx - 74 * k, ny], [cx + 74 * k, ny], [cx + 74 * k, y0]], WIRE, lw * .75); }
    /* 전류: 전원의 + 에서 나와 코일과 전구를 지난다 (반시계) */
    const L = 2 * (B.w + B.h), at = d => { d = ((d % L) + L) % L; if (d < B.h) return [x1, y1 - d]; d -= B.h; if (d < B.w) return [x1 - d, y0]; d -= B.w; if (d < B.h) return [x0, y0 + d]; return [x0 + d - B.h, y1]; };
    if (I > .02) for (let i = 0; i < 14; i++) { const p = at((m.mem.ph || 0) * 46 * k + i * L / 14); if (abs(p[1] - y0) < 1 && abs(p[0] - cx) < 60 * k) continue; pen.dot(g, p[0], p[1], small ? 2.8 : 5, '#fff'); pen.dot(g, p[0], p[1], small ? 2 : 3.7, '#e0a000'); }
    bulb(g, bx, y0 - 9 * k, 24 * k, clamp((I * I * s.R) / 20, 0, 1));
    supply(g, px, y1, k, '10 V');
    pen.line(g, [[sx - sl / 2, y1], [sx - sl / 2 + sl * cos(o.on ? 0 : -.62), y1 + sl * sin(o.on ? 0 : -.62)]], '#c8402f', lw * 1.35); for (const q of [-1, 1]) pen.dot(g, sx + q * sl / 2, y1, lw * 1.05, '#2b3640');
    return {bx, cx, sx, px, y0, y1};
  };
  /* 10 V 를 나누는 막대: 위가 코일, 아래가 전구 */
  const split = (g, m, x, y, W, H, vl, o = {}) => {
    const {small} = m, b = H * vl / 10;
    pen.box(g, x, y, W, H, 5, '#e9e4f3'); g.save(); g.beginPath(); g.roundRect(x, y, W, H, 5); g.clip(); g.fillStyle = VOLT; g.fillRect(x, y, W, b); g.fillStyle = '#e8b54a'; g.fillRect(x, y + b, W, H - b); if (b > 1 && b < H - 1) { g.fillStyle = '#fff'; g.fillRect(x, y + b - 1, W, 2); } g.restore();
    const px = small ? 13 : 16; if (b > (small ? 18 : 28)) pen.text(g, trim(vl), x + W / 2, y + b / 2, o.px || px, {halo: 0, c: '#fff', w: 600}); if (H - b > (small ? 18 : 28)) pen.text(g, trim(10 - vl), x + W / 2, y + b + (H - b) / 2, o.px || px, {halo: 0, c: '#5b3c00', w: 600});
  };
  /* 전류–시간 그래프의 자리 */
  const frame = (g, m, x, y, W, H, o = {}) => {
    const {small} = m, l = small ? 25 : 50, b = small ? 24 : 40, t = small ? 25 : 44, tm = o.tm || 1, im = o.im || 2.6, px = small ? 13 : 15, X = v => x + l + (W - l - (small ? 10 : 24)) * v / tm, Y = v => y + H - b - (H - b - t) * v / im;
    card(g, x, y, W, H);
    for (const v of o.iv || [1, 2]) { pen.line(g, [[X(0), Y(v)], [X(tm), Y(v)]], '#e8e4f0', 1.2); pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of o.tv || [.2, .4, .6, .8]) pen.text(g, `${trim(v)}`, X(v), Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    pen.text(g, small ? 'A' : '전류 (A)', x + (small ? 7 : 14), y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: AMP, w: 600}); if (!small || o.sec) pen.text(g, '초', x + W - (small ? 7 : 12), Y(0) + (small ? 11 : 17), px, {al: 'right', halo: 0, c: TIME, w: 600});
    pen.line(g, [[X(0), Y(im) - 2], [X(0), Y(0)], [X(tm) + (small ? 3 : 8), Y(0)]], '#8b97a2', 1.8);
    return {X, Y};
  };

  /* ═══ ① 켤 때 ═══ */
  const top = s => M.top(s.R), T1 = s => M.tau(s.L, s.R), I1 = s => M.amp(s.L, s.R, s.t), V1 = s => M.back(s.L, s.R, s.t), G1 = s => M.slope(s.L, s.R, s.t);
  const curve = (P, L, R, a, b, n = 80) => Array.from({length: n + 1}, (_, i) => { const t = mix(a, b, i / n); return [P.X(t), P.Y(M.amp(L, R, t))]; });
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 22), x1 = w - (small ? 6 : 26), W = x1 - x0, H = h - A.y0, k = small ? .52 : min(1.05, W / 720), cw = W * (small ? .47 : .47), sp = small ? 27 : 50;
    return {x0, x1, W, H, k, box: {x: x0 + 10 * k, y: A.y0 + H * (small ? .37 : .35), w: cw - 24 * k, h: H * (small ? .44 : .45), k}, sx: x0 + cw + (small ? 5 : 20), sp, sy: A.y0 + (small ? 24 : 46), sh: H - (small ? 56 : 112), gx: x0 + cw + sp + (small ? 12 : 48), gy: A.y0 + (small ? 2 : 10), gh: H - (small ? 9 : 36)};
  };
  /* 물 위의 배 */
  const boat = (g, x, y, k, load, t) => {
    const b = sin(t * 2.1 + load) * 1.4 * k; g.save(); g.translate(x, y + b);
    if (load) for (const [a, c, d] of [[-46, '#c86a4a', 0], [-14, '#5a88b8', 0], [18, '#d0a03e', 0], [-30, '#7a9a5e', 1], [2, '#b55a7a', 1]]) { pen.box(g, a * k, (-32 - d * 19) * k, 30 * k, 18 * k, 2, c); for (const q of [8, 15, 22]) pen.line(g, [[(a + q) * k, (-30 - d * 19) * k], [(a + q) * k, (-16 - d * 19) * k]], 'rgba(255,255,255,.3)', 1.4 * k); }
    pen.box(g, -78 * k, -44 * k, 27 * k, 32 * k, 4 * k, '#fff'); pen.box(g, -73 * k, -38 * k, 17 * k, 11 * k, 2 * k, '#8fc1e3'); pen.box(g, -70 * k, -56 * k, 9 * k, 13 * k, 2 * k, '#c23a2b');
    pen.area(g, [[-88 * k, -14 * k], [86 * k, -14 * k], [62 * k, 16 * k], [-76 * k, 16 * k]], load ? '#46596a' : '#3f7fd0'); pen.area(g, [[-88 * k, -14 * k], [86 * k, -14 * k], [80 * k, -7 * k], [-85 * k, -7 * k]], '#e9eef3');
    g.restore();
  };
  const boats = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, k = small ? .5 : .92, x0 = A.x0 + (small ? 54 : 110), T = 7.2, t = still ? 1.1 : (m.t % T) * .42, D = W * (small ? .32 : .36);
    pen.fade(g, 0, 0, w, h, '#dcecf8', '#f4f9fc');
    [[.2, .5, 0, '작은 배'], [.2 * 3, 1.0, 1, '짐을 실은 무거운 배']].forEach(([tau, q, load, name], i) => {
      const y = A.y0 + H * (small ? .36 : .36) + i * H * .47, v = 1 - exp(-t / tau), x = x0 + D * (t - tau * v) * (small ? .3 : .42) % (W * .56);
      pen.fade(g, 0, y + 5 * k, w, H * .16, '#7fbfe0', '#b9dcee'); for (let j = 0; j < 9; j++) { const X = (j * W / 8 + (still ? 0 : m.t * 6)) % (W + 40) + A.x0 - 20; pen.line(g, [[X, y + 20 * k + (j % 3) * 9 * k], [X + 34 * k, y + 20 * k + (j % 3) * 9 * k]], 'rgba(255,255,255,.75)', 2.4 * k); }
      if (v > .1) for (let j = 1; j < 4; j++) pen.line(g, [[x - (88 + j * 16) * k, y + (6 + j * 2) * k], [x - (100 + j * 16 + 22 * v) * k, y + (6 + j * 2) * k]], 'rgba(255,255,255,.95)', 3 * k);
      boat(g, x, y, k, load, still ? 0 : m.t);
      pen.arrow(g, x + 92 * k, y - 4 * k, x + (92 + 6 + 105 * v) * k, y - 4 * k, AMP, small ? 4.5 : 8);
      pen.chip(g, name, A.x0 + (small ? 6 : 16), y - (load ? 74 : 72) * k - (small ? 8 : 6), small ? 13 : 16, {al: 'left', W: w});
      const X = w - (small ? 104 : 214), gw = small ? 98 : 188, gh = H * (small ? .4 : .38), gy = y - gh * .78; card(g, X, gy, gw, gh); const a = X + (small ? 9 : 18), b = gy + gh - (small ? 9 : 16), kw = gw - (small ? 18 : 36), kh = gh - (small ? 32 : 56);
      pen.text(g, '빠르기', a, gy + (small ? 12 : 21), small ? 13 : 15, {al: 'left', halo: 0, c: AMP, w: 600}); pen.line(g, [[a, b - kh], [a + kw, b - kh]], '#8b97a2', 1.3, [4, 4]); pen.line(g, [[a, b - kh - 5], [a, b], [a + kw, b]], '#8b97a2', 1.6);
      const P = Array.from({length: 61}, (_, j) => { const u = j / 60 * 3.02; return [a + kw * j / 60, b - kh * (1 - exp(-u / tau)), u]; }); pen.line(g, P, 'rgba(154,107,0,.25)', small ? 1.6 : 2.6); const now = P.filter(p => p[2] <= t); if (now.length > 1) pen.line(g, now, AMP, small ? 2.6 : 4.2);
    });
    if (!small) pen.text(g, '두 배의 엔진은 똑같은 힘으로 밀어요', A.x0 + 16, h - 22, 15, {al: 'left', c: C.soft});
    veil(g, m, h, '249,251,253');
  };
  /* 자기력선이 늘어나는 코일: 전류가 바뀌는 동안에만 전압이 생긴다 */
  const RAMP = [[0, .5, 0, 0], [.5, 2.5, 0, 2], [2.5, 3.7, 2, 2], [3.7, 4.2, 2, 0], [4.2, 5.2, 0, 0], [5.2, 5.7, 0, 2], [5.7, 7, 2, 2]];
  const ramp = t => { const q = RAMP.find(r => t <= r[1]) || RAMP[RAMP.length - 1]; return {I: mix(q[2], q[3], clamp((t - q[0]) / (q[1] - q[0]), 0, 1)), V: (q[3] - q[2]) / (q[1] - q[0])}; };
  const self = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, flat = ui.flat, t = flat ? 3 : still ? 1.6 : m.t * .8 % 7, {I, V} = ramp(t), cw = W * (flat ? .62 : small ? .5 : .52), cx = A.x0 + cw * (small ? .5 : .52), cy = A.y0 + H * .4, k = small ? .62 : 1.28;
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    const y1 = cy + H * (small ? .4 : .4), x = cx - 66 * k, x2 = cx + 66 * k, lw = small ? 2.6 : 5;
    pen.line(g, [[x, cy + 26 * k], [x, y1], [x2, y1], [x2, cy + 26 * k]], WIRE, lw);
    lines(g, cx, cy, 100 * k, 27 * k, I / 2, 4, small); coil(g, cx, cy, 100 * k, 27 * k, 9);
    if (I > .02) for (let i = 0; i < 3; i++) { const u = ((still ? .3 : m.mem.ph * .16) + i / 3) % 1; pen.dot(g, mix(x, x2, u), y1, small ? 3.4 : 6, '#e0a000'); }
    /* 코일 속에서 전류는 왼쪽으로 흐른다. 전류가 늘면 막는 전압은 오른쪽, 줄면 왼쪽 */
    const ya = cy + (small ? 27 : 54), yb = ya + (small ? 12 : 24), yc = yb + (small ? 17 : 30);
    if (I > .05) pen.arrow(g, cx + (small ? 12 : 26) * I, ya, cx - (small ? 12 : 26) * I, ya, AMP, small ? 4.5 : 8);
    if (abs(V) > .1) { const d = V > 0 ? 1 : -1, l = (small ? 8 : 15) * abs(V) + (small ? 10 : 18); pen.arrow(g, cx - d * l / 2, yb, cx + d * l / 2, yb, VOLT, small ? 5 : 9); pen.chip(g, V > 0 ? '느는 것을 막아요' : '주는 것을 막아요', cx, yc, small ? 13 : 16, {c: VOLT, W: w}); }
    else if (!flat) pen.chip(g, I ? '그대로면 0 V' : '전류 0', cx, yc, small ? 13 : 16, {c: C.soft, W: w});
    veil(g, m, h);
    if (flat) { pen.chip(g, '전류 2 A 그대로', cx, y1, fs, {c: AMP, W: w}); const x = A.x0 + W * (small ? .7 : .72), gw = w - x - (small ? 6 : 26); chain(g, m, x, gw, [['1초에 바뀐', '0 A', AMP], ['코일의 L', '× 1 H', COIL], ['코일의 전압', ui.flat > 1 ? '0 V' : '?', VOLT]]); return; }
    /* 전류와 전압의 그래프 */
    const gx = A.x0 + cw + (small ? 4 : 16), gw = w - gx - (small ? 6 : 26), gap = small ? 6 : 14, gh = (H - (small ? 11 : 38) - gap) / 2, X = v => gx + (small ? 12 : 26) + (gw - (small ? 22 : 50)) * v / 7;
    [['전류', AMP, 2.3, r => r.I], ['코일의 전압', VOLT, 5, r => r.V]].forEach(([n, c, mx, f], i) => {
      const y = A.y0 + (small ? 2 : 10) + i * (gh + gap), z = i ? y + gh * .58 : y + gh - (small ? 11 : 22), ky = i ? gh * .32 / 4 : (gh - (small ? 38 : 72)) / 2; card(g, gx, y, gw, gh);
      pen.text(g, n, gx + (small ? 8 : 16), y + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, c, w: 600}); pen.line(g, [[X(0), z], [X(7), z]], '#8b97a2', 1.6);
      const P = []; for (const r of RAMP) { const v0 = i ? (r[3] - r[2]) / (r[1] - r[0]) : r[2], v1 = i ? v0 : r[3]; P.push([X(r[0]), z - v0 * ky, r[0]], [X(r[1]), z - v1 * ky, r[1]]); }
      pen.line(g, P, i ? 'rgba(160,58,148,.24)' : 'rgba(154,107,0,.26)', small ? 1.8 : 3);
      const Q = P.filter(p => p[2] <= t); const e = [X(t), z - f({I, V}) * ky]; if (i && Q.length && abs(Q[Q.length - 1][1] - e[1]) > 1) Q.push([e[0], Q[Q.length - 1][1]]); pen.line(g, [...Q, e], c, small ? 2.6 : 4.4); pen.dot(g, e[0], e[1], small ? 4 : 7, c);
      const lab = i ? [[1.5, 1, '1 V'], [3.95, -4, '−4 V'], [5.45, 4, '4 V']] : [[1.8, .75, small ? '1 A/s' : '1초에 1 A'], [5.62, .75, small ? '4 A/s' : '1초에 4 A']]; for (const [a, b, s] of lab) if (t > a) pen.text(g, s, X(a) + (i ? (b < 0 ? -(small ? 6 : 10) : 0) : small ? 1 : 4), z - b * ky + (i ? (b < 0 ? 0 : -(small ? 9 : 14)) : 0), small ? 13 : 15, {al: i ? (b < 0 ? 'right' : 'center') : 'left', c, w: 600});
    });
  };
  const onPart = {
    k: '켤 때', nick: '스위치를 켤 때', s: {L: 1, R: 5, t: .2}, b: {L: 1, R: 5, t: .2}, act: 't', cols: '1fr 1fr 1.2fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '코일의 자체 유도 계수', u: 'H', d: 2, fmt: v => trim(v, 2), min: .5, max: 2, step: .25, x0: .1, c: COIL},
      R: {i: 1, at: [0, 1], n: '회로의 저항', u: 'Ω', min: 4, max: 10, step: 1, x0: 2, c: RES},
      T: {at: [1, 0], n: '63%까지 걸리는 시간', u: '초', d: 2, c: TAUC, f: T1, lo: () => 0, e: s => `${tint(COIL, trim(s.L, 2) + ' H')} ÷ ${tint(RES, num(s.R) + ' Ω')}`},
      t: {i: 1, at: [1, 1], n: '스위치를 닫은 뒤', u: '초', d: 2, min: 0, max: 1, step: .02, x0: 0, c: TIME},
      I: {at: [2, .5], n: '지금 전류', u: 'A', d: 2, c: AMP, f: I1, lo: () => 0, e: s => `${tint(RES, trim(top(s), 2) + ' A')}의 ${num(I1(s) / top(s) * 100)}%`},
      V: {at: [3, .5], n: '코일이 버티는 전압', u: 'V', d: 1, fmt: v => trim(v), c: VOLT, f: V1, lo: () => 0, e: s => `${tint(COIL, trim(s.L, 2) + ' H')} × 1초에 ${tint(AMP, trim(G1(s), 1) + ' A')}`},
    },
    l: [['L', 'T', '클수록 오래 걸려요'], ['R', 'T'], ['T', 'I'], ['t', 'I'], ['I', 'V', '늘어나는 빠르기만큼']],
    steps: [
      {
        k: '예상', h: '스위치를 닫는 바로 그 순간,<br>10 V는 어디에 걸릴까요?', p: '10 V 전원에 전구와 코일을 한 줄로 이었어요. 코일을 이은 전구는 늦게 밝아져요. 닫는 순간에는 전구와 코일 가운데 누가 10 V를 쓸까요?',
        s: {L: 1, R: 5, t: 0}, b: {L: 1, R: 5, t: 0}, show: [], fix: 1, ui: {cir: 1, off: 1}, ask: ['모두 전구에', '모두 코일에', '반씩 나눠서'],
        a: {h: '닫는 순간에는<br>코일이 10 V를 다 버텨요', show: ['V'], ui: {cir: 1, run: 1, nt: 1}, p: ['전구에 전압이 걸리려면 전류가 흘러야 해요. 닫는 순간에는 전류가 0이라 10 V가 모두 코일에 걸려요.', '맞아요. 전류가 아직 0이라 전구는 전압을 쓰지 못해요. 전류가 늘면서 코일의 몫이 전구로 넘어가요.', '나중에도 반씩은 아니에요. 처음에는 모두 코일에 걸렸다가, 전류가 늘면서 조금씩 전구로 넘어가요.']},
        go: '코일은 왜 버틸까요?',
      },
      {
        k: '버티기', h: '자기 전류가 바뀌면<br>코일은 스스로 막아서요', p: '전류가 바뀌면 코일 속을 지나는 자기력선도 바뀌어요. 그러면 코일은 그 변화를 막는 전압을 만들어요. 1초에 1 A씩 바뀔 때 1 V가 생기면 <b>자체 유도 계수</b>가 1 H(헨리)예요.',
        s: {L: 1, R: 5, t: 0}, b: {L: 1, R: 5, t: 0}, show: [], lit: ['L'], fix: 1, ui: {self: 1},
      },
      {
        k: '조금씩', h: '0.1초마다 셈하면<br>느는 폭이 절반씩 줄어요', p: '처음에는 10 V를 모두 코일이 버티니 1초에 10 A, 0.1초에 1 A가 늘어요. 이제 전구가 5 V를 쓰니 코일에는 5 V만 남고, 다음 0.1초에는 0.5 A만 늘어요.',
        s: {L: 1, R: 5, t: 0}, b: {L: 1, R: 5, t: 0}, show: ['V'], lit: ['V'], fix: 1, ui: {hop: 1, nt: 1, count: 1},
      },
      {
        k: '곡선', h: '더 잘게 나누면<br>매끈한 곡선이 돼요', p: '남은 전압이 줄수록 느는 빠르기도 줄어서 2 A에 천천히 다가가요. L ÷ R = 0.2초가 지나면 63%, 1초쯤이면 거의 다 자라요. <b>I = (V/R)(1 − e<sup>−Rt/L</sup>)</b>',
        s: {L: 1, R: 5, t: .2}, b: {L: 1, R: 5, t: .2}, show: ['T', 'I', 'V'], lit: ['T', 't', 'I'], fix: 1, ui: {fine: 1},
      },
      {
        k: '닮은꼴', h: '무거운 배가<br>늦게 빨라지는 것과 같아요', p: '같은 엔진으로 밀어도 무거운 배는 천천히 빨라져요. 그래도 마지막 빠르기는 같아요. 질량은 L, 엔진의 힘은 전압, 물의 저항은 저항, 빠르기는 전류와 닮았어요.',
        s: {L: 1, R: 5, t: .2}, show: [], lit: ['L'], fix: 1, ui: {boat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.t < .01 ? '닫는 순간에는 전류가 0이고<br>코일이 10 V를 버텨요' : `${num(s.t, 2)}초 뒤에는 ${num(I1(s), 2)} A,<br>마지막의 ${num(I1(s) / top(s) * 100)}%예요`), p: '그래프의 점을 끌어 시간을 옮겨 보세요. L을 키우면 늦어지고, R을 키우면 빨리 끝나지만 전류가 작아요. <b>V = RI + L·ΔI/Δt</b>',
        s: {L: 1.5, R: 5, t: .2}, b: {L: 1, R: 5, t: .2}, act: 'L', ui: {cir: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전류가 1 A가 된 순간,<br>코일이 버티는 전압은?', p: '전원은 10 V, 회로의 저항은 5 Ω, 코일은 1 H예요. 전류는 아직 늘어나고 있어요.',
            s: {L: 1, R: 5, t: .14}, b: {L: 1, R: 5, t: .14}, show: [], fix: 1, ui: {cir: 1, q: 1, fz: 1}, after: {q: 0}, ask: ['10 V', '5 V', '0 V'], ok: 1,
            yes: '맞았어요. 5 V예요', yp: '저항이 5 Ω × 1 A = 5 V를 쓰니 10 V에서 5 V가 남아요. 그래서 이 순간 전류는 1초에 5 A의 빠르기로 늘고 있어요.',
            why: ['10 V를 다 버티는 것은 전류가 0인 순간뿐이에요. 지금은 저항도 전압을 써요.', '', '0 V가 되는 것은 전류가 더는 늘지 않을 때예요.'],
          },
          {
            h: '0.4초 뒤에 63%가 되도록<br>코일과 저항을 골라 보세요', p: '지금은 0.75 H와 5 Ω이라 0.15초 만에 63%가 돼요. 두 막대를 움직이고 켜 보세요.',
            s: {L: .75, R: 5, t: 0}, b: {L: .75, R: 5, t: 0}, act: 'L', show: [], fix: ['t'], ui: {cir: 1, aim: .4, wait: 1}, btn: '켜 보기', throw: m => { m.again = 0; m.mem.t0 = m.t; Object.assign(m.ui, {run: 1, wait: 0}); return 3.4; }, after: {wait: 0, run: 0, fz: 1}, then: m => { m.set({t: .4}); },
            ok: m => abs(T1(m.s) - .4) < .004, yes: '맞았어요. 0.4초예요', yp: ({s}) => `L ÷ R이 0.4초면 돼요. ${trim(s.L, 2)} ÷ ${num(s.R)} = 0.4예요. 다섯 배인 2초쯤이면 거의 다 자라요.`,
            no: m => `${num(T1(m.s), 2)}초 만에 63%가 됐어요. ${T1(m.s) < .4 ? 'L을 키우거나 R을 줄여' : 'L을 줄이거나 R을 키워'} 보세요.`,
          },
          {
            h: '전류가 다 자라 2 A로 일정하면<br>코일의 전압은 어떻게 될까요?', p: '코일의 자체 유도 계수는 1 H이고, 자기력선이 가득해요. 코일의 저항은 아주 작다고 보아요.',
            s: {L: 1, R: 5, t: 1}, b: {L: 1, R: 5, t: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {self: 1, flat: 1}, after: {flat: 2}, ask: ['가장 크다', '10 V 그대로다', '0 V다'], ok: 2,
            yes: '맞았어요. 0 V예요', yp: '코일은 전류의 크기가 아니라 바뀌는 빠르기에 맞서요. 1초에 바뀌는 전류가 0이면 1 H × 0 = 0 V예요. 이때 코일은 보통 도선과 같아요.',
            why: ['전류가 가장 크니 그럴 것 같지요. 코일은 전류가 바뀌는 빠르기에 맞서요.', '10 V를 다 버틴 것은 닫는 순간이에요. 지금은 전류가 바뀌고 있나요?', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem.ph = m.mem.ph || 0; },
    tick(m, e) {
      const {ui, mem} = m;
      if (ui.aim && ui.wait === 1 && m.s.t) { ui.run = 0; m.s.t = 0; m.dirty = true; }
      if (ui.run && !m.tw) { const t = ui.aim ? min(1, (m.t - mem.t0) / 3) : still ? 0 : clamp((m.t % 8 - 1.5) / 5, 0, 1), v = round(t * 200) / 200; if (v !== m.s.t) { m.s.t = v; m.dirty = true; } }
      mem.ph = (mem.ph || 0) + e * (ui.self ? 2 : ui.off ? 0 : I1(m.s));
    },
    knobs(m) { const P = m.mem.P; return m.ui.k && P ? [{id: 't', x: P.X(m.s.t), y: P.Y(I1(m.s)), r: 36}] : []; },
    pull(m, id, x) { const P = m.mem.P; if (P) m.set({t: clamp(round((x - P.X(0)) / (P.X(1) - P.X(0)) * 50) / 50, 0, 1)}, 't'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.boat) return boats(g, w, h, m);
      if (ui.self) return self(g, w, h, m);
      const G = geo(m), I = I1(s);
      if (ui.hop || ui.fine) {
        pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe'); veil(g, m, h);
        const H = G.H, x = G.x0 - (small ? 2 : 4), W = G.x1 - x, gh = ui.hop ? H * (small ? .56 : .55) : H - (small ? 9 : 36), y = A.y0 + (small ? 2 : 10), tm = ui.hop ? .5 : 1, P = frame(g, m, x, y, W, gh, {tm, im: 2.35, tv: ui.hop ? [.1, .2, .3, .4] : [.2, .4, .6, .8], sec: 1});
        pen.line(g, [[P.X(0), P.Y(2)], [P.X(tm), P.Y(2)]], '#8b6fb0', small ? 1.6 : 2.4, [7, 5]);
        if (ui.hop) {
          const Q = M.hops(1, 5, .1, 5), k = still ? 4 : clamp((m.t - .4) / 1.5, 0, 4), n = min(3, floor(k)), f = k >= 4 ? 1 : k - n, y2 = y + gh + (small ? 5 : 14), h2 = H - gh - (small ? 14 : 50), bw = min(small ? 34 : 74, (P.X(.1) - P.X(0)) * .62);
          card(g, x, y2, W, h2);
          for (let i = 0; i <= n; i++) {
            const a = Q[i], b = Q[i + 1], u = i < n ? 1 : f, vl = 10 - 5 * a[1], X = P.X(a[0]), Xc = (P.X(a[0]) + P.X(b[0])) / 2;
            pen.line(g, [[X, P.Y(a[1])], [P.X(mix(a[0], b[0], u)), P.Y(mix(a[1], b[1], u))]], AMP, small ? 3 : 5);
            if (u > .5) { pen.line(g, [[X, P.Y(a[1])], [P.X(b[0]), P.Y(a[1])], [P.X(b[0]), P.Y(b[1])]], '#8b97a2', small ? 1.3 : 1.8, [4, 4]); if (i < (small ? 2 : 3)) pen.text(g, `+${trim(b[1] - a[1], 2)}`, P.X(b[0]) + (small ? 3 : 8), P.Y((a[1] + b[1]) / 2) + (small ? 2 : 0), fs, {al: 'left', c: AMP, w: 600}); }
            pen.dot(g, X, P.Y(a[1]), small ? 3.6 : 6, AMP);
            split(g, m, Xc - bw / 2, y2 + (small ? 6 : 12), bw, h2 - (small ? 12 : 24), vl);
          }
          if (small) { pen.text(g, '코일', P.X(.45), y2 + h2 * .32, 13, {halo: 0, c: VOLT, w: 600}); pen.text(g, '전구', P.X(.45), y2 + h2 * .7, 13, {halo: 0, c: '#8a5c00', w: 600}); }
          if (!small) { pen.text(g, '코일', x + 12, y2 + 26, 15, {al: 'left', halo: 0, c: VOLT, w: 600}); pen.text(g, '전구', x + 12, y2 + h2 - 24, 15, {al: 'left', halo: 0, c: '#8a5c00', w: 600}); }
          return;
        }
        const st = still ? 3 : floor(m.t / 1.7) % 5, N = [[.1, 10], [.05, 20], [.025, 40], [0, 0], [0, 0]][st];
        if (N[1]) { const Q = M.hops(1, 5, ...N).map(q => [P.X(q[0]), P.Y(q[1])]); pen.line(g, curve(P, 1, 5, 0, 1), 'rgba(154,107,0,.25)', small ? 2 : 3); pen.line(g, Q, AMP, small ? 2.8 : 4.6); if (N[1] < 21) for (const q of Q) pen.dot(g, q[0], q[1], small ? 2.8 : 5, AMP); pen.chip(g, `${N[0]}초마다`, P.X(.62), P.Y(1.1), fs + (small ? 0 : 2), {c: AMP, W: w}); }
        else {
          pen.area(g, [[P.X(0), P.Y(0)], ...curve(P, 1, 5, 0, .2), [P.X(.2), P.Y(0)]], 'rgba(86,100,122,.14)'); pen.line(g, curve(P, 1, 5, 0, 1), AMP, small ? 3 : 5.4); pen.line(g, [[P.X(0), P.Y(0)], [P.X(.2), P.Y(2)]], VOLT, small ? 1.6 : 2.6, [6, 5]);
          pen.line(g, [[P.X(.2), P.Y(0)], [P.X(.2), P.Y(I)]], TAUC, small ? 2 : 3.2); pen.dot(g, P.X(.2), P.Y(I), small ? 5 : 8.5, TAUC); pen.chip(g, '0.2초에 63%', P.X(.2) + (small ? 10 : 18), P.Y(I) + (small ? 14 : 20), fs, {al: 'left', c: TAUC, W: w}); if (!small) pen.chip(g, '처음 기울기 1초에 10 A', P.X(.14) - 8, P.Y(2.18), 15, {al: 'left', c: VOLT, W: w}); pen.chip(g, '매끈한 곡선', P.X(.72), P.Y(1.62), fs, {c: AMP, W: w});
        }
        return;
      }
      room(g, w, h, h - (small ? 10 : 26));
      const on = !ui.off && !(ui.wait === 1), c = loop(g, m, G.box, s, on ? I : 0, {on});
      if (!small) { pen.text(g, '전구', c.bx, c.y0 + 48 * G.k, 15, {c: C.soft, w: 600}); pen.text(g, `코일 ${trim(s.L, 2)} H`, c.cx, c.y0 + 58 * G.k, 15, {c: COIL, w: 600}); if (ui.run) pen.text(g, `${ui.aim ? 3 : 5}배 천천히 보여 줘요`, G.x0 + 4, h - 44, 14, {al: 'left', c: C.soft}); }
      if (small && ui.run) pen.text(g, `${ui.aim ? 3 : 5}배 천천히`, G.x0 + 2, h - 19, 13, {al: 'left', c: C.soft});
      veil(g, m, h);
      if (small) { pen.text(g, '10 V', G.sx + G.sp / 2, G.sy - 11, 13, {c: C.ink, w: 600}); } else pen.text(g, '10 V 나누기', G.sx + G.sp / 2, G.sy - 18, 15, {c: C.ink, w: 600});
      if (!on || ui.q) { pen.box(g, G.sx, G.sy, G.sp, G.sh, 5, '#e4ddf0'); pen.text(g, '?', G.sx + G.sp / 2, G.sy + G.sh / 2, small ? 18 : 30, {halo: 0, c: VOLT, w: 600}); } else split(g, m, G.sx, G.sy, G.sp, G.sh, V1(s));
      const ny = G.sy + G.sh + (small ? 11 : 20); if (small) { pen.dot(g, G.sx + 2, ny, 4, VOLT); pen.text(g, '코일', G.sx + 9, ny, 13, {al: 'left', c: VOLT, w: 600}); } else { pen.dot(g, G.sx - 14, ny, 5, VOLT); pen.text(g, '코일', G.sx - 5, ny, 15, {al: 'left', c: VOLT, w: 600}); pen.dot(g, G.sx + 36, ny, 5, '#e8b54a'); pen.text(g, '전구', G.sx + 45, ny, 15, {al: 'left', c: '#8a5c00', w: 600}); }
      const P = m.mem.P = frame(g, m, G.gx, G.gy, G.x1 - G.gx, G.gh, small ? {tv: [.5], sec: 1} : {}), E = top(s);
      pen.line(g, [[P.X(0), P.Y(E)], [P.X(1), P.Y(E)]], '#8b6fb0', small ? 1.6 : 2.4, [7, 5]);
      if (ui.aim) { pen.line(g, [[P.X(ui.aim), P.Y(2.6)], [P.X(ui.aim), P.Y(0)]], C.red, small ? 1.6 : 2.6, [5, 4]); pen.chip(g, '0.4초', P.X(ui.aim), P.Y(2.52), small ? 13 : 15, {c: C.red, W: w}); }
      if (ui.k && (m.b.L !== s.L || m.b.R !== s.R)) pen.line(g, curve(P, m.b.L, m.b.R, 0, 1), '#b3bcc6', small ? 1.8 : 3);
      if (ui.off || ui.wait === 1) return;
      if (!ui.aim || ui.fz) pen.line(g, curve(P, s.L, s.R, 0, 1), 'rgba(154,107,0,.25)', small ? 2 : 3);
      if (s.t > .004) pen.line(g, curve(P, s.L, s.R, 0, s.t), AMP, small ? 3 : 5);
      if (ui.aim && !ui.fz && s.t > T1(s)) { const a = P.X(T1(s)), b = P.Y(E * .632); pen.line(g, [[a, b], [a, P.Y(0)]], TAUC, small ? 1.8 : 2.8); pen.dot(g, a, b, small ? 4.6 : 7.5, TAUC); pen.chip(g, `${num(T1(s), 2)}초에 63%`, a + (small ? 7 : 14), b + (small ? 14 : 22), small ? 13 : 15, {al: 'left', c: TAUC, W: w}); }
      /* 지금의 기울기 */
      const k = G1(s), d = min(.24, (2.5 - I) / k), X = P.X(s.t), Y = P.Y(I);
      if (!ui.q && k > .3) { pen.line(g, [[X, Y], [P.X(min(1, s.t + d)), P.Y(I + k * (min(1, s.t + d) - s.t))]], VOLT, small ? 2 : 3.2, [6, 4]); }
      pen.dot(g, X, Y, small ? 5 : 8, AMP); if (ui.q) pen.chip(g, '1 A', X + (small ? 9 : 16), Y + (small ? 8 : 12), fs, {al: 'left', c: AMP, W: w});
      else if (s.t < .84 && (!ui.aim || ui.fz)) pen.chip(g, small ? `${trim(k, 1)} A/s` : `1초에 ${trim(k, 1)} A씩`, X + (small ? 8 : 16), min(Y + (small ? 15 : 24), P.Y(0) - (small ? 12 : 16)), small ? 13 : 15, {al: 'left', c: VOLT, W: w});
      for (const q of onPart.knobs(m)) pen.knob(g, q.x, q.y, TIME, 'x', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };

  /* ═══ ② 끊을 때 ═══ */
  const DT = [.1, .2, .5, 1, 2, 5, 10], ms = q => { const i = clamp(floor(q), 0, 5), f = q - i; return DT[i] * (DT[i + 1] / DT[i]) ** f; };
  const U2 = s => M.energy(s.L, s.I), V2 = s => M.kick(s.L, s.I, ms(s.d) / 1000), volt = v => (v >= 9999.5 ? `${trim(v / 10000, 2)}만` : num(v));
  /* 끊는 장면의 시계: 흐르다가 → 끊고(불꽃) → 멎었다가 → 다시 이음 */
  const beat = (t, dark) => {
    if (dark) return {I: 1, open: 0, fire: 0};
    const q = still ? 2.4 : t % 6.6;
    return {I: q < 1.4 ? 1 : q < 3.8 ? 1 - (q - 1.4) / 2.4 : q < 5.4 ? 0 : 1 - exp(-(q - 5.4) * 4), open: q < 1.4 ? 0 : q < 1.8 ? (q - 1.4) / .4 : q < 5.2 ? 1 : max(0, 1 - (q - 5.2) / .2), fire: q > 1.45 && q < 3.9 ? min(1, (q - 1.45) * 5, (3.9 - q) * 3) : 0};
  };
  /* 코일(위) · 스위치(왼쪽 아래) · 전원(오른쪽 아래) */
  const rig = (g, m, B, s, q, o = {}) => {
    const {small, fs, w} = m, {x: x0, y: y0, k} = B, x1 = x0 + B.w, y1 = y0 + B.h, lw = small ? 2.8 : 5, cx = mix(x0, x1, .5), sx = mix(x0, x1, .27), px = mix(x0, x1, .77), sl = 58 * k, L = 128 * k, R = 32 * k;
    lines(g, cx, y0, L, R, q.I * clamp(s.I / 4, .35, 1), 4, small);
    pen.line(g, [[sx - sl / 2, y1], [x0, y1], [x0, y0], [x1, y0], [x1, y1], [sx + sl / 2, y1]], WIRE, lw);
    coil(g, cx, y0, L, R, round(5 + s.L * 8));
    if (o.diode) {
      const yd = y0 + 64 * k, a = cx - L * .82, b = cx + L * .82; pen.line(g, [[a, y0], [a, yd], [b, yd], [b, y0]], WIRE, lw * .85); for (const X of [a, b]) pen.dot(g, X, y0, lw, WIRE);
      pen.area(g, [[cx - 11 * k, yd - 12 * k], [cx + 11 * k, yd], [cx - 11 * k, yd + 12 * k]], '#2b3640'); pen.line(g, [[cx + 12 * k, yd - 12 * k], [cx + 12 * k, yd + 12 * k]], '#2b3640', lw);
      if (q.turn > .03) for (let i = 0; i < 5; i++) { const u = (i / 5 + (m.mem.ph || 0) * .1) % 1, len = 2 * (yd - y0) + (b - a), d = u * len, p = d < yd - y0 ? [a, y0 + d] : d < yd - y0 + b - a ? [a + d - (yd - y0), yd] : [b, yd - (d - (yd - y0) - (b - a))]; pen.dot(g, p[0], p[1], small ? 3 : 5, '#e0a000'); }
    }
    const P = 2 * (B.w + B.h), at = d => { d = ((d % P) + P) % P; if (d < B.h) return [x1, y1 - d]; d -= B.h; if (d < B.w) return [x1 - d, y0]; d -= B.w; if (d < B.h) return [x0, y0 + d]; return [x0 + d - B.h, y1]; };
    if (q.I > .04 && !q.open) for (let i = 0; i < 15; i++) { const p = at((m.mem.ph || 0) * 40 * k + i * P / 15); if (abs(p[1] - y0) < 1 && abs(p[0] - cx) < L * .62) continue; pen.dot(g, p[0], p[1], small ? 3 : 5.4, '#fff'); pen.dot(g, p[0], p[1], small ? 2.2 : 4, '#e0a000'); }
    supply(g, px, y1, k, '10 V');
    const a = -.62 * q.open, tx = sx - sl / 2 + sl * cos(a), ty = y1 + sl * sin(a); pen.line(g, [[sx - sl / 2, y1], [tx, ty]], '#c8402f', lw * 1.5); for (const j of [-1, 1]) pen.dot(g, sx + j * sl / 2, y1, lw * 1.2, '#2b3640');
    if (!o.diode) spark(g, sx + sl / 2, y1, tx, ty, q.fire * (o.glow || 1), m.t);
    return {cx, sx, px, y0, y1, sl};
  };
  const meter = (g, x, y, k, t, c = '#1f2b22') => { pen.box(g, x - 56 * k, y - 24 * k, 112 * k, 48 * k, 7 * k, '#39434d'); pen.box(g, x - 49 * k, y - 17 * k, 98 * k, 34 * k, 4 * k, '#d5e4d5'); pen.text(g, t, x, y + k, 21 * k, {halo: 0, w: 600, c}); };
  /* 전압 사다리: 한 칸이 10배 */
  const ladder = (g, m, x, W, v, o = {}) => {
    const {A, small, h, fs} = m, y0 = A.y0 + (small ? 2 : 10), H = h - y0 - (small ? 8 : 26), b = y0 + H - (small ? 12 : 24), t = y0 + (small ? 14 : 40), Y = u => b - (b - t) * clamp((log10(u) - 1) / 4, 0, 1), X = x + (small ? 16 : 34); card(g, x, y0, W, H);
    if (!small) pen.text(g, '코일이 만든 전압, 한 칸이 10배', x + 16, y0 + 20, 14, {al: 'left', halo: 0, c: C.soft});
    pen.line(g, [[X, t], [X, b]], '#d8d2e6', small ? 7 : 14); if (v) pen.line(g, [[X, Y(v)], [X, b]], VOLT, small ? 7 : 14); for (let i = 1; i < 6; i++) pen.line(g, [[X - (small ? 6 : 12), Y(10 ** i)], [X + (small ? 6 : 12), Y(10 ** i)]], '#8b97a2', 1.4);
    for (const [u, n, c] of [[10, '전원 10 V', C.soft], [90, small ? '네온등 90 V' : '네온등이 켜져요 90 V', C.soft], [30000, small ? '점화 3만 V' : '점화 플러그 약 3만 V', C.soft]]) if (!v || abs(Y(u) - Y(v)) > (small ? 17 : 27)) pen.text(g, n, X + (small ? 11 : 24), Y(u), small ? 13 : 15, {al: 'left', halo: 0, c});
    if (o.goal) { pen.line(g, [[X - (small ? 8 : 16), Y(o.goal)], [X + (small ? 8 : 16), Y(o.goal)]], C.red, small ? 2.6 : 4); if (!v || abs(Y(o.goal) - Y(v)) > (small ? 17 : 27)) pen.text(g, `목표 ${o.goal} V`, X + (small ? 11 : 24), Y(o.goal), small ? 13 : 16, {al: 'left', halo: 0, c: C.red, w: 600}); }
    if (v) { pen.dot(g, X, Y(v), small ? 5.5 : 10, VOLT); pen.chip(g, `${volt(v)} V`, X + (small ? 10 : 22), Y(v), small ? 14 : 19, {al: 'left', c: VOLT, W: m.w}); }
  };
  /* 1 ms 와 10 ms: 전류의 내리막과 전압의 기둥. 기둥의 넓이는 같다 */
  const falls = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 14), W = w - x0 - (small ? 6 : 26), gap = small ? 6 : 16, cw = (W - gap) / 2, y0 = A.y0 + (small ? 2 : 10), H = h - y0 - (small ? 8 : 26), t = still ? 1 : clamp((m.t % 6 - .6) / 3, 0, 1);
    [[10, 100], [1, 1000]].forEach(([T, V], i) => {
      const x = x0 + i * (cw + gap), l = small ? 12 : 26, kx = (cw - l - (small ? 14 : 30)) / 12, X = u => x + l + (u + 1) * kx, m1 = y0 + H * .4, a1 = H * .4 - (small ? 32 : 62), b = y0 + H - (small ? 11 : 20), a2 = H * .6 - (small ? 40 : 78), now = t * 11 - .6; card(g, x, y0, cw, H);
      pen.text(g, small ? `${T} ms 만에` : `${T} ms 만에 끊으면`, x + cw / 2, y0 + (small ? 12 : 22), fs, {halo: 0, c: TIME, w: 600});
      pen.line(g, [[X(-1), m1], [X(11), m1]], '#8b97a2', 1.6); const f = u => (u < 0 ? 1 : u > T ? 0 : 1 - u / T), P = [-1, 0, T, 11].map(u => [X(u), m1 - a1 * f(u), u]); pen.line(g, P, 'rgba(154,107,0,.25)', small ? 2 : 3.4); pen.line(g, [...P.filter(p => p[2] < now), [X(now), m1 - a1 * f(now)]], AMP, small ? 3 : 5); pen.dot(g, X(now), m1 - a1 * f(now), small ? 4 : 7, AMP); pen.text(g, '2 A', X(small ? 1.6 : .7) + (i ? 0 : kx * 1.4), m1 - a1 + (small ? 1 : 0), small ? 13 : 15, {al: 'left', halo: 0, c: AMP, w: 600});
      pen.line(g, [[X(-1), b], [X(11), b]], '#8b97a2', 1.6); const hv = a2 * V / 1000, u1 = clamp(now, 0, T); pen.area(g, [[X(0), b], [X(0), b - hv], [X(T), b - hv], [X(T), b]], 'rgba(160,58,148,.18)'); if (u1 > 0) pen.area(g, [[X(0), b], [X(0), b - hv], [X(u1), b - hv], [X(u1), b]], VOLT);
      const c = i ? X(T) + (small ? 6 : 14) : X(5); pen.text(g, `${V} V`, c, b - hv - (i ? -(small ? 12 : 22) : small ? 12 : 22), small ? 16 : 26, {al: i ? 'left' : 'center', halo: 0, c: VOLT, w: 600}); pen.text(g, small ? `0.5 × 2 ÷ ${T / 1000}` : `0.5 H × 2 A ÷ ${T / 1000}초`, i ? c : X(5), b - hv - (i ? -(small ? 32 : 52) : small ? 30 : 50), small ? 13 : 15, {al: i ? 'left' : 'center', halo: 0, c: C.soft});
    });
  };
  /* 조금씩 키우며 한 일: 막대가 쌓여 세모가 된다 */
  const pile = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, t = still ? 5 : m.t % 9, up = clamp((t - .5) / 3.6, 0, 1), fine = t > 5, n = fine ? (t > 5.6 ? 40 : 20) : 8, cw = W * (small ? .4 : .42), k = small ? .6 : 1.15, cx = A.x0 + cw * (small ? .5 : .53), cy = A.y0 + H * .46;
    lines(g, cx, cy, 104 * k, 28 * k, up, 4, small); coil(g, cx, cy, 104 * k, 28 * k, 9); pen.chip(g, `${num(2 * up, 1)} A`, cx, cy + H * (small ? .38 : .36), fs + 1, {c: AMP, W: w}); veil(g, m, h);
    const x = A.x0 + cw + (small ? 4 : 14), y = A.y0 + (small ? 2 : 10), gw = w - x - (small ? 6 : 26), gh = H - (small ? 10 : 36), l = small ? 14 : 34, b = y + gh - (small ? 24 : 42), X = v => x + l + (gw - l - (small ? 34 : 70)) * v / 2, Y = v => b - (b - y - (small ? 30 : 56)) * v; card(g, x, y, gw, gh);
    pen.text(g, small ? 'L × 전류' : 'L × 전류 = 1 A 늘리는 데 드는 일', x + (small ? 8 : 16), y + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, c: ENT, w: 600});
    const d = 2 / n, on = fine ? n : round(up * n); for (let i = 0; i < on; i++) { const v = (i + .5) * d; g.fillStyle = i % 2 && !fine ? '#f09a4e' : EN; g.fillRect(X(i * d), Y(v / 2), X((i + 1) * d) - X(i * d) + (fine ? .6 : -1.2), b - Y(v / 2)); }
    pen.line(g, [[X(0), b], [X(2), Y(1)]], ENT, small ? 2 : 3.4); pen.line(g, [[X(0), y + (small ? 26 : 46)], [X(0), b], [X(2) + (small ? 8 : 18), b]], '#8b97a2', 1.7); for (const v of [1, 2]) pen.text(g, `${v} A`, X(v), b + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: AMP, w: 600});
    if (up >= 1) { pen.line(g, [[X(2), b], [X(2), Y(1)]], ENT, small ? 1.8 : 3); pen.text(g, '1', X(2) + (small ? 6 : 12), Y(1), fs, {al: 'left', halo: 0, c: ENT, w: 600}); pen.chip(g, small ? '½ × 2 × 1 = 1 J' : '세모의 넓이 ½ × 2 × 1 = 1 J', X(small ? .66 : .7), Y(.92), fs, {c: ENT, W: w}); }
  };
  /* 감은 수 2배 → L 은 4배 */
  const winds = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, k = small ? .52 : .98, cx = A.x0 + W * (small ? .3 : .33);
    [[1, 5], [2, 10]].forEach(([q, n], i) => { const y = A.y0 + H * (i ? .73 : .25); g.save(); g.beginPath(); g.rect(A.x0 - 60, A.y0 + (i ? H * .49 : 0), W + 60, H * .49); g.clip(); lines(g, cx, y, 118 * k, 25 * k, 1, 2 * q, small); g.restore(); coil(g, cx, y, 118 * k, 25 * k, n); pen.chip(g, i ? (small ? '2배로 감기' : '감은 수 2배') : small ? '처음' : '감은 수 그대로', cx, y + (small ? 25 : 48), small ? 13 : 15, {c: COIL, W: w}); });
    veil(g, m, h);
    const x = A.x0 + W * (small ? .57 : .62), gw = w - x - (small ? 6 : 26), y0 = A.y0 + (small ? 2 : 10), gh = H - (small ? 10 : 36); card(g, x, y0, gw, gh); const u = min(gw * .24, gh * .17), X = x + gw / 2 - u * .75;
    [[1, .24, '1배'], [2, .68, '4배']].forEach(([q, f, t]) => { const yb = y0 + gh * f + u * (q > 1 ? 1 : .5); for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) pen.box(g, X - u * q / 2 + i * u + 1, yb - (j + 1) * u + 1, u - 2, u - 2, 4, (i + j) % 2 ? '#3a9aa3' : COIL); pen.text(g, `L ${t}`, X + u * q / 2 + (small ? 6 : 14), yb - u * q / 2, small ? 15 : 24, {al: 'left', halo: 0, c: COIL, w: 600}); if (q > 1) { pen.text(g, '바퀴 2배', X, yb + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, small ? '자기장 2배' : '속을 지나는 자기장 2배', x + gw / 2, yb - 2 * u - (small ? 10 : 18), small ? 13 : 15, {halo: 0, c: ENT}); } });
  };
  /* 점화 장치: 굵은 1차 코일을 끊으면 가는 2차 코일에 수만 V */
  const ignite = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, q = beat(m.t), k = small ? .5 : min(1.16, W / 700), y = A.y0 + H * (small ? .3 : .34), x0 = A.x0 + (small ? 18 : 46), a = x0 + 82 * k, c2 = a + 158 * k, px = w - (small ? 40 : 94), lw = small ? 2.4 : 4.4, y1 = A.y0 + H * .84;
    pen.box(g, a - 62 * k, y - 15 * k, 310 * k, 30 * k, 5 * k, '#8794a0'); pen.box(g, a - 62 * k, y - 15 * k, 310 * k, 8 * k, 4 * k, '#b7c1ca');
    pen.line(g, [[a - 42 * k, y + 26 * k], [a - 42 * k, y1], [a + 42 * k, y1], [a + 42 * k, y + 26 * k]], WIRE, lw);
    if (q.I > .03) for (const s of [-1, 1]) { g.save(); g.globalAlpha *= q.I; const P = Array.from({length: 41}, (_, j) => { const t = PI * j / 40; return [a + 94 * k + 172 * k * cos(t), y + s * (13 * k + (small ? 18 : 40) * sin(t) ** .7)]; }); pen.line(g, P, MAG, small ? 1.5 : 2.6); head(g, P[20][0], P[20][1], PI, small ? 4.4 : 8, MAG); g.restore(); }
    coil(g, a, y, 84 * k, 26 * k, 5, {core: 0}); coil(g, c2, y, 150 * k, 30 * k, small ? 22 : 30, {core: 0});
    supply(g, a - 42 * k + 2, y1, k * .8, '12 V'); const sx = a + 30 * k; pen.line(g, [[sx - 14 * k, y1], [sx - 14 * k + 30 * k * cos(.7 * q.open), y1 - 30 * k * sin(.7 * q.open)]], '#c8402f', lw * 1.4); for (const j of [-14, 14]) pen.dot(g, sx + j * k, y1, lw, '#2b3640');
    /* 점화 플러그 */
    const py = A.y0 + H * (small ? .2 : .2), z = small ? .62 : 1.24, cy = py + 84 * z, cb = cy + 66 * z, cw = 52 * z;
    pen.box(g, px - cw - 13 * z, cy - 26 * z, 2 * cw + 26 * z, 26 * z, 4 * z, '#99a4af'); for (const j of [-1, 1]) pen.box(g, px + j * (cw + 6.5 * z) - 6.5 * z, cy - 4 * z, 13 * z, h - cy + 10, 2, '#99a4af');
    g.fillStyle = `rgba(255,${round(mix(226, 170, q.fire))},${round(mix(196, 80, q.fire))},.95)`; g.fillRect(px - cw, cy, 2 * cw, cb - cy); pen.box(g, px - cw + 1, cb, 2 * cw - 2, 44 * z, 3 * z, '#c3cbd3'); for (const j of [8, 16]) pen.line(g, [[px - cw + 1, cb + j * z], [px + cw - 1, cb + j * z]], '#6f7a85', 2.4 * z); pen.box(g, px - 9 * z, cb + 44 * z, 18 * z, h, 2, '#8a95a0');
    if (!small) pen.text(g, '엔진 속', px, cb + 31 * z, 14, {halo: 0, c: C.ink}); pen.line(g, [[c2 + 78 * k, y - 12 * k], [c2 + 94 * k, y - 26 * k], [c2 + 94 * k, py - 22 * z], [px, py - 22 * z]], '#b5362a', lw * 1.7);
    pen.box(g, px - 7 * z, py - 27 * z, 14 * z, 18 * z, 3 * z, '#c9ced4'); pen.area(g, [[px - 9 * z, py - 10 * z], [px + 9 * z, py - 10 * z], [px + 14 * z, py + 40 * z], [px - 14 * z, py + 40 * z]], '#fbfaf6'); pen.line(g, [[px - 9 * z, py - 10 * z], [px + 9 * z, py - 10 * z], [px + 14 * z, py + 40 * z], [px - 14 * z, py + 40 * z], [px - 9 * z, py - 10 * z]], '#b9bec4', 1.4); for (const i of [0, 10, 20]) pen.line(g, [[px - (10 + i * .1) * z, py + i * z], [px + (10 + i * .1) * z, py + i * z]], '#d6d9dc', 1.6);
    pen.box(g, px - 22 * z, py + 40 * z, 44 * z, 18 * z, 3 * z, '#8f9aa5'); pen.box(g, px - 8 * z, py + 40 * z, 16 * z, 18 * z, 0, '#b4bdc6'); pen.box(g, px - 15 * z, py + 58 * z, 30 * z, 38 * z, 2 * z, '#a7b1ba'); for (let i = 0; i < 7; i++) pen.line(g, [[px - 15 * z, py + (61 + i * 5) * z], [px + 15 * z, py + (63 + i * 5) * z]], '#7a858f', 1.2);
    pen.box(g, px - 3 * z, py + 96 * z, 6 * z, 9 * z, 1, '#5f6b78'); pen.line(g, [[px + 12 * z, py + 96 * z], [px + 12 * z, py + 121 * z], [px - 6 * z, py + 121 * z]], '#7a858f', 5 * z); spark(g, px, py + 105 * z, px, py + 119 * z, q.fire, m.t);
    pen.chip(g, '약 350 V', a, y - (small ? 24 : 58), fs, {c: VOLT, W: w}); pen.chip(g, small ? '약 100배 감기' : '약 100배로 감은 코일', c2 + (small ? 6 : 0), y - (small ? 24 : 58), small ? 13 : 16, {c: COIL, W: w}); pen.chip(g, small ? '약 3.5만 V' : '약 3만 5000 V', mix(c2 + 94 * k, px - (small ? 42 : 80), .5) + (small ? 2 : 0), py - 22 * z + (small ? 17 : 28), fs, {al: 'center', c: VOLT, W: w});
    veil(g, m, h);
  };
  const geo2 = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, full = !(m.ui.lad || m.ui.dio), rw = W * (full ? .84 : small ? .58 : .56), k = small ? (full ? .74 : .56) : min(full ? 1.32 : 1, W / 720 * (full ? 1.3 : 1)); return {k, W, H, B: {x: A.x0 + (full ? W * .08 : small ? 12 : 26), y: A.y0 + H * (full ? .32 : .32), w: rw - (full ? 0 : small ? 16 : 40), h: H * (small ? .48 : .48), k}, lx: A.x0 + rw + (small ? 2 : 14)}; };

  const offPart = {
    k: '끊을 때', nick: '스위치를 끊을 때', s: {I: 2, L: .5, d: 3}, b: {I: 2, L: .5, d: 3}, act: 'd', cols: '1fr 1fr 1.1fr',
    n: {
      I: {i: 1, at: [0, 0], n: '끊기 전의 전류', u: 'A', d: 1, fmt: v => trim(v), min: 1, max: 5, step: .5, x0: 0, c: AMP},
      L: {i: 1, at: [0, 1], n: '코일의 자체 유도 계수', u: 'H', d: 1, fmt: v => trim(v), min: .1, max: 1, step: .1, x0: 0, c: COIL},
      U: {at: [1, 0], n: '자기장에 쌓인 에너지', u: 'J', d: 2, fmt: v => trim(v, 2), c: EN, t: ENT, f: U2, lo: () => 0, e: s => `½ × ${tint(COIL, trim(s.L) + ' H')} × (${tint(AMP, trim(s.I) + ' A')})²`},
      d: {i: 1, at: [1, 1], n: '끊는 데 걸린 시간', u: 'ms', min: 0, max: 6, step: 1, fmt: v => trim(ms(v), 1), c: TIME, tag: (s, b) => (s.d === b.d ? '' : Flow.times(ms(s.d) / ms(b.d)))},
      V: {at: [2, .5], n: '코일이 만든 전압', u: 'V', fmt: volt, c: VOLT, f: V2, lo: () => 0, e: s => `${tint(COIL, trim(s.L) + ' H')} × ${tint(AMP, trim(s.I) + ' A')} ÷ ${tint(TIME, trim(ms(s.d) / 1000, 4) + '초')}`},
    },
    l: [['I', 'U'], ['L', 'U', '전류는 제곱으로'], ['U', 'V', '한꺼번에 쏟아 내요'], ['d', 'V', '짧을수록 높아요']],
    steps: [
      {
        k: '예상', h: '스위치를 확 끊으면<br>끊은 틈에 몇 V가 걸릴까요?', p: '10 V 전원으로 0.5 H 코일에 2 A를 흘리고 있어요. 1 ms(1000분의 1초) 만에 스위치를 끊어요.',
        s: {I: 2, L: .5, d: 3}, show: [], fix: 1, ui: {rig: 1, wait: 1}, ask: ['0 V', '10 V 그대로', '10 V보다 훨씬 높다'],
        a: {h: '약 1000 V가 생겨<br>불꽃이 튀어요', show: ['V'], ui: {rig: 1, wait: 0}, p: ['전류는 멎지만, 멎는 그 짧은 동안에 코일이 큰 전압을 만들어요. 전류를 계속 흘리려고 버티는 거예요.', '전원은 10 V 그대로예요. 하지만 전류가 갑자기 줄면 코일이 스스로 훨씬 큰 전압을 만들어요.', '맞아요. 전류가 갑자기 줄면 코일은 계속 흘리려고 큰 전압을 만들어요. 그래서 끊은 틈으로 불꽃이 튀어요.']},
        go: '1000 V는 어디서 왔을까요?',
      },
      {
        k: '빠르기', h: '같은 전류도<br>빨리 끊을수록 전압이 높아요', p: '코일의 전압은 L × 1초에 바뀌는 전류예요. 10 ms에 걸쳐 끊으면 100 V, 1 ms 만에 끊으면 1000 V예요. 높이와 시간을 곱한 보라색 넓이는 둘이 똑같아요.',
        s: {I: 2, L: .5, d: 3}, b: {I: 2, L: .5, d: 6}, show: ['V'], lit: ['d', 'V'], fix: 1, ui: {fall: 1},
      },
      {
        k: '에너지', h: '전류를 키우며 한 일이<br>자기장에 쌓여 있어요', p: '코일이 버티니 전류를 조금 늘릴 때마다 일을 해야 해요. 전류가 클수록 막대가 길어지고, 다 더하면 세모의 넓이 1 J이에요. 100 g을 1 m 들어 올리는 일과 같아요. <b>U = ½LI²</b>',
        s: {I: 2, L: .5, d: 3}, show: ['U'], lit: ['I', 'L', 'U'], fix: 1, ui: {pile: 1, nt: 1},
      },
      {
        k: '감은 수', h: '2배로 감으면<br>L은 4배가 돼요', p: '같은 전류라도 2배로 감으면 속의 자기장이 2배예요. 그 자기장이 지나는 바퀴도 2배라 버티는 전압은 2 × 2 = 4배예요. L은 감은 수의 제곱에 비례해요.',
        show: [], lit: ['L'], fix: 1, ui: {wind: 1},
      },
      {
        k: '점화', h: '자동차는 이 불꽃으로<br>시동을 걸어요', p: '12 V로 전류를 흘리다 끊으면 굵은 코일에 약 350 V가 생겨요. 같은 철심에 100배쯤 많이 감은 코일에서는 약 3만 5000 V가 되어 점화 플러그에 불꽃이 튀어요.',
        show: [], lit: ['d'], fix: 1, ui: {ign: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(ms(s.d), 1)} ms 만에 끊으면<br>${volt(V2(s))} V가 생겨요`, p: '전류를 2배로 하면 전압은 2배, 쌓인 에너지는 4배예요. 실제로는 불꽃이 튀는 동안 전류가 이어져서 전압이 여기까지 오르지 못할 때가 많아요. <b>V = L·ΔI/Δt</b>',
        s: {I: 2, L: .5, d: 2}, b: {I: 2, L: .5, d: 3}, ui: {rig: 1, lad: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0.4 H 코일에 3 A가 흘러요.<br>쌓인 에너지는 몇 J일까요?', p: '세모의 넓이를 떠올려 보세요. 밑변은 전류, 높이는 L × 전류예요.',
            s: {I: 3, L: .4, d: 3}, b: {I: 3, L: .4, d: 3}, show: [], fix: 1, ui: {tri: 1}, after: {tri: 2}, ask: ['0.6 J', '1.8 J', '3.6 J'], ok: 1,
            yes: '맞았어요. 1.8 J이에요', yp: '높이는 0.4 × 3 = 1.2이고 밑변은 3이에요. ½ × 3 × 1.2 = 1.8 J이에요.',
            why: ['전류를 한 번만 곱했어요. 높이에도 전류가 들어 있어요.', '', '네모의 넓이예요. 세모는 그 절반이에요.'],
          },
          {
            h: '끊을 때 500 V가 생기도록<br>맞춰 보세요', p: '지금은 0.5 H, 2 A를 1 ms 만에 끊어서 1000 V예요. 어느 막대를 움직여도 좋아요.',
            s: {I: 2, L: .5, d: 3}, b: {I: 2, L: .5, d: 3}, show: [], ui: {rig: 1, lad: 1, wait: 1, goal: 500}, btn: '끊어 보기', after: {wait: 0},
            ok: m => abs(V2(m.s) - 500) < 1, yes: '맞았어요. 500 V예요', yp: ({s}) => `${trim(s.L)} × ${trim(s.I)} ÷ ${trim(ms(s.d) / 1000, 4)} = 500 V예요. 전류나 L을 절반으로 줄여도, 시간을 2배로 늘려도 같아요.`,
            no: ({s}) => `${volt(V2(s))} V가 생겼어요. ${V2(s) > 500 ? '더 천천히 끊거나 전류를 줄여' : '더 빨리 끊거나 전류를 키워'} 보세요.`,
          },
          {
            h: '코일을 끌 때 불꽃이<br>튀지 않게 하려면?', p: '전자석이나 모터를 끌 때마다 높은 전압이 생기면 부품이 망가져요.',
            s: {I: 2, L: .5, d: 3}, b: {I: 2, L: .5, d: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {rig: 1, dio: 1}, after: {dio: 2}, ask: ['더 빨리 끊는다', '전류가 돌 길을 준다', '전원을 더 세게 한다'], ok: 1,
            yes: '맞았어요. 돌 길을 주면 돼요', yp: '코일 옆에 <b>다이오드</b>를 이어 두면 끊은 뒤에도 전류가 그 길로 돌며 천천히 줄어요. ΔI/Δt가 작아져서 전압이 치솟지 않아요.',
            why: ['빨리 끊을수록 1초에 바뀌는 전류가 커져서 전압이 더 높아져요.', '', '전류가 커지면 쌓인 에너지가 늘어서 불꽃이 더 세져요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.ph = m.mem.ph || 0; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e * 1.7; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, W = w - A.x0, H = h - A.y0;
      if (ui.rig) room(g, w, h, h - (small ? 10 : 26)); else pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
      if (ui.fall) { veil(g, m, h); return falls(g, w, h, m); }
      if (ui.pile) return pile(g, w, h, m);
      if (ui.wind) return winds(g, w, h, m);
      if (ui.ign) return ignite(g, w, h, m);
      if (ui.tri) {
        const on = ui.tri > 1, cw = W * .36, k = small ? .54 : 1, cx = A.x0 + cw * .5 + (small ? 0 : 10), cy = A.y0 + H * .45; lines(g, cx, cy, 100 * k, 27 * k, .8, 4, small); coil(g, cx, cy, 100 * k, 27 * k, 9); pen.chip(g, '0.4 H, 3 A', cx, cy + H * .37, fs, {c: COIL, W: w}); veil(g, m, h);
        const x = A.x0 + cw + (small ? 6 : 20), y = A.y0 + (small ? 2 : 10), gw = w - x - (small ? 6 : 26), gh = H - (small ? 19 : 46), b = y + gh - (small ? 26 : 46), a = x + (small ? 18 : 46), r = x + gw - (small ? 40 : 90), t = y + (small ? 20 : 44); card(g, x, y, gw, gh);
        pen.line(g, [[a, t], [r, t], [r, b]], '#b7b0c8', 1.6, [5, 5]); pen.area(g, [[a, b], [r, b], [r, t]], on ? EN : 'rgba(224,122,32,.35)'); pen.line(g, [[a, b], [r, b], [r, t], [a, b]], ENT, small ? 2 : 3.4); pen.text(g, '3 A', (a + r) / 2, b + (small ? 13 : 22), fs, {halo: 0, c: AMP, w: 600}); pen.text(g, on ? '1.2' : '?', r + (small ? 7 : 14), (t + b) / 2, small ? 15 : 22, {al: 'left', halo: 0, c: ENT, w: 600}); pen.chip(g, on ? '1.8 J' : '몇 J?', mix(a, r, .68), mix(b, t, .3), small ? 15 : 20, {c: ENT, W: w});
        return;
      }
      const G = geo2(m), q = beat(m.t, ui.wait || ui.dio === 1), v = V2(s), o = {glow: clamp(log10(v) / 3.6, .35, 1)};
      if (ui.dio === 2) { const t = still ? 2.6 : m.t % 6; q.open = t > 1.6 ? min(1, (t - 1.6) * 6) : 0; q.I = t > 1.6 ? exp(-(t - 1.6) / 1.5) : 1; q.turn = t > 1.6 ? q.I : 0; q.fire = 0; o.diode = 1; }
      const c = rig(g, m, G.B, s, q, o), k = G.k; if (!ui.dio) { const my = c.y1 - (small ? 50 : 92) * (ui.lad ? .92 : 1), x = c.sx; for (const j of [-1, 1]) pen.line(g, [[x + j * c.sl / 2, c.y1], [x + j * (c.sl / 2 + 20 * k), my + 10 * k], [x + j * 40 * k, my]], j > 0 ? C.red : '#2b3640', small ? 1.4 : 2.2); meter(g, x, my, k * (small ? 1.05 : .95), ui.wait ? '?' : `${volt(v)} V`); }
      if (small && ui.rig && !ui.dio && !ui.wait) pen.text(g, '천천히 보여 줘요', G.B.x, h - 19, 13, {al: 'left', c: C.soft});
      if (!small && ui.rig && !ui.dio) pen.text(g, ui.wait ? '지금은 스위치가 닫혀 있어요' : '끊는 순간을 천천히 보여 줘요', c.cx, h - 46, 14, {c: C.soft});
      veil(g, m, h);
      if (ui.lad) ladder(g, m, G.lx, w - G.lx - (small ? 6 : 26), ui.wait ? 0 : v, {goal: ui.goal});
      if (ui.dio) {
        const x = G.lx, y = A.y0 + (small ? 2 : 10), gw = w - x - (small ? 6 : 26), gh = H - (small ? 19 : 46), b = y + gh - (small ? 14 : 28), a = x + (small ? 12 : 28), r = x + gw - (small ? 10 : 24), t = y + (small ? 38 : 72), on = ui.dio > 1; card(g, x, y, gw, gh);
        pen.text(g, small ? '코일의 전류' : '끊은 뒤 코일의 전류', x + (small ? 9 : 18), y + (small ? 13 : 25), small ? 13 : 16, {al: 'left', halo: 0, c: AMP, w: 600}); const e = mix(a, r, .22), f = X => t + (b - t) * (1 - exp(-(X - e) / (r - e) * 3.2)); pen.line(g, [[a, t - 8], [a, b], [r, b]], '#8b97a2', 1.7);
        pen.line(g, [[a, t], [e, t], [e + (small ? 3 : 6), b]], on ? '#c3b7d6' : VOLT, small ? 2.6 : 4.4); pen.text(g, small ? '그냥' : '그냥 끊으면', e + (small ? 9 : 16), b - (small ? 12 : 20), small ? 13 : 15, {al: 'left', halo: 0, c: VOLT, w: 600});
        if (on) { pen.line(g, [[a, t], ...Array.from({length: 40}, (_, i) => { const X = mix(e, r, i / 39); return [X, f(X)]; })], AMP, small ? 3 : 5); pen.chip(g, small ? '돌 길이 있으면' : '다이오드가 있으면', mix(e, r, small ? .5 : .56), f(mix(e, r, .2)), small ? 13 : 15, {c: AMP, W: w}); }
      }
    },
  };
  Flow.add('G2-09', {parts: [onPart, offPart]});
})();
