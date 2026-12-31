/* G4-03 상대론적 속도 덧셈: ① 0.8c 우주선에서 앞으로 쏜 공을 자 · 시계 · 어긋난 시계로 다시 재기 ② 흐르는 물속의 빛(피조 실험).
   우주선의 길이는 240 m 로 잡고(빛은 1 μs 에 300 m) 시간은 아주 느리게 보여 준다. 우주선의 높이와 사람은 크게 그렸다. 계산은 G4-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_03, LT = Flow.light;
  const {min, max, abs, round, floor, PI, sin, cos} = Math;
  const VEL = C.blue, SHOT = C.orange, SHOTT = C.orangeT, SUM = '#6c7986', DIV = '#8a5a00', OUT = C.plum, OWN = C.green, WALL = '#c23a2b', BEAM = '#f0a818';
  const SKY = '248,248,254', ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const cc = (x, d = 3) => (abs(x - 1) < 1e-9 ? 'c' : `${trim(x, d)}c`);
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 8 : 18), x1: w - (small ? 8 : 26), y0: A.y0 + (small ? 2 : 14), y1: h - (small ? 6 : 20)}; };
  const stars = (g, w, h, a = 1) => { for (let i = 0; i < 46; i++) pen.dot(g, (i * .618 % 1) * w, (i * .7549 % 1) * h, i % 5 ? 1.1 : 1.9, `rgba(255,255,255,${.9 * a})`); };
  const space = (g, w, h, yb) => {
    pen.fade(g, 0, 0, w, yb ?? h, '#b9c3ec', '#e6e2f5', '#fdf3ea'); stars(g, w, (yb ?? h) * .6);
    if (yb) pen.fade(g, 0, yb, w, h - yb, '#cfcddd', '#b7b5cd');
  };
  const card = (g, x, y, w, h, c = 'rgba(255,255,255,.96)', r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const glow = (g, x, y, r, c = '255,196,60') => { const s = g.createRadialGradient(x, y, 0, x, y, r * 3); s.addColorStop(0, `rgba(${c},.85)`); s.addColorStop(1, `rgba(${c},0)`); pen.dot(g, x, y, r * 3, s); pen.dot(g, x, y, r, '#fff4c8'); pen.dot(g, x, y, r * .62, BEAM); };

  /* 사람. suit 1 이면 우주복 */
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.suit ? '#ee935a' : o.c || '#5a8fc8', q = o.face || 1, st = o.step || 0;
    L([-.09 - st * .1, .03], [-.04, .38], o.suit ? '#d97b42' : '#3b4a5c', .12); L([.09 + st * .1, .03], [.04, .38], o.suit ? '#d97b42' : '#3b4a5c', .12);
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c);
    L([-.11 * q, .64], [-.2 * q, .42], c, .09); L([.1 * q, .64], o.up ? [.27 * q, .82] : [.24 * q, .5], c, .09);
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1');
    if (o.suit) { g.beginPath(); g.arc(x, y - .82 * s, .16 * s, 0, 7); g.fillStyle = 'rgba(196,222,246,.45)'; g.fill(); g.strokeStyle = '#8fa3bd'; g.lineWidth = .04 * s; g.stroke(); }
    else { g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill(); }
  };
  /* 속이 보이는 긴 우주선. 방의 뒷벽이 x, 앞벽이 x + L·k. k 는 앞뒤로 줄어든 정도 */
  const ship = (g, x, y, L, H, o = {}) => {
    const b = H / 2, t = H * .4, n = H * .66;
    g.save(); g.translate(x, y); g.scale(o.k || 1, 1);
    if (o.fire) { const f = still ? 1 : 1 + .1 * sin(o.t * 31); for (const [a, c] of [[1, '#f59a3a'], [.6, '#ffe08a']]) { g.beginPath(); g.moveTo(-t * .9, -b * .42 * a); g.quadraticCurveTo(-t - H * .3 * a * f, -b * .3 * a, -t - H * .62 * a * f, 0); g.quadraticCurveTo(-t - H * .3 * a * f, b * .3 * a, -t * .9, b * .42 * a); g.closePath(); g.fillStyle = c; g.fill(); } }
    pen.area(g, [[-t * .9, -b * .6], [-t * 1.5, -b * 1.3], [-t * .4, -b * 1.3], [H * .22, -b * .9]], '#4d6fb0'); pen.area(g, [[-t * .9, b * .6], [-t * 1.5, b * 1.3], [-t * .4, b * 1.3], [H * .22, b * .9]], '#3f5f9c');
    g.beginPath(); g.moveTo(-t, -b * .5); g.quadraticCurveTo(-t * .9, -b, -t * .3, -b); g.lineTo(L, -b); g.quadraticCurveTo(L + n * .72, -b * .8, L + n, 0); g.quadraticCurveTo(L + n * .72, b * .8, L, b); g.lineTo(-t * .3, b); g.quadraticCurveTo(-t * .9, b, -t, b * .5); g.closePath();
    const s = g.createLinearGradient(0, -b, 0, b); s.addColorStop(0, '#ffffff'); s.addColorStop(.55, '#e9edf5'); s.addColorStop(1, '#c0cada'); g.fillStyle = s; g.fill(); g.strokeStyle = '#a3b0c3'; g.lineWidth = max(1.2, H * .012); g.stroke();
    g.beginPath(); g.moveTo(L + n * .16, -b * .62); g.quadraticCurveTo(L + n * .62, -b * .5, L + n * .76, -b * .06); g.lineTo(L + n * .16, -b * .06); g.closePath(); g.fillStyle = '#9cc6ee'; g.fill();
    pen.box(g, 0, -b * .78, L, b * 1.56, H * .03, '#eff5fd');
    if (H > 60) for (let i = 1; i < 6; i++) pen.line(g, [[L * i / 6, -b * .76], [L * i / 6, b * .62]], '#dde7f3', 1.2);
    pen.box(g, 0, b * .62, L, b * .16, 1, '#b9c7da');
    g.strokeStyle = '#8ea3c4'; g.lineWidth = max(1.2, H * .014); g.beginPath(); g.roundRect(0, -b * .78, L, b * 1.56, H * .03); g.stroke();
    if (o.gun) { pen.box(g, 0, b * .02 - H * .07, H * .2, H * .14, 2, '#5c6b7a'); pen.box(g, H * .14, b * .02 - H * .045, H * .14, H * .09, 2, '#7f8d99'); }
    if (o.man) person(g, L * o.man, b * .64, H * .52, {suit: 1});
    g.restore();
  };
  /* 바늘 하나로 1 μs 를 재는 시계. k 는 앞뒤로 줄어든 정도 */
  const clock = (g, x, y, r, v, c, k = 1) => {
    g.save(); g.translate(x, y); g.scale(k, 1);
    pen.dot(g, 0, 0, r, '#fff'); g.beginPath(); g.arc(0, 0, r, 0, 7); g.strokeStyle = c; g.lineWidth = max(2, r * .17); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; if (r > 9 || i % 3 === 0) pen.line(g, [[sin(a) * r * .72, -cos(a) * r * .72], [sin(a) * r * .84, -cos(a) * r * .84]], '#8b97a2', i % 3 ? 1 : 1.8); }
    if (v < 0) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * .68, -PI / 2 + v * 2 * PI, -PI / 2); g.closePath(); g.fillStyle = 'rgba(194,58,43,.25)'; g.fill(); }
    const a = v * 2 * PI; pen.line(g, [[0, 0], [sin(a) * r * .66, -cos(a) * r * .66]], c, max(2, r * .15)); pen.dot(g, 0, 0, r * .12, c);
    g.restore();
  };
  const us = v => `${num(v, 2)} μs`;

  /* ── 1-1 · 1-7. 같은 시간 동안 간 거리: 빛 · 우주선 · 공 ── */
  const rgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), X0 = x0 + (small ? 40 : 56), H = y1 - y0; return {X0, U: (x1 - X0) / 2.02, y0, y1, H, yl: y0 + H * .12, ys: y0 + H * .36, ax: y0 + H * .56, a1: y0 + H * .72, a2: y0 + H * .91}; };
  const race = (g, w, h, m, o) => {
    const {s, small} = m, G = rgeo(m), {X0, U, yl, ys, ax, a1, a2} = G, px = small ? 13 : 16, S = M.plain(s.v, s.u), Y = M.add(s.v, s.u), X = q => X0 + q * U, Hs = small ? 30 : 58, Ls = small ? 26 : 50;
    space(g, w, h);
    const k = o.q ? 0 : still || o.end ? 1 : clamp((m.t % 6 - .3) / 3, 0, 1);
    /* 눈금 */
    pen.box(g, X0, ax, U * 2, small ? 4 : 7, 2, '#8f95b8');
    for (let i = 0; i <= 4; i++) { pen.line(g, [[X(i / 2), ax - (small ? 3 : 6)], [X(i / 2), ax + (small ? 7 : 13)]], '#6f7699', i % 2 ? 1.4 : 2.4); if (i !== 2) pen.text(g, i ? cc(i / 2) : '0', X(i / 2) - (i === 4 ? (small ? 8 : 12) : 0), ax + (small ? 15 : 27), px, {c: C.soft, halo: 4}); }
    pen.line(g, [[X(1), yl - (small ? 14 : 28)], [X(1), o.q ? ax + (small ? 7 : 13) : a2 + (small ? 11 : 20)]], WALL, small ? 2 : 3.4, [7, 5]);
    pen.text(g, small ? 'c' : '빛의 속력 c', X(1) + (small ? 6 : 10), ax + (small ? 15 : 27), px, {al: 'left', c: WALL, w: 600, halo: 4});
    /* 빛 */
    pen.dot(g, X0, yl, small ? 5 : 9, '#d99a1a'); pen.line(g, [[X0, yl], [X(k), yl]], 'rgba(240,168,24,.75)', small ? 4 : 7); glow(g, X(k), yl, small ? 5 : 8);
    pen.chip(g, '빛', X0 - (small ? 4 : 8), yl - (small ? 1 : 0), px, {al: 'right', c: DIV, W: w});
    /* 우주선과 공 */
    ship(g, X(k * s.v) - Hs * .66 * .6 - Ls * .6, ys, Ls, Hs, {k: .6, fire: s.v, t: m.t});
    if (!o.q) {
      const bx = X(k * Y), gx = X(k * S);
      if (S > Y + .02) { g.beginPath(); g.arc(gx, ys, small ? 6 : 11, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = SUM; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); g.setLineDash([]); if (k > .6 && S > 1.12) pen.text(g, small ? '더했다면' : '그냥 더했다면 여기', gx, ys - (small ? 15 : 28), px, {c: C.soft, w: 600}); }
      pen.line(g, [[X(k * s.v), ys], [bx, ys]], 'rgba(160,58,148,.35)', small ? 2.4 : 4); if (s.u > .995) glow(g, bx, ys, small ? 5 : 8); else pen.ball(g, bx, ys, small ? 6 : 11, '#ee7a22');
      if (k > .6 && Y < .999 && Y > .1) pen.chip(g, cc(Y), bx, ys + (small ? 17 : 32), small ? 13.5 : 18, {c: OUT, W: w});
    } else {
      pen.ball(g, X0 + (small ? 7 : 12), ys, small ? 6 : 11, '#ee7a22'); pen.arrow(g, X0 + (small ? 16 : 28), ys, X0 + (small ? 16 : 28) + .8 * U * .7, ys, SHOT, small ? 4 : 7);
      pen.chip(g, small ? '우주선에서 보아 0.8c' : '우주선에서 보아 0.8c로 나가는 공', X0 + (small ? 34 : 60), ys - (small ? 20 : 34), px, {al: 'left', c: SHOTT, W: w});
      pen.arrow(g, X0 - (small ? 10 : 18), ys + Hs * .82, X0 - (small ? 10 : 18) + .8 * U * .7, ys + Hs * .82, VEL, small ? 4 : 7); pen.chip(g, small ? '땅에서 보아 0.8c' : '땅에서 보아 0.8c로 나는 우주선', X0 + .8 * U * .7, ys + Hs * .82, px, {al: 'left', c: VEL, W: w});
      person(g, X(small ? .16 : .12), a2 + (small ? 10 : 22), small ? 48 : 104, {up: 1}); pen.text(g, small ? '땅에서 보면 어디쯤 갈까?' : '빛과 함께 출발하면 땅에서는 어디쯤 가 있을까요?', X(small ? .32 : .26), a2 - (small ? 12 : 22), small ? 14 : 18, {al: 'left', w: 600});
      return;
    }
    /* 화살표 잇기 */
    const aw = small ? 5 : 9, tip = (x, y, c, t, wd) => { if (wd > pen.wide(g, t, px) + px * 1.4) pen.chip(g, t, x, y, px, {c, W: w}); };
    pen.arrow(g, X0, a1, X(s.v), a1, VEL, aw); pen.arrow(g, X(s.v), a1, X(S), a1, SHOT, aw);
    if (S > 1.001) { g.save(); g.globalAlpha = .62; pen.box(g, X(max(1, s.v)) + 2, a1 - aw * 1.5, max(0, X(S) - X(max(1, s.v))) + 2, aw * 3, 2, '#e9e6f3'); g.restore(); pen.line(g, [[X(max(1, s.v)), a1], [X(S) - aw, a1]], SUM, 1.6, [5, 4]); }
    tip(X(s.v / 2), a1, VEL, cc(s.v), s.v * U); tip(X(s.v + s.u / 2), a1, SHOTT, cc(s.u), s.u * U);
    pen.arrow(g, X0, a2, X(Y), a2, OUT, aw + (small ? 1 : 2)); tip(X(Y / 2), a2, OUT, small ? `땅에서 ${cc(Y)}` : `땅에서 본 공 ${cc(Y)}`, Y * U);
    if (S > 1.02) pen.text(g, `그냥 더하면 ${cc(S)}`.slice(small ? 3 : 0), min(X(S) + (small ? 3 : 8) + (m.ui.k ? (small ? 10 : 14) : 0), w - (small ? 84 : 150)), a1 + (S > 1.5 ? (small ? 17 : 30) : 0), px, {al: 'left', c: C.soft, w: 600});
  };

  /* ── 1-2. 우주선 안에서 ── */
  const inside = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, Hs = min(H * .56, W * (small ? .34 : .4)), px = small ? 13 : 16, ra = x0 + Hs * .74, L = W - Hs * 1.5, y = y0 + H * (small ? .4 : .42), t = still ? 1 : clamp((m.t % 5.4 - .5) / 3, 0, 1);
    space(g, w, h); ship(g, ra, y, L, Hs, {fire: .8, t: m.t, gun: 1, man: .5});
    const r = Hs * (small ? .13 : .12), by = y + Hs * .01, bx = mix(ra + Hs * .28, ra + L - (small ? 6 : 10), t), cy = y - Hs * .24;
    pen.line(g, [[ra + Hs * .28, by], [bx, by]], 'rgba(224,112,28,.4)', small ? 2.4 : 4); pen.ball(g, bx, by, small ? 6 : 11, '#ee7a22');
    clock(g, ra + r * 1.4, cy, r, t, OWN); clock(g, ra + L - r * 1.4, cy, r, t, OWN);
    pen.chip(g, small ? num(t, 2) : us(t), ra + r * 2.8, cy, px, {al: 'left', c: OWN}); pen.chip(g, small ? num(t, 2) : us(t), ra + L - r * 2.8, cy, px, {al: 'right', c: OWN});
    /* 자 */
    const ry = y + Hs * .5 + (small ? 14 : 26), rh = small ? 13 : 22; pen.box(g, ra, ry, L, rh, 3, '#f5dfae');
    for (let i = 0; i <= 24; i++) pen.line(g, [[ra + L * i / 24, ry], [ra + L * i / 24, ry + rh * (i % 6 ? .35 : .62)]], '#8a6a36', i % 6 ? 1 : 1.8);
    for (let i = 0; i <= 4; i++) pen.text(g, `${i * 60}${i === 4 ? ' m' : ''}`, ra + L * i / 4, ry + rh + (small ? 10 : 16), px, {c: '#6b4d2c', w: 600, halo: 4});
    pen.chip(g, '우주선 안에서 재면', x0, y0 + (small ? 10 : 14), px, {al: 'left', c: OWN, W: w});
    pen.chip(g, small ? '240 m ÷ 1 μs = 빛(300 m)의 0.8배' : '240 m ÷ 1 μs. 빛은 1 μs에 300 m를 가니 0.8c', (x0 + x1) / 2, y1 - (small ? 9 : 18), small ? 13 : 18, {c: SHOTT, W: w});
  };

  /* ── 1-3. 짧아지는 자 ── */
  const ruler = (g, x, y, L, k, H, c, px, n) => {
    pen.box(g, x, y, L * k, H, 3, '#f5dfae'); g.strokeStyle = '#d3b678'; g.lineWidth = 1; g.strokeRect(x, y, L * k, H);
    for (let i = 0; i <= 24; i++) pen.line(g, [[x + L * k * i / 24, y], [x + L * k * i / 24, y + H * (i % 6 ? .35 : .62)]], '#8a6a36', i % 6 ? 1 : 1.8);
    for (let i = 0; i <= n; i++) pen.text(g, `${240 / n * i}`, x + L * k * i / n, y + H + px * .72, px, {c: '#6b4d2c', w: 600, halo: 4});
  };
  const shrink = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, Hs = min(H * .25, W * .19), px = small ? 13 : 16, ra = x0 + Hs * .8, L = W - Hs * 1.6;
    space(g, w, h);
    const q = still ? 1 : ease(clamp((m.t % 6.4 - .6) / 2.4, 0, 1)), v = s.v * q, k = 1 / M.gamma(v), ya = y0 + H * .2, yb = y0 + H * .66, rh = small ? 11 : 20;
    ship(g, ra, ya, L, Hs, {man: .5, gun: 1}); ruler(g, ra, ya + Hs * .5 + 3, L, 1, rh, OWN, px, 4);
    pen.chip(g, small ? '우주선에서 잰 자 240 m' : '우주선 사람에게는 그대로 240 m', x1, y0 + (small ? 7 : 6), px, {al: 'right', c: OWN, W: w});
    ship(g, ra, yb, L, Hs, {k, fire: v, t: m.t, man: .5, gun: 1}); ruler(g, ra, yb + Hs * .5 + 3, L, k, rh, OWN, px, small ? 2 : 4);
    for (const e of [1, k]) pen.line(g, [[ra + L * e, ya + Hs * .5 + (small ? 26 : 48)], [ra + L * e, e === 1 ? yb + Hs * .5 : yb - Hs * .62]], 'rgba(90,100,140,.55)', 1.6, [5, 5]);
    const X = ra + L * mix(k, 1, .5); if (k < .86) { pen.arrow(g, ra + L - 2, yb, ra + L * k + Hs * .75 * k, yb, C.red, small ? 3 : 5); if (!small) pen.text(g, `${trim(k, 2)}배`, X + Hs * .3 * k, yb - 24, 18, {c: C.red, w: 600}); }
    const yy = y1 - (small ? 8 : 12); pen.span(g, ra, yy, ra + L * k, yy, OUT, small ? 2.2 : 3.4, small ? 4 : 7);
    pen.chip(g, `땅에서 재면 ${num(240 * k)} m`, ra + L * k / 2, yy, small ? 13.5 : 18, {c: OUT, W: w});
    pen.chip(g, v < .01 ? '멈춤' : `빛의 ${num(v * 100)}%`, ra + L + Hs * .5, yb + Hs * .5 + (small ? 14 : 26), px, {al: 'right', c: VEL, W: w});
  };

  /* ── 1-4. 느린 시계: 땅에 줄지어 놓은 시계 위를 지난다 ── */
  const slow = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gam = M.gamma(s.v), px = small ? 13.5 : 18, yg = y1 - (small ? 26 : 56), T = gam, t = still ? T : clamp((m.t % 6.6 - .5) / 4, 0, 1) * T, a = x0 + (small ? 34 : 74), b = x1 - (small ? 34 : 74), X = a + (b - a) * t / T, Hs = small ? 46 : 104, y = y0 + H * (small ? .3 : .3);
    space(g, w, h, yg);
    const n = 5, rr = small ? 13 : 25, cy = yg - (small ? 25 : 52);
    for (let i = 0; i <= n; i++) {
      const x = mix(a, b, i / n), me = abs(x - X) < (b - a) / n * .5;
      pen.box(g, x - (small ? 2.5 : 5), cy, small ? 5 : 10, yg - cy, 1, '#8f8db0'); if (me) pen.dot(g, x, cy, rr * 1.42, 'rgba(255,208,110,.6)'); clock(g, x, cy, rr, t, SHOTT);
    }
    pen.line(g, [[X, y + Hs * .4], [X, cy - rr * 1.5]], 'rgba(90,100,140,.5)', 1.6, [4, 4]);
    ship(g, X - Hs * .3, y, Hs * 1, Hs, {k: .6, fire: s.v, t: m.t}); clock(g, X, y - Hs * .06, Hs * .26, t / gam, OWN, 1);
    pen.arrow(g, X + Hs * .85, y, X + Hs * (small ? 1.5 : 1.45), y, VEL, small ? 3.4 : 6);
    pen.chip(g, `${small ? '우주선' : '우주선의 시계'} ${us(t / gam)}`, X, y - Hs * .5 - (small ? 11 : 20), px, {c: OWN, W: w});
    pen.chip(g, `땅의 시계 ${us(t)}`, clamp(X, x0 + (small ? 60 : 100), x1 - (small ? 60 : 100)), yg + (small ? 14 : 30), px, {c: SHOTT, W: w});
    if (t >= T && !small) pen.text(g, '우주선의 1 μs = 땅의 1.67 μs', (x0 + x1) / 2, y + Hs * .5 + 34, 19, {w: 600});
  };

  /* ── 1-5. 빛으로 맞춘 두 시계가 어긋난다 ── */
  const sync = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 5 : 12, h1 = H * .4, h2 = H - h1 - gap, px = small ? 13 : 16, F = M.flash(s.v), k = 1 / M.gamma(s.v), U = (W - (small ? 40 : 90)) / 470, Hs = min(h1 * .6, small ? 44 : 92);
    pen.fade(g, 0, 0, w, h, '#e9ecfa', '#f8f3f6');
    const pane = (y, hh, n, c, f) => { g.save(); g.beginPath(); g.roundRect(x0, y, W, hh, small ? 9 : 14); g.clip(); pen.fade(g, x0, y, W, hh, '#b3bdeb', '#e2e0f5'); g.translate(x0, y); stars(g, W, hh); g.translate(-x0, -y); f(); g.restore(); pen.chip(g, n, x0 + (small ? 5 : 12), y + (small ? 11 : 20), px, {al: 'left', c}); };
    const cyc = 8, q = still ? 1 : clamp((m.t % cyc - .5) / 4.6, 0, 1);
    pane(y0, h1, small ? '우주선 안' : '우주선 안에서 보면', OWN, () => {
      const L = 240 * U, a = (x0 + x1) / 2 - L / 2 + (small ? 12 : 30), y = y0 + h1 * .56, t = q * 1.2, e = .4, d = min(t / e, 1), r = Hs * .2;
      ship(g, a, y, L, Hs, {}); pen.dot(g, a + L / 2, y, small ? 3 : 5, '#d99a1a');
      if (d < 1) for (const z of [-1, 1]) glow(g, a + L / 2 + z * d * L / 2, y, small ? 4 : 6);
      for (const z of [0, 1]) clock(g, a + (z ? L - r * 1.3 : r * 1.3), y, r, max(0, t - e), OWN);
      if (d >= 1) pen.chip(g, small ? '동시에 출발' : '두 시계가 동시에 출발해요', a + L / 2, y + (small ? 0 : 0), px, {c: OWN, W: w});
    });
    pane(y0 + h1 + gap, h2, small ? '땅에서' : '땅에서 보면', SHOTT, () => {
      const Y0 = y0 + h1 + gap, t = q * F.front, L = 240 * U, ra0 = x0 + (small ? 26 : 56), ra = ra0 + s.v * 300 * t * U, y = Y0 + h2 * .5, mid = ra0 + L * k / 2, ro = max(0, t - F.back) / M.gamma(s.v), r = Hs * .2, lx = mid - min(t, F.back) * 300 * U, rx = mid + t * 300 * U;
      ship(g, ra, y, L, Hs, {k, fire: s.v, t: m.t}); pen.line(g, [[mid, Y0 + h2 * .16], [mid, Y0 + h2 * .84]], 'rgba(150,100,10,.5)', 1.6, [4, 4]);
      if (!small) pen.text(g, '번쩍인 곳', mid, Y0 + h2 * .89, 14, {c: DIV});
      if (t < F.back) glow(g, lx, y, small ? 4 : 6); if (t < F.front) { pen.line(g, [[mid, y], [rx, y]], 'rgba(240,168,24,.55)', small ? 2.4 : 4); glow(g, rx, y, small ? 4 : 6); }
      clock(g, ra + r * 1.3 * k, y, r, ro, OWN, k); clock(g, ra + (L - r * 1.3) * k, y, r, 0, OWN, k);
      const up = y - Hs * .5 - (small ? 12 : 21); pen.chip(g, `${small ? '' : '뒤 '}${us(ro)}`, ra + (small ? -4 : 0), up, px, {c: OWN, W: w}); pen.chip(g, `${small ? '' : '앞 '}${small ? num(0, 2) : us(0)}`, ra + L * k + (small ? 12 : 30), up, px, {al: small ? 'left' : 'center', c: q >= 1 ? C.red : C.soft, W: x1 + 4});
      pen.chip(g, q >= 1 ? `앞 시계는 이제 출발. ${trim(F.gap, 2)} μs 늦어요` : small ? '앞은 달아나요' : '뒤쪽은 빛을 마중 나가고, 앞쪽은 달아나요', x1 - (small ? 5 : 14), Y0 + h2 - (small ? 11 : 22), px, {al: 'right', c: q >= 1 ? C.red : C.ink, W: w});
    });
  };

  /* ── 1-6. 땅에서 본 온전한 이야기 ── */
  const film = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, S = M.story(s.v, s.u), k = 1 / M.gamma(s.v), px = small ? 13 : 16, yg = y0 + H * (small ? .64 : .62), Hs = small ? 46 : 100, U = (W - (small ? 40 : 96)) / S.D, a = x0 + (small ? 18 : 44), t = still ? S.T : clamp((m.t % 8.4 - .7) / 5, 0, 1) * S.T, ra = a + s.v * 300 * t * U, bx = a + S.D * U * t / S.T, y = y0 + H * (small ? .36 : .34);
    space(g, w, h, yg);
    ship(g, ra, y, 240 * U, Hs, {k, fire: s.v, t: m.t});
    pen.line(g, [[a, y + Hs * .04], [bx, y + Hs * .04]], 'rgba(224,112,28,.45)', small ? 2.4 : 4); pen.ball(g, bx, y + Hs * .04, small ? 5.5 : 10, '#ee7a22');
    const r = Hs * .16, cy = y - Hs * .5 - (small ? 11 : 20), fr = t * k - S.lag, L = 240 * U * k; clock(g, ra + r * k, y - Hs * .2, r, t * k, OWN, k); clock(g, ra + L - r * k, y - Hs * .2, r, fr, OWN, k);
    pen.chip(g, `${small ? '' : '뒤 '}${num(t * k, 2)}`, ra - (small ? 8 : 4), cy, px, {c: OWN, W: w}); pen.chip(g, `${small ? '' : '앞 '}${num(fr, 2)}`, ra + L + (small ? 10 : 8), cy, px, {c: fr < 0 ? C.red : OWN, W: w});
    /* 땅의 자와 시계 */
    for (let i = 0; i <= 8; i++) { pen.line(g, [[a + S.D * U * i / 8, yg], [a + S.D * U * i / 8, yg + (small ? 5 : 10)]], '#6f6c8e', 1.8); }
    const f1 = yg + (small ? 24 : 42), f2 = yg + (small ? 51 : 88), big = small ? 13 : 18, x = a + s.v * 300 * t * U;
    if (x - a > 6) pen.span(g, a, f1, x, f1, VEL, small ? 2.2 : 3.4, small ? 4 : 7); pen.span(g, x, f1, bx, f1, OWN, small ? 2.2 : 3.4, small ? 4 : 7);
    const end = t >= S.T; if (x - a > (small ? 150 : 240)) pen.chip(g, `${small ? '우주선' : '그동안 우주선이 간 거리'} ${num(s.v * 300 * t)} m`, (a + x) / 2, f1, px, {c: VEL, W: w}); if (end) pen.chip(g, `${num(S.len)} m`, (x + bx) / 2, f1, px, {c: OWN, W: w});
    if (bx - a > 6) pen.span(g, a, f2, bx, f2, OUT, small ? 2.4 : 4, small ? 4 : 7);
    pen.chip(g, end ? `${small ? '' : '공은 '}${num(S.D)} m ÷ ${num(S.T, 2)} μs = ${num(S.rate)} m/μs = ${cc(S.u)}` : `땅의 시계 ${us(t)}`, clamp((a + bx) / 2, x0 + 80, x1), f2, big, {c: OUT, W: w});
  };

  /* ── 문제: 마주 오는 우주선 ── */
  const meet = (g, w, h, m, me) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 18, Hs = min(H * .28, W * .16), L = Hs * 1.05, y = y0 + H * .44, k = M.gamma(.5), T = 4.4, u = still ? .35 : (m.t % T) / T;
    space(g, w, h, me ? undefined : y1 - (small ? 22 : 50));
    const lx = me ? x0 + W * .16 : mix(x0 + W * .05, x0 + W * .3, u), rx = me ? mix(x1 - W * .06, x0 + W * .56, u) : mix(x1 - W * .05, x1 - W * .3, u);
    if (me) for (let i = 0; i < 16; i++) { const X = x0 + ((i * 97 - (still ? 0 : m.t * 210)) % W + W) % W, Y = y0 + (i * 53) % H; pen.line(g, [[X, Y], [X + (small ? 14 : 34), Y]], 'rgba(255,255,255,.8)', 1.6); }
    ship(g, lx, y, L, Hs, {k: me ? 1 : 1 / k, fire: me ? 0 : .5, t: m.t, man: .5});
    g.save(); g.translate(rx, 0); g.scale(-1, 1); ship(g, 0, y, L, Hs, {k: me ? .6 : 1 / k, fire: .5, t: m.t, man: .5}); g.restore();
    const ya = y - Hs * .5 - (small ? 18 : 34), A = small ? 44 : 110;
    if (!me) { pen.arrow(g, lx, ya, lx + A, ya, VEL, small ? 4 : 7); pen.arrow(g, rx, ya, rx - A, ya, SHOT, small ? 4 : 7); pen.chip(g, '0.5c', lx + A / 2, ya - (small ? 18 : 32), px, {c: VEL, W: w}); pen.chip(g, '0.5c', rx - A / 2, ya - (small ? 18 : 32), px, {c: SHOTT, W: w}); person(g, (x0 + x1) / 2, y1 - (small ? 18 : 44), small ? 46 : 96, {up: 1}); pen.chip(g, '땅에서 본 모습', x0, y0 + 10, small ? 13 : 16, {al: 'left', c: C.ink, W: w}); }
    else { pen.arrow(g, rx, ya, rx - A * 1.6, ya, OUT, small ? 5 : 8); pen.chip(g, '0.8c로 다가와요', rx - A * .8, ya - (small ? 18 : 32), px, {c: OUT, W: w}); pen.chip(g, '왼쪽 우주선에서 본 모습', x0, y0 + 10, small ? 13 : 16, {al: 'left', c: OWN, W: w}); pen.text(g, small ? '(0.5 + 0.5) ÷ (1 + 0.25) = 0.8' : '(0.5 + 0.5) ÷ (1 + 0.5 × 0.5) = 1 ÷ 1.25 = 0.8', (x0 + x1) / 2, y1 - (small ? 18 : 40), px, {w: 600}); }
  };
  /* ── 문제: 공항의 움직이는 길 ── */
  const walk = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, z = small ? .5 : 1, px = small ? 13.5 : 17, yb = y0 + H * (ans ? .56 : .74), t = still ? 1.6 : m.t % 5;
    pen.fade(g, 0, 0, w, yb, '#e6eef8', '#fafcfe'); pen.fade(g, 0, yb, w, h - yb, '#dfe3e9', '#cfd5dd');
    for (let i = 0; i < 5; i++) { const X = x0 + W * i / 5 + 8, ww = W / 5 - 16; pen.box(g, X, y0 + (small ? 26 : 50), ww, (yb - y0) * (small ? .42 : .46), 4, '#c6def4'); pen.line(g, [[X + ww * .5, y0 + (small ? 26 : 50)], [X + ww * .5, y0 + (small ? 26 : 50) + (yb - y0) * (small ? .42 : .46)]], '#eef5fb', 3); }
    const pl = X => { g.save(); g.translate(X, y0 + (small ? 26 : 50) + (yb - y0) * .3); g.scale(z * .8, z * .8); g.beginPath(); g.moveTo(-74, -2); g.quadraticCurveTo(-60, -14, 44, -13); g.quadraticCurveTo(78, -9, 82, 3); g.quadraticCurveTo(70, 14, 30, 13); g.lineTo(-40, 11); g.closePath(); g.fillStyle = '#f7f9fc'; g.fill(); pen.area(g, [[-62, -4], [-82, -34], [-66, -34], [-42, -6]], '#5b83c4'); pen.area(g, [[18, 4], [-22, 30], [-38, 30], [-14, 4]], '#c6d2e0'); g.restore(); }; pl(x0 + W * .3);
    /* 움직이는 길 */
    const bh = small ? 12 : 24; pen.box(g, x0, yb - bh, W, bh, 4, '#5a6673'); for (let i = 0; i < 40; i++) { const X = x0 + ((i * W / 40 + (still ? 0 : m.t * W * .1)) % W); pen.line(g, [[X, yb - bh + 3], [X, yb - 3]], '#8d99a6', 1.4); }
    pen.line(g, [[x0 + 6, yb - bh - (small ? 26 : 56)], [x1 - 6, yb - bh - (small ? 26 : 56)]], '#3d4853', small ? 3 : 6); g.fillStyle = 'rgba(180,210,235,.35)'; g.fillRect(x0 + 6, yb - bh - (small ? 26 : 56), W - 12, small ? 26 : 56);
    const X = x0 + W * (.12 + .15 * t), hs = small ? 62 : 132; person(g, X, yb - bh - 2, hs, {step: still ? .8 : sin(m.t * 7), c: '#d9703a'}); person(g, x0 + W * .1 + ((W * .1 * t) % (W * .9)), yb - bh - 2, hs * .96, {c: '#5a8fc8'});
    pen.arrow(g, x0 + W * .66, yb + (small ? 11 : 22), x0 + W * .66 + (small ? 46 : 96), yb + (small ? 11 : 22), VEL, small ? 4 : 6); pen.chip(g, '길 1 m/s', x0 + W * .66 - 6, yb + (small ? 11 : 22), px, {al: 'right', c: VEL, W: w});
    pen.arrow(g, X + hs * .3, yb - bh - hs * .5, X + hs * .3 + (small ? 34 : 70), yb - bh - hs * .5, SHOT, small ? 4 : 6); pen.chip(g, '걸음 1 m/s', X, yb - bh - hs * 1.12, px, {c: SHOTT, W: w});
    if (ans) { const y = y0 + H * .84; card(g, x0, y - H * .13, W, H * .27); pen.text(g, '1초에 간 거리', x0 + (small ? 8 : 22), y - H * .06, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? '2 m에서 10⁻¹⁷ m쯤 모자라요' : '2 m에서 0.00000000000000002 m쯤 모자라요', x0 + (small ? 8 : 22), y + H * .06, small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: OUT}); if (!small) { pen.ball(g, x1 - 60, y, 26, '#d9432f'); pen.text(g, '양성자 크기의 약 1/80', x1 - 100, y, 15, {al: 'right', halo: 0, c: C.soft}); } }
  };

  const F2 = s => M.plain(s.v, s.u), fly = {
    k: '앞으로 쏘기', nick: '앞으로 쏘기',
    s: {v: .8, u: .8}, b: {v: .8, u: .8}, act: 'u', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', min: 0, max: .9, step: .1, x0: 0, c: VEL, fmt: x => (x < .005 ? '멈춤' : cc(x, 2))},
      u: {i: 1, at: [0, 1], n: '공을 쏜 속력', min: .1, max: 1, step: .1, x0: 0, c: SHOT, t: SHOTT, fmt: x => (x > .995 ? 'c (빛)' : cc(x, 2))},
      S: {at: [1, 0], n: '그냥 더한 값', c: SUM, fmt: x => cc(x, 2), f: F2, lo: () => 0, hi: () => 2, e: s => `${tint(VEL, trim(s.v, 2))} + ${tint(SHOTT, trim(s.u, 2))}`},
      D: {at: [1, 1], n: '나누는 값', d: 2, fmt: x => trim(x, 2), c: DIV, f: s => M.share(s.v, s.u), lo: () => 0, hi: () => 2, tag: () => '', e: s => `1 + ${tint(VEL, trim(s.v, 2))} × ${tint(SHOTT, trim(s.u, 2))}`},
      U: {at: [2, .5], n: '땅에서 본 공의 속력', c: OUT, fmt: x => cc(x), f: s => M.add(s.v, s.u), lo: () => 0, hi: () => 1.15, e: s => `${tint(SUM, cc(F2(s), 2))} ÷ ${tint(DIV, trim(M.share(s.v, s.u), 2))}`},
    },
    l: [['v', 'S'], ['u', 'D'], ['u', 'S'], ['v', 'D'], ['S', 'U'], ['D', 'U', '앞 시계가 간 만큼 나눠요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '0.8c 우주선에서 앞으로<br>0.8c로 공을 쏘면?', p: 'c는 빛의 속력이에요. 우주선은 땅에서 보아 0.8c로 날고, 공은 우주선에서 보아 0.8c로 나가요. 땅에서 본 공의 속력은 얼마일까요?',
        s: {v: .8, u: .8}, show: [], fix: 1, ui: {race: 1, q: 1}, ask: ['둘을 더한 1.6c', '빛과 똑같은 c', 'c보다 조금 느리다'],
        a: {h: '약 0.976c예요.<br>빛보다 조금 느려요', show: ['S', 'U'], ui: {race: 1}, p: ['공을 던질 때는 그냥 더해도 맞았지요. 그런데 이렇게 빠르면 더한 값이 맞지 않아요. 우주선의 자와 시계가 땅의 것과 다르기 때문이에요.', '빛보다 빠르지 않은 것은 맞아요. 아주 조금 모자라서 0.976c예요. 까닭은 우주선의 자와 시계에 있어요.', '맞아요. 우주선의 자와 시계가 땅의 것과 다르기 때문이에요. 하나씩 땅에서 다시 재어 볼까요?']},
        go: '왜 0.976c일까요?',
      },
      {
        k: '우주선', h: '우주선 안에서 재면<br>공은 딱 0.8c예요', p: '우주선의 자로 240 m를 1 μs(100만분의 1초) 만에 건너요. 뒤에서 앞까지 건너니 앞뒤에 시계가 하나씩 필요해요. 이 자와 두 시계를 땅에서 보면 셋이 달라져요.',
        s: {v: .8, u: .8}, show: [], lit: ['u'], fix: 1, ui: {inn: 1},
      },
      {
        k: '짧은 자', h: '첫째, 땅에서 보면<br>우주선의 자가 짧아요', p: '0.8c로 나는 것은 앞뒤 길이가 0.6배로 재어져요. 240이라고 적힌 자가 땅에서는 144 m밖에 안 돼요.',
        s: {v: .8, u: .8}, show: [], lit: ['v'], fix: 1, ui: {rule: 1},
      },
      {
        k: '느린 시계', h: '둘째, 우주선의 1 μs가<br>땅에서는 1.67 μs예요', p: '땅에는 똑같이 맞춘 시계를 줄지어 놓았어요. 그 위를 지나는 우주선의 시계는 0.6배로 천천히 가요. 1 ÷ 0.6 = 1.67이에요.',
        s: {v: .8, u: .8}, show: [], lit: ['v'], fix: 1, ui: {slow: 1},
      },
      {
        k: '어긋남', h: '셋째, 앞 시계가<br>0.64 μs 뒤처져 있어요', p: '가운데서 번쩍인 빛이 닿으면 두 시계가 0부터 가요. 우주선 안에서는 동시예요. 땅에서 보면 앞쪽이 빛에게서 달아나니 앞 시계가 늦게 출발해요. 공이 건너는 1 μs에 이 0.64 μs가 더 붙어요.',
        s: {v: .8, u: .8}, show: ['D'], lit: ['v', 'D'], fix: 1, ui: {sync: 1},
      },
      {
        k: '합치기', h: '2.73 μs 동안 800 m,<br>그래서 0.976c예요', p: '뒤 시계가 0일 때 앞 시계는 아직 −0.64예요. 공이 닿을 때 1이니 1.64 μs를 간 거예요. 느린 시계라 땅에서는 1.64 ÷ 0.6 = 2.73 μs가 걸려요. 그동안 공은 656 + 144 = 800 m를 가요.',
        s: {v: .8, u: .8}, fix: 1, ui: {film: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.u > .995 ? '빛을 쏘면 우주선이 빨라도<br>언제나 그대로 c예요' : s.v < .005 ? '우주선이 멈춰 있으면<br>본래 속력 그대로예요' : `${cc(s.v, 2)}에 ${cc(s.u, 2)}를 더하면<br>${cc(M.add(s.v, s.u))}가 돼요`), p: '화살표의 끝을 끌거나 막대를 움직여 보세요. 느릴 때는 나누는 값이 거의 1이라 그냥 더해도 맞아요. <b>(v + u) ÷ (1 + vu/c²)</b>',
        s: {v: .6, u: .5}, b: {v: .8, u: .8}, ui: {race: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0.5c로 마주 오는 두 우주선,<br>서로에게는 얼마로 보일까요?', p: '땅에서 보면 두 우주선이 저마다 0.5c로 다가가요. 왼쪽 우주선에서 재면 오른쪽 우주선은 얼마로 다가올까요?',
            s: {v: .5, u: .5}, b: {v: .5, u: .5}, show: [], fix: 1, ui: {meet: 1}, after: {me: 1}, ask: ['0.75c', '0.8c', '딱 c'], ok: 1,
            yes: '맞았어요. 0.8c예요', yp: '왼쪽 우주선에서 보면 땅이 0.5c로 오고, 그 땅에서 보아 상대가 또 0.5c로 와요. (0.5 + 0.5) ÷ (1 + 0.5 × 0.5) = 1 ÷ 1.25 = 0.8이에요.',
            why: ['더한 값에서 0.5 × 0.5를 뺀 것 같아요. 어긋난 시계의 몫은 빼지 않고 나눠요.', '', '그냥 더한 값이에요. 1 + 0.5 × 0.5로 한 번 나눠야 해요.'],
          },
          {
            h: '땅에서 0.75c로 보이게<br>공을 쏘아 보세요', p: '우주선은 0.5c로 날아요. 우주선에서 공을 얼마로 쏘아야 할까요?',
            s: {v: .5, u: .9}, b: {v: .5, u: .9}, show: [], fix: ['v'], ui: {race: 1, aim: 1, wait: 1}, btn: '쏘기', throw: m => { m.t = 0; return 3.6; }, after: {aim: 1, wait: 0}, then: m => { m.t = 3.4; },
            ok: m => abs(m.s.u - .4) < .02, yes: '맞았어요. 0.4c예요', yp: '(0.5 + 0.4) ÷ (1 + 0.5 × 0.4) = 0.9 ÷ 1.2 = 0.75예요. 0.25c만 더하면 될 것 같지만 나누는 몫 때문에 더 세게 쏘아야 해요.',
            no: ({s}) => `땅에서 보니 ${cc(M.add(.5, s.u))}예요. ${s.u < .4 ? '더 빠르게 쏘아야 해요.' : '조금 느리게 쏘아야 해요.'}`,
          },
          {
            h: '움직이는 길 위를 걸으면<br>정확히 2 m/s일까요?', p: '공항의 움직이는 길이 1 m/s로 가고, 그 위에서 1 m/s로 걸어요. 땅에서 보면 얼마일까요?',
            s: {v: 0, u: .1}, b: {v: 0, u: .1}, show: [], lit: [], keep: 1, fix: 1, ui: {walk: 1}, after: {ans: 1}, ask: ['정확히 2 m/s', '2 m/s보다 아주 조금 느리다', '반으로 줄어 1 m/s'], ok: 1,
            yes: '맞았어요. 아주 조금 느려요', yp: '나누는 값이 1보다 10⁻¹⁷쯤 커요. 1초에 모자라는 거리는 양성자의 크기보다도 훨씬 작아요. 그래서 평소에는 그냥 더해도 괜찮아요.',
            why: ['상대론의 덧셈은 느린 것에도 똑같이 맞아요. 나누는 값이 딱 1일까요?', '', '나누는 값은 1 + (1 m/s × 1 m/s) ÷ c²이에요. 2가 되려면 둘 다 빛의 속력이어야 해요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = rgeo(m), {s} = m; return [{id: 'v', x: G.X0 + s.v * G.U, y: G.a1, r: 26}, {id: 'u', x: G.X0 + (s.v + s.u) * G.U, y: G.a1, r: 26}];
    },
    pull(m, id, x) {
      const G = rgeo(m), q = (x - G.X0) / G.U; m.t = 9;
      if (id === 'v') m.set({v: clamp(round(q * 10) / 10, 0, .9)}, 'v'); else m.set({u: clamp(round((q - m.s.v) * 10) / 10, .1, 1)}, 'u');
    },
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.inn) inside(g, w, h, m); else if (ui.rule) shrink(g, w, h, m); else if (ui.slow) slow(g, w, h, m); else if (ui.sync) sync(g, w, h, m); else if (ui.film) film(g, w, h, m);
      else if (ui.meet) meet(g, w, h, m, ui.me); else if (ui.walk) walk(g, w, h, m, ui.ans);
      else if (ui.aim) aim(g, w, h, m); else race(g, w, h, m, {q: ui.q, end: m.hold});
      for (const k of fly.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'v' ? VEL : SHOT, 'x', m.hot === k.id || m.hold === k.id, m.small ? 10 : 13);
      veil(g, A.x0, h, SKY);
    },
  };
  /* 과녁: 땅에서 본 속력이 0.75c 가 되게. 빛이 c 눈금에 닿을 때 공이 깃발에 있어야 한다 */
  function aim(g, w, h, m) {
    const {s, small, ui} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, yg = y0 + H * .8, X0 = x0 + (small ? 50 : 140), U = (x1 - X0) / 1.1, X = q => X0 + q * U, px = small ? 13 : 16, y = y0 + H * .46, Y = M.add(s.v, s.u), k = ui.wait ? 0 : still ? 1 : clamp(m.t / 3, 0, 1), Hs = small ? 40 : 84;
    space(g, w, h, yg);
    for (let i = 0; i <= 10; i++) pen.line(g, [[X(i / 10), yg], [X(i / 10), yg + (small ? (i % 5 ? 4 : 8) : i % 5 ? 7 : 14)]], '#6f6c8e', i % 5 ? 1.4 : 2.4); pen.text(g, '0.5c', X(.5), yg + (small ? 17 : 30), px, {c: C.soft}); pen.text(g, 'c', X(1), yg + (small ? 17 : 30), px, {c: WALL, w: 600});
    pen.line(g, [[X(.75), yg], [X(.75), y0 + H * .16]], '#6b5a48', small ? 2.4 : 4); pen.area(g, [[X(.75), y0 + H * .16], [X(.75) + (small ? 26 : 54), y0 + H * .16 + (small ? 8 : 16)], [X(.75), y0 + H * .16 + (small ? 16 : 32)]], OUT); pen.chip(g, '0.75c', X(.75), y0 + H * .08, small ? 13.5 : 18, {c: OUT, W: w});
    pen.line(g, [[X0, y0 + H * .27], [X(k), y0 + H * .27]], 'rgba(240,168,24,.75)', small ? 3.4 : 6); glow(g, X(k), y0 + H * .27, small ? 4.5 : 7); pen.chip(g, '빛', X0 - (small ? 4 : 10), y0 + H * .27, px, {al: 'right', c: DIV, W: w});
    ship(g, X(k * s.v) - Hs * .66 * .866 - Hs * .8 * .866, y, Hs * .8, Hs, {k: .866, fire: .5, t: m.t, man: .4}); pen.line(g, [[X(k * s.v), y], [X(k * Y), y]], 'rgba(160,58,148,.4)', small ? 2.4 : 4);
    if (s.u > .995) glow(g, X(k * Y), y, small ? 5 : 8); else pen.ball(g, X(k * Y) + (k ? 0 : small ? 7 : 12), y, small ? 6.5 : 12, '#ee7a22');
    if (k >= 1) pen.chip(g, cc(Y), X(Y), y + (small ? 19 : 36), small ? 13.5 : 18, {c: OUT, W: w}); else pen.chip(g, '우주선 0.5c', X(k * .5) - (small ? 8 : 20), y + Hs * .5 + (small ? 14 : 24), px, {al: small ? 'center' : 'right', c: VEL, W: w});
  }

  /* ══ 2. 물속의 빛 ══ */
  const NS = [1.0003, 1.33, 1.47], NM = ['공기', '물', '기름'], nn = s => NS[round(s.n)], AMB = '#b57605', SH = C.plum, FL = '#2f7fc9', PULL = C.green, GR = '58,150,60';
  const LIQ = [['rgba(214,228,240,.55)', 'rgba(196,214,230,.55)'], ['#9fd0f2', '#6fb3e6'], ['#f6dc8a', '#e9c257']];
  const wave = (g, x0, x1, y, A, wl, t, c, wd) => { const p = []; for (let x = x0; x <= x1; x += 2) p.push([x, y + A * sin((x - t) / wl * 2 * PI) * min(1, (x - x0) / 18, (x1 - x) / 18)]); if (p.length > 1) { pen.line(g, p, 'rgba(255,255,255,.7)', wd * 2); pen.line(g, p, c, wd); } };
  const duck = (g, x, y, z) => { g.beginPath(); g.moveTo(x - 26 * z, y - 8 * z); g.quadraticCurveTo(x - 24 * z, y + 13 * z, x, y + 12 * z); g.quadraticCurveTo(x + 24 * z, y + 12 * z, x + 22 * z, y - 8 * z); g.quadraticCurveTo(x, y - 14 * z, x - 26 * z, y - 8 * z); g.closePath(); g.fillStyle = '#ffce3d'; g.fill(); pen.area(g, [[x - 26 * z, y - 8 * z], [x - 33 * z, y - 18 * z], [x - 15 * z, y - 9 * z]], '#ffce3d'); pen.dot(g, x + 12 * z, y - 19 * z, 12 * z, '#ffd75c'); pen.area(g, [[x + 22 * z, y - 22 * z], [x + 34 * z, y - 17 * z], [x + 22 * z, y - 13 * z]], '#ef7d2c'); pen.dot(g, x + 16 * z, y - 22 * z, 2.2 * z, '#2b3640'); g.beginPath(); g.ellipse(x - 3 * z, y - 1 * z, 12 * z, 6 * z, .2, 0, 7); g.fillStyle = '#f2b91f'; g.fill(); };
  const flow = (g, x, y, W, H, t, dir, a = .75) => { g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); for (let i = 0; i < 14; i++) { const X = x + (((i * W / 7 + (i % 3) * 19 + dir * t) % (W + 60)) + W + 60) % (W + 60) - 30, Y = y + H * (.14 + .72 * ((i * 7) % 11) / 10); pen.line(g, [[X, Y], [X + min(34, W * .08), Y]], `rgba(255,255,255,${a})`, max(1.4, H * .03)); } g.restore(); };
  const lab = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eaf1fa', '#fbfcfe');

  /* 2-1. 오리와 빛 */
  const river = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 18, yw = y0 + H * .3, hh = H * .4, t = still ? 1.4 : m.t % 5, B = W * (small ? .075 : .08);
    lab(g, w, h); pen.fade(g, x0 - 200, yw, w - x0 + 200, hh, '#a9d6f5', '#6db0e4'); flow(g, x0 - 60, yw, W + 90, hh, still ? 20 : m.t * W * .09, 1);
    const p = []; for (let x = x0 - 200; x <= w; x += 8) p.push([x, yw + (small ? 1.6 : 3) * sin(x / (small ? 13 : 24) - (still ? 0 : m.t * 3))]); pen.line(g, p, '#4b95d0', small ? 2 : 3);
    duck(g, x0 + W * (.12 + .09 * t), yw - (small ? 4 : 8), small ? .8 : 1.7);
    const ly = yw + hh * .56, lx = x0 + W * (still ? .62 : (m.t * .55) % 1.2 - .1); g.save(); g.beginPath(); g.rect(x0 - 100, yw, w, hh); g.clip(); LT.packet(g, lx, ly, 0, 2.36, still ? 0 : m.t, small); pen.line(g, [[lx - (small ? 90 : 220), ly], [lx - (small ? 22 : 40), ly]], `rgba(${GR},.3)`, small ? 3 : 5); g.restore();
    pen.chip(g, '흐르는 물 7 m/s', x1, yw - (small ? 13 : 24), small ? 13 : 16, {al: 'right', c: FL, W: w});
    /* 더 빨라진 만큼 */
    const row = (y, n, v, c, q) => { const X = x0 + (small ? 70 : 150); pen.text(g, n, X - (small ? 6 : 12), y, small ? 13 : 16, {al: 'right', w: 600, c, halo: 0}); if (q) pen.text(g, '?', X + (small ? 14 : 24), y, small ? 20 : 30, {w: 600, c, halo: 0}); else { pen.arrow(g, X, y, X + v * B, y, c, small ? 5 : 9); pen.text(g, `${trim(v, 1)} m/s 더 빨라요`, X + v * B + (small ? 5 : 12), y, px - (small ? .5 : 1), {al: 'left', w: 600, c, halo: 0}); } };
    row(y0 + H * .8, '물 위의 오리', 7, FL); row(y0 + H * .93, '물속의 빛', M.gain(7, 1.33), PULL, !ans);
  };
  /* 2-2. 물속에서 느려진 빛 */
  const medium = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 17, u = still ? 1 : clamp((m.t % 5 - .4) / 3, 0, 1), a = x0 + (small ? 34 : 70), D = x1 - a - (small ? 16 : 40), hh = H * .34, cl = `rgb(${GR})`;
    lab(g, w, h);
    [[y0 + H * .03, '진공', 1, '30만 km', 0], [y0 + H * .52, '물속', 1 / 1.33, '22만 5천 km', 1]].forEach(([y, n, k, t, i]) => {
      if (i) { pen.fade(g, a, y, D + (small ? 10 : 26), hh, '#b9dff7', '#8cc5ee'); for (let j = 0; j < 40; j++) { const X = a + 8 + (j * 61.8) % (D + (small ? -6 : 10)), Y = y + 8 + (j * 37.3) % (hh - 16), r = small ? 2 : 3.6; pen.dot(g, X, Y, r, 'rgba(255,255,255,.8)'); pen.dot(g, X - r * .9, Y + r * .8, r * .55, 'rgba(66,130,190,.5)'); pen.dot(g, X + r * .9, Y + r * .8, r * .55, 'rgba(66,130,190,.5)'); } g.strokeStyle = '#7fb0d6'; g.lineWidth = 2; g.strokeRect(a, y, D + (small ? 10 : 26), hh); }
      else pen.box(g, a, y, D + (small ? 10 : 26), hh, 4, '#f4f2fb');
      const X = a + D * u * k, yy = y + hh * .5; wave(g, a, X, yy, small ? 9 : 18, (small ? 22 : 44) * k, X, cl, small ? 2.4 : 4); if (u > .02) pen.dot(g, X, yy, small ? 4 : 7, cl);
      LT.lamp(g, a - (small ? 1 : 2), yy, 0, '#cfe9c8', small ? .55 : 1); pen.chip(g, n, a + (small ? 6 : 14), y + (small ? 12 : 22), px, {al: 'left', c: i ? FL : C.ink});
      if (u >= .98) pen.chip(g, small ? `1초에 ${t}` : `1초에 ${t}${i ? ', 0.75c' : ', c'}`, a + D * k, y + hh - (small ? 11 : 20), px, {al: 'right', c: i ? PULL : C.ink, W: w});
    });
    pen.line(g, [[a + D, y0 + H * .03], [a + D, y0 + H * .86]], '#8b97a2', 1.6, [5, 5]); if (u >= .98) pen.text(g, small ? '같은 시간에 0.75배만 가요' : '같은 시간 동안 물속의 빛은 0.75배만 가요', (a + x1) / 2, y0 + H * .955, px, {w: 600});
  };
  /* 1 × 1 네모에서 한 변이 1/n 인 네모를 떼어 낸 나머지가 실려 가는 몫 */
  const tile = (g, x, y, Q, n, small, k = 1, o = {}) => {
    const q = Q / n, px = small ? 13 : 16; card(g, x, y, Q, Q, '#fff', 4); g.fillStyle = 'rgba(31,127,76,.82)'; g.fillRect(x, y, Q, Q); g.fillStyle = '#e4e8ed'; g.fillRect(x, y + Q - q * k, q * k, q * k);
    g.save(); g.beginPath(); g.rect(x, y + Q - q * k, q * k, q * k); g.clip(); for (let i = -Q; i < Q; i += small ? 9 : 14) pen.line(g, [[x + i, y + Q], [x + i + Q, y]], '#cfd6dd', 1.2); g.restore();
    if (q * k > (small ? 40 : 80)) { pen.text(g, small ? '깎임' : '깎이는 몫', x + q * k / 2, y + Q - q * k / 2 - (small ? 8 : 13), px, {c: C.soft, halo: 4}); pen.text(g, trim(1 / n / n, 2), x + q * k / 2, y + Q - q * k / 2 + (small ? 8 : 13), small ? 14 : 20, {c: C.soft, w: 600, halo: 4}); }
    if (k > .9) { pen.text(g, trim(1 / n, 2), x + q / 2, y + Q + (small ? 9 : 16), px, {c: C.soft, halo: 0}); if (!o.bare) pen.text(g, trim(1 / n, 2), x - (small ? 15 : 24), y + Q - q / 2, px, {c: C.soft, halo: 0}); }
    const d = Q - q * k; if (d > (small ? 13 : 24)) pen.text(g, small ? trim(M.drag(n), 2) : `남는 몫 ${trim(M.drag(n), 2)}`, x + Q / 2, y + d / 2, small ? 14 : 18, {c: '#fff', halo: 0, w: 600});
  };
  /* 2-3. 더한 몫이 깎인다 */
  const cut = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, Q = min(H * .82, W * .4), qx = x0 + (small ? 30 : 48), qy = y0 + (H - Q) * .42, k = still ? 1 : ease(clamp((m.t % 6 - .6) / 1.8, 0, 1)), px = small ? 13 : 16;
    lab(g, w, h); tile(g, qx, qy, Q, 1.33, small, k);
    const bx = qx + Q + (small ? 22 : 64), bw = x1 - bx - (small ? 4 : 10), B = bw / 7.2, bh = small ? 20 : 38, v = M.gain(7, 1.33), c = 7 - v;
    [[.16, '물의 속력', 0, 7, FL, '7 m/s'], [.47, small ? '깎이는 몫' : '나누면서 깎이는 몫', v, 7, '#aab4bd', `7 × 0.57 = ${trim(c, 1)} m/s`], [.78, small ? '빛에 남는 몫' : '빛에 더해지고 남는 몫', 0, v, PULL, `${trim(v, 1)} m/s`]].forEach(([f, n, a, b, col, t], i) => {
      const y = y0 + H * f; if (i && k < .5) return; pen.text(g, n, bx, y - bh * .5 - (small ? 10 : 17), px, {al: 'left', halo: 0, w: 600, c: i === 1 ? C.soft : col}); pen.box(g, bx, y - bh / 2, B * 7, bh, 3, '#edf1f5');
      for (let j = 0; j < 7; j++) { const p = max(a, j), q = min(b, j + 1); if (q > p) pen.box(g, bx + p * B + 1, y - bh / 2, max(1, (q - p) * B - 2), bh, 2, col); } pen.text(g, small ? t.split(' = ').pop() : t, bx + B * 7, y - bh * .5 - (small ? 10 : 17), small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: i === 1 ? C.ink : col});
    });
  };
  /* 2-4. 피조의 장치 */
  const rig = (g, m, R, o) => {
    const {small, s} = m, {x, y, W, H} = R, px = small ? 13 : 16, n = nn(s), li = round(s.n), th = min(H * .22, small ? 26 : 58), xl = x + W * .24, xr = x + W * .8, ya = y + H * .24, yb = y + H * .72, mx = x + W * .93, sp = x + W * .13;
    /* 관 */
    pen.box(g, xr - (small ? 12 : 26), ya, small ? 12 : 26, yb - ya, 3, LIQ[li][1]); for (const yy of [ya, yb]) { pen.fade(g, xl, yy - th / 2, xr - xl, th, ...LIQ[li]); g.strokeStyle = '#8fa6bb'; g.lineWidth = small ? 1.6 : 2.6; g.strokeRect(xl, yy - th / 2, xr - xl, th); for (const X of [xl, xr]) pen.box(g, X - (small ? 2 : 4), yy - th * .62, small ? 4 : 8, th * 1.24, 2, '#a9bccd'); }
    const tw = still ? 30 : m.t * (s.w / 7) * (small ? 40 : 80); flow(g, xl + 3, ya - th / 2, xr - xl - 6, th, tw, 1); flow(g, xl + 3, yb - th / 2, xr - xl - 6, th, tw, -1);
    if (s.w > .2) { for (const [yy, d] of [[ya, 1], [yb, -1]]) { const cx = (xl + xr) / 2 - d * (small ? 16 : 34); pen.arrow(g, cx, yy - d * th * .28, cx + d * (small ? 32 : 68), yy - d * th * .28, '#1d5f9f', small ? 3 : 5); } }
    /* 물이 드나드는 곳 */
    for (const [yy, d] of [[ya, -1], [yb, 1]]) { const X = xl + (small ? 13 : 28); pen.box(g, X - (small ? 5 : 11), d < 0 ? yy - th / 2 - (small ? 9 : 20) : yy + th / 2, small ? 10 : 22, small ? 9 : 20, 2, LIQ[li][1]); pen.arrow(g, X, d < 0 ? yy - th / 2 - (small ? 17 : 36) : yy + th / 2 + (small ? 2 : 6), X, d < 0 ? yy - th / 2 - (small ? 2 : 6) : yy + th / 2 + (small ? 17 : 36), '#1d5f9f', small ? 2.4 : 4); }
    /* 빛의 길과 거울 */
    pen.line(g, [[sp, (ya + yb) / 2], [sp, ya], [mx, ya], [mx, yb], [sp, yb], [sp, (ya + yb) / 2]], `rgba(${GR},.28)`, small ? 3 : 5);
    for (const [X, Y, a] of [[mx, ya, 1], [mx, yb, -1], [sp, ya, -1], [sp, yb, 1]]) { const r = small ? 9 : 18; pen.line(g, [[X - r * .8, Y - a * r * .8], [X + r * .8, Y + a * r * .8]], '#6d7f91', small ? 4 : 7); }
    pen.box(g, sp - (small ? 13 : 26), (ya + yb) / 2 - (small ? 11 : 22), small ? 26 : 52, small ? 22 : 44, 5, '#4a5763'); pen.dot(g, sp, (ya + yb) / 2, small ? 5 : 11, '#d9f2d2');
    /* 두 빛: 한 바퀴의 길이를 1 로 잰다. 물을 따라간 빛이 조금 앞선다(크게 과장) */
    const P = [[sp, (ya + yb) / 2], [sp, ya], [mx, ya], [mx, yb], [sp, yb], [sp, (ya + yb) / 2]], len = P.slice(1).map((p, i) => abs(p[0] - P[i][0]) + abs(p[1] - P[i][1])), all = len.reduce((a, b) => a + b, 0), at = q => { let d = clamp(q, 0, 1) * all; for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const k = min(1, d / len[i]); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; } d -= len[i]; } return P[0]; };
    const lead = clamp(M.shift(s.w, n) * .16, 0, .09), u = still ? .42 : (m.t / 3.6) % 1.18, pa = at(u * (1 + lead)), pb = at(1 - u * (1 - lead)); for (const [p, c] of [[pa, VEL], [pb, SHOT]]) if (u < 1) { pen.dot(g, ...p, small ? 7 : 13, 'rgba(255,255,255,.9)'); pen.dot(g, ...p, small ? 5 : 9.5, c); }
    if (o.tag) { [[small ? '물을 따라가는 빛' : '물을 따라가는 빛: 위아래 모두 물과 같은 쪽', VEL, VEL], [small ? '물을 거스르는 빛' : '물을 거스르는 빛: 위아래 모두 물과 반대쪽', SHOT, SHOTT]].forEach(([n, c, tc], i) => { const q = small ? 11 : 14, X = small ? x + W * (i ? .53 : .06) : x + W * .3, Y = small ? y + H * .99 - 4 : y + H * (.93 + i * .075); pen.dot(g, X, Y, small ? 5 : 8, c); pen.text(g, n, X + q, Y, px, {al: 'left', c: tc, w: 600, halo: 4}); }); pen.span(g, xl, (ya + yb) / 2, xr - (small ? 16 : 34), (ya + yb) / 2, C.soft, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '1.49 m', (xl + xr) / 2 - (small ? 6 : 14), (ya + yb) / 2, px, {c: C.ink}); if (!small) { pen.text(g, '빛 가르는 곳', sp, (ya + yb) / 2 + 38, 14, {c: C.soft}); pen.text(g, '거울', mx + 6, (ya + yb) / 2, 14, {c: C.soft, al: 'left'}); } }
  };
  /* 줄무늬. sh 는 밀린 칸 수 */
  const strip = (g, x, y, W, H, sh, P, o = {}) => {
    g.save(); g.beginPath(); g.roundRect(x, y, W, H, 5); g.clip(); g.fillStyle = '#10200f'; g.fillRect(x, y, W, H); const cx = x + W / 2, d = 2;
    for (let X = x; X < x + W; X += d) { const I = cos(((X + d / 2 - cx) / P - sh) * PI) ** 2; g.fillStyle = `rgb(${round(mix(16, 118, I))},${round(mix(32, 226, I))},${round(mix(15, 106, I))})`; g.fillRect(X, y, d + 1, H); }
    g.restore(); pen.line(g, [[cx, y - 3], [cx, y + H + 3]], o.c || '#fff', 1.8);
  };
  /* 2-5. 네 무늬를 견준다 */
  const fringes = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, px = small ? 13 : 16, lx = x0 + (small ? 98 : 178), rx = x1 - (small ? 54 : 100), W = rx - lx, P = W / 3.1, rh = H / 4.25, k = still ? 1 : ease(clamp((m.t % 7 - .5) / 2, 0, 1)), cx = (lx + rx) / 2;
    lab(g, w, h);
    [['물이 멈출 때', 0, C.soft], ['통째로 실린다면', M.whole(7.059, 1.33), FL], ['속도 덧셈', M.shift(7.059, 1.33), PULL], ['피조가 잰 값', M.SEEN, SH]].forEach(([n, v, c], i) => {
      const y = y0 + H * .05 + i * rh, sh = v * k, bh = rh - (small ? 11 : 20); strip(g, lx, y, W, bh, sh, P); pen.text(g, n, lx - (small ? 6 : 14), y + bh / 2, px, {al: 'right', halo: 0, w: 600, c: i === 0 ? C.ink : c});
      if (sh * P > 4) pen.arrow(g, cx, y + bh / 2, cx + sh * P, y + bh / 2, '#fff', small ? 3 : 5); pen.text(g, v ? `${num(v, 2)}칸` : '0', rx + (small ? 6 : 12), y + bh / 2, small ? 13.5 : 18, {al: 'left', halo: 0, w: 600, c: i === 0 ? C.ink : c});
    });
    pen.text(g, small ? '흰 줄: 물이 멈췄을 때의 자리' : '흰 줄은 물이 멈췄을 때 밝은 줄이 있던 자리예요. 물의 속력 7.06 m/s', cx, y1 - (small ? 4 : 6), small ? 13 : 14, {c: C.soft, halo: 0});
  };
  const free2 = (g, w, h, m, o) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, hs = H * (small ? .2 : .2), px = small ? 13 : 16, tw = o.tile ? min(W * .26, H * .5) : 0;
    lab(g, w, h); rig(g, m, {x: x0, y: y0, W: W - (tw ? tw + (small ? 8 : 34) : 0), H: H * .68}, {});
    if (tw) { tile(g, x1 - tw, y0 + H * .1, tw, nn(s), small || tw < 150, 1, {bare: 1}); if (!small) pen.text(g, `${NM[round(s.n)]}에 실려 가는 몫`, x1 - tw / 2, y0 + H * .1 - 14, 14, {c: PULL, w: 600, halo: 0}); }
    const sy = y0 + H * .77, sx = x0 + (small ? 4 : 10), sw = W - (small ? 8 : 20), P = sw / 5, v = o.q ? 0 : M.shift(s.w, nn(s)); strip(g, sx, sy, sw, hs, v, P); const cx = sx + sw / 2;
    if (o.goal) { const X = cx + o.goal * P; pen.line(g, [[X, sy - 5], [X, sy + hs + 5]], '#ff8f7a', small ? 2.4 : 3.6); pen.chip(g, `목표 ${num(o.goal, 2)}칸`, X + (small ? 6 : 10), sy - (small ? 12 : 18), px, {al: 'left', c: C.red, W: w}); }
    if (v * P > 4) pen.arrow(g, cx, sy + hs / 2, cx + v * P, sy + hs / 2, '#fff', small ? 3 : 5);
    pen.chip(g, o.q ? '무늬는 물을 흘린 뒤에' : `밀린 정도 ${num(v, 2)}칸`, sx, sy - (small ? 12 : 18), px, {al: 'left', c: SH, W: w});
  };
  /* 문제: 앞으로 미는 유리 막대 */
  const rod = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, y = y0 + H * .47, px = small ? 13.5 : 18, th = small ? 40 : 84, u = still ? .5 : (m.t % 4) / 4, a = x0 + W * (.12 + .14 * u), L = W * .56;
    lab(g, w, h); pen.box(g, x0, y + th * .5 + (small ? 8 : 16), W, small ? 7 : 13, 3, '#b9c4cf'); for (const q of [.12, .5, .88]) { const X = a + L * q; pen.dot(g, X, y + th * .5 + (small ? 3 : 6), small ? 5 : 10, '#5c6b7a'); }
    pen.fade(g, a, y - th / 2, L, th, 'rgba(206,232,240,.95)', 'rgba(158,204,220,.95)'); g.strokeStyle = '#7fa9ba'; g.lineWidth = 2; g.strokeRect(a, y - th / 2, L, th); pen.line(g, [[a + 6, y - th * .32], [a + L - 6, y - th * .32]], 'rgba(255,255,255,.9)', small ? 3 : 6);
    LT.lamp(g, x0 + (small ? 16 : 34), y, 0, '#cfe9c8', small ? .55 : 1); const lx = mix(x0 + W * .1, x1, still ? .5 : (m.t * .9) % 1); pen.line(g, [[x0 + W * .06, y], [lx, y]], `rgba(${GR},.35)`, small ? 3 : 5); LT.packet(g, lx, y, 0, 2.36, still ? 0 : m.t, small);
    pen.arrow(g, a + L + (small ? 5 : 12), y - th * .3, a + L + (small ? 40 : 90), y - th * .3, FL, small ? 4 : 7); pen.chip(g, '유리 막대 10 m/s', a + L / 2, y - th / 2 - (small ? 15 : 28), px, {c: FL, W: w}); pen.text(g, '굴절률 1.5', a + L / 2, y + th * .3, small ? 13 : 16, {c: '#3f6a7a', w: 600});
    if (ans) pen.chip(g, small ? '10 × (1 − 1/2.25) = 5.6 m/s' : '10 × (1 − 1 ÷ 1.5²) = 10 × 0.556 = 5.6 m/s', (x0 + x1) / 2, y0 + H * .88, small ? 14 : 20, {c: PULL, W: w});
  };

  const fiz = {
    k: '물속의 빛', nick: '물속의 빛',
    s: {w: 7, n: 1}, b: {w: 7, n: 1}, act: 'w', cols: '1.1fr 1.05fr 1.05fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: s => `${NM[round(s.n)]}의 속력`, u: 'm/s', min: 0, max: 12, step: 1, x0: 0, c: FL},
      n: {i: 1, at: [0, 1], n: '흐르는 물질', opts: NM, c: AMB},
      f: {at: [1, 1], n: '실려 가는 몫', d: 2, fmt: x => (x < .005 ? '거의 0' : trim(x, 2)), c: AMB, f: s => M.drag(nn(s)), lo: () => 0, hi: () => 1, tag: () => '', plain: 1, e: s => `1 − 1 ÷ ${tint(AMB, trim(nn(s), 4))}²`},
      v: {at: [2, .5], n: '빛이 더 빨라진 정도', u: 'm/s', d: 1, fmt: x => (x > 0 && x < .05 ? num(x, 3) : trim(x, 1)), c: PULL, f: s => M.gain(s.w, nn(s)), lo: () => 0, e: s => `${tint(FL, num(s.w) + ' m/s')} × ${tint(AMB, trim(M.drag(nn(s)), M.drag(nn(s)) < .01 ? 4 : 2))}`},
      s: {at: [3, .5], n: '무늬가 밀린 정도', u: '칸', d: 2, fmt: x => (x > 0 && x < .005 ? '거의 0' : num(x, 2)), un: s => (M.shift(s.w, nn(s)) > 0 && M.shift(s.w, nn(s)) < .005 ? '' : '칸'), c: SH, f: s => M.shift(s.w, nn(s)), lo: () => 0, e: s => { const t = M.delay(s.w, nn(s)) * 1e16; return `늦은 시간 ${t > 0 && t < .05 ? '거의 0' : trim(t, 1)} ÷ 진동 한 번 17.5`; }},
    },
    l: [['w', 'v', '물이 끌고 가요'], ['n', 'f'], ['f', 'v'], ['v', 's', '물을 거스른 빛이 늦어요']],
    steps: [
      {
        k: '예상', h: '흐르는 물속의 빛은<br>물에 실려 빨라질까요?', p: '물이 7 m/s로 흐르면 물 위의 오리는 7 m/s로 통째로 실려 가요. 물과 같은 쪽으로 가는 빛은 얼마나 더 빨라질까요?',
        s: {w: 7, n: 1}, show: [], fix: 1, ui: {river: 1}, ask: ['오리처럼 7 m/s만큼', '7 m/s보다 적게', '전혀 안 빨라진다'],
        a: {h: '약 3 m/s만<br>더 빨라져요', show: ['v'], ui: {river: 1, ans: 1}, p: ['그냥 더하면 그래요. 옛날 물리학자들도 이 값이 왜 7이 아닌지 오래 고민했어요. 속도 덧셈으로 풀려요.', '맞아요. 7 가운데 3만 더해져요. 옛날 물리학자들은 까닭을 몰라 오래 고민했는데, 속도 덧셈으로 풀려요.', '진공의 빛이라면 그래요. 그런데 물속의 빛은 c보다 느려서 조금은 더해질 자리가 있어요.']},
        go: '왜 3만 더해질까요?',
      },
      {
        k: '물속 속력', h: '물속에서 빛은<br>0.75c로 느려져요', p: '진공에서 1초에 30만 km를 가는 빛이 물속에서는 22만 5천 km를 가요. 물에서 재면 0.75c인 셈이에요. 물의 굴절률 1.33은 1 ÷ 0.75예요.',
        s: {w: 7, n: 1}, show: [], lit: ['n'], fix: 1, ui: {med: 1},
      },
      {
        k: '깎이는 몫', h: '7을 더하지만<br>나누면서 4가 깎여요', p: '물을 우주선, 빛을 0.75c로 쏜 공으로 보면 돼요. 1 + 0.75 × 7/c로 나누면 0.75c가 조금 작아지는데, 그 양이 7의 0.75 × 0.75배예요. 그래서 7 가운데 0.43배만 남아요.',
        s: {w: 7, n: 1}, show: ['f', 'v'], lit: ['w', 'n', 'f', 'v'], fix: 1, ui: {cut: 1},
      },
      {
        k: '재는 법', h: '한 빛은 물을 따라,<br>한 빛은 물을 거슬러요', p: '1851년에 피조가 만든 장치예요. 갈라진 두 빛이 관 두 개를 서로 반대로 돌아 나와요. 물을 따라간 빛이 먼저 와요. 차이는 3.6×10⁻¹⁶초뿐이라 화면에서는 크게 과장했어요.',
        s: {w: 7, n: 1}, show: ['f', 'v'], lit: ['w', 'v'], fix: 1, ui: {rig: 1},
      },
      {
        k: '무늬', h: '두 빛이 겹친 줄무늬가<br>0.2칸쯤 밀려요', p: '빛이 한 번 진동하는 만큼 늦으면 무늬가 한 칸 밀려요. 통째로 실린다면 0.47칸, 속도 덧셈으로는 0.20칸이에요. 피조가 잰 값은 평균 0.23칸으로 속도 덧셈 쪽이었어요.',
        s: {w: 7, n: 1}, fix: 1, ui: {fr: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.w < .5 ? '멈춘 물에서는<br>무늬가 밀리지 않아요' : round(s.n) === 0 ? '공기는 흘러도<br>빛을 거의 끌지 못해요' : `${num(s.w)} m/s 가운데 ${trim(M.gain(s.w, nn(s)), 1)} m/s만<br>빛에 더해져요`), p: '굴절률이 클수록 속의 빛이 느려서 더 많이 실려 가요. 초록 넓이가 실려 가는 몫이에요. 두 빛이 벌어진 정도는 과장했어요. <b>실려 가는 몫 = 1 − 1/n²</b>',
        s: {w: 10, n: 1}, b: {w: 7, n: 1}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10 m/s로 미는 유리 막대,<br>속의 빛은 얼마나 빨라질까요?', p: '이번에는 물 대신 유리 막대를 통째로 밀어요. 유리의 굴절률은 1.5예요.',
            s: {w: 10, n: 1}, b: {w: 10, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {rod: 1}, after: {ans: 1}, ask: ['10 m/s', '5.6 m/s', '4.4 m/s'], ok: 1,
            yes: '맞았어요. 5.6 m/s예요', yp: '1 ÷ 1.5² = 1 ÷ 2.25 = 0.444가 깎여요. 남는 몫은 0.556이니 10 × 0.556 = 5.6 m/s예요.',
            why: ['막대의 속력이 통째로 더해진다고 본 값이에요.', '', '깎이는 몫을 답으로 골랐어요. 빛에 더해지는 것은 깎고 남은 몫이에요.'],
          },
          {
            h: '무늬가 0.29칸 밀리도록<br>물을 흘려보내세요', p: '7 m/s일 때 0.20칸 밀렸어요. 관과 빛은 그대로예요.',
            s: {w: 3, n: 1}, b: {w: 3, n: 1}, show: [], fix: ['n'], ui: {free: 1, goal: 1, wait: 1}, btn: '물 흘리기', throw: () => 1.4, after: {goal: 0, wait: 0},
            ok: m => m.s.w === 10, yes: '맞았어요. 10 m/s예요', yp: '밀린 정도는 물의 속력에 비례해요. 0.203 ÷ 7 = 0.029이니 1 m/s마다 0.029칸이에요. 0.29 ÷ 0.029 = 10이에요.',
            no: ({s}) => `${num(M.shift(s.w, 1.33), 2)}칸 밀렸어요. ${s.w < 10 ? '더 빠르게 흘려야 해요.' : '조금 천천히 흘려야 해요.'}`,
          },
          {
            h: '물 대신 공기를 빠르게<br>흘려보내면 어떻게 될까요?', p: '피조는 공기로도 해 보았어요. 공기 속의 빛은 거의 c로 가요(굴절률 1.0003).',
            s: {w: 7, n: 0}, b: {w: 7, n: 0}, show: [], fix: 1, ui: {free: 1, q: 1}, after: {q: 0}, ask: ['가벼워서 물보다 많이 밀린다', '물과 똑같이 밀린다', '거의 밀리지 않는다'], ok: 2,
            yes: '맞았어요. 거의 밀리지 않아요', yp: '실려 가는 몫이 1 − 1 ÷ 1.0003² = 0.0006뿐이에요. 이미 c로 가는 빛에는 무엇을 더해도 그대로 c라는 것과 같은 이야기예요.',
            why: ['무거운지 가벼운지는 상관없어요. 속에서 빛이 얼마나 느려지는지가 중요해요.', '공기 속의 빛은 물속의 빛보다 훨씬 빨라요. 더해질 자리가 남아 있을까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.river) river(g, w, h, m, ui.ans); else if (ui.med) medium(g, w, h, m); else if (ui.cut) cut(g, w, h, m); else if (ui.fr) fringes(g, w, h, m); else if (ui.rod) rod(g, w, h, m, ui.ans);
      else if (ui.rig) { const {x0, x1, y0, y1} = area(m); lab(g, w, h); rig(g, m, {x: x0, y: y0, W: x1 - x0, H: (y1 - y0) * .95}, {tag: 1}); }
      else free2(g, w, h, m, {tile: !ui.goal && !ui.wait && !ui.q, goal: ui.goal !== undefined && .29, q: ui.q || ui.wait});
      veil(g, A.x0, h, '250,251,254');
    },
  };
  Flow.add('G4-03', {parts: [fly, fiz]});
})();
