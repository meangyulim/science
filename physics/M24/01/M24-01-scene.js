/* M24-01 열기관의 순환 과정: ① 4행정 엔진과 압력–부피 고리 ② 뉴커먼 기관부터 가스 복합 화력까지. 엔진은 아주 느리게 돌려 보여 준다. 계산은 M24-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M24_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const HOT = C.orange, HOTT = C.orangeT, LOST = C.plum, WORK = C.blue, GOOD = C.green, RATIO = '#7b5a2e', PRESS = C.red, GREY = '#76838f';
  const J = v => `${num(v)} J`, pct = v => `${trim(v * 100, 1)}%`;
  const at = (g, x, y, s, f, a = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(70,50,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const mixc = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h);
  };
  const flame = (g, x, y, s, t) => { for (const [d, k, c] of [[0, 1, '#f0702c'], [-.32, .7, '#f58f33'], [.34, .74, '#f58f33'], [0, .58, '#ffd45c']]) { const h = s * k * (still ? 1 : 1 + sin(t * 9 + d * 9 + k * 5) * .12), X = x + d * s, r = s * .26 * k; g.beginPath(); g.moveTo(X, y - h); g.bezierCurveTo(X + r * 1.6, y - h * .45, X + r * 1.3, y, X, y); g.bezierCurveTo(X - r * 1.3, y, X - r * 1.6, y - h * .45, X, y - h); g.fillStyle = c; g.fill(); } };

  /* ══ 1. 자동차 엔진 ══ */
  const NAME = ['흡입', '압축', '폭발', '배기'], DOES = ['공기와 연료를 들이마셔요', '꽉 눌러요', '불꽃에 터지며 밀어내요', '탄 기체를 내보내요'], DO2 = ['들이마셔요', '꽉 눌러요', '밀어내요', '내보내요'], KC = ['#3f79c0', '#7b5a2e', C.orangeT, C.plum];
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, top = A.y0 + (small ? 0 : 4), yb = h - (small ? 6 : 16), H = yb - top;
    const ew = small ? 124 : min(W * .36, 300), S = H * .26, B = H * (small ? .34 : .33), ex = x0 + ew * .5, hy = top + H * .2, gx = x0 + ew + (small ? 6 : 22);
    return {x0, x1, W, top, yb, H, ew, S, B, ex, hy, gx, gw: x1 - gx, cy: hy + H * .052 + S + H * .236};
  };
  /* 지금의 자리: 0 ~ 4.8. 멈춘 화면에서는 밀어내는 때 */
  const pos = (m, v = .72) => (still ? 2.75 : (m.ui.at ?? m.t * v) % M.TURN);
  const engine = (g, w, h, m, q) => {
    const {small, s} = m, G = geo(m), {top, yb, H, S, B, ex, hy, cy, x0, ew} = G, p = M.at(s.Q, s.r, q), k = small ? .5 : 1, a = p.a, wall = small ? 4 : 8;
    const clear = S / (s.r - 1), py = hy + clear + S * (1 - cos(a)) / 2, ph = H * .11, pin = py + ph * .6, cr = S / 2, cx = ex + sin(a) * cr, cyy = cy - cos(a) * cr;
    /* 바퀴와 크랭크실 */
    const R = min(ew * .47, H * .21); pen.dot(g, ex, cy, R, '#b9c3cc'); pen.dot(g, ex, cy, R * .86, '#e3e8ed'); for (let i = 0; i < 6; i++) pen.line(g, [[ex + cos(a + i * PI / 3) * R * .84, cy + sin(a + i * PI / 3) * R * .84], [ex, cy]], '#cfd7de', small ? 3 : 6); ring(g, ex, cy, R * .93, '#93a0ab', small ? 2 : 3);
    pen.dot(g, ex + sin(a) * R * .72, cy - cos(a) * R * .72, small ? 2.6 : 5, PRESS);
    /* 관: 왼쪽 들이마시는 관, 오른쪽 내보내는 관 */
    const vy = hy - H * .02, pw = small ? 11 : 22, L = ex - B * .27, Q = ex + B * .27, inl = p.k === 0, out = p.seg === 'open' || p.seg === 'out';
    for (const [X, z, c, on] of [[L, -1, '#a9cbea', inl], [Q, 1, '#cbb0cf', out]]) {
      const P = [[X, vy], [X, hy - H * .09], [X + z * B * .3, hy - H * .13], [ex + z * ew * .49, hy - H * .13]]; pen.line(g, P, '#8f9ca8', pw + (small ? 4 : 7)); pen.line(g, P, on ? c : '#eef1f4', pw);
      if (on && !still) for (let i = 0; i < 4; i++) { const u = (i / 4 + m.t * .9) % 1, v = (z < 0 ? 1 - u : u) * 3, j = min(2, floor(v)), f = v - j; pen.dot(g, mix(P[j][0], P[j + 1][0], f), mix(P[j][1], P[j + 1][1], f), small ? 2 : 4, z < 0 ? '#3f79c0' : '#8c4a86'); }
    }
    /* 실린더 */
    const yB = hy + clear + S + ph + (small ? 3 : 8); pen.box(g, ex - B / 2 - wall * 2.6, hy - wall, B + wall * 5.2, yB - hy + wall, small ? 4 : 8, '#8b98a5'); for (const z of [-1, 1]) pen.box(g, ex + z * (B / 2 + wall * 1.5) - wall * .55, hy + wall, wall * 1.1, yB - hy - wall * 3, 3, '#9fd0ee');
    const heat = clamp((p.P * p.V - .5) / 3.2, 0, 1), cold = [205, 224, 243], hot = [255, 150, 60], old = [214, 190, 214];
    const gas = p.k === 3 ? mixc(hot, old, p.seg === 'open' ? (q - 3.4) / .4 : 1) : mixc(cold, hot, heat);
    pen.box(g, ex - B / 2, hy, B, yB - hy, 2, '#f3f6f8'); g.fillStyle = gas; g.fillRect(ex - B / 2, hy, B, py - hy);
    if (p.seg === 'burn' || p.seg === 'push' && q < 2.75) { const u = clamp((q - 2) / .5, 0, 1), f = g.createRadialGradient(ex, hy, 1, ex, hy, B * .75 * (.3 + u)); f.addColorStop(0, 'rgba(255,250,205,.98)'); f.addColorStop(.5, 'rgba(255,196,70,.75)'); f.addColorStop(1, 'rgba(255,140,50,0)'); g.save(); g.beginPath(); g.rect(ex - B / 2, hy, B, py - hy); g.clip(); g.fillStyle = f; g.globalAlpha = q < 2.4 ? 1 : (2.75 - q) / .35; g.fillRect(ex - B / 2, hy, B, py - hy); g.restore(); }
    const n = p.k === 0 ? round(20 * (py - hy) / (clear + S)) : p.k === 3 ? round(20 * (py - hy) / (clear + S)) : 20, mc = p.k === 3 ? '#8c4a86' : p.k === 2 ? '#d9481c' : '#3f79c0', v = p.k === 2 ? 5 : 2, mr = small ? 2 : 4;
    for (let i = 0; i < n; i++) { const t = still ? 0 : m.t * v; pen.dot(g, ex + sin(rnd(i, 1) * 20 + t * (1 + rnd(i, 3))) * (B / 2 - mr * 1.6), hy + mr + (sin(rnd(i, 2) * 20 + t * (1 + rnd(i, 4))) * .5 + .5) * max(0, py - hy - mr * 2), mr, mc); }
    /* 밸브와 점화 플러그 */
    for (const [X, on] of [[L, inl], [Q, out]]) { const d = on ? (small ? 5 : 10) : 0; pen.line(g, [[X, hy - H * .1], [X, hy + d]], '#55636f', small ? 2 : 3.4); pen.area(g, [[X - B * .17, hy + d + (small ? 2 : 4)], [X + B * .17, hy + d + (small ? 2 : 4)], [X + B * .05, hy + d - (small ? 3 : 7)], [X - B * .05, hy + d - (small ? 3 : 7)]], '#55636f'); }
    pen.box(g, ex - (small ? 3 : 6), hy - H * .1, small ? 6 : 12, H * .075, 2, '#fff'); pen.box(g, ex - (small ? 4 : 8), hy - H * .035, small ? 8 : 16, H * .03, 2, '#6b7885'); pen.line(g, [[ex, hy - 2], [ex, hy + (small ? 3 : 6)]], '#55636f', small ? 1.6 : 3);
    if (p.seg === 'burn') for (let i = 0; i < 8; i++) { const A = i * PI / 4, r = (small ? 7 : 14) * (1 + rnd(i, floor(m.t * 20)) * .6); pen.line(g, [[ex, hy + (small ? 4 : 8)], [ex + cos(A) * r, hy + (small ? 4 : 8) + sin(A) * r]], '#fff6b0', small ? 1.4 : 2.6); }
    /* 피스톤 · 막대 · 크랭크 */
    pen.box(g, ex - B / 2 + 1, py, B - 2, ph, small ? 3 : 6, '#5d6a76'); for (const u of [.16, .32]) pen.box(g, ex - B / 2 + 1, py + ph * u, B - 2, max(1, ph * .06), 0, '#aab5bf');
    pen.dot(g, ex, cy, cr * 1.05, 'rgba(85,99,111,.25)'); pen.line(g, [[ex, cy], [cx, cyy]], '#4f5c69', small ? 8 : 17); pen.line(g, [[ex, cy], [ex - sin(a) * cr * .8, cy + cos(a) * cr * .8]], '#4f5c69', small ? 12 : 26);
    pen.line(g, [[ex, pin], [cx, cyy]], '#8b98a5', small ? 6 : 13); pen.line(g, [[ex, pin], [cx, cyy]], '#dfe5ea', small ? 2 : 4); for (const [X, Y] of [[ex, pin], [cx, cyy], [ex, cy]]) { pen.dot(g, X, Y, small ? 4 : 8, '#36424e'); pen.dot(g, X, Y, small ? 1.8 : 3.6, '#dfe5ea'); }
    if (p.seg === 'push' && !small) for (const u of [-.25, .25]) pen.arrow(g, ex + u * B, py - min(34, (py - hy) * .7) - 2, ex + u * B, py - 2, WORK, 6);
    return {G, p, py, hy};
  };
  /* 카드 속의 작은 실린더 */
  const mini = (g, cx, y, h, i, u, live, t) => {
    const B = h * .56, w = max(1.6, h * .05), top = y + h * .16, ph = h * .15, py = top + h * .1 + u * h * .5, z = B * .25;
    pen.box(g, cx - B / 2 - w, top - w, B + w * 2, h * .84 + w, w, '#8b98a5'); pen.box(g, cx - B / 2, top, B, h * .84 - w * .4, 0, '#f3f6f8'); g.fillStyle = ['#cfe0f3', '#b7d2ee', '#ffb063', '#d9c2da'][i]; g.fillRect(cx - B / 2, top, B, py - top);
    if (i === 2) { const f = g.createRadialGradient(cx, top, 1, cx, top, B * .6); f.addColorStop(0, '#fff6c2'); f.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = f; g.fillRect(cx - B / 2, top, B, py - top); }
    for (const [X, on, c] of [[cx - z, i === 0, KC[0]], [cx + z, i === 3, KC[3]]]) { const d = on ? h * .06 : 0; pen.line(g, [[X, y], [X, top + d]], '#55636f', max(1.2, h * .025)); pen.box(g, X - B * .15, top + d - 1, B * .3, max(2, h * .035), 0, '#55636f'); if (on && h > 40) pen.arrow(g, X + z * 1.1 * (i ? 1 : -1) * .9, i ? top - 2 : y - h * .02, X + z * .99 * (i ? 1 : -1), i ? y - h * .02 : top - 2, c, h * .045); }
    pen.box(g, cx - B / 2, py, B, ph, 1, '#5d6a76'); pen.line(g, [[cx, py + ph], [cx, y + h - w * .4]], '#8b98a5', h * .07);
    if (h > 40) { const X = cx - B / 2 - h * .24, d = i % 2 ? -1 : 1, m = top + h * .4, L = h * (i === 2 ? .3 : .2); pen.arrow(g, X, m - d * L, X, m + d * L, i === 2 ? HOTT : live ? KC[i] : '#b4bec8', h * (i === 2 ? .09 : .045)); }
  };
  /* 네 행정의 이름표. mode 1 은 카드 넷, 0 은 한 줄 */
  const strokes = (g, m, x, y, w2, h2, k, mode, o = {}) => {
    const {small} = m, px = small ? 13 : 16;
    if (!mode) { const gap = small ? 4 : 8, bw = (w2 - gap * 3) / 4; NAME.forEach((n, i) => { pen.box(g, x + i * (bw + gap), y, bw, h2, h2 * .3, i === k ? KC[i] : 'rgba(255,255,255,.85)'); pen.text(g, n, x + i * (bw + gap) + bw / 2, y + h2 / 2 + .5, px, {halo: 0, w: 600, c: i === k ? '#fff' : C.soft}); }); return; }
    const gap = small ? 6 : 16, bw = (w2 - gap) / 2, bh = (h2 - gap) / 2;
    NAME.forEach((n, i) => {
      const X = x + i % 2 * (bw + gap), Y = y + floor(i / 2) * (bh + gap), on = i === k; card(g, X, Y, bw, bh, small ? 8 : 14, on ? '#fff' : 'rgba(255,255,255,.72)');
      if (on) { g.beginPath(); g.roundRect(X + 1, Y + 1, bw - 2, bh - 2, small ? 7 : 13); g.strokeStyle = KC[i]; g.lineWidth = small ? 2.4 : 4; g.stroke(); }
      pen.dot(g, X + (small ? 15 : 30), Y + (small ? 17 : 34), small ? 9 : 17, KC[i]); pen.text(g, i + 1, X + (small ? 15 : 30), Y + (small ? 17.5 : 35), small ? 13 : 18, {halo: 0, c: '#fff', w: 600});
      pen.text(g, n, X + (small ? 29 : 58), Y + (small ? 17.5 : 35), small ? 14 : 22, {al: 'left', halo: 0, w: 600, c: KC[i]});
      const live = i === k, mh = small ? min(50, bh - 34) : bh - 78; mini(g, X + bw - (small ? 21 : 52), Y + (small ? 8 : 20), mh, i, live && o.a != null ? (1 - cos(o.a)) / 2 : [.6, .3, .35, .5][i], live);
      const d = o.who ? (i === 2 ? (small ? '여기서만 힘' : '여기서만 힘을 내요') : small ? '기세로 돌아요' : '바퀴의 기세로 돌아요') : small ? DO2[i] : DOES[i]; pen.text(g, d, X + (small ? 8 : 18), Y + bh - (small ? 17 : 34), small ? 13 : 17, {al: 'left', halo: 0, c: o.who && i === 2 ? HOTT : C.ink, w: o.who && i === 2 ? 600 : 500});
    });
  };
  /* 압력–부피 그래프의 판 */
  const plate = (g, m, x, y, w2, h2, o = {}) => {
    const {small} = m, px = small ? 13 : 15; card(g, x, y, w2, h2, small ? 8 : 12);
    const l = x + (small ? 28 : 52), r = x + w2 - (small ? 10 : 22), t = y + (small ? 25 : 46), b = y + h2 - (small ? 20 : 40), X = v => mix(l, r, v / .62), Y = p => mix(b, t, p / 80);
    if (!o.bare) for (const p of [20, 40, 60, 80]) { pen.line(g, [[l, Y(p)], [r, Y(p)]], '#edf0f3', 1.3); pen.text(g, p, l - (small ? 5 : 9), Y(p), px, {al: 'right', halo: 0, c: C.soft}); }
    if (!o.bare) for (const v of [.2, .4]) pen.text(g, trim(v, 1), X(v), b + (small ? 10 : 15), px, {halo: 0, c: C.soft});
    pen.text(g, o.title || (small ? '압력(기압)' : '압력 (기압)'), x + (small ? 8 : 16), y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: o.title ? C.ink : PRESS});
    pen.text(g, small ? '부피(L)' : '부피 (L)', r + (small ? 4 : 8), b + (small ? 10 : o.bare ? 18 : 15), px, {al: 'right', halo: 0, w: 600, c: GOOD});
    if (o.title) pen.text(g, '압력', l + (small ? 6 : 10), t + (small ? 4 : 0), px, {al: 'left', halo: 0, w: 600, c: PRESS});
    pen.line(g, [[l, t - 6], [l, b], [r + 4, b]], '#8b97a2', 1.8);
    return {X, Y, l, r, t, b};
  };
  const curve = (Q, r, a, z, n = 30) => Array.from({length: n + 1}, (_, i) => { const p = M.at(Q, r, a + (z - a) * i / n * .999999); return [p.V, p.P]; });
  const loopOn = (g, m, K, s, o = {}) => {
    const {small} = m, L = M.loop(s.Q, s.r).map(p => [K.X(p[0]), K.Y(p[1])]), W = small ? 2.4 : 4;
    if (o.ghost) { pen.line(g, [...L, L[0]], '#a9b4be', small ? 1.8 : 2.6); return; }
    if (o.fill) pen.area(g, L, 'rgba(35,96,196,.24)');
    if (o.q == null) { pen.line(g, [...L, L[0]], WORK, W); return; }
    pen.line(g, [...L, L[0]], 'rgba(35,96,196,.25)', W);
    const q = o.q, parts = [[0, 1, KC[0]], [1, 2, KC[1]], [2, 2.4, HOT], [2.4, 3.4, HOTT], [3.4, 3.8, LOST], [3.8, 4.8, LOST]];
    for (const [a, z, c] of parts) if (q > a) pen.line(g, curve(s.Q, s.r, a, min(q, z)).map(p => [K.X(p[0]), K.Y(p[1]) + (a === 0 ? (small ? 1 : 2) : a === 3.8 ? -(small ? 1 : 2) : 0)]), c, W);
    const p = M.at(s.Q, s.r, q); pen.dot(g, K.X(p.V), K.Y(p.P), small ? 6 : 10, '#fff'); pen.dot(g, K.X(p.V), K.Y(p.P), small ? 4.4 : 7.4, KC[p.k]);
  };
  const shop = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbece2', '#fffaf6');

  const run = (g, w, h, m) => {
    const {s, b, ui, small, fs} = m, q = pos(m, ui.slow ? .5 : .72); shop(g, w, h);
    const {G, p} = engine(g, w, h, m, q), {gx, gw, top, H, yb} = G;
    if (ui.cards) { strokes(g, m, gx, top + (small ? 2 : 6), gw, H - (small ? 6 : 14), p.k, 1, {who: ui.cards === 2, a: p.a}); return; }
    if (!ui.pv) { if (!small) { pen.text(g, '실제 엔진은 이 움직임을', gx + gw / 2, top + H * .42, 18, {c: C.soft}); pen.text(g, '1초에 20번쯤 되풀이해요', gx + gw / 2, top + H * .42 + 28, 18, {c: C.soft}); } else { pen.text(g, '실제로는 1초에', gx + gw / 2, top + H * .4, 14, {c: C.soft}); pen.text(g, '20번쯤 되풀이해요', gx + gw / 2, top + H * .4 + 20, 14, {c: C.soft}); } return; }
    const sh = small ? 22 : 34; strokes(g, m, gx, top, gw, sh, p.k, 0);
    const K = plate(g, m, gx, top + sh + (small ? 5 : 12), gw, H - sh - (small ? 7 : 14));
    if (ui.two) loopOn(g, m, K, b, {ghost: 1});
    if (ui.sum) {
      /* 밀어 준 넓이 − 눌러 준 넓이 = 남은 넓이 */
      const t = still ? 9 : m.t % 9.5, i = t < 2.8 ? 0 : t < 5.6 ? 1 : 2, push = curve(s.Q, s.r, 2.4, 3.4), prs = curve(s.Q, s.r, 1, 2), under = L => [[L[0][0], 0], ...L, [L.at(-1)[0], 0]].map(z => [K.X(z[0]), K.Y(z[1])]);
      if (i === 0) pen.area(g, under(push), 'rgba(35,96,196,.24)'); if (i === 1) pen.area(g, under(prs), 'rgba(123,90,46,.35)');
      loopOn(g, m, K, s, {fill: i === 2});
      const T = [[`밀어 준 일 ${J(round(M.work(s.Q, s.r)) + round(M.pressing(s.r)))}`, WORK], [`눌러 준 일 ${J(M.pressing(s.r))}`, RATIO], [`남은 일 ${J(M.work(s.Q, s.r))}`, WORK]][i];
      pen.chip(g, T[0], K.X(.4), K.Y(small ? 54 : 52), small ? 14 : 20, {c: T[1], W: w});
      return;
    }
    loopOn(g, m, K, s, {q: ui.two || ui.res ? undefined : q, fill: ui.fill});
    if (ui.two || ui.res) { const z = M.at(s.Q, s.r, q); pen.dot(g, K.X(z.V), K.Y(z.P), small ? 6 : 10, '#fff'); pen.dot(g, K.X(z.V), K.Y(z.P), small ? 4.4 : 7.4, KC[z.k]); }
    if (ui.res) pen.chip(g, `한 일 ${J(M.work(s.Q, s.r))}`, K.X(.41), K.Y(small ? 54 : 52), small ? 14 : 19, {c: WORK, W: w});
    if (ui.two) { pen.text(g, `압축비 ${num(b.r)}`, K.X(.33), K.Y(small ? 23 : 19), small ? 13 : 16, {al: 'left', c: GREY, w: 600}); pen.text(g, `압축비 ${num(s.r)}`, K.X(.17), K.Y(small ? 46 : 44), small ? 13 : 16, {al: 'left', c: WORK, w: 600}); }
  };
  /* 식히지 않고 되밀 때와 식히고 되밀 때 */
  const twin = (g, w, h, m) => {
    const {s, small, A} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), gap = small ? 6 : 20, cw = (x1 - x0 - gap) / 2, y = A.y0 + (small ? 0 : 6), hh = h - y - (small ? 6 : 20), t = still ? .62 : m.t * .22 % 1, W = small ? 2.6 : 4.4;
    shop(g, w, h);
    [0, 1].forEach(i => {
      const x = x0 + i * (cw + gap), K = plate(g, m, x, y, cw, hh, {bare: 1, title: i ? '식히고 되밀면' : '식히지 않고 되밀면'}), P = L => L.map(p => [K.X(p[0]), K.Y(p[1])]), dn = curve(s.Q, s.r, 2.4, 3.4), up = curve(s.Q, s.r, 1, 2);
      const dot = (p, c) => { pen.dot(g, K.X(p.V ?? p[0]), K.Y(p.P ?? p[1]), small ? 6 : 10, '#fff'); pen.dot(g, K.X(p.V ?? p[0]), K.Y(p.P ?? p[1]), small ? 4.4 : 7.4, c); };
      if (!i) {
        pen.line(g, P(dn), HOTT, W); const u = t < .5 ? t * 2 : 2 - t * 2; dot(M.at(s.Q, s.r, 2.4 + min(u, .9999)), t < .5 ? HOTT : RATIO);
        pen.text(g, t < .5 ? '밀어내고' : '같은 길로 되밀고', K.X(.34), K.Y(small ? 50 : 50), small ? 13 : 18, {w: 600, c: t < .5 ? HOTT : RATIO}); pen.chip(g, '남은 일 0 J', K.X(.34), K.Y(small ? 34 : 35), small ? 14 : 20, {c: PRESS, W: w});
      } else {
        const L = P(M.loop(s.Q, s.r)); pen.area(g, L, 'rgba(35,96,196,.24)'); pen.line(g, P(dn), HOTT, W); pen.line(g, P(up), RATIO, W); pen.line(g, P(curve(s.Q, s.r, 2, 2.4, 2)), HOT, W); pen.line(g, P(curve(s.Q, s.r, 3.4, 3.8, 2)), LOST, W * 1.5);
        const q = t < .4 ? 2.4 + t / .4 : t < .55 ? 3.4 + (t - .4) / .15 * .4 : t < .9 ? 1 + (t - .55) / .35 : 2 + (t - .9) / .1 * .4, p = M.at(s.Q, s.r, min(q, t < .4 ? 3.3999 : t < .55 ? 3.7999 : t < .9 ? 1.9999 : 2.3999)); dot(p, KC[p.k]);
        pen.chip(g, `남은 일 ${J(M.work(s.Q, s.r))}`, K.X(.34), K.Y(small ? 34 : 35), small ? 14 : 20, {c: WORK, W: w}); pen.text(g, '열을 버려요', K.X(.34), K.Y(small ? 50 : 50), small ? 13 : 18, {w: 600, c: LOST});
        const e = M.at(s.Q, s.r, 3.4), X = K.X(e.V); for (let j = 0; j < 3; j++) { const u = (j / 3 + (still ? .2 : m.t * .5)) % 1; g.save(); g.globalAlpha = 1 - u; pen.dot(g, X - (small ? 4 : 8) + j * (small ? 4 : 8), K.Y(e.P) - (small ? 6 : 12) - u * (small ? 22 : 48), small ? 2.6 : 5, LOST); g.restore(); }
      }
    });
  };
  const auto = (g, x, y, z, roll, glass) => at(g, x, y, z, () => {
    oval(g, -2.05, .02, 2.2, .1, 'rgba(25,35,50,.18)');
    g.beginPath(); g.moveTo(-4.1, -.36); g.quadraticCurveTo(-4.2, -.98, -3.75, -1.04); g.lineTo(-3.1, -1.08); g.quadraticCurveTo(-2.75, -1.58, -2.2, -1.6); g.quadraticCurveTo(-1.5, -1.62, -1.0, -1.04); g.quadraticCurveTo(-.1, -.98, -.03, -.62); g.lineTo(0, -.36); g.closePath(); g.fillStyle = '#4a8ad4'; g.fill(); g.strokeStyle = '#2f62a6'; g.lineWidth = .035; g.stroke();
    for (const P of [[[-2.92, -1.08], [-2.65, -1.42], [-2.2, -1.48], [-2.02, -1.48], [-2.02, -1.06]], [[-1.9, -1.48], [-1.55, -1.42], [-1.18, -1.04], [-1.9, -1.06]]]) pen.area(g, P, glass);
    pen.box(g, -.22, -.8, .2, .14, .05, '#fff2b8');
    for (const a of [-3.2, -.9]) { pen.dot(g, a, -.32, .34, '#26313b'); pen.dot(g, a, -.32, .18, '#cdd6dc'); for (let i = 0; i < 3; i++) pen.line(g, [[a - cos(roll + i * PI / 3) * .16, -.32 - sin(roll + i * PI / 3) * .16], [a + cos(roll + i * PI / 3) * .16, -.32 + sin(roll + i * PI / 3) * .16]], '#7c8b97', .04); }
  });
  const waves = (g, P, c, wd, m, n = 9, amp = .09) => { const [a, b] = P, d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), u = [-d[1] / L, d[0] / L], Q = []; for (let i = 0; i <= 40; i++) { const k = i / 40, z = sin(k * n * 2.2 - (still ? 0 : m.t * 5)) * L * amp * (1 - (k > .85 ? (k - .85) / .15 : 0)); Q.push([a[0] + d[0] * k * .9 + u[0] * z, a[1] + d[1] * k * .9 + u[1] * z]); } pen.line(g, Q, c, wd); pen.arrow(g, Q.at(-2)[0], Q.at(-2)[1], b[0], b[1], c, wd); };
  /* 겨울의 자동차 */
  const winter = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 20 : 54), z = min(W / 4.9, (yb - A.y0) / 2.05), x = x0 + W / 2 + z * 2.08;
    pen.fade(g, 0, 0, w, yb, '#cddcef', '#f2f6fb'); pen.fade(g, 0, yb, w, h - yb, '#fff', '#e6edf5'); for (let i = 0; i < 5; i++) { const X = x0 + W * (.04 + i * .24), s = small ? .5 : 1; pen.box(g, X - 4 * s, yb - 30 * s, 8 * s, 30 * s, 1, '#8a7a68'); for (let j = 0; j < 3; j++) pen.area(g, [[X - (34 - j * 8) * s, yb - (24 + j * 24) * s], [X + (34 - j * 8) * s, yb - (24 + j * 24) * s], [X, yb - (66 + j * 24) * s]], j % 2 ? '#a7c2b4' : '#93b3a3'); }
    auto(g, x, yb + 2, z, 0, on ? '#ffe3cc' : '#dfeaf5');
    for (let j = 0; j < 40; j++) { const u = (rnd(j, 1) + (still ? 0 : m.t * .09 * (1 + rnd(j, 3)))) % 1; pen.dot(g, x0 + ((rnd(j, 2) + sin(u * 7 + j) * .01) % 1) * W, u * yb, (small ? 1.4 : 2.4) * (1 + rnd(j, 4) * .7), '#fff'); }
    const X = u => x + u * z, Y = u => yb + 2 + u * z; g.save(); g.beginPath(); g.rect(X(-1.88), Y(-1.46), z * .7, z * .4); g.clip(); pen.dot(g, X(-1.62), Y(-1.24), z * .115, '#f1c7a1'); g.beginPath(); g.arc(X(-1.62), Y(-1.27), z * .125, PI, TAU); g.fillStyle = '#5a3d2b'; g.fill(); pen.box(g, X(-1.79), Y(-1.125), z * .34, z * .3, z * .08, '#c8553d'); g.restore();
    pen.box(g, X(-.98), Y(-.99), z * .6, z * .31, z * .05, '#5a6673'); pen.text(g, '엔진', X(-.68), Y(-.83), small ? 13 : 18, {halo: 0, c: '#fff', w: 600});
    if (on) { waves(g, [[X(-1.0), Y(-.82)], [X(-1.74), Y(-.92)]], '#ffb35c', small ? 3.4 : 7, m, 5, .1); pen.chip(g, '엔진이 버리는 열', X(-.62), Y(-1.28), small ? 13 : 18, {c: LOST, W: w}); } else pen.text(g, '?', X(-1.4), Y(-.82), small ? 24 : 44, {w: 600, c: HOTT});
  };
  /* 고리를 거꾸로: 에어컨 */
  const reverse = (g, w, h, m, on) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, y = A.y0 + (small ? 0 : 6), hh = h - y - (small ? 6 : 20), cw = on ? W * .42 : W * .62, x = on ? x0 : x0 + W * .19; shop(g, w, h);
    const K = plate(g, m, x, y, cw, hh, {bare: 1, title: '거꾸로 도는 고리'}), L = M.loop(s.Q, s.r).map(p => [K.X(p[0]), K.Y(p[1])]); pen.area(g, L, 'rgba(194,58,43,.16)'); pen.line(g, [...L, L[0]], PRESS, small ? 2.6 : 4.4);
    const n = L.length, u = still ? .3 : 1 - (m.t * .16) % 1, i = floor(u * n) % n; for (const f of [.2, .72]) { const a = L[floor(f * n)], b = L[floor(f * n) - 2]; pen.arrow(g, a[0], a[1], a[0] + (b[0] - a[0]) * 1.6, a[1] + (b[1] - a[1]) * 1.6, PRESS, small ? 4 : 7); } pen.dot(g, L[i][0], L[i][1], small ? 6 : 10, '#fff'); pen.dot(g, L[i][0], L[i][1], small ? 4.4 : 7.4, PRESS);
    if (!on) return;
    /* 집과 에어컨 */
    const hx = x0 + W * .47, hw = W * .53, yb = y + hh - (small ? 4 : 12), k = small ? .5 : 1, wx = hx + hw * .58, ty = y + hh * .16;
    card(g, hx, y, hw, hh, small ? 8 : 12); g.save(); g.beginPath(); g.roundRect(hx, y, hw, hh, small ? 8 : 12); g.clip(); pen.fade(g, hx, y, wx - hx, hh, '#dcebf9', '#f1f7fd'); pen.fade(g, wx, y, hw, hh, '#ffe2c2', '#fff3e4'); pen.box(g, hx, yb, hw, hh, 0, '#d8c3a5'); pen.box(g, wx - 5 * k, y, 10 * k, hh, 0, '#a78a6b'); g.restore();
    pen.box(g, wx - 74 * k, ty + 14 * k, 66 * k, 26 * k, 5 * k, '#fff'); pen.line(g, [[wx - 68 * k, ty + 34 * k], [wx - 16 * k, ty + 34 * k]], '#9fb4c8', 3 * k); pen.box(g, wx + 12 * k, yb - 74 * k, 64 * k, 62 * k, 5 * k, '#cfd7de'); ring(g, wx + 40 * k, yb - 43 * k, 21 * k, '#7f8c98', 4 * k); const a = still ? 0 : m.t * 9; for (let j = 0; j < 3; j++) pen.line(g, [[wx + 40 * k, yb - 43 * k], [wx + 40 * k + cos(a + j * TAU / 3) * 17 * k, yb - 43 * k + sin(a + j * TAU / 3) * 17 * k]], '#7f8c98', 6 * k);
    waves(g, [[hx + hw * .14, y + hh * .62], [wx - 20 * k, ty + 52 * k]], '#4d8fd1', small ? 3 : 6, m, 5, .07); waves(g, [[wx + 58 * k, yb - 84 * k], [hx + hw * .9, y + hh * .3]], HOT, small ? 4 : 9, m, 5, .07);
    const px = small ? 13 : 17; pen.text(g, small ? '방의 열' : '방에서 빼낸 열', hx + hw * .28, y + hh * .74, px, {w: 600, c: '#2b5f9e'}); pen.text(g, small ? '내보낸 열' : '밖으로 내보낸 열', small ? hx + hw - 34 : hx + hw * .79, y + hh * .2, px, {w: 600, c: HOTT});
  };

  const W1 = s => M.work(s.Q, s.r), E1 = s => M.eff(s.r) * 100;
  const motor = {
    k: '자동차 엔진', nick: '자동차 엔진',
    s: {Q: 1000, r: 10}, b: {Q: 1000, r: 10}, act: 'r', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '연료를 태운 열', u: 'J', min: 400, max: 1000, step: 100, x0: 0, c: HOT, t: HOTT},
      r: {i: 1, at: [0, 1], n: '압축비', u: '', min: 6, max: 14, step: 1, x0: 6, c: RATIO},
      W: {at: [1, .5], n: '한 바퀴에 한 일', u: 'J', c: WORK, f: W1, lo: () => 0, e: () => '고리가 둘러싼 넓이'},
      L: {at: [2, 0], n: '버린 열', u: 'J', c: LOST, f: s => M.waste(s.Q, s.r), lo: () => 0, e: s => `${tint(HOTT, J(s.Q))} − ${tint(WORK, J(W1(s)))}`},
      e: {at: [2, 1], n: '열효율', u: '%', d: 1, fmt: x => trim(x, 1), c: GOOD, f: E1, lo: () => 0, e: s => `${tint(WORK, J(W1(s)))} ÷ ${tint(HOTT, J(s.Q))}`},
    },
    l: [['Q', 'W', '세게 터질수록'], ['r', 'W', '눌렀다 태울수록'], ['W', 'L', '받은 열과 견주면'], ['W', 'e']],
    steps: [
      {
        k: '예상', h: '피스톤이 네 번 움직이는 동안<br>힘을 내는 것은 몇 번일까요?', p: '자동차 엔진의 속이에요. 피스톤이 내려가고 올라가고, 또 내려가고 올라가면 한 바퀴가 끝나요.',
        s: {Q: 1000, r: 10}, show: [], fix: 1, ui: {}, ask: ['한 번', '두 번', '네 번'],
        a: {h: '폭발할 때<br>한 번뿐이에요', show: [], ui: {cards: 2}, p: ['맞아요. 나머지 세 번은 돌던 바퀴의 기세로 움직여요. 그래서 엔진에는 무거운 바퀴가 달려 있어요.', '내려갈 때마다 힘을 낼 것 같지요. 첫 번째로 내려갈 때는 공기를 들이마실 뿐이에요.', '쉬지 않고 힘을 낼 것 같지요. 세 번은 돌던 바퀴의 기세로 움직여요.']},
        go: '무엇을 되풀이할까요?',
      },
      {
        k: '네 행정', h: '들이마시고, 누르고,<br>터뜨리고, 내보내요', p: '이 네 동작이 끝나면 처음 모습으로 돌아와요. 이렇게 처음으로 돌아오는 것을 <b>순환 과정</b>이라고 해요. 그래야 계속 일할 수 있어요.',
        s: {Q: 1000, r: 10}, show: [], lit: ['Q'], fix: 1, ui: {cards: 1, slow: 1},
      },
      {
        k: '고리', h: '압력과 부피를 따라 그리면<br>닫힌 고리가 돼요', p: '누를 때는 왼쪽 위로 천천히 오르고, 터지는 순간 곧장 솟아요. 밀어내면서 오른쪽으로 내려왔다가, 밸브를 열면 처음 압력으로 돌아와요.',
        s: {Q: 1000, r: 10}, show: [], lit: ['Q'], fix: 1, ui: {pv: 1, slow: 1},
      },
      {
        k: '넓이', h: '고리가 둘러싼 넓이가<br>한 바퀴에 한 일이에요', p: '터지면서 피스톤을 밀어 준 일에서, 다시 눌러 주느라 쓴 일을 빼요. 남는 것이 차를 움직이는 일이에요.',
        s: {Q: 1000, r: 10}, show: ['W'], lit: ['Q', 'W'], fix: 1, ui: {pv: 1, sum: 1},
      },
      {
        k: '버린 열', h: '열을 버려야<br>고리가 생겨요', p: '식히지 않고 되밀면 밀어 준 만큼 고스란히 다시 눌러 줘야 해요. 뜨거운 배기가스를 버리고 찬 공기로 바꿔야 누르는 일이 줄어요. 그래서 버린 열을 0으로 만들 수 없어요.',
        s: {Q: 1000, r: 10}, show: ['W', 'L', 'e'], lit: ['W', 'L', 'e'], fix: 1, ui: {twin: 1},
      },
      {
        k: '압축비', h: '더 꽉 눌렀다가 태우면<br>같은 연료로 더 많이 밀어요', p: '가장 큰 부피가 가장 작은 부피의 몇 배인지가 <b>압축비</b>예요. 하지만 휘발유는 너무 꽉 누르면 불꽃을 튀기기도 전에 저절로 터져서 엔진이 상해요.',
        s: {Q: 1000, r: 12}, b: {Q: 1000, r: 6}, lit: ['r', 'W', 'L', 'e'], fix: ['Q'], ui: {pv: 1, two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `열 ${num(s.Q)} J 가운데 ${num(W1(s))} J이<br>차를 미는 일이 돼요`, p: '연료의 양과 압축비를 바꿔 보세요. 단순하게 만든 모형으로 셈한 값이라 실제 엔진과는 조금 달라요.',
        s: {Q: 800, r: 10}, ui: {pv: 1, res: 1, fill: 1, two: 0},
      },
      {
        k: '문제', tasks: [
          {
            h: '열효율이 40%를 넘게<br>엔진을 고쳐 보세요', p: '연료는 그대로 두고 압축비를 정한 다음 돌려 보세요.',
            s: {Q: 1000, r: 8}, b: {Q: 1000, r: 8}, show: [], fix: ['Q'], ui: {pv: 1}, btn: '돌려 보기', throw: () => 1.6, ok: m => E1(m.s) >= 40, after: {res: 1, fill: 1},
            yes: ({s}) => `맞았어요. ${trim(E1(s), 1)}%예요`, yp: '꽉 눌렀다가 태울수록 더 멀리 밀어내서 배기가스가 덜 뜨거워요. 버리는 열이 줄어든 만큼 일이 늘었어요.',
            no: ({s}) => `${trim(E1(s), 1)}%예요. 더 꽉 눌러야 해요.`,
          },
          {
            h: '이 고리를 거꾸로 돌리면<br>어떤 기계가 될까요?', p: '이번에는 밖에서 일을 해 주면서 고리를 반대 방향으로 돌려요.',
            s: {Q: 1000, r: 10}, b: {Q: 1000, r: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {rev: 1}, after: {rev: 2}, ask: ['더 힘센 엔진', '냉장고나 에어컨', '저절로 도는 발전기'], ok: 1,
            yes: '맞았어요. 냉장고나 에어컨이에요', yp: '일을 해 주면 찬 곳의 열을 빼내 뜨거운 곳으로 옮길 수 있어요. 그래서 에어컨 실외기 앞이 뜨거워요.',
            why: ['거꾸로 돌면 고리의 넓이만큼 일을 해 줘야 해요. 일을 내놓지 않아요.', '', '저절로 돌지 않아요. 밖에서 일을 해 줘야 돌아요.'],
          },
          {
            h: '겨울에 자동차 안을 데우는 열은<br>어디서 올까요?', p: '휘발유 자동차의 히터를 틀었어요.',
            s: {Q: 1000, r: 10}, b: {Q: 1000, r: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {car: 1}, after: {car: 2}, ask: ['엔진이 버리는 열', '배터리로 데운 전열선', '히터에서 따로 태운 연료'], ok: 0,
            yes: '맞았어요. 엔진이 버리는 열이에요', yp: '버리는 열을 데려다 쓰면 연료를 더 쓰지 않아요. 전기차는 버리는 열이 적어서 배터리의 전기로 데워야 하고, 겨울에 갈 수 있는 거리가 줄어요.',
            why: ['', '전기차는 그래요. 휘발유차에는 이미 뜨거운 것이 있어요.', '따로 태우지 않아도 엔진에서 뜨거운 것이 나와요.'],
          },
        ],
      },
    ],
    touch(m) { if (!still) m.t = m.t % (M.TURN / .72); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.twin) twin(g, w, h, m); else if (ui.rev) reverse(g, w, h, m, ui.rev === 2); else if (ui.car) { winter(g, w, h, m, ui.car === 2); veil(g, m.A.x0, h, '250,251,253'); } else run(g, w, h, m);
    },
  };

  /* ══ 2. 기관의 역사 ══ */
  const ID = s => clamp(round(s.i), 0, 4), en = s => M.ENG[ID(s)], IC = ['#8a5a3a', '#4f6f9e', '#5b7a4a', '#76838f', '#c2701c'];
  const rod = (g, a, b, c, w) => pen.line(g, [a, b], c, w);
  /* 그림은 가로 400, 땅이 0, 위가 − 인 자리에 그린다 */
  const ART = [
    /* 뉴커먼: 보일러 위의 실린더, 나무 지렛대, 갱도의 물 */
    (g, t) => {
      const a = still ? .1 : sin(t * 1.3) * .16;
      pen.box(g, 232, 0, 150, 62, 0, '#b59a7c'); pen.box(g, 276, 0, 46, 62, 0, '#5b4a3c'); pen.box(g, 276, 44, 46, 18, 0, '#6fa9d6'); for (const X of [244, 340, 362]) pen.box(g, X, 16 + X % 20, 22, 9, 3, '#a4886a');
      pen.box(g, 24, -196, 96, 14, 3, '#8c4a36'); pen.box(g, 30, -184, 84, 184, 2, '#d8a58a'); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) pen.box(g, 33 + i * 21 + (j % 2) * 6, -178 + j * 20, 15, 11, 2, '#cb9377');
      pen.box(g, 124, -34, 88, 34, 3, '#8c4a36'); pen.box(g, 136, -26, 64, 26, 3, '#3c2a25'); for (const X of [152, 170, 186]) flame(g, X, -2, 20, t + X);
      g.beginPath(); g.moveTo(122, -34); g.bezierCurveTo(118, -84, 218, -84, 214, -34); g.closePath(); g.fillStyle = '#c98a4a'; g.fill(); g.strokeStyle = '#a56c31'; g.lineWidth = 2; g.stroke();
      const py = -112 + a * 95; pen.box(g, 148, -142, 40, 66, 3, '#8b98a5'); pen.box(g, 153, -138, 30, 60, 1, '#eef3f7'); g.fillStyle = 'rgba(255,214,180,.95)'; g.fillRect(153, py, 30, -80 - py); pen.box(g, 153, py - 5, 30, 7, 1, '#4f5c69');
      const B = [226, -196], L = 78, l = [B[0] - cos(a) * L * .74, B[1] + sin(a) * L], r = [B[0] + cos(a) * L, B[1] - sin(a) * L]; rod(g, [168, py - 4], [168, l[1] + 4], '#55636f', 4); pen.area(g, [[214, 0], [238, 0], [230, -192], [222, -192]], '#a07e5e');
      at(g, B[0], B[1], 1, () => { pen.box(g, -L * .82, -9, L * 1.92, 18, 5, '#a9743c'); pen.box(g, -L * .82, -9, L * 1.92, 5, 3, '#c08a50'); pen.box(g, L * .98, -19, 13, 42, 5, '#8a5b2b'); }, -a); pen.dot(g, B[0], B[1], 6, '#36424e');
      rod(g, [r[0] + 1, r[1] + 8], [r[0] + 1, 46], '#55636f', 4); pen.box(g, r[0] - 12, 34 - a * 60, 26, 14, 3, '#8b98a5'); pen.box(g, 322, -9, 46, 8, 2, '#8b98a5'); for (let i = 0; i < 4; i++) { const u = (i / 4 + t * .5) % 1; pen.dot(g, 366 + u * 14, -5 + u * u * 5, 3.4, '#6fa9d6'); }
    },
    /* 와트: 따로 둔 식히는 통과 바퀴 */
    (g, t) => {
      const w = still ? 1 : t * 1.7, a = sin(w) * .2, B = [196, -190], L = 104, l = [B[0] - cos(a) * L, B[1] + sin(a) * L], r = [B[0] + cos(a) * L, B[1] - sin(a) * L], F = [318, -66];
      pen.box(g, 6, -10, 390, 10, 2, '#a07e5e'); pen.box(g, 8, -56, 56, 46, 6, '#8c4a36'); pen.box(g, 14, -34, 44, 24, 3, '#3c2a25'); for (const X of [28, 44]) flame(g, X, -12, 18, t + X); pen.box(g, 4, -96, 64, 42, 18, '#c98a4a'); pen.line(g, [[60, -84], [92, -84], [92, -96]], '#c9a27e', 7);
      const py = -96 - a * 105; pen.box(g, 70, -134, 48, 78, 3, '#8b98a5'); pen.box(g, 76, -129, 36, 68, 1, '#eef3f7'); g.fillStyle = 'rgba(255,205,165,.95)'; g.fillRect(76, -129, 36, max(0, py + 129)); pen.box(g, 76, py, 36, 8, 1, '#4f5c69'); rod(g, [94, py], [94, l[1]], '#55636f', 4);
      pen.line(g, [[112, -64], [136, -64], [136, -46]], '#9fb4c8', 8); pen.box(g, 116, -48, 54, 38, 4, '#6fa9d6'); pen.box(g, 124, -42, 38, 27, 6, '#dcebf9'); for (let i = 0; i < 4; i++) pen.dot(g, 132 + i * 8, -30 + ((t * 14 + i * 7) % 14), 2, '#4d8fd1');
      pen.area(g, [[180, -10], [212, -10], [203, -188], [189, -188]], '#64758a'); ring(g, F[0], F[1], 54, '#4f6f9e', 9); const v = PI / 2 + w; for (let i = 0; i < 6; i++) rod(g, F, [F[0] + cos(v + i * PI / 3) * 50, F[1] + sin(v + i * PI / 3) * 50], '#7f97ba', 4); const c = [F[0] - cos(v) * 24, F[1] - sin(v) * 24 * -1]; rod(g, [r[0], r[1]], [F[0] + 2, F[1] - sin(w) * 21], '#55636f', 5); pen.dot(g, F[0] + 2, F[1] - sin(w) * 21, 5, '#36424e'); pen.dot(g, F[0], F[1], 7, '#36424e');
      at(g, B[0], B[1], 1, () => { pen.area(g, [[-L - 4, -6], [0, -13], [L + 4, -6], [L + 4, 6], [0, 13], [-L - 4, 6]], '#4f6f9e'); pen.line(g, [[-L + 8, 0], [L - 8, 0]], '#8fa9cf', 3); }, -a); for (const p of [B, l, r]) pen.dot(g, p[0], p[1], 5, '#dfe5ea');
      pen.line(g, [[F[0], F[1] - 54], [398, F[1] - 60]], '#8a6a46', 3); pen.line(g, [[F[0], F[1] + 54], [398, F[1] + 40]], '#8a6a46', 3);
    },
    /* 디젤: 1897년의 키 큰 기관 */
    (g, t) => {
      const w = still ? 2 : t * 4, cx = 150, cy = -56, py = -188 + (1 - cos(w)) * 21, c = [cx + sin(w) * 21, cy - cos(w) * 21];
      pen.box(g, 60, -12, 300, 12, 2, '#a07e5e'); ring(g, 262, cy - 12, 54, '#5d6a76', 12); for (let i = 0; i < 6; i++) rod(g, [262, cy - 12], [262 + cos(w + i * PI / 3) * 50, cy - 12 + sin(w + i * PI / 3) * 50], '#8b98a5', 6); pen.dot(g, 262, cy - 12, 12, '#36424e'); pen.box(g, 150, cy - 17, 112, 10, 2, '#76838f');
      pen.area(g, [[84, -12], [112, -12], [132, -146], [112, -146]], '#5b7a4a'); pen.area(g, [[216, -12], [188, -12], [168, -146], [188, -146]], '#5b7a4a'); pen.box(g, 104, -224, 92, 84, 6, '#5b7a4a'); pen.box(g, 122, -214, 56, 78, 2, '#eef3f7');
      const h = clamp((1 + cos(w)) / 2, 0, 1); g.fillStyle = mixc([235, 226, 226], [255, 160, 70], sin(w) > 0 ? 1 - (1 - h) * .7 : h * .6); g.fillRect(122, -214, 56, py + 214); pen.box(g, 122, py, 56, 24, 3, '#4f5c69'); rod(g, [150, py + 14], c, '#8b98a5', 9); rod(g, [cx, cy], c, '#36424e', 13); pen.dot(g, c[0], c[1], 6, '#dfe5ea');
      pen.box(g, 138, -240, 24, 20, 3, '#8b98a5'); pen.line(g, [[150, -240], [150, -252], [98, -252], [66, -236]], '#8a6410', 5); pen.box(g, 44, -240, 34, 46, 6, '#d8a53a'); pen.line(g, [[196, -206], [226, -206], [226, -236]], '#8b98a5', 10); for (let i = 0; i < 4; i++) { const u = (i / 4 + t * .4) % 1; g.save(); g.globalAlpha = .5 * (1 - u); pen.dot(g, 226 + u * 14, -240 - u * 26, 6 + u * 8, '#8c939b'); g.restore(); }
    },
    /* 석탄 화력: 보일러 → 증기 터빈 → 발전기 */
    (g, t) => {
      pen.box(g, 16, -218, 18, 218, 2, '#d9dee4'); for (const y of [-218, -196, -174]) pen.box(g, 16, y, 18, 10, 0, '#d0604a'); for (let i = 0; i < 6; i++) { const u = (i / 6 + t * .16) % 1; g.save(); g.globalAlpha = .55 * (1 - u); pen.dot(g, 26 + u * 58, -226 - u * 26, 8 + u * 15, '#9aa3ad'); g.restore(); }
      pen.box(g, 44, -152, 104, 152, 4, '#9fb0c0'); pen.box(g, 54, -142, 84, 132, 3, '#4a3a36'); for (const X of [74, 96, 118]) flame(g, X, -14, 52, t + X); pen.line(g, [[62, -128], [130, -128], [62, -112], [130, -112], [62, -96], [130, -96]], '#bfe0f3', 6);
      pen.line(g, [[130, -128], [170, -128], [170, -92], [196, -92]], '#e8a884', 11); pen.area(g, [[196, -104], [282, -138], [282, -38], [196, -72]], '#c3ccd5'); pen.area(g, [[202, -100], [276, -129], [276, -47], [202, -76]], '#f3f6f8'); pen.box(g, 190, -92, 156, 8, 2, '#5d6a76');
      for (let i = 0; i < 6; i++) { const X = 210 + i * 12.5, H = 14 + i * 5.2, k = still ? .8 : abs(cos(t * 6 + i * .5)) * .5 + .5; pen.box(g, X - 3, -88 - H * k, 6, H * 2 * k, 2, '#5f8fc4'); } pen.box(g, 298, -118, 74, 60, 8, '#d9a13c'); pen.box(g, 306, -124, 58, 8, 3, '#b27f28'); pen.box(g, 192, -38, 190, 6, 2, '#a5afb9'); pen.box(g, 210, -34, 52, 34, 3, '#6fa9d6'); pen.box(g, 308, -34, 54, 34, 3, '#a5afb9'); pen.line(g, [[236, -56], [236, -30]], '#a9cbe6', 12);
      pen.line(g, [[372, -92], [388, -92], [388, -180]], '#b27f28', 4);
    },
    /* 가스 복합: 가스 터빈의 뜨거운 배기로 물을 끓여 증기 터빈도 돌린다 */
    (g, t) => {
      pen.box(g, 6, -196, 78, 46, 6, '#d9a13c'); pen.area(g, [[100, -212], [150, -194], [150, -152], [100, -134]], '#c3ccd5'); pen.box(g, 150, -190, 30, 34, 3, '#e2703a'); pen.area(g, [[180, -194], [234, -216], [234, -130], [180, -152]], '#c3ccd5'); pen.box(g, 84, -177, 150, 8, 2, '#5d6a76');
      for (let i = 0; i < 4; i++) { const k = still ? .8 : abs(cos(t * 7 + i * .6)) * .4 + .6; pen.box(g, 106 + i * 11, -173 - (32 - i * 5) * k, 6, (64 - i * 10) * k, 2, '#5f8fc4'); pen.box(g, 188 + i * 11, -173 - (20 + i * 5) * k, 6, (40 + i * 10) * k, 2, '#c8553d'); } flame(g, 165, -158, 26, t);
      pen.area(g, [[234, -210], [276, -218], [276, -128], [234, -136]], '#efb08c'); pen.box(g, 276, -222, 84, 104, 4, '#9fb0c0'); pen.box(g, 284, -214, 68, 88, 3, '#f7d8c4'); for (let i = 0; i < 4; i++) pen.line(g, [[290, -202 + i * 20], [346, -202 + i * 20]], '#4d8fd1', 6); pen.box(g, 330, -256, 18, 36, 2, '#a5afb9');
      for (let i = 0; i < 3; i++) { const u = (i / 3 + t * .5) % 1; pen.dot(g, mix(236, 282, u), -173 + sin(i * 3) * 18, 4, '#d9481c'); }
      pen.line(g, [[318, -118], [318, -58], [276, -58]], '#a9cbe6', 11); pen.area(g, [[276, -72], [196, -100], [196, -16], [276, -44]], '#c3ccd5'); pen.area(g, [[270, -70], [202, -92], [202, -24], [270, -46]], '#f3f6f8'); pen.box(g, 84, -62, 196, 8, 2, '#5d6a76'); for (let i = 0; i < 5; i++) { const k = still ? .8 : abs(cos(t * 5 + i * .5)) * .5 + .5; pen.box(g, 262 - i * 13, -58 - (13 + i * 5) * k, 6, (26 + i * 10) * k, 2, '#5f8fc4'); } pen.box(g, 6, -84, 86, 52, 6, '#d9a13c'); pen.box(g, 0, -6, 384, 6, 1, '#a5afb9'); for (const X of [40, 230]) pen.box(g, X, -32 + (X > 99 ? 16 : 0), 22, X > 99 ? 12 : 28, 1, '#a5afb9');
    },
  ];
  /* 그림 위의 이름표: [글, x, y, 색, 폰에서도] */
  const TAGS = [
    [['실린더', 168, -158, C.ink, 0], ['보일러', 168, -52, C.ink, 0], ['물을 퍼 올려요', 322, -30, '#2b5f9e', 1]],
    [['실린더', 94, -146, C.ink, 0], ['따로 둔 식히는 통', 146, 4, '#2b5f9e', 1], ['바퀴를 돌려요', 318, -134, C.ink, 0]],
    [['실린더 안에서 태워요', 266, -166, HOTT, 1], ['경유', 61, -182, '#8a6410', 0]],
    [['보일러', 96, -164, C.ink, 0], ['증기 터빈', 240, -146, '#2b5f9e', 1], ['발전기', 335, -88, '#7a5510', 0]],
    [['발전기', 45, -173, '#7a5510', 0], ['발전기', 49, -58, '#7a5510', 0], ['가스 터빈', 165, -226, HOTT, 1], ['버릴 열로 물을 끓여요', 306, -106, LOST, 1], ['증기 터빈', 236, 0, '#2b5f9e', 1]],
  ];
  const hg = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 6 : 24), W = x1 - x0, top = A.y0 + (small ? 0 : 6), yb = h - (small ? 16 : 44), cw = small ? 128 : 232; return {x0, x1, W, top, yb, H: yb - top, cw, gx: x1 - cw}; };
  const land = (g, w, h, m, yb, i) => {
    pen.fade(g, 0, 0, w, yb, i > 2 ? '#d5e4f3' : '#f0e2d3', '#fdfaf6'); const x0 = m.A.x0 - 90, W = w - x0, H = yb - m.A.y0;
    [[.34, .9, i > 2 ? '#dfe9ee' : '#efe0cc', 2.1], [.2, 2.3, i > 2 ? '#d0dfdc' : '#e6d3b8', 3.2]].forEach(([k, p, c, f]) => { const P = [[x0, yb]]; for (let j = 0; j <= 30; j++) P.push([x0 + W * j / 30, yb - H * k * (.62 + .38 * sin(j / 30 * PI * f + p))]); P.push([w, yb]); pen.area(g, P, c); }); pen.fade(g, 0, yb, w, h - yb, i > 2 ? '#cbd2c4' : '#cdb594', i > 2 ? '#b6bfae' : '#b99f7d');
  };
  /* 200칸: 한 칸이 0.5% */
  const grid = (g, m, x, y, w2, h2, e, o = {}) => {
    const {small} = m, px = small ? 13 : 15, n = o.q ? 0 : round(e * 200), t = y + (small ? 32 : 58), b = y + h2 - (small ? 21 : 40), cw = (w2 - (small ? 14 : 34)) / 10, ch = (b - t) / 20, x2 = x + (small ? 7 : 17); card(g, x, y, w2, h2, small ? 8 : 12);
    pen.text(g, small ? '태운 열 200칸' : '태운 열을 200칸으로 나누면', x + w2 / 2, y + (small ? 15 : 28), px, {halo: 0, w: 600, c: HOTT});
    const on = still ? 200 : m.t * 60; for (let i = 0; i < 200; i++) { const c = i % 10, r = floor(i / 10); pen.box(g, x2 + c * cw + .8, b - (r + 1) * ch + .8, cw - 1.6, ch - 1.6, small ? 1 : 2, i < n && i < on ? WORK : 'rgba(160,58,148,.26)'); }
    pen.text(g, o.q ? '일이 된 것은 ?칸' : `일이 된 것은 ${n}칸`, x + w2 / 2, y + h2 - (small ? 10 : 20), small ? 13 : 17, {halo: 0, w: 600, c: WORK});
  };
  const museum = (g, w, h, m, o = {}) => {
    const {s, small, fs} = m, G = hg(m), i = ID(s), {x0, top, yb, H, gx, cw} = G, aw = gx - x0 - (small ? 6 : 24), z = min(aw / 400, (H - (small ? 24 : 40)) / (i === 0 ? 236 : 256)), X = x0 + (aw - 400 * z) / 2, t = still ? 1 : m.t; land(g, w, h, m, yb, i);
    if (i === 0) { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); at(g, X, yb - 0, z, () => ART[0](g, t)); g.restore(); } else at(g, X, yb, z, () => ART[i](g, t));
    for (const [n, a, b, c, on] of TAGS[i]) if (!small || on) { const y = yb + b * z; pen.chip(g, n, clamp(X + a * z, x0 + 30, gx - (small ? 40 : 70)), clamp(y, top + 30, h - (small ? 11 : 16)), small ? 13 : 15, {c, W: gx}); }
    pen.chip(g, i < 3 ? `${M.ENG[i].n} ${M.ENG[i].y}년` : `요즘 ${M.ENG[i].n} 발전소`, x0 + 4, top + (small ? 12 : 18), small ? 13 : 19, {al: 'left', c: IC[i]});
    if (o.grid !== 0) grid(g, m, gx, top, cw, h - top - (small ? 6 : 20), en(s).e, {q: o.q});
    return G;
  };
  /* 같은 일 1 kWh 에 태우는 연료. 석탄 덩어리 하나가 0.35 kg */
  const kg2 = v => (v >= 10 ? trim(v, 1) : trim(v, 2));
  const piles = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 4 : 20), W = x1 - x0, yb = h - (small ? 56 : 104), ws = small ? [.36, .2, .14, .15, .15] : [.34, .19, .155, .155, .16], r = small ? 5.4 : 10.4; let x = x0; land(g, w, h, m, yb, 1); pen.box(g, x0, yb + (small ? 3 : 7), W, h - yb - (small ? 6 : 16), small ? 6 : 12, 'rgba(255,255,255,.94)');
    M.ENG.forEach((e, i) => {
      const cw = W * ws[i], cx = x + cw / 2, kg = M.fuel(i, 1), t = still ? 9 : m.t; x += cw;
      if (e.f === 'coal') { const n = round(kg / .35), rows = []; let left = n, base = min(n, i ? 6 : 13); while (left > 0) { const k = min(left, base); rows.push(k); left -= k; if (base > 1) base--; } let c = 0; rows.forEach((k, j) => { for (let a = 0; a < k; a++) { if (c++ > t * 40) return; const X = cx + (a - (k - 1) / 2) * r * 1.86, Y = yb - r - j * r * 1.6, R = r * (.95 + rnd(c, 2) * .12), P = []; for (let q = 0; q < 7; q++) P.push([X + cos(q * TAU / 7 + rnd(c, 3)) * R, Y + sin(q * TAU / 7 + rnd(c, 3)) * R * .95]); pen.area(g, P, ['#3d444c', '#4c545d', '#333a42'][c % 3]); pen.dot(g, X - R * .3, Y - R * .35, R * .2, 'rgba(255,255,255,.3)'); } }); }
      else if (e.f === 'oil') { const s = small ? .5 : 1; pen.box(g, cx - 13 * s, yb - 34 * s, 26 * s, 34 * s, 4 * s, '#d8a53a'); pen.box(g, cx - 5 * s, yb - 42 * s, 9 * s, 9 * s, 2, '#a97d20'); pen.line(g, [[cx - 8 * s, yb - 26 * s], [cx + 8 * s, yb - 8 * s]], '#b98a28', 2.4 * s); }
      else flame(g, cx, yb, small ? 17 : 34, t);
      const px = small ? 13 : 16, mass = `${kg > 1 ? trim(kg, kg > 10 ? 0 : 1) : trim(kg, 2)} kg`;
      pen.text(g, small ? ['뉴커먼', '와트', '디젤', '화력', '복합'][i] : e.n, cx, yb + (small ? 14 : 25), px, {halo: 3, w: 600, c: IC[i]}); pen.text(g, small ? mass : `${e.f === 'gas' ? '가스' : M.FUEL[e.f].n} ${mass}`, cx, yb + (small ? 29 : 50), px, {halo: 3, c: C.ink}); const c2 = M.co2(i, 1); pen.text(g, `${small ? '' : 'CO₂ '}${small && c2 > 10 ? num(c2) : kg2(c2)} kg`, cx, yb + (small ? 45 : 76), px, {halo: 3, w: 600, c: LOST});
    });
    const px = small ? 13 : 16; pen.chip(g, small ? '1 kWh의 일에 태우는 연료' : '1 kWh의 일을 하려고 태우는 연료', x1 - (small ? 2 : 4), A.y0 + (small ? 12 : 26), px, {al: 'right', c: C.ink}); pen.chip(g, small ? '보라색은 이산화탄소' : '보라색 글씨는 나오는 이산화탄소', x1 - (small ? 2 : 4), A.y0 + (small ? 38 : 64), px, {al: 'right', c: LOST});
  };
  /* 세계가 내보낸 이산화탄소 */
  const world = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 6), y1 = h - (small ? 6 : 20), px = small ? 13 : 15; pen.fade(g, 0, 0, w, h, '#f1ebf4', '#fdfbf9'); card(g, x0, y0, x1 - x0, y1 - y0);
    const l = x0 + (small ? 32 : 62), r = x1 - (small ? 12 : 34), t = y0 + (small ? 30 : 56), b = y1 - (small ? 20 : 40), X = y => mix(l, r, (y - 1700) / 325), Y = v => mix(b, t, v / 410), L = M.WORLD, end = still ? 2024 : clamp(1700 + (m.t - .3) * 90, 1700, 2024);
    pen.text(g, small ? '한 해 동안 나온 이산화탄소(억 t)' : '세계가 화석 연료로 한 해에 내보낸 이산화탄소 (억 t)', x0 + (small ? 8 : 18), y0 + (small ? 13 : 26), px, {al: 'left', halo: 0, w: 600, c: LOST});
    for (const v of [100, 200, 300, 400]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#eef0f3', 1.3); pen.text(g, v, l - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const y of [1700, 1800, 1900, 2000]) pen.text(g, small ? y : y + '년', X(y), b + (small ? 10 : 18), px, {halo: 0, c: C.soft});
    const at2 = y => { if (y <= L[0][0]) return L[0][1] * max(0, (y - 1700) / 50); for (let i = 1; i < L.length; i++) if (y <= L[i][0]) return mix(L[i - 1][1], L[i][1], (y - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L.at(-1)[1]; }, P = []; for (let y = 1700; y < end; y += 2) P.push([X(y), Y(at2(y))]); P.push([X(end), Y(at2(end))]);
    pen.area(g, [[X(1700), b], ...P, [X(end), b]], 'rgba(160,58,148,.2)'); pen.line(g, P, LOST, small ? 2.8 : 4.6); pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', 1.8);
    [[1712, '뉴커먼', .1], [1776, '와트', .24], [1897, '디젤', .3]].forEach(([y, n, u], i) => { if (end < y) return; const H = (b - t) * u; pen.line(g, [[X(y), b], [X(y), b - H]], IC[i], small ? 1.6 : 2.4, [4, 4]); pen.dot(g, X(y), b, small ? 3.4 : 5.6, IC[i]); pen.chip(g, small ? n : `${n} ${y}년`, max(X(y), l + (small ? 26 : 62)), b - H - (small ? 8 : 12), px, {c: IC[i]}); });
    if (end >= 2023) { pen.dot(g, X(2024), Y(386), small ? 5 : 8, LOST); pen.chip(g, small ? '386억 t' : '2024년 386억 t', X(2024) - (small ? 10 : 18), Y(386) + (small ? 0 : 2), small ? 13 : 17, {al: 'right', c: LOST}); pen.chip(g, small ? '공기 속 278 → 약 422 ppm' : '공기 속 이산화탄소 1750년 278 ppm → 2024년 약 422 ppm', small ? X(1712) : X(1716), Y(small ? 262 : 275), small ? 13 : 16, {al: 'left', c: C.ink}); }
  };
  /* 40% 발전소와 60% 발전소 */
  const swap = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0 + (small ? 8 : 18), x1 = w - (small ? 8 : 30), W = x1 - x0, y0 = A.y0 + (small ? 4 : 14), H = h - y0 - (small ? 10 : 34), px = small ? 13 : 17, U = W / 2.62, bh = H * (small ? .2 : .2); pen.fade(g, 0, 0, w, h, '#eaf1f8', '#fdfbf8');
    [[.4, '열효율 40% 발전소'], [.6, '열효율 60% 발전소']].forEach(([e, n], i) => {
      const y = y0 + H * (i ? .56 : .06), L = U / e, by = y + (small ? 22 : 40), k = still ? 1 : clamp((m.t - .2 - i * .5) / .9, 0, 1); pen.text(g, n, x0, y + (small ? 9 : 14), px, {al: 'left', w: 600});
      if (i && !on) { pen.box(g, x0, by, U, bh, 6, WORK); pen.box(g, x0 + U + 3, by, U * .5, bh, 6, 'rgba(160,58,148,.14)'); pen.text(g, '?', x0 + U * 1.25, by + bh / 2, small ? 24 : 40, {w: 600, halo: 0, c: LOST}); }
      else { pen.box(g, x0, by, U, bh, 6, WORK); pen.box(g, x0 + U + 3, by, max(0, (L - U - 3) * k), bh, 6, 'rgba(160,58,148,.6)'); if (k > .9) pen.text(g, '버린 열', x0 + (U + L) / 2, by + bh / 2, px, {halo: 0, c: '#fff', w: 600}); }
      pen.text(g, '전기', x0 + U / 2, by + bh / 2, px, {halo: 0, c: '#fff', w: 600});
      if (!i || on) { pen.span(g, x0, by + bh + (small ? 9 : 18), x0 + L, by + bh + (small ? 9 : 18), HOTT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `태운 연료 ${i ? '2' : '3'}`, x0 + L / 2, by + bh + (small ? 10 : 19), px, {c: HOTT}); }
    });
  };
  const ev = (g, w, h, m, on) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 18 : 46), H = yb - A.y0, z = small ? 26 : min(62, W / 11), t = still ? 1 : m.t, k = small ? .5 : 1.12; pen.fade(g, 0, 0, w, yb, '#d5e6f6', '#fdfaf5'); pen.fade(g, 0, yb, w, h - yb, '#b9c9a8', '#a5b793');
    const cx = x0 + W * .5; auto(g, cx + z * 2.1, yb + 2, z, 0, '#dfeaf5');
    [[.13, '석탄', '0.85 kg'], [.5, '천연가스', '0.34 kg'], [.87, '바람과 햇빛', '0 kg']].forEach(([u, n, c], i) => {
      const X = x0 + W * u, Y = A.y0 + H * (small ? .47 : .46); at(g, X, Y, k, () => {
        if (i < 2) { pen.box(g, -52, -44, 78, 44, 3, i ? '#c9d6e2' : '#a9b3bd'); for (let j = 0; j < 3; j++) pen.box(g, -44 + j * 24, -34, 15, 12, 2, '#eef4fa'); pen.box(g, 32, -84, 15, 84, 2, '#d9dee4'); pen.box(g, 32, -84, 15, 9, 0, '#d0604a'); for (let j = 0; j < (i ? 2 : 5); j++) { const v = (j / (i ? 2 : 5) + t * .2) % 1; g.save(); g.globalAlpha = .6 * (1 - v); pen.dot(g, 40 + v * 30, -92 - v * 24, 7 + v * 11, i ? '#b9c2cb' : '#7f8892'); g.restore(); } }
        else { pen.area(g, [[-14, 0], [-6, 0], [-8, -72], [-12, -72]], '#c9d3dd'); for (let j = 0; j < 3; j++) { const a = t * 1.6 + j * TAU / 3; pen.line(g, [[-10, -72], [-10 + cos(a) * 36, -72 + sin(a) * 36]], '#8fa1b3', 6.5); pen.line(g, [[-10, -72], [-10 + cos(a) * 36, -72 + sin(a) * 36]], '#fff', 4); } pen.dot(g, -10, -72, 5, '#a5afb9'); pen.area(g, [[14, 0], [62, 0], [52, -30], [24, -30]], '#3e63b8'); for (let j = 1; j < 4; j++) pen.line(g, [[14 + j * 12, 0], [24 + j * 7, -30]], '#8fa9e4', 1.6); pen.line(g, [[19, -15], [57, -15]], '#8fa9e4', 1.6); }
      });
      const px = small ? 13 : 16; pen.text(g, n, X, Y + (small ? 11 : 20), px, {w: 600}); pen.line(g, [[X, Y + (small ? 20 : 36)], [mix(X, cx, .55), yb - z * 1.75]], '#d9a13c', small ? 2 : 3.4, [7, 5]); if (!still) { const v = (t * .5 + i * .3) % 1; pen.dot(g, mix(X, mix(X, cx, .55), v), mix(Y + (small ? 20 : 36), yb - z * 1.75, v), small ? 3 : 5, '#f0a818'); }
      if (on) pen.chip(g, small ? c : `1 kWh에 ${c}`, X, A.y0 + (small ? 10 : 20), px, {c: LOST, W: w});
    });
  };

  const bars = f => (g, w, h, m) => {
    if (m.act !== 'i') return false;
    const v = M.ENG.map((_, i) => f({...m.s, i})), hi = max(...v), k = ID(m.s), b = h - 6, W = (w - 12) / 5; pen.line(g, [[5, b], [w - 5, b]], C.line, 1.6); v.forEach((x, i) => pen.box(g, 6 + W * i + W * .16, b - max(2, (h - 16) * x / hi), W * .68, max(2, (h - 16) * x / hi), 2, i === k ? IC[i] : '#cfd8df'));
  };
  const few = (x, b) => { const r = x / b; return abs(r - 1) < .005 ? '' : r < .1 ? `${num(1 / r)}분의 1` : `${trim(r, 2)}배`; };
  const FH = s => M.heat(ID(s), s.E), FC = s => M.co2(ID(s), s.E), kg = v => (v >= 100 ? num(v) : v >= 10 ? trim(v, 1) : trim(v, 2));
  const past = {
    k: '기관의 역사', nick: '열효율을 높여 온 역사',
    s: {i: 0, E: 1}, b: {i: 0, E: 1}, act: 'i', cols: '1.15fr .95fr 1.05fr 1.1fr',
    n: {
      i: {i: 1, at: [0, 0], n: '기관', u: '', min: 0, max: 4, step: 1, c: C.ink, fmt: x => M.ENG[clamp(round(x), 0, 4)].n, tag: () => ''},
      E: {i: 1, at: [0, 1], n: '필요한 일', u: 'kWh', min: 1, max: 10, step: 1, x0: 0, c: WORK},
      e: {at: [1, 0], n: '열효율', u: '%', d: 1, fmt: x => `약 ${trim(x, 1)}`, c: GOOD, f: s => en(s).e * 100, tag: () => '', pic: bars(s => en(s).e), e: s => `${en(s).i ?? ''}${ID(s) < 3 ? en(s).y + '년' : '요즘 발전소'}`},
      h: {at: [2, .5], n: '태워야 할 열', u: 'kWh', d: 1, fmt: x => trim(x, 1), c: HOT, t: HOTT, f: FH, pic: bars(FH), tag: (s, b) => few(FH(s), FH(b)), e: s => `${tint(WORK, num(s.E) + ' kWh')} ÷ ${tint(GOOD, trim(en(s).e, 3))}`},
      c: {at: [3, .5], n: '나오는 이산화탄소', u: 'kg', d: 2, fmt: kg, c: LOST, f: FC, pic: bars(FC), tag: (s, b) => few(FC(s), FC(b)), e: s => `${M.FUEL[en(s).f].n} ${kg(M.fuel(ID(s), s.E))} kg을 태워요`},
    },
    l: [['i', 'e', '사람들의 노력'], ['e', 'h', '낮을수록 더 태워요'], ['E', 'h', '많이 쓸수록'], ['h', 'c', '태운 만큼']],
    steps: [
      {
        k: '예상', h: '300년 전 첫 증기 기관은<br>열을 얼마나 일로 바꿨을까요?', p: '영국의 뉴커먼이 1712년에 만든 기관이에요. 탄광에 고인 물을 퍼 올렸어요. 석탄을 태운 열을 200칸으로 나누면 몇 칸이 일이 됐을까요?',
        s: {i: 0, E: 1}, show: [], fix: 1, ui: {q: 1}, ask: ['약 100칸', '약 20칸', '약 1칸'],
        a: {h: '200칸 가운데<br>1칸뿐이었어요', show: ['e'], ui: {}, p: ['절반은 될 것 같지요. 그런데 열효율이 0.5%쯤이었어요. 석탄이 쌓여 있는 탄광에서나 쓸 수 있었어요.', '요즘 엔진보다 조금 못한 정도일 것 같지요. 그런데 열효율이 0.5%쯤이었어요.', '맞아요. 열효율이 0.5%쯤이었어요. 석탄이 쌓여 있는 탄광에서나 쓸 수 있었어요.']},
        go: '왜 이렇게 낮았을까요?',
      },
      {
        k: '와트', h: '와트는 식히는 통을<br>따로 두었어요', p: '뉴커먼 기관은 한 번 밀 때마다 실린더에 찬물을 뿌려 식혔어요. 그러면 다시 데우느라 열을 거의 다 써요. 와트는 김만 다른 통으로 보내 식혔어요. 공장과 기차가 석탄으로 움직이기 시작했어요.',
        s: {i: 1, E: 1}, show: ['e'], lit: ['i', 'e'], fix: 1, ui: {},
      },
      {
        k: '디젤', h: '실린더 안에서 바로 태워<br>26%까지 올렸어요', p: '보일러로 김을 만드는 대신, 공기를 아주 세게 눌러 뜨겁게 만든 다음 연료를 뿜어 태워요. 1897년 시험에서 26%였어요. 지금은 절반 가까이 되는 것도 있어요.',
        s: {i: 2, E: 1}, show: ['e'], lit: ['i', 'e'], fix: 1, ui: {},
      },
      {
        k: '복합 화력', h: '버리는 열로 물을 끓여<br>한 번 더 돌려요', p: '석탄으로 김만 만드는 발전소는 40%쯤이에요. 가스 복합 화력은 가스 터빈이 버리는 뜨거운 기체로 물을 끓여 증기 터빈까지 돌려요. 그래서 60%를 넘는 곳도 있어요.',
        s: {i: 4, E: 1}, show: ['e'], lit: ['i', 'e'], fix: 1, ui: {},
      },
      {
        k: '연료', h: '같은 일을 하는데<br>석탄 28 kg이 0.35 kg이 됐어요', p: '1 kWh는 냉장고를 하루쯤 돌리는 에너지예요. 열효율이 높아지면 덜 태워도 되고, 나오는 이산화탄소도 줄어요.',
        s: {i: 3, E: 1}, lit: ['e', 'h', 'c'], fix: 1, ui: {pile: 1},
      },
      {
        k: '그런데', h: '열효율은 100배 넘게 올랐는데<br>이산화탄소는 훨씬 늘었어요', p: '기관이 좋아지고 값이 싸지자 공장, 기차, 자동차, 발전소가 온 세계로 퍼졌어요. 아낀 것보다 훨씬 많이 쓰게 된 거예요. 산업을 키운 열기관이 지구 온난화의 원인이기도 해요.',
        s: {i: 3, E: 1}, show: [], lit: [], fix: 1, ui: {world: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.E)} kWh의 일을 하면<br>이산화탄소가 ${kg(FC(s))} kg 나와요`, p: '기관과 필요한 일을 바꿔 보세요. 기관을 바꾸는 것과 덜 쓰는 것 가운데 무엇이 이산화탄소를 더 줄일까요?',
        s: {i: 3, E: 5}, b: {i: 0, E: 1}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '10 kWh를 쓰면서 이산화탄소를<br>5 kg 아래로 줄여 보세요', p: '기관을 고르고 확인을 눌러 보세요.',
            s: {i: 2, E: 10}, b: {i: 2, E: 10}, show: ['e'], fix: ['E'], ui: {}, btn: '확인', ok: m => FC(m.s) < 5, yes: '맞았어요. 3.4 kg이에요', yp: '열효율이 가장 높고, 천연가스는 같은 열을 낼 때 석탄보다 이산화탄소가 적게 나와요. 그래도 0은 아니에요.',
            no: ({s}) => `이산화탄소가 ${kg(FC(s))} kg 나와요. 열효율이 더 높아야 해요.`,
          },
          {
            h: '40% 발전소를 60%로 바꾸면<br>연료는 얼마나 줄까요?', p: '같은 연료로 똑같은 양의 전기를 만들어요.',
            s: {i: 3, E: 1}, b: {i: 3, E: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {swap: 1}, after: {swap: 2}, ask: ['20%가 줄어든다', '3분의 1이 줄어든다', '절반으로 줄어든다'], ok: 1,
            yes: '맞았어요. 3분의 1이 줄어요', yp: '전기 1을 만드는 데 2.5를 태우다가 1.67만 태우면 돼요. 3에서 2로 줄어드는 셈이에요.',
            why: ['60에서 40을 뺐어요. 전기 1을 만들려면 얼마를 태워야 하는지 나눠 보세요.', '', '열효율이 2배가 됐다면 절반이 돼요. 40%에서 60%는 1.5배예요.'],
          },
          {
            h: '전기차는 이산화탄소를<br>전혀 내보내지 않을까요?', p: '전기차에는 배기관이 없어요. 전기는 발전소에서 와요.',
            s: {i: 3, E: 1}, b: {i: 3, E: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ev: 1}, after: {ev: 2}, ask: ['전혀 내보내지 않는다', '휘발유차와 똑같이 내보낸다', '전기를 만드는 방법에 따라 다르다'], ok: 2,
            yes: '맞았어요. 전기를 어떻게 만드느냐에 달렸어요', yp: '석탄으로 만든 전기 1 kWh에는 이산화탄소 약 0.85 kg, 가스 복합 화력은 약 0.34 kg이 따라와요. 바람과 햇빛은 발전할 때 내보내지 않아요.',
            why: ['달릴 때는 그래요. 그 전기를 만들 때도 생각해 보세요.', '발전소는 자동차 엔진보다 열효율이 높고, 바람이나 햇빛으로 만들기도 해요.', ''],
          },
        ],
      },
    ],
    touch() {},
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.pile) piles(g, w, h, m); else if (ui.world) world(g, w, h, m); else if (ui.swap) swap(g, w, h, m, ui.swap === 2); else if (ui.ev) ev(g, w, h, m, ui.ev === 2); else museum(g, w, h, m, {q: ui.q});
      veil(g, A.x0, h, '254,253,252');
    },
  };
  Flow.add('M24-01', {parts: [motor, past]});
})();
