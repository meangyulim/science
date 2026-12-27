/* E23-01 편광: 편광판 두 장을 돌려 겹치기, 액정 화면의 화소. 계산은 E23-01-model.js
   빛이 가는 길을 비스듬히 본 그림이다. 판의 가로는 납작하게(0.36배), 물결은 실제보다 아주 크게 그린다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.E23_01;
  const {min, max, abs, round, PI, sin, cos, atan2, hypot} = Math, TAU = PI * 2, RAD = PI / 180;
  const ONE = C.green, TWO = C.blue, MID = C.plum, RAY = '#c98a06', SWING = C.orangeT, VOLT = '#7b5a2e', TURN = C.plum, K = .36;
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const haze = (g, h, m) => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 90, 0, x + 26, 0); s.addColorStop(0, 'rgba(250,252,255,1)'); s.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = '#fafcff'; g.fillRect(0, 0, x - 89, h); g.fillStyle = s; g.fillRect(x - 90, 0, 116, h); };
  const room = (g, w, h, m, a = '#e3eefa', b = '#f8fbfe') => { pen.fade(g, 0, 0, w, h, a, b); haze(g, h, m); };
  /* 판 위의 방향(°, 세로에서 오른쪽으로) → 화면의 방향. sh 는 네모 판을 비스듬히 볼 때의 기울기 */
  const vec = (a, r, sh = 0) => { const u = sin(a * RAD) * r, v = cos(a * RAD) * r; return [u * K, -v - u * sh]; };
  const both = (g, x, y, [dx, dy], c, w) => { if (hypot(dx, dy) < 2) return pen.dot(g, x, y, w, c); pen.arrow(g, x, y, x + dx, y + dy, c, w); pen.arrow(g, x, y, x - dx, y - dy, c, w); };

  /* 둥근 편광판 */
  const plate = (g, x, y, R, a, c, small, hot) => {
    g.beginPath(); g.ellipse(x, y, R * K, R, 0, 0, 7); g.fillStyle = 'rgba(150,172,198,.42)'; g.fill();
    g.save(); g.clip();
    for (let d = -R; d <= R; d += small ? 7 : 11) { const p = vec(a + 90, d), q = vec(a, R); pen.line(g, [[x + p[0] - q[0], y + p[1] - q[1]], [x + p[0] + q[0], y + p[1] + q[1]]], 'rgba(60,84,112,.42)', small ? 1 : 1.5); }
    g.restore();
    g.beginPath(); g.ellipse(x, y, R * K, R, 0, 0, 7); g.strokeStyle = c; g.lineWidth = small ? 3 : hot ? 7 : 5; g.setLineDash([]); g.stroke();
    both(g, x, y, vec(a, R * 1.0), c, small ? 2.6 : 4.4);
  };
  /* 한 방향으로 흔들리며 가는 빛. A 는 크기, th(u) 는 자리마다의 방향 */
  const ribbon = (g, m, x0, x1, y, A, th, o = {}) => {
    if (x1 - x0 < 4) return;
    const {small} = m, wl = small ? 30 : 62, n = max(48, round((x1 - x0) / wl * 24)), tick = max(1, round(n * (small ? 3 : 2) / 48)), t = still ? 0 : m.t * 5, P = [], c = o.c || RAY;
    pen.line(g, [[x0, y], [x1, y]], 'rgba(201,138,6,.35)', small ? 1.4 : 2);
    if (A < .5) return;
    for (let i = 0; i <= n; i++) { const u = i / n, x = mix(x0, x1, u), v = vec(th(u), A * sin((x - x0) / wl * TAU - t), o.sh); P.push([x + v[0], y + v[1]]); if (i % tick === 0) pen.line(g, [[x, y], [x + v[0], y + v[1]]], 'rgba(201,138,6,.32)', small ? 1.2 : 2); }
    pen.line(g, P, c, small ? 2.4 : 4);
  };
  /* 온갖 방향으로 흔들리는 보통 빛 */
  const wild = (g, m, x0, x1, y, A, sh) => {
    const {small} = m, n = small ? 2 : 3;
    pen.line(g, [[x0, y], [x1, y]], 'rgba(201,138,6,.35)', small ? 1.4 : 2);
    for (let i = 0; i < n; i++) { const u = still ? (i + .5) / n : (i / n + m.t * .16) % 1, x = mix(x0, x1, u), k = min(1, u * 6, (1 - u) * 6), q = still ? 1 : .72 + .28 * cos(m.t * 6 + i); g.save(); g.globalAlpha = k; for (let j = 0; j < 4; j++) both(g, x, y, vec(j * 45, A * q, sh), RAY, small ? 1.8 : 3); g.restore(); }
  };
  const glow = (g, x0, x1, y, R, I) => { if (I < .01 || x1 <= x0) return; const s = g.createLinearGradient(0, y - R, 0, y + R); s.addColorStop(0, 'rgba(255,214,92,0)'); s.addColorStop(.5, `rgba(255,214,92,${.55 * I})`); s.addColorStop(1, 'rgba(255,214,92,0)'); g.fillStyle = s; g.fillRect(x0, y - R, x1 - x0, R * 2); };
  const lamp = (g, x, y, z) => {
    const s = g.createRadialGradient(x, y, 2, x, y, 54 * z); s.addColorStop(0, 'rgba(255,226,130,.9)'); s.addColorStop(1, 'rgba(255,226,130,0)'); g.fillStyle = s; g.fillRect(x - 54 * z, y - 54 * z, 108 * z, 108 * z);
    pen.dot(g, x, y, 19 * z, '#fff3c4'); g.beginPath(); g.arc(x, y, 19 * z, 0, 7); g.strokeStyle = '#d5a12c'; g.lineWidth = 1.6 * z; g.setLineDash([]); g.stroke();
    pen.area(g, [[x - 9 * z, y + 15 * z], [x + 9 * z, y + 15 * z], [x + 7 * z, y + 30 * z], [x - 7 * z, y + 30 * z]], '#9aa6b2');
    pen.line(g, [[x - 5 * z, y + 12 * z], [x - 5 * z, y - 2 * z], [x, y + 4 * z], [x + 5 * z, y - 2 * z], [x + 5 * z, y + 12 * z]], '#e0801a', 1.8 * z);
  };
  /* 해바라기: 판을 겹쳐 들여다본 모습에 쓴다 */
  const flower = (g, x, y, r) => {
    pen.line(g, [[x, y + r * .4], [x + r * .06, y + r * 1.6]], '#4f8a4a', r * .13); pen.area(g, [[x + r * .04, y + r * 1.1], [x + r * .62, y + r * .72], [x + r * .5, y + r * 1.16]], '#6aa85e');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.save(); g.translate(x + cos(a) * r * .66, y + sin(a) * r * .66); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * .36, r * .15, 0, 0, 7); g.fillStyle = i % 2 ? '#f6b91f' : '#fbcb45'; g.fill(); g.restore(); }
    pen.dot(g, x, y, r * .42, '#7a4a24'); for (let i = 0; i < 26; i++) { const q = r * .38 * Math.sqrt(i / 26), a = i * 2.4; pen.dot(g, x + cos(a) * q, y + sin(a) * q, r * .035, '#a9713c'); }
  };
  const dimmer = I => `rgba(14,18,30,${clamp(.97 - .85 * I ** .6, 0, 1)})`;
  /* 눈에 보이는 모습 */
  const eye = (g, m, x, y, W, H, I) => {
    const {small} = m, R = min(W * .42, H * (small ? .34 : .36)), cx = x + W / 2, cy = y + H * (small ? .43 : .45);
    card(g, x, y, W, H, small ? 8 : 12);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); pen.fade(g, cx - R, cy - R, R * 2, R * 2, '#dff0fd', '#fdfaf0'); flower(g, cx, cy - R * .06, R * .62); g.fillStyle = dimmer(I); g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#5b6a7a'; g.lineWidth = small ? 3 : 5; g.setLineDash([]); g.stroke();
    pen.text(g, M.word(I), cx, y + H - (small ? 14 : 26), small ? 13.5 : 18, {halo: 0, w: 600, c: I < .02 ? C.ink : RAY === '' ? C.ink : '#8a5a00'});
    if (!small) pen.text(g, '들여다본 모습', cx, y + 18, 14, {halo: 0, c: C.soft});
  };
  /* 화살표 나누기: 첫 판을 지난 흔들림을 둘째 판의 방향으로 */
  const split = (g, m, x, y, W, H, a) => {
    const {small, fs} = m, L = min(W * .4, H * .37), cx = x + W * .5, cy = y + H * .5, A = L * cos(a * RAD), d = [sin(a * RAD), -cos(a * RAD)];
    card(g, x, y, W, H, small ? 8 : 12);
    g.beginPath(); g.arc(cx, cy, L * 1.14, 0, 7); g.fillStyle = 'rgba(150,172,198,.2)'; g.fill();
    pen.line(g, [[cx - d[0] * L * 1.14, cy - d[1] * L * 1.14], [cx + d[0] * L * 1.14, cy + d[1] * L * 1.14]], TWO, small ? 2 : 3, [6, 5]);
    pen.arrow(g, cx, cy, cx, cy - L, ONE, small ? 4 : 7);
    pen.line(g, [[cx, cy - L], [cx + d[0] * A, cy + d[1] * A]], '#8b97a2', small ? 1.6 : 2.4, [5, 4]);
    if (A > 3) pen.arrow(g, cx, cy, cx + d[0] * A, cy + d[1] * A, SWING, small ? 5 : 9); else pen.dot(g, cx, cy, small ? 4 : 7, SWING);
    if (a > 6) { g.beginPath(); g.arc(cx, cy, L * .3, -PI / 2, -PI / 2 + a * RAD); g.strokeStyle = C.soft; g.lineWidth = 1.6; g.setLineDash([]); g.stroke(); const q = (a / 2) * RAD; pen.text(g, `${num(a)}°`, cx - (small ? 15 : 22), cy - L * .3, small ? 13 : 15, {c: C.soft, w: 600}); }
    pen.text(g, small ? '들어온 흔들림' : '첫 판을 지난 흔들림', cx - (small ? 4 : 8), y + (small ? 13 : 20), small ? 13 : 15, {halo: 0, w: 600, c: ONE});
    pen.text(g, A > 3 ? '지나가는 몫' : '지나갈 몫이 없어요', cx, y + H - (small ? 13 : 20), small ? 13 : 16, {halo: 0, w: 600, c: SWING});
  };

  /* ── 1. 편광판 두 장 ── */
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 2 : 14), H = h - (small ? 8 : 24) - top, cw = ui.solo ? 0 : small ? 116 : clamp((x1 - x0) * .29, 200, 262), bx = x1 - cw - (cw ? (small ? 8 : 20) : 0), L = bx - x0, R = small ? 52 : min(112, H * .27);
    return {x0, x1, top, H, cw, bx, L, R, cy: top + H * (small ? .47 : .47), xl: x0 + (small ? 20 : 46), p1: x0 + L * (small ? .37 : .34), p2: x0 + L * (small ? .8 : .78), pm: x0 + L * (small ? .585 : .56)};
  };
  const bench = (g, w, h, m) => {
    const {s, ui, small, fs} = m, G = geo(m), {cy, R, xl, p1, p2, pm, bx, top, H} = G, A = R * .74, a1 = M.swing(s.a, s.mid), mid = s.mid && !ui.solo, am = Math.SQRT1_2, end = ui.solo ? G.x1 - (small ? 4 : 20) : bx - (small ? 2 : 6);
    pen.line(g, [[G.x0 + (small ? 4 : 10), cy + R + (small ? 26 : 48)], [end, cy + R + (small ? 26 : 48)]], '#c4ced8', small ? 5 : 9);
    for (const x of ui.solo ? [xl, p1] : mid ? [xl, p1, pm, p2] : [xl, p1, p2]) pen.line(g, [[x, cy + (x === xl ? (small ? 18 : 36) : R)], [x, cy + R + (small ? 24 : 44)]], '#9aa6b2', small ? 3 : 5);
    glow(g, xl, p1, cy, R * .8, 1); glow(g, p1, ui.solo ? end : mid ? pm : p2, cy, R * .8, .55); if (mid) glow(g, pm, p2, cy, R * .8, .3); if (!ui.solo) glow(g, p2, end, cy, R * .8, .55 * a1 * a1);
    lamp(g, xl, cy, small ? .72 : 1.5);
    wild(g, m, xl + (small ? 16 : 34), p1 - (small ? 3 : 6), cy, A);
    plate(g, p1, cy, R, 0, ONE, small);
    ribbon(g, m, p1, ui.solo ? end : mid ? pm : p2, cy, A, () => 0);
    if (!ui.solo) {
      if (mid) { plate(g, pm, cy, R, 45, MID, small); ribbon(g, m, pm, p2, cy, A * am, () => 45); }
      plate(g, p2, cy, R, s.a, TWO, small, m.hot === 'a');
      ribbon(g, m, p2, end, cy, A * a1, () => s.a);
      pen.text(g, small ? `${num(s.a)}°` : `둘째 판 ${num(s.a)}°`, p2, cy - R - (small ? (ui.k ? 22 : 13) : ui.k ? 34 : 24), small ? 14 : 17, {w: 600, c: TWO});
      if (mid) pen.text(g, small ? '45°' : '사이 판 45°', pm, cy - R - (small ? 13 : 24), small ? 14 : 17, {w: 600, c: MID});
      if (ui.split) split(g, m, bx, top, G.cw, H, s.a); else eye(g, m, bx, top, G.cw, H, a1 * a1);
    } else {
      pen.chip(g, small ? '온갖 방향' : '보통 빛: 온갖 방향', (xl + p1) / 2, cy + R + (small ? 9 : 16), small ? 13 : fs, {c: '#8a5a00', W: w});
      pen.chip(g, small ? '한 방향만: 편광' : '편광: 한 방향만', (p1 + end) / 2, cy + R + (small ? 9 : 16), small ? 13 : fs, {c: '#8a5a00', W: w});
    }
    pen.text(g, small ? '세로' : '첫 판 (세로)', p1, cy - R - (small ? 13 : 24), small ? 14 : 17, {w: 600, c: ONE});
    if (ui.k) { const k = pol.knobs(m)[0]; pen.knob(g, k.x, k.y, TWO, atan2(cos((s.a + 90) * RAD) * -1, sin((s.a + 90) * RAD) * K), m.hot === 'a' || m.hold === 'a', small ? 10 : 14); }
  };
  /* 위에서 겹쳐 본 두 장: 하나는 그대로, 하나는 돌린다 */
  const sheet = (g, w, h, m) => {
    const {A, small, s, ui} = m, cx = (A.x0 + w) / 2, cy = (A.y0 + h) / 2, S = small ? 132 : min(270, (h - A.y0) * .62), W = small ? 330 : min(w - A.x0 - 60, 720), H = small ? 206 : h - A.y0 - 50, a = s.a, I = M.light(a, 0), off = S * .26;
    card(g, cx - W / 2, cy - H / 2, W, H, small ? 12 : 18, '#5b6a7a');
    const q = small ? 8 : 15; g.save(); g.beginPath(); g.roundRect(cx - W / 2 + q, cy - H / 2 + q, W - q * 2, H - q * 2, small ? 7 : 10); g.clip(); pen.fade(g, cx - W / 2, cy - H / 2, W, H, '#fffdf4', '#fff4d2');
    flower(g, cx - W * .33, cy - H * .06, S * .28); flower(g, cx + W * .34, cy - H * .02, S * .28); flower(g, cx, cy - S * .04, S * .3);
    g.restore();
    const path = (x, y, r, f) => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.restore(); f(); };
    const hatch = (x, y, r, c) => { g.save(); g.translate(x, y); g.rotate(r); for (let d = -S / 2 + 6; d < S / 2; d += small ? 9 : 14) pen.line(g, [[d, -S / 2], [d, S / 2]], 'rgba(50,70,95,.3)', 1.2); g.strokeStyle = c; g.lineWidth = small ? 3 : 5; g.setLineDash([]); g.strokeRect(-S / 2, -S / 2, S, S); g.restore(); };
    const x1 = cx - off, x2 = cx + off, r = a * RAD;
    path(x1, cy, 0, () => { g.fillStyle = 'rgba(40,54,76,.36)'; g.fill(); }); path(x2, cy, r, () => { g.fillStyle = 'rgba(40,54,76,.36)'; g.fill(); });
    g.save(); path(x1, cy, 0, () => g.clip()); path(x2, cy, r, () => g.clip()); g.fillStyle = `rgba(12,16,28,${.96 * (1 - I) ** .7})`; g.fillRect(cx - W, cy - H, W * 2, H * 2); g.restore();
    hatch(x1, cy, 0, ONE); hatch(x2, cy, r, TWO);
    pen.arrow(g, x1 - S * .36, cy + S * .3, x1 - S * .36, cy - S * .3, ONE, small ? 3 : 5);
    pen.arrow(g, x2 + sin(r + PI / 2) * S * .36 - sin(r) * S * .3, cy - cos(r + PI / 2) * S * .36 + cos(r) * S * .3, x2 + sin(r + PI / 2) * S * .36 + sin(r) * S * .3, cy - cos(r + PI / 2) * S * .36 - cos(r) * S * .3, TWO, small ? 3 : 5);
    if (ui.q) pen.text(g, '?', cx, cy, small ? 38 : 72, {halo: small ? 6 : 10, c: C.ink, w: 600});
    if (!ui.q) pen.chip(g, M.word(I), cx, cy + S * .5 + (small ? 14 : 26), small ? 13.5 : 18, {W: w});
  };
  /* 줄과 울타리 */
  const fence = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - (small ? 6 : 24) - top, rh = H / 2, t = still ? .4 : m.t * 4;
    [[0, '세로로 흔든 줄: 지나가요', C.green], [90, '가로로 흔든 줄: 막혀요', C.red]].forEach(([a, txt, c], i) => {
      const y = top + rh * i, cy = y + rh * .57, X0 = x0 + (small ? 30 : 70), X1 = x1 - (small ? 12 : 26), xf = mix(X0, X1, .52), am = rh * (small ? .2 : .22), wl = small ? 74 : 170, pass = !i, fw = small ? 26 : 62, fh = rh * (small ? .62 : .64);
      card(g, x0, y + (small ? 2 : 5), x1 - x0, rh - (small ? 5 : 14), small ? 8 : 12);
      const pt = (x, k = 1) => { const v = sin((x - X0) / wl * TAU - t) * am * k * min(1, (x - X0) / 26); return i ? [x + v * .85, cy - v * .42] : [x, cy - v]; };
      const seg = (a1, b1, k) => pen.line(g, Array.from({length: 71}, (_, j) => pt(mix(a1, b1, j / 70), typeof k === 'function' ? k(j / 70) : k)), '#a3652c', small ? 3.2 : 6);
      /* 뒤쪽 널 → 줄 → 앞쪽 널 */
      const slat = j => { const x = xf + (j - 1.5) * fw * .42, dy = -(j - 1.5) * (small ? 2 : 5); pen.box(g, x - fw * .085, cy - fh / 2 + dy, fw * .17, fh, 2, j % 2 ? '#c99b62' : '#d8ae78'); };
      for (const q of [-.36, .36]) pen.line(g, [[xf - fw * .8, cy + fh * q + (small ? 3 : 8)], [xf + fw * .8, cy + fh * q - (small ? 3 : 8)]], '#b1834c', small ? 3 : 7);
      slat(2); slat(3);
      seg(xf, X1, pass ? 1 : .03); slat(0); slat(1);
      seg(X0, xf, pass ? 1 : u => 1 - max(0, (u - .82) / .18) * .96);
      pen.box(g, X0 - (small ? 22 : 48), pt(X0)[1] - (small ? 6 : 12), small ? 24 : 52, small ? 12 : 24, small ? 6 : 12, '#f0c39c'); pen.box(g, X0 - (small ? 28 : 64), pt(X0)[1] - (small ? 7 : 14), small ? 12 : 28, small ? 14 : 28, 4, '#5aa9dc');
      pen.text(g, txt, x0 + (small ? 9 : 20), y + (small ? 15 : 28), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c});
    });
  };
  /* 호수의 반짝임과 물고기, 선글라스 */
  const lake = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0, W = w - x0, yh = A.y0 + (h - A.y0) * .24, t = still ? 0 : m.t;
    pen.fade(g, 0, 0, w, yh, '#cfe5f7', '#f4f9fd'); for (let i = 0; i < 7; i++) pen.dot(g, x0 + W * (i + .5) / 7, yh + 6, W * .09, i % 2 ? '#a7cba0' : '#94bf92');
    pen.fade(g, 0, yh, w, h - yh, '#7fb9cf', '#2f7f98');
    const fish = (x, y, z, c) => { g.save(); g.translate(x, y); g.scale(z, z); pen.area(g, [[-20, 0], [-36, -12], [-36, 12]], c); g.beginPath(); g.ellipse(0, 0, 25, 11, 0, 0, 7); g.fillStyle = c; g.fill(); pen.dot(g, 15, -3, 2.4, '#1f2a33'); pen.line(g, [[4, -8], [1, 0], [4, 8]], 'rgba(255,255,255,.55)', 1.6); g.restore(); };
    const z = small ? .82 : 1.7, fx = x0 + W * (small ? .52 : .55), fy = yh + (h - yh) * (ui.tilt ? .48 : .56);
    const under = () => { pen.fade(g, 0, yh, w, h - yh, '#8cc6d4', '#2b7a90'); for (const [a, b, c] of [[-.09, .02, '#e98b3a'], [.06, -.13, '#f2c04a'], [.08, .16, '#e98b3a']]) fish(fx + W * a + sin(t * .7 + b * 20) * 8, fy + (h - yh) * b, z, c); for (let i = 0; i < 5; i++) { const x = fx + W * (i - 2) * .07; pen.line(g, Array.from({length: 9}, (_, j) => [x + sin(j * .8 + t + i) * 5, h - j * (small ? 5 : 11)]), '#3f8f6b', small ? 3 : 6); } };
    const glare = k => { for (let i = 0; i < 70; i++) { const u = ((i * 61) % 97) / 97, v = ((i * 37) % 71) / 71, a = (.45 + .55 * sin(t * 2.2 + i * 1.7) ** 2) * k, L = (small ? 12 : 30) * (.5 + v); g.fillStyle = `rgba(255,255,255,${.82 * a})`; g.beginPath(); g.ellipse(x0 + W * u, yh + (h - yh) * (.05 + v * .9), L, small ? 1.8 : 3.4, 0, 0, 7); g.fill(); } g.fillStyle = `rgba(236,246,252,${.5 * k})`; g.fillRect(0, yh, w, h - yh); };
    under(); glare(1); haze(g, h, m);
    /* 선글라스 알 둘 */
    const R = small ? 60 : 122, tilt = ui.tilt || 0, k = ui.lens ? sin(tilt * RAD) ** 2 : 1;
    if (ui.lens) {
      const D = R * 1.16, ca = cos(tilt * RAD), sa = sin(tilt * RAD), L = [[-D * ca, -D * sa], [D * ca, D * sa]], one = tilt > 40 ? min(.72, (h - yh) / (R * 4.7)) : 1, r = R * one;
      for (const [dx, dy] of L) { const X = fx + dx * one, Y = fy + dy * one - (small ? 0 : 8); g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.clip(); under(); if (k > .02) glare(k); g.fillStyle = 'rgba(40,50,40,.2)'; g.fillRect(X - r, Y - r, r * 2, r * 2); for (let d = -r; d < r; d += small ? 8 : 14) { const p = [cos(tilt * RAD) * d, sin(tilt * RAD) * d], q = [-sin(tilt * RAD) * r, cos(tilt * RAD) * r]; pen.line(g, [[X + p[0] - q[0], Y + p[1] - q[1]], [X + p[0] + q[0], Y + p[1] + q[1]]], 'rgba(30,42,56,.2)', 1.2); } g.restore(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.strokeStyle = '#26303a'; g.lineWidth = small ? 5 : 10; g.setLineDash([]); g.stroke(); }
      pen.line(g, [[fx - (D * ca - R * ca) * one, fy - (D * sa - R * sa) * one - (small ? 0 : 8)], [fx + (D * ca - R * ca) * one, fy + (D * sa - R * sa) * one - (small ? 0 : 8)]], '#26303a', small ? 6 : 11);
    }
    /* 물에서 되돌아온 빛의 방향 */
    const bx = x0 + W * (small ? .14 : .13), by = yh + (h - yh) * .28; pen.arrow(g, bx, by, bx + (small ? 24 : 46), by, '#fff', small ? 4 : 7); pen.arrow(g, bx, by, bx - (small ? 24 : 46), by, '#fff', small ? 4 : 7);
    pen.chip(g, small ? '반짝임: 가로' : '반짝이는 빛은 가로로 흔들려요', x0 + (small ? 8 : 26), by + (small ? 20 : 34), small ? 13 : fs, {al: 'left', c: '#2f6f86', W: w});
    if (ui.lens) pen.chip(g, k > .5 ? (small ? '다시 반짝여요' : '반짝임이 다시 들어와요') : small ? '물속이 보여요' : '반짝임이 막혀 물속이 보여요', x0 + W * .5, h - (small ? 14 : 28), small ? 13 : fs, {c: k > .5 ? C.red : C.green, W: w});
  };

  const pol = {
    k: '편광판', nick: '편광판 두 장', s: {a: 30, mid: 0}, b: {a: 0, mid: 0}, act: 'a', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '둘째 판을 돌린 각', u: '°', min: 0, max: 90, step: 5, c: TWO, tag: () => ''},
      mid: {i: 1, at: [0, 1], n: '사이에 끼운 45° 판', opts: ['없음', '끼움'], c: MID},
      A: {at: [1, .5], n: '남은 흔들림', u: '%', c: SWING, tag: () => '', f: s => 100 * M.swing(s.a, s.mid), e: s => (s.mid ? '두 번 나누고 남은 몫이에요' : '둘째 판 쪽의 몫만 남아요'), hi: () => 108, lo: () => 0},
      I: {at: [2, .5], n: '눈에 보이는 밝기', c: '#8a5a00', tag: () => '', f: s => M.light(s.a, s.mid), fmt: v => M.word(v), e: s => (M.light(s.a, s.mid) < .02 ? '지나온 빛이 없어요' : '흔들림이 작을수록 어두워요'), hi: () => 1.08, lo: () => 0},
    },
    l: [['a', 'A', '많이 돌릴수록 작아요'], ['mid', 'A'], ['A', 'I']],
    enter(m) { m.mem = {}; },
    steps: [
      {
        k: '예상', h: '편광판 두 장을 겹쳐<br>하나를 90° 돌리면?', p: '회색 셀로판처럼 보이는 얇은 판이에요. 두 장을 나란히 겹치면 뒤의 꽃이 잘 보여요. 오른쪽 판을 90° 돌리면 겹친 곳은 어떻게 될까요?',
        s: {a: 0, mid: 0}, show: [], fix: 1, ui: {sheet: 1, q: 1}, ask: ['그대로 보인다', '조금 어두워진다', '캄캄해진다'],
        a: {h: '돌리기만 했는데<br>겹친 곳이 캄캄해졌어요', s: {a: 90}, show: ['I'], ui: {sheet: 1}, p: ['색 셀로판이라면 돌려도 똑같아요. 편광판은 방향에 따라 빛을 막아요.', '조금이 아니라 거의 다 사라졌어요. 한 장씩 있는 곳은 여전히 밝지요.', '맞아요. 한 장씩 있는 곳은 여전히 밝지요. 빛에 방향이 있기 때문이에요.']},
        go: '빛의 방향이라니요?',
      },
      {
        k: '흔들림', h: '세로로 흔든 줄만<br>울타리 틈을 지나가요', p: '빛은 가는 방향에 수직으로 흔들리는 횡파예요. 편광판도 한쪽으로 흔들리는 빛만 통과시켜요. 진짜 편광판에는 틈 대신 한 줄로 늘어선 분자가 있어요.',
        s: {a: 0, mid: 0}, show: ['A'], lit: [], fix: 1, ui: {fence: 1},
      },
      {
        k: '첫 판', h: '보통 빛은 온갖 방향으로<br>흔들려요', p: '해나 전등의 빛에는 모든 방향의 흔들림이 섞여 있어요. 첫 판을 지나면 한 방향만 남아요. 이렇게 한 방향으로만 흔들리는 빛을 <b>편광</b>이라고 해요.',
        s: {a: 0, mid: 0}, show: ['A'], lit: [], fix: 1, ui: {solo: 1},
      },
      {
        k: '나누기', h: '비스듬한 둘째 판은<br>자기 쪽 몫만 통과시켜요', p: '기운 화살표를 둘째 판의 방향으로 나눠 보세요. 그쪽 몫만 지나가고 나머지는 판이 삼켜요. 많이 돌릴수록 몫이 작아져요.',
        s: {a: 45, mid: 0}, show: ['A'], lit: ['a', 'A'], fix: ['mid'], ui: {split: 1, k: 1},
      },
      {
        k: '캄캄', h: '90°로 엇갈리면<br>지나갈 몫이 없어요', p: '세로로 흔들리는 빛에는 가로 쪽 몫이 하나도 없어요. 그래서 두 장을 엇갈리면 빛이 모두 막혀요.',
        s: {a: 90, mid: 0}, lit: ['a', 'A', 'I'], fix: 1, ui: {split: 1},
      },
      {
        k: '한 장 더', h: '캄캄한 두 장 사이에<br>한 장을 더 끼우면?', p: '빛을 막는 판을 한 장 더 넣는 거예요. 45°로 기울여 끼워요.',
        s: {a: 90, mid: 0}, b: {a: 90, mid: 0}, act: 'mid', show: ['A', 'I'], fix: 1, ui: {}, ask: ['더 캄캄해진다', '빛이 다시 나온다'],
        a: {h: '판을 더 끼웠는데<br>빛이 다시 나와요', s: {mid: 1}, ui: {}, p: ['막는 판을 더했으니 그럴 것 같지요. 그런데 가운데 판을 지나며 흔들림이 45°로 기울어요. 기운 빛에는 가로 쪽 몫이 있어요.', '맞아요. 가운데 판을 지나며 흔들림이 45°로 기울어요. 기운 빛에는 가로 쪽 몫이 있어서 마지막 판을 지나요.']},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.a)}° 돌리면<br>${{'그대로 밝다': '그대로 밝아요', '조금 어둡다': '조금 어두워요', 절반쯤: '밝기가 절반쯤이에요', '많이 어둡다': '많이 어두워요', '캄캄하다': '캄캄해요'}[M.word(M.light(s.a, s.mid))]}`, p: '둘째 판의 손잡이를 끌어 돌려 보세요. 가운데 판도 끼웠다 뺐다 해 보세요. 물결은 아주 크게 그렸어요.',
        s: {a: 30, mid: 0}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '밝기가 절반쯤 되게<br>둘째 판을 돌려 보세요', p: '두 판이 나란할 때를 기준으로 해요. 가운데 판은 없어요.',
            s: {a: 0, mid: 0}, show: ['A'], fix: ['mid'], ui: {k: 1}, btn: '확인', ok: m => M.word(M.light(m.s.a, m.s.mid)) === '절반쯤',
            yes: '맞았어요. 45°쯤이에요', yp: '남은 흔들림은 70%쯤인데 밝기는 절반이에요. 밝기는 흔들림보다 더 빨리 줄어들어요.',
            no: ({s}) => (s.a < 40 ? '아직 절반보다 밝아요. 더 돌려 보세요.' : '절반보다 어두워졌어요. 조금 되돌려 보세요.'),
          },
          {
            h: '물속이 잘 보이는 선글라스는<br>어떤 빛을 통과시킬까요?', p: '물에서 비스듬히 되돌아온 반짝임은 주로 가로로 흔들려요.',
            s: {a: 0, mid: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {lake: 1}, after: {lens: 1}, ask: ['세로로 흔들리는 빛', '가로로 흔들리는 빛', '모든 방향의 빛'], ok: 0,
            yes: '맞았어요. 세로만 통과시켜요', yp: '가로로 흔들리는 반짝임은 막히고, 물속에서 온 빛은 절반쯤 지나와요. 낚시와 운전에 쓰는 편광 선글라스가 이래요.',
            why: ['', '그러면 눈부신 반짝임이 그대로 들어와요.', '모두 통과시키면 안경을 쓰지 않은 것과 같아요.'],
          },
          {
            h: '이 선글라스를 쓰고<br>고개를 옆으로 눕히면?', p: '안경도 고개와 함께 90° 돌아가요.',
            s: {a: 0, mid: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {lake: 1, lens: 1}, after: {lens: 1, tilt: 90}, ask: ['반짝임이 더 줄어든다', '반짝임이 다시 보인다', '아무 변화가 없다'], ok: 1,
            yes: '맞았어요. 반짝임이 다시 보여요', yp: '안경이 통과시키는 방향도 가로로 돌아가서 가로로 흔들리는 반짝임이 그대로 들어와요.',
            why: ['안경의 방향이 어느 쪽으로 바뀌었는지 생각해 보세요.', '', '색만 입힌 안경이라면 그래요. 편광판은 방향이 중요해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), v = vec(m.s.a, G.R); return [{id: 'a', x: G.p2 + v[0], y: G.cy + v[1], r: 38}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({a: clamp(round(atan2((x - G.p2) / K, G.cy - y) / RAD / 5) * 5, 0, 90)}, 'a'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.sheet) sheet(g, w, h, m); else if (ui.fence) fence(g, w, h, m); else if (ui.lake) lake(g, w, h, m); else bench(g, w, h, m);
    },
  };

  /* ── 2. LCD 화면 ── */
  const SH = .2;
  const quad = (x, y, R) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + u * R * K, y - v * R - u * R * SH]);
  const pane = (g, x, y, R, c, fill) => { const q = quad(x, y, R); pen.area(g, q, fill); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.strokeStyle = c; return g; };
  const film = (g, x, y, R, a, c, small) => {
    pane(g, x, y, R, c, 'rgba(150,172,198,.4)'); g.save(); g.clip();
    for (let d = -R * 1.4; d <= R * 1.4; d += small ? 7 : 11) { const p = vec(a + 90, d, SH), q = vec(a, R * 1.5, SH); pen.line(g, [[x + p[0] - q[0], y + p[1] - q[1]], [x + p[0] + q[0], y + p[1] + q[1]]], 'rgba(60,84,112,.42)', small ? 1 : 1.5); }
    g.restore(); const q = quad(x, y, R); pen.line(g, [...q, q[0]], c, small ? 2.6 : 4.4); both(g, x, y, vec(a, R * .92, SH), c, small ? 2.6 : 4.4);
  };
  const lgeo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 2 : 14), H = h - (small ? 8 : 24) - top, cw = small ? 74 : 168, bx = x1 - cw - (small ? 6 : 18), L = bx - x0, R = small ? 48 : min(104, H * .25);
    return {x0, x1, top, H, cw, bx, L, R, cy: top + H * .46, xb: x0 + L * (small ? .07 : .075), p1: x0 + L * (small ? .25 : .24), la: x0 + L * (small ? .4 : .39), lb: x0 + L * (small ? .68 : .68), p2: x0 + L * (small ? .86 : .855)};
  };
  const layers = (g, w, h, m) => {
    const {s, ui, small, fs} = m, G = lgeo(m), {cy, R, xb, p1, la, lb, p2, bx, top, H} = G, A = R * .62, st = M.stand(s.v), tw = ui.empty ? 0 : M.turn(s.v), I = ui.empty ? (s.p ? 1 : 0) : M.pixel(s.v, s.p), f = s.p ? 0 : 90, amp = Math.sqrt(I), end = bx - (small ? 2 : 6), px = small ? 13 : 16, yl = cy + R * (1 + SH) + (small ? 13 : 24);
    /* 뒤의 빛 */
    pane(g, xb, cy, R, '#d5a12c', '#fff3c4'); { const q = quad(xb, cy, R); pen.line(g, [...q, q[0]], '#d5a12c', small ? 2.4 : 4); }
    glow(g, xb, p1, cy, R * .8, 1); glow(g, p1, p2, cy, R * .8, .5); glow(g, p2, end, cy, R * .8, .5 * I);
    wild(g, m, xb + R * K, p1 - R * K * .2, cy, A * .8, SH);
    film(g, p1, cy, R, 0, ONE, small);
    ribbon(g, m, p1, ui.empty ? p2 : la, cy, A, () => 0, {sh: SH});
    if (!ui.empty) {
      /* 액정: 막대 모양의 분자가 비틀린 채 늘어서 있다가 전압을 걸면 빛이 가는 쪽으로 일어선다 */
      const qa = quad(la, cy, R), qb = quad(lb, cy, R);
      pen.area(g, [qa[0], qb[0], qb[1], qb[2], qb[3], qa[3]], 'rgba(170,140,214,.14)');
      for (const q of [qa, qb]) pen.line(g, [...q, q[0]], 'rgba(140,110,190,.75)', small ? 1.6 : 2.6);
      const n = small ? 6 : 8, len = R * (small ? .56 : .54);
      for (let i = 0; i < n; i++) for (const oy of small ? [-.62, .62] : [-.7, .7]) { const u = (i + .5) / n, x = mix(la, lb, u), v = vec(90 * u, len * cos(st * PI / 2) * .5, SH), e = len * sin(st * PI / 2) * (small ? .2 : .24), y = cy + oy * R; pen.line(g, [[x - v[0] - e, y - v[1]], [x + v[0] + e, y + v[1]]], '#7a55b4', small ? 5 : 11); pen.line(g, [[x - v[0] - e, y - v[1] - 1], [x + v[0] + e, y + v[1] - 1]], '#b79ae0', small ? 2 : 4); }
      ribbon(g, m, la, lb, cy, A, u => tw * u, {sh: SH});
      ribbon(g, m, lb, p2, cy, A, () => tw, {sh: SH});
      if (s.v > 4) { const c = `rgba(123,90,46,${.35 + .65 * s.v / 100})`, y = cy - R * (1 + SH) - (small ? 5 : 12); pen.line(g, [[la, y + 4], [la, y - (small ? 5 : 10)], [lb, y - (small ? 5 : 10)], [lb, y + 4]], c, small ? 2 : 3.4); }
    }
    film(g, p2, cy, R, f, TWO, small);
    ribbon(g, m, p2, end, cy, A * amp, () => f, {sh: SH});
    /* 이름 */
    const names = small ? [[xb, '빛', '#8a5a00'], [p1, '세로', ONE], [(la + lb) / 2, '액정', '#6a45a4'], [p2, s.p ? '세로' : '가로', TWO]] : [[xb, '뒤의 빛', '#8a5a00'], [p1, '편광판 (세로)', ONE], [(la + lb) / 2, '액정', '#6a45a4'], [p2, `편광판 (${s.p ? '세로' : '가로'})`, TWO]];
    names.forEach(([x, t, c], i) => { if (!(ui.empty && i === 2)) pen.text(g, t, x, yl, px, {w: 600, c}); });
    if (!ui.empty) pen.chip(g, small ? `${num(tw)}° 돌림` : `빛의 방향을 ${num(tw)}° 돌려요`, (la + lb) / 2, yl + (small ? 21 : 34), small ? 13 : fs, {c: TURN, W: w});
    /* 화소 하나 */
    card(g, bx, top, G.cw, H, small ? 8 : 12);
    const S = small ? 52 : 116, X = bx + (G.cw - S) / 2, Y = top + H * .44 - S / 2, k = I ** .5;
    pen.box(g, X - (small ? 4 : 8), Y - (small ? 4 : 8), S + (small ? 8 : 16), S + (small ? 8 : 16), small ? 5 : 9, '#2a323d'); pen.box(g, X, Y, S, S, small ? 3 : 5, `rgb(${[255, 250, 232].map(v => round(mix(20, v, k))).join()})`);
    pen.text(g, small ? '화소' : '화소 하나', bx + G.cw / 2, top + (small ? 16 : 30), small ? 13.5 : 16, {halo: 0, c: C.soft, w: 600});
    pen.text(g, I > .96 ? '환해요' : I < .04 ? '캄캄해요' : '어중간해요', bx + G.cw / 2, top + H - (small ? 18 : 40), small ? 13.5 : 18, {halo: 0, w: 600, c: I < .04 ? C.ink : '#8a5a00'});
  };
  /* LCD 모니터 앞에서 편광판 돌리기 */
  const monitor = (g, w, h, m) => {
    const {A, small, ui} = m, cx = (A.x0 + w) / 2, W = small ? 268 : min(560, (w - A.x0) * .72), H = W * .6, cy = A.y0 + (h - A.y0) * .45, y0 = cy - H / 2, a = ui.spin ? (still ? 90 : 90 * (.5 - .5 * cos(m.t * .9))) : 0, R = H * .38;
    pen.box(g, cx - W * .1, y0 + H, W * .2, small ? 14 : 34, 2, '#8d99a6'); pen.box(g, cx - W * .2, y0 + H + (small ? 12 : 30), W * .4, small ? 5 : 9, 3, '#6d7985');
    card(g, cx - W / 2, y0, W, H, small ? 8 : 14, '#2a323d'); const q = small ? 6 : 13;
    g.save(); g.beginPath(); g.rect(cx - W / 2 + q, y0 + q, W - q * 2, H - q * 2); g.clip();
    pen.fade(g, cx - W / 2, y0, W, H, '#9fd3f5', '#fdf3d8'); pen.dot(g, cx + W * .3, y0 + H * .27, H * .1, '#ffd257'); pen.area(g, [[cx - W / 2, y0 + H], [cx - W * .22, y0 + H * .36], [cx + W * .1, y0 + H]], '#7b9fc4'); pen.area(g, [[cx - W * .1, y0 + H], [cx + W * .2, y0 + H * .48], [cx + W / 2, y0 + H]], '#6289b2'); pen.area(g, [[cx - W * .285, y0 + H * .475], [cx - W * .22, y0 + H * .36], [cx - W * .162, y0 + H * .475]], '#fff'); pen.fade(g, cx - W / 2, y0 + H * .8, W, H * .2, '#8fc07a', '#6da75c');
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = `rgba(12,16,26,${.3 + .67 * (1 - cos(a * RAD) ** 2)})`; g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); for (let d = -R; d < R; d += small ? 8 : 14) { const p = [cos(a * RAD) * d, sin(a * RAD) * d], v = [sin(a * RAD) * R, -cos(a * RAD) * R]; pen.line(g, [[cx + p[0] - v[0], cy + p[1] - v[1]], [cx + p[0] + v[0], cy + p[1] + v[1]]], 'rgba(255,255,255,.2)', 1.2); } g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = TWO; g.lineWidth = small ? 4 : 7; g.setLineDash([]); g.stroke();
    const e = [sin(a * RAD), -cos(a * RAD)]; pen.box(g, cx + e[0] * R * 1.1 - 7, cy + e[1] * R * 1.1 - 7, 14, 14, 4, TWO);
    pen.chip(g, ui.spin ? `${num(a)}° 돌린 편광판` : '편광판', cx, cy + R + (small ? 13 : 22), small ? 13 : 16, {c: TWO, W: w});
  };
  /* 빨강 · 초록 · 파랑 세 칸을 섞기 */
  const RGB = [['빨강', [236, 62, 48]], ['초록', [44, 176, 74]], ['파랑', [46, 104, 232]]];
  const cells = m => (m.ui.green ? [0, m.s.v, 100] : m.mem.v || [0, 30, 100]);
  const cgeo = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 30), top = A.y0 + (small ? 2 : 14), H = h - (small ? 8 : 24) - top, W = (x1 - x0) * (small ? .6 : .6), cw = W / 3; return {x0, x1, top, H, W, cw, y0: top + (small ? 30 : 60), y1: top + H - (small ? 34 : 70), X: i => x0 + cw * (i + (small ? .23 : .15))}; };
  const mixer = (g, w, h, m) => {
    const {small, ui, fs} = m, G = cgeo(m), {x0, x1, top, H, W, cw, y0, y1} = G, V = cells(m), I = V.map(v => M.pixel(v, 0)), L = I.map(M.level), S = y1 - y0;
    card(g, x0, top, W, H, small ? 8 : 12);
    RGB.forEach(([t, c], i) => {
      const X = G.X(i), k = I[i] ** .6, bx = X + (small ? 14 : 32), bw = cw * (small ? .5 : .5);
      pen.text(g, t, bx + bw / 2, top + (small ? 15 : 30), small ? 13.5 : 17, {halo: 0, w: 600, c: `rgb(${c.map(v => round(v * .78)).join()})`});
      /* 전압 막대: 위로 올리면 전압이 커진다 */
      pen.line(g, [[X, y0], [X, y1]], '#dfe5ec', small ? 6 : 9); const y = mix(y1, y0, V[i] / 100); pen.line(g, [[X, y1], [X, y]], VOLT, small ? 6 : 9);
      pen.box(g, bx, y0, bw, S, small ? 4 : 8, '#20262f'); pen.box(g, bx + 2, y0 + 2, bw - 4, S - 4, small ? 3 : 6, `rgb(${c.map(v => round(mix(24, v, k))).join()})`);
      pen.text(g, `${L[i]}`, bx + bw / 2, y1 + (small ? 16 : 30), small ? 14 : 19, {halo: 0, w: 600});
      if ((ui.mix && !ui.green) || (ui.green && i === 1 && !m.done)) pen.knob(g, X, y, VOLT, 'y', m.hot === 'c' + i || m.hold === 'c' + i, small ? 10 : 14);
    });
    /* 멀리서 보면 섞인 색 */
    const X = x0 + W + (small ? 8 : 22), cx = (X + x1) / 2, R = min((x1 - X) * .4, H * .3), cy = top + H * .43;
    card(g, X, top, x1 - X, H, small ? 8 : 12); pen.dot(g, cx, cy, R + (small ? 4 : 7), '#2a323d'); pen.dot(g, cx, cy, R, `rgb(${L.join()})`);
    pen.text(g, small ? '멀리서 보면' : '멀리서 보면 섞여요', cx, top + (small ? 15 : 30), small ? 13 : 16, {halo: 0, c: C.soft, w: 600});
    pen.text(g, M.name(...L), cx, cy + R + (small ? 22 : 38), small ? 16 : 24, {halo: 0, w: 600});
    if (ui.goal) { pen.text(g, '만들 색', cx - (small ? 16 : 26), top + H - (small ? 15 : 28), small ? 13 : 16, {halo: 0, c: C.soft}); pen.dot(g, cx + (small ? 22 : 34), top + H - (small ? 15 : 28), small ? 9 : 15, '#2a323d'); pen.dot(g, cx + (small ? 22 : 34), top + H - (small ? 15 : 28), small ? 7 : 12, '#ffff00'); }
    else if (!small) pen.text(g, `${L.join(' · ')}`, cx, top + H - 28, 16, {halo: 0, c: C.soft});
  };
  /* 계산기: 앞 편광판을 바꿔 붙이기 */
  const SEG = {1: 'bc', 2: 'abged', 5: 'afgcd', 0: 'abcdef', 3: 'abgcd', 4: 'fgbc'}, SP = {a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1]};
  const calc = (g, w, h, m) => {
    const {A, small, ui, fs} = m, cx = (A.x0 + w) / 2 - (small ? 12 : 40), top = A.y0 + (small ? 4 : 18), H = h - (small ? 8 : 26) - top, W = small ? 216 : 380, x = cx - W / 2, k = ui.flip ? 1 : 0, dark = '#26302c', lite = '#c9d8c2';
    card(g, x, top, W, H, small ? 12 : 20, '#4a5663'); pen.box(g, x + W * .06, top + H * .07, W * .88, H * (small ? .44 : .4), small ? 5 : 9, '#2f3944');
    const sx = x + W * .09, sy = top + H * (small ? .1 : .1), sw = W * .82, sh = H * (small ? .38 : .34); pen.box(g, sx, sy, sw, sh, 4, k ? dark : lite);
    const d = '5230'.split(''), dw = sw / 5.6, dh = sh * .3;
    d.forEach((q, i) => { const X = sx + sw - (d.length - i) * dw * 1.3, Y = sy + sh * .2; for (const z of SEG[q]) { const [a, b, c, e] = SP[z]; pen.line(g, [[X + a * dw * .72, Y + b * dh], [X + c * dw * .72, Y + e * dh]], k ? lite : dark, small ? 4 : 8); } });
    const by = top + H * (small ? .57 : .54), bh = top + H * .95 - by; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const bw = W * .88 / 4; pen.box(g, x + W * .06 + i * bw + (small ? 3 : 6), by + j * bh / 3 + (small ? 2 : 4), bw - (small ? 6 : 12), bh / 3 - (small ? 4 : 8), small ? 4 : 8, i === 3 ? '#e08a3c' : '#e8edf2'); }
    /* 떼어 낸 편광판 */
    const S = small ? 62 : 120, px = small ? x + W + 42 : x + W + 100, py = top + H * .3; g.save(); g.translate(px, py); g.rotate(k * PI / 2); pen.box(g, -S / 2, -S / 2, S, S, 4, 'rgba(120,142,168,.5)'); for (let i = -S / 2 + 6; i < S / 2; i += small ? 8 : 13) pen.line(g, [[-S / 2, i], [S / 2, i]], 'rgba(40,60,84,.4)', 1.4); pen.arrow(g, 0, 0, S * .42, 0, TWO, small ? 3 : 5); pen.arrow(g, 0, 0, -S * .42, 0, TWO, small ? 3 : 5); g.restore();
    pen.chip(g, small ? (k ? '90° 돌림' : '앞 편광판') : k ? '90° 돌려 붙인 편광판' : '떼어 낸 앞 편광판', px, py + S / 2 + (small ? 16 : 28), small ? 13 : 15, {c: TWO, W: w});
  };
  /* 3D 영화 */
  const movie = (g, w, h, m) => {
    const {A, small, ui, fs} = m, cx = (A.x0 + w) / 2, W = small ? 330 : min(660, (w - A.x0) * .84), top = A.y0 + (small ? 4 : 16), H = small ? 128 : (h - A.y0) * .6, x = cx - W / 2, d = small ? 9 : 22;
    pen.fade(g, 0, top + H * .6, w, h - top - H * .6, '#eef2f8', '#d9dfe9'); haze(g, h, m);
    card(g, x, top, W, H, small ? 6 : 10, '#fdfdfd');
    const whale = (X, Y, z, c) => { g.save(); g.globalAlpha = .62; g.translate(X, Y); g.scale(z, z); g.beginPath(); g.moveTo(-70, 0); g.bezierCurveTo(-60, -44, 30, -52, 66, -10); g.quadraticCurveTo(82, -8, 96, -34); g.quadraticCurveTo(104, -12, 122, -16); g.quadraticCurveTo(110, 8, 80, 12); g.bezierCurveTo(40, 40, -40, 40, -70, 0); g.fillStyle = c; g.fill(); pen.dot(g, -44, -6, 4, '#fff'); g.restore(); };
    g.save(); g.beginPath(); g.roundRect(x, top, W, H, small ? 6 : 10); g.clip(); pen.fade(g, x, top, W, H, '#d7ecfa', '#a9d3ee'); const z = small ? .82 : 1.9; whale(cx - d - 12, top + H * .54, z, '#2f6f9a'); whale(cx + d - 12, top + H * .54, z, '#7a5aa8'); g.restore();
    /* 안경 */
    const gy = top + H + (h - top - H) * (small ? .42 : .45), gw = small ? 62 : 118, gh = small ? 38 : 70; for (const q of [-1, 1]) { const X = cx + q * gw * .62, c = q < 0 ? '#2f6f9a' : '#7a5aa8'; pen.box(g, X - gw / 2, gy - gh / 2, gw, gh, gh * .34, '#2a323d'); pen.box(g, X - gw / 2 + (small ? 4 : 8), gy - gh / 2 + (small ? 4 : 8), gw - (small ? 8 : 16), gh - (small ? 8 : 16), gh * .26, 'rgba(196,212,230,.96)'); const a = q < 0 ? -45 : 45, v = [sin(a * RAD) * gh * .34, -cos(a * RAD) * gh * .34]; pen.arrow(g, X, gy, X + v[0], gy + v[1], c, small ? 3 : 5); pen.arrow(g, X, gy, X - v[0], gy - v[1], c, small ? 3 : 5); }
    pen.box(g, cx - gw * .14, gy - (small ? 4 : 7), gw * .28, small ? 7 : 12, 3, '#2a323d');
    if (!small || !ui.done) for (const q of [-1, 1]) pen.chip(g, q < 0 ? '왼눈 그림' : '오른눈 그림', cx + q * (small ? 134 : 236), gy, small ? 13 : fs, {c: q < 0 ? '#2f6f9a' : '#6a45a4', W: w});
    if (ui.done) pen.chip(g, small ? '서로 다른 편광' : '두 그림은 서로 다른 편광이에요', cx, h - (small ? 14 : 26), small ? 13 : fs, {c: C.green, W: w});
  };

  const lcd = {
    k: 'LCD 화면', nick: '편광으로 만든 화면', s: {v: 0, p: 0}, b: {v: 0, p: 0}, act: 'v', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: s => '액정에 건 전압', u: '%', min: 0, max: 100, step: 5, c: VOLT, tag: () => ''},
      p: {i: 1, at: [0, 1], n: '앞 편광판의 방향', opts: ['가로', '세로'], c: TWO},
      t: {at: [1, 0], n: '빛을 돌리는 각', u: '°', c: TURN, tag: () => '', f: s => M.turn(s.v), e: s => (s.v < 11 ? '비틀린 채 누워 있어요' : s.v > 89 ? '모두 일어섰어요' : '일어서는 중이에요'), hi: () => 97, lo: () => 0},
      I: {at: [2, .5], n: '화소의 밝기', c: '#8a5a00', tag: () => '', f: s => M.pixel(s.v, s.p), fmt: v => `${M.level(v)}`, un: () => '', e: () => '캄캄하면 0, 가장 밝으면 255예요', hi: () => 1.08, lo: () => 0},
    },
    l: [['v', 't', '클수록 덜 돌려요'], ['t', 'I'], ['p', 'I']],
    enter(m) { m.mem.v = [0, 30, 100]; },
    steps: [
      {
        k: '예상', h: 'LCD 모니터 앞에서<br>편광판을 돌리면?', p: '모니터나 노트북의 LCD 화면이에요. 색 유리처럼 보이는 편광판을 화면 앞에 대고 천천히 돌려요.',
        s: {v: 0, p: 0}, show: [], fix: 1, ui: {mon: 1}, ask: ['아무 변화가 없다', '색이 반대로 바뀐다', '캄캄해지는 때가 있다'],
        a: {h: '화면에서 나오는 빛은<br>이미 편광이에요', show: [], ui: {mon: 1, spin: 1}, p: ['종이였다면 그래요. 그런데 LCD 화면의 빛은 한 방향으로만 흔들려서 엇갈리면 막혀요.', '색은 그대로인데 90° 엇갈릴 때마다 캄캄해져요. 한 방향으로만 흔들리는 빛이에요.', '맞아요. 한 방향으로만 흔들리는 빛이라 엇갈리면 막혀요. 화면 속에 편광판이 있다는 뜻이에요.']},
        go: '화면 속을 볼까요?',
      },
      {
        k: '두 장', h: '화면 속에는 엇갈린<br>편광판 두 장이 있어요', p: '뒤에서는 언제나 하얀 빛이 나와요. 세로 판과 가로 판이 엇갈려 있으니 이대로라면 화면은 늘 캄캄해요.',
        s: {v: 0, p: 0}, show: [], lit: [], fix: 1, ui: {empty: 1},
      },
      {
        k: '액정', h: '사이에 넣은 액정이<br>빛을 90° 돌려 줘요', p: '막대 모양 분자가 꽈배기처럼 비틀려 늘어서 있어요. 빛의 흔들림이 이 비틀림을 따라 돌아서 가로 판을 지나요.',
        s: {v: 0, p: 0}, show: ['t', 'I'], lit: ['v', 't', 'I'], fix: 1, ui: {},
      },
      {
        k: '전압', h: '전압을 걸면 액정이 일어서<br>빛을 돌리지 못해요', p: '전압 막대를 움직여 보세요. 분자가 일어설수록 덜 돌리고, 가로 판을 지나는 빛도 줄어요. 화소는 전압으로 여닫는 작은 창문이에요.',
        s: {v: 100, p: 0}, show: ['t', 'I'], lit: ['v', 't', 'I'], fix: ['p'], ui: {},
      },
      {
        k: '세 칸', h: '빨강, 초록, 파랑 세 칸을<br>섞어 모든 색을 만들어요', p: '막대를 끌어 칸마다 전압을 바꿔 보세요. 칸 하나의 밝기를 0부터 255까지 숫자로 정하면 1600만 가지가 넘는 색이 나와요. 디지털 사진은 이 숫자들이에요.',
        s: {v: 0, p: 0}, show: ['t', 'I'], lit: [], fix: 1, ui: {mix: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const I = M.pixel(s.v, s.p); return `전압 ${num(s.v)}%에서<br>화소는 ${I > .96 ? '환해요' : I < .04 ? '캄캄해요' : '어중간하게 밝아요'}`; }, p: '전압을 바꾸고 앞 편광판도 돌려 보세요. 전압에 따라 돌리는 각은 모양만 맞춘 모형이에요.',
        s: {v: 40, p: 0}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '초록 칸의 전압을 맞춰<br>노랑을 만들어 보세요', p: '빨강 칸은 활짝 열려 있고 파랑 칸은 닫혀 있어요. 전압 막대로 초록 칸을 바꿔요.',
            s: {v: 80, p: 0}, b: {v: 80, p: 0}, show: ['t'], fix: ['p'], ui: {mix: 1, green: 1, goal: 1}, btn: '확인', ok: m => M.pixel(m.s.v, 0) > .9,
            yes: '맞았어요. 전압을 거의 0으로 해요', yp: '빨간빛과 초록빛이 함께 눈에 들어오면 노랑으로 보여요. 전압이 낮아야 액정이 빛을 돌려서 칸이 열려요.',
            no: ({s}) => (M.pixel(s.v, 0) < .1 ? '초록 칸이 닫혀 있어 빨강으로 보여요. 칸이 열리려면 전압은 어느 쪽일까요?' : '아직 초록이 모자라 주황에 가까워요. 초록 칸을 더 열어 보세요.'),
          },
          {
            h: '계산기의 앞 편광판을 떼어<br>90° 돌려 붙이면?', p: '숫자 부분은 전압이 걸려 캄캄하고, 바탕은 전압이 없어 밝아요.',
            s: {v: 0, p: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {calc: 1}, after: {flip: 1}, ask: ['숫자와 바탕이 뒤바뀐다', '화면이 모두 사라진다', '아무 변화가 없다'], ok: 0,
            yes: '맞았어요. 밝은 숫자가 돼요', yp: '막히던 숫자 쪽 빛은 지나가고 지나가던 바탕 쪽 빛은 막혀요. 앞 판의 방향이 밝고 어두운 곳을 정해요.',
            why: ['', '액정은 숫자와 바탕에서 여전히 다르게 돌려요. 그러니 차이는 남아요.', '편광판은 방향이 바뀌면 통과시키는 빛도 바뀌어요.'],
          },
          {
            h: '3D 영화를 안경 없이 보면<br>왜 겹쳐 보일까요?', p: '3D 안경의 두 알은 서로 다른 편광만 통과시켜요.',
            s: {v: 0, p: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {movie: 1}, after: {done: 1}, ask: ['화면이 흔들리고 있어서', '두 눈의 그림이 함께 비쳐서', '안경에 렌즈가 들어 있어서'], ok: 1,
            yes: '맞았어요. 그림이 두 장이에요', yp: '왼눈 그림과 오른눈 그림을 서로 다른 편광으로 함께 비춰요. 안경이 눈마다 하나씩만 골라 주면 뇌가 둘을 합쳐 깊이를 느껴요.',
            why: ['화면은 가만히 있어요. 안경의 두 알이 서로 다르다는 점을 떠올려 보세요.', '', '글씨를 크게 하는 렌즈가 아니라 편광판이 들어 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { const {ui} = m; if (!ui.mix || (ui.green && m.done)) return []; const G = cgeo(m), V = cells(m); return (ui.green ? [1] : [0, 1, 2]).map(i => ({id: 'c' + i, x: G.X(i), y: mix(G.y1, G.y0, V[i] / 100), r: 30})); },
    pull(m, id, x, y) {
      const G = cgeo(m), v = clamp(round((G.y1 - y) / (G.y1 - G.y0) * 20) * 5, 0, 100);
      if (m.ui.green) m.set({v}, 'v'); else { m.mem.v = cells(m).slice(); m.mem.v[+id[1]] = v; m.dirty = true; }
    },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m, '#e7ecf8', '#f9fafe');
      if (ui.mon) monitor(g, w, h, m); else if (ui.mix) mixer(g, w, h, m); else if (ui.calc) calc(g, w, h, m); else if (ui.movie) movie(g, w, h, m); else layers(g, w, h, m);
    },
  };
  Flow.add('E23-01', {parts: [pol, lcd]});
})();
