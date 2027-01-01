/* X53-02 계단 퍼텐셜: 높이가 갑자기 바뀌는 곳에서 확률 파동이 나뉘고, 높은 계단 속으로 조금 스며든다.
   파동 뭉치와 물결은 모두 X53-02-model.js 의 정확한 해로 그린다. 시간은 크게 늘려 보인다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X53_02;
  const {min, max, abs, round, floor, PI, sin, cos, exp, sqrt, hypot} = Math, TAU = PI * 2;
  const EN = C.blue, STEP = C.orange, STEPT = C.orangeT, WAVE = C.plum, BACK = C.red, OVER = C.green, INK = '#46596a';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 정해 둔 [초, 값] 사이를 부드럽게 잇고 되풀이한다 */
  const key = (t, Q) => { const T = Q[Q.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < Q.length - 2 && u >= Q[i + 1][0]) i++; return mix(Q[i][1], Q[i + 1][1], ease((u - Q[i][0]) / (Q[i + 1][0] - Q[i][0]))); };
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f3f2fb', '#fdfdff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,255,1)'); s.addColorStop(1, 'rgba(253,253,255,0)'); g.fillStyle = '#fdfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,100,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const pc = v => (v >= 99.95 ? '100' : v >= 10 ? num(v) : v >= 1 ? trim(v, 1) : v >= .01 ? trim(v, 2) : v > 0 ? trim(v, 4) : '0');

  /* ── 에너지 그림의 자리 ── lo…hi 는 세로로 담을 에너지, wide 는 가로로 담을 길이(nm), at 은 계단의 자리 */
  const frame = (m, o) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), W = x1 - x0, foot = small ? 27 : 48, bot = h - (small ? 3 : 10), y0 = bot - foot, top = A.y0 + (small ? 4 : 14), H = y0 - top, ev = H * o.part / (o.hi - o.lo), xw = x0 + W * (o.at || .52), nm = W / o.wide;
    return {x0, x1, W, foot, bot, y0, top, H, ev, xw, nm, Y: e => y0 - (e - o.lo) * ev, X: x => xw + x * nm};
  };
  /* 바닥과 계단. 높이는 에너지(퍼텐셜)다 */
  const stairs = (g, m, G, V) => {
    const a = G.Y(0), b = G.Y(V), s = g.createLinearGradient(0, b, 0, G.bot);
    pen.box(g, G.x0, a, G.xw - G.x0 + 1, G.bot - a, [5, 0, 0, 5], '#dbe2ee');
    s.addColorStop(0, '#f8cfa2'); s.addColorStop(1, '#fbe6cf');
    pen.box(g, G.xw, b, G.x1 - G.xw, G.bot - b, [0, 5, 5, 0], s);
    pen.line(g, [[G.x0, a], [G.xw, a], [G.xw, b], [G.x1, b]], '#a5835f', m.small ? 2 : 3);
  };
  const level = (g, m, G, E) => pen.line(g, [[G.x0, G.Y(E)], [G.x1, G.Y(E)]], EN, m.small ? 1.3 : 2, [6, 6]);

  /* ── 파동 뭉치 ── */
  let pk = null;
  const packOf = (E, V) => { const k = E.toFixed(3) + V.toFixed(3); if (!pk || pk.k !== k) pk = {k, P: M.pack(E, V, 1.5, -5.6)}; return pk.P; };
  const LOOP = 7.6;
  /* u: 부딪치는 때를 1 로 본 시각. 나뉜 뒤에는 천천히 멀어진다 */
  const when = t => { const q = t % LOOP; return q < 4.6 ? mix(.1, 1.72, q / 4.6) : mix(1.72, 1.95, (q - 4.6) / (LOOP - 4.6)); };
  const drawPack = (g, m, G, E, V, u, a0) => {
    const P = packOf(E, V), d = m.small ? 1.5 : 2, h = d / G.nm, lo = Math.floor((G.xw - G.x0) / d), hi = Math.floor((G.x1 - G.xw) / d), n = lo + hi + 1, y = G.Y(E);
    const q = M.density(P, u * 5.6 / P.v1, -lo * h, h, n), k = a0 * sqrt(TAU) * 1.5, pts = [];
    for (let i = 0; i < n; i++) pts.push([G.xw + (i - lo) * d, y - q[i] * k]);
    pen.area(g, [[pts[0][0], y], ...pts, [pts[n - 1][0], y]], 'rgba(160,58,148,.34)');
    pen.line(g, pts, WAVE, m.small ? 1.5 : 2.2);
  };
  const loopPack = (g, m, G, E, V, a0, o = {}) => {
    const q = m.t % LOOP, u = still ? (o.before ? .35 : 1.85) : o.before ? key(m.t, [[0, .1], [2.6, .37], [4.2, .37], [4.21, .1]]) : when(m.t), al = still ? 1 : o.before ? min(1, (m.t % 4.21) / .4, (4.21 - m.t % 4.21) / .4) : min(1, q / .4, (LOOP - q) / .4);
    g.save(); g.globalAlpha *= max(.12, al); drawPack(g, m, G, E, V, u, a0); g.restore();
    return u;
  };
  const split = (g, m, G, E, V, u) => {
    const px = m.small ? 14 : 18, y = G.bot - G.foot * .45, r = M.R(E, V) * 100, on = u > 1.4, c = on ? 1 : .35, n = Math.abs(r - 100) < 1e-6;
    g.save(); g.globalAlpha *= c;
    pen.text(g, `되돌아옴 ${pc(r)}%`, (G.x0 + G.xw) / 2, y, px, {halo: 0, w: 600, c: BACK});
    pen.text(g, `넘어감 ${n ? 0 : r < .05 ? '약 100' : pc(100 - r)}%`, (G.xw + G.x1) / 2, y, px, {halo: 0, w: 600, c: OVER});
    g.restore();
  };
  const names = (g, m, G, E, V, low) => {
    const px = m.small ? 13 : 15, gap = G.Y(0) - G.Y(E);
    if (gap > (m.small ? 26 : 34)) pen.text(g, `전자의 에너지 ${trim(E, 1)} eV`, G.x0 + 5, low ? G.Y(0) - (m.small ? 11 : 18) : G.Y(E) + (m.small ? 11 : 15), px, {al: 'left', halo: 0, c: EN});
    if (G.y0 - G.Y(V) > (m.small ? 20 : 30)) pen.text(g, `계단의 높이 ${trim(V, 1)} eV`, G.x1 - 6, low ? G.Y(0) - (m.small ? 11 : 18) : G.Y(V) + (m.small ? 12 : 18), px, {al: 'right', halo: 0, c: STEPT});
    else if (G.Y(V) - G.Y(E) > 40) pen.text(g, `계단의 높이 ${trim(V, 1).replace('-', '−')} eV`, G.x1 - 6, G.Y(V) - (m.small ? 12 : 18), px, {al: 'right', halo: 0, c: STEPT});
  };

  /* ── 공 ── 높이에 맞는 빠르기로 구른다 */
  const ramp = (x, V) => V * ease((x + .6) / 1.2);
  let track = null;
  const rolling = (E, V, L) => { const k = [E, V, L].join(); if (!track || track.k !== k) { const p = []; let x = -L; while (x < L && p.length < 4000) { p.push(x); x += L / 260 * sqrt(max(.01, E - ramp(x, V)) / E); } track = {k, p}; } return track.p; };
  const ballScene = (g, m, G, E, V) => {
    const {small} = m, L = 5, sx = (G.x1 - G.xw) / L, X = x => G.xw + x * sx, r = small ? 11 : 20, pts = [];
    for (let x = -6; x <= 5; x += .05) pts.push([clamp(X(x), G.x0, G.x1), G.Y(ramp(x, V))]);
    pen.area(g, [...pts, [G.x1, G.bot], [G.x0, G.bot]], '#f6dcbd'); pen.line(g, pts, '#a5835f', small ? 2 : 3);
    level(g, m, G, E); pen.text(g, small ? '공의 에너지' : '공의 에너지로 오를 수 있는 높이', G.x0 + 5, G.Y(E) - (small ? 11 : 16), small ? 13 : 15, {al: 'left', halo: 0, c: EN});
    const p = rolling(E, V, L * .92), T = 5.2, u = still ? .86 : min(1, (m.t % T) / 4.2), x = p[min(p.length - 1, floor(u * p.length))], sl = (ramp(x + .02, V) - ramp(x - .02, V)) / .04 * G.ev / sx, q = hypot(1, sl), cx = X(x) - sl / q * r, cy = G.Y(ramp(x, V)) - r / q, v = sqrt((E - ramp(x, V)) / E);
    g.save(); g.globalAlpha *= still ? 1 : max(.1, min(1, (m.t % T) / .3, (T - m.t % T) / .3));
    pen.ball(g, cx, cy, r, '#7c8ba0'); g.beginPath(); g.arc(cx, cy, r * .62, x * 2.2, x * 2.2 + 1.5); g.strokeStyle = '#fff'; g.lineWidth = small ? 2 : 3; g.stroke();
    if (abs(x) > .7 || still) { const a = v * (small ? 44 : 96), y = cy - r - (small ? 10 : 16); pen.arrow(g, cx - a / 2, y, cx + a / 2, y, EN, small ? 3 : 5); }
    g.restore();
    const y = G.bot - G.foot * .45, px = small ? 14 : 18;
    pen.text(g, '빠르기 1', (G.x0 + G.xw) / 2, y, px, {halo: 0, w: 600, c: EN}); pen.text(g, `빠르기 ${trim(M.ratio(E, V), 2)}, 모두 넘어감`, (G.xw + G.x1) / 2, y, px, {halo: 0, w: 600, c: OVER});
  };

  /* ── 한 에너지의 물결 ── f(x) 를 계단 앞뒤로 그린다 */
  const curve = (g, G, y, a, f, c, w, from = -1e9, to = 1e9) => { const P = []; for (let p = max(G.x0, G.X(from)); p <= min(G.x1, G.X(to)) + .01; p += 1.5) P.push([p, y - a * f((p - G.xw) / G.nm)]); pen.line(g, P, c, w); };
  const longer = (g, m, G, E, V) => {
    const {small} = m, y = G.Y(E), a = G.H * .15, f = still ? .7 : m.t * 2.4, k = M.k1(E), q = M.k2(E, V);
    curve(g, G, y, a, x => cos(k * x - f), WAVE, small ? 2 : 3.2, -1e9, 0); curve(g, G, y, a, x => cos(q * x - f), WAVE, small ? 2 : 3.2, 0);
    const yy = y - a - (small ? 9 : 16), l1 = TAU / k * G.nm, l2 = TAU / q * G.nm, c1 = (G.x0 + G.xw) / 2, c2 = (G.xw + G.x1) / 2, px = small ? 13 : 16;
    pen.span(g, c1 - l1 / 2, yy, c1 + l1 / 2, yy, INK, 2.5, 5); pen.span(g, c2 - l2 / 2, yy, c2 + l2 / 2, yy, INK, 2.5, 5);
    pen.chip(g, `${num(TAU / k, 2)} nm`, c1, yy - (small ? 15 : 22), px, {c: INK}); pen.chip(g, `${num(TAU / q, 2)} nm`, c2, yy - (small ? 15 : 22), px, {c: INK});
    pen.text(g, '물결 하나의 길이', (c1 + c2) / 2 - (small ? 6 : 0), yy - (small ? 15 : 22), small ? 13 : 15, {halo: 0, c: C.soft});
  };
  /* 되돌아오는 파를 조금씩 더하면 이음매의 꺾임이 펴진다 */
  const joint = (g, m, G, E, V) => {
    const {small} = m, T = 8, q = m.t % T, rho = still ? 1 : key(m.t, [[0, 0], [1.4, 0], [3.6, 1], [7.4, 1], [T, 0]]), f0 = .9, f = still ? f0 : f0 + TAU * 2 * ease((q - 4) / 3.2), k = M.k1(E), b = M.k2(E, V), r = M.solve(E, V).r[0] * rho, a = G.H * (small ? .24 : .2), y = G.top + G.H * .42, v = (1 + r) * cos(f);
    const L = x => cos(k * x - f) + r * cos(k * x + f), D = x => (1 + r) * cos(b * x - f);
    pen.line(g, [[G.x0, y], [G.x1, y]], '#b9c3d0', 1.4);
    pen.line(g, [[G.xw, G.top + 2], [G.xw, G.Y(V)]], '#a5835f', 1.6, [5, 5]);
    curve(g, G, y, a, x => r * cos(k * x + f), 'rgba(194,58,43,.55)', small ? 1.6 : 2.4, -1e9, 0);
    curve(g, G, y, a, L, WAVE, small ? 2.4 : 3.8, -1e9, 0); curve(g, G, y, a, D, WAVE, small ? 2.4 : 3.8, 0);
    /* 이음매의 두 기울기 */
    const s1 = k * (1 - r) * sin(f) * a / G.nm, s2 = b * (1 + r) * sin(f) * a / G.nm, l = small ? 34 : 78, yj = y - a * v, tan = (s, d, c) => { const n = hypot(1, s); pen.line(g, [[G.xw, yj], [G.xw + d * l / n, yj - d * s * l / n]], c, small ? 3.4 : 5.5); };
    tan(s1, -1, EN); tan(s2, 1, STEP); pen.dot(g, G.xw, yj, small ? 4 : 6.5, '#fff'); pen.dot(g, G.xw, yj, small ? 2.6 : 4.5, C.ink);
    const px = small ? 13 : 16, ok = rho > .995;
    pen.chip(g, ok ? '매끄럽게 이어져요' : rho < .005 ? '이음매가 꺾여요' : '꺾임이 펴져요', (G.xw + G.x1) / 2, G.y0 - G.H * .09, px, {c: ok ? OVER : BACK, W: m.w});
    pen.text(g, `되돌아오는 파 ${num(r, 2)}`, (G.x0 + G.xw) / 2, G.bot - G.foot * .45, px + 1, {halo: 0, w: 600, c: BACK});
    pen.text(g, `너머의 파 ${num(1 + r, 2)}`, (G.xw + G.x1) / 2, G.bot - G.foot * .45, px + 1, {halo: 0, w: 600, c: WAVE});
  };
  /* R 을 에너지에 따라 */
  const plotR = (g, m) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 50 : 74), x1 = w - (small ? 14 : 44), y1 = h - (small ? 38 : 66), y0 = A.y0 + (small ? 12 : 34), V = 3, X = e => x0 + e / 12 * (x1 - x0), Y = r => y1 - r * (y1 - y0), px = small ? 13 : 15;
    card(g, A.x0 + (small ? 4 : 10), A.y0 + (small ? 0 : 8), w - A.x0 - (small ? 8 : 30), h - A.y0 - (small ? 3 : 18));
    pen.box(g, X(0), y0, X(V) - X(0), y1 - y0, 0, 'rgba(240,176,110,.2)');
    for (const r of [0, .5, 1]) { pen.line(g, [[x0, Y(r)], [x1, Y(r)]], r ? '#e3e8ef' : '#9aa7b5', r ? 1 : 1.6); pen.text(g, `${r * 100}%`, x0 - 6, Y(r), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const e of [3, 4, 6, 9, 12]) pen.text(g, `${e}`, X(e), y1 + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    pen.text(g, '전자의 에너지(eV)', x1, y1 + (small ? 27 : 41), px, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, small ? '넘지 못함' : '계단(3 eV)보다 낮음', X(1.5), Y(.5) - (small ? 12 : 16), small ? 13 : 14, {halo: 0, c: STEPT});
    pen.line(g, [[X(0), Y(1)], [X(V), Y(1)], ...Array.from({length: 181}, (_, i) => { const e = V + 9 * (i / 180) ** 3; return [X(e), Y(M.R(e, V))]; })], BACK, small ? 2.4 : 3.6);
    pen.line(g, [[X(V), Y(1)], [X(V), Y(0)], [X(12), Y(0)]], '#7c8ba0', small ? 1.8 : 2.6, [6, 5]);
    const e = still ? 4 : key(m.t, [[0, 11], [1, 11], [3.4, 4], [5.6, 4], [7, 11]]), R = M.R(e, V), cx = X(e), cy = Y(R);
    pen.dot(g, cx, cy, small ? 6.5 : 10, '#fff'); pen.dot(g, cx, cy, small ? 5 : 8, BACK);
    const tx = X(7.6), ty = Y(.78);
    pen.text(g, `${num(e, 1)} eV일 때 ${pc(R * 100)}%`, tx, ty, small ? 15 : 21, {halo: 0, w: 600, c: BACK});
    pen.text(g, small ? '점선은 공: 늘 0%' : '점선은 공. 에너지가 계단보다 높으면 늘 0%', tx, ty + (small ? 21 : 32), px, {halo: 0, c: C.soft});
  };
  /* 빽빽함 × 빠르기 = 흐름. 점의 간격은 |ψ|², 빠르기는 k 를 따른다 */
  const dense = (g, m, G, E, V, done) => {
    const {small} = m, D = M.dens(E, V), q = M.ratio(E, V), y = G.Y(V) - (small ? 8 : 14), u = G.H * .24, a = u, b = u * D, px = small ? 13 : 16, v = small ? 60 : 130, t = still ? .3 : m.t;
    pen.box(g, G.x0, y - a, G.xw - G.x0, a, 0, 'rgba(160,58,148,.22)'); pen.box(g, G.xw, y - b, G.x1 - G.xw, b, 0, 'rgba(160,58,148,.34)');
    const rows = small ? 3 : 4, gap = small ? 34 : 58, r = small ? 2.6 : 4.4;
    for (let j = 0; j < rows; j++) {
      const o = j * .37;
      for (let i = -1; i < 40; i++) { const x = G.x0 + ((i + o) * gap + (t * v) % gap); if (x > G.x0 + r && x < G.xw - r) pen.dot(g, x, y - a * (j + .5) / rows, r, WAVE); }
      const g2 = gap / D; for (let i = -1; i < 70; i++) { const x = G.xw + ((i + o) * g2 + (t * v * q) % g2); if (x > G.xw + r && x < G.x1 - r) pen.dot(g, x, y - b * (j + .5) / rows, r, WAVE); }
    }
    const y1 = y - b - (small ? 14 : 24), c1 = (G.x0 + G.xw) / 2, c2 = (G.xw + G.x1) / 2;
    pen.text(g, small ? '들어온 파 |ψ|² 1' : '들어온 파의 |ψ|² 1', c1, y - a - (small ? 14 : 24), px, {halo: 0, w: 600, c: WAVE}); pen.text(g, small ? '너머 16/9' : '너머의 |ψ|² 16/9', c2, y1, px, {halo: 0, w: 600, c: WAVE});
    const yb = G.bot - G.foot * .45;
    pen.text(g, done ? '1 × 빠르기 1 = 1' : '빠르기 1', c1, yb, px + 1, {halo: 0, w: 600, c: EN}); pen.text(g, done ? '16/9 × ½ = 8/9' : '빠르기 ½', c2, yb, px + 1, {halo: 0, w: 600, c: done ? OVER : EN});
  };

  const R1 = s => M.R(s.E, s.V) * 100, Q1 = s => M.ratio(s.E, s.V), minus = v => trim(v, 1).replace('-', '−');
  const geo1 = m => { const {s, ui} = m; return ui.free ? frame(m, {lo: -3, hi: 6, part: .7, wide: 19}) : frame(m, {lo: min(0, s.V), hi: min(0, s.V) + 4, part: ui.zoom ? .58 : .56, wide: ui.joint ? 2.5 : ui.zoom ? 4.6 : 19, at: ui.zoom ? .5 : .52}); };
  const low = {
    k: '낮은 계단', nick: '낮은 계단', s: {E: 4, V: 3}, b: {E: 4, V: 3}, act: 'E', cols: '1fr 1.15fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전자의 에너지 E', u: 'eV', d: 1, min: 1, max: 6, step: .1, c: EN, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '계단의 높이 V', u: 'eV', d: 1, min: -3, max: 4, step: .1, c: STEP, t: STEPT, tag: () => '', fmt: minus},
      q: {at: [1, .5], n: '너머의 파동수는 앞의 몇 배', u: '배', d: 2, c: WAVE, f: Q1, tag: () => '', e: s => (s.E > s.V ? `√((${tint(EN, trim(s.E, 1))} − ${s.V < 0 ? '(' : ''}${tint(STEPT, minus(s.V))}${s.V < 0 ? ')' : ''}) ÷ ${tint(EN, trim(s.E, 1))})` : '남는 에너지가 없어요')},
      R: {at: [2, .5], n: '되돌아올 확률 R', u: '%', d: 1, fmt: pc, c: BACK, f: R1, tag: () => '', lo: () => 0, hi: () => 100, e: s => (s.E > s.V ? `((1 − ${tint(WAVE, num(Q1(s), 2))}) ÷ (1 + ${tint(WAVE, num(Q1(s), 2))}))²` : '모두 되돌아와요')},
    },
    l: [['E', 'q', '넉넉할수록 1에 가까워요'], ['V', 'q', '계단이 바꿔 놓아요'], ['q', 'R', '1에서 멀수록 많이']],
    steps: [
      {
        k: '예상', h: '넘을 에너지가 넉넉한 전자가<br>계단을 만나면 어떻게 될까요?', p: '높이 3 eV인 계단으로 에너지 4 eV인 전자를 보내요. 여기서 계단은 전자의 위치 에너지가 갑자기 높아지는 곳이에요.',
        s: {E: 4, V: 3}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['느려지지만 모두 넘어간다', '일부는 되돌아온다', '모두 되돌아온다'],
        a: {h: '아홉에 하나꼴로<br>되돌아와요', show: [], ui: {first: 0, pack: 1}, p: ['공이라면 그래요. 그런데 전자는 아홉에 하나꼴로 계단 앞에서 되돌아와요.', '맞아요. 에너지가 1 eV나 남는데도 아홉에 하나꼴로 되돌아와요.', '대부분은 넘어가요. 그래도 아홉에 하나꼴로 되돌아와요.']}, go: '공이라면 어떨까요?',
      },
      {
        k: '공', h: '공은 느려질 뿐<br>하나도 되돌아오지 않아요', p: '에너지의 4분의 3을 올라가는 데 쓰면 빠르기는 절반이 돼요. 에너지가 조금이라도 남으면 공은 언제나 넘어가요.',
        s: {E: 4, V: 3}, show: [], lit: [], fix: 1, ui: {ball: 1},
      },
      {
        k: '나뉨', h: '확률 파동은 계단에서<br>둘로 나뉘어요', p: '보라색 넓이는 전자가 발견될 확률이에요. 부딪치는 동안 들어오는 파와 되돌아오는 파가 겹쳐 줄무늬가 생겨요. 10 fs(1초의 100조분의 1)쯤 걸리는 일을 크게 늘려 보여요.',
        s: {E: 4, V: 3}, show: ['R'], lit: ['R'], fix: 1, ui: {pack: 1},
      },
      {
        k: '물결', h: '계단 너머에서는<br>물결이 길어져요', p: '계단 위에서는 남는 에너지가 4 eV에서 1 eV로 줄어요. 파동수는 남는 에너지의 제곱근을 따라가서 절반이 되고, 물결은 두 배로 길어져요. 되돌아온 파는 빼고 진폭을 같게 그렸어요.',
        s: {E: 4, V: 3}, show: ['q'], lit: ['E', 'V', 'q'], fix: 1, ui: {zoom: 1, longer: 1},
      },
      {
        k: '이음매', h: '되돌아오는 파가 있어야<br>이음매가 꺾이지 않아요', p: '이음매에서는 파동의 높이와 기울기(파란 금, 주황 금)가 모두 이어져야 해요. 두 물결의 길이가 달라서 넘어가는 파만으로는 기울기가 어긋나요. 진폭 ⅓인 파가 되돌아오면 딱 맞아요.',
        s: {E: 4, V: 3}, show: ['q', 'R'], lit: ['q', 'R'], fix: 1, ui: {zoom: 1, joint: 1},
      },
      {
        k: '확률', h: '파동수가 많이 다를수록<br>더 많이 되돌아와요', p: '진폭 ⅓을 제곱한 9분의 1, 약 11%가 되돌아올 확률이에요. 에너지가 커지면 두 파동수가 비슷해져서 0에 가까워져요. 공기에서 유리로 가는 빛이 조금 반사되는 것과 식의 꼴이 같아요.',
        s: {E: 4, V: 3}, show: ['q', 'R'], lit: ['q', 'R'], fix: 1, ui: {plot: 1},
      },
      {
        k: '내려가기', h: '내려가는 계단에서도<br>똑같이 되돌아와요', p: '1 eV인 전자가 3 eV 낮은 곳으로 내려가면 파동수는 두 배가 돼요. 절반이 될 때와 마찬가지로 11%가 되돌아와요. 높고 낮음이 아니라 갑자기 달라지는 것이 까닭이에요.',
        s: {E: 1, V: -3}, b: {E: 1, V: -3}, show: ['q', 'R'], lit: ['V', 'q', 'R'], fix: 1, jump: 1, ui: {pack: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.E > s.V ? `전자의 ${pc(R1(s))}%가<br>되돌아와요` : '남는 에너지가 없으면<br>모두 되돌아와요'), p: '<b>R = ((k₁ − k₂)/(k₁ + k₂))²</b>예요. k₁은 계단 앞, k₂는 너머의 파동수예요. 계단은 한 점에서 갑자기 바뀐다고 보았어요. 그림의 파동에는 에너지가 조금 다른 것도 섞여 있어서, E와 V가 비슷하면 숫자와 그림이 달라요.',
        s: {E: 4, V: 3}, ui: {pack: 1, free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '넷에 하나가 되돌아오는<br>계단의 높이를 맞추세요', p: '전자의 에너지는 4.5 eV예요. 오르는 계단에서 R = ¼이 되게 막대나 손잡이로 높이를 맞추고 확인을 눌러 보세요.',
            s: {E: 4.5, V: 2}, b: {E: 4.5, V: 2}, act: 'V', show: [], fix: ['E'], ui: {free: 1, k: 1, mute: 1}, after: {mute: 0, pack: 1, k: 0}, then: m => { m.t = 0; }, btn: '이 높이예요', ok: ({s}) => abs(s.V - 4) < .05,
            yes: '맞았어요.<br>4 eV예요', yp: '진폭의 비가 ½이어야 해서 (1 − q)/(1 + q) = ½, 곧 q = ⅓이에요. 남는 에너지가 4.5 eV의 9분의 1인 0.5 eV면 돼요.',
            no: ({s}) => (s.V < 0 ? '내려가는 계단이에요. 오르는 계단에서 찾아 보세요.' : s.V < 4 ? '덜 되돌아와요. 두 파동수가 더 달라야 해요.' : '에너지와 거의 같아요. 너무 많이 되돌아와요.'),
          },
          {
            h: '너머의 진폭이 4/3이면<br>넘어갈 확률은 얼마일까요?', p: '에너지 4 eV, 계단 3 eV예요. 들어온 파의 진폭을 1로 보면 너머의 진폭은 4/3이고, 너머의 파동수는 절반이에요.',
            s: {E: 4, V: 3}, b: {E: 4, V: 3}, show: [], lit: [], fix: 1, keep: 1, ui: {dense: 1}, after: {dense: 2}, ask: ['16/9, 약 178%', '4/3, 약 133%', '8/9, 약 89%'], ok: 2,
            yes: '맞았어요.<br>8/9예요', yp: '넘어갈 확률은 흐름의 비예요. 너머는 16/9배로 빽빽하지만 빠르기가 절반이라 T = (k₂/k₁)|t|² = ½ × 16/9 = 8/9이에요.',
            why: ['확률이 1보다 클 수는 없어요. 빽빽한 정도만 세고 빠르기를 세지 않았어요.', '진폭은 확률이 아니에요. 제곱하고 나서 무엇을 더 곱해야 할까요?', ''],
          },
          {
            h: '에너지가 계단 높이의 60배면<br>되돌아올 확률은 어떻게 될까요?', p: '에너지 6 eV인 전자가 0.1 eV짜리 낮은 계단을 만나요.',
            s: {E: 6, V: .1}, b: {E: 6, V: .1}, show: [], lit: [], fix: 1, keep: 1, ui: {free: 1, first: 1}, after: {first: 0, pack: 1}, then: m => { m.t = 0; }, ask: ['그대로 11%쯤이다', '60분의 1인 1.7%쯤이다', '거의 0이 된다'], ok: 2,
            yes: '맞았어요.<br>약 0.002%예요', yp: '계단이 아주 낮으면 R은 (V/4E)²에 가까워요. (1/240)²은 약 0.0017%예요. 두 파동수가 거의 같아서 공처럼 모두 넘어가요.',
            why: ['11%는 파동수가 두 배 다를 때의 값이에요. 지금 두 파동수는 얼마나 다를까요?', '높이의 비를 그대로 확률로 보았어요. 확률은 진폭의 제곱이에요.', ''],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) { if (!m.ui.k) return []; const G = geo1(m), a = [{id: 'V', x: G.X(8.1), y: G.Y(m.s.V), r: 34}]; if (!m.ui.mute) a.push({id: 'E', x: G.x0 + (m.small ? 14 : 22), y: G.Y(m.s.E), r: 34}); return a; },
    pull(m, id, x, y) { const G = geo1(m), v = clamp(round((-3 + (G.y0 - y) / G.ev) * 10) / 10, id === 'V' ? -3 : 1, id === 'V' ? 4 : 6); if (v !== m.s[id]) { m.set({[id]: v}, id); m.t = 0; } },
    draw(g, w, h, m) {
      const {s, ui} = m, G = geo1(m), {E, V} = s;
      room(g, w, h, m);
      if (ui.plot) return plotR(g, m);
      if (ui.ball) return ballScene(g, m, G, E, V);
      stairs(g, m, G, V);
      if (ui.dense) return dense(g, m, G, E, V, ui.dense > 1);
      if (ui.joint) return joint(g, m, G, E, V);
      level(g, m, G, E);
      if (ui.longer) { longer(g, m, G, E, V); return names(g, m, G, E, V, 1); }
      const a0 = G.H * (ui.free ? .112 : .24), before = ui.first || ui.mute, u = loopPack(g, m, G, E, V, a0, {before});
      if (!ui.free) names(g, m, G, E, V);
      if (before) pen.text(g, '?', G.X(4.6), G.Y(E) - a0 * .9, m.small ? 26 : 46, {halo: 0, w: 600, c: C.soft}); else split(g, m, G, E, V, u);
      for (const k of low.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'V' ? STEP : EN, PI / 2, m.hot === k.id || m.hold === k.id, m.small ? 10 : 14);
    },
  };

  /* ── 2. 높은 계단 ── */
  const geo2 = m => { const {ui} = m; return ui.near ? frame(m, {lo: 0, hi: ui.free ? 6 : 2.15, part: ui.free ? .97 : .84, wide: 2.3, at: .6}) : frame(m, {lo: 0, hi: 2.15, part: .84, wide: 19, at: .6}); };
  /* 계단 앞뒤의 |ψ|²(넓이)과 흔들리는 실수부(선). V 는 그림에만 쓰는 높이일 수 있다 */
  const seep = (g, m, G, E, V, a, o = {}) => {
    const {small} = m, y = G.Y(E), f = still ? 0 : (o.t ?? m.t) * 2.2, pts = [], re = [], c = cos(f), s = sin(f), b = min(a * .6, (G.Y(0) - y) / 2);
    for (let p = G.x0; p <= G.x1; p += 2) { const {v} = M.wave((p - G.xw) / G.nm, E, V); pts.push([p, y - a * (v[0] ** 2 + v[1] ** 2)]); re.push([p, y - b * (v[0] * c + v[1] * s)]); }
    pen.area(g, [[pts[0][0], y], ...pts, [G.x1, y]], 'rgba(160,58,148,.3)'); pen.line(g, pts, WAVE, small ? 1.8 : 2.8);
    if (!o.only) pen.line(g, re, '#3b7bd9', small ? 1.5 : 2.2);
    return y;
  };
  const ruler = (g, m, G, E, V, y) => {
    const d = M.depth(E, V), small = m.small, x = G.X(d), yy = y + (small ? 11 : 20);
    pen.line(g, [[x, y - G.H * .02], [x, yy + 4]], STEPT, 1.4); pen.span(g, G.xw + 1, yy, x, yy, STEPT, small ? 2.4 : 3.4, small ? 4 : 7);
  };
  /* 높이가 다른 계단 셋 */
  const three = (g, m, E) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 12), x1 = w - (small ? 5 : 24), gap = small ? 7 : 18, cw = (x1 - x0 - gap * 2) / 3, y0 = A.y0 + (small ? 0 : 12), H = h - y0 - (small ? 4 : 14), px = small ? 13 : 16;
    [1.25, 2, 5].forEach((V, i) => {
      const x = x0 + i * (cw + gap), bot = y0 + H - (small ? 30 : 50), ev = (bot - y0 - (small ? 26 : 44)) / 5, G = {x0: x + 3, x1: x + cw - 3, xw: x + cw * .42, nm: cw * .58 / .62, H: H * .9, Y: e => bot - e * ev * .97, X: z => x + cw * .42 + z * cw * .58 / .62};
      card(g, x, y0, cw, H, small ? 8 : 12);
      g.save(); g.beginPath(); g.rect(x + 2, y0, cw - 4, H); g.clip();
      pen.box(g, G.xw, G.Y(V), G.x1 - G.xw, bot - G.Y(V), 2, '#fbdcb9'); pen.line(g, [[G.x0, bot], [G.xw, bot], [G.xw, G.Y(V)], [G.x1, G.Y(V)]], '#a5835f', small ? 1.6 : 2.4);
      const y = G.Y(E); pen.line(g, [[G.x0, y], [G.x1, y]], EN, 1.3, [5, 5]);
      seep(g, m, G, E, V, H * .105, {t: m.t});
      const d = M.depth(E, V), yy = y + (small ? 8 : 14); pen.span(g, G.xw + 1, yy, G.X(d), yy, STEPT, small ? 2.4 : 3.4, small ? 4 : 6);
      g.restore();
      pen.text(g, small ? `${trim(V, 2)} eV` : `높이 ${trim(V, 2)} eV`, x + cw / 2, y0 + (small ? 13 : 23), px, {halo: 0, w: 600, c: STEPT});
      pen.text(g, small ? `${num(d, 2)} nm` : `깊이 ${num(d, 2)} nm`, x + cw / 2, y0 + H - (small ? 14 : 24), px + 1, {halo: 0, w: 600, c: WAVE});
    });
  };
  /* 자리마다의 위상 바늘: 넘어가는 파는 차례로 늦고, 스며든 파는 모두 함께 돈다 */
  const hands = (g, m) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 12), x1 = w - (small ? 5 : 24), W = x1 - x0, gap = small ? 7 : 16, y0 = A.y0 + (small ? 0 : 12), H = (h - y0 - (small ? 4 : 14) - gap) / 2, px = small ? 13 : 16, t = still ? .5 : m.t * 1.7, n = small ? 7 : 9;
    [[4, 3, '낮은 계단 너머', '바늘이 차례로 늦어요', 1], [1, 2, '높은 계단 속', '모두 함께 돌아요', 0]].forEach(([E, V, a, b, f], i) => {
      const y = y0 + i * (H + gap), {t: q} = M.solve(E, V), am = hypot(...q), ph = Math.atan2(q[1], q[0]), R = min(H * (small ? .25 : .27), W / n * .42), cy = y + H * .56, L = .62;
      card(g, x0, y, W, H, small ? 8 : 12);
      pen.text(g, a, x0 + (small ? 9 : 18), y + (small ? 14 : 24), px, {al: 'left', halo: 0, w: 600, c: STEPT});
      pen.text(g, b, x1 - (small ? 9 : 18), y + (small ? 14 : 24), px, {al: 'right', halo: 0, c: C.soft});
      for (let k = 0; k < n; k++) {
        const z = k / (n - 1) * L, cx = x0 + W * (.5 + k) / n, r = R * exp(-M.kappa(E, V) * z), th = ph + M.k2(E, V) * z - t;
        pen.dot(g, cx, cy, R, f ? '#f3ecf6' : '#f8eee4'); pen.dot(g, cx, cy, r, 'rgba(160,58,148,.26)');
        pen.line(g, [[cx, cy], [cx + r * cos(th), cy - r * sin(th)]], WAVE, small ? 2.2 : 3.6); pen.dot(g, cx, cy, small ? 1.8 : 3, WAVE);
      }
      pen.text(g, f ? '알짜 흐름: 들어온 파의 89%' : '알짜 흐름: 0', x0 + W / 2, y + H - (small ? 11 : 20), px + 1, {halo: 0, w: 600, c: f ? OVER : BACK});
    });
  };
  const D2 = s => M.depth(s.E, s.V);
  const high = {
    k: '높은 계단', nick: '높은 계단', s: {E: 1, V: 2}, b: {E: 1, V: 2}, act: 'V', cols: '1fr 1.15fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전자의 에너지 E', u: 'eV', d: 1, min: .5, max: 1.5, step: .1, c: EN, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '계단의 높이 V', u: 'eV', d: 1, min: 2, max: 6, step: .1, c: STEP, t: STEPT, tag: () => ''},
      d: {at: [1, .5], n: '스며드는 깊이 1/κ', u: 'nm', d: 3, c: WAVE, f: D2, lo: () => 0, e: s => `0.195 ÷ √(${tint(STEPT, trim(s.V, 1))} − ${tint(EN, trim(s.E, 1))})`},
      J: {at: [2, .5], n: '되돌아올 확률 R', u: '%', d: 0, c: BACK, f: () => 100, lo: () => 0, hi: () => 110, tag: () => '', e: () => '얼마나 스며들어도 늘 100%예요'},
    },
    l: [['E', 'd', '모자랄수록 얕아요'], ['V', 'd', '높을수록 얕아요'], ['d', 'J', '알짜 흐름은 0']],
    steps: [
      {
        k: '예상', h: '에너지가 모자란 전자를<br>높은 계단 속에서 찾을 수 있을까요?', p: '이번에는 에너지 1 eV인 전자를 높이 2 eV인 계단으로 보내요. 계단은 오른쪽으로 끝없이 이어져요.',
        s: {E: 1, V: 2}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['계단 속에는 전혀 없다', '얕은 곳에서는 찾을 수 있다', '깊은 곳까지 고르게 있다'],
        a: {h: '얕은 곳에서는<br>발견될 수 있어요', show: [], ui: {first: 0, near: 1, seep: 1}, p: ['공이라면 그래요. 전자의 확률은 계단 속에서 바로 0이 되지 않고 조금 스며들어요.', '맞아요. 확률이 계단 속으로 조금 스며들었다가 금방 줄어들어요.', '깊이 들어갈수록 확률이 빠르게 줄어요. 얕은 곳에만 있어요.']}, go: '그럼 일부는 넘어갈까요?',
      },
      {
        k: '되돌아옴', h: '스며들어도<br>결국 모두 되돌아와요', p: '부딪치는 동안 확률이 계단 속으로 잠깐 들어갔다가 모두 나와요. 20 fs쯤 걸리는 일을 크게 늘려 보여요.',
        s: {E: 1, V: 2}, show: ['J'], lit: ['J'], fix: 1, ui: {pack: 1},
      },
      {
        k: '스며듦', h: '계단 속의 파동은<br>나아가지 않고 줄기만 해요', p: '파란 선은 파동의 실수부, 보라색 넓이는 발견될 확률이에요. 깊이 0.20 nm마다 파동은 37%로, 확률은 14%로 줄어요. 이 깊이를 <b>1/κ</b>로 적어요.',
        s: {E: 1, V: 2}, show: ['d'], lit: ['E', 'V', 'd'], fix: 1, ui: {near: 1, seep: 1, rule: 1, key: 1},
      },
      {
        k: '깊이', h: '에너지가 많이 모자랄수록<br>얕게 스며들어요', p: '전자의 에너지는 모두 1 eV예요. 모자란 에너지가 4배가 될 때마다 깊이는 절반이 돼요. 계단이 높을수록 벽처럼 단단해져요.',
        s: {E: 1, V: 2}, show: ['d'], lit: ['V', 'd'], fix: 1, ui: {three: 1},
      },
      {
        k: '흐름', h: '발견될 확률이 있어도<br>흐름은 0일 수 있어요', p: '바늘의 길이는 파동의 크기, 방향은 위상이에요. 자리마다 위상이 차례로 늦어야 확률이 흘러가요. 계단 속에서는 모든 바늘이 함께 돌아서 들어간 만큼 되돌아 나와요.',
        s: {E: 1, V: 2}, show: ['d', 'J'], lit: ['d', 'J'], fix: 1, ui: {hands: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(D2(s), 2)} nm쯤 스며들었다가<br>모두 되돌아와요`, p: '<b>κ = √(2m(V − E))/ħ</b>예요. 에너지와 높이를 바꾸며 깊이를 견줘 보세요. 계단이 얇은 벽이면 반대쪽으로 새어 나가 터널 효과가 돼요.',
        s: {E: 1, V: 2}, ui: {near: 1, seep: 1, rule: 1, free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '스며드는 깊이가 절반이 되게<br>계단을 높여 보세요', p: '에너지 1 eV, 높이 2 eV일 때 깊이는 0.195 nm예요. 높이만 바꿔서 깊이를 절반으로 만들어 보세요.',
            s: {E: 1, V: 2.5}, b: {E: 1, V: 2}, act: 'V', show: [], fix: ['E'], ui: {near: 1, seep: 1, free: 1, k: 1}, after: {rule: 1, k: 0}, btn: '이 높이예요', ok: ({s}) => abs(s.V - 5) < .05,
            yes: '맞았어요.<br>5 eV예요', yp: '깊이는 모자란 에너지의 제곱근에 반비례해요. 모자란 에너지가 1 eV의 4배인 4 eV면 돼요.',
            no: ({s}) => (abs(s.V - 4) < .05 ? '높이가 두 배예요. 깊이를 정하는 것은 높이가 아니라 모자란 에너지예요.' : s.V < 5 ? '아직 절반보다 깊어요.' : '절반보다 얕아졌어요.'),
          },
          {
            h: '계단을 끝없이 높이면<br>표면에서 파동은 어떻게 될까요?', p: '에너지 1 eV인 전자예요. 계단 앞에는 들어오는 파와 되돌아오는 파가 겹쳐 있어요.',
            s: {E: 1, V: 2}, b: {E: 1, V: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {near: 1, seep: 1}, after: {rise: 1}, then: m => { m.t = 0; }, ask: ['표면에서 0이 된다', '표면에서 두 배가 된다', '높이와 상관없이 그대로다'], ok: 0,
            yes: '맞았어요.<br>표면에서 0이 돼요', yp: '표면의 |ψ|²은 들어온 파의 4E/V배예요. V가 끝없이 커지면 0이 돼요. 그래서 상자 속 입자는 벽에서 파동이 0이에요.',
            why: ['', '줄에 생긴 파동도 끝을 꽉 묶으면 그 자리는 움직이지 않아요. 높은 계단은 어느 쪽에 가까울까요?', '높이를 바꾸면 스며드는 깊이가 달라졌어요. 표면의 파동도 함께 달라져요.'],
          },
        ],
      },
    ],
    touch() {},
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'V', x: G.X(.72), y: G.Y(m.s.V), r: 36}]; },
    pull(m, id, x, y) { const G = geo2(m), v = clamp(round((G.y0 - y) / G.ev * 10) / 10, 2, 6); if (v !== m.s.V) m.set({V: v}, 'V'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo2(m), {E} = s, px = small ? 13 : 16;
      room(g, w, h, m);
      if (ui.three) return three(g, m, E);
      if (ui.hands) return hands(g, m);
      const V = ui.rise ? (still ? 40 : 2 * 30 ** key(m.t, [[0, 0], [1, 0], [4, 1], [7.4, 1], [8.4, 0]])) : s.V;
      if (ui.near) {
        g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); stairs(g, m, G, V); g.restore(); level(g, m, G, E);
        const a = G.H * (ui.free ? .12 : .125), y = seep(g, m, G, E, V, a);
        if (ui.rule) ruler(g, m, G, E, V, y);
        const yb = G.bot - G.foot * .45, yl = ui.free ? G.top + (small ? 9 : 14) : G.Y(0) - (small ? 11 : 18), lw = small ? 14 : 22;
        pen.box(g, G.x0 + 4, yl - lw / 3, lw, lw * .66, 2, 'rgba(160,58,148,.45)'); const tw = pen.text(g, '확률 |ψ|²', G.x0 + lw + 9, yl, px, {al: 'left', halo: 0, c: WAVE}), lx = G.x0 + lw + 9 + tw + (small ? 12 : 22);
        pen.line(g, [[lx, yl], [lx + lw, yl]], '#3b7bd9', small ? 1.8 : 2.6); pen.text(g, '파동의 실수부', lx + lw + 5, yl, px, {al: 'left', halo: 0, c: EN});
        pen.text(g, small ? '계단 앞' : '계단 앞: 들어온 파 + 되돌아온 파', (G.x0 + G.xw) / 2, yb, px, {halo: 0, c: INK});
        pen.text(g, ui.rise ? `표면의 |ψ|² ${num(4 * E / V, 2)}` : ui.rule ? `${small ? '' : '스며드는 '}깊이 ${num(M.depth(E, V), 2)} nm` : '계단 속', (G.xw + G.x1) / 2, yb, px, {halo: 0, w: 600, c: ui.rise ? WAVE : STEPT});
      } else {
        stairs(g, m, G, s.V); level(g, m, G, E);
        const u = loopPack(g, m, G, E, s.V, G.H * .125, {before: ui.first}); names(g, m, G, E, s.V);
        if (ui.first) pen.text(g, '?', G.X(3.6), G.Y(E) - G.H * .08, small ? 26 : 46, {halo: 0, w: 600, c: STEPT}); else split(g, m, G, E, s.V, u);
      }
      for (const k of high.knobs(m)) pen.knob(g, k.x, k.y, STEP, PI / 2, m.hot === k.id || m.hold === k.id, small ? 10 : 14);
    },
  };
  Flow.add('X53-02', {parts: [low, high]});
})();
