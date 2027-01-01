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
    const lo = min(0, ...L.map(XE)) - 12, hi = max(0, ...L.map(high)) + (small ? 20 : 17), k = (yB - yT) / (hi - lo), W = x1 - x0, lw = W * (wide || (small ? .46 : .44)), tick = small ? 32 : 44, lx = x0 + tick;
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
    const two = ui.two || ui.wid, bx = two ? lx + 4 : lx + (small ? 34 : 66), ww = (two ? (lr - lx) / 2 - 8 : lr - bx - 8 - (ui.kn ? (small ? 26 : 60) : 0)), kx = ww * .92 / .266, hy = yT + (small ? 11 : 18), px = small ? 13 : 15;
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
      const lab = i => `${small ? '' : t[i] + ' '}폭 ${num(M.width(q[i].w, u), 1)} nm`;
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
    if (ui.pa && abs(pn) * (small ? 9 : 20) > 7) pen.arrow(g, ax + (small ? 7 : 16), Y(now), ax + (small ? 7 : 16), Y(now) - pn * (small ? 9 : 20), MO, small ? 3.6 : 6);
    if (ui.fa) { const y = Y(now), l = s.F * (small ? 420 : 760); pen.arrow(g, bx0, y + rB - 1, bx0, y + rB + l, FO, small ? 3 : 5); pen.arrow(g, bx + (small ? 7 : 14), y, bx + (small ? 7 : 14), y + l + rB, FO, small ? 3 : 5); }
    if (ui.kn) { const k = grip(m), c = '#6d4ba8', v = s.p * k.k; if (v > 3) pen.arrow(g, k.x, k.y, k.x, k.y - v, c, small ? 3.6 : 6); pen.dot(g, k.x, k.y, small ? 3 : 5, c); pen.knob(g, k.x, k.y - v - (small ? 8 : 12), c, 'y', m.hot === 'p' || m.hold === 'p', small ? 10 : 13); if (!small) pen.text(g, '처음 운동량', k.x + 24, k.y + 20, 14, {c, w: 600, al: 'right', halo: 4}); }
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
    if (ui.goal) { const y = Y(0), x = X(T1); pen.line(g, [[x - (small ? 12 : 22), y], [x + (small ? 6 : 12), y]], WD, small ? 4 : 7); if (ui.play === 0) pen.chip(g, '여기로', x - (small ? 14 : 26), y - (small ? 17 : 28), small ? 13 : 16, {al: 'right', c: WD}); }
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
  /* 바꿔 보기의 손잡이: 처음 운동량 화살표의 끝. 자리 축은 값에 따라 늘고 줄어서 화살표는 화면의 정해진 곳에 둔다 */
  const grip = m => { const G = G1(m), y = G.y1 - (m.small ? 34 : 74); return {x: G.lr - (m.small ? 16 : 34), y, k: m.small ? 17 : 34, G}; };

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
        k: '예상', h: '퍼져 가는 파동 묶음도<br>던진 공처럼 떨어질까요?', p: '위아래 금속판이 전자를 아래로 고르게 당겨요(위아래 움직임만 봐요). 주황 공은 전자와 질량도, 처음 운동량도, 받는 힘도 같은 점이에요. 파란 넓이는 전자를 찾을 확률이고, 시간이 지나면 퍼져요. 100 fs 뒤 이 묶음의 가운데는 어디일까요?',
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
    draw(g, w, h, m) { room(g, w, h, m); draw1(g, w, h, m); },
  };

  /* ── 2. 골짜기 속의 묶음 ── */
  const T2 = 180, FM = s => abs(M.meanForce0(round(s.q), M.X0, s.w)), GAP = s => M.gap(round(s.q), s.w), HALF = 88, half = w => clamp(round(w * 2) / 2, 1, 2.5);
  const SOIL = '#e6d8ba', RIM = '#a98a4e', WIDE = '#7a5bb5';
  const shot = (r, t) => { const u = clamp(t / M.TM * M.NF, 0, M.NF), i = min(M.NF - 1, floor(u)), k = u - i, a = r.D[i], b = r.D[i + 1]; return j => a[j] + (b[j] - a[j]) * k; };
  const stat = (r, t, n) => { const u = clamp(t / M.TM * M.NF, 0, M.NF), i = min(M.NF - 1, floor(u)); return mix(r.A[i][n], r.A[i + 1][n], u - i); };
  const G2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 22 : 40), W = x1 - x0, vr = x0 + W * (small ? .52 : .55), R = 10.6;
    const X = v => (x0 + vr) / 2 + v / R * (vr - x0) / 2, yb = y0 + (y1 - y0) * .55, bot = y1 - (small ? 4 : 10), vk = (bot - yb - (small ? 6 : 12)) / M.pot(1, 9.4);
    const cx = vr + (small ? 10 : 26), cr = x1 - (small ? 2 : 6), lo = -8.6, hi = 8.6, k = (y1 - y0 - (small ? 26 : 46)) / (hi - lo), ym = (y0 + y1) / 2 + (small ? 9 : 16);
    return {x0, x1, y0, y1, vr, X, yb, bot, vk, cx, cr, Y: v => ym - v * k, yV: (q, v) => max(y0 + (small ? 30 : 50), bot - M.pot(q, v) * vk)};
  };
  /* 누운 자리 축 위에 선 |ψ|² */
  const pile = (g, X, base, r, t, kh, col) => { const f = shot(r, t), P = []; for (let j = 0; j < M.NX; j++) if (abs(M.xs[j]) <= 10.5) P.push([X(M.xs[j]), base - f(j) * kh]); pen.area(g, [[P[0][0], base], ...P, [P[P.length - 1][0], base]], col + '55'); pen.line(g, P, col, 2); };
  const mark = (g, x, y, r, c) => pen.area(g, [[x, y], [x - r, y + r * 1.5], [x + r, y + r * 1.5]], c);
  const valley = (g, m, G, q, r, t, o = {}) => {
    const {small, fs} = m, {x0, vr, y0, y1, X, yb, bot} = G, px = small ? 13 : 15;
    card(g, x0, y0, vr - x0, y1 - y0, small ? 8 : 12);
    const P = []; for (let i = 0; i <= 120; i++) { const v = -10.6 + 21.2 * i / 120; P.push([X(v), G.yV(q, v)]); }
    g.save(); g.beginPath(); g.roundRect(x0, y0, vr - x0, y1 - y0, small ? 8 : 12); g.clip();
    pen.area(g, [[x0, y1], ...P, [vr, y1]], SOIL); pen.line(g, P, RIM, small ? 2.4 : 4);
    g.restore();
    pen.line(g, [[X(q ? -9.35 : -10.1), yb], [X(q ? 9.35 : 10.1), yb]], '#9aa6b3', 1.5);
    const c = M.at(r.C.X, t), xm = stat(r, t, 'x'), R = small ? 6 : 11, by = G.yV(q, c) - R, kh = (yb - y0 - (small ? 42 : 74)) / r.peak;
    pile(g, X, yb, r, t, kh, EL);
    pen.line(g, [[X(c), by - R], [X(c), yb]], 'rgba(179,79,5,.6)', 1.6, [4, 4]);
    pen.line(g, [[X(xm), yb], [X(xm), yb - (small ? 22 : 40)]], EL, small ? 2.4 : 4);
    ballAt(g, X(c), by, R); pen.dot(g, X(c), yb, small ? 3.5 : 6, BALL); pen.dot(g, X(xm), yb - (small ? 22 : 40), small ? 3.5 : 6, EL);
    pen.text(g, small ? '묶음의 가운데' : '파란 막대: 묶음의 가운데', x0 + (small ? 7 : 16), y0 + (small ? 13 : 22), px, {al: 'left', c: EL, halo: 0, w: 600});
    if (!small) pen.text(g, '주황 공: 같은 힘을 받는 점', vr - 16, y0 + 22, px, {al: 'right', c: BT, halo: 0, w: 600});
    if (o.gap !== 0 && abs(c - xm) > .5) pen.span(g, X(xm), yb + (small ? 0 : 0), X(c), yb, FO, small ? 2.4 : 4, small ? 4 : 7);
    return {c, xm};
  };
  const axes2 = (g, m, G, T, by, name) => {
    const {small} = m, {cx, cr, y0, y1, Y} = G, px = small ? 13 : 14, l = small ? 26 : 50;
    card(g, cx, y0, cr - cx, y1 - y0, small ? 8 : 12);
    const X = t => cx + l + (cr - cx - l - (small ? 9 : 24)) * t / T;
    for (const v of [-6, 0, 6]) { pen.line(g, [[X(0), Y(v)], [X(T), Y(v)]], v ? '#e4e9ef' : '#bcc7d3', v ? 1.2 : 1.5); pen.text(g, v ? num(v) : '0', X(0) - (small ? 7 : 14), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (let t = 0; t <= T; t += by) pen.text(g, t + by > T ? `${t} fs` : `${t}`, X(t) + (t + by > T ? (small ? 6 : 12) : 0), y1 + (small ? 11 : 16), px, {halo: 0, c: C.soft, al: t + by > T ? 'right' : 'center'});
    pen.text(g, name || (small ? '자리 (nm)' : '자리와 시간 (nm)'), cx + (small ? 7 : 16), y0 + (small ? 13 : 22), px, {al: 'left', halo: 0, c: C.soft, w: 600});
    return X;
  };
  const curve = (g, X, Y, f, u, c, w, dash) => { const P = [], n = max(2, Math.ceil(u / 1.5)); for (let i = 0; i <= n; i++) P.push([X(u * i / n), Y(f(u * i / n))]); if (u > 0) pen.line(g, P, c, w, dash); };
  const both = (g, m, G, r, u, o = {}) => {
    const {small} = m, X = axes2(g, m, G, T2, small ? 90 : 60), {Y} = G;
    if (o.gh) curve(g, X, Y, t => stat(o.gh, t, 'x'), T2, GREY, small ? 2 : 3, [7, 6]);
    curve(g, X, Y, t => stat(r, t, 'x'), u, EL, small ? 4 : 7);
    curve(g, X, Y, t => M.at(r.C.X, t), u, BALL, small ? 2 : 3);
    pen.dot(g, X(u), Y(stat(r, u, 'x')), small ? 4 : 7, EL); ballAt(g, X(u), Y(M.at(r.C.X, u)), small ? 4 : 7);
  };
  /* 되돌리는 힘의 크기와 자리. 가운데에서 d 만큼 가까운 쪽과 먼 쪽을 짝지어 평균 낸다 */
  const pairs = (g, m, q, s) => {
    const {w, h, A, small, fs} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 22 : 40), px = small ? 13 : 15, mx = q ? .25 : .125;
    card(g, x0, y0, x1 - x0, y1 - y0, small ? 8 : 12);
    const l = small ? 40 : 66, X = v => x0 + l + (x1 - x0 - l - (small ? 12 : 30)) * v / 10.4, base = y1 - (small ? 4 : 8), k = (base - y0 - (small ? 26 : 44)) / mx, Y = f => base - f * k, F = v => abs(M.force(q, v)), c = M.X0;
    const t = still ? 5.4 : m.t, d = q ? key(t, [[0, .3], [.5, .3], [3.6, 3.4], [7.4, 3.4], [8.4, .3]]) : key(t, [[0, .3], [.5, .3], [3.2, 3.8], [4.4, 3.8], [7, .3], [7.4, .3]]), on = q ? key(t, [[0, 0], [3.7, 0], [4.4, 1], [7.2, 1], [7.6, 0], [8.4, 0]]) : 0;
    for (const f of q ? [.1, .2] : [.05, .1]) { pen.line(g, [[X(0), Y(f)], [X(10.4), Y(f)]], '#e9edf3', 1.2); pen.text(g, trim(f, 2), X(0) - (small ? 4 : 9), Y(f), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [0, 2, 4, 6, 8, 10]) pen.text(g, v === 10 ? '10 nm' : `${v}`, X(v), y1 + (small ? 11 : 16), px, {halo: 0, c: C.soft, al: v === 10 ? 'center' : 'center'});
    /* 밑에 깐 확률 */
    const D = [], kh = (base - y0) * .3 / M.bell(0, 0, s.w); for (let i = 0; i <= 80; i++) { const v = 10.4 * i / 80; D.push([X(v), base - M.bell(v, c, s.w) * kh]); }
    pen.area(g, [[X(0), base], ...D, [X(10.4), base]], 'rgba(35,96,196,.18)'); pen.line(g, D, 'rgba(35,96,196,.55)', 1.6);
    for (const v of [c - d, c + d]) pen.line(g, [[X(v), base], [X(v), base - M.bell(v, c, s.w) * kh]], EL, small ? 4 : 8);
    pen.line(g, [[X(0), base], [X(10.4), base]], '#9aa6b3', 1.6); pen.line(g, [[X(0), base], [X(0), y0 + (small ? 24 : 40)]], '#9aa6b3', 1.6);
    const P = []; for (let i = 0; i <= 100; i++) { const v = 10.4 * i / 100; if (F(v) <= mx) P.push([X(v), Y(F(v))]); } pen.line(g, P, FO, small ? 3 : 5);
    const a = [X(c - d), Y(F(c - d))], b = [X(c + d), Y(F(c + d))], M2 = [X(c), mix((a[1] + b[1]) / 2, Y(FM(s)), on)];
    g.save(); g.globalAlpha = 1 - .85 * on;
    pen.line(g, [a, b], MO, small ? 2 : 3, [6, 5]); pen.dot(g, a[0], a[1], small ? 4 : 7, MO); pen.dot(g, b[0], b[1], small ? 4 : 7, MO);
    g.restore();
    if (q && d > .8) pen.line(g, [[X(c), Y(F(c))], M2], MO, small ? 2 : 3.4);
    pen.dot(g, X(c), Y(F(c)), small ? 5 : 8, BALL); pen.dot(g, M2[0], M2[1], small ? 4 : 6.5, MO);
    pen.text(g, '되돌리는 힘 (eV/nm)', x0 + (small ? 7 : 16), y0 + (small ? 13 : 22), px, {al: 'left', halo: 0, c: FO, w: 600});
    if (q) {
      const fm = FM(s); g.save(); g.globalAlpha = on;
      if (on > .01) { pen.line(g, [[X(0), Y(fm)], [X(c), Y(fm)]], MO, small ? 2.4 : 4); pen.line(g, [[X(0), Y(.06)], [X(c), Y(.06)]], BALL, small ? 2.4 : 4);
        pen.chip(g, `평균 힘 ${num(fm, 3)}`, X(small ? .25 : .4), Y(fm) - (small ? 16 : 24), small ? 13 : fs, {al: 'left', c: MO}); pen.chip(g, small ? `가운데 힘 0.060` : `가운데에서의 힘 0.060`, X(small ? .25 : .4), Y(.06) + (small ? 15 : 24), small ? 13 : fs, {al: 'left', c: BT}); }
      g.restore();
    } else { pen.line(g, [[X(0), Y(.06)], [X(c) - (small ? 6 : 10), Y(.06)]], MO, small ? 2 : 3, [6, 5]); pen.chip(g, small ? '두 힘의 평균 0.060' : '양쪽 힘의 평균은 늘 0.060', X(small ? .4 : .8), Y(.06) - (small ? 17 : 30), small ? 13 : fs, {al: 'left', c: MO}); }
  };
  /* 좁은 묶음과 넓은 묶음을 위아래로 */
  const lanes = (g, m, G, q) => {
    const {small} = m, L = lap(m, HALF, 4.2, 3), u = L.u, rs = [M.run(q, 1), M.run(q, 2.5)], cs = [EL, WIDE], {x0, vr, y0, y1, X} = G, H = (y1 - y0) / 2, pk = max(rs[0].peak, rs[1].peak), px = small ? 13 : 15;
    card(g, x0, y0, vr - x0, y1 - y0, small ? 8 : 12);
    rs.forEach((r, i) => {
      const base = y0 + H * (i + 1) - (small ? 8 : 18), c = M.at(r.C.X, u), xm = stat(r, u, 'x');
      pile(g, X, base, r, u, (H - (small ? 34 : 62)) / pk, cs[i]);
      pen.line(g, [[x0 + 5, base], [vr - 5, base]], '#9aa6b3', 1.5);
      pen.line(g, [[X(xm), base], [X(xm), base - (small ? 18 : 34)]], cs[i], small ? 2.4 : 4);
      if (abs(c - xm) > .4) pen.line(g, [[X(xm), base], [X(c), base]], FO, small ? 3 : 5);
      ballAt(g, X(c), base, small ? 5 : 9); pen.dot(g, X(xm), base - (small ? 18 : 34), small ? 3.5 : 6, cs[i]);
      pen.text(g, `처음 폭 ${i ? '2.5' : '1'} nm`, x0 + (small ? 7 : 16), y0 + H * i + (small ? 13 : 24), px, {al: 'left', halo: 0, c: cs[i], w: 600});
    });
    const XX = axes2(g, m, G, 90, 30), {Y} = G;
    rs.forEach((r, i) => curve(g, XX, Y, t => stat(r, t, 'x'), u, cs[i], small ? 3 : 5));
    curve(g, XX, Y, t => M.at(rs[0].C.X, t), u, BALL, small ? 2 : 3, [6, 5]);
    rs.forEach((r, i) => pen.dot(g, XX(u), Y(stat(r, u, 'x')), small ? 4 : 7, cs[i])); ballAt(g, XX(u), Y(M.at(rs[0].C.X, u)), small ? 4 : 7);
    if (L.end) { pen.chip(g, `${num(M.gap(1, 1), 1)} nm`, XX(small ? 50 : 62), Y(-6), small ? 13 : 16, {al: 'right', c: EL}); pen.chip(g, `${num(M.gap(1, 2.5), 1)} nm`, XX(88), Y(small ? .8 : 0), small ? 13 : 16, {al: 'right', c: WIDE}); }
  };
  const draw2 = (g, w, h, m) => {
    const {s, b, ui, small} = m;
    room(g, w, h, m);
    if (ui.fall) {
      const o = Object.create(m, {s: {value: {F: .06, p: 3, w: 2}}, b: {value: {F: .06, p: 3, w: 2}}}), G = G1(o), e = o.s;
      draw1(g, w, h, o);
      if (ui.fall === 2) { const L = lap(m, T1, 5, 2.4), k0 = M.pWidth(2) ** 2 / (2 * M.ME); g.clearRect(G.cx - 2, G.y0 - 4, w - G.cx + 2, h - G.y0 + 4); pen.fade(g, G.cx - 14, 0, w - G.cx + 14, h, '#eef2f8', '#fbfcfe'); energy(g, m, G, T1, L.u, t => M.pMean(e.p, e.F, t) ** 2 / (2 * M.ME) + k0, t => e.F * M.xMean(e.p, e.F, t), e.p ** 2 / (2 * M.ME) + k0, 50); }
      return;
    }
    const q = round(s.q), G = G2(m);
    if (ui.pair) return pairs(g, m, q, s);
    if (ui.lanes) return lanes(g, m, G, q);
    const r = M.run(q, half(s.w)), L = ui.wait ? {u: still ? 0 : key(m.t, [[0, 0], [.5, 0], [1.9, 9], [2.4, 9], [3.6, 0], [4, 0]])} : lap(m, T2, 5.5, 2.2), u = L.u;
    valley(g, m, G, q, r, u, {gap: ui.en ? 0 : 1});
    if (!small || !ui.wait) slow(g, m, L, (G.x0 + G.vr) / 2, G.y1 + (small ? 11 : 17), 'center', 30);
    if (ui.en) energy(g, m, G, T2, u, t => stat(r, t, 'T'), t => stat(r, t, 'V'), r.E, small ? 90 : 60);
    else both(g, m, G, r, u, {gh: ui.gh && (b.q !== q || b.w !== half(s.w)) ? M.run(b.q, half(b.w)) : 0});
  };
  const two = {
    k: '휜 골짜기', nick: '골짜기에 놓은 묶음', s: {q: 1, w: 2}, b: {q: 1, w: 2}, act: 'w', cols: '1fr 1.2fr 1.1fr',
    n: {
      q: {i: 1, at: [0, 0], n: '골짜기 모양', opts: ['용수철', 'x⁴ 꼴'], short: ['x²', 'x⁴'], c: '#8a6a2c'},
      w: {i: 1, at: [0, 1], n: '처음 폭', u: 'nm', min: 1, max: 2.5, step: .5, d: 1, c: '#2b7f86'},
      M: {at: [1, .5], n: '놓은 순간 평균 힘', u: 'eV/nm', d: 3, c: MO, f: FM, lo: () => .05, hi: () => .1, tag: () => '', e: s => (round(s.q) ? `0.060 × (1 + 3 × ${tint('#2b7f86', num(s.w, 1))}² ÷ 6²)` : '0.01 × 6, 폭과 상관없음')},
      D: {at: [2, .5], n: '어긋난 거리', u: 'nm', d: 1, c: FO, f: GAP, lo: () => 0, hi: () => 4, tag: () => '', e: s => (round(s.q) ? '공이 반대쪽 끝에 닿을 때' : '언제나 0')},
    },
    l: [['q', 'M', '힘이 휜 정도'], ['w', 'M', '양쪽 힘의 차이'], ['M', 'D', '가운데에서의 힘과 다른 만큼']],
    touch(m) { m.mem.own = 1; m.t = .1; },
    enter(m) { m.mem.own = 0; },
    steps: [
      {
        k: '예상', h: '골짜기 모양이 바뀌어도<br>가운데는 공과 함께 갈까요?', p: '힘이 거리에 비례하는 용수철 골짜기에서는 묶음의 가운데와 공이 내내 함께 가요. 바닥이 더 평평하고 벽이 더 가파른 x⁴ 골짜기라면 어떨까요?',
        s: {q: 0, w: 2}, show: [], fix: 1, ui: {}, ask: ['이번에도 꼭 함께 간다', '점점 어긋난다', '묶음만 그 자리에 멈춘다'],
        a: {h: 'x⁴ 골짜기에서는<br>점점 어긋나요', s: {q: 1, w: 2}, show: ['D'], ui: {}, p: ['용수철에서는 맞았지요. 그런데 이 골짜기에서는 공이 반대쪽 끝에 닿을 때 벌써 2.5 nm 떨어져요.', '맞아요. 공이 반대쪽 끝에 닿을 때 벌써 2.5 nm 떨어져요. 무엇이 달라진 걸까요?', '멈추지는 않아요. 다만 공과 다른 길로 가서, 공이 반대쪽 끝에 닿을 때 2.5 nm 떨어져요.']},
        go: '무엇이 달라졌을까요?',
      },
      {
        k: '곧은 힘', h: '용수철에서는 먼 쪽이 센 만큼<br>가까운 쪽이 약해요', p: '묶음에서 가운데로부터 똑같이 떨어진 두 곳을 짝지어 봤어요. 힘 그래프가 곧아서 두 힘의 평균은 언제나 가운데에서의 힘이에요. 아무리 넓게 퍼져도 그래요.',
        s: {q: 0, w: 2}, show: ['M'], lit: ['q', 'M'], fix: 1, ui: {pair: 1},
      },
      {
        k: '휜 힘', h: '힘 그래프가 휘면<br>평균 힘이 더 세져요', p: '먼 쪽은 훨씬 세지는데 가까운 쪽은 조금만 약해져요. 그래서 평균이 곡선 위로 떠요. 가운데에서의 힘은 0.060인데 종 모양 묶음 전체의 평균 힘은 0.080이에요.',
        s: {q: 1, w: 2}, show: ['M'], lit: ['q', 'w', 'M'], fix: 1, ui: {pair: 1},
      },
      {
        k: '어긋남', h: '공은 한 점의 힘을,<br>묶음은 평균 힘을 받아요', p: '평균 힘이 더 세서 묶음의 가운데가 먼저 출발해요. 조금 뒤에는 힘이 저마다 달라 묶음이 흩어지고, 가운데는 공처럼 끝까지 오가지 못해요. 빨간 자가 어긋난 거리예요.',
        s: {q: 1, w: 2}, lit: ['M', 'D'], fix: 1, ui: {},
      },
      {
        k: '좁게', h: '처음 폭이 좁으면<br>공과 더 비슷하게 가요', p: '공이 반대쪽 끝에 닿는 88 fs에 견줬어요. 좁은 묶음은 어디서나 힘이 비슷해서 덜 어긋나요. 퍼진 폭이 골짜기에 견주어 아주 작으면 공의 운동이 돼요.',
        s: {q: 1, w: 1}, b: {q: 1, w: 2.5}, show: ['M', 'D'], lit: ['w', 'D'], fix: 1, ui: {lanes: 1},
      },
      {
        k: '안 변함', h: '자리와 운동량은 변해도<br>평균 에너지는 그대로예요', p: '운동 에너지와 위치 에너지가 주고받을 뿐 합은 0.16 eV예요. Ĥ와 차례를 바꿔 곱해도 같은 양은 모두 평균이 변하지 않아요. <b>[Â, Ĥ] = 0</b>이면 d⟨A⟩/dt = 0이에요.',
        s: {q: 1, w: 2}, show: [], fix: 1, ui: {en: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.q) ? `폭 ${num(s.w, 1)} nm로 놓으면<br>${num(GAP(s), 1)} nm 어긋나요` : `용수철에서는 폭이 ${num(s.w, 1)} nm여도<br>공과 꼭 함께 가요`), p: '골짜기와 처음 폭을 바꿔 보세요. 두 골짜기는 놓은 자리 6 nm에서 힘이 0.060으로 같게 맞췄어요. 늘 맞는 식은 <b>d⟨p⟩/dt = ⟨F(x)⟩</b>이고, 이것이 F(⟨x⟩)와 같을 때만 공처럼 가요.',
        s: {q: 1, w: 1.5}, b: {q: 1, w: 2}, ui: {gh: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '처음 폭이 절반이면<br>평균 힘은 몇 % 더 셀까요?', p: 'x⁴ 골짜기에서 폭 2 nm인 묶음의 평균 힘은 가운데에서의 힘보다 33% 더 세요. 힘은 x³에 비례하고, ⟨x³⟩ = ⟨x⟩³ + 3⟨x⟩ × 폭²이에요.',
            s: {q: 1, w: 1}, b: {q: 1, w: 1}, show: [], fix: 1, ui: {wait: 1}, after: {wait: 0, pair: 1}, then: m => { m.t = 0; }, ask: ['33% 그대로', '약 17%', '약 8%'], ok: 2,
            yes: '맞았어요. 약 8%예요', yp: '더 센 몫은 3 × 폭² ÷ ⟨x⟩²이에요. 폭 2 nm면 3 × 4 ÷ 36 = 0.33, 폭 1 nm면 3 × 1 ÷ 36 = 0.08이에요. 폭이 절반이면 4분의 1이 돼요.',
            why: ['폭이 좁으면 양쪽 힘의 차이가 작아져요. 식에서 폭이 들어간 곳을 보세요.', '폭에 비례한다고 본 값이에요. 식에는 폭의 제곱이 들어 있어요.', ''],
          },
          {
            h: '용수철 골짜기에 아주 넓은<br>묶음을 놓으면 어떻게 될까요?', p: '처음 폭은 2.5 nm예요. 놓은 자리에서 바닥까지가 6 nm이니 묶음이 꽤 넓게 걸쳐 있어요.',
            s: {q: 0, w: 2.5}, b: {q: 0, w: 2.5}, show: [], fix: 1, ui: {wait: 1}, after: {wait: 0}, then: m => { m.t = 0; }, ask: ['넓은 만큼 공과 어긋난다', '가운데는 공과 꼭 함께 간다', '곧 흩어져 가운데가 멈춘다'], ok: 1,
            yes: '맞았어요. 꼭 함께 가요', yp: '폭은 넓어졌다 좁아졌다 하지만 힘이 자리에 비례하니 ⟨F(x)⟩ = F(⟨x⟩)예요. 힘이 고르거나 자리에 비례하면 폭은 상관없어요.',
            why: ['어긋나는 것은 힘 그래프가 휘었을 때예요. 용수철의 힘 그래프는 어떤 모양이었나요?', '', '용수철에서는 모든 부분이 같은 시간에 한 번 오가서 흩어지지 않아요.'],
          },
          {
            h: '고른 힘을 받는 묶음에서<br>평균이 변하지 않는 양은?', p: '앞에서 본, 금속판 사이로 던진 전자예요. 위로 올라갔다가 내려와요.',
            s: {q: 1, w: 2}, b: {q: 1, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {fall: 1}, after: {fall: 2}, then: m => { m.t = 0; }, ask: ['평균 운동량', '평균 자리', '평균 에너지'], ok: 2,
            yes: '맞았어요. 평균 에너지예요', yp: '위치 에너지가 자리에 따라 달라지면 [p̂, Ĥ]가 0이 아니어서 운동량의 평균이 변해요. Ĥ에 시간이 직접 들어 있지 않으니 에너지의 평균은 그대로예요.',
            why: ['힘이 있으면 1 fs마다 운동량이 변해요. 힘이 없을 때만 그대로예요.', '가운데는 평균 운동량이 있는 동안 계속 움직여요.', ''],
          },
        ],
      },
    ],
    draw: draw2,
  };

  Flow.add('X52-03', {parts: [one, two]});
})();
