/* X51-01 상대론적 도플러 효과: ① 다가오며 깜박이는 우주선 ② 옆으로 지나는 우주선과 은하의 붉은 이동.
   장면의 길이 단위는 「빛이 1초에 가는 거리」이고 화면에서는 빛이 1초에 u 픽셀을 간다. 계산은 X51-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.X51_01;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, exp, hypot, sqrt} = Math;
  const VEL = C.blue, CLK = C.plum, NEAR = C.orange, NEART = C.orangeT, GOT = C.green, LAMP = '#ffd45a', LAMPT = '#9a6a00', RAD = PI / 180, GREY = '#6d7b88';
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1); return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k)); };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eef1fb', '#fbf7f2');
  const veil = (g, x0, h) => { if (!x0) return; const s = g.createLinearGradient(x0 - 60, 0, x0, 0); s.addColorStop(0, 'rgba(244,245,251,1)'); s.addColorStop(1, 'rgba(244,245,251,0)'); g.fillStyle = s; g.fillRect(x0 - 60, 0, 60, h); g.fillStyle = 'rgb(244,245,251)'; g.fillRect(0, 0, x0 - 59, h); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, '#fff'); g.restore(); };
  const frame = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 8), x1: w - (small ? 6 : 18), top: A.y0 + (small ? 2 : 12), bot: h - (small ? 6 : 18), px: small ? 13 : 16}; };
  /* 밤하늘 창. 안쪽만 그리게 자르고 f 를 부른다. gy 를 주면 그 아래는 땅 */
  const night = (g, x, y, w, h, small, f, gy) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? 10 : 16); g.clip();
    pen.fade(g, x, y, w, h, '#1d2547', '#35406f', '#5a5f8f');
    for (let i = 0; i < (small ? 26 : 52); i++) pen.dot(g, x + (i * 137.5 + 31) % w, y + (i * 61.7 + 17) % (h * .9), i % 6 ? .9 : 1.6, `rgba(255,255,255,${i % 3 ? .45 : .8})`);
    if (gy) { pen.fade(g, x, gy, w, y + h - gy, '#4b4a68', '#3b3a55'); pen.line(g, [[x, gy], [x + w, gy]], '#7c7ba0', 1.4); }
    f(); g.restore();
  };
  const person = (g, x, y, s, q = -1, c = '#e08a55') => {
    const L = (a, b, k, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], k, wd * s);
    L([-.08, .03], [-.04, .38], '#2c3550', .12); L([.08, .03], [.04, .38], '#2c3550', .12);
    pen.box(g, x - .14 * s, y - .7 * s, .28 * s, .38 * s, .08 * s, c);
    L([.08 * q, .62], [.3 * q, .72], c, .09); pen.dot(g, x + .31 * q * s, y - .73 * s, .05 * s, '#f1c7a1');
    pen.dot(g, x, y - .84 * s, .12 * s, '#f1c7a1'); g.beginPath(); g.arc(x, y - .86 * s, .125 * s, PI, 0); g.fillStyle = '#3b2a22'; g.fill();
  };
  /* 망원경: (x, y) 는 빛이 들어오는 앞쪽, a 는 바라보는 방향, k 는 빛을 받은 밝기 */
  const scope = (g, x, y, gy, s, k, a = PI, who = 1) => {
    const ux = -cos(a), uy = -sin(a), L = s * .62, mx = x + ux * L * .62, my = y + uy * L * .62;
    for (const q of [-.24, 0, .24]) pen.line(g, [[mx, my], [mx + q * s, gy]], '#8d93ad', max(1.6, s * .035));
    if (k > .02) { const r = g.createRadialGradient(x, y, 0, x, y, s * .42); r.addColorStop(0, `rgba(255,214,96,${.95 * k})`); r.addColorStop(1, 'rgba(255,214,96,0)'); pen.dot(g, x, y, s * .42, r); }
    pen.line(g, [[x + ux * 3, y + uy * 3], [x + ux * L, y + uy * L]], '#dfe5f1', s * .2); pen.line(g, [[x + ux * 2, y + uy * 2], [x + ux * s * .1, y + uy * s * .1]], '#ee935a', s * .25);
    pen.line(g, [[x + ux * L, y + uy * L], [x + ux * L * 1.16, y + uy * L * 1.16]], '#aab4c9', s * .11);
    if (who) person(g, x + ux * L + s * .5, gy, s * 1.04);
  };
  /* 우주선: (x, y) 는 등의 자리, 몸은 그 아래. d 1 이면 오른쪽으로 간다, k 는 등의 밝기 */
  const ship = (g, x, y, L, d, k, t, fire = 1, lamp = '255,212,90') => {
    g.save(); g.translate(x, y); g.scale(d, 1);
    const P = (u, v) => [u * L, (v + .27) * L], f = still ? 1 : 1 + .14 * sin(t * 23);
    if (fire) { pen.area(g, [P(-.46, -.07), P(-.46 - .22 * f, 0), P(-.46, .07)], '#f59a3a'); pen.area(g, [P(-.46, -.035), P(-.46 - .12 * f, 0), P(-.46, .035)], '#ffe6a0'); }
    pen.area(g, [P(-.36, -.08), P(-.52, -.2), P(-.3, -.2), P(-.12, -.1)], '#c65a45'); pen.area(g, [P(-.36, .08), P(-.52, .2), P(-.3, .2), P(-.12, .1)], '#a84838');
    g.beginPath(); g.moveTo(...P(-.47, -.09)); g.quadraticCurveTo(...P(-.1, -.17), ...P(.2, -.11)); g.quadraticCurveTo(...P(.42, -.07), ...P(.52, .02)); g.quadraticCurveTo(...P(.4, .1), ...P(.2, .12)); g.quadraticCurveTo(...P(-.1, .17), ...P(-.47, .09)); g.closePath();
    const s = g.createLinearGradient(0, L * .1, 0, L * .42); s.addColorStop(0, '#fff'); s.addColorStop(.6, '#dfe5f0'); s.addColorStop(1, '#a9b4c8'); g.fillStyle = s; g.fill();
    pen.area(g, [P(.2, -.085), P(.34, -.05), P(.4, 0), P(.22, 0)], '#7fb0e6'); for (const q of [-.28, -.13, .02]) { pen.dot(g, ...P(q, -.01), L * .042, '#8fa0bb'); pen.dot(g, ...P(q, -.01), L * .03, '#bfe0fb'); }
    pen.line(g, [[0, 0], [0, L * .15]], '#c8d0de', max(1.4, L * .022));
    if (k > .02) { const r = g.createRadialGradient(0, 0, 0, 0, 0, L * .3); r.addColorStop(0, `rgba(${lamp},${.95 * k})`); r.addColorStop(1, `rgba(${lamp},0)`); pen.dot(g, 0, 0, L * .3, r); }
    pen.dot(g, 0, 0, max(2.4, L * .045), k > .3 ? '#fffbe6' : `rgb(${lamp})`); g.restore();
  };
  /* 깜박임 하나: 낸 자리 (x, y) 에서 반지름 r 만큼 나아간 둥근 빛의 앞 토막 */
  const pulse = (g, x, y, r, hh, al, a0 = 0) => {
    if (r < 2) return; const a = min(1.1, hh / r);
    for (const [wd, c] of [[9, `rgba(255,212,90,${.22 * al})`], [3.4, `rgba(255,226,140,${.95 * al})`]]) { g.beginPath(); g.arc(x, y, r, a0 - a, a0 + a); g.strokeStyle = c; g.lineWidth = wd; g.lineCap = 'round'; g.stroke(); }
  };
  const flash = (d, w = .22) => (d < 0 ? 0 : exp(-d / w));
  const clock = (g, x, y, r, turn, c, face = '#fff') => {
    pen.dot(g, x, y, r, c); pen.dot(g, x, y, r * .86, face);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI - PI / 2; pen.line(g, [[x + cos(a) * r * .66, y + sin(a) * r * .66], [x + cos(a) * r * .8, y + sin(a) * r * .8]], '#7c8796', max(1.2, r * .05)); }
    if (turn > 0) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .6, -PI / 2, -PI / 2 + min(turn, 1) * 2 * PI); g.closePath(); g.save(); g.globalAlpha = .2; g.fillStyle = c; g.fill(); g.restore(); }
    const a = turn * 2 * PI - PI / 2; pen.line(g, [[x, y], [x + cos(a) * r * .7, y + sin(a) * r * .7]], c, max(1.8, r * .08)); pen.dot(g, x, y, r * .09, c);
  };

  /* ── ① 다가오는 빛 ── */
  const B = s => (s.dir ? -1 : 1) * s.v / 100, sec = x => `${trim(x, 2)}초`, pc = v => (abs(v) < .5 ? '멈춤' : `빛의 ${trim(v, 1)}%`);
  const nmName = l => (l > 760 ? '적외선' : l < 395 ? '자외선' : light.name(M.eV(l)));
  /* 달리는 우주선과 망원경. o.q 답을 가린다(빛을 그리지 않는다), o.strip 아래에 낸 때와 받은 때를 적는 종이띠 */
  const run = (g, w, h, m, o) => {
    const {s, small} = m, F = frame(m), {x0, x1, top, bot, px} = F, b = B(s), v = abs(b), d = b < 0 ? -1 : 1, P = M.gamma(v), rc = M.gap(b);
    const sh = o.strip ? (small ? 66 : 108) : 0, H = bot - top - sh - (sh ? (small ? 6 : 12) : 0), yb = top + H * .84, sy = top + H * (small ? .44 : .46), sc = (yb - sy) / .74, xr = x1 - sc * (small ? 1.25 : 1.35);
    const L = small ? 62 : 118, u = (xr - x0 - L * .5) / 3.5, far = 3.4, near = .95;
    const dur = v < .01 ? 1e9 : min(9, (far - near) / v), tt = still ? dur > 99 ? .6 : dur * .62 : m.t, t = tt % dur, first = tt < dur, al = dur > 99 || still ? 1 : min(first ? 1 : clamp(t / .35, 0, 1), clamp((dur - t) / .35, 0, 1));
    const sx = q => (d > 0 ? -far : v < .01 ? -2.6 : -near) + b * q, lit = t - floor(t / P) * P;
    let got = 9;
    night(g, x0, top, x1 - x0, H, small, () => {
      g.save(); g.beginPath(); g.rect(x0, top, xr - x0 + 2, H); g.clip();
      for (let n = floor(-4.6 / P); n * P <= t; n++) { const xe = sx(n * P), r = t - n * P, ar = -xe - r; if (ar <= 0) { got = min(got, -ar); continue; } if (!o.q && xe < -.05) pulse(g, xr + xe * u, sy, r * u, H * .2, al); }
      g.restore();
      g.save(); g.globalAlpha = al; ship(g, xr + sx(t) * u, sy, L, d, flash(lit), m.t, v > .01); g.restore();
      const fast = 1 / rc > 2.6; scope(g, xr, sy, yb, sc, o.q ? 0 : fast ? .6 : flash(got, .18));
      if (o.q) pen.text(g, '?', xr - sc * .1, sy - sc * .62, small ? 26 : 40, {halo: 0, w: 600, c: LAMP});
      else if (!o.bare) { const Y = top + H - (small ? 10 : 20), X = x0 + (small ? 12 : 24); pen.span(g, X, Y, X + u, Y, '#cfd6f2', 2, 4); pen.text(g, small ? '빛이 1초에 가는 거리' : '빛이 1초에 가는 거리 (30만 km)', X + u + 10, Y, small ? 13 : 14, {al: 'left', halo: 0, c: '#e3e7fa'}); }
      if (v > .01) { const X = clamp(xr + sx(t) * u, x0 + L * .7, xr - L * .5), Y = sy + L * .58, D = v * (small ? 54 : 104); g.save(); g.globalAlpha = al; if (Y < top + H - (small ? 22 : 40)) pen.arrow(g, X - d * D / 2, Y, X + d * D / 2, Y, '#8fb8ff', small ? 3 : 5); g.restore(); }
      pen.chip(g, pc(s.v), x0 + (small ? 8 : 16), top + (small ? 17 : 28), px, {al: 'left', c: VEL});
      if (o.col) { const l = 589 / M.ratio(b); pen.chip(g, `${small ? '' : '노란 등 589 nm → '}${num(l)} nm ${nmName(l)}`, x1 - (small ? 8 : 16), top + (small ? 17 : 28), px, {al: 'right', c: light.dark(clamp(M.eV(l), 1.62, 3.1))}); }
    }, yb);
    if (!sh) return;
    const y = bot - sh; card(g, x0, y, x1 - x0, sh);
    const a = x0 + (small ? 62 : 104), z = x1 - (small ? 84 : 190), us = (z - a) / (small ? 5 : 7);
    [[o.own ? '낸 빛' : '낸 빛', P, k => k * P, NEART, o.own ? (small ? '제 시계 1초' : '우주선 시계로 1초마다') : `${sec(P)}마다`], ['받은 빛', rc, k => k * P - sx(k * P), GOT, `${sec(rc)}마다`]].forEach(([n, , f, c, e], i) => {
      const Y = y + sh * (i ? .73 : .27);
      pen.text(g, n, x0 + (small ? 10 : 20), Y, px, {al: 'left', halo: 0, w: 600, c}); pen.box(g, a, Y - (small ? 10 : 15), z - a, small ? 20 : 30, 4, i ? '#eaf5ec' : '#fdf0e4');
      g.save(); g.globalAlpha = al; for (let k = -16; k < 30; k++) { const q = f(k), X = z - (t - q) * us; if (q <= t && X > a + 2) pen.box(g, X - (small ? 1.6 : 2.5), Y - (small ? 9 : 13), small ? 3.2 : 5, small ? 18 : 26, 2, c); } g.restore();
      pen.text(g, e, z + (small ? 7 : 14), Y, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c});
    });
  };
  /* 한 번 깜박이고 다음 깜박임까지: 빛 1, 우주선 0.6, 남은 간격 0.4 */
  const chase = (g, w, h, m) => {
    const {s, small} = m, {x0, x1, top, bot, px} = frame(m), b = s.v / 100, bh = small ? 92 : 168, H = bot - top - bh - (small ? 6 : 12), L = small ? 62 : 124, xa = x0 + L * .62, u = x1 - xa - (small ? 28 : 70), sy = top + H * .42, k = still ? 1 : key(m.t, [[0, 0], [.4, 0], [3.2, 1], [6.6, 1], [7, 1]]), lin = still ? 1 : clamp((m.t % 7 - .4) / 2.6, 0, 1), t = m.t % 7;
    night(g, x0, top, x1 - x0, H, small, () => {
      g.save(); g.globalAlpha = .28; if (lin > .15) ship(g, xa, sy, L, 1, 0, m.t, 0); g.restore();
      pulse(g, xa, sy, lin * u, H * .26, 1);
      ship(g, xa + b * u * lin, sy, L, 1, still ? .8 : lin >= 1 ? max(.35, flash(t - 3)) : flash(t - .4 + .1), m.t);
      if (lin >= 1) pulse(g, xa + b * u, sy, small ? 9 : 16, H * .2, .9);
      pen.chip(g, '첫 번째 빛', xa + u * lin, top + H - (small ? 14 : 26), px, {c: LAMPT, W: x1});
    });
    const y = bot - bh; card(g, x0, y, x1 - x0, bh);
    [['빛이 간 거리 1', 0, lin, '#f2c443', LAMPT], [`우주선이 따라간 거리 ${trim(b, 2)}`, 0, b * lin, '#f0a05c', NEART], [`다음 빛까지 남은 간격 ${trim(1 - b, 2)}`, b, lin >= 1 ? 1 : 0, '#58a46c', GOT]].forEach(([n, p, q, c, ct], i) => {
      const r = bh / 3, Y = y + r * i + r * .5, hh = small ? 24 : 34; pen.box(g, xa, Y - hh / 2, u, hh, 4, '#f1f3f8');
      if (q > p) pen.box(g, xa + p * u, Y - hh / 2, (q - p) * u, hh, 4, c);
      if (i < 2 || lin >= 1) { const inside = i < 2; pen.text(g, n, inside ? xa + 8 : xa + p * u - 8, Y, px, {al: inside ? 'left' : 'right', halo: 0, w: 600, c: inside ? '#4b3104' : ct}); }
      if (i === 2 && lin >= 1 && lin < 2) pen.line(g, [[xa + b * u, y + 6], [xa + b * u, y + bh - 6]], 'rgba(60,70,90,.45)', 1.4, [4, 4]);
    });
    void k;
  };
  /* 우주선의 시계가 4초 가는 동안 땅에서는 5초 */
  const clocks = (g, w, h, m) => {
    const {s, small} = m, {x0, x1, top, bot, px} = frame(m), b = s.v / 100, P = M.gamma(b), bh = small ? 62 : 110, H = bot - top - bh - (small ? 6 : 12), T = 7.6, t = still ? 5 : min(5, m.t % T), W = x1 - x0, own = t / P, r = min(H * .27, small ? 40 : 84), cy = top + H * .5;
    night(g, x0, top, W, H, small, () => {
      const L = small ? 74 : 150, lit = own >= 1 - 1e-9 ? flash((own + 1e-9) % 1 * P, .3) : 0, ax = x0 + W * .27, bx = x0 + W * .72, bob = still ? 0 : sin(m.t * 1.3) * 3;
      for (let i = 0; i < 7; i++) { const q = still ? 0 : m.t * 190, X = x0 + W - ((i * 97 + q) % (W * .56)) - W * .46, Y = top + H * (.12 + .13 * i); pen.line(g, [[X, Y], [X + (small ? 18 : 40), Y]], 'rgba(200,212,255,.28)', 1.5); }
      ship(g, x0 + W * (small ? .17 : .15), cy - L * .3 + bob, L, 1, lit, m.t); clock(g, ax + L * (small ? .62 : .52), cy, r, own / 5, CLK);
      clock(g, bx + (small ? 10 : 0), cy, r, t / 5, GOT); person(g, bx + r + (small ? 30 : 62), top + H * .9, H * .5, -1);
      pen.text(g, `${num(own, 1)}초`, ax + L * (small ? .62 : .52), cy + r + (small ? 14 : 26), small ? 15 : 22, {halo: 0, w: 600, c: '#f0dcff'}); pen.text(g, `${num(t, 1)}초`, bx + (small ? 10 : 0), cy + r + (small ? 14 : 26), small ? 15 : 22, {halo: 0, w: 600, c: '#d6f5de'});
      pen.chip(g, '우주선의 시계', ax + L * (small ? .62 : .52), cy - r - (small ? 15 : 28), px, {c: CLK}); pen.chip(g, '땅의 시계', bx + (small ? 10 : 0), cy - r - (small ? 15 : 28), px, {c: GOT});
    });
    const y = bot - bh, a = x0 + (small ? 18 : 40), U = (x1 - a - (small ? 26 : 50)) / 5, Y = y + bh * .4; card(g, x0, y, W, bh);
    pen.box(g, a, Y - (small ? 9 : 14), U * 5, small ? 18 : 28, 4, '#eef1f8'); pen.box(g, a, Y - (small ? 9 : 14), U * t, small ? 18 : 28, 4, '#d5ead9');
    for (let i = 0; i <= 5; i++) { pen.line(g, [[a + i * U, Y + (small ? 9 : 14)], [a + i * U, Y + (small ? 14 : 21)]], GREY, 1.4); pen.text(g, i === 5 ? '5초' : `${i}`, a + i * U, Y + (small ? 24 : 36), small ? 13 : 15, {halo: 0, c: GREY}); }
    for (let n = 0; n * P <= t + 1e-9; n++) pen.box(g, a + n * P * U - (small ? 2 : 3), Y - (small ? 14 : 21), small ? 4 : 6, small ? 23 : 35, 2, CLK);
    if (!small && t > P) { pen.span(g, a + 4, Y, a + P * U - 4, Y, CLK, 2, 5); pen.chip(g, `땅에서 재면 ${sec(P)}`, a + P * U / 2, Y, 14, {c: CLK}); }
  };
  /* 시공간 그림: 가로 거리, 세로 시간. 빛은 45° */
  const spacetime = (g, w, h, m) => {
    const {s, small} = m, {x0, x1, top, bot, px} = frame(m), b = .6, H = bot - top, u = (H - (small ? 20 : 34)) / 8.5, W = x1 - x0, X0 = x0 + W * (small ? .46 : .45), t0 = -4.15, Y = t => bot - (small ? 10 : 17) - (t - t0) * u, X = q => X0 + q * u, T = 11, now = still ? 4.3 : min(4.3, t0 + (m.t % T) * 1.05 + .9);
    card(g, x0, top, W, H, small ? 10 : 16); g.save(); g.beginPath(); g.roundRect(x0, top, W, H, 12); g.clip();
    for (let i = -4; i <= 4; i++) pen.line(g, [[X(-4.4), Y(i)], [X(3.4), Y(i)]], '#edf0f6', 1);
    pen.arrow(g, X(-3.9), Y(-4), X(-3.9), Y(4.2), GREY, small ? 1.6 : 2.4); pen.text(g, '시간', X(-3.9) - 6, Y(3.6), px, {al: 'right', c: GREY, w: 600}); 
    pen.arrow(g, X(-3.9), Y(-4), X(2.9), Y(-4), GREY, small ? 1.6 : 2.4); pen.text(g, '거리', X(3) + 4, Y(-4) - (small ? 3 : 4), px, {al: 'left', c: GREY, w: 600});
    pen.line(g, [[X0, Y(t0 + .15)], [X0, Y(now)]], GOT, small ? 3 : 5); pen.line(g, [[X(b * t0), Y(t0)], [X(b * now), Y(now)]], '#e39a66', small ? 2.4 : 4);
    for (let n = -3; n <= 2; n++) {
      const e = M.blink(n, b); if (e.t > now) continue;
      const q = min(now, e.at), xx = e.x < 0 ? e.x + (q - e.t) : e.x - (q - e.t);
      pen.line(g, [[X(e.x), Y(e.t)], [X(xx), Y(q)]], '#e0a81c', small ? 2 : 3); pen.dot(g, X(e.x), Y(e.t), small ? 3.6 : 6, NEAR);
      if (e.at <= now) { pen.dot(g, X0, Y(e.at), small ? 4 : 7, '#fff'); pen.dot(g, X0, Y(e.at), small ? 3 : 5.2, GOT); }
    }
    pen.line(g, [[X(-3.7), Y(now)], [X(2.9), Y(now)]], 'rgba(70,90,160,.35)', 1.4, [5, 5]);
    ship(g, X(b * now), Y(now) - (small ? 2 : 4), small ? 24 : 46, 1, .2, m.t);
    const L = X0 + (small ? 8 : 14);
    if (now > -.4) { pen.chip(g, '다가올 때 0.5초마다', L, Y(-1.5) + (small ? 9 : 14), px, {al: 'left', c: GOT, W: w}); }
    if (now > 4.1) pen.chip(g, '지나간 뒤 2초마다', X0 - (small ? 8 : 14), Y(3), px, {al: 'right', c: GOT, W: w});
    pen.chip(g, '나', X0, Y(-3.3), px, {c: GOT}); g.restore();
  };
  /* 빛의 띠: 380~780 nm */
  const band = (g, x, y, w, h, a = 380, z = 780) => {
    const s = g.createLinearGradient(x, 0, x + w, 0), N = 24; for (let i = 0; i <= N; i++) { const l = a + (z - a) * i / N, d = l < 395 ? .25 : l > 760 ? .18 : 1, c = light.rgb(M.eV(l)); s.addColorStop(i / N, light.css(c.map(v => round(v * d + 30 * (1 - d))))); }
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fillStyle = s; g.fill();
  };
  const wave = (g, a, z, y, L, c, ph, amp, wd) => { const p = []; for (let x = a; x <= z; x += 2) p.push([x, y + amp * sin((x - ph) / L * 2 * PI)]); if (p.length > 1) pen.line(g, p, c, wd); };
  /* 멈춘 등과 다가오는 등의 물결 */
  const hue = (g, w, h, m) => {
    const {s, small} = m, {x0, x1, top, bot, px} = frame(m), b = s.v / 100, l1 = 589, l2 = l1 / M.ratio(b), bh = small ? 66 : 104, H = bot - top - bh - (small ? 6 : 12), c = small ? 42 : 82, D = 6, t = still ? 3 : m.t, q = t % D, al = still ? 1 : min(t < D ? 1 : clamp(q / .4, 0, 1), clamp((D - q) / .4, 0, 1)), L = small ? 50 : 96, xr = x1 - (small ? 40 : 84), k = small ? .058 : .105;
    night(g, x0, top, x1 - x0, H, small, () => {
      [[l1, 0, '멈춰 있을 때'], [l2, b, `빛의 ${num(s.v)}%로 다가올 때`]].forEach(([l, v, n], i) => {
        const Y = top + H * (i ? .7 : .26), X = x0 + L * .62 + v * c * q * 1, E = M.eV(l), col = light.css(light.rgb(E).map(z => min(255, z + 40)));
        wave(g, X, xr, Y, l * k, col, c * t, small ? 9 : 17, small ? 2.6 : 4.2); void al;
        ship(g, X, Y, L, 1, .7, m.t, v > 0);
        scope(g, xr, Y, Y + H * .24, small ? 34 : 62, 0, PI, 0);
        pen.chip(g, n, x0 + L * (small ? 1.6 : 1.9), Y - (small ? 22 : 40), px, {al: 'left', c: i ? VEL : GREY}); pen.chip(g, `${num(l)} nm`, x1 - (small ? 8 : 16), Y - (small ? 22 : 40), px, {al: 'right', c: light.dark(E)});
      });
    });
    const y = bot - bh; card(g, x0, y, x1 - x0, bh); const a = x0 + (small ? 14 : 30), W = x1 - x0 - (small ? 28 : 60), by = y + bh * .46, hh = bh * .3, X = l => a + (l - 380) / 400 * W; band(g, a, by, W, hh);
    for (const l of [400, 500, 600, 700]) pen.text(g, `${l}`, X(l), by + hh + (small ? 9 : 14), small ? 13 : 14, {halo: 0, c: GREY}); if (!small) pen.text(g, 'nm', X(760), by + hh + 14, 14, {halo: 0, c: GREY});
    const e = still ? 1 : key(m.t, [[0, 0], [.8, 0], [2.4, 1], [6, 1], [6.4, 0], [6.5, 0]]), xa = X(l1), xb = mix(xa, X(l2), e), ya = y + bh * .22;
    pen.line(g, [[xa, by - 5], [xa, by + hh + 2]], '#fff', 2.4); pen.arrow(g, xa, ya, xb, ya, C.ink, small ? 2.6 : 4); pen.line(g, [[xb, ya], [xb, by + hh + 2]], C.ink, 2); pen.text(g, small ? '원래' : '원래 노란빛', xa + 8, ya, px, {al: 'left', halo: 0, w: 600, c: LAMPT}); if (e > .9) pen.text(g, small ? '다가올 때' : '다가올 때 파란빛', xb - 8, ya, px, {al: 'right', halo: 0, w: 600, c: light.dark(M.eV(l2))});
  };
  /* 멈춘 등대로 내가 다가간다: 등대의 시계로 그린 그림 */
  const visit = (g, w, h, m, o) => {
    const {small} = m, {x0, x1, top, bot, px} = frame(m), b = .6, sh = o.ans ? (small ? 66 : 108) : 0, H = bot - top - sh - (sh ? (small ? 6 : 12) : 0), L = small ? 62 : 118, sy = top + H * .42, xa = x0 + (small ? 34 : 76), u = (x1 - xa - L * .6) / 3.5, D = 2.5 / b, t = still ? 1.2 : m.t % D, al = still ? 1 : min(m.t < D ? 1 : clamp(t / .35, 0, 1), clamp((D - t) / .35, 0, 1)), me = 3.45 - b * t;
    let hit = 9; const yb = top + H * .84;
    night(g, x0, top, x1 - x0, H, small, () => {
      for (let n = -6; n <= t; n++) { const r = t - n, past = (r - me) / (1 + b); if (past >= 0) hit = min(hit, past); else pulse(g, xa, sy, r * u, H * .2, al); }
      /* 등대 */
      const s = (yb - sy); pen.area(g, [[xa - s * .2, yb], [xa - s * .11, sy + s * .2], [xa + s * .11, sy + s * .2], [xa + s * .2, yb]], '#e9edf5'); for (const q of [.34, .7]) pen.area(g, [[xa - s * (.11 + .09 * (q - .2) / .8), sy + s * q], [xa + s * (.11 + .09 * (q - .2) / .8), sy + s * q], [xa + s * (.125 + .09 * (q - .1) / .8), sy + s * (q + .15)], [xa - s * (.125 + .09 * (q - .1) / .8), sy + s * (q + .15)]], '#c65a45');
      pen.box(g, xa - s * .15, sy + s * .14, s * .3, s * .07, 2, '#8792a8'); const f = flash(t % 1), G = g.createRadialGradient(xa, sy, 0, xa, sy, s * .4); G.addColorStop(0, `rgba(255,212,90,${.9 * f})`); G.addColorStop(1, 'rgba(255,212,90,0)'); pen.dot(g, xa, sy, s * .4, G); pen.box(g, xa - s * .08, sy - s * .12, s * .16, s * .26, 3, LAMP); pen.area(g, [[xa - s * .13, sy - s * .12], [xa, sy - s * .28], [xa + s * .13, sy - s * .12]], '#6d7890');
      const X = xa + me * u; g.save(); g.globalAlpha = al; ship(g, X, sy, L, -1, o.ans ? flash(hit, .18) : 0, m.t, 1, '150,226,170'); pen.arrow(g, X + L * .3, sy + L * .56, X - L * .3, sy + L * .56, '#8fb8ff', small ? 3 : 5); g.restore();
      pen.chip(g, '등대는 1초마다 깜박', x0 + (small ? 8 : 16), top + (small ? 17 : 28), px, {al: 'left', c: LAMPT}); pen.chip(g, small ? '나 60%' : '내가 빛의 60%로 간다', x1 - (small ? 8 : 16), top + (small ? 17 : 28), px, {al: 'right', c: VEL});
    }, yb);
    if (!sh) return; const y = bot - sh, W = x1 - x0; card(g, x0, y, W, sh); const a = x0 + (small ? 146 : 300), U = (x1 - a - (small ? 62 : 110)) / 1;
    [['등대의 시계로는', .625, GREY], ['느려진 내 시계로는', .5, GOT]].forEach(([n, v, c], i) => { const Y = y + sh * (i ? .73 : .27), hh = small ? 20 : 30; pen.text(g, n, a - 10, Y, px, {al: 'right', halo: 0, w: 600, c}); pen.box(g, a, Y - hh / 2, U, hh, 4, '#eef1f8'); pen.box(g, a, Y - hh / 2, U * v, hh, 4, i ? '#58a46c' : '#aeb9c8'); pen.text(g, `${trim(v, 3)}초마다`, a + U * v + 8, Y, px, {al: 'left', halo: 0, w: 600, c}); });
  };

  const come = {
    k: '다가오는 빛', nick: '다가오는 빛',
    s: {v: 60, dir: 0}, b: {v: 60, dir: 0}, act: 'v', cols: '1.1fr 1.1fr 1.1fr 1.1fr',
    n: {
      dir: {i: 1, at: [0, 0], n: '가는 방향', opts: ['다가온다', '멀어진다'], short: ['다가옴', '멀어짐'], c: NEAR, t: NEART},
      v: {i: 1, at: [0, 1], n: '우주선의 속력', min: 0, max: 90, step: 5, x0: 0, c: VEL, fmt: pc},
      d: {at: [1, 0], n: '따라붙고 남는 간격', u: '배', d: 2, fmt: x => trim(x, 2), c: NEAR, t: NEART, f: s => M.squeeze(B(s)), lo: () => 0, tag: () => '', e: s => `1 ${s.dir ? '+' : '−'} ${tint(VEL, trim(s.v / 100, 2))}`},
      T: {at: [1, 1], n: '땅에서 잰 깜박임', u: '초', d: 2, fmt: x => trim(x, 2), c: CLK, f: s => M.gamma(B(s)), lo: () => 0, tag: () => '', e: s => `1초 ÷ √(1 − ${tint(VEL, trim(s.v / 100, 2))}²)`},
      r: {at: [2, .5], n: '받는 간격', u: '초', d: 2, fmt: x => trim(x, 2), c: LAMP, t: LAMPT, f: s => M.gap(B(s)), lo: () => 0, tag: () => '', e: s => `${tint(CLK, trim(M.gamma(B(s)), 2))} × ${tint(NEART, trim(M.squeeze(B(s)), 2))}`},
      f: {at: [3, .5], n: '받는 진동수', u: '배', d: 2, fmt: x => trim(x, 2), c: GOT, f: s => M.ratio(B(s)), lo: () => 0, tag: () => '', e: s => `1 ÷ ${tint(LAMPT, trim(M.gap(B(s)), 2))}`},
    },
    l: [['dir', 'd'], ['v', 'd', '따라붙어요'], ['v', 'T', '시계가 느려요'], ['d', 'r'], ['T', 'r', '둘을 곱해요'], ['r', 'f', '자주 오면 높아요']],
    steps: [
      {
        k: '예상', h: '1초마다 깜박이는 우주선이 다가와요.<br>빛은 몇 초마다 보일까요?', p: '우주선이 빛의 60% 속력으로 다가와요. 우주선의 시계로 1초마다 등이 깜박여요. 망원경에는 빛이 얼마나 자주 들어올까요?',
        s: {v: 60, dir: 0}, show: [], fix: 1, ui: {q: 1}, ask: ['1초마다 그대로', '1초보다 자주', '1초보다 드물게'],
        a: {h: '0.5초마다<br>한 번씩 보여요', show: ['r'], ui: {own: 1}, p: ['빛의 속력은 그대로지만 빛과 빛 사이의 간격이 달라져요. 왜 꼭 절반인지 볼까요?', '맞아요. 그런데 왜 꼭 절반일까요? 까닭이 두 가지예요.', '시계가 느려지니 드물 것 같지요. 그것도 맞는 까닭이에요. 그보다 더 큰 까닭이 하나 있어요.']},
        go: '왜 절반일까요?',
      },
      {
        k: '따라붙기', h: '우주선이 자기 빛을<br>바짝 따라붙어요', p: '첫 번째 빛이 1만큼 앞서가는 동안 우주선은 0.6만큼 따라가요. 그 자리에서 다시 깜박이니 두 빛 사이는 0.4만 남아요. 소리의 도플러 효과와 같은 까닭이에요.',
        s: {v: 60, dir: 0}, show: ['d'], lit: ['v', 'd'], fix: 1, ui: {chase: 1},
      },
      {
        k: '느린 시계', h: '우주선의 시계는<br>땅에서 보면 느리게 가요', p: '땅에서 5초가 지나는 동안 우주선에서는 4초만 가요. 그래서 1초마다 깜박이는 등이 땅에서 재면 1.25초마다 깜박여요. 소리에는 없던 까닭이에요.',
        s: {v: 60, dir: 0}, show: ['T'], lit: ['v', 'T'], fix: 1, ui: {clk: 1},
      },
      {
        k: '합치기', h: '1.25초의 0.4배,<br>그래서 0.5초예요', p: '시계가 느려 1.25초마다 깜박이지만, 따라붙어서 그 0.4배만 남아요. 0.5초마다 오면 1초에 두 번이니 <b>진동수는 2배</b>예요.',
        s: {v: 60, dir: 0}, fix: 1, ui: {},
      },
      {
        k: '시공간', h: '빛을 45°로 그으면<br>촘촘한 까닭이 보여요', p: '주황 점이 깜박인 순간, 초록 점이 내가 본 순간이에요. 똑같이 깜박여도 다가올 때는 0.5초마다, 지나간 뒤에는 2초마다 보여요. 두 수는 서로 뒤집은 값이에요.',
        s: {v: 60, dir: 0}, show: ['r'], lit: ['r'], fix: 1, ui: {st: 1},
      },
      {
        k: '색', h: '노란 등을 달고 다가오면<br>파란빛으로 보여요', p: '빛의 마루도 깜박임과 똑같이 촘촘해져요. 빛의 20%로 다가오면 진동수가 1.22배가 되어 589 nm 노란빛이 481 nm 파란빛이 돼요. 물결은 아주 크게 늘려 그렸어요.',
        s: {v: 20, dir: 0}, show: ['f'], lit: ['f', 'v'], fix: 1, ui: {hue: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < 1 ? '멈춰 있으면<br>1초마다 그대로 보여요' : `빛의 ${num(s.v)}%로 ${s.dir ? '멀어지면' : '다가오면'}<br>${sec(M.gap(B(s)))}마다 한 번 보여요`), p: '속력과 방향을 바꿔 보세요. 멀어지면 간격이 (1 + β)배로 늘고 시계까지 느려서 훨씬 드물어요. β는 속력이 빛의 몇 배인지예요. <b>f = f₀√((1 + β) / (1 − β))</b>',
        s: {v: 60, dir: 0}, b: {v: 60, dir: 0}, ui: {col: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '빛의 80%로 다가오면<br>진동수는 몇 배일까요?', p: '이번에는 우주선이 빛의 80%로 다가와요. 시계가 느려지는 것까지 셈해 보세요.',
            s: {v: 80, dir: 0}, b: {v: 80, dir: 0}, show: [], lit: [], fix: 1, ui: {q: 1}, after: {q: 0}, ask: ['1.8배', '3배', '5배'], ok: 1,
            yes: '맞았어요. 3배예요', yp: '√(1.8 ÷ 0.2) = √9 = 3배예요. 간격으로 세어도 1 ÷ 0.6 = 1.67초의 0.2배, 곧 0.33초마다 와요.',
            why: ['1 + 0.8은 소리를 듣는 쪽이 다가갈 때의 식이에요.', '', '1 ÷ 0.2 = 5는 따라붙기만 센 거예요. 우주선의 시계가 느려지는 것을 빠뜨렸어요.'],
          },
          {
            h: '멈춘 등대로 내가 다가가면<br>몇 초마다 보일까요?', p: '이번에는 등대가 가만히 있고 내가 빛의 60%로 다가가요. 등대는 1초마다 깜박여요. 내 시계로 재어 보세요.',
            s: {v: 60, dir: 0}, b: {v: 60, dir: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {visit: 1}, after: {ans: 1}, ask: ['0.4초마다', '0.5초마다', '0.625초마다'], ok: 1,
            yes: '맞았어요. 똑같이 0.5초예요', yp: '등대의 시계로는 1 ÷ 1.6 = 0.625초마다 빛을 만나요. 내 시계는 0.8배로 느리니 0.5초예요. 소리와 달리 누가 움직이는지는 상관없고 상대 속력만 중요해요.',
            why: ['0.4는 등대가 다가올 때 남는 간격이에요. 지금 등대는 멈춰 있어요.', '', '0.625초는 등대의 시계로 잰 시간이에요. 움직이는 내 시계는 어떻게 갈까요?'],
          },
          {
            h: '빛이 3초마다 한 번<br>보이게 하세요', p: '우주선의 시계로는 여전히 1초마다 깜박여요. 방향과 속력을 정하고 확인해 보세요.',
            s: {v: 30, dir: 0}, b: {v: 30, dir: 0}, show: [], lit: [], ui: {q: 1}, after: {q: 0}, btn: '확인하기', ok: m => m.s.dir === 1 && m.s.v === 80,
            yes: '맞았어요. 80%로 멀어져요', yp: '간격은 1.8배로 늘고 시계는 1.67배 느려요. 1.8 × 1.67 = 3초예요. 80%로 다가올 때의 3배를 꼭 뒤집은 값이에요.',
            no: ({s}) => `지금은 ${sec(M.gap(B(s)))}마다 보여요. ${s.dir ? (s.v < 80 ? '더 빨리 멀어져야 해요.' : '조금 느려야 해요.') : '다가오면 1초보다 자주 보여요.'}`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h);
      if (ui.chase) chase(g, w, h, m); else if (ui.clk) clocks(g, w, h, m); else if (ui.st) spacetime(g, w, h, m); else if (ui.hue) hue(g, w, h, m); else if (ui.visit) visit(g, w, h, m, {ans: ui.ans});
      else run(g, w, h, m, {q: ui.q, strip: !ui.q, own: ui.own, col: ui.col && !ui.q});
      veil(g, m.A.x0, h);
    },
  };
  Flow.add('X51-01', {parts: [come]});
})();
