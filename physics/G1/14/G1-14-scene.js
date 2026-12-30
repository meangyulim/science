/* G1-14 몰비열과 단열 과정: ① 받은 열을 나눠 담는 컵(나는 몫 셋, 도는 몫 둘, 피스톤 몫 둘) ② 압축 발화기(공기 10 cm³, 27 ℃).
   컵의 높이가 올라간 온도, 컵 하나에 1 K 마다 ½R 씩. 분자의 크기와 빠르기는 보기 좋게 바꿨다. 계산은 G1-14-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_14;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const HEAT = C.orange, HEATT = C.orangeT, MOL = C.plum, WORK = C.blue, KIND = '#7b5a2e', CAP = C.green, TEMP = C.red, GREY = '#76838f';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(80,45,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const back = (g, w, h, a = '#fce9e3', b = '#fffaf7') => pen.fade(g, 0, 0, w, h, a, b);
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  const heat = T => (T < 450 ? lerp([70, 128, 208], [178, 84, 156], (T - 260) / 190) : lerp([178, 84, 156], [226, 84, 30], (T - 450) / 250));   // 절대 온도에 따른 색
  const tri = u => abs(2 * (u - floor(u)) - 1);
  const flame = (g, x, y, s, t) => [[1, '#f0862b'], [.62, '#ffcf4a']].forEach(([k, c], i) => { const H = 46 * s * k * (1 + .08 * sin(t * 17 + i * 2 + x)), W = 15 * s * k; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.3, y - H * .45, x - W * .2, y - H * .6, x + W * .1 * sin(t * 9 + x), y - H); g.bezierCurveTo(x + W * .4, y - H * .6, x + W * 1.3, y - H * .4, x + W, y); g.closePath(); g.fillStyle = c; g.fill(); });

  /* ══ 1. 몰비열 ══ */
  const GAS = ['헬륨', '질소'], up = s => M.rise(s.Q, s.gas, s.way), J = v => `${num(v)} J`;
  /* 분자: 헬륨은 공 하나, 질소는 아령 */
  const mol = (g, x, y, r, gas, c, a) => { if (gas === 1) { const q = [cos(a) * r * .72, sin(a) * r * .72]; pen.line(g, [[x - q[0], y - q[1]], [x + q[0], y + q[1]]], '#6d7d8c', r * .5); for (const d of [-1, 1]) pen.ball(g, x + q[0] * d, y + q[1] * d, r * .78, c); } else pen.ball(g, x, y, r, c); };
  /* 기체 통. free 면 피스톤이 lift(0~1) 만큼 올라간다 */
  const tank = (g, x, yb, w, h, m, o) => {
    const {small} = m, k = small ? .5 : 1, wl = 8 * k, H0 = h * .58, lift = o.free ? h * .3 * clamp(o.lift, 0, 1.05) : 0, top = yb - H0 - lift, c = heat(300 + o.dT * 2.2), ph = 15 * k;
    pen.box(g, x - w / 2 - wl - 6 * k, yb + wl, w + wl * 2 + 12 * k, 9 * k, 3, '#6d7884'); if (o.fire) for (const d of [-.26, 0, .26]) flame(g, x + d * w, yb + wl + 34 * k, .62 * k, m.t); pen.box(g, x - w * .4, yb + wl + 34 * k, w * .8, 7 * k, 3, '#4f5c69');
    pen.fade(g, x - w / 2, top, w, yb - top, 'rgba(255,246,240,.95)', c.replace('rgb', 'rgba').replace(')', ',.22)')); g.save(); g.beginPath(); g.rect(x - w / 2, top, w, yb - top); g.clip();
    const n = small ? 13 : 20, r = (o.gas === 2 ? 10 : 6.4) * k, ph0 = m.mem.ph || 0; for (let i = 0; i < n; i++) { const v = (.5 + rnd(i, 1)) * (o.gas === 2 ? .3 : 1), a = rnd(i, 2) * TAU, X = x - w / 2 + r + (w - r * 2) * tri(rnd(i, 3) + ph0 * v * cos(a) * .5), Y = top + r + (yb - top - r * 2) * tri(rnd(i, 4) + ph0 * v * sin(a) * .5); mol(g, X, Y, r, o.gas, o.gas === 2 ? '#8a6bb0' : c, a + ph0 * (1 + rnd(i, 5)) * 1.6); } g.restore();
    for (const z of [-1, 1]) pen.box(g, x + z * (w / 2 + wl / 2) - wl / 2, yb - h, wl, h + wl, 2, '#b3c0cb'); pen.box(g, x - w / 2 - wl, yb, w + wl * 2, wl, 2, '#b3c0cb');
    const s = g.createLinearGradient(0, top - ph, 0, top); s.addColorStop(0, '#c9d3db'); s.addColorStop(1, '#7f8d99'); pen.box(g, x - w / 2 + 1, top - ph, w - 2, ph, 3, s);
    if (o.free) { const bw = w * .4, bh = 25 * k; pen.box(g, x - bw / 2, top - ph - bh, bw, bh, 4 * k, '#4f5d69'); if (o.lift > .06 && o.mark) { const X = x - w / 2 - wl - 14 * k; pen.line(g, [[X - 8 * k, yb - H0], [x + w / 2, yb - H0]], 'rgba(60,75,90,.5)', 1.6, [5, 4]); pen.arrow(g, X, yb - H0, X, top, WORK, 5 * k); } }
    else { for (const z of [-1, 1]) { pen.box(g, x + z * (w / 2 + wl * .4) - 12 * k, top - ph * .92, 24 * k, ph * .8, 3, '#a5372c'); pen.dot(g, x + z * (w / 2 + wl * .4), top - ph * .52, 3 * k, '#f3d5cf'); } }
    return {top: top - ph - (o.free ? 25 * k : 0)};
  };
  const thermo = (g, x, y, h, dT, m, hi = 100) => { const k = m.small ? .55 : 1, r = 11 * k, w = 9 * k; pen.box(g, x - w / 2 - 2, y, w + 4, h, w, '#fff'); frame(g, x - w / 2 - 2, y, w + 4, h, w, '#a9b6c2', 1.6); const H = (h - r) * (.14 + .8 * clamp(dT / hi, 0, 1)); pen.box(g, x - w / 2 + 1, y + h - r - H, w - 2, H + r, w / 2, TEMP); pen.dot(g, x, y + h, r + 2, '#a9b6c2'); pen.dot(g, x, y + h, r, TEMP); };

  /* 컵 하나하나의 그림표: 나는 방향 셋, 도는 방향 둘, 피스톤 둘 */
  const sign = (g, x, y, r, i, m) => {
    pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = i > 4 ? '#b9cbe8' : '#e2c3dd'; g.lineWidth = 1.6; g.stroke(); const c = i > 4 ? WORK : MOL, q = r * .3, L = r * .78, w = max(1.4, r * .1);
    if (i < 3) { const a = [0, PI / 2, -PI / 4][i], u = cos(a), v = sin(a); pen.arrow(g, x, y, x + u * L, y + v * L, c, w); pen.arrow(g, x, y, x - u * L, y - v * L, c, w); pen.ball(g, x, y, q, c); }
    else if (i < 5) { const t = still ? .6 : m.t * 1.6, a = i === 3 ? t : PI / 2, sq = i === 3 ? 1 : cos(t); const p = i === 3 ? [cos(a) * r * .42, sin(a) * r * .42] : [r * .42 * sq, 0]; pen.line(g, [[x - p[0], y - p[1]], [x + p[0], y + p[1]]], '#6d7d8c', w * 1.6); pen.ball(g, x - p[0], y - p[1], q * (i === 3 ? 1 : 1 - .2 * sin(t)), c); pen.ball(g, x + p[0], y + p[1], q * (i === 3 ? 1 : 1 + .2 * sin(t)), c); }
    else { pen.line(g, [[x - r * .5, y - r * .1], [x - r * .5, y + r * .55], [x + r * .5, y + r * .55], [x + r * .5, y - r * .1]], c, w); pen.box(g, x - r * .44, y - r * .06, r * .88, r * .2, 1, c); pen.arrow(g, x, y - r * .06, x, y - r * .75, c, w * 1.2); }
  };
  /* 바닥이 이어진 컵들: 어느 컵이나 같은 높이까지 찬다 */
  const cups = (g, x, y, w, h, m, o) => {
    const {small} = m, L = [0, 1, 2, ...(o.gas ? [3, 4] : []), ...(o.free ? [5, 6] : [])], n = L.length, gap = w / n * .16, cw = min((w - gap * (n - 1)) / n, o.wide || 999), W = cw * n + gap * (n - 1), X0 = x + (w - W) / 2, r = min(cw * .42, small ? 12 : 23), top = y + r * 2 + (small ? 5 : 12), b = y + h - (small ? 8 : 14), pipe = small ? 6 : 12, H = b - pipe - top, k = clamp(o.dT / (o.hi || 100), 0, 1), lv = b - pipe - H * k, d = M.R / 2 * o.dT;
    pen.box(g, X0 + 2, b - pipe, W - 4, pipe, 3, '#e6d9dd'); if (k > .003) pen.box(g, X0 + 3, b - pipe + 2, W - 6, pipe - 3, 2, 'rgba(160,58,148,.42)');
    L.forEach((i, z) => { const a = X0 + z * (cw + gap), c = i > 4 ? 'rgba(35,96,196,.62)' : 'rgba(160,58,148,.6)'; pen.box(g, a, top, cw, b - pipe - top + 2, small ? 3 : 5, 'rgba(255,255,255,.8)'); if (k > .003) { g.fillStyle = c; g.fillRect(a + 2, lv, cw - 4, b - pipe - lv + 3); const s = still ? 0 : sin(m.t * 3 + z) * (small ? .6 : 1.2); pen.line(g, [[a + 2, lv + s], [a + cw - 2, lv - s]], i > 4 ? WORK : MOL, small ? 1.6 : 2.6); }
      pen.line(g, [[a, top - 2], [a, b - pipe], [a + cw, b - pipe], [a + cw, top - 2]], '#a8b5c1', small ? 1.4 : 2); if (o.sign !== 0) sign(g, a + cw / 2, y + r, r, i, m); if (o.each && b - pipe - lv > (small ? 15 : 24) && cw > (small ? 25 : 40)) pen.text(g, num(d), a + cw / 2, lv + (b - pipe - lv) / 2, small ? 13 : 18, {halo: 0, c: '#fff', w: 600}); });
    if (o.level && k > .02) { pen.line(g, [[X0 - (small ? 4 : 8), lv], [X0 + W + (small ? 4 : 8), lv]], TEMP, small ? 1.4 : 2, [5, 4]); }
    return {lv, top, b, X0, W, cw};
  };
  const shown = m => (still ? up(m.s) : m.mem.lv ?? up(m.s));

  const pair = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), on = ui.pair === 2, xe = ui.xe, k = small ? .5 : 1; back(g, w, h);
    [0, 1].forEach(i => { const gas = xe && i ? 2 : i, dT = on || xe === 2 ? (xe ? 80.2 : M.rise(1000, i, 0)) * (still ? 1 : ease(m.t / 1.8)) : 0, x = Z.x0 + Z.W * (.25 + i * .5) - 20 * k, yb = Z.y1 - (small ? 41 : 70), tw = min(Z.W * .27, 190); tank(g, x, yb, tw, yb - Z.y0 - (small ? 14 : 24), m, {gas, dT, fire: 1}); thermo(g, x + tw / 2 + 42 * k, Z.y0 + (small ? 24 : 44), yb - Z.y0 - (small ? 34 : 56), dT, m);
      if (on || xe === 2) pen.chip(g, `+${num(dT)} K`, x + tw / 2 + 42 * k, Z.y0 + (small ? 11 : 20), small ? 14 : 20, {c: TEMP, W: w}); pen.chip(g, `${xe && i ? '제논' : GAS[i]} 1몰`, x, yb - (yb - Z.y0) * .72, small ? 13 : 18, {c: KIND}); pen.text(g, '열 1000 J', x, Z.y1 - (small ? 4 : 8), small ? 13 : 16, {w: 600, c: HEATT}); });
  };
  /* 크게 본 분자와 컵 */
  const share = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), dT = shown(m), W1 = Z.W * .36, cx = Z.x0 + W1 / 2, cy = Z.y0 + Z.H * .47, R = min(W1 * .42, Z.H * .36), t = still ? .7 : m.t; back(g, w, h);
    pen.dot(g, cx, cy, R, '#fff'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#e2c3dd'; g.lineWidth = small ? 2 : 4; g.stroke();
    const ax = [[1, 0], [0, 1], [.68, -.68]], q = s.gas ? 0 : sin(t * 2.4) * .3, j = floor(t / 2.6) % 3; ax.forEach(([u, v], i) => { const L = R * (i === 2 ? .84 : .78); for (const d of [-1, 1]) pen.arrow(g, cx, cy, cx + u * L * d, cy + v * L * d, !s.gas && i === j ? MOL : '#dcb9d6', (small ? 2.4 : 5) * (!s.gas && i === j ? 1.3 : 1)); });
    if (s.gas) { const a = t * 1.5, f = floor(t / 3.2) % 2, L = R * .3, p = f ? [cos(a) * L, sin(a) * L] : [cos(a) * L, sin(a) * L * .22]; pen.line(g, [[cx - p[0], cy - p[1]], [cx + p[0], cy + p[1]]], '#6d7d8c', small ? 6 : 12); for (const d of [-1, 1]) pen.ball(g, cx + p[0] * d, cy + p[1] * d, R * .17 * (f ? 1 : 1 + .14 * d * sin(a)), '#b0559f'); g.beginPath(); g.ellipse(cx, cy, R * .56, R * (f ? .56 : .2), 0, .4, 5.4); g.strokeStyle = C.plum; g.lineWidth = small ? 2 : 4; g.stroke(); const e = [cx + R * .56 * cos(5.4), cy + R * (f ? .56 : .2) * sin(5.4)]; pen.arrow(g, e[0] - 4, e[1] - (f ? 9 : 5), e[0] + (f ? 8 : 9), e[1] + (f ? 8 : 3), C.plum, small ? 2 : 4); }
    else { const [u, v] = ax[j]; pen.ball(g, cx + u * q * R * 1.6, cy + v * q * R * 1.6, R * .2, '#b0559f'); }
    pen.text(g, s.gas ? (small ? '날고 돌고: 다섯' : '나는 방향 셋 + 도는 방향 둘') : small ? '나는 방향 셋' : '나는 방향 셋', cx, cy + R + (small ? 13 : 28), small ? 13 : 18, {w: 600, c: MOL});
    const x = Z.x0 + W1 + (small ? 6 : 18); card(g, x, Z.y0, Z.x1 - x, Z.H - (small ? 0 : 6), small ? 9 : 12); const K = cups(g, x + (small ? 10 : 24), Z.y0 + (small ? 6 : 16), Z.x1 - x - (small ? 20 : 48), Z.H - (small ? 24 : 52), m, {gas: s.gas, free: 0, dT, each: 1, level: 1, wide: small ? 44 : 84}); pen.text(g, `컵마다 ${num(M.R / 2 * dT)} J, 높이가 온도`, (x + Z.x1) / 2, Z.y1 - (small ? 9 : 22), small ? 13 : 16, {halo: 0, c: C.soft}); pen.chip(g, `+${num(dT)} K`, K.X0 + K.W, K.lv - (small ? 12 : 20), small ? 13 : 18, {al: 'right', c: TEMP, W: w});
  };
  /* 통과 컵 나란히 */
  const lab = (g, w, h, m) => {
    const {small, s, ui} = m, Z = zone(m), k = small ? .5 : 1, dT = shown(m), hi = ui.hi || 100, W1 = Z.W * (small ? .37 : .36), tw = min(W1 * .62, 180), x = Z.x0 + W1 * (small ? .56 : .55), yb = Z.y1 - (small ? 40 : 72); back(g, w, h); tank(g, x, yb, tw, yb - Z.y0 - (small ? 4 : 12), m, {gas: s.gas, free: s.way, lift: dT / hi, dT, fire: 1, mark: 1});
    pen.chip(g, `${GAS[s.gas]} 1몰`, x, yb - (small ? 14 : 26), small ? 13 : 17, {c: KIND}); pen.text(g, J(s.Q), x, Z.y1 - (small ? 4 : 6), small ? 13 : 17, {w: 600, c: HEATT}); if (s.way && !small && ui.one) pen.text(g, '1 K마다 8.31 J', x, Z.y0 + 12, 16, {w: 600, c: WORK});
    const X = Z.x0 + W1 + (small ? 6 : 20); card(g, X, Z.y0, Z.x1 - X, Z.H - (small ? 0 : 6), small ? 9 : 12); const K = cups(g, X + (small ? 8 : 24), Z.y0 + (small ? 6 : 16), Z.x1 - X - (small ? 16 : 48), Z.H - (small ? 24 : 54), m, {gas: s.gas, free: s.way, dT, hi, each: 1, level: 1, wide: small ? 40 : 76}); if (!ui.hide) pen.chip(g, `+${trim(dT)} K`, K.X0 + K.W, K.lv - (small ? 12 : 20), small ? 13 : 18, {al: 'right', c: TEMP, W: w});
    const nI = s.gas ? 5 : 3, mid = K.X0 + (K.cw * nI + (K.W - K.cw * (nI + (s.way ? 2 : 0))) / (nI + (s.way ? 2 : 0) - 1) * (nI - 1)) / 2, Y = Z.y1 - (small ? 9 : 24); pen.text(g, `분자 ${J(M.molar(s.gas, 0) * dT)}`, mid, Y, small ? 13 : 17, {halo: 0, w: 600, c: MOL}); if (s.way) pen.text(g, `${small ? '' : '피스톤 '}${J(M.R * dT)}`, K.X0 + K.W - K.cw * 1.08, Y, small ? 13 : 17, {halo: 0, w: 600, c: WORK});
  };
  /* 열 1000 J 이 다섯 갈래로 */
  const split = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, n = M.cups(s.gas, 1), a = n - 2, x0 = Z.x0 + 70 * k, x1 = Z.x1 - (small ? 108 : 210), yc = Z.y0 + Z.H * .48, th = Z.H * .6 / n, t = still ? 1 : ease(m.t / 1.6), gap = Z.H * .15; back(g, w, h);
    for (let i = 0; i < n; i++) { const y = yc + (i - n / 2) * th, d = i < a ? -gap / 2 : gap / 2, c = i < a ? MOL : WORK, P = z => mix(y, y + d, ease((z - .25) / .45)), X = z => mix(x0, x1, z * t), Q = Array.from({length: 31}, (_, j) => [X(j / 30), P(j / 30 * t) + 1.5]), B = Array.from({length: 31}, (_, j) => [X(1 - j / 30), P((1 - j / 30) * t) + th - 1.5]), s0 = g.createLinearGradient(x0, 0, mix(x0, x1, .7), 0); s0.addColorStop(0, '#ee8a3a'); s0.addColorStop(1, c); pen.area(g, [...Q, ...B], s0); if (t > .95) pen.text(g, num(1000 / n), mix(x0, x1, .8), y + d + th / 2, small ? 13 : 19, {halo: 0, c: '#fff', w: 600}); if (t > .5 && !still) for (let j = 0; j < 3; j++) { const z = (j / 3 + m.t * .25 + i * .13) % 1; pen.dot(g, X(z), P(z) + th / 2, small ? 1.6 : 3, 'rgba(255,255,255,.85)'); } }
    pen.dot(g, x0 - 22 * k, yc, 52 * k, '#fff3e6'); flame(g, x0 - 22 * k, yc + 34 * k, 1.5 * k, m.t); pen.chip(g, '1000 J', x0 - (small ? 4 : 10), yc + (small ? 38 : 76), small ? 13 : 20, {c: HEATT, W: w});
    if (t > .9) { const y1 = yc - n / 2 * th - gap / 2 + a * th / 2, y2 = yc + n / 2 * th + gap / 2 - th, X = x1 + (small ? 6 : 16), px = small ? 13 : 18; pen.text(g, small ? '분자를 빠르게' : '분자를 빠르게', X, y1 - (small ? 10 : 16), px, {al: 'left', c: MOL, w: 600}); pen.text(g, J(1000 * a / n), X, y1 + (small ? 10 : 16), small ? 18 : 28, {al: 'left', c: MOL, w: 600}); pen.text(g, '피스톤을 위로', X, y2 - (small ? 10 : 16), px, {al: 'left', c: WORK, w: 600}); pen.text(g, J(2000 / n), X, y2 + (small ? 10 : 16), small ? 18 : 28, {al: 'left', c: WORK, w: 600}); }
  };
  const four = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 5 : 12, cw = (Z.W - gap * 3) / 4, t = still ? 1 : ease(m.t / 1.5); back(g, w, h);
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([gas, way], i) => { const x = Z.x0 + i * (cw + gap), dT = M.rise(1000, gas, way) * t, n = M.cups(gas, way), me = n === 5; card(g, x, Z.y0, cw, Z.H - (small ? 0 : 6), small ? 8 : 12); if (me) frame(g, x, Z.y0, cw, Z.H - (small ? 0 : 6), small ? 8 : 12, TEMP, small ? 2 : 3); pen.text(g, GAS[gas], x + cw / 2, Z.y0 + (small ? 14 : 26), small ? 14 : 19, {halo: 0, w: 600, c: KIND}); pen.text(g, way ? (small ? '움직임' : '피스톤 움직임') : small ? '고정' : '피스톤 고정', x + cw / 2, Z.y0 + (small ? 31 : 50), small ? 13 : 15, {halo: 0, c: C.soft}); cups(g, x + (small ? 5 : 12), Z.y0 + (small ? 42 : 66), cw - (small ? 10 : 24), Z.H - (small ? 78 : 130), m, {gas, free: way, dT, hi: 96, sign: 0, level: 1}); pen.text(g, `컵 ${n}개`, x + cw / 2, Z.y1 - (small ? 26 : 52), small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, `+${num(M.rise(1000, gas, way))} K`, x + cw / 2, Z.y1 - (small ? 9 : 25), small ? 15 : 23, {halo: 0, w: 600, c: TEMP}); });
  };
  /* 문제 1: 고정한 헬륨 600 J 과 견주기 */
  const match = (g, w, h, m) => {
    const {small, s, ui} = m, Z = zone(m), gap = small ? 6 : 16, cw = (Z.W - gap) / 2, H = Z.H - (small ? 0 : 6), L = [[0, 0, 600], [1, 1, s.Q]]; back(g, w, h);
    L.forEach(([gas, way, Q], i) => { const x = Z.x0 + i * (cw + gap), dT = M.rise(Q, gas, way); card(g, x, Z.y0, cw, H, small ? 9 : 12); pen.text(g, `${GAS[gas]}, ${way ? '움직이는 피스톤' : '고정'}`, x + cw / 2, Z.y0 + (small ? 14 : 26), small ? 13 : 18, {halo: 0, w: 600, c: KIND}); const K = cups(g, x + (small ? 8 : 24), Z.y0 + (small ? 26 : 50), cw - (small ? 16 : 48), H - (small ? 48 : 96), m, {gas, free: way, dT, hi: 76, level: 1, wide: small ? 34 : 60}); pen.text(g, `${J(Q)}${i && ui.hide ? '' : `, +${trim(dT)} K`}`, x + cw / 2, Z.y0 + H - (small ? 11 : 24), small ? 14 : 20, {halo: 0, w: 600, c: HEATT}); if (!i) m.mem.ref = K.lv; });
  };
  const balloon = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, on = ui.air === 2, t = still ? 1 : m.t, p = on ? .5 - .5 * cos(min(PI, t * 1.2)) : 0, cx = Z.x0 + Z.W * .32, cy = Z.y0 + Z.H * .49, R = min(Z.H * .31, Z.W * .2) * (1 + p * .045); pen.fade(g, 0, 0, w, h, '#dceefb', '#fdf7ee'); if (m.A.x0) { const X = m.A.x0, s = g.createLinearGradient(X - 80, 0, X + 6, 0); s.addColorStop(0, '#f6fafc'); s.addColorStop(1, 'rgba(246,250,252,0)'); g.fillStyle = '#f6fafc'; g.fillRect(0, 0, X - 79, h); g.fillStyle = s; g.fillRect(X - 80, 0, 86, h); }
    const sx = Z.x1 - 60 * k, sy = Z.y0 + 52 * k; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .1; pen.line(g, [[sx + cos(a) * 46 * k, sy + sin(a) * 46 * k], [sx + cos(a) * 62 * k, sy + sin(a) * 62 * k]], '#f3b63c', 5 * k); } pen.dot(g, sx, sy, 36 * k, '#ffd05a');
    pen.line(g, Array.from({length: 20}, (_, i) => [cx + sin(i * .45 + t) * 5 * k * i / 19, cy + R * 1.18 + i * (Z.y1 - cy - R * 1.18) / 19]), '#8b97a2', 2 * k); g.save(); g.translate(cx, cy); pen.area(g, [[-9 * k, R * 1.2], [9 * k, R * 1.2], [0, R * 1.05]], '#c8443a'); const s = g.createRadialGradient(-R * .35, -R * .45, R * .1, 0, 0, R * 1.2); s.addColorStop(0, '#ff9d8c'); s.addColorStop(.5, '#e35d4f'); s.addColorStop(1, '#c8443a'); g.beginPath(); g.ellipse(0, 0, R * .92, R * 1.08, 0, 0, 7); g.fillStyle = s; g.fill(); oval(g, -R * .36, -R * .5, R * .14, R * .24, 'rgba(255,255,255,.55)'); g.restore(); pen.text(g, '헬륨 1몰', cx, cy, small ? 15 : 24, {halo: 0, c: '#fff', w: 600});
    if (on) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; pen.arrow(g, cx + cos(a) * R * 1.12, cy + sin(a) * R * 1.2, cx + cos(a) * (R * 1.12 + 30 * k), cy + sin(a) * (R * 1.2 + 30 * k), WORK, 5 * k); }
    const x = Z.x0 + Z.W * .6; if (on) { const bw = Z.W * .4 - 10 * k, y = Z.y0 + Z.H * .42, a = bw * .6; card(g, x - 10 * k, y - 34 * k, bw + 20 * k, 150 * k, small ? 8 : 12); pen.box(g, x, y, a, 56 * k, 4, MOL); pen.box(g, x + a, y, bw - a, 56 * k, 4, WORK); pen.text(g, '125', x + a / 2, y + 28 * k, small ? 14 : 22, {halo: 0, c: '#fff', w: 600}); pen.text(g, '83', x + a + (bw - a) / 2, y + 28 * k, small ? 14 : 22, {halo: 0, c: '#fff', w: 600}); pen.text(g, small ? '분자' : '분자를 빠르게', x + a / 2, y + 82 * k, small ? 13 : 15, {halo: 0, c: MOL}); pen.text(g, small ? '밀기' : '공기를 밀기', x + a + (bw - a) / 2, y + 82 * k, small ? 13 : 15, {halo: 0, c: WORK}); } else pen.chip(g, '10 K 데우려면?', x + Z.W * .16, Z.y0 + Z.H * .56, small ? 14 : 22, {c: HEATT, W: w});
  };

  const molar = {
    k: '몰비열', nick: '몰비열',
    s: {way: 0, gas: 0, Q: 1000}, b: {way: 0, gas: 0, Q: 1000}, act: 'way', cols: '1fr 1.1fr 1.1fr 1fr',
    n: {
      way: {i: 1, at: [0, 0], n: '피스톤', opts: ['고정', '움직임'], c: WORK, tag: () => ''},
      gas: {i: 1, at: [0, 1], n: '기체 1몰', opts: GAS, c: KIND, tag: () => ''},
      C: {at: [1, 0], n: '1 K 올리는 데 드는 열', u: 'J', d: 1, c: CAP, f: s => M.molar(s.gas, s.way), e: s => `${M.cups(s.gas, s.way)} × ½ × 8.31`},
      Q: {i: 1, at: [1, 1], n: '준 열', u: 'J', min: 200, max: 2000, step: 100, x0: 0, c: HEAT, t: HEATT},
      T: {at: [2, .5], n: '올라간 온도', u: 'K', d: 1, c: TEMP, f: up, e: s => `${tint(HEATT, J(s.Q))} ÷ ${tint(CAP, trim(M.molar(s.gas, s.way)))}`},
      W: {at: [3, .5], n: '피스톤이 받은 일', u: 'J', c: WORK, f: s => M.push(s.Q, s.gas, s.way), e: s => (s.way ? `8.31 × ${tint(TEMP, trim(up(s)) + ' K')}` : '움직이지 않아서 0')},
    },
    l: [['way', 'C', '밀 일까지 있으면'], ['gas', 'C'], ['C', 'T', '나눠 담을 곳이 많을수록'], ['Q', 'T'], ['T', 'W', '1 K마다 8.31 J']],
    steps: [
      {
        k: '예상', h: '헬륨과 질소에 똑같이 1000 J<br>어느 쪽이 더 뜨거워질까요?', p: '둘 다 1몰씩, 단단히 잠근 통에 들어 있어요. 분자의 수가 똑같고 피스톤도 움직이지 않아요.',
        s: {way: 0, gas: 0, Q: 1000}, act: 'gas', show: [], fix: 1, ui: {pair: 1}, ask: ['헬륨', '질소', '똑같다'],
        a: {h: '헬륨은 80 K,<br>질소는 48 K 올랐어요', show: ['T'], ui: {pair: 2}, p: ['맞아요. 헬륨이 훨씬 더 뜨거워졌어요. 질소가 받은 열은 어디로 갔을까요?', '질소는 48 K밖에 오르지 않았어요. 질소가 받은 열은 어디로 갔을까요?', '분자의 수도 열도 같으니 똑같을 것 같지요. 그런데 질소는 받은 열을 다른 데도 써요.']},
        go: '왜 다를까요?',
      },
      {
        k: '날기', h: '헬륨은 세 방향으로<br>나는 데만 열을 써요', p: '좌우, 위아래, 앞뒤예요. 부딪치다 보면 세 방향이 똑같이 나눠 가져요. 1 K 올릴 때마다 한 방향에 ½R = 4.16 J씩, 셋이면 12.5 J이에요.',
        s: {way: 0, gas: 0, Q: 1000}, act: 'gas', show: ['C', 'T'], lit: ['gas', 'C', 'T'], fix: 1, ui: {share: 1, pour: 1},
      },
      {
        k: '돌기', h: '질소는 빙글빙글<br>도는 데도 나눠 줘요', p: '원자 둘이 붙은 아령 모양이라 두 방향으로 돌 수 있어요. 컵이 다섯이 되니 컵마다 덜 차요. 온도는 나는 빠르기로 정해지니 그만큼 덜 올라요.',
        s: {way: 0, gas: 1, Q: 1000}, act: 'gas', show: ['C', 'T'], lit: ['gas', 'C', 'T'], fix: 1, ui: {share: 1, pour: 1},
      },
      {
        k: '피스톤', h: '피스톤이 움직이면<br>컵 두 개가 더 늘어요', p: '1몰이 1 K 뜨거워지며 피스톤을 밀어내는 일은 PΔV = RΔT = 8.31 J이에요. ½R짜리 컵 두 개와 같아요. 어떤 기체든 똑같아요.',
        s: {way: 1, gas: 0, Q: 1000}, show: ['C', 'T', 'W'], lit: ['way', 'C', 'T', 'W'], fix: 1, ui: {lab: 1, pour: 1, one: 1},
      },
      {
        k: '합치기', h: '1000 J이<br>3 대 2로 갈라져요', p: '부피를 묶었을 때의 몰비열이 C<sub>V</sub>, 압력을 그대로 두었을 때가 C<sub>P</sub>예요. 헬륨은 12.5 + 8.31 = 20.8이에요. <b>C<sub>P</sub> = C<sub>V</sub> + R</b>',
        s: {way: 1, gas: 0, Q: 1000}, lit: ['C', 'Q', 'T', 'W'], fix: 1, ui: {split: 1},
      },
      {
        k: '넷', h: '컵의 수가 같으면<br>똑같이 뜨거워져요', p: '모두 1000 J을 받았어요. 움직이는 헬륨과 고정한 질소는 까닭은 다르지만 컵이 다섯 개로 같아서 똑같이 48 K 올라요.',
        s: {way: 0, gas: 1, Q: 1000}, act: 'gas', lit: ['way', 'gas', 'C', 'T'], fix: 1, ui: {four: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${GAS[s.gas]}, 피스톤 ${s.way ? '움직임' : '고정'}<br>${num(s.Q)} J이면 ${trim(up(s))} K 올라요`, p: '기체와 피스톤, 준 열을 바꿔 보세요. n몰이면 드는 열도 n배예요. <b>Q = nCΔT</b>',
        s: {way: 1, gas: 1, Q: 1500}, b: {way: 1, gas: 1, Q: 1000}, act: 'Q', ui: {lab: 1, hi: 165},
      },
      {
        k: '문제', tasks: [
          {
            h: '질소를 헬륨과<br>똑같이 데워 보세요', p: '고정한 통의 헬륨에는 600 J을 줬어요. 움직이는 피스톤에 든 질소에는 몇 J을 줘야 할까요? 컵을 세어 보세요.',
            s: {way: 1, gas: 1, Q: 600}, b: {way: 1, gas: 1, Q: 600}, act: 'Q', show: [], fix: ['way', 'gas'], ui: {match: 1, hide: 1}, after: {hide: 0}, btn: '확인', ok: m => m.s.Q === 1400,
            yes: '맞았어요. 1400 J이에요', yp: '헬륨은 컵 셋에 200 J씩이에요. 질소는 도는 몫과 피스톤까지 컵이 일곱이니 200 × 7 = 1400 J이 들어요. 둘 다 48 K 올라요.',
            no: ({s}) => (s.Q < 1400 ? `${num(s.Q)} J이면 컵마다 ${num(s.Q / 7)} J뿐이에요. 헬륨은 컵마다 200 J이에요.` : `${num(s.Q)} J이면 컵마다 ${num(s.Q / 7)} J이라 넘쳐요.`),
          },
          {
            h: '헬륨 1몰이 든 풍선을<br>10 K 데우는 데 드는 열은?', p: '풍선은 데우면 부풀어요. 안의 압력은 거의 그대로라고 봐요. R = 8.31 J/(mol·K)이에요.',
            s: {way: 1, gas: 0, Q: 200}, b: {way: 1, gas: 0, Q: 200}, show: [], lit: [], keep: 1, fix: 1, ui: {air: 1}, after: {air: 2}, then: m => { m.t = 0; }, ask: ['83 J', '125 J', '208 J'], ok: 2,
            yes: '맞았어요. 208 J이에요', yp: '압력이 그대로이니 C<sub>P</sub> = 5/2 × 8.31 = 20.8을 써요. 20.8 × 10 = 208 J이에요. 분자에게 125 J, 바깥 공기를 밀어내는 데 83 J이 들어요.',
            why: ['바깥 공기를 밀어내는 데 드는 몫만 셌어요. 분자도 빨라져야 해요.', '부풀지 않는 통일 때의 값이에요. 풍선은 부풀면서 바깥 공기를 밀어내요.', ''],
          },
          {
            h: '제논은 헬륨보다 33배 무거워요<br>열도 33배 들까요?', p: '원자 하나의 질량을 견준 값이에요. 둘 다 원자 하나로 된 기체 1몰이고, 단단히 잠근 통에 들어 있어요. 1 K 올리는 데 드는 열을 견주어요.',
            s: {way: 0, gas: 0, Q: 1000}, b: {way: 0, gas: 0, Q: 1000}, show: [], lit: [], keep: 1, fix: 1, ui: {pair: 1, xe: 1}, after: {xe: 2}, then: m => { m.t = 0; }, ask: ['33배 든다', '똑같이 든다', '33분의 1만 든다'], ok: 1,
            yes: '맞았어요. 똑같이 들어요', yp: '온도는 분자 하나의 운동 에너지로 정해져요. 무거운 제논은 느릴 뿐, 나눠 담는 컵은 똑같이 셋이에요. 그래서 1몰에 12.5 J로 같아요.',
            why: ['1 kg씩이 아니라 1몰씩이에요. 두 통에 든 원자의 수가 같아요.', '', '무거운 원자는 느리게 움직이지만 에너지는 같아요. 컵이 몇 개인지 세어 보세요.'],
          },
        ],
      },
    ],
    enter(m, st) { const q = m.mem; q.ph = q.ph || 0; q.lv = st.ui && st.ui.pour ? 0 : m.ui.lab ? 0 : undefined; if (still) q.lv = undefined; },
    tick(m, e) { const q = m.mem; if (q.lv != null) q.lv += (up(m.s) - q.lv) * min(1, e * 2.6); q.ph = (q.ph || 0) + e * sqrt((300 + up(m.s)) / 300) * .55; },
    draw(g, w, h, m) { const {ui} = m; if (ui.pair) pair(g, w, h, m); else if (ui.share) share(g, w, h, m); else if (ui.split) split(g, w, h, m); else if (ui.four) four(g, w, h, m); else if (ui.match) match(g, w, h, m); else if (ui.air) balloon(g, w, h, m); else lab(g, w, h, m); },
  };
  /* ══ 2. 단열 압축: 압축 발화기 ══ */
  const AIR = KIND, TT = s => M.hot(s.r, s.way), PP = s => M.press(s.r, s.way), WW = s => M.work(s.r, s.way), part = r => (r < 1.05 ? '그대로' : `${num(r)}분의 1`), degC = T => `${num(T - 273)} ℃`;
  const hand = (g, x, y, k) => { pen.box(g, x - 20 * k, y - 62 * k, 40 * k, 50 * k, 12 * k, '#5b86c4'); pen.box(g, x - 33 * k, y - 26 * k, 66 * k, 32 * k, 13 * k, '#f0c39c'); for (let i = 0; i < 4; i++) { pen.box(g, x + (-31 + i * 15.6) * k, y - 8 * k, 14.6 * k, 22 * k, 7 * k, '#f5cfae'); pen.line(g, [[x + (-30.4 + i * 15.6 + 15) * k, y - 4 * k], [x + (-30.4 + i * 15.6 + 15) * k, y + 9 * k]], 'rgba(160,100,60,.35)', 1.2); } };
  const cotton = (g, x, y, a, b, burn, t) => { if (burn) { const s = g.createRadialGradient(x, y - b, 0, x, y - b, a * 2.2); s.addColorStop(0, 'rgba(255,240,170,.95)'); s.addColorStop(.4, 'rgba(255,170,60,.75)'); s.addColorStop(1, 'rgba(255,120,40,0)'); pen.dot(g, x, y - b, a * 2.2, s); } for (let i = 0; i < 7; i++) oval(g, x + (rnd(i, 1) - .5) * a * 1.3, y - b * (.5 + rnd(i, 2)), a * .42, b * .62, burn ? ['#ffb347', '#ff8c3a', '#ffd98a'][i % 3] : ['#ffffff', '#f4f6f8', '#e9edf1'][i % 3]); if (burn) for (let i = -1; i < 2; i++) flame(g, x + i * a * .5, y - b * .5, a / 42 * (i ? .8 : 1.1), t + i); };
  /* 투명한 통과 피스톤. v 는 남은 부피의 비, L 은 10 cm 의 길이 */
  const tube = (g, x, yb, L, w, v, T, m, o = {}) => {
    const k = m.small ? .5 : 1, wl = 7 * k, top = yb - L * v, burn = T >= M.BURN && o.burn !== 0; pen.box(g, x - w / 2 - wl - 12 * k, yb + 4 * k, w + (wl + 12 * k) * 2, 16 * k, 5 * k, '#8a6a3a'); pen.box(g, x - w / 2 - wl - 4 * k, yb - 2 * k, w + (wl + 4 * k) * 2, 9 * k, 3 * k, '#c79b52');
    g.save(); g.globalAlpha *= .9; pen.box(g, x - w / 2, top, w, yb - top, 0, heat(T).replace('rgb', 'rgba').replace(')', `,${clamp(.16 + (T - 300) / 900, .16, .7)})`)); g.restore();
    const n = m.small ? 9 : 16, r = (m.small ? 1.7 : 3.3), p = m.mem.ph || 0; g.save(); g.beginPath(); g.rect(x - w / 2, top, w, yb - top); g.clip(); for (let i = 0; i < n; i++) pen.dot(g, x - w / 2 + r + (w - r * 2) * tri(rnd(i, 3) + p * (rnd(i, 1) - .5)), top + r + max(0, yb - top - r * 2) * tri(rnd(i, 4) + p * (rnd(i, 2) - .5)), r, v < .3 && !burn ? 'rgba(255,255,255,.9)' : heat(T)); g.restore();
    if (o.cotton !== 0) cotton(g, x, yb, w * .32, min(8 * k, (yb - top) * .4), burn, m.t);
    for (const z of [-1, 1]) pen.box(g, x + z * (w / 2 + wl / 2) - wl / 2, yb - L - 8 * k, wl, L + 8 * k, 3 * k, 'rgba(150,180,206,.55)'); pen.line(g, [[x - w / 2 - wl * .5, yb - L], [x - w / 2 - wl * .5, yb - 8 * k]], 'rgba(255,255,255,.8)', 2 * k);
    if (o.rod !== 0) { const R = L * .98; pen.box(g, x - 7 * k, top - R, 14 * k, R, 3 * k, '#a9b6c2'); pen.box(g, x - 3 * k, top - R, 3 * k, R, 1, '#dfe6ec'); pen.box(g, x - 25 * k, top - R - 13 * k, 50 * k, 17 * k, 7 * k, '#8a4b2f'); if (o.hand) hand(g, x, top - R - 13 * k, k); }
    pen.box(g, x - w / 2 + .5, top - 13 * k, w - 1, 13 * k, 2 * k, '#4f5c69'); pen.box(g, x - w / 2 + .5, top - 5 * k, w - 1, 3 * k, 1, '#1f272e'); return {top, knob: top - (o.rod !== 0 ? L * .98 + 4 * k : 0)};
  };
  /* 누르는 때: 기다림 → 확 누름 → 머무름. 돌려주는 값은 남은 부피의 비 */
  const HOLD = 1, stroke = (m, r, slow, once) => { const D = slow ? 3 : .14, T = HOLD + D + 2.6, t = still ? 99 : once ? m.t : m.t % T, u = clamp((t - HOLD) / D, 0, 1); return {v: mix(1, 1 / r, slow ? u : u * u), u, on: u >= 1}; };
  const show1 = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, P = ui.tube === 2 ? stroke(m, 15, 0) : {v: 1, u: 0}, T = M.hot(1 / P.v), L = (Z.H - (small ? 50 : 100)) / 2.02, yb = Z.y1 - 24 * k, x = Z.x0 + Z.W * .24, tw = 58 * k; back(g, w, h); const G = tube(g, x, yb, L, tw, P.v, T, m, {hand: 1}); if (P.on && P.u === 1 && !still && m.t % 3.74 < 1.5) for (const d of [-1, 1]) pen.line(g, [[x + d * 54 * k, G.top - 6 * k], [x + d * 72 * k, G.top - 14 * k]], '#c98a5a', 3 * k);
    /* 바닥을 크게 본 모습 */
    const R = min(Z.H * .42, Z.W * .28), cx = Z.x1 - R - (small ? 4 : 20), cy = Z.y0 + Z.H * .48; for (const d of [-1, 1]) pen.line(g, [[x + tw * .7, yb - 8 * k + d * 8 * k], [cx - R * .8, cy + d * R * .6]], 'rgba(120,90,70,.45)', 1.6); g.save(); g.shadowColor = 'rgba(80,50,40,.25)'; g.shadowBlur = 12; pen.dot(g, cx, cy, R + 5 * k, '#fff'); g.restore(); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    const hot = clamp((T - 300) / 500, 0, 1), b = cy + R * .74, z = b - R * 1.5 * P.v * 15 / 1.6 * .8; pen.fade(g, cx - R, cy - R, R * 2, R * 2, lerp([232, 241, 251], [255, 214, 170], hot), lerp([214, 229, 246], [255, 170, 110], hot)); const ph = m.mem.ph || 0, t0 = max(cy - R, z); for (let i = 0; i < 26; i++) { const X = cx - R + R * 2 * tri(rnd(i, 3) + ph * (rnd(i, 1) - .5) * .4), Y = t0 + 6 + (b - t0 - 12) * tri(rnd(i, 4) + ph * (rnd(i, 2) - .5) * .5); mol(g, X, Y, (small ? 3.4 : 6.4), 1, heat(T), i + ph); }
    pen.box(g, cx - R, b, R * 2, R, 0, '#c79b52'); cotton(g, cx, b, R * .5, R * .2, T >= M.BURN, m.t); if (z > cy - R) { pen.box(g, cx - R, cy - R * 1.2, R * 2, z - cy + R * 1.2, 0, '#4f5c69'); pen.box(g, cx - R, z - 9 * k, R * 2, 5 * k, 0, '#1f272e'); } g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#d9b9a8'; g.lineWidth = 4 * k; g.stroke();
    pen.chip(g, P.on ? `${num(T)} K, 약 ${degC(T)}` : '300 K, 27 ℃', cx, Z.y1 - (small ? 8 : 12), small ? 14 : 20, {c: P.on ? TEMP : COLDT, W: w});
  };
  const COLDT = C.blue;
  /* 1 cm 씩 누를 때마다 오르는 온도 */
  const bits = (g, w, h, m) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, n = 9, D = 6.2, q = still ? n : clamp((m.t - .6) / D * n, 0, n), done = floor(q + 1e-6), len = 10 - q, T = M.hot(10 / len), L = (Z.H - (small ? 34 : 60)) / 2.02, x = Z.x0 + (small ? 32 : 66), yb = Z.y1 - 24 * k; back(g, w, h); tube(g, x, yb, L, 58 * k, len / 10, T, m, {});
    for (let i = 0; i <= 10; i++) pen.line(g, [[x + 40 * k, yb - L * i / 10], [x + (i % 5 ? 47 : 53) * k, yb - L * i / 10]], '#8b97a2', 1.4); if (!small) pen.text(g, `${trim(len, 0)} cm`, x + (small ? 40 : 78), yb - L * len / 10 - (small ? 0 : 6), small ? 13 : 16, {al: 'center', c: KIND, w: 600});
    const X = Z.x0 + (small ? 92 : 178), W = Z.x1 - X, H = Z.H - (small ? 0 : 6), l = X + (small ? 34 : 58), r = X + W - (small ? 8 : 20), t = Z.y0 + (small ? 16 : 32), b = Z.y0 + H - (small ? 22 : 40), Y = v => mix(b, t, (v - 280) / 500), cw = (r - l) / n; card(g, X, Z.y0, W, H, small ? 9 : 12);
    for (const v of [300, 500, 700]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#ebe4e1', 1.4); pen.text(g, v, l - (small ? 4 : 8), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, Y(M.BURN)], [r, Y(M.BURN)]], TEMP, small ? 1.6 : 2.4, [7, 5]); pen.text(g, small ? '솜이 타는 약 400 ℃' : '솜이 타는 온도, 약 400 ℃', l + (small ? 4 : 10), Y(M.BURN) - (small ? 9 : 14), small ? 13 : 16, {al: 'left', c: TEMP, w: 600});
    for (let i = 0; i < n; i++) { const a = M.hot(10 / (10 - i)), c = M.hot(10 / (9 - i)), f = clamp(q - i, 0, 1); if (f <= 0) break; const y = Y(mix(a, c, f)); pen.box(g, l + i * cw + cw * .1, y, cw * .8, max(2, Y(a) - y), small ? 2 : 4, heat(mix(a, c, f))); if (f >= 1) { pen.line(g, [[l + (i + .9) * cw, Y(c)], [l + min(n, i + 1.9) * cw, Y(c)]], 'rgba(90,70,60,.45)', 1.2, [3, 3]); if (!small || i % 2 === 0 || i > 6) pen.text(g, `+${num(c - a)}`, l + (i + .5) * cw, y - (small ? 8 : 13), small ? 13 : 16, {w: 600, c: heat(c)}); } }
    pen.text(g, small ? '1 cm씩 누를 때마다' : '1 cm씩 아홉 번 눌렀어요', (l + r) / 2, b + (small ? 11 : 20), small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, 'K', l - (small ? 4 : 8), Z.y0 + (small ? 10 : 18), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); if (done === n) pen.chip(g, `${num(M.hot(10))} K`, l + cw * (small ? 5.4 : 7), Y(M.hot(10)) + (small ? 2 : 4), small ? 13 : 18, {c: TEMP, al: 'right'});
  };
  const halves = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 6 : 26, cw = (Z.W - gap * 3) / 4, H = Z.H - (small ? 0 : 6), k = small ? .5 : 1; back(g, w, h);
    [1, 2, 4, 8].forEach((r, i) => { const T = M.hot(r), x = Z.x0 + i * (cw + gap), on = still ? 1 : ease((m.t - i * .9) / .5); g.save(); g.globalAlpha = .15 + .85 * on; card(g, x, Z.y0, cw, H, small ? 8 : 12); const L = H - (small ? 86 : 158), yb = Z.y0 + L + (small ? 18 : 36); tube(g, x + cw / 2, yb, L, min(cw * .42, 70), 1 / r, T, m, {rod: 0, cotton: 0}); pen.text(g, i ? part(r) : '처음', x + cw / 2, yb + (small ? 21 : 42), small ? 13 : 17, {halo: 0, c: KIND, w: 600}); pen.text(g, `${num(T)} K`, x + cw / 2, yb + (small ? 40 : 72), small ? 16 : 26, {halo: 0, w: 600, c: heat(T)}); pen.text(g, degC(T), x + cw / 2, yb + (small ? 57 : 98), small ? 13 : 16, {halo: 0, c: C.soft}); g.restore(); });
    for (let i = 0; i < 3; i++) if (still || m.t > (i + 1) * .9) { const x = Z.x0 + (i + 1) * (cw + gap) - gap / 2; pen.chip(g, '×1.32', x, Z.y0 + (small ? 14 : H - 84), small ? 13 : 17, {c: TEMP}); }
  };
  const versus = (g, w, h, m) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, L = (Z.H - (small ? 40 : 74)) / 2.02, yb = Z.y1 - 24 * k, T = 6.6, t = still ? 5 : m.t % T; back(g, w, h);
    [0, 1].forEach(sl => { const x = Z.x0 + Z.W * (.2 + sl * .5), u = sl ? clamp((t - .8) / 3.6, 0, 1) : clamp((t - .8) / .14, 0, 1), v = mix(1, 1 / 8, u), Th = M.hot(1 / v, sl); const G = tube(g, x, yb, L, 58 * k, v, Th, m, {hand: 1}); if (sl && u > .05 && u < 1 || sl && still) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const y = yb - (12 + i * 30) * k; if (y < G.top) break; pen.arrow(g, x + d * 42 * k, y, x + d * (42 + 34) * k, y, HEAT, 5 * k); }
      const X = x + (small ? 26 : 58), Y = Z.y0 + (small ? 14 : 34); pen.text(g, sl ? '천천히' : '확', X, Y, small ? 15 : 24, {al: 'left', w: 600}); if (u >= 1 || still) { pen.text(g, `${num(M.hot(8, sl))} K`, X, Y + (small ? 24 : 44), small ? 18 : 32, {al: 'left', w: 600, c: sl ? COLDT : TEMP}); pen.text(g, `${small ? '' : '받은 '}일 ${num(M.work(8, sl), 2)} J`, X, Y + (small ? 45 : 82), small ? 13 : 18, {al: 'left', c: WORK, w: 600}); if (sl) pen.text(g, small ? '모두 열로 나가요' : '모두 열로 빠져나가요', X, Y + (small ? 62 : 110), small ? 13 : 16, {al: 'left', c: HEATT, w: 600}); else pen.text(g, small ? '모두 분자에게' : '모두 분자에게 갔어요', X, Y + (small ? 62 : 110), small ? 13 : 16, {al: 'left', c: MOL, w: 600}); } });
  };
  /* 압력–부피 곡선: 단열이 더 가파르다 */
  const curves = (g, w, h, m) => {
    const {small} = m, Z = zone(m), W = Z.W * .6, H = Z.H - (small ? 0 : 6), l = Z.x0 + (small ? 26 : 50), r = Z.x0 + W - (small ? 10 : 22), t = Z.y0 + (small ? 24 : 44), b = Z.y0 + H - (small ? 24 : 42), X = v => mix(l, r, v / 10.6), Y = p => mix(b, t, p / 4.4), px = small ? 13 : 15, u = still ? 1 : ease((m.t - .5) / 2), v1 = mix(10, 5, u); back(g, w, h); card(g, Z.x0, Z.y0, W, H, small ? 9 : 12);
    for (const p of [1, 2, 3, 4]) { pen.line(g, [[l, Y(p)], [r, Y(p)]], '#efeae8', 1.3); pen.text(g, p, l - (small ? 4 : 8), Y(p), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, '압력 (기압)', Z.x0 + (small ? 6 : 12), Z.y0 + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600}); for (const v of [5, 10]) pen.text(g, v, X(v), b + (small ? 11 : 17), px, {halo: 0, c: C.soft}); pen.text(g, '부피 (cm³)', X(7.5), b + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    for (const [sl, c] of [[1, COLDT], [0, TEMP]]) { const P = (a, z) => Array.from({length: 41}, (_, i) => { const v = a + (z - a) * i / 40; return [X(v), Y(M.press(10 / v, sl))]; }).filter(p => p[1] > t - 2); pen.line(g, P(10, sl ? 2.4 : 3.5), sl ? 'rgba(35,96,196,.28)' : 'rgba(194,58,43,.28)', small ? 2 : 3); pen.line(g, P(10, v1), c, small ? 3 : 5); pen.dot(g, X(v1), Y(M.press(10 / v1, sl)), small ? 4 : 7, c); }
    pen.dot(g, X(10), Y(1), small ? 4 : 6.5, '#5d6a76'); if (u > .95) { pen.chip(g, '2.64', X(5) + (small ? 8 : 14), Y(2.64) - (small ? 8 : 12), small ? 13 : 18, {al: 'left', c: TEMP}); pen.chip(g, '2.00', X(5) - (small ? 8 : 14), Y(2) + (small ? 9 : 14), small ? 13 : 18, {al: 'right', c: COLDT}); } pen.text(g, '확', X(3.9), Y(4.1), small ? 14 : 19, {al: 'left', w: 600, c: TEMP}); pen.text(g, '천천히', X(2.3), Y(3.55), small ? 14 : 19, {al: 'right', w: 600, c: COLDT});
    /* 절반으로 눌린 두 통: 벽에 부딪치는 분자의 수는 같고 세기가 다르다 */
    const x0 = Z.x0 + W + (small ? 6 : 18), cw = Z.x1 - x0, hh = (H - (small ? 6 : 14)) / 2; [[1, '천천히', COLDT, '2배 자주'], [0, '확', TEMP, small ? '1.32배 세게도' : '2배 자주 × 1.32배 세게']].forEach(([sl, n, c, s], i) => { const y = Z.y0 + i * (hh + (small ? 6 : 14)); card(g, x0, y, cw, hh, small ? 8 : 12); const bw = cw * (small ? .56 : .5), bh = hh * .4, bx = x0 + (small ? 8 : 18), by = y + hh * .16, T = M.hot(2, sl); pen.box(g, bx, by, bw, bh, 3, heat(T + (sl ? 0 : 60)).replace('rgb', 'rgba').replace(')', ',.25)')); frame(g, bx, by, bw, bh, 3, '#9fb0bf', small ? 1.6 : 2.6); const q = m.mem.ph || 0; for (let j = 0; j < (small ? 9 : 14); j++) { const f = (rnd(j, 5) + q * .35 * (sl ? 1 : 1.15)) % 1, Y0 = by + bh * (.1 + .8 * rnd(j, 6)), fr = bw * (.1 + .85 * tri(f)), d = (f % 1) < .5 ? -1 : 1, L0 = (small ? 9 : 17) * (sl ? 1 : 1.32); pen.line(g, [[bx + fr - d * L0, Y0], [bx + fr, Y0]].map(p => [clamp(p[0], bx + 2, bx + bw - 2), p[1]]), c, small ? 1.4 : 2.4); pen.dot(g, bx + fr, Y0, small ? 2.2 : 4, c); }
      pen.text(g, n, bx + bw + (small ? 6 : 14), by + bh * .3, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c}); pen.text(g, `${sl ? '2.00' : '2.64'}`, bx + bw + (small ? 6 : 14), by + bh * .78, small ? 15 : 24, {al: 'left', halo: 0, w: 600, c}); pen.text(g, s, x0 + cw / 2, y + hh * .79, small ? 13 : 16, {halo: 0, c: C.ink}); });
  };
  /* 통과 온도 그래프 */
  const gf = m => { const {small} = m, Z = zone(m), k = small ? .5 : 1, L = (Z.H - (small ? 42 : 74)) / 2.02; return {Z, k, L, x: Z.x0 + (small ? 52 : 104), yb: Z.y1 - 24 * k, tw: 58 * k}; };
  const bench = (g, w, h, m) => {
    const {s, ui, small} = m, {Z, k, L, x, yb, tw} = gf(m), once = ui.wait === 0, P = once ? stroke(m, s.r, s.way, 1) : {v: 1 / s.r, on: 1}, live = ui.wait === 1 ? 1 : P.v, T = ui.wait === 1 ? 300 : M.hot(1 / P.v, s.way); back(g, w, h); const v = ui.wait === 1 ? 1 / s.r : P.v; tube(g, x, yb, L, tw, v, ui.wait === 1 ? 300 : T, m, {hand: !ui.k || m.hold !== 'r'}); if (s.way && s.r > 1.2 && !ui.hide) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const y = yb - (12 + i * 24) * k; if (y > yb - L * v || !i) pen.arrow(g, x + d * 42 * k, y, x + d * 72 * k, y, HEAT, 5 * k); }
    const X0 = Z.x0 + (small ? 108 : 216), W = Z.x1 - X0, H = Z.H - (small ? 0 : 6), l = X0 + (small ? 34 : 58), r = X0 + W - (small ? 12 : 24), t = Z.y0 + (small ? 22 : 40), b = Z.y0 + H - (small ? 24 : 42), X = q => mix(l, r, q / 10), Y = q => mix(b, t, (q - 250) / 700), px = small ? 13 : 15; card(g, X0, Z.y0, W, H, small ? 9 : 12);
    g.fillStyle = 'rgba(230,110,60,.1)'; g.fillRect(l, t, r - l, Y(M.BURN) - t); for (const q of [300, 500, 700, 900]) { pen.line(g, [[l, Y(q)], [r, Y(q)]], '#efeae8', 1.3); pen.text(g, q, l - (small ? 4 : 8), Y(q), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, t - 4], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, '온도 (K)', X0 + (small ? 6 : 12), Z.y0 + (small ? 10 : 18), px, {al: 'left', halo: 0, w: 600, c: TEMP}); for (const q of [0, 5, 10]) pen.text(g, q, X(q), b + (small ? 11 : 17), px, {halo: 0, c: C.soft}); pen.text(g, small ? '부피(cm³)' : '남은 부피 (cm³)', X(7.5), b + (small ? 11 : 17), px, {halo: 0, c: KIND});
    pen.line(g, [[l, Y(M.BURN)], [r, Y(M.BURN)]], TEMP, small ? 1.6 : 2.2, [7, 5]); pen.text(g, small ? '솜이 타는 온도' : '솜이 타는 온도 약 400 ℃', r - 4, Y(M.BURN) - (small ? 9 : 14), px, {al: 'right', c: TEMP, w: 600}); if (ui.hide && ui.wait !== 0) { pen.text(g, '?', (l + r) / 2, (Y(M.BURN) + b) / 2, small ? 28 : 54, {halo: 0, c: '#c7a79c', w: 600}); return; }
    const c = (a, z, sl) => Array.from({length: 61}, (_, i) => { const q = a + (z - a) * i / 60; return [X(q), Y(M.hot(10 / q, sl))]; }); pen.line(g, c(10, .625, 1 - s.way), 'rgba(120,132,145,.4)', small ? 1.8 : 2.4, [5, 5]); if (!small) { pen.text(g, s.way ? '확 누르면' : '천천히 누르면', X(5.2), Y(M.hot(10 / 5.2, 1 - s.way)) - 14, 15, {al: 'left', c: GREY}); } const q = 10 * live; pen.line(g, c(10, .625, s.way), s.way ? 'rgba(35,96,196,.25)' : 'rgba(194,58,43,.25)', small ? 2 : 3); pen.line(g, c(10, max(.62, q), s.way), s.way ? COLDT : TEMP, small ? 3 : 5); const p = [X(q), Y(M.hot(10 / q, s.way))]; pen.dot(g, ...p, small ? 5 : 8, '#fff'); pen.dot(g, ...p, small ? 3.8 : 6, s.way ? COLDT : TEMP); if (P.on) pen.chip(g, `${num(T)} K, ${degC(T)}`, p[0] + (small ? 9 : 16), clamp(p[1] - (s.way ? 20 : 0), t + 8, b - 10), small ? 13 : 18, {al: 'left', c: s.way ? COLDT : TEMP, W: w});
    if (ui.k) pen.knob(g, x, m.mem.kn = yb - L * v - L * .98 - 4 * k, KIND, 'y', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
  };
  /* 디젤 엔진의 실린더 */
  const diesel = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, on = ui.oil === 2, T0 = 4.6, t = still ? 3 : m.t % T0, u = on ? ease((t - .5) / 1) : 0, back0 = on && !still ? ease((t - 3.4) / 1) : 0, V = mix(1, 1 / 16, u - back0), cx = Z.x0 + Z.W * .34, cw = min(Z.W * .3, 210), top = Z.y0 + (small ? 34 : 64), L = Z.y1 - top - 62 * k, y = top + L * V, T = M.hot(1 / V), fire = on && u >= 1 && back0 <= .5; back(g, w, h, '#eef1f5', '#fbf8f5');
    pen.box(g, cx - cw / 2 - 26 * k, top - 22 * k, cw + 52 * k, L + 66 * k, 8 * k, '#8d99a5'); pen.box(g, cx - cw / 2 - 18 * k, top - 14 * k, 12 * k, L + 50 * k, 4, '#9ecbe8'); pen.box(g, cx + cw / 2 + 6 * k, top - 14 * k, 12 * k, L + 50 * k, 4, '#9ecbe8'); pen.box(g, cx - cw / 2, top, cw, L + 44 * k, 0, '#eef2f5'); pen.box(g, cx - cw / 2, top, cw, max(4, y - top), 0, fire ? '#ffb45a' : heat(T).replace('rgb', 'rgba').replace(')', ',.45)')); const ph = m.mem.ph || 0; if (y - top > 16 * k) for (let i = 0; i < 18; i++) pen.dot(g, cx - cw / 2 + cw * (.04 + .92 * tri(rnd(i, 3) + ph * (rnd(i, 1) - .5))), top + 5 * k + (y - top - 10 * k) * tri(rnd(i, 4) + ph * (rnd(i, 2) - .5)), 4 * k + .4, heat(T));
    if (fire) { for (let i = -4; i <= 4; i++) pen.line(g, [[cx, top + 1], [cx + i * cw * .11, top + (y - top) * .8]], i % 2 ? '#fff2c0' : '#ff7a2f', 4 * k); const s = g.createRadialGradient(cx, top + 8, 0, cx, top + 8, cw * .6); s.addColorStop(0, 'rgba(255,240,180,.8)'); s.addColorStop(1, 'rgba(255,140,50,0)'); g.save(); g.beginPath(); g.rect(cx - cw / 2, top, cw, y - top); g.clip(); pen.dot(g, cx, top + 8, cw * .6, s); g.restore(); }
    pen.box(g, cx - 10 * k, top - 58 * k, 20 * k, 52 * k, 4 * k, '#c79b52'); pen.area(g, [[cx - 10 * k, top - 8 * k], [cx + 10 * k, top - 8 * k], [cx, top + 7 * k]], '#a87f3a'); const s = g.createLinearGradient(0, y, 0, y + 40 * k); s.addColorStop(0, '#c9d3db'); s.addColorStop(1, '#6f7c88'); pen.box(g, cx - cw / 2 + 2, y, cw - 4, 40 * k, 4 * k, s); for (const d of [10, 20]) pen.line(g, [[cx - cw / 2 + 2, y + d * k], [cx + cw / 2 - 2, y + d * k]], '#53606c', 3 * k); pen.line(g, [[cx, y + 34 * k], [cx + sin(V * PI) * 26 * k, h + 6]], '#6f7c88', 22 * k);
    const X = cx + cw / 2 + 48 * k, px = small ? 13 : 18; pen.text(g, small ? '연료를 뿜는 곳' : '연료를 뿜는 곳, 불꽃 없음', cx + 22 * k, top - (small ? 22 : 42), small ? 13 : 16, {al: 'left', c: '#8a6410', w: 600}); if (on && u >= 1 || !on) { pen.chip(g, on ? '909 K' : '300 K', X, Z.y0 + Z.H * .34, small ? 18 : 32, {al: 'left', c: on ? TEMP : COLDT}); pen.text(g, on ? '약 640 ℃' : '들이마신 공기', X + 6 * k, Z.y0 + Z.H * .34 + (small ? 27 : 50), px, {al: 'left', c: C.ink}); pen.text(g, on ? '저절로 불이 붙어요' : '16분의 1로 누르면?', X + 6 * k, Z.y0 + Z.H * .34 + (small ? 48 : 84), px, {al: 'left', c: on ? HEATT : KIND, w: 600}); }
  };
  /* 샴페인 병목의 안개 */
  const bottle = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, on = ui.cork === 2, T0 = 4.4, t = still ? 1.9 : m.t % T0, q = max(0, t - .9), cx = Z.x0 + Z.W * .36, yb = Z.y1 + 60 * k, nw = 30 * k, bw = 88 * k, ny = Z.y0 + Z.H * .42, sh = ny + 96 * k; pen.fade(g, 0, 0, w, h, '#c9d5e8', '#f3f0ee');
    const G0 = g.createLinearGradient(cx - bw, 0, cx + bw, 0); G0.addColorStop(0, '#1f5a3c'); G0.addColorStop(.3, '#4a9268'); G0.addColorStop(.45, '#2c6e4a'); G0.addColorStop(1, '#174731'); g.beginPath(); g.moveTo(cx - nw, ny); g.lineTo(cx - nw, sh - 40 * k); g.bezierCurveTo(cx - nw, sh + 24 * k, cx - bw, sh + 34 * k, cx - bw, sh + 110 * k); g.lineTo(cx - bw, yb); g.lineTo(cx + bw, yb); g.lineTo(cx + bw, sh + 110 * k); g.bezierCurveTo(cx + bw, sh + 34 * k, cx + nw, sh + 24 * k, cx + nw, sh - 40 * k); g.lineTo(cx + nw, ny); g.closePath(); g.fillStyle = G0; g.fill(); pen.box(g, cx - nw - 5 * k, ny - 4 * k, nw * 2 + 10 * k, 15 * k, 4 * k, '#d9b04a'); pen.box(g, cx - nw - 2 * k, ny + 11 * k, nw * 2 + 4 * k, 46 * k, 2, '#e3c169'); if (sh + 130 * k < h) pen.box(g, cx - bw + 6 * k, sh + 126 * k, bw * 2 - 12 * k, 90 * k, 4, '#f4ead2');
    const pop = q > 0 ? min(1, q * 2.4) : 0, ky = ny - 8 * k - pop * (ny - Z.y0 - 46 * k), kx = cx + pop * 34 * k; if (q > 0 && q < 3) for (let i = 0; i < 26; i++) { const a = -PI / 2 + (rnd(i, 1) - .5) * 1.5, R = (.25 + rnd(i, 2) * .8) * min(1, q * 1.5) * 150 * k; g.save(); g.globalAlpha = clamp(1.1 - q / 3, 0, 1) * .85; pen.dot(g, cx + cos(a) * R + sin(q * 2 + i) * 6 * k, ny - 6 * k + sin(a) * R * .86, (12 + rnd(i, 3) * 20) * k * (.6 + min(1, q) * .6), on ? '#ffffff' : '#f7f9fc'); g.restore(); }
    g.save(); g.translate(kx, ky); g.rotate(pop * 1.1); pen.box(g, -24 * k, -34 * k, 48 * k, 22 * k, 9 * k, '#d8b283'); pen.box(g, -19 * k, -16 * k, 38 * k, 30 * k, 4 * k, '#c79b66'); g.restore(); const X = cx + (small ? 58 : 138); if (on) { pen.chip(g, '20 ℃, 7.5기압', X, Z.y0 + Z.H * .62, small ? 14 : 20, {al: 'left', c: COLDT}); pen.text(g, '병 속의 이산화 탄소', X + 4, Z.y0 + Z.H * .62 + (small ? 22 : 34), small ? 13 : 16, {al: 'left', c: C.soft}); pen.arrow(g, X + 40 * k, Z.y0 + Z.H * .54, X + 40 * k, Z.y0 + Z.H * .38, WORK, 7 * k); pen.chip(g, '약 −90 ℃', X, Z.y0 + Z.H * .26, small ? 17 : 28, {al: 'left', c: COLDT}); pen.text(g, '확 부푼 순간', X + 4, Z.y0 + Z.H * .26 - (small ? 23 : 38), small ? 13 : 16, {al: 'left', c: C.soft}); } else pen.text(g, '하얀 김의 정체는?', X, Z.y0 + Z.H * .4, small ? 16 : 26, {al: 'left', w: 600});
  };

  const squash = {
    k: '단열 압축', nick: '단열 압축',
    s: {r: 8, way: 0}, b: {r: 1, way: 0}, act: 'r', cols: '1fr 1.05fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '공기의 부피', u: '', min: 1, max: 16, step: 1, x0: 1, c: KIND, fmt: part, tag: () => ''},
      way: {i: 1, at: [0, 1], n: '누르는 빠르기', opts: ['확', '천천히'], c: C.ink, tag: () => ''},
      W: {at: [1, .5], n: '공기가 받은 일', u: 'J', d: 2, c: WORK, f: WW, tag: () => '', e: s => (s.r < 1.05 ? '아직 누르지 않았어요' : s.way ? '모두 열로 빠져나가요' : '모두 분자에게 가요')},
      T: {at: [2, 0], n: '나중 온도', u: 'K', c: TEMP, f: TT, lo: () => 0, e: s => (s.way ? '300 K 그대로' : `300 × ${tint(KIND, num(s.r))}<sup>0.4</sup>, 섭씨 ${num(TT(s) - 273)}도`)},
      P: {at: [2, 1], n: '나중 압력', u: '기압', d: 2, fmt: v => (v < 9.95 ? trim(v, 2) : num(v, 1)), c: MOL, f: PP, tag: () => '', e: s => `${tint(KIND, num(s.r))} × ${tint(TEMP, num(TT(s)))} ÷ 300`},
    },
    l: [['r', 'W', '깊이 누를수록'], ['way', 'W'], ['W', 'T', '열이 나가지 못하면'], ['W', 'P']],
    steps: [
      {
        k: '예상', h: '솜을 넣고 피스톤을<br>확 누르면 어떻게 될까요?', p: '투명한 통에 27 ℃ 공기와 솜 조각이 들어 있어요. 불도 전기도 없어요. 손으로 눌러 부피를 15분의 1로 줄여요.',
        s: {r: 1, way: 0}, show: [], fix: 1, ui: {tube: 1}, ask: ['아무 일도 없다', '조금 따뜻해진다', '솜에 불이 붙는다'],
        a: {h: '손으로 눌렀을 뿐인데<br>불이 붙어요', s: {r: 15}, show: ['T'], ui: {tube: 2}, p: ['누르는 일도 에너지예요. 공기가 순식간에 솜이 타는 약 400 ℃를 넘어서 불이 붙어요.', '조금이 아니라 계산으로는 약 610 ℃까지 올라요. 솜은 약 400 ℃면 저절로 타요.', '맞아요. 계산으로는 약 610 ℃까지 올라요. 솜은 약 400 ℃면 저절로 타요.']},
        go: '왜 이렇게 뜨거워질까요?',
      },
      {
        k: '1 cm씩', h: '1 cm 누를 때마다<br>한 일이 온도로 쌓여요', p: '확 누르면 열이 빠져나갈 틈이 없어요. 한 일이 모두 분자를 빠르게 해요. 누를수록 압력이 세지니 똑같은 1 cm라도 뒤로 갈수록 훨씬 많이 올라요.',
        s: {r: 10, way: 0}, show: ['W', 'T'], lit: ['r', 'W', 'T'], fix: 1, ui: {bits: 1},
      },
      {
        k: '절반', h: '부피가 절반이 될 때마다<br>온도는 1.32배가 돼요', p: '잘게 나눈 것을 모두 이으면 규칙이 나와요. 공기는 2<sup>0.4</sup> = 1.32배씩이에요. 0.4는 피스톤 컵 둘을 분자 컵 다섯으로 나눈 값이에요. <b>T₂ = T₁(V₁/V₂)<sup>0.4</sup></b>',
        s: {r: 8, way: 0}, show: ['W', 'T'], lit: ['r', 'T'], fix: 1, ui: {halves: 1},
      },
      {
        k: '천천히', h: '천천히 누르면<br>온도가 그대로예요', p: '똑같이 8분의 1로 눌렀어요. 천천히 누르면 받은 일이 벽으로 다 빠져나가요. 열이 드나들지 못하게 누르는 것을 <b>단열 압축</b>, 온도가 그대로인 것을 등온 압축이라고 해요.',
        s: {r: 8, way: 1}, act: 'way', show: ['W', 'T'], lit: ['way', 'W', 'T'], fix: 1, ui: {versus: 1},
      },
      {
        k: '가파름', h: '확 누르면 압력이<br>더 가파르게 올라요', p: '부피가 절반이면 벽에 2배 자주 부딪쳐요. 확 누를 때는 1.32배 뜨거워지기까지 해서 압력이 2 × 1.32 = 2.64배예요. <b>PV<sup>1.4</sup></b>이 그대로예요.',
        s: {r: 2, way: 0}, show: ['W', 'T', 'P'], lit: ['r', 'T', 'P'], fix: 1, ui: {curves: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.r < 1.05 ? '피스톤을 아래로<br>눌러 보세요' : s.way ? `천천히 ${part(s.r)}로 눌러도<br>27 ℃ 그대로예요` : `${part(s.r)}로 확 누르면<br>${degC(TT(s))}가 돼요`), p: '손잡이를 끌거나 아래 막대로 눌러 보세요. 공기의 양은 10 cm³이고 새지 않는다고 봐요. 이원자 기체라서 <b>TV<sup>0.4</sup></b>이 그대로예요.',
        s: {r: 5, way: 0}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '불이 붙을 만큼만<br>가장 얕게 눌러 보세요', p: '솜은 약 400 ℃, 673 K이면 타요. 300 K인 공기를 몇 분의 1로 눌러야 할까요? 절반마다 1.32배예요.',
            s: {r: 2, way: 0}, b: {r: 2, way: 0}, show: [], fix: ['way'], ui: {wait: 1, hide: 1}, btn: '확 누르기', throw: () => HOLD + 1.6, ok: m => m.s.r === 8, after: {wait: 0},
            yes: '맞았어요. 8분의 1이에요', yp: '300 → 396 → 522 → 689 K이에요. 절반을 세 번 하면 673 K을 넘어요. 7분의 1이면 653 K이라 조금 모자라요.',
            no: ({s}) => (s.r < 8 ? `${num(TT(s))} K, 약 ${degC(TT(s))}까지만 올라 불이 붙지 않았어요.` : `${num(TT(s))} K이라 불은 붙었어요. 더 얕게 눌러도 붙어요.`),
          },
          {
            h: '디젤 엔진은 불꽃 없이<br>어떻게 연료를 태울까요?', p: '300 K인 공기를 16분의 1로 확 누른 뒤 연료를 뿜어요. 누른 공기는 몇 K일까요?',
            s: {r: 16, way: 0}, b: {r: 16, way: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {oil: 1}, after: {oil: 2}, then: m => { m.t = 0; }, ask: ['396 K', '909 K', '4800 K'], ok: 1,
            yes: '맞았어요. 909 K이에요', yp: '16은 2를 네 번 곱한 수예요. 300 × 1.32 × 1.32 × 1.32 × 1.32 = 909 K이에요. 뿜은 연료가 닿자마자 저절로 타요.',
            why: ['절반으로 한 번 눌렀을 때의 온도예요. 16분의 1은 절반을 몇 번 한 것일까요?', '', '부피가 16분의 1이니 온도도 16배라고 본 값이에요. 압력도 함께 커져요.'],
          },
          {
            h: '샴페인 병을 딸 때<br>병목에 왜 하얀 김이 생길까요?', p: '병 속에는 이산화 탄소가 20 ℃에서 약 7.5기압으로 눌려 있어요.',
            s: {r: 8, way: 0}, b: {r: 8, way: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cork: 1}, after: {cork: 2}, then: m => { m.t = 0; }, ask: ['속의 물이 끓어서', '마찰로 뜨거워져서', '기체가 확 부풀며 식어서'], ok: 2,
            yes: '맞았어요. 확 부풀며 식어요', yp: '이번에는 기체가 바깥을 밀어내며 일을 해요. 열이 들어올 틈이 없으니 분자의 에너지를 써서 약 −90 ℃까지 식어요. 둘레의 수증기가 얼어붙어 하얗게 보여요. 구름도 이렇게 생겨요.',
            why: ['병은 뜨겁지 않아요. 김이 꼭 뜨거운 데서만 생기는 것은 아니에요.', '마개가 빠지는 마찰로는 병목의 기체가 데워지지 않아요.', ''],
          },
        ],
      },
    ],
    enter(m) { const q = m.mem; q.ph = q.ph || 0; },
    touch() {},
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e * 1.1; },
    knobs(m) { if (!m.ui.k) return []; const {k, L, x, yb} = gf(m); return [{id: 'r', x, y: yb - L / m.s.r - L * .98 - 4 * k, r: 36}]; },
    pull(m, id, x, y) { const {k, L, yb} = gf(m), v = clamp((yb - y - L * .98 - 4 * k) / L, 1 / 16, 1); m.set({r: clamp(round(1 / v), 1, 16)}, 'r'); },
    draw(g, w, h, m) { const {ui} = m; if (ui.tube) show1(g, w, h, m); else if (ui.bits) bits(g, w, h, m); else if (ui.halves) halves(g, w, h, m); else if (ui.versus) versus(g, w, h, m); else if (ui.curves) curves(g, w, h, m); else if (ui.oil) diesel(g, w, h, m); else if (ui.cork) bottle(g, w, h, m); else bench(g, w, h, m); },
  };
  Flow.add('G1-14', {parts: [molar, squash]});
})();
