/* X56-02 방사성 붕괴: ① 반감기(제각각인 수명, 12면 주사위, 100개와 10000개, 나이를 먹지 않는 곡선, 로그) ② 붕괴 사슬(물통 셋, 꼭대기, 방사 평형, 테크네튬 발생기).
   낱낱의 수명은 씨앗을 정한 난수로 뽑아 늘 같은 그림이 나온다. 계산은 X56-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X56_02;
  const {min, max, abs, floor, round, ceil, PI, sin, cos, log2, sqrt} = Math;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* 고르게 흐르는 시간: go 초 동안 0 → 1, 그대로 stay 초, back 초 동안 되감기 */
  const run = (m, go, stay, back = .8) => { if (still) return 1; const u = m.t % (go + stay + back); return u < go ? u / go : u < go + stay ? 1 : 1 - ease((u - go - stay) / back); };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const poly = (f, a, b, n = 80) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const hex = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const MA = C.blue, DA = C.orange, DT = C.orangeT, GD = '#9aa6b3', TC = C.plum, LC = C.green, AC = C.red;
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eceffa', '#fbfbfe');
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 4 : 14); return {x, y, w: w - (small ? 8 : 28) - x, h: h - (small ? 6 : 20) - y}; };
  const split = (m, k, R = room(m), gap = m.small ? 10 : 24) => { const a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? o.ps || 13 : o.px || 17, {c, W: m.w, al: o.al});
  const word = (g, m, t, x, y, c = C.soft, o = {}) => pen.text(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {al: o.al, c, halo: o.halo ?? 0, w: o.w ?? 600, hc: '#f4f6fc'});
  const card = (g, x, y, w, h, r = 12, c = '#fff') => { g.save(); g.shadowColor = 'rgba(50,60,110,.14)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const days = v => `${num(v)}일`;

  /* 원자핵: 양성자와 중성자가 뭉친 덩어리 */
  const PACK = [[0, 0, 0], [.62, .1, 1], [-.5, .42, 1], [.18, -.62, 1], [-.56, -.34, 0], [.34, .6, 0], [-.1, .74, 1], [.62, -.46, 0], [-.8, .06, 1], [-.24, -.78, 0], [.14, .1, 1], [.84, .34, 0], [-.3, .12, 0]];
  const nuc = (g, x, y, r, c = MA) => { for (const [a, b, k] of PACK) pen.ball(g, x + a * r, y + b * r, r * .4, k ? c : '#c9d0dc'); };
  /* 작은 원자핵: 아직이면 진한 공, 붕괴했으면 옅은 공. f 는 막 붕괴한 정도(1 → 0) */
  const bead = (g, x, y, r, c, f = 0) => { if (f > 0) { g.beginPath(); g.arc(x, y, r * (1 + .9 * (1 - f)), 0, 7); g.strokeStyle = hex(DA, f * .9); g.lineWidth = max(1.2, r * .22); g.setLineDash([]); g.stroke(); } pen.dot(g, x, y, r, c); pen.dot(g, x - r * .3, y - r * .32, r * .28, 'rgba(255,255,255,.55)'); };
  const PALE = '#ccd3de';
  const L100 = M.lives(100, 1, 73), ORD = Float64Array.from(M.lives(10000, 1, 7)).sort();     // 반감기를 1로 본 수명
  const gone = (L, t) => { let a = 0, b = L.length; while (a < b) { const k = (a + b) >> 1; if (L[k] <= t) a = k + 1; else b = k; } return a; };
  const S100 = Float64Array.from(L100).sort(), left100 = x => 100 - gone(S100, x);
  /* 원자핵 100개. x 는 지난 시간 ÷ 반감기 */
  const hundred = (g, B, x, o = {}) => { const p = min(B.w, B.h) / 10, r = p * .36, ox = B.x + (B.w - p * 10) / 2, oy = B.y + (B.h - p * 10) / 2; for (let i = 0; i < 100; i++) { const d = x - L100[i]; bead(g, ox + p * (i % 10 + .5), oy + p * (floor(i / 10) + .5), d >= 0 ? r * .72 : r, d >= 0 ? PALE : o.c || MA, d >= 0 && d < .16 ? 1 - d / .16 : 0); } return {ox, oy, p}; };

  /* 그래프 자리. 가로 0~X, 세로 0~Y */
  const plot = (g, m, B, X, Y, o = {}) => {
    const {small} = m, l = o.l ?? (small ? 32 : 50), b = small ? 22 : 34, t = o.t ?? (small ? 10 : 18), r = small ? 6 : 14, P = {x0: B.x + l, x1: B.x + B.w - r, y0: B.y + B.h - b, y1: B.y + t}; P.X = v => P.x0 + (P.x1 - P.x0) * v / X; P.Y = o.fy ? v => P.y0 - (P.y0 - P.y1) * o.fy(v) : v => P.y0 - (P.y0 - P.y1) * v / Y;
    card(g, B.x, B.y, B.w, B.h); const px = small ? 13 : 14;
    for (const v of o.ys || []) { const y = P.Y(v); if (y > P.y0 + 2) continue; pen.line(g, [[P.x0, y], [P.x1, y]], '#e3e7f0', 1); faint(g, o.ya ? o.ya(v) : 1, () => pen.text(g, `${o.yt ? o.yt(v) : v}`, P.x0 - (small ? 4 : 8), y, px, {al: 'right', halo: 0, c: C.soft})); }
    for (const v of o.xs || []) { pen.line(g, [[P.X(v), P.y0], [P.X(v), P.y0 + 4]], '#9aa3b4', 1.4); pen.text(g, `${v}`, P.X(v), P.y0 + (small ? 12 : 17), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[P.x0, P.y1], [P.x0, P.y0], [P.x1, P.y0]], '#8b97a2', 1.6); if (o.xu) pen.text(g, o.xu, P.x1, P.y0 + (small ? 12 : 17), px, {al: 'right', halo: 0, c: C.soft}); return P;
  };
  const curve = (g, P, f, a, b, c, w, dash) => { if (b > a) pen.line(g, poly(x => [P.X(x), P.Y(f(x))], a, b, max(2, ceil(90 * (b - a) / 40) + 10)), c, w, dash); };
  const under = (g, P, f, a, b, c) => { if (b > a) pen.area(g, [[P.X(a), P.y0], ...poly(x => [P.X(x), P.Y(f(x))], a, b, 60), [P.X(b), P.y0]], c); };

  /* 1-1. 8일을 버틴 원자핵 하나 */
  const first = (g, m, done) => {
    const {small} = m, R = room(m), y = R.y + R.h - (small ? 30 : 56), x0 = R.x + (small ? 52 : 124), x1 = R.x + R.w - (small ? 24 : 60), X = d => mix(x0, x1, d / 16);
    if (!done) {
      const d = still ? 8 : key(m.t, [[0, 0], [.6, 0], [4, 8], [7.5, 8], [8.3, 0]]), nx = X(d), ny = R.y + (y - R.y) * .48, r = min(small ? 40 : 88, (y - R.y) * .3);
      pen.box(g, X(8), y - (small ? 9 : 14), x1 - X(8), small ? 18 : 28, 5, hex(DA, .16)); pen.box(g, x0, y - (small ? 9 : 14), X(d) - x0, small ? 18 : 28, 5, hex(MA, .3)); pen.line(g, [[x0, y], [x1, y]], '#8b97a2', 2);
      for (const k of [0, 4, 8, 12, 16]) { pen.line(g, [[X(k), y - 5], [X(k), y + 5]], '#8b97a2', 2); word(g, m, days(k), X(k), y + (small ? 19 : 32), k === 8 ? C.ink : C.soft, {px: 16}); } word(g, m, '붕괴할까?', X(12), y - (small ? 22 : 34), DT, {px: 19, ps: 14});
      pen.line(g, [[nx, ny + r * 1.25], [nx, y]], hex(MA, .55), small ? 2 : 3, [6, 5]); nuc(g, nx, ny, r); pill(g, m, `${floor(d + .001)}일째 그대로`, nx, ny - r * 1.25 - (small ? 15 : 18), MA, {px: 19, ps: 14}); return;
    }
    const t = still ? 9 : m.t % 9.5, N = 32, cw = R.w / 3; [[0, 32], [8, 16], [16, 8]].forEach(([d, n], j) => {
      const a = ease((t - j * 1.5 + .6) / .6) * (still ? 1 : 1 - ease((t - 8.9) / .6) * (j ? 1 : 0)), bx = R.x + cw * j + (small ? 4 : 10), bw = cw - (small ? 8 : 20), B = {x: bx, y: R.y + (small ? 4 : 12), w: bw, h: R.h - (small ? 40 : 76)}; card(g, B.x, B.y, B.w, B.h); word(g, m, j ? `${d}일 뒤` : '처음', bx + bw / 2, B.y + B.h + (small ? 18 : 34), C.ink, {px: 19, ps: 14});
      const p = min(bw / 4.6, (B.h - (small ? 30 : 50)) / 8), ox = bx + bw / 2 - p * 2, oy = B.y + (small ? 27 : 46); faint(g, j ? a : 1, () => word(g, m, `남은 ${n}개`, bx + bw / 2, B.y + (small ? 14 : 24), MA, {px: 18}));
      if (j && a < 1) for (let i = 0; i < N; i++) pen.dot(g, ox + p * (i % 4 + .5), oy + p * (floor(i / 4) + .5), p * .12, '#dfe4ec'); faint(g, j ? a : 1, () => { for (let i = 0; i < N; i++) { const k = (i * 13 + 5) % N, was = k < n * (j ? 2 : 1), on = k < n, f = j && was && !on ? clamp(1 - (t - j * 1.5 - .2) / .8, 0, 1) : 0; if (!was) { pen.dot(g, ox + p * (i % 4 + .5), oy + p * (floor(i / 4) + .5), p * .12, '#dfe4ec'); continue; } bead(g, ox + p * (i % 4 + .5), oy + p * (floor(i / 4) + .5), p * (on || (j && f === 1) ? .38 : .27), on || (j && t < j * 1.5 + .2 && !still) ? MA : PALE, f < 1 ? f : 0); } });
    });
  };
  /* 1-2. 제각각인 수명 */
  const LIFE = [.21, 2.35, .95, 1.12, .05, 5, .3, 1.62, .14, 3.1];
  const lifes = (g, m) => {
    const {small} = m, R = room(m), n = small ? 7 : 10, d = 34 * run(m, 6, 2.4), top = small ? 24 : 42, bot = small ? 20 : 30, rh = (R.h - top - bot) / n, x0 = R.x + (small ? 26 : 56), x1 = R.x + R.w - (small ? 12 : 30), X = v => mix(x0, x1, v / 34), r = min(rh * .34, small ? 9 : 17); card(g, R.x, R.y, R.w, R.h);
    pen.line(g, [[X(8), R.y + top - 2], [X(8), R.y + R.h - bot]], hex(TC, .7), small ? 1.8 : 2.6, [6, 5]); for (const v of [0, 8, 16, 24, 32]) word(g, m, v ? `${v}` + (v === 32 ? '일' : '') : '0', X(v), R.y + R.h - bot / 2, C.soft);
    for (let i = 0; i < n; i++) { const T = LIFE[i] * 8, y = R.y + top + rh * (i + .5), e = min(d, T), dead = d >= T && T < 34; pen.line(g, [[x0, y], [X(34), y]], '#edf0f6', small ? 3 : 5); if (e > .05) pen.line(g, [[x0, y], [X(e), y]], hex(dead ? '#8492a8' : MA, dead ? .55 : .75), small ? 3.4 : 6); nuc(g, x0 - (small ? 11 : 24), y, r, dead ? GD : MA); if (dead) { const u = clamp((d - T) / 2.2, 0, 1), x = X(T); pen.dot(g, x, y, small ? 4.5 : 8, DA); if (u < 1) { g.beginPath(); g.arc(x, y, (small ? 5 : 9) + u * (small ? 12 : 22), 0, 7); g.strokeStyle = hex(DA, 1 - u); g.lineWidth = 2; g.setLineDash([]); g.stroke(); } word(g, m, days(ceil(T)) + '째', x + (small ? 9 : 16), y, DT, {al: 'left', halo: 3}); } }
    pill(g, m, '반감기 8일', X(8), R.y + top / 2, TC, {px: 16}); pen.line(g, [[X(d), R.y + top], [X(d), R.y + R.h - bot]], hex(MA, .35), 1.6);
  };
  /* 1-3. 날마다 굴리는 12면 주사위 */
  const die = (g, x, y, r, c, e) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * .4; if (i) g.lineTo(x + r * cos(a), y + r * sin(a)); else g.moveTo(x + r * cos(a), y + r * sin(a)); } g.closePath(); g.fillStyle = c; g.fill(); if (e) { g.strokeStyle = e; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); } };
  const DAY = L100.map(v => ceil(v * 8)), face = (i, d) => (DAY[i] === d ? 1 : 2 + floor(M.rng(i * 131 + d * 7919 + 3)() * 11));
  const dice = (g, m) => {
    const {small} = m, Q = 1.5, t = still ? Q * 2 + 1 : m.t % (Q * 6 + .8), d = min(6, floor(t / Q) + 1), u = t >= Q * 6 ? 1 : (t - (d - 1) * Q) / Q, hit = u > .55, [A, B] = split(m, small ? .6 : .58), p = min(A.w, A.h) / 10, ox = A.x + (A.w - p * 10) / 2, oy = A.y + (A.h - p * 10) / 2, n0 = DAY.filter(v => v >= d).length, ones = DAY.filter(v => v === d).length;
    for (let i = 0; i < 100; i++) { const x = ox + p * (i % 10 + .5), y = oy + p * (floor(i / 10) + .5), dead = DAY[i] < d, now = DAY[i] === d; if (dead) { pen.dot(g, x, y, p * .2, PALE); continue; } const k = clamp((u * 1.9 - (i * 37 % 100) / 260), 0, 1), on = now && hit; die(g, x, y + p * .04 - sin(PI * k) * p * .2, p * .49, on ? DA : hex(MA, .14), on ? DT : hex(MA, .55)); pen.text(g, `${face(i, still || k > .45 ? d : d - 1)}`, x, y + p * .06 - sin(PI * k) * p * .2, max(small ? 11 : 13, p * .42), {halo: 0, c: on ? '#fff' : MA, w: 700}); }
    card(g, B.x, B.y, B.w, B.h); const cx = B.x + B.w / 2, H = B.h; word(g, m, `${d}일째`, cx, B.y + H * .09, C.ink, {px: 24, ps: 16, w: 700}); word(g, m, `굴린 주사위 ${n0}개`, cx, B.y + H * .19, MA, {px: 17}); faint(g, hit || still ? 1 : .15, () => word(g, m, hit || still ? `1이 나온 것 ${ones}개` : '1이 나온 것', cx, B.y + H * .28, DT, {px: 17}));
    const bx = B.x + (small ? 12 : 30), bw = B.w - (small ? 24 : 60), by = B.y + H * .9, bh = H * .5, cw = bw / 7; pen.line(g, [[bx - 4, by], [bx + bw + 4, by]], '#8b97a2', 1.6); for (let j = 0; j <= 6; j++) { const n = DAY.filter(v => v > j).length, a = j < d || (j === d && hit) ? 1 : 0; if (a) { pen.box(g, bx + cw * (j + .12), by - bh * n / 100, cw * .76, bh * n / 100, 2, hex(MA, .75)); if (j % (small ? 3 : 2) === 0) word(g, m, `${n}`, bx + cw * (j + .5), by - bh * n / 100 - (small ? 8 : 12), MA); } } word(g, m, '날마다 남은 수', cx, by + H * .05, C.soft, {px: 14});
  };
  /* 1-4. 100개와 10000개 */
  const many = (g, m) => {
    const {small} = m, x = 4 * run(m, 6, 2.4), [A, B] = split(m, small ? .36 : .34), P = plot(g, m, B, 32, 100, {xs: [0, 8, 16, 24], ys: [0, 50, 100], yt: v => `${v}%`, l: small ? 42 : 58, xu: '일'}); hundred(g, {x: A.x, y: A.y, w: A.w, h: A.h - (small ? 28 : 50)}, x); word(g, m, `남은 ${left100(x)}개`, A.x + A.w / 2, A.y + A.h / 2 + min(A.w, A.h - (small ? 28 : 50)) / 2 + (small ? 4 : 8), DT, {px: 20, ps: 15, w: 700});
    curve(g, P, v => 100 * M.left(v, 8), 0, 32, '#d8deea', small ? 5 : 9); const n = ceil(x * 90); if (n) { pen.line(g, Array.from({length: n + 1}, (_, i) => { const q = x * i / n; return [P.X(q * 8), P.Y(100 - gone(ORD, q) / 100)]; }), MA, small ? 2.2 : 3.4); pen.line(g, Array.from({length: n + 1}, (_, i) => { const q = x * i / n; return [P.X(q * 8), P.Y(left100(q))]; }), DA, small ? 1.8 : 2.6); }
    pen.dot(g, P.X(x * 8), P.Y(left100(x)), small ? 4 : 6.5, DA); pen.dot(g, P.X(x * 8), P.Y(100 - gone(ORD, x) / 100), small ? 4 : 6.5, MA); const lx = P.X(small ? 15 : 17); pill(g, m, '100개', lx, P.Y(92), DT, {al: 'left'}); pill(g, m, '10000개', lx, P.Y(small ? 72 : 78), MA, {al: 'left'});
  };
  /* 1-5. 어디서 잘라도 같은 모양 */
  const ageless = (g, m) => {
    const {small} = m, R = room(m), T = still ? 6 : m.t % 10, a = T > 9.1 ? 1 - ease((T - 9.1) / .9) : 1, sl = ease((T - 1.2) / 1.5) * a, st = ease((T - 3.1) / 1.5) * a, P = plot(g, m, R, 32, 100, {xs: [0, 8, 16, 24], ys: [0, 50, 100], yt: v => `${v}%`, l: small ? 42 : 58, xu: '일'}), f = v => 100 * M.left(v, 8), k = 1 + st;
    under(g, P, f, 0, 32, hex(MA, .1)); curve(g, P, f, 0, 32, MA, small ? 3 : 5); const q = poly(v => [P.X(v - 8 * sl), P.Y(f(v) * k)], 8, 32 + 8 * sl, 70); pen.area(g, [[P.X(8 - 8 * sl), P.y0], ...q, [P.x1, P.y0]], hex(DA, .2)); pen.line(g, q, DA, small ? 3 : 5, st > .98 ? [10, 9] : 0); pen.line(g, [[P.X(8 - 8 * sl), P.y0], q[0]], DA, small ? 2 : 3);
    const s = st > .6 ? 2 : sl > .5 ? 1 : 0; pill(g, m, ['8일을 버틴 것만 따로 떼면', '왼쪽으로 밀고', '2배로 키우면 똑같아요'][s], P.X(small ? 19 : 18), P.Y(small ? 86 : 84), DT, {px: 20, ps: 14}); pen.dot(g, ...q[0], small ? 5 : 8, DA);
  };
  /* 1-6. 로그 눈금 */
  const logs = (g, m) => {
    const {small} = m, R = room(m), k = still ? 1 : key(m.t, [[0, 0], [1.4, 0], [3.8, 1], [8.2, 1], [9.4, 0]]), fy = v => mix(v / 100, max(-.5, 1 + log2(max(v, 1e-6) / 100) / 4), k), P = plot(g, m, R, 32, 100, {fy, xs: [0, 8, 16, 24], ys: [100, 50, 25, 12.5, 6.25], ya: v => (v < 20 ? clamp(k * 3 - 1.2, 0, 1) : 1), yt: v => `${v}%`, l: small ? 50 : 66, xu: '일'}), f = v => 100 * M.left(v, 8);
    for (let i = 1; i < 4; i++) { const a = [P.X(8 * i - 8), P.Y(f(8 * i - 8))], b = [P.X(8 * i), P.Y(f(8 * i))]; pen.line(g, [a, [b[0], a[1]], b], hex(DA, .75), small ? 1.8 : 2.6, [5, 5]); } curve(g, P, f, 0, 32, MA, small ? 3 : 5); for (let i = 0; i < 5; i++) pen.dot(g, P.X(8 * i), P.Y(f(8 * i)), small ? 4.5 : 7.5, MA);
    pill(g, m, k > .5 ? '절반이 될 때마다 한 칸' : '고른 눈금', P.X(small ? 21 : 20), P.Y(small ? 84 : 86) + (k > .5 ? 4 : 0), k > .5 ? DT : C.soft, {px: 20, ps: 14});
  };
  /* 1-7. 바꿔 보기 · 반감기 맞추기 */
  const bench = (g, m, o = {}) => {
    const {small, s, mem} = m, tt = o.aim ? 30 : s.t * (mem.own ? 1 : run(m, 3.2, 3.4)), [A, B] = split(m, small ? .36 : .34), P = plot(g, m, B, 40, 100, {xs: [0, 10, 20, 30], ys: [0, 50, 100], yt: v => `${v}%`, l: small ? 42 : 58, xu: '일'}), f = v => 100 * M.left(v, s.T);
    hundred(g, {x: A.x, y: A.y, w: A.w, h: A.h - (small ? 28 : 50)}, o.aim ? 3 : tt / s.T); const ty = A.y + A.h / 2 + min(A.w, A.h - (small ? 28 : 50)) / 2 + (small ? 4 : 8); word(g, m, o.aim ? (small ? '30일 뒤 1/8' : '30일 뒤, 평균 1/8') : `남은 ${left100(tt / s.T)}개`, A.x + A.w / 2, ty, MA, {px: 19, ps: 14, w: 700});
    if (o.aim) { const x = P.X(30), y = P.Y(12.5); if (o.aim === 2) { const v = 40 * (still ? 1 : min(1, m.t / 1.8)); under(g, P, f, 0, v, hex(MA, .1)); curve(g, P, f, 0, v, MA, small ? 3 : 5); } else { curve(g, P, f, 0, s.T, MA, small ? 3 : 5); pen.dot(g, P.X(s.T), P.Y(50), small ? 5 : 8, TC); if (!still) { const u = m.t % 3 / 3; pen.dot(g, P.X(s.T * u), P.Y(f(s.T * u)), small ? 4 : 6, MA); } pill(g, m, `${num(s.T)}일에 절반`, P.X(s.T) + (small ? 9 : 16), P.Y(50) - (small ? 14 : 20), TC, {al: 'left'}); } pen.line(g, [[x, y], [x, P.y0]], hex(DA, .7), 2, [5, 4]); g.beginPath(); g.arc(x, y, small ? 7 : 11, 0, 7); g.strokeStyle = DA; g.lineWidth = small ? 2.5 : 4; g.setLineDash([]); g.stroke(); pen.dot(g, x, y, small ? 3 : 5, DA); pill(g, m, '12.5%', x, y - (small ? 35 : 52), DT); return; }
    under(g, P, f, 0, tt, hex(MA, .14)); curve(g, P, f, 0, 40, MA, small ? 2.6 : 4); for (let i = 1; i * s.T <= 40 && i < 5; i++) pen.dot(g, P.X(i * s.T), P.Y(f(i * s.T)), small ? 3.4 : 5.5, TC); const kx = P.X(s.t), ky = P.Y(f(s.t)); pen.line(g, [[kx, P.y0], [kx, ky]], hex(LC, .7), 2); if (!mem.own) pen.dot(g, P.X(tt), P.Y(f(tt)), small ? 5 : 8, MA); mem.at = {x: kx, y: ky, x0: P.x0, k: (P.x1 - P.x0) / 40}; pen.knob(g, kx, ky, LC, 'x', m.hot || m.hold, small ? 11 : 14); pill(g, m, `${num(f(s.t), f(s.t) < 10 ? 1 : 0)}%`, kx + (small ? 16 : 24), ky - (small ? 20 : 30), MA, {al: 'left', px: 19});
  };
  /* 문제: 유물의 나무 */
  const wood = (g, x, y, w, h, old) => { pen.box(g, x - w / 2, y - h / 2, w, h, h * .2, old ? '#8c7355' : '#b57d45'); for (let i = 1; i < 4; i++) pen.line(g, poly(u => [x - w * .46 + w * .92 * u, y - h / 2 + h * i / 4 + sin(u * 7 + i * 2) * h * .05], 0, 1, 16), old ? '#6d5740' : '#8f5d2d', max(1, h * .03)); g.beginPath(); g.ellipse(x + w * .17, y, w * .07, h * .13, 0, 0, 7); g.strokeStyle = old ? '#6d5740' : '#8f5d2d'; g.lineWidth = max(1, h * .035); g.setLineDash([]); g.stroke(); if (old) { pen.area(g, [[x - w / 2, y - h * .5], [x - w * .36, y - h * .5], [x - w * .44, y - h * .12]], '#fff'); pen.area(g, [[x + w / 2, y + h * .5], [x + w * .3, y + h * .5], [x + w * .43, y + h * .16]], '#fff'); } };
  const carbon = (g, m, done) => {
    const {small} = m, R = room(m), H = done ? R.h * .6 : R.h, sp = still ? 0 : m.t; [[0, 14, '살아 있던 나무 1 g'], [1, 4.2, '유물의 나무 1 g']].forEach(([j, n, nm]) => {
      const bw = (R.w - (small ? 8 : 20)) / 2, x = R.x + j * (bw + (small ? 8 : 20)), cx = x + bw / 2, hh = min(H * .28, small ? 50 : 96), y = R.y + H * .44; card(g, x, R.y, bw, H); word(g, m, nm, cx, R.y + (small ? 15 : 26), C.ink, {px: 17}); wood(g, cx, y, min(bw * .6, hh * 2.6), hh, j);
      const per = 6 / n, k0 = floor(sp / per); if (!still && !done) for (let k = max(0, k0 - 5); k <= k0; k++) { const u = (sp - k * per) / 1.1; if (u >= 1) continue; const a = M.rng(k * 977 + j * 31 + 5)() * 6.28, d = mix(.5, 1.15, u), px = cx + cos(a) * d * min(bw * .42, hh * 1.7), py = y + sin(a) * d * hh * .95; pen.dot(g, px, py, small ? 3.2 : 5.5, hex(DA, 1 - u * .75)); } word(g, m, `1분에 ${n}번`, cx, R.y + H - (small ? 15 : 28), DT, {px: 20, ps: 15, w: 700}); if (j && !done) word(g, m, '10배 빠르게 보여요', x + bw - (small ? 8 : 16), R.y + (small ? 34 : 54), C.soft, {px: 14, al: 'right', w: 500});
    });
    if (!done) return; const y = R.y + R.h - (small ? 30 : 56), x0 = R.x + (small ? 14 : 40), x1 = R.x + R.w - (small ? 26 : 60), X = v => mix(x0, x1, v / 12000), v = 9900 * (still ? 1 : key(m.t, [[0, 0], [2.4, 1], [7, 1], [7.8, 0]])); pen.box(g, x0, y - (small ? 6 : 9), x1 - x0, small ? 12 : 18, 6, '#dfe4ee'); pen.box(g, x0, y - (small ? 6 : 9), X(v) - x0, small ? 12 : 18, 6, MA); [[0, '100%'], [5700, '50%'], [11400, '25%']].forEach(([a, b]) => { pen.line(g, [[X(a), y - 8], [X(a), y + 8]], TC, 2.4); word(g, m, small ? b : a ? `${a}년 ${b}` : b, X(a), y + (small ? 20 : 32), TC); }); pen.dot(g, X(v), y, small ? 6 : 10, DA); pill(g, m, `${num(100 * M.left(v, 5700))}%, ${num(round(v / 100) * 100)}년`, X(v), y - (small ? 22 : 36), DT, {px: 18});
  };
  /* 문제: 평균 수명 */
  const meanlife = (g, m, done) => {
    const {small} = m, R = room(m), k = !done ? 0 : still ? 1 : key(m.t, [[0, 0], [1.2, 0], [3.4, 1], [8, 1], [9.2, 0]]), P = plot(g, m, R, 40, 100, {xs: [0, 8, 16, 24, 32], ys: [0, 50, 100], yt: v => `${v}개`, l: small ? 46 : 60, xu: '일'}), tau = M.tau(8), q = []; for (let i = 0; i <= 100; i++) { const y = max(.03, 1 - i / 100); q.push([P.X(min(40, mix(M.age(y, 8), tau, k))), P.Y(i === 100 ? 0 : 100 - i)]); }
    if (done) { pen.area(g, [[P.x0, P.y0], [P.x0, P.Y(100)], ...q], hex(MA, .22)); curve(g, P, v => 100 * M.left(v, 8), 0, 40, '#b9c4d8', small ? 1.8 : 2.6, [6, 5]); pen.line(g, q, MA, small ? 3 : 5); if (k > .9) pill(g, m, '넓이가 같은 네모: 11.5일', P.X(tau) + (small ? 8 : 16), P.Y(78), MA, {al: 'left', px: 19}); return; }
    /* 가장 먼저 붕괴한 것부터 차례로 쌓은 수명 */
    const n = still ? 100 : 100 * run(m, 5, 2.5); S100.forEach((v, i) => { if (i > n) return; pen.line(g, [[P.x0 + 2, P.Y(99.5 - i)], [P.X(min(39.5, v * 8)), P.Y(99.5 - i)]], i % 2 ? hex(MA, .75) : hex(MA, .45), max(1, (P.y0 - P.y1) / 100 * .8)); }); pill(g, m, '한 줄이 원자핵 하나가 산 시간', P.X(small ? 24 : 25), P.Y(88), MA, {px: 18}); pill(g, m, '평균은 ?', P.X(28), P.Y(62), TC, {px: 20, ps: 15});
  };

  const half = {
    k: '반감기', nick: '반감기', s: {t: 8, T: 8}, b: {t: 8, T: 8}, act: 't', cols: '1fr 1fr 1.1fr 1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '흐른 시간', u: '일', min: 0, max: 40, step: 1, c: LC},
      T: {i: 1, at: [0, 1], n: '반감기', u: '일', min: 4, max: 20, step: 1, x0: 0, c: TC},
      la: {at: [1, 1], n: '하루에 붕괴할 확률', u: '%', d: 1, c: DA, t: DT, lo: () => 0, hi: () => 18, f: s => 100 * M.chance(s.T), e: s => `1 − (1/2)<sup>1/${tint(TC, num(s.T))}</sup>`},
      N: {at: [2, .5], n: '100개 가운데 남은 수', u: '개', d: 1, c: MA, lo: () => 0, hi: () => 100, f: s => 100 * M.left(s.t, s.T), e: s => `100 × (1/2)<sup>${tint(LC, num(s.t))}/${tint(TC, num(s.T))}</sup>`},
      A: {at: [3, .5], n: '하루에 붕괴하는 수', u: '개', d: 2, c: AC, lo: () => 0, hi: s => 100 * M.lam(s.T), f: s => 100 * M.lam(s.T) * M.left(s.t, s.T), e: s => `0.693/${tint(TC, num(s.T))} × ${tint(MA, num(100 * M.left(s.t, s.T), 1))}`},
    },
    l: [['t', 'N'], ['T', 'la'], ['la', 'N', '날마다 똑같이'], ['N', 'A', '활동도 λN']],
    steps: [
      {
        k: '예상', h: '8일을 버틴 원자핵은<br>다음 8일 안에 붕괴할까요?', p: '아이오딘-131의 반감기는 약 8일이에요. 원자핵 하나를 8일 동안 지켜봤는데 그대로예요.',
        s: {t: 8, T: 8}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['이제 거의 틀림없이 붕괴한다', '이번에도 반반이다', '잘 버텼으니 붕괴하지 않는다'],
        a: {h: '몇 번을 버텼어도<br>언제나 반반이에요', show: [], ui: {first: 2}, enter: m => { m.t = 0; }, p: ['32개로 보면 8일마다 절반이 남아요. 이미 8일을 버틴 16개도 다음 8일에 또 절반만 붕괴해요. 그림은 평균이에요.', '맞아요. 8일을 버틴 16개도 다음 8일에 또 절반만 붕괴해요. 그림은 평균이에요.', '버틴 것이 튼튼한 것은 아니에요. 16개는 다음 8일에 또 절반이 붕괴해요. 그림은 평균이에요.']}, go: '하나씩 볼까요?',
      },
      {
        k: '제각각', h: '똑같은 원자핵인데<br>붕괴하는 때는 제각각이에요', p: '하루 만에 붕괴하는 것도 있고 한 달을 넘기는 것도 있어요. 어느 것이 먼저일지는 아무도 몰라요. 절반이 붕괴할 때까지의 시간인 <b>반감기</b>만 정해져 있어요.',
        s: {t: 8, T: 8}, show: [], lit: ['T'], fix: 1, ui: {life: 1},
      },
      {
        k: '주사위', h: '날마다 12면 주사위를 굴려<br>1이 나오면 붕괴해요', p: '반감기가 8일이면 하루에 붕괴할 확률은 8.3%, 꼭 12분의 1쯤이에요. 어제까지 몇 번을 굴렸는지 주사위는 기억하지 못해요.',
        s: {t: 8, T: 8}, act: 'T', show: ['la'], lit: ['T', 'la'], fix: 1, ui: {dice: 1},
      },
      {
        k: '곡선', h: '많이 모으면<br>고른 곡선이 돼요', p: '100개는 들쭉날쭉하지만 10000개는 매끈해요. 8일 뒤에 100개는 50개에서 5개쯤, 10000개는 5000개에서 50개쯤 흔들려요. 비율로는 10%와 1%예요.',
        s: {t: 8, T: 8}, show: ['la', 'N'], lit: ['t', 'la', 'N'], fix: 1, ui: {many: 1},
      },
      {
        k: '나이', h: '어디서 잘라도<br>똑같은 모양이에요', p: '8일 뒤에 남은 것만 떼어 새로 시작해도 처음과 같은 곡선이에요. 원자핵은 나이를 먹지 않는다는 뜻이지요. 그런 곡선이 <b>e<sup>−λt</sup></b>이에요.',
        s: {t: 16, T: 8}, show: ['la', 'N'], lit: ['t', 'la', 'N'], fix: 1, ui: {age: 1},
      },
      {
        k: '로그', h: '로그 눈금으로 그리면<br>곧은 선이 돼요', p: '8일마다 한 칸씩 내려가요. 계수기로 세는 하루의 붕괴 수도 남은 수에 비례하니 같은 기울기예요. 그래서 세어 본 수로 거꾸로 나이를 알 수 있어요.',
        s: {t: 24, T: 8}, show: ['la', 'N', 'A'], lit: ['t', 'N', 'A'], fix: 1, ui: {log: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `반감기가 ${num(s.t / s.T, 1)}번 지나<br>${num(100 * M.left(s.t, s.T), 1)}%가 남아요`, p: '곡선의 손잡이로 시간을, 막대로 반감기를 바꿔 보세요. 작은 공 100개는 낱낱이라 평균에서 조금 벗어나요. <b>N = N₀e<sup>−λt</sup></b>, λ = ln 2/T',
        s: {t: 20, T: 8}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '30일 뒤에 1/8이 남도록<br>반감기를 맞춰 보세요', p: '곡선이 주황 고리를 지나야 해요. 1/8은 절반을 몇 번 거듭한 것일까요?',
            s: {t: 30, T: 16}, b: {t: 30, T: 16}, act: 'T', show: [], lit: ['T'], fix: ['t'], ui: {aim: 1}, after: {aim: 2}, then: m => { m.t = 0; }, btn: '확인하기', ok: m => abs(m.s.T - 10) < .01, no: m => (m.s.T > 10 ? '너무 느려요. 30일 뒤에 1/8보다 많이 남아요.' : '너무 빨라요. 30일 뒤에 1/8보다 적게 남아요.'),
            yes: '맞았어요. 10일이에요', yp: '1/8 = (1/2)³이라서 30일 동안 반감기가 세 번 지났어요. 30 ÷ 3 = 10일이에요.',
          },
          {
            h: '이 나무는<br>언제 베어졌을까요?', p: '산 나무 1 g에서는 탄소-14가 1분에 14번, 이 유물에서는 4.2번 붕괴해요. 탄소-14의 반감기는 약 5700년, ln 0.3 = −1.20이에요.',
            s: {t: 8, T: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {wood: 1}, after: {wood: 2}, then: m => { m.t = 0; }, ask: ['약 4000년 전', '약 9900년 전', '약 19000년 전'], ok: 1,
            yes: '맞았어요. 약 9900년 전이에요', yp: '4.2 ÷ 14 = 0.3이에요. t = (5700 ÷ 0.693) × 1.20 = 약 9900년이지요. 공기 속 탄소-14가 늘 같았다고 본 값이라, 실제로는 나이테로 고쳐요.',
            why: ['5700에 줄어든 몫 0.7을 곱한 값이에요. 붕괴는 늘 같은 수만큼 일어나지 않아요.', '', '5700을 0.3으로 나눈 값이에요. 비율은 지수에 들어 있으니 로그로 꺼내야 해요.'],
          },
          {
            h: '반감기가 8일이면<br>평균 수명은 얼마일까요?', p: '원자핵 100개가 저마다 산 시간을 재어 평균을 내요. 오래 사는 몇몇도 모두 넣어요.',
            s: {t: 8, T: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {mean: 1}, after: {mean: 2}, then: m => { m.t = 0; }, ask: ['8일', '약 11.5일', '16일'], ok: 1,
            yes: '맞았어요. 약 11.5일이에요', yp: '산 시간을 모두 더하면 곡선 아래의 넓이예요. 100으로 나누면 1/λ = 8 ÷ 0.693 = 11.5일이지요. 오래 사는 몇몇이 평균을 끌어올려요.',
            why: ['절반이 붕괴하는 때예요. 나머지 절반은 8일보다 훨씬 오래 살기도 해요.', '', '두 번째 반감기까지 넘기는 것은 4분의 1뿐이에요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; }, touch(m) { m.mem.own = 1; },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 't', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x) { m.mem.own = 1; const k = m.mem.at; m.set({t: clamp(round((x - k.x0) / k.k), 0, 40)}, 't'); },
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h); if (ui.first) first(g, m, ui.first === 2); else if (ui.life) lifes(g, m); else if (ui.dice) dice(g, m); else if (ui.many) many(g, m); else if (ui.age) ageless(g, m); else if (ui.log) logs(g, m); else if (ui.wood) carbon(g, m, ui.wood === 2); else if (ui.mean) meanlife(g, m, ui.mean === 2); else bench(g, m, {aim: ui.aim});
    },
  };
  /* ── 부분 2: 어미 → 딸 → 손녀 ── */
  const hours = v => `${num(v)}시간`, NM = ['어미', '딸', '손녀'], CC = [MA, DA, GD], CT = [MA, DT, '#5f6c7a'];
  /* 물통 셋. 물의 높이가 원자핵의 수, 물줄기의 굵기가 한 시간에 붕괴하는 수 */
  const tanks = (g, m, R, c, o = {}) => {
    const {small} = m, V = [c.N1, c.N2, c.N3], F = [c.A1, c.A2], w = R.w * .28, h = R.h * .25, X = i => R.x + R.w * .02 + i * R.w * .33, Y = i => R.y + R.h * (.02 + .32 * i), fw = a => clamp(a * (small ? .13 : .26), a > .3 ? 1.4 : 0, small ? 12 : 26), t = still ? 0 : m.t;
    for (let i = 0; i < 3; i++) {
      const x = X(i), y = Y(i), lv = h * clamp(V[i] / 1000, 0, 1), cover = o.hide && i; pen.box(g, x, y, w, h, [2, 2, small ? 6 : 10, small ? 6 : 10], '#ffffffcc');
      if (!cover && lv > .4) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, [2, 2, small ? 6 : 10, small ? 6 : 10]); g.clip(); pen.area(g, [[x, y + h], ...poly(u => [x + w * u, y + h - lv + sin(u * 9 + t * 3 + i) * min(small ? .8 : 1.6, lv * .2)], 0, 1, 18), [x + w, y + h]], hex(CC[i], .78)); g.restore(); }
      if (cover) { pen.box(g, x - 2, y - 2, w + 4, h + 4, small ? 6 : 10, '#dfe3ee'); word(g, m, '?', x + w / 2, y + h / 2, CT[i], {px: 40, ps: 24, w: 700}); }
      pen.line(g, [[x, y], [x, y + h - 8]], '#7c8796', small ? 2 : 3); pen.line(g, [[x + w, y], [x + w, y + h - (small ? 12 : 22)]], '#7c8796', small ? 2 : 3); pen.line(g, [[x + 4, y + h], [x + w - 2, y + h]], '#7c8796', small ? 2 : 3);
      word(g, m, cover ? NM[i] : `${NM[i]} ${num(V[i])}개`, x + w / 2, y + h + (small ? 12 : 22), CT[i], {px: 18, ps: 13.5, w: 700});
    }
    for (let i = 0; i < 2; i++) {
      if (o.hide && i) continue; const xs = X(i) + w, ys = Y(i) + h - (small ? 7 : 12), xe = X(i + 1) + w * .36, ye = o.hide ? Y(1) - 2 : Y(i + 1) + h - h * clamp(V[i + 1] / 1000, 0, 1), q = fw(F[i]), P = u => [mix(xs, xe, u), ys + (ye - ys) * u * u]; pen.box(g, xs - 2, ys - (small ? 4 : 7), small ? 7 : 13, small ? 8 : 14, 2, '#7c8796'); if (!q) continue;
      pen.line(g, poly(P, .12, 1, 22), hex(CC[i], .7), q); if (!still) for (let k = 0; k < 6; k++) { const u = ((t * .9 + k / 6) % 1) * .9 + .1, [a, b] = P(u); pen.dot(g, a, b, max(1.2, min(q * .3, small ? 2.4 : 4)), 'rgba(255,255,255,.75)'); }
    }
  };
  const H100 = M.lives(100, 1, 5021);
  /* 2-1. 딸의 수는? */
  const ask2 = (g, m, done) => {
    const {small, s} = m, T1 = s.T1; if (!done) { const t = still ? T1 * .6 : T1 * 1.2 * run(m, 5, 1.5); tanks(g, m, room(m), M.chain(t, T1), {hide: 1}); return; }
    const t = 48 * run(m, 6.5, 2), [A, B] = split(m, .52), top = T1 > 6 ? 300 : 1000, P = plot(g, m, B, 48, top, {xs: small ? [0, 12, 24] : [0, 12, 24, 36], ys: T1 > 6 ? [0, 100, 200, 300] : [0, 250, 500, 750, 1000], xu: '시간', l: small ? 36 : 54}), c = M.chain(t, T1); tanks(g, m, A, c); const f = v => M.chain(v, T1).N2; if (T1 < 6) curve(g, P, v => M.chain(v, T1).N1, 0, t, MA, small ? 2.4 : 4); under(g, P, f, 0, t, hex(DA, .16)); curve(g, P, f, 0, t, DA, small ? 3 : 5); pen.dot(g, P.X(t), P.Y(c.N2), small ? 4.5 : 7.5, DA); pill(g, m, '딸의 수', P.X(small ? 32 : 33), P.Y(top * (T1 > 6 ? .86 : .66)), DT, {px: 18}); if (T1 < 6) pill(g, m, '어미의 수', P.X(small ? 30 : 24), P.Y(top * .88), MA, {px: 18});
  };
  /* 2-2. 낱낱이 거쳐 가는 길 */
  const passing = (g, m) => {
    const {small} = m, t = 48 * run(m, 6.5, 2), [A, B] = split(m, small ? .38 : .36), P = plot(g, m, B, 48, 1000, {xs: [0, 12, 24, 36], ys: [0, 500, 1000], xu: '시간', l: small ? 40 : 58}), sz = min(A.w, A.h - (small ? 26 : 46)), p = sz / 10, ox = A.x + (A.w - sz) / 2, oy = A.y + (A.h - (small ? 26 : 46) - sz) / 2, n = [0, 0, 0];
    for (let i = 0; i < 100; i++) { const a = L100[i] * 12, b = a + H100[i] * 6, k = t < a ? 0 : t < b ? 1 : 2, d = k === 1 ? t - a : k === 2 ? t - b : 9; n[k]++; const x = ox + p * (i % 10 + .5), y = oy + p * (floor(i / 10) + .5); bead(g, x, y, p * .36, k === 2 ? '#aab4c1' : CC[k], d < 2 ? 1 - d / 2 : 0); }
    const y0 = oy + sz + (small ? 13 : 24); n.forEach((v, i) => word(g, m, `${NM[i]} ${v}`, A.x + A.w * (i + .5) / 3, y0, CT[i], {px: 17, ps: 13, w: 700}));
    const c = v => M.chain(v, 12), k = 60; if (t > .1) { const a = poly(v => [P.X(v), P.Y(c(v).N3)], 0, t, k), b = poly(v => [P.X(v), P.Y(c(v).N3 + c(v).N2)], 0, t, k); pen.area(g, [...a, [P.X(t), P.y0], [P.x0, P.y0]], '#d3d9e2'); pen.area(g, [...b, ...a.slice().reverse()], hex(DA, .75)); pen.area(g, [[P.x0, P.Y(1000)], [P.X(t), P.Y(1000)], ...b.slice().reverse()], hex(MA, .7)); }
    if (t > 20) { word(g, m, '어미', P.X(7), P.Y(870), '#fff', {px: 19, ps: 14}); word(g, m, '딸', P.X(14), P.Y(430), '#fff', {px: 19, ps: 14}); } if (t > 34) word(g, m, '손녀', P.X(29), P.Y(300), CT[2], {px: 19, ps: 14});
  };
  /* 2-3. 생기는 수와 붕괴하는 수가 같아지는 때 */
  const peak = (g, m) => {
    const {small} = m, R = room(m), gap = small ? 6 : 14, ha = R.h * .46, t = 36 * (still ? 1 : key(m.t, [[0, 0], [2.6, 1 / 3], [4.4, 1 / 3], [6.6, 1], [8.6, 1], [9.6, 0]])), xs = [0, 12, 24], l = small ? 36 : 56, P = plot(g, m, {...R, h: ha}, 36, 300, {xs, ys: [0, 100, 200], xu: '시간', l, t: small ? 7 : 14}), Q = plot(g, m, {...R, y: R.y + ha + gap, h: R.h - ha - gap}, 36, 62, {xs, ys: small ? [0, 30, 60] : [0, 20, 40, 60], xu: '시간', l, t: small ? 7 : 12}), f = k => v => M.chain(v, 12)[k], on = t >= 11.9;
    if (on) pen.line(g, [[P.X(12), P.y1], [P.X(12), P.y0]], hex(TC, .8), 2, [6, 5]); if (on) pen.line(g, [[Q.X(12), Q.y1], [Q.X(12), Q.y0]], hex(TC, .8), 2, [6, 5]);
    under(g, P, f('N2'), 0, t, hex(DA, .16)); curve(g, P, f('N2'), 0, t, DA, small ? 3 : 5); if (t > .2) pen.area(g, [...poly(v => [Q.X(v), Q.Y(f('A1')(v))], 0, min(t, 12), 30), ...poly(v => [Q.X(v), Q.Y(f('A2')(v))], 0, min(t, 12), 30).reverse()], hex(MA, .14)); curve(g, Q, f('A1'), 0, t, MA, small ? 2.6 : 4); curve(g, Q, f('A2'), 0, t, DA, small ? 2.6 : 4);
    pen.dot(g, P.X(t), P.Y(f('N2')(t)), small ? 4 : 7, DA); pen.dot(g, Q.X(t), Q.Y(f('A1')(t)), small ? 4 : 6, MA); pen.dot(g, Q.X(t), Q.Y(f('A2')(t)), small ? 4 : 6, DA);
    pill(g, m, '딸의 수', P.X(30), P.Y(small ? 236 : 240), DT, {px: 17}); pill(g, m, small ? '생기는 딸' : '1시간에 생기는 딸', Q.X(small ? 13.5 : 14), Q.Y(small ? 51 : 52), MA, {px: 17, al: 'left'}); pill(g, m, small ? '붕괴하는 딸' : '1시간에 붕괴하는 딸', Q.X(small ? 24.5 : 25), Q.Y(small ? 51 : 52), DT, {px: 17, al: 'left'}); if (on) pill(g, m, '12시간, 250개', P.X(12) + (small ? 8 : 14), P.Y(small ? 60 : 50), TC, {px: 17, al: 'left'});
  };
  /* 2-4. 느린 어미 1000개와 늘 비슷한 딸. 낱낱의 붕괴를 미리 뽑아 둔다 */
  const SIM = (() => { const a = M.lives(1000, 120, 77), b = M.lives(1000, 6, 78), E = []; a.forEach((v, i) => { if (v < 31) E.push({i, a: v, b: v + b[i]}); }); E.sort((p, q) => p.a - q.a); const S = []; E.forEach(e => { let k = S.findIndex(v => v < e.a - .6); if (k < 0) k = S.length; S[k] = e.b; e.k = k; }); return {E, n: t => { let c = 0; for (const e of E) { if (e.a > t) break; if (e.b > t) c++; } return c; }, slots: S.length}; })();
  const TRACE = Array.from({length: 241}, (_, i) => [i / 8, SIM.n(i / 8)]);
  /* 어미 1000개는 한 번만 그려 담아 둔다 */
  let FD = null;
  const field = (p, nx, ny) => { const k = min(2, window.devicePixelRatio || 1), id = `${p}|${nx}|${k}`; if (FD && FD.id === id) return FD.c; const c = document.createElement('canvas'); c.width = max(1, ceil(p * nx * k)); c.height = max(1, ceil(p * ny * k)); const q = c.getContext('2d'); q.scale(c.width / (p * nx), c.height / (p * ny)); q.fillStyle = MA; q.beginPath(); for (let i = 0; i < 1000; i++) { const x = p * (i % nx + .5), y = p * (floor(i / nx) + .5); q.moveTo(x + p * .36, y); q.arc(x, y, p * .36, 0, 7); } q.fill(); FD = {id, c}; return c; };
  const steady = (g, m) => {
    const {small} = m, u = still ? 9 : m.t % 10.2, t = still ? 30 : u < 2.8 ? 24 * u / 2.8 : u < 9.2 ? 24 + (u - 2.8) * .94 : 30 * (1 - ease((u - 9.2) / 1)), R = room(m), [A, B0] = split(m, .46), B = {...B0, h: B0.h * (small ? .46 : .5)}, D = {...B0, y: B0.y + B.h + (small ? 6 : 16), h: B0.h - B.h - (small ? 6 : 16)}, nx = small ? 25 : 32, ny = ceil(1000 / nx), hd = small ? 24 : 42, p = min((A.w - 14) / nx, (A.h - hd - 8) / ny), ox = A.x + (A.w - p * nx) / 2, oy = A.y + hd + (A.h - hd - 8 - p * ny) / 2; card(g, A.x, A.y, A.w, A.h); card(g, B.x, B.y, B.w, B.h);
    const at = i => [ox + p * (i % nx + .5), oy + p * (floor(i / nx) + .5)]; g.drawImage(field(p, nx, ny), ox, oy, p * nx, p * ny); let n1 = 1000; for (const e of SIM.E) { if (e.a > t) break; n1--; const [x, y] = at(e.i); g.fillStyle = '#fff'; g.fillRect(x - p * .5, y - p * .5, p, p); pen.dot(g, x, y, p * .2, '#cfd6e1'); }
    word(g, m, `어미 ${n1}개`, A.x + A.w / 2, A.y + hd * .56, MA, {px: 19, ps: 14, w: 700}); const cx = small ? 13 : 15, cy = ceil(SIM.slots / cx), q = min((B.w - 12) / cx, (B.h - hd - 4) / cy), bx = B.x + (B.w - q * cx) / 2, by = B.y + hd; let n2 = 0;
    for (const e of SIM.E) { if (e.a > t || e.b < t - .5) continue; const x = bx + q * (e.k % cx + .5), y = by + q * (floor(e.k / cx) + .5), k = u < 2.8 ? 1 : ease((t - e.a) / .55), [sx, sy] = at(e.i); if (e.b > t) { n2++; pen.dot(g, mix(sx, x, k), mix(sy, y, k) - sin(PI * k) * (small ? 10 : 26), q * .38, DA); } else bead(g, x, y, q * .26, '#aab4c1', 1 - (t - e.b) / .5); }
    word(g, m, `딸 ${n2}개`, B.x + B.w / 2, B.y + hd * .56, DT, {px: 19, ps: 14, w: 700}); const P = plot(g, m, D, 30, 80, {xs: small ? [0, 6, 12, 18] : [0, 6, 12, 18, 24], ys: [0, 40, 80], xu: '시간', l: small ? 28 : 46, t: small ? 7 : 14}), k = max(1, floor(t * 8)); curve(g, P, v => M.chain(v, 120).N2, 0, 30, '#e3c3ab', small ? 3 : 6); pen.line(g, [...TRACE.slice(0, k + 1), [t, SIM.n(t)]].map(([a, b]) => [P.X(a), P.Y(b)]), DA, small ? 1.8 : 2.8); pen.dot(g, P.X(t), P.Y(SIM.n(t)), small ? 4 : 6, DA); word(g, m, '딸의 수', P.X(3), P.Y(68), DT, {al: 'left', halo: 3});
  };
  /* 2-5. 테크네튬 발생기. fill 기둥에 쌓인 딸의 비율, flow 짜내는 중(0~1), got 병에 담긴 정도 */
  const gener = (g, m, B, o) => {
    const {small} = m, z = min(B.w / 284, B.h / 330), cx = B.x + B.w / 2, yb = B.y + B.h / 2 + 150 * z, X = v => cx + v * z, Y = v => yb - v * z, t = still ? 0 : m.t, tube = o.flow > 0 ? hex('#6fa8dc', .95) : '#c3ccd8';
    pen.box(g, X(-62), Y(200), 124 * z, 200 * z, 10 * z, '#6b7482'); pen.box(g, X(-62), Y(200), 22 * z, 200 * z, [10 * z, 0, 0, 10 * z], '#818b99'); pen.box(g, X(-38), Y(190), 76 * z, 180 * z, 6 * z, '#eef1f6');
    pen.line(g, [[X(0), Y(172)], [X(0), Y(232)], [X(-96), Y(232)], [X(-96), Y(190)]], tube, 5 * z); pen.line(g, [[X(0), Y(40)], [X(0), Y(28)], [X(50), Y(28)]], tube, 5 * z); pen.line(g, [[X(50), Y(28)], [X(82), Y(28)], [X(82), Y(150)], [X(112), Y(150)], [X(112), Y(128)]], o.flow > 0 ? hex(DA, .95) : '#c3ccd8', 5 * z);
    pen.box(g, X(-20), Y(172), 40 * z, 132 * z, 12 * z, '#fff'); g.save(); g.beginPath(); g.roundRect(X(-20), Y(172), 40 * z, 132 * z, 12 * z); g.clip(); for (let i = 0; i < 60; i++) { const a = i % 5, b = floor(i / 5), x = X(-16 + 8 * a + (b % 2 ? 2 : -1)), y = Y(50 + b * 9.6), on = (i * 23 + 7) % 60 < 60 * o.fill; pen.dot(g, x, y, 4.4 * z, on ? DA : hex(MA, .72)); } g.restore(); g.beginPath(); g.roundRect(X(-20), Y(172), 40 * z, 132 * z, 12 * z); g.strokeStyle = '#8b97a2'; g.lineWidth = 2 * z; g.setLineDash([]); g.stroke();
    const vial = (x, y, w, h, c, k) => { pen.box(g, X(x - w / 2), Y(y + h), w * z, h * z, 6 * z, '#ffffffe6'); if (k > 0) pen.box(g, X(x - w / 2 + 2), Y(y + 2 + (h - 6) * k), (w - 4) * z, (h - 6) * k * z, 5 * z, c); g.beginPath(); g.roundRect(X(x - w / 2), Y(y + h), w * z, h * z, 6 * z); g.strokeStyle = '#8b97a2'; g.lineWidth = 2 * z; g.stroke(); pen.box(g, X(x - w * .3), Y(y + h + 9), w * .6 * z, 10 * z, 2 * z, '#4c5765'); }; vial(-96, 130, 40, 62, hex('#6fa8dc', .7), .85 - .25 * o.got); vial(112, 66, 44, 62, hex(DA, .85), .8 * o.got);
    if (o.flow > 0 && !still) for (let i = 0; i < 5; i++) { const u = (t * 1.3 + i / 5) % 1; pen.dot(g, X(82), Y(mix(34, 146, u)), 2.2 * z, '#fff'); } word(g, m, '소금물', X(-96), Y(116), C.soft, {px: 15}); word(g, m, '짜낸 딸', X(small ? 121 : 116), Y(50), DT, {px: 15}); word(g, m, '납', X(-51), Y(14), '#fff', {px: 14});
  };
  const cow = (g, m) => {
    const {small} = m, Q = 2.7, u = still ? Q * 3 - .1 : m.t % (Q * 3 + .8), k = min(2, floor(u / Q)), v = min(1, (u - k * Q) / 1.9), fl = clamp((u - k * Q - 1.9) / .7, 0, 1), out = ease((u - Q * 3) / .8), t = (k * 24 + 24 * v) * (1 - out), [A, B] = split(m, .46), c = M.milk(min(t, k * 24 + 23.99), 24), P = plot(g, m, B, 72, 12, {xs: [0, 24, 48], ys: [0, 5, 10], xu: '시간', l: small ? 28 : 50});
    gener(g, m, A, {fill: clamp(c.N2 / 110 * (1 - fl), 0, 1), flow: fl > 0 && fl < 1 && !out ? 1 : 0, got: fl * (1 - out)}); curve(g, P, v => 1000 * M.lam(66) * M.left(v, 66), 0, 72, MA, small ? 2.4 : 4); for (let j = 0; j <= k; j++) { const a = j * 24, b = min(t, a + 23.999); if (b <= a) continue; under(g, P, v => M.milk(v, 24).A2, a, b, hex(DA, .18)); curve(g, P, v => M.milk(v, 24).A2, a, b, DA, small ? 2.4 : 4); if (j < k || fl > .1) { const y = P.Y(M.milk(a + 23.999, 24).A2); pen.line(g, [[P.X(a + 24), y], [P.X(a + 24), P.y0]], DA, small ? 1.6 : 2.4, [5, 4]); } }
    pen.dot(g, P.X(t), P.Y(c.A2 * (1 - fl)), small ? 4 : 7, DA); pill(g, m, '어미의 활동도', P.X(small ? 46 : 50), P.Y(small ? 10.6 : 10.4), MA, {px: 17}); word(g, m, '딸', P.X(13), P.Y(2.6), DT, {px: 18, ps: 15, w: 700});
  };
  /* 2-6. 바꿔 보기 · 짜낼 때 맞추기 */
  const bench2 = (g, m, o = {}) => {
    const {small, s, mem} = m, aim = o.aim, [A, B] = split(m, aim || small ? .46 : .5), tt = s.t * (mem.own ? 1 : run(m, 3.6, 3.4)), pk = M.tmax(s.T1), top = aim ? 90 : max(20, 1.25 * M.chain(pk, s.T1).N2), st = top > 600 ? 250 : top > 250 ? 100 : top > 120 ? 50 : top > 60 ? 25 : 10, ys = []; for (let v = 0; v < top; v += st) ys.push(v); const P = plot(g, m, B, 96, top, {xs: [0, 24, 48, 72], ys: aim === 1 ? [0] : ys, xu: '시간', l: small ? 36 : 54}), f = v => M.chain(v, s.T1).N2;
    if (aim) gener(g, m, A, {fill: aim === 1 ? .25 : clamp(f(tt) / 110, 0, 1), flow: 0, got: 0}); else tanks(g, m, A, M.chain(tt, s.T1)); const kx = P.X(s.t);
    if (aim === 1) { const y = P.Y(top * .5); pen.box(g, P.x0 + 2, P.y1, P.X(tt) - P.x0, P.y0 - P.y1, 0, hex(LC, .1)); pen.line(g, [[kx, P.y0], [kx, P.y1]], LC, small ? 2.4 : 4); mem.at = {x: kx, y, x0: P.x0, k: (P.x1 - P.x0) / 96}; pen.knob(g, kx, y, LC, 'x', m.hot || m.hold, small ? 11 : 14); pill(g, m, `${num(s.t)}시간에 짜내기`, clamp(kx, P.x0 + (small ? 52 : 82), P.x1 - (small ? 46 : 70)), P.Y(top * .8), LC, {px: 18}); return; }
    const e = aim ? 96 * (still ? 1 : min(1, m.t / 2)) : 96; under(g, P, f, 0, aim ? e : tt, hex(DA, .16)); curve(g, P, f, 0, e, DA, small ? 2.8 : 4.5); if (e > pk) { pen.line(g, [[P.X(pk), P.y0], [P.X(pk), P.Y(f(pk))]], hex(TC, .8), 2, [6, 5]); pen.dot(g, P.X(pk), P.Y(f(pk)), small ? 4.5 : 7, TC); pill(g, m, aim ? '약 23시간' : `${num(pk, pk < 10 ? 1 : 0)}시간에 가장 많아요`, P.X(pk) + (small ? -14 : -20), P.Y(f(pk)) - (small ? 15 : 26), TC, {al: 'left', px: 17}); } if (aim) { const u = still ? pk : pk * min(1, m.t / 2); pen.dot(g, P.X(u), P.Y(f(u)), small ? 4 : 7, DA); return; }
    const ky = P.Y(f(s.t)); pen.line(g, [[kx, P.y0], [kx, ky]], hex(LC, .7), 2); if (!mem.own) pen.dot(g, P.X(tt), P.Y(f(tt)), small ? 5 : 8, DA); mem.at = {x: kx, y: ky, x0: P.x0, k: (P.x1 - P.x0) / 96}; pen.knob(g, kx, ky, LC, 'x', m.hot || m.hold, small ? 11 : 14);
  };
  /* 문제: 우라늄과 라듐. 큰 통의 작은 구멍과 작은 통의 큰 구멍 */
  const ore = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 0 : m.t, W = R.w * .44, H = R.h * .5, x = R.x + R.w * .04, y = R.y + R.h * .05, sw = small ? 5 : 9, x2 = R.x + R.w * .66, w2 = R.w * .13, h2 = R.h * .15, y2 = R.y + R.h * .63, r = small ? 6 : 12; const box = (a, b, w, h, lv, c, hole) => { pen.box(g, a, b, w, h, [2, 2, r, r], '#ffffffcc'); pen.box(g, a, b + h * (1 - lv), w, h * lv, [0, 0, r, r], hex(c, .78)); pen.line(g, [[a, b], [a, b + h], [a + w, b + h], [a + w, b]], '#7c8796', small ? 2.4 : 4); pen.box(g, a + w - 3, b + h - r * 1.5 - hole / 2, small ? 9 : 16, hole, 1, '#7c8796'); return [a + w + (small ? 6 : 13), b + h - r * 1.5]; };
    const a = box(x, y, W, H, .86, MA, sw + 1), b = box(x2, y2, w2, h2, .6, DA, h2 * .45), fall = ([sx, sy], ex, ey, c) => { const P = u => [mix(sx, ex, u), mix(sy, ey, u * u)]; pen.line(g, poly(P, 0, 1, 20), hex(c, .75), sw); if (!still) for (let k = 0; k < 5; k++) pen.dot(g, ...P((t * .8 + k / 5) % 1), sw * .28, 'rgba(255,255,255,.85)'); }; fall(a, x2 + w2 * .3, y2 + h2 * .4, MA); fall(b, min(R.x + R.w - 8, b[0] + R.w * .08), R.y + R.h * .97, DA);
    word(g, m, '우라늄-238', x + W / 2, y + H * .42, '#fff', {px: 22, ps: 15, w: 700}); word(g, m, done ? '약 280만 개' : '? 개', x + W / 2, y + H * .64, '#fff', {px: 22, ps: 16, w: 700}); word(g, m, '구멍이 아주 작아요: 반감기 45억 년', x, y + H + (small ? 16 : 30), MA, {px: 16, al: 'left'}); word(g, m, '라듐-226 1개', x2 - (small ? 8 : 14), y2 + h2 * .78, DT, {px: 18, ps: 13.5, al: 'right', w: 700}); word(g, m, '반감기 1600년', x2 + w2 * .5, y2 + h2 + (small ? 14 : 24), DT, {px: 16, al: 'right'}); if (done) pill(g, m, small ? '두 물줄기가 같아요' : '두 물줄기의 굵기가 같아요', x + W * .5, R.y + R.h * .84, TC, {px: 18}); word(g, m, '통의 크기는 줄여 그렸어요', x, R.y + R.h * .97, C.soft, {px: 14, al: 'left', w: 500});
  };

  const CH = s => M.chain(s.t, max(s.T1, .5));
  const link = {
    k: '붕괴 사슬', nick: '이어지는 붕괴', s: {T1: 12, t: 12}, b: {T1: 12, t: 12}, act: 't', cols: '1fr 1.05fr 1.1fr 1.05fr',
    n: {
      T1: {i: 1, at: [0, 0], n: '어미의 반감기', u: '시간', min: 2, max: 120, step: 2, x0: 0, c: MA},
      t: {i: 1, at: [0, 1], n: '흐른 시간', u: '시간', min: 0, max: 96, step: 1, c: LC},
      A1: {at: [1, .5], n: '1시간에 생기는 딸', u: '개', d: 1, c: TC, lo: () => 0, f: s => CH(s).A1, e: s => `0.693/${tint(MA, num(s.T1))} × ${num(CH(s).N1)}`},
      N2: {at: [2, .5], n: '지금 있는 딸', u: '개', d: 0, c: DA, t: DT, lo: () => 0, f: s => CH(s).N2, e: s => `생긴 ${num(1000 - CH(s).N1, 1)} − 붕괴한 ${num(CH(s).N3, 1)}`},
      A2: {at: [3, .5], n: '1시간에 붕괴하는 딸', u: '개', d: 1, c: AC, lo: () => 0, f: s => CH(s).A2, e: s => `0.693/6 × ${tint(DT, num(CH(s).N2))}`},
    },
    l: [['T1', 'A1'], ['t', 'A1'], ['A1', 'N2', '들어와 쌓이고'], ['N2', 'A2', '많을수록 많이']],
    steps: [
      {
        k: '예상', h: '붕괴해서 생긴 딸도<br>또 붕괴하면 어떻게 될까요?', p: '어미 1000개가 반감기 12시간으로 딸이 돼요. 딸은 반감기 6시간으로 손녀가 되고, 손녀는 그대로 있어요. 처음에 딸은 하나도 없어요. 물통의 물이 원자핵의 수예요.',
        s: {T1: 12, t: 12}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['딸이 계속 늘어난다', '딸이 늘었다가 줄어든다', '생기자마자 사라져 늘 0이다'],
        a: {h: '딸은 늘었다가<br>다시 줄어들어요', show: [], ui: {ask: 2}, enter: m => { m.t = 0; }, p: ['어미가 줄면 들어오는 물줄기도 가늘어져요. 그래서 끝까지 늘지는 못해요.', '맞아요. 처음에는 들어오는 물이 많아 차오르고, 어미가 줄면 새는 물이 더 많아져요.', '딸이 적을 때는 새는 물도 적어요. 그래서 처음에는 차올라요.']}, go: '하나씩 볼까요?',
      },
      {
        k: '거쳐 가기', h: '어미는 줄고, 딸은 거쳐 가고<br>손녀에 쌓여요', p: '원자핵 하나하나는 파랑에서 주황으로, 주황에서 회색으로 저마다 다른 때에 바뀌어요. 그래프는 1000개를 셋으로 나눈 몫이에요.',
        s: {T1: 12, t: 12}, show: ['A1', 'N2'], lit: ['t', 'A1', 'N2'], fix: 1, ui: {pass: 1},
      },
      {
        k: '꼭대기', h: '들어온 만큼 나가는 순간<br>딸이 가장 많아요', p: '12시간 전에는 생기는 딸이 더 많아 늘고, 그 뒤에는 붕괴하는 딸이 더 많아 줄어요. 1시간에 붕괴하는 수를 <b>활동도</b>라고 해요. 어미와 딸의 활동도가 같아지는 12시간에 딸이 250개로 가장 많아요.',
        s: {T1: 12, t: 12}, show: ['A1', 'N2', 'A2'], lit: ['t', 'A1', 'N2', 'A2'], fix: 1, ui: {peak: 1},
      },
      {
        k: '평형', h: '어미가 아주 느리면<br>딸의 수가 일정해져요', p: '어미의 반감기가 120시간이면 딸은 쉬지 않고 바뀌는데 수는 43개 안팎에 머물러요. 1시간에 생기는 수와 붕괴하는 수가 거의 같아서예요. 이것을 <b>방사 평형</b>이라고 해요.',
        s: {T1: 120, t: 30}, act: 'T1', show: ['A1', 'N2', 'A2'], lit: ['T1', 'A1', 'N2', 'A2'], fix: 1, ui: {even: 1},
      },
      {
        k: '발생기', h: '병원에서는 날마다<br>딸만 짜내서 써요', p: '몰리브데넘-99(66시간)를 기둥에 붙여 두면 검사에 쓰는 테크네튬-99m(6시간)이 생겨요. 몰리브데넘은 약 87%만 99m이 되는데, 여기서는 그 몫만 어미 1000개로 셌어요.',
        s: {T1: 66, t: 24}, act: 't', show: ['A1', 'N2', 'A2'], lit: ['T1', 't', 'N2', 'A2'], fix: 1, ui: {cow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = M.tmax(s.T1); return `딸은 ${num(p, p < 10 ? 1 : 0)}시간에<br>가장 많아져요`; }, p: ({s}) => `딸의 반감기는 6시간 그대로예요. ${s.T1 > 6 ? `오래 지나면 딸의 활동도가 어미의 ${num(M.even(s.T1), 2)}배로 나란히 줄어요.` : '어미가 딸보다 느리지 않으면 나란히 줄지 않아요.'} <b>dN₂/dt = λ₁N₁ − λ₂N₂</b>`,
        s: {T1: 24, t: 30}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '테크네튬이 가장 많을 때<br>짜내 보세요', p: '방금 다 짜낸 몰리브데넘 발생기예요. 반감기는 66시간과 6시간이에요. 생기는 수와 붕괴하는 수가 같아지는 때는 ln(λ₂/λ₁) ÷ (λ₂ − λ₁)이고 ln 11 = 2.40이에요.',
            s: {T1: 66, t: 6}, b: {T1: 66, t: 6}, act: 't', show: [], lit: ['t'], fix: ['T1'], ui: {milk: 1}, after: {milk: 2}, then: m => { m.t = 0; }, btn: '짜내기', ok: m => abs(m.s.t - M.tmax(66)) < 1.3, no: m => (m.s.t < 22 ? '아직 일러요. 생기는 딸이 붕괴하는 딸보다 많아서 더 늘어날 거예요.' : '너무 늦었어요. 꼭대기를 지나 줄어드는 중이에요.'),
            yes: '맞았어요. 약 23시간이에요', yp: '0.693 × (1/6 − 1/66) = 0.105라서 2.40 ÷ 0.105 = 약 23시간이에요. 그래서 하루에 한 번 짜내면 꼭 알맞아요.',
          },
          {
            h: '오래된 광석에서 라듐 1개마다<br>우라늄은 몇 개 있을까요?', p: '우라늄-238의 반감기는 45억 년, 그 후손인 라듐-226은 1600년이에요. 사이의 붕괴까지 모두 평형이 된 광석이에요.',
            s: {T1: 120, t: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {ore: 1}, after: {ore: 2}, then: m => { m.t = 0; }, ask: ['1개', '약 1700개', '약 280만 개'], ok: 2,
            yes: '맞았어요. 약 280만 개예요', yp: '평형이면 λ₁N₁ = λ₂N₂라서 수의 비가 반감기의 비예요. 45억 ÷ 1600 = 약 280만이에요. 라듐이 지금도 남아 있는 까닭이에요.',
            why: ['같아지는 것은 한 해에 붕괴하는 수예요. 원자핵의 수는 반감기가 길수록 많아요.', '반감기의 비에 제곱근을 씌운 값이에요. 같다고 놓을 것은 λ와 N을 그대로 곱한 값이에요.', ''],
          },
          {
            h: '어미가 딸보다 빨리 붕괴하면<br>나중에 어떻게 될까요?', p: '이번에는 어미의 반감기가 2시간, 딸이 6시간이에요.',
            s: {T1: 2, t: 12}, show: [], lit: [], keep: 1, fix: 1, ui: {ask: 1}, after: {ask: 2}, then: m => { m.t = 0; }, ask: ['둘의 활동도가 같아진다', '딸만 남아 제 반감기로 준다', '딸도 2시간마다 절반이 된다'], ok: 1,
            yes: '맞았어요. 딸만 남아요', yp: '어미가 먼저 거의 다 없어지면 새로 들어오는 딸이 없어요. 그 뒤로 딸은 6시간마다 절반이 돼요. 평형은 어미가 더 느릴 때만 생겨요.',
            why: ['그러려면 어미가 끝까지 딸을 대 주어야 해요. 어미가 먼저 바닥나요.', '', '어미의 빠르기를 따라가는 것은 어미가 더 느릴 때예요. 남은 딸은 제 반감기를 따라요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; }, touch(m) { m.mem.own = 1; },
    knobs(m) { const k = m.mem.at; return (m.ui.free || m.ui.milk === 1) && k ? [{id: 't', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x) { m.mem.own = 1; const k = m.mem.at; m.set({t: clamp(round((x - k.x0) / k.k), 0, 96)}, 't'); },
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h); if (ui.ask) ask2(g, m, ui.ask === 2); else if (ui.pass) passing(g, m); else if (ui.peak) peak(g, m); else if (ui.even) steady(g, m); else if (ui.cow) cow(g, m); else if (ui.ore) ore(g, m, ui.ore === 2); else bench2(g, m, {aim: ui.milk});
    },
  };
  Flow.add('X56-02', {parts: [half, link]});
})();
