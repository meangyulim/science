/* E14-01 로런츠 힘: 유리 방전관 속 전자가 자기장에서 원을 그리고, 비스듬히 들어가면 나선을 그린다. 계산은 E14-01-model.js
   전자의 움직임은 아주 느리게 보여 준다. 자기장은 화면 속으로(⊗) 들어간다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E14_01;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor, exp} = Math, TAU = PI * 2;
  const SPD = C.blue, MAG = C.orange, MAGT = C.orangeT, PUSH = C.plum, RAD = C.green, TIME = '#8a6410', GREY = '#8b97a2', NEG = '#2f6fc4', POS = '#d2443a', NIGHT = '#1c2540', CU = '#c97a43';
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, a, b, c, w, f = 0, t = TAU) => { g.beginPath(); g.ellipse(x, y, a, b, 0, f, t); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };

  /* ── 실험실 ── */
  const room = (g, w, h, m, desk = 1) => {
    const {A, small} = m, f = h - (small ? 13 : 30);
    pen.fade(g, 0, 0, w, h, '#e9e5f7', '#f9f7fd');
    if (desk) { pen.fade(g, 0, f, w, h - f, '#dcc39c', '#cbab7c'); g.fillStyle = '#b8966a'; g.fillRect(0, f, w, small ? 1.5 : 2.5); }
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(254,253,255,1)'); s.addColorStop(1, 'rgba(254,253,255,0)'); g.fillStyle = '#fefdff'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); }
    return f;
  };
  const cross = (g, x, y, r, c, w) => { ring(g, x, y, r, r, c, w); const q = r * .66; pen.line(g, [[x - q, y - q], [x + q, y + q]], c, w); pen.line(g, [[x + q, y - q], [x - q, y + q]], c, w); };
  const charge = (g, x, y, r, s) => {
    pen.ball(g, x, y, r, s > 0 ? POS : NEG);
    const q = r * .5; pen.line(g, [[x - q, y], [x + q, y]], '#fff', max(1.6, r * .24)); if (s > 0) pen.line(g, [[x, y - q], [x, y + q]], '#fff', max(1.6, r * .24));
  };
  /* 빛나는 전자의 길 */
  const beam = (g, p, small, c = '120,190,255', a = 1) => {
    if (p.length < 2) return;
    pen.line(g, p, `rgba(${c},${.16 * a})`, small ? 9 : 17); pen.line(g, p, `rgba(${c},${.34 * a})`, small ? 5 : 9); pen.line(g, p, `rgba(${c},${.95 * a})`, small ? 2 : 3);
  };

  /* ── 1. 유리 방전관(반지름 12 cm)과 양쪽의 코일 ── */
  const tubeGeo = (m, side) => {
    const {w, h, A, small} = m, H = h - A.y0 - (small ? 13 : 30), R = small ? min(H / 2 - 6, w * .27) : min(H / 2 - 20, (w - A.x0) * .25), x = side ? A.x0 + R + (small ? 14 : 46) : A.x0 + (w - A.x0) * .5, y = A.y0 + H / 2 + (small ? 2 : 6), z = R / 12;
    return {R, x, y, z, gx: x, gy: y - 8.2 * z, bx: x + R + (small ? 18 : 48), bw: w - (small ? 8 : 24) - x - R - (small ? 18 : 48), top: y - R - (small ? 2 : 8), bot: y + R + (small ? 2 : 8)};
  };
  const glass = (g, G, m, B) => {
    const {R, x, y} = G, {small} = m, k = small ? 5 : 11;
    /* 받침 */
    pen.area(g, [[x - R * .34, y + R * .9], [x + R * .34, y + R * .9], [x + R * .46, y + R + (small ? 10 : 24)], [x - R * .46, y + R + (small ? 10 : 24)]], '#8a6b4c');
    /* 코일: 전류가 흐르면 밝은 구리빛 */
    ring(g, x, y, R + k * .9, R + k * .9, '#6d3f1e', k + 2); ring(g, x, y, R + k * .9, R + k * .9, B ? '#d98a50' : '#a08672', k);
    for (const d of [-.28, .02, .32]) ring(g, x, y, R + k * (.9 + d), R + k * (.9 + d), 'rgba(80,40,15,.35)', 1);
    const s = g.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R); s.addColorStop(0, '#33416b'); s.addColorStop(1, NIGHT); pen.dot(g, x, y, R, s);
    if (B) {
      const p = clamp((small ? 34 : 56) / sqrt(B), small ? 22 : 38, 90), r = small ? 4.2 : 7;
      for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const a = (i + .5) * p, b = (j + .5) * p; if (hypot(a, b) < R - r * 1.8) cross(g, x + a, y + b, r, 'rgba(244,164,92,.62)', small ? 1.1 : 1.6); }
    }
    ring(g, x, y, R, R, 'rgba(210,225,255,.55)', small ? 1.5 : 2.5);
    g.beginPath(); g.ellipse(x - R * .48, y - R * .56, R * .26, R * .1, -.8, 0, 7); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
  };
  const gun = (g, x, y, m) => {
    const z = m.small ? .5 : 1;
    pen.box(g, x - 46 * z, y - 12 * z, 34 * z, 24 * z, 4 * z, '#9aa7b5'); pen.box(g, x - 46 * z, y - 12 * z, 34 * z, 7 * z, 4 * z, '#cfd8e2'); pen.box(g, x - 14 * z, y - 8 * z, 11 * z, 16 * z, 2 * z, '#c99a4e');
    pen.dot(g, x - 4 * z, y, 4 * z, '#ffd9a0');
  };
  /* 전자총에서 나온 전자가 돈 각 a 의 자리. 벽에 닿는 각이 없으면 TAU */
  const at = (G, r, a, s = -1) => { const p = M.turn(r * G.z, a, s); return [G.gx + p.x, G.gy - p.y]; };
  const hit = (G, r, s = -1) => { for (let a = 0; a < TAU; a += .01) { const p = at(G, r, a, s); if (hypot(p[0] - G.x, p[1] - G.y) > G.R - 2) return a; } return TAU; };
  const orbit = (G, r, a0, a1, s = -1) => { const n = max(2, round((a1 - a0) * 26)); return Array.from({length: n + 1}, (_, i) => at(G, r, a0 + (a1 - a0) * i / n, s)); };
  const SLOW = 1.75;   // 1 mT 에서 1초에 돈 각(라디안)

  const main = (g, w, h, m) => {
    const {s, b, ui, small, fs} = m, side = ui.why || ui.dial || ui.lap || ui.two, G = tubeGeo(m, side), {gx, gy, z} = G, r = M.radius(s.v, s.B), t = m.t;
    room(g, w, h, m);
    const off = ui.off, B = off ? 0 : s.B;
    glass(g, G, m, B);
    const e = small ? 6.5 : 11;
    if (off) {
      /* 코일을 끄면 곧게 간다 */
      const far = G.x + sqrt(G.R ** 2 - (gy - G.y) ** 2) - 3;
      beam(g, [[gx, gy], [far, gy]], small);
      pen.dot(g, far, gy, small ? 5 : 9, 'rgba(170,215,255,.8)');
      gun(g, gx, gy, m);
      charge(g, mix(gx, far, still ? .55 : t * .5 % 1), gy, e, -1);
      pen.chip(g, '전자총', gx - (small ? 13 : 26), gy + (small ? 19 : 36), small ? 13 : 15, {c: C.soft});
      pen.chip(g, small ? '코일' : '전류를 켜기 전의 코일', G.x, G.y + G.R + (small ? -4 : -2), small ? 13 : 15, {c: '#7a4a22'});
      if (ui.q) pen.text(g, '?', G.x + G.R * .1, G.y + G.R * .32, small ? 40 : 84, {c: '#ffd9a0', halo: 0, w: 700});
      return;
    }
    if (ui.goal) { const q = ui.goal * z; ring(g, gx, gy + q, q, q, 'rgba(255,214,120,.28)', small ? 9 : 17); g.setLineDash([small ? 5 : 9, small ? 4 : 7]); ring(g, gx, gy + q, q, q, '#ffd678', small ? 1.6 : 2.4); g.setLineDash([]); }
    if (ui.ghost && (abs(b.v - s.v) > .01 || abs(b.B - s.B) > .01)) { const q = M.radius(b.v, b.B), a = hit(G, q); g.globalAlpha = .75; pen.line(g, orbit(G, q, 0, a), '#b9c3d6', small ? 1.8 : 2.6, [7, 6]); g.globalAlpha = 1; }
    /* 자기장을 끄는 문제: cut 초 뒤에 코일이 꺼진다 */
    let a1 = hit(G, r), w0 = SLOW * s.B, a = still ? 1.05 : t * w0 % (a1 < TAU ? a1 + .7 : TAU);
    if (ui.cut) {
      const ac = 4.1, d = still ? 99 : max(0, t * w0 - ac), p0 = at(G, r, ac), dir = [cos(ac), sin(ac)];
      let l = 0; while (hypot(p0[0] + dir[0] * l - G.x, p0[1] + dir[1] * l - G.y) < G.R - 3) l += 2;
      const q = min(d * r * z, l);
      beam(g, orbit(G, r, 0, min(ac, still ? ac : t * w0)), small);
      if (d > 0) { beam(g, [p0, [p0[0] + dir[0] * q, p0[1] + dir[1] * q]], small); pen.chip(g, '여기에서 껐어요', p0[0] + (small ? 8 : 14), p0[1] - (small ? 14 : 24), small ? 13 : 15, {al: 'left', c: MAGT, W: w}); }
      gun(g, gx, gy, m);
      const p = d > 0 ? [p0[0] + dir[0] * q, p0[1] + dir[1] * q] : at(G, r, min(ac, t * w0));
      charge(g, p[0], p[1], e, -1);
      return;
    }
    if (a > a1) a = a1;
    beam(g, orbit(G, r, 0, ui.trail ? a : a1), small);
    if (a1 < TAU) { const p = at(G, r, a1); pen.dot(g, p[0], p[1], small ? 5 : 9, 'rgba(170,215,255,.85)'); }
    if (ui.pair) pair(g, m, G, r, t, e);
    if (ui.two) { const q = M.radius(b.v, b.B); beam(g, orbit(G, q, 0, TAU), small, '196,206,226', .8); const p = at(G, q, a); pen.ball(g, p[0], p[1], e * .9, GREY); }
    gun(g, gx, gy, m);
    if (ui.pair) { charge(g, ...at(G, r, still ? 1.3 : min(t * w0, 5.6) % 5.61), e, -1); return; }
    const p = ui.start ? at(G, r, a = still ? .5 : .5 + .32 * sin(t * .8)) : at(G, r, a), vx = cos(a), vy = sin(a);
    if (ui.strobe) for (let i = 0; i < 8; i++) { const q = i * TAU / 8, k = at(G, r, q), l = small ? 17 : 36; g.globalAlpha = .45; pen.arrow(g, k[0], k[1], k[0] + cos(q) * l, k[1] + sin(q) * l, '#8fb6ff', small ? 2.2 : 3.6); g.globalAlpha = 1; }
    if (ui.f) {
      const l = (small ? 18 : 34) + (small ? 9 : 18) * M.force(s.v, s.B) / 1.6, L = (small ? 18 : 34) + (small ? 9 : 22) * s.v;
      pen.arrow(g, p[0], p[1], p[0] + vx * L, p[1] + vy * L, '#7fa9ff', small ? 3 : 5);
      pen.arrow(g, p[0], p[1], p[0] - vy * l, p[1] + vx * l, '#ee7fe0', small ? 3 : 5);
      if (ui.names) { pen.chip(g, '속도', p[0] + vx * L + (small ? 4 : 8), p[1] + vy * L - (small ? 12 : 16), small ? 13 : 15, {al: 'left', c: SPD, W: w}); pen.chip(g, '힘', p[0] - vy * l - (small ? 4 : 10), p[1] + vx * l + (small ? 11 : 14), small ? 13 : 15, {al: 'right', c: PUSH, W: w}); }
    }
    charge(g, p[0], p[1], e, -1);
    if (ui.rad && 2 * r < 19) { pen.span(g, gx, gy + r * z, gx + r * z * cos(.6), gy + r * z + r * z * sin(.6), '#8fe0a8', small ? 2 : 3, small ? 4 : 6); pen.dot(g, gx, gy + r * z, small ? 2.6 : 4, '#8fe0a8'); if (r > 2.4 || !small) pen.chip(g, `${num(r, 1)} cm`, gx - (small ? 2 : 4), gy + r * z, small ? 13 : fs, {al: 'right', c: RAD, W: w}); }
    if (a1 < TAU && !ui.goal) pen.chip(g, small ? '벽에 닿아요' : '원이 커서 유리벽에 닿아요', G.x + G.R * .1, G.y + G.R * .72, small ? 13 : 15, {c: NEG});
    if (ui.why) whyCard(g, m, G); if (ui.dial) dial(g, m, G, a); if (ui.lap) lap(g, m, G, a / TAU);
    for (const k of circle.knobs(m)) pen.knob(g, k.x, k.y, MAG, 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
  };
  /* ⊗ 의 뜻과 전하의 부호 */
  const whyCard = (g, m, G) => {
    const {small} = m, {bx: x, bw: W, top, bot} = G, y = small ? m.A.y0 + 4 : top, H = (small ? m.h - 17 : bot) - y, px = small ? 13 : 16, h1 = H * .47;
    card(g, x, y, W, h1); card(g, x, y + h1 + H * .06, W, H - h1 - H * .06);
    const ay = y + h1 * (small ? .3 : .34), r = small ? 9 : 19, a0 = x + W * .1, a1 = x + W * .56, ex = x + W * (small ? .82 : .8);
    /* 옆에서 본 화살과 뒤에서 본 화살 */
    pen.line(g, [[a0, ay], [a1 - 6, ay]], MAG, small ? 2.6 : 5); pen.area(g, [[a1 + (small ? 4 : 8), ay], [a1 - (small ? 8 : 15), ay - (small ? 5 : 10)], [a1 - (small ? 8 : 15), ay + (small ? 5 : 10)]], MAG);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) pen.line(g, [[a0 + i * (small ? 4 : 8) + (small ? 5 : 10), ay], [a0 + i * (small ? 4 : 8), ay + q * (small ? 6 : 12)]], MAGT, small ? 1.8 : 3.4);
    cross(g, ex, ay, r, MAGT, small ? 2 : 4);
    pen.text(g, small ? '화살' : '옆에서 본 화살', (a0 + a1) / 2, ay + r + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, small ? '뒤에서' : '뒤에서 본 깃', ex, ay + r + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.text(g, small ? '⊗ 화면 속으로' : '⊗ 는 화면 속으로 가는 화살이에요', x + W / 2, y + h1 - (small ? 12 : 26), px, {halo: 0, c: MAGT, w: 600});
    /* +전하와 −전하 */
    const y2 = y + h1 + H * .06, H2 = H - h1 - H * .06, cy = y2 + H2 * (small ? .45 : .46), L = small ? 21 : 42;
    for (const [s, k] of [[1, .27], [-1, .73]]) { const X = x + W * k - L * .4; pen.arrow(g, X, cy, X + L, cy, SPD, small ? 2.8 : 5); pen.arrow(g, X, cy, X, cy - s * L, PUSH, small ? 2.8 : 5); charge(g, X, cy, small ? 7 : 13, s); }
    pen.text(g, small ? '+전하 위로' : '+전하는 위로', x + W * (small ? .27 : .27), y2 + H2 - (small ? 10 : 18), small ? 12.9 : 15, {halo: 0, c: POS, w: 600}); pen.text(g, small ? '전자 아래' : '전자는 아래로', x + W * .74, y2 + H2 - (small ? 10 : 18), small ? 12.9 : 15, {halo: 0, c: NEG, w: 600});
  };
  /* 속도의 화살표만 떼어 본 그림: 길이는 그대로, 방향만 돈다 */
  const dial = (g, m, G, a) => {
    const {small} = m, {bx: x, bw: W, top, bot} = G, y = small ? m.A.y0 + 4 : top + 14, H = (small ? m.h - 17 : bot - 14) - y, cx = x + W / 2, cy = y + H * .53, R = min(W * .34, H * .3);
    card(g, x, y, W, H);
    pen.text(g, small ? '속도만 보면' : '속도 화살표만 떼어 보면', cx, y + (small ? 16 : 28), small ? 13 : 16, {halo: 0, w: 600});
    ring(g, cx, cy, R, R, '#dbe4f3', small ? 2 : 3);
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8; g.globalAlpha = .2; pen.arrow(g, cx, cy, cx + cos(q) * R, cy + sin(q) * R, SPD, small ? 2.6 : 4.5); g.globalAlpha = 1; }
    pen.arrow(g, cx, cy, cx + cos(a) * R, cy + sin(a) * R, SPD, small ? 4 : 7);
    pen.text(g, small ? '길이는 그대로' : '길이(속력)는 그대로', cx, y + H - (small ? 30 : 52), small ? 13 : 16, {halo: 0, c: SPD, w: 600});
    pen.text(g, small ? '방향만 돌아요' : '방향만 돌아요', cx, y + H - (small ? 13 : 26), small ? 13 : 16, {halo: 0, c: PUSH, w: 600});
  };
  /* 한 바퀴를 곧게 펼친 길 */
  const lap = (g, m, G, k) => {
    const {s, b, small} = m, {bx: x, bw: W, top, bot} = G, y = small ? m.A.y0 + 4 : top + 20, H = (small ? m.h - 17 : bot - 20) - y, L = (W - (small ? 24 : 60)) / (TAU * M.radius(s.v, s.B)), x0 = x + (small ? 12 : 30);
    card(g, x, y, W, H);
    pen.text(g, small ? '한 바퀴를 펴면' : '한 바퀴를 곧게 펴 보면', x + W / 2, y + (small ? 16 : 30), small ? 13 : 16, {halo: 0, w: 600});
    [[b, GREY, '#66727e'], [s, SPD, SPD]].forEach(([q, c, tc], i) => {
      const Y = y + H * (.38 + i * .28), l = TAU * M.radius(q.v, q.B) * L;
      pen.line(g, [[x0, Y], [x0 + l, Y]], i ? '#cfdcf6' : '#dfe4ea', small ? 6 : 11); pen.line(g, [[x0, Y], [x0 + l * k, Y]], c, small ? 6 : 11);
      if (i) charge(g, x0 + l * k, Y, small ? 7 : 12, -1); else pen.ball(g, x0 + l * k, Y, small ? 6.5 : 11, GREY);
      pen.text(g, `${num(TAU * M.radius(q.v, q.B))} cm`, x0, Y - (small ? 15 : 26), small ? 13 : 16, {al: 'left', halo: 0, c: tc, w: 600});
    });
    pen.text(g, small ? '함께 도착' : `둘 다 한 바퀴에 ${num(M.period(s.B))} ns`, x + W / 2, y + H - (small ? 13 : 30), small ? 13 : 16, {halo: 0, c: TIME, w: 600});
  };
  /* 양전자: 전자와 질량이 같고 전하만 + */
  const pair = (g, m, G, r, t, e) => {
    const {small, w} = m;
    if (m.ui.pair < 2) { pen.text(g, '?', G.x + G.R * .46, G.y - G.R * .78, small ? 24 : 46, {c: '#ffd9a0', halo: 0, w: 700}); return; }
    const a1 = hit(G, r, 1), a = still ? a1 * .7 : min(t * SLOW * m.s.B, a1);
    beam(g, orbit(G, r, 0, a, 1), small, '255,150,140');
    const p = at(G, r, a, 1); charge(g, p[0], p[1], e, 1);
    pen.chip(g, '양전자', p[0] + (small ? 8 : 14), p[1] + (small ? 15 : 20), small ? 13 : 15, {al: 'left', c: POS, W: w});
  };

  /* ── 조건: 멈춤 · 나란히 · 가로질러 ── */
  const three = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 22), gap = small ? 5 : 14, W = (x1 - x0 - gap * 2) / 3, y = A.y0 + (small ? 4 : 20), H = h - y - (small ? 10 : 30), t = m.t;
    room(g, w, h, m, 0);
    [['멈춤', '힘 0'], ['나란히', '힘 0'], ['가로질러', '옆으로 힘']].forEach(([k, v], i) => {
      const x = x0 + i * (W + gap), cx = x + W / 2, cy = y + H * .5, R = min(W * .27, H * .17), e = small ? 8 : 14;
      card(g, x, y, W, H);
      g.save(); g.beginPath(); g.roundRect(x, y, W, H, 12); g.clip();
      pen.text(g, k, cx, y + (small ? 16 : 30), small ? 13.5 : 18, {halo: 0, w: 600});
      for (const q of [-1.55, -.5, .55, 1.6]) pen.arrow(g, x + W * .08, cy + q * R * 1.08, x + W * .92, cy + q * R * 1.08, 'rgba(224,122,40,.42)', small ? 2 : 3.4);
      if (i === 0) charge(g, cx, cy, e, -1);
      if (i === 1) { const u = still ? .5 : (t * .3) % 1, X = mix(x + W * .1, x + W * .84, u); pen.line(g, [[x + W * .1, cy], [X, cy]], 'rgba(47,111,196,.45)', small ? 2.4 : 4); pen.arrow(g, X, cy, X + (small ? 26 : 50), cy, SPD, small ? 3 : 5.5); charge(g, X, cy, e, -1); }
      if (i === 2) {
        /* 위로 가로지르면 보는 사람 쪽(왼쪽 아래)으로 힘을 받아 돈다. z 는 보는 사람 쪽 */
        const P = (Y, Z) => [cx + R * .55 - Z * .62, cy + R * .2 - Y + Z * .4], q = f => P(R * sin(f), R - R * cos(f)), f = still ? .9 : (t * .75) % TAU, pts = Array.from({length: 41}, (_, j) => q(f * j / 40));
        pen.line(g, Array.from({length: 61}, (_, j) => q(TAU * j / 60)), 'rgba(47,111,196,.16)', small ? 2 : 3.4);
        pen.line(g, pts, 'rgba(47,111,196,.7)', small ? 2.6 : 4.4);
        const p = q(f), v = P(R * sin(f) + R * .85 * cos(f), R - R * cos(f) + R * .85 * sin(f)), c = P(R * sin(f) * .3, (R - R * cos(f)) + R * cos(f) * .7);
        pen.arrow(g, p[0], p[1], v[0], v[1], SPD, small ? 3 : 5.5); pen.arrow(g, p[0], p[1], c[0], c[1], PUSH, small ? 3 : 5.5);
        charge(g, p[0], p[1], e, -1);
      }
      g.restore();
      pen.chip(g, v, cx, y + H - (small ? 18 : 34), small ? 13.5 : 18, {c: i === 2 ? PUSH : C.soft, bg: i === 2 ? '#f9ebf7' : '#f0f3f6'});
    });
    if (!small) pen.text(g, '주황 화살표가 자기장이에요', x1, h - 15, 15, {al: 'right', c: MAGT, w: 600});
  };

  /* ── 사이클로트론: 위에서 본 모습 ── */
  const cyclo = (g, w, h, m) => {
    const {A, small, fs} = m, H = h - A.y0, R = small ? min(H / 2 - 14, 96) : min(H / 2 - 34, 210), cx = A.x0 + (w - A.x0) * (small ? .34 : .4), cy = A.y0 + H / 2 + (small ? 2 : 4), d = small ? 5 : 10, N = 12, r1 = R * .84 / sqrt(N) * .98;
    room(g, w, h, m, 0);
    pen.dot(g, cx, cy, R + (small ? 8 : 18), '#a5b0bc'); pen.dot(g, cx, cy, R + (small ? 5 : 12), '#dfe5ec');
    const T = .62, all = N * T + 1.6, t = still ? 5.6 : m.t % all, n = min(N, floor(t / T)), f = clamp(t / T - n, 0, 1), pull = n % 2 ? -1 : 1;
    for (const q of [-1, 1]) {
      g.beginPath(); g.arc(cx + q * d, cy, R, q > 0 ? -PI / 2 : PI / 2, q > 0 ? PI / 2 : PI * 1.5); g.closePath();
      g.fillStyle = '#e7a46c'; g.fill(); g.strokeStyle = '#9a5a2c'; g.lineWidth = small ? 2 : 3.5; g.stroke();
      const p = small ? 24 : 46; for (let i = 0; i < 6; i++) for (let j = -5; j <= 5; j++) { const a = (i + .55) * p, b = (j + .5) * p; if (hypot(a, b) < R - 8) cross(g, cx + q * (d + a), cy + b, small ? 4 : 7, 'rgba(140,66,14,.42)', small ? 1 : 1.6); }
      /* 건너는 쪽의 극이 −: 양성자를 당긴다 */
      const neg = q * pull > 0; charge(g, cx + q * (R * .8 + d), cy - R * .8 + (small ? 0 : -8), small ? 9 : 17, neg ? -1 : 1);
    }
    /* 반 바퀴씩 이은 길: 오른쪽 반은 위로, 왼쪽 반은 아래로 돈다(+전하, ⊗) */
    const pts = []; let y = 0;
    const half = (i, k) => { const r = M.gap(i + 1, r1), q = i % 2 ? -1 : 1; let Y = 0; for (let j = 0; j < i; j++) Y += (j % 2 ? 1 : -1) * 2 * M.gap(j + 1, r1); const c = Y + (q > 0 ? -r : r), a = k * PI; return [cx + q * (d * .6 + r * sin(a)), cy + r1 * .9 + c + (q > 0 ? r : -r) * cos(a)]; };
    for (let i = 0; i < N; i++) { const K = i < n ? 1 : i === n ? f : 0; if (K) for (let k = 0; k <= 16; k++) pts.push(half(i, K * k / 16)); }
    let p = pts[pts.length - 1] || half(0, 0);
    if (n >= N) { const e = half(N - 1, 1), l = min(1, (t - N * T) / 1) * (small ? 150 : 330); p = [e[0] + l, e[1]]; pts.push(p); }
    pen.line(g, pts, 'rgba(255,255,255,.75)', small ? 4 : 7); pen.line(g, pts, POS, small ? 2 : 3.4);
    charge(g, p[0], p[1], small ? 6.5 : 11, 1);
    if (small) { const x = cx + R + 24; pen.text(g, '틈을 건널', x, cy - 62, 13.5, {al: 'left', w: 600}); pen.text(g, '때마다', x, cy - 43, 13.5, {al: 'left', w: 600}); pen.text(g, '빨라져요', x, cy - 24, 13.5, {al: 'left', w: 600, c: SPD}); pen.text(g, '반 바퀴 시간은', x, cy + 8, 13.5, {al: 'left', w: 600}); pen.text(g, '늘 같아요', x, cy + 27, 13.5, {al: 'left', w: 600, c: TIME}); }
    else {
      const x = cx + R + 46, W = w - 22 - x;
      card(g, x, cy - 96, W, 192);
      pen.text(g, '건넌 횟수', x + 18, cy - 68, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, `${n}번`, x + W - 18, cy - 68, 18, {al: 'right', halo: 0, w: 600});
      pen.text(g, '원의 크기', x + 18, cy - 34, 15, {al: 'left', halo: 0, c: C.soft}); pen.box(g, x + 18, cy - 16, W - 36, 11, 5, '#e6ecf1'); pen.box(g, x + 18, cy - 16, max(11, (W - 36) * sqrt((n + f) / (N + 1))), 11, 5, RAD);
      pen.text(g, '반 바퀴 시간', x + 18, cy + 24, 15, {al: 'left', halo: 0, c: C.soft}); pen.box(g, x + 18, cy + 42, W - 36, 11, 5, '#e6ecf1'); pen.box(g, x + 18, cy + 42, max(11, (W - 36) * (n >= N ? 1 : f)), 11, 5, '#c99a2e');
      pen.text(g, '늘 똑같아요', x + W / 2, cy + 74, 15, {halo: 0, c: TIME, w: 600});
    }
    pen.chip(g, '양성자', cx - R * .72, cy + R * .92, small ? 13 : 15, {c: POS});
  };

  /* ── 전선: 전자가 받는 힘을 모으면 ── */
  const wire = (g, w, h, m) => {
    const {A, small, ui} = m, x0 = A.x0 + (small ? 22 : 40), x1 = w - (small ? 22 : 60), H = h - A.y0, y = A.y0 + H * .56, k = ui.wire > 1 ? (still ? 1 : smooth(m.t / 1.4)) : 0, L = x1 - x0, up = (small ? 40 : 96) * k, Y = u => y - up * sin(u * PI), r = small ? 13 : 24, t = still ? 0 : m.t;
    room(g, w, h, m);
    const p = small ? 34 : 62; for (let a = x0 + p; a < x1 - p * .5; a += p) for (let b = A.y0 + (small ? 26 : 60); b < h - (small ? 26 : 60); b += p) cross(g, a, b, small ? 5 : 8.5, 'rgba(217,100,12,.4)', small ? 1.3 : 2);
    for (const q of [x0, x1]) { pen.box(g, q - (small ? 5 : 9), y - (small ? 24 : 42), small ? 10 : 18, h - y + (small ? 14 : 22), 3, '#7d8a96'); pen.box(g, q - (small ? 8 : 15), y - (small ? 9 : 16), small ? 16 : 30, small ? 18 : 32, 4, '#4f5c69'); }
    const U = Array.from({length: 41}, (_, i) => i / 40);
    if (k) pen.line(g, [[x0, y], [x1, y]], 'rgba(140,150,165,.6)', small ? 1.6 : 2.4, [7, 6]);
    pen.line(g, U.map(u => [x0 + L * u, Y(u)]), '#8a4f22', r * 2); pen.line(g, U.map(u => [x0 + L * u, Y(u)]), '#f0c096', r * 2 - (small ? 4 : 7));
    const n = small ? 6 : 8;
    for (let i = 0; i < n; i++) { const u = 1 - ((i / n + t * .06) % 1); if (u < .05 || u > .95) continue; const X = x0 + L * u, V = Y(u) + (i % 2 ? .25 : -.25) * r; if (k) pen.arrow(g, X, V, X, V - (small ? 27 : 52), PUSH, small ? 2.6 : 4.6); pen.arrow(g, X, V, X - (small ? 17 : 32), V, SPD, small ? 2.2 : 3.6); charge(g, X, V, small ? 6 : 10, -1); }
    pen.chip(g, small ? '전자는 왼쪽으로' : '전자는 왼쪽으로 흘러요(전류는 오른쪽)', x0 + (small ? 26 : 30), h - (small ? 26 : 56), small ? 13 : 16, {al: 'left', c: SPD, W: w});
  };

  const F = s => M.force(s.v, s.B), Rr = s => M.radius(s.v, s.B);
  const spd = v => tint(SPD, `${trim(v, 2)}만 km/s`), fld = B => tint(MAGT, `${trim(B, 2)} mT`);
  const circle = {
    k: '원 그리기', nick: '원을 그리는 전자',
    s: {v: 1, B: 1}, b: {v: 1, B: 1}, act: 'B', cols: '1.05fr 1.25fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '전자의 속력', u: '만 km/s', d: 2, fmt: x => trim(x, 2), min: .5, max: 2, step: .25, x0: 0, c: SPD},
      B: {i: 1, at: [0, 1], n: '자기장의 세기', u: 'mT', d: 2, fmt: x => trim(x, 2), min: .5, max: 2, step: .25, x0: 0, c: MAG, t: MAGT},
      F: {at: [1, .5], n: '옆으로 미는 힘', u: '×10⁻¹⁵ N', d: 1, c: PUSH, f: F, e: s => `전하 × ${spd(s.v)} × ${fld(s.B)}`},
      r: {at: [2, 0], n: '원의 반지름', u: 'cm', d: 1, c: RAD, f: Rr, e: () => '질량 × 속력 ÷ (전하 × 자기장)'},
      T: {at: [2, 1], n: '한 바퀴 도는 시간', u: 'ns', c: '#b98a1e', t: TIME, f: s => M.period(s.B), e: () => '속력이 바뀌어도 그대로예요'},
    },
    l: [['v', 'F', '빠를수록 세게'], ['B', 'F', '셀수록 세게'], ['F', 'r', '휘는 정도'], ['F', 'T']], fork: 'F',
    steps: [
      {
        k: '예상', h: '코일에 전류를 켜면<br>곧게 가던 전자는 어떻게 될까요?', p: '유리공 속의 전자총이 전자를 오른쪽으로 쏘고 있어요. 전자가 지나간 길은 푸르게 빛나요. 유리공 둘레의 코일에 전류를 흘리면 자석이 돼요.',
        s: {v: 1, B: 1}, show: [], fix: 1, ui: {off: 1, q: 1}, ask: ['코일 쪽으로 끌려간다', '더 빨라진다', '빙글 돌아온다'],
        a: {
          h: '빙글 돌아서<br>제자리로 와요', show: ['r'], ui: {off: 0, q: 0},
          p: ['철과 달리 전자는 자석 쪽으로 끌려가지 않아요. 가던 길에서 옆으로 휘어요.', '자기장은 전자를 빠르게도 느리게도 하지 못해요. 옆으로 휘게만 해요.', '맞아요. 옆으로 계속 휘다 보니 원이 돼요. 왜 그런지 하나씩 볼까요?'],
        },
        go: '왜 돌까요?',
      },
      {
        k: '조건', h: '자기장을 가로질러<br>움직여야 힘을 받아요', p: '가만히 있는 전자와 자기장을 따라 나란히 가는 전자는 아무 힘도 받지 않아요. 가로지를 때만 옆으로 밀려요. 이 힘을 <b>로런츠 힘</b>이라고 해요.',
        s: {v: 1, B: 1}, show: ['F'], lit: ['v', 'B', 'F'], fix: 1, ui: {three: 1},
      },
      {
        k: '방향', h: '힘은 가는 쪽의<br>바로 옆을 향해요', p: '이제 자기장이 화면 속으로 들어가게 돌려 봤어요. 힘은 속도에도 자기장에도 수직이에요. 전자는 음(−)전하라서 양(+)전하와 반대쪽으로 밀려요. <b>F = qvB</b>',
        s: {v: 1, B: 1}, show: ['F'], lit: ['v', 'B', 'F'], fix: 1, ui: {why: 1, f: 1, start: 1, names: 1},
      },
      {
        k: '원', h: '속력은 그대로인 채<br>방향만 계속 꺾여요', p: '힘이 언제나 가는 쪽과 수직이라 빨라지지도 느려지지도 않아요. 실에 매단 공처럼 원을 그려요. 로런츠 힘이 구심력이에요.',
        s: {v: 1, B: 1}, show: ['F', 'r'], lit: ['F', 'r'], fix: 1, ui: {f: 1, dial: 1, strobe: 1, rad: 1},
      },
      {
        k: '속력', h: '2배 빠르면 원이 2배,<br>그래도 함께 돌아와요', p: '빠른 전자는 덜 휘어서 큰 원을 돌아요. 길이 2배로 길지만 2배로 빠르니 한 바퀴 시간이 똑같아요. ns는 10억분의 1초예요.',
        s: {v: 1, B: 1}, b: {v: .5, B: 1}, act: 'v', show: ['F', 'r', 'T'], lit: ['v', 'F', 'r', 'T'], fix: 1, ui: {two: 1, lap: 1},
      },
      {
        k: '가속기', h: '한 바퀴 시간이 같아서<br>박자 맞춰 밀 수 있어요', p: '두 반달 사이의 틈에서 양성자를 당겨 빠르게 해요. 반 바퀴마다 +와 −를 바꾸면 점점 큰 원을 돌며 빨라지죠. 병원에서는 이 입자 가속기로 암 검사에 쓰는 약을 만들어요.',
        s: {v: 1, B: 1}, b: {v: 1, B: 1}, show: ['F', 'r', 'T'], lit: [], fix: 1, ui: {cyclo: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (hitWall(s) ? `반지름이 ${num(Rr(s), 1)} cm라<br>유리벽에 부딪혀요` : `반지름 ${num(Rr(s), 1)} cm인<br>원을 그려요`), p: '손잡이를 위아래로 끌거나 막대로 바꿔 보세요. 자기장이 셀수록 작은 원을 빨리 돌아요. 움직임은 아주 느리게 보여 줘요. <b>r = mv/qB</b>',
        s: {v: 1, B: 1.5}, b: {v: 1, B: 1}, ui: {f: 1, rad: 1, ghost: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자가 노란 고리를<br>따라 돌게 하세요', p: '속력은 1.5만 km/s로 정해져 있어요. 고리의 반지름은 5.7 cm예요.',
            s: {v: 1.5, B: .75}, b: {v: 1.5, B: .75}, show: [], fix: ['v'], ui: {goal: M.radius(1, 1), k: 1}, btn: '확인',
            ok: ({s}) => abs(Rr(s) - M.radius(1, 1)) < .1, yes: '맞았어요. 1.5 mT예요', yp: '1만 km/s에 1 mT일 때 5.7 cm였어요. 속력이 1.5배니까 자기장도 1.5배로 해야 같은 원을 그려요.',
            no: ({s}) => (s.B < 1.5 ? '아직 원이 커요. 더 세게 휘게 하려면 자기장을 어떻게 할까요?' : '이번에는 원이 너무 작아요.'),
          },
          {
            h: '양전자를 똑같이 쏘면<br>어디로 휠까요?', p: '양전자는 전자와 질량이 같고 전하만 양(+)인 입자예요. 병원의 PET 검사에 쓰여요.',
            s: {v: 1, B: 1}, b: {v: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {pair: 1}, after: {pair: 2}, then: m => { m.t = 0; }, ask: ['전자와 같은 쪽', '전자와 반대쪽', '휘지 않는다'], ok: 1,
            yes: '맞았어요. 위로 휘어요', yp: '전하의 부호가 반대면 힘의 방향도 반대예요. 양전자는 이렇게 휘어지는 쪽이 전자와 반대라는 사실로 발견됐어요.',
            why: ['질량이 같으니 원의 크기는 같아요. 방향은 전하의 부호가 정해요.', '', '전하가 있고 자기장을 가로지르니 힘을 받아요.'],
          },
          {
            h: '도는 도중에 자기장을 끄면<br>전자는 어떻게 될까요?', p: '코일의 전류를 갑자기 꺼요. 유리공 속은 진공에 가까워요.',
            s: {v: 1, B: 1}, b: {v: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {trail: 0}, after: {cut: 1}, then: m => { m.t = 0; }, ask: ['계속 원을 돈다', '가던 쪽으로 곧게 간다', '원의 가운데로 간다'], ok: 1,
            yes: '맞았어요. 곧게 나가요', yp: '옆으로 밀던 힘이 사라지니 그 순간 가던 방향으로 똑바로 가요. 돌리던 공의 실이 끊어진 것과 같아요.',
            why: ['계속 휘려면 계속 미는 힘이 있어야 해요. 자기장이 없으면 누가 밀까요?', '', '힘은 가운데 쪽이었지만, 힘이 사라지면 움직이던 방향만 남아요.'],
          },
          {
            h: '자기장 속 전선에<br>전류가 흐르면 어떻게 될까요?', p: '전류는 전선 속 전자들이 줄지어 움직이는 거예요. 전선 양 끝은 잡아 두었어요.',
            s: {v: 1, B: 1}, b: {v: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wire: 1}, after: {wire: 2}, then: m => { m.t = 0; }, ask: ['전선도 옆으로 밀린다', '전자만 밀려 튀어나온다', '아무 일도 없다'], ok: 0,
            yes: '맞았어요. 전선이 밀려요', yp: '전자 하나가 받는 힘은 아주 작아도 셀 수 없이 많은 전자가 함께 전선을 밀어요. 전동기와 스피커가 이 힘으로 움직여요.',
            why: ['', '전자는 전선 밖으로 나가지 못해요. 대신 전선을 밀겠지요.', '전선 속의 전자도 자기장을 가로질러 움직이고 있어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = tubeGeo(m, 0), r = Rr(m.s);
      return [{id: 'B', x: G.gx, y: min(G.gy + 2 * r * G.z, G.y + G.R - (m.small ? 8 : 12)), r: 32}];
    },
    pull(m, id, x, y) { const G = tubeGeo(m, 0), r = max(.5, (y - G.gy) / G.z / 2); m.set({B: clamp(round(M.radius(m.s.v, 1) / r * 4) / 4, .5, 2)}, 'B'); },
    draw(g, w, h, m) {
      if (m.ui.three) return three(g, w, h, m);
      if (m.ui.cyclo) return cyclo(g, w, h, m);
      if (m.ui.wire) return wire(g, w, h, m);
      main(g, w, h, m);
    },
  };
  const hitWall = s => 2 * Rr(s) - 8.2 > 11.9;

  /* ── 2. 나선: 긴 유리관. 자기장은 오른쪽을 향한다 ──
     관의 축이 오른쪽(x), y 는 위, z 는 보는 사람 쪽. 전자는 자기장 방향을 오른손 엄지로 잡고 감아쥔 쪽으로 돈다 */
  const TB = 1, HX = s => M.helix(s.v, TB, s.a), SK = .34;
  /* o: a 각, v 속력, L 관의 길이(cm), T 지난 시간 */
  const longTube = (g, m, b, o) => {
    const {small} = m, [x, y, W, R] = b, z = W / o.L, q = M.helix(o.v, TB, o.a), n = small ? 7 : 11;
    const g0 = g.createLinearGradient(0, y - R, 0, y + R); g0.addColorStop(0, '#2c3a63'); g0.addColorStop(.5, NIGHT); g0.addColorStop(1, '#141b31');
    g.beginPath(); g.ellipse(x, y, R * SK, R, 0, PI / 2, PI * 1.5); g.lineTo(x + W, y - R); g.ellipse(x + W, y, R * SK, R, 0, -PI / 2, PI / 2); g.closePath(); g.fillStyle = g0; g.fill();
    const X = i => x + W * (i + .5) / n;
    for (let i = 0; i < n; i++) ring(g, X(i), y, R * SK, R + (small ? 2 : 4), '#7a4a26', small ? 3 : 6, PI / 2, PI * 1.5);
    for (const k of [-.62, 0, .62]) pen.arrow(g, x + W * .02, y + k * R, x + W * .985, y + k * R, 'rgba(244,164,92,.42)', small ? 1.6 : 2.6);
    /* 전자의 길. blank 이면 아직 쏘지 않은 모습 */
    const rz = q.r * z, T0 = 2.4, x0 = x + W * .08, len = W * .93 - (x0 - x), pz = q.p * z, turns = pz > .5 ? min(9, len / pz) : 9, fr = still ? min(turns, 2.2) : pz > .5 ? min(turns, (o.T / T0) % (turns + .45)) : (o.T / T0);
    const P = f => { const u = -PI / 2 + f * TAU; return [x0 + f * pz - SK * rz * (sin(u) + 1), y - rz * cos(u), sin(u)]; };
    if (o.blank) { const [a, c] = P(0), l = small ? 34 : 70, q = o.a * PI / 180; pen.arrow(g, a, c, a + l * cos(q), c - l * sin(q), '#7fa9ff', small ? 3.4 : 6); charge(g, a, c, small ? 6 : 10.5, -1); }
    else {
    const full = pz > .5 ? turns : 1, N = max(8, round(full * 44)), pts = Array.from({length: N + 1}, (_, i) => P(full * i / N));
    g.globalAlpha = .28; for (let i = 0; i < N; i++) pen.line(g, [pts[i], pts[i + 1]], '#8fbcff', small ? 1.5 : 2.4); g.globalAlpha = 1;
    const M0 = max(1, round(min(fr, full) * 44)), tr = Array.from({length: M0 + 1}, (_, i) => P(min(fr, full) * i / M0));
    for (const front of [0, 1]) for (let i = 0; i < M0; i++) if ((tr[i][2] > 0 ? 1 : 0) === front) { if (front) pen.line(g, [tr[i], tr[i + 1]], 'rgba(120,190,255,.3)', small ? 5 : 10); pen.line(g, [tr[i], tr[i + 1]], front ? '#a9d6ff' : '#5d86c9', small ? 2.2 : 3.8); }
    const p = P(min(fr, turns > 8.9 ? fr : turns));
    if (o.v3) {
      const l = small ? 32 : o.v3 === 2 ? 84 : 58, k = o.v3 === 2 ? 0 : fr, u0 = -PI / 2 + k * TAU, s = P(k), sa = sin(o.a * PI / 180), ca = cos(o.a * PI / 180), dx = l * ca, dy = l * sa * -sin(u0), ex = -SK * l * sa * cos(u0);
      pen.arrow(g, s[0], s[1], s[0] + dx, s[1], '#7fe0a0', small ? 2.6 : 4.4); if (abs(dy) > 5 || abs(ex) > 5) pen.arrow(g, s[0], s[1], s[0] + ex, s[1] - dy, '#ee7fe0', small ? 2.6 : 4.4);
    }
    charge(g, p[0], p[1], small ? 6 : 10.5, -1);
    }
    for (let i = 0; i < n; i++) { ring(g, X(i), y, R * SK, R + (small ? 2 : 4), 'rgba(90,50,20,.8)', small ? 4 : 7.5, -PI / 2, PI / 2); ring(g, X(i), y, R * SK, R + (small ? 2 : 4), '#d98a50', small ? 2.6 : 5, -PI / 2, PI / 2); }
    g.beginPath(); g.ellipse(x + W, y, R * SK, R, 0, 0, TAU); g.fillStyle = 'rgba(160,190,240,.12)'; g.fill(); ring(g, x + W, y, R * SK, R, 'rgba(210,225,255,.5)', small ? 1.4 : 2.2);
    return {x0, z, pz, rz, P, fr, q};
  };
  const tubeBox = m => {
    const {w, h, A, small, ui} = m, H = h - A.y0, x = A.x0 + (small ? 26 : 46), W = w - (small ? 24 : 58) - x, low = ui.views;
    const R = small ? (low ? 46 : min(62, H * .3)) : min(low ? H * .235 : H * .3, 118);
    return [x, A.y0 + (small ? 12 : 26) + R + (low ? 0 : ui.pitch ? H * .05 : H * .1), W, R];
  };
  const LEN = m => (m.small ? 46 : 64);
  /* 앞에서 본 모습과 옆으로 간 거리 */
  const views = (g, m, b, K) => {
    const {small, h, w} = m, y0 = b[1] + b[3] + (small ? 14 : 34), H = h - y0 - (small ? 9 : 24), x = m.A.x0 + (small ? 8 : 24), x1 = w - (small ? 8 : 24), W1 = small ? 116 : 250, gap = small ? 7 : 18, px = small ? 13 : 15;
    card(g, x, y0, W1, H); card(g, x + W1 + gap, y0, x1 - x - W1 - gap, H);
    const R = min(H * .36, small ? 28 : 54), cx = x + W1 - R - (small ? 10 : 24), cy = y0 + H / 2, u = -PI / 2 + K.fr * TAU, k = K.q.r / 5.7;
    pen.text(g, '앞에서', x + (small ? 9 : 20), cy - (small ? 10 : 14), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? '원' : '원을 돌아요', x + (small ? 9 : 20), cy + (small ? 9 : 14), px, {al: 'left', halo: 0, c: PUSH, w: 600});
    /* 자기장이 보는 사람 쪽으로 온다: 전자는 시계 반대 방향 */
    ring(g, cx, cy, R * k, R * k, '#e2b7dc', small ? 2 : 3.4); pen.dot(g, cx, cy, small ? 2 : 3, MAG); charge(g, cx - R * k * sin(u), cy - R * k * cos(u), small ? 6 : 10, -1);
    const X0 = x + W1 + gap + (small ? 12 : 26), X1 = x1 - (small ? 14 : 28), Y = y0 + H * .62;
    pen.text(g, small ? '옆으로는 고르게' : '옆으로는 똑같은 빠르기로 가요', X0, y0 + H * .24, px, {al: 'left', halo: 0, c: RAD, w: 600});
    pen.line(g, [[X0, Y], [X1, Y]], '#d5e6da', small ? 4 : 7);
    const L = LEN(m), Z = (X1 - X0) / L, f = min(K.fr, 9), v = min(K.q.p * f * Z, X1 - X0);
    if (K.q.p > .5) for (let i = 0; i <= 9; i += .25) { const a = X0 + K.q.p * i * Z; if (i <= f && a <= X1) pen.dot(g, a, Y, i % 1 ? (small ? 2.4 : 4) : (small ? 4 : 6.5), RAD); }
    charge(g, X0 + v, Y, small ? 6 : 10, -1);
  };
  const spiral = (g, w, h, m) => {
    const {s, ui, small, fs} = m, b = tubeBox(m);
    room(g, w, h, m, 0);
    const K = longTube(g, m, b, {a: s.a, v: s.v, L: LEN(m), T: m.t, v3: ui.comp});
    const y = b[1] - b[3] - (small ? 0 : 4);
    if (ui.gun) {
      const [x, Y] = K.P(0), a = s.a * PI / 180, l = small ? 40 : 78;
      pen.arrow(g, x, Y, x + cos(a) * l, Y - sin(a) * l, '#7fa9ff', small ? 3.4 : 6);
      g.beginPath(); g.moveTo(x, Y); g.arc(x, Y, small ? 19 : 34, 0, -a, true); g.closePath(); g.fillStyle = 'rgba(255,217,130,.45)'; g.fill();
      pen.chip(g, `${num(s.a)}°`, x + cos(a / 2) * (small ? 40 : 66), Y - sin(a / 2) * (small ? 28 : 46), small ? 13 : 16, {c: SPD, W: w});
      for (const k of helixPart.knobs(m)) pen.knob(g, k.x, k.y, SPD, PI / 2 - a, m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    }
    if (ui.names) { const [x, Y] = K.P(0); pen.chip(g, small ? '나란한 쪽' : '자기장과 나란한 쪽', x + (small ? 26 : 54), Y + (small ? 13 : 22), small ? 13 : 15, {al: 'left', c: RAD, W: w}); pen.chip(g, '가로지르는 쪽', x + (small ? 12 : 20), Y - (small ? 28 : 72), small ? 13 : 15, {al: 'left', c: PUSH, W: w}); }
    if (ui.pitch && K.pz > 14) {
      const Y = b[1] + b[3] + (small ? 15 : 24), a = K.x0 + SK * K.rz * 0, e = min(a + K.pz, w - 12), P0 = K.P(0), P1 = K.P(1);
      for (const q of [P0, P1]) if (q[0] < w - 10) pen.line(g, [q, [q[0], Y]], RAD, small ? 1.4 : 2, [4, 4]);
      if (P1[0] < w - 14) { pen.span(g, P0[0], Y, P1[0], Y, RAD, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, `한 바퀴에 ${num(K.q.p)} cm`, (P0[0] + P1[0]) / 2, Y + (small ? 17 : 28), small ? 13 : 16, {c: RAD, W: w}); }
      if (ui.goal) { const X = P0[0] + ui.goal * K.z; pen.line(g, [[X, b[1] - b[3] - 6], [X, Y + 8]], '#e0a020', small ? 2 : 3.4, [7, 5]); pen.chip(g, '목표', X, b[1] - b[3] - (small ? 4 : 10), small ? 13 : 15, {c: '#8a6410'}); }
    }
    if (ui.views) views(g, m, b, K);
    if (ui.mag) pen.text(g, '자기장 →', b[0] + b[2], y - (small ? 6 : 14), small ? 13 : 16, {al: 'right', c: MAGT, w: 600});
  };
  /* 각을 바꾼 세 관 */
  const angles = (g, w, h, m) => {
    const {A, small} = m, H = h - A.y0 - (small ? 8 : 26), R = small ? 25 : min(52, H * .125), x = A.x0 + (small ? 66 : 126), W = w - (small ? 16 : 44) - x;
    room(g, w, h, m, 0);
    [[90, '90°'], [60, '60°'], [20, '20°']].forEach(([a, t], i) => {
      const y = A.y0 + (small ? 6 : 16) + H * (i + .5) / 3, L = W / (R / 6.4);
      const K = longTube(g, m, [x, y, W, R], {a, v: 1, L, T: m.t});
      const X = x - (small ? 38 : 78), l = small ? 24 : 42, q = a * PI / 180;
      pen.line(g, [[X - l * .45, y + (small ? 8 : 14)], [X + l * .75, y + (small ? 8 : 14)]], MAG, small ? 1.8 : 3); pen.arrow(g, X - l * .2, y + (small ? 8 : 14), X - l * .2 + cos(q) * l, y + (small ? 8 : 14) - sin(q) * l, SPD, small ? 2.8 : 4.6);
      pen.text(g, t, X - (small ? 14 : 26), y - (small ? 9 : 14), small ? 13.5 : 18, {w: 600, c: SPD});
    });
  };

  /* ── 지구 자기장 ── */
  const earth = (g, w, h, m) => {
    const {A, small, ui} = m, H = h - A.y0, x = A.x0 + (w - A.x0) * (small ? .56 : .55), y = A.y0 + H * .52, R = small ? 24 : min(54, H * .125), t = still ? 2.6 : m.t;
    /* 넓은 화면에서는 밤하늘을 둥근 창 안에만 둔다 */
    const px0 = A.x0 ? A.x0 + 10 : 0, py0 = A.x0 ? A.y0 + 6 : 0, pw = w - px0 - (A.x0 ? 24 : 0), pb = A.x0 ? h - 20 : h;
    if (A.x0) pen.fade(g, 0, 0, w, h, '#f7f7fd', '#fdfdff');
    g.save(); g.beginPath(); g.roundRect(px0, py0, pw, pb - py0, A.x0 ? 18 : 0); g.clip(); pen.fade(g, 0, 0, w, h, '#111a35', '#1e2a4f');
    for (let i = 0; i < 70; i++) pen.dot(g, (i * 137.5) % w, (i * 71.3) % h, i % 5 ? .8 : 1.5, 'rgba(255,255,255,.55)');
    const on = ui.earth !== 3, tilt = -.19, line = (L, q, a) => { const r = L * cos(a) ** 2 * R, X = q * r * cos(a), Y = -r * sin(a); return [x + X * cos(tilt) - Y * sin(tilt), y + X * sin(tilt) + Y * cos(tilt)]; }, lim = L => Math.acos(sqrt(1 / L));
    /* 태양에서 오는 입자: 자기장이 미치는 곳을 둥글게 비켜 간다 */
    const X0 = max(A.x0, 0), RM = 3.05 * R;
    if (ui.wind) for (let i = 0; i < (small ? 7 : 10); i++) {
      const y0 = (i - (small ? 3 : 4.5)) * (small ? 26 : 42) + (small ? 3 : 5), u = (t * .16 + i * .37) % 1, path = [];
      for (let k = 0; k <= 90; k++) {
        const px = mix(X0, w, k / 90), dx = (px - x) * (px > x ? .45 : 1);
        if (!on) { path.push([px, y + y0]); if (hypot(px - x, y0) < R) break; continue; }
        let lo = max(abs(y0), sqrt(max(0, RM * RM - dx * dx))), hi = abs(y0) + RM + 2; for (let q = 0; q < 24; q++) { const c = (lo + hi) / 2; if (c * (1 - RM * RM / (dx * dx + c * c)) < abs(y0)) lo = c; else hi = c; }
        path.push([px, y + (y0 < 0 ? -lo : lo)]);
      }
      g.globalAlpha = .5; pen.line(g, path, '#ffcf73', small ? 1.2 : 2); g.globalAlpha = 1;
      const q = path[min(path.length - 1, floor(u * 90))]; pen.dot(g, q[0], q[1], small ? 2.6 : 4.4, '#ffe2a0');
    }
    if (on) for (const L of [1.6, 2.25, 2.85]) for (const q of [-1, 1]) { const a = lim(L); pen.line(g, Array.from({length: 49}, (_, i) => line(L, q, mix(-a, a, i / 48))), 'rgba(244,164,92,.75)', small ? 1.4 : 2.4); }
    /* 지구 */
    const s = g.createRadialGradient(x - R * .4, y - R * .4, R * .1, x, y, R); s.addColorStop(0, '#7fc1ff'); s.addColorStop(1, '#2460b8'); pen.dot(g, x, y, R, s);
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.fillStyle = '#6cae6a'; for (const [a, b, c, d, e] of [[-.35, -.35, .42, .26, .5], [.25, .3, .3, .42, -.4], [-.5, .5, .22, .2, 0], [.55, -.5, .3, .16, .3]]) { g.beginPath(); g.ellipse(x + a * R, y + b * R, c * R, d * R, e, 0, 7); g.fill(); } g.restore();
    if (on) {
      /* 자기력선을 감으며 오가는 전자와 극지방의 오로라 */
      const L = 2.25, a = lim(L), wob = (q, k, f, amp) => { const p = line(L, q, k), e = line(L, q, k + .01), n = atan2(e[1] - p[1], e[0] - p[0]) + PI / 2, d = amp * cos(k) ** 3 * sin(f); return [p[0] + cos(n) * d, p[1] + sin(n) * d]; }, am = small ? 7 : 14;
      for (const q of [1, -1]) {
        const f = k => k * 46, seg = Array.from({length: 241}, (_, i) => wob(q, mix(-a * .93, a * .93, i / 240), f(mix(-a, a, i / 240)), am));
        g.globalAlpha = .5; pen.line(g, seg, '#8fc4ff', small ? 1.1 : 1.8); g.globalAlpha = 1;
        for (let j = 0; j < 2; j++) { const ph = ((t * .13 + j * .5 + (q > 0 ? 0 : .22)) % 1) * 2, k = (ph < 1 ? mix(-1, 1, ph) : mix(1, -1, ph - 1)), i = round((k + 1) / 2 * 240), p = seg[i]; charge(g, p[0], p[1], small ? 4 : 7, -1); }
      }
      for (const v of [-1, 1]) for (let i = 0; i < 15; i++) { const k = v * (PI / 2) + (i - 7) * .085, r1 = R * 1.02, r2 = R * (1.14 + .1 * sin(i * 1.7 + t * 1.6)), c = cos(k + tilt), d = sin(k + tilt); if (abs(i - 7) < 2.5) continue; pen.line(g, [[x + c * r1, y + d * r1], [x + c * r2, y + d * r2]], i % 3 ? 'rgba(110,245,160,.85)' : 'rgba(230,120,220,.8)', small ? 2.2 : 4); }
    }
    g.restore();
    if (ui.wind) pen.chip(g, small ? '우주에서 온 입자' : '태양과 우주에서 날아온 입자', px0 + (small ? 4 : 20), pb - (small ? 16 : 30), small ? 13 : 15, {al: 'left', c: '#8a6410'});
    if (on && ui.names) { pen.chip(g, '오로라', x + R * (small ? .5 : .45), y - R * (small ? 1.5 : 1.42), small ? 13 : 15, {al: 'left', c: RAD}); pen.chip(g, small ? '밴앨런대' : '밴앨런대: 입자가 갇혀 오가는 곳', x + R * 2.4 + (small ? 4 : 14), y + (small ? 44 : R * 1.75), small ? 13 : 15, {c: NEG, W: w}); }
  };

  /* ── 토카막: 자기력선을 둥글게 이으면 ── */
  const tokamak = (g, w, h, m) => {
    const {A, small} = m, H = h - A.y0, x = A.x0 + (w - A.x0) * .5, y = A.y0 + H * (small ? .5 : .49), a = small ? 118 : min((w - A.x0) * .33, 270), b = a * .4, d = small ? 36 : a * .31, t = still ? 1 : m.t, n = small ? 12 : 16;
    room(g, w, h, m, 0);
    const P = (f, r = 0, u = 0) => [x + (a + r * cos(u)) * cos(f), y + (b + r * cos(u) * .4) * sin(f) - r * sin(u) * .9];
    g.beginPath(); g.ellipse(x, y + d * 1.25, a + d * 1.2, b + d * .8, 0, 0, 7); g.fillStyle = 'rgba(80,80,110,.14)'; g.fill();
    const coil = f => { const c = P(f), s = abs(cos(f)), k = small ? 5 : 11; g.save(); g.translate(c[0], c[1]); g.beginPath(); g.ellipse(0, 0, d * (.34 + .72 * s) + 3, d * 1.12, 0, 0, 7); g.strokeStyle = '#6d3f1e'; g.lineWidth = k + 2; g.stroke(); g.strokeStyle = '#d98a50'; g.lineWidth = k; g.stroke(); g.restore(); };
    const F = Array.from({length: n}, (_, i) => (i + .5) * TAU / n);
    /* 뒤쪽 코일 → 통 → 플라스마 → 앞쪽 코일 */
    for (const f of F) if (sin(f) < 0) coil(f);
    ring(g, x, y, a, b, '#8f9cab', d * 1.7); ring(g, x, y, a, b, '#c9d2dc', d * 1.52); ring(g, x, y, a, b, '#3a2548', d * 1.3);
    ring(g, x, y, a, b, 'rgba(255,110,190,.35)', d * 1.02); ring(g, x, y, a, b, 'rgba(255,140,205,.6)', d * .62); ring(g, x, y, a, b, 'rgba(255,220,240,.75)', d * .22);
    for (const q of [-.3, .3]) pen.line(g, Array.from({length: 91}, (_, i) => P(i * TAU / 90, d * q * 1.2, 0)), 'rgba(255,190,110,.9)', small ? 1.2 : 2);
    for (let j = 0; j < 3; j++) {
      const f0 = t * .5 + j * TAU / 3, trail = Array.from({length: 71}, (_, i) => { const f = f0 - i * .016; return P(f, d * .34, f * 15); });
      pen.line(g, trail, 'rgba(60,110,220,.85)', small ? 1.6 : 2.8); charge(g, trail[0][0], trail[0][1], small ? 5 : 8.5, j ? 1 : -1);
    }
    for (const f of F) if (sin(f) >= 0) coil(f);
    pen.chip(g, small ? '1억 °C 플라스마' : '1억 °C가 넘는 플라스마', x, y, small ? 13 : 16, {c: PUSH});
    pen.chip(g, small ? '벽에 닿지 않아요' : '자기력선을 감고 돌아서 벽에 닿지 않아요', x, h - (small ? 16 : 34), small ? 13 : 16, {c: MAGT, W: w});
  };

  const helixPart = {
    k: '나선', nick: '나선을 그리는 전자',
    s: {a: 60, v: 1}, b: {a: 60, v: 1}, act: 'a', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      a: {i: 1, at: [0, 0], n: '자기장과 이루는 각', u: '°', min: 10, max: 90, step: 5, x0: 0, c: SPD, tag: () => ''},
      v: {i: 1, at: [0, 1], n: '전자의 속력', u: '만 km/s', d: 2, fmt: x => trim(x, 2), min: .5, max: 1, step: .25, x0: 0, c: '#5b6ee1'},
      vs: {at: [1, 0], n: '가로지르는 속력', u: '만 km/s', d: 2, c: PUSH, f: s => HX(s).vs, e: s => `${tint('#5b6ee1', trim(s.v, 2))} × sin ${tint(SPD, num(s.a) + '°')}`},
      vp: {at: [1, 1], n: '나란한 속력', u: '만 km/s', d: 2, c: RAD, f: s => HX(s).vp, e: s => `${tint('#5b6ee1', trim(s.v, 2))} × cos ${tint(SPD, num(s.a) + '°')}`},
      r: {at: [2, 0], n: '원의 반지름', u: 'cm', d: 1, c: PUSH, f: s => HX(s).r, e: () => '자기장은 1 mT 그대로'},
      p: {at: [2, 1], n: '한 바퀴에 나아간 거리', u: 'cm', d: 1, c: RAD, f: s => HX(s).p, e: () => '한 바퀴는 언제나 36 ns'},
    },
    l: [['a', 'vs', '클수록 가로질러요'], ['a', 'vp'], ['v', 'vs'], ['v', 'vp'], ['vs', 'r', '돌게 해요'], ['vp', 'p', '앞으로 가요']],
    steps: [
      {
        k: '예상', h: '비스듬히 들어간 전자는<br>어떤 길을 그릴까요?', p: '이번에는 긴 유리관이에요. 자기장이 관을 따라 오른쪽을 향해요. 전자를 자기장과 60°를 이루게 쏘아요.',
        s: {a: 60, v: 1}, show: [], fix: 1, ui: {ask: 1, mag: 1}, ask: ['비스듬한 직선', '찌그러진 원', '용수철 모양'],
        a: {h: '용수철 모양으로<br>감으며 나아가요', show: [], ui: {ask: 0, mag: 1}, p: ['자기장을 조금이라도 가로지르면 옆으로 힘을 받아 휘어요.', '도는 것은 맞아요. 그런데 도는 동안 옆으로도 계속 가요.', '맞아요. 이런 길을 나선이라고 해요. 왜 그런지 나눠 볼까요?']},
        go: '왜 나선일까요?',
      },
      {
        k: '나누기', h: '도는 움직임과<br>가는 움직임이 따로예요', p: '속도를 둘로 나눠요. 가로지르는 쪽은 힘을 받아 원을 돌고, 자기장과 나란한 쪽은 힘을 받지 않아 그대로 가요.',
        s: {a: 60, v: 1}, show: ['vs', 'vp'], lit: ['a', 'v', 'vs', 'vp'], fix: 1, ui: {comp: 2, names: 1, views: 1},
      },
      {
        k: '나선', h: '한 바퀴 돌 때마다<br>18 cm씩 나아가요', p: '한 바퀴는 언제나 36 ns예요. 그동안 1초에 5천 km의 빠르기로 옆으로 가니 18 cm예요. 그래서 고리 사이가 고르게 벌어져요.',
        s: {a: 60, v: 1}, show: ['vs', 'vp', 'r', 'p'], fix: 1, ui: {pitch: 1, comp: 1},
      },
      {
        k: '각도', h: '나란할수록<br>길게 늘어난 나선이 돼요', p: '90°로 똑바로 가로지르면 제자리에서 원을 돌아요. 각이 작아지면 원은 작아지고 고리 사이는 벌어져요. 어떤 각이든 자기력선을 감고 따라가요.',
        s: {a: 20, v: 1}, b: {a: 60, v: 1}, show: ['vs', 'vp', 'r', 'p'], fix: 1, ui: {tri: 1},
      },
      {
        k: '지구', h: '지구 자기장을 감고 오가다가<br>극지방에서 빛나요', p: '우주에서 온 입자는 자기력선을 감으며 남북을 오가요. 이렇게 갇힌 곳이 밴앨런대예요. 극지방으로 내려온 입자가 공기와 부딪치면 오로라가 돼요.',
        s: {a: 60, v: 1}, b: {a: 60, v: 1}, lit: [], fix: 1, ui: {earth: 1, wind: 1, names: 1},
      },
      {
        k: '토카막', h: '자기력선을 둥글게 이으면<br>빠져나갈 끝이 없어요', p: '핵융합 장치 토카막이에요. 1억 °C의 플라스마를 담을 그릇은 없어서 자기장에 감아 가둬요. 우리나라의 KSTAR는 2024년에 48초 동안 가뒀다고 발표했어요.',
        s: {a: 60, v: 1}, lit: [], fix: 1, ui: {toka: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.a > 87 ? '똑바로 가로지르면<br>제자리에서 돌아요' : `한 바퀴 돌 때마다<br>${num(HX(s).p)} cm씩 나아가요`), p: '화살표 끝을 끌어 쏘는 방향을 바꿔 보세요. 가로지르는 만큼 큰 원을 돌고, 나란한 만큼 멀리 가요.',
        s: {a: 45, v: 1}, b: {a: 60, v: 1}, ui: {gun: 1, pitch: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '한 바퀴에 31 cm씩<br>나아가게 쏘아 보세요', p: '속력은 1만 km/s예요. 노란 줄이 31 cm 떨어진 자리예요.',
            s: {a: 70, v: 1}, b: {a: 70, v: 1}, show: ['vs', 'vp'], fix: ['v'], ui: {gun: 1, pitch: 1, k: 1, goal: 30.9}, btn: '확인',
            ok: ({s}) => abs(HX(s).p - 30.9) < .8, yes: '맞았어요. 30°예요', yp: '똑바로 따라가면 36 cm예요. cos 30°가 0.87이라서 36 × 0.87 = 31 cm가 돼요.',
            no: ({s}) => (HX(s).p < 30.9 ? '아직 짧아요. 자기장과 더 나란하게 쏘아 보세요.' : '너무 멀리 가요. 조금 더 가로지르게 쏘아 보세요.'),
          },
          {
            h: '오로라는 왜<br>극지방에서 잘 보일까요?', p: '우주에서 온 입자가 공기와 부딪쳐 내는 빛이에요.',
            s: {a: 60, v: 1}, b: {a: 60, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {earth: 1, wind: 1}, after: {names: 1}, ask: ['공기가 차가워서', '자기력선이 그리로 모여서', '해가 낮게 떠서'], ok: 1,
            yes: '맞았어요. 자기력선이 모여요', yp: '전하를 띤 입자는 자기력선을 가로지르지 못하고 감고 따라가요. 자기력선은 극지방에서 땅으로 들어가니 입자도 그리로 내려와요.',
            why: ['차가운 공기라고 더 빛나지는 않아요. 입자가 어디로 내려오는지 보세요.', '', '햇빛이 아니라 입자가 만드는 빛이에요. 그래서 밤에 보여요.'],
          },
          {
            h: '지구 자기장이 사라지면<br>어떻게 될까요?', p: '노란 점은 태양과 우주에서 날아오는, 전하를 띤 빠른 입자예요.',
            s: {a: 60, v: 1}, b: {a: 60, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {earth: 2, wind: 1}, after: {earth: 3}, ask: ['입자가 지구로 곧장 온다', '입자가 더 멀리 비켜 간다', '달라지지 않는다'], ok: 0,
            yes: '맞았어요. 곧장 날아와요', yp: '지금은 자기장이 입자를 휘게 해서 많은 수가 비켜 가요. 자기장은 눈에 보이지 않는 방패예요. 공기도 남은 입자를 막아 줘요.',
            why: ['', '비켜 가게 하는 힘은 자기장이 만들어요. 그 힘이 없어지면요?', '전하를 띤 입자는 자기장을 가로지르면 휘어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const b = tubeBox(m), l = m.small ? 40 : 78, a = m.s.a * PI / 180, x0 = b[0] + b[2] * .08;
      return [{id: 'a', x: x0 + cos(a) * (l + 12), y: b[1] - sin(a) * (l + 12), r: 32}];
    },
    pull(m, id, x, y) { const b = tubeBox(m), x0 = b[0] + b[2] * .08; m.set({a: clamp(round(atan2(b[1] - y, max(1, x - x0)) / PI * 36) * 5, 10, 90)}, 'a'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.tri) return angles(g, w, h, m);
      if (ui.earth) return earth(g, w, h, m);
      if (ui.toka) return tokamak(g, w, h, m);
      if (ui.ask) {
        const b = tubeBox(m); room(g, w, h, m, 0);
        longTube(g, m, b, {a: 60, v: 1, L: LEN(m), T: 0, blank: 1});
        pen.text(g, '?', b[0] + b[2] * .55, b[1], small ? 40 : 84, {c: '#ffd9a0', halo: 0, w: 700});
        pen.text(g, '자기장 →', b[0] + b[2], b[1] - b[3] - (small ? 9 : 18), small ? 13 : 16, {al: 'right', c: MAGT, w: 600});
        return;
      }
      spiral(g, w, h, m);
    },
  };
  Flow.add('E14-01', {parts: [circle, helixPart]});
})();
