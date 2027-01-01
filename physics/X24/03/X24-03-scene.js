/* X24-03 LRC 회로의 과도 응답: ① 스위치를 닫으면(코일이 막는 처음, 10 V 를 넘는 까닭, 한 바퀴 도는 전위의 높이, 부엌 저울과 짝짓기) ② 저항 맞춤(전압–전류 평면의 길, 임계 저항, 지나친 저항, 회로판의 울림).
   전지 빨강, 저항 갈색, 코일 주황, 축전기 초록, 전류 파랑. 수백 배 느리게 보여 준다. 곡선은 모두 회로 방정식의 정확한 해다. 계산은 X24-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X24_03;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, hypot, log} = Math, TAU = PI * 2;
  const BT = '#c8403a', RS = '#8a5a3c', CO = C.orange, COT = C.orangeT, CP = C.green, CU = C.blue, HI = C.plum, GREY = '#8b97a2', INK = '#2f3a42', WIRE = '#5b6873', LIT = '#7df0b2', BLU = '#8cc8ff', RED = '#ff9f8f', GOLD = '#ffd479', DIM = '#8fa9ae';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 지난다. lin 이면 고르게 */
  const key = (t, K, lin) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = (u - K[i][0]) / (K[i + 1][0] - K[i][0]); return mix(K[i][1], K[i + 1][1], lin ? k : ease(k));
  };
  /* T ms 동안 가고 잠깐 쉰 뒤 처음부터. k 는 화면 1초에 지나는 ms (2 면 500배 느리게). sw 는 스위치가 닫힌 정도 */
  const lap = (m, T, o = {}) => {
    const k = o.k || 2, H = o.h ?? .6, go = T / k, E = o.rest ?? 1, F = .45, all = H + go + E + F, t = o.once ? min(m.t, H + go + E) : m.t % all;
    if (still) return {u: T * (o.still ?? .6), al: 1, sw: 1};
    if (t < H) return {u: 0, al: 1, sw: ease(t / (H * .85))};
    if (t < H + go + E) return {u: min(T, (t - H) * k), al: 1, sw: 1};
    const a = 1 - ease((t - H - go - E) / F); return {u: T, al: a, sw: a};
  };
  const ZERO = {vc: 0, vr: 0, vl: 0, i: 0, q: 0}, at = (q, s, V = 10) => { const a = q.u > 0 ? M.go(q.u, s.R, s.L, s.C, V) : ZERO, k = q.al; return {vc: a.vc * k, vr: a.vr * k, vl: a.vl * k, i: a.i * k, q: a.q, sw: q.sw, al: k}; };
  const memo = new Map(), settle = s => { const k = `${s.R}|${s.L}|${s.C}`; if (!memo.has(k)) { if (memo.size > 4000) memo.clear(); memo.set(k, M.settle(s.R, s.L, s.C)); } return memo.get(k); };
  const Rc = s => M.crit(s.L, s.C), base = {R: 20, L: 100, C: 10};

  /* ── 방과 상자 ── */
  const room = (g, w, h, m) => {
    const x = m.A.x0; pen.fade(g, 0, 0, w, h, '#dfe9ea', '#f1f5f2'); if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 8, 0); s.addColorStop(0, 'rgba(250,253,252,1)'); s.addColorStop(1, 'rgba(250,253,252,0)'); g.fillStyle = '#fafdfc'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 88, h);
  };
  const area = m => { const {A, small, w, h} = m, x = A.x0 + (small ? 5 : 18), y = A.y0 + (small ? 1 : A.x0 ? 8 : 6); return {x, y, w: w - (small ? 5 : 26) - x, h: h - (small ? 5 : 16) - y}; };
  const split = (m, f, gp) => { const a = area(m), q = gp ?? (m.small ? 5 : 14), w1 = (a.w - q) * f; return [{...a, w: w1}, {...a, x: a.x + w1 + q, w: a.w - q - w1}]; };
  const card = (g, B, c = '#fbfdfb', r = 12) => { g.save(); g.shadowColor = 'rgba(30,60,60,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, B.x, B.y, B.w, B.h, min(r, 12), c); g.restore(); };
  const ring = (g, x, y, r, c, w, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, max(0, r), a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const sign = (g, x, y, q, s, c, w) => { pen.line(g, [[x - q, y], [x + q, y]], c, w); if (s > 0) pen.line(g, [[x, y - q], [x, y + q]], c, w); };
  /* 길을 따라 늘어선 전하. 밀린 거리 d 만큼 앞으로 */
  const beads = (g, P, d, gp, r, c, a = 1) => {
    const L = []; let S = 0; for (let i = 1; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push([S, l]); S += l; }
    g.save(); g.fillStyle = c; for (let s = ((d % gp) + gp) % gp; s < S; s += gp) { let i = 0; while (i < L.length - 1 && s > L[i][0] + L[i][1]) i++; const k = L[i][1] ? (s - L[i][0]) / L[i][1] : 0, e = clamp(min(s, S - s) / (gp * .6), 0, 1); g.globalAlpha = a * e; g.beginPath(); g.arc(mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k), r, 0, TAU); g.fill(); } g.restore();
  };

  /* ── 실험대 위의 회로 ── v: {vc vr vl i q sw}. o.vt 전압 이름표(r l c 가운데), o.nm 부품 이름, o.V 전지, o.ask 물음표로 가릴 것 */
  const board = (g, B, m, v, o = {}) => {
    const {small} = m, z = clamp(min(B.w / 400, B.h / 340), .4, 1.15), X0 = B.x + 42 * z, X1 = B.x + B.w - 56 * z, Y0 = B.y + 44 * z, Y1 = B.y + B.h - 52 * z, ym = (Y0 + Y1) / 2, W = X1 - X0, cx = X0 + W * .5, gp = 15 * z, px = small ? 13 : 15, bg = '#fbfdfb', rx = X0 + W * .68, sx = X0 + W * .2, sl = 50 * z, i0 = o.i0 || 90;
    card(g, B, bg); const P = [[cx - gp, Y1], [X0, Y1], [X0, Y0], [X1, Y0], [X1, Y1], [cx + gp, Y1]]; pen.line(g, P, WIRE, max(2.4, 6 * z)); beads(g, P, v.q * 2.6 * z, 30 * z, max(2, 4.4 * z), '#a9d4ff');
    /* 스위치 */
    pen.box(g, sx, Y0 - 7 * z, sl, 14 * z, 0, bg); const a = -.62 * (1 - v.sw); pen.line(g, [[sx, Y0], [sx + sl * cos(a), Y0 + sl * sin(a)]], '#39434c', max(2.6, 6 * z)); pen.dot(g, sx, Y0, 6 * z, '#39434c'); pen.dot(g, sx + sl, Y0, 6 * z, '#39434c');
    /* 저항: 뜨거워질수록 붉게 */
    const ht = clamp((v.i / i0) ** 2, 0, 1); if (ht > .02) { const s = g.createRadialGradient(rx, Y0, 4, rx, Y0, 58 * z); s.addColorStop(0, `rgba(240,90,40,${.5 * ht})`); s.addColorStop(1, 'rgba(240,90,40,0)'); g.fillStyle = s; g.fillRect(rx - 60 * z, max(B.y, Y0 - 42 * z), 120 * z, 84 * z); }
    pen.box(g, rx - 38 * z, Y0 - 13 * z, 76 * z, 26 * z, 11 * z, '#e3cba0'); [['#8a4b2a', -22], ['#2f2f2f', -9], ['#2f2f2f', 4], ['#c99a2e', 22]].forEach(([c, x]) => pen.box(g, rx + x * z - 3 * z, Y0 - 13 * z, 6 * z, 26 * z, 0, c));
    /* 고리 모양 코일: 전류가 세면 자기장의 빛 */
    const rr = 31 * z, I = clamp(abs(v.i) / i0, 0, 1); if (I > .02) for (const k of [1.55, 1.95]) ring(g, X1, ym, rr * k, `rgba(224,112,28,${.5 * I / k})`, max(1.6, 5 * z * I));
    pen.box(g, X1 - 6 * z, ym - rr - 6 * z, 12 * z, rr * 2 + 12 * z, 0, bg); ring(g, X1, ym, rr, '#8c6a4a', 20 * z); for (let i = 0; i < 20; i++) { const t = TAU * i / 20, c = cos(t), s = sin(t), q = .09; pen.line(g, [[X1 + (rr - 11 * z) * cos(t - q), ym + (rr - 11 * z) * sin(t - q)], [X1 + (rr + 11 * z) * c, ym + (rr + 11 * z) * s]], i % 2 ? '#d98634' : '#c26c1f', max(1.6, 4.6 * z)); }
    /* 축전기: 극판의 전하 */
    const ph = 34 * z, vq = clamp(abs(v.vc) / 10, 0, 2); pen.box(g, cx - gp, Y1 - ph, gp * 2, ph * 2, 0, `rgba(31,138,86,${.24 * vq})`); for (const s of [-1, 1]) { const x = cx + s * gp; pen.box(g, x - 3.6 * z, Y1 - ph, 7.2 * z, ph * 2, 2 * z, '#7d8b97'); const n = round(vq * 5), q = max(2.2, 4 * z); for (let i = 0; i < n; i++) sign(g, x + s * 11 * z, Y1 - ph + ph * 2 * (i + .5) / n, q, s * (v.vc < 0 ? -1 : 1), s * v.vc > 0 ? BT : '#2f6fc4', max(1.3, 2.2 * z)); }
    /* 전지 */
    pen.box(g, X0 - 21 * z, ym - 42 * z, 42 * z, 84 * z, 6 * z, '#39434c'); pen.box(g, X0 - 21 * z, ym - 42 * z, 42 * z, 26 * z, 6 * z, BT); pen.box(g, X0 - 8 * z, ym - 49 * z, 16 * z, 8 * z, 2, '#b9c3cb'); sign(g, X0, ym - 29 * z, 6 * z, 1, '#fff', max(1.6, 3 * z)); sign(g, X0, ym + 30 * z, 6 * z, -1, '#fff', max(1.6, 3 * z));
    /* 전류 화살표 */
    if (!o.noi && abs(v.i) > 3) { const l = clamp(abs(v.i) / i0, 0, 1.1) * 74 * z + 10 * z, d = v.i > 0 ? 1 : -1, x = X0 + W * .36; pen.arrow(g, x - d * l / 2, Y0 + 24 * z, x + d * l / 2, Y0 + 24 * z, CU, max(3, 8 * z)); }
    const V = o.V || 10, t = (k, n) => (o.ask && o.ask.includes(k) ? '? V' : `${num(abs(n) < .05 ? 0 : n, 1)} V`), G = {X0, X1, Y0, Y1, ym, cx, z, rx, W, gp, ph};
    pen.text(g, `${V} V`, X0 + 28 * z, ym, px, {al: 'left', w: 600, c: BT});
    if (o.vt) { if (o.vt.includes('r')) pen.chip(g, t('r', v.vr), rx, Y0 + (small ? 24 : 36), px, {c: RS}); if (o.vt.includes('l')) pen.chip(g, t('l', v.vl), X1 - rr - 20 * z, ym, px, {al: 'right', c: COT}); if (o.vt.includes('c')) pen.chip(g, t('c', v.vc), cx, Y1 - ph - (small ? 14 : 20), px, {c: CP}); }
    return G;
  };
  /* ── 오실로스코프 ── 가로 0~T ms, 세로 y0~y1 */
  const scope = (g, B, m, o) => {
    const {small} = m, p = small ? 4 : 9, S = {x0: B.x + p, x1: B.x + B.w - p, yt: B.y + p, yb: B.y + B.h - p}, l = o.l ?? (small ? 30 : 46), b = small ? 18 : 26, a = o.top ?? (small ? 22 : 34), T = o.T, X = t => S.x0 + l + (S.x1 - S.x0 - l - (small ? 6 : 14)) * t / T, Y = v => S.yb - b - (S.yb - b - S.yt - a) * (v - o.y0) / (o.y1 - o.y0);
    card(g, B, '#43525c'); pen.box(g, S.x0, S.yt, S.x1 - S.x0, S.yb - S.yt, small ? 4 : 7, '#10232a'); g.strokeStyle = 'rgba(140,210,200,.13)'; g.lineWidth = 1; g.beginPath(); const n = 8; for (let i = 0; i <= n; i++) { g.moveTo(X(T * i / n), S.yt); g.lineTo(X(T * i / n), S.yb); } for (let i = 0; i <= 5; i++) { const y = mix(S.yt, S.yb, i / 5); g.moveTo(S.x0, y); g.lineTo(S.x1, y); } g.stroke();
    if (o.y0 <= 0) pen.line(g, [[X(0), Y(0)], [X(T), Y(0)]], 'rgba(180,220,215,.5)', 1.2);
    for (const [v, t, c] of o.ys || []) { if (v) pen.line(g, [[X(0), Y(v)], [X(T), Y(v)]], c || RED, small ? 1.3 : 2, [6, 5]); pen.text(g, t, X(0) - (small ? 3 : 6), Y(v), 13, {al: 'right', halo: 0, c: c || (v ? RED : DIM)}); }
    if (o.nm) pen.text(g, o.nm, o.nr ? S.x1 - (small ? 6 : 14) : S.x0 + (small ? 6 : 12), S.yt + (small ? 11 : 17), small ? 13 : 15, {al: o.nr ? 'right' : 'left', halo: 0, w: 600, c: o.nc || LIT}); if (o.cap) pen.text(g, o.cap, S.x1 - (small ? 5 : 12), S.yb - (small ? 9 : 13), 13, {al: 'right', halo: 0, c: DIM}); if (o.capT) pen.text(g, o.capT, S.x1 - 12, S.yt + 17, 13, {al: 'right', halo: 0, c: DIM});
    return {...S, X, Y, T, small};
  };
  const wave = (g, S, f, a, b, c, w, o = {}) => { if (b - a < 1e-6) return; const n = clamp(round((b - a) / S.T * 260), 8, 320), P = Array.from({length: n + 1}, (_, i) => { const t = mix(a, b, i / n); return [S.X(t), clamp(S.Y(f(t)), S.yt - 20, S.yb + 20)]; }); g.save(); g.beginPath(); g.rect(S.x0, S.yt, S.x1 - S.x0, S.yb - S.yt); g.clip(); if (o.glow) pen.line(g, P, c + '33', w * 3); pen.line(g, P, c, w, o.dash); g.restore(); };
  const VC = (s, V) => t => M.go(t, s.R, s.L, s.C, V).vc, IC = (s, V) => t => M.go(t, s.R, s.L, s.C, V).i, Y10 = [[0, '0'], [10, '10 V']], WL = m => (m.small ? 2.2 : 3.6);
  const tip = (g, S, t, v, c) => pen.dot(g, S.X(t), S.Y(v), S.small ? 4.5 : 7.5, c);
  /* ── 둥근 눈금판 ── 0~20. 회로에서는 전압계, 저울에서는 무게 */
  const dial = (g, x, y, r, v, o = {}) => {
    const A = k => (150 + 240 * k / 20) * PI / 180, s = r > 60; g.save(); g.shadowColor = 'rgba(30,60,60,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.dot(g, x, y, r, '#56646f'); g.restore(); pen.dot(g, x, y, r * .91, '#fff');
    for (let k = 0; k <= 20; k++) { const a = A(k), q = k % 5 ? .83 : .76; pen.line(g, [[x + cos(a) * r * q, y + sin(a) * r * q], [x + cos(a) * r * .88, y + sin(a) * r * .88]], k === 10 ? BT : '#7d8b97', k % 5 ? 1 : s ? 3 : 1.8); if (k % 5 === 0 && (r > 34 || k % 10 === 0) && !o.bare) pen.text(g, `${k}`, x + cos(a) * r * .6, y + sin(a) * r * .6, max(13, r * .15), {halo: 0, w: 600, c: k === 10 ? BT : INK}); }
    if (o.pk > .1) { const a = A(o.pk); pen.area(g, [[x + cos(a) * r * .87, y + sin(a) * r * .87], [x + cos(a + .07) * r * 1.02, y + sin(a + .07) * r * 1.02], [x + cos(a - .07) * r * 1.02, y + sin(a - .07) * r * 1.02]], HI); }
    const a = A(clamp(v, -1, 21)); pen.line(g, [[x - cos(a) * r * .16, y - sin(a) * r * .16], [x + cos(a) * r * .78, y + sin(a) * r * .78]], o.c || CP, max(2.4, r * .045)); pen.dot(g, x, y, max(4, r * .085), '#39434c'); if (o.u) pen.text(g, o.u, x, y + r * .55, max(13, r * .15), {halo: 0, w: 600, c: INK});
  };

  /* ══ 1. 스위치를 닫으면 ══ */
  const gauge = (g, w, h, m, done) => {
    const {small} = m, [A, B] = split(m, small ? .5 : .5), q = lap(m, done ? 22 : 1, {k: done ? 2.8 : .7, h: .8, rest: done ? 1.4 : .5, still: done ? .143 : .9}), v = at(q, base), r = min(B.w * .44, B.h * .42), x = B.x + B.w / 2, y = B.y + B.h * .5 - (small ? 8 : 4); room(g, w, h, m); board(g, A, m, v, {noi: !done}); pen.text(g, done ? '약 360배 느리게' : '약 1400배 느리게', B.x + B.w - (small ? 4 : 8), B.y + B.h - (small ? 8 : 10), 13, {al: 'right', c: C.soft});
    const pk = done && q.u > 3.158 ? 17.29 : 0; dial(g, x, y, r, v.vc, {u: '축전기 V', pk}); if (!done) pen.text(g, '?', x + r * .3, y - r * .22, small ? 30 : 64, {w: 700, c: HI, halo: 0}); else if (pk) pen.text(g, '17.3', x + r * .58, y - r * .06, small ? 15 : max(16, r * .17), {w: 700, c: HI, halo: 0});
  };
  /* 10 V 를 나누어 갖는 막대 */
  const share = (g, x, y0, y1, bw, v, V, m, o = {}) => {
    const {small} = m, K = (y0 - y1) / V; let y = y0; pen.box(g, x - 3, y1 - 3, bw + 6, y0 - y1 + 6, 4, '#d5dedf'); pen.box(g, x, y1, bw, y0 - y1, 2, '#fff');
    for (const [n, k, c] of [['축전기', max(0, v.vc), CP], ['저항', max(0, v.vr), RS], ['코일', max(0, v.vl), CO]]) { const H = min(k * K, y - y1); if (H < .5) continue; y -= H; pen.box(g, x, y, bw, H, 0, c); if (H > (small ? 15 : 22)) pen.text(g, small ? n : `${n} ${num(k, 1)} V`, x + bw / 2, y + H / 2, small ? 13 : 15, {halo: 0, w: 600, c: '#fff'}); }
  };
  /* 처음 1 ms 의 전류 */
  const first = (g, w, h, m, o = {}) => {
    const {small} = m, s = o.s || base, V = o.V || 10, T = o.T || 1.2, ask = o.ask, sl = M.slope(V, s.L), top = sl * T * 1.06, [A, B] = split(m, small ? .46 : .5), q = lap(m, ask ? .03 : T, {k: ask ? .03 : T / 3.2, h: 1, rest: ask ? .6 : 1.6, still: ask ? 0 : .8}), v = at(q, s, V), bw = small ? 46 : 104, G0 = {...A, w: A.w}; room(g, w, h, m); if (!q.u && q.sw > .9 && !ask) v.vl = V;
    const b = board(g, G0, m, v, {V, vt: ask ? '' : 'l', i0: 90});
    const S = scope(g, {...B, w: B.w - (ask ? 0 : bw + (small ? 8 : 22))}, m, {T, y0: 0, y1: top, nm: small ? '전류' : '전류 (mA)', nc: BLU, cap: ask ? '' : `${round(32 / T) * 100}배 느리게`, ys: small ? [[0, '0']] : [[0, '0'], ...[50, 100, 150].filter(k => k < top * .92).map(k => [k, `${k}`, DIM])], l: small ? 16 : 46});
    if (ask) { pen.dot(g, S.X(0), S.Y(0), small ? 5 : 8, BLU); pen.text(g, '?', mix(S.x0, S.x1, .6), mix(S.yt, S.yb, .48), small ? 34 : 70, {halo: 0, w: 700, c: GOLD}); }
    else { const dt = min(T, q.u > 0 ? T : 0); g.save(); g.globalAlpha = q.al; pen.line(g, [[S.X(0), S.Y(0)], [S.X(T), S.Y(sl * T)]], GOLD, small ? 1.6 : 2.4, [7, 5]); wave(g, S, IC(s, V), 0, q.u, BLU, WL(m), {glow: 1}); tip(g, S, q.u, v.i / (q.al || 1), BLU); g.restore(); if (dt > 0 || still) pen.text(g, `${num(sl)} A/s`, S.X(T * .52) - (small ? 4 : 12), S.Y(sl * T * .52) - (small ? 12 : 20), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c: GOLD}); const x = B.x + B.w - bw - (small ? 1 : 4); share(g, x, B.y + B.h - (small ? 22 : 34), B.y + (small ? 22 : 34), bw, v, V, m); pen.text(g, `${V} V`, x + bw / 2, B.y + (small ? 9 : 14), small ? 13 : 15, {w: 600, c: BT}); if (!small) pen.text(g, '나누어 갖기', x + bw / 2, B.y + B.h - 13, 14, {c: INK}); else pen.text(g, '나눔', x + bw / 2, B.y + B.h - 9, 13, {c: INK}); }
    return b;
  };
  /* 10 V 를 지날 때와 꼭대기에서 잠깐 멈춘다 */
  const T10 = (() => { let a = 1, b = 2; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (M.go(c, 20, 100, 10).vc < 10) a = c; else b = c; } return b; })(), TP = M.period(20, 100, 10) / 2, over = (g, w, h, m) => {
    const {small} = m, K = [[0, 0], [.7, 0], [1.9, T10], [3.5, T10], [4.5, TP], [6.1, TP], [8, TP * 2], [8.9, TP * 2], [9.3, TP * 2]], t = m.t % 9.3, u = still ? T10 : key(m.t, K, 1), q = {u, al: still ? 1 : 1 - ease((t - 8.85) / .45), sw: still ? 1 : t > 8.8 ? 1 - ease((t - 8.85) / .45) : ease(t / .6)}, v = at(q, base), [A, B] = split(m, small ? .47 : .5), px = small ? 13 : 16; room(g, w, h, m); board(g, A, m, v, {vt: 'c'});
    const S = scope(g, B, m, {T: 7, y0: 0, y1: 19, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10, cap: small ? '700배 느리게' : '약 700배 느리게'}); g.save(); g.globalAlpha = q.al; wave(g, S, VC(base), 0, u, LIT, WL(m), {glow: 1}); tip(g, S, u, v.vc / (q.al || 1), LIT); g.restore();
    const at1 = still || (t > 1.9 && t < 3.5), at2 = !still && t > 4.5 && t < 6.1; if (at1) { ring(g, S.X(T10), S.Y(10), small ? 9 : 15, GOLD, small ? 1.8 : 3); pen.text(g, small ? '전류 85 mA' : '아직도 전류 85 mA', S.X(T10) + (small ? 12 : 22), S.Y(10) + (small ? 14 : 24), px, {al: 'left', halo: 0, w: 600, c: BLU}); } if (at2) { ring(g, S.X(TP), S.Y(17.29), small ? 9 : 15, GOLD, small ? 1.8 : 3); pen.text(g, '17.3 V', S.X(TP) + (small ? 14 : 24), S.Y(17.29) - (small ? 0 : 2), px, {al: 'left', halo: 0, w: 600, c: LIT}); pen.text(g, '전류 0', S.X(TP) + (small ? 14 : 24), S.Y(17.29) + (small ? 17 : 24), px, {al: 'left', halo: 0, w: 600, c: BLU}); }
  };
  /* 전위의 높이를 따라 한 바퀴 */
  const hills = (g, w, h, m, o = {}) => {
    const {small} = m, s = o.s || base, B = area(m), q = o.q || lap(m, 9.4, {k: 1.45, rest: .8, still: .31}), v = at(q, s), e = o.ask ? 0 : 1, px = small ? 13 : 16, X = f => B.x + B.w * f, y0 = B.y + B.h - (small ? 19 : 30), K = (y0 - B.y - (small ? 44 : 76)) / 19, Y = u => y0 - u * K, on = q.sw * 10 * 1, a = v.al; room(g, w, h, m); card(g, B);
    const V1 = 10, V2 = q.u > 0 ? 10 - v.vr : 10, V3 = v.vc, F = [.015, .11, .25, .42, .53, .71, .86, .985]; if (!q.u) v.vl = 10 * 1;
    for (const [f1, f2, c] of [[.05, .17, BT], [.25, .42, RS], [.53, .71, CO], [.8, .92, CP]]) pen.box(g, X(f1), B.y + (small ? 3 : 8), X(f2) - X(f1), y0 - B.y - (small ? 3 : 8), 6, c + '14');
    const T1 = [[X(F[0]), Y(0)], [X(F[1]), Y(0)], [X(F[1]), Y(V1)], [X(F[2]), Y(V1)], [X(F[3]), Y(V2)], [X(F[4]), Y(V2)], [X(F[5]), Y(V3)], [X(F[6]), Y(V3)]], T2 = [[X(F[6]), Y(0)], [X(F[7]), Y(0)]];
    pen.area(g, [[X(F[1]), y0], ...T1.slice(2), [X(F[6]), y0]], 'rgba(120,150,160,.13)'); pen.line(g, [[X(F[0]), Y(0)], [X(F[7]), Y(0)]], '#c3cdd0', small ? 1.5 : 2.4); pen.line(g, [[X(.03), Y(10)], [X(.985), Y(10)]], 'rgba(200,64,58,.4)', 1.5, [5, 5]);
    /* 전지는 승강기, 축전기는 낭떠러지 */
    pen.box(g, X(F[1]) - (small ? 5 : 9), Y(10), small ? 10 : 18, Y(0) - Y(10), 3, 'rgba(200,64,58,.25)'); const wd = small ? 3 : 5.5; pen.line(g, T1.slice(0, 4), WIRE, wd); pen.line(g, [T1[3], T1[4]], RS, wd * 1.25); pen.line(g, [T1[4], T1[5]], WIRE, wd); pen.line(g, [T1[5], T1[6]], CO, wd * 1.25); pen.line(g, [T1[6], T1[7]], WIRE, wd); pen.line(g, T2, WIRE, wd); pen.line(g, [[X(F[6]), Y(V3)], [X(F[6]), Y(0)]], CP, small ? 1.6 : 2.6, [5, 4]);
    const d = v.q * (small ? 1.5 : 3), gp = small ? 19 : 34, r = small ? 3.4 : 6.5, up = p => p.map(([x, y]) => [x, y - r - wd * .5]); beads(g, up(T1), d, gp, r, CU, a); beads(g, up(T2), d, gp, r, CU, a);
    const n1 = (x, n, t, c) => { pen.text(g, n, x, B.y + (small ? 12 : 24), px, {halo: 0, w: 600, c}); pen.text(g, t, x, B.y + (small ? 28 : 48), px, {halo: 0, w: 700, c}); }, f = k => (abs(k) < .05 ? '0 V' : `${k > 0 ? '+' : '−'}${num(abs(k), 1)} V`);
    n1(X(.11), '전지', '+10 V', BT); n1(X(.335), '저항', f(-v.vr), RS); n1(X(.62), '코일', f(-v.vl), COT); n1(X(.86), '축전기', f(-v.vc), CP); pen.text(g, small ? '높이는 전위, 공은 전하. 700배 느리게' : '높이는 전위, 파란 공은 전하. 약 700배 느리게', X(.985) - 4, y0 + (small ? 10 : 15), 13, {al: 'right', halo: 0, c: C.soft});
  };
  /* 부엌 저울: 사과를 툭 올리면 바늘이 넘어갔다 돌아온다 */
  const kitchen = (g, B, m, v) => {
    const {small} = m, z = clamp(min(B.w / 350, B.h / 310), .46, 1.4), x = B.x + B.w * .5, by = B.y + B.h - 26 * z - max(0, B.h - 300 * z) * .4, bh = 150 * z, bt = by - bh, bw = min(B.w - 24 * z, 330 * z), d = v.vc / 10 * 20 * z, py = bt - 46 * z + d, px = small ? 13 : 15, lx = x - bw * .25; card(g, B);
    pen.box(g, B.x + 10 * z, by, B.w - 20 * z, 8 * z, 3, '#c9a77c'); pen.box(g, x - bw / 2, bt, bw, bh, 14 * z, '#dbe5e8'); pen.box(g, x - bw / 2 + 12 * z, bt + 12 * z, bw * .46, bh - 24 * z, 8 * z, '#f8fbfb');
    const a = lx - bw * .1, b = lx + bw * .1, t0 = py + 34 * z + 26 * z, b0 = by - 16 * z; pen.line(g, [[lx, py + 8 * z], [lx, t0]], '#7d8b97', 7 * z); pen.line(g, [[a - 10 * z, t0], [b + 10 * z, t0]], '#7d8b97', 7 * z);
    const Z = [[a, t0]]; for (let i = 0; i < 8; i++) Z.push([a + (i % 2 ? 11 : -11) * z, mix(t0, b0, (i + .5) / 8)]); Z.push([a, b0]); pen.line(g, Z, CP, max(2, 4 * z)); pen.box(g, b - 13 * z, b0 - 40 * z, 26 * z, 40 * z, 3 * z, '#d9b98f'); pen.line(g, [[b - 13 * z, b0 - 44 * z], [b - 13 * z, b0], [b + 13 * z, b0], [b + 13 * z, b0 - 44 * z]], RS, max(1.8, 3.4 * z)); pen.line(g, [[b, t0], [b, max(t0 + 6, b0 - 30 * z + d * .55)]], '#55626d', max(2, 4 * z)); pen.line(g, [[b - 10 * z, max(t0 + 6, b0 - 30 * z + d * .55)], [b + 10 * z, max(t0 + 6, b0 - 30 * z + d * .55)]], '#55626d', max(2, 5 * z));
    pen.box(g, lx - 70 * z, py, 140 * z, 9 * z, 4 * z, '#8d9aa5'); pen.ball(g, lx, py - 26 * z, 27 * z, '#d8433b'); pen.line(g, [[lx, py - 50 * z], [lx + 5 * z, py - 62 * z]], '#6b4a2c', max(1.6, 3.4 * z)); dial(g, x + bw * .25, by - bh * .5, min(bw * .22, bh * .45), v.vc, {bare: 1, c: CP});
    return {x, by, bt, bw, lx, a, b, b0, py, z, px};
  };
  const pair = (g, w, h, m) => {
    const {small} = m, [A, B] = split(m, .5), q = lap(m, 15, {k: 2.2, rest: 1, still: .21}), v = at(q, base), px = small ? 13 : 15; room(g, w, h, m); const b = board(g, A, m, v, {}), k = kitchen(g, B, m, v); pen.text(g, small ? '450배 느리게' : '회로는 450배 느리게', b.cx, b.ym + (small ? 22 : 44), 13, {halo: 0, c: C.soft});
    pen.text(g, '저항', b.rx, b.Y0 + (small ? 20 : 32), px, {w: 600, c: RS}); pen.text(g, '코일', b.X1 - 50 * b.z - (small ? 4 : 0), b.ym, px, {al: 'right', w: 600, c: COT}); pen.text(g, '축전기', b.cx, b.Y1 - b.ph - (small ? 11 : 16), px, {w: 600, c: CP});
    pen.text(g, small ? '무게' : '무게 = 전지', k.lx + 78 * k.z, k.py - 34 * k.z, px, {al: 'left', w: 600, c: BT}); pen.text(g, small ? '질량' : '질량 = 코일', k.lx + 78 * k.z, k.py - 34 * k.z + (small ? 15 : 22), px, {al: 'left', w: 600, c: COT}); pen.text(g, small ? '용수철 = 축전기, 기름 = 저항' : '용수철 = 축전기', small ? k.x : k.a - 2, k.by + (small ? 14 : 20), px, {al: small ? 'center' : 'center', w: 600, c: small ? INK : CP}); if (!small) pen.text(g, '기름 = 저항', k.b + 62 * k.z, k.by + 20, px, {w: 600, c: RS});
  };
  /* 모두 합친 곡선 */
  const whole = (g, w, h, m) => {
    const {small} = m, B = area(m), q = lap(m, 32, {k: 5, rest: 1.6, still: .99}), v = at(q, base), px = small ? 13 : 16, h1 = B.h * .6, gp = small ? 4 : 10; room(g, w, h, m);
    const S = scope(g, {...B, h: h1}, m, {T: 32, y0: 0, y1: 19.5, nm: small ? '축전기 전압' : '축전기의 전압', nr: 1, ys: Y10, cap: '200배 느리게', top: small ? 12 : 22}), Q = scope(g, {...B, y: B.y + h1 + gp, h: B.h - h1 - gp}, m, {T: 32, y0: -75, y1: 95, nm: '전류', nc: BLU, ys: [[0, '0']], top: small ? 6 : 12}); g.save(); g.globalAlpha = q.al;
    for (const k of [-1, 1]) wave(g, S, t => 10 + k * M.wrap(t, 20, 100, 10), 0, 32, GOLD, small ? 1.3 : 2, {dash: [6, 5]}); wave(g, S, VC(base), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, v.vc / (q.al || 1), LIT); wave(g, Q, IC(base), 0, q.u, BLU, WL(m), {glow: 1}); tip(g, Q, q.u, v.i / (q.al || 1), BLU); g.restore();
    pen.text(g, small ? '점선 안에서 줄어요' : '점선은 e의 −γt제곱으로 줄어요', S.X(small ? 11 : 12), S.Y(small ? 16.4 : 17.6), px, {al: 'left', halo: 0, w: 600, c: GOLD});
    if (q.u > 12.7) { const y = S.Y(3.2); pen.line(g, [[S.X(6.315), y], [S.X(12.63), y]], '#fff', small ? 1.4 : 2.2); for (const t of [6.315, 12.63]) pen.line(g, [[S.X(t), y - 5], [S.X(t), y + 5]], '#fff', small ? 1.4 : 2.2); pen.text(g, '6.3 ms', S.X(9.47), y + (small ? 11 : 17), px, {halo: 0, w: 600, c: '#fff'}); }
    if (q.u > 27) pen.text(g, small ? '축전기가 막아 0' : '이제는 축전기가 막아 전류 0', Q.X(31.5), Q.Y(0) - (small ? 16 : 28), px, {al: 'right', halo: 0, w: 600, c: BLU});
  };
  /* 바꿔 보기: 첫 꼭대기를 끈다 */
  const F1 = m => { const [A, B] = split(m, m.small ? .36 : .4); return [A, B, {T: 32, y0: 0, y1: 20.5, nm: m.small ? '축전기 전압' : '축전기의 전압', ys: Y10, cap: '200배 느리게'}]; };
  const bare = (m, B, o) => { const {small} = m, p = small ? 4 : 9, l = o.l ?? (small ? 30 : 46), b = small ? 18 : 26, a = o.top ?? (small ? 22 : 34); return {x: t => B.x + p + l + (B.w - p * 2 - l - (small ? 6 : 14)) * t / o.T, y: v => B.y + B.h - p - b - (B.h - p * 2 - b - a) * (v - o.y0) / (o.y1 - o.y0), t: x => (x - B.x - p - l) / (B.w - p * 2 - l - (small ? 6 : 14)) * o.T, v: y => o.y0 + (B.y + B.h - p - b - y) / (B.h - p * 2 - b - a) * (o.y1 - o.y0)}; };
  const free1 = (g, w, h, m) => {
    const {small, s, b} = m, [A, B, o] = F1(m), q = m.hold ? {u: 32, al: 1, sw: 1} : lap(m, 32, {k: 5, rest: 1.2, still: .5}), v = at(q, s); room(g, w, h, m); board(g, A, m, v, {vt: small ? '' : 'c'}); const S = scope(g, B, m, o);
    if (b.R !== s.R || b.L !== s.L || b.C !== s.C) wave(g, S, VC(b), 0, 32, 'rgba(190,210,212,.6)', small ? 1.3 : 2, {dash: [5, 5]}); wave(g, S, VC(s), 0, 32, 'rgba(125,240,178,.4)', small ? 1.6 : 2.6); g.save(); g.globalAlpha = q.al; wave(g, S, VC(s), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, v.vc / (q.al || 1), LIT); g.restore();
    const K = part1.knobs(m)[0]; if (K) { const t = `${num(M.peak(s.R, s.L, s.C), 1)} V`; { const r = small ? 11 : 14; pen.knob(g, K.x, K.y, HI, 'x', m.hot === 'p' || m.hold === 'p', r); pen.dot(g, K.x, K.y, r - 3.6, '#fff'); for (let j = 0; j < 4; j++) { const c = cos(j * PI / 2), n = sin(j * PI / 2), f = (a, e) => [K.x + (a * c - e * n) * r, K.y + (a * n + e * c) * r]; pen.area(g, [f(.66, 0), f(.34, -.2), f(.34, .2)], HI); } } pen.chip(g, t, min(K.x + (small ? 16 : 24), B.x + B.w - 60), K.y - (small ? 2 : 4), small ? 13 : 16, {al: 'left', c: HI, W: w}); } else pen.text(g, '10 V를 넘지 않아요', S.X(16), S.Y(13), small ? 13 : 16, {halo: 0, w: 600, c: GOLD});
  };
  /* 문제: 첫 골짜기의 자리 */
  const valley = (g, w, h, m) => {
    const {small, s, b, ui} = m, [A, B] = split(m, small ? .36 : .4), wait = ui.wait === 1 || m.hold, q = wait ? {u: 0, al: 1, sw: 0} : lap(m, 15.6, {k: 4, h: .5, once: 1, still: 1}), v = at(q, s), px = small ? 13 : 16; room(g, w, h, m); const G = board(g, A, m, v, {}), S = scope(g, B, m, {T: 16, y0: 0, y1: 19, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10, capT: '250배 느리게'});
    wave(g, S, VC(b), 0, 16, 'rgba(190,210,212,.5)', small ? 1.3 : 2, {dash: [5, 5]}); for (const [t, c, n] of [[6.3, '#c6d6d8', small ? '6.3' : '처음 6.3 ms'], [12.6, GOLD, small ? '목표 12.6' : '목표 12.6 ms']]) { pen.line(g, [[S.X(t), S.Y(1.4)], [S.X(t), S.Y(c === GOLD ? 16 : 4.6)]], c, small ? 1.6 : 2.4, [4, 4]); pen.text(g, n, S.X(t), S.Y(0) + (small ? 9 : 13), 13, {halo: 0, w: 600, c}); } wave(g, S, VC(s), 0, q.u, LIT, WL(m), {glow: 1}); if (q.u) tip(g, S, q.u, v.vc, LIT); pen.chip(g, `${num(s.C)} μF`, G.cx, G.Y1 - G.ph - (small ? 14 : 22), px, {c: CP, W: w});
  };
  /* 문제: 전류가 가장 셀 때의 코일 */
  const TI = (() => { let b = 0, k = 0; for (let t = 0; t < 3; t += .002) { const i = M.go(t, 20, 100, 10).i; if (i > b) { b = i; k = t; } } return k; })();
  const crest = (g, w, h, m, done) => {
    const {small} = m, K = [[0, 0], [.6, 0], [1.8, TI], [4, TI], [5.2, TP], [6, TP], [6.4, TP]], t = m.t % 6.4, u = still ? TI : key(m.t, K, 1), al = still ? 1 : 1 - ease((t - 6) / .4), q = {u, al, sw: still ? 1 : t > 6 ? al : ease(t / .5)}, v = at(q, base), [A, B] = split(m, .5), px = small ? 13 : 16, hit = still || (t > 1.8 && t < 4); room(g, w, h, m); board(g, A, m, v, {vt: 'l', ask: done ? '' : 'l'});
    const S = scope(g, B, m, {T: 3.4, y0: 0, y1: 105, nm: '전류', nc: BLU, ys: [[0, '0']], l: small ? 16 : 30, cap: '약 800배 느리게'}); g.save(); g.globalAlpha = al; wave(g, S, IC(base), 0, u, BLU, WL(m), {glow: 1}); tip(g, S, u, v.i / (al || 1), BLU); g.restore();
    if (hit) { const y = S.Y(M.go(TI, 20, 100, 10).i); if (done) { pen.line(g, [[S.X(TI - .9), y], [S.X(TI + .9), y]], GOLD, small ? 2 : 3.4); pen.text(g, '기울기 0', S.X(TI), y - (small ? 13 : 22), px, {halo: 0, w: 600, c: GOLD}); } else ring(g, S.X(TI), y, small ? 9 : 15, GOLD, small ? 1.8 : 3); }
  };
  /* ── 축전기들의 높이 견주기 ── L: [이름, 회로, 가리기]. T ms */
  const tanks = (g, w, h, m, L, o = {}) => {
    const {small} = m, B = area(m), q = lap(m, o.T || 32, {k: o.k || 5, rest: o.rest ?? 1.6, still: o.still ?? .16, h: .5}), n = L.length, cw = B.w / n, tw = min(cw * .34, small ? 40 : 92), yb = B.y + B.h - (small ? 34 : 58), yt = B.y + (small ? 24 : 14), K = (yb - yt) / 21, Y = v => yb - v * K, px = small ? 13 : 17; room(g, w, h, m); card(g, B);
    pen.box(g, B.x + 6, Y(10.5), B.w - 12, K, 2, 'rgba(200,64,58,.12)'); pen.line(g, [[B.x + 6, Y(10)], [B.x + B.w - 6, Y(10)]], 'rgba(200,64,58,.75)', small ? 1.4 : 2.2, [6, 5]); pen.text(g, '10 V', B.x + (small ? 7 : 14), Y(10) - (small ? 11 : 17), 13, {al: 'left', w: 600, c: BT});
    L.forEach(([t, s, k], i) => {
      const x = B.x + cw * (i + .5) + (small ? 6 : 12), f = VC(s), v = k ? 0 : f(q.u) * q.al; pen.box(g, x - tw / 2, yt, tw, yb - yt, 5, 'rgba(210,226,228,.5)'); if (v > .05) { const a = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); a.addColorStop(0, '#2c9c67'); a.addColorStop(.45, '#5cc794'); a.addColorStop(1, '#258657'); pen.box(g, x - tw / 2, Y(v), tw, yb - Y(v), 3, a); } pen.line(g, [[x - tw / 2, yt], [x - tw / 2, yb], [x + tw / 2, yb], [x + tw / 2, yt]], '#73828d', small ? 2 : 3.4); pen.line(g, [[x - tw / 2 + 2, Y(10)], [x + tw / 2 - 2, Y(10)]], 'rgba(200,64,58,.85)', small ? 1.4 : 2.2, [6, 5]);
      pen.text(g, t, x, yb + (small ? 11 : 20), px, {halo: 0, w: 600, c: INK}); if (k) { pen.text(g, '?', x, Y(5), small ? 30 : 58, {halo: 0, w: 700, c: HI}); return; }
      let pk = 0; if (s.R < Rc(s) * .97 && !o.nopk) { pk = M.peak(s.R, s.L, s.C); if (q.u > M.period(s.R, s.L, s.C) / 2) { const a = q.al; g.save(); g.globalAlpha = a; const d = small && i === n - 1 ? -1 : 1; pen.line(g, [[x + d * (tw / 2 + 2), Y(pk)], [x + d * (tw / 2 + (small ? 9 : 16)), Y(pk)]], HI, small ? 2 : 3); pen.text(g, `${trim(pk, 1)} V`, x + d * (tw / 2 + (small ? 11 : 20)), Y(pk), 13, {al: d > 0 ? 'left' : 'right', w: 600, c: HI}); g.restore(); } }
      const ts = o.noset || !s.R ? 1e9 : settle(s), on = q.u >= ts; pen.text(g, on ? (small ? `${num(ts, 1)} ms` : `${num(ts, 1)} ms에 자리 잡음`) : o.sub?.[i] ?? (s.R ? (small ? `${num(min(q.u, 99), 1)} ms` : `${num(q.u, 1)} ms`) : ''), x, yb + (small ? 26 : 42), small ? 13 : 15, {halo: 0, w: on ? 700 : 400, c: on ? CP : C.soft});
    });
    pen.text(g, `${round(1000 / (o.k || 5))}배 느리게`, small ? B.x + B.w - 6 : B.x + 14, B.y + (small ? 11 : 20), 13, {al: small ? 'right' : 'left', halo: 0, c: C.soft});
  };

  /* ══ 2. 딱 맞는 저항 ══ */
  const LR = (a, b, k) => exp(mix(log(a), log(b), k)), tenR = r => round(r / 10) * 10;
  const band = (g, S) => { pen.box(g, S.X(0), S.Y(10.5), S.X(S.T) - S.X(0), S.Y(9.5) - S.Y(10.5), 0, 'rgba(255,159,143,.16)'); };
  const flag = (g, S, ts, t, m, c = GOLD) => { const {small} = m, x = S.X(min(ts, S.T)), rt = x > mix(S.x0, S.x1, .6); pen.line(g, [[x, S.Y(0)], [x, S.Y(12.6)]], c, small ? 1.6 : 2.6, [4, 4]); pen.text(g, t, x + (rt ? -1 : 1) * (small ? 5 : 9), S.Y(2.2), small ? 13 : 16, {al: rt ? 'right' : 'left', halo: 0, w: 600, c}); };
  const turnR = (g, w, h, m, done) => {
    const {small} = m, [A, B] = split(m, small ? .4 : .44), px = small ? 13 : 16, o = {T: 34, y0: 0, y1: 19, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10}; room(g, w, h, m);
    if (!done) { const q = lap(m, 34, {k: 7, rest: 1.2, still: .99}), v = at(q, base), G = board(g, A, m, v, {}), S = scope(g, B, m, {...o, cap: small ? '' : '140배 느리게'}); pen.chip(g, '20 Ω', G.rx, G.Y0 + (small ? 24 : 38), px, {c: RS}); band(g, S); g.save(); g.globalAlpha = q.al; wave(g, S, VC(base), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, v.vc / (q.al || 1), LIT); const ts = settle(base); if (q.u > ts) flag(g, S, ts, `${num(ts)} ms에 자리 잡음`.replace(small ? '에 자리 잡음' : '~', ''), m); g.restore(); return; }
    const k = still ? 1 : key(m.t, [[0, 0], [.6, 0], [2.8, 1], [4.6, 1], [6.2, 2], [7.6, 2], [8.8, 0]]), R = k < 1 ? LR(20, 200, k) : LR(200, 1000, k - 1), s = {...base, R}, ts = settle({...base, R: round(R * 2) / 2}), G = board(g, A, m, {...ZERO, vc: 10, sw: 1}, {}), S = scope(g, B, m, o); pen.chip(g, `${num(tenR(R))} Ω`, G.rx, G.Y0 + (small ? 24 : 38), px, {c: RS}); band(g, S); wave(g, S, VC(s), 0, 34, LIT, WL(m), {glow: 1}); flag(g, S, ts, `${num(ts, ts < 10 ? 1 : 0)} ms`, m);
  };
  /* 전압–전류 평면의 길 */
  const spiral = (g, w, h, m) => {
    const {small} = m, [A, B] = split(m, small ? .5 : .52), L = [[20, 24, 5], [60, 14, 5], [200, 8, 4]], D = L.map(([, T, k]) => T / k + 1), all = D[0] + D[1] + D[2], px = small ? 13 : 16; let t = still ? 4 : m.t % all, i = 0; while (i < 2 && t >= D[i]) t -= D[i++]; const [R, T, k] = L[i], u = still ? 16 : clamp((t - .3) * k, 0, T), al = still ? 1 : min(1, 1 - ease((t - D[i] + .3) / .3)), s = {...base, R}, v = u > 0 ? M.go(u, R, 100, 10) : ZERO, l = small ? 14 : 30, X = k => A.x + l + (A.w - l - (small ? 10 : 24)) * k / 19, y0 = A.y + A.h * (small ? .52 : .53), K = (A.h * .52 - (small ? 24 : 46)) / 92, Y = c => y0 - c * K; room(g, w, h, m); card(g, A);
    pen.line(g, [[X(0), y0], [X(19), y0]], GREY, 1.5); pen.line(g, [[X(0), Y(90)], [X(0), Y(-72)]], GREY, 1.5); pen.text(g, '전류', X(0) + (small ? 4 : 8), A.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: CU}); pen.text(g, small ? '가로: 전압, 빨간 점: 10 V' : '가로는 축전기의 전압, 빨간 점은 10 V', A.x + A.w / 2, A.y + A.h - (small ? 12 : 20), small ? 13 : 15, {halo: 0, w: 600, c: CP});
    const way = (r, a, b) => { const n = clamp(round((b - a) * 14), 6, 340); return Array.from({length: n + 1}, (_, j) => { const q = M.go(mix(a, b, j / n), r, 100, 10); return [X(q.vc), Y(q.i)]; }); }; L.forEach(([r, e], j) => { if (j !== i) pen.line(g, way(r, 1e-4, e), 'rgba(140,155,165,.35)', small ? 1.2 : 2); }); pen.dot(g, X(10), y0, small ? 4 : 7, BT);
    g.save(); g.globalAlpha = al; if (u > 0) pen.line(g, way(R, 1e-4, u), HI, small ? 2.4 : 4); pen.dot(g, X(v.vc), Y(v.i), small ? 5 : 8.5, HI); g.restore(); pen.chip(g, `${R} Ω`, A.x + A.w - (small ? 6 : 14), A.y + (small ? 14 : 26), px, {al: 'right', c: RS, W: w});
    const S = scope(g, B, m, {T: 24, y0: 0, y1: 19, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10, cap: '200배 느리게'}); g.save(); g.globalAlpha = al; wave(g, S, VC(s), 0, u, LIT, WL(m), {glow: 1}); tip(g, S, u, v.vc, LIT); g.restore();
  };
  /* 두 막대가 같아지는 저항 */
  const edge = (g, w, h, m) => {
    const {small} = m, a = area(m), hb = a.h * (small ? .42 : .38), A = {...a, h: hb}, B = {...a, y: a.y + hb + (small ? 5 : 12), h: a.h - hb - (small ? 5 : 12)}, R = still ? 150 : key(m.t, [[0, 20], [.7, 20], [4.4, 200], [6.8, 200], [8, 20]]), px = small ? 13 : 16, x0 = A.x + (small ? 62 : 120), W = A.w - (small ? 72 : 144), bh = small ? 21 : 38, y1 = A.y + hb * (small ? .3 : .3), y2 = A.y + hb * (small ? .74 : .72), f = (R / 200) ** 2; room(g, w, h, m); card(g, A);
    pen.text(g, '1/LC', x0 - 10, y1, px, {al: 'right', halo: 0, w: 600, c: CP}); pen.box(g, x0, y1 - bh / 2, W, bh, 4, CP); pen.text(g, '(R/2L)²', x0 - (small ? 5 : 10), y2, px, {al: 'right', halo: 0, w: 600, c: RS}); pen.box(g, x0, y2 - bh / 2, W, bh, 4, 'rgba(35,110,190,.16)'); pen.box(g, x0, y2 - bh / 2, W * f, bh, 4, RS);
    if (f < (small ? .66 : .84)) pen.text(g, small ? '남은 것 ω₁²' : '남은 것이 ω₁²', x0 + W * (1 + f) / 2, y2, px, {halo: 0, w: 600, c: CU}); pen.line(g, [[x0 + W, y1 - bh / 2 - 4], [x0 + W, y2 + bh / 2 + 4]], HI, small ? 1.5 : 2.4, [5, 4]);
    const s = {...base, R}, S = scope(g, B, m, {T: 24, y0: 0, y1: 19.5, nm: small ? '축전기 전압' : '축전기의 전압', nr: 1, ys: Y10, top: small ? 8 : 18}); wave(g, S, VC(s), 0, 24, LIT, WL(m), {glow: 1}); pen.chip(g, `R = ${num(tenR(R))} Ω`, S.x1 - (small ? 6 : 14), S.Y(3.4), px, {al: 'right', c: RS, W: w}); if (R > 199) pen.text(g, small ? '출렁임 없음' : 'ω₁ = 0, 출렁임이 사라져요', S.X(11), S.Y(6.4), px, {halo: 0, w: 600, c: GOLD});
  };
  /* 지나친 저항: 처음은 L/R, 나중은 RC */
  const creep = (g, w, h, m) => {
    const {small} = m, [A, B] = split(m, small ? .38 : .36), s = {...base, R: 1000}, t = still ? 6 : m.t % 8.4, u1 = clamp((t - .5) / 2, 0, 1) * .5, u2 = clamp((t - 3) / 3.4, 0, 1) * 34, al = still ? 1 : 1 - ease((t - 8) / .4), px = small ? 13 : 16; room(g, w, h, m);
    const S = scope(g, A, m, {T: .5, y0: 0, y1: 11.6, nm: small ? '처음 0.5 ms' : '처음 0.5 ms의 전류', nc: BLU, ys: small ? [[0, '0']] : [[0, '0'], [10, '10 mA', DIM]], l: small ? 16 : 56}), Q = scope(g, B, m, {T: 34, y0: 0, y1: 11.6, nm: small ? '30 ms 동안의 전압' : '그 뒤 30 ms 동안의 축전기 전압', ys: Y10}); g.save(); g.globalAlpha = al;
    if (u1) { wave(g, S, IC(s), 0, u1, BLU, WL(m), {glow: 1}); tip(g, S, u1, M.go(u1, 1000, 100, 10).i, BLU); } if (u1 > .1) { pen.line(g, [[S.X(.1), S.Y(0)], [S.X(.1), S.Y(6.32)]], GOLD, small ? 1.6 : 2.4, [4, 4]); pen.text(g, small ? 'L/R' : 'L/R = 0.1 ms', S.X(.1) + (small ? 6 : 10), S.Y(2), px, {al: 'left', halo: 0, w: 600, c: GOLD}); }
    wave(g, Q, k => M.rc(k, 1000, 10), 0, 34, '#ffffff', small ? 1.5 : 2.4, {dash: [3, 6]}); if (u2) { wave(g, Q, VC(s), 0, u2, LIT, WL(m), {glow: 1}); tip(g, Q, u2, M.go(u2, 1000, 100, 10).vc, LIT); } g.restore(); pen.text(g, small ? '점선: 코일이 없을 때' : '흰 점선은 코일이 없는 회로', Q.X(33), Q.Y(3.6), px, {al: 'right', halo: 0, w: 600, c: '#dfeaea'}); if (t > 6) pen.text(g, small ? '거의 RC 충전' : '거의 똑같이 RC = 10 ms로 차요', Q.X(33), Q.Y(1.9), px, {al: 'right', halo: 0, w: 600, c: GOLD});
  };
  /* 회로판의 신호선. ns */
  const WN = 1 / sqrt(10e-9 * 10e-12) * 1e-9, EDG = [[3, 1], [15, -1], [27, 1], [39, -1]], sig = R => t => EDG.reduce((a, [e, d]) => a + d * M.unit(t - e, R / 20, WN), 0);
  const signal = (g, w, h, m) => {
    const {small} = m, a = area(m), gp = small ? 5 : 12, H1 = (a.h - gp) / 2, q = lap(m, 50, {k: 10, h: .3, rest: 1.6, still: .99}), px = small ? 13 : 15, lw = a.w * (small ? .36 : .34); room(g, w, h, m);
    [[5, 0], [45, 1]].forEach(([R, r], i) => {
      const y = a.y + i * (H1 + gp), A = {x: a.x, y, w: lw, h: H1}, B = {x: a.x + lw + gp, y, w: a.w - lw - gp, h: H1}, f = sig(R), hi = EDG.reduce((s, [e, d]) => s + (q.u > e ? d : 0), 0) * q.al, lv = clamp(f(q.u), 0, 1) * q.al, c = small ? 26 : 56, ym = y + H1 * (small ? .4 : .42), xa = A.x + (small ? 20 : 48), xb = A.x + lw - (small ? 20 : 48); card(g, A, '#2f7a57');
      pen.line(g, [[xa, ym], [xb, ym]], '#e0b65a', small ? 3 : 6); for (const [x, k] of [[xa, hi], [xb, lv]]) { pen.box(g, x - c / 2, ym - c / 2, c, c, 4, '#232a30'); for (const u of [-.3, 0, .3]) for (const d of [-1, 1]) pen.box(g, x + u * c - 2, ym + d * c / 2 - (d < 0 ? 5 : 0), 4, 5, 0, '#c8d0d4'); pen.dot(g, x, ym, small ? 4.5 : 9, `rgba(255,${round(120 + 90 * k)},90,${.25 + .75 * k})`); }
      const xm = (xa + xb) / 2; if (r) { const e = small ? 13 : 24; pen.box(g, xm - e, ym - e * .5, e * 2, e, 3, '#1d2429'); pen.box(g, xm - e, ym - e * .5, e * .4, e, 2, '#dfe5e8'); pen.box(g, xm + e * .6, ym - e * .5, e * .4, e, 2, '#dfe5e8'); } pen.text(g, r ? (small ? '40 Ω: 깨끗해요' : '40 Ω 저항') : small ? '전선뿐: 울려요' : '짧은 전선뿐', xm, y + H1 - (small ? 15 : 28), px, {halo: 0, w: 600, c: '#fff'});
      const S = scope(g, B, m, {T: 50, y0: -.95, y1: 1.95, nm: '', ys: [[1, '1', DIM], [0, '0']], l: small ? 16 : 28, top: small ? 4 : 10, cap: i ? (small ? '1억 배 느리게' : '약 1억 배 느리게') : ''}); g.save(); g.globalAlpha = q.al; wave(g, S, f, 0, q.u, r ? LIT : RED, WL(m) * .85, {glow: 1}); tip(g, S, q.u, f(q.u), r ? LIT : RED); g.restore(); if (!small) pen.text(g, r ? '받는 칩: 깨끗해요' : '받는 칩: 울려요', S.x1 - (small ? 6 : 14), S.yt + (small ? 10 : 16), 13, {al: 'right', halo: 0, w: 600, c: r ? LIT : RED});
    });
  };
  /* 바꿔 보기: 저항–시간 곡선의 점 */
  const U2 = m => { const [A, B] = split(m, m.small ? .5 : .5), {small} = m, l = small ? 24 : 46, x0 = B.x + l, x1 = B.x + B.w - (small ? 10 : 24), y0 = B.y + B.h - (small ? 22 : 50), y1 = B.y + (small ? 26 : 46), hi = 40; return {A, B, x0, x1, y0, y1, hi, X: r => mix(x0, x1, log(r / 10) / log(100)), Y: t => y0 - (y0 - y1) * min(t, hi * 1.04) / hi, R: x => exp(clamp((x - x0) / (x1 - x0), 0, 1) * log(100)) * 10}; }, UC = {k: '', p: []};
  const free2 = (g, w, h, m) => {
    const {small, s, b} = m, U = U2(m), px = small ? 13 : 16, q = m.hold ? {u: 34, al: 1, sw: 1} : lap(m, 34, {k: 6.5, rest: 1.2, still: .5}), ts = settle(s), k = `${s.L}|${s.C}`; room(g, w, h, m); const S = scope(g, U.A, m, {T: 34, y0: 0, y1: 19.5, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10, cap: small ? '150배 느리게' : '약 150배 느리게'}); band(g, S);
    if (b.R !== s.R || b.L !== s.L || b.C !== s.C) wave(g, S, VC(b), 0, 34, 'rgba(190,210,212,.55)', small ? 1.3 : 2, {dash: [5, 5]}); wave(g, S, VC(s), 0, 34, 'rgba(125,240,178,.4)', small ? 1.6 : 2.6); g.save(); g.globalAlpha = q.al; wave(g, S, VC(s), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, q.u > 0 ? M.go(q.u, s.R, s.L, s.C).vc : 0, LIT); g.restore();
    if (UC.k !== k) { UC.k = k; UC.p = Array.from({length: 120}, (_, i) => { const r = 10 * 100 ** (i / 119); return [r, M.settle(r, s.L, s.C)]; }); }
    card(g, U.B); const K = Rc(s); g.save(); g.beginPath(); g.rect(U.x0 - 2, U.y1 - 8, U.x1 - U.x0 + 4, U.y0 - U.y1 + 10); g.clip(); pen.line(g, [[U.X(K), U.y0], [U.X(K), U.y1]], HI, small ? 1.4 : 2.2, [5, 5]); pen.line(g, UC.p.map(([r, t]) => [U.X(r), U.y0 - (U.y0 - U.y1) * t / U.hi]), '#8a6100', small ? 2.2 : 3.6); g.restore(); pen.line(g, [[U.x0, U.y1 - 4], [U.x0, U.y0], [U.x1, U.y0]], GREY, 1.6);
    for (const t of [0, 20, 40]) pen.text(g, `${t}`, U.x0 - (small ? 4 : 8), U.Y(t), 13, {al: 'right', halo: 0, c: C.soft}); for (const r of [10, 100, 1000]) pen.text(g, small && r > 999 ? '1000 Ω' : `${r}`, r > 999 ? U.x1 + (small ? 6 : 10) : U.X(r), U.y0 + (small ? 11 : 15), 13, {al: r > 999 ? 'right' : 'center', halo: 0, c: C.soft}); pen.text(g, small ? '자리 잡는 시간 ms' : '자리 잡는 시간 (ms)', U.B.x + (small ? 6 : 16), U.B.y + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600, c: '#8a6100'}); if (!small) pen.text(g, '저항 (Ω)', U.x1 + 10, U.y0 + 34, 13, {al: 'right', halo: 0, c: RS});
    const x = U.X(s.R), y = U.Y(ts); pen.knob(g, x, y, RS, 'x', m.hot === 'R' || m.hold === 'R', small ? 11 : 14); const t = `${num(s.R)} Ω, ${num(ts, 1)} ms`; pen.chip(g, t, (U.x0 + U.x1) / 2 + (small ? 8 : 16), U.y1 + (small ? 26 : 44), px, {c: RS, W: w}); pen.text(g, '임계', U.X(K) + (small ? 4 : 8), U.y1 + (small ? 4 : 6), 13, {al: 'left', w: 600, c: HI});
  };
  /* 문제들 */
  const need = (g, w, h, m, done) => {
    const {small} = m, s = {R: done ? 100 : 20, L: 50, C: 20}, [A, B] = split(m, small ? .42 : .46), q = lap(m, 26, {k: 6, rest: 1.4, still: .99}), v = at(q, s), px = small ? 13 : 16, G = (room(g, w, h, m), board(g, A, m, v, {i0: 180}));
    pen.chip(g, done ? '100 Ω' : '? Ω', G.rx, G.Y0 + (small ? 24 : 38), px, {c: RS}); pen.text(g, '50 mH', G.X1 - (small ? 20 : 54), G.ym, px, {al: 'right', w: 600, c: COT}); pen.text(g, '20 μF', G.cx, G.Y1 - G.ph - (small ? 11 : 17), px, {w: 600, c: CP});
    const S = scope(g, B, m, {T: 26, y0: 0, y1: 19, nm: done || small ? '축전기 전압' : '20 Ω일 때의 축전기 전압', ys: Y10, cap: '170배 느리게'}); if (done) wave(g, S, VC({...s, R: 20}), 0, 26, 'rgba(190,210,212,.55)', small ? 1.3 : 2, {dash: [5, 5]}); g.save(); g.globalAlpha = q.al; wave(g, S, VC(s), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, v.vc / (q.al || 1), LIT); g.restore();
  };
  /* 전지가 한 일의 몫: 저항이 달라도 */
  const heat = (g, w, h, m, done) => {
    const {small} = m, a = area(m), q = lap(m, 45, {k: 9, rest: 1.8, still: .99}), px = small ? 13 : 16, yb = a.y + a.h - (small ? 44 : 78), yt = a.y + (small ? 24 : 46), K = (yb - yt) / 560, bw = small ? 34 : 74; room(g, w, h, m); card(g, a); pen.line(g, [[a.x + 12, yb], [a.x + a.w - 12, yb]], GREY, 1.6);
    pen.line(g, [[a.x + 12, yb - 500 * K], [a.x + a.w - 12, yb - 500 * K]], 'rgba(120,140,150,.6)', 1.4, [5, 5]); pen.text(g, '½CV²', a.x + a.w / 2, yb - 500 * K, 13, {w: 600, c: C.soft});
    [100, 1000].forEach((R, i) => { const e = M.energy(max(q.u, 1e-6), R, 100, 10), x = a.x + a.w * (i ? .76 : .24), d = small ? 24 : 54; [['축전기', e.cap, CP, -1], ['저항의 열', e.heat, '#d2443a', 1]].forEach(([n, v, c, s]) => { const X = x + s * d, H = v * q.al * K, hide = i && s > 0 && !done; if (hide) pen.text(g, '?', X, yb - 200 * K, small ? 32 : 62, {halo: 0, w: 700, c: HI}); else if (H > 1) pen.box(g, X - bw / 2, yb - H, bw, H, 3, c); pen.text(g, small ? n.replace('저항의 ', '') : n, X, yb + (small ? 11 : 19), small ? 13 : 15, {halo: 0, w: 600, c}); }); pen.text(g, `저항 ${R} Ω`, x, yb + (small ? 29 : 50), px, {halo: 0, w: 700, c: RS}); });
    pen.text(g, '110배 느리게', a.x + a.w - (small ? 6 : 14), a.y + (small ? 11 : 20), 13, {al: 'right', halo: 0, c: C.soft});
  };
  const match = (g, w, h, m) => {
    const {small, s, ui} = m, [A, B] = split(m, small ? .42 : .44), wait = ui.wait === 1 || m.hold, q = wait ? {u: 0, al: 1, sw: 0} : lap(m, 26, {k: 6.5, h: .5, once: 1, still: 1}), v = at(q, s), px = small ? 13 : 16; room(g, w, h, m); const G = board(g, A, m, v, {}); pen.chip(g, `${num(s.R)} Ω`, G.rx, G.Y0 + (small ? 24 : 38), px, {c: RS}); pen.text(g, '40 μF', G.cx, G.Y1 - G.ph - (small ? 11 : 17), px, {w: 600, c: CP}); pen.text(g, '100 mH', G.X1 - (small ? 20 : 54), G.ym + (small ? 18 : 0), px, {al: 'right', w: 600, c: COT});
    const S = scope(g, B, m, {T: 26, y0: 0, y1: 19, nm: small ? '축전기 전압' : '축전기의 전압', ys: Y10, cap: '150배 느리게'}); band(g, S); wave(g, S, VC(s), 0, q.u, LIT, WL(m), {glow: 1}); tip(g, S, q.u, v.vc, LIT); if (q.u >= 26) { const ts = settle(s); if (ts < 26) flag(g, S, ts, `${num(ts, 1)} ms`, m); }
  };

  const part1 = {
    k: '스위치', nick: '스위치를 닫으면',
    s: {...base}, b: {...base}, act: 'R', cols: '1fr 1.05fr 1fr 1.1fr',
    n: {
      R: {i: 1, at: [0, 0], n: '저항 R', u: 'Ω', min: 10, max: 600, step: 10, x0: 0, c: RS},
      L: {i: 1, at: [0, 1], n: '코일의 L', u: 'mH', min: 50, max: 400, step: 10, x0: 0, c: CO, t: COT},
      g: {at: [1, 0], n: '줄어드는 빠르기 γ', u: '/s', c: '#8a6100', f: s => M.gam(s.R, s.L), lo: () => 0, e: s => `${tint(RS, num(s.R) + ' Ω')} ÷ (2 × ${tint(COT, trim(s.L / 1000, 2) + ' H')})`},
      C: {i: 1, at: [1, 1], n: '축전기의 C', u: 'μF', min: 5, max: 40, step: 1, x0: 0, c: CP},
      W: {at: [2, 1], n: '출렁이는 빠르기 ω₁', u: '/s', c: CU, f: s => M.w1(s.R, s.L, s.C), lo: () => 0, e: s => (s.R < Rc(s) ? `√(1/LC − ${tint('#8a6100', num(M.gam(s.R, s.L)))}²)` : '출렁이지 않아요')},
      P: {at: [3, .5], n: '축전기 전압의 꼭대기', u: 'V', d: 1, c: HI, f: s => M.peak(s.R, s.L, s.C), lo: () => 0, hi: () => 20, e: s => (s.R < Rc(s) ? `10 V × (1 + ${num(M.peak(s.R, s.L, s.C) / 10 - 1, 2)})` : '10 V를 넘지 않아요')},
    },
    l: [['R', 'g'], ['L', 'g', 'L이 크면 천천히'], ['g', 'W'], ['C', 'W', 'L과 C가 크면 느리게'], ['g', 'P', '덜 잃을수록 높이'], ['W', 'P']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.val) m.ui.wait = 1; m.t = m.ui.val ? 0 : .6; },
    knobs(m) { if (!m.ui.k || m.s.R > Rc(m.s) * .93) return []; const [, B, o] = F1(m), b = bare(m, B, o); return [{id: 'p', x: b.x(M.period(m.s.R, m.s.L, m.s.C) / 2), y: b.y(M.peak(m.s.R, m.s.L, m.s.C)), r: m.small ? 30 : 40}]; },
    pull(m, id, x, y) { const [, B, o] = F1(m), b = bare(m, B, o), f = M.fit(clamp(b.t(x), 1.4, 14), clamp(b.v(y), 10.06, 19.9), m.s.L), C = clamp(round(f.C), 5, 40), R = clamp(round(f.R / 10) * 10, 10, max(10, floor(M.crit(m.s.L, C) * .09) * 10)); m.mem.own = 1; const act = C !== m.s.C ? 'C' : R !== m.s.R ? 'R' : m.act; m.set({C, R}, act); m.t = .6; },
    steps: [
      {
        k: '예상', h: '10 V 전지로 채우면<br>축전기는 몇 V까지 갈까요?', p: '빈 축전기에 코일과 작은 저항을 이었어요. 스위치를 닫으니 전압계 바늘이 올라가기 시작해요. 어디까지 갈까요?',
        s: {...base}, show: [], fix: ['R', 'L', 'C'], ui: {q: 1}, ask: ['10 V에서 딱 멈춘다', '10 V를 넘었다가 돌아온다', '10 V에 못 미친다'],
        a: {h: '17.3 V까지 넘어갔다가<br>출렁이며 10 V로 가요', show: ['P'], ui: {q: 2}, p: ['코일이 없으면 그래요. 코일이 있으면 10 V에 와도 전류가 바로 멈추지 않아요.', '맞아요. 10 V 전지로 채우는데 전지보다 높은 17.3 V까지 올라갔다 돌아와요.', '저항은 전류를 줄일 뿐이라 마지막에는 꼭 10 V가 돼요. 그 사이에는 오히려 넘어가요.']},
        go: '왜 넘어갈까요?',
      },
      {
        k: '처음', h: '닫은 순간에는<br>코일이 전류를 막아요', p: '전류가 0이라 저항의 전압도, 빈 축전기의 전압도 0이에요. 10 V를 코일이 모두 가져가요. 그래서 전류는 0에서 일정한 기울기로 늘기 시작해요. <b>처음 기울기 = V/L</b>',
        s: {...base}, show: ['L'], lit: ['L'], fix: ['R', 'L', 'C'], ui: {first: 1},
      },
      {
        k: '넘침', h: '10 V가 됐는데도<br>전류는 아직 세요', p: '코일은 흐르던 전류를 갑자기 멈추지 못하게 해요. 그래서 축전기가 전지와 같아진 뒤에도 전하를 계속 밀어 넣어요. 전류가 0이 될 때 17.3 V예요.',
        s: {...base}, show: ['L', 'P'], lit: ['P'], fix: ['R', 'L', 'C'], ui: {over: 1},
      },
      {
        k: '합', h: '한 바퀴 돌면<br>높이는 늘 제자리예요', p: '전지가 올린 10 V를 저항, 코일, 축전기가 나누어 내려요. 축전기가 10 V를 넘으면 코일이 오르막이 되어 전하를 밀어 올려요. <b>V = iR + L × (전류의 기울기) + q/C</b>',
        s: {...base}, show: ['P'], lit: ['P'], fix: ['R', 'L', 'C'], ui: {hill: 1},
      },
      {
        k: '짝', h: '저울에 사과를 올려도<br>바늘이 넘어갔다 와요', p: '전지는 사과의 무게, 코일은 질량, 저항은 막는 기름, 축전기는 용수철과 짝이에요. 식이 똑같아서 두 바늘이 함께 움직여요. <b>L ↔ m, R ↔ b, 1/C ↔ k</b>',
        s: {...base}, show: ['R', 'L', 'C'], lit: ['R', 'L', 'C'], fix: ['R', 'L', 'C'], ui: {pair: 1},
      },
      {
        k: '합치기', h: '저항이 줄이고<br>코일과 축전기가 흔들어요', p: '출렁이는 폭은 γ = R/2L로 줄고, 출렁이는 빠르기는 ω₁ = √(1/LC − γ²)이에요. 처음에는 코일이, 나중에는 축전기가 전류를 막아서 양쪽 끝에서 전류는 0이에요.',
        s: {...base}, lit: ['g', 'W'], fix: ['R', 'L', 'C'], ui: {all: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.R >= Rc(s) ? '저항이 커서<br>10 V를 넘지 않아요' : `꼭대기는 ${num(M.peak(s.R, s.L, s.C), 1)} V,<br>${num(M.period(s.R, s.L, s.C), 1)} ms마다 출렁여요`), p: '첫 꼭대기를 끌어 보세요. 위아래로는 저항이, 좌우로는 축전기가 바뀌어요. 점선은 처음 회로예요.',
        s: {R: 60, L: 100, C: 20}, b: {...base}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '스위치를 닫은 순간<br>전류의 기울기는 얼마일까요?', p: '전지는 12 V, 코일은 60 mH예요. 저항은 20 Ω, 축전기는 비어 있어요.',
            s: {R: 20, L: 60, C: 10}, b: {R: 20, L: 60, C: 10}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {sl: 1}, after: {sl: 2}, then: m => { m.t = 0; }, ask: ['0 A/s', '200 A/s', '0.2 A/s'], ok: 1,
            yes: '맞았어요. 200 A/s예요', yp: '닫은 순간에는 코일이 12 V를 모두 가져가요. 12 V ÷ 0.06 H = 200 A/s예요. 저항과 축전기는 처음 기울기에 상관없어요.',
            why: ['0인 것은 전류예요. 전류가 늘어나는 빠르기도 0일까요?', '', '단위를 바꿀 때 나눈 것과 곱한 것을 다시 살펴보세요. 60 mH는 몇 H일까요?'],
          },
          {
            h: '첫 골짜기가 2배 늦게 오도록<br>축전기를 맞추세요', p: '지금은 10 μF이고 6.3 ms에 첫 골짜기가 와요. 12.6 ms에 오게 하려면 몇 μF이어야 할까요?',
            s: {R: 20, L: 100, C: 10}, b: {...base}, act: 'C', show: ['C'], lit: ['C'], fix: ['R', 'L'], ui: {val: 1, wait: 1}, after: {wait: 0}, btn: '스위치 닫기', throw: () => 4.8, then: m => { m.set({C: 40}); m.t = 0; },
            ok: ({s}) => abs(s.C - 39) <= 1, yes: '맞았어요. 40 μF쯤이에요', yp: '저항이 작을 때 한 번 출렁이는 시간은 2π√(LC)예요. 제곱근이라 C가 4배여야 시간이 2배가 돼요.',
            no: ({s}) => (s.C < 38 ? '아직 일러요. 시간은 C의 제곱근을 따라 길어져요.' : '조금 늦었어요. C를 줄여 보세요.'),
          },
          {
            h: '전류가 가장 센 순간<br>코일의 전압은 얼마일까요?', p: '처음에는 코일이 10 V를 모두 가졌어요. 전류가 꼭대기에 닿은 바로 그 순간을 생각해요.',
            s: {...base}, b: {...base}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {top: 1}, after: {top: 2}, then: m => { m.t = 0; }, ask: ['0 V', '10 V', '10 V보다 크다'], ok: 0,
            yes: '맞았어요. 0 V예요', yp: '코일의 전압은 전류의 크기가 아니라 전류가 변하는 빠르기를 따라요. 꼭대기에서는 기울기가 0이니 코일의 전압도 0이에요.',
            why: ['', '그건 전류가 0이던 처음이에요. 코일은 전류의 무엇에 맞서나요?', '전류가 세다고 코일의 전압이 커지지는 않아요. 전류의 기울기를 보세요.'],
          },
          {
            h: '저항을 0에 가깝게 하면<br>꼭대기는 몇 V에 다가갈까요?', p: '저항이 100 Ω이면 11.6 V, 20 Ω이면 17.3 V까지 올라가요. 전지는 그대로 10 V예요.',
            s: {...base}, b: {...base}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {zero: 1}, after: {zero: 2}, then: m => { m.t = 0; }, ask: ['18 V', '20 V', '끝없이 커진다'], ok: 1,
            yes: '맞았어요. 20 V예요', yp: '줄이는 것이 없으면 0 V에서 출발해 10 V를 가운데 두고 똑같은 폭으로 오가요. 그래서 가장 높은 곳은 전지의 2배예요.',
            why: ['20 Ω에서 이미 17.3 V예요. 출렁임의 가운데가 몇 V인지 생각해 보세요.', '', '전지가 주는 에너지는 정해져 있어요. 10 V 아래로 벗어난 폭보다 더 위로 갈 수 있을까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m, Q = {R: 20, L: 60, C: 10};
      if (ui.q) return gauge(g, w, h, m, ui.q > 1);
      if (ui.first) return first(g, w, h, m);
      if (ui.over) return over(g, w, h, m);
      if (ui.hill) return hills(g, w, h, m);
      if (ui.pair) return pair(g, w, h, m);
      if (ui.all) return whole(g, w, h, m);
      if (ui.sl) return first(g, w, h, m, {s: Q, V: 12, T: .9, ask: ui.sl < 2});
      if (ui.val) return valley(g, w, h, m);
      if (ui.top) return crest(g, w, h, m, ui.top > 1);
      if (ui.zero) return tanks(g, w, h, m, [['100 Ω', {...base, R: 100}], ['20 Ω', base], ['0 Ω', {...base, R: 0}, ui.zero < 2]], {T: 15, k: 2, noset: 1, still: .21, sub: ['', '', '']});
      free1(g, w, h, m);
    },
  };
  const KIND = s => { const z = s.R / Rc(s); return abs(z - 1) < .02 ? ['딱 맞음', CP] : z < 1 ? ['모자람', CU] : ['지나침', BT]; };
  const part2 = {
    k: '저항 맞춤', nick: '딱 맞는 저항',
    s: {...base}, b: {...base}, act: 'R', cols: '1fr 1.05fr 1fr 1.1fr',
    n: {
      L: {i: 1, at: [0, 0], n: '코일의 L', u: 'mH', min: 50, max: 400, step: 10, x0: 0, c: CO, t: COT},
      C: {i: 1, at: [0, 1], n: '축전기의 C', u: 'μF', min: 5, max: 40, step: 1, x0: 0, c: CP},
      K: {at: [1, 0], n: '임계 저항', u: 'Ω', c: HI, f: Rc, lo: () => 0, e: s => `2 × √(${tint(COT, trim(s.L / 1000, 2) + ' H')} ÷ ${tint(CP, num(s.C) + ' μF')})`},
      R: {i: 1, at: [1, 1], n: '저항 R', u: 'Ω', min: 10, max: 1000, step: 10, x0: 0, c: RS},
      z: {at: [2, .5], n: '임계 저항의 몇 배', d: 2, c: '#4d6275', f: s => s.R / Rc(s), lo: () => 0, tag: s => KIND(s)[0], col: s => KIND(s)[1], e: s => `${tint(RS, num(s.R) + ' Ω')} ÷ ${tint(HI, num(Rc(s)) + ' Ω')}`},
      t: {at: [3, .5], n: '자리 잡는 시간', u: 'ms', d: 1, c: '#8a6100', f: settle, lo: () => 0, e: () => '10 V의 5% 안에 머물 때까지'},
    },
    l: [['L', 'K'], ['C', 'K', 'L이 크고 C가 작을수록 커요'], ['K', 'z'], ['R', 'z'], ['z', 't', '1에 가까울수록 빨라요']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.fit) m.ui.wait = 1; m.t = m.ui.fit ? 0 : .6; },
    knobs(m) { if (!m.ui.k) return []; const U = U2(m); return [{id: 'R', x: U.X(m.s.R), y: U.Y(settle(m.s)), r: m.small ? 30 : 40}]; },
    pull(m, id, x) { const U = U2(m), r = U.R(x); m.mem.own = 1; m.set({R: clamp(round(r / 10) * 10, 10, 1000)}, 'R'); m.t = .6; },
    steps: [
      {
        k: '예상', h: '저항을 키우면<br>더 빨리 자리 잡을까요?', p: '20 Ω이면 한참 출렁이다가 29 ms 뒤에야 10 V에 자리 잡아요. 저항을 1000 Ω까지 키워 가면 이 시간은 어떻게 될까요?',
        s: {...base}, show: [], fix: ['R', 'L', 'C'], ui: {q: 1}, ask: ['클수록 빨리 자리 잡는다', '클수록 늦게 자리 잡는다', '알맞은 값에서 가장 빠르다'],
        a: {h: '알맞은 값에서 가장 빠르고<br>더 키우면 다시 느려져요', show: ['R', 't'], ui: {q: 2}, p: ['처음에는 그래요. 하지만 너무 크면 전류가 약해 축전기가 천천히 차요.', '작을 때는 출렁임이 오래가요. 키우면 먼저 빨라졌다가, 지나치면 다시 느려져요.', '맞아요. 모자라면 오래 출렁이고, 지나치면 기어가듯 차요.']},
        go: '알맞은 값은?',
      },
      {
        k: '소용돌이', h: '저항이 작으면 소용돌이,<br>크면 곧장 들어가요', p: '가로는 축전기의 전압, 세로는 전류예요. 모든 길은 10 V, 전류 0인 점으로 들어가요. 저항이 작으면 여러 바퀴 돌고, 200 Ω이면 돌지 않아요.',
        s: {...base}, show: ['R'], lit: ['R'], fix: ['R', 'L', 'C'], ui: {spin: 1},
      },
      {
        k: '경계', h: '두 막대가 같아지면<br>출렁임이 사라져요', p: 'ω₁² = 1/LC − (R/2L)²이에요. 저항을 키우면 뒤의 것이 커져서 200 Ω에서 남는 것이 0이 돼요. 이것이 임계 저항이에요. <b>R = 2√(L/C)</b>',
        s: {...base, R: 200}, show: ['K', 'R', 'z'], lit: ['K'], fix: ['R', 'L', 'C'], ui: {edge: 1},
      },
      {
        k: '경주', h: '넘치지 않으면서<br>가장 빨리 차는 200 Ω', p: '20 Ω은 먼저 닿지만 출렁이고, 1000 Ω은 넘치지 않지만 느려요. 딱 맞는 200 Ω이 4.7 ms 만에 자리를 잡아요.',
        s: {...base, R: 200}, lit: ['z', 't'], fix: ['R', 'L', 'C'], ui: {race: 1},
      },
      {
        k: '지나침', h: '저항이 지나치면<br>코일은 처음에만 막아요', p: '1000 Ω이면 전류가 L/R = 0.1 ms의 몇 배 만에 10 mA 가까이 올라요. 그 뒤에는 코일이 없는 회로와 거의 같이 RC = 10 ms로 천천히 차요.',
        s: {...base, R: 1000}, b: {...base, R: 200}, lit: ['R', 'z'], fix: ['R', 'L', 'C'], ui: {creep: 1},
      },
      {
        k: '신호선', h: '회로판의 신호도<br>작은 저항으로 다독여요', p: '칩 사이의 짧은 전선도 작은 코일이고, 칩의 입구는 작은 축전기예요. 그래서 신호가 바뀔 때마다 울려요. 수십 Ω 저항을 하나 이으면 울림이 가라앉아요. 전선 10 nH, 칩 10 pF, 칩 속 저항 5 Ω으로 셈한 모습이에요.',
        s: {...base, R: 200}, show: ['K', 'R', 'z'], lit: ['K', 'R'], fix: ['R', 'L', 'C'], ui: {sig: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const z = s.R / Rc(s); return abs(z - 1) < .02 ? '딱 맞아요. 넘치지 않는 것<br>가운데 가장 빨라요' : z > 1 ? `넘치지 않지만<br>${num(settle(s), 1)} ms나 걸려요` : z > .6 ? `${num((M.peak(s.R, s.L, s.C) / 10 - 1) * 100, 1)}% 넘치지만<br>더 빨리 자리 잡아요` : `${num((M.peak(s.R, s.L, s.C) / 10 - 1) * 100)}%나 넘치고<br>${num(settle(s), 1)} ms 동안 출렁여요`; }, p: '오른쪽 곡선의 점을 좌우로 끌어 보세요. 조금 넘쳐도 괜찮다면 임계 저항보다 살짝 작은 쪽이 더 빨라요. 점선은 처음의 20 Ω이에요.',
        s: {...base, R: 400}, b: {...base}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '출렁임이 막 사라지는<br>저항은 몇 Ω일까요?', p: '코일은 50 mH, 축전기는 20 μF이에요. 지금은 20 Ω이라 출렁여요.',
            s: {R: 20, L: 50, C: 20}, b: {R: 20, L: 50, C: 20}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {need: 1}, after: {need: 2}, then: m => { m.t = 0; }, ask: ['50 Ω', '100 Ω', '200 Ω'], ok: 1,
            yes: '맞았어요. 100 Ω이에요', yp: '2√(L/C) = 2√(0.05 ÷ 0.00002) = 2 × 50 = 100 Ω이에요. L이 절반, C가 2배라서 앞의 200 Ω의 절반이에요.',
            why: ['√(L/C)까지는 맞아요. 앞에 곱할 수를 빠뜨렸는지 보세요.', '', '그건 100 mH와 10 μF일 때예요. 이번에는 L과 C가 모두 달라요.'],
          },
          {
            h: '저항을 10배로 키우면<br>생기는 열은 얼마나 될까요?', p: '스위치를 닫고 축전기가 다 찰 때까지 저항에서 나는 열을 모두 더해요. 전지와 축전기는 그대로예요.',
            s: {...base, R: 1000}, b: {...base, R: 100}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {heat: 1}, after: {heat: 2}, then: m => { m.t = 0; }, ask: ['10배', '그대로', '10분의 1'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '전지가 한 일은 CV² = 1 mJ, 축전기에 남는 것은 ½CV² = 0.5 mJ이에요. 나머지 절반은 저항이 얼마든 모두 열이 돼요.',
            why: ['저항이 크면 흐르는 전류도 줄어요. 전지가 옮긴 전하부터 세어 보세요.', '', '전류가 줄지만 오래 흘러요. 전지가 옮긴 전하부터 세어 보세요.'],
          },
          {
            h: '넘치지 않으면서 가장 빠르게<br>저항을 맞추세요', p: '이번 축전기는 40 μF이에요. 코일은 100 mH 그대로예요. 저항을 고르고 스위치를 닫아 보세요.',
            s: {R: 250, L: 100, C: 40}, b: {R: 250, L: 100, C: 40}, act: 'R', show: ['R'], lit: ['R'], fix: ['L', 'C'], ui: {fit: 1, wait: 1}, after: {wait: 0}, btn: '스위치 닫기', throw: () => 5, then: m => { m.set({R: 100}); m.t = 0; },
            ok: ({s}) => abs(s.R - 100) <= 5, yes: '맞았어요. 100 Ω이에요', yp: '2√(0.1 ÷ 0.00004) = 2 × 50 = 100 Ω이에요. 축전기가 4배가 되니 임계 저항은 절반이 됐어요.',
            no: ({s}) => (s.R < 100 ? '10 V를 넘었어요. 저항이 모자라요.' : '넘치지는 않지만 더 빨라질 수 있어요. 저항이 지나쳐요.'),
          },
          {
            h: '딱 맞춘 회로에서<br>축전기만 4배로 바꾸면?', p: '100 mH, 10 μF, 200 Ω으로 딱 맞춰 두었어요. 축전기만 40 μF으로 갈아 끼우고 스위치를 닫아요.',
            s: {...base, R: 200}, b: {...base, R: 200}, show: [], lit: [], keep: 1, fix: ['R', 'L', 'C'], ui: {four: 1}, after: {four: 2}, then: m => { m.t = 0; }, ask: ['출렁이기 시작한다', '넘치지 않고 더 느려진다', '그대로 딱 맞는다'], ok: 1,
            yes: '맞았어요. 더 느려져요', yp: '임계 저항이 200 Ω에서 100 Ω으로 줄어요. 200 Ω은 이제 지나친 저항이라 넘치지 않지만 4.7 ms 대신 23 ms가 걸려요.',
            why: ['C가 커지면 임계 저항이 커질까요, 작아질까요?', '', '임계 저항 2√(L/C)에 C가 들어 있어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.q) return turnR(g, w, h, m, ui.q > 1);
      if (ui.spin) return spiral(g, w, h, m);
      if (ui.edge) return edge(g, w, h, m);
      if (ui.race) return tanks(g, w, h, m, [['20 Ω', base], ['200 Ω', {...base, R: 200}], ['1000 Ω', {...base, R: 1000}]], {T: 32, k: 5, still: .99});
      if (ui.creep) return creep(g, w, h, m);
      if (ui.sig) return signal(g, w, h, m);
      if (ui.need) return need(g, w, h, m, ui.need > 1);
      if (ui.heat) return heat(g, w, h, m, ui.heat > 1);
      if (ui.fit) return match(g, w, h, m);
      if (ui.four) return tanks(g, w, h, m, [['10 μF', {...base, R: 200}], ['40 μF', {R: 200, L: 100, C: 40}, ui.four < 2]], {T: 27, k: 5, still: .99});
      free2(g, w, h, m);
    },
  };

  Flow.add('X24-03', {parts: [part1, part2]});
})();
