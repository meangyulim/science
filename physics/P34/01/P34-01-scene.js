/* P34-01 에너지 준위와 선 스펙트럼: 수소의 빛을 나눠 보고 전자의 계단을 알아내기, 선으로 원소 알아내기.
   스펙트럼 띠의 가로는 파장(nm). 계단의 높이는 준위에 비례하되 첫째 계단은 한참 아래라서 줄여 그린다. 계산은 P34-01-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light} = Flow, M = window.P34_01;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2, log} = Math;
  const UP = '#6350b4', DOWN = '#7b5a2e', ELEC = C.blue, INKBAND = '#14181f';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const col = L => (L > 0 ? light.dark(M.photon(L)) : C.mute), glowc = L => light.rgb(M.photon(clamp(L, 398, 745))).map(v => round(mix(v, 255, .12)));

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f4f0fb', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h); }
  };
  /* 파장 → 가로 자리. far 가 1 이면 눈에 안 보이는 빛까지(로그 눈금) */
  const place = (x0, x1, far = 0) => L => mix(x0 + (x1 - x0) * (L - 385) / (725 - 385), x0 + (x1 - x0) * log(clamp(L, 60, 4000) / 85) / log(2600 / 85), far);
  /* 스펙트럼 띠. o.cont 이어진 무지개(0~1), o.lines [[파장, 밝기]], o.dark [[파장]] */
  const band = (g, X, x0, x1, y, h, o, small) => {
    g.save();
    g.beginPath(); g.roundRect(x0, y, x1 - x0, h, small ? 4 : 7); g.fillStyle = INKBAND; g.fill(); g.clip();
    if (o.cont) {
      const a = X(388), b = X(722), s = g.createLinearGradient(a, 0, b, 0);
      for (let i = 0; i <= 24; i++) { const L = 388 + 334 * i / 24, e = min(1, (L - 380) / 34, (736 - L) / 50); s.addColorStop(i / 24, light.css(light.rgb(M.photon(L)).map(v => round(v * max(0, e) + 20 * (1 - e))), o.cont)); }
      g.fillStyle = s; g.fillRect(a, y, b - a, h);
    }
    for (const [L, a = 1, wide = 1] of o.lines || []) {
      if (a <= .01) continue;
      const x = X(L), c = L < 380 ? [196, 178, 245] : L > 750 ? [214, 150, 140] : glowc(L), w = (small ? 2.4 : 4) * wide, s = g.createLinearGradient(x - w * 3, 0, x + w * 3, 0);
      s.addColorStop(0, light.css(c, 0)); s.addColorStop(.5, light.css(c, .5 * a)); s.addColorStop(1, light.css(c, 0));
      g.fillStyle = s; g.fillRect(x - w * 3, y, w * 6, h);
      g.fillStyle = light.css(c, min(1, .25 + a * .75)); g.fillRect(x - w / 2, y, w, h);
    }
    for (const [L, a = 1] of o.dark || []) { g.fillStyle = `rgba(16,18,24,${a})`; const w = small ? 2 : 3.4; g.fillRect(X(L) - w / 2, y, w, h); }
    g.restore();
  };
  const axis = (g, X, y, m, far = 0) => {
    const {small} = m, px = small ? 13 : 14;
    if (far < .5) for (const L of [400, 500, 600, 700]) { pen.line(g, [[X(L), y - (small ? 8 : 11)], [X(L), y - (small ? 5 : 7)]], '#9aa3b4', 1.4); pen.text(g, L === 700 ? '700 nm' : `${L}`, X(L), y + (small ? 3 : 4), px, {halo: 0, c: C.soft}); }
    else for (const L of small ? [100, 400, 700, 2000] : [100, 200, 400, 700, 1000, 2000]) { pen.line(g, [[X(L), y - (small ? 8 : 11)], [X(L), y - (small ? 5 : 7)]], '#9aa3b4', 1.4); pen.text(g, L === 2000 ? '2000 nm' : `${L}`, L === 2000 ? X(L) - (small ? 8 : 0) : X(L), y + (small ? 3 : 4), px, {halo: 0, c: C.soft}); }
  };

  /* 기체 방전관: (x, 바닥 y), z 는 크기. c 는 빛의 색, 0 이면 꺼짐 */
  const GLOW = {H: [226, 104, 190], He: [255, 176, 122], Na: [255, 186, 40], Ne: [255, 84, 44]};
  const tube = (g, x, yb, z, c, t = 0) => {
    const k = still ? 1 : .93 + .07 * sin(t * 23) * sin(t * 7.1), H = 118 * z;
    if (c) { const s = g.createRadialGradient(x, yb - H * .56, 2, x, yb - H * .56, 58 * z); s.addColorStop(0, light.css(c, .42 * k)); s.addColorStop(1, light.css(c, 0)); g.fillStyle = s; g.fillRect(x - 60 * z, yb - H * 1.1, 120 * z, H * 1.1); }
    pen.box(g, x - 24 * z, yb - 13 * z, 48 * z, 13 * z, 3 * z, '#4a5562');
    pen.box(g, x - 15 * z, yb - 17 * z, 30 * z, 5 * z, 2 * z, '#6a7784');
    pen.line(g, [[x + 21 * z, yb - 12 * z], [x + 21 * z, yb - H - 2 * z], [x, yb - H - 2 * z]], '#6a7784', 3.2 * z);
    g.beginPath();
    g.moveTo(x - 9 * z, yb - 24 * z); g.lineTo(x - 9 * z, yb - 40 * z); g.quadraticCurveTo(x - 9 * z, yb - 46 * z, x - 4 * z, yb - 49 * z); g.lineTo(x - 4 * z, yb - 86 * z); g.quadraticCurveTo(x - 9 * z, yb - 89 * z, x - 9 * z, yb - 95 * z); g.lineTo(x - 9 * z, yb - 110 * z);
    g.lineTo(x + 9 * z, yb - 110 * z); g.lineTo(x + 9 * z, yb - 95 * z); g.quadraticCurveTo(x + 9 * z, yb - 89 * z, x + 4 * z, yb - 86 * z); g.lineTo(x + 4 * z, yb - 49 * z); g.quadraticCurveTo(x + 9 * z, yb - 46 * z, x + 9 * z, yb - 40 * z); g.lineTo(x + 9 * z, yb - 24 * z); g.closePath();
    g.fillStyle = c ? light.css(c.map(v => round(mix(v, 255, .25))), .5 + .3 * k) : 'rgba(205,216,228,.55)'; g.fill();
    g.strokeStyle = 'rgba(120,135,155,.75)'; g.lineWidth = max(1, 1.3 * z); g.setLineDash([]); g.stroke();
    if (c) pen.line(g, [[x, yb - 31 * z], [x, yb - 103 * z]], light.css(c.map(v => round(mix(v, 255, .72))), .95 * k), 4.2 * z);
    pen.box(g, x - 10 * z, yb - 26 * z, 20 * z, 9 * z, 2 * z, '#b9862e');
    pen.box(g, x - 10 * z, yb - 118 * z, 20 * z, 9 * z, 2 * z, '#b9862e');
  };
  /* 백열전구 */
  const bulb = (g, x, y, z) => {
    const s = g.createRadialGradient(x, y, 3, x, y, 60 * z); s.addColorStop(0, 'rgba(255,226,140,.8)'); s.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = s; g.fillRect(x - 60 * z, y - 60 * z, 120 * z, 120 * z);
    pen.dot(g, x, y, 22 * z, 'rgba(255,244,205,.92)');
    pen.area(g, [[x - 12 * z, y + 15 * z], [x + 12 * z, y + 15 * z], [x + 9 * z, y + 30 * z], [x - 9 * z, y + 30 * z]], 'rgba(255,244,205,.92)');
    g.beginPath(); g.arc(x, y, 22 * z, PI * .72, PI * 2.28); g.strokeStyle = '#c9a65a'; g.lineWidth = 1.4 * z; g.stroke();
    pen.line(g, [[x - 5 * z, y + 24 * z], [x - 8 * z, y], [x - 3 * z, y - 6 * z], [x, y], [x + 3 * z, y - 6 * z], [x + 8 * z, y], [x + 5 * z, y + 24 * z]], '#f08a1e', 1.8 * z);
    for (let i = 0; i < 3; i++) pen.box(g, x - 9 * z, y + (29 + i * 5) * z, 18 * z, 4 * z, 1.6 * z, i % 2 ? '#8d99a6' : '#aab4bf');
  };
  const prism = (g, x, y, r) => {
    const P = [[x, y - r], [x + r * .95, y + r * .72], [x - r * .95, y + r * .72]], s = g.createLinearGradient(x - r, y, x + r, y);
    s.addColorStop(0, 'rgba(176,205,236,.75)'); s.addColorStop(.5, 'rgba(228,240,252,.9)'); s.addColorStop(1, 'rgba(168,198,232,.75)');
    pen.area(g, P, s); pen.line(g, [...P, P[0]], '#8fa9c6', max(1.2, r * .045));
  };
  /* 빛 → 틈 → 프리즘 → 아래쪽 띠. fan: 띠로 가는 빛 [[파장, 진하기]] 또는 'all' 또는 0(모름) */
  const optics = (g, m, o) => {
    const {small} = m, {x, px, py, r, xs, y, X} = o, sx = mix(x, px, .52), ex = px + r * .34, ey = py + r * .16;
    const beam = light.css(o.c, .55);
    pen.line(g, [[x, py], [sx, py]], light.css(o.c, .28), small ? 9 : 16);
    pen.line(g, [[sx, py], [px - r * .42, py]], beam, small ? 3 : 5);
    if (o.fan === 'all') for (let i = 0; i < 44; i++) { const L = 395 + 315 * i / 43, a = X(L), b = X(L + 315 / 43) + .5; pen.area(g, [[ex, ey], [a, y], [b, y]], light.css(light.rgb(M.photon(L)), .42)); }
    else if (o.fan) for (const [L, a = 1] of o.fan) pen.line(g, [[ex, ey], [X(L), y]], light.css(light.rgb(M.photon(L)), .3 + .5 * a), small ? 1.8 : 3);
    else { pen.area(g, [[ex, ey], [X(400), y], [X(705), y]], 'rgba(150,150,180,.14)'); for (const L of [400, 705]) pen.line(g, [[ex, ey], [X(L), y]], 'rgba(130,130,165,.55)', 1.6, [5, 5]); }
    prism(g, px, py + r * .06, r);
    /* 가는 틈을 낸 가림판 */
    const H = small ? 17 : 34; for (const q of [-1, 1]) pen.box(g, sx - (small ? 2 : 3.5), q < 0 ? py - H : py + (small ? 2 : 3.5), small ? 4 : 7, H - (small ? 2 : 3.5), 1.5, '#4f5c69');
  };

  /* ── 1. 수소의 빛: 계단 ── */
  const E1 = s => M.drop(s.n, s.k), L1 = s => M.wave(E1(s));
  const FOUR = [3, 4, 5, 6].map(n => M.line(n, 2));
  const geo = m => {
    const {w, h, A, small, ui} = m, two = ui.ramp, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), sx0 = x0 + (two ? (small ? 76 : 110) : 0), sy = A.y0 + (small ? 0 : 8), sh = two ? (small ? 23 : 42) : small ? 34 : 64, sy2 = sy + sh + (small ? 5 : 10);
    const ay = (two ? sy2 : sy) + sh + (small ? 10 : 15), yb = h - (small ? 5 : 14), b1 = small ? 21 : 56, ytop = ay + (small ? 24 : 52), y2 = yb - b1 - (small ? 20 : 42), kE = (y2 - ytop) / 3.05, cw = (x1 - x0) / 6;
    const y = n => (n <= 1 ? yb - b1 : n < 2 ? mix(yb - b1, y2, ease(n - 1)) : y2 - (M.level(n) + 3.4) * kE);
    return {x0, x1, sx0, sy, sh, sy2, ay, yb, b1, y2, kE, cw, y, xn: n => x0 + (n - .5) * cw, r: small ? 6 : 10};
  };
  const slope = (G, n) => { const u = clamp((n - .5) / 6, 0, 1), lo = G.yb - G.b1; return mix(lo, G.y(6), 1 - (1 - u) ** 2.6); };
  const stairs = (g, m, G, on) => {
    const {small} = m, {x0, cw, y, yb} = G;
    if (m.ui.ramp) {
      const P = []; for (let i = 0; i <= 80; i++) { const n = .5 + 6 * i / 80; P.push([x0 + (n - .5) * cw, slope(G, n)]); }
      const s = g.createLinearGradient(0, G.y(6), 0, yb); s.addColorStop(0, '#dcd3f1'); s.addColorStop(1, '#efeaf9');
      pen.area(g, [...P, [x0 + 6 * cw, yb], [x0, yb]], s); pen.line(g, P, '#8d7cc9', small ? 3 : 5);
      return;
    }
    for (let n = 6; n >= 1; n--) {
      const x = x0 + (n - 1) * cw, t = y(n), hot = on && (n === on[0] ? UP : n === on[1] ? DOWN : 0), s = g.createLinearGradient(0, t, 0, yb);
      s.addColorStop(0, n % 2 ? '#dbd2f0' : '#e3dcf4'); s.addColorStop(1, n % 2 ? '#ece6f8' : '#f1edfa');
      g.fillStyle = s; g.fillRect(x, t, cw + .5, yb - t);
      if (n > 1) pen.line(g, [[x, t], [x, y(n - 1)]], '#b7a8de', small ? 1.4 : 2);
      pen.line(g, [[x + 1, t], [x + cw - 1, t]], hot || '#8d7cc9', hot ? (small ? 4 : 7) : small ? 2.6 : 4);
      const tight = small && n === 1;
      pen.text(g, `n = ${n}`, x + cw / 2, t + (small ? 13 : 21), small ? 13 : 16, {halo: 0, w: 600, c: hot || '#4a3f7c'});
      if (!tight) pen.text(g, `${num(M.level(n), M.level(n) > -10 ? 2 : 1)}${small ? '' : ' eV'}`, x + cw / 2, t + (small ? 28 : n === 1 ? 38 : 42), small ? 13 : 14, {halo: 0, c: C.soft});
    }
    /* 첫째 계단은 한참 아래: 옆면에 끊은 표시 */
    const bx = x0 + cw, by = (y(1) + y(2)) / 2, z = small ? 4 : 7;
    for (const d of [-z * .55, z * .55]) pen.line(g, [[bx - z, by + d + z * .4], [bx - z * .3, by + d - z * .4], [bx + z * .3, by + d + z * .4], [bx + z, by + d - z * .4]], d < 0 ? '#fff' : '#8d7cc9', small ? 2 : 3);
  };
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, ELEC); pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  /* 한 번 떨어지기: 기다림 → 떨어짐 → 광자가 띠까지 → 쉼 */
  const WAIT = .75, FALL = .45, FLY = .75, REST = 1.5, ALL = WAIT + FALL + FLY + REST;
  const hop = (g, m, G, X, n, k, t) => {
    const {small} = m, {xn, y, r, sy, sh} = G, E = M.drop(n, k), L = M.wave(E), u = clamp((t - WAIT) / FALL, 0, 1), q = u * u, x = mix(xn(n), xn(k), u), Y = mix(y(n), y(k), q) - r - sin(PI * u) * (small ? 5 : 12);
    if (t > WAIT + FALL && t < WAIT + FALL + FLY) {
      const f = (t - WAIT - FALL) / FLY, ax = xn(k), ay = y(k) - r * 2.6, bx = X(L), by = sy + sh + 4;
      light.packet(g, mix(ax, bx, f), mix(ay, by, f), atan2(by - ay, bx - ax), clamp(E, 1.6, 4.4), m.t, small);
    }
    if (t > WAIT + FALL && t < WAIT + FALL + .3) { const f = (t - WAIT - FALL) / .3; g.beginPath(); g.arc(xn(k), y(k) - r, r * (1 + 2 * f), 0, 7); g.strokeStyle = light.css(light.rgb(clamp(E, 1.6, 4.4)), 1 - f); g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); }
    elec(g, x, Y, r);
    return t >= WAIT + FALL + FLY;
  };
  const jump = (g, m, G, n, k, a = 1) => {
    const {small} = m, L = M.line(n, k), x = G.xn(k) + (n - k - 2.5) * G.cw * .2, c = L < 380 ? '#7a68c8' : L > 750 ? '#a35248' : light.css(light.rgb(M.photon(L)).map(v => round(v * .86)));
    g.save(); g.globalAlpha = a;
    pen.line(g, [[G.xn(n) - G.cw * .5, G.y(n)], [x, G.y(n)]], c, 1.4, [4, 4]);
    pen.arrow(g, x, G.y(n), x, G.y(k) - 2, c, small ? 2.6 : 4.4);
    g.restore();
  };
  /* 백열등과 수소의 빛을 프리즘으로 나누기 */
  const compare = (g, w, h, m) => {
    const {A, small, ui} = m, x0 = A.x0 + (small ? 6 : 16), W = (w - (small ? 6 : 24) - x0) / 2, bh = small ? 38 : 68, y = h - (small ? 30 : 44) - bh;
    [0, 1].forEach(i => {
      const a = x0 + W * i + (small ? 3 : 10), b = x0 + W * (i + 1) - (small ? 3 : 10), X = place(a, b), px = mix(a, b, .52), r = small ? 24 : 46, py = A.y0 + (small ? 42 : 96), c = i ? GLOW.H : [255, 214, 110], x = a + (small ? 24 : 50);
      optics(g, m, {x, px, py, r, y, X, c, fan: i ? (ui.open ? FOUR.map((L, j) => [L, [1, .85, .7, .6][j]]) : 0) : 'all'});
      if (i) tube(g, x, py + (small ? 40 : 82), small ? .62 : 1.24, GLOW.H, m.t); else bulb(g, x, py, small ? .72 : 1.3);
      band(g, X, a, b, y, bh, i ? {lines: ui.open ? FOUR.map((L, j) => [L, [1, .85, .7, .6][j]]) : []} : {cont: 1}, small);
      if (i && !ui.open) pen.text(g, '?', (a + b) / 2, y + bh / 2 + 1, small ? 24 : 40, {halo: 0, c: '#fff', w: 600});
      pen.text(g, i ? '수소 방전관' : '백열전구', (a + b) / 2, y + bh + (small ? 15 : 24), small ? 13.5 : 17, {halo: 0, w: 600, c: C.ink});
    });
  };
  /* 선마다 광자 하나의 에너지 막대 */
  const bars = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), X = place(x0, x1), sy = A.y0 + (small ? 0 : 8), sh = small ? 40 : 74, yb = h - (small ? 24 : 36), top = sy + sh + (small ? 46 : 96), kE = (yb - top) / 3.2, bw = small ? 26 : 54;
    band(g, X, x0, x1, sy, sh, {lines: FOUR.map((L, j) => [L, [1, .85, .7, .6][j]])}, small);
    [...FOUR].reverse().forEach((L, j) => {
      const E = M.photon(L), x = mix(x0, x1, (j + .5) / 4), y = yb - E * kE, c = light.css(light.rgb(E)), up = still ? 1 : ease(clamp((m.t - .25 * j) / .7, 0, 1));
      pen.line(g, [[X(L), sy + sh + 2], [X(L), sy + sh + (small ? 9 : 16)], [x, sy + sh + (small ? 20 : 40)], [x, y - (small ? 20 : 34)]], light.css(light.rgb(E), .6), small ? 1.6 : 2.4);
      const s = g.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0); s.addColorStop(0, c); s.addColorStop(.35, light.css(light.rgb(E).map(v => round(mix(v, 255, .35))))); s.addColorStop(1, c);
      pen.box(g, x - bw / 2, yb - E * kE * up, bw, E * kE * up, small ? 4 : 7, s);
      if (up > .9) pen.chip(g, `${num(E, 2)} eV`, x, y - (small ? 12 : 19), small ? 13 : 17, {c: light.dark(E), W: w});
      pen.text(g, `${num(L)} nm`, x, yb + (small ? 13 : 19), small ? 13 : 16, {halo: 0, w: 600});
    });
    pen.line(g, [[x0, yb], [x1, yb]], '#b7b0cc', 2);
  };
  const strip = X0 => (g, w, h, m) => { const L = X0(m.s), x0 = 6, x1 = w - 6, X = place(x0, x1), y = h * .3, H = h * .4; band(g, X, x0, x1, y, H, {cont: .55}, 1); const x = L ? clamp(X(L), x0 + 2, x1 - 2) : 0; if (!L) return; pen.line(g, [[x, y - 6], [x, y + H + 6]], '#fff', 5); pen.line(g, [[x, y - 6], [x, y + H + 6]], col(L), 3); if (!M.seen(L)) pen.arrow(g, L < 380 ? x + 16 : x - 16, h - 5, x, h - 5, col(L), 2.4); };

  const hyd = {
    k: '수소의 빛', nick: '수소가 내는 빛', s: {n: 3, k: 2}, b: {n: 3, k: 2}, act: 'n', cols: '1.05fr 1.2fr 1.2fr',
    n: {
      n: {i: 1, at: [0, 0], n: '전자가 있던 계단', u: '번째', min: 2, max: 6, step: 1, x0: 1, c: UP, tag: () => ''},
      k: {i: 1, at: [0, 1], n: '떨어진 계단', u: '번째', min: 1, max: 3, step: 1, x0: 1, c: DOWN, tag: () => ''},
      E: {at: [1, .5], n: '광자 하나의 에너지', d: 2, c: C.plum, col: s => col(L1(s)), un: s => (E1(s) ? 'eV' : ''), fmt: v => (v ? num(v, 2) : '없음'), f: E1, e: s => (E1(s) ? `${tint(UP, num(M.level(s.n), 2))} − (${tint(DOWN, num(M.level(s.k), 2))})` : '더 낮은 계단으로만 떨어져요')},
      L: {at: [2, .5], n: '나오는 빛의 파장', c: C.plum, col: s => col(L1(s)), un: s => (E1(s) ? 'nm' : ''), fmt: v => (v ? num(v) : '없음'), f: L1, tag: s => (E1(s) ? M.name(L1(s)) : ''), e: s => (E1(s) ? `1240 ÷ ${tint(col(L1(s)), num(E1(s), 2) + ' eV')}` : ''), pic: strip(L1)},
    },
    l: [['n', 'E', '떨어진 높이만큼'], ['k', 'E'], ['E', 'L', '클수록 짧은 파장']],
    enter(m) { m.mem.far = m.ui.far ? 1 : 0; m.mem.key = ''; },
    steps: [
      {
        k: '예상', h: '수소의 빛을 프리즘으로 나누면<br>무엇이 보일까요?', p: '백열전구의 빛은 빨강부터 보라까지 이어진 무지개가 돼요. 유리관에 수소를 넣고 전기를 걸면 분홍빛이 나와요.',
        s: {n: 3, k: 2}, show: [], lit: [], fix: 1, ui: {optic: 1}, ask: ['똑같이 이어진 무지개', '분홍색 띠 하나', '떨어져 있는 선 몇 개'],
        a: {h: '빛깔 있는 선<br>네 개만 보여요', show: [], ui: {optic: 1, open: 1}, p: ['무지개가 될 것 같지요. 그런데 선 사이는 캄캄해요. 그 색의 빛은 아예 없어요.', '분홍빛은 여러 색이 섞인 빛이었어요. 나누면 빨강, 청록, 파랑, 보라 네 선이 돼요.', '맞아요. 선 사이는 캄캄해요. 그 색의 빛은 아예 없어요.']},
        go: '왜 선만 나올까요?',
      },
      {
        k: '네 자리', h: '선마다 광자 하나의<br>에너지가 정해져 있어요', p: '색은 광자 하나의 에너지를 알려 줘요. 언제 어디서 재도 눈에 보이는 수소의 선은 이 네 자리예요. 1.89 eV는 내도 2 eV짜리는 한 번도 내지 않아요.',
        s: {n: 3, k: 2}, show: [], lit: [], fix: 1, ui: {bars: 1}, go: '이유를 따져 볼까요?',
      },
      {
        k: '비탈', h: '전자가 아무 에너지나 가진다면<br>무지개가 나와야 해요', p: '비탈에서는 어디서든 멈출 수 있어요. 떨어지는 높이가 제각각이니 모든 색의 빛이 나와서 결국 이어져요. 실제 수소는 그렇지 않았어요.',
        s: {n: 3, k: 2}, show: [], lit: [], fix: 1, ui: {ramp: 1}, go: '그렇다면?',
      },
      {
        k: '계단', h: '선만 보이니<br>전자의 에너지는 계단이에요', p: '3번째 계단에서 2번째 계단으로 떨어지면 언제나 1.89 eV를 잃고, 그만큼의 광자 하나가 나와요. 이 계단을 <b>에너지 준위</b>라고 해요.',
        s: {n: 3, k: 2}, lit: ['n', 'k', 'E', 'L'], fix: 1, ui: {diff: 1},
      },
      {
        k: '네 줄', h: '네 선은 모두 2번째 계단으로<br>떨어질 때 나와요', p: '3, 4, 5, 6번째에서 2번째로 떨어지면 656, 486, 434, 410 nm예요. 위로 갈수록 계단이 낮아져서 보라 쪽 선일수록 촘촘해요.',
        s: {n: 6, k: 2}, b: {n: 6, k: 2}, lit: ['n', 'k', 'E', 'L'], fix: 1, ui: {four: 1},
      },
      {
        k: '자외선', h: '1번째 계단까지 떨어지면<br>눈에 안 보이는 자외선이에요', p: '2번째에서 1번째는 높이 차가 10.2 eV나 돼요. 반대로 3번째에서 멈추면 차이가 작아 적외선이 나와요. 보이는 빛은 2번째에서 멈출 때뿐이에요.',
        s: {n: 2, k: 1}, b: {n: 2, k: 1}, act: 'k', lit: ['n', 'k', 'E', 'L'], fix: 1, ui: {far: 1, fam: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (E1(s) ? `${round(s.n)}번째에서 ${round(s.k)}번째로 떨어지면<br>${num(L1(s))} nm ${M.name(L1(s))}이 나와요` : '더 낮은 계단으로<br>떨어뜨려 보세요'), p: '전자를 끌어 다른 계단에 올려 보세요. 떨어진 높이가 클수록 광자의 에너지가 크고 파장은 짧아요. <b>hf = 높은 준위 − 낮은 준위</b>',
        s: {n: 4, k: 2}, b: {n: 3, k: 2}, ui: {diff: 1, grip: 1, zoom: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '434 nm 자리에<br>선이 생기게 해 보세요', p: '파란 선이에요. 어느 계단에서 어느 계단으로 떨어뜨릴까요?',
            s: {n: 3, k: 2}, b: {n: 3, k: 2}, show: [], ui: {grip: 1, goal: 434, wait: 1, zoom: 1}, btn: '떨어뜨리기', throw: () => WAIT + FALL + FLY, after: {goal: 0, diff: 1, wait: 0},
            ok: ({s}) => s.n === 5 && s.k === 2, yes: '맞았어요.<br>5번째에서 2번째예요', yp: '3.40 − 0.54 = 2.86 eV이고 1240 ÷ 2.86은 약 434 nm예요.',
            no: ({s}) => (s.k !== 2 ? `${M.name(L1(s))}이 나왔어요. 눈에 보이는 빛은 몇 번째 계단으로 떨어질 때 나왔나요?` : `${num(L1(s))} nm ${M.name(L1(s))}이에요. ${s.n < 5 ? '파장이 더 짧아야 하니 더 높은 데서 떨어뜨려 보세요.' : '너무 높은 데서 떨어졌어요.'}`),
          },
          {
            h: '4번째 계단의 전자들이 바닥까지<br>내려오면 빛은 모두 몇 가지?', p: '한 번에 뛰어내리기도 하고, 중간 계단에 들렀다가 내려오기도 해요. 바닥은 1번째 계단이에요.',
            s: {n: 4, k: 1}, b: {n: 4, k: 1}, show: [], lit: [], fix: 1, ui: {idle: 1, far: 1}, after: {all: 1, idle: 0}, then: m => { m.t = 0; }, ask: ['3가지', '4가지', '6가지'], ok: 2,
            yes: '맞았어요.<br>6가지예요', yp: '4에서 3, 2, 1로 세 가지, 3에서 2, 1로 두 가지, 2에서 1로 한 가지예요. 높이 차가 모두 달라서 선도 여섯 개예요.',
            why: ['한 칸씩만 내려올 때의 수예요. 두 칸을 한 번에 뛰어내릴 수도 있어요.', '계단의 수를 센 값이에요. 빛은 떨어질 때마다 나와요.', ''],
          },
          {
            h: '1번째 계단의 전자에 11 eV<br>광자를 비추면 어떻게 될까요?', p: '2번째 계단까지는 10.2 eV, 3번째 계단까지는 12.1 eV가 필요해요.',
            s: {n: 2, k: 1}, b: {n: 2, k: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {lift: 11, far: 1, hush: 1}, after: {lift: 11.001}, then: m => { m.t = 0; }, ask: ['2번째로 올라가고 0.8 eV가 남는다', '받지 못하고 그냥 지나간다', '두 계단 사이에 멈춘다'], ok: 1,
            yes: '맞았어요.<br>광자가 그냥 지나가요', yp: '전자는 계단 차이와 꼭 맞는 광자만 받아요. 남는 만큼을 떼어 놓을 수도, 계단 사이에 설 수도 없어요.',
            why: ['광자는 쪼갤 수 없어요. 10.2 eV만 받고 나머지를 돌려줄 수 있을까요?', '', '계단 사이에 설 수 있다면 수소의 빛은 선이 아니라 무지개였을 거예요.'],
          },
          {
            h: '수소의 스펙트럼이 선이라는<br>것에서 알 수 있는 것은?', p: '분광기로 본 것은 빛이에요. 여기서 전자에 대해 무엇을 말할 수 있을까요?',
            s: {n: 3, k: 2}, b: {n: 3, k: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {four: 1}, ask: ['수소 원자가 네 가지 있다', '전자는 정해진 에너지만 가진다', '수소에는 전자가 네 개 있다'], ok: 1,
            yes: '맞았어요.<br>에너지가 띄엄띄엄해요', yp: '나오는 광자의 에너지가 정해져 있으니, 떨어지는 전자의 에너지도 정해진 값뿐이에요. 이것을 에너지의 양자화라고 해요.',
            why: ['수소 원자는 모두 똑같아요. 똑같은 원자에서 여러 색이 나온 까닭을 생각해 보세요.', '', '수소의 전자는 하나예요. 여러 원자에서 전자가 저마다 다른 계단에서 떨어져요.'],
          },
        ],
      },
    ],
    touch(m, id) { const {n, k} = m.s; if (n <= k) m.set(id === 'n' ? {k: n - 1} : {n: k + 1}, id); m.t = 0; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) {
      if (!m.ui.grip) return [];
      const G = geo(m), n = round(m.s.n);
      return [{id: 'n', x: G.xn(n), y: G.y(n) - G.r, r: 34}];
    },
    pull(m, id, x) { const G = geo(m), n = clamp(round((x - G.x0) / G.cw + .5), round(m.s.k) + 1, 6); if (n !== m.s.n) m.set({n}, 'n'); m.t = 0; if (m.ui.goal) m.ui.wait = 1; },
    drop(m) { m.t = m.ui.goal ? 0 : WAIT * .6; },
    tick(m, e) { const q = m.mem, L = L1(m.s), to = m.ui.far || (m.ui.zoom && L && !M.seen(L)) ? 1 : 0; q.far = still ? to : clamp((q.far || 0) + (to ? 1 : -1) * e * 1.8, 0, 1); },
    draw(g, w, h, m) {
      const {s, ui, small, mem} = m;
      room(g, w, h, m);
      if (ui.optic) return compare(g, w, h, m);
      if (ui.bars) return bars(g, w, h, m);
      const G = geo(m), far = ease(mem.far || 0), X = place(G.sx0, G.x1, far), n = round(s.n), k = round(s.k), E = M.drop(n, k), L = M.wave(E), px = small ? 13 : 16;
      let lines = [], fly = null;
      stairs(g, m, G, ui.ramp || ui.idle || ui.lift ? 0 : [n, k]);
      if (ui.ramp) {
        const STEP = .32, N = floor((still ? 60 : m.t) / STEP), pick = i => 1.76 + 1.36 * ((i * .618 + .2) % 1);
        for (let i = max(0, N - 70); i < N; i++) lines.push([M.wave(pick(i)), .85, 1.1]);
        for (let i = max(0, N - 3); i <= N; i++) {
          const t = m.t - i * STEP, u = clamp(t / .55, 0, 1), a = 3.1 + 3 * ((i * .414) % 1), E0 = min(pick(i), M.level(a) + 3.75), b = 1.62 + .55 * ((i * .73) % 1), p = mix(a, b, u * u), x = G.x0 + (p - .5) * G.cw;
          if (u < 1) elec(g, x, slope(G, p) - G.r, G.r);
          else if (t < 1.1) { const f = (t - .55) / .55, W = M.wave(pick(i)), ay = slope(G, b) - G.r * 2, by = G.sy2 + G.sh + (small ? 18 : 28); light.packet(g, mix(x, X(W), f), mix(ay, by, f), atan2(by - ay, X(W) - x), pick(i), m.t, small); }
        }
        band(g, X, G.sx0, G.x1, G.sy, G.sh, {cont: clamp((N - 14) / 26, 0, 1), lines: N < 44 ? lines : []}, small);
        band(g, X, G.sx0, G.x1, G.sy2, G.sh, {lines: FOUR.map((v, j) => [v, [1, .85, .7, .6][j]])}, small);
        pen.text(g, '비탈이라면', G.x0, G.sy + G.sh / 2, px, {al: 'left', halo: 0, w: 600, c: UP});
        pen.text(g, '실제 수소', G.x0, G.sy2 + G.sh / 2, px, {al: 'left', halo: 0, w: 600});
        axis(g, X, G.ay, m);
        return;
      }
      if (ui.four) {
        const T = 1.45, i = floor(m.t / T), all = still || i >= 4;
        for (let j = 0; j < 4; j++) { const t = m.t - j * T, on = all || t > .35 + FALL + FLY; if (on || (t > .35 + FALL)) jump(g, m, G, 3 + j, 2, on ? 1 : .6); if (on) lines.push([FOUR[j], [1, .85, .7, .6][j]]); }
        const j = all ? 0 : i;
        band(g, X, G.sx0, G.x1, G.sy, G.sh, {lines}, small);
        if (!still) hop(g, m, G, X, 3 + j, 2, all ? 0 : m.t - j * T + WAIT - .35); else elec(g, G.xn(2), G.y(2) - G.r, G.r);
        axis(g, X, G.ay, m);
        if (lines.length && !small) lines.forEach(([v]) => pen.text(g, num(v), X(v) + 7, G.sy + G.sh - 13, 14, {al: 'left', halo: 0, c: '#fff'}));
        return;
      }
      if (ui.all || ui.fam) {
        /* 여러 번 떨어지기: 문제에서는 여섯 가지, 단계에서는 도착한 계단마다 하나씩 */
        const P = ui.fam ? [[2, 1], [3, 2], [4, 3]] : [[4, 3], [4, 2], [4, 1], [3, 2], [3, 1], [2, 1]], T = ui.fam ? 2.3 : .5, i = still ? 99 : floor(m.t / T);
        P.forEach(([a, b], j) => { if (j < i || (ui.fam && i >= P.length)) { jump(g, m, G, a, b); lines.push([M.line(a, b), 1]); } });
        if (ui.fam && i > 2) for (const [a, b] of [[3, 1], [4, 1], [5, 1], [4, 2], [5, 2], [6, 2], [5, 3], [6, 3]]) lines.push([M.line(a, b), .55, .7]);
        const v = X(382), r = X(745);
        band(g, X, G.sx0, G.x1, G.sy, G.sh, {lines, cont: .16}, small);
        if (far > .9) { const y = G.sy + G.sh / 2; pen.text(g, '자외선', small ? mix(X(130), X(380), .5) : mix(X(135), X(380), .5), y, px, {halo: 0, c: '#cabff2'}); pen.text(g, '적외선', mix(X(745), X(1850), small ? .55 : .5), y, px, {halo: 0, c: '#eab4aa'}); if (!small) pen.text(g, '보이는 빛', (v + r) / 2, G.ay + 22, 14, {halo: 0, w: 600, c: C.ink}); pen.line(g, [[v, G.ay + (small ? 11 : 13) - (small ? 0 : 1)], [r, G.ay + (small ? 11 : 13) - (small ? 0 : 1)]], C.ink, 2); }
        axis(g, X, G.ay, m, far);
        if (ui.fam && i < 3) hop(g, m, G, X, ...P[i], m.t - i * T + .3); else if (ui.fam) elec(g, G.xn(1), G.y(1) - G.r, G.r); else elec(g, G.xn(4), G.y(4) - G.r, G.r);
        return;
      }
      if (ui.lift) {
        /* 광자를 비추기: 문제는 물음표, 답한 뒤에는 그냥 지나간다 */
        const done = ui.lift !== 11, y = G.y(1) - G.r, x = G.xn(1), t = m.t % 3.2, f = done ? clamp(t / 2, 0, 1) : clamp(t / 1.1, 0, .72);
        band(g, X, G.sx0, G.x1, G.sy, G.sh, {cont: .16}, small); axis(g, X, G.ay, m, far);
        for (const [a, c] of [[2, 10.2], [3, 12.1]]) { const q = G.x0 + G.cw * (a === 2 ? .68 : .86), Y = G.y(a); pen.line(g, [[G.x0 + G.cw * (a - 1), Y], [q, Y]], '#8d7cc9', 1.4, [4, 4]); pen.arrow(g, q, G.y(1) - G.r * 2.4, q, Y + 2, '#8d7cc9', small ? 2.4 : 4); pen.chip(g, `${c} eV`, G.xn(a), Y - (small ? 13 : 20), small ? 13 : 16, {c: UP, W: w}); }
        const ax = G.x0 - 4, px0 = done ? mix(ax, x + G.cw * 2.2, f) : mix(ax, x, f), yy = y;
        if (!(done && px0 > G.x0 + G.cw)) light.packet(g, px0, yy, 0, 4.2, m.t, small);
        elec(g, x, y, G.r);
        pen.chip(g, '11 eV', G.x0 + G.cw * .3, G.y(2) - (small ? 13 : 20), small ? 13 : 16, {c: '#7a68c8', W: w});
        return;
      }
      /* 한 번씩 떨어지기 */
      const key = `${n},${k}`, stop = ui.idle || ui.hush || m.hold || ui.wait === 1 || !E;
      if (mem.key !== key) { mem.key = key; mem.hit = 0; }
      const t = still ? 99 : stop ? 0 : ui.goal ? min(m.t, ALL - .01) : m.t % ALL;
      if (t >= WAIT + FALL + FLY || (m.t > ALL && !stop)) mem.hit = 1;
      if (stop) mem.hit = 0;
      band(g, X, G.sx0, G.x1, G.sy, G.sh, {lines: mem.hit && L ? [[L, t > WAIT + FALL + FLY && t < WAIT + FALL + FLY + .4 ? 1 : .9, t > WAIT + FALL + FLY && t < WAIT + FALL + FLY + .4 ? 1.7 : 1]] : [], cont: far > .5 ? .16 : ui.zoom ? .13 : 0}, small);
      if (far > .9) { const y = G.sy + G.sh / 2; if (L >= 380 || mem.hit === 0) pen.text(g, '자외선', mix(X(100), X(380), .5), y, px, {halo: 0, c: '#cabff2'}); if (L <= 750) pen.text(g, '적외선', mix(X(745), X(2300), .5), y, px, {halo: 0, c: '#eab4aa'}); }
      axis(g, X, G.ay, m, far);
      if (ui.goal) { const x = X(ui.goal), y = G.sy; pen.line(g, [[x, y + 2], [x, y + G.sh - 2]], '#fff', small ? 2 : 3, [4, 4]); pen.chip(g, `${ui.goal} nm`, x + (small ? 8 : 12), y + G.sh / 2, small ? 13 : 16, {al: 'left', c: col(ui.goal), W: w}); }
      if (ui.diff && E) {
        const x = G.xn(k) + G.cw * (small ? .36 : .34), a = G.y(n), b = G.y(k), c = col(L);
        pen.line(g, [[G.x0 + (n - 1) * G.cw, a], [x - 6, a]], c, 1.5, [5, 4]);
        pen.span(g, x, a, x, b - 2, c, small ? 2.4 : 3.6, small ? 4 : 7);
        const tall = b - a > (small ? 26 : 40);
        pen.chip(g, `${num(E, 2)} eV`, x - (small ? 6 : 12), tall ? mix(a, b, .42) : a - (small ? 14 : 20), small ? 13 : 17, {al: 'right', c, W: w});
      }
      if (mem.hit && L && ui.diff) { const f = clamp(X(L), G.sx0, G.x1), right = f > (G.sx0 + G.x1) / 2; pen.chip(g, `${num(L)} nm`, f + (right ? -1 : 1) * (small ? 8 : 14), G.sy + G.sh / 2, small ? 13 : 17, {al: right ? 'right' : 'left', c: col(L), W: w}); }
      if (E) hop(g, m, G, X, n, k, t); else elec(g, G.xn(n), G.y(n) - G.r, G.r);
      for (const q of hyd.knobs(m)) if (stop || t < WAIT || m.hot) { g.beginPath(); g.arc(q.x, q.y, G.r + (small ? 5 : 7), 0, 7); g.strokeStyle = m.hot || m.hold ? UP : 'rgba(99,80,180,.55)'; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); for (const d of [-1, 1]) pen.area(g, [[q.x + d * (G.r + (small ? 13 : 19)), q.y], [q.x + d * (G.r + (small ? 8 : 11)), q.y - (small ? 4 : 6)], [q.x + d * (G.r + (small ? 8 : 11)), q.y + (small ? 4 : 6)]], UP); }
    },
  };

  /* ── 2. 선은 원자의 지문 ── */
  const EL = ['H', 'He', 'Na', 'Ne'], NM = ['수소', '헬륨', '나트륨', '네온'], top = s => M.LINES[EL[round(s.el)]][0][0];
  /* 가로로 쌓은 띠들. rows: [{t 이름, el 방전관, sun, o 띠}] */
  const rows = (g, w, h, m, R, o = {}) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 8 : 26), lab = small ? (o.lab || 58) : o.lab2 || 128, sx = x0 + lab, y0 = A.y0 + (small ? 2 : 10), yb = h - (small ? 20 : 36), H = (yb - y0) / R.length, bh = min(H * (small ? .66 : .62), small ? 44 : 78), X = place(sx, x1);
    R.forEach((r, i) => {
      const y = y0 + H * i + (H - bh) / 2;
      band(g, X, sx, x1, y, bh, r.o, small);
      if (r.sel) { g.beginPath(); g.roundRect(sx - 3, y - 3, x1 - sx + 6, bh + 6, small ? 6 : 10); g.strokeStyle = UP; g.lineWidth = small ? 2.4 : 3.5; g.setLineDash([]); g.stroke(); }
      if (r.el && !small && R.length < 5) { const z = min(.78, H / 136); tube(g, x0 + 22, y + bh / 2 + 59 * z, z, GLOW[r.el], m.t + i); }
      const tx = small ? x0 : r.el && R.length < 5 ? x0 + 52 : x0, L = [].concat(r.t);
      L.forEach((t, j) => pen.text(g, t, tx, y + bh / 2 + (j - (L.length - 1) / 2) * (small ? 15 : 20), small ? 13 : j ? 14 : 16, {al: 'left', halo: 0, w: j ? 400 : 600, c: r.c || (j ? C.soft : C.ink)}));
      if (r.q) pen.text(g, '?', (sx + x1) / 2, y + bh / 2 + 1, small ? 24 : 36, {halo: 0, c: '#fff', w: 600});
    });
    axis(g, X, yb + (small ? 8 : 12), m);
    return {X, y0, H, bh, sx, x1, y: i => y0 + H * i + (H - bh) / 2};
  };
  const links = (g, m, G, L, a, b, c) => { for (const v of L) pen.line(g, [[G.X(v), G.y(a) + G.bh + 1], [G.X(v), G.y(b) - 1]], c || light.dark(M.photon(clamp(v, 395, 720))), m.small ? 1.4 : 2, [4, 4]); };
  /* 전구 → 기체 → 프리즘 → 띠. 아래에는 견줄 띠 */
  const bench = (g, w, h, m, el, how) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 8 : 26), lab = small ? 58 : 112, sx = x0 + lab, X = place(sx, x1), H = h - A.y0, bh = small ? 34 : 58, y1 = A.y0 + H * (small ? .45 : .5), y2 = y1 + bh + (small ? 14 : 26), py = A.y0 + (small ? 38 : 88), r = small ? 24 : 46, px = mix(sx, x1, .5), LN = M.LINES[EL[el]], c = GLOW[EL[el]];
    const x = x0 + (small ? 26 : 54);
    optics(g, m, {x, px, py, r, y: y1, X, c: how ? [255, 214, 110] : c, fan: how ? 'all' : LN});
    if (how) {
      bulb(g, x, py, small ? .68 : 1.2);
      const a = mix(x, px, small ? .24 : .22), b = mix(x, px, small ? .46 : .44), t = small ? 22 : 44;
      pen.box(g, a, py - t, b - a, t * 2, small ? 5 : 9, 'rgba(214,226,240,.62)'); g.beginPath(); g.roundRect(a, py - t, b - a, t * 2, small ? 5 : 9); g.strokeStyle = '#8fa4ba'; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([]); g.stroke();
      for (let i = 0; i < 12; i++) { const u = (i * .7549 + (still ? 0 : m.t * .02 * (1 + i % 3))) % 1, v = (i * .5698 + (still ? 0 : m.t * .03 * (1 + i % 2))) % 1; pen.dot(g, mix(a + 5, b - 5, u), mix(py - t + 5, py + t - 5, v), small ? 1.8 : 3.2, light.css(c.map(q => round(q * .82)), .85)); }
      if (!small) pen.text(g, `차가운 ${NM[el]} 기체`, (a + b) / 2, py + t + 16, 15, {halo: 4, w: 600, c: C.ink}); else pen.text(g, NM[el], (a + b) / 2, py + t + 9, 13, {halo: 3, w: 600});
    } else tube(g, x, py + (small ? 38 : 80), small ? .6 : 1.2, c, m.t);
    band(g, X, sx, x1, y1, bh, how ? {cont: 1, dark: LN} : {lines: LN}, small);
    band(g, X, sx, x1, y2, bh, how ? {lines: LN} : {cont: 1}, small);
    const px1 = small ? 13 : 16;
    pen.text(g, how ? '지난 빛' : NM[el], x0, y1 + bh / 2, px1, {al: 'left', halo: 0, w: 600});
    pen.text(g, how ? (small ? '방전관' : `${NM[el]} 방전관`) : '흰빛', x0, y2 + bh / 2, px1, {al: 'left', halo: 0, w: 600, c: C.soft});
    if (how) for (const [v] of LN) pen.line(g, [[X(v), y1 + bh + 1], [X(v), y2 - 1]], light.dark(M.photon(clamp(v, 395, 720))), small ? 1.4 : 2, [4, 4]);
    axis(g, X, y2 + bh + (small ? 10 : 15), m);
  };
  const sunny = (g, w, h, m) => {
    const {small} = m, S = M.SUN.map(([v]) => [v]), G = rows(g, w, h, m, [
      {t: small ? '햇빛' : ['햇빛', '검은 선이 보여요'], o: {cont: 1, dark: S}},
      {t: '수소', el: 'H', o: {lines: M.LINES.H}},
      {t: '나트륨', el: 'Na', o: {lines: M.LINES.Na}},
    ]);
    links(g, m, G, M.LINES.H.slice(0, 3).map(v => v[0]), 0, 1); links(g, m, G, [589.3], 0, 1); 
    pen.line(g, [[G.X(589.3), G.y(1)], [G.X(589.3), G.y(1) + G.bh]], 'rgba(255,205,90,.55)', small ? 1.2 : 1.6, [4, 4]);
    links(g, m, G, [589.3], 1, 2);
    if (!small) for (const [v, e] of [[517.5, '마그네슘'], [395, '칼슘']]) pen.text(g, e, G.X(v) + (v < 400 ? 22 : 0), G.y(0) + G.bh + 14, 14, {halo: 4, c: C.soft});
  };
  /* 원소 넷의 광자 에너지를 견주는 막대 */
  const four = (g, w, h, m) => { const z = h - 9, bw = min(22, w / 7); pen.line(g, [[6, z], [w - 6, z]], C.line, 1.6); EL.forEach((e, i) => { const L = M.LINES[e][0][0], y = (z - 8) * M.photon(L) / 2.2, x = 6 + (w - 12) * (i + .5) / 4; pen.box(g, x - bw / 2, z - y, bw, y, 3, i === round(m.s.el) ? col(L) : '#cfd8df'); }); };
  const print = {
    k: '원자의 지문', nick: '선으로 원소 알아내기', s: {el: 0, how: 0}, b: {el: 0, how: 0}, act: 'el', cols: '1fr 1.15fr 1.15fr',
    n: {
      el: {i: 1, at: [0, .5], n: '기체의 원소', opts: NM, c: UP},
      how: {i: 1, at: [1, 1], n: '빛이 나온 곳', opts: ['기체', '기체 너머'], c: DOWN},
      E: {at: [1, 0], n: '가장 밝은 선의 광자', u: 'eV', d: 2, c: C.plum, col: s => col(top(s)), f: s => M.photon(top(s)), tag: () => '', e: () => '원자마다 계단의 높이가 달라요', pic: four},
      L: {at: [2, 0], n: '그 선의 자리', u: 'nm', c: C.plum, col: s => col(top(s)), f: top, tag: s => M.name(top(s)), e: s => `1240 ÷ ${tint(col(top(s)), num(M.photon(top(s)), 2) + ' eV')}`, pic: strip(top)},
      T: {at: [2, 1], n: '선의 모습', c: DOWN, f: s => s.how, fmt: v => (v ? '검은 선' : '밝은 선'), tag: () => '', plain: 1, e: s => (s.how ? '그 색만 빠져나갔어요' : '그 색만 나와요')},
    },
    l: [['el', 'E', '계단이 달라서'], ['E', 'L'], ['how', 'T', '내보내거나 빼앗거나']],
    steps: [
      {
        k: '예상', h: '헬륨의 빛도 나눠 보면<br>같은 자리에 선이 나올까요?', p: '위는 수소예요. 아래 방전관에는 헬륨을 넣었어요.',
        s: {el: 0, how: 0}, show: [], lit: [], fix: 1, ui: {pair: 1}, ask: ['수소와 같은 자리', '수소와 다른 자리', '이어진 무지개'],
        a: {h: '선은 나오는데<br>자리가 모두 달라요', show: [], ui: {pair: 2}, p: ['계단이 있는 것은 같아요. 하지만 헬륨의 계단은 높이가 달라서 떨어질 때 나오는 빛도 달라요.', '맞아요. 헬륨의 계단은 높이가 달라서 떨어질 때 나오는 빛도 달라요.', '헬륨의 전자도 계단에만 있어요. 그래서 선이 나오는데, 계단의 높이가 달라서 자리가 달라요.']},
      },
      {
        k: '지문', h: '원소마다 선의 자리가 달라서<br>지문처럼 쓸 수 있어요', p: '눈에는 비슷한 주황빛이어도 나눠 보면 헬륨과 나트륨은 전혀 달라요. 뜨거운 기체가 내는 빛만 보고도 무엇이 들었는지 알 수 있어요.',
        s: {el: 0, how: 0}, show: ['E', 'L'], lit: ['el', 'E', 'L'], fix: 1, ui: {four: 1},
      },
      {
        k: '검은 선', h: '흰빛이 기체를 지나면<br>같은 자리가 어두워져요', p: '기체 속 전자는 계단 차이와 꼭 맞는 광자만 받아 위로 올라가요. 그 색만 빠지니, 밝은 선이 나오던 바로 그 자리에 검은 선이 생겨요.',
        s: {el: 0, how: 1}, b: {el: 0, how: 0}, act: 'how', lit: ['how', 'T'], fix: 1, ui: {bench: 1},
      },
      {
        k: '햇빛', h: '햇빛의 검은 선으로<br>태양의 성분을 알아내요', p: '수소와 나트륨의 선이 검은 선과 겹쳐요. 태양의 바깥 기체에 이 원소들이 있다는 뜻이에요. 헬륨은 1868년에 태양의 빛에서 먼저 찾아서, 태양을 뜻하는 헬리오스에서 이름을 땄어요.',
        s: {el: 0, how: 1}, b: {el: 0, how: 1}, show: ['T'], lit: [], fix: 1, ui: {sun: 1},
      },
      {
        k: '보어의 한계', h: '보어의 계단은<br>수소에만 꼭 맞아요', p: '보어는 전자가 정해진 궤도만 돈다고 보고 수소의 선을 셈해 냈어요. 하지만 전자가 둘인 헬륨부터는 셈이 빗나가고, 선마다 밝기가 다른 까닭도 말해 주지 못해요. 지금은 전자가 있을 확률을 구름처럼 나타내요.',
        s: {el: 1, how: 0}, b: {el: 1, how: 0}, show: [], lit: [], fix: 1, ui: {bohr: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.how) ? `${NM[round(s.el)]} 기체를 지나면<br>${num(top(s))} nm가 빠져요` : `${NM[round(s.el)]}${round(s.el) ? '은' : '는'} ${num(top(s))} nm에서<br>가장 밝아요`), p: '원소와 빛이 나온 곳을 바꿔 보세요. <b>기체 너머</b>는 전구의 흰빛이 기체를 지나온 거예요. 밝은 선과 검은 선의 자리가 같은지 견줘 보세요.',
        s: {el: 2, how: 1}, b: {el: 0, how: 1}, ui: {bench: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '터널 등의 빛에 노란 선 하나만<br>보여요. 어떤 기체일까요?', p: '맨 위가 터널 등의 빛이에요. 원소를 바꿔 가며 선의 자리를 맞춰 보세요.',
            s: {el: 1, how: 0}, b: {el: 1, how: 0}, show: [], fix: ['how'], ui: {match: 1}, btn: '견줘 보기', ok: ({s}) => s.el === 2, after: {match: 2},
            yes: '맞았어요. 나트륨이에요', yp: '589 nm 노란 선 하나만 나오는 것은 나트륨이에요. 노란 터널 등이나 가로등에 많이 쓰였어요.',
            no: ({s}) => (s.el === 1 ? '헬륨도 588 nm에 선이 있지만, 빨강과 초록 쪽에도 선이 더 있어요.' : `${NM[s.el]}${s.el ? '은' : '는'} 다른 자리에도 선이 있어요.`),
          },
          {
            h: '이 등에는 어떤 기체들이<br>섞여 있을까요?', p: '맨 위가 등의 빛이에요. 아래 네 원소의 선과 하나씩 견줘 보세요.',
            s: {el: 0, how: 0}, b: {el: 0, how: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {mix: 1}, after: {mix: 2}, ask: ['수소와 헬륨', '수소와 네온', '헬륨과 나트륨'], ok: 0,
            yes: '맞았어요.<br>수소와 헬륨이에요', yp: '두 원소의 선이 하나도 빠짐없이 다 보여요. 섞여 있어도 원자마다 제 선을 그대로 내요.',
            why: ['', '네온이라면 빨간 쪽에 선이 빽빽해야 해요.', '656 nm와 486 nm의 선은 누구의 것일까요?'],
          },
          {
            h: '보어의 모형이<br>설명하지 못하는 것은?', p: '보어의 모형에서 전자는 정해진 궤도만 돌고, 궤도를 옮길 때 빛을 내거나 받아요.',
            s: {el: 0, how: 0}, b: {el: 0, how: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {bohr: 1}, ask: ['수소의 빛이 선인 까닭', '수소에서 656 nm가 나오는 까닭', '선마다 밝기가 다른 까닭'], ok: 2,
            yes: '맞았어요.<br>밝기는 알려 주지 못해요', yp: '선의 자리는 맞히지만, 어느 선이 더 밝은지는 셈할 수 없어요. 전자가 여럿인 원자의 선도 맞히지 못해요.',
            why: ['궤도가 정해져 있으니 에너지도 계단이에요. 그래서 선이 나온다고 설명할 수 있어요.', '3번째에서 2번째로 옮길 때의 에너지 차로 꼭 맞게 셈해 냈어요.', ''],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {s, ui, small} = m, el = round(s.el), how = round(s.how), one = i => ({t: NM[i], el: EL[i], o: {lines: M.LINES[EL[i]]}});
      room(g, w, h, m);
      if (ui.pair) return rows(g, w, h, m, [one(0), ui.pair > 1 ? one(1) : {...one(1), o: {}, q: 1}]);
      if (ui.four) return rows(g, w, h, m, [0, 1, 2, 3].map(one));
      if (ui.sun) return sunny(g, w, h, m);
      if (ui.bohr) {
        const B = M.bohrHe().map(v => [v, .8]), G = rows(g, w, h, m, [
          {t: small ? ['수소', '계산'] : ['수소', '보어의 계산'], o: {lines: FOUR.map(v => [v, .8])}}, {t: small ? ['수소', '실제'] : ['수소', '실제로 잰 선'], o: {lines: M.LINES.H}},
          {t: small ? ['헬륨', '계산'] : ['헬륨', '보어의 계산'], o: {lines: B}}, {t: small ? ['헬륨', '실제'] : ['헬륨', '실제로 잰 선'], o: {lines: M.LINES.He}},
        ], {lab: 46, lab2: 118});
        links(g, m, G, FOUR, 0, 1);
        if (!small) { pen.chip(g, '꼭 맞아요', G.X(560), G.y(0) + G.bh + (G.H - G.bh) / 2, 14, {c: C.green, W: w}); pen.chip(g, '안 맞아요', G.X(560), G.y(2) + G.bh + (G.H - G.bh) / 2, 14, {c: C.red, W: w}); }
        return;
      }
      if (ui.match) { const G = rows(g, w, h, m, [{t: small ? '터널 등' : ['터널 등', '무슨 기체일까요?'], o: {lines: [[589.3, 1]]}}, {...one(el), sel: 1}]); if (ui.match > 1) links(g, m, G, [589.3], 0, 1); return; }
      if (ui.mix) { const G = rows(g, w, h, m, [{t: small ? '이 등' : ['이 등의 빛', '무엇이 섞였을까요?'], sel: 1, o: {lines: [...M.LINES.H, ...M.LINES.He]}}, ...[0, 1, 2, 3].map(i => ({...one(i), ...(ui.mix > 1 && i > 1 ? {c: C.mute} : {})}))], {lab: 52, lab2: 150}); if (ui.mix > 1) links(g, m, G, M.LINES.H.map(v => v[0]), 0, 1); return; }
      bench(g, w, h, m, el, how);
    },
  };
  Flow.add('P34-01', {parts: [hyd, print]});
})();
