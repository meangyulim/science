/* G4-09 파동 함수와 슈뢰딩거 방정식: 파동 함수에서 확률을 읽고, 굽은 정도의 규칙으로 파동 함수를 이어 그려 맞는 에너지를 찾는다.
   에너지 그림과 파동 함수 그림은 축을 따로 둔다. 맞는 값에서 0.025 eV 안이면 딱 맞는 모양으로 그린다. 계산은 G4-09-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_09;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp, atan2, hypot} = Math, TAU = PI * 2;
  const PSI = C.plum, RHO = C.orange, RHOT = C.orangeT, ZONE = C.blue, CNT = C.green, GREY = '#77838f', WOOD = '#7b5a2e';
  const EN = C.green, WALL = '#b5662a', WALLT = '#8a4a18', IN = C.blue, OUTC = C.red;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => m.t - (m.mem.t0 || 0);
  /* 찾은 횟수: 처음에는 하나씩, 갈수록 빠르게 1,000번. 다 모이면 머물다가 옅어지고 다시 시작한다. n 횟수, al 진하기 */
  const tally = t => { if (still) return {n: 1000, al: 1}; const z = max(0, t) % 9; return {n: z < 5 ? clamp(round(1000 * (z / 5) ** 2.4), 1, 1000) : 1000, al: z > 8.5 ? (9 - z) / .5 : 1}; };

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#f4eef8', b = '#fdfcfd') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,90,.15)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  const trace = (g, f, a, b, X, Y, c, wd, n = 200) => pen.line(g, Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [X(x), Y(f(x))]; }), c, wd);
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, '#2f6fd0'); if (r > 5) pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  const split = (m, k = .47, right = 0) => { const R = area(m), gap = m.small ? 6 : 14, W = R.W - (right ? right + gap : 0), h1 = (R.H - gap) * k; return {A: {x: R.x0, y: R.y0, w: W, h: h1}, B: {x: R.x0, y: R.y0 + h1 + gap, w: W, h: R.H - h1 - gap}, C: {x: R.x0 + W + gap, y: R.y0, w: right, h: R.H}, R}; };

  /* ── 1. 읽기 ── */
  const FIND = M.finds(1000), LOT = Array.from({length: 1000}, (_, i) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); });
  const Pn = s => M.chance(s.c, s.w), count = (s, n = 1000) => { let k = 0; for (let i = 0; i < n; i++) if (abs(FIND[i] - s.c) <= s.w / 2) k++; return k; };
  const axX = (m, R) => { const l = R.x + (m.small ? 12 : 40), r = R.x + R.w - (m.small ? 12 : 30); return v => l + (r - l) * v; };
  const ruler = (g, m, X, y, px) => { for (let i = 0; i <= 10; i++) { pen.line(g, [[X(i / 10), y], [X(i / 10), y + (i % 5 ? 4 : 7)]], '#98a3af', 1.4); if (i % 5 === 0 || (!m.small && i % 2 === 0)) say(g, i ? `${trim(i / 10, 1)}${i === 10 ? ' nm' : ''}` : '0', X(i / 10) - (i === 10 ? (m.small ? 10 : 0) : 0), y + (m.small ? 14 : 19), px); } };
  /* ψ 그래프 */
  const psiPlot = (g, m, R, o = {}) => {
    const {small} = m, X = axX(m, R), y0 = R.y + R.h * (o.y0 || .42), k = R.h * (o.k || .235), Y = v => y0 - v * k, px = small ? 13 : 15;
    card(g, R.x, R.y, R.w, R.h);
    pen.area(g, [[X(0), y0], ...Array.from({length: 161}, (_, i) => [X(i / 160), Y(M.psi(i / 160))]), [X(1), y0]], 'rgba(160,58,148,.13)');
    pen.line(g, [[X(0), y0], [X(1), y0]], '#8b97a2', small ? 1.5 : 2); trace(g, M.psi, 0, 1, X, Y, PSI, small ? 2.6 : 4.4);
    say(g, o.t || '파동 함수 ψ', R.x + (small ? 8 : 16), R.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: PSI, w: 600});
    if (!o.bare) say(g, '0', X(0) - (small ? 5 : 12), y0, px, {al: 'right'});
    return {X, Y, y0};
  };
  /* 확률 밀도 그래프 */
  const rhoPlot = (g, m, R, o = {}) => {
    const {small, s} = m, X = axX(m, R), yb = R.y + R.h - (small ? 21 : 34), k = (yb - R.y - (o.top || (small ? 24 : 44))) / 4.15, Y = v => yb - v * k, px = small ? 13 : 14;
    card(g, R.x, R.y, R.w, R.h);
    if (!o.empty) pen.area(g, [[X(0), yb], ...Array.from({length: 161}, (_, i) => [X(i / 160), Y(M.rho(i / 160))]), [X(1), yb]], o.fill || 'rgba(217,100,12,.15)');
    if (o.dots) { const n = o.dots, r = small ? 1.5 : 2.3, al = o.al ?? 1; g.save(); g.globalAlpha = al; for (let i = 0; i < n; i++) { const x = FIND[i], on = o.zone && abs(x - s.c) <= s.w / 2; pen.dot(g, X(x), Y(M.rho(x) * (.02 + .95 * LOT[i])), r, on ? ZONE : o.zone ? 'rgba(130,140,152,.62)' : 'rgba(217,100,12,.72)'); } g.restore(); if (!still && n < 170 && al === 1) { const x = FIND[n - 1]; g.beginPath(); g.arc(X(x), Y(M.rho(x) * (.02 + .95 * LOT[n - 1])), small ? 5 : 8, 0, TAU); g.lineWidth = small ? 1.6 : 2.4; g.strokeStyle = o.zone && abs(x - s.c) <= s.w / 2 ? ZONE : o.zone ? '#6d7884' : RHOT; g.stroke(); } }
    if (o.zone) {
      const a = clamp(s.c - s.w / 2, 0, 1), b = clamp(s.c + s.w / 2, 0, 1), P = Array.from({length: 61}, (_, i) => { const x = mix(a, b, i / 60); return [X(x), Y(M.rho(x))]; });
      if (!o.dots) pen.area(g, [[X(a), yb], ...P, [X(b), yb]], 'rgba(35,96,196,.5)');
      if (o.slice) {
        /* 폭이 저절로 바뀌는 동안에는 0.02 nm 조각의 자리를 붙박아 두고 옆으로 늘린다 */
        const n = max(1, round((b - a) / .02)), xs = o.auto ? Array.from({length: 61}, (_, i) => s.c + (i - 30) * .02).filter(x => x > a + .003 && x < b - .003) : Array.from({length: n - 1}, (_, i) => mix(a, b, (i + 1) / n));
        for (const x of xs) pen.line(g, [[X(x), yb], [X(x), Y(M.rho(x))]], 'rgba(255,255,255,.75)', 1.4);
      }
      for (const x of [a, b]) pen.line(g, [[X(x), yb], [X(x), R.y + (small ? 18 : 30)]], ZONE, small ? 1.6 : 2.4);
    }
    pen.line(g, [[X(0), yb], [X(1), yb]], '#8b97a2', small ? 1.5 : 2); if (!o.empty || o.line) trace(g, M.rho, 0, 1, X, Y, o.c || RHO, small ? 2.4 : 4);
    if (o.t !== 0) say(g, o.t || (small ? '확률 밀도 ψ²' : '확률 밀도 ψ² (1/nm)'), R.x + (small ? 8 : 16), R.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: RHOT, w: 600});
    if (o.grid && !small) for (const v of [1, 2, 3, 4]) { pen.line(g, [[X(0), Y(v)], [X(1), Y(v)]], 'rgba(120,130,150,.16)', 1.2); say(g, `${v}`, X(0) - 10, Y(v), px, {al: 'right'}); }
    ruler(g, m, X, yb, small ? 13 : 14);
    return {X, Y, yb, k};
  };
  const guess = (g, w, h, m, show) => {
    room(g, w, h, m); const {small} = m, S = split(m, show ? .52 : .999), R = show ? S.A : {...S.A, h: S.R.H}, P = psiPlot(g, m, R, {y0: show ? .42 : .4, k: show ? .225 : .24}), px = small ? 14 : 18;
    /* 예상: 세 자리를 똑같은 시간씩 차례로 짚는다 */
    if (!show && !still) {
      const z = m.t % 6.6, i = floor(z / 2.2), q = z - i * 2.2, x = [M.LOW, M.NODE, M.PEAK][i], X = P.X(x), Y = P.Y(M.psi(x));
      g.save(); g.globalAlpha = clamp(min(q / .35, (2.2 - q) / .35), 0, 1);
      pen.line(g, [[X, R.y + (small ? 24 : 40)], [X, R.y + R.h - (small ? 8 : 16)]], 'rgba(90,100,115,.5)', 1.5, [4, 4]);
      if (abs(Y - P.y0) > 9) pen.arrow(g, X, P.y0, X, mix(P.y0, Y, .3 + .7 * ease(clamp(q / .8, 0, 1))), PSI, small ? 4 : 7);
      g.beginPath(); g.arc(X, Y, (small ? 9 : 14) + 2 * sin(q * 3), 0, TAU); g.lineWidth = small ? 2 : 3; g.strokeStyle = PSI; g.stroke(); g.restore();
    }
    [['가', M.LOW], ['나', M.NODE], ['다', M.PEAK]].forEach(([t, x], i) => { const y = P.Y(M.psi(x)), d = i === 2 ? 1 : -1; pen.dot(g, P.X(x), y, small ? 5 : 8, [GREY, GREY, GREY][i]); pen.dot(g, P.X(x), y, small ? 2.6 : 4.4, '#fff'); pen.chip(g, t, P.X(x) + (small ? 19 : 34), y + d * (i === 1 ? (small ? 12 : 18) : show ? (small ? 3 : 4) : small ? 12 : 20), px, {c: C.ink, W: w}); });
    if (show) { const {n, al} = tally(m.t), Q = rhoPlot(g, m, S.B, {empty: 1, dots: n, al, t: small ? `${n.toLocaleString('en-US')}번 찾은 자리` : `똑같이 준비한 전자를 ${n.toLocaleString('en-US')}번 찾은 자리`, top: small ? 20 : 36}); for (const x of [M.LOW, M.NODE, M.PEAK]) pen.line(g, [[P.X(x), P.Y(M.psi(x))], [P.X(x), Q.yb]], 'rgba(90,100,115,.5)', 1.4, [4, 4]); } else ruler(g, m, P.X, P.y0, small ? 13 : 14);
  };
  const square = (g, w, h, m) => {
    room(g, w, h, m); const {small, s, fs} = m, S = split(m, .5), P = psiPlot(g, m, S.A, {y0: .4, k: .24}), Q = rhoPlot(g, m, S.B, {grid: 1}), x = s.c, v = M.psi(x), r = v * v, z = small ? 4 : 7;
    pen.line(g, [[P.X(x), S.A.y + (small ? 22 : 38)], [P.X(x), Q.yb]], 'rgba(90,100,115,.45)', 1.4, [4, 4]);
    if (abs(P.Y(v) - P.y0) > 4) pen.arrow(g, P.X(x), P.y0, P.X(x), P.Y(v), PSI, z); pen.dot(g, P.X(x), P.Y(v), small ? 3.6 : 5.5, PSI); if (Q.yb - Q.Y(r) > 4) pen.arrow(g, Q.X(x), Q.yb, Q.X(x), Q.Y(r), RHO, z); pen.dot(g, Q.X(x), Q.Y(r), small ? 3.6 : 5.5, RHO);
    const L = x > .72, al = L ? 'right' : 'left', d = (L ? -1 : 1) * (small ? 9 : 18);
    g.save(); if (m.mem.c != null) g.globalAlpha = clamp((abs(v) - .15) / .3, 0, 1);
    pen.chip(g, `ψ = ${num(v, 1)}`, P.X(x) + d, P.y0 + (v < 0 ? 1 : -1) * (small ? 11 : 20), fs, {al, c: PSI, W: w}); pen.chip(g, `ψ² = ${num(r, 1)}`, Q.X(x) + d, Q.yb - (small ? 13 : 24), fs, {al, c: RHOT, W: w}); g.restore();
  };
  /* 넓이를 조각으로 더해 눈금 유리통에 담기 */
  const pour = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, cw = small ? 88 : 190, S = split(m, .999, cw), R = {...S.A, h: S.R.H}, Q = rhoPlot(g, m, R, {empty: 1, line: 1, grid: 1}), {X, Y, yb} = Q, N = 40, T = 8, u = still ? 1 : clamp((m.t % T - .4) / 5, 0, 1), on = u * N; let sum = 0;
    for (let i = 0; i < N; i++) { const a = i / N, p = M.add(M.rho, a, a + 1 / N, 8), k = clamp(on - i, 0, 1); sum += p * k; if (k) { const y = Y(p * N); pen.box(g, X(a) + (small ? .4 : 1), y, X(1 / N) - X(0) - (small ? .8 : 2), yb - y, small ? 1 : 2, `rgba(217,100,12,${.3 + .45 * k})`); } }
    trace(g, M.rho, 0, 1, X, Y, RHO, small ? 2.2 : 3.6);
    const C2 = S.C; card(g, C2.x, C2.y, C2.w, C2.h);
    const gw = small ? 34 : 74, gx = C2.x + C2.w / 2 - gw / 2 - (small ? 9 : 16), top = C2.y + (small ? 42 : 76), bot = C2.y + C2.h - (small ? 16 : 34), H = bot - top, y = bot - H * .9 * sum;
    pen.box(g, gx - (small ? 5 : 10), bot, gw + (small ? 10 : 20), small ? 4 : 8, 3, '#a9bccd'); pen.box(g, gx, top, gw, H, small ? 4 : 8, 'rgba(205,224,240,.4)');
    if (sum > .01) { const s = g.createLinearGradient(gx, 0, gx + gw, 0); s.addColorStop(0, '#e98a3c'); s.addColorStop(.4, '#f4a765'); s.addColorStop(1, '#d9640c'); g.save(); g.beginPath(); g.roundRect(gx, top, gw, H, small ? 4 : 8); g.clip(); g.fillStyle = s; g.fillRect(gx, y, gw, bot - y); g.fillStyle = 'rgba(255,236,214,.8)'; g.fillRect(gx, y, gw, small ? 2 : 4); g.restore(); }
    pen.line(g, [[gx, top - 4], [gx, bot], [gx + gw, bot], [gx + gw, top - 4]], '#8fa6ba', small ? 1.8 : 3); pen.box(g, gx + gw * .14, top + 6, gw * .1, H - 14, 3, 'rgba(255,255,255,.6)');
    for (const [v, t] of [[1, '1'], [.5, '0.5']]) { const Y1 = bot - H * .9 * v; pen.line(g, [[gx + gw * .6, Y1], [gx + gw, Y1]], '#5f7487', small ? 1.6 : 2.4); say(g, t, gx + gw + (small ? 6 : 12), Y1, small ? 13 : 17, {al: 'left', w: 600, c: C.ink}); }
    say(g, small ? '더한 넓이' : '조각을 더한 넓이', C2.x + C2.w / 2, C2.y + (small ? 12 : 24), small ? 13 : 15, {w: 600, c: C.ink}); pen.text(g, sum > .995 ? '1' : num(sum, 2), C2.x + C2.w / 2, C2.y + (small ? 29 : 52), small ? 17 : 25, {halo: 0, w: 600, c: RHOT});
  };
  const zone = (g, w, h, m) => {
    room(g, w, h, m); const {small, s, ui, fs} = m, R = area(m), shots = ui.shots || ui.half && !still, {n, al} = shots ? tally(clock(m)) : {n: 0, al: 1}, Q = rhoPlot(g, m, {x: R.x0, y: R.y0, w: R.W, h: R.H}, {zone: 1, slice: !shots, auto: m.mem.w != null, grid: 1, dots: n, al});
    const y = R.y0 + (small ? 29 : 46), a = Q.X(max(0, s.c - s.w / 2)), b = Q.X(min(1, s.c + s.w / 2));
    if (shots) { pen.chip(g, small ? `${n.toLocaleString('en-US')}번 가운데 ${count(s, n)}번` : `${n.toLocaleString('en-US')}번 찾아서 이 구간에서 ${count(s, n)}번`, R.x0 + (small ? 6 : 64), y + (small ? 0 : 8), fs, {al: 'left', c: ZONE, W: w}); if (!small) say(g, '점 하나가 한 번 찾은 자리예요', R.x0 + 68, y + 38, 14, {al: 'left'}); }
    else if (ui.pct !== 0) {
      const big = b - a > (small ? 60 : 90) && M.rho(s.c) > 1.4, t = `${num(Pn(s) * 100)}%`, px = small ? 15 : 21, hw = (pen.wide(g, t, px, 600) + px * 1.1) / 2, q = m.mem;
      let cx = big ? (a + b) / 2 : s.c > .5 ? a - (small ? 6 : 12) - hw : b + (small ? 6 : 12) + hw, cy = big ? Q.Y(M.rho(s.c) * .45) : Q.yb - (small ? 26 : 52);
      /* 숫자가 자리를 옮길 때 건너뛰지 않고 미끄러지게 한다 */
      if (!still) { const e = m.t - (q.pt ?? -9), k = e < 0 || e > .3 || q.pw !== w ? 1 : 1 - exp(-e * 8); q.px = k === 1 ? cx : mix(q.px, cx, k); q.py = k === 1 ? cy : mix(q.py, cy, k); q.pt = m.t; q.pw = w; cx = q.px; cy = q.py; }
      pen.chip(g, t, cx, cy, px, {c: ZONE, W: w});
    }
    if (ui.goal && !shots) pen.chip(g, `목표 ${ui.goal}%`, R.x0 + (small ? 6 : 64), y + (small ? 0 : 8), small ? 14 : 18, {al: 'left', c: CNT, W: w});
    for (const k of read.knobs(m)) pen.knob(g, k.x, k.y, ZONE, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
  };
  /* 확률 밀도 모양으로 오린 나무판을 받침 하나에 올리기 */
  const plank = (g, w, h, m) => {
    room(g, w, h, m, '#f3f0ea', '#fdfcfa'); const {small, fs} = m, R = area(m), T = 6.5, u = still ? 1 : clamp((m.t % T - .3) / 3, 0, 1), f = mix(.4, M.MEAN, ease(u)), W = R.W * (small ? .86 : .8), l = R.x0 + (R.W - W) / 2, by = R.y0 + R.H * (small ? .66 : .67), k = R.H * (small ? .49 : .5) / 4.15, tilt = clamp((M.MEAN - f) * 1.15, -.16, .16), X = v => l + W * v, fx = X(f);
    card(g, R.x0, R.y0, R.W, R.H, 'rgba(255,255,255,.75)');
    const gy = R.y1 - (small ? 12 : 26); pen.box(g, R.x0 + (small ? 10 : 30), gy, R.W - (small ? 20 : 60), small ? 5 : 9, 3, '#c9b48d');
    const s = g.createLinearGradient(0, by, 0, gy); s.addColorStop(0, '#5f7487'); s.addColorStop(1, '#3f5162'); pen.area(g, [[fx, by + (small ? 4 : 7)], [fx + (small ? 17 : 36), gy], [fx - (small ? 17 : 36), gy]], s);
    g.save(); g.translate(fx, by); g.rotate(tilt); g.translate(-fx, -by);
    const top = Array.from({length: 121}, (_, i) => [X(i / 120), by - M.rho(i / 120) * k]), wd = g.createLinearGradient(0, by - 4.1 * k, 0, by); wd.addColorStop(0, '#efcf96'); wd.addColorStop(1, '#d9ae66');
    g.beginPath(); g.moveTo(X(0), by); for (const p of top) g.lineTo(p[0], p[1]); g.lineTo(X(1), by); g.closePath(); g.save(); g.shadowColor = 'rgba(80,50,10,.3)'; g.shadowBlur = 7; g.shadowOffsetY = 3; g.fillStyle = wd; g.fill(); g.restore();
    g.save(); g.clip(); for (let i = 0; i < 9; i++) { const y = by - k * (.25 + i * .5); pen.line(g, Array.from({length: 41}, (_, j) => [X(j / 40), y + sin(j * .5 + i * 1.7) * k * .07]), 'rgba(150,100,40,.28)', small ? 1 : 1.7); } g.restore();
    pen.line(g, [...top], '#a4732c', small ? 1.8 : 3); pen.box(g, X(0), by, W, small ? 4 : 7, 2, '#a4732c');
    const zx = X(M.PEAK), zy = by - 4.09 * k; pen.line(g, [[zx, zy], [zx, by]], 'rgba(217,100,12,.75)', small ? 1.6 : 2.4, [5, 4]);
    g.restore();
    if (tilt < .02) { pen.chip(g, small ? '자주 나오는 곳 0.63' : `가장 자주 나오는 곳 ${num(M.PEAK, 2)} nm`, zx + (small ? 6 : 12), zy + (small ? 2 : 6), fs, {al: 'left', c: RHOT, W: w}); pen.chip(g, small ? `평균 ${num(M.MEAN, 2)}` : `평균 위치 ${num(M.MEAN, 2)} nm`, fx - (small ? 22 : 44), (by + gy) / 2 + (small ? 4 : 6), fs, {al: 'right', c: '#3f5162', W: w}); }
  };
  /* 문제: 고르게 퍼진 전자의 확률 밀도 */
  const flat = (g, w, h, m, show) => {
    room(g, w, h, m); const {small} = m, R = area(m), l = R.x0 + (small ? 40 : 90), r = R.x1 - (small ? 20 : 60), X = v => l + (r - l) * v, yb = R.y1 - (small ? 26 : 50), k = (yb - R.y0 - (small ? 36 : 70)) / 2.2, wv = show && !still ? key(clock(m), [[0, .5], [.9, .5], [2.4, 1], [3.5, 1], [5.2, .5], [9, .5]]) : .5, a = .5 - wv / 2, b = .5 + wv / 2, y = yb - k / wv;   // 답: 넓이 1 을 지키며 폭을 바꿔 본다
    card(g, R.x0, R.y0, R.W, R.H); pen.box(g, X(a), y, X(b) - X(a), yb - y, 0, show ? 'rgba(217,100,12,.3)' : 'rgba(217,100,12,.16)'); pen.line(g, [[X(0), yb], [X(a), yb], [X(a), y], [X(b), y], [X(b), yb], [X(1), yb]], RHO, small ? 2.6 : 4.4);
    if (show) for (const v of [1, 2]) { pen.line(g, [[l - 5, yb - v * k], [X(b), yb - v * k]], 'rgba(120,130,150,.35)', 1.3, [4, 4]); say(g, `${v}`, l - (small ? 9 : 16), yb - v * k, small ? 13 : 16, {al: 'right', w: 600}); }
    pen.line(g, [[l, R.y0 + (small ? 26 : 46)], [l, yb], [r, yb]], '#8b97a2', 2); say(g, small ? '확률 밀도' : '확률 밀도 (1/nm)', R.x0 + (small ? 8 : 18), R.y0 + (small ? 13 : 24), small ? 13 : 16, {al: 'left', c: RHOT, w: 600});
    const ys = yb + (small ? 12 : 22); pen.span(g, X(a), ys, X(b), ys, ZONE, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `${trim(wv, 2)} nm`, X(.5), ys, small ? 13 : 17, {c: ZONE, W: w});
    pen.text(g, show ? (wv < .5005 ? '2 × 0.5 = 1' : wv > .9995 ? '1 × 1 = 1' : '넓이 1') : '높이는?', X(.5), (y + yb) / 2, small ? 20 : 34, {w: 600, c: RHOT, halo: 0});
  };
  /* 문제: 파동 함수는 전자가 오르내리는 길이 아니다 */
  const rail = (g, w, h, m, show) => {
    room(g, w, h, m, '#e6f0f8', '#fbfcfd'); const {small} = m, S = split(m, .6), A = S.A, B = S.B, X = axX(m, A), y0 = A.y + A.h * .45, k = A.h * .2, Y = v => y0 - v * k, t = still ? .63 : .5 + .32 * sin(m.t * 1.1);
    card(g, A.x, A.y, A.w, A.h); pen.line(g, [[X(0), y0], [X(1), y0]], '#b9c3cd', 1.6, [5, 5]);
    for (let i = 0; i <= 24; i++) { const x = i / 24, y = Y(M.psi(x)); pen.line(g, [[X(x), y], [X(x), A.y + A.h - (small ? 5 : 10)]], 'rgba(130,120,140,.22)', small ? 2 : 3.4); }
    trace(g, M.psi, 0, 1, X, Y, PSI, small ? 3 : 5.5); const sl = atan2(Y(M.psi(t + .004)) - Y(M.psi(t - .004)), X(t + .004) - X(t - .004)), z = small ? .62 : 1.15; g.save(); g.globalAlpha = show ? .3 : 1; g.translate(X(t), Y(M.psi(t))); g.rotate(sl); g.scale(z, z); pen.box(g, -23, -18, 46, 13, 4, '#d2453a'); pen.dot(g, -12, -4, 4.4, '#3a4550'); pen.dot(g, 12, -4, 4.4, '#3a4550'); elec(g, 0, -25, 10); g.restore();
    say(g, '파동 함수 ψ', A.x + (small ? 8 : 16), A.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: PSI, w: 600}); if (show) { const x = X(.8), y = A.y + A.h * .25, r = small ? 9 : 17; for (const q of [-1, 1]) pen.line(g, [[x - r, y - q * r], [x + r, y + q * r]], '#c8372d', small ? 4 : 7); }
    card(g, B.x, B.y, B.w, B.h); const yy = B.y + B.h * .56, hh = small ? 11 : 22; say(g, show ? '전자가 있는 곳은 옆으로 뻗은 줄 위의 자리예요' : '진짜 전자는 어디에 있을까요?', B.x + (small ? 8 : 16), B.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: C.ink, w: 600});
    pen.box(g, X(0), yy - hh, X(1) - X(0), hh * 2, hh, '#eef1f5'); if (show) for (let i = 0; i < 100; i++) { g.fillStyle = `rgba(35,96,196,${min(1, M.rho((i + .5) / 100) / 4.3)})`; g.fillRect(X(i / 100), yy - hh + 2, X(.01) - X(0) + .6, hh * 2 - 4); }
    if (show && !still) {
      /* 전자를 한 번씩 찾은 자리가 줄 위에 하나씩 찍힌다 */
      const z = clock(m) % 9, n = min(48, floor(z * 7)), r = small ? 2.2 : 3.8;
      g.save(); g.globalAlpha = clamp((9 - z) / .5, 0, 1);
      for (let i = 0; i < n; i++) { const x = X(FIND[i]), y = yy + (LOT[i] - .5) * (hh * 2 - 8 - r * 2); pen.dot(g, x, y, r + (small ? 1 : 1.6), '#fff'); pen.dot(g, x, y, r, RHO); if (i === n - 1 && z < 7.2) { g.beginPath(); g.arc(x, y, r + (small ? 3.4 : 6), 0, TAU); g.lineWidth = small ? 1.4 : 2.2; g.strokeStyle = RHOT; g.stroke(); } }
      g.restore();
    }
    if (!show) pen.text(g, '?', X(.5), yy, small ? 20 : 34, {halo: 0, w: 700, c: RHOT});
    ruler(g, m, X, yy + hh + 2, small ? 13 : 14);
  };

  /* 장면에만 쓰는, 저절로 바뀌는 자리와 폭. 손잡이나 막대를 만진 뒤에는 null 이라 지금 값을 따른다 */
  const drift = m => {
    const {s, b, ui, mem} = m, t = clock(m);
    if (still || mem.own || m.hold || m.task) return null;
    if (ui.square) return {c: key(t, [[0, M.LOW], [1.1, M.LOW], [3.4, s.c], [7.4, s.c], [8.8, M.LOW]]), w: s.w};
    if (ui.thin) return {c: s.c, w: key(t, [[0, .02], [.8, .02], [3.6, s.w], [7.4, s.w], [8.8, .02]])};
    if (ui.k) { const k = key(t, [[0, 0], [.8, 0], [3.6, 1], [7.6, 1], [9, 0]]); return {c: mix(b.c, s.c, k), w: mix(b.w, s.w, k)}; }
    return null;
  };
  /* 저절로 바뀌는 값을 넣어서 본 m */
  const lens = m => { const q = m.mem; if (q.c == null) return m; const o = Object.create(m); o.s = {...m.s, c: q.c, w: q.w}; return o; };
  const read = {
    k: '읽기', nick: '파동 함수 읽기', s: {c: .64, w: .12}, b: {c: .64, w: .12}, act: 'c', cols: '1.05fr 1.1fr 1.15fr 1fr',
    n: {
      c: {i: 1, at: [0, 0], n: '찾아볼 자리', u: 'nm', d: 2, fmt: v => num(v, 2), min: .06, max: .94, step: .01, x0: 0, c: ZONE, tag: () => ''},
      w: {i: 1, at: [0, 1], n: '구간의 폭', u: 'nm', d: 2, fmt: v => trim(v, 2), min: .02, max: .6, step: .02, x0: 0, c: WOOD, tag: () => ''},
      R: {at: [1, 0], n: '확률 밀도 ψ²', u: '/nm', d: 1, c: RHO, t: RHOT, f: s => M.rho(s.c), tag: () => '', hi: () => 4.4, e: s => `${tint(PSI, '(' + num(M.psi(s.c), 1) + ')')}²`},
      P: {at: [2, .5], n: '이 구간에 있을 확률', u: '%', c: ZONE, f: s => Pn(s) * 100, tag: () => '', hi: () => 104, e: s => (s.w <= .13 ? `약 ${tint(RHOT, num(M.rho(s.c), 1))} × ${tint(WOOD, trim(s.w, 2))}` : '얇은 조각의 넓이를 모두 더해요')},
      N: {at: [3, .5], n: '1,000번 찾으면', u: '번쯤', c: CNT, f: s => Pn(s) * 1000, tag: () => '', hi: () => 1040, e: s => `1,000 × ${tint(ZONE, num(Pn(s) * 100, 1) + '%')}`},
    },
    l: [['c', 'R', '그 자리의 ψ를 제곱'], ['R', 'P'], ['w', 'P', '넓을수록 커져요'], ['P', 'N', '많이 찾을수록']],
    steps: [
      {
        k: '예상', h: '전자가 가장 자주<br>발견되는 곳은 어디일까요?', p: '좁은 곳에 갇힌 전자 하나의 파동 함수예요. 가는 0보다 높이 솟았고, 나는 0이고, 다는 0보다 깊이 내려가 있어요.',
        s: {c: .64, w: .12}, show: [], lit: [], fix: 1, ui: {guess: 1}, ask: ['높이 솟은 가', '딱 0인 나', '깊이 꺼진 다'],
        a: {h: '깊이 꺼진 다에서<br>가장 자주 발견돼요', show: [], ui: {guess: 2}, p: ['높을수록 많을 것 같지요. 그런데 0에서 더 멀리 떨어진 쪽은 아래로 꺼진 다예요.', '0인 곳에서는 거의 발견되지 않아요. 0에서 멀리 떨어질수록 자주 나와요.', '맞아요. 위로든 아래로든 0에서 멀리 떨어질수록 자주 나와요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '제곱', h: '파동 함수를 제곱하면<br>찾을 확률을 알 수 있어요', p: '−2.0을 제곱하면 4.0, 1.1을 제곱하면 1.2예요. 제곱하면 부호가 사라져 모두 위로 솟아요. 이 값을 <b>확률 밀도</b>라고 해요. 자리 막대를 옮겨 보세요.',
        s: {c: .63, w: .12}, show: ['R'], lit: ['c', 'R'], fix: ['w'], ui: {square: 1},
      },
      {
        k: '넓이 1', h: '얇은 조각을 모두 더하면<br>넓이가 꼭 1이에요', p: '전자는 어딘가에 꼭 하나 있으니 모두 더한 확률은 100%예요. 그래서 파동 함수의 높이는 제곱한 넓이가 1이 되게 정해요. 이 일을 <b>규격화</b>라고 해요.',
        s: {c: .64, w: .12}, show: ['R'], lit: [], fix: 1, ui: {pour: 1},
      },
      {
        k: '구간', h: '한 구간의 넓이가<br>그곳에 있을 확률이에요', p: '높이 약 4.0에 폭 0.12 nm를 곱하면 약 0.48이에요. 꼭대기가 둥글어서 얇은 조각을 모두 더하면 44%예요. 구간을 끌어 보세요. 폭이 0에 가까워지면 확률도 0에 가까워져요.',
        s: {c: .64, w: .12}, show: ['R', 'P'], lit: ['c', 'w', 'R', 'P'], ui: {k: 1, thin: 1},
      },
      {
        k: '1,000번', h: '똑같이 준비한 전자를<br>1,000번 찾아봐요', p: '한 번 찾을 때는 어디서 나올지 몰라요. 그래도 1,000번이면 44%인 440번쯤 이 구간에서 나와요. 실제 횟수는 조금씩 어긋나요.',
        s: {c: .64, w: .12}, fix: 1, ui: {shots: 1},
      },
      {
        k: '평균 위치', h: '평균 위치는<br>그래프의 균형점이에요', p: '확률 밀도 모양으로 오린 나무판을 받침 하나에 올렸어요. 균형이 잡히는 0.58 nm가 평균 위치예요. 왼쪽에도 전자가 나오니 가장 자주 나오는 곳보다 왼쪽이에요.',
        s: {c: .64, w: .12}, show: [], lit: [], fix: 1, ui: {plank: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `이 구간에서 찾을 확률은<br>${num(Pn(s) * 100)}%예요`, p: '가운데 손잡이로 자리를, 오른쪽 손잡이로 폭을 바꿔 보세요. 0을 지나는 곳에서는 폭을 넓혀도 확률이 작아요. <b>확률 = ψ² 아래의 넓이</b>',
        s: {c: .33, w: .2}, b: {c: .64, w: .12}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자를 찾을 확률이<br>50%인 구간을 만드세요', p: '파란 구간의 자리와 폭을 끌어서 바꾸고 확인을 누르세요. 48%에서 52% 사이면 맞아요.',
            s: {c: .4, w: .14}, b: {c: .4, w: .14}, show: ['R'], ui: {k: 1, pct: 0, goal: 50}, btn: '확인', after: {pct: 1, half: 1}, then: m => { m.mem.t0 = m.t; },
            ok: ({s}) => abs(Pn(s) - .5) <= .0205, yes: ({s}) => `맞았어요.<br>${num(Pn(s) * 100)}%예요`, yp: ({s}) => (s.w <= .17 ? '확률 밀도가 높은 곳을 골라서 좁은 구간으로도 절반을 담았어요. 1,000번 찾으면 500번쯤 이곳에서 나와요.' : '넓이가 절반이면 돼요. 확률 밀도가 가장 높은 0.63 nm 근처로 옮기면 폭 0.14 nm로도 절반을 담을 수 있어요.'),
            no: ({s}) => (Pn(s) < .5 ? `넓이가 ${num(Pn(s) * 100)}%예요. 더 높은 곳으로 옮기거나 폭을 넓혀 보세요.` : `넓이가 ${num(Pn(s) * 100)}%예요. 폭을 조금 줄여 보세요.`),
          },
          {
            h: '폭 0.5 nm에 고르게 퍼진<br>전자의 확률 밀도는?', p: '이 전자는 0.5 nm 폭의 구간에서만 발견되고, 그 안에서는 어디서나 똑같이 자주 나와요. 바깥에서는 나오지 않아요.',
            s: {c: .64, w: .12}, b: {c: .64, w: .12}, show: [], lit: [], keep: 1, fix: 1, ui: {flat: 1}, after: {flat: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['0.5 /nm', '1 /nm', '2 /nm'], ok: 2,
            yes: '맞았어요. 2 /nm예요', yp: '넓이가 1이 되어야 하니 높이 × 0.5 nm = 1이에요. 높이는 1 ÷ 0.5 = 2 /nm예요. 좁은 곳에 모일수록 확률 밀도가 높아져요. 1보다 커도 괜찮아요.',
            why: ['넓이가 0.5 × 0.5 = 0.25밖에 안 돼요. 전자는 어딘가에 꼭 있어야 해요.', '높이가 1이면 넓이는 1 × 0.5 = 0.5예요. 절반은 어디로 갔을까요?', ''],
          },
          {
            h: '파동 함수가 아래로 꺼진 곳의<br>전자는 더 낮은 데 있을까요?', p: '전자가 그래프를 따라 오르락내리락 달린다고 생각한 그림이에요. 이 그림은 맞을까요?',
            s: {c: .64, w: .12}, b: {c: .64, w: .12}, show: [], lit: [], keep: 1, fix: 1, ui: {rail: 1}, after: {rail: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['더 낮은 데 있다', '높낮이와 상관없다', '에너지가 더 작다'], ok: 1,
            yes: '맞았어요.<br>높낮이와 상관없어요', yp: '파동 함수의 세로축은 전자가 있는 높이가 아니에요. 전자는 옆으로 뻗은 줄 위 어딘가에서 발견되고, 그래프는 어디서 자주 나오는지만 알려 줘요.',
            why: ['세로축을 높이로 읽은 답이에요. 세로축은 무엇을 제곱해서 쓰는 값이었나요?', '', '에너지는 자리마다 다르지 않아요. 이 전자의 파동 함수 하나에 정해진 값이에요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0, c: null, w: null, pt: -9}); },
    touch(m) { m.mem.own = 1; },
    /* 저절로 움직이던 구간을 잡으면 그 모습에서 이어서 끈다 */
    grab(m) { const q = m.mem, s = lens(m).s, c = clamp(round(s.c * 100) / 100, .06, .94), w = clamp(round(s.w * 50) / 50, .02, .6); q.own = 1; q.c = q.w = null; if (c !== m.s.c || w !== m.s.w) m.set({c, w}); },
    tick(m, e) {
      const q = m.mem, v = drift(m), k = 1 - exp(-e * 9);
      if (v) { q.c = q.c == null || abs(v.c - q.c) < .001 ? v.c : mix(q.c, v.c, k); q.w = q.w == null || abs(v.w - q.w) < .001 ? v.w : mix(q.w, v.w, k); }
      else if (q.c != null) { q.c = mix(q.c, m.s.c, k); q.w = mix(q.w, m.s.w, k); if (abs(q.c - m.s.c) < .002 && abs(q.w - m.s.w) < .002) { q.c = q.w = null; m.dirty = true; } }
    },
    knobs(m0) {
      const m = lens(m0);
      if (!m.ui.k) return [];
      const R = area(m), X = axX(m, {x: R.x0, w: R.W}), y = R.y0 + (m.small ? 29 : 46) - (m.small ? 11 : 16);
      return [{id: 'w', x: X(min(1, m.s.c + m.s.w / 2)), y: y + (m.small ? 40 : 80), r: 26}, {id: 'c', x: X(m.s.c), y: R.y1 - (m.small ? 21 : 34), r: 30}];
    },
    pull(m, id, x) { const R = area(m), X = axX(m, {x: R.x0, w: R.W}), v = (x - X(0)) / (X(1) - X(0)); if (id === 'c') m.set({c: clamp(round(v * 100) / 100, .06, .94)}, 'c'); else m.set({w: clamp(round((v - m.s.c) * 2 * 50) / 50, .02, .6)}, 'w'); },
    draw(g, w, h, m0) {
      const m = lens(m0), {ui} = m;
      if (ui.guess) return guess(g, w, h, m, ui.guess > 1);
      if (ui.square) return square(g, w, h, m);
      if (ui.pour) return pour(g, w, h, m);
      if (ui.plank) return plank(g, w, h, m);
      if (ui.flat) return flat(g, w, h, m, ui.flat > 1);
      if (ui.rail) return rail(g, w, h, m, ui.rail > 1);
      zone(g, w, h, m);
    },
  };

  /* ── 2. 풀기 ── */
  const NEAR = .025, bank = new Map(), kept = (k, f) => { if (!bank.has(k)) { if (bank.size > 900) bank.clear(); bank.set(k, f()); } return bank.get(k); };
  const LV = U => kept('L' + U.toFixed(3), () => M.levels(U)), hit = s => LV(s.U).find(e => abs(e - s.E) <= NEAR), Es = s => hit(s) ?? min(s.E, s.U - .02);
  const curve = (E, U) => kept(`${E.toFixed(4)},${U.toFixed(3)}`, () => { const P = M.shoot(E, U, .01), k = 1 / M.crest(P); return P.map(p => [p[0], p[1] * k]); });
  const tail = s => { const P = curve(Es(s), s.U); return P[P.length - 1][1]; };
  const humps = P => { let n = 1; for (let i = 1; i < P.length; i++) if (P[i][0] <= 1 && P[i][1] * P[i - 1][1] < 0) n++; return n; };
  const wx = (m, R) => { const l = R.x + (m.small ? 5 : 16), r = R.x + R.w - (m.small ? 5 : 16); return v => l + (r - l) * (v + .4) / 1.8; };
  /* 에너지 그림: 벽 두 개와 에너지 선 */
  const pit = (g, m, R, U, o = {}) => {
    const {small, w} = m, X = o.X || wx(m, R), base = R.y + R.h - (small ? 9 : 18), top = R.y + (small ? 8 : 18), Y = e => max(R.y - 6, base - (base - top) * e / (o.max || 5.1)), px = small ? 13 : 15;
    card(g, R.x, R.y, R.w, R.h);
    g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip();
    for (const [a, b] of [[X(-.4) - 20, X(0)], [X(1), X(1.4) + 20]]) {
      const s = g.createLinearGradient(0, Y(U), 0, base); s.addColorStop(0, '#e9b98d'); s.addColorStop(1, '#d59a63'); pen.box(g, a, Y(U), b - a, base - Y(U), 0, s);
      g.save(); g.beginPath(); g.rect(a, Y(U), b - a, base - Y(U)); g.clip(); const q = small ? 11 : 20; for (let j = 0; Y(U) + j * q < base; j++) { const y = Y(U) + j * q; pen.line(g, [[a, y], [b, y]], 'rgba(255,244,230,.55)', 1.3); for (let x = a - (j % 2) * q; x < b; x += q * 2) pen.line(g, [[x, y], [x, y + q]], 'rgba(255,244,230,.55)', 1.3); } g.restore();
      pen.line(g, [[a, Y(U)], [b, Y(U)]], WALL, small ? 2 : 3.4);
    }
    pen.line(g, [[X(0), Y(U)], [X(0), base]], WALL, small ? 2 : 3.4); pen.line(g, [[X(1), Y(U)], [X(1), base]], WALL, small ? 2 : 3.4); pen.line(g, [[X(-.4) - 20, base], [X(1.4) + 20, base]], '#8b97a2', small ? 2 : 3);
    g.restore();
    if (o.wall !== 0) pen.chip(g, `벽 ${trim(U, 1)} eV`, X(1.2), min(Y(U) + (small ? 15 : 26), base - 12), px, {c: WALLT, W: w});
    return {X, Y, base, top};
  };
  const level = (g, m, P, e, c, wd, dash) => { pen.line(g, [[P.X(-.4), P.Y(e)], [P.X(1.4), P.Y(e)]], c, wd * .6, [5, 5]); pen.line(g, [[P.X(0), P.Y(e)], [P.X(1), P.Y(e)]], c, wd, dash); };
  /* 연필 */
  const pencil = (g, x, y, s, a = -.7) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); pen.area(g, [[0, 0], [11, -5], [11, 5]], '#f0d2a4'); pen.area(g, [[0, 0], [4.4, -2], [4.4, 2]], '#3a4048'); pen.box(g, 11, -5, 44, 10, 1, '#f2b632'); pen.box(g, 11, -1.6, 44, 3.2, 0, '#e09c1c'); pen.box(g, 55, -5, 6, 10, 1, '#b8c2cc'); pen.box(g, 61, -5, 8, 10, 3, '#e98a8a'); g.restore(); };
  /* 파동 함수 그림. list: [{P, c, wd}] */
  /* 장면에만 쓰는, 저절로 바뀌는 에너지. 만지기 전에는 손잡이가 살짝 움직이고(맞추기에서는 답이 없는 범위만), 맞는 값을 찾아 놓은 뒤에는 위아래로 조금 어긋난 모습을 보인다 */
  const lean = m => {
    const {s, ui, mem} = m, t = clock(m);
    if (still || m.hold || m.task || m.tw || !ui.grip) return null;
    if (mem.own) { const e = ui.wob && hit(s); return e && t > 1.2 ? e + key(t - 1.2, [[0, 0], [.6, 0], [1.5, .06], [2.6, .06], [4.2, -.06], [5.3, -.06], [6.2, 0], [8.8, 0]]) : null; }
    return m.t < 2 ? null : s.E + (ui.free ? 1 : .8) * key(m.t - 2, [[0, 0], [.6, 0], [2, .25], [2.7, .25], [4.5, -.15], [5.1, -.15], [6.2, 0], [8.8, 0]]);
  };
  const draw = (g, m, R, list, o = {}) => {
    const {small} = m, X = o.X || wx(m, R), y0 = R.y + R.h * .53, k = R.h * (o.k || .27), px = small ? 13 : 16;
    card(g, R.x, R.y, R.w, R.h); g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip();
    g.fillStyle = 'rgba(226,170,120,.24)'; g.fillRect(R.x, R.y, X(0) - R.x, R.h); g.fillRect(X(1), R.y, R.x + R.w - X(1), R.h); for (const v of [0, 1]) pen.line(g, [[X(v), R.y], [X(v), R.y + R.h]], 'rgba(181,102,42,.5)', small ? 1.4 : 2);
    pen.line(g, [[R.x + 4, y0], [R.x + R.w - 4, y0]], '#8b97a2', small ? 1.4 : 2);
    let tip = null; const u = o.u ?? 1;
    for (const {P, c, wd = 1, tc, k: ku = u, al = 1} of list) {
      g.globalAlpha = al; const pts = P.filter(p => p[0] <= -.4 + 1.8 * ku).map(p => [X(p[0]), y0 - k * clamp(p[1], -30, 30), p[0]]), cut = pts.findIndex(p => p[0] > X(1) + 1), z = (small ? 2.6 : 4.4) * wd;
      if (pts.length < 2) continue; pen.line(g, tc && cut > 0 ? pts.slice(0, cut) : pts, c, z); if (tc && cut > 0) pen.line(g, pts.slice(cut - 1), tc, z);
      tip = pts.find(p => p[2] > 1 && (p[1] < R.y + (small ? 12 : 24) || p[1] > R.y + R.h - (small ? 8 : 14))) || pts[pts.length - 1];
      if (o.beads) for (let i = 0; i < pts.length; i += 9) if (pts[i][1] > R.y && pts[i][1] < R.y + R.h) { pen.dot(g, pts[i][0], pts[i][1], small ? 3 : 5.4, c); pen.dot(g, pts[i][0], pts[i][1], small ? 1.5 : 2.8, '#fff'); }
    }
    g.globalAlpha = 1; g.restore();
    if (tip && o.pencil) pencil(g, tip[0], tip[1], small ? .55 : .95);
    if (o.t !== 0) say(g, o.t || '파동 함수 ψ', R.x + (small ? 8 : 16), R.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: PSI, w: 600});
    if (!small && o.zero !== 0) say(g, '0', R.x + 13, y0 - 11, 14);
    return {X, y0, k, tip};
  };
  /* 바꾸는 에너지 하나로 이어 그린 모습 */
  const shootView = (g, w, h, m) => {
    room(g, w, h, m); const {small, ui, fs} = m, s = {...m.s, E: m.mem.E ?? m.s.E}, S = split(m, small ? .43 : .42), E = Es(s), ok = hit(s) != null, P = pit(g, m, S.A, s.U), c = curve(E, s.U), u = still ? 1 : clamp(m.t / 1.6, 0, 1), px = small ? 13 : 15;
    if (m.mem.found) for (const e of m.mem.found) if (abs(e - E) > .01) level(g, m, P, e, 'rgba(31,127,76,.45)', small ? 1.6 : 2.6);
    level(g, m, P, E, EN, small ? 3 : 5); pen.chip(g, `${num(E, 2)} eV`, P.X(.5), P.Y(E) + (P.Y(E) - S.A.y < (small ? 26 : 46) ? 1 : -1) * (small ? 14 : 22), fs, {c: EN, W: w});
    say(g, '에너지', S.A.x + (small ? 8 : 16), S.A.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: EN, w: 600, halo: 4});
    const D = draw(g, m, S.B, [{P: c, c: PSI, tc: ok ? PSI : OUTC}], {u, pencil: 1}), v = c[c.length - 1][1];
    if (u === 1) { if (ok) pen.chip(g, small ? `맞아요 (혹 ${humps(c)}개)` : `딱 맞는 에너지예요 (혹 ${humps(c)}개)`, S.B.x + S.B.w - (small ? 6 : 14), S.B.y + (small ? 14 : 24), fs, {al: 'right', c: '#fff', bg: PSI, W: w}); else pen.chip(g, v > 0 ? '위로 터져요' : '아래로 터져요', S.B.x + S.B.w - (small ? 6 : 14), S.B.y + (small ? 14 : 24), fs, {al: 'right', c: OUTC, W: w}); }
    if (ui.note && !small) say(g, '맞는 값에서 0.02 eV 안이면 딱 맞는 모양으로 그려요', S.B.x + 16, S.B.y + S.B.h - 15, 14, {al: 'left', halo: 4});
    if (ui.grip) pen.knob(g, D.X(-.32), P.Y(E), EN, 'y', m.hot === 'E' || m.hold === 'E', small ? 10 : 13);
  };
  /* 1. 에너지를 훑어 보기 */
  const scan = (g, w, h, m, show) => {
    room(g, w, h, m); const {small, fs} = m, U = 3, V = LV(U);
    if (!show) { const S = area(m), R = {x: S.x0, y: S.y0, w: S.W, h: S.H}, P = pit(g, m, R, U, {max: 4}), e = still ? 1.3 : 1.35 + 1.15 * sin(m.t * .9); level(g, m, P, e, EN, small ? 3 : 5); elec(g, P.X(.5), P.Y(e), small ? 9 : 16); say(g, '에너지', R.x + (small ? 8 : 16), R.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: EN, w: 600, halo: 4}); pen.text(g, '?', P.X(.76), P.Y(e) - (small ? 17 : 30), small ? 24 : 40, {halo: 4, w: 700, c: RHOT}); return; }
    const S = split(m, .45), P = pit(g, m, S.A, U, {max: 4}), seg = [[.1, V[0], 1.3], [V[0], V[0], 1], [V[0], V[1], 1.7], [V[1], V[1], 1], [V[1], V[2], 1.8], [V[2], V[2], 3.2]], T = 10; let t = still ? T : m.t % T, e = V[2], done = 3;
    for (let i = 0; i < seg.length; i++) { const [a, b, d] = seg[i]; if (t <= d) { e = mix(a, b, t / d); done = floor((i + 1) / 2); break; } t -= d; }
    V.slice(0, done).forEach(v => level(g, m, P, v, EN, small ? 2.6 : 4.4)); const ok = V.find(v => abs(v - e) < NEAR); if (ok == null) level(g, m, P, e, '#94a0ac', small ? 2 : 3); 
    say(g, '에너지', S.A.x + (small ? 8 : 16), S.A.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: EN, w: 600, halo: 4}); V.slice(0, done).forEach((v, i) => pen.chip(g, `${num(v, 2)} eV`, P.X(small ? [.2, .5, .8][i % 3] : .5), P.Y(v), small ? 13 : 15, {c: EN, W: w}));
    draw(g, m, S.B, [{P: curve(ok ?? e, U), c: ok != null ? PSI : '#94a0ac', tc: ok != null ? PSI : OUTC}]); pen.chip(g, ok != null ? '잦아들어요' : '터져요', S.B.x + S.B.w - (small ? 6 : 14), S.B.y + (small ? 14 : 24), fs, {al: 'right', c: ok != null ? PSI : OUTC, W: w});
  };
  /* 2~3. 핸들을 돌리며 달리는 차로 본 굽은 정도 */
  const car = (g, x, y, a, s, c, turn) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    for (const [X, Y, r] of [[-14, -11, 0], [-14, 11, 0], [14, -11, turn], [14, 11, turn]]) { g.save(); g.translate(X, Y); g.rotate(r); pen.box(g, -5.5, -2.6, 11, 5.2, 2, '#2b333c'); g.restore(); }
    pen.box(g, -24, -11, 48, 22, 8, c); pen.box(g, -12, -8.5, 25, 17, 5, 'rgba(255,255,255,.35)'); pen.box(g, 5, -8, 7, 16, 3, '#33424f'); pen.box(g, -14, -7.5, 5, 15, 2, '#33424f'); for (const q of [-1, 1]) pen.box(g, 20, q * 7.5 - 2, 4, 4, 1.5, '#ffe9a3'); g.restore();
  };
  const lane = (g, m, R) => { const {small} = m; g.save(); g.shadowColor = 'rgba(40,50,60,.22)'; g.shadowBlur = 9; g.shadowOffsetY = 2; pen.box(g, R.x, R.y, R.w, R.h, small ? 7 : 12, '#d9dee4'); g.restore(); for (const y of [R.y + 4, R.y + R.h - 4]) pen.line(g, [[R.x + 6, y], [R.x + R.w - 6, y]], '#f7f9fb', small ? 1.6 : 3); pen.line(g, [[R.x + 6, R.y + R.h / 2], [R.x + R.w - 6, R.y + R.h / 2]], '#fff', small ? 2.4 : 4, small ? [10, 8] : [22, 16]); };
  const drive = (g, w, h, m) => {
    room(g, w, h, m, '#e9f2ea', '#fbfdfb'); const {small, fs} = m, S = split(m, .5), L = 1.72, T = 6.5, u = still ? .32 : (m.t % T) / T;
    [[S.A, .6], [S.B, 2.4]].forEach(([R, E], i) => {
      lane(g, m, R); const k = sqrt(M.inK(E)), X = v => R.x + R.w * v / L, y0 = R.y + R.h / 2, a = R.h * (small ? .3 : .3), f = v => y0 - a * cos(k * v);
      wave2(g, f, X, L, PSI, small ? 2.4 : 4); const q = (small ? 16 : 32) * E / 2.4 * 1.5;
      for (let v = .05; v < L; v += small ? .13 : .1) { const d = cos(k * v), y = f(v), l = q * d; if (abs(l) > (small ? 5 : 8)) pen.arrow(g, X(v), y, X(v), y + l, IN, small ? 2 : 3.2); }
      const v = u * L, c = cos(k * v), sl = atan2(a * k * sin(k * v) * L / R.w * R.w / L, (X(1) - X(0))); car(g, X(v), f(v), sl, small ? .58 : 1.05, '#d2453a', c * (i ? .75 : .3));
      /* 휴대폰에서는 차가 지나가지 않는 자리에 글을 둔다 */
      const l = M.lam(E); if (small) pen.chip(g, `에너지 ${trim(E, 1)} eV`, X(l / 2), R.y + 14, fs, {c: EN, W: w}); else pen.chip(g, `에너지 ${trim(E, 1)} eV`, R.x + 14, R.y + 24, fs, {al: 'left', c: EN, W: w}); const ys = R.y + R.h - (small ? 12 : 22), l0 = small && i ? l / 2 : 0; pen.span(g, X(l0) + (l0 ? 0 : 3), ys, X(l0 + l), ys, C.ink, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `파장 ${num(l, 2)} nm`, X(small ? (i ? l : l * .16) : l / 2), ys, small ? 13 : 16, {c: C.ink, W: w});
    });
  };
  const wave2 = (g, f, X, L, c, wd) => pen.line(g, Array.from({length: 241}, (_, i) => { const v = L * i / 240; return [X(v), f(v)]; }), c, wd);
  const cliff = (g, w, h, m) => {
    room(g, w, h, m, '#f7efe6', '#fdfcfa'); const {small, fs} = m, A = area(m), R = {x: A.x0, y: A.y0, w: A.W, h: A.H}, q = sqrt(M.outK(.25, 3)), L = .46, l = R.x + (small ? 14 : 40), X = v => l + (R.x + R.w - l - (small ? 20 : 50)) * v / L, y0 = R.y + R.h / 2, a = R.h * .33, T = 5, u = still ? .82 : min(1, (m.t % T) / 3.6);
    lane(g, m, R); g.fillStyle = 'rgba(226,170,120,.28)'; g.fillRect(l, R.y + 6, R.x + R.w - l - 3, R.h - 12);
    const B = .021, set = [[B, OUTC, '위로 터져요'], [0, PSI, '잦아들어요'], [-B, OUTC, '아래로 터져요']];
    for (const [b, c, t] of set) {
      const f = v => (1 - b) * exp(-q * v) + b * exp(q * v), Y = v => y0 - a * f(v), end = (() => { let v = L; while (v > 0 && abs(f(v)) > 1.12) v -= .002; return v; })();
      pen.line(g, Array.from({length: 121}, (_, i) => { const v = end * i / 120; return [X(v), Y(v)]; }), c, small ? 2.4 : 4);
      for (let v = .02; v < end; v += small ? .055 : .042) { const d = f(v), s = (small ? 12 : 26) * d; if (abs(s) > (small ? 4.5 : 7)) pen.arrow(g, X(v), Y(v), X(v), Y(v) - s, b === 0 || v > .2 ? 'rgba(194,58,43,.55)' : 'rgba(194,58,43,.0)', small ? 1.8 : 3); }
      const v = min(end, u * L), dv = .001; car(g, X(v), Y(v), atan2(Y(v + dv) - Y(v - dv), X(v + dv) - X(v - dv)), small ? .52 : .95, b ? '#d2453a' : '#8d3f9e', -f(v) * .5);
      if (u * L > .3) pen.chip(g, t, b ? X(end) - (small ? 24 : 54) : X(L) - (small ? 14 : 30), b > 0 ? R.y + (small ? 15 : 28) : b ? R.y + R.h - (small ? 15 : 28) : y0 - (small ? 21 : 38), fs, {al: 'right', c, W: w});
    }
    if (!small) say(g, '벽이 시작되는 곳', l + 8, R.y + R.h - 22, 15, {al: 'left', c: WALLT, w: 600}); pen.line(g, [[l, R.y + 4], [l, R.y + R.h - 4]], WALL, small ? 2.4 : 4);
  };
  /* 4. 에너지 셋으로 이어 그리기 */
  const triple = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, U = 3, S = split(m, .4), P = pit(g, m, S.A, U, {max: .56, wall: 0}), V = LV(U)[0], set = [[.15, '#d0801f', '모자라면 위로'], [.35, OUTC, '넘치면 아래로'], [V, PSI, '딱 맞으면 0으로']], T = 7.4, u = still ? 1 : clamp((m.t % T) / 3.4, 0, 1), al = still ? 1 : clamp((T - m.t % T) / .4, 0, 1);
    for (const [e, c] of set) level(g, m, P, e, c, small ? 2 : 3.4);
    say(g, '에너지', S.A.x + (small ? 8 : 16), S.A.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: EN, w: 600, halo: 4});
    [[.35, OUTC, .18], [V, PSI, .5], [.15, '#a86010', .82]].forEach(([e, c, x]) => pen.chip(g, small ? num(e, 2) : `${num(e, 2)} eV`, P.X(x), P.Y(e), small ? 13 : 15, {c, W: w})); pen.chip(g, small ? '벽 3 eV' : '벽은 3 eV까지 이어져요', P.X(1.2), S.A.y + (small ? 13 : 24), small ? 13 : 14, {c: WALLT, W: w});
    const D = draw(g, m, S.B, set.map(([e, c]) => ({P: curve(e, U), c, al, wd: e === V ? 1.15 : .85})), {u, pencil: u < 1, beads: 1});
    if (u === 1) { g.save(); g.globalAlpha = al; const x = S.B.x + S.B.w - (small ? 5 : 12), px = small ? 13 : 15; pen.chip(g, set[0][2], x, S.B.y + (small ? 13 : 22), px, {al: 'right', c: '#a86010', W: w}); pen.chip(g, set[2][2], x, D.y0 - (small ? 14 : 21), px, {al: 'right', c: PSI, W: w}); pen.chip(g, set[1][2], x, S.B.y + S.B.h - (small ? 13 : 22), px, {al: 'right', c: OUTC, W: w}); g.restore(); }
  };
  /* 6. 찾은 셋: 에너지 사다리와 저마다의 파동 함수 */
  const trio = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, U = 3, V = LV(U), R = area(m), lw = R.W * (small ? .37 : .38), gap = small ? 6 : 14, sx = small ? 14 : 44, L = {x: R.x0, y: R.y0, w: lw, h: R.H}, l = L.x + 5, P = pit(g, m, L, U, {max: 3.5, wall: 0, X: v => l + (lw - 10) * (v + .4) / 1.8}), hh = (R.H - gap * 2) / 3, x = R.x0 + lw + sx, W = R.W - lw - sx;
    if (!small) say(g, '에너지', L.x + 16, L.y + 22, 16, {al: 'left', c: EN, w: 600, halo: 4});
    /* 에너지가 바닥에서 올라가다가 맞는 값에 닿을 때마다 그 물결이 왼쪽부터 그려진다. on 물결 n 이 그려진 정도, al 진하기 */
    const T = 9.4, z = m.t % T, on = n => (still ? 1 : clamp((z - 1 - 1.7 * n) / 1.1, 0, 1)), al = still ? 1 : clamp((T - z) / .6, 0, 1);
    if (!still && z < 4.5) level(g, m, P, key(z, [[0, .02], [.3, .02], [1, V[0]], [1.7, V[0]], [2.7, V[1]], [3.4, V[1]], [4.4, V[2]], [9.4, V[2]]]), '#94a0ac', small ? 2 : 3);
    [2, 1, 0].forEach((n, i) => {
      const y = R.y0 + i * (hh + gap), Q = {x, y, w: W, h: hh}, e = V[n], k = on(n), a = min(al, k * 5); g.save(); g.globalAlpha = .22 + .78 * min(a, 1); level(g, m, P, e, EN, small ? 2.6 : 4.4);
      pen.line(g, [[P.X(1.4), P.Y(e)], [x - sx * .45, y + hh / 2], [x, y + hh / 2]], 'rgba(31,127,76,.55)', small ? 1.6 : 2.4); g.restore();
      const D = draw(g, m, Q, still ? [{P: curve(e, U), c: PSI}] : [{P: curve(e, U), c: '#c9b6cf', wd: .8, al: k < 1 || al < 1 ? 1 : 0}, {P: curve(e, U), c: PSI, k, al}], {t: 0, k: .3, zero: 0}); pen.chip(g, `${num(e, 2)} eV`, P.X(.5), P.Y(e) - (small ? 12 : 19), small ? 13 : 16, {c: EN, W: w});
      for (let j = 0; j <= n; j++) { const v = (j + .5) / (n + 1), v2 = .5 + (v - .5) * 1.06, s = j % 2 ? 1 : -1; g.save(); if (!still) g.globalAlpha = min(al, clamp((-.4 + 1.8 * k - (j + .9) / (n + 1)) * 8, 0, 1)); pen.text(g, `${j + 1}`, D.X(v2), D.y0 + s * (small ? 8 : 14), small ? 13 : 17, {halo: 0, w: 600, c: PSI}); g.restore(); }
      if (!small) say(g, `혹 ${n + 1}개`, x + W - 14, y + 20, 15, {al: 'right', w: 600, c: PSI});
    });
  };
  /* 문제 그림 */
  const decay = (g, w, h, m, show) => {
    room(g, w, h, m, '#f7efe6', '#fdfcfa'); const {small} = m, A = area(m), l = A.x0 + (small ? 34 : 90), r = A.x1 - (small ? 16 : 50), X = v => l + (r - l) * v / .44, yb = A.y1 - (small ? 26 : 50), k = yb - A.y0 - (small ? 30 : 52), f = v => .37 ** (v / .12);
    card(g, A.x0, A.y0, A.W, A.H); g.fillStyle = 'rgba(226,170,120,.26)'; g.fillRect(l, A.y0 + 3, A.x1 - l - 3, yb - A.y0 - 3); pen.line(g, [[l, A.y0 + 6], [l, yb]], WALL, small ? 2.4 : 4);
    const P = Array.from({length: 101}, (_, i) => [X(.44 * i / 100), yb - k * f(.44 * i / 100)]); pen.area(g, [[l, yb], ...P, [X(.44), yb]], 'rgba(160,58,148,.14)'); pen.line(g, P, PSI, small ? 2.6 : 4.4); pen.line(g, [[A.x0 + 10, yb], [r, yb]], '#8b97a2', 2);
    [0, .12, .24, .36].forEach((v, i) => { const y = yb - k * f(v), last = i > 1 && !show; pen.line(g, [[X(v), yb], [X(v), y]], PSI, small ? 2 : 3); pen.dot(g, X(v), y, small ? 4 : 6.5, PSI); say(g, i ? `${num(v, 2)}` : '0', X(v), yb + (small ? 12 : 22), small ? 13 : 16, {w: 600}); pen.chip(g, last ? '?' : `${num(f(v) * 100)}%`, X(v) + (small ? 7 : 14), y - (small ? 10 : 18), small ? 13 : 18, {al: 'left', c: last ? RHOT : PSI, W: w}); });
    if (show && !still) {
      /* 답: 0.12 nm 를 갈 때마다 0.37 을 한 번씩 곱한다 */
      const z = clock(m) % 8.4, d = key(z, [[0, 0], [.7, 0], [1.7, 1], [2.2, 1], [3.2, 2], [3.7, 2], [4.7, 3], [7.8, 3], [8.4, 3]]), al = clamp((8.4 - z) / .5, 0, 1), v = .12 * d, y = yb - k * f(v);
      g.save(); g.globalAlpha = al * clamp(z / .3, 0, 1); pen.line(g, [[X(v), yb], [X(v), y]], RHO, small ? 2.4 : 4); pen.dot(g, X(v), y, small ? 6.5 : 10, '#fff'); pen.dot(g, X(v), y, small ? 4.6 : 7.4, RHO); g.restore();
      for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = al * clamp((d - i) * 2.5, 0, 1); say(g, '× 0.37', X(.12 * i + .06), yb + (small ? 12 : 22), small ? 13 : 17, {w: 600, c: RHOT}); g.restore(); }
    }
    say(g, '벽 속으로 들어간 깊이 (nm)', r, A.y0 + (small ? 14 : 28), small ? 13 : 16, {al: 'right', c: WALLT, w: 600});
  };
  const waste = (g, w, h, m, show) => {
    /* 답: 두 넓이를 왼쪽부터 같은 빠르기로 채운다. 맞지 않는 쪽만 벽 속에서 다시 늘어난다 */
    const to = show && !still ? key(clock(m), [[0, 1.4], [.4, 1.4], [1.1, -.4], [5, 1.4], [9, 1.4]]) : 1.4;
    room(g, w, h, m); const {small, fs} = m, S = split(m, .5), U = 3, V = LV(U)[0];
    [[S.A, V, '맞는 에너지 0.25 eV'], [S.B, .3, '맞지 않는 에너지 0.30 eV']].forEach(([R, e, t], i) => {
      const X = wx(m, R), P = curve(e, U), yb = R.y + R.h - (small ? 8 : 16), k = (R.h - (small ? 34 : 62)), Y = v => max(R.y + 2, yb - k * v * v); card(g, R.x, R.y, R.w, R.h); g.fillStyle = 'rgba(226,170,120,.24)'; g.fillRect(R.x + 2, R.y + 2, X(0) - R.x - 2, R.h - 4); g.fillRect(X(1), R.y + 2, R.x + R.w - X(1) - 2, R.h - 4);
      const c = i ? OUTC : RHO, Q = P.map(p => [X(p[0]), Y(p[1])]), F = to > 1.399 ? Q : P.filter(p => p[0] <= to).map(p => [X(p[0]), Y(p[1])]); if (F.length > 1) pen.area(g, [[X(-.4), yb], ...F, [F[F.length - 1][0], yb]], i ? 'rgba(194,58,43,.16)' : 'rgba(217,100,12,.2)'); if (to < 1.399 && F.length > 1) pen.line(g, [[F[F.length - 1][0], yb], [F[F.length - 1][0], min(F[F.length - 1][1], yb - (small ? 14 : 26))]], c, small ? 2 : 3.4); pen.line(g, Q, c, small ? 2.4 : 4); pen.line(g, [[X(-.4), yb], [X(1.4), yb]], '#8b97a2', small ? 1.5 : 2);
      say(g, t, R.x + (small ? 8 : 16), R.y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: C.ink, w: 600, halo: 4}); if (show) pen.chip(g, i ? (small ? '넓이가 끝없이 커져요' : '벽 속으로 갈수록 넓이가 끝없이 커져요') : '넓이를 1로 맞출 수 있어요', X(.5), yb - (small ? 17 : 32), fs, {c: i ? OUTC : RHOT, W: w});
    });
  };

  const solve = {
    k: '풀기', nick: '맞는 에너지 찾기', s: {E: .5, U: 3}, b: {E: .5, U: 3}, act: 'E', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전자의 에너지 E', u: 'eV', d: 2, min: .1, max: 2.6, step: .02, x0: 0, c: EN, tag: () => ''},
      U: {i: 1, at: [0, 1], n: '벽의 높이 U', u: 'eV', d: 1, fmt: v => trim(v, 1), min: 3, max: 5, step: .5, x0: 2.8, c: WALL, t: WALLT, tag: () => ''},
      I: {at: [1, 0], n: '우물 안에서 굽는 정도', u: '/nm²', d: 1, c: IN, f: s => M.inK(Es(s)), tag: () => '', e: s => `26.2 × ${tint(EN, num(Es(s), 2) + ' eV')}, 0 쪽으로`},
      O: {at: [1, 1], n: '벽 속에서 굽는 정도', u: '/nm²', d: 1, c: OUTC, f: s => M.outK(Es(s), s.U), tag: () => '', e: s => `26.2 × (${tint(WALLT, trim(s.U, 1))} − ${tint(EN, num(Es(s), 2))}) eV, 바깥쪽으로`},
      Z: {at: [2, .5], n: '오른쪽 끝의 높이', u: '', c: PSI, f: tail, fmt: (v, s) => (s && hit(s) != null ? '거의 0' : v > 0 ? '위로 터짐' : '아래로 터짐'), tag: () => '', lo: () => -4, hi: () => 4, e: s => (hit(s) != null ? '벽 속에서 0으로 잦아들어요' : '있을 수 없는 에너지예요')},
    },
    l: [['E', 'I', '클수록 세게 굽어요'], ['E', 'O'], ['U', 'O', '벽이 높을수록'], ['I', 'Z'], ['O', 'Z']],
    enter(m) { Object.assign(m.mem, {found: [], U: m.s.U, own: 0, t0: 0, E: null}); },
    tick(m, dt) { const q = m.mem, e = hit(m.s), v = lean(m), k = 1 - exp(-dt * 9); if (v != null) q.E = abs(v - (q.E ?? m.s.E)) < .002 ? v : mix(q.E ?? m.s.E, v, k); else if (q.E != null) { q.E = m.hold ? null : mix(q.E, m.s.E, k); if (q.E == null || abs(q.E - m.s.E) < .002) { q.E = null; m.dirty = true; } } if (!q.found || q.U !== m.s.U) { q.found = []; q.U = m.s.U; } if (m.ui.keep && e != null && !m.tw && !q.found.includes(e)) { q.found.push(e); m.dirty = true; } },
    steps: [
      {
        k: '예상', h: '우물에 갇힌 전자는<br>아무 에너지나 가질 수 있을까요?', p: '폭 1 nm인 우물에 전자가 갇혀 있어요. 초록 선의 높이가 전자의 에너지이고, 양쪽 벽은 3 eV예요.',
        s: {E: .5, U: 3}, show: [], lit: [], fix: 1, ui: {scan: 1}, ask: ['아무 값이나 된다', '몇 가지 값만 된다', '한 가지 값뿐이다'],
        a: {h: '파동 함수가 잦아드는<br>세 가지 값만 돼요', show: [], ui: {scan: 2}, p: ['공이라면 어떤 에너지로도 구를 수 있어요. 그런데 전자의 파동 함수는 거의 모든 에너지에서 벽 속으로 터져 나가요.', '맞아요. 나머지 에너지에서는 파동 함수가 벽 속에서 끝없이 커져요.', '한 가지는 아니에요. 이 우물에서는 0.25, 0.98, 2.11 eV 셋이 살아남아요.']},
        go: '왜 셋뿐일까요?',
      },
      {
        k: '굽기', h: '0에서 멀수록, 에너지가 클수록<br>0 쪽으로 세게 굽어요', p: '가운데 선에서 벗어난 만큼 핸들을 되돌리는 차와 같아요. 그래서 물결이 되고, 에너지가 4배면 파장은 절반이에요. 1926년 슈뢰딩거가 물질파에서 찾아낸 이 규칙이 <b>슈뢰딩거 방정식</b>이에요.',
        s: {E: .6, U: 3}, show: ['I'], lit: ['E', 'I'], fix: 1, ui: {drive: 1},
      },
      {
        k: '벽 속', h: '벽 속에서는 거꾸로<br>0에서 먼 쪽으로 굽어요', p: '에너지가 벽보다 작으면 핸들이 반대로 꺾여요. 조금만 어긋나도 위나 아래로 터져 나가고, 꼭 맞게 들어온 길 하나만 0으로 잦아들어요.',
        s: {E: .25, U: 3}, show: ['I', 'O'], lit: ['E', 'U', 'O'], fix: 1, act: 'U', ui: {cliff: 1},
      },
      {
        k: '잇기', h: '왼쪽 끝에서 출발해<br>조금씩 꺾으며 이어 그려요', p: '같은 곳에서 출발해도 0.15 eV는 덜 굽어서 위로, 0.35 eV는 너무 굽어서 아래로 터져요. 그 사이에 딱 맞는 값이 있어요. 점마다 규칙대로 조금씩 꺾었어요.',
        s: {E: .25, U: 3}, lit: ['E', 'I', 'O', 'Z'], fix: 1, ui: {triple: 1},
      },
      {
        k: '맞추기', h: '에너지를 돌려서<br>0으로 잦아들게 해 보세요', p: '초록 손잡이나 막대로 에너지를 바꿔 보세요. 오른쪽 벽 속에서 위로 터지다가 아래로 터지는 곳, 그 사이에 답이 있어요.',
        s: {E: .5, U: 3}, fix: ['U'], ui: {shoot: 1, grip: 1, keep: 1, note: 1}, need: m => !m.hold && !m.tw && hit(m.s) != null,
        a: {h: '딱 맞는 에너지에서만<br>0으로 잦아들어요', p: ({s}) => `${num(Es(s), 2)} eV를 찾았어요. 조금만 바꿔도 다시 터져요. 이렇게 띄엄띄엄 정해진 에너지를 <b>에너지 준위</b>라고 해요. 다른 값도 더 찾아보세요.`, ui: {shoot: 1, grip: 1, keep: 1, note: 1, wob: 1}},
      },
      {
        k: '혹의 수', h: '에너지가 높아질수록<br>혹이 하나씩 늘어요', p: '파장이 짧아져 혹이 하나 더 들어갈 때마다 딱 맞는 값이 나와요. 파동 함수가 벽 속으로 조금 스며든 것도 보이지요. 파동 함수의 0은 에너지 선이 아니라 저마다의 가운데 선이에요.',
        s: {E: .98, U: 3}, lit: ['E', 'Z'], fix: 1, ui: {trio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (hit(s) != null ? `${num(Es(s), 2)} eV는 딱 맞아요.<br>혹이 ${humps(curve(Es(s), s.U))}개예요` : `${num(s.E, 2)} eV에서는<br>${tail(s) > 0 ? '위로' : '아래로'} 터져 나가요`), p: '벽의 높이를 바꾸면 맞는 에너지도 조금씩 달라져요. 찾은 에너지는 초록 선으로 남아요. 굽은 정도를 ψ″⁠로 쓰면 규칙은 이 한 줄이에요. <b>ψ″ = −(2m/ħ²)(E − U)ψ</b>',
        s: {E: 1.5, U: 4}, b: {E: 1.5, U: 4}, ui: {shoot: 1, grip: 1, keep: 1, note: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '혹이 두 개인<br>파동 함수를 만들어 보세요', p: '벽은 3 eV이고, 혹이 하나일 때는 0.25 eV였어요. 에너지를 바꿔 0으로 잦아들게 하고 확인을 누르세요.',
            s: {E: .4, U: 3}, b: {E: .4, U: 3}, show: ['I', 'O'], fix: ['U'], ui: {shoot: 1, grip: 1}, btn: '확인',
            ok: ({s}) => abs(s.E - LV(3)[1]) <= .032, yes: '맞았어요.<br>약 0.98 eV예요', yp: '0.25 eV의 약 4배예요. 물결의 길이가 절반쯤이어야 혹이 둘 들어가고, 파장이 절반이면 굽은 정도와 에너지는 4배예요. 벽 속으로 스며드는 만큼 4배보다 조금 작아요.',
            no: ({s}) => (abs(s.E - LV(3)[0]) <= .032 ? '잦아들기는 해요. 그런데 혹이 하나뿐이에요.' : abs(s.E - LV(3)[2]) <= .032 ? '잦아들기는 해요. 그런데 혹이 셋이에요.' : s.E < LV(3)[1] ? '벽 속에서 아래로 터졌어요. 에너지를 더 키워 보세요.' : '벽 속에서 터졌어요. 에너지를 조금 줄여 보세요.'),
          },
          {
            h: '벽 속 0.36 nm에서<br>파동 함수의 높이는?', p: '에너지 0.25 eV, 벽 3 eV이면 벽 속으로 0.12 nm 들어갈 때마다 높이가 37%로 줄어요. 들어가는 곳의 높이를 100%로 봐요.',
            s: {E: .25, U: 3}, b: {E: .25, U: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {decay: 1}, after: {decay: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['약 33%', '약 12%', '약 5%'], ok: 2,
            yes: '맞았어요. 약 5%예요', yp: '0.12 nm가 세 번이니 0.37 × 0.37 × 0.37 = 0.05예요. 높이가 5%면 확률 밀도는 제곱인 0.25%예요. 0은 아니라서 벽이 얇으면 전자가 건너편에서 발견되기도 해요.',
            why: ['100%를 셋으로 나눈 값이에요. 줄어든 높이가 다시 37%로 줄어요.', '37%를 셋으로 나눈 값이에요. 0.12 nm마다 나누기가 아니라 곱하기를 되풀이해요.', ''],
          },
          {
            h: '맞지 않는 에너지의<br>파동 함수는 왜 버릴까요?', p: '규칙대로 이어 그렸는데도 맞는 에너지가 아니면 쓰지 않아요. 두 그림은 파동 함수를 제곱한 모습이에요.',
            s: {E: .25, U: 3}, b: {E: .25, U: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {waste: 1}, after: {waste: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['전자가 벽을 부수어서', '확률을 1로 만들 수 없어서', '물결이 너무 느려서'], ok: 1,
            yes: '맞았어요.<br>확률을 1로 만들 수 없어요', yp: '벽 속 깊이 갈수록 넓이가 끝없이 커지니, 아무리 줄여도 모두 더해 1이 되지 않아요. 전자가 우물 안보다 먼 벽 속에 더 많다는 뜻이 되어 버려요. 그래서 갇힌 전자의 에너지는 띄엄띄엄해요.',
            why: ['벽은 멀쩡해요. 파동 함수를 제곱한 넓이가 무엇을 뜻했나요?', '', '그림에는 시간에 따른 빠르기가 없어요. 벽 속의 넓이를 견주어 보세요.'],
          },
        ],
      },
    ],
    touch(m) { if (m.t < 1.6) m.t = 1.6; Object.assign(m.mem, {own: 1, t0: m.t}); },
    /* 저절로 움직이던 손잡이를 잡으면 그 높이에서 이어서 끈다 */
    grab(m) { const q = m.mem, E = clamp(round((q.E ?? m.s.E) * 50) / 50, .1, 2.6); q.own = 1; q.E = null; if (abs(E - m.s.E) > .001) m.set({E}, 'E'); },
    drop(m) { m.mem.t0 = m.t; },
    knobs(m) { if (!m.ui.grip) return []; const S = split(m, m.small ? .43 : .42), X = wx(m, S.A), base = S.A.y + S.A.h - (m.small ? 9 : 18), top = S.A.y + (m.small ? 8 : 18); return [{id: 'E', x: X(-.32), y: base - (base - top) * Es({...m.s, E: m.mem.E ?? m.s.E}) / 5.1, r: 34}]; },
    pull(m, id, x, y) { const S = split(m, m.small ? .43 : .42), base = S.A.y + S.A.h - (m.small ? 9 : 18), top = S.A.y + (m.small ? 8 : 18); if (m.t < 1.6) m.t = 1.6; m.set({E: clamp(round((base - y) / (base - top) * 5.1 * 50) / 50, .1, 2.6)}, 'E'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.scan) return scan(g, w, h, m, ui.scan > 1);
      if (ui.drive) return drive(g, w, h, m);
      if (ui.cliff) return cliff(g, w, h, m);
      if (ui.triple) return triple(g, w, h, m);
      if (ui.trio) return trio(g, w, h, m);
      if (ui.decay) return decay(g, w, h, m, ui.decay > 1);
      if (ui.waste) return waste(g, w, h, m, ui.waste > 1);
      shootView(g, w, h, m);
    },
  };
  Flow.add('G4-09', {parts: [read, solve]});
})();
