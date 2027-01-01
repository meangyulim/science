/* X54-06 라모어 세차와 자기 공명. 계산은 X54-06-model.js.
   화살은 물속 양성자(수소 원자핵)의 작은 자석을 아주 많이 더한 자기화다. z 는 위(자기장 쪽), x 는 오른쪽, y 는 화면 뒤쪽. γ > 0 이라 위에서 보면 시계 방향으로 돈다.
   화면의 빠르기: 1 T 에서 1초에 0.2 바퀴(실제의 약 2억분의 1) */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X54_06;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2, exp} = Math, RAD = PI / 180, TAU = 2 * PI;
  const BC = C.plum, MC = C.orange, MT = C.orangeT, TQ = C.red, FC = C.blue, B1 = C.green, TM = '#7b5a2e', GREY = '#8b97a2', HC = '#9a6a2c';
  const RATE = .2, N1 = '실제보다 약 2억 배 느리게 그렸어요';
  const key = (t, K) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u * u * (3 - 2 * u); return mix(K[i - 1][1], K[i][1], e); }
    return K[K.length - 1][1];
  };
  const clock = (m, L, st) => (still ? st : m.t % L);
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#f5f3f8', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), y0 = A.y0 + (small ? 4 : 16), y1 = h - (small ? 6 : 14); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const sub = (g, m, t) => { const B = area(m); pen.text(g, t, B.x0 + B.W / 2, B.y1 - (m.small ? 5 : 7), m.small ? 13 : 15, {halo: 0, c: C.soft}); };
  const fs = m => (m.small ? 13 : 16);
  /* 흰 테를 두른 화살 */
  const force = (g, a, b, c, w = 6) => {
    const x = a[0], y = a[1], L = hypot(b[0] - x, b[1] - y); if (L < 3) return;
    const u = [(b[0] - x) / L, (b[1] - y) / L], n = [-u[1], u[0]], k = min(w * 2.4, L * .6), q = w / 2, e = w * 1.4 * min(1, k / (w * 1.6)), at = (d, s) => [x + u[0] * d + n[0] * s, y + u[1] * d + n[1] * s], P = [at(0, -q), at(L - k, -q), at(L - k, -e), at(L, 0), at(L - k, e), at(L - k, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3); pen.area(g, P, c);
  };
  /* ══ 입체 ══ (x, y) 는 원점의 자리, z 는 길이 1 의 화소, az 는 옆으로 돌려 보는 각 */
  const eye = (x, y, z, az = 0, e = 21 * RAD) => { const ce = cos(e), se = sin(e), ca = cos(az), sa = sin(az), V = v => { const X = v[0] * ca - v[1] * sa, Y = v[0] * sa + v[1] * ca; return [x + X * z, y - (v[2] * ce + Y * se) * z]; }; V.z = z; V.az = az; V.o = [x, y]; return V; };
  const hoop = (V, r, z, a0, a1, n = 48) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return V([r * cos(a), r * sin(a), z]); });
  const drop = (g, V, k = .17) => { const [x, y] = V.o, r = V.z * k, s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, 'rgba(235,245,255,.95)'); s.addColorStop(1, 'rgba(120,168,226,.55)'); pen.dot(g, x, y, r, s); };
  /* 도는 화살. n 은 시계 방향으로 돈 바퀴 수(음수면 반시계), tail 은 남길 자취(바퀴) */
  const gyro = (g, m, V, th, n, o = {}) => {
    const r = sin(th * RAD), z = cos(th * RAD), v = M.precess(th, n, o.ph || 0), ph = (o.ph || 0) - TAU * n, sg = o.dir || 1, c = o.c || MC, lw = m.small ? 1.4 : 2, O = V.o;
    pen.area(g, [O, ...hoop(V, r, z, 0, TAU)], o.face || 'rgba(232,124,44,.09)'); pen.line(g, hoop(V, r, z, 0, TAU, 72), 'rgba(190,100,40,.38)', lw, [5, 5]);
    const arc = min(o.tail == null ? .38 : o.tail, abs(n)) * TAU; if (arc > .05) { const P = hoop(V, r, z, ph + sg * arc, ph, 30); for (let i = 1; i < P.length; i++) { g.globalAlpha = i / 30; pen.line(g, [P[i - 1], P[i]], c, (m.small ? 3 : 5) * (.35 + .65 * i / 30)); } g.globalAlpha = 1; }
    if (o.drop !== 0) drop(g, V);
    force(g, O, V(v), c, o.w || (m.small ? 5.5 : 10));
    if (o.T) { const k = o.T, t = [v[1] * sg, -v[0] * sg, 0]; force(g, V(v), V([v[0] + t[0] * k, v[1] + t[1] * k, v[2]]), TQ, m.small ? 4 : 7); }
    return V(v);
  };
  /* 두 극 사이. B 는 T, up 이 −1 이면 아래로 향한 자기장 */
  const geo = (m, x0, x1, o = {}) => {
    const {small} = m, B = area(m), T = small ? 15 : 32, W = x1 - x0, yT = B.y0 + T + (o.top || 0), rr = W * (small ? .47 : .46), rx = min(rr, B.H * (small ? .62 : .56)), ry = rx * .11, yB = B.y1 - T - ry - (small ? 15 : 24), L = min((yB - yT - ry) * (small ? .58 : .66), rr * .86), cx = (x0 + x1) / 2;
    return {B, T, yT, yB, rx, ry, L, cx, W, tag: yT + ry + (small ? 12 : 20), V: eye(cx, yB - max(L * .46, (yB - yT - L * 1.32) / 2 + L * .3), L, o.az)};
  };
  const pole = (g, m, G, top, N) => {
    const {cx, rx, T, yT, yB} = G, ry = rx * .11, a = top ? yT - T : yB, b = top ? yT : yB + T, s = g.createLinearGradient(cx - rx, 0, cx + rx, 0); s.addColorStop(0, '#8b97a8'); s.addColorStop(.3, '#dde3ea'); s.addColorStop(1, '#7d8a9d');
    const E = (y, a0, a1) => Array.from({length: 31}, (_, i) => { const q = mix(a0, a1, i / 30); return [cx + rx * cos(q), y + ry * sin(q)]; });
    pen.area(g, [...E(a, PI, TAU), ...E(b, 0, PI)], s); pen.area(g, [...E(b - (m.small ? 3 : 6), PI, 0).slice().reverse().reverse(), ...E(b, 0, PI)], N ? '#cf6a5c' : '#6b8fc9'); if (!top) pen.area(g, E(a, 0, TAU), '#eef1f5');
    pen.text(g, N ? 'N' : 'S', cx, (a + b) / 2 + ry * .5 - (m.small ? 1 : 3), m.small ? 13 : 18, {halo: 0, w: 700, c: N ? '#a8362a' : '#2f4f8f'});
  };
  const lines = (g, m, G, B, up = 1, a = 1) => {
    const n = max(2, round(B * 4)), {cx, rx, yT, yB, L} = G; g.save(); g.globalAlpha = a;
    for (let i = 0; i < n; i++) { const x = cx + rx * .9 * (n > 1 ? 2 * i / (n - 1) - 1 : 0), k = m.small ? 4 : 7, y = mix(yB, yT, .8); pen.line(g, [[x, yB + 1], [x, yT]], 'rgba(160,58,148,.3)', m.small ? 1.3 : 2); pen.area(g, [[x, y - k * up], [x - k * .7, y + k * .7 * up], [x + k * .7, y + k * .7 * up]], 'rgba(160,58,148,.6)'); } g.restore();
  };
  const cell = (g, m, G, B, o = {}) => { const u = o.up || 1; pole(g, m, G, 0, u > 0); lines(g, m, G, B, u, o.a); pole(g, m, G, 1, u < 0); };
  /* 위에서 본 시계. hands: [각, 색, 굵기, 길이]. 각은 오른쪽에서 반시계로 잰 것 */
  const dial = (g, m, x, y, r, hands, o = {}) => {
    pen.dot(g, x, y + r * .05, r * 1.05, 'rgba(40,40,90,.09)'); pen.dot(g, x, y, r, '#fff'); pen.line(g, Array.from({length: 61}, (_, i) => [x + r * cos(i / 60 * TAU), y + r * sin(i / 60 * TAU)]), '#cfc6da', m.small ? 1.4 : 2);
    for (const [a, c, w, k = .88] of hands) force(g, [x, y], [x + r * k * cos(a), y - r * k * sin(a)], c, w);
    if (o.dot !== 0) { const q = m.small ? 4.5 : 8; pen.dot(g, x, y, q, '#fff'); pen.line(g, Array.from({length: 25}, (_, i) => [x + q * cos(i / 24 * TAU), y + q * sin(i / 24 * TAU)]), BC, m.small ? 1.4 : 2.2); if (o.down) { const k = q * .6; pen.line(g, [[x - k, y - k], [x + k, y + k]], BC, 1.8); pen.line(g, [[x - k, y + k], [x + k, y - k]], BC, 1.8); } else pen.dot(g, x, y, q * .34, BC); }
  };

  /* ══ 1. 도는 자석 ══ */
  /* 작은 자석 열넷을 이어 더하면 기운 화살 */
  const CH = (() => { const n = 14, to = M.precess(55, 0, -.5), R = Array.from({length: n}, (_, i) => { const z = 2 * M.roll(i, 1) - 1, a = TAU * M.roll(i, 2), q = sqrt(1 - z * z); return [q * cos(a), q * sin(a), z].map(v => v * .2); }), s = [0, 1, 2].map(k => R.reduce((p, v) => p + v[k], 0)); let p = [0, 0, 0]; return [p, ...R.map(v => (p = p.map((x, k) => x + v[k] + (to[k] - s[k]) / n)))]; })();
  const s1 = {B: 1, th: 60}, MHz = B => num(M.larmor(B), 2);
  const ask1 = (g, m) => {
    const B = area(m), G = geo(m, B.x0, B.x1), t = clock(m, 9, 7), k = still ? 14 : t < .01 ? 3 : min(14, 3 + floor(t / .36)), big = key(t, [[4.1, 0], [5, 1]]), out = t > 8.5 ? (9 - t) / .5 : 1;
    cell(g, m, G, 1); drop(g, G.V); const P = CH.map(G.V);
    g.save(); g.globalAlpha = out < 1 ? max(out, .15) : 1; for (let i = 0; i < k; i++) { g.globalAlpha = (out < 1 ? out : 1) * mix(1, .45, big) + (i < 3 && out < 1 ? (1 - out) : 0); pen.arrow(g, ...P[i], ...P[i + 1], HC, m.small ? 2 : 3.2); } g.globalAlpha = out * big; if (big > .02) force(g, G.V.o, G.V(M.precess(55, 0, -.5)), MC, m.small ? 5.5 : 10); g.restore();
    const px = fs(m), T = G.V(M.precess(55, 0, -.5)); if (big > .6 && out > .5) pen.text(g, '?', T[0] + (m.small ? 20 : 40), T[1] - (m.small ? 4 : 10), m.small ? 26 : 46, {w: 600, c: BC});
    sub(g, m, big > .5 ? '모두 더한 화살 하나로 그려요' : '작은 자석을 하나씩 이어 더해요');
  };
  const spinScene = (g, m, n, o = {}) => {
    const B = area(m), side = o.dial, G = geo(m, B.x0, side ? B.x0 + B.W * (m.small ? .6 : .62) : B.x1), T = o.B || m.s.B, up = o.up || 1, px = fs(m);
    cell(g, m, G, T, {up, a: o.la}); const tip = gyro(g, m, G.V, o.th || m.s.th, n * up, {T: o.T, dir: up, ph: -.6});
    if (side) { const r = min(B.W * (m.small ? .17 : .15), (G.yB - G.yT) * .36), x = B.x0 + B.W * .82, y = (G.yT + G.yB) / 2 + (m.small ? 2 : 6); dial(g, m, x, y, r, [...(o.more || []), [-.6 - TAU * n * up, MC, m.small ? 4.5 : 8]], {down: up < 0}); pen.text(g, '위에서 본 모습', x, y - r - (m.small ? 12 : 20), px, {w: 600, c: C.soft}); if (o.cap) pen.text(g, o.cap, x, y + r + (m.small ? 14 : 24), px, {w: 600, c: o.cc || MT}); }
    return {G, tip, B};
  };
  const why = (g, m) => {
    const B = area(m), G = geo(m, B.x0, B.x1), t = clock(m, 9, 7.5), n = 16, k = still ? 11 : min(n, max(1, floor((t - .3) / .4) + 1)), V = G.V, th = 60, r = sin(th * RAD), z = cos(th * RAD), at = i => V(M.precess(th, i / n, -.6)), px = fs(m);
    cell(g, m, G, 1); pen.line(g, hoop(V, r, z, 0, TAU, 72), 'rgba(190,100,40,.3)', m.small ? 1.3 : 2, [5, 5]); drop(g, V);
    for (let i = max(0, k - 4); i < k; i++) { g.globalAlpha = .12 + .08 * (i - k + 4); pen.line(g, [V.o, at(i)], MC, m.small ? 4 : 7); } g.globalAlpha = 1;
    force(g, V.o, at(k), MC, m.small ? 5.5 : 10); for (let i = 0; i < k; i++) { g.globalAlpha = i < k - 1 ? .55 : 1; pen.arrow(g, ...at(i), ...at(i + 1), TQ, m.small ? 2.4 : 4.4); } g.globalAlpha = 1;
    sub(g, m, m.small ? '빨간 조각: 돌림힘이 옆으로 민 만큼' : '빨간 조각은 돌림힘이 조금씩 옆으로 민 만큼이에요');
  };
  /* 팽이 */
  const topBody = (g, m, V, th, n, sp) => {
    const a = th * RAD, ph = -.6 + TAU * n, N = [sin(a) * cos(ph), sin(a) * sin(ph), cos(a)], U = [cos(a) * cos(ph), cos(a) * sin(ph), -sin(a)], W = [-sin(ph), cos(ph), 0], P = (d, r, q) => V([0, 1, 2].map(i => N[i] * d + (U[i] * cos(q) + W[i] * sin(q)) * r)), ring = (d, r) => Array.from({length: 41}, (_, i) => P(d, r, i / 40 * TAU)), O = V([0, 0, 0]), A = ring(.52, .36), lw = m.small ? 1.4 : 2.2;
    pen.area(g, Array.from({length: 33}, (_, i) => { const q = i / 32 * TAU; return [O[0] + N[0] * V.z * .3 + cos(q) * V.z * .34, O[1] + V.z * .03 + sin(q) * V.z * .09]; }), 'rgba(60,60,90,.13)');
    const k = 1.16; pen.line(g, hoop(V, sin(a) * k, cos(a) * k, 0, TAU, 60), 'rgba(40,90,190,.35)', lw, [5, 5]); { const R = hoop(V, sin(a) * k, cos(a) * k, ph - min(.38, n) * TAU, ph, 30); for (let i = 1; i < R.length; i++) { g.globalAlpha = i / 30; pen.line(g, [R[i - 1], R[i]], FC, (m.small ? 3 : 5) * (.35 + .65 * i / 30)); } g.globalAlpha = 1; }
    for (let i = 0; i < 40; i++) pen.area(g, [O, A[i], A[i + 1]], i % 2 ? '#8a5f3a' : '#8f643e'); pen.area(g, A, '#c08b56'); for (let i = 0; i < 6; i++) pen.area(g, [P(.52, 0, 0), ...Array.from({length: 5}, (_, j) => P(.52, .35, sp + i * TAU / 6 + j * .13))], i % 2 ? '#f3d7a8' : '#a8693a');
    pen.line(g, ring(.52, .36), '#6b4526', lw); pen.line(g, [P(.52, 0, 0), P(.86, 0, 0)], '#6b4526', m.small ? 4 : 7); force(g, P(.8, 0, 0), P(1.16, 0, 0), FC, m.small ? 4 : 7);
    const c = P(.42, 0, 0); force(g, c, [c[0], c[1] + V.z * .36], '#39434d', m.small ? 4 : 7); return ph;
  };
  const top = (g, m) => {
    const B = area(m), G = geo(m, B.x0 + B.W * .5, B.x1), n = still ? .3 : m.t * RATE, px = fs(m), cx = B.x0 + B.W * .25, z = min(G.L * 1.25, B.W * .24, (G.yB - B.y0) * .6), V = eye(cx, G.yB - (m.small ? 2 : 6), z), yT = G.yB - (m.small ? 1 : 2);
    pen.area(g, Array.from({length: 49}, (_, i) => { const q = i / 48 * TAU; return [cx + cos(q) * min(B.W * .22, z * 1.05), yT + sin(q) * z * .24]; }), '#e6dcc9'); topBody(g, m, V, 32, n, still ? .4 : m.t * 7);
    cell(g, m, G, 1); gyro(g, m, G.V, 50, n, {ph: -.6, T: 0});
    pen.chip(g, m.small ? '팽이: 반시계' : '팽이는 반시계 방향', cx, m.small ? B.y0 + 12 : G.tag, px, {c: FC, W: m.w});
    pen.chip(g, m.small ? '화살: 시계' : '화살은 시계 방향', G.cx, G.tag, px, {c: MT, W: m.w});
    sub(g, m, m.small ? '위에서 본 방향이에요. 아주 느리게 그렸어요' : '위에서 본 방향이에요. 화살은 실제보다 약 2억 배 느리게 그렸어요');
  };
  const three = (g, m) => {
    const B = area(m), t = clock(m, 7.5, 1.9), n = still ? .32 : key(t, [[.4, 0], [.9, .05]]) + clamp((t - .9) / 4.9, 0, 1) * .95, px = fs(m), w = B.W / 3;
    [30, 60, 90].forEach((th, i) => { const G = geo(m, B.x0 + w * i + 2, B.x0 + w * (i + 1) - 2, {top: m.small ? 0 : 0}); cell(g, m, G, 1); gyro(g, m, G.V, th, n, {ph: -.6, tail: .9, T: .42}); pen.chip(g, `${th}°`, G.cx, G.tag, px, {c: MT}); });
    sub(g, m, n > .995 ? '셋이 함께 한 바퀴를 마쳤어요' : m.small ? '빨간 화살표: 돌림힘. 아주 느리게 그렸어요' : '빨간 화살표는 돌림힘이에요. ' + N1);
  };
  const two = (g, m) => {
    const B = area(m), t = clock(m, 8, 7), n = clamp((t - .4) / 6, 0, 1), px = fs(m), w = B.W / 2;
    [1, 3].forEach((T, i) => { const G = geo(m, B.x0 + w * i + 3, B.x0 + w * (i + 1) - 3); cell(g, m, G, T); gyro(g, m, G.V, 60, n * T, {ph: -.6, tail: .45}); pen.chip(g, `${T} T`, G.cx - G.rx * .55, G.tag, px, {c: BC}); pen.chip(g, `${floor(n * T + .002)}바퀴`, G.cx + G.rx * .5, G.tag, px, {c: FC}); });
    sub(g, m, N1);
  };
  /* 원자핵 하나의 두 칸 */
  const levels = (g, m) => {
    const B = area(m), {small} = m, t = clock(m, 9, 7.6), u = key(t, [[.3, .45], [2.6, 1]]), px = fs(m), mid = B.y0 + B.H * (small ? .5 : .54), gap = B.H * (small ? .27 : .29) * u, x0 = B.x0 + (small ? 62 : 150), x1 = B.x1 - (small ? 66 : 150), yU = mid - gap, yD = mid + gap, r = small ? 11 : 21, n = small ? 7 : 9, X = i => mix(x0 + r * 1.6, x1 - r * 1.6, i / (n - 1)), hit = small ? 4 : 5, f = key(t, [[5.1, 0], [5.9, 1]]);
    for (const [y, c] of [[yU, '#a9b4d8'], [yD, '#dfb58f']]) pen.box(g, x0, y, x1 - x0, small ? 4 : 7, 3, c);
    const nu = (x, y, d) => { pen.ball(g, x, y - r * 1.05, r * .62, '#c9857a'); pen.arrow(g, x, y - r * 1.05 + d * r * .95, x, y - r * 1.05 - d * r * .95, d > 0 ? MC : FC, small ? 2.4 : 4); };
    for (let i = 0; i < n; i++) if (i !== hit) { nu(X(i), yU, -1); } for (let i = 0; i < n; i++) if (i !== hit) nu(X(i), yD, 1); nu(X(hit), mix(yD, yU, f), f < .5 ? 1 : -1);
    if (u > .7) { const a = clamp((u - .7) / .3, 0, 1); g.save(); g.globalAlpha = a; pen.span(g, x0 - (small ? 12 : 26), yU, x0 - (small ? 12 : 26), yD, FC, small ? 1.8 : 3, small ? 4 : 6); pen.text(g, 'hf', x0 - (small ? 30 : 54), mid, small ? 16 : 24, {w: 600, c: FC}); g.restore(); }
    if (t > 3.1 && t < 5.3) { const q = (t - 3.1) / 2.1, e = mix(B.x0 + (small ? 70 : 170), X(hit) - r * 1.3, min(1, q)), y = mid + (small ? 2 : 0), P = []; for (let i = 0; i <= 50; i++) { const x = e - (small ? 84 : 190) + i / 50 * (small ? 84 : 190); if (x > x0 - 6) P.push([x, y + sin((x - e) / (small ? 6 : 12)) * (small ? 8 : 18) * sin(PI * i / 50)]); } if (P.length > 2) pen.line(g, P, B1, small ? 2 : 3.4); }
    pen.text(g, '아래', x1 + (small ? 8 : 18), yU - r * .8, px, {al: 'left', w: 600, c: FC}); pen.text(g, '위', x1 + (small ? 8 : 18), yD - r * .8, px, {al: 'left', w: 600, c: MT});
    sub(g, m, small ? '위쪽이 백만 개에 약 3개만 많아요' : '1 T, 약 27 ℃의 물에서는 위쪽이 백만 개에 약 3개만 더 많아요');
  };
  const part1 = {
    k: '세차', nick: '도는 자석', s: {...s1}, b: {...s1}, act: 'B', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      B: {i: 1, at: [0, 0], n: '자기장', u: 'T', d: 1, min: .5, max: 3, step: .1, x0: 0, c: BC},
      th: {i: 1, at: [0, 1], n: '기운 각', u: '°', min: 10, max: 90, step: 5, x0: 0, c: MC, t: MT},
      T: {at: [1, 0], n: '돌림힘', u: 'M·T', d: 2, c: TQ, lo: () => 0, f: s => M.torque(s.B, s.th), e: s => `M × ${tint(BC, num(s.B, 1) + ' T')} × sin ${tint(MT, num(s.th) + '°')}`},
      H: {at: [1, 1], n: '도는 원의 반지름', u: 'M', d: 2, c: HC, lo: () => 0, f: s => M.side(s.th), e: s => `M × sin ${tint(MT, num(s.th) + '°')}`},
      f: {at: [2, .5], n: '세차 진동수', u: 'MHz', d: 2, c: FC, lo: () => 0, f: s => M.larmor(s.B), e: s => `42.58 × ${tint(TQ, num(M.torque(s.B, s.th), 2))} ÷ ${tint(HC, num(M.side(s.th), 2))}`},
    },
    l: [['B', 'T', '세게 밀고'], ['th', 'T'], ['th', 'H', '큰 원을 돌고'], ['T', 'f', '밀수록 빠르게'], ['H', 'f', '클수록 느리게']],
    steps: [
      {
        k: '예상', h: '기운 자석 화살을 자기장 속에<br>놓으면 어떻게 움직일까요?', p: '물속 수소 원자핵(양성자)은 하나하나가 아주 작은 자석이에요. 이 실험의 <b>화살</b>은 그것을 아주 많이 더한 것이고, 자기화 M이라고 불러요. 자기장은 위로 향해요.',
        s: {B: 1, th: 55}, b: {B: 1, th: 55}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['자기장 쪽으로 선다', '좌우로 흔들린다', '둘레를 빙빙 돈다'],
        a: {h: '서지도 흔들리지도 않고<br>둘레를 빙빙 돌아요', show: [], ui: {ask: 2}, p: ['나침반 바늘이라면 그렇지요. 그런데 원자핵은 자석이면서 팽이처럼 각운동량도 있어요. 그래서 서지 않고 옆으로 돌아요.', '흔들리려면 먼저 자기장 쪽으로 끌려가야 해요. 원자핵은 팽이처럼 각운동량이 있어서 옆으로만 움직여요.', '맞아요. 원자핵은 자석이면서 팽이처럼 각운동량도 있어요. 그래서 기운 채로 둘레를 돌아요. 이것을 세차라고 해요.']},
        go: '왜 서지 않을까요?',
      },
      {
        k: '까닭', h: '돌림힘이 늘 옆을 향해서<br>서지 못하고 돌아요', p: '자기장이 주는 돌림힘은 화살과 자기장 모두에 직각이에요. 각운동량은 돌림힘 쪽으로 조금씩 바뀌니, 화살 끝은 늘 옆으로만 가요. 옆으로 간 조각을 이으면 원이에요.',
        s: {...s1}, b: {...s1}, show: ['B', 'T'], lit: ['B', 'T'], fix: 1, ui: {why: 1},
      },
      {
        k: '팽이', h: '팽이의 세차와 같지만<br>도는 방향은 반대예요', p: '위에서 보아 반시계로 도는 팽이는 반시계로 세차해요. 무게는 팽이를 눕히려 하고 자기장은 화살을 세우려 해요. 그래서 양성자의 화살은 시계 방향으로 돌아요.',
        s: {...s1}, b: {...s1}, show: ['B', 'T'], lit: ['T'], fix: 1, ui: {top: 1},
      },
      {
        k: '기운 각', h: '30°든 90°든 한 바퀴 도는<br>시간이 똑같아요', p: '많이 누울수록 돌림힘이 커지지만, 화살 끝이 도는 원도 꼭 그만큼 커져요. 둘이 비겨서 기운 각은 진동수에 남지 않아요.',
        s: {B: 1, th: 90}, b: {B: 1, th: 30}, act: 'th', show: ['B', 'th', 'T', 'H', 'f'], lit: ['th', 'T', 'H', 'f'], fix: 1, ui: {three: 1},
      },
      {
        k: '자기장', h: '자기장이 3배면<br>3배로 빨리 돌아요', p: '양성자의 화살은 1 T에서 1초에 4258만 번 돌아요. 원자핵마다 정해진 수 γ(자기 회전비)에 자기장만 곱하면 돼요. 이 빠르기를 <b>라모어 진동수</b>라고 해요.',
        s: {B: 3, th: 60}, b: {B: 1, th: 60}, show: ['B', 'th', 'T', 'H', 'f'], lit: ['B', 'T', 'f'], fix: 1, ui: {two: 1},
      },
      {
        k: '하나씩', h: '원자핵 하나의 두 칸도<br>같은 진동수의 전파와 맞아요', p: '원자핵 하나를 재면 자기장 쪽(위) 아니면 반대쪽(아래)뿐이고, 두 에너지의 차는 hf예요. 세차의 f와 같은 값이에요. 화살은 이 두 수의 아주 작은 차이가 모인 거예요.',
        s: {B: 1, th: 60}, b: {B: 1, th: 60}, show: ['B', 'f'], lit: ['B', 'f'], fix: 1, ui: {levels: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `1초에 ${num(round(M.larmor(s.B) * 100))}만 번<br>돌아요`, p: '기운 각을 바꿔도 진동수는 그대로예요. γ/2π는 양성자에서 42.58 MHz/T이고, M은 화살의 길이예요. <b>dM/dt = γM × B, ω = γB</b>',
        s: {B: 1.5, th: 60}, b: {B: 1, th: 60}, act: 'B', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '회색 바늘과 함께 돌도록<br>자기장을 맞추세요', p: '회색 바늘은 63.87 MHz로 도는 양성자의 화살이에요. 자기장을 바꿔 주황 바늘을 같은 박자로 돌리세요.',
            s: {B: 1, th: 60}, b: {B: 1, th: 60}, act: 'B', show: [], lit: ['B'], fix: ['th'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.B - 1.5) < .05,
            yes: '맞았어요.<br>1.5 T예요', yp: '63.87 ÷ 42.58 = 1.5 T예요. 기운 각은 몰라도 돼요.',
            no: ({s}) => (s.B < 1.5 ? '아직 회색 바늘보다 느려요. 63.87을 42.58로 나눠 보세요.' : '회색 바늘보다 빨라요. 63.87을 42.58로 나눠 보세요.'),
          },
          {
            h: '자기장을 아래로 뒤집으면<br>위에서 보아 어느 쪽으로 돌까요?', p: '두 극의 N과 S를 맞바꿨어요. 보는 자리는 그대로 위쪽이에요.',
            s: {B: 1, th: 60}, b: {B: 1, th: 60}, show: [], lit: [], fix: 1, keep: 1, ui: {down: 1}, after: {down: 2}, ask: ['시계 방향 그대로', '반시계 방향', '돌지 않는다'], ok: 1,
            yes: '맞았어요.<br>반시계 방향이에요', yp: '돌림힘은 μ × B예요. B의 부호가 바뀌면 돌림힘이 반대로 향해서 도는 쪽도 뒤집혀요.',
            why: ['돌림힘은 μ × B예요. B가 뒤집히면 돌림힘의 방향은 어떻게 될까요?', '', '자기장의 세기는 그대로예요. 돌림힘이 0이 될까요?'],
          },
          {
            h: '30°에서 90°로 눕히고 자기장도<br>2배로 하면 진동수는 몇 배일까요?', p: '왼쪽은 1 T에 30°, 오른쪽은 2 T에 90°예요. 빨간 화살표는 돌림힘이고, 오른쪽이 4배예요.',
            s: {B: 2, th: 90}, b: {B: 2, th: 90}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1}, after: {pair: 2}, ask: ['그대로', '2배', '4배'], ok: 1,
            yes: '맞았어요.<br>2배예요', yp: '돌림힘은 4배지만 도는 원의 반지름도 sin 30° → sin 90°로 2배예요. 4 ÷ 2 = 2배, 자기장의 배수만 남아요.',
            why: ['기운 각은 진동수에 남지 않아요. 그런데 자기장도 바뀌었지요?', '', '4배는 돌림힘이에요. 화살 끝이 도는 원도 커졌어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; m.mem.n = 0; m.mem.q = 0; }, touch(m) { m.mem.own = 1; },
    tick(m, e) { if (still) return; m.mem.n = (m.mem.n || 0) + e * RATE * m.s.B; m.mem.q = (m.mem.q || 0) + e * RATE * 1.5; },
    draw(g, w, h, m) {
      const {ui, s, small} = m, n = still ? .3 * s.B : m.mem.n || 0; room(g, w, h, m);
      if (ui.ask === 1) return ask1(g, m);
      if (ui.ask) { spinScene(g, m, n, {dial: 1, cap: '시계 방향'}); return sub(g, m, N1); }
      if (ui.why) return why(g, m); if (ui.top) return top(g, m); if (ui.three) return three(g, m); if (ui.two) return two(g, m); if (ui.levels) return levels(g, m);
      if (ui.aim) { spinScene(g, m, n, {dial: 1, more: [[-.6 - TAU * (still ? .45 : m.mem.q || 0), '#9aa6b3', small ? 9 : 14]], cap: small ? '회색: 63.87 MHz' : '회색이 63.87 MHz예요', cc: C.soft}); return sub(g, m, N1); }
      if (ui.down) {
        if (ui.down > 1) { spinScene(g, m, n, {dial: 1, up: -1, cap: '반시계 방향'}); return sub(g, m, N1); }
        const t = clock(m, 7, 5), q = key(t, [[.8, 1], [2.2, -1]]), B = area(m), G = geo(m, B.x0, B.x1); cell(g, m, G, 1, {up: q >= 0 ? 1 : -1, a: max(.12, abs(q))}); gyro(g, m, G.V, 60, 0, {ph: -.6}); const T = G.V(M.precess(60, 0, -.6)); pen.text(g, '?', T[0] + (small ? 20 : 40), T[1], small ? 26 : 46, {w: 600, c: BC}); return sub(g, m, q > 0 ? '처음에는 자기장이 위로' : '이제 자기장이 아래로');
      }
      if (ui.pair) {
        const B = area(m), q = B.W / 2, t = clock(m, 6, 4), k = ui.pair > 1 ? 1 : key(t, [[.3, .15], [1.8, 1]]);
        [[1, 30], [2, 90]].forEach(([T, th], i) => { const G = geo(m, B.x0 + q * i + 3, B.x0 + q * (i + 1) - 3); cell(g, m, G, T); gyro(g, m, G.V, th, ui.pair > 1 ? (still ? .2 : m.t * RATE) * T : 0, {ph: -.6, T: .36 * T * k}); pen.chip(g, `${T} T, ${th}°`, G.cx, G.tag, fs(m), {c: BC}); }); return sub(g, m, ui.pair > 1 ? N1 : '빨간 화살표는 돌림힘이에요');
      }
      spinScene(g, m, n, {dial: 1, T: .3 * s.B, cap: `${MHz(s.B)} MHz`, cc: FC}); sub(g, m, small ? '빨간색은 돌림힘, 약 2억 배 느리게 그렸어요' : '빨간 화살표는 돌림힘이에요. ' + N1);
    },
  };
  /* ══ 2. 눕히기 ══ */
  const AZ = -110 * RAD, s2 = {D: 0, b1: 10, t: 590}, Q10 = M.quarter(10), OFFD = 850;
  /* 화살 끝이 움직이는 둥근 공 */
  const ball = (m, x0, x1, az = 0, o = {}) => { const {small} = m, B = area(m), y0 = B.y0 + (small ? 26 : 50) + (o.top || 0), y1 = B.y1 - (small ? 22 : 36), L = min((y1 - y0) / 2.02, (x1 - x0) * .44); return {B, L, cx: (x0 + x1) / 2, V: eye((x0 + x1) / 2, (y0 + y1) / 2, L, az)}; };
  const globe = (g, m, G, o = {}) => {
    const {V, L} = G, [x, y] = V.o, s = g.createRadialGradient(x - L * .4, y - L * .5, L * .1, x, y, L); s.addColorStop(0, '#ffffff'); s.addColorStop(1, '#ebe6f3'); pen.dot(g, x, y, L, s); pen.line(g, Array.from({length: 73}, (_, i) => [x + L * cos(i / 72 * TAU), y + L * sin(i / 72 * TAU)]), '#cdc3dc', m.small ? 1.3 : 2);
    pen.line(g, hoop(V, 1, 0, 0, TAU, 72), 'rgba(120,100,150,.4)', m.small ? 1.2 : 1.8, [4, 5]); const a = V([0, 0, -1]), b = V([0, 0, 1]); pen.line(g, [a, b], 'rgba(160,58,148,.3)', m.small ? 1.3 : 2);
    if (o.B0 !== 0) { pen.arrow(g, b[0], b[1] - 2, b[0], b[1] - (m.small ? 20 : 38), BC, m.small ? 3 : 5); pen.text(g, 'B₀', b[0] + (m.small ? 9 : 14), b[1] - (m.small ? 15 : 28), fs(m), {al: 'left', w: 600, c: BC}); }
  };
  const path = (g, m, P, c, k = 1) => { if (P.length > 1) pen.line(g, P, c, (m.small ? 2 : 3.4) * k); };
  const many = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));
  const Mw = m => (m.small ? 5.5 : 10), Bw = m => (m.small ? 4 : 7);
  /* 밖에서 본 모습: 눕는 각 a(도), 돈 바퀴 수 n */
  const outside = (g, m, G, a, n, steps = 260) => {
    globe(g, m, G); const at = k => M.out(M.rot(0, 10, a * k / 90 * Q10), n * k); path(g, m, many(max(2, round(steps * max(.02, n / 6))), k => G.V(at(k))), 'rgba(232,124,44,.55)', .8);
    const b = M.out([1, 0, 0], n); pen.arrow(g, ...G.V.o, ...G.V(b.map(x => x * .5)), B1, Bw(m)); force(g, G.V.o, G.V(at(1)), MC, Mw(m));
  };
  /* 함께 돌며 본 모습 */
  const inside = (g, m, G, D, b1, us, o = {}) => {
    globe(g, m, G, o); const {V} = G, e = M.eff(D, b1), T = e ? min(us, 1e6 / e) : us; path(g, m, many(90, k => V(M.rot(D, b1, T * k))), 'rgba(232,124,44,.6)');
    if (D) { const q = M.nut(b1) / e, z = -D / e, up = z >= 0 ? 1 : -1, tip = V([q * .8 * up, 0, abs(z) * .8]), tail = V([-q * .5 * up, 0, -abs(z) * .5]); pen.line(g, [tail, tip], 'rgba(56,70,110,.5)', m.small ? 1.6 : 2.6, [6, 4]); }
    pen.arrow(g, ...V.o, ...V([.5 * clamp(b1 / 10, .4, 1.9), 0, 0]), B1, Bw(m)); force(g, V.o, V(M.rot(D, b1, us)), MC, Mw(m));
  };
  /* 시간 그래프. F: [함수(μs → 0~1), 색, 어디까지, 점선, 점] */
  const graph = (g, m, x, y, w, h, T, F, Y, X, name) => {
    const px = fs(m), {small} = m, L = small ? 36 : 58, p = {x: x + L, y: y + (small ? 32 : 46), w: w - L - (small ? 20 : 38), h: h - (small ? 54 : 88)}; pen.box(g, x + 1, y + 3, w, h, 10, 'rgba(40,40,90,.08)'); pen.box(g, x, y, w, h, 10, '#fff');
    const U = us => p.x + us / T * p.w, W = v => p.y + p.h * (1 - v); pen.text(g, name, x + (small ? 8 : 16), y + (small ? 11 : 20), px, {al: 'left', w: 600, halo: 0, c: C.soft});
    for (const [v, t] of Y) { pen.line(g, [[p.x, W(v)], [p.x + p.w, W(v)]], '#e6e2ee', 1.3); pen.text(g, t, p.x - (small ? 4 : 8), W(v), px - (small ? 0 : 1), {al: 'right', halo: 0, c: C.soft}); }
    for (const [v, t] of X) { pen.line(g, [[U(v), p.y], [U(v), p.y + p.h]], '#eeebf3', 1.2); pen.text(g, t, U(v), p.y + p.h + (small ? 11 : 20), px - (small ? 0 : 1), {halo: 0, c: C.soft}); }
    pen.line(g, [[p.x, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]], '#b8b0c8', 1.6);
    for (const [f, c, to, dash, dot] of F) { pen.line(g, many(260, k => [U(to * k), W(f(to * k))]), c, small ? 2.2 : 3.4, dash); if (dot) { pen.dot(g, U(to), W(f(to)), small ? 5 : 8, '#fff'); pen.dot(g, U(to), W(f(to)), small ? 3.6 : 6, c); } }
    return {U, W, p};
  };
  const split = m => { const B = area(m); return {B, a0: B.x0, a1: B.x0 + B.W * .46, b0: B.x0 + B.W * (m.small ? .5 : .5), b1: B.x1}; };
  const gBox = (m, S) => [S.b0, S.B.y0 + (m.small ? 8 : 24), S.b1 - S.b0, S.B.H - (m.small ? 34 : 74)];
  const coil = (g, m, x, y, L) => { const n = 5, d = L * .09, pt = (i, a) => [x + (i - 2) * d + cos(a) * L * .1, y + sin(a) * L * .55]; for (const fr of [0, 1]) for (let i = 0; i < n; i++) pen.line(g, many(18, k => pt(i, fr ? -PI / 2 + PI * k : PI / 2 + PI * k)), fr ? '#c9772f' : '#8f5a2a', m.small ? 2 : 3.6); };
  const ask2 = (g, m) => {
    const B = area(m), G = ball(m, B.x0 + B.W * .3, B.x1 - B.W * .05), t = still ? .2 : m.t, k = cos(t * 2.6); globe(g, m, G); const x = B.x0 + B.W * (m.small ? .16 : .17); coil(g, m, x, G.V.o[1], G.L);
    for (let i = 0; i < 3; i++) { const q = still ? i / 3 : (t * .35 + i / 3) % 1, X = mix(x + G.L * .3, G.cx - G.L * 1.02, q), a = .55 * sin(PI * q); pen.line(g, many(14, v => { const z = (v - .5) * 1.5; return [X + cos(z) * G.L * .16, G.V.o[1] + sin(z) * G.L * .5]; }), `rgba(42,140,90,${a})`, m.small ? 2 : 3.2); }
    if (abs(k) > .06) pen.arrow(g, ...G.V.o, ...G.V([k * .5, 0, 0]), B1, Bw(m)); force(g, G.V.o, G.V([0, 0, 1]), MC, Mw(m)); pen.text(g, '?', G.cx + G.L * .5, G.V.o[1] - G.L * .42, m.small ? 26 : 46, {w: 600, c: BC});
    sub(g, m, m.small ? '초록: 전파의 자기장(크게 그렸어요)' : '초록 화살표는 전파의 자기장이에요. 실제보다 훨씬 크게 그렸어요');
  };
  const fall = (g, m) => { const B = area(m), G = ball(m, B.x0, B.x1), t = clock(m, 11, 9.4), u = clamp((t - .2) / 8.4, 0, 1); outside(g, m, G, max(1, 180 * u), u * 8, 180); sub(g, m, m.small ? '1 T, 10 μT면 실제로는 5만 바퀴 돌며 누워요' : '1 T에 10 μT면 실제로는 5만 바퀴를 돌며 뒤집혀요. 여기서는 8바퀴로 줄였어요'); };
  const both = (g, m) => {
    const B = area(m), t = clock(m, 8.5, 6.4), u = clamp((t - .2) / 5.4, 0, 1), q = B.W / 2, px = fs(m), A = ball(m, B.x0, B.x0 + q - 4, 0, {top: m.small ? 16 : 26}), R = ball(m, B.x0 + q + 4, B.x1, AZ, {top: m.small ? 16 : 26});
    outside(g, m, A, max(1, 90 * u), u * 6); inside(g, m, R, 0, 10, Q10 * u); const y = B.y0 + (m.small ? 12 : 18); pen.chip(g, '밖에서 보면', A.cx, y, px, {c: C.ink, W: m.w}); pen.chip(g, '함께 돌며 보면', R.cx, y, px, {c: C.ink, W: m.w});
    sub(g, m, m.small ? '실제 2만 5천 바퀴를 6바퀴로 줄였어요' : '초록은 전파의 자기장이에요. 실제로는 2만 5천 바퀴지만 6바퀴로 줄였어요');
  };
  const half = (g, m) => {
    const B = area(m), {small} = m, f = (still ? .12 : m.t * .22) * TAU, r = min(B.W * .2, B.H * (small ? .34 : .34)), y = B.y0 + B.H * (small ? .5 : .5), x1 = B.x0 + B.W * .25, x2 = B.x0 + B.W * .75, px = fs(m), w = Bw(m), pale = '#a9b6b0', c = cos(f);
    dial(g, m, x1, y, r, [], {dot: 0}); pen.line(g, [[x1 - r, y], [x1 + r, y]], '#dfe6e2', small ? 1.4 : 2);
    const a = [x1 + r * .44 * cos(f), y + r * .44 * sin(f)], b = [x1 + r * .44 * cos(f), y - r * .44 * sin(f)], e = [x1 + r * .88 * c, y]; pen.line(g, [a, e, b], '#cbd5d0', 1.4, [4, 4]); if (abs(c) > .05) force(g, [x1, y], e, '#1c5e40', w * 1.25); force(g, [x1, y], b, pale, w); force(g, [x1, y], a, B1, w);
    dial(g, m, x2, y, r, [[f, '#d5dcd8', w, .44], [-f, B1, w, .44], [-f + PI / 2, MC, Mw(m)]]);
    pen.text(g, small ? '흔드는 전파 = 둘의 합' : '흔드는 전파는 둘의 합', x1, y - r - (small ? 12 : 22), px, {w: 600}); pen.text(g, small ? '같이 도는 것은 하나' : '화살과 같이 도는 것은 하나', x2, y - r - (small ? 12 : 22), px, {w: 600, c: MT});
    sub(g, m, small ? '위에서 본 모습, 빠르기는 크게 늦췄어요' : '위에서 본 모습이에요. 빠르기는 크게 늦췄어요');
  };
  const quarter = (g, m) => {
    const S = split(m), G = ball(m, S.a0, S.a1, AZ), t = clock(m, 7, 5), us = Q10 * key(t, [[.3, .02], [4, 1]]); inside(g, m, G, 0, 10, us);
    graph(g, m, ...gBox(m, S), 1200, [[x => M.flip(10, x) / 180, '#d9d4e2', 1174, [5, 5]], [x => M.flip(10, x) / 180, MC, us, null, 1]], [[0, '0°'], [.5, '90°'], [1, '180°']], [[0, '0'], [Q10, '587'], [1174, m.small ? '1174' : '1174 μs']], m.small ? '기운 각(가로 μs)' : '기운 각과 쏜 시간'); sub(g, m, '함께 돌며 본 모습이에요');
  };
  const off = (g, m, D, lim) => {
    const S = split(m), G = ball(m, S.a0, S.a1, AZ), t = clock(m, 9, 3.3), us = min(2400, max(20, (t - .2) * 300)), f = d => x => (1 - M.rot(d, 10, x)[2]) / 2, pk = M.most(D, 10); inside(g, m, G, D, 10, us);
    const R = graph(g, m, ...gBox(m, S), 2400, [[f(0), '#cfc8dc', 2400, [5, 5]], [f(D), MC, us, null, 1]], [[0, '0%'], [pk, lim], [1, '100%']], [[0, '0'], [1200, '1200'], [2400, m.small ? '2400' : '2400 μs']], m.small ? '뒤집힌 정도(가로 μs)' : '뒤집힌 정도'); if (!m.small) pen.text(g, '박자가 맞을 때', R.U(1174) + 62, R.W(1) - 12, 13, {c: GREY, halo: 0});
    sub(g, m, m.small ? '함께 돌며 본 모습, 점선 축의 둘레를 돌아요' : '함께 돌며 본 모습이에요. 화살은 비스듬한 점선 축의 둘레를 돌아요');
  };
  /* 누운 화살이 만드는 신호 */
  const FAN = Array.from({length: 9}, (_, i) => (i - 4) / 4 * .72), sumA = t => FAN.reduce((s, d) => s + cos(d * t), 0) / 9;
  const signal = (g, m) => {
    const S = split(m), {B} = S, {small} = m, t = clock(m, 7, 2.6), T = min(t, 5.2), r = min((S.a1 - S.a0) * .36, B.H * .33), x = S.a0 + (S.a1 - S.a0) * .42, y = B.y0 + B.H * .5, px = fs(m), ph = -TAU * .9 * T + .4, a = sumA(T);
    dial(g, m, x, y, r, [...FAN.map(d => [ph + d * T, '#f2c9a4', small ? 2.4 : 4, .9]), ...(abs(a) > .03 ? [[a > 0 ? ph : ph + PI, MC, Mw(m), .9 * abs(a)]] : [])]); coil(g, m, x + r * 1.34, y, r * 1.1); pen.text(g, '위에서 본 모습', x, y - r - (small ? 12 : 22), px, {w: 600, c: C.soft});
    const [X, Y, W, H] = gBox(m, S), f = q => .5 + .46 * sumA(q) * cos(-TAU * .9 * q + .4); graph(g, m, X, Y, W, H, 5.2, [[f, FC, max(.05, T), null, 1]], [[.5, '0']], [[4.7, '시간']], '코일의 신호');
    sub(g, m, small ? '빠르기와 줄어드는 정도는 보기 좋게 정했어요' : '빠르기와 줄어드는 정도는 보기 좋게 정했어요. 굵은 화살이 모두 더한 것이에요');
  };
  /* 자리마다 다른 자기장 */
  const tubes = (g, m, L, o = {}) => {
    const B = area(m), {small} = m, px = fs(m), pad = B.W * (small ? .09 : .08), X = cm => mix(B.x0 + pad, B.x1 - pad, (cm + 4) / 8), r = min(B.W * .085, B.H * (small ? .13 : .12)), yR = B.y0 + (small ? 11 : 36), yD = yR + (small ? 18 : 30) + r, yT = yD + r + (small ? 5 : 12), hT = B.H * (small ? .2 : .2), yS = B.y1 - (small ? 36 : 62), hS = yS - yT - hT - (small ? 20 : 34), t = still ? 3 : m.t, grow = still ? 1 : key(t % 9, [[1, .04], [4.2, 1]]);
    pen.area(g, [[X(-4), yR + (small ? 10 : 18)], [X(4), yR - (small ? 8 : 16)], [X(4), yR + (small ? 10 : 18)]], 'rgba(160,58,148,.2)'); pen.line(g, [[X(-4), yR + (small ? 10 : 18)], [X(4), yR - (small ? 8 : 16)]], BC, small ? 2 : 3); pen.text(g, small ? '자기장' : '자기장이 오른쪽으로 갈수록 세요', X(small ? -3.1 : -2.3), yR - (small ? 4 : 15), px, {w: 600, c: BC}); if (o.find) for (let i = -4; i <= 4; i++) pen.line(g, [[X(i), yR + (small ? 10 : 18)], [X(i), yR + (small ? 10 : 18) + (i ? 4 : 9) * (small ? .7 : 1)]], BC, i ? 1.4 : 2.6);
    for (const [cm, q, rate, hide] of L) {
      const x = X(cm), w = r * .62; dial(g, m, x, yD, r, [[.8 - TAU * rate * t, MC, small ? 3.6 : 6]], {dot: 0}); if (hide) pen.text(g, '?', x, yD, small ? 20 : 34, {w: 700, c: BC});
      pen.box(g, x - w, yT, w * 2, hT, w * .7, 'rgba(222,233,243,.9)'); if (!hide) pen.box(g, x - w + 2, yT + hT * (1 - q * .9), w * 2 - 4, hT * q * .9 - 2, w * .6, 'rgba(96,154,220,.75)'); pen.line(g, [[x - w * 1.15, yT], [x + w * 1.15, yT]], '#9db0c4', small ? 2 : 3.4); if (!small || !o.find) pen.text(g, `${cm > 0 ? '+' : cm < 0 ? '−' : ''}${abs(round(cm))} cm`, x + (small ? 0 : w + 30), yT + hT + (small ? 9 : -14), small ? 13 : 14, {c: C.soft});
    }
    const sx = o.find ? k => mix(B.x0 + pad, B.x1 - pad, (k + 1) / 22) : k => X(M.where(10, k)), P = (o.peaks || L.map(([cm, q]) => [M.shift(10, cm), q])), f = k => P.reduce((s, [p, q]) => s + q / (1 + ((k - p) / (o.find ? .5 : .35)) ** 2), 0), a = o.find ? -1 : -17, b = o.find ? 21 : 17, z = o.find ? 1 : grow;
    pen.line(g, [[sx(a), yS], [sx(b), yS]], '#a79db8', 1.8); pen.area(g, [[sx(a), yS], ...many(360, k => { const v = mix(a, b, k); return [sx(v), yS - hS * min(1, f(v)) * z]; }), [sx(b), yS]], 'rgba(35,96,196,.18)'); pen.line(g, many(360, k => { const v = mix(a, b, k); return [sx(v), yS - hS * min(1, f(v)) * z]; }), FC, small ? 2 : 3);
    for (const [v, s] of o.find ? [[0, '0'], [8.5, '+8.5 kHz']] : [[M.shift(10, -3), '−12.8 kHz'], [0, '42.58 MHz'], [M.shift(10, 3), '+12.8 kHz']]) pen.text(g, s, sx(v), yS + (small ? 10 : 16), px - (small ? 0 : 1), {halo: 0, w: 600, c: FC});
    sub(g, m, o.cap || (small ? '박자의 차이는 크게 늘여 그렸어요' : '아래는 신호에 섞인 진동수예요. 박자의 차이는 크게 늘여 그렸어요'));
  };
  /* 쏘는 시간만 보이는 그림 */
  const pulse = (g, m, us) => {
    const S = split(m), G = ball(m, S.a0, S.a1, AZ), [x, y, w, h] = gBox(m, S); globe(g, m, G); pen.line(g, hoop(G.V, 1, 0, 0, TAU, 72), TM, m.small ? 2 : 3.4); pen.arrow(g, ...G.V.o, ...G.V([.28, 0, 0]), B1, Bw(m)); force(g, G.V.o, G.V([0, 0, 1]), MC, Mw(m)); pen.text(g, '?', G.cx + G.L * .5, G.V.o[1] - G.L * .42, m.small ? 24 : 42, {w: 600, c: BC});
    const R = graph(g, m, x, y, w, h, 2400, [], [], [[0, '0'], [1200, '1200'], [2400, m.small ? '2400' : '2400 μs']], m.small ? '쏘는 전파(가로 μs)' : '쏘는 전파'), q = still ? 1 : (m.t * .3) % 1, n = max(1, us / 2400 * 60), A = R.p.h * .28, yc = R.p.y + R.p.h * .5;
    if (us > 5) pen.line(g, many(300, k => [R.U(us * k), yc - A * sin(TAU * n * k) * min(1, k * 20, (1 - k) * 20)]), B1, m.small ? 1.4 : 2); pen.line(g, [[R.p.x, yc], [R.p.x + R.p.w, yc]], '#e2dde9', 1.2); const X = R.U(us * q); if (us > 5) pen.line(g, [[X, yc - A * 1.3], [X, yc + A * 1.3]], TM, m.small ? 2 : 3); pen.text(g, `${num(round(us))} μs`, R.p.x + R.p.w / 2, yc - A * 1.3 - (m.small ? 8 : 16), fs(m), {w: 600, c: TM});
    sub(g, m, m.small ? '갈색 둘레에 닿으면 90°예요' : '갈색 둘레에 닿으면 90° 누운 거예요. 물결의 수는 크게 줄였어요');
  };
  const drift = (g, m) => {
    const B = area(m), {small} = m, t = still ? 1.6 : m.t, r = min(B.W * .3, B.H * .34), x = B.x0 + B.W * .5, y = B.y0 + B.H * .5; dial(g, m, x, y, r, [[PI / 2 - TAU * .2 * t, MC, Mw(m)], [PI / 2 - TAU * .13 * t, B1, Bw(m), .6]]);
    pen.text(g, '화살', x - r - (small ? 24 : 50), y, fs(m), {w: 600, c: MT}); pen.text(g, '전파', x + r + (small ? 24 : 50), y, fs(m), {w: 600, c: B1}); sub(g, m, small ? '위에서 본 모습, 어긋남은 늘여 그렸어요' : '위에서 본 모습이에요. 전파가 화살보다 뒤처져요. 어긋난 정도는 크게 늘여 그렸어요');
  };
  const part2 = {
    k: '눕히기', nick: '박자 맞춰 눕히기', s: {...s2}, b: {...s2}, act: 't', cols: '1.05fr .95fr 1.1fr 1fr',
    n: {
      D: {i: 1, at: [0, 0], n: '전파의 어긋남', u: 'Hz', min: -1500, max: 1500, step: 50, c: FC, tag: () => ''},
      b1: {i: 1, at: [0, 1], n: '전파의 세기 B₁', u: 'μT', min: 2, max: 20, step: 1, x0: 0, c: B1},
      f1: {at: [1, 1], n: '눕히는 박자', u: 'Hz', c: HC, lo: () => 0, f: s => M.nut(s.b1), e: s => `42.58 Hz/μT × ${tint(B1, num(s.b1) + ' μT')}`},
      P: {at: [2, 0], n: '가장 많이 뒤집힘', u: '%', c: TQ, lo: () => 0, hi: () => 100, f: s => M.most(s.D, s.b1) * 100, tag: () => '', e: s => `${tint(HC, num(M.nut(s.b1)))}² ÷ (${tint(HC, num(M.nut(s.b1)))}² + ${tint(FC, num(abs(s.D)))}²)`},
      t: {i: 1, at: [2, 1], n: '쏘는 시간', u: 'μs', min: 0, max: 2400, step: 10, x0: 0, c: TM, tag: () => ''},
      A: {at: [3, .5], n: '기운 각', u: '°', c: MC, t: MT, lo: () => 0, hi: () => 180, f: s => M.tilt(s.D, s.b1, s.t), tag: () => '', e: s => (abs(s.D) < 1 ? M.flip(s.b1, s.t) > 180.5 ? `모두 ${tint(TM, num(M.flip(s.b1, s.t)) + '°')} 돌아간 자리` : `360° × ${tint(HC, num(M.nut(s.b1)) + ' Hz')} × ${tint(TM, num(s.t) + ' μs')}` : `${tint(TQ, num(M.most(s.D, s.b1) * 100) + '%')}까지만 오가요`)},
    },
    l: [['b1', 'f1'], ['f1', 'P'], ['D', 'P', '어긋날수록 줄고'], ['P', 'A'], ['t', 'A', '쏘는 동안']],
    steps: [
      {
        k: '예상', h: '10만분의 1밖에 안 되는 전파로<br>화살을 뒤집을 수 있을까요?', p: '화살이 1 T 자기장을 따라 서 있어요. 옆에서 10 μT로 흔들리는 전파를 쏘아요. 화살은 아주 많은 양성자를 더한 것이에요.',
        s: {...s2}, b: {...s2}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['거의 꿈쩍하지 않는다', '박자가 맞으면 뒤집힌다', '어떤 박자든 뒤집힌다'],
        a: {h: '박자만 맞으면<br>돌면서 완전히 뒤집혀요', show: [], ui: {ask: 2}, p: ['한 번만 밀면 그렇지요. 그런데 화살이 도는 박자에 맞춰 밀면 조금씩 쌓여서 끝내 거꾸로 서요.', '맞아요. 그네를 밀듯 화살이 도는 박자에 맞추면 조금씩 쌓여요. 이것을 자기 공명이라고 해요.', '박자가 어긋나면 밀었다가 도로 당겨서 쌓이지 않아요. 도는 박자에 맞출 때만 끝까지 뒤집혀요.']},
        go: '함께 돌며 볼까요?',
      },
      {
        k: '함께 돌기', h: '화살과 함께 돌며 보면<br>천천히 눕는 것뿐이에요', p: '회전목마에 올라타 옆 목마를 보는 것과 같아요. 세차는 사라지고 전파의 자기장도 멈춰 보여요. 남는 것은 그 둘레로 도는 느린 세차, 1초에 426번뿐이에요.',
        s: {...s2}, b: {...s2}, show: ['b1', 'f1'], lit: ['b1', 'f1'], fix: 1, ui: {both: 1},
      },
      {
        k: '반쪽', h: '흔드는 전파에서<br>화살은 한쪽만 들어요', p: '좌우로 흔드는 자기장은 서로 반대로 도는 둘을 더한 것이에요. 화살과 같이 도는 쪽만 계속 밀고, 반대쪽은 밀었다 당겼다 해서 거의 남지 않아요. B₁은 같이 도는 쪽의 세기예요.',
        s: {...s2}, b: {...s2}, show: ['b1', 'f1'], lit: ['b1'], fix: 1, ui: {half: 1},
      },
      {
        k: '90°', h: '10 μT로 약 590 μs 쏘면<br>90° 누워요', p: '눕는 각은 쏜 시간에 비례해요. 90°에서 전파를 끄면 누운 채로 돌고, 두 배로 쏘면 거꾸로 서요. 앞의 것을 90° 펄스, 뒤의 것을 180° 펄스라고 해요.',
        s: {...s2}, b: {...s2}, show: ['b1', 'f1', 't', 'A'], lit: ['f1', 't', 'A'], fix: 1, ui: {quarter: 1},
      },
      {
        k: '어긋남', h: '박자가 850 Hz 어긋나면<br>20%까지만 뒤집히고 돌아와요', p: '42.58 MHz에서 10만분의 2쯤 느린 전파예요. 함께 돌며 보면 자기장이 비스듬해서, 화살은 그 둘레를 작게 돌고 제자리로 와요. 거꾸로 선 것을 100%로 셌어요.',
        s: {D: -OFFD, b1: 10, t: 530}, b: {D: 0, b1: 10, t: 530}, show: ['D', 'b1', 'f1', 't', 'P', 'A'], lit: ['D', 'P'], fix: 1, ui: {off: 1},
      },
      {
        k: '신호', h: '누운 화살이 돌면<br>옆의 코일에 전압이 생겨요', p: '90° 펄스를 끈 뒤예요. 자리마다 자기장이 조금씩 달라 작은 화살들이 부채처럼 흩어지고, 더한 화살과 신호가 줄어요. 그러면서 천천히 다시 자기장 쪽으로 서요.',
        s: {...s2}, b: {...s2}, show: ['b1', 'f1', 't', 'A'], lit: ['A'], fix: 1, ui: {signal: 1},
      },
      {
        k: '자리', h: '자기장을 자리마다 다르게 하면<br>어디서 온 신호인지 알아요', p: '1 cm마다 0.10 mT씩 세게 해 두면 신호의 진동수가 곧 자리예요. 봉우리의 높이는 물의 양이지요. MRI가 자리를 알아내는 기본 생각이에요.',
        s: {...s2}, b: {...s2}, show: [], lit: [], fix: 1, ui: {place: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.D) < 1 ? `${num(s.t)} μs 쏘면 화살이<br>${num(M.tilt(0, s.b1, s.t))}° 기울어요` : `오래 쏘아도<br>${num(M.most(s.D, s.b1) * 100)}%까지만 뒤집혀요`), p: '어긋남이 눕히는 박자보다 클수록 덜 뒤집혀요. ω₁ = γB₁이고 Δ는 어긋난 각진동수예요. 여기서는 신호가 줄어드는 것을 뺐어요. <b>θ = γB₁t, P = ω₁²/(ω₁² + Δ²)</b>',
        s: {...s2}, b: {...s2}, act: 't', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '세기를 5 μT로 줄였어요.<br>90° 눕도록 쏘는 시간을 맞추세요', p: '박자는 꼭 맞췄어요. 10 μT일 때는 약 587 μs였어요.',
            s: {D: 0, b1: 5, t: 590}, b: {D: 0, b1: 5, t: 590}, act: 't', show: [], lit: ['t'], fix: ['D', 'b1'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.t - M.quarter(5)) < 8,
            yes: '맞았어요.<br>약 1170 μs예요', yp: '눕는 각은 B₁ × t로 정해져요. 세기가 절반이면 시간이 2배, 587 × 2 = 1174 μs예요.',
            no: ({s}) => (s.t < M.quarter(5) ? '아직 덜 누워요. 눕는 각은 세기와 시간의 곱이에요.' : '90°를 지나쳐요. 눕는 각은 세기와 시간의 곱이에요.'),
          },
          {
            h: '어긋남이 눕히는 박자의 3배면<br>가장 많이 뒤집힌 정도는?', p: '눕히는 박자는 426 Hz, 전파는 1277 Hz만큼 느려요. 완전히 거꾸로 선 것이 1이에요.',
            s: {D: -1277.4, b1: 10, t: 370}, b: {D: -1277.4, b1: 10, t: 370}, show: [], lit: [], fix: 1, keep: 1, ui: {far: 1}, after: {far: 2}, ask: ['1/3', '1/4', '1/10'], ok: 2,
            yes: '맞았어요.<br>1/10이에요', yp: 'ω₁²/(ω₁² + Δ²) = 1/(1 + 3²) = 1/10이에요. 제곱으로 들어가서 조금만 어긋나도 크게 줄어요.',
            why: ['1/3은 ω₁/Δ예요. 비스듬한 축에서 각이 제곱으로 들어가요.', '1/4은 제곱하지 않고 더한 값이에요. 1과 3을 저마다 제곱해 보세요.', ''],
          },
          {
            h: '가운데보다 8.5 kHz 빠른 신호는<br>어디에서 왔을까요?', p: '자기장은 오른쪽으로 1 cm마다 0.10 mT씩 세져요. 양성자는 1 mT에 42.58 kHz만큼 빨라져요.',
            s: {...s2}, b: {...s2}, show: [], lit: [], fix: 1, keep: 1, ui: {find: 1}, after: {find: 2}, ask: ['오른쪽 약 1 cm', '오른쪽 약 2 cm', '오른쪽 약 4 cm'], ok: 1,
            yes: '맞았어요.<br>오른쪽 약 2 cm예요', yp: '1 cm마다 42.58 × 0.10 ≈ 4.26 kHz씩 빨라져요. 8.5 ÷ 4.26 ≈ 2 cm예요.',
            why: ['1 cm면 42.58 × 0.10으로 몇 kHz 빨라지는지 셈해 보세요.', '', '4는 1 cm에 늘어나는 kHz에 가까워요. 8.5를 그 값으로 나눠 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    draw(g, w, h, m) {
      const {ui, s, small} = m; room(g, w, h, m);
      if (ui.ask) return ui.ask > 1 ? fall(g, m) : ask2(g, m);
      if (ui.both) return both(g, m); if (ui.half) return half(g, m); if (ui.quarter) return quarter(g, m); if (ui.off) return off(g, m, -OFFD, '20%'); if (ui.signal) return signal(g, m);
      if (ui.place) return tubes(g, m, [[-3, 1, .3], [0, .5, .42], [3, .75, .54]]);
      if (ui.far) return ui.far > 1 ? off(g, m, -1277.4, '10%') : drift(g, m);
      if (ui.find) return tubes(g, m, ui.find > 1 ? [[2, .8, .5]] : [[still ? 0 : 3.4 * sin(m.t * .5), .8, .4, 1]], {find: 1, peaks: [[8.5, .9]], cap: ui.find > 1 ? '8.5 kHz 빠른 신호는 +2 cm에서 왔어요' : '아래는 받은 신호의 진동수(가운데와의 차이)예요'});
      if (ui.aim === 1) return pulse(g, m, s.t);
      const S = split(m), G = ball(m, S.a0, S.a1, AZ), run = still || m.mem.own ? 1 : key(clock(m, 6, 5), [[.3, .01], [3.6, 1]]), us = s.t * run; inside(g, m, G, s.D, s.b1, us);
      graph(g, m, ...gBox(m, S), 2400, [[x => M.tilt(s.D, s.b1, x) / 180, '#d9d4e2', 2400, [5, 5]], [x => M.tilt(s.D, s.b1, x) / 180, MC, max(1, us), null, 1]], [[0, '0°'], [.5, '90°'], [1, '180°']], [[0, '0'], [1200, '1200'], [2400, small ? '2400' : '2400 μs']], small ? '기운 각(가로 μs)' : '기운 각과 쏜 시간');
      sub(g, m, `전파 ${(42.58 + s.D * 1e-6).toFixed(6)} MHz${small ? '' : ', 함께 돌며 본 모습이에요'}`);
    },
  };
  Flow.add('X54-06', {parts: [part1, part2]});
})();
