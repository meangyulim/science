/* G3-07 말뤼스 법칙: 편광판을 돌리며 조도계로 재기, 여러 장을 조금씩 돌려 끼우기. 계산은 G3-07-model.js
   눈금판은 앞에서 본 모습이라 화면의 각이 실제 각이다. 비스듬히 본 판은 가로를 납작하게 그린다. 어두운 빛은 눈에 보이도록 조금 밝혀 칠한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G3_07;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2} = Math, TAU = PI * 2, RAD = PI / 180;
  const FIRST = C.green, TURN = C.blue, AMP = C.orange, AMPT = C.orangeT, LUX = '#8a5a00', GOLD = '#e9ab1c', SRC = '#46596a', MID = C.plum, K = .34;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const both = (g, x, y, dx, dy, c, w) => { if (hypot(dx, dy) < 2) return pen.dot(g, x, y, w * .8, c); pen.arrow(g, x, y, x + dx, y + dy, c, w); pen.arrow(g, x, y, x - dx, y - dy, c, w); };
  const room = (g, w, h, m, a = '#e6eef8', b = '#f8fafd') => {
    pen.fade(g, 0, 0, w, h, a, b);
    const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 12, 0); s.addColorStop(0, 'rgba(250,252,254,1)'); s.addColorStop(1, 'rgba(250,252,254,0)');
    g.fillStyle = '#fafcfe'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 92, h);
  };
  /* 빛의 비율(0~1) → 화면 색 */
  const shade = (I, a = 1) => { const k = clamp(I, 0, 1) ** .45; return `rgba(${[[18, 255], [24, 243], [38, 206]].map(([p, q]) => round(mix(p, q, k))).join()},${a})`; };
  const up = a => [sin(a * RAD), -cos(a * RAD)];        // 세로에서 시계 방향으로 잰 각 → 화면 방향

  /* ══ 눈금판과 조도계 ══ */
  /* 돌리는 틀에 끼운 편광판을 앞에서 본 모습. I 는 판을 지나온 빛 */
  const dial = (g, m, x, y, R, a, I, o = {}) => {
    const {small} = m, Q = R * 1.27, d = up(a);
    g.save(); g.shadowColor = 'rgba(30,45,70,.25)'; g.shadowBlur = small ? 7 : 14; g.shadowOffsetY = small ? 2 : 5; pen.dot(g, x, y, Q, '#3c4a59'); g.restore();
    pen.dot(g, x, y, Q - (small ? 1.6 : 3), '#eef2f6');
    /* 눈금: 0° 는 첫 판과 나란한 쪽 */
    for (let t = 0; t <= 90; t += 5) { const u = up(t), big = t % 10 === 0; pen.line(g, [[x + u[0] * (Q - (small ? 2.5 : 5)), y + u[1] * (Q - (small ? 2.5 : 5))], [x + u[0] * (Q - (small ? (big ? 8 : 5.5) : big ? 15 : 10)), y + u[1] * (Q - (small ? (big ? 8 : 5.5) : big ? 15 : 10))]], big ? '#46596a' : '#9aa8b5', big ? 1.6 : 1); }
    const s = g.createRadialGradient(x, y, R * .1, x, y, R); s.addColorStop(0, shade(min(1, I * 1.15 + .001))); s.addColorStop(1, shade(I * .82)); pen.dot(g, x, y, R, s);
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    const n = [d[1], -d[0]], dark = I < .12;
    for (let q = -R; q <= R; q += small ? 6 : 9) pen.line(g, [[x + n[0] * q - d[0] * R, y + n[1] * q - d[1] * R], [x + n[0] * q + d[0] * R, y + n[1] * q + d[1] * R]], dark ? 'rgba(150,175,205,.2)' : 'rgba(60,70,100,.2)', 1);
    g.restore();
    ring(g, x, y, R, o.c || TURN, small ? 3 : 5);
    if (o.arrow !== 0) both(g, x, y, d[0] * R * .9, d[1] * R * .9, o.c || TURN, small ? 3 : 5);
    if (o.name) for (const t of [0, 45, 90]) { const u = up(t); pen.text(g, `${t}°`, x + u[0] * (Q + (small ? 13 : 19)), y + u[1] * (Q + (small ? (t ? 13 : 8) : (t ? 19 : 13))), small ? 13 : 15, {w: 600, c: t ? C.soft : FIRST}); }
    if (o.k) { const p = [x + d[0] * (Q - (small ? 4 : 6)), y + d[1] * (Q - (small ? 4 : 6))]; pen.knob(g, p[0], p[1], TURN, a * RAD, m.hot === 'a' || m.hold === 'a', small ? 10 : 14); }
    else if (o.mark !== 0) { const p = [x + d[0] * (Q - (small ? 4 : 7)), y + d[1] * (Q - (small ? 4 : 7))]; pen.dot(g, p[0], p[1], small ? 4 : 7, o.c || TURN); }
  };
  const meter = (g, m, x, y, W, H, t, o = {}) => {
    const {small} = m;
    g.save(); g.shadowColor = 'rgba(30,45,70,.22)'; g.shadowBlur = 8; g.shadowOffsetY = 3; pen.box(g, x, y, W, H, small ? 7 : 12, '#41505f'); g.restore();
    pen.box(g, x + (small ? 5 : 10), y + (small ? 5 : 10), W - (small ? 10 : 20), H - (small ? 10 : 20), small ? 4 : 6, '#dfe9d3');
    pen.text(g, t, x + W - (small ? 32 : 58), y + H / 2 + 1, small ? 20 : 34, {al: 'right', halo: 0, w: 600, c: o.c || '#24313a'});
    pen.text(g, 'lx', x + W - (small ? 12 : 22), y + H / 2 + (small ? 3 : 6), small ? 14 : 20, {al: 'right', halo: 0, c: '#46555f'});
    if (!small) pen.text(g, '조도계', x + 20, y + H / 2, 15, {al: 'left', halo: 0, c: '#5f6e66'});
  };
  const geo = m => {
    const {h, w, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), bot = h - (small ? 8 : 26), H = bot - top, cw = small ? 142 : clamp((x1 - x0) * .36, 270, 300), R = small ? 45 : min(96, H * .235), mh = small ? 42 : 76;
    return {x0, x1, top, bot, H, cw, R, x: x0 + cw / 2 - (small ? 4 : 8), y: top + R * 1.27 + (small ? 15 : 24), mh, my: bot - mh, gx: x0 + cw + (small ? 6 : 14)};
  };
  /* 눈금판 + 조도계. 센서는 판 뒤쪽에 있고 줄로 이어진다 */
  const rig = (g, m, G, a, I0, o = {}) => {
    const {small} = m, {x, y, R, x0, cw, my, mh} = G, I = o.solo ? .5 : M.keep(a), Q = R * 1.27;
    pen.box(g, x - (small ? 3 : 6), y + Q - 4, small ? 6 : 12, my + mh - y - Q, 2, '#9aa6b2');
    pen.box(g, x - (small ? 34 : 70), my + mh - (small ? 3 : 6), small ? 68 : 140, small ? 5 : 9, 3, '#76838f');
    const mw = small ? 122 : 224, mx = x - mw / 2;
    dial(g, m, x, y, R, a, I * (o.solo ? 1 : (I0 / 400) ** .3), {name: 1, k: o.k});
    const v = o.solo ? I0 / 2 : M.lux(I0, a);
    meter(g, m, mx, my, mw, mh, o.q ? '?' : num(v), {});
  };

  /* ══ 그래프 ══ 가로 돌린 각, 세로 조도계의 값 */
  const plot = (g, m, G, o = {}) => {
    const {small, s, mem} = m, {gx, x1, top, H} = G, W = x1 - gx - (o.side || 0), top2 = s.I0 <= 400 ? 400 : 800, l = small ? 32 : 56, b = small ? 24 : 40, t = small ? 30 : 46, X = a => gx + l + (W - l - (small ? 14 : 28)) * a / 90, Y = v => top + H - b - (H - b - t) * v / top2, px = small ? 13 : 15;
    card(g, gx, top, x1 - gx, H);
    pen.text(g, '밝기 (lx)', gx + (small ? 7 : 14), top + (small ? 12 : 20), px, {al: 'left', halo: 0, c: LUX, w: 600});
    for (const k of [.25, .5, .75, 1]) { pen.line(g, [[X(0), Y(top2 * k)], [X(90), Y(top2 * k)]], '#e9eef3', 1.2); if (!small || k === .5 || k === 1) pen.text(g, `${top2 * k}`, X(0) - (small ? 5 : 9), Y(top2 * k), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const a of small ? [0, 45, 90] : [0, 15, 30, 45, 60, 75, 90]) pen.text(g, `${a}°`, X(a), Y(0) + (small ? 12 : 20), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(top2 * 1.04)], [X(0), Y(0)], [X(90), Y(0)]], '#8b97a2', 1.8);
    return {X, Y, W, px, top2};
  };
  const curve = (g, P, f, c, w, dash, to = 90) => pen.line(g, Array.from({length: 61}, (_, i) => [P.X(i * to / 60), P.Y(f(i * to / 60))]), c, w, dash);
  const dots = (g, m, P) => { const {small, s, mem} = m; for (const a of mem.pts || []) { const y = P.Y(M.lux(s.I0, a)); pen.dot(g, P.X(a), y, small ? 4.6 : 7.5, '#fff'); pen.dot(g, P.X(a), y, small ? 3.4 : 5.6, LUX); } };

  /* 예상: 세 가지 모양 */
  const GUESS = [['직선', a => 1 - a / 90, C.blue], ['뚝', a => (1 - a / 90) ** 2.6, C.plum], ['천천히', a => 1 - (a / 90) ** 2.4, '#2b7f86']];
  const measure = (g, w, h, m) => {
    const {ui, s, small, fs} = m, G = geo(m), P = plot(g, m, G);
    rig(g, m, G, s.a, s.I0, {k: ui.k, q: ui.q});
    if (ui.guess) {
      GUESS.forEach(([, f, c]) => curve(g, P, a => f(a) * s.I0, c, small ? 2 : 3, [8, 6]));
      [[43, 0], [22, 1], [56, 2]].forEach(([a, i]) => pen.chip(g, GUESS[i][0], P.X(a), P.Y(GUESS[i][1](a) * s.I0), small ? 13 : fs, {c: GUESS[i][2], W: w}));
      for (const [a, v] of [[0, s.I0], [90, 0]]) pen.dot(g, P.X(a), P.Y(v), small ? 4.5 : 7, LUX);
    }
    if (ui.wrong) curve(g, P, a => (1 - a / 90) * s.I0, 'rgba(35,96,196,.35)', small ? 1.6 : 2.4, [8, 6]);
    if (ui.curve) curve(g, P, a => M.lux(s.I0, a), 'rgba(233,171,28,.8)', small ? 2.4 : 4);
    if (ui.goal) { const y = P.Y(ui.goal); pen.line(g, [[P.X(0), y], [P.X(90), y]], C.green, small ? 1.6 : 2.4, [7, 5]); pen.chip(g, `목표 ${ui.goal} lx`, P.X(90), y - (small ? 13 : 20), fs, {al: 'right', c: C.green, W: w}); }
    if (ui.ghost && s.I0 !== m.b.I0) curve(g, P, a => M.lux(m.b.I0, a), 'rgba(120,132,145,.5)', small ? 1.6 : 2, [5, 5]);
    dots(g, m, P);
    if (!ui.guess && !ui.q) {
      const x = P.X(s.a), y = P.Y(M.lux(s.I0, s.a)); pen.line(g, [[x, P.Y(0)], [x, y]], LUX, 1.4, [4, 4]); pen.dot(g, x, y, small ? 6 : 10, '#fff'); pen.dot(g, x, y, small ? 4.6 : 7.6, TURN);
      if (!ui.run || s.a > 89.9) { if (ui.free || ui.goal) pen.chip(g, `${num(M.lux(s.I0, s.a))} lx`, x + (small ? 10 : 16), y + (ui.goal ? 1 : -1) * (small ? 13 : 19), fs, {al: 'left', c: LUX, W: w}); }
    }
  };
  /* 규칙: 돌린 각과 나머지 각을 짝지어 쌓기 */
  const pair = (g, w, h, m) => {
    const {s, small, fs} = m, G = geo(m), side = small ? 58 : 124, P = plot(g, m, G, {side}), A = round(s.a * 10) / 10, B = 90 - A, va = M.lux(s.I0, A), vb = M.lux(s.I0, B), bw = small ? 13 : 24;
    rig(g, m, G, s.a, s.I0, {k: m.ui.k});
    curve(g, P, a => M.lux(s.I0, a), 'rgba(233,171,28,.75)', small ? 2.2 : 3.6);
    const X = m.small ? G.x1 - 30 : G.x1 - 66;
    for (const [a, v, c] of [[A, va, TURN], [B, vb, AMP]]) { pen.box(g, P.X(a) - bw / 2, P.Y(v), bw, max(1, P.Y(0) - P.Y(v)), 3, c); if (abs(A - B) > 12 || a === A) pen.text(g, num(v), P.X(a), P.Y(v) - (small ? 9 : 14), small ? 13 : 16, {c: a === A ? TURN : AMPT, w: 600}); }
    /* 쌓은 기둥 */
    const W = small ? 30 : 58, y0 = P.Y(0); pen.line(g, [[X - W, P.Y(s.I0)], [X + W * .8, P.Y(s.I0)]], '#8b97a2', 1.6, [5, 4]); pen.line(g, [[X - W * .8, y0], [X + W * .8, y0]], '#8b97a2', 1.8);
    pen.box(g, X - W / 2, P.Y(va), W, y0 - P.Y(va), 2, TURN); pen.box(g, X - W / 2, P.Y(va + vb), W, P.Y(va) - P.Y(va + vb), 2, AMP);
    pen.text(g, small ? `${s.I0}` : `합 ${s.I0}`, X, P.Y(s.I0) - (small ? 10 : 16), small ? 14 : 18, {halo: 0, w: 600});
    for (const [v, y, c] of [[A, P.Y(va / 2)], [B, P.Y(va + vb / 2)]]) if ((v === A ? va : vb) > (small ? 60 : 40)) pen.text(g, `${num(v)}°`, X, y, small ? 13 : 16, {halo: 0, w: 600, c: '#fff'});
  };
  /* 진폭: 화살표의 몫을 같은 길이로 세워 늘어놓기 */
  const arrows = (g, w, h, m) => {
    const {s, small, A, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), R = small ? min(150, H - 46) : min(300, H - 74), a = s.a, d = up(a), L = R * M.amp(a), ox = x0 + (small ? 16 : 34), oy = top + H - (small ? 24 : 40), lw = R + (small ? 20 : 48);
    const cw = small ? R * .78 + 44 : R * .84 + 80;
    card(g, x0, top, cw, H);
    /* 왼쪽: 세로 화살표와 판의 방향 */
    pen.line(g, Array.from({length: 31}, (_, i) => { const u = up(i * 3); return [ox + u[0] * R * .3, oy + u[1] * R * .3]; }).slice(0, max(2, round(a / 3) + 1)), '#8b97a2', 1.6);
    g.save(); g.beginPath(); g.rect(x0, top, cw, H); g.clip();
    pen.line(g, [[ox - d[0] * R * .05, oy - d[1] * R * .05], [ox + d[0] * R * 1.04, oy + d[1] * R * 1.04]], TURN, small ? 1.8 : 2.6, [7, 5]);
    pen.arrow(g, ox, oy, ox, oy - R, FIRST, small ? 4 : 7);
    pen.line(g, [[ox, oy - R], [ox + d[0] * L, oy + d[1] * L]], '#8b97a2', small ? 1.6 : 2.2, [5, 4]);
    if (L > 3) pen.arrow(g, ox, oy, ox + d[0] * L, oy + d[1] * L, AMP, small ? 5 : 9); else pen.dot(g, ox, oy, small ? 4 : 7, AMP);
    g.restore();
    pen.text(g, `${num(a)}°`, ox + up(a / 2)[0] * R * .3 + (small ? 14 : 22), oy + up(a / 2)[1] * R * .3 - (small ? 6 : 10), fs, {c: TURN, w: 600});
    pen.text(g, small ? '들어온 1' : '들어온 진폭 1', ox - (small ? 6 : 12), top + (small ? 12 : 20), small ? 13 : 15, {al: 'left', halo: 0, c: FIRST, w: 600});
    /* 오른쪽: 같은 길이의 막대 */
    const gx = x0 + cw + (small ? 6 : 14), W = x1 - gx; card(g, gx, top, W, H);
    const X = t => gx + (small ? 16 : 34) + (W - (small ? 32 : 68)) * t / 90, n = small ? 10 : 18, bw = small ? 9 : 14;
    pen.line(g, [[gx + 6, oy], [x1 - 6, oy]], '#8b97a2', 1.8);
    pen.line(g, Array.from({length: 46}, (_, i) => [X(i * 2), oy - R * M.amp(i * 2)]), 'rgba(179,79,5,.4)', small ? 1.8 : 2.6);
    for (let i = 0; i <= n; i++) { const t = i * 90 / n, on = t <= a + .01, l = R * M.amp(t); if (l > 2) pen.box(g, X(t) - bw / 2, oy - l, bw, l, 2, on ? AMP : 'rgba(217,100,12,.16)'); }
    if (L > 3) pen.line(g, [[X(a), oy], [X(a), oy - L]], AMPT, small ? 3 : 5);
    pen.dot(g, X(a), oy - L, small ? 4.6 : 7, AMPT);
    pen.chip(g, `cos ${num(a)}° = ${num(M.amp(a), 2)}`, x1 - (small ? 8 : 18), top + (small ? 15 : 28), fs, {al: 'right', c: AMPT, W: w});
    for (const t of [0, 30, 60, 90]) pen.text(g, `${t}°`, X(t), oy + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
  };
  /* 제곱: 한 변이 남은 진폭인 네모 */
  const squares = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), gap = small ? 6 : 14, cw = (x1 - x0 - gap * 2) / 3, S = min(cw - (small ? 20 : 52), H - (small ? 84 : 134));
    [30, 45, 60].forEach((a, i) => {
      const x = x0 + i * (cw + gap), X = x + (cw - S) / 2, y0 = top + (small ? 32 : 54), Y = y0 + S, q = still ? 1 : ease((m.t - .5 - i * 1.1) / .9), k = M.amp(a), l = S * mix(1, k, q);
      card(g, x, top, cw, H);
      pen.text(g, `${a}° 돌림`, x + cw / 2, top + (small ? 16 : 27), small ? 14 : 18, {halo: 0, c: TURN, w: 600});
      pen.box(g, X, y0, S, S, 2, '#dfe5ec');
      pen.box(g, X, Y - l, l, l, 2, GOLD);
      for (let j = 0; j <= 10; j++) { const u = S * j / 10; pen.line(g, [[X + u, y0], [X + u, Y]], 'rgba(255,255,255,.75)', small ? .8 : 1.2); pen.line(g, [[X, y0 + u], [X + S, y0 + u]], 'rgba(255,255,255,.75)', small ? .8 : 1.2); }
      pen.line(g, [[X, Y + (small ? 4 : 7)], [X + l, Y + (small ? 4 : 7)]], AMP, small ? 3 : 5); pen.line(g, [[X - (small ? 4 : 7), Y], [X - (small ? 4 : 7), Y - l]], AMP, small ? 3 : 5);
      if (q > .98) {
        pen.text(g, `${num(k, 2)} × ${num(k, 2)}`, x + cw / 2, Y + (small ? 19 : 30), small ? 13 : 17, {halo: 0, c: AMPT, w: 600});
        pen.text(g, `${num(M.keep(a) * 100)}칸`, X + l / 2, Y - l / 2, small ? 17 : 28, {w: 600, c: LUX, halo: small ? 4 : 7});
      }
      if (!small || q > .98) pen.text(g, q > .98 ? `밝기 ${['4분의 3', '2분의 1', '4분의 1'][i]}` : '100칸', x + cw / 2, Y + (small ? 37 : 58), small ? 13 : 17, {halo: 0, w: 600, c: LUX});
    });
  };
  /* 보통 빛: 방향마다의 몫을 고르게 나누면 절반 */
  const average = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), lw = small ? 112 : 210, T = 8.5, t = still ? 7 : m.t % T, n = small ? 24 : 36;
    /* 왼쪽: 온갖 방향의 흔들림과 세로 판 */
    card(g, x0, top, lw, H);
    const cx = x0 + lw / 2, cy = top + H * .46, R = lw * .37;
    pen.dot(g, cx, cy, R * 1.12, 'rgba(150,172,198,.22)'); ring(g, cx, cy, R * 1.12, FIRST, small ? 2.6 : 4);
    for (let i = 0; i < 12; i++) { const a = i * 15, d = up(a), k = M.keep(a), on = min(11, floor(t / 1.8 * 12)) === i && t < 1.8; pen.line(g, [[cx - d[0] * R, cy - d[1] * R], [cx + d[0] * R, cy + d[1] * R]], on ? AMP : `rgba(${[233, 171, 28].join()},${.25 + .75 * k})`, small ? (on ? 3 : 1.8) : on ? 5 : 3); }
    both(g, cx, cy, 0, -R * 1.02, FIRST, small ? 2.6 : 4.4);
    pen.text(g, small ? '온갖 방향' : '온갖 방향의 빛', cx, top + (small ? 14 : 24), small ? 13 : 16, {halo: 0, w: 600, c: LUX});
    pen.text(g, small ? '세로 판' : '판은 세로', cx, top + H - (small ? 14 : 28), small ? 13 : 16, {halo: 0, w: 600, c: FIRST});
    /* 오른쪽: 막대 */
    const gx = x0 + lw + (small ? 6 : 14), W = x1 - gx, l = small ? 14 : 30, y1 = top + H - (small ? 26 : 44), full = H - (small ? 60 : 104), X = a => gx + l + (W - l * 2) * a / 180, Y = v => y1 - full * v, bw = (W - l * 2) / n * .8;
    card(g, gx, top, W, H);
    pen.text(g, small ? '방향마다 지나가는 몫' : '흔들리는 방향마다 지나가는 몫', gx + (small ? 8 : 16), top + (small ? 13 : 23), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: LUX});
    const grow = still ? 1 : clamp(t / 1.8, 0, 1), mv = ease((t - 2.6) / 1.8);
    for (let i = 0; i < n; i++) {
      const a = (i + .5) * 180 / n, k = M.keep(a), base = min(k, .5);
      if (i / n > grow) continue;
      pen.box(g, X(a) - bw / 2, Y(base), bw, Y(0) - Y(base), 1.5, GOLD);
      if (k > .5) { const to = a < 90 ? 90 - a : 270 - a, x = mix(X(a), X(to), mv), yb = mix(.5, .5 - (k - .5), mv), lift = sin(mv * PI) * .12; pen.box(g, x - bw / 2, Y(yb + k - .5 + lift), bw, full * (k - .5), 1.5, mv > 0 ? AMP : GOLD); }
    }
    pen.line(g, [[X(0), Y(0)], [X(180), Y(0)]], '#8b97a2', 1.8);
    if (mv > .02) pen.line(g, Array.from({length: 61}, (_, i) => [X(i * 3), Y(M.keep(i * 3))]), 'rgba(110,125,140,.55)', small ? 1.4 : 2, [5, 5]);
    pen.line(g, [[X(0) - 4, Y(.5)], [X(180) + 4, Y(.5)]], mv > .98 ? C.green : '#8b97a2', small ? 1.8 : 2.8, mv > .98 ? null : [6, 5]);
    pen.text(g, '1', X(0) - (small ? 7 : 14), Y(1), small ? 13 : 15, {halo: 0, c: C.soft}); 
    if (mv > .98) pen.chip(g, small ? '고르게 절반' : '고르게 펴면 어디나 절반', X(90), Y(.5) - (small ? 16 : 26), small ? 13 : fs, {c: C.green, W: w});
    for (const a of [0, 90, 180]) pen.text(g, ['세로', '가로', '세로'][a / 90], X(a) + (a ? (a === 180 ? -(small ? 6 : 6) : 0) : small ? 6 : 6), y1 + (small ? 13 : 21), small ? 13 : 15, {halo: 0, c: C.soft});
  };

  /* ══ 비스듬히 본 광학대 ══ */
  const vec = (a, r) => [sin(a * RAD) * r * K, -cos(a * RAD) * r];
  const plate = (g, x, y, R, a, c, small, o = {}) => {
    g.beginPath(); g.ellipse(x, y, R * K, R, 0, 0, 7); g.fillStyle = o.fill || 'rgba(150,172,198,.36)'; g.fill(); g.strokeStyle = c; g.lineWidth = o.w || (small ? 3 : 5); g.setLineDash([]); g.stroke();
    const v = vec(a, R * .94); both(g, x, y, v[0], v[1], c, o.aw || (small ? 2.4 : 4.2));
  };
  const beam = (g, x0, x1, y, r, I) => { if (x1 <= x0 || I < .004) return; const s = g.createLinearGradient(0, y - r, 0, y + r), k = .16 + .74 * I ** .6; s.addColorStop(0, 'rgba(250,196,52,0)'); s.addColorStop(.24, `rgba(250,196,52,${k * .8})`); s.addColorStop(.5, `rgba(255,214,92,${k})`); s.addColorStop(.76, `rgba(250,196,52,${k * .8})`); s.addColorStop(1, 'rgba(250,196,52,0)'); g.fillStyle = s; g.fillRect(x0, y - r, x1 - x0, r * 2); };
  const torch = (g, x, y, z) => {
    /* 손전등: x 는 빛이 나오는 끝 */
    pen.box(g, x - 92 * z, y - 15 * z, 62 * z, 30 * z, 7 * z, '#4a5866'); pen.box(g, x - 92 * z, y - 15 * z, 62 * z, 9 * z, 5 * z, 'rgba(255,255,255,.16)');
    pen.area(g, [[x - 32 * z, y - 16 * z], [x - 6 * z, y - 30 * z], [x - 6 * z, y + 30 * z], [x - 32 * z, y + 16 * z]], '#36424e'); pen.box(g, x - 8 * z, y - 31 * z, 8 * z, 62 * z, 3 * z, '#fff0b8');
    for (let i = 0; i < 4; i++) pen.line(g, [[x - (84 - i * 7) * z, y - 9 * z], [x - (84 - i * 7) * z, y + 9 * z]], 'rgba(255,255,255,.2)', 2 * z); pen.box(g, x - 52 * z, y - 19 * z, 13 * z, 6 * z, 2, '#d9640c');
  };
  const bench = (g, w, h, m) => {
    const {s, small, A, fs} = m, x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), cy = top + H * (small ? .47 : .48), R = small ? 52 : min(104, H * .27), W = x1 - x0, xl = x0 + (small ? 50 : 112), p1 = x0 + W * (small ? .37 : .38), p2 = x0 + W * (small ? .66 : .66), xe = x1 - (small ? 26 : 62), ry = cy + R + (small ? 13 : 28);
    pen.box(g, x0 + 4, ry, W - 8, small ? 5 : 9, 3, '#b8c3cd');
    for (const x of [xl - (small ? 28 : 62), p1, p2, xe]) pen.line(g, [[x, cy + (x === p1 || x === p2 ? R : small ? 8 : 16)], [x, ry]], '#98a5b1', small ? 3 : 6);
    beam(g, xl, p1, cy, R * .82, 1); beam(g, p1, p2, cy, R * .82, .5); beam(g, p2, xe, cy, R * .82, .375);
    torch(g, xl, cy, small ? .5 : 1.12);
    const A0 = R * .56, z = small ? 2.4 : 4.2;
    { const x = (xl + p1 - R * K) / 2 + (small ? 2 : 4); for (let i = 0; i < 6; i++) { const v = vec(i * 30, A0); both(g, x, cy, v[0], v[1], LUX, z * .7); } }
    plate(g, p1, cy, R, 0, FIRST, small); both(g, (p1 + p2) / 2, cy, 0, -A0, LUX, z);
    plate(g, p2, cy, R, 30, TURN, small); { const v = vec(30, A0 * M.amp(30)); both(g, (p2 + R * K + xe - (small ? 8 : 18)) / 2, cy, v[0], v[1], LUX, z); }
    pen.box(g, xe - (small ? 5 : 10), cy - (small ? 14 : 27), small ? 22 : 46, small ? 28 : 54, small ? 5 : 9, '#41505f'); g.beginPath(); g.ellipse(xe - (small ? 4 : 8), cy, small ? 5 : 10, small ? 10 : 20, 0, 0, 7); g.fillStyle = '#fdfdf6'; g.fill(); g.strokeStyle = '#c3ccd4'; g.lineWidth = 1.5; g.stroke();
    /* 숫자 */
    const yt = cy - R - (small ? 13 : 24), yb = ry + (small ? 23 : 42), px = small ? 14 : 22;
    pen.text(g, small ? '첫 판' : '첫 판 (세로)', p1, yt, small ? 13.5 : 17, {w: 600, c: FIRST}); pen.text(g, small ? '30°' : '둘째 판 30°', p2, yt, small ? 13.5 : 17, {w: 600, c: TURN});
    const q = [[(xl + p1) / 2 - (small ? 6 : 10), '800'], [(p1 + p2) / 2, '400'], [(p2 + xe) / 2 + (small ? 6 : 6), '300']], t = still ? 9 : m.t;
    q.forEach(([x, v], i) => { if (t > .4 + i * .9) pen.chip(g, `${v} lx`, x, yb, px, {c: LUX, W: w}); });
    [[p1, '× ½'], [p2, '× ¾']].forEach(([x, v], i) => { if (t > .9 + i * .9) pen.text(g, v, x, yb, small ? 14 : 22, {w: 600, c: i ? TURN : FIRST}); });
  };
  /* 전등 앞에 한 장만 */
  const lone = (g, w, h, m) => {
    const {s, small, A, ui, fs} = m, G = geo(m), W = G.x1 - G.gx, a = ui.spin ? (still ? 60 : 45 - 45 * cos(m.t * 1.1)) : 0, gx = G.gx, cy = G.top + G.H * .44, R = small ? 42 : 92;
    card(g, gx, G.top, W, G.H);
    /* 전등이 판 뒤에 있다 */
    const lx = gx + W * .26, z = small ? .62 : 1.35, gl = g.createRadialGradient(lx, cy, 4, lx, cy, 74 * z); gl.addColorStop(0, 'rgba(255,222,120,.95)'); gl.addColorStop(1, 'rgba(255,222,120,0)'); g.fillStyle = gl; g.fillRect(lx - 74 * z, cy - 74 * z, 148 * z, 148 * z);
    pen.dot(g, lx, cy, 24 * z, '#fff6cf'); ring(g, lx, cy, 24 * z, '#d5a12c', 2 * z); pen.box(g, lx - 11 * z, cy + 20 * z, 22 * z, 22 * z, 4 * z, '#8d99a6'); for (let i = 0; i < 3; i++) pen.line(g, [[lx - 11 * z, cy + (25 + i * 6) * z], [lx + 11 * z, cy + (28 + i * 6) * z]], '#6d7985', 1.6 * z);
    pen.line(g, [[lx - 7 * z, cy + 18 * z], [lx - 5 * z, cy - 3 * z], [lx, cy + 4 * z], [lx + 5 * z, cy - 3 * z], [lx + 7 * z, cy + 18 * z]], '#e0801a', 2 * z);
    for (let i = 0; i < 6; i++) { const u = up(i * 30), x = gx + W * .72; both(g, x, cy, u[0] * R * .8, u[1] * R * .8, LUX, small ? 2.2 : 3.6); }
    pen.text(g, '전등 빛', lx, G.top + (small ? 16 : 30), small ? 13.5 : 17, {halo: 0, w: 600, c: LUX}); pen.text(g, '온갖 방향', gx + W * .72, G.top + (small ? 16 : 30), small ? 13.5 : 17, {halo: 0, w: 600, c: LUX});
    pen.text(g, small ? '판이 한 장뿐이에요' : '편광판은 왼쪽의 한 장뿐이에요', gx + W / 2, G.top + G.H - (small ? 18 : 34), small ? 13.5 : 17, {halo: 0, c: C.soft, w: 600});
    rig(g, m, G, a, s.I0, {solo: 1, q: !ui.spin});
  };

  const Ampl = s => M.amp(s.a), Lx = s => M.lux(s.I0, s.a);
  const one = {
    k: '재어 보기', nick: '밝기 재기', s: {a: 0, I0: 400}, b: {a: 0, I0: 400}, act: 'a', cols: '1.1fr 1.1fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '편광판을 돌린 각', u: '°', min: 0, max: 90, step: 5, x0: 0, c: TURN, tag: () => ''},
      I0: {i: 1, at: [0, 1], n: '첫 판을 지난 빛', u: 'lx', min: 100, max: 800, step: 100, x0: 0, c: SRC},
      A: {at: [1, 0], n: '남은 진폭', u: '배', d: 2, c: AMP, t: AMPT, tag: () => '', f: Ampl, e: s => `cos ${tint(TURN, num(s.a) + '°')}`, lo: () => 0, hi: () => 1.08},
      I: {at: [2, .5], n: '지나가는 밝기', u: 'lx', c: GOLD, t: LUX, f: Lx, e: s => `${tint(SRC, num(s.I0) + ' lx')} × ${tint(AMPT, num(Ampl(s), 2))}²`, lo: () => 0, hi: s => s.I0 * 1.08},
    },
    l: [['a', 'A', '기운 만큼 짧아요'], ['A', 'I', '두 번 곱해요'], ['I0', 'I']],
    enter(m, st) { m.mem.pts = new Set(); m.mem.last = null; m.mem.ft = 0; },
    tick(m, e) {
      const {ui, mem, s} = m;
      if (!m.tw && ui.sway && !m.hold) { const a = still ? 60 : ui.sway === 2 ? clamp(105 * ((m.t % 6.4) / 5.4) - 6, 0, 90) : s.a; if (abs(a - s.a) > 1e-6) { s.a = a; m.dirty = true; } }
      /* 재는 단계: 10° 눈금을 지날 때마다 점을 찍는다 */
      if (ui.run) { mem.ft = (mem.ft || 0) + e; const a = still ? 90 : clamp((mem.ft - .5) / 5 * 90, 0, 90); if (a !== s.a) { s.a = a; m.dirty = true; } }
      if (ui.run || ui.stamp) { const p = mem.last == null ? s.a : mem.last, lo = min(p, s.a) - 1e-6, hi = max(p, s.a) + 1e-6; for (let a = ceil10(lo); a <= hi; a += 10) mem.pts.add(a); mem.last = s.a; }
    },
    steps: [
      {
        k: '예상', h: '편광판을 돌리며 재면<br>밝기는 어떤 모양으로 줄까요?', p: '한 방향으로만 흔들리는 빛이 편광판에 들어와요. 나란할 때는 400 lx, 90° 돌리면 0이에요. 그 사이는 어떤 모양일까요?',
        s: {a: 0, I0: 400}, show: [], fix: 1, ui: {guess: 1}, ask: ['곧은 직선으로 준다', '처음부터 뚝 떨어진다', '처음에는 천천히 준다'],
        a: {h: '천천히 줄다가 가운데서<br>가장 가파르게 떨어져요', show: ['I'], enter: m => { m.mem.pts = new Set(); m.mem.last = null; m.mem.ft = 0; }, ui: {run: 1, wrong: 1}, p: ['점들이 직선을 벗어나요. 30° 돌리면 직선으로는 267이지만 실제로는 300이에요. 45°에서만 직선과 만나요.', '처음에는 거의 줄지 않아요. 10° 돌려도 388이나 남아요. 45°에서 딱 절반인 200이 돼요.', '맞아요. 10° 돌려도 388이나 남아요. 그러다 45°에서 딱 절반인 200이 돼요.']},
        go: '규칙을 찾아볼까요?',
      },
      {
        k: '규칙', h: '짝이 되는 두 각의 밝기를<br>더하면 언제나 400이에요', p: '30°의 300과 60°의 100이 한 짝이에요. 더해서 90°가 되는 두 각이지요. 손잡이를 돌려 다른 짝도 찾아보세요. 판이 막은 빛이 바로 짝의 밝기예요.',
        s: {a: 30, I0: 400}, show: ['I'], lit: ['a', 'I'], fix: ['I0'], ui: {pair: 1, k: 1},
      },
      {
        k: '진폭', h: '남은 화살표를 늘어놓으면<br>코사인 곡선이에요', p: '판은 자기 방향의 몫만 통과시켜요. 직각 삼각형의 옆변이니 남은 진폭은 cos θ예요. 왼쪽과 오른쪽은 같은 눈금이에요.',
        s: {a: 0, I0: 400}, show: ['A'], lit: ['a', 'A'], fix: 1, ui: {arrows: 1, sway: 2},
      },
      {
        k: '제곱', h: '밝기는 남은 진폭을<br>두 번 곱한 값이에요', p: '흔들림의 에너지는 진폭의 제곱에 비례해요. 한 변이 남은 진폭인 네모의 넓이가 밝기예요. 60°면 진폭은 절반, 밝기는 4분의 1이에요. <b>말뤼스 법칙</b>이라고 해요.',
        s: {a: 60, I0: 400}, show: ['A', 'I'], lit: ['A', 'I'], fix: 1, ui: {squares: 1},
      },
      {
        k: '절반', h: '보통 빛은 첫 판에서<br>언제나 절반이 돼요', p: '전등 빛에는 온갖 방향의 흔들림이 고르게 섞여 있어요. 세로에 가까우면 많이, 가로에 가까우면 조금 지나가요. 남는 쪽을 잘라 모자란 쪽을 채우면 딱 절반이에요.',
        s: {a: 0, I0: 400}, show: ['A', 'I'], lit: [], fix: 1, ui: {avg: 1},
      },
      {
        k: '합치기', h: '전등 800 lx가<br>두 판을 지나 300 lx가 돼요', p: '첫 판에서 절반인 400이 되고, 30° 기운 둘째 판에서 cos 30°를 두 번 곱한 4분의 3이 남아요. 400 × ¾ = 300 lx예요.',
        s: {a: 30, I0: 400}, fix: 1, ui: {bench: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.a < .5 ? '나란하면<br>그대로 지나가요' : s.a > 89.5 ? '90° 돌리면<br>모두 막혀요' : `${num(s.a)}° 돌리면<br>밝기는 ${num(M.keep(s.a) * 100)}%예요`), p: '눈금판의 손잡이를 돌려 보세요. 빛의 방향을 따라 흔들리는 몫은 판을 모두 지나간다고 봤어요. <b>I = I₀ cos²θ</b>',
        s: {a: 30, I0: 400}, b: {a: 0, I0: 400}, ui: {k: 1, curve: 1, free: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '800 lx인 편광을 60° 돌린<br>판에 비추면 몇 lx일까요?', p: '첫 판을 지나 세로로만 흔들리는 빛이에요. cos 60° = 0.5예요.',
            s: {a: 60, I0: 800}, b: {a: 60, I0: 800}, show: [], fix: 1, ui: {q: 1}, after: {q: 0, curve: 1, free: 1}, ask: ['400 lx', '200 lx', '267 lx'], ok: 1,
            yes: '맞았어요. 200 lx예요', yp: '남은 진폭이 0.5이니 밝기는 0.5 × 0.5 = 0.25예요. 800 × 0.25 = 200 lx예요.',
            why: ['진폭이 절반인 것까지는 맞아요. 밝기는 진폭과 똑같이 줄까요?', '', '90°까지 직선으로 준다고 본 값이에요. 재어 본 점들은 직선이 아니었어요.'],
          },
          {
            h: '600 lx를 450 lx로<br>줄여 보세요', p: '몇 도 돌리면 될지 먼저 셈하고, 눈금판을 맞춘 뒤 재어 보세요.',
            s: {a: 0, I0: 600}, b: {a: 0, I0: 600}, show: [], fix: ['I0'], ui: {k: 1, q: 1, goal: 450}, btn: '재어 보기', throw: m => { m.ui.q = 0; return .9; }, after: {q: 0, curve: 1},
            ok: m => m.s.a === 30, yes: '맞았어요. 30°예요', yp: '450은 600의 4분의 3이에요. 두 번 곱해 ¾이 되는 값은 √3/2, 곧 cos 30°예요.',
            no: m => { const v = num(Lx(m.s)), lo = Lx(m.s) < 450; m.ui.q = 1; return `${v} lx였어요. ${lo ? '너무 많이 돌렸어요.' : '더 돌려야 해요.'} 450은 600의 몇 분의 몇일까요?`; },
          },
          {
            h: '전등 앞에 한 장만 놓고<br>90° 돌리면 밝기는?', p: '이번에는 첫 판이 없어요. 전등은 800 lx이고 온갖 방향으로 흔들리는 빛이에요.',
            s: {a: 0, I0: 800}, b: {a: 0, I0: 800}, show: [], lit: [], keep: 1, fix: 1, ui: {lone: 1}, after: {spin: 1}, ask: ['0까지 어두워진다', '늘 400 lx 그대로다', '늘 800 lx 그대로다'], ok: 1,
            yes: '맞았어요. 언제나 절반이에요', yp: '모든 방향이 고르게 섞여 있으니 판을 어느 쪽으로 돌려도 지나가는 몫의 평균은 절반이에요. 캄캄해지려면 한 방향으로 정리된 빛이어야 해요.',
            why: ['캄캄해진 것은 첫 판이 빛을 한 방향으로 정리해 두었기 때문이에요. 이번에는 첫 판이 없어요.', '', '돌려도 그대로인 것은 맞아요. 그런데 판을 지나며 막히는 몫도 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), d = up(m.s.a), Q = G.R * 1.27 - (m.small ? 4 : 6); return [{id: 'a', x: G.x + d[0] * Q, y: G.y + d[1] * Q, r: 36}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({a: clamp(round(atan2(x - G.x, G.y - y) / RAD / 5) * 5, 0, 90)}, 'a'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.pair) pair(g, w, h, m); else if (ui.arrows) arrows(g, w, h, m); else if (ui.squares) squares(g, w, h, m); else if (ui.avg) average(g, w, h, m); else if (ui.bench) bench(g, w, h, m); else if (ui.lone) lone(g, w, h, m); else measure(g, w, h, m);
    },
  };
  const ceil10 = v => Math.ceil(v / 10) * 10;
  /* ══ 2. 여러 장 ══ */
  const CNT = '#7b5a2e', LAST = C.blue, EACH = C.plum;
  const pct = v => trim(v * 100, 1);
  /* 라이트 박스 위에 겹친 네모 판. 겹친 곳마다 지나온 빛을 따로 셈해 칠한다. list: [중심 x, 방향, 색] 을 아래에 놓인 것부터 */
  const table = (g, w, h, m) => {
    const {small, A, ui, s, mem} = m, W = w - A.x0, cx = A.x0 + W * (small ? .5 : .485), cy = A.y0 + (h - A.y0) * (small ? .5 : .5), S = small ? 128 : min(250, (h - A.y0) * .56), bw = small ? 366 : min(W - 50, 740), bh = small ? 214 : min(h - A.y0 - 44, 430), off = S * .27;
    /* 상자 */
    g.save(); g.shadowColor = 'rgba(30,45,70,.25)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, cx - bw / 2, cy - bh / 2, bw, bh, small ? 10 : 18, '#c9d2db'); g.restore();
    const q = small ? 7 : 14; pen.box(g, cx - bw / 2 + q, cy - bh / 2 + q, bw - q * 2, bh - q * 2, small ? 5 : 8, shade(1));
    if (!small) pen.text(g, '빛이 나오는 책상', cx - bw / 2 + q + 14, cy - bh / 2 + q + 18, 14, {al: 'left', halo: 0, c: C.soft});
    const mid = ui.three ? s.T : 45, inn = ui.none ? 0 : ui.top || ui.three ? 1 : still ? 1 : ease((m.t - .2) / 1.3), my = cy + (1 - inn) * (bh * .5 + S), P = {a: [cx - off, cy, 0, FIRST], b: [cx + off, cy, 90, LAST], c: [cx, my, mid, MID]};
    const order = ui.none ? ['a', 'b'] : ui.top ? ['a', 'b', 'c'] : ['a', 'c', 'b'];
    if (ui.none && ui.wait3) P.c = [cx + bw / 2 - S * .2, cy, 45, MID];
    const path = (k, f) => { const [x, y, a] = P[k]; g.save(); g.translate(x, y); g.rotate(a * RAD); g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.restore(); f(); };
    const fill = ks => { g.save(); ks.forEach(k => path(k, () => g.clip())); g.fillStyle = shade(M.chain(ks.map(k => P[k][2])).at(-1)); g.fillRect(cx - bw, cy - bh, bw * 2, bh * 2); g.restore(); };
    g.save(); g.beginPath(); g.roundRect(cx - bw / 2 + q, cy - bh / 2 + q, bw - q * 2, bh - q * 2, small ? 5 : 8); g.clip();
    for (const k of order) fill([k]);
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) fill([order[i], order[j]]);
    if (order.length > 2) fill(order);
    for (const k of order) {
      const [x, y, a, c] = P[k]; g.save(); g.translate(x, y); g.rotate(a * RAD);
      for (let d = -S / 2 + 5; d < S / 2; d += small ? 8 : 13) pen.line(g, [[d, -S / 2], [d, S / 2]], 'rgba(60,80,110,.13)', 1);
      g.strokeStyle = c; g.lineWidth = small ? 2.6 : 4.4; g.setLineDash([]); g.strokeRect(-S / 2, -S / 2, S, S);
      g.restore();
    }
    g.restore();
    /* 판의 방향 화살표: 겹치지 않은 쪽 */
    const L = S * .2, ax = small ? .39 : .39;
    both(g, P.a[0] - S * ax, cy - S * .27, 0, -L * .8, FIRST, small ? 3 : 5); both(g, P.b[0] + S * (ax - .07), cy - S * .36, L * .62, 0, LAST, small ? 3 : 5);
    if (!ui.none) { const u = up(mid), v = up(mid + (mid <= 45 ? 0 : 180)); const X = P.c[0], Y = my; if (inn > .9) { const e = S * .5; for (const z of [1]) both(g, X + u[0] * e * z, Y + u[1] * e * z, u[0] * L * .8, u[1] * L * .8, MID, small ? 3 : 5); } }
    /* 가운데의 밝기 */
    const I = M.chain(order.map(k => P[k][2])).at(-1), done = inn > .98;
    if (ui.none && ui.say0) pen.chip(g, small ? '캄캄해요' : '겹친 곳은 캄캄해요', cx, cy, small ? 13 : 17, {W: w});
    else if (ui.q) pen.text(g, '?', cx, cy, small ? 34 : 60, {halo: small ? 5 : 8, w: 600});
    else if (done && ui.frac) pen.chip(g, ui.frac, cx, cy, small ? 15 : 22, {c: LUX, W: w});
    if (ui.three) { if (ui.q) pen.chip(g, `가운데 판 ${num(s.T)}°`, cx - bw / 2 + q + (small ? 8 : 20), cy + bh / 2 - q - (small ? 17 : 28), small ? 13 : 17, {al: 'left', c: MID, W: w}); else pen.chip(g, `${pct(I)}%`, cx, cy, small ? 15 : 22, {c: LUX, W: w}); if (ui.k) { const k = two.knobs(m)[0]; pen.knob(g, k.x, k.y, MID, s.T * RAD, m.hot === 'T' || m.hold === 'T', small ? 11 : 15); } }
    if (ui.lab) { const y = cy - S / 2 - (small ? 13 : 24); if (!small) { pen.text(g, '첫 판', P.a[0] - S * .2, y, 16, {c: FIRST, w: 600}); pen.text(g, '마지막 판', P.b[0] + S * .2, y, 16, {c: LAST, w: 600}); } }
  };
  const tgeo = m => { const {small, A, w, h} = m, W = w - A.x0, S = small ? 128 : min(250, (h - A.y0) * .56); return {cx: A.x0 + W * (small ? .5 : .485), cy: A.y0 + (h - A.y0) * .5, S}; };

  /* 여덟 줄로 나눠 그린 빛 */
  const lanes = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), W = x1 - x0, cy = top + H * (small ? .45 : .45), R = small ? 66 : min(128, H * .33), P = [.25, .5, .75].map(k => x0 + W * k), gap = R * 1.62 / 7, xs = x0 + (small ? 14 : 36), xe = x1 - (small ? 24 : 64);
    card(g, x0, top, W, H);
    const life = [0, 2, 1, 3, 1, 2, 1, 3].map((v, i) => [0, 1, 0, 2, 0, 1, 0, 3][i]);   // 줄마다 몇 번째 판까지 지나는가
    const t = still ? .35 : m.t;
    for (let i = 0; i < 8; i++) {
      const y = cy + (i - 3.5) * gap, e = life[i] === 3 ? xe : P[life[i]];
      pen.line(g, [[xs, y], [e, y]], 'rgba(233,171,28,.42)', small ? 2.4 : 4.6);
      for (let x = xs + ((t * (small ? 46 : 92) + i * 17) % (small ? 24 : 44)); x < e - 3; x += small ? 24 : 44) pen.line(g, [[x, y], [min(e, x + (small ? 7 : 14)), y]], GOLD, small ? 4 : 7.5);
      if (life[i] < 3) pen.dot(g, e, y, small ? 2.4 : 4.4, 'rgba(90,100,115,.6)');
    }
    [[0, FIRST], [45, MID], [90, LAST]].forEach(([a, c], i) => { plate(g, P[i], cy, R, a, c, small, {fill: 'rgba(150,172,198,.3)'}); pen.text(g, `${a}°`, P[i], top + (small ? 14 : 26), small ? 14 : 19, {halo: 0, w: 600, c}); });
    /* 눈 */
    { const z = small ? .55 : 1.1, X = xe + (small ? 9 : 26); g.beginPath(); g.moveTo(X - 14 * z, cy); g.quadraticCurveTo(X, cy - 17 * z, X + 18 * z, cy); g.quadraticCurveTo(X, cy + 17 * z, X - 14 * z, cy); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#46596a'; g.lineWidth = 2.4 * z; g.setLineDash([]); g.stroke(); pen.dot(g, X, cy, 8 * z, '#5b7f9c'); pen.dot(g, X - 1 * z, cy, 4 * z, '#1f2a33'); }
    const mids = [(x0 + P[0] - R * K) / 2, (P[0] + P[1]) / 2, (P[1] + P[2]) / 2, (P[2] + x1) / 2], y = top + H - (small ? 38 : 66);
    ['처음', '½', '¼', '⅛'].forEach((v, i) => { pen.text(g, v, mids[i], y + (small ? 0 : 0), small ? (i ? 19 : 14) : i ? 32 : 20, {halo: 0, w: 600, c: LUX}); pen.text(g, `${[8, 4, 2, 1][i]}줄`, mids[i], y + (small ? 20 : 34), small ? 13 : 16, {halo: 0, c: C.soft}); });
    for (const p of P) pen.text(g, small ? '절반' : '절반만', p, y + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft, w: 600});
  };

  /* 화살표가 판마다 돌아가는 모습. (ox, oy) 는 왼쪽 아래 모서리, R 은 첫 화살표의 길이 */
  const spiral = (g, m, ox, oy, R, n, T, o = {}) => {
    const {small} = m, d = M.dirs(n, T), pts = []; let L = 1;
    pen.line(g, Array.from({length: 31}, (_, i) => { const u = up(i * T / 30); return [ox + u[0] * R, oy + u[1] * R]; }), '#cfd8e0', small ? 1.4 : 2, [4, 4]);
    { const u = up(T); pen.line(g, [[ox, oy], [ox + u[0] * R * 1.04, oy + u[1] * R * 1.04]], 'rgba(35,96,196,.5)', small ? 1.4 : 2, [6, 5]); }
    d.forEach((a, i) => { if (i) L *= M.amp(a - d[i - 1]); const u = up(a); pts.push([ox + u[0] * R * L, oy + u[1] * R * L]); });
    if (o.fill) for (let i = 1; i < pts.length; i++) pen.area(g, [[ox, oy], pts[i - 1], pts[i]], i % 2 ? 'rgba(160,58,148,.12)' : 'rgba(160,58,148,.06)');
    for (let i = 1; i < pts.length; i++) pen.line(g, [pts[i - 1], pts[i]], '#8b97a2', small ? 1.4 : 2, n > 6 ? null : [4, 3]);
    const thin = n > 7;
    pts.forEach((p, i) => { const last = i === pts.length - 1, first = !i; if (!last && !first) (thin ? pen.line(g, [[ox, oy], p], 'rgba(160,58,148,.45)', small ? 1 : 1.6) : pen.arrow(g, ox, oy, p[0], p[1], MID, small ? 3 : 5)); });
    pen.arrow(g, ox, oy, pts[0][0], pts[0][1], FIRST, small ? 3.6 : 6);
    const e = pts.at(-1); if (hypot(e[0] - ox, e[1] - oy) > 4) pen.arrow(g, ox, oy, e[0], e[1], AMP, small ? 4.6 : 8); else pen.dot(g, ox, oy, small ? 5 : 8, AMP);
    return {L, e};
  };
  const spirals = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), gap = small ? 6 : 14, cw = (x1 - x0 - gap * 2) / 3, R = min(cw - (small ? 26 : 56), H - (small ? 92 : 156));
    [0, 1, 2].forEach(n => {
      const x = x0 + n * (cw + gap), ox = x + (cw - R) / 2, oy = top + (small ? 30 : 58) + R + (small ? 6 : 10), on = still || m.t > .3 + n * .8;
      card(g, x, top, cw, H);
      pen.text(g, n ? `사이에 ${n}장` : small ? '없을 때' : '사이에 없을 때', x + cw / 2, top + (small ? 15 : 28), small ? 13.5 : 17, {halo: 0, w: 600, c: CNT});
      if (!on) return;
      const q = spiral(g, m, ox, oy, R, n, 90, {fill: 1});
      pen.text(g, small ? `진폭 ${trim(q.L, 2)}` : `남은 진폭 ${trim(q.L, 2)}`, x + cw / 2, oy + (small ? 20 : 34), small ? 13.5 : 18, {halo: 0, w: 600, c: AMPT});
      pen.text(g, small ? `밝기 ${trim(q.L * q.L, 2)}` : `밝기는 첫 판의 ${trim(q.L * q.L * 100, 0)}%`, x + cw / 2, oy + (small ? 38 : 62), small ? 13.5 : 16, {halo: 0, w: 600, c: LUX});
    });
  };
  /* 판마다 곱하기 */
  const chains = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), gap = small ? 6 : 14, rh = (H - gap) / 2, W = x1 - x0, t = still ? 99 : m.t;
    [[1, [0, 45, 90], '½', '한 장: 45°씩'], [2, [0, 30, 60, 90], '¾', '두 장: 30°씩']].forEach(([n, d, f, name], r) => {
      const y = top + r * (rh + gap), I = [1, ...M.chain(d)], base = y + rh - (small ? 9 : 18), full = rh - (small ? 34 : 62), sl = (W - (small ? 16 : 44)) / 5, X = i => x0 + (small ? 8 : 22) + sl * (i + .5), bw = small ? 34 : 62;
      card(g, x0, y, W, rh);
      pen.text(g, name, x0 + (small ? 9 : 20), y + (small ? 13 : 23), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c: CNT});
      I.forEach((v, i) => {
        if (t < .3 + i * .55 + r * .5) return;
        const hh = full * v, yy = base - hh;
        pen.box(g, X(i) - bw / 2, base - full, bw, full, 3, '#edf1f5'); pen.box(g, X(i) - bw / 2, yy, bw, hh, 3, i === I.length - 1 ? AMP : GOLD);
        if (i) pen.line(g, [[X(i) - bw / 2, base - full * I[i - 1]], [X(i) + bw / 2, base - full * I[i - 1]]], '#8b97a2', 1.2, [3, 3]);
        pen.text(g, `${pct(v)}%`, X(i), yy - (small ? 8 : 13) < y + 12 ? yy + 14 : hh > full * .9 ? yy + (small ? 10 : 18) : yy - (small ? 8 : 13), small ? 13 : 17, {halo: small ? 3 : 5, w: 600, c: i === I.length - 1 ? AMPT : LUX});
        if (i) { const px = (X(i - 1) + X(i)) / 2; pen.text(g, `× ${i === 1 ? '½' : f}`, px, base - full * (small ? .44 : .3), small ? 13 : 17, {halo: small ? 3 : 5, w: 600, c: i === 1 ? FIRST : EACH}); if (!small) { const c = i === 1 ? FIRST : i === I.length - 1 ? LAST : MID; plate(g, px, base - full * .72, 25, d[i - 1], c, 1, {w: 2.4, aw: 2.2}); } }
      });
    });
  };
  /* 판을 차례로 세운 모습. 화살표 끝을 이으면 비틀린 계단이 된다 */
  const corridor = (g, m, x0, x1, cy, R, n, T, o = {}) => {
    const {small} = m, N = round(n), d = M.dirs(N, T), I = M.chain(d), k = N + 2, z = small ? .5 : 1.05, xl = x0 + (small ? 48 : 104), xe = x1 - (small ? 34 : 74), X = i => mix(xl + R * K + (small ? 8 : 26), xe - R * K - (small ? 12 : 34), i / (k - 1));
    beam(g, xl, X(0), cy, R * .9, 1); torch(g, xl, cy, z);
    for (let i = 0; i < k; i++) beam(g, X(i), i === k - 1 ? xe : X(i + 1), cy, R * .9, I[i]);
    for (let i = 0; i < k; i++) { const c = !i ? FIRST : i === k - 1 ? LAST : MID, thin = N > 7; plate(g, X(i), cy, R, d[i], c, small, {fill: `rgba(150,172,198,${thin ? .1 : .26})`, w: thin && i && i < k - 1 ? (small ? 1.2 : 1.8) : small ? 2.6 : 4.4, aw: thin && i && i < k - 1 ? (small ? 1.4 : 2.4) : small ? 2.4 : 4.2}); }
    if (N) pen.line(g, d.map((a, i) => { const v = vec(a, R * .94); return [X(i) + v[0], cy + v[1]]; }), 'rgba(217,100,12,.75)', small ? 1.8 : 3);
    /* 나온 빛을 받는 흰 판 */
    pen.box(g, xe, cy - R * .92, small ? 9 : 17, R * 1.84, 3, '#6d7985'); pen.box(g, xe + 1, cy - R * .92 + 2, small ? 5 : 9, R * 1.84 - 4, 2, shade(I.at(-1) * 2));
    return {X, k, I, xe, xl};
  };
  const many = (g, w, h, m) => {
    const {small, A, s, fs} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), h1 = H * (small ? .5 : .47), n = round(s.n);
    corridor(g, m, x0, x1, top + h1 * .55, small ? 46 : min(92, h1 * .43), n, 90);
    const gy = top + h1 + (small ? 12 : 26), gh = H - h1 - (small ? 12 : 26), l = small ? 40 : 62, X = i => x0 + l + (x1 - x0 - l - (small ? 14 : 34)) * i / 17, Y = v => gy + gh - (small ? 21 : 38) - (gh - (small ? 34 : 66)) * v / .5;
    card(g, x0, gy, x1 - x0, gh);
    pen.line(g, [[X(0), Y(.5)], [X(17), Y(.5)]], C.green, small ? 1.6 : 2.4, [7, 5]); pen.text(g, '50%', X(0) - (small ? 6 : 10), Y(.5), small ? 13 : 15, {al: 'right', halo: 0, c: C.green, w: 600});
    pen.line(g, [[X(0), Y(.52)], [X(0), Y(0)], [X(17), Y(0)]], '#8b97a2', 1.6);
    for (let i = 0; i <= 17; i++) pen.dot(g, X(i), Y(M.out(i, 90)), small ? 2.8 : 4.6, i <= n ? AMP : '#ccd5dd');
    pen.dot(g, X(n), Y(M.out(n, 90)), small ? 5 : 8.5, AMPT);
    pen.chip(g, `${n}장, ${pct(M.out(n, 90))}%`, X(n) + (n > 11 ? -(small ? 6 : 10) : small ? 8 : 14), Y(M.out(n, 90)) + (small ? 17 : 28), small ? 13 : 17, {al: n > 11 ? 'right' : 'left', c: AMPT, W: w});
    for (const i of [0, 5, 10, 17]) pen.text(g, i ? `${i}` : '0장', X(i), Y(0) + (small ? 11 : 19), small ? 13 : 15, {halo: 0, c: C.soft});
  };
  const free2 = (g, w, h, m) => {
    const {small, A, s, ui, fs} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 8 : 26), n = round(s.n), T = s.T, cw = small ? 142 : min(296, H * .82), cx = x1 - cw, R = cw - (small ? 34 : 68), oy = top + (small ? 26 : 48) + R + (small ? 4 : 6);
    const q = corridor(g, m, x0, cx - (small ? 2 : 12), top + H * (small ? .44 : .45), small ? 62 : min(108, H * .27), n, T), I = M.out(n, T);
    card(g, cx, top, cw, H);
    pen.text(g, small ? '화살표의 길이' : '앞에서 본 화살표', cx + cw / 2, top + (small ? 13 : 24), small ? 13 : 16, {halo: 0, c: C.soft, w: 600});
    const p = spiral(g, m, cx + (small ? 15 : 32), oy, R, n, T, {fill: n < 8});
    pen.text(g, ui.q ? '밝기 ?' : small ? `첫 판의 ${trim(p.L * p.L * 100, 0)}%` : `밝기는 첫 판의 ${trim(p.L * p.L * 100, 0)}%`, cx + cw / 2, min(top + H - (small ? 14 : 24), oy + (small ? 40 : 46)), small ? 13.5 : 18, {halo: 0, w: 600, c: LUX});
    if (!ui.q) pen.chip(g, small ? `나온 빛 ${pct(I)}%` : `나온 빛은 처음의 ${pct(I)}%`, (x0 + cx) / 2, top + H - (small ? 16 : 30), small ? 13.5 : 18, {c: LUX, W: w});
    else pen.chip(g, n ? '사이에 30° 판' : '사이에 아무것도 없어요', (x0 + cx) / 2, top + H - (small ? 16 : 30), small ? 13 : 16, {c: CNT, W: w});
  };

  const D2 = s => (s.mode ? s.T : M.turn(s.n, s.T)), Kp = s => M.keep(D2(s)), Out = s => (s.mode ? M.three(s.T) : M.out(s.n, s.T));
  const two = {
    k: '여러 장', nick: '여러 장 끼우기', s: {n: 1, T: 90, mode: 0}, b: {n: 1, T: 90, mode: 0}, act: 'n', cols: '1.05fr 1fr 1.05fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '사이에 끼운 장수', u: '장', min: 0, max: 17, step: 1, x0: 0, c: CNT, tag: () => ''},
      T: {i: 1, at: [0, 1], n: s => (s.mode ? '가운데 판의 각' : '마지막 판의 각'), u: '°', min: 0, max: 90, step: 5, x0: 0, c: LAST, tag: () => ''},
      d: {at: [1, .5], n: '한 장마다 돌린 각', u: '°', d: 1, fmt: v => trim(v, 1), c: EACH, tag: () => '', f: D2, lo: () => 0, hi: () => 97, e: s => `${tint(LAST, num(s.T) + '°')} ÷ ${round(s.n) + 1}`},
      k: {at: [2, .5], n: '한 장마다 남는 몫', u: '%', d: 1, fmt: v => trim(v, 1), c: GOLD, t: LUX, tag: () => '', f: s => 100 * Kp(s), lo: () => 0, hi: () => 108, e: s => `cos² ${tint(EACH, trim(D2(s), 1) + '°')}`},
      I: {at: [3, .5], n: '처음 빛에서 나온 몫', u: '%', d: 1, fmt: v => trim(v, 1), c: AMP, t: AMPT, tag: () => '', f: s => 100 * Out(s), lo: () => 0, hi: () => 54, e: s => { const n = round(s.n) + 1; return `½ × ${tint(LUX, trim(Kp(s), 2))}${n > 1 ? `를 ${n}번` : ''}`; }},
    },
    l: [['n', 'd', '많을수록 조금씩'], ['T', 'd'], ['d', 'k', '덜 돌수록 많이'], ['k', 'I', '판마다 곱해요']],
    tick(m) { if (m.ui.grow && !m.tw) { const n = still ? 8 : [0, 1, 2, 3, 5, 8, 12, 17, 17][floor(m.t / 1.15) % 9]; if (n !== m.s.n) { m.s.n = n; m.dirty = true; } } },
    steps: [
      {
        k: '예상', h: '캄캄한 두 판 사이에<br>한 장 더 끼우면 얼마일까요?', p: '직각으로 겹친 두 판은 빛을 모두 막아요. 사이에 45° 판을 끼우면 빛이 다시 나온다는 것은 알고 있어요. 처음 빛의 얼마일까요?',
        s: {n: 0, T: 90}, show: [], fix: 1, ui: {table: 1, none: 1, say0: 1, lab: 1}, ask: ['2분의 1', '4분의 1', '8분의 1'],
        a: {h: '처음 빛의<br>8분의 1이 나와요', show: ['I'], s: {n: 1}, ui: {table: 1, frac: '⅛', lab: 1}, p: ['첫 판 한 장만 지나도 이미 절반이에요. 판을 두 장 더 지나면 더 줄어요.', '두 번만 줄었다고 본 값이에요. 판은 모두 세 장이지요.', '맞아요. 판이 세 장이니 세 번 줄어요. 하나씩 따라가 볼까요?']},
        go: '한 장씩 따라가기',
      },
      {
        k: '절반씩', h: '판을 지날 때마다<br>절반씩 남아요', p: '첫 판은 보통 빛을 절반으로 줄여요. 그다음은 45°씩 기울었으니 cos²45° = ½, 또 절반이에요. ½ × ½ × ½ = ⅛이지요.',
        s: {n: 1, T: 90}, show: ['d', 'k', 'I'], lit: ['k', 'I'], fix: 1, ui: {lanes: 1},
      },
      {
        k: '나선', h: '조금씩 돌려 가면<br>화살표가 덜 짧아져요', p: '한 번에 90°를 돌면 몫이 0이에요. 45°에서 한 번, 30°와 60°에서 두 번 쉬어 가면 직각 삼각형을 이어 붙인 나선이 되어 끝까지 남아요. 빛의 방향도 함께 돌아가요.',
        s: {n: 2, T: 90}, show: ['d'], lit: ['n', 'd'], fix: 1, ui: {spirals: 1},
      },
      {
        k: '합치기', h: '두 장을 30°씩 끼우면<br>21%가 나와요', p: '첫 판에서 ½, 그 뒤로 cos²30° = ¾을 세 번 곱해요. ½ × ¾ × ¾ × ¾ ≈ 0.21이에요. 판이 한 장 늘었는데 12.5%보다 더 밝아요.',
        s: {n: 2, T: 90}, b: {n: 1, T: 90}, fix: 1, ui: {chains: 1},
      },
      {
        k: '더 많이', h: '많이 끼울수록<br>첫 판의 빛이 다 나와요', p: '17장을 5°씩 끼우면 43.6%예요. 막는 판을 더할수록 밝아지지요. 액정도 층층이 조금씩 돌아간 분자로 빛의 방향을 돌려요. 실제 판은 저마다 빛을 조금씩 더 삼켜서 이만큼 밝지는 않아요.',
        s: {n: 0, T: 90}, b: {n: 1, T: 90}, fix: 1, ui: {many: 1, grow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.n) ? `${num(s.n)}장을 끼우면<br>처음 빛의 ${pct(Out(s))}%가 나와요` : `사이에 판이 없으면<br>처음 빛의 ${pct(Out(s))}%예요`), p: '장수와 마지막 판의 각을 바꿔 보세요. 사이의 판은 똑같은 각으로 나눠 끼워요. <b>I = ½ I₀ (cos²θ)ⁿ⁺¹</b>',
        s: {n: 3, T: 90}, b: {n: 1, T: 90}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60° 엇갈린 두 판 사이에<br>30° 판을 끼우면 얼마가 될까요?', p: '판을 끼우기 전에는 첫 판을 지난 빛의 cos²60° = ¼이 나왔어요. cos²30° = ¾이에요.',
            s: {n: 0, T: 60}, b: {n: 0, T: 60}, show: [], fix: 1, ui: {free: 1, q: 1}, after: {q: 0}, then: m => { m.set({n: 1}); }, ask: ['3/16', '9/16', '3/4'], ok: 1,
            yes: '맞았어요. 9/16으로 늘어요', yp: '30°씩 두 번 돌았으니 ¾ × ¾ = 9/16, 약 56%예요. 끼우기 전의 ¼보다 두 배 넘게 밝아요.',
            why: ['처음의 ¼에 ¾을 곱한 값이에요. 가운데 판을 지나면 마지막 판과 벌어진 각도 30°로 줄어요.', '', '30° 판 하나만 지난 값이에요. 마지막 판도 30° 더 기울어 있어요.'],
          },
          {
            h: '가운데 판을 돌려<br>가장 밝게 만드세요', p: '아래 판은 세로, 위 판은 가로예요. 사이에 낀 판을 돌려 가장 밝은 각에서 확인해 보세요.',
            s: {n: 1, T: 10, mode: 1}, b: {n: 1, T: 10, mode: 1}, act: 'T', show: [], lit: ['T'], keep: 1, fix: ['n'], ui: {table: 1, three: 1, k: 1, q: 1}, btn: '확인', after: {q: 0, k: 0}, ok: m => m.s.T === 45,
            yes: '맞았어요. 45°예요', yp: '첫 판과 벌어진 각이 θ면 마지막 판과는 90° − θ예요. 한쪽을 줄이면 다른 쪽이 늘어서 똑같이 나눈 45°에서 가장 밝아요. 처음 빛의 12.5%예요.',
            no: ({s}) => (s.T < 5 || s.T > 85 ? '한쪽 판과 나란해서 다른 판에 모두 막혀요.' : `${num(s.T)}°면 처음 빛의 ${pct(M.three(s.T))}%예요. 두 판과 벌어진 각을 견주어 보세요.`),
          },
          {
            h: '45° 판을 사이가 아니라<br>맨 위에 올리면요?', p: '아래부터 세로 판, 가로 판, 45° 판의 차례로 쌓아요.',
            s: {n: 1, T: 90}, b: {n: 1, T: 90}, show: [], lit: [], keep: 1, fix: 1, ui: {table: 1, none: 1, lab: 1, q: 1}, after: {none: 0, top: 1, q: 0, frac: '0'}, ask: ['똑같이 ⅛이 나온다', '여전히 캄캄하다', '¼이 나온다'], ok: 1,
            yes: '맞았어요. 여전히 캄캄해요', yp: '세로 판과 가로 판을 지나며 이미 빛이 0이 됐어요. 그 뒤에 무엇을 놓아도 0이에요. 사이에 끼워야 빛의 방향을 미리 돌려 줄 수 있어요.',
            why: ['판은 같아도 차례가 달라요. 세로 판을 지난 빛이 바로 만나는 판은 무엇일까요?', '', '빛이 맨 위 판에 닿기 전에 어떤 판들을 지났는지 따라가 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.three || !m.ui.k) return []; const {cx, cy, S} = tgeo(m), u = up(m.s.T), r = S * .5 + (m.small ? 2 : 6); return [{id: 'T', x: cx + u[0] * r, y: cy + u[1] * r, r: 40}]; },
    pull(m, id, x, y) { const {cx, cy} = tgeo(m); m.set({T: clamp(round(atan2(x - cx, cy - y) / RAD / 5) * 5, 0, 90)}, 'T'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m, '#e9eef6', '#f9fafd');
      if (ui.table) table(g, w, h, m); else if (ui.lanes) lanes(g, w, h, m); else if (ui.spirals) spirals(g, w, h, m); else if (ui.chains) chains(g, w, h, m); else if (ui.many) many(g, w, h, m); else free2(g, w, h, m);
    },
  };
  Flow.add('G3-07', {parts: [one, two]});
})();
