/* G1-13 분자의 속력 분포: ① 똑같은 빠르기로 출발한 분자들이 부딪치며 퍼진 분포가 된다 ② 문턱보다 빠른 꼬리(달을 떠나는 분자).
   상자 속 공은 3차원으로 실제로 부딪치게 셈한다. 공의 크기는 크게, 빠르기는 아주 느리게 그렸다. 계산은 G1-13-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_13;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, log10} = Math, TAU = PI * 2;
  const HEAT = C.orange, HEATT = C.orangeT, MASS = '#7b5a2e', PEAK = C.plum, MEAN = C.blue, ROOT = C.green, GREY = '#76838f', FAST = C.red, COLD = C.blue;
  const at = (g, x, y, s, f, a = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(80,45,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const back = (g, w, h, a = '#fce9e3', b = '#fffaf7') => pen.fade(g, 0, 0, w, h, a, b);
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  /* 빠르기에 따른 색: 느리면 파랑, 빠르면 붉은색. k = 1 이 제곱평균제곱근 속력 */
  const hue = k => { const a = [58, 118, 205], b = [170, 84, 160], c = [216, 58, 34], [p, q, z] = k < 1 ? [a, b, clamp((k - .25) / .75, 0, 1)] : [b, c, clamp((k - 1) / .9, 0, 1)]; return `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], z))).join()})`; };

  /* ══ 1. 분포 ══ */
  const GAS = ['헬륨', '질소', '제논'], MOL = [.004, .028, .131], AXIS = [6000, 2400, 1200], TICK = [[2000, 4000], [500, 1000, 1500, 2000], [400, 800]];
  const U = s => M.vp(s.T, MOL[s.g]), curve = (v, T, k) => { const u = M.vp(T, k); return M.pdf(v / u) / u; };
  const LINE = Array.from({length: 100}, (_, i) => M.pick((i + .5) / 100)), K0 = sqrt(2 / 3);

  /* 유리 상자 속의 공들. 깊이는 크기와 자리로 나타낸다 */
  const cell = (g, x, y, w, h, m, o = {}) => {
    const G = m.mem.G, {small} = m, dx = w * .1, dy = h * .1, S = z => 1 - .2 * z / G.L[2], X = (p, z) => x + w / 2 + (p / G.L[0] - .5) * w * S(z), Y = (p, z) => y + h / 2 + (p - .5) * h * S(z), lw = small ? 1.6 : 2.4;
    pen.box(g, x, y, w, h, 4, 'rgba(255,255,255,.78)');
    pen.box(g, x + dx, y + dy, w - dx * 2, h - dy * 2, 2, 'rgba(228,236,246,.8)');
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) pen.line(g, [[x + a * w, y + b * h], [x + dx + a * (w - dx * 2), y + dy + b * (h - dy * 2)]], '#b7c4d2', lw * .7);
    frame(g, x + dx, y + dy, w - dx * 2, h - dy * 2, 2, '#c3cfdb', lw * .7);
    const R = G.r * w / G.L[0];
    G.P.map((p, i) => [p[2], i]).sort((a, b) => b[0] - a[0]).forEach(([z, i]) => {
      const p = G.P[i], v = G.V[i], k = G.speed(i), a = X(p[0], z), b = Y(p[1], z), r = max(1.8, R * S(z) * .82), l = o.arrow ? R * 1.9 : R * 1.5, c = hue(k);
      pen.line(g, [[a - v[0] * l, b - v[1] * l], [a, b]], c.replace('rgb', 'rgba').replace(')', ',.34)'), r * .9);
      if (G.t - G.last[i] < .06 && !o.rest) pen.dot(g, a, b, r * 1.75, 'rgba(255,206,84,.55)');
      pen.ball(g, a, b, r, c);
    });
    frame(g, x, y, w, h, 4, '#8fa3b8', lw);
  };
  /* 그래프 판. top 은 세로축 끝의 높이 */
  const axes = (g, x, y, w, h, m, ax, tick, top, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = x + (small ? 12 : 22), r = x + w - (small ? 10 : 22), b = y + h - (small ? 24 : 40), t = y + (small ? 24 : 44); card(g, x, y, w, h, small ? 9 : 12);
    const X = v => l + (r - l) * v / ax, Y = f => b - (b - t) * f / top; pen.line(g, [[l, t - (small ? 1 : 6)], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8);
    for (const v of tick) { if (small && tick.length > 3 && v % 1000) continue; pen.line(g, [[X(v), b], [X(v), b + 4]], '#8b97a2', 1.4); pen.text(g, num(v), X(v), b + (small ? 11 : 16), px, {halo: 0, c: C.soft}); }
    pen.text(g, o.up || '분자의 수', x + (small ? 8 : 14), y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600}); pen.text(g, 'm/s', r + (small ? 5 : 12), b + (small ? 11 : 16), px, {al: 'right', halo: 0, c: C.soft});
    return {X, Y, l, r, t, b, px};
  };
  const path = (K, ax, f, n = 90) => Array.from({length: n + 1}, (_, i) => { const v = ax * i / n; return [K.X(v), K.Y(f(v))]; });

  /* 상자 속 분자를 속력마다 센 막대 */
  const bars = (g, x, y, w, h, m, o) => {
    const {small} = m, u = M.vp(300, .028), ax = 1500, K = axes(g, x, y, w, h, m, ax, [500, 1000], o.one ? 4.2 / u : 1.12 / u), H = m.mem.H || []; g.save(); g.beginPath(); g.rect(K.l, K.t - 8, K.r - K.l, K.b - K.t + 8); g.clip();
    H.forEach((f, i) => { const a = K.X(i * .25 * u), b = K.X((i + 1) * .25 * u), t = K.Y(f / u); if (f > .002) pen.box(g, a + 1, t, b - a - 2, K.b - t, small ? 2 : 4, hue((i + .5) * .25 * K0)); });
    if (o.curve) pen.line(g, path(K, ax, v => curve(v, 300, .028)), C.ink, small ? 2.4 : 3.6); g.restore();
    if (o.peak) { pen.line(g, [[K.X(u), K.Y(curve(u, 300, .028))], [K.X(u), K.b]], PEAK, small ? 1.8 : 2.6, [5, 4]); pen.chip(g, `${num(u)} m/s`, K.X(u) + (small ? 8 : 16), K.Y(curve(u, 300, .028)) - (small ? 10 : 16), small ? 13 : 17, {al: 'left', c: PEAK}); }
    return K;
  };
  const watch = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), bw = Z.W * .5; back(g, w, h); const bh = min(Z.H - (small ? 22 : 40), bw * .9), y = Z.y0 + (Z.H - (small ? 20 : 34) - bh) / 2; cell(g, Z.x0 + (small ? 2 : 4), y, bw - (small ? 4 : 10), bh, m, {arrow: ui.sim === 1, rest: ui.sim === 1});
    pen.text(g, ui.sim === 1 ? '모두 517 m/s, 방향만 제각각' : small ? '파랑은 느리고 빨강은 빨라요' : '파란 분자는 느리고 붉은 분자는 빨라요', Z.x0 + bw / 2, y + bh + (small ? 12 : 22), small ? 13 : 16, {c: C.soft});
    const x = Z.x0 + bw + (small ? 6 : 18), K = bars(g, x, Z.y0, Z.x1 - x, Z.H - (small ? 0 : 6), m, {one: ui.sim === 1 || !ui.curve && (m.t < 1.2 && !still), curve: ui.curve, peak: ui.curve});
    if (ui.sim === 1) pen.text(g, small ? '한 칸에 모두' : '한 칸에 모두 모여 있어요', (K.l + K.r) / 2, K.t + 4, small ? 13 : 17, {w: 600, c: PEAK});
  };
  /* 비껴 부딪친 두 분자: 맞닿은 방향의 빠르기만 서로 바꾼다 */
  const bump = (g, w, h, m) => {
    const {small} = m, Z = zone(m); back(g, w, h); const k = small ? .5 : 1, r = 38 * k, tw = Z.W * (small ? .36 : .3), cx = Z.x0 + (Z.W - tw) * .43, cy = Z.y0 + Z.H * .62, T = 5, t = still ? 3 : m.t % T, V = 118 * k, q = t - 1.7, A = [71, 116, 214], hot = '#d8542f';
    const e = min(q, (cy - Z.y0 - r - 62 * k) / V), a = q < 0 ? [cx - r + q * V, cy] : [cx - r, cy], b = q < 0 ? [cx + r, cy - q * V] : [cx + r + e * V, cy - e * V], mid = hue(1);
    pen.line(g, [[Z.x0 + 6, cy], [cx - r, cy]], '#d9c4c0', 2, [6, 6]); pen.line(g, [[cx + r, Z.y1 - 4], [cx + r, cy], [cx + r + cy - Z.y0 - 8, Z.y0 + 8]], '#d9c4c0', 2, [6, 6]);
    if (q > 0 && q < .5) for (let i = 0; i < 8; i++) { const z = i / 8 * TAU + .2; pen.line(g, [[cx + cos(z) * r * .5, cy + sin(z) * r * .5], [cx + cos(z) * r * (.7 + q * 1.4), cy + sin(z) * r * (.7 + q * 1.4)]], `rgba(240,160,40,${1 - q * 2})`, 4 * k); }
    pen.ball(g, a[0], a[1], r, q < 0 ? mid : hue(0)); pen.ball(g, b[0], b[1], r, q < 0 ? mid : hue(1.8));
    const px = small ? 13 : 18, L = 62 * k;
    if (q < 0) { pen.arrow(g, a[0] + r, a[1], a[0] + r + L, a[1], mid, 7 * k); pen.arrow(g, b[0], b[1] - r, b[0], b[1] - r - L, mid, 7 * k); pen.chip(g, '500 m/s', max(Z.x0 + 40 * k + 14, a[0]), a[1] - r - (small ? 13 : 22), px, {c: mid}); pen.chip(g, '500 m/s', b[0] + r + (small ? 8 : 14), min(b[1], Z.y1 - 14), px, {al: 'left', c: mid}); }
    else { pen.arrow(g, b[0] + r * .72, b[1] - r * .72, b[0] + r * .72 + L, b[1] - r * .72 - L, hot, 7 * k); pen.chip(g, '0 m/s', a[0] - (small ? 0 : 8), a[1] + r + (small ? 14 : 24), px, {c: COLD}); pen.chip(g, '707 m/s', b[0] - r - (small ? 4 : 8), max(Z.y0 + 14, b[1] + r * .2), px, {al: 'right', c: FAST}); }
    /* 운동 에너지는 합이 그대로 */
    const x = Z.x1 - tw, H = Z.H - (small ? 0 : 6); card(g, x, Z.y0, tw, H, small ? 9 : 12); pen.text(g, '운동 에너지', x + tw / 2, Z.y0 + (small ? 15 : 28), small ? 13 : 17, {halo: 0, w: 600}); const bw = tw * .27, yb = Z.y0 + H - (small ? 24 : 40), u = (yb - Z.y0 - (small ? 36 : 66)) / 2, p = ease(q / .3);
    [['전', 1, 1, 1], ['후', 0, 2, p]].forEach(([n, i, j, on], z) => { const X = x + tw * (.28 + z * .44) - bw / 2; g.save(); g.globalAlpha = on; if (i) pen.box(g, X, yb - u * i, bw, u * i - 1, 4, mid); pen.box(g, X, yb - u * (i + j), bw, u * j - 1, 4, z ? hot : mid); for (const [v, y] of z ? [[2, yb - u]] : [[1, yb - u * .5], [1, yb - u * 1.5]]) pen.text(g, v, X + bw / 2, y, small ? 15 : 22, {halo: 0, c: '#fff', w: 600}); g.restore(); pen.text(g, n, X + bw / 2, yb + (small ? 12 : 20), small ? 13 : 16, {halo: 0, c: C.soft}); });
  };

  /* 분자 100개를 속력대로 세우기. 한 개가 언제나 1% 라서 쌓은 넓이는 늘 같다 */
  const heap = (g, x, y, w, h, m, o = {}) => {
    const {s, b, small, mem} = m, T = s.T, k = MOL[s.g], ax = AXIS[s.g], top = .87 / min(M.vp(200, k), M.vp(300, .028)), K = axes(g, x, y, w, h, m, ax, TICK[s.g], o.top ? .87 / o.top : top, {up: small ? '분자 100개' : '분자 100개를 속력대로 세웠어요'}), tp = o.top ? .87 / o.top : top;
    const d = sqrt((K.r - K.l) * (K.b - K.t) / (100 * ax * tp)), dv = d / (K.r - K.l) * ax, n = {}, u = M.vp(T, k), ps = mem.ps = mem.ps && mem.ps.key === s.g + '|' + w ? mem.ps : Object.assign([], {key: s.g + '|' + w});
    if (o.ghost && (b.T !== T || b.g !== s.g)) { const B = MOL[b.g], q = path(K, ax, v => curve(v, b.T, B), 140); pen.area(g, [...q, [K.r, K.b], [K.l, K.b]], 'rgba(120,132,145,.17)'); pen.line(g, q, '#9aa6b1', small ? 1.6 : 2.4); }
    if (!o.bare) LINE.forEach((v, i) => { const c = floor(v * u / dv), j = n[c] = (n[c] || 0) + 1, X = K.l + (c + .5) * d, Y = K.b - (j - .5) * d, p = ps[i] || (ps[i] = [X, Y]); if (still) { p[0] = X; p[1] = Y; } else { p[0] += (X - p[0]) * .16; p[1] += (Y - p[1]) * .16; } if (p[0] < K.r + d) pen.ball(g, p[0], p[1], d * .47, hue(v * K0)); });
    pen.line(g, path(K, ax, v => curve(v, T, k), 140), C.ink, small ? 2 : 3);
    if (o.peak !== 0) { pen.line(g, [[K.X(u), K.Y(curve(u, T, k))], [K.X(u), K.b]], PEAK, small ? 1.6 : 2.4, [5, 4]); pen.chip(g, `${num(u)} m/s`, K.X(u) + (small ? 6 : 12), max(K.t + 2, K.Y(curve(u, T, k)) - (small ? 11 : 16)), small ? 13 : 17, {al: 'left', c: PEAK, W: m.w}); }
    if (o.ghost && o.old && !small) pen.text(g, `${GAS[b.g]} ${num(b.T)} K`, K.X(M.vp(b.T, MOL[b.g])) + 34, K.Y(curve(M.vp(b.T, MOL[b.g]), b.T, MOL[b.g])) - 6, 15, {al: 'left', c: GREY, w: 600});
    return K;
  };
  /* 곡선 모양으로 오린 판자를 평균 자리에서 받친다 */
  const board = (g, w, h, m) => {
    const {small} = m, Z = zone(m), ax = 1400, u = M.vp(300, .028), a = M.mean(300, .028), r = M.rms(300, .028), l = Z.x0 + (small ? 10 : 30), R = Z.x1 - (small ? 10 : 30), yb = Z.y0 + Z.H * (small ? .66 : .7), H = yb - Z.y0 - (small ? 32 : 58), X = v => l + (R - l) * v / ax, Y = v => yb - H * M.pdf(v / u) / M.pdf(1), sw = still ? 0 : sin(m.t * 1.6) * .012 * Math.exp(-m.t / 5), px = small ? 13 : 17; back(g, w, h);
    const F = X(a), foot = Z.y1 - (small ? 22 : 34); pen.box(g, Z.x0, foot, Z.W, small ? 5 : 9, 3, '#c9a27a'); pen.area(g, [[F, yb + 3], [F - 26 * (small ? .6 : 1), foot], [F + 26 * (small ? .6 : 1), foot]], MEAN);
    g.save(); g.translate(F, yb); g.rotate(sw); g.translate(-F, -yb); const P = Array.from({length: 90}, (_, i) => { const v = ax * i / 89; return [X(v), Y(v)]; }); pen.area(g, [...P, [R, yb + (small ? 4 : 7)], [l, yb + (small ? 4 : 7)]], '#e9c08c');
    g.save(); g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineTo(R, yb + 7); g.lineTo(l, yb + 7); g.closePath(); g.clip(); for (let i = 0; i < 9; i++) pen.line(g, Array.from({length: 24}, (_, j) => [l + (R - l) * j / 23, yb - i * H / 8 + sin(j * .8 + i * 2) * 3]), 'rgba(160,104,48,.28)', small ? 1.2 : 2); g.restore(); pen.line(g, [...P, [R, yb + (small ? 4 : 7)], [l, yb + (small ? 4 : 7)], P[0]], '#a06a30', small ? 1.6 : 2.6);
    const flag = (v, c, i) => { const x = X(v), top = Y(v); pen.line(g, [[x, yb], [x, top - (small ? 4 : 8)]], c, small ? 2 : 3); pen.dot(g, x, top, small ? 3.4 : 5.5, c); }; flag(u, PEAK); flag(a, MEAN); flag(r, ROOT); g.restore();
    const row = (t, v, c, x, y, al) => pen.chip(g, `${t} ${num(v)}`, x, y, px, {al, c, W: w}); row(small ? '가장 많은' : '가장 많은 속력', u, PEAK, X(u) - (small ? 8 : 14), Y(u) - (small ? 4 : 2), 'right'); row(small ? '평균' : '평균 속력', a, MEAN, X(a) + (small ? 30 : 56), Y(a) - (small ? 4 : 0), 'left'); row(small ? '제곱평균제곱근' : '제곱평균제곱근 속력', r, ROOT, X(r) + (small ? 24 : 44), Y(r) + (small ? 26 : 46), 'left');
    pen.text(g, small ? '평균 자리에서 받치면 기울지 않아요' : '판자는 평균 자리에서 받치면 어느 쪽으로도 기울지 않아요', (l + R) / 2, Z.y1 - (small ? 5 : 8), small ? 13 : 16, {c: C.soft});
  };
  /* 같은 온도의 통에서 문을 잠깐 열어 뿜은 분자들의 달리기 */
  const race = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), L = ui.race === 2 ? [0, 1] : [0, 1, 2], n = L.length, gap = small ? 6 : 14, lh = (Z.H - (small ? 20 : 34) - gap * (n - 1)) / n, bx = small ? 62 : 116, x0 = Z.x0 + bx, len = Z.x1 - x0 - 6, far = 5, T = 5.2, ms = still ? 2.4 : max(0, m.t % T - .5) * .62, t = min(ms, 2.4), px = small ? 13 : 17; back(g, w, h);
    L.forEach((i, z) => {
      const y = Z.y0 + z * (lh + gap), u = M.vp(300, MOL[i]); pen.box(g, x0 - 4, y, len + 10, lh, small ? 6 : 10, '#fff'); for (let d = 1; d < far; d++) pen.line(g, [[x0 + len * d / far, y + 4], [x0 + len * d / far, y + lh - 4]], '#eee3df', 1.4);
      /* 통과 문 */
      pen.box(g, Z.x0, y, bx - 6, lh, small ? 6 : 10, '#d9685a'); pen.box(g, Z.x0 + 4, y + 4, bx - 14, lh - 8, small ? 4 : 8, '#fbe0d9'); pen.text(g, GAS[i], Z.x0 + (bx - 6) / 2, y + lh * .36, px, {halo: 0, w: 600}); pen.text(g, small ? `${[4, 28, 131][i]}` : `몰질량 ${[4, 28, 131][i]}`, Z.x0 + (bx - 6) / 2, y + lh * .7, small ? 13 : 15, {halo: 0, c: MASS, w: 600});
      g.save(); g.beginPath(); g.rect(x0 - 4, y, len + 10, lh); g.clip(); const r = [small ? 2.6 : 4.6, small ? 3.4 : 6, small ? 4.6 : 8][i]; for (let j = 0; j < 100; j += small ? 2 : 1) { const X = LINE[j] * u * t / 1000 / far * len; pen.ball(g, x0 + X, y + lh * (.14 + .72 * rnd(j, i + 3)), r, hue(LINE[j] * K0)); }
      const f = u * t / 1000 / far * len; if (t > .3 && !ui.hide) { pen.line(g, [[x0 + f, y], [x0 + f, y + lh]], PEAK, small ? 1.8 : 2.6, [5, 4]); } g.restore();
      if (t > 1.4 && !ui.hide) pen.chip(g, `${small ? '' : '가장 많은 속력 '}${num(u)} m/s`, x0 + len - (small ? 0 : 4), y + (small ? 12 : 20), small ? 13 : 16, {al: 'right', c: PEAK});
    });
    pen.text(g, `${small ? '' : '출발한 지 '}0.00${num(t * 10).padStart(2, '0')}초`, x0, Z.y1 - (small ? 4 : 6), px, {al: 'left', w: 600}); pen.text(g, small ? '칸 하나 1 m, 아주 느린 화면' : '칸 하나가 1 m예요. 아주 느리게 보여 줘요', Z.x1 - 4, Z.y1 - (small ? 4 : 6), small ? 13 : 16, {al: 'right', c: C.soft});
  };
  const both = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), bw = ui.wide ? 0 : Z.W * (small ? .36 : .38); back(g, w, h);
    if (bw) { const bh = min(Z.H - (small ? 20 : 40), bw * .92), y = Z.y0 + (Z.H - (small ? 18 : 34) - bh) / 2; cell(g, Z.x0, y, bw - (small ? 4 : 8), bh, m); pen.text(g, `${GAS[m.s.g]} ${num(m.s.T)} K`, Z.x0 + bw / 2, y + bh + (small ? 12 : 22), small ? 13 : 17, {w: 600}); }
    heap(g, Z.x0 + bw + (bw ? (small ? 4 : 14) : 0), Z.y0, Z.W - bw - (bw ? (small ? 4 : 14) : 0), Z.H - (small ? 0 : 6), m, {ghost: ui.ghost, old: ui.old, peak: ui.hide ? 0 : 1});
  };

  const kg = s => trim(MOL[s.g], 3), spread = {
    k: '분포', nick: '속력의 분포',
    s: {T: 300, g: 1}, b: {T: 300, g: 1}, act: 'T', cols: '1fr 1.15fr 1.2fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: 'K', min: 200, max: 1200, step: 50, x0: 0, c: HEAT, t: HEATT},
      g: {i: 1, at: [0, 1], n: '기체', opts: GAS, c: MASS, tag: () => ''},
      u: {at: [1, .5], n: '가장 많은 속력', u: 'm/s', c: PEAK, f: U, e: s => `√(2 × 8.31 × ${num(s.T)} ÷ ${kg(s)})`},
      r: {at: [2, 0], n: '제곱평균제곱근 속력', u: 'm/s', c: ROOT, f: s => M.rms(s.T, MOL[s.g]), e: s => `1.22 × ${tint(PEAK, num(U(s)))}`},
      c: {at: [2, 1], n: '봉우리에 모인 분자', u: '%', d: 1, c: MEAN, f: s => M.crowd(s.T, MOL[s.g]) * 100, e: s => `${tint(PEAK, num(U(s)))} ± 50 m/s인 분자`},
    },
    l: [['T', 'u', '제곱근에 비례'], ['g', 'u', '무거울수록 느려요'], ['u', 'r'], ['u', 'c', '빨라지면 퍼져요']],
    steps: [
      {
        k: '예상', h: '똑같은 빠르기로 출발한<br>분자들은 어떻게 될까요?', p: '질소 분자 150개가 모두 517 m/s로 출발해요. 이제 서로 부딪치기 시작하면 빠르기는 어떻게 될까요?',
        s: {T: 300, g: 1}, show: [], fix: 1, ui: {sim: 1, fresh: 1}, ask: ['여전히 모두 같다', '둘로 나뉜다', '제각각으로 퍼진다'],
        a: {h: '느린 것부터 빠른 것까지<br>저절로 퍼져요', show: [], ui: {sim: 2}, enter: m => { fresh(m, 1); }, p: ['똑같이 출발했으니 그대로일 것 같지요. 그런데 몇 번만 부딪쳐도 빠르기가 제각각이 돼요.', '빠른 무리와 느린 무리로 갈라지지는 않아요. 그 사이의 속력이 고르게 채워져요.', '맞아요. 누가 시키지 않아도 몇 번만 부딪치면 이렇게 퍼져요.']},
        go: '왜 달라질까요?',
      },
      {
        k: '부딪침', h: '비껴 부딪치면 한쪽은 멈추고<br>한쪽은 더 빨라져요', p: '분자는 맞닿은 방향으로만 서로 밀어요. 그래서 500 m/s로 똑같던 둘이 0과 707 m/s로 갈리기도 해요. 운동 에너지의 합은 그대로예요.',
        s: {T: 300, g: 1}, show: [], lit: [], fix: 1, ui: {bump: 1},
      },
      {
        k: '곡선', h: '계속 부딪쳐도<br>전체 모양은 늘 같아요', p: '분자 하나하나의 빠르기는 쉬지 않고 바뀌어요. 그런데 속력마다 센 막대는 언제나 이 곡선을 따라가요. 이것을 <b>맥스웰 속력 분포</b>라고 해요.',
        s: {T: 300, g: 1}, show: ['u'], lit: ['u'], fix: 1, ui: {sim: 2, curve: 1},
      },
      {
        k: '세 속력', h: '가장 많은 속력과<br>평균은 조금 달라요', p: '빠른 쪽 꼬리가 길어서 평균은 봉우리보다 오른쪽이에요. 제곱해서 평균을 낸 뒤 제곱근을 구하면 조금 더 커요. 셋의 비는 언제나 <b>1 : 1.13 : 1.22</b>예요.',
        s: {T: 300, g: 1}, show: ['u', 'r'], lit: ['u', 'r'], fix: 1, ui: {board: 1},
      },
      {
        k: '온도', h: '온도가 4배면 봉우리가<br>2배 빠른 곳으로 가요', p: '분자는 그대로 100개예요. 옆으로 2배 퍼지니 높이는 절반이 돼요. 곡선 아래의 넓이는 언제나 같아요.',
        s: {T: 1200, g: 1}, show: ['u', 'r', 'c'], lit: ['T', 'u', 'c'], fix: 1, ui: {heap: 1, wide: 1, ghost: 1, old: 1},
      },
      {
        k: '질량', h: '온도가 같으면<br>가벼운 분자가 더 빨라요', p: '세 통은 모두 300 K예요. 분자 하나의 평균 운동 에너지는 똑같아서, 7배 가벼운 헬륨은 질소보다 약 2.65배 빨라요. 7의 제곱근이에요.',
        s: {T: 300, g: 0}, act: 'g', show: ['u', 'r'], lit: ['g', 'u'], fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${GAS[s.g]}가 ${num(s.T)} K이면<br>${num(U(s))} m/s가 가장 많아요`, p: '온도와 기체를 바꿔 보세요. 회색은 질소 300 K예요. 기체를 바꾸면 가로 눈금도 바뀌어요. <b>v = √(2RT/M)</b>, M은 1몰의 질량(kg)이에요.',
        s: {T: 600, g: 1}, ui: {heap: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '질소의 가장 많은 속력을<br>2배로 만들어 보세요', p: '지금은 300 K이고 422 m/s가 가장 많아요. 844 m/s가 되려면 몇 K이어야 할까요?',
            s: {T: 300, g: 1}, b: {T: 300, g: 1}, show: [], fix: ['g'], ui: {heap: 1, ghost: 1, hide: 1}, after: {hide: 0}, btn: '확인', ok: m => abs(U(m.s) - 844) < 9,
            yes: '맞았어요. 1200 K이에요', yp: '속력은 절대 온도의 제곱근에 비례해요. 2배로 빨라지려면 온도는 2 × 2 = 4배, 300 × 4 = 1200 K이에요.',
            no: ({s}) => (s.T === 600 ? `600 K이면 ${num(U(s))} m/s예요. 온도가 2배면 속력은 √2배까지만 올라요.` : `${num(s.T)} K이면 ${num(U(s))} m/s예요. ${U(s) < 844 ? '더 뜨거워야 해요.' : '너무 뜨거워요.'}`),
          },
          {
            h: '300 K 질소의 제곱평균제곱근<br>속력은 얼마일까요?', p: '√(3RT/M)이에요. R = 8.31, 질소 1몰은 0.028 kg이에요.',
            s: {T: 300, g: 1}, b: {T: 300, g: 1}, show: ['u'], lit: ['u'], fix: 1, ui: {sim: 2, curve: 1}, after: {board: 1}, ask: ['517 m/s', '16 m/s', '155 m/s'], ok: 0,
            yes: '맞았어요. 517 m/s예요', yp: '3 × 8.31 × 300 ÷ 0.028 = 267,000이고 제곱근은 517이에요. 가장 많은 속력 422의 1.22배이기도 해요. 소리보다 빠르지만 자꾸 부딪쳐서 멀리 가지는 못해요.',
            why: ['', '1몰의 질량을 28로 넣은 값이에요. kg으로 바꾸면 0.028이에요.', '온도를 섭씨 27도로 넣은 값이에요. 절대 온도 300 K을 넣어야 해요.'],
          },
          {
            h: '온도를 올렸더니 봉우리가<br>낮아졌어요. 왜 그럴까요?', p: '회색은 300 K, 색이 있는 것은 900 K예요. 통은 꼭 닫혀 있어요.',
            s: {T: 900, g: 1}, b: {T: 300, g: 1}, show: [], keep: 1, fix: 1, ui: {heap: 1, wide: 1, ghost: 1, old: 1, hide: 1}, after: {hide: 0}, ask: ['분자가 줄어서', '넓게 퍼져서', '느린 분자가 늘어서'], ok: 1,
            yes: '맞았어요. 넓게 퍼져서예요', yp: '세어 보면 여전히 100개예요. 빠르기가 더 다양해져서 한 칸에 모이는 수가 줄었을 뿐이에요. 넓이는 그대로예요.',
            why: ['닫힌 통이라 분자는 새어 나가지 않아요. 공을 세어 보세요.', '', '파란 분자, 곧 느린 분자는 오히려 줄었어요. 왼쪽 끝을 견주어 보세요.'],
          },
        ],
      },
    ],
    enter(m, st) { const q = m.mem, ui = st.ui || {}; q.ps = null; if (ui.sim || ui.heap || !q.G) fresh(m, !!ui.fresh); },
    tick(m, e) {
      const q = m.mem, {ui, s} = m; if (!q.G || !e || ui.sim === 1 || ui.bump || ui.board || ui.race) return;
      q.acc = min(.12, (q.acc || 0) + e * (ui.sim ? .34 : .34 * sqrt(s.T / 300 * .028 / MOL[s.g]))); while (q.acc > .012) { q.G.step(.012); q.acc -= .012; }
      const h = q.G.bars(), k = min(1, e * (ui.curve ? .7 : 2.4)); q.H = q.H.map((v, i) => v + (h[i] - v) * k);
    },
    draw(g, w, h, m) { const {ui} = m; if (!m.mem.G) fresh(m, 0); if (ui.bump) bump(g, w, h, m); else if (ui.board) board(g, w, h, m); else if (ui.race) race(g, w, h, m); else if (ui.sim) watch(g, w, h, m); else both(g, w, h, m); },
  };
  /* 상자를 새로 채운다. cold = 1 이면 모두 같은 빠르기에서, 아니면 충분히 부딪친 뒤부터 */
  function fresh(m, cold) {
    const q = m.mem; q.G = M.gasbox(150, 5); q.acc = 0; q.H = q.G.bars(); if (cold && !still) return;
    if (cold && m.ui.sim === 1) return;
    for (let i = 0; i < 160; i++) q.G.step(.02); q.H = q.H.map(() => 0); for (let i = 0; i < 60; i++) { for (let j = 0; j < 3; j++) q.G.step(.02); q.G.bars().forEach((v, k) => { q.H[k] += v / 60; }); }
  }
  /* ══ 2. 빠른 꼬리 ══ */
  const AIR = ['수소', '수증기', '질소'], MO = [.002, .018, .028], REACH = [6200, 3300, 3300], UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(d => UP[d]).join('');
  const two = v => (v < 9.95 ? trim(v, 1) : num(+v.toPrecision(2)).replace(/\B(?=(\d{3})+$)/g, ','));
  const cnt = L => { for (const [u, t] of [[2, '100개'], [4, '1만 개'], [8, '1억 개'], [12, '1조 개'], [16, '1경 개']]) if (L + u > -.02) return `${t}에 ${two(10 ** (L + u))}개`; return `10${sup(round(-L))}개에 1개`; };
  const WORD = ['1', '10', '100', '1000', '1만', '10만', '100만', '1000만', '1억', '10억', '100억', '1000억', '1조', '10조', '100조', '1000조', '1경'], pow10 = n => (WORD[n] ? WORD[n] + (/\D$/.test(WORD[n]) ? ' ' : '') : `10${sup(n)}`);
  const V2 = s => M.vp(s.T, MO[s.g]), X2 = s => M.MOON / V2(s), L2 = s => M.logTail(X2(s));
  const NIGHT = ['#121a30', '#2c3760'];
  /* 분자 하나: 원자의 모양대로 */
  const mol = (g, x, y, r, i, c, a = 0) => { if (i === 1) { pen.dot(g, x - r * .8, y + r * .6, r * .55, '#e9eef5'); pen.dot(g, x + r * .8, y + r * .6, r * .55, '#e9eef5'); pen.dot(g, x, y, r * .9, c); } else for (const d of [-1, 1]) pen.dot(g, x + cos(a) * r * .55 * d, y + sin(a) * r * .55 * d, r * .72, c); };
  /* 달의 하늘: 창 안만 어둡다 */
  const sky = (g, x, y, w, h, m, o = {}) => {
    const {small} = m, k = small ? .5 : 1, gy = y + h * (o.gy || .74); g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? 9 : 14); g.clip(); pen.fade(g, x, y, w, h, ...NIGHT);
    for (let i = 0; i < 70; i++) pen.dot(g, x + rnd(i, 1) * w, y + rnd(i, 2) * h * .8, (.5 + rnd(i, 3)) * (small ? .7 : 1.1), 'rgba(255,255,255,.75)');
    if (o.earth) { const ex = x + w * o.earth[0], ey = y + h * o.earth[1], r = 24 * k; pen.dot(g, ex, ey, r * 1.25, 'rgba(120,180,255,.18)'); pen.dot(g, ex, ey, r, '#3f7fd0'); g.save(); g.beginPath(); g.arc(ex, ey, r, 0, 7); g.clip(); oval(g, ex - r * .3, ey - r * .2, r * .5, r * .34, '#6fae62'); oval(g, ex + r * .45, ey + r * .4, r * .42, r * .28, '#8dbb6a'); oval(g, ex, ey - r * .85, r * .7, r * .24, '#f4f8fc'); oval(g, ex - r * .1, ey + r * .25, r * .8, r * .1, 'rgba(255,255,255,.7)'); g.restore(); }
    g.beginPath(); g.moveTo(x, gy + 8 * k); for (let i = 0; i <= 40; i++) g.lineTo(x + w * i / 40, gy + sin(i * .55 * w / 640 / k) * 9 * k + sin(i * 1.9 * w / 640 / k + 1) * 4 * k + ((i - 20) / 20) ** 2 * 16 * k); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); const s = g.createLinearGradient(0, gy, 0, y + h); s.addColorStop(0, '#d9d5cd'); s.addColorStop(1, '#8f8b84'); g.fillStyle = s; g.fill();
    for (let i = 0; i < 9; i++) { const a = x + w * (.06 + rnd(i, 7) * .88), b = gy + 26 * k + rnd(i, 8) * (y + h - gy - 34 * k), r = (9 + rnd(i, 9) * 22) * k; oval(g, a, b, r, r * .32, '#77736c'); oval(g, a + r * .08, b + r * .07, r * .86, r * .22, '#a7a39b'); }
    if (o.flag) { const a = x + w * o.flag, b = gy + 30 * k; pen.line(g, [[a, b], [a, b - 74 * k]], '#e9e6df', 3 * k); pen.area(g, [[a, b - 74 * k], [a + 44 * k, b - 74 * k], [a + 44 * k, b - 48 * k], [a, b - 48 * k]], '#d9584a'); }
    if (o.draw) o.draw(gy); g.restore();
  };
  /* 땅에서 곧장 튀어 오른 분자들. 속력이 문턱을 넘으면 돌아오지 않는다. 높이는 k²/(1−k²) 에 비례 */
  const jets = (g, x, y, w, h, m, L, o = {}) => {
    const {small} = m, n = L.length, T = o.T || m.s.T, ve = o.ve || M.MOON, cw = w / n, scale = h * (o.big || .62), t = still ? 2.3 : m.t; let gy = 0;
    const show = Y => {
      gy = Y; L.forEach((i, z) => { const u = M.vp(T, MO[i]), num0 = small ? 34 : 60; for (let j = 0; j < num0; j++) { const q = LINE[floor((j * 37 + 11) % num0 / num0 * 100)], v = q * u / ve, X = x + cw * z + cw * (.12 + .76 * rnd(j, z + 4)), r = small ? 2.6 : 4.6; let up; if (v >= 1) up = ((t * .3 * v + rnd(j, 5)) % 1.3) * h * 1.1; else { const H = min(3, v * v / (1 - v * v)) * scale, d = .7 + sqrt(H / scale) * 2.2, f = ((t + rnd(j, 6) * d) % d) / d; up = H * 4 * f * (1 - f); } const c = v >= 1 ? '#ff7a45' : '#9fc6f2', b = Y - 6 - up; if (b < y - 10) continue; if (v >= 1) pen.line(g, [[X, b + (small ? 16 : 34)], [X, b]], 'rgba(255,122,69,.4)', r); mol(g, X, b, r, i, c, j); } });
    };
    return show;
  };
  /* 꼬리 확대경: 문턱 둘레만 세로로 크게 늘린다. mag 는 늘린 배수 */
  const loupe = (g, x, y, w, h, m, T, k, mag, o = {}) => {
    const {small} = m, u = M.vp(T, k), th = M.MOON, a = th * .88, b = th * 1.3, l = x + (small ? 8 : 16), r = x + w - (small ? 8 : 16), t = y + (small ? 38 : 62), B = y + h - (small ? 22 : 36), top = M.pdf(1) / mag, X = v => l + (r - l) * (v - a) / (b - a), Y = v => B - (B - t) * min(1.6, M.pdf(v / u) / top); card(g, x, y, w, h, small ? 9 : 12);
    pen.text(g, o.head || `세로 ${pow10(round(log10(mag)))}배`, x + w / 2, y + (small ? 14 : 24), small ? 13 : 17, {halo: 0, w: 600, c: o.hc || C.ink}); g.save(); g.beginPath(); g.rect(l, t - (small ? 8 : 14), r - l, B - t + (small ? 8 : 14)); g.clip();
    const P = (p, q) => Array.from({length: 61}, (_, i) => { const v = p + (q - p) * i / 60; return [X(v), Y(v)]; }); pen.area(g, [[X(th), B], ...P(th, b), [r, B]], 'rgba(216,58,34,.3)'); pen.line(g, P(a, th), C.ink, small ? 2 : 3); pen.line(g, P(th, b), FAST, small ? 2.6 : 4); g.restore();
    pen.line(g, [[l, B], [r, B]], '#8b97a2', 1.6); pen.line(g, [[X(th), t - (small ? 6 : 12)], [X(th), B]], FAST, small ? 1.6 : 2.4, [5, 4]); pen.text(g, small ? '2380' : '문턱 2380', X(th) + (small ? 8 : 18), B + (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: FAST, w: 600}); if (o.foot) pen.chip(g, o.foot, X(th) + (r - X(th)) * .5, t + (B - t) * (o.fy || .16), small ? 13 : 17, {c: FAST, W: m.w});
  };
  const whole = (g, x, y, w, h, m, T, i, o = {}) => {
    const {small} = m, k = MO[i], u = M.vp(T, k), ax = REACH[i], K = axes(g, x, y, w, h, m, ax, i ? [1000, 2000] : [2000, 4000], .87 / M.vp(o.top || 200, k)); const P = path(K, ax, v => curve(v, T, k), 150), z = K.X(M.MOON), tail0 = P.filter(p => p[0] >= z);
    if (o.T2) pen.line(g, path(K, ax, v => curve(v, o.T2, k), 150), HEAT, small ? 2 : 3); if (tail0.length) pen.area(g, [[z, K.b], [z, K.Y(curve(M.MOON, T, k))], ...tail0, [K.r, K.b]], 'rgba(216,58,34,.4)'); pen.line(g, P, o.T2 ? COLD : C.ink, small ? 2 : 3); pen.line(g, [[z, K.t + (small ? 14 : 24)], [z, K.b]], FAST, small ? 2 : 3, [6, 4]); pen.text(g, small ? '문턱' : '떠나는 데 필요한 2380', clamp(z, K.l + (small ? 14 : 90), K.r - (small ? 14 : 78)), K.t + (small ? 5 : 10), small ? 13 : 15, {c: FAST, w: 600});
    if (o.peak !== 0) { pen.line(g, [[K.X(u), K.Y(curve(u, T, k))], [K.X(u), K.b]], PEAK, small ? 1.6 : 2.4, [5, 4]); pen.chip(g, num(u), K.X(u) + (small ? 4 : 10), max(K.t + (small ? 22 : 40), K.Y(curve(u, T, k)) - 4), small ? 13 : 16, {al: 'left', c: PEAK}); }
    return K;
  };
  const moonrise = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, t = still ? 1.5 : m.t; back(g, w, h);
    sky(g, Z.x0, Z.y0, Z.W, Z.H, m, {earth: [.84, .2], flag: .12, draw: gy => {
      for (let i = 0; i < (small ? 46 : 90); i++) { const H = -Math.log(1 - rnd(i, 1) * .97) * Z.H * .16, a = Z.x0 + ((rnd(i, 2) + (still ? 0 : sin(t * .5 + i) * .03)) % 1) * Z.W, b = gy - 10 * k - H + cos(t * .9 + i * 2) * 8 * k; mol(g, a, b, (small ? 2.6 : 4.8), 2, hue(LINE[i % 100] * K0), t * .8 + i); }
      if (ui.moon === 2) for (let j = 0; j < 2; j++) { const q = ((t * .34 + j * .5) % 1), a = Z.x0 + Z.W * (.42 + j * .16) + q * 26 * k * (j ? 1 : -1), b = gy - 10 * k - q * (gy - Z.y0 + 20); pen.line(g, [[a - q * 6 * (j ? 1 : -1), b + 84 * k], [a, b]], 'rgba(255,122,69,.45)', 7 * k); mol(g, a, b, small ? 3.6 : 7, 2, '#ff7a45', PI / 2); }
    }});
    pen.chip(g, small ? '달의 한낮 390 K' : '달의 한낮, 약 390 K', Z.x0 + (small ? 8 : 16), Z.y0 + (small ? 16 : 28), small ? 13 : 17, {al: 'left', c: HEATT}); pen.text(g, '분자는 아주 크게 그렸어요', Z.x0 + Z.W / 2, Z.y1 - (small ? 9 : 16), small ? 13 : 15, {halo: 0, c: '#3b3934'});
    if (ui.moon === 2) pen.chip(g, '1조 개에 130개쯤', Z.x0 + Z.W * .5, Z.y0 + (small ? 44 : 80), small ? 15 : 24, {c: FAST});
  };
  const lens = (g, w, h, m) => {
    const {small} = m, Z = zone(m), st = [0, 3, 6, 8.7], T = 1.7, q = still ? 3 : min(3, m.t / T), i = min(2, floor(q)), e = mix(st[i], st[min(3, i + 1)], ease((q - i) * 1.5)), W1 = Z.W * .53, x2 = Z.x0 + W1 + (small ? 10 : 34), K0y = Z.y0; back(g, w, h);
    const K = whole(g, Z.x0, Z.y0, W1, Z.H - (small ? 0 : 6), m, 390, 2), a = K.X(M.MOON * .88), b = min(K.r + 4, K.X(M.MOON * 1.3)), y = K.b - (small ? 12 : 20); frame(g, a, y, b - a, K.b - y + 3, 4, C.ink, small ? 1.6 : 2.4); pen.line(g, [[b, y], [x2, K0y + 8]], 'rgba(35,48,59,.35)', 1.6); pen.line(g, [[b, K.b + 3], [x2, Z.y0 + Z.H - 16]], 'rgba(35,48,59,.35)', 1.6);
    loupe(g, x2, Z.y0, Z.x1 - x2, Z.H - (small ? 0 : 6), m, 390, .028, 10 ** e, {head: `세로 ${['1', '1000', '100만 ', '5억 '][round(q)]}배로 늘리면`, foot: q > 2.6 ? '1조 개에 130개' : '', fy: .2}); if (q < 2.4 && q > .3) pen.text(g, '아직 안 보여요', (x2 + Z.x1) / 2, Z.y0 + Z.H * .5, small ? 13 : 17, {c: C.soft});
  };
  /* 분자 1만 개를 찍은 종이: 한 장, 10 cm, 1 km */
  const sheet = (g, x, y, s, n, m) => { pen.box(g, x, y, s, s, 3, '#fff'); frame(g, x, y, s, s, 3, '#d8c9c3', 1.4); const p = s * .06, q = (s - p * 2) / 50; for (let i = 0; i < 50; i++) pen.line(g, [[x + p, y + p + (i + .5) * q], [x + s - p, y + p + (i + .5) * q]], '#a9b9cc', max(.7, q * .42), [q * .42, q * .58]); for (let i = 0; i < n; i++) { const a = x + s * (.16 + .7 * rnd(i, 3)), b = y + s * (.16 + .7 * rnd(i, 8)); pen.dot(g, a, b, max(2.2, s * .022), FAST); } };
  const paper = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 5 : 14, cw = (Z.W - gap * 2) / 3, px = small ? 13 : 17, H = Z.H - (small ? 0 : 6), yb = Z.y0 + H - (small ? 44 : 74), t0 = Z.y0 + (small ? 26 : 50); back(g, w, h);
    ['3배', '4배', '5배'].forEach((n, i) => {
      const x = Z.x0 + i * (cw + gap), cx = x + cw / 2; card(g, x, Z.y0, cw, H, small ? 8 : 12); pen.text(g, small ? `문턱 ${n}` : `문턱이 ${n}이면`, cx, Z.y0 + (small ? 14 : 26), px, {halo: 0, w: 600, c: PEAK});
      if (i === 0) { const s = min(cw * .82, yb - t0 - 4); sheet(g, cx - s / 2, yb - s - 2, s, 4, m); }
      else if (i === 1) { const s = cw * .56, hh = min((yb - t0) * .62, s * .9), d = s * .3; pen.area(g, [[cx - s / 2 - d / 2, yb - hh], [cx + s / 2 - d / 2, yb - hh], [cx + s / 2 + d / 2, yb - hh - d], [cx - s / 2 + d / 2, yb - hh - d]], '#fff'); pen.line(g, [[cx - s / 2 - d / 2, yb - hh], [cx + s / 2 - d / 2, yb - hh], [cx + s / 2 + d / 2, yb - hh - d], [cx - s / 2 + d / 2, yb - hh - d], [cx - s / 2 - d / 2, yb - hh]], '#c9bab4', 1.4); pen.box(g, cx - s / 2 - d / 2, yb - hh, s, hh, 0, '#f3ebe6'); pen.area(g, [[cx + s / 2 - d / 2, yb - hh], [cx + s / 2 + d / 2, yb - hh - d], [cx + s / 2 + d / 2, yb - d], [cx + s / 2 - d / 2, yb]], '#dccfc8'); for (let j = 1; j < 26; j++) pen.line(g, [[cx - s / 2 - d / 2, yb - hh * j / 26], [cx + s / 2 - d / 2, yb - hh * j / 26], [cx + s / 2 + d / 2, yb - hh * j / 26 - d]], 'rgba(150,130,120,.4)', 1); pen.span(g, cx - s / 2 - d / 2 - (small ? 6 : 12), yb, cx - s / 2 - d / 2 - (small ? 6 : 12), yb - hh, C.ink, small ? 1.6 : 2.4, small ? 3 : 5); if (!small) pen.text(g, '10 cm', x + 8, yb - hh - 14, 15, {al: 'left', halo: 0, w: 600}); }
      else { const top = t0 + 4, kH = (yb - top) / 1000, tw = small ? 15 : 28, X = cx - cw * .2; pen.box(g, X - tw / 2, top, tw, yb - top, 1, '#f3ebe6'); for (let j = 0; j < 60; j++) pen.line(g, [[X - tw / 2, top + (yb - top) * j / 60], [X + tw / 2, top + (yb - top) * j / 60]], 'rgba(150,130,120,.4)', 1); frame(g, X - tw / 2, top, tw, yb - top, 1, '#c9bab4', 1.2); const L = 555 * kH, a = cx + cw * .18, b = small ? 11 : 20; pen.area(g, [[a - b, yb], [a + b, yb], [a + b * .74, yb - L * .55], [a + b * .24, yb - L], [a - b * .24, yb - L], [a - b * .74, yb - L * .55]], '#8fb0cf'); for (let j = 1; j < 9; j++) pen.line(g, [[a - b * .9, yb - L * j / 11], [a + b * .9, yb - L * j / 11]], 'rgba(255,255,255,.6)', 1.2); pen.line(g, [[a, yb - L], [a, yb]], '#6c8fb2', 1.4); if (!small) { pen.text(g, '1 km', X + tw / 2 + 8, top + 12, 15, {al: 'left', halo: 0, w: 600}); pen.text(g, '555 m 타워', a, yb - L - 14, 14, {halo: 0, c: C.soft}); } }
      pen.line(g, [[x + 8, yb], [x + cw - 8, yb]], '#c9a27a', small ? 2 : 3); pen.text(g, ['종이 한 장', small ? '1000장 10 cm' : '종이 1000장', small ? '1000만 장 1 km' : '종이 1000만 장'][i], cx, yb + (small ? 13 : 24), small && i === 2 ? 13 : px, {halo: 0, c: C.soft}); pen.text(g, ['4개', '5개', '8개'][i], cx, yb + (small ? 31 : 52), small ? 16 : 24, {halo: 0, w: 600, c: FAST});
    });
  };
  const warmer = (g, w, h, m) => {
    const {small} = m, Z = zone(m), W1 = Z.W * .4, gap = small ? 5 : 12, cw = (Z.W - W1 - gap * 2) / 2, H = Z.H - (small ? 0 : 6), e = 10 ** 8.05; back(g, w, h); whole(g, Z.x0, Z.y0, W1, H, m, 390, 2, {T2: 430, top: 330, peak: 0}); if (!small) { pen.text(g, '390 K', Z.x0 + W1 * .47, Z.y0 + H * .36, 16, {w: 600, c: COLD, al: 'left'}); pen.text(g, '430 K', Z.x0 + W1 * .47, Z.y0 + H * .44, 16, {w: 600, c: HEATT, al: 'left'}); }
    [[390, COLD], [430, HEATT]].forEach(([T, c], i) => loupe(g, Z.x0 + W1 + gap + i * (cw + gap), Z.y0, cw, H, m, T, .028, e, {head: `${T} K`, hc: c, foot: small ? `${two(10 ** (M.logTail(M.over(M.MOON, T, .028)) + 12))}개` : `1조 개에 ${two(10 ** (M.logTail(M.over(M.MOON, T, .028)) + 12))}개`, fy: .12}));
  };
  const leaving = (g, w, h, m, o) => {
    const {small} = m, Z = zone(m), L = o.L, cw = Z.W / L.length, J = jets(g, Z.x0, Z.y0, Z.W, Z.H * .7, m, L, o); back(g, w, h);
    sky(g, Z.x0, Z.y0, Z.W, Z.H, m, {gy: .72, draw: gy => { if (o.earth) { pen.box(g, Z.x0, gy - 14, Z.W, Z.H, 0, '#2f6fbe'); for (let i = 0; i < 9; i++) oval(g, Z.x0 + Z.W * rnd(i, 4), gy + 10 + rnd(i, 5) * Z.H * .2, Z.W * .09, small ? 5 : 10, i % 3 ? 'rgba(255,255,255,.75)' : '#5f9f5a'); pen.fade(g, Z.x0, gy - Z.H * .16, Z.W, Z.H * .16, 'rgba(120,180,255,0)', 'rgba(120,180,255,.5)'); } J(gy); }});
    L.forEach((i, z) => { const x = Z.x0 + cw * (z + .5); pen.chip(g, AIR[i], x, Z.y1 - (small ? 38 : 70), small ? 13 : 18, {c: C.ink}); if (!o.hide) pen.chip(g, o.word ? o.word[z] : cnt(M.logTail(M.over(M.MOON, m.s.T, MO[i]))), x, Z.y1 - (small ? 14 : 30), small ? 13 : 19, {c: FAST, W: w}); });
    if (!o.earth) pen.chip(g, small ? '빨강은 돌아오지 않아요' : '붉은 분자는 돌아오지 않아요', Z.x0 + (small ? 6 : 14), Z.y0 + (small ? 15 : 26), small ? 13 : 15, {al: 'left', c: '#c9451f'});
  };
  const free2 = (g, w, h, m) => {
    const {s, small} = m, Z = zone(m), W1 = Z.W * (small ? .26 : .24), gap = small ? 5 : 12, L = L2(s), u = V2(s), mag = clamp(round(log10(M.pdf(1) / M.pdf(M.MOON / u))), 0, 40), x2 = Z.x0 + W1 + gap, W3 = Z.W * (small ? .28 : .26), W2 = Z.W - W1 - W3 - gap * 2, H = Z.H - (small ? 0 : 6), J = jets(g, Z.x0, Z.y0, W1, H * .7, m, [s.g]); back(g, w, h);
    sky(g, Z.x0, Z.y0, W1, H, m, {gy: .8, draw: J}); pen.chip(g, `${AIR[s.g]} ${num(s.T)} K`, Z.x0 + W1 / 2, Z.y0 + H - (small ? 13 : 24), small ? 13 : 16, {c: C.ink}); whole(g, x2, Z.y0, W2, H, m, s.T, s.g); loupe(g, x2 + W2 + gap, Z.y0, W3, H, m, s.T, MO[s.g], 10 ** mag, {foot: m.ui.hide ? '' : '', fy: .1});
  };
  /* 빨래와 물의 겉면 */
  const laundry = (g, w, h, m) => {
    const {small, ui} = m, Z = zone(m), k = small ? .5 : 1, t = still ? 1 : m.t, on = ui.wash === 2, yl = Z.y0 + (small ? 34 : 56); pen.fade(g, 0, 0, w, h, '#dcedfb', '#f7fbf3'); const veilx = m.A.x0; if (veilx) { const s = g.createLinearGradient(veilx - 80, 0, veilx + 6, 0); s.addColorStop(0, '#f4f9fc'); s.addColorStop(1, 'rgba(244,249,252,0)'); g.fillStyle = '#f4f9fc'; g.fillRect(0, 0, veilx - 79, h); g.fillStyle = s; g.fillRect(veilx - 80, 0, 86, h); }
    const W1 = Z.W * .56, sag = u => yl + sin(u * PI) * 16 * k; pen.fade(g, Z.x0 - 20, Z.y1 - (small ? 14 : 26), w - Z.x0 + 20, h - Z.y1 + (small ? 14 : 26), '#a9cf8b', '#8ebb70'); for (const a of [.02, .98]) pen.line(g, [[Z.x0 + W1 * a, yl - 16 * k], [Z.x0 + W1 * a, Z.y1 - 4]], '#a3764c', 9 * k); pen.line(g, Array.from({length: 21}, (_, i) => [Z.x0 + W1 * (.02 + .96 * i / 20), sag(i / 20)]), '#6d7a86', 2.4 * k);
    const sw = still ? 0 : sin(t * 1.4) * 5 * k, SX = Z.x0 + W1 * .3, Y = sag(.29), a = min(74 * k, W1 * .2), H = min(190 * k, (Z.y1 - Y) * .66); pen.area(g, [[SX - a * .55, Y], [SX + a * .55, Y], [SX + a * 1.25, Y + H * .3], [SX + a * .92, Y + H * .42], [SX + a * .66, Y + H * .3], [SX + a * .7 + sw, Y + H], [SX - a * .7 + sw, Y + H], [SX - a * .66, Y + H * .3], [SX - a * .92, Y + H * .42], [SX - a * 1.25, Y + H * .3]], '#fdfeff'); pen.line(g, [[SX - a * .55, Y], [SX + a * .55, Y], [SX + a * 1.25, Y + H * .3], [SX + a * .92, Y + H * .42], [SX + a * .66, Y + H * .3], [SX + a * .7 + sw, Y + H], [SX - a * .7 + sw, Y + H], [SX - a * .66, Y + H * .3], [SX - a * .92, Y + H * .42], [SX - a * 1.25, Y + H * .3], [SX - a * .55, Y]], '#9db4cc', 2 * k); pen.area(g, [[SX - a * .24, Y], [SX + a * .24, Y], [SX, Y + H * .12]], '#cfdbe8'); for (let i = 0; i < 3; i++) pen.line(g, [[SX - a * .64 + sw * (i + 1) / 4, Y + H * (.46 + i * .13)], [SX + a * .64 + sw * (i + 1) / 4, Y + H * (.46 + i * .13)]], '#7fa8d8', 7 * k);
    const TX = Z.x0 + W1 * .7, ty = sag(.7), tw = min(60 * k, W1 * .16); pen.area(g, [[TX - tw, ty], [TX + tw, ty], [TX + tw + sw, ty + H * .86], [TX - tw + sw, ty + H * .86]], '#f3c7b8'); pen.area(g, [[TX - tw + sw * .8, ty + H * .7], [TX + tw + sw * .8, ty + H * .7], [TX + tw + sw * .9, ty + H * .78], [TX - tw + sw * .9, ty + H * .78]], '#fff');
    /* 확대한 겉면 */
    const R = min(Z.H * .43, Z.W * .21), cx = Z.x1 - R - (small ? 2 : 8), cy = Z.y0 + Z.H * .47; pen.line(g, [[TX + tw * .6, ty + H * .4], [cx - R * .8, cy - R * .6]], 'rgba(70,90,110,.45)', 1.8); pen.line(g, [[TX + tw * .6, ty + H * .5], [cx - R * .8, cy + R * .6]], 'rgba(70,90,110,.45)', 1.8); g.save(); g.shadowColor = 'rgba(40,60,90,.25)'; g.shadowBlur = 12; pen.dot(g, cx, cy, R + 5 * k, '#fff'); g.restore(); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); pen.fade(g, cx - R, cy - R, R * 2, R * 2, '#eef6fd', '#dcebf8'); const ys = cy + R * .12; pen.fade(g, cx - R, ys, R * 2, R, on ? '#6fa3dc' : '#8fbbe8', on ? '#4a7fc4' : '#6a9bd6');
    const r = 8.5 * k; for (let i = 0; i < 40; i++) { const f = i % 8, d = floor(i / 8), a = cx - R + (f + .5 + (d % 2) * .4) * R * 2 / 8 + sin(t * 3 + i) * 3 * k, b = ys + r + 2 + d * R * .19 + cos(t * 3.4 + i * 2) * 3 * k; mol(g, a, b, r, 1, hue(LINE[(i * 7 + 3) % 80] * K0)); } for (let j = 0; j < 3; j++) { const q = (t * .4 + j / 3) % 1, a = cx + (j - 1) * R * .42 + q * 22 * k * (j - 1), b = ys - q * R * 1.2; pen.line(g, [[a - 6 * k * (j - 1), b + 30 * k], [a, b]], 'rgba(216,58,34,.3)', 6 * k); mol(g, a, b, r, 1, '#e0502c'); } g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#9fb4c8'; g.lineWidth = 4 * k; g.stroke();
    if (on) { pen.chip(g, '빠른 분자가 떠나요', cx, max(Z.y0 + 12, cy - R - (small ? 2 : 4)), small ? 13 : 17, {c: FAST, W: w}); pen.chip(g, '남은 물은 식어요', cx, min(Z.y1 - 10, cy + R + (small ? 6 : 14)), small ? 13 : 17, {c: COLD, W: w}); } else pen.chip(g, '빨래의 물 25 ℃', cx, min(Z.y1 - 10, cy + R + (small ? 6 : 14)), small ? 13 : 17, {c: C.ink, W: w});
  };

  /* 몇 개 가운데 하나인지: 왼쪽 끝이 1개, 오른쪽으로 갈수록 드물다 */
  const rungs = (g, w, h, m) => { const X = L => 8 + (w - 16) * clamp(-L / 22, 0, 1), y = h * .42; pen.line(g, [[X(0), y], [X(-22), y]], '#e3d6d3', 8); pen.line(g, [[X(0), y], [X(L2(m.s)), y]], FAST, 8); for (const [e, t] of w > 130 ? [[-2, '100'], [-8, '1억'], [-16, '1경']] : [[-8, '1억']]) { pen.line(g, [[X(e), y + 8], [X(e), y + 14]], '#8b97a2', 1.6); pen.text(g, t, X(e), y + 25, 12.5, {halo: 0, c: C.soft}); } if (m.b.T !== m.s.T || m.b.g !== m.s.g) { pen.dot(g, X(L2(m.b)), y, 5, '#fff'); g.strokeStyle = '#7c8893'; g.lineWidth = 2; g.stroke(); } pen.dot(g, X(L2(m.s)), y, 7.5, '#fff'); pen.dot(g, X(L2(m.s)), y, 5.6, FAST); };

  const m3 = v => trim(v, 3), far = {
    k: '빠른 꼬리', nick: '빠른 꼬리',
    s: {T: 390, g: 2}, b: {T: 390, g: 2}, act: 'T', cols: '1fr 1.08fr .9fr 1.3fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: 'K', min: 200, max: 500, step: 10, x0: 200, c: HEAT, t: HEATT},
      g: {i: 1, at: [0, 1], n: '기체', opts: AIR, c: MASS, tag: () => ''},
      u: {at: [1, .5], n: '가장 많은 속력', u: 'm/s', c: PEAK, f: V2, e: s => `√(2 × 8.31 × ${num(s.T)} ÷ ${m3(MO[s.g])})`, plain: 1},
      x: {at: [2, 0], n: '문턱의 높이', u: '배', d: 2, c: MEAN, f: X2, e: s => `2380 ÷ ${tint(PEAK, num(V2(s)))}`, tag: () => ''},
      F: {at: [3, 0], n: '문턱을 넘는 분자', c: FAST, f: L2, fmt: v => cnt(v), tag: (s, b) => { const k = 10 ** (L2(s) - L2(b)); return abs(k - 1) < .01 ? '' : k >= 1e4 || k < .01 ? '' : k < 1 ? '' : `${two(k)}배`; }, pic: rungs, e: s => `${tint(MEAN, trim(X2(s), 2) + '배')}보다 빠른 꼬리의 넓이`},
    },
    l: [['T', 'u', '제곱근에 비례'], ['g', 'u', '무거울수록 느려요'], ['u', 'x', ''], ['x', 'F', '조금만 줄어도 크게']],
    steps: [
      {
        k: '예상', h: '달을 떠날 만큼 빠른<br>질소 분자는 얼마나 될까요?', p: '달의 한낮은 약 390 K이고 질소는 481 m/s인 분자가 가장 많아요. 달을 영영 떠나려면 2380 m/s, 거의 5배 빨라야 해요.',
        s: {T: 390, g: 2}, show: [], fix: 1, ui: {moon: 1}, ask: ['하나도 없다', '1조 개에 130개쯤', '100개에 1개쯤'],
        a: {h: '드물지만 있어요<br>1조 개에 130개쯤이에요', show: ['F'], ui: {moon: 2}, p: ['보통 분자의 5배라서 없을 것 같지요. 그런데 꼬리는 아주 멀리까지 이어져요.', '맞아요. 아주 드물지만 0은 아니에요. 공기 한 숟가락에도 분자가 1조 개의 1억 배 넘게 있어요.', '그 정도로 많지는 않아요. 문턱이 가장 많은 속력의 거의 5배라 아주 드물어요.']},
        go: '꼬리를 들여다보기',
      },
      {
        k: '확대', h: '세로로 5억 배 늘려야<br>꼬리가 보여요', p: '문턱 근처의 곡선은 바닥에 붙은 것처럼 보여요. 그래도 끝까지 0이 되지는 않아요. 붉은 넓이가 달을 떠날 수 있는 분자의 비율이에요.',
        s: {T: 390, g: 2}, show: ['u', 'x', 'F'], lit: ['u', 'x', 'F'], fix: 1, ui: {lens: 1},
      },
      {
        k: '문턱', h: '문턱이 조금 높아지면<br>비율은 뚝 떨어져요', p: '종이 한 장에 분자를 1만 개씩 찍어 놓고 문턱을 넘는 것만 붉게 칠했어요. 문턱이 가장 많은 속력의 3배, 4배, 5배일 때예요.',
        s: {T: 390, g: 2}, show: ['u', 'x', 'F'], lit: ['x', 'F'], fix: 1, ui: {paper: 1},
      },
      {
        k: '온도', h: '온도는 10% 올랐는데<br>꼬리는 9배가 됐어요', p: '왼쪽의 두 곡선은 거의 같아 보여요. 그런데 문턱 너머만 똑같이 늘려 보면 넓이가 아주 달라요. 끝부분일수록 온도에 민감해요.',
        s: {T: 430, g: 2}, show: ['u', 'x', 'F'], lit: ['T', 'u', 'x', 'F'], fix: 1, ui: {warm: 1},
      },
      {
        k: '기체', h: '가벼운 기체일수록<br>훨씬 많이 달아나요', p: '수소는 셋에 하나가 달을 떠날 만큼 빨라요. 빠른 분자가 떠나도 남은 분자들이 부딪쳐 꼬리를 다시 채워요. 그래서 질소도 조금씩 계속 새어 나가요.',
        s: {T: 390, g: 0}, act: 'g', show: ['u', 'x', 'F'], lit: ['g', 'u', 'x', 'F'], fix: 1, ui: {jets: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `달에서 ${num(s.T)} K인 ${AIR[s.g]}는<br>${cnt(L2(s))}가 떠나요`, p: '온도와 기체를 바꿔 보세요. 문턱이 가장 많은 속력의 몇 배인지가 비율을 정해요. 그 배수가 x이면 비율은 거의 <b>e<sup>−x²</sup></b>처럼 줄어요.',
        s: {T: 450, g: 2}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '질소가 1조 개에 1000개 넘게<br>달아나는 온도를 찾아보세요', p: '지금은 390 K이고 1조 개에 130개쯤이에요. 1000개를 넘기는 가장 낮은 온도로 맞춰 보세요.',
            s: {T: 390, g: 2}, b: {T: 390, g: 2}, show: ['F'], fix: ['g'], ui: {free: 1}, btn: '확인', ok: m => m.s.T === 430, yes: '맞았어요. 430 K이에요', yp: '문턱은 4.95배에서 4.71배로 조금 낮아졌을 뿐이에요. 그런데 비율은 9배가 됐어요. 40 K이면 충분해요.',
            no: ({s}) => (s.T < 430 ? `${num(s.T)} K이면 ${cnt(L2(s))}예요. 조금 더 뜨거워야 해요.` : `${num(s.T)} K이면 ${cnt(L2(s))}예요. 더 낮은 온도에서도 넘을 수 있어요.`),
          },
          {
            h: '지구의 수소에게는<br>문턱이 몇 배일까요?', p: '지구의 높은 하늘은 약 1000 K이고 탈출 속도는 약 11,200 m/s예요. 수소 1몰은 0.002 kg이에요. 가장 많은 속력은 √(2RT/M)이에요.',
            s: {T: 390, g: 0}, b: {T: 390, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {earth: 1}, after: {earth: 2}, ask: ['3.9배', '5.5배', '14.5배'], ok: 0,
            yes: '맞았어요. 3.9배예요', yp: '√(2 × 8.31 × 1000 ÷ 0.002) = 2880 m/s이고 11,200 ÷ 2880 = 3.9예요. 100만 개에 1개쯤이라 오랜 세월에 수소는 다 달아났어요. 질소는 14.5배라 거의 떠나지 못해요.',
            why: ['', '근호 안의 2를 빼고 계산한 값이에요.', '질소의 몰질량 0.028을 넣은 값이에요. 수소는 훨씬 가벼워요.'],
          },
          {
            h: '100 ℃가 안 되는데<br>빨래는 왜 마를까요?', p: '빨래의 물은 25 ℃쯤이에요. 끓지도 않는데 몇 시간이면 물이 모두 사라져요.',
            s: {T: 390, g: 1}, b: {T: 390, g: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wash: 1}, after: {wash: 2}, ask: ['햇빛이 100 ℃로 데워서', '바람이 물을 떼어 내서', '유난히 빠른 분자가 있어서'], ok: 2,
            yes: '맞았어요. 빠른 분자 때문이에요', yp: '평균은 느려도 꼬리에 있는 분자는 서로 붙잡는 힘을 뿌리치고 나가요. 부딪침이 꼬리를 다시 채우니 계속 말라요. 빠른 것부터 떠나서 남은 물은 식어요.',
            why: ['젖은 빨래를 만져 보면 오히려 차가워요.', '바람은 떠난 분자가 되돌아오지 않게 도와줄 뿐이에요. 바람이 없는 방에서도 말라요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; if (ui.moon) moonrise(g, w, h, m); else if (ui.lens) lens(g, w, h, m); else if (ui.paper) paper(g, w, h, m); else if (ui.warm) warmer(g, w, h, m); else if (ui.jets) leaving(g, w, h, m, {L: [0, 1, 2]}); else if (ui.earth) leaving(g, w, h, m, {L: [0, 2], T: 1000, ve: M.EARTH, earth: 1, hide: ui.earth === 1, word: ['문턱 3.9배', '문턱 14.5배']}); else if (ui.wash) laundry(g, w, h, m); else free2(g, w, h, m); },
  };
  Flow.add('G1-13', {parts: [spread, far]});
})();
