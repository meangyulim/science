/* X54-01 각운동량의 양자화: ① 원뿔(나오는 값, 크기, 기운 각, 정해지지 않는 옆 성분, 마디, 큰 l) ② 도는 분자(벌어지는 칸, 고른 간격의 선, CO 의 길이, 온도).
   원뿔 위의 화살 여러 개는 돌고 있다는 뜻이 아니라 옆 방향이 정해지지 않았다는 뜻. 계산은 X54-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X54_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, exp} = Math, TAU = PI * 2, RAD = PI / 180, NB = '\u00a0';
  const LC = C.orangeT, ZC = C.blue, EC = C.plum, AC = C.green, SC = '#8a5a00', IC = '#3c5a86', FC = '#6a35b8', TC = C.red, BG = '242,241,250';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eae9f6', '#faf9ff');
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k) => { const R = room(m), gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al});
  const say = (g, m, t, x, y, o = {}) => pen.text(g, t, x, y, m.small ? 13 : o.px || 15, {al: o.al, c: o.c || C.soft, w: o.w || 600, halo: o.halo ?? 4});

  /* ── 원뿔 ── 옆에서 조금 위로 본 눈. P(옆 방향의 각, 높이, 옆 길이), 단위 ħ */
  const EL = 15 * RAD, CE = cos(EL), SE = sin(EL);
  const stage = (Q, L, o = {}) => { const k = min(Q.w / (2 * L + (o.px ?? 1.2)), Q.h / (2 * L * CE + (o.py ?? .9))), cx = Q.x + Q.w * (o.at ?? .5), cy = Q.y + Q.h / 2; const P = (f, z, r = 0) => [cx + k * r * cos(f), cy - k * (z * CE + r * sin(f) * SE)]; P.k = k; P.cx = cx; P.cy = cy; return P; };
  const arc = (P, a, b, z, r, n = 40) => Array.from({length: n + 1}, (_, i) => P(mix(a, b, i / n), z, r));
  const AZ = Array.from({length: 11}, (_, i) => (.35 + (i + 1) * 2.39996) % TAU).sort((a, b) => sin(b) - sin(a));
  const axis = (g, m, P, L, t = '한 방향 z', d = 1) => { const a = P(0, -L), b = P(0, L + .35); pen.arrow(g, a[0], a[1], b[0], b[1], '#8f98a8', m.small ? 1.8 : 2.8); if (t) say(g, m, t, b[0] + d * (m.small ? 8 : 12), b[1] + (m.small ? 3 : 6), {al: d > 0 ? 'left' : 'right'}); };
  /* 크기가 L 인 공의 테두리 */
  const shell = (g, m, P, L) => { g.beginPath(); g.arc(P.cx, P.cy, P.k * L, 0, 7); g.strokeStyle = 'rgba(160,58,148,.28)'; g.lineWidth = m.small ? 1.4 : 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); };
  /* 높이 z, 옆 길이 r 인 고리와 그 위의 화살들. fan 옅은 화살, main 진한 화살 */
  const cone = (g, m, P, z, r, o = {}) => {
    const {small} = m, c = o.c || EC, w = small ? 2 : 3.2, fan = o.fan ?? 1, O = P(0, 0);
    if (r > .02) {
      pen.line(g, arc(P, 0, PI, z, r), c + '80', w, [5, 4]);
      pen.area(g, [O, ...arc(P, -PI, 0, z, r)], 'rgba(160,58,148,.07)');
      AZ.forEach((f, i) => faint(g, .42 * clamp(fan * 11 - (i * 7 % 11), 0, 1), () => { const e = P(f, z, r); pen.arrow(g, O[0], O[1], e[0], e[1], c, w); }));
      pen.line(g, arc(P, -PI, 0, z, r), c, w);
    }
    if (o.main !== 0) { const e = P(0, z, r); pen.arrow(g, O[0], O[1], e[0], e[1], c, small ? 4 : 7); }
    pen.dot(g, O[0], O[1], small ? 3 : 5, '#4b5566');
  };
  const rungs = (g, m, P, l, o = {}) => { const {small} = m, n = round(l), x0 = P.cx - P.k * (o.w ?? n + .3); for (let q = -n; q <= n; q++) { const y = P(0, q)[1], hit = o.on === q; pen.line(g, [[x0, y], [P.cx + P.k * (o.w2 ?? 0), y]], hit ? ZC : 'rgba(35,96,196,.3)', hit ? (small ? 2.6 : 4) : small ? 1.4 : 2); if (o.t !== 0) say(g, m, `${num(q)}${q ? 'ħ' : ''}`, x0 - (small ? 7 : 11), y, {al: 'right', c: hit ? ZC : '#6f86b0', px: 16}); } };
  /* 축에서 잰 각 */
  const wedge = (g, m, P, a, R, c, t) => { const n = 24, q = Array.from({length: n + 1}, (_, i) => { const v = a * RAD * i / n; return [P.cx + R * sin(v), P.cy - R * cos(v)]; }); pen.area(g, [[P.cx, P.cy], ...q], 'rgba(31,127,76,.16)'); pen.line(g, q, c, m.small ? 2 : 3.2); if (t) { const v = (a + 24) * RAD, d = R + (m.small ? 6 : 12); pill(g, m, t, P.cx + d * sin(v), P.cy - d * cos(v), c, {px: 17, al: 'left'}); } };
  const TURN = ['도는 게 아니라 옆 방향이 안 정해진 거예요', '화살 여러 개는 도는 모습이 아니라, 옆 방향이 정해지지 않았다는 뜻이에요'];
  const note = (g, m, R, y = R.y + R.h - (m.small ? 8 : 12)) => say(g, m, TURN[R.w > 560 ? 1 : 0], R.x + R.w / 2, y);

  /* 1-1. 가장 위로 세운 l = 1 */
  const guess = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 6 : m.t, Q = {...R, y: R.y + (small ? 4 : 10), h: R.h - (small ? 22 : 44)}, L = M.len(1), P = stage(Q, L, {py: .75});
    shell(g, m, P, L); axis(g, m, P, L, undefined, -1);
    if (!done) { const a = still ? 60 : key(t, [[0, 88], [1, 88], [3.4, 4], [5, 4], [7.4, 88]]), O = P(0, 0), e = P(0, L * cos(a * RAD), L * sin(a * RAD)); pen.arrow(g, O[0], O[1], e[0], e[1], EC, small ? 4 : 7); pen.dot(g, O[0], O[1], small ? 3 : 5, '#4b5566'); pen.text(g, '?', P.cx - P.k * .75, P.cy - P.k * .6, small ? 30 : 56, {c: EC, w: 700, halo: 0}); say(g, m, '화살 = 각운동량', R.x + R.w / 2, R.y + R.h - (small ? 8 : 12)); return; }
    const u = still ? 1 : ease(t / 1.6), a = mix(88, 45, u), fan = still ? 1 : clamp((t - 2) / 2.2, 0, 1); cone(g, m, P, L * cos(a * RAD), L * sin(a * RAD), {fan}); if (u > .98) { wedge(g, m, P, 45, P.k * .42, AC, '45°'); const p = P(PI, 1, 1.5), q = P(0, 1, 1); pen.line(g, [p, q], ZC, small ? 1.8 : 2.6, [5, 4]); pill(g, m, '위쪽 성분 1ħ', p[0] - (small ? 2 : 6), p[1], ZC, {al: 'right'}); pill(g, m, '길이 1.41ħ', q[0] + (small ? 10 : 18), q[1] - (small ? 2 : 4), EC, {al: 'left'}); } note(g, m, R);
  };
  /* 1-2. 열두 번 재기 */
  const SEQ = [1, -2, 0, 2, -1, 0, 1, 2, -1, -2, 1, 0];
  const bins = (g, m, Q, seq, n, o) => {
    /* 재어 나온 값마다 공을 쌓는다 */
    const {small} = m, l = o.l, px = small ? 13 : 15, y1 = Q.y + Q.h - (small ? 24 : 42), y0 = Q.y + (small ? 26 : 48), dx = Q.w / (2 * l + 2), X = v => Q.x + Q.w / 2 + v * dx, d = min(dx * .82, (y1 - y0) / (o.rows || 6)), B = {};
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, o.t, Q.x + Q.w / 2, Q.y + (small ? 13 : 25), {halo: 0, c: o.c, px: 16}); pen.line(g, [[Q.x + (small ? 8 : 16), y1], [Q.x + Q.w - (small ? 8 : 16), y1]], '#9aa6b5', 1.8);
    for (let v = -l; v <= l; v++) say(g, m, `${num(v)}${v && !small ? 'ħ' : ''}`, X(v), y1 + (small ? 11 : 19), {halo: 0, px, c: o.c});
    for (let i = 0; i < min(seq.length, Math.ceil(n)); i++) { const v = seq[i], h = B[v] = (B[v] || 0) + 1, u = ease((n - i) * (o.fast || 2)), y = y1 - d * (h - .5); faint(g, o.al ?? 1, () => pen.ball(g, X(v), mix(y0 + d * .3, y, u), d * .44, o.c)); }
  };
  const rung = (g, m) => {
    const {small} = m, [L, Q] = split(m, .58), D = .72, T = SEQ.length * D + 3, t = still ? 20 : m.t % T, n = still ? 12 : clamp(t / D, 0, 12), i = min(11, floor(n)), z = SEQ[i], al = still ? 1 : 1 - ease((t - T + .6) / .5), V = {...L, y: L.y + (small ? 6 : 12), h: L.h - (small ? 28 : 50)}, P = stage(V, M.len(2), {at: .54});
    axis(g, m, P, M.len(2), 'z'); shell(g, m, P, M.len(2)); rungs(g, m, P, 2, {on: z}); faint(g, still ? 1 : clamp((t - i * D) / .2, .25, 1), () => cone(g, m, P, z, M.side(2, z), {main: z || 1})); say(g, m, small ? '고루 섞인 원자를 하나씩' : '방향이 고루 섞인 원자를 하나씩 재요', L.x + L.w / 2, L.y + L.h - (small ? 8 : 12));
    bins(g, m, Q, SEQ, n, {l: 2, t: small ? '재어 나온 값' : '열두 번 재어 나온 z 성분', c: ZC, al, rows: 5});
  };
  /* 1-3. 왜 √(l(l+1)) 인가 */
  const why = (g, m) => {
    const {small} = m, [A, B] = split(m, .6), t = still ? 7 : m.t % 9.5, u = ease((t - 1.6) / 1.4), al = still ? 1 : 1 - ease((t - 9) / .45), y1 = A.y + A.h - (small ? 26 : 46), y0 = A.y + (small ? 40 : 62), q = (y1 - y0) / 4, dx = A.w / 5.6, w = dx * .62, X = i => A.x + A.w / 2 + i * dx;
    card(g, A.x, A.y, A.w, A.h); say(g, m, u > .5 ? '고르게 펴면 2' : 'z 성분의 제곱', A.x + A.w / 2, A.y + (small ? 14 : 27), {halo: 0, c: ZC, px: 16}); pen.line(g, [[A.x + 10, y1], [A.x + A.w - 10, y1]], '#9aa6b5', 1.8);
    faint(g, al, () => { for (let v = -2; v <= 2; v++) { const h = mix(v * v, 2, u) * q; pen.box(g, X(v) - w / 2, y1 - h, w, h, 3, 'rgba(35,96,196,.8)'); if (u < .02 || u > .98) say(g, m, u > .5 ? '2' : `${v * v}`, X(v), y1 - h - (small ? 9 : 15), {halo: 0, c: ZC, px: 16}); } });
    for (let v = -2; v <= 2; v++) say(g, m, `${num(v)}${v ? 'ħ' : ''}`, X(v), y1 + (small ? 12 : 20), {halo: 0});
    const cx = B.x + B.w * .5, Y1 = B.y + B.h - (small ? 26 : 46), K = (Y1 - B.y - (small ? 42 : 74)) / 6, W = min(B.w * .42, small ? 50 : 96), CO = ['rgba(35,96,196,.8)', '#8d7cc4', '#b9a2d6']; card(g, B.x, B.y, B.w, B.h); say(g, m, small ? '크기의 제곱' : '세 방향을 더하면 크기의 제곱', cx, B.y + (small ? 14 : 27), {halo: 0, c: EC, px: 16}); pen.line(g, [[B.x + 10, Y1], [B.x + B.w - 10, Y1]], '#9aa6b5', 1.8);
    ['z', 'x', 'y'].forEach((n, i) => faint(g, al * clamp((t - 3.2 - .6 * i) / .4, 0, 1), () => { const y = Y1 - K * 2 * (i + 1); pen.box(g, cx - W / 2, y, W, K * 2 - 2, 3, CO[i]); pen.text(g, `${n} 2`, cx, y + K, small ? 13 : 16, {c: i === 2 ? C.ink : '#fff', w: 600, halo: 0}); }));
    faint(g, al * clamp((t - 5) / .4, 0, 1), () => say(g, m, small ? '6 → √6 = 2.45ħ' : '합 6 → 크기 √6 = 2.45ħ', cx, Y1 + (small ? 13 : 22), {halo: 0, c: EC, px: 17}));
  };
  /* 1-4. 가장 높이 올려도 */
  const lean = (g, m) => {
    const {small} = m, R = room(m), t = still ? 7 : m.t % 9, z = still ? 2 : [-2, -1, 0, 1, 2][clamp(floor(t / .8), 0, 4)], on = still ? 1 : ease((t - 4) / .6), V = {...R, y: R.y + (small ? 6 : 12), h: R.h - (small ? 26 : 50)}, P = stage(V, M.len(2)), e = P(0, M.len(2));
    axis(g, m, P, M.len(2)); shell(g, m, P, M.len(2)); rungs(g, m, P, 2, {on: z}); faint(g, still ? 1 : clamp(((z === 2 ? min(t - 3.2, 1) : t % .8)) / .2, .25, 1), () => cone(g, m, P, z, M.side(2, z)));
    faint(g, on, () => { const a = P(0, 2), x = P.cx - P.k * 1.05; pen.span(g, x, a[1], x, P.cy - P.k * M.len(2), C.red, small ? 2 : 3, small ? 3 : 6); pen.line(g, [[P.cx, P.cy - P.k * M.len(2)], [x, P.cy - P.k * M.len(2)]], C.red + '90', 1.4, [4, 4]); pill(g, m, '0.45ħ 모자라요', x - (small ? 6 : 12), P.cy - P.k * M.len(2) - (small ? 5 : 10), C.red, {al: 'right'}); wedge(g, m, P, M.tilt(2, 2), P.k * .85, AC, '35°'); }); note(g, m, R);
  };
  /* 1-5. 옆 성분을 재면 */
  const XS = [0, 1, -1, 0, 0, 1, -1, 2, 0, -1, 1, 0, -2, 1, 0, -1], YS = [-1, 0, 1, 0, -1, 0, 2, 1, 0, -1, 0, 1, 0, -2, 1, -1];
  const rest = (g, m) => {
    const {small} = m, [L, S] = split(m, small ? .4 : .42), T = 9.6, t = still ? 8 : m.t % T, n = still ? 16 : clamp((t - .4) / .36, 0, 16), al = still ? 1 : 1 - ease((t - 9) / .5), P = stage({...L, h: L.h - (small ? 30 : 54)}, M.len(2), {py: 1.1}), h = (S.h - (small ? 5 : 12)) / 2; axis(g, m, P, M.len(2), 'z'); shell(g, m, P, M.len(2)); cone(g, m, P, 2, M.side(2, 2), {main: 0}); pill(g, m, 'z 성분 2ħ', L.x + L.w / 2, P(0, -1.35)[1], ZC); say(g, m, small ? '옆 방향은 안 정해짐' : '도는 게 아니라 안 정해진 거예요', L.x + L.w / 2, L.y + L.h - (small ? 10 : 16));
    const wd = small ? S.w : S.w; [[XS, 'x 성분', SC], [YS, 'y 성분', '#8a5a9a']].forEach(([q, s, c], i) => { const B = {x: S.x + (small ? i * (S.w / 2 + 2.5) : 0), y: S.y + (small ? 0 : i * (h + 12)), w: small ? S.w / 2 - 2.5 : wd, h: small ? S.h : h}; bins(g, m, B, q, n, {l: 2, t: small ? s : `${s}을 잰 값`, c, al, rows: small ? 9 : 6.2}); });
  };
  /* 1-6. 구면 조화 함수: 공의 색. 공을 세로 축으로 돌려 가며 본다 */
  const N = 76, BALL = {};
  const face = (l, m0) => BALL[l + ',' + m0] || (BALL[l + ',' + m0] = (() => {
    const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d', {willReadFrequently: true}), im = q.createImageData(N, N), pc = new Float32Array(N * N), ps = new Float32Array(N * N), sh = new Float32Array(N * N), ce = cos(22 * RAD), se = sin(22 * RAD); let top = 1e-9;
    for (let x = -1; x <= 1; x += .005) top = max(top, abs(M.theta(l, m0, x)));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let u = (i + .5) / N * 2.04 - 1.02, v = 1.02 - (j + .5) / N * 2.04; const r = hypot(u, v); if (r > 1) { u /= r; v /= r; } const w = sqrt(max(0, 1 - u * u - v * v)), z = v * ce + w * se, s = v * se - w * ce, k = j * N + i; const t = M.theta(l, m0, clamp(z, -1, 1)) / top, f = m0 * Math.atan2(s, u); pc[k] = t * cos(f); ps[k] = t * sin(f); sh[k] = .8 + .2 * w; }
    return {c, q, im, pc, ps, sh, a: null};
  })());
  const globe = (g, m, l, m0, cx, cy, R, a) => {
    const F = face(l, m0), {data} = F.im, {small} = m, now = m0 * a; if (F.a !== now) { F.a = now; const ca = cos(now), sa = sin(now); for (let k = 0; k < N * N; k++) { const v = F.pc[k] * ca + F.ps[k] * sa, q = sqrt(abs(v) * sqrt(abs(v))), s = F.sh[k], c = v > 0 ? [35, 96, 196] : [238, 128, 40]; data[4 * k] = s * (250 + (c[0] - 250) * q); data[4 * k + 1] = s * (249 + (c[1] - 249) * q); data[4 * k + 2] = s * (252 + (c[2] - 252) * q); data[4 * k + 3] = 255; } F.q.putImageData(F.im, 0, 0); }
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(F.c, cx - R * 1.02, cy - R * 1.02, R * 2.04, R * 2.04); g.restore();
    const ce = cos(22 * RAD), se = sin(22 * RAD), pt = (x, f) => { const r = sqrt(max(0, 1 - x * x)), s = r * sin(f); return [cx + R * r * cos(f), cy - R * (x * ce + s * se), x * se - s * ce]; };
    const run = f => { let q = []; for (let i = 0; i <= 72; i++) { const p = f(i / 72); if (p[2] > -.01) q.push(p); else { if (q.length > 1) pen.line(g, q, C.ink, small ? 1.8 : 3); q = []; } } if (q.length > 1) pen.line(g, q, C.ink, small ? 1.8 : 3); };
    for (const x of F.cones || (F.cones = M.cones(l, m0))) run(k => pt(x, TAU * k + PI / 2)); for (let k = 0; k < 2 * abs(m0); k++) { const f = a + (PI / 2 + PI * k) / abs(m0); run(q => pt(cos(PI * q), f)); }
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = 'rgba(60,70,100,.55)'; g.lineWidth = small ? 1.2 : 2; g.stroke();
  };
  const SPIN = m => (still ? .5 : m.t * .55);
  const nodes = (g, m) => {
    const {small} = m, R = room(m), W = R.w / 3, r = min(W * .42, R.h * .3), cy = R.y + R.h * .46;
    for (let i = 0; i < 3; i++) { const x = R.x + W * (i + .5); globe(g, m, 2, i, x, cy, r, SPIN(m)); pill(g, m, `m = ${i}`, x, cy - r - (small ? 18 : 30), ZC, {px: 17}); say(g, m, small ? `가로 ${2 - i}, 세로 ${i}` : `가로 마디 ${2 - i}, 세로 마디 ${i}`, x, cy + r + (small ? 16 : 28), {px: 16, c: C.ink}); }
    say(g, m, small ? '공은 둘러보려고 돌려요' : '파랑과 주황은 ψ의 부호예요. 공은 둘러보려고 돌려요', R.x + R.w / 2, R.y + R.h - (small ? 8 : 12));
  };
  /* 1-7. 바꿔 보기 */
  const freeP = m => { const [L] = split(m, .6), l = max(0, m.s.l); return stage({...L, y: L.y + (m.small ? 6 : 12), h: L.h - (m.small ? 28 : 52)}, max(M.len(l), 1.2), {at: .53, py: l > 2 ? 1.1 : .8}); };
  const freeM = m => { const l = max(0, m.s.l); return {l, z: clamp(m.s.m, -l, l)}; };
  const free = (g, m) => {
    const {small} = m, [L, Q] = split(m, .6), P = freeP(m), {l, z} = freeM(m), n = round(l), v = M.fit(l, z), R = M.len(l); axis(g, m, P, max(R, 1.2), 'z'); shell(g, m, P, R); rungs(g, m, P, l, {on: v, t: small && n > 3 ? 0 : 1}); cone(g, m, P, z, M.side(l, z), {main: n ? 1 : 0}); if (n) { const a = M.tilt(l, z); if (a > 3) wedge(g, m, P, a, P.k * R * .3, AC); const e = P(0, z, M.side(l, z)); pen.knob(g, e[0], e[1], ZC, 'y', m.hot === 'm' || m.hold === 'm', small ? 10 : 13); }
    say(g, m, !n ? '화살의 길이가 0이에요' : small ? '옆 방향은 안 정해져요' : '도는 게 아니라 옆 방향이 안 정해진 거예요', L.x + L.w / 2, L.y + L.h - (small ? 8 : 12)); card(g, Q.x, Q.y, Q.w, Q.h); const r = min(Q.w * .38, Q.h * .3); say(g, m, `l${NB}=${NB}${n}, m${NB}=${NB}${num(v)}`, Q.x + Q.w / 2, Q.y + (small ? 15 : 30), {halo: 0, c: C.ink, px: 17}); globe(g, m, n, abs(v), Q.x + Q.w / 2, Q.y + Q.h * .49, r, SPIN(m)); say(g, m, `마디 ${n}개`, Q.x + Q.w / 2, Q.y + Q.h - (small ? 30 : 54), {halo: 0, c: C.ink, px: 16}); say(g, m, small ? '둘러보는 중' : '공은 둘러보려고 돌려요', Q.x + Q.w / 2, Q.y + Q.h - (small ? 12 : 24), {halo: 0});
  };
  /* 문제 1: 30° */
  const tune = (g, m) => {
    const {small, ui} = m, R = room(m), P = (() => { const l = max(1, m.s.l); return stage({...R, y: R.y + (small ? 6 : 12), h: R.h - (small ? 12 : 30)}, M.len(l), {py: .9}); })(), {l, z} = freeM(m), L = max(M.len(l), .01), n = round(l), go = !ui.wait, a = M.tilt(l, z), A = P.k * max(L, 1.4); axis(g, m, P, max(L, 1.4), undefined, -1); shell(g, m, P, L); rungs(g, m, P, l, {on: M.fit(l, z), t: small && n > 3 ? 0 : 1});
    pen.line(g, [[P.cx, P.cy], [P.cx + A * 1.08 * sin(30 * RAD), P.cy - A * 1.08 * cos(30 * RAD)]], AC, small ? 2 : 3, [7, 6]); const bob = still || go ? 0 : sin(m.t * 2.2); faint(g, 1, () => cone(g, m, P, z, M.side(l, z), {main: n ? 1 : 0, fan: still || go ? 1 : .55 + .45 * bob})); say(g, m, '30°', P.cx + A * 1.2 * sin(30 * RAD), P.cy - A * 1.13 * cos(30 * RAD) - (small ? 2 : 4), {c: AC, px: 18, al: 'left'});
    if (go && n) wedge(g, m, P, a * (still ? 1 : ease(m.t / .9)), P.k * L * .36, EC); pill(g, m, go ? `기운 각 ${num(a, 0)}°` : '기운 각 ?', R.x + R.w - (small ? 62 : 110), R.y + R.h - (small ? 22 : 40), EC, {px: 18});
  };
  /* 문제 2: 길이 √12 */
  const howMany = (g, m, done) => {
    const {small} = m, R = room(m), P = stage({...R, y: R.y + (small ? 6 : 12), h: R.h - (small ? 14 : 30)}, M.len(3)), t = still ? 9 : m.t; axis(g, m, P, M.len(3), undefined, -1); shell(g, m, P, M.len(3));
    if (!done) { const a = still ? 65 : 90 - 84 * sin(t * .9), L = M.len(3), O = P(0, 0), e = [O[0] + P.k * L * sin(a * RAD), O[1] - P.k * L * cos(a * RAD)]; pen.arrow(g, O[0], O[1], e[0], e[1], EC, small ? 4 : 7); pen.dot(g, O[0], O[1], small ? 3 : 5, '#4b5566'); pill(g, m, '크기 √12 ħ', P.cx - P.k * 3.2, P.cy, EC, {px: 18, al: 'right'}); return; }
    const k = still ? 7 : clamp(t / .5, 0, 7), n = min(6, floor(k)); rungs(g, m, P, 3, {on: n - 3}); for (let i = 0; i < min(7, Math.ceil(k)); i++) { const z = i - 3, e = P(0, z, M.side(3, z)), O = P(0, 0); faint(g, i === n ? 1 : .5, () => pen.arrow(g, O[0], O[1], e[0], e[1], EC, small ? 3 : 5)); } pill(g, m, `${min(7, n + 1)}가지`, R.x + R.w - (small ? 50 : 100), R.y + R.h / 2, ZC, {px: 18});
  };
  /* 문제 3: 큰 l */
  const BIG = [1, 2, 3, 5, 10, 30, 100];
  const limit = (g, m, done) => {
    const {small} = m, R = room(m), P = stage({...R, y: R.y + (small ? 6 : 12), h: R.h - (small ? 26 : 50)}, 1, {px: .6, py: .35}), t = still ? 9 : m.t, D = 1, i = done ? (still ? 6 : min(6, floor((t % 10) / D))) : 0, l = BIG[i], a = M.tilt(l, l) * RAD; shell(g, m, P, 1); { const b = P(0, 1.1), q = P(0, -1); pen.arrow(g, q[0], q[1], b[0], b[1], '#8f98a8', small ? 1.8 : 2.8); }
    const f = done || still ? 1 : .55 + .45 * sin(t * 1.6); cone(g, m, P, cos(a), sin(a), {fan: f}); wedge(g, m, P, a / RAD, P.k * .4, AC); pill(g, m, `l = m = ${l}`, P.cx - P.k * 1.15, P.cy - P.k * .55, LC, {px: 18, al: 'right'}); pill(g, m, done || i === 0 ? `${num(a / RAD, a / RAD < 10 ? 1 : 0)}°` : '?', P.cx + P.k * 1.15, P.cy - P.k * .55, AC, {px: 18, al: 'left'}); say(g, m, '화살의 길이는 같게 맞춰 그렸어요', R.x + R.w / 2, R.y + R.h - (small ? 8 : 12));
  };

  const lOf = s => max(0, round(s.l)), zOf = s => M.fit(lOf(s), s.m), sq = s => (lOf(s) ? `√(${lOf(s)} × ${lOf(s) + 1})` : '√0');
  const arrowPart = {
    k: '원뿔', nick: '원뿔 위의 화살',
    s: {l: 2, m: 2}, b: {l: 1, m: 1}, act: 'm', cols: '1fr 1.1fr 1.15fr',
    n: {
      l: {i: 1, at: [0, 0], n: '각운동량 양자수 l', u: '', min: 0, max: 4, step: 1, c: LC, tag: () => ''},
      m: {i: 1, at: [0, 1], n: '자기 양자수 m', u: '', min: -4, max: 4, step: 1, x0: -4, c: ZC, tag: () => ''},
      L: {at: [1, 0], n: '각운동량의 크기', u: 'ħ', d: 2, c: EC, f: s => M.len(lOf(s)), lo: () => 0, hi: () => 4.8, e: s => tint(LC, sq(s)) + ' ħ'},
      z: {at: [1, 1], n: '한 방향 성분', u: 'ħ', d: 0, c: ZC, tag: () => '', f: s => zOf(s), lo: () => -4.4, hi: () => 4.4, e: s => `${tint(ZC, num(zOf(s)))} × ħ`},
      a: {at: [2, .5], n: '축에서 기운 각', u: '°', un: s => (lOf(s) ? '°' : ''), d: 0, c: AC, tag: () => '', f: s => M.tilt(lOf(s), zOf(s)), fmt: (x, s) => (lOf(s) ? num(x, 0) : '없음'), lo: () => 0, hi: () => 180, e: s => (lOf(s) ? `cos θ = ${tint(ZC, num(zOf(s)))} ÷ ${tint(EC, num(M.len(lOf(s)), 2))}` : '화살의 길이가 0')},
    },
    l: [['l', 'L', '√(l(l + 1))'], ['m', 'z', 'm배'], ['L', 'a'], ['z', 'a', '크기에 견준 비']],
    tick(m) { if (!m.tw && abs(m.s.m) > round(m.s.l)) m.set({m: M.fit(m.s.l, m.s.m)}, m.act); },
    touch(m) { if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.free || round(m.s.l) < 1) return []; const P = freeP(m), {l, z} = freeM(m), e = P(0, z, M.side(l, z)); return [{id: 'm', x: e[0], y: e[1], r: m.small ? 30 : 42}]; },
    pull(m, id, x, y) { const P = freeP(m); m.set({m: M.fit(m.s.l, (P.cy - y) / (P.k * CE))}, 'm'); },
    steps: [
      {
        k: '예상', h: '각운동량을 가장 위쪽으로<br>세우면 어디를 향할까요?', p: '전자가 도는 정도를 화살 하나로 나타냈어요. 화살이 길수록 각운동량이 커요. l = 1인 전자에서 위쪽 성분이 가장 큰 상태를 골랐어요.',
        s: {l: 1, m: 1}, show: [], fix: 1, ui: {guess: 1}, ask: ['축과 나란하다', '축에서 45° 기운다', '옆으로 눕는다'],
        a: {h: '가장 세워도<br>45°나 기울어 있어요', show: [], ui: {guess: 2}, p: ['나란하지 않아요. 위쪽 성분은 1ħ인데 화살의 길이는 1.41ħ예요. 남는 길이만큼 옆으로 기울어요.', '맞아요. 위쪽 성분은 1ħ인데 화살의 길이는 1.41ħ예요. 남는 길이만큼 옆으로 기울어요.', '위쪽 성분이 1ħ이니 눕지는 않아요. 하지만 길이가 1.41ħ라 다 서지도 못해요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '눈금', h: 'z 성분은<br>다섯 값만 나와요', p: 'l = 2인 원자를 하나씩 재면 <b>−2ħ부터 2ħ까지 1ħ 간격</b>으로만 나와요. 그 사이 값은 나오지 않아요. 나올 수 있는 값은 언제나 2l + 1가지예요.',
        s: {l: 2, m: 2}, b: {l: 2, m: 0}, show: ['l', 'm', 'z'], lit: ['m', 'z'], fix: 1, ui: {rung: 1},
      },
      {
        k: '크기', h: '크기의 제곱은 z 성분<br>제곱 평균의 세 배예요', p: '다섯 값을 제곱하면 4, 1, 0, 1, 4이고 평균은 2예요. 어느 방향이나 똑같으니 x와 y도 2씩이에요. 더하면 6, 바로 <b>l(l + 1)</b>이에요.',
        s: {l: 2, m: 2}, b: {l: 1, m: 1}, act: 'l', show: ['l', 'm', 'z', 'L'], lit: ['l', 'L'], fix: 1, ui: {why: 1},
      },
      {
        k: '기울기', h: '가장 높이 올려도<br>35° 기울어 있어요', p: '화살의 길이는 2.45ħ인데 z 성분은 2ħ까지만 올라가요. 그래서 화살 끝은 꼭대기에 닿지 못하고 고리 위의 어딘가에 있어요.',
        s: {l: 2, m: 2}, b: {l: 1, m: 1}, show: ['l', 'm', 'z', 'L', 'a'], lit: ['L', 'z', 'a'], fix: 1, ui: {lean: 1},
      },
      {
        k: '나머지', h: 'z 성분이 정해지면<br>x와 y는 정해지지 않아요', p: '똑같이 준비한 원자에서 x 성분을 재면 잴 때마다 달라요. 화살이 z축에 나란하다면 x와 y가 모두 0으로 정해져 버려요. 셋이 한꺼번에 정해질 수 없어서 늘 기울어 있어요.',
        s: {l: 2, m: 2}, b: {l: 1, m: 1}, show: ['l', 'm', 'z', 'L', 'a'], lit: ['z', 'a'], fix: 1, ui: {rest: 1},
      },
      {
        k: '모양', h: '파동의 마디는<br>언제나 l개예요', p: '전자의 파동을 방향마다 칠했어요. 파랑과 주황은 부호이고, 검은 선이 0이 되는 마디예요. 세로 마디가 |m|개, 가로 마디가 l − |m|개예요. 이 모양이 <b>구면 조화 함수</b>이고, 실수부만 그렸어요.',
        s: {l: 2, m: 1}, b: {l: 2, m: 0}, show: ['l', 'm', 'z', 'L', 'a'], lit: ['l', 'm'], fix: 1, ui: {nodes: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (lOf(s) ? `z 성분이 ${num(zOf(s))}${zOf(s) ? 'ħ' : ''}이면<br>축에서 ${num(M.tilt(lOf(s), zOf(s)), 0)}° 기울어요` : 'l = 0이면 화살이 없고<br>어느 방향이나 똑같아요'), p: '화살 끝의 손잡이를 위아래로 끌거나 막대로 바꿔 보세요. <b>L² = l(l + 1)ħ², L<sub>z</sub> = mħ</b>',
        s: {l: 2, m: 1}, b: {l: 1, m: 1}, act: 'm', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '축에서 꼭 30° 기운<br>화살을 만들어 보세요', p: '초록 점선이 30°예요. l과 m을 골라 화살을 점선에 맞춰 보세요.',
            s: {l: 2, m: 1}, b: {l: 2, m: 1}, act: 'm', show: ['l', 'm'], lit: ['l', 'm'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '각 재기', throw: () => 1.2,
            ok: ({s}) => lOf(s) === 3 && zOf(s) === 3, yes: '맞았어요. l = 3, m = 3이에요', yp: 'cos θ = 3 ÷ √(3 × 4) = 0.866이라 꼭 30°예요. l = 2에서는 가장 세워도 35°였어요.',
            no: ({s}) => (!lOf(s) ? 'l = 0이면 화살이 없어요.' : M.tilt(lOf(s), zOf(s)) > 30 ? `${num(M.tilt(lOf(s), zOf(s)), 0)}°라 너무 기울었어요. 더 세울 수 있는 l을 찾아보세요.` : `${num(M.tilt(lOf(s), zOf(s)), 0)}°라 너무 섰어요.`),
          },
          {
            h: '크기가 √12 ħ이면 z 성분은<br>몇 가지가 나올까요?', p: '각운동량의 크기만 알고 있어요. z 성분을 재면 나올 수 있는 값을 모두 세어 보세요.',
            s: {l: 3, m: 3}, b: {l: 3, m: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {many: 1}, after: {many: 2}, then: m => { m.t = 0; }, ask: ['3가지', '6가지', '7가지'], ok: 2,
            yes: '맞았어요. 7가지예요', yp: 'l(l + 1) = 12이므로 l = 3이에요. m은 −3부터 3까지라 2 × 3 + 1 = 7가지예요.',
            why: ['l은 맞게 구했어요. 아래쪽을 향하는 값과 0도 있어요.', '위와 아래를 셌지만 하나가 빠졌어요. 성분이 0인 때도 있어요.', ''],
          },
          {
            h: 'l이 아주 커지면<br>가장 작은 각은 어떻게 될까요?', p: 'l = 1에서는 가장 세워도 45°였어요. l = m = 100이면 어떨까요?',
            s: {l: 1, m: 1}, b: {l: 1, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {limit: 1}, after: {limit: 2}, then: m => { m.t = 0; }, ask: ['그대로 45°다', '0°에 가까워진다', '90°에 가까워진다'], ok: 1,
            yes: '맞았어요. 5.7°까지 줄어요', yp: 'cos θ = √(l ÷ (l + 1))이라 l이 클수록 1에 다가가요. 팽이처럼 l이 엄청나게 크면 축에 나란해 보여요.',
            why: ['l = 2에서는 35°였어요. 벌써 줄었지요?', '', '크기 √(l(l + 1))와 가장 큰 성분 l의 비를 생각해 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.guess) guess(g, m, ui.guess > 1);
      else if (ui.rung) rung(g, m);
      else if (ui.why) why(g, m);
      else if (ui.lean) lean(g, m);
      else if (ui.rest) rest(g, m);
      else if (ui.nodes) nodes(g, m);
      else if (ui.tune) tune(g, m);
      else if (ui.many) howMany(g, m, ui.many > 1);
      else if (ui.limit) limit(g, m, ui.limit > 1);
      else free(g, m);
      veil(g, m, BG);
    },
  };

  /* ══ 2. 도는 분자 ══ 거리는 nm, 진동수는 GHz */
  const R0 = .113, I0 = M.inertia(R0), OX = '#cf4436', CX = '#4b5566', RC = C.green;
  /* 두 원자가 질량 중심을 가운데 두고 돈다. k 는 1 nm 의 픽셀 */
  const atom = (g, x, y, r, c, hi) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.1); q.addColorStop(0, hi); q.addColorStop(.75, c); q.addColorStop(1, c); pen.dot(g, x, y, r, q); };
  const mol = (g, m, cx, cy, k, r, a, o = {}) => {
    const {small} = m, wc = (o.mc || 12), fc = 16 / (16 + wc), fo = 1 - fc, p = [cx - k * r * fc * cos(a), cy + k * r * fc * sin(a)], q = [cx + k * r * fo * cos(a), cy - k * r * fo * sin(a)], ra = k * .034;
    if (o.ring !== 0) for (const R of [fc, fo]) { g.beginPath(); g.arc(cx, cy, k * r * R, 0, 7); g.strokeStyle = 'rgba(70,84,120,.22)'; g.lineWidth = small ? 1.2 : 2; g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]); }
    pen.line(g, [p, q], '#a9b2c0', small ? 6 : 12); pen.line(g, [p, q], '#d5dae2', small ? 2.4 : 5); atom(g, p[0], p[1], ra, CX, '#8b96a8'); atom(g, q[0], q[1], ra * .94, OX, '#f08a7c'); pen.text(g, o.mc === 13 ? '¹³C' : 'C', p[0], p[1], max(13, ra * .7), {c: '#fff', w: 700, halo: 0}); pen.text(g, 'O', q[0], q[1], max(13, ra * .7), {c: '#fff', w: 700, halo: 0});
    if (o.cm) { pen.dot(g, cx, cy, small ? 3.4 : 6, '#fff'); pen.dot(g, cx, cy, small ? 2.2 : 4, RC); }
    return {p, q, ra};
  };
  const scaleOf = (Q, r) => min(Q.w, Q.h) / (2 * (r * .5714 + .036));
  const spinRate = (l, I) => .8 * M.len(l) * I0 / I;
  const SLOW = '실제보다 아주 느리게, 고전적으로 그렸어요', SLOWS = '아주 느리게 그렸어요';
  /* 에너지 칸: 세로는 l(l+1) */
  const stairs = (g, m, Q, top, o = {}) => {
    const {small} = m, y1 = Q.y + Q.h - (small ? 18 : 34), y0 = Q.y + (small ? 32 : 58), Y = e => y1 - (y1 - y0) * e / (top * (top + 1)), x0 = Q.x + Q.w * (o.a ?? .3), x1 = Q.x + Q.w * (o.b ?? .74);
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, o.t || '도는 에너지', Q.x + (small ? 8 : 16), Q.y + (small ? 13 : 26), {al: 'left', c: EC, halo: 0, px: 16});
    return {Y, x0, x1, y0, y1, step: (l, c = '#4a5570', al = 1, t = 1) => faint(g, al, () => { const y = Y(l * (l + 1)); pen.line(g, [[x0, y], [x1, y]], c, small ? 2.6 : 4.6); if (t) say(g, m, small ? `${l}` : `l = ${l}`, x0 - (small ? 7 : 12), y, {al: 'right', c, halo: 0}); })};
  };
  const gapArrow = (g, m, D, l, c, t, al = 1) => faint(g, al, () => { const a = D.Y(l * (l + 1)), b = D.Y((l + 1) * (l + 2)), x = D.x0 + (D.x1 - D.x0) * (.28 + .14 * l); pen.arrow(g, x, a, x, b, c, m.small ? 2 : 3.6); if (t) say(g, m, t, D.x1 + (m.small ? 6 : 12), (a + b) / 2, {al: 'left', c, halo: 0, px: 16}); });
  /* 진동수 축 */
  const axisF = (g, m, Q, top, o = {}) => {
    const {small} = m, px = small ? 13 : 15, y1 = Q.y + Q.h - (small ? 36 : 64), y0 = Q.y + (small ? 32 : 60), X = f => Q.x + Q.w * (o.l ?? .07) + Q.w * (.93 - (o.l ?? .07)) * f / top;
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, o.t || '흡수하는 전파', Q.x + (small ? 8 : 16), Q.y + (small ? 13 : 26), {al: 'left', c: FC, halo: 0, px: 16}); pen.line(g, [[X(0), y1], [X(top), y1]], '#9aa6b5', 1.8);
    for (let f = 0; f <= top + 1; f += o.d || 100) { pen.line(g, [[X(f), y1], [X(f), y1 + 5]], '#9aa6b5', 1.6); say(g, m, `${f}`, X(f), y1 + (small ? 12 : 20), {halo: 0, px}); } say(g, m, '진동수 (GHz)', X(top / 2), y1 + (small ? 27 : 46), {halo: 0, px});
    return {X, y0, y1, tip: (f, h, t, c = FC) => say(g, m, t, max(X(f), Q.x + (small ? 22 : 38)), y1 - (y1 - y0) * h - (small ? 10 : 17), {c, px: 16, halo: 3}), peak: (f, h, c, al = 1, w = small ? 3 : 5) => { if (f <= top * 1.02) faint(g, al, () => pen.line(g, [[X(f), y1], [X(f), y1 - (y1 - y0) * h]], c, w)); }};
  };

  /* 2-1. 칸의 간격 */
  const askGap = (g, m, done) => {
    const {small, mem} = m, [L, Q] = split(m, .48), t = still ? 9 : m.t, V = {...L, h: L.h - (small ? 18 : 30)}; mem.w = spinRate(done ? 2 : 1, I0); mol(g, m, V.x + V.w / 2, V.y + V.h / 2, scaleOf(V, R0) * .94, R0, mem.ph || 0); say(g, m, small ? SLOWS : SLOW, L.x + L.w / 2, L.y + L.h - (small ? 8 : 12)); const D = stairs(g, m, Q, 4, {t: done ? (small ? '에너지 (ħ²/2I)' : '도는 에너지 (단위 ħ²/2I)') : ''});
    if (!done) { D.step(0); D.step(1); const u = still ? .5 : .5 + .5 * sin(t * 1.3), y = D.Y(mix(4, 18, u)); pen.line(g, [[D.x0, y], [D.x1, y]], EC, small ? 2.6 : 4.6, [8, 7]); pen.text(g, '?', (D.x0 + D.x1) / 2, y - (small ? 15 : 28), small ? 24 : 42, {c: EC, w: 700, halo: 0}); return; }
    for (let l = 0; l < 5; l++) { const a = still ? 1 : clamp((t - .7 * (l - 1)) / .4, 0, 1); D.step(l, '#4a5570', l < 2 ? 1 : a); if (l < 4) gapArrow(g, m, D, l, EC, `${2 * (l + 1)}`, still ? 1 : clamp((t - .7 * l - .3) / .4, 0, 1)); }
  };
  /* 2-2. 관성 모멘트 */
  const inert = (g, m) => {
    const {small, mem} = m, R = room(m), r = still ? .15 : key(m.t, [[0, R0], [1.2, R0], [3, .15], [6, .15], [7.5, R0]]), I = M.inertia(r), V = {...R, y: R.y + (small ? 2 : 6), h: R.h - (small ? 24 : 46)}, k = scaleOf(V, .15), cx = R.x + R.w * .5, cy = V.y + V.h / 2; mem.w = 1.4 * I0 / I; mol(g, m, cx, cy, k, r, mem.ph || 0, {cm: 1}); const x = R.x + (small ? 4 : 20);
    pill(g, m, `거리 ${num(r, 3)} nm`, x, R.y + (small ? 14 : 30), RC, {al: 'left'}); pill(g, m, small ? `I ${num(I / I0, 1)}배` : `관성 모멘트 ${num(I / I0, 1)}배`, R.x + R.w - (small ? 4 : 10), R.y + (small ? 14 : 30), IC, {al: 'right'}); pill(g, m, `빠르기 ${num(I0 / I, 2)}배`, R.x + R.w - (small ? 4 : 10), R.y + R.h - (small ? 34 : 64), EC, {al: 'right'}); say(g, m, small ? '초록 점이 질량 중심, 아주 느리게' : '초록 점이 질량 중심이에요. 실제보다 아주 느리게 그렸어요', R.x + R.w / 2, R.y + R.h - (small ? 8 : 12));
  };
  /* 2-3. 칸마다 도는 정도 */
  const climb = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, .48), t = still ? 6 : m.t % 9, l = still ? 2 : min(3, floor(t / 1.9)), V = {...L, y: L.y + (small ? 18 : 30), h: L.h - (small ? 36 : 62)}; mem.w = spinRate(l, I0); const a = mem.ph || 0; faint(g, 1, () => mol(g, m, V.x + V.w / 2, V.y + V.h / 2, scaleOf(V, R0) * .94, R0, a)); pill(g, m, l ? `크기 √${l * (l + 1)} ħ` : '돌지 않아요', L.x + L.w / 2, L.y + (small ? 13 : 22), EC); say(g, m, small ? SLOWS : SLOW, L.x + L.w / 2, L.y + L.h - (small ? 8 : 12));
    const D = stairs(g, m, Q, 4, {t: small ? '에너지 (ħ²/2I)' : '도는 에너지 (단위 ħ²/2I)'}); for (let i = 0; i < 5; i++) { D.step(i, i === l ? EC : '#a7b0bf'); say(g, m, `${i * (i + 1)}`, D.x1 + (small ? 7 : 14), D.Y(i * (i + 1)), {al: 'left', halo: 0, c: i === l ? EC : '#77839a', px: 16}); } const u = still ? 1 : ease((t - 1.9 * l) / .5), y = D.Y(mix(l ? (l - 1) * l : 0, l * (l + 1), u)); pen.ball(g, (D.x0 + D.x1) / 2, y - (small ? 7 : 12), small ? 5.5 : 9.5, EC);
  };
  /* 2-4. 고른 간격의 선 */
  const comb = (g, m) => {
    const {small} = m, [L, Q] = split(m, .42), t = still ? 8 : m.t % 9.6, al = still ? 1 : 1 - ease((t - 9.1) / .45), D = stairs(g, m, L, 4, {a: .24, b: .8}), F = axisF(g, m, Q, 500, {d: small ? 250 : 100}), f1 = 115.2712; for (let l = 0; l < 5; l++) D.step(l);
    faint(g, al, () => { for (let l = 0; l < 4; l++) { const u = still ? 1 : clamp((t - .3 - 1.5 * l) / .6, 0, 1), v = still ? 1 : ease((t - .9 - 1.5 * l) / .6), f = (l + 1) * f1; if (u > 0) gapArrow(g, m, D, l, FC, '', ease(u)); F.peak(f, .78 * v, FC); if (v > .9) F.tip(f, .78, `${num(f, 0)}`); } });
    if (t > 7 && al > .9) for (let l = 1; l < 4; l++) pen.span(g, F.X(l * f1) + 3, F.y1 - (F.y1 - F.y0) * .3, F.X((l + 1) * f1) - 3, F.y1 - (F.y1 - F.y0) * .3, C.orangeT, small ? 1.6 : 2.6, small ? 3 : 6);
  };
  /* 2-5. 전파 선에서 거리로 */
  const ruler = (g, m) => {
    const {small} = m, [L, Q] = split(m, .52), t = still ? 8 : m.t % 9, sc = still ? 1 : clamp((t - .3) / 3, 0, 1), al = still ? 1 : 1 - ease((t - 8.5) / .45), v = (still ? 1 : ease((t - 3.8) / .8)) * al, px = small ? 13 : 15, y1 = L.y + L.h - (small ? 36 : 64), y0 = L.y + (small ? 52 : 92), X = f => L.x + L.w * (.08 + .84 * (f - 115.1) / .34), S = f => exp(-(((f - 115.2712) / .018) ** 2));
    card(g, L.x, L.y, L.w, L.h); say(g, m, small ? '성간 구름의 전파' : '차가운 성간 구름에서 온 전파', L.x + (small ? 8 : 16), L.y + (small ? 13 : 26), {al: 'left', c: FC, halo: 0, px: 16}); pen.line(g, [[X(115.1), y1], [X(115.44), y1]], '#9aa6b5', 1.8); for (const f of small ? [115.2, 115.3, 115.4] : [115.1, 115.2, 115.3, 115.4]) { pen.line(g, [[X(f), y1], [X(f), y1 + 5]], '#9aa6b5', 1.6); say(g, m, num(f, 1), X(f), y1 + (small ? 12 : 20), {halo: 0, px}); } say(g, m, '진동수 (GHz)', L.x + L.w / 2, y1 + (small ? 27 : 46), {halo: 0, px});
    const n = 120, fe = mix(115.1, 115.44, sc), q = Array.from({length: n + 1}, (_, i) => mix(115.1, fe, i / n)).map(f => [X(f), y1 - (small ? 3 : 6) - (y1 - y0 - 8) * S(f)]); faint(g, al, () => { pen.area(g, [[X(115.1), y1], ...q, [X(fe), y1]], 'rgba(106,53,184,.16)'); pen.line(g, q, FC, small ? 2.6 : 4.4); if (sc < 1) pen.dot(g, q[n][0], q[n][1], small ? 4 : 7, FC); if (sc > .62) pill(g, m, '115.27', X(115.2712), y0 - (small ? 13 : 24), FC, {px: 17}); });
    card(g, Q.x, Q.y, Q.w, Q.h); const k = min(Q.w * .5, Q.h * .62) / R0, cy = Q.y + Q.h * .42, cx = Q.x + Q.w / 2 + k * R0 * (.5714 - .5), M0 = mol(g, m, cx, cy, k, R0, 0, {ring: 0}), yy = cy + M0.ra + (small ? 14 : 28); say(g, m, '일산화 탄소 CO', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px: 16}); const xm = (M0.p[0] + M0.q[0]) / 2, d = k * R0 / 2; for (const p of [M0.p, M0.q]) pen.line(g, [[p[0], cy + M0.ra + 2], [p[0], yy + 6]], 'rgba(31,127,76,.5)', 1.4, [4, 4]); if (v > .02) pen.span(g, xm - d * v, yy, xm + d * v, yy, RC, small ? 2 : 3.2); else pen.text(g, '?', xm, yy, small ? 20 : 30, {c: RC, w: 700, halo: 0}); faint(g, clamp(v * 3 - 2, 0, 1), () => { pill(g, m, '0.113 nm', xm, yy + (small ? 20 : 36), RC, {px: 18}); if (Q.h > 330) say(g, m, `I = 1.46 × 10⁻⁴⁶ kg·m²`, Q.x + Q.w / 2, Q.y + Q.h - 34, {halo: 0, c: IC, px: 16}); });
  };
  /* 2-6. 온도와 칸 */
  const people = (g, m, Q, I, T, o = {}) => {
    const {small} = m, nx = 12, px = small ? 13 : 15, y1 = Q.y + Q.h - (small ? 36 : 64), y0 = Q.y + (small ? 44 : 78), S = M.share(I, T), b = M.best(I, T), dx = Q.w * .9 / nx, X = l => Q.x + Q.w * .05 + dx * (l + .5), top = o.top || .5; card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, '칸마다 있는 분자의 비율', Q.x + (small ? 8 : 16), Q.y + (small ? 13 : 26), {al: 'left', halo: 0, c: LC, px: 16}); pen.line(g, [[Q.x + Q.w * .04, y1], [Q.x + Q.w * .96, y1]], '#9aa6b5', 1.8);
    for (let l = 0; l < nx; l++) { const h = (y1 - y0) * min(1, S[l] / top), hit = l === b; pen.box(g, X(l) - dx * .36, y1 - h, dx * .72, h, 3, hit ? '#e08a2e' : '#ecd2ae'); if (dx > 20 || l % 2 === 0) say(g, m, `${l}`, X(l), y1 + (small ? 12 : 20), {halo: 0, px, c: hit ? LC : C.soft}); if (S[l] > .02 && (dx > 44 || hit)) say(g, m, `${num(S[l] * 100, 0)}%`, X(l), y1 - h - (small ? 9 : 14), {halo: 0, px, c: hit ? LC : C.soft}); } say(g, m, 'l', Q.x + Q.w / 2, y1 + (small ? 27 : 46), {halo: 0, px}); if (o.T) pill(g, m, `${num(o.T)} K`, Q.x + Q.w - (small ? 8 : 18), Q.y + (small ? 32 : 58), TC, {px: 18, al: 'right'});
  };
  const warm = (g, m) => { const {small} = m, R = room(m), T = still ? 100 : key(m.t, [[0, 10], [1.6, 10], [4.2, 100], [7.4, 100], [9, 10]]), Q = {...R, x: R.x + R.w * .04, w: R.w * .92}; people(g, m, Q, I0, T); pill(g, m, `${num(T, 0)} K`, Q.x + Q.w - (small ? 10 : 24), Q.y + (small ? 32 : 60), TC, {px: 20, al: 'right'}); };
  /* 2-7. 바꿔 보기 */
  const molP = m => { const {small} = m, [L] = split(m, .44), V = {...L, y: L.y + (small ? 2 : 6), h: L.h - (small ? 66 : 118)}; return {L, cx: V.x + V.w / 2, cy: V.y + V.h / 2, k: scaleOf(V, .2), yy: V.y + V.h + (small ? 14 : 24)}; };
  const gripR = m => { const {cx, k, yy} = molP(m); return {id: 'r', x: cx - k * .1 + k * m.s.r, y: yy, r: m.small ? 30 : 42}; };
  const freeR = (g, m) => {
    const {small, s, mem} = m, [, Q] = split(m, .44), {L, cx, cy, k, yy} = molP(m), I = M.inertia(s.r), K = gripR(m), x0 = cx - k * .1; mem.w = spinRate(1, I); mol(g, m, cx, cy, k, s.r, mem.ph || 0, {cm: 1}); pen.span(g, x0, yy, K.x, yy, RC, small ? 2.4 : 4); pen.knob(g, K.x, K.y, RC, 'x', m.hot === 'r' || m.hold === 'r', small ? 10 : 13); pill(g, m, `${num(s.r, 3)} nm`, cx, yy + (small ? 23 : 38), RC); say(g, m, SLOWS, L.x + L.w / 2, L.y + L.h - (small ? 7 : 12));
    if (mem.look === 'T') people(g, m, Q, I, s.T, {top: max(.35, 1.2 * max(...M.share(I, s.T))), T: s.T}); else { const F = axisF(g, m, Q, 500, {d: small ? 250 : 100}), f = M.first(I); for (let l = 0; l < 20; l++) { F.peak(f * (l + 1), .78, FC, l ? .55 : 1); } if (f < 480) F.tip(f, .78, `${num(f, 1)}`); }
  };
  /* 문제 1: 관측한 선과 겹치기 */
  const RT = .14, match = (g, m) => {
    const {small, s, ui} = m, R = room(m), go = !ui.wait, h = R.h * .44, A = {...R, h}, B = {...R, y: R.y + h + (small ? 4 : 10), h: R.h - h - (small ? 4 : 10)}, k = min(A.w * .5 / .2, A.h * .36 / .034), cx = A.x + A.w / 2, cy = A.y + A.h * .42, F = axisF(g, m, B, 400, {t: small ? '회색: 관측한 선' : '회색은 관측한 선, 보라는 이 분자의 선', d: 100}), f = M.first(M.inertia(s.r)), f0 = M.first(M.inertia(RT)), sw = still || go ? 1 : .6 + .4 * sin(m.t * 2); mol(g, m, cx, cy, k, s.r, 0, {ring: 0}); pill(g, m, `${num(s.r, 3)} nm`, cx, cy + k * .034 + (small ? 15 : 26), RC);
    for (let l = 1; l < 9; l++) F.peak(f0 * l, .92, '#b9c0cc', f0 * l <= 400 ? sw : 0, small ? 6 : 12); if (go) for (let l = 1; l < 9; l++) F.peak(f * l, .7 * (still ? 1 : ease(m.t / .8)), FC, f * l <= 400 ? 1 : 0);
  };
  /* 문제 2: 셋째 선 */
  const third = (g, m, done) => {
    const {small} = m, [L, Q] = split(m, .42), t = still ? 4 : m.t, D = stairs(g, m, L, 4, {a: .24, b: .8}), F = axisF(g, m, Q, 800, {d: small ? 400 : 200}), f = 115.2712, b = still ? 1 : .6 + .4 * sin(t * 2.4); for (let l = 0; l < 4; l++) D.step(l); gapArrow(g, m, D, 0, '#9a86bd', '');
    F.peak(f, .7, '#9a86bd'); F.tip(f, .7, '115.3'); gapArrow(g, m, D, 2, FC, done ? '' : '?', done ? 1 : b); if (done) { const u = still ? 1 : ease((t - .3) / .9); F.peak(2 * f, .7 * u, '#9a86bd', .5); F.peak(3 * f, .7 * u, FC); if (u > .9) F.tip(3 * f, .7, '346'); } else { const x = mix(300, 740, still ? .3 : .5 + .5 * sin(t * 1.1)); pen.line(g, [[F.X(x), F.y1], [F.X(x), F.y1 - (F.y1 - F.y0) * .6]], FC, small ? 3 : 5, [6, 6]); pen.text(g, '?', F.X(x), F.y1 - (F.y1 - F.y0) * .6 - (small ? 13 : 24), small ? 20 : 32, {c: FC, w: 700, halo: 0}); }
  };
  /* 문제 3: 무거운 탄소 */
  const heavy = (g, m, done) => {
    const {small, mem} = m, [L, Q] = split(m, .5), t = still ? 4 : m.t; mem.w = .9; [[12, L], [13, Q]].forEach(([mc, B], i) => { card(g, B.x, B.y, B.w, B.h); say(g, m, i ? '탄소만 ¹³C' : '보통의 CO', B.x + B.w / 2, B.y + (small ? 14 : 28), {halo: 0, px: 16}); const V = {...B, y: B.y + (small ? 24 : 46), h: B.h - (small ? 56 : 100)}; mol(g, m, B.x + B.w / 2, V.y + V.h / 2, scaleOf(V, R0) * .96, R0, (mem.ph || 0) * (i ? .956 : 1), {mc}); const f = i ? 110.2 : 115.3, u = still ? 1 : ease(t / 1.2); pill(g, m, i ? (done ? `${num(mix(115.3, f, u), 1)} GHz` : '? GHz') : '115.3 GHz', B.x + B.w / 2, B.y + B.h - (small ? 15 : 28), FC, {px: 18}); });
  };
  const If = s => M.inertia(s.r);
  const molecule = {
    k: '도는 분자', nick: '도는 분자의 전파 선',
    s: {r: R0, T: 10}, b: {r: R0, T: 10}, act: 'r', cols: '1fr 1.1fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '원자 사이의 거리 r', u: 'nm', d: 3, min: .08, max: .2, step: .001, x0: .08, c: RC},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: 5, max: 100, step: 5, x0: 5, c: TC},
      I: {at: [1, 0], n: '관성 모멘트 I', u: '10⁻⁴⁶ kg·m²', d: 2, c: IC, f: If, lo: () => 0, hi: () => 4.8, e: s => `1.14 × 10⁻²⁶ kg × (${tint(RC, num(s.r, 3) + ' nm')})²`},
      f: {at: [2, 0], n: '첫 전파 선', u: 'GHz', d: 1, c: FC, f: s => M.first(If(s)), lo: () => 0, hi: () => 245, e: s => `ħ ÷ (2π × ${tint(IC, num(If(s), 2) + ' × 10⁻⁴⁶')})`},
      b: {at: [2, 1], n: '분자가 가장 많은 칸 l', u: '', d: 0, c: LC, tag: () => '', f: s => M.best(If(s), s.T), lo: () => 0, hi: () => 8, e: s => `(2l + 1) × e^(−E/k${tint(TC, 'T')})`.replace('e^(−E/k', 'e<sup>−E/k').replace(/\)$/, '</sup>')},
    },
    l: [['r', 'I', '제곱에 비례'], ['I', 'f', '반비례'], ['T', 'b', '뜨거우면 위 칸까지'], ['I', 'b']],
    enter(m) { m.mem.ph = .5; m.mem.w = 0; m.mem.look = 'r'; },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e * (m.mem.w || 0); },
    touch(m, id) { m.mem.look = id; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { return m.ui.free ? [gripR(m)] : []; },
    pull(m, id, x) { const {cx, k} = molP(m); m.mem.look = 'r'; m.set({r: clamp(round((x - cx + k * .1) / k * 1000) / 1000, .08, .2)}, 'r'); },
    steps: [
      {
        k: '예상', h: '도는 분자의 에너지 칸은<br>위로 갈수록 간격이 어떨까요?', p: '일산화 탄소 분자가 빙글빙글 돌아요. 각운동량이 띄엄띄엄하니 도는 에너지도 띄엄띄엄해요.',
        s: {r: R0, T: 10}, show: [], fix: 1, ui: {ask: 1}, ask: ['고르다', '점점 벌어진다', '점점 좁아진다'],
        a: {h: '위로 갈수록<br>2, 4, 6, 8로 벌어져요', show: [], ui: {ask: 2}, p: ['간격이 고른 것은 떨리는 분자예요. 도는 분자의 칸은 위로 갈수록 벌어져요.', '맞아요. 한 칸 올라갈 때마다 간격이 똑같이 2씩 커져요.', '좁아지는 것은 수소 원자의 에너지예요. 도는 분자의 칸은 반대로 벌어져요.']},
        go: '무엇이 정할까요?',
      },
      {
        k: '관성', h: '두 원자가 멀어지면<br>돌리기 어려워져요', p: '각운동량은 그대로 두고 거리를 0.113 nm에서 0.15 nm로 늘리면 도는 빠르기가 0.57배로 줄어요. <b>관성 모멘트</b>가 거리의 제곱에 비례하기 때문이에요.',
        s: {r: .15, T: 10}, b: {r: R0, T: 10}, show: ['r', 'I'], lit: ['r', 'I'], fix: 1, ui: {inert: 1},
      },
      {
        k: '칸', h: '에너지는 각운동량의<br>제곱을 따라 올라가요', p: '도는 에너지는 L² ÷ 2I예요. L² = l(l + 1)ħ²을 넣으면 0, 2, 6, 12로 올라가요. l = 0이면 돌지 않고, 분자가 어느 쪽을 향하는지도 정해지지 않아요.',
        s: {r: R0, T: 10}, b: {r: R0, T: 10}, show: ['r', 'I'], lit: ['I'], fix: 1, ui: {climb: 1},
      },
      {
        k: '흡수선', h: '칸은 벌어지는데<br>선의 간격은 고르게 나와요', p: '빛 알갱이 하나로는 l이 한 칸만 올라가요. 간격이 2, 4, 6, 8이니 진동수는 1 : 2 : 3 : 4가 되고, 선이 115 GHz마다 하나씩 서요. 원자 사이의 거리는 변하지 않는다고 보고, 선의 세기는 모두 같게 그렸어요.',
        s: {r: R0, T: 10}, b: {r: R0, T: 10}, show: ['r', 'I', 'f'], lit: ['f'], fix: 1, ui: {comb: 1},
      },
      {
        k: 'CO 길이', h: '전파 선 하나로<br>분자의 길이를 재요', p: '우주의 차가운 구름에서 115.27 GHz의 전파가 와요. CO가 l = 1에서 0으로 내려올 때 내는 선이에요. 여기서 관성 모멘트를 셈하면 두 원자의 거리가 <b>0.113 nm</b>로 나와요. 선의 너비는 크게 넓혀 그렸어요.',
        s: {r: R0, T: 10}, b: {r: R0, T: 10}, show: ['r', 'I', 'f'], lit: ['r', 'f'], fix: 1, ui: {ruler: 1},
      },
      {
        k: '온도', h: '따뜻해지면 분자가<br>위 칸으로 옮겨 가요', p: '10 K에서는 l = 1에, 100 K에서는 l = 4에 가장 많아요. 위 칸은 에너지가 커서 불리하지만, l마다 상태가 2l + 1개라 자리가 많아요. 그래서 맨 아래가 가장 많지는 않아요.',
        s: {r: R0, T: 100}, b: {r: R0, T: 10}, act: 'T', show: ['r', 'I', 'f', 'T', 'b'], lit: ['T', 'b'], fix: 1, ui: {warm: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, mem}) => (mem.look === 'T' ? `${num(s.T)} K에서는 l = ${M.best(If(s), s.T)} 칸에<br>가장 많이 있어요` : `첫 선은 ${num(M.first(If(s)), 0)} GHz,<br>그 간격으로 이어져요`), p: '손잡이로 거리를 바꾸면 선이, 온도를 바꾸면 칸마다 있는 비율이 보여요. <b>E = l(l + 1)ħ² ÷ 2I</b>',
        s: {r: R0, T: 10}, b: {r: R0, T: 10}, act: 'r', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '관측한 선에 맞게<br>거리를 정해 보세요', p: '원자 사이가 늘어난 CO를 상상했어요. 회색 선들이 75.2 GHz마다 서 있어요. 분자의 선이 회색 선에 겹치게 해 보세요.',
            s: {r: R0, T: 10}, b: {r: R0, T: 10}, act: 'r', show: ['r', 'I'], lit: ['r'], fix: ['T'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '선 비교하기', throw: () => 1.2,
            ok: ({s}) => abs(s.r - RT) < .0006, yes: '맞았어요. 0.140 nm예요', yp: '선의 간격은 거리의 제곱에 반비례해요. 115.5 ÷ 75.2 = 1.54이고, 그 제곱근 1.24를 0.113 nm에 곱하면 0.140 nm예요.',
            no: ({s}) => (s.r < RT ? '보라색 선이 너무 넓게 서 있어요. 관성 모멘트가 더 커야 해요.' : '보라색 선이 너무 촘촘해요. 관성 모멘트가 더 작아야 해요.'),
          },
          {
            h: 'l = 2에서 3으로 오를 때<br>흡수하는 진동수는 얼마일까요?', p: 'CO의 첫 선은 l = 0에서 1로 오를 때이고 115.3 GHz예요.',
            s: {r: R0, T: 10}, b: {r: R0, T: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {third: 1}, after: {third: 2}, then: m => { m.t = 0; }, ask: ['231 GHz', '346 GHz', '692 GHz'], ok: 1,
            yes: '맞았어요. 346 GHz예요', yp: '에너지는 6에서 12로 6만큼 커져요. 첫 선은 2만큼이니 세 배예요. 115.3 × 3 = 346이에요.',
            why: ['그것은 l = 1에서 2로 오를 때예요.', '', 'l = 0에서 3까지의 차이를 썼어요. 출발하는 칸은 l = 2예요.'],
          },
          {
            h: '탄소를 더 무거운 ¹³C로<br>바꾸면 첫 선은 어떻게 될까요?', p: '전하가 같으니 두 원자 사이의 거리는 거의 그대로예요. 질량만 달라졌어요.',
            s: {r: R0, T: 10}, b: {r: R0, T: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {heavy: 1}, after: {heavy: 2}, then: m => { m.t = 0; }, ask: ['그대로다', '조금 낮아진다', '조금 높아진다'], ok: 1,
            yes: '맞았어요. 110.2 GHz예요', yp: '무거워진 만큼 관성 모멘트가 4.6% 커져서 진동수가 내려가요. 천문학자는 이 차이로 두 가지 CO를 가려서 봐요.',
            why: ['거리는 그대로지만 질량이 커져서 관성 모멘트가 달라져요.', '', '관성 모멘트가 커지면 에너지 칸의 간격은 어떻게 될까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.ask) askGap(g, m, ui.ask > 1);
      else if (ui.inert) inert(g, m);
      else if (ui.climb) climb(g, m);
      else if (ui.comb) comb(g, m);
      else if (ui.ruler) ruler(g, m);
      else if (ui.warm) warm(g, m);
      else if (ui.tune) match(g, m);
      else if (ui.third) third(g, m, ui.third > 1);
      else if (ui.heavy) heavy(g, m, ui.heavy > 1);
      else freeR(g, m);
      veil(g, m, BG);
    },
  };

  Flow.add('X54-01', {parts: [arrowPart, molecule]});
})();
