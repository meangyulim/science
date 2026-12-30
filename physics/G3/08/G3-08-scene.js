/* G3-08 브루스터 각: 수면의 눈부심과 편광 선글라스, 물속 전자가 빛을 내지 못하는 쪽. 계산은 G3-08-model.js
   물결을 그린 그림은 비스듬히 본 모습이라, 면에 나란하게(수평으로) 흔들리는 물결은 비스듬한 화살표로 보인다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, el, still} = Flow, M = window.G3_08;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, tan, sqrt, hypot, atan2, exp} = Math, TAU = PI * 2, RAD = PI / 180;
  const ANG = '#7b5a2e', MAT = '#2b7f86', SP = C.plum, PP = C.blue, GLS = C.green, RAY = '#e3a512', RAYT = '#8a5a00', GAP = C.orange, GAPT = C.orangeT, GREY = '#76838f';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const both = (g, x, y, dx, dy, c, w) => { if (hypot(dx, dy) < 2.4) return pen.dot(g, x, y, w * .7, c); pen.arrow(g, x, y, x + dx, y + dy, c, w); pen.arrow(g, x, y, x - dx, y - dy, c, w); };
  const veil = (g, h, m) => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 90, 0, x + 26, 0); s.addColorStop(0, 'rgba(250,252,254,1)'); s.addColorStop(1, 'rgba(250,252,254,0)'); g.fillStyle = '#fafcfe'; g.fillRect(0, 0, x - 89, h); g.fillStyle = s; g.fillRect(x - 90, 0, 116, h); };
  const room = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#e4eef6', '#f8fafc'); veil(g, h, m); };
  const idx = s => M.N[s.n], NAME = ['물', '유리', '다이아몬드'];
  const frame = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26); return {x0, x1, top, H, W: x1 - x0}; };

  /* ══ 들여다본 물속 ══ glare 는 물속 빛에 견준 눈부심, o.dim 어두운 정도 */
  const fish = (g, x, y, z, c, f) => { g.save(); g.translate(x, y); g.scale(z * (f ? -1 : 1), z); pen.area(g, [[-17, 0], [-34, -12], [-29, 0], [-34, 12]], c); oval(g, 0, 0, 22, 10.5, c); pen.area(g, [[-6, -9], [4, -17], [9, -8]], c); oval(g, 3, 3.5, 14, 4.5, 'rgba(255,255,255,.35)'); pen.dot(g, 14, -2.6, 2.5, '#1f2a33'); pen.line(g, [[7, -7], [4.5, 0], [7, 7]], 'rgba(255,255,255,.6)', 1.5); g.restore(); };
  const pond = (g, m, x, y, r, glare, o = {}) => {
    const t = still ? 0 : m.t, z = r / 62, k = 1 - exp(-glare * 22);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    pen.fade(g, x - r, y - r, r * 2, r * 2, '#86c8d2', '#2a7c91');
    oval(g, x, y + r * 1.02, r * 1.2, r * .4, '#c9b98a'); for (let i = 0; i < 5; i++) oval(g, x + (i - 2) * r * .36, y + r * (.78 + .05 * (i % 2)), r * .1, r * .06, i % 2 ? '#9d8f6c' : '#b0a279');
    for (const q of [-.72, -.6, .62, .74]) pen.line(g, Array.from({length: 8}, (_, i) => [x + r * q + sin(i * .9 + t * 1.2 + q * 7) * r * .05, y + r * (.86 - i * .11)]), q < 0 ? '#3f8f5f' : '#4f9d58', 4.4 * z);
    fish(g, x + r * .06 + sin(t * .6) * 5 * z, y + r * .22, z * 1.12, '#ef8a35'); fish(g, x - r * .26 - sin(t * .5 + 1) * 5 * z, y - r * .22, z * .8, '#f3c544', 1); fish(g, x + r * .4 + sin(t * .7 + 2) * 4 * z, y - r * .34, z * .62, '#e8644a');
    if (k > .01) {
      g.fillStyle = `rgba(250,250,240,${.86 * k})`; g.fillRect(x - r, y - r, r * 2, r * 2);
      for (let i = 0; i < 26; i++) { const u = ((i * 61) % 97) / 97, v = ((i * 37) % 71) / 71, a = (.5 + .5 * sin(t * 2.3 + i * 1.9) ** 2) * min(1, k * 1.5); oval(g, x + (u - .5) * 2 * r, y + (v - .5) * 2 * r, r * (.12 + .13 * v), 2.4 * z + .6, `rgba(255,255,255,${a})`); }
    }
    if (o.dim) { g.fillStyle = `rgba(22,34,36,${o.dim})`; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (o.lens) for (let d = -r; d < r; d += 9 * z + 2) pen.line(g, [[x + d, y - r], [x + d, y + r]], 'rgba(20,40,50,.13)', 1);
    g.restore();
    ring(g, x, y, r, o.c || '#fff', o.w || max(3, r * .07));
    if (o.q) pen.text(g, '?', x, y, r * .9, {halo: 7, w: 600});
  };

  /* ══ 호숫가 ══ */
  const angler = (g, x, y, s, lens) => {
    const L = (p, c, w) => pen.line(g, p.map(([a, b]) => [x + a * s, y + b * s]), c, w * s), D = (a, b, r, c) => pen.dot(g, x + a * s, y + b * s, r * s, c);
    L([[-24, -22], [-150, -84]], '#7b5a2e', 2.6); L([[-24, -22], [-62, -41]], '#4a3622', 4.4);
    L([[4, -3], [-26, -5], [-29, 28]], '#36506e', 13); L([[2, 0], [-20, -2], [-22, 32]], '#41608a', 13); L([[-22, 34], [-31, 35]], '#4a3324', 8);
    L([[4, -6], [0, -40]], '#d9774a', 23); L([[0, -38], [-10, -20], [-27, -22]], '#e58e62', 8.5); D(-28, -22, 4.6, '#efc39c');
    L([[-2, -48], [-3, -52]], '#e3b08a', 9); D(-5, -63, 12.2, '#efc39c'); g.beginPath(); g.arc(x - 5 * s, y - 65 * s, 12.6 * s, PI * 1.02, PI * 2.02); g.fillStyle = '#5a7f55'; g.fill(); L([[-25, -66], [9, -65]], '#4c6d48', 4.4);
    if (lens) { pen.box(g, x - 19.4 * s, y - 64 * s, 11 * s, 7.6 * s, 3 * s, '#1f2a30'); L([[-9, -62], [3, -62]], '#1f2a30', 2); } else D(-13.4, -60.4, 1.7, '#2c2320');
    L([[-15, -54], [-10, -53.4]], '#a4504a', 1.6);
  };
  const lgeo = m => {
    const {w, h, A, small} = m, W = w - A.x0, yw = A.y0 + (h - A.y0) * (small ? .53 : .57), s = small ? .56 : 1.12, dock = small ? 11 : 24, x = A.x0 + W * (small ? .91 : .9), y = yw - dock - 8 * s, ey = y - 61 * s, ex = x - 15 * s;
    return {W, yw, s, dock, x, y, ex, ey, hh: yw - ey, L: small ? 112 : 262};
  };
  const lake = (g, w, h, m) => {
    const {A, small, ui, s, fs} = m, G = lgeo(m), {W, yw, ex, ey, hh} = G, a = s.a, t = still ? 0 : m.t, n = idx(s), low = clamp((a - 55) / 25, 0, 1);
    pen.fade(g, 0, 0, w, yw, low > .4 ? '#d7dff2' : '#cfe4f6', low > .4 ? '#fbe9d2' : '#f3f8fc');
    for (let i = 0; i < 9; i++) oval(g, A.x0 + W * (i + .2) / 8.4, yw + 4, W * .085, (small ? 17 : 38) * (.7 + .3 * sin(i * 2.3)), i % 2 ? '#a9c9a6' : '#97bb98');
    pen.fade(g, 0, yw, w, h - yw, '#8fcad6', '#2e7f95');
    const sx = ex - hh * tan(a * RAD), one = !ui.pick, L = min(G.L, (yw - A.y0 - (small ? 12 : 26)) / cos(a * RAD), max(30, (sx - A.x0 - (small ? 16 : 34)) / max(.01, sin(a * RAD)))), sun = [sx - sin(a * RAD) * L, yw - cos(a * RAD) * L], R = small ? 11 : 24;
    if (one) { const q = g.createRadialGradient(sun[0], sun[1], 2, sun[0], sun[1], R * 3.4); q.addColorStop(0, 'rgba(255,224,120,.95)'); q.addColorStop(1, 'rgba(255,224,120,0)'); g.fillStyle = q; g.fillRect(sun[0] - R * 3.4, sun[1] - R * 3.4, R * 6.8, R * 6.8); }
    g.save(); g.beginPath(); g.rect(0, 0, w, yw); g.clip(); if (one) { pen.dot(g, sun[0], sun[1], R, '#ffd34d'); ring(g, sun[0], sun[1], R, '#f0b429', small ? 1.6 : 2.6); } g.restore();
    veil(g, h, m);
    pen.line(g, Array.from({length: 61}, (_, i) => [mix(A.x0 ? A.x0 - 30 : 0, w, i / 60), yw + sin(i * 1.3 + t * 2) * (small ? .9 : 1.7)]), 'rgba(255,255,255,.9)', small ? 1.6 : 3);
    fish(g, sx + (small ? 24 : 60), yw + (h - yw) * .48, small ? .5 : 1.05, '#ef8a35', 1);
    /* 선착장 */
    const dx = G.x - (small ? 13 : 30); for (const q of [dx + (small ? 6 : 14), w - (small ? 10 : 26)]) pen.box(g, q, yw - G.dock, small ? 5 : 11, h - yw + G.dock, 0, '#8a6a46'); pen.box(g, dx, yw - G.dock, w - dx, small ? 5 : 11, 2, '#b98f5e');
    angler(g, G.x, G.y, G.s, ui.lens);
    /* 빛의 길 */
    const S = [sx, yw], E = [ex - (small ? 4 : 8), ey + 1];
    if (ui.ray) {
      pen.line(g, [sun, S], 'rgba(233,171,28,.8)', small ? 3 : 6); pen.line(g, [S, E], 'rgba(233,171,28,.8)', small ? 2.4 : 4.6);
      pen.line(g, [[sx, yw - (small ? 62 : 136)], [sx, yw + (small ? 14 : 30)]], '#6d7a86', small ? 1.3 : 1.8, [5, 5]);
      const r = small ? 30 : 62; ring(g, sx, yw, r, ANG, small ? 2 : 3, -PI / 2 - a * RAD, -PI / 2);
      pen.chip(g, `${num(a)}°`, sx - sin(a / 2 * RAD) * r * 1.5, yw - cos(a / 2 * RAD) * r * 1.55, fs, {c: ANG, W: w});
      if (ui.alt) { const q = small ? 46 : 96; ring(g, sx, yw, q, C.red, small ? 2 : 3, PI, PI * 1.5 - a * RAD); pen.line(g, [[sx, yw], [sx - q * 1.35, yw]], C.red, small ? 1.6 : 2.4, [5, 4]); pen.chip(g, ui.alt === 2 ? '37°' : '?', sx - cos((90 - a) / 2 * RAD) * q * 1.32, yw - sin((90 - a) / 2 * RAD) * q * 1.2, fs + (small ? 0 : 2), {c: C.red, W: w}); }
      if (ui.mark) { const u = [E[0] - S[0], E[1] - S[1]], l = hypot(...u), v = [-u[1] / l, u[0] / l]; for (const [k, c, z] of [[.3, SP, 1], [.62, PP, .24]]) { const X = S[0] + u[0] * k, Y = S[1] + u[1] * k, q = (small ? 13 : 28) * z; if (c === SP) both(g, X, Y, q, -q * .17, c, small ? 2.4 : 4.4); else both(g, X, Y, v[0] * max(q, small ? 5 : 9), v[1] * max(q, small ? 5 : 9), c, small ? 2 : 3.4); } }
    }
    const gb = M.bare(a, n), gl = M.worn(a, n) * 2;
    if (ui.eye) {
      const r = small ? 43 : min(80, (h - yw) * .42), y = yw + (h - yw) * .5, X = [A.x0 + r + (small ? 10 : 24), A.x0 + r * 3 + (small ? 22 : 60)];
      pond(g, m, X[0], y, r, gb); pond(g, m, X[1], y, r, gl, {dim: .34, lens: 1, c: '#26323a'});
      ['맨눈', '선글라스'].forEach((q, i) => pen.chip(g, q, X[i], y - r + (small ? 3 : 4), small ? 13 : 15, {c: i ? GLS : C.ink, W: w}));
    }
    if (ui.sum) {
      /* 들어온 빛 100 가운데 눈까지 온 몫 */
      const cw = small ? 168 : 330, ch = min(h - yw - (small ? 10 : 30), small ? 100 : 156), X = A.x0 + (small ? 6 : 16), Y = yw + (small ? 6 : 14), k = (cw - (small ? 84 : 146)) / 6.2, v = [M.Rs(a, n) * 50, M.Rp(a, n) * 50];
      card(g, X, Y, cw, ch, small ? 8 : 12);
      pen.text(g, small ? '빛 100에서 눈에 온 몫' : '들어온 빛 100 가운데 눈에 온 몫', X + (small ? 8 : 16), Y + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft, w: 600});
      [['맨눈', 1], ['선글라스', 0]].forEach(([q, on], i) => {
        const yy = Y + ch * (.5 + i * .29), bx = X + (small ? 58 : 92), bh = small ? 15 : 26; pen.text(g, q, X + (small ? 8 : 16), yy, small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: on ? C.ink : GLS});
        let x = bx; if (on) { pen.box(g, x, yy - bh / 2, v[0] * k, bh, 2, SP); x += v[0] * k; } pen.box(g, x, yy - bh / 2, max(2.5, v[1] * k), bh, 1, PP); x += max(2.5, v[1] * k);
        pen.text(g, num(on ? v[0] + v[1] : v[1], 1), x + (small ? 5 : 10), yy, small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c: on ? C.ink : GLS});
        if (on) pen.text(g, small ? '수평' : '수평 5.7', bx + v[0] * k / 2, yy, small ? 13 : 15, {halo: 0, w: 600, c: '#fff'});
      });
    }
    if (ui.pick) for (const [q, l] of [[15, '머리 위'], [53, '비스듬히'], [80, '수평선']]) {
      const X0 = ex - hh * tan(53 * RAD) + (small ? 6 : 10), r = small ? 100 : 226, p = [X0 - sin(q * RAD) * r * (q === 80 ? 1.9 : 1.5), yw - cos(q * RAD) * r * (small ? .98 : 1)]; pen.dot(g, p[0], p[1], small ? 10 : 20, '#ffd34d'); ring(g, p[0], p[1], small ? 10 : 20, '#f0b429', small ? 1.5 : 2.4); pen.chip(g, l, p[0], p[1] + (small ? (q === 80 ? -20 : 19) : q === 80 ? -36 : 36), small ? 13 : 15, {c: RAYT, W: w});
    }
  };

  /* ══ 비스듬히 본 물통 ══ 원점은 빛이 닿는 자리, x 오른쪽 · y 위 · z 안쪽 */
  const ob = (ox, oy, k) => (x, y, z = 0) => [ox + (x + z * .62) * k, oy - (y + z * .11) * k];
  const TONE = [['#a9dbe4', '#4b9fb5', 'rgba(120,196,214,.5)'], ['#d9ece4', '#a7cdbf', 'rgba(188,222,208,.6)'], ['#e6eefb', '#b4c6ea', 'rgba(206,220,246,.62)']];
  const tank = (g, P, n, W, D, Hh, small) => {
    const c = TONE[n], a = P(-W, 0, -D), b = P(W, 0, -D), d = P(W, 0, D), e = P(-W, 0, D), a2 = P(-W, -Hh, -D), b2 = P(W, -Hh, -D), d2 = P(W, -Hh, D);
    const s = g.createLinearGradient(0, a[1], 0, a2[1]); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); pen.area(g, [a, b, b2, a2], s); pen.area(g, [b, d, d2, b2], c[1]);
    pen.area(g, [a, b, d, e], c[2]); pen.line(g, [a, b, d, e, a], 'rgba(255,255,255,.95)', small ? 1.4 : 2.4); pen.line(g, [a, a2, b2, d2, d], 'rgba(90,120,140,.45)', small ? 1 : 1.6); pen.line(g, [b, b2], 'rgba(90,120,140,.45)', small ? 1 : 1.6);
    if (n === 0) for (let i = 0; i < 5; i++) { const x = -W * .7 + i * W * .36, z = (i % 2 ? .45 : -.5) * D; pen.line(g, [P(x, 0, z), P(x + W * .14, 0, z)], 'rgba(255,255,255,.8)', small ? 1 : 1.8); }
  };
  /* 물결 하나. dir 광선의 방향, amp 는 픽셀. s 는 안쪽으로, p 는 광선에 수직인 쪽으로 흔들린다 */
  const wave = (g, m, P, k, d, l0, l1, amp, s, c, sgn = 1) => {
    if (l1 - l0 < .02) return;
    const {small} = m, N = 64, wl = small ? 24 : 46, t = still ? .3 : m.t * 1.5, A = [], B = [], pp = s ? [0, 0, 1] : [d[1] * sgn, -d[0] * sgn, 0], q = P(0, 0, 0);
    const u = P(d[0], d[1], 0), len = hypot(u[0] - q[0], u[1] - q[1]);
    for (let i = 0; i <= N; i++) { const r = mix(l0, l1, i / N), f = sin((r * len / wl - t) * TAU) * amp / k; B.push(P(d[0] * r, d[1] * r, 0)); A.push(P(d[0] * r + pp[0] * f, d[1] * r + pp[1] * f, pp[2] * f * 1.5)); }
    pen.line(g, [B[0], B[N]], 'rgba(227,165,18,.55)', small ? 1.6 : 2.6);
    if (amp < .4) return;
    for (let i = 0; i <= N; i += 2) pen.line(g, [B[i], A[i]], c === SP ? 'rgba(160,58,148,.3)' : 'rgba(35,96,196,.3)', small ? 1 : 1.6);
    pen.line(g, A, c, small ? 2 : 3.4);
  };
  const lampAt = (g, x, y, a, z) => { g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -46 * z, -11 * z, 46 * z, 22 * z, 5 * z, '#3b4652'); pen.box(g, -46 * z, -11 * z, 46 * z, 7 * z, 4 * z, 'rgba(255,255,255,.16)'); pen.box(g, -3 * z, -7 * z, 6 * z, 14 * z, 2 * z, '#f4c84a'); g.restore(); };
  /* 수평 빛과 위아래 빛을 나란히 */
  const duel = (g, w, h, m) => {
    const {small, s} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, cw = (W - gap) / 2, a = s.a * RAD, n = idx(s), b = M.bend(s.a, n) * RAD;
    [[1, '수평으로 흔들리는 빛', SP, M.Rs(s.a, n)], [0, '위아래로 흔들리는 빛', PP, M.Rp(s.a, n)]].forEach(([sp, name, c, R], i) => {
      const x = x0 + i * (cw + gap), k = small ? 78 : min(cw * .43, H * .47), ox = x + cw * .47, oy = top + H * (small ? .6 : .6), P = ob(ox, oy, k), A = small ? 11 : 22;
      card(g, x, top, cw, H);
      g.save(); g.beginPath(); g.roundRect(x, top, cw, H, small ? 8 : 12); g.clip();
      tank(g, P, s.n, .8, .42, .62, small);
      pen.line(g, [P(0, small ? .75 : .8), P(0, -.5)], '#7d8a96', small ? 1.2 : 1.6, [5, 5]);
      const L = small ? 1.0 : 1.02;
      wave(g, m, P, k, [-sin(a), cos(a)], .02, L * .98, A, sp, c, -1);
      wave(g, m, P, k, [sin(b), -cos(b)], .02, .7, A * .92, sp, c);
      wave(g, m, P, k, [sin(a), cos(a)], .02, L * .94, A * 2 * sqrt(R), sp, c);
      const e = P(-sin(a) * L, cos(a) * L); lampAt(g, e[0], e[1], atan2(cos(a), sin(a)), small ? .5 : .95);
      g.restore();
      pen.text(g, small ? (sp ? '수평 빛' : '위아래 빛') : name, x + cw / 2, top + (small ? 13 : 24), small ? 13.5 : 17, {w: 600, c});
      const q = P(sin(a) * L * .8, cos(a) * L * .8); pen.chip(g, `${num(R * 100, 1)}%${small ? '' : ' 튕겨요'}`, x + cw - (small ? 5 : 14), small ? top + 34 : top + 58, small ? 13 : 16, {al: 'right', c, W: w});
    });
    pen.chip(g, '튕긴 물결은 2배로 그렸어요', x0 + W / 2, top + H - (small ? 13 : 20), small ? 13 : 14, {c: C.soft, W: m.w});
  };
  /* 두 흔들림이 섞인 빛. 화살표의 길이는 진폭(튕긴 쪽은 2배) */
  const beamPic = (g, m, bx, by, bw, bh, o = {}) => {
    const {small, s, w} = m, n = idx(s), a = s.a * RAD, b = M.bend(s.a, n) * RAD, k = min(bw * .47, bh * .52), ox = bx + bw * .49, oy = by + bh * .6, P = ob(ox, oy, k), A = small ? 12 : 23;
    g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
    tank(g, P, s.n, .78, .42, .6, small);
    pen.line(g, [P(0, .86), P(0, -.5)], '#7d8a96', small ? 1.2 : 1.6, [5, 5]);
    const path = (d, l0, l1, As, Ap, sgn, wd) => {
      const p = P(d[0] * l0, d[1] * l0), q = P(d[0] * l1, d[1] * l1); pen.line(g, [p, q], 'rgba(233,171,28,.75)', wd);
      const N = 4, t = still ? .5 : (m.t * .35) % 1;
      for (let i = 0; i < N; i++) { const f = (i + (sgn < 0 ? 1 - t : t)) / N, r = mix(l0, l1, f), z = min(1, f * 5, (1 - f) * 5), c = P(d[0] * r, d[1] * r), hs = i % 2 === 0; g.save(); g.globalAlpha = max(0, z); if (hs) { if (As > .5) both(g, c[0], c[1], As * .98, -As * .17, SP, small ? 2.2 : 4); } else if (Ap > .5) both(g, c[0], c[1], d[1] * Ap, d[0] * Ap, PP, small ? 2.2 : 4); g.restore(); }
    };
    const Rs = M.Rs(s.a, n), Rp = M.Rp(s.a, n);
    path([sin(b), -cos(b)], .02, .66, A * sqrt(1 - Rs), A * sqrt(1 - Rp), 1, small ? 3 : 5);
    path([-sin(a), cos(a)], .02, .98, A, A, -1, small ? 3.4 : 6);
    path([sin(a), cos(a)], .02, 1.0, min(A * 1.2, A * 2 * sqrt(Rs)), min(A * 1.2, A * 2 * sqrt(Rp)), 1, small ? 1.6 + 6 * sqrt(Rs) : 2.6 + 9 * sqrt(Rs));
    const e = P(-sin(a), cos(a)), r = k * .26; lampAt(g, e[0], e[1], atan2(cos(a), sin(a)), small ? .5 : .9);
    ring(g, ox, oy, r, ANG, small ? 2 : 3, -PI / 2 - a, -PI / 2);
    g.restore();
    if (s.a > 12) pen.chip(g, `${num(s.a)}°`, ox - sin(a / 2) * r * 1.65, oy - cos(a / 2) * r * 1.7, small ? 13 : 16, {c: ANG, W: w});
    return {lamp: e, ox, oy, k};
  };
  const bgeo = m => { const f = frame(m), {small} = m; return m.ui.free ? {bx: f.x0, by: f.top, bw: f.W * (small ? .64 : .66), bh: f.H} : {bx: f.x0, by: f.top, bw: f.W * (small ? .46 : .46), bh: f.H}; };
  const lampPos = m => { const {bx, by, bw, bh} = bgeo(m), k = min(bw * .47, bh * .52), a = m.s.a * RAD; return {ox: bx + bw * .49, oy: by + bh * .6, k, x: bx + bw * .49 - sin(a) * k * 1.1, y: by + bh * .6 - cos(a) * k * 1.1}; };
  /* 반사율 그래프 */
  const graph = (g, w, h, m) => {
    const {small, s, fs} = m, f = frame(m), B = bgeo(m), n = idx(s), gx = B.bx + B.bw + (small ? 4 : 12), W = f.x1 - gx, {top, H} = f, l = small ? 30 : 52, X = a => gx + l + (W - l - (small ? 12 : 24)) * a / 90, Y = v => top + H - (small ? 22 : 40) - (H - (small ? 50 : 92)) * min(v, .4) / .4, bz = M.brewster(n), past = m.t > 2.6 || still;
    beamPic(g, m, B.bx, B.by, B.bw, B.bh);
    card(g, gx, top, W, H);
    pen.text(g, small ? '튕기는 몫' : '튕기는 몫 (%)', gx + (small ? 7 : 14), top + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: C.soft});
    for (const v of [.1, .2, .3, .4]) { pen.line(g, [[X(0), Y(v)], [X(90), Y(v)]], '#e9eef3', 1.2); if (!small || v === .2 || v === .4) pen.text(g, `${v * 100}`, X(0) - (small ? 5 : 9), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    for (const a of small ? [0, 45, 90] : [0, 30, 60, 90]) pen.text(g, `${a}°`, X(a) - (a === 90 && small ? 5 : 0), Y(0) + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(.4)], [X(0), Y(0)], [X(90), Y(0)]], '#8b97a2', 1.8);
    for (const [R, c] of [[M.Rs, SP], [M.Rp, PP]]) { const p = []; for (let a = 0; a < 90 && R(a, n) <= .4; a++) p.push([X(a), Y(R(a, n))]); pen.line(g, p, c, small ? 2.6 : 4.4); }
    const at = [X(s.a), 0]; pen.line(g, [[at[0], Y(0)], [at[0], Y(min(.4, M.Rs(s.a, n)))]], ANG, 1.4, [4, 4]); for (const [R, c] of [[M.Rs, SP], [M.Rp, PP]]) { pen.dot(g, at[0], Y(R(s.a, n)), small ? 5.4 : 9, '#fff'); pen.dot(g, at[0], Y(R(s.a, n)), small ? 4.2 : 7, c); }
    pen.text(g, '수평', X(small ? 24 : 30), Y(M.Rs(small ? 24 : 30, n)) - (small ? 13 : 20), small ? 13.5 : 17, {w: 600, c: SP}); pen.text(g, '위아래', X(small ? 26 : 32), Y(M.Rp(small ? 26 : 32, n)) + (small ? -0 : -0) + (small ? 0 : 0), 1, {halo: 0, c: 'rgba(0,0,0,0)'});
    pen.text(g, '위아래', X(small ? 72 : 74) + (small ? 4 : 10), Y(M.Rp(74, n)) + (small ? 9 : 14), small ? 13.5 : 17, {al: 'left', w: 600, c: PP, halo: 4});
    if (past) { ring(g, X(bz), Y(0), small ? 8 : 14, C.red, small ? 2 : 3); pen.chip(g, small ? '53°에서 0' : '53°에서 0이 돼요', X(bz) - (small ? 4 : 0), Y(.235), small ? 13 : fs, {c: C.red, W: w}); pen.line(g, [[X(bz), Y(.235) + (small ? 12 : 17)], [X(bz), Y(0) - (small ? 9 : 16)]], C.red, small ? 1.3 : 1.8, [4, 4]); }
  };
  /* 세 각에서 맨눈과 선글라스 견주기 */
  const sheet = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, lw = small ? 0 : 0, cw = (W - lw - gap * 2) / 3;
    [20, 53, 75].forEach((a, i) => {
      const x = x0 + lw + i * (cw + gap), cx = x + cw / 2, r = min(small ? 37 : 82, cw * .36, (H - (small ? 52 : 112)) / 4.2), y1 = top + (small ? 36 : 62) + r, y2 = y1 + r * 2 + (small ? 8 : 18);
      card(g, x, top, cw, H, small ? 8 : 12, a === 53 ? '#fffdf5' : 'rgba(255,255,255,.97)'); if (a === 53) { g.beginPath(); g.roundRect(x, top, cw, H, small ? 8 : 12); g.strokeStyle = '#e9ab1c'; g.lineWidth = small ? 2 : 3; g.stroke(); }
      /* 각 */
      const ix = cx - (small ? 26 : 46), iy = top + (small ? 25 : 42), L = small ? 19 : 33, u = [sin(a * RAD) * L, cos(a * RAD) * L]; pen.line(g, [[ix - L, iy], [ix + L, iy]], '#5aa7ba', small ? 2 : 3.4); pen.line(g, [[ix - u[0], iy - u[1]], [ix, iy], [ix + u[0], iy - u[1]]], RAY, small ? 2 : 3.4);
      pen.text(g, `${a}°`, cx + (small ? 22 : 34), top + (small ? 17 : 29), small ? 15 : 21, {halo: 0, w: 600, c: ANG});
      pond(g, m, cx, y1, r, M.bare(a, 1.33)); pond(g, m, cx, y2, r, M.worn(a, 1.33) * 2, {dim: .34, lens: 1, c: '#26323a'});
      if (!small) { pen.chip(g, '맨눈', cx - r, y1 - r * .72, 14, {W: w}); pen.chip(g, '선글라스', cx - r, y2 - r * .72, 14, {c: GLS, W: w}); }
      const v = M.left(a, 1.33) * 100; pen.text(g, small ? (v < 1 ? '사라져요' : `${num(v)}% 남음`) : v < 1 ? '눈부심이 사라져요' : `눈부심이 ${num(v)}% 남아요`, cx, top + H - (small ? 11 : 22), small ? 13.5 : 17, {halo: 0, w: 600, c: v < 1 ? GLS : C.ink});
    });
  };
  const free1 = (g, w, h, m) => {
    const {small, s, fs, A} = m, f = frame(m), B = bgeo(m), n = idx(s), x = B.bx + B.bw, cw = f.x1 - x, r = min(small ? 47 : 88, cw * .38, (f.H - (small ? 40 : 84)) / 4.1), cx = x + cw / 2 + (small ? 4 : 0), y1 = f.top + (small ? 16 : 28) + r, y2 = y1 + r * 2 + (small ? 14 : 28);
    beamPic(g, m, B.bx, B.by, B.bw, B.bh);
    pond(g, m, cx, y1, r, M.bare(s.a, n)); pond(g, m, cx, y2, r, M.worn(s.a, n) * 2, {dim: .34, lens: 1, c: '#26323a'});
    pen.chip(g, '맨눈', cx, y1 - r + (small ? 1 : 0), small ? 13 : 15, {W: w}); pen.chip(g, '선글라스', cx, y2 - r + (small ? 1 : 0), small ? 13 : 15, {c: GLS, W: w});
    if (s.n && !small) pen.text(g, `물속 대신 ${NAME[s.n]} 속을 본다고 생각하세요`, cx, f.top + f.H - 8, 13, {c: C.soft});
    if (!small) pen.text(g, '튕긴 쪽 화살표는 2배로 그렸어요', B.bx + 8, f.top + f.H - 8, 14, {al: 'left', c: C.soft});
    if (m.ui.k) { const p = lampPos(m); pen.knob(g, p.x, p.y, ANG, atan2(sin(s.a * RAD), cos(s.a * RAD)), m.hot === 'a' || m.hold === 'a', small ? 11 : 14); }
  };
  /* 빵집 유리창 너머 찍기 */
  const shop = (g, w, h, m) => {
    const {small, s, ui} = m, f = frame(m), {x0, top, H, W} = f, iw = small ? 104 : 216, pw = W - iw - (small ? 6 : 16), k = 1 - exp(-M.Rp(s.a, 1.5) * 62), z = small ? .5 : H / 400;
    /* 사진기 화면 */
    card(g, x0, top, pw, H, small ? 8 : 14, '#2a323d'); const q = small ? 6 : 13, X = x0 + q, Y = top + q, PW = pw - q * 2, PH = H - q * 2;
    g.save(); g.beginPath(); g.roundRect(X, Y, PW, PH, small ? 4 : 7); g.clip();
    pen.fade(g, X, Y, PW, PH, '#f7dfb8', '#eabf86'); for (let j = 0; j < 2; j++) { const y = Y + PH * (.52 + j * .4); pen.box(g, X, y, PW, 9 * z + 2, 0, '#9a6a3c'); }
    const cake = (x, y, c, t) => { pen.box(g, x - 38 * z, y - 40 * z, 76 * z, 40 * z, 6 * z, c); pen.box(g, x - 38 * z, y - 46 * z, 76 * z, 15 * z, 7 * z, '#fff8ee'); for (let i = 0; i < 4; i++) pen.dot(g, x + (i - 1.5) * 19 * z, y - 49 * z, 6.5 * z, t); pen.box(g, x - 46 * z, y - 2 * z, 92 * z, 6 * z, 3 * z, '#fff'); };
    const loaf = (x, y) => { oval(g, x, y - 15 * z, 40 * z, 17 * z, '#c98240'); for (let i = -1; i < 2; i++) pen.line(g, [[x + (i * 20 - 6) * z, y - 24 * z], [x + (i * 20 + 6) * z, y - 12 * z]], '#eec38c', 4 * z); };
    const N = max(2, round(PW / (130 * z))); for (let i = 0; i < N; i++) { const x = X + PW * (i + .5) / N; if (i % 2) loaf(x, Y + PH * .52); else cake(x, Y + PH * .52, ['#d9777b', '#8a5a3c'][i / 2 % 2], '#d2362f'); if (i % 2) cake(x, Y + PH * .92, '#8fb57a', '#fff'); else loaf(x, Y + PH * .92); }
    for (const x of [.25, .72]) { pen.line(g, [[X + PW * x, Y], [X + PW * x, Y + PH * .1]], '#6d4a2c', 2); g.beginPath(); g.arc(X + PW * x, Y + PH * .17, PH * .07, PI, 0); g.fillStyle = '#d9640c'; g.fill(); }
    /* 유리에 비친 거리 */
    if (k > .01) { g.globalAlpha = .93 * k; pen.fade(g, X, Y, PW, PH, '#e8f3fc', '#cfd9e0'); pen.box(g, X + PW * .05, Y + PH * .2, PW * .26, PH, 0, '#a9b7c6'); pen.box(g, X + PW * .72, Y + PH * .1, PW * .3, PH, 0, '#bcc8d4'); for (let i = 0; i < 12; i++) { pen.box(g, X + PW * (.08 + (i % 3) * .075), Y + PH * (.27 + floor(i / 3) * .15), PW * .05, PH * .08, 1, '#eef5fa'); pen.box(g, X + PW * (.755 + (i % 3) * .085), Y + PH * (.17 + floor(i / 3) * .15), PW * .055, PH * .08, 1, '#f3f8fb'); } pen.box(g, X + PW * .49, Y + PH * .5, PW * .025, PH * .5, 0, '#8a765c'); oval(g, X + PW * .5, Y + PH * .42, PW * .13, PH * .22, '#a8c59b'); oval(g, X + PW * .44, Y + PH * .52, PW * .08, PH * .13, '#98b88d'); g.globalAlpha = 1; }
    g.restore();
    /* 위에서 본 자리 */
    const cx = f.x1 - iw, gy = top + H * .3, gx = cx + iw * .5, a = s.a * RAD, L = small ? 62 : 128;
    card(g, cx, top, iw, H, small ? 8 : 12); pen.text(g, '위에서 본 자리', cx + iw / 2, top + (small ? 13 : 24), small ? 13 : 16, {halo: 0, w: 600, c: C.soft});
    pen.box(g, cx + iw * .1, gy - (small ? 3 : 5), iw * .8, small ? 6 : 10, 2, '#8fc4b3'); pen.line(g, [[gx, gy], [gx, gy + L * 1.05]], '#7d8a96', 1.5, [5, 5]);
    const l = min(L, iw * .36 / max(.1, sin(a))), cam = [gx + sin(a) * l, gy + cos(a) * l]; pen.line(g, [[gx - sin(a) * l, gy + cos(a) * l], [gx, gy], cam], RAY, small ? 2 : 3.6);
    g.save(); g.translate(cam[0], cam[1]); g.rotate(atan2(gx - cam[0], cam[1] - gy)); const v = small ? .5 : 1; pen.box(g, -20 * v, 0, 40 * v, 24 * v, 4 * v, '#3b4652'); pen.box(g, -10 * v, -13 * v, 20 * v, 14 * v, 2 * v, '#5b6a78'); pen.box(g, -12 * v, -18 * v, 24 * v, 5 * v, 1, GLS); g.restore();
    pen.chip(g, `${num(s.a)}°`, gx, top + H - (small ? 16 : 32), small ? 14 : 19, {c: ANG, W: w});
  };
  /* 색만 짙은 안경 */
  const tinted = (g, w, h, m) => {
    const {small, ui} = m, {x0, top, H, W} = frame(m), n = ui.ans ? 3 : 2, gap = small ? 6 : 16, cw = (W - gap * (n - 1)) / n, L = [['맨눈', M.bare(53, 1.33), {}], ['색만 짙은 안경', M.bare(53, 1.33), {dim: .62, c: '#3b3340', q: !ui.ans}], ['편광 선글라스', M.worn(53, 1.33), {dim: .34, lens: 1, c: '#26323a'}]];
    for (let i = 0; i < n; i++) { const x = x0 + i * (cw + gap), r = min(cw * .42, H * .34), [t, v, o] = L[i]; card(g, x, top, cw, H); pond(g, m, x + cw / 2, top + H * .46, r, v, o); pen.text(g, small && i ? ['', '색만 짙게', '편광'][i] : t, x + cw / 2, top + (small ? 15 : 30), small ? 13.5 : 18, {halo: 0, w: 600, c: i === 2 ? GLS : C.ink}); if (ui.ans) pen.text(g, ['반짝임이 가려요', '둘 다 어두워요', '반짝임만 지워요'][i], x + cw / 2, top + H - (small ? 16 : 34), small ? 13 : 17, {halo: 0, w: 600, c: i === 2 ? GLS : C.soft}); }
  };

  const Rs = s => M.Rs(s.a, idx(s)) * 100, Rp = s => M.Rp(s.a, idx(s)) * 100, Left = s => M.left(s.a, idx(s)) * 100;
  const p1 = v => (v < .05 ? '0' : trim(v, 1));
  const lakePart = {
    k: '수면', nick: '수면의 눈부심', s: {a: 53, n: 0}, b: {a: 20, n: 0}, act: 'a', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '빛이 들어오는 각', u: '°', min: 0, max: 85, step: 1, x0: 0, c: ANG, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '빛이 튕기는 물질', opts: ['물', '유리', '다이아'], c: MAT},
      S: {at: [1, 0], n: '수평 빛이 튕기는 몫', u: '%', d: 1, fmt: v => p1(v), c: SP, tag: () => '', f: Rs, lo: () => 0, hi: () => 62, e: () => '비스듬할수록 늘어요'},
      P: {at: [1, 1], n: '위아래 빛이 튕기는 몫', u: '%', d: 1, fmt: v => p1(v), c: PP, tag: () => '', f: Rp, lo: () => 0, hi: () => 62, e: s => (Rp(s) < .05 ? '하나도 안 튕겨요' : `${num(M.brewster(idx(s)))}°에서 0이 돼요`)},
      G: {at: [2, .5], n: '선글라스로 본 눈부심', u: '%', d: 0, fmt: v => (v < .5 ? '0' : num(v)), c: GLS, tag: () => '', f: Left, lo: () => 0, hi: () => 56, e: s => `${tint(PP, p1(Rp(s)))} ÷ (${tint(SP, p1(Rs(s)))} + ${tint(PP, p1(Rp(s)))}), 맨눈이 100`},
    },
    l: [['a', 'S', '언제나 더 많아요'], ['a', 'P'], ['n', 'P'], ['S', 'G', '선글라스가 막아요'], ['P', 'G', '이것만 지나가요']],
    enter(m) { m.mem.i = -1; },
    tick(m) {
      const {ui, s, mem} = m;
      if (ui.cycle) { const L = [15, 53, 78], i = still ? 1 : floor(m.t / 2.6) % 3; if (i !== mem.i) { mem.i = i; m.to({a: L[i]}, 700); } }
      if (ui.sway && !m.tw) { const a = still ? 53 : clamp(mix(0, 74, ease(min(1, m.t / 5)) - ease((m.t - 6.5) / 2.5) * (21 / 74)), 0, 74); if (abs(a - s.a) > 1e-6) { s.a = a; m.dirty = true; } }
    },
    steps: [
      {
        k: '예상', h: '편광 선글라스는 해가<br>어디 있을 때 가장 잘 들을까요?', p: '낚시꾼의 편광 선글라스는 수면의 반짝임을 지워 물고기를 보여 줘요. 그런데 늘 똑같이 지우는 것은 아니에요.',
        s: {a: 53, n: 0}, show: [], fix: 1, ui: {pick: 1, lens: 1}, ask: ['머리 위에 있을 때', '비스듬히 떠 있을 때', '수평선에 걸렸을 때'],
        a: {h: '비스듬히 뜬 해가<br>가장 깨끗이 지워져요', show: ['G'], ui: {cycle: 1, ray: 1, eye: 1, lens: 1}, p: ['곧게 내려온 빛은 색안경처럼 절반쯤 어두워질 뿐이에요. 53° 근처에서는 반짝임이 통째로 사라져요.', '맞아요. 53° 근처에서는 반짝임이 통째로 사라져요. 더 높거나 낮으면 꽤 남아요.', '스치듯 들어온 빛은 너무 많이 튕겨서 선글라스를 지나고도 눈부셔요. 53° 근처에서는 통째로 사라져요.']},
        go: '왜 하필 그 각일까요?',
      },
      {
        k: '두 빛', h: '비스듬히 튕긴 빛에는<br>수평 빛이 훨씬 많아요', p: '햇빛에는 수평으로 흔들리는 빛과 위아래로 흔들리는 빛이 절반씩 섞여 있어요. 45°로 비추면 수평 빛은 5.2%, 위아래 빛은 0.3%만 튕겨요. 나머지는 물속으로 들어가요.',
        s: {a: 45, n: 0}, show: ['S', 'P'], lit: ['a', 'S', 'P'], fix: 1, ui: {duel: 1},
      },
      {
        k: '브루스터', h: '위아래 빛이 하나도<br>안 튕기는 각이 있어요', p: '각을 키우면 수평 빛은 늘기만 해요. 위아래 빛은 줄다가 53°에서 0이 되고 다시 늘어요. 튕긴 빛이 한 방향의 편광만 남는 이 각을 <b>브루스터 각</b>이라고 해요.',
        s: {a: 0, n: 0}, show: ['S', 'P'], lit: ['a', 'S', 'P'], fix: 1, ui: {graph: 1, sway: 1},
      },
      {
        k: '선글라스', h: '브루스터 각에서는<br>눈부심이 통째로 막혀요', p: '선글라스의 투과축은 세로라서 수평 빛을 막아요. 53°에서는 튕긴 빛이 모두 수평 빛이니 남는 것이 없어요. 물속에서 온 빛은 절반쯤 지나와서 물고기가 보여요.',
        s: {a: 53, n: 0}, show: ['S', 'P', 'G'], lit: ['P', 'G'], fix: 1, ui: {sheet: 1},
      },
      {
        k: '합치기', h: '60°로 튕긴 빛은<br>5.9에서 0.2로 줄어요', p: '햇빛 100은 수평 50과 위아래 50이에요. 수평은 11.4%인 5.7, 위아래는 0.4%인 0.2가 튕겨요. 선글라스는 0.2만 통과시키니 맨눈의 약 4%예요.',
        s: {a: 60, n: 0}, fix: 1, ui: {ray: 1, sum: 1, lens: 1, mark: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const b = M.brewster(idx(s)), v = Left(s); return abs(s.a - b) <= 1 ? `${NAME[s.n]}의 브루스터 각이에요.<br>눈부심이 사라져요` : `${num(s.a)}°에서는 눈부심이<br>${num(v)}% 남아요`; }, p: '빛을 끌어 각을 바꾸고 물질도 바꿔 보세요. 빛을 많이 꺾는 물질일수록 브루스터 각이 커요. <b>tan θ = n₂/n₁</b>',
        s: {a: 40, n: 0}, b: {a: 20, n: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '수면의 눈부심이 통째로<br>지워지는 해의 높이는?', p: '물의 굴절률은 1.33이고 tan 53° ≈ 1.33이에요. 해의 높이는 수평선에서 잰 각이에요.',
            s: {a: 53, n: 0}, b: {a: 53, n: 0}, show: [], fix: 1, ui: {ray: 1, alt: 1, lens: 1}, after: {alt: 2, eye: 1}, ask: ['37°', '45°', '53°'], ok: 0,
            yes: '맞았어요. 37°예요', yp: 'tan θ = 1.33에서 브루스터 각은 53°예요. 이 각은 수면에 수직인 선에서 재요. 수평선에서 재면 90° − 53° = 37°지요.',
            why: ['', '두 각이 같다고 본 값이에요. 수직선에서 잰 각과 수평선에서 잰 각을 더하면 90°예요.', '53°는 수면에 수직인 선에서 잰 각이에요. 해의 높이는 어디서부터 잴까요?'],
          },
          {
            h: '유리창에 비친 거리가<br>사라지게 찍어 보세요', p: '사진기에 단 편광 필터는 유리면에 나란한 빛을 막게 돌려 놓았어요. 유리의 굴절률은 1.5예요. 창을 바라보는 각을 맞추세요.',
            s: {a: 25, n: 1}, b: {a: 25, n: 1}, show: [], fix: ['n'], ui: {shop: 1}, btn: '찍기', ok: m => abs(m.s.a - M.brewster(1.5)) < 1.5,
            yes: '맞았어요. 약 56°예요', yp: 'tan θ = 1.5를 만족하는 각은 56°예요. 이 각에서 창에 비친 빛은 한 방향의 편광뿐이라 필터에 모두 막히고 안쪽의 빵만 찍혀요.',
            no: ({s}) => `거리가 ${s.a > 40 && s.a < 70 ? '희미하게 남아' : '아직 비쳐'} 보여요. 창을 ${s.a < 56 ? '더 비스듬히' : '조금 더 똑바로'} 바라보세요.`,
          },
          {
            h: '편광은 아니고 색만 짙은<br>안경으로 물속을 보면?', p: '해는 똑같이 53°로 비추고 있어요. 이 안경은 모든 빛을 똑같이 4분의 1로 줄여요.',
            s: {a: 53, n: 0}, b: {a: 53, n: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {tint: 1}, after: {ans: 1}, ask: ['반짝임만 사라진다', '반짝임도 물고기도 어둡다', '물고기만 어둡다'], ok: 1,
            yes: '맞았어요. 둘 다 어두워져요', yp: '반짝임과 물고기가 똑같이 줄어서 여전히 반짝임이 물고기를 가려요. 둘을 가르려면 흔들리는 방향이 달라야 해요. 선글라스가 검은지가 아니라 편광인지가 중요해요.',
            why: ['반짝임만 골라 막으려면 물속에서 온 빛과 무엇이 달라야 할까요? 이 안경은 색만 짙어요.', '', '반짝임도 같은 안경을 지나요. 똑같이 4분의 1이 돼요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k || !m.ui.free) return []; const p = lampPos(m); return [{id: 'a', x: p.x, y: p.y, r: 40}]; },
    pull(m, id, x, y) { const p = lampPos(m); m.set({a: clamp(round(atan2(p.ox - x, p.oy - y) / RAD), 0, 85)}, 'a'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.duel || ui.graph || ui.sheet || ui.free || ui.shop || ui.tint) room(g, w, h, m);
      if (ui.duel) duel(g, w, h, m); else if (ui.graph) graph(g, w, h, m); else if (ui.sheet) sheet(g, w, h, m); else if (ui.free) free1(g, w, h, m); else if (ui.shop) shop(g, w, h, m); else if (ui.tint) tinted(g, w, h, m); else lake(g, w, h, m);
    },
  };
  /* ══ 2. 까닭 ══ */
  const BND = '#2b7f86', ELE = '#2f6fd0';
  /* 흔들리는 전자 하나가 내는 물결. 셈이 가볍도록 작은 그림에 그려 늘린다. ax 는 전자가 흔들리는 방향 */
  let sheetCv = null;
  const radiate = (g, m, x, y, W, H, cx, cy, ax, wl, c) => {
    const cell = m.small ? 2.4 : 3.4, cols = ceil(W / cell), rows = ceil(H / cell), cv = sheetCv = sheetCv || el('canvas');
    if (cv.width !== cols || cv.height !== rows) { cv.width = cols; cv.height = rows; }
    const q = cv.getContext('2d'), I = q.createImageData(cols, rows), D = I.data, t = still ? 0 : m.t * TAU * .75, ux = cos(ax), uy = sin(ax), r0 = m.small ? 16 : 34, B = [247, 250, 253];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const dx = (i + .5) * cell - (cx - x), dy = (j + .5) * cell - (cy - y), r = sqrt(dx * dx + dy * dy) || 1, u = (dx * ux + dy * uy) / r, A = sqrt(1 - u * u) * min(1, r / r0) * min(1, 1.25 / sqrt(1 + r / (r0 * 3.2))), k = A * (.5 + .5 * sin(r / wl * TAU - t)), o = (j * cols + i) * 4;
      D[o] = mix(B[0], c[0], k); D[o + 1] = mix(B[1], c[1], k); D[o + 2] = mix(B[2], c[2], k); D[o + 3] = 255;
    }
    q.putImageData(I, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(cv, x, y, W, H); g.restore();
  };
  const electron = (g, x, y, r) => { pen.ball(g, x, y, r, ELE); pen.line(g, [[x - r * .45, y], [x + r * .45, y]], '#fff', max(1.4, r * .22)); };
  const dipole = (g, w, h, m) => {
    const {small, ui, fs} = m, {x0, top, H, W} = frame(m), cx = x0 + W * .5, cy = top + H / 2, A = small ? 13 : 27, d = still ? 0 : sin(m.t * TAU * .75) * A;
    card(g, x0, top, W, H, small ? 8 : 12);
    g.save(); g.beginPath(); g.roundRect(x0, top, W, H, small ? 8 : 12); g.clip();
    if (ui.wave) radiate(g, m, x0, top, W, H, cx, cy, PI / 2, small ? 30 : 58, [236, 168, 24]); else pen.fade(g, x0, top, W, H, '#f7fafd', '#f0f5fa');
    both(g, cx + (small ? 16 : 34), cy, 0, -A * 1.35, PP, small ? 2.4 : 4.4);
    pen.line(g, [[cx, cy - A], [cx, cy + A]], 'rgba(47,111,208,.3)', small ? 5 : 10); electron(g, cx, cy + d, small ? 8 : 15);
    g.restore();
    const L = [['위', cx, top + (small ? 22 : 46), 1], ['아래', cx, top + H - (small ? 22 : 46), 1], ['왼쪽', x0 + W * (small ? .13 : .14), cy, 0], ['오른쪽', x0 + W * (small ? .87 : .86), cy, 0]];
    for (const [t, X, Y, dead] of L) pen.chip(g, ui.wave ? (dead ? (small ? '안 나가요' : '빛이 안 나가요') : small ? '세게' : '가장 세게 나가요') : `${t} ?`, X, Y, small ? 13 : fs, {c: ui.wave ? (dead ? C.red : RAYT) : C.soft, W: w});
  };
  /* 여러 자리에서 본 전자의 흔들림 */
  const seen = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), r = small ? 23 : 48, ox = x0 + (small ? 44 : 96), oy = top + H - (small ? 42 : 86), A = small ? 13 : 28, ph = still ? 1 : sin(m.t * TAU * .55), YT = oy - (top + r + (small ? 8 : 18)), XR = x0 + W - r - (small ? 10 : 40) - ox;
    card(g, x0, top, W, H, small ? 8 : 12);
    [0, 30, 60, 90].forEach(q => {
      const s = sin(q * RAD), c = cos(q * RAD), R = min(s > .01 ? XR / s : 1e9, c > .01 ? YT / c : 1e9), px = ox + s * R, py = oy - c * R, e = R - r - (small ? 3 : 7), b0 = small ? 16 : 32, N = 170, wl = small ? 22 : 46, am = (small ? 7 : 14) * s, t = still ? .2 : m.t * .55, B = [], P = [];
      for (let i = 0; i <= N; i++) { const l = mix(b0, e, i / N), f = am * sin((l / wl - t) * TAU); B.push([ox + s * l, oy - c * l]); P.push([ox + s * l + c * f, oy - c * l + s * f]); }
      pen.line(g, [B[0], B[N]], q ? 'rgba(227,165,18,.5)' : 'rgba(120,132,145,.6)', small ? 1.4 : 2.2, q ? null : [5, 5]); if (q) pen.line(g, P, RAY, small ? 2.2 : 3.8);
      /* 그 자리에서 보이는 모습 */
      pen.dot(g, px, py, r, '#fff'); ring(g, px, py, r, q ? '#8b97a2' : C.red, small ? 2 : 3.4); pen.line(g, [[px, py - r * .72 * s], [px, py + r * .72 * s]], 'rgba(47,111,208,.22)', small ? 5 : 11); electron(g, px, py - r * .72 * s * ph, small ? 6 : 12);
      const t2 = q === 0 ? '흔들림 0' : q === 90 ? '1' : num(s, 2); if (q === 90) pen.text(g, small ? '1' : '흔들림 1', px, py + r + (small ? 11 : 20), small ? 13 : 16, {halo: 0, w: 600, c: RAYT}); else if (!q) pen.text(g, small ? '0' : t2, px + (small ? 7 : 12), py + r + (small ? 11 : 22), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c: C.red}); else pen.text(g, t2, px + r + (small ? 5 : 10), py, small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c: RAYT});
    });
    pen.line(g, [[ox, oy - A], [ox, oy + A]], 'rgba(47,111,208,.28)', small ? 6 : 12); electron(g, ox, oy - A * ph, small ? 8 : 15);
    pen.text(g, small ? '전자' : '흔들리는 전자', ox - (small ? 26 : 0) + (small ? 0 : 0), small ? oy + (small ? 0 : 0) : oy + A + 36, small ? 13 : 16, {halo: 0, w: 600, c: PP});
  };
  /* ── 물을 옆에서 자른 모습 ── o.lobe 전자가 내는 빛의 세기, o.s 수평 빛, o.el 물속 전자들 */
  const cut = (g, m, f, o = {}) => {
    const {small, s, w} = m, a = o.a ?? s.a, n = o.n || idx(s), b = M.bend(a, n), {x, y, w: W, h: H} = f, ox = x + W * (o.fx || .5), oy = y + H * (o.fy || .56), L = min(W * .56, H * .56), la = min(L, (W * (o.fx || .5) - (small ? 14 : 34)) / max(.2, sin(a * RAD)), (oy - y - (small ? 20 : 36)) / max(.12, cos(a * RAD))), lr = min(L * 1.05, (W * (1 - (o.fx || .5)) - 10) / max(.2, sin(a * RAD)), (oy - y - 8) / max(.12, cos(a * RAD))), lb = (y + H - oy) * .93 / cos(b * RAD), T = TONE[s.n];
    const d1 = [-sin(a * RAD), -cos(a * RAD)], d2 = [sin(a * RAD), -cos(a * RAD)], d3 = [sin(b * RAD), cos(b * RAD)], at = (d, r) => [ox + d[0] * r, oy + d[1] * r], R = o.s ? M.Rs(a, n) : M.Rp(a, n), u = [cos(b * RAD), -sin(b * RAD)], z = small ? 1 : 1.9;
    card(g, x, y, W, H, small ? 8 : 12, '#f6fafd');
    g.save(); g.beginPath(); g.roundRect(x, y, W, H, small ? 8 : 12); g.clip();
    const q = g.createLinearGradient(0, oy, 0, y + H); q.addColorStop(0, T[0]); q.addColorStop(1, T[1]); g.fillStyle = q; g.fillRect(x, oy, W, y + H - oy); pen.line(g, [[x, oy], [x + W, oy]], 'rgba(255,255,255,.95)', small ? 2 : 3.4);
    pen.line(g, [[ox, y + 4], [ox, y + H - 4]], 'rgba(110,125,140,.75)', small ? 1.2 : 1.6, [5, 5]);
    if (o.el) {
      /* 물속 전자들: 꺾인 빛에 수직으로 함께 흔들린다 */
      const st = small ? 27 : 52, t = still ? .2 : m.t * .7, wl = small ? 60 : 118;
      for (let j = 0; oy + (j + .5) * st < y + H; j++) for (let i = -9; i < 10; i++) { const X = ox + (i + (j % 2) * .5) * st, Y = oy + (j + .5) * st, p = ((X - ox) * d3[0] + (Y - oy) * d3[1]) / wl, k = sin((p - t) * TAU) * st * .24; if (X < x + 8 || X > x + W - 8) continue; pen.line(g, [[X - u[0] * st * .27, Y - u[1] * st * .27], [X + u[0] * st * .27, Y + u[1] * st * .27]], 'rgba(255,255,255,.65)', small ? 3 : 6); pen.dot(g, X + u[0] * k, Y + u[1] * k, small ? 3.4 : 6.2, ELE); }
    }
    if (o.lobe) {
      const Rl = L * (o.big || .62), p = [], e = Rl; for (let i = 0; i <= 90; i++) { const t = i / 90 * TAU, v = [cos(t), sin(t)], c = v[0] * u[0] + v[1] * u[1]; const r = o.s ? Rl * .8 : e * (1 - c * c); p.push([ox + v[0] * r, oy + v[1] * r]); }
      pen.area(g, p, 'rgba(240,176,30,.3)'); pen.line(g, p, 'rgba(200,140,10,.8)', small ? 1.4 : 2.2);
      if (!o.s) pen.line(g, [at(u, -Rl * 1.02), at(u, Rl * 1.02)], 'rgba(35,96,196,.55)', small ? 1.3 : 2, [5, 4]);
    }
    const wd = small ? 3 : 5.4;
    if (o.wave) {
      const P = (X, Y) => [ox + X, oy - Y], t = still ? .3 : m.t * 1.4, wl = small ? 24 : 48, A = small ? 7 : 14;
      const rb = (d, l, am, dir, wl) => { const N = 120, B = [], Q = []; for (let i = 0; i <= N; i++) { const r = mix(small ? 4 : 8, l, i / N), f = am * sin((dir * r / wl - t) * TAU), c = at(d, r); B.push(c); Q.push([c[0] - d[1] * f, c[1] + d[0] * f]); } pen.line(g, [B[0], B[N]], 'rgba(227,165,18,.55)', small ? 1.4 : 2.4); pen.line(g, Q, PP, small ? 2 : 3.6); };
      rb(d1, la, A, -1, wl); rb(d3, lb, A, 1, wl / n); rb(d2, lr, A * 2 * sqrt(R), 1, wl);
    } else {
      pen.line(g, [at(d1, la), [ox, oy]], RAY, wd); pen.line(g, [[ox, oy], at(d3, lb)], RAY, wd);
      if (R > 5e-4) { const e = at(d2, lr); pen.arrow(g, ox, oy, e[0], e[1], RAY, max(small ? 1.4 : 2.2, min(small ? 5 : 9, (small ? 14 : 26) * sqrt(R)))); } else pen.line(g, [[ox, oy], at(d2, lr)], '#a9b4be', small ? 1.6 : 2.4, [4, 6]);
      const k = at(d1, la * .62), v = small ? 9 : 18; if (o.s) { pen.dot(g, k[0], k[1], small ? 5 : 9, '#fff'); ring(g, k[0], k[1], small ? 5 : 9, SP, small ? 1.6 : 2.6); pen.dot(g, k[0], k[1], small ? 1.8 : 3.2, SP); } else both(g, k[0], k[1], -d1[1] * v, d1[0] * v, PP, small ? 2 : 3.6);
    }
    if (o.lobe) { const v = L * .2; if (o.s) { pen.dot(g, ox, oy, small ? 8 : 15, '#fff'); ring(g, ox, oy, small ? 8 : 15, SP, small ? 2 : 3.4); pen.dot(g, ox, oy, small ? 3 : 5.4, SP); } else { both(g, ox, oy, u[0] * v, u[1] * v, PP, small ? 2.4 : 4.4); electron(g, ox + u[0] * v * .5 * (still ? 0 : sin(m.t * 5)), oy + u[1] * v * .5 * (still ? 0 : sin(m.t * 5)), small ? 5.5 : 10); } }
    const e = at(d1, la); lampAt(g, e[0], e[1], atan2(-d1[1], -d1[0]), small ? .42 : .8);
    g.restore();
    /* 각 */
    const arc = (r, t0, t1, c, wd) => ring(g, ox, oy, r, c, wd, t0, t1), tag = (d, r, t, c) => { const p = at(d, r); pen.chip(g, t, p[0], p[1], small ? 13 : 16, {c, W: w}); };
    if (o.ang !== 0 && a > 8) { const r = small ? 24 : 46; arc(r, -PI / 2 - a * RAD, -PI / 2, ANG, small ? 2 : 3); tag([-sin(a / 2 * RAD), -cos(a / 2 * RAD)], r * (a < 26 ? 2.5 : 1.75), `${num(a)}°`, ANG); }
    if (o.bend) { const r = small ? 28 : 54; arc(r, PI / 2 - b * RAD, PI / 2, BND, small ? 2 : 3); tag([sin(b / 2 * RAD), cos(b / 2 * RAD)], r * 1.62, `${num(b)}°`, BND); }
    const gp = M.gap(a, n);
    if (o.gap) {
      const r = small ? 20 : 38, sq = abs(gp - 90) < .75;
      if (sq) pen.line(g, [at(d2, r * .8), [ox + (d2[0] + d3[0]) * r * .8, oy + (d2[1] + d3[1]) * r * .8], at(d3, r * .8)], C.red, small ? 2.2 : 3.6); else arc(r, -PI / 2 + a * RAD, PI / 2 - b * RAD, GAP, small ? 2.2 : 3.6);
      const md = (a - b) / 2 * RAD, dm = [cos((-90 + a + 90 - b) / 2 * RAD), sin((-90 + a + 90 - b) / 2 * RAD)]; tag(dm, r + (small ? 34 : 56), o.gap === 2 ? '?' : sq ? '직각' : `${num(gp)}°`, sq ? C.red : GAPT);
    }
    return {ox, oy, at, d1, d2, d3, la, lr, R, gp};
  };
  const whole = m => { const f = frame(m); return {x: f.x0, y: f.top, w: f.W, h: f.H}; };
  const inWater = (g, w, h, m) => {
    const {small, fs} = m, f = whole(m), q = cut(g, m, f, {el: 1, wave: 1}); pen.chip(g, small ? '튕긴 빛 (2배로)' : '전자들이 다시 낸 빛 (2배로 그림)', small ? w - 8 : f.x + f.w - 16, f.y + (small ? 16 : 30), small ? 13 : fs, {al: 'right', c: RAYT, W: w});
    pen.chip(g, small ? '함께 흔들리는 전자' : '꺾인 빛에 수직으로 흔들리는 물속 전자들', f.x + (small ? 6 : 16), f.y + f.h - (small ? 16 : 28), small ? 13 : fs, {al: 'left', c: PP, W: w});
  };
  const square = (g, w, h, m) => {
    const {small, ui, s, fs} = m, f = whole(m), q = cut(g, m, f, {lobe: 1, gap: ui.hide ? 2 : 1, bend: ui.free && !small, big: .78});
    if (!ui.hide) pen.chip(g, q.R < 5e-4 ? (small ? '튕기는 빛 없음' : '튕길 빛이 없어요') : `${p1(q.R * 100)}% 튕겨요`, w - (small ? 10 : 44), f.y + (small ? 16 : 30), small ? 13 : fs, {al: 'right', c: q.R < 5e-4 ? C.red : RAYT, W: w});
    if (!small) pen.text(g, '노란 무늬: 전자가 쪽마다 내는 빛의 세기', f.x + 18, f.y + f.h - 22, 15, {al: 'left', c: C.ink, halo: 4});
    else pen.text(g, '노란 무늬: 전자가 내는 빛', f.x + 9, f.y + f.h - 13, 13, {al: 'left', c: C.ink, halo: 4});
    if (ui.k) { const p = lampPos2(m); pen.knob(g, p.x, p.y, ANG, atan2(sin(s.a * RAD), cos(s.a * RAD)), m.hot === 'a' || m.hold === 'a', small ? 11 : 14); }
  };
  const lampPos2 = m => { const f = whole(m), {small} = m, a = m.s.a * RAD, ox = f.x + f.w * .5, oy = f.y + f.h * .56, L = min(f.w * .56, f.h * .56), la = min(L, (f.w * .5 - (small ? 14 : 34)) / max(.2, sin(a)), (oy - f.y - (small ? 20 : 36)) / max(.12, cos(a))); return {ox, oy, x: ox - sin(a) * la, y: oy - cos(a) * la}; };
  const compare = (g, w, h, m) => {
    const {small, fs} = m, f = frame(m), gap = small ? 6 : 14, cw = (f.W - gap) / 2;
    [[0, PP, small ? '위아래 빛' : '위아래로 흔들리는 전자'], [1, SP, small ? '수평 빛' : '수평으로 흔들리는 전자']].forEach(([sp, c, t], i) => {
      const x = f.x0 + i * (cw + gap), q = cut(g, m, {x, y: f.top, w: cw, h: f.H}, {lobe: 1, s: sp, big: .72, ang: 0, fx: .46});
      pen.text(g, t, x + (small ? 8 : 16), f.top + (small ? 13 : 24), small ? 13.5 : 17, {al: 'left', w: 600, c});
      pen.chip(g, i ? '7.7% 튕겨요' : '0%', x + cw - (small ? 6 : 14), f.top + f.H * (small ? .3 : .3) - (small ? 14 : 34), small ? 13 : fs, {al: 'right', c: i ? SP : C.red, W: w});
      pen.text(g, small ? (i ? '모든 쪽으로 고르게' : '흔들리는 쪽은 0') : i ? '앞뒤로 흔들려 보이는 쪽마다 고르게' : '흔들리는 쪽으로는 0', x + cw / 2, f.top + f.H - (small ? 13 : 24), small ? 13 : 15, {halo: 4, w: 600});
    });
  };
  /* 직각 삼각형으로 각 찾기 */
  const triangle = (g, w, h, m) => {
    const {small, fs} = m, f = frame(m), gap = small ? 6 : 14, cw = f.W * (small ? .5 : .52);
    cut(g, m, {x: f.x0, y: f.top, w: cw, h: f.H}, {bend: 1, gap: 1, fx: .52, a: M.brewster(1.33)});
    const x = f.x0 + cw + gap, W = f.x1 - x, H = f.H, u = min((H - (small ? 40 : 92)) / 2.42, (W - (small ? 60 : 130)) / 1), X = x + (small ? 14 : 44), Y = f.top + H - (small ? 24 : 48); card(g, x, f.top, W, H);
    pen.text(g, small ? 'tan θ = n' : '옆으로 1, 위로 굴절률만큼', x + (small ? 9 : 18), f.top + (small ? 14 : 25), small ? 13.5 : 16, {al: 'left', halo: 0, w: 600, c: C.soft});
    [[2.42, '#6d86c9', '다이아몬드'], [1.5, '#4b8f78', '유리'], [1.33, '#2b7f96', '물']].forEach(([n, c, t], i) => {
      const on = still || m.t > .4 + (2 - i) * .7; if (!on) return;
      pen.area(g, [[X, Y], [X + u, Y], [X + u, Y - u * n]], ['rgba(109,134,201,.13)', 'rgba(75,143,120,.16)', 'rgba(43,127,150,.26)'][i]); pen.line(g, [[X, Y], [X + u, Y - u * n]], c, small ? 2.2 : 4);
      pen.text(g, small ? `${n}` : `${t} ${n}`, X + u + (small ? 5 : 10), Y - u * n + (i === 1 ? -(small ? 5 : 8) : i === 2 ? (small ? 8 : 10) : small ? 6 : 8), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c});
      pen.text(g, `${num(M.brewster(n))}°`, X + u * (.42 + .0 * i) - (small ? 12 : 22) * (i === 0 ? 1.5 : i === 1 ? 1.4 : -.3), Y - u * n * (.42) - (i === 2 ? -(small ? 13 : 22) : small ? 6 : 10), small ? 13 : 17, {w: 600, c, halo: 4});
    });
    pen.line(g, [[X, Y], [X + u, Y], [X + u, Y - u * 2.42]], '#8b97a2', small ? 1.6 : 2.4); pen.text(g, '1', X + u / 2, Y + (small ? 12 : 21), small ? 13.5 : 17, {halo: 0, w: 600, c: C.soft});
  };
  /* 굴절률을 모르는 유리 */
  const unknown = (g, w, h, m) => {
    const {small, ui, fs} = m, f = whole(m); const q = cut(g, m, f, {gap: 1, n: 1.732}); pen.chip(g, ui.ans ? '굴절률 1.73' : '굴절률 ?', f.x + f.w * .2, f.y + f.h * .8, small ? 14 : 19, {c: MAT, W: w}); pen.chip(g, small ? '튕기는 빛 없음' : '위아래 빛이 튕기지 않아요', w - (small ? 10 : 44), f.y + (small ? 16 : 30), small ? 13 : fs, {al: 'right', c: C.red, W: w});
  };
  /* 양 끝 창을 기울인 기체 레이저 */
  const laser = (g, w, h, m) => {
    const {small, ui, fs} = m, {x0, top, H, W} = frame(m), cy = top + H * .43, z = small ? .5 : 1, x1 = x0 + W, a = x0 + W * .2, b = x0 + W * .74, r = 34 * z, k = r / tan((90 - 56.3) * RAD), t = still ? .3 : m.t;
    card(g, x0, top, W, H);
    const tube = [[a - k * .0, cy - r], [b + k * 0 + r * 1.5, cy - r], [b, cy + r], [a + -r * 1.5, cy + r]];
    const gl = g.createLinearGradient(0, cy - r, 0, cy + r); gl.addColorStop(0, 'rgba(255,214,206,.9)'); gl.addColorStop(.5, 'rgba(255,146,126,.95)'); gl.addColorStop(1, 'rgba(255,214,206,.9)'); pen.area(g, tube, gl); pen.line(g, [...tube, tube[0]], '#9db3bd', small ? 2 : 3.4);
    for (const [p, q] of [[tube[0], tube[3]], [tube[1], tube[2]]]) { pen.line(g, [p, q], '#4f9d8a', small ? 4 : 8); }
    pen.box(g, a + 40 * z, cy - r - 16 * z, 26 * z, 16 * z, 3, '#76838f'); pen.box(g, b - 60 * z, cy - r - 16 * z, 26 * z, 16 * z, 3, '#76838f');
    /* 거울 */
    const ml = x0 + (small ? 14 : 34), mr = x1 - W * (small ? .14 : .13); pen.box(g, ml - 8 * z, cy - 40 * z, 14 * z, 80 * z, 4 * z, '#5b6a78'); pen.box(g, mr - 6 * z, cy - 40 * z, 12 * z, 80 * z, 4 * z, '#8fa0ae');
    pen.line(g, [[ml + 6 * z, cy], [mr - 6 * z, cy]], 'rgba(214,48,40,.75)', small ? 3 : 6); pen.line(g, [[mr + 6 * z, cy], [x1 - 4, cy]], 'rgba(214,48,40,.6)', small ? 2.4 : 4.6);
    const e = [[ml + (tube[3][0] - ml) * .62, 0], [(b + r * 1.5 + mr) / 2, 0], [(mr + x1) / 2 + 3, 1]];
    for (const [X, out] of e) { both(g, X, cy, 0, -(small ? 11 : 24), PP, small ? 2.2 : 4.2); if (!ui.ans) both(g, X + (small ? 0 : 0), cy, small ? 11 : 22, 0, SP, small ? 2 : 3.6); }
    pen.text(g, '거울', ml + (small ? 6 : 4), cy + 58 * z, small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, '거울', mr, cy + 58 * z, small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, small ? '기체' : '빛을 키우는 기체', (a + b) / 2, cy + (small ? 0 : -0) + (small ? 30 : 58), small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, '기운 창', tube[0][0] + (small ? 4 : 4), cy - r - (small ? 16 : 26), small ? 13 : 16, {halo: 0, w: 600, c: '#3b7f6e'});
    /* 유리 면을 지난 횟수와 남은 빛 */
    const y = top + H * (small ? .73 : .72), bw = W * (small ? .3 : .34), Q = [['위아래 빛', PP, 1], ['수평 빛', SP, M.Rs(M.brewster(1.5), 1.5)]];
    Q.forEach(([n, c, R], i) => { const X = x0 + W * (i ? .54 : .06), v = i ? (1 - R) ** 10 : 1; pen.text(g, n, X, y, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c}); pen.box(g, X, y + (small ? 11 : 18), bw, small ? 12 : 20, 3, '#e6ebf0'); if (ui.ans) { const q = still ? 1 : ease((t - .3) / 2); pen.box(g, X, y + (small ? 11 : 18), bw * mix(1, v, q), small ? 12 : 20, 3, c); pen.text(g, `${num(100 * mix(1, v, q))}%`, X + bw + (small ? 4 : 10), y + (small ? 17 : 28), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c}); } else pen.text(g, '?', X + bw / 2, y + (small ? 17 : 28), small ? 14 : 18, {halo: 0, w: 600, c: C.soft}); });
    pen.text(g, small ? '유리 면을 10번 지난 뒤' : '유리 면을 열 번 지난 뒤에 남은 빛', x0 + W / 2, top + H - (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
  };

  const Bd = s => M.bend(s.a, idx(s)), Gp = s => M.gap(s.a, idx(s));
  const why = {
    k: '까닭', nick: '53°인 까닭', s: {a: 30, n: 0}, b: {a: 30, n: 0}, act: 'a', cols: '1.1fr 1.05fr 1.15fr 1.1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '빛이 들어오는 각', u: '°', min: 0, max: 85, step: 1, x0: 0, c: ANG, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '빛이 튕기는 물질', opts: ['물', '유리', '다이아'], c: MAT},
      r: {at: [1, 1], n: '꺾인 각', u: '°', c: BND, tag: () => '', f: Bd, fmt: (v, s) => num(v, s.n === 2 ? 1 : 0), lo: () => 0, hi: () => 62, e: s => `sin ${tint(ANG, num(s.a) + '°')} ÷ ${idx(s)}`},
      g: {at: [2, .5], n: '두 광선 사이의 각', u: '°', c: GAP, t: GAPT, tag: () => '', f: Gp, fmt: (v, s) => num(v, s.n === 2 ? 1 : 0), lo: () => 0, hi: () => 190, e: s => `180° − ${tint(ANG, num(s.a) + '°')} − ${tint(BND, num(Bd(s), s.n === 2 ? 1 : 0) + '°')}`},
      P: {at: [3, .5], n: '위아래 빛이 튕기는 몫', u: '%', d: 1, fmt: v => p1(v), c: PP, tag: () => '', f: Rp, lo: () => 0, hi: () => 30, e: s => (abs(Gp(s) - 90) < .75 ? (s.n === 2 ? '거의 직각이라 0이에요' : '직각이라 0이에요') : '직각이 아니면 조금 튕겨요')},
    },
    l: [['a', 'g', '들어온 만큼 튕겨요'], ['a', 'r'], ['n', 'r'], ['r', 'g'], ['g', 'P', '90°에서 0']],
    enter(m) {},
    tick(m) {
      const {ui, s} = m;
      if (ui.sway && !m.tw) { const t = m.t, a = still ? 53 : t < 3.4 ? mix(20, 53, ease(t / 3.2)) : t < 6 ? 53 : t < 8.6 ? mix(53, 75, ease((t - 6) / 2.2)) : mix(75, 53, ease((t - 9.4) / 2)); if (abs(a - s.a) > 1e-6) { s.a = a; m.dirty = true; } }
    },
    steps: [
      {
        k: '예상', h: '전자가 위아래로 흔들리면<br>빛이 안 나가는 쪽은?', p: '빛은 흔들리는 전자에서 나와요. 방송국 안테나 속 전자도 이렇게 위아래로 흔들리지요. 빛이 전혀 나가지 않는 쪽이 있을까요?',
        s: {a: 30, n: 0}, show: [], fix: 1, lit: [], ui: {dip: 1}, ask: ['위쪽과 아래쪽', '왼쪽과 오른쪽', '그런 쪽은 없다'],
        a: {h: '흔들리는 쪽으로는<br>빛이 나가지 않아요', show: [], ui: {dip: 1, wave: 1}, p: ['맞아요. 옆으로 가장 세게 나가고, 위와 아래로는 전혀 나가지 않아요.', '거꾸로예요. 옆으로 가장 세게 나가고, 위와 아래로는 전혀 나가지 않아요.', '모든 쪽으로 퍼질 것 같지요. 그런데 위와 아래로는 전혀 나가지 않아요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '옆모습', h: '끝에서 보면 전자가<br>흔들리지 않아요', p: '빛은 가는 방향에 수직으로 흔들리는 물결이에요. 그래서 옆으로 흔들려 보이는 만큼만 빛이 와요. 위쪽 끝에서 보면 전자는 제자리에 있는 점이라 보낼 흔들림이 없어요.',
        s: {a: 30, n: 0}, show: [], lit: [], fix: 1, ui: {seen: 1},
      },
      {
        k: '물속', h: '튕긴 빛은 물속 전자들이<br>다시 내는 빛이에요', p: '들어온 빛이 물속 전자들을 흔들어요. 전자는 꺾인 빛에 수직으로 흔들리며 빛을 다시 내고, 그 가운데 물 밖으로 나온 것이 튕긴 빛이에요.',
        s: {a: 30, n: 0}, show: ['r'], lit: ['a', 'n', 'r'], fix: 1, ui: {water: 1},
      },
      {
        k: '직각', h: '두 광선이 직각이 되면<br>튕길 빛이 없어요', p: '파란 점선은 전자가 흔들리는 쪽이에요. 튕기는 쪽이 이 점선과 겹치면 전자가 그쪽으로는 빛을 내지 못해요. 바로 튕긴 광선과 꺾인 광선이 직각일 때예요.',
        s: {a: 20, n: 0}, show: ['r', 'g', 'P'], lit: ['g', 'P'], fix: 1, ui: {sq: 1, sway: 1},
      },
      {
        k: '수평', h: '수평으로 흔들리는 전자는<br>언제나 빛을 보내요', p: '수평 빛은 전자를 앞뒤로 흔들어요. 튕기는 쪽은 어느 각에서나 그 흔들림에 수직이라 빛이 끊기지 않아요. 그래서 53°에서는 수평 빛만 남아요.',
        s: {a: 53, n: 0}, show: ['r', 'g', 'P'], lit: [], fix: 1, ui: {cmp: 1},
      },
      {
        k: '합치기', h: '직각이라는 조건이<br>각을 정해요', p: '꺾인 각이 90° − θ가 되면 sin(90° − θ)는 cos θ예요. 굴절 법칙 sin θ = n sin(90° − θ)에 넣으면 tan θ = n이지요. 물은 tan 53° = 1.33이에요.',
        s: {a: 53, n: 0}, fix: 1, ui: {tri: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(Gp(s) - 90) < .75 ? '두 광선이 직각이에요.<br>위아래 빛이 안 튕겨요' : `두 광선 사이가 ${num(Gp(s))}°면<br>${p1(Rp(s))}% 튕겨요`), p: '빛을 끌어 두 광선이 직각이 되는 각을 찾아보세요. 물질을 바꾸면 그 각도 달라져요. <b>tan θ = n₂/n₁</b>',
        s: {a: 40, n: 1}, b: {a: 40, n: 1}, ui: {sq: 1, free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60°로 비췄더니 위아래 빛이<br>안 튕겼어요. 굴절률은?', p: '이름을 모르는 유리예요. tan 60° ≈ 1.73, sin 60° ≈ 0.87, 1 ÷ cos 60° = 2예요.',
            s: {a: 60, n: 1}, b: {a: 60, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {unk: 1}, after: {ans: 1}, ask: ['0.87', '1.73', '2.00'], ok: 1,
            yes: '맞았어요. 1.73이에요', yp: '위아래 빛이 튕기지 않는 각이 브루스터 각이에요. tan 60° = 1.73이 곧 굴절률이지요. 이렇게 하면 불투명한 물질의 굴절률도 빛을 튕겨서 잴 수 있어요.',
            why: ['sin 60°의 값이에요. 굴절률이 1보다 작으면 빛이 유리 속에서 더 빨라져요.', '', '1 ÷ cos 60°의 값이에요. 두 광선이 직각일 때의 식을 떠올려 보세요.'],
          },
          {
            h: '다이아몬드에서 두 광선이<br>직각이 되게 비추세요', p: '다이아몬드의 굴절률은 2.42예요. 물이나 유리보다 클까요, 작을까요? 빛을 끌거나 막대로 맞추세요.',
            s: {a: 40, n: 2}, b: {a: 40, n: 2}, show: ['r'], fix: ['n'], ui: {sq: 1, k: 1, hide: 1}, btn: '확인', after: {hide: 0, k: 0}, ok: m => abs(Gp(m.s) - 90) < 1,
            yes: '맞았어요. 67.5°쯤이에요', yp: 'tan θ = 2.42를 만족하는 각이에요. 이때 꺾인 각은 22.5°라서 180° − 67.5° − 22.5° = 90°가 돼요. 빛을 많이 꺾는 물질이라 물이나 유리보다 커요.',
            no: ({s}) => `두 광선 사이가 ${num(Gp(s), 1)}°예요. ${Gp(s) > 90 ? '더 비스듬히' : '조금 더 곧게'} 비추면 90°에 가까워져요.`,
          },
          {
            h: '레이저의 창을 56° 기울이면<br>어떤 빛이 살아남을까요?', p: '거울 사이를 오가는 빛은 유리창을 수없이 지나요. 유리의 브루스터 각은 56°예요.',
            s: {a: 56, n: 1}, b: {a: 56, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {las: 1}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['위아래로 흔들리는 빛', '수평으로 흔들리는 빛', '둘이 똑같이 남는다'], ok: 0,
            yes: '맞았어요. 위아래 빛만 남아요', yp: '위아래 빛은 튕겨서 잃는 몫이 없어요. 수평 빛은 유리 면을 지날 때마다 약 15%를 잃어서 열 번이면 20%만 남아요. 그래서 이런 레이저에서는 편광이 나와요.',
            why: ['', '수평 빛은 이 각에서도 15%쯤 튕겨 나가요. 수없이 지나면 어떻게 될까요?', '브루스터 각에서는 두 빛이 튕기는 몫이 서로 달라요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const p = lampPos2(m); return [{id: 'a', x: p.x, y: p.y, r: 40}]; },
    pull(m, id, x, y) { const p = lampPos2(m); m.set({a: clamp(round(atan2(p.ox - x, p.oy - y) / RAD), 0, 85)}, 'a'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.dip) dipole(g, w, h, m); else if (ui.seen) seen(g, w, h, m); else if (ui.water) inWater(g, w, h, m); else if (ui.cmp) compare(g, w, h, m); else if (ui.tri) triangle(g, w, h, m); else if (ui.unk) unknown(g, w, h, m); else if (ui.las) laser(g, w, h, m); else square(g, w, h, m);
    },
  };
  Flow.add('G3-08', {parts: [lakePart, why]});
})();
