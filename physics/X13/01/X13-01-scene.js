/* X13-01 유효 퍼텐셜: ① 태양을 도는 1 kg 의 돌과 거리만의 골짜기 ② 힘이 1/rⁿ 일 때 원 궤도를 살짝 건드리기. 계산은 X13-01-model.js
   궤도와 거리는 한 화면 안에서 같은 비율, 태양 · 별 · 행성은 크게 그렸다. 공의 자리는 언제나 행성까지의 거리다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X13_01, K = M.K;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math, TAU = 2 * PI;
  const ANG = C.blue, SIDE = C.orange, SIDET = C.orangeT, DEEP = '#5a5fb0', LAND = '#3d7f52', DIST = '#1f7a83', EN = C.plum, INOUT = '#a3761a', POW = C.red;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, A) => { const T = A[A.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < A.length - 2 && u >= A[i + 1][0]) i++; return mix(A[i][1], A[i + 1][1], ease((u - A[i][0]) / (A[i + 1][0] - A[i][0]))); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, '#fdfefe'); g.restore(); };
  const ring = (g, x, y, r, c, w, dash, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 흰 테를 두른 화살표 */
  const force = (g, a, b, c, w = 6) => {
    const x = a[0], y = a[1], L = hypot(b[0] - x, b[1] - y); if (L < 4) return;
    const u = [(b[0] - x) / L, (b[1] - y) / L], n = [-u[1], u[0]], k = min(w * 2.5, L * .62), q = w / 2, e = w * 1.45 * min(1, k / (w * 1.6)), at = (d, s) => [x + u[0] * d + n[0] * s, y + u[1] * d + n[1] * s], P = [at(0, -q), at(L - k, -q), at(L - k, -e), at(L, 0), at(L - k, e), at(L - k, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3); pen.area(g, P, c);
  };

  /* ══ 하늘과 별 ══ */
  const sky = (g, w, h, top = '#e6eff2', low = '#f8f1e3') => pen.fade(g, 0, 0, w, h, top, low);
  const sun = (g, x, y, r, c = ['#fff4cf', '#fbc748', '#ef9d1f']) => {
    const s = g.createRadialGradient(x, y, r * .7, x, y, r * 3); s.addColorStop(0, 'rgba(255,190,60,.55)'); s.addColorStop(.4, 'rgba(255,206,110,.2)'); s.addColorStop(1, 'rgba(255,214,130,0)'); pen.dot(g, x, y, r * 3, s);
    const b = g.createRadialGradient(x - r * .2, y - r * .25, r * .1, x, y, r); b.addColorStop(0, c[0]); b.addColorStop(.55, c[1]); b.addColorStop(1, c[2]); pen.dot(g, x, y, r, b);
  };
  /* 별빛을 받는 쪽이 밝은 행성. (sx, sy) 는 별의 자리 */
  const COL = {blue: ['#d6f0f5', '#3f97a8', '#17434f'], red: ['#ffdcc8', '#c9663e', '#5e2413'], rock: ['#efe6da', '#9b8773', '#4b3d31']};
  const world = (g, x, y, r, sx, sy, k = 'blue', a = 1) => {
    const L = hypot(sx - x, sy - y) || 1, u = (sx - x) / L * r, v = (sy - y) / L * r, s = g.createRadialGradient(x + u * .6, y + v * .6, r * .05, x + u * .25, y + v * .25, r * 1.5), c = COL[k];
    s.addColorStop(0, c[0]); s.addColorStop(.42, c[1]); s.addColorStop(1, c[2]); g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r + 1.6, 'rgba(255,255,255,.95)'); pen.dot(g, x, y, r, s); g.restore();
  };

  /* ══ 거리의 그래프 ══ 가로는 거리, 세로는 에너지. 땅의 높이가 유효 퍼텐셜이다 */
  const plot = (x, y, w, h, r0, r1, lo, hi, p) => ({x, y, w, h, r0, r1, lo, hi, x0: x + p.l, x1: x + w - p.r, y0: y + p.t, y1: y + h - p.b, X: r => x + p.l + (w - p.l - p.r) * (r - r0) / (r1 - r0), Y: u => y + h - p.b - (h - p.t - p.b) * (u - lo) / (hi - lo)});
  const inside = (g, G, f) => { g.save(); g.beginPath(); g.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); g.clip(); f(); g.restore(); };
  const curve = (G, f, a = G.r0, b = G.r1, n = 150) => { const P = []; for (let i = 0; i <= n; i++) { const r = a + (b - a) * i / n; if (r <= .02) continue; const y = G.Y(f(r)); P.push([G.X(r), clamp(y, G.y0 - 60, G.y1 + 60)]); } return P; };
  const land = (g, G, f, o = {}) => inside(g, G, () => {
    const P = curve(G, f, o.a, o.b), s = g.createLinearGradient(0, G.y0, 0, G.y1); s.addColorStop(0, '#d5e6c8'); s.addColorStop(1, '#a9cda0');
    g.globalAlpha *= o.al ?? 1; pen.area(g, [[P[0][0], G.y1 + 2], ...P, [P[P.length - 1][0], G.y1 + 2]], s); pen.line(g, P, LAND, o.w || 4);
  });
  /* 땅 위를 구르는 공: 땅에 수직으로 반지름만큼 떠 있다 */
  const roll = (g, G, f, r, R, o = {}) => {
    const d = 1e-3, x = G.X(r), y = G.Y(f(r)), a = [G.X(r + d) - G.X(r - d), G.Y(f(r + d)) - G.Y(f(r - d))], L = hypot(...a) || 1, n = [a[1] / L, -a[0] / L], X = x + n[0] * (R + 1.5), Y = y + n[1] * (R + 1.5);
    if (Y < G.y0 - R * 2 || X > G.x1 + R) return null;
    g.save(); g.shadowColor = 'rgba(20,40,40,.3)'; g.shadowBlur = 5; g.shadowOffsetY = 1.5; pen.dot(g, X, Y, R + 1.6, '#fff'); g.restore(); pen.ball(g, X, Y, R, o.c || '#3f97a8'); return [X, Y];
  };
  /* 줄여 놓은 자리표 */
  const spot = m => { const {A, small, w, h} = m, x0 = A.x0 + (small ? 6 : 8), W = A.x1 - x0 - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 32); void w; return {x0, W, y0, y1, H: y1 - y0}; };

  /* ══ 1. 갇힌 공전 ══ */
  const YR = 3.7, B1 = {l: 1, h: 1.1};                         // 화면에서 1년이 몇 초
  const NR = s => M.near(s.l, s.h), FR = s => M.far(s.l, s.h), RO = s => M.ring(s.l), EE = s => M.bed(s.l) + s.h, kept = {}, orb = (l, h) => { const k = l.toFixed(4) + '/' + h.toFixed(4); if (!kept[k]) { if (Object.keys(kept).length > 400) for (const q in kept) delete kept[q]; kept[k] = M.orbit(l, M.ecc(l, h)); } return kept[k]; };
  const POT = l => r => M.veff(r, l);
  /* 태양계: 가장 가까운 점이 왼쪽. 태양의 자리는 움직이지 않는다 */
  const field = (m, b, l, h, L = 1.06, R = 2.04) => { const l0 = max(L, M.near(l, h) * 1.05), r0 = max(R, M.far(l, h) * 1.03), up = max(1.2, orb(l, h).b * 1.05), S = min(b.w / (l0 + r0), b.h / 2 / up); return {S, x: b.x + (b.w - (l0 + r0) * S) / 2 + l0 * S, y: b.y + b.h / 2, at: (r, f) => { const X = b.x + (b.w - (l0 + r0) * S) / 2 + l0 * S; return [X - r * S * cos(f), b.y + b.h / 2 + r * S * sin(f)]; }}; };
  const path = (F, o, a = -PI, b = PI, n = 120) => Array.from({length: n + 1}, (_, i) => { const f = a + (b - a) * i / n; return F.at(o.pt(f).r, f); });
  const road = (g, F, o, c, w, dash) => pen.line(g, path(F, o), c, w, dash);
  /* 행성과 태양까지의 거리. q 는 궤도의 지금 상태 */
  const ride = (g, m, F, q, o = {}) => {
    const p = F.at(q.r, q.f), {small} = m, R = small ? 6.5 : 11;
    if (o.d !== 0) pen.line(g, [[F.x, F.y], p], DIST, small ? 2.4 : 4);
    sun(g, F.x, F.y, small ? 8 : 15);
    if (o.v) { const u = [sin(q.f), cos(q.f)], k = o.v * q.vt + R; force(g, [p[0] + u[0] * R, p[1] + u[1] * R], [p[0] + u[0] * k, p[1] + u[1] * k], ANG, small ? 4 : 7); }
    if (o.w) { const z = q.vr < 0 ? -1 : 1, u = [-cos(q.f) * z, sin(q.f) * z], k = o.w * abs(q.vr) + R; force(g, [p[0] + u[0] * R, p[1] + u[1] * R], [p[0] + u[0] * k, p[1] + u[1] * k], INOUT, small ? 4 : 7); }
    world(g, p[0], p[1], R, F.x, F.y, o.k); return p;
  };
  const two = m => { const b = spot(m), {small} = m, k = small ? .47 : .47; return {o: {x: b.x0, y: b.y0 + (small ? 2 : 6), w: b.W * k - (small ? 2 : 14), h: b.H - (small ? 24 : 40)}, c: {x: b.x0 + b.W * (small ? .49 : .485), y: b.y0, w: b.W * (small ? .51 : .515), h: b.H}, b}; };
  const pad = m => (m.small ? {l: 8, r: 6, t: 24, b: 40} : {l: 18, r: 16, t: 42, b: 58});
  const valley = (m, c, s) => { const lo = M.bed(s.l) * 1.32, hi = -M.bed(s.l) * .34, r1 = clamp(max(FR(s) * 1.26, RO(s) * 1.8), .9, 7); return plot(c.x, c.y, c.w, c.h, 0, r1, lo, hi, pad(m)); };
  const axis = (g, m, G, o = {}) => {
    const {small} = m, px = small ? 13 : 15, st = G.r1 > 4 ? 2 : G.r1 < 1.3 ? .5 : 1;
    pen.line(g, [[G.x0, G.y1], [G.x1, G.y1]], '#7d8a94', 1.8);
    if (o.tick !== 0) for (let r = st; r < G.r1 - st * .1; r += st) { const X = G.X(r); if (o.skip && o.skip.some(v => abs(G.X(v) - X) < (small ? 30 : 46))) continue; pen.line(g, [[X, G.y1], [X, G.y1 + 5]], '#7d8a94', 1.6); pen.text(g, trim(r), X, G.y1 + (small ? 13 : 19), px, {halo: 0, c: C.soft}); }
    pen.text(g, small ? '태양까지 거리 (AU)' : '태양까지의 거리 r (AU)', G.x1, G.y + G.h - (small ? 9 : 16), px, {al: 'right', halo: 0, c: DIST, w: 600});
    pen.text(g, o.name || ('에너지 (억 J)'), G.x + (small ? 8 : 16), G.y + (small ? 12 : 22), px, {al: 'left', halo: 0, c: o.c || LAND, w: 600});
  };
  const nought = (g, m, G) => { const y = G.Y(0); if (y < G.y0 || y > G.y1) return; pen.line(g, [[G.x0, y], [G.x1, y]], 'rgba(90,105,118,.55)', 1.4, [5, 5]); pen.text(g, '0', G.x1 - 3, y - (m.small ? 8 : 11), m.small ? 13 : 15, {al: 'right', halo: 3, c: C.soft}); };
  /* 골짜기 카드 하나. q 는 지금 자리, o.q0 이면 공 없음 */
  const vale = (g, m, c, s, r, o = {}) => {
    const {small} = m, G = o.G || valley(m, c, s), f = POT(s.l), E = EE(s), a = NR(s), b = FR(s), mk = o.mark === 0 ? [] : s.h < .03 ? [RO(s)] : [a, b];
    card(g, c.x, c.y, c.w, c.h); land(g, G, f, {a: .05, al: o.ghost ? .5 : 1}); if (o.ghost) land(g, G, POT(o.ghost), {a: .05}); nought(g, m, G);
    const y = G.Y(E);
    if (o.line !== 0) {
      if (r != null && s.h > .03) { const u = G.Y(f(r)); if (u - y > 3) pen.line(g, [[G.X(r), u - 2], [G.X(r), y]], INOUT, small ? 3.4 : 6); }
      inside(g, G, () => pen.line(g, [[G.X(a), y], [G.X(b), y]], EN, small ? 3 : 4.5)); pen.line(g, [[G.x0, y], [G.x1, y]], 'rgba(160,58,148,.38)', small ? 1.4 : 2, [6, 5]);
      for (const v of mk) { pen.line(g, [[G.X(v), y], [G.X(v), G.y1]], DIST, small ? 1.4 : 2, [4, 4]); pen.dot(g, G.X(v), y, small ? 3.6 : 5.4, '#fff'); pen.dot(g, G.X(v), y, small ? 2.4 : 3.8, EN); }
    }
    axis(g, m, G, {skip: mk, tick: o.tick}); for (const v of mk) pen.text(g, num(v, 2), clamp(G.X(v), G.x0 + 12, G.x1 - 12), G.y1 + (small ? 13 : 19), small ? 13 : 16, {halo: 0, c: DIST, w: 700});
    if (r != null) { roll(g, G, f, r, small ? 6 : 10, {c: o.k}); if (o.d !== 0) { pen.line(g, [[G.X(0), G.y1], [G.X(r), G.y1]], DIST, small ? 3.4 : 5); pen.dot(g, G.X(r), G.y1, small ? 3.4 : 5, DIST); } }
    return G;
  };
  const big = (g, m, t = '태양과 행성은 크게 그렸어요') => { const b = spot(m); if (m.small) { pen.text(g, '태양 · 행성은 크게 그림', b.x0 + 2, b.y1 - 5, 13, {al: 'left', halo: 3, c: C.soft, w: 400}); return; } pen.text(g, t, b.x0 + 8, b.y1 - 8, 14, {al: 'left', halo: 3, c: C.soft, w: 400}); };

  const kepler = {
    k: '갇힌 공전', nick: '갇힌 공전', s: {...B1}, b: {...B1}, act: 'h', cols: '1fr 1.05fr 1.35fr',
    n: {
      l: {i: 1, at: [0, 0], n: '각운동량', u: '(지구 = 1)', d: 2, min: .7, max: 1.3, step: .01, x0: .7, c: ANG},
      h: {i: 1, at: [0, 1], n: '바닥에서 올라온 에너지', u: '억 J', d: 1, min: 0, max: 1.2, step: .1, x0: 0, c: EN},
      r0: {at: [1, 0], n: '골짜기 바닥의 거리', u: 'AU', d: 2, c: LAND, f: RO, lo: () => 0, hi: () => 1.9, e: s => `${tint(ANG, num(s.l, 2))}²`},
      E: {at: [1, 1], n: '전체 에너지', u: '억 J', d: 2, c: EN, f: EE, lo: () => -9.5, hi: () => .6, tag: () => '', e: s => `바닥 ${num(M.bed(s.l), 2)} + ${tint(EN, num(s.h, 1))}`},
      R: {at: [2, .5], n: '태양까지의 거리', u: 'AU', c: DIST, f: s => FR(s) + NR(s) / 7, tag: () => '', fmt: (v, s) => (s.h < .03 ? num(RO(s), 2) : `${num(NR(s), 2)}~${num(FR(s), 2)}`), e: s => (s.h < .03 ? '바닥이라 늘 같은 거리예요' : '땅과 에너지 선이 만나는 두 곳'),
        pic(g, w, h, m) {
          const s = m.s, lo = M.bed(s.l) * 1.25, hi = -M.bed(s.l) * .3, r1 = max(2.4, FR(s) * 1.2), G = plot(0, 0, w, h, 0, r1, lo, hi, {l: 7, r: 8, t: 6, b: 8}), y = G.Y(EE(s));
          land(g, G, POT(s.l), {a: .05, w: 2.6}); pen.line(g, [[G.x0, G.y1], [G.x1, G.y1]], C.line, 1.6);
          if (s.h > .03) pen.line(g, [[G.X(NR(s)), y], [G.X(FR(s)), y]], EN, 3);
          for (const v of s.h > .03 ? [NR(s), FR(s)] : [RO(s)]) { pen.dot(g, G.X(v), y, 5.4, '#fff'); pen.dot(g, G.X(v), y, 3.8, DIST); }
        }},
    },
    l: [['l', 'r0', '크면 멀어져요'], ['l', 'E'], ['h', 'E'], ['r0', 'R'], ['E', 'R']],
    steps: [
      {
        k: '예상', h: '옆으로 조금만 밀어 놓으면<br>태양에 떨어질까요?', p: '지구 자리에 돌을 가만히 놓으면 65일 만에 태양에 떨어져요. 이번에는 지구 속력의 0.45배로 옆으로 밀어 놓아요. 어떻게 될까요?',
        s: {...B1}, show: [], lit: [], fix: 1, ui: {drop: 1}, ask: ['태양에 떨어진다', '스쳐 지나 되돌아온다', '멀리 날아가 버린다'],
        a: {h: '0.11 AU까지 다가갔다가<br>되돌아 나와요', show: [], ui: {pass: 1}, p: ['떨어지지 않아요. 태양이 줄곧 당기는데도 어느 거리보다 더 가까이 가지 못해요.', '맞아요. 태양이 줄곧 당기는데도 어느 거리보다 더 가까이 가지 못해요.', '날아가지 않아요. 태양에 붙잡혀 있지만 어느 거리보다 더 가까이 가지도 못해요.']},
        go: '무엇이 막을까요?',
      },
      {
        k: '도는 몫', h: '가까이 갈수록<br>옆으로 더 빨리 돌아요', p: '각운동량 L = mrv는 그대로예요. 거리가 3분의 1이 되면 옆 속력은 3배가 돼요. 그래서 옆으로 도는 운동 에너지 L²/2mr²은 거리만 알면 정해져요.',
        s: {...B1}, show: [], lit: ['l'], fix: 1, ui: {side: 1},
      },
      {
        k: '더하기', h: '우물에 장벽을 더하면<br>골짜기가 생겨요', p: '중력의 위치 에너지는 가까울수록 깊은 우물이에요. 옆으로 도는 몫은 더 가파르게 솟는 장벽이에요. 둘을 더한 것이 <b>유효 퍼텐셜</b>이고, 바닥은 1 AU에 있어요.',
        s: {...B1}, show: ['r0'], lit: ['l', 'r0'], fix: 1, ui: {sum: 1},
      },
      {
        k: '오가기', h: '공이 골짜기를 오가는 동안<br>행성은 태양을 돌아요', p: '공은 태양까지의 거리만 보여 줘요. 에너지 선이 땅과 만나는 0.67 AU와 1.99 AU가 가장 가까운 곳과 가장 먼 곳이에요. 공이 한 번 오가면 행성은 한 바퀴 돌아요.',
        s: {...B1}, lit: ['r0', 'E', 'R'], fix: 1, ui: {sync: 1},
      },
      {
        k: '바닥', h: '에너지가 바닥까지 내려가면<br>원 궤도가 돼요', p: '에너지 선을 내리면 두 끝이 가까워지고 타원이 둥글어져요. 바닥에서는 공이 오갈 자리가 없어요. 거리가 1 AU로 그대로이니 원 궤도예요.',
        s: {l: 1, h: 0}, b: {...B1}, lit: ['h', 'E', 'R'], fix: 1, ui: {down: 1},
      },
      {
        k: '합치기', h: '어디에 있든<br>세 몫의 합은 −3.34예요', p: '가장 가까운 0.67 AU에서는 −13.29\u00a0+\u00a09.95\u00a0=\u00a0−3.34예요. 멀어지는 동안 안팎으로 움직이는 몫이 생겼다가 가장 먼 곳에서 다시 0이 돼요. <b>U<sub>eff</sub> = L²/2mr² − GMm/r</b>',
        s: {...B1}, lit: ['E', 'R'], fix: 1, ui: {bars: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.h < .03 ? `바닥에 놓으면<br>${num(RO(s), 2)} AU의 원 궤도예요` : `${num(NR(s), 2)} AU와 ${num(FR(s), 2)} AU<br>사이를 오가요`), p: '보라색 손잡이로 에너지 선을 옮겨 보세요. 각운동량을 줄이면 장벽이 낮아져서 골짜기가 태양 쪽으로 다가가요. 에너지는 모두 1 kg의 값이에요.',
        s: {...B1}, b: {...B1}, act: 'l', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '각운동량이 1.2배이면<br>원 궤도는 얼마나 클까요?', p: '1 AU에서 원을 그리며 도는 행성이 있어요. 질량은 같고 각운동량이 1.2배인 행성도 원 궤도를 돌아요. 그 반지름은 몇 배일까요?',
            s: {l: 1, h: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {circ: 1}, after: {circ: 2}, ask: ['1.2배', '1.44배', '0.69배'], ok: 1,
            yes: '맞았어요. 1.44배예요', yp: '골짜기 바닥은 땅이 평평한 곳이에요. L²/mr³\u00a0=\u00a0GMm/r²을 풀면 r\u00a0=\u00a0L²/GMm²이에요. 반지름이 각운동량의 제곱에 비례하니 1.2²\u00a0=\u00a01.44배예요.',
            why: ['옆 속력도 거리에 따라 달라져요. L²/mr³과 GMm/r²이 같아지는 r을 구해 보세요.', '', '각운동량이 크면 장벽이 높아져요. 골짜기는 어느 쪽으로 밀릴까요?'],
          },
          {
            h: '화성만 한 원 궤도를<br>돌게 하세요', p: '붉은 점선은 반지름이 1.52 AU인 원이에요. 각운동량과 에너지를 정하고 행성을 돌려 보세요.',
            s: {l: 1, h: .6}, b: {l: 1, h: .6}, act: 'l', show: [], ui: {mars: 1}, btn: '돌려 보기', throw: m => { m.ui.mars = 2; m.mem.u = .5; return 3.4; }, after: {mars: 2},
            ok: m => abs(RO(m.s) - 1.524) < .02 && m.s.h < .03, yes: '맞았어요. 각운동량은 약 1.23배예요', yp: '원 궤도의 반지름은 각운동량의 제곱에 비례해서 √1.52 = 1.23이에요. 거리가 변하지 않으려면 골짜기 바닥에 놓아야 해요. 진짜 화성은 1.38 AU와 1.67 AU 사이를 오가요.',
            no: m => { m.ui.mars = 1; const {s} = m; return s.h > .03 ? `거리가 ${num(NR(s), 2)}~${num(FR(s), 2)} AU로 변해요. 원이 되려면 공이 어디에 있어야 할까요?` : `원은 맞지만 반지름이 ${num(RO(s), 2)} AU예요. 각운동량을 ${RO(s) < 1.52 ? '늘려' : '줄여'} 보세요.`; },
          },
          {
            h: '공이 왼쪽 끝에서 멈춘 순간<br>행성은 무엇을 하고 있을까요?', p: '골짜기를 오가던 공이 왼쪽 비탈에서 잠깐 멈췄다가 되돌아와요. 공이 멈춘 바로 그 순간 진짜 행성은 어떤 모습일까요?',
            s: {...B1}, show: [], lit: [], keep: 1, fix: 1, ui: {ball: 1}, after: {ball: 2}, then: m => { m.mem.u = .5; }, ask: ['태양 쪽으로 떨어지고 있다', '우주에서 잠깐 멈춰 있다', '옆으로 가장 빠르게 달린다'], ok: 2,
            yes: '맞았어요. 옆으로 가장 빨라요', yp: '공이 멈춘 것은 거리가 변하지 않는 순간이라는 뜻이에요. 행성은 그때도 지구의 1.5배 속력으로 옆으로 달려요. 거리가 가장 짧으니 옆 속력 L/mr이 가장 커요.',
            why: ['가장 가까운 곳이라 더 떨어지지 않고 막 멀어지려는 순간이에요.', '공의 자리는 태양까지의 거리만 나타내요. 옆으로 도는 움직임은 공에 보이지 않아요.', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {u: .5}; },
    tick(m, e) { const s = m.s, o = orb(s.l, s.h); m.mem.u = ((m.mem.u ?? .5) + e / (YR * o.T)) % 1; },
    knobs(m) { if (!m.ui.free && m.ui.mars !== 1) return []; const G = valley(m, two(m).c, m.s); return [{id: 'h', x: G.x1 - (m.small ? 12 : 22), y: G.Y(EE(m.s)), r: 34}]; },
    pull(m, id, x, y) { const G = valley(m, two(m).c, m.s), k = (G.hi - G.lo) / (G.y1 - G.y0), E = G.lo + (G.y1 - y) * k; m.set({h: clamp(round((E - M.bed(m.s.l)) * 10) / 10, 0, 1.2)}, 'h'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, T2 = two(m), {o: bo, c, b} = T2, t = still ? 0 : m.t, px = small ? 13 : 16; sky(g, w, h);
      const knob = G => { const y = G.Y(EE(s)); pen.knob(g, G.x1 - (small ? 12 : 22), y, EN, 'y', m.hot === 'h' || m.hold === 'h', small ? 11 : 13); };
      if (ui.drop || ui.pass) {
        const o = M.orbit(.45, 1 - .45 ** 2), S = min((b.W - (small ? 16 : 60)) / 1.32, (b.H - (small ? 26 : 50)) / .72), F = {S, x: b.x0 + (b.W - 1.24 * S) / 2 + .2 * S, y: b.y0 + b.H / 2 - (small ? 2 : 4)}; F.at = (r, f) => [F.x - r * S * cos(f), F.y + r * S * sin(f)];
        const P1 = F.at(1, PI), R = small ? 7 : 12, rs = small ? 12 : 24;
        if (ui.drop) {
          const u = still ? 5.6 : t % 7.4, r = u < .9 ? 1 : M.drop(1, (u - .9) * M.dropTime(1) / 3.1), back = u > 4.7;
          pen.line(g, [P1, [F.x, F.y]], 'rgba(118,131,143,.55)', small ? 1.4 : 2, [5, 6]);
          if (!back && u > .9) pen.line(g, [P1, F.at(max(r, .02), PI)], 'rgba(155,135,115,.6)', small ? 3 : 5);
          sun(g, F.x, F.y, rs * (u > 4 && u < 4.7 ? 1 + .1 * sin((u - 4) / .7 * PI) : 1));
          if (back) { const a = ease((u - 4.7) / .5), k = ease((u - 5.1) / .8) * (small ? 40 : 84); force(g, P1, [P1[0], P1[1] - k], ANG, small ? 5 : 8); world(g, P1[0], P1[1], R, F.x, F.y, 'rock', a); pen.chip(g, '옆으로 0.45배', P1[0] + (small ? 6 : 14), P1[1] + (small ? 26 : 40), fs, {c: ANG, W: w}); }
          else { if (r * S > rs * .8) { const p = F.at(r, PI); world(g, p[0], p[1], R, F.x, F.y, 'rock'); } pen.chip(g, '가만히 놓기', P1[0] + (small ? 6 : 14), P1[1] + (small ? 26 : 40), fs, {c: C.soft, W: w}); }
          pen.text(g, '태양', F.x, F.y + rs + (small ? 14 : 22), px, {c: '#9a6408', w: 600}); pen.text(g, '1 AU', (F.x + P1[0]) / 2, F.y - (small ? 12 : 18), px, {c: C.soft, w: 600});
        } else {
          const n = still ? .8 : (.5 + t / 5.6) % 1, q = o.at(n * o.T), p = F.at(q.r, q.f), a = F.at(o.near, 0);
          road(g, F, o, 'rgba(255,255,255,.8)', small ? 5 : 8); road(g, F, o, 'rgba(31,122,131,.55)', small ? 2 : 3);
          ring(g, F.x, F.y, o.near * S, 'rgba(194,58,43,.65)', small ? 1.6 : 2.4, [5, 5]); pen.line(g, [[F.x, F.y], p], 'rgba(31,122,131,.4)', small ? 1.6 : 2.4);
          sun(g, F.x, F.y, min(rs, o.near * S * .6)); const v = [q.vt * sin(q.f) - q.vr * cos(q.f), q.vt * cos(q.f) + q.vr * sin(q.f)], k = small ? 13 : 26, L = hypot(...v) || 1, i = [p[0] + v[0] / L * R, p[1] + v[1] / L * R]; force(g, i, [i[0] + v[0] * k, i[1] + v[1] * k], ANG, small ? 4 : 7); world(g, p[0], p[1], R, F.x, F.y, 'rock');
          pen.chip(g, small ? '0.11 AU' : '가장 가까운 곳 0.11 AU', a[0] - (small ? 0 : 10), F.y + o.near * S + (small ? 22 : 42), fs, {c: C.red, W: w, al: small ? 'center' : 'left'}); pen.text(g, '화살표는 지금 속도', b.x0 + b.W - (small ? 4 : 10), b.y1 - 6, small ? 13 : 14, {al: 'right', halo: 3, c: C.soft, w: 400});
        }
        big(g, m, '태양과 돌은 크게 그렸어요'); return;
      }
      if (ui.side) {
        const o = orb(s.l, s.h), q = o.at((still ? .12 : mem.u) * o.T), F = field(m, bo, s.l, s.h);
        road(g, F, o, 'rgba(31,122,131,.4)', small ? 1.8 : 2.6); ride(g, m, F, q, {v: small ? 24 : 46}); big(g, m);
        const G = plot(c.x, c.y, c.w, c.h, 0, 2.5, 0, 12, pad(m)), f = r => M.wall(r, s.l), y = f(q.r); card(g, c.x, c.y, c.w, c.h);
        inside(g, G, () => { const P = curve(G, f, .05); pen.area(g, [[P[0][0], G.y1], ...P, [G.x1, G.y1]], 'rgba(217,100,12,.1)'); pen.line(g, P, SIDE, small ? 3 : 4.5); });
        pen.line(g, [[G.X(q.r), G.y1], [G.X(q.r), G.Y(y)]], SIDE, small ? 5 : 9); axis(g, m, G, {name: small ? '옆으로 도는 몫' : '옆으로 도는 운동 에너지 (억 J)', c: SIDET});
        pen.line(g, [[G.X(0), G.y1], [G.X(q.r), G.y1]], DIST, small ? 3.4 : 5); pen.dot(g, G.X(q.r), G.Y(y), small ? 6 : 9, '#fff'); pen.dot(g, G.X(q.r), G.Y(y), small ? 4.4 : 7, SIDE);
        const X = c.x + c.w - (small ? 8 : 20), Y = G.y0 + (small ? 14 : 24); pen.text(g, `옆 속력 ${num(q.vt, 1)}배`, X, Y, small ? 14 : 19, {al: 'right', halo: 4, c: ANG, w: 700}); pen.text(g, `도는 몫 ${num(y, 1)}`, X, Y + (small ? 20 : 30), small ? 14 : 19, {al: 'right', halo: 4, c: SIDET, w: 700});
        if (!small) pen.text(g, '옆 속력은 지구 속력의 몇 배', X, Y + 58, 14, {al: 'right', halo: 3, c: C.soft, w: 400}); return;
      }
      if (ui.sum) {
        const G = plot(b.x0, b.y0, b.W, b.H, 0, 2.6, -15.5, 12.5, pad(m)), u = still ? 7 : t % 9, r = 2.55 - 1.95 * ease((u - .5) / 4.7), end = u > 5.4, f = POT(s.l); card(g, b.x0, b.y0, b.W, b.H);
        if (end) { const a = still ? 1 : ease((u - 5.4) / .7) * (1 - ease((u - 8.6) / .4)); g.save(); g.globalAlpha = a; land(g, G, f, {a: .45}); g.restore(); }
        inside(g, G, () => { pen.line(g, curve(G, x => M.wall(x, s.l), .3), 'rgba(217,100,12,.75)', small ? 2.4 : 3.4); pen.line(g, curve(G, M.grav, .3), 'rgba(90,95,176,.8)', small ? 2.4 : 3.4); pen.line(g, curve(G, f, end ? .45 : r, 2.6), LAND, small ? 3.4 : 5.5); });
        nought(g, m, G); axis(g, m, G);
        if (!end) { const X = G.X(r), y0 = G.Y(0), y1 = G.Y(M.grav(r)), y2 = G.Y(f(r)), d = small ? 6 : 11; force(g, [X - d, y0], [X - d, y1], DEEP, small ? 5 : 8); pen.line(g, [[X - d, y1], [X + d, y1]], '#8b97a2', 1.6); force(g, [X + d, y1], [X + d, y2], SIDE, small ? 5 : 8); pen.dot(g, X, y2, small ? 5.4 : 8, '#fff'); pen.dot(g, X, y2, small ? 4 : 6, LAND); }
        else { const X = G.X(1), y = G.Y(f(1)); pen.line(g, [[X, y], [X, G.y1]], DIST, small ? 1.6 : 2.2, [4, 4]); pen.dot(g, X, y, small ? 5 : 7.5, '#fff'); pen.dot(g, X, y, small ? 3.6 : 5.4, LAND); }
        const n = small ? 13.5 : 17; pen.text(g, '옆으로 도는 몫 (장벽)', G.X(small ? 1.02 : .92), G.Y(small ? 7.6 : 7.2), n, {al: 'left', halo: 4, c: SIDET, w: 600}); pen.text(g, '중력의 몫 (우물)', G.X(small ? 1.08 : 1.04), G.Y(-11.4), n, {al: 'left', halo: 4, c: DEEP, w: 600}); if (end) pen.text(g, small ? '더한 골짜기' : '더한 값이 골짜기', G.X(small ? 2 : 1.45), G.Y(small ? -9.5 : -2), n, {al: 'left', halo: 4, c: LAND, w: 700}); return;
      }
      if (ui.bars) {
        const o = orb(s.l, s.h), q = o.at((still ? .2 : mem.u) * o.T), F = field(m, bo, s.l, s.h);
        road(g, F, o, 'rgba(31,122,131,.4)', small ? 1.8 : 2.6); ride(g, m, F, q, {v: small ? 18 : 34, w: small ? 18 : 34}); big(g, m);
        const E = EE(s), U = M.grav(q.r), V = M.wall(q.r, s.l), I = E - U - V, y0 = c.y + (small ? 30 : 58), y1 = c.y + c.h - (small ? 30 : 56), Y = e => y0 + (y1 - y0) * -e / 14, bw = small ? 34 : 70, xs = [.19, .5, .81].map(k => c.x + c.w * k); card(g, c.x, c.y, c.w, c.h);
        pen.line(g, [[c.x + 8, Y(0)], [c.x + c.w - 8, Y(0)]], '#7d8a94', 1.8);
        pen.box(g, xs[0] - bw / 2, Y(0), bw, Y(U) - Y(0), 3, DEEP); pen.line(g, [[xs[0] - bw / 2, Y(U)], [xs[1] + bw / 2, Y(U)]], '#8b97a2', 1.4, [4, 4]);
        pen.box(g, xs[1] - bw / 2, Y(U + V), bw, Y(U) - Y(U + V), 3, SIDE); pen.line(g, [[xs[1] - bw / 2, Y(U + V)], [xs[2] + bw / 2, Y(U + V)]], '#8b97a2', 1.4, [4, 4]);
        if (I > .01) pen.box(g, xs[2] - bw / 2, Y(E), bw, max(1, Y(U + V) - Y(E)), 2, INOUT); pen.line(g, [[c.x + 8, Y(E)], [c.x + c.w - 8, Y(E)]], EN, small ? 2.6 : 4);
        const v = small ? 14 : 18; pen.text(g, small ? '세 몫 (억 J)' : '세 몫을 이어 쌓기 (억 J)', c.x + (small ? 8 : 16), c.y + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, w: 600});
        pen.text(g, num(U, 1), xs[0], min(Y(U) + (small ? 10 : 15), y1 + (small ? 8 : 12)), v, {halo: 4, c: DEEP, w: 700}); pen.text(g, `+${num(V, 1)}`, xs[1], min(Y(U) + (small ? 10 : 15), y1 + (small ? 8 : 12)), v, {halo: 4, c: SIDET, w: 700}); pen.text(g, `+${num(max(0, I), 1)}`, xs[2], max(Y(U + V), Y(E) + 3) + (small ? 11 : 17), v, {halo: 4, c: INOUT, w: 700});
        pen.chip(g, `합 ${num(E, 2)}`, xs[2], Y(E) - (small ? 14 : 22), small ? 14 : 17, {c: EN, W: c.x + c.w});
        [['중력', DEEP], ['옆으로', SIDET], ['안팎으로', INOUT]].forEach(([n, k], i) => pen.text(g, n, xs[i], c.y + c.h - (small ? 10 : 20), small ? 13 : 16, {halo: 0, c: k, w: 600})); return;
      }
      if (ui.circ) {
        const F = field(m, bo, 1, 0, 1.5, 1.5), L = ui.circ === 2 ? [1, 1.2] : [1], q = still ? .3 : t / YR, G = plot(c.x, c.y, c.w, c.h, 0, 2.7, -5.9, 1.5, pad(m));
        L.forEach(l => ring(g, F.x, F.y, l * l * F.S, l > 1 ? 'rgba(201,102,62,.6)' : 'rgba(31,122,131,.5)', small ? 2 : 3)); sun(g, F.x, F.y, small ? 8 : 15);
        L.forEach(l => { const p = F.at(l * l, .6 + q * TAU / l ** 3); world(g, p[0], p[1], small ? 6.5 : 11, F.x, F.y, l > 1 ? 'red' : 'blue'); }); big(g, m);
        const S1 = {l: L[L.length - 1], h: 0}; vale(g, m, c, S1, null, {G, line: 0, mark: 0, ghost: L.length > 1 ? 1 : 0});
        for (const l of L) { const y = G.Y(M.bed(l)); pen.line(g, [[G.X(l * l), y], [G.X(l * l), G.y1]], l > 1 ? C.red : DIST, small ? 1.6 : 2.2, [4, 4]); roll(g, G, POT(l), l * l, small ? 6 : 10, {c: l > 1 ? '#c9663e' : '#3f97a8'}); }
        if (L.length > 1) pen.chip(g, '1.44 AU', G.X(1.44) + (small ? 6 : 14), G.y1 - (small ? 13 : 22), fs, {al: 'left', c: C.red, W: c.x + c.w}); return;
      }
      if (ui.mars) {
        const o = orb(s.l, s.h), F = field(m, bo, 1.2345, 0, 1.6, 1.6), run = ui.mars === 2, q = o.at((run && !still ? mem.u : .5) * o.T); 
        g.save(); g.beginPath(); g.rect(b.x0 - (small ? 6 : 8), 0, c.x - b.x0, h); g.clip(); ring(g, F.x, F.y, 1.524 * F.S, 'rgba(194,58,43,.75)', small ? 1.8 : 2.8, [7, 6]);
        if (run) { road(g, F, o, 'rgba(31,122,131,.55)', small ? 2 : 3); } sun(g, F.x, F.y, small ? 8 : 15);
        if (!run && !still) { const a = .7 + t * TAU / (1.881 * YR), p = F.at(1.524, a); pen.dot(g, p[0], p[1], small ? 4.6 : 7, '#fff'); pen.dot(g, p[0], p[1], small ? 3.4 : 5.4, '#c9663e'); }
        if (run) { const p = F.at(q.r, q.f); pen.line(g, [[F.x, F.y], p], DIST, small ? 2.4 : 4); sun(g, F.x, F.y, small ? 8 : 15); world(g, p[0], p[1], small ? 6.5 : 11, F.x, F.y); } g.restore();
        pen.chip(g, '1.52 AU', F.x, F.y - 1.524 * F.S + (small ? 17 : 28), fs, {c: C.red}); big(g, m);
        const G = vale(g, m, c, s, run ? q.r : FR(s), {mark: run ? 1 : 0, d: run ? 1 : 0}), X = G.X(1.524); pen.line(g, [[X, G.y0], [X, G.y1]], 'rgba(194,58,43,.75)', small ? 1.8 : 2.6, [7, 6]); if (!run) knob(G); return;
      }
      if (ui.ball === 1) {
        const o = orb(s.l, s.h), q = o.at((still ? 0 : mem.u) * o.T), G = plot(b.x0, b.y0, b.W, b.H, 0, 2.6, -5.9, 1.5, pad(m)); vale(g, m, {x: b.x0, y: b.y0, w: b.W, h: b.H}, s, q.r, {G});
        const X = G.X(NR(s)), Y = G.Y(EE(s)); ring(g, X + (small ? 6 : 10), Y - (small ? 4 : 6), small ? 13 : 23, C.red, small ? 2 : 3); pen.chip(g, '이 순간', X + (small ? 26 : 46), Y - (small ? 24 : 38), fs, {al: 'left', c: C.red, W: w}); return;
      }
      /* 골짜기의 공과 궤도의 행성을 나란히 */
      const e = ui.down ? {l: 1, h: still ? 0 : key(t, [[0, 1.1], [1.2, 1.1], [4.4, 0], [7.4, 0], [8.6, 1.1]])} : s, o = orb(e.l, e.h), q = o.at((still ? .2 : mem.u) * o.T), F = field(m, bo, ui.down ? 1 : s.l, ui.down ? 1.1 : s.h), rr = small ? 1.6 : 2.4;
      if (ui.free) { ring(g, F.x, F.y, F.S, 'rgba(118,131,143,.55)', small ? 1.4 : 2, [4, 6]); }
      if (ui.down) road(g, F, orb(1, 1.1), 'rgba(118,131,143,.5)', rr, [5, 6]);
      else if (!ui.free) { ring(g, F.x, F.y, o.near * F.S, 'rgba(31,122,131,.5)', rr, [4, 5]); ring(g, F.x, F.y, o.far * F.S, 'rgba(31,122,131,.5)', rr, [4, 5], -.42, .42); }
      road(g, F, o, 'rgba(31,122,131,.55)', small ? 2 : 3.2); const p = ride(g, m, F, q, {v: ui.ball === 2 ? (small ? 22 : 42) : 0}); void p;
      const G = vale(g, m, c, e, q.r, {G: ui.down ? valley(m, c, {l: 1, h: 1.1}) : null});
      if (ui.free) knob(G); if (ui.free) pen.text(g, '지구 궤도', F.x - F.S * (small ? .62 : .5), F.y + F.S + (small ? 11 : 17), small ? 13 : 14, {c: C.soft, halo: 4, w: 500, hc: '#f3f0e8'});
      if (ui.ball === 2) pen.chip(g, `옆 속력 ${num(q.vt, 1)}배`, bo.x + bo.w * .5, bo.y + (small ? 12 : 16), fs, {c: ANG});
      big(g, m);
    },
  };

  /* ══ 2. 안정한 원 ══ 원 궤도의 반지름을 1, 그곳의 힘을 1 로 */
  const RATE = 1.35, KK = s => M.bend(s.n), FB = s => KK(s) * s.d, away = s => (s.d === 0 ? 0 : s.n < 3 ? 1 : s.n === 3 ? 2 : s.d > 0 ? 4 : -2), FATE = s => (s.d === 0 ? '원 그대로' : s.n < 3 ? '되돌아와요' : s.n === 3 ? '머물러요' : s.d > 0 ? '달아나요' : '떨어져요');
  /* 되풀이하는 길은 한 번 출렁이는 데 걸리는 시간과 그동안 돈 각으로 이어 붙인다 */
  const loops = {}, way = (n, r0, L = 1) => {
    const k = [n.toFixed(2), r0.toFixed(4), L].join(); if (loops[k]) return loops[k];
    const T = n < 3 && L === 1 ? 9 / sqrt(3 - n) : 42, R = M.track(n, r0, {L, T, hi: 1.95, lo: .17, N: round(T / .02)}); let per = 0, ang = 0;
    if (abs(r0 - 1) < 1e-6 && L === 1 || n === 3 && L === 1) return (loops[k] = {end: 0, flat: 1, last: Infinity, at: t => ({r: r0, v: 0, f: t / (r0 * r0)}), rim: r0, low: r0});
    if (!R.end) { let c = 0; for (let i = 2; i < R.P.length; i++) if (R.P[i - 1][1] * R.P[i][1] < 0 && ++c === 2) { const u = R.P[i - 1][1] / (R.P[i - 1][1] - R.P[i][1]); per = (i - 1 + u) * R.h; ang = mix(R.P[i - 1][2], R.P[i][2], u); break; } }
    const rs = R.P.map(p => p[0]); return (loops[k] = {end: R.end, last: R.last, per, ang, rim: max(...rs), low: min(...rs), at: per ? t => { const j = floor(t / per), q = R.at(t - j * per); return {r: q.r, v: q.v, f: q.f + j * ang}; } : R.at});
  };
  /* 달아나거나 떨어지는 길은 끝에서 잠깐 머문 뒤 처음부터. 돌려주는 u 는 길 위의 시간, a 는 진하기 */
  const again = (R, t, hold = 1.5) => { if (!R.end) return {u: t * RATE, a: 1}; const T = R.last / RATE, k = t % (T + hold); return {u: min(k * RATE, R.last), a: (k < .3 ? k / .3 : 1) * (1 - ease((k - T - hold + .4) / .4)), done: k > T}; };
  const HILL = (n, L = 1) => { const k = M.well(1, n); return r => M.well(r, n, L) - k; };
  const disc = m => { const {o, c, b} = two(m); return {c, b, x: o.x + o.w / 2, y: o.y + o.h / 2, R: min(o.w, o.h) / 2 - (m.small ? 4 : 6)}; };
  /* 지나온 길 */
  const wake = (g, D, S, R, u, c, w, len = 5.6) => { const n = 90, a = max(0, u - len), P = []; for (let i = 0; i <= n; i++) { const q = R.at(a + (u - a) * i / n); P.push([D.x + q.r * S * cos(q.f), D.y - q.r * S * sin(q.f)]); } pen.line(g, P, c, w); };
  const base = (g, m, D, S) => ring(g, D.x, D.y, S, 'rgba(90,105,118,.6)', m.small ? 1.5 : 2.2, [6, 6]);
  const LIM = .125;
  const slope = (g, m, c, n, o = {}) => {
    const {small} = m, px = small ? 13 : 15, G = plot(c.x, c.y, c.w, c.h, .55, 1.6, -LIM, LIM, small ? {l: 8, r: 8, t: 24, b: 40} : {l: 18, r: 18, t: 42, b: 58}); card(g, c.x, c.y, c.w, c.h);
    pen.line(g, [[G.X(1), G.y0 + (small ? 6 : 10)], [G.X(1), G.y1]], 'rgba(90,105,118,.5)', small ? 1.3 : 1.8, [5, 5]); land(g, G, HILL(n, o.L)); pen.line(g, [[G.x0, G.y1], [G.x1, G.y1]], '#7d8a94', 1.8);
    pen.text(g, small ? '원의 자리' : '원 궤도의 자리', G.X(1), G.y1 + (small ? 13 : 19), px, {halo: 0, c: C.soft, w: 600}); pen.text(g, '거리 r', G.x1, G.y + G.h - (small ? 9 : 16), px, {al: 'right', halo: 0, c: DIST, w: 600}); pen.text(g, o.name || '유효 퍼텐셜', G.x + (small ? 8 : 16), G.y + (small ? 12 : 22), px, {al: 'left', halo: 0, c: LAND, w: 600});
    if (o.n !== 0) pen.text(g, `n = ${trim(n)}`, G.x + G.w - (small ? 8 : 18), G.y + (small ? 12 : 23), small ? 14 : 18, {al: 'right', halo: 0, c: POW, w: 700}); return G;
  };
  const ringed = {
    k: '안정한 원', nick: '안정한 원 궤도', s: {n: 2, d: 10}, b: {n: 2, d: 10}, act: 'n', cols: '1fr 1fr 1.05fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '힘 1/r<sup>n</sup>의 n', d: 1, fmt: v => trim(v), min: -1, max: 5, step: .5, x0: -1, c: POW, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '바깥으로 밀어낸 정도', u: '%', min: -15, max: 15, step: 1, x0: -15, c: DIST, tag: () => ''},
      K: {at: [1, 0], n: '바닥이 굽은 정도', d: 1, fmt: v => trim(v), c: LAND, f: KK, lo: () => -2.4, hi: () => 4.4, tag: () => '', e: s => `3 ${s.n < 0 ? '+' : '−'} ${tint(POW, trim(abs(s.n)))}`},
      F: {at: [2, .5], n: s => (FB(s) < 0 && s.d || KK(s) < 0 ? '더 밀어내는 힘' : '되돌리는 힘'), u: '%', d: 1, fmt: v => trim(abs(v)), c: SIDE, t: SIDET, f: s => KK(s) * abs(s.d), lo: () => -32, hi: () => 62, tag: () => '', e: s => `${tint(LAND, trim(abs(KK(s))))} × ${tint(DIST, num(abs(s.d)))}`},
      D: {at: [3, .5], n: '건드린 뒤', plain: 1, c: EN, f: away, fmt: (v, s) => FATE(s), tag: () => '', e: s => (s.d === 0 ? '건드리지 않은 원 궤도예요' : s.n < 3 ? `한 바퀴에 약 ${trim(M.beat(s.n), 2)}번 출렁여요` : s.n === 3 ? '밀어낸 자리에서 원을 돌아요' : '원에서 점점 멀어져요')},
    },
    l: [['n', 'K', '크면 뒤집혀요'], ['K', 'F'], ['d', 'F', '멀수록 세요'], ['F', 'D']],
    steps: [
      {
        k: '예상', h: '원을 도는 행성을<br>살짝 밀어내면 어떻게 될까요?', p: '별 둘레를 원으로 도는 행성이 있어요. 각운동량은 그대로 두고 10% 바깥으로 옮겨 놓았어요. 힘은 만유인력이에요.',
        s: {n: 2, d: 10}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['점점 멀리 달아난다', '되돌아와 원 근처를 돈다', '별로 떨어진다'],
        a: {h: '되돌아와서<br>원 근처를 맴돌아요', show: ['D'], ui: {calm: 1}, p: ['달아나지 않아요. 바깥으로 나가면 되돌리는 힘이 생겨요. 그런데 힘의 법칙이 달라지면 그러지 못해요.', '맞아요. 바깥으로 나가면 되돌리는 힘이 생겨요. 그런데 힘의 법칙이 달라지면 그러지 못해요.', '떨어지지 않아요. 안쪽으로 너무 들어가면 다시 바깥으로 밀려요. 그런데 힘의 법칙이 달라지면 그러지 못해요.']},
        go: '무엇이 되돌릴까요?',
      },
      {
        k: '두 힘', h: '밖에서는 당기는 힘이<br>안에서는 버티는 힘이 이겨요', p: '행성과 함께 돌며 보면 당기는 힘과 바깥으로 버티는 원심력이 맞서요. 만유인력은 1/r², 원심력 L²/mr³은 1/r³로 약해져요. 원심력이 더 빨리 약해지니 밖으로 나가면 안쪽으로 되돌아와요.',
        s: {n: 2, d: 15}, b: {n: 2, d: 15}, act: 'd', show: ['F'], lit: ['d', 'F'], fix: 1, ui: {duel: 1},
      },
      {
        k: '골짜기', h: '원 궤도는 골짜기의<br>바닥에 있어요', p: '두 힘을 합쳐 땅으로 그리면 원 궤도의 자리가 바닥이에요. 15% 옮겨 놓은 공은 바닥을 지나 오가고, 행성은 원의 안팎을 드나들어요.',
        s: {n: 2, d: 15}, b: {n: 2, d: 15}, act: 'd', show: ['K', 'F', 'D'], lit: ['K', 'F', 'D'], fix: 1, ui: {calm: 1},
      },
      {
        k: '꼭대기', h: '힘이 1/r⁴로 약해지면<br>바닥이 꼭대기로 바뀌어요', p: '이번에는 당기는 힘이 원심력보다 더 빨리 약해져요. 3% 바깥에 놓은 행성은 달아나고, 3% 안쪽에 놓은 행성은 별로 떨어져요.',
        s: {n: 4, d: 3}, b: {n: 2, d: 3}, act: 'n', lit: ['n', 'K', 'F', 'D'], fix: 1, ui: {top: 1},
      },
      {
        k: '경계', h: 'n = 3에서<br>땅이 평평해져요', p: 'n을 1에서 5까지 바꾸어 보는 모습이에요. n = 3이면 당기는 힘도 1/r³이라 두 힘이 똑같이 약해져요. 3보다 작으면 골짜기, 크면 꼭대기예요.',
        s: {n: 3, d: 10}, b: {n: 2, d: 10}, act: 'n', lit: ['n', 'K'], fix: 1, ui: {bend: 1},
      },
      {
        k: '합치기', h: '한 바퀴 도는 동안<br>√(3 − n)번 출렁여요', p: '되돌리는 힘은 (3 − n) × 밀어낸 정도예요. 용수철처럼 커지니 원의 안팎으로 진동해요. 조금 건드릴 때의 어림이고, Ω는 도는 각속도, ω는 출렁이는 각진동수예요. <b>ω = Ω√(3 − n)</b>',
        s: {n: 2, d: 10}, lit: ['K', 'F', 'D'], fix: 1, ui: {beat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.d === 0 ? `건드리지 않으면<br>n이 ${trim(s.n)}이어도 원을 돌아요` : `n = ${trim(s.n)}에서 ${num(abs(s.d))}% ${s.d > 0 ? '밖' : '안'}에 놓으면<br>${s.n < 3 ? '되돌아와요' : s.n === 3 ? '그 자리에 머물러요' : s.d > 0 ? '달아나요' : '별로 떨어져요'}`), p: '청록 손잡이로 행성을 옮겨 놓을 자리를 정해 보세요. 되돌리는 힘은 원 궤도에서 당기는 힘의 몇 %인지 적은 어림이고, 움직임은 어림 없이 셈했어요.',
        s: {n: 1, d: 12}, b: {n: 2, d: 10}, act: 'n', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'U = −k/r일 때<br>원 궤도의 반지름은?', p: '질량 m인 물체가 위치 에너지 U\u00a0=\u00a0−k/r인 힘을 받아 원을 그리며 돌아요. 각운동량은 L이에요. 유효 퍼텐셜의 바닥을 찾아보세요.',
            s: {n: 2, d: 0}, b: {n: 2, d: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {root: 1}, after: {root: 2}, ask: ['L²/(2mk)', 'L²/(mk)', 'L/(mk)'], ok: 1,
            yes: '맞았어요. L²/(mk)예요', yp: 'U<sub>eff</sub>\u00a0=\u00a0L²/2mr²\u00a0−\u00a0k/r을 r로 미분하면 −L²/mr³\u00a0+\u00a0k/r²이에요. 이 값이 0인 r\u00a0=\u00a0L²/(mk)이 바닥이에요. k = GMm이면 행성의 원 궤도예요.',
            why: ['유효 퍼텐셜이 0이 되는 거리예요. 바닥은 기울기가 0인 곳이에요.', '', 'L²/2mr²을 r로 미분하면 L²이 그대로 남아요.'],
          },
          {
            h: '밀어낸 자리에서<br>그대로 원을 돌게 하세요', p: '행성을 10% 바깥에 옮겨 놓아요. 각운동량은 그대로예요. 되돌아오지도 달아나지도 않는 힘의 법칙을 찾아보세요.',
            s: {n: 1, d: 10}, b: {n: 1, d: 10}, act: 'n', show: [], fix: ['d'], ui: {put: 1}, btn: '놓아 보기', throw: m => { m.ui.put = 2; m.mem.t = 0; return 4.2; }, after: {put: 2},
            ok: m => m.s.n === 3, yes: '맞았어요. n = 3이에요', yp: '원심력 L²/mr³도 당기는 힘도 1/r³로 약해져요. 어느 거리에서나 두 힘이 비기니 옮겨 놓은 자리가 새 원 궤도가 돼요.',
            no: m => { m.ui.put = 1; return m.s.n < 3 ? '원 쪽으로 되돌아왔어요. 당기는 힘이 원심력보다 천천히 약해져서 그래요.' : '바깥으로 달아났어요. 당기는 힘이 원심력보다 빨리 약해져서 그래요.'; },
          },
          {
            h: '공간이 4차원이라면<br>행성의 궤도는 어떻게 될까요?', p: '공간의 방향이 넷이면 중력은 더 넓게 퍼져서 1/r³로 약해져요. 딱 맞는 속력으로 원을 도는 행성의 속력이 조금만 달라지면 어떻게 될까요?',
            s: {n: 3, d: 0}, b: {n: 3, d: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {four: 1}, after: {four: 2}, then: m => { m.mem.t = 0; }, ask: ['조금 찌그러진 타원을 돈다', '되돌아오지 못하고 나선을 그린다', '새 원 궤도로 옮겨 간다'], ok: 1,
            yes: '맞았어요. 나선을 그려요', yp: 'n = 3이면 골짜기가 없어요. 속력이 3%만 빨라도 끝없이 멀어지고 3%만 느려도 별로 떨어져요. 오래 도는 행성이 있으려면 공간이 3차원보다 크면 안 돼요.',
            why: ['타원처럼 오가려면 골짜기가 있어야 해요. 오른쪽 땅은 어떤 모양인가요?', '', '옆 속력이 달라지면 원심력도 달라져요. 두 힘이 비기는 거리가 남아 있을까요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {t: 0, z: 0}; },
    tick(m, e) { const {mem, s} = m, k = s.n + '/' + s.d; if (mem.k !== k) { mem.k = k; if (m.ui.free) mem.t = 0; } mem.t = (mem.t || 0) + e; const z = s.n < 3 ? 1.3 : 1.75; mem.z = mem.z && !still ? mem.z + (z - mem.z) * min(1, e * 5) : z; },
    knobs(m) { if (!m.ui.free) return []; const {c} = disc(m), {small} = m, G = plot(c.x, c.y, c.w, c.h, .55, 1.6, -LIM, LIM, small ? {l: 8, r: 8, t: 24, b: 40} : {l: 18, r: 18, t: 42, b: 58}); return [{id: 'd', x: G.X(1 + m.s.d / 100), y: G.y1 - (small ? 13 : 20), r: 34, G}]; },
    pull(m, id, x) { const G = this.knobs(m)[0].G; m.set({d: clamp(round(((x - G.x0) / (G.x1 - G.x0) * 1.05 + .55 - 1) * 100), -15, 15)}, 'd'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, D = disc(m), {c, b} = D, t = still ? 0 : m.t, px = small ? 13 : 16, R0 = small ? 6.5 : 11, sr = small ? 9 : 17, tw = small ? 2.6 : 4; sky(g, w, h, '#ece9f4', '#f7f3ea');
      const star = () => sun(g, D.x, D.y, sr, ['#fff7ec', '#f6a56b', '#d8683a']), at = (S, q) => [D.x + q.r * S * cos(q.f), D.y - q.r * S * sin(q.f)], body = (S, q, k, a) => { const p = at(S, q); world(g, p[0], p[1], R0, D.x, D.y, k, a); return p; }, note = (q = '별과 행성은 크게 그렸어요') => pen.text(g, small ? '별 · 행성은 크게 그림' : q, b.x0 + (small ? 2 : 8), b.y1 - (small ? 5 : 8), small ? 13 : 14, {al: 'left', halo: 3, c: C.soft, w: 400});
      if (ui.ask) {
        const S = D.R / 1.3, X = b.x0 + b.W / 2, f = still ? .7 : t * 1.2, k = still ? 1 : key(t, [[0, 0], [1.4, 0], [2.2, 1], [4.6, 1], [5.2, 0]]); D.x = X; base(g, m, D, S); star();
        const p = at(S, {r: 1, f}); if (k > .02) { g.save(); g.globalAlpha = k; const e = R0 / S; force(g, at(S, {r: 1 + e, f}), at(S, {r: 1.03 + e + (small ? .3 : .24), f}), DIST, small ? 5 : 8); g.restore(); } world(g, p[0], p[1], R0, D.x, D.y); pen.text(g, '별', D.x, D.y + sr + (small ? 13 : 20), px, {c: '#9c4a22', w: 600}); note(); return;
      }
      if (ui.duel) {
        const r = still ? 1.15 : key(t, [[0, 1], [1, 1.15], [3.4, 1.15], [5, .87], [7.4, .87], [8.4, 1]]), S = D.R / 1.42, f = .55, q = {r, f}, F = M.pull(r, 2), O = M.out(r), l = small ? 28 : 60, u = [cos(f), -sin(f)], n = [-u[1], u[0]], p = at(S, q), d = small ? 4 : 7, i0 = R0 * .8;
        base(g, m, D, S); pen.line(g, [[D.x, D.y], at(S, {r: 1.4, f})], 'rgba(31,122,131,.45)', small ? 1.4 : 2, [4, 5]); star();
        for (const [v, k, a, z] of [[F, -1, DEEP, d], [O, 1, SIDE, -d]]) { const o = [p[0] + n[0] * z + u[0] * i0 * k, p[1] + n[1] * z + u[1] * i0 * k]; force(g, o, [o[0] + u[0] * v * l * k, o[1] + u[1] * v * l * k], a, small ? 5 : 8); } world(g, p[0], p[1], R0, D.x, D.y);
        const e = F - O; pen.chip(g, abs(e) < .012 ? '두 힘이 비겨요' : e > 0 ? '안쪽으로 되돌려요' : '바깥으로 되돌려요', D.x, b.y0 + (small ? 12 : 18), fs, {c: e > .012 ? DEEP : e < -.012 ? SIDET : C.soft}); note('행성과 함께 돌며 본 모습이에요');
        card(g, c.x, c.y, c.w, c.h); const y0 = c.y + c.h - (small ? 42 : 72), H = y0 - c.y - (small ? 42 : 76), k = H / 1.55, bw = small ? 42 : 84, xs = [.29, .71].map(v => c.x + c.w * v);
        pen.line(g, [[c.x + 10, y0], [c.x + c.w - 10, y0]], '#7d8a94', 1.8); pen.line(g, [[c.x + 10, y0 - k], [c.x + c.w - 10, y0 - k]], 'rgba(90,105,118,.55)', 1.5, [5, 5]);
        [[F, DEEP, '당기는 힘', '1/r²', DEEP], [O, SIDE, '원심력', '1/r³', SIDET]].forEach(([v, a, nm, law, z], i) => { pen.box(g, xs[i] - bw / 2, y0 - v * k, bw, v * k, 4, a); pen.text(g, num(v, 2), xs[i], y0 - v * k - (small ? 10 : 16), small ? 14 : 19, {halo: 3, c: z, w: 700}); pen.text(g, nm, xs[i], y0 + (small ? 13 : 21), small ? 13 : 16, {halo: 0, c: z, w: 600}); pen.text(g, law, xs[i], y0 + (small ? 30 : 46), small ? 13 : 16, {halo: 0, c: C.soft, w: 500}); });
        pen.text(g, small ? `거리 ${num(r, 2)}` : `원 궤도 거리의 ${num(r, 2)}배`, c.x + (small ? 8 : 18), c.y + (small ? 14 : 26), small ? 14 : 18, {al: 'left', halo: 0, c: DIST, w: 700}); return;
      }
      if (ui.top || ui.four) {
        const four = ui.four, S = D.R / 1.85, L = four ? (four === 2 ? [[1, 1.03, 'blue'], [1, .97, 'red']] : [[1, 1, 'blue']]) : [[1.03, 1, 'blue'], [.97, 1, 'red']], n = four ? 3 : 4, tt = still ? 2.2 : four === 2 ? mem.t || 0 : t; base(g, m, D, S);
        const Rs = L.map(([r, l]) => way(n, r, l)), T = max(...Rs.map(R => (R.end ? R.last : 0))) / RATE, k = T ? tt % (T + 1.6) : tt, al = T ? (still ? 1 : (k < .25 ? k / .25 : 1) * (1 - ease((k - T - 1.2) / .4))) : 1, us = Rs.map(R => min(k * RATE, R.last));
        g.save(); g.globalAlpha = al; Rs.forEach((R, i) => wake(g, D, S, R, us[i], i ? 'rgba(201,102,62,.75)' : 'rgba(63,151,168,.8)', tw, 40)); g.restore(); star();
        Rs.forEach((R, i) => { const q = R.at(us[i]); if (R.end === -1 && us[i] >= R.last) return; body(S, q, L[i][2], al); }); note();
        const G = slope(g, m, c, n, {n: four ? 0 : 1, name: four ? (small ? '4차원의 유효 퍼텐셜' : '공간이 4차원일 때의 유효 퍼텐셜') : 0});
        inside(g, G, () => { if (four === 2) for (const [i, l] of [[0, 1.03], [1, .97]]) pen.line(g, curve(G, HILL(n, l)), i ? '#c9663e' : '#3f97a8', small ? 2 : 3); });
        if (four !== 1) Rs.forEach((R, i) => { const q = R.at(us[i]); g.save(); g.globalAlpha = al; if (q.r > .56 && q.r < 1.58) inside(g, G, () => roll(g, G, HILL(n, L[i][1]), q.r, small ? 6 : 10, {c: i ? '#c9663e' : '#3f97a8'})); g.restore(); }); else roll(g, G, HILL(3), 1, small ? 6 : 10);
        if (four !== 1) { const X = [G.X(1.42), G.X(.7)], nm = four ? ['3% 빠르게', '3% 느리게'] : ['3% 밖', '3% 안']; X.forEach((x, i) => pen.chip(g, nm[i], small ? (i ? c.x + 7 : c.x + c.w - 7) : x, G.y0 + (small ? 12 : 22), fs, {al: small ? (i ? 'left' : 'right') : 'center', c: i ? '#a34a22' : DIST, W: c.x + c.w})); } return;
      }
      if (ui.bend) {
        const n = still ? 3 : key(t, [[0, 1], [.8, 1], [3.2, 3], [5, 3], [7.2, 5], [8.2, 5], [9.4, 1]]), wd = b.W, G = slope(g, m, {x: b.x0, y: b.y0, w: wd, h: b.H}, n, {n: 0}), f = HILL(n), x = small ? .13 : .1, R = small ? 7 : 12, k = 3 - n;
        [1 - x, 1 + x].forEach((r, i) => { const p = roll(g, G, f, r, R, {c: i ? '#3f97a8' : '#c9663e'}); if (!p) return; const e = (i ? -1 : 1) * k * (small ? 11 : 21), a = (i ? 1 : -1) * R * (e * (i ? 1 : -1) > 0 ? 1 : -1) * 1.2; if (abs(k) > .12) force(g, [p[0] + a, p[1]], [p[0] + a + e, p[1]], SIDE, small ? 5 : 8); });
        pen.chip(g, `n = ${num(n, 1)}`, G.X(1), G.y0 + (small ? 4 : 10), small ? 17 : 26, {c: POW}); pen.chip(g, k > .05 ? '골짜기: 되돌아와요' : k < -.05 ? '꼭대기: 굴러 내려가요' : '평평: 어디서나 비겨요', G.X(1), G.y1 - (small ? 15 : 28), small ? 14 : 18, {c: LAND}); return;
      }
      if (ui.beat) {
        const k3 = b.W / 3, L = [[-1, '용수철 힘', '2번'], [2, '만유인력', '1번'], [2.75, 'n = 2.75', '반 번']], R = min(k3 / 2 - (small ? 7 : 16), (b.H - (small ? 88 : 140)) / 2), S = R / 1.2, y = b.y0 + (small ? 38 : 58) + R;
        L.forEach(([n, nm, k], i) => {
          const E = {x: b.x0 + k3 * (i + .5), y}, W = way(n, 1.14), u = still ? 4 : t * RATE, q = W.at(u), p = [E.x + q.r * S * cos(q.f), E.y - q.r * S * sin(q.f)]; ring(g, E.x, E.y, S, 'rgba(90,105,118,.6)', small ? 1.3 : 2, [5, 5]);
          wake(g, E, S, W, u, 'rgba(63,151,168,.8)', small ? 2.2 : 3.6, still ? 12.6 : i === 2 ? 12.2 : 6); sun(g, E.x, E.y, small ? 6.5 : 13, ['#fff7ec', '#f6a56b', '#d8683a']); world(g, p[0], p[1], small ? 5.5 : 10, E.x, E.y);
          const g1 = q.r - 1; pen.dot(g, p[0], p[1], 0, 'transparent'); void g1; pen.text(g, nm, E.x, b.y0 + (small ? 14 : 24), small ? 13.5 : 18, {c: POW, w: 600}); const Y = y + R + (small ? 16 : 28); pen.text(g, '한 바퀴에', E.x, Y, small ? 13 : 16, {c: C.soft}); pen.text(g, k, E.x, Y + (small ? 19 : 30), small ? 16 : 23, {c: EN, w: 700});
        }); return;
      }
      if (ui.root) {
        const S = D.R / 1.3, q = {r: 1, f: still ? .6 : t * 1.3}, p = at(S, q); ring(g, D.x, D.y, S, 'rgba(31,122,131,.55)', small ? 2 : 3); pen.line(g, [[D.x, D.y], p], DIST, tw); star(); body(S, q); note();
        const G = slope(g, m, c, 2, {n: 0}); roll(g, G, HILL(2), 1, small ? 6 : 10); pen.chip(g, ui.root === 2 ? 'r = L²/(mk)' : 'r = ?', G.X(1), G.y1 - (small ? 15 : 26), fs + 1, {c: DIST}); if (ui.root === 2) pen.line(g, [[G.X(.88), G.Y(0) - (small ? 0 : 0)], [G.X(1.12), G.Y(0)]], C.red, small ? 2.4 : 3.6); return;
      }
      /* 골짜기의 공과 궤도의 행성 */
      const run = ui.put !== 1, r0 = 1 + s.d / 100, W = way(s.n, r0), z = ui.free || ui.put ? (still ? (s.n < 3 ? 1.3 : 1.75) : mem.z || 1.3) : 1.3, S = D.R / z, tt = still ? 1.6 : ui.free || ui.put ? mem.t || 0 : t, u = run ? again(W, tt) : {u: 0, a: 1}, q = run ? W.at(u.u) : {r: 1, f: still ? .6 : t * RATE}; base(g, m, D, S);
      if (!run) { const e = R0 / S, k = still ? 1 : key(t, [[0, 0], [1.2, 0], [2, 1], [4.4, 1], [5, 0]]); if (k > .02) { g.save(); g.globalAlpha = k; force(g, at(S, {r: 1 + e, f: q.f}), at(S, {r: 1.03 + e + (small ? .3 : .24), f: q.f}), DIST, small ? 5 : 8); g.restore(); } }
      if (run) { g.save(); g.globalAlpha = u.a; wake(g, D, S, W, u.u, 'rgba(63,151,168,.8)', tw, W.end ? 42 : 6.4); g.restore(); } const p = at(S, q); pen.line(g, [[D.x, D.y], p], 'rgba(31,122,131,.55)', small ? 1.8 : 3); star(); if (!(W.end === -1 && u.done)) body(S, q, 'blue', u.a); note();
      const G = slope(g, m, c, s.n), f = HILL(s.n); if (!u.done) inside(g, G, () => roll(g, G, f, clamp(q.r, .5, 1.65), small ? 6 : 10));
      if (run && !u.done && q.r < 1.6 && q.r > .55) { pen.line(g, [[G.X(1), G.y1], [G.X(q.r), G.y1]], DIST, small ? 3.4 : 5); pen.dot(g, G.X(q.r), G.y1, small ? 3.4 : 5, DIST); }
      if (u.done) pen.chip(g, W.end > 0 ? '달아났어요' : '별로 떨어졌어요', D.x, b.y0 + (small ? 12 : 18), fs, {c: C.red});
      if (ui.free) pen.knob(g, G.X(r0), G.y1 - (small ? 13 : 20), DIST, 'x', m.hot === 'd' || m.hold === 'd', small ? 11 : 13);
      void px;
    },
  };
  Flow.add('X13-01', {parts: [kepler, ringed]});
})();
