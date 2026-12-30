/* G3-09 3D 영상과 화면의 편광: 두 눈에 다른 그림을 보내는 안경, 바깥 빛을 가두는 화면. 계산은 G3-09-model.js
   안경과 판의 방향은 쓴 사람이 앞을 본 모습 그대로다. 왼눈의 것은 청록, 오른눈의 것은 자주. 화면의 색은 눈에 보이는 밝기에 맞춰 칠한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G3_09;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2, exp, log} = Math, TAU = PI * 2, RAD = PI / 180;
  const LE = '#2b7f86', RE = C.plum, TILT = '#7b5a2e', KIND = '#46596a', GOOD = C.green, LEAKC = C.red, LUXC = '#8a5a00', GOLD = '#e3a512', FILM = C.blue;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,50,80,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const both = (g, x, y, dx, dy, c, w) => { if (hypot(dx, dy) < 2.4) return pen.dot(g, x, y, w * .7, c); pen.arrow(g, x, y, x + dx, y + dy, c, w); pen.arrow(g, x, y, x - dx, y - dy, c, w); };
  const veil = (g, h, m) => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 90, 0, x + 26, 0); s.addColorStop(0, 'rgba(250,251,254,1)'); s.addColorStop(1, 'rgba(250,251,254,0)'); g.fillStyle = '#fafbfe'; g.fillRect(0, 0, x - 89, h); g.fillStyle = s; g.fillRect(x - 90, 0, 116, h); };
  const room = (g, w, h, m, a = '#e7edf7', b = '#f8fafd') => { pen.fade(g, 0, 0, w, h, a, b); veil(g, h, m); };
  const up = a => [sin(a * RAD), -cos(a * RAD)];
  const frame = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26); return {x0, x1, top, H, W: x1 - x0}; };
  /* 도는 화살표: s 는 1 시계 방향, -1 반시계 */
  const spin = (g, m, x, y, r, s, c) => {
    const {small} = m, a = (still ? 40 : (m.t * 150) % 360) * s, u = up(a);
    ring(g, x, y, r, c === RE ? 'rgba(160,58,148,.3)' : c === LE ? 'rgba(43,127,134,.35)' : 'rgba(138,90,0,.3)', small ? 1.6 : 2.6);
    pen.line(g, Array.from({length: 16}, (_, i) => { const v = up(a - s * (8 + i * 6)); return [x + v[0] * r, y + v[1] * r]; }), c, small ? 2 : 3.6);
    pen.arrow(g, x, y, x + u[0] * r, y + u[1] * r, c, small ? 3 : 5.4);
  };

  /* ══ 영화 속 그림 ══ 산은 스크린에, 열기구는 스크린 앞에 있다 */
  const balloon = (g, x, y, z, a = 1) => {
    if (a < .012) return;
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(z, z);
    pen.line(g, [[-15, 30], [-8, 50]], '#7a5a3c', 1.6); pen.line(g, [[15, 30], [8, 50]], '#7a5a3c', 1.6);
    g.beginPath(); g.moveTo(-9, 36); g.bezierCurveTo(-54, 4, -44, -50, 0, -50); g.bezierCurveTo(44, -50, 54, 4, 9, 36); g.closePath(); g.fillStyle = '#e2523f'; g.fill(); g.save(); g.clip();
    for (const q of [-30, 0, 30]) oval(g, q, -7, 7.5 - abs(q) * .06, 47, '#ffd45c'); oval(g, -17, -24, 9, 17, 'rgba(255,255,255,.28)', .4); g.restore();
    pen.box(g, -10, 50, 20, 14, 3, '#a8713d'); pen.line(g, [[-10, 55], [10, 55]], '#7f5228', 1.6); g.restore();
  };
  /* l, r 은 왼눈 그림과 오른눈 그림의 밝기. d 는 두 그림이 엇갈린 정도(폭의 비율) */
  const film = (g, x, y, w, h, l, r, o = {}) => {
    const d = o.d ?? .085, z = h / 175;
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, o.rad ?? 6); g.clip();
    pen.fade(g, x, y, w, h, '#a8d6f4', '#eaf5fb');
    pen.area(g, [[x, y + h * .86], [x + w * .2, y + h * .42], [x + w * .34, y + h * .66], [x + w * .52, y + h * .34], [x + w * .74, y + h * .7], [x + w * .86, y + h * .5], [x + w, y + h * .72], [x + w, y + h], [x, y + h]], '#8fabc9');
    pen.area(g, [[x + w * .47, y + h * .43], [x + w * .52, y + h * .34], [x + w * .575, y + h * .43], [x + w * .53, y + h * .41]], '#fff'); pen.area(g, [[x + w * .165, y + h * .5], [x + w * .2, y + h * .42], [x + w * .235, y + h * .5], [x + w * .2, y + h * .48]], '#fff');
    pen.fade(g, x, y + h * .8, w, h * .2, '#8dbf77', '#6fa85d'); for (let i = 0; i < 9; i++) oval(g, x + w * (i + .5) / 9, y + h * .82, h * .035, h * .05, i % 2 ? '#5f9a52' : '#73ad61');
    const by = y + h * .45, put = (s, a) => balloon(g, x + w * (.5 + s * d), by, z, a); put(-1, r); put(1, l);
    if (o.dim) { g.fillStyle = `rgba(18,22,34,${o.dim})`; g.fillRect(x, y, w, h); }
    g.restore();
  };
  const screen = (g, x, y, w, h, l, r, small, o) => { card(g, x - (small ? 3 : 6), y - (small ? 3 : 6), w + (small ? 6 : 12), h + (small ? 6 : 12), small ? 5 : 8, '#f3f5f8'); film(g, x, y, w, h, l, r, {rad: 3, ...o}); };

  /* 안경의 알 하나를 크게. a 는 투과축의 방향, c 는 색 */
  const lens = (g, m, x, y, r, a, c, o = {}) => {
    const {small} = m; pen.dot(g, x, y, r, o.fill || 'rgba(196,210,226,.72)'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const u = up(a), v = [u[1], -u[0]];
    for (let q = -r; q <= r; q += small ? 5 : 8) pen.line(g, [[x + v[0] * q - u[0] * r, y + v[1] * q - u[1] * r], [x + v[0] * q + u[0] * r, y + v[1] * q + u[1] * r]], 'rgba(60,76,100,.3)', 1);
    g.restore(); ring(g, x, y, r, '#2a323d', o.w || (small ? 4 : 8)); if (o.arrow !== 0) both(g, x, y, u[0] * r * .74, u[1] * r * .74, c, small ? 2.8 : 5);
  };

  /* ── 두 눈의 그림 ── */
  const pot = (g, x, y, z) => { pen.line(g, [[x, y], [x - 1 * z, y - 42 * z]], '#4f8a4a', 4 * z); pen.area(g, [[x, y - 12 * z], [x + 20 * z, y - 26 * z], [x + 15 * z, y - 11 * z]], '#66a558'); pen.area(g, [[x, y - 18 * z], [x - 19 * z, y - 31 * z], [x - 15 * z, y - 15 * z]], '#5c9b50'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; oval(g, x + cos(a) * 11 * z, y - 50 * z + sin(a) * 11 * z, 8.5 * z, 6 * z, '#ee6f8f', a); } pen.dot(g, x, y - 50 * z, 7 * z, '#ffd257'); pen.area(g, [[x - 17 * z, y - 2 * z], [x + 17 * z, y - 2 * z], [x + 12 * z, y + 24 * z], [x - 12 * z, y + 24 * z]], '#c9764a'); pen.box(g, x - 20 * z, y - 7 * z, 40 * z, 8 * z, 2 * z, '#dc8a5c'); };
  const eyeTop = (g, x, y, z, a, c) => { pen.dot(g, x, y, 13 * z, '#fff'); ring(g, x, y, 13 * z, '#8b97a2', 1.8 * z); pen.dot(g, x + cos(a) * 7.5 * z, y + sin(a) * 7.5 * z, 5.6 * z, c); };
  const twoEyes = (g, w, h, m) => {
    const {small, ui} = m, {x0, top, H, W} = frame(m), lw = W * (small ? .4 : .42), z = small ? .55 : 1.1, cx = x0 + lw / 2, ey = top + H - (small ? 24 : 48), fy = top + H * (small ? .58 : .56), e = small ? 23 : 46, by = top + (small ? 26 : 52);
    card(g, x0, top, lw, H); pen.text(g, small ? '위에서 봄' : '위에서 본 모습', x0 + (small ? 8 : 16), top + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft, w: 600});
    /* 먼 산: 줄지어 선 나무와 산 */
    for (let i = 0; i < 7; i++) { const X = x0 + lw * (i + .5) / 7; pen.area(g, [[X - 24 * z, by + 20 * z], [X, by - 6 * z], [X + 24 * z, by + 20 * z]], i % 2 ? '#8fabc9' : '#a3bbd4'); }
    if (!small) pen.text(g, '먼 산', x0 + lw - 16, by + 38, 15, {al: 'right', halo: 0, c: C.soft});
    for (const [s, c] of [[-1, LE], [1, RE]]) { const X = cx + s * e, k = (ey - by - 20 * z) / (ey - fy), T = [X + (cx - X) * k, by + 20 * z]; pen.line(g, [[X, ey], [cx, fy]], c, small ? 1.8 : 3); if (!ui.q) { pen.line(g, [[cx, fy], T], c, small ? 1.4 : 2.2, [6, 5]); pen.dot(g, T[0], T[1], small ? 4 : 7, c); } eyeTop(g, X, ey, small ? .8 : 1.35, atan2(fy - ey, cx - X), c); pen.text(g, s < 0 ? '왼눈' : '오른눈', X + s * (small ? 16 : 32), ey + (small ? 0 : 2), small ? 13 : 16, {al: s < 0 ? 'right' : 'left', halo: 0, w: 600, c}); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; oval(g, cx + cos(a) * 10 * z, fy + sin(a) * 10 * z, 7.4 * z, 5.4 * z, '#ee6f8f', a); } pen.dot(g, cx, fy, 6 * z, '#ffd257'); pen.text(g, small ? '꽃' : '가까운 꽃', cx + (small ? 14 : 30), fy, small ? 13 : 15, {al: 'left', halo: 4, c: '#c0436a', w: 600});
    /* 눈마다 보이는 그림 */
    const X = x0 + lw + (small ? 6 : 14), vw = x0 + W - X, vh = (H - (small ? 6 : 14)) / 2;
    [[1, LE, '왼눈'], [-1, RE, '오른눈']].forEach(([s, c, t], i) => {
      const y = top + i * (vh + (small ? 6 : 14)); card(g, X, y, vw, vh, small ? 8 : 12); const q = small ? 5 : 9;
      g.save(); g.beginPath(); g.roundRect(X + q, y + q, vw - q * 2, vh - q * 2, 5); g.clip(); pen.fade(g, X, y, vw, vh, '#c5e2f5', '#f0f7fb'); const Y = y + vh * .7;
      for (let k = 0; k < 6; k++) { const px = X + vw * (k + .5) / 6; pen.area(g, [[px - vw * .13, Y], [px, Y - vh * (k % 2 ? .3 : .42)], [px + vw * .13, Y]], k % 2 ? '#a3bbd4' : '#8fabc9'); } pen.fade(g, X, Y, vw, vh, '#9fc78a', '#7fb16b');
      if (!ui.q) pot(g, X + vw * (.5 + s * .1), y + vh * .74, small ? .72 : 1.5); g.restore();
      if (ui.q) pen.text(g, '?', X + vw / 2, y + vh * .54, small ? 28 : 50, {w: 600, halo: 6}); else { const px = X + vw / 2; pen.line(g, [[px, y + q], [px, y + vh - q]], 'rgba(60,75,95,.45)', small ? 1 : 1.6, [5, 5]); }
      pen.chip(g, `${t}에 보이는 그림`, X + (small ? 8 : 16), y + (small ? 15 : 26), small ? 13 : 15, {al: 'left', c, W: m.w});
    });
  };

  /* ── 어긋난 만큼 앞으로 ── 위에서 본 모습. 가로는 크게 늘려 그린다 */
  const depth = (g, w, h, m) => {
    const {small, fs} = m, {x0, top, H, W} = frame(m), cx = x0 + W * (small ? .43 : .44), ys = top + (small ? 32 : 58), ye = top + H - (small ? 26 : 50), e = small ? 44 : 104, T = m.t % 11, d = still ? 6.5 : 6.5 * (T < 1 ? 0 : T < 3 ? ease((T - 1) / 2) * .5 : T < 4.6 ? .5 : T < 6.6 ? .5 + .5 * ease((T - 4.6) / 2) : 1), px = d / M.EYE * e, z = M.pop(10, d), Y = ye - (ye - ys) * z / 10, sw = W * (small ? .62 : .62);
    card(g, x0, top, W, H);
    pen.box(g, cx - sw / 2, ys - (small ? 5 : 9), sw, small ? 6 : 10, 2, '#aab6c4'); pen.text(g, '스크린', cx - sw / 2, ys - (small ? 15 : 25), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: C.soft});
    for (const [s, c] of [[-1, LE], [1, RE]]) { const E = [cx + s * e / 2, ye], P = [cx - s * px / 2, ys]; pen.line(g, [E, P], c, small ? 2 : 3.4); pen.dot(g, P[0], P[1], small ? 4.6 : 8, c); eyeTop(g, E[0], E[1], small ? .8 : 1.4, atan2(P[1] - E[1], P[0] - E[0]), c); pen.text(g, s < 0 ? '왼눈' : '오른눈', E[0] + s * (small ? 15 : 28), E[1], small ? 13 : 16, {al: s < 0 ? 'right' : 'left', halo: 0, w: 600, c}); }
    if (px > (small ? 14 : 30)) { const y = ys - (small ? 14 : 24); pen.span(g, cx - px / 2, y, cx + px / 2, y, TILT, small ? 2 : 3, small ? 3.4 : 6); }
    balloon(g, cx, Y - (small ? 3 : 4), small ? .3 : .66);
    /* 거리 */
    const X = cx + sw / 2 + (small ? 6 : 24), X2 = small ? cx - sw / 2 + 6 : cx - sw / 2 + 24; pen.span(g, X, ys, X, ye, KIND, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '10 m', X + (small ? 6 : 12), (ys + ye) / 2, fs, {al: 'left', c: KIND, W: w});
    pen.line(g, [[X2, Y], [cx - (small ? 16 : 34), Y]], 'rgba(31,127,76,.6)', 1.6, [4, 4]); pen.span(g, X2, Y, X2, ye, GOOD, small ? 2.2 : 3.4, small ? 4 : 6); pen.chip(g, `${trim(z, 1)} m`, X2 + (small ? 5 : 12), (Y + ye) / 2, fs + (small ? 0 : 2), {al: 'left', c: GOOD, W: w});
    pen.chip(g, small ? `${trim(d, 1)} cm` : `두 그림이 ${trim(d, 1)} cm 어긋남`, small ? x0 + W - 6 : cx + px / 2 + 22, ys - (small ? 14 : 24), small ? 13 : 16, {al: small ? 'right' : 'left', c: TILT, W: w});
    pen.text(g, small ? '두 눈 사이 6.5 cm' : '두 눈 사이는 6.5 cm, 가로는 크게 늘려 그렸어요', small ? x0 + W - 6 : x0 + W - 18, top + H - (small ? 9 : 18), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
  };

  /* ── 안경이 나누기 ── */
  const divide = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), sw = W * (small ? .3 : .31), sh = sw * (small ? .78 : .68), sx = x0 + (small ? 4 : 8), sy = top + (H - sh) / 2, xl = x0 + W * (small ? .53 : .55), r = small ? 25 : 50, vw = W * (small ? .3 : .29), vx = x0 + W - vw - (small ? 2 : 4), vh = min(vw * (small ? .78 : .66), H * .41), Y = [top + H * .25, top + H * .75], t = still ? .5 : m.t;
    [[0, LE, 1, 0, '왼눈'], [1, RE, 0, 1, '오른눈']].forEach(([i, c, l, rr, name]) => {
      const y = Y[i], g0 = small ? 9 : 19;
      /* 두 빛이 스크린에서 알까지 */
      for (const [k, col, a] of [[-1, LE, 45], [1, RE, -45]]) {
        const y0 = sy + sh * (.5 + (i ? .22 : -.22)) + k * g0 * .8, y1 = y + k * g0, pass = (k < 0) === !i, p = [sx + sw + (small ? 4 : 8), y0], q = [xl - r - (small ? 2 : 5), y1];
        pen.line(g, [p, q], col, small ? 2.4 : 4.4); for (let j = 0; j < (small ? 1 : 2); j++) { const f = still || small ? .5 : (j / 2 + t * .22) % 1, u = up(a), X = mix(p[0], q[0], f), YY = mix(p[1], q[1], f); both(g, X, YY, u[0] * (small ? 8 : 15), u[1] * (small ? 8 : 15), col, small ? 2 : 3.6); }
        if (pass) { pen.arrow(g, xl + r + (small ? 2 : 5), y1, vx - (small ? 5 : 10), y + k * g0 * .3, col, small ? 2.6 : 5); }
      }
      lens(g, m, xl, y, r, i ? -45 : 45, c);
      card(g, vx - (small ? 3 : 5), y - vh / 2 - (small ? 3 : 5), vw + (small ? 6 : 10), vh + (small ? 6 : 10), small ? 6 : 9); film(g, vx, y - vh / 2, vw, vh, l, rr);
      pen.text(g, name, vx + vw / 2, y + vh / 2 + (small ? 11 : 20), small ? 13 : 16, {halo: 4, w: 600, c}); if (!small) pen.text(g, `${name} 렌즈`, xl, y - r - 18, 15, {w: 600, c});
    });
    screen(g, sx, sy, sw, sh, .62, .62, small);
    pen.text(g, small ? '은막 스크린' : '은막 스크린에 겹친 두 그림', sx + sw / 2, sy + sh + (small ? 14 : 26), small ? 13 : 15, {halo: 4, w: 600, c: C.soft});
  };

  /* ── 고개 기울이기 ── */
  const person = (g, x, y, z, t, k) => {
    /* 뒤에서 본 관객. (x, y) 는 목 아래, t 는 기울인 각 */
    pen.area(g, [[x - 74 * z, y + 46 * z], [x - 62 * z, y + 14 * z], [x - 24 * z, y], [x + 24 * z, y], [x + 62 * z, y + 14 * z], [x + 74 * z, y + 46 * z]], '#4d6f9c');
    g.save(); g.translate(x, y - 2 * z); g.rotate(t * RAD * .16); pen.box(g, -13 * z, -20 * z, 26 * z, 26 * z, 6 * z, '#e3b08a'); g.restore();
    g.save(); g.translate(x + sin(t * RAD) * 8 * z, y - 12 * z); g.rotate(t * RAD);
    for (const s of [-1, 1]) { oval(g, s * 36 * z, -38 * z, 7 * z, 11 * z, '#efc39c'); pen.line(g, [[s * 50 * z, -45 * z], [s * 31 * z, -43 * z]], '#1f2733', 5 * z); }
    oval(g, 0, -40 * z, 35 * z, 42 * z, '#4b3526'); oval(g, -9 * z, -56 * z, 12 * z, 17 * z, 'rgba(255,255,255,.1)', .5);
    pen.box(g, -53 * z, -52 * z, 11 * z, 14 * z, 3 * z, LE); pen.box(g, 42 * z, -52 * z, 11 * z, 14 * z, 3 * z, RE);
    g.restore();
  };
  const tgeo = m => { const f = frame(m), {small} = m, lw = f.W * (small ? .35 : .38), z = small ? .62 : 1.25; return {...f, lw, z, px: f.x0 + lw / 2 - (small ? 4 : 0), py: f.top + f.H - 44 * z, hr: (small ? 100 : 104) * z}; };
  const zoom = (g, m, x, y, r, t, p) => {
    const {small} = m; lens(g, m, x, y, r, 45 + t, LE, {arrow: 0, w: small ? 3 : 6});
    if (p) { ring(g, x, y, r * .62, 'rgba(43,127,134,.35)', small ? 1.4 : 2); spin(g, m, x, y, r * .62, 1, LE); return; }
    const a = up(45), b = up(-45), u = up(45 + t); pen.line(g, [[x - u[0] * r * .93, y - u[1] * r * .93], [x + u[0] * r * .93, y + u[1] * r * .93]], '#2a323d', small ? 1.6 : 2.6, [5, 4]);
    both(g, x, y, a[0] * r * .7, a[1] * r * .7, LE, small ? 2.6 : 4.4); both(g, x, y, b[0] * r * .7, b[1] * r * .7, RE, small ? 1.8 : 3);
  };
  const tilt = (g, w, h, m) => {
    const {small, s, ui, fs} = m, G = tgeo(m), {x0, top, H, W, lw, z, px, py, hr} = G, L = M.own(s.t, s.p), X = M.leak(s.t, s.p), q = ui.q;
    /* 상영관 */
    card(g, x0, top, lw, H, small ? 8 : 12, '#3a4356'); g.save(); g.beginPath(); g.roundRect(x0, top, lw, H, small ? 8 : 12); g.clip(); pen.fade(g, x0, top, lw, H, '#39425a', '#56607a');
    const sw = lw * .8, sh = min(sw * .56, H * .36); pen.area(g, [[px - sw / 2, top + sh + (small ? 10 : 20)], [px + sw / 2, top + sh + (small ? 10 : 20)], [px + lw * .7, top + H], [px - lw * .7, top + H]], 'rgba(214,226,244,.13)'); film(g, px - sw / 2, top + (small ? 8 : 16), sw, sh, .62, .62, {rad: 3});
    for (let i = -2; i < 3; i++) pen.box(g, px + i * lw * .26 - lw * .11, top + H - (small ? 20 : 40), lw * .22, small ? 40 : 70, small ? 6 : 12, '#8c3b46');
    person(g, px, py, z, s.t); g.restore();
    /* 기울인 각 */
    pen.line(g, [[px, py - 14 * z], [px, py - hr]], 'rgba(255,255,255,.75)', small ? 1.4 : 2, [5, 5]); if (s.t > 2) { ring(g, px, py - 12 * z, hr * .82, '#ffd257', small ? 2.4 : 4, -PI / 2, -PI / 2 + s.t * RAD); }
    pen.chip(g, `${num(s.t)}°`, x0 + (small ? 5 : 12), top + H - (small ? 14 : 24), small ? 13.5 : 18, {al: 'left', c: TILT, W: w});
    if (ui.k) { const k = eyes.knobs(m)[0]; pen.knob(g, k.x, k.y, TILT, (s.t) * RAD, m.hot === 't' || m.hold === 't', small ? 10 : 14); }
    /* 왼눈에 보이는 그림 */
    const vx = x0 + lw + (small ? 6 : 14), vw = x0 + W - vx, zr = small ? 25 : 50, bh = small ? 60 : 118, vh = H - bh; card(g, vx, top, vw, H);
    const e = small ? 5 : 10; film(g, vx + e, top + e, vw - e * 2, vh - e * 2, q ? 0 : L, q ? 0 : X); if (q) pen.text(g, '?', vx + vw / 2, top + vh * .48, small ? 38 : 70, {w: 600, halo: 8});
    pen.chip(g, small ? '왼눈에 보이는 그림' : '왼쪽 렌즈로 본 그림', vx + e + (small ? 4 : 10), top + e + (small ? 13 : 22), small ? 13 : 16, {al: 'left', c: LE, W: w});
    const bx = vx + (small ? 10 : 20), bw = vw - zr * 2 - (small ? 32 : 66), by = top + vh + (small ? 24 : 40), hh = small ? 17 : 30;
    pen.text(g, small ? '제 그림' : '왼눈 그림', bx, by - (small ? 12 : 20), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: LE}); pen.text(g, small ? '새는 그림' : '새어 든 오른눈 그림', bx + bw, by - (small ? 12 : 20), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c: RE});
    pen.box(g, bx, by, bw, hh, 4, '#e6ebf0'); if (!q) { g.save(); g.beginPath(); g.roundRect(bx, by, bw, hh, 4); g.clip(); g.fillStyle = LE; g.fillRect(bx, by, bw * L, hh); g.fillStyle = RE; g.fillRect(bx + bw * L, by, bw * X + 1, hh); g.restore(); if (L > .16) pen.text(g, `${num(L * 100)}%`, bx + bw * L / 2, by + hh / 2, small ? 13 : 17, {halo: 0, w: 600, c: '#fff'}); if (X > .16) pen.text(g, `${num(X * 100)}%`, bx + bw * (1 - X / 2), by + hh / 2, small ? 13 : 17, {halo: 0, w: 600, c: '#fff'}); else pen.text(g, `${num(X * 100)}%`, bx + bw, by + hh + (small ? 9 : 16), small ? 13 : 15, {al: 'right', halo: 0, w: 600, c: RE}); }
    else pen.text(g, '?', bx + bw / 2, by + hh / 2, small ? 14 : 20, {halo: 0, w: 600, c: C.soft});
    zoom(g, m, vx + vw - zr - (small ? 8 : 18), top + H - zr - (small ? 6 : 14), zr, s.t, s.p);
  };

  /* ── 원형 편광을 펴는 안경 ── */
  const round2 = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), t = still ? 20 : 24 * sin(m.t * .9), X = [.11, .335, .52, .695, .89].map(k => x0 + W * k), R = small ? 40 : 74, r = small ? 24 : 46, K = .3;
    card(g, x0, top, W, H);
    /* 안경의 두 겹: 막과 판이 함께 기운다 */
    const pl = (x, y, a, c, dash) => { g.beginPath(); g.ellipse(x, y, R * K, R, 0, 0, 7); g.fillStyle = dash ? 'rgba(240,196,90,.28)' : 'rgba(150,172,198,.4)'; g.fill(); g.strokeStyle = c; g.lineWidth = small ? 2.6 : 4.6; g.setLineDash([]); g.stroke(); const u = up(a); if (dash) pen.line(g, [[x - u[0] * R * K * .9, y - u[1] * R * .9], [x + u[0] * R * K * .9, y + u[1] * R * .9]], '#b8790a', small ? 2 : 3.2, [6, 5]); else both(g, x, y, u[0] * R * K * .95, u[1] * R * .9, c, small ? 2.4 : 4.2); };
    [[.3, 1, LE, '왼눈 빛'], [.76, -1, RE, '오른눈 빛']].forEach(([q, s, c, name], i) => {
      const y = top + H * q, ok = !i, line = (a, b, on) => pen.line(g, [[a, y], [b, y]], on ? (i ? 'rgba(160,58,148,.45)' : 'rgba(43,127,134,.5)') : '#d5dde3', small ? 2 : 3.4, on ? null : [4, 5]);
      line(X[0] + r, X[1], 1); line(X[1], X[3], 1); line(X[3], X[4] - (small ? 22 : 56), ok);
      spin(g, m, X[0], y, r, s, c); const u = up(s * 45 + t); pen.dot(g, X[2], y, r, '#fff'); ring(g, X[2], y, r, i ? 'rgba(160,58,148,.3)' : 'rgba(43,127,134,.35)', small ? 1.6 : 2.6); both(g, X[2], y, u[0] * r * .82, u[1] * r * .82, c, small ? 3 : 5.4);
      pl(X[1], y, t, '#b8790a', 1); pl(X[3], y, 45 + t, LE);
      const vw = small ? 62 : 128, vh = vw * .74; if (ok) { card(g, X[4] - vw / 2 - 3, y - vh / 2 - 3, vw + 6, vh + 6, 6); film(g, X[4] - vw / 2, y - vh / 2, vw, vh, 1, 0, {rad: 4}); } else { const v = small ? 9 : 17; pen.line(g, [[X[3] + R * K + (small ? 13 : 28) - v / 2, y - v / 2], [X[3] + R * K + (small ? 13 : 28) + v / 2, y + v / 2]], C.red, small ? 3 : 5); pen.line(g, [[X[3] + R * K + (small ? 13 : 28) + v / 2, y - v / 2], [X[3] + R * K + (small ? 13 : 28) - v / 2, y + v / 2]], C.red, small ? 3 : 5); pen.text(g, '막혀요', X[4], y, small ? 13.5 : 18, {halo: 0, w: 600, c: C.red}); }
      pen.text(g, name, X[0], y + r + (small ? 13 : 24), small ? 13 : 16, {halo: 0, w: 600, c});
    });
    const y = top + H - (small ? 9 : 18); if (!small) { pen.text(g, '도는 빛', X[0], top + 24, 15, {halo: 0, c: C.soft}); pen.text(g, '얇은 막', X[1], top + 24, 16, {halo: 0, w: 600, c: '#8a5a00'}); pen.text(g, '곧게 펴진 빛', X[2], top + 24, 15, {halo: 0, c: C.soft}); pen.text(g, '편광판', X[3], top + 24, 16, {halo: 0, w: 600, c: LE}); pen.text(g, '왼눈', X[4], top + 24, 16, {halo: 0, w: 600, c: LE}); }
    else { pen.text(g, '막', X[1], top + 11, 13, {halo: 0, w: 600, c: '#8a5a00'}); pen.text(g, '판', X[3], top + 11, 13, {halo: 0, w: 600, c: LE}); pen.text(g, '왼눈', X[4], top + 11, 13, {halo: 0, w: 600, c: LE}); }
    pen.chip(g, `안경을 ${num(abs(t))}° 기울임`, (X[1] + X[3]) / 2, top + H * .53, small ? 13 : 16, {c: TILT, W: w});
  };

  /* ── 스크린의 겉면 ── */
  const cloth = (g, w, h, m) => {
    const {small, ui} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, cw = (W - gap) / 2, t = still ? .8 : (m.t * .3) % 1;
    [['은막 스크린', 1], ['흰 천 스크린', 0]].forEach(([n, silver], i) => {
      const x = x0 + i * (cw + gap), sy = top + H * .53, cx = x + cw / 2; card(g, x, top, cw, H); pen.text(g, n, cx, top + (small ? 14 : 26), small ? 14 : 18, {halo: 0, w: 600});
      g.save(); g.beginPath(); g.roundRect(x, top, cw, H, small ? 8 : 12); g.clip();
      if (silver) { pen.fade(g, x, sy, cw, small ? 16 : 30, '#e7ecf1', '#a9b4bf'); for (let k = 0; k < 14; k++) pen.line(g, [[x + cw * k / 14, sy + 2], [x + cw * (k + .7) / 14, sy + 2]], 'rgba(255,255,255,.95)', small ? 1.6 : 3); }
      else { pen.fade(g, x, sy, cw, small ? 16 : 30, '#fbf6ea', '#e9dfc9'); for (let k = 0; k < 22; k++) { const X = x + cw * (k + .5) / 22, q = small ? 5 : 10; oval(g, X, sy + 1 + (k % 2) * q * .5, q, q * .72, k % 2 ? '#efe6d2' : '#fffaf0'); } }
      g.restore();
      const A = small ? 11 : 24, u = up(45), hy = top + H * (small ? .27 : .26); pen.line(g, [[cx - cw * .34, hy], [cx, sy]], GOLD, small ? 2.4 : 4.6); const p = [mix(cx - cw * .34, cx, .32), mix(hy, sy, .32)]; both(g, p[0], p[1], u[0] * A, u[1] * A, LE, small ? 2.4 : 4.4);
      if (silver) { pen.line(g, [[cx, sy], [cx + cw * .34, hy]], GOLD, small ? 2.4 : 4.6); const q = [mix(cx, cx + cw * .34, .68), mix(sy, hy, .68)]; both(g, q[0], q[1], u[0] * A, u[1] * A, LE, small ? 2.4 : 4.4); }
      else for (const [k, a] of [[-.1, 80], [.12, -30], [.36, 20]]) { const e = [cx + cw * k, hy - (small ? 0 : 0)]; pen.line(g, [[cx, sy], e], 'rgba(227,165,18,.7)', small ? 1.5 : 2.8); if (ui.ans) { const v = up(a), q = [mix(cx, e[0], .8), mix(sy, e[1], .8)]; both(g, q[0], q[1], v[0] * A * .8, v[1] * A * .8, LE, small ? 2 : 3.4); } }
      const vw = min(cw * .62, small ? 100 : 230), vh = min(H * .29, vw * .6), vy = top + H - vh - (small ? 18 : 34); film(g, cx - vw / 2, vy, vw, vh, ui.ans || silver ? (silver ? 1 : .6) : 0, ui.ans && !silver ? .5 : 0, {rad: 4}); if (!ui.ans && !silver) pen.text(g, '?', cx, vy + vh / 2, small ? 24 : 42, {w: 600, halo: 6});
      pen.text(g, silver ? '왼쪽 렌즈: 한 그림' : ui.ans ? '왼쪽 렌즈: 두 그림' : '왼쪽 렌즈: ?', cx, top + H - (small ? 9 : 17), small ? 13 : 15, {halo: 0, w: 600, c: silver ? LE : ui.ans ? C.red : C.soft});
    });
  };

  const SEE = [[.02, '또렷해요'], [.2, '조금 겹쳐요'], [.45, '많이 겹쳐요'], [.56, '반반 섞여요'], [.98, '뒤바뀌어요'], [9, '거꾸로예요']], see = x => SEE.find(k => x < k[0])[1];
  const Own = s => M.own(s.t, s.p) * 100, Leak = s => M.leak(s.t, s.p) * 100;
  const eyes = {
    k: '3D 안경', nick: '3D 안경', s: {t: 0, p: 0}, b: {t: 0, p: 0}, act: 't', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      t: {i: 1, at: [0, 0], n: '고개를 기울인 각', u: '°', min: 0, max: 90, step: 5, x0: 0, c: TILT, tag: () => ''},
      p: {i: 1, at: [0, 1], n: '두 그림의 편광', opts: ['직선', '원형'], c: KIND},
      L: {at: [1, 0], n: '제 눈의 그림', u: '%', c: GOOD, tag: () => '', f: Own, lo: () => 0, hi: () => 108, e: s => (s.p ? '기울여도 그대로예요' : `cos² ${tint(TILT, num(s.t) + '°')}`)},
      X: {at: [1, 1], n: '반대쪽에서 새는 그림', u: '%', c: LEAKC, tag: () => '', f: Leak, lo: () => 0, hi: () => 108, e: s => (s.p ? '도는 쪽이 반대라 막혀요' : `sin² ${tint(TILT, num(s.t) + '°')}`)},
      V: {at: [2, .5], n: '눈에 보이는 그림', c: FILM, tag: () => '', f: s => M.leak(s.t, s.p), fmt: v => see(v), lo: () => 0, hi: () => 1.08, e: s => (Leak(s) < 1 ? '한 그림만 보여요' : `두 그림이 ${num(Own(s))} 대 ${num(Leak(s))}`)},
    },
    l: [['t', 'L', '많이 기울수록 줄어요'], ['t', 'X'], ['p', 'X'], ['L', 'V'], ['X', 'V']],
    tick(m) { if (m.ui.sway && !m.tw) { const t = still ? 45 : m.t < .8 ? 0 : m.t < 4.4 ? 45 * ease((m.t - .8) / 3.4) : 45; if (abs(t - m.s.t) > 1e-6) { m.s.t = t; m.dirty = true; } } },
    steps: [
      {
        k: '예상', h: '한쪽 눈씩 번갈아 감으면<br>무엇이 더 많이 움직일까요?', p: '바로 앞에 꽃이 있고 멀리 산이 보여요. 왼눈으로 볼 때와 오른눈으로 볼 때 자리가 더 많이 달라지는 것은 무엇일까요?',
        s: {t: 0, p: 0}, show: [], lit: [], fix: 1, ui: {two: 1, q: 1}, ask: ['가까운 꽃', '먼 산', '둘 다 똑같이'],
        a: {h: '가까운 것일수록<br>두 눈의 그림이 달라요', show: [], ui: {two: 1}, p: ['맞아요. 왼눈에는 꽃이 오른쪽에, 오른눈에는 왼쪽에 보여요. 뇌는 이 차이로 얼마나 가까운지를 알아내요.', '산은 아주 멀어서 두 눈에 같은 자리로 보여요. 자리가 달라지는 것은 꽃이에요. 뇌는 이 차이로 거리를 알아내요.', '산은 거의 그대로인데 꽃은 왼쪽과 오른쪽으로 크게 옮겨 다녀요. 뇌는 이 차이로 거리를 알아내요.']},
        go: '영화는 어떻게 할까요?',
      },
      {
        k: '깊이', h: '두 그림이 어긋난 만큼<br>스크린 앞으로 튀어나와요', p: '왼눈 그림을 오른쪽에, 오른눈 그림을 왼쪽에 비추면 두 시선이 스크린 앞에서 만나요. 눈 사이와 똑같이 6.5 cm 어긋나면 딱 절반 거리인 5 m에 떠 보여요.',
        s: {t: 0, p: 0}, show: [], lit: [], fix: 1, ui: {depth: 1},
      },
      {
        k: '나누기', h: '렌즈마다 자기 편광의<br>그림만 통과시켜요', p: '두 그림을 서로 직각인 편광으로 겹쳐 비춰요. 왼쪽 렌즈는 왼눈 그림만, 오른쪽 렌즈는 오른눈 그림만 통과시켜요. 직각이니 반대쪽 그림은 cos²90° = 0이에요.',
        s: {t: 0, p: 0}, show: ['L', 'X'], lit: ['L', 'X'], fix: 1, ui: {div: 1},
      },
      {
        k: '기울이기', h: '고개를 기울이면<br>반대쪽 그림이 새어 들어요', p: '안경이 θ만큼 기울면 제 그림은 cos²θ만 남고 반대쪽 그림이 sin²θ만큼 새요. 20°면 12%, 45°면 두 그림이 반반이에요. 곧은 편광으로 만든 3D 영화는 고개를 세우고 봐야 해요.',
        s: {t: 0, p: 0}, show: ['L', 'X', 'V'], lit: ['t', 'L', 'X', 'V'], fix: 1, ui: {sway: 1},
      },
      {
        k: '원형', h: '돌면서 오는 빛은<br>기울여도 섞이지 않아요', p: '화살표가 빙글빙글 도는 <b>원형 편광</b>이에요. 두 그림은 도는 쪽이 서로 반대예요. 안경의 얇은 막이 도는 빛을 곧게 펴면 편광판이 하나만 골라요. 막과 판이 함께 기울어서 결과가 늘 같아요.',
        s: {t: 20, p: 1}, show: ['L', 'X', 'V'], lit: ['p', 'L', 'X', 'V'], act: 'p', fix: 1, ui: {rnd: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.p ? `원형 편광은 ${num(s.t)}° 기울여도<br>한 그림만 보여요` : s.t < 1 ? '고개를 세우면<br>한 그림만 보여요' : `${num(s.t)}° 기울이면 반대쪽 그림이<br>${num(Leak(s))}% 새어 들어요`), p: '관객의 고개를 끌어 기울여 보고 편광의 종류도 바꿔 보세요. 렌즈가 완벽하다고 본 셈이라 실제로는 조금 더 새요. <b>새는 몫 = sin²θ</b>',
        s: {t: 25, p: 0}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '직선 편광 안경을 쓰고<br>30° 기울이면 몇 % 샐까요?', p: 'sin 30° = 0.5예요. 고개를 세우면 하나도 새지 않고, 90° 기울이면 모두 새요.',
            s: {t: 30, p: 0}, b: {t: 30, p: 0}, show: [], fix: 1, ui: {q: 1}, after: {q: 0}, ask: ['25%', '33%', '50%'], ok: 0,
            yes: '맞았어요. 25%예요', yp: '렌즈와 반대쪽 그림이 벌어진 각은 90°에서 60°로 줄어요. cos²60° = sin²30° = 0.5 × 0.5 = 0.25예요.',
            why: ['', '90°에서 100%이니 각에 비례한다고 본 값이에요. 밝기는 직선으로 변하지 않았지요.', '남은 진폭의 값이에요. 밝기는 진폭을 두 번 곱해야 해요.'],
          },
          {
            h: '새는 빛이 7%를 넘지 않게<br>가장 많이 기울여 보세요', p: '7%까지는 참고 볼 만하다고 해요. 직선 편광 안경이고 한 번에 5°씩 기울일 수 있어요.',
            s: {t: 45, p: 0}, b: {t: 45, p: 0}, show: [], fix: ['p'], ui: {k: 1, q: 1}, btn: '확인', after: {q: 0, k: 0}, ok: m => m.s.t === 15,
            yes: '맞았어요. 15°예요', yp: 'sin 15° ≈ 0.26이고 두 번 곱하면 약 0.067, 곧 6.7%예요. 20°면 11.7%라서 넘어요.',
            no: ({s}) => (s.t > 15 ? `${num(s.t)}°면 ${num(Leak(s), 1)}%가 새요. 7%보다 많아요.` : `${num(s.t)}°면 ${num(Leak(s), 1)}%만 새요. 조금 더 기울여도 괜찮아요.`),
          },
          {
            h: '은막 대신 흰 천에<br>3D 영화를 비추면?', p: '3D 상영관의 스크린은 금속을 입힌 은막이에요. 이번에는 하얀 천에 비추고 같은 안경을 써요.',
            s: {t: 0, p: 0}, b: {t: 0, p: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cloth: 1}, after: {ans: 1}, ask: ['안경을 써도 겹쳐 보인다', '더 또렷한 입체로 보인다', '은막과 똑같이 보인다'], ok: 0,
            yes: '맞았어요. 겹쳐 보여요', yp: '천에서는 빛이 실올 사이를 이리저리 튕기며 흔들리는 방향이 뒤섞여요. 편광이 사라지니 렌즈가 두 그림을 나누지 못해요. 금속 겉면은 편광을 지킨 채 튕겨 내요.',
            why: ['', '밝고 하얀 것보다 흔들리는 방향을 지키는 것이 중요해요.', '색은 비슷해도 빛이 튕기는 방식이 달라요. 천은 거칠고 속까지 빛이 들어가요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = tgeo(m), u = up(m.s.t); return [{id: 't', x: G.px + u[0] * G.hr * .9, y: G.py - 12 * G.z + u[1] * G.hr * .9, r: 38}]; },
    pull(m, id, x, y) { const G = tgeo(m); m.set({t: clamp(round(atan2(x - G.px, G.py - 12 * G.z - y) / RAD / 5) * 5, 0, 90)}, 't'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.two) twoEyes(g, w, h, m); else if (ui.depth) depth(g, w, h, m); else if (ui.div) divide(g, w, h, m); else if (ui.rnd) round2(g, w, h, m); else if (ui.cloth) cloth(g, w, h, m); else tilt(g, w, h, m);
    },
  };
  /* ══ 2. 화면 ══ */
  const PLACE = ['캄캄한 방의 촛불', '가로등 아래', '저녁 거실', '교실', '환한 창가', '흐린 날 바깥', '한낮 햇빛'], LUXT = ['1', '10', '100', '500', '1,000', '10,000', '100,000'], KINDS = ['LCD', 'OLED', '판 뗀 OLED'];
  const lux = e => { const i = min(5, floor(e)), k = e - i; return exp(mix(log(M.LUX[i]), log(M.LUX[i + 1]), k)); };
  const nice = v => (v >= 1e4 ? `${num(v / 1e4, v < 1e5 ? 1 : 0)}만` : v >= 1000 ? round(v).toLocaleString('en-US') : v >= 10 ? num(v) : v >= 1 ? trim(v, 1) : trim(v, 2));
  /* 둘레의 모습 */
  const SKY = [['#141622', '#272433'], ['#1c2440', '#3b4668'], ['#c79a63', '#e9cfa4'], ['#e3e9ea', '#f4f3ea'], ['#dfe6ec', '#f7f4ee'], ['#a9b6c2', '#dbe2e8'], ['#6db7ee', '#d8effb']];
  const place = (g, x, y, w, h, E, small, rad = 12) => {
    const i = clamp(round(E), 0, 6), z = small ? .5 : 1, S = SKY[i];
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? min(rad, 8) : rad); g.clip(); pen.fade(g, x, y, w, h, S[0], S[1]);
    const glow = (X, Y, r, c) => { const q = g.createRadialGradient(X, Y, 1, X, Y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); }, lx = x + w * .12, by = y + h;
    if (i === 0) { glow(lx + 6 * z, by - 84 * z, 150 * z, 'rgba(255,190,90,.75)'); pen.box(g, lx - 6 * z, by - 62 * z, 24 * z, 62 * z, 3, '#efe6d3'); pen.line(g, [[lx + 6 * z, by - 62 * z], [lx + 6 * z, by - 72 * z]], '#5b4a3a', 2); oval(g, lx + 6 * z, by - 84 * z, 6 * z, 13 * z, '#ffc857'); oval(g, lx + 6 * z, by - 80 * z, 3 * z, 7 * z, '#fff4d0'); }
    else if (i === 1) { glow(lx + 34 * z, y + 92 * z, 190 * z, 'rgba(255,214,130,.7)'); pen.line(g, [[lx - 10 * z, by], [lx - 10 * z, y + 84 * z], [lx + 30 * z, y + 84 * z]], '#10162a', 6 * z); oval(g, lx + 34 * z, y + 90 * z, 15 * z, 8 * z, '#ffe7a8'); pen.box(g, x, by - 20 * z, w, 20 * z, 0, '#151b30'); }
    else if (i === 2) { glow(lx + 6 * z, by - 130 * z, 190 * z, 'rgba(255,238,180,.95)'); pen.line(g, [[lx + 6 * z, by], [lx + 6 * z, by - 110 * z]], '#7a5a3c', 5 * z); pen.area(g, [[lx - 16 * z, by - 150 * z], [lx + 28 * z, by - 150 * z], [lx + 42 * z, by - 104 * z], [lx - 30 * z, by - 104 * z]], '#fff0c4'); pen.box(g, x, by - 16 * z, w, 16 * z, 0, '#a87a4a'); }
    else if (i === 3) { pen.box(g, x + w * .04, y + h * .3, w * .92, h * .34, 4, '#3f6e5b'); pen.box(g, x + w * .04, y + h * .64, w * .92, 7 * z, 2, '#b98a55'); for (let k = 0; k < 3; k++) { pen.box(g, x + w * (.08 + k * .32), y + h * .05, w * .2, 9 * z, 3, '#fff'); } pen.box(g, x, by - 34 * z, w, 34 * z, 0, '#d9c19a'); }
    else if (i === 4) { for (const k of [0, 1]) { const X = x + w * (.03 + k * .73), W = w * .21; pen.box(g, X, y + h * .08, W, h * .66, 4, '#fff'); pen.fade(g, X + 6 * z, y + h * .08 + 6 * z, W - 12 * z, h * .66 - 12 * z, '#a9dcf7', '#eefaff'); pen.line(g, [[X + W / 2, y + h * .08], [X + W / 2, y + h * .74]], '#fff', 6 * z); pen.line(g, [[X, y + h * .4], [X + W, y + h * .4]], '#fff', 6 * z); } pen.box(g, x, by - 26 * z, w, 26 * z, 0, '#d8bd94'); }
    else { if (i === 6) { glow(lx + 10 * z, y + 62 * z, 150 * z, 'rgba(255,246,190,1)'); pen.dot(g, lx + 10 * z, y + 62 * z, 30 * z, '#ffd94d'); } const c = i === 6 ? 'rgba(255,255,255,.95)' : '#c3cdd6'; for (const [a, b, s] of i === 6 ? [[.84, .2, 1]] : [[.14, .2, 1.3], [.5, .1, 1.5], [.86, .24, 1.3]]) for (const [p, q, r] of [[-34, 4, 20], [0, -6, 28], [32, 4, 21]]) oval(g, x + w * a + p * s * z, y + h * b + q * s * z, r * s * z, r * s * .8 * z, c); pen.fade(g, x, by - 54 * z, w, 54 * z, i === 6 ? '#8fc873' : '#93a78c', i === 6 ? '#74b25c' : '#7c9076'); }
    g.restore();
  };
  /* 화면 속 밤 사진. 검은 곳에는 바깥 빛이 덮인다 */
  const night = (g, x, y, w, h, k, E, o = {}) => {
    const z = w / 100, R = M.black(k, E) / (M.WHITE + M.refl(k, E)), L = M.level(R), Q = (v, a, b) => (((v * 9301 + 49297) % 233280) / 233280) * (b - a) + a;
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 7 * z); g.clip(); g.fillStyle = '#000'; g.fillRect(x, y, w, h);
    for (let i = 1; i < 26; i++) pen.dot(g, x + Q(i * 71, 4, 96) * z, y + Q(i * 133, .04, .55) * h, Q(i * 37, .5, 1.3) * z, '#dfe8ff');
    pen.dot(g, x + 70 * z, y + 34 * z, 13 * z, '#fff6d2'); pen.dot(g, x + 64.5 * z, y + 31 * z, 11.5 * z, '#000');
    const by = y + h; pen.area(g, [[x, by - 30 * z], [x + 32 * z, by - 44 * z], [x + 58 * z, by - 26 * z], [x + 100 * z, by - 20 * z], [x + 100 * z, by], [x, by]], '#1f5a4c');
    pen.area(g, [[x + 25 * z, by - 88 * z], [x + 37 * z, by - 88 * z], [x + 41 * z, by - 36 * z], [x + 21 * z, by - 36 * z]], '#f3f1ea'); pen.area(g, [[x + 24 * z, by - 74 * z], [x + 38 * z, by - 74 * z], [x + 39 * z, by - 60 * z], [x + 23 * z, by - 60 * z]], '#d9473f'); pen.box(g, x + 25 * z, by - 98 * z, 12 * z, 10 * z, 1, '#ffd75a'); pen.area(g, [[x + 23 * z, by - 98 * z], [x + 31 * z, by - 106 * z], [x + 39 * z, by - 98 * z]], '#d9473f');
    pen.area(g, [[x + 37 * z, by - 95 * z], [x + 100 * z, by - 112 * z], [x + 100 * z, by - 78 * z], [x + 37 * z, by - 90 * z]], 'rgba(255,215,90,.5)');
    /* 되돌아온 바깥 빛 */
    g.globalCompositeOperation = 'screen'; g.fillStyle = `rgb(${L},${L},${L})`; g.fillRect(x, y, w, h);
    if (k === 2) { const a = min(1, L / 200); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; for (const X of [6, 66]) { pen.box(g, x + X * z, y + 12 * z, 28 * z, h * .5, 2, 'rgba(255,255,255,.42)'); pen.line(g, [[x + (X + 14) * z, y + 12 * z], [x + (X + 14) * z, y + 12 * z + h * .5]], 'rgba(90,100,115,.35)', 2 * z); } const cy = y + h * .6; oval(g, x + 50 * z, cy, 17 * z, 22 * z, 'rgba(40,46,58,.5)'); g.beginPath(); g.ellipse(x + 50 * z, by + 4 * z, 42 * z, h * .27, 0, PI, TAU); g.fillStyle = 'rgba(40,46,58,.5)'; g.fill(); }
    g.restore();
  };
  const phone = (g, cx, cy, h, k, E, o = {}) => {
    const w = h * .52, b = max(3, h * .022); g.save(); g.shadowColor = 'rgba(20,26,40,.4)'; g.shadowBlur = h * .07; g.shadowOffsetY = h * .02; pen.box(g, cx - w / 2 - b, cy - h / 2 - b, w + b * 2, h + b * 2, h * .06, '#23272f'); g.restore();
    if (o.q) { pen.box(g, cx - w / 2, cy - h / 2, w, h, h * .04, '#3a404c'); pen.text(g, '?', cx, cy, h * .3, {halo: 0, w: 600, c: '#fff'}); } else night(g, cx - w / 2, cy - h / 2, w, h, k, E);
    if (o.peel) { /* 떼어 낸 편광판 */ const X = cx + w * .62, Y = cy + h * .02; pen.area(g, [[X, Y - h * .4], [X + w * .56, Y - h * .47], [X + w * .56, Y + h * .4], [X, Y + h * .47]], 'rgba(58,68,84,.72)'); pen.line(g, [[X, Y - h * .4], [X + w * .56, Y - h * .47], [X + w * .56, Y + h * .4], [X, Y + h * .47], [X, Y - h * .4]], 'rgba(255,255,255,.8)', 1.6); }
    return w;
  };
  /* 두 화면을 나란히 */
  const pair = (g, w, h, m, A) => {
    const {small, fs} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, cw = (W - gap) / 2, ph = H * (small ? .66 : .72);
    A.forEach(([k, E, t, o = {}], i) => { const x = x0 + i * (cw + gap); card(g, x, top, cw, H, small ? 8 : 12); place(g, x, top, cw, H, E, small); const cx = x + cw * (o.peel ? .41 : .5); phone(g, cx, top + H * (small ? .43 : .44), ph, k, lux(E), o); if (o.peel) pen.chip(g, '편광판', cx + ph * .52 * (small ? .8 : .9), top + H * .44, small ? 13 : 15, {c: KIND, W: w}); pen.chip(g, t, x + cw / 2, top + H - (small ? 14 : 25), small ? 13 : fs, {c: o.c || C.ink, W: w}); });
  };
  const nat = (g, x, y, r, c, w) => { for (let i = 0; i < 4; i++) { const u = up(i * 45 + 10); both(g, x, y, u[0] * r, u[1] * r, c, w); } };

  /* ── 화면 속에 갇히는 빛 ── */
  const slab = (g, x, y, w, t, c, e, small) => { const k = small ? 10 : 24, d = small ? 7 : 15; pen.area(g, [[x + k, y - d], [x + w, y - d], [x + w - k, y + d], [x, y + d]], c); pen.line(g, [[x + k, y - d], [x + w, y - d], [x + w - k, y + d], [x, y + d], [x + k, y - d]], e, small ? 1.2 : 1.8); pen.area(g, [[x, y + d], [x + w - k, y + d], [x + w - k, y + d + (small ? 3 : 6)], [x, y + d + (small ? 3 : 6)]], e); if (t) pen.text(g, t, x + w - k - (small ? 6 : 16), y, small ? 13 : 16, {al: 'right', halo: 0, w: 600, c: C.ink}); };
  const trap = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), Y = k => top + H * k, y1 = Y(.34), y2 = Y(.6), y3 = Y(.88), y0 = Y(.05), sl = W * (small ? .3 : .3) / (y3 - y0), xm = x0 + W * (small ? .43 : .43), D = y => xm - (y3 - y) * sl, U = y => xm + (y3 - y) * sl, r = small ? 13 : 27, wd = small ? 3 : 6;
    card(g, x0, top, W, H);
    slab(g, x0 + W * .03, y3, W * .94, small ? '금속' : '거울 같은 금속', '#c9d1d9', '#8d9aa6', small);
    pen.line(g, [[D(y2), y2], [xm, y3 - (small ? 3 : 6)]], GOLD, wd * .8); pen.line(g, [[xm, y3 - (small ? 3 : 6)], [U(y2), y2]], GOLD, wd * .8);
    slab(g, x0 + W * .03, y2, W * .94, '얇은 막', 'rgba(240,200,100,.55)', '#c99a35', small);
    pen.line(g, [[D(y1), y1], [D(y2), y2]], GOLD, wd * .8); pen.line(g, [[U(y2), y2], [U(y1), y1 + (small ? 6 : 13)]], GOLD, wd * .8);
    slab(g, x0 + W * .03, y1, W * .94, '편광판', 'rgba(150,168,192,.72)', '#5b6a80', small);
    const e = [D(y0 + 4), y0 + 4]; pen.line(g, [e, [D(y1), y1]], GOLD, wd * 1.3);
    pen.line(g, [[U(y1) - r * .4, y1 - r * .4], [U(y1) + r * .4, y1 + r * .4]], C.red, small ? 3 : 6); pen.line(g, [[U(y1) + r * .4, y1 - r * .4], [U(y1) - r * .4, y1 + r * .4]], C.red, small ? 3 : 6);
    /* 달리는 빛 */
    if (!still) { const T = (m.t * .28) % 1.25, a = [[D(y0), y0], [D(y1), y1], [D(y2), y2], [xm, y3 - 5], [U(y2), y2], [U(y1), y1]], L = [0]; for (let i = 1; i < 6; i++) L.push(L[i - 1] + hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); const s = T * L[5]; for (let i = 1; i < 6; i++) if (s <= L[i] && s >= L[i - 1]) { const k = (s - L[i - 1]) / (L[i] - L[i - 1]); pen.dot(g, mix(a[i - 1][0], a[i][0], k), mix(a[i - 1][1], a[i][1], k), small ? 6 : 11, 'rgba(255,196,40,.45)'); pen.dot(g, mix(a[i - 1][0], a[i][0], k), mix(a[i - 1][1], a[i][1], k), small ? 3.6 : 6.4, '#fff3c4'); } }
    /* 구간마다 흔들리는 모습 */
    const sx = small ? 24 : 52, a = Y(.17), b = (y1 + y2) / 2 + (small ? 1 : 3), c = (y2 + y3) / 2 + (small ? 1 : 3), fz = small ? 13 : 16, lab = (t, x, y, al, col) => pen.text(g, t, x, y, fz, {al, halo: 0, w: 600, c: col});
    nat(g, D(a) + sx, a, r * .8, LUXC, small ? 1.4 : 2.2); lab('바깥 빛', D(a) + sx + r + (small ? 4 : 10), a, 'left', LUXC);
    both(g, D(b) - sx, b, 0, -r * .85, LE, small ? 2.8 : 5); lab('세로', D(b) - sx - r * .5 - (small ? 3 : 8), b, 'right', LE);
    spin(g, m, D(c) - sx, c, r * .85, 1, LE); lab(small ? '돌아요' : '오른쪽으로 돌아요', D(c) - sx - r - (small ? 3 : 8), c, 'right', LE);
    spin(g, m, U(c) + sx, c, r * .85, -1, RE); lab(small ? '거꾸로' : '거꾸로 돌아요', U(c) + sx + r + (small ? 3 : 8), c, 'left', RE);
    both(g, U(b) + sx, b, r * .85, 0, RE, small ? 2.8 : 5); lab(small ? '가로' : '가로가 되었어요', U(b) + sx + r + (small ? 3 : 8), b, 'left', RE);
    pen.text(g, '막혀요', U(y1) + (small ? 6 : 8), y1 - (small ? 18 : 36), small ? 13.5 : 18, {halo: 0, w: 600, c: C.red, al: 'left'});
  };

  /* ── 거울 속 나사 ── */
  const screw = (g, x, y, z, s) => {
    /* s 가 1 이면 오른나사가 오른쪽을 보고 있다. -1 은 거울에 비친 모습 */
    g.save(); g.translate(x, y); g.scale(s * z, z); const L = 190, r = 25;
    const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, '#8d99a5'); q.addColorStop(.35, '#eef2f5'); q.addColorStop(1, '#75828f');
    pen.area(g, [[-L + 30, -r], [-26, -r], [0, 0], [-26, r], [-L + 30, r]], q); for (let i = 0; i < 9; i++) { const X = -L + 46 + i * 14.4; pen.line(g, [[X - 6, -r], [X + 6, r]], '#5f6c79', 4); pen.line(g, [[X - 1.5, -r], [X + 10.5, r]], 'rgba(255,255,255,.75)', 2); }
    pen.area(g, [[-L + 30, -r - 4], [-L + 30, r + 4], [-L + 12, r + 22], [-L, r + 22], [-L, -r - 22], [-L + 12, -r - 22]], q); pen.line(g, [[-L, -r - 22], [-L, r + 22]], '#66727e', 3); g.restore();
  };
  const flip = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), cx = x0 + W / 2, z = small ? .62 : 1.3, y = top + H * .29, g1 = small ? 14 : 34;
    card(g, x0, top, W, H); g.save(); g.beginPath(); g.roundRect(x0, top, W, H, small ? 8 : 12); g.clip(); pen.fade(g, cx, top, W / 2, H * .58, '#e3eef6', '#d3e2ee'); g.restore();
    pen.box(g, cx - (small ? 2 : 4), top + H * .03, small ? 4 : 8, H * .54, 2, '#8fa5b8'); screw(g, cx - g1, y, z, 1); g.save(); g.globalAlpha = .72; screw(g, cx + g1, y, z, -1); g.restore();
    const ty = top + H * .53; pen.text(g, '오른나사', x0 + W * .25, ty, small ? 13.5 : 18, {halo: 0, w: 600, c: LE}); pen.text(g, '거울 속에서는 왼나사', x0 + W * .75, ty, small ? 13.5 : 18, {halo: 0, w: 600, c: RE});
    /* 빛도 마찬가지 */
    const yy = top + H * (small ? .75 : .76), r = small ? 17 : 34, X = [.1, .36, .62, .86].map(k => x0 + W * k), lab = (t, x, c) => pen.text(g, t, x, yy + r + (small ? 11 : 20), small ? 13 : 16, {halo: 0, w: 600, c});
    pen.line(g, [[x0 + (small ? 8 : 18), top + H * .59], [x0 + W - (small ? 8 : 18), top + H * .59]], C.line, 1.4);
    spin(g, m, X[0], yy, r, 1, LE); lab(small ? '들어온 빛' : '금속에 닿는 빛', X[0] + (small ? 6 : 12), LE); spin(g, m, X[1], yy, r, -1, RE); lab('튕긴 빛', X[1], RE); ring(g, X[2], yy, r, 'rgba(160,58,148,.3)', small ? 1.6 : 2.6); both(g, X[2], yy, r * .85, 0, RE, small ? 2.8 : 5); lab('막을 지난 빛', X[2], RE);
    g.save(); g.beginPath(); g.arc(X[3], yy, r, 0, 7); g.fillStyle = 'rgba(150,168,192,.72)'; g.fill(); g.restore(); ring(g, X[3], yy, r, '#5b6a80', small ? 2 : 3.4); both(g, X[3], yy, 0, -r * .8, LE, small ? 2.4 : 4.4); lab(small ? '판: 막음' : '편광판: 막아요', X[3], C.red);
    [['튕김', 0], ['막', 1], ['', 2]].forEach(([t, i]) => { const a = X[i] + r + (small ? 5 : 14), b = X[i + 1] - r - (small ? 5 : 14); pen.arrow(g, a, yy, b, yy, C.soft, small ? 2 : 3); if (t && !small) pen.text(g, t, (a + b) / 2, yy - 17, 15, {halo: 0, c: C.soft}); });
  };

  /* ── 편광판 만들기 ── */
  const Q = (v, a, b) => { const k = sin(v * 127.1 + 11.7) * 43758.5453; return a + (k - floor(k)) * (b - a); };
  const make = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), t = still ? 9 : m.t % 12, q = ease((t - 1.2) / 3), d = ease((t - 4.6) / 1.6), fw = W * mix(.26, .7, q), fh = H * mix(.46, .33, q), cx = x0 + W / 2, cy = top + H * .33, on = clamp((t - 6.4) * 2, 0, 1);
    card(g, x0, top, W, H);
    /* 필름 */
    pen.box(g, cx - fw / 2, cy - fh / 2, fw, fh, 4, `rgba(${round(mix(232, 120, d))},${round(mix(238, 126, d))},${round(mix(242, 138, d))},.95)`);
    g.save(); g.beginPath(); g.rect(cx - fw / 2, cy - fh / 2, fw, fh); g.clip(); const n = small ? 22 : 34;
    for (let i = 0; i < n; i++) {
      const X = cx + Q(i, -.5, .5) * fw, Y = cy + Q(i + 90, -.48, .48) * fh, a = Q(i + 200, -1.4, 1.4) * (1 - q) ** 1.5, L = (small ? 34 : 74) * mix(.75, 1.5, q), P = [], u = [cos(a), sin(a)]; for (let k = 0; k <= 16; k++) { const s = (k / 16 - .5) * L, f = sin(k * 1.1 + i) * (small ? 5 : 11) * (1 - q) ** .8; P.push([X + u[0] * s - u[1] * f, Y + u[1] * s + u[0] * f]); }
      pen.line(g, P, d > .5 ? '#f1f5f8' : '#5f8fb8', small ? 1.6 : 2.8); if (d > .02) for (let k = 2; k <= 14; k += 3) pen.dot(g, P[k][0], P[k][1], (small ? 2 : 4) * d, '#7a3b1d');
    }
    g.restore();
    for (const s of [-1, 1]) { const X = cx + s * (fw / 2 + (small ? 5 : 10)); pen.box(g, X - (small ? 5 : 11), cy - fh / 2 - 8, small ? 10 : 22, fh + 16, small ? 4 : 8, '#8d9aa6'); pen.box(g, X - (small ? 2 : 5), cy - fh / 2 - 8, small ? 3 : 6, fh + 16, 2, 'rgba(255,255,255,.5)'); if (q < .98 || still) pen.arrow(g, X + s * (small ? 9 : 20), cy, X + s * (small ? 26 : 62), cy, C.ink, small ? 3 : 5); }
    pen.chip(g, t < 1.2 ? '엉킨 사슬 분자' : t < 4.6 ? '길게 늘여요' : t < 6.4 ? '아이오딘으로 물들여요' : '사슬을 따라 전자가 움직여요', cx, top + (small ? 14 : 24), small ? 13 : 16, {W: w});
    /* 두 빛 */
    const y = top + H * .79, L = W * (small ? .47 : .46);
    [[x0 + W * .02, 1, RE, small ? '나란하면 삼켜요' : '사슬에 나란한 빛은 삼켜요'], [x0 + W * .51, 0, LE, small ? '수직이면 지나가요' : '사슬에 수직인 빛은 지나가요']].forEach(([X, par, c, tx]) => {
      const a = X + (small ? 10 : 24), b = X + L - (small ? 10 : 24), mid = (a + b) / 2, r = small ? 10 : 21; g.save(); g.globalAlpha = mix(.3, 1, on); pen.line(g, [[a, y], [mid, y]], GOLD, small ? 3.4 : 6); if (!par) pen.arrow(g, mid, y, b, y, GOLD, small ? 3.4 : 6); const z = small ? 7 : 13, hh = small ? 17 : 34;
      pen.box(g, mid - z, y - hh, z * 2, hh * 2, 3, '#7b8292'); for (let k = -2; k < 3; k++) pen.line(g, [[mid - z + 2, y + k * hh * .38], [mid + z - 2, y + k * hh * .38]], '#f1f5f8', small ? 1.4 : 2.4);
      const p = mix(a, mid, .42), v = par ? [r, 0] : [0, -r]; pen.dot(g, p, y, r + (small ? 3 : 6), '#fff'); ring(g, p, y, r + (small ? 3 : 6), c, small ? 1.4 : 2); both(g, p, y, v[0], v[1], c, small ? 2.6 : 4.6); if (!par) { const e = mix(mid, b, .5); pen.dot(g, e, y, r + (small ? 3 : 6), '#fff'); ring(g, e, y, r + (small ? 3 : 6), c, small ? 1.4 : 2); both(g, e, y, 0, -r, c, small ? 2.6 : 4.6); } else pen.text(g, small ? '0' : '사라져요', mix(mid, b, .55), y, small ? 14 : 17, {halo: 0, w: 600, c: C.red}); g.restore();
      pen.text(g, tx, mid, top + H - (small ? 10 : 19), small ? 13 : 16, {halo: 0, w: 600, c});
    });
  };

  /* ── LCD 의 세 칸 ── */
  const gray = (g, w, h, m) => {
    const {small} = m, {x0, top, H, W} = frame(m), t = still ? 3 : m.t % 13, G = t < 1.6 ? 0 : t < 3 ? 30 * ease((t - 1.6) / 1.2) : t < 6.4 ? 30 : t < 8 ? 30 + 60 * ease((t - 6.4) / 1.4) : t < 10.6 ? 90 : 90 - 60 * ease((t - 10.6) / 1.4), A = [90, G, 0], N = ['빨강', '초록', '파랑'], gap = small ? 5 : 12, sw = W * (small ? .25 : .26), cw = (W - sw - gap * 3) / 3;
    A.forEach((a, i) => {
      const I = M.pixel(a), x = x0 + i * (cw + gap), L = M.level(I), c = [0, 0, 0]; c[i] = L; const tc = [C.red, '#1f7f4c', '#2360c4'][i];
      card(g, x, top, cw, H, small ? 8 : 12); const e = small ? 6 : 14, ph = H * .42; pen.box(g, x + e, top + (small ? 26 : 46), cw - e * 2, ph, small ? 5 : 9, '#0d1016'); pen.box(g, x + e + 3, top + (small ? 29 : 49), cw - e * 2 - 6, ph - 6, small ? 4 : 7, `rgb(${c.join(',')})`);
      pen.text(g, `${N[i]} 칸`, x + cw / 2, top + (small ? 14 : 25), small ? 13.5 : 18, {halo: 0, w: 600, c: tc}); const s = `${num(I * 100)}%`; pen.text(g, s, x + cw / 2, top + (small ? 26 : 46) + ph / 2, small ? 15 : 24, {halo: 0, w: 600, c: '#fff'});
      /* 액정이 돌린 흔들림과 앞 편광판의 가로축 */
      const r = min(H * .13, cw * .3), cx = x + cw / 2, cy = top + (small ? 26 : 46) + ph + r + (small ? 9 : 20), u = up(a); pen.dot(g, cx, cy, r, 'rgba(150,168,192,.3)'); ring(g, cx, cy, r, '#5b6a80', small ? 1.6 : 2.6); pen.line(g, [[cx - r, cy], [cx + r, cy]], '#5b6a80', small ? 1.2 : 1.8, [4, 4]); pen.line(g, [[cx, cy - r], [cx, cy + r]], 'rgba(91,106,128,.35)', 1.2); both(g, cx, cy, u[0] * r * .86, u[1] * r * .86, LUXC, small ? 2.6 : 4.6);
      pen.text(g, small ? `${num(a)}°` : `${num(a)}° 돌림`, cx, top + H - (small ? 12 : 24), small ? 13.5 : 17, {halo: 0, w: 600, c: LUXC});
    });
    const x = x0 + W - sw, L = M.level(M.pixel(G)), nm = L < 60 ? '빨강' : L < 185 ? '주황' : '노랑'; card(g, x, top, sw, H, small ? 8 : 12); pen.text(g, small ? '섞은 색' : '섞어서 보이는 색', x + sw / 2, top + (small ? 14 : 25), small ? 13.5 : 16, {halo: 0, w: 600, c: C.soft});
    const r = min(sw * .33, H * .24), cx = x + sw / 2, cy = top + H * .5; pen.dot(g, cx, cy, r, `rgb(255,${L},0)`); oval(g, cx - r * .34, cy - r * .4, r * .26, r * .16, 'rgba(255,255,255,.4)', -.6); pen.text(g, nm, cx, top + H - (small ? 24 : 46), small ? 15 : 22, {halo: 0, w: 600, c: ['#c03522', '#b45f00', '#8a7400'][L < 60 ? 0 : L < 185 ? 1 : 2]});
  };

  /* ── 옆에서 자른 화면과 되돌아오는 빛 ── */
  const LAYERS = [[['앞 유리', '#dcebf2'], ['편광판', '#9aa8bc'], ['액정과 색 칸', '#cfe3cf'], ['편광판', '#9aa8bc'], ['뒷조명', '#fff3c9']], [['앞 유리', '#dcebf2'], ['편광판', '#9aa8bc'], ['얇은 막', '#f0d28a'], ['빛나는 칸', '#f4c7d8'], ['금속', '#c3ccd4']], [['앞 유리', '#dcebf2'], ['빛나는 칸', '#f4c7d8'], ['금속', '#c3ccd4']]];
  const section = (g, m, x, y, w, h, k) => {
    const {small} = m, L = LAYERS[k], lh = min(small ? 21 : 38, h * .5 / 5), y0 = y + h - lh * L.length - (small ? 8 : 18), e = small ? 7 : 16, xa = x + w * .47, dx = w * .26;
    card(g, x, y, w, h, small ? 8 : 12); L.forEach(([t, c], i) => { pen.box(g, x + e, y0 + i * lh, w - e * 2, lh - 2, 3, c); });
    const top = y + (small ? 25 : 48), dy = y0 - top, W = small ? 12 : 24; pen.line(g, [[xa - dx, top], [xa, y0]], GOLD, W * .78);
    const front = small ? 3.4 : 6.4; pen.arrow(g, xa + 3, y0, xa + dx, top + dy * .06, GOLD, front);
    if (k === 2) { const z = y0 + lh * 2; pen.line(g, [[xa, y0], [xa + lh * 2 * dx / dy, z]], 'rgba(227,165,18,.85)', W * .6); pen.arrow(g, xa + lh * 2 * dx / dy, z, xa + lh * 4 * dx / dy + dx * .8, top + dy * .24, GOLD, W * .55); } else { const z = lh * (k ? 4 : 2); const p = [xa + z * .5 * dx / dy, y0 + z * .5]; pen.line(g, [[xa, y0], [xa + z * .5 * dx / dy, y0 + z * .5]], 'rgba(227,165,18,.7)', W * .5); }
    L.forEach(([t], i) => pen.text(g, t, x + e + (small ? 5 : 10), y0 + (i + .5) * lh - 1, small ? 13 : 15, {al: 'left', halo: 3, c: C.ink}));
    pen.text(g, small ? `${num(M.rho(k) * 100)}% 되돌아와요` : `바깥 빛의 ${num(M.rho(k) * 100)}%가 되돌아와요`, x + w / 2, y + (small ? 13 : 25), small ? 13 : 17, {halo: 0, w: 600, c: k === 2 ? C.red : LUXC});
  };
  const outside = (g, w, h, m) => {
    const {small, s, ui, fs} = m, {x0, top, H, W} = frame(m), lw = W * (small ? .52 : .56), gap = small ? 6 : 14; card(g, x0, top, lw, H, small ? 8 : 12); place(g, x0, top, lw, H, s.E, small); phone(g, x0 + lw / 2, top + H * (small ? .45 : .46), H * (small ? .74 : .78), s.k, lux(s.E));
    pen.chip(g, PLACE[clamp(round(s.E), 0, 6)], x0 + lw / 2, top + H - (small ? 13 : 22), small ? 13 : fs, {c: LUXC, W: w}); section(g, m, x0 + lw + gap, top, W - lw - gap, H, s.k);
  };
  /* ── 검은 곳과 흰 곳의 밝기 ── */
  const bars = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, cw = (W - gap) / 2, E = lux(s.E);
    [1, 2].forEach((k, i) => {
      const x = x0 + i * (cw + gap), pw = cw * (small ? .5 : .5), col = i ? C.red : GOOD, ph = min(H * .74, pw * 1.6); card(g, x, top, cw, H, small ? 8 : 12); place(g, x, top, pw, H, s.E, small); phone(g, x + pw / 2, top + H * .45, ph, k, E); pen.chip(g, i ? '판 뗀 화면' : '판 붙인 화면', x + pw / 2, top + H - (small ? 13 : 23), small ? 13 : 15, {W: w, c: col});
      const V = [M.WHITE + M.refl(k, E), M.black(k, E)], bx = x + pw + (small ? 12 : 26), bw = (cw - pw - (small ? 24 : 52)) / 2 - (small ? 4 : 8), yb = top + H - (small ? 24 : 44), hh = H * (small ? .5 : .55);
      V.forEach((v, j) => { const X = bx + j * (bw + (small ? 8 : 16)), q = hh * v / 700; pen.box(g, X, yb - q, bw, q, 3, j ? '#3a4150' : '#f0c23c'); pen.text(g, num(v), X + bw / 2, yb - q - (small ? 9 : 16), small ? 13 : 18, {halo: 0, w: 600}); pen.text(g, j ? (small ? '검정' : '검은 곳') : small ? '하양' : '흰 곳', X + bw / 2, yb + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); });
      pen.line(g, [[bx - 4, yb], [bx + bw * 2 + (small ? 12 : 20), yb]], '#8b97a2', 1.6); pen.text(g, `${num(M.contrast(k, E))}배`, bx + bw + (small ? 4 : 8), top + (small ? 16 : 30), small ? 17 : 28, {halo: 0, w: 600, c: col});
    });
  };
  /* ── 화면이 낸 빛 ── */
  const emit = (g, w, h, m) => {
    const {small, ui} = m, {x0, top, H, W} = frame(m), gap = small ? 6 : 14, cw = (W - gap) / 2;
    ['판 붙인 화면', '판 뗀 화면'].forEach((n, i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, yb = top + H * .84, yp = top + H * .47, r = small ? 13 : 27, up0 = top + H * .2; card(g, x, top, cw, H, small ? 8 : 12); pen.text(g, n, cx, top + (small ? 14 : 26), small ? 14 : 18, {halo: 0, w: 600});
      pen.box(g, x + cw * .1, yb - (small ? 12 : 24), cw * .8, small ? 22 : 42, 5, '#f4c7d8'); pen.text(g, '빛나는 칸', cx, yb - (small ? 1 : 3), small ? 13 : 16, {halo: 0, w: 600});
      const y1 = yb - (small ? 14 : 28); if (!i) { pen.line(g, [[cx, y1], [cx, yp]], GOLD, small ? 14 : 28); pen.arrow(g, cx, yp, cx, up0, GOLD, small ? 7 : 14); pen.box(g, x + cw * .1, yp - (small ? 7 : 13), cw * .8, small ? 14 : 26, 4, 'rgba(130,146,170,.92)'); pen.text(g, '편광판', x + cw * .14, yp, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: '#fff'}); both(g, cx + (small ? 26 : 56), top + H * .3, 0, -r * .8, LE, small ? 2.6 : 4.6); pen.text(g, '50', cx - (small ? 16 : 34), top + H * .3, small ? 15 : 24, {al: 'right', halo: 0, w: 600, c: LUXC}); }
      else if (ui.ans) { pen.arrow(g, cx, y1, cx, up0, GOLD, small ? 14 : 28); nat(g, cx + (small ? 32 : 66), top + H * .3, r * .8, LUXC, small ? 1.4 : 2.2); pen.text(g, '100', cx - (small ? 20 : 42), top + H * .3, small ? 15 : 24, {al: 'right', halo: 0, w: 600, c: GOOD}); } else { pen.line(g, [[cx, y1], [cx, yp]], GOLD, small ? 14 : 28); pen.text(g, '?', cx, top + H * .31, small ? 28 : 54, {halo: 0, w: 600}); }
      const ym = (y1 + yp) / 2 + (small ? 3 : 6); nat(g, cx + (small ? 32 : 66), ym, r * .8, LUXC, small ? 1.4 : 2.2); pen.text(g, '100', cx - (small ? 20 : 42), ym, small ? 15 : 24, {al: 'right', halo: 0, w: 600, c: LUXC});
    });
  };

  /* 둘레 밝기를 바꿀 때의 작은 그래프: 가로와 세로 모두 한 칸이 10배인 눈금 */
  const logPic = (f, lo, hi, c) => (g, w, h, m) => {
    if (m.act !== 'E') return false;
    const y = v => h - 8 - (h - 16) * (clamp(log(v), log(lo), log(hi)) - log(lo)) / (log(hi) - log(lo)), x = e => 8 + (w - 16) * log(lux(e)) / log(1e5), P = []; for (let d = lo; d <= hi * 1.01; d *= 10) pen.line(g, [[8, y(d)], [w - 8, y(d)]], '#e3e9ee', 1.2); for (let i = 0; i <= 60; i++) P.push([x(i / 10), y(f({...m.s, E: i / 10}))]);
    pen.line(g, [[8, 5], [8, h - 8]], C.line, 1.6); pen.line(g, P, c, 3); const B = [x(m.b.E), y(f(m.b))], A = [x(m.s.E), y(f(m.s))]; if (hypot(A[0] - B[0], A[1] - B[1]) > 1) { pen.dot(g, B[0], B[1], 5.2, '#7c8893'); pen.dot(g, B[0], B[1], 3.2, '#fff'); } pen.dot(g, A[0], A[1], 7, '#fff'); pen.dot(g, A[0], A[1], 5.2, c);
  };
  const Rf = s => M.refl(s.k, lux(s.E)), Bf = s => M.black(s.k, lux(s.E)), Cf = s => M.contrast(s.k, lux(s.E));
  const panel = {
    k: '화면', nick: '화면의 편광판', s: {k: 1, E: 4}, b: {k: 1, E: 4}, act: 'E', cols: '1.15fr 1.05fr 1.1fr 1.05fr',
    n: {
      k: {i: 1, at: [0, 0], n: '화면의 종류', opts: ['LCD', 'OLED', '판 뗌'], c: KIND},
      E: {i: 1, at: [0, 1], n: '둘레의 밝기', u: 'lx', min: 0, max: 6, step: 1, x0: 0, fmt: v => LUXT[clamp(round(v), 0, 6)], c: LUXC, tag: () => ''},
      R: {at: [1, 1], n: '되돌아온 바깥 빛', u: 'cd/m²', c: C.red, tag: () => '', f: Rf, fmt: nice, pic: logPic(Rf, .01, 1e5, C.red), e: s => `${num(M.rho(s.k) * 100)}% × ${tint(LUXC, LUXT[clamp(round(s.E), 0, 6)])} ÷ π`},
      B: {at: [2, .5], n: '검은 곳의 밝기', u: 'cd/m²', c: '#3a4150', tag: () => '', f: Bf, fmt: nice, pic: logPic(Bf, .01, 1e5, '#3a4150'), e: s => (s.k ? '화소를 끄니 바깥 빛뿐' : `${tint(C.red, nice(Rf(s)))} + 새는 빛 0.5`)},
      C: {at: [3, .5], n: '흰 곳 ÷ 검은 곳', u: '배', c: GOOD, tag: () => '', f: Cf, fmt: nice, pic: logPic(Cf, 1, 1e5, GOOD), e: s => `(500 + ${tint(C.red, nice(Rf(s)))}) ÷ ${nice(Bf(s))}`},
    },
    l: [['k', 'B', '뒷조명이 새는 몫'], ['k', 'R'], ['E', 'R'], ['R', 'B'], ['B', 'C', '클수록 또렷해요']],
    steps: [
      {
        k: '예상', h: 'OLED 휴대폰에서<br>편광판을 떼어 내면?', p: '요즘 휴대폰 화면은 칸마다 스스로 빛을 내요. 그런데도 앞에 편광판이 붙어 있어요. 환한 창가에서 이 판을 떼면 밤 사진이 어떻게 보일까요?',
        s: {k: 1, E: 4}, show: [], lit: [], fix: 1, ui: {pair: 1, q: 1}, ask: ['훨씬 또렷해진다', '거울처럼 번쩍인다', '달라지지 않는다'],
        a: {h: '화면이 거울이 되어<br>밤하늘이 뿌옇게 돼요', show: [], ui: {pair: 1}, p: ['막는 판을 뗐으니 그럴 것 같지요. 그런데 화면 속 금속이 창과 얼굴을 비춰서 검은 곳이 뿌옇게 돼요.', '맞아요. 화면 속에는 거울 같은 금속이 있어요. 창과 얼굴이 비쳐서 검은 곳이 뿌옇게 돼요.', '화면 속에는 거울 같은 금속이 있어요. 창과 얼굴이 비쳐서 검은 곳이 뿌옇게 돼요.']},
        go: '판이 무엇을 할까요?',
      },
      {
        k: '가두기', h: '들어온 바깥 빛이<br>나가지 못하고 갇혀요', p: '바깥 빛은 편광판에서 세로로 흔들리는 빛만 남고, 얇은 막을 지나 도는 빛이 돼요. 금속에서 튕겨 막을 또 지나면 가로로 흔들려서 편광판에 막혀요.',
        s: {k: 1, E: 4}, show: [], lit: [], fix: 1, ui: {trap: 1},
      },
      {
        k: '뒤집힘', h: '거울에 비친 나사는<br>거꾸로 감겨 있어요', p: '도는 빛은 나사 모양으로 나아가요. 거울에서 튕기면 도는 쪽이 거꾸로가 돼요. 그래서 막을 다시 지날 때 세로가 아니라 가로로 펴져요. 이 막이 <b>4분의 1 파장판</b>이에요.',
        s: {k: 1, E: 4}, show: [], lit: [], fix: 1, ui: {flip: 1},
      },
      {
        k: '만들기', h: '필름을 길게 늘여<br>편광판을 만들어요', p: '투명한 플라스틱 필름을 당기면 엉킨 사슬 분자가 한 줄로 늘어서요. 아이오딘으로 물들이면 전자가 사슬을 따라서만 움직여, 사슬에 나란히 흔들리는 빛을 삼켜요.',
        s: {k: 1, E: 4}, show: [], lit: [], fix: 1, ui: {make: 1},
      },
      {
        k: '계조', h: 'LCD는 빛을 돌린 각으로<br>밝기를 정해요', p: 'LCD는 편광판 두 장 사이의 액정이 빛의 흔들림을 돌려요. 돌린 각이 θ면 sin²θ만큼 지나가요. 초록 칸을 30°만 돌리면 4분의 1이 나와서 빨강과 섞여 주황이 돼요.',
        s: {k: 0, E: 4}, show: [], lit: [], fix: 1, ui: {gray: 1},
      },
      {
        k: '합치기', h: '검은 곳이 얼마나 어두운지가<br>또렷함을 정해요', p: '밝은 창가에서 판을 붙이면 검은 곳은 16, 떼면 159예요. 흰 곳과 견주면 32배와 4배지요. 되돌아오는 몫은 5%와 50%로 어림했어요.',
        s: {k: 1, E: 4}, act: 'k', fix: 1, ui: {bars: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (Cf(s) < 2 ? `${PLACE[round(s.E)]}에서는<br>거의 안 보여요` : `${PLACE[round(s.E)]}에서는<br>흰 곳이 ${nice(Cf(s))}배 밝아요`), p: '막대를 밀면 촛불 하나에서 한낮 햇빛까지 둘레가 밝아져요. 화면의 종류도 바꿔 보세요. 흰 곳이 내는 빛은 늘 500 cd/m²로 두었어요. <b>되돌아온 빛 = 반사율 × 둘레 밝기 ÷ π</b>',
        s: {k: 2, E: 3}, b: {k: 2, E: 3}, ui: {out: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '창가에서 검은 곳은 16이에요.<br>한낮 햇빛에서는 얼마일까요?', p: '편광판을 붙인 OLED예요. 창가는 1000 lx, 한낮 햇빛은 100,000 lx예요. 흰 곳은 500 cd/m²를 내요.',
            s: {k: 1, E: 4}, b: {k: 1, E: 4}, show: [], fix: 1, ui: {out: 1}, then: m => m.to({E: 6}), ask: ['그대로 16', '160쯤', '1600쯤'], ok: 2,
            yes: '맞았어요. 1600쯤이에요', yp: '둘레가 100배 밝으면 되돌아온 빛도 100배예요. 흰 곳이 내는 500보다 세 배나 많아서 화면이 거의 안 보여요. 그래서 햇빛 아래서는 휴대폰이 화면을 훨씬 밝게 켜요.',
            why: ['화소가 꺼져 있어도 바깥 빛은 되돌아와요. 둘레가 밝아지면 어떻게 될까요?', '1000 lx에서 100,000 lx는 10배가 아니에요.', ''],
          },
          {
            h: '두 화면이 똑같이 보이게<br>둘레의 밝기를 맞추세요', p: '왼쪽은 1000 lx 창가에 둔 판 뗀 화면이에요. 오른쪽 판 붙인 화면은 바깥 빛이 5%만 되돌아와요. 왼쪽은 50%예요.',
            s: {k: 1, E: 3}, b: {k: 1, E: 3}, show: [], fix: ['k'], ui: {match: 1}, btn: '확인', ok: m => round(m.s.E) === 5,
            yes: '맞았어요. 10,000 lx예요', yp: '되돌아오는 몫이 10분의 1이니 둘레가 10배 밝아야 같아져요. 편광판 한 장 덕분에 흐린 날 바깥에서도 창가의 맨 화면만큼은 보여요.',
            no: ({s}) => (s.E > 5 ? '오른쪽이 더 뿌예요. 되돌아온 빛이 왼쪽보다 많아요.' : '오른쪽이 아직 더 또렷해요. 되돌아온 빛이 왼쪽보다 적어요.'),
          },
          {
            h: '편광판을 떼면 화면이<br>내는 빛은 어떻게 될까요?', p: '이번에는 바깥 빛이 아니라 화면이 스스로 내는 빛이에요. 이 빛도 온갖 방향으로 흔들려요.',
            s: {k: 1, E: 2}, b: {k: 1, E: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {emit: 1}, after: {ans: 1}, ask: ['2배로 밝아진다', '그대로다', '절반으로 어두워진다'], ok: 0,
            yes: '맞았어요. 2배로 밝아져요', yp: '화면의 빛도 편광판에서 절반을 잃어요. 바깥 빛을 가두는 대신 치르는 값이지요. 그래서 편광판 대신 색 거름막과 검은 칸막이로 바깥 빛을 줄인 휴대폰도 나왔어요.',
            why: ['', '온갖 방향으로 흔들리는 빛이 편광판을 지나면 얼마나 남았나요?', '편광판은 빛을 더해 주지 않아요. 막기만 해요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s} = m; room(g, w, h, m);
      if (ui.pair) pair(g, w, h, m, [[1, 4, '판 붙인 화면'], [2, 4, ui.q ? '판 뗀 화면 ?' : '판 뗀 화면', {q: ui.q, peel: 1}]]); else if (ui.match) pair(g, w, h, m, [[2, 4, m.small ? '판 뗌, 1000 lx' : '판 뗀 화면, 1000 lx', {c: C.red}], [1, s.E, `${m.small ? '판 붙임' : '판 붙인 화면'}, ${LUXT[clamp(round(s.E), 0, 6)]} lx`, {c: GOOD}]]);
      else if (ui.trap) trap(g, w, h, m); else if (ui.flip) flip(g, w, h, m); else if (ui.make) make(g, w, h, m); else if (ui.gray) gray(g, w, h, m); else if (ui.bars) bars(g, w, h, m); else if (ui.emit) emit(g, w, h, m); else outside(g, w, h, m);
    },
  };
  Flow.add('G3-09', {parts: [eyes, panel]});
})();
