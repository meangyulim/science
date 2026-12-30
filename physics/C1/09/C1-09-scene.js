/* C1-09 두 번 맺히는 상: ① 광학대 위의 등 상자(ㄱ 모양 구멍) · 렌즈 · 스크린 ② 렌즈를 겹친 카메라와 눈.
   ①은 세로를 가로보다 2배쯤 크게 그린다. ②의 물체까지의 거리는 실제 비율이 아니고, 렌즈와 센서 사이만 비율이 맞는다. 계산은 C1-09-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.C1_09;
  const {min, max, abs, round, PI, sin, cos, hypot} = Math;
  const POS = C.orange, POST = C.orangeT, GAPC = '#7b5a2e', IMG = C.plum, SCR = '#2d6fb8', BLUR = C.red, SIZE = C.green, RAY = '#e0a01a', RAYD = '#b97d08';
  const F0 = M.LENS, W0 = M.WIDE, H0 = M.TALL;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c = '252,252,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 74, h);
  };
  const ray = (g, P, m, c, o = {}) => {
    const w = o.w || (m.small ? 1.6 : 2.5), L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), end = all * (o.k ?? 1), Q = [P[0]];
    if (end <= 0) return;
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    let d = end;
    for (let i = 0; i < L.length && d > 0; i++) { Q.push(d >= L[i] ? P[i + 1] : [mix(P[i][0], P[i + 1][0], d / L[i]), mix(P[i][1], P[i + 1][1], d / L[i])]); d -= L[i]; }
    pen.line(g, Q, c, w);
    const q = m.small ? 36 : 70;
    if (!still && o.run !== 0) for (let e = m.t * (m.small ? 50 : 100) % q; e < end; e += q) { const p = spot(e); pen.dot(g, p[0], p[1], w * 1.1, o.d || c); }
  };
  /* 번진 그림: 또렷한 그림을 r 만큼 흐트러뜨린다 */
  const soft = (g, m, r, f) => {
    if (r < .7) return f();
    g.save();
    if ('filter' in g) { g.filter = `blur(${r * .6 * (m.q || 1)}px)`; f(); } else { const n = 26; g.globalAlpha *= .09; for (let i = 0; i < n; i++) { const q = r * Math.sqrt((i + .5) / n), a = i * 2.4; g.save(); g.translate(q * cos(a), q * sin(a)); f(); g.restore(); } }
    g.restore();
  };
  /* 볼록하거나 오목한 렌즈의 단면. b 는 가운데가 부푼 정도(− 면 오목) */
  const lens = (g, x, y, r, b, small, c = '#5b95cf') => {
    const s = g.createLinearGradient(x - abs(b) - 3, 0, x + abs(b) + 3, 0), e = b < 0 ? -b * 1.15 + 2 : 0;
    s.addColorStop(0, 'rgba(120,176,232,.66)'); s.addColorStop(.5, 'rgba(218,236,252,.62)'); s.addColorStop(1, 'rgba(120,176,232,.66)');
    g.beginPath(); g.moveTo(x - e, y - r); g.lineTo(x + e, y - r); g.quadraticCurveTo(x + e + b * 2, y, x + e, y + r); g.lineTo(x - e, y + r); g.quadraticCurveTo(x - e - b * 2, y, x - e, y - r); g.closePath();
    g.fillStyle = s; g.fill(); g.strokeStyle = c; g.lineWidth = small ? 1.4 : 2.2; g.lineJoin = 'round'; g.stroke();
  };

  /* ══ 1. 광학대 ══ */
  /* ㄱ 모양. (x, y) 가운데, H 키. inv 면 위아래와 좌우가 모두 뒤집혀 ㄴ */
  const glyph = (g, x, y, H, o = {}) => {
    g.save(); g.transform(o.k || 1, o.sk || 0, 0, 1, x, y); g.scale(H * (o.inv ? -1 : 1), H * (o.inv ? -1 : 1));
    g.beginPath(); g.moveTo(-.4, -.5); g.lineTo(.4, -.5); g.lineTo(.4, .5); g.lineTo(.17, .5); g.lineTo(.17, -.27); g.lineTo(-.4, -.27); g.closePath(); g.fillStyle = o.c || '#f0a51e'; g.fill(); g.restore();
  };
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 18), L = small ? 10 : 12, z = (x1 - x0) / (L + 109), yb = h - (small ? 25 : 46), top = A.y0 + (small ? 0 : 6), H = yb - top, zy = min(z * 2, H * .5 / 13), ay = yb - 8.1 * zy;
    return {x0, x1, z, zy, yb, top, H, ay, X: v => x0 + (L + v) * z, Y: q => ay - q * zy, up: ay - 7.6 * zy - top};
  };
  const room = (g, w, h, m, G) => {
    const {small} = m, {yb, x0, x1, X} = G;
    pen.fade(g, 0, 0, w, yb, '#e9edf6', '#fbf8f1');
    pen.fade(g, 0, yb, w, h - yb, '#d9c5a3', '#c9b189');
    /* 자가 달린 레일 */
    pen.fade(g, x0, yb - (small ? 4 : 8), x1 - x0, small ? 8 : 15, '#c3ccd5', '#8f9ca8');
    pen.box(g, x0, yb + (small ? 4 : 7), x1 - x0, small ? 19 : 32, 3, '#fbf3df');
    for (let v = 0; v <= 100; v += small ? 5 : 1) {
      const big = v % 10 === 0, mid = v % 5 === 0, y = yb + (small ? 4 : 7);
      pen.line(g, [[X(v), y], [X(v), y + (small ? (big ? 6 : 4) : big ? 11 : mid ? 8 : 5)]], '#6d5a40', big ? 1.7 : 1);
      if (big && !(small && v % 20)) pen.text(g, `${v}`, X(v), y + (small ? 12.5 : 21), small ? 13 : 15, {halo: 0, c: '#5b4a33'});
    }
    if (!small) pen.text(g, 'cm', X(100) + 28, yb + 28, 14, {halo: 0, c: '#5b4a33'});
  };
  const post = (g, m, G, x, y, c = '#7f8d9a') => { const {small} = m, {yb} = G; pen.box(g, x - (small ? 1.6 : 3.5), y, small ? 3.2 : 7, max(0, yb - y), 2, c); pen.box(g, x - (small ? 7 : 16), yb - (small ? 7 : 14), small ? 14 : 32, small ? 8 : 16, 3, '#4f5c69'); };
  /* 비스듬히 본 판. half 는 반 높이(cm) */
  const board = (g, m, G, x, half, c, line) => {
    const {ay, zy, z} = G, a = (m.small ? 3.2 : 2.9) * z, q = a * .3, r = half * zy, P = [[x - a, ay - r + q], [x + a, ay - r - q], [x + a, ay + r - q], [x - a, ay + r + q]];
    g.save(); g.shadowColor = 'rgba(40,50,80,.25)'; g.shadowBlur = 8; pen.area(g, P, c); g.restore(); pen.line(g, [...P, P[0]], line, m.small ? 1.3 : 2);
    return () => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); };
  };
  const lampBox = (g, m, G) => {
    const {X, ay, zy, z} = G, {small} = m, x = X(0), r = 4.6 * zy, w = (small ? 6.5 : 7.4) * z;
    post(g, m, G, x - w * .55, ay + r);
    g.save(); g.shadowColor = 'rgba(40,50,80,.3)'; g.shadowBlur = 8; pen.box(g, x - w - (small ? 2 : 4), ay - r, w + (small ? 2 : 4), 2 * r, small ? 4 : 8, '#46525e'); g.restore();
    for (let i = 0; i < 3; i++) pen.box(g, x - w * .82 + i * w * .22, ay - r * .82, w * .1, r * .34, 2, '#2f3942');
    board(g, m, G, x, 4.4, '#39444e', '#2a333c');
    const s = g.createRadialGradient(x, ay, 1, x, ay, 4 * zy); s.addColorStop(0, 'rgba(255,214,110,.75)'); s.addColorStop(1, 'rgba(255,214,110,0)'); pen.dot(g, x, ay, 4 * zy, s);
    glyph(g, x, ay, H0 * zy, {k: small ? .62 : .55, sk: -.17, c: '#ffd45e'});
  };
  const glass = (g, m, G, x, a = 1, y = G.ay) => {
    const {small} = m, r = W0 / 2 * 1.35 * G.zy;
    g.save(); g.globalAlpha *= a;
    if (y === G.ay) post(g, m, G, x, y + r);
    lens(g, x, y, r, small ? 4.4 : 9, small); for (const q of [-1, 1]) pen.box(g, x - (small ? 3 : 6), y + q * r - (small ? 2 : 4), small ? 6 : 12, small ? 4 : 8, 2, '#5f6c78');
    g.restore();
  };
  /* 물체 꼭대기의 한 점에서 나온 빛다발 */
  const bundle = (g, m, G, a, D, o = {}) => {
    const {X, Y} = G, f = o.f || F0, c = D - a, hy = H0 / 2, col = o.c || RAY;
    const at = (y, x) => y + ((y - hy) / a - y / f) * x;
    if (o.fill) pen.area(g, [[X(0), Y(hy)], [X(a), Y(W0 / 2)], [X(D), Y(at(W0 / 2, c))], [X(D), Y(at(-W0 / 2, c))], [X(a), Y(-W0 / 2)]], 'rgba(240,180,50,.1)');
    for (const y of o.few ? [W0 / 2, -W0 / 2] : [W0 / 2, 0, -W0 / 2]) ray(g, [[X(0), Y(hy)], [X(a), Y(y)], [X(D), Y(at(y, c))]], m, y ? col : o.c || '#cf7a10', {d: RAYD, run: o.run, w: o.w});
  };
  const blurOf = (s, f = F0) => M.blur(f, s.x, s.D - s.x);
  /* 1 cm 씩 옮기므로 가장 가까운 눈금이면 또렷하다고 본다 */
  const crisp = (s, f = F0) => M.spots(f, s.D).some(a => abs(a - s.x) <= .5);
  /* 스크린에 비친 그림. u 는 1 cm 의 픽셀 */
  const shine = (g, m, x, y, u, a, D, f, o = {}) => { const k = M.size(a, D - a), b = M.blur(f, a, D - a) * u / 2, H = H0 * k * u; g.save(); g.globalAlpha *= clamp(1.15 * (H / (H + b * 1.1)), .12, 1); soft(g, m, b, () => glyph(g, x, y, H, {...o, inv: 1})); g.restore(); };
  /* 스크린을 앞에서 본 그림. (x, y) 왼쪽 위 */
  const view = (g, m, x, y, q, a, D, f, t, c, o = {}) => {
    const {small} = m;
    g.save(); g.globalAlpha *= o.a ?? 1; card(g, x, y, q, q, small ? 7 : 11);
    g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, small ? 5 : 8); g.clip(); pen.box(g, x, y, q, q, 0, '#fbfaf5');
    if (o.ask) pen.text(g, '?', x + q / 2, y + q / 2, q * .4, {halo: 0, c: '#9aa7b3', w: 600}); else shine(g, m, x + q / 2, y + q / 2, q / 11.5, a, D, f);
    g.restore();
    if (t) pen.chip(g, t, x + q / 2, y + q + (small ? 3 : 4), small ? 13 : 15, {c, W: m.w});
    g.restore();
  };
  /* 물체에서 상까지의 길이를 렌즈의 자리마다 그린 곡선. 레일의 자와 눈금이 같다 */
  const valley = (g, m, G, s, live) => {
    const {small} = m, {X, top} = G, y1 = G.ay - 4.4 * G.zy - (small ? 14 : 30), y0 = top + (small ? 2 : 8), lo = 66, hi = 112, Y = v => y1 - (y1 - y0) * (v - lo) / (hi - lo), px = small ? 13 : 15, P = [], R = M.spots(F0, s.D), xr = X(97);
    card(g, X(18) - (small ? 2 : 6), y0 - (small ? 2 : 6), xr - X(18) + (small ? 4 : 12), y1 - y0 + (small ? 4 : 12), small ? 6 : 10);
    for (let a = 21; a <= 97; a += .5) { const v = M.sum(F0, a); if (v < hi) P.push([X(a), Y(v)]); }
    pen.line(g, P, IMG, small ? 2.4 : 4);
    pen.line(g, [[X(18), Y(s.D)], [xr, Y(s.D)]], GAPC, small ? 1.6 : 2.4, [7, 5]);
    pen.chip(g, small ? `D ${num(s.D)}` : `스크린까지 ${num(s.D)} cm`, xr - 2, Y(s.D) + (s.D > 72 ? 1 : -1) * (small ? 11 : 18), px, {al: 'right', c: GAPC, W: m.w});
    if (!small) pen.text(g, '물체에서 상까지의 거리', X(40), y0 + 14, 15, {c: IMG, w: 600});
    pen.text(g, small ? '4f' : '가장 짧을 때 80 cm', X(40), Y(80) + (small ? 9 : 17), px, {c: IMG, w: 600});
    for (const a of R) { pen.line(g, [[X(a), Y(s.D)], [X(a), G.ay + 3.4 * G.zy]], POS, small ? 1.3 : 2, [4, 4]); pen.dot(g, X(a), Y(s.D), small ? 4.4 : 7.5, POS); }
    if (live) { const v = M.sum(F0, s.x); if (v < hi) { pen.dot(g, X(s.x), Y(v), small ? 4.4 : 7, '#fff'); pen.dot(g, X(s.x), Y(v), small ? 3 : 5, IMG); } }
  };
  /* 두 자리의 거리를 막대로 */
  const bars = (g, m, G, s) => {
    const {small} = m, {X, top} = G, [p, q] = M.spots(F0, s.D), bh = small ? 17 : 30, y0 = top + (small ? 2 : 20), px = small ? 13 : 16, y1 = y0 + bh + (small ? 5 : 12), T = still ? 9 : m.t;
    [[y0, p, 0], [y1, q, 1.2]].forEach(([y, a, t]) => {
      const k = ease((T - t) / .8);
      if (!k) return;
      g.save(); g.globalAlpha = k; pen.box(g, X(0), y, X(a) - X(0) - 1, bh, 4, a === p ? '#f2b27d' : '#c98cc4'); pen.box(g, X(a) + 1, y, X(s.D) - X(a) - 1, bh, 4, a === p ? '#c98cc4' : '#f2b27d');
      pen.text(g, `${num(a)}`, X(a / 2), y + bh / 2, px, {halo: 0, w: 600}); pen.text(g, `${num(s.D - a)}`, X((a + s.D) / 2), y + bh / 2, px, {halo: 0, w: 600}); g.restore();
    });
    if (T > 2.4) { const y = y1 + bh + (small ? 11 : 22); for (const a of [p, q]) pen.line(g, [[X(a), y0], [X(a), G.ay]], 'rgba(31,127,76,.55)', small ? 1.2 : 1.8, [4, 4]); pen.span(g, X(p), y, X(q), y, SIZE, small ? 2.2 : 3.4, small ? 4 : 6); pen.chip(g, small ? `${num(q - p)} cm` : `두 자리 사이 ${num(q - p)} cm`, X((p + q) / 2), y, px, {c: SIZE, W: m.w}); }
  };
  /* 통째로 뒤집은 빛의 길 */
  const mirrorWay = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 22 : 56), x1 = w - (small ? 22 : 56), top = A.y0 + (small ? 0 : 10), H = h - top - (small ? 6 : 18), z = (x1 - x0) / 90, zy = min(H / 2 / 13, z * 2), cy = [top + H * .235, top + H * .745], cx = (x0 + x1) / 2, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#e9edf6', '#fbf8f1');
    const T = still ? 9 : m.t, k = ease((T - 2.6) / 2.2);
    const one = (y, flip, a, run) => {
      const X = v => cx + (v - 45) * z * flip, G = {X, Y: q => y - q * zy, ay: y, zy, yb: y};
      g.save(); g.globalAlpha = a;
      pen.line(g, [[x0, y], [x1, y]], 'rgba(110,125,145,.5)', 1.2, [7, 5]);
      /* 물체에서 나온 빛은 언제나 왼쪽에서 오른쪽으로 달린다 */
      const hy = H0 / 2, L = [W0 / 2, 0, -W0 / 2].map(q => [[X(0), G.Y(hy)], [X(30), G.Y(q)], [X(90), G.Y(-4)]]);
      pen.area(g, [L[0][0], L[0][1], L[0][2], L[2][1]], 'rgba(240,180,50,.12)');
      for (const P of L) ray(g, flip < 0 ? P.slice().reverse() : P, m, RAY, {d: RAYD, run: run ? 1 : 0});
      lens(g, X(30), y, W0 / 2 * 1.3 * zy, small ? 4.4 : 9, small);
      for (const [v, k2, c] of [[0, 1, flip === -1 ? IMG : '#e8951a'], [90, -2, flip === -1 ? '#e8951a' : IMG]]) pen.arrow(g, X(v), y + k2 * hy * zy, X(v), y - k2 * hy * zy, c, small ? 3.6 : 6);
      g.restore();
    };
    one(cy[0], 1, 1, 1);
    if (k > 0 && k < 1) one(mix(cy[0], cy[1], k), cos(PI * k), .8, 0); else if (k >= 1) one(cy[1], -1, 1, 1);
    const sp = (y, a, late) => { if (late && k < 1) return; const X = v => x0 + v * z, q = y + 5.6 * zy + (small ? 4 : 6), e = small ? 4 : 6; pen.span(g, X(0), q, X(a), q, a < 45 ? POS : IMG, small ? 2 : 3, e); pen.span(g, X(a), q, X(90), q, a < 45 ? IMG : POS, small ? 2 : 3, e); pen.chip(g, `${num(a)} cm`, X(a / 2), q, px, {c: a < 45 ? POST : IMG}); pen.chip(g, `${num(90 - a)} cm`, X(45 + a / 2), q, px, {c: a < 45 ? IMG : POST}); };
    sp(cy[0], 30); sp(cy[1], 60, 1);
    if (!small) { pen.text(g, '물체', x0, cy[0] - 5.6 * zy, 15, {c: POST, w: 600}); pen.text(g, '상', x1, cy[0] - 5.6 * zy, 15, {c: IMG, w: 600}); if (k >= 1) { pen.text(g, '물체', x0, cy[1] - 5.6 * zy, 15, {c: POST, w: 600}); pen.text(g, '상', x1, cy[1] - 5.6 * zy, 15, {c: IMG, w: 600}); pen.chip(g, '좌우를 통째로 뒤집은 그림', cx, cy[1] - 5.4 * zy, fs, {c: SIZE}); } }
    veil(g, m, h);
  };
  /* 두 상과 물체의 크기를 나란히 */
  const threeSizes = (g, w, h, m) => {
    const {small, A} = m, W = w - A.x0, yb = h - (small ? 28 : 66), top = A.y0 + (small ? 4 : 24), u = min((yb - top - (small ? 4 : 10)) / 8, W * .5 / 15.5), px = small ? 13 : 16, x = A.x0 + W * (small ? .03 : .05), T = still ? 9 : m.t;
    pen.fade(g, 0, 0, w, h, '#e9edf6', '#fbf8f1'); pen.fade(g, 0, yb, w, h - yb, '#d9c5a3', '#c9b189');
    let X = x;
    [[8, '30 cm에서', IMG, 1], [4, '물체', POST, 0], [2, '60 cm에서', IMG, 1]].forEach(([H, t, c, inv], i) => {
      const bw = H * u * .86 + (small ? 8 : 20), k = i === 1 ? 1 : ease((T - i * .5) / .6);
      g.save(); g.globalAlpha = k; if (inv) card(g, X, yb - H * u - (small ? 6 : 14), bw, H * u + (small ? 6 : 14), small ? 4 : 7); else { pen.box(g, X, yb - H * u - (small ? 6 : 14), bw, H * u + (small ? 6 : 14), small ? 4 : 7, '#39444e'); }
      glyph(g, X + bw / 2, yb - H * u / 2 - (small ? 3 : 7), H * u, {inv, c: inv ? '#f0a51e' : '#ffd45e'}); pen.chip(g, `${H} cm`, X + bw / 2, yb + (small ? 13 : 20), px, {c, W: w}); if (!small) pen.text(g, t, X + bw / 2, yb + 48, 14, {halo: 0, c: '#5b4a33', w: 600}); g.restore();
      X += bw + (small ? 14 : 34);
    });
    /* 넓이가 같은 두 네모: 8 × 2 와 4 × 4 */
    const v = small ? 10.5 : min(32, W * .4 / 9), gx = w - (small ? 8 : 40) - 8 * v, y1 = top + (small ? 8 : 26), y2 = y1 + 2 * v + (small ? 20 : 46), k = ease((T - 1.6) / 2.2);
    const cells = (n, wd, x0, y0, c) => { for (let i = 0; i < n; i++) pen.box(g, x0 + (i % wd) * v + 1, y0 + Math.floor(i / wd) * v + 1, v - 2, v - 2, small ? 2 : 3, c); };
    cells(16, 8, gx, y1, 'rgba(160,58,148,.6)'); pen.text(g, small ? '두 상 8 × 2' : '두 상의 키 8 × 2', gx + 4 * v, y1 - (small ? 8 : 14), px, {c: IMG, w: 600});
    if (k > 0) {
      for (let i = 0; i < 16; i++) { const a = [gx + (i % 8) * v, y1 + Math.floor(i / 8) * v], b = [gx + 2 * v + (i % 4) * v, y2 + Math.floor(i / 4) * v], q = ease(k * 1.8 - i / 20); if (q > 0) pen.box(g, mix(a[0], b[0], q) + 1, mix(a[1], b[1], q) + 1, v - 2, v - 2, small ? 2 : 3, `rgba(217,120,30,${.35 + .4 * q})`); }
      if (k > .95) pen.text(g, small ? '물체 4 × 4' : '물체의 키 4 × 4', gx + 4 * v, y2 + 4 * v + (small ? 9 : 16), px, {c: POST, w: 600, halo: small ? 4 : 5});
    }
    veil(g, m, h);
  };

  const bs = s => M.image(F0, s.x), none = s => s.x <= F0 + .02;
  const rail = {
    k: '두 자리', nick: '두 자리',
    s: {x: 30, D: 90}, b: {x: 30, D: 90}, act: 'x', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      x: {i: 1, at: [0, 0], n: '물체에서 렌즈까지', u: 'cm', min: 10, max: 80, step: 1, x0: 10, c: POS, t: POST},
      D: {i: 1, at: [0, 1], n: '물체에서 스크린까지', u: 'cm', min: 70, max: 100, step: 5, x0: 70, c: GAPC},
      b: {at: [1, 0], n: '빛이 모이는 곳', un: s => (none(s) ? '' : 'cm'), d: 1, c: IMG, f: s => clamp(bs(s), -999, 999), fmt: (v, s) => (none(s) ? '안 모여요' : trim(v, 1)), tag: () => '', lo: () => 0, hi: () => 130, e: s => (none(s) ? '렌즈를 지나도 퍼져요' : `${tint(IMG, `1/${trim(bs(s), 1)}`)} = 1/20 − ${tint(POST, `1/${num(s.x)}`)}`)},
      c: {at: [1, 1], n: '렌즈에서 스크린까지', u: 'cm', d: 0, c: SCR, tag: () => '', f: s => s.D - s.x, lo: () => 0, e: s => `${tint(GAPC, num(s.D))} − ${tint(POST, num(s.x))}`},
      g: {at: [2, 0], n: '점 하나가 번진 폭', u: 'cm', d: 1, c: BLUR, tag: () => '', f: s => min(20, blurOf(s)), fmt: v => (v < .02 ? '0' : trim(v, v < .1 ? 2 : 1)), lo: () => 0, hi: () => 7, e: s => (crisp(s) ? (blurOf(s) < .02 ? '스크린에 딱 모여요' : '거의 스크린에 모여요') : none(s) || bs(s) > s.D - s.x ? '스크린 뒤에서 모여요' : '스크린 앞에서 모여요')},
      h: {at: [2, 1], n: '상의 크기', u: '배', d: 2, c: SIZE, tag: () => '', f: s => M.size(s.x, s.D - s.x), fmt: v => trim(v, 2), lo: () => 0, hi: () => 5, e: s => `${tint(SCR, num(s.D - s.x) + ' cm')} ÷ ${tint(POST, num(s.x) + ' cm')}`},
    },
    l: [['x', 'b', '초점 거리 20 cm 렌즈'], ['x', 'c'], ['D', 'c'], ['b', 'g', '스크린과 견줘요'], ['c', 'g'], ['c', 'h']],
    steps: [
      {
        k: '예상', h: '렌즈만 옮기면 또렷한 상이<br>또 생길까요?', p: '등 상자의 ㄱ 모양이 반투명한 스크린에 또렷하게 맺혔어요. 등 상자와 스크린은 그대로 두고 렌즈만 스크린 쪽으로 밀어요.',
        s: {x: 30, D: 90}, show: [], fix: 1, ui: {view: 1}, ask: ['다시는 안 생긴다', '한 번 더 생긴다', '어디서나 또렷하다'],
        a: {h: '흐려졌다가<br>한 번 더 또렷해져요', show: [], ui: {shots: 1, view: 1}, enter: m => { m.to({x: 60}, 4600); }, p: ['또렷한 자리가 하나뿐일 것 같지요. 그런데 30 cm를 더 밀었더니 이번에는 작은 상이 또렷하게 맺혔어요.', '맞아요. 30 cm를 더 밀었더니 이번에는 작은 상이 또렷하게 맺혔어요. 왜 하필 그 자리일까요?', '사이에서는 흐려져요. 그런데 30 cm를 더 밀었더니 이번에는 작은 상이 또렷하게 맺혔어요.']},
        go: '왜 두 번일까요?',
      },
      {
        k: '흐린 까닭', h: '45 cm에 두면 빛이<br>스크린 앞에서 모여요', p: '한 점에서 나온 빛은 렌즈를 지나 한 점에 모여요. 지금은 스크린보다 9 cm 앞에서 모였다가 다시 퍼져서 흐려요. 렌즈를 끌어서 스크린에 딱 모이게 해 보세요.',
        s: {x: 45, D: 90}, b: {x: 45, D: 90}, show: ['b', 'c', 'g'], fix: ['D'], ui: {view: 1, k: 1, tip: 1}, need: m => !m.tw && !m.hold && (m.s.x === 30 || m.s.x === 60),
        a: {h: ({s}) => `${num(s.x)} cm에 두면<br>빛이 스크린에 딱 모여요`, show: ['b', 'c', 'g'], ui: {view: 1, k: 1, tip: 1}, p: ({s}) => `빛이 모이는 곳까지도 ${num(90 - s.x)} cm, 스크린까지도 ${num(90 - s.x)} cm예요. 이런 자리는 30 cm와 60 cm 두 곳뿐이에요. 다른 한 곳에도 두어 보세요.`},
      },
      {
        k: '거꾸로', h: '빛은 왔던 길을<br>거꾸로도 갈 수 있어요', p: '30 cm를 가서 렌즈를 만나고 60 cm를 더 가서 모이는 길이 있어요. 이 그림을 좌우로 뒤집으면 60 cm를 가서 30 cm 만에 모이는 길이 돼요. 그래서 30과 60이 자리를 바꾼 곳에서도 또렷해요.',
        s: {x: 30, D: 90}, show: ['b', 'c', 'g'], lit: [], fix: 1, ui: {flip: 1},
      },
      {
        k: '크기', h: '한 번은 2배,<br>한 번은 절반이에요', p: '상의 크기는 스크린까지의 거리 ÷ 물체까지의 거리예요. 60 ÷ 30 = 2배와 30 ÷ 60 = 0.5배를 곱하면 1이에요. 그래서 8 cm와 2 cm인 두 상만 재어도 √(8 × 2) = 4 cm인 물체의 키를 알아요.',
        s: {x: 30, D: 90}, lit: ['c', 'h'], fix: 1, ui: {three: 1},
      },
      {
        k: '좁히기', h: '스크린을 당겨서<br>두 자리를 하나로 모으세요', p: '보라색 곡선은 렌즈를 그 자리에 두었을 때 물체에서 상까지의 거리예요. 스크린까지의 거리와 만나는 곳이 또렷한 자리예요. 스크린을 왼쪽으로 끌어 보세요.',
        s: {x: 30, D: 100}, b: {x: 30, D: 100}, act: 'D', show: [], lit: ['D'], fix: ['x'], ui: {val: 1, kD: 1, ghost: 1}, need: m => !m.tw && m.s.D <= 80,
        a: {h: ({s}) => (s.D < 80 ? '80 cm보다 좁으면<br>또렷한 자리가 없어요' : '80 cm에서<br>두 자리가 하나로 만나요'), show: [], ui: {val: 1, kD: 1, ghost: 1}, p: '초점 거리가 20 cm인 렌즈는 물체와 상 사이가 적어도 80 cm, 곧 초점 거리의 4배는 되어야 해요. 그보다 좁히면 어디에 두어도 흐려요. 더 좁혀 보세요.'},
      },
      {
        k: '재기', h: '두 자리 사이만 재면<br>초점 거리를 알아요', p: '긴 쪽과 짧은 쪽을 더하면 90, 빼면 30이에요. 그래서 60과 30이지요. 렌즈의 초점 거리는 60 × 30 ÷ 90 = 20 cm예요. 렌즈의 가운데가 어디인지 몰라도 잴 수 있어요. <b>f = (D² − s²)/4D</b>',
        s: {x: 30, D: 90}, show: ['b', 'c', 'g', 'h'], lit: [], fix: 1, ui: {bars: 1, ghost: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (crisp(s) ? `${num(s.x)} cm에서 또렷한<br>${trim((s.D - s.x) / s.x, 2)}배 상이 맺혀요` : s.D < 80 ? '스크린이 너무 가까워<br>어디서도 또렷하지 않아요' : `${num(s.x)} cm에서는<br>상이 흐려요`), p: '렌즈와 스크린을 끌어 보세요. 렌즈의 점이 갈색 점선에 닿는 자리에서 상이 또렷해요. 렌즈의 초점 거리는 20 cm예요. <b>f = (D² − s²)/4D</b>',
        s: {x: 40, D: 90}, b: {x: 30, D: 90}, ui: {val: 1, live: 1, k: 1, kD: 1, view: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 렌즈의 초점 거리를<br>직접 재어 보세요', p: '다른 렌즈로 바꾸고 스크린을 100 cm에 두었어요. 렌즈를 끌어 또렷한 두 자리를 찾고, f = (D² − s²)/4D로 셈해요.',
            s: {x: 40, D: 100}, b: {x: 40, D: 100}, show: [], keep: 1, fix: ['D'], ui: {view: 1, k: 1, f: 16, marks: 1}, after: {k: 0, marks: 2}, ask: ['16 cm', '20 cm', '25 cm'], ok: 0,
            yes: '맞았어요. 16 cm예요', then: m => { m.mem.seen = [20, 80]; m.to({x: 20}, 900); }, yp: '20 cm와 80 cm에서 또렷하니 두 자리 사이는 60 cm예요. (100² − 60²) ÷ 400 = 6400 ÷ 400 = 16 cm예요.',
            why: ['', '앞에서 쓰던 렌즈의 값이에요. 렌즈를 끌면서 또렷한 자리의 눈금을 읽어 보세요.', '두 자리가 하나로 만날 때의 값이에요. 이 렌즈는 또렷한 자리가 두 곳이에요.'],
          },
          {
            h: '두 상의 키가 9 cm와 4 cm면<br>물체의 키는 얼마일까요?', p: '물체와 스크린은 그대로 두고 렌즈만 옮겨서 얻은 또렷한 두 상이에요. 물체는 상자 속에 있어서 잴 수 없어요.',
            s: {x: 30, D: 90}, b: {x: 30, D: 90}, show: [], keep: 1, fix: 1, ui: {nine: 1}, after: {nine: 2}, ask: ['5 cm', '6 cm', '6.5 cm'], ok: 1,
            yes: '맞았어요. 6 cm예요', yp: '두 배율을 곱하면 1이니 물체의 키를 제곱하면 9 × 4 = 36이에요. 6 cm인 물체가 1.5배와 3분의 2배로 맺힌 거예요.',
            why: ['9에서 4를 뺀 값이에요. 두 크기를 어떻게 셈하면 배율이 사라질까요?', '', '9와 4의 한가운데 값이에요. 두 상의 배율은 더해서가 아니라 곱해서 1이 돼요.'],
          },
          {
            h: '물체와 똑같은 크기로<br>또렷하게 맺히게 하세요', p: '처음의 초점 거리 20 cm 렌즈예요. 렌즈와 스크린을 모두 옮길 수 있어요.',
            s: {x: 30, D: 100}, b: {x: 30, D: 100}, show: [], ui: {view: 1, k: 1, kD: 1}, btn: '확인하기', after: {val: 1, live: 1, view: 2, k: 0, kD: 0},
            ok: m => m.s.x === 40 && m.s.D === 80, yes: '맞았어요. 40 cm와 80 cm예요', yp: '크기가 같으려면 물체 쪽과 스크린 쪽 거리가 같아야 해요. 1/a + 1/a = 1/20이니 a = 40 cm, 스크린까지는 80 cm예요. 두 자리가 하나로 만난 바로 그 자리예요.',
            no: ({s}) => (abs(s.D - 2 * s.x) < .5 ? `크기는 같은데 ${trim(blurOf(s), 1)} cm 번졌어요. 가운데를 지키면서 스크린을 옮겨 보세요.` : crisp(s) ? `또렷한데 ${trim(M.size(s.x, s.D - s.x), 2)}배예요. 렌즈가 한가운데 와야 크기가 같아요.` : '크기가 같으려면 렌즈가 물체와 스크린의 한가운데에 있어야 해요.'),
          },
        ],
      },
    ],
    enter(m) { m.mem.seen = []; },
    tick(m) { const {ui, s, mem} = m; if (s.x > s.D - 10) { s.x = s.D - 10; m.dirty = true; } if (ui.marks && blurOf(s, ui.f || F0) < .06 && !mem.seen.includes(round(s.x))) mem.seen.push(round(s.x)); },
    knobs(m) {
      const {ui, s, small} = m, G = geo(m), L = [], y = G.yb - (small ? 3 : 6);
      if (ui.k) L.push({id: 'x', x: G.X(s.x), y, r: 34});
      if (ui.kD) L.push({id: 'D', x: G.X(s.D), y, r: 34});
      return L;
    },
    pull(m, id, x) {
      const G = geo(m), v = (x - G.X(0)) / G.z;
      if (id === 'x') m.set({x: clamp(round(v), 10, min(80, m.s.D - 10))}, 'x'); else m.set({D: clamp(round(v / 5) * 5, 70, 100)}, 'D');
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, f = ui.f || F0;
      if (ui.flip) return mirrorWay(g, w, h, m);
      if (ui.three) return threeSizes(g, w, h, m);
      if (ui.nine) return nine(g, w, h, m);
      const G = geo(m), {X, Y, ay, zy, top} = G, px = small ? 13 : 15, b = M.image(f, s.x), R = M.spots(f, s.D), ok = crisp(s, f);
      room(g, w, h, m, G);
      if (ui.val) valley(g, m, G, s, ui.live);
      if (ui.bars) bars(g, m, G, s);
      pen.line(g, [[X(0), ay], [X(s.D) + 6, ay]], 'rgba(110,125,145,.55)', 1.3, [7, 5]);
      /* 스크린 */
      post(g, m, G, X(s.D), ay + 7 * zy);
      const cut = board(g, m, G, X(s.D), 7, '#ffffff', '#aab6c1');
      const on = ui.ghost ? null : s.x;
      if (on) { g.save(); cut(); shine(g, m, X(s.D), ay, zy, s.x, s.D, f, {k: small ? .62 : .55, sk: -.17}); g.restore(); }
      lampBox(g, m, G);
      /* 빛 */
      g.save(); g.beginPath(); g.rect(X(0) - 2, ay - 7.4 * zy, X(s.D) - X(0) + 2, 14.8 * zy); g.clip();
      if (ui.ghost) R.forEach((a, i) => bundle(g, m, G, a, s.D, {c: i ? 'rgba(160,58,148,.75)' : 'rgba(217,120,30,.85)', few: 1})); else bundle(g, m, G, s.x, s.D, {f, fill: 1});
      g.restore();
      if (ui.ghost) R.forEach(a => glass(g, m, G, X(a))); else glass(g, m, G, X(s.x));
      if (ui.ghost && !R.length) pen.chip(g, '또렷한 자리가 없어요', X(s.D / 2), ay, fs, {c: BLUR, W: w});
      if (ui.tip && b > 0 && b < 130) {
        const x = X(s.x + b), y = Y(-H0 / 2 * b / s.x);
        if (x < G.x1 && y < G.yb) { pen.dot(g, x, y, small ? 4 : 7, IMG); if (!ok) pen.chip(g, '모인 점', x, y + (small ? 14 : 25), px, {c: IMG, W: w}); }
      }
      const e = X(s.x), ty = ay - W0 / 2 * 1.35 * zy - (small ? 11 : 20);
      if (!ui.ghost && !ui.val && !(ui.shots && small)) pen.chip(g, `${num(s.x)} cm`, e, ty, fs, {c: POST, W: w});
      if (ui.ghost && !ui.val && !ui.bars) for (const a of R) pen.chip(g, `${num(a)} cm`, X(a), ty, fs, {c: POST, W: w});
      if (ui.ghost && ui.val && !small) for (const a of R) pen.chip(g, `${trim(a, 1)} cm`, X(a), G.yb - 34, 14, {c: POST, W: w});
      /* 스크린을 앞에서 본 그림 */
      const q = min(small ? 74 : 150, G.up - (small ? 14 : 22));
      if (ui.view === 2) { const Q = small ? 62 : 128; view(g, m, G.x0 + (small ? 0 : 4), top + (small ? 0 : 4), Q, s.x, s.D, f, small ? '' : '스크린에는', C.soft); }
      else if (ui.shots) {
        const a = 30, k = still ? 1 : clamp((s.x - 58) / 2, 0, 1), y = top + (small ? 0 : 4);
        view(g, m, X(20) - q / 2, y, q, a, s.D, f, '30 cm에서', POST); view(g, m, X(72) - q / 2, y, q, k > .5 ? 60 : s.x, s.D, f, k > .5 ? '60 cm에서' : `${num(s.x)} cm`, k > .5 ? POST : C.soft);
      } else if (ui.view) {
        const x = min(X(s.D) - q / 2, G.x1 - q); view(g, m, x, top + (small ? 0 : 4), q, s.x, s.D, f, small ? '' : '스크린을 뒤에서 보면', C.soft);
      }
      if (ui.marks) for (const a of m.mem.seen || []) { const y = G.top + (small ? 12 : 30); pen.line(g, [[X(a), y], [X(a), G.yb]], SIZE, small ? 1.4 : 2, [5, 4]); pen.chip(g, small ? `${num(a)}` : `${num(a)} cm 또렷`, X(a) + (!small && a > 70 ? 12 : 0), y, px, {al: !small && a > 70 ? 'right' : 'center', c: SIZE, W: w}); }
      if (ui.marks === 2) { const y = G.top + (small ? 40 : 84); pen.span(g, X(20), y, X(80), y, SIZE, small ? 2 : 3); pen.chip(g, '60 cm', X(50), y, fs, {c: SIZE}); }
      veil(g, m, h);
      for (const k of rail.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'x' ? POST : GAPC, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  /* 문제: 9 cm 와 4 cm */
  const nine = (g, w, h, m) => {
    const {small, A, ui} = m, W = w - A.x0, yb = h - (small ? 28 : 60), top = A.y0 + (small ? 4 : 16), u = min((yb - top - 14) / 9, W / 24), px = small ? 13 : 17;
    pen.fade(g, 0, 0, w, h, '#e9edf6', '#fbf8f1'); pen.fade(g, 0, yb, w, h - yb, '#d9c5a3', '#c9b189');
    let X = A.x0 + (W - u * 17 - (small ? 60 : 150)) / 2;
    [[9, IMG, 1], [6, POST, 0], [4, IMG, 1]].forEach(([H, c, inv]) => {
      const hide = !inv && ui.nine === 1, bw = H * u * .86 + (small ? 10 : 22), bh = H * u + (small ? 6 : 14);
      if (inv) card(g, X, yb - bh, bw, bh, small ? 4 : 7); else pen.box(g, X, yb - bh, bw, bh, small ? 4 : 7, '#39444e');
      if (hide) pen.text(g, '?', X + bw / 2, yb - bh / 2, H * u * .5, {halo: 0, c: '#ffd45e', w: 600}); else glyph(g, X + bw / 2, yb - bh / 2, H * u, {inv, c: inv ? '#f0a51e' : '#ffd45e'});
      pen.chip(g, hide ? '물체' : `${H} cm`, X + bw / 2, yb + (small ? 14 : 28), px, {c, W: w}); X += bw + (small ? 20 : 50);
    });
    veil(g, m, h);
  };

  /* ══ 2. 카메라와 눈 ══ */
  const ADD = '#2d6fb8', PW = '#7a4fa0', FL = C.orange, FLT = C.orangeT, OUT = C.green;
  const daisy = (g, x, y, r, o = {}) => {
    const {pot = 1} = o;
    g.save(); g.translate(x, y); g.scale(r, r);
    if (pot) { pen.line(g, [[0, 0], [.06, 1.1], [0, 2]], '#4f9a5a', .13); g.beginPath(); g.moveTo(.05, 1.3); g.quadraticCurveTo(.6, .95, .85, 1.25); g.quadraticCurveTo(.5, 1.55, .05, 1.3); g.closePath(); g.fillStyle = '#6db36b'; g.fill(); pen.area(g, [[-.62, 1.95], [.62, 1.95], [.46, 3], [-.46, 3]], '#c8714a'); pen.box(g, -.72, 1.78, 1.44, .34, .08, '#d98660'); }
    for (let i = 0; i < 11; i++) { const a = i * 2 * PI / 11; oval(g, cos(a) * .62, sin(a) * .62, .42, .2, i % 2 ? '#fbd0de' : '#f3aec6', a); }
    pen.dot(g, 0, 0, .34, '#f4b52a'); for (let i = 0; i < 9; i++) pen.dot(g, cos(i * 2.4) * .2, sin(i * 2.4) * .2, .04, '#d08a12');
    g.restore();
  };
  const hills = (g, x, y, r) => {
    const P = L => L.map(([a, b]) => [x + a * r, y + b * r]);
    pen.area(g, P([[-1.5, .6], [-.85, -.25], [-.5, .1], [-.1, .6]]), '#a9c7ba'); pen.area(g, P([[-.9, .6], [0, -.85], [.95, .6]]), '#7fae92'); pen.area(g, P([[-.24, -.46], [0, -.85], [.25, -.46], [.1, -.36], [0, -.5], [-.12, -.34]]), '#fbfdff'); pen.area(g, P([[.2, .6], [.85, -.1], [1.5, .6]]), '#96bda6');
  };
  /* 사진 한 장: 꽃이나 먼 산. b 는 번진 반지름(px) */
  const photo = (g, m, x, y, w, h, far, b, t, c) => {
    const {small} = m;
    card(g, x, y, w, h, small ? 6 : 10); g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, small ? 4 : 7); g.clip();
    pen.fade(g, x, y, w, h, '#cfe5f4', '#eef6ee');
    soft(g, m, b, () => { if (far) hills(g, x + w / 2, y + h * .58, h * .56); else { pen.box(g, x - 20, y + h * .78, w + 40, h * .5, 0, '#c9dcb4'); daisy(g, x + w / 2, y + h * .44, h * .27); } });
    g.restore(); if (t) pen.chip(g, t, x + w / 2, y + h + (small ? 4 : 6), small ? 13 : 15, {c: c || C.soft, W: m.w});
  };
  const field = (g, w, h, m, a = '#e6eff7', b = '#f8f7ef') => { pen.fade(g, 0, 0, w, h, a, b); };
  /* 카메라: 센서가 오른쪽, 렌즈가 왼쪽. v 는 센서에서 렌즈까지(mm) */
  const cam = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 26), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 2 : 6), H = h - top - (small ? 10 : 30), zz = small ? 1.45 : clamp((x1 - x0) / 225, 2.4, 3.6), xs = x1 - (small ? 20 : 50), ay = top + H * (small ? .6 : .56);
    const near = xs - 62.5 * zz - (small ? 80 : 190), far = x0 + (small ? 20 : 50);
    return {x0, x1, top, H, zz, xs, ay, r: 15 * zz, X: v => xs - v * zz, obj: q => mix(far, near, clamp(q / 4, 0, 1) ** .7), base: min(ay + 34 * zz, h - (small ? 12 : 42))};
  };
  const camera = (g, m, G, v, p, o = {}) => {
    const {small} = m, {zz, xs, ay, x1, r, X} = G, bx = xs - 36 * zz, H = 27 * zz, xl = X(v), t = small ? 3 : 6;
    /* 몸통(자른 모습) */
    g.save(); g.shadowColor = 'rgba(40,50,70,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    pen.box(g, bx, ay - H, x1 - bx, 2 * H, small ? 7 : 14, '#3a4550'); pen.area(g, [[bx + 9 * zz, ay - H + 2], [bx + 12 * zz, ay - H - 8 * zz], [bx + 27 * zz, ay - H - 8 * zz], [bx + 31 * zz, ay - H + 2]], '#3a4550'); g.restore();
    pen.box(g, bx + t, ay - H + t, x1 - bx - 2 * t, 2 * H - 2 * t, small ? 5 : 9, '#eef2f6');
    /* 바깥 통과 렌즈를 단 안쪽 통 */
    const ro = r + (small ? 5 : 10), xo = xs - 46 * zz;
    pen.box(g, xl, ay - r - t * .4, bx + 6 - xl, 2 * r + t * .8, 2, '#f5f8fb');
    for (const q of [-1, 1]) { pen.box(g, xl - (small ? 3 : 7), q < 0 ? ay - r - t : ay + r, bx - xl + (small ? 5 : 12), t, 2, '#8895a2'); pen.box(g, xo, q < 0 ? ay - ro - t : ay + ro, bx - xo + 2, t, 2, '#55626e'); pen.box(g, bx - 1, q < 0 ? ay - H * .92 : ay + ro, t, H * .92 - ro, 1, '#3a4550'); }
    pen.box(g, bx - 2, ay - r, t + 4, 2 * r, 0, '#eef2f6');
    /* 센서 */
    pen.box(g, xs, ay - 13 * zz, small ? 4 : 8, 26 * zz, 1, IMG); pen.box(g, xs + (small ? 4 : 8), ay - 14 * zz, small ? 4 : 8, 28 * zz, 1, '#6d7a86');
    if (!o.bare) lens(g, xl, ay, r, small ? 4.6 : 9.5, small);
    if (abs(p) > .05) { const xf = xl - (small ? 10 : 24); for (const q of [-1, 1]) pen.box(g, xf - (small ? 3 : 6), q < 0 ? ay - r - t * 1.5 : ay + r + t * .5, small ? 9 : 22, t, 2, ADD); lens(g, xf, ay, r, p * (small ? .8 : 1.5), small, ADD); }
  };
  /* 꽃(또는 먼 산)에서 센서까지. foc 은 빛이 모이는 곳(센서 쪽으로 mm) */
  const cone = (g, m, G, q, v, foc, p) => {
    const {small} = m, {ay, r, X, xs, x0} = G, xl = X(v), xf = abs(p) > .05 ? xl - (small ? 10 : 24) : xl, xo = G.obj(q), y = r * .86, xb = xl + foc * G.zz;
    for (const k of [1, .5, -.5, -1]) {
      const far = q < .2, A = far ? [x0 - 40, ay + k * y] : [xo, ay], e = xs, Y = ay + k * y * (1 - (e - xl) / (xb - xl));
      ray(g, [A, [xf, ay + k * y], [xl, ay + k * y], [e, Y]], m, RAY, {d: RAYD, w: small ? 1.3 : 2.1});
    }
  };
  const shoot = (g, w, h, m) => {
    const {ui, s, small, fs} = m, G = cam(m), {ay, X, xs, zz, x0, x1, top, base} = G, q = s.q, p = s.p, foc = M.sensor(M.CAM + p, q), v = ui.stay ? 50 : ui.kext ? 50 + (m.mem.ext || 0) : foc, xo = G.obj(q), far = q < .2;
    field(g, w, h, m); pen.fade(g, 0, base, w, h - base, '#dccfb6', '#cfbf9f'); g.fillStyle = '#c0ae8c'; g.fillRect(0, base, w, small ? 2 : 3);
    g.save(); if (!far) g.globalAlpha = .4; hills(g, x0 + (small ? 34 : 96), base - (small ? 24 : 58), small ? 40 : 96); g.restore();
    pen.line(g, [[x0 - 40, ay], [xs, ay]], 'rgba(110,125,145,.5)', 1.2, [7, 5]);
    /* 삼각대 */
    const cx = xs - 14 * zz; for (const k of [-1, 0, 1]) pen.line(g, [[cx, ay + 26 * zz], [cx + k * 22 * zz, base + (small ? 6 : 16)]], '#5d6873', small ? 3 : 6);
    camera(g, m, G, v, p);
    if (!far) daisy(g, xo, ay, small ? 13 : 32, {pot: 0}), pen.line(g, [[xo, ay + (small ? 12 : 30)], [xo, base - (small ? 14 : 26)]], '#4f9a5a', small ? 2 : 4), pen.area(g, [[xo - (small ? 10 : 25), base - (small ? 17 : 40)], [xo + (small ? 10 : 25), base - (small ? 17 : 40)], [xo + (small ? 8 : 19), base], [xo - (small ? 8 : 19), base]], '#c8714a');
    cone(g, m, G, q, v, foc, p);
    if (abs(v - foc) > .4 && xs - 8 < x1) { const b = X(v) + foc * zz; if (b < w - 4) { pen.dot(g, b, ay, small ? 3.4 : 6, IMG); } }
    /* 렌즈에서 센서까지 */
    const y = ay + 15 * zz + (small ? 14 : 28), xl = X(v), e = small ? 4 : 6;
    if (!ui.ask) { pen.span(g, xl, y, xs, y, OUT, small ? 2.2 : 3.2, e); pen.chip(g, `${trim(v, 1)} mm`, (xl + xs) / 2, y, small ? 13 : fs, {c: OUT, W: w}); }
    if (v > 50.4 && ui.ext) { const Y = ay - 15 * zz - (small ? 15 : 32); pen.line(g, [[X(50), Y - 4], [X(50), ay - 15 * zz]], '#8b97a2', small ? 1.2 : 1.8, [4, 4]); pen.arrow(g, X(50), Y, xl, Y, OUT, small ? 3 : 5); pen.chip(g, `${trim(v - 50, 1)} mm 앞으로`, small ? xl - 2 : xl + 4, Y - (small ? 13 : 22), small ? 13 : 15, {al: 'right', c: OUT, W: w}); }
    if (!far) { const Y = base + (small ? 4 : 14); pen.chip(g, `${num(100 / q)} cm 앞`, xo, small ? Y : Y, small ? 13 : fs, {c: FLT, W: w}); } else pen.chip(g, '먼 산', x0 + (small ? 30 : 96), base + (small ? 4 : 14), small ? 13 : fs, {c: '#35614a', W: w});
    if (abs(p) > .05) pen.chip(g, `${p > 0 ? '+' : ''}${num(p)} D`, xl - (small ? 10 : 24), ay + 15 * zz + (small ? 34 : 62), small ? 13 : 15, {c: ADD, W: w});
    const pw = small ? 66 : 136, ph = small ? 48 : 98, b = abs(v - foc) / foc * 25 / 36 * pw * .8;
    photo(g, m, x0 + (small ? 0 : 14), top + (small ? 0 : 6), pw, ph, far, b, small ? '' : '찍힌 사진', C.soft);
    if (!small && !ui.kext) pen.text(g, '꽃까지의 거리는 줄여서 그렸어요', x1, h - 18, 13, {al: 'right', halo: 0, c: C.soft});
    veil(g, m, h);
    for (const k of cam2.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'q' ? FLT : OUT, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
  };
  /* 도수가 다른 세 렌즈를 같은 자 위에 */
  const powers = (g, w, h, m) => {
    const {small, A, fs, ui} = m, x0 = A.x0 + (small ? 34 : 96), x1 = w - (small ? 12 : 44), top = A.y0 + (small ? 0 : 8), yb = h - (small ? 22 : 44), T = still ? 9 : m.t, two = ui.add, N = two ? 60 : 215, z = (x1 - x0) / N, H = (yb - top) / 3, px = small ? 13 : 15, r = min(H * .37, small ? 24 : 46);
    field(g, w, h, m, '#e9edf6', '#fbf8f1');
    pen.box(g, x0 - (small ? 6 : 14), yb, x1 - x0 + (small ? 12 : 34), small ? 18 : 32, 3, '#fbf3df');
    for (let v = 0; v <= N; v += two ? 5 : 10) { const big = v % (two ? 10 : 50) === 0; pen.line(g, [[x0 + v * z, yb], [x0 + v * z, yb + (small ? (big ? 6 : 4) : big ? 11 : 6)]], '#6d5a40', big ? 1.7 : 1); if (big) pen.text(g, `${v}`, x0 + v * z, yb + (small ? 12.5 : 21), px, {halo: 0, c: '#5b4a33'}); }
    pen.text(g, 'mm', x1 + (small ? 2 : 20), yb - (small ? 7 : 12), 13, {al: small ? 'right' : 'center', c: '#5b4a33'});
    const rows = two ? [[20, 50, '20 D'], [5, 200, '5 D'], [25, 40, '20 + 5 = 25 D']] : [[5, 200, '5 D'], [10, 100, '10 D'], [20, 50, '20 D']];
    rows.forEach(([P, f, t], i) => {
      const y = top + H * (i + .5) + (small ? 3 : 4), k = ease((T - i * 1.1) / 1.2), fx = x0 + f * z, e = min(f, N * 1.04), both = two && i === 2;
      pen.line(g, [[A.x0 - 20, y], [x1, y]], 'rgba(110,125,145,.45)', 1.2, [7, 5]);
      if (both) { for (const q of [-1, 1]) { const Y = y + q * r * .86; pen.area(g, [[x0, Y], [x0 + 50 * z, y], [x0 + 40 * z, y]], 'rgba(45,111,184,.22)'); pen.line(g, [[x0, Y], [x0 + 50 * z, y]], PW, small ? 1.2 : 1.8, [6, 5]); } pen.dot(g, x0 + 50 * z, y, small ? 3.6 : 6, 'rgba(122,79,160,.55)'); if (k > .95) { const Y = y - (small ? 9 : 17); pen.arrow(g, x0 + 50 * z, Y, x0 + 40.5 * z, Y, ADD, small ? 2.6 : 4.4); if (!small) pen.text(g, '5 D만큼 더 꺾어요', x0 + 46 * z, Y - 17, 14, {c: ADD, w: 600}); } }
      for (const q of [1, .5, -.5, -1]) if (!(both && abs(q) < 1)) ray(g, [[A.x0 - 20, y + q * r * .86], [x0, y + q * r * .86], [x0 + e * z, y + q * r * .86 * (1 - e / f)]], m, RAY, {d: RAYD, w: small ? 1.3 : 2.1, k});
      if (both) { lens(g, x0 - (small ? 3 : 6), y, r, small ? 4.6 : 9.5, small, PW); lens(g, x0 + (small ? 4 : 8), y, r, small ? 1.6 : 3, small, ADD); } else lens(g, x0, y, r, (small ? .24 : .5) * P * .95, small, two && i ? ADD : PW);
      if (k > .95) { if (f <= N) { pen.dot(g, fx, y, small ? 3.6 : 6, IMG); pen.chip(g, `${f} mm`, fx, y + (small ? 16 : 27), px, {c: IMG, W: w}); } else pen.chip(g, `${f} mm에서 모여요`, x1, y + (small ? 16 : 27), px, {al: 'right', c: IMG, W: w}); }
      pen.chip(g, t, x0 + (small ? 14 : 24), y - r + (small ? 1 : 0), small ? 13 : fs, {al: 'left', c: two && i === 1 ? ADD : PW, W: w});
    });
    veil(g, m, h);
  };
  /* 눈의 단면. (x, y) 가 눈알의 가운데, R 반지름. b 는 수정체가 부푼 정도 */
  const eyeball = (g, x, y, R, b, small) => {
    pen.dot(g, x, y, R + (small ? 3 : 6), '#f4c9b4'); pen.dot(g, x, y, R, '#fdf6f0');
    g.beginPath(); g.arc(x, y, R - (small ? 1 : 2), -1.05, 1.05); g.strokeStyle = IMG; g.lineWidth = small ? 3 : 6; g.stroke();
    /* 각막과 홍채 */
    g.beginPath(); g.arc(x - R * .56, y, R * .56, PI * .64, PI * 1.36); g.fillStyle = 'rgba(190,222,243,.7)'; g.fill(); g.strokeStyle = '#7fb0d4'; g.lineWidth = small ? 1.4 : 2.4; g.stroke();
    for (const q of [-1, 1]) pen.line(g, [[x - R * .72, y + q * R * .64], [x - R * .76, y + q * R * .27]], '#7a5638', small ? 3 : 6);
    lens(g, x - R * .6, y, R * .36, b, small, '#5b95cf');
    pen.line(g, [[x + R * .98, y + R * .12], [x + R * 1.3, y + R * .26]], '#eab78f', small ? 7 : 15);
  };
  const eyes = (g, w, h, m) => {
    const {small, A, fs} = m, W = w - A.x0 - (small ? 0 : 20), top = A.y0 + (small ? 4 : 14), H = h - top - (small ? 10 : 34), cw = W / 2, R = min(H * .32, cw * .27), px = small ? 13 : 15;
    field(g, w, h, m, '#eef1f7', '#fbf8f3');
    const old = m.ui.old;
    [['먼 산을 볼 때', 0, small ? 3 : 6], ['25 cm 앞 책을 볼 때', 4, old ? (small ? 4.8 : 10) : small ? 6.6 : 14]].forEach(([t, q, b], i) => {
      const x = A.x0 + cw * i + cw * .68, y = top + H * .5, xl = x - R * .6, rr = R * .27, xb = x + R * .97, ox = A.x0 + cw * i + cw * .1, sick = old && i, xg = x - R * 1.42, bk = ox + (small ? 14 : 32);
      if (i) pen.line(g, [[A.x0 + cw, top], [A.x0 + cw, top + H]], C.line, 1.5);
      if (q) { g.save(); g.translate(ox + (small ? 6 : 14), y); const z = small ? .42 : 1; g.scale(z, z); g.transform(1, -.14, 0, 1, 0, 0); pen.box(g, -26, -38, 52, 76, 5, '#3f7fb5'); pen.box(g, -21, -34, 44, 68, 3, '#fffdf6'); for (let k = 0; k < 6; k++) pen.line(g, [[-15, -24 + k * 10], [k === 5 ? 2 : 16, -24 + k * 10]], '#b6bfc8', 3); g.restore(); } else hills(g, ox + (small ? 6 : 14), y, small ? 17 : 42);
      eyeball(g, x, y, R, b, small);
      for (const k of [1, -1]) ray(g, sick ? (old === 2 ? [[bk, y], [xg, y + k * rr * .82], [xl, y + k * rr], [xb, y]] : [[bk, y], [xl, y + k * rr], [xb, y + k * rr * .24]]) : [q ? [bk, y] : [bk, y + k * rr], [xl, y + k * rr], [xb, y]], m, RAY, {d: RAYD, w: small ? 1.4 : 2.3});
      pen.text(g, small && i ? '책을 볼 때' : t, A.x0 + cw * i + cw / 2, top + (small ? 9 : 16), small ? 13.5 : 18, {halo: 0, w: 600});
      if (sick && old === 2) { lens(g, xg, y, R * .44, small ? 2.4 : 5, small, ADD); pen.chip(g, '+2 D', xg, y - R * .44 - (small ? 12 : 20), px, {c: ADD, W: w}); }
      pen.chip(g, `약 ${num(M.eye(sick ? 2 : q))} D`, xl, y - R - (small ? 9 : 20), small ? 13 : fs, {c: PW, W: w});
      const yy = y + R + (small ? 13 : 26); pen.span(g, xl, yy, xb, yy, OUT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '17 mm', (xl + xb) / 2, yy + (small ? 13 : 0), px, {c: OUT, W: w});
      if (!small) pen.text(g, sick ? '덜 두꺼워진 수정체' : i ? '두꺼운 수정체' : '얇은 수정체', (xl + xb) / 2, yy + 32, 15, {halo: 0, c: C.soft, w: 600});
    });
    veil(g, m, h);
  };
  /* 근시 눈과 안경. 망막에서 어긋난 거리는 크게 부풀려 그린다 */
  const glasses = (g, w, h, m) => {
    const {small, A, fs, s} = m, W = w - A.x0, top = A.y0 + (small ? 0 : 8), H = h - top - (small ? 8 : 30), R = min(H * .37, W * .2), x = A.x0 + W * (small ? .7 : .66), y = top + H * .5, xl = x - R * .6, xb = x + R * .97, P = M.eye(2), foc = M.sensor(P + s.p, 0), xf = xb + clamp((foc - M.EYE) * (xb - xl) / M.EYE * 9, -R * .75, R * .5), xg = x - R * 1.62, rr = R * .27, px = small ? 13 : 15, on = abs(s.p) > .05;
    field(g, w, h, m, '#e6eff7', '#f8f7ef'); hills(g, A.x0 + W * (small ? .13 : .15), y + (small ? 6 : 14), small ? 34 : 86);
    eyeball(g, x, y, R, small ? 5 : 11, small);
    const yg = rr * (1 + s.p * .02);
    for (const k of [1, .5, -.5, -1]) ray(g, [[A.x0 - 20, y + k * yg], [xg, y + k * yg], [xl, y + k * rr], [xb, y + k * rr * (1 - (xb - xl) / (xf - xl))]], m, RAY, {d: RAYD, w: small ? 1.3 : 2.1});
    if (xf < xb + 2) pen.dot(g, xf, y, small ? 3.6 : 6, IMG);
    if (on) { lens(g, xg, y, R * .5, s.p * (small ? 1 : 2), small, ADD); pen.line(g, [[xg, y - R * .5], [xg + R * .2, y - R * .56], [xg + R * 1.5, y - R * .44]], '#46525e', small ? 2.4 : 5); pen.chip(g, `${s.p > 0 ? '+' : ''}${num(s.p)} D`, xg, y + R * .5 + (small ? 14 : 24), small ? 13 : fs, {c: ADD, W: w}); }
    pen.chip(g, abs(foc - M.EYE) < .02 ? '망막에 딱' : foc < M.EYE ? '망막 앞에서 모여요' : '망막 뒤에서 모여요', x, y + R + (small ? 13 : 24), small ? 13 : fs, {c: abs(foc - M.EYE) < .02 ? OUT : BLUR, W: w});
    const pw = small ? 66 : 136, ph = small ? 48 : 98; photo(g, m, A.x0 + (small ? 6 : 34), top, pw, ph, 1, abs(s.p + 2) * pw * .028, small ? '' : '눈에 보이는 산', C.soft);
    if (!small) pen.text(g, '모이는 자리가 어긋난 거리는 크게 부풀려 그렸어요', A.x0 + 30, h - 20, 13, {al: 'left', halo: 0, c: C.soft});
    veil(g, m, h);
  };
  /* 문제: 렌즈 두 장 */
  const stackTwo = (g, w, h, m, done) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 44 : 110), x1 = w - (small ? 16 : 50), top = A.y0 + (small ? 0 : 10), yb = h - (small ? 22 : 44), z = (x1 - x0) / 55, H = (yb - top) / 3, r = min(H * .36, small ? 23 : 46), px = small ? 13 : 15;
    field(g, w, h, m, '#e9edf6', '#fbf8f1'); pen.box(g, x0 - (small ? 6 : 14), yb, x1 - x0 + (small ? 14 : 34), small ? 18 : 32, 3, '#fbf3df');
    for (let v = 0; v <= 55; v += 5) { const big = v % 10 === 0; pen.line(g, [[x0 + v * z, yb], [x0 + v * z, yb + (big ? 9 : 5)]], '#6d5a40', big ? 1.7 : 1); if (big) pen.text(g, `${v}`, x0 + v * z, yb + (small ? 12.5 : 21), px, {halo: 0, c: '#5b4a33'}); }
    pen.text(g, 'cm', x1, yb - (small ? 7 : 12), 13, {al: 'right', c: '#5b4a33'});
    [[50, '렌즈 하나', PW], [25, '다른 렌즈', ADD], [50 / 3, '두 장을 붙이면', IMG]].forEach(([f, t, c], i) => {
      const y = top + H * (i + .5) + 3, hide = i === 2 && !done; pen.line(g, [[A.x0 - 20, y], [x1, y]], 'rgba(110,125,145,.45)', 1.2, [7, 5]);
      for (const q of [1, .5, -.5, -1]) ray(g, hide ? [[A.x0 - 20, y + q * r * .86], [x0, y + q * r * .86]] : [[A.x0 - 20, y + q * r * .86], [x0, y + q * r * .86], [x0 + f * z, y]], m, RAY, {d: RAYD, w: small ? 1.3 : 2.1});
      if (i === 2) { lens(g, x0 - (small ? 3 : 6), y, r, small ? 2.4 : 5, small, PW); lens(g, x0 + (small ? 4 : 9), y, r, small ? 4 : 9, small, ADD); } else lens(g, x0, y, r, (i ? 2 : 1) * (small ? 2.2 : 4.8), small, c);
      if (hide) pen.text(g, '?', x0 + 27 * z, y, small ? 24 : 40, {halo: 0, c: '#9aa7b3', w: 600}); else { pen.dot(g, x0 + f * z, y, small ? 3.6 : 6, IMG); pen.chip(g, `${trim(f, 1)} cm`, x0 + f * z, y + (small ? 16 : 27), px, {c: IMG, W: w}); }
      pen.chip(g, t, x0 + (small ? 14 : 26), y - r, small ? 13 : px, {al: 'left', c, W: w});
    });
    veil(g, m, h);
  };

  const Pw = s => M.CAM + s.p, far = q => q < .2;
  const cam2 = {
    k: '카메라', nick: '카메라와 눈',
    s: {q: 4, p: 0}, b: {q: 4, p: 0}, act: 'q', cols: '1.05fr .95fr 1fr 1.25fr',
    n: {
      q: {i: 1, at: [0, 0], n: '찍는 거리', un: s => (far(s.q) ? '' : `cm (${trim(s.q)} D)`), min: 0, max: 4, step: .5, x0: 0, c: FL, t: FLT, fmt: v => (far(v) ? '아주 멀리' : num(100 / v)), tag: () => ''},
      p: {i: 1, at: [0, 1], n: '덧댄 렌즈의 도수', u: 'D', min: -4, max: 5, step: 1, x0: -4, c: ADD, fmt: v => (v > .4 ? '+' : '') + num(v), tag: () => ''},
      P: {at: [1, 1], n: '합친 도수', u: 'D', c: PW, f: Pw, plain: 1, tag: () => '', fmt: v => trim(v), e: s => `20 ${s.p < 0 ? '−' : '+'} ${tint(ADD, num(abs(s.p)))}`},
      F: {at: [2, 1], n: '합친 초점 거리', u: 'mm', d: 1, c: IMG, f: s => M.focal(Pw(s)), plain: 1, tag: () => '', fmt: v => trim(v), e: s => `1000 ÷ ${tint(PW, trim(Pw(s)))}`},
      v: {at: [3, .5], n: '렌즈에서 센서까지', u: 'mm', d: 1, c: OUT, f: s => M.sensor(Pw(s), s.q), tag: () => '', fmt: v => trim(v), lo: () => 30, hi: () => 90, e: s => (far(s.q) ? '초점 거리와 같아요' : `1000 ÷ (${tint(PW, trim(Pw(s)))} − ${tint(FLT, trim(s.q))})`)},
    },
    l: [['q', 'v', '가까울수록 벌어진 빛이 와요'], ['p', 'P'], ['P', 'F'], ['F', 'v']],
    steps: [
      {
        k: '예상', h: '먼 산을 찍다가 꽃을 찍으려면<br>렌즈를 어디로 옮길까요?', p: '카메라의 렌즈는 센서 앞 50 mm에 있고 먼 산이 또렷하게 찍혀요. 이제 25 cm 앞의 꽃을 찍으려고 하니 흐려요.',
        s: {q: 4, p: 0}, show: [], fix: 1, ui: {stay: 1, ask: 1}, ask: ['센서에서 멀리 내민다', '센서 쪽으로 당긴다', '옮기지 않는다'],
        a: {h: '렌즈를 앞으로<br>내밀어야 해요', show: [], ui: {ext: 1}, p: ['맞아요. 가까운 물체일수록 상이 렌즈에서 멀리 맺히니 렌즈를 센서에서 떼어야 해요.', '센서에 다가가면 더 흐려져요. 가까운 물체일수록 상이 렌즈에서 멀리 맺혀요.', '그대로 두면 빛이 센서 뒤에서 모여 흐려요. 가까운 물체일수록 상이 렌즈에서 멀리 맺혀요.']},
        go: '얼마나 내밀까요?',
      },
      {
        k: '도수', h: '빛을 짧은 거리에 모을수록<br>도수가 커요', p: '초점 거리 50 mm는 0.05 m예요. 1 ÷ 0.05 = 20이라서 이 렌즈는 20 D(디옵터)예요. 초점 거리가 절반이면 도수는 2배예요. 안경과 돋보기도 이 수로 적어요.',
        s: {q: 4, p: 0}, show: [], lit: [], fix: 1, ui: {pow: 1},
      },
      {
        k: '내밀기', h: '렌즈 통을 끌어서<br>꽃을 또렷하게 찍으세요', p: '25 cm 앞의 꽃에서 온 빛은 벌어진 채로 들어와요. 1 ÷ 0.25 = 4 D만큼 벌어져 있어서, 20 D 렌즈는 그만큼을 먼저 되돌려야 해요.',
        s: {q: 4, p: 0}, show: [], fix: 1, ui: {kext: 1, ext: 1}, need: m => abs((m.mem.ext || 0) - 12.5) < .8 && !m.hold,
        a: {h: '12.5 mm 내밀면<br>또렷해요', show: ['P', 'F', 'v'], ui: {ext: 1}, p: '벌어진 4 D를 되돌리고 나면 20 − 4 = 16 D가 남아요. 1000 ÷ 16 = 62.5 mm 뒤에 모이니 50 mm보다 12.5 mm 더 떼어야 해요. 1/a + 1/b = 1/f와 같은 셈이에요.'},
      },
      {
        k: '붙이기', h: '렌즈를 붙이면<br>도수끼리 더해요', p: '첫 렌즈가 꺾은 빛을 둘째 렌즈가 더 꺾어요. 꺾는 정도가 더해지니 20 D와 5 D를 붙이면 25 D, 초점 거리는 1000 ÷ 25 = 40 mm예요. <b>1/f = 1/f₁ + 1/f₂</b>',
        s: {q: 0, p: 5}, b: {q: 0, p: 0}, act: 'p', show: ['P', 'F'], lit: ['p', 'P', 'F'], fix: 1, ui: {pow: 1, add: 1},
      },
      {
        k: '접사', h: '4 D 렌즈를 덧대면<br>내밀지 않아도 찍혀요', p: '꽃에서 4 D만큼 벌어져 온 빛을 덧댄 렌즈가 나란하게 펴 줘요. 카메라는 먼 산을 볼 때처럼 50 mm에 그대로 있어도 돼요. 꽃이나 벌레를 크게 찍을 때 이런 렌즈를 끼워요.',
        s: {q: 4, p: 4}, b: {q: 4, p: 0}, act: 'p', fix: 1, ui: {},
      },
      {
        k: '우리 눈', h: '눈은 렌즈를 내미는 대신<br>두껍게 만들어요', p: '수정체와 망막 사이는 약 17 mm로 정해져 있어요. 먼 산을 볼 때는 눈의 도수가 약 59 D, 25 cm 앞 책을 볼 때는 4 D 더 커진 약 63 D예요. 수정체를 붙든 근육이 두께를 바꿔요.',
        s: {q: 4, p: 0}, lit: [], fix: 1, ui: {eye: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${far(s.q) ? '먼 산은' : `${num(100 / s.q)} cm 앞의 꽃은`}<br>렌즈 뒤 ${trim(M.sensor(Pw(s), s.q))} mm에 맺혀요`, p: '꽃을 좌우로 끌고, 렌즈를 덧대어 보세요. 가운데가 오목한 렌즈는 도수가 −예요. 이 카메라는 맺히는 자리에 맞춰 렌즈가 저절로 움직여요. <b>1/f = 1/f₁ + 1/f₂</b>',
        s: {q: 2, p: 0}, b: {q: 2, p: 0}, ui: {ext: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 렌즈를 붙이면 빛은<br>몇 cm 뒤에 모일까요?', p: '초점 거리가 50 cm인 볼록렌즈와 25 cm인 볼록렌즈를 꼭 붙였어요. 도수로 바꾸어 셈해 보세요.',
            s: {q: 0, p: 0}, b: {q: 0, p: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {st: 1}, after: {st: 2}, ask: ['16.7 cm', '37.5 cm', '75 cm'], ok: 0,
            yes: '맞았어요. 약 16.7 cm예요', yp: '50 cm는 1 ÷ 0.5 = 2 D, 25 cm는 1 ÷ 0.25 = 4 D예요. 붙이면 6 D이니 1 ÷ 6 = 약 0.167 m예요. 한 장일 때보다 언제나 짧아져요.',
            why: ['', '두 초점 거리의 가운데 값이에요. 둘 다 빛을 모으는데 25 cm짜리 하나보다 길어질까요?', '초점 거리를 더한 값이에요. 더해지는 것은 초점 거리가 아니라 꺾는 정도예요.'],
          },
          {
            h: '먼 산이 또렷하게 보이도록<br>안경 도수를 맞추세요', p: '이 눈은 도수가 2 D 넘쳐서 50 cm보다 먼 곳이 흐려요. 이런 눈을 근시라고 해요. 덧댄 렌즈의 도수를 바꿔 보세요.',
            s: {q: 0, p: 0}, b: {q: 0, p: 0}, act: 'p', show: [], keep: 1, fix: ['q'], ui: {gl: 1}, btn: '확인하기', after: {},
            ok: m => m.s.p === -2, yes: '맞았어요. −2 D예요', yp: '넘치는 2 D를 −2 D 오목렌즈로 덜어 냈어요. 1 ÷ 0.5 = 2이니 잘 보이는 가장 먼 거리만 알면 안경 도수를 셈할 수 있어요.',
            no: ({s}) => (s.p > 0 ? '볼록렌즈를 대면 더 앞에서 모여요. 넘치는 도수를 덜어 내야 해요.' : s.p === 0 ? '아직 렌즈를 대지 않았어요.' : s.p > -2 ? '조금 나아졌지만 아직 망막 앞에서 모여요.' : '너무 많이 덜어서 망막 뒤에서 모여요.'),
          },
          {
            h: '수정체가 잘 두꺼워지지 않으면<br>책 볼 때 어떤 안경을 쓸까요?', p: '나이가 들어 눈의 도수를 2 D까지만 더 키울 수 있게 되었어요. 25 cm 앞 책에서 온 빛은 4 D만큼 벌어져 있어요.',
            s: {q: 4, p: 0}, b: {q: 4, p: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {eye: 1, old: 1}, after: {old: 2}, ask: ['+2 D 볼록렌즈', '−2 D 오목렌즈', '+4 D 볼록렌즈'], ok: 0,
            yes: '맞았어요. +2 D 볼록렌즈예요', yp: '4 D 가운데 눈이 2 D, 안경이 나머지 2 D를 맡아요. 돋보기안경이 볼록한 까닭이에요. 근시 안경과는 부호가 반대지요.',
            why: ['', '오목렌즈는 빛을 더 벌어지게 해요. 지금은 꺾는 힘이 모자라요.', '4 D를 모두 안경에 맡기는 셈이에요. 눈도 2 D는 스스로 맡을 수 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.ext = 0; },
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k && !ui.kext) return [];
      const G = cam(m);
      return ui.kext ? [{id: 'e', x: G.X(50 + (m.mem.ext || 0)) - (small ? 5 : 10), y: G.ay - G.r - (small ? 2 : 4), r: 40}] : [{id: 'q', x: G.obj(s.q), y: G.base - (small ? 26 : 52), r: 40}];
    },
    pull(m, id, x) {
      const G = cam(m);
      if (id === 'e') { m.mem.ext = clamp((G.xs - x - (m.small ? 5 : 10)) / G.zz - 50, 0, 24); m.dirty = true; return; }
      let best = 0, d = 1e9;
      for (let q = 0; q <= 4; q += .5) { const e = abs(G.obj(q) - x); if (e < d) { d = e; best = q; } }
      m.set({q: best}, 'q');
    },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.pow) return powers(g, w, h, m);
      if (ui.eye) return eyes(g, w, h, m);
      if (ui.gl) return glasses(g, w, h, m);
      if (ui.st) return stackTwo(g, w, h, m, ui.st === 2);
      shoot(g, w, h, m);
    },
  };
  Flow.add('C1-09', {parts: [rail, cam2]});
})();
