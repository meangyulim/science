/* X31-01 자유 에너지: ① 얼음과 물(방의 엔트로피와 물의 엔트로피, G 의 두 직선, 과냉각, 소금) ② 온도가 일정한 방에서 기체가 하는 일(F 가 준 만큼이 한계).
   녹는열은 온도에 따라 변하지 않는다고 본다. 분자의 크기와 빠르기는 보기 좋게 바꿨다. 계산은 X31-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X31_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, exp} = Math;
  const HOT = C.orange, HOTT = C.orangeT, ROOM = '#b5532a', WAT = C.blue, ICE = '#4b9fce', ICET = '#22789f', GG = C.plum, SALT = '#7a6448', GREY = '#8b97a2', WORK = C.green, LOSS = C.red, NUM = '#5d6b78', BG = '250,249,248';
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
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), 0, 0, 7); g.fillStyle = c; g.fill(); };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 14), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const deg = (v, d = 0) => `${trim(v, d)} ℃`, sgn = v => (v > 0 ? '+' : '') + num(v);

  /* ══ 1. 얼음과 물 ══ */
  const air = t => blend('#d3e4f6', '#fbe3d3', (t + 20) / 40);
  const room = (g, w, h, m, t, yf) => {
    const {small} = m; pen.fade(g, 0, 0, w, h, air(t), '#fbf9f6');
    if (yf) { pen.fade(g, 0, yf, w, h - yf, '#d9bd98', '#c8a67e'); g.fillStyle = '#ecd9bd'; g.fillRect(0, yf, w, small ? 3 : 6); }
  };
  const thermo = (g, x, yb, H, t, k, lo = -25, hi = 25) => {
    pen.box(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#fff'); frame(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#9fb0bd', 1.3);
    const u = clamp((t - lo) / (hi - lo), .05, 1); pen.box(g, x - 2.6 * k, yb - H * u, 5.2 * k, H * u, 2, '#d23f31'); pen.dot(g, x, yb, 8.5 * k, '#fff'); pen.dot(g, x, yb, 7.5 * k, '#d23f31');
  };
  /* 얼음의 자리(빈틈이 많은 육각형)와 물의 자리. 같은 분자 수라서 물이 8% 쯤 낮다 */
  const LAT = {};
  const lattice = (w, h, a) => {
    const k = [round(w), round(h), a].join(); if (LAT[k]) return LAT[k];
    const q = a * sqrt(3), P = [], B = [], W = [];
    for (let r = 0, y = a * .55; y < h - a * .3; r++, y += 1.5 * a) for (let i = 0; i < w / q + 1; i++) for (const [X, Y] of [[q * (i + (r % 2) / 2) + a * .5, y], [q * (i + .5 + (r % 2) / 2) + a * .5, y + a / 2]]) if (X < w - a * .35 && Y < h - a * .3) P.push([X, Y]);
    P.sort((u, v) => u[1] - v[1] || u[0] - v[0]);
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < a * 1.08) B.push([i, j]);
    const n = P.length, h2 = h * .92, rows = max(1, round(sqrt(n * h2 / w))), per = Math.ceil(n / rows);
    for (let i = 0; i < n; i++) { const r = floor(i / per), c = i % per, e = min(per, n - r * per); W.push([(c + .5 + (rnd(i, 1) - .5) * .7) * w / e, h - h2 + (r + .5 + (rnd(i, 2) - .5) * .7) * h2 / rows]); }
    return LAT[k] = {P, B, W};
  };
  const mol = (g, x, y, r, a) => { for (const e of [-.92, .92]) { const X = x + cos(a + e) * r * .95, Y = y + sin(a + e) * r * .95; pen.dot(g, X, Y, r * .56, '#7f9cb8'); pen.dot(g, X, Y, r * .44, '#fff'); } pen.dot(g, x, y, r, '#3f7fc9'); pen.dot(g, x - r * .3, y - r * .34, r * .3, 'rgba(255,255,255,.75)'); };
  /* 분자가 보이는 그릇. f 는 언 몫(위에서 아래로 언다) */
  const cell = (g, x, y, w, h, f, m, a, sp = 1) => {
    const {small} = m, t = still ? 1 : m.t, L = lattice(w, h, a), ys = y + h * mix(.08, 0, f), yf = y + h * f, r = a * .3;
    pen.box(g, x, y - a, w, h + a, 4, 'rgba(255,255,255,.55)'); pen.fade(g, x, ys, w, y + h - ys, '#bfe0f7', '#93c5ec');
    if (f > .002) { g.save(); g.beginPath(); g.rect(x, ys, w, max(0, yf - ys)); g.clip(); pen.fade(g, x, y, w, h, '#eef8fe', '#dff0fb'); g.restore(); if (f < .998) pen.line(g, [[x, yf], [x + w, yf]], '#fff', small ? 2 : 3); }
    const K = L.P.map(p => ease((f * 1.16 - p[1] / h) / .16)), Q = L.P.map((p, i) => { const k = K[i], d = a * .5 * sp, wx = L.W[i][0] + d * sin(t * (1 + rnd(i, 3)) + i * 2.1) , wy = L.W[i][1] + d * sin(t * (1 + rnd(i, 4)) + i * 3.7), v = a * .035; return [x + clamp(mix(wx, p[0], k), r, w - r) + k * v * sin(t * 13 + i), y + clamp(mix(max(wy, h * .08 + r), p[1], k), r, h - r) + k * v * sin(t * 12 + i * 1.7)]; });
    for (const [i, j] of L.B) { const k = min(K[i], K[j]); if (k > .5) pen.line(g, [Q[i], Q[j]], `rgba(92,150,196,${.75 * (k - .5) * 2})`, small ? 1.2 : 2.2); }
    Q.forEach((p, i) => mol(g, p[0], p[1], r, K[i] > .99 ? i * 2.1 : i * 2.1 + (1 - K[i]) * t * (rnd(i, 5) - .5) * 3));
    frame(g, x, y - a, w, h + a, 4, '#8fabc0', small ? 2 : 3.4);
  };
  /* 나가거나(d = 1) 들어오는(d = −1) 열 */
  const heat = (g, x, y, w, h, k, d, m, reach) => {
    if (k < .02) return; const t = still ? .35 : m.t, n = m.small ? 12 : 18, r = m.small ? 2.6 : 4.6;
    for (let i = 0; i < n; i++) { const a = PI * (1.02 + 1.96 * (i + .5) / n), q = (t * .55 + rnd(i, 7)) % 1, u = d > 0 ? q : 1 - q, X0 = x + w / 2 + w * .5 * clamp(cos(a) * 1.35, -1, 1), Y0 = y + h / 2 + h * .5 * clamp(sin(a) * 1.35, -1, .8); pen.dot(g, X0 + cos(a) * reach * u, Y0 + sin(a) * reach * u, r, `rgba(232,110,30,${.9 * k * sin(PI * clamp(q * 1.1, 0, 1))})`); }
  };
  /* 엔트로피 장부: 물은 아래로, 방은 위로 */
  const ledger = (g, m, R, o) => {
    const {small} = m, px = small ? 13 : 16; card(g, R.x, R.y, R.w, R.h); pen.text(g, small ? '엔트로피 (J/K)' : '엔트로피의 변화 (J/K)', R.x + (small ? 8 : 18), R.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: C.soft});
    const z = R.y + R.h * .55, k = R.h * .32 / 1300, bw = R.w * (small ? .2 : .17), cx = i => R.x + R.w * [.2, .5, .8][i];
    pen.line(g, [[R.x + 8, z], [R.x + R.w - 8, z]], '#8b97a2', 1.6);
    const bar = (i, v, c, nm, tc, u) => { const H = v * k * u; pen.box(g, cx(i) - bw / 2, min(z, z - H), bw, abs(H), 3, c); pen.text(g, nm, cx(i), v > 0 ? z + (small ? 12 : 20) : z - (small ? 12 : 20), px, {halo: 0, w: 600, c: tc}); if (u > .97) pen.text(g, sgn(v), cx(i), z - H + (v > 0 ? -1 : 1) * (small ? 11 : 18), small ? 15 : 21, {halo: 0, w: 600, c: tc}); };
    bar(0, -o.wat, '#8fb6e6', '물', WAT, o.u);
    if (o.hide) { pen.text(g, '방', cx(1), z + (small ? 12 : 20), px, {halo: 0, w: 600, c: ROOM}); pen.text(g, '?', cx(1), z - R.h * .16, small ? 24 : 40, {halo: 0, w: 600, c: ROOM}); return; }
    bar(1, o.room, '#eeb08c', '방', ROOM, o.u); const d = o.room - o.wat, a = ease((o.u - .85) / .15);
    if (a > 0) { g.save(); g.globalAlpha = a; pen.box(g, cx(2) - bw / 2, z - max(d * k, small ? 2 : 3), bw, max(d * k, small ? 2 : 3), 1, GG); pen.text(g, '더하면', cx(2), z + (small ? 12 : 20), px, {halo: 0, w: 600, c: GG}); pen.text(g, sgn(d), cx(2), z - (small ? 17 : 28), small ? 18 : 28, {halo: 0, w: 600, c: GG}); g.restore(); }
  };
  const FZ = [[0, 0], [1, 0], [4.2, 1], [7.4, 1], [8.2, 0]];
  const freeze = (g, w, h, m, on) => {
    const {small, s} = m, Z = zone(m), yf = Z.y1 - (small ? 20 : 34), bw = Z.W * (small ? .36 : .37), bh = Z.H * (small ? .56 : .55), x = Z.x0 + Z.W * (small ? .05 : .055), y = yf - bh, f = still ? 1 : key(m.t, FZ), q = m.t % 8.2, act = still ? 1 : q > 1 && q < 4.3 ? 1 : 0;
    room(g, w, h, m, s.t, yf); heat(g, x, y, bw, bh, act, 1, m, small ? 26 : 70); cell(g, x, y, bw, bh, f, m, small ? 15 : 25);
    pen.chip(g, `방 ${deg(s.t)}`, x + bw / 2, Z.y0 + (small ? 13 : 24), small ? 13 : 17, {c: ROOM, W: w}); thermo(g, x + bw + (small ? 13 : 28), yf - (small ? 16 : 30), bh * .7, s.t, small ? .7 : 1);
    const X = x + bw + (small ? 27 : 62); ledger(g, m, {x: X, y: Z.y0, w: Z.x1 - X, h: yf - Z.y0 - (small ? 6 : 14)}, {wat: M.water(0), room: M.room(s.t), u: f, hide: !on});
    pen.text(g, small ? '334 kJ이 나가요' : '얼면서 열 334 kJ이 방으로 나가요', x + bw / 2, yf + (small ? 12 : 21), small ? 13 : 16, {halo: 0, w: 600, c: '#6d3a12'}); veil(g, m.A.x0, h);
  };
  /* 저울: 방이 얻는 몫과 물이 잃는 몫 */
  const SW = [[0, -10], [1.5, -10], [3, 0], [4.4, 0], [5.9, 10], [8, 10], [9.8, -10]];
  const scale = (g, w, h, m) => {
    const {small} = m, Z = zone(m), t = still ? -10 : key(m.t, SW), net = M.net(t, 0), yf = Z.y1 - (small ? 20 : 34), W = Z.W * (small ? .62 : .64), cx = Z.x0 + W * .5, top = Z.y0 + Z.H * (small ? .24 : .24), B = W * .31, an = -net / 50 * .2, bs = small ? 54 : 96;
    room(g, w, h, m, t, yf);
    /* 받침과 막대 */
    pen.area(g, [[cx - W * .1, yf], [cx + W * .1, yf], [cx + W * .03, yf - Z.H * .05], [cx - W * .03, yf - Z.H * .05]], '#7c6a58'); pen.line(g, [[cx, yf - 4], [cx, top]], '#8d7a67', small ? 5 : 9);
    const E = [-1, 1].map(d => [cx + d * B * cos(an), top + d * B * sin(an)]); pen.line(g, E, '#6d5a48', small ? 5 : 9); pen.dot(g, cx, top, small ? 6 : 11, '#4c3f33'); pen.dot(g, cx, top, small ? 2.4 : 4.4, '#e7d9c4');
    [[M.room(t), small ? '방 얻음' : '방이 얻는', '#eeb08c', '#7a3512'], [M.water(0), small ? '물 잃음' : '물이 잃는', '#8fb6e6', '#173f80']].forEach(([v, nm, c, tc], i) => {
      const [X, Y] = E[i], py = Y + Z.H * (small ? .5 : .47), hw = bs * .74, z = bs * v / 1223; for (const e of [-1, 1]) pen.line(g, [[X, Y], [X + e * hw, py]], '#a08f7e', small ? 1.2 : 2); pen.box(g, X - hw - 3, py, hw * 2 + 6, small ? 4 : 7, 3, '#8d7a67');
      pen.box(g, X - z / 2, py - z, z, z, small ? 5 : 9, c); pen.text(g, nm, X, py - z * .68, small ? 13 : 17, {halo: 0, w: 600, c: tc}); pen.text(g, num(v), X, py - z * .3, small ? 17 : 27, {halo: 0, w: 600, c: tc});
    });
    pen.text(g, small ? '(J/K) 기울기는 크게' : 'J/K, 저울의 기울기는 크게 그렸어요', cx, yf + (small ? 12 : 21), small ? 13 : 15, {halo: 0, c: '#5b4024'});
    /* 그 온도에 둔 물 */
    const f = clamp(.5 + net / 60, 0, 1), x = Z.x0 + W + (small ? 12 : 36), bw = Z.x1 - x, bh = Z.H * (small ? .42 : .46); cell(g, x, yf - bh, bw, bh, f, m, small ? 15 : 25); if (abs(net) > 4) heat(g, x, yf - bh, bw, bh, clamp(abs(net) / 30, 0, 1), net > 0 ? 1 : -1, m, small ? 15 : 34);
    pen.chip(g, deg(t), x + bw / 2, Z.y0 + (small ? 13 : 24), small ? 15 : 21, {c: ROOM, W: w}); pen.chip(g, abs(net) < 3 ? '팽팽해요' : net > 0 ? '얼어요' : '녹아요', x + bw / 2, Z.y0 + (small ? 39 : 66), small ? 13 : 18, {c: abs(net) < 3 ? C.soft : net > 0 ? ICET : WAT, W: w}); veil(g, m.A.x0, h);
  };
  /* H 에서 TS 를 빼면 G. 얼음의 높이를 0 으로 */
  const column = (g, w, h, m) => {
    const {small} = m, Z = zone(m), t = still ? -10 : key(m.t, SW), TS = M.K(t) * M.SF / 1000, d = M.L - TS, px = small ? 13 : 16, W = Z.W * (small ? .5 : .5), top = Z.y0 + (small ? 30 : 54), base = Z.y1 - (small ? 34 : 62), k = (base - top) / M.L, x1 = Z.x0 + W * .18, x2 = Z.x0 + W * .56, cw = W * (small ? .2 : .19);
    room(g, w, h, m, t); card(g, Z.x0, Z.y0, W, Z.H);
    pen.line(g, [[Z.x0 + (small ? 6 : 14), base], [Z.x0 + W - (small ? 6 : 14), base]], ICE, small ? 3 : 5); pen.text(g, '얼음', x1 - (small ? 4 : 0), base + (small ? 14 : 24), px, {halo: 0, w: 600, c: ICET}); pen.text(g, '물', x2 - cw * .05, base + (small ? 14 : 24), px, {halo: 0, w: 600, c: WAT});
    /* H 는 올려 놓고 TS 는 끌어내린다 */
    pen.box(g, x2 - cw * .55, top, cw, base - top, [small ? 4 : 7, small ? 4 : 7, 0, 0], '#f3c6a2'); pen.text(g, 'H', x2 - cw * .05, mix(top, base, .42), small ? 16 : 24, {halo: 0, w: 600, c: HOTT}); pen.text(g, `${M.L}`, x2 - cw * .05, mix(top, base, .42) + (small ? 17 : 27), px, {halo: 0, w: 600, c: HOTT});
    const ax = x2 + cw * .95, yt = top + TS * k; pen.arrow(g, ax, top, ax, yt, GG, small ? 6 : 10); pen.text(g, 'TS', ax + (small ? 9 : 18), mix(top, base, .42), small ? 16 : 24, {al: 'left', halo: 0, w: 600, c: GG}); pen.text(g, num(TS), ax + (small ? 9 : 18), mix(top, base, .42) + (small ? 17 : 27), px, {al: 'left', halo: 0, w: 600, c: GG});
    pen.text(g, 'kJ', Z.x0 + (small ? 8 : 18), Z.y0 + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: C.soft}); pen.chip(g, deg(t), Z.x0 + W * .62, Z.y0 + (small ? 14 : 26), small ? 14 : 19, {c: ROOM, W: w});
    /* 돋보기 */
    const r = min((Z.W - W - (small ? 12 : 34)) / 2, Z.H * .37), cx = Z.x1 - r - (small ? 2 : 6), cy = Z.y0 + Z.H * .46, q = r * .5 / 12.3, s0 = small ? 10 : 18; for (const e of [-1, 1]) pen.line(g, [[ax + s0 * .3, yt + e * s0 * .8], [cx - r * .72, cy + e * r * .7]], 'rgba(120,100,110,.45)', 1.4); g.beginPath(); g.arc(ax, yt, s0, 0, 7); g.strokeStyle = '#8a7784'; g.lineWidth = 1.8; g.stroke();
    g.save(); pen.dot(g, cx, cy, r, '#fff'); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); const Y = cy - d * q; pen.line(g, [[cx - r, cy], [cx + r, cy]], ICE, small ? 4 : 7); pen.arrow(g, cx - r * .3, cy - r * 1.1, cx - r * .3, Y, GG, small ? 8 : 15); pen.line(g, [[cx - r * .74, Y], [cx + r * .1, Y]], WAT, small ? 3 : 5); const sw = 2 * ease((d - 1.5) / 2.5) - 1, of = small ? 12 : 20; pen.text(g, '얼음의 G', cx + r * .42, cy + sw * of, px, {c: ICET, w: 600}); pen.text(g, '물의 G', cx + r * .42, Y - sw * of, px, {c: WAT, w: 600});
    if (abs(d) > 3) pen.span(g, cx - r * .02, cy, cx - r * .02, Y, GG, small ? 2 : 3.2, small ? 3 : 5); g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#8a7784'; g.lineWidth = small ? 3 : 5; g.stroke();
    pen.text(g, abs(d) < .8 ? '둘이 같아요' : `물이 ${num(abs(d))} kJ ${d > 0 ? '높아서' : '낮아서'}`, cx, Z.y1 - (small ? 22 : 40), small ? 14 : 19, {w: 600, c: GG}); if (abs(d) >= .8) pen.text(g, d > 0 ? '얼어요' : '녹아요', cx, Z.y1 - (small ? 5 : 14), small ? 14 : 19, {w: 600, c: d > 0 ? ICET : WAT}); veil(g, m.A.x0, h);
  };
  /* 온도와 G 의 그래프 */
  const plot = (g, m, R, o) => {
    const {small} = m, px = small ? 13 : 15, c = o.c || 0, l = R.x + (small ? 32 : 58), r = R.x + R.w - (small ? 10 : 22), tp = R.y + (small ? 24 : 42), b = R.y + R.h - (small ? 21 : 42), X = t => l + (r - l) * (t + 20) / 40, Y = G => (tp + b) / 2 - (b - tp) * G / 152, tm = M.melt(c), I = t => [X(t), Y(M.gIce(t))], W = t => [X(t), Y(M.gWater(t, c))];
    card(g, R.x, R.y, R.w, R.h); pen.text(g, small ? 'G (kJ)' : '1 kg의 G (kJ)', R.x + (small ? 7 : 16), R.y + (small ? 12 : 21), px, {al: 'left', halo: 0, w: 600, c: GG});
    for (const v of [-50, 0, 50]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], v ? '#eceff2' : '#b9c3cc', 1.3); pen.text(g, num(v), l - (small ? 4 : 8), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const t of small ? (o.cut0 ? [-20, 20] : [-20, 0, 20]) : [-20, -10, 0, 10, 20]) { pen.line(g, [[X(t), b], [X(t), b + 4]], '#b9c3cc', 1.3); pen.text(g, `${num(t)}${t === 20 ? ' ℃' : ''}`, X(t) - (t === 20 ? (small ? 9 : 12) : 0), b + (small ? 11 : 18), px, {halo: 0, c: C.soft}); }
    if (c > 0 && o.ghost !== 0) pen.line(g, [[X(-20), Y(M.gWater(-20, 0))], [X(20), Y(M.gWater(20, 0))]], 'rgba(35,96,196,.3)', small ? 1.6 : 2.4, [6, 5]);
    const th = small ? 3.4 : 5.6, tn = small ? 1.8 : 2.8; pen.line(g, [I(tm), I(20)], 'rgba(75,159,206,.55)', tn, [6, 5]); pen.line(g, [W(-20), W(tm)], 'rgba(35,96,196,.55)', tn, [6, 5]); if (tm > -20) pen.line(g, [I(-20), I(tm)], ICE, th); pen.line(g, [W(max(-20, tm)), W(20)], WAT, th);
    if (o.q) return {X, Y, px, l, r, tp, b, tm};
    const gx = I(tm); pen.line(g, [gx, [gx[0], b]], '#9aa6b2', 1.4, [3, 4]); pen.dot(g, gx[0], gx[1], small ? 4 : 7, '#fff'); pen.dot(g, gx[0], gx[1], small ? 2.8 : 5, GG);
    pen.text(g, '물', X(-14), Y(M.gWater(-14, 0)) - (small ? 12 : 20), small ? 14 : 18, {w: 600, c: WAT}); pen.text(g, '얼음', X(14.5), Y(M.gIce(14.5)) - (small ? 13 : 22), small ? 14 : 18, {w: 600, c: ICET});
    if (o.tm !== 0) pen.chip(g, deg(tm, 1), gx[0] + (small ? 6 : 10), b - (small ? 11 : 18), px, {al: 'left', c: GG});
    return {X, Y, px, l, r, tp, b, tm};
  };
  const dotOn = (g, m, x, y, c) => { pen.dot(g, x, y, m.small ? 7 : 11.5, '#fff'); pen.dot(g, x, y, m.small ? 5.4 : 9, c); };
  const two = m => { const {small} = m, Z = zone(m), W = Z.W * (small ? .37 : .34), x = Z.x0 + W + (small ? 8 : 24); return {Z, W, R: {x, y: Z.y0, w: Z.x1 - x, h: Z.H}}; };
  /* 낮은 쪽 선을 타고 */
  const ride = (g, w, h, m) => {
    const {small} = m, {Z, W, R} = two(m), t = still ? 8 : key(m.t, [[0, -18], [.9, -18], [3.4, -1], [4, 0], [5, 0], [5.6, 1], [7.6, 16], [9, 16], [9.9, -18]]), q = m.t % 9.9, f = still ? 0 : q < 4 || q > 9.45 ? 1 : 1 - clamp((q - 4) / 1, 0, 1), yf = Z.y1 - (small ? 8 : 20), bh = Z.H * .52; room(g, w, h, m, t, yf);
    cell(g, Z.x0 + 4, yf - bh, W - (small ? 24 : 54), bh, f, m, small ? 15 : 25); thermo(g, Z.x0 + W - (small ? 8 : 20), yf - (small ? 12 : 22), bh * .9, t, small ? .7 : 1); pen.chip(g, deg(t), Z.x0 + W * .42, Z.y0 + (small ? 14 : 30), small ? 15 : 22, {c: ROOM, W: w}); pen.chip(g, f > .98 ? '얼음' : f < .02 ? '물' : '녹는 중', Z.x0 + W * .42, Z.y0 + (small ? 42 : 78), small ? 13 : 17, {c: f > .5 ? ICET : WAT, W: w});
    const P = plot(g, m, R, {}), low = f > .5 ? M.gIce(t) : M.gWater(t, 0); dotOn(g, m, P.X(t), P.Y(t === 0 ? 0 : low), f > .5 ? ICE : WAT);
    /* 기울기: 20 ℃ 마다 내려가는 만큼 */
    if (!small) for (const [a, b, G, c, tx, dx] of [[-19, -11, M.gIce, ICET, '1 ℃마다 −2.3', -1], [6, 14, x => M.gWater(x, 0), WAT, '1 ℃마다 −3.5', -1]]) { const x0 = P.X(a), x1 = P.X(b), y0 = P.Y(G(a)), y1 = P.Y(G(b)); pen.line(g, [[x0, y0], [x0, y1], [x1, y1]], c, 1.8, [5, 4]); pen.text(g, tx, x0 + 2, y1 + 17, 15, {al: 'left', c, w: 600}); } veil(g, m.A.x0, h);
  };
  /* 과냉각 물병 */
  const NEED = Array.from({length: 30}, (_, i) => ({a: PI * (.08 + .84 * (i + rnd(i, 1)) / 30) - PI, l: .55 + .5 * rnd(i, 2), b: Array.from({length: 7}, (_, j) => [(j + 1) / 8, .1 + .1 * rnd(i, j + 3), j % 2 ? 1 : -1])}));
  const bottle = (g, cx, yb, H, m, o) => {
    const {small} = m, W = H * .36, k = H / 100, sh = new Path2D(), x0 = cx - W / 2, x1 = cx + W / 2, y = v => yb - v * k; sh.moveTo(cx - 6 * k, y(93)); sh.lineTo(cx - 6 * k, y(84)); sh.bezierCurveTo(cx - 7 * k, y(74), x0, y(76), x0, y(62)); sh.lineTo(x0, y(5)); sh.quadraticCurveTo(x0, y(0), x0 + 5 * k, y(0)); sh.lineTo(x1 - 5 * k, y(0)); sh.quadraticCurveTo(x1, y(0), x1, y(5)); sh.lineTo(x1, y(62)); sh.bezierCurveTo(x1, y(76), cx + 7 * k, y(74), cx + 6 * k, y(84)); sh.lineTo(cx + 6 * k, y(93)); sh.closePath();
    g.save(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill(sh); g.clip(sh); pen.fade(g, x0, y(72), W, 72 * k, '#b9dcf5', '#8abfe8');
    if (o.ice > 0) { const R = o.ice * 118 * k, sx = cx, sy = y(3); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round'; g.beginPath(); for (const n of NEED) { const L = R * n.l, dx = cos(n.a), dy = sin(n.a); g.moveTo(sx, sy); g.lineTo(sx + dx * L, sy + dy * L); for (const [u, l, e] of n.b) if (u < .98) { const px = sx + dx * L * u, py = sy + dy * L * u, a2 = n.a + e * .95; g.moveTo(px, py); g.lineTo(px + cos(a2) * l * L, py + sin(a2) * l * L); } } g.lineWidth = small ? 1.1 : 2; g.stroke(); }
    if (o.solid > 0) { g.globalAlpha = o.solid * .82; pen.fade(g, x0, y(74), W, 74 * k, '#f8fcff', '#e3f1fb'); g.globalAlpha = 1; }
    pen.box(g, x0, y(44), W, 15 * k, 0, 'rgba(80,140,205,.85)'); pen.text(g, '물', cx, y(36.5), small ? 13 : 20, {halo: 0, c: '#fff', w: 600}); pen.box(g, x0 + W * .1, y(66), W * .08, 62 * k, 3, 'rgba(255,255,255,.5)'); g.restore(); g.strokeStyle = '#8fabc0'; g.lineWidth = small ? 1.8 : 3; g.stroke(sh); pen.box(g, cx - 7.5 * k, y(100), 15 * k, 8.5 * k, 2, '#3f73c0');
  };
  const SC = {T: 10.6, tap: 1.9, spread: 1.1, solid: 2.7, cool: 1.5};
  const snap = (g, w, h, m) => {
    const {small} = m, {Z, W, R} = two(m), q = still ? 9 : m.t % SC.T, a = SC.tap, b = a + SC.spread, c = b + SC.solid, d = c + SC.cool, end = ease((q - SC.T + .6) / .6), yf = Z.y1 - (small ? 8 : 20);
    const ice = q < a ? 0 : q < b ? ease((q - a) / SC.spread) : 1, sol = clamp((q - b) / SC.solid, 0, 1), T = q < a ? -8 : q < b ? mix(-8, 0, ease((q - a) / SC.spread)) : q < c ? 0 : mix(0, -8, ease((q - c) / SC.cool)), up = still ? 0 : q < .9 ? 0 : q < 1.6 ? ease((q - .9) / .5) : q < a ? 1 - ((q - 1.6) / .3) ** 2 : 0;
    room(g, w, h, m, -8, yf); const H = Z.H * .66, cx = Z.x0 + W * .36; g.save(); if (end > 0 && !still) { g.globalAlpha = end; bottle(g, cx, yf, H, m, {ice: 0, solid: 0}); g.globalAlpha = 1 - end; } bottle(g, cx, yf - up * (small ? 10 : 20), H, m, {ice, solid: sol}); g.restore();
    if (q > a && q < a + .5) for (const e of [-1, 1]) for (const r of [1, 1.5]) pen.line(g, [[cx + e * H * .22 * r, yf - 4], [cx + e * H * .27 * r, yf - (small ? 8 : 16)]], '#8a6a46', small ? 1.6 : 3); if (sol > 0 && sol < 1) heat(g, cx - H * .18, yf - H * .7, H * .36, H * .7, 1, 1, m, small ? 22 : 46);
    thermo(g, Z.x0 + W * (small ? .86 : .82), yf - (small ? 12 : 22), H * .8, end > .5 ? -8 : T, small ? .7 : 1); pen.chip(g, deg(end > .5 && !still ? -8 : T), Z.x0 + W * (small ? .8 : .82), yf - H * .8 - (small ? 32 : 50), small ? 13 : 17, {c: C.red, W: w}); pen.chip(g, q < a || (end > .5 && !still) ? '안 얼었어요' : q < b ? '톡!' : q < c ? '먼저 10%' : '모두 얼음', Z.x0 + W * (small ? .42 : .4), Z.y0 + (small ? 13 : 26), small ? 13 : 17, {c: q < a ? WAT : ICET, W: w});
    const P = plot(g, m, R, {tm: 0}), G = q < b ? M.gWater(T, 0) : M.gIce(T), x = P.X(T), y = P.Y(G);
    pen.line(g, [[P.X(-8), P.Y(M.gWater(-8, 0))], [P.X(-8), P.Y(M.gIce(-8))]], GG, small ? 1.6 : 2.4, [4, 4]); if (q > a && !(end > .5 && !still)) { const L = [[P.X(-8), P.Y(M.gWater(-8, 0))], q < b ? [x, y] : [P.X(0), P.Y(0)]]; if (q >= b) L.push([x, y]); pen.line(g, L, 'rgba(160,58,148,.9)', small ? 2.6 : 4.4); }
    if (q > d || q < a) pen.chip(g, '9.8 kJ', P.X(-8) + (small ? -7 : -12), P.Y(M.gIce(-8)) + (small ? 15 : 24), P.px, {al: 'right', c: GG}); dotOn(g, m, end > .5 && !still ? P.X(-8) : x, end > .5 && !still ? P.Y(M.gWater(-8, 0)) : y, q < b ? WAT : ICE); veil(g, m.A.x0, h);
  };
  /* 얼어붙은 길에 소금 뿌리기. c 소금(g), u 녹은 몫, fall 떨어지는 중 */
  const road = (g, x, y, W, H, m, o) => {
    const {small} = m, t = still ? 1 : m.t, k = clamp(min(W / 290, H / 270), .78, 1.7), yr = y + H * .74, th = H * .13 * (1 - .08 * o.u); g.save(); g.beginPath(); g.roundRect(x, y, W, H, small ? 8 : 12); g.clip(); pen.fade(g, x, y, W, H, '#c6d9ed', '#eef3f7');
    for (const [q, s] of [[.13, 1], [.87, 1.15]]) { const X = x + W * q, s2 = s * min(W * .0042, H * .0046); pen.box(g, X - 3 * s2, yr - 30 * s2, 6 * s2, 30 * s2, 1, '#8a745c'); for (let i = 0; i < 3; i++) { const b = yr - (22 + i * 13) * s2, a = (21 - i * 4.5) * s2; pen.area(g, [[X - a, b], [X + a, b], [X, b - 24 * s2]], '#6f9a86'); pen.area(g, [[X - a * .42, b - 14 * s2], [X + a * .42, b - 14 * s2], [X, b - 24 * s2]], '#eef5fa'); } }
    for (let i = 0; i < 16; i++) { const q = (t * .09 * (1 + rnd(i, 2)) + rnd(i, 3)) % 1; pen.dot(g, x + W * ((rnd(i, 4) + .04 * sin(t + i)) % 1), y + (yr - y) * q, (small ? 1.2 : 2.2) * (.7 + rnd(i)), 'rgba(255,255,255,.95)'); }
    pen.fade(g, x, yr, W, H, '#5d6670', '#464e57'); for (let i = 0; i < 34; i++) pen.dot(g, x + W * rnd(i, 8), yr + 4 + (y + H - yr - 8) * rnd(i, 9), small ? 1 : 1.9, 'rgba(255,255,255,.14)');
    /* 얼음에서 물로 */
    const P = Array.from({length: 25}, (_, i) => [x + W * i / 24, yr - th + o.u * (small ? .8 : 1.8) * sin(i * .8 + t * 2.6)]), ic = g.createLinearGradient(0, yr - th, 0, yr); ic.addColorStop(0, blend('#f4fbff', '#9fd0f2', o.u)); ic.addColorStop(1, blend('#cfe7f6', '#5d9fd8', o.u)); pen.area(g, [...P, [x + W, yr], [x, yr]], ic); pen.line(g, P, '#fff', small ? 1.4 : 2.6);
    if (o.u < .9) { g.globalAlpha = 1 - o.u; for (let i = 0; i < 9; i++) { const X = x + W * (i + .2 + .5 * rnd(i, 16)) / 9, l = th * (.3 + .4 * rnd(i, 17)); pen.line(g, [[X + l * .7, yr - th * .84], [X, yr - th * .84 + l]], 'rgba(255,255,255,.95)', small ? 1.6 : 3); pen.dot(g, X + W * .05, yr - th * (.25 + .3 * rnd(i, 18)), small ? 1.2 : 2.4, 'rgba(140,185,215,.8)'); } g.globalAlpha = 1; }
    /* 소금 알갱이: 그릇에서 떨어져 표면에 쌓였다가 녹아 사라진다 */
    const sx = x + W * .5, sy = y + H * (small ? .3 : .26), n = round(o.c / 10) * 3; for (let i = 0; i < n; i++) { const s = (small ? 2.4 : 4.4), X = x + W * (.12 + .76 * rnd(i, 12)); g.globalAlpha = 1 - o.u * .92; pen.box(g, X, yr - th - s * .9, s, s, 1, '#fff'); frame(g, X, yr - th - s * .9, s, s, 1, '#b7a78e', .8); g.globalAlpha = 1; }
    if (o.fall) for (let i = 0; i < 20; i++) { const q = (t * 1.1 + rnd(i, 14)) % 1, X = sx + (rnd(i, 15) - .5) * W * .7 * q, s = small ? 2.2 : 4; pen.box(g, X, mix(sy, yr - th, q * q), s, s, 1, '#fff'); frame(g, X, mix(sy, yr - th, q * q), s, s, 1, '#a8977c', .8); }
    g.save(); g.translate(sx, sy); g.rotate(o.fall ? .5 + (still ? 0 : .12 * sin(t * 9)) : 0); pen.area(g, [[-20 * k, -24 * k], [20 * k, -24 * k], [15 * k, 6 * k], [-15 * k, 6 * k]], '#b98a5a'); pen.box(g, -22 * k, -28 * k, 44 * k, 7 * k, 2, '#d2a775'); pen.text(g, '소금', 0, -9 * k, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); g.restore(); g.restore();
  };
  const salt = (g, w, h, m) => {
    const {small} = m, {Z, W, R} = two(m), q = m.t % 9.4, c = still ? 100 : key(m.t, [[0, 0], [1, 0], [4.6, 100], [8.4, 100], [9.4, 0]]), T = -3, u = still ? 1 : q < 8.4 ? ease((q - 2.9) / 1.9) : 1 - ease((q - 8.4) / .9); pen.fade(g, 0, 0, w, h, '#dfe9f4', '#faf9f7'); road(g, Z.x0, Z.y0 + (small ? 30 : 54), W, Z.H - (small ? 30 : 54), m, {c, u, fall: !still && q > 1 && q < 4.5}); pen.chip(g, `길 ${deg(T)}`, Z.x0 + W / 2, Z.y0 + (small ? 13 : 24), small ? 13 : 17, {c: ROOM, W: w});
    const P = plot(g, m, R, {c, tm: 1, cut0: 1}), low = P.tm > T ? M.gIce(T) : M.gWater(T, c); pen.text(g, num(T), P.X(T), P.b + (small ? 11 : 18), P.px, {halo: 0, w: 600, c: ROOM}); pen.line(g, [[P.X(T), P.b - 5], [P.X(T), P.b + 4]], ROOM, small ? 2 : 3); dotOn(g, m, P.X(T), P.Y(low), P.tm > T ? ICE : WAT); pen.chip(g, `소금 ${num(c)} g`, R.x + R.w - (small ? 8 : 18), R.y + (small ? 13 : 26), P.px + 1, {al: 'right', c: SALT}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기 */
  const G7 = m => { const {small} = m, {Z, W, R} = two(m), l = R.x + (small ? 32 : 58), r = R.x + R.w - (small ? 10 : 22), tp = R.y + (small ? 24 : 42), b = R.y + R.h - (small ? 21 : 42); return {Z, W, R, l, r, X: t => l + (r - l) * (t + 20) / 40, Y: G => (tp + b) / 2 - (b - tp) * G / 152}; };
  const lowG = s => min(M.gIce(s.t), M.gWater(s.t, s.c));
  const free1 = (g, w, h, m) => {
    const {small, s} = m, {Z, W, R, X, Y} = G7(m), yf = Z.y1 - (small ? 8 : 20), bh = Z.H * .52, f = m.mem.f ?? 0, n = M.net(s.t, s.c); room(g, w, h, m, s.t, yf); cell(g, Z.x0 + 4, yf - bh, W - (small ? 24 : 54), bh, f, m, small ? 15 : 25); thermo(g, Z.x0 + W - (small ? 8 : 20), yf - (small ? 12 : 22), bh * .9, s.t, small ? .7 : 1); pen.chip(g, deg(s.t), Z.x0 + W * .42, Z.y0 + (small ? 14 : 30), small ? 15 : 22, {c: ROOM, W: w}); pen.chip(g, abs(n) < .5 ? '그대로' : n > 0 ? '얼음으로' : '물로', Z.x0 + W * .42, Z.y0 + (small ? 42 : 78), small ? 13 : 17, {c: n > 0 ? ICET : WAT, W: w});
    if (abs((n > .5 ? 1 : n < -.5 ? 0 : f) - f) > .02) heat(g, Z.x0 + 4, yf - bh, W - (small ? 24 : 54), bh, 1, n > 0 ? 1 : -1, m, small ? 18 : 34);
    plot(g, m, R, {c: s.c}); const hi = max(M.gIce(s.t), M.gWater(s.t, s.c)), x = X(s.t); if (abs(Y(hi) - Y(lowG(s))) > 3) pen.line(g, [[x, Y(hi)], [x, Y(lowG(s))]], GG, small ? 2.4 : 4); pen.knob(g, x, Y(lowG(s)), n > 0 ? ICE : WAT, 'x', m.hot === 't' || m.hold === 't', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제: 손바닥의 갈륨 */
  const blob = (cx, yb, a, b, p) => Array.from({length: 48}, (_, i) => { const u = i / 48 * 2 * PI, c = cos(u), s = sin(u); return [cx + a * Math.sign(c) * abs(c) ** p, yb - b + b * -Math.sign(s) * abs(s) ** p]; });
  const gallium = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), cx = Z.x0 + Z.W * .42, yp = Z.y0 + Z.H * .7, k = Z.H / 430, T = still ? (on ? 32 : 22) : on ? key(m.t, [[0, 22], [.6, 22], [2.4, 29], [5, 29.4], [6, 33], [8, 33], [8.8, 22]]) : key(m.t, [[0, 20], [3, 24], [4, 24], [6, 20]]), q = m.t % 8.8, u = on ? (still ? 1 : q < 8 ? ease((q - 2.4) / 2.6) : 1 - ease((q - 8) / .8)) : 0; pen.fade(g, 0, 0, w, h, '#f3ece6', '#fbfaf8');
    /* 손바닥 */
    g.save(); g.translate(cx, yp); g.scale(k * 1.15, k * 1.15); const sk = g.createLinearGradient(0, -40, 0, 110); sk.addColorStop(0, '#f6cfae'); sk.addColorStop(1, '#e5ad86'); g.fillStyle = sk; g.beginPath(); g.moveTo(-210, 120); g.bezierCurveTo(-215, 40, -190, 0, -140, -8); g.bezierCurveTo(-60, 14, 50, 16, 110, -4); g.bezierCurveTo(190, -34, 260, -52, 280, -36); g.bezierCurveTo(290, -18, 250, 2, 200, 18); g.bezierCurveTo(260, 8, 312, 4, 314, 22); g.bezierCurveTo(314, 40, 240, 44, 196, 50); g.bezierCurveTo(250, 48, 290, 52, 286, 68); g.bezierCurveTo(270, 86, 200, 80, 150, 92); g.bezierCurveTo(90, 120, 20, 130, -60, 150); g.lineTo(-210, 190); g.closePath(); g.fill(); g.strokeStyle = 'rgba(170,110,75,.55)'; g.lineWidth = 2.4; g.stroke(); g.beginPath(); g.moveTo(-120, 36); g.bezierCurveTo(-40, 60, 40, 56, 110, 34); g.stroke(); g.restore();
    for (let i = 0; i < 9; i++) { const p = still ? .5 : (m.t * .6 + rnd(i, 19)) % 1, X = cx + (i - 4) * 17 * k; pen.dot(g, X, yp + (52 - 46 * p) * k, (small ? 2.2 : 4.4), `rgba(232,110,30,${.9 * sin(PI * p)})`); }
    const a = mix(62, 128, u) * k, b = mix(40, 13, u) * k, P = blob(cx, yp + mix(6, 12, u) * k, a, b, mix(.35, .95, u)), s = g.createLinearGradient(cx - a, 0, cx + a, 0); s.addColorStop(0, '#9aa4ae'); s.addColorStop(.35, '#f4f7fa'); s.addColorStop(.6, '#b9c2cb'); s.addColorStop(1, '#87929d'); pen.area(g, P, s); pen.line(g, [...P, P[0]], '#7c8792', small ? 1.2 : 2); pen.text(g, '갈륨 1 kg', cx, yp - mix(96, 52, u) * k - (small ? 2 : 0), small ? 14 : 20, {w: 600});
    const X = Z.x0 + Z.W * .9; const ty = Z.y0 + Z.H * (small ? .58 : .74), th = Z.H * (small ? .4 : .5); thermo(g, X, ty, th, T, small ? .9 : 1.5, 15, 40); pen.chip(g, `${num(T)} ℃`, X, ty - th - (small ? 13 : 26), small ? 14 : 19, {c: C.red, W: w}); if (on && u > .1) pen.chip(g, u > .95 ? '다 녹았어요' : '녹는 중', cx, Z.y0 + (small ? 14 : 30), small ? 14 : 19, {c: GG, W: w}); if (!small) pen.text(g, '녹는 데 걸리는 시간은 짧게 줄였어요', Z.x1, Z.y1 - 6, 14, {al: 'right', c: C.soft, halo: 0}); veil(g, m.A.x0, h);
  };
  /* 문제: 길에 뿌릴 소금 */
  const strew = (g, w, h, m, on) => {
    const {small, s, ui} = m, Z = zone(m), ok = M.melt(s.c) <= -4, go = ui.wait === 0 || on, u = !go || !ok ? (go ? .25 * ease(m.t / 1.6) : 0) : still ? 1 : ease((on ? 9 : m.t) / 1.8); pen.fade(g, 0, 0, w, h, '#dfe9f4', '#faf9f7'); road(g, Z.x0, Z.y0, Z.W, Z.H, m, {c: s.c, u, fall: go && !on && !still && m.t < 1.4}); pen.chip(g, '길 −4 ℃', Z.x0 + (small ? 8 : 20), Z.y0 + (small ? 16 : 30), small ? 14 : 19, {al: 'left', c: ROOM, W: w}); pen.chip(g, `소금 ${num(s.c)} g`, Z.x1 - (small ? 8 : 20), Z.y0 + (small ? 16 : 30), small ? 14 : 19, {al: 'right', c: SALT, W: w}); if (go && (on || m.t > 1.6)) pen.chip(g, ok ? '녹았어요' : '아직 얼음', Z.x0 + Z.W / 2, Z.y0 + Z.H * .48, small ? 14 : 20, {c: ok ? WAT : ICET, W: w}); veil(g, m.A.x0, h);
  };
  /* 문제: 다이아몬드와 흑연 사이의 언덕 */
  const gem = (g, m, on, w, h) => {
    const {small} = m, Z = zone(m), t = still ? 1 : m.t, k = Z.H / 430, yb = Z.y1 - (small ? 32 : 62), H = Z.H * .62; pen.fade(g, 0, 0, w, h, '#ece9f3', '#fbfaf8'); card(g, Z.x0, Z.y0, Z.W, Z.H);
    const X = u => Z.x0 + Z.W * (.08 + .84 * u), hill = u => (u < .5 ? mix(.3, .88, ease((u - .24) / .26)) + (u < .24 ? ((.24 - u) / .24) ** 2 * .22 : 0) : mix(.88, .18, ease((u - .5) / .26)) + (u > .76 ? ((u - .76) / .24) ** 2 * .22 : 0)), Y = v => yb - H * v;
    pen.text(g, 'G', Z.x0 + (small ? 11 : 22), Z.y0 + (small ? 14 : 26), small ? 15 : 20, {halo: 0, w: 600, c: GG});
    if (on) { const P = Array.from({length: 81}, (_, i) => [X(i / 80), Y(hill(i / 80))]); pen.area(g, [...P, [X(1), yb], [X(0), yb]], '#eee6f2'); pen.line(g, P, GG, small ? 3 : 5); const e = .055 * sin(t * 2.6), u = .24 + e; pen.ball(g, X(u), Y(hill(u)) - (small ? 7 : 13), small ? 7 : 13, '#8fb8dd'); pen.text(g, small ? '높은 언덕' : '탄소끼리의 결합을 끊어야 넘는 언덕', X(.5), Y(.88) - (small ? 13 : 24), small ? 13 : 17, {w: 600, c: GG}); }
    else { pen.line(g, [[X(.1), Y(.3)], [X(.38), Y(.3)]], GG, small ? 3 : 5); pen.line(g, [[X(.62), Y(.18)], [X(.9), Y(.18)]], GG, small ? 3 : 5); pen.text(g, '?', X(.5), Y(.42), small ? 26 : 44, {w: 600, c: GG}); }
    /* 다이아몬드와 흑연 */
    const dx = X(.24), dy = Y(on ? .74 : .68), s = (small ? 50 : 54) * k, F = [[-1, -.25], [-.55, -.75], [.55, -.75], [1, -.25], [0, 1]].map(([a, b]) => [dx + a * s, dy + b * s]); pen.area(g, F, '#d9ecfa'); const gl = .5 + .5 * sin(t * 1.4); pen.area(g, [F[1], F[2], [dx + .35 * s, dy - .25 * s], [dx - .35 * s, dy - .25 * s]], `rgba(255,255,255,${.5 + .5 * gl})`); for (const L of [[...F, F[0]], [F[0], F[3]], [F[1], [dx - .35 * s, dy - .25 * s], F[4], [dx + .35 * s, dy - .25 * s], F[2]]]) pen.line(g, L, '#6f9cc2', small ? 1.3 : 2.2);
    const qx = X(.76), qy = Y(on ? .56 : .5); for (let i = 0; i < 4; i++) { const sh = (still ? 0 : sin(t * 1.1 + i) * 3 * k), y = qy + (i - 1.5) * 17 * k; pen.area(g, [[qx - 46 * k + sh, y + 7 * k], [qx - 30 * k + sh, y - 7 * k], [qx + 48 * k + sh, y - 7 * k], [qx + 32 * k + sh, y + 7 * k]], '#4f5964'); pen.line(g, [[qx - 46 * k + sh, y + 7 * k], [qx + 32 * k + sh, y + 7 * k]], '#8b959f', small ? 1 : 1.8); }
    if (on) pen.text(g, small ? '언덕 높이는 줄였어요' : '언덕의 높이는 눈금보다 훨씬 낮게 그렸어요', Z.x1 - (small ? 9 : 18), Z.y0 + (small ? 14 : 24), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '다이아몬드', X(.24), yb + (small ? 14 : 25), small ? 13 : 17, {halo: 0, w: 600}); pen.text(g, '흑연', X(.76), yb + (small ? 14 : 25), small ? 13 : 17, {halo: 0, w: 600}); pen.text(g, small ? '2.9 kJ 낮다' : '1몰에 2.9 kJ 낮아요', X(.76), on ? yb - (small ? 9 : 18) : Y(.18) + (small ? 13 : 23), small ? 13 : 16, {halo: 0, w: 600, c: GG}); veil(g, m.A.x0, h);
  };

  const melting = {
    k: '얼음과 물', nick: '얼음과 물',
    s: {t: -10, c: 0}, b: {t: -10, c: 0}, act: 't', cols: '1fr 1.15fr 1.1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '방의 온도', u: '℃', min: -20, max: 20, step: 1, x0: -20, c: ROOM},
      c: {i: 1, at: [0, 1], n: '물 1 kg에 녹인 소금', u: 'g', min: 0, max: 100, step: 10, c: SALT},
      r: {at: [1, 0], n: '얼 때 방이 얻는 엔트로피', u: 'J/K', c: HOT, t: HOTT, f: s => M.room(s.t), lo: () => 1100, hi: () => 1350, tag: () => '', e: s => `334000 J ÷ ${tint(ROOM, num(s.t + 273) + ' K')}`},
      w: {at: [1, 1], n: '얼 때 물이 잃는 엔트로피', u: 'J/K', c: WAT, f: s => M.water(s.c), lo: () => 1100, hi: () => 1350, tag: () => '', e: s => (s.c ? `1223 + ${tint(SALT, `소금 몫 ${num(M.mixS(s.c))}`)}` : '가지런해지며 줄어요')},
      G: {at: [2, .5], n: '얼 때 G의 변화', u: 'kJ', d: 1, c: GG, f: s => M.dG(s.t, s.c), lo: () => -26, hi: () => 34, tag: s => (abs(M.dG(s.t, s.c)) < .15 ? '그대로' : M.dG(s.t, s.c) < 0 ? '얼어요' : '녹아요'), e: s => `${tint(ROOM, num(s.t + 273))} × (${tint(WAT, num(M.water(s.c)))} − ${tint(HOTT, num(M.room(s.t)))})`},
    },
    l: [['t', 'r', '찬 방일수록 커요'], ['c', 'w'], ['r', 'G'], ['w', 'G']],
    enter(m) { m.mem.own = 0; m.mem.f = M.net(m.s.t, m.s.c) > 0 ? 1 : 0; },
    touch(m) { m.mem.own = 1; if (m.ui.strew) m.ui.wait = 1; },
    tick(m, e) { const n = M.net(m.s.t, m.s.c), to = abs(n) < .5 ? m.mem.f ?? 0 : n > 0 ? 1 : 0, f = m.mem.f ?? to; m.mem.f = still ? to : f + clamp(to - f, -e * .7, e * .7); },
    knobs(m) { if (!m.ui.k) return []; const P = G7(m); return [{id: 't', x: P.X(m.s.t), y: P.Y(lowG(m.s)), r: m.small ? 30 : 40}]; },
    pull(m, id, x) { const P = G7(m); m.mem.own = 1; m.set({t: clamp(round((x - P.l) / (P.r - P.l) * 40 - 20), -20, 20)}, 't'); },
    steps: [
      {
        k: '예상', h: '얼면 분자가 가지런해지는데<br>왜 저절로 얼까요?', p: '−10 ℃ 방에 둔 물 1 kg이 얼고 있어요. 얼음은 물보다 가지런해서 엔트로피가 1223 J/K 작아요. 전체 엔트로피는 줄지 않아야 하는데 왜 얼까요?',
        s: {t: -10, c: 0}, show: [], fix: 1, ui: {first: 1}, ask: ['방의 엔트로피가 더 늘어서', '추우면 법칙이 달라져서', '에너지는 늘 낮아지려 해서'],
        a: {h: '방의 엔트로피가<br>더 많이 늘어요', show: ['r', 'w'], ui: {first: 2}, p: ['맞아요. 물이 얼면서 내놓은 열을 방이 받아요. 방이 얻는 엔트로피가 물이 잃는 것보다 커요.', '법칙은 그대로예요. 물이 얼면서 내놓은 열을 방이 받아서 방의 엔트로피가 더 많이 늘어요.', '그렇다면 따뜻한 방에서도 얼어야 해요. 얼면서 나온 열이 방의 엔트로피를 얼마나 늘리는지가 중요해요.']},
        go: '따뜻한 방에서는요?',
      },
      {
        k: '다툼', h: '같은 열이라도 찬 방이<br>엔트로피를 더 많이 얻어요', p: '방이 얻는 엔트로피는 열 ÷ 절대 온도예요. 물이 얼며 내놓는 열은 늘 334 kJ이라 방이 차가울수록 커져요. 0 ℃에서 물이 잃는 몫과 팽팽하고, 더 따뜻하면 거꾸로 녹아요.',
        s: {t: -10, c: 0}, show: ['r', 'w'], lit: ['t', 'r', 'w'], fix: 1, ui: {scale: 1},
      },
      {
        k: 'G', h: '방을 빼고 물만 보고도<br>알 수 있는 값이 있어요', p: '늘어난 전체 엔트로피에 온도를 곱하면 <b>G = H − TS</b>가 줄어든 만큼이 돼요. 압력이 일정할 때 H의 변화는 주고받은 열이에요. 온도가 높을수록 TS가 물의 G를 더 깊이 끌어내려요.',
        s: {t: -10, c: 0}, show: ['r', 'w', 'G'], fix: 1, ui: {column: 1},
      },
      {
        k: '두 직선', h: '언제나 G가<br>낮은 쪽으로 가요', p: '온도를 올리면 G는 엔트로피만큼의 기울기로 내려가요. 물의 엔트로피가 더 커서 물의 직선이 더 가파르고, 두 직선은 0 ℃에서 만나요. 이 온도가 녹는점이에요.',
        s: {t: -10, c: 0}, show: ['r', 'w', 'G'], lit: ['t', 'G'], fix: 1, ui: {ride: 1},
      },
      {
        k: '과냉각', h: '낮은 쪽이 있어도<br>바로 가지는 못해요', p: '깨끗한 물은 −8 ℃에서도 얼지 않고 버티기도 해요. 얼음의 씨앗이 생기기 어려워서예요. 톡 치면 순식간에 10%가 얼고 그 열로 0 ℃가 돼요. 나머지는 방이 열을 가져가며 얼어요.',
        s: {t: -8, c: 0}, b: {t: -8, c: 0}, show: ['r', 'w', 'G'], lit: ['G'], fix: 1, ui: {snap: 1},
      },
      {
        k: '소금', h: '소금을 녹이면<br>더 추워야 얼어요', p: '소금이 섞이면 물의 엔트로피가 커져 물의 직선이 내려가요. 만나는 온도가 약 −6 ℃로 옮겨 가서 −3 ℃ 길의 얼음이 녹아요. 묽은 소금물로 보고 셈했어요.',
        s: {t: -3, c: 100}, b: {t: -3, c: 0}, act: 'c', show: ['r', 'w', 'G'], lit: ['c', 'w', 'G'], fix: 1, ui: {salt: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = M.dG(s.t, s.c); return abs(d) < .15 ? '두 G가 같으면<br>얼음과 물이 함께 있어요' : d < 0 ? `${num(s.t)} ℃에서는 얼음의 G가<br>${num(-d, 1)} kJ 낮아요` : `${num(s.t)} ℃에서는 물의 G가<br>${num(d, 1)} kJ 낮아요`; }, p: '그래프의 점을 끌어 온도를 바꾸고 소금도 넣어 보세요. 녹는열은 온도에 따라 변하지 않는다고 보았어요. <b>dG = −S dT + V dP</b>',
        s: {t: 5, c: 0}, b: {t: -10, c: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '갈륨은 몇 ℃에서<br>녹을까요?', p: '손바닥에 올린 갈륨 1 kg은 녹을 때 열 약 80 kJ을 받고 엔트로피가 약 265 J/K 늘어요.',
            s: {t: -10, c: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {ga: 1}, after: {ga: 2}, then: m => { m.t = 0; }, ask: ['약 3 ℃', '약 29 ℃', '약 302 ℃'], ok: 1,
            yes: '맞았어요. 약 29 ℃예요', yp: '녹는점에서는 두 G가 같아서 ΔH = TΔS예요. T = 80000 ÷ 265 = 302 K이니 29 ℃예요. 체온보다 낮아서 손 위에서 녹아요.',
            why: ['265를 80으로 나눈 값이에요. 열을 엔트로피로 나누어야 온도가 나와요.', '', '302는 절대 온도예요. 섭씨로 바꾸어 보세요.'],
          },
          {
            h: '−4 ℃ 길의 얼음이 녹게<br>소금을 가장 적게 넣으세요', p: '얼음 1 kg이 녹은 물로 셈해요. 소금을 10 g 녹일 때마다 물이 얼며 잃는 엔트로피가 1223 J/K에서 2.85 J/K씩 커져요. 얼 때 내놓는 열은 334 kJ이에요.',
            s: {t: -4, c: 20}, b: {t: -4, c: 20}, act: 'c', show: [], lit: ['c'], fix: ['t'], ui: {strew: 1, wait: 1}, btn: '뿌려 보기', throw: () => 2.2, after: {strew: 2, wait: 0},
            ok: m => m.s.c === 70, yes: '맞았어요. 70 g이에요', yp: '−4 ℃는 269 K이라 방이 얻는 엔트로피는 334000 ÷ 269 = 1242 J/K이에요. 물이 잃는 몫이 이보다 커야 하니 19 ÷ 2.85 = 6.6, 곧 70 g이 필요해요.',
            no: ({s}) => (s.c < 70 ? `${num(M.melt(s.c), 1)} ℃까지만 녹일 수 있어요. 조금 더 필요해요.` : `녹기는 했어요. 그런데 ${num(M.melt(s.c), 1)} ℃까지 녹일 만큼이라 더 줄일 수 있어요.`),
          },
          {
            h: 'G는 흑연이 더 낮은데 왜<br>다이아몬드는 그대로일까요?', p: '방 안에서 탄소 1몰의 G는 흑연이 다이아몬드보다 약 2.9 kJ 낮아요. 그런데도 반지의 다이아몬드는 흑연으로 바뀌지 않아요.',
            s: {t: 20, c: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {gem: 1}, after: {gem: 2}, then: m => { m.t = 0; }, ask: ['단단해서 G가 더 낮아서', '중간에 높은 언덕이 있어서', '엔트로피가 줄어들어서'], ok: 1,
            yes: '맞았어요. 언덕이 높아서예요', yp: 'G는 어느 쪽으로 갈지만 알려 주고 얼마나 빨리 갈지는 알려 주지 않아요. 단단한 결합을 먼저 끊어야 해서 방 온도에서는 넘어가는 일이 거의 없어요. 과냉각 물과 같아요.',
            why: ['문제에서 G는 흑연이 더 낮다고 했어요. 단단함과 G는 다른 이야기예요.', '', '흑연이 되면 엔트로피는 오히려 커져요. 그래서 방향은 맞아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.first) return freeze(g, w, h, m, ui.first > 1);
      if (ui.scale) return scale(g, w, h, m);
      if (ui.column) return column(g, w, h, m);
      if (ui.ride) return ride(g, w, h, m);
      if (ui.snap) return snap(g, w, h, m);
      if (ui.salt) return salt(g, w, h, m);
      if (ui.ga) return gallium(g, w, h, m, ui.ga > 1);
      if (ui.strew) return strew(g, w, h, m, ui.strew > 1);
      if (ui.gem) return gem(g, m, ui.gem > 1, w, h);
      free1(g, w, h, m);
    },
  };

  /* ══ 2. 얻는 일 ══ 기체 1몰, 300 K, 바깥은 진공. 추 열두 장이 처음 압력 249 kPa 와 맞선다 */
  const WAY = ['빈 곳으로', '한 번에', '2번에', '4번에', '8번에', '아주 여러 번'], NN = s => M.N[clamp(round(s.n), 0, 5)];
  const dF = s => M.drop(s.V), WW = s => M.work(s.V, NN(s)), LO = s => max(0, dF(s) - WW(s)), PL = 12;
  /* 진행 u(0~1)일 때의 부피, 피스톤 위의 추, 선반에 내려놓은 추 [부피, 장수, 옮긴 몫] */
  const run = (i, V, u) => {
    const n = i === 0 ? 1 : i > 4 ? 24 : M.N[i], d = (V - M.V0) / n, p = clamp(u, 0, 1) * n, j = min(n - 1, floor(p)), f = u >= 1 ? 1 : p - j, load = q => (i === 0 ? (q ? 0 : PL) : PL * M.V0 / (M.V0 + d * q)), sl = [], a = .3; let W = 0;
    for (let q = 0; q < j; q++) { sl.push([M.V0 + d * q, load(q) - load(q + 1), 1]); W += M.press(M.V0 + d * (q + 1)) * d; }
    const x = (f - a) / (1 - a), r = x <= 0 ? 0 : x >= 1 ? 1 : i === 0 ? min(1, (x * 2.6) ** 2) : n < 3 ? mix(1 - exp(-5 * x) * cos(10 * x), 1, ease((x - .8) / .2)) : ease(x); sl.push([M.V0 + d * j, load(j) - load(j + 1), ease(f / a)]);
    return {V: M.V0 + d * (j + r), load: load(j + 1), sl, W: i === 0 ? 0 : W + M.press(M.V0 + d * (j + 1)) * d * min(r, 1), up: x > 0 && x < 1};
  };
  const lab = (g, w, h, m) => { const {small} = m, Z = zone(m), yf = Z.y1 - (small ? 16 : 30); pen.fade(g, 0, 0, w, h, '#f5ece6', '#fbfaf8'); pen.fade(g, 0, yf, w, h - yf, '#dcb899', '#c99f7c'); g.fillStyle = '#edd3bb'; g.fillRect(0, yf, w, small ? 3 : 6); return {Z, yf}; };
  /* 실린더. cx 가운데, yb 바닥, B 안너비, k 1 L 의 높이, pu 추 한 장의 두께 */
  const cyl = (g, m, G, S, o = {}) => {
    const {small} = m, {cx, yb, B, k, pu, top} = G, t = still ? 1 : m.t, x = cx - B / 2, yp = yb - S.V * k, wl = small ? 4 : 7, pt = small ? 6 : 10, sx = cx + B / 2 + wl + (small ? 8 : 16), sw = B * .62;
    /* 공기를 뺀 유리 덮개 */
    if (o.dome !== 0) { const l = x - wl - (small ? 7 : 16), r = sx + sw + (small ? 4 : 12); pen.box(g, l, top, r - l, yb - top + (small ? 3 : 6), [small ? 18 : 34, small ? 18 : 34, 0, 0], 'rgba(214,226,240,.42)'); frame(g, l, top, r - l, yb - top + (small ? 3 : 6), [small ? 18 : 34, small ? 18 : 34, 0, 0], 'rgba(140,160,182,.8)', small ? 1.4 : 2.2); if (!small) pen.text(g, '공기를 뺀 곳', r - 14, top + 20, 14, {al: 'right', halo: 0, c: '#6b7a8a'}); }
    pen.fade(g, x, yp, B, yb - yp, '#ffe9d6', '#ffdcc0');
    const n = o.n || (small ? 20 : 30), r = small ? 2.6 : 4.4; for (let i = 0; i < n; i++) { const a = .16 + .2 * rnd(i, 21), b = .2 + .24 * rnd(i, 22); pen.dot(g, x + r + (B - 2 * r) * tri(rnd(i, 23) + t * a), yp + r + (yb - yp - 2 * r) * tri(rnd(i, 24) + t * b), r, i % 3 ? '#e08a4c' : '#c96a34'); }
    for (const e of [0, 1]) pen.box(g, e ? cx + B / 2 : x - wl, yb - (o.hV || 23) * k - (small ? 4 : 8), wl, (o.hV || 23) * k + (small ? 4 : 8), 2, '#a9b6c3'); pen.box(g, x - wl, yb - 2, B + wl * 2, small ? 5 : 9, 2, '#8d9aa8');
    if (o.stop) for (const e of [-1, 1]) pen.box(g, cx + e * (B / 2 - (small ? 4 : 7)) - (small ? 4 : 7), yb - o.stop * k - pt - (small ? 4 : 7), small ? 8 : 14, small ? 4 : 7, 1, '#c23a2b');
    pen.box(g, x + 1, yp - pt, B - 2, pt, 2, '#5f6d7a');
    /* 추: 피스톤 위와 선반 */
    const stack = (X, Y, q, W) => { let y = Y; for (let z = q; z > .01; z -= 1) { const H = min(1, z) * pu; pen.box(g, X - W / 2, y - H + .5, W, max(.6, H - 1), 1.5, '#4f7d5c'); y -= H; } };
    stack(cx, yp - pt, S.load, B * .7); pen.line(g, [[sx + sw - 2, yb], [sx + sw - 2, yb - (o.hV || 23) * k]], '#a98e70', small ? 2 : 4);
    for (const [V, q, a] of S.sl) { const Y = yb - V * k - pt; if (a >= 0) { pen.box(g, sx, Y, sw, min(small ? 2 : 3.4, max(.8, q * pu * .3)), 1, '#a98e70'); stack(mix(cx, sx + sw * .47, a), mix(Y - (1 - a) * S.load * pu, Y, a), q, mix(B * .7, sw * .84, a)); } }
    if (o.heat) for (let i = 0; i < (small ? 7 : 11); i++) { const q = still ? .5 : (t * .8 + i / 11) % 1, e = i % 2 ? 1 : -1, low = i % 3 === 0, Y = yb - (.15 + .7 * rnd(i, 25)) * (yb - yp), X = low ? cx + (rnd(i, 26) - .5) * B * .8 : cx - e * (B / 2 + wl) * 1, d = (small ? 16 : 30); const px = low ? X : X - e * d * (1 - q) + e * d * q * .5, py = low ? yb + d * .5 - d * q : Y; pen.dot(g, px, py, small ? 2.4 : 4.2, `rgba(232,90,30,${o.heat * .9 * sin(PI * q)})`); }
    return {x, yp, sx, sw, pt};
  };
  const geo2 = (m, cx, W, o = {}) => { const {small} = m, Z = zone(m), yb = Z.y1 - (small ? 20 : 37), H = yb - Z.y0, B = min(W * .4, small ? 78 : 150), hV = o.hV || 23; return {cx: cx - W * .15, yb, B, k: H * (o.f || .6) / hV, pu: H * .27 / PL, top: Z.y0 + (o.top ?? 0)}; };
  const duel = (g, w, h, m, on) => {
    const {small} = m, {Z, yf} = lab(g, w, h, m), T = 9.6, u = on ? (still ? 1 : clamp((m.t % T - .5) / 5.4, 0, 1)) : 0, back = on && !still ? ease((m.t % T - T + .5) / .5) : 0, uu = u * (1 - back), W = Z.W / 2, px = small ? 13 : 17, hd = small ? 26 : 44;
    [[1, '한 번에'], [4, '8번에']].forEach(([i, nm], j) => { const cx = Z.x0 + W * (j + .5), G = geo2(m, cx, W, {top: hd, f: .56}), S = run(i, 20, j ? uu : min(1, uu * 2.1)); cyl(g, m, G, S, {heat: S.up ? 1 : 0}); pen.text(g, nm + (small ? '' : ' 덜어요'), cx, Z.y0 + hd * .42, px, {w: 600}); pen.text(g, on ? `일 ${num(S.W)} J` : '일 ? J', cx, yf + (small ? 9 : 18), small ? 14 : 18, {halo: 0, w: 600, c: WORK}); }); veil(g, m.A.x0, h);
  };
  /* 방이 준 열, 기체의 에너지, 얻은 일 */
  const meters = (g, m, R, L, top, o = {}) => {
    const {small} = m, px = small ? 13 : 16, b = R.y + R.h - (small ? 38 : 62), t = R.y + (small ? 32 : 58), k = (b - t) / top, n = L.length; card(g, R.x, R.y, R.w, R.h); pen.line(g, [[R.x + 8, b], [R.x + R.w - 8, b]], '#8b97a2', 1.6);
    L.forEach(([nm, v, c, tc, cut], i) => { const cx = R.x + R.w * (i + .5) / n, bw = min(R.w / n * .52, 78), H = v * k; if (H > .5) pen.box(g, cx - bw / 2, b - H, bw, H, [3, 3, 0, 0], c); if (cut) pen.box(g, cx - bw / 2, b - (v + cut) * k, bw, cut * k, [3, 3, 0, 0], o.cut || 'rgba(160,58,148,.3)'); const one = nm.replace('|', ' '), fit = pen.wide(g, one, px) < R.w / n - 6; (fit ? [one] : nm.split('|')).forEach((s, j) => pen.text(g, s, cx, b + (small ? 12 : 21) + (fit ? (small ? 5 : 7) : j * (small ? 15 : 22)), px, {halo: 0, w: 600, c: tc})); pen.text(g, num(v), cx, cut > 0 && H > 40 ? b - H + (small ? 11 : 18) : b - H - (small ? 9 : 16), small ? 14 : 20, {halo: 0, w: 600, c: cut > 0 && H > 40 ? '#5d2057' : tc}); }); pen.text(g, 'J', R.x + (small ? 9 : 18), R.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: C.soft});
  };
  const LOOP = {T: 9, up: 5};
  const grow = m => (still ? 1 : m.t % LOOP.T < .6 ? 0 : m.t % LOOP.T < .6 + LOOP.up ? ((m.t % LOOP.T) - .6) / LOOP.up : 1 - ease((m.t % LOOP.T - LOOP.T + .7) / .7));
  const half = m => { const {small} = m, Z = zone(m), W = Z.W * (small ? .46 : .44), x = Z.x0 + W + (small ? 4 : 14); return {Z, W, R: {x, y: Z.y0, w: Z.x1 - x, h: Z.H - (small ? 20 : 42)}}; };
  const flow = (g, w, h, m) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), u = grow(m), S = run(5, 20, u), G = geo2(m, Z.x0 + W / 2, W); cyl(g, m, G, S, {heat: u > 0 && u < 1 || still ? 1 : 0}); pen.text(g, small ? '방 300 K' : '방 300 K에서 열이 들어와요', Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#7a3512'});
    meters(g, m, R, [['방이 준|열', S.W, '#f0a468', HOTT], ['기체의|에너지 U', M.U, '#b9c3cc', NUM], ['추가 얻은|일', S.W, '#6fb089', WORK]], 4300); veil(g, m.A.x0, h);
  };
  /* 압력–부피 그래프와 네모들. u 까지 채운다 */
  const pv = (g, m, R, V, i, u, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = R.x + (small ? 30 : 56), r = R.x + R.w - (small ? 10 : 24), t = R.y + (small ? 26 : 46), b = R.y + R.h - (small ? 20 : 40), vm = o.vm || 24, X = v => l + (r - l) * v / vm, Y = p => b - (b - t) * p / 270, n = M.N[i], c = Array.from({length: 61}, (_, q) => { const v = 9.3 + (vm - 9.3) * q / 60; return [X(v), Y(M.press(v))]; });
    card(g, R.x, R.y, R.w, R.h); pen.text(g, small ? '압력 (kPa)' : '기체의 압력 (kPa)', R.x + (small ? 7 : 16), R.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: NUM}); for (const p of [100, 200]) { pen.line(g, [[l, Y(p)], [r, Y(p)]], '#eceff2', 1.2); pen.text(g, `${p}`, l - (small ? 4 : 8), Y(p), px, {al: 'right', halo: 0, c: C.soft}); } for (let v = 10; v <= vm; v += 10) pen.text(g, `${v}${v + 10 > vm ? ' L' : ''}`, X(v), b + (small ? 10 : 18), px, {halo: 0, c: C.soft});
    if (V > 10.01) { const S = Array.from({length: 41}, (_, q) => { const v = mix(10, V, q / 40); return [X(v), Y(M.press(v))]; }); pen.area(g, [[X(10), b], ...S, [X(V), b]], i === 0 ? 'rgba(194,58,43,.16)' : 'rgba(194,58,43,.2)'); if (n === Infinity) { const e = mix(10, V, u), Q = S.filter(q => q[0] <= X(e)); if (u > .01) pen.area(g, [[X(10), b], ...Q, [X(e), Y(M.press(e))], [X(e), b]], '#8cc3a0'); } else for (let q = 0; q < n; q++) { const d = (V - 10) / n, a = clamp(u * n - q, 0, 1), v0 = 10 + d * q; if (a > 0) { pen.box(g, X(v0), Y(M.press(v0 + d)), (X(v0 + d) - X(v0)) * a, b - Y(M.press(v0 + d)), 0, '#8cc3a0'); if (n < 9) pen.line(g, [[X(v0), b], [X(v0), Y(M.press(v0 + d))], [X(v0 + d * a), Y(M.press(v0 + d))], [X(v0 + d * a), b]], WORK, small ? 1 : 1.6); } } }
    pen.line(g, c, GG, small ? 2.4 : 4); pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', 1.7); return {X, Y, px, b, t, l, r};
  };
  const stairs = (g, w, h, m) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), T = 10.6, q = still ? 9 : m.t % T, i = q < 1.9 ? 1 : q < 3.6 ? 2 : q < 5.3 ? 3 : q < 7 ? 4 : 5, u = still ? 1 : clamp((q - [0, 0, 1.9, 3.6, 5.3, 7][i]) / (i > 4 ? 1.6 : 1.2), 0, 1), S = run(i, 20, u), G = geo2(m, Z.x0 + W / 2, W); cyl(g, m, G, S, {}); pen.text(g, `${WAY[i]} 덜기`, Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'});
    const P = pv(g, m, R, 20, i, u), cx = P.X(small ? 15 : 15); g.save(); g.globalAlpha = u >= 1 ? 1 : .45; pen.text(g, `${num(u >= 1 ? M.work(20, M.N[i]) : S.W)} J`, cx, P.Y(60), small ? 15 : 24, {w: 600, c: '#135c36', halo: 0}); g.restore(); pen.chip(g, small ? '곡선 1729 J' : '곡선 아래 1729 J', P.r, P.Y(small ? 246 : 226), P.px, {al: 'right', c: GG, W: w}); veil(g, m.A.x0, h);
  };
  /* U 에서 TS 를 빼면 F */
  const helm = (g, w, h, m) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), u = grow(m), S = run(5, 20, u), G = geo2(m, Z.x0 + W / 2, W), TS = M.drop(S.V), px = small ? 13 : 16; cyl(g, m, G, S, {heat: u > 0 && u < 1 ? .7 : 0, dome: 1}); pen.text(g, `기체의 부피 ${num(S.V)} L`, Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'}); card(g, R.x, R.y, R.w, R.h);
    const b = R.y + R.h - (small ? 24 : 44), t = R.y + (small ? 24 : 48), k = (b - t) / M.U, bw = R.w * (small ? .2 : .19), x1 = R.x + R.w * .25, x2 = R.x + R.w * (small ? .66 : .62), yF = t + TS * k; pen.line(g, [[R.x + 8, b], [R.x + R.w - 8, b]], '#8b97a2', 1.6);
    pen.box(g, x1 - bw / 2, t, bw, b - t, [4, 4, 0, 0], '#b9c3cc'); pen.text(g, 'U', x1, mix(t, b, .44), small ? 17 : 26, {halo: 0, w: 600, c: '#3d4a56'}); pen.text(g, num(M.U), x1, mix(t, b, .44) + (small ? 17 : 27), px, {halo: 0, w: 600, c: '#3d4a56'}); pen.text(g, '그대로', x1, b + (small ? 11 : 20), px, {halo: 0, w: 600, c: NUM});
    pen.box(g, x2 - bw / 2, yF, bw, b - yF, 0, '#c98fc2'); if (yF - t > 1) { pen.box(g, x2 - bw / 2, t, bw, yF - t, [4, 4, 0, 0], '#f4dff1'); g.strokeStyle = GG; g.lineWidth = 1.4; g.setLineDash([5, 4]); g.strokeRect(x2 - bw / 2, t, bw, yF - t); g.setLineDash([]); } pen.text(g, 'F', x2, mix(yF, b, .42), small ? 17 : 26, {halo: 0, w: 600, c: '#5e1a56'}); pen.text(g, num(M.U - TS), x2, mix(yF, b, .42) + (small ? 17 : 27), px, {halo: 0, w: 600, c: '#5e1a56'}); pen.text(g, 'U − TS', x2, b + (small ? 11 : 20), px, {halo: 0, w: 600, c: GG});
    if (TS > 150) { const X = x2 + bw / 2 + (small ? 7 : 14); pen.span(g, X, t, X, yF, GG, small ? 2 : 3.2, small ? 3 : 5); pen.text(g, small ? num(TS) : `TS ${num(TS)}`, X + (small ? 5 : 10), (t + yF) / 2, px, {al: 'left', halo: 0, w: 600, c: GG}); } pen.text(g, small ? 'J' : '에너지 (J), TS는 처음을 0으로', R.x + (small ? 9 : 16), R.y + (small ? 12 : 23), px, {al: 'left', halo: 0, w: 600, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 추를 모두 치우면 */
  const burst = (g, w, h, m) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), T = 7.6, q = still ? 5 : m.t % T, u = q < .7 ? 0 : q < 7 ? clamp((q - .7) / 2, 0, 1) : 1 - ease((q - 7) / .6), S = run(0, 20, u), G = geo2(m, Z.x0 + W / 2, W), TS = M.drop(S.V); cyl(g, m, G, S, {stop: 20}); pen.text(g, small ? '추를 모두 치워요' : '추를 치우면 빈 피스톤만 튀어 올라요', Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 15, {halo: 0, w: 600, c: '#4d3a28'});
    meters(g, m, R, [['얻은|일', 0, '#6fb089', WORK], ['기체의|에너지 U', M.U, '#b9c3cc', NUM], ['자유|에너지 F', M.U - TS, '#c98fc2', GG, TS]], 4300, {cut: 'rgba(194,58,43,.3)'}); if (TS > 1500) pen.chip(g, small ? '−1729' : '1729 J 놓침', R.x + R.w * .833, R.y + R.h - (small ? 38 : 62) - (M.U - TS / 2) * (R.h - (small ? 70 : 120)) / 4300, small ? 13 : 16, {c: LOSS, W: w}); veil(g, m.A.x0, h);
  };
  const tower = (g, w, h, m) => {
    const {small} = m, Z = zone(m), px = small ? 13 : 16, T = 9.4, q = still ? 8 : m.t % T, b = Z.y1 - (small ? 40 : 72), t = Z.y0 + (small ? 40 : 76), D = M.drop(20), k = (b - t) / D, end = still ? 0 : ease((q - T + .5) / .5), s = Z.W / 6; pen.fade(g, 0, 0, w, h, '#f5ece6', '#fbfaf8'); card(g, Z.x0, Z.y0, Z.W, Z.H); pen.line(g, [[Z.x0 + 8, t], [Z.x1 - 8, t]], GG, small ? 1.8 : 2.6, [7, 5]); pen.text(g, small ? 'F가 준 만큼 1729 J' : 'F가 준 만큼 1729 J, 얻을 수 있는 가장 큰 일', Z.x0 + (small ? 9 : 20), t - (small ? 24 : 46), px, {al: 'left', halo: 0, w: 600, c: GG}); pen.line(g, [[Z.x0 + 8, b], [Z.x1 - 8, b]], '#8b97a2', 1.6);
    for (let i = 0; i < 6; i++) { const u = (still ? 1 : ease((q - .4 - i * .75) / .7)) * (1 - end), W = M.work(20, M.N[i]), cx = Z.x0 + s * (i + .5), bw = s * .56, L = D - W; pen.box(g, cx - bw / 2, b - W * k * u, bw, W * k * u, 0, '#6fb089'); pen.box(g, cx - bw / 2, b - W * k * u - L * k * u, bw, L * k * u, 0, 'rgba(194,58,43,.3)'); const N = small ? [['빈', '곳'], ['한', '번'], ['2번'], ['4번'], ['8번'], ['아주', '많이']][i] : [WAY[i]]; N.forEach((n, j) => pen.text(g, n, cx, b + (small ? 12 : 24) + j * 15, px, {halo: 0, w: 600, c: '#4d3a28'}));
      if (u > .9) { if (W > 0) pen.text(g, num(W), cx, b - W * k * .5, small ? 14 : 21, {halo: 0, w: 600, c: '#0f4a2a'}); if (L * k > (small ? 15 : 24)) pen.text(g, num(L), cx, b - (W + L / 2) * k, small ? 14 : 20, {halo: 0, w: 600, c: '#8f2014'}); if (!small) pen.text(g, L < 1 ? '새 엔트로피 0' : `+${num(L / 300, 1)} J/K`, cx, t - 16, 15, {halo: 0, w: 600, c: LOSS}); } }
    if (!small) pen.text(g, '빨간 몫은 놓친 일, 위의 숫자는 그만큼 새로 생긴 엔트로피', Z.x0 + Z.W / 2, Z.y1 - 20, 15, {halo: 0, c: C.soft}); else pen.text(g, '빨간 몫은 놓친 일', Z.x1 - 9, t - 24, 13, {al: 'right', halo: 0, w: 600, c: LOSS}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기 */
  const G8 = m => { const {W, Z} = half(m); return geo2(m, Z.x0 + W / 2, W, {hV: 42, f: .68}); };
  const free2 = (g, w, h, m) => {
    const {small, s, ui} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), G = G8(m), i = clamp(round(s.n), 0, 5), key2 = `${round(s.V)},${i}`; if (m.mem.k2 !== key2) { m.mem.k2 = key2; m.mem.t2 = m.t; } const q = (m.t - (m.mem.t2 || 0)) % 7, u = still || m.hold ? 1 : q < .5 ? 0 : clamp((q - .5) / 3.2, 0, 1), S = run(i, s.V, u); cyl(g, m, G, S, {hV: 42, heat: S.up && i ? .9 : 0, stop: i === 0 && s.V > 10.5 ? s.V : 0});
    pen.text(g, `${WAY[i]} 덜기`, Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'}); const P = pv(g, m, R, s.V, i, u, {vm: 44}); if (u >= 1 && s.V > 10.5) { pen.chip(g, `일 ${num(WW(s))} J`, R.x + R.w - (small ? 8 : 20), P.Y(small ? 205 : 222), small ? 13 : 17, {al: 'right', c: WORK, W: w}); if (LO(s) > 1) pen.chip(g, `놓침 ${num(LO(s))} J`, R.x + R.w - (small ? 8 : 20), P.Y(small ? 160 : 185), small ? 13 : 17, {al: 'right', c: LOSS, W: w}); }
    for (const K of bulge.knobs(m)) pen.knob(g, K.x, K.y, WAT, 'y', m.hot === 'V' || m.hold === 'V', small ? 10 : 13); veil(g, m.A.x0, h);
  };
  /* 문제: 30 L 까지 한 번에 */
  const big = (g, w, h, m, on) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), G = geo2(m, Z.x0 + W / 2, W, {hV: 32, f: .66}), q = still ? 9 : m.t % 7, u = on ? (q < .5 ? 0 : q < 6.3 ? clamp((q - .5) / 2.2, 0, 1) : 1 - ease((q - 6.3) / .6)) : 0, S = run(1, 30, u); cyl(g, m, G, S, {hV: 32, heat: S.up ? 1 : 0}); pen.text(g, '10 L → 30 L, 한 번에', Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'});
    if (on) { const P = pv(g, m, R, 30, 1, u, {vm: 34}); if (u >= 1) { pen.text(g, '1663 J', P.X(20), P.Y(40), small ? 15 : 24, {halo: 0, w: 600, c: '#135c36'}); pen.chip(g, '83 kPa × 20 L', P.X(small ? 24 : 25), P.Y(small ? 190 : 196), P.px, {c: WORK, W: w}); } }
    else { const P = pv(g, m, R, 10, 1, 0, {vm: 34}); pen.line(g, [[P.X(30), P.Y(M.press(30))], [P.X(30), P.b]], GG, 1.6, [4, 4]); pen.dot(g, P.X(10), P.Y(M.press(10)), small ? 5 : 8, GG); pen.dot(g, P.X(30), P.Y(M.press(30)), small ? 5 : 8, GG); } veil(g, m.A.x0, h);
  };
  /* 문제: 90% 를 넘는 가장 적은 횟수 */
  const goal = (g, w, h, m, on) => {
    const {small, s, ui} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), i = on ? 3 : clamp(round(s.n), 0, 5), go = on || ui.wait === 0, u = !go ? 0 : still ? 1 : on ? clamp((m.t % 7 - .4) / 3, 0, 1) : clamp(m.t / 2.4, 0, 1), S = run(i, 20, u), G = geo2(m, Z.x0 + W / 2, W); cyl(g, m, G, S, {heat: S.up && i ? 1 : 0, stop: i === 0 ? 20 : 0}); pen.text(g, `${WAY[i]} 덜기`, Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'});
    const b = R.y + R.h - (small ? 24 : 44), t = R.y + (small ? 34 : 64), D = M.drop(20), k = (b - t) / D, cx = R.x + R.w * .5, bw = R.w * .3; card(g, R.x, R.y, R.w, R.h); pen.text(g, small ? '얻은 일 (J)' : '얻은 일 (J)', R.x + (small ? 8 : 18), R.y + (small ? 13 : 24), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: WORK}); pen.box(g, cx - bw / 2, t, bw, b - t, 3, '#eef1f4'); if (S.W > 1) pen.box(g, cx - bw / 2, b - S.W * k, bw, S.W * k, 3, '#6fb089'); for (const [v, c, tx] of [[D, GG, '1729'], [D * .9, LOSS, '90%']]) { pen.line(g, [[cx - bw * .8, b - v * k], [cx + bw * .8, b - v * k]], c, small ? 1.8 : 2.6, [6, 4]); pen.text(g, tx, cx + bw * .86, b - v * k + (v < D ? (small ? 3 : 2) : -2), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c}); }
    if (go && u >= 1) pen.text(g, `${num(S.W / D * 100)}%`, cx, b - S.W * k / 2, small ? 18 : 28, {halo: 0, w: 600, c: '#0f4a2a'}); pen.line(g, [[R.x + 8, b], [R.x + R.w - 8, b]], '#8b97a2', 1.6); veil(g, m.A.x0, h);
  };
  /* 문제: 열린 그릇과 단단한 통 */
  const open = (g, w, h, m, on) => {
    const {small} = m, {Z, yf} = lab(g, w, h, m), t = still ? 2 : m.t, k = Z.H / 430 * (on ? 1 : 1.22), W = Z.W / 2, bub = (x, y, B, H, n) => { for (let i = 0; i < n; i++) { const q = still ? i / n : (t * (.3 + .25 * rnd(i, 31)) + rnd(i, 32)) % 1; pen.dot(g, x + B * (.1 + .8 * rnd(i, 33)), y - H * q, (small ? 2 : 4) * (.6 + q * .7), 'rgba(255,255,255,.9)'); } }, u = still ? 1 : key(t, [[0, 0], [.8, 0], [4.6, 1], [7, 1], [7.8, 0]]);
    const beaker = cx => { const B = 190 * k * (small ? .9 : 1), x = cx - B / 2, y = yf - 4, H = 250 * k, L = 110 * k, lid = y - L - (26 + 74 * u) * k; for (let i = 0; i < (small ? 14 : on ? 22 : 40); i++) { const r = small ? 2 : 3.4; pen.dot(g, cx + (tri(rnd(i, 41) + t * .07 * (1 + rnd(i, 42))) - .5) * B * (on ? 1.5 : 2.4), Z.y0 + (small ? 30 : 56) + (lid - 8 * k - Z.y0 - (small ? 30 : 56)) * tri(rnd(i, 43) + t * .13 * (1 + rnd(i, 44))), r, '#9db7cf'); } pen.fade(g, x, lid, B, y - L - lid, '#fbeedd', '#f9e2c6'); pen.fade(g, x, y - L, B, L, '#cfe3f5', '#9fc8e8'); bub(x, y, B, L, small ? 12 : 18); pen.box(g, x + B * .3, y - 12 * k, B * .4, 12 * k, 3, '#f5f0e6'); pen.line(g, [[x, y - H], [x, y], [x + B, y], [x + B, y - H]], '#8fabc0', small ? 2.4 : 4.4); pen.box(g, x + 2, lid - 8 * k, B - 4, 8 * k, 2, '#7d8a97'); for (const e of [-1, 1]) pen.arrow(g, cx + e * B * .28, lid - 46 * k, cx + e * B * .28, lid - 12 * k, WAT, small ? 3.4 : 6); return {lid, B}; };
    const bomb = cx => { const B = 190 * k * (small ? .9 : 1), x = cx - B / 2, y = yf - 15 * k, H = 215 * k, L = 110 * k, wl = 15 * k; pen.box(g, x - wl, y - H - wl, B + wl * 2, H + wl * 2, 14 * k, '#7f8b97'); pen.box(g, x, y - H, B, H, 6 * k, '#f9e2c6'); pen.fade(g, x, y - L, B, L, '#cfe3f5', '#9fc8e8'); bub(x, y, B, L, small ? 12 : 18); pen.box(g, x + B * .3, y - 12 * k, B * .4, 12 * k, 3, '#f5f0e6'); for (const e of [-1, 1]) pen.box(g, cx + e * B * .36 - 7 * k, y - H - wl - 9 * k, 14 * k, 9 * k, 2, '#5c6873'); const r = 26 * k, gy = y - H - wl - r; pen.dot(g, cx, gy, r, '#fff'); frame(g, cx - r, gy - r, r * 2, r * 2, r, '#5c6873', small ? 2 : 4); const a = mix(-2.4, .2, u); pen.line(g, [[cx, gy], [cx + r * .7 * cos(a), gy + r * .7 * sin(a)]], C.red, small ? 1.8 : 3); };
    if (on) { bomb(Z.x0 + W * .5); beaker(Z.x0 + W * 1.5); [['부피가 그대로면 F', NUM], ['압력이 그대로면 G', GG]].forEach(([s, c], i) => pen.chip(g, s, Z.x0 + W * (i + .5), Z.y0 + (small ? 14 : 26), small ? 13 : 18, {c: i ? GG : '#3d4a56', W: w})); pen.text(g, small ? '공기를 밀어요' : '공기를 밀어내는 데 PΔV를 써요', Z.x0 + W * 1.5, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'}); pen.text(g, small ? '밀 것이 없어요' : '밀어낼 것이 없어요', Z.x0 + W * .5, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'}); }
    else { beaker(Z.x0 + Z.W / 2); pen.text(g, small ? '1기압, 300 K' : '위에서는 늘 1기압의 공기가 눌러요. 방은 300 K', Z.x0 + Z.W / 2, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'}); } veil(g, m.A.x0, h);
  };
  /* 문제: 열을 모두 일로 */
  const whole = (g, w, h, m, on) => {
    const {small} = m, {yf} = lab(g, w, h, m), {Z, W, R} = half(m), T = on ? 10.4 : LOOP.T, q = still ? (on ? 9.4 : 7) : m.t % T, a = on ? (q < .5 ? 0 : q < 4 ? (q - .5) / 3.5 : q < 5 ? 1 : q < 8.5 ? 1 - (q - 5) / 3.5 : 0) : grow(m), ret = on && q >= 5, S = run(5, 20, a), G = geo2(m, Z.x0 + W / 2, W), Wd = M.drop(20); if (on && q > 9.9 && !still) m.mem.fade = 1; cyl(g, m, G, S, {heat: !ret && a > 0 && a < 1 || (still && !on) ? 1 : 0}); if (ret && a > 0 && !still) heat(g, G.cx - G.B / 2, G.yb - S.V * G.k, G.B, S.V * G.k, 1, 1, m, small ? 16 : 34);
    pen.text(g, ret ? (a > 0 ? '되누르며 열을 버려요' : '처음으로 돌아왔어요') : small ? '방 300 K' : '방의 열로 추를 올려요', Z.x0 + W / 2 - W * .1, yf + (small ? 9 : 18), small ? 13 : 16, {halo: 0, w: 600, c: '#4d3a28'});
    const o1 = ret ? Wd : S.W, back = ret ? Wd - S.W : 0; meters(g, m, R, on ? [['받은|열', o1, '#f0a468', HOTT], ['버린|열', back, '#9fc0ea', WAT], ['남은|일', max(0, o1 - back), '#6fb089', WORK]] : [['받은|열', S.W, '#f0a468', HOTT], ['얻은|일', S.W, '#6fb089', WORK]], 2100); veil(g, m.A.x0, h);
  };

  const bulge = {
    k: '얻는 일', nick: '꺼내 쓸 수 있는 일',
    s: {V: 20, n: 1}, b: {V: 20, n: 1}, act: 'n', cols: '1.1fr 1.1fr 1.1fr',
    n: {
      V: {i: 1, at: [0, 0], n: '부풀어 오른 부피', u: 'L', min: 10, max: 40, step: 1, x0: 10, c: WAT},
      n: {i: 1, at: [0, 1], n: '추를 덜어 내는 횟수', u: '', min: 0, max: 5, step: 1, c: '#4f7d5c', fmt: v => WAY[clamp(round(v), 0, 5)], tag: () => ''},
      F: {at: [1, 0], n: 'F가 준 만큼', u: 'J', c: GG, f: dF, lo: () => 0, hi: () => 3600, tag: (s, b) => (s.V === b.V ? '' : Flow.times(dF(s) / max(1, dF(b)))), e: s => `2494 J × ln(${tint(WAT, `${num(s.V)}/10`)})`},
      W: {at: [1, 1], n: '얻은 일', u: 'J', c: WORK, f: WW, lo: () => 0, hi: () => 3600, tag: () => '', e: s => { const n = NN(s); return n === 0 ? '들어 올린 추가 없어요' : n === Infinity ? '곡선 아래의 넓이' : n === 1 ? `${num(M.press(s.V))} kPa × ${tint(WAT, `${num(s.V - 10)} L`)}` : `네모 ${n}개의 넓이`; }},
      x: {at: [2, .5], n: '놓친 일', u: 'J', c: LOSS, f: LO, lo: () => 0, hi: () => 3600, tag: () => '', e: s => (LO(s) < 1 ? '하나도 놓치지 않았어요' : `300 K × 새로 생긴 ${num(LO(s) / 300, 1)} J/K`)},
    },
    l: [['V', 'F'], ['V', 'W'], ['n', 'W', '잘게 나눌수록 많아요'], ['F', 'x'], ['W', 'x']],
    enter(m) { m.mem.own = 0; m.mem.k2 = ''; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const G = G8(m); return [{id: 'V', x: G.cx - G.B * .5 - (m.small ? 1 : 3), y: G.yb - m.s.V * G.k, r: m.small ? 28 : 38}]; },
    pull(m, id, x, y) { const G = G8(m); m.mem.own = 1; m.set({V: clamp(round((G.yb - y) / G.k), 10, 40)}, 'V'); },
    steps: [
      {
        k: '예상', h: '추를 어떻게 덜어야<br>일을 더 많이 얻을까요?', p: '온도가 300 K으로 일정한 방에서 기체 1몰이 추를 받치고 있어요. 추를 절반 덜면 10 L에서 20 L로 부풀며 남은 추를 들어 올려요. 한 번에 덜 때와 여덟 번에 나눠 덜 때를 견주어 보세요.',
        s: {V: 20, n: 1}, show: [], fix: 1, ui: {duel: 1}, ask: ['한 번에 덜 때', '똑같다', '조금씩 덜 때'],
        a: {h: '조금씩 덜 때<br>더 많이 얻어요', s: {n: 4}, show: ['W'], ui: {duel: 2}, p: ['세게 튀어 오르니 많을 것 같지요. 그런데 추를 미리 다 덜어서 가벼운 추만 올라갔어요.', '처음과 나중은 똑같아요. 하지만 나눠 덜면 추가 높은 선반에도 남아서 일이 더 많아요.', '맞아요. 조금씩 덜면 높은 선반에도 추가 남아요. 들어 올린 추의 무게와 높이가 얻은 일이에요.']},
        go: '이 일은 어디서 왔을까요?',
      },
      {
        k: '열', h: '기체의 에너지는 그대로인데<br>일을 했어요', p: '온도가 그대로라 이상 기체의 내부 에너지 U는 변하지 않아요. 기체가 추를 밀며 쓴 만큼을 방이 열로 채워 줘요. 일은 방에서 온 셈이에요.',
        s: {V: 20, n: 5}, show: ['W'], lit: ['V', 'n', 'W'], fix: 1, ui: {flow: 1},
      },
      {
        k: '계단', h: '잘게 나눌수록 한계에<br>가까워져요', p: '초록 네모의 넓이가 얻은 일이에요. 빨간 틈은 추가 너무 가벼워서 놓친 몫이에요. 아주 조금씩 덜면 틈이 사라지고 곡선 아래 넓이인 1729 J을 다 얻어요.',
        s: {V: 20, n: 5}, show: ['W'], lit: ['n', 'W'], fix: 1, ui: {stairs: 1},
      },
      {
        k: 'F', h: '꺼내 쓸 수 있는 몫은<br>F만큼이에요', p: '<b>F = U − TS</b>예요. 부풀면 U는 그대로인데 엔트로피가 커져 TS만큼 F가 줄어요. 온도가 일정할 때 F가 준 만큼이 얻을 수 있는 가장 큰 일이에요. 그래서 자유 에너지라고 해요.',
        s: {V: 20, n: 5}, show: ['F', 'W'], lit: ['V', 'F'], fix: 1, ui: {helm: 1},
      },
      {
        k: '갑자기', h: '빈 곳으로 퍼지면<br>하나도 못 얻어요', p: '추를 모두 치우면 빈 피스톤만 튀어 올라요. 기체의 나중 모습은 천천히 부풀 때와 같고 F도 똑같이 1729 J 줄었어요. 일을 시킬 기회만 사라졌어요.',
        s: {V: 20, n: 0}, show: ['F', 'W', 'x'], lit: ['n', 'W', 'x'], fix: 1, ui: {burst: 1},
      },
      {
        k: '합치기', h: '얻은 일과 놓친 일을<br>더하면 늘 F가 준 만큼', p: '빨리 부풀수록 놓치는 일이 많아져요. 놓친 일을 300 K으로 나누면 그때 새로 생긴 엔트로피예요. 새로 생긴 엔트로피가 없을 때만 1729 J을 다 얻어요.',
        s: {V: 20, n: 1}, fix: 1, ui: {tower: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.V < 10.5 ? '부풀지 않으면<br>일도 없어요' : `${WAY[clamp(round(s.n), 0, 5)]} ${s.n ? '덜어 ' : '부풀려 '}${num(s.V)} L가 되면<br>${num(WW(s))} J을 얻어요`), p: '피스톤을 끌어 나중 부피를 정하고 추를 덜어 내는 횟수도 바꿔 보세요. 기체와 방의 온도는 늘 300 K이에요. <b>dF = −S dT − P dV</b>',
        s: {V: 30, n: 2}, b: {V: 20, n: 1}, act: 'n', ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '한 번에 30 L로 부풀 때<br>얻는 일은?', p: '300 K의 기체 1몰이 10 L에서 시작해요. 30 L에서 균형이 맞을 만큼만 추를 남기고 한 번에 덜어요. RT = 2494 J이에요.',
            s: {V: 30, n: 1}, b: {V: 30, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {big: 1}, after: {big: 2}, then: m => { m.t = 0; }, ask: ['약 1660 J', '약 2740 J', '0 J'], ok: 0,
            yes: '맞았어요. 약 1660 J이에요', yp: '나중 압력은 2494 ÷ 30 = 83 kPa이에요. 83 kPa로 20 L를 밀어냈으니 83.1 × 20 = 1663 J이에요. 천천히 했다면 2494 × ln 3 = 2740 J이었어요.',
            why: ['', '아주 조금씩 덜 때의 가장 큰 일이에요. 이번에는 내내 나중 압력만 밀어냈어요.', '추를 모두 치웠을 때의 값이에요. 이번에는 남은 추가 올라가요.'],
          },
          {
            h: '가장 큰 일의 90%를<br>가장 적은 횟수로 얻으세요', p: '10 L에서 20 L로 부풀려요. 추를 덜어 내는 횟수를 정하고 부풀려 보세요.',
            s: {V: 20, n: 1}, b: {V: 20, n: 1}, show: [], lit: ['n'], fix: ['V'], ui: {goal: 1, wait: 1}, btn: '부풀리기', throw: () => 3, after: {goal: 2, wait: 0}, then: m => { m.t = 0; },
            ok: m => m.s.n === 3, yes: '맞았어요. 4번이에요', yp: '네모 네 개는 2494 × (2.5/12.5 + 2.5/15 + 2.5/17.5 + 2.5/20) = 1583 J이에요. 가장 큰 일 1729 J의 92%예요. 두 번이면 84%에 그쳐요.',
            no: ({s}) => (s.n < 3 ? `${num(M.work(20, NN(s)) / M.drop(20) * 100)}%를 얻었어요. 더 잘게 나눠 보세요.` : `${num(M.work(20, NN(s)) / M.drop(20) * 100)}%나 얻었어요. 횟수를 더 줄일 수 있어요.`),
          },
          {
            h: '뚜껑이 떠 있는 그릇에서는<br>무엇이 줄어들까요?', p: '300 K 방의 그릇 속에서 기체가 생겨 뚜껑을 밀어 올려요. 온도와 압력이 일정할 때 저절로 일어나는 변화에서 늘 줄어드는 값은 무엇일까요?',
            s: {V: 20, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {open: 1}, after: {open: 2}, then: m => { m.t = 0; }, ask: ['내부 에너지 U', 'F = U − TS', 'G = U − TS + PV'], ok: 2,
            yes: '맞았어요. G예요', yp: '부피가 늘며 공기를 밀어내는 데 PΔV를 써요. 그 몫까지 넣은 것이 G예요. 단단한 통처럼 부피가 그대로면 밀어낼 것이 없어 F로 충분해요.',
            why: ['열이 드나들 수 있어서 U는 늘어나기도 해요. 얼음은 열을 받으며 녹아요.', '부피가 일정할 때 쓰는 값이에요. 이 그릇은 공기를 밀어내며 부풀어요.', ''],
          },
          {
            h: '받은 열을 모두 일로 바꿨어요<br>제2법칙에 어긋날까요?', p: '아주 천천히 부푸는 기체는 방에서 받은 열 1729 J을 모두 일로 바꿔요. 열을 모두 일로 바꾸는 기관은 없다고 했는데 어찌 된 일일까요?',
            s: {V: 20, n: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {whole: 1}, after: {whole: 2}, then: m => { m.t = 0; }, ask: ['어긋나니 불가능하다', '기체가 부푼 채 남았다', '기체가 식어서 괜찮다'], ok: 1,
            yes: '맞았어요. 부푼 채로 남아서예요', yp: '제2법칙이 막는 것은 처음으로 되돌아오며 되풀이하는 기관이에요. 같은 온도에서 되누르면 얻은 일 1729 J을 모두 써서 열로 버려야 해요. 남는 일은 0이에요.',
            why: ['한 번만이라면 정말로 모두 바꿀 수 있어요. 기체의 처음과 나중을 견주어 보세요.', '', '방이 열을 채워 줘서 온도는 내내 300 K이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.duel) return duel(g, w, h, m, ui.duel > 1);
      if (ui.flow) return flow(g, w, h, m);
      if (ui.stairs) return stairs(g, w, h, m);
      if (ui.helm) return helm(g, w, h, m);
      if (ui.burst) return burst(g, w, h, m);
      if (ui.tower) return tower(g, w, h, m);
      if (ui.big) return big(g, w, h, m, ui.big > 1);
      if (ui.goal) return goal(g, w, h, m, ui.goal > 1);
      if (ui.open) return open(g, w, h, m, ui.open > 1);
      if (ui.whole) return whole(g, w, h, m, ui.whole > 1);
      free2(g, w, h, m);
    },
  };
  Flow.add('X31-01', {parts: [melting, bulge]});
})();
