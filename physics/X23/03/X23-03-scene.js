/* X23-03 벡터 퍼텐셜: ① 소용돌이(긴 코일 둘레의 A: 띄운 조각, 재는 자리, 한 바퀴 합, 바람개비, 전기장) ② 전자 무늬(두 틈 뒤에 숨긴 코일이 줄무늬를 민다).
   ① 은 위에서 본 그림. 거리 cm, 시계 반대 방향이 +, 자기장은 보는 사람 쪽. 계산은 X23-03-model.js
   조각과 바람개비는 A 를 물살에 빗댄 것이고, 전기장 단계는 200배 느리게 보여 준다. ② 의 가로세로 비율은 실제와 다르다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X23_03;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, atan2, hypot, sign} = Math, TAU = PI * 2, RAD = PI / 180;
  const MAG = C.orange, MAGT = C.orangeT, FOR = C.plum, LEN = C.green, GREY = '#8b97a2', CU = '#c87941', CUD = '#8a4b22', CUL = '#f0b482';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  /* 넓은 화면에서 글이 놓이는 쪽을 바탕색으로 덮는다 */
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  /* 비스듬히 보는 눈: x 오른쪽, y 위, z 보는 사람 쪽. 셋째 값은 보는 사람에게 가까운 정도 */
  const cam = (cx, cy, k, az, el) => { const ca = cos(az * RAD), sa = sin(az * RAD), ce = cos(el * RAD), se = sin(el * RAD); return (x, y, z) => { const d = z * ca - x * sa; return [cx + k * (x * ca + z * sa), cy - k * (y * ce - d * se), d * ce + y * se]; }; };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 도선의 단면: 나오는 전류 ⊙ (d > 0), 들어가는 전류 ⊗ (d < 0) */
  const cut = (g, x, y, r, d, rim = CUD) => {
    pen.dot(g, x, y, r + max(1.5, r * .16), rim); pen.dot(g, x, y, r, CUL);
    if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508');
    if (d < 0) for (const q of [-1, 1]) pen.line(g, [[x - r * .5, y - q * r * .5], [x + r * .5, y + q * r * .5]], '#4a2508', max(1.6, r * .24));
  };
  const copper = (g, P, wd) => { pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .74); pen.line(g, P.map(p => [p[0] - wd * .16, p[1]]), 'rgba(255,236,214,.75)', wd * .18); };
  const bead = (g, x, y, r) => { pen.dot(g, x, y, r, '#a86f00'); pen.dot(g, x, y, r * .76, '#ffcb3d'); };
  const note = (g, m, t, x, y, al = 'right') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  const VA = C.blue, EF = C.plum, BG = '238,245,248';
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e3eef3', '#f8fbfc');
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al});
  const split = (m, k) => { const R = room(m), gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const PHI = s => M.flux(s.B, s.r), LENG = s => M.around(s.r), AA = s => M.pot(s.B, s.r);

  /* ══ 1. 소용돌이 ══ */
  const SA = .013;                                                  // 화살표: 1 μT·m 를 0.013 cm 로
  const XY = (G, x, y) => [G.cx + x * G.k, G.cy - y * G.k];
  const mid = (g, G, x, y, vx, vy, c, w) => { const l = hypot(vx, vy); if (l * G.k < 3) return; const a = XY(G, x - vx / 2, y - vy / 2), b = XY(G, x + vx / 2, y + vy / 2); pen.arrow(g, a[0], a[1], b[0], b[1], c, min(w, l * G.k / 4.6)); };
  const tang = (g, G, r, a, v, c, w) => mid(g, G, r * cos(a), r * sin(a), -sin(a) * v, cos(a) * v, c, w);
  const ring = (g, G, r, c, w, dash, x = 0, y = 0) => { const p = XY(G, x, y); g.beginPath(); g.arc(p[0], p[1], r * G.k, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 위에서 본 코일: 안쪽의 자기장은 보는 사람 쪽(⊙) */
  const coil = (g, m, G, B, o = {}) => {
    const {small, mem} = m, R = o.R || M.RC, q = clamp(abs(B) / (o.top || 20), 0, 1), p = XY(G, 0, 0);
    pen.dot(g, p[0], p[1], R * G.k, '#fffaf3'); pen.dot(g, p[0], p[1], R * G.k, `rgba(238,128,40,${.06 + .3 * q})`);
    if (q > .02) for (const [x, y] of [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [.58 * cos(i * PI / 3 + .5), .58 * sin(i * PI / 3 + .5)])]) { const c = XY(G, x * R, y * R), r = R * G.k * .115 * (.45 + .55 * sqrt(q)); faint(g, o.ma ?? 1, () => { pen.dot(g, c[0], c[1], r, MAGT); pen.dot(g, c[0], c[1], r * .72, '#fff6ea'); pen.dot(g, c[0], c[1], r * .32, MAGT); }); }
    const w = small ? 6 : 11; ring(g, G, R, CUD, w); ring(g, G, R, CU, w * .74); const n = 14; for (let i = 0; i < n; i++) { const a = TAU * i / n + (mem.ph || 0), c = XY(G, R * cos(a), R * sin(a)); if (q > .02) bead(g, c[0], c[1], small ? 2 : 3.6); }
  };
  const field = (g, m, G, B, R0, a = .5, k = 1) => faint(g, a, () => { for (const [r, n] of R0) for (let i = 0; i < n; i++) tang(g, G, r, TAU * i / n + r, M.pot(B, r) * SA * k, VA, m.small ? 2.4 : 4.5); });
  const spin = (m, e) => { const {mem} = m; if (still) return; mem.ph = (mem.ph || 0) + e * .5 * (mem.cur ?? m.s.B / 10); mem.fl = (mem.fl || 0) + e * 1.5 * m.s.B / 10; };

  /* 1-1. 비스듬히 본 긴 코일과 바깥 고리 */
  const first = (g, m, done) => {
    const {small, mem} = m, R = room(m), k = min(R.h / 4.6, R.w / 7.4), P = cam(R.x + R.w * .43, R.y + R.h * .5, k, 0, 20), c = 6.4, t = still ? .8 : m.t, w = TAU / c, B = .5 - .5 * cos(w * t), dB = sin(w * t), N = 15, HT = 1.75, RL = 1.95; mem.cur = 0;
    const arc = (r, y0, y1, a0, a1) => Array.from({length: 25}, (_, i) => { const a = mix(a0, a1, i / 24); return P(r * cos(a), mix(y0, y1, i / 24), r * sin(a)); }), cw = small ? 4 : 7.5, lw = small ? 5 : 10, dy = 2 * HT / N;
    const loop = (a0, a1) => copper(g, arc(RL, 0, 0, a0, a1), lw);
    loop(-PI, 0);
    for (let i = 0; i < N; i++) faint(g, .55, () => { const q = arc(1, -HT + dy * i, -HT + dy * (i + .5), -PI, 0); pen.line(g, q, CUD, cw); });
    for (const [x, z] of [[0, 0], [-.5, .2], [.5, .2], [-.25, -.45], [.28, -.45]]) { const a = P(x, -HT - .1, z), b = P(x, -HT - .1 + (2 * HT + .7) * (.12 + .88 * B), z); faint(g, .25 + .75 * B, () => pen.arrow(g, a[0], a[1], b[0], b[1], MAG, small ? 3.6 : 7)); }
    for (let i = 0; i < N; i++) { const q = arc(1, -HT + dy * (i + .5), -HT + dy * (i + 1), 0, PI); pen.line(g, q, CUD, cw); pen.line(g, q, CU, cw * .66); }
    loop(0, PI);
    /* 바늘이 달린 계기 */
    const e = P(RL, 0, 0), r = small ? 32 : 62, x = min(e[0] + r * 2.1, R.x + R.w - r * 1.2), y = e[1] + r * .2; pen.line(g, [[e[0], e[1] - (small ? 3 : 6)], [x, e[1] - (small ? 3 : 6)]], CUD, small ? 3 : 5); pen.line(g, [[e[0], e[1] + (small ? 4 : 8)], [x, e[1] + (small ? 4 : 8)]], CUD, small ? 3 : 5);
    pen.dot(g, x, y, r * 1.14, '#5d6b78'); pen.dot(g, x, y, r * 1.02, '#fffdf9'); for (let i = -4; i <= 4; i++) { const a = -PI / 2 + i * .26; pen.line(g, [[x + cos(a) * r * .9, y + sin(a) * r * .9], [x + cos(a) * r * (i ? .76 : .66), y + sin(a) * r * (i ? .76 : .66)]], '#7c8893', i ? 1.3 : 2.4); }
    if (done) { const a = -PI / 2 - dB * .95; pen.line(g, [[x, y + r * .25], [x + cos(a) * r * .78, y + r * .25 + sin(a) * r * .9]], EF, small ? 2.6 : 4.4); pen.dot(g, x, y + r * .25, small ? 3.4 : 6, '#3a4650'); } else pen.text(g, '?', x, y + r * .22, small ? 24 : 44, {c: EF, w: 700, halo: 0});
    pen.text(g, '전류계', x, y + r * (small ? 1.5 : 1.42), small ? 13 : 16, {c: C.soft, w: 600}); const b = P(0, HT + .62, 0); void b; pill(g, m, 'B는 코일 안에만', P(-1, 0, 0)[0] - (small ? 8 : 20), P(0, HT, 0)[1] + (small ? 4 : 8), MAGT, {al: 'right'}); pill(g, m, '바깥 고리', P(-RL, 0, 0)[0] + (small ? 0 : 6), P(0, 0, RL)[1] + (small ? 15 : 30), CUD);
  };
  /* 1-2. A 를 물살처럼: 띄운 조각 */
  const BOAT = [[.72, 0], [.72, PI], [1.4, 1.4], [1.4, 4.4], [2.75, .6], [2.75, 3.6], [3.5, 2.2], [3.5, 5.3], [4.2, 0], [4.2, 3], [4.8, 1.3], [4.8, 4.5]];
  const swirl = (g, m) => {
    const {small, mem} = m, R = room(m), G = {cx: R.x + R.w / 2, cy: R.y + R.h / 2, k: min(R.h / 10.2, R.w / 12)}, ph = still ? .6 : mem.fl || 0;
    g.save(); g.beginPath(); g.rect(R.x - 8, R.y - 8, R.w + 16, R.h + 16); g.clip();
    coil(g, m, G, m.s.B, {ma: .5}); field(g, m, G, m.s.B, [[3.1, 7], [4.7, 8]], .42, 1.7);
    for (const [r, a0] of BOAT) { const u = M.turn(r), a = a0 + ph * u, L = .95 * u * (r < 2 ? .8 : 1.6) + .12, n = 16, q = Array.from({length: n}, (_, i) => XY(G, r * cos(a - L * (1 - i / (n - 1))), r * sin(a - L * (1 - i / (n - 1))))), c = q[n - 1], f = -(a + PI / 2), z = small ? 8 : 15; for (let i = 1; i < n; i++) faint(g, .5 * i / n, () => pen.line(g, [q[i - 1], q[i]], '#5f9bd6', (small ? 3 : 6) * i / n)); pen.area(g, [[1.2, 0], [-.1, .72], [-.85, .5], [-.85, -.5], [-.1, -.72]].map(([x, y]) => [c[0] + z * (x * cos(f) - y * sin(f)), c[1] + z * (x * sin(f) + y * cos(f))]), '#fff'); pen.line(g, [[1.2, 0], [-.1, .72], [-.85, .5], [-.85, -.5], [-.1, -.72], [1.2, 0]].map(([x, y]) => [c[0] + z * (x * cos(f) - y * sin(f)), c[1] + z * (x * sin(f) + y * cos(f))]), VA, small ? 1.4 : 2.4); }
    g.restore(); const q = XY(G, -1.1, 1.35), x = R.x + (small ? 2 : 24), y = R.y + (small ? 16 : 40); pen.line(g, [[x + (small ? 58 : 84), y], [q[0] - G.k * .6, y], q], MAGT, small ? 1.4 : 2.2); pen.dot(g, q[0], q[1], small ? 2.6 : 4.4, MAGT); pill(g, m, '안쪽만 B', x, y, MAGT, {al: 'left'}); pill(g, m, '바깥 B = 0', x, R.y + R.h - (small ? 16 : 36), C.soft, {al: 'left'});
  };
  /* 가운데에서 잰 거리와 A */
  const plot = (g, m, Q, B, r, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 31 : 56, pb = small ? 34 : 58, pt = small ? 30 : 54, hi = o.hi || 115, X = v => Q.x + l + (Q.w - l - (small ? 12 : 24)) * v / 6.2, Y = v => Q.y + Q.h - pb - (Q.h - pt - pb) * v / hi;
    card(g, Q.x, Q.y, Q.w, Q.h); pen.box(g, X(0), Y(hi), X(2) - X(0), Y(0) - Y(hi), 0, 'rgba(238,128,40,.13)'); pen.text(g, '코일 안', X(1), Y(hi) + (small ? 10 : 16), px, {halo: 0, c: MAGT, w: 600});
    pen.text(g, small ? 'A (μT·m)' : '벡터 퍼텐셜 A (μT·m)', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600, c: VA}); pen.text(g, '거리 (cm)', Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c: LEN});
    for (const v of o.ys || [50, 100]) { pen.line(g, [[X(0), Y(v)], [X(6.2), Y(v)]], '#e9eef2', 1.2); pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } for (const v of [0, 2, 4, 6]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 9 : 15), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(hi)], [X(0), Y(0)], [X(6.2), Y(0)]], '#8b97a2', 1.8); const P = (a, b) => Array.from({length: 63}, (_, i) => mix(a, b, i / 62)).map(v => [X(v), Y(M.pot(B, v))]);
    pen.line(g, P(0, 6.2), 'rgba(35,96,196,.25)', small ? 2.2 : 3.6); const e = o.to ?? r; if (e > .05) pen.line(g, P(0, e), VA, small ? 2.6 : 4.4); const x = X(r), y = Y(M.pot(B, r)); pen.line(g, [[x, y], [x, Y(0)]], 'rgba(31,127,76,.5)', 1.6, [4, 4]); pen.dot(g, x, y, small ? 5 : 9, '#fff'); pen.dot(g, x, y, small ? 3.8 : 7, VA); return {X, Y, x, y};
  };
  const reach = (g, m) => {
    const {small} = m, [L, Q] = split(m, .5), c = 9, t = still ? 5.4 : m.t % c, r = key(t, [[0, 0], [.5, 0], [5.2, 6], [7.2, 6], [8.6, 0], [9, 0]]), far = still ? 6 : t < 7.2 ? max(r, 0) : r, k = min((L.w - 12) / 8.9, L.h / 5.4), G = {cx: L.x + (small ? 4 : 10) + 2.25 * k, cy: L.y + L.h * .56, k}; m.mem.cur = 1;
    card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); coil(g, m, G, 10, {ma: .45}); const a = XY(G, 0, 0), b = XY(G, 6.3, 0); pen.line(g, [a, b], LEN, small ? 1.6 : 2.6); for (let i = 0; i <= 6; i++) { const q = XY(G, i, 0); pen.line(g, [[q[0], q[1] - 3], [q[0], q[1] + 4]], LEN, small ? 1.4 : 2.2); }
    for (let v = .5; v <= 6.01; v += .5) if (v <= far + .01) { const p = XY(G, v, 0), e = M.pot(10, v) * .024 * k; faint(g, .42, () => pen.arrow(g, p[0], p[1], p[0], p[1] - e, VA, min(small ? 2.2 : 4, e / 5))); }
    const p = XY(G, r, 0), v = M.pot(10, r); if (v > 6) pen.arrow(g, p[0], p[1], p[0], p[1] - v * .024 * k, VA, min(small ? 4.5 : 8, v * .024 * k / 4.4)); pen.dot(g, p[0], p[1], small ? 4 : 7, LEN); pill(g, m, `${num(r, 1)} cm`, clamp(p[0], L.x + 26, L.x + L.w - (small ? 26 : 40)), p[1] + (small ? 18 : 32), LEN, {px: 15});
    const D = plot(g, m, Q, 10, r, {to: far}); if (r > .4) pill(g, m, num(v), D.x + (r > 5 ? -1 : 1) * (small ? 17 : 30), D.y - (small ? 12 : 20), VA, {px: 15});
  };
  /* 1-4. 두 고리를 돌며 더한 띠 */
  const TWO = [[2.5, '#2360c4', .3, 2.7], [5, '#0f7f8f', 3, 6.4]];
  const strips = (g, m) => {
    const {small} = m, [L, Q] = split(m, .46), c = 9.4, t = still ? 7.5 : m.t % c, k = min((L.w - 10) / 11.4, (L.h - 10) / 11.4), G = {cx: L.x + L.w / 2, cy: L.y + L.h / 2, k}, out = 1 - ease((t - 8.7) / .6), px = small ? 13 : 16; m.mem.cur = 1;
    card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); coil(g, m, G, 10, {ma: .5}); card(g, Q.x, Q.y, Q.w, Q.h);
    TWO.forEach(([r, col, a, b], i) => {
      const u = clamp((t - a) / (b - a), 0, 1), hh = Q.h / 2, x0 = Q.x + (small ? 10 : 24), W = (Q.w - (small ? 20 : 48)) * M.around(r) / M.around(5), H = M.pot(10, r) / 80 * (hh - (small ? 48 : 88)), y1 = Q.y + hh * (i + 1) - (small ? 23 : 42), q = [0, 1].map(e => XY(G, r * cos(0), r * sin(0))); void q;
      ring(g, G, r, 'rgba(90,110,130,.35)', small ? 1.4 : 2.2, [4, 4]); pen.box(g, x0, y1 - H, W, H, 2, 'rgba(120,140,160,.09)'); pen.line(g, [[x0, y1], [x0 + W, y1]], '#b7c1cb', 1.4);
      faint(g, out, () => {
        if (u > .005) { pen.line(g, Array.from({length: 61}, (_, j) => XY(G, r * cos(TAU * u * j / 60), r * sin(TAU * u * j / 60))), col, small ? 3 : 5); pen.box(g, x0, y1 - H, W * u, H, 1, col + '55'); const n = i ? 32 : 16; for (let j = 1; j <= n * u; j++) pen.line(g, [[x0 + W * j / n, y1 - H], [x0 + W * j / n, y1]], col + '77', 1); }
        if (u > 0 && u < 1) { const A = TAU * u; tang(g, G, r, A, M.pot(10, r) * .02, col, small ? 4 : 7); const p = XY(G, r * cos(A), r * sin(A)); pen.dot(g, p[0], p[1], small ? 4 : 7, '#fff'); pen.dot(g, p[0], p[1], small ? 2.8 : 5, col); }
        pen.text(g, `${num(r, 1)} cm 고리, A ${num(M.pot(10, r))}`, x0, Q.y + hh * i + (small ? 13 : 24), px, {al: 'left', c: col, w: 600, halo: 0}); if (u >= 1) pill(g, m, '12.6 μWb', x0 + W / 2, y1 - H / 2, col, {px: 18}); pen.text(g, `둘레 ${num(M.around(r), 1)} cm`, x0 + (i ? W / 2 : 0), y1 + (small ? 11 : 20), px - (small ? 0 : 1), {al: i ? 'center' : 'left', c: C.soft, halo: 0});
      });
    });
  };
  /* 1-5. 바람개비 */
  const wheel = (g, G, x, y, a, s, al = 1) => faint(g, al, () => { const p = XY(G, x, y), r = s * G.k; for (let i = 0; i < 4; i++) { const q = -a - i * PI / 2, e = [p[0] + cos(q) * r, p[1] + sin(q) * r]; pen.line(g, [p, e], i ? '#31506b' : '#d4570b', G.k * .14); pen.dot(g, e[0], e[1], G.k * .15, i ? '#31506b' : '#d4570b'); } pen.dot(g, p[0], p[1], G.k * .14, '#fff'); });
  const wheels = (g, m) => {
    const {small, mem} = m, R = room(m), G = {cx: R.x + R.w / 2, cy: R.y + R.h / 2, k: min(R.h / 9, R.w / 11)}, ph = still ? .9 : (mem.fl || 0) * .9, r1 = 1, r2 = 3.3, u = M.turn(r2); coil(g, m, G, 10, {ma: .35}); field(g, m, G, 10, [[2.55, 6], [4.15, 8]], .32); ring(g, G, r2, 'rgba(35,96,196,.35)', small ? 1.4 : 2.2, [5, 5]);
    const a = .2 + ph * u; for (let i = 1; i < 6; i++) wheel(g, G, r2 * cos(a - i * PI / 3), r2 * sin(a - i * PI / 3), .25, .62, .1 + .03 * (6 - i)); wheel(g, G, r2 * cos(a), r2 * sin(a), .25, .68); wheel(g, G, r1 * cos(ph + 2), r1 * sin(ph + 2), ph + .25, .68);
  };
  /* 1-6. 자기장을 키우고 멈추고 줄일 때의 A 와 E */
  const BT = t => (t < 2 ? t / 2 : t < 4 ? 1 : t < 6 ? 1 - (t - 4) / 2 : 0), ET = t => (t < 2 ? -clamp(min(t, 2 - t) / .12, 0, 1) : t > 4 && t < 6 ? clamp(min(t - 4, 6 - t) / .12, 0, 1) : 0);
  const push = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, .5), t = still ? 1.4 : m.t % 8, b = BT(t), e = ET(t), k = min((L.w - 10) / 11, (L.h - 8) / 10.4), G = {cx: L.x + L.w / 2, cy: L.y + L.h / 2, k}, px = small ? 13 : 15, r = 4; mem.cur = b;
    card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); coil(g, m, G, 20 * b); ring(g, G, r, CUD, small ? 5 : 9); ring(g, G, r, '#e0a060', small ? 3.4 : 6.5); const go = -1.15 * (t < 2 ? t : t < 4 ? 2 : t < 6 ? 2 - (t - 4) : 0); for (let i = 0; i < 12; i++) { const a = TAU * i / 12 + go, p = XY(G, r * cos(a), r * sin(a)); bead(g, p[0], p[1], small ? 2.8 : 5); }
    for (let i = 0; i < 8; i++) { const a = TAU * i / 8 + .2; tang(g, G, 3, a, 1.5 * b, VA, small ? 3.4 : 6); if (e) tang(g, G, 4.85, a, 1.6 * e, EF, small ? 3.4 : 6); }
    card(g, Q.x, Q.y, Q.w, Q.h); note(g, m, '200배 느리게', Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 10 : 17)); const x0 = Q.x + (small ? 10 : 22), W = Q.w - (small ? 20 : 44), X = v => x0 + W * v / 8, H = (Q.h - (small ? 72 : 116)) / 2;
    [[BT, VA, 'A (4 cm 자리)', 0, '50 μT·m'], [ET, EF, '전기장 E', 1, '5 mV/m']].forEach(([f, c, n, i, v]) => { const top = Q.y + (small ? 28 : 50) + i * (H + (small ? 24 : 34)), y0 = i ? top + H / 2 : top + H, Y = u => y0 - u * (i ? H * .42 : H * .86); pen.text(g, n, x0 - 2, top - (small ? 11 : 20), px, {al: 'left', c, w: 600, halo: 0}); pen.line(g, [[x0, y0], [x0 + W, y0]], '#b7c1cb', 1.5); const q = [[0, f(.001)]]; for (let s = .06; s < 8; s += .06) q.push([s, f(s)]); pen.line(g, q.map(([s, u]) => [X(s), Y(u)]), c + '33', small ? 2 : 3.4); const z = q.filter(s => s[0] <= t); z.push([t, f(t)]); pen.line(g, z.map(([s, u]) => [X(s), Y(u)]), c, small ? 2.6 : 4.4); pen.dot(g, X(t), Y(f(t)), small ? 4 : 7, c); if (i) pen.text(g, v, X(5), Y(1) - (small ? 8 : 14), px, {c, halo: 3, w: 600}); else pen.text(g, v, x0 + W, Y(1) + (small ? 4 : 6), px, {al: 'right', c, halo: 3, w: 600}); });
  };
  /* 바꿔 보기와 맞추기: 고리 하나 */
  const AN = -38 * RAD;
  const place = m => { const {small, ui} = m, [L] = split(m, small ? .5 : .52), B = ui.tune ? room(m) : L; return {L, G: {cx: B.x + B.w / 2, cy: B.y + B.h / 2, k: min((B.w - 10) / 13.2, (B.h - 6) / 13)}}; };
  const around = (g, m, G, s, k = 1, n = 10) => { for (let i = 0; i < n; i++) tang(g, G, s.r, TAU * (i + .5) / n, M.pot(s.B, s.r) * SA * k, VA, m.small ? 3.4 : 6); };
  const grip = m => { const {G} = place(m), p = XY(G, m.s.r * cos(AN), m.s.r * sin(AN)); return {id: 'r', x: p[0], y: p[1], r: m.small ? 30 : 42}; };
  const ringOf = (g, m, G, s) => { const {small} = m; pen.dot(g, G.cx, G.cy, s.r * G.k, 'rgba(31,127,76,.07)'); coil(g, m, G, s.B); ring(g, G, s.r, LEN, small ? 2.4 : 4); };
  const free = (g, m) => { const {s, small} = m, {L, G} = place(m), Q = split(m, small ? .5 : .52)[1]; card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); field(g, m, G, s.B, [[1, 4], [3.1, 7], [4.9, 9]], .18); ringOf(g, m, G, s); around(g, m, G, s); const K = grip(m); pen.knob(g, K.x, K.y, LEN, -AN, m.hot === 'r' || m.hold === 'r', small ? 11 : 14); plot(g, m, Q, s.B, s.r, {hi: 225, ys: [100, 200]}); };
  const find = (g, m) => {
    const {s, small, ui} = m, {G} = place(m), go = !ui.wait, u = go ? (still ? 1 : ease(m.t / .9)) : 0; ringOf(g, m, G, s); if (go) around(g, m, G, s, 1.5 * u); const K = grip(m), R = room(m); pen.knob(g, K.x, K.y, LEN, -AN, m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    const x = R.x + R.w - (small ? 12 : 40), y = R.y + R.h * .2; pen.text(g, '고리 자리의 A', x, y - (small ? 20 : 36), small ? 13 : 17, {al: 'right', c: VA, w: 600}); pill(g, m, go ? `${num(M.pot(s.B, s.r) * (u < 1 ? u : 1))} μT·m` : '?', x, y + (small ? 2 : 4), VA, {al: 'right', px: 24}); pill(g, m, `${num(s.r, 1)} cm`, x, y + (small ? 32 : 62), LEN, {al: 'right', px: 18});
  };
  /* 문제: 가는 코일에서 5 cm */
  const thin = (g, m, done) => {
    const {small} = m, R = room(m), G = {cx: R.x + R.w * .42, cy: R.y + R.h * .5, k: min(R.h / 11.4, R.w / 13)}, u = done ? (still ? 1 : ease(m.t / 1.2)) : 0, a = still ? .5 : m.t * .7; m.mem.cur = 1.4; ring(g, G, 5, 'rgba(31,127,76,.6)', small ? 1.6 : 2.8, [6, 6]); coil(g, m, G, 200, {R: 1, top: 200});
    const e = XY(G, 5, 0), o = XY(G, 0, 0); pen.line(g, [o, e], LEN, small ? 1.8 : 3); pill(g, m, '5 cm', mix(o[0], e[0], .6), o[1], LEN); pill(g, m, '0.2 T', G.cx, G.cy - G.k * 1.9, MAGT); pill(g, m, '반지름 1 cm', G.cx, G.cy + G.k * 1.95, CUD);
    if (!done) { const p = XY(G, 5 * cos(a), 5 * sin(a)); pen.dot(g, p[0], p[1], small ? 5 : 9, VA); pill(g, m, 'A = ?', e[0] + (small ? 32 : 62), e[1], VA, {px: 18}); return; }
    for (let i = 0; i < 9; i++) tang(g, G, 5, TAU * i / 9 + .02, 2.1 * u, VA, small ? 4 : 7); if (u > .9) pill(g, m, '200 μT·m', e[0] + (small ? 42 : 76), e[1], VA, {px: 18});
  };
  /* 더해 가는 값의 그래프 */
  const run = (g, m, Q, L, lo, hi, ys) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 32 : 58, pb = small ? 30 : 52, pt = small ? 30 : 54, X = v => Q.x + l + (Q.w - l - (small ? 12 : 26)) * v, Y = v => Q.y + Q.h - pb - (Q.h - pt - pb) * (v - lo) / (hi - lo);
    card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, small ? '더한 값 (μWb)' : '돌면서 더한 값 (μWb)', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600, c: VA}); for (const v of ys) { pen.line(g, [[X(0), Y(v)], [X(1), Y(v)]], v ? '#e3e9ee' : '#9aa6b1', v ? 1.2 : 1.8); pen.text(g, trim(v, 1), X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.text(g, '한 바퀴', X(1), Q.y + Q.h - (small ? 12 : 22), px, {al: 'right', halo: 0, c: C.soft}); pen.line(g, [[X(0), Y(lo)], [X(0), Y(hi)]], '#8b97a2', 1.6);
    for (const [S, c, u, n] of L) { const k = floor((S.length - 1) * u); pen.line(g, S.map((v, i) => [X(i / (S.length - 1)), Y(v)]), c + '2e', small ? 2 : 3); if (k > 0) pen.line(g, S.slice(0, k + 1).map((v, i) => [X(i / (S.length - 1)), Y(v)]), c, small ? 2.6 : 4.4); pen.dot(g, X(u), Y(S[k]), small ? 4 : 7, c); if (n && u >= 1) pill(g, m, n, X(1) - (small ? 2 : 4), Y(S[k]) - (small ? 16 : 28), c, {al: 'right', px: 18}); }
  };
  /* 문제: 모든 자리에 같은 화살표를 더한다 */
  const ADD = [50, 0], S0 = M.sum(10, 0, 0, 4, 180), S1 = M.sum(10, 0, 0, 4, 180, ADD);
  const gauge = (g, m, done) => {
    const {small, mem} = m, sp = split(m, .5), L = done ? sp[0] : room(m), G = {cx: L.x + L.w / 2, cy: L.y + L.h / 2, k: min((L.w - 8) / 12.4, (L.h - 6) / 11)}, t = still ? 5 : m.t, n = 10, sc = .028; mem.cur = 1;
    if (done) card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); coil(g, m, G, 10, {ma: .5}); ring(g, G, 4, 'rgba(90,110,130,.5)', small ? 1.6 : 2.6, [5, 5]);
    const u = done ? ease(t / 1.2) : 0, v = done ? 0 : still ? .5 : key(t, [[0, 0], [1.8, 0], [2.6, 1], [4.6, 1], [5.4, 0]]);
    for (let i = 0; i < n; i++) { const a = TAU * i / n + PI / 2, x = 4 * cos(a), y = 4 * sin(a), A = M.at(10, x, y); faint(g, 1 - v * .8, () => mid(g, G, x, y, (A[0] + ADD[0] * u) * sc, (A[1] + ADD[1] * u) * sc, VA, small ? 3.6 : 6.5)); faint(g, v, () => mid(g, G, x, y, ADD[0] * sc, 0, '#0f7f8f', small ? 3.6 : 6.5)); }
    if (!done) { pill(g, m, v > .5 ? '더할 화살표' : '원래의 A', G.cx + (small ? G.k * 6.2 : G.k * 6.6), G.cy - G.k * 4.4, v > .5 ? '#0f7f8f' : VA); return; }
    const w = still ? 1 : clamp((t - 1.3) / 4, 0, 1); if (w > 0 && w < 1) { const a = TAU * w, p = XY(G, 4 * cos(a), 4 * sin(a)); pen.dot(g, p[0], p[1], small ? 5 : 9, '#fff'); pen.dot(g, p[0], p[1], small ? 3.6 : 6.6, LEN); }
    run(g, m, sp[1], [[S0, '#8aa4c8', w], [S1, VA, w, '12.6 그대로']], 0, 17, [0, 5, 10, 15]);
  };
  /* 문제: 코일 옆에 놓은 고리 */
  const OFF = [4.5, 0, 1.95], S2 = M.sum(10, ...OFF, 180);
  const aside = (g, m, done) => {
    const {small, mem} = m, sp = split(m, .5), L = done ? sp[0] : room(m), G = {cx: L.x + L.w / 2 - min(L.w / 9.4, L.h / 7) * 2.25, cy: L.y + L.h / 2, k: min(L.w / 9.4, L.h / 7)}, c = 7, t = still ? 2 : done ? min(m.t, 99) : m.t % c, u = clamp(done ? (still ? 1 : (t - .4) / 4.6) : t / c, 0, 1), sc = .015; mem.cur = 1;
    if (done) card(g, L.x, L.y, L.w, L.h, 12, '#fdfefe'); coil(g, m, G, 10, {ma: .5}); ring(g, G, OFF[2], LEN, small ? 2.4 : 4, null, OFF[0], OFF[1]);
    const pt = a => [OFF[0] + OFF[2] * cos(a), OFF[1] + OFF[2] * sin(a)]; for (let i = 0; i < 9; i++) { const a = TAU * i / 9, [x, y] = pt(a), A = M.at(10, x, y), d = -A[0] * sin(a) + A[1] * cos(a); mid(g, G, x, y, A[0] * sc, A[1] * sc, !done ? VA : d > 0 ? VA : '#c2410c', small ? 3.2 : 5.6); }
    const p = XY(G, ...pt(TAU * u)); if (u < 1 || still) { pen.dot(g, p[0], p[1], small ? 5 : 9, '#fff'); pen.dot(g, p[0], p[1], small ? 3.6 : 6.6, LEN); } if (done) run(g, m, sp[1], [[S2, VA, u, '합은 0']], -1.2, 1.2, [-1, 0, 1]);
  };

  const eddy = {
    k: '소용돌이', nick: '소용돌이',
    s: {B: 10, r: 4}, b: {B: 10, r: 4}, act: 'r', cols: '1fr 1.1fr 1.1fr',
    n: {
      B: {i: 1, at: [0, 0], n: '코일 안의 자기장 B', u: 'mT', min: 0, max: 20, step: 1, c: MAGT},
      r: {i: 1, at: [0, 1], n: '고리의 반지름 r', u: 'cm', d: 1, min: .5, max: 6, step: .5, x0: 0, c: LEN},
      phi: {at: [1, 0], n: '둘러싼 자기 선속 Φ', u: 'μWb', d: 1, c: MAGT, f: PHI, e: s => `${tint(MAGT, num(s.B) + ' mT')} × π × (${tint(LEN, num(min(s.r, 2), 1) + ' cm')})²`},
      len: {at: [1, 1], n: '고리의 둘레', u: 'cm', d: 1, c: LEN, f: LENG, e: s => `2π × ${tint(LEN, num(s.r, 1) + ' cm')}`},
      A: {at: [2, .5], n: '벡터 퍼텐셜 A', u: 'μT·m', c: VA, f: AA, lo: () => 0, hi: () => 205, e: s => `${tint(MAGT, num(PHI(s), 1))} ÷ ${tint(LEN, num(LENG(s), 1))} × 100`},
    },
    l: [['B', 'phi'], ['r', 'phi', s => (s.r > 2 ? '코일보다 크면 그대로' : '둘러싼 넓이만큼')], ['r', 'len'], ['phi', 'A', '한 바퀴 합'], ['len', 'A', '길이로 나누면']],
    enter(m) { m.mem.own = 0; m.mem.cur = 1; },
    tick: spin,
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs: m => (m.ui.k ? [grip(m)] : []),
    pull(m, id, x, y) { const {G} = place(m), r = ((x - G.cx) * cos(AN) - (y - G.cy) * sin(AN)) / G.k; m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; m.set({r: clamp(round(r * 2) / 2, .5, 6)}, 'r'); },
    steps: [
      {
        k: '예상', h: '자기장이 없는 곳의 고리에도<br>전류가 흐를까요?', p: '긴 코일의 자기장은 코일 안에만 있어요. 그래서 바깥 고리의 전선이 있는 자리는 자기장이 늘 0이에요. 코일 안의 자기장을 키웠다 줄였다 하면 바깥 고리에 전류가 흐를까요?',
        s: {B: 10, r: 4}, show: [], fix: 1, ui: {one: 1}, ask: ['흐르지 않는다', '흐른다', '코일에 닿아야 흐른다'],
        a: {h: '전선에 자기장이 없어도<br>전류가 흘러요', show: [], ui: {one: 2}, p: ['전선이 있는 자리의 자기장은 0이 맞아요. 그런데도 코일 안의 자기장이 변하는 동안 바늘이 움직여요. 그 자리에 다른 무언가가 있어요.', '맞아요. 코일 안의 자기장이 변하는 동안 바늘이 움직여요. 자기장이 0인 그 자리에는 무엇이 있을까요?', '닿지 않아도 코일 안의 자기장이 변하는 동안 바늘이 움직여요. 그 자리에 다른 무언가가 있어요.']},
        go: '무엇이 있을까요?',
      },
      {
        k: '소용돌이', h: '코일 바깥까지<br>A가 둘러 흘러요', p: '위에서 본 모습이에요. 파란 화살표가 <b>벡터 퍼텐셜</b> A예요. 자기장이 0인 바깥에서도 코일을 둘러싸요. 잘 보이게 물살처럼 종이배를 띄웠는데, 실제로 무엇이 흐르는 것은 아니에요.',
        s: {B: 10, r: 4}, show: ['A'], lit: ['A'], fix: 1, ui: {swirl: 1},
      },
      {
        k: '안과 밖', h: '벽까지 커지다가<br>바깥에서 줄어들어요', p: '코일의 반지름은 2 cm예요. 안에서는 가운데에서 멀수록 커져서 벽에서 100 μT·m예요. 바깥에서는 거리가 2배면 절반이라 4 cm에서 50 μT·m예요.',
        s: {B: 10, r: 4}, show: ['A'], lit: ['r', 'A'], fix: 1, ui: {reach: 1},
      },
      {
        k: '한 바퀴', h: '어느 고리로 돌아도<br>합은 12.6 μWb예요', p: '고리를 한 바퀴 돌며 A를 더하면 A × 둘레예요. 멀리 돌면 A가 작아지는 만큼 길이 길어져서 합이 같아요. 이 합이 바로 고리가 둘러싼 <b>자기 선속</b> Φ예요.',
        s: {B: 10, r: 4}, show: ['phi', 'len', 'A'], lit: ['phi', 'len', 'A'], fix: 1, ui: {strip: 1},
      },
      {
        k: '바람개비', h: '코일 안에서만<br>제자리에서 돌아요', p: '안쪽 바람개비는 스스로도 돌아요. 바깥 것은 코일을 돌면서도 늘 같은 쪽을 보아요. 이렇게 제자리에서 돌리는 정도가 자기장이에요. 그래서 바깥은 A가 있어도 B는 0이에요.',
        s: {B: 10, r: 4}, show: ['phi', 'len', 'A'], lit: ['B'], fix: 1, ui: {wheel: 1},
      },
      {
        k: '전기장', h: 'A가 변하는 동안<br>전기장이 생겨요', p: '바깥 고리의 전하를 민 것은 이 전기장이에요. 0.01초 만에 10 mT까지 키우면 4 cm 자리에 5 mV/m가 생겨요. A가 멈추면 전기장도 사라지고, 줄이면 반대로 생겨요.',
        s: {B: 10, r: 4}, show: ['phi', 'len', 'A'], lit: ['B', 'A'], fix: 1, ui: {push: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.B < .5 ? '자기장을 끄면<br>A도 사라져요' : s.r < 2 ? '고리가 코일 안이라<br>선속의 일부만 둘러싸요' : `A는 ${num(AA(s))} μT·m이고<br>한 바퀴 합은 ${num(PHI(s), 1)} μWb예요`), p: '초록 고리의 손잡이를 끌어 크기를 바꿔 보세요. 코일보다 커지면 한 바퀴 합은 더 늘지 않아요. <b>B = ∇ × A, ∮ A · dl = Φ</b>',
        s: {B: 14, r: 3}, b: {B: 10, r: 4}, act: 'r', ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'A가 50 μT·m인 자리를<br>코일 바깥에서 찾으세요', p: '코일 안의 자기장은 10 mT, 코일의 반지름은 2 cm예요. 고리의 크기를 정하고 재어 보세요.',
            s: {B: 10, r: 2.5}, b: {B: 10, r: 2.5}, act: 'r', show: ['phi', 'len'], lit: ['r', 'A'], fix: ['B'], ui: {tune: 1, wait: 1, k: 1}, after: {wait: 0}, btn: '재어 보기', throw: () => 1.1,
            ok: ({s}) => s.r === 4, yes: '맞았어요. 4 cm예요', yp: '벽(2 cm)에서 100 μT·m이고 바깥에서는 거리에 반비례해요. 절반이 되려면 거리가 2배여야 해요. 둘레 25.1 cm로 12.6 μWb를 나눈 값이지요.',
            no: ({s}) => (s.r === 1 ? '여기도 50 μT·m이지만 코일 안이에요. 바깥에도 한 곳 더 있어요.' : `${num(AA(s))} μT·m가 나왔어요. ${s.r < 2 ? '코일 바깥에서 찾아 보세요.' : s.r < 4 ? '더 멀리 가야 해요.' : '너무 멀어요.'}`),
          },
          {
            h: '가는 코일에서 5 cm<br>떨어진 곳의 A는?', p: '반지름 1 cm인 긴 코일 안의 자기장이 0.2 T예요. 코일 바깥의 자기장은 0이에요.',
            s: {B: 10, r: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {thin: 1}, after: {thin: 2}, then: m => { m.t = 0; }, ask: ['0 μT·m', '200 μT·m', '5000 μT·m'], ok: 1,
            yes: '맞았어요. 200 μT·m예요', yp: '둘러싼 선속은 0.2 × π × 0.01² Wb이고 둘레는 2π × 0.05 m예요. 나누면 BR²/2r = 200 μT·m이에요.',
            why: ['0인 것은 자기장이에요. 이 고리가 둘러싼 선속도 0일까요?', '', 'Br/2로 셈한 값이에요. 자기장이 반지름 5 cm까지 차 있을 때의 식이에요.'],
          },
          {
            h: '모든 자리에 똑같은<br>화살표를 더하면 합은요?', p: 'A의 모든 자리에 크기와 방향이 같은 화살표를 하나씩 더해요. 그런 다음 고리를 한 바퀴 돌며 다시 더해요.',
            s: {B: 10, r: 4}, show: ['phi'], lit: ['phi'], keep: 1, fix: 1, ui: {gauge: 1}, after: {gauge: 2}, then: m => { m.t = 0; }, ask: ['합이 커진다', '합이 그대로다', '합이 작아진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '한쪽에서 더 얻은 만큼 맞은편에서 잃어요. 자기장도 그대로지요. 그래서 A 하나하나의 값은 정해져 있지 않고, 한 바퀴의 합에만 뜻이 있어요.',
            why: ['고리의 아래쪽에서는 보탬이 돼요. 위쪽에서는 어떨까요?', '', '고리의 위쪽에서는 깎여요. 아래쪽에서는 어떨까요?'],
          },
          {
            h: '고리를 코일 옆에 놓으면<br>한 바퀴 합은요?', p: '이번에는 고리가 코일을 둘러싸지 않아요. 고리가 지나는 자리에는 어디나 A가 있어요.',
            s: {B: 10, r: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {side: 1}, after: {side: 2}, then: m => { m.t = 0; }, ask: ['12.6 μWb', '6.3 μWb', '0 μWb'], ok: 2,
            yes: '맞았어요. 0이에요', yp: '먼 쪽은 A가 작지만 따라가는 길이 길고, 가까운 쪽은 A가 크지만 거슬러 가는 길이 짧아요. 꼭 지워져서 둘러싼 선속과 같은 0이 돼요.',
            why: ['코일을 둘러싼 고리의 값이에요. 이 고리 안에는 선속이 얼마나 있나요?', '둘러싼 선속의 절반이 들어 있을까요? 고리 안을 살펴보세요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h); m.mem.cur = m.s.B / 10;
      if (ui.one) first(g, m, ui.one > 1);
      else if (ui.swirl) swirl(g, m);
      else if (ui.reach) reach(g, m);
      else if (ui.strip) strips(g, m);
      else if (ui.wheel) wheels(g, m);
      else if (ui.push) push(g, m);
      else if (ui.tune) find(g, m);
      else if (ui.thin) thin(g, m, ui.thin > 1);
      else if (ui.gauge) gauge(g, m, ui.gauge > 1);
      else if (ui.side) aside(g, m, ui.side > 1);
      else free(g, m);
      veil(g, m, BG);
    },
  };

  /* ══ 2. 전자 무늬 ══ */
  const DARK = '#141a33', WAVE = '#8fc4ff', GLOW = '#a8f0c4', CA = '#7ab8ff', CB = '#ffb35c', UP = '#ffd34d', DN = '#ff8fc0', LAMC = '#1f7f4c', PHC = '#8a3f9c', SHC = '#0f6f7f';
  const LAMD = s => M.gap(s.d), PHS = s => M.phase(s.F), SHF = s => M.shift(s.F, s.d);
  /* 어두운 상자 둘: 왼쪽은 위에서 본 길, 오른쪽은 화면. 위아래 자리는 같은 눈금(μm)을 쓴다 */
  const bench = (m, d, o = {}) => {
    const {small} = m, R = room(m), gap = small ? 4 : 10, lw = R.w * (o.k || (small ? .6 : .62)), L = {...R, w: lw}, Q = {x: R.x + lw + gap, y: R.y, w: R.w - lw - gap, h: R.h}, cy = R.y + R.h / 2, sc = R.h * .45 / 20, wx = L.x + L.w * .3, sx = L.x + L.w - (small ? 5 : 9), dv = R.h * .27 * d;
    return {L, Q, cy, sc, wx, sx, Y: y => cy - y * sc, src: [L.x + (small ? 15 : 34), cy], up: [wx, cy - dv / 2], dn: [wx, cy + dv / 2], coil: [wx + (sx - wx) * .1, cy], lv: M.gap(d) * sc * dv / (sx - wx)};
  };
  /* 코일에서 보아 길이 훑고 지나간 각 → 더해지는 바늘(바퀴). 화면의 아래쪽이 + 라 부호를 바꾼다 */
  const sweep = (c, P) => { let s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], x = a[0] - c[0], y = c[1] - a[1], X = b[0] - c[0], Y = c[1] - b[1]; s += atan2(x * Y - y * X, x * X + y * Y); } return s; };
  const gain = (F, c, P) => M.extra(F, 0, sweep(c, P)) / 360;
  const shell = (g, m, D, o = {}) => {
    const {small} = m, {L, src, wx, up, dn, sx} = D, w = small ? 4 : 8, gp = small ? 5 : 9; card(g, L.x, L.y, L.w, L.h, 12, DARK);
    if (o.wave) {
      const {F = 0, a = 1, t} = o, c = o.at || D.coil, lv = D.lv, fr = ((still ? .3 : t * .9) % 1); g.save(); g.beginPath(); g.rect(L.x, L.y, L.w, L.h); g.clip(); g.lineWidth = small ? 1.2 : 2;
      const arc = (q, pre, a0, a1, n, max0, lim) => { const e0 = F && pre.length ? gain(F, c, [...pre, q]) : 0; for (let i = 0; i < 60; i++) { const r0 = (i + fr) * lv; if (r0 > max0) break; g.beginPath(); let on = 0; for (let j = 0; j <= n; j++) { const f = mix(a0, a1, j / n), e = F ? e0 + gain(F, c, [q, [q[0] + r0 * cos(f), q[1] + r0 * sin(f)]]) : 0, r = max(0, r0 - e * lv), x = q[0] + r * cos(f), y = q[1] + r * sin(f); if (lim ? x > wx - 2 : x < wx + 2) { on = 0; continue; } if (on) g.lineTo(x, y); else g.moveTo(x, y); on = 1; } g.strokeStyle = `rgba(143,196,255,${a * (lim ? .34 : .44) * max(.25, 1 - r0 / max0 * .7)})`; g.stroke(); } };
      const far = hypot(sx - wx, L.h * .7); arc(src, [], -1.1, 1.1, 14, hypot(wx - src[0], L.h * .5), 1); arc(up, [src], -1.5, 1.5, 20, far); arc(dn, [src], -1.5, 1.5, 20, far); g.restore();
    }
    for (const [a, b] of [[L.y + 1, up[1] - gp], [up[1] + gp, dn[1] - gp], [dn[1] + gp, L.y + L.h - 1]]) if (b > a) pen.box(g, wx - w / 2, a, w, b - a, 1, '#9aa6c0');
    pen.box(g, sx - (small ? 1 : 2), L.y + 6, small ? 4 : 7, L.h - 12, 2, '#cfe9dc'); const [x, y] = src, z = small ? 1 : 1.9; pen.area(g, [[x - 9 * z, y - 6 * z], [x - 2 * z, y - 6 * z], [x + 3 * z, y - 2.4 * z], [x + 3 * z, y + 2.4 * z], [x - 2 * z, y + 6 * z], [x - 9 * z, y + 6 * z]], '#c5cee0');
  };
  /* 숨긴 코일: 둘레를 막은 가는 관. F 는 선속 */
  const hidden = (g, m, c, F, o = {}) => {
    const {small} = m, r = small ? 7.5 : 13, q = clamp(abs(F), 0, 1); if (o.A) for (const [R, n] of o.A) for (let i = 0; i < n; i++) { const a = TAU * i / n + (still ? 0 : (m.mem.fl || 0) * .5 * sign(F)), l = o.len * min(1, abs(F) * 2) * o.A[0][0] / R, x = c[0] + R * cos(a), y = c[1] - R * sin(a), u = [-sin(a) * sign(F), -cos(a) * sign(F)]; if (l > 4) pen.arrow(g, x - u[0] * l / 2, y - u[1] * l / 2, x + u[0] * l / 2, y + u[1] * l / 2, CA, min(small ? 2.4 : 4.4, l / 4.6)); }
    pen.dot(g, c[0], c[1], r * 1.25, '#d5dbe8'); pen.dot(g, c[0], c[1], r, CUD); pen.dot(g, c[0], c[1], r * .78, q > .02 ? `rgb(${round(mix(90, 255, q))},${round(mix(70, 190, q))},${round(mix(60, 110, q))})` : '#4a4250');
    if (q > .02) { if (F > 0) pen.dot(g, c[0], c[1], r * .3, '#5a2b00'); else for (const e of [-1, 1]) pen.line(g, [[c[0] - r * .4, c[1] - e * r * .4], [c[0] + r * .4, c[1] + e * r * .4]], '#5a2b00', small ? 1.6 : 2.6); }
  };
  /* 화면: 밝기 줄무늬와 옆으로 누인 밝기 곡선 */
  const shown = (g, m, D, F, d, o = {}) => {
    const {small} = m, Q = o.Q || D.Q, {Y, sc} = D, x0 = Q.x + (small ? 7 : 14), sw = (Q.w - (small ? 14 : 28)) * (o.curve === 0 ? 1 : .5), top = Q.y + (small ? 8 : 14), bot = Q.y + Q.h - (small ? 8 : 14), dy = small ? 1 : 2, off = o.off || 0; card(g, Q.x, Q.y, Q.w, Q.h, 12, DARK);
    const I = y => (o.flat ? cos(PI * (y / M.gap(d) - F)) ** 2 : M.light(y - off, d, F)); g.save(); g.beginPath(); g.roundRect(x0, top, sw, bot - top, 5); g.clip(); g.fillStyle = '#05070f'; g.fillRect(x0, top, sw, bot - top);
    if (o.hits) { const P = o.hits; for (let i = 0; i < o.n && i < P.length; i++) { const y = Y(P[i][0]); g.fillStyle = GLOW; g.globalAlpha = i > o.n - 4 ? 1 : .78; const z = i > o.n - 2 ? (small ? 3 : 5) : (small ? 1.5 : 2.4); g.fillRect(x0 + P[i][1] * sw - z / 2, y - z / 2, z, z); } g.globalAlpha = 1; } else for (let y = top; y < bot; y += dy) { const v = I((D.cy - y - dy / 2) / sc); if (v > .01) { g.fillStyle = `rgba(168,240,196,${v ** .8})`; g.fillRect(x0, y, sw, dy + .4); } }
    g.restore(); if (o.curve === 0) return {x0, sw, top, bot};
    const cx = x0 + sw + (small ? 5 : 12), cw = Q.x + Q.w - (small ? 8 : 18) - cx, n = 150, C = f => Array.from({length: n + 1}, (_, i) => { const y = mix(top, bot, i / n); return [cx + cw * f((D.cy - y) / sc), y]; }); pen.line(g, [[cx, top], [cx, bot]], '#56628a', 1.4);
    if (o.hill) pen.line(g, C(y => M.hill(y - off)), 'rgba(255,255,255,.55)', small ? 1.5 : 2.4, [5, 5]); if (o.was) pen.line(g, C(y => M.light(y, d, 0)), 'rgba(168,240,196,.3)', small ? 1.4 : 2.2); pen.line(g, C(I), GLOW, small ? 2 : 3.4); return {x0, sw, top, bot, cx, cw};
  };
  const level = (g, D, y, c, x0, x1, w = 2) => pen.line(g, [[x0, D.Y(y)], [x1, D.Y(y)]], c, w, [6, 5]);
  const clock = (g, m, x, y, r, a, c, o = {}) => { const A = v => v * TAU - PI / 2; pen.dot(g, x, y, r * 1.12, c); pen.dot(g, x, y, r, '#fffdf9'); if (o.from != null) { const p = [[x, y]]; for (let i = 0; i <= 20; i++) { const v = A(mix(o.from, a, i / 20)); p.push([x + cos(v) * r * .9, y + sin(v) * r * .9]); } faint(g, .45, () => pen.area(g, p, c)); const v = A(o.from); pen.line(g, [[x, y], [x + cos(v) * r * .8, y + sin(v) * r * .8]], '#9aa6b1', max(1.2, r * .09), [3, 3]); } const v = A(a); pen.line(g, [[x, y], [x + cos(v) * r * .82, y + sin(v) * r * .82]], '#23304a', max(2, r * .17)); pen.dot(g, x, y, r * .13, '#23304a'); };
  const along = (P, u) => { const a = hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), b = hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]), s = u * (a + b); return s < a ? [mix(P[0][0], P[1][0], s / a), mix(P[0][1], P[1][1], s / a), 0] : [mix(P[1][0], P[2][0], (s - a) / b), mix(P[1][1], P[2][1], (s - a) / b), (s - a) / b]; };
  /* 두 길을 시계가 달린다. y 는 화면의 자리(μm) */
  const race = (g, m, D, y, u, d, F, o = {}) => {
    const {small} = m, c = o.at || D.coil, T = [D.sx, D.Y(y)], r = small ? 11 : 20, out = []; [[D.up, UP, 1], [D.dn, DN, -1]].forEach(([s, col, e]) => { const P = [D.src, s, T]; faint(g, .55, () => pen.line(g, P, col, small ? 1.6 : 2.6)); const q = along(P, u), base = 3 * u - e * y / M.gap(d) / 2 * q[2], ex = F ? gain(F, c, q[2] > 0 ? [D.src, s, q] : [D.src, q]) : 0; out.push({q, base, ex, col, e}); });
    const near = clamp((abs(out[0].q[1] - out[1].q[1]) - r * 2.3) / 4, -99, 0); out.forEach(({q, base, ex, col, e}) => { const yy = q[1] + e * near * 2; clock(g, m, q[0] - (q[2] > .9 ? r * (q[2] - .9) * 12 : 0), yy, r, base + ex, col, F ? {from: base} : {}); }); return out;
  };
  const verdict = (g, m, D, bright, y) => pill(g, m, bright ? '밝아요' : '어두워요', D.Q.x + D.Q.w / 2, D.Y(y), bright ? '#157a4a' : '#56627c', {px: 17});

  /* 2-1. 쌓이는 전자, 그리고 켜고 끄는 코일 */
  const DOTS = {}; const dots = (d, F) => DOTS[d + '|' + F] || (DOTS[d + '|' + F] = M.hits(900, d, F));
  const guess = (g, m, done) => {
    const {small} = m, D = bench(m, 1), t = still ? 5.6 : m.t; if (!done) { const c = 8, u = t % c, n = floor(clamp(u / 6, 0, 1) ** 1.35 * 620) + 1; shell(g, m, D); const fl = ((still ? .5 : t * 1.3) % 1), P = dots(1, 0), i = min(619, n), S = i % 2 ? D.up : D.dn, T = [D.sx, D.Y(P[i][0])]; if (u < 6) { const q = fl < .32 ? [mix(D.src[0], D.wx, fl / .32), mix(D.cy, D.cy, fl)] : null; if (q) pen.dot(g, q[0], q[1], small ? 3 : 5.5, WAVE); void S; void T; }
      for (const s of [D.up, D.dn]) pen.line(g, [D.src, s], 'rgba(143,196,255,.3)', small ? 1.4 : 2.2, [4, 5]); hidden(g, m, D.coil, 0); pill(g, m, '숨긴 코일', D.coil[0] + (small ? 14 : 26), D.cy, CUD, {al: 'left'}); faint(g, 1 - ease((u - 7.5) / .5), () => shown(g, m, D, 0, 1, {hits: P, n, curve: 0})); if (u > 7.5) card(g, D.Q.x, D.Q.y, 0, 0); pill(g, m, '두 틈', D.wx, D.L.y + (small ? 14 : 26), '#3f4c6b'); return; }
    const F = still ? .5 : key(t, [[0, 0], [.7, 0], [2, .5], [4.6, .5], [5.9, 0], [7.4, 0]]); shell(g, m, D, {wave: 1, F, t}); hidden(g, m, D.coil, F); pill(g, m, F > .25 ? '코일 켬' : '코일 끔', D.coil[0] + (small ? 14 : 26), D.cy, F > .25 ? MAGT : '#56627c', {al: 'left'}); const S = shown(g, m, D, F, 1, {was: 1}); level(g, D, 0, 'rgba(255,255,255,.6)', S.x0, D.Q.x + D.Q.w - 8);
  };
  /* 2-2. 두 길의 시계 */
  const paths = (g, m) => {
    const {small} = m, D = bench(m, 1), c = 10.6, t = still ? 4 : m.t % c, B = t > 5.2, y = B ? 2.5 : 0, u = ease(clamp((t - (B ? 5.5 : .3)) / 3, 0, 1)), hold = u >= 1; shell(g, m, D); hidden(g, m, D.coil, 0); const S = shown(g, m, D, 0, 1); pen.dot(g, D.sx, D.Y(y), small ? 4 : 7, '#fff'); level(g, D, y, 'rgba(255,255,255,.75)', D.sx, S.x0 + S.sw); race(g, m, D, y, u, 1, 0); if (hold) verdict(g, m, D, !B, y);
  };
  /* 2-3. A 가 바늘을 돌린다 */
  const twist = (g, m) => {
    const {small} = m, D = bench(m, 1), c = 9, t = still ? 6 : m.t % c, u = ease(clamp((t - .4) / 4.2, 0, 1)), z = D.L.h; shell(g, m, D); hidden(g, m, D.coil, .5, {A: [[z * .1, 6], [z * .2, 9]], len: z * .1}); const S = shown(g, m, D, .5, 1, {was: 1}); pen.dot(g, D.sx, D.cy, small ? 4 : 7, '#fff'); level(g, D, 0, 'rgba(255,255,255,.75)', D.sx, S.x0 + S.sw); const O = race(g, m, D, 0, u, 1, .5);
    if (u >= 1) { verdict(g, m, D, 0, 0); } O.forEach(({ex, col, e}) => pill(g, m, `${ex > 0 ? '+' : '−'}${num(abs(ex) * 360)}°`, mix(D.wx, D.sx, .52), e > 0 ? D.L.y + (small ? 16 : 30) : D.L.y + D.L.h - (small ? 16 : 30), e > 0 ? '#8a6a00' : '#b0336f', {px: 18}));
  };
  /* 2-4. 선속을 0 에서 h/e 까지 */
  const ramp = (g, m) => {
    const {small} = m, D = bench(m, 1, {k: .54}), c = 8, t = still ? 2.4 : m.t % c, F = clamp((t - .6) / 4, 0, 1), FF = F * F * (3 - 2 * F), y = M.shift(FF, 1), S0 = shell(g, m, D, {wave: 1, F: FF, t: still ? 0 : m.t}); void S0; hidden(g, m, D.coil, FF); pill(g, m, `Φ = ${num(FF, 2)} h/e`, D.L.x + D.L.w * .66, D.L.y + D.L.h - (small ? 16 : 30), MAGT, {px: 17});
    const S = shown(g, m, D, FF, 1, {hill: 1}), a = 1 - ease((t - 7.3) / .6); faint(g, a, () => { level(g, D, 0, 'rgba(255,255,255,.55)', S.x0, S.x0 + S.sw); pen.box(g, S.x0, D.Y(y) - (small ? 3.5 : 7), small ? 5 : 9, small ? 7 : 14, 2, MAG); pen.box(g, S.x0 + S.sw - (small ? 5 : 9), D.Y(y) - (small ? 3.5 : 7), small ? 5 : 9, small ? 7 : 14, 2, MAG); if (FF >= 1) pill(g, m, '한 칸', S.x0 + S.sw / 2, D.Y(2.5), MAGT, {px: 16}); }); pen.text(g, '전체 언덕', S.cx + S.cw, S.top + (small ? 10 : 18), small ? 13 : 15, {al: 'right', c: '#dfe6f5', halo: 0});
  };
  /* 2-5. 도넛 자석의 실험 */
  const tono = (g, m) => {
    const {small} = m, [L, Q] = split(m, .54), t = still ? 5.5 : m.t, c = 9, u = still ? 5.5 : t % c, lv = L.h * .075, cx = L.x + L.w / 2, cy = L.y + L.h * .42, a = min(L.w * .25, L.h * .36), b = a * .42, px = small ? 13 : 15; card(g, L.x, L.y, L.w, L.h, 12, DARK); card(g, Q.x, Q.y, Q.w, Q.h, 12, DARK);
    g.save(); g.beginPath(); g.roundRect(L.x, L.y, L.w, L.h, 12); g.clip(); const fr = (still ? .2 : t * .8) % 1, s = y => .5 * ease((y - cy + b) / (2 * b)); g.lineWidth = small ? 1.6 : 2.8;
    for (let i = -1; i < 16; i++) { const y = L.y + (i + fr) * lv, yy = y + 0, y2 = y + s(y) * lv; g.strokeStyle = 'rgba(143,196,255,.8)'; g.beginPath(); const hid = y > cy - b, w = y > cy ? b * 1.06 : sqrt(max(0, b * b - (y - cy) ** 2)) * 1.06; g.moveTo(L.x + 4, yy); g.lineTo(cx - a - (hid ? w : 0), yy); if (!hid) g.lineTo(cx + a, yy); g.moveTo(cx + a + (hid ? w : 0), yy); g.lineTo(L.x + L.w - 4, yy); g.stroke(); if (hid) { g.strokeStyle = UP; g.beginPath(); g.moveTo(cx - a + w, y2); g.lineTo(cx + a - w, y2); g.stroke(); } }
    g.restore(); for (const e of [-1, 1]) { pen.dot(g, cx + e * a, cy, b, '#dfe5ef'); pen.dot(g, cx + e * a, cy, b * .74, '#c9702c'); const z = b * .3; if (e < 0) { pen.dot(g, cx - a, cy, z, '#fff0dc'); pen.dot(g, cx - a, cy, z * .5, '#5a2b00'); } else for (const q of [-1, 1]) pen.line(g, [[cx + a - z, cy - q * z], [cx + a + z, cy + q * z]], '#fff0dc', small ? 2 : 3.4); }
    pill(g, m, '자석 도넛을 자른 면', cx, L.y + (small ? 14 : 26), CUD, {px: 15}); pill(g, m, '구멍', cx, L.y + L.h - (small ? 15 : 28), '#8a6a00'); pill(g, m, '바깥', L.x + L.w - (small ? 6 : 14), L.y + L.h - (small ? 15 : 28), '#2b5fa8', {al: 'right'});
    /* 아래에서 본 그림: 도넛의 그림자와 줄무늬 */
    const X = Q.x + Q.w / 2, Y = Q.y + Q.h * .5, A = min(Q.w * .44, Q.h * .36), ri = A * .48, p = A * .3, dev = still ? 1 : ease((u - .2) / 1.8) * (1 - ease((u - 8.4) / .5)), x0 = Q.x + (small ? 6 : 12), x1 = Q.x + Q.w - (small ? 6 : 12), y0 = Q.y + (small ? 26 : 48), y1 = Q.y + Q.h - (small ? 8 : 14), dy = small ? 1 : 2;
    const rows = (of, l, r, f) => { for (let y = y0; y < y1; y += dy) { const v = cos(PI * ((y - Y) / p + of)) ** 2, q = f(y); if (!q) continue; g.fillStyle = `rgba(168,240,196,${.9 * v})`; g.fillRect(max(l, q[0]), y, min(r, q[1]) - max(l, q[0]), dy + .4); } }; faint(g, dev, () => { rows(0, x0, x1, () => [x0, x1]); pen.dot(g, X, Y, A, '#05070f'); g.save(); g.beginPath(); g.arc(X, Y, ri, 0, 7); g.clip(); pen.dot(g, X, Y, ri, DARK); rows(.5, x0, x1, () => [X - ri, X + ri]); g.restore(); });
    pen.text(g, '찍힌 줄무늬', X, Q.y + (small ? 14 : 27), px, {c: '#dfe6f5', w: 600, halo: 0}); const q = ease((u - 2.4) / 1.4) * (1 - ease((u - 8.2) / .4)); if (q > .02) { pen.line(g, [[x0, Y], [mix(x0, X + ri * 1.3, still ? 1 : q), Y]], MAG, small ? 2 : 3.4); if (u > 3.9) faint(g, q, () => pill(g, m, '반 칸 어긋나요', X, Y + A + (small ? 14 : 30), MAGT, {px: 15})); }
  };
  const quarter = (g, m, done) => {
    const {small} = m, D = bench(m, 1, {k: .5}), t = still ? 3 : m.t, F = key(t, [[0, 0], [.8, 0], [2, .25], [4.6, .25], [5.8, 0], [6.6, 0]]), FF = still ? .25 : F; shell(g, m, D, {wave: 1, F: FF, t}); hidden(g, m, D.coil, FF); pill(g, m, 'Φ = ?', D.coil[0] + (small ? 14 : 26), D.cy, MAGT, {al: 'left'}); const S = shown(g, m, D, FF, 1, {was: 1}); level(g, D, 0, '#fff', S.x0, D.Q.x + D.Q.w - 8); const y = M.shift(FF, 1); level(g, D, y, MAG, S.x0, D.Q.x + D.Q.w - 8, small ? 2 : 3);
    if (FF > .24) pill(g, m, '¼칸', S.x0 + S.sw / 2, D.Y(y) - (small ? 16 : 28), MAGT, {px: 17}); if (done) pill(g, m, '1.0 × 10⁻¹⁵ Wb', D.L.x + D.L.w * .62, D.L.y + D.L.h - (small ? 16 : 30), MAGT, {px: 18});
  };
  const outside = (g, m, done) => {
    const {small} = m, D = bench(m, 1), a = D.coil, b = [mix(D.wx, D.sx, .55), D.L.y + D.L.h * .1], t = still ? 5 : m.t, c = 8, k = done ? 1 : still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [6, 1], [7.4, 0]]), at = [mix(a[0], b[0], k), mix(a[1], b[1], k)], u = done ? ease(clamp(((still ? 8 : t % c) - .4) / 4, 0, 1)) : 0; shell(g, m, D);
    for (const s of [D.up, D.dn]) pen.line(g, [D.src, s, [D.sx, D.cy]], 'rgba(143,196,255,.5)', small ? 1.6 : 2.6); if (!done) { pen.line(g, [a, b], 'rgba(255,179,92,.5)', small ? 1.4 : 2.2, [4, 5]); hidden(g, m, at, 0); const Q = D.Q; card(g, Q.x, Q.y, Q.w, Q.h, 12, DARK); pen.text(g, '?', Q.x + Q.w / 2, Q.y + Q.h / 2, small ? 34 : 64, {c: GLOW, w: 700, halo: 0}); return; }
    const z = D.L.h; hidden(g, m, b, .5, {A: [[z * .1, 6]], len: z * .09}); const O = race(g, m, D, 0, u, 1, .5, {at: b}); void O; const S = shown(g, m, D, 0, 1); level(g, D, 0, 'rgba(255,255,255,.75)', D.sx, S.x0 + S.sw); if (u >= 1) verdict(g, m, D, 1, 0);
  };
  const noForce = (g, m, done) => {
    const {small} = m, t = still ? 3 : m.t, F = still ? .5 : key(t, [[0, 0], [.8, 0], [2, .5], [4.4, .5], [5.6, 0], [6.6, 0]]), on = F > .25; if (!done) { const D = bench(m, 1, {k: .5}); shell(g, m, D, {wave: 1, F, t}); hidden(g, m, D.coil, F); pill(g, m, on ? '코일 켬' : '코일 끔', D.coil[0] + (small ? 14 : 26), D.cy, on ? MAGT : '#56627c', {al: 'left'}); shown(g, m, D, F, 1, {was: 1}); return; }
    const D = bench(m, 1), W = split(m, .5), px = small ? 13 : 16; W.forEach((Q, i) => { const E = {...Q, y: Q.y + (small ? 24 : 42), h: Q.h - (small ? 24 : 42)}, DD = {...D, cy: E.y + E.h / 2, sc: E.h * .45 / 20, Y: y => E.y + E.h / 2 - y * E.h * .45 / 20}; pen.text(g, i ? '코일을 켰을 때' : '힘으로 밀었을 때', Q.x + Q.w / 2, Q.y + (small ? 11 : 20), px, {w: 600, c: i ? '#157a4a' : EF}); const S = shown(g, m, DD, i ? F : 0, 1, {Q: E, hill: 1, off: i ? 0 : F * 11}); const y = DD.Y(i ? 0 : F * 11); pen.line(g, [[S.cx + S.cw * .72, y], [S.cx + S.cw * 1.02, y]], '#fff', small ? 2 : 3); if (F > .48) pill(g, m, i ? '언덕은 제자리' : '언덕째 밀려요', E.x + E.w / 2, E.y + E.h - (small ? 18 : 34), i ? '#157a4a' : EF, {px: 15}); });
  };

  const fringe = {
    k: '전자 무늬', nick: '전자 무늬',
    s: {F: 0, d: 1}, b: {F: 0, d: 1}, act: 'F', cols: '1fr 1.1fr 1.1fr',
    n: {
      F: {i: 1, at: [0, 0], n: '숨긴 코일의 선속 Φ', u: 'h/e', d: 2, min: -2, max: 2, step: .05, c: MAGT},
      d: {i: 1, at: [0, 1], n: '두 틈 사이 d', u: 'μm', d: 1, min: .5, max: 2, step: .1, x0: 0, c: '#4a5a78'},
      ph: {at: [1, 0], n: '두 길의 위상차', u: '°', c: PHC, f: PHS, lo: () => -720, hi: () => 720, e: s => `360° × ${tint(MAGT, num(s.F, 2))}`},
      lam: {at: [1, 1], n: '줄 사이 간격', u: 'μm', d: 1, c: LAMC, f: LAMD, lo: () => 0, hi: () => 10.5, e: s => `5 pm × 1 m ÷ ${tint('#4a5a78', num(s.d, 1) + ' μm')}`},
      sh: {at: [2, .5], n: '무늬가 밀린 거리', u: 'μm', d: 2, c: SHC, f: SHF, lo: () => -20, hi: () => 20, e: s => `${tint(PHC, num(PHS(s)) + '°')} ÷ 360° × ${tint(LAMC, num(LAMD(s), 1) + ' μm')}`},
    },
    l: [['F', 'ph', 'eΦ/ħ'], ['d', 'lam', '좁을수록 넓어요'], ['ph', 'sh', '한 바퀴에 한 칸'], ['lam', 'sh']],
    enter(m) { m.mem.own = 0; },
    tick(m, e) { if (!still) m.mem.fl = (m.mem.fl || 0) + e; },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '숨긴 코일을 켜면<br>전자의 무늬는 어떻게 될까요?', p: '전자를 하나씩 두 틈으로 보내면 화면에 줄무늬가 쌓여요. 두 길 사이에 아주 가는 코일을 숨겼어요. 전자는 코일에 들어가지 못하고, 코일 바깥의 자기장은 0이에요.',
        s: {F: 0, d: 1}, show: [], fix: 1, ui: {guess: 1}, ask: ['그대로다', '옆으로 밀린다', '줄무늬가 사라진다'],
        a: {h: '코일을 켜면<br>무늬가 옆으로 밀려요', show: [], ui: {guess: 2}, p: ['자기장이 0인 곳만 지났으니 그럴 것 같지만, 코일을 켤 때마다 줄무늬가 옆으로 밀려요.', '맞아요. 자기장이 0인 곳만 지났는데도 줄무늬가 옆으로 밀려요. 전자가 무엇을 느꼈을까요?', '줄무늬는 또렷하게 남아 있어요. 자리만 옆으로 밀려요.']},
        go: '무엇을 느꼈을까요?',
      },
      {
        k: '두 길', h: '두 길의 바늘이<br>같은 쪽이면 밝아요', p: '전자의 물결은 두 틈을 모두 지나요. 시곗바늘은 물결이 얼마나 나아갔는지 보여 주는 <b>위상</b>이에요. 화면에서 두 바늘이 같은 쪽을 보면 밝고, 반대쪽을 보면 어두워요.',
        s: {F: 0, d: 1}, show: ['lam'], lit: ['lam'], fix: 1, ui: {paths: 1},
      },
      {
        k: '위상', h: 'A가 두 바늘을<br>서로 반대로 돌려요', p: '코일 둘레의 A를 한 길은 거슬러 가고 한 길은 따라가요. 그래서 바늘이 하나는 더 돌고 하나는 덜 돌아요. 둘의 차이는 <b>eΦ/ħ</b>예요. 가장 밝던 한가운데가 어두워졌어요.',
        s: {F: .5, d: 1}, b: {F: 0, d: 1}, show: ['ph', 'lam'], lit: ['F', 'ph'], fix: 1, ui: {twist: 1},
      },
      {
        k: '선속', h: 'Φ가 h/e만큼 커지면<br>꼭 한 칸 밀려요', p: '한 칸을 다 밀리면 처음과 똑같아 보여요. 전체 언덕은 제자리에 있고 그 안의 줄만 움직여요. h/e는 4.1 × 10⁻¹⁵ Wb로 아주 작은 선속이에요.',
        s: {F: 1, d: 1}, b: {F: 0, d: 1}, show: ['ph', 'lam', 'sh'], lit: ['F', 'ph', 'sh'], fix: 1, ui: {ramp: 1},
      },
      {
        k: '실험', h: '1986년에<br>실제로 확인했어요', p: '도노무라 연구진은 지름 6 μm인 자석 도넛을 초전도체로 감싸 자기장이 새지 못하게 했어요. 그래도 구멍을 지난 전자의 무늬는 바깥과 반 칸 어긋났어요. 그림은 간단히 그렸어요.',
        s: {F: .5, d: 1}, b: {F: 0, d: 1}, show: ['ph', 'lam', 'sh'], lit: ['ph'], fix: 1, ui: {tono: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const f = abs(s.F - round(s.F)); return abs(s.F) < .01 ? '코일이 꺼져 있어<br>한가운데가 가장 밝아요' : f < .01 ? `${num(abs(s.F))}칸을 꼭 밀려서<br>처음과 똑같아 보여요` : abs(f - .5) < .01 ? '밝은 줄과 어두운 줄이<br>맞바뀌었어요' : `무늬가 ${num(abs(SHF(s)), 2)} μm<br>${s.F > 0 ? '위' : '아래'}로 밀렸어요`; }, p: '선속과 두 틈 사이를 바꿔 보세요. 선속을 거꾸로 하면 반대쪽으로 밀려요. 그림의 가로세로 비율은 실제와 달라요. <b>위상차 = eΦ/ħ = 2πΦ ÷ (h/e)</b>',
        s: {F: .3, d: 1}, b: {F: 0, d: 1}, act: 'F', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '밝은 줄과 어두운 줄을<br>맞바꿔 보세요', p: '지금은 코일이 꺼져 있어 한가운데가 밝아요. 선속을 정하고 전자를 보내 보세요.',
            s: {F: 0, d: 1}, b: {F: 0, d: 1}, act: 'F', show: ['lam'], lit: ['F', 'ph'], fix: ['d'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '전자 보내기', throw: () => 2.6,
            ok: ({s}) => abs(abs(s.F) % 1 - .5) < .01, yes: '맞았어요. 반 칸 밀렸어요', yp: '위상차가 180°면 밝던 자리가 어두워져요. 그래서 ±0.5 h/e나 ±1.5 h/e면 돼요. 초전도 고리에 갇히는 선속은 h/2e씩이라 늘 이 자리이거나 제자리예요.',
            no: ({s}) => (abs(s.F - round(s.F)) < .01 ? '처음과 똑같은 무늬예요. 한 칸의 절반만 밀어야 해요.' : `${num(abs(s.F), 2)}칸 밀렸어요. 반 칸을 밀어야 해요.`),
          },
          {
            h: '무늬가 ¼칸 밀렸어요<br>숨은 선속은 얼마일까요?', p: '줄 하나의 간격을 한 칸으로 보아요. h = 6.6 × 10⁻³⁴ J·s, e = 1.6 × 10⁻¹⁹ C이에요.',
            s: {F: .25, d: 1}, b: {F: 0, d: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {quarter: 1}, after: {quarter: 2}, then: m => { m.t = 0; }, ask: ['1.0 × 10⁻¹⁵ Wb', '4.1 × 10⁻¹⁵ Wb', '1.7 × 10⁻¹⁴ Wb'], ok: 0,
            yes: '맞았어요. 1.0 × 10⁻¹⁵ Wb예요', yp: '한 칸에 h/e = 4.1 × 10⁻¹⁵ Wb이니 그 4분의 1이에요. 줄 간격이 얼마인지는 몰라도 돼요.',
            why: ['', '꼭 한 칸 밀렸을 때의 선속이에요. 4분의 1칸이면요?', '4로 나누어야 할 것을 곱했어요.'],
          },
          {
            h: '켠 코일을 두 길의<br>바깥으로 옮기면요?', p: '코일을 두 길 사이에서 꺼내 위쪽으로 옮겼어요. 전자가 지나는 길에는 여전히 A가 있어요.',
            s: {F: 0, d: 1}, b: {F: 0, d: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {out: 1}, after: {out: 2}, then: m => { m.t = 0; }, ask: ['반대쪽으로 밀린다', '두 배로 밀린다', '밀리지 않는다'], ok: 2,
            yes: '맞았어요. 밀리지 않아요', yp: '두 바늘이 똑같이 더 돌아서 차이가 0이에요. 두 길이 둘러싼 선속이 0이기 때문이지요. 무늬를 미는 것은 두 길이 둘러싼 선속이에요.',
            why: ['두 길이 모두 코일의 같은 쪽을 지나가요. 두 바늘의 차이는 얼마일까요?', '코일에 가까운 길이 있어도 두 길이 둘러싼 선속은 얼마일까요?', ''],
          },
          {
            h: '무늬가 밀린 까닭은<br>무엇일까요?', p: '코일을 켰다 껐다 하며 화면을 살펴보세요. 줄무늬 전체가 이루는 언덕도 함께 보세요.',
            s: {F: 0, d: 1}, b: {F: 0, d: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {why: 1}, after: {why: 2}, then: m => { m.t = 0; }, ask: ['힘을 받아 휘었다', '위상만 달라졌다', '전자가 느려졌다'], ok: 1,
            yes: '맞았어요. 위상만 달라졌어요', yp: '힘을 받았다면 언덕째 옆으로 밀려요. 실제로는 언덕은 제자리이고 그 안의 줄만 움직여요. 지나는 자리의 자기장이 0이라 힘도 0이에요.',
            why: ['힘으로 휘었다면 언덕 전체가 옆으로 가야 해요. 언덕은 어디에 있나요?', '', '느려졌다면 줄 간격이 달라져요. 간격이 바뀌었나요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      back(g, w, h);
      if (ui.guess) guess(g, m, ui.guess > 1);
      else if (ui.paths) paths(g, m);
      else if (ui.twist) twist(g, m);
      else if (ui.ramp) ramp(g, m);
      else if (ui.tono) tono(g, m);
      else if (ui.quarter) quarter(g, m, ui.quarter > 1);
      else if (ui.out) outside(g, m, ui.out > 1);
      else if (ui.why) noForce(g, m, ui.why > 1);
      else {
        const D = bench(m, s.d), go = !ui.wait, t = m.t; shell(g, m, D, {wave: ui.tune && !go && m.mem.own ? 0 : 1, F: s.F, t}); hidden(g, m, D.coil, s.F, ui.tune && go ? {} : {A: [[D.L.h * .09, 6]], len: D.L.h * .07});
        if (ui.tune && !go && !m.mem.own) { const n = still ? 620 : floor(clamp(t % 8 / 6, 0, 1) * 620) + 1; shown(g, m, D, 0, 1, {hits: dots(1, 0), n, curve: 0}); pill(g, m, '코일 끔', D.coil[0] + (small ? 14 : 26), D.cy, '#56627c', {al: 'left'}); }
        else if (ui.tune && !go) { const Q = D.Q; card(g, Q.x, Q.y, Q.w, Q.h, 12, DARK); pen.text(g, '?', Q.x + Q.w / 2, D.cy, small ? 34 : 64, {c: GLOW, w: 700, halo: 0}); pill(g, m, `Φ = ${trim(s.F, 2)} h/e`, D.coil[0] + (small ? 16 : 28), D.cy, MAGT, {al: 'left'}); }
        else if (ui.tune) { const u = still ? 1 : clamp(t / 2.4, 0, 1); shown(g, m, D, s.F, s.d, {hits: dots(s.d, s.F), n: floor(u * 900), curve: 0}); level(g, D, 0, '#fff', D.Q.x + 6, D.Q.x + D.Q.w - 6); pill(g, m, '한가운데', D.sx - (small ? 6 : 14), D.cy, '#3f4c6b', {al: 'right'}); }
        else { const S = shown(g, m, D, s.F, s.d, {was: 1, hill: 1}); level(g, D, 0, 'rgba(255,255,255,.6)', S.x0, S.x0 + S.sw); }
      }
      veil(g, m, BG);
    },
  };

  Flow.add('X23-03', {parts: [eddy, fringe]});
})();
