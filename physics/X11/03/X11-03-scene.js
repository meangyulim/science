/* X11-03 환산 질량: 보이지 않는 행성 때문에 흔들리는 별, 용수철로 이어진 두 원자. 계산은 X11-03-model.js
   두 물체가 서로에게만 힘을 주면, 간격 r 의 운동은 질량 μ = m₁m₂/(m₁+m₂) 인 물체 하나의 운동과 같다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X11_03;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot, atan2, cbrt, sqrt} = Math, TAU = PI * 2;
  const STAR = C.orange, START = C.orangeT, PL = '#187a74', GAP = C.plum, GREY = '#66747f', TIME = '#7b5a2e', V = C.blue, PUSH = C.red, OK = C.green;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const fade = (t, T, q = .3) => clamp(min(t / q, (T - t) / q), 0, 1);
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { if (r <= 0) return; g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,45,95,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 6; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };
  const blend = (a, b, q) => { const f = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = f(a), B = f(b); return `rgb(${A.map((x, i) => round(mix(x, B[i], q))).join(',')})`; };
  /* 별빛의 빛깔: q 가 1 이면 멀어지며 가장 붉게, −1 이면 다가오며 가장 푸르게 */
  const hue = q => (q > 0 ? blend('#f3bf45', '#dd3d2c', min(1, q)) : q > -.45 ? blend('#f3bf45', '#45b083', -q / .45) : blend('#45b083', '#2f74e0', min(1, (-q - .45) / .55)));
  /* r 위에 점 둘: 한글 글꼴에 없어서 따로 찍는다 */
  const RDD = '<span style="position:relative">r<span aria-hidden="true" style="position:absolute;left:50%;top:.36em;width:.14em;height:.14em;border-radius:50%;background:currentColor;margin-left:-.18em;box-shadow:.25em 0 0 currentColor"></span></span>';

  /* ══ 1. 별과 행성 ══ */
  const P = s => M.pair(s.mp, s.a);
  const space = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0;
    pen.fade(g, 0, 0, w, h, '#d3d6f0', '#e4e5f6', '#f4f1fa');
    for (let i = 0; i < 46; i++) { const x = A.x0 + W * ((i * .618 + .07) % 1), y = h * ((i * .377 + .11) % 1), r = (i % 5 ? 1.3 : 2.5) * (small ? .7 : 1), c = i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(140,146,205,.55)'; if (i % 5) pen.dot(g, x, y, r, c); else { pen.line(g, [[x - r * 2, y], [x + r * 2, y]], c, 1.3); pen.line(g, [[x, y - r * 2], [x, y + r * 2]], c, 1.3); } }
    veil(g, m, h, '250,250,254');
  };
  const sun = (g, x, y, r, c = '#f3bf45') => {
    const s = g.createRadialGradient(x, y, r * .6, x, y, r * 1.9); g.save(); g.globalAlpha *= .5; s.addColorStop(0, c); s.addColorStop(1, 'rgba(255,255,255,0)'); pen.dot(g, x, y, r * 1.9, s); g.restore();
    pen.dot(g, x, y, r, c); g.save(); g.globalAlpha *= .5; pen.dot(g, x - r * .22, y - r * .25, r * .6, 'rgba(255,255,255,.55)'); g.restore(); ring(g, x, y, r, 'rgba(120,70,10,.22)', 1.4);
  };
  const orb = (g, x, y, r, o = {}) => {
    g.save(); g.globalAlpha *= o.ghost ? .3 : 1; const s = g.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r * 1.05); s.addColorStop(0, '#7fd0c4'); s.addColorStop(1, '#187a74'); pen.dot(g, x, y, r, s); g.restore();
    if (o.ghost) ring(g, x, y, r + 1, '#187a74', 1.6, [4, 3]);
  };
  /* 도는 중심: 십자 */
  const cross = (g, x, y, r) => { pen.line(g, [[x - r, y], [x + r, y]], '#fff', r * .75); pen.line(g, [[x, y - r], [x, y + r]], '#fff', r * .75); pen.line(g, [[x - r, y], [x + r, y]], C.ink, r * .32); pen.line(g, [[x, y - r], [x, y + r]], C.ink, r * .32); };

  /* 1, 2: 별과 행성. 질량 비 4 : 1 로 크게 그린다 */
  const orbit = (g, w, h, m, o = {}) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, L = HH * (o.arm ? .44 : .5), cx = A.x0 + W * .5, cy = A.y0 + HH * .5, th = (still ? .9 : m.t * TAU / 5.5 + .9), r1 = L * .2, r2 = L * .8, R = small ? 15 : 27, rp = small ? 6.5 : 12, ux = cos(th), uy = sin(th), sx = cx - ux * r1, sy = cy - uy * r1, px = cx + ux * r2, py = cy + uy * r2;
    space(g, w, h, m);
    ring(g, cx, cy, r2, 'rgba(24,122,116,.4)', small ? 1.4 : 2, [6, 6]);
    const fog = o.hide ? 1 : o.open ? 1 - ease(m.t / .8) : 0;
    if (fog < 1) {
      ring(g, cx, cy, r1, 'rgba(190,110,20,.55)', small ? 1.4 : 2, [5, 4]);
      if (o.arm) { pen.line(g, [[sx, sy], [px, py]], 'rgba(35,48,59,.55)', small ? 1.6 : 2.6); for (let i = 0; i <= 5; i++) { const q = -r1 + L * i / 5, x = cx + ux * q, y = cy + uy * q, k = small ? 4 : 7; pen.line(g, [[x - uy * k, y + ux * k], [x + uy * k, y - ux * k]], 'rgba(35,48,59,.55)', small ? 1.4 : 2.2); } }
      sun(g, sx, sy, R);
      cross(g, cx, cy, small ? 5 : 8);
    }
    orb(g, px, py, rp);
    if (o.arm) {
      const f = small ? 26 : 50; shot(g, px - ux * (rp + 2), py - uy * (rp + 2), px - ux * (rp + 2 + f), py - uy * (rp + 2 + f), PUSH, small ? 3.6 : 6); const b = r1 - R - 2; shot(g, cx - ux * b, cy - uy * b, cx - ux * (b - f), cy - uy * (b - f), PUSH, small ? 3.6 : 6);
      const d1 = r1 + R + (small ? 17 : 28), d2 = r2 + rp + (small ? 15 : 26); pen.chip(g, '별 4', cx - ux * d1 * 1.05, cy - uy * d1, fs, {c: START, W: w}); pen.chip(g, '행성 1', cx + ux * d2 * (small ? 1.12 : 1.06), cy + uy * d2, fs, {c: PL, W: w});
      const X = A.x0 + W * (small ? .02 : .03), y0 = A.y0 + (small ? 12 : 34); pen.text(g, '별 4 × 1칸', X, y0, small ? 13.5 : 17, {al: 'left', c: START, w: 600}); pen.text(g, '행성 1 × 4칸', X, y0 + (small ? 21 : 30), small ? 13.5 : 17, {al: 'left', c: PL, w: 600});
    }
    if (fog > 0) { g.save(); g.globalAlpha = fog; const q = r1 + R * 1.5 + (small ? 6 : 12), s = g.createRadialGradient(cx, cy, q * .3, cx, cy, q); s.addColorStop(0, '#fff6df'); s.addColorStop(.75, '#ffeec4'); s.addColorStop(1, 'rgba(255,238,196,.85)'); pen.dot(g, cx, cy, q, s); ring(g, cx, cy, q, 'rgba(190,130,30,.5)', 2, [6, 5]); pen.text(g, '별은?', cx, cy, small ? 16 : 24, {halo: 0, c: START, w: 600}); g.restore(); }
    pen.text(g, small ? '흔들림은 크게 그림' : '별의 움직임은 크게 그렸어요', w - (small ? 8 : 24), h - (small ? 11 : 20), small ? 13 : 14.5, {al: 'right', c: C.soft});
  };

  /* 별빛: 화면에서 별이 cw 로 가는 빛을 내며 실제로 움직인다. 그래서 파동의 간격이 저절로 좁아지고 넓어진다 */
  const TL = 4.4;
  const light = (g, w, h, m, o = {}) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, t = still ? TL * 1.02 : m.t, om = TAU / TL, cy = A.y0 + HH * (small ? .33 : .34), cx = A.x0 + W * (small ? .22 : .23), r2 = min(W * .2, HH * .29), r1 = HH * (small ? .085 : .1), R = small ? 11 : 21, cw = W * .36, xt = w - (small ? 44 : 92);
    const at = u => [cx + r1 * sin(om * u), cy - r1 * cos(om * u)], vs = u => cos(om * u); /* vs > 0 이면 우리(오른쪽) 쪽으로 다가온다 */
    space(g, w, h, m);
    const [sx, sy] = at(t);
    ring(g, cx, cy, r2, 'rgba(24,122,116,.35)', 1.6, [5, 6]); ring(g, cx, cy, r1, 'rgba(190,110,20,.5)', 1.6, [5, 4]);
    /* 빛의 파동 */
    const from = u => { let e = t - (u - sx) / cw; for (let i = 0; i < 4; i++) e = t - (u - at(e)[0]) / cw; return e; }, n = small ? 84 : 128, x0 = sx + R + 3, amp = small ? 6 : 12, F = small ? 5 : 6;
    let p = null, c = '';
    for (let i = 0; i <= n; i++) { const u = mix(x0, xt - (small ? 20 : 42), i / n), e = from(u), y = mix(at(e)[1], cy, clamp((u - cx) / (xt - cx), 0, 1)) + amp * sin(TAU * F * e) * min(1, i / 8), q = hue(-vs(e)); if (p) pen.line(g, [p, [u, y]], c, small ? 2.4 : 4.2); p = [u, y]; c = q; }
    sun(g, sx, sy, R, hue(-vs(t))); cross(g, cx, cy, small ? 4 : 6);
    if (!o.ask) orb(g, cx - (sx - cx) / r1 * r2, cy - (sy - cy) / r1 * r2, small ? 5.5 : 10, {ghost: !o.told}); 
    /* 망원경 */
    const k = small ? .52 : 1, e = from(xt - (small ? 20 : 42)), q = -vs(e);
    g.save(); g.translate(xt, cy); g.scale(k, k); pen.line(g, [[14, 6], [-6, 62]], '#7d8a97', 5); pen.line(g, [[14, 6], [36, 62]], '#7d8a97', 5); pen.box(g, -42, -17, 66, 34, 6, '#4c5a78'); pen.box(g, -48, -21, 11, 42, 4, '#2f3b55'); pen.box(g, 24, -10, 22, 20, 4, '#6b7a99'); pen.dot(g, 14, 8, 7, '#2f3b55'); g.restore();
    pen.text(g, '우리', xt, cy + (small ? 44 : 82), small ? 13 : 15.5, {c: '#2f3b55', w: 600});
    /* 별빛의 띠: 검은 흡수선이 옮겨 간다 */
    const bw = small ? 92 : 190, bh = small ? 15 : 26, bx = w - bw - (small ? 8 : 24), by = A.y0 + (small ? 3 : 16), s = g.createLinearGradient(bx, 0, bx + bw, 0); [['#6a55d6', 0], ['#3f86e0', .22], ['#4db879', .45], ['#f0cf4a', .65], ['#ec8a3c', .82], ['#d8402f', 1]].forEach(([a, b]) => s.addColorStop(b, a)); pen.box(g, bx, by, bw, bh, 4, s); const lx = bx + bw * (.55 + .2 * q); pen.line(g, [[bx + bw * .55, by + bh], [bx + bw * .55, by + bh + 5]], GREY, 1.6); pen.box(g, lx - 2, by, small ? 3 : 4.5, bh, 0, '#1b2130');
    pen.text(g, small ? '흡수선' : '별빛 속의 검은 선', bx - (small ? 5 : 10), by + bh / 2, small ? 13 : 15, {al: 'right', c: C.soft});
    /* 망원경에서 잰 속력 */
    const gx = A.x0 + (small ? 6 : 14), gw = W - (small ? 12 : 34), gy = A.y0 + HH * (small ? .68 : .7), gh = h - gy - (small ? 4 : 14), l = small ? 58 : 104, all = TL * 2, u = ((t % all) + all) % all, X = z => gx + l + (gw - l - (small ? 10 : 24)) * z / all, ym = gy + gh / 2, a = gh * .36;
    card(g, gx, gy, gw, gh, small ? 9 : 12);
    pen.text(g, '멀어져요', gx + l - (small ? 5 : 12), ym - a * .8, small ? 13 : 15, {al: 'right', halo: 0, c: '#c23323', w: 600}); pen.text(g, '다가와요', gx + l - (small ? 5 : 12), ym + a * .8, small ? 13 : 15, {al: 'right', halo: 0, c: '#1f5fc4', w: 600});
    pen.line(g, [[X(0), ym], [X(all), ym]], '#b9c4ce', 1.4);
    const lag = t - e, val = z => -vs(z - lag);
    let q0 = null; for (let i = 0; i <= 84; i++) { const z = all * i / 84, r = [X(z), ym - a * val(z)]; if (q0) pen.line(g, [q0, r], z <= u ? hue(val(z)) : 'rgba(90,100,130,.2)', z <= u ? (small ? 2.6 : 4.4) : 2); q0 = r; }
    pen.dot(g, X(u), ym - a * val(u), small ? 4.5 : 7, hue(q)); ring(g, X(u), ym - a * val(u), small ? 4.5 : 7, '#fff', 1.6);
    if (!small) pen.text(g, '색과 별의 움직임은 크게 그렸어요', w - 24, gy - 14, 14.5, {al: 'right', c: C.soft});
    if (o.told) { /* 별과 행성의 속도가 늘 반대라는 것 */
      const v = vs(t), L = (small ? 24 : 46), qx = cx - (sx - cx) / r1 * r2, qy = cy - (sy - cy) / r1 * r2; if (abs(v) > .25) { shot(g, sx, sy, sx + v * L, sy, START, small ? 3.6 : 6); shot(g, qx, qy, qx - v * L * 1.5, qy, PL, small ? 3.6 : 6); }
    }
    void fs;
  };

  /* 간격만 보기: 찌그러진 궤도, 질량 비 2 : 1 */
  const only = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, T = 5.2, q = M.kepler(.4, still ? 1.9 : (m.t % T) / T * TAU), pad = small ? 6 : 14, cw = (W - pad * 3 - (small ? 0 : 10)) / 2, ch = HH - pad * 2 - (small ? 0 : 4), y0 = A.y0 + pad, S = min(cw * .36, ch * .37), tilt = -.35, rot = (x, y) => [x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt)], yc = y0 + ch * .46, R = small ? 11 : 20, rp = small ? 6.5 : 12;
    space(g, w, h, m);
    const path = (ox, oy, k, c) => { const p = []; for (let i = 0; i <= 72; i++) { const z = M.kepler(.4, i / 72 * TAU), [x, y] = rot(z.x * k, z.y * k); p.push([ox + x, oy - y]); } pen.line(g, p, c, small ? 1.4 : 2, [5, 5]); };
    const [rx, ry] = rot(q.x * S, q.y * S);
    [0, 1].forEach(i => {
      const x = A.x0 + pad + i * (cw + pad), [dx, dy] = rot(-.4 * S, 0);
      card(g, x, y0, cw, ch);
      if (!i) {
        const ox = x + cw / 2 - dx * .33, oy = yc + dy * .33, s = [ox - rx / 3, oy + ry / 3], p = [ox + rx * 2 / 3, oy - ry * 2 / 3];
        path(ox, oy, -S / 3, 'rgba(190,110,20,.55)'); path(ox, oy, S * 2 / 3, 'rgba(24,122,116,.5)');
        shot(g, ...s, ...p, GAP, small ? 3.4 : 5.4); sun(g, ...s, R); orb(g, ...p, rp); cross(g, ox, oy, small ? 4 : 6);
      } else {
        const ox = x + cw / 2 - dx, oy = yc + dy, p = [ox + rx, oy - ry];
        path(ox, oy, S, 'rgba(160,58,148,.45)');
        shot(g, ox, oy, ...p, GAP, small ? 3.4 : 5.4); pen.dot(g, ox, oy, small ? 4 : 6.5, C.ink); pen.dot(g, ...p, small ? 7 : 12.5, GAP); pen.text(g, 'μ', p[0], p[1] + .5, small ? 13 : 17, {halo: 0, c: '#fff', w: 600});
      }
      const len = small ? 13.5 : 16.5; pen.text(g, i ? (small ? '하나만 돌아요' : '한 끝을 붙박으면 하나만 돌아요') : small ? '둘 다 돌아요' : '별도 행성도 돌아요', x + cw / 2, y0 + ch - (small ? 13 : 24), len, {halo: 0, c: i ? GAP : C.ink, w: 600});
      pen.text(g, `간격 ${num(q.r, 2)}`, x + (small ? 8 : 18), y0 + (small ? 13 : 24), small ? 13 : 16, {al: 'left', halo: 0, c: GAP, w: 600});
    });
    void fs;
  };

  /* 3 kg 와 1 kg 가 3 N 으로 서로 당긴다. 아래는 0.75 kg 하나 */
  const tug = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, T = 6.4, t = still ? 1.9 : m.t % T, u = clamp((t - .9) / 2, 0, 1), al = fade(t, T), D = W * (small ? .42 : .44), k = D / 2, x0 = A.x0 + W * (small ? .24 : .24), Y = [A.y0 + HH * (small ? .27 : .28), A.y0 + HH * (small ? .75 : .74)], R3 = small ? 17 : 31, R1 = small ? 12 : 21, Rm = small ? 11 : 19, f = small ? 32 : 62, sw = small ? 3.6 : 6, gap = 2 * (1 - u * u), hit = u >= 1;
    space(g, w, h, m); g.save(); g.globalAlpha = al;
    const a3 = x0 + .5 * u * u * k, a1 = x0 + D - 1.5 * u * u * k;
    /* 위: 맞닿은 면 사이의 간격이 2 m */
    pen.line(g, [[a3, Y[0]], [a1, Y[0]]], '#8c96a5', small ? 1.6 : 2.4);
    cross(g, x0 + .5 * k, Y[0], small ? 4 : 6);
    sun(g, a3 - R3, Y[0], R3); pen.text(g, '3 kg', a3 - R3, Y[0], small ? 13 : 17, {halo: 0, c: '#5c3a00', w: 600});
    orb(g, a1 + R1, Y[0], R1); pen.text(g, small ? '1' : '1 kg', a1 + R1, Y[0], small ? 13 : 14.5, {halo: 0, c: '#fff', w: 600});
    /* 아래: 벽과 0.75 kg */
    const b = x0 + D - 2 * u * u * k; pen.box(g, x0 - (small ? 10 : 20), Y[1] - (small ? 22 : 42), small ? 10 : 20, small ? 44 : 84, 3, '#8a94a8'); for (let i = 0; i < 5; i++) { const y = Y[1] - (small ? 20 : 38) + i * (small ? 10 : 19); pen.line(g, [[x0 - (small ? 10 : 20), y + (small ? 5 : 9)], [x0 - 1, y - (small ? 1 : 2)]], 'rgba(255,255,255,.55)', small ? 1.2 : 2); }
    pen.line(g, [[x0, Y[1]], [b, Y[1]]], '#8c96a5', small ? 1.6 : 2.4); pen.dot(g, b + Rm, Y[1], Rm, GAP); pen.text(g, small ? 'μ' : '0.75', b + Rm, Y[1] + .5, small ? 14 : 14.5, {halo: 0, c: '#fff', w: 600});
    if (!hit) {
      const yy = (y, r) => y - r - (small ? 9 : 15);
      shot(g, a3 - R3, yy(Y[0], R3), a3 - R3 + f, yy(Y[0], R3), PUSH, sw); pen.chip(g, '3 N', a3 - R3 - 5, yy(Y[0], R3), small ? 13 : fs, {al: 'right', c: PUSH, W: w});
      shot(g, a1 + R1, yy(Y[0], R3), a1 + R1 - f * 1, yy(Y[0], R3), PUSH, sw); pen.chip(g, '3 N', a1 + R1 + 5, yy(Y[0], R3), small ? 13 : fs, {al: 'left', c: PUSH, W: w});
      shot(g, b + Rm, yy(Y[1], Rm), b + Rm - f, yy(Y[1], Rm), PUSH, sw); pen.chip(g, '3 N', b + Rm + 5, yy(Y[1], Rm), small ? 13 : fs, {al: 'left', c: PUSH, W: w});
    }
    const ya = Y[0] + R3 + (small ? 13 : 24), yb = Y[1] + (small ? 32 : 58), e = small ? 13 : fs;
    pen.chip(g, '1 m/s²', a3 - R3, ya, e, {c: START, W: w}); pen.chip(g, '3 m/s²', max(a1 + R1, a3 - R3 + (small ? 62 : 110)), ya, e, {c: PL, W: w});
    pen.chip(g, '4 m/s²', max(b + Rm, x0 + (small ? 22 : 40)), yb, e, {c: GAP, W: w});
    const R = w - (small ? 8 : 26);
    [0, 1].forEach(i => pen.chip(g, hit ? (i ? '벽에 닿았어요' : '만났어요') : `간격 ${num(gap, 1)} m`, R, Y[i], e, {al: 'right', c: hit ? OK : GAP, W: w}));
    g.restore();
    pen.text(g, '2배 느리게', w - (small ? 8 : 24), h - (small ? 9 : 16), small ? 13 : 14.5, {al: 'right', c: C.soft});
  };

  /* 태양과 목성: 태양의 크기와 도는 원은 실제 비율 */
  const jove = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, p = P(s), T = 6.5, th = still ? .7 : m.t * TAU / T + .7, r1 = HH * (small ? .2 : .205), R = r1 * M.RSUN / p.r1, cx = A.x0 + W * (small ? .42 : .47), cy = A.y0 + HH * .5, ux = cos(th), uy = -sin(th), sx = cx - ux * r1, sy = cy - uy * r1;
    space(g, w, h, m);
    ring(g, cx, cy, r1, 'rgba(190,110,20,.7)', small ? 1.6 : 2.4, [6, 5]);
    sun(g, sx, sy, R); pen.text(g, '태양', sx - ux * R * .35, sy - uy * R * .35, small ? 14 : 20, {halo: 0, c: '#5c3a00', w: 600});
    pen.line(g, [[cx, cy], [sx, sy]], C.ink, small ? 1.6 : 2.4); pen.dot(g, sx, sy, small ? 2.6 : 4, C.ink); cross(g, cx, cy, small ? 5 : 8);
    const L = small ? 40 : 76; /* 태양의 속도: 도는 방향 */
    shot(g, sx, sy, sx + sin(th) * L, sy + cos(th) * L, V, small ? 4 : 7);
    /* 목성 쪽 */
    const a = small ? 26 : 46, b = min(HH * .4, W * .3); pen.arrow(g, cx + ux * a, cy + uy * a, cx + ux * (b - (small ? 4 : 8)), cy + uy * (b - (small ? 4 : 8)), PL, small ? 3 : 5); pen.chip(g, '목성', cx + ux * (b + (small ? 14 : 22)), cy + uy * (b + (small ? 8 : 12)), fs, {c: PL, W: w});
    const X = w - (small ? 8 : 24), y1 = A.y0 + (small ? 14 : 34); pen.chip(g, `${num(p.v1, 1)} m/s`, X, y1, small ? 14 : 19, {al: 'right', c: V, W: w});
    pen.chip(g, `${num(((still ? 3 : m.t) % T) / T * p.T, 1)}년`, X, y1 + (small ? 28 : 42), small ? 14 : 19, {al: 'right', c: TIME, W: w});
    pen.text(g, small ? '목성은 1000배 밖' : '목성은 이 원의 1000배쯤 바깥에 있어요', X, h - (small ? 11 : 20), small ? 13 : 14.5, {al: 'right', c: C.soft}); if (!small) pen.text(g, '태양의 크기와 도는 원은 실제 비율이에요', X, h - 42, 14.5, {al: 'right', c: C.soft});
  };

  /* 바꿔 보기와 문제: 위에는 도는 모습, 아래는 별의 속력 */
  const RATE = 1.6, SHOW = 24, SCL = [15, 40, 100, 300, 800];
  const watch = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, HH = h - A.y0, p = P(s), asked = ui.q, top = HH * (asked ? 1 : .58), k = min(top * (asked ? .42 : .47), W * .26) / (asked ? 5.4 : 6.2), cx = A.x0 + W * (asked ? .4 : .3), cy = A.y0 + top * .5 + (small || asked ? 0 : 4), wait = ui.wait === 1, t = still ? 6 : m.t, yr = t * RATE, th = TAU * yr / p.T, ex = 50 / M.SUN * s.mp * s.a, R = small ? 7 : asked ? 15 : 12;
    space(g, w, h, m);
    if (asked) { ring(g, cx, cy, 5.2 * k, 'rgba(24,122,116,.35)', 1.6, [5, 5]); pen.text(g, small ? '원래 5.2 AU' : '원래 자리 5.2 AU', cx + 5.2 * k * .8 + (small ? 6 : 12), cy - 5.2 * k * .66, small ? 13 : 15, {al: 'left', c: C.soft}); }
    if (!wait) {
      ring(g, cx, cy, s.a * k, 'rgba(24,122,116,.5)', small ? 1.4 : 2, [5, 5]); ring(g, cx, cy, ex * k, 'rgba(190,110,20,.55)', 1.5, [4, 4]);
      /* 우리는 오른쪽. th = 0 일 때 별이 왼쪽으로 가장 빨리 멀어진다 */
      sun(g, cx - sin(th) * ex * k, cy - cos(th) * ex * k, R); orb(g, cx + sin(th) * s.a * k, cy + cos(th) * s.a * k, (small ? 3.6 : 6) * (.75 + .25 * cbrt(s.mp)));
    } else { const z = TAU * yr / SEE.T, q = 50 / M.SUN * 12 * k; sun(g, cx - sin(z) * q, cy - cos(z) * q, R); pen.text(g, '행성은 안 보여요', cx, cy + (small ? 34 : 60), small ? 13 : 16, {c: PL, w: 600}); }
    const X0 = A.x0 + W * (small ? .6 : asked ? .7 : .62), yt = cy - (small ? 16 : 26);
    if (!asked && !wait) { pen.chip(g, `별 ${num(p.v1, 1)} m/s`, X0, yt, small ? 14 : 19, {al: 'left', c: V, W: w}); pen.chip(g, `한 바퀴 ${num(p.T, 1)}년`, X0, yt + (small ? 30 : 46), small ? 14 : 19, {al: 'left', c: TIME, W: w}); }
    if (small && !asked && !wait) pen.text(g, '별은 50배 크게 흔듦', X0 - 4, yt + 52, 13, {al: 'left', c: C.soft});
    if (asked) pen.chip(g, '별 ? m/s', X0, yt + (small ? 14 : 22), small ? 14 : 19, {al: 'left', c: V, W: w});
    if (!small && !wait) pen.text(g, asked ? '별의 움직임은 50배 크게 그렸어요' : '별은 50배 크게 흔들리게 그렸고, 우리는 오른쪽에 있어요', w - 24, A.y0 + top - (asked ? 20 : 8), 14.5, {al: 'right', c: C.soft});
    if (asked) return;
    /* 속력 곡선: 멀어지는 쪽이 위 */
    const gx = A.x0 + (small ? 6 : 14), gw = W - (small ? 12 : 34), gy = A.y0 + top + (small ? 6 : 8), gh = h - gy - (small ? 4 : 14), l = small ? 42 : 70, r = small ? 12 : 26, X = z => gx + l + (gw - l - r) * z / SHOW, b = small ? 18 : 28, ym = gy + (gh - b) / 2 + 2, a = (gh - b) / 2 - (small ? 8 : 12), sc = ui.match ? 80 : SCL.find(q => q >= p.v1 * 1.05) || 800;
    card(g, gx, gy, gw, gh, small ? 9 : 12);
    for (const q of [-1, 0, 1]) { pen.line(g, [[X(0), ym - q * a], [X(SHOW), ym - q * a]], q ? '#e8ecf3' : '#b9c4ce', 1.3); pen.text(g, q ? `${q > 0 ? '' : '−'}${sc}` : '0', X(0) - (small ? 5 : 10), ym - q * a, small ? 13 : 14.5, {al: 'right', halo: 0, c: C.soft}); }
    for (let q = 0; q <= SHOW; q += 4) pen.text(g, q === SHOW ? `${q}년` : `${q}`, X(q) - (q === SHOW && small ? 4 : 0), gy + gh - b / 2, small ? 13 : 14.5, {halo: 0, c: C.soft});
    const cur = (v, T, c, lw, to = SHOW, dash) => { const q = [], N = clamp(ceil(SHOW / T * 30), 150, 900); for (let i = 0; i <= N; i++) { const z = min(to, SHOW * i / N); if (i && SHOW * (i - 1) / N >= to) break; q.push([X(z), ym - a * clamp(v / sc * cos(TAU * z / T), -1.12, 1.12)]); } if (q.length > 1) pen.line(g, q, c, lw, dash); };
    if (ui.match) for (let i = 0; i < 34; i++) { const z = .35 + i * .7, n = ((i * 7919) % 13 - 6) / 6 * 2.4; pen.dot(g, X(z), ym - a * (SEE.v1 * cos(TAU * z / SEE.T) + n) / sc, small ? 2.6 : 4.2, '#4c5a78'); }
    if (wait) { if (!small) pen.text(g, '점은 연습용으로 만든 별의 속력(m/s)이에요', X(0) + 6, gy + 14, 14.5, {al: 'left', halo: 4, c: C.soft}); return; }
    if (ui.match) { const to = still ? SHOW : ui.wait === 2 ? SHOW : clamp((t - .2) / 2.2, 0, 1) * SHOW; cur(p.v1, p.T, V, small ? 2.6 : 4.2, to); }
    else {
      const z = still ? 7 : (yr % (SHOW - (SHOW % p.T) || SHOW)); cur(p.v1, p.T, 'rgba(35,96,196,.25)', small ? 2.2 : 3.6); cur(p.v1, p.T, V, small ? 2.6 : 4.2, z); pen.dot(g, X(z), ym - a * p.v1 / sc * cos(TAU * z / p.T), small ? 4.5 : 7, V);
      const qx = X(p.T); if (p.T < SHOW - 1) { pen.line(g, [[qx, ym - a], [qx, ym + a]], TIME, 1.6, [4, 4]); }
      if (!small) pen.text(g, '별의 속력 m/s', X(0) + 4, gy + 13, 14.5, {al: 'left', halo: 4, c: V, w: 600});
    }
    void fs;
  };
  const SEE = M.pair(3, 4);

  const stars = {
    k: '흔들리는 별', nick: '보이지 않는 행성', s: {mp: 1, a: 5.2}, b: {mp: 1, a: 5.2}, act: 'mp', cols: '1fr 1.08fr 1.1fr',
    n: {
      mp: {i: 1, at: [0, 0], n: '행성의 질량', u: '×목성', fmt: x => trim(x), min: .5, max: 8, step: .5, x0: 0, c: PL},
      a: {i: 1, at: [0, 1], n: '별과의 거리', u: 'AU', fmt: x => trim(x), min: 1.2, max: 6, step: .1, x0: 0, c: GREY},
      r1: {at: [1, 0], n: '별이 도는 반지름 r₁', u: '만 km', d: 0, c: STAR, t: START, f: s => P(s).r1, e: s => `${tint(GREY, trim(s.a) + ' AU')} × ${tint(PL, trim(s.mp))} ÷ ${num(M.SUN + s.mp)}`},
      T: {at: [1, 1], n: '한 바퀴 도는 시간', u: '년', d: 1, c: TIME, f: s => P(s).T, e: s => `√(${tint(GREY, trim(s.a))}³)`},
      v: {at: [2, .5], n: '별의 속력', u: 'm/s', d: 1, c: V, f: s => P(s).v1, e: s => `2π × ${tint(START, num(P(s).r1) + '만 km')} ÷ ${tint(TIME, num(P(s).T, 1) + '년')}`},
    },
    l: [['mp', 'r1', '무거울수록 별이 크게'], ['a', 'r1'], ['a', 'T', '멀수록 천천히'], ['r1', 'v'], ['T', 'v']],
    touch(m) { if (!m.ui.wait) m.t = 0; },
    steps: [
      {
        k: '예상', h: '행성이 돌면<br>별은 어떻게 될까요?', p: '별과 행성은 서로를 똑같은 힘으로 당겨요. 별은 행성보다 훨씬 무거워요. 가려 놓은 별은 어떻게 움직이고 있을까요?',
        s: {mp: 1, a: 5.2}, show: [], fix: 1, ui: {who: 1}, ask: ['가운데에 가만히 있다', '행성 반대쪽에서 작은 원을 돈다', '행성 쪽으로 끌려간다'],
        a: {h: '별도 행성 반대쪽에서<br>작은 원을 돌아요', show: ['v'], ui: {who: 2}, p: ['무거워도 힘을 받으니 가만히 있지는 못해요. 조금 움직일 뿐이에요. 목성은 태양을 12.5 m/s로 돌게 해요.', '맞아요. 힘을 받으니 별도 돌아요. 목성은 태양을 12.5 m/s로 돌게 해요. 이 작은 흔들림이 행성을 찾는 실마리예요.', '당기는 힘이 있어도 옆으로 도는 중이라 부딪히지 않아요. 행성처럼 별도 돌아요. 목성은 태양을 12.5 m/s로 돌게 해요.']},
        go: '무엇을 중심으로 돌까요?',
      },
      {
        k: '한 점', h: '둘은 한 점을 사이에 두고<br>마주 보며 돌아요', p: '받는 힘의 크기는 똑같아요. 4배 무거운 별은 4분의 1만큼만 움직여요. <b>m₁r₁ = m₂r₂</b>인 이 점이 질량 중심이고, 밖에서 미는 힘이 없으면 가만히 있어요.',
        s: {mp: 1, a: 5.2}, show: ['r1'], lit: ['mp', 'a', 'r1'], fix: 1, ui: {arm: 1},
      },
      {
        k: '별빛', h: '행성은 안 보여도<br>별빛이 붉었다 푸르러요', p: '별이 멀어질 때 나온 빛은 간격이 늘어나 붉은 쪽으로, 다가올 때는 푸른 쪽으로 옮겨 가요. 목성만 한 행성이면 겨우 1억분의 4만큼 바뀌어요.',
        s: {mp: 1, a: 5.2}, show: ['r1', 'T', 'v'], lit: ['r1', 'T', 'v'], fix: 1, ui: {light: 1},
      },
      {
        k: '간격만', h: '둘의 간격만 보면<br>물체 하나의 운동이에요', p: '왼쪽은 별과 행성이 함께 돌아요. 별에서 행성까지 그은 화살표 r만 떼어 한 끝을 붙박으면 오른쪽처럼 돼요. 그럼 오른쪽 물체의 질량은 얼마여야 할까요?',
        s: {mp: 1, a: 5.2}, show: [], lit: [], fix: 1, ui: {only: 1},
      },
      {
        k: '환산 질량', h: '3 kg과 1 kg은<br>0.75 kg 하나와 같아요', p: '3 N으로 서로 당기면 1과 3 m/s²로 다가가 간격은 4 m/s²로 줄어요. 3 N에 4 m/s²로 움직이는 물체는 3 ÷ 4 = 0.75 kg이지요. <b>μ = m₁m₂/(m₁+m₂)</b> = 3 × 1 ÷ 4예요.',
        s: {mp: 1, a: 5.2}, show: [], lit: [], fix: 1, ui: {tug: 1},
      },
      {
        k: '목성', h: '목성은 태양을<br>12.5 m/s로 흔들어요', p: '태양은 표면 바로 바깥의 한 점을 11.9년에 한 바퀴 돌아요. 멀리서 태양을 보는 누군가는 이 흔들림만으로 목성이 있다는 것을 알 수 있어요.',
        s: {mp: 1, a: 5.2}, fix: 1, ui: {jove: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `별이 ${num(P(s).v1, P(s).v1 < 100 ? 1 : 0)} m/s로<br>${num(P(s).T, 1)}년마다 흔들려요`, p: `무거운 행성이 가까이 돌수록 별이 빨리 흔들려서 찾기 쉬워요. 간격 r의 식은 물체 하나일 때와 똑같아요. <b>μ ${RDD} = F, μ = m₁m₂/(m₁+m₂)</b>`,
        s: {mp: 4, a: 3}, b: {mp: 1, a: 5.2}, ui: {watch: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '목성이 4분의 1 거리에<br>있으면 태양은 몇 m/s일까요?', p: '목성은 5.2 AU에서 태양을 12.5 m/s로 돌게 해요. 1.3 AU로 옮기면 어떻게 될까요? 한 바퀴 도는 시간은 거리의 세제곱에 제곱근을 씌운 것에 비례해요.',
            s: {mp: 1, a: 1.3}, b: {mp: 1, a: 5.2}, act: 'a', show: [], fix: 1, ui: {watch: 1, q: 1}, after: {q: 0}, then: m => { m.t = 0; }, ask: ['3.1 m/s', '25 m/s', '50 m/s'], ok: 1,
            yes: '맞았어요. 25 m/s예요', yp: '별이 도는 원은 4분의 1로 작아지고, 한 바퀴 시간은 √(4³) = 8분의 1로 줄어요. 속력은 8 ÷ 4 = 2배예요.',
            why: ['원이 4분의 1로 작아진 것만 셌어요. 한 바퀴 도는 시간도 짧아져요.', '', '힘이 16배라고 속력이 4배가 되지는 않아요. 원이 작아진 것도 함께 셈해 보세요.'],
          },
          {
            h: '별빛이 가장 붉을 때<br>행성은 어디로 가고 있을까요?', p: '우리는 오른쪽에서 별을 보고 있어요. 별빛이 가장 붉다는 것은 별이 가장 빨리 멀어지고 있다는 뜻이에요.',
            s: {mp: 1, a: 5.2}, show: [], lit: [], keep: 1, fix: 1, ui: {light: 1, ask: 1}, after: {ask: 0, told: 1}, then: m => { m.t = 0; }, ask: ['우리 쪽으로 온다', '함께 멀어진다', '옆으로 지나간다'], ok: 0,
            yes: '맞았어요. 우리 쪽으로 와요', yp: '질량 중심이 가만히 있으려면 m₁v₁과 m₂v₂가 크기는 같고 방향은 반대여야 해요. 별이 멀어질 때 행성은 다가와요.',
            why: ['', '둘이 같은 쪽으로 가면 질량 중심도 그쪽으로 가요. 밖에서 미는 힘이 없는데 그럴 수 있을까요?', '별은 뒤로만 가고 있는데 행성이 옆으로 가면 질량 중심이 가만히 있을 수 없어요.'],
          },
          {
            h: '별의 속력에 맞는<br>행성을 찾아보세요', p: '점은 태양과 똑같은 별을 쟀다고 치고 만든 값이에요. 목성은 5.2 AU에서 11.9년마다 12.5 m/s로 흔들어요. 먼저 한 바퀴 시간으로 거리를 정하고, 그다음 질량을 맞춰 보세요.',
            s: {mp: 1, a: 5.6}, b: {mp: 1, a: 5.2}, show: [], fix: 0, ui: {watch: 1, match: 1, wait: 1}, btn: '견주기', throw: () => 2.8, after: {wait: 2}, then: m => { m.t = 0; },
            ok: m => m.s.mp === 3 && abs(m.s.a - 4) < .11, yes: '맞았어요. 목성의 3배예요', yp: '8년마다 되풀이되니 √(a³) = 8에서 a = 4 AU예요. 여기 목성을 두면 12.5 × √(5.2 ÷ 4) = 14 m/s인데 이 별은 43 m/s라서 3배예요.',
            no: ({s}) => (abs(s.a - 4) >= .11 ? `${num(P(s).T, 1)}년마다 되풀이돼서 점과 어긋나요. 거리를 ${s.a > 4 ? '줄여' : '늘려'} 보세요.` : `박자는 맞았어요. ${num(P(s).v1)} m/s라서 물결이 ${P(s).v1 < SEE.v1 ? '낮아요' : '높아요'}. 질량을 바꿔 보세요.`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.who) return orbit(g, w, h, m, {hide: ui.who === 1, open: ui.who === 2 && !still});
      if (ui.arm) return orbit(g, w, h, m, {arm: 1});
      if (ui.light) return light(g, w, h, m, {ask: ui.ask, told: ui.told});
      if (ui.only) return only(g, w, h, m);
      if (ui.tug) return tug(g, w, h, m);
      if (ui.jove) return jove(g, w, h, m);
      return watch(g, w, h, m);
    },
  };
  /* ══ 2. 두 원자가 떨리는 분자 ══ */
  const SLOW = 100, MU = s => M.reduced(s.m1, s.m2), FQ = s => M.freq(s.k, MU(s)), HYD = '#d9662b', CLR = '#187a74';
  /* 이름과 색: 가벼울수록 작다. 부피가 질량에 비례하는 것은 아니지만 크기 차례만 보인다 */
  const NAME = {1: 'H', 2: 'D', 3: 'T', 12: 'C', 14: 'N', 16: 'O', 19: 'F', 32: 'S', 35: 'Cl', 37: 'Cl'};
  const rad = (u, small) => (small ? 8.6 : 16) + cbrt(u) * (small ? 3.7 : 7.4);
  const lab = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#dcebe8', '#edf5f3', '#fbfaf4');
    const {A, small} = m, st = small ? 26 : 48; for (let x = A.x0 + st * .5; x < w; x += st) for (let y = st * .4; y < h; y += st) pen.dot(g, x, y, small ? .8 : 1.3, 'rgba(24,122,116,.16)');
    veil(g, m, h, '251,253,252');
  };
  const atom = (g, x, y, r, c, name, o = {}) => {
    const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, blend(c, '#ffffff', .6)); s.addColorStop(.6, blend(c, '#ffffff', .08)); s.addColorStop(1, blend(c, '#1b2130', .16));
    g.save(); g.globalAlpha *= o.a ?? 1; pen.dot(g, x, y, r, s); g.restore(); pen.text(g, name, x, y + .5, min(r * .95, o.px || 22), {halo: 0, c: '#fff', w: 700});
  };
  /* 용수철: a 에서 b 까지 n 번 감긴다. th 는 굵기 */
  const coil = (g, a, b, y, n, amp, th, c = '#7d8a97') => { const p = [], e = min(8, (b - a) * .1), N = n * 14; p.push([a, y]); for (let i = 0; i <= N; i++) p.push([mix(a + e, b - e, i / N) , y - amp * sin(TAU * n * i / N)]); p.push([b, y]); pen.line(g, p, 'rgba(255,255,255,.9)', th + 3); pen.line(g, p, c, th); };
  const wall = (g, x, y, hh, side, small) => { const t = small ? 9 : 17, X = side < 0 ? x - t : x; pen.box(g, X, y - hh, t, hh * 2, 3, '#8a94a8'); for (let i = 0; i < 5; i++) { const q = y - hh + (i + .75) * hh * 2 / 5.4; pen.line(g, [[X + 1, q + t * .3], [X + t - 1, q - t * .3]], 'rgba(255,255,255,.55)', small ? 1.2 : 2); } };
  /* 분자 하나: 도는 중심이 X 에 오게, 표면 사이가 L 인 분자가 x 만큼 늘어났을 때 */
  const thick = k => 1.6 + 2.6 * sqrt(k / 1000);
  const mol = (g, m, X, y, L, m1, m2, k, x, o = {}) => {
    const {small} = m, z = o.z || 1, r1 = rad(m1, small) * z, r2 = rad(m2, small) * z, all = L + r1 + r2, [d1, d2] = M.split(m1, m2, x), a = X - all * m2 / (m1 + m2) + d1, b = X + all * m1 / (m1 + m2) + d2;
    coil(g, a + r1 - 2, b - r2 + 2, y, 6, (small ? 5.5 : 11) * z, thick(k) * (small ? .7 : 1));
    atom(g, a, y, r1, HYD, NAME[round(m1)] || round(m1), {px: small ? 15 : 24}); atom(g, b, y, r2, CLR, NAME[round(m2)] || round(m2), {px: small ? 15 : 24});
    return {a, b, r1, r2, all};
  };
  const mid = (all, m1, m2) => all * (m2 - m1) / (m1 + m2) / 2; /* 분자의 가운데가 화면 가운데 오게 옮길 거리 */
  /* 늘어난 길이의 그래프. f(z) 는 z 초의 값(−1~1), 지금부터 거꾸로 span 초 */
  const strip = (g, m, x, y, w, h, F, o = {}) => {
    const {small} = m, a = h * .36, t = still ? 2.2 : m.t, span = o.span || 3.4, X = z => x + (small ? 6 : 12) + (w - (small ? 14 : 28)) * (1 - z / span);
    card(g, x, y, w, h, small ? 8 : 11); pen.line(g, [[X(span), y + h / 2], [X(0), y + h / 2]], '#c6ced6', 1.3);
    F.forEach(([f, c, lw, dash]) => { const p = []; for (let i = 0; i <= 130; i++) { const z = span * i / 130; if (z > t) break; p.push([X(z), y + h / 2 - a * f(t - z)]); } if (p.length > 1) pen.line(g, p, c, lw, dash); pen.dot(g, X(0), y + h / 2 - a * f(t), small ? 3.6 : 5.5, c); });
    return X;
  };
  const osc = (f, t) => cos(TAU * f / SLOW * t);
  const slowTag = (g, w, h, m, y) => pen.text(g, m.small ? '100조 배 느리게, 떨림은 크게' : '100조 배 느리게, 떨림은 크게 그렸어요', w - (m.small ? 8 : 24), y ?? h - (m.small ? 10 : 18), m.small ? 13 : 14.5, {al: 'right', c: C.soft});

  /* 두 분자를 견주기: 위와 아래. o.rows 는 [m1, m2, 이름, 보이는지] */
  const twin = (g, w, h, m, rows, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, t = still ? 2.2 : m.t, L = W * (small ? .15 : .16), amp = small ? 9 : 19;
    lab(g, w, h, m);
    rows.forEach(([m1, m2, name, on], i) => {
      const y = A.y0 + HH * (small ? .27 + i * .43 : .28 + i * .42), f = M.freq(s.k, M.reduced(m1, m2)), all = L + rad(m1, small) + rad(m2, small), X = A.x0 + W * (small ? .25 : .25), x = on ? amp * osc(f, t) : 0, q = mol(g, m, X + mid(all, m1, m2), y, L, m1, m2, s.k, x);
      pen.text(g, name, X, y - (small ? 40 : 72), small ? 13.5 : 18, {c: C.ink, w: 600});
      const gx = A.x0 + W * (small ? .5 : .5), gw = W * (small ? .48 : .47), gh = HH * (small ? .32 : .32);
      if (on) { strip(g, m, gx, y - gh / 2, gw, gh, [[z => osc(f, z), i ? GAP : V, small ? 2.4 : 3.8]]); if (o.num) pen.chip(g, `${num(f, 1)} THz`, gx, y - gh / 2 - (small ? 13 : 21), small ? 13.5 : fs + 1, {al: 'left', c: i ? GAP : V, W: w}); }
      else { card(g, gx, y - gh / 2, gw, gh, small ? 8 : 11); pen.text(g, '얼마나 느려질까요?', gx + gw / 2, y, small ? 14 : 18, {halo: 0, c: GAP, w: 600}); }
      void q;
    });
    slowTag(g, w, h, m);
  };

  /* 둘 다 떤다: 수소 1 과 삼중수소 3. 가만히 있는 점 */
  const both = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, t = still ? .1 : m.t, L = W * (small ? .36 : .38), amp = small ? 38 : 74, y = A.y0 + HH * (small ? .27 : .29), f = FQ(s), z = small ? 1.05 : 1.15, all = L + (rad(1, small) + rad(3, small)) * z, X = A.x0 + W * .5 + mid(all, 1, 3), x = amp * osc(f, t);
    lab(g, w, h, m);
    const gy = A.y0 + HH * (small ? .54 : .56), gh = h - gy - (small ? 22 : 40);
    pen.line(g, [[X, y - (small ? 40 : 70)], [X, gy]], C.ink, small ? 1.4 : 2, [5, 4]);
    const q = mol(g, m, X, y, L, 1, 3, s.k, x, {z});
    pen.chip(g, '가만히 있는 점', X, y - (small ? 42 : 76), small ? 13 : fs, {c: C.ink, W: w});
    /* 떨리는 폭 */
    const yy = y + (small ? 26 : 50), a0 = X - all * 3 / 4, b0 = X + all / 4, e = small ? 4 : 6; pen.span(g, a0 - amp * .75, yy, a0 + amp * .75, yy, HYD, small ? 2 : 3, e); pen.span(g, b0 - amp * .25, yy, b0 + amp * .25, yy, CLR, small ? 2 : 3, e);
    pen.text(g, '폭 3', a0, yy + (small ? 13 : 20), small ? 13 : 16, {c: '#a9461a', w: 600}); pen.text(g, '폭 1', b0, yy + (small ? 13 : 20), small ? 13 : 16, {c: CLR, w: 600}); void q;
    strip(g, m, A.x0 + (small ? 6 : 14), gy, W - (small ? 12 : 34), gh, [[z => -osc(f, z), HYD, small ? 2.4 : 4], [z => osc(f, z) / 3, CLR, small ? 2.4 : 4]], {span: 4.2});
    slowTag(g, w, h, m);
  };

  /* 고정점에서 자른다: 0 붙은 채 → 벽이 생기고 → 두 조각이 갈라진다 */
  const cut = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, T = 9, t = still ? 5 : m.t % T, o = ease((t - 1.6) / .7) * (1 - ease((t - 8.2) / .7)), sp = ease((t - 2.5) / 1.1) * (1 - ease((t - 7.6) / .8)), L = W * (small ? .42 : .42), z = small ? 1 : 1.12, amp = small ? 34 : 66, y = A.y0 + HH * (small ? .36 : .38), r1 = rad(1, small) * z, r3 = rad(3, small) * z, all = L + r1 + r3, f = FQ(s), x = amp * osc(f, still ? .15 : m.t), X = A.x0 + W * .5 + mid(all, 1, 3), G = W * (small ? .05 : .055) * sp, [d1, d3] = M.split(1, 3, x), XL = X - G, XR = X + G;
    lab(g, w, h, m);
    const a = XL - all * .75 + d1, b = XR + all * .25 + d3, th = thick(s.k) * (small ? .7 : 1), am = (small ? 5.5 : 11) * z, R = small ? 13 : fs;
    coil(g, a + r1 - 2, XL, y, 6, am, th); coil(g, XR, b - r3 + 2, y, 2, am, th);
    atom(g, a, y, r1, HYD, 'H', {px: small ? 15 : 24}); atom(g, b, y, r3, CLR, 'T', {px: small ? 15 : 24});
    if (o > .01) { g.save(); g.globalAlpha = o; const hh = small ? 26 : 50; if (sp > .02) { wall(g, XL, y, hh, 1, small); wall(g, XR, y, hh, -1, small); } else pen.box(g, X - 3, y - hh, 6, hh * 2, 2, '#8a94a8'); g.restore(); }
    else pen.line(g, [[X, y - (small ? 28 : 54)], [X, y + (small ? 28 : 54)]], C.ink, small ? 1.4 : 2, [5, 4]);
    if (o < .02) pen.chip(g, '가만히 있는 점', X, y - (small ? 42 : 78), R, {c: C.ink, W: w});
    /* 조각마다 세기 ÷ 질량 */
    if (sp > .98) {
      const xl = A.x0 + W * (small ? .27 : .29), xr = A.x0 + W * (small ? .77 : .78), y1 = A.y0 + HH * (small ? .66 : .68), dy = small ? 25 : 40;
      [[xl, '길이 3/4 → 세기 4/3배', '4/3 ÷ 1 = 4/3', '#a9461a'], [xr, '길이 1/4 → 세기 4배', '4 ÷ 3 = 4/3', CLR]].forEach(([q, u, v, c]) => { pen.text(g, u, q, y1, small ? 13 : 17, {c, w: 600}); pen.chip(g, small ? v : `세기 ÷ 질량 = ${v}`, q, y1 + dy, small ? 14 : 18, {c: GAP, W: w}); });
      pen.text(g, small ? '세기 ÷ 질량이 같아 박자도 같아요' : '두 값이 같으니 박자도 같아요', A.x0 + W * .52, y1 + dy * 1.95, small ? 13.5 : 17, {c: C.ink, w: 600});
    }
    slowTag(g, w, h, m);
  };

  /* 물체 하나: 위는 분자, 아래는 벽에 매단 μ. 늘어난 길이가 언제나 같다 */
  const single = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, t = o.stop ? 0 : still ? .12 : m.t, L = W * (small ? .3 : .3), amp = small ? 20 : 40, z = small ? .92 : 1, r1 = rad(s.m1, small) * z, r2 = rad(s.m2, small) * z, all = L + r1 + r2, f = FQ(s), mu = MU(s), fb = o.mu ? M.freq(s.k, o.mu) : f, x = o.stop ? 0 : amp * osc(f, t), xb = o.stop ? 0 : amp * osc(fb, t), Y = [A.y0 + HH * (small ? .2 : .2), A.y0 + HH * (small ? .52 : .52)], cx = A.x0 + W * (small ? .4 : .4), X = cx + mid(all, s.m1, s.m2), rm = rad(o.mu || mu, small) * z;
    lab(g, w, h, m);
    const q = mol(g, m, X, Y[0], L, s.m1, s.m2, s.k, x, {z}), xl = cx - all / 2 + r1; /* 벽은 위 왼쪽 원자의 평형 자리 표면에 */
    wall(g, xl, Y[1], small ? 21 : 40, -1, small); const b = xl + L + xb; coil(g, xl, b + 2, Y[1], 6, (small ? 5.5 : 11) * z, thick(s.k) * (small ? .7 : 1)); atom(g, b + rm, Y[1], rm, GAP, 'μ', {px: small ? 15 : 24});
    /* 용수철의 길이: 위아래 같다 */
    const e = small ? 3 : 5, y1 = Y[0] + max(r1, r2) + (small ? 7 : 13), y2 = Y[1] + (small ? 25 : 47), c = '#5f6c78'; if (!o.stop && !o.q) { pen.span(g, q.a + q.r1, y1, q.b - q.r2, y1, c, small ? 1.6 : 2.4, e); pen.span(g, xl, y2, b, y2, c, small ? 1.6 : 2.4, e); }
    const R = A.x0 + W * (small ? .7 : .7), px = small ? 13.5 : 18;
    pen.text(g, `${round(s.m1)} u와 ${round(s.m2)} u`, R, Y[0], px, {al: 'left', c: C.ink, w: 600});
    pen.text(g, o.mu ? `${trim(o.mu)} u 하나` : o.q ? 'μ = ? u' : `μ = ${num(mu, 2)} u`, R, Y[1], px, {al: 'left', c: GAP, w: 600});
    const gy = A.y0 + HH * (small ? .69 : .7), gh = h - gy - (small ? 20 : 38), gx = A.x0 + (small ? 6 : 14), gw = W - (small ? 12 : 34);
    if (o.stop) { card(g, gx, gy, gw, gh, small ? 8 : 11); pen.text(g, small ? '튕기면 박자를 견줘요' : '튕기면 두 용수철의 길이를 여기에 그려요', gx + gw / 2, gy + gh / 2, small ? 14 : 17, {halo: 0, c: C.soft}); }
    else if (o.q) strip(g, m, gx, gy, gw, gh, [[z => osc(f, z), V, small ? 2.4 : 4]], {span: 4.6});
    else { strip(g, m, gx, gy, gw, gh, [[z => osc(f, z), 'rgba(35,96,196,.45)', small ? 5.5 : 9], [z => osc(fb, z), GAP, small ? 2 : 3, [7, 5]]], {span: 4.6}); }
    if (o.free) pen.chip(g, `${num(f, 1)} THz`, R - (small ? 4 : 8), A.y0 + HH * .36, small ? 14 : 20, {al: 'left', c: V, W: w});
    if (o.mu && t > 2.4 && abs(mu - o.mu) < .02) pen.chip(g, '박자가 같아요', R - (small ? 4 : 8), A.y0 + HH * .36, small ? 13.5 : 18, {al: 'left', c: OK, W: w});
    slowTag(g, w, h, m); void fs;
  };

  /* 극한: 짝이 1 u, 3 u, 35 u 일 때 */
  const three = (g, w, h, m) => {
    const {A, small, s} = m, W = w - A.x0, HH = h - A.y0, t = still ? .1 : m.t, L = W * (small ? .15 : .16), amp = small ? 11 : 24, x0 = A.x0 + W * (small ? .56 : .56), bw = W * (small ? .27 : .28), px = small ? 13 : 16;
    lab(g, w, h, m);
    pen.text(g, small ? 'μ' : '환산 질량 μ', x0, A.y0 + (small ? 8 : 24), px, {al: 'left', c: GAP, w: 600});
    [[1, 1], [1, 3], [1, 35]].forEach(([m1, m2], i) => {
      const y = A.y0 + HH * (small ? .22 + i * .285 : .24 + i * .275), mu = M.reduced(m1, m2), all = L + rad(m1, small) + rad(m2, small), X = A.x0 + W * (small ? .25 : .26), f = M.freq(s.k, mu);
      mol(g, m, X + mid(all, m1, m2), y, L, m1, m2, s.k, amp * osc(f, t));
      const bh = small ? 17 : 30; pen.box(g, x0, y - bh / 2, bw, bh, 4, 'rgba(160,58,148,.14)'); pen.box(g, x0, y - bh / 2, bw * mu, bh, 4, GAP); pen.text(g, `${num(mu, 2)} u`, x0 + bw + (small ? 7 : 12), y, px + (small ? 0 : 2), {al: 'left', c: GAP, w: 600});
      if (!small) pen.text(g, ['둘이 같으면 절반', '짝이 3배면 4분의 3', '짝이 아주 무거우면 거의 1 u'][i], x0, y + 30, 14.5, {al: 'left', c: C.soft}); else pen.text(g, ['같으면 절반', '3배면 4분의 3', '무거우면 거의 1 u'][i], x0, y + 18, 13, {al: 'left', c: C.soft});
    });
    pen.line(g, [[x0 + bw, A.y0 + HH * (small ? .12 : .13)], [x0 + bw, A.y0 + HH * (small ? .87 : .86)]], HYD, small ? 1.6 : 2.4, [5, 4]); pen.text(g, small ? 'H 1 u' : '가벼운 쪽 1 u', x0 + bw, A.y0 + (small ? 8 : 24), px, {c: '#a9461a', w: 600});
    slowTag(g, w, h, m);
  };

  /* 적외선: 빛의 박자를 훑으면 박자가 맞는 분자만 크게 떤다 */
  const LO = 45, HI = 105, f1 = M.freq(480, M.reduced(1, 35)), f2 = M.freq(480, M.reduced(2, 35)), peak = (f, a) => 1 / (1 + ((f - a) / 1.5) ** 2);
  const infra = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, T = 8.6, t = still ? 8 : m.t % T, q = clamp((t - .4) / 6.2, 0, 1), f = mix(LO, HI, q), al = fade(t, T), y = A.y0 + HH * (small ? .27 : .3), L = W * (small ? .08 : .085), amp = small ? 10 : 21, clock = still ? 0 : m.t;
    lab(g, w, h, m); g.save(); g.globalAlpha = al;
    /* 왼쪽에서 들어오는 빛: 촘촘할수록 박자가 빠르다 */
    const x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 8 : 24), n = small ? 120 : 220, p = [], d = 1 - .62 * max(peak(f, f1), peak(f, f2)), xa = A.x0 + W * .3, xb = A.x0 + W * .7;
    const on = q > 0 && q < 1; if (on || still) { const c = 'rgba(192,57,43,.5)'; for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), a = (small ? 7 : 13) * (x < xa ? 1 : x < xb ? mix(1, d, peak(f, f2) > .05 ? 1 : 0) : d); p.push([x, y - a * sin(TAU * ((x - x0) / (small ? 1500 : 2800) * f - clock * 1.6))]); } pen.line(g, p, c, small ? 1.8 : 3); }
    [[2, 35, f2, xa, 'DCl', GAP], [1, 35, f1, xb, 'HCl', V]].forEach(([m1, m2, f0, X, name, c]) => { const all = L + rad(m1, small) + rad(m2, small), z = amp * (.1 + .9 * peak(f, f0)) * (on || still ? 1 : .1); mol(g, m, X + mid(all, m1, m2), y, L, m1, m2, 480, z * cos(TAU * f0 / SLOW * 1.5 * clock)); pen.text(g, name, X, y - (small ? 36 : 66), small ? 14 : 18, {c, w: 600}); });
    /* 지나간 빛의 양 */
    const gx = A.x0 + (small ? 6 : 14), gw = W - (small ? 12 : 34), gy = A.y0 + HH * (small ? .5 : .53), gh = h - gy - (small ? 4 : 14), l = small ? 12 : 26, X = z => gx + l + (gw - l * 2) * (z - LO) / (HI - LO), b = gy + gh - (small ? 20 : 32), top = gy + (small ? 22 : 36), Y = z => b - (b - top) * z;
    g.globalAlpha = 1; card(g, gx, gy, gw, gh, small ? 9 : 12); pen.text(g, small ? '지나간 빛' : '분자를 지나온 적외선의 세기', gx + (small ? 8 : 16), gy + (small ? 11 : 18), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    pen.line(g, [[X(LO), b], [X(HI), b]], '#b9c4ce', 1.4); for (let z = 50; z <= 100; z += 10) pen.text(g, z === 100 ? '100 THz' : `${z}`, X(z) - (z === 100 && small ? 8 : 0), b + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft});
    g.globalAlpha = al; const r = []; for (let i = 0; i <= 200; i++) { const z = mix(LO, HI, i / 200); if (z > f) break; r.push([X(z), Y(1 - .8 * peak(z, f1) - .8 * peak(z, f2))]); } if (r.length > 1) pen.line(g, r, '#c0392b', small ? 2.6 : 4.2);
    if (on) { const e = [X(f), Y(1 - .8 * peak(f, f1) - .8 * peak(f, f2))]; pen.dot(g, ...e, small ? 4.5 : 7, '#c0392b'); }
    for (const [z, c, tx] of [[f2, GAP, 'DCl'], [f1, V, 'HCl']]) if (f > z + 4) pen.chip(g, small ? `${tx} ${num(z)}` : `${tx} ${num(z)} THz`, X(z) + (small ? 12 : 22), Y(.3), small ? 13 : fs, {al: 'left', c, W: w});
    g.restore(); if (!small) pen.text(g, '박자가 맞으면 빛을 받아 크게 떨어요', w - 24, gy - 14, 14.5, {al: 'right', c: C.soft});
  };

  const atoms = {
    k: '떨리는 분자', nick: '떨리는 분자', s: {m1: 1, m2: 35, k: 480}, b: {m1: 1, m2: 35, k: 480}, act: 'm1', cols: '1fr 1.05fr 1.1fr',
    n: {
      m1: {i: 1, at: [0, 0], n: '왼쪽 원자 m₁', u: 'u', min: 1, max: 40, step: 1, x0: 0, c: STAR, t: START},
      m2: {i: 1, at: [0, 1], n: '오른쪽 원자 m₂', u: 'u', min: 1, max: 40, step: 1, x0: 0, c: PL},
      mu: {at: [1, 0], n: '환산 질량 μ', u: 'u', d: 2, c: GAP, f: MU, e: s => `${tint(START, trim(s.m1))} × ${tint(PL, trim(s.m2))} ÷ (${tint(START, trim(s.m1))} + ${tint(PL, trim(s.m2))})`},
      k: {i: 1, at: [1, 1], n: '결합의 세기 k', u: 'N/m', min: 100, max: 2000, step: 20, x0: 0, c: GREY},
      f: {at: [2, .5], n: '1초에 떨리는 횟수', u: 'THz', d: 1, c: V, f: FQ, e: s => `3.91 × √(${tint(GREY, num(s.k))} ÷ ${tint(GAP, num(MU(s), 2))})`},
    },
    l: [['m1', 'mu', '둘 중 가벼운 쪽을 닮아요'], ['m2', 'mu'], ['mu', 'f'], ['k', 'f', '단단할수록 빨리']],
    steps: [
      {
        k: '예상', h: '수소를 두 배 무거운 것으로<br>바꾸면 얼마나 느려질까요?', p: '염화 수소 분자(HCl)는 용수철로 이은 두 공처럼 떨려요. 수소(H, 1 u)를 중수소(D, 2 u)로 바꿔요. 용수철의 세기는 그대로예요.',
        s: {m1: 1, m2: 35, k: 480}, show: [], fix: 1, ui: {swap: 1}, ask: ['절반으로 느려진다', '약 0.7배로 느려진다', '거의 그대로다'],
        a: {h: '약 0.7배로 느려져요', show: ['f'], s: {m1: 2, m2: 35, k: 480}, ui: {swap: 2}, p: ['무게가 2배여도 박자는 2의 제곱근만큼만 느려져요. 1초에 87조 번에서 62조 번이 돼요(1 THz는 1초에 1조 번이에요).', '맞아요. 1초에 87조 번에서 62조 번이 돼요(1 THz는 1초에 1조 번이에요). 왜 √2로 나눈 0.71배에 가까울까요?', '염소가 훨씬 무거워도 주로 떠는 것은 수소예요. 1초에 87조 번에서 62조 번이 돼요(1 THz는 1초에 1조 번이에요).']},
        go: '누가 떨고 있을까요?',
      },
      {
        k: '둘 다', h: '두 원자가 반대로 떨고<br>가벼운 쪽이 크게 떨려요', p: '잘 보이게 수소(1 u)와 삼중수소(T, 3 u)를 이었어요. 받는 힘이 같으니 3배 가벼운 쪽이 3배 크게 떨려요. 둘 사이에는 가만히 있는 점이 하나 있어요.',
        s: {m1: 1, m2: 3, k: 480}, b: {m1: 1, m2: 3, k: 480}, show: [], lit: ['m1', 'm2'], fix: 1, ui: {both: 1},
      },
      {
        k: '자르기', h: '가만히 있는 점에서 잘라도<br>둘의 박자는 같아요', p: '움직이지 않는 곳이니 벽을 세워도 똑같이 떨려요. 용수철은 짧게 자를수록 단단해져요. 가벼운 쪽은 덜 단단한 긴 조각을, 무거운 쪽은 단단한 짧은 조각을 맡아요.',
        s: {m1: 1, m2: 3, k: 480}, b: {m1: 1, m2: 3, k: 480}, show: [], lit: ['m1', 'm2', 'k'], fix: 1, ui: {cut: 1},
      },
      {
        k: '한 물체', h: '벽에 매단 0.75 u 하나와<br>똑같이 떨려요', p: '세기 ÷ 질량이 양쪽 모두 k의 4/3이었어요. k ÷ μ = 4k/3이 되는 질량은 μ = 3/4 u, 곧 1 × 3 ÷ (1 + 3)이에요. 자르지 않은 용수철에 이 질량 하나만 매달면 돼요.',
        s: {m1: 1, m2: 3, k: 480}, b: {m1: 1, m2: 3, k: 480}, show: ['mu', 'f'], fix: 1, ui: {one: 1},
      },
      {
        k: '양 끝', h: '짝이 아주 무거우면<br>가벼운 쪽만 남아요', p: '똑같은 둘이면 μ는 절반이에요. 짝이 무거워질수록 μ는 가벼운 쪽의 질량에 다가가고, 무거운 짝은 벽처럼 가만히 있어요. μ는 언제나 가벼운 쪽보다 작아요.',
        s: {m1: 1, m2: 35, k: 480}, b: {m1: 1, m2: 1, k: 480}, act: 'm2', show: ['mu'], lit: ['m1', 'm2', 'mu'], fix: 1, ui: {three: 1},
      },
      {
        k: '적외선', h: '중수소로 바꾸면 흡수선이<br>87에서 62 THz로 옮겨 가요', p: '분자는 자기 박자와 맞는 적외선만 받아들여요. μ가 0.97에서 1.89 u로 커지니 박자는 0.72배예요. 실제로 재면 87과 63 THz라서 용수철 그림이 잘 맞아요.',
        s: {m1: 2, m2: 35, k: 480}, b: {m1: 1, m2: 35, k: 480}, fix: 1, ui: {infra: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.m1)} u와 ${trim(s.m2)} u는<br>${num(MU(s), 2)} u 하나처럼 떨려요`, p: '무거운 쪽을 더 무겁게 해 보고, 가벼운 쪽을 무겁게 해 보세요. 어느 쪽이 박자를 크게 바꾸나요? <b>f = √(k/μ) ÷ 2π, μ = m₁m₂/(m₁+m₂)</b>',
        s: {m1: 12, m2: 16, k: 1860}, b: {m1: 1, m2: 35, k: 480}, ui: {one: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '일산화 탄소의<br>환산 질량은 얼마일까요?', p: '탄소는 12 u, 산소는 16 u예요. 셈하기 전에 답이 몇 u보다 작아야 하는지 먼저 짚어 보세요.',
            s: {m1: 12, m2: 16, k: 1860}, b: {m1: 12, m2: 16, k: 1860}, show: [], lit: [], keep: 1, fix: 1, ui: {one: 1, q: 1}, after: {q: 0}, then: m => { m.t = 0; }, ask: ['약 6.9 u', '14 u', '28 u'], ok: 0,
            yes: '맞았어요. 약 6.9 u예요', yp: '12 × 16 ÷ (12 + 16) = 192 ÷ 28 = 6.9 u예요. 가벼운 탄소 12 u보다 작고 그 절반인 6 u보다는 커요.',
            why: ['', '평균이에요. 환산 질량은 가벼운 쪽인 12 u보다도 작아야 해요.', '둘을 더했네요. 용수철이 함께 끌고 다니는 것이 아니라 양쪽에서 서로 다가오고 있어요.'],
          },
          {
            h: '염소를 2 u 무겁게 하면<br>박자가 얼마나 느려질까요?', p: '염소에는 35 u와 37 u가 있어요. 수소는 1 u 그대로예요. 수소를 1 u 무겁게 했을 때는 0.72배가 됐어요.',
            s: {m1: 1, m2: 35, k: 480}, b: {m1: 1, m2: 35, k: 480}, act: 'm2', show: [], lit: [], keep: 1, fix: 1, ui: {iso: 1}, after: {iso: 2}, then: m => { m.t = 0; }, ask: ['거의 그대로다', '약 3% 느려진다', '약 30% 느려진다'], ok: 0,
            yes: '맞았어요. 약 0.1%예요', yp: '염소는 거의 가만히 있는 쪽이에요. μ가 0.972에서 0.974 u로 바뀔 뿐이지요. 그래도 분광기로 재면 이 차이가 보여요.',
            why: ['', '염소의 질량만 넣고 √(37/35)를 셌네요. 떨고 있는 것은 주로 어느 쪽일까요?', '수소에서 일어난 일이 염소에서도 그대로 일어날까요? μ를 직접 셈해 보세요.'],
          },
          {
            h: '벽에 매단 1 u와<br>박자를 맞춰 보세요', p: '왼쪽 원자는 2 u예요. 용수철의 세기는 위아래가 같아요. 오른쪽 원자를 몇 u로 하면 될까요?',
            s: {m1: 2, m2: 12, k: 480}, b: {m1: 2, m2: 12, k: 480}, act: 'm2', show: [], fix: ['m1', 'k'], ui: {match: 1, wait: 1}, btn: '튕기기', throw: () => 4.6, after: {wait: 2}, then: m => { m.t = 0; },
            ok: m => m.s.m2 === 2, yes: '맞았어요. 2 u예요', yp: '똑같은 둘이면 가만히 있는 점이 한가운데예요. 반으로 자른 용수철은 2배 단단하니 2 u씩 매달아도 1 u를 온 용수철에 매단 것과 같아요.',
            no: ({s}) => (s.m2 > 2 ? `μ가 ${num(MU(s), 2)} u라서 위쪽이 느려요. 오른쪽을 가볍게 해 보세요.` : `μ가 ${num(MU(s), 2)} u라서 위쪽이 빨라요. 오른쪽을 무겁게 해 보세요.`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.swap) return twin(g, w, h, m, [[1, 35, small3(m, 'HCl', '염화 수소 HCl'), 1], [2, 35, small3(m, 'DCl', '중수소로 바꾼 DCl'), ui.swap === 2]], {num: ui.swap === 2});
      if (ui.iso) return twin(g, w, h, m, [[1, 35, '염소 35 u', 1], [1, 37, '염소 37 u', ui.iso === 2]], {num: ui.iso === 2});
      if (ui.both) return both(g, w, h, m);
      if (ui.cut) return cut(g, w, h, m);
      if (ui.three) return three(g, w, h, m);
      if (ui.infra) return infra(g, w, h, m);
      if (ui.match) return single(g, w, h, m, {mu: 1, stop: ui.wait === 1});
      return single(g, w, h, m, {free: ui.free, q: ui.q});
    },
  };
  const small3 = (m, a, b) => (m.small ? a : b);
  Flow.add('X11-03', {parts: [stars, atoms]});
})();
