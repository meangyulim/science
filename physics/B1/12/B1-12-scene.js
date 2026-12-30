/* B1-12 축전기의 연결
   ① 잇기: 6 μF 축전기에 둘째 축전기를 나란히, 또는 한 줄로 이어 12 V 전지에 잇는다. 나란히 이으면 판이 넓어진 것, 한 줄로 이으면 틈이 넓어진 것과 같다.
   ② 나누기: 충전한 축전기를 빈 축전기에 이으면 전압이 같아질 때까지 전하가 옮겨 간다. 전하는 그대로인데 에너지는 줄어든다. 계산은 B1-12-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.B1_12;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot, exp} = Math;
  const POS = '#dd5644', NEG = '#2f6fc4', CHG = '#b8402f', VOL = C.blue, CAP = '#1f7f4c', CAP2 = '#7a5a12', WAY = '#4d5f70', EN = C.plum, GREY = '#76838f', WIRE = '#5d6a76';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const veil = (g, m, h, c = '249,248,254') => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 70, 0, x + 14, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 84, h); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const room = (g, w, h, m, by) => { pen.fade(g, 0, 0, w, h, '#e6dff6', '#f8f6fd'); if (by) { pen.fade(g, 0, by, w, h - by, '#e3d2b6', '#d3bf9e'); g.fillStyle = '#c2ab86'; g.fillRect(0, by, w, m.small ? 2 : 3); } veil(g, m, h); };
  const ion = (g, x, y, r, q, k = 1) => { r *= k; pen.dot(g, x, y, r, q > 0 ? POS : NEG); const w = max(1.1, r * .32); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', w); if (q > 0) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', w); };
  const wire = (g, m, p) => pen.line(g, p, WIRE, m.small ? 2.2 : 4);
  /* 전선 위의 전자. off 는 지나온 길이 */
  const run = (g, pts, off, r, gap) => { const L = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = L.reduce((a, b) => a + b, 0); for (let d = ((off % gap) + gap) % gap; d < T; d += gap) { let q = d, i = 0; while (i < L.length - 1 && q > L[i]) q -= L[i++]; const k = L[i] ? q / L[i] : 0; ion(g, mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k), r, -1); } };

  /* ══ 축전기 그리기: 가로로 누운 두 판. yt 는 위판의 아랫면, gap 은 틈, q 는 모인 전하 ══ */
  const TH = m => (m.small ? 10 : 19);
  const metal = (g, x, y, W, H, a = 1) => { if (a <= .01) return; g.save(); g.globalAlpha *= a; pen.fade(g, x, y, W, H, '#dfe6ec', '#a9b5bf'); g.strokeStyle = '#8592a0'; g.lineWidth = 1; g.strokeRect(x, y, W, H); g.restore(); };
  /* 기호 하나가 unit μC. slots 를 주면 그 수만큼 자리를 잡아 두고 앞에서부터 채운다 */
  const cap = (g, m, x, yt, W, gap, q, unit, o = {}) => {
    const th = TH(m), n = q / unit, N = max(1, o.slots || ceil(n - .02)), r = min(m.small ? 4 : 7.4, W / N * .44), A = o.a ?? 1, B = o.b ?? 1;
    if (gap > 0) { g.save(); g.globalAlpha *= .9; pen.box(g, x, yt, W, gap, 0, 'rgba(255,255,255,.5)'); g.restore(); }
    metal(g, x, yt - th, W, th, A); metal(g, x, yt + gap, W, th, B);
    for (let i = 0; i < N; i++) { const k = clamp(n - i, 0, 1); if (k < .06) continue; const X = x + W * (o.even ? min(.965, (i + .5) / max(n, 1)) : (i + .5) / N), s = k ** .5; if (gap > 8) { pen.line(g, [[X, yt + 2], [X, yt + gap - 2]], 'rgba(106,83,176,.34)', m.small ? 1.2 : 2); const z = m.small ? 3 : 5, y = yt + gap * .5 + z * .5; pen.area(g, [[X, y + z], [X - z * .8, y - z * .6], [X + z * .8, y - z * .6]], 'rgba(106,83,176,.5)'); } if (A > .3) ion(g, X, yt - th / 2, r, o.sign === -1 ? -1 : 1, s); if (B > .3) ion(g, X, yt + gap + th / 2, r, o.sign === -1 ? 1 : -1, s); }
  };
  /* 세워 둔 전지. 위가 + */
  const cell = (g, m, x, yT, yB, V) => {
    const {small} = m, W = small ? 26 : 54, H = min(small ? 74 : 150, (yB - yT) * .5), y = (yT + yB) / 2 - H / 2; wire(g, m, [[x, yT], [x, y]]); wire(g, m, [[x, y + H], [x, yB]]);
    pen.box(g, x - W * .2, y - H * .06, W * .4, H * .08, 2, '#c3ccd4'); const s = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0); s.addColorStop(0, '#2c3944'); s.addColorStop(.35, '#5b6c7b'); s.addColorStop(1, '#25313b'); pen.box(g, x - W / 2, y, W, H, small ? 4 : 8, s); const t = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0); t.addColorStop(0, '#c8772c'); t.addColorStop(.35, '#f0b06a'); t.addColorStop(1, '#b96a22'); pen.box(g, x - W / 2, y, W, H * .3, small ? 4 : 8, t); g.fillStyle = t; g.fillRect(x - W / 2, y + H * .15, W, H * .15);
    pen.text(g, '+', x, y + H * .16, small ? 15 : 26, {halo: 0, c: '#fff', w: 700}); pen.text(g, '−', x, y + H * .88, small ? 15 : 26, {halo: 0, c: '#fff', w: 700}); pen.text(g, small ? `${num(V)}V` : `${num(V)} V`, x, y + H * .54, small ? 11 : 19, {halo: 0, c: '#fff', w: 600});
  };
  const U12 = 12;                                                    // ①에서 기호 하나 = 12 μC
  /* 전지와 축전기 둘(또는 하나)의 회로 전체. o.f 모인 비율, o.u 붙인 정도, o.name 이름표 */
  const circuit = (g, m, x0, x1, w, c, o = {}) => {
    const {A, h, small, fs} = m, z = small ? .5 : 1, th = TH(m), yT = o.yT ?? A.y0 + (small ? 11 : 34), yB = o.yB ?? h - (small ? 11 : 38), cy = (yT + yB) / 2, bx = x0 + (small ? 18 : 42), f = o.f ?? 1, u = o.u ?? 0, px = o.px || (small ? 13 : 17), lab = o.lab !== 0;
    const chip = (t, x, y, c2, al) => pen.chip(g, t, x, y, px, {c: c2, al, W: m.w}), out = {yT, yB, bx, cy};
    if (w === 'one') { const W = o.W || (small ? 78 : 170), x = x1 - W - (small ? 6 : 16), G = small ? 34 : 84, yt = cy - G / 2, X = x + W / 2; wire(g, m, [[bx, yT], [X, yT], [X, yt - th]]); wire(g, m, [[bx, yB], [X, yB], [X, yt + G + th]]); cap(g, m, x, yt, W, G, M.C1 * M.V0 * f, U12, {slots: 6}); if (lab) chip('6 μF', X, cy, CAP); cell(g, m, bx, yT, yB, 12); return {...out, X, yt, G, x, W}; }
    const q = M.each(w, c);
    if (!w) {
      const xs = bx + (small ? 26 : 62), k = min(o.k || 99, (x1 - xs) / (o.max || 18.8)), W1 = 6 * k, W2 = c * k, sep = .8 * k * (1 - u) * (o.sep || 1), G = small ? 36 : 88, yt = cy - G / 2, a = xs + (o.mid ? (x1 - xs - W1 - W2 - sep) / 2 : 0), b = a + W1 + sep, X1 = a + W1 / 2, X2 = b + W2 / 2;
      wire(g, m, [[bx, yT], [X2, yT], [X2, yt - th]]); wire(g, m, [[X1, yT], [X1, yt - th]]); wire(g, m, [[bx, yB], [X2, yB], [X2, yt + G + th]]); wire(g, m, [[X1, yB], [X1, yt + G + th]]); for (const y of [yT, yB]) pen.dot(g, X1, y, small ? 2.6 : 4.6, WIRE);
      cap(g, m, a, yt, W1, G, q[0] * f, U12, {slots: 6}); cap(g, m, b, yt, W2, G, q[1] * f, U12, {slots: max(1, ceil(c - .01))});
      if (u > .97) { pen.line(g, [[b, yt - th - 3], [b, yt + G + th + 3]], 'rgba(77,95,112,.7)', small ? 1.4 : 2, [5, 4]); }
      if (lab) { chip('6 μF', X1, cy, CAP); chip(`${num(c)} μF`, X2, cy, CAP2); }
      cell(g, m, bx, yT, yB, 12); return {...out, a, b, W1, W2, X1, X2, yt, G, end: b + W2};
    }
    const W = o.W || (small ? 92 : 220), xs = o.x ?? bx + (small ? 30 : 74), X = xs + W / 2, link = (small ? 16 : 34) * (1 - u), av = yB - yT - (small ? 14 : 34) - 4 * th - (small ? 16 : 34), G6 = min(small ? 50 : 92, av / (1 + 6 / (o.cmin || c))), g1 = G6, g2 = G6 * 6 / c, tm = th * (1 - u), H = 2 * th + g1 + g2 + 2 * tm + link, y0 = cy - H / 2, ya = y0 + th, y2 = ya + g1 + 2 * tm + link;
    wire(g, m, [[bx, yT], [X, yT], [X, y0]]); wire(g, m, [[bx, yB], [X, yB], [X, y0 + H]]); if (link > 1) wire(g, m, [[X, ya + g1 + th], [X, y2 - th]]);
    const qq = q[0] * f, slots = o.slots || max(1, ceil(qq / U12 - .02));
    if (u < .97) { cap(g, m, xs, ya, W, g1, qq, U12, {slots, b: 1 - u}); cap(g, m, xs, y2, W, g2, qq, U12, {slots, a: 1 - u}); } else { cap(g, m, xs, ya, W, g1 + g2, qq, U12, {slots}); pen.line(g, [[xs - 6 * z, ya + g1], [xs + W + 6 * z, ya + g1]], 'rgba(77,95,112,.75)', small ? 1.4 : 2, [6, 5]); }
    if (lab) { const lx = o.lx === 'in' ? X : xs - (small ? 4 : 8); if (o.lx === 'in') { chip('6 μF', X, ya + g1 / 2, CAP); chip(`${num(c)} μF`, X, y2 + g2 / 2, CAP2); } else { chip('6 μF', lx, ya + g1 / 2, CAP, 'right'); chip(`${num(c)} μF`, lx, y2 + g2 / 2, CAP2, 'right'); } }
    cell(g, m, bx, yT, yB, 12); return {...out, xs, W, X, ya, y2, g1, g2, y0, H, link};
  };
  const loop = (t, a) => { const T = a.reduce((s, q) => s + q[0], 0); let u = t % T; for (const [d, p, q] of a) { if (u < d) return mix(p, q, ease(u / d)); u -= d; } return a.at(-1)[2]; };
  const WAYS = ['병렬', '직렬'];
  const Ct = s => M.total(s.w, s.c), Qt = s => M.charge(s.w, s.c), V2 = s => M.volts(s.w, s.c)[1];

  /* 전기 용량: 전원의 전압을 올리며 모은다 */
  const define = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0, z = small ? .5 : 1, V = still ? 8 : loop(m.t, [[.8, 0, 0], [4.6, 0, 12], [2, 12, 12], [.8, 12, 0]]), W = w - x0, by = h - (small ? 14 : 44), th = TH(m);
    room(g, w, h, m, by);
    /* 전원 장치 */
    const sw = small ? 74 : 168, sh = small ? 72 : 132, sx = x0 + (small ? 6 : 14), sy = by - sh; pen.box(g, sx, sy, sw, sh, 10 * z, '#3f4e5b'); pen.box(g, sx + sw * .1, sy + sh * .25, sw * .8, sh * .32, 5 * z, '#10231c'); pen.text(g, `${trim(V, 1)} V`, sx + sw / 2, sy + sh * .415, small ? 15 : 30, {halo: 0, c: '#7dffb0', w: 600});
    const kx = sx + sw * .5, ky = sy + sh * .78, a = -PI * .75 + V / 12 * PI * 1.5; pen.dot(g, kx, ky, 22 * z, '#1f2a33'); pen.dot(g, kx, ky, 18 * z, '#8d99a6'); pen.line(g, [[kx, ky], [kx + sin(a) * 15 * z, ky - cos(a) * 15 * z]], '#fff', 4 * z);
    /* 두 판 */
    const cw = small ? 84 : 200, G = small ? 34 : 84, cx = sx + sw + (small ? 16 : 44), yt = A.y0 + (by - A.y0) * (small ? .3 : .28), X = cx + cw / 2, wt = yt - th - (small ? 14 : 34), wb = (yt + G + th + sy) / 2; wire(g, m, [[sx + sw * .3, sy - 6 * z], [sx + sw * .3, wt], [X, wt], [X, yt - th]]); wire(g, m, [[sx + sw * .74, sy - 6 * z], [sx + sw * .74, wb], [X, wb], [X, yt + G + th]]); for (const [i, c, q] of [[.3, POS, 1], [.74, NEG, -1]]) { pen.box(g, sx + sw * i - 11 * z, sy - 15 * z, 22 * z, 17 * z, 4 * z, c); ion(g, sx + sw * i, sy + (small ? 11 : 17), small ? 4 : 7, q); }
    cap(g, m, cx, yt, cw, G, 6 * V, U12, {slots: 6}); pen.chip(g, `${num(6 * V)} μC`, X, yt + G / 2, small ? 14 : 20, {c: CHG});
    /* 전압과 전하 */
    const gx = cx + cw + (small ? 10 : 36), gw = w - gx - (small ? 6 : 28), gy = A.y0 + (small ? 4 : 12), gh = by - gy - (small ? 6 : 16); card(g, gx, gy, gw, gh); const l = gx + (small ? 27 : 56), r = gx + gw - (small ? 10 : 24), t = gy + (small ? 28 : 52), b = gy + gh - (small ? 22 : 44), Px = v => mix(l, r, v / 12), Py = q => mix(b, t, q / 72);
    pen.text(g, small ? 'μC' : '전하 (μC)', gx + (small ? 6 : 14), gy + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: CHG}); for (const q of [36, 72]) { pen.line(g, [[l, Py(q)], [r, Py(q)]], '#e9edf2', 1.2); pen.text(g, `${q}`, l - (small ? 4 : 8), Py(q), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 2); for (const v of [6, 12]) pen.text(g, `${v}`, Px(v), b + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: C.soft}); if (!small) pen.text(g, 'V', l + 6, b + 18, 15, {halo: 0, c: VOL, w: 600});
    pen.line(g, [[l, b], [Px(12), Py(72)]], 'rgba(184,64,47,.25)', small ? 2.4 : 4); pen.line(g, [[l, b], [Px(V), Py(6 * V)]], CHG, small ? 3 : 5); pen.dot(g, Px(V), Py(6 * V), small ? 4.4 : 7.5, CHG);
    pen.line(g, [[Px(6), Py(36)], [Px(8), Py(36)], [Px(8), Py(48)]], CAP, small ? 1.8 : 3); if (!small) { pen.text(g, '2 V', Px(7), Py(36) + 15, 15, {c: VOL, w: 600}); pen.text(g, '12 μC', Px(8) + 8, Py(42), 15, {al: 'left', c: CHG, w: 600}); } else pen.text(g, '6 μF', Px(8.2), Py(26), 13, {c: CAP, w: 600});
  };
  /* 가운데 두 판은 떨어진 섬 */
  const island = (g, m) => {
    const {A, w, small, fs} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 8 : 30), t = still ? 9 : m.t % 8, f = clamp((t - 1) / 3, 0, 1), W = small ? 112 : 280, o = circuit(g, m, x0, x1, 1, 6, {f, slots: 3, W, x: x0 + (small ? 100 : 190)}), th = TH(m), y = o.ya + o.g1 - (small ? 4 : 9), H = 2 * th + o.link + (small ? 8 : 18), e = small ? 7 : 16;
    g.save(); g.setLineDash([7, 5]); g.strokeStyle = CAP; g.lineWidth = small ? 2 : 3; g.beginPath(); g.roundRect(o.xs - e, y, W + 2 * e, H, small ? 8 : 14); g.stroke(); g.restore();
    if (t > 1 && t < 4) { const p = (t - 1) * (small ? 30 : 60), r = small ? 3.6 : 7, gap = small ? 20 : 44; run(g, [[o.X, o.y2 - th], [o.X, o.ya + o.g1 + th]], p, r, gap); run(g, [[o.X, o.y0], [o.X, o.yT], [o.bx, o.yT], [o.bx, o.yT + (small ? 30 : 70)]], p, r, gap); run(g, [[o.bx, o.yB - (small ? 30 : 70)], [o.bx, o.yB], [o.X, o.yB], [o.X, o.y0 + o.H]], p, r, gap); }
    const tx = o.xs + W + e + (small ? 8 : 22), q = 36 * f, my = y + H / 2; if (!small || w - tx > 90) { pen.text(g, `−${num(q)} μC`.replace('−0 μC', '0 μC'), tx, my - (small ? 13 : 24), small ? 14 : 20, {al: 'left', w: 600, c: q < .5 ? GREY : '#2360c4'}); pen.text(g, `${q < .5 ? '' : '+'}${num(q)} μC`, tx, my + (small ? 13 : 24), small ? 14 : 20, {al: 'left', w: 600, c: q < .5 ? GREY : CHG}); }
    pen.chip(g, small ? '더하면 0' : '더하면 언제나 0', tx, my + (small ? 38 : 66), small ? 13 : 17, {al: 'left', c: CAP, W: w});
  };
  /* 틈의 높이만큼 전압이 걸린다 */
  const stairs = (g, m, o, s, x) => {
    const {small} = m, [a, b] = M.volts(1, s.c), px = small ? 14 : 19, bw = small ? 9 : 16;
    for (const [y, H, v, c] of [[o.ya, o.g1, a, CAP], [o.y2, o.g2, b, CAP2]]) { pen.line(g, [[o.xs + o.W + 4, y], [x + bw, y]], 'rgba(77,95,112,.4)', 1.3, [4, 4]); pen.line(g, [[o.xs + o.W + 4, y + H], [x + bw, y + H]], 'rgba(77,95,112,.4)', 1.3, [4, 4]); pen.box(g, x, y, bw, H, 2, c); pen.text(g, `${trim(v, 1)} V`, x + bw + (small ? 6 : 12), y + H / 2, px, {al: 'left', w: 600, c}); }
  };
  /* 문제: 셋을 잇는 세 가지 방법 */
  const three = (g, m) => {
    const {A, w, h, small, fs, ui} = m, on = ui.three === 2, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 28), W = (x1 - x0) / 3, y0 = A.y0 + (small ? 4 : 14), y1 = h - (small ? 8 : 24), T = ['셋 다 병렬', small ? '둘 직렬, 하나 병렬' : '둘은 직렬, 하나는 병렬', '셋 다 직렬'], R = [18, 9, 2];
    room(g, w, h, m);
    const sym = (x, y, p, c) => { const a = p * .62, d = p * .13; for (const s of [-1, 1]) pen.box(g, x - a / 2, y + s * d - (small ? 2 : 4), a, small ? 4 : 8, 1, '#8d9aa7'); pen.text(g, '6', x + a / 2 + (small ? 8 : 15), y, small ? 13 : 17, {halo: 0, c, w: 600}); };
    T.forEach((n, i) => {
      const x = x0 + i * W + (small ? 2 : 6), cw = W - (small ? 4 : 12), hit = on && i === 1; g.globalAlpha = on && !hit ? .45 : 1; card(g, x, y0, cw, y1 - y0); if (hit) { g.strokeStyle = CAP; g.lineWidth = small ? 2 : 3; g.beginPath(); g.roundRect(x, y0, cw, y1 - y0, 12); g.stroke(); }
      const t = y0 + (small ? 34 : 62), b = y1 - (small ? 40 : 84), p = small ? 34 : 66, cx = x + cw / 2, L = pts => pen.line(g, pts, WIRE, small ? 2 : 3.4), d = p * .13;
      L([[cx, t - (small ? 12 : 22)], [cx, t]]); L([[cx, b], [cx, b + (small ? 12 : 22)]]); for (const y of [t - (small ? 12 : 22), b + (small ? 12 : 22)]) pen.dot(g, cx, y, small ? 3.4 : 6, WIRE);
      const chain = (X, n2) => { const s = (b - t) / n2; for (let j = 0; j < n2; j++) { const y = t + s * (j + .5); L([[X, t + s * j], [X, y - d]]); L([[X, y + d], [X, t + s * (j + 1)]]); sym(X, y, p * (i || !small ? 1 : .8), CAP); } };
      const q = i === 0 ? [-.32, 0, .32] : i === 1 ? [-.22, .22] : [0]; if (q.length > 1) for (const y of [t, b]) L([[cx + q[0] * cw, y], [cx + q.at(-1) * cw, y]]); q.forEach((k, j) => chain(cx + k * cw - (small ? 3 : 8) * (q.length > 1 ? 1 : 0), i === 0 ? 1 : i === 1 ? (j ? 1 : 2) : 3));
      if (small) pen.text(g, `${i + 1}`, x + 13, y0 + 14, 14, {halo: 0, w: 600, c: WAY}); else pen.text(g, n, cx, y0 + 20, 16, {halo: 0, w: 600, c: WAY});
      pen.text(g, on ? `${R[i]} μF` : '? μF', cx, y1 - (small ? 14 : 28), small ? 15 : 24, {halo: 0, w: 600, c: hit ? CAP : GREY}); g.globalAlpha = 1;
    });
  };

  const joinPart = {
    k: '잇기', nick: '두 축전기의 연결', s: {w: 0, c: 6}, b: {w: 0, c: 6}, act: 'w', cols: '1fr 1.05fr 1.05fr 1.05fr',
    n: {
      w: {i: 1, at: [0, 0], n: '잇는 방법', opts: WAYS, c: WAY},
      c: {i: 1, at: [0, 1], n: '둘째 축전기의 크기', u: 'μF', min: 2, max: 12, step: 1, x0: 0, c: CAP2},
      C: {at: [1, .5], n: '전체 전기 용량', u: 'μF', d: 1, fmt: v => trim(v, 1), c: CAP, f: Ct, lo: () => 0, e: s => (s.w ? `1 ÷ (1/6 + ${tint(CAP2, '1/' + num(s.c))})` : `6 + ${tint(CAP2, num(s.c))}`)},
      Q: {at: [2, .5], n: '전지가 옮긴 전하', u: 'μC', d: 1, fmt: v => trim(v, v < 100 ? 1 : 0), c: CHG, f: Qt, lo: () => 0, e: s => `${tint(CAP, trim(Ct(s), 1) + ' μF')} × 12 V`},
      V: {at: [3, .5], n: '둘째에 걸린 전압', u: 'V', d: 1, fmt: v => trim(v, 1), c: VOL, f: V2, lo: () => 0, hi: () => 13, e: s => (s.w ? `${tint(CHG, trim(Qt(s), 1) + ' μC')} ÷ ${tint(CAP2, num(s.c) + ' μF')}` : '전지에 바로 이어져서 12 V')},
    },
    l: [['w', 'C', '나란히, 한 줄로'], ['c', 'C'], ['C', 'Q', '클수록 많이'], ['Q', 'V']],
    touch(m) { m.t = max(m.t, 3); },
    steps: [
      {
        k: '예상', h: '똑같은 축전기 둘을 한 줄로<br>이으면 전하는 얼마일까요?', p: '마주 본 두 판에 전하를 모으는 장치가 <b>축전기</b>예요. 12 V 전지에 하나를 이으면 72 μC이 모여요. 똑같은 것을 한 줄로 더 이으면 전지는 얼마나 옮길까요?',
        s: {w: 1, c: 6}, show: [], fix: 1, ui: {guess: 1}, ask: ['144 μC, 두 배', '72 μC, 그대로', '36 μC, 절반'],
        a: {h: '오히려 절반인<br>36 μC만 옮겨요', show: [], ui: {guess: 2}, p: ['둘이 되었는데 줄어들었어요. 한 줄로 이으면 전지의 전압을 둘이 나눠 가져요.', '전지는 그대로지만 전압을 둘이 나눠 가져서 저마다 6 V씩만 받아요.', '맞아요. 전지의 12 V를 둘이 나눠 가져서 저마다 6 V씩만 받아요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '전기 용량', h: '1 V마다 모이는 전하를<br>전기 용량이라고 해요', p: '전압을 올리면 전하도 같은 비율로 늘어요. 이 축전기는 1 V마다 6 μC씩 모이니 전기 용량이 <b>6 μF</b>(마이크로패럿)이에요. <b>C = Q/V</b>',
        s: {w: 0, c: 6}, show: [], lit: ['c'], fix: 1, ui: {def: 1},
      },
      {
        k: '병렬', h: '나란히 이으면<br>판이 넓어진 것과 같아요', p: '위판은 위판끼리, 아래판은 아래판끼리 이어져 있어요. 옆으로 붙이면 넓은 축전기 하나예요. 6 μF 둘이면 넓이가 2배라 <b>12 μF</b>이에요.',
        s: {w: 0, c: 6}, show: ['C'], lit: ['w', 'c', 'C'], fix: 1, ui: {join: 1},
      },
      {
        k: '떨어진 섬', h: '한 줄로 이으면 두 축전기에<br>모인 전하가 같아요', p: '점선 안의 두 판과 전선은 어디에도 이어지지 않은 섬이에요. 전자가 안에서 자리만 옮기니 더하면 늘 0이에요. 한쪽이 −36 μC이면 다른 쪽은 +36 μC이에요.',
        s: {w: 1, c: 6}, b: {w: 0, c: 6}, show: ['C', 'Q'], lit: ['w', 'Q'], fix: 1, ui: {isle: 1},
      },
      {
        k: '직렬', h: '섬을 붙여 없애면<br>틈이 넓어진 것과 같아요', p: '더해서 0인 두 판은 있으나 마나예요. 붙여 없애면 틈이 2배인 축전기 하나가 남아요. 같은 전하를 모으는 데 전압이 2배로 드니 용량은 절반인 <b>3 μF</b>이에요.',
        s: {w: 1, c: 6}, b: {w: 0, c: 6}, show: ['C', 'Q'], lit: ['w', 'c', 'C'], fix: 1, ui: {join: 1},
      },
      {
        k: '전압', h: '작은 축전기에<br>전압이 더 많이 걸려요', p: '모인 전하는 24 μC으로 같아요. 6 μF에는 4 V면 되지만 3 μF에는 8 V가 있어야 그만큼 모여요. 둘을 더하면 전지의 12 V예요.',
        s: {w: 1, c: 3}, b: {w: 1, c: 6}, act: 'c', lit: ['c', 'Q', 'V'], fix: 1, ui: {stairs: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.w ? `한 줄로 이으면 둘보다 작은<br>${trim(Ct(s), 1)} μF이 돼요` : `나란히 이으면 둘을 더한<br>${trim(Ct(s), 1)} μF이 돼요`), p: ({s}) => (s.w ? '틈이 더해지니 작은 쪽보다도 작아져요. 둘째를 바꾸며 전압이 어떻게 나뉘는지 보세요. <b>1/C = 1/C₁ + 1/C₂</b>' : '판이 더해지니 큰 쪽보다도 커져요. 직렬로도 바꿔 보세요. <b>C = C₁ + C₂</b>'),
        s: {w: 0, c: 4}, b: {w: 0, c: 6}, ui: {stairs: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '6 μF과 12 μF이 한 줄이면<br>12 μF에는 몇 V가 걸릴까요?', p: '전지는 12 V예요. 전체 전기 용량은 4 μF이에요.',
            s: {w: 1, c: 12}, b: {w: 1, c: 12}, show: [], fix: 1, ui: {ask: 1}, after: {ask: 0, stairs: 1}, ask: ['4 V', '6 V', '8 V'], ok: 0,
            yes: '맞았어요. 4 V예요', yp: '전하는 어디나 4 μF × 12 V = 48 μC이에요. 12 μF에는 48 ÷ 12 = 4 V, 6 μF에는 48 ÷ 6 = 8 V가 걸려요.',
            why: ['', '크기가 같을 때만 반씩 나눠 가져요. 여기서는 같은 것이 전압이 아니라 전하예요.', '큰 축전기에 전압이 더 걸릴 것 같지만 거꾸로예요. 같은 전하를 모으기가 더 쉽거든요.'],
          },
          {
            h: '6 μF 축전기 셋으로<br>9 μF을 만들려면?', p: ({small}) => (small ? '1은 셋 다 병렬, 2는 둘을 직렬로 잇고 하나를 병렬로, 3은 셋 다 직렬이에요.' : '숫자는 저마다의 전기 용량(μF)이에요.'),
            s: {w: 0, c: 6}, b: {w: 0, c: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {three: 1}, after: {three: 2}, ask: ['셋 다 병렬', '둘은 직렬, 하나는 병렬', '셋 다 직렬'], ok: 1,
            yes: '맞았어요. 3에 6을 더해요', yp: '둘을 한 줄로 이으면 3 μF이에요. 거기에 6 μF을 나란히 이으면 3 + 6 = 9 μF이에요.',
            why: ['판이 셋 다 옆으로 붙으니 6 + 6 + 6 = 18 μF이에요.', '', '틈이 3배가 되니 6 ÷ 3 = 2 μF이에요.'],
          },
          {
            h: '전체가 2 μF이 되도록<br>이어 보세요', p: '첫째는 6 μF이에요. 잇는 방법과 둘째의 크기를 정하세요.',
            s: {w: 0, c: 6}, b: {w: 0, c: 6}, show: [], ui: {want: 1}, btn: '확인', after: {want: 0, stairs: 1}, ok: m => abs(Ct(m.s) - 2) < .01,
            yes: '맞았어요. 3 μF을 직렬로 이어요', yp: '3 μF은 6 μF보다 틈이 2배예요. 한 줄로 이으면 틈이 모두 3배가 되니 6 ÷ 3 = 2 μF이에요.',
            no: ({s}) => (!s.w ? '나란히 이으면 6 μF보다 커지기만 해요. 줄이려면 어떻게 이어야 할까요?' : `지금은 ${trim(Ct(s), 1)} μF이에요. ${Ct(s) > 2 ? '틈을 더 넓혀야' : '틈을 조금 좁혀야'} 해요. 전기 용량이 작을수록 틈이 넓은 축전기예요.`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 8 : 30), W = x1 - x0;
      if (ui.def) return define(g, m);
      if (ui.three) return three(g, m);
      room(g, w, h, m);
      if (ui.isle) return island(g, m);
      if (ui.guess) {
        const on = ui.guess === 2, md = x0 + W * (small ? .43 : .42), f = on ? (still ? 1 : ease((m.t - .4) / 2)) : 0, o = circuit(g, m, x0, md, 'one', 6, {W: small ? 78 : 170}), p = circuit(g, m, md + (small ? 10 : 26), x1, 1, 6, {f, slots: 3, lx: 'in', W: small ? 78 : 170, x: md + (small ? 10 + 18 + 26 : 26 + 42 + 60)});
        pen.chip(g, '72 μC', o.X, o.yt + o.G + TH(m) + (small ? 17 : 36), fs, {c: CHG}); const tx = p.xs + p.W + (small ? 5 : 16);
        if (on && f > .9) { if (small) pen.chip(g, '36 μC', tx, p.cy, 13, {al: 'left', c: CHG, W: w}); else for (const y of [p.ya + p.g1 / 2, p.y2 + p.g2 / 2]) pen.chip(g, '36 μC, 6 V', tx, y, fs, {al: 'left', c: CHG, W: w}); } else if (!on) pen.text(g, '? μC', tx + (small ? 2 : 6), p.cy, small ? 17 : 28, {al: 'left', w: 600, c: CHG}); return;
      }
      if (ui.ask) { const o = circuit(g, m, x0, x1, 1, s.c, {f: 0, slots: 4, cmin: 6, W: small ? 128 : 300, x: x0 + (small ? 110 : 250)}); [o.ya + o.g1 / 2, o.y2 + o.g2 / 2].forEach((y, i) => pen.text(g, '? V', o.xs + o.W + (small ? 14 : 30), y, small ? 17 : 26, {al: 'left', w: 600, c: i ? CAP2 : CAP})); return; }
      if (ui.want) { const o = circuit(g, m, x0, x1, s.w, s.c, {f: 0, slots: 1, cmin: 2, W: small ? 128 : 300, x: x0 + (small ? 110 : 250)}); pen.chip(g, '전체 ? μF', s.w ? o.xs + o.W + (small ? 8 : 26) : x1, s.w ? o.cy : o.yT + (small ? 0 : 4), small ? 14 : 20, {al: s.w ? 'left' : 'right', c: CAP, W: w}); return; }
      if (ui.join) {
        const u = still ? 1 : loop(m.t, [[1.6, 0, 0], [1.6, 0, 1], [3.6, 1, 1], [1, 1, 0]]), done = u > .97;
        if (!s.w) { const o = circuit(g, m, x0, x1, 0, 6, {u, k: W / (small ? 16.6 : 15.6), sep: 1.6, max: 14, lab: done ? 0 : 1}); if (done) pen.chip(g, '하나로 보면 12 μF', (o.a + o.end) / 2, o.cy, small ? 14 : 20, {c: CAP}); if (!small) pen.text(g, done ? '넓이가 2배' : '저마다 전지의 12 V를 받아요', (o.a + o.end) / 2, o.yt + o.G + TH(m) + 30, 17, {c: WAY, w: 600}); return; }
        const cw = small ? 128 : 270, o = circuit(g, m, x0, x1, 1, 6, {u, W: cw, x: x0 + (small ? 110 : 220), lab: done ? 0 : 1}), tx = o.xs + cw + (small ? 12 : 26);
        if (done) { pen.span(g, tx, o.ya, tx, o.ya + o.g1 + o.g2, CAP, small ? 2 : 3.4, small ? 4 : 7); pen.chip(g, small ? '틈 2배' : '틈이 2배', tx + (small ? 9 : 18), o.cy - (small ? 14 : 24), small ? 14 : 19, {al: 'left', c: CAP, W: w}); pen.chip(g, '3 μF', tx + (small ? 9 : 18), o.cy + (small ? 14 : 24), small ? 14 : 19, {al: 'left', c: CAP, W: w}); }
        else { for (const [y, G] of [[o.ya, o.g1], [o.y2, o.g2]]) pen.span(g, tx, y, tx, y + G, CAP, small ? 2 : 3.4, small ? 4 : 7); if (!small) pen.text(g, '더하면 0', tx + 14, (o.ya + o.g1 + o.y2) / 2, 17, {al: 'left', c: GREY, w: 600}); } return;
      }
      /* 바꿔 보기와 전압 */
      if (s.w) { const o = circuit(g, m, x0, x1, 1, s.c, {cmin: min(2.4, s.c), W: small ? 128 : 300, x: x0 + (small ? 110 : 250)}); stairs(g, m, o, s, o.xs + o.W + (small ? 16 : 40)); if (!small) pen.text(g, '틈의 높이가 곧 전압이에요', x1, o.yB + 2, 15, {al: 'right', c: C.soft}); }
      else { const o = circuit(g, m, x0, x1, 0, s.c, {}), y = o.yt + o.G + TH(m) + (small ? 17 : 34); pen.chip(g, '72 μC', o.X1 + (small ? 26 : 50), y, small ? 13 : 16, {c: CHG}); pen.chip(g, `${num(12 * s.c)} μC`, o.X2 + (small ? 26 : 50), y, small ? 13 : 16, {c: CHG, W: w}); if (!small) pen.text(g, '둘 다 12 V', (o.a + o.end) / 2, o.yT + 22, 17, {c: VOL, w: 600}); }
    },
  };

  /* ══ 2. 전하 다시 나누기 ══ s.v 는 처음 전압(정거장이 아니다) */
  const Sh = s => M.share(s.a, s.b, s.v ?? 6), U2 = 2;               // 기호 하나 = 2 μC
  const now = (m, T = 7.4) => { if (still) return 1; const t = m.t % T; return t < 1.3 ? 0 : t < 5.9 ? 1 - exp(-(t - 1.3) * 1.5) : t < T - .5 ? 1 : 1 - (t - T + .5) * 2; };
  /* 물통 두 개 */
  const tk = m => { const {A, w, small, s, ui} = m, x0 = A.x0 + (small ? 34 : 50), x1 = w - (small ? 8 : 34), pg = small ? 26 : 64, n = ui.k || ui.goal || max(s.a, s.b) > 3 ? 6 : 3.3, k = (x1 - x0 - pg) / 2 / n; return {x0, x1, pg, k, cx: (x0 + x1) / 2}; };
  const tanks = (g, m, o = {}) => {
    const {A, w, h, small, s, fs} = m, z = small ? .5 : 1, by = h - (small ? 26 : 56), {x0, x1, pg, k, cx} = tk(m), v = s.v ?? 6, R = Sh(s), f = o.f ?? now(m), top = A.y0 + (small ? 10 : 26), vm = max(6, v), vy = q => by - 7 * z - (by - top - 16 * z) * q / vm, la = mix(v, R.V, f), lb = mix(0, R.V, f), Wa = s.a * k, Wb = s.b * k, xa = cx - pg / 2 - Wa, xb = cx + pg / 2;
    room(g, w, h, m, by);
    for (let q = 0; q <= vm; q += vm > 6 ? 2 : 1) { pen.line(g, [[x0 - (small ? 4 : 10), vy(q)], [x1, vy(q)]], 'rgba(120,105,160,.16)', 1.2); if (!small || q % (vm > 6 ? 4 : 2) === 0) pen.text(g, small && q === (vm > 6 ? 8 : 6) ? `${q} V` : `${q}`, x0 - (small ? 7 : 16), vy(q), small ? 13 : 15, {al: 'right', halo: 0, c: VOL, w: 600}); } if (!small) pen.text(g, 'V', x0 - 16, top - 22, 15, {al: 'right', halo: 0, c: VOL, w: 600});
    const glass = (x, W, l, was) => { const s0 = g.createLinearGradient(x, 0, x + W, 0); s0.addColorStop(0, '#6fb2e6'); s0.addColorStop(.3, '#a9d5f5'); s0.addColorStop(1, '#5c9fd8'); if (l > .02) { g.fillStyle = s0; g.fillRect(x, vy(l), W, by - 7 * z - vy(l)); const wv = still || o.f != null ? 0 : 3 * z * sin(m.t * 5) * f * (1 - f) * 4; pen.line(g, [[x, vy(l) + wv], [x + W, vy(l) - wv]], '#eaf6ff', small ? 1.6 : 3); } if (was != null && abs(was - l) > .05) pen.line(g, [[x, vy(was)], [x + W, vy(was)]], 'rgba(35,96,196,.7)', small ? 1.6 : 2.4, [6, 5]); pen.line(g, [[x, top - 8 * z], [x, by - 5 * z], [x + W, by - 5 * z], [x + W, top - 8 * z]], '#8fa3b5', small ? 2.6 : 5); pen.line(g, [[x + 5 * z, top], [x + 5 * z, by - 14 * z]], 'rgba(255,255,255,.6)', small ? 1.4 : 3); };
    /* 관과 꼭지 */
    const py = by - 24 * z; glass(xa, Wa, la, v); glass(xb, Wb, lb, null); pen.box(g, cx - pg / 2 - 3 * z, py - 10 * z, pg + 6 * z, 20 * z, 2, '#8fa3b5'); pen.box(g, cx - pg / 2 - 3 * z, py - 6 * z, pg + 6 * z, 12 * z, 0, f > 0 ? '#86c1ec' : '#dbe5ee'); pen.dot(g, cx, py, 13 * z, '#c23a2b'); const a = f > 0 ? 0 : PI / 2; pen.line(g, [[cx - cos(a) * 20 * z, py - sin(a) * 20 * z], [cx + cos(a) * 20 * z, py + sin(a) * 20 * z]], '#7d2017', 7 * z);
    const lab = (x, W, c, l, col) => { pen.text(g, small ? `${num(c)} μF` : `바닥 넓이 ${num(c)} μF`, x + W / 2, by + (small ? 13 : 28), small ? 13 : 16, {halo: 0, w: 600, c: col}); if (o.lv !== 0) pen.chip(g, `${trim(l, 1)} V`, x + W / 2, max(vy(l) - (small ? 14 : 24), top - (small ? 2 : 6)), small ? 13 : 17, {c: VOL}); if (o.vol && l > .4) pen.text(g, `${trim(c * l, 1)} μC`, x + W / 2, (vy(l) + by) / 2, small ? 13 : 18, {halo: 0, c: '#0f3f73', w: 600}); };
    lab(xa, Wa, s.a, la, CAP); lab(xb, Wb, s.b, lb, CAP2); return {xa, xb: xb + Wb, k, by, top, cx, cy: mix(top, by, .5), pg};
  };
  /* 두 축전기와 스위치. f 는 옮겨 간 정도 */
  const pair = (g, m, x0, x1, o) => {
    const {A, h, small, fs} = m, th = TH(m), {a, b, qa, qb, Q, on, N = 0} = o, yT = o.yT ?? A.y0 + (small ? 26 : 74), yB = o.yB ?? h - (small ? 18 : 60), G = min(small ? 40 : 96, (yB - yT) * .42), cy = (yT + yB) / 2, yt = cy - G / 2, sg = small ? 44 : 110, k = o.k || min((x1 - x0 - sg) / (a + b), small ? 46 : 120), all = (a + b) * k + sg, xa = o.x ?? x0 + (x1 - x0 - all) / 2, Wa = a * k, Wb = b * k, xb = xa + Wa + sg, Xa = xa + Wa / 2, Xb = xb + Wb / 2, sx = xa + Wa + sg / 2, d = small ? 13 : 30;
    wire(g, m, [[Xa, yt - th], [Xa, yT], [sx - d, yT]]); wire(g, m, [[sx + d, yT], [Xb, yT], [Xb, yt - th]]); wire(g, m, [[Xa, yt + G + th], [Xa, yB], [Xb, yB], [Xb, yt + G + th]]);
    pen.line(g, on ? [[sx - d, yT], [sx + d, yT]] : [[sx - d, yT], [sx + d * .7, yT - d * 1.05]], on ? '#1f7f4c' : '#4a5966', small ? 3.6 : 7); for (const q of [-d, d]) pen.dot(g, sx + q, yT, small ? 3.6 : 6.5, '#4a5966');
    cap(g, m, xa, yt, Wa, G, qa, U2, {even: 1, slots: N || Q / U2}); cap(g, m, xb, yt, Wb, G, abs(qb), U2, {even: 1, slots: max(1, ceil((o.qbm ?? Q * b / (a + b)) / U2 - .02)), sign: qb < 0 ? -1 : 1});
    if (o.lab !== 0) { pen.chip(g, `${num(a)} μF`, Xa, cy, small ? 13 : 17, {c: CAP}); pen.chip(g, `${num(b)} μF`, Xb, cy, small ? 13 : 17, {c: CAP2}); }
    return {xa, xb, Wa, Wb, Xa, Xb, yT, yB, yt, G, th, cy, sx, d};
  };
  const bars = (g, m, x, y, W, H, list, full) => { const {small} = m, n = list.length, bw = W / n * .56; pen.line(g, [[x, y + H], [x + W, y + H]], '#8b97a2', small ? 1.6 : 2.4); list.forEach(([t, v, c, q], i) => { const X = x + W * (i + .5) / n, bh = H * v / full; if (q) { g.save(); g.setLineDash([5, 4]); g.strokeStyle = GREY; g.lineWidth = 1.6; g.strokeRect(X - bw / 2, y + H * .4, bw, H * .6); g.restore(); pen.text(g, '?', X, y + H * .7, small ? 18 : 30, {halo: 0, w: 600, c: EN}); } else { pen.box(g, X - bw / 2, y + H - bh, bw, bh, 3, c); pen.text(g, small ? num(v) : `${num(v)} μJ`, X, y + H - bh - (small ? 9 : 16), small ? 13 : 18, {halo: 0, w: 600, c}); } pen.text(g, t, X, y + H + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.ink}); }); };

  const sharePart = {
    k: '나누기', nick: '전하 다시 나누기', s: {a: 2, b: 1, v: 6}, b: {a: 2, b: 1, v: 6}, act: 'b', cols: '1fr 1.05fr 1.05fr 1.05fr',
    n: {
      a: {i: 1, at: [0, 0], n: '충전한 축전기', u: 'μF', min: 1, max: 6, step: 1, x0: 0, c: CAP},
      b: {i: 1, at: [0, 1], n: '빈 축전기', u: 'μF', min: 1, max: 6, step: 1, x0: 0, c: CAP2},
      Q: {at: [1, 0], n: '처음 모은 전하', u: 'μC', c: CHG, f: s => Sh(s).q, lo: () => 0, e: s => `${tint(CAP, num(s.a) + ' μF')} × ${num(s.v ?? 6)} V`},
      T: {at: [1, 1], n: '이은 뒤의 용량', u: 'μF', c: WAY, f: s => s.a + s.b, lo: () => 0, e: s => `${tint(CAP, num(s.a))} + ${tint(CAP2, num(s.b))}`},
      V: {at: [2, .5], n: '같아진 전압', u: 'V', d: 1, fmt: v => trim(v, 1), c: VOL, f: s => Sh(s).V, lo: () => 0, hi: s => (s.v ?? 6), e: s => `${tint(CHG, num(Sh(s).q) + ' μC')} ÷ ${tint(WAY, num(s.a + s.b) + ' μF')}`},
      U: {at: [3, .5], n: '남은 에너지', u: 'μJ', d: 1, fmt: v => trim(v, 1), c: EN, f: s => Sh(s).u, lo: () => 0, tag: s => `처음의 ${num(100 * Sh(s).u / Sh(s).u0)}%`, e: s => `½ × ${tint(CHG, num(Sh(s).q) + ' μC')} × ${tint(VOL, trim(Sh(s).V, 1) + ' V')}`},
    },
    l: [['a', 'Q'], ['a', 'T'], ['b', 'T', '담을 곳이 넓어져요'], ['Q', 'V', '전하는 그대로'], ['T', 'V'], ['V', 'U', '낮아진 만큼 줄어요']],
    touch(m) { m.t = 1.2; },
    steps: [
      {
        k: '예상', h: '똑같은 빈 축전기에 이으면<br>에너지는 어떻게 될까요?', p: '6 V로 충전한 2 μF 축전기에는 에너지가 36 μJ 들어 있어요. 전지를 떼고 빈 축전기에 이어요. 두 축전기의 에너지를 더하면 얼마일까요?',
        s: {a: 2, b: 2, v: 6}, b: {a: 2, b: 2, v: 6}, show: [], fix: 1, ui: {guess: 1}, ask: ['36 μJ 그대로', '18 μJ로 절반', '72 μJ로 두 배'],
        a: {h: '전하는 그대로인데<br>에너지는 절반이에요', show: [], ui: {guess: 2}, p: ['전하가 사라지지 않았으니 에너지도 그대로일 것 같지만 절반이 사라졌어요.', '맞아요. 전하는 12 μC 그대로인데 에너지는 36 μJ에서 18 μJ로 줄었어요.', '축전기는 둘이 됐지만 새로 받은 에너지는 없어요. 오히려 절반이 사라졌어요.']},
        go: '어디로 갔을까요?',
      },
      {
        k: '물통', h: '물통 둘을 이으면<br>높이가 같아져요', p: '축전기를 물통이라고 해 봐요. 바닥 넓이는 용량, 물의 높이는 전압, 물의 양은 전하예요. 전하도 두 전압이 같아질 때까지 옮겨 가요.',
        s: {a: 2, b: 1, v: 6}, show: ['V'], lit: ['a', 'b', 'V'], fix: 1, ui: {tank: 1},
      },
      {
        k: '전하', h: '같은 전하를<br>더 넓은 곳에 담았어요', p: '위쪽 두 판은 바깥과 떨어져 있어서 12 μC이 그대로 남아요. 담는 용량이 3 μF으로 늘었으니 12 ÷ 3 = 4 V가 돼요. 2 μF에 8 μC, 1 μF에 4 μC이 있어요.',
        s: {a: 2, b: 1, v: 6}, show: ['Q', 'T', 'V'], fix: 1, ui: {pair: 1},
      },
      {
        k: '에너지', h: '같은 전하의 높이가<br>낮아져서 줄어요', p: '저장된 에너지는 전하 × 평균 전압이라 그래프 아래의 삼각형 넓이예요. 전하는 12 μC으로 같은데 높이가 6 V에서 4 V로 낮아져 36 μJ이 24 μJ이 됐어요. <b>U = ½QV</b>',
        s: {a: 2, b: 1, v: 6}, show: ['Q', 'T', 'V', 'U'], lit: ['Q', 'V', 'U'], fix: 1, ui: {tri: 1},
      },
      {
        k: '어디로', h: '사라진 12 μJ은<br>열과 불꽃이 됐어요', p: '전하가 옮겨 가는 동안 전선이 뜨거워지고 스위치에서 불꽃이 튀어요. 저항이 작으면 순식간에, 크면 천천히 끝나지만 새는 에너지는 똑같이 12 μJ이에요.',
        s: {a: 2, b: 1, v: 6}, show: ['Q', 'T', 'V', 'U'], lit: ['V', 'U'], fix: 1, ui: {heat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(Sh(s).V, 1)} V에서 멈추고<br>${num(100 * Sh(s).u / Sh(s).u0)}%가 남아요`, p: '물통의 바깥쪽 벽을 끌어 넓이를 바꿔 보세요. 빈 쪽이 클수록 전압이 낮아지고 에너지도 많이 사라져요. <b>V′ = C₁V/(C₁ + C₂)</b>',
        s: {a: 3, b: 3, v: 6}, b: {a: 2, b: 1, v: 6}, ui: {tank: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10 V로 충전한 3 μF을<br>빈 2 μF에 이으면 몇 V일까요?', p: '전지는 떼어 낸 뒤예요.',
            s: {a: 3, b: 2, v: 10}, b: {a: 3, b: 2, v: 10}, show: [], fix: 1, ui: {tank: 1, hold: 1}, after: {tank: 1, hold: 0}, then: m => { m.t = 0; }, ask: ['4 V', '5 V', '6 V'], ok: 2,
            yes: '맞았어요. 6 V예요', yp: '전하는 3 μF × 10 V = 30 μC이에요. 5 μF에 나눠 담으니 30 ÷ 5 = 6 V예요.',
            why: ['2 μF이 받는 몫을 따로 구한 값 같아요. 전하 30 μC을 둘을 더한 용량에 나눠 보세요.', '두 축전기의 크기가 같을 때만 절반이 돼요.', ''],
          },
          {
            h: '둘 다 6 V인데 극을 거꾸로<br>이으면 몇 V가 될까요?', p: '2 μF의 (+)판을 1 μF의 (−)판에 이어요. 위쪽 두 판에는 +12 μC과 −6 μC이 있어요.',
            s: {a: 2, b: 1, v: 6}, b: {a: 2, b: 1, v: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {flip: 1}, after: {flip: 2}, then: m => { m.t = 0; }, ask: ['6 V 그대로', '2 V', '0 V'], ok: 1,
            yes: '맞았어요. 2 V예요', yp: '+12 μC과 −6 μC이 만나 6 μC만 남아요. 6 ÷ 3 = 2 V예요. 에너지는 54 μJ에서 6 μJ로 크게 줄어요.',
            why: ['같은 극끼리 이었다면 그대로예요. 이번에는 +와 −가 만나 서로 지워요.', '', '두 전하의 크기가 같다면 모두 지워져요. 여기서는 12 μC과 6 μC으로 달라요.'],
          },
          {
            h: '같아진 전압이 2 V가 되도록<br>빈 축전기를 고르세요', p: '충전한 축전기는 2 μF, 6 V예요. 물통의 오른쪽 벽을 끌거나 막대로 고르세요.',
            s: {a: 2, b: 1, v: 6}, b: {a: 2, b: 1, v: 6}, show: [], fix: ['a'], ui: {tank: 1, hold: 1, k: 2, goal: 2}, btn: '꼭지 열기', after: {hold: 0, k: 0}, then: m => { m.t = 0; }, ok: m => m.s.b === 4,
            yes: '맞았어요. 4 μF이에요', yp: '12 μC이 2 V가 되려면 모두 12 ÷ 2 = 6 μF이 필요해요. 이미 2 μF이 있으니 4 μF을 이으면 돼요.',
            no: ({s}) => `${num(s.b)} μF이면 ${trim(Sh(s).V, 1)} V가 돼요. ${Sh(s).V > 2 ? '담을 곳을 더 넓혀야' : '너무 넓어요. 조금 줄여야'} 해요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const {A, h, s} = m, {pg, k, cx} = tk(m), y = A.y0 + (h - A.y0) * .5, L = [{id: 'b', x: cx + pg / 2 + s.b * k, y, r: 34}]; if (m.ui.k === 1) L.push({id: 'a', x: cx - pg / 2 - s.a * k, y, r: 34}); return L; },
    pull(m, id, x) { const {pg, k, cx} = tk(m), v = id === 'b' ? (x - cx - pg / 2) / k : (cx - pg / 2 - x) / k; m.t = 1.2; m.set({[id]: clamp(round(v), 1, 6)}, id); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 28), W = x1 - x0;
      if (ui.tank) {
        const o = tanks(g, m, {f: ui.hold ? 0 : undefined, vol: 1});
        if (ui.goal) { const by = o.by, vy = by - 7 * (small ? .5 : 1) - (by - o.top - 16 * (small ? .5 : 1)) * 2 / 6; pen.line(g, [[o.xa - 6, vy], [w - (small ? 6 : 28), vy]], CAP, small ? 2 : 3, [8, 5]); pen.chip(g, '목표 2 V', w - (small ? 6 : 28), vy - (small ? 14 : 24), small ? 13 : 16, {al: 'right', c: CAP, W: w}); }
        for (const q of sharePart.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'a' ? CAP : CAP2, 'x', m.hot === q.id || m.hold === q.id, small ? 10 : 13); return;
      }
      room(g, w, h, m);
      if (ui.guess) {
        const on = ui.guess === 2, f = on ? (still ? 1 : ease((m.t - .5) / 1.8)) : 0, cw = small ? 104 : 210, o = pair(g, m, x0, x1 - cw - (small ? 10 : 30), {a: 2, b: 2, qa: mix(12, 6, f), qb: 6 * f, Q: 12, on: on ? 1 : 0, k: small ? 44 : 96}), cy = A.y0 + (small ? 4 : 14), ch = h - cy - (small ? 8 : 24); card(g, x1 - cw, cy, cw, ch); pen.text(g, small ? '에너지 (μJ)' : '저장된 에너지', x1 - cw + (small ? 8 : 16), cy + (small ? 13 : 24), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: EN});
        bars(g, m, x1 - cw + (small ? 8 : 18), cy + (small ? 40 : 76), cw - (small ? 16 : 36), ch - (small ? 62 : 118), [['처음', 36, EN], ['나중', 18, EN, !on || f < .95]], 36); if (!on) { pen.chip(g, '6 V', o.Xa, o.yt + o.G + o.th + (small ? 14 : 28), small ? 13 : 16, {c: VOL}); pen.chip(g, '0 V', o.Xb, o.yt + o.G + o.th + (small ? 14 : 28), small ? 13 : 16, {c: VOL}); } return;
      }
      if (ui.pair) {
        const f = now(m), o = pair(g, m, x0 + (small ? 4 : 10), x1 - (small ? 4 : 10), {a: 2, b: 1, qa: mix(12, 8, f), qb: 4 * f, Q: 12, on: f > 0, k: small ? 78 : 158}), e = small ? 7 : 16, y = o.yT - (small ? 9 : 20), H = o.yt - y + (small ? 3 : 6);
        g.save(); g.setLineDash([7, 5]); g.strokeStyle = CHG; g.lineWidth = small ? 1.8 : 2.6; g.beginPath(); g.roundRect(o.xa - e, y, o.xb + o.Wb - o.xa + 2 * e, H, small ? 8 : 14); g.stroke(); g.restore();
        if (f > 0 && f < .93) { const p = m.t * (small ? 34 : 70), r = small ? 3.4 : 6.6, gp = small ? 22 : 48; run(g, [[o.Xb, o.yt - o.th], [o.Xb, o.yT], [o.Xa, o.yT], [o.Xa, o.yt - o.th]], p, r, gp); run(g, [[o.Xa, o.yt + o.G + o.th], [o.Xa, o.yB], [o.Xb, o.yB], [o.Xb, o.yt + o.G + o.th]], p, r, gp); }
        const yl = o.yT + (small ? 13 : 27); pen.chip(g, `+${num(mix(12, 8, f))} μC`, o.Xa - (small ? 34 : 72), yl, small ? 13 : 17, {c: CHG}); pen.chip(g, `${f > .1 ? '+' : ''}${num(4 * f)} μC`, o.Xb + (small ? 28 : 56), yl, small ? 13 : 17, {c: CHG, W: w}); pen.chip(g, small ? '더하면 12 μC' : '더하면 언제나 12 μC', o.sx, o.yT + (small ? 26 : 40), small ? 13 : 16, {c: CHG}); return;
      }
      if (ui.flip) {
        const on = ui.flip === 2, f = on ? now(m) : 0, qb = mix(-6, 2, f), o = pair(g, m, x0 + (small ? 4 : 10), x1 - (small ? 4 : 10), {a: 2, b: 1, qa: mix(12, 4, f), qb, Q: 12, qbm: qb < 0 ? 6 : 2, N: 6, on: on && f > 0, k: small ? 78 : 158}), yl = o.yT + (small ? 13 : 27);
        pen.chip(g, `+${num(mix(12, 4, f))} μC`, o.Xa - (small ? 34 : 72), yl, small ? 13 : 17, {c: CHG}); pen.chip(g, abs(qb) < .5 ? '0 μC' : `${qb < 0 ? '−' : '+'}${num(abs(qb))} μC`, o.Xb + (small ? 28 : 56), yl, small ? 13 : 17, {c: qb < 0 ? '#2360c4' : CHG, W: w}); if (on && f > .95) pen.chip(g, '둘 다 2 V', o.sx, small ? o.yt + o.G + o.th + 18 : o.cy, small ? 13 : 18, {c: VOL}); else if (!on) pen.text(g, '? V', o.sx, o.cy, small ? 18 : 30, {c: VOL, w: 600}); return;
      }
      if (ui.tri) {
        card(g, x0, A.y0 + (small ? 2 : 12), W, h - A.y0 - (small ? 8 : 34)); const l = x0 + (small ? 34 : 70), r = x0 + W * (small ? .6 : .62), t = A.y0 + (small ? 34 : 66), b = h - (small ? 30 : 74), X = q => mix(l, r, q / 13), Y = v => mix(b, t, v / 6.4), f = still ? 1 : loop(m.t, [[1.4, 0, 0], [1.6, 0, 1], [3.6, 1, 1], [.6, 1, 0]]), v = mix(6, 4, f);
        pen.area(g, [[X(0), Y(0)], [X(12), Y(0)], [X(12), Y(6)]], 'rgba(120,130,142,.16)'); pen.area(g, [[X(0), Y(0)], [X(12), Y(v)], [X(12), Y(6)]], 'rgba(230,126,40,.32)'); pen.area(g, [[X(0), Y(0)], [X(12), Y(0)], [X(12), Y(v)]], 'rgba(154,46,142,.3)'); pen.line(g, [[X(0), Y(0)], [X(12), Y(6)]], GREY, small ? 1.8 : 2.6, [6, 5]); pen.line(g, [[X(0), Y(0)], [X(12), Y(v)]], EN, small ? 3 : 5); pen.line(g, [[X(12), Y(0)], [X(12), Y(6)]], 'rgba(77,95,112,.5)', 1.6);
        pen.line(g, [[l, t - 8], [l, b], [r, b]], '#8b97a2', small ? 1.6 : 2.2); for (const q of [2, 4, 6]) pen.text(g, `${q}`, l - (small ? 7 : 14), Y(q), small ? 13 : 15, {halo: 0, c: C.soft, al: 'right'}); pen.text(g, '전압 (V)', l - (small ? 26 : 50), t - (small ? 20 : 28), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: VOL}); pen.text(g, small ? '12 μC' : '전하 12 μC', X(12), b + (small ? 12 : 22), small ? 13 : 16, {halo: 0, w: 600, c: CHG});
        pen.text(g, '6 V', X(12) + (small ? 5 : 10), Y(6), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: GREY}); if (f > .9) pen.text(g, '4 V', X(12) + (small ? 5 : 10), Y(4), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: EN}); pen.text(g, '남은 에너지', X(8.6), Y(1.35), small ? 13 : 17, {halo: 0, w: 600, c: '#6d1f66'});
        const bx = x0 + W * (small ? .7 : .73); bars(g, m, bx, A.y0 + (small ? 34 : 74), W * (small ? .28 : .24), h - A.y0 - (small ? 64 : 152), [['처음', 36, GREY], ['나중', 6 * v, EN]], 36); return;
      }
      if (ui.heat) {
        const T = 7, t = still ? 2.6 : m.t % T, f = t < 1 ? 0 : 1 - exp(-(t - 1) * 1.3), cw = small ? 158 : 300, o = pair(g, m, x0, x1 - cw - (small ? 8 : 26), {a: 2, b: 1, qa: mix(12, 8, f), qb: 4 * f, Q: 12, on: t >= 1, k: small ? 40 : 88, lab: small ? 0 : 1}), hot = f * (1 - f) * 4;
        if (hot > .04) { for (const [k, al] of [[small ? 9 : 18, .16], [small ? 5 : 10, .3]]) { pen.line(g, [[o.Xa, o.yt - o.th], [o.Xa, o.yT], [o.Xb, o.yT], [o.Xb, o.yt - o.th]], `rgba(240,110,30,${al * hot})`, k); pen.line(g, [[o.Xa, o.yt + o.G + o.th], [o.Xa, o.yB], [o.Xb, o.yB], [o.Xb, o.yt + o.G + o.th]], `rgba(240,110,30,${al * hot})`, k); } }
        if (t > .85 && t < 2.8) { const z = small ? 14 : 34, sx = o.sx + o.d, p = Array.from({length: 18}, (_, i) => { const a = i / 18 * 2 * PI + .2, r = i % 2 ? z * .34 : z * (.8 + .35 * abs(sin(i * 5.1 + (still ? 1 : floor(m.t * 14))))); return [sx + cos(a) * r, o.yT + sin(a) * r]; }); pen.area(g, p, 'rgba(255,176,40,.9)'); pen.dot(g, sx, o.yT, z * .3, '#fff6d8'); }
        const cx = x1 - cw, cy = A.y0 + (small ? 4 : 14), ch = h - cy - (small ? 8 : 24); card(g, cx, cy, cw, ch); const l = cx + (small ? 26 : 50), r = cx + cw - (small ? 10 : 22), yt = cy + (small ? 30 : 54), yb = cy + ch * .6, X = q => mix(l, r, q / 4), Y = v => mix(yb, yt, v / 6);
        pen.text(g, small ? '전압 (V)' : '두 축전기의 전압 (V)', cx + (small ? 8 : 16), cy + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: VOL}); for (const v of [0, 4, 6]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], v === 4 ? 'rgba(35,96,196,.35)' : '#e3e8ee', v === 4 ? 1.8 : 1.2); pen.text(g, `${v}`, l - (small ? 5 : 10), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
        for (const [R, c, d] of [[.32, '#d8641c', null], [1.7, '#2360c4', [7, 5]]]) for (const i of [0, 1]) pen.line(g, Array.from({length: 70}, (_, q) => { const x = q / 69 * 4; return [X(x), Y(M.during(2, 1, 6, R, x)[i])]; }), c, small ? 2 : 3.4, d);
        const hy = yb + (small ? 15 : 32), bh = small ? 13 : 22; [['저항 작음', '#d8641c'], ['저항 큼', '#2360c4']].forEach(([n, c], i) => { const y = hy + i * (small ? 21 : 40) + (small ? 6 : 14); pen.text(g, n, cx + (small ? 8 : 16), y, small ? 13 : 15, {al: 'left', halo: 0, w: 600, c}); const x = cx + (small ? 66 : 92), full = cw - (small ? 72 : 170); pen.box(g, x, y - bh / 2, small ? 40 : full, bh, 3, 'rgba(230,126,40,.75)'); pen.text(g, '12 μJ', x + (small ? 47 : full + 10), y + .5, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: '#a4500f'}); });
      }
    },
  };
  Flow.add('B1-12', {parts: [joinPart, sharePart]});
})();
