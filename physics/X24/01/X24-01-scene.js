/* X24-01 직선 전류 옆의 고리: ① 도선에서 멀어지는 고리(띠로 잘라 더한 선속, 두 변의 기전력) ② 도선의 전류만 변할 때(상호 인덕턴스, 힘의 방향, 전력선).
   도선의 전류는 위로, 도선 오른쪽의 자기장은 화면 속(⊗). 고리의 전류는 시계 방향을 +로 센다. 멀어지는 고리는 20배 느리게 보여 준다. 계산은 X24-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X24_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, tanh, hypot} = Math, TAU = PI * 2;
  const DIST = C.blue, SIDE = '#4d6275', SPD = C.green, FLUX = C.orange, FLUXT = C.orangeT, EMF = C.plum, FAR = '#237a82', AMP = '#b8452f', GREY = '#8b97a2', CU = '#d98a50', SLOW = 20;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const curve = (g, f, a, b, X, Y, c, wd, dash, n = 90) => { if (b - a > 1e-6) pen.line(g, Array.from({length: n + 1}, (_, i) => { const u = mix(a, b, i / n); return [X(u), Y(f(u))]; }), c, wd, dash); };
  const veil = (g, x, h) => {
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 10, 0);
    s.addColorStop(0, 'rgba(252,251,255,1)'); s.addColorStop(1, 'rgba(252,251,255,0)');
    g.fillStyle = '#fcfbff'; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 80, h);
  };

  /* ── 무대: 세로로 선 도선이 x = 0, 오른쪽으로 cm ── o.top 위쪽 그림의 몫, o.cm 보이는 폭, o.a 가장 큰 고리 */
  const geo = (m, o = {}) => {
    const {w, h, A, small} = m, x = A.x0 + (small ? 48 : 74), x1 = o.x1 || w - (small ? 8 : 26), y0 = A.y0 + (small ? 0 : 10), y1 = h - (small ? 5 : 16), H = y1 - y0, top = o.top ?? 1, th = H * top, gr = small ? 11 : 17, rule = top < 1 ? 0 : small ? 22 : 34;
    const z = min((x1 - x) / (o.cm || 46), (th - rule - gr * 2 - (small ? 4 : 16)) / (o.a || 10)), cy = y0 + gr + (th - rule - gr) / 2 + (small ? 1 : 3);
    return {x, x1, y0, y1, H, th, z, cy, gr, rule, X: c => x + c * z, gy: y0 + th, cm: (x1 - x) / z, o};
  };
  /* 바탕과 자기장 표시. I 는 지금 도선의 전류. 표시의 크기와 진하기가 자기장의 세기 */
  const bench = (g, w, h, m, G, I) => {
    const {small, A} = m, p = small ? 21 : 37, yb = G.gy - G.rule;
    pen.fade(g, 0, 0, w, h, '#eae5f7', '#faf8fe');
    g.lineCap = 'round';
    for (let X = G.x + p * .78; X < w + p; X += p) {
      const B = abs(M.field(I, (X - G.x) / G.z)), a = clamp(.06 + B / 260, 0, .95) * clamp(B / 6, 0, 1), r = (small ? 3.3 : 5.6) * (.62 + .5 * min(1, B / 260)), q = r * .66;
      if (a < .03) continue;
      g.strokeStyle = `rgba(217,100,12,${a})`; g.lineWidth = small ? 1.1 : 1.7; g.beginPath();
      for (let Y = G.cy - p * 7.5; Y < yb - r - 1; Y += p) {
        if (Y < A.y0 + (small ? -4 : 2)) continue;
        g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU);
        if (I >= 0) { g.moveTo(X - q, Y - q); g.lineTo(X + q, Y + q); g.moveTo(X + q, Y - q); g.lineTo(X - q, Y + q); } else { g.moveTo(X + 1, Y); g.arc(X, Y, 1, 0, TAU); }
      }
      g.stroke();
    }
    veil(g, A.x0, h);
  };
  /* 도선: 속이 보이는 굵은 전선. 점은 전류의 방향으로 흐른다 */
  const wire = (g, m, G, I, t) => {
    const {small} = m, W = small ? 9 : 16, yb = G.o.top < 1 ? G.gy - (small ? 1 : 4) : m.h, s = g.createLinearGradient(G.x - W / 2, 0, G.x + W / 2, 0);
    s.addColorStop(0, '#8a3f22'); s.addColorStop(.35, '#e59b68'); s.addColorStop(1, '#8f4324');
    g.fillStyle = s; g.fillRect(G.x - W / 2, 0, W, yb);
    const p = small ? 17 : 30, f = ((m.mem.p || 0) % p + p) % p;
    if (abs(I) > 1) for (let Y = yb + p - f; Y > -p; Y -= p) if (Y < yb - 3) pen.dot(g, G.x, Y, small ? 1.9 : 3.2, `rgba(255,240,215,${clamp(abs(I) / 60, .25, 1)})`);
    /* 넓은 화면에서는 맨 위 막대의 글씨를 지나기 전에 흐려진다 */
    if (m.A.x0) { const q = g.createLinearGradient(0, 46, 0, 78); q.addColorStop(0, '#ebe6f7'); q.addColorStop(1, 'rgba(235,230,247,0)'); g.fillStyle = q; g.fillRect(G.x - W, 0, W * 2, 78); }
    const l = (small ? 34 : 74) * abs(I) / 100, y = G.y0 + (small ? 26 : 62), q = I > 0 ? -1 : 1, ax = G.x - (small ? 16 : 26);
    if (l > 5) pen.arrow(g, ax, y - q * l / 2, ax, y + q * l / 2, AMP, small ? 3.4 : 6);
    pen.text(g, t ?? `${num(I)} A`, G.x - (small ? 9 : 14), G.y0 + (small ? 54 : 122), small ? 13 : 16, {al: 'right', w: 600, c: AMP});
  };
  const ruler = (g, m, G) => {
    const {small} = m, y = G.gy - G.rule + (small ? 3 : 7), H = small ? 18 : 24, n = floor(G.cm);
    pen.box(g, G.x, y, G.x1 - G.x + (small ? 4 : 12), H, 3, '#f4e3b4'); pen.box(g, G.x, y, G.x1 - G.x + (small ? 4 : 12), 2, 0, '#d8bb72');
    g.strokeStyle = '#8f7434'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(G.X(i), y); g.lineTo(G.X(i), y + (i % 10 ? i % 5 ? 3 : 5 : 7) * (small ? .8 : 1)); } g.stroke();
    for (let i = 10; i <= n; i += 10) pen.text(g, i === 10 || !small ? `${i} cm` : `${i}`, G.X(i), y + H - (small ? 6 : 8), 13, {halo: 0, c: '#6d5620'});
  };
  /* 구리 고리. e 는 기전력(μV, 시계 방향이 +), q 는 흐르는 점의 자리, o.ask 는 바늘을 가림, o.al 진하기, o.ghost 자리만 */
  const path = (G, r, a, cy) => { const l = G.X(r), R = G.X(r + a), h = a * G.z / 2; return [[l, cy + h], [l, cy - h], [R, cy - h], [R, cy + h], [l, cy + h]]; };
  const along = (P, d) => { const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), T = L.reduce((a, b) => a + b, 0); d = ((d % T) + T) % T; let i = 0; while (i < 3 && d > L[i]) d -= L[i++]; const k = d / (L[i] || 1); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; };
  const loop = (g, m, G, r, a, e, o = {}) => {
    const {small} = m, cy = G.cy - (o.dy || 0) * G.z, P = path(G, r, a, cy), wd = small ? 4.6 : 9;
    g.save(); g.globalAlpha *= o.al ?? 1;
    if (o.ghost) { pen.line(g, P, 'rgba(120,90,60,.55)', small ? 1.6 : 2.4, [6, 5]); g.restore(); return P; }
    g.save(); g.shadowColor = 'rgba(60,40,30,.28)'; g.shadowBlur = small ? 4 : 9; g.shadowOffsetY = small ? 1.5 : 3; pen.line(g, P, '#8a4b25', wd); g.restore(); pen.line(g, P, CU, wd * .68); pen.line(g, P, 'rgba(255,232,205,.75)', wd * .16);
    /* 고리 속 전류 */
    const on = clamp((abs(e) - .25) / 1.2, 0, 1);
    if (on && !o.ask) {
      const T = 8 * G.z * a / 2, n = max(8, round(T / (small ? 26 : 44))), q0 = m.mem.q || 0; g.save(); g.globalAlpha *= on;
      for (let i = 0; i < n; i++) { const [x, y] = along(P, q0 + i * T / n); pen.dot(g, x, y, small ? 2.5 : 4.4, '#fff'); g.beginPath(); g.arc(x, y, small ? 2.5 : 4.4, 0, 7); g.strokeStyle = EMF; g.lineWidth = small ? 1.3 : 2.2; g.stroke(); }
      if (o.turn !== 0) { const s = e > 0 ? 1 : -1, d = small ? 7 : 13, L = min(a * G.z * .22, small ? 13 : 26), y = cy + a * G.z * .22; pen.arrow(g, G.X(r) + d + 2, y + s * L, G.X(r) + d + 2, y - s * L, EMF, small ? 2.6 : 4.6); pen.arrow(g, G.X(r + a) - d - 2, y - s * L, G.X(r + a) - d - 2, y + s * L, EMF, small ? 2.6 : 4.6); }
      g.restore();
    }
    /* 윗변에 끼운 작은 검류계 */
    if (o.gauge !== 0) {
      const x = G.X(r + a / 2), y = cy - a * G.z / 2, R = G.gr, t = 1.05 * tanh(e / 11);
      pen.dot(g, x, y, R, '#4a3a68'); pen.dot(g, x, y, R * .8, '#fffdf5');
      if (o.ask) pen.text(g, '?', x, y + .5, R * 1.15, {halo: 0, w: 700, c: EMF});
      else { for (const k of [-1, 0, 1]) pen.line(g, [[x + sin(k * .8) * R * .58, y + R * .3 - cos(k * .8) * R * .78], [x + sin(k * .8) * R * .7, y + R * .3 - cos(k * .8) * R * .95]], GREY, small ? 1 : 1.6); pen.line(g, [[x, y + R * .42], [x + sin(t) * R * .86, y + R * .42 - cos(t) * R * .98]], C.red, small ? 1.6 : 2.8); pen.dot(g, x, y + R * .42, R * .14, '#4a3a68'); }
    }
    g.restore();
    return P;
  };
  /* 오른쪽 변을 잡고 끄는 손 */
  const hand = (g, m, x, y, al = 1) => {
    const s = m.small ? 15 : 30; g.save(); g.globalAlpha *= al;
    const q = g.createLinearGradient(x + s * 4, 0, x + s * 9.4, 0); q.addColorStop(0, '#6b87c9'); q.addColorStop(1, 'rgba(107,135,201,0)');
    pen.line(g, [[x + s * 9.6, y + s * 2.1], [x + s * 1.9, y + s * .55]], q, s * .78); pen.line(g, [[x + s * 2.05, y + s * .58], [x + s * 1.75, y + s * .5]], '#e9eefb', s * .84);
    pen.line(g, [[x + s * 1.3, y + s * .36], [x + s * .62, y + s * .1]], '#f0c39c', s * .62);
    for (const d of [-.34, -.06, .22]) pen.line(g, [[x + s * .58, y + s * d], [x - s * .2, y + s * d]], '#f0c39c', s * .24);
    pen.line(g, [[x + s * .7, y - s * .2], [x + s * .05, y - s * .56]], '#e6b48a', s * .22); g.restore();
  };
  /* 도선 바로 아래에 세로축을 맞춘 그래프. o.max 세로 끝, o.name, o.ticks */
  const plot = (g, m, G, o) => {
    const {small} = m, px = small ? 13 : 15, y = G.gy + (small ? 2 : 6), yb = G.y1 - (small ? 18 : 28), yt = y + (small ? 9 : 18), x0 = m.A.x0 + (small ? 5 : 10), Y = v => yb - (yb - yt) * v / o.max;
    card(g, x0, y, G.x1 - x0 + (small ? 3 : 10), G.y1 - y);
    (o.ticks || []).forEach(v => { pen.line(g, [[G.x, Y(v)], [G.x1, Y(v)]], '#eeebf6', 1.2); pen.text(g, `${v}`, G.x - (small ? 5 : 9), Y(v), 13, {al: 'right', halo: 0, c: C.soft}); });
    pen.line(g, [[G.x, yt - 4], [G.x, yb], [G.x1, yb]], GREY, 1.7);
    for (let i = 10; i <= G.cm - (small ? 3 : 2); i += 10) { pen.line(g, [[G.X(i), yb - 3], [G.X(i), yb + 3]], GREY, 1.4); pen.text(g, i === 10 && o.unit !== 0 || !small ? `${i} cm` : `${i}`, G.X(i), yb + (small ? 9 : 14), 13, {halo: 0, c: C.soft}); }
    pen.text(g, o.name, G.x1 - (small ? 4 : 8), yt + (small ? 3 : 2), px, {al: 'right', w: 600, c: o.c});
    return {Y, yb, yt, y, X: G.X, px};
  };
  const under = (g, P, I, a, b, c, n = 30) => { if (b - a > 1e-3) pen.area(g, [[P.X(a), P.yb], ...Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [P.X(x), P.Y(M.field(I, x))]; }), [P.X(b), P.yb]], c); };
  const Bcurve = (g, m, G, P, I, c = FLUX) => curve(g, x => M.field(I, x), 20 * I / P.top, G.cm, P.X, P.Y, c, m.small ? 2.2 : 3.6);
  const Bplot = (g, m, G, o = {}) => { const P = plot(g, m, G, {max: o.max || 420, name: o.name || (m.small ? '자기장 μT' : '자기장 B (μT)'), c: FLUXT, ticks: [200, 400]}); P.top = o.max || 420; return P; };
  const slowNote = (g, m, t = '20배 느리게 보여 줘요') => { if (!m.small) pen.text(g, t, m.w - 26, m.A.y0 + 4, 14, {al: 'right', c: C.soft}); };
  /* 가만히 있다가 일정한 속력으로 멀어지고, 잠깐 멈춘 뒤 흐려졌다 다시 나타난다. v 는 실제 속력(m/s), d 는 가는 거리(cm) */
  const glide = (m, r0, d, v, o = {}) => {
    const H = o.h ?? .5, go = d / (v * 100 / SLOW), R = o.rest ?? 1.1, F = .5, all = H + go + R + F, t = o.once ? min(m.t, H + go + R) : m.t % all;
    if (still) return {r: r0 + d * (o.still ?? .35), v, al: 1};
    if (t < H) return {r: r0, v: 0, al: o.once ? 1 : ease(t / .35)};
    if (t < H + go) return {r: r0 + d * (t - H) / go, v, al: 1};
    return {r: r0 + d, v: 0, al: 1 - ease((t - H - go - R) / F), end: 1};
  };

  /* ══ 1. 멀어지는 고리 ══ */
  const E1 = s => M.emf(s.I || 100, s.r, s.a, s.v), F1 = s => M.flux(s.I || 100, s.r, s.a), NR = s => M.side(s.I || 100, s.r, s.a, s.v), FR = s => M.side(s.I || 100, s.r + s.a, s.a, s.v);
  const sense = (g, w, h, m) => {
    /* 센서를 옮기며 자기장을 잰다 */
    const {small} = m, G = geo(m, {top: small ? .42 : .44}), x = still || m.mem.own ? 20 : key(m.t, [[0, 5], [.5, 5], [2.3, 10], [3.1, 10], [4.7, 20], [5.5, 20], [7.2, 40], [8.4, 40], [9.2, 5]]), back = !still && m.t % 9.2 > 8.4, far = still ? 40 : back ? 40 : x, B = M.field(100, x), y = G.cy + (small ? 4 : 10), px = small ? 13 : 16;
    bench(g, w, h, m, G, 100);
    const P = Bplot(g, m, G);
    Bcurve(g, m, {cm: G.cm}, P, 100, 'rgba(217,100,12,.2)'); curve(g, v => M.field(100, v), 5, far, P.X, P.Y, FLUX, small ? 2.6 : 4.4);
    for (const [v, t] of [[10, '200'], [20, '100'], [40, '50']]) if (far >= v - .01) { pen.dot(g, P.X(v), P.Y(M.field(100, v)), small ? 4 : 7, FLUXT); pen.text(g, t, P.X(v) + (small ? 4 : 8), P.Y(M.field(100, v)) - (small ? 11 : 18), px, {al: 'left', w: 600, c: FLUXT}); }
    pen.line(g, [[G.X(x), y + (small ? 8 : 16)], [G.X(x), P.Y(B)]], 'rgba(35,96,196,.55)', small ? 1.4 : 2, [5, 4]); pen.dot(g, G.X(x), P.Y(B), small ? 4.6 : 8, DIST);
    wire(g, m, G, 100);
    pen.span(g, G.x, y, G.X(x), y, DIST, small ? 2 : 3, small ? 4 : 7); if (x > 7) pen.chip(g, `${num(x)} cm`, mix(G.x, G.X(x), .5), y + (small ? 15 : 27), px, {c: DIST});
    /* 센서: 끝에 칩이 달린 막대 */
    const s = small ? .55 : 1, X = G.X(x); pen.box(g, X - 9 * s, y - 9 * s, 18 * s, 18 * s, 4 * s, '#2f3b46'); pen.dot(g, X, y, 4 * s, '#ffb25e'); pen.line(g, [[X + 9 * s, y - 9 * s], [X + 40 * s, y - 40 * s]], '#5d6b78', 7 * s);
    pen.chip(g, `${num(B)} μT`, X + 30 * s, y - 54 * s, small ? 14 : 18, {al: 'left', c: FLUXT, W: w});
  };
  /* 띠로 잘라 더하기 */
  const NS = [2, 5, 25], CUT = [[0, 2.6], [2.6, 2.9], [5.5, 5]];
  const slices = (g, w, h, m) => {
    const {small} = m, G = geo(m, {top: small ? .45 : .47}), t = still ? 10 : m.t % 10.5, i = t < 2.6 ? 0 : t < 5.5 ? 1 : 2, n = NS[i], u = clamp((t - CUT[i][0] - .2) / (i === 2 ? 2 : 1.5), 0, 1), al = i === 2 && !still ? 1 - ease((t - 10.1) / .4) : 1, r = 10, a = 10, S = M.strips(100, r, a, n), k = u * n, px = small ? 13 : 16;
    bench(g, w, h, m, G, 100);
    const P = Bplot(g, m, G), d = a / n, top = G.cy - a * G.z / 2, H = a * G.z;
    let sum = 0;
    g.save(); g.globalAlpha = al;
    for (let j = 0; j < n; j++) {
      const on = clamp(k - j, 0, 1); if (!on) continue; sum += S[j] * on;
      const x = r + j * d, B = M.field(100, x), c = `rgba(217,100,12,${.24 + .5 * B / 220})`, gap = n > 9 ? .5 : 1.5;
      pen.box(g, G.X(x) + gap, top + H * (1 - on), d * G.z - gap * 2, H * on, 0, c); pen.box(g, P.X(x) + gap, mix(P.yb, P.Y(B), on), d * G.z - gap * 2, (P.yb - P.Y(B)) * on, 0, c);
    }
    g.restore();
    Bcurve(g, m, G, P, 100); wire(g, m, G, 100); loop(g, m, G, r, a, 0, {gauge: 0});
    for (const q of [r, r + a]) pen.line(g, [[G.X(q), G.cy + H / 2 + (small ? 4 : 8)], [G.X(q), P.yb]], 'rgba(86,100,114,.4)', 1.4, [4, 4]);
    /* 더한 값의 막대. 점선은 아주 얇게 잘랐을 때 */
    const X0 = G.X(r + a) + (small ? 16 : 40), bw = min(G.x1 - X0 - (small ? 4 : 20), small ? 170 : 330), y = G.cy - (small ? 6 : 8), bh = small ? 15 : 28, full = 1.386, K = bw / 1.75, done = u >= 1;
    pen.text(g, small ? `띠 ${n}개` : `띠 ${n}개로 자르면`, X0, y - (small ? 20 : 40), px, {al: 'left', w: 600, c: SIDE});
    pen.box(g, X0, y, bw, bh, 4, 'rgba(255,255,255,.8)'); g.globalAlpha = al; pen.box(g, X0, y, sum * K, bh, 4, done ? FLUX : 'rgba(217,100,12,.5)'); g.globalAlpha = 1;
    pen.line(g, [[X0 + full * K, y - (small ? 5 : 9)], [X0 + full * K, y + bh + (small ? 5 : 9)]], C.ink, small ? 1.6 : 2.4, [4, 3]);
    pen.text(g, `${done ? '모두' : '지금까지'} ${num(sum, 2)} μWb`, X0, y + bh + (small ? 14 : 24), px, {al: 'left', w: 600, c: done ? FLUXT : '#a98b74'});
  };
  /* 멀어지면 넓이가 준다 */
  const shrink = (g, w, h, m) => {
    const {small, s} = m, G = geo(m, {top: small ? .46 : .48}), q = glide(m, 10, 24, 1, {h: .8, rest: 1.2, still: .2}), F = M.flux(100, q.r, 10), e = M.emf(100, q.r, 10, q.v);
    m.mem.e = e; bench(g, w, h, m, G, 100);
    const P = Bplot(g, m, G), px = small ? 13 : 16;
    under(g, P, 100, 10, 20, 'rgba(139,151,162,.16)'); g.save(); g.globalAlpha = q.al; under(g, P, 100, q.r, q.r + 10, 'rgba(217,100,12,.5)'); g.restore(); Bcurve(g, m, G, P, 100);
    wire(g, m, G, 100); loop(g, m, G, 10, 10, 0, {ghost: 1}); loop(g, m, G, q.r, 10, e, {al: q.al}); hand(g, m, G.X(q.r + 10), G.cy + 1.4 * G.z, q.al);
    g.save(); g.globalAlpha = q.al; for (const c of [q.r, q.r + 10]) pen.line(g, [[G.X(c), G.cy + 5 * G.z + (small ? 4 : 8)], [G.X(c), P.yb]], 'rgba(86,100,114,.4)', 1.4, [4, 4]);
    pen.chip(g, `${num(F, 2)}${small ? '' : ' μWb'}`, G.X(q.r + 5), G.cy - (small ? 12 : 22), px, {c: FLUXT}); g.restore();
    slowNote(g, m); return s;
  };
  /* 두 변의 기전력 */
  const bars3 = (g, m, B, n, f, o = {}) => {
    const {small} = m, px = small ? 13 : 16, y0 = B.y + B.h - (small ? 20 : 34), H = y0 - B.y - (small ? 30 : 56), st = B.w / 3, bw = min(st * .62, small ? 26 : 50), K = H / (o.max || 42), X = i => B.x + st * (i + .5);
    card(g, B.x, B.y, B.w, B.h); pen.line(g, [[B.x + 8, y0], [B.x + B.w - 8, y0]], GREY, 1.6);
    pen.text(g, small ? 'μV' : '기전력 (μV)', B.x + (small ? 8 : 16), B.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: EMF});
    [[n, EMF, small ? '가까운' : '가까운 변'], [f, FAR, small ? '먼' : '먼 변'], [n - f, C.ink, '차이']].forEach(([v, c, t], i) => {
      if (i === 2) { pen.line(g, [[X(0) - bw / 2, y0 - n * K], [X(2) + bw / 2, y0 - n * K]], 'rgba(160,58,148,.5)', 1.5, [4, 4]); pen.box(g, X(2) - bw / 2, y0 - n * K, bw, f * K, 3, 'rgba(35,122,130,.2)'); pen.box(g, X(2) - bw / 2, y0 - (n - f) * K, bw, (n - f) * K, 3, '#4d3b73'); } else pen.box(g, X(i) - bw / 2, y0 - v * K, bw, v * K, 3, c);
      pen.text(g, trim(v, small && i === 2 ? 0 : 1), X(i), i === 2 ? y0 - (n - f) * K / 2 : y0 - v * K - (small ? 9 : 15), px, {w: 600, halo: i === 2 ? 0 : 4, c: i === 2 ? '#fff' : c}); pen.text(g, t, X(i), y0 + (small ? 11 : 17), 13, {halo: 0, c: C.soft});
    });
  };
  const sides = (g, w, h, m, o = {}) => {
    const {small, s, A} = m, I = s.I || 100, a = s.a, bw = o.bare ? 0 : small ? 112 : 218, G = geo(m, {x1: w - (small ? 8 : 26) - bw - (bw ? (small ? 6 : 18) : 0), cm: o.cm || (small ? 29 : 28), a: a * 1.06}), px = small ? 13 : 16;
    const r0 = s.r, r = still ? r0 : o.hold ? r0 : key(m.t, [[0, r0 * .68], [.3, r0 * .68], [2, r0], [6, r0], [7.6, r0 * 1.3], [8.4, r0 * .68]]), stop = abs(r - r0) < .02, n = M.side(I, r, a, s.v), f = M.side(I, r + a, a, s.v), e = n - f;
    m.mem.e = e; bench(g, w, h, m, G, I); wire(g, m, G, I); ruler(g, m, G); loop(g, m, G, r, a, o.dims ? 0 : e, {turn: 0, gauge: 0});
    if (o.dims) {
      const y = G.cy - a * G.z * .22, yt = G.cy - a * G.z / 2 - (small ? 11 : 22); pen.span(g, G.x + (small ? 5 : 9), y, G.X(r) - (small ? 3 : 6), y, DIST, small ? 2 : 3, small ? 4 : 6); pen.span(g, G.X(r), yt, G.X(r + a), yt, SIDE, small ? 2 : 3, small ? 4 : 6);
      pen.chip(g, `${num(a)} cm`, G.X(r + a / 2), yt - (small ? 2 : 0), px, {c: SIDE}); pen.chip(g, `${trim(r, 1)} cm`, mix(G.x, G.X(r), .5) + (small ? 3 : 0), y - (small ? 15 : 26), px, {c: DIST});
    }
    const K = a * G.z * .88 / 20 * (o.k || 1), d = small ? 11 : 24, tr = [[r, n, -1, EMF], [r + a, f, 1, FAR]];
    if (!o.dims) tr.forEach(([x, v, q, c]) => { const X = G.X(x) + q * d, l = v * K; pen.arrow(g, X, G.cy + l / 2, X, G.cy - l / 2, c, small ? 4.4 : 9); });
    if (stop && !o.dims && !small) tr.forEach(([x, v, q, c]) => pen.chip(g, `${trim(v, 1)} μV`, G.X(x) + (small ? 9 : 18) * (q < 0 ? 1 : -1), G.cy - a * G.z * .26, px, {al: q < 0 ? 'left' : 'right', c}));
    const vy = G.cy + a * G.z * .3, vx = G.X(r + a / 2), vl = (small ? 16 : 34); pen.arrow(g, vx - vl, vy, vx + vl, vy, SPD, small ? 3.6 : 7); pen.text(g, `${trim(s.v)} m/s`, vx, vy - (small ? 13 : 22), px, {w: 600, c: SPD});
    if (bw) bars3(g, m, {x: w - (small ? 8 : 26) - bw, y: G.y0 + (small ? 2 : 6), w: bw, h: G.H - (small ? 2 : 6)}, n, f, {max: o.max || 34});
    if (!small && stop && !still && !o.hold) pen.text(g, `${num(r0)} cm를 지나는 순간을 멈춘 화면`, G.x1 - 4, A.y0 + 4, 14, {al: 'right', c: C.soft});
    return G;
  };
  /* 잃는 띠와 얻는 띠 */
  const slabs = (g, w, h, m) => {
    const {small} = m, G = geo(m, {top: small ? .46 : .48, cm: 40}), D = 2.4, d = still ? D : key(m.t, [[0, 0], [.9, 0], [3.9, D], [7.6, D], [8.3, 0]]), px = small ? 13 : 16, go = !still && m.t % 8.3 > .9 && m.t % 8.3 < 3.9;
    m.mem.e = go ? 10 : 0; bench(g, w, h, m, G, 100);
    const P = Bplot(g, m, G), top = G.cy - 5 * G.z, LOST = 'rgba(160,58,148,.55)', GAIN = 'rgba(35,122,130,.55)';
    under(g, P, 100, 10 + d, 20, 'rgba(217,100,12,.28)'); under(g, P, 100, 10, 10 + d, LOST, 12); under(g, P, 100, 20, 20 + d, GAIN, 12); Bcurve(g, m, G, P, 100);
    pen.box(g, G.X(10), top, d * G.z, 10 * G.z, 0, 'rgba(160,58,148,.3)'); pen.box(g, G.X(20), top, d * G.z, 10 * G.z, 0, 'rgba(35,122,130,.3)');
    wire(g, m, G, 100); loop(g, m, G, 10, 10, 0, {ghost: 1}); loop(g, m, G, 10 + d, 10, go || still ? 10 : 0, {turn: 0}); hand(g, m, G.X(20 + d), G.cy + 1.6 * G.z);
    const y = P.Y(300);
    pen.text(g, '잃는 띠', G.X(10) - (small ? 4 : 8), P.Y(66), px, {al: 'right', w: 600, c: EMF}); pen.text(g, '얻는 띠', G.X(21) , P.Y(165), px, {al: 'left', w: 600, c: FAR});
    if (!small) { pen.chip(g, '1초에 20 μWb꼴로 잃고 10 μWb꼴로 얻어요', G.x1, y, 16, {al: 'right', c: C.ink}); }
    slowNote(g, m, '100배 느리게 보여 줘요');
  };
  /* 바꿔 보기와 맞추기: 아래 그래프는 거리에 따른 기전력 */
  const freeGeo = m => geo(m, {top: m.small ? .58 : .6, a: 15, cm: 50});
  const eplot = (g, m, G, o = {}) => {
    const {s, b, small} = m, top = o.max || max(30, E1(s) * 1.25), P = plot(g, m, G, {max: top, name: small ? '기전력 μV' : '기전력 (μV), 가로는 가까운 변까지의 거리', c: EMF, ticks: top > 130 ? [100] : top > 60 ? [50] : [10, 20]});
    const line = (q, c, wd) => { let x = 3; while (M.emf(100, x, q.a, q.v) > top && x < 40) x += .1; curve(g, v => M.emf(100, v, q.a, q.v), x, G.cm - 1, P.X, P.Y, c, wd); };
    if (!o.bare && (b.a !== s.a || b.v !== s.v)) line(b, '#c3cad2', small ? 1.8 : 2.8); if (!o.hide) line(s, EMF, small ? 2.4 : 4); return P;
  };
  const free1 = (g, w, h, m) => {
    const {s, small, ui} = m, G = freeGeo(m), tune = ui.tune, hold = m.hold || m.mem.own || tune && ui.wait === 1, q = hold ? {r: s.r, v: tune ? 0 : s.v, al: 1} : glide(m, s.r, min(14, 48 - s.r - s.a), s.v, {once: tune, rest: tune ? 2 : 1, still: 0}), e = M.emf(100, q.r, s.a, q.v), px = small ? 13 : 16;
    m.mem.e = e; bench(g, w, h, m, G, 100); const P = eplot(g, m, G, {hide: tune, max: tune ? 42 : 0, bare: tune});
    if (!tune) { const Y = P.Y(min(P.max || 1e9, M.emf(100, q.r, s.a, s.v))); pen.line(g, [[G.X(q.r), G.cy + s.a * G.z / 2 + (small ? 4 : 8)], [G.X(q.r), P.yb]], 'rgba(35,96,196,.45)', small ? 1.3 : 2, [5, 4]); pen.dot(g, G.X(q.r), Y, small ? 4.6 : 8, EMF); }
    if (tune) { pen.line(g, [[G.x, P.Y(10)], [G.x1, P.Y(10)]], 'rgba(160,58,148,.6)', small ? 1.6 : 2.4, [6, 5]); if (ui.wait !== 1) { pen.line(g, [[G.X(s.r), P.yb], [G.X(s.r), P.Y(E1(s))]], EMF, small ? 3 : 5); pen.dot(g, G.X(s.r), P.Y(min(41, E1(s))), small ? 4.6 : 8, EMF); } }
    wire(g, m, G, 100); loop(g, m, G, q.r, s.a, e, {al: q.al, ask: tune && ui.wait === 1, turn: small || s.a < 8 ? 0 : 1}); g.save(); g.globalAlpha = q.al; if (!ui.k || !hold) hand(g, m, G.X(q.r + s.a), G.cy + s.a * .16 * G.z); g.restore();
    const K = part1.knobs(m)[0]; if (K && hold) pen.knob(g, K.x, K.y, DIST, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    if (hold) { const y = G.cy; pen.span(g, G.x + (small ? 5 : 9), y, G.X(s.r) - (small ? 3 : 6), y, DIST, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${num(s.r)} cm`, mix(G.x, G.X(s.r), .5), y - (small ? 14 : 24), px, {c: DIST}); }
    else if (!tune && q.v) pen.chip(g, `${trim(e, 1)} μV`, G.X(q.r + s.a / 2), G.cy - (small ? 0 : s.a * G.z * .13), px, {c: EMF});
    if (!tune || ui.wait !== 1) slowNote(g, m);
  };
  /* 예상: 나란히 끌기와 멀리 끌기를 번갈아 */
  const tourY = t => key(t, [[0, 0], [.5, 0], [2, 4.4], [3.5, 0], [9, 0]]), tourR = t => key(t, [[0, 10], [4.1, 10], [6.6, 26], [7.2, 26], [8.6, 10], [9, 10]]);
  const tour = (g, w, h, m) => {
    const {small, ui} = m, G = geo(m, {cm: 46, a: small ? 19.5 : 20}), t = still ? 5.2 : m.t, dy = tourY(t), r = tourR(t), v = (tourR(t + .01) - tourR(t - .01)) / .02 * SLOW / 100, e = M.emf(100, r, 10, v), ask = ui.q === 1, px = small ? 14 : 18, u = t % 9;
    m.mem.e = e; bench(g, w, h, m, G, ask ? 0 : 100); wire(g, m, G, 100); ruler(g, m, G);
    loop(g, m, G, 10, 10, 0, {ghost: 1}); loop(g, m, G, r, 10, e, {dy, ask}); hand(g, m, G.X(r + 10), G.cy - (dy - 1.4) * G.z);
    const go = u > .5 && u < 2 ? 1 : u > 4.1 && u < 6.6 ? 2 : 0, x = G.X(r + 5), y = G.cy - dy * G.z + (small ? 3 : 6);
    if (go === 1) pen.arrow(g, x, y + (small ? 18 : 34), x, y - (small ? 10 : 22), SPD, small ? 4 : 8); if (go === 2) pen.arrow(g, x - (small ? 15 : 32), y, x + (small ? 15 : 32), y, SPD, small ? 4 : 8);
    if (!ask) { const t1 = u < 3.7 ? '나란히: 전류 0' : u < 6.9 ? '멀리: 전류가 흘러요' : u < 8.7 ? '다가올 때: 거꾸로' : ''; if (t1) pen.chip(g, t1, G.x1 - (small ? 2 : 6), G.y0 + (small ? 16 : 30), px, {al: 'right', c: u < 3.7 ? SPD : EMF, W: w}); }
    slowNote(g, m);
  };
  /* 비스듬히 끌기 */
  const slant = (g, w, h, m, done) => {
    const {small} = m, G = geo(m, {cm: 42, a: 21}), d = still ? 5 : key(m.t, [[0, 0], [.6, 0], [3.6, 11], [4.4, 11], [5.6, 0]]), k = Math.SQRT1_2, u = m.t % 5.6, go = still || u > .6 && u < 3.6, r = 9 + d * k, dy = -4.6 + d * k, e = go ? M.emf(100, r, 10, k) : 0, px = small ? 13 : 17, L = small ? 40 : 84;
    m.mem.e = done ? e : 0; bench(g, w, h, m, G, 100); wire(g, m, G, 100); ruler(g, m, G); loop(g, m, G, 9, 10, 0, {ghost: 1, dy: -4.6}); loop(g, m, G, r, 10, e, {dy, ask: !done, turn: 0});
    const x = G.X(r + 2.2), y = G.cy - (dy - 2.6) * G.z;
    if (done) { pen.line(g, [[x + L * k, y], [x + L * k, y - L * k], [x, y - L * k]], '#a9b3bd', 1.5, [4, 4]); pen.arrow(g, x, y, x + L * k, y, EMF, small ? 4 : 8); pen.arrow(g, x, y, x, y - L * k, GREY, small ? 4 : 8); }
    pen.arrow(g, x, y, x + L * k, y - L * k, SPD, small ? 4 : 8);
    if (done) { pen.chip(g, small ? '멀어지는 조각 0.71배' : '멀어지는 조각만 선속을 바꿔요: 0.71배', G.x1 - 4, G.y0 + (small ? 15 : 30), px, {al: 'right', c: EMF, W: w}); pen.chip(g, '나란한 조각은 0', G.x1 - 4, G.y0 + (small ? 42 : 72), px, {al: 'right', c: SIDE, W: w}); }
    else pen.chip(g, '45°', x + L * .62, y + (small ? 6 : 10), px, {al: 'left', c: SPD, W: w});
  };
  /* 아주 멀리: 1 m 와 2 m */
  const distant = (g, w, h, m, done) => {
    const {small} = m, G = geo(m, {cm: small ? 248 : 236, a: 46}), px = small ? 13 : 17, a = 10, q = still ? 0 : key(m.t, [[0, 0], [.5, 0], [3.4, 11], [4.1, 11], [5.2, 0]]), go = !still && m.t % 5.2 > .5 && m.t % 5.2 < 3.4, z = small ? 1.9 : 1.5;
    bench(g, w, h, m, G, 100); wire(g, m, G, 100); ruler(g, m, {...G, X: G.X, cm: 0}); for (const i of [100, 200]) pen.text(g, `${i / 100} m`, G.X(i), G.gy - G.rule + (small ? 12 : 20), px, {halo: 0, w: 600, c: '#6d5620'});
    for (const [r, n] of [[100, 1], [200, .25]]) {
      const A = a * z, X = {...G, X: c => G.X(c)}; loop(g, m, X, r + q - A / 2 + a / 2, A, 0, {gauge: 0}); const x = G.X(r + q + a / 2), y = G.cy; pen.arrow(g, x + A * G.z * .5 + 6, y, x + A * G.z * .5 + (small ? 24 : 46), y, SPD, small ? 3.4 : 6);
      const H = small ? 64 : 120, yb = G.cy - A * G.z / 2 - (small ? 14 : 26); if (done) { const hh = H * n * (go || still ? 1 : .96); pen.box(g, x - (small ? 10 : 18), yb - hh, small ? 20 : 36, hh, 3, EMF); pen.text(g, n === 1 ? '1' : '1/4', x, yb - hh - (small ? 9 : 16), px, {w: 600, c: EMF}); } else pen.text(g, '?', x, yb - (small ? 14 : 24), small ? 24 : 40, {w: 700, c: EMF});
    }
    pen.chip(g, small ? '고리는 크게 그렸어요' : '고리(한 변 10 cm)는 1.5배 크게 그렸어요', G.X(150), G.gy - G.rule - (small ? 16 : 28), 13, {c: C.soft, W: w});
  };

  const part1 = {
    k: '멀어지기', nick: '멀어지는 고리',
    s: {r: 10, a: 10, v: 1, I: 100}, b: {r: 10, a: 10, v: 1, I: 100}, act: 'r', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '도선까지의 거리 r', u: 'cm', min: 5, max: 30, step: 1, x0: 5, c: DIST},
      a: {i: 1, at: [0, 1], n: '고리의 한 변 a', u: 'cm', min: 5, max: 15, step: 1, x0: 0, c: SIDE},
      F: {at: [1, 0], n: '고리를 지나는 선속', u: 'μWb', d: 2, c: FLUX, t: FLUXT, f: F1, lo: () => 0, e: s => `0.002 × ${num(s.I || 100)} × ${tint(SIDE, num(s.a))} × ln(${num(s.r + s.a)}/${tint(DIST, num(s.r))})`},
      v: {i: 1, at: [1, 1], n: '멀어지는 속력 v', u: 'm/s', d: 1, min: .5, max: 3, step: .5, x0: 0, c: SPD},
      E: {at: [2, .5], n: '유도 기전력', u: 'μV', d: 1, c: EMF, f: E1, lo: () => 0, e: s => `${tint(EMF, trim(NR(s), 1))} − ${tint(FAR, trim(FR(s), 1))}`},
    },
    l: [['r', 'F', '멀수록 자기장이 약해요'], ['a', 'F'], ['F', 'E', '줄어드는 만큼'], ['v', 'E', '빨리 줄수록']],
    enter(m) { Object.assign(m.mem, {own: 0, e: 0, q: 0}); },
    tick(m, e) { const q = m.mem, I = m.ui.cur ? q.I || 0 : m.s.I || 100; q.p = (q.p || 0) + e * I * (m.small ? .3 : .55); q.q = (q.q || 0) + e * clamp((q.e || 0) / 10, -2.2, 2.2) * (m.small ? 26 : 52); },
    touch(m, id) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; if (id === 'v' && !m.ui.tune) { m.mem.own = 0; m.t = 0; } },
    knobs(m) { if (!m.ui.k) return []; const G = freeGeo(m); return [{id: 'r', x: G.X(m.s.r + m.s.a), y: G.cy, r: m.small ? 30 : 42}]; },
    pull(m, id, x) { const G = freeGeo(m); m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; m.set({r: clamp(round((x - G.x) / G.z - m.s.a), 5, 30)}, 'r'); },
    steps: [
      {
        k: '예상', h: '고리를 어느 쪽으로 끌면<br>전류가 흐를까요?', p: '굵은 도선에 100 A가 흐르고, 옆에 구리 고리가 있어요. 도선과 나란히 끌어 보고, 멀리도 끌어 봐요. 윗변의 바늘은 잠깐 가려 두었어요.',
        s: {r: 10, a: 10, v: 1}, show: [], fix: 1, ui: {q: 1}, ask: ['나란히 끌 때', '멀리 끌 때', '둘 다 흐른다'],
        a: {h: '도선에서 멀어질 때만<br>전류가 흘러요', show: [], ui: {q: 2}, p: ['나란히 끌면 고리를 지나는 ⊗의 수가 그대로예요. 멀리 끌면 줄어들고, 그때만 바늘이 움직여요.', '맞아요. 나란히 끌면 고리를 지나는 ⊗의 수가 그대로인데, 멀리 끌면 줄어들어요.', '움직이기만 해서는 안 돼요. 나란히 끌면 고리를 지나는 ⊗의 수가 그대로라 바늘이 꼼짝하지 않아요.']},
        go: '얼마나 줄까요?',
      },
      {
        k: '자기장', h: '거리가 2배면<br>자기장은 절반이에요', p: '센서를 도선에서 멀리 옮기며 재요. 10 cm에서 200 μT, 20 cm에서 100 μT예요. ⊗는 화면 속으로 들어가는 자기장이고, 진할수록 세요.',
        s: {r: 10, a: 10, v: 1}, show: [], fix: 1, ui: {sense: 1},
      },
      {
        k: '띠', h: '자리마다 세기가 달라<br>띠로 잘라 더해요', p: '띠마다 (자기장 × 넓이)를 더해요. 띠에서 가장 센 왼쪽 끝의 값을 썼더니 조금 넘쳐요. 잘게 자를수록 넘치는 몫이 사라져 <b>ln 2</b>가 든 값, 1.39 μWb에 닿아요.',
        s: {r: 10, a: 10, v: 1}, show: ['F'], lit: ['r', 'a', 'F'], fix: 1, ui: {cut: 1},
      },
      {
        k: '선속', h: '멀어지면 선속이 줄어<br>시계 방향으로 흘러요', p: '고리 아래의 주황 넓이가 고리를 지나는 선속이에요. 멀어질수록 낮은 쪽으로 옮겨 가 줄어들어요. 줄어드는 ⊗를 메우려고 고리의 전류가 시계 방향으로 돌아요.',
        s: {r: 10, a: 10, v: 1}, show: ['F'], lit: ['r', 'F'], fix: 1, ui: {move: 1},
      },
      {
        k: '두 변', h: '가까운 변이 먼 변보다<br>세게 밀어요', p: '움직이는 변 속의 전하는 Bav만큼 위로 밀려요. 가까운 변은 20 μV, 먼 변은 10 μV예요. 고리를 돌며 보면 서로 맞서니 <b>차이 10 μV</b>만 남아요.',
        s: {r: 10, a: 10, v: 1}, show: ['F', 'E'], lit: ['r', 'v', 'E'], fix: 1, ui: {sides: 1},
      },
      {
        k: '합치기', h: '선속으로 세어도<br>똑같은 10 μV예요', p: '고리가 밀리면 왼쪽에서 띠 하나를 잃고 오른쪽에서 띠 하나를 얻어요. 처음에는 1초에 20 μWb꼴로 잃고 10 μWb꼴로 얻어, 줄어드는 빠르기가 10 μWb/s예요.',
        s: {r: 10, a: 10, v: 1}, fix: 1, lit: ['F', 'v', 'E'], ui: {slab: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.r)} cm에서 멀어지면<br>${trim(E1(s), 1)} μV가 생겨요`, p: '고리를 좌우로 끌거나 막대를 움직여 보세요. 고리를 키우면 먼 변이 더 약한 곳으로 가서 기전력이 커져요. <b>ε = μ₀Ia²v / 2πr(r + a)</b>',
        s: {r: 10, a: 10, v: 1}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 순간의 기전력은<br>몇 μV일까요?', p: '도선에는 50 A가 흘러요. 한 변 5 cm인 고리가 도선에서 5 cm 떨어진 곳을 2 m/s로 멀어지고 있어요. μ₀/2π = 2 × 10⁻⁷ T·m/A예요.',
            s: {r: 5, a: 5, v: 2, I: 50}, b: {r: 5, a: 5, v: 2, I: 50}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['10 μV', '20 μV', '30 μV'], ok: 0,
            yes: '맞았어요. 10 μV예요', yp: '5 cm와 10 cm에서 자기장은 200 μT, 100 μT예요. (200 − 100) μT × 0.05 m × 2 m/s = 10 μV예요.',
            why: ['', '가까운 변의 기전력만 센 값이에요. 먼 변도 같은 쪽으로 밀어요.', '두 변을 더한 값이에요. 고리를 한 바퀴 돌며 보면 두 기전력은 같은 편일까요?'],
          },
          {
            h: '기전력이 꼭 10 μV가 되는<br>자리에 고리를 놓으세요', p: '한 변 10 cm인 고리를 이번에는 3 m/s로 끌어요. 고리를 좌우로 옮긴 뒤 끌어 보세요.',
            s: {r: 10, a: 10, v: 3}, b: {r: 10, a: 10, v: 3}, show: [], lit: ['r'], fix: ['a', 'v'], ui: {free: 1, tune: 1, k: 1, wait: 1}, after: {tune: 0, k: 0, wait: 0}, btn: '끌기', throw: () => 1.5, then: m => { m.set({r: 20}); m.mem.own = 0; m.t = 0; },
            ok: ({s}) => abs(E1(s) - 10) < .41, yes: '맞았어요. 20 cm예요', yp: '속력이 3배니 r(r + a)도 3배인 600 cm²가 돼야 해요. 20 × 30 = 600이에요. 3배 먼 30 cm가 아니에요.',
            no: ({s}) => (E1(s) > 10 ? `${trim(E1(s), 1)} μV예요. 아직 너무 가까워요.` : `${trim(E1(s), 1)} μV예요. 너무 멀어졌어요.`),
          },
          {
            h: '45°로 비스듬히 끌면<br>기전력은 어떻게 될까요?', p: '같은 속력 1 m/s로 끌지만, 이번에는 도선에서 비스듬히 멀어져요. 같은 거리를 지나는 순간끼리 견줘요.',
            s: {r: 10, a: 10, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {slant: 1}, after: {slant: 2}, then: m => { m.t = 0; }, ask: ['그대로다', '약 0.71배가 된다', '0이 된다'], ok: 1,
            yes: '맞았어요. 약 0.71배예요', yp: '속도를 나누면 멀어지는 조각은 1 × cos 45° = 0.71 m/s예요. 나란한 조각은 선속을 바꾸지 못해요.',
            why: ['속력은 같아도 도선에서 멀어지는 빠르기는 어떨까요?', '', '나란히 끌 때만 0이에요. 비스듬히 끌면 거리도 늘어나요.'],
          },
          {
            h: '아주 멀리서 거리가 2배면<br>기전력은 몇 배일까요?', p: '한 변 10 cm인 고리 둘을 1 m와 2 m 떨어진 곳에서 같은 속력으로 끌어요.',
            s: {r: 10, a: 10, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {dist: 1}, after: {dist: 2}, ask: ['약 1/2배', '약 1/4배', '약 1/8배'], ok: 1,
            yes: '맞았어요. 약 1/4배예요', yp: 'r이 a보다 훨씬 크면 r(r + a)는 r²에 가까워요. 자기장은 1/r로 줄지만, 두 변의 차이는 1/r²로 줄어요.',
            why: ['자기장의 비율이에요. 기전력은 두 변의 자기장의 차이로 생겨요.', '', '식의 아래쪽 r(r + a)에서 r이 아주 크면 r이 몇 번 곱해진 꼴인가요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.q) return tour(g, w, h, m);
      if (ui.sense) return sense(g, w, h, m);
      if (ui.cut) return slices(g, w, h, m);
      if (ui.move) return shrink(g, w, h, m);
      if (ui.sides) return sides(g, w, h, m);
      if (ui.slab) return slabs(g, w, h, m);
      if (ui.calc) return sides(g, w, h, m, ui.calc > 1 ? {cm: 16, max: 34, k: 1} : {cm: m.small ? 20 : 19, dims: 1, bare: 1});
      if (ui.slant) return slant(g, w, h, m, ui.slant > 1);
      if (ui.dist) return distant(g, w, h, m, ui.dist > 1);
      free1(g, w, h, m);
    },
  };

  /* ══ 2. 전류만 변할 때 ══ 고리는 한 변 10 cm, 저항 1 mΩ. k 는 전류가 1초에 변하는 양(kA/s). 늘면 반시계 방향 */
  const AA = 10, M2 = s => M.mutual(s.r, AA), E2 = s => M2(s) * s.k, turn = k => (k > 0 ? '반시계' : k < 0 ? '시계' : '');
  const two = (g, w, h, m, G, I, k, o = {}) => {
    const e = -M.mutual(o.r ?? 10, AA) * k; m.mem.I = I; m.mem.e = e / 4; bench(g, w, h, m, G, o.blind ? 0 : I); return e;
  };
  const look = e => e / 5;                                                         // 바늘과 점에 쓰는 크기
  /* 예상: 얼음판 위의 고리. 미는 힘은 I·dI/dt 에 비례하니 속도는 I² 에 비례한다 */
  const ramp = u => 100 * ease(u / 2.8), SLIDE = Array.from({length: 121}, (_, i) => i / 20).reduce((a, t) => (a.push(a[a.length - 1] + (ramp(t) / 100) ** 2 / 20), a), [0]);
  const push = (g, w, h, m, ask) => {
    const {small} = m, G = geo(m, {cm: 46, a: 15}), T = ask ? 5 : 6.4, u = still ? (ask ? 2 : 3.2) : max(0, m.t % T - .5), I = ramp(u), k = (ramp(u + .01) - ramp(u - .01)) / .02 / 14, d = ask ? 0 : SLIDE[min(120, round(u * 20))] + (u * 20 - round(u * 20)) / 20 * (I / 100) ** 2, al = still ? 1 : ask ? 1 : 1 - ease((u - 5.3) / .5), r = 10 + d * 4.6, e = two(g, w, h, m, G, I, k, {r, blind: ask}), px = small ? 14 : 18;
    wire(g, m, G, I); loop(g, m, G, 10, AA, 0, {ghost: 1}); loop(g, m, G, r, AA, look(e), {al, ask}); ruler(g, m, G);
    if (ask) { hand(g, m, G.X(20), G.cy + 1.6 * G.z); pen.text(g, '?', G.X(15), G.cy, small ? 30 : 56, {w: 700, c: EMF}); } else if (I * k > 20) { const l = (small ? 30 : 62) * min(1, I * k / 300); pen.arrow(g, G.X(r + AA) + (small ? 7 : 14), G.cy, G.X(r + AA) + (small ? 11 : 24) + l, G.cy, DIST, small ? 4 : 8); }
    pen.chip(g, small ? '미끄러운 얼음판' : '아주 미끄러운 얼음판 위예요', G.x1 - 4, G.y0 + (small ? 14 : 26), small ? 13 : 15, {al: 'right', c: SIDE, W: w}); if (!ask) pen.chip(g, '움직임은 크게 그렸어요', G.x1 - 4, small ? G.gy - G.rule - 13 : G.y0 + 66, px - (small ? 1 : 3), {al: 'right', c: C.soft, W: w});
  };
  /* 전류가 커지면 곡선도 넓이도 같은 비율로 */
  const ratio = (g, w, h, m) => {
    const {small} = m, G = geo(m, {top: small ? .5 : .52}), I = still ? 100 : key(m.t, [[0, 20], [.4, 20], [2.8, 100], [4.6, 100], [6.2, 50], [7.6, 50], [8.6, 20]]), px = small ? 13 : 16; two(g, w, h, m, G, I, 0); m.mem.e = 0;
    const P = Bplot(g, m, G); under(g, P, I, 10, 20, 'rgba(217,100,12,.5)'); Bcurve(g, m, G, P, 100, 'rgba(217,100,12,.18)'); Bcurve(g, m, G, P, I); wire(g, m, G, I); loop(g, m, G, 10, AA, 0, {gauge: 0});
    for (const c of [10, 20]) pen.line(g, [[G.X(c), G.cy + 5 * G.z + (small ? 4 : 8)], [G.X(c), P.yb]], 'rgba(86,100,114,.4)', 1.4, [4, 4]);
    /* 전류와 선속의 곧은 선 */
    const B = {x: G.X(20) + (small ? 14 : 44), y: G.y0 + (small ? 1 : 0)}; B.w = G.x1 - B.x + (small ? 3 : 10); B.h = G.th - (small ? 3 : 8); card(g, B.x, B.y, B.w, B.h);
    const x0 = B.x + (small ? 12 : 26), yb = B.y + B.h - (small ? 19 : 32), X = v => x0 + (B.w - (small ? 24 : 56)) * v / 110, Y = f => yb - (yb - B.y - (small ? 24 : 42)) * f / 1.5, F = M.flux(I, 10, AA);
    pen.line(g, [[x0, Y(1.5)], [x0, yb], [X(110), yb]], GREY, 1.6); pen.line(g, [[x0, yb], [X(106), Y(M.flux(106, 10, AA))]], 'rgba(217,100,12,.28)', small ? 2.4 : 4); pen.line(g, [[x0, yb], [X(I), Y(F)]], FLUX, small ? 2.8 : 5);
    pen.line(g, [[X(I), yb], [X(I), Y(F)]], 'rgba(184,69,47,.55)', 1.5, [4, 4]); pen.dot(g, X(I), Y(F), small ? 4.4 : 8, FLUXT);
    pen.text(g, small ? '선속' : '고리를 지나는 선속', x0 - (small ? 4 : 10), B.y + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: FLUXT}); pen.text(g, small ? '전류' : '도선의 전류', X(110), yb + (small ? 11 : 17), px, {al: 'right', halo: 0, w: 600, c: AMP});
    if (!small) pen.text(g, `${num(F, 2)} ÷ ${num(I)} = 0.0139`, X(106), yb - 16, 15, {al: 'right', halo: 3, w: 600, c: FAR});
  };
  /* 시간 그래프 한 장 */
  const tgraph = (g, m, B, o) => {
    const {small} = m, px = small ? 13 : 15, x0 = B.x + (small ? 30 : 48), X = t => x0 + (B.x + B.w - (small ? 8 : 20) - x0) * t, y0 = B.y + B.h * (o.mid ?? .55), K = o.k ?? (B.h * (o.amp ?? .3));
    card(g, B.x, B.y, B.w, B.h); pen.line(g, [[x0, B.y + (small ? 18 : 30)], [x0, B.y + B.h - (small ? 6 : 12)]], GREY, 1.5); pen.line(g, [[x0, y0], [X(1), y0]], GREY, 1.5);
    pen.text(g, o.name, B.x + (small ? 7 : 14), B.y + (small ? 11 : 18), px, {al: 'left', halo: 0, w: 600, c: o.c});
    (o.marks || []).forEach(([v, t]) => { pen.line(g, [[x0, y0 - v * K], [X(1), y0 - v * K]], '#eeebf6', 1.2); pen.text(g, t, x0 - (small ? 4 : 7), y0 - v * K, 13, {al: 'right', halo: 0, c: C.soft}); });
    if (o.pale) pen.line(g, o.f.map(([t, v]) => [X(t), y0 - v * K]), o.pale, small ? 2 : 3);
    const L = [], u = o.u; for (let i = 0; i < o.f.length; i++) { const [t, v] = o.f[i]; if (t <= u) L.push([X(t), y0 - v * K]); else { const [a, b] = o.f[i - 1] || [0, v]; L.push([X(u), y0 - mix(b, v, (u - a) / (t - a || 1)) * K]); break; } }
    if (L.length > 1) pen.line(g, L, o.c, small ? 2.6 : 4.4); if (L.length) pen.dot(g, ...L[L.length - 1], small ? 4 : 7, o.c); return {X, Y: v => y0 - v * K, y0};
  };
  const halves = (m, k) => { const {w, h, A, small} = m, x = A.x0 + (w - A.x0) * k, y = A.y0 + (small ? 0 : 26), H = h - y - (small ? 5 : 16), gp = small ? 5 : 14; return [0, 1].map(i => ({x, y: y + i * (H + gp) / 2, w: w - x - (small ? 6 : 24), h: (H - gp) / 2})); };
  /* 사다리꼴 전류: [몫, 전류] 로 적은 한 바퀴 0.1초 */
  const TRAP = [[0, 0], [.1, 0], [.3, 100], [.5, 100], [.9, 0], [1, 0]], lin = (K, u) => { let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0] || 1), 0, 1)); };
  const stepE = [[0, 0], [.1, 0], [.1, 69.3], [.3, 69.3], [.3, 0], [.5, 0], [.5, -34.7], [.9, -34.7], [.9, 0], [1, 0]];
  const slopes = (g, w, h, m) => {
    const {small} = m, k = small ? .47 : .46, [P, Q] = halves(m, k), G = geo(m, {x1: P.x - (small ? 4 : 14), cm: 22.5, a: 15}), T = 8, u = still ? .2 : min(1, m.t % (T + .6) / T), I = lin(TRAP, u), rate = u > .1 && u < .3 ? 5 : u > .5 && u < .9 ? -2.5 : 0, e = two(g, w, h, m, G, I, rate);
    wire(g, m, G, I); loop(g, m, G, 10, AA, look(e)); ruler(g, m, G);
    const px = small ? 13 : 16; pen.chip(g, rate > 0 ? (small ? '늘어요' : '전류가 늘어요') : rate < 0 ? (small ? '천천히 줄어요' : '천천히 줄어요') : I > 50 ? (small ? '그대로' : '100 A 그대로') : '전류 없음', G.X(15), G.cy - 5 * G.z - G.gr - (small ? 15 : 28), px, {c: rate ? AMP : SIDE, W: P.x - 2});
    const a = tgraph(g, m, P, {name: small ? '전류 A' : '도선의 전류 (A)', c: AMP, u, f: TRAP.map(([t, v]) => [t, v / 100]), pale: 'rgba(184,69,47,.22)', marks: [[1, '100']], mid: .84, amp: small ? .52 : .56});
    const b = tgraph(g, m, Q, {name: small ? '기전력 μV' : '고리의 기전력 (μV)', c: EMF, u, f: stepE.map(([t, v]) => [t, v / 70]), pale: 'rgba(160,58,148,.2)', marks: [[.99, '69'], [-.495, '−35']], mid: small ? .66 : .64, amp: small ? .38 : .38});
    pen.line(g, [[a.X(u), a.y0], [b.X(u), b.Y(.99)]], 'rgba(90,100,115,.35)', 1.4, [4, 4]); if (!small) pen.text(g, '80배 느리게 보여 줘요', w - 26, m.A.y0 + 8, 14, {al: 'right', c: C.soft});
  };
  /* 두 변이 받는 힘 */
  const forces = (g, w, h, m) => {
    const {small} = m, G = geo(m, {cm: small ? 34 : 36, a: 11.5}), T = 8, u = still ? .24 : m.t % T / T, K = [[0, 20], [.05, 20], [.4, 100], [.5, 100], [.85, 20], [1, 20]], I = lin(K, u), up = u > .05 && u < .4 ? 1 : u > .5 && u < .85 ? -1 : 0, e = two(g, w, h, m, G, I, up * 3), px = small ? 13 : 17;
    wire(g, m, G, I); loop(g, m, G, 10, AA, look(e)); ruler(g, m, G);
    if (up) {
      const L = (small ? 40 : 96) * I / 100, y = G.cy - 2.6 * G.z, W = small ? 4.4 : 9; for (const [x, q, n] of [[10, 1, 1], [20, -1, .5]]) { const X = G.X(x) + q * up * (small ? 6 : 11); pen.arrow(g, X, y, X + q * up * L * n, y, x === 10 ? EMF : FAR, W); }
      const t = up > 0 ? '밀려나요' : '끌려와요', X = G.X(20) + (small ? 12 : 34), l = (small ? 18 : 42) * (.4 + .6 * I / 100), yy = G.cy + 1.4 * G.z; pen.arrow(g, up > 0 ? X : X + l * 2, yy, up > 0 ? X + l * 2 : X, yy, DIST, small ? 5 : 11); pen.text(g, t, X + (small ? 20 : 46), yy + (small ? 20 : 36), px, {w: 600, c: DIST});
    }
    pen.chip(g, up > 0 ? '전류가 늘 때' : up < 0 ? '전류가 줄 때' : '그대로일 때: 힘 0', G.x1 - 4, G.y0 + (small ? 14 : 28), px, {al: 'right', c: up ? AMP : SIDE, W: w});
  };
  /* 전력선 아래에 세운 고리 */
  const gridLine = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0, W = w - x0, yg = h - (small ? 26 : 60), yw = A.y0 + (small ? 30 : x0 ? 42 : 58), a = still ? .5 : m.t * 1.6, c = cos(a), v = sin(a), px = small ? 13 : 16;
    m.mem.I = 0; m.mem.e = 0; pen.fade(g, 0, 0, w, yg, '#cfe2f5', '#f5f8fc'); pen.fade(g, 0, yg, w, h - yg, '#b9d1a0', '#9dbb83');
    for (const [q, r] of [[.16, 30], [.3, 44], [.55, 34], [.86, 48]]) pen.dot(g, x0 + W * q, yg + r * (small ? .25 : .5), r * (small ? .6 : 1.3), 'rgba(140,175,120,.45)');
    pen.box(g, 0, yg, w, h - yg, 0, '#a8c48e');
    const tower = (X, s) => { const q = (yg - yw) * 1.0, c0 = '#77838f', L = (p, d) => pen.line(g, p.map(([a, b]) => [X + a * q * s, yg - b * q]), c0, d); L([[-.13, 0], [-.045, .82], [-.03, 1.1]], small ? 2 : 3.6); L([[.13, 0], [.045, .82], [.03, 1.1]], small ? 2 : 3.6); for (let i = 0; i < 6; i++) { const b = i / 6 * .86, d = (i + 1) / 6 * .86, e1 = .13 - .1 * b, e2 = .13 - .1 * d; L([[-e1, b], [e2, d], [-e2, d], [e1, b]], small ? 1 : 1.7); } L([[-.24, 1.06], [.24, 1.06]], small ? 2 : 4); L([[-.24, 1.06], [0, 1.16], [.24, 1.06]], small ? 1.2 : 2); pen.box(g, X - 2, yg - q * 1.06, small ? 4 : 6, q * .06, 1, '#5c7f9c'); };
    tower(x0 + W * .07, .8); tower(x0 + W * .95, .8);
    pen.line(g, [[x0 - 20, yw], [w + 20, yw]], '#4a3f3a', small ? 3.4 : 6); const n = small ? 9 : 14; for (let i = 0; i < n; i++) { const X = x0 + W * ((i + .5) / n) + c * (small ? 10 : 20); pen.dot(g, X, yw, small ? 1.6 : 2.8, '#ffe2c4'); }
    if (abs(c) > .1) pen.arrow(g, x0 + W * .24 - c * (small ? 20 : 44), yw - (small ? 11 : 22), x0 + W * .24 + c * (small ? 20 : 44), yw - (small ? 11 : 22), AMP, small ? 3.4 : 6);
    /* 높이 20 m 와 실제 크기의 고리 */
    const hx = x0 + W * (small ? .2 : .2), q = (yg - yw) / 20, lx = x0 + W * .36, sz = max(q, 6); pen.span(g, hx, yw + 5, hx, yg - 2, DIST, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '20 m', hx, mix(yw, yg, .5), px, {c: DIST}); g.strokeStyle = CU; g.lineWidth = small ? 1.8 : 3; g.strokeRect(lx, yg - sz, sz, sz);
    /* 돋보기 속의 고리 */
    const R = small ? 58 : 118, cx = x0 + W * (small ? .62 : .6), cy = mix(yw, yg, .55), S = R * 1.05, al = abs(c);
    pen.line(g, [[lx + sz / 2, yg - sz / 2], [cx - R * .9, cy + R * .45]], 'rgba(60,80,110,.5)', 1.6, [5, 4]); pen.dot(g, cx, cy, R + (small ? 3 : 5), '#5f6f80'); pen.dot(g, cx, cy, R, '#f7f5fd');
    g.save(); g.beginPath(); g.arc(cx, cy, R - 1, 0, 7); g.clip(); const p = small ? 17 : 30, rr = (small ? 3.6 : 6.4) * (.45 + .55 * al), d = rr * .66; g.strokeStyle = `rgba(217,100,12,${.15 + .75 * al})`; g.lineWidth = small ? 1.2 : 2; g.beginPath(); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const X = cx + i * p, Y = cy + j * p; g.moveTo(X + rr, Y); g.arc(X, Y, rr, 0, TAU); if (c > 0) { g.moveTo(X - d, Y - d); g.lineTo(X + d, Y + d); g.moveTo(X + d, Y - d); g.lineTo(X - d, Y + d); } else { g.moveTo(X + 1, Y); g.arc(X, Y, 1, 0, TAU); } } g.stroke(); g.restore();
    const Q = [[cx - S / 2, cy + S / 2], [cx - S / 2, cy - S / 2], [cx + S / 2, cy - S / 2], [cx + S / 2, cy + S / 2], [cx - S / 2, cy + S / 2]]; pen.line(g, Q, '#8a4b25', small ? 4.6 : 8); pen.line(g, Q, CU, small ? 3 : 5.6);
    const gr = small ? 12 : 22, th = v * .8, gy = cy - S / 2; pen.dot(g, cx, gy, gr, '#4a3a68'); pen.dot(g, cx, gy, gr * .8, '#fffdf5'); pen.line(g, [[cx, gy + gr * .42], [cx + sin(th) * gr * .86, gy + gr * .42 - cos(th) * gr * .98]], C.red, small ? 1.6 : 2.8);
    pen.chip(g, '한 변 1 m', cx, cy + S / 2 - (small ? 13 : 26), px, {c: SIDE}); pen.chip(g, '약 3.9 mV', cx, cy + (small ? -6 : 0), small ? 14 : 20, {c: EMF});
    if (!small) pen.text(g, '전선 한 가닥에 1000 A만 흐른다고 보았어요. 200배 느리게 보여 줘요', w - 26, h - 22, 14, {al: 'right', halo: 0, c: '#40582c'}); else pen.text(g, '전선 한 가닥, 1000 A', w - 8, h - 12, 13, {al: 'right', halo: 0, c: '#40582c'});
    veil(g, x0, h);
  };
  /* 바꿔 보기 · 맞추기: 아래는 거리에 따른 M */
  const mgeo = m => geo(m, {top: m.small ? .56 : .56, cm: 46});
  const free2 = (g, w, h, m) => {
    const {s, small, ui} = m, G = mgeo(m), px = small ? 13 : 16, tune = ui.half, ask = tune && ui.wait === 1, T = s.k ? 15 / abs(s.k) : 4, u = still ? .6 : m.t % T / T, I = tune ? 100 * u : s.k > 0 ? 100 * u : s.k < 0 ? 100 * (1 - u) : 50, e = two(g, w, h, m, G, I, s.k, {r: s.r}), m0 = M2({r: 10}), P = plot(g, m, G, {max: 26, name: small ? 'M (nH)' : '상호 인덕턴스 M (nH), 가로는 도선까지의 거리', c: FAR, ticks: [10, 20]});
    if (!tune) curve(g, x => M.mutual(x, AA), 3.5, G.cm - 1, P.X, P.Y, FAR, small ? 2.4 : 4);
    else { pen.line(g, [[P.X(10), P.yb], [P.X(10), P.Y(m0)]], '#9fb8bb', small ? 5 : 9); pen.text(g, '처음', P.X(10), P.Y(m0) - (small ? 9 : 14), 13, {w: 600, c: '#5f7d81'}); pen.line(g, [[G.x, P.Y(m0 / 2)], [G.x1, P.Y(m0 / 2)]], 'rgba(160,58,148,.6)', small ? 1.6 : 2.4, [6, 5]); if (!small) pen.text(g, '처음의 절반', G.x1 - 8, P.Y(m0 / 2) - 14, 15, {al: 'right', w: 600, c: EMF}); if (!ask) pen.line(g, [[P.X(s.r), P.yb], [P.X(s.r), P.Y(M2(s))]], FAR, small ? 5 : 9); }
    if (!ask) { pen.line(g, [[G.X(s.r), G.cy + 5 * G.z + (small ? 4 : 8)], [G.X(s.r), P.Y(M2(s))]], 'rgba(35,96,196,.45)', small ? 1.3 : 2, [5, 4]); pen.dot(g, P.X(s.r), P.Y(M2(s)), small ? 4.6 : 8, FAR); }
    wire(g, m, G, I); loop(g, m, G, s.r, AA, look(e), {ask, turn: small ? 0 : 1}); const K = part2.knobs(m)[0]; if (K) pen.knob(g, K.x, K.y, DIST, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    if (s.r > 7) { pen.span(g, G.x + (small ? 5 : 9), G.cy, G.X(s.r) - (small ? 3 : 6), G.cy, DIST, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${num(s.r)} cm`, mix(G.x, G.X(s.r), .5) + (small ? 2 : 0), G.cy - (small ? 14 : 24), px, {c: DIST}); }
    if (!tune && s.k) pen.chip(g, turn(s.k), G.X(s.r + 5), G.cy - (small ? 0 : 26), px, {c: EMF});
  };
  /* 문제: 0.01초에 끊기 */
  const cut = (g, w, h, m, done) => {
    const {small} = m, [P, Q] = halves(m, small ? .47 : .46), G = geo(m, {x1: P.x - (small ? 4 : 14), cm: 22.5, a: 15}), K = [[0, 100], [.35, 100], [.65, 0], [1, 0]], T = 5, u = still ? .5 : min(1, m.t % (T + 1) / T), I = lin(K, u), on = u > .35 && u < .65, e = two(g, w, h, m, G, I, on ? -10 : 0), px = small ? 13 : 16;
    wire(g, m, G, I); loop(g, m, G, 10, AA, done ? look(e) : 0, {ask: !done}); ruler(g, m, G);
    const a = tgraph(g, m, P, {name: small ? '전류 A' : '도선의 전류 (A)', c: AMP, u, f: K.map(([t, v]) => [t, v / 100]), pale: 'rgba(184,69,47,.22)', marks: [[1, '100']], mid: .8, amp: small ? .46 : .5}); pen.span(g, a.X(.35), a.y0 + (small ? 8 : 15), a.X(.65), a.y0 + (small ? 8 : 15), SIDE, 2, 4); pen.text(g, small ? '0.01초' : '0.01초', a.X(.68), a.y0 + (small ? 10 : 16), px, {al: 'left', w: 600, c: SIDE});
    if (done) { const b = tgraph(g, m, Q, {name: small ? '기전력 μV' : '고리의 기전력 (μV)', c: EMF, u, f: [[0, 0], [.35, 0], [.35, 1], [.65, 1], [.65, 0], [1, 0]], pale: 'rgba(160,58,148,.2)', marks: [[1, '139']], mid: .84, amp: small ? .5 : .54}); if (!b) return; }
    else { card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, small ? '기전력 μV' : '고리의 기전력 (μV)', Q.x + (small ? 7 : 14), Q.y + (small ? 11 : 18), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: EMF}); pen.text(g, '?', Q.x + Q.w / 2, Q.y + Q.h * .56, small ? 34 : 60, {halo: 0, w: 700, c: EMF}); }
  };
  /* 문제: 교류 */
  const ac = (g, w, h, m, done) => {
    const {small} = m, [P, Q] = halves(m, small ? .47 : .46), G = geo(m, {x1: P.x - (small ? 4 : 14), cm: 22.5, a: 15}), T = 6, u = still ? .25 : m.t % T / T, f = t => sin(t * 3 * PI), d = t => cos(t * 3 * PI), I = 100 * f(u), e = two(g, w, h, m, G, I, done ? 5 * d(u) : 0), N = 90;
    wire(g, m, G, I, ' '); loop(g, m, G, 10, AA, look(e), {ask: !done}); ruler(g, m, G);
    const A1 = tgraph(g, m, P, {name: '도선의 전류', c: AMP, u, f: Array.from({length: N + 1}, (_, i) => [i / N, f(i / N)]), pale: 'rgba(184,69,47,.22)', mid: .58, amp: .28}), pk = [1 / 6, 1 / 2, 5 / 6];
    if (done) { const B1 = tgraph(g, m, Q, {name: '고리의 기전력', c: EMF, u, f: Array.from({length: N + 1}, (_, i) => [i / N, d(i / N)]), pale: 'rgba(160,58,148,.2)', mid: .58, amp: .28}); for (const t of pk) { pen.line(g, [[A1.X(t), A1.Y(f(t))], [B1.X(t), B1.y0]], 'rgba(90,100,115,.5)', 1.5, [4, 4]); pen.dot(g, B1.X(t), B1.y0, small ? 3.6 : 6, EMF); } }
    else { card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '고리의 기전력', Q.x + (small ? 7 : 14), Q.y + (small ? 11 : 18), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: EMF}); pen.text(g, '?', Q.x + Q.w / 2, Q.y + Q.h * .56, small ? 34 : 60, {halo: 0, w: 700, c: EMF}); }
    for (const t of pk) { pen.dot(g, A1.X(t), A1.Y(f(t)), small ? 4.6 : 8, '#fff'); pen.dot(g, A1.X(t), A1.Y(f(t)), small ? 3.4 : 6, AMP); }
  };
  /* 문제: 도선이 고리의 한가운데 위를 지날 때 */
  const middle = (g, w, h, m, done) => {
    const {small, A} = m, G0 = geo(m, {cm: 46, a: small ? 13 : 14}), cx = A.x0 + (w - A.x0) * .5, G = {...G0, x: cx, X: c => cx + c * G0.z, gy: h + 40, rule: 0}, I = still ? 80 : key(m.t, [[0, 20], [.5, 20], [3.5, 100], [4.3, 100], [6.2, 20], [6.6, 20]]), p = small ? 21 : 37, px = small ? 13 : 17; m.mem.I = I; m.mem.e = 0;
    pen.fade(g, 0, 0, w, h, '#eae5f7', '#faf8fe');
    for (const q of [-1, 1]) for (let i = .78; i < 22; i++) { const X = cx + q * i * p; if (X < A.x0 - p || X > w + p) continue; const B = M.field(I, i * p / G.z), a = clamp(.06 + B / 260, 0, .95) * clamp(B / 6, 0, 1), r = (small ? 3.3 : 5.6) * (.62 + .5 * min(1, B / 260)), d = r * .66; g.strokeStyle = `rgba(217,100,12,${a})`; g.lineWidth = small ? 1.1 : 1.7; g.beginPath(); for (let Y = G.cy - p * 9; Y < h + p; Y += p) { if (!small && Y < A.y0 + 2) continue; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); if (q > 0) { g.moveTo(X - d, Y - d); g.lineTo(X + d, Y + d); g.moveTo(X + d, Y - d); g.lineTo(X - d, Y + d); } else { g.moveTo(X + 1, Y); g.arc(X, Y, 1, 0, TAU); } } g.stroke(); }
    veil(g, A.x0, h); const H = AA * G.z;
    if (done) { const a = I / 100; pen.box(g, cx - H / 2, G.cy - H / 2, H / 2, H, 0, `rgba(35,122,130,${.42 * a})`); pen.box(g, cx, G.cy - H / 2, H / 2, H, 0, `rgba(217,100,12,${.42 * a})`); }
    loop(g, m, G, -AA / 2, AA, 0, {ask: !done, gauge: 0}); wire(g, m, {...G, y0: G.y0 - (small ? 7 : 54), o: {}}, I);
    const gx = cx + H / 2, R = G.gr; pen.dot(g, gx, G.cy, R, '#4a3a68'); pen.dot(g, gx, G.cy, R * .8, '#fffdf5'); if (done) { pen.line(g, [[gx, G.cy + R * .42], [gx, G.cy - R * .5]], C.red, small ? 1.6 : 2.8); pen.chip(g, '나오는 ⊙', cx - H / 2 - (small ? 8 : 18), G.cy + (small ? 18 : 0), px, {al: 'right', c: FAR, W: w}); pen.chip(g, '들어가는 ⊗', cx + H / 2 + (small ? 16 : 30), G.cy + (small ? 18 : 0), px, {al: 'left', c: FLUXT, W: w}); } else pen.text(g, '?', gx, G.cy + .5, R * 1.15, {halo: 0, w: 700, c: EMF});
  };

  const part2 = {
    k: '전류 변화', nick: '전류만 변할 때',
    s: {r: 10, k: 5}, b: {r: 10, k: 5}, act: 'k', cols: '1.15fr 1fr 1.1fr 1fr',
    n: {
      r: {i: 1, at: [0, 0], n: '도선까지의 거리 r', u: 'cm', min: 5, max: 30, step: 1, x0: 5, c: DIST},
      k: {i: 1, at: [0, 1], n: '전류가 1초에 변하는 양', u: 'kA/s', min: -10, max: 10, step: 1, c: AMP},
      M: {at: [1, 0], n: '상호 인덕턴스 M', u: 'nH', d: 1, c: FAR, f: M2, lo: () => 0, hi: () => 24, e: s => `2 × 10 × ln(${num(s.r + 10)}/${tint(DIST, num(s.r))})`},
      E: {at: [2, .5], n: '유도 기전력', u: 'μV', d: 1, c: EMF, f: E2, tag: s => turn(s.k), e: s => `${tint(FAR, num(M2(s), 1) + ' nH')} × ${tint(AMP, num(s.k) + ' kA/s')}`},
      i: {at: [3, .5], n: '고리의 전류', u: 'mA', d: 1, c: '#8a6100', f: s => E2(s), tag: () => '', e: () => '고리의 저항 1 mΩ'},
    },
    l: [['r', 'M', '고리의 자리와 크기'], ['M', 'E'], ['k', 'E', '빨리 변할수록'], ['E', 'i']],
    enter(m) { Object.assign(m.mem, {own: 0, e: 0, q: 0, I: 0}); m.ui.cur = 1; },
    tick: (m, e) => { m.ui.cur = 1; part1.tick(m, e); },
    touch(m) { m.mem.own = 1; if (m.ui.half) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const G = mgeo(m); return [{id: 'r', x: G.X(m.s.r + AA), y: G.cy, r: m.small ? 30 : 42}]; },
    pull(m, id, x) { const G = mgeo(m); m.mem.own = 1; if (m.ui.half) m.ui.wait = 1; m.set({r: clamp(round((x - G.x) / G.z - AA), 5, 30)}, 'r'); },
    steps: [
      {
        k: '예상', h: '고리는 두고 전류만 키우면<br>고리는 어떻게 될까요?', p: '고리를 얼음판 위에 놓고 손으로 잡고 있어요. 도선의 전류가 0에서 100 A로 커지는 동안 손을 놓으면 어떻게 될까요?',
        s: {r: 10, k: 5}, show: [], fix: 1, ui: {push: 1}, ask: ['도선 쪽으로 끌려간다', '바깥으로 밀려난다', '꼼짝하지 않는다'],
        a: {h: '닿지도 않았는데<br>바깥으로 밀려나요', show: [], ui: {push: 2}, p: ['반대예요. 커지는 선속을 막으려고 전류가 거꾸로 돌고, 그 전류가 도선에서 밀려나요.', '맞아요. 커지는 선속을 막으려고 전류가 거꾸로 돌고, 그 전류가 도선에서 밀려나요.', '고리가 움직이지 않아도 지나는 선속은 커져요. 그래서 전류가 생기고 힘을 받아요.']},
        go: '얼마나 생길까요?',
      },
      {
        k: '비율', h: '전류가 커지는 만큼<br>선속도 똑같이 커져요', p: '곡선 전체가 같은 비율로 솟으니 넓이도 그래요. 1 A마다 늘 0.0139 μWb예요. 전류와 상관없는 이 비율 13.9 nH를 <b>상호 인덕턴스 M</b>이라고 해요.',
        s: {r: 10, k: 5}, show: ['M'], lit: ['r', 'M'], fix: 1, ui: {ratio: 1},
      },
      {
        k: '기울기', h: '전류가 변하는 빠르기가<br>기전력이 돼요', p: '전류가 아무리 커도 그대로면 기전력은 0이에요. 1초에 5 kA꼴로 늘면 69 μV, 절반 빠르기로 줄면 반대쪽으로 35 μV예요. <b>ε = −M dI/dt</b>',
        s: {r: 10, k: 5}, show: ['M', 'E'], lit: ['k', 'M', 'E'], fix: 1, ui: {slope: 1},
      },
      {
        k: '힘', h: '늘 때는 밀려나고<br>줄 때는 끌려와요', p: '가까운 변의 전류가 도선과 반대면 밀고, 같으면 당겨요. 먼 변은 거꾸로지만 힘이 절반이에요. 언제나 선속의 변화를 줄이는 쪽으로 움직이려고 해요.',
        s: {r: 10, k: 5}, fix: 1, lit: ['k', 'E', 'i'], ui: {force: 1},
      },
      {
        k: '전력선', h: '전력선 아래의 고리로<br>불을 켤 수 있을까요?', p: '1000 A 교류 전선 20 m 아래에 한 변 1 m인 고리를 세워도 약 3.9 mV뿐이에요. 건전지 하나만큼 얻으려면 약 390번 감아야 해요. 실제 세 가닥 전선은 서로 지워 더 약해요.',
        s: {r: 10, k: 5}, fix: 1, lit: [], ui: {grid: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.k ? `${s.k > 0 ? '늘어나는' : '줄어드는'} 전류에<br>${num(abs(E2(s)), 1)} μV가 생겨요` : '전류가 그대로면<br>아무 일도 없어요'), p: '고리를 좌우로 끌고, 전류가 변하는 빠르기도 바꿔 보세요. 도선의 전류는 0과 100 A 사이를 되풀이해요. <b>M = (μ₀a/2π) ln((r + a)/r)</b>',
        s: {r: 10, k: 5}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전류를 끊는 동안<br>평균 기전력은 얼마일까요?', p: '100 A를 0.01초 만에 0으로 끊어요. 고리는 도선에서 10 cm 떨어졌고 한 변이 10 cm예요. ln 2 = 0.69예요.',
            s: {r: 10, k: -10}, b: {r: 10, k: -10}, show: [], lit: [], keep: 1, fix: 1, ui: {cut: 1}, after: {cut: 2}, then: m => { m.t = 0; }, ask: ['100 μV', '약 139 μV', '200 μV'], ok: 1,
            yes: '맞았어요. 약 139 μV예요', yp: '선속은 2 × 10⁻⁷ × 100 × 0.1 × ln 2 = 1.39 μWb였어요. 이것이 0.01초에 사라지니 139 μV예요.',
            why: ['먼 변의 자기장이 고리 전체에 고르게 있다고 본 값이에요.', '', '가까운 변의 자기장이 고리 전체에 고르게 있다고 본 값이에요. 안쪽은 더 약해요.'],
          },
          {
            h: '교류 전류가 가장 큰 순간<br>고리의 기전력은?', p: '도선에 위아래로 오가는 교류가 흘러요. 그래프의 점이 전류가 가장 큰 순간이에요.',
            s: {r: 10, k: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {ac: 1}, after: {ac: 2}, then: m => { m.t = 0; }, ask: ['가장 크다', '0이다', '가장 클 때의 절반이다'], ok: 1,
            yes: '맞았어요. 0이에요', yp: '꼭대기에서는 전류가 늘지도 줄지도 않아요. 기전력은 전류가 0을 지날 때, 가장 가파르게 변하는 순간에 가장 커요.',
            why: ['전류의 크기가 아니라 변하는 빠르기가 기전력을 정해요. 꼭대기의 기울기는요?', '', '꼭대기에서 그래프의 기울기를 보세요.'],
          },
          {
            h: 'M이 처음의 절반이 되는<br>자리에 고리를 놓으세요', p: '처음에는 도선에서 10 cm 떨어져 있었어요. 거리를 2배로 하면 절반이 될까요? 고리를 끌어 놓고 재 보세요.',
            s: {r: 10, k: 5}, b: {r: 10, k: 5}, act: 'r', show: [], lit: ['r'], fix: ['k'], ui: {half: 1, k: 1, wait: 1}, after: {half: 0, k: 0, wait: 0}, btn: '재기', throw: () => .9, then: m => { m.set({r: 24}); },
            ok: ({s}) => abs(M2(s) / M2({r: 10}) - .5) < .016, yes: '맞았어요. 약 24 cm예요', yp: 'ln((r + 10)/r)이 ln 2의 절반, 곧 ln √2여야 해요. 10/r = √2 − 1 = 0.41에서 r은 약 24 cm예요.',
            no: ({s}) => (M2(s) > M2({r: 10}) / 2 ? `처음의 ${num(M2(s) / M2({r: 10}), 2)}배예요. 더 멀리 가야 해요.` : `처음의 ${num(M2(s) / M2({r: 10}), 2)}배예요. 너무 멀리 갔어요.`),
          },
          {
            h: '도선이 고리의 한가운데<br>위를 지나면 기전력은?', p: '껍질로 감싼 도선을 고리 위에 걸쳐 놓았어요. 도선은 고리를 반으로 가르고, 전류가 커졌다 작아졌다 해요.',
            s: {r: 10, k: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {mid: 1}, after: {mid: 2}, then: m => { m.t = 0; }, ask: ['가까우니 가장 크다', '늘 0이다', '반쪽만큼 생긴다'], ok: 1,
            yes: '맞았어요. 늘 0이에요', yp: '도선의 오른쪽에서는 자기장이 들어가고 왼쪽에서는 나와요. 두 선속이 똑같아 늘 지워지니 전류가 어떻게 변해도 기전력이 없어요.',
            why: ['가까운 곳의 자기장은 세요. 그런데 도선의 양쪽에서 방향이 같을까요?', '', '양쪽 반을 모두 세어 보세요. 부호까지요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.push) return push(g, w, h, m, ui.push === 1);
      if (ui.ratio) return ratio(g, w, h, m);
      if (ui.slope) return slopes(g, w, h, m);
      if (ui.force) return forces(g, w, h, m);
      if (ui.grid) return gridLine(g, w, h, m);
      if (ui.cut) return cut(g, w, h, m, ui.cut > 1);
      if (ui.ac) return ac(g, w, h, m, ui.ac > 1);
      if (ui.mid) return middle(g, w, h, m, ui.mid > 1);
      free2(g, w, h, m);
    },
  };

  Flow.add('X24-01', {parts: [part1, part2]});
})();
