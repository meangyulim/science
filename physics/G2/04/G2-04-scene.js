/* G2-04 전기 쌍극자
   ① 만드는 장: +10 nC 과 −10 nC 구슬을 막대 양 끝에 붙였다. 멀리서는 두 전기장이 거의 지워지고 남은 것이 거리의 세제곱으로 줄어든다.
   ② 돌림힘: 고른 전기장 속에서 짝힘이 막대를 돌린다. 전자레인지 속 물 분자와 빗에 끌려오는 종이까지. 계산은 G2-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_04;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2} = Math;
  const POS = '#dd5644', NEG = '#2f6fc4', PT = '#b8402f', NT = '#2360c4', EF = C.plum, WHERE = '#4d5f70', GAP = '#1f7f4c', GREY = '#76838f', VOL = C.blue, FO = C.orange, FOT = C.orangeT, TOR = C.plum, FLD = '#6a53b0';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const veil = (g, m, h, c = '249,248,254') => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 70, 0, x + 14, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 84, h); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const again = m => { m.t = 0; };
  const faint = (g, a, f) => { if (a < .02) return; g.save(); g.globalAlpha *= a; f(); g.restore(); };
  /* 마찰 없이 오가는 막대: θ″ = −w² sinθ. deg 에서 가만히 놓은 뒤 t 초의 각도. 한 번 오가는 시간 P 마다 되풀이하고 에너지는 그대로다 */
  const PEND = {};
  const pend = (deg, w) => {
    const id = deg + '/' + w.toFixed(3);
    if (PEND[id]) return PEND[id];
    const h = 1 / 240, F = a => -w * w * sin(a), out = [deg]; let a = deg * PI / 180, v = 0, P = 0;
    for (let i = 1; i < 240 * 40 && !P; i++) { const k1 = v, l1 = F(a), k2 = v + l1 * h / 2, l2 = F(a + k1 * h / 2), k3 = v + l2 * h / 2, l3 = F(a + k2 * h / 2), k4 = v + l3 * h, l4 = F(a + k3 * h), u = v; a += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; v += h * (l1 + 2 * l2 + 2 * l3 + l4) / 6; out.push(a * 180 / PI); if (u > 0 && v <= 0) P = i * h; }
    return (PEND[id] = {P: P || 40, f: t => out[min(out.length - 1, round(max(0, t) % (P || 40) / h))]});
  };
  const clip = (g, x, y, w, h, f, r = 0) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fillStyle = c; g.fill(); };
  const sign = (g, x, y, r, q, c = '#fff', w) => { w = w || max(1.4, r * .4); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const tone = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join()})`;
  const globe = (g, x, y, r, q) => { const col = q > 0 ? [221, 86, 68] : [47, 111, 196], s = g.createRadialGradient(x - r * .36, y - r * .42, r * .06, x, y, r * 1.04); s.addColorStop(0, '#fff'); s.addColorStop(.32, tone([214, 221, 228], col, .72)); s.addColorStop(1, tone([120, 131, 142], col, .9)); pen.dot(g, x, y, r, s); sign(g, x, y, r * .48, q); };
  const room = (g, w, h, m, by) => { pen.fade(g, 0, 0, w, h, '#e6dff6', '#f8f6fd'); if (by) { pen.fade(g, 0, by, w, h - by, '#e3d2b6', '#d3bf9e'); g.fillStyle = '#c2ab86'; g.fillRect(0, by, w, m.small ? 2 : 3); } veil(g, m, h); };
  /* 막대 양 끝에 구슬. a 는 − 에서 + 로 향하는 각(위가 +) */
  const dumb = (g, x, y, L, r, a = 0, o = {}) => { const u = cos(a) * L / 2, v = -sin(a) * L / 2; pen.line(g, [[x - u, y - v], [x + u, y + v]], '#a9c9dc', r * .62); pen.line(g, [[x - u, y - v - r * .1], [x + u, y + v - r * .1]], 'rgba(255,255,255,.75)', r * .16); globe(g, x - u, y - v, r, -1); globe(g, x + u, y + v, r, 1); return [[x + u, y + v], [x - u, y - v]]; };

  /* ══ 1. 만드는 전기장 ══ */
  const net = s => M.left(s.r, s.d);
  const geo = (m, lo = -9, hi = 88) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 30), by = h - (small ? 26 : 46), k = (x1 - x0) / (hi - lo), cy = by - (small ? 34 : 84); return {x0, x1, by, k, cy, top: A.y0 + (small ? 4 : 14), X: r => x0 + (r - lo) * k, R: small ? 7 : 12.5}; };
  /* 책상 위의 자와 받침대에 얹은 막대 */
  const desk = (g, m, G, d, o = {}) => {
    const {small} = m, {X, by, cy, k} = G, z = small ? .5 : 1, yb = o.by || by, y = o.y || cy;
    if (o.rule !== 0) { pen.box(g, X(0) - 6 * z, yb + 7 * z, X(85) - X(0) + 12 * z, (small ? 30 : 26) * z, 3 * z, '#f3e3b8'); for (let r = 0; r <= 85; r += 5) pen.line(g, [[X(r), yb + 7 * z], [X(r), yb + (r % 20 ? 12 : 16) * z]], '#8a6a46', r % 20 ? 1 : 1.6); for (const r of [20, 40, 60, 80]) pen.text(g, r === 80 ? '80 cm' : `${r}`, X(r), yb + (small ? 13 : 25), small ? 12 : 14, {halo: 0, c: '#6b4d2c', w: 600}); }
    pen.box(g, X(0) - 24 * z, yb - 8 * z, 48 * z, 8 * z, 3, '#7d8996'); pen.line(g, [[X(0), yb - 6 * z], [X(0), y]], '#b5d5e6', 9 * z);
    dumb(g, X(0), y, d * k, (o.R || G.R), 0);
  };
  const probe = (g, m, G, r, o = {}) => { const {small} = m, x = G.X(r), y = o.y || G.cy, yb = o.by || G.by; pen.line(g, [[x, y], [x, yb]], o.c || '#5d6b78', small ? 1.6 : 2.6); pen.box(g, x - (small ? 6 : 11), yb - (small ? 3 : 5), small ? 12 : 22, small ? 3 : 5, 2, o.c || '#5d6b78'); pen.dot(g, x, y, small ? 4.6 : 7.5, '#fff'); pen.dot(g, x, y, small ? 3.2 : 5.2, o.c || C.ink); };
  /* 전기장 둘: 위는 + 가 미는 쪽, 아래는 − 가 당기는 쪽 */
  const two = (g, m, G, r, d, k, u = 0) => {
    const {small} = m, x = G.X(r), y = G.cy, q = small ? 5 : 9;
    /* u: − 의 화살표를 + 의 머리로 옮긴 정도. 다 옮기면 그 끝까지가 남은 몫이다 */
    if (u > 0) { const a = M.plus(r, d) * k, b = M.minus(r, d) * k; pen.arrow(g, x, y - q, x + a, y - q, POS, small ? 3.6 : 6); pen.arrow(g, x + a * u, y + q, x + a * u - b, y + q, NEG, small ? 3.6 : 6); if (u > .97) pen.arrow(g, x, y, x + a - b, y, EF, small ? 4.4 : 7); return; } pen.arrow(g, x, y - q, x + M.plus(r, d) * k, y - q, POS, small ? 3.6 : 6); pen.arrow(g, x, y + q, x - M.minus(r, d) * k, y + q, NEG, small ? 3.6 : 6);
  };
  /* 빼기 막대: 빨강에서 파랑만큼 지우면 보라가 남는다 */
  const minusBar = (g, m, x, y, W, r, d, full, o = {}) => {
    const {small, fs} = m, a = M.plus(r, d), b = M.minus(r, d), n = a - b, k = W / full, bh = small ? 14 : 26, gap = small ? 4 : 8, px = small ? 13 : 16, on = o.u ?? 1, in1 = a * k > (small ? 118 : 190);
    pen.box(g, x, y, a * k, bh, 3, POS); pen.box(g, x + mix(0, n * k, on), y + bh + gap, b * k * 1, bh, 3, NEG);
    if (on > .95) { pen.box(g, x, y + (bh + gap) * 2, max(2, n * k), bh, 3, EF); for (const q of [n * k, a * k]) pen.line(g, [[x + q, y - 3], [x + q, y + (bh + gap) * (q === a * k ? 2 : 3) - gap + 3]], 'rgba(77,95,112,.55)', 1.4, [4, 4]); }
    const t = [small ? `+의 몫 ${num(a)}` : `+가 미는 ${num(a)} V/m`, small ? `−의 몫 ${num(b)}` : `−가 당기는 ${num(b)} V/m`, small ? `남은 ${num(n)}` : `남은 ${num(n)} V/m`];
    pen.text(g, t[0], in1 ? x + a * k / 2 : x + a * k + (small ? 7 : 14), y + bh / 2 + .5, px, {al: in1 ? 'center' : 'left', halo: 0, w: 600, c: in1 ? '#fff' : PT});
    if (on > .95) { pen.text(g, t[1], b * k > (small ? 118 : 190) ? x + n * k + b * k / 2 : x + a * k + (small ? 7 : 14), y + bh * 1.5 + gap + .5, px, {al: b * k > (small ? 118 : 190) ? 'center' : 'left', halo: 0, w: 600, c: b * k > (small ? 118 : 190) ? '#fff' : NT}); pen.text(g, t[2] + (o.per ? `, ${o.per}` : ''), x + n * k + (small ? 7 : 14), y + bh * 2.5 + gap * 2 + .5, px + (small ? 0 : 1), {al: 'left', halo: 0, w: 600, c: EF}); }
    return y + (bh + gap) * 3;
  };
  const RAMP = {p: [[247, 244, 252], [244, 199, 190], [226, 110, 92], [196, 62, 46]], n: [[247, 244, 252], [190, 212, 242], [104, 153, 218], [44, 98, 184]]};
  const shade = (v, cap) => { const L = v >= 0 ? RAMP.p : RAMP.n, u = clamp(abs(v) / cap, 0, 1) ** .55 * 3, i = min(2, floor(u)); return L[i].map((c, j) => mix(c, L[i + 1][j], u - i)); };
  /* 전위를 색으로 칠한 지도. 화면의 가운데가 막대의 가운데, 1 cm 가 z px */
  const atlas = {};
  const map = (g, m, x0, y0, W, H, cx, cy, z, d) => {
    const n = m.small ? 220 : 340, k = max(1, round(n * H / W)), key = [n, k, W, H, cx, cy, z, d].map(v => v.toFixed(1)).join(), cvs = atlas.cv || (atlas.cv = document.createElement('canvas'));
    if (atlas.key !== key) { atlas.key = key; cvs.width = n; cvs.height = k; const c = cvs.getContext('2d'), im = c.createImageData(n, k), D = im.data; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const x = (x0 + (i + .5) / n * W - cx) / z, y = (cy - y0 - (j + .5) / k * H) / z, v = 9000 * (1 / max(1, hypot(x - d / 2, y)) - 1 / max(1, hypot(x + d / 2, y))), b = shade(v, 900), p = 4 * (j * n + i); D[p] = b[0]; D[p + 1] = b[1]; D[p + 2] = b[2]; D[p + 3] = 255; } c.putImageData(im, 0, 0); }
    g.drawImage(cvs, x0, y0, W, H);
  };
  const LINES = {}, lines = d => LINES[d] || (LINES[d] = Array.from({length: 18}, (_, i) => M.trace((i + .5) / 18 * 2 * PI, d)).flatMap(p => { const [x, y] = p.at(-1); return hypot(x + d / 2, y) < 1 ? [p] : [p, p.map(([a, b]) => [-a, b]).reverse()]; }));
  const streams = (g, m) => {
    const {A, w, h, small, ui, fs} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 24), y0 = A.y0, y1 = h - (small ? 6 : 18), W = x1 - x0, H = y1 - y0, z = W / 62, cx = x0 + W / 2, cy = y0 + H / 2, on = ui.open === 2;
    clip(g, x0, y0, W, H, () => {
      if (on) map(g, m, x0, y0, W, H, cx, cy, z, 4); else pen.fade(g, x0, y0, W, H, '#fdfcff', '#efeaf9');
      /* 선을 + 에서 그려 나가 − 까지 잇는다 */
      const grow = on && !still ? key(m.t, [[0, 0], [.3, 0], [3.2, 1], [9, 1], [9.01, 0]]) : 1, old = on && !still ? clamp((m.t - 9) * 2, 0, 1) : 0;
      if (on) for (const p of lines(4)) { const all = p.map(([a, b]) => [cx + a * z, cy - b * z]), loop = hypot(p.at(-1)[0] + 2, p.at(-1)[1]) < 1 && p[0][0] > 0, k = loop ? grow : p[0][0] > 0 && hypot(...p[0]) < 5 ? clamp(grow * 2, 0, 1) : clamp(grow * 2 - 1, 0, 1); if (old && k < 1) pen.line(g, all, 'rgba(90,60,140,.2)', small ? 1.4 : 2.2); if (k <= 0) continue; const far = loop ? 1e9 : W * .72, seen = all.filter(([a, b]) => hypot(a - cx, b - cy) < far), q = k < 1 ? seen.slice(0, max(2, round(seen.length * k))) : all; pen.line(g, q, 'rgba(90,60,140,.62)', small ? 1.4 : 2.2); for (const s of [6, 15, 27]) { const i = p[0][0] > 0 ? q.findIndex(([a, b]) => hypot(a - cx, b - cy) > s * z) : q.findLastIndex(([a, b]) => hypot(a - cx, b - cy) > s * z); if (i > 2 && i < q.length - 3) { const a = atan2(q[i + 1][1] - q[i - 1][1], q[i + 1][0] - q[i - 1][0]), t = small ? 5 : 8; pen.area(g, [[q[i][0] + cos(a) * t, q[i][1] + sin(a) * t], [q[i][0] - cos(a - .6) * t, q[i][1] - sin(a - .6) * t], [q[i][0] - cos(a + .6) * t, q[i][1] - sin(a + .6) * t]], EF); } } }
      else for (const [a, b] of [[-22, 8], [-12, -10], [13, 10], [22, -8], [0, 12.5], [-24, -9]]) pen.text(g, '?', cx + a * z, cy - b * z * (small ? .8 : 1), small ? 18 : 30, {halo: 0, c: '#a99bd0', w: 600});
    }, small ? 10 : 16);
    /* 예상: 따로 있던 두 전하가 다가와 짝을 이룬다 */
    const gap = on || still ? 0 : key(m.t, [[0, 1], [.8, 1], [2.8, 0], [6.4, 0], [7.8, 1]]) * (small ? 58 : 130);
    if (gap > .5) { globe(g, cx - 2 * z * (small ? 1.25 : 1) - gap, cy, small ? 9 : 17, -1); globe(g, cx + 2 * z * (small ? 1.25 : 1) + gap, cy, small ? 9 : 17, 1); } else dumb(g, cx, cy, 4 * z * (small ? 1.25 : 1), small ? 9 : 17, 0);
    if (!on) { pen.chip(g, '−10 nC', cx - (small ? 34 : 66) - gap, cy + (small ? 25 : 46), fs, {c: NT}); pen.chip(g, '+10 nC', cx + (small ? 34 : 66) + gap, cy + (small ? 25 : 46), fs, {c: PT}); }
    veil(g, m, h);
  };
  /* 전하 하나와 쌍극자가 2배씩 멀어질 때 */
  const race = (g, m) => {
    const {small, fs, h, w, A} = m, G = geo(m, -9, 92), H = h - A.y0, L = small ? 58 : 126, now = still ? 80 : key(m.t, [[0, 20], [1.1, 20], [2.7, 40], [3.9, 40], [5.7, 80], [10.6, 80]]), rows = [[A.y0 + H * .44, 0, ['1', '¼', '1/16']], [h - (small ? 26 : 46), 1, ['1', '약 1/8', '약 1/64']]];
    rows.forEach(([yb, two, T]) => {
      const y = yb - (small ? 30 : 68), z = small ? .5 : 1;
      if (!two) { pen.box(g, G.X(-9), yb, G.X(92) - G.X(-9), small ? 4 : 8, 3, '#c9b58f'); pen.box(g, G.X(0) - 24 * z, yb - 8 * z, 48 * z, 8 * z, 3, '#7d8996'); pen.line(g, [[G.X(0), yb - 6 * z], [G.X(0), y]], '#b5d5e6', 9 * z); globe(g, G.X(0), y, G.R * 1.12, 1); } else desk(g, m, G, 4, {});
      const yy = two ? G.cy : y;
      const ratio = r => (two ? M.left(r, 4) / M.left(20, 4) : M.one(r) / M.one(20)), back = m.t % 10.6 > 9.8;
      [20, 40, 80].forEach((r, i) => { const e = ratio(r), x = G.X(r), lit = still || !i || (now >= r - .4 && !back); pen.dot(g, x, yy, small ? 3.4 : 5.5, C.ink); if (!lit) return; if (e * L > 3) pen.line(g, [[x, yy], [x + e * L * .7, yy]], two ? EF : POS, small ? 4 : 7); if (e * L > 6) pen.arrow(g, x, yy, x + e * L, yy, two ? EF : POS, small ? 4 : 7); else pen.line(g, [[x, yy], [x + max(2, e * L), yy]], two ? EF : POS, small ? 4 : 7); pen.chip(g, T[i], x + (i ? 0 : e * L / 2), yy - (small ? 17 : 30), small ? 13 : 17, {c: two ? EF : PT, W: w}); });
      /* 두 줄에서 재는 점이 함께 멀어진다 */
      if (!still && !back && ![20, 40, 80].some(r => abs(now - r) < .4)) { const x = G.X(now), e = ratio(now) * L; pen.dot(g, x, yy, small ? 4.4 : 7, '#fff'); pen.dot(g, x, yy, small ? 3 : 5, C.ink); if (e > 2) pen.arrow(g, x, yy, x + max(3.2, e), yy, two ? EF : POS, small ? 4 : 7); }
    });
    pen.text(g, small ? '전하 하나' : '전하 하나, +10 nC', G.X(-7), rows[0][0] - (small ? 57 : 124), small ? 13 : 16, {al: 'left', w: 600, c: PT}); pen.text(g, small ? '쌍극자' : '쌍극자, +10 nC과 −10 nC', G.X(-7), G.cy - (small ? 24 : 46), small ? 13 : 16, {al: 'left', w: 600, c: EF});
    if (!small) pen.text(g, '20 cm에서의 길이를 같게 맞춰 그렸어요', G.x1, A.y0 + 20, 14, {al: 'right', c: C.soft});
  };
  /* 곱이 같으면 멀리서는 같다 */
  const twins = (g, m) => {
    const {small, fs, h, w, A} = m, G = geo(m, -9, 66), H = h - A.y0, z = small ? .5 : 1, rows = [[A.y0 + H * .45, 8, 10, 230], [h - (small ? 14 : 40), 4, 20, 226]];
    /* 아래 막대: 간격을 줄이는 만큼 전하를 늘려 곱을 그대로 둔다 */
    if (!still) { const d = key(m.t, [[0, 8], [1.2, 8], [3.8, 4], [8.4, 4], [9.8, 8]]); rows[1] = [rows[1][0], d, 80 / d, M.left(40, d) * 8 / d]; }
    rows.forEach(([yb, d, q, e], i) => {
      const y = yb - (small ? 42 : 92), k = G.k * (small ? 1 : 1); if (!i) pen.box(g, G.X(-9), yb, G.X(66) - G.X(-9), small ? 4 : 8, 3, '#c9b58f');
      pen.box(g, G.X(0) - 24 * z, yb - 8 * z, 48 * z, 8 * z, 3, '#7d8996'); pen.line(g, [[G.X(0), yb - 6 * z], [G.X(0), y]], '#b5d5e6', 9 * z); dumb(g, G.X(0), y, d * k, G.R * mix(1.05, 1.4, clamp((q - 10) / 10, 0, 1)), 0);
      const yl = y + (small ? 17 : 34); pen.span(g, G.X(-d / 2), yl, G.X(d / 2), yl, GAP, small ? 1.8 : 2.6, small ? 3 : 5);
      pen.chip(g, `±${trim(q, 1)} nC × ${trim(d, 1)} cm`, G.X(0) + (small ? 36 : 74), y + (small ? 19 : 38), small ? 13 : 16, {al: 'left', c: GAP});
      const x = G.X(40), L = small ? 44 : 96; pen.dot(g, x, y, small ? 3.6 : 6, C.ink); pen.arrow(g, x, y, x + L * e / 230, y, EF, small ? 4 : 7);
      pen.box(g, x + L + 14 * z, y - 25 * z, small ? 68 : 128, 50 * z, 8 * z, '#4a5966'); pen.box(g, x + L + 22 * z, y - 18 * z, (small ? 68 : 128) - 16 * z, 36 * z, 4 * z, '#dff0dc'); pen.text(g, `${num(e)} V/m`, x + L + 14 * z + (small ? 34 : 64), y + .5, small ? 13 : 20, {halo: 0, w: 600, c: '#1e4030'});
      if (!small && !i) pen.text(g, '40 cm', x, y + 26, 15, {c: WHERE, w: 600});
    });
  };
  /* 둘레를 돌며 전위 재기 */
  const STOP = [[0, 0], [1.6, 0], [3.4, 60], [5, 60], [6.2, 90], [8.2, 90], [10.6, 180], [12.2, 180], [15.4, 360]];
  const round0 = t => { if (still) return 60; const u = t % 15.6; for (let i = 1; i < STOP.length; i++) if (u <= STOP[i][0]) return mix(STOP[i - 1][1], STOP[i][1], ease((u - STOP[i - 1][0]) / (STOP[i][0] - STOP[i - 1][0]))); return 360; };
  const orbit = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 24), y0 = A.y0, y1 = h - (small ? 6 : 18), side = small ? 118 : (x1 - x0) * .34, W = x1 - x0 - side - (small ? 6 : 16), H = y1 - y0, cx = x0 + W / 2, cy = y0 + H / 2, z = min(W, H) / 53, th = round0(m.t), a = th * PI / 180, v = M.voltFar(20, 4, a), R = 20 * z;
    clip(g, x0, y0, W, H, () => map(g, m, x0, y0, W, H, cx, cy, z, 4), small ? 10 : 16);
    pen.line(g, [[cx, cy - R * 1.18], [cx, cy + R * 1.18]], 'rgba(80,70,120,.55)', small ? 1.4 : 2, [6, 5]);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = 'rgba(77,95,112,.6)'; g.lineWidth = small ? 1.4 : 2; g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]);
    const px = cx + R * cos(a), py = cy - R * sin(a); pen.line(g, [[cx, cy], [px, py]], WHERE, small ? 1.6 : 2.4);
    if (th > 6 && th < 352) { g.beginPath(); g.arc(cx, cy, R * .42, -a, 0); g.strokeStyle = WHERE; g.lineWidth = small ? 1.4 : 2; g.stroke(); }
    dumb(g, cx, cy, 4 * z * 1.3, small ? 7 : 13, 0);
    pen.dot(g, px, py, small ? 6 : 10, '#fff'); pen.dot(g, px, py, small ? 4 : 7, VOL); pen.chip(g, `${num(v)} V`, clamp(px + cos(a) * (small ? 5 : 10), x0 + (small ? 30 : 50), x0 + W - (small ? 30 : 48)), py + (sin(a) >= -.02 ? -1 : 1) * (small ? 18 : 30), fs + (small ? 0 : 2), {c: VOL});
    /* 각도마다의 전위 */
    const gx = x1 - side, gw = side; card(g, gx, y0, gw, H); const l = gx + (small ? 30 : 48), r = x1 - (small ? 8 : 20), t = y0 + (small ? 30 : 50), b = y1 - (small ? 32 : 52), X = q => mix(l, r, q / 360), Y = q => mix((t + b) / 2, t, q / 96);
    pen.text(g, '전위 (V)', gx + (small ? 8 : 14), y0 + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: VOL});
    for (const q of [-90, 0, 90]) { pen.line(g, [[l, Y(q)], [r, Y(q)]], q ? '#e9edf2' : '#8b97a2', q ? 1.2 : 1.8); pen.text(g, num(q), l - 5, Y(q), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, Array.from({length: 91}, (_, i) => [X(i * 4), Y(90 * cos(i * 4 * PI / 180))]), 'rgba(35,96,196,.28)', small ? 2.4 : 4); pen.line(g, Array.from({length: max(2, round(th / 4) + 1)}, (_, i) => [X(min(th, i * 4)), Y(90 * cos(min(th, i * 4) * PI / 180))]), VOL, small ? 2.6 : 4.4);
    pen.dot(g, X(th), Y(v), small ? 4.4 : 7.5, VOL); for (const q of small ? [90, 270] : [0, 90, 180, 270]) { pen.line(g, [[X(q), Y(0) - 3], [X(q), Y(0) + 3]], '#8b97a2', 1.4); pen.text(g, `${q}°`, X(q), b + (small ? 13 : 20), small ? 13 : 14, {halo: 0, c: C.soft}); }
    veil(g, m, h);
  };
  /* 심장도 쌍극자: 두 손목의 전극 */
  const chest = (g, m) => {
    const {A, w, h, small, fs, ui} = m, on = ui.heart === 2, x0 = A.x0, W = w - x0, H = h - A.y0, cx = x0 + W * (small ? .33 : .36), cy = A.y0 + H * (small ? .56 : .55), z = H / 430, t = still ? .8 : m.t, a = on ? -PI / 2 + (PI / 2) * ease((sin(t * .9 - PI / 2) + 1) / 2) : -PI / 2, v = cos(a), P = (x, y) => [cx + x * z, cy + y * z];
    pen.fade(g, 0, 0, w, h, '#e4eaf6', '#f8f9fd'); veil(g, m, h, '250,251,254');
    /* 윗몸과 팔 */
    const sk = '#f2cba8'; g.beginPath(); g.moveTo(...P(-36, -118)); g.bezierCurveTo(...P(-120, -112), ...P(-150, -80), ...P(-176, 60)); g.lineTo(...P(-150, 70)); g.bezierCurveTo(...P(-132, -10), ...P(-118, -20), ...P(-108, -40)); g.lineTo(...P(-96, 200)); g.lineTo(...P(96, 200)); g.lineTo(...P(108, -40)); g.bezierCurveTo(...P(118, -20), ...P(132, -10), ...P(150, 70)); g.lineTo(...P(176, 60)); g.bezierCurveTo(...P(150, -80), ...P(120, -112), ...P(36, -118)); g.closePath(); g.fillStyle = '#8fb6dd'; g.fill();
    pen.box(g, ...P(-26, -160), 52 * z, 56 * z, 14 * z, sk); pen.dot(g, ...P(0, -186), 46 * z, sk); g.beginPath(); g.arc(...P(0, -194), 48 * z, PI, 0); g.fillStyle = '#4b3526'; g.fill();
    for (const s of [-1, 1]) { pen.line(g, [P(s * 163, 66), P(s * 168, 112)], sk, 24 * z); pen.dot(g, ...P(s * 169, 124), 17 * z, sk); pen.box(g, cx + s * 166 * z - 15 * z, cy + 84 * z, 30 * z, 17 * z, 4 * z, s < 0 ? '#33404b' : '#c23a2b'); }
    /* 심장 */
    const hx = cx + 14 * z, hy = cy - 16 * z, q = 1 + (still ? 0 : .05 * max(0, sin(t * 5.4))); g.save(); g.translate(hx, hy); g.scale(z * q, z * q); g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-54, 8, -46, -40, -16, -38); g.bezierCurveTo(-4, -38, 0, -28, 2, -22); g.bezierCurveTo(6, -36, 20, -42, 32, -32); g.bezierCurveTo(54, -12, 36, 18, 0, 44); g.closePath(); g.fillStyle = 'rgba(200,60,70,.9)'; g.fill(); g.restore();
    const L = 62 * z; pen.line(g, [[hx - cos(a) * L, hy + sin(a) * L], [hx + cos(a) * L * .7, hy - sin(a) * L * .7]], '#fff', small ? 6 : 11); pen.arrow(g, hx - cos(a) * L, hy + sin(a) * L, hx + cos(a) * L, hy - sin(a) * L, EF, small ? 4 : 7); sign(g, hx + cos(a) * L * 1.32, hy - sin(a) * L * 1.32, small ? 4 : 7, 1, PT, small ? 2 : 3); sign(g, hx - cos(a) * L * 1.32, hy + sin(a) * L * 1.32, small ? 4 : 7, -1, NT, small ? 2 : 3);
    /* 기계 */
    const mw = small ? 118 : W * .3, mh = small ? 104 : 190, mx = w - mw - (small ? 8 : 38), my = A.y0 + H * (small ? .2 : .24), yv = my + mh * .42, iy = mx + mw * .1;
    for (const s of [-1, 1]) { const [ex, ey] = P(s * 166, 92); g.beginPath(); g.moveTo(ex, ey + 6 * z); g.bezierCurveTo(ex, ey + 118 * z, mx - 30, h - (s < 0 ? 8 : 18), mx + mw * (s < 0 ? .56 : .4), my + mh); g.strokeStyle = s < 0 ? '#33404b' : '#c23a2b'; g.lineWidth = small ? 1.8 : 3; g.stroke(); }
    pen.box(g, mx, my, mw, mh, small ? 8 : 14, '#4a5966'); pen.box(g, mx + mw * .06, my + mh * .08, mw * .88, mh * .66, small ? 4 : 8, '#10231c');
    const sx = mx + mw * .1, sw = mw * .8, amp = mh * .24; if (on) { const n = 80, p = []; for (let i = 0; i <= n; i++) { const u = t - (1 - i / n) * 5, A2 = -PI / 2 + (PI / 2) * ease((sin(u * .9 - PI / 2) + 1) / 2); p.push([sx + sw * i / n, yv + mh * .06 - amp * cos(A2)]); } pen.line(g, p, '#7dffb0', small ? 2 : 3.4); pen.dot(g, ...p[n], small ? 3 : 5, '#e8fff2'); } else pen.text(g, '?', mx + mw / 2, yv, small ? 26 : 46, {halo: 0, c: '#7dffb0', w: 600});
    pen.text(g, on ? (abs(v) < .06 ? '0' : v > .94 ? '가장 큼' : '커지는 중') : '두 전극의 전위차', mx + mw / 2, my + mh * .87, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
    pen.line(g, [P(-160, 92), P(160, 92)], 'rgba(77,95,112,.45)', small ? 1.4 : 2, [6, 6]);
  };
  const fieldPart = {
    k: '만드는 장', nick: '쌍극자의 전기장', s: {r: 20, d: 4}, b: {r: 20, d: 4}, act: 'r', cols: '1.05fr 1.1fr 1.25fr',
    n: {
      r: {i: 1, at: [0, 0], n: '막대 가운데에서 거리', u: 'cm', min: 20, max: 80, step: 5, x0: 15, c: WHERE},
      d: {i: 1, at: [0, 1], n: '두 전하의 간격', u: 'cm', min: 1, max: 8, step: 1, x0: 0, c: GAP},
      P: {at: [1, 0], n: '+가 만든 전기장', u: 'V/m', c: PT, f: s => M.plus(s.r, s.d), e: s => `90 ÷ (${trim((s.r - s.d / 2) / 100, 3)} m)²`},
      N: {at: [1, 1], n: '−가 만든 전기장', u: 'V/m', c: NT, f: s => M.minus(s.r, s.d), e: s => `90 ÷ (${trim((s.r + s.d / 2) / 100, 3)} m)²`},
      E: {at: [2, .5], n: '지워지고 남은 전기장', u: 'V/m', c: EF, f: net, e: s => `${tint(PT, num(M.plus(s.r, s.d)))} − ${tint(NT, num(M.minus(s.r, s.d)))}`, fmt: v => num(v), tag: (s, b) => { const k = net(s) / net(b); return abs(k - 1) < .005 ? '그대로' : k < .2 ? `약 1/${num(1 / k)}` : `${trim(k, 2)}배`; }},
    },
    l: [['r', 'P', '제곱으로 줄어요'], ['d', 'P'], ['r', 'N'], ['d', 'N'], ['P', 'E'], ['N', 'E', '방향이 반대라 빼요']],
    steps: [
      {
        k: '예상', h: '+와 −가 나란히 붙어 있어요.<br>둘레의 전기장은 어떨까요?', p: '크기가 같은 두 전하라서 모두 더하면 0이에요. 이렇게 짝을 이룬 것을 <b>전기 쌍극자</b>라고 해요.',
        show: [], fix: 1, ui: {open: 1}, ask: ['전기장이 없다', '전하 하나와 같다', '약하지만 남는다'],
        a: {h: '다 지워지지 않고<br>약하게 남아요', show: ['E'], ui: {open: 2}, p: ['두 전하가 똑같은 자리에 있지 않아서 완전히 지워지지는 않아요. +에서 나온 선이 돌아서 −로 들어가요.', '+ 하나였다면 선이 사방으로 곧게 뻗어요. 여기서는 선이 돌아서 −로 들어가고 멀수록 빨리 약해져요.', '맞아요. 두 전하의 자리가 조금 달라서 다 지워지지는 않아요. +에서 나온 선이 돌아서 −로 들어가요.']},
        go: '얼마나 남을까요?',
      },
      {
        k: '빼기', h: '가까운 쪽이 조금 더 세서<br>그 차이만큼 남아요', p: '20 cm 자리에서 +까지는 18 cm, −까지는 22 cm예요. +는 2778만큼 밀고 −는 1860만큼 당겨요. 방향이 반대라서 918 V/m만 남아요.',
        s: {r: 20, d: 4}, show: ['P', 'N', 'E'], fix: 1, ui: {bar: 1, sweep: 1},
      },
      {
        k: '비율', h: '멀어질수록 두 전기장이<br>더 비슷해져요', p: '20 cm에서는 하나의 세기에서 약 40%가 남았는데 40 cm에서는 약 20%만 남아요. 4 cm의 차이가 먼 곳에서는 점점 하찮아지거든요.',
        s: {r: 40, d: 4}, b: {r: 20, d: 4}, lit: ['r', 'P', 'N', 'E'], fix: 1, ui: {pair: 1},
      },
      {
        k: '세제곱', h: '2배 멀어지면 전하 하나는 ¼,<br>쌍극자는 약 ⅛이 돼요', p: '하나의 세기가 ¼로 줄고 그 가운데 남는 비율도 절반이 되니 ⅛이에요. 거리로 세 번 나눈 셈이라 세제곱에 반비례해요. <b>E ≈ 2kqd/r³</b>',
        s: {r: 40, d: 4}, b: {r: 20, d: 4}, lit: ['r', 'E'], fix: 1, ui: {race: 1},
      },
      {
        k: '모멘트', h: '멀리서는 전하와 간격의<br>곱만 보여요', p: '10 nC이 8 cm 벌어진 것과 20 nC이 4 cm 벌어진 것은 40 cm 밖에서 거의 같아요. 그래서 이 곱을 <b>쌍극자 모멘트 p = qd</b>라고 하고 쌍극자의 크기로 써요.',
        s: {r: 40, d: 8}, b: {r: 40, d: 4}, act: 'd', lit: ['d', 'E'], fix: 1, ui: {twins: 1},
      },
      {
        k: '방향', h: '전위는 앞에서 가장 높고<br>옆에서는 0이에요', p: '20 cm 떨어진 채 한 바퀴 돌아 봐요. 옆에서는 +와 −가 똑같이 멀어 전위가 지워져요. 비스듬하면 cosθ만큼이라 60°에서는 절반인 45 V예요. <b>V ≈ kp cosθ/r²</b>',
        s: {r: 20, d: 4}, b: {r: 20, d: 4}, show: ['P', 'N', 'E'], lit: ['r'], fix: 1, ui: {orbit: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.r)} cm 떨어진 곳에<br>${num(net(s))} V/m가 남아요`, p: 'P를 끌어 거리를 바꾸고 두 전하의 간격도 바꿔 보세요. 간격이 넓을수록 덜 지워져요. <b>E ≈ 2kp/r³</b>',
        s: {r: 30, d: 4}, b: {r: 20, d: 4}, ui: {bar: 1, k: 1, join: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20 cm에서 918 V/m였어요.<br>60 cm로 가면 얼마일까요?', p: '두 전하의 간격은 4 cm 그대로예요. 거리만 3배가 됐어요.',
            s: {r: 20, d: 4}, b: {r: 20, d: 4}, show: [], fix: 1, ui: {jump: 1}, after: {jump: 2, bar: 1}, then: m => { m.t = 0; m.to({r: 60}, 900); }, ask: ['306 V/m', '102 V/m', '약 33 V/m'], ok: 2,
            yes: '맞았어요. 약 33 V/m예요', yp: '3 × 3 × 3 = 27로 나누면 918 ÷ 27 = 34예요. 정확히 빼도 267.5 − 234.1 = 33.4 V/m로 거의 같아요.',
            why: ['거리로 한 번만 나눈 값이에요. 하나의 전기장도 거리의 제곱으로 줄어요.', '전하가 하나일 때의 값이에요. 쌍극자는 남는 비율까지 줄어들어요.', ''],
          },
          {
            h: '심장의 쌍극자가 두 전극과<br>직각이면 심전도는 어떨까요?', p: '심장이 뛸 때 몸속에는 쌍극자가 생겨요. 보라 화살표가 −에서 +로 향하는 쌍극자이고, 두 손목의 전극이 전위차를 재요.',
            s: {r: 20, d: 4}, b: {r: 20, d: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {heart: 1}, after: {heart: 2}, then: m => { m.t = 0; }, ask: ['가장 크게 나온다', '0이 나온다', '방향과 상관없다'], ok: 1,
            yes: '맞았어요. 0이 나와요', yp: '두 전극이 모두 쌍극자의 옆에 있어서 전위가 같아요. 쌍극자가 전극 쪽으로 돌수록 cosθ만큼 커져요. 그래서 전극을 여러 곳에 붙여 심장 신호의 방향을 알아내요.',
            why: ['가장 큰 것은 쌍극자가 한쪽 전극을 똑바로 향할 때예요.', '', '둘레를 돌 때 전위가 어떻게 바뀌었는지 떠올려 보세요.'],
          },
          {
            h: '2배 먼 곳에서도 처음과 같은<br>세기가 되게 간격을 정하세요', p: '간격 1 cm일 때 20 cm에서 225 V/m였어요. 이제 P는 40 cm에 있어요.',
            s: {r: 40, d: 1}, b: {r: 40, d: 1}, act: 'd', show: [], fix: ['r'], ui: {want: 1}, btn: '확인', after: {want: 0, bar: 1, widen: 1}, then: again, ok: m => m.s.d === 8,
            yes: '맞았어요. 8 cm예요', yp: '거리가 2배면 8분의 1로 줄어드니 간격을 8배로 늘려야 해요. 694 − 465 = 230 V/m로 225 V/m와 거의 같아요.',
            no: ({s}) => (s.d === 4 ? `지금은 ${num(net(s))} V/m로 절반이에요. 4배로는 모자라요.` : s.d === 2 ? `지금은 ${num(net(s))} V/m예요. 거리가 2배라고 간격도 2배면 될까요?` : `지금은 ${num(net(s))} V/m예요. 2배 멀어지면 몇 분의 1이 되는지 떠올려 보세요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'r', x: G.X(m.s.r), y: G.cy, r: 36}]; },
    touch(m) { if (m.ui.join) m.t = 0; },
    pull(m, id, x) { const G = geo(m); m.t = 0; m.set({r: clamp(round((x - G.X(0)) / G.k / 5) * 5, 20, 80)}, 'r'); },
    draw(g, w, h, m) {
      const {ui, small, fs, A} = m, s = {...m.s}, G = geo(m), {X, by, cy, top} = G, T = m.t;
      /* 문제의 답: 거리를 3배로, 간격을 8배로 바꿔 가며 다시 본다 */
      if (ui.jump === 2 && !still) s.r = key(T, [[0, 20], [.8, 20], [3, 60], [7.8, 60], [9, 20]]);
      if (ui.widen && !still) s.d = key(T, [[0, 1], [.9, 1], [3.4, 8], [8, 8], [9.2, 1]]);
      if (ui.heart) return chest(g, m);
      room(g, w, h, m, ui.open || ui.orbit ? 0 : by);
      if (ui.open) return streams(g, m);
      if (ui.race) return race(g, m);
      if (ui.twins) return twins(g, m);
      if (ui.orbit) return orbit(g, m);
      const k = small ? .029 : .068, cx = X(-7), cw = G.x1 - cx, bw = cw - (small ? 24 : 60);
      desk(g, m, G, s.d);
      if (ui.pair) {
        const ch = cy - (small ? 18 : 34) - top; card(g, cx, top, cw, ch);
        /* P 가 20 cm 에서 40 cm 로 가는 동안 아랫줄의 막대가 줄고 남는 비율도 준다 */
        const now = still ? 40 : key(T, [[0, 20], [1.1, 20], [4, 40], [8.6, 40], [9.9, 20]]);
        const rows = [[20, '약 40%'], [now, `약 ${num(M.share(now, 4) * 100)}%`]]; rows.forEach(([r, p], i) => { const y = top + (small ? 8 : 18) + i * (ch / 2 - (small ? 1 : 2)); pen.text(g, `${num(r)} cm`, cx + (small ? 8 : 18), y + (small ? 25 : 46), small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: WHERE}); minusBar(g, m, cx + (small ? 52 : 92), y, bw - (small ? 40 : 60), r, 4, 2800, {per: p}); });
        if (now > 20.5 && now < 39.5) probe(g, m, G, 40, {c: '#b9c3cc'}); for (const r of now < 20.5 ? [20] : [20, now]) { probe(g, m, G, r); two(g, m, G, r, 4, k * .5); } return;
      }
      if (ui.want) {
        const ch = cy - (small ? 24 : 46) - top; card(g, cx, top, cw, ch); const y = top + ch / 2;
        [['처음', '간격 1 cm, 거리 20 cm', '225 V/m', 0], ['지금', `간격 ${num(s.d)} cm, 거리 40 cm`, '? V/m', 1]].forEach(([a, t, v, i]) => { const yy = y + (i ? 1 : -1) * ch * .22; pen.text(g, a, cx + (small ? 12 : 26), yy, small ? 14 : 18, {al: 'left', halo: 0, w: 600, c: i ? C.ink : GREY}); pen.text(g, t, cx + (small ? 50 : 86), yy, small ? 14 : 18, {al: 'left', halo: 0, c: i ? C.ink : GREY}); pen.text(g, v, cx + cw - (small ? 12 : 30), yy, small ? 18 : 28, {al: 'right', halo: 0, w: 600, c: i ? EF : GREY}); });
        probe(g, m, G, 20, {c: '#a7b1ba'}); probe(g, m, G, 40); pen.chip(g, 'P', X(40), cy - (small ? 15 : 24), fs, {}); return;
      }
      if (ui.jump === 1) { const ch = cy - (small ? 24 : 46) - top; card(g, cx, top, cw, ch); minusBar(g, m, cx + (small ? 12 : 30), top + ch / 2 - (small ? 26 : 50), bw, 20, 4, 2800); probe(g, m, G, 20); two(g, m, G, 20, 4, k); probe(g, m, G, 60, {c: '#8f7fc0'}); pen.text(g, '?', X(60) + (small ? 13 : 24), cy, small ? 18 : 30, {c: EF, w: 600}); return; }
      /* 빼기 막대와 P 의 두 화살표 */
      const ch = cy - (small ? 24 : ui.sweep ? 58 : 46) - top, u = ui.sweep && !still ? key(T, [[0, 0], [1.2, 0], [2.8, 1], [8.4, 1], [9.2, 0]]) : 1, join = still || m.hold || m.tw ? 0 : ui.sweep ? u : ui.join ? key(T, [[0, 0], [1.4, 0], [3, 1], [6.6, 1], [7.4, 0]]) : 0; card(g, cx, top, cw, ch);
      const full = max(2800, M.plus(s.r, s.d)); minusBar(g, m, cx + (small ? 12 : 30), top + ch / 2 - (small ? 26 : 50), bw, s.r, s.d, full, {u});
      probe(g, m, G, s.r); two(g, m, G, s.r, s.d, k, join); if (ui.k) for (const q of fieldPart.knobs(m)) pen.knob(g, q.x, q.y, WHERE, 'x', m.hot === 'r' || m.hold === 'r', small ? 10 : 13); else pen.chip(g, 'P', X(s.r) + (ui.sweep ? (small ? 15 : 26) : 0), cy + (small ? 20 : 36), small ? 13 : 16, {});
      if (ui.sweep) { const yy = cy - (small ? 15 : 28); pen.span(g, X(2), yy, X(20), yy, PT, small ? 1.6 : 2.4, small ? 3 : 5); pen.text(g, '18 cm', X(11), yy - (small ? 0 : 13), small ? 13 : 15, {c: PT, w: 600}); const y2 = cy + (small ? 15 : 28); pen.span(g, X(-2), y2, X(20), y2, NT, small ? 1.6 : 2.4, small ? 3 : 5); pen.text(g, '22 cm', X(9), y2 + (small ? 0 : 14), small ? 13 : 15, {c: NT, w: 600}); }
    },
  };

  /* ══ 2. 돌림힘 ══ 막대 10 cm, ±10 nC. th 는 전기장과 이루는 각(도), + 가 위 */
  const F = s => M.force(s.E), wide = s => M.width(s.th), T = s => M.torque(s.E, s.th);
  const geoT = (m, x0, x1) => { const {w, h, A, small} = m; x0 = x0 ?? A.x0 + (small ? 8 : 18); x1 = x1 ?? w - (small ? 8 : 34); const y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 24); return {x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, L: min((y1 - y0) * .58, (x1 - x0) * .42), z: small ? .5 : 1}; };
  const plates = (g, m, G, E, o = {}) => {
    const {small} = m, {x0, x1, y0, y1, z} = G, pw = 16 * z, n = clamp(round(E / 10), 1, 5) * 2 + 1, H = y1 - y0;
    for (const [x, q] of [[x0, 1], [x1 - pw, -1]]) { pen.box(g, x, y0, pw, H, 3 * z, '#8d99a6'); pen.box(g, x + 2 * z, y0 + 3 * z, 3 * z, H - 6 * z, 1, '#c8d1d9'); const k = n; for (let i = 0; i < k; i++) sign(g, x + pw * .56, mix(y0 + 14 * z, y1 - 14 * z, (i + .5) / k), small ? 2.4 : 4.6, q, q > 0 ? '#b3301f' : '#1d50a8', small ? 1.5 : 2.4); }
    if (o.lines !== 0) for (let i = 0; i < n; i++) { const y = mix(y0 + 14 * z, y1 - 14 * z, (i + .5) / n), xa = x0 + pw + 4 * z, xb = x1 - pw - 4 * z; pen.line(g, [[xa, y], [xb, y]], 'rgba(106,83,176,.3)', small ? 1.4 : 2.4); for (const u of [.14, .86]) { const x = mix(xa, xb, u), t = small ? 5 : 9; pen.area(g, [[x + t, y], [x - t * .6, y - t * .6], [x - t * .6, y + t * .6]], 'rgba(106,83,176,.5)'); } }
  };
  /* 막대와 짝힘 */
  const couple = (g, m, G, E, th, o = {}) => {
    const {small, fs, w} = m, {cx, cy, L, z} = G, a = th * PI / 180, r = small ? 11 : 21, [p, n] = dumb(g, cx, cy, L, r, a); pen.dot(g, cx, cy, small ? 3 : 6, '#4d5b69'); pen.dot(g, cx, cy, small ? 1.2 : 2.4, '#fff');
    const f = M.force(E) * (small ? .13 : .3); if (o.f !== 0) { pen.arrow(g, p[0] + r, p[1], p[0] + r + f, p[1], FO, small ? 4 : 8); pen.arrow(g, n[0] - r, n[1], n[0] - r - f, n[1], FO, small ? 4 : 8); }
    if (o.t) { pen.chip(g, `${num(M.force(E))} μN`, p[0] + r + (small ? f * .5 + 8 : max(30, f * .5)), p[1] - (small ? 24 : 26), fs, {c: FOT, W: w}); pen.chip(g, `${num(M.force(E))} μN`, n[0] - r - (small ? f * .5 + 8 : max(30, f * .5)), n[1] - (small ? 24 : 26) * (!o.free && th < 90 && abs(p[1] - n[1]) < 40 ? -1 : 1), fs, {c: FOT, W: w}); }
    if (o.w && abs(p[1] - n[1]) > 3) { const x = G.x0 + (G.x1 - G.x0) * (small ? .87 : .87); for (const [q, e] of [[p, o.f === 0 ? 0 : f], [n, 0]]) pen.line(g, [[min(q[0] + r + e + (small ? 3 : 6), x), q[1]], [x + (small ? 5 : 10), q[1]]], 'rgba(31,127,76,.55)', small ? 1.4 : 2, [5, 5]); pen.span(g, x, p[1], x, n[1], GAP, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `${num(M.width(th), M.width(th) % 1 > .05 && M.width(th) % 1 < .95 ? 1 : 0)} cm`, x, (p[1] + n[1]) / 2, small ? 13 : 17, {c: GAP, W: w}); }
    /* 도는 쪽: 전기장 쪽으로 */
    const tq = M.torque(E, th); if (o.turn !== 0 && tq > 1) { const R = L * .27, a0 = a - .25, a1 = a - .25 - clamp(tq / 50, .12, 1) * 1.5; g.beginPath(); g.arc(cx, cy, R, -a0, -a1); g.strokeStyle = TOR; g.lineWidth = small ? 3.4 : 6; g.stroke(); const x = cx + R * cos(a1), y = cy - R * sin(a1), t = a1 - PI / 2, k = small ? 8 : 14; pen.area(g, [[x + cos(t) * k, y - sin(t) * k], [x - sin(t) * k * .62, y - cos(t) * k * .62], [x + sin(t) * k * .62, y + cos(t) * k * .62]], TOR); }
    return {p, n};
  };
  const angle = (g, m, G, th) => { const {small, fs} = m, {cx, cy, L} = G, a = th * PI / 180, R = L * .7; pen.line(g, [[cx, cy], [cx + R, cy]], 'rgba(77,95,112,.55)', small ? 1.4 : 2, [6, 5]); if (th > 3) { g.beginPath(); g.arc(cx, cy, L * .17, -a, 0); g.strokeStyle = WHERE; g.lineWidth = small ? 1.6 : 2.6; g.stroke(); } };
  const water = (g, x, y, r, a, o = {}) => { /* 산소가 −, 수소 둘이 +. a 는 쌍극자의 방향 */ const c = cos(a), s = -sin(a); for (const q of [-1, 1]) { const b = a + q * .912, X = x + cos(b) * r * 1.02, Y = y - sin(b) * r * 1.02; pen.ball(g, X, Y, r * .56, '#e88a7b'); sign(g, X, Y, r * .24, 1, '#fff', r * .13); } pen.ball(g, x, y, r * .88, '#5b8fd4'); sign(g, x - c * r * .3, y - s * r * .3, r * .28, -1, '#fff', r * .15); };
  /* 전자레인지 속 물 분자. 전기장은 위아래로 뒤집힌다 */
  const oven = (g, m) => {
    const {A, w, h, small, fs, ui} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 30), W = x1 - x0, H = h - A.y0, t = still ? .9 : m.t, by = h - (small ? 14 : 46), ow = W * (small ? .5 : .54), oh = min(H * .72, ow * .66), oy = by - oh, z = oh / 270, ph = sin(t * 1.5), on = ui.oven !== 1;
    pen.fade(g, 0, 0, w, h, '#efe7dc', '#fbf8f3'); pen.fade(g, 0, by, w, h - by, '#d8c4a4', '#c6ae88'); veil(g, m, h, '252,250,247');
    pen.box(g, x0, oy, ow, oh, 14 * z, '#dfe5ea'); pen.box(g, x0 + 4 * z, oy + 4 * z, ow - 8 * z, oh * .06, 6 * z, '#f4f7f9'); const dw = ow * .74, ix = x0 + 16 * z, iy = oy + 26 * z, ih = oh - 46 * z; pen.box(g, ix - 4 * z, iy - 4 * z, dw, ih + 8 * z, 10 * z, '#3c4a57'); pen.fade(g, ix + 6 * z, iy + 6 * z, dw - 20 * z, ih - 12 * z, '#ffeec2', '#f6d48d');

    const mx = ix + dw * .46, my = iy + ih - 22 * z; oval(g, mx, my, dw * .34, 12 * z, 'rgba(150,110,50,.45)'); oval(g, mx, my - 4 * z, dw * .32, 9 * z, 'rgba(240,248,255,.9)');
    pen.area(g, [[mx - 58 * z, my - 74 * z], [mx + 58 * z, my - 74 * z], [mx + 44 * z, my - 6 * z], [mx - 44 * z, my - 6 * z]], '#fff'); oval(g, mx, my - 74 * z, 58 * z, 13 * z, '#e9eef2'); oval(g, mx, my - 73 * z, 50 * z, 10 * z, '#e39a4a'); for (const [a, b] of [[-22, -3], [12, 2], [26, -3], [-4, 3]]) oval(g, mx + a * z, my - 73 * z + b * z, 9 * z, 4 * z, '#f4cf6a');
    for (let i = 0; i < 3; i++) { const u = ((t * .35 + i / 3) % 1), x = mx + (i - 1) * 26 * z; pen.line(g, Array.from({length: 12}, (_, k) => [x + 6 * z * sin(k * .8 + t * 2 + i), my - (92 + u * 40 + k * 4) * z]), `rgba(255,255,255,${.75 * (1 - u)})`, 5 * z); }
    /* 돋보기 */
    const R = min(W * (small ? .225 : .215), H * .41), cx = x1 - R - (small ? 2 : 6), cy = A.y0 + H * (small ? .46 : .47), fa = ph >= 0 ? 1 : -1;
    for (const s of [-1, 1]) pen.line(g, [[mx + 30 * z, my - 60 * z], [cx - R * .5, cy + s * R * .86]], 'rgba(120,130,140,.45)', small ? 1.4 : 2);
    pen.box(g, x0 + ow * .82, iy, ow * .14, 34 * z, 5 * z, '#17242c'); pen.text(g, '1:30', x0 + ow * .89, iy + 18 * z, max(10, 17 * z), {halo: 0, c: '#8ff0b4', w: 600}); for (let i = 0; i < 9; i++) pen.dot(g, x0 + ow * (.845 + (i % 3) * .045), iy + (60 + floor(i / 3) * 26) * z, 8 * z, '#aab6c1'); pen.box(g, x0 + ow * .835, iy + ih - 40 * z, ow * .11, 26 * z, 6 * z, '#e08a3a');
    pen.dot(g, cx, cy, R + (small ? 3 : 6), '#8d99a6'); const s0 = g.createRadialGradient(cx, cy, 0, cx, cy, R); s0.addColorStop(0, '#fff'); s0.addColorStop(1, '#eaf1fb'); pen.dot(g, cx, cy, R, s0);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    for (const u of [-.72, -.24, .24, .72]) { const L = R * .7 * ph; if (abs(L) > 8) pen.arrow(g, cx + u * R, cy + L, cx + u * R, cy - L, `rgba(106,83,176,${.2 + .25 * abs(ph)})`, small ? 3 : 6); }
    const r = R * .13; for (let i = 0; i < 9; i++) { const px = cx + ((i % 3) - 1) * R * .56 + (floor(i / 3) % 2 ? .09 : -.09) * R, py = cy + (floor(i / 3) - 1) * R * .56, lag = .55 + (i * .37 % .5), q = sin(t * 1.5 - lag), a = PI / 2 * clamp(q * 1.7, -1, 1) + (i * 1.7 % 1 - .5) * .7 + (i % 2 ? PI * .5 * (1 - abs(clamp(q * 1.7, -1, 1))) : 0), j = still ? 0 : 1.6 * abs(cos(t * 1.5 - lag)); water(g, px + j * sin(t * 23 + i), py + j * cos(t * 19 + i * 2), r, a); }
    g.restore();
    pen.chip(g, small ? '느리게 본 전기장' : '아주 느리게 본 전기장', cx, cy + R + (small ? 13 : 26), small ? 13 : 16, {c: FLD, W: w});
  };
  /* 빗과 종이: 고르지 않은 전기장 */
  const comb = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 28), W = x1 - x0, H = h - A.y0, by = h - (small ? 14 : 44), t = still ? 2.4 : m.t % 6, z = small ? .52 : 1, cx = x0 + W * .24, cy = A.y0 + H * .34;
    pen.fade(g, 0, 0, w, h, '#e9edf7', '#fafbfe'); pen.fade(g, 0, by, w, h - by, '#dfe6d4', '#cbd6ba'); g.fillStyle = '#b4c29d'; g.fillRect(0, by, w, small ? 2 : 3); veil(g, m, h, '250,251,254');
    const L = W * .4, cl = cx - L / 2; pen.box(g, cl, cy - 26 * z, L, 28 * z, 10 * z, '#3f8f8a'); pen.box(g, cl + 4 * z, cy - 23 * z, L - 8 * z, 6 * z, 3 * z, 'rgba(255,255,255,.35)'); const nt = small ? 15 : 24; for (let i = 0; i < nt; i++) { const x = cl + 8 * z + (L - 16 * z) * i / (nt - 1); pen.line(g, [[x, cy], [x, cy + 40 * z]], '#3f8f8a', small ? 2 : 4); if (i % 3 === 1) { pen.dot(g, x, cy + 46 * z, small ? 4 : 7, NEG); sign(g, x, cy + 46 * z, small ? 2 : 3.6, -1); } }
    /* 뛰어오르는 종이 */
    for (let i = 0; i < 7; i++) { const u = clamp((t - .5 - i * .32) / .8, 0, 1), x = cl + L * (.1 + i * .135), y = mix(by - 5 * z, cy + 62 * z, u * u), a = (i * 1.3 % 1 - .5) * (1 - u) + u * (i % 2 ? .12 : -.12); g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -11 * z, -5 * z, 22 * z, 10 * z, 1, '#fff'); g.strokeStyle = '#b9c3cc'; g.lineWidth = 1; g.strokeRect(-11 * z, -5 * z, 22 * z, 10 * z); g.restore(); }
    /* 크게 본 종이 한 조각 */
    const px = x0 + W * .53, pw = W * .47, py = A.y0 + (small ? 4 : 12), ph = by - py - (small ? 8 : 18); card(g, px, py, pw, ph); const sx = px + pw * (small ? .3 : .32), sw = pw * (small ? .42 : .4), k = ph / 330, y1 = py + ph * .3, sh = ph * .46;
    for (let i = 0; i < 5; i++) { const x = px + pw * (small ? .26 + i * .125 : .27 + i * .125); pen.dot(g, x, py + ph * .09, small ? 6 : 12, NEG); sign(g, x, py + ph * .09, small ? 3 : 6, -1); }
    pen.box(g, sx, y1, sw, sh, 4, '#fdfaf0'); g.strokeStyle = '#c9c2a8'; g.lineWidth = small ? 1.4 : 2; g.strokeRect(sx, y1, sw, sh);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = sx + sw * (i + .5) / 3, y = y1 + sh * (j + .5) / 4, a = sw * .1, b = sh * .1, e = j === 0 ? 1 : .55; oval(g, x, y, a, b, `rgba(200,206,214,${.6})`); oval(g, x, y - b * .45, a * .72, b * .42, `rgba(221,86,68,${j === 0 ? .95 : .4})`); oval(g, x, y + b * .45, a * .72, b * .42, `rgba(47,111,196,${j === 3 ? .95 : .4})`); if (j === 0) sign(g, x, y - b * .45, b * .25, 1, '#fff', small ? 1.2 : 2); if (j === 3) sign(g, x, y + b * .45, b * .25, -1, '#fff', small ? 1.2 : 2); }
    const ax = px + pw * (small ? .16 : .17), k2 = ph * .0125, ya = y1 + sh * .36, yb = y1 + sh * .66; pen.arrow(g, ax, ya, ax, ya - 25 * k2, POS, small ? 4 : 7); pen.arrow(g, ax, yb, ax, yb + 16 * k2, NEG, small ? 4 : 7);
    pen.text(g, '25', ax - (small ? 12 : 24), ya - 12 * k2, small ? 14 : 19, {c: PT, w: 600, halo: 0}); pen.text(g, '16', ax - (small ? 12 : 24), yb + 8 * k2, small ? 14 : 19, {c: NT, w: 600, halo: 0});
    const nx = px + pw * (small ? .84 : .85); pen.arrow(g, nx, y1 + sh * .5, nx, y1 + sh * .5 - 9 * k2, EF, small ? 4 : 7); pen.text(g, '남은 9', nx, y1 + sh * .5 + (small ? 13 : 22), small ? 13 : 17, {c: EF, w: 600, halo: 0});
    if (!small) { pen.text(g, '빗에서 4 cm', sx + sw / 2, y1 - 14, 15, {c: C.soft, halo: 0}); pen.text(g, '빗에서 5 cm', sx + sw / 2, y1 + sh + 17, 15, {c: C.soft, halo: 0}); pen.text(g, '빗을 점전하로 보고 견줬어요', px + pw / 2, py + ph - 18, 14, {c: C.soft, halo: 0}); }
  };
  const valley = (g, m) => {
    const {A, w, h, small, fs, mem} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 28), W = x1 - x0, now = M.energy(20, mem.a ?? 90), all = M.energy(20, 150), gw = W * (small ? .56 : .54), gx = x1 - gw, y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 24), G = geoT(m, x0, gx - (small ? 8 : 20)), th = mem.a ?? 90; G.L = min(G.L * 1.2, (G.x1 - G.x0) * .62);
    plates(g, m, G, 20); couple(g, m, G, 20, abs(th) < .5 ? 0 : th, {f: 1, turn: 0});
    card(g, gx, y0, gw, y1 - y0); const l = gx + (small ? 34 : 60), r = x1 - (small ? 8 : 22), t = y0 + (small ? 30 : 52), b = y1 - (small ? 24 : 44), X = v => mix(l, r, (v + 180) / 360), Y = u => mix(b, t, (u + 21) / 42);
    pen.text(g, small ? 'μJ' : '에너지 (μJ)', gx + (small ? 7 : 14), y0 + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: GAP});
    for (const u of [-20, 0, 20]) { pen.line(g, [[l, Y(u)], [r, Y(u)]], u ? '#e9edf2' : '#8b97a2', u ? 1.2 : 1.8); pen.text(g, num(u), l - (small ? 4 : 8), Y(u), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    pen.area(g, [[X(-180), b + 4], ...Array.from({length: 91}, (_, i) => [X(-180 + i * 4), Y(M.energy(20, -180 + i * 4))]), [X(180), b + 4]], 'rgba(31,127,76,.1)'); pen.line(g, Array.from({length: 91}, (_, i) => [X(-180 + i * 4), Y(M.energy(20, -180 + i * 4))]), GAP, small ? 3 : 5);
    for (const q of small ? [-90, 0, 90] : [-180, -90, 0, 90, 180]) pen.text(g, `${num(q)}°`, X(q), b + (small ? 13 : 22), small ? 13 : 15, {halo: 0, c: C.soft});
    /* 놓은 높이(처음 에너지)는 그대로다. 골짜기까지의 틈만큼 빨리 돈다 */
    if (!still) { pen.line(g, [[X(-150), Y(all)], [X(150), Y(all)]], 'rgba(160,58,148,.6)', small ? 1.5 : 2.2, [6, 5]); if (Y(now) - Y(all) > (small ? 50 : 84)) pen.arrow(g, X(th), Y(now) - (small ? 34 : 56), X(th), Y(all) + 2, 'rgba(160,58,148,.5)', small ? 2.6 : 4); pen.chip(g, small ? '마찰 없음' : '마찰이 없으면 처음 높이까지 되돌아가요', G.cx, y1 - (small ? 16 : 26), small ? 13 : 14, {c: C.soft}); }
    pen.ball(g, X(th), Y(M.energy(20, th)) - (small ? 6 : 11), small ? 7 : 12, TOR);
    const near = still ? 0 : clamp((abs(th) - 95) / 25, 0, 1); pen.chip(g, `${num(M.energy(20, th))} μJ`, mix(clamp(X(th), l + 26, r - 30), X(th) - Math.sign(th) * (small ? 42 : 60), near), Y(M.energy(20, th)) - mix(small ? 27 : 44, small ? 4 : 8, near), fs, {c: GAP, W: w});
  };
  const PAIR = () => 4.4 + pend(60, 1.75).P + .4;
  const spinPart = {
    k: '돌림힘', nick: '쌍극자가 받는 돌림힘', s: {E: 20, th: 90}, b: {E: 20, th: 90}, act: 'th', cols: '1.05fr 1.1fr 1.25fr',
    n: {
      E: {i: 1, at: [0, 0], n: '두 판 사이의 전기장', u: 'kV/m', min: 10, max: 50, step: 10, x0: 0, c: FLD},
      th: {i: 1, at: [0, 1], n: '전기장과 이루는 각', u: '°', min: 0, max: 180, step: 15, x0: 0, c: WHERE, tag: () => ''},
      F: {at: [1, 0], n: '두 전하가 받는 힘', u: 'μN', c: FO, t: FOT, f: F, e: s => `10 nC × ${tint(FLD, num(s.E) + ' kV/m')}`},
      w: {at: [1, 1], n: '두 힘이 벌어진 폭', u: 'cm', d: 1, fmt: v => trim(v, 1), c: GAP, f: wide, e: s => `10 cm × sin ${tint(WHERE, num(s.th) + '°')}`},
      T: {at: [2, .5], n: '돌림힘', u: 'μN·m', d: 1, fmt: v => trim(v, 1), c: TOR, f: T, e: s => `${tint(FOT, num(F(s)) + ' μN')} × ${tint(GAP, trim(wide(s) / 100, 3) + ' m')}`},
    },
    l: [['E', 'F'], ['th', 'w', '비스듬하면 좁아져요'], ['F', 'T'], ['w', 'T', '벌어질수록 잘 돌아요']],
    steps: [
      {
        k: '예상', h: '전체 전하가 0인 막대를<br>고른 전기장에 넣으면?', p: '양 끝에 +10 nC과 −10 nC이 붙은 막대예요. 가운데를 가볍게 꿰어 놓아서 어디로든 돌 수 있어요.',
        s: {E: 20, th: 90}, show: [], fix: 1, ui: {still: 1}, ask: ['아무 일도 없다', '한쪽 판으로 끌려간다', '제자리에서 돈다'],
        a: {h: '제자리에서 돌아<br>전기장과 나란해져요', show: [], ui: {swing: 1}, p: ['전하의 합은 0이지만 +와 −의 자리가 달라요. +는 오른쪽, −는 왼쪽으로 밀려서 막대가 돌아가요.', '두 힘은 크기가 같고 방향이 반대라 끌려가지는 않아요. 대신 막대가 돌아가요.', '맞아요. +는 오른쪽, −는 왼쪽으로 밀려서 돌아가요. 지나쳤다가 되돌아오며 전기장 쪽에 자리를 잡아요.']},
        go: '왜 돌까요?',
      },
      {
        k: '짝힘', h: '두 힘은 합치면 0인데<br>나란히 어긋나 있어요', p: '+10 nC은 전기장 쪽으로 200 μN, −10 nC은 반대쪽으로 200 μN을 받아요. 한 줄 위에 있지 않아서 밀어 옮기지는 못하고 돌리기만 해요. 이런 짝을 <b>짝힘</b>이라고 해요.',
        s: {E: 20, th: 60}, b: {E: 20, th: 60}, show: ['F'], lit: ['E', 'F'], fix: 1, ui: {f: 1},
      },
      {
        k: '벌어짐', h: '비스듬할수록 두 힘 사이가<br>좁아져서 덜 돌아요', p: '직각일 때는 폭이 10 cm라 200 μN × 0.1 m = 20 μN·m예요. 30°로 누우면 폭이 절반인 5 cm라 돌림힘도 10 μN·m로 절반이에요. <b>τ = qE × d sinθ = pE sinθ</b>',
        s: {E: 20, th: 30}, show: ['F', 'w', 'T'], lit: ['th', 'F', 'w', 'T'], fix: 1, ui: {w: 1, lean: 1},
      },
      {
        k: '골짜기', h: '나란할 때 에너지가<br>가장 낮아요', p: '막대를 돌려세우려면 돌림힘에 맞서 일을 해야 해요. 그 일을 모으면 0°가 바닥인 골짜기가 돼요. 놓으면 바닥으로 돌아오며 흔들려요. <b>U = −pE cosθ</b>',
        s: {E: 20, th: 90}, show: ['F', 'w', 'T'], lit: ['th', 'T'], fix: 1, ui: {valley: 1, swing: 1},
      },
      {
        k: '전자레인지', h: '전기장이 뒤집힐 때마다<br>물 분자가 따라 돌아요', p: '물 분자는 산소 쪽이 −, 수소 쪽이 +인 쌍극자예요. 전기장이 1초에 약 24억 번 진동하니 물 분자들이 방향을 바꾸려다 서로 부딪치고, 그만큼 음식이 뜨거워져요.',
        s: {E: 20, th: 90}, show: ['F', 'w', 'T'], lit: ['E', 'T'], fix: 1, ui: {oven: 2},
      },
      {
        k: '끌림', h: '고르지 않은 전기장에서는<br>돌고 나서 끌려가요', p: '빗의 −전하가 종이 속 분자들을 쌍극자로 만들어요. 가까운 +쪽이 25만큼 끌리면 먼 −쪽은 16만큼 밀려요. 9가 남아서 종이가 빗으로 뛰어올라요.',
        s: {E: 20, th: 0}, show: ['F', 'w', 'T'], lit: [], fix: 1, ui: {comb: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (T(s) < .5 ? (s.th < 90 ? '나란하면<br>돌리는 힘이 없어요' : '정반대로 서도 0이지만<br>살짝만 건드리면 돌아요') : `${num(s.th)}° 기울면 돌림힘은<br>${trim(T(s), 1)} μN·m예요`), p: '막대의 +쪽 끝을 끌어 돌려 보세요. 직각일 때 돌림힘이 가장 커요. <b>τ = pE sinθ</b>',
        s: {E: 30, th: 45}, b: {E: 20, th: 90}, ui: {w: 1, k: 1, loose: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '40 kV/m에서 30° 기울면<br>돌림힘은 얼마일까요?', p: '쌍극자 모멘트는 10 nC × 0.1 m = 1 nC·m예요.',
            s: {E: 40, th: 30}, b: {E: 40, th: 30}, show: [], fix: 1, ui: {f0: 1}, after: {w: 1, f0: 0, loose: 1}, then: again, ask: ['20 μN·m', '35 μN·m', '40 μN·m'], ok: 0,
            yes: '맞았어요. 20 μN·m예요', yp: '1 × 40 × sin 30° = 40 × 0.5 = 20 μN·m예요. 두 힘 400 μN이 5 cm 벌어져 있다고 봐도 400 × 0.05 = 20으로 같아요.',
            why: ['', 'cos 30°를 곱한 값이에요. 폭은 막대가 직각으로 섰을 때 가장 넓어요.', '직각일 때의 값이에요. 30°면 두 힘 사이의 폭이 얼마나 될까요?'],
          },
          {
            h: '전자레인지가 물을 데우는<br>까닭으로 옳은 것은?', p: '전자레인지의 전기장은 1초에 24억 5천만 번 진동해요. 액체인 물이 가장 잘 흡수하는 진동수는 그보다 여러 배 커요.',
            s: {E: 20, th: 90}, b: {E: 20, th: 90}, show: [], lit: [], keep: 1, fix: 1, ui: {oven: 1}, after: {oven: 2}, ask: ['물의 고유 진동수라서', '따라 돌며 부딪쳐서', '물에 전류가 흘러서'], ok: 1,
            yes: '맞았어요.<br>따라 돌며 부딪쳐서예요', yp: '흔한 오해와 달리 공명이 아니에요. 더 잘 흡수되는 진동수를 쓰면 겉만 데워져서, 속까지 들어가도록 일부러 낮은 진동수를 써요.',
            why: ['가장 잘 흡수하는 진동수와 여러 배나 달라요. 딱 맞춘 것이 아니에요.', '', '전류보다는 물 분자의 모양을 떠올려 보세요. 한쪽은 +, 한쪽은 −예요.'],
          },
          {
            h: '돌림힘이 10 μN·m가 되게<br>막대를 돌려 보세요', p: '전기장은 20 kV/m이고 직각일 때 20 μN·m예요. +쪽 끝을 끌거나 막대로 각을 정하세요.',
            s: {E: 20, th: 90}, b: {E: 20, th: 90}, show: [], fix: ['E'], ui: {k: 1, f0: 1}, btn: '확인', after: {w: 1, k: 0, f0: 0, loose: 1}, then: again, ok: m => abs(T(m.s) - 10) < .1,
            yes: ({s}) => `맞았어요. ${num(s.th)}°예요`, yp: ({s}) => `sin ${num(s.th)}° = 0.5라서 폭이 5 cm로 절반이에요. ${s.th < 90 ? '150°' : '30°'}로 세워도 폭이 같아서 돌림힘도 같아요. 다만 돌아가야 할 각은 다르지요.`,
            no: ({s}) => (s.th === 45 || s.th === 135 ? `각은 절반이지만 돌림힘은 ${trim(T(s), 1)} μN·m예요. 폭이 절반이 되는 각을 찾아보세요.` : `지금은 ${trim(T(s), 1)} μN·m예요. 두 힘 사이의 폭이 5 cm가 되어야 해요.`),
          },
        ],
      },
    ],
    enter(m, st) { m.mem = {a: 90, th0: st && st.s ? st.s.th : 90}; },
    tick(m) {
      const {ui, s, mem} = m;
      if (ui.swing) {
        /* 골짜기는 마찰 없는 진자, 예상의 답은 조금씩 잦아드는 막대(다시 놓기 전에 손으로 세워 놓는다) */
        const f = mem.f || (mem.f = ui.valley ? pend(150, 2.4).f : M.swing(90)), u = m.t % 13;
        mem.a = still ? (ui.valley ? 40 : 0) : ui.valley ? f(m.t - .9) : u > 11.6 ? mix(f(10.8), 90, ease((u - 11.6) / 1.2)) : f(u - .8); if (!ui.valley) return; s.th = clamp(abs(mem.a), 0, 180); }
      /* 짝힘: 두 힘을 견준 뒤 놓아서 한 번 오간다. 막대의 가운데는 움직이지 않는다 */
      if (ui.f) mem.a = still ? s.th : pend(s.th, 1.75).f(max(0, m.t % PAIR() - 4.4));
      if (ui.lean) { s.th = still ? 30 : (u => (u < 2 ? 90 : u < 3.6 ? mix(90, 30, ease((u - 2) / 1.6)) : u < 7 ? 30 : mix(30, 90, ease((u - 7) / 1.2))))(m.t % 8.4); }
    },
    knobs(m) { if (!m.ui.k) return []; const G = geoT(m), a = m.s.th * PI / 180; return [{id: 'th', x: G.cx + cos(a) * G.L / 2, y: G.cy - sin(a) * G.L / 2, r: 36}]; },
    touch(m) { if (m.ui.loose) m.t = 0; },
    pull(m, id, x, y) { const G = geoT(m), a = atan2(G.cy - y, x - G.cx) * 180 / PI; m.t = 0; m.set({th: clamp(round((a < -90 ? 180 : max(0, a)) / 15) * 15, 0, 180)}, 'th'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m;
      if (ui.oven) return oven(g, m);
      if (ui.comb) return comb(g, m);
      room(g, w, h, m);
      if (ui.valley) return valley(g, m);
      const G = geoT(m), T = m.t, th = ui.swing || ui.f ? mem.a ?? s.th : s.th;
      plates(g, m, G, s.E);
      if (ui.k || ui.w || ui.f0) angle(g, m, G, th);
      /* 지금 자리에서 놓으면: 돌림힘을 받아 전기장 쪽을 지나 반대편까지 돈다(옅은 막대) */
      if (ui.loose && !still && !m.hold && !m.tw && s.th > 8 && s.th < 172) { const q = pend(s.th, 2 * Math.sqrt(s.E / 20)), half = q.P / 2, u = T % (half + 3.2) - 1.6; if (u > 0) faint(g, .34 * clamp(min(u / .3, (half + 1 - u) / .5), 0, 1), () => dumb(g, G.cx, G.cy, G.L, small ? 11 : 21, q.f(min(u, half)) * PI / 180)); }
      /* 예상: 막대를 세워 든 채 전기장 속에 넣는다 */
      if (ui.still && !still) { const up = key(T, [[0, 1], [.5, 1], [2.4, 0], [6.6, 0], [8, 1]]); faint(g, 1 - .55 * up, () => { const Q = {...G, cy: G.cy - up * G.L * .26}; couple(g, m, Q, s.E, 90, {f: 0, turn: 0}); pen.chip(g, '+10 nC', G.cx + (small ? 20 : 40), Q.cy - G.L / 2, fs, {al: 'left', c: PT}); pen.chip(g, '−10 nC', G.cx + (small ? 20 : 40), Q.cy + G.L / 2, fs, {al: 'left', c: NT}); }); return; }
      if (ui.still) { couple(g, m, G, s.E, 90, {f: 0, turn: 0}); pen.chip(g, '+10 nC', G.cx + (small ? 20 : 40), G.cy - G.L / 2, fs, {al: 'left', c: PT}); pen.chip(g, '−10 nC', G.cx + (small ? 20 : 40), G.cy + G.L / 2, fs, {al: 'left', c: NT}); return; }
      const ends = couple(g, m, G, s.E, th, {free: ui.f && !still, f: ui.f0 && ui.k ? 1 : ui.f0 ? 0 : 1, t: ui.f || (ui.w && !small && !ui.lean), w: ui.w, turn: ui.f0 || ui.swing || ui.f ? 0 : 1});
      /* 두 힘을 막대의 가운데로 옮겨 대면 서로 지워진다 */
      if (ui.f && !still) {
        const u = T % PAIR(), k = ease((u - .9) / 1.2), a = clamp(min((u - .8) / .3, (3.9 - u) / .5), 0, 1), f = M.force(s.E) * (small ? .13 : .3), R0 = small ? 11 : 21, {p, n} = ends;
        faint(g, a * .8, () => { const px = mix(p[0] + R0, G.cx, k), py = mix(p[1], G.cy, k), nx = mix(n[0] - R0, G.cx, k), ny = mix(n[1], G.cy, k); pen.arrow(g, px, py, px + f, py, '#f0a463', small ? 4 : 8); pen.arrow(g, nx, ny, nx - f, ny, '#f0a463', small ? 4 : 8); pen.dot(g, G.cx, G.cy, small ? 3 : 6, '#4d5b69'); });
      }
      if (ui.f) { pen.chip(g, small ? '합은 0' : '두 힘을 합치면 0', G.cx, G.y1 - (small ? 16 : 30), fs, {c: FOT}); }
      if ((ui.f0 || ui.k) && th > 8) { const a = min(th, 120) * PI / 360; pen.text(g, `${num(th)}°`, G.cx + cos(a) * G.L * .4 + (small ? 5 : 8), G.cy - sin(a) * G.L * .34, small ? 14 : 18, {c: WHERE, w: 600}); }
      if (ui.w && !(ui.f0 || ui.k)) { const a = th * PI / 360; pen.text(g, `${num(th)}°`, G.cx + cos(a) * G.L * .4 + (small ? 6 : 12), G.cy - sin(a) * G.L * .4 * .8, small ? 14 : 18, {c: WHERE, w: 600}); }
      if (ui.k) for (const k of spinPart.knobs(m)) { g.beginPath(); g.arc(k.x, k.y, small ? 16 : 29, 0, 7); g.strokeStyle = m.hot === 'th' || m.hold === 'th' ? C.ink : 'rgba(35,48,59,.45)'; g.lineWidth = small ? 2 : 3; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
    },
  };
  Flow.add('G2-04', {parts: [fieldPart, spinPart]});
})();
