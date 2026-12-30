/* G1-15 카르노 기관: ① 네 과정과 압력–부피 고리 ② 엔트로피 구슬(하나가 0.1 J/K)과 넘을 수 없는 한계.
   한 바퀴에 받는 열은 언제나 1200 J. 기관은 아주 느리게 돌려 보여 준다. 계산은 G1-15-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_15;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const HOT = C.orange, HOTT = C.orangeT, COLD = C.blue, LOST = C.plum, WORK = C.green, EFF = '#8a6410', ENT = '#0f7d84', BAD = C.red, GREY = '#76838f';
  const J = v => `${num(v)} J`, K = v => `${num(v)} K`, pct = v => trim(v * 100, 1);
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(80,45,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const back = (g, w, h, a = '#fce9e3', b = '#fffaf7') => pen.fade(g, 0, 0, w, h, a, b);
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const veil = (g, x0, h, c) => { if (!x0) return; const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  const heat = T => (T < 450 ? lerp([60, 122, 210], [178, 84, 156], (T - 250) / 200) : lerp([178, 84, 156], [226, 84, 30], (T - 450) / 200)), soft = (c, a) => c.replace('rgb', 'rgba').replace(')', `,${a})`);
  const tri = u => abs(2 * (u - floor(u)) - 1);
  const flame = (g, x, y, s, t) => [[1, '#f0862b'], [.62, '#ffcf4a']].forEach(([k, c], i) => { const H = 46 * s * k * (1 + .08 * sin(t * 17 + i * 2 + x)), W = 15 * s * k; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.3, y - H * .45, x - W * .2, y - H * .6, x + W * .1 * sin(t * 9 + x), y - H); g.bezierCurveTo(x + W * .4, y - H * .6, x + W * 1.3, y - H * .4, x + W, y); g.closePath(); g.fillStyle = c; g.fill(); });

  /* ══ 1. 순환 ══ */
  const SEG = [HOT, '#8a5a9a', COLD, '#8a5a9a'], NAME = ['등온 팽창', '단열 팽창', '등온 압축', '단열 압축'], STEP = 1.9, QL = s => M.dump(s.H, s.L), WK = s => M.work(s.H, s.L), EF = s => M.eff(s.H, s.L);
  /* 지금 어느 과정의 어디인지. list 는 되풀이할 과정들 */
  const when = (m, list) => { const T = list.length * STEP + (list.length < 4 ? 1.6 : .0), t = still ? (list.length < 4 ? T - .1 : STEP * .6) : (m.t + (list.length < 4 ? 0 : 0)) % T, i = min(list.length - 1, floor(t / STEP)), u = clamp((t - i * STEP - .35) / (STEP - .5), 0, 1); return {k: list[i], u: ease(u), i, end: t >= list.length * STEP, go: clamp((t - i * STEP) / .35, 0, 1), was: i ? list[i - 1] : list.length === 4 ? 3 : list[0]}; };
  /* 받침 셋: 뜨거운 통, 단열 받침, 차가운 통. off 만큼 옆으로 민다 */
  const stands = (g, x, y, w, h, m, off, s) => {
    const {small} = m, k = small ? .5 : 1, gap = 8 * k; [0, 1, 2].forEach(i => { const d = i - off, n = min(1, abs(d)), W0 = w, sw = small ? 26 : 62; if (abs(d) > 1.6) return; g.save(); g.translate(x + Math.sign(d) * n * (W0 / 2 + gap + sw / 2), y); g.scale(mix(1, sw / W0, n), mix(1, .72, n)); g.globalAlpha = abs(d) > 1 ? 1 - (abs(d) - 1) / .6 : mix(1, .75, n); const a = -W0 / 2;
      if (i === 0) { pen.box(g, a, 0, w, h, 7 * k, '#d9583a'); pen.box(g, a + 5 * k, 5 * k, w - 10 * k, h - 10 * k, 5 * k, '#f59a52'); for (let j = 0; j < 4; j++) flame(g, a + w * (.2 + j * .2), h - 6 * k, .62 * k, m.t + j); } else if (i === 1) { pen.box(g, a, 0, w, h, 7 * k, '#e6d5ae'); for (let j = 0; j < 16; j++) pen.dot(g, a + w * (.08 + rnd(j, 1) * .84), h * (.15 + rnd(j, 2) * .7), (2 + rnd(j, 3) * 2.4) * k, '#cfb985'); } else { pen.box(g, a, 0, w, h, 7 * k, '#3d7fce'); pen.box(g, a + 5 * k, 5 * k, w - 10 * k, h - 10 * k, 5 * k, '#9fd0f4'); for (let j = 0; j < 4; j++) { g.save(); g.translate(a + w * (.18 + j * .21), h * (.36 + .22 * (j % 2))); g.rotate(j * .7); pen.box(g, -7 * k, -7 * k, 14 * k, 14 * k, 3 * k, 'rgba(255,255,255,.85)'); g.restore(); } }
      g.restore(); if (n < .4) pen.text(g, [`뜨거운 통 ${K(s.H)}`, '단열 받침', `차가운 통 ${K(s.L)}`][i], x, y + h + (small ? 9 : 14), small ? 13 : 16, {w: 600, c: [HOTT, '#8a6f35', COLD][i], halo: 4}); });
  };
  const PLACE = [0, 1, 2, 1], VMAX = 9;
  const engine = (g, x, yb, H, w, m, P, s, o = {}) => {
    const {small} = m, k = small ? .5 : 1, q = M.at(s.H, s.L, P.k, P.u), wl = 7 * k, C0 = M.corner(s.H, s.L), z = H / max(VMAX, C0.c * 1.02), top = yb - q.V * z, ph = 14 * k, c = heat(q.T);
    stands(g, x, yb + wl + 3 * k, w + 26 * k, (small ? 23 : 48), m, mix(PLACE[P.was], PLACE[P.k], ease(P.go)), s);
    pen.box(g, x - w / 2, top, w, yb - top, 0, soft(c, .28)); g.save(); g.beginPath(); g.rect(x - w / 2, top, w, yb - top); g.clip(); const p = m.mem.ph || 0, r = small ? 2.2 : 4; for (let i = 0; i < (small ? 12 : 22); i++) pen.dot(g, x - w / 2 + r + (w - r * 2) * tri(rnd(i, 3) + p * (rnd(i, 1) - .5)), top + r + max(0, yb - top - r * 2) * tri(rnd(i, 4) + p * (rnd(i, 2) - .5)), r, c); g.restore();
    for (const d of [-1, 1]) pen.box(g, x + d * (w / 2 + wl / 2) - wl / 2, yb - H - 6 * k, wl, H + 6 * k + wl, 2, '#b3c0cb'); pen.box(g, x - w / 2 - wl, yb, w + wl * 2, wl, 2, '#8d9aa6'); const G0 = g.createLinearGradient(0, top - ph, 0, top); G0.addColorStop(0, '#c9d3db'); G0.addColorStop(1, '#7f8d99'); pen.box(g, x - w / 2 + 1, top - ph, w - 2, ph, 3, G0); pen.box(g, x - 5 * k, top - ph - 24 * k, 10 * k, 24 * k, 2, '#96a4af'); pen.box(g, x - 30 * k, top - ph - 32 * k, 60 * k, 11 * k, 5 * k, '#4f5d69');
    pen.chip(g, K(q.T), x + w / 2 + (small ? 26 : 52), yb - (small ? 12 : 20), small ? 13 : 17, {c}); const mv = P.u > .02 && P.u < .98 || still; if (mv) { const d = P.k < 2 ? -1 : 1, a = x - w / 2 - wl - 16 * k, y = top - ph / 2; pen.arrow(g, a, y - d * 20 * k, a, y + d * 20 * k, P.k < 2 ? WORK : GREY, 6 * k); if (P.k % 2 === 0) for (const e of [-.28, 0, .28]) { const Y = yb + wl; P.k ? pen.arrow(g, x + e * w, Y - 14 * k, x + e * w, Y + 20 * k, LOST, 5 * k) : pen.arrow(g, x + e * w, Y + 20 * k, x + e * w, Y - 14 * k, HOT, 5 * k); } }
    return q;
  };
  /* 압력–부피 판과 고리 */
  const plot = (g, x, y, w, h, m, s, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = x + (small ? 14 : 26), r = x + w - (small ? 8 : 18), t = y + (small ? 24 : 42), b = y + h - (small ? 22 : 38), C0 = M.corner(s.H, s.L), vm = max(VMAX, C0.c * 1.04), pm = M.press(1, max(600, s.H)) * 1.04, X = v => l + (r - l) * v / vm, Y = p => b - (b - t) * p / pm; card(g, x, y, w, h, small ? 9 : 12); pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, '압력', x + (small ? 6 : 12), y + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600}); pen.text(g, small ? '부피' : '부피 (L)', r, b + (small ? 11 : 18), px, {al: 'right', halo: 0, w: 600}); if (!o.bare) for (const v of [2, 4, 6]) pen.text(g, v, X(v), b + (small ? 11 : 18), px, {halo: 0, c: C.soft});
    const seg = (k, a = 0, z = 1, n = 36) => Array.from({length: n + 1}, (_, i) => { const q = M.at(s.H, s.L, k, a + (z - a) * i / n); return [X(q.V), Y(q.P)]; }); return {X, Y, l, r, t, b, seg, px, C0};
  };
  const area = (g, P, b, c) => pen.area(g, [[P[0][0], b], ...P, [P.at(-1)[0], b]], c);
  const cycle = (g, w, h, m) => {
    const {small, ui, s} = m, Z = zone(m), k = small ? .5 : 1, list = {hot: [0], cool: [1], ring: [0, 1, 2, 3]}[ui.run], P = ui.wait0 ? {k: 0, u: 0, go: 1, was: 0} : when(m, list), W1 = Z.W * (small ? .37 : .4), cw = small ? 62 : min(W1 * .4, 130), yb = Z.y1 - (small ? 46 : 92), H = yb - Z.y0 - (small ? 22 : 46), cx = Z.x0 + W1 * (small ? .375 : .46); back(g, w, h);
    g.save(); g.beginPath(); g.rect(Z.x0 - 4, 0, W1 + 4, h); g.clip(); const q = engine(g, cx, yb, H, cw, m, P, s); g.restore();
    const x = Z.x0 + W1 + (small ? 4 : 14), y0 = Z.y0 + (small ? 0 : 0), R = plot(g, x, y0, Z.x1 - x, Z.H - (small ? 0 : 6), m, s), done = ui.wait0 ? [] : {hot: [], cool: [0], ring: []}[ui.run].concat(list.slice(0, P.i));
    if (ui.run === 'ring') { const all = [0, 1, 2, 3].flatMap(i => R.seg(i)); pen.area(g, all, 'rgba(31,127,76,.13)'); pen.line(g, all, 'rgba(120,132,145,.4)', small ? 1.6 : 2.4); }
    if (!ui.wait0) { if (ui.run === 'hot') area(g, R.seg(0, 0, max(.001, P.u)), R.b, 'rgba(217,100,12,.2)'); if (ui.run === 'cool') { area(g, R.seg(0), R.b, 'rgba(217,100,12,.1)'); area(g, R.seg(1, 0, max(.001, P.u)), R.b, 'rgba(138,90,154,.2)'); } }
    for (const i of done) pen.line(g, R.seg(i), SEG[i], small ? 2.6 : 4.4); if (!ui.wait0 && P.u > 0) pen.line(g, R.seg(P.k, 0, P.u), SEG[P.k], small ? 3 : 5.4); const d = [R.X(q.V), R.Y(q.P)]; pen.dot(g, ...d, small ? 5.5 : 9, '#fff'); pen.dot(g, ...d, small ? 4.2 : 7, SEG[P.k]);
    const chip = (t, X, Y, c, z = 0) => pen.chip(g, t, X, Y, small ? 13 : 17 + z, {c, W: w}); if (ui.wait0) return pen.text(g, small ? '부풀면 한 일은?' : '부풀면서 한 일은?', (R.l + R.r) / 2 + (small ? 10 : 0), R.Y(6), small ? 14 : 20, {w: 600, c: C.soft});
    pen.text(g, NAME[P.k], R.r - 4, R.t + (small ? 2 : 6), small ? 14 : 22, {al: 'right', w: 600, c: SEG[P.k]}); const U = 1.5 * M.N * M.R * (s.H - s.L);
    const say = P.k === 0 ? [`받은 열 ${J(M.Q * (ui.run === 'ring' ? 1 : P.u))}`, HOTT, `한 일 ${J(M.Q * (ui.run === 'ring' ? 1 : P.u))}`, WORK] : P.k === 1 ? ['드나든 열 0', C.soft, `${K(s.H)} → ${K(s.L)}`, SEG[1]] : P.k === 2 ? [ui.hide ? '버린 열 ?' : `버린 열 ${J(QL(s))}`, LOST, '눌러 줘요', C.soft] : ['드나든 열 0', C.soft, `${K(s.L)} → ${K(s.H)}`, SEG[3]];
    chip(say[0], mix(R.l, R.r, .68), R.t + (R.b - R.t) * (small ? .24 : .2), say[1]); chip(say[2], mix(R.l, R.r, .68), R.t + (R.b - R.t) * (small ? .43 : .34), say[3]);
  };
  /* 같은 만큼(2.62 L → 1 L) 되누르기: 뜨거울 때와 차가울 때 */
  const force = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, gap = small ? 6 : 16, cw = (Z.W - gap) / 2, H = Z.H - (small ? 0 : 6), C0 = M.corner(s.H, s.L), u = still ? 1 : ease((m.t % 5 - .6) / 2.2); back(g, w, h);
    [[s.H, HOTT, 0], [s.L, COLD, 1]].forEach(([T, c, i]) => { const x0 = Z.x0 + i * (cw + gap), V = C0.b * Math.pow(C0.x, -u), P = M.press(V, T), w1 = small ? 52 : 116, cx = x0 + (small ? 38 : cw * .3), yb = Z.y0 + H - (small ? 40 : 88), z = (yb - Z.y0 - (small ? 58 : 116)) / C0.b, top = yb - V * z, W = M.Q * T / s.H; card(g, x0, Z.y0, cw, H, small ? 9 : 12);
      pen.box(g, cx - w1 / 2, top, w1, yb - top, 0, soft(heat(T), .3)); const p = (m.mem.ph || 0) * sqrt(T / 450); for (let j = 0; j < (small ? 11 : 20); j++) pen.dot(g, cx - w1 / 2 + 4 + (w1 - 8) * tri(rnd(j, 3) + p * (rnd(j, 1) - .5)), top + 4 + (yb - top - 8) * tri(rnd(j, 4) + p * (rnd(j, 2) - .5)), small ? 2.1 : 3.8, heat(T)); for (const d of [-1, 1]) pen.box(g, cx + d * (w1 / 2 + 3.5 * k) - 3.5 * k, yb - C0.b * z - 12 * k, 7 * k, C0.b * z + 19 * k, 2, '#b3c0cb'); pen.box(g, cx - w1 / 2 - 7 * k, yb, w1 + 14 * k, 7 * k, 2, '#8d9aa6'); pen.box(g, cx - w1 / 2 + 1, top - 9 * k, w1 - 2, 9 * k, 2, '#7f8d99');
      /* 추의 수 = 압력 */ const n = round(P / 1.03), bw = (w1 - 14 * k) / 4, bh = 15 * k; for (let j = 0; j < n; j++) pen.box(g, cx - bw * 2 + (j % 4) * bw + 1, top - 9 * k - (floor(j / 4) + 1) * bh, bw - 2, bh - 1.5, 2, '#52606d');
      const tx = x0 + (small ? 76 : cw * .56); pen.text(g, small ? K(T) : `${K(T)}일 때 누르면`, tx, Z.y0 + (small ? 14 : 30), small ? 14 : 18, {al: 'left', halo: 0, w: 600, c}); pen.text(g, '눌러 줄 일', tx, Z.y0 + H * (small ? .3 : .28), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, J(W * u), tx, Z.y0 + H * (small ? .41 : .38), small ? 16 : 28, {al: 'left', halo: 0, w: 600, c: GREY}); if (i) { pen.text(g, small ? '버린 열' : '차가운 통으로 간 열', tx, Z.y0 + H * (small ? .56 : .52), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, J(W * u), tx, Z.y0 + H * (small ? .67 : .62), small ? 16 : 28, {al: 'left', halo: 0, w: 600, c: LOST}); }
      const by = Z.y0 + H - (small ? 27 : 60), B = cw - (small ? 16 : 48), bx = x0 + (small ? 8 : 24), used = B * W / M.Q; pen.box(g, bx, by, B, small ? 9 : 20, 4, '#dfe8e3'); pen.box(g, bx, by, B - used * u, small ? 9 : 20, 4, WORK); pen.text(g, `번 일 1200 J에서 ${J(M.Q - W * u)} 남음`, bx, by + (small ? 18 : 38), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: WORK, W: B}); });
  };
  /* 밀어낸 일 − 눌러 준 일 = 고리 */
  const areas = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), gap = small ? 14 : 34, cw = (Z.W - gap * 2) / 3, U = 1.5 * M.N * M.R * (s.H - s.L), H = Z.H - (small ? 0 : 6), t = still ? 9 : m.t; back(g, w, h);
    [['밀어낸 일', M.Q + U, WORK], ['눌러 준 일', QL(s) + U, GREY], ['고리', WK(s), WORK]].forEach(([n, v, c], i) => { const on = ease((t - i * .9) / .6); if (on <= 0) return; g.save(); g.globalAlpha = on; const x = Z.x0 + i * (cw + gap), R = plot(g, x, Z.y0, cw, H - (small ? 34 : 64), m, s, {bare: 1}), a = [...R.seg(0), ...R.seg(1)], b = [...R.seg(2), ...R.seg(3)]; pen.area(g, i === 2 ? [...a, ...b] : [[a[0][0], R.b], ...(i ? [...b].reverse() : a), [a.at(-1)[0], R.b]], i === 1 ? 'rgba(118,131,143,.32)' : 'rgba(31,127,76,.28)'); if (i !== 1) { pen.line(g, R.seg(0), SEG[0], small ? 2.2 : 3.6); pen.line(g, R.seg(1), SEG[1], small ? 2.2 : 3.6); } if (i) { pen.line(g, R.seg(2), SEG[2], small ? 2.2 : 3.6); pen.line(g, R.seg(3), SEG[3], small ? 2.2 : 3.6); }
      pen.text(g, n, x + cw / 2, Z.y0 + H - (small ? 23 : 42), small ? 13 : 17, {w: 600, c: C.ink}); pen.text(g, J(v), x + cw / 2, Z.y0 + H - (small ? 6 : 14), small ? 15 : 24, {w: 600, c}); if (i) pen.text(g, i === 1 ? '−' : '=', x - gap / 2, Z.y0 + H - (small ? 7 : 15), small ? 17 : 28, {w: 600}); g.restore(); });
  };
  /* 두 등온 과정의 부피 비, 그리고 온도 × 엔트로피 네모 */
  const ratio = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), W1 = Z.W * .5, gap = small ? 6 : 16, H = Z.H - (small ? 0 : 6), C0 = M.corner(s.H, s.L), hh = (H - (small ? 6 : 14)) / 2, z = (W1 - (small ? 60 : 130)) / C0.c, u = still ? 1 : ease((m.t % 4.2 - .5) / 1.6); back(g, w, h);
    [[HOT, C0.a, C0.b, K(s.H), J(M.Q), HOTT], [COLD, C0.d, C0.c, K(s.L), J(QL(s)), LOST]].forEach(([c, a, b, T, q, qc], i) => { const y = Z.y0 + i * (hh + (small ? 6 : 14)), v = i ? mix(b, a, u) : mix(a, b, u), x = Z.x0 + (small ? 10 : 20), ch = hh * (small ? .27 : .34), cy = y + hh * (small ? .24 : .28); card(g, Z.x0, y, W1, hh, small ? 9 : 12); const wmax = C0.c * z; pen.box(g, x - 3, cy - 3, wmax + 6, ch + 6, 4, '#c5d0d9'); pen.box(g, x, cy, wmax, ch, 2, '#f4f7f9'); pen.box(g, x, cy, v * z, ch, 2, soft(heat(i ? s.L : s.H), .45)); pen.box(g, x + v * z - (small ? 2 : 4), cy, small ? 5 : 10, ch, 2, '#5d6a76'); pen.box(g, x + v * z, cy + ch * .4, max(0, wmax - v * z) + (small ? 14 : 30), ch * .2, 2, '#96a4af');
      for (const e of [a, b]) { pen.line(g, [[x + e * z, cy + ch + 4], [x + e * z, cy + ch + (small ? 9 : 14)]], '#8b97a2', 1.6); pen.text(g, `${trim(e, 1)}`, x + e * z, cy + ch + (small ? 16 : 26), small ? 13 : 16, {halo: 0, c: C.soft}); } pen.text(g, small ? T : `${i ? '차가울 때' : '뜨거울 때'} ${T}`, x, y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: i ? COLD : HOTT}); pen.text(g, `${trim(C0.x, 2)}배`, Z.x0 + W1 - (small ? 26 : 50), y + (small ? 12 : 22), small ? 14 : 19, {halo: 0, w: 600, c: EFF}); pen.text(g, i ? `버린 열 ${q}` : `받은 열 ${q}`, x, y + hh - (small ? 10 : 20), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: qc}); if (!small) pen.text(g, 'L', x + b * z + 24, cy + ch + 26, 15, {halo: 0, c: C.soft}); });
    const x = Z.x0 + W1 + gap, W = Z.x1 - x, l = x + (small ? 36 : 66), b = Z.y0 + H - (small ? 34 : 62), t = Z.y0 + (small ? 26 : 44), Y = T => mix(b, t, T / max(600, s.H)), S0 = M.lost(s.H), bw = (W - (small ? 46 : 92)) * min(1, S0 / 2.2); card(g, x, Z.y0, W, H, small ? 9 : 12); pen.line(g, [[l, t - 6], [l, b], [x + W - 8, b]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, small ? '온도' : '온도 (K)', x + (small ? 6 : 14), Z.y0 + (small ? 11 : 20), small ? 13 : 15, {al: 'left', halo: 0, w: 600});
    pen.box(g, l, Y(s.H), bw, Y(s.L) - Y(s.H), 0, 'rgba(31,127,76,.35)'); pen.box(g, l, Y(s.L), bw, b - Y(s.L), 0, 'rgba(160,58,148,.35)'); frame(g, l, Y(s.H), bw, b - Y(s.H), 0, HOT, small ? 2 : 3.4); pen.line(g, [[l, Y(s.L)], [l + bw, Y(s.L)]], COLD, small ? 2 : 3.4); for (const [T, c] of [[s.H, HOTT], [s.L, COLD]]) pen.text(g, num(T), l - (small ? 4 : 8), Y(T), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c}); pen.text(g, `일 ${J(WK(s))}`, l + bw / 2, (Y(s.H) + Y(s.L)) / 2, small ? 14 : 21, {halo: 0, w: 600, c: WORK}); pen.text(g, `버림 ${J(QL(s))}`, l + bw / 2, (Y(s.L) + b) / 2, small ? 14 : 21, {halo: 0, w: 600, c: LOST}); pen.span(g, l, b + (small ? 8 : 14), l + bw, b + (small ? 8 : 14), C.ink, small ? 1.6 : 2.4, small ? 3 : 5); pen.text(g, `열 ÷ 온도 = ${S0.toFixed(1)}${small ? '' : ' J/K'}`, l + bw / 2, b + (small ? 22 : 38), small ? 13 : 17, {halo: 0, w: 600});
  };
  /* 섭씨로 나누면 안 되는 까닭: 온도계의 0 */
  const celsius = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, H = Z.H - (small ? 40 : 84), y0 = Z.y0 + (small ? 6 : 16); back(g, w, h);
    [['섭씨', 27, 127, -273, '0 ℃부터 잰 높이'], ['절대 온도', 300, 400, 0, '0 K부터 잰 높이']].forEach(([n, a, b, zero, foot], i) => { const cx = Z.x0 + Z.W * (.28 + i * .44), yb = y0 + H, Y = T => mix(yb, y0 + (small ? 6 : 14), T / 430), lw = Z.W * .13, z0 = i ? 0 : 273; g.save(); if (i && !on) g.globalAlpha = .25; pen.box(g, cx - 13 * k, y0, 26 * k, H, 13 * k, '#fff'); frame(g, cx - 13 * k, y0, 26 * k, H, 13 * k, '#a9b6c2', 2); pen.box(g, cx - 8 * k, Y(400), 16 * k, yb - Y(400) - 6 * k, 8 * k, '#d9583a'); for (let T = 0; T <= 420; T += 50) pen.line(g, [[cx + 15 * k, Y(T)], [cx + 24 * k, Y(T)]], '#8b97a2', 1.4);
      pen.line(g, [[cx - lw, Y(z0)], [cx + lw, Y(z0)]], C.ink, small ? 2 : 3); pen.text(g, i ? '0 K' : '0 ℃', cx + lw + 4, Y(z0) + (small && !i ? 6 : 0), small ? 13 : 17, {al: 'left', w: 600}); for (const [T, c, t] of [[400, HOTT, `${b}`], [300, COLD, `${a}`]]) { pen.line(g, [[cx - lw, Y(T)], [cx + lw, Y(T)]], c, small ? 1.6 : 2.4, [5, 4]); pen.text(g, t, cx + lw + 4, Y(T) - (small && !i && T === 300 ? 5 : 0), small ? 14 : 19, {al: 'left', w: 600, c}); } pen.span(g, cx - lw * .72, Y(z0), cx - lw * .72, Y(300), COLD, small ? 2 : 3.4, 5 * k); pen.span(g, cx - lw * 1.05, Y(z0), cx - lw * 1.05, Y(400), HOTT, small ? 2 : 3.4, 5 * k); pen.text(g, i ? '300 ÷ 400 = 0.75' : '27 ÷ 127 = 0.21', cx, yb + (small ? 13 : 26), small ? 13 : 19, {w: 600, c: i ? WORK : BAD}); pen.text(g, foot, cx, yb + (small ? 28 : 50), small ? 13 : 16, {c: C.soft}); g.restore(); });
  };

  const round1 = {
    k: '순환', nick: '카르노 순환',
    s: {H: 600, L: 300}, b: {H: 600, L: 300}, act: 'H', cols: '1.05fr 1.1fr 1.2fr',
    n: {
      H: {i: 1, at: [0, 0], n: '뜨거운 통', u: 'K', min: 400, max: 800, step: 50, x0: 350, c: HOT, t: HOTT},
      L: {i: 1, at: [0, 1], n: '차가운 통', u: 'K', min: 250, max: 350, step: 10, x0: 250, c: COLD},
      q: {at: [1, .5], n: '버린 열', u: 'J', c: LOST, f: QL, lo: () => 0, hi: () => 1100, e: s => `1200 J × ${tint(COLD, num(s.L))} ÷ ${tint(HOTT, num(s.H))}`},
      W: {at: [2, 0], n: '한 바퀴에 한 일', u: 'J', c: WORK, f: WK, lo: () => 0, hi: () => 900, e: s => `1200 J − ${tint(LOST, J(QL(s)))}`},
      e: {at: [2, 1], n: '열효율', u: '%', d: 1, c: EFF, f: s => EF(s) * 100, fmt: v => trim(v, 1), lo: () => 0, hi: () => 75, tag: () => '', e: s => `1 − ${tint(COLD, num(s.L))} ÷ ${tint(HOTT, num(s.H))}`},
    },
    l: [['H', 'q', '뜨거울수록 적게'], ['L', 'q', '차가울수록 적게'], ['q', 'W', '버리고 남은 것'], ['q', 'e']],
    steps: [
      {
        k: '예상', h: '열 1200 J을 받은 기체는<br>얼마나 일을 할까요?', p: '600 K인 통 위에서 기체가 천천히 부풀어요. 식을 틈이 없게 열이 계속 들어와서 온도는 내내 600 K이에요.',
        s: {H: 600, L: 300}, show: [], fix: 1, ui: {run: 'hot', wait0: 1}, ask: ['절반쯤인 600 J', '900 J쯤', '남김없이 1200 J'],
        a: {h: '받은 열이 남김없이<br>일이 돼요', show: [], ui: {run: 'hot'}, p: ['온도가 그대로이니 기체 안에 쌓이는 에너지가 없어요. 그래서 1200 J이 모두 일이 돼요. 그럼 효율 100%일까요?', '온도가 그대로이니 기체 안에 쌓이는 에너지가 없어요. 그래서 1200 J이 모두 일이 돼요. 그럼 효율 100%일까요?', '맞아요. 온도가 그대로이니 기체 안에 쌓이지 않아요. 그럼 효율 100%일까요? 문제는 한 번뿐이라는 거예요.']},
        go: '되돌아와야 해요',
      },
      {
        k: '식히기', h: '단열 받침 위에서<br>더 부풀며 식어요', p: '계속 일하려면 처음 부피로 되눌러야 해요. 뜨거울 때 누르면 번 일을 다 써 버려요. 그래서 열을 막고 더 부풀려 300 K까지 식혀요.',
        s: {H: 600, L: 300}, show: [], lit: ['H', 'L'], fix: 1, ui: {run: 'cool'},
      },
      {
        k: '되누르기', h: '차가울 때 되누르면<br>힘이 덜 들어요', p: '기체가 차가우면 압력이 절반이라 600 J만 들어요. 그 600 J은 열이 되어 차가운 통으로 나가요. 번 일 1200 J에서 절반이 남는 대신 열도 절반을 버려요.',
        s: {H: 600, L: 300}, show: ['q'], lit: ['q'], fix: 1, ui: {force: 1},
      },
      {
        k: '한 바퀴', h: '네 과정이 이어지면<br>고리가 닫혀요', p: '차가울 때 누른 뒤에는 열을 막고 더 눌러요. 그러면 600 K로 되돌아와서 몇 바퀴든 되풀이할 수 있어요. 이것을 <b>카르노 순환</b>이라고 해요.',
        s: {H: 600, L: 300}, show: ['q', 'W'], lit: ['q', 'W'], fix: 1, ui: {run: 'ring'},
      },
      {
        k: '넓이', h: '밀어낸 일에서 눌러 준 일을<br>빼면 고리의 넓이예요', p: '곡선 아래 넓이가 일이에요. 단열로 부풀 때와 단열로 누를 때의 일은 935 J로 똑같아서 서로 지워져요. 남는 것은 1200 − 600 = 600 J이에요.',
        s: {H: 600, L: 300}, show: ['q', 'W'], lit: ['q', 'W'], fix: 1, ui: {areas: 1},
      },
      {
        k: '열과 온도', h: '드나든 열은<br>절대 온도에 비례해요', p: '두 등온 과정은 부피가 똑같이 2.62배로 바뀌어요. 그러면 열은 온도에만 비례해요. 1200 ÷ 600과 600 ÷ 300이 2.0으로 같으니 효율은 온도만으로 정해져요.',
        s: {H: 600, L: 300}, lit: ['H', 'L', 'q', 'e'], fix: 1, ui: {ratio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.H)} K와 ${num(s.L)} K 사이에서는<br>${pct(EF(s))}%가 일이 돼요`, p: '두 통의 온도를 바꿔 보세요. 한 바퀴에 받는 열은 1200 J 그대로예요. <b>e = 1 − T<sub>낮</sub>/T<sub>높</sub></b>',
        s: {H: 700, L: 300}, ui: {run: 'ring'},
      },
      {
        k: '문제', tasks: [
          {
            h: '버리는 열을 480 J로<br>줄여 보세요', p: '한 바퀴에 1200 J을 받아요. 차가운 통은 300 K 그대로예요. 뜨거운 통을 몇 K로 해야 할까요?',
            s: {H: 500, L: 300}, b: {H: 500, L: 300}, show: [], fix: ['L'], ui: {run: 'ring', hide: 1}, after: {hide: 0}, btn: '확인', ok: m => abs(QL(m.s) - 480) < 1, yes: '맞았어요. 750 K이에요', yp: '열 ÷ 온도가 같아야 해요. 480 ÷ 300 = 1.6이니 1200 ÷ 1.6 = 750 K이에요. 이때 효율은 60%예요.',
            no: ({s}) => `${num(s.H)} K이면 1200 × 300 ÷ ${num(s.H)} = ${num(QL(s))} J을 버려요. ${QL(s) > 480 ? '더 뜨거워야 해요.' : '너무 뜨거워요.'}`,
          },
          {
            h: '500 K와 300 K 사이에서<br>1200 J을 받으면 한 일은?', p: '카르노 기관이 한 바퀴 돌았어요.',
            s: {H: 500, L: 300}, b: {H: 500, L: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {run: 'ring'}, after: {run: 0, ratio: 1}, ask: ['240 J', '480 J', '720 J'], ok: 1,
            yes: '맞았어요. 480 J이에요', yp: '효율은 1 − 300 ÷ 500 = 0.4예요. 1200 × 0.4 = 480 J이 일이 되고 720 J을 버려요.',
            why: ['한 일은 온도 차이 200 K가 뜨거운 쪽의 몇 분의 몇인지로 정해져요. 200 ÷ 500을 구해 보세요.', '', '차가운 통에 버린 열이에요. 1200 J에서 이것을 빼야 해요.'],
          },
          {
            h: '127 ℃와 27 ℃ 사이<br>카르노 기관의 효율은?', p: '1 − 27 ÷ 127을 계산하면 79%가 나와요. 맞을까요?',
            s: {H: 400, L: 300}, b: {H: 400, L: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {cel: 1}, after: {cel: 2}, ask: ['79%가 맞다', '25%이다', '온도만으로는 모른다'], ok: 1,
            yes: '맞았어요. 25%예요', yp: '절대 온도로 바꾸면 400 K와 300 K예요. 1 − 300 ÷ 400 = 0.25예요. 섭씨 0도는 물이 어는 온도일 뿐이라 비를 구하는 데 쓰면 안 돼요.',
            why: ['물이 어는 온도부터 잰 높이로 나눈 값이에요. 온도의 진짜 바닥은 어디일까요?', '', '카르노 기관은 두 온도만 알면 효율이 정해져요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e * .9; },
    draw(g, w, h, m) { const {ui} = m; if (ui.force) force(g, w, h, m); else if (ui.areas) areas(g, w, h, m); else if (ui.ratio) ratio(g, w, h, m); else if (ui.cel) celsius(g, w, h, m, ui.cel === 2); else { if (!ui.run) ui.run = 'ring'; cycle(g, w, h, m); } },
  };
  /* ══ 2. 한계 ══ : 엔트로피 구슬 하나 = 0.1 J/K */
  const NEED = s => M.dump(s.H, s.L), DS = s => M.total(s.H, s.L, s.q), sg = (v, d = 1) => (abs(v) < .5 * Math.pow(10, -d) ? '0' : `${v < 0 ? '−' : '+'}${abs(v).toFixed(d)}`), bead = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r, ENT); pen.dot(g, x - r * .3, y - r * .35, r * .32, 'rgba(255,255,255,.75)'); g.restore(); };
  const hole = (g, x, y, r) => { g.save(); g.setLineDash([2.5, 2.5]); ring(g, x, y, r, ENT, 1.4); g.restore(); };
  const tankBox = (g, x, y, w, h, hot, k, t) => { pen.box(g, x, y, w, h, 9 * k, hot ? '#d9583a' : '#3d7fce'); pen.box(g, x + 5 * k, y + 5 * k, w - 10 * k, h - 10 * k, 6 * k, hot ? '#f8ad6b' : '#b7dcf7'); if (hot) for (let j = 0; j < 4; j++) flame(g, x + w * (.2 + j * .2), y + h - 6 * k, .8 * k, t + j); else for (let j = 0; j < 3; j++) { const p = Array.from({length: 13}, (_, i) => [x + 8 * k + (w - 16 * k) * i / 12, y + h * (.4 + .22 * j) + 3 * k * sin(i * 1.3 + t * 1.4 + j)]); pen.line(g, p, 'rgba(255,255,255,.8)', 2.4 * k); } };
  const motor = (g, x, y, r, t, run) => { const a = run ? t * 3 : .6; pen.box(g, x - r * 1.25, y + r * .95, r * 2.5, r * .28, 4, '#5d6a76'); pen.box(g, x - r * .16, y, r * .32, r, 2, '#7f8d99'); const G0 = g.createLinearGradient(x - r, y - r, x + r, y + r); G0.addColorStop(0, '#f1f5f8'); G0.addColorStop(.5, '#a9b7c3'); G0.addColorStop(1, '#6f7e8b'); ring(g, x, y, r * .86, G0, r * .26); for (let i = 0; i < 6; i++) { const b = a + i * TAU / 6; pen.line(g, [[x + r * .16 * cos(b), y + r * .16 * sin(b)], [x + r * .76 * cos(b), y + r * .76 * sin(b)]], '#8d9aa6', r * .1); } pen.dot(g, x, y, r * .2, '#4f5d69'); };
  /* 마찰이 없는 기관: 받은 열이 어디로 갈까 */
  const mill = (g, w, h, m, on) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, y = Z.y0 + Z.H * .62, tw = Z.W * .2, th = Z.H * .3, R0 = Z.H * .17, cx = Z.x0 + Z.W * .5, B = Z.H * .22, u = on ? ease(m.t / 1.4) : 0; back(g, w, h, '#fbeadf', '#fbfaf8');
    pen.area(g, [[Z.x0 + tw - 4, y - B / 2], [cx, y - B / 2], [cx, y + B / 2], [Z.x0 + tw - 4, y + B / 2]], '#f3a766'); if (u > 0) { const e = EF(s), wb = B * e, qb = B - wb, X = mix(cx, Z.x1 - tw + 4, u), T = y - B / 2; pen.area(g, [[cx, y + B / 2 - qb], [X, y + B / 2 - qb], [X, y + B / 2], [cx, y + B / 2]], '#d08bc6'); const up = mix(T, Z.y0 + (small ? 34 : 64), u), g1 = cx + R0 * 1.15; g.beginPath(); g.moveTo(cx, T); g.lineTo(g1 - wb * .2, T); g.quadraticCurveTo(g1 + wb * .3, T, g1 + wb * .3, T - wb); g.lineTo(g1 + wb * .3, up); g.lineTo(g1 + wb * 1.3, up); g.lineTo(g1 + wb * 1.3, T); g.quadraticCurveTo(g1 + wb * 1.3, T + wb, g1 - wb * .2, T + wb); g.lineTo(cx, T + wb); g.closePath(); g.fillStyle = '#5bab80'; g.fill(); }
    const S = still ? 0 : m.t; for (let i = 0; i < 7; i++) { const p = (S * .3 + i / 7) % 1; pen.dot(g, mix(Z.x0 + tw, cx - R0, p), y + B * .3 * sin(i * 2.4), 3 * k, '#fff'); if (u >= 1) pen.dot(g, mix(cx + R0 * 1.8, Z.x1 - tw, p), y + B * (.5 - (1 - EF(s)) * (.2 + .6 * rnd(i, 2))), 3 * k, '#fff'); }
    motor(g, cx, y, R0 * 1.3, S, 1); tankBox(g, Z.x0, y - th / 2, tw, th, 1, k, m.t); tankBox(g, Z.x1 - tw, y - th / 2, tw, th, 0, k, m.t); const px = small ? 13 : 17; pen.text(g, (small ? '' : '뜨거운 통 ') + K(s.H), Z.x0 + tw / 2, y + th / 2 + (small ? 10 : 18), px, {w: 600, c: HOTT, W: w}); pen.text(g, (small ? '' : '차가운 통 ') + K(s.L), Z.x1 - tw / 2, y + th / 2 + (small ? 10 : 18), px, {w: 600, c: COLD, W: w}); pen.text(g, '열 1200 J', Z.x0 + tw / 2, y - th / 2 - (small ? 10 : 18), small ? 14 : 20, {w: 600, c: HOTT}); pen.text(g, '마찰 0', cx - R0 * 1.3, y - R0 * 1.7 - (small ? 4 : 8), small ? 14 : 20, {w: 600, c: C.soft});
    if (!on) { pen.text(g, '일은 얼마나?', cx + R0, Z.y0 + (small ? 16 : 34), small ? 15 : 24, {w: 600, c: WORK}); pen.text(g, '?', mix(cx + R0 * 1.3, Z.x1 - tw, .5), y, small ? 24 : 40, {c: LOST, w: 600}); } else if (u >= 1) { pen.text(g, `일 ${J(WK(s))}`, cx + R0 * 1.15 + B * EF(s) * .8, Z.y0 + (small ? 18 : 40), small ? 15 : 24, {w: 600, c: WORK}); pen.text(g, `버림 ${J(NEED(s))}`, Z.x1 - tw / 2, y - th / 2 - (small ? 10 : 18), small ? 14 : 20, {w: 600, c: LOST}); }
  };
  /* 구슬 하나에 딸린 열: 600 K에서 60 J, 300 K에서 30 J */
  const lots = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, gap = small ? 6 : 16, cw = (Z.W - gap) / 2, H = Z.H - (small ? 0 : 6); back(g, w, h);
    [[s.H, 1, HOTT, M.Q], [s.L, 0, COLD, 600]].forEach(([T, hot, c, q], i) => { const x = Z.x0 + i * (cw + gap), n = round(q / T * 10), per = T / 10, c5 = 5, tx = x + (small ? 12 : 30), tw = cw - (small ? 24 : 60), th = H * .23, ty = Z.y0 + (small ? 22 : 42); card(g, x, Z.y0, cw, H, small ? 9 : 12); pen.text(g, `${hot ? '뜨거운 통' : '차가운 통'} ${K(T)}`, x + cw / 2, Z.y0 + (small ? 12 : 23), small ? 14 : 18, {halo: 0, w: 600, c}); tankBox(g, tx, ty, tw, th, hot, k, m.t);
      const gy = ty + th + (small ? 14 : 30), dx = tw / c5, rows = Math.ceil(n / c5), dy = (Z.y0 + H - (small ? 40 : 82) - gy) / (rows - .4), cnt = still ? n : clamp(floor((m.t - i * 1.6) * 14), 0, n); for (let j = 0; j < cnt; j++) { const X = tx + dx * (j % c5 + .5), Y = gy + dy * floor(j / c5) + dy * .2, r = sqrt(per / 60) * min(dx, dy) * .46; pen.dot(g, X, Y, r, hot ? 'rgba(240,134,43,.35)' : 'rgba(35,96,196,.2)'); bead(g, X, Y, min(small ? 3 : 6, r * .6)); if (!small && j < 1) pen.text(g, J(per), X, Y - r - 9, 14, {w: 600, c}); }
      pen.text(g, `${J(q)} ÷ ${num(T)} K`, x + cw / 2, Z.y0 + H - (small ? 27 : 53), small ? 13 : 17, {halo: 0, c: C.soft, w: 600}); pen.text(g, small ? `${hot ? '−' : '+'}2.0 J/K` : `${hot ? '잃은' : '얻은'} 엔트로피 2.0 J/K`, x + cw / 2, Z.y0 + H - (small ? 11 : 24), small ? 15 : 21, {halo: 0, c: ENT, w: 600}); });
  };
  /* 장부 셋: 버린 열 0, 600, 900 */
  const books = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), gap = small ? 5 : 14, cw = (Z.W - gap * 2) / 3, H = Z.H - (small ? 0 : 6); back(g, w, h);
    [[0, '일어날 수 없어요', BAD], [600, '딱 한계예요', ENT], [900, '일어날 수 있어요', C.ink]].forEach(([q, say, c], i) => { const on = still ? 1 : ease((m.t - i * .8) / .5); if (on <= 0) return; g.save(); g.globalAlpha = on; const x = Z.x0 + i * (cw + gap), T = M.total(s.H, s.L, q), px = small ? 13 : 16; card(g, x, Z.y0, cw, H, small ? 9 : 12, i ? 'rgba(255,255,255,.97)' : '#fdeeea'); pen.text(g, small ? `${J(q)} 버림` : `${J(q)}을 버리면`, x + cw / 2, Z.y0 + (small ? 13 : 24), small ? 13 : 18, {halo: 0, w: 600, c: LOST}); pen.text(g, small ? `일 ${J(M.Q - q)}` : `일은 ${J(M.Q - q)}`, x + cw / 2, Z.y0 + (small ? 29 : 48), px, {halo: 0, w: 600, c: WORK}); const y0 = Z.y0 + (small ? 58 : 96), y1 = Z.y0 + H - (small ? 40 : 82);
      [[20, 0, small ? '잃음' : '뜨거운 통이 잃음'], [round(q / s.L * 10), 1, small ? '얻음' : '차가운 통이 얻음']].forEach(([n, f, t]) => { const cx = x + cw * (.27 + .46 * f), r = small ? 3.2 : min(7.6, cw * .031), dx = cw * .4 / 5, dy = min((y1 - y0) / 6.4, r * 3.4); pen.text(g, t, cx, y0 - (small ? 13 : 22), small ? 13 : 14, {halo: 0, c: C.soft, W: 0}); for (let j = 0; j < n; j++) { const X = cx + (j % 5 - 2) * dx, Y = y0 + floor(j / 5) * dy + r; f ? bead(g, X, Y, r) : small ? ring(g, X, Y, r - .6, ENT, 1) : hole(g, X, Y, r); } if (!n) pen.text(g, '없음', cx, y0 + dy * 2, px, {halo: 0, c: BAD, w: 600}); });
      pen.line(g, [[x + cw * .08, y1 + (small ? 2 : 6)], [x + cw * .92, y1 + (small ? 2 : 6)]], C.line, 1.5); pen.text(g, `전체 ${sg(T)}`, x + cw / 2, Z.y0 + H - (small ? 26 : 52), small ? 16 : 24, {halo: 0, w: 600, c}); pen.text(g, say, x + cw / 2, Z.y0 + H - (small ? 10 : 22), small ? 13 : 17, {halo: 0, w: 600, c}); g.restore(); });
  };
  /* 폭포: 높이가 온도. 구슬이 떨어지며 바퀴를 돌린다 */
  const fallG = m => { const Z = zone(m), {small} = m, bench = m.ui.bench, W = Z.W * (bench ? (small ? .6 : .62) : 1), yb = Z.y1 - (small ? 20 : 36), yt = Z.y0 + (small ? 22 : 40); return {Z, W, yb, Y: T => mix(yb, yt, T / (bench ? 900 : 680)), x0: Z.x0 + (small ? 33 : 56), x1: Z.x0 + W - (small ? 2 : 10)}; };
  const fall = (g, w, h, m) => {
    const {small, s, ui} = m, F = fallG(m), {Z, Y, yb, x0, x1} = F, k = small ? .5 : 1, W = x1 - x0, yH = Y(s.H), yL = Y(s.L), hw = W * .36, cxw = x0 + W * .53, cx0 = x0 + W * .64, bad = ui.bench && !ui.hide && DS(s) < -.001, S = still || bad ? .5 : m.mem.ro || 0, px = small ? 13 : 16; back(g, w, h, '#eef3f6', '#fbfaf8');
    pen.line(g, [[x0 - 8, Z.y0 + (small ? 8 : 14)], [x0 - 8, yb], [x1, yb]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, small ? 'K' : '온도 (K)', small ? x0 - 18 : Z.x0, Z.y0 + (small ? 12 : 18), px, {al: small ? 'center' : 'left', w: 600}); for (const [T, c] of [[0, C.soft], [s.L, COLD], [s.H, HOTT]]) { pen.text(g, num(T), x0 - (small ? 12 : 16), Y(T), px, {al: 'right', w: 600, c}); if (T) pen.line(g, [[x0 - 8, Y(T)], [x1, Y(T)]], 'rgba(120,132,145,.35)', 1.2, [4, 5]); }
    pen.box(g, x0, yH, hw, yb - yH, 0, 'rgba(240,134,43,.16)'); pen.box(g, cx0, yL, x1 - cx0, yb - yL, 0, 'rgba(160,58,148,.14)'); const th = small ? 15 : 30; pen.box(g, x0, yH, hw, th, 5 * k, '#e8743b'); pen.box(g, cx0, yL, x1 - cx0, th, 5 * k, '#4f8fdc'); if (!small) { pen.text(g, '뜨거운 통', x0 + hw / 2, yH + th / 2, 15, {halo: 0, c: '#fff', w: 600}); pen.text(g, '차가운 통', (cx0 + x1) / 2, yL + th / 2, 15, {halo: 0, c: '#fff', w: 600}); }
    const drop = yL - yH, R0 = clamp(drop * .36, 12 * k, 52 * k), wy = yH + drop * .52, wx = cxw + R0 * .62, a = S * 5; g.save(); g.translate(wx, wy); g.rotate(a); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); pen.box(g, R0 * .2, -R0 * .07, R0 * .8, R0 * .14, 2, '#8a6a45'); pen.box(g, R0 * .82, -R0 * .24, R0 * .16, R0 * .48, 2, '#a5825a'); } ring(g, 0, 0, R0 * .62, '#8a6a45', R0 * .1); pen.dot(g, 0, 0, R0 * .18, '#5b4630'); g.restore();
    const r = small ? 3.4 : 6.4, n = ui.bench ? round(M.lost(s.H) * 4) : 6, path = p => (p < .4 ? [mix(x0 + r, cxw - R0 * .5, p / .4), yH - r] : p < .68 ? [cxw - R0 * .5 + (R0 * 1.0) * ((p - .4) / .28), mix(yH - r, yL - r, Math.pow((p - .4) / .28, 1.7))] : [mix(cxw + R0 * .5, x1 - r * 2, (p - .68) / .32), yL - r]); for (let i = 0; i < n; i++) { const p = (S * .16 + i / n) % 1, q = path(p); bead(g, ...q, r, p > .94 ? (1 - p) / .06 : p < .05 ? p / .05 : 1); }
    if (ui.bench) { const ex = ui.hide ? 0 : max(0, round(DS(s) * 4)); for (let i = 0; i < ex; i++) { const p = (S * .16 + i / ex + .07) % 1, X = mix(cxw + R0 * .6, x1 - r * 2, p); g.save(); g.globalAlpha = min(1, (1 - p) * 6); ring(g, X, yL - r * 3.4, r, BAD, small ? 1.6 : 2.4); bead(g, X, yL - r * 3.4, r * .72); g.restore(); } }
    if (!ui.bench) { const f = v => J(v), big = small ? 15 : 24; pen.span(g, x0 + hw * .8, yH + th + 3, x0 + hw * .8, yb - 2, HOTT, small ? 1.6 : 2.6, 6 * k); pen.text(g, small ? '구슬 하나에' : '구슬 하나가 데려온 열', x0 + hw * .38, mix(yH, yb, .5), px, {c: C.soft, W: 0}); pen.text(g, f(s.H / 10), x0 + hw * .38, mix(yH, yb, .5) + (small ? 18 : 30), big, {w: 600, c: HOTT}); const cxr = mix(cx0, x1, .62); pen.span(g, cx0 + (x1 - cx0) * .2, yH, cx0 + (x1 - cx0) * .2, yL - r * 2.6, WORK, small ? 1.6 : 2.6, 6 * k); pen.text(g, small ? '일' : '바퀴가 얻은 일', cxr, mix(yH, yL, .32), px, {c: C.soft}); pen.text(g, f((s.H - s.L) / 10), cxr, mix(yH, yL, .32) + (small ? 18 : 30), big, {w: 600, c: WORK}); pen.text(g, small ? '버린 열' : '꼭 내려놓을 열', cxr, mix(yL + th, yb, small ? .3 : .3), px, {c: C.soft}); pen.text(g, f(s.L / 10), cxr, mix(yL + th, yb, small ? .3 : .3) + (small ? 17 : 30), big, {w: 600, c: LOST}); pen.text(g, small ? '높이가 온도, 구슬 하나는 0.1 J/K' : '높이가 온도예요. 구슬 하나는 엔트로피 0.1 J/K', (x0 + x1) / 2, yb + (small ? 11 : 19), px, {c: C.soft}); return; }
    /* 오른쪽 장부 */ const X = Z.x0 + F.W + (small ? 4 : 14), cw = Z.x1 - X, H = Z.H - (small ? 0 : 6), a0 = M.lost(s.H), b0 = M.gain(s.q, s.L), t0 = DS(s), y1 = Z.y0 + H - (small ? 58 : 108), y0 = Z.y0 + (small ? 32 : 60), hid = ui.hide; card(g, X, Z.y0, cw, H, small ? 9 : 12, bad && !hid ? '#fdeeea' : 'rgba(255,255,255,.97)'); if (!small) pen.text(g, '엔트로피 장부 (J/K)', X + cw / 2, Z.y0 + 20, 15, {halo: 0, w: 600});
    [[a0, '잃음', 0], [b0, '얻음', 1]].forEach(([v, t, f]) => { const c = X + cw * (.28 + .44 * f), bw = cw * .26, hh = (y1 - y0) * v / 5; if (f && hid) pen.text(g, '?', c, mix(y0, y1, .6), small ? 20 : 34, {halo: 0, c: ENT, w: 600}); else { if (f) pen.box(g, c - bw / 2, y1 - hh, bw, hh, 2, ENT); else { pen.box(g, c - bw / 2, y1 - hh, bw, hh, 2, 'rgba(15,125,132,.14)'); g.save(); g.setLineDash([4, 3]); frame(g, c - bw / 2, y1 - hh, bw, hh, 2, ENT, 1.6); g.restore(); } pen.text(g, v.toFixed(1), c, y1 - hh - (small ? 8 : 13), small ? 13 : 17, {halo: 0, w: 600, c: ENT}); } pen.text(g, t, c, y1 + (small ? 10 : 17), small ? 13 : 15, {halo: 0, c: C.soft}); });
    pen.line(g, [[X + cw * .08, y1], [X + cw * .92, y1]], '#8b97a2', 1.6); pen.text(g, hid ? '전체 ?' : `전체 ${sg(t0, 2)}`, X + cw / 2, Z.y0 + H - (small ? 29 : 60), small ? 15 : 23, {halo: 0, w: 600, c: hid ? C.soft : bad ? BAD : ENT}); pen.text(g, hid ? '몇일까요?' : bad ? (small ? '불가능해요' : '일어날 수 없어요') : abs(t0) < .001 ? '딱 한계예요' : '가능해요', X + cw / 2, Z.y0 + H - (small ? 12 : 26), small ? 13 : 17, {halo: 0, w: 600, c: hid ? C.soft : bad ? BAD : C.ink}); if (ui.knob) for (const [id, T, x] of [['H', s.H, x0 + W * .18], ['L', s.L, (cx0 + x1) / 2]]) pen.knob(g, x, Y(T) + (small ? 29 : 54), id === 'H' ? HOTT : COLD, 'y', m.hot === id || m.hold === id, small ? 11 : 14);
  };
  /* 석탄 발전소: 보일러, 터빈, 식히는 바닷물 */
  const plant = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, W1 = Z.W * (small ? .62 : .64), u = Z.H / 330, sea = Z.y1 - Z.H * .13; pen.fade(g, 0, 0, w, h, '#dcebf6', '#f7f6f2'); pen.box(g, 0, sea, w, h - sea, 0, '#5e9fd2'); for (let j = 0; j < 2; j++) pen.line(g, Array.from({length: 41}, (_, i) => [w * i / 40, sea + (9 + j * 14) * k + 3 * k * sin(i * 1.1 + m.t * 1.3 + j * 2)]), 'rgba(255,255,255,.55)', 2 * k); pen.box(g, 0, sea - 8 * k, Z.x0 + W1, 14 * k, 0, '#b8b2a4');
    const bx = Z.x0 + W1 * .02, bw = W1 * .25, by = sea - 8 * k, bh = Z.H * .56; pen.box(g, bx + bw * .72, by - bh * 1.34, bw * .2, bh * .5, 2, '#b06a55'); if (!still) for (let i = 0; i < 5; i++) { const p = (m.t * .16 + i / 5) % 1; g.globalAlpha = (1 - p) * .5; pen.dot(g, bx + bw * .82 + p * 40 * k, by - bh * 1.36 - p * 26 * k, (6 + p * 15) * k, '#fff'); g.globalAlpha = 1; } pen.box(g, bx, by - bh, bw, bh, 6 * k, '#7d8b98'); pen.box(g, bx + bw * .14, by - bh * .5, bw * .72, bh * .42, 4 * k, '#3a2a28'); for (let j = 0; j < 3; j++) flame(g, bx + bw * (.3 + j * .2), by - bh * .1, .95 * k * u, m.t + j);
    const tx = Z.x0 + W1 * .44, tw = W1 * .22, ty = by - bh * .72, pipe = (p, c) => pen.line(g, p, c, 8 * k); pipe([[bx + bw * .3, by - bh * .96], [bx + bw * .3, by - bh * 1.1], [tx + 6 * k, by - bh * 1.1], [tx + 6 * k, ty]], '#e2703a'); pen.area(g, [[tx, ty - bh * .09], [tx + tw, ty - bh * .21], [tx + tw, ty + bh * .21], [tx, ty + bh * .09]], '#9eacb8'); for (let i = 1; i < 6; i++) { const X = tx + tw * i / 6, H1 = bh * (.09 + .12 * i / 6), sh = .5 + .5 * sin((still ? 0 : m.t * 9) + i); pen.line(g, [[X, ty - H1], [X, ty + H1]], `rgba(${round(70 + sh * 60)},${round(85 + sh * 60)},100,.9)`, 3 * k); } pen.line(g, [[tx + tw, ty], [tx + tw * 1.45, ty]], '#6f7e8b', 7 * k); pen.box(g, tx + tw * 1.4, ty - bh * .15, W1 * .16, bh * .3, 5 * k, WORK);
    const cy = by - bh * .3, cw = W1 * .24; pipe([[tx + tw * .92, ty + bh * .19], [tx + tw * .92, cy]], '#b38ab8'); pen.box(g, tx + tw * .4, cy, cw, bh * .24, 7 * k, '#d3dfe8'); pipe([[tx + tw * .7, sea + 14 * k], [tx + tw * .7, cy + bh * .12], [tx + tw * .4 + cw * .72, cy + bh * .12], [tx + tw * .4 + cw * .72, sea + 14 * k]], '#2f78c8'); const px = small ? 13 : 16; pen.text(g, '증기 600 ℃', small ? tx + tw * .9 : tx + tw * .55, by - bh * (small ? 1.12 : 1.1) - (small ? 12 : 18), px, {w: 600, c: HOTT, W: w}); pen.text(g, '발전기', tx + tw * 1.4 + W1 * .08, ty + bh * .15 + (small ? 9 : 14), small ? 13 : 15, {w: 600, c: WORK, W: 0}); pen.chip(g, small ? '바닷물 약 30 ℃' : '식히는 바닷물 약 30 ℃', tx + tw * .4 + cw * .5, sea + (small ? 16 : 40), small ? 13 : 15, {c: COLD, W: w});
    const X = Z.x0 + W1 + (small ? 8 : 20), cw2 = Z.x1 - X, H = Z.H - (small ? 0 : 6), y1 = Z.y0 + H - (small ? 26 : 46), y0 = Z.y0 + (small ? 26 : 50); card(g, X, Z.y0, cw2, H, small ? 9 : 12); pen.text(g, small ? '열 가운데 일' : '받은 열 가운데 일이 된 몫', X + cw2 / 2, Z.y0 + (small ? 12 : 22), small ? 13 : 15, {halo: 0, w: 600, W: 0}); [[EF(s), '한계', '#a9cdb9', '65%'], [1 - s.q / M.Q, '실제', WORK, '46%']].forEach(([e, t, c, lab], i) => { const c0 = X + cw2 * (.28 + .44 * i), bw2 = cw2 * .3; pen.box(g, c0 - bw2 / 2, y0, bw2, y1 - y0, 3, '#f0dff0'); const u1 = still ? 1 : ease((m.t - .3 - i * .5) / .8); pen.box(g, c0 - bw2 / 2, y1 - (y1 - y0) * e * u1, bw2, (y1 - y0) * e * u1, 3, c); pen.text(g, `약 ${lab}`, c0, y1 - (y1 - y0) * e - (small ? 9 : 14), small ? 13 : 18, {w: 600, c: i ? WORK : '#3d7f5c', W: 0}); pen.text(g, t, c0, y1 + (small ? 11 : 19), small ? 13 : 16, {halo: 0, w: 600}); });
  };
  /* 10 K를 어느 쪽에 쓸까 */
  const ten = (g, w, h, m, on) => {
    const {small, s} = m, Z = zone(m), gap = small ? 6 : 16, cw = (Z.W - gap) / 2, H = Z.H - (small ? 0 : 6), k = small ? .5 : 1; back(g, w, h);
    [[600, 290, '차가운 쪽을 10 K 낮추기'], [610, 300, '뜨거운 쪽을 10 K 높이기']].forEach(([a, b, t], i) => { const x = Z.x0 + i * (cw + gap), y1 = Z.y0 + H - (small ? 38 : 82), y0 = Z.y0 + (small ? 34 : 64), Y = T => mix(y1, y0, T / 640), cx = x + cw * (small ? .36 : .38), bw = cw * .3, e = 1 - b / a; card(g, x, Z.y0, cw, H, small ? 9 : 12, on && !i ? '#eef7f1' : 'rgba(255,255,255,.97)'); pen.text(g, small ? t.replace(' 낮추기', ' 아래로').replace(' 높이기', ' 위로') : t, x + cw / 2, Z.y0 + (small ? 13 : 26), small ? 13 : 18, {halo: 0, w: 600, c: i ? HOTT : COLD, W: 0});
      pen.box(g, cx - bw / 2, Y(600), bw, Y(300) - Y(600), 0, 'rgba(31,127,76,.3)'); pen.box(g, cx - bw / 2, Y(300), bw, Y(0) - Y(300), 0, 'rgba(160,58,148,.25)'); pen.line(g, [[cx - bw * .7, Y(600)], [cx + bw * .7, Y(600)]], HOTT, small ? 2 : 3.4); pen.line(g, [[cx - bw * .7, Y(300)], [cx + bw * .7, Y(300)]], COLD, small ? 2 : 3.4); pen.line(g, [[cx - bw * .7, y1], [cx + bw * .7, y1]], C.ink, small ? 1.6 : 2.4); for (const [T, c] of [[600, HOTT], [300, COLD], [0, C.soft]]) pen.text(g, `${num(T)}`, cx - bw * .7 - 5, Y(T), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c}); const L = small ? 20 : 38, y = Y(i ? 600 : 300), ax = cx + bw * .95; pen.arrow(g, ax, y, ax, y + (i ? -L * .8 : L), i ? HOTT : COLD, small ? 5 : 9); pen.text(g, `${num(i ? 610 : 290)} K`, ax + (small ? 11 : 22), y + (i ? -L * .4 : L * .5), small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: i ? HOTT : COLD});
      if (on) { pen.text(g, `1 − ${b} ÷ ${a}`, x + cw / 2, Z.y0 + H - (small ? 25 : 54), small ? 13 : 17, {halo: 0, c: C.soft}); pen.text(g, `${pct(e)}%`, x + cw / 2, Z.y0 + H - (small ? 9 : 25), small ? 16 : 26, {halo: 0, w: 600, c: WORK}); } else pen.text(g, '효율은?', x + cw / 2, Z.y0 + H - (small ? 16 : 36), small ? 14 : 20, {halo: 0, w: 600, c: C.soft}); });
  };
  /* 바닷물의 열만으로 가는 배 */
  const ship = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, sea = Z.y0 + Z.H * .56, cx = Z.x0 + Z.W * .42, bob = still ? 0 : 3 * k * sin(m.t * 1.2), L = Z.W * .3, y = sea + bob; pen.fade(g, 0, 0, w, h, '#cfe6f5', '#f1f7fa'); for (const [x, q, z] of [[.7, .2, 1], [.12, .16, .8]]) for (const [d, e] of [[-22, 0], [0, -7], [22, 0]]) oval(g, Z.x0 + Z.W * x + d * k * z, Z.y0 + Z.H * q + e * k * z, 24 * k * z, 13 * k * z, 'rgba(255,255,255,.9)');
    pen.box(g, cx - L * .28, y - 92 * k, L * .5, 34 * k, 4 * k, '#fff'); for (let i = 0; i < 5; i++) pen.dot(g, cx - L * .22 + i * L * .095, y - 75 * k, 5 * k, '#7fb4d8'); pen.box(g, cx - L * .36, y - 60 * k, L * .72, 30 * k, 3 * k, '#f3f6f8'); pen.box(g, cx - L * .06, y - 132 * k, L * .11, 42 * k, 3 * k, '#c9503c'); pen.area(g, [[cx - L * .56, y - 32 * k], [cx + L * .66, y - 32 * k], [cx + L * .48, y + 30 * k], [cx - L * .48, y + 30 * k]], '#2f4a63'); pen.line(g, [[cx - L * .545, y - 22 * k], [cx + L * .625, y - 22 * k]], '#fff', 3 * k);
    const G0 = g.createLinearGradient(0, sea, 0, h); G0.addColorStop(0, 'rgba(70,146,204,.88)'); G0.addColorStop(1, 'rgba(24,84,140,.96)'); pen.area(g, [[0, h], ...Array.from({length: 61}, (_, i) => [w * i / 60, sea + 3 * k * sin(i * .8 + m.t * 1.4)]), [w, h]], G0); for (let i = 0; i < (small ? 22 : 44); i++) { const p = still ? 0 : m.t * .7; pen.dot(g, Z.x0 + Z.W * rnd(i, 1) + 5 * k * sin(p * 3 + i), sea + (Z.y1 - sea) * (.24 + .72 * rnd(i, 2)) + 5 * k * cos(p * 2.6 + i * 2), (2.4 + rnd(i, 3) * 2) * k, 'rgba(255,255,255,.5)'); }
    if (m.A.x0 > 200) veil(g, m.A.x0, h, '232,242,248');
    const ey = sea + (Z.y1 - sea) * .55; for (const d of [-1, 0, 1]) pen.arrow(g, cx + d * L * .24, ey + 34 * k, cx + d * L * .24, sea + 44 * k, HOT, 7 * k); pen.chip(g, '바닷물 290 K에서 열 꺼내기', cx, Z.y1 - (small ? 18 : 34), small ? 13 : 18, {c: HOTT, W: w}); const X = Z.x0 + Z.W * (small ? .8 : .82), Yt = Z.y0 + (small ? 34 : 70); if (!on) pen.chip(g, '연료 없이 갈까요?', X - (small ? 4 : 0), Yt, small ? 13 : 19, {c: C.ink, W: w}); else { pen.chip(g, '둘레도 모두 290 K', X, Yt, small ? 13 : 18, {c: COLD, W: w}); pen.text(g, '1 − 290 ÷ 290', X, Yt + (small ? 26 : 46), small ? 13 : 18, {w: 600}); pen.text(g, '효율 0%', X, Yt + (small ? 45 : 78), small ? 16 : 26, {w: 600, c: BAD}); }
  };

  const limit = {
    k: '한계', nick: '엔트로피와 가장 높은 효율',
    s: {H: 600, L: 300, q: 600}, b: {H: 600, L: 300, q: 600}, act: 'q', cols: '1fr 1.15fr 1.25fr',
    n: {
      H: {i: 1, at: [0, 0], n: '뜨거운 통', u: 'K', min: 400, max: 900, step: 50, x0: 350, c: HOT, t: HOTT},
      L: {i: 1, at: [0, 1], n: '차가운 통', u: 'K', min: 250, max: 350, step: 10, x0: 250, c: COLD},
      need: {at: [1, 0], n: '꼭 버려야 하는 열', u: 'J', c: ENT, f: NEED, lo: () => 0, hi: () => 1100, e: s => `1200 J ÷ ${tint(HOTT, num(s.H))} × ${tint(COLD, num(s.L))}`},
      q: {i: 1, at: [1, 1], n: '실제로 버린 열', u: 'J', min: 0, max: 1200, step: 20, c: LOST},
      S: {at: [2, 0], n: '전체 엔트로피 변화', u: 'J/K', c: ENT, f: DS, plain: 1, fmt: v => sg(v, 2), lo: () => -3, hi: () => 4, tag: () => '', e: s => `(${tint(LOST, num(s.q))} − ${tint(ENT, num(NEED(s)))}) ÷ ${tint(COLD, num(s.L))}`},
      e: {at: [2, 1], n: '기관의 효율', u: '%', c: WORK, f: s => 100 - s.q / 12, fmt: v => trim(v, 1), lo: () => 0, hi: () => 100, tag: () => '', e: s => `(1200 − ${tint(LOST, num(s.q))}) ÷ 1200`},
    },
    l: [['H', 'need'], ['L', 'need'], ['need', 'S', '더 적으면 음수'], ['q', 'S'], ['q', 'e', '적게 버릴수록']],
    steps: [
      {
        k: '예상', h: '마찰을 모두 없애면<br>열이 모두 일이 될까요?', p: '600 K에서 1200 J을 받아 300 K에 버리는 기관이에요. 마찰도, 새는 열도 하나도 없다고 해 봐요.',
        s: {H: 600, L: 300, q: 600}, show: [], fix: 1, ui: {mill: 1}, ask: ['1200 J 모두 된다', '1100 J쯤 된다', '많아야 600 J'],
        a: {h: '마찰이 없어도<br>절반은 버려야 해요', show: [], ui: {mill: 2}, p: ['마찰과는 다른 까닭이 있어요. 600 K와 300 K 사이에서는 누가 만들어도 600 J까지예요.', '조금만 버리면 될 것 같지만 600 K와 300 K 사이에서는 누가 만들어도 600 J까지예요.', '맞아요. 600 K와 300 K 사이에서는 누가 만들어도 600 J까지예요. 마찰이 아니라 다른 까닭이 있어요.']},
        go: '까닭 알아보기',
      },
      {
        k: '구슬', h: '엔트로피는 열을<br>절대 온도로 나눈 값이에요', p: '600 K에서 1200 J이 나오면 뜨거운 통은 2.0 J/K를 잃어요. 0.1 J/K를 구슬 하나로 그렸어요. 차가울수록 적은 열에도 구슬이 하나씩 생겨요.',
        s: {H: 600, L: 300, q: 600}, show: [], lit: ['H', 'L'], fix: 1, ui: {lots: 1},
      },
      {
        k: '장부', h: '전체 구슬은<br>줄어들 수 없어요', p: '저절로 일어나는 일에서 전체 엔트로피는 그대로이거나 늘기만 해요. <b>열역학 제2법칙</b>이에요. 열을 버리지 않으면 구슬 20개가 사라지는 셈이라 그런 기관은 없어요.',
        s: {H: 600, L: 300, q: 600}, act: 'H', show: ['need', 'S'], lit: ['H', 'L', 'need', 'S'], fix: 1, ui: {books: 1},
      },
      {
        k: '폭포', h: '구슬이 식은 만큼만<br>일로 바꿀 수 있어요', p: '구슬 하나는 600 K에서 열 60 J을 데리고 나와요. 300 K에서는 30 J만 내려놓으면 돼요. 남은 30 J이 일이에요. 온도 차이가 클수록 많이 남아요.',
        s: {H: 600, L: 300, q: 600}, show: ['need', 'S', 'e'], lit: ['H', 'L', 'q', 'e'], fix: 1, ui: {fall: 1},
      },
      {
        k: '발전소', h: '좋은 석탄 발전소는<br>46%까지 왔어요', p: '증기는 600 ℃, 식히는 물은 약 30 ℃예요. 한계는 1 − 303 ÷ 873 = 65%예요. 실제로는 마찰과 급한 열 이동 때문에 구슬이 더 생겨서 더 많이 버려요.',
        s: {H: 873, L: 303, q: 648}, b: {H: 873, L: 303, q: 648}, show: ['need', 'S', 'e'], lit: ['q', 'S', 'e'], fix: 1, ui: {plant: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const t = DS(s); return t < -.001 ? `${num(s.q)} J만 버리는 기관은<br>일어날 수 없어요` : t < .001 ? `${num(s.q)} J을 버리면<br>딱 한계인 ${trim(100 - s.q / 12, 1)}%예요` : `${num(s.q)} J을 버리면<br>엔트로피가 ${t.toFixed(2)} 늘어요`; }, p: '통의 높이가 온도예요. 통을 끌거나 막대를 옮겨 보세요. 붉은 테를 두른 구슬은 마찰 때문에 새로 생긴 거예요. <b>Q<sub>낮</sub>/T<sub>낮</sub> ≥ Q<sub>높</sub>/T<sub>높</sub></b>',
        s: {H: 600, L: 300, q: 900}, b: {H: 600, L: 300, q: 900}, ui: {bench: 1, knob: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '가장 효율이 높은 기관이<br>되게 열을 버려 보세요', p: '800 K에서 1200 J을 받고 320 K에 버려요. 전체 엔트로피가 줄지 않는 한 가장 적게 버려야 해요.',
            s: {H: 800, L: 320, q: 900}, b: {H: 800, L: 320, q: 900}, show: [], fix: ['H', 'L'], ui: {bench: 1, hide: 1}, after: {hide: 0}, btn: '돌려 보기', ok: m => m.s.q === 480,
            yes: '맞았어요. 480 J이에요', yp: '뜨거운 통이 잃은 것은 1200 ÷ 800 = 1.5 J/K예요. 320 K에서 1.5가 되려면 1.5 × 320 = 480 J을 버려야 해요. 효율은 60%예요.',
            no: ({s}) => (s.q < 480 ? `${num(s.q)} ÷ 320 = ${(s.q / 320).toFixed(2)}이라 잃은 1.5보다 작아요. 일어날 수 없어요.` : `${num(s.q)} ÷ 320 = ${(s.q / 320).toFixed(2)}이에요. 1.5까지 줄일 수 있어요.`),
          },
          {
            h: '10 K를 바꿀 수 있다면<br>어느 쪽이 나을까요?', p: '600 K와 300 K 사이의 카르노 기관이에요. 화살표는 실제보다 크게 그렸어요.',
            s: {H: 600, L: 300, q: 600}, b: {H: 600, L: 300, q: 600}, show: [], lit: [], keep: 1, fix: 1, ui: {ten: 1}, after: {ten: 2}, ask: ['차가운 쪽을 낮춘다', '뜨거운 쪽을 높인다', '둘 다 똑같다'], ok: 0,
            yes: '맞았어요. 차가운 쪽이에요', yp: '1 − 290 ÷ 600 = 51.7%이고 1 − 300 ÷ 610 = 50.8%예요. 똑같은 10 K라도 300에서 10은 3.3%, 600에서 10은 1.7%라서 비가 더 크게 바뀌어요.',
            why: ['', '1 − 300 ÷ 610과 1 − 290 ÷ 600을 계산해 보세요.', '온도 차이는 310 K로 같아요. 하지만 효율은 차이가 아니라 비로 정해져요.'],
          },
          {
            h: '바닷물의 열만 꺼내 달리는<br>배는 왜 없을까요?', p: '바닷물에는 분자가 움직이는 에너지가 아주 많이 들어 있어요.',
            s: {H: 600, L: 300, q: 0}, b: {H: 600, L: 300, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {ship: 1}, after: {ship: 2}, ask: ['바닷물에 에너지가 없어서', '더 차가운 버릴 곳이 없어서', '엔진의 마찰이 너무 커서'], ok: 1,
            yes: '맞았어요. 버릴 곳이 없어요', yp: '열을 꺼내기만 하면 바닷물의 구슬이 사라지기만 해요. 채워 줄 더 차가운 곳이 있어야 하는데 둘레가 모두 290 K이에요. 에너지는 있어도 일로 바꿀 수 없어요.',
            why: ['290 K인 물도 분자가 쉬지 않고 움직여요. 에너지는 아주 많아요.', '', '마찰을 모두 없애도 갈 수 없어요. 장부를 떠올려 보세요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.ro = (m.mem.ro || 0) + e; },
    knobs(m) { if (!m.ui.knob) return []; const F = fallG(m), W = F.x1 - F.x0, th = m.small ? 29 : 54; return [{id: 'H', x: F.x0 + W * .18, y: F.Y(m.s.H) + th, r: 34}, {id: 'L', x: (F.x0 + W * .64 + F.x1) / 2, y: F.Y(m.s.L) + th, r: 34}]; },
    pull(m, id, x, y) { const F = fallG(m), T = (F.yb - (y - (m.small ? 29 : 54))) / (F.yb - F.Y(900)) * 900; m.set(id === 'H' ? {H: clamp(round(T / 50) * 50, 400, 900)} : {L: clamp(round(T / 10) * 10, 250, 350)}, id); },
    draw(g, w, h, m) { const {ui} = m; if (ui.mill) mill(g, w, h, m, ui.mill === 2); else if (ui.lots) lots(g, w, h, m); else if (ui.books) books(g, w, h, m); else if (ui.fall) { fall(g, w, h, m); } else if (ui.plant) plant(g, w, h, m); else if (ui.ten) ten(g, w, h, m, ui.ten === 2); else if (ui.ship) ship(g, w, h, m, ui.ship === 2); else { if (!ui.bench) ui.bench = 1; fall(g, w, h, m); } },
  };
  Flow.add('G1-15', {parts: [round1, limit]});
})();
