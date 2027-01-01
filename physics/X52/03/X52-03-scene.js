/* X52-03 기댓값의 시간 변화(에렌페스트 정리): ① 고른 힘(가운데 = 잰 값의 평균, 평균 운동량, 힘, 퍼짐) ② 휜 골짜기(평균 힘과 평균 자리의 힘, 어긋남, 보존되는 양).
   묶음은 파랑, 공(같은 힘을 받는 점 입자)은 주황, 운동량은 자주, 힘은 빨강. 채운 넓이는 |ψ|² 이고 넓이의 합은 1. 계산은 X52-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X52_03;
  const {min, max, abs, floor, round, PI, sqrt, log, cos, hypot} = Math;
  const EL = C.blue, BALL = C.orange, BT = C.orangeT, MO = C.plum, FO = C.red, WD = C.green, GREY = '#8b97a2', INK = '#3d4a56';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  /* 0 에서 T(fs) 까지 go 초 동안 고르게 가고, 머물고, 빠르게 되감는다. 막대를 만지면 잠깐 끝 모습을 보인다 */
  const lap = (m, T, go = 5, rest = 2.4, once = 0) => {
    const H = .5, B = .8, t = m.t;
    if (still || t < 0) return {u: T, end: 1};
    const v = once ? min(t, H + go) : t % (H + go + rest + B);
    if (v < H) return {u: 0};
    if (v < H + go) return {u: T * (v - H) / go};
    if (v < H + go + rest) return {u: T, end: 1};
    return {u: T * (1 - ease((v - H - go - rest) / B)), back: 1};
  };
  const small2 = (m, a, b) => (m.small ? a : b);
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#eef2f8', '#fbfcfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 4, 0); s.addColorStop(0, 'rgba(252,253,255,1)'); s.addColorStop(1, 'rgba(252,253,255,0)'); g.fillStyle = '#fcfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 74, h); }
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,100,.14)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const sg = (v, d = 1) => (abs(v) < .5 * 10 ** -d ? num(0, d) : (v > 0 ? '+' : '') + num(v, d));

  /* ── 1. 금속판 사이의 고른 힘 ── */
  const T1 = 100, XE = s => M.xMean(s.p, s.F, T1), PE = s => M.pMean(s.p, s.F, T1), WE = s => M.width(s.w, T1);
  const high = s => (s.F > 0 && s.p / s.F < T1 ? M.top(s.p, s.F) : XE(s));
  const G1 = (m, wide) => {
    const {w, h, A, small, s, b, ui} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 22 : 40), pl = small ? 9 : 15, yT = y0 + pl, yB = y1 - pl;
    const L = [s]; if (ui.gh) L.push(b); if (ui.two) L.push({...s, F: 0});
    const lo = min(0, ...L.map(XE)) - 12, hi = max(0, ...L.map(high)) + 12, k = (yB - yT) / (hi - lo), W = x1 - x0, lw = W * (wide || (small ? .46 : .44)), tick = small ? 32 : 44, lx = x0 + tick;
    return {x0, x1, y0, y1, pl, yT, yB, lo, hi, k, lw, lx, lr: x0 + lw, cx: x0 + lw + (small ? 12 : 30), cr: x1 - (small ? 2 : 6), Y: v => yB - (v - lo) * k, step: (hi - lo) > 78 ? 20 : 10};
  };
  /* 위판(−)과 아래판(+) 사이. 전자는 아래로 힘을 받는다 */
  const plates = (g, m, G, on = 1) => {
    const {small} = m, {x0, lr, y0, y1, pl, lx, yT, yB, Y} = G;
    card(g, x0, y0, lr - x0, y1 - y0, small ? 8 : 12);
    pen.box(g, x0, y0, lr - x0, pl, small ? 4 : 6, '#9fb0c4'); pen.box(g, x0, y1 - pl, lr - x0, pl, small ? 4 : 6, '#cfae9d');
    if (on) for (let i = 0, n = small ? 7 : 12; i < n; i++) { const x = mix(x0, lr, (i + .5) / n), r = small ? 2.6 : 4; for (const [y, c, v] of [[y0 + pl / 2, '#1f4f9e', 0], [y1 - pl / 2, '#a8321f', 1]]) { pen.line(g, [[x - r, y], [x + r, y]], c, small ? 1.5 : 2.2); if (v) pen.line(g, [[x, y - r], [x, y + r]], c, small ? 1.5 : 2.2); } }
    for (let v = Math.ceil(G.lo / G.step) * G.step; v < G.hi; v += G.step) { const y = Y(v); if (y < yT + 9 || y > yB - 9) continue; pen.line(g, [[lx, y], [lr - 4, y]], v ? '#e9edf3' : '#bcc7d3', v ? 1 : 1.4); pen.text(g, v ? num(v) : '0', lx - (small ? 4 : 8), y, small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); }
  };
  /* |ψ|² 을 옆으로 눕혀 그린 채운 넓이. 세로가 자리 */
  const cloud = (g, G, bx, kx, c, sd, col, o = {}) => {
    const P = []; for (let i = 0; i <= 64; i++) { const v = c - 3.6 * sd + 7.2 * sd * i / 64; P.push([bx + M.bell(v, c, sd) * kx, clamp(G.Y(v), G.yT, G.yB)]); }
    g.save(); g.globalAlpha *= o.a ?? 1;
    if (o.fill !== 0) pen.area(g, [[bx, P[0][1]], ...P, [bx, P[64][1]]], col + '55');
    pen.line(g, P, col, o.lw || 2, o.dash);
    g.restore();
  };
  const ballAt = (g, x, y, r) => pen.ball(g, x, y, r, BALL);
  const slow = (g, m, L, x, y, al = 'right', n = 50) => pen.text(g, L.back ? '되감는 중' : `약 ${n}조 배 느린 화면`, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});

  /* 시간에 따른 자리 그래프의 틀 */
  const frame = (g, m, G, T, by) => {
    const {small} = m, {cx, cr, y0, y1, yT, yB, Y} = G, px = small ? 13 : 14;
    card(g, cx, y0, cr - cx, y1 - y0, small ? 8 : 12);
    const X = t => cx + (small ? 8 : 20) + (cr - cx - (small ? 18 : 44)) * t / T;
    for (let v = Math.ceil(G.lo / G.step) * G.step; v < G.hi; v += G.step) { const y = Y(v); if (y > yT + 6 && y < yB - 6) pen.line(g, [[X(0), y], [X(T), y]], v ? '#e9edf3' : '#bcc7d3', v ? 1 : 1.4); }
    for (let t = 0; t <= T; t += by) { pen.line(g, [[X(t), y1 - 5], [X(t), y1]], '#9aa6b3', 1.5); pen.text(g, t + by > T ? `${t} fs` : `${t}`, X(t) + (t + by > T ? (small ? 6 : 10) : 0), y1 + (small ? 11 : 16), px, {halo: 0, c: C.soft, al: t + by > T ? 'right' : 'center'}); }
    return X;
  };
  const trail = (g, m, G, X, s, u, col, o = {}) => {
    const n = 50, up = [], dn = [], md = [];
    for (let i = 0; i <= n; i++) { const t = u * i / n, c = M.xMean(s.p, s.F, t), d = M.width(s.w, t), y = v => clamp(G.Y(v), G.yT - 4, G.yB + 4); up.push([X(t), y(c + d)]); dn.push([X(t), y(c - d)]); md.push([X(t), y(c)]); }
    if (o.band !== 0 && u > 0) pen.area(g, [...up, ...dn.reverse()], col + '2e');
    if (u > 0) pen.line(g, md, col, o.lw || small2(m, 3, 5), o.dash);
  };
  const dots = (g, m, G, X, s, u) => { for (let t = 0; t <= u + .01; t += 10) ballAt(g, X(t), G.Y(M.xMean(s.p, s.F, t)), small2(m, 2.8, 4.6)); ballAt(g, X(u), G.Y(M.xMean(s.p, s.F, u)), small2(m, 4.5, 8)); };

  /* 재현되는 난수로 만든 측정 결과(종 모양) */
  let luck = null;
  const seeds = () => { if (!luck) { let a = 7919; const r = () => { a = (a * 48271) % 2147483647; return a / 2147483647; }; luck = Array.from({length: 240}, () => sqrt(-2 * log(r())) * cos(2 * PI * r())); } return luck; };

  const momentum = (g, m, G, s, u, o = {}) => {
    const {small, fs} = m, {cx, cr, y0, y1} = G, px = small ? 13 : 14, a = 4.6, X = p => (cx + cr) / 2 + p / a * (cr - cx) / 2, base = y1 - (small ? 12 : 30), sd = M.pWidth(s.w), H = (base - y0) * (small ? .44 : .5), pk = M.bell(0, 0, sd), now = M.pMean(s.p, s.F, u);
    card(g, cx, y0, cr - cx, y1 - y0, small ? 8 : 12);
    const hump = (c, col, fill, dash) => { const P = []; for (let i = 0; i <= 50; i++) { const p = c - 3.6 * sd + 7.2 * sd * i / 50; P.push([X(p), base - M.bell(p, c, sd) / pk * H]); } if (fill) pen.area(g, P, col + '66'); pen.line(g, P, col, 2, dash); };
    pen.line(g, [[cx + 6, base], [cr - 6, base]], '#9aa6b3', 1.6);
    for (let p = -4; p <= 4; p += 2) { pen.line(g, [[X(p), base], [X(p), base + 5]], '#9aa6b3', 1.5); pen.text(g, p ? sg(p, 0) : '0', X(p), y1 + (small ? 11 : -13), px, {halo: 0, c: C.soft}); }
    hump(s.p, '#8b97a2', 0, [4, 4]);
    for (let t = 20; t < u - 1; t += 20) hump(M.pMean(s.p, s.F, t), 'rgba(160,58,148,.28)', 0);
    hump(now, MO, 1);
    const yy = base - H - (small ? 16 : 34);
    if (abs(now - s.p) > .25) pen.arrow(g, X(s.p), yy, X(now), yy, FO, small ? 3.4 : 6);
    pen.text(g, small ? '운동량의 모양' : '운동량의 확률 모양 (eV·fs/nm)', (cx + cr) / 2, y0 + (small ? 14 : 24), px, {halo: 0, c: MO, w: 600});
    pen.chip(g, small ? `평균 ${sg(now)}` : `평균 운동량 ${sg(now)}`, clamp(X(now), cx + (small ? 42 : 92), cr - (small ? 42 : 92)), yy - (small ? 20 : 32), small ? 13 : fs, {c: MO});
  };
  /* 아래에서 위로 쌓은 운동 에너지와 위치 에너지. 합은 늘 그대로 */
  const energy = (g, m, G, T, u, fT, fV, tot, by) => {
    const {small} = m, {cx, cr, y0, y1} = G, px = small ? 13 : 15, X = t => cx + (small ? 8 : 20) + (cr - cx - (small ? 18 : 44)) * t / T, base = y1 - (small ? 4 : 10), k = (base - y0) * (small ? .58 : .66) / tot;
    card(g, cx, y0, cr - cx, y1 - y0, small ? 8 : 12);
    const lo = [], hi = [], n = 80;
    for (let i = 0; i <= n; i++) { const t = u * i / n; lo.push([X(t), base - fT(t) * k]); hi.push([X(t), base - (fT(t) + fV(t)) * k]); }
    pen.area(g, [[X(0), base], ...lo, [X(u), base]], 'rgba(217,100,12,.34)');
    pen.area(g, [...lo, ...hi.slice().reverse()], 'rgba(35,96,196,.26)');
    pen.line(g, lo, BT, 2);
    pen.line(g, [[X(0), base - tot * k], [X(T), base - tot * k]], '#c9d2dc', 2, [5, 5]);
    pen.line(g, hi, INK, small ? 3 : 5);
    for (let t = 0; t <= T; t += by) pen.text(g, t + by > T ? `${t} fs` : `${t}`, X(t) + (t + by > T ? (small ? 6 : 10) : 0), y1 + (small ? 11 : 16), small ? 13 : 14, {halo: 0, c: C.soft, al: t + by > T ? 'right' : 'center'});
    pen.text(g, `평균 에너지 ${num(tot, 2)} eV`, (cx + cr) / 2, y0 + (small ? 14 : 24), px, {halo: 0, w: 600, c: INK});
    const yl = y0 + (small ? 34 : 50), q = small ? [['운동', BT], ['위치', EL]] : [['운동 에너지', BT], ['위치 에너지', EL]];
    q.forEach(([t, c], i) => { const x = mix(cx, cr, small ? .2 + i * .42 : .2 + i * .36); pen.box(g, x - (small ? 6 : 9), yl - 5, 10, 10, 2, c); pen.text(g, t, x + (small ? 8 : 8), yl, px, {al: 'left', halo: 0, c}); });
  };

  const draw1 = (g, w, h, m) => {
    const {s, b, ui, small, fs} = m, G = G1(m), {lx, lr, Y, yT, yB} = G, L = ui.ask ? {u: still ? 0 : key(m.t, [[0, 0], [.6, 0], [2.2, 14], [2.8, 14], [3.8, 0], [4.2, 0]])} : ui.play === 0 ? {u: 0} : lap(m, T1, 5, 2.4, ui.once), u = ui.meas ? T1 : L.u;
    const now = M.xMean(s.p, s.F, u), sd = M.width(s.w, u), pn = M.pMean(s.p, s.F, u), rB = small ? 6 : 11, bx0 = lx + (small ? 14 : 30);
    plates(g, m, G, s.F > 1e-4);
    const two = ui.two || ui.wid, bx = two ? lx + 4 : lx + (small ? 34 : 66), ww = (two ? (lr - lx) / 2 - 8 : lr - bx - 8), kx = ww * .92 / .266, hy = yT + (small ? 11 : 18), px = small ? 13 : 15;
    if (two) {
      const q = ui.two ? [{...s, F: 0}, s] : [b, s], X = frame(g, m, G, T1, 50), cs = [INK, EL];
      q.forEach((e, i) => {
        const x = bx + i * (lr - lx) / 2, c = M.xMean(e.p, e.F, u), d = M.width(e.w, u);
        pen.line(g, [[x, yT], [x, yB]], '#c3ccd6', 1.4);
        cloud(g, G, x, kx, c, d, cs[i]);
        pen.line(g, [[x, Y(c)], [x + M.bell(0, 0, d) * kx, Y(c)]], cs[i], 2);
        pen.span(g, x + ww * .9, Y(c + d), x + ww * .9, Y(c - d), WD, small ? 2 : 3.2, small ? 3 : 6);
        trail(g, m, G, X, e, u, cs[i], {lw: small ? (i ? 2.4 : 5) : (i ? 3.4 : 8)});
        pen.dot(g, X(u), Y(c), small ? 3.5 : 6, cs[i]);
      });
      const t = ui.two ? ['힘 없음', '힘 있음'] : [`처음 ${trim(b.w)} nm`, `처음 ${trim(s.w)} nm`];
      q.forEach((e, i) => pen.text(g, small && !ui.two ? `${trim(e.w)} nm` : t[i], bx + (i + .5) * (lr - lx) / 2 - 4, hy, px, {c: cs[i], w: 600, halo: 4}));
      const lab = i => `${small ? '' : t[i] + ' '}폭 ${num(M.width(q[i].w, u))} nm`;
      pen.chip(g, lab(0), G.cx + (small ? 4 : 14), G.y0 + (small ? 14 : 24), small ? 13 : 16, {al: 'left', c: cs[0]});
      pen.chip(g, lab(1), G.cx + (small ? 4 : 14), ui.two ? G.y1 - (small ? 14 : 24) : G.y0 + (small ? 39 : 60), small ? 13 : 16, {al: 'left', c: cs[1]});
      if (!small || ui.wid) slow(g, m, L, G.cr - (small ? 4 : 14), ui.two ? G.y0 + 24 : G.y1 - (small ? 14 : 22));
      return;
    }
    pen.line(g, [[bx, yT], [bx, yB]], '#c3ccd6', 1.4);
    if (ui.meas) {
      /* 똑같이 준비한 전자 240개를 하나씩 재기 */
      const Z = seeds(), c = now, tt = still ? 99 : m.t % 9.2, n = clamp(floor(240 * (clamp((tt - .3) / 6, 0, 1)) ** 1.7), 1, 240), bw = 1, cnt = {}; let sum = 0; const av = [];
      for (let i = 0; i < n; i++) { const v = c + Z[i] * sd; sum += v; av.push(sum / (i + 1)); const k = floor(v / bw); cnt[k] = (cnt[k] || 0) + 1; }
      for (const k in cnt) { const len = cnt[k] / 240 * kx / bw, y = Y(+k + 1); pen.box(g, bx, y + .8, len, max(1, G.k * bw - 1.6), 1.5, 'rgba(35,96,196,.42)'); }
      cloud(g, G, bx, kx, c, sd, EL, {fill: 0});
      const v = c + Z[n - 1] * sd; pen.dot(g, bx0, Y(v), small ? 4.5 : 8, EL);
      if (n < 240) pen.line(g, [[bx0 + 8, Y(v)], [bx - 1, Y(v)]], EL, 1.4, [3, 3]);
      const X0 = G.cx + (small ? 10 : 26), XX = i => X0 + (G.cr - X0 - (small ? 12 : 24)) * i / 240;
      card(g, G.cx, G.y0, G.cr - G.cx, G.y1 - G.y0, small ? 8 : 12);
      pen.line(g, [[X0, Y(c)], [XX(240), Y(c)]], '#9aa6b3', 1.6, [6, 5]);
      pen.line(g, [[X0, yT], [X0, yB]], '#c3ccd6', 1.4);
      pen.line(g, av.map((a, i) => [XX(i + 1), Y(a)]), EL, small ? 2.4 : 4); pen.dot(g, XX(n), Y(av[n - 1]), small ? 4 : 7, EL);
      pen.text(g, small ? '지금까지의 평균' : '지금까지 잰 자리의 평균', (G.cx + G.cr) / 2, G.y0 + (small ? 14 : 24), px, {halo: 0, c: EL, w: 600});
      pen.chip(g, `${n}번 평균 ${sg(av[n - 1])} nm`, (G.cx + G.cr) / 2, G.y1 - (small ? 18 : 34), small ? 13 : fs, {c: EL});
      for (const i of [0, 120, 240]) pen.text(g, i === 240 ? '240번' : `${i}`, XX(i) + (i === 240 ? 8 : 0), G.y1 + (small ? 11 : 16), small ? 13 : 14, {halo: 0, c: C.soft, al: i === 240 ? 'right' : 'center'});
      pen.text(g, '한 번 잰 자리', bx0 - 4, hy, px, {c: EL, halo: 4, w: 600, al: 'left'});
      return;
    }
    const q = ui.ask ? 0 : now;
    cloud(g, G, bx, kx, ui.ask ? 0 : now, ui.ask ? s.w : sd, EL);
    if (!ui.noball) { const y = Y(now); pen.line(g, [[bx0 + rB, y], [bx - 1, y]], 'rgba(179,79,5,.55)', 1.6, [4, 4]); }
    pen.line(g, [[bx, Y(q)], [bx + M.bell(0, 0, ui.ask ? s.w : sd) * kx, Y(q)]], EL, small ? 2 : 3);
    const ax = bx + M.bell(0, 0, ui.ask ? s.w : sd) * kx;
    if (!ui.noball) ballAt(g, bx0, Y(now), rB);
    if (ui.pa && abs(pn) > .12) pen.arrow(g, ax + (small ? 7 : 16), Y(now), ax + (small ? 7 : 16), Y(now) - pn * (small ? 9 : 20), MO, small ? 3.6 : 6);
    if (ui.fa) { const y = Y(now), l = s.F * (small ? 420 : 760); pen.arrow(g, bx0, y + rB - 1, bx0, y + rB + l, FO, small ? 3 : 5); pen.arrow(g, bx + (small ? 7 : 14), y, bx + (small ? 7 : 14), y + l + rB, FO, small ? 3 : 5); }
    if (!ui.noball) pen.text(g, '공', bx0, hy, px, {c: BT, w: 600, halo: 4});
    pen.text(g, small ? '묶음' : '파동 묶음', bx + (small ? 6 : 12), hy, px, {c: EL, w: 600, halo: 4, al: 'left'});
    if (ui.mom) { momentum(g, m, G, s, u); return; }
    const X = frame(g, m, G, T1, 50), tt = G.y0 + (small ? 14 : 24);
    if (ui.gh) trail(g, m, G, X, b, T1, GREY, {band: 0, dash: [7, 6], lw: small ? 2 : 3});
    if (ui.ask) {
      const P = []; for (let i = 0; i <= 50; i++) P.push([X(i * 2), Y(M.xMean(s.p, s.F, i * 2))]);
      pen.line(g, P, 'rgba(217,100,12,.5)', small ? 2 : 3, [7, 6]); ballAt(g, X(u), Y(now), small ? 4.5 : 8);
      pen.chip(g, small ? '공의 길' : '공이 가는 길', X(50), Y(high(s)) - (small ? 17 : 28), small ? 13 : 16, {c: BT});
      return;
    }
    trail(g, m, G, X, s, u, EL);
    if (ui.goal) { const y = Y(0), x = X(T1); pen.line(g, [[x - (small ? 12 : 22), y], [x + (small ? 6 : 12), y]], WD, small ? 4 : 7); pen.chip(g, '여기로', x - (small ? 14 : 26), y - (small ? 17 : 28), small ? 13 : 16, {al: 'right', c: WD}); }
    if (ui.slope) {
      for (let t = 20; t <= u + .01; t += 20) { const a = Y(M.xMean(s.p, s.F, t - 20)), c = Y(M.xMean(s.p, s.F, t)); pen.line(g, [[X(t - 20), a], [X(t), a], [X(t), c]], MO, small ? 1.6 : 2.4, [5, 4]); pen.dot(g, X(t), c, small ? 3.5 : 6, EL); }
      pen.chip(g, small ? '20 fs에 7.0 nm' : '20 fs마다 7.0 nm씩', G.cr - (small ? 6 : 16), G.y1 - (small ? 17 : 32), small ? 13 : fs, {al: 'right', c: MO});
      if (!small) slow(g, m, L, G.cx + 16, tt, 'left');
      return;
    }
    if (!ui.noball) dots(g, m, G, X, s, u); else pen.dot(g, X(u), Y(now), small ? 4 : 7, EL);
    pen.chip(g, `${num(u)} fs 뒤 ${sg(now)} nm`, G.cx + (small ? 4 : 14), tt, small ? 13 : 16, {al: 'left', c: EL});
    if (!(small && XE(s) < -8)) slow(g, m, L, G.cr - (small ? 5 : 14), G.y1 - (small ? 13 : 20));
  };
  /* 바꿔 보기의 손잡이: 처음 운동량 화살표의 끝 */
  const grip = m => { const G = G1(m), y = G.Y(0); return {x: G.lr - (m.small ? 16 : 34), y, k: m.small ? 17 : 34, G}; };

  const one = {
    k: '고른 힘', nick: '고른 힘을 받는 묶음', s: {F: .06, p: 3, w: 2}, b: {F: .06, p: 3, w: 2}, act: 'F', cols: '1fr 1.1fr 1.15fr',
    n: {
      F: {i: 1, at: [0, 0], n: '힘', u: 'eV/nm', min: 0, max: .08, step: .01, d: 2, c: FO},
      p: {i: 1, at: [0, 1], n: '처음 운동량', u: 'eV·fs/nm', min: 0, max: 3, step: .5, d: 1, c: '#6d4ba8'},
      w: {i: 1, at: [1, 1], n: '처음 폭', u: 'nm', min: 1.5, max: 4, step: .5, d: 1, c: '#2b7f86'},
      P: {at: [1, 0], n: '평균 운동량', u: 'eV·fs/nm', d: 1, c: MO, f: PE, tag: () => '', lo: () => -8, hi: () => 4, e: s => `${tint('#6d4ba8', num(s.p, 1))} − ${tint(FO, num(s.F, 2))} × 100 fs`},
      X: {at: [2, 0], n: '가운데 자리', u: 'nm', d: 1, c: EL, f: XE, tag: () => '', e: s => `(${tint('#6d4ba8', num(s.p, 1))} ${PE(s) < -.04 ? '−' : '+'} ${tint(MO, num(abs(PE(s)), 1))}) ÷ 2 ÷ 5.69 × 100`},
      W: {at: [2, 1], n: '퍼진 폭', u: 'nm', d: 1, c: WD, f: WE, e: s => `${tint('#2b7f86', num(s.w, 1))} × √(1 + ${num((M.HB * T1 / (2 * M.ME * s.w * s.w)) ** 2, 2)})`},
    },
    l: [['F', 'P', '100 fs 동안 민 만큼'], ['p', 'P'], ['P', 'X', '질량으로 나눠 쌓기'], ['w', 'W', '힘과 상관없이']],
    touch(m) { m.mem.own = 1; m.t = m.ui.goal ? 0 : -1.6; },
    enter(m) { m.mem.own = 0; },
    knobs(m) { if (!m.ui.kn) return []; const q = grip(m); return [{id: 'p', x: q.x, y: q.y - m.s.p * q.k - (m.small ? 8 : 12), r: m.small ? 28 : 34}]; },
    pull(m, id, x, y) { const q = grip(m); m.mem.own = 1; m.set({p: clamp(round((q.y - y - (m.small ? 8 : 12)) / q.k * 2) / 2, 0, 3)}, 'p'); m.t = -1.6; },
    steps: [
      {
        k: '예상', h: '퍼져 가는 파동 묶음도<br>던진 공처럼 떨어질까요?', p: '위아래 금속판이 전자를 아래로 고르게 당겨요. 주황 공은 전자와 질량도, 처음 운동량도, 받는 힘도 같은 점이에요. 파란 넓이는 전자를 찾을 확률이고, 시간이 지나면 퍼져요. 100 fs 뒤 이 묶음의 가운데는 어디일까요?',
        s: {F: .06, p: 3, w: 2}, show: [], fix: 1, ui: {ask: 1}, ask: ['공보다 덜 떨어져 위에', '공과 똑같은 자리', '공보다 더 떨어져 아래'],
        a: {h: '퍼지면서도 가운데는<br>공과 똑같이 가요', show: ['X', 'W'], ui: {}, p: ['퍼지는 몫이 위로도 아래로도 똑같아서 가운데를 밀어 올리지 못해요.', '맞아요. 폭은 2 nm에서 3.5 nm로 퍼졌는데 가운데는 공을 놓치지 않아요. 왜 그런지 한 고리씩 볼까요?', '퍼지는 몫이 아래로만 가지는 않아요. 위로도 똑같이 퍼져서 가운데는 그대로예요.']},
        go: '왜 똑같을까요?',
      },
      {
        k: '가운데', h: '가운데는 여러 번 잰<br>자리의 평균이에요', p: '전자를 한 번 재면 아무 데서나 점 하나로 나와요. 똑같이 준비한 전자를 하나씩 240번 재면 평균이 한 자리로 모여요. 이 평균을 <b>기댓값</b> ⟨x⟩라고 해요.',
        s: {F: .06, p: 3, w: 2}, show: ['X'], lit: ['X'], fix: 1, ui: {meas: 1},
      },
      {
        k: '빠르기', h: '가운데는 평균 운동량을<br>질량으로 나눈 만큼 빨라요', p: '힘을 꺼 봤어요. 평균 운동량이 2로 그대로라 가운데는 20 fs마다 7.0 nm씩 고르게 가요. 2 ÷ 5.69 × 20 = 7.0이에요. 5.69는 전자의 질량(eV·fs²/nm²)이에요.',
        s: {F: 0, p: 2, w: 2}, show: ['P', 'X'], lit: ['p', 'P', 'X'], fix: 1, ui: {slope: 1, pa: 1},
      },
      {
        k: '힘', h: '힘은 평균 운동량을<br>1 fs마다 똑같이 바꿔요', p: '힘 0.06은 1 fs마다 운동량을 0.06씩 아래쪽으로 옮겨요. 100 fs면 6이니 +3이 −3이 돼요. 운동량의 모양은 통째로 밀려갈 뿐 넓어지지 않아요.',
        s: {F: .06, p: 3, w: 2}, show: ['P'], lit: ['F', 'p', 'P'], fix: 1, ui: {mom: 1, pa: 1, fa: 1},
      },
      {
        k: '퍼짐', h: '힘이 있든 없든<br>똑같이 퍼져요', p: '묶음에는 조금 빠른 쪽과 조금 느린 쪽이 처음부터 섞여 있어서 벌어져요. 고른 힘은 둘을 똑같이 밀어 그 차이를 바꾸지 못해요. 초록 자의 길이를 견줘 보세요.',
        s: {F: .04, p: 1, w: 2}, show: ['W'], lit: ['w', 'W'], fix: 1, ui: {two: 1},
      },
      {
        k: '합치기', h: '힘이 운동량을, 운동량이<br>자리를 바꿔 포물선이 돼요', p: '운동량은 +3에서 −3으로 고르게 줄고, 가운데는 50 fs 동안 올라갔다가 내려와 100 fs에 제자리예요. 던진 공의 포물선 그대로예요. 옅은 띠는 퍼진 폭이에요.',
        s: {F: .06, p: 3, w: 2}, fix: 1, ui: {pa: 1, fa: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `100 fs 뒤 가운데는<br>${abs(XE(s)) < .05 ? '처음 자리예요' : `${num(abs(XE(s)), 1)} nm ${XE(s) > 0 ? '위' : '아래'}예요`}`, p: '자주색 손잡이로 처음 운동량을 바꿔 보세요. 처음 폭을 바꾸면 띠만 달라지고 가운데 길은 그대로예요. <b>d⟨x⟩/dt = ⟨p⟩/m, d⟨p⟩/dt = ⟨F⟩</b>',
        s: {F: .05, p: 3, w: 2}, b: {F: .06, p: 3, w: 2}, ui: {gh: 1, kn: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '100 fs 뒤 묶음의<br>평균 운동량은 얼마일까요?', p: '처음 평균 운동량은 위로 3 eV·fs/nm, 힘은 아래로 0.04 eV/nm예요.',
            s: {F: .04, p: 3, w: 2}, b: {F: .04, p: 3, w: 2}, show: [], fix: 1, ui: {ask: 1}, after: {ask: 0, mom: 1, pa: 1, fa: 1}, then: m => { m.t = 0; }, ask: ['위로 3', '아래로 1', '아래로 4'], ok: 1,
            yes: '맞았어요. 아래로 1이에요', yp: '힘 × 시간 = 0.04 × 100 = 4만큼 아래로 바뀌어요. 3 − 4 = −1이에요. 75 fs에 0을 지나요.',
            why: ['힘이 없을 때의 값이에요. 힘은 1 fs마다 운동량을 0.04씩 바꿔요.', '', '바뀐 양만 센 값이에요. 처음에 위로 가던 운동량도 더해야 해요.'],
          },
          {
            h: '처음 폭만 절반으로 줄이면<br>100 fs 뒤 가운데는 어디일까요?', p: '처음 폭이 4 nm인 묶음과 2 nm인 묶음을 같은 운동량으로 던져요. 좁은 묶음이 더 빨리 퍼져요.',
            s: {F: .04, p: 3, w: 2}, b: {F: .04, p: 3, w: 4}, act: 'w', show: [], fix: 1, ui: {wid: 1, play: 0}, after: {play: 1}, then: m => { m.t = 0; }, ask: ['더 위에', '똑같은 자리', '더 아래에'], ok: 1,
            yes: '맞았어요. 똑같은 자리예요', yp: '평균 운동량과 평균 힘이 같으니 가운데의 길도 같아요. 처음 폭은 퍼지는 빠르기만 바꿔요. ⟨x⟩ = (3 × 100 − 0.04 × 100² ÷ 2) ÷ 5.69 = 17.6 nm예요.',
            why: ['빨리 퍼지는 것은 맞지만 위아래로 똑같이 퍼져요.', '', '빨리 퍼지는 것은 맞지만 위아래로 똑같이 퍼져요.'],
          },
          {
            h: '100 fs에 가운데가<br>처음 자리로 오게 하세요', p: '처음 평균 운동량은 위로 2 eV·fs/nm예요. 힘을 정하고 던져 보세요.',
            s: {F: .02, p: 2, w: 2}, b: {F: .02, p: 2, w: 2}, show: [], fix: ['p', 'w'], ui: {goal: 1, play: 0}, btn: '던지기', throw: m => { m.ui.play = 1; m.ui.once = 1; m.t = .4; return 5.5; }, after: {play: 1, once: 0},
            ok: m => abs(m.s.F - .04) < .004, yes: '맞았어요. 0.04 eV/nm예요', yp: '제자리로 오려면 운동량이 +2에서 −2로 뒤집혀야 해요. 100 fs에 4가 바뀌니 4 ÷ 100 = 0.04예요. 전자의 질량도, 묶음의 폭도 필요 없어요.',
            no: m => { const x = XE(m.s); m.ui.play = 0; m.ui.once = 0; return x > 0 ? `아직 ${num(x, 1)} nm 위에 있어요. 더 세게 당겨 보세요.` : `${num(-x, 1)} nm 아래로 지나쳤어요. 조금 약하게 당겨 보세요.`; },
          },
        ],
      },
    ],
    draw: draw1,
  };

  Flow.add('X52-03', {parts: [one]});
})();
