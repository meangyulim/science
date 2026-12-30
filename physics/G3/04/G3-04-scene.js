/* G3-04 마이컬슨 간섭계: ① 위에서 본 광학 실험대. 나사로 거울을 밀며 지나가는 무늬를 센다 ② 팔 4 km 짜리 중력파 검출기. 계산은 G3-04-model.js, 빛의 색은 kit/photon.js
   거울이 움직인 거리와 팔이 늘고 준 거리는 아주 크게 부풀려 그리고, 스크린의 고리 무늬는 식으로 셈해 칠한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G3_04;
  const {min, max, abs, round, PI, sin, cos, hypot, floor, log10} = Math, TAU = PI * 2;
  const MOVE = '#2b7f86', WAY = C.plum, CNT = C.orange, CNTT = C.orangeT, ONE = C.blue, TWO = C.plum, GREY = '#76838f';
  const hue = nm => light.rgb(1239.84 / nm), css = light.css, deep = nm => light.dark(1239.84 / nm);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const at = (g, x, y, a, z, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, m, h, c = '250,252,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 84, h);
  };
  const room = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#e2ebf4', '#f5f8fb'); veil(g, m, h); };
  const waveLine = (g, x0, x1, y, f, c, W, dash) => pen.line(g, Array.from({length: 121}, (_, i) => [mix(x0, x1, i / 120), y - f(i / 120)]), c, W, dash);

  /* ══ 광학 실험대의 부품(위에서 본 모습) ══ */
  const table = (g, x, y, w, h, small) => {
    card(g, x, y, w, h, small ? 7 : 12, '#e4eaef');
    const p = small ? 13 : 24;
    for (let i = p * .7; i < w - 4; i += p) for (let j = p * .7; j < h - 4; j += p) pen.dot(g, x + i, y + j, small ? 1 : 1.9, '#c8d1d9');
  };
  const laser = (g, x, y, z) => {
    pen.box(g, x + 3 * z, y - 15 * z, 78 * z, 34 * z, 6 * z, 'rgba(40,55,70,.18)');
    const s = g.createLinearGradient(0, y - 16 * z, 0, y + 16 * z); s.addColorStop(0, '#5b6874'); s.addColorStop(.4, '#3b4651'); s.addColorStop(1, '#2a333c');
    pen.box(g, x, y - 16 * z, 80 * z, 32 * z, 6 * z, s);
    pen.box(g, x + 14 * z, y - 9 * z, 30 * z, 18 * z, 3 * z, '#f3c23c'); pen.area(g, [[x + 29 * z, y - 6.5 * z], [x + 36 * z, y + 6 * z], [x + 22 * z, y + 6 * z]], '#3b4651');
    pen.box(g, x + 79 * z, y - 8 * z, 7 * z, 16 * z, 2 * z, '#94a1ad');
  };
  /* 거울: 반사면이 x = 0, 뒤쪽이 오른쪽 */
  const mirror = (g, x, y, a, z, moving) => at(g, x, y, a, z, () => {
    pen.box(g, 11, -31, 17, 66, 4, 'rgba(40,55,70,.16)');
    pen.box(g, 8, -34, 17, 68, 4, moving ? '#4d8f95' : '#6c7986'); for (const q of [-24, 24]) { pen.box(g, 25, q - 5, 10, 10, 2, '#a9b4be'); pen.line(g, [[29, q - 5], [29, q + 5]], '#7b8894', 1.4); pen.line(g, [[32, q - 5], [32, q + 5]], '#7b8894', 1.4); }
    const s = g.createLinearGradient(0, 0, 9, 0); s.addColorStop(0, '#f7fbff'); s.addColorStop(.35, '#b9d3e8'); s.addColorStop(1, '#8fb0cc'); pen.box(g, 0, -29, 9, 58, 2, s);
  });
  /* 빛 나누개: 반은 비추고 반은 지나가게 하는 얇은 유리판 */
  const splitter = (g, x, y, z) => at(g, x, y, -PI / 4, z, () => { pen.box(g, -41, -9, 82, 20, 5, 'rgba(40,55,70,.14)'); pen.box(g, -42, -11, 12, 22, 3, '#6c7986'); pen.box(g, 30, -11, 12, 22, 3, '#6c7986'); pen.box(g, -32, -4, 64, 8, 2, 'rgba(150,200,236,.75)'); pen.line(g, [[-32, 4], [32, 4]], '#4c83b5', 2.4); });
  /* 나사 자: x 에서 오른쪽으로 놓이고, f 만큼 돌아가 있다 */
  const screw = (g, x, y, z, f) => {
    pen.box(g, x, y - 5 * z, 30 * z, 10 * z, 2 * z, '#b4bfc9'); pen.box(g, x + 24 * z, y - 11 * z, 34 * z, 22 * z, 3 * z, '#d9e0e6'); for (let i = 0; i < 6; i++) pen.line(g, [[x + (28 + i * 5) * z, y - 11 * z], [x + (28 + i * 5) * z, y - (i % 2 ? 5 : 2) * z]], '#6d7985', 1.3 * z);
    const s = g.createLinearGradient(0, y - 15 * z, 0, y + 15 * z); s.addColorStop(0, '#eef2f5'); s.addColorStop(.45, '#a9b4be'); s.addColorStop(1, '#75828e'); pen.box(g, x + 56 * z, y - 15 * z, 34 * z, 30 * z, 4 * z, s);
    for (let i = 0; i < 7; i++) { const q = ((i / 7 + f) % 1 + 1) % 1, Y = -cos(q * PI) * 14 * z; pen.line(g, [[x + 58 * z, y + Y], [x + 88 * z, y + Y]], 'rgba(60,75,90,.55)', 1.3 * z); }
  };
  /* 스크린의 둥근 무늬 */
  const rings = (g, x, y, R, N, nm, frame) => {
    const c = hue(nm), s = g.createRadialGradient(x, y, 0, x, y, R), n = 96;
    for (let i = 0; i <= n; i++) { const r = i / n, k = M.ring(N, r) ** .8 * (1 - .45 * r * r); s.addColorStop(r, `rgb(${c.map((v, j) => round(mix([14, 19, 26][j], min(255, v * 1.08 + 12), k))).join()})`); }
    if (frame) { pen.box(g, x - R - frame, y - R - frame, (R + frame) * 2, (R + frame) * 2, frame * 1.4, '#8b98a4'); pen.box(g, x - R - frame * .35, y - R - frame * .35, (R + frame * .35) * 2, (R + frame * .35) * 2, frame, '#10151c'); }
    pen.dot(g, x, y, R, s);
  };
  const counter = (g, x, y, w, h, v, small, t = '지나간 무늬') => {
    g.save(); g.shadowColor = 'rgba(40,50,70,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, small ? 7 : 11, '#3a4651'); g.restore();
    const lw = w - (small ? 12 : 24), lh = h * (small ? .54 : .56); pen.box(g, x + (small ? 6 : 12), y + h - lh - (small ? 5 : 10), lw, lh, 4, '#dce8d6');
    pen.text(g, t, x + w / 2, y + (h - lh - (small ? 5 : 10)) / 2 + 1, small ? 13 : 15, {halo: 0, c: '#eef2f5', w: 500});
    pen.text(g, v, x + w / 2, y + h - lh / 2 - (small ? 5 : 10) + 1, lh * .74, {halo: 0, c: '#1f2a22', w: 600});
  };

  /* ══ 1. 거울 옮기기 ══ */
  const Nf = s => M.count(s.d, s.lam);
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, tw = ui.full ? W : W * (small ? .66 : .67), z = small ? .5 : ui.full ? 1.1 : 1;
    const bx = x0 + tw * (ui.full ? .4 : small ? .4 : .39), by = top + H * .5, m2 = x0 + tw * (ui.tube ? .8 : ui.full ? .74 : small ? .68 : .69);
    return {x0, x1, top, H, tw, z, bx, by, m2, px: small ? 3 : 6, m1: top + H * (small ? .13 : .12), sy: top + H * (small ? .9 : .885), kx: x0 + tw + (small ? 7 : 18), kw: x1 - x0 - tw - (small ? 7 : 18)};
  };
  const optics = (g, m, G, d, o = {}) => {
    const {s, small, fs, w} = m, {x0, top, H, tw, z, bx, by, m2, m1, sy, px} = G, c = hue(s.lam), X2 = m2 + d * px, W = 7 * z, L = x0 + 6 * z;
    table(g, x0, top, tw, H, small);
    const ray = (p, a = .5) => { pen.line(g, p, css(c, a), W); pen.line(g, p, css(c.map(v => min(255, v + 70)), a), W * .35); };
    /* 레이저 → 나누개 → 두 거울 → 나누개 → 스크린 */
    ray([[L + 84 * z, by], [bx, by]], .75); ray([[bx, by], [bx, m1]]); ray([[bx, by], [X2, by]]); ray([[bx, by], [bx, sy - 6 * z]], .6);
    if (o.arms) { pen.line(g, [[bx, by], [bx, m1]], ONE, small ? 2 : 3); pen.line(g, [[bx, by], [X2, by]], TWO, small ? 2 : 3); }
    /* 나사 자가 달린 받침 */
    if (!o.tube) { pen.box(g, m2 - 8 * z, by + 40 * z, 62 * z, 7 * z, 2, '#9eabb7'); pen.box(g, m2 - 8 * z, by - 47 * z, 62 * z, 7 * z, 2, '#9eabb7'); pen.box(g, m2 + 26 * z + 6 * px, by - 24 * z, 9 * z, 48 * z, 2, '#7b8894'); screw(g, X2 + 25 * z, by, z, d * 1.7); }
    if (o.ghost) { g.save(); g.globalAlpha = .4; mirror(g, m2, by, 0, z); g.restore(); }
    mirror(g, bx, m1, -PI / 2, z); mirror(g, X2, by, 0, z, !o.tube); splitter(g, bx, by, z); laser(g, L, by, z);
    pen.box(g, bx - 44 * z, sy, 88 * z, 7 * z, 2, '#fdfefe'); g.strokeStyle = '#9fabb6'; g.lineWidth = 1.2; g.setLineDash([]); g.strokeRect(bx - 44 * z, sy, 88 * z, 7 * z); pen.box(g, bx - 14 * z, sy - 1.5 * z, 28 * z, 4 * z, 2, css(c, .25 + .75 * M.center(o.N ?? M.count(d, s.lam))));
    if (o.tags) { const f = small ? 13 : 15; pen.text(g, '레이저', L + 40 * z, by - 29 * z, f, {c: C.soft}); pen.text(g, small ? '나누개' : '빛 나누개', bx - 34 * z, by + 48 * z, f, {c: C.soft, al: 'right'}); pen.text(g, '거울 1', bx + 44 * z, m1 - (small ? 0 : 14), f, {c: C.soft, al: 'left'}); pen.text(g, '거울 2', X2 + 12 * z, by - (o.up ? 84 : 62) * z, f, {c: C.soft}); pen.text(g, '스크린', bx + 52 * z, sy, f, {c: C.soft, al: 'left'}); }
    return X2;
  };
  /* 오른쪽: 앞에서 본 스크린과 세는 장치 */
  const side = (g, m, G, N, o = {}) => {
    const {small, s} = m, {kx, kw, top, H} = G, ch = small ? 58 : 104, R = min((kw - (small ? 10 : 24)) / 2, (H - ch - (small ? 26 : 60)) / 2), cx = kx + kw / 2, cy = top + (small ? 6 : 14) + R + (small ? 0 : 4);
    rings(g, cx, cy, R, N, s.lam, small ? 5 : 11);
    pen.text(g, '앞에서 본 스크린', cx, cy + R + (small ? 14 : 28), small ? 13 : 15, {halo: 0, c: C.soft});
    counter(g, kx, top + H - ch, kw, ch, o.v ?? trim(N, 1), small, o.t);
  };
  /* 거울 하나를 크게: 왕복이라 두 배 */
  const closeup = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, z = small ? 1.35 : 2.7, cy = top + H * (small ? .47 : .46), a = x0 + W * (small ? .4 : .42), D = W * (small ? .2 : .19), k = still ? 1 : ease((m.t % 7 - 1) / 1.8), b = a + D * k, c = hue(s.lam), dy = small ? 15 : 32;
    table(g, x0, top, W, H, small);
    g.save(); g.globalAlpha = .38; mirror(g, a, cy, 0, z); g.restore();
    screw(g, b + 24 * z, cy, z, k * .8); mirror(g, b, cy, 0, z, 1);
    for (const [q, t] of [[-1, 0], [1, 1]]) {
      const y = cy + q * dy; pen.line(g, [[x0 + 8, y], [b, y]], css(c, .55), small ? 5 : 10);
      if (k > .02) { pen.line(g, [[a, y], [b, y]], WAY, small ? 6 : 12); }
      const m1 = x0 + (a - x0) * .5; if (t) pen.arrow(g, m1 + (small ? 14 : 34), y, m1 - (small ? 14 : 34), y, deep(s.lam), small ? 3.4 : 6); else pen.arrow(g, m1 - (small ? 14 : 34), y, m1 + (small ? 14 : 34), y, deep(s.lam), small ? 3.4 : 6);
      if (k > .7) pen.text(g, '+d', (a + b) / 2, y - (q < 0 ? 1 : -1) * (small ? 11 : 22), small ? 14 : 20, {c: WAY, w: 600});
    }
    pen.text(g, '가는 빛', x0 + (small ? 10 : 20), cy - dy - (small ? 13 : 24), small ? 13 : 16, {al: 'left', c: C.soft}); pen.text(g, '돌아오는 빛', x0 + (small ? 10 : 20), cy + dy + (small ? 13 : 24), small ? 13 : 16, {al: 'left', c: C.soft});
    const y = top + H * (small ? .85 : .86); pen.line(g, [[a, cy + 30 * z], [a, y]], '#8b97a2', 1.4, [4, 4]); pen.line(g, [[b, cy + 30 * z], [b, y]], '#8b97a2', 1.4, [4, 4]);
    pen.span(g, a, y, b, y, MOVE, small ? 2.4 : 3.6, small ? 5 : 8); pen.chip(g, small ? 'd = 0.3 μm' : '거울을 옮긴 거리 d = 0.3 μm', (a + b) / 2, y - (small ? 0 : 0) + (small ? 14 : 24), fs, {c: MOVE, W: w});
    if (!small) pen.chip(g, '길은 0.6 μm 늘었어요', a - 12, top + 32, 17, {al: 'right', c: WAY, W: w});
    else pen.chip(g, '길은 0.6 μm 늘어요', x0 + 6, top + 15, 13, {al: 'left', c: WAY, W: w});
  };
  /* 두 빛이 겹치는 모습과 가운데 밝기의 기록 */
  const record = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, gap = small ? 6 : 16, d = s.d, N = Nf(s), c = hue(s.lam), T = still ? .1 : m.t * .5;
    const h1 = H * .5, R = min(h1 / 2 - (small ? 7 : 12), W * .16), cx = x1 - R - (small ? 8 : 14), wl = cx - R - (small ? 14 : 26) - x0;
    card(g, x0, top, wl, h1, small ? 7 : 12); rings(g, cx, top + h1 / 2, R, N, s.lam, small ? 5 : 10);
    const xa = x0 + (small ? 10 : 24), xb = x0 + wl - (small ? 8 : 22), am = small ? 9 : 19, y1 = top + h1 * .36, y2 = top + h1 * .77, f = p => u => am * sin(TAU * (u * 3 - T - p));
    pen.text(g, small ? '돌아온 두 빛' : '두 거울에서 돌아온 빛', xa, top + (small ? 12 : 20), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); waveLine(g, xa, xb, y1, f(0), ONE, small ? 2 : 3.4); waveLine(g, xa, xb, y1, f(N), TWO, small ? 2 : 3.4, [7, 5]);
    pen.text(g, '더한 빛', xa, y2 - am * 1.5 - (small ? 5 : 11), small ? 13 : 15, {al: 'left', halo: 3, c: C.soft}); waveLine(g, xa, xb, y2, u => .5 * (f(0)(u) + f(N)(u)) * 1.5, css(c.map(v => v * .85)), small ? 3 : 5.4);
    /* 기록 종이 */
    const Y0 = top + h1 + gap, hh = H - h1 - gap; card(g, x0, Y0, W, hh, small ? 7 : 12, '#fffdf6');
    const l = small ? 40 : 74, X = v => x0 + l + (W - l - (small ? 14 : 34)) * v / .9, yb = Y0 + hh - (small ? 22 : 42), yt = Y0 + (small ? 12 : 26);
    for (let i = 0; i <= 18; i++) pen.line(g, [[X(i * .05), yt], [X(i * .05), yb]], i % 6 ? 'rgba(222,160,150,.28)' : 'rgba(210,120,105,.6)', i % 6 ? 1 : 1.5); for (let i = 0; i <= 4; i++) pen.line(g, [[X(0), mix(yb, yt, i / 4)], [X(.9), mix(yb, yt, i / 4)]], 'rgba(222,160,150,.32)', 1);
    pen.text(g, '밝기', x0 + (small ? 7 : 18), (yt + yb) / 2, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
    for (const v of [.3, .6, .9]) pen.text(g, `${trim(v)}${small ? '' : ' μm'}`, X(v), yb + (small ? 11 : 19), small ? 13 : 15, {halo: 0, c: MOVE, w: 600});
    pen.text(g, small ? '거울 μm' : '옮긴 거리', X(0) + (small ? 2 : 0), yb + (small ? 11 : 19), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    const n = 160, p = []; for (let i = 0; i <= n; i++) { const v = d * i / n; p.push([X(v), mix(yb, yt, M.center(M.count(v, s.lam)))]); } pen.line(g, p, CNT, small ? 2.6 : 4.4);
    const q = p[n]; pen.area(g, [q, [q[0] + (small ? 9 : 16), q[1] - (small ? 11 : 20)], [q[0] + (small ? 13 : 23), q[1] - (small ? 7 : 13)]], '#3a4651'); pen.dot(g, ...q, small ? 3.4 : 5.4, CNTT);
  };
  /* 머리카락의 단면과 무늬로 만든 자 */
  const hair = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, R = min(H * .33, W * .2), cx = x0 + R + (small ? 12 : 40), cy = top + H * .42, z = R / 40;
    card(g, x0, top, W, H, small ? 7 : 12);
    const s = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .1, cx, cy, R); s.addColorStop(0, '#8a6146'); s.addColorStop(.7, '#5b3d2b'); s.addColorStop(1, '#3f291c'); pen.dot(g, cx, cy, R, s);
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = R * .88 * Math.sqrt((i + .5) / 70); pen.dot(g, cx + cos(a) * r, cy + sin(a) * r, R * .022, 'rgba(30,18,10,.4)'); } pen.dot(g, cx, cy, R * .11, '#2c1c12');
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9; g.beginPath(); g.arc(cx, cy, R * (1 + .012 * (i % 2)), a, a + TAU / 9 * 1.1); g.strokeStyle = i % 2 ? '#a87c5c' : '#c39a78'; g.lineWidth = small ? 2 : 4; g.setLineDash([]); g.stroke(); }
    pen.text(g, small ? '머리카락 단면' : '머리카락의 단면', cx, cy - R - (small ? 10 : 20), small ? 13 : 16, {halo: 0, w: 600});
    /* 무늬 하나가 0.3 μm 인 자: 267칸 */
    const y = cy + R + (small ? 12 : 26), hh = small ? 14 : 26, n = 267, k = still ? 1 : ease((m.t - .4) / 2.4);
    for (let i = 0; i < n * k; i++) { g.fillStyle = i % 2 ? '#fbe0c0' : CNTT; g.fillRect(cx - R + 2 * R * i / n, y, 2 * R / n + .15, hh); }
    g.strokeStyle = '#8a6a2e'; g.lineWidth = 1.2; g.strokeRect(cx - R, y, 2 * R, hh);
    pen.text(g, small ? '80 μm: 약 270칸' : '80 μm = 약 270칸', cx, y + hh + (small ? 11 : 22), small ? 13 : 18, {halo: 0, w: 600, c: CNTT});
    /* 크게 본 열 칸 */
    const X0 = cx + R + (small ? 26 : 86), ww = x1 - X0 - (small ? 10 : 34), y2 = top + H * (small ? .36 : .34), h2 = H * (small ? .27 : .25), q0 = cx + R * .55, qw = 2 * R * 10 / n;
    pen.area(g, [[q0, y], [q0 + qw, y], [X0 + ww, y2 + h2], [X0, y2 + h2]], 'rgba(217,100,12,.12)');
    for (let i = 0; i < 10; i++) { pen.box(g, X0 + ww * i / 10, y2, ww / 10 + .4, h2, 0, i % 2 ? '#fbe0c0' : '#e8852f'); pen.text(g, `${i + 1}`, X0 + ww * (i + .5) / 10, y2 + h2 / 2, small ? 13 : 18, {halo: 0, w: 600, c: i % 2 ? CNTT : '#fff'}); }
    g.strokeRect(X0, y2, ww, h2); pen.span(g, X0, y2 - (small ? 11 : 22), X0 + ww, y2 - (small ? 11 : 22), MOVE, small ? 2 : 3, small ? 4 : 7); pen.chip(g, small ? '3 μm' : '무늬 10칸 = 3 μm', X0 + ww / 2, y2 - (small ? 11 : 22), fs, {c: MOVE, W: w});
    pen.text(g, small ? '한 칸은 0.3 μm' : '한 칸은 파장 0.6 μm의 절반인 0.3 μm', X0 + ww / 2, y2 + h2 + (small ? 15 : 30), small ? 13 : 16, {halo: 3, c: C.soft});
  };
  /* 유리관에서 공기를 빼기 */
  const PUMP = 9;
  const gas = (g, m, G) => {
    const {small, w} = m, t = still || m.ui.done ? PUMP : m.t % (PUMP + 2.6), k = clamp((t - .8) / (PUMP - 1.6), 0, 1), N = 90 * k, {bx, by, m2, z, top, H, x0} = G;
    optics(g, m, G, 0, {tube: 1, N});
    const a = bx + 44 * z, b = m2 - 14 * z, r = 17 * z;
    pen.box(g, a, by - r, b - a, r * 2, r * .5, `rgba(150,200,236,${.5 - .4 * k})`); g.strokeStyle = '#5d86a8'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([]); g.beginPath(); g.roundRect(a, by - r, b - a, r * 2, r * .5); g.stroke();
    for (let i = 0; i < 46 * (1 - k); i++) { const u = (sin(i * 12.99) * 43758.5 % 1 + 1) % 1, v = (sin(i * 78.2) * 12543.1 % 1 + 1) % 1; pen.dot(g, mix(a + 4, b - 4, (u + (still ? 0 : m.t * .06 * (i % 2 ? 1 : -1)) + 9) % 1), by + (v - .5) * r * 1.5, small ? 1.2 : 2, '#3f7fb0'); }
    /* 호스와 압력계 */
    const hx = mix(a, b, .5), py = by + (small ? 62 : 112) * (small ? .9 : 1), R = small ? 19 : 37; pen.line(g, [[hx, by + r], [hx, by + r + 8 * z], [hx + 10 * z, py - R]], '#5a6671', small ? 3 : 6);
    pen.dot(g, hx + 10 * z, py, R + (small ? 2 : 4), '#4a5763'); pen.dot(g, hx + 10 * z, py, R, '#fff'); for (let i = 0; i <= 5; i++) { const q = PI * (.8 + 1.4 * i / 5); pen.line(g, [[hx + 10 * z + cos(q) * R * .74, py + sin(q) * R * .74], [hx + 10 * z + cos(q) * R * .92, py + sin(q) * R * .92]], '#3a4651', 1.4); }
    const q = PI * (.8 + 1.4 * (1 - k)); pen.line(g, [[hx + 10 * z, py], [hx + 10 * z + cos(q) * R * .72, py + sin(q) * R * .72]], C.red, small ? 2 : 3.4); small ? pen.text(g, '기압', hx + 10 * z + R + 6, py + 3, 13, {al: 'left', halo: 0, c: C.soft}) : pen.text(g, '기압', hx + 10 * z, py + R * .5, 13, {halo: 0, c: C.soft});
    pen.span(g, a, by - r - (small ? 9 : 16), b, by - r - (small ? 9 : 16), '#3f7fb0', small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? '10 cm' : '유리관 10 cm', (a + b) / 2, by - r - (small ? 22 : 36), small ? 13 : 16, {c: '#2f6a96', W: w});
    side(g, m, G, N, {v: num(floor(N + 1e-6))});
  };
  /* 빛 알갱이가 갈라졌다 다시 만나기 */
  const twoWays = (g, w, h, m, G) => {
    const {small, s, fs} = m, {x0, bx, by, m1, m2, sy, z} = G, T = 6.4, t = still ? 2.3 : m.t % T, X2 = optics(g, m, G, 0, {arms: 1, tags: 1}), c = hue(s.lam), L = x0 + 92 * z, r = small ? 5 : 11;
    const go = (a, b, q) => [mix(a[0], b[0], q), mix(a[1], b[1], q)], ball = (p, k, col) => { pen.dot(g, ...p, k * 1.6, css(c, .35)); pen.dot(g, ...p, k, col); pen.dot(g, ...p, k * .45, '#fff'); }, B = [bx, by];
    const v = small ? 62 : 150, t1 = (bx - L) / v, la = by - m1, lb = X2 - bx, n = t - t1, da = clamp(n * v, 0, 2 * la), db = clamp(n * v, 0, 2 * lb);
    if (n < 0) ball(go([L, by], B, t / t1), r, css(c.map(q => q * .9)));
    else {
      if (da < 2 * la) ball(go(B, [bx, m1], da < la ? da / la : 2 - da / la), r * .78, ONE); if (db < 2 * lb) ball(go(B, [X2, by], db < lb ? db / lb : 2 - db / lb), r * .78, TWO);
      const f = (d, col, dx) => { const e = n * v - 2 * d; if (e > 0 && e < sy - by) ball([bx + dx, by + e], r * .78, col); }; f(la, ONE, small ? -3 : -7); f(lb, TWO, small ? 3 : 7);
    }
    const px = small ? 13 : 16; pen.chip(g, small ? '① 갈라져요' : '① 여기서 반씩 갈라져요', bx - (small ? 8 : 16), by - (small ? 44 : 96), px, {al: 'right', c: C.ink, W: w}); pen.chip(g, small ? '② 되돌아와요' : '② 거울에서 되돌아와요', (bx + X2) / 2 + (small ? 12 : 24), by + (small ? 40 : 78), px, {c: TWO, W: w}); pen.chip(g, small ? '③ 다시 만나요' : '③ 다시 만나 스크린으로 가요', bx - (small ? 28 : 60), sy - (small ? 12 : 26), px, {al: 'right', c: C.ink, W: w});
  };
  /* 알루미늄 포일 */
  const foil = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, z = small ? .56 : 1.2, rx = x0 + W * .27, y = top + H * .4;
    pen.fade(g, x0, top, W, H, '#f6efe4', '#efe3d0'); pen.box(g, x0, top + H * .72, W, H * .28, 0, '#c9a77c'); pen.box(g, x0, top + H * .72, W, 5 * z, 0, '#ab8659');
    const s = g.createLinearGradient(0, y - 42 * z, 0, y + 42 * z); s.addColorStop(0, '#f8fafb'); s.addColorStop(.3, '#cdd5dc'); s.addColorStop(.55, '#eef2f5'); s.addColorStop(1, '#8f9ba6');
    const yb = top + H * .72; pen.area(g, [[rx - 120 * z, yb - 66 * z], [rx + 110 * z, yb - 66 * z], [rx + 156 * z, yb + 34 * z], [rx - 100 * z, yb + 40 * z]], '#dfe5ea'); for (let i = 0; i < 7; i++) pen.line(g, [[rx - (100 - i * 34) * z, yb - 60 * z], [rx - (84 - i * 38) * z, yb + 34 * z]], i % 2 ? 'rgba(255,255,255,.9)' : 'rgba(140,152,165,.4)', 2 * z);
    pen.box(g, rx - 130 * z, yb - 104 * z, 250 * z, 62 * z, 30 * z, s); g.beginPath(); g.ellipse(rx + 119 * z, yb - 73 * z, 13 * z, 31 * z, 0, 0, 7); g.fillStyle = '#b8c2cb'; g.fill(); g.beginPath(); g.ellipse(rx + 119 * z, yb - 73 * z, 7 * z, 17 * z, 0, 0, 7); g.fillStyle = '#a77f52'; g.fill();
    /* 두께를 재는 자리 */
    const cw = W * (small ? .42 : .4), X = x1 - cw - (small ? 6 : 16), Y = top + (small ? 6 : 18), ch = H - (small ? 12 : 36); card(g, X, Y, cw, ch, small ? 7 : 12);
    const mz = small ? .8 : 1.5, my = Y + ch * .36, fx = X + cw * .4, th = small ? 16 : 34; mirror(g, fx + th, my, 0, mz, 1); pen.box(g, fx - 14 * mz, my - 34 * mz, 14 * mz, 68 * mz, 3, '#8b98a4'); pen.box(g, fx, my - 34 * mz, th, 68 * mz, 1, '#dfe6ec'); for (let i = 0; i < 4; i++) pen.line(g, [[fx + th * (i + .5) / 4, my - 34 * mz], [fx + th * (i + .5) / 4, my + 34 * mz]], '#b4c0ca', 1);
    pen.span(g, fx, my + (small ? 38 : 68), fx + th, my + (small ? 38 : 68), MOVE, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, ui.ans ? '15 μm' : '? μm', fx + th / 2, my + (small ? 54 : 96), fs, {c: MOVE, W: w}); pen.text(g, small ? '포일 끼운 자리' : '포일을 끼운 자리', X + cw / 2, Y + (small ? 13 : 24), small ? 13 : 15, {halo: 0, c: C.soft});
    counter(g, X + (small ? 8 : 22), Y + ch - (small ? 62 : 104), cw - (small ? 16 : 44), small ? 54 : 88, '60', small);
  };
  /* 돌판 위의 간섭계를 돌리기: 마이컬슨과 몰리 */
  const ether = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, cut = x0 + W * (small ? .62 : .62), cx = (x0 + cut) / 2, cy = top + H * .5, R = min(H * .47, (cut - x0) * .47), z = R / 118, a = still ? .5 : m.t * .16;
    card(g, x0, top, cut - x0, H, small ? 7 : 12, '#e9eef2');
    g.save(); g.beginPath(); g.roundRect(x0, top, cut - x0, H, small ? 7 : 12); g.clip();
    for (let i = 0; i < 8; i++) { const y = top + H * (i + .5) / 8, q = still ? 0 : (m.t * (small ? 26 : 52) + i * 37) % (small ? 60 : 120); for (let x = x0 - 120 + q; x < cut; x += small ? 60 : 120) pen.arrow(g, x, y, x + (small ? 26 : 52), y, 'rgba(90,150,150,.26)', small ? 2 : 3.6); }
    g.restore();
    pen.dot(g, cx, cy, R * 1.0, '#7d8791'); pen.dot(g, cx, cy, R * .965, '#c9d2da');   // 수은이 담긴 둥근 그릇
    at(g, cx, cy, a, z, () => {
      pen.box(g, -78, -74, 160, 156, 5, 'rgba(40,50,60,.2)'); pen.box(g, -80, -78, 160, 156, 5, '#b9a98f'); for (let i = 0; i < 40; i++) pen.dot(g, -72 + (i * 53 % 144), -70 + (i * 37 % 140), 1.5, 'rgba(90,75,55,.35)');
      const c = hue(589); pen.line(g, [[-66, 0], [-6, 0]], css(c, .9), 4); pen.line(g, [[-6, 0], [-6, -56]], css(c, .7), 4); pen.line(g, [[-6, 0], [54, 0]], css(c, .7), 4); pen.line(g, [[-6, 0], [-6, 56]], css(c, .7), 4);
      mirror(g, -6, -56, -PI / 2, .42); mirror(g, 54, 0, 0, .42); splitter(g, -6, 0, .46); pen.box(g, -76, -7, 16, 14, 3, '#e9b93c'); pen.box(g, -14, 56, 16, 14, 3, '#4a5763');
    });
    pen.chip(g, small ? '에테르 바람?' : '에테르 바람이 분다면?', x0 + (small ? 6 : 14), top + (small ? 14 : 26), small ? 13 : 15, {al: 'left', c: MOVE, W: w});
    const kx = cut + (small ? 7 : 18), kw = x1 - kx, r = min((kw - (small ? 10 : 24)) / 2, (H - (small ? 60 : 120)) / 2), ry = top + r + (small ? 6 : 16);
    rings(g, kx + kw / 2, ry, r, .2, 589, small ? 5 : 11);
    pen.text(g, ui.ans ? '돌려도 그대로예요' : '무늬는?', kx + kw / 2, ry + r + (small ? 20 : 40), small ? 13.5 : 18, {halo: 0, w: 600, c: ui.ans ? C.green : C.ink});
    if (ui.ans && !small) pen.text(g, '예상: 0.4칸 움직임', kx + kw / 2, ry + r + 66, 15, {halo: 0, c: C.soft});
  };

  const mover = {
    k: '거울', nick: '거울 옮기기', s: {d: 0, lam: 600}, b: {d: 0, lam: 600}, act: 'd', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      d: {i: 1, at: [0, 0], n: '거울을 옮긴 거리', u: 'μm', d: 2, min: 0, max: 6, step: .05, c: MOVE},
      lam: {i: 1, at: [0, 1], n: '빛의 파장', u: 'nm', min: 400, max: 700, step: 10, x0: 400, c: C.orangeT, col: s => deep(s.lam), track: `linear-gradient(90deg,${[400, 450, 480, 510, 540, 570, 600, 630, 660, 700].map(l => css(hue(l))).join()})`},
      D: {at: [1, 0], n: '늘어난 빛의 길', u: 'μm', d: 2, fmt: v => trim(v, 2), c: WAY, f: s => M.path(s.d), lo: () => 0, e: s => `2 × ${tint(MOVE, trim(s.d, 2) + ' μm')}`},
      N: {at: [2, .5], n: '지나간 무늬', u: '개', d: 1, fmt: v => trim(v, 1), c: CNT, t: CNTT, f: Nf, lo: () => 0, e: s => `${tint(WAY, trim(M.path(s.d), 2) + ' μm')} ÷ ${tint(deep(s.lam), trim(s.lam / 1000, 2) + ' μm')}`},
    },
    l: [['d', 'D', '갔다가 오니까 두 배'], ['D', 'N', '파장으로 나눠요'], ['lam', 'N', '짧을수록 촘촘해요']],
    steps: [
      {
        k: '예상', h: '거울을 0.3 μm만 옮기면<br>스크린의 무늬는 어떻게 될까요?', p: '레이저 빛을 둘로 나눴다가 다시 합쳤더니 둥근 무늬가 생겼어요. 오른쪽 거울을 머리카락 굵기의 약 270분의 1만 밀어 볼게요.',
        show: [], fix: 1, ui: {side: 1}, ask: ['아무 변화도 없다', '무늬가 한 칸 지나간다', '무늬가 사라진다'],
        a: {h: '무늬가 꼭 한 칸<br>지나갔어요', show: ['N'], ui: {side: 1, slow: 1, nt: 1}, p: ['눈에도 안 보이는 거리지만 무늬는 달라져요. 가운데에서 고리 하나가 태어나 바깥으로 밀려났어요.', '맞아요. 가운데에서 고리 하나가 태어나 바깥으로 밀려났어요. 어떻게 이렇게 예민할까요?', '사라지지는 않아요. 가운데에서 고리 하나가 태어나 바깥으로 밀려났어요.']},
        go: '왜 한 칸일까요?',
      },
      {
        k: '두 갈래', h: '빛을 둘로 나눴다가<br>다시 만나게 해요', p: '비스듬한 유리판이 빛의 반은 비추고 반은 지나가게 해요. 두 빛은 저마다 거울에 다녀와 다시 만나요. 두 길의 길이가 다르면 물결이 어긋나 만나겠지요. 이 장치가 <b>마이컬슨 간섭계</b>예요.',
        show: [], lit: [], fix: 1, ui: {ways: 1, full: 1},
      },
      {
        k: '왕복', h: '거울을 한 칸 밀면<br>빛의 길은 두 칸 늘어요', p: '빛은 거울까지 갔다가 되돌아와요. 갈 때도 더 가고 올 때도 더 와야 하니, 거울을 0.3 μm 옮기면 길은 0.6 μm 늘어요. 그림은 아주 크게 부풀렸어요.',
        s: {d: .3, lam: 600}, b: {d: .3, lam: 600}, show: ['D'], lit: ['d', 'D'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '한 칸', h: '길이 한 파장 늘 때마다<br>무늬 하나가 지나가요', p: '두 물결이 맞으면 밝고, 반 파장 어긋나면 어두워요. 한 파장 늘면 다시 맞아서 밝아져요. 그래서 파장의 절반인 0.3 μm마다 한 칸이에요.',
        s: {d: .3, lam: 600}, b: {d: .3, lam: 600}, fix: 1, ui: {rec: 1, sway: 1, nt: 1},
      },
      {
        k: '재는 자', h: '무늬를 세면<br>아주 촘촘한 자가 돼요', p: '무늬 10개면 거울이 3 μm 움직인 거예요. 머리카락 굵기 약 80 μm만큼 옮기는 동안에는 약 270개가 지나가요. 눈금 하나가 0.3 μm인 자로 재는 셈이에요.',
        s: {d: 3, lam: 600}, b: {d: 3, lam: 600}, fix: 1, ui: {hair: 1},
      },
      {
        k: '공기', h: '공기를 빼기만 해도<br>무늬가 지나가요', p: '공기 속에서는 빛의 파장이 아주 조금 짧아요. 유리관의 공기를 빼면 그만큼 물결의 수가 줄어서, 거울을 건드리지 않아도 무늬가 움직여요. 이 수를 세어 공기의 <b>굴절률</b>을 재요.',
        s: {d: 0, lam: 600}, show: [], lit: [], fix: 1, ui: {tube: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `거울을 ${trim(s.d, 2)} μm 옮기면<br>무늬가 ${trim(Nf(s))}개 지나가요`, p: '거울을 좌우로 끌거나 빛의 색을 바꿔 보세요. 거울이 움직인 거리는 크게 부풀려 그렸어요. <b>N = 2d ÷ λ</b>',
        s: {d: 1.2, lam: 600}, b: {d: .6, lam: 600}, ui: {side: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '무늬가 60개 지나갔다면<br>포일의 두께는 얼마일까요?', p: '거울 뒤에 알루미늄 포일을 끼웠더니 거울이 포일 두께만큼 밀렸어요. 파장 500 nm(0.5 μm)인 빛으로 셌어요.',
            s: {d: 0, lam: 500}, b: {d: 0, lam: 500}, show: [], lit: [], keep: 1, fix: 1, ui: {foil: 1}, after: {ans: 1}, ask: ['7.5 μm', '15 μm', '30 μm'], ok: 1,
            yes: '맞았어요. 15 μm예요', yp: '무늬 하나에 파장의 절반인 0.25 μm씩이에요. 60 × 0.25 = 15 μm예요. 머리카락 굵기의 약 5분의 1이지요.',
            why: ['한 칸에 0.125 μm로 셈한 값이에요. 파장의 절반은 얼마일까요?', '', '한 칸에 파장 하나로 셈한 값이에요. 빛은 거울까지 갔다가 되돌아와요.'],
          },
          {
            h: '무늬가 꼭 12개 지나가게<br>거울을 옮겨 보세요', p: '이번에는 파장 500 nm인 빛이에요. 셈해 보고 거울을 끌어 맞춘 뒤 세어 보세요.',
            s: {d: 0, lam: 500}, b: {d: 0, lam: 500}, show: [], fix: ['lam'], ui: {side: 1, k: 1, hide: 1}, btn: '무늬 세기', after: {hide: 0, k: 0}, ok: m => abs(Nf(m.s) - 12) < .01,
            yes: '맞았어요. 3 μm예요', yp: '무늬 하나에 0.25 μm씩이니 12 × 0.25 = 3 μm예요. 이때 빛의 길은 6 μm, 꼭 12파장이 늘었어요.',
            no: m => `${trim(Nf(m.s))}개가 지나갔어요. 거울을 ${Nf(m.s) < 12 ? '더' : '덜'} 옮겨 보세요.`,
          },
          {
            h: '무늬 90개가 지나갔어요.<br>공기의 굴절률은 얼마일까요?', p: '10 cm 유리관의 공기를 모두 빼는 동안 600 nm 빛의 무늬를 셌어요. 진공보다 길어진 몫은 왕복 20 cm × (굴절률 − 1)이에요.',
            s: {d: 0, lam: 600}, b: {d: 0, lam: 600}, show: [], lit: [], keep: 1, fix: 1, ui: {tube: 1, done: 1}, ask: ['1.00027', '1.00054', '1.27'], ok: 0,
            yes: '맞았어요. 약 1.00027이에요', yp: '90 × 0.0006 mm = 0.054 mm가 200 mm × (굴절률 − 1)과 같아요. 0.054 ÷ 200 = 0.00027이에요. 진공과 이만큼밖에 다르지 않은데도 셀 수 있어요.',
            why: ['', '왕복을 빠뜨리고 10 cm로 나눈 값이에요.', '유리나 물의 굴절률만큼 커요. 0.054 mm를 200 mm로 다시 나눠 보세요.'],
          },
          {
            h: '간섭계를 빙 돌리면<br>무늬가 움직였을까요?', p: '옛 과학자들은 빛이 에테르라는 바람 속을 달린다고 믿었어요. 그렇다면 장치를 돌릴 때 무늬가 0.4칸 움직여야 해요. 1887년 마이컬슨과 몰리가 직접 돌려 봤어요.',
            s: {d: 0, lam: 590}, b: {d: 0, lam: 590}, show: [], lit: [], keep: 1, fix: 1, ui: {ether: 1}, after: {ans: 1}, ask: ['예상대로 0.4칸 움직였다', '거의 움직이지 않았다', '예상보다 크게 움직였다'], ok: 1,
            yes: '맞았어요. 거의 그대로였어요', yp: '움직임은 예상의 20분의 1도 안 됐어요. 빛의 빠르기는 어느 쪽으로 달려도 같다는 뜻이에요. 에테르는 필요 없어졌고, 나중에 특수 상대성 이론이 나왔어요.',
            why: ['그랬다면 에테르가 있다는 증거가 됐을 거예요. 두 사람은 몹시 실망했어요.', '', '잘 재는 장치라고 없는 것까지 재지는 않아요.'],
          },
        ],
      },
    ],
    enter(m, st) { if (st.ui && st.ui.sway && still) m.s.d = .3; },
    sway(t) { const k = t % 9.5; return k < .8 ? 0 : k < 7.4 ? .9 * (k - .8) / 6.6 : .9; },
    tick(m) {
      if (still || m.tw) { if (still && m.ui.slow) m.s.d = .3; return; }
      if (m.ui.sway) { m.s.d = mover.sway(m.t); m.dirty = true; }
      if (m.ui.slow) { m.s.d = .3 * ease((m.t - .5) / 3.2); m.dirty = true; }
    },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'd', x: G.m2 + m.s.d * G.px + 16 * G.z, y: G.by - 52 * G.z, r: 38}]; },
    pull(m, id, x) { const G = geo(m); m.set({d: clamp(round((x - G.m2 - 16 * G.z) / G.px / .05) * .05, 0, 6)}, 'd'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      room(g, w, h, m);
      if (ui.zoom) return closeup(g, w, h, m);
      if (ui.rec) return record(g, w, h, m);
      if (ui.hair) return hair(g, w, h, m);
      if (ui.foil) return foil(g, w, h, m);
      if (ui.ether) return ether(g, w, h, m);
      const G = geo(m);
      if (ui.ways) return twoWays(g, w, h, m, G);
      if (ui.tube) return gas(g, m, G);
      const X2 = optics(g, m, G, s.d, {ghost: s.d > .02, tags: !small, up: ui.k});
      side(g, m, G, Nf(s), ui.hide ? {v: '?'} : {});
      if (s.d > .02 && (ui.k || ui.slow)) { const y = G.by + (small ? 34 : 66); pen.line(g, [[G.m2, G.by + 30 * G.z], [G.m2, y]], '#8b97a2', 1.3, [3, 3]); pen.line(g, [[X2, G.by + 30 * G.z], [X2, y]], '#8b97a2', 1.3, [3, 3]); pen.chip(g, `${trim(s.d, 2)} μm`, (G.m2 + X2) / 2, y + (small ? 8 : 12), fs, {c: MOVE, W: w}); }
      for (const k of mover.knobs(m)) pen.knob(g, k.x, k.y, MOVE, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ══ 2. 중력파 ══ */
  const ARM = '#2b7f86', WAV = '#8a5a00', LEN = C.plum, TIMES = '#46596a', OUT = C.orange, OUTT = C.orangeT;
  const dL = s => M.stretch(s.L, s.h), Sh = s => M.shift(s.L, s.h, s.n);
  /* 넓은 들판에 놓인 검출기 */
  const field = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 ? A.x0 - 60 : 0, W = w - x0, hy = A.y0 + (h - A.y0) * (small ? .3 : .27), z = small ? .5 : 1, X = k => x0 + W * k, Y = k => hy + (h - hy) * k;
    pen.fade(g, 0, 0, w, hy, '#c9d6f0', '#fbe9d8');
    for (let i = 0; i < 9; i++) { const a = X(i / 8), b = (20 + 14 * sin(i * 2.3)) * z; pen.area(g, [[a - 110 * z, hy], [a, hy - b], [a + 120 * z, hy]], i % 2 ? '#c4c6de' : '#cfcde0'); }
    pen.fade(g, 0, hy, w, h - hy, '#dccfa4', '#c7b983');
    for (let i = 0; i < 46; i++) { const u = (sin(i * 12.99) * 43758.5 % 1 + 1) % 1, v = ((i * .618) % 1) ** 1.4; g.beginPath(); g.ellipse(X(u), Y(v), (6 + 26 * v) * z, (1.5 + 5 * v) * z, 0, 0, 7); g.fillStyle = i % 3 ? 'rgba(140,140,80,.3)' : 'rgba(110,130,70,.3)'; g.fill(); }
    /* 지나가는 물결: 하늘과 땅에 함께 */
    if (ui.wave) for (let i = 0; i < 7; i++) { const q = ((i / 7 + (still ? 0 : m.t * .09)) % 1), r = q * W * 1.2; g.beginPath(); g.arc(X(.92), A.y0 - 40 * z, max(1, r), 0, PI); g.strokeStyle = `rgba(110,80,190,${.42 * (1 - q)})`; g.lineWidth = (small ? 5 : 11) * (.4 + q); g.setLineDash([]); g.stroke(); }
    const wob = ui.wave && !still ? sin(m.t * 2.4) * 10 * z : 0, Q = [X(.34), Y(.72)], P1 = [X(.17) - wob * .3, Y(.09) - wob], P2 = [X(.925) + wob, Y(.3)];
    const arm = (a, b, wa, wb, n) => { const d = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d], L = (k, s2) => [mix(a[0], b[0], k) + u[0] * mix(wa, wb, k) * s2, mix(a[1], b[1], k) + u[1] * mix(wa, wb, k) * s2]; pen.area(g, [L(0, -1.3), L(1, -1.3), L(1, 1.6), L(0, 1.6)], 'rgba(120,100,60,.35)'); pen.area(g, [L(0, -1), L(1, -1), L(1, 1), L(0, 1)], '#b9c0c6'); pen.area(g, [L(0, -.2), L(1, -.2), L(1, 1), L(0, 1)], '#eef1f3'); for (let i = 1; i < n; i++) { const k = 1 - (1 - i / n) ** 1.6; pen.line(g, [L(k, -1), L(k, 1)], 'rgba(90,100,110,.35)', 1); } };
    arm(Q, P1, 11 * z, 2.4 * z, 16); arm(Q, P2, 11 * z, 4 * z, 22);
    const hut = (x, y, s2, c) => { pen.box(g, x - 26 * s2, y - 26 * s2, 52 * s2, 30 * s2, 2, c); pen.area(g, [[x - 26 * s2, y - 26 * s2], [x - 14 * s2, y - 38 * s2], [x + 38 * s2, y - 38 * s2], [x + 26 * s2, y - 26 * s2]], '#dfe7ef'); pen.area(g, [[x + 26 * s2, y - 26 * s2], [x + 38 * s2, y - 38 * s2], [x + 38 * s2, y - 8 * s2], [x + 26 * s2, y + 4 * s2]], '#8fa0b0'); };
    hut(P1[0], P1[1] + 2 * z, .42 * z, '#c8d3dd'); hut(P2[0], P2[1] + 3 * z, .62 * z, '#c8d3dd'); hut(Q[0], Q[1] + 12 * z, 1.7 * z, '#f4f7fa'); pen.box(g, Q[0] - 26 * z, Q[1] - 8 * z, 20 * z, 13 * z, 1, '#6f9cc6'); pen.box(g, Q[0] + 2 * z, Q[1] - 8 * z, 20 * z, 13 * z, 1, '#6f9cc6');
    pen.chip(g, '팔 4 km', (Q[0] + P2[0]) / 2 + 10 * z, (Q[1] + P2[1]) / 2 + (small ? 20 : 40), fs, {c: ARM, W: w}); pen.chip(g, '4 km', (Q[0] + P1[0]) / 2 + (small ? 12 : 24), (Q[1] + P1[1]) / 2 - (small ? 2 : 8), fs, {al: 'left', c: ARM, W: w});
    if (ui.wave) pen.chip(g, small ? '중력파' : '중력파(눈에 보이지 않아요)', w - (small ? 8 : 34), A.y0 + (small ? 14 : 24), small ? 13 : 15, {al: 'right', c: '#5f3da3', W: w});
    veil(g, m, h);
  };
  /* 위에서 본 두 팔: 하나가 늘 때 하나가 준다 */
  const plan = (g, m, x0, y0, W, H, e, o = {}) => {
    const {small} = m, cx = x0 + W * .3, cy = y0 + H * (o.ring ? .72 : .78), L = min(W * .6, H * .62) * (o.len ?? 1), a = L * (1 + e), b = L * (1 - e), z = small ? .5 : 1, T = still ? .2 : m.t;
    if (o.grid !== 0) { g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, small ? 7 : 12); g.clip(); const n = 9, u = min(W, H) / 7; for (let i = -n; i <= n; i++) { pen.line(g, [[cx + i * u * (1 + e), y0], [cx + i * u * (1 + e), y0 + H]], 'rgba(120,90,190,.17)', 1.4); pen.line(g, [[x0, cy + i * u * (1 - e)], [x0 + W, cy + i * u * (1 - e)]], 'rgba(120,90,190,.17)', 1.4); } g.restore(); }
    const tube = (p, q) => { pen.line(g, [p, q], '#c3ccd4', small ? 11 : 24); pen.line(g, [p, q], '#f3f6f8', small ? 8 : 18); };
    tube([cx, cy], [cx + a, cy]); tube([cx, cy], [cx, cy - b]);
    /* 팔 속을 오가는 빛 */
    const c = [200, 40, 34], k = o.rows ?? 1; for (let i = 0; i < k; i++) { const s2 = k === 1 ? 0 : (i / (k - 1) - .5) * (small ? 5 : 12); pen.line(g, [[cx, cy + s2], [cx + a, cy + s2]], css(c, k > 1 ? .55 : .85), small ? 1.1 : 1.8); pen.line(g, [[cx + s2, cy], [cx + s2, cy - b]], css(c, k > 1 ? .55 : .85), small ? 1.1 : 1.8); }
    if (!still) { const q = (T * .7) % 1, u = q < .5 ? q * 2 : 2 - q * 2; pen.dot(g, cx + a * u, cy, small ? 3 : 6, ONE); pen.dot(g, cx, cy - b * u, small ? 3 : 6, TWO); }
    pen.line(g, [[cx - 52 * z, cy], [cx, cy]], css(c, .85), small ? 1.6 : 2.6); pen.line(g, [[cx, cy], [cx, cy + 30 * z]], css(c, .6), small ? 1.6 : 2.6);
    mirror(g, cx + a, cy, 0, z * .8); mirror(g, cx, cy - b, -PI / 2, z * .8); splitter(g, cx, cy, z * .72); laser(g, cx - 104 * z * .72 - 14 * z, cy, z * .72);
    pen.box(g, cx - 13 * z, cy + 30 * z, 26 * z, 13 * z, 3, '#4a5763');
    return {cx, cy, a, b, L};
  };
  const breathe = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, e = still ? .16 : .16 * sin(m.t * 1.7), cut = W * (small ? .56 : .56);
    card(g, x0, top, W, H, small ? 7 : 12); const P = plan(g, m, x0, top, cut, H, e, {});
    /* 둥글게 놓은 물체들 */
    const cx = x0 + cut + (W - cut) * .5, cy = top + H * .46, R = min((W - cut) * .37, H * .33), p = Array.from({length: 24}, (_, i) => [cx + cos(i * TAU / 24) * R * (1 + e * 1.3), cy + sin(i * TAU / 24) * R * (1 - e * 1.3)]);
    pen.line(g, [[x0 + cut, top + 14], [x0 + cut, top + H - 14]], '#e6ebf0', 1.5);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#aab5bf'; g.lineWidth = 1.4; g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]);
    pen.line(g, [...p, p[0]], 'rgba(95,61,163,.35)', small ? 1.6 : 2.6); for (const q of p) pen.ball(g, ...q, small ? 4 : 8, '#7d57c2');
    pen.text(g, small ? '빈 곳에 띄운 공들' : '우주에 둥글게 띄워 놓은 공들', cx, top + H - (small ? 16 : 34), small ? 13 : 16, {halo: 0, c: '#5f3da3', w: 600});
    const lab = e > .03 ? '늘었어요' : e < -.03 ? '줄었어요' : ''; if (lab) { pen.chip(g, lab, P.cx + P.L * .55, P.cy + (small ? 22 : 44), small ? 13 : 16, {c: e > 0 ? CNTT : ONE, W: w}); pen.chip(g, e > 0 ? '줄었어요' : '늘었어요', P.cx + (small ? 14 : 30), P.cy - P.L * .52, small ? 13 : 16, {al: 'left', c: e > 0 ? ONE : CNTT, W: w}); }
    if (!small) pen.text(g, '아주 크게 부풀려 그렸어요', x0 + 16, top + H - 16, 13.5, {al: 'left', halo: 3, c: C.soft});
  };
  /* 크기의 사다리 */
  const ladder = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, y = top + H * (small ? .56 : .52), X = e => x0 + (small ? 22 : 54) + (W - (small ? 46 : 112)) * (3.9 - e) / 21.5, k = still ? 1 : clamp((m.t - .3) / 3.4, 0, 1), px = small ? 13 : 16;
    card(g, x0, top, W, H, small ? 7 : 12);
    const cur = mix(3.6, -17.4, ease(k)); pen.line(g, [[X(3.8), y], [X(-17.5), y]], '#d5dde3', small ? 3 : 5); pen.line(g, [[X(3.6), y], [X(cur), y]], LEN, small ? 3 : 5);
    for (let e = 3; e >= -17; e--) pen.line(g, [[X(e), y - (small ? 3 : 6)], [X(e), y + (small ? 3 : 6)]], '#97a3ae', 1.3);
    const z = small ? .5 : 1, I = {
      arm: (a, b) => { pen.line(g, [[a - 30 * z, b + 10 * z], [a + 34 * z, b + 10 * z]], '#b9c0c6', 12 * z); pen.line(g, [[a - 30 * z, b + 10 * z], [a + 34 * z, b + 10 * z]], '#eef1f3', 7 * z); pen.box(g, a - 42 * z, b - 8 * z, 24 * z, 26 * z, 2, '#8fa8c0'); },
      man: (a, b) => { pen.dot(g, a, b - 26 * z, 9 * z, '#f0c39c'); pen.box(g, a - 9 * z, b - 16 * z, 18 * z, 26 * z, 6 * z, '#5aa9dc'); pen.line(g, [[a - 5 * z, b + 10 * z], [a - 5 * z, b + 30 * z]], '#34506e', 7 * z); pen.line(g, [[a + 5 * z, b + 10 * z], [a + 5 * z, b + 30 * z]], '#34506e', 7 * z); },
      hair: (a, b) => { pen.dot(g, a, b, 24 * z, '#c39a78'); pen.dot(g, a, b, 21 * z, '#5b3d2b'); pen.dot(g, a, b, 4 * z, '#2c1c12'); },
      atom: (a, b) => { const s = g.createRadialGradient(a, b, 1, a, b, 26 * z); s.addColorStop(0, 'rgba(60,110,200,.8)'); s.addColorStop(1, 'rgba(60,110,200,.08)'); pen.dot(g, a, b, 26 * z, s); pen.dot(g, a, b, 2.4 * z, C.red); },
      prot: (a, b) => { pen.ball(g, a, b, 22 * z, '#d9574a'); pen.text(g, '+', a, b, 24 * z, {halo: 0, c: '#fff', w: 600}); },
      tiny: (a, b) => { const q = still ? 0 : sin(m.t * 3) * 3 * z; pen.span(g, a - 13 * z - q, b, a + 13 * z + q, b, LEN, small ? 2.4 : 4, small ? 5 : 9); },
    };
    [[3.6, 'arm', '팔', '4 km', 1], [.2, 'man', '사람', '약 1.7 m', 0], [-4.1, 'hair', '머리카락', '약 80 μm', 1], [-10, 'atom', '원자', '약 10⁻¹⁰ m', 0], [-14.77, 'prot', '양성자', '약 10⁻¹⁵ m', 1], [-17.4, 'tiny', '늘어난 길이', '4×10⁻¹⁸ m', 0]].forEach(([e, f, t, v, up], i) => {
      const on = cur <= e + .05, a = clamp(X(e), x0 + (small ? 27 : 60), x1 - (small ? 32 : 62)), b = y + (up ? -1 : 1) * H * (small ? .19 : .2);
      g.save(); g.globalAlpha = on ? 1 : .22; pen.line(g, [[X(e), y], [X(e), y + (up ? -1 : 1) * H * .07]], '#97a3ae', 1.4); pen.dot(g, X(e), y, small ? 4 : 7, i === 5 ? LEN : '#5a6671'); I[f](a, b);
      const ly = y + (up ? -1 : 1) * H * (small ? (up ? .36 : .33) : .34), ax = clamp(a, x0 + (small ? 34 : 60), x1 - (small ? 38 : 64)); pen.text(g, t, ax, ly - (small ? 8 : 11), px, {halo: 0, w: 600, c: i === 5 ? LEN : C.ink}); sup(g, v, ax, ly + (small ? 8 : 11), small ? 13 : 15); g.restore();
    });
    pen.text(g, small ? '한 눈금은 10분의 1' : '한 눈금마다 10분의 1로 작아져요', small ? x1 - 8 : x1 - 18, top + (small ? 12 : 22), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
  };
  /* 캔버스에 지수를 작게 올려 쓰기 */
  const sup = (g, t, x, y, px, o = {}) => {
    const p = t.split(/(⁻?[⁰¹²³⁴-⁹]+)/).filter(Boolean).map(q => (/^[⁻⁰¹²³⁴-⁹]/.test(q) ? [[...q].map(c => '0123456789−'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)]).join(''), 1] : [q, 0])), wd = p.map(([q, u]) => pen.wide(g, q, u ? px * .72 : px, o.w || 500)), all = wd.reduce((a, b) => a + b, 0);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - all : x - all / 2;
    p.forEach(([q, u], i) => { pen.text(g, q, X, y - (u ? px * .36 : 0), u ? px * .72 : px, {al: 'left', halo: 0, c: o.c || C.soft, w: o.w || 500}); X += wd[i]; });
  };
  /* 진공관 하나의 단면: 매달린 두 거울 사이를 되풀이해 오가는 빛 */
  const bounce = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, y0 = top + H * .1, th = H * (small ? .47 : .48), z = small ? .5 : 1, xa = x0 + W * .13, xb = x0 + W * .87, cy = y0 + th * .56, n = round(s.n), rows = min(n, small ? 22 : 40), mh = th * .27;
    card(g, x0, top, W, H, small ? 7 : 12, '#e9eff4');
    /* 관 */
    const t2 = g.createLinearGradient(0, y0, 0, y0 + th); t2.addColorStop(0, '#aab6c1'); t2.addColorStop(.12, '#f4f7f9'); t2.addColorStop(.88, '#eef2f5'); t2.addColorStop(1, '#9aa7b3');
    pen.box(g, x0 + (small ? 6 : 16), y0, W - (small ? 12 : 32), th, small ? 10 : 20, t2); for (let i = 1; i < 12; i++) if (i !== 1 && i !== 11) pen.line(g, [[x0 + W * i / 12, y0 + 2], [x0 + W * i / 12, y0 + th * .1]], 'rgba(90,105,120,.35)', 1.6);
    /* 빛 */
    for (let i = 0; i < rows; i++) { const y = cy + (rows === 1 ? 0 : (i / (rows - 1) - .5) * mh * 1.5), y2 = cy + (rows === 1 ? 0 : ((i + 1) / rows - .5) * mh * 1.5); pen.line(g, i % 2 ? [[xb, y], [xa, y2]] : [[xa, y], [xb, y2]], `rgba(206,44,34,${rows > 10 ? .5 : .85})`, small ? 1.1 : 1.9); }
    const q = still ? .4 : (m.t * .9) % 2, u = q < 1 ? q : 2 - q; pen.dot(g, mix(xa, xb, u), cy, small ? 4 : 7, '#fff'); pen.dot(g, mix(xa, xb, u), cy, small ? 2.6 : 5, C.red);
    /* 줄에 매단 거울 */
    for (const [x, d] of [[xa, -1], [xb, 1]]) { for (const k of [2, 12]) pen.line(g, [[x + d * k * z, y0 + 4], [x + d * k * z, cy - mh]], '#7b8894', small ? 1 : 1.6); pen.box(g, d < 0 ? x - 17 * z : x, cy - mh, 17 * z, mh * 2, 3 * z, '#a9c9e2'); pen.box(g, d < 0 ? x - 4 * z : x, cy - mh, 4 * z, mh * 2, 1, '#f4faff'); }
    pen.span(g, xa, y0 + th + (small ? 11 : 24), xb, y0 + th + (small ? 11 : 24), ARM, small ? 2 : 3, small ? 4 : 7); pen.chip(g, '거울 사이 4 km', (xa + xb) / 2, y0 + th + (small ? 11 : 24), fs, {c: ARM, W: w});
    /* 달린 길: 한반도의 길이와 견주기 */
    const D = M.travel(s.L, s.n), by = top + H * (small ? .9 : .88), bx = x0 + (small ? 10 : 24), bw = W - (small ? 20 : 48); pen.box(g, bx, by - (small ? 5 : 9), bw, small ? 10 : 18, 6, '#dbe2e8'); pen.box(g, bx, by - (small ? 5 : 9), max(4, bw * D / 1200), small ? 10 : 18, 6, C.red);
    pen.text(g, small ? `${n}번 달리면 ${num(D)} km` : `${n}번 달리면 모두 ${num(D)} km`, bx, by - (small ? 17 : 30), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: C.red});
    if (!small) pen.text(g, '빛은 진공관 속을 달려요', bx + bw, by - 30, 15, {al: 'right', halo: 0, c: C.soft});
  };
  /* 두 블랙홀과 두 검출기의 기록 */
  const signal = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, sw = W * (small ? .36 : .35), T = 8, u = still ? T : m.t % (T + 2.4), t = -.2 + .24 * clamp(u / T, 0, 1);
    /* 우주 */
    g.save(); g.beginPath(); g.roundRect(x0, top, sw, H, small ? 8 : 14); g.clip(); pen.fade(g, x0, top, sw, H, '#1b2247', '#2c3466'); for (let i = 0; i < 50; i++) pen.dot(g, x0 + sw * ((i * .618) % 1), top + H * ((i * .377) % 1), i % 5 ? .8 : 1.6, 'rgba(255,255,255,.6)');
    const cx = x0 + sw / 2, cy = top + H * .47, tau = max(0, M.tEnd - t), sep = t < 0 ? (tau / (.2 + M.tEnd)) ** .25 : 0, R = min(sw * .3, H * .27), ph = M.turn(tau);
    for (let i = 1; i < 6; i++) { const r = R * (.7 + i * .55) + (still ? 0 : (m.t * 30) % (R * .55)); g.beginPath(); g.ellipse(cx, cy, r, r * .5, 0, 0, 7); g.strokeStyle = `rgba(170,150,240,${.3 - i * .045})`; g.lineWidth = small ? 1.6 : 3; g.setLineDash([]); g.stroke(); }
    const hole = (x, y, r) => { const s = g.createRadialGradient(x, y, r * .8, x, y, r * 1.7); s.addColorStop(0, 'rgba(255,200,120,.9)'); s.addColorStop(1, 'rgba(255,160,80,0)'); pen.dot(g, x, y, r * 1.7, s); pen.dot(g, x, y, r, '#05070f'); };
    const r0 = small ? 9 : 19; if (sep > .02) { hole(cx + cos(ph) * R * sep, cy + sin(ph) * R * sep * .5, r0); hole(cx - cos(ph) * R * sep, cy - sin(ph) * R * sep * .5, r0 * .9); } else hole(cx, cy, r0 * 1.4);
    pen.text(g, small ? '두 블랙홀' : '합쳐지는 두 블랙홀', cx, top + H - (small ? 14 : 34), small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); g.restore();
    /* 기록 두 줄 */
    const X0 = x0 + sw + (small ? 6 : 16), ww = x1 - X0, hh = (H - (small ? 5 : 14)) / 2, X = v => X0 + (small ? 8 : 20) + (ww - (small ? 16 : 40)) * (v + .2) / .25;
    [[small ? '리빙스턴' : '리빙스턴에서 잰 떨림', C.blue, 0], [small ? '핸퍼드: 7 ms 뒤' : '약 3000 km 떨어진 핸퍼드, 7 ms 뒤', '#c2502f', .007]].forEach(([n, c, d], i) => {
      const y = top + i * (hh + (small ? 5 : 14)), my = y + hh * .57, a = hh * .33; card(g, X0, y, ww, hh, small ? 7 : 12); pen.line(g, [[X(-.2), my], [X(.05), my]], '#d5dde3', 1.3);
      const e = min(t + (t >= .039 ? .011 : 0), .05), p = []; for (let v = -.2; v <= e; v += small ? .0009 : .0005) p.push([X(v), my - M.chirp(v - d) * a]); if (p.length > 1) pen.line(g, p, c, small ? 1.4 : 2.4);
      pen.text(g, n, X0 + (small ? 7 : 18), y + (small ? 11 : 20), small ? 13 : 15, {al: 'left', halo: 3, c, w: 600});
      if (i && !small) { pen.span(g, X(-.05), y + hh - 14, X(.05), y + hh - 14, C.soft, 2, 5); pen.chip(g, '0.1초', X(0), y + hh - 14, 13, {c: C.soft}); }
    });
    if (still || t > .008) { const x = X(0), x2 = X(.007); for (const [v, c] of [[x, C.blue], [x2, '#c2502f']]) pen.line(g, [[v, top + hh * .2], [v, top + H - (small ? 8 : 26)]], c, small ? 1 : 1.6, [4, 4]); }
  };
  /* 두 검출기의 자리: 트럭이 지나가는 곳과 조용한 곳 */
  const twoSites = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, hh = (H - (small ? 5 : 14)) / 2, z = small ? .5 : 1, cw = W * (small ? .4 : .4), rnd = i => (sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
    [['검출기 1', 1], ['검출기 2', 0]].forEach(([n, truck], i) => {
      const y = top + i * (hh + (small ? 5 : 14)), gy = y + hh * .76; card(g, x0, y, W, hh, small ? 7 : 12);
      g.save(); g.beginPath(); g.roundRect(x0, y, cw, hh, small ? 7 : 12); g.clip(); pen.fade(g, x0, y, cw, hh, '#dbe6f4', '#f5efe2'); pen.box(g, x0, gy, cw, hh, 0, '#d3c594');
      pen.box(g, x0 + cw * .1, gy - 16 * z, cw * .56, 10 * z, 2, '#e9edf0'); pen.box(g, x0 + cw * .06, gy - 44 * z, 46 * z, 44 * z, 3, '#f7fafc'); pen.box(g, x0 + cw * .06 - 3 * z, gy - 50 * z, 52 * z, 8 * z, 2, '#8fa8c0'); pen.box(g, x0 + cw * .64, gy - 26 * z, 22 * z, 26 * z, 2, '#c8d3dd');
      if (truck) { const x = x0 + cw * .8 + (still ? 0 : sin(m.t * 1.1) * 8 * z), b = still ? 0 : sin(m.t * 26) * z; pen.box(g, x - 26 * z, gy - 34 * z + b, 40 * z, 27 * z, 2, '#d9574a'); pen.box(g, x + 14 * z, gy - 26 * z + b, 17 * z, 19 * z, 3, '#3f6fa8'); for (const q of [-16, 4, 22]) pen.dot(g, x + q * z, gy - 5 * z, 6 * z, '#2b3640'); }
      g.restore();
      const X0 = x0 + cw + (small ? 8 : 24), X1 = x1 - (small ? 8 : 24), my = y + hh * .56, N = ui.ans ? 480 : 170, p = Array.from({length: N + 1}, (_, k) => { const v = k / N * .25 - .2, noise = truck ? sin(k * 1.9 + (still ? 0 : m.t * 9)) * .8 * (.6 + .4 * rnd(k)) : (rnd(k) - .5) * .12, wave = ui.ans ? M.chirp(v - i * .007) : 0; return [mix(X0, X1, k / N), my - (ui.ans ? wave : noise) * hh * .3]; });
      pen.line(g, [[X0, my], [X1, my]], '#d5dde3', 1.2); pen.line(g, p, ui.ans ? C.green : truck ? C.red : C.blue, small ? 1.6 : 2.6);
      pen.text(g, `${n}: ${ui.ans ? '같은 떨림' : truck ? '크게 떨림' : '조용함'}`, X0, y + (small ? 12 : 24), small ? 13 : 16, {al: 'left', halo: 3, w: 600, c: ui.ans ? C.green : truck ? C.red : C.blue});
    });
  };
  /* 바꿔 보기: 위에서 본 두 팔과 양성자에 견준 길이 */
  const compare = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), W = x1 - x0, cut = W * (small ? .56 : .58), e = (still ? 1 : sin(m.t * 1.7)) * clamp(.018 * s.h, .006, .1);
    card(g, x0, top, cut, H, small ? 7 : 12); const P = plan(g, m, x0, top, cut, H, e, {len: .5 + .5 * s.L / 10, rows: max(1, round(1 + 3 * log10(max(1, s.n)) / 2.48))});
    pen.chip(g, `팔 ${num(s.L)} km`, P.cx + P.L * .55, P.cy + (small ? 22 : 46), fs, {c: ARM, W: w}); if (!small) pen.text(g, '아주 크게 부풀려 그렸어요', x0 + 16, top + H - 16, 13.5, {al: 'left', halo: 3, c: C.soft});
    const X0 = x0 + cut + (small ? 6 : 16), ww = x1 - X0, R = min(ww * .33, H * .24), cx = X0 + ww / 2, cy = top + R + (small ? 30 : 58), v = dL(s), q = M.PROTON / v;
    card(g, X0, top, ww, H, small ? 7 : 12); pen.text(g, small ? '양성자 하나' : '양성자 하나를 이만큼 크게 보면', cx, top + (small ? 13 : 26), small ? 13 : 15, {halo: 0, w: 600});
    pen.ball(g, cx, cy, R, '#e08a80'); pen.text(g, '+', cx, cy, R * .7, {halo: 0, c: 'rgba(255,255,255,.75)', w: 600});
    if (ui.hide) { pen.text(g, '?', cx, top + H - (small ? 40 : 76), small ? 24 : 40, {halo: 0, c: '#8fa5bb', w: 600}); return; }
    const th = max(.6, 2 * R / q); pen.box(g, cx + R * .45, cy - R * 1.12, th, R * 2.24, 0, LEN); pen.arrow(g, cx + R * .45 + (small ? 22 : 40), cy + R * 1.2, cx + R * .45 + 2, cy + R * 1.02, LEN, small ? 2 : 3);
    pen.text(g, small ? `지름의 ${num(q)}분의 1` : `지름의 약 ${num(q)}분의 1`, cx, top + H - (small ? 34 : 66), small ? 13.5 : 19, {halo: 0, w: 600, c: LEN}); pen.text(g, small ? '두 팔의 차이' : '두 팔의 길이 차이', cx, top + H - (small ? 15 : 34), small ? 13 : 16, {halo: 0, c: C.soft});
  };

  const wave = {
    k: '중력파', nick: '중력파 재기', s: {L: 4, h: 1, n: 300}, b: {L: 4, h: 1, n: 300}, act: 'L', cols: '1.1fr 1.15fr 1.3fr',
    n: {
      L: {i: 1, at: [0, 0], n: '팔의 길이', u: 'km', min: 1, max: 10, step: 1, x0: 0, c: ARM},
      h: {i: 1, at: [0, 1], n: '중력파의 세기', u: '×10⁻²¹', d: 1, min: .5, max: 5, step: .5, x0: 0, c: WAV},
      D: {at: [1, 0], n: '두 팔의 길이 차', u: '×10⁻¹⁸ m', d: 1, fmt: v => trim(v), c: LEN, f: dL, lo: () => 0, e: s => `${tint(ARM, window.innerWidth < 700 ? num(s.L) + ' km' : num(s.L * 1000) + ' m')} × ${tint(WAV, trim(s.h) + ' × 10⁻²¹')}`},
      n: {i: 1, at: [1, 1], n: '팔 속을 달린 횟수', u: '번', min: 1, max: 300, step: 1, x0: 0, c: TIMES},
      S: {at: [2, .5], n: '빛이 어긋난 정도', u: '×10⁻⁹ 파장', d: 2, fmt: v => trim(v, 2), c: OUT, t: OUTT, f: Sh, lo: () => 0, e: s => `${tint(TIMES, num(s.n))} × ${tint(LEN, trim(dL(s)) + ' × 10⁻¹⁸ m')} ÷ 1064 nm`},
    },
    l: [['L', 'D', '길수록 크게 달라져요'], ['h', 'D'], ['D', 'S', '여러 번 달려 모아요'], ['n', 'S']],
    steps: [
      {
        k: '예상', h: '중력파가 지나갈 때<br>4 km 팔은 얼마나 달라질까요?', p: '약 13억 년 전 두 블랙홀이 합쳐지며 공간을 흔들었어요. 그 떨림이 2015년 9월 지구를 지나갔어요. 미국의 LIGO는 팔이 4 km인 거대한 간섭계예요.',
        show: [], fix: 1, ui: {field: 1, wave: 1}, ask: ['머리카락 굵기만큼', '원자 하나만큼', '양성자보다도 작게'],
        a: {h: '양성자 지름의<br>약 400분의 1이에요', show: ['D'], ui: {ladder: 1}, p: ['그보다 훨씬 작아요. 머리카락에서 0을 열세 개쯤 더 떼어 내야 해요. 그런데도 재어 냈어요.', '원자보다도 약 2500만 배 작아요. 그런데도 재어 냈어요.', '맞아요. 양성자 지름을 400칸으로 나눈 한 칸쯤이에요. 그런데도 재어 냈어요.']},
        go: '어떻게 쟀을까요?',
      },
      {
        k: '늘고 줄기', h: '한쪽 팔이 늘 때<br>다른 팔은 줄어요', p: '중력파가 지나가면 한쪽으로 늘어난 만큼 그 직각 쪽은 줄어요. 그래서 팔 두 개를 직각으로 놓고 빛을 보내 견줘요. 두 길이 달라지면 돌아온 두 빛이 어긋나요.',
        show: ['D'], lit: ['D'], fix: 1, ui: {breathe: 1},
      },
      {
        k: '긴 팔', h: '팔이 길수록<br>더 많이 달라져요', p: '중력파의 세기는 길이가 얼마의 비율로 달라지는지예요. 10⁻²¹이면 1 m는 10⁻²¹ m, 4000 m는 4 × 10⁻¹⁸ m가 달라져요. 그래서 팔을 4 km나 되게 지었어요.',
        s: {L: 4, h: 1, n: 1}, b: {L: 1, h: 1, n: 1}, show: ['D'], lit: ['L', 'h', 'D'], fix: 1, ui: {comp: 1},
      },
      {
        k: '여러 번', h: '빛을 300번쯤 오가게 해<br>길을 1200 km로 늘려요', p: '팔 양 끝의 거울 사이를 빛이 되풀이해 달리게 하면 조금씩 어긋난 것이 차곡차곡 쌓여요. 팔을 300배로 늘린 것과 같아요. 거울은 땅의 떨림을 피해 가는 줄에 매달았어요.',
        s: {L: 4, h: 1, n: 300}, b: {L: 4, h: 1, n: 1}, act: 'n', lit: ['D', 'n', 'S'], fix: 1, ui: {bounce: 1, run: 1, nt: 1},
      },
      {
        k: '첫 신호', h: '두 곳에서 똑같은<br>떨림이 잡혔어요', p: '2015년 9월 14일, 0.2초 동안 점점 빨라지다 뚝 그친 떨림이에요. 두 블랙홀이 돌며 다가가다 하나가 되는 모습 그대로예요. 물결은 가장 간단한 식으로 셈해 그렸어요.',
        s: {L: 4, h: 1, n: 300}, lit: ['S'], fix: 1, ui: {signal: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `두 팔의 길이가<br>양성자의 ${num(M.PROTON / dL(s))}분의 1만큼 달라요`, p: '팔의 길이와 중력파의 세기를 바꿔 보세요. 멀리서 온 중력파일수록 약해요. <b>길이의 차 = 세기 × 팔의 길이</b>',
        s: {L: 8, h: 1, n: 300}, b: {L: 4, h: 1, n: 300}, ui: {comp: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '팔이 10 km인 검출기라면<br>길이가 얼마나 달라질까요?', p: '유럽에서는 팔이 10 km인 검출기도 계획하고 있어요. 세기 10⁻²¹인 중력파가 지나갈 때를 셈해 보세요.',
            s: {L: 10, h: 1, n: 300}, b: {L: 10, h: 1, n: 300}, show: [], fix: 1, ui: {comp: 1, hide: 1}, after: {hide: 0}, ask: ['10⁻²¹ m', '10⁻²⁰ m', '10⁻¹⁷ m'], ok: 2,
            yes: '맞았어요. 10⁻¹⁷ m예요', yp: '10 km는 10⁴ m이니 10⁴ × 10⁻²¹ = 10⁻¹⁷ m예요. 4 km 팔일 때의 2.5배예요. 그래도 양성자 지름의 170분의 1이에요.',
            why: ['1 m가 달라지는 길이예요. 팔은 몇 m일까요?', '10 km를 10 m로 셈한 값이에요. 1 km는 1000 m예요.', ''],
          },
          {
            h: '세기가 절반인 중력파를<br>똑같이 재려면 팔을 늘리세요', p: '4 km 팔로 세기 1.0짜리를 잴 때는 1.13(×10⁻⁹ 파장)만큼 어긋났어요. 이번 중력파는 세기가 0.5예요. 빛이 달린 횟수는 그대로예요.',
            s: {L: 4, h: .5, n: 300}, b: {L: 4, h: .5, n: 300}, show: [], fix: ['h', 'n'], ui: {comp: 1, hide: 1}, btn: '재어 보기', after: {hide: 0}, ok: m => m.s.L === 8,
            yes: '맞았어요. 8 km예요', yp: '8000 m × 0.5 × 10⁻²¹ = 4 × 10⁻¹⁸ m로 처음과 같아요. 세기가 절반이면 팔이 2배여야 해요. 세기는 거리에 반비례하니, 2배 먼 곳의 일도 잴 수 있다는 뜻이에요.',
            no: m => `${trim(Sh(m.s), 2)}만큼 어긋났어요. 팔을 ${m.s.L < 8 ? '더 늘려' : '조금 줄여'} 보세요.`,
          },
          {
            h: '검출기를 왜 멀리 떨어진<br>두 곳에 지었을까요?', p: '한 검출기 곁으로 트럭이 지나가자 기록이 크게 떨렸어요. 3000 km 떨어진 다른 검출기는 조용했어요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {sites: 1}, after: {ans: 1}, ask: ['가짜 떨림을 가려내려고', '빛을 두 배로 밝게 하려고', '팔 두 개를 나눠 놓으려고'], ok: 0,
            yes: '맞았어요. 둘을 견줘요', yp: '트럭이나 땅의 떨림은 한 곳에서만 잡혀요. 두 곳에서 거의 동시에 똑같은 떨림이 잡혀야 우주에서 온 것이에요. 도착한 시간의 차로 어느 쪽에서 왔는지도 짐작해요.',
            why: ['', '두 곳의 빛을 합치지는 않아요. 두 기록을 나란히 놓고 무엇을 견줄 수 있을까요?', '검출기마다 팔이 두 개씩 있어요.'],
          },
        ],
      },
    ],
    enter(m, st) { if (st.ui && st.ui.run) m.s.n = still ? 300 : 1; },
    tick(m) { if (m.ui.run && !still) { m.tw = null; const k = clamp((m.t - .8) / 5, 0, 1); m.s.n = max(1, round(300 ** ease(k))); m.dirty = true; } },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.field) return field(g, w, h, m);
      room(g, w, h, m);
      if (ui.ladder) return ladder(g, w, h, m);
      if (ui.breathe) return breathe(g, w, h, m);
      if (ui.bounce) return bounce(g, w, h, m);
      if (ui.signal) return signal(g, w, h, m);
      if (ui.sites) return twoSites(g, w, h, m);
      compare(g, w, h, m);
    },
  };
  Flow.add('G3-04', {parts: [mover, wave]});
})();
