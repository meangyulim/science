/* G3-03 뉴턴 링과 무반사 코팅: ① 평평한 유리에 얹은 볼록한 렌즈. 옆에서 자른 모습(틈의 높이만 크게 부풀림)과 위에서 본 무늬의 가로 눈금이 같다
   ② 안경 렌즈의 얇은 막. 비스듬한 빛줄기는 나누어 보이려고 그린 것이고 셈은 수직으로 들어온 빛이다. 계산은 G3-03-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G3_03;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot} = Math, TAU = 2 * PI;
  const CURVE = '#7b5a2e', GAP = C.blue, RING = C.plum, UP = '#1f8a7a', DOWN = C.orange, DOWNT = C.orangeT, SUM = C.ink;
  const hue = nm => light.rgb(1239.84 / nm), deep = nm => light.dark(1239.84 / nm), css = light.css, called = nm => light.name(1239.84 / nm);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,50,70,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ringL = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const veil = (g, m, h, c = '252,252,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 74, h);
  };
  const room = (g, w, h, m, a = '#e7edf6', b = '#f9f9f6') => pen.fade(g, 0, 0, w, h, a, b);
  const DARK = [17, 22, 30];
  const lit = (c, k) => css(DARK.map((d, i) => round(mix(d, min(255, c[i] * .82 + 46), k ** .8))));
  /* 둥근 무늬: 반지름 px 안이 가운데에서 mm 까지 */
  const disc = (g, x, y, px, mm, R, lam, o = {}) => {
    const n = 220, s = g.createRadialGradient(x, y, 0, x, y, px), c = hue(o.see || lam), show = o.show ?? 1;
    for (let i = 0; i <= n; i++) { const q = i / n; s.addColorStop(q, lit(c, mix(.55, M.bright(M.gap(R, q * mm), lam), show))); }
    pen.dot(g, x, y, px, s);
  };
  /* 울퉁불퉁한 렌즈의 무늬는 화소마다 셈해서 한 번만 만든다 */
  const dent = (a, b) => { const u = a * .85 - b * .527, v = a * .527 + b * .85; return Math.exp(-((v / .2) ** 2)) / (1 + ((u - 1.55) / .75) ** 8); };   // 가운데에서 바깥쪽으로 길게 팬 자국
  const kept = {};
  const rough = (g, x, y, px, mm, R, lam, bump) => {
    const key = [round(px), mm, R, lam, bump].join();
    if (!kept[key]) {
      const n = round(px * 2), cv = Flow.el('canvas'); cv.width = cv.height = n;
      const q = cv.getContext('2d'), I = q.createImageData(n, n), c = hue(lam);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i / n * 2 - 1) * mm, b = (j / n * 2 - 1) * mm, k = M.bright(M.gap(R, hypot(a, b)) + bump * dent(a, b), lam) ** .8, e = (j * n + i) * 4; for (let d = 0; d < 3; d++) I.data[e + d] = mix(DARK[d], min(255, c[d] * .82 + 46), k); I.data[e + 3] = 255; }
      q.putImageData(I, 0, 0); kept[key] = cv;
    }
    g.save(); g.beginPath(); g.arc(x, y, px, 0, 7); g.clip(); g.drawImage(kept[key], x - px, y - px, px * 2, px * 2); g.restore();
  };
  const ray = (g, P, m, c, o = {}) => {
    const w = o.w || (m.small ? 1.8 : 3), L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0);
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    pen.line(g, P.slice(0, -1).concat([[mix(P.at(-2)[0], P.at(-1)[0], .9), mix(P.at(-2)[1], P.at(-1)[1], .9)]]), c, w); pen.arrow(g, ...P.at(-2), ...P.at(-1), c, w);
    const q = m.small ? 30 : 56;
    if (!still && o.run !== 0) for (let e = m.t * (m.small ? 40 : 80) % q; e < all - 8; e += q) { const p = spot(e); pen.dot(g, p[0], p[1], w * .75, '#fff'); }
  };
  const wave = (g, x, y, W, amp, len, ph, c, w, dash) => { const p = []; for (let i = 0; i <= 80; i++) p.push([x + W * i / 80, y - amp * sin(TAU * (W * i / 80) / len - ph)]); pen.line(g, p, c, w, dash); };
  /* 되돌아온 두 빛과 더한 빛. a·b 물결의 높이(1 이 가장 큼), d 늦은 정도(파장), flip 뒤집힌 만큼(파장) */
  const twoWaves = (g, m, x, y, W, H, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 8 : 16, T = still ? 0 : m.t * 3.2, ww = W - 2 * l, len = ww / 2.4, rows = 3, rh = (H - (small ? 14 : o.foot ? 48 : 30)) / rows, A = rh * (o.amp || .3);
    card(g, x, y, W, H, small ? 8 : 12);
    [[o.a, 0, UP, o.ta], [o.b, (o.d + (o.flip || 0)) * TAU, DOWN, o.tb]].forEach(([k, ph, c, t], i) => {
      const cy = y + (small ? 6 : 14) + rh * (i + .62); pen.line(g, [[x + l, cy], [x + W - l, cy]], '#e1e7ec', 1.2);
      wave(g, x + l, cy, ww, A * k, len, T + ph, c, small ? 2.2 : 3.4); pen.text(g, t, x + l, cy - rh * .45, px, {al: 'left', halo: 0, c: i ? DOWNT : UP, w: 600});
    });
    const cy = y + (small ? 6 : 14) + rh * 2.66, ph = (o.d + (o.flip || 0)) * TAU, re = o.a + o.b * cos(ph), im = o.b * sin(ph), s = hypot(re, im); pen.line(g, [[x + l, y + (small ? 6 : 14) + rh * 2.02], [x + W - l, y + (small ? 6 : 14) + rh * 2.02]], C.line, 1.4); pen.line(g, [[x + l, cy], [x + W - l, cy]], '#e1e7ec', 1.2);
    wave(g, x + l, cy, ww, A * s * (o.sum || 1), len, T + Math.atan2(im, re), o.c || SUM, small ? 2.8 : 4.4);
    pen.text(g, small ? '더하면' : o.ts || '둘을 더하면', x + l, cy - rh * .42, px, {al: 'left', halo: 0, w: 600});
    if (o.foot && !small) pen.text(g, o.foot, x + W / 2, y + H - 15, 14, {halo: 0, c: DOWNT, w: 600});
    if (o.v) pen.text(g, o.v, x + W - l, cy - rh * .42, px, {al: 'right', halo: 0, w: 600, c: o.vc});
  };

  /* ══ 1. 뉴턴 링 ══ */
  const geo = m => {
    const {w, h, A, small, ui} = m, side = ui.wave, x0 = A.x0 + (small ? 6 : 14), xr = w - (small ? 6 : 26), W = xr - x0, cw = side ? (small ? 138 : 262) : 0, x1 = xr - cw - (side ? (small ? 6 : 18) : 0), top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), hc = H * (small ? .56 : .57), half = side ? 2.6 : 3.6, z = (x1 - x0) / 2 / half;
    const yp = top + hc - (small ? 14 : 30), kv = (yp - top - (small ? 14 : 30)) / 3300;
    return {x0, x1, xr, cw, top, H, hc, half, z, cx: (x0 + x1) / 2, yp, kv, by: top + hc + (small ? 4 : 10), bh: H - hc - (small ? 4 : 10), X: r => (x0 + x1) / 2 + r * z, Y: t => yp - t * kv};
  };
  /* 옆에서 자른 모습 */
  const cut = (g, m, G, s) => {
    const {small} = m, {x0, x1, top, hc, X, Y, yp, half} = G, P = [];
    card(g, x0, top, x1 - x0, hc, small ? 8 : 12, '#f4f8fb');
    g.save(); g.beginPath(); g.roundRect(x0, top, x1 - x0, hc, small ? 8 : 12); g.clip();
    for (let r = -half; r <= half + 1e-6; r += half / 60) P.push([X(r), Y(M.gap(s.R, r))]);
    const a = g.createLinearGradient(0, top, 0, yp); a.addColorStop(0, '#cfe3f4'); a.addColorStop(1, '#a9cbe8');
    pen.area(g, [[x0, top - 400], ...P, [x1, top - 400]], a); pen.line(g, P, '#4f8cc4', small ? 1.8 : 3);
    pen.fade(g, x0, yp, x1 - x0, top + hc - yp, '#a9cbe8', '#cfe3f4'); pen.line(g, [[x0, yp], [x1, yp]], '#4f8cc4', small ? 1.8 : 3);
    g.restore();
    if (!small) { pen.text(g, '볼록한 렌즈', x0 + 14, top + 18, 15, {al: 'left', halo: 0, c: '#2f6699', w: 600}); pen.text(g, '평평한 유리', x0 + 14, top + hc - 15, 15, {al: 'left', halo: 0, c: '#2f6699', w: 600}); }
    if (!small && !m.ui.kr) { const big = `높이는 약 ${round(G.kv * 1e6 / G.z / 100) * 100}배로 부풀렸어요`; pen.text(g, big, m.ui.wave ? x1 - 14 : x0 + 104, top + hc - 15, 13, {al: m.ui.wave ? 'right' : 'left', halo: 0, c: '#4a6a86'}); }
  };
  /* 위에서 본 무늬의 가운데 띠 */
  const band = (g, m, G, s, o = {}) => {
    const {small} = m, {x0, x1, by, bh, cx, z, half} = G, cy = by + bh / 2;
    g.save(); g.shadowColor = 'rgba(30,40,60,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.box(g, x0, by, x1 - x0, bh, small ? 7 : 11, '#11161e'); g.restore();
    g.save(); g.beginPath(); g.roundRect(x0, by, x1 - x0, bh, small ? 7 : 11); g.clip(); disc(g, cx, cy, hypot(half * z, bh / 2) * 1.02, hypot(half * z, bh / 2) * 1.02 / z, s.R, s.lam, o); g.restore();
    if (!small) pen.text(g, '위에서 본 무늬', x0 + 14, by + 18, 14, {al: 'left', c: '#fff', w: 600, halo: 4, hc: 'rgba(10,14,20,.75)'});
    /* 자 */
    if (o.rule !== 0) for (let v = -3; v <= 3; v++) if (abs(v) < half) { pen.line(g, [[G.X(v), by + bh], [G.X(v), by + bh - (small ? 6 : 10)]], '#fff', 1.6); if (v >= 0 && !(small && G.cw)) pen.text(g, v || small ? `${v}` : '0 mm', G.X(v), by + bh - (small ? 12 : 21), small ? 13 : 14, {c: '#fff', halo: 4, hc: 'rgba(10,14,20,.75)', w: 600}); }
    return cy;
  };
  const table = (g, w, h, m) => {
    const {small, A, ui, s, fs} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 40 : 122), z = small ? .5 : 1, cx = x0 + W * (small ? .28 : .3), cy = yb - 6 * z, c = hue(s.lam), rx = min(150, W * .19) / (small ? 1.4 : 1), ry = rx * .36;
    room(g, w, h, m, '#dfe6f0', '#f3f1ec'); pen.fade(g, x0 - 80, yb - 60 * z, W + 80, h, '#c9b796', '#b39f7b');
    /* 등과 빛 */
    const lx = cx - 20 * z, ly = A.y0 + (small ? 26 : 40);
    g.save(); g.globalAlpha = .5; const b = g.createLinearGradient(0, ly, 0, cy); b.addColorStop(0, css(c, .75)); b.addColorStop(1, css(c, .12)); pen.area(g, [[lx - 14 * z, ly], [lx + 14 * z, ly], [cx + rx * .95, cy - 24 * z], [cx - rx * .95, cy - 24 * z]], b); g.restore();
    light.lamp(g, lx, ly, PI / 2, css(c), small ? .6 : 1);
    /* 평평한 유리 */
    const px = rx * 1.45, py = ry * 1.35, th = 15 * z;
    pen.area(g, [[cx - px * .8, cy - py], [cx + px * 1.05, cy - py], [cx + px * .85, cy + py], [cx - px * 1.1, cy + py]].map(p => [p[0] + 5 * z, p[1] + th + 7 * z]), 'rgba(70,55,30,.22)');
    pen.area(g, [[cx - px * 1.1, cy + py], [cx + px * .85, cy + py], [cx + px * .85, cy + py + th], [cx - px * 1.1, cy + py + th]], '#8fbad8'); pen.area(g, [[cx + px * .85, cy + py], [cx + px * 1.05, cy - py], [cx + px * 1.05, cy - py + th], [cx + px * .85, cy + py + th]], '#79a7c9');
    pen.area(g, [[cx - px * .8, cy - py], [cx + px * 1.05, cy - py], [cx + px * .85, cy + py], [cx - px * 1.1, cy + py]], 'rgba(205,229,243,.95)');
    /* 렌즈: 위는 판판하고 아래가 아주 조금 볼록하다 */
    oval(g, cx, cy + 3 * z, rx * .97, ry * .97, 'rgba(60,100,140,.28)'); const e = g.createLinearGradient(cx - rx, 0, cx + rx, 0); e.addColorStop(0, '#7fb0d4'); e.addColorStop(.5, '#d9ecf8'); e.addColorStop(1, '#7fb0d4');
    g.beginPath(); g.ellipse(cx, cy - 4 * z, rx, ry, 0, 0, PI); g.lineTo(cx - rx, cy - 24 * z); g.ellipse(cx, cy - 24 * z, rx, ry, 0, PI, 0, true); g.closePath(); g.fillStyle = e; g.globalAlpha = .85; g.fill(); g.globalAlpha = 1;
    oval(g, cx, cy - 24 * z, rx, ry, 'rgba(226,241,250,.96)'); g.beginPath(); g.ellipse(cx, cy - 24 * z, rx, ry, 0, 0, 7); g.strokeStyle = '#6fa3cb'; g.lineWidth = small ? 1.2 : 2; g.stroke();
    /* 한가운데의 작은 무늬 */
    const q = rx * .3; g.save(); g.translate(cx, cy - 24 * z); g.scale(1, ry / rx); if (ui.ask) pen.dot(g, 0, 0, q, css(c, .35)); else disc(g, 0, 0, q, 3.2, s.R, s.lam); g.restore();
    /* 돋보기로 크게 본 모습 */
    const R = min((h - A.y0) * (small ? .44 : .4), W * .23), X = x0 + W * (small ? .75 : .74), Y = A.y0 + R + (small ? 6 : 24);
    pen.line(g, [[cx + q * .3, cy - 24 * z - q * .3], [X - R * .8, Y - R * .62]], 'rgba(70,85,100,.5)', small ? 1 : 1.6, [5, 4]); pen.line(g, [[cx + q * .3, cy - 24 * z + q * .3], [X - R * .75, Y + R * .68]], 'rgba(70,85,100,.5)', small ? 1 : 1.6, [5, 4]);
    g.save(); g.shadowColor = 'rgba(30,40,60,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.dot(g, X, Y, R + (small ? 4 : 9), '#4b5763'); g.restore();
    const k = ui.ask ? 0 : still ? 1 : ease(m.t / 1.4); disc(g, X, Y, R, 3.2, s.R, s.lam, {show: k}); if (ui.ask) pen.text(g, '?', X, Y, R * .7, {halo: 0, c: '#fff', w: 600});
    pen.chip(g, small ? '가운데를 크게' : '가운데 6 mm를 크게 본 모습', X, Y + R + (small ? 12 : 30), small ? 13 : fs, {W: w});
    if (!small) pen.chip(g, '볼록한 렌즈', cx - rx * .62, cy + ry + 6, 15, {c: '#2f6699'}); if (!small) pen.chip(g, '평평한 유리', cx + px * .62, cy + py + 26, 15, {c: '#2f6699'});
    veil(g, m, h);
  };
  /* 렌즈가 잘 갈렸는지 무늬로 본다 */
  const check = (g, w, h, m) => {
    const {small, A, fs, s} = m, x0 = A.x0 + (small ? 4 : 14), W = w - x0 - (small ? 4 : 26), top = A.y0 + (small ? 4 : 10), H = h - top - (small ? 6 : 22), R = min(H * (small ? .36 : .37), W * .22), px = small ? 13 : fs, mm = 2.7;
    room(g, w, h, m);
    [['잘 갈린 렌즈', 0], ['덜 갈린 렌즈', 1]].forEach(([t, bad], i) => {
      const x = x0 + W * (.25 + i * .5), y = top + R + (small ? 20 : 36), u = R / mm;
      g.save(); g.shadowColor = 'rgba(30,40,60,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.dot(g, x, y, R + (small ? 3 : 7), '#4b5763'); g.restore();
      if (bad) rough(g, x, y, R, mm, s.R, s.lam, 250); else disc(g, x, y, R, mm, s.R, s.lam);
      pen.text(g, t, x, top + (small ? 9 : 14), small ? 13.5 : 18, {halo: 0, w: 600, c: bad ? C.red : C.ink});
      if (!bad) { ringL(g, x, y, M.ring(4, s.lam, s.R) * u, '#fff', small ? 1.4 : 2, [5, 4]); pen.span(g, x, y, x + M.ring(4, s.lam, s.R) * u, y, '#ffd45e', small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? '2 mm' : '4째 고리 2 mm', x, y + R + (small ? 13 : 26), px, {c: RING, W: w}); }
      else { ringL(g, x + 1.34 * u, y - .83 * u, .92 * u, '#ffd45e', small ? 1.8 : 3); pen.chip(g, small ? '약 250 nm 패임' : '약 250 nm 패인 곳', x, y + R + (small ? 13 : 26), px, {c: C.red, W: w}); }
    });
    veil(g, m, h);
  };
  /* 바꿔 보기와 문제: 무늬 전체와 자 */
  const plate = (g, w, h, m) => {
    const {small, A, s, b, ui, fs} = m, x0 = A.x0 + (small ? 6 : 20), xr = w - (small ? 6 : 28), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 22), R = min(H / 2 - (small ? 4 : 8), (xr - x0) * .3), mm = 3.8, u = R / mm, x = x0 + R + (small ? 4 : 10), y = top + H / 2, lam = ui.water ? s.lam / mix(1, M.WATER, still ? 1 : ease(m.t / 1.6)) : s.lam, r4 = M.ring(4, lam, s.R);
    room(g, w, h, m);
    g.save(); g.shadowColor = 'rgba(30,40,60,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.dot(g, x, y, R + (small ? 3 : 8), '#4b5763'); g.restore();
    disc(g, x, y, R, mm, s.R, lam, {see: s.lam});
    if (ui.goal) { ringL(g, x, y, ui.goal * u, '#ffd45e', small ? 2 : 3.4, [7, 5]); }
    if (ui.ghost && (b.R !== s.R || b.lam !== s.lam) || ui.water) ringL(g, x, y, M.ring(4, ui.water ? s.lam : b.lam, ui.water ? s.R : b.R) * u, 'rgba(255,255,255,.75)', small ? 1.4 : 2.2, [4, 5]);
    pen.span(g, x, y, x + min(r4, mm) * u, y, '#fff', small ? 2 : 3, small ? 4 : 7);
    if (r4 < mm) ringL(g, x, y, r4 * u, 'rgba(255,255,255,.6)', small ? 1 : 1.6);
    /* 오른쪽: 자른 모습 */
    const X0 = x + R + (small ? 14 : 44), cw = xr - X0, cy = top + (small ? 26 : 46), ch = H * (small ? .52 : .5), z = cw / 3.9, kv = (ch - (small ? 16 : 34)) / 4200, yp = cy + ch - (small ? 9 : 20), P = [];
    pen.text(g, '4째 어두운 고리', X0, top + (small ? 9 : 16), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft, w: 600});
    card(g, X0, cy, cw, ch, small ? 7 : 12, '#f4f8fb'); g.save(); g.beginPath(); g.roundRect(X0, cy, cw, ch, small ? 7 : 12); g.clip();
    const at = r => X0 + r * z; for (let r = 0; r <= 4; r += .1) P.push([at(r), yp - M.gap(s.R, r) * kv]);
    pen.area(g, [[X0, cy - 200], ...P, [at(4), cy - 200]], '#bcd8ee'); if (ui.water) pen.area(g, [...P, [at(4), yp], [X0, yp]], 'rgba(70,160,215,.35)'); pen.line(g, P, '#4f8cc4', small ? 1.8 : 3); pen.box(g, X0, yp, cw, 40, 0, '#bcd8ee'); pen.line(g, [[X0, yp], [X0 + cw, yp]], '#4f8cc4', small ? 1.8 : 3);
    const t4 = 2 * lam; if (r4 < 3.9) { pen.line(g, [[at(r4), yp], [at(r4), yp - t4 * kv]], GAP, small ? 2.6 : 4.4); }
    g.restore();
    pen.chip(g, `틈 ${num(t4)} nm`, min(at(r4), xr - (small ? 40 : 60)), yp - t4 * kv - (small ? 13 : 24), small ? 13 : 15, {c: GAP, W: w});
    if (!ui.hush) pen.chip(g, `가운데에서 ${trim(r4, 2)} mm`, X0, cy + ch + (small ? 17 : 34), small ? 13 : fs, {al: 'left', c: RING, W: w});
    if (ui.goal) pen.chip(g, small ? `노란 점선 ${ui.goal} mm` : `노란 점선이 ${ui.goal} mm`, X0, cy + ch + (small ? 42 : 72), small ? 13 : fs, {al: 'left', c: '#8a6a00', W: w});
    if (ui.water) pen.chip(g, '흰 점선이 물 넣기 전', X0, cy + ch + (small ? 42 : 72), small ? 13 : 15, {al: 'left', c: C.soft, W: w});
    veil(g, m, h);
  };

  const r4 = s => M.ring(4, s.lam, s.R), lamT = s => tint(deep(s.lam), num(s.lam) + ' nm');
  const newton = {
    k: '뉴턴 링', nick: '뉴턴 링',
    s: {R: 2, lam: 500}, b: {R: 2, lam: 500}, act: 'R', cols: '1.1fr 1.1fr 1.25fr',
    n: {
      R: {i: 1, at: [0, 0], n: '렌즈의 굽은 반지름', u: 'm', d: 1, min: 1, max: 5, step: .5, x0: 0, c: CURVE, fmt: v => trim(v, 1)},
      lam: {i: 1, at: [0, 1], n: s => (s ? called(s.lam) + '의 파장' : '빛의 파장'), u: 'nm', min: 450, max: 650, step: 25, x0: 450, c: '#2f7a4c', col: s => deep(s.lam)},
      t: {at: [1, 1], n: '4째 고리의 틈', u: 'nm', c: GAP, f: s => 2 * s.lam, lo: () => 0, e: s => `4 × ${lamT(s)}의 절반`},
      r: {at: [2, .5], n: '4째 고리의 반지름', u: 'mm', d: 2, c: RING, f: r4, fmt: v => trim(v, 2), lo: () => 0, e: s => `√(4 × ${num(s.lam)} nm × ${trim(s.R)} m)`},
    },
    l: [['R', 'r', '판판할수록 틈이 천천히 벌어져요'], ['lam', 't', '반 파장마다 하나씩'], ['t', 'r']],
    enter(m, st) { m.mem.r = st.ui && st.ui.r0 != null ? st.ui.r0 : 1; },
    steps: [
      {
        k: '예상', h: '렌즈를 유리판에 얹고 위에서<br>비추면 무엇이 보일까요?', p: '아래쪽이 아주 조금 볼록한 렌즈를 평평한 유리 위에 얹었어요. 눈으로는 판판해 보일 만큼 조금만 볼록해요. 한 가지 색 빛만 비춰요.',
        s: {R: 2, lam: 500}, show: [], fix: 1, ui: {tab: 1, ask: 1}, ask: ['고르게 환하다', '둥근 무늬가 겹겹이 보인다', '가운데만 환하다'],
        a: {h: '밝고 어두운 고리가<br>겹겹이 나타나요', show: [], ui: {tab: 1}, p: ['투명한 유리 둘뿐이니 그럴 것 같지요. 그런데 가운데가 어둡고 밝고 어두운 고리가 번갈아 나타나요.', '맞아요. 이 무늬를 뉴턴 링이라고 해요. 가운데는 어둡고, 바깥으로 갈수록 고리가 촘촘해요.', '가운데는 오히려 어두워요. 그 둘레에 밝고 어두운 고리가 번갈아 나타나요.']},
        go: '왜 고리일까요?',
      },
      {
        k: '틈새', h: '유리 사이의 틈이<br>바깥으로 갈수록 벌어져요', p: '렌즈는 반지름이 2 m인 커다란 공의 한 조각이에요. 가운데에서 1 mm 나가면 틈은 250 nm, 2 mm 나가면 1000 nm예요. 거리가 2배면 틈은 4배예요. <b>틈 = r²/2R</b>',
        s: {R: 2, lam: 500}, show: [], lit: ['R'], fix: 1, ui: {cut: 1, gaps: 1},
      },
      {
        k: '가운데', h: '틈이 0인 가운데는<br>왜 어두울까요?', p: '빛은 렌즈의 아랫면과 유리판의 윗면에서 되돌아와요. 공기에서 유리에 부딪혀 되돌아온 빛만 물결이 뒤집혀요. 가운데에서는 길이 같은데 하나만 뒤집혀 있으니 더하면 사라져요.',
        s: {R: 2, lam: 500}, show: [], lit: [], fix: 1, ui: {cut: 1, wave: 1, r0: 0, pt: 1},
      },
      {
        k: '첫 고리', h: '빛이 다시 사라지는 자리를<br>찾아보세요', p: '바깥으로 가면 아래쪽 빛은 틈을 내려갔다 올라오느라 늦어져요. 흰 점을 끌어서 두 빛을 더한 것이 다시 0이 되는 곳을 찾아보세요.',
        s: {R: 2, lam: 500}, show: [], lit: [], fix: 1, ui: {cut: 1, wave: 1, r0: .35, pt: 1, kr: 1}, need: m => !m.hold && m.mem.r > .5 && M.bright(M.gap(m.s.R, m.mem.r), m.s.lam) < .035,
        a: {h: ({mem}) => `${mem.r < 1.2 ? '틈이 250 nm인 곳이<br>첫째 어두운 고리예요' : '여기도 어두운<br>고리예요'}`, show: [], ui: {cut: 1, wave: 1, pt: 1, kr: 1}, p: '틈이 250 nm면 갔다 오는 길은 500 nm, 딱 한 파장이에요. 한 파장 늦은 빛은 늦지 않은 빛과 모양이 같으니 가운데처럼 사라져요. 틈이 반 파장 늘 때마다 다시 어두워져요.'},
      },
      {
        k: '촘촘', h: '틈이 250 nm 늘 때마다<br>고리가 하나씩 생겨요', p: '틈은 갈수록 가파르게 벌어져서 250 nm 늘어나는 데 필요한 거리가 점점 짧아져요. 4째 고리는 틈이 1000 nm인 2 mm에 있어요. 9째 고리는 3 mm예요. <b>r = √(mλR)</b>',
        s: {R: 2, lam: 500}, fix: 1, ui: {cut: 1, lev: 1},
      },
      {
        k: '재기', h: '고리를 재면 유리가<br>잘 갈렸는지 알 수 있어요', p: '500 nm는 0.0005 mm예요. 4째 고리가 2 mm니까 R = 2² ÷ (4 × 0.0005) = 2000 mm, 곧 2 m예요. 표면이 250 nm만 패어도 고리가 한 칸 밀려요. 머리카락 굵기의 300분의 1쯤을 눈으로 재는 셈이에요.',
        s: {R: 2, lam: 500}, fix: 1, ui: {chk: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `4째 고리가 가운데에서<br>${trim(r4(s), 2)} mm 떨어져 있어요`, p: '렌즈가 판판할수록, 빛의 파장이 길수록 고리가 커져요. 반지름을 4배로 하면 고리는 2배가 돼요. 흰 점선은 처음 자리예요. <b>r = √(mλR)</b>',
        s: {R: 3, lam: 500}, b: {R: 2, lam: 500}, ui: {all: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '첫째 어두운 고리가 1 mm면<br>9째 고리는 몇 mm일까요?', p: '가운데의 어두운 점은 세지 않고, 그 바깥의 어두운 고리부터 첫째라고 세요.',
            s: {R: 2, lam: 500}, b: {R: 2, lam: 500}, show: [], keep: 1, fix: 1, ui: {cut: 1, one: 1}, after: {lev: 1, nine: 1, one: 0}, ask: ['3 mm', '4.5 mm', '9 mm'], ok: 0,
            yes: '맞았어요. 3 mm예요', yp: '9째 고리의 틈은 첫째의 9배예요. 틈은 거리의 제곱으로 벌어지니 거리는 √9 = 3배면 돼요. √(9 × 0.0005 × 2000) = 3 mm예요.',
            why: ['', '9의 절반으로 셈한 값이에요. 틈이 9배가 되려면 거리는 몇 배여야 할까요?', '고리가 같은 간격으로 늘어선다고 본 값이에요. 바깥으로 갈수록 촘촘해져요.'],
          },
          {
            h: '무늬를 재서 렌즈의<br>굽은 반지름을 맞춰 보세요', p: '파장이 625 nm인 빛을 비췄더니 4째 어두운 고리가 노란 점선 자리에 나타났어요. 화면의 고리가 점선에 겹치도록 반지름을 정해 보세요.',
            s: {R: 4, lam: 625}, b: {R: 4, lam: 625}, show: ['t'], keep: 1, fix: ['lam'], ui: {all: 1, goal: 2.5, hush: 1}, btn: '확인하기', after: {hush: 0},
            ok: m => m.s.R === 2.5, yes: '맞았어요. 2.5 m예요', yp: 'R = r² ÷ (mλ)예요. 4 × 625 nm = 0.0025 mm니까 2.5² ÷ 0.0025 = 2500 mm, 곧 2.5 m예요. 안경점과 망원경 공장에서도 이렇게 렌즈를 확인해요.',
            no: ({s}) => `4째 고리가 ${trim(r4(s), 2)} mm예요. ${s.R > 2.5 ? '더 많이 굽은' : '더 판판한'} 렌즈여야 해요.`,
          },
          {
            h: '틈에 물을 채우면<br>고리는 어떻게 될까요?', p: '렌즈와 유리 사이의 공기 자리에 물이 스며들었어요. 물속에서는 빛의 파장이 공기 속의 4분의 3으로 짧아져요.',
            s: {R: 2, lam: 500}, b: {R: 2, lam: 500}, show: [], keep: 1, fix: 1, ui: {all: 1, hush: 1}, after: {water: 1, hush: 0}, then: m => { m.t = 0; }, ask: ['가운데로 오므라든다', '바깥으로 벌어진다', '그대로다'], ok: 0,
            yes: '맞았어요. 오므라들어요', yp: '물속의 짧아진 파장으로는 더 얇은 틈에서도 한 파장이 늦어져요. 4째 고리가 2 mm에서 1.73 mm로 줄어요. √0.75 = 약 0.87배예요.',
            why: ['', '벌어지려면 파장이 길어져야 해요. 물속에서 파장은 어떻게 되나요?', '틈의 두께는 그대로예요. 그런데 그 틈에 들어가는 파장의 수도 그대로일까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.kr) return []; const G = geo(m); return [{id: 'r', x: G.X(m.mem.r), y: G.yp + (m.small ? 1 : 2), r: 40}]; },
    pull(m, id, x) { const G = geo(m); let r = clamp((x - G.cx) / G.z, 0, 2.5); const k = [1, Math.SQRT2, sqrt(3), 2].find(v => abs(v - r) < .035); m.mem.r = k || r; m.dirty = true; },
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      if (ui.tab) return table(g, w, h, m);
      if (ui.chk) return check(g, w, h, m);
      if (ui.all) return plate(g, w, h, m);
      const G = geo(m), {X, Y, yp, top} = G, px = small ? 13 : 15;
      room(g, w, h, m); cut(g, m, G, s);
      const cy = band(g, m, G, s, {});
      if (ui.gaps) for (const r of [1, 2, 3]) {
        const t = M.gap(s.R, r), x = X(r); pen.line(g, [[x, yp], [x, Y(t)]], GAP, small ? 2.4 : 4); pen.chip(g, `${num(t)}${small && r < 3 ? '' : ' nm'}`, x + (r > 2 ? -(small ? 6 : 8) : 0), Y(t) - (small ? 12 : 22), px, {al: r > 2 ? 'right' : 'center', c: GAP, W: w});
      }
      if (ui.lev) {
        const N = ui.nine ? 9 : 6;
        for (let i = 0; i <= N; i++) {
          const r = M.ring(i, s.lam, s.R), t = M.gap(s.R, r), k = still ? 1 : ease((m.t - i * .45) / .5), hot = i === 4 || (ui.nine && (i === 9 || i === 1)); if (r > G.half || !k) continue;
          g.save(); g.globalAlpha = k; if (i) pen.line(g, [[X(0), Y(t)], [X(r), Y(t)]], hot ? RING : 'rgba(35,96,196,.5)', small ? 1 : 1.5, [4, 4]);
          pen.line(g, [[X(r), Y(t)], [X(r), cy]], hot ? RING : 'rgba(35,96,196,.75)', small ? 1.2 : hot ? 2.4 : 1.7); pen.dot(g, X(r), Y(t), small ? 2.6 : 4.6, hot ? RING : GAP); g.restore();
        }
        const lab = ui.nine ? [[1, '첫째 1 mm'], [9, '9째 3 mm']] : [[4, '4째 2 mm']];
        for (const [i, t] of lab) { const r = M.ring(i, s.lam, s.R); if (still || m.t > i * .45 + .5) pen.chip(g, t, X(r), Y(M.gap(s.R, r)) - (small ? 13 : 22), px, {al: i === 9 ? 'right' : 'center', c: RING, W: w}); }
        if (!small) pen.text(g, '한 칸이 250 nm', X(0) - 12, Y(500), 14, {al: 'right', c: GAP, w: 600});
      }
      if (ui.one) { const r = M.ring(1, s.lam, s.R); pen.line(g, [[X(r), Y(M.gap(s.R, r))], [X(r), cy]], RING, small ? 1.4 : 2.4); pen.chip(g, small ? '1 mm' : '첫째 1 mm', X(r), Y(M.gap(s.R, r)) - (small ? 12 : 22), px, {c: RING, W: w}); }
      if (ui.pt) {
        const r = m.mem.r ?? 1, t = M.gap(s.R, r), x = X(r), q = small ? 5 : 11, y0 = top + (small ? 4 : 10), late = 2 * t / s.lam, k = M.bright(t, s.lam), e = max(2, t * G.kv);
        /* 내려온 빛, 렌즈 아랫면에서 되돌아온 빛, 유리판에서 되돌아온 빛 */
        pen.line(g, [[x, y0], [x, yp]], css(hue(s.lam), .9), small ? 2 : 3.4);
        ray(g, [[x - q, Y(t)], [x - q * 1.8, y0]], m, UP, {w: small ? 2 : 3.6, run: 0}); ray(g, [[x + q, yp], [x + q * 1.8, y0 + (small ? 3 : 8)]], m, DOWN, {w: small ? 2 : 3.6, run: 0});
        pen.line(g, [[x, yp], [x, cy]], 'rgba(70,85,100,.7)', small ? 1 : 1.6, [4, 4]); pen.dot(g, x, cy, small ? 5 : 9, '#fff'); pen.dot(g, x, cy, small ? 3.6 : 6.5, lit(hue(s.lam), k));
        if (t > 20) pen.chip(g, `틈 ${num(t)} nm`, x + (small ? 14 : 30), min(yp - e / 2, yp - (small ? 15 : 26)), px, {al: 'left', c: GAP, W: G.x1});
        const wx = G.x1 + (small ? 6 : 18); twoWaves(g, m, wx, top, G.cw, G.H, {foot: `갔다 오는 길 ${num(2 * t)} nm`, a: 1, b: 1, d: late, flip: .5, ta: small ? '렌즈: 그대로' : '렌즈 아랫면: 그대로', tb: small ? '유리판: 뒤집힘' : '유리판 윗면: 뒤집힘', sum: .52, c: lit(hue(s.lam), max(k, .12)), v: k < .035 ? '어두움' : k > .9 ? '가장 밝음' : '', vc: C.soft});
      }
      veil(g, m, h);
      for (const k of newton.knobs(m)) pen.knob(g, k.x, k.y, GAP, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ══ 2. 무반사 코팅 ══ */
  const FILM = '#7c5cc4', GLASS = '#2f6699', pct = (v, d = 1) => num(v * 100, d) + '%', inside = lam => lam / M.NF;
  /* 창문이 비친 모습. k 비친 세기(맨유리 1) */
  const windowIn = (g, x, y, w, h, k, c) => {
    g.save(); g.globalAlpha = clamp(k, 0, 1); g.translate(x, y); g.transform(1, -.1, 0, 1, 0, 0);
    for (const i of [0, 1]) for (const j of [0, 1]) pen.box(g, -w / 2 + i * w * .53, -h / 2 + j * h * .53, w * .47, h * .47, 3, c);
    g.restore();
  };
  const TINT = '#c9a0ee';
  /* 안경 쓴 얼굴: 보는 사람 쪽 오른쪽 렌즈에만 막을 입힌다 */
  const face = (g, w, h, m) => {
    const {small, A, ui} = m, x0 = A.x0, W = w - x0, z = min((h - A.y0) / 375, W / 620), x = x0 + W * .5, y = A.y0 + (small ? 0 : 6) + 221 * z, k = ui.ask ? 0 : still ? 1 : ease(m.t / 1.4);
    room(g, w, h, m, '#dbe7f2', '#f4f2ec');
    const X = v => x + v * z, Y = v => y + v * z;
    pen.area(g, [[X(-150), h + 5], [X(-120), Y(150)], [X(120), Y(150)], [X(150), h + 5]], '#5a8fb5');
    oval(g, X(0), Y(-30), 206 * z, 190 * z, '#3b2c26'); oval(g, X(-178), Y(26), 22 * z, 36 * z, '#eab792'); oval(g, X(178), Y(26), 22 * z, 36 * z, '#eab792');
    oval(g, X(0), Y(24), 176 * z, 186 * z, '#f6cfae');
    pen.area(g, [[X(-182), Y(-30)], [X(-166), Y(-130)], [X(-60), Y(-196)], [X(80), Y(-196)], [X(170), Y(-120)], [X(182), Y(-30)], [X(140), Y(-92)], [X(40), Y(-112)], [X(-50), Y(-88)], [X(-130), Y(-84)]], '#3b2c26');
    for (const d of [-1, 1]) {
      const ex = X(d * 82), ey = Y(14); pen.line(g, [[ex - 34 * z, ey - 62 * z], [ex, ey - 72 * z], [ex + 34 * z, ey - 62 * z]], '#3b2c26', 6 * z);
      oval(g, ex, ey, 29 * z, 21 * z, '#fff'); pen.dot(g, ex, ey, 16 * z, '#5b3a26'); pen.dot(g, ex, ey, 8 * z, '#1a1210'); pen.dot(g, ex + 6 * z, ey - 6 * z, 4 * z, '#fff');
      pen.line(g, [[ex - 30 * z, ey - 9 * z], [ex, ey - 23 * z], [ex + 30 * z, ey - 9 * z]], '#3b2c26', 4 * z);
    }
    pen.line(g, [[X(-6), Y(34)], [X(-12), Y(72)], [X(8), Y(76)]], '#d99f78', 4 * z); g.beginPath(); g.arc(X(0), Y(88), 34 * z, .5, PI - .5); g.strokeStyle = '#c4604f'; g.lineWidth = 6 * z; g.stroke();
    for (const d of [-1, 1]) {
      const ex = X(d * 82), ey = Y(16), coat = d > 0 ? k : 0; g.save(); g.beginPath(); g.roundRect(ex - 68 * z, ey - 50 * z, 136 * z, 100 * z, 34 * z); g.clip(); g.fillStyle = 'rgba(225,240,250,.22)'; g.fillRect(ex - 80 * z, ey - 60 * z, 160 * z, 120 * z);
      g.fillStyle = `rgba(236,245,252,${.45 * (1 - coat)})`; g.fillRect(ex - 80 * z, ey - 60 * z, 160 * z, 120 * z); windowIn(g, ex - 20 * z, ey - 2 * z, 112 * z, 78 * z, .9 * (1 - coat), '#fafdff'); if (coat) windowIn(g, ex - 20 * z, ey - 2 * z, 112 * z, 78 * z, .28 * coat, TINT); g.restore();
      g.beginPath(); g.roundRect(ex - 68 * z, ey - 50 * z, 136 * z, 100 * z, 34 * z); g.strokeStyle = '#2b3440'; g.lineWidth = max(2.4, 8 * z); g.stroke();
    }
    pen.line(g, [[X(-16), Y(4)], [X(0), Y(-3)], [X(16), Y(4)]], '#2b3440', max(2.4, 8 * z)); pen.line(g, [[X(-150), Y(0)], [X(-182), Y(6)]], '#2b3440', max(2.4, 8 * z)); pen.line(g, [[X(150), Y(0)], [X(182), Y(6)]], '#2b3440', max(2.4, 8 * z));
    if (ui.ask) { pen.chip(g, '맨유리', X(-82), Y(92), small ? 13 : 17, {c: GLASS, W: w}); pen.chip(g, '맨유리', X(82), Y(92), small ? 13 : 17, {c: GLASS, W: w}); }
    else { pen.chip(g, small ? '맨유리 4.3%' : '맨유리: 4.3% 되돌아옴', X(small ? -110 : -118), Y(small ? 100 : 96), small ? 13 : 17, {c: GLASS, W: w}); pen.chip(g, small ? '막 입힘 1.3%' : '막 입힘: 1.3% 되돌아옴', X(small ? 110 : 118), Y(small ? 100 : 96), small ? 13 : 17, {c: FILM, W: w}); }
    veil(g, m, h);
  };
  /* 자른 모습: 공기, 막, 유리. 두께와 파장은 같은 자로 그린다 */
  const sect = (g, m, B, s, o = {}) => {
    const {small} = m, {x, y, w, h} = B, yA = y + h * .35, kv = h * .37 / 300, T = s.t * kv, yG = yA + T, px = small ? 13 : 15, c = css(hue(s.lam)), dx = T * .62, P1 = x + w * (small ? .4 : .42), up = yA - y - (small ? 5 : 12), lean = up * .5, lw = small ? 2 : 3.6;
    card(g, x, y, w, h, small ? 8 : 12, '#f4f8fb'); g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? 8 : 12); g.clip();
    pen.fade(g, x, yG, w, y + h - yG + 2, '#b9d6ec', '#d6e8f5'); if (T) { g.fillStyle = '#dccff5'; g.fillRect(x, yA, w, T); pen.line(g, [[x, yA], [x + w, yA]], FILM, small ? 1.6 : 2.6); } pen.line(g, [[x, yG], [x + w, yG]], '#4f8cc4', small ? 1.6 : 2.6);
    /* 왼쪽: 위에서 내려오는 물결. 막과 유리 속에서는 파장이 짧아진다 */
    if (o.wave !== 0) {
      const wx = x + (small ? 14 : 42), a = small ? 7 : 17, P = []; let ph = still ? 0 : -m.t * 3.2;
      for (let q = yA; q > y; q -= 2) ph -= TAU * 2 / kv / s.lam; let f = ph;
      for (let q = y; q <= y + h; q += 2) { P.push([wx + a * sin(f), q]); f += TAU * 2 / kv / s.lam * (q < yA ? 1 : q < yG ? M.NF : M.NG); }
      pen.line(g, P, c, small ? 1.8 : 3);
    }
    /* 들어온 빛과 되돌아온 두 빛 */
    ray(g, [[P1 - lean, yA - up], [P1, yA]], m, c, {w: lw * 1.4});
    const e2 = P1 + 2 * dx;
    if (T) { ray(g, [[P1, yA], [P1 + dx, yG]], m, c, {w: lw * 1.2, run: 0}); ray(g, [[P1 + dx, yG], [P1 + dx + (y + h - yG) * .3, y + h - (small ? 4 : 10)]], m, c, {w: lw * 1.3}); ray(g, [[P1, yA], [P1 + lean, yA - up]], m, UP, {w: lw}); ray(g, [[P1 + dx, yG], [e2, yA], [e2 + lean, yA - up]], m, DOWN, {w: lw * .8}); }
    else { ray(g, [[P1, yA], [P1 + (y + h - yA) * .3, y + h - (small ? 4 : 10)]], m, c, {w: lw * 1.3}); ray(g, [[P1, yA], [P1 + lean, yA - up]], m, UP, {w: lw}); }
    g.restore();
    const R = x + w - (small ? 7 : 14); pen.text(g, '공기', R, yA - (small ? 10 : 15), px, {al: 'right', halo: 0, c: C.soft, w: 600}); if (T > (small ? 13 : 17)) pen.text(g, '막', R, yA + T / 2, px, {al: 'right', halo: 0, c: FILM, w: 600}); pen.text(g, '유리', R, y + h - (small ? 11 : 17), px, {al: 'right', halo: 0, c: GLASS, w: 600});
    if (T && o.t !== 0) { const q = R - (small ? 24 : 40); pen.span(g, q, yA, q, yG, FILM, small ? 2 : 3, small ? 3 : 5); pen.chip(g, `${num(s.t)} nm`, q - (small ? 6 : 10), max(yA + T / 2, yA + (small ? 9 : 14)), px, {al: 'right', c: FILM, W: w + x}); }
    /* 막 속 파장을 넷으로 나눈 자 */
    if (o.quart) { const q = x + (small ? 30 : 84), L = inside(s.lam) * kv, tw = small ? 5 : 9; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : FILM; g.fillRect(q - tw / 2, yA + L * i / 4, tw, L / 4); } g.strokeStyle = FILM; g.lineWidth = 1.4; g.strokeRect(q - tw / 2, yA, tw, L); pen.chip(g, small ? `막 속 파장 ${num(inside(s.lam))} nm` : `막 속 파장 약 ${num(inside(s.lam))} nm`, q + (small ? 6 : 12), min(yA + L * .86, y + h - (small ? 11 : 18)), px, {al: 'left', c: FILM, W: w + x}); }
    return {yA, yG, kv, P1, e2, lean, up};
  };
  const both = (g, w, h, m) => {
    const {small, A, s, ui} = m, x0 = A.x0 + (small ? 6 : 14), xr = w - (small ? 6 : 26), cw = small ? 146 : 270, top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), late = M.late(s.t, s.lam), k = cos(TAU * late);
    room(g, w, h, m); sect(g, m, {x: x0, y: top, w: xr - x0 - cw - (small ? 6 : 18), h: H}, s, {quart: ui.quart});
    twoWaves(g, m, xr - cw, top, cw, H, {foot: `막을 다녀온 길 ${num(2 * s.t)} nm`, a: 1, b: s.t ? abs(M.r2 / M.r1) : 0, d: late, amp: .22, ta: small ? '막에서' : '막의 앞면에서', tb: small ? '유리에서' : '유리의 앞면에서', c: SUM, v: !s.t ? '' : k > .97 ? (small ? '커짐' : '서로 키움') : k < -.97 ? (small ? '작아짐' : '서로 지움') : '', vc: k > 0 ? C.red : FILM});
    veil(g, m, h);
  };
  /* 물결의 높이를 빼고, 제곱해서 밝기를 얻는다 */
  const remain = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 14), xr = w - (small ? 6 : 26), W = xr - x0, top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), px = small ? 13 : 16, u = min((H - (small ? 58 : 110)) / .206, W * .29 / .206), yb = top + H - (small ? 28 : 54), k = still ? 1 : ease((m.t - .8) / 1.2), a = .16, b = .048;
    room(g, w, h, m); card(g, x0, top, W * .47, H, small ? 8 : 12); card(g, x0 + W * .5, top, W * .5, H, small ? 8 : 12);
    pen.text(g, small ? '물결의 높이' : '되돌아온 물결의 높이', x0 + W * .235, top + (small ? 12 : 20), px, {halo: 0, c: C.soft, w: 600}); pen.text(g, small ? '밝기 = 높이²' : '밝기는 높이의 제곱', x0 + W * .75, top + (small ? 12 : 20), px, {halo: 0, c: C.soft, w: 600});
    const X = i => x0 + W * .47 * (.2 + i * .3), bw = small ? 15 : 34; pen.line(g, [[x0 + 8, yb], [x0 + W * .47 - 8, yb]], C.line, 1.6);
    const bar = (i, lo, v, c, t, n) => { g.fillStyle = c; g.fillRect(X(i) - bw / 2, yb - (lo + v) * u, bw, v * u); pen.text(g, t, X(i), yb - (lo + v) * u - (small ? 9 : 14), px, {halo: 0, c: c === SUM ? SUM : c === DOWN ? DOWNT : c, w: 600}); pen.text(g, n, X(i), yb + (small ? 13 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); };
    bar(0, 0, a, UP, '0.160', small ? '막' : '막에서'); bar(1, (a - b) * k, b, DOWN, '0.048', small ? '유리' : '유리에서'); if (k > .95) bar(2, 0, a - b, SUM, '0.112', small ? '남음' : '남은 높이');
    pen.line(g, [[X(0), yb - a * u], [X(1) + bw / 2, yb - a * u]], 'rgba(31,138,122,.6)', 1.4, [4, 4]); pen.line(g, [[X(1) - bw / 2, yb - (a - b) * u], [X(2) + bw / 2, yb - (a - b) * u]], 'rgba(180,90,30,.6)', 1.4, [4, 4]);
    const sq = (cx, v, c, t, n, al) => { g.save(); g.globalAlpha = al; pen.box(g, cx - v * u / 2, yb - v * u, v * u, v * u, 3, c); g.restore(); pen.text(g, t, cx, yb - v * u / 2, small ? 14 : 22, {halo: 0, c: '#fff', w: 600}); pen.text(g, n, cx, yb + (small ? 13 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); };
    const sx = x0 + W * .5; sq(sx + W * .5 * .32, .206, '#5d93c2', '4.3%', '맨유리', 1); if (k > .95) sq(sx + W * .5 * .78, a - b, SUM, '1.3%', '막 입힘', 1);
    veil(g, m, h);
  };
  /* 렌즈 앞쪽과 색마다의 반사 */
  const purple = (g, w, h, m) => {
    const {small, A, s} = m, x0 = A.x0 + (small ? 4 : 14), xr = w - (small ? 6 : 26), W = xr - x0, top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), R = min(H * .47, W * (small ? .19 : .21)), x = x0 + R + (small ? 2 : 8), y = top + H / 2, px = small ? 13 : 15;
    room(g, w, h, m, '#e3e8f0', '#f6f5f1');
    g.save(); g.shadowColor = 'rgba(20,28,40,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 6; pen.dot(g, x, y, R, '#262c35'); g.restore();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; pen.line(g, [[x + cos(a) * R * .93, y + sin(a) * R * .93], [x + cos(a) * R * .99, y + sin(a) * R * .99]], '#454e5b', small ? 1 : 2); }
    ringL(g, x, y, R * .87, '#6b7686', small ? 1.4 : 2.4); ringL(g, x, y, R * .8, '#11151b', R * .1);
    const q = g.createRadialGradient(x - R * .2, y - R * .2, R * .05, x, y, R * .75); q.addColorStop(0, '#3a2b52'); q.addColorStop(.6, '#1b1a2c'); q.addColorStop(1, '#0b0d14'); pen.dot(g, x, y, R * .75, q); ringL(g, x, y, R * .52, 'rgba(150,120,200,.35)', small ? 1 : 2); pen.dot(g, x, y, R * .24, '#05060a');
    const sway = still ? 0 : sin(m.t * .7) * R * .05; g.save(); g.beginPath(); g.arc(x, y, R * .75, 0, 7); g.clip();
    windowIn(g, x - R * .3 + sway, y - R * .3, R * .42, R * .36, .85, '#c18bef'); windowIn(g, x + R * .32 - sway, y + R * .34, R * .2, R * .17, .6, '#a97bff'); oval(g, x + R * .1, y - R * .56, R * .4, R * .07, 'rgba(214,160,245,.4)', .2); g.restore();
    /* 그래프 */
    const gx = x + R + (small ? 40 : 84), gr = xr - (small ? 4 : 16), gt = top + (small ? 26 : 48), gb = top + H - (small ? 36 : 62), X = l => gx + (l - 400) / 300 * (gr - gx), Y = v => gb - v / .055 * (gb - gt), P = []; card(g, gx - (small ? 34 : 62), top, xr - gx + (small ? 34 : 62), H, small ? 8 : 12);
    pen.text(g, small ? '되돌아온 빛(%)' : '색마다 되돌아온 빛', gx - (small ? 27 : 46), top + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: C.soft});
    for (let i = 0; i < 60; i++) { g.fillStyle = css(hue(400 + i * 5 + 2)); g.fillRect(X(400 + i * 5), gb + 2, (gr - gx) / 60 + 1, small ? 9 : 15); }
    for (let l = 400; l <= 700; l += 4) P.push([X(l), Y(M.reflect(s.t, l))]);
    for (let i = 0; i < P.length - 1; i++) pen.area(g, [P[i], P[i + 1], [P[i + 1][0], gb], [P[i][0], gb]], css(hue(400 + i * 4), .3));
    for (const v of [0, .02, .04]) { pen.line(g, [[gx, Y(v)], [gr, Y(v)]], '#e1e7ec', 1.2); pen.text(g, small ? `${v * 100}` : `${v * 100}%`, gx - (small ? 7 : 9), Y(v), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[gx, Y(M.bare())], [gr, Y(M.bare())]], GLASS, small ? 1.6 : 2.4, [6, 5]); pen.text(g, '맨유리', gr, Y(M.bare()) - (small ? 9 : 13), px, {al: 'right', halo: 0, c: GLASS, w: 600}); pen.line(g, P, FILM, small ? 2.4 : 4);
    pen.dot(g, X(550), Y(M.reflect(s.t, 550)), small ? 4 : 7, '#fff'); pen.dot(g, X(550), Y(M.reflect(s.t, 550)), small ? 2.6 : 5, css(hue(550))); if (!small) pen.text(g, '초록이 가장 적어요', X(550), Y(M.reflect(s.t, 550)) - 22, 15, {c: deep(550), w: 600});
    for (const l of small ? [400, 550, 700] : [400, 500, 600, 700]) pen.text(g, small || l < 700 ? `${l}` : '700 nm', X(l), gb + (small ? 21 : 32), small ? 13 : 14, {halo: 0, c: C.soft, al: l === 700 ? 'right' : small && l === 400 ? 'left' : 'center'});
    veil(g, m, h);
  };
  /* 렌즈 10장짜리 카메라 렌즈통 */
  const SHAPE = [[.95, 1], [.9, -1], [.82, 1], [.7, 1], [.66, -1], [.66, 1], [.72, 1], [.78, -1], [.82, 1], [.8, 1]];
  const barrels = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 16), xr = w - (small ? 6 : 28), W = xr - x0, top = A.y0 + (small ? 2 : 6), H = h - top - (small ? 6 : 18), rh = H / 2, px = small ? 13 : 16, c = '#ffb52e'; room(g, w, h, m);
    [['맨유리', M.bare(), GLASS], ['막을 입힌 유리', M.reflect(100, 550), FILM]].forEach(([t, R, col], row) => {
      const y = top + rh * row + rh * .57, hh = rh * .33, bx = x0 + W * (small ? .06 : .1), ex = x0 + W * (small ? .74 : .77), n = 10, dw = (ex - bx) / n, k = i => M.pass(R, i);
      pen.text(g, t, x0, top + rh * row + (small ? 9 : 16), px, {al: 'left', halo: 0, c: col, w: 600});
      g.save(); g.shadowColor = 'rgba(30,40,60,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 3; pen.box(g, bx, y - hh - (small ? 5 : 10), ex - bx, hh * 2 + (small ? 10 : 20), small ? 4 : 8, '#39424e'); g.restore(); pen.box(g, bx + 1, y - hh, ex - bx - 2, hh * 2, 0, '#12161d'); pen.box(g, bx + dw * 1.2, y - hh - (small ? 8 : 16), dw * 2.4, small ? 4 : 7, 2, '#5a6675');
      /* 빛줄기: 굵기가 남은 빛 */
      const th = hh * .62, U = [[x0, y - th]], D = [[x0, y + th]]; for (let i = 0; i <= 2 * n; i++) { const xx = bx + (i / 2 + .25) * dw, a = th * k(min(i, 20)), b = th * k(min(i + 1, 20)); if (i < 2 * n) { U.push([xx, y - a], [xx, y - b]); D.push([xx, y + a], [xx, y + b]); } } const en = th * k(20), xe = xr - (small ? 54 : 110); U.push([xe, y - en]); D.push([xe, y + en]);
      pen.area(g, [...U, ...D.reverse()], c); if (!still) for (let q = m.t * 90 % 34; q < xe - x0; q += 34) pen.dot(g, x0 + q, y, small ? 1.4 : 2.4, 'rgba(255,255,255,.95)');
      SHAPE.forEach(([s, d], i) => { const cx = bx + (i + .5) * dw, r = hh * s, a = dw * .25; g.beginPath(); g.moveTo(cx - a, y - r); g.quadraticCurveTo(cx - a - d * dw * .16, y, cx - a, y + r); g.lineTo(cx + a, y + r); g.quadraticCurveTo(cx + a + d * dw * .16, y, cx + a, y - r); g.closePath(); g.fillStyle = 'rgba(185,220,245,.4)'; g.fill(); g.strokeStyle = row ? '#b99bf0' : '#9cc6e8'; g.lineWidth = small ? 1 : 2; g.stroke(); });
      /* 새어 나온 빛 */
      for (let i = 4; i < 20; i += small ? 4 : 2) { const lost = (k(i) - k(i + 1)) * 18, xx = bx + (i / 2 + .25) * dw, a = y - hh - (small ? 9 : 18); if (lost > .15) { g.globalAlpha = .9; pen.arrow(g, xx, a, xx - (small ? 5 : 10), a - (small ? 4 : 5) - lost * (small ? 9 : 22), c, small ? 1.4 : 2.4); g.globalAlpha = 1; } }
      pen.text(g, pct(k(20), 0), xr, y, small ? 20 : 34, {al: 'right', halo: 0, c: col, w: 700}); if (!small) pen.text(g, '남은 빛', xr, y + 30, 15, {al: 'right', halo: 0, c: C.soft});
    });
    veil(g, m, h);
  };
  /* 바꿔 보기: 자른 모습과 렌즈에 비친 전등 */
  const trial = (g, w, h, m) => {
    const {small, A, s, ui} = m, x0 = A.x0 + (small ? 6 : 14), xr = w - (small ? 6 : 26), cw = (xr - x0) * (small ? .36 : .37), top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), R = min(cw * .47, H * (small ? .36 : .37)), x = xr - cw / 2, y = top + H * .47, p = M.reflect(s.t, s.lam), k = p / M.bare(), px = small ? 13 : 16;
    room(g, w, h, m); sect(g, m, {x: x0, y: top, w: xr - x0 - cw - (small ? 6 : 18), h: H}, s, {quart: ui.quart});
    g.save(); g.shadowColor = 'rgba(20,28,40,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5; pen.dot(g, x, y, R, '#2b3440'); g.restore(); const q = g.createRadialGradient(x - R * .2, y - R * .3, R * .1, x, y, R * .9); q.addColorStop(0, '#2c3a4c'); q.addColorStop(1, '#0f151d'); pen.dot(g, x, y, R * .9, q);
    if (!ui.hush) { g.save(); g.beginPath(); g.arc(x, y, R * .9, 0, 7); g.clip(); const c = hue(s.lam); g.save(); g.globalCompositeOperation = 'lighter'; const e = g.createRadialGradient(x - R * .15, y - R * .2, 0, x - R * .15, y - R * .2, R * .95); e.addColorStop(0, css(c, .55 * k)); e.addColorStop(1, css(c, 0)); g.fillStyle = e; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore(); windowIn(g, x - R * .12, y - R * .12, R * .95, R * .8, clamp(k * .95, .08, 1), css(c.map(v => mix(v, 255, .35)))); g.restore(); }
    pen.text(g, small ? '비친 창문' : '렌즈에 비친 창문', x, top + (small ? 9 : 14), px, {halo: 0, c: C.soft, w: 600});
    if (ui.hush) pen.text(g, '?', x, y, R * .8, {halo: 0, c: '#fff', w: 600}); else pen.chip(g, small ? `${pct(p)} 반사` : `들어온 빛의 ${pct(p)}`, x, y + R + (small ? 17 : 30), small ? 13 : 18, {c: SUM, W: w});
    veil(g, m, h);
  };
  /* 반사가 줄면 통과가 는다 */
  const energy = (g, w, h, m) => {
    const {small, A, ui} = m, x0 = A.x0 + (small ? 6 : 14), xr = w - (small ? 6 : 26), W = xr - x0, top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), px = small ? 13 : 16, c = '#ffb52e'; room(g, w, h, m);
    [['맨유리', M.bare(), 0], ['막을 입힌 유리', M.reflect(100, 550), 1]].forEach(([t, R, i]) => {
      const cw = W * (small ? .49 : .48), x = x0 + i * (W - cw), gx = x + cw * .44, gw = cw * .13, y = top + H * .5, th = H * .17, hide = i && ui.hush; card(g, x, top, cw, H, small ? 8 : 12, '#f7f9fc'); pen.text(g, t, x + cw / 2, top + (small ? 12 : 21), px, {halo: 0, c: i ? FILM : GLASS, w: 600});
      pen.box(g, x + (small ? 5 : 14), y - th / 2, gx - x - (small ? 5 : 14), th, 0, c); pen.fade(g, gx, top + H * .2, gw, H * .66, '#b9d6ec', '#d6e8f5'); pen.line(g, [[gx, top + H * .2], [gx, top + H * .86]], i ? FILM : '#4f8cc4', i ? (small ? 4 : 8) : small ? 1.6 : 2.6); g.save(); g.globalAlpha = .75; pen.box(g, gx, y - th / 2 * (1 - R), gw, th * (1 - R), 0, c); g.restore();
      const x2 = x + cw - (small ? 8 : 20), t2 = th * (1 - R) / 2; if (hide) pen.text(g, '?', (gx + gw + x2) / 2, y, small ? 26 : 46, {halo: 0, c: FILM, w: 700}); else { pen.area(g, [[gx + gw, y - t2], [x2 - th * .5, y - t2], [x2 - th * .5, y - t2 * 1.6], [x2, y], [x2 - th * .5, y + t2 * 1.6], [x2 - th * .5, y + t2], [gx + gw, y + t2]], c); pen.text(g, small ? pct(1 - R) : `통과 ${pct(1 - R)}`, (gx + gw + x2) / 2, y + th * (small ? 1.15 : 1.1), px, {halo: 0, c: SUM, w: 600}); }
      const lw = max(small ? 1.4 : 2.4, th * R * 1.6), y1 = y - th * .5; pen.arrow(g, gx - 2, y1 - (small ? 3 : 8), x + cw * .16, y1 - H * .16, c, lw); pen.text(g, small ? pct(R) : `반사 ${pct(R)}`, x + cw * (small ? .22 : .24), y1 - H * .16 - (small ? 11 : 18), px, {halo: 0, c: SUM, w: 600});
      if (!still) for (let q = m.t * 70 % 30; q < gx - x - (small ? 8 : 18); q += 30) pen.dot(g, x + (small ? 6 : 16) + q, y, small ? 1.4 : 2.6, '#fff');
    });
    veil(g, m, h);
  };

  const good = ({s}) => M.reflect(s.t, s.lam) < .0128;
  const coat = {
    k: '코팅', nick: '무반사 코팅',
    s: {t: 100, lam: 550}, b: {t: 100, lam: 550}, act: 't', cols: '1.1fr 1.1fr 1.25fr',
    n: {
      t: {i: 1, at: [0, 0], n: '막의 두께', u: 'nm', min: 0, max: 300, step: 5, x0: 0, c: FILM},
      lam: {i: 1, at: [0, 1], n: s => (s ? called(s.lam) + '의 파장' : '빛의 파장'), u: 'nm', min: 450, max: 700, step: 10, x0: 450, c: '#2f7a4c', col: s => deep(s.lam)},
      d: {at: [1, .5], n: '뒤의 빛이 늦은 정도', u: '파장', d: 2, c: DOWN, f: s => M.late(s.t, s.lam), fmt: v => trim(v, 2), lo: () => 0, e: s => `2 × 1.38 × ${tint(FILM, num(s.t))} ÷ ${lamT(s)}`, tag: () => ''},
      p: {at: [2, .5], n: '되돌아온 빛', u: '%', d: 1, c: C.plum, f: s => M.reflect(s.t, s.lam) * 100, fmt: v => num(v, 1), lo: () => 0, hi: () => 5, e: () => '맨유리는 4.3%', tag: () => ''},
    },
    l: [['t', 'd', '막을 갔다 와요'], ['lam', 'd'], ['d', 'p', '반 파장이면 서로 지워요']],
    steps: [
      {
        k: '예상', h: '안경 렌즈에 얇은 막을 입히면<br>비치는 빛은 어떻게 될까요?', p: '안경을 쓰고 사진을 찍으면 창문이 비쳐서 눈이 잘 안 보일 때가 있어요. 유리 위에 투명한 막을 한 겹 입혀 볼게요.',
        s: {t: 100, lam: 550}, show: [], fix: 1, ui: {face: 1, ask: 1}, ask: ['더 많이 비친다', '훨씬 덜 비친다', '그대로다'],
        a: {h: '비치는 빛이<br>3분의 1쯤으로 줄어요', show: [], ui: {face: 1}, p: ['빛을 되돌려 보낼 면이 하나 더 생기니 그럴 것 같지요. 그런데 유리 면마다 4.3%\u2060이던 반사가 1.3%\u2060로 줄어요.', '맞아요. 맨유리는 면마다 빛의 4.3%\u2060를 되돌려 보내요. 막을 입히면 1.3%\u2060로 줄어서 눈이 잘 보여요.', '투명한 막이라 그럴 것 같지요. 그런데 유리 면마다 4.3%\u2060이던 반사가 1.3%\u2060로 줄어요.']},
        go: '왜 줄까요?',
      },
      {
        k: '두 빛', h: '되돌아오는 빛이<br>둘로 늘어요', p: '하나는 막의 앞면에서, 하나는 유리의 앞면에서 되돌아와요. 둘 다 굴절률이 더 큰 쪽에 부딪혀서 똑같이 뒤집혀요. 그래서 막을 다녀온 길만 따지면 돼요. 두께가 200 nm면 딱 한 파장 늦어서 서로 키워 줘요.',
        s: {t: 200, lam: 550}, b: {t: 200, lam: 550}, show: ['d'], lit: ['t', 'lam', 'd'], fix: 1, ui: {both: 1},
      },
      {
        k: '두께', h: '두 빛이 서로 지우는<br>두께를 찾아보세요', p: '막 속에서는 빛의 파장이 550 ÷ 1.38 = 약 399 nm로 짧아져요. 막의 두께를 바꾸면서 되돌아온 빛이 가장 적은 곳을 찾아보세요.',
        s: {t: 200, lam: 550}, b: {t: 200, lam: 550}, fix: ['lam'], ui: {both: 1, quart: 1}, need: m => !m.tw && !m.hold && good(m),
        a: {h: ({s}) => (s.t < 200 ? '막 속 파장의<br>4분의 1일 때예요' : '막 속 파장의<br>4분의 3일 때예요'), ui: {both: 1, quart: 1}, p: ({s}) => (s.t < 200 ? '두께가 약 100 nm면 다녀오는 길은 200 nm예요. 막 속 파장의 절반만큼 늦어서 마루와 골이 만나요. <b>t = λ/4n</b>' : '다녀오는 길이 막 속 파장의 1.5배라서 마루와 골이 만나요. 가장 얇은 두께는 4분의 1인 약 100 nm예요. <b>t = λ/4n</b>')},
      },
      {
        k: '남는 빛', h: '다 지워지지는 않고<br>1.3%\u2060가 남아요', p: '두 물결의 높이가 달라서예요. 들어온 물결의 높이를 1이라고 하면 앞의 것은 0.160, 뒤의 것은 0.048이에요. 빼면 0.112예요. 밝기는 높이의 제곱이니 0.112² = 0.0125, 약 1.3%\u2060예요.',
        s: {t: 100, lam: 550}, lit: ['p'], fix: 1, ui: {rem: 1},
      },
      {
        k: '자줏빛', h: '카메라 렌즈가<br>자줏빛을 띠는 까닭이에요', p: '막의 두께는 눈이 가장 밝게 느끼는 초록빛 둘레에 맞춰요. 파랑과 빨강은 파장이 달라서 덜 지워져요. 조금 더 되돌아온 두 색이 섞여 자줏빛으로 보여요. 그림에서는 색을 진하게 그렸어요.',
        s: {t: 100, lam: 550}, lit: ['lam', 'p'], fix: 1, ui: {pur: 1},
      },
      {
        k: '통과', h: '반사가 준 만큼<br>더 많이 지나가요', p: '카메라 렌즈통에 렌즈가 10장 있으면 유리 면은 20개예요. 맨유리는 0.957을 스무 번 곱해서 42%\u2060만 남아요. 막을 입히면 0.9874를 스무 번 곱해서 78%\u2060가 남아요. 사진이 훨씬 밝아져요.',
        s: {t: 100, lam: 550}, lit: ['p'], fix: 1, ui: {bar: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `지금은 들어온 빛의<br>${pct(M.reflect(s.t, s.lam))}가 되돌아와요`, p: '막이 두꺼워지면 반사가 줄었다 늘었다 해요. 빛의 파장이 길면 가장 알맞은 막도 두꺼워져요. 두께가 0이면 맨유리예요. <b>t = λ/4n</b>',
        s: {t: 150, lam: 550}, b: {t: 100, lam: 550}, ui: {try: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '파장이 690 nm인 빨간빛을<br>지우려면 막은 몇 nm일까요?', p: '막의 굴절률은 1.38이에요. 가장 얇은 막의 두께를 구해 보세요.',
            s: {t: 60, lam: 690}, b: {t: 60, lam: 690}, show: [], keep: 1, fix: 1, ui: {try: 1, hush: 1}, after: {hush: 0, quart: 1}, then: m => m.to({t: 125}, 900), ask: ['125 nm', '173 nm', '250 nm'], ok: 0,
            yes: '맞았어요. 125 nm예요', yp: '막 속 파장은 690 ÷ 1.38 = 500 nm예요. 그 4분의 1인 125 nm를 갔다 오면 250 nm, 딱 반 파장 늦어요.',
            why: ['', '690을 바로 4로 나눈 값이에요. 막 속에서 파장이 얼마로 짧아지는지 먼저 구해 보세요.', '막을 갔다 오는 길 전체가 250 nm여야 해요. 두께는 그 절반이에요.'],
          },
          {
            h: '파장이 450 nm인 파란빛의<br>반사를 가장 줄여 보세요', p: '한 가지 색만 쓰는 파란빛 장치에 넣을 렌즈예요. 막의 두께를 정해 보세요.',
            s: {t: 150, lam: 450}, b: {t: 150, lam: 450}, show: [], keep: 1, fix: ['lam'], ui: {try: 1, hush: 1}, btn: '확인하기', after: {hush: 0},
            ok: m => M.reflect(m.s.t, m.s.lam) < .013, yes: ({s}) => `맞았어요. ${num(s.t)} nm면 돼요`, yp: ({s}) => (s.t < 160 ? '막 속 파장은 450 ÷ 1.38 = 약 326 nm예요. 그 4분의 1은 약 82 nm라서 80 nm쯤이면 반사가 가장 적어요. 초록빛에 맞춘 막보다 얇아요.' : '막 속 파장 약 326 nm의 4분의 3이에요. 한 파장 반 늦으니 이때도 서로 지워요. 가장 얇은 막은 4분의 1인 약 82 nm예요.'),
            no: ({s}) => `이 두께에서는 뒤의 빛이 ${trim(M.late(s.t, s.lam), 2)}파장 늦어요. 반 파장 늦게 해 보세요.`,
          },
          {
            h: '막이 반사를 줄이면<br>그 빛은 어디로 갈까요?', p: '두 빛이 서로 지워서 되돌아오는 빛이 줄었어요. 들어온 빛의 양은 그대로예요.',
            s: {t: 100, lam: 550}, b: {t: 100, lam: 550}, show: [], keep: 1, fix: 1, ui: {en: 1, hush: 1}, after: {hush: 0}, ask: ['유리를 더 많이 통과한다', '서로 지워져 아주 없어진다', '막에 흡수되어 열이 된다'], ok: 0,
            yes: '맞았어요. 더 많이 통과해요', yp: '빛의 에너지는 없어지지 않아요. 반사가 4.3%\u2060에서 1.3%\u2060로 줄면 통과하는 빛이 95.7%\u2060에서 98.7%\u2060로 늘어요.',
            why: ['', '서로 지우는 것은 되돌아오는 쪽뿐이에요. 에너지가 그냥 없어질 수 있을까요?', '이 막은 투명해서 빛을 거의 흡수하지 않아요. 남은 길은 어느 쪽일까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      return (ui.face ? face : ui.both ? both : ui.rem ? remain : ui.pur ? purple : ui.bar ? barrels : ui.en ? energy : trial)(g, w, h, m);
    },
  };

  Flow.add('G3-03', {parts: [newton, coat]});
})();
