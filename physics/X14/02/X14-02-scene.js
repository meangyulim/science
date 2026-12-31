/* X14-02 감쇠 진동: ① 물속의 추(폭과 에너지가 줄어드는 비율, 말려드는 나선, 늦어지는 주기) ② 문 닫기(모자람 · 딱 맞음 · 지나침, 두 근, 자동차의 완충기).
   저항은 속력에 비례한다고 본다. 물속의 추는 실제보다 2.5배 느리게, 문은 실제 빠르기로 보여 준다. 계산은 X14-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X14_02;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, atan2, hypot, log} = Math, TAU = PI * 2, RAD = PI / 180;
  const DRAG = C.red, STIFF = '#3f7f86', GAM = C.orange, GAMT = C.orangeT, OM = C.blue, WID = C.plum, EN = '#8a6100', POS = C.green, GREY = '#8b97a2';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const curve = (g, f, a, b, X, Y, c, wd, dash, n = 160) => { if (b - a > 1e-6) pen.line(g, Array.from({length: n + 1}, (_, i) => { const u = mix(a, b, i / n); return [X(u), Y(f(u))]; }), c, wd, dash); };

  /* ══ 1. 물속의 추 ══ 1 kg, 10 cm 들어 올렸다 놓는다. 위가 + */
  const KG = 1, AMP = 10, SLOW = .4;
  const G1 = s => M.gamma(s.b, KG), W0 = s => M.omega0(s.k, KG), W1 = s => M.omega1(G1(s), W0(s)), RT = s => M.ratio(G1(s), W0(s)), PT = s => M.period(G1(s), W0(s));
  const at = (s, u, x0 = AMP) => M.state(u, G1(s), W0(s), x0);
  /* 잡고 있기 → 놓고 n 번 오가기 → 조금 더 → 다시 들어 올리기. u 는 놓은 뒤의 실제 시간, f 는 기록이 옅어지는 정도 */
  const run = (m, n, o = {}) => {
    const T = PT(m.s), H = .5, R = o.rest ?? 1.4, B = .8, go = n * T / SLOW, all = H + go + R + B, t = o.once ? min(m.t, H + go + R) : m.t % all;
    if (still) { const u = o.still ?? n * T; return {u, ...at(m.s, u), f: 1}; }
    if (t < H) return {u: 0, x: AMP, v: 0, f: 1, held: 1};
    if (t < H + go + R) { const u = o.stop ? min((t - H) * SLOW, n * T) : (t - H) * SLOW; return {u, ...at(m.s, u), f: 1}; }
    const u = (o.stop ? n * T : (go + R) * SLOW), q = (t - H - go - R) / B;
    return {u, x: mix(at(m.s, u).x, AMP, ease(q)), v: 0, f: 1 - ease(q * 1.6), held: 1};
  };

  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 6 : 20), yb = h - (small ? 10 : 32), H = yb - top, dw = small ? 112 : 236, gap = small ? 6 : 16, rx = x0 + dw + gap;
    return {x0, x1, top, yb, H, dw, cx: x0 + dw * .5, z: H * .0148, rest: top + H * .272, wh: H * .108, water: top + H * .55, disc: top + H * .75, rx, rw: x1 - rx, W: x1 - x0};
  };
  const lab = (g, w, h, m, yb) => {
    const {A, small} = m, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#e9f0f7', '#fbfcfe');
    /* 창과 선반 */
    g.strokeStyle = 'rgba(150,175,205,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = A.x0; x < w; x += 52 * q) { g.moveTo(x, 0); g.lineTo(x, yb); } for (let y = 0; y < yb; y += 52 * q) { g.moveTo(A.x0, y); g.lineTo(w, y); } g.stroke();
    pen.fade(g, 0, yb, w, h - yb, '#cfd6de', '#b7c0ca'); pen.box(g, 0, yb, w, small ? 3 : 5, 0, '#a6b1bd');
  };
  const spring = (g, x, y1, y2, r, n, wd, c = '#8fa9b0') => {
    const a = y1 + r * .8, b = y2 - r * .8, D = (b - a) / (n * 2);
    pen.line(g, [[x, y1], [x, a]], '#6f7f90', wd); pen.line(g, [[x, b], [x, y2]], '#6f7f90', wd);
    for (let i = 0; i < n * 2; i++) if (i % 2) pen.line(g, [[x + r, a + D * i], [x - r, a + D * (i + 1)]], '#73849a', wd * .85);
    for (let i = 0; i < n * 2; i++) if (!(i % 2)) { const p = [[x - r, a + D * i], [x + r, a + D * (i + 1)]]; pen.line(g, p, '#5c6b7c', wd * 1.4); pen.line(g, p, c, wd); }
  };
  const brass = (g, x, y, w, h) => {
    const s = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); s.addColorStop(0, '#f1d189'); s.addColorStop(.45, '#d9a941'); s.addColorStop(1, '#a97a22');
    pen.box(g, x - w * .16, y - h / 2 - h * .14, w * .32, h * .18, 2, '#b98a30'); pen.box(g, x - w / 2, y - h / 2, w, h, h * .12, s); pen.box(g, x - w / 2, y + h * .28, w, h * .1, 0, 'rgba(120,80,20,.28)');
  };
  /* 받침대, 용수철, 추, 물속의 원판. 원판은 저항이 클수록 넓다 */
  const device = (g, m, G, q, o = {}) => {
    const {small, s} = m, {cx, top, z, rest, wh, water, disc, yb, dw} = G, y = -q.x * z, wy = rest + wh / 2 + y, dy = disc + y, tw = dw * (small ? .84 : .78), rd = tw * (.12 + .3 * sqrt(s.b / 8)), th = small ? 4 : 8;
    pen.box(g, cx - dw * .5 + 2, yb - (small ? 4 : 7), dw - 4, small ? 4 : 7, 2, '#5c6875');
    pen.line(g, [[cx - dw * .46, yb - 3], [cx - dw * .46, top]], '#7d8a97', small ? 3 : 6); pen.line(g, [[cx - dw * .48, top], [cx + dw * .14, top]], '#7d8a97', small ? 4 : 8);
    spring(g, cx, top, rest - wh * .14 + y, small ? 8 : 15, 9, (small ? 1.7 : 3) * mix(.8, 1.5, clamp((s.k - 50) / 150, 0, 1)));
    /* 물통의 뒤쪽 */
    const tx = cx - tw / 2, b = yb - (small ? 4 : 7), rip = small ? 1.2 : 2.4, sp = clamp(abs(q.v) / 100, 0, 1), W = x => water + rip * sp * sin((x - tx) / tw * 15 - q.u * 30);
    pen.box(g, tx, water - (small ? 6 : 14), tw, b - water + (small ? 6 : 14), 4, 'rgba(255,255,255,.5)');
    pen.area(g, [...Array.from({length: 25}, (_, i) => { const x = tx + tw * i / 24; return [x, W(x)]; }), [tx + tw, b], [tx, b]], 'rgba(116,180,226,.42)');
    pen.line(g, [[cx, wy + wh * .4], [cx, dy]], '#74808d', small ? 2 : 3.4);
    /* 지나간 자리의 소용돌이 */
    if (sp > .06) for (const e of [-1, 1]) { g.save(); g.globalAlpha = .75 * sp; g.strokeStyle = '#fff'; g.lineWidth = small ? 1.4 : 2.4; const d = q.v > 0 ? 1 : -1, r = (small ? 4 : 8) * (1 + s.b / 12); g.beginPath(); g.arc(cx + e * rd * .8, dy + d * (r + th * .6), r, e > 0 ? 0 : PI, (e > 0 ? 0 : PI) + (e * d > 0 ? 1 : -1) * 4.2, e * d < 0); g.stroke(); g.restore(); }
    pen.box(g, cx - rd, dy - th / 2, rd * 2, th, th / 2, '#5f7488'); pen.box(g, cx - rd, dy - th / 2, rd * 2, th * .4, th * .2, '#9db2c4');
    g.strokeStyle = '#9db7cd'; g.lineWidth = small ? 1.6 : 2.6; g.beginPath(); g.moveTo(tx, water - (small ? 6 : 14)); g.lineTo(tx, b); g.lineTo(tx + tw, b); g.lineTo(tx + tw, water - (small ? 6 : 14)); g.stroke();
    brass(g, cx, wy, wh * 1.25, wh);
    if (q.held && !o.nohand) hand(g, cx + wh * .62, wy, wh * .9);
    if (o.f) {
      const k = small ? 34 : 66, V = q.v / 100, F = -s.b * V, X = cx - tw * .32;
      if (abs(V * k) > 4) pen.arrow(g, X, dy, X, dy - V * k, C.blue, small ? 4 : 7);
      if (abs(F / .7 * k) > 4) pen.arrow(g, cx + tw * .32, dy, cx + tw * .32, dy - F / .7 * k, DRAG, small ? 4 : 7);
    }
    return {wy, dy, zero: rest + wh / 2, right: cx + wh * .62};
  };
  /* 오른쪽에서 추를 잡은 손. s 는 크기 */
  const hand = (g, x, y, s) => {
    pen.line(g, [[x + s * 1.9, y + s * .5], [x + s * .7, y + s * .1]], '#5a86b8', s * .56);
    pen.line(g, [[x + s * 1.1, y + s * .22], [x + s * .5, y + s * .05]], '#f0c39c', s * .42);
    for (const d of [-.26, -.02, .22]) pen.line(g, [[x + s * .5, y + s * d], [x + s * .02, y + s * d]], '#f0c39c', s * .17);
  };
  /* 자리의 기록. 가로는 놓은 뒤의 시간(한 번 오가는 시간의 n 배까지). k 는 1 cm 의 길이 */
  const trace = (g, m, B, q, o = {}) => {
    const {small, s} = m, px = small ? 13 : 15, l = small ? 14 : 26, r = small ? 10 : 24, T = o.T || PT(s), n = o.n || 4.4, cy = B.cy ?? B.y + B.h / 2, k = B.k, X = u => B.x + l + (B.w - l - r) * u / (n * T), Y = v => cy - v * k, gm = o.g ?? G1(s), end = min(q.u, n * T), f = o.fn || (u => at(s, u).x);
    if (!o.bare) card(g, B.x, B.y, B.w, B.h);
    pen.line(g, [[X(0), cy], [X(n * T), cy]], '#c3ccd5', 1.5, [5, 4]);
    g.save(); g.globalAlpha = q.f;
    if (o.env) for (const e of [1, -1]) curve(g, u => e * AMP * exp(-gm * u), 0, o.env > 1 ? n * T : end, X, Y, 'rgba(217,100,12,.75)', small ? 1.6 : 2.4, [6, 5], 60);
    if (o.old) curve(g, o.old, 0, n * T, X, Y, '#c0c8d0', small ? 1.8 : 2.6);
    curve(g, f, 0, end, X, Y, o.c || POS, small ? 2.4 : 3.8);
    if (o.mark) for (let i = 0; i * T <= end + 1e-6 && i <= floor(n); i++) {
      const v = f(i * T), yy = Y(v);
      pen.dot(g, X(i * T), yy, small ? 3.6 : 6, WID);
      if (o.mark > 1) pen.text(g, `${trim(v, 1)}${i || small ? '' : ' cm'}`, X(i * T) + (i ? 0 : small ? 7 : 12), yy - (small ? 11 : 17), px, {w: 600, c: WID, al: i ? 'center' : 'left'});
    }
    pen.dot(g, X(end), Y(f(end)), small ? 3.6 : 6, o.c || POS);
    g.restore();
    if (!o.nt) pen.text(g, '시간', X(n * T), B.y + B.h - (small ? 9 : 15), px, {al: 'right', halo: 3, c: C.soft});
    return {X, Y, T, n};
  };
  const linkBox = (G, m) => { const cy = G.rest + G.wh / 2, a = AMP * G.z + (m.small ? 20 : 34); return {x: G.rx, y: cy - a, w: G.rw, h: a * 2 - (m.small ? 8 : 6), cy, k: G.z}; };
  const slowNote = (g, m, G) => { if (!m.small) pen.text(g, '2.5배 느리게 보여 줘요', G.x1, m.h - 14, 14, {al: 'right', c: '#5a6671', halo: 0}); };

  /* 속력과 저항력의 그래프 */
  const forceLine = (g, m, B, q) => {
    const {small, s} = m, px = small ? 13 : 15, cx = B.x + B.w * .5, cy = B.y + B.h * .52, kx = (B.w - (small ? 48 : 96)) / 2.1, ky = (B.h - (small ? 56 : 100)) / 1.5, V = q.v / 100, F = -s.b * V;
    card(g, B.x, B.y, B.w, B.h);
    pen.line(g, [[cx - kx * 1.05, cy], [cx + kx * 1.05, cy]], GREY, 1.8); pen.line(g, [[cx, cy - ky * .76], [cx, cy + ky * .76]], GREY, 1.8);
    pen.text(g, '저항하는 힘', cx, B.y + (small ? 13 : 22), px, {halo: 0, w: 600, c: DRAG});
    pen.text(g, small ? '위로 빠르게' : '위로 빠르게 →', B.x + B.w - (small ? 7 : 16), cy + (small ? 13 : 20), px, {al: 'right', w: 600, c: C.blue}); pen.text(g, small ? '아래로' : '← 아래로 빠르게', B.x + (small ? 7 : 16), cy + (small ? 13 : 20), px, {al: 'left', w: 600, c: C.blue});
    pen.text(g, '위로', cx + (small ? 6 : 12), cy - ky * .7, px, {al: 'left', c: C.soft}); pen.text(g, '아래로', cx - (small ? 6 : 12), cy + ky * .7, px, {al: 'right', c: C.soft});
    pen.line(g, [[cx - kx, cy - ky * s.b], [cx + kx, cy + ky * s.b]], 'rgba(194,58,43,.35)', small ? 2 : 3.4);
    pen.line(g, [[cx, cy], [cx + V * kx, cy]], C.blue, small ? 3.4 : 6); pen.line(g, [[cx + V * kx, cy], [cx + V * kx, cy - F * ky]], DRAG, small ? 3.4 : 6); pen.dot(g, cx + V * kx, cy - F * ky, small ? 5 : 8.5, DRAG);
  };
  /* 끝에 닿을 때마다 서는 막대 */
  const bars = (g, m, B, q, T, n) => {
    const {small, s} = m, px = small ? 13 : 16, bw = small ? 26 : 50, y0 = B.y + B.h - (small ? 20 : 30), H = y0 - B.y - (small ? 22 : 44), st = (B.w - (small ? 24 : 60)) / n, X = i => B.x + (small ? 12 : 30) + st * (i + .5), r = RT(s);
    card(g, B.x, B.y, B.w, B.h); pen.line(g, [[X(0) - st * .5, y0], [X(n - 1) + st * .5, y0]], '#c3ccd5', 1.6);
    g.save(); g.globalAlpha = q.f;
    for (let i = 0; i < n; i++) {
      const born = clamp((q.u - i * T) / (T * .22), 0, 1); if (!i || born > 0) { const v = AMP * r ** i, hh = H * v / AMP * (i ? ease(born) : 1); pen.box(g, X(i) - bw / 2, y0 - hh, bw, hh, 4, i ? 'rgba(160,58,148,.82)' : WID); if (!i || born > .7) pen.text(g, `${trim(v, 1)}`, X(i), y0 - hh - (small ? 9 : 14), px, {w: 600, c: WID}); }
      if (i && born > .3 && !small) { const a = X(i - 1) + bw * .5, b = X(i) - bw * .5; pen.text(g, '× 0.8', (a + b) / 2, y0 - (small ? 9 : 18), small ? 13 : 15, {w: 600, c: GAMT}); }
      pen.text(g, i ? `${i}번` : '처음', X(i), y0 + (small ? 10 : 15), small ? 13 : 14, {halo: 0, c: C.soft});
    }
    g.restore();
  };
  /* 에너지: 계단처럼 줄어드는 곡선 */
  const energy = (g, m, B, q, o = {}) => {
    const {small, s} = m, px = small ? 13 : 15, l = small ? 40 : 60, T = PT(s), n = o.n || 4.4, X = u => B.x + l + (B.w - l - (small ? 10 : 22)) * u / (n * T), y0 = B.y + B.h - (small ? 20 : 30), H = y0 - B.y - (small ? 14 : 28), Y = e => y0 - H * e, gm = G1(s), w = W0(s), E = u => { const p = at(s, u); return (w * w * p.x * p.x + p.v * p.v) / (w * w * AMP * AMP); };
    card(g, B.x, B.y, B.w, B.h); pen.line(g, [[X(0), Y(1.02)], [X(0), y0], [X(n * T), y0]], GREY, 1.6);
    pen.text(g, '에너지', B.x + (small ? 3 : 12), Y(1) + (small ? 6 : 2), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: EN}); pen.text(g, '시간', X(n * T), y0 + (small ? 10 : 15), px, {al: 'right', halo: 0, c: C.soft});
    curve(g, u => exp(-2 * gm * u), 0, n * T, X, Y, 'rgba(217,100,12,.6)', small ? 1.6 : 2.2, [6, 5], 60);
    g.save(); g.globalAlpha = q.f; curve(g, E, 0, min(q.u, n * T), X, Y, EN, small ? 2.4 : 4); pen.dot(g, X(min(q.u, n * T)), Y(E(min(q.u, n * T))), small ? 4 : 7, EN); g.restore();
    return {X, Y, y0};
  };
  /* 폭을 한 변으로 하는 정사각형 */
  const squares = (g, m, B, q, T, n) => {
    const {small, s} = m, r = RT(s), pad = small ? 6 : 18, y0 = B.y + B.h - (small ? 8 : 14), S = min((B.w - pad * 2) / (n * .82), B.h - (small ? 14 : 30));
    card(g, B.x, B.y, B.w, B.h);
    g.save(); g.globalAlpha = q.f;
    let x = B.x + pad;
    const sum = Array.from({length: n}, (_, i) => S * r ** i).reduce((a, b) => a + b, 0), gp = max(small ? 3 : 8, (B.w - pad * 2 - sum) / (n - 1));
    for (let i = 0; i < n; i++) {
      const a = S * r ** i, on = i ? ease((q.u - i * T) / (T * .25)) : 1;
      if (on > 0) { const z = i ? mix(S * r ** (i - 1), a, on) : a; g.globalAlpha = q.f * (i ? min(1, on * 2) : 1); pen.box(g, x, y0 - z, z, z, 3, 'rgba(168,117,26,.28)'); g.strokeStyle = EN; g.lineWidth = small ? 1.6 : 2.6; g.strokeRect(x, y0 - z, z, z); pen.text(g, `${num(100 * r ** (2 * i))}%`, x + z / 2, y0 - z / 2, small ? 13 : clamp(a * .2, 14, 20), {w: 600, c: EN, halo: 3}); }
      x += a + gp;
    }
    g.restore();
  };
  /* 말려드는 점과 그 그림자 */
  const spiral = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 6 : 20), yb = h - (small ? 10 : 32), cy = mix(top, yb, .53), R = min((yb - top) * .36, (x1 - x0) * .2), cx = x0 + R + (small ? 4 : 14), sx = cx + R + (small ? 28 : 70), q = run(m, 4), {A: A0, phi, w: o1} = M.polar(G1(s), W0(s), AMP), gm = G1(s), z = R / AMP, k = R * .2;
    lab(g, w, h, m, yb);
    pen.dot(g, cx, cy, R + (small ? 3 : 8), 'rgba(255,255,255,.82)'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#c3ccd8'; g.lineWidth = 1.6; g.stroke();
    const P = u => { const r = A0 * exp(-gm * u) * z, a = o1 * u - phi; return [cx - r * sin(a), cy - r * cos(a)]; }, held = q.held, p = held ? [cx, cy - q.x * z] : P(q.u);
    pen.line(g, [[cx - R, cy], [cx + R, cy]], '#dbe1e8', 1.4); pen.line(g, [[cx, cy - R], [cx, cy + R]], '#dbe1e8', 1.4);
    g.save(); g.globalAlpha = q.f; pen.line(g, Array.from({length: 181}, (_, i) => P(q.u * i / 180)), OM, small ? 1.8 : 2.8); g.restore();
    pen.line(g, [[cx, cy], p], GAM, small ? 2.6 : 4.4); pen.dot(g, cx, cy, small ? 3 : 5, C.soft);
    /* 그림자 자리에 매단 추 */
    const y = cy - q.x * z; pen.line(g, [[sx - R * .5, top], [sx + R * .3, top]], '#7d8a97', small ? 4 : 8);
    spring(g, sx, top, y - k * .6, small ? 7 : 14, 8, small ? 1.7 : 3); brass(g, sx, y, k * 1.5, k * 1.1);
    pen.line(g, [p, [sx - k * .8, y]], POS, small ? 1.4 : 2, [5, 4]); pen.ball(g, p[0], p[1], small ? 5.5 : 10, OM);
    const B = {x: sx + (small ? 24 : 54), y: cy - R - (small ? 12 : 26), w: x1 - sx - (small ? 24 : 54), h: 2 * R + (small ? 26 : 54), cy, k: z};
    const t = trace(g, m, B, q, {env: 1, n: 4.4}); if (!held) pen.line(g, [[sx + k * .8, y], [t.X(min(q.u, 4.4 * t.T)), y]], 'rgba(31,127,76,.35)', small ? 1.2 : 1.8, [5, 4]);
    if (!small) { pen.text(g, '도는 점', cx, cy + R + 26, 15, {w: 600, c: OM}); pen.text(g, '그림자', sx, cy + R + 26, 15, {w: 600, c: POS}); } else { pen.text(g, '그림자', sx, yb - 9, 13, {w: 600, c: POS}); }
    slowNote(g, m, {x1});
  };
  /* 직각삼각형: 빗변 ω₀, 밑변 γ, 높이 ω₁ */
  const tri = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 14), yb = h - (small ? 8 : 24), W = x1 - x0, lw = small ? W * .43 : W * .4, px = small ? 13 : 16, H = yb - top, w0 = W0(s), full = G1(s), gm = still || m.mem.own ? full : key(m.t, [[0, 0], [.9, 0], [3.4, full], [7, full], [8, 0]]), w1 = M.omega1(gm, w0);
    lab(g, w, h, m, h + 9);
    card(g, x0, top, lw, H); const ox = x0 + (small ? 34 : 62), oy = top + H - (small ? 30 : 56), R = min(lw - (small ? 46 : 92), H - (small ? 50 : 96)), k = R / w0, a = [ox + gm * k, oy], b = [ox + gm * k, oy - w1 * k];
    g.beginPath(); g.arc(ox, oy, R, -PI / 2, 0); g.strokeStyle = '#c9d2db'; g.lineWidth = small ? 2 : 3; g.stroke(); pen.line(g, [[ox, oy - R - 6], [ox, oy], [ox + R + 6, oy]], GREY, 1.8);
    pen.area(g, [[ox, oy], a, b], 'rgba(35,96,196,.08)'); pen.line(g, [[ox, oy], b], STIFF, small ? 3 : 5); if (gm * k > 1) pen.line(g, [[ox, oy], a], GAM, small ? 4 : 7); pen.line(g, [a, b], OM, small ? 3.4 : 6); pen.dot(g, b[0], b[1], small ? 5 : 9, OM);
    pen.chip(g, `ω₁ ${num(w1, 2)}`, b[0] + (small ? 6 : 12), mix(b[1], oy, .56), px, {al: 'left', c: OM, W: x0 + lw}); pen.text(g, `γ ${num(gm, 2)}`, ox + max(gm * k / 2, small ? 18 : 30), oy + (small ? 13 : 22), px, {w: 600, c: GAMT}); pen.text(g, 'ω₀', ox + gm * k * .5 - (small ? 13 : 22), oy - w1 * k * .5, px, {w: 600, c: STIFF});
    /* 흔들림: 회색은 저항이 없을 때 */
    const B = {x: x0 + lw + (small ? 6 : 16), y: top, w: W - lw - (small ? 6 : 16), h: H, k: (H - (small ? 92 : 170)) / 20, cy: top + H * .5}, T0 = TAU / w0, T1 = TAU / w1, n = 1.32, f = u => M.state(u, gm, w0, AMP).x;
    const t = trace(g, m, B, {u: n * T0, f: 1}, {n, T: T0, fn: f, old: u => AMP * cos(w0 * u), nt: 1}), y = B.y + (small ? 17 : 34), y2 = B.y + B.h - (small ? 15 : 30), X = t.X;
    pen.line(g, [[X(T0), y + (small ? 9 : 14)], [X(T0), y2 - (small ? 26 : 44)]], '#a9b3bd', 1.6, [4, 4]); pen.line(g, [[X(T1), t.Y(f(T1))], [X(T1), y2 - (small ? 9 : 14)]], OM, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, X(T1), t.Y(f(T1)), small ? 4 : 7, OM);
    pen.chip(g, small ? '저항 없음' : '저항이 없을 때', X(T0), y, px, {c: '#6d7883', W: x1}); pen.chip(g, `${num((T1 / T0 - 1) * 100, 1)}% 늦어요`, X(T1), y2, px, {c: OM, W: x1});
    veil(g, A.x0, h, '248,250,253');
  };
  /* 문제: 열 번에 절반 */
  const tens = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 16), yb = h - (small ? 8 : 26), px = small ? 13 : 17, l = small ? 14 : 34, X = n => x0 + l + (x1 - x0 - l * 2) * n / 21, cy = mix(top, yb, .52), k = (yb - top - (small ? 66 : 120)) / 20, lam = log(2) / 10, N = done ? 20.6 : 10, n = still ? N : key(m.t, done ? [[0, 10], [.4, 10], [4.6, N], [8, N], [8.01, 10]] : [[0, 0], [.4, 0], [4.4, N], [7, N], [7.01, 0]]);
    lab(g, w, h, m, h + 9); card(g, x0, top, x1 - x0, yb - top); pen.line(g, [[X(0), cy], [X(21), cy]], '#c3ccd5', 1.5, [5, 4]);
    curve(g, u => AMP * exp(-lam * u) * cos(TAU * u), 0, n, X, v => cy - v * k, POS, small ? 1.6 : 2.6, 0, 720); for (const e of [1, -1]) curve(g, u => e * AMP * exp(-lam * u), 0, n, X, v => cy - v * k, 'rgba(217,100,12,.75)', small ? 1.6 : 2.4, [6, 5], 60);
    for (const [i, t] of [[0, '10 cm'], [10, '5 cm'], [20, done ? '2.5 cm' : '?']]) { const on = i <= n + .01 || (i === 20 && !done), v = AMP * exp(-lam * i); if (on) { if (i < 20 || done) pen.dot(g, X(i), cy - v * k, small ? 4 : 7, WID); pen.chip(g, t, X(i), cy - v * k - (small ? 16 : 28), px, {c: WID, W: x1}); } pen.text(g, i ? `${i}번 뒤` : '처음', i ? X(i) : X(0) - (small ? 6 : 14), yb - (small ? 12 : 22), px, {al: i ? 'center' : 'left', c: C.soft}); }
  };

  const pend = {
    k: '물속의 추', nick: '물속의 추',
    s: {b: .7, k: 100}, b: {b: .7, k: 100}, act: 'b', cols: '1.1fr 1.05fr 1fr 1fr',
    n: {
      b: {i: 1, at: [0, 0], n: '저항 b', u: 'kg/s', d: 1, min: 0, max: 8, step: .1, c: DRAG},
      k: {i: 1, at: [0, 1], n: '용수철 상수 k', u: 'N/m', min: 50, max: 200, step: 10, x0: 0, c: STIFF},
      g: {at: [1, 0], n: '줄어드는 빠르기 γ', u: '/s', d: 2, c: GAM, t: GAMT, f: G1, e: s => `${tint(DRAG, num(s.b, 1) + ' kg/s')} ÷ (2 × 1 kg)`},
      w: {at: [1, 1], n: '흔들리는 빠르기 ω₁', u: 'rad/s', d: 2, c: OM, f: W1, lo: () => 0, hi: () => 15, e: s => `√(${tint(STIFF, trim(s.k))} − ${tint(GAMT, trim(G1(s) ** 2, 2))})`},
      r: {at: [2, .5], n: '한 번 오간 뒤의 폭', u: '배', d: 2, c: WID, f: RT, lo: () => 0, hi: () => 1.05, tag: () => '', e: s => `e<sup>−${tint(GAMT, num(G1(s), 2))} × ${num(PT(s), 2)}초</sup>`},
      E: {at: [3, .5], n: '남은 에너지', u: '배', d: 2, c: EN, f: s => RT(s) ** 2, lo: () => 0, hi: () => 1.05, tag: () => '', e: s => `${tint(WID, num(RT(s), 2))} × ${tint(WID, num(RT(s), 2))}`},
    },
    l: [['b', 'g', '클수록 빨리 줄어요'], ['k', 'w'], ['g', 'r'], ['w', 'r'], ['r', 'E', '폭의 제곱']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const B = bigBox(m), P = PT(m.s); return [{id: 'r', x: B.x + (m.small ? 14 : 26) + (B.w - (m.small ? 24 : 50)) * P / (4.4 * PT(m.b)), y: B.y + B.h / 2 - AMP * RT(m.s) * B.k, r: m.small ? 28 : 40}]; },
    pull(m, id, x, y) { const B = bigBox(m), r = clamp((B.y + B.h / 2 - y) / B.k / AMP, .08, 1), L = -log(r), gm = W0(m.s) * L / hypot(TAU, L); m.mem.own = 1; m.set({b: clamp(round(gm * 20) / 10, 0, 8)}, 'b'); },
    steps: [
      {
        k: '예상', h: '10 cm에서 놓으니 8 cm,<br>그다음은 몇 cm일까요?', p: '물속의 원판이 추를 붙잡아요. 한 번 오가자 10 cm였던 폭이 8 cm가 됐어요. 한 번 더 오가면 어디까지 올라올까요? 2.5배 느리게 보여 줘요.',
        s: {b: .7, k: 100}, show: [], fix: 1, ui: {one: 1}, ask: ['2 cm 더 줄어 6 cm', '또 0.8배인 6.4 cm', '이제 그대로 8 cm'],
        a: {h: '또 0.8배인<br>6.4 cm까지 와요', show: ['r'], ui: {big: 1}, p: ['줄어드는 양은 갈수록 적어져요. 2 cm, 1.6 cm, 1.3 cm로요. 그대로인 것은 비율이에요.', '맞아요. 줄어드는 양이 아니라 비율이 그대로예요.', '계속 줄어요. 움직이는 한 물이 늘 붙잡아요. 그대로인 것은 비율이에요.']},
        go: '왜 비율일까요?',
      },
      {
        k: '저항', h: '빠를수록 세게,<br>늘 가는 쪽의 반대로 막아요', p: '파란 화살표가 원판의 속도, 빨간 화살표가 물이 막는 힘이에요. 속력이 2배면 막는 힘도 2배예요. 폭이 줄면 속력도 줄어 막는 힘이 함께 약해져요.',
        s: {b: .7, k: 100}, show: ['g'], lit: ['b', 'g'], fix: 1, ui: {fv: 1},
      },
      {
        k: '비율', h: '한 번 오갈 때마다<br>폭이 0.8배가 돼요', p: '폭도 막는 힘도 같은 비율로 작아지니, 언제 재도 한 번에 잃는 몫이 같아요. 끝점을 이은 점선은 e<sup>−γt</sup> 꼴로 줄어요.',
        s: {b: .7, k: 100}, show: ['g', 'r'], lit: ['g', 'r'], fix: 1, ui: {bars: 1},
      },
      {
        k: '에너지', h: '에너지는 폭의 제곱이라<br>0.64배씩 줄어요', p: '폭을 한 변으로 하는 정사각형의 넓이를 보세요. 곡선이 계단 같은 까닭은 빠르게 지나는 가운데에서만 많이 잃고, 양 끝에서는 거의 잃지 않아서예요.',
        s: {b: .7, k: 100}, show: ['g', 'r', 'E'], lit: ['r', 'E'], fix: 1, ui: {en: 1},
      },
      {
        k: '그림자', h: '안으로 말려드는 점의<br>그림자와 똑같아요', p: '점은 ω₁로 돌고, 반지름은 e<sup>−γt</sup>로 줄어요. 그 높이만 보면 추의 자리예요. <b>x = Ae<sup>−γt</sup> cos(ω₁t + φ)</b>',
        s: {b: .7, k: 100}, show: ['g', 'w', 'r', 'E'], lit: ['g', 'w'], fix: 1, ui: {spi: 1},
      },
      {
        k: '주기', h: '저항이 크면<br>조금 늦게 돌아와요', p: '빗변 ω₀는 그대로인데 밑변 γ가 자라니 높이 ω₁이 낮아져요. 저항이 8 kg/s면 9% 늦어요. 앞의 0.7 kg/s에서는 0.1%도 늦지 않았어요.',
        s: {b: 8, k: 100}, show: ['g', 'w', 'r', 'E'], lit: ['b', 'g', 'w'], fix: 1, ui: {tri: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.b < .05 ? '저항이 없으면<br>폭이 줄지 않아요' : `한 번 오가면 폭은 ${num(RT(s), 2)}배,<br>에너지는 ${num(RT(s) ** 2, 2)}배예요`), p: '두 번째 봉우리를 위아래로 끌어 보세요. 회색은 처음의 흔들림이에요. <b>ω₁² = ω₀² − γ²</b>',
        s: {b: 1.6, k: 100}, ui: {big: 1, k: 1, old: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20번 오간 뒤의 폭은<br>몇 cm일까요?', p: '저항이 아주 작은 추예요. 10 cm였던 폭이 10번 오가자 절반인 5 cm가 됐어요.',
            s: {b: .2, k: 100}, b: {b: .2, k: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {ten: 1}, after: {ten: 2}, then: m => { m.t = 0; }, ask: ['0 cm, 멈춘다', '2.5 cm', '4 cm'], ok: 1,
            yes: '맞았어요. 2.5 cm예요', yp: '10번마다 절반이 되니 5 cm의 절반이에요. 같은 양이 아니라 같은 비율로 줄어요.',
            why: ['10번에 5 cm씩 줄어든다고 본 값이에요. 폭이 작아지면 막는 힘도 약해져요.', '', '10번마다 같은 비율로 줄어요. 처음 10번 동안의 비율은 얼마였나요?'],
          },
          {
            h: '에너지가 처음의 1/e로<br>줄 때까지 몇 초 걸릴까요?', p: '추는 1 kg, 저항은 b = 0.4 kg/s예요. 1/e은 약 37%예요. 에너지 그래프는 가로 눈금을 지워 두었어요.',
            s: {b: .4, k: 100}, b: {b: .4, k: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {tau: 1}, after: {tau: 2}, ask: ['2.5초', '5초', '10초'], ok: 0,
            yes: '맞았어요. 2.5초예요', yp: 'γ = 0.4 ÷ 2 = 0.2이고, 에너지는 e<sup>−2γt</sup>로 줄어요. 2 × 0.2 × t = 1에서 t = 2.5초예요. m/b로 바로 구해도 같아요.',
            why: ['', '폭이 1/e로 줄 때까지의 시간이에요. 에너지는 폭의 제곱이라 더 빨리 줄어요.', 'γ = b/2m과 에너지의 제곱을 다시 살펴보세요. 둘 다 2와 관계있어요.'],
          },
          {
            h: '한 번 오가면 폭이 절반이<br>되도록 저항을 맞추세요', p: '용수철 상수는 100 N/m, 추는 1 kg이에요. 저항을 정하고 놓아 보세요.',
            s: {b: .7, k: 100}, b: {b: .7, k: 100}, show: ['g'], lit: ['b', 'g'], fix: ['k'], ui: {tune: 1, wait: 1}, after: {tune: 0, big: 1, wait: 0}, btn: '놓기', throw: m => .5 + 1.25 * PT(m.s) / SLOW, then: m => { m.set({b: 2.2}); m.t = 0; },
            ok: ({s}) => abs(RT(s) - .5) < .021, yes: '맞았어요. b = 2.2 kg/s예요', yp: 'e<sup>−γT</sup> = 0.5이려면 γT = 0.69예요. T가 약 0.63초이니 γ는 약 1.1, b = 2mγ는 약 2.2 kg/s예요.',
            no: ({s}) => (RT(s) > .5 ? `${num(AMP * RT(s), 1)} cm까지 올라왔어요. 더 붙잡아야 해요.` : `${num(AMP * RT(s), 1)} cm밖에 못 올라왔어요. 너무 세게 붙잡았어요.`),
          },
          {
            h: '폭이 절반으로 줄면<br>한 번 오가는 시간은?', p: '물속의 추가 점점 작게 흔들리고 있어요. 저항과 용수철은 그대로예요.',
            s: {b: .7, k: 100}, b: {b: .7, k: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {beat: 1}, after: {beat: 2}, ask: ['절반으로 짧아진다', '그대로다', '2배로 길어진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: 'ω₁ = √(ω₀² − γ²)에는 폭이 없어요. 갈 길이 절반이면 속력도 절반이라 걸리는 시간은 늘 같아요.',
            why: ['갈 길은 절반이지만 속력은 어떻게 될까요?', '', '저항은 처음부터 그대로예요. ω₁의 식에 폭이 들어 있나요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s, small} = m, G = geo(m), px = small ? 13 : 15;
      if (ui.spi) return spiral(g, w, h, m), veil(g, A.x0, h, '248,250,253');
      if (ui.tri) return tri(g, w, h, m);
      if (ui.ten) return tens(g, w, h, m, ui.ten > 1), veil(g, A.x0, h, '248,250,253');
      lab(g, w, h, m, G.yb);
      const big = {x: G.rx, y: G.top - (small ? 2 : 6), w: G.rw, h: G.yb - G.top - (small ? 2 : 6)}, bot = B => { const y = B.y + B.h + (small ? 6 : 14); return {x: G.rx, y, w: G.rw, h: G.yb - y - (small ? 2 : 8)}; };
      if (ui.one) {
        const q = run(m, 1, {stop: 1, rest: 2.6}); device(g, m, G, q); const t = trace(g, m, bigBox(m), q, {mark: 2, n: 2.4});
        pen.line(g, [[t.X(2 * t.T), t.Y(9.4)], [t.X(2 * t.T), t.Y(3)]], '#d5dde3', small ? 2 : 3, [5, 5]); pen.chip(g, '? cm', t.X(2 * t.T), t.Y(10) - (small ? 2 : 6), small ? 14 : 18, {c: WID, W: w});
      } else if (ui.fv) { const q = run(m, 5); device(g, m, G, q, {f: 1}); forceLine(g, m, big, q); }
      else if (ui.bars) { const q = run(m, 4), B = linkBox(G, m), d = device(g, m, G, q), t = trace(g, m, B, q, {env: 1, mark: 1}); link(g, m, G, d, t, q); bars(g, m, bot(B), q, PT(s), 5); }
      else if (ui.en) { const q = run(m, 4), B = linkBox(G, m); device(g, m, G, q); energy(g, m, {...B, y: big.y, h: B.y + B.h - big.y}, q); squares(g, m, bot(B), q, PT(s), 5); }
      else if (ui.tau) {
        const q = run(m, 9, {rest: .6}), d2 = ui.tau > 1; device(g, m, G, q); const t = energy(g, m, big, q, {n: 9.4});
        if (d2) { for (const [u, e, n, c] of [[2.5, 1 / Math.E, '2.5초', EN]]) { pen.line(g, [[t.X(0), t.Y(e)], [t.X(u), t.Y(e)], [t.X(u), t.y0]], c, small ? 1.6 : 2.4, [5, 4]); pen.dot(g, t.X(u), t.Y(e), small ? 4 : 7, c); pen.chip(g, n, t.X(u), t.y0 - (small ? 13 : 22), small ? 14 : 17, {c, W: w}); pen.chip(g, '37%', t.X(u) + (small ? 6 : 14), t.Y(e) - (small ? 12 : 20), small ? 13 : 16, {al: 'left', c, W: w}); } } else pen.chip(g, '37%까지 몇 초?', t.X(4.7 * PT(s)), t.Y(.86), small ? 13 : 17, {c: EN, W: w});
      } else if (ui.beat) {
        const q = run(m, 5, {rest: .6}); if (ui.beat < 2) { const H = {...G, cx: G.x0 + G.W * .5}; device(g, m, H, q); } else {
          device(g, m, G, q); const t = trace(g, m, {...big, k: (big.h - (small ? 86 : 150)) / 20}, q, {n: 5.2, nt: 1}), y = big.y + big.h - (small ? 16 : 32);
          for (let i = 0; i < 5; i++) if (q.u >= (i + 1) * t.T - .001) { const a = t.X(i * t.T), b = t.X((i + 1) * t.T); g.save(); g.globalAlpha = q.f; pen.span(g, a + 2, y, b - 2, y, OM, small ? 2.2 : 3.6, small ? 4 : 6); pen.text(g, small ? 'T' : `${num(t.T, 2)}초`, (a + b) / 2, y - (small ? 10 : 17), px, {w: 600, c: OM}); g.restore(); }
        }
      } else {
        /* 바꿔 보기 · 맞춰 보기 · 예상의 답 */
        const wait = ui.tune && ui.wait === 1, q = wait || ui.tune && m.hold ? {u: 0, x: AMP, v: 0, f: 1, held: 1} : run(m, ui.tune ? 1.12 : 4, {once: ui.tune, rest: ui.tune ? .4 : 1.4, still: ui.tune ? 1.1 * PT(s) : null}), B = bigBox(m); device(g, m, G, q);
        const T0 = PT(ui.k ? m.b : s), n = ui.tune ? 2.4 : 4.4, t = trace(g, m, B, q, {n, T: T0, env: ui.k || ui.big ? (ui.k ? 2 : 1) : 0, mark: ui.k ? 0 : ui.tune ? 1 : 2, old: ui.old ? u => at(m.b, u).x : 0});
        if (ui.tune) { pen.line(g, [[t.X(0), t.Y(5)], [t.X(n * T0), t.Y(5)]], WID, small ? 1.6 : 2.4, [6, 5]); pen.chip(g, '5 cm', t.X(n * T0) - (small ? 2 : 6), t.Y(5) - (small ? 13 : 22), small ? 13 : 16, {al: 'right', c: WID, W: w}); }
        if (ui.k) { const K = pend.knobs(m)[0]; pen.knob(g, K.x, K.y, WID, 'y', m.hot === 'r' || m.hold === 'r', small ? 11 : 13); pen.chip(g, `${num(AMP * RT(s), 1)} cm`, K.x + (small ? 16 : 24), K.y - (small ? 14 : 20), small ? 13 : 16, {al: 'left', c: WID, W: w}); }
      }
      slowNote(g, m, G); veil(g, A.x0, h, '248,250,253');
    },
  };
  const bigBox = m => { const G = geo(m), {small} = m, y = G.top - (small ? 2 : 6), h = G.yb - G.top - (small ? 2 : 6); return {x: G.rx, y, w: G.rw, h, k: (h - (small ? 62 : 110)) / 20}; };
  const link = (g, m, G, d, t, q) => { if (!q.held && q.u <= t.n * t.T) pen.line(g, [[G.cx + G.wh * .66, d.wy], [t.X(q.u), d.wy]], 'rgba(31,127,76,.35)', m.small ? 1.2 : 1.8, [5, 4]); };

  /* ══ 2. 문 닫기 ══ 90° 로 열어 놓은 문. 용수철이 닫고 완충기 속 기름이 막는다. 실제 빠르기 */
  const TOL = 1 / 90, TY = [['모자람', C.blue], ['딱 맞음', C.green], ['지나침', C.red]], ty = s => TY[M.kind(round(s.g * 100) / 100, s.w)], ST = s => M.settle(s.g, s.w, TOL), OV = s => 90 * M.over(s.g, s.w), ang = (u, g, w) => 90 * M.state(u, g, w).x;
  /* 열어 잡고 있기 → 놓기 → 다시 밀어 열기 */
  const swing = (m, g, w, Tm, o = {}) => {
    const sp = o.sp || 1, H = .6, R = o.rest ?? .7, B = .9, all = H + Tm / sp + R + B, t = o.once ? min(m.t, H + Tm / sp) : m.t % all;
    if (still) { const u = o.still ?? Tm; return {u, th: ang(u, g, w), f: 1}; }
    if (t < H) return {u: 0, th: 90, f: 1};
    if (t < H + Tm / sp + R) { const u = min((t - H) * sp, Tm + R * sp); return {u, th: ang(u, g, w), f: 1}; }
    const q = (t - H - Tm / sp - R) / B; return {u: Tm, th: mix(ang(Tm + R * sp, g, w), 90, ease(q)), f: 1 - ease(q * 1.5)};
  };
  const room = (g, w, h, m, yb) => {
    pen.fade(g, 0, 0, w, yb, '#f3ead9', '#f8f2e6'); pen.fade(g, 0, yb, w, h - yb, '#d8c3a2', '#c9b08a');
    const k = m.small ? 26 : 58; g.strokeStyle = 'rgba(150,120,80,.16)'; g.lineWidth = 1.4; g.beginPath(); for (let i = -20; i < 24; i++) { g.moveTo(m.A.x0 + (w - m.A.x0) * .5 + i * k, yb); g.lineTo(m.A.x0 + (w - m.A.x0) * .5 + i * k * 1.7, h); } g.stroke();
    pen.box(g, 0, yb - (m.small ? 5 : 10), w, m.small ? 5 : 10, 0, '#e6d6ba');
  };
  /* 문 옆의 차림표와 화분 */
  const deco = (g, m, V) => {
    const {x0, yb, k} = V, a = x0 - 1.75 * k, b = x0 + 2.5 * k;
    pen.box(g, a - .36 * k, yb - 1.72 * k, .72 * k, .95 * k, .03 * k, '#8a6238'); pen.box(g, a - .31 * k, yb - 1.67 * k, .62 * k, .85 * k, .02 * k, '#33433f'); for (const [i, l] of [.4, .28, .44, .34, .24].entries()) pen.line(g, [[a - .22 * k, yb - (1.55 - i * .14) * k], [a + (l - .22) * k, yb - (1.55 - i * .14) * k]], i ? 'rgba(255,255,255,.65)' : '#f2c766', .028 * k);
    for (const [q, l] of [[-.62, .62], [-.3, .78], [.05, .86], [.38, .74], [.66, .6]]) { g.save(); g.translate(b, yb - .32 * k); g.rotate(q); oval(g, 0, -l * .55 * k, .075 * k, l * .52 * k, q < 0 ? '#6aa06c' : '#7fb57c'); g.restore(); }
    pen.area(g, [[b - .2 * k, yb - .36 * k], [b + .2 * k, yb - .36 * k], [b + .14 * k, yb + .04 * k], [b - .14 * k, yb + .04 * k]], '#c97b5a'); pen.box(g, b - .22 * k, yb - .4 * k, .44 * k, .09 * k, .02 * k, '#b5694a');
  };
  /* 앞에서 본 문. x0 경첩, yb 벽 아래, k 1 m 의 길이. 앞으로 열리면 커 보인다 */
  const DW = .95, DH = 2.05;
  const front = (g, m, x0, yb, k, th, o = {}) => {
    const D = 4.2, cx = .95, cy = 1.15, a = th * RAD, P = (X, Y, Z) => { const s = D / (D - Z); return [x0 + (cx + (X - cx) * s) * k, yb - (cy + (Y - cy) * s) * k]; }, F = (u, Y) => P(DW * u * cos(a), Y, DW * u * sin(a)), lw = max(1, k * .012), top = yb - DH * k, col = o.c || '#4f8f8a';
    /* 안쪽 주방 */
    g.save(); g.beginPath(); g.rect(x0, top, DW * k, DH * k); g.clip();
    pen.fade(g, x0, top, DW * k, DH * k, '#fff3cf', '#f1d79a'); pen.box(g, x0, yb - .3 * k, DW * k, .3 * k, 0, '#c9a56c'); pen.box(g, x0 + .1 * k, yb - .92 * k, .75 * k, .66 * k, 3, '#b98a56'); pen.box(g, x0 + .06 * k, yb - .97 * k, .83 * k, .07 * k, 2, '#8d6338');
    pen.box(g, x0 + .22 * k, yb - 1.14 * k, .22 * k, .17 * k, 3, '#d7604b'); pen.box(g, x0 + .52 * k, yb - 1.09 * k, .26 * k, .12 * k, 3, '#7d8a97'); pen.line(g, [[x0 + .08 * k, yb - 1.62 * k], [x0 + .87 * k, yb - 1.62 * k]], '#a77a47', .035 * k); for (let i = 0; i < 4; i++) pen.box(g, x0 + (.16 + i * .18) * k, yb - 1.8 * k, .1 * k, .17 * k, 2, ['#5aa9dc', '#e9b93c', '#7fb069', '#d98a6a'][i]);
    if (a < 0) { pen.area(g, [F(0, 0), F(1, 0), F(1, DH), F(0, DH)], mixc(col, '#000000', .16)); disk(g, F, '#dff0f5', lw); }
    g.restore();
    /* 문틀 */
    g.strokeStyle = '#a5794a'; g.lineWidth = .075 * k; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x0 - .035 * k, yb); g.lineTo(x0 - .035 * k, top - .035 * k); g.lineTo(x0 + (DW + .035) * k, top - .035 * k); g.lineTo(x0 + (DW + .035) * k, yb); g.stroke();
    /* 바닥에 그은 문의 길 */
    if (o.arc !== 0) { const Q = Array.from({length: 25}, (_, i) => { const b = i / 24 * PI / 2; return P(DW * cos(b), 0, DW * sin(b)); }); pen.line(g, Q, 'rgba(110,80,40,.38)', lw * 1.6, [k * .05, k * .04]); if (a > 0) pen.area(g, [P(0, 0, 0), ...Array.from({length: 17}, (_, i) => { const b = i / 16 * a; return P(DW * cos(b), 0, DW * sin(b)); })], 'rgba(217,100,12,.16)'); }
    if (a >= 0) {
      const tk = .045, E = (u, Y, z) => P(DW * u * cos(a) - tk * z * sin(a), Y, DW * u * sin(a) + tk * z * cos(a)), side = .3 * sin(a);
      pen.area(g, [E(1, 0, 0), E(1, 0, 1), E(1, DH, 1), E(1, DH, 0)], mixc(col, '#000000', .42)); const f = (u, Y) => E(u, Y, 1);
      pen.area(g, [f(0, 0), f(1, 0), f(1, DH), f(0, DH)], mixc(col, '#ffffff', .1 - side * .7)); pen.area(g, [f(.05, .05), f(.95, .05), f(.95, .33), f(.05, .33)], '#c3ccd3'); pen.area(g, [f(.83, .92), f(.94, .92), f(.94, 1.24), f(.83, 1.24)], '#e2c26a'); disk(g, f, '#dff0f5', lw);
      /* 문 위의 완충기와 팔 */
      const q = E(.27, DH - .07, 2.6), j = P(.3 + .24 * cos(a), DH + .06, .3 * sin(a) + .16), e = P(.6, DH + .1, 0); pen.line(g, [q, j, e], '#69757f', .035 * k); pen.dot(g, j[0], j[1], .03 * k, '#4a545d'); pen.area(g, [E(.06, DH - .13, 2.4), E(.4, DH - .13, 2.4), E(.4, DH - .02, 2.4), E(.06, DH - .02, 2.4)], '#7f8b95');
    }
    return {top, F, mid: x0 + DW * k / 2};
  };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixc = (a, b, q) => { const A = hex(a), B = hex(b); q = clamp(q, 0, 1); return `rgb(${A.map((v, i) => round(mix(v, B[i], q))).join()})`; };
  const disk = (g, F, c, lw) => { const p = Array.from({length: 28}, (_, i) => F(.5 + .2 * cos(i / 28 * TAU), 1.5 + .19 * sin(i / 28 * TAU))); pen.area(g, p, c); pen.line(g, [...p, p[0]], '#c3ccd3', lw * 2.4); };
  /* 위에서 본 문. 앞쪽(위로)이 + */
  const plan = (g, m, x, y, R, th, o = {}) => {
    const {small} = m, t = small ? 6 : 11, a = -th * RAD, T = (d, r = R) => [x + r * cos(d * RAD), y - r * sin(d * RAD)];
    for (const [p, q] of [[x - R * (o.wl ?? .28), x - t * .7], [x + R + t * .9, x + R * (1 + (o.wr ?? .28))]]) { pen.box(g, p, y - t, q - p, t * 2, 2, '#cdb58d'); pen.box(g, p, y - t, q - p, t * .5, 1, '#e6d6ba'); }
    pen.line(g, Array.from({length: 41}, (_, i) => T(mix(o.lo ?? -60, 90, i / 40))), 'rgba(110,80,40,.35)', small ? 1.4 : 2, [5, 5]);
    pen.line(g, [[x, y], [x + R, y]], '#8b97a2', small ? 1.2 : 1.8, [5, 5]);
    if (o.fan) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * .34, min(0, a), max(0, a)); g.closePath(); g.fillStyle = 'rgba(217,100,12,.22)'; g.fill(); }
    (o.ghost || []).forEach(d => { const [X, Y] = T(d); pen.line(g, [[x, y], [X, Y]], 'rgba(79,143,138,.3)', small ? 4 : 7); const [p, q] = T(d, R + (small ? 17 : 28)); pen.text(g, `${num(abs(d))}°`, p, q, small ? 13 : 16, {w: 600, c: d < 0 ? C.blue : '#40706c'}); });
    pen.line(g, [[x, y], T(th)], '#2f6561', small ? 7 : 13); pen.line(g, [[x, y], T(th)], o.c || '#4f8f8a', small ? 4.6 : 9); pen.dot(g, x, y, small ? 4 : 7, '#4a545d');
    return T;
  };
  /* 각과 시간의 그래프 */
  const plot = (g, m, B, L, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 52, X = u => B.x + l + (B.w - l - (small ? 10 : 22)) * u / o.T, lo = o.lo ?? -50, pt = small ? 14 : 26, pb = small ? 20 : 32, Y = v => B.y + pt + (B.h - pt - pb) * (90 - v) / (90 - lo);
    if (!o.bare) card(g, B.x, B.y, B.w, B.h);
    pen.line(g, [[X(0), Y(94)], [X(0), Y(lo)]], GREY, 1.6); pen.line(g, [[X(0), Y(0)], [X(o.T), Y(0)]], GREY, 1.6);
    pen.text(g, '90°', X(0) - (small ? 4 : 8), Y(90), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '0°', X(0) - (small ? 4 : 8), Y(0), px, {al: 'right', halo: 0, c: C.soft});
    for (let i = o.dt || 2; i <= o.T + .01; i += o.dt || 2) { pen.line(g, [[X(i), Y(0) - 3], [X(i), Y(0) + 3]], GREY, 1.4); if (o.sec !== 0) pen.text(g, small ? `${i}` : `${i}초`, X(i), B.y + B.h - (small ? 10 : 16), px, {halo: 0, c: C.soft}); }
    L.forEach(q => { curve(g, u => ang(u, q.g, q.w), 0, o.T, X, Y, q.pale || 'rgba(150,160,170,.28)', small ? 1.6 : 2.4); });
    g.save(); g.globalAlpha = o.f ?? 1; L.forEach(q => { if (q.c) { const e = min(o.u, o.T); curve(g, u => ang(u, q.g, q.w), 0, e, X, Y, q.c, small ? 2.6 : 4.2); pen.dot(g, X(e), Y(ang(e, q.g, q.w)), small ? 4 : 7, q.c); } }); g.restore();
    return {X, Y};
  };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 14), bot = h - (small ? 8 : 20); return {x0, x1, W: x1 - x0, top, bot, H: bot - top}; };
  /* 문 하나를 놓을 자리 */
  const stand = (m, cx, H, bot) => { const k = H / 2.86, yb = bot - .46 * k; return {k, yb, x0: cx - DW * k * .4}; };

  /* 완충기 속: 피스톤의 작은 구멍으로 기름이 빠져나간다 */
  const piston = (g, w, h, m) => {
    const {small, s, A} = m, Z = zone(m), px = small ? 13 : 16, q = swing(m, s.g, s.w, 7.4, {still: 1.4}), p = q.th / 90, L = Z.W * (small ? .56 : .54), x = Z.x1 - L - (small ? 4 : 10), y = Z.top + Z.H * (small ? .6 : .6), r = Z.H * (small ? .17 : .15), px0 = mix(x + L * .84, x + L * .22, p), t = small ? 9 : 17, hole = r * .24;
    room(g, w, h, m, h + 20);
    /* 통과 기름 */
    pen.box(g, x - 4, y - r - (small ? 5 : 9), L + 8, r * 2 + (small ? 10 : 18), small ? 6 : 12, '#8b97a4'); pen.box(g, x, y - r, L, r * 2, 3, '#f2c766'); pen.fade(g, x, y - r, L, r * .5, 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)');
    /* 기름 알갱이: 멀리서는 제자리에 있고, 피스톤이 지나갈 때 구멍으로 몰려 빠져나간다 */
    const n = small ? 46 : 84;
    for (let i = 0; i < n; i++) { const X = x + L * (.02 + .96 * ((i + .5) / n)), b = (sin(i * 127.1 + 3) * 43758.5 % 1 + 1) % 1 * 2 - 1, d = (X - px0) / (r * 1.1), sq = 1 - .82 * exp(-d * d), Y = y + b * r * .86 * sq; pen.dot(g, X, Y, small ? 1.6 : 2.6, 'rgba(150,95,10,.55)'); }
    /* 피스톤과 막대 */
    pen.line(g, [[x - (small ? 16 : 34) + (px0 - x) * .0, y], [px0, y]], '#6b7782', small ? 4 : 8);
    pen.box(g, px0 - t / 2, y - r + 1, t, r - hole - 1, 2, '#4c5864'); pen.box(g, px0 - t / 2, y + hole, t, r - hole - 1, 2, '#4c5864'); pen.box(g, px0 - t / 2, y - hole, t, hole * 2, 0, '#f2c766');
    if (abs(q.th) > 1 && q.u > 0 && q.f > .9) for (const e of [-1, 1]) pen.arrow(g, px0 + t, y + e * hole * .55, px0 - t - (small ? 8 : 18), y + e * hole * .55, '#a4660a', small ? 2 : 3.4);
    /* 두 힘: 용수철이 미는 힘과 기름이 막는 힘 */
    const st = M.state(q.u, s.g, s.w), F = q.u > 0 && q.f > .9 ? st.x : p, R = q.u > 0 && q.f > .9 ? -2 * s.g * st.v / (s.w * s.w) : 0, u = (small ? 58 : 128), fy = y - r - (small ? 24 : 46);
    if (F * u > 4) pen.arrow(g, px0, fy, px0 + F * u, fy, STIFF, small ? 4 : 8); if (R * u > 4) pen.arrow(g, px0, fy, px0 - R * u, fy, DRAG, small ? 4 : 8); pen.dot(g, px0, fy, small ? 3 : 5, C.ink);
    pen.chip(g, small ? '용수철' : '용수철이 닫는 힘', Z.x1, fy - (small ? 26 : 44), px, {al: 'right', c: STIFF, W: w}); pen.chip(g, small ? '기름' : '기름이 막는 힘', x - (small ? 6 : 10), fy - (small ? 26 : 44), px, {al: 'left', c: DRAG, W: w});
    if (!small) pen.text(g, '작은 구멍으로 기름이 천천히 빠져나가요', x + L / 2, y + r + 38, 15, {c: '#7a5310'});
    /* 위에서 본 문 */
    const R0 = Z.W * (small ? .25 : .24), X0 = Z.x0 + (small ? 16 : 30), Y0 = Z.top + Z.H * .84; plan(g, m, X0, Y0, R0, q.th, {lo: 0, fan: 1, wl: .15, wr: .1}); pen.chip(g, `${num(q.th)}°`, X0 + R0 * .8, Y0 - R0 * 1.08, px, {c: GAMT, W: w}); if (!small) pen.text(g, '위에서 본 문', X0 + R0 * .5, Y0 + 34, 15, {c: '#6b5a40'});
    pen.chip(g, `${num(min(q.u, 7.4), 1)}초`, x + L, small ? h - 15 : h - 34, px, {al: 'right', c: C.ink, W: w});
  };
  /* 셋을 나란히 */
  const race = (g, w, h, m, L, Tm, o = {}) => {
    const {small, A} = m, Z = zone(m), n = L.length, px = small ? 13 : 16, sp = o.sp || 1, q0 = swing(m, 2, 2, Tm, {still: o.still, sp}), gh = o.gh ?? Z.H * (small ? .35 : .36), V = stand(m, 0, Z.H - gh - (small ? 26 : 46), Z.bot - gh - (small ? 2 : 6)); room(g, w, h, m, V.yb);
    L.forEach((q, i) => {
      const cx = Z.x0 + Z.W * (i + .5) / n, back = q0.f < 1 || !q0.u, th = still || q0.u ? (q0.f < 1 ? mix(ang(Tm, q.g, q.w), 90, 1 - q0.f) : ang(q0.u, q.g, q.w)) : 90, t = M.settle(q.g, q.w, TOL), done = q0.u >= t && !back;
      front(g, m, cx - DW * V.k * .32, V.yb, V.k, th, {c: q.d || '#4f8f8a'}); pen.chip(g, q.n, cx, Z.top + (small ? 9 : 14), px, {c: q.c, W: w});
      pen.chip(g, done ? `${num(t, 1)}초` : `${num(min(q0.u, Tm), 1)}초`, cx + (small ? 26 : 74), V.yb + V.k * .3, px, {c: done ? '#fff' : C.ink, bg: done ? q.c : '#fff', W: w});
    });
    plot(g, m, {x: Z.x0, y: Z.bot - gh, w: Z.W, h: gh}, L, {T: Tm, u: q0.u, f: q0.f, lo: o.lo ?? -44, dt: o.dt || 1});
  };
  /* 두 근: 원을 따라 내려와 만났다가 갈라진다 */
  const plane = (g, w, h, m) => {
    const {small, s, A} = m, Z = zone(m), px = small ? 13 : 16, cw = Z.W * (small ? .55 : .56), gm = still ? 2 : m.mem.own ? s.g : key(m.t, [[0, .3], [.7, .3], [3.4, 2], [5.2, 2], [7.4, 3], [9, 3], [9.8, .3]]), k = (cw - (small ? 24 : 60)) / 6.2, ox = Z.x0 + cw - (small ? 16 : 40), oy = Z.top + Z.H * (small ? .56 : .55), P = ([a, b]) => [ox + a * k, oy - b * k], R = M.roots(gm, s.w), kd = M.kind(round(gm * 10) / 10, s.w), c = TY[kd][1];
    lab(g, w, h, m, h + 9); card(g, Z.x0, Z.top, cw, Z.H);
    pen.line(g, [[Z.x0 + (small ? 6 : 14), oy], [ox + (small ? 8 : 22), oy]], GREY, 1.8); pen.line(g, [[ox, oy - 2.45 * k], [ox, oy + 2.45 * k]], GREY, 1.8);
    g.beginPath(); g.arc(ox, oy, s.w * k, PI / 2, PI * 1.5); g.strokeStyle = 'rgba(63,127,134,.5)'; g.lineWidth = small ? 1.8 : 2.6; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
    pen.text(g, small ? '줄어드는 빠르기' : '← 줄어드는 빠르기', Z.x0 + (small ? 5 : 16), oy + (small ? 14 : 22), px, {al: 'left', w: 600, c: GAMT}); pen.text(g, small ? '흔들림' : '흔들리는 빠르기', ox + (small ? 12 : 30), Z.top + (small ? 13 : 24), px, {al: 'right', w: 600, c: OM});
    if (small) pen.text(g, 'ω₀', ox - s.w * k * .72 - 11, oy + s.w * k * .72 + 9, 13, {w: 600, c: STIFF}); else pen.text(g, '반지름 ω₀', ox - s.w * k * .72 - 44, oy + s.w * k * .72 + 14, 15, {w: 600, c: STIFF});
    /* 지나온 길 */
    const N = 60, gs = Array.from({length: N + 1}, (_, i) => mix(.3, gm, i / N)); if (gm > s.w) gs.push(s.w); gs.sort((a, b) => a - b); const path = j => gs.map(v => P(M.roots(v, s.w)[j])); for (const j of [0, 1]) pen.line(g, path(j), c, small ? 2.4 : 4);
    if (gm < s.w) pen.line(g, [P(R[0]), P([R[0][0], 0])], 'rgba(35,96,196,.5)', 1.6, [4, 4]);
    R.forEach((r, i) => { const [x, y] = P(r); pen.dot(g, x, y, small ? 6 : 11, '#fff'); pen.dot(g, x, y, small ? 4.6 : 8.5, c); });
    if (kd === 2) { const [x, y] = P(R[0]); pen.chip(g, '느린 쪽', min(x, ox - (small ? 26 : 40)), y - (small ? 20 : 34), px, {c, W: Z.x0 + cw}); }
    pen.chip(g, `γ ${num(gm, 1)}  ${TY[kd][0]}`.replace('  ', ' · '), Z.x0 + (small ? 6 : 16), Z.top + (small ? 15 : 26), px, {al: 'left', c, W: w});
    /* 그때의 문 */
    const B = {x: Z.x0 + cw + (small ? 6 : 16), y: Z.top, w: Z.W - cw - (small ? 6 : 16), h: Z.H}; plot(g, m, B, [{g: gm, w: s.w, c}], {T: 6, u: 6, dt: 2, lo: -70});
    pen.text(g, '문의 각', B.x + B.w - (small ? 8 : 18), B.y + (small ? 16 : 26), px, {al: 'right', w: 600, c}); veil(g, A.x0, h, '248,250,253');
  };
  /* 과속 방지 턱을 넘는 두 차 */
  const LOOP = 5.2, WC = 8, CAR = [['낡은 완충기', .05, C.red, '#c96a58'], ['새 완충기', .3, C.green, '#5b8fc4']];
  let rides = null;
  const bump = t => { const u = ((t % LOOP) + LOOP) % LOOP - .5; return u > 0 && u < .34 ? .5 - .5 * cos(u / .34 * TAU) : 0; };
  const cars = (g, w, h, m) => {
    const {small, A} = m, Z = zone(m), hh = Z.H / 2, v = small ? 62 : 128, t = still ? 2.1 : m.t, amp = small ? 8 : 17, L = small ? 74 : 156, px = small ? 13 : 16, cx = Z.x1 - L * .66, wb = L * .58, lag = wb / v;
    if (!rides) rides = CAR.map(c => { const f = M.ride(c[1] * WC, WC, bump, LOOP * 3); return u => f(LOOP * 2 + ((u % LOOP) + LOOP) % LOOP * .9999); });
    pen.fade(g, 0, 0, w, h, '#dcebf8', '#f6fafd');
    CAR.forEach(([n, z, c, paint], i) => {
      const y0 = Z.top + hh * i, yr = y0 + hh - (small ? 14 : 32), f = rides[i], H = u => bump(u);
      g.save(); g.beginPath(); g.rect(A.x0, y0, w - A.x0, hh - (i ? 0 : small ? 3 : 6)); g.clip();
      pen.fade(g, 0, y0, w, yr - y0, '#dcebf8', '#f6fafd');
      for (let j = -1; j < 9; j++) { const X = A.x0 + (((j * (small ? 90 : 190) - t * v * .3) % (w - A.x0 + 200)) + w - A.x0 + 200) % (w - A.x0 + 200) - 100; const s = small ? .5 : 1; pen.dot(g, X, yr - 26 * s, 20 * s, '#b9d6b1'); pen.dot(g, X + 20 * s, yr - 18 * s, 15 * s, '#a8c99f'); }
      pen.box(g, 0, yr, w, 60, 0, '#8d959e'); for (let X = A.x0 - ((t * v) % 60); X < w; X += 60) pen.box(g, X, yr + (small ? 6 : 14), 28, small ? 2 : 3, 1, '#e9edf1');
      /* 턱: 앞바퀴가 u = 0.5초에 만난다 */
      const xf = cx + wb / 2, xr = cx - wb / 2, B = Array.from({length: 121}, (_, j) => { const X = A.x0 + (w - A.x0) * j / 120; return [X, yr - amp * H(t + (X - xf) / v)]; });
      pen.area(g, [...B, [w, yr + 1], [A.x0, yr + 1]], '#e0b33e');
      /* 몸통이 지나온 높이 */
      const by = yr - L * .3, back = Array.from({length: 131}, (_, j) => { const X = cx - (cx - A.x0) * j / 130; return [X, by - L * .06 - amp * 1.15 * f(t + (X - xf) / v)]; }); pen.line(g, back, c, small ? 2.4 : 4);
      const yf = -amp * 1.15 * f(t), yb = -amp * 1.15 * f(t - lag), wf = -amp * H(t), wr = -amp * H(t - lag), tilt = atan2(yf - yb, wb), my = (yf + yb) / 2, R = L * .115;
      for (const [X, W, Q] of [[xf, wf, yf], [xr, wr, yb]]) { spring(g, X, by + Q - 2, yr - R + W, small ? 3 : 6, 3, small ? 1.2 : 2); pen.dot(g, X, yr - R + W, R, '#2e3740'); pen.dot(g, X, yr - R + W, R * .5, '#cfd7de'); }
      g.save(); g.translate(cx, by + my); g.rotate(tilt); pen.box(g, -L / 2, -L * .15, L, L * .19, L * .06, paint); g.beginPath(); g.moveTo(-L * .34, -L * .14); g.lineTo(-L * .23, -L * .31); g.lineTo(L * .12, -L * .31); g.lineTo(L * .27, -L * .14); g.closePath(); g.fillStyle = paint; g.fill(); g.beginPath(); g.moveTo(-L * .27, -L * .15); g.lineTo(-L * .2, -L * .27); g.lineTo(-L * .05, -L * .27); g.lineTo(-L * .05, -L * .15); g.closePath(); g.fillStyle = '#dcecf5'; g.fill(); g.beginPath(); g.moveTo(-L * .01, -L * .15); g.lineTo(-L * .01, -L * .27); g.lineTo(L * .1, -L * .27); g.lineTo(L * .2, -L * .15); g.closePath(); g.fill(); pen.box(g, L * .45, -L * .1, L * .05, L * .05, 2, '#ffe9a6'); g.restore();
      pen.chip(g, `${n} γ = ${z}ω₀`, Z.x0, y0 + (small ? 15 : 26), px, {al: 'left', c, W: w}); g.restore();
    });
    veil(g, A.x0, h, '248,250,253');
  };
  /* 용수철과 완충기에 이어진 수레 */
  const cart = (g, w, h, m, done) => {
    const {small, A} = m, Z = zone(m), px = small ? 13 : 17, y = Z.top + Z.H * .74, S = small ? 58 : 124, xL = Z.x0 + (small ? 8 : 20), xR = Z.x1 - (small ? 8 : 20), mid = (xL + xR) / 2 - S * .1, amp = small ? 42 : 100, gm = done ? 5 : .22, H = .6, all = done ? 4.6 : 7, t = still ? (done ? .25 : .6) : max(0, m.t % all - H), end = all - H - .8, u = min(t, end), q = t > end ? mix(M.state(end, gm, 5).x, 1, ease((t - end) / .8)) : M.state(u, gm, 5).x, x = mid + q * amp, r = small ? 11 : 22, yc = y - S * .34;
    lab(g, w, h, m, h + 9); pen.box(g, xL - 6, y, xR - xL + 12, small ? 5 : 9, 2, '#a9b4bf'); for (const X of [xL, xR]) pen.box(g, X - (small ? 5 : 10), y - S * .8, small ? 10 : 20, S * .8, 2, '#7d8a97');
    const sp = (a, b) => { const n = 18, D = (b - a - 12) / n; pen.line(g, [[a, yc], [a + 6, yc], ...Array.from({length: n - 1}, (_, i) => [a + 6 + D * (i + 1), yc + (i % 2 ? 1 : -1) * (small ? 7 : 14)]), [b - 6, yc], [b, yc]], STIFF, small ? 2 : 3.6); }; sp(xL + 4, x - S / 2);
    const c0 = xR - (small ? 8 : 16) - (small ? 62 : 150), pl = x + S / 2 + (small ? 44 : 104); pen.box(g, c0, yc - r, small ? 62 : 150, r * 2, 4, '#dfe5ec'); pen.box(g, c0 + 3, yc - r + 3, (small ? 62 : 150) - 6, r * 2 - 6, 3, done ? '#f2c766' : '#fff'); pen.line(g, [[x + S / 2, yc], [clamp(pl, c0 + 6, xR - 30), yc]], '#6b7782', small ? 3 : 6); pen.box(g, clamp(pl, c0 + 6, xR - 30) - 3, yc - r + 3, small ? 5 : 9, r * 2 - 6, 1, '#4c5864');
    pen.box(g, x - S / 2, y - S * .62, S, S * .46, small ? 4 : 8, '#d9a941'); for (const e of [-.28, .28]) { pen.dot(g, x + S * e, y - S * .09, S * .1, '#2e3740'); pen.dot(g, x + S * e, y - S * .09, S * .04, '#cfd7de'); } pen.text(g, '2 kg', x, y - S * .39, px, {halo: 0, w: 600, c: '#5b3f0d'});
    pen.line(g, [[mid, y + (small ? 7 : 12)], [mid, y - S * .95]], 'rgba(31,127,76,.55)', small ? 1.4 : 2, [5, 5]);
    pen.chip(g, '50 N/m', (xL + mid - S / 2) / 2, yc - (small ? 24 : 44), px, {c: STIFF, W: w}); pen.chip(g, done ? 'b = 20 kg/s' : 'b = ?', c0 + (small ? 31 : 75), yc - r - (small ? 15 : 28), px, {c: DRAG, W: w});
    /* 자리의 기록 */
    const B = {x: Z.x0, y: Z.top, w: Z.W, h: Z.H * .32}, X = v => B.x + (small ? 14 : 28) + (B.w - (small ? 26 : 56)) * v / end, cy = B.y + B.h * .5; card(g, B.x, B.y, B.w, B.h); pen.line(g, [[X(0), cy], [X(end), cy]], '#c3ccd5', 1.5, [5, 4]); curve(g, v => M.state(v, gm, 5).x, 0, u, X, v => cy - v * B.h * .38, POS, small ? 2.4 : 3.8); pen.dot(g, X(u), cy - M.state(u, gm, 5).x * B.h * .38, small ? 4 : 7, POS);
    veil(g, A.x0, h, '248,250,253');
  };
  const dialAt = m => { const B = side(m), r = m.small ? 22 : 40; return {x: B.x + B.w - r - (m.small ? 14 : 34), y: B.y + r + (m.small ? 10 : 26), r}; };
  const side = m => { const Z = zone(m), lw = m.small ? 122 : Z.W * .42; return {x: Z.x0 + lw, y: Z.top, w: Z.W - lw, h: Z.H, lw}; };
  const turn = v => (-225 + 270 * clamp(v / 10, 0, 1)) * RAD;
  const dial = (g, m) => {
    const {x, y, r} = dialAt(m), {s, small} = m, a = turn(s.g); pen.dot(g, x, y, r + (small ? 4 : 7), '#eef1f4'); g.beginPath(); g.arc(x, y, r, turn(0), turn(10)); g.strokeStyle = '#d5dde3'; g.lineWidth = small ? 4 : 7; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.arc(x, y, r, turn(0), a); g.strokeStyle = GAM; g.stroke(); pen.dot(g, x, y, r * .62, '#8f9aa5'); pen.line(g, [[x - cos(a) * r * .4, y - sin(a) * r * .4], [x + cos(a) * r * .4, y + sin(a) * r * .4]], '#4c5864', small ? 3 : 6);
    pen.knob(g, x + cos(a) * r, y + sin(a) * r, GAM, a + PI / 2, m.hot === 'd' || m.hold === 'd', small ? 9 : 12); if (!small) pen.text(g, '저항 나사', x, y + r + 24, 14, {w: 600, c: GAMT});
  };

  const door = {
    k: '문 닫기', nick: '문 닫힘 장치',
    s: {g: 2, w: 2}, b: {g: 2, w: 2}, act: 'g', cols: '1.1fr 1fr 1.25fr',
    n: {
      g: {i: 1, at: [0, 0], n: '저항 γ', u: '/s', d: 1, min: .2, max: 10, step: .1, x0: 0, c: GAM, t: GAMT},
      w: {i: 1, at: [0, 1], n: '용수철 ω₀', u: '/s', d: 1, min: 1, max: 4, step: .5, x0: 0, c: STIFF},
      z: {at: [1, .5], n: '저항과 용수철의 비', d: 2, c: WID, f: s => s.g / s.w, tag: s => ty(s)[0], col: s => ty(s)[1], e: s => `${tint(GAMT, num(s.g, 1))} ÷ ${tint(STIFF, num(s.w, 1))}`},
      o: {at: [2, 0], n: '맞은편으로 넘어간 각', u: '°', d: 1, c: C.blue, f: OV, lo: () => 0, hi: () => 92, tag: () => '', e: s => (s.g < s.w - 1e-9 ? '처음 90° 가운데' : '흔들리지 않아요')},
      t: {at: [2, 1], n: '닫히는 시간', u: '초', d: 1, c: POS, f: ST, lo: () => 0, hi: s => max(12, ST(s) * 1.1), tag: () => '', e: () => '틈이 1° 안이 될 때까지'},
    },
    l: [['g', 'z', '막는 쪽'], ['w', 'z', '닫는 쪽'], ['z', 'o', '클수록 덜 넘어가요'], ['z', 't']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const d = dialAt(m), a = turn(m.s.g); return [{id: 'd', x: d.x + cos(a) * d.r, y: d.y + sin(a) * d.r, r: m.small ? 28 : 36}]; },
    pull(m, id, x, y) { const d = dialAt(m); let a = atan2(y - d.y, x - d.x) / RAD; if (a > 90) a -= 360; const v = clamp((a + 225) / 270, 0, 1) * 10; if (abs(v - m.s.g) > 6) return; m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; m.set({g: clamp(round(v * 10) / 10, .2, 10)}, 'g'); m.t = 0; },
    steps: [
      {
        k: '예상', h: '저항을 10배로 키우면<br>문은 어떻게 닫힐까요?', p: '용수철이 닫아 주는 문인데 저항이 모자라 앞뒤로 흔들려요. 문 위에 달린 완충기의 나사를 돌려 저항을 10배로 키워요.',
        s: {g: .5, w: 2}, b: {g: .5, w: 2}, show: [], fix: 1, ui: {solo: 7}, ask: ['흔들리지 않고 금방 닫힌다', '흔들리지 않지만 아주 천천히 닫힌다', '여전히 앞뒤로 흔들린다'],
        a: {h: '흔들리지 않지만<br>10초가 넘게 걸려요', s: {g: 5, w: 2}, show: ['t'], ui: {solo: 11, clock: 1, sp: 1.5}, p: ['흔들림은 사라졌어요. 하지만 닫히는 것까지 막아 버려요. 1.5배 빠르게 보여 줘요.', '맞아요. 저항은 흔들림만 막는 것이 아니라 닫히는 것도 막아요. 1.5배 빠르게 보여 줘요.', '흔들릴 틈이 없을 만큼 세게 막아요. 그 대신 닫히는 것도 느려져요. 1.5배 빠르게 보여 줘요.']},
        go: '알맞은 저항을 찾아요',
      },
      {
        k: '모자람', h: '저항이 모자라면<br>넘어갔다 되돌아와요', p: '닫힌 자리에 왔을 때도 문은 빨라요. 그 빠르기로 맞은편 40°까지 넘어가고, 용수철이 다시 끌어당겨요. 물속의 추와 같은 흔들림이에요.',
        s: {g: .5, w: 2}, show: ['z', 'o'], lit: ['g', 'w', 'z', 'o'], fix: 1, ui: {top: 1},
      },
      {
        k: '지나침', h: '저항이 지나치면<br>두 힘이 비겨 기어가요', p: '조금만 빨라져도 기름이 막는 힘이 용수철과 거의 같아져요. 그래서 빨라지지 못하고, 닫힐수록 용수철도 약해져 더 느려져요.',
        s: {g: 5, w: 2}, show: ['z', 'o', 't'], lit: ['g', 'w', 'z', 't'], fix: 1, ui: {oil: 1},
      },
      {
        k: '딱 맞음', h: '딱 맞으면 넘어가지 않고<br>가장 빨리 닫혀요', p: 'γ가 ω₀와 같을 때예요. 셋을 같이 놓아 보세요. 문의 용수철은 모두 같고 저항만 달라요. 시간은 틈이 1° 안이 될 때까지 재요.',
        s: {g: 2, w: 2}, fix: 1, ui: {race: 1},
      },
      {
        k: '경계', h: '두 점이 만나는 순간<br>흔들림이 사라져요', p: '세로는 흔들리는 빠르기, 가로는 줄어드는 빠르기예요. 저항을 키우면 두 점이 원을 따라 내려와 만나고, 더 키우면 갈라져 한 점이 0 쪽으로 가요. 그 느린 점이 문을 붙잡아요. <b>s = −γ ± √(γ² − ω₀²)</b>',
        s: {g: 2, w: 2}, fix: 1, lit: ['g', 'w', 'z'], ui: {pl: 1},
      },
      {
        k: '완충기', h: '자동차는 일부러<br>조금 모자라게 맞춰요', p: '딱 맞게 하면 턱의 충격이 몸에 바로 와요. 그래서 승용차는 γ를 ω₀의 약 0.2~0.4배로 두어 한두 번만 출렁이게 해요. 출렁이는 크기는 크게 그렸어요.',
        s: {g: .6, w: 2}, fix: 1, lit: ['z'], ui: {car: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const k = M.kind(s.g, s.w), o = OV(s); return k === 1 ? '넘어가지 않으면서<br>가장 빨리 닫혀요' : k ? `넘어가지 않지만<br>${num(ST(s), 1)}초나 걸려요` : o < .5 ? '아주 조금만 넘어갔다가<br>금방 멈춰요' : `맞은편으로 ${num(o)}°<br>넘어갔다 되돌아와요`; }, p: '저항 나사를 돌려 보세요. γ가 ω₀보다 조금만 작으면 살짝 넘어가는 대신 1° 안에는 더 빨리 들어와요. 딱 맞을 때의 식은 <b>θ = (A + Bt)e<sup>−γt</sup></b>',
        s: {g: 1, w: 2}, b: {g: 2, w: 2}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '흔들림이 막 사라지는<br>저항 b는 얼마일까요?', p: '2 kg짜리 수레가 50 N/m 용수철에 이어져 있어요. 완충기에 알맞은 기름을 넣으려고 해요.',
            s: {g: .2, w: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {cart: 1}, after: {cart: 2}, then: m => { m.t = 0; }, ask: ['10 kg/s', '20 kg/s', '100 kg/s'], ok: 1,
            yes: '맞았어요. 20 kg/s예요', yp: 'ω₀ = √(50 ÷ 2) = 5예요. γ = b/2m이 5가 되려면 b = 2 × 2 × 5 = 20 kg/s예요. <b>b = 2√(mk)</b>',
            why: ['γ = b/2m의 2를 빠뜨린 값이에요.', '', 'mk까지는 맞았어요. ω₀를 구할 때처럼 제곱근이 필요하지 않을까요?'],
          },
          {
            h: '넘어가지 않으면서<br>가장 빨리 닫히게 하세요', p: '더 센 용수철(ω₀ = 3)을 단 문이에요. 저항 나사를 돌리고 문을 놓아 보세요.',
            s: {g: 1, w: 3}, b: {g: 1, w: 3}, act: 'g', show: [], lit: ['g'], fix: ['w'], ui: {tune: 1, k: 1, wait: 1}, after: {tune: 0, free: 1, k: 0, wait: 0}, btn: '문 놓기', throw: () => 4.8, then: m => { m.set({g: 3}); m.t = 0; },
            ok: ({s}) => abs(s.g - 3) < .16, yes: '맞았어요. γ도 3이에요', yp: '용수철이 세지면 더 세게 막아야 해요. γ = ω₀가 넘어가지 않는 가장 작은 저항이고, 그때 약 2.2초 만에 닫혀요.',
            no: ({s}) => (s.g < 3 ? `맞은편으로 ${OV(s) < .5 ? '아주 조금' : num(OV(s)) + '°'} 넘어갔어요. 저항을 더 키워 보세요.` : `넘어가지는 않았지만 ${num(ST(s), 1)}초 걸렸어요. 덜 막아도 돼요.`),
          },
          {
            h: '딱 맞던 문에 더 센<br>용수철을 달면 어떻게 될까요?', p: '저항은 γ = 2 그대로 두고, 용수철만 ω₀ = 2에서 4로 바꿔요.',
            s: {g: 2, w: 2}, b: {g: 2, w: 2}, act: 'w', show: [], lit: [], keep: 1, fix: 1, ui: {solo: 4}, after: {solo: 0, two: 1}, then: m => { m.set({w: 4}); m.t = 0; }, ask: ['넘어가지 않고 더 빨리 닫힌다', '넘어갔다 되돌아온다', '더 천천히 닫힌다'], ok: 1,
            yes: '맞았어요. 흔들려요', yp: 'γ/ω₀가 1에서 0.5로 줄어 저항이 모자란 문이 됐어요. 맞은편으로 약 15° 넘어가요. 용수철을 바꾸면 저항도 다시 맞춰야 해요.',
            why: ['빨라진 문을 막을 저항은 그대로예요. 닫힌 자리에서 멈출 수 있을까요?', '', '더 센 용수철은 문을 더 빨리 끌어당겨요.'],
          },
          {
            h: '이미 지나친 저항을 또<br>2배로 키우면 걸리는 시간은?', p: 'γ가 ω₀보다 훨씬 큰 문이에요. γ를 5에서 10으로 올려요. ω₀는 2 그대로예요. 3배 빠르게 보여 줘요.',
            s: {g: 5, w: 2}, b: {g: 5, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {lim: 1}, after: {lim: 2}, then: m => { m.t = 0; }, ask: ['거의 그대로다', '약 2배가 된다', '약 4배가 된다'], ok: 1,
            yes: '맞았어요. 약 2배예요', yp: '느린 쪽의 빠르기는 γ − √(γ² − ω₀²)예요. γ가 크면 ω₀²/2γ에 가까워져 저항에 반비례해요. 10.9초가 22.3초가 돼요.',
            why: ['막는 힘이 2배면 같은 용수철로 낼 수 있는 빠르기는 어떻게 될까요?', '', '빠르기는 저항의 제곱이 아니라 저항에 반비례해요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s, small} = m, Z = zone(m), px = small ? 13 : 16;
      if (ui.oil) return piston(g, w, h, m), veil(g, A.x0, h, '248,242,232');
      if (ui.pl) return plane(g, w, h, m);
      if (ui.car) return cars(g, w, h, m);
      if (ui.cart) return cart(g, w, h, m, ui.cart > 1);
      const wear = [['#7f9fc9', 0], ['#5f9f78', 1], ['#c98a7d', 2]];
      if (ui.race) { race(g, w, h, m, [[.5, 0], [2, 1], [5, 2]].map(([v, i]) => ({g: v, w: 2, c: TY[i][1], d: wear[i][0], n: small ? TY[i][0] : `${TY[i][0]} γ = ${v}`})), 7, {still: 1.4}); return veil(g, A.x0, h, '248,242,232'); }
      if (ui.lim) { race(g, w, h, m, (ui.lim > 1 ? [5, 10] : [5]).map((v, i) => ({g: v, w: 2, c: i ? C.red : GAMT, d: i ? '#c98a7d' : '#d3a36a', n: `γ = ${v}`})), ui.lim > 1 ? 24 : 12, {still: ui.lim > 1 ? 8 : 4, sp: 3, lo: -6, dt: ui.lim > 1 ? 4 : 2}); return veil(g, A.x0, h, '248,242,232'); }
      if (ui.two) { race(g, w, h, m, [[2, 1, 'ω₀ = 2'], [4, 0, 'ω₀ = 4']].map(([v, i, n]) => ({g: 2, w: v, c: TY[i][1], d: wear[i][0], n})), 4, {still: .9, lo: -30}); return veil(g, A.x0, h, '248,242,232'); }
      if (ui.top) {
        /* 위에서 본 문과 각의 기록 */
        const q = swing(m, s.g, s.w, 6.4, {still: 1.62}), R = min(Z.W * (small ? .3 : .3), Z.H * (small ? .44 : .42)), x = Z.x0 + R * .34, y = Z.top + Z.H * (small ? .52 : .53), hT = PI / M.omega1(s.g, s.w), gh = [1, 2, 3].filter(n => q.u >= n * hT && q.f > .5).map(n => ang(n * hT, s.g, s.w));
        room(g, w, h, m, h + 20); plan(g, m, x, y, R, q.th, {ghost: gh, lo: -56, wl: .22, wr: .2});
        if (!small) pen.text(g, '위에서 본 문', x + R * .5, Z.bot - 14, 15, {c: '#6b5a40'});
        const B = {x: x + R * 1.4 + (small ? 4 : 20), y: Z.top, h: Z.H}; B.w = Z.x1 - B.x; const t = plot(g, m, B, [{g: s.g, w: s.w, c: C.blue, pale: 'rgba(0,0,0,0)'}], {T: 6.4, u: q.u, f: q.f, lo: -56});
        gh.forEach((v, i) => { pen.dot(g, t.X((i + 1) * hT), t.Y(v), small ? 4 : 7, WID); if (!small || i < 1) pen.text(g, `${num(v)}°`, t.X((i + 1) * hT) + (small ? 4 : 0), t.Y(v) + (v < 0 ? 1 : -1) * (small ? 13 : 20), px, {w: 600, c: WID}); });
        return veil(g, A.x0, h, '248,242,232');
      }
      if (ui.solo) {
        const H = Z.H, V = stand(m, Z.x0 + Z.W * .5, H, Z.bot), sp = ui.sp || 1, q = swing(m, s.g, s.w, ui.solo, {sp, still: ui.clock ? 4 : 1.62}); room(g, w, h, m, V.yb); deco(g, m, V); front(g, m, V.x0, V.yb, V.k, q.th);
        if (ui.clock) { const done = q.u >= ST(s) && q.f > .9; pen.chip(g, done ? `${num(ST(s), 1)}초 만에 닫혔어요` : `${num(min(q.u, ui.solo), 1)}초`, V.x0 + DW * V.k * 1.2, Z.top + H * .3, small ? 14 : 18, {al: 'left', c: done ? '#fff' : C.ink, bg: done ? C.red : '#fff', W: w}); pen.chip(g, `남은 각 ${num(q.th)}°`, V.x0 + DW * V.k * 1.2, Z.top + H * .3 + (small ? 32 : 46), small ? 13 : 16, {al: 'left', c: GAMT, W: w}); }
        return veil(g, A.x0, h, '248,242,232');
      }
      /* 바꿔 보기와 맞춰 보기: 왼쪽 문, 오른쪽 그래프와 나사 */
      const B = side(m), V = stand(m, Z.x0 + B.lw * .52, min(Z.H, B.lw * (small ? 1.8 : 1.4)), Z.bot), wait = ui.tune && ui.wait === 1 || m.hold, Tm = ui.tune ? 4 : 6, q = wait ? {u: 0, th: 90, f: 1} : swing(m, s.g, s.w, Tm, {once: ui.tune, still: 1.1}); room(g, w, h, m, V.yb); front(g, m, V.x0, V.yb, V.k, q.th);
      const c = ty(s)[1], old = ui.free && (m.b.g !== s.g || m.b.w !== s.w), L = [{g: s.g, w: s.w, c, pale: ui.tune ? 'rgba(0,0,0,0)' : null}]; if (old) L.unshift({g: m.b.g, w: m.b.w, pale: '#b3bcc5'}); plot(g, m, B, L, {T: Tm, u: still && !ui.tune ? Tm : q.u, f: q.f, lo: -56, dt: ui.tune ? 1 : 2});
      if (ui.k) dial(g, m); else pen.chip(g, ty(s)[0], B.x + B.w - (small ? 8 : 20), B.y + (small ? 18 : 32), px, {al: 'right', c, W: w});
      if (small ? 0 : ui.free && ui.k) pen.chip(g, ty(s)[0], dialAt(m).x, dialAt(m).y + dialAt(m).r + 52, 16, {c, W: w});
      veil(g, A.x0, h, '248,242,232');
    },
  };

  Flow.add('X14-02', {parts: [pend, door]});
})();
