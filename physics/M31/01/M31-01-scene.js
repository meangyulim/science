/* M31-01 용수철 진자: ① 벗어난 길이와 가속도 ② 무엇이 주기를 정하나, 우주에서 몸무게 재기.
   변위는 매달려 멈춰 있는 자리에서 잰다(아래가 +). ①에서는 움직임을 실제보다 천천히 보여 준다. 계산은 M31-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M31_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math;
  const POS = C.green, MASS = '#7a5a34', STIFF = '#3f7f86', FORCE = C.red, ACC = C.plum, VEL = C.blue, TIME = C.orange, TIMET = C.orangeT, K = 50, SKY = '248,250,253';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const sg = (v, d) => (abs(v) < .5 * 10 ** -d ? '0' : (v > 0 ? '+' : '−') + trim(abs(v), d));
  /* 실험실: 벽과 책상 */
  const lab = (g, w, h, m, yb) => {
    pen.fade(g, 0, 0, w, h, '#e6eefa', '#fafcff'); const {A, small} = m, q = small ? .5 : 1;
    g.strokeStyle = 'rgba(150,175,210,.18)'; g.lineWidth = 1; g.beginPath(); for (let x = A.x0; x < w; x += 46 * q) { g.moveTo(x, 0); g.lineTo(x, yb); } for (let y = 0; y < yb; y += 46 * q) { g.moveTo(A.x0, y); g.lineTo(w, y); } g.stroke();
    pen.fade(g, 0, yb, w, h - yb, '#d9b48c', '#c79c70'); pen.box(g, 0, yb, w, small ? 3 : 6, 0, '#b88958');
  };
  /* 세로 용수철: (x, y1) 에서 (x, y2) 까지. thick 은 굵기(뻣뻣할수록 굵다) */
  const spring = (g, x, y1, y2, r, n, wd, c = '#8fa3b8') => {
    const a = y1 + r * .8, b = y2 - r * .8, D = (b - a) / (n * 2); pen.line(g, [[x, y1], [x, a]], '#6f7f90', wd); pen.line(g, [[x, b], [x, y2]], '#6f7f90', wd);
    for (let i = 0; i < n * 2; i++) if (i % 2) pen.line(g, [[x + r, a + D * i], [x - r, a + D * (i + 1)]], '#73849a', wd * .85);
    for (let i = 0; i < n * 2; i++) if (!(i % 2)) { const p = [[x - r, a + D * i], [x + r, a + D * (i + 1)]]; pen.line(g, p, '#5c6b7c', wd * 1.4); pen.line(g, p, c, wd); }
  };
  /* 추: 질량이 클수록 큰 놋쇠 추. 고리가 (x, y) 에 걸린다. 돌려주는 것은 추의 가운데 */
  const weight = (g, x, y, kg, u, t) => {
    const W = u * 30 * Math.cbrt(kg), H = W * 1.05, s = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0); s.addColorStop(0, '#f1d189'); s.addColorStop(.45, '#d9a941'); s.addColorStop(1, '#a97a22');
    g.beginPath(); g.arc(x, y + W * .12, W * .12, 0, 7); g.strokeStyle = '#8a6a2a'; g.lineWidth = max(1.6, W * .06); g.stroke();
    pen.box(g, x - W * .16, y + W * .2, W * .32, W * .16, 2, '#b98a30'); pen.box(g, x - W / 2, y + W * .33, W, H, W * .1, s); pen.box(g, x - W / 2, y + W * .33 + H * .8, W, H * .1, 0, 'rgba(120,80,20,.28)');
    if (t && W > 22) pen.text(g, t, x, y + W * .33 + H * .42, clamp(W * .3, 13, 19), {halo: 0, w: 600, c: '#5b3f0d'});
    return {y: y + W * .33 + H / 2, W, H, b: y + W * .33 + H};
  };
  const beam = (g, x0, x1, y, small) => { pen.box(g, x0, y - (small ? 7 : 13), x1 - x0, small ? 7 : 13, 3, '#6b7885'); for (let x = x0 + 4; x < x1 - 4; x += small ? 8 : 15) pen.line(g, [[x, y - (small ? 7 : 13)], [x + (small ? 5 : 9), y - (small ? 12 : 23)]], '#a9b4bf', small ? 1.4 : 2.2); };

  /* ── ① ── 화면에서 1초는 실제의 SLOW 초 */
  const SLOW = .42;
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), W = x1 - x0, top = A.y0 + (small ? 14 : 26), yb = h - (small ? 12 : 30), u = small ? 1 : 1.95, z = (small ? 4.6 : 11), cx = x0 + (small ? 76 : 150);
    return {x0, x1, W, top, yb, u, z, cx, hang: top + (yb - top) * (small ? .43 : .42), cw: W - (small ? 160 : 330), cx0: x1 - (W - (small ? 160 : 330))};
  };
  /* 매단 추. x 는 변위(cm) */
  const bob = (g, m, G, x, o = {}) => {
    const {small, s} = m, {cx, top, hang, z, u} = G, y = hang + x * z, px = small ? 13 : 16, kg = s.m || 1;
    beam(g, cx - (small ? 40 : 84), cx + (small ? 40 : 84), top, small);
    /* 자: 매달려 멈춰 있는 자리가 0 */
    const rx = cx - (small ? 44 : 92), mid = weight0(kg, u); pen.box(g, rx - (small ? 13 : 24), hang + mid - 11.4 * z, small ? 13 : 24, 22.8 * z, 3, '#fbf3df'); for (let i = -10; i <= 10; i++) { const Y = hang + mid + i * z, big = i % 5 === 0; pen.line(g, [[rx, Y], [rx - (big ? (small ? 8 : 14) : small ? 4 : 7), Y]], '#a08a5a', big ? 1.8 : 1); if (big && !small) pen.text(g, i ? sg(i, 0) : '0', rx - 36, Y, 14, {al: 'right', w: 600, c: '#6b5a30'}); }
    if (o.zero !== 0) { pen.line(g, [[rx - (small ? 16 : 30), hang + mid], [cx + (small ? 42 : 88), hang + mid]], POS, small ? 1.6 : 2.4, [6, 5]); if (!small) pen.chip(g, '멈춰 있는 자리', cx + 34, hang + mid + (x > 1 ? -18 : 22) * 1, 14, {al: 'left', c: POS, W: m.w}); }
    spring(g, cx, top, y, small ? 9 : 17, 9, small ? 2 : 3.6); const q = weight(g, cx, y, kg, u, o.kg ? `${trim(kg, 1)} kg` : ''), X = cx + q.W / 2;
    const F = M.force(K, x / 100), a = M.accel(K, kg, x / 100), arr = (v, k, c, dx, n) => { if (abs(v * k) < 4) return; pen.arrow(g, cx + dx, q.y, cx + dx, q.y + v * k, c, small ? 4 : 7); if (n) pen.chip(g, n, cx + dx + (small ? 6 : 11), q.y + v * k * .7, px, {al: 'left', c, W: m.w}); };
    if (o.a) arr(a, small ? 8 : 15, ACC, X - cx + (small ? 9 : 18), o.a > 1 ? `${trim(abs(a), 1)} m/s²` : 0);
    if (o.f) arr(F, small ? 8 : 15, FORCE, X - cx + (small ? 9 : 18), o.f > 1 ? `${trim(abs(F), 1)} N` : 0);
    if (o.v) { const l = o.v * (small ? 46 : 92); if (abs(l) > 5) pen.arrow(g, cx - q.W / 2 - (small ? 8 : 16), q.y, cx - q.W / 2 - (small ? 8 : 16), q.y + l, VEL, small ? 4 : 7); }
    if (o.x && abs(x) > .4) { pen.span(g, rx + (small ? 5 : 11), hang + mid, rx + (small ? 5 : 11), q.y, POS, small ? 2.2 : 3.4, small ? 3 : 6); }
    return {...q, rx, zero: hang + mid};
  };
  const weight0 = (kg, u) => { const W = u * 30 * Math.cbrt(kg); return W * .33 + W * 1.05 / 2; };
  const wave = m => { const kg = m.s.m || 1, w = M.omega(K, kg), t = still ? .12 : m.t * SLOW; return {t, w, x: 10 * cos(w * t), v: -sin(w * t), a: M.accel(K, kg, cos(w * t) / 10)}; };

  /* 변위–가속도 그래프 */
  const graph = (g, m, G, x, o = {}) => {
    const {small, s} = m, kg = s.m || 1, {cx0, cw, top, yb} = G, y0 = top - (small ? 12 : 20), H = yb - y0 - (small ? 0 : 8), px = small ? 13 : 15, pl = small ? 30 : 58, X = v => cx0 + pl + (cw - pl - (small ? 14 : 30)) * (v + 10) / 20, Y = a => y0 + H / 2 + (small ? 4 : 6) - (H - (small ? 58 : 96)) / 2 * a / 10, A = v => M.accel(K, kg, v / 100);
    card(g, cx0, y0, cw, H); pen.text(g, '가속도 (m/s²)', cx0 + (small ? 8 : 16), y0 + (small ? 13 : 22), px, {al: 'left', halo: 0, w: 600, c: ACC}); pen.text(g, small ? '변위 (cm)' : '벗어난 길이, 변위 (cm)', cx0 + cw - (small ? 7 : 16), y0 + H - (small ? 11 : 18), px, {al: 'right', halo: 0, w: 600, c: POS});
    for (const a of [-10, -5, 5, 10]) { pen.line(g, [[X(-10), Y(a)], [X(10), Y(a)]], '#e8edf2', 1.2); pen.text(g, sg(a, 0), X(-10) - (small ? 5 : 9), Y(a), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [-10, 10]) { pen.line(g, [[X(v), Y(-10)], [X(v), Y(10)]], '#e8edf2', 1.2); pen.text(g, sg(v, 0), X(v), Y(0) + (small ? 11 : 17), px, {c: C.soft}); }
    pen.line(g, [[X(-10), Y(0)], [X(10), Y(0)]], '#8b97a2', 1.8); pen.line(g, [[X(0), Y(-10)], [X(0), Y(10)]], '#8b97a2', 1.8);
    if (o.b) pen.line(g, [[X(-10), Y(M.accel(K, m.b.m, -.1))], [X(10), Y(M.accel(K, m.b.m, .1))]], '#9aa6b1', small ? 2 : 3);
    pen.line(g, [[X(-10), Y(A(-10))], [X(10), Y(A(10))]], o.dim ? 'rgba(160,58,148,.3)' : ACC, small ? 2.4 : 4);
    pen.line(g, [[X(x), Y(0)], [X(x), Y(A(x))]], ACC, small ? 1.6 : 2.4, [5, 4]); pen.line(g, [[X(0), Y(0)], [X(x), Y(0)]], POS, small ? 3 : 5); pen.dot(g, X(x), Y(A(x)), small ? 5 : 9, ACC);
    if (o.num) pen.chip(g, `${sg(A(x), 1)}`, clamp(X(x), X(-8), X(8)), Y(A(x)) + (A(x) > 0 ? -1 : 1) * (small ? 15 : 27), small ? 14 : 18, {c: ACC, W: m.w});
  };
  /* 추에 단 펜이 종이에 그린 그래프. 위에서 아래로 변위 · 속도 · 가속도 */
  const paper = (g, m, G, q, rows) => {
    const {small} = m, {cx0, cw, top, yb} = G, y0 = top - (small ? 12 : 20), H = yb - y0 - (small ? 0 : 8), px = small ? 13 : 15, kg = m.s.m || 1, T = M.period(K, kg), n = rows.length, rh = (H - (small ? 8 : 16)) / n, lb = small ? 48 : 84, a = cx0 + lb, z = cx0 + cw - (small ? 8 : 18), span = T * 1.75;
    card(g, cx0, y0, cw, H);
    rows.forEach((r, i) => {
      const cy = y0 + (small ? 4 : 8) + rh * (i + .5), A = rh * .36, f = {x: t => cos(q.w * t), v: t => -sin(q.w * t), a: t => -cos(q.w * t)}[r], c = {x: POS, v: VEL, a: ACC}[r], e = r === 'x' ? 1 : 1;
      if (i) pen.line(g, [[cx0 + 8, y0 + (small ? 4 : 8) + rh * i], [cx0 + cw - 8, y0 + (small ? 4 : 8) + rh * i]], '#e3e8ee', 1.4);
      pen.text(g, {x: '변위', v: '속도', a: '가속도'}[r], cx0 + (small ? 6 : 16), cy, px, {al: 'left', halo: 0, w: 600, c}); pen.line(g, [[a, cy], [z, cy]], '#c3ccd5', 1.4, [4, 4]);
      const P = []; for (let j = 0; j <= 70; j++) { const t = q.t - span * j / 70; if (t < 0 && !still) break; P.push([a + (z - a) * j / 70, cy + e * A * f(t)]); } if (P.length > 1) pen.line(g, P, c, small ? 2.6 : 4.4); pen.dot(g, a, cy + e * A * f(q.t), small ? 4 : 7.5, c);
    });
    pen.text(g, '지금', a, y0 + H - (small ? 7 : 11), small ? 13 : 14, {al: 'left', halo: 4, c: C.soft}); pen.text(g, '지나간 때', z, y0 + H - (small ? 7 : 11), small ? 13 : 14, {al: 'right', halo: 4, c: C.soft});
  };
  /* 빈 용수철과 매단 용수철 */
  const sag = (g, w, h, m) => {
    const G = geo(m), {small} = m, {x0, W, top, yb, u} = G, px = small ? 13 : 16, z = small ? 4.6 : 9, L0 = small ? 46 : 108, t = still ? 9 : m.t, X = [.17, .5, .83].map(q => x0 + W * q), ex = 20;
    beam(g, x0, x0 + W, top, small);
    const e2 = ex * (t < 1 ? 0 : 1 - Math.exp(-1.6 * (t - 1)) * cos((t - 1) * 6)), r = small ? 9 : 17, wd = small ? 2 : 3.6;
    spring(g, X[0], top, top + L0, r, 9, wd); pen.line(g, [[X[0] - (small ? 26 : 60), top + L0], [X[1] + (small ? 26 : 60), top + L0]], '#8b97a2', small ? 1.4 : 2, [6, 5]); pen.text(g, '빈 용수철', X[0], top + L0 + (small ? 16 : 28), px, {w: 600});
    const Y = top + L0 + e2 * z * .55; spring(g, X[1], top, Y, r, 9, wd); const q = weight(g, X[1], Y, 1, u, '1 kg'); if (t > 1.6) { pen.span(g, X[1] + (small ? 26 : 54), top + L0, X[1] + (small ? 26 : 54), Y, C.soft, small ? 2 : 3, small ? 3 : 6); pen.chip(g, '20 cm', X[1] + (small ? 32 : 66), (top + L0 + Y) / 2, px, {al: 'left', W: w}); }
    /* 힘의 균형 */
    const Y3 = top + L0 + ex * z * .55; spring(g, X[2], top, Y3, r, 9, wd); const p = weight(g, X[2], Y3, 1, u, ''), l = small ? 34 : 66; pen.arrow(g, X[2] - (small ? 5 : 9), p.y, X[2] - (small ? 5 : 9), p.y - l, STIFF, small ? 4 : 8); pen.arrow(g, X[2] + (small ? 5 : 9), p.y, X[2] + (small ? 5 : 9), p.y + l, C.ink, small ? 4 : 8);
    pen.chip(g, small ? '10 N' : '용수철 10 N', X[2] - (small ? 13 : 24), p.y - l * .75, px, {al: 'right', c: STIFF, W: w}); pen.chip(g, small ? '10 N' : '중력 10 N', X[2] + (small ? 13 : 24), p.y + l * .75, px, {al: 'left', W: w});
  };
  const swing = {
    k: '가속도', nick: '변위와 가속도',
    s: {x: 10, m: 1}, b: {x: 10, m: 1}, act: 'x', cols: '1.15fr 1.1fr 1.2fr',
    n: {
      x: {i: 1, at: [0, 0], n: '변위 (아래가 +)', u: 'cm', min: -10, max: 10, step: 1, c: POS, fmt: x => sg(round(x), 0), tag: () => ''},
      m: {i: 1, at: [0, 1], n: '추의 질량', u: 'kg', d: 1, fmt: x => trim(x, 1), min: .5, max: 2, step: .5, x0: 0, c: MASS},
      F: {at: [1, 0], n: '되돌리는 힘', u: 'N', d: 1, fmt: x => sg(x, 1), c: FORCE, f: s => M.force(K, s.x / 100), lo: s => -5.5, hi: s => 5.5, tag: () => '', e: s => `−50 N/m × ${tint(POS, sg(round(s.x) / 100, 2) + ' m')}`},
      a: {at: [2, .5], n: '가속도', u: 'm/s²', d: 1, fmt: x => sg(x, 1), c: ACC, f: s => M.accel(K, s.m, s.x / 100), lo: () => -10.5, hi: () => 10.5, tag: () => '', e: s => `${tint(FORCE, sg(M.force(K, s.x / 100), 1) + ' N')} ÷ ${tint(MASS, trim(s.m, 1) + ' kg')}`},
    },
    l: [['x', 'F', '벗어난 만큼 반대쪽으로'], ['F', 'a', '힘이 클수록'], ['m', 'a', '무거울수록 작아요']],
    knobs(m) { if (!m.ui.hand) return []; const G = geo(m); return [{id: 'x', x: G.cx, y: G.hang + m.s.x * G.z + weight0(m.s.m, G.u), r: m.small ? 26 : 40}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({x: clamp(round((y - G.hang - weight0(m.s.m, G.u)) / G.z), -10, 10)}, 'x'); },
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '출렁이는 추는 어디에서<br>가속도가 가장 클까요?', p: '용수철에 1 kg짜리 추를 매달아 아래로 당겼다 놓았어요. 천천히 보여 주는 그림이에요.',
        s: {x: 10, m: 1}, show: [], fix: 1, ui: {run: 1}, ask: ['가장 빠른 가운데', '멈추는 양 끝', '어디에서나 같다'],
        a: {h: '멈추는 양 끝에서<br>가속도가 가장 커요', show: [], ui: {run: 1, a: 1, v: 1}, p: ['가운데는 가장 빠르지만, 빠르기가 변하지 않는 순간이라 가속도는 0이에요. 파란 화살표가 속도, 자주색이 가속도예요.', '맞아요. 양 끝에서는 멈추지만 가장 세게 되돌려져요. 파란 화살표가 속도, 자주색이 가속도예요.', '화살표를 보세요. 파란색이 속도, 자주색이 가속도예요. 자리마다 크기가 달라요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '기준', h: '매달려 멈춰 있는 자리가<br>변위 0이에요', p: '추를 매달면 용수철이 20 cm 늘어난 곳에서 멈춰요. 용수철이 당기는 힘과 중력이 비긴 자리예요. 변위는 여기서부터 재요.',
        s: {x: 0, m: 1}, b: {x: 0, m: 1}, show: ['x'], lit: ['x'], fix: 1, ui: {sag: 1},
      },
      {
        k: '힘', h: '2배 벗어나면<br>2배 세게 되돌려요', p: '비긴 자리에서 벗어난 만큼만 힘이 남아요. 아래로 당기면 위로, 위로 올리면 아래로 언제나 반대쪽이에요. 추를 끌어서 옮겨 보세요.',
        s: {x: 10, m: 1}, show: ['x', 'F'], lit: ['x', 'F'], fix: ['m'], ui: {hand: 1, f: 2, x: 1},
      },
      {
        k: '가속도', h: '가속도는 변위에 비례하고<br>방향은 반대예요', p: '추가 출렁이는 동안 점은 곧은 선 위를 오르내려요. 이렇게 가속도가 변위에 비례하고 방향이 반대인 운동이 <b>단진동</b>이에요.',
        s: {x: 10, m: 1}, fix: 1, ui: {run: 1, a: 1, gr: 1},
      },
      {
        k: '시간', h: '변위와 가속도의 그래프는<br>서로 뒤집은 모양이에요', p: '변위가 가장 아래일 때 가속도는 가장 위쪽이에요. 속도는 둘이 모두 0인 가운데를 지날 때 가장 커요.',
        s: {x: 10, m: 1}, show: ['x', 'a'], lit: ['x', 'a'], fix: 1, ui: {run: 1, a: 1, v: 1, pp: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.x) < .5 ? '가운데에서는<br>가속도가 0이에요' : `${s.x > 0 ? '아래로' : '위로'} ${num(abs(s.x))} cm 벗어나면<br>${s.x > 0 ? '위로' : '아래로'} ${trim(abs(M.accel(K, s.m, s.x / 100)), 1)} m/s²이에요`), p: '추를 끌거나 질량을 바꿔 보세요. 회색 선은 1 kg일 때예요. 무거운 추는 같은 힘에도 천천히 빨라져요. <b>a = −(k/m)x</b>',
        s: {x: 6, m: 1}, ui: {hand: 1, a: 2, gr: 1, b: 1, num: 1, x: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '−6 cm에서의 가속도는<br>얼마일까요?', p: '용수철 진자의 추가 +4 cm에 있을 때 가속도가 −2 m/s²였어요. 아래가 +예요.',
            s: {x: 4, m: 1}, b: {x: 4, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ex: 1}, after: {ex: 2}, ask: ['−3 m/s²', '+3 m/s²', '+2 m/s²'], ok: 1,
            yes: '맞았어요. 아래로 3 m/s²예요', yp: '가속도는 변위에 비례하고 방향이 반대예요. 4 cm에 2 m/s²니까 6 cm면 3 m/s²이고, 위에 있으니 아래쪽(+)이에요.',
            why: ['크기는 맞아요. 위에 있는 추는 어느 쪽으로 되돌려질까요?', '', '6 cm는 4 cm보다 더 벗어난 곳이에요. 가속도의 크기도 달라져요.'],
          },
          {
            h: '가속도가 아래로 2.5 m/s²인<br>자리에 추를 놓아 보세요', p: '1 kg짜리 추예요. 추를 끌어서 옮긴 다음 놓아 보세요.',
            s: {x: 8, m: 1}, b: {x: 8, m: 1}, show: ['x'], fix: ['m'], ui: {hand: 1, x: 1}, btn: '놓기', after: {a: 2, gr: 1, num: 1},
            ok: m => round(m.s.x) === -5, yes: '맞았어요. 위로 5 cm예요', yp: '아래로 되돌려지려면 위에 있어야 해요. −50 × (−0.05) = 2.5 N이 1 kg을 2.5 m/s²로 되돌려요.',
            no: ({s}) => (round(s.x) === 0 ? '여기서는 힘이 비겨서 가속도가 0이에요.' : s.x > 0 ? `위로 ${trim(abs(M.accel(K, 1, s.x / 100)), 1)} m/s²예요. 아래로 되돌려지려면 어느 쪽에 있어야 할까요?` : `아래로 ${trim(abs(M.accel(K, 1, s.x / 100)), 1)} m/s²예요. ${s.x < -5 ? '덜' : '더'} 벗어나야 해요.`),
          },
          {
            h: '추가 가운데를 지나는 순간에<br>대한 말로 옳은 것은?', p: '위로 올라가며 가운데(변위 0)를 지나고 있어요.',
            s: {x: 0, m: 1}, b: {x: 0, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {mid: 1}, after: {mid: 2}, ask: ['힘이 0이라 그 자리에 멈춘다', '가장 빠르고 가속도는 0이다', '가장 빠르고 가속도도 가장 크다'], ok: 1,
            yes: '맞았어요. 힘은 0인데 가장 빨라요', yp: '힘이 0이면 빠르기가 그대로 이어져요. 그래서 멈추지 않고 지나쳐 가고, 지나친 만큼 다시 되돌려져요. 이것이 되풀이되는 까닭이에요.',
            why: ['힘이 0이면 멈추는 것이 아니라 하던 운동을 그대로 해요.', '', '가속도는 벗어난 길이에 비례해요. 지금 벗어난 길이는 얼마인가요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s, small} = m, G = geo(m); lab(g, w, h, m, G.yb + (small ? 2 : 8));
      if (ui.sag) sag(g, w, h, m);
      else if (ui.run) {
        const q = wave(m); if (!ui.gr && !ui.pp) { G.cx = G.x0 + G.W * .46; }
        const B = bob(g, m, G, q.x, {a: ui.a, v: ui.v ? q.v : 0, zero: 1});
        if (ui.gr) graph(g, m, G, q.x); if (ui.pp) paper(g, m, G, q, ['x', 'v', 'a']);
        if (!ui.gr && !ui.pp && ui.a) { const px = small ? 13.5 : 17, X = G.x0 + G.W * .74; pen.chip(g, '속도', X, G.hang + (small ? 6 : 14), px, {c: VEL, W: w}); pen.chip(g, '가속도', X, G.hang + (small ? 34 : 60), px, {c: ACC, W: w}); }
      } else if (ui.ex || ui.mid) {
        /* 두 자리의 추 */
        const L = ui.mid ? [[.46, 0]] : [[.26, 4], [.72, -6]];
        L.forEach(([k, x], i) => {
          const H = {...G, cx: G.x0 + G.W * k, z: G.z * 1.25}, B = bob(g, m, H, x, {zero: 1, x: 1}), px = small ? 13.5 : 18, rt = H.cx + (small ? 26 : 56);
          if (ui.mid) { pen.arrow(g, H.cx - (small ? 26 : 54), B.y + (small ? 18 : 34), H.cx - (small ? 26 : 54), B.y - (small ? 34 : 66), VEL, small ? 5 : 9); if (ui.mid === 2) { pen.chip(g, '가장 빨라요', H.cx + (small ? 30 : 70), B.y - (small ? 22 : 44), px, {al: 'left', c: VEL, W: w}); pen.chip(g, '가속도 0', H.cx + (small ? 30 : 70), B.y + (small ? 8 : 60), px, {al: 'left', c: ACC, W: w}); } return; }
          const a = -x / 2, l = a * (small ? 11 : 22); if (!i || ui.ex === 2) { pen.arrow(g, rt, B.y, rt, B.y + l * 1.3, ACC, small ? 4 : 8); pen.chip(g, `${sg(a, 0)} m/s²`, rt + (small ? 7 : 14), B.y + l * .8, px, {al: 'left', c: ACC, W: w}); } else pen.chip(g, '? m/s²', rt, B.y, px, {al: 'left', c: ACC, W: w});
          pen.chip(g, `${sg(x, 0)} cm`, H.cx - (small ? 62 : 172), B.y, px, {al: 'right', c: POS, W: w});
        });
      } else {
        if (!ui.gr) G.cx = G.x0 + G.W * .46;
        const B = bob(g, m, G, s.x, {f: ui.f, a: ui.a > 1 && small && ui.gr ? 1 : ui.a, x: ui.x, kg: ui.hand ? 0 : 1, zero: 1}); if (ui.x && !ui.gr) pen.chip(g, `${sg(round(s.x), 0)} cm`, B.rx - (small ? 16 : 34) + (small ? 0 : -34), B.y, small ? 13 : 16, {al: 'right', c: POS, W: w});
        if (ui.gr) graph(g, m, G, s.x, {b: ui.b && s.m !== m.b.m, num: ui.num});
        if (ui.hand) pen.knob(g, G.cx, B.y, POS, 'v', m.hot === 'x' || m.hold === 'x', small ? 11 : 13);
      }
      veil(g, A.x0, h, SKY);
    },
  };

  /* ── ② 주기 ── 실제 빠르기 그대로 */
  const T = s => M.period(s.k, s.m);
  const hung = (g, m, x, top, L0, k, kg, amp, t, u, o = {}) => {
    const {small} = m, z = small ? 2.6 : 5.6, y = top + L0 + z * amp * cos(M.omega(k, kg) * t), wd = (small ? 1.5 : 2.6) * mix(.8, 1.9, (k - 20) / 60);
    spring(g, x, top, y, small ? 9 : 17, 9, wd, o.c); return weight(g, x, y, kg, u, o.n || `${trim(kg, 2)} kg`);
  };
  /* 한 번 오간 횟수를 세는 막대 시계 */
  const beats = (g, x, y, cw, ch, m, list, t, mx) => {
    const {small} = m, px = small ? 13 : 15, lb = small ? 54 : 120, rh = (ch - (small ? 24 : 42)) / list.length, a = x + lb, z = x + cw - (small ? 12 : 26), X = s => a + (z - a) * s / mx;
    card(g, x, y, cw, ch);
    for (let s = 0; s <= mx; s++) { pen.line(g, [[X(s), y + (small ? 6 : 12)], [X(s), y + ch - (small ? 18 : 32)]], '#e1e7ed', 1.4); pen.text(g, small ? `${s}` : `${s}초`, X(s), y + ch - (small ? 9 : 17), px, {halo: 0, c: C.soft}); }
    list.forEach(([n, P, c], i) => {
      const cy = y + (small ? 7 : 14) + rh * (i + .5); pen.text(g, n, x + (small ? 7 : 16), cy, px, {al: 'left', halo: 0, w: 600, c}); const hh = min(rh * (small ? .74 : .56), small ? 18 : 28);
      for (let j = 0; j * P < min(t, mx) - .001; j++) { const e = min((j + 1) * P, t, mx); pen.box(g, X(j * P) + 1, cy - hh / 2, max(1, X(e) - X(j * P) - 2), hh, 3, j % 2 ? c : c); if (e >= (j + 1) * P - .001 && X(P) - X(0) > (small ? 18 : 26)) pen.text(g, `${j + 1}`, (X(j * P) + X(e)) / 2, cy, small ? 13 : 15, {halo: 0, w: 600, c: '#fff'}); }
    });
  };
  const versus = (g, w, h, m, L) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), W = x1 - x0, yb = h - (small ? 8 : 20), top = A.y0 + (small ? 14 : 26), ch = small ? 20 + 26 * L.length : 38 + 40 * L.length, mx = 4, cyc = mx + 1.2, t = still ? 2.5 : m.t % cyc, L0 = small ? 56 : 128, u = small ? .86 : 1.55;
    lab(g, w, h, m, yb - ch * .5); beam(g, x0, x1, top, small);
    L.forEach((q, i) => { const x = x0 + W * (i + .5) / L.length * (L.length > 1 ? 1 : 1), r = hung(g, m, x, top, L0, q.k, q.m, q.A, min(t, mx), u); if (q.t) pen.chip(g, q.t, x + (small ? 28 : 70), top + L0 * .42, small ? 13 : 16, {al: 'left', c: q.c, W: w}); if (q.A > 4) { const z = small ? 2.6 : 5.6, X = x - (small ? 34 : 72), c0 = top + L0 + weight0(q.m, u); pen.span(g, X, c0 - q.A * z, X, c0 + q.A * z, q.c, small ? 2 : 3, small ? 3 : 6); } });
    beats(g, x0, yb - ch, W, ch, m, L.map(q => [q.n, M.period(q.k, q.m), q.c]), min(t, mx), mx);
  };
  /* 도는 원판과 나란히 */
  const wheel = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), W = x1 - x0, top = A.y0 + (small ? 14 : 26), px = small ? 13 : 16, t = still ? .3 : m.t * .5, om = M.omega(s.k, s.m), R = small ? 46 : 96, cy = A.y0 + (h - A.y0) * .54, u = small ? .9 : 1.6, wx = x0 + W * .24, cx = x0 + W * .68, d = R * cos(om * t), th = om * t;
    lab(g, w, h, m, h - (small ? 8 : 20)); beam(g, wx - (small ? 34 : 76), wx + (small ? 34 : 76), top, small);
    const WW = u * 30, off = WW * .33 + WW * 1.05 / 2, y = cy + d; spring(g, wx, top, y - off, small ? 9 : 17, 9, small ? 2 : 3.4); weight(g, wx, y - off, 1, u, '');
    pen.dot(g, cx, cy, R + (small ? 7 : 14), 'rgba(255,255,255,.75)'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#9fb0c6'; g.lineWidth = small ? 2 : 3.4; g.stroke(); const X = cx + R * sin(th), Y = cy + R * cos(th); pen.line(g, [[cx, cy], [X, Y]], '#9fb0c6', small ? 2 : 3); pen.dot(g, cx, cy, small ? 3 : 5, '#7b8794');
    pen.line(g, [[wx, Y], [X, Y]], POS, small ? 1.6 : 2.4, [6, 5]); pen.arrow(g, X, Y, X - sin(th) * R * .56, Y - cos(th) * R * .56, ACC, small ? 4 : 7); pen.ball(g, X, Y, small ? 7 : 13, '#d9a941');
    pen.arrow(g, wx + (small ? 24 : 46), y, wx + (small ? 24 : 46), y - cos(th) * R * .56, ACC, small ? 4 : 7); pen.chip(g, small ? '가운데로' : '가속도는 가운데로', cx, cy + R + (small ? 18 : 34), px, {c: ACC, W: w}); pen.chip(g, '그림자는 추와 나란히', mix(wx, cx, .5), A.y0 + (small ? 26 : 34), px, {c: POS, W: w});
  };
  /* 우주 정거장: 용수철에 달린 의자 */
  const iss = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 12), x1 = w - (small ? 4 : 18), W = x1 - x0, top = A.y0, yb = h - (small ? 8 : 18), H = yb - top, px = small ? 13 : 16, k = 600, t = still ? .3 : m.t, z = small ? 10 : 24;
    pen.fade(g, 0, 0, w, h, '#dfe6f1', '#eef2f8'); pen.box(g, x0, top, W, H, small ? 12 : 24, '#f7f9fc'); g.strokeStyle = '#c5cfdd'; g.lineWidth = small ? 2 : 4; g.beginPath(); g.roundRect(x0, top, W, H, small ? 12 : 24); g.stroke();
    for (let i = 0; i < 5; i++) { pen.box(g, x0 + W * (.03 + i * .195), top + (small ? 5 : 10), W * .16, H * .1, 4, '#e3e9f2'); pen.box(g, x0 + W * (.03 + i * .195), yb - H * .1 - (small ? 5 : 10), W * .16, H * .1, 4, '#e3e9f2'); }
    const rx = small ? 21 : 46, wy = top + H * .34, wx = x0 + W * .5; g.save(); g.beginPath(); g.arc(wx, wy, rx, 0, 7); g.clip(); pen.fade(g, wx - rx, wy - rx, rx * 2, rx * 2, '#27365f', '#5d79b8'); pen.dot(g, wx + rx * .3, wy + rx * 1.35, rx * 1.2, '#69acdf'); g.restore(); g.beginPath(); g.arc(wx, wy, rx, 0, 7); g.strokeStyle = '#a9b8cf'; g.lineWidth = small ? 3 : 6; g.stroke();
    const seat = (cx, kg, n, who) => {
      const S = small ? 74 : 158, fl = yb - H * .14, a = 2.4 * cos(M.omega(k, kg) * t), y = fl - S * .34 + a * z * .5; pen.box(g, cx - S * .3, fl, S * .6, small ? 5 : 9, 2, '#8593a3'); spring(g, cx, y + S * .04, fl, S * .1, 6, small ? 1.8 : 3); pen.box(g, cx - S * .24, y, S * .48, S * .06, 3, '#5f7fb0'); pen.line(g, [[cx + S * .16, y], [cx + S * .16, y - S * .32]], '#5f7fb0', S * .04); pen.line(g, [[cx + S * .02, y - S * .3], [cx + S * .24, y - S * .3]], '#5f7fb0', S * .04);
      if (who) { const L = (p, q, c, d) => pen.line(g, [[cx + p[0] * S, y - p[1] * S], [cx + q[0] * S, y - q[1] * S]], c, d * S); L([-.02, .1], [.18, .06], '#34506e', .09); L([.18, .06], [.2, -.1], '#34506e', .08); pen.box(g, cx - S * .12, y - S * .4, S * .2, S * .36, S * .06, who); L([.02, .32], [.17, .27], '#f0c39c', .06); pen.dot(g, cx - S * .02, y - S * .52, S * .095, '#f0c39c'); g.beginPath(); g.arc(cx - S * .02, y - S * .54, S * .1, PI, 0); g.fillStyle = '#4b3526'; g.fill(); }
      const P = M.period(k, kg), nn = floor(t / P); pen.chip(g, n, cx, top + H * .1 + (small ? 14 : 28), px, {W: w}); if (o.T) pen.chip(g, `주기 ${num(P, 1)}초`, cx, top + H * .1 + (small ? 39 : 66), small ? 14 : 19, {c: TIMET, W: w}); return nn;
    };
    seat(x0 + W * .2, 15.2, '빈 의자', 0); seat(x0 + W * .8, o.kg || 60.8, o.n || '우주인이 앉은 의자', '#e07a5f');
  };
  const moon = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0 + (small ? 0 : 6), W = w - x0, px = small ? 13.5 : 17, top = A.y0 + (small ? 40 : 66), yb = h - (small ? 22 : 46), t = still ? .35 : done ? m.t : 0, L0 = small ? 44 : 92, u = small ? .9 : 1.6;
    [[0, '지구', '#cfe2f7', '#f4f9fd', '#a9c98e'], [1, '달', '#9aa8e0', '#d5d9f2', '#b9bcc6']].forEach(([i, n, a, b, c]) => {
      const X = x0 + W * i / 2, cx = X + W / 4; g.save(); g.beginPath(); g.rect(X, 0, W / 2 - (i ? 0 : 3), h); g.clip(); pen.fade(g, X, 0, W / 2, h, a, b); if (i) for (let j = 0; j < 24; j++) pen.dot(g, X + (j * 137.5) % (W / 2), (j * 71.3) % (h * .7), j % 4 ? 1.1 : 1.8, '#fff'); pen.box(g, X, yb, W / 2, h, 0, c); if (i) for (const q of [.2, .52, .84]) { g.beginPath(); g.ellipse(X + W / 2 * q, yb + (small ? 8 : 18), small ? 13 : 30, small ? 3 : 7, 0, 0, 7); g.fillStyle = 'rgba(100,105,120,.4)'; g.fill(); }
      pen.line(g, [[cx + (small ? 34 : 78), yb], [cx + (small ? 34 : 78), top - 4]], '#6b7885', small ? 4 : 7); beam(g, cx - (small ? 34 : 78), cx + (small ? 37 : 82), top, small);
      const e = i ? L0 - (small ? 12 : 26) : L0 + (small ? 12 : 30), z = small ? 2.4 : 5, y = top + e + z * 4 * cos(M.omega(40, 1) * t); spring(g, cx, top, y, small ? 9 : 17, 9, small ? 2 : 3.2); weight(g, cx, y, 1, u, '1 kg'); pen.chip(g, done ? `${n}: 1.0초` : n, cx, small ? 17 : A.y0 + 14, px, {c: done ? TIMET : C.ink, W: w}); g.restore();
    });
  };

  const beat = {
    k: '주기', nick: '한 번 오가는 시간',
    s: {m: 1, k: 40}, b: {m: 1, k: 40}, act: 'm', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      m: {i: 1, at: [0, 0], n: '추의 질량', u: 'kg', d: 2, fmt: x => trim(x, 2), min: .25, max: 4, step: .25, x0: 0, c: MASS},
      k: {i: 1, at: [0, 1], n: '용수철 상수', u: 'N/m', min: 20, max: 80, step: 10, x0: 0, c: STIFF},
      q: {at: [1, .5], n: '1 cm 벗어났을 때 가속도', u: 'm/s²', d: 2, c: ACC, f: s => M.accel(s.k, s.m, -.01), lo: () => 0, e: s => `${tint(STIFF, num(s.k))} × 0.01 ÷ ${tint(MASS, trim(s.m, 2))}`},
      T: {at: [2, .5], n: '한 번 오가는 시간', u: '초', d: 2, c: TIME, t: TIMET, f: T, lo: () => 0, e: s => `2π√(${tint(MASS, trim(s.m, 2))} ÷ ${tint(STIFF, num(s.k))})`},
    },
    l: [['m', 'q', '무거우면 굼떠요'], ['k', 'q', '뻣뻣하면 세게 되돌려요'], ['q', 'T', '세게 되돌릴수록 빨리']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '2배 크게 당겼다 놓으면<br>돌아오는 데 더 오래 걸릴까요?', p: '똑같은 용수철과 추 두 벌이에요. 오른쪽은 2배 멀리 당겼다가 함께 놓아요.',
        s: {m: 1, k: 40}, show: [], fix: 1, ui: {A: 1}, ask: ['더 오래 걸린다', '똑같이 걸린다', '더 빨리 돌아온다'],
        a: {h: '언제나<br>함께 돌아와요', show: ['T'], ui: {A: 2}, p: ['길은 2배로 멀지만 2배 세게 되돌리니 2배 빠르게 움직여요. 그래서 똑같이 1초예요.', '맞아요. 2배 멀지만 2배 세게 되돌려서 2배 빠르게 움직여요. 똑같이 1초예요.', '2배 세게 되돌려서 빨라지는 것은 맞아요. 그만큼 길도 2배로 멀어서 똑같이 걸려요.']},
      },
      {
        k: '질량', h: '질량이 4배면<br>2배 오래 걸려요', p: '되돌리는 힘은 같은데 무거우니 가속도가 4분의 1이에요. 막대 하나가 한 번 오간 시간이에요.',
        s: {m: 4, k: 40}, show: ['m', 'q', 'T'], lit: ['m', 'q', 'T'], fix: 1, ui: {M: 1},
      },
      {
        k: '용수철', h: '4배 뻣뻣한 용수철이면<br>절반만 걸려요', p: '같은 길이를 벗어나도 4배 세게 되돌리니 가속도가 4배예요. 자동차 바퀴의 용수철이 부드러우면 느릿하게, 뻣뻣하면 잘게 흔들려요.',
        s: {m: 1, k: 80}, b: {m: 1, k: 20}, act: 'k', show: ['k', 'q', 'T'], lit: ['k', 'q', 'T'], fix: 1, ui: {K: 1},
      },
      {
        k: '그림자', h: '일정하게 도는 점의 그림자가<br>추와 똑같이 움직여요', p: '도는 점의 가속도는 언제나 가운데를 향해요. 그 세로 몫이 추의 가속도와 같아요. 그래서 한 바퀴 도는 시간으로 T = 2π√(m/k)를 얻어요.',
        s: {m: 1, k: 40}, fix: 1, ui: {W: 1},
      },
      {
        k: '우주에서', h: '우주에서는 용수철 의자로<br>몸의 질량을 재요', p: '우주 정거장에서는 저울에 설 수가 없어요. 그래도 용수철 의자는 흔들려요. 앉았을 때 주기가 2배가 되면 질량이 4배라는 뜻이에요.',
        s: {m: 4, k: 40}, show: ['m', 'q', 'T'], lit: ['m', 'T'], fix: 1, ui: {S: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `한 번 오가는 데<br>${num(T(s), 2)}초 걸려요`, p: '질량과 용수철을 바꿔 보세요. 회색은 처음에 있던 추예요. 중력과 흔드는 폭은 식에 없어요. <b>T = 2π√(m/k)</b>',
        s: {m: 2, k: 40}, ui: {F: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 용수철 진자를 달에 가져가면<br>한 번 오가는 시간은요?', p: '지구에서는 1초가 걸렸어요. 달의 중력은 지구의 6분의 1이에요.',
            s: {m: 1, k: 40}, b: {m: 1, k: 40}, show: [], lit: [], keep: 1, fix: 1, ui: {L: 1}, after: {L: 2}, ask: ['더 오래 걸린다', '그대로 1초다', '더 빨리 돌아온다'], ok: 1,
            yes: '맞았어요. 그대로 1초예요', yp: '달에서는 추가 덜 늘어난 자리에 매달릴 뿐이에요. 거기서 벗어난 만큼 되돌리는 힘은 같아요. 실에 매단 진자는 중력이 되돌리니 달에서 느려져요.',
            why: ['실에 매단 진자라면 맞아요. 용수철 진자를 되돌리는 것은 무엇일까요?', '', '중력이 약해지면 멈춰 있는 자리만 달라져요.'],
          },
          {
            h: '한 번 오가는 데 2초쯤<br>걸리게 맞춰 보세요', p: '질량과 용수철 상수를 정하고 흔들어 보세요. 소수 첫째 자리까지 2.0초면 돼요.',
            s: {m: 1, k: 40}, b: {m: 1, k: 40}, show: ['m', 'k'], ui: {F: 1, off: 1}, btn: '흔들어 보기', throw: m => { m.ui.off = 0; m.t = 0; return 2.4; }, after: {off: 0},
            ok: m => abs(T(m.s) - 2) < .05, yes: '맞았어요. 2초쯤 걸려요', yp: '1 kg, 40 N/m일 때가 1초였어요. 2배로 늘리려면 m/k가 4배여야 하니 4 kg으로 하거나, 2 kg과 20 N/m로 맞추면 돼요.',
            no: ({s}) => `${num(T(s), 2)}초 걸렸어요. ${T(s) < 2 ? '더 무겁게 하거나 더 무른 용수철로 바꿔 보세요.' : '더 가볍게 하거나 더 뻣뻣한 용수철로 바꿔 보세요.'}`,
          },
          {
            h: '의자의 주기가 2배가 됐어요<br>우주인의 질량은 얼마일까요?', p: '빈 의자는 15 kg이고 주기가 1초예요. 우주인이 앉으니 주기가 2초가 됐어요.',
            s: {m: 1, k: 40}, b: {m: 1, k: 40}, show: [], lit: [], keep: 1, fix: 1, ui: {S: 1}, ask: ['15 kg', '45 kg', '60 kg'], ok: 1,
            yes: '맞았어요. 45 kg이에요', yp: '주기가 2배면 흔들리는 질량은 4배인 60 kg이에요. 의자 15 kg을 빼면 우주인은 45 kg이에요.',
            why: ['주기가 2배면 흔들리는 질량은 2배일까요, 4배일까요?', '', '60 kg은 의자까지 더한 질량이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s, b, small} = m, one = {m: 1, k: 40, A: 5, n: small ? '1 kg' : '1 kg', c: MASS};
      if (ui.A) { if (ui.A === 2) versus(g, w, h, m, [{...one, n: '5 cm', t: small ? '' : '5 cm 당김', c: MASS}, {...one, A: 10, n: '10 cm', t: small ? '' : '10 cm 당김', c: TIME}]); else { const t0 = m.t; m.t = 0; versus(g, w, h, m, [{...one, n: '5 cm', c: MASS, t: small ? '' : '5 cm 당김'}, {...one, A: 10, n: '10 cm', c: TIME, t: small ? '' : '10 cm 당김'}]); m.t = t0; } }
      else if (ui.M) versus(g, w, h, m, [one, {...one, m: 4, n: '4 kg', c: TIME}]);
      else if (ui.K) versus(g, w, h, m, [{...one, k: 20, n: small ? '무름' : '무른 20 N/m', t: small ? '' : '20 N/m', c: '#6b8f94'}, {...one, k: 80, n: small ? '뻣뻣' : '뻣뻣한 80 N/m', t: small ? '' : '80 N/m', c: TIME}]);
      else if (ui.W) wheel(g, w, h, m);
      else if (ui.S) iss(g, w, h, m, {T: 1, n: small ? '우주인' : '우주인이 앉으면'});
      else if (ui.L) moon(g, w, h, m, ui.L === 2);
      else { const L = [{m: b.m, k: b.k, A: 5, n: small ? '처음' : '처음', c: '#8b97a2', t: small ? '' : `${num(b.k)} N/m`}, {m: s.m, k: s.k, A: 5, n: small ? '지금' : '지금', c: TIME, t: small ? '' : `${num(s.k)} N/m`}]; if (ui.off) { const t0 = m.t; m.t = 0; versus(g, w, h, m, L); m.t = t0; } else versus(g, w, h, m, L); }
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('M31-01', {parts: [swing, beat]});
})();
