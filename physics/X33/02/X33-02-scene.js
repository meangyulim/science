/* X33-02 페르미 에너지: ① 전자의 바다(한 물결에 둘씩, 운동량의 공, 맨 위 전자, 수면만 데워진다) ② 식은 별(축퇴압, 두 압력의 줄다리기, 무거울수록 작다, 약 1.4배의 한계).
   ① 의 그릇은 너비가 그 에너지의 자리 수(√E)에 비례한다. 전자의 빠르기는 아주 느리게, 서로의 비는 식대로 보여 준다.
   ② 의 별은 온도 0, 돌지 않음, 전자 하나에 핵자 둘로 보고 안쪽부터 적분한 값이다. 계산은 X33-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X33_02;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, cbrt, hypot, log10} = Math, TAU = PI * 2;
  const BGA = '229,235,245', BGB = '250,251,254', SHADE = 'rgba(40,55,95,.17)';
  const NC = C.blue, TC = C.red, KC = C.plum, EC = C.orange, ET = C.orangeT, CC = C.green, GREY = '#8b97a2', CU = '#c87941', CUD = '#8a4b22';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const rn = (i, q = 0) => { const z = sin(i * 12.9898 + q * 78.233 + 4.1) * 43758.5453; return z - floor(z); };
  /* 바탕. 넓은 화면에서 글이 놓이는 쪽은 아래 색으로 덮는다 */
  const back = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, `rgb(${BGA})`, `rgb(${BGB})`);
    const x0 = m.A.x0;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${BGB},1)`); s.addColorStop(1, `rgba(${BGB},0)`);
    g.fillStyle = `rgb(${BGB})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리와 좌우로 나누기 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 0 : 14); return {x, y, w: w - (small ? 6 : 26) - x, h: h - (small ? 6 : 24) - y}; };
  const split = (R, m, k) => { const gap = m.small ? 6 : 16, a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const px = m => (m.small ? 13 : 15);
  /* 첨자가 있는 글: 10^{23}, k_{F} */
  const cut = t => t.split(/([\^_]\{[^}]*\})/).filter(Boolean).map(a => (/^[\^_]\{/.test(a) ? {t: a.slice(2, -1), up: a[0] === '^' ? -1 : 1} : {t: a}));
  const richW = (g, t, p, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? p * .7 : p, w), 0);
  const rich = (g, t, x, y, p, o = {}) => {
    const W = richW(g, t, p, o.w || 500), L = cut(t);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    for (const a of L) { const q = a.up ? p * .7 : p; pen.text(g, a.t, X, a.up ? y + p * (a.up < 0 ? -.34 : .28) : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 500); }
    return W;
  };
  const pill = (g, m, t, x, y, c, o = {}) => {
    const p = m.small ? o.ps || 13 : o.px || 16, W = richW(g, t, p) + p * 1.1, h = p * 1.75;
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    X = clamp(X, 5, m.w - W - 5);
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore();
    rich(g, t, X + p * .55, y + .5, p, {al: 'left', w: 600, halo: 0, c});
    return {x: X, w: W, h};
  };
  const note = (g, m, t, x, y, al = 'right', c = C.soft, halo = 4) => rich(g, t, x, y, m.small ? 13 : 14, {al, c, halo, w: 400});
  /* 그래프 판. o: x [처음, 끝], y [처음, 끝], xt·yt 눈금 [[값, 글]], xn·yn 축 이름, xc·yc 색 */
  const axes = (g, m, Q, o) => {
    const {small} = m, p = px(m), l = small ? o.ls ?? 30 : o.l ?? 54, r = small ? 12 : 26, t = o.t ?? (small ? 27 : 50), b = o.b ?? (small ? 36 : 56), [x0, x1] = o.x, [y0, y1] = o.y;
    const X = v => Q.x + l + (Q.w - l - r) * (v - x0) / (x1 - x0), Y = v => Q.y + Q.h - b - (Q.h - t - b) * (v - y0) / (y1 - y0);
    if (!o.bare) card(g, Q.x, Q.y, Q.w, Q.h);
    for (const [v, s] of o.yt || []) { pen.line(g, [[X(x0), Y(v)], [X(x1), Y(v)]], '#ebeaee', 1.2); rich(g, s, X(x0) - (small ? 5 : 9), Y(v), p, {al: 'right', halo: 0, c: C.soft, w: 400}); }
    for (const [v, s] of o.xt || []) { pen.line(g, [[X(v), Y(y0)], [X(v), Y(y0) + 4]], '#98a2ac', 1.4); rich(g, s, X(v), Y(y0) + (small ? 11 : 17), p, {halo: 0, c: C.soft, w: 400}); }
    pen.line(g, [[X(x0), Y(y1)], [X(x0), Y(y0)], [X(x1), Y(y0)]], '#8b97a2', 1.8);
    if (o.yn) rich(g, o.yn, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), p, {al: 'left', halo: 0, w: 600, c: o.yc || C.soft});
    if (o.xn) rich(g, o.xn, Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 15), p, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    const path = (f, a, c, n = 160) => Array.from({length: n + 1}, (_, i) => { const v = a + (c - a) * i / n; return [X(v), Y(f(v))]; });
    return {X, Y, path, x0: X(x0), x1: X(x1), y0: Y(y0), y1: Y(y1)};
  };
  const mark = (g, m, x, y, c, r = 1) => { const q = (m.small ? 5 : 8.5) * r; pen.dot(g, x, y, q, '#fff'); pen.dot(g, x, y, q * .74, c); };
  /* 어두운 판과 별 */
  const sky = (g, x, y, w, h, n = 46, r = 12) => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, '#141a33'); g.restore(); for (let i = 0; i < n; i++) pen.dot(g, x + 6 + rn(i, 1) * (w - 12), y + 6 + rn(i, 2) * (h - 12), .5 + rn(i, 3) * .9, `rgba(255,255,255,${.25 + rn(i, 4) * .4})`); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(.45, `rgba(${c},${a * .4})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const LAND = [[-.35, -.3, .42, .26, .3], [-.18, .3, .2, .36, -.2], [.42, -.12, .26, .42, .25], [.62, .42, .18, .14, 0], [1.35, -.25, .5, .3, .1], [1.5, .38, .2, .2, .4], [-1.3, -.2, .4, .34, .1], [-1.2, .45, .24, .3, .1]];
  /* 지구. q 는 자전한 정도(바퀴) */
  const earth = (g, x, y, r, q = 0) => {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    const s = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); s.addColorStop(0, '#8cc4f2'); s.addColorStop(.6, '#3b82c9'); s.addColorStop(1, '#245a96'); pen.dot(g, x, y, r, s);
    const sh = ((q * 3.2) % 3.2 + 3.2) % 3.2; for (const [a, b, u, v, k] of LAND) for (const d of [-3.2, 0, 3.2]) { const X = a + sh + d; if (abs(X) > 1.6) continue; g.beginPath(); g.ellipse(x + X * r * .95, y + b * r, u * r, v * r, k, 0, 7); g.fillStyle = '#6fa768'; g.fill(); }
    for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x, y + e * r * .98, r * .5, r * .16, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); }
    g.restore();
  };
  /* 왔다 갔다 튕기는 자리: 폭 L 안을 v 로 달린다 */
  const bounce = (x0, v, t, L) => { const u = ((x0 + v * t) % (2 * L) + 2 * L) % (2 * L); return u < L ? u : 2 * L - u; };
  /* 에너지(0 바닥, 1 수면)에 따른 전자의 색: 깊은 곳은 짙은 남색, 수면은 주황 */
  const tone = k => { k = clamp(k, 0, 1); const a = [34, 58, 128], b = [64, 128, 214], c = [224, 104, 20]; const [p, q, u] = k < .8 ? [a, b, k / .8] : [b, c, (k - .8) / .2]; return `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], u))).join()})`; };
  const elec = (g, x, y, r, c) => { pen.dot(g, x, y, r, c); pen.dot(g, x - r * .3, y - r * .32, r * .34, 'rgba(255,255,255,.75)'); };

  /* ══ 1. 전자의 바다 ══ */
  const CUN = 8.5;
  const bar = (g, x, y, w, h, T, top, m) => {
    const {small} = m, r = w * .95, by = y + h - r, ty = y + r * .6, Y = by - r - (by - r - ty) * T / top; pen.box(g, x - w / 2 - 2.5, y, w + 5, h - r, w / 2 + 2, '#c7d0da'); pen.dot(g, x, by, r + 2.5, '#c7d0da'); pen.box(g, x - w / 2, y + 2.5, w, h - r - 4, w / 2, '#fff'); pen.dot(g, x, by, r, '#fff'); pen.dot(g, x, by, r * .84, TC); pen.box(g, x - w * .28, Y, w * .56, by - Y, w * .2, TC);
    void small; return {Y: v => by - r - (by - r - ty) * v / top};
  };
  /* 1-1. 식어 가는 구리 조각 */
  const EL = Array.from({length: 44}, (_, i) => { const u = ((i + .5) / 44) ** (2 / 3), a = TAU * rn(i, 7); return {u, x: rn(i, 1), y: rn(i, 2), c: cos(a), s: sin(a)}; });
  const freeze = (g, m, done) => {
    const {small} = m, R = room(m), tw = small ? 92 : 190, B = {x: R.x + (small ? 2 : 10), y: R.y + (small ? 6 : 14), w: R.w - tw - (small ? 6 : 24), h: R.h - (small ? 30 : 48)}, t = still ? 5.4 : m.t, T = key(t, [[0, 300], [.8, 300], [3.8, 0], [7.2, 0], [8.4, 300]]), nx = small ? 6 : 7, ny = 4, sx = B.w / nx, sy = B.h / ny, r = min(sx, sy) * .2, A = min(sx, sy) * .17 * sqrt(T / 300);
    card(g, B.x, B.y, B.w, B.h, small ? 14 : 24, '#f8e6d6'); g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 14 : 24); g.clip();
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const k = i * 7 + j, x = B.x + sx * (i + .5) + A * sin(t * 9 + k * 2.4), y = B.y + sy * (j + .5) + A * sin(t * 8.1 + k * 1.7 + 1); pen.ball(g, x, y, r, CU); pen.text(g, '+', x, y + .5, r * 1.25, {halo: 0, c: '#fff', w: 700}); }
    const q = small ? 3.4 : 6, v = small ? 90 : 190; if (done) for (const e of EL) { const X = bounce(e.x * (B.w - 2 * q), e.c * v * sqrt(e.u), t, B.w - 2 * q) + B.x + q, Y = bounce(e.y * (B.h - 2 * q), e.s * v * sqrt(e.u), t, B.h - 2 * q) + B.y + q; elec(g, X, Y, q, tone(e.u)); }
    g.restore(); if (!done) pill(g, m, '전자는 지금 어떨까요?', B.x + B.w / 2, B.y + B.h / 2, NC, {px: 20, ps: 14}); else note(g, m, small ? '아주 느리게 보여 줘요' : '전자의 빠르기는 아주 느리게 보여 줘요', B.x + B.w - 2, B.y + B.h + (small ? 13 : 20));
    const x = R.x + R.w - tw / 2, D = bar(g, x - (small ? 20 : 42), R.y + (small ? 10 : 30), small ? 11 : 20, R.h - (small ? 20 : 66), T, 320, m); for (const v of [0, 100, 200, 300]) { const y = D.Y(v); pen.line(g, [[x - (small ? 11 : 26), y], [x - (small ? 6 : 18), y]], GREY, 1.6); pen.text(g, v ? `${v}` : '0 K', x + (small ? -2 : -10), y, px(m), {al: 'left', halo: 0, c: v ? C.soft : NC, w: v ? 400 : 700}); }
  };
  /* 1-2. 양쪽이 막힌 금속: 꼭 맞는 물결마다 둘씩 */
  const two = (g, m) => {
    const {small} = m, R = room(m), lv = 5, P = .62, N = lv * 2, t = still ? 6.9 : m.t % 9.4, out = 1 - ease((t - 8.8) / .5), ww = min(R.w * (small ? .5 : .46), 420), cx = R.x + R.w * (small ? .47 : .46), x0 = cx - ww / 2, x1 = cx + ww / 2, base = R.y + R.h - (small ? 20 : 44), H = (base - R.y - (small ? 36 : 56)) / 25, Y = k => base - H * k * k - (small ? 2 : 4), er = small ? 6 : 11, am = small ? 4.5 : 9;
    const wall = small ? 9 : 18; for (const x of [x0 - wall, x1]) pen.box(g, x, R.y + (small ? 4 : 10), wall, base - R.y + (small ? 2 : 4), 3, CU); pen.box(g, x0 - wall, base, ww + 2 * wall, small ? 6 : 12, 3, CUD);
    const land = floor((t - .3) / P) + 1, n = clamp(t < .3 ? 0 : land - 1 + (t - .3 >= P * (land - 1) + P * .8 ? 1 : 0), 0, N);
    for (let k = 1; k <= lv; k++) { const y = Y(k), on = n >= 2 * k - 1 ? out : 0, W = Array.from({length: 61}, (_, i) => [mix(x0, x1, i / 60), y - am * sin(PI * k * i / 60)]); pen.line(g, [[x0, y], [x1, y]], '#c5cedb', 1.3, [5, 5]); pen.line(g, W, '#b9c6da', small ? 1.6 : 2.4); faint(g, on, () => pen.line(g, W, tone((k * k) / 25), small ? 2.2 : 3.8)); pen.text(g, `${k}`, x0 - wall - (small ? 8 : 18), y, px(m), {al: 'right', halo: 0, c: C.soft, w: 600}); pen.text(g, small ? `${k * k}` : `${k * k}배`, x1 + wall + (small ? 8 : 18), y, px(m), {al: 'left', halo: 0, c: ET, w: 600}); }
    for (let i = 0; i < N; i++) { const s = t - .3 - P * i; if (s < 0) break; const k = floor(i / 2) + 1, e = i % 2 ? 1 : -1, yy = Y(k), u = clamp(s / (P * .8), 0, 1), y = mix(R.y + (small ? 6 : 14), yy, u * u), x = cx + e * (small ? 13 : 26), c = tone((k * k) / 25); faint(g, out, () => { const a = er * 1.75 * e; pen.arrow(g, x, y + a, x, y - a, '#2b3a55', small ? 1.8 : 3); elec(g, x, y, er, c); }); }
    const ty = R.y + (small ? 8 : 18); pen.text(g, small ? '마루' : '마루의 수', x0 - wall - (small ? 6 : 14), ty, px(m), {al: 'right', c: C.soft, w: 600}); pen.text(g, '에너지', x1 + wall + (small ? 6 : 14), ty, px(m), {al: 'left', c: ET, w: 600});
  };
  /* 1-3. 운동량의 공. N 은 채운 자리 수, k 는 점 사이 간격(px) */
  const GRID = M.grid(5.25), size = N => cbrt(3 * N / (4 * PI));
  const sphere = (g, m, cx, cy, k, N, top, o = {}) => {
    const az = still ? .5 : .5 + m.t * .22, ca = cos(az), sa = sin(az), ce = cos(.36), se = sin(.36), R = size(N) * k, d = k * (o.dot || .2), L = [];
    const s = g.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, max(1, R)); s.addColorStop(0, 'rgba(120,170,240,.2)'); s.addColorStop(1, 'rgba(60,110,200,.17)'); pen.dot(g, cx, cy, R, s);
    const edge = size(N) ** 2; for (let i = 0; i < top; i++) { const [a, b, c, q] = GRID[i], x = a * ca + c * sa, z = c * ca - a * sa; L.push([cx + k * x, cy - k * (b * ce - z * se), z * ce + b * se, i < N, q / edge]); } L.sort((p, q) => p[2] - q[2]);
    const w = size(top); for (const [x, y, z, on, q] of L) { const u = .72 + .28 * (z / w + 1) / 2; if (on) pen.dot(g, x, y, d * u, tone(q * .98)); else pen.dot(g, x, y, d * .42, 'rgba(120,135,160,.4)'); }
    ring(g, cx, cy, R, KC, m.small ? 1.8 : 3); return R;
  };
  const N0 = 57, N1 = 461;
  const ballUp = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, small ? .5 : .5), t = still ? 6 : m.t, N = round(key(t, [[0, N0], [1.4, N0], [4.8, N1], [8, N1], [9, N0]])), cx = L.x + L.w / 2, cy = L.y + L.h * (small ? .46 : .47), k = min(L.w * .46, L.h * (small ? .4 : .41)) / 4.95, R = sphere(g, m, cx, cy, k, N, N1, {dot: .22}), f = size(N) / size(N1);
    pen.line(g, [[cx, cy], [cx + R, cy]], '#fff', small ? 4 : 7); pen.line(g, [[cx, cy], [cx + R, cy]], KC, small ? 2 : 3.4); pill(g, m, `전자 ${N * 2}개`, cx, L.y + L.h - (small ? 10 : 16), NC);
    const E = M.EF(CUN), K = M.kF(CUN), ax = axes(g, m, Q, {x: [0, 16], y: [0, 9], xt: small ? [[0, '0'], [7, '7'], [14, '14']] : [[0, '0'], [4, '4'], [8, '8'], [12, '12']], yt: [[2, '2'], [4, '4'], [6, '6'], [8, '8']], ls: 24, l: 40, yn: small ? '에너지 (eV)' : '맨 위 에너지 (eV)', yc: ET, xn: small ? '반지름' : '공의 반지름 (nm^{−1})', xc: KC}), e = v => E * (v / K) ** 2;
    pen.line(g, ax.path(e, 0, 15.3), 'rgba(217,100,12,.25)', small ? 2.2 : 3.6); pen.line(g, ax.path(e, 0, K * f), EC, small ? 2.6 : 4.4); const x = ax.X(K * f), y = ax.Y(E * f * f); pen.line(g, [[x, ax.y0], [x, y], [ax.x0, y]], '#9aa6b1', 1.4, [4, 4]); mark(g, m, x, y, EC);
    if (N === N1) { pill(g, m, '반지름 2배', ax.x0 + (small ? 6 : 18), ax.Y(5.7), KC, {al: 'left'}); pill(g, m, '에너지 4배', ax.x0 + (small ? 6 : 18), ax.Y(4.1), ET, {al: 'left'}); }
  };
  /* 그릇: 너비는 √E. 물 높이 E_F(n), 온도만큼 번진 수면 */
  const cup = (g, m, B, o) => {
    const {small} = m, {top, n, T = 0} = o, y0 = B.y + B.h, W = o.half || B.w / 2, cx = B.x + B.w / 2, Y = e => y0 - B.h * e / top, hw = e => (o.flat ? W : W * sqrt(max(0, e) / top)), EF = o.E ?? M.EF(n), dy = small ? 1 : 1.5;
    const side = s => (o.flat ? [[cx + s * W, B.y], [cx + s * W, y0]] : Array.from({length: 41}, (_, i) => { const u = 1 - i / 40; return [cx + s * W * u, y0 - B.h * u * u]; })), rim = [...side(-1), ...side(1).reverse()], G = g.createLinearGradient(0, y0, 0, B.y), N = T ? 90 : 10, ink = (k, a) => tone(k).replace('rgb', 'rgba').replace(')', `,${a})`); void dy;
    for (let i = 0; i <= N; i++) { const e = (T ? top : min(EF, top)) * i / N, k = min(1, e / EF); G.addColorStop(clamp(e / top, 0, 1), ink(k, (.2 + .38 * k) * (T ? M.fill(e, n, T) : 1))); } if (!T && EF < top) { G.addColorStop(EF / top, ink(1, 0)); G.addColorStop(1, ink(1, 0)); }
    pen.area(g, rim, G);
    pen.line(g, rim, '#7f8ea3', small ? 2.4 : 4); return {Y, hw, cx, EF};
  };
  const swim = (g, m, K, n, r, o = {}) => { const t = still ? 2 : m.t, sp = o.v || (m.small ? 40 : 90); for (let i = 0; i < n; i++) { const u = ((i + .5) / n) ** (2 / 3), E = u * K.EF, w = K.hw(E) - r * 1.3; if (w < 1) continue; elec(g, K.cx - w + bounce(rn(i, 5) * 2 * w, sp * sqrt(u) * (i % 2 ? 1 : -1), t, 2 * w), K.Y(E) - (o.up ?? 0), r, tone(u)); } };
  const scale = (g, m, K, B, L) => { for (const v of L) { const y = K.Y(v); pen.line(g, [[B.x - 4, y], [B.x + 3, y]], GREY, 1.5); pen.text(g, `${v}`, B.x - (m.small ? 6 : 9), y, px(m), {al: 'right', halo: 0, c: C.soft}); } };
  /* 1-4. 맨 위 전자 */
  const topmost = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, small ? .5 : .52), t = still ? 2 : m.t; card(g, L.x, L.y, L.w, L.h, 12, '#fdf5ee'); card(g, Q.x, Q.y, Q.w, Q.h); const hb = small ? 24 : 46, B = {x: L.x + (small ? 6 : 14), y: L.y + hb, w: L.w - (small ? 12 : 28), h: L.h - hb - (small ? 24 : 42)}, r = small ? 4 : 7, v = small ? 74 : 165;
    pen.box(g, B.x, B.y, B.w, B.h, small ? 8 : 14, '#f8e0cc'); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 8 : 14); g.strokeStyle = CU; g.lineWidth = small ? 3 : 5; g.stroke(); pen.text(g, '구리 속의 전자', L.x + (small ? 8 : 16), L.y + (small ? 13 : 24), px(m), {al: 'left', halo: 0, w: 600, c: CUD}); note(g, m, '아주 느리게', L.x + L.w - (small ? 8 : 16), L.y + L.h - (small ? 12 : 21));
    const pad = r * 1.6, at = (e, t) => [B.x + pad + bounce(e.x * (B.w - 2 * pad), e.c * v * sqrt(e.u), t, B.w - 2 * pad), B.y + pad + bounce(e.y * (B.h - 2 * pad), e.s * v * sqrt(e.u), t, B.h - 2 * pad)];
    for (let i = 1; i < 44; i += 2) { const p = at(EL[i], t); if (i < 43) elec(g, p[0], p[1], r, tone(EL[i].u * .98)); } const e = {u: 1, x: .1, y: .3, c: .83, s: .56}; for (let i = 10; i; i--) { const p = at(e, t - i * .035); pen.dot(g, p[0], p[1], r * (1.25 - i * .07), 'rgba(224,104,20,.13)'); } const p = at(e, t); elec(g, p[0], p[1], r * 1.45, EC);
    const yb = Q.y + Q.h - (small ? 12 : 26), B2 = {x: Q.x + (small ? 36 : 74), y: Q.y + (small ? 34 : 62), w: Q.w - (small ? 46 : 100), h: yb - Q.y - (small ? 34 : 62)}, K = cup(g, m, B2, {top: 9, n: CUN}); swim(g, m, K, small ? 15 : 24, small ? 3.4 : 6); scale(g, m, K, B2, [0, 3, 6]); pen.text(g, '에너지 (eV)', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), px(m), {al: 'left', halo: 0, w: 600, c: ET});
    const y = K.Y(K.EF), w = K.hw(K.EF) - (small ? 6 : 10); pen.line(g, [[K.cx - w, y], [K.cx + w, y]], EC, small ? 2.4 : 4); const xe = K.cx - w + bounce(0, small ? 46 : 105, t, 2 * w); elec(g, xe, y, small ? 5 : 9, EC); pill(g, m, small ? '7.0 eV' : '맨 위 7.0 eV', K.cx, y - (small ? 17 : 30), ET, {px: 18});
  };
  /* 1-5. 데우기: 왼쪽 그릇, 오른쪽은 수면 둘레를 크게 본 자리들 */
  const heat = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, small ? .36 : .36), t = still ? 5 : m.t, T = key(t, [[0, 0], [.9, 0], [3.4, 1000], [8.4, 1000], [9.4, 0]]); card(g, L.x, L.y, L.w, L.h); card(g, Q.x, Q.y, Q.w, Q.h); const B = {x: L.x + (small ? 8 : 24), y: L.y + (small ? 30 : 56), w: L.w - (small ? 16 : 48), h: L.h - (small ? 62 : 120)}, K = cup(g, m, B, {top: 9, n: CUN, T: max(1, T)}); swim(g, m, K, small ? 10 : 18, small ? 3 : 5.5); pill(g, m, `${num(T)} K`, L.x + L.w / 2, L.y + (small ? 15 : 28), TC, {px: 18}); pen.text(g, small ? '구리' : '구리의 전자', L.x + L.w / 2, L.y + L.h - (small ? 14 : 28), px(m), {halo: 0, c: C.soft, w: 600});
    const rows = 11, half = .5, cols = small ? 9 : 12, X0 = Q.x + (small ? 12 : 30), XW = Q.w - (small ? 24 : 60), yt = Q.y + (small ? 26 : 50), yb = Q.y + Q.h - (small ? 8 : 20), step = (yb - yt) / rows, r = min(step * .36, XW / cols * .36), Y = j => yb - step * (j + .5), ys = yb - step * 6, yc = K.Y(K.EF);
    pen.text(g, small ? '수면을 크게 보면' : '수면 둘레를 크게 본 자리', Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 25), px(m), {al: 'left', halo: 0, w: 600, c: ET}); const ex = K.cx + K.hw(K.EF); pen.area(g, [[ex + 2, yc - 3], [Q.x + 2, yt], [Q.x + 2, yb], [ex + 2, yc + 3]], 'rgba(217,100,12,.09)');
    for (let j = 0; j < rows; j++) for (let c = 0; c < cols; c++) { ring(g, X0 + XW * (c + .5) / cols, Y(j), r, '#cdd6e0', small ? 1 : 1.5); } pen.line(g, [[X0 - 4, ys], [X0 + XW + 4, ys]], EC, small ? 1.6 : 2.4, [6, 5]);
    const kt = M.kT(max(1, T)), w = half / 5.5; for (let j = 0; j < 6; j++) for (let c = 0; c < cols; c++) { const d = 6 - j, E = (d - .5) * w, f = 1 / (Math.exp(min(60, E / kt)) + 1), x = X0 + XW * (c + .5) / cols, id = j * 20 + c, q = (t / (3.6 + 1.6 * rn(id, 3)) + rn(id, 4)) % 1; let u = 0; if (f > .05 && d < 5) { const e = min(.1, f / 2); u = q < f ? ease(min(q, f - q) / e) : 0; } const a = Y(j), b = Y(5 + d); let y = mix(a, b, u); if (!u && T > 200) { const z = (t * .5 + rn(id, 6) * 5) % 5; if (z < .5) y -= step * .22 * sin(PI * z / .5); } elec(g, x, y, r * .84, u > .02 ? EC : tone(.3 + .09 * j)); }
  };
  /* 1-6. 바꿔 보기 */
  const METAL = [[1, '세슘'], [2.5, '나트륨'], [6, '은'], [8.5, '구리'], [18, '알루미늄']], metal = n => (METAL.find(q => abs(q[0] - n) < .26) || [0, ''])[1];
  const fpane = m => { const {small} = m, [L, Q] = split(room(m), m, small ? .44 : .46), B = {x: Q.x + (small ? 36 : 74), y: Q.y + (small ? 26 : 50), w: Q.w - (small ? 48 : 110), h: Q.h - (small ? 36 : 74)}; return {L, Q, B, top: 14}; };
  const grip = m => { const {B, top} = fpane(m), e = M.EF(m.s.n); return {id: 'n', x: B.x + B.w / 2 + B.w / 2 * sqrt(e / top), y: B.y + B.h * (1 - e / top), r: m.small ? 28 : 38}; };
  const free = (g, m) => {
    const {s, small} = m, {L, Q, B, top} = fpane(m), N = clamp(round(s.n * 30), 1, GRID.length); sphere(g, m, L.x + L.w / 2, L.y + L.h * .47, min(L.w, L.h * .9) / 2 / 5.35, N, N, {dot: .22}); pill(g, m, metal(s.n) ? `${metal(s.n)}만큼 빽빽해요` : `반지름 ${num(M.kF(s.n), 1)} nm^{−1}`, L.x + L.w / 2, L.y + L.h - (small ? 10 : 16), metal(s.n) ? NC : KC);
    card(g, Q.x, Q.y, Q.w, Q.h); const K = cup(g, m, B, {top, n: s.n, T: max(1, s.T)}); swim(g, m, K, small ? 14 : 24, small ? 3.2 : 6); scale(g, m, K, B, [0, 5, 10]); pen.text(g, '에너지 (eV)', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), px(m), {al: 'left', halo: 0, w: 600, c: ET}); pen.text(g, `${num(s.T)} K`, Q.x + Q.w - (small ? 8 : 16), Q.y + (small ? 13 : 24), px(m), {al: 'right', halo: 0, w: 600, c: TC}); const k = grip(m); pen.knob(g, k.x, k.y, EC, 'y', m.hot === 'n' || m.hold === 'n', small ? 10 : 13);
  };
  /* 1-7. 문제 */
  const pour = (g, m) => {
    const {s, ui, small} = m, R = room(m), go = !ui.wait, u = go ? (still ? 1 : ease(m.t / 1.6)) : 0, B = {x: R.x + R.w * .5 - R.h * .48, y: R.y + R.h * .24, w: R.h * .96, h: R.h * .72}, top = 14, e0 = M.EF(2), E = mix(e0, M.EF(s.n), u), K = cup(g, m, B, {top, n: 2, E}), yy = K.Y(4 * e0), w = K.hw(4 * e0); swim(g, m, K, 12, small ? 3.4 : 6);
    pen.line(g, [[K.cx - w - 4, yy], [K.cx + w + 4, yy]], EC, small ? 2 : 3, [7, 5]); pill(g, m, '4배 높이', K.cx + w + (small ? 10 : 20), yy, ET, {al: 'left'}); const ys = K.Y(e0), ws = K.hw(e0); pen.line(g, [[K.cx - ws, ys], [K.cx + ws, ys]], NC, small ? 1.6 : 2.4, [4, 4]); pill(g, m, '밀도 2일 때', K.cx - w - (small ? 10 : 20), ys, NC, {al: 'right'});
    const n = round(s.n * 2), c = 10, d = small ? 10 : 20, x0 = K.cx - d * (min(n, c) - 1) / 2; for (let i = 0; i < n; i++) { const a = [K.cx + d * (i % c - 4.5), R.y + (small ? 8 : 16) + d * .8 * floor(i / c)], k = clamp(u * 1.8 - .8 * i / n, 0, 1); if (k < 1) elec(g, mix(a[0], K.cx + (a[0] - K.cx) * .35, k), mix(a[1], K.Y(E), k * k), small ? 3.6 : 6.4, '#4080d6'); } void x0;
  };
  const balance = (g, m, done) => {
    const {small} = m, R = room(m), E = M.EF(CUN), t = still ? 7 : m.t; if (!done) { const B = {x: R.x + R.w * .5 - R.h * .5, y: R.y + (small ? 24 : 44), w: R.h, h: R.h - (small ? 30 : 66)}, K = cup(g, m, B, {top: 8.2, n: CUN}); swim(g, m, K, 26, small ? 3.6 : 7); const y = K.Y(E), w = K.hw(E); pen.line(g, [[K.cx - w, y], [K.cx + w, y]], EC, small ? 2.4 : 4); pill(g, m, '맨 위 7.0 eV', K.cx, y - (small ? 15 : 26), ET, {px: 17}); pill(g, m, '평균은?', K.cx + w * 1.05 + (small ? 4 : 10), R.y + R.h * .62, NC, {al: 'left', px: 17}); return; }
    const W = R.w * (small ? .84 : .8), x0 = R.x + (R.w - W) / 2, H = R.h * .52, yc = R.y + R.h * .76 - H * .96, f = key(min(t, 7.9), [[0, 3.5], [1.2, 3.5], [2.6, 5.2], [3.6, 5.2], [5, 4.2], [8, 4.2]]), X = e => W * e / E, a = clamp((4.2 - f) * .11, -.16, .16), px0 = x0 + X(f), n = 14; g.save(); g.translate(px0, yc + H * .96); g.rotate(a); g.translate(-X(f), 0);
    for (let i = 0; i < n; i++) { const k = (i + .5) / n, c = round(sqrt(k) * 12), d = H * .9 / 12; pen.box(g, W * i / n + 1.5, -d * c, W / n - 3, d * c, 2, tone(k * .999).replace('rgb', 'rgba').replace(')', ',.22)')); for (let j = 0; j < c; j++) elec(g, W * k, -d * (j + .5), min(d, W / n) * .4, tone(k)); } pen.line(g, [[-4, 2], [W + 4, 2]], '#5b6879', small ? 3 : 5); for (const v of [0, 7]) pen.text(g, v ? '7 eV' : '0', v ? W - (small ? 14 : 26) : small ? 6 : 12, small ? 13 : 20, px(m), {halo: 0, c: C.soft, w: 600}); g.restore();
    const fy = yc + H * .96 + (small ? 2 : 4), q = small ? 13 : 24; pen.area(g, [[px0, fy], [px0 - q * .7, fy + q * 1.2], [px0 + q * .7, fy + q * 1.2]], EC); pill(g, m, `${num(f, 1)} eV`, px0, fy + q * 1.2 + (small ? 13 : 24), ET, {px: 19}); note(g, m, '기둥의 높이가 전자의 수예요', R.x + (small ? 4 : 10), R.y + (small ? 12 : 16), 'left');
  };
  const film = (g, m, done) => {
    const {small} = m, t = still ? 6 : m.t; if (!done) { const R = room(m), cx = R.x + R.w / 2, cy = R.y + R.h * .5, a = min(R.w * .35, R.h * .9), P = (u, v, z = 0) => [cx + a * (u + .35 * v), cy + a * (.34 * v) - z]; for (const [z, c] of [[-(small ? 7 : 14), '#b98a5e'], [0, '#f2d2b4']]) pen.area(g, [P(-1, -1, z), P(1, -1, z), P(1, 1, z), P(-1, 1, z)], c); pen.line(g, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), P(-1, -1)], CU, small ? 1.6 : 2.6); for (let i = 0; i < 26; i++) { const e = EL[i + 8], v = .5 * sqrt(e.u), p = P(bounce(e.x * 1.9, e.c * v, t, 1.9) - .95, bounce(e.y * 1.9, e.s * v * 1.4, t, 1.9) - .95, small ? 3 : 6); elec(g, p[0], p[1], small ? 4 : 7, NC); } pill(g, m, '얇은 막 속의 전자', cx, R.y + (small ? 16 : 30), CUD, {px: 17}); return; }
    const [L, Q] = split(room(m), m, .5), n = key(t, [[0, 1], [1.2, 1], [4, 2], [7.4, 2], [8.4, 1]]), k = min(L.w, L.h * .9) / 2 / 6.2, cx = L.x + L.w / 2, cy = L.y + L.h * .46, rr = sqrt(18 * n); for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const d = a * a + b * b; if (d > 37) continue; pen.dot(g, cx + a * k, cy + b * k, d <= rr * rr ? k * .24 : k * .1, d <= rr * rr ? tone(d / rr / rr * .98) : 'rgba(120,135,160,.45)'); } ring(g, cx, cy, rr * k, KC, small ? 1.8 : 3); pill(g, m, `넓이 ${num(n, 1)}배`, cx, L.y + L.h - (small ? 10 : 16), NC);
    card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '너비가 고른 그릇', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), px(m), {halo: 0, w: 600, c: C.soft}); const B = {x: Q.x + Q.w * .2, y: Q.y + (small ? 30 : 60), w: Q.w * .6, h: Q.h - (small ? 42 : 90)}, K = cup(g, m, B, {top: 2.6, E: n, flat: 1}); pen.line(g, [[B.x, K.Y(n)], [B.x + B.w, K.Y(n)]], EC, small ? 2.4 : 4); pill(g, m, `E_{F} ${num(n, 1)}배`, K.cx, K.Y(n) + (small ? 18 : 32), ET, {px: 17});
  };
  const thinOut = (g, m, done) => {
    const {small} = m, t = still ? 3 : m.t; if (!done) { split(room(m), m, .5).forEach((Q, i) => { card(g, Q.x, Q.y, Q.w, Q.h, 12, i ? '#f3f5f9' : '#f8e6d6'); pen.text(g, i ? '전자가 드문 반도체' : '구리', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), px(m) + 1, {halo: 0, w: 600, c: i ? NC : CUD}); const r = small ? 3.4 : 6, x = Q.x + 8 + r, y = Q.y + (small ? 26 : 50), w = Q.w - 16 - 2 * r, h = Q.h - (small ? 36 : 66) - r; for (let j = 0; j < (i ? 3 : 90); j++) { const a = TAU * rn(j, 8), v = (small ? 40 : 90) * (i ? .6 : sqrt(EL[j % 44].u)); elec(g, x + bounce(rn(j, 1) * w, cos(a) * v, t, w), y + bounce(rn(j, 2) * h, sin(a) * v, t, h), r, '#4080d6'); } }); return; }
    const R = room(m), cols = small ? 14 : 20, rows = 9, x0 = R.x + (small ? 44 : 90), w = R.w - (small ? 56 : 130), y1 = R.y + R.h - (small ? 12 : 26), y0 = R.y + (small ? 26 : 52), dx = w / cols, dy = (y1 - y0) / rows, r = min(dx, dy) * .32; card(g, R.x, R.y, R.w, R.h); pen.text(g, '방 온도의 자리, 거의 다 비어 있어요', R.x + R.w / 2, R.y + (small ? 13 : 27), px(m) + (small ? 0 : 1), {halo: 0, w: 600, c: NC}); for (let j = 0; j < rows; j++) { for (let c = 0; c < cols; c++) ring(g, x0 + dx * (c + .5), y1 - dy * (j + .5), r, '#cdd6e0', small ? 1 : 1.6); } pen.arrow(g, R.x + (small ? 18 : 40), y1 - 2, R.x + (small ? 18 : 40), y0, EC, small ? 2 : 3.6); pen.text(g, '에너지', R.x + (small ? 24 : 42), y0 - (small ? 7 : 12), px(m), {halo: 0, c: ET, w: 600, al: small ? 'center' : 'center'});
    const seat = (i, k) => [floor(rn(i * 31 + k, 1) * cols), min(rows - 1, floor(-Math.log(1 - rn(i * 17 + k, 2) * .985) * 2.2))]; for (let i = 0; i < 9; i++) { const P = 1.5 + .7 * rn(i, 9), z = t / P + rn(i, 8), k = floor(z), a = seat(i, k), b = seat(i, k + 1), u = ease((z - k - .55) / .45); elec(g, x0 + dx * (mix(a[0], b[0], u) + .5), y1 - dy * (mix(a[1], b[1], u) + .5), r * 1.1, EC); }
  };

  const KF = 'k<sub>F</sub>', E_F = 'E<sub>F</sub>';
  const sea = {
    k: '전자의 바다', nick: '전자의 바다',
    s: {n: CUN, T: 300}, b: {n: CUN, T: 300}, act: 'n', cols: '.95fr 1fr 1fr 1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '전자의 밀도 n', u: '10²⁸/m³', d: 1, min: 1, max: 20, step: .5, x0: 0, c: NC},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: 0, max: 3000, step: 100, c: TC},
      kF: {at: [1, 0], n: `공의 반지름 ${KF}`, u: 'nm⁻¹', d: 1, c: KC, f: s => M.kF(s.n), e: s => `(3π² × ${tint(NC, num(s.n, 1) + '×10²⁸')})<sup>1/3</sup>`},
      EF: {at: [2, 0], n: `맨 위 에너지 ${E_F}`, u: 'eV', d: 1, c: EC, t: ET, f: s => M.EF(s.n), e: s => `ħ² × ${tint(KC, num(M.kF(s.n), 1) + '²')} ÷ 2m`},
      C: {at: [3, .5], n: '전자의 비열 (보통 기체 = 100)', u: '%', d: 1, c: CC, f: s => M.share(s.n, s.T) * 100, hi: s => max(6, M.share(1, s.T) * 104 * (s.T > 0)), e: s => `π²/3 × ${tint(TC, num(M.kT(s.T), 3))} ÷ ${tint(ET, num(M.EF(s.n), 1))}`},
    },
    l: [['n', 'kF', '8배면 2배'], ['kF', 'EF', '2배면 4배'], ['T', 'C', '수면의 전자만 데워져요'], ['EF', 'C', '깊을수록 작아요']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.pour) m.ui.wait = 1; },
    knobs: m => (m.ui.free ? [grip(m)] : []),
    pull(m, id, x, y) { const {B, top} = fpane(m), e = clamp(top * (B.y + B.h - y) / B.h, .01, top); m.mem.own = 1; m.set({n: clamp(round(CUN * (e / M.EF(CUN)) ** 1.5 * 2) / 2, 1, 20)}, 'n'); },
    steps: [
      {
        k: '예상', h: '0 K까지 식히면<br>금속 속 전자도 멈출까요?', p: '구리 조각을 식히면 원자의 떨림이 잦아들어요. 원자 사이를 자유롭게 돌아다니는 전자도 모두 멈출까요?',
        s: {n: CUN, T: 300}, show: [], fix: 1, ui: {ice: 1}, ask: ['모두 멈춘다', '대부분 계속 달린다', '절반만 멈춘다'],
        a: {h: '0 K에서도 전자는<br>아주 빠르게 달려요', show: [], ui: {ice: 2}, p: ['보통 기체라면 그럴 거예요. 그런데 전자는 한자리에 여럿이 앉을 수 없어서 모두 느려질 수가 없어요.', '맞아요. 전자는 한자리에 여럿이 앉을 수 없어서 모두 느려질 수가 없어요.', '절반이 아니라 거의 모두 달려요. 전자는 한자리에 여럿이 앉을 수 없어서 모두 느려질 수가 없어요.']},
        go: '왜 못 멈출까요?',
      },
      {
        k: '두 자리', h: '한 물결에 둘씩,<br>아래부터 차올라요', p: '양쪽이 막힌 금속에서 전자의 물결은 벽에 꼭 맞는 것만 남아요. 한 물결에는 스핀이 위와 아래인 전자 둘까지만 들어가요. 그래서 다음 전자는 더 잘게 출렁이는 빠른 물결로 올라가요.',
        s: {n: CUN, T: 300}, show: [], lit: ['n'], fix: 1, ui: {two: 1},
      },
      {
        k: '운동량의 공', h: '전자가 8배면<br>공의 반지름은 2배예요', p: `금속은 앞뒤, 좌우, 위아래가 있어서 물결의 자리가 이렇게 늘어서요. 점 하나에 둘씩 가운데부터 채우면 공이 돼요. 반지름 ${KF}가 2배면 맨 위 전자의 에너지는 4배예요.`,
        s: {n: CUN, T: 300}, show: ['kF', 'EF'], lit: ['n', 'kF', 'EF'], fix: 1, ui: {ball: 1},
      },
      {
        k: '맨 위 전자', h: '구리의 맨 위 전자는<br>1초에 약 1600 km를 가요', p: `이 에너지가 <b>페르미 에너지</b> ${E_F}예요. 구리는 약 7 eV라 빛의 속력의 0.5%로 달려요. 보통 기체가 이만큼 빠르려면 약 8만 K이어야 해요. 그릇의 너비는 그 에너지의 자리 수예요.`,
        s: {n: CUN, T: 300}, show: ['kF', 'EF'], lit: ['EF'], fix: 1, ui: {top: 1},
      },
      {
        k: '데우기', h: '데워도 수면의 전자만<br>자리를 옮겨요', p: '깊은 곳의 전자는 바로 위 자리가 차 있어서 올라가지 못해요. 1000 K의 열은 0.09 eV뿐이라 수면 둘레만 출렁여요. 그래서 전자의 비열은 보통 기체의 4%밖에 안 돼요.',
        s: {n: CUN, T: 1000}, show: ['kF', 'EF', 'C'], lit: ['T', 'EF', 'C'], act: 'T', fix: 1, ui: {heat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${metal(s.n) ? metal(s.n) + '의 ' : ''}맨 위 전자는<br>${num(M.EF(s.n), 1)} eV, ${num(M.TF(s.n) / 1e4, 1)}만 K만큼이에요`, p: `밀도를 바꾸거나 그릇의 수면을 끌어 보세요. 3000 K으로 데워도 수면만 살짝 흐려져요. 금속이 녹는 것과 전자끼리 미는 힘은 따지지 않았어요. <b>${E_F} = ħ²(3π²n)<sup>2/3</sup> ÷ 2m</b>`,
        s: {n: 18, T: 300}, b: {n: CUN, T: 300}, act: 'n', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '맨 위 에너지가 4배인<br>금속을 만들어 보세요', p: '지금 밀도는 2예요. 전자의 밀도를 정하고 그릇에 부어 보세요.',
            s: {n: 2, T: 300}, b: {n: 2, T: 300}, act: 'n', show: [], lit: ['n', 'EF'], fix: ['T'], ui: {pour: 1, wait: 1}, after: {wait: 0}, btn: '전자 붓기', throw: () => 1.8,
            ok: ({s}) => s.n === 16, yes: '맞았어요. 밀도가 8배예요', yp: `${E_F}는 n의 2/3제곱을 따라가요. 8<sup>2/3</sup> = 4이니 2 × 8 = 16이에요. 위로 갈수록 그릇이 넓어져서 많이 부어야 해요.`,
            no: ({s}) => `${num(M.EF(s.n) / M.EF(2), 1)}배가 됐어요. ${s.n === 8 ? '밀도가 4배일 때의 값이에요. 그릇은 위로 갈수록 넓어요.' : s.n < 16 ? '전자가 더 있어야 해요.' : '너무 많이 부었어요.'}`,
          },
          {
            h: '0 K인 구리에서<br>전자의 평균 에너지는?', p: `맨 위 전자의 에너지 ${E_F}는 7.0 eV예요. 가장 아래 전자는 거의 0이에요.`,
            s: {n: CUN, T: 0}, show: ['EF'], lit: ['EF'], keep: 1, fix: 1, ui: {mean: 1}, after: {mean: 2}, then: m => { m.t = 0; }, ask: ['3.5 eV', '4.2 eV', '7.0 eV'], ok: 1,
            yes: '맞았어요. 4.2 eV예요', yp: `전자의 수는 √E에 비례해요. 평균은 ∫E√E dE ÷ ∫√E dE = <b>3/5 ${E_F}</b>예요. 에너지마다 전자를 쌓아 저울질하면 이 자리에서 균형이 잡혀요.`,
            why: ['모든 에너지에 전자가 고르게 있을 때의 값이에요. 그릇은 어느 쪽이 더 넓은가요?', '', '맨 위 전자 하나의 값이에요. 아래에 있는 전자도 함께 평균해요.'],
          },
          {
            h: `얇은 막 속이라면 밀도가<br>2배일 때 ${E_F}는요?`, p: '전자가 평면으로만 움직일 수 있어요. 밀도는 막 1 m²에 든 전자의 수예요.',
            s: {n: CUN, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {film: 1}, after: {film: 2}, then: m => { m.t = 0; }, ask: ['1.4배', '1.6배', '2배'], ok: 2,
            yes: '맞았어요. 2배예요', yp: `공이 아니라 원판을 채워요. 넓이 π${KF}²이 밀도에 비례하니 ${E_F}도 밀도에 비례해요. 평면에서는 에너지마다 자리 수가 같아요.`,
            why: [`원판의 반지름 ${KF}가 커지는 배수예요. 에너지는 반지름의 제곱이에요.`, '2의 2/3제곱이에요. 공을 채울 때의 셈이지요. 평면에서는 무엇을 채우나요?', ''],
          },
          {
            h: '전자가 100만 배 드물면<br>방 온도의 비열은요?', p: `구리보다 100만 배 드문 반도체 속의 전자예요. ${E_F}가 만 배 줄어서 약 8 K만큼이 돼요. 방은 300 K이에요.`,
            s: {n: CUN, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {thin: 1}, after: {thin: 2}, then: m => { m.t = 0; }, ask: ['구리처럼 1%', '거의 0%', '보통 기체와 같다'], ok: 2,
            yes: '맞았어요. 보통 기체예요', yp: `kT가 ${E_F}보다 훨씬 크면 둘레의 자리가 거의 다 비어 있어요. 막힌 전자가 없으니 모두 열을 받아 3/2 k씩이에요.`,
            why: [`구리에서는 깊은 전자들이 막혀 있었어요. 여기서도 kT가 ${E_F}보다 작은가요?`, '비열이 작은 까닭은 위 자리가 차 있어서였어요. 여기서도 차 있을까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h, m);
      if (ui.ice) freeze(g, m, ui.ice > 1);
      else if (ui.two) two(g, m);
      else if (ui.ball) ballUp(g, m);
      else if (ui.top) topmost(g, m);
      else if (ui.heat) heat(g, m);
      else if (ui.pour) pour(g, m);
      else if (ui.mean) balance(g, m, ui.mean > 1);
      else if (ui.film) film(g, m, ui.film > 1);
      else if (ui.thin) thinOut(g, m, ui.thin > 1);
      else free(g, m);
    },
  };

  /* ══ 2. 식은 별 ══ 반지름은 지구를 1 로 본다 */
  const MC = '#8a5a12', DC = C.blue, VC = C.plum, RC = C.green, GR = C.red, WD = '226,236,255';
  const han = v => (v >= 1e8 ? `${num(v / 1e8, v < 1e9 ? 1 : 0)}억` : `${num(round(v / 1e5) * 10)}만`);
  const rad = s => M.radius(s.M), full = s => s.M >= M.MCH;
  /* 백색 왜성. c 를 주면 그 빛깔로 */
  const dwarf = (g, x, y, r, c = [232, 240, 255], k = 1) => { glow(g, x, y, r * 1.55 + 6, c.join(), .5 * k); const s = g.createRadialGradient(x - r * .3, y - r * .3, r * .08, x, y, max(1, r)); s.addColorStop(0, '#fff'); s.addColorStop(.55, `rgb(${c.join()})`); s.addColorStop(1, `rgb(${c.map(v => round(v * .8)).join()})`); pen.dot(g, x, y, max(1.5, r), s); };
  const white = (g, m, t, x, y, o = {}) => rich(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {halo: 4, hc: 'rgba(20,26,51,.85)', c: '#dfe6f5', w: 600, ...o});
  const inward = (g, x, y, r, L, n, c, w, out) => { for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n, u = cos(a), v = sin(a); if (L < 3) return; if (out) pen.arrow(g, x + u * r, y + v * r, x + u * (r + L), y + v * (r + L), c, w); else pen.arrow(g, x + u * (r + L), y + v * (r + L), x + u * r, y + v * r, c, w); } };
  /* 2-1. 짝별에서 흘러드는 물질 */
  const feed = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 6.4 : m.t, Ms = done ? key(t, [[0, .6], [1, .6], [5, 1.2], [8, 1.2], [9, .6]]) : .6, k = R.h * (small ? .2 : .2), cx = R.x + R.w * .36, cy = R.y + R.h * .52, r = M.radius(Ms) * k, r0 = M.radius(.6) * k;
    sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); const bx = R.x + R.w * 1.06, by = R.y - R.h * .16, br = R.h * .62; glow(g, bx, by, br * 1.5, '255,150,90', .5); const s = g.createRadialGradient(bx - br * .3, by + br * .3, br * .1, bx, by, br); s.addColorStop(0, '#ffe0b0'); s.addColorStop(1, '#f08a48'); pen.dot(g, bx, by, br, s);
    const A = [bx - br * .8, by + br * .62], way = u => { const a = -.5 - 5.6 * u * u, d = mix(hypot(A[0] - cx, (A[1] - cy)), r0 * .8, u ** .7), a0 = Math.atan2(A[1] - cy, A[0] - cx); return [cx + cos(a0 + a + .5) * d, cy + sin(a0 + a + .5) * d * mix(1, .5, u)]; }; for (let i = 0; i < 90; i++) { const u = (i / 90 + t * .09) % 1, p = way(u); pen.dot(g, p[0], p[1] + (rn(i, 3) - .5) * (small ? 5 : 11) * (1 - .6 * u), (small ? 2 : 3.6) * (1 - .4 * u), `rgba(255,${round(170 + 70 * u)},${round(120 + 130 * u)},${.35 + .5 * u})`); }
    g.restore(); dwarf(g, cx, cy, r); if (done) ring(g, cx, cy, r0, 'rgba(255,255,255,.7)', small ? 1.4 : 2, [5, 5]); white(g, m, `태양의 ${num(Ms, 2)}배`, cx, R.y + R.h - (small ? 14 : 30), {px: 18}); if (!done) white(g, m, '크기는?', cx, R.y + (small ? 16 : 34), {px: 18, c: '#ffe0a0'});
    const ex = R.x + R.w * .82, ey = R.y + R.h * (small ? .68 : .72); earth(g, ex, ey, k, still ? 0 : t * .05); white(g, m, '지구', ex, ey + k + (small ? 11 : 20)); white(g, m, '짝별', R.x + R.w - (small ? 24 : 50), R.y + (small ? 16 : 30), {c: '#6b2c0a', halo: 0});
  };
  /* 2-2. 상자의 한 변을 절반으로 */
  const cubeP = (cx, cy, a) => { const u = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => [cx + a * (x * .78 + z * .42), cy + a * (y * .8 - z * .26 + x * .12)]); return u; };
  const squeeze = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .5), t = still ? 5 : m.t, a = key(t, [[0, 1], [1.2, 1], [4, .5], [7.4, .5], [8.4, 1]]), cx = L.x + L.w / 2, cy = L.y + L.h * .5, z = min(L.w * .36, L.h * .36), P = cubeP(cx, cy, z * a), O = cubeP(cx, cy, z), d = a ** -3, e = a ** -2, p = a ** -5; card(g, L.x, L.y, L.w, L.h); const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]; for (const [i, j] of E) pen.line(g, [O[i], O[j]], '#c9d2de', small ? 1 : 1.6, [4, 4]); pen.area(g, [P[4], P[5], P[6], P[7]], 'rgba(64,128,214,.1)');
    for (const [i, j] of [[4, 5], [7, 4], [4, 0]]) pen.line(g, [P[i], P[j]], '#8fa5c4', small ? 1.6 : 2.6); const r = small ? 3.6 : 6.5, v = .9 * (1 / a); m.mem.q = still ? 2 : (m.mem.q || 0) + (m.mem.dt || 0) * v; for (let i = 0; i < 16; i++) { const c = EL[i * 2 + 9], f = [c.c, c.s, sin(i * 2.3)], q = [1, 2, 3].map((k, j) => bounce(rn(i, k) * 1.76, f[j] * sqrt(c.u), m.mem.q, 1.76) - .88), X = cx + z * a * (q[0] * .78 + q[2] * .42), Y = cy + z * a * (q[1] * .8 - q[2] * .26 + q[0] * .12); elec(g, X, Y, r, tone(min(1, c.u * (.55 + .45 * (2 - 2 * a))))); }
    for (const [i, j] of E) if (!([4].includes(i) && [5].includes(j)) && !(i === 7 && j === 4) && !(i === 0 && j === 4)) pen.line(g, [P[i], P[j]], '#4d6a94', small ? 2 : 3.4); pen.text(g, '0 K인 전자 상자', L.x + (small ? 7 : 16), L.y + (small ? 13 : 25), px(m), {al: 'left', halo: 0, w: 600, c: NC}); pen.text(g, `한 변 ${num(a, 2)}배`, L.x + L.w / 2, L.y + L.h - (small ? 12 : 24), px(m) + (small ? 0 : 1), {halo: 0, w: 600, c: C.soft});
    card(g, Q.x, Q.y, Q.w, Q.h); [['전자의 밀도', d, NC], ['맨 위 에너지', e, ET], ['버티는 압력', p, VC]].forEach(([n, val, c], i) => { const H = Q.h / 3, y = Q.y + H * i, x = Q.x + (small ? 10 : 24), w = Q.w - (small ? 20 : 48), bh = small ? 13 : 24; pen.text(g, n, x, y + H * .32, px(m) + (small ? 0 : 1), {al: 'left', halo: 0, w: 600, c}); pen.text(g, `${num(val, val < 9.95 ? 1 : 0).replace('.0', '')}배`, x + w, y + H * .32, small ? 14 : 20, {al: 'right', halo: 0, w: 700, c}); pen.box(g, x, y + H * .55, w, bh, 4, '#eef1f6'); pen.box(g, x, y + H * .55, max(2, w * val / 32), bh, 4, c); });
  };
  /* 2-3. 출렁이다 멈추는 별: s 는 크기(멈춘 크기가 1). s″ = k s²(버티는 − 누르는) − 마찰 */
  const SW = (() => { const L = []; let s = 1.5, v = 0; for (let i = 0; i <= 900; i++) { L.push(s); for (let j = 0; j < 5; j++) { const a = 26 * s * s * (M.hold(.6, s) - M.weigh(s)) - .95 * v; v += a * .002; s += v * .002; } } return L; })();
  const tug = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .5), c = 9, t = still ? 8.4 : m.t % c, s = SW[min(900, floor(max(0, t - .6) * 100))], Re = M.radius(.6), a = still ? 1 : min(1, t / .3) * (1 - ease((t - 8.6) / .4)), k = min(L.w, L.h) * .5 / 3.3; sky(g, L.x, L.y, L.w, L.h, small ? 20 : 46); const cx = L.x + L.w / 2, cy = L.y + L.h * .48, r = Re * s * k, hold = M.hold(.6, s), we = M.weigh(s), z = small ? 9 : 18;
    faint(g, a, () => { dwarf(g, cx, cy, r, [214, 228, 255]); inward(g, cx, cy, r + 2, z * min(3, we), 8, '#ff8f8f', small ? 2.6 : 4.6); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); for (let i = 0; i < 8; i++) { const q = TAU * i / 8, l = min(r * .7, z * min(3, hold)); pen.arrow(g, cx + cos(q) * (r - 3 - l), cy + sin(q) * (r - 3 - l), cx + cos(q) * (r - 3), cy + sin(q) * (r - 3), NC, small ? 2.6 : 4.6); } g.restore(); });
    white(g, m, small ? '중력' : '누르는 중력', L.x + (small ? 8 : 16), L.y + L.h - (small ? 12 : 24), {al: 'left', c: '#ff9f9f'}); white(g, m, small ? '전자' : '버티는 전자', L.x + L.w - (small ? 8 : 16), L.y + L.h - (small ? 12 : 24), {al: 'right', c: '#8fbaff'});
    const ax = axes(g, m, Q, {x: [.9, 2.3], y: [.5, 1.5], xt: [[1, '1'], [1.5, '1.5'], [2, '2']], yt: [[.75, '75%'], [1.25, '125%']], ls: 46, l: 64, yn: small ? '버팀 ÷ 누름' : '버티는 압력 ÷ 누르는 압력', yc: NC, xn: small ? '반지름 (지구=1)' : '별의 반지름 (지구 = 1)', xc: RC}), f = R => M.hold(.6, R / Re) / M.weigh(R / Re), y1 = ax.Y(1);
    pen.box(g, ax.x0, ax.y1, ax.x1 - ax.x0, y1 - ax.y1, 0, 'rgba(35,96,196,.07)'); pen.box(g, ax.x0, y1, ax.x1 - ax.x0, ax.y0 - y1, 0, 'rgba(194,58,43,.07)'); pen.line(g, [[ax.x0, y1], [ax.x1, y1]], '#7c8893', 1.6, [5, 5]); pen.text(g, '100%', ax.x0 - (small ? 5 : 9), y1, px(m), {al: 'right', halo: 0, w: 700}); pen.line(g, ax.path(f, .95, 2.3), C.ink, small ? 2.4 : 4); pen.line(g, [[ax.X(Re), ax.y0], [ax.X(Re), y1]], RC, 1.6, [4, 4]);
    pen.text(g, small ? '부풀어요' : '전자가 이겨 부풀어요', ax.x1 - (small ? 4 : 10), ax.y1 + (small ? 11 : 22), px(m), {al: 'right', halo: 0, c: NC, w: 600}); pen.text(g, small ? '줄어요' : '중력이 이겨 줄어요', ax.x1 - (small ? 4 : 10), ax.y0 - (small ? 10 : 20), px(m), {al: 'right', halo: 0, c: GR, w: 600}); const x = ax.X(Re * s), y = ax.Y(f(Re * s)), d = 1 - s, l = clamp(d * 400, -1, 1) * min(small ? 26 : 46, abs(d) * (small ? 160 : 300)); faint(g, a, () => { if (abs(l) > 8) pen.arrow(g, x, y, x + l, y, d > 0 ? NC : GR, small ? 2.6 : 4.6); mark(g, m, x, y, C.ink); });
  };
  /* 반지름–질량 그래프 */
  const LINE = Array.from({length: 121}, (_, i) => { const q = .2 + (M.MCH - .2) * (1 - (1 - i / 120) ** 2); return [q, M.radius(q)]; });
  const curve = (g, m, Q, Ms, o = {}) => {
    const {small} = m, ax = axes(g, m, Q, {x: [0, 1.6], y: [0, 2.5], xt: [[0, '0'], [.5, '0.5'], [1, '1'], [1.5, '1.5']], yt: [[1, '1'], [2, '2']], ls: 20, l: 36, yn: small ? '반지름 (지구=1)' : '반지름 (지구 = 1)', yc: RC, xn: small ? '질량 (태양=1)' : '질량 (태양 = 1)', xc: MC}), P = L => L.map(q => [ax.X(q[0]), ax.Y(q[1])]);
    pen.line(g, [[ax.X(M.MCH), ax.y0], [ax.X(M.MCH), ax.y1 + (small ? 8 : 20)]], VC, small ? 1.4 : 2.2, [5, 5]); pen.line(g, P(LINE), o.all ? RC : 'rgba(31,127,76,.25)', small ? 2.4 : 4); if (!o.all) { const a = LINE.filter(q => q[0] < Ms); a.push([Ms, M.radius(Ms)]); pen.line(g, P(a), RC, small ? 2.6 : 4.4); }
    if (o.real) for (const q of M.REAL) { const x = ax.X(q.M), y = ax.Y(q.R), z = small ? 4 : 7; pen.area(g, [[x, y - z], [x + z, y], [x, y + z], [x - z, y]], '#fff'); pen.line(g, [[x, y - z], [x + z, y], [x, y + z], [x - z, y], [x, y - z]], C.ink, small ? 1.6 : 2.4); if (q.M > 1) pen.text(g, '시리우스 B', x - (small ? 6 : 12), y + (small ? 14 : 24), px(m), {al: 'right', w: 600, c: C.ink}); }
    mark(g, m, ax.X(min(1.56, Ms)), ax.Y(M.radius(Ms)), o.c || MC); return ax;
  };
  const beside = (g, m, L, Ms, o = {}) => {
    const {small} = m, k = min(L.w / 7, L.h / 5.4), cx = L.x + (L.w - 7 * k) / 2 + 2.4 * k, cy = L.y + L.h * .47, r = M.radius(Ms) * k; sky(g, L.x, L.y, L.w, L.h, small ? 20 : 46); if (o.ghost) ring(g, cx, cy, M.radius(o.ghost) * k, 'rgba(255,255,255,.55)', small ? 1.2 : 2, [5, 5]); dwarf(g, cx, cy, r * (o.q || 1)); const ex = cx + k * 3.45, ey = L.y + L.h * .7; earth(g, ex, ey, k * 1, still ? 0 : m.t * .05); white(g, m, '지구', ex, ey + k + (small ? 9 : 18)); white(g, m, `태양의 ${num(Ms, 2)}배`, L.x + (small ? 8 : 18), L.y + L.h - (small ? 12 : 24), {al: 'left', px: 17}); return {cx, cy, k, r};
  };
  const heavier = (g, m) => { const [L, Q] = split(room(m), m, .48), Ms = still ? 1.1 : key(m.t, [[0, .3], [.9, .3], [5, 1.3], [7.4, 1.3], [8.6, .3]]); beside(g, m, L, Ms, {ghost: .3}); curve(g, m, Q, Ms, {real: 1}); };
  /* 2-5. 가로는 가운데에서 맨 위 전자의 빠르기, 세로는 버틸 수 있는 질량 */
  const VL = Array.from({length: 100}, (_, i) => { const q = .2 + (M.MCH - .2) * (1 - (1 - i / 99) ** 3); return [M.beta(q) * 100, q]; });
  const limit = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .44), c = 9, t = still ? 5 : m.t % c, Ms = key(t, [[0, .6], [.8, .6], [5.4, 1.44], [5.8, M.MCH], [8.3, 1.56], [9, .6]]), dead = still ? 0 : t > 5.8 && t < 8.35, R0 = dead ? 0 : Ms, k = min(L.w / 4, L.h / 5), cx = L.x + L.w / 2, cy = L.y + L.h * .45; sky(g, L.x, L.y, L.w, L.h, small ? 20 : 46); ring(g, cx, cy, M.radius(.6) * k, 'rgba(255,255,255,.5)', small ? 1.2 : 2, [5, 5]); const u = dead ? t - 5.8 : 0;
    dwarf(g, cx, cy, dead ? max(.03, .16 * (1 - u * 2)) * k : M.radius(min(1.4562, R0)) * k); if (dead && u < 1.6) inward(g, cx, cy, k * .35, k * .6, 8, '#ff8f8f', small ? 2.4 : 4.4); white(g, m, dead ? '버티지 못해요' : `태양의 ${num(Ms, 2)}배`, cx, L.y + L.h - (small ? 14 : 28), {px: 18, c: dead ? '#ffb0a0' : '#dfe6f5'});
    const ax = axes(g, m, Q, {x: [40, 104], y: [0, 1.7], xt: [[50, '50%'], [75, '75%']], yt: [[.5, '0.5'], [1, '1'], [1.5, '1.5']], ls: 28, l: 44, yn: small ? '버틸 질량 (태양=1)' : '버틸 수 있는 질량 (태양 = 1)', yc: MC, xn: small ? '맨 위 전자의 빠르기' : '맨 위 전자의 빠르기 (빛 = 100%)', xc: VC}); pen.box(g, ax.X(100), ax.y1, ax.x1 - ax.X(100), ax.y0 - ax.y1, 0, 'rgba(160,58,148,.14)'); pen.line(g, [[ax.X(100), ax.y1], [ax.X(100), ax.y0]], VC, small ? 1.8 : 3); pen.text(g, '빛', ax.X(100), ax.y0 + (small ? 11 : 17), px(m), {halo: 0, c: VC, w: 700}); pen.line(g, VL.map(q => [ax.X(q[0]), ax.Y(q[1])]), NC, small ? 2.6 : 4.4);
    const y = ax.Y(Ms), x = dead ? ax.X(100) : ax.X(M.beta(min(1.4561, Ms)) * 100); pen.line(g, [[ax.x0, y], [x, y]], MC, small ? 2 : 3.2, [6, 4]); if (!dead) { pen.line(g, [[x, y], [x, ax.y0]], '#9aa6b1', 1.3, [4, 4]); mark(g, m, x, y, MC); } pill(g, m, `${num(min(Ms, 1.56), 2)}배`, ax.x0 + (small ? 8 : 18), y - (small ? 14 : 24), MC, {al: 'left', px: 15});
  };
  /* 2-6. 바꿔 보기 */
  const own = (g, m) => { const {s, small} = m, [L, Q] = split(room(m), m, .48); if (full(s)) { sky(g, L.x, L.y, L.w, L.h, small ? 20 : 46); const k = min(L.w / 5.6, L.h / 5.4), cx = L.x + L.w * .5, cy = L.y + L.h * .46, u = still ? 1 : (m.t * .7) % 1; dwarf(g, cx, cy, 2.5); inward(g, cx, cy, k * (.9 - .5 * u), k * .7, 8, '#ff8f8f', small ? 2.4 : 4.4); white(g, m, '버티지 못하고 무너져요', cx, L.y + L.h - (small ? 14 : 28), {px: 17, c: '#ffb0a0'}); } else { const q = 1 + (still ? 0 : .05 * sin(m.t * 2)), G = beside(g, m, L, s.M, {q}), z = small ? 7 : 13, r = G.r * q; inward(g, G.cx, G.cy, r + 2, z * M.weigh(q) ** 2, 8, '#ff8f8f', small ? 2.2 : 4); inward(g, G.cx, G.cy, max(1, r - 3 - z * M.hold(s.M, q) ** 2), min(r * .7, z * M.hold(s.M, q) ** 2), 8, NC, small ? 2.2 : 4, 1); note(g, m, small ? '출렁임은 과장' : '출렁임은 크게 과장했어요', L.x + L.w - (small ? 8 : 16), L.y + (small ? 12 : 24), 'right', '#aab4cc', 0); } curve(g, m, Q, s.M, {all: 1, real: 1}); };
  /* 2-7. 문제 */
  const build = (g, m) => {
    const {s, ui, small} = m, R = room(m), k = R.h * .3, go = !ui.wait, u = go ? (still ? 1 : ease(m.t / 1.5)) : 0, r1 = M.radius(s.M) * k, cx = R.x + R.w * .5, cy = R.y + R.h * .47, r = mix(R.h * .44, r1, u); sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80);
    if (u < 1) { const a = still ? 0 : m.t * .25, n = round(26 + 60 * s.M); for (let i = 0; i < n; i++) { const d = sqrt((i + .5) / n) * r, q = i * 2.4 + a; pen.dot(g, cx + d * cos(q), cy + d * sin(q), small ? 2.2 : 4, `rgba(255,214,150,${.75 * (1 - u) + .1})`); } } if (u > 0) faint(g, u, () => dwarf(g, cx, cy, r)); ring(g, cx, cy, k, '#8fd0ff', small ? 2 : 3.4, [7, 6]); white(g, m, '지구 크기', cx + R.h * .47 + (small ? 8 : 20), cy - k * .5, {al: 'left', c: '#8fd0ff', px: 17}); white(g, m, `모은 물질 태양의 ${num(s.M, 2)}배`, cx, R.y + R.h - (small ? 13 : 28), {px: 17});
  };
  const eight = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 3 : m.t, u = done ? ease((t - .3) / 1.6) : 0, k = R.h * .27, a = [R.x + R.w * .3, R.y + R.h * .46], b = [R.x + R.w * .7, a[1]], w = still ? 1 : 1 + .03 * sin(t * 2.2); sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); dwarf(g, a[0], a[1], k); white(g, m, '질량 1배', a[0], R.y + R.h - (small ? 14 : 34), {px: 20}); white(g, m, '질량 8배', b[0], R.y + R.h - (small ? 14 : 34), {px: 20, c: '#ffe0a0'});
    if (!done) { ring(g, b[0], b[1], k * .82 * w, '#ffe0a0', small ? 1.8 : 3, [6, 6]); white(g, m, '?', b[0], b[1], {px: 46, ps: 28, c: '#ffe0a0'}); const n = 8; for (let i = 0; i < n; i++) { const q = TAU * i / n + t * .5; pen.dot(g, b[0] + cos(q) * k * 1.15, b[1] + sin(q) * k * 1.15, small ? 4 : 7, '#e8f0ff'); } } else { ring(g, b[0], b[1], k, 'rgba(255,255,255,.5)', small ? 1.4 : 2.2, [5, 5]); dwarf(g, b[0], b[1], k * mix(1, .5, u)); if (u >= 1) { pen.line(g, [b, [b[0] + k * .5, b[1]]], RC, small ? 2.4 : 4); white(g, m, '반지름 ½배', b[0], b[1] + k * .5 + (small ? 14 : 24), {c: '#9be7b8', px: 17}); } }
  };
  const cool = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 6 : m.t, u = done ? key(min(t, 7.9), [[0, 0], [1, 0], [5, 1], [8, 1]]) : 0, k = R.h * .27, cx = R.x + R.w * .34, cy = R.y + R.h * .5, H = [[226, 236, 255], [255, 244, 214], [255, 178, 100], [150, 62, 44], [70, 60, 72]], q = min(3.999, u * 4), i = floor(q), c = H[i].map((v, j) => round(mix(v, H[i + 1][j], q - i))); sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); dwarf(g, cx, cy, k, c, 1 - u * .95); if (u > .6) pen.dot(g, cx, cy, k, `rgba(40,34,48,${.45 * (u - .6) / .4})`);
    if (u < .9) for (let j = 0; j < 9; j++) { const a = TAU * j / 9 + .2, v = ((still ? .5 : t * .5) + j * .37) % 1; if (done && sin(a) > .7) continue; const d0 = k * (1.08 + .42 * v); faint(g, (1 - v) * (1 - u), () => pen.line(g, Array.from({length: 13}, (_, z) => { const d = d0 + k * .3 * z / 12, e = sin(z / 12 * TAU * 1.5) * k * .035; return [cx + cos(a) * d - sin(a) * e, cy + sin(a) * d + cos(a) * e]; }), `rgb(${c.join()})`, small ? 1.6 : 2.6)); } if (done) { ring(g, cx, cy, k, 'rgba(255,255,255,.8)', small ? 1.4 : 2.2, [5, 5]); white(g, m, '크기는 그대로', cx, cy + k + (small ? 14 : 30), {px: 17}); }
    const tx = R.x + R.w * .8, B = bar(g, tx, R.y + R.h * .1, small ? 12 : 22, R.h * .72, mix(1, .02, u), 1.05, m); void B; white(g, m, done ? (u > .97 ? '거의 0 K' : '식는 중') : '식는 중', tx, R.y + R.h * .92, {px: 17, c: '#ffb9a8'});
  };
  const swap = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 6 : m.t, k = R.h * .31, cx = R.x + R.w * .27, cy = R.y + R.h * .46; sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); dwarf(g, cx, cy, k); const r = small ? 3.4 : 6; for (let i = 0; i < 22; i++) { const d = sqrt((i + .5) / 22) * k * .84, a = i * 2.4 + t * .5 * sqrt(1 - .6 * i / 22); elec(g, cx + d * cos(a), cy + d * sin(a), r * .8, NC); } white(g, m, '전자가 버티는 별', cx, R.y + R.h - (small ? 27 : 48), {px: 17}); white(g, m, '약 7900 km', cx, R.y + R.h - (small ? 12 : 22), {c: '#9be7b8'});
    const bx = R.x + R.w * .73; if (!done) { for (let i = 0; i < 22; i++) { const d = sqrt((i + .5) / 22) * k * .84, a = i * 2.4 + t * .5 * sqrt(1 - .6 * i / 22); pen.ball(g, bx + d * cos(a), cy + d * sin(a), r * 1.15, '#93a0ae'); } ring(g, bx, cy, k, '#ffe0a0', small ? 1.8 : 3, [6, 6]); white(g, m, '중성자가 버티는 별', bx, R.y + R.h - (small ? 27 : 48), {px: 17}); white(g, m, '반지름은?', bx, R.y + R.h - (small ? 12 : 22), {c: '#ffe0a0'}); return; }
    const u = ease((t - .4) / 1.8), z = ease((t - 2.6) / 1.4), rr = k * 580 ** -u; dwarf(g, bx, cy, max(small ? 1.2 : 2, rr)); if (z > 0) { const Z = k * z, lx = bx, ly = cy; pen.dot(g, lx, ly, Z + (small ? 3 : 6), '#5d6b78'); pen.dot(g, lx, ly, Z, '#e9efe6'); g.save(); g.beginPath(); g.arc(lx, ly, Z, 0, 7); g.clip(); pen.line(g, Array.from({length: 31}, (_, i) => [lx + Z * (i / 15 - 1), ly + Z * (.16 + .13 * sin(i * .34 + .6))]), '#9cc4e6', Z * .13); const K = Z * .9 / 18, P = [[-16, -4], [-11, -11], [-4, -10], [0, -16], [6, -12], [9, -15], [13, -6], [18, -2], [15, 5], [9, 7], [8, 13], [0, 14], [-4, 9], [-10, 11], [-13, 4]].map(([a, b]) => [lx + a * K, ly + b * K]); pen.line(g, [...P, P[0]], '#8fa08a', small ? 1.4 : 2.4); dwarf(g, lx, ly, K * 13.6, [190, 214, 255], .4); g.restore(); if (z >= 1) pen.text(g, small ? '14 km' : '반지름 14 km', lx, ly, small ? 13 : 18, {halo: 3, w: 700, c: '#1f3f7a'}); }
    white(g, m, small ? '크게 보면 서울만 해요' : '크게 보면 서울만 한 크기예요', bx, R.y + R.h - (small ? 27 : 48), {px: 17}); white(g, m, '약 580분의 1', bx, R.y + R.h - (small ? 12 : 22), {c: '#ffe0a0'});
  };

  const star = {
    k: '식은 별', nick: '식은 별을 받치는 힘',
    s: {M: .6}, b: {M: .6}, act: 'M', cols: '1fr 1.1fr 1.05fr',
    n: {
      M: {i: 1, at: [0, .5], n: '별의 질량 (태양 = 1)', u: '배', d: 2, min: .2, max: 1.5, step: .02, x0: .2, c: MC},
      n: {at: [1, 0], n: '가운데 전자의 밀도', u: '10³⁶/m³', d: 1, c: DC, f: s => M.ne(s.M), hi: s => max(6, M.ne(s.M) * 1.15), fmt: v => (v > 998 ? '끝없이' : num(v, v < 1 ? 2 : 1)), un: s => (M.ne(s.M) > 998 ? '' : '10³⁶/m³'), e: s => (full(s) ? '멈출 자리가 없어요' : `구리의 ${han(M.ne(s.M) * 1e36 / 8.5e28)} 배예요`)},
      v: {at: [1, 1], n: '맨 위 전자의 빠르기', u: '%', d: 1, c: VC, f: s => M.beta(s.M) * 100, lo: () => 0, hi: () => 110, e: () => '빛의 속력을 100%로 보아요'},
      R: {at: [2, .5], n: '별의 반지름 (지구 = 1)', u: '배', d: 2, c: RC, f: rad, fmt: v => (v ? num(v, 2) : '무너져요'), un: s => (full(s) ? '' : '배'), lo: () => 0, hi: () => 2.5, e: s => (full(s) ? '버티는 압력이 모자라요' : `약 ${num(rad(s) * 63.71) * 100} km예요`)},
    },
    l: [['M', 'n', '세게 눌려 빽빽해요'], ['M', 'v'], ['n', 'R', '버티는 압력'], ['v', 'R', '빛보다 빠를 수 없어요']],
    enter(m) { m.mem.own = 0; },
    tick(m, e) { m.mem.dt = e; },
    touch(m) { m.mem.own = 1; if (m.ui.build) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '다 식은 별에 물질을 얹으면<br>별의 크기는요?', p: '연료를 다 쓰고 식어 가는 <b>백색 왜성</b>이에요. 태양의 0.6배가 지구만 한 공에 눌려 있어요. 짝별에서 물질이 계속 흘러들면 별의 크기는 어떻게 될까요?',
        s: {M: .6}, show: [], fix: 1, ui: {feed: 1}, ask: ['점점 커진다', '그대로다', '점점 작아진다'],
        a: {h: '무거워질수록<br>더 작아져요', show: [], ui: {feed: 2}, p: ['보통의 공이라면 그렇겠지요. 그런데 얹은 만큼 중력이 세져서 별이 더 빽빽하게 눌려요.', '얹은 만큼 중력이 세져서 별이 더 빽빽하게 눌려요.', '맞아요. 얹은 만큼 중력이 세져서 별이 더 빽빽하게 눌려요. 그러면 무엇이 버티고 있을까요?']},
        go: '무엇이 버틸까요?',
      },
      {
        k: '좁히기', h: '전자를 좁은 곳에 가두면<br>식어 있어도 밀어내요', p: '0 K인 전자 상자의 한 변을 절반으로 줄여요. 8배 빽빽해진 전자는 겹쳐 앉지 못해 4배 높은 에너지까지 차올라요. 미는 압력은 8 × 4 = 32배예요. 열이 없어도 남는 이 압력이 <b>축퇴압</b>이에요.',
        s: {M: .6}, show: ['n'], lit: ['n'], fix: 1, ui: {squeeze: 1},
      },
      {
        k: '줄다리기', h: '두 압력이 비기는<br>크기에서 멈춰요', p: '별이 줄면 중력이 누르는 압력도 커지지만 전자가 버티는 압력이 더 가파르게 커져요. 그래서 너무 크면 줄고 너무 작으면 부풀다가 둘이 같아지는 곳에서 멈춰요. 출렁임은 아주 느리게 보여 줘요.',
        s: {M: .6}, show: ['n', 'R'], lit: ['n', 'R'], fix: 1, ui: {tug: 1},
      },
      {
        k: '무거우면', h: '무거운 별일수록<br>더 작은 크기에서 멈춰요', p: '초록 곡선은 안쪽부터 층마다 셈해 얻은 크기예요. 마름모는 실제로 잰 백색 왜성 넷이에요. 온도와 회전을 빼고 탄소와 산소로만 된 별로 보았는데도 잘 맞아요.',
        s: {M: 1}, b: {M: .6}, show: ['n', 'R'], lit: ['M', 'R'], fix: 1, ui: {heavy: 1},
      },
      {
        k: '빛의 속력', h: '태양의 약 1.4배가<br>버틸 수 있는 끝이에요', p: '무거울수록 가운데 전자는 더 빨라야 해요. 그런데 빛보다 빨라질 수는 없어요. 이 셈으로 버틸 수 있는 질량은 1.46배에서 멈춰요. 이 끝을 <b>찬드라세카르 한계</b>라고 해요. 실제로는 이보다 조금 먼저 무너져요.',
        s: {M: 1.4}, b: {M: .6}, show: ['n', 'v', 'R'], lit: ['n', 'v'], fix: 1, ui: {limit: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (full(s) ? '한계를 넘으면<br>전자가 버티지 못해요' : s.M > 1.3 ? `맨 위 전자가 빛의<br>${num(M.beta(s.M) * 100, 1)}%까지 빨라졌어요` : `태양의 ${num(s.M, 2)}배면 반지름은<br>지구의 ${num(rad(s), 2)}배예요`), p: '별의 질량을 바꿔 보세요. 1.46배를 넘기면 어떻게 될까요? 그 뒤는 중성자별이나 폭발로 이어져요. 전자가 느린 가벼운 별에서는 <b>R ∝ M<sup>−1/3</sup></b>이에요.',
        s: {M: .8}, b: {M: .6}, act: 'M', ui: {own: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지구와 크기가 같은<br>백색 왜성을 만들어 보세요', p: '모을 물질의 양을 정하고 식혀 보세요. 파란 점선이 지구의 크기예요.',
            s: {M: .6}, b: {M: .6}, act: 'M', show: [], lit: ['M', 'R'], ui: {build: 1, wait: 1}, after: {wait: 0}, btn: '별 식히기', throw: () => 1.7,
            ok: ({s}) => abs(rad(s) - 1) < .02, yes: '맞았어요. 약 0.9배예요', yp: '지구만 한 공에 태양의 0.9배가 들어가요. 1 cm³마다 평균 약 1.7톤이에요.',
            no: ({s}) => (full(s) ? '한계를 넘어서 별이 무너졌어요.' : `반지름이 지구의 ${num(rad(s), 2)}배가 됐어요. ${rad(s) > 1 ? '아직 커요. 더 무거워야 해요.' : '너무 작아요. 조금 덜어 보세요.'}`),
          },
          {
            h: '가벼운 백색 왜성의 질량이<br>8배면 반지름은요?', p: '전자가 빛보다 훨씬 느리다고 보아요. 누르는 압력은 M²/R⁴에, 버티는 압력은 n<sup>5/3</sup>에 비례하고, n은 M/R³에 비례해요.',
            s: {M: .6}, show: [], lit: [], keep: 1, fix: 1, ui: {eight: 1}, after: {eight: 2}, then: m => { m.t = 0; }, ask: ['½배', '2배', '⅛배'], ok: 0,
            yes: '맞았어요. 절반이에요', yp: 'M²/R⁴ ∝ M<sup>5/3</sup>/R⁵에서 R ∝ M<sup>−1/3</sup>이에요. 8<sup>−1/3</sup> = ½이에요. 부피는 질량에 반비례하지요.',
            why: ['', '빽빽하기가 그대로인 보통 공의 셈이에요. 백색 왜성은 눌릴수록 빽빽해져요.', '부피가 바뀌는 배수예요. 반지름은 그 세제곱근이에요.'],
          },
          {
            h: '백색 왜성이 다 식어서<br>0 K이 되면 어떻게 될까요?', p: '이 별은 더 태울 연료가 없어요. 빛을 내보내며 아주 오래 식어 가요.',
            s: {M: .6}, show: [], lit: [], keep: 1, fix: 1, ui: {cool: 1}, after: {cool: 2}, then: m => { m.t = 0; }, ask: ['힘이 빠져 무너진다', '크기는 거의 그대로다', '다시 부푼다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '축퇴압은 열이 아니라 자리가 모자라서 생겨요. 그래서 온도가 0이 되어도 남아요. 빛만 어두워져요.',
            why: ['열로 버티는 태양이라면 그래요. 이 별의 전자는 식으면 아래 자리로 내려갈 수 있나요?', '', '식으면서 부풀 까닭은 없어요. 밀어 올릴 에너지가 새로 생기지 않아요.'],
          },
          {
            h: '전자 대신 중성자가 버티면<br>별의 반지름은요?', p: '태양의 1.4배인 별이에요. 전자가 버틴다고 보면 약 7900 km예요(느린 전자의 식). 중성자는 전자보다 1839배 무거워요. R ∝ 1/m이에요.',
            s: {M: 1.4}, show: [], lit: [], keep: 1, fix: 1, ui: {swap: 1}, after: {swap: 2}, then: m => { m.t = 0; }, ask: ['약 10 km', '약 1000 km', '약 2만 km'], ok: 0,
            yes: '맞았어요. 약 10 km예요', yp: '7900 ÷ 1839 ≈ 4.3 km예요. 중성자별은 입자 하나에 핵자가 하나라 2<sup>5/3</sup> ≈ 3.2를 곱해 약 14 km예요. 실제 중성자별도 10 km 남짓이에요.',
            why: ['', 'E<sub>F</sub> = ħ²(3π²n)<sup>2/3</sup>/2m이에요. 질량이 1839배면 버티는 힘은 몇 분의 1이 될까요?', '무거운 입자는 같은 자리에서 더 느려요. 그래서 덜 버텨요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h, m);
      if (ui.feed) feed(g, m, ui.feed > 1);
      else if (ui.squeeze) squeeze(g, m);
      else if (ui.tug) tug(g, m);
      else if (ui.heavy) heavier(g, m);
      else if (ui.limit) limit(g, m);
      else if (ui.build) build(g, m);
      else if (ui.eight) eight(g, m, ui.eight > 1);
      else if (ui.cool) cool(g, m, ui.cool > 1);
      else if (ui.swap) swap(g, m, ui.swap > 1);
      else own(g, m);
    },
  };
  Flow.add('X33-02', {parts: [sea, star]});
})();
