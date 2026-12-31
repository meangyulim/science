/* G4-11 양자점과 나노 물리: 같은 물질도 알갱이의 크기로 색이 정해지는 양자점, 금을 잘게 나누면 달라지는 계단과 겉면.
   원자의 크기와 수는 알아보기 쉽게 줄여 그렸다. 계산은 G4-11-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.G4_11, L = Flow.light;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, log10} = Math;
  const EL = C.blue, HO = C.red, BASE = '#7a6652', MORE = C.plum, SIZE = C.green, GOLD = '#b9811a', GOLDT = '#8a5c08', SKIN = '#d9640c', INK = '#33404c';
  const mt = s => clamp(round(s.mat), 0, 1), NM = ['셀렌화 카드뮴', '황화 카드뮴'];
  const E = s => M.energy(mt(s), s.R), W = s => M.wave(mt(s), s.R), css = (e, a) => L.css(L.rgb(e), a);
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), run = (m, d, t0 = 0) => (still ? 1 : ease(clamp((m.t - t0) / d, 0, 1)));

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#eceefb', b = '#fdfdff') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 8, 0); s.addColorStop(0, 'rgba(253,253,255,1)'); s.addColorStop(1, 'rgba(253,253,255,0)'); g.fillStyle = '#fdfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 78, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 14), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,45,100,.15)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const dark = (g, x, y, w, h, f) => { card(g, x, y, w, h, '#1b1f3d'); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); pen.fade(g, x, y, w, h, '#191c39', '#2a3060'); f(); g.restore(); };
  const glow = (g, x, y, r, e, a) => { const c = L.rgb(e), s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, L.css(c, a)); s.addColorStop(1, L.css(c, 0)); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const eball = (g, x, y, r) => { pen.ball(g, x, y, r, EL); pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  const hball = (g, x, y, r) => { pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r - 1, 0, 7); g.strokeStyle = HO; g.lineWidth = max(1.6, r * .24); g.setLineDash([]); g.stroke(); pen.text(g, '+', x, y + .5, r * 1.6, {halo: 0, c: HO, w: 700}); };
  /* 알갱이: 두 가지 원자가 번갈아 줄지어 있다. a 는 원자 사이의 거리(px) */
  const grain = (g, x, y, r, a, o = {}) => {
    const n = Math.ceil(r / a) + 1; g.save(); g.globalAlpha *= o.a ?? 1;
    if (o.glow) glow(g, x, y, r * 1.9, o.glow, .75);
    pen.dot(g, x, y, r, o.bg || '#e9ecfa');
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const px = (i + (j & 1) / 2) * a, py = j * a * .87; if (hypot(px, py) < r - a * .36) pen.dot(g, x + px, y + py, a * .4, (i + (j >> 1)) & 1 ? (o.c1 || '#e6b54c') : (o.c2 || '#8a97d6')); }
    g.restore();
  };
  /* 빛나는 용액이 든 병. (x, y) 는 바닥 가운데 */
  const vial = (g, x, y, w, h, e, k = 1) => {
    const n = w * .34, b = h * .74, c = L.rgb(e);
    if (k) glow(g, x, y - b * .45, w * 1.35, e, .75 * k);
    pen.box(g, x - n, y - h * .96, n * 2, h * .3, 2, 'rgba(214,226,246,.35)');
    pen.box(g, x - w / 2, y - b, w, b, w * .2, 'rgba(214,226,246,.3)');
    const s = g.createLinearGradient(0, y - b, 0, y); s.addColorStop(0, L.css(c.map(v => round(mix(v, 255, .45 * k))), k ? 1 : .35)); s.addColorStop(1, L.css(c, k ? .95 : .35));
    pen.box(g, x - w / 2 + 2, y - b * .86, w - 4, b * .86 - 2, w * .17, s);
    pen.box(g, x - w * .36, y - b * .8, w * .1, b * .62, w * .05, 'rgba(255,255,255,.5)');
    pen.box(g, x - n * 1.16, y - h * 1.04, n * 2.32, h * .13, 3, '#e9edf6'); pen.box(g, x - n * 1.16, y - h * .955, n * 2.32, h * .025, 1, '#b8c1d6');
    g.beginPath(); g.roundRect(x - w / 2, y - b, w, b, w * .2); g.strokeStyle = 'rgba(232,238,252,.75)'; g.lineWidth = max(1.2, w * .03); g.setLineDash([]); g.stroke();
  };
  /* 자외선 등 */
  const uv = (g, x0, x1, y, small) => {
    const s = g.createLinearGradient(0, y, 0, y + (small ? 60 : 130)); s.addColorStop(0, 'rgba(150,110,255,.5)'); s.addColorStop(1, 'rgba(150,110,255,0)');
    pen.area(g, [[x0, y], [x1, y], [x1 + 20, y + (small ? 60 : 130)], [x0 - 20, y + (small ? 60 : 130)]], s);
    pen.box(g, x0, y - (small ? 5 : 9), x1 - x0, small ? 6 : 11, 3, '#c9b6ff'); pen.box(g, x0 - 5, y - (small ? 7 : 12), x1 - x0 + 10, small ? 4 : 6, 2, '#59618a');
  };
  /* 눈에 보이는 빛의 띠(파장 순서). 세로 띠면 up = 1 */
  const LA = 430, LB = 700;
  const strip = (g, x, y, w, h, up) => {
    const s = up ? g.createLinearGradient(0, y + h, 0, y) : g.createLinearGradient(x, 0, x + w, 0);
    for (let i = 0; i <= 24; i++) s.addColorStop(i / 24, css(M.HC / mix(LA, LB, i / 24)));
    pen.box(g, x, y, w, h, 5, s);
  };

  /* ── 1-1. 병 다섯 개 ── */
  const FIVE = [480, 530, 570, 600, 640];
  const vials = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), wW = x1 - x0, H = y1 - y0, cw = wW / 5;
    dark(g, x0, y0, wW, H, () => {
      uv(g, x0 + wW * .12, x1 - wW * .12, y0 + (small ? 8 : 14), small);
      const k = open ? run(m, 1.2) : 0, vh = H * mix(.62, .33, k), vw = min(cw * .62, vh * .52), yb = y1 - mix(small ? 11 : 24, small ? 27 : 44, k), sc = min(cw * .44, H * .175) / (M.realD(640) / 2), yd = y0 + H * .255;
      FIVE.forEach((l, i) => {
        const x = x0 + cw * (i + .5), e = M.HC / l, D = M.realD(l); vial(g, x, yb, vw, vh, e);
        if (k > .02) { g.save(); g.globalAlpha = k; const r = D / 2 * sc; pen.line(g, [[x, y0 + H * .475 - (small ? 9 : 13)], [x, yd + r + 3]], 'rgba(255,255,255,.4)', 1.4, [4, 4]); grain(g, x, yd, r, .62 * sc, {glow: e, bg: '#f4f6ff'}); pen.text(g, `${num(D, 1)}${small ? '' : ' nm'}`, x, y0 + H * .475, small ? 13 : fs, {halo: 0, c: '#fff', w: 600}); g.restore(); }
      });
      if (!open) for (let i = 0; i < 5; i++) pen.text(g, '?', x0 + cw * (i + .5), yb - vh * .3, small ? 20 : 34, {halo: 0, w: 700, c: 'rgba(20,24,50,.62)'});
    });
    if (open) pen.text(g, small ? '알갱이의 지름 (nm)' : '알갱이의 지름. 원자의 수는 줄여 그렸어요', x0 + wW / 2, y1 - (small ? 13 : 20), small ? 13 : 15, { halo: 0, c: 'rgba(255,255,255,.85)'});
  };

  /* 띠 그림: 아래 띠 · 위 띠. e 전자, o 빈자리 몫만큼 계단이 벌어진다 */
  const gapfig = (g, m, x, y, w, h, o) => {
    const {small} = m, px = small ? 13 : 16, i = o.mat, k = (h * .74) / 3.1, base = y + h * .9, bh = h * .1, top = base - M.MATS[i].g * k, de = o.R ? M.elec(i, o.R) * k : 0, dh = o.R ? M.hole(i, o.R) * k : 0, mid = x + w * .5, cl = '#d9e2f8';
    if (o.R) {
      /* 갇히면 띠 대신 계단 */
      g.save(); g.globalAlpha = .55; pen.box(g, x, base, w, bh, 3, '#dfe3ee'); pen.box(g, x, top - bh, w, bh, 3, '#eceff6'); g.restore();
      pen.line(g, [[x, base], [x + w, base]], '#aab3c4', 1.4, [5, 4]); pen.line(g, [[x, top], [x + w, top]], '#aab3c4', 1.4, [5, 4]);
      const yh = base + dh, ye = top - de; pen.line(g, [[x, yh], [x + w, yh]], HO, small ? 3 : 4.4); pen.line(g, [[x, ye], [x + w, ye]], EL, small ? 3 : 4.4);
      return {ye, yh, mid, k, top, base};
    }
    pen.box(g, x, base, w, bh, 4, cl); pen.box(g, x, top - bh, w, bh, 4, '#f4f0fa'); pen.line(g, [[x, base], [x + w, base]], EL, small ? 2.4 : 3.4); pen.line(g, [[x, top], [x + w, top]], '#8d7bb0', small ? 2.4 : 3.4);
    return {ye: top, yh: base, mid, k, top, base, px};
  };
  /* 전자가 떨어지며 빛을 낸다. 멈춘 화면에서는 가운데쯤 */
  const fall = (g, m, G, x, x2, e, r) => {
    const t = still ? .72 : (m.t % 2.8) / 2.8, f = clamp((t - .18) / .22, 0, 1), y = mix(G.ye, G.yh, f * f), yc = (G.ye + G.yh) / 2, p = clamp((t - .4) / .6, 0, 1);
    pen.line(g, [[x, G.ye + r], [x, G.yh - r - 2]], '#c3cad8', 1.6, [4, 4]); hball(g, x, G.yh, r); if (f < 1) eball(g, x, y, r); else eball(g, x, G.yh - r * .4, r);
    if (p > 0 && p < 1) L.packet(g, mix(x + r * 2, x2, p), yc, 0, e, still ? 0 : m.t, m.small);
  };

  /* ── 1-2. 큰 덩어리: 깨뜨려도 색이 같다 ── */
  const chunk = (g, x, y, r, seed) => {
    const P = []; for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7 + seed, q = r * (.82 + .18 * sin(i * 2.7 + seed * 5)); P.push([x + cos(a) * q * 1.12, y + sin(a) * q * .88]); }
    glow(g, x, y, r * 1.7, 1.74, .28); pen.area(g, P, '#7c2430'); pen.area(g, [P[4], P[5], P[6], [x + r * .1, y - r * .12]], '#a53a45'); pen.area(g, [P[6], P[0], [x + r * .1, y - r * .12]], '#912d39'); pen.area(g, [P[2], P[3], P[4], [x + r * .1, y - r * .12]], '#5f1a26');
    pen.line(g, [...P, P[0]], '#4a141e', 1.2);
  };
  const bulk = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .47 : .5), px = small ? 13 : 16, gap = small ? 5 : 14;
    card(g, x0, y0, a, H); card(g, x0 + a + gap, y0, T - a - gap, H);
    [['1 mm 조각', .19], ['0.1 mm 가루', .115], ['0.01 mm 가루', .06]].forEach(([t, r], i) => {
      const y = y0 + H * (.2 + .3 * i), x = x0 + a * .24, R = r * min(a * .62, H * .62); chunk(g, x, y, R, i * 1.7 + .4);
      const q = still ? .5 : (m.t * .35 + i * .27) % 1; g.save(); g.globalAlpha = sin(q * PI); L.packet(g, mix(x + R + (small ? 18 : 34), x0 + a - (small ? 20 : 40), q), y, 0, 1.74, still ? 0 : m.t, small); g.restore();
      pen.text(g, t, x, y + H * (small ? .125 : .12), px, {halo: 3, c: C.soft});
    });
    const X = x0 + a + gap, B = T - a - gap, G = gapfig(g, m, X + B * .1, y0 + H * .02, B * (small ? .5 : .46), H * .92, {mat: 0}); fall(g, m, G, G.mid - B * .1, X + B - (small ? 20 : 40), 1.74, small ? 8 : 14);
    const xs = X + B * (small ? .66 : .63); pen.span(g, xs, G.top + 2, xs, G.base - 2, BASE, small ? 2 : 3.2, small ? 4 : 6); pen.text(g, '1.74 eV', xs + (small ? 6 : 12), G.top + (G.base - G.top) * .22, fs, {al: 'left', halo: 4, w: 600, c: BASE});
    pen.text(g, small ? '빈 띠' : '비어 있는 띠', xs + (small ? 6 : 12), G.top - H * .035, px, {al: 'left', halo: 3, c: C.soft}); pen.text(g, small ? '찬 띠' : '전자가 찬 띠', xs + (small ? 6 : 12), G.base + H * .04, px, {al: 'left', halo: 3, c: C.soft});
  };

  /* ── 1-3. 갇힌 전자의 파동 ── */
  const wavein = (g, x, y, r, amp, c, t) => {
    const P = []; for (let i = 0; i <= 80; i++) { const u = i / 40 - 1; P.push([x + u * r, y - amp * M.psi(u)]); }
    pen.area(g, [...P, [x + r, y], [x - r, y]], 'rgba(35,96,196,.2)'); pen.line(g, P, c, max(2.4, r * .035));
  };
  const trap = (g, w, h, m, hide) => {
    const {small, fs, s, b} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .66 : .66), gap = small ? 5 : 14, px = small ? 13 : 16;
    const big = max(s.R, b.R), sc = min(H * .33, a * .24) / big, i = mt(s); card(g, x0, y0, a, H); const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H);
    const top = M.elec(i, min(s.R, b.R)) * 1.05;
    [[b.R, '#7c8893'], [s.R, EL]].forEach(([R, c], j) => {
      const x = x0 + a * (j ? .8 : .33), y = y0 + H * .45, r = R * sc; grain(g, x, y, r, .62 * sc, {a: .5}); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#7d88b8'; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke();
      const q = still ? 1 : .75 + .25 * cos(m.t * 2.4 / (R / big) ** 2 * .5); wavein(g, x, y + r * .22, r, r * .74 * q, EL);
      const yy = y + big * sc + (small ? 12 : 22); pen.span(g, x - r, yy, x + r, yy, SIZE, small ? 2 : 3, small ? 4 : 6); pen.text(g, `파장 ${trim(R * 2, 1)} nm`, x, yy + (small ? 14 : 24), px, {w: 600, c: SIZE});
      const v = M.elec(i, R), bw = min(B * .27, 62), bx = X + B * (j ? .7 : .3), yb = y1 - (small ? 25 : 46), bh = (H - (small ? 62 : 118)) * v / top, sh = !(hide && j);
      if (sh) { pen.box(g, bx - bw / 2, yb - bh, bw, bh, 4, j ? EL : '#9fb0c8'); pen.text(g, `${num(v, 2)}`, bx, yb - bh - (small ? 9 : 14), small ? 13 : 17, {halo: 3, w: 600, c: j ? EL : '#66737f'}); } else pen.text(g, '?', bx, yb - (small ? 22 : 40), small ? 22 : 38, {halo: 0, w: 700, c: EL});
      pen.text(g, small ? `${trim(R, 1)}` : `${trim(R, 1)} nm`, bx, yb + (small ? 11 : 20), px, {halo: 0, c: C.soft});
    });
    pen.line(g, [[X + 8, y1 - (small ? 25 : 46)], [X + B - 8, y1 - (small ? 25 : 46)]], '#8b97a2', 1.6);
    pen.text(g, small ? '전자 (eV)' : '갇힌 전자의 에너지 (eV)', X + B / 2, y0 + (small ? 13 : 24), px, {halo: 0, w: 600, c: EL});
  };

  /* ── 1-4. 차곡차곡 더하기 ── */
  const stack = (g, w, h, m) => {
    const {small, fs, s} = m, i = mt(s), R = s.R, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .3 : .34), gap = small ? 5 : 14, px = small ? 13 : 16;
    card(g, x0, y0, a, H); const cx = x0 + a / 2, cy = y0 + H * .46, r = min(a * .42, H * .34); grain(g, cx, cy, r, r * .25, {glow: E(s), a: .85}); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#7d88b8'; g.lineWidth = small ? 2 : 3; g.stroke();
    const q = still ? .6 : m.t * .8, er = small ? 9 : 16, ax = cx + cos(q) * r * .5, ay = cy + sin(q) * r * .42, bx = cx - cos(q) * r * .32, by = cy - sin(q) * r * .3; pen.line(g, [[ax, ay], [bx, by]], '#4e5b86', small ? 1.6 : 2.4, [4, 3]); eball(g, ax, ay, er); hball(g, bx, by, er);
    pen.text(g, `반지름 ${trim(R, 1)} nm`, cx, y1 - (small ? 16 : 36), px, {halo: 0, w: 600, c: SIZE});
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H);
    const g0 = M.MATS[i].g, e = M.elec(i, R), o = M.hole(i, R), p = M.pull(i, R), lo = 1.5, hi = max(2.6, g0 + e + o + .12), yb = y1 - (small ? 40 : 66), yt = y0 + (small ? 22 : 40), Y = v => mix(yb, yt, (v - lo) / (hi - lo)), n = 5, bw = B / (n + .7);
    const all = g0 + e + o - p, col = L.dark(all), rows = [[lo, g0, BASE, '본래 간격', num(g0, 2)], [g0, g0 + e, EL, '전자', `+${num(e, 2)}`], [g0 + e, g0 + e + o, HO, '빈자리', `+${num(o, 2)}`], [all, g0 + e + o, '#8b97a2', '끌어당김', `−${num(p, 2)}`], [lo, all, css(all), '빛', `${num(all, 2)} eV`]];
    rows.forEach(([v1, v2, c, t, v], j) => {
      const k = run(m, .5, j * .45), x = X + bw * (.35 + j) + bw * .1, ww = bw * .8, A1 = j === 3 ? mix(v2, v1, k) : v1, A2 = j === 3 ? v2 : mix(v1, v2, k); if (k <= 0) return;
      pen.box(g, x, Y(A2), ww, max(1, Y(A1) - Y(A2)), 3, c); if (j < 4) pen.line(g, [[x + ww, Y(j === 3 ? v1 : v2)], [x + bw * 1.1, Y(j === 3 ? v1 : v2)]], '#9aa5b1', 1.4, [3, 3]);
      const lab = t.split(' '); if (small && lab.length > 1) lab.forEach((z, q2) => pen.text(g, z, x + ww / 2, yb + 11 + q2 * 14, 13, {halo: 0, c: C.ink})); else pen.text(g, small && t === '끌어당김' ? '당김' : t, x + ww / 2, yb + (small ? 11 : 20), px, {halo: 0, c: C.ink});
      if (k > .95) pen.text(g, small ? v.replace(' eV', '') : v, x + ww / 2, Y(v2) - (small ? 9 : 14), small ? 13 : 17, {halo: 3, w: 600, c: j === 4 ? col : c === '#8b97a2' ? '#5f6b76' : c});
    });
    if (!small) { for (const x of [X + bw * .45, X + bw * 4.45]) { const z = yb - 13; for (const d of [0, 6]) pen.line(g, [[x - 3, z + 5 - d], [x + bw * .8 + 3, z - 5 - d]], '#fff', 3); } pen.text(g, '물결 자른 곳 아래는 줄여 그렸어요', X + B - 14, y1 - 17, 14, {al: 'right', halo: 0, c: C.soft}); }
    else pen.line(g, [[X + 6, yb], [X + B - 6, yb]], '#8b97a2', 1.4);
  };

  /* ── 1-5. 모형과 실제 ── */
  const real = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, l = x0 + (small ? 34 : 62), r = x1 - (small ? 10 : 24), t = y0 + (small ? 24 : 42), b = y1 - (small ? 32 : 52), px = small ? 13 : 16, X = D => mix(l, r, (D - 2) / 5.4), Y = e => mix(b, t, (e - 1.6) / 1.9);
    card(g, x0, y0, T, H);
    const s = g.createLinearGradient(0, Y(1.75), 0, Y(3.1)); for (let i = 0; i <= 20; i++) s.addColorStop(i / 20, css(mix(1.75, 3.1, i / 20))); g.fillStyle = s; g.fillRect(l - (small ? 7 : 12), Y(3.1), small ? 6 : 10, Y(1.75) - Y(3.1));
    for (const e of [2, 2.5, 3, 3.5]) { pen.line(g, [[l, Y(e)], [r, Y(e)]], '#e7ebf1', 1.2); pen.text(g, trim(e, 1), l - (small ? 10 : 18), Y(e), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const D of [2, 3, 4, 5, 6, 7]) pen.text(g, `${D}`, X(D), b + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    pen.text(g, '빛의 에너지 (eV)', x0 + (small ? 7 : 14), y0 + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: MORE}); pen.text(g, '알갱이의 지름 (nm)', r, y1 - (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c: SIZE});
    pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', 1.8);
    const mod = [], rea = []; for (let D = 2.05; D <= 7.4; D += .05) { const v = M.energy(0, D / 2); if (v <= 3.5) mod.push([X(D), Y(v)]); rea.push([X(D), Y(M.realE(D))]); }
    pen.line(g, [[l, Y(1.74)], [r, Y(1.74)]], BASE, small ? 1.4 : 2, [6, 5]); pen.text(g, '본래 띠 간격', X(5.2), Y(1.74) - (small ? 8 : 12), px, {halo: 3, c: BASE});
    const k = run(m, 1.6); pen.line(g, mod.slice(0, max(2, round(mod.length * k))), MORE, small ? 2.6 : 4, [9, 6]); pen.line(g, rea, 'rgba(60,70,90,.35)', small ? 1.6 : 2.4);
    for (const D of [2.3, 2.7, 3.1, 3.6, 4.2, 5, 6, 7]) { const e = M.realE(D); pen.dot(g, X(D), Y(e), small ? 5.6 : 9.5, '#fff'); pen.dot(g, X(D), Y(e), small ? 4.6 : 8, css(e)); }
    const q = 3; pen.line(g, [[X(q), Y(M.energy(0, q / 2)) + 5], [X(q), Y(M.realE(q)) - 8]], '#5f6b76', small ? 1.6 : 2.4, [4, 3]);
    pen.chip(g, '모형', X(3.5) + (small ? 6 : 14), Y(M.energy(0, 1.75)) - (small ? 6 : 10), fs, {al: 'left', c: MORE}); pen.chip(g, small ? '실제로 잰 값' : '실제로 잰 알갱이', X(small ? 2.12 : 2.7), Y(1.94), small ? 13 : fs, {al: 'left', c: INK});
  };

  /* ── 1-6. 텔레비전 ── */
  const tv = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .36 : .4), px = small ? 13 : 16, gap = small ? 5 : 14;
    /* 거실의 텔레비전 */
    const tx = x0 + (small ? 4 : 10), tw = a - (small ? 8 : 26), th = tw * .62, ty = y0 + H * .5 - th * .62;
    pen.box(g, x0, ty + th + (small ? 20 : 38), a - gap, small ? 7 : 14, 3, '#b79a78'); pen.box(g, tx + tw * .42, ty + th, tw * .16, small ? 18 : 34, 1, '#39414b'); pen.box(g, tx + tw * .26, ty + th + (small ? 15 : 31), tw * .48, small ? 5 : 8, 3, '#2c333c'); pen.box(g, tx, ty, tw, th, small ? 4 : 8, '#20262e');
    g.save(); g.beginPath(); g.roundRect(tx + 4, ty + 4, tw - 8, th - 8, 3); g.clip(); pen.fade(g, tx, ty, tw, th, '#69b4f2', '#d8f0ff'); pen.area(g, [[tx, ty + th * .66], [tx + tw * .4, ty + th * .5], [tx + tw, ty + th * .7], [tx + tw, ty + th], [tx, ty + th]], '#38a852'); pen.area(g, [[tx, ty + th * .82], [tx + tw * .6, ty + th * .66], [tx + tw, ty + th * .8], [tx + tw, ty + th], [tx, ty + th]], '#1f8d43');
    for (let i = 0; i < 9; i++) { const u = tx + tw * (.08 + i * .108), v = ty + th * (.8 + .06 * sin(i * 2.3)), z = th * .075; pen.line(g, [[u, v], [u, v + z * 2.2]], '#0f6b33', 2); for (const d of [-.6, 0, .6]) pen.dot(g, u + d * z, v - abs(d) * -z * .4, z * .62, i % 3 === 1 ? '#ffc21e' : '#e5232f'); } g.restore();
    /* 화면 한 점을 크게 */
    const X = x0 + a + gap, B = T - a - gap, px0 = tx + tw * .62, py0 = ty + th * .36; pen.dot(g, px0, py0, small ? 3 : 5, '#fff'); for (const y of [y0 + 10, y1 - 10]) pen.line(g, [[px0, py0], [X + 4, y]], 'rgba(90,100,130,.5)', 1.4, [4, 4]);
    dark(g, X, y0, B, H, () => {
      const t = still ? .55 : m.t, cw = B / 3, yb = y1 - (small ? 30 : 60), ym = y0 + H * .52; pen.box(g, X + 8, yb, B - 16, small ? 6 : 11, 3, '#4f78ff'); const s = g.createLinearGradient(0, yb, 0, ym); s.addColorStop(0, 'rgba(70,110,255,.55)'); s.addColorStop(1, 'rgba(70,110,255,.08)'); g.fillStyle = s; g.fillRect(X + 8, ym, B - 16, yb - ym);
      pen.text(g, '푸른 등', X + B / 2, yb + (small ? 17 : 32), px, {halo: 0, c: '#c8d5ff', w: 600});
      [[630, '큰 알갱이'], [530, '작은 알갱이'], [460, '그대로']].forEach(([l, n], i) => {
        const cx = X + cw * (i + .5), e = M.HC / l, sc = min(cw * .17, H * .052) / (M.realD(630) / 2), r = i < 2 ? M.realD(l) / 2 * sc : 0; g.beginPath(); g.roundRect(X + cw * i + (small ? 5 : 10), ym - H * .14, cw - (small ? 10 : 20), H * .28, 6); g.fillStyle = i < 2 ? 'rgba(240,244,255,.14)' : 'rgba(240,244,255,.05)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.2; g.stroke();
        for (const d of i < 2 ? [[-.24, .48], [.26, .4], [.02, -.06], [-.27, -.5], [.27, -.56]] : []) grain(g, cx + d[0] * cw, ym + d[1] * H * .13, r, r * .5, {glow: e, bg: css(e)});
        for (let q = 0; q < 2; q++) { const f = ((still ? .4 : t * .45) + q * .5 + i * .2) % 1, up = f > .5, y = mix(yb - 10, y0 + (small ? 32 : 60), f); g.save(); g.globalAlpha = min(1, sin(f * PI) * 2.4); L.packet(g, cx + (q ? .16 : -.16) * cw, y, -PI / 2, up ? e : M.HC / 460, still ? 0 : m.t, small); g.restore(); }
        pen.text(g, n, cx, y0 + (small ? 14 : 28), px, {halo: 0, w: 600, c: css(e).replace(/[\d]+,[\d]+,[\d]+/, L.rgb(e).map(v => round(mix(v, 255, .45))).join())});
      });
    });
  };

  /* ── 1-7. 바꿔 보기 ── */
  const fgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .42 : .42), sy = small ? 52 : 86; return {x0, x1, y0, y1, T, H, a, sy, cx: x0 + a * .5, cy: y0 + (H - sy) * .5, sc: min(a * .43, (H - sy) * .43) / 5}; };
  const free1 = (g, w, h, m, o = {}) => {
    const {small, s, fs} = m, i = mt(s), G = fgeo(m), {x0, x1, y0, y1, T, H, a, sy, cx, cy, sc} = G, gap = small ? 5 : 14, px = small ? 13 : 16, e = E(s), r = s.R * sc, hh = H - sy;
    dark(g, x0, y0, a, hh, () => { glow(g, cx, cy, r * 2.3, e, .85); grain(g, cx, cy, r, .62 * sc, {bg: '#f3f5ff', c1: i ? '#e2d45a' : '#e6b54c'}); wavein(g, cx, cy + r * .2, r, r * .7, EL); });
    pen.chip(g, `반지름 ${trim(s.R, 1)} nm`, x0 + (small ? 6 : 12), y0 + (small ? 15 : 24), small ? 13 : 15, {al: 'left', c: SIZE});
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, hh); const Q = gapfig(g, m, X + B * .08, y0 + (small ? 0 : 6), B * .44, hh * (small ? .97 : .94), {mat: i, R: s.R}); fall(g, m, Q, Q.mid, X + B - (small ? 16 : 34), e, small ? 7 : 13);
    const xs = X + B * .58; pen.text(g, `전자 +${num(M.elec(i, s.R), 2)}`, xs, Q.ye + (small ? -1 : 0), px, {al: 'left', halo: 4, w: 600, c: EL}); pen.text(g, `빈자리 +${num(M.hole(i, s.R), 2)}`, xs, Q.yh + (small ? 2 : 4), px, {al: 'left', halo: 4, w: 600, c: HO}); pen.text(g, `본래 ${num(M.MATS[i].g, 2)} eV`, xs, Q.top + (Q.base - Q.top) * (small ? .32 : .26), px, {al: 'left', halo: 4, c: BASE, w: 600});
    /* 빛의 띠 */
    const L0 = x0 + (small ? 10 : 24), L1 = x1 - (small ? 10 : 24), yy = y1 - sy + (small ? 21 : 36), sh = small ? 13 : 22, P = l => mix(L0, L1, clamp((l - LA) / (LB - LA), 0, 1)); card(g, x0, y1 - sy + (small ? 5 : 12), T, sy - (small ? 5 : 12)); strip(g, L0, yy - (small ? 6 : 8), L1 - L0, sh);
    for (const l of [450, 500, 550, 600, 650, 700]) pen.text(g, small || l < 700 ? `${l}` : '700 nm', min(P(l), L1 - (small ? 10 : 24)), yy + sh + (small ? 2 : 6), small ? 13 : 14, {halo: 0, c: C.soft});
    if (o.floor) { const f = P(M.HC / M.MATS[i].g); g.save(); g.beginPath(); g.roundRect(f, yy - (small ? 6 : 8), L1 - f, sh, 5); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); g.restore(); pen.text(g, small ? '낼 수 없어요' : '아무리 키워도 낼 수 없는 빛', (f + L1) / 2, yy + (small ? .5 : 3), px, {halo: 0, w: 600, c: HO}); }
    if (o.goal) { const f = P(o.goal); pen.area(g, [[f, yy - 7], [f - 7, yy - 18], [f + 7, yy - 18]], C.ink); pen.chip(g, `목표 ${o.goal} nm`, f + (small ? 12 : 16), yy - (small ? 20 : 26), small ? 13 : 15, {al: 'left', W: w}); }
    if (!o.goal || o.show) { const f = P(W(s)); pen.line(g, [[f, yy - (small ? 10 : 15)], [f, yy + sh - (small ? 3 : 3)]], '#fff', small ? 5 : 8); pen.line(g, [[f, yy - (small ? 10 : 15)], [f, yy + sh - 3]], C.ink, small ? 2.4 : 3.6); }
    for (const k of dots.knobs(m)) pen.knob(g, k.x, k.y, SIZE, 'x', m.hot || m.hold, small ? 11 : 14);
  };

  /* ── 문제: 초록 양자점에 빨간빛 ── */
  const red = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .5 : .52), gap = small ? 5 : 14, e = M.energy(0, 2.3), er = M.HC / 660, px = small ? 13 : 16;
    dark(g, x0, y0, a, H, () => {
      const vx = x0 + a * .72, yb = y1 - H * .14, vh = H * .56, y = yb - vh * .35, lx = x0 + a * .2; L.lamp(g, lx, y, 0, css(er), small ? .8 : 1.5); pen.area(g, [[lx + 6, y - 8], [lx + 6, y + 8], [vx - vh * .2, y + vh * .2], [vx - vh * .2, y - vh * .2]], css(er, .25));
      for (let q = 0; q < 2; q++) { const f = ((still ? .35 : m.t * .4) + q * .5) % 1; g.save(); g.globalAlpha = sin(f * PI); L.packet(g, mix(lx + 20, open ? x0 + a - 10 : vx - vh * .1, f), y, 0, er, still ? 0 : m.t, small); g.restore(); }
      vial(g, vx, yb, vh * .5, vh, e, 0); if (!open) pen.text(g, '?', vx, y, small ? 24 : 44, {halo: 0, c: '#fff', w: 700});
    });
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H); const Q = gapfig(g, m, X + B * .08, y0 + H * .04, B * .84, H * .9, {mat: 0, R: 2.3}), r = small ? 8 : 14, xa = X + B * .3, xb = X + B * .72, full = Q.yh - Q.ye, k = full / (M.energy(0, 2.3) + M.pull(0, 2.3));
    for (const d of [.14, .72]) eball(g, X + B * d, Q.yh, r);
    pen.span(g, xa, Q.ye + 3, xa, Q.yh - 3, L.dark(e), small ? 2.2 : 3.4, small ? 4 : 6); pen.text(g, `${num(e, 2)} eV`, xa, Q.ye - (small ? 11 : 18), px, {halo: 4, w: 600, c: L.dark(e)});
    if (open) { pen.arrow(g, xb, Q.yh - r - 2, xb, Q.yh - er / e * full, css(er), small ? 4 : 7); pen.text(g, `${num(er, 2)} eV`, xb, Q.yh - er / e * full - (small ? 11 : 18), px, {halo: 4, w: 600, c: L.dark(er)}); }
    pen.text(g, small ? '계단 사이' : '초록 양자점의 계단 사이', X + B / 2, y0 + (small ? 13 : 24), px, {halo: 0, w: 600});
  };

  const dots = {
    k: '양자점', nick: '양자점', s: {mat: 0, R: 2.4}, b: {mat: 0, R: 2.4}, act: 'R', cols: '1fr 1.15fr 1.05fr 1.15fr',
    n: {
      mat: {i: 1, at: [0, 0], n: '물질', opts: ['CdSe', 'CdS'], c: C.ink, t: C.ink},
      R: {i: 1, at: [0, 1], n: '알갱이의 반지름', u: 'nm', d: 1, min: 1.8, max: 5, step: .1, x0: 1.8, c: SIZE},
      g: {at: [1, 0], n: '본래 띠 간격', u: 'eV', d: 2, c: BASE, f: s => M.MATS[mt(s)].g, plain: 1, tag: () => '', e: s => `${NM[mt(s)]}이 정해요`},
      K: {at: [1, 1], n: '가두어 더해진 에너지', u: 'eV', d: 2, c: MORE, f: s => M.more(mt(s), s.R), e: s => `${num(M.conf(mt(s)), 2)} ÷ ${tint(SIZE, trim(s.R, 1) + '²')} − ${num(M.coul(mt(s)), 2)} ÷ ${tint(SIZE, trim(s.R, 1))}`},
      E: {at: [2, .5], n: '내는 빛의 에너지', u: 'eV', d: 2, c: C.orange, t: C.orangeT, f: E, lo: () => 1.5, tag: () => '', e: s => `${tint(BASE, num(M.MATS[mt(s)].g, 2))} + ${tint(MORE, num(M.more(mt(s), s.R), 2))}`},
      w: {at: [3, .5], n: '빛의 파장', u: 'nm', c: C.green, col: s => L.dark(E(s)), f: W, lo: () => 400, tag: () => '', e: s => `1240 ÷ ${tint(C.orangeT, num(E(s), 2) + ' eV')}, ${L.name(E(s))}`,
        under(g, x, y, w, h) { for (let i = 0; i < 26; i++) { const l = 430 + i * 10; g.fillStyle = css(M.HC / l, .16); const a = y(l + 10), b = y(l); if (b > a) g.fillRect(7, a, w - 15, b - a + .5); } }},
    },
    l: [['mat', 'g'], ['mat', 'K'], ['R', 'K', '좁을수록 커요'], ['g', 'E'], ['K', 'E', '더해요'], ['E', 'w']],
    steps: [
      {
        k: '예상', h: '자외선을 비춘 다섯 병,<br>무엇이 서로 다를까요?', p: '병마다 아주 작은 알갱이가 물처럼 맑은 용액에 떠 있어요. 똑같은 자외선을 비췄는데 내는 빛이 모두 달라요.',
        s: {mat: 0, R: 2.4}, show: [], lit: [], fix: 1, ui: {vials: 1}, ask: ['넣은 물감의 색', '알갱이의 물질', '알갱이의 크기'],
        a: {h: '크기만 달라요.<br>물질은 모두 같아요', show: [], ui: {vials: 2}, p: ['물감은 하나도 넣지 않았어요. 다섯 병 모두 셀렌화 카드뮴(CdSe)이고 크기만 달라요.', '그럴 것 같지요. 그런데 다섯 병 모두 셀렌화 카드뮴(CdSe)이에요. 크기만 달라요.', '맞아요. 다섯 병 모두 셀렌화 카드뮴(CdSe)이에요. 이런 알갱이를 <b>양자점</b>이라고 해요.']},
        go: '크기가 왜 색을 바꿀까요?',
      },
      {
        k: '큰 조각', b: {mat: 0, R: 5}, h: '큰 덩어리는<br>깨뜨려도 색이 같아요', p: '전자가 위 띠에서 아래 띠로 떨어지며 띠 간격만큼의 빛을 내요. 셀렌화 카드뮴은 1.74 eV라 검붉은 빛이에요. 가루로 빻아도 간격은 그대로예요.',
        s: {mat: 0, R: 5}, show: ['g'], lit: ['mat', 'g'], fix: 1, ui: {bulk: 1},
      },
      {
        k: '가두기', h: '반으로 좁히면<br>전자의 에너지가 4배예요', p: '전자의 파동은 알갱이 벽에서 0이어야 해서 파장이 지름과 같아져요. 좁아지면 파장이 짧아지고 운동량이 커져요. <b>E = h²/8mR²</b>',
        s: {mat: 0, R: 2}, b: {mat: 0, R: 4}, show: [], lit: ['R'], fix: 1, ui: {trap: 1},
      },
      {
        k: '더하기', h: '가둔 만큼 더해져서<br>초록빛이 돼요', p: '전자와 전자가 떠난 빈자리(양공)가 함께 갇혀요. 둘은 서로 끌어당겨서 조금 낮아져요. 1.74 + 0.50 + 0.15 − 0.10 = 2.29 eV예요.',
        s: {mat: 0, R: 2.4}, show: ['g', 'K', 'E', 'w'], fix: 1, ui: {sum: 1},
      },
      {
        k: '실제', h: '실제로 잰 색과는<br>얼마나 맞을까요?', p: '큰 알갱이는 잘 맞아요. 작을수록 모형이 너무 푸르게 셈해요. 벽이 끝없이 높다고 봤는데, 진짜 벽에서는 파동이 조금 새어 나가 덜 좁게 갇히거든요.',
        s: {mat: 0, R: 2.4}, show: [], lit: [], fix: 1, ui: {real: 1},
      },
      {
        k: '화면', h: '푸른 등 하나로<br>세 가지 색을 만들어요', p: '큰 알갱이는 푸른빛을 받아 빨간빛을, 작은 알갱이는 초록빛을 내요. 크기를 고르게 만들수록 색이 또렷해요. 양자점을 찾고 만든 세 사람이 2023년 노벨 화학상을 받았어요.',
        s: {mat: 0, R: 2.4}, show: [], lit: [], fix: 1, ui: {tv: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `반지름 ${trim(s.R, 1)} nm 알갱이는<br>${num(W(s))} nm ${L.name(E(s))}을 내요`, p: '알갱이의 벽을 끌어 보세요. 벽이 끝없이 높다고 본 모형이라, 실제로는 같은 색을 내는 알갱이가 이보다 작아요. <b>E = 띠 간격 + h²/8R² × (1/mₑ + 1/mₕ) − 끌어당김</b>',
        s: {mat: 0, R: 3}, b: {mat: 0, R: 2.4}, ui: {grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '486 nm 파란빛이 나게<br>알갱이를 만드세요', p: '물질은 셀렌화 카드뮴이에요. 반지름 2.4 nm에서는 542 nm 초록빛이었어요. 앞의 모형으로 셈해요.',
            s: {mat: 0, R: 3.5}, b: {mat: 0, R: 3.5}, show: ['g', 'K'], fix: ['mat'], ui: {grip: 1, goal: 486}, btn: '빛 재어 보기', ok: ({s}) => abs(M.wave(0, s.R) - 486) < 6, after: {shown: 1},
            yes: '맞았어요.<br>반지름 2.0 nm예요', yp: '486 nm는 1240 ÷ 486 = 2.55 eV예요. 1.74 eV에 0.81 eV를 더하면 되고, 3.73 ÷ 2² − 0.24 ÷ 2가 바로 0.81이에요.',
            no: ({s}) => `${num(M.wave(0, s.R))} nm가 나왔어요. ${M.wave(0, s.R) > 486 ? '더 푸르게 하려면 어떻게 할까요?' : '너무 푸르러요. 조금 키워 보세요.'}`,
          },
          {
            h: '반지름을 3 nm에서 1.5 nm로<br>줄이면 전자의 에너지는?', p: '3 nm 알갱이에 갇힌 전자의 에너지는 0.32 eV였어요.',
            s: {mat: 0, R: 1.8}, b: {mat: 0, R: 1.8}, show: [], lit: [], fix: 1, keep: 1, ui: {trap: 2}, after: {trap: 3}, ask: ['0.16 eV', '0.64 eV', '1.29 eV'], ok: 2,
            yes: '맞았어요.<br>4배인 1.29 eV예요', yp: '반지름이 절반이면 파장도 절반, 운동량은 2배예요. 에너지는 운동량의 제곱에 비례하니 0.32의 4배예요.',
            why: ['좁은 곳에 가두면 에너지가 줄까요, 늘까요?', '운동량이 2배가 된 것까지는 맞아요. 에너지는 운동량의 제곱에 비례해요.', ''],
          },
          {
            h: '황화 카드뮴(CdS) 알갱이로<br>빨간빛을 낼 수 있을까요?', p: '황화 카드뮴의 본래 띠 간격은 2.42 eV, 빨간빛은 약 1.9 eV예요.',
            s: {mat: 1, R: 3}, b: {mat: 1, R: 3}, show: ['g'], lit: ['mat', 'g'], fix: 1, ui: {}, after: {floor: 1}, then: m => m.to({R: 5}), ask: ['아주 작게 만들면 돼요', '아주 크게 만들면 돼요', '낼 수 없어요'], ok: 2,
            yes: '맞았어요.<br>낼 수 없어요', yp: '가두면 에너지가 더해지기만 해요. 아무리 키워도 2.42 eV(약 512 nm)까지만 내려가요. 색을 고르려면 본래 간격이 더 좁은 물질이어야 해요.',
            why: ['작게 만들수록 에너지가 더해져서 더 푸르러져요.', '커지면 붉은 쪽으로 가지만, 본래 띠 간격보다 낮아질 수 있을까요?', ''],
          },
          {
            h: '초록빛을 내는 양자점에<br>빨간빛을 비추면?', p: '푸른빛이나 자외선을 비추면 초록빛을 내던 알갱이예요.',
            s: {mat: 0, R: 2.3}, b: {mat: 0, R: 2.3}, show: [], lit: [], fix: 1, keep: 1, ui: {red: 1}, after: {red: 2}, ask: ['빨간빛을 내요', '초록빛을 내요', '빛을 내지 않아요'], ok: 2,
            yes: '맞았어요.<br>계단을 오르지 못해요', yp: '빨간빛은 1.88 eV뿐이라 2.34 eV 계단을 오르지 못하고 그냥 지나가요. 양자점은 받은 빛보다 에너지가 작은 빛만 낼 수 있어요.',
            why: ['양자점은 거울이 아니에요. 전자가 위 계단에 올라가야 빛을 내요.', '올라간 전자가 있다면 그래요. 빨간빛이 전자를 2.34 eV 높이까지 올릴 수 있을까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.grip) return []; const G = fgeo(m); return [{id: 'R', x: G.cx + m.s.R * G.sc, y: G.cy, r: 34}]; },
    pull(m, id, x) { const G = fgeo(m); m.set({R: clamp(round((x - G.cx) / G.sc * 10) / 10, 1.8, 5)}, 'R'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.vials) return vials(g, w, h, m, ui.vials > 1);
      if (ui.bulk) return bulk(g, w, h, m);
      if (ui.trap > 1) return trap(g, w, h, {...m, s: {mat: 0, R: 1.5}, b: {mat: 0, R: 3}}, ui.trap < 3);
      if (ui.trap) return trap(g, w, h, {...m, s: {mat: 0, R: 2}});
      if (ui.sum) return stack(g, w, h, m);
      if (ui.real) return real(g, w, h, m);
      if (ui.tv) return tv(g, w, h, m);
      if (ui.red) return red(g, w, h, m, ui.red > 1);
      free1(g, w, h, m, {goal: ui.goal, show: ui.shown, floor: ui.floor});
    },
  };

  /* ══ 2. 나노 세계: 금 알갱이 ══ */
  const Nof = s => 10 ** s.n, SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).replace(/./g, c => (c === '-' ? '⁻' : SUP[c]));
  const sci = (v, d = 1) => { let e = floor(log10(v) + 1e-9), a = v / 10 ** e; if (+a.toFixed(d) >= 10) { a = 1; e++; } return `${trim(a, d)}×10${sup(e)}`; };
  const small3 = v => (v >= .001 ? num(v, v >= .1 ? 2 : v >= .01 ? 3 : 4) : sci(v));
  const han = v => { const q = p => { const k = 10 ** max(0, floor(log10(v / p)) - 1); return num(round(v / p / k) * k); }; return v >= 9.95e7 ? `${q(1e8)}억` : v >= 9950 ? `${q(1e4)}만` : v >= 1000 ? num(round(v / 100) * 100).replace(/(\d)(\d{3})$/, '$1,$2') : num(round(v)); };
  const met = v => (v >= 10 ? num(v) : num(v, 1));

  /* 원자가 껍질로 쌓인 금 알갱이의 단면. ring 겹, 겉의 원자는 다른 색 */
  const ballOf = (g, x, y, R, ring, o = {}) => {
    const n = min(ring, 13), a = R / (n + .5), full = ring > 13;
    if (o.sh !== 0) pen.dot(g, x + R * .05, y + R * .08, R * .97, 'rgba(90,70,20,.13)');
    for (let q = -n; q <= n; q++) for (let r = max(-n, -q - n); r <= min(n, -q + n); r++) {
      const d = max(abs(q), abs(r), abs(q + r)), px = x + a * (q + r / 2), py = y + a * r * .866, e = d === n && (!full || o.skin);
      if (a > 7) pen.ball(g, px, py, a * .5, e && o.skin ? SKIN : '#e8b63a'); else pen.dot(g, px, py, a * .5, e && o.skin ? SKIN : (q + r) & 1 ? '#e2ae33' : '#edc155');
    }
  };
  /* 계단: 세로 폭 span(eV)을 높이 h 로. 간격이 한 줄보다 좁으면 이어진 띠로 칠한다 */
  const ladder = (g, x, y, w, h, st, span, c, lw) => {
    const d = h * st / span; pen.box(g, x, y, w, h, 4, '#f6f3ea');
    if (d < lw * 1.35) { pen.box(g, x, y, w, h, 4, 'rgba(185,129,26,.62)'); return d; }
    const n = floor(h / d + 1e-6), o = (h - n * d) / 2; for (let i = 0; i <= n; i++) pen.line(g, [[x + 2, y + o + i * d], [x + w - 2, y + o + i * d]], c, min(lw, d * .55));
    return d;
  };

  /* ── 2-1. 금덩이를 나누고 나누면 ── */
  const ingot = (g, x, y, z) => { pen.area(g, [[x - 60 * z, y + 24 * z], [x - 44 * z, y - 16 * z], [x + 30 * z, y - 16 * z], [x + 46 * z, y + 24 * z]], '#e9b63c'); pen.area(g, [[x - 44 * z, y - 16 * z], [x - 24 * z, y - 32 * z], [x + 46 * z, y - 32 * z], [x + 30 * z, y - 16 * z]], '#f7d676'); pen.area(g, [[x + 30 * z, y - 16 * z], [x + 46 * z, y - 32 * z], [x + 64 * z, y + 6 * z], [x + 46 * z, y + 24 * z]], '#bf8d20'); pen.box(g, x - 34 * z, y - 5 * z, 50 * z, 18 * z, 3 * z, 'rgba(255,240,190,.55)'); };
  const split = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, gap = small ? 5 : 16, a = (T - gap) / 2, z = small ? .82 : 1.7, sea = still ? 0 : m.t;
    [0, 1].forEach(i => {
      const x = x0 + (a + gap) * i, cx = x + a / 2; card(g, x, y0, a, H); const yy = y0 + H * (open ? .25 : .42);
      if (!i) { ingot(g, cx, yy, z * (open ? .72 : 1)); for (let q = 0; q < 3; q++) { const k = still ? .5 : (sin(m.t * 1.6 + q * 2.1) + 1) / 2, u = cx + (q - 1) * 34 * z, v = yy - (24 - q * 9) * z; pen.line(g, [[u - 7 * z * k, v], [u + 7 * z * k, v]], '#fff', 2); pen.line(g, [[u, v - 7 * z * k], [u, v + 7 * z * k]], '#fff', 2); } }
      else { const R = min(a * .32, H * (open ? .2 : .32)); ballOf(g, cx, yy, R, 3); }
      pen.text(g, i ? '원자 100개, 지름 1.5 nm' : '금덩이', cx, y0 + H * (open ? .5 : .88), px, {halo: 0, w: 600, c: GOLDT});
      if (!open) { if (i) pen.text(g, '?', cx + min(a * .36, H * .4), yy - H * .24, small ? 26 : 46, {halo: 0, w: 700, c: MORE}); return; }
      const lx = x + a * .16, lw = a * .68, ly = y0 + H * .57, lh = H * .3; ladder(g, lx, ly, lw, lh, i ? M.step(100) : 1e-6, .4, GOLD, small ? 2 : 3.4);
      g.save(); g.beginPath(); g.rect(lx, ly, lw, lh); g.clip(); const d = lh * M.step(100) / .4, n = floor(lh / d + 1e-6), o = (lh - n * d) / 2, r = small ? 5.5 : 9.5;
      for (let k = 0; k < 5; k++) { if (i) eball(g, lx + lw * (k + .5) / 5, ly + o + d * (n - 1 - (k % 2)), r); else eball(g, lx + ((lw * (k + .5) / 5 + sea * (small ? 26 : 46)) % lw), ly + lh * (.5 + .3 * sin(k * 2.2 + sea * 1.1)), r); }
      g.restore(); pen.text(g, i ? '띄엄띄엄한 계단에 앉아 있어요' : '이어진 계단에서 마음껏 다녀요', cx, y1 - H * .065, small ? 13 : 15, {halo: 0, c: C.soft});
    });
  };

  /* ── 2-2. 촘촘해지는 계단 ── */
  const crowd = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, NS = [10, 100, 1000, 10000], cw = T / 4, yt = y0 + H * .34, lh = H * .42, k = run(m, 2.4) * 4;
    card(g, x0, y0, T, H);
    NS.forEach((N, i) => {
      if (k <= i - .02) return; g.save(); g.globalAlpha = clamp((k - i) * 2, 0, 1); const cx = x0 + cw * (i + .5), R = min(cw * .4, H * .135) * [.34, .54, .76, 1][i];
      ballOf(g, cx, y0 + H * .16, R, [1, 3, 6, 13][i], {sh: 0}); ladder(g, cx - cw * .36, yt, cw * .72, lh, M.step(N), 2, GOLD, small ? 1.6 : 2.6);
      pen.text(g, `${han(N)}개`, cx, yt + lh + (small ? 13 : 24), fs, {halo: 0, w: 600, c: GOLDT}); pen.text(g, small ? `${small3(M.step(N))}` : `${small3(M.step(N))} eV`, cx, yt + lh + (small ? 30 : 52), px, {halo: 0, w: 600, c: MORE}); g.restore();
    });
    if (!small) pen.text(g, '전자가 앉을 수 있는 계단. 세로 폭은 모두 2 eV', x0 + 18, y1 - 14, 14, {al: 'left', halo: 0, c: C.soft});
  };

  /* ── 2-3. 방의 열로 계단을 오를 수 있나 ── */
  const hop = (g, m, x, y, w, h, N, o = {}) => {
    const {small, fs} = m, px = small ? 13 : 16, span = .17, st = M.step(N), t = still ? .35 : m.t, lx = x + w * .3, lw = w * .62, ly = y + (small ? 26 : 50), lh = h - (small ? 34 : 66); card(g, x, y, w, h);
    const d = ladder(g, lx, ly, lw, lh, st, span, GOLD, small ? 2 : 3.4), kt = lh * M.KT / span, r = small ? 6.5 : 11, solid = d < (small ? 2.7 : 4.6), n = floor(lh / max(d, .5) + 1e-6), off = (lh - n * d) / 2, base = solid ? ly + lh * .72 : ly + off + d * (n ? max(1, floor(n * .72)) : 0);
    pen.arrow(g, x + w * .15, base, x + w * .15, base - kt, HO, small ? 4 : 7); pen.line(g, [[x + w * .15, base - kt], [lx + lw, base - kt]], HO, small ? 1.4 : 2, [5, 4]);
    if (M.hops(N) >= 1) { const u = (t * .3) % 1, X = lx + r + (lw - r * 2) * u, lift = kt * abs(sin(u * PI * 3.5)); eball(g, X, base - (solid ? lift : floor(lift / d + 1e-6) * d) - r * .3, r); for (let i = 1; i < 4; i++) pen.dot(g, X - i * r * 1.1, base - r * .3, r * (.5 - i * .1), 'rgba(35,96,196,.25)'); }
    else { const u = (t * .9) % 1, lift = kt * sin(u * PI); eball(g, lx + lw * .5, base - lift - r * .3, r); }
    if (!o.mute) pen.text(g, `원자 ${han(N)}개`, x + w * .5, y + (small ? 14 : 27), fs, {halo: 0, w: 600, c: GOLDT});
    return {base, kt, d, lx, lw, ly, lh};
  };
  const heat = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, gap = small ? 5 : 16, a = (T - gap) / 2, px = small ? 13 : 16;
    [100, 1000].forEach((N, i) => { const Q = hop(g, m, x0 + (a + gap) * i, y0, a, y1 - y0, N); pen.chip(g, i ? '여러 칸을 올라가요' : '한 칸도 못 올라가요', Q.lx + Q.lw / 2, Q.ly + (small ? 14 : 28), small ? 13 : 15, {c: i ? SIZE : HO, W: w}); const X = x0 + (a + gap) * i + a * .15; pen.text(g, small ? '열' : '방의 열', X, Q.base + (small ? 11 : 20), small ? 13 : 15, {halo: 4, w: 600, c: HO}); if (!small) pen.text(g, '0.026 eV', X, Q.base + 41, 15, {halo: 4, w: 600, c: HO}); });
  };
  const guess = (g, w, h, m, open) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, gap = small ? 5 : 16, a = T * (small ? .4 : .42), N = Nof(s), px = small ? 13 : 16; card(g, x0, y0, a, y1 - y0); const R = min(a * .4, (y1 - y0) * .34) * clamp(.35 + .22 * (s.n - 1), .35, 1);
    ballOf(g, x0 + a / 2, y0 + (y1 - y0) * .45, R, max(1, round(M.shells(N)))); pen.text(g, `지름 ${num(M.size(N), 1)} nm`, x0 + a / 2, y1 - (small ? 15 : 32), px, {halo: 0, w: 600, c: SIZE});
    const Q = hop(g, m, x0 + a + gap, y0, T - a - gap, y1 - y0, N); pen.text(g, small ? '열' : '방의 열', x0 + a + gap + (T - a - gap) * .15, Q.base + (small ? 11 : 22), px, {halo: 4, w: 600, c: HO});
    if (open) pen.chip(g, '열의 높이 = 한 칸', Q.lx + Q.lw / 2, Q.ly + (small ? 14 : 28), small ? 13 : 15, {c: SIZE, W: w});
  };

  /* ── 2-4. 겉에 드러난 원자 ── */
  const skins = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, L3 = [[55, 2], [309, 4], [6525, 12]], cw = T / 3; card(g, x0, y0, T, H);
    L3.forEach(([N, n], i) => {
      const cx = x0 + cw * (i + .5), R = min(cw * .43, H * .34) * [.5, .72, 1][i], v = M.skin(N); ballOf(g, cx, y0 + H * .4, R, n, {skin: 1}); pen.text(g, `지름 ${num(M.size(N), 1)} nm`, cx, y0 + H * .84 - (small ? 4 : 8), px, {halo: 0, c: C.soft});
      pen.text(g, small ? `${num(v * 100)}%` : `겉에 ${num(v * 100)}%`, cx, y0 + H * .84 + (small ? 14 : 24), small ? 17 : 22, {halo: 0, w: 600, c: SKIN});
    });
    pen.text(g, small ? '가운데를 자른 모습' : '알갱이의 가운데를 자른 모습. 주황색이 겉에 드러난 원자', x0 + (small ? 8 : 18), y0 + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
  };

  /* ── 2-5. 원자 한 겹: 그물 침대와 관 ── */
  const tree = (g, x, y, z, d) => { pen.area(g, [[x - 9 * z, y], [x - 6 * z, y - 120 * z], [x + 6 * z, y - 120 * z], [x + 10 * z, y]], '#8c6a48'); pen.line(g, [[x, y - 78 * z], [x + d * 26 * z, y - 112 * z]], '#8c6a48', 6 * z); for (const [a, b, r, c] of [[-24, -138, 30, '#7fbf7a'], [22, -132, 32, '#6fb26c'], [0, -160, 34, '#8bcb84']]) pen.dot(g, x + a * z, y + b * z, r * z, c); };
  const cat = (g, x, y, z, t) => {
    const b = still ? 0 : sin(t * 1.8) * 1.2 * z, c = '#e39a4d', d = '#b86f2a'; g.beginPath(); g.ellipse(x, y - 15 * z - b * .5, 36 * z, 17 * z + b * .5, 0, 0, 7); g.fillStyle = c; g.fill();
    for (const q of [-8, 4, 16]) { g.beginPath(); g.arc(x + q * z, y - 21 * z, 11 * z, PI * 1.25, PI * 1.62); g.strokeStyle = d; g.lineWidth = 3 * z; g.setLineDash([]); g.stroke(); }
    g.beginPath(); g.moveTo(x + 32 * z, y - 10 * z); g.quadraticCurveTo(x + 44 * z, y + 4 * z, x + 6 * z, y - 1 * z); g.strokeStyle = c; g.lineWidth = 7 * z; g.lineCap = 'round'; g.stroke();
    const X = x - 28 * z, Y = y - 17 * z; pen.area(g, [[X - 13 * z, Y - 6 * z], [X - 12 * z, Y - 22 * z], [X - 1 * z, Y - 12 * z]], c); pen.area(g, [[X + 13 * z, Y - 6 * z], [X + 12 * z, Y - 22 * z], [X + 1 * z, Y - 12 * z]], c); pen.dot(g, X, Y, 14 * z, c);
    for (const q of [-5, 5]) { g.beginPath(); g.arc(X + q * z, Y - 1 * z, 3 * z, .2, PI - .2); g.strokeStyle = '#4a3018'; g.lineWidth = 1.6 * z; g.stroke(); } pen.area(g, [[X - 2 * z, Y + 4 * z], [X + 2 * z, Y + 4 * z], [X, Y + 6.4 * z]], '#c95b52');
  };
  const hexes = (g, x, y, w, h, a, c, lw, warp) => { g.beginPath(); const dx = a * 1.5, dy = a * .866; for (let i = 0; i * dx < w + a; i++) for (let j = 0; j * dy * 2 < h + a; j++) { const cx = x + i * dx, cy = y + j * dy * 2 + (i & 1 ? dy : 0); for (let k = 0; k < 3; k++) { const p = [cx + a * cos(k * PI / 3), cy + a * sin(k * PI / 3)], q = [cx + a * cos((k + 1) * PI / 3), cy + a * sin((k + 1) * PI / 3)], P = warp ? warp(...p) : p, Q = warp ? warp(...q) : q; if (P && Q) { g.moveTo(...P); g.lineTo(...Q); } } } g.strokeStyle = c; g.lineWidth = lw; g.setLineDash([]); g.stroke(); };
  const sheet = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .58 : .6), gap = small ? 5 : 14, px = small ? 13 : 16;
    g.save(); card(g, x0, y0, a, H, '#eaf5ff'); g.beginPath(); g.roundRect(x0, y0, a, H, 12); g.clip(); pen.fade(g, x0, y0, a, H * .8, '#dcefff', '#f6fbff'); const yg = y1 - H * .12; pen.fade(g, x0, yg, a, y1 - yg, '#b9dfae', '#a4d198');
    const z = min(a / 330, H / 215), xa = x0 + a * .13, xb = x0 + a * .87, yh = yg - 78 * z, sag = 40 * z; tree(g, xa, yg + 4, z, 1); tree(g, xb, yg + 4, z, -1);
    const Y = x => yh + sag * (1 - ((x - (xa + xb) / 2) / ((xb - xa) / 2)) ** 2), P = []; for (let i = 0; i <= 40; i++) { const x = mix(xa, xb, i / 40); P.push([x, Y(x)]); }
    pen.line(g, P, 'rgba(90,110,140,.55)', small ? 1.2 : 1.8); const cx = (xa + xb) / 2 + 6 * z; cat(g, cx, Y(cx) + 1, z * .95, m.t); g.restore();
    pen.text(g, small ? '1 m², 1 mg도 안 돼요' : '원자 한 겹의 그물 침대 1 m², 무게는 1 mg도 안 돼요', x0 + a / 2, y1 - (small ? 10 : 20), small ? 13 : 15, {halo: 4, w: 600, c: '#2f5a34'});
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H); const hh = H * .36, tc = '#4b5a72';
    g.save(); g.beginPath(); g.rect(X + B * .1, y0 + H * .05, B * .8, hh); g.clip(); hexes(g, X + B * .1, y0 + H * .07, B * .8, hh, small ? 8 : 15, tc, small ? 1.4 : 2.2); g.restore();
    pen.text(g, small ? '그래핀' : '펼친 판: 그래핀', X + B / 2, y0 + H * .475, px, {halo: 0, w: 600});
    /* 말아서 만든 관 */
    const tr = H * .13, ty = y0 + H * .715, tx0 = X + B * .16, tx1 = X + B * .84, ph = still ? 0 : m.t * .25; const s = g.createLinearGradient(0, ty - tr, 0, ty + tr); s.addColorStop(0, '#dfe6f1'); s.addColorStop(.4, '#fbfcff'); s.addColorStop(1, '#b9c5d8'); g.fillStyle = s; g.fillRect(tx0, ty - tr, tx1 - tx0, tr * 2); g.beginPath(); g.ellipse(tx1, ty, tr * .32, tr, 0, 0, 7); g.fillStyle = s; g.fill();
    const aa = small ? 7 : 13; hexes(g, tx0, -PI * tr, tx1 - tx0 - aa, PI * 2 * tr, aa, tc, small ? 1.2 : 2, (x, y) => { const q = y / tr + ph; const c = cos(q); if (c < .05) return null; return [clamp(x, tx0, tx1) + 0, ty + tr * sin(q)]; });
    g.beginPath(); g.ellipse(tx0, ty, tr * .32, tr, 0, 0, 7); g.fillStyle = '#8f9db4'; g.fill(); g.strokeStyle = tc; g.lineWidth = small ? 1.4 : 2.2; g.stroke();
    pen.text(g, small ? '탄소 나노 튜브' : '둥글게 만 관: 탄소 나노 튜브', X + B / 2, y0 + H * .93, px, {halo: 0, w: 600});
  };

  /* ── 2-6. 트랜지스터: 하나에서 280억 개로 ── */
  const chip = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, gap = small ? 5 : 14, up = H * .47, a = (T - gap) / 2;
    card(g, x0, y0, a, up); card(g, x0 + a + gap, y0, a, up);
    /* 1947년의 첫 트랜지스터 */
    let z = min(a / 210, up / 130), X = x0 + a * .3, Y = y0 + up * .56; pen.box(g, X - 46 * z, Y + 38 * z, 92 * z, 9 * z, 2, '#a7aeb8'); pen.box(g, X - 26 * z, Y + 24 * z, 52 * z, 14 * z, 2, '#6d7784'); pen.area(g, [[X, Y + 24 * z], [X - 27 * z, Y - 14 * z], [X + 27 * z, Y - 14 * z]], 'rgba(210,226,240,.95)'); pen.line(g, [[X - 2 * z, Y + 23 * z], [X - 27 * z, Y - 14 * z]], '#e0a92f', 4 * z); pen.line(g, [[X + 2 * z, Y + 23 * z], [X + 27 * z, Y - 14 * z]], '#e0a92f', 4 * z);
    const S = []; for (let i = 0; i <= 10; i++) S.push([X + (i % 2 ? 6 : -6) * z, Y - (14 + i * 3) * z]); pen.line(g, S, '#8d97a3', 2 * z); pen.line(g, [[X, Y - 44 * z], [X + 44 * z, Y - 44 * z], [X + 44 * z, Y + 38 * z]], '#7a8490', 4 * z);
    pen.text(g, '1947년', x0 + a * .76, y0 + up * .36, px, {halo: 0, c: C.soft}); pen.text(g, '1개', x0 + a * .76, y0 + up * .6, small ? 20 : 32, {halo: 0, w: 600});
    /* 요즘 칩 */
    X = x0 + a + gap + a * .27; Y = y0 + up * .5; const q = 38 * z; pen.box(g, X - q, Y - q, q * 2, q * 2, 4, '#2f3a48'); pen.box(g, X - q * .74, Y - q * .74, q * 1.48, q * 1.48, 2, '#51627a'); const pal = ['#7c93b5', '#8fb0a5', '#b59c7c', '#9a8ab8', '#6f86aa', '#a7b98a']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pen.box(g, X - q * .68 + i * q * .345, Y - q * .68 + j * q * .345, q * .3, q * .3, 1, pal[(i * 3 + j * 5) % 6]); for (let i = 0; i < 8; i++) for (const d of [-1, 1]) { pen.box(g, X + d * q * 1.05 - 3 * z, Y - q * .86 + i * q * .235, 6 * z, q * .1, 1, '#d8b25a'); }
    pen.text(g, small ? '2024년 칩' : '2024년의 칩 하나', x0 + a + gap + a * .72, y0 + up * .36, px, {halo: 0, c: C.soft}); pen.text(g, '280억 개', x0 + a + gap + a * .72, y0 + up * .6, small ? 20 : 32, {halo: 0, w: 600});
    /* 머리카락 굵기 */
    const yb = y0 + up + gap, hb = y1 - yb; card(g, x0, yb, T, hb); const hr = hb * .36, hx = x0 + hr + (small ? 10 : 26), hy = yb + hb * .46; const s = g.createRadialGradient(hx - hr * .3, hy - hr * .3, hr * .1, hx, hy, hr); s.addColorStop(0, '#7a5a40'); s.addColorStop(1, '#3f2c1e'); pen.dot(g, hx, hy, hr, s); pen.dot(g, hx, hy, hr * .28, '#2c1e14'); for (let i = 0; i < 26; i++) pen.dot(g, hx + cos(i * 2.4) * hr * (.4 + .5 * ((i * .618) % 1)), hy + sin(i * 2.4) * hr * (.4 + .5 * ((i * .618) % 1)), hr * .025, 'rgba(255,220,180,.35)');
    pen.text(g, small ? '80,000 nm' : '머리카락 80,000 nm', hx + (small ? 0 : hr * .2), y1 - (small ? 11 : 20), px, {halo: 0, c: C.soft});
    const lx = hx + hr + (small ? 26 : 70), lw = x1 - lx - (small ? 8 : 22), ly = yb + hb * .24, lh = hb * .4; pen.line(g, [[hx, hy - 3], [lx, ly]], '#b7c0ca', 1.4, [4, 4]); pen.line(g, [[hx + 2, hy + 3], [lx, ly + lh]], '#b7c0ca', 1.4, [4, 4]);
    pen.box(g, lx, ly, lw, lh, 4, '#e6ebf3'); const n = small ? 6 : 8, p = lw / n; for (let i = 0; i < 3; i++) pen.box(g, lx, ly + lh * (.2 + i * .25), lw, lh * .1, 0, '#7f9fcb'); for (let i = 0; i < n; i++) pen.box(g, lx + p * (i + .34), ly + lh * .06, p * .32, lh * .88, 2, '#d08a3a');
    pen.span(g, lx + p * 1.5, ly - (small ? 7 : 12), lx + p * 2.5, ly - (small ? 7 : 12), SIZE, small ? 2 : 3, small ? 3 : 5); pen.text(g, '48 nm', lx + p * 2.5 + (small ? 6 : 12), ly - (small ? 8 : 13), px, {al: 'left', halo: 0, w: 600, c: SIZE});
    pen.text(g, small ? '이 굵기에 약 1,700개' : '머리카락 굵기에 트랜지스터가 약 1,700개 늘어서요', lx + lw / 2, y1 - (small ? 11 : 20), px, {halo: 0, w: 600});
  };

  /* ── 2-7. 바꿔 보기 ── */
  const free2 = (g, w, h, m) => {
    const {small, s, fs} = m, N = Nof(s), {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, gap = small ? 5 : 14, a = T * (small ? .5 : .52), px = small ? 13 : 16, n = M.shells(N), v = M.skin(N);
    card(g, x0, y0, a, H); const cx = x0 + a * .5, cy = y0 + H * .46, R = min(a * .43, H * .4) * clamp(.3 + .7 * (s.n - 1) / 5, .3, 1), nn = max(1, round(n));
    if (nn <= 13) ballOf(g, cx, cy, R, nn, {skin: 1}); else { const q = max(.6, R * v / 3 * 1.05); pen.ball(g, cx, cy, R, '#e8b63a'); g.beginPath(); g.arc(cx, cy, R - q / 2, 0, 7); g.strokeStyle = SKIN; g.lineWidth = q; g.setLineDash([]); g.stroke(); }
    pen.text(g, `지름 ${M.size(N) >= 10 ? num(M.size(N)) : num(M.size(N), 1)} nm`, cx, y1 - (small ? 12 : 26), px, {halo: 0, w: 600, c: SIZE}); pen.chip(g, `겉에 ${num(v * 100, v < .02 ? 1 : 0)}%`, x0 + (small ? 6 : 14), y0 + (small ? 15 : 26), small ? 13 : 15, {al: 'left', c: SKIN});
    const X = x0 + a + gap, B = T - a - gap, Q = hop(g, m, X, y0, B, H, N, {mute: 1}); pen.text(g, small ? '열' : '방의 열', X + B * .15, Q.base + (small ? 11 : 22), px, {halo: 4, w: 600, c: HO});
    pen.text(g, M.hops(N) >= 1 ? (small ? '열로 오르내려요' : '방의 열로 계단을 오르내려요') : (small ? '못 올라가요' : '방의 열로는 한 칸도 못 올라가요'), X + B / 2, y0 + (small ? 13 : 27), px, {halo: 0, w: 600, c: M.hops(N) >= 1 ? SIZE : HO});
  };
  /* 주사위 자르기 */
  const dice = (g, x, y, a, n, c, gap) => { const d = a * .34, u = a / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { pen.box(g, x + i * u + gap / 2, y + j * u + gap / 2, u - gap, u - gap, 1, c[0]); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const A = (p, q) => [x + p * u + q * d / n, y - q * d / n * .8], B = (p, q) => [x + a + q * d / n, y + p * u - q * d / n * .8], e = gap / u / 1.6; pen.area(g, [A(i + e, j + e), A(i + 1 - e, j + e), A(i + 1 - e, j + 1 - e), A(i + e, j + 1 - e)], c[1]); pen.area(g, [B(i + e, j + e), B(i + 1 - e, j + e), B(i + 1 - e, j + 1 - e), B(i + e, j + 1 - e)], c[2]); } };
  const cut = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = min(T * .22, H * .42), px = small ? 13 : 17, y = y0 + H * .36, c = ['#eabf4e', '#f7dc8e', '#c2932b']; card(g, x0, y0, T, H);
    dice(g, x0 + T * .1, y, a, 1, c, 0); pen.arrow(g, x0 + T * .43, y + a * .4, x0 + T * .53, y + a * .4, C.ink, small ? 4 : 7); dice(g, x0 + T * .6, y, a, small ? 7 : 9, c, small ? 1.6 : 2.6);
    pen.text(g, '한 변 1 cm', x0 + T * .1 + a / 2, y + a + (small ? 16 : 30), px, {halo: 0, c: C.soft}); pen.text(g, '겉넓이 6 cm²', x0 + T * .1 + a / 2, y + a + (small ? 34 : 58), px, {halo: 0, w: 600, c: SKIN});
    pen.text(g, small ? '한 변 10 nm' : '한 변 10 nm로 모두 자르면', x0 + T * .6 + a / 2, y + a + (small ? 16 : 30), px, {halo: 0, c: C.soft}); pen.text(g, open ? '겉넓이 600 m²' : '겉넓이는?', x0 + T * .6 + a / 2, y + a + (small ? 34 : 58), px, {halo: 0, w: 600, c: SKIN});
    pen.text(g, '조각의 크기는 과장했어요', x1 - (small ? 8 : 18), y0 + (small ? 12 : 22), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
  };
  /* 새 물질을 쓰기 전에: 세포와 알갱이 */
  const care = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16; card(g, x0, y0, T, H, '#fff8f5'); g.save(); g.beginPath(); g.roundRect(x0, y0, T, H, 12); g.clip();
    const cx = x0 + T * .66, cy = y0 + H * .52, R = H * .44, P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 2 * PI, q = R * (1 + .05 * sin(a * 3 + (still ? 0 : m.t * .7))); P.push([cx + cos(a) * q * 1.35, cy + sin(a) * q]); } pen.area(g, P, '#fbdcd3'); pen.line(g, P, '#e08b77', small ? 4 : 8); pen.line(g, P, '#fff3ef', small ? 1.4 : 2.6); pen.ball(g, cx + R * .35, cy - R * .05, R * .36, '#d98d9e'); for (const [a, b, q] of [[-.55, .45, .3], [.15, .6, -.4], [-.3, -.55, .8]]) { g.beginPath(); g.ellipse(cx + a * R - R * .12, cy + b * R, R * .17, R * .08, q, 0, 7); g.fillStyle = '#e9a867'; g.fill(); }
    ballOf(g, x0 + T * .12, cy - H * .14, H * .15, 13); for (let i = 0; i < 9; i++) { const f = still ? (i + .5) / 9 : (m.t * .09 + i / 9) % 1, X = mix(x0 + T * .04, cx - R * .2 + i * R * .06, f), Y = cy + H * (.2 + .05 * (i % 3) - f * .28) + sin(i * 2 + f * 9) * 5; pen.ball(g, X, Y, small ? 3.4 : 6, '#e8b63a'); }
    g.restore(); pen.text(g, '큰 알갱이', x0 + T * .12, cy + H * .06, px, {halo: 4, c: C.soft}); pen.text(g, small ? '나노 알갱이' : '나노 알갱이', x0 + T * .13, y1 - (small ? 12 : 26), px, {halo: 4, w: 600, c: GOLDT}); pen.text(g, '우리 몸의 세포', cx - R * .1, cy + R * .82, px, {halo: 4, w: 600, c: '#a84a37'}); pen.text(g, small ? '크기는 맞추지 않았어요' : '크기의 비율은 맞추지 않았어요', x0 + (small ? 8 : 18), y0 + (small ? 12 : 22), small ? 13 : 14, {al: 'left', halo: 4, c: C.soft});
  };

  const nano = {
    k: '나노 세계', nick: '나노 세계', s: {n: 3}, b: {n: 2}, act: 'n', cols: '1.1fr 1.2fr 1.2fr',
    n: {
      n: {i: 1, at: [0, .5], n: '모인 금 원자의 수', u: '개', min: 1, max: 9, step: .05, x0: 1, c: GOLD, t: GOLDT, fmt: v => han(10 ** v), tag: () => ''},
      s: {at: [1, 0], n: '계단 사이', u: 'eV', c: MORE, f: s => log10(M.step(Nof(s))) + 9, fmt: v => small3(10 ** (v - 9)), tag: (s, b) => (abs(s.n - b.n) > .01 && abs(s.n - b.n) < 4 ? times(10 ** (b.n - s.n)) : ''), e: s => `7.4 ÷ ${tint(GOLDT, han(Nof(s)))}`},
      c: {at: [2, 0], n: '방의 열로 오르는 칸', u: '칸', c: SIZE, f: s => log10(M.hops(Nof(s))) + 2, fmt: v => { const k = 10 ** (v - 2); return k < .95 ? '0' : k < 100 ? num(floor(k + .05)) : han(k); }, tag: () => '', e: s => `0.026 eV ÷ ${tint(MORE, small3(M.step(Nof(s))) + ' eV')}`},
      k: {at: [1, 1], n: '겉에 있는 원자', u: '%', c: SKIN, t: C.orangeT, f: s => M.skin(Nof(s)) * 100, fmt: v => num(v, v < 2 ? 1 : 0), tag: () => '', hi: () => 110, lo: () => 0, e: s => `지름 ${M.size(Nof(s)) >= 10 ? num(M.size(Nof(s))) : num(M.size(Nof(s)), 1)} nm 알갱이`},
      A: {at: [2, 1], n: '금 1 g의 겉넓이', u: 'm²', c: BASE, f: s => M.spread(Nof(s)), fmt: v => num(v, v < 10 ? 1 : 0), tag: () => '', e: () => '이 알갱이로 모두 나누면'},
    },
    l: [['n', 's', '촘촘해져요'], ['s', 'c'], ['n', 'k'], ['k', 'A']],
    steps: [
      {
        k: '예상', h: '금 원자 100개짜리 알갱이도<br>금속일까요?', p: '금덩이는 번쩍이고 전기가 잘 통해요. 이 금을 나누고 또 나눠서 원자 100개만 남겼어요.',
        s: {n: 2}, show: [], lit: [], fix: 1, ui: {split: 1}, ask: ['여전히 금속이에요', '금속답지 않게 돼요', '금이 아닌 원소가 돼요'],
        a: {h: '금은 금인데<br>금속답지 않아요', show: [], ui: {split: 2}, p: ['그럴 것 같지요. 그런데 원자가 적으면 전자의 계단이 띄엄띄엄해져서 자유롭게 다니지 못해요.', '맞아요. 원자가 적으면 전자의 계단이 띄엄띄엄해져서 자유롭게 다니지 못해요.', '원자핵은 그대로니 금은 금이에요. 달라진 것은 전자가 앉을 계단이에요. 띄엄띄엄해져서 자유롭게 다니지 못해요.']},
      },
      {
        k: '촘촘히', h: '원자가 10배면<br>계단 사이는 10분의 1이에요', p: '계단은 원자의 수만큼 생기는데 전체 높이는 거의 그대로예요. 금은 약 7.4 eV를 원자의 수로 나눈 만큼씩 떨어져 있어요. 많이 모이면 이어진 띠가 돼요.',
        s: {n: 3}, b: {n: 2}, show: ['s'], lit: ['n', 's'], fix: 1, ui: {crowd: 1},
      },
      {
        k: '방의 열', h: '방의 열로 한 칸을 오르면<br>금속다워져요', p: '방의 열이 전자에 주는 에너지는 약 0.026 eV예요. 계단 사이가 이보다 좁아야 전자가 옮겨 다녀요. 셈으로는 원자 약 290개, 지름 약 2 nm가 경계예요.',
        s: {n: 3}, b: {n: 2}, show: ['s', 'c'], lit: ['n', 's', 'c'], fix: 1, ui: {heat: 1},
      },
      {
        k: '겉면', h: '작을수록 겉에 드러난<br>원자가 많아요', p: '반응은 겉에서 일어나요. 금 1 g을 지름 2 nm 알갱이로 나누면 겉넓이가 교실 두 칸만큼 넓어요. 자동차의 배기가스를 거르는 촉매도 귀금속을 나노 알갱이로 뿌려 만들어요.',
        s: {n: log10(309)}, b: {n: log10(309)}, show: ['k', 'A'], lit: ['n', 'k', 'A'], fix: 1, ui: {skins: 1},
      },
      {
        k: '한 겹', h: '탄소 한 겹이<br>고양이를 받쳐요', p: '흑연에서 한 겹만 떼면 그래핀이에요. 같은 두께의 가장 센 강철보다 100배 넘게 세고 전기도 잘 통해요. 말아서 관을 만들면 마는 방향에 따라 도체도 반도체도 돼요. 침대는 셈으로 그려 본 그림이에요.',
        s: {n: 3}, show: [], lit: [], fix: 1, ui: {sheet: 1},
      },
      {
        k: '반도체', h: '작게 만든 반도체가<br>정보 시대를 열었어요', p: '트랜지스터는 전류를 켜고 끄는 스위치예요. 지금은 48 nm마다 하나씩 늘어서요. 더 줄이면 얇은 막을 전자가 터널 효과로 새어 나가서, 크기만 줄이는 일은 점점 어려워져요.',
        s: {n: 3}, show: [], lit: [], fix: 1, ui: {chip: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.hops(Nof(s)) >= 1 ? `원자 ${han(Nof(s))}개면<br>전자가 옮겨 다녀요` : `원자 ${han(Nof(s))}개면<br>전자가 제자리에 묶여요`), p: '원자의 수를 바꿔 보세요. 막대를 조금만 옮겨도 몇 배씩 바뀌어요. 계단이 고르게 놓였다고 본 어림셈이에요. <b>계단 사이 = 4E/3N</b>, 금은 E가 5.5 eV예요.',
        s: {n: 4}, b: {n: 2}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '방의 열로 딱 한 칸 오르는<br>알갱이를 만드세요', p: '빨간 화살표가 방의 열 0.026 eV예요. 계단 사이가 이 높이와 같아지게 원자의 수를 맞추세요.',
            s: {n: 1.5}, b: {n: 1.5}, show: [], ui: {guess: 1}, btn: '확인하기', ok: ({s}) => abs(s.n - log10(M.EDGE)) < .045, after: {guess: 2},
            yes: '맞았어요.<br>원자 약 290개예요', yp: '7.4 ÷ 0.026은 약 287이에요. 실제 실험에서도 금 알갱이는 원자 246개와 279개 사이에서 금속다운 성질을 띠기 시작해요.',
            no: ({s}) => (Nof(s) < M.EDGE ? '계단 사이가 열보다 높아요. 원자를 더 모아 보세요.' : '열로 여러 칸을 올라가요. 원자를 조금 덜어 보세요.'),
          },
          {
            h: '금 1 cm³를 10 nm 주사위로<br>모두 자르면 겉넓이는?', p: '처음 겉넓이는 6 cm²예요. 1 cm는 10,000,000 nm예요.',
            s: {n: 4}, b: {n: 4}, show: [], lit: [], fix: 1, keep: 1, ui: {cut: 1}, after: {cut: 2}, ask: ['1,000배', '100만 배', '1조 배'], ok: 1,
            yes: '맞았어요. 100만 배,<br>600 m²예요', yp: '한 변이 100만분의 1이 되면 조각 하나의 겉넓이는 1조분의 1이지만, 조각은 100만 × 100만 × 100만 개예요. 곱하면 100만 배예요. 부피는 그대로지요.',
            why: ['한 변이 몇 분의 1이 됐나요? 10,000,000 ÷ 10을 셈해 보세요.', '', '한 조각의 겉넓이가 줄어든 정도예요. 조각의 수까지 곱해 보세요.'],
          },
          {
            h: '안전한 물질도 나노 알갱이로<br>쓸 때 다시 살피는 까닭은?', p: '금이나 탄소처럼 덩어리일 때 해롭지 않은 물질도 다시 검사해요.',
            s: {n: 4}, b: {n: 4}, show: [], lit: [], fix: 1, keep: 1, ui: {care: 1}, after: {}, ask: ['크기가 다르면 성질도 달라서', '작아지면 방사선이 나와서', '나노 알갱이는 모두 독이라서'], ok: 0,
            yes: '맞았어요.<br>크기가 성질을 바꿔요', yp: '겉이 넓어 반응을 더 잘하고, 세포 속까지 들어갈 만큼 작아요. 쓸모를 만드는 성질이 위험도 만들 수 있어서 크기마다 따로 확인해요.',
            why: ['', '방사선은 원자핵에서 나와요. 크기를 줄여도 원자핵은 그대로예요.', '모두 해로운 것은 아니에요. 덩어리일 때의 결과만 믿을 수 없다는 뜻이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m, '#fbf3df', '#fffdf8');
      if (ui.split) return split(g, w, h, m, ui.split > 1);
      if (ui.crowd) return crowd(g, w, h, m);
      if (ui.heat) return heat(g, w, h, m);
      if (ui.guess) return guess(g, w, h, m, ui.guess > 1);
      if (ui.skins) return skins(g, w, h, m);
      if (ui.sheet) return sheet(g, w, h, m);
      if (ui.chip) return chip(g, w, h, m);
      if (ui.cut) return cut(g, w, h, m, ui.cut > 1);
      if (ui.care) return care(g, w, h, m);
      free2(g, w, h, m);
    },
  };
  Flow.add('G4-11', {parts: [dots, nano]});
})();
