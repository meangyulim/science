/* A2-04 마찰 구간의 에너지: 스케이트장의 매끈한 두 곡면 사이에 깔린 잔디. 곰 인형을 태운 스케이트보드(1 kg)가 잔디를 지날 때만 에너지가 열로 빠져나간다.
   계산은 A2-04-model.js (g = 10 m/s²) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A2_04;
  const {min, max, abs, round, floor, PI, sin, cos, atan2, sqrt} = Math;
  const HI = C.blue, FAST = C.orange, FASTT = C.orangeT, HEAT = C.red, LAWN = C.green, RUB = '#46596a', ALL = C.plum;
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const SP = .62;                                             /* 느린 화면 */

  /* ── 그림 조각 ── */
  /* 곰 인형을 태운 스케이트보드. 원점은 바퀴가 닿는 곳, 1 = 약 1 cm */
  const bear = (g, x, y, a, z, t = 0) => at(g, x, y, a, z, () => {
    for (const q of [-19, 19]) { pen.dot(g, q, -5, 5.5, '#e8a13a'); pen.dot(g, q, -5, 2.2, '#8a5a17'); }
    pen.line(g, [[-37, -17], [-28, -12], [28, -12], [37, -17]], '#b8452f', 5);
    const s = still ? 0 : sin(t * 7) * 1.4;
    oval(g, -9, -18, 8, 6, '#9a6a3f'); oval(g, 13, -18, 8, 6, '#9a6a3f');
    oval(g, 1, -31, 15, 16, '#b07c4c');
    oval(g, 3, -29, 8.5, 10, '#e2c29a');
    pen.line(g, [[-10, -38], [-20, -29 + s]], '#a37145', 8);
    pen.line(g, [[12, -38], [23, -33 - s]], '#a37145', 8);
    pen.dot(g, -9, -67, 5.6, '#9a6a3f'); pen.dot(g, 12, -67, 5.6, '#9a6a3f');
    pen.dot(g, -9, -67, 2.8, '#e2c29a'); pen.dot(g, 12, -67, 2.8, '#e2c29a');
    pen.dot(g, 2, -56, 14.5, '#b07c4c');
    oval(g, 6, -52, 7, 5.4, '#e8cda8');
    pen.dot(g, 7.5, -54.5, 2.2, '#4a2f1b');
    pen.dot(g, -1.5, -59, 1.8, '#3a2818'); pen.dot(g, 9.5, -60, 1.8, '#3a2818');
    pen.line(g, [[-10, -43], [13, -42]], '#2f7fc1', 6);
    pen.line(g, [[-10, -43], [-22, -46 + s * 2], [-31, -43 - s * 2]], '#2f7fc1', 5);
  });
  /* 벽화가 있는 실내 스케이트장 */
  const hall = (g, w, h, m, yb) => {
    pen.fade(g, 0, 0, w, h, '#eef3fa', '#f9fbfe');
    const x0 = m.A.x0, W = w - x0, u = min(W, 900) / 10;
    g.save();
    g.beginPath();
    g.rect(0, 0, w, yb);
    g.clip();
    g.globalAlpha = .4;
    const band = (cx, r, cs) => cs.forEach((c, i) => { g.beginPath(); g.arc(cx, yb + u * .4, max(1, (r - i * .62) * u), PI, 2 * PI); g.strokeStyle = c; g.lineWidth = u * .56; g.stroke(); });
    band(x0 + W * .5, 4.1, ['#ffd9c2', '#ffe9b0', '#cfe6fb']);
    pen.dot(g, x0 + W * .1, yb - u * 2.9, u * .55, '#ffe3a1');
    pen.dot(g, x0 + W * .93, yb - u * 2.6, u * .75, '#e3d3f3');
    g.restore();
  };
  /* 콘크리트 곡면: 궤도의 옆모습 */
  const ramp = (g, G, tr, m) => {
    const {X, Y, k} = G, {w, h, small} = m, P = [], n = 90;
    for (let i = 0; i <= n; i++) { const x = tr.x0 + (tr.x1 - tr.x0) * i / n; P.push([X(x), Y(M.yAt(tr, x))]); }
    const top = Y(M.CH), e = k * .5, L = X(tr.x0), R = X(tr.x1);
    const s = g.createLinearGradient(0, top, 0, h);
    s.addColorStop(0, '#d9dfe8'); s.addColorStop(1, '#c2cad6');
    pen.area(g, [[L - e, h + 2], [L - e, top], ...P, [R + e, top], [R + e, h + 2]], s);
    pen.area(g, [[0, h + 2], [0, G.yb + 2], [L - e, G.yb + 2], [L - e, h + 2]], '#dfe5ec');
    pen.area(g, [[R + e, h + 2], [R + e, G.yb + 2], [w, G.yb + 2], [w, h + 2]], '#dfe5ec');
    pen.line(g, [[L - e, top], ...P, [R + e, top]], '#97a4b4', small ? 2.5 : 4);
    for (const x of [L, R]) { pen.dot(g, x, top, small ? 3.5 : 6, '#e08a2e'); pen.dot(g, x - 1, top - 1, small ? 1.4 : 2.4, '#ffd79f'); }
  };
  /* 잔디: 길을 따라 심은 풀. from, to 는 궤도의 x */
  const lawn = (g, G, tr, a, b, small) => {
    const {X, Y} = G, P = q => [X(q), Y(M.yAt(tr, q))], d = small ? 5 : 9, n = max(3, round((X(b) - X(a)) / (small ? 5 : 7))), p0 = P(a), p1 = P(b);
    pen.line(g, [[p0[0], p0[1] + 1], [p1[0], p1[1] + 1]], '#3f8f45', d * .75);
    for (let i = 0; i <= n; i++) {
      const [x, y] = P(a + (b - a) * i / n), l = d * (.75 + .35 * sin(i * 2.7)), t = sin(i * 1.9) * 2.4;
      pen.line(g, [[x, y + 1], [x + t, y - l]], i % 3 ? '#5bb159' : '#2f7d3b', small ? 1.6 : 2.4);
    }
  };
  /* 에너지 막대: 높이 · 빠르기 · 열을 더하면 언제나 처음 에너지 */
  const bar = (g, m, E0, U, K, Q, o = {}) => {
    const {w, A, small, fs} = m, x = A.x0 + (small ? 12 : 26), W = w - A.x0 - (small ? 24 : 62), y = A.y0 + (small ? 26 : 38), H = small ? 15 : 26, u = W / max(16, E0);
    const it = [['높이', U, HI], ['빠르기', K, FAST], ['열', Q, HEAT]], step = min(small ? 104 : 170, W / 3);
    it.forEach(([t, v, c], i) => {
      const X = x + i * step, d = o.d ?? 1;
      pen.box(g, X, A.y0 + (small ? 6 : 10), small ? 9 : 13, small ? 9 : 13, 3, c);
      pen.text(g, `${t} ${num(v, d)} J`, X + (small ? 14 : 20), A.y0 + (small ? 11 : 17), fs + (small ? 0 : 1), {al: 'left', w: 600, c: i === 1 ? FASTT : c, halo: 4});
    });
    pen.box(g, x - 3, y - 3, E0 * u + 6, H + 6, 6, 'rgba(255,255,255,.95)');
    let p = x;
    for (const [, v, c] of it) { if (v * u > .4) { g.fillStyle = c; g.fillRect(p, y, v * u, H); } p += v * u; }
    if (u > 9) for (let j = 1; j < E0 - .01; j++) pen.line(g, [[x + j * u, y], [x + j * u, y + H]], 'rgba(255,255,255,.45)', 1);
    return {x, y, H, u, W};
  };
  /* 길이 글자표: 끝에 손잡이가 있으면 겹치지 않게 비켜 놓는다 */
  const long = (g, m, t, xa, xb, y, knob) => {
    const q = (pen.wide(g, t, m.fs) + m.fs * 1.1) / 2, x = (xa + xb) / 2;
    pen.chip(g, t, knob ? min(x, xb - (m.small ? 14 : 18) - q) : x, y, m.fs, {c: LAWN, W: m.w});
  };
  const geo = (m, span, D) => {
    const {w, h, A, small} = m, W = w - A.x0, yb = h - (small ? 34 : 62), k = min(W / span, (yb - A.y0 - (small ? 74 : 150)) / M.CH), cx = A.x0 + W / 2;
    return {k, yb, cx, X: x => cx + (x - D / 2) * k, Y: y => yb - y * k, z: k * (small ? .66 : .56) / 74};
  };
  /* 보드의 기울기: 궤도의 접선 */
  const lean = (tr, x) => -Math.atan(M.slopeAt(tr, x));
  /* 올라간 높이를 재는 금 */
  const level = (g, G, m, tr, side, y, c, t, dash) => {
    const c0 = tr.segs[side < 0 ? 0 : tr.segs.length - 1], x = G.X(c0.xAt(min(M.CH, y))), Y = G.Y(y), l = m.small ? 26 : 46, e = x + side * l;
    pen.line(g, [[x - side * (m.small ? 6 : 12), Y], [e, Y]], c, m.small ? 2 : 3, dash ? [6, 5] : null);
    pen.chip(g, t, e + side * (m.small ? 4 : 8), Y, m.fs, {al: side > 0 ? 'left' : 'right', c, W: m.w});
  };

  /* ══ 1. 잔디를 한 번 지나기 ══ */
  const E1 = s => M.energy0(s.m, s.h), W1 = s => min(E1(s), M.passLoss(s.f, s.L)), Y1 = s => max(0, s.h - M.passLoss(s.f, s.L) / (s.m * M.G)), stuck = s => M.passLoss(s.f, s.L) >= E1(s) - 1e-9;
  const simOf = m => {
    const {s, mem} = m, key = [s.h, s.L, s.f, s.m].join();
    if (mem.key !== key) { mem.key = key; mem.tr = M.bowl(s.L); mem.sim = M.simulate(mem.tr, s.m, s.h, s.f); mem.moved = 1; }
    return mem.sim;
  };
  const watch = m => { simOf(m); if (m.mem.moved || m.hold) { m.mem.moved = 0; if (m.mem.on) m.t = 0; m.mem.on = 1; } };
  const SPAN = 7.6;
  const once = {
    k: '한 번', nick: '잔디를 한 번 지날 때',
    s: {h: 1, f: 2, L: 2, m: 1}, b: {h: 1, f: 2, L: 1, m: 1}, act: 'L', cols: '1fr 1fr 1.05fr 1.2fr',
    n: {
      h: {i: 1, at: [0, 0], n: '놓는 높이', u: 'm', d: 1, fmt: v => (abs(v * 10 - round(v * 10)) < 1e-6 ? num(v, 1) : num(v, 2)), min: .4, max: 1.6, step: .1, c: HI},
      f: {i: 1, at: [0, 1], n: '잔디의 마찰력', u: 'N', min: 1, max: 10, step: 1, c: RUB},
      E: {at: [1, 0], n: '처음 에너지', u: 'J', c: HI, f: E1, e: s => `${num(s.m)} kg × 10 × ${tint(HI, trim(s.h, 2) + ' m')}`},
      L: {i: 1, at: [1, 1], n: '잔디 길이', u: 'm', d: 1, min: .5, max: 3, step: .1, x0: 0, c: LAWN},
      W: {at: [2, 1], n: '잔디에서 잃는 에너지', u: 'J', d: 1, c: HEAT, f: W1, e: s => (stuck(s) ? '남김없이 모두 잃어요' : `${tint(RUB, num(s.f) + ' N')} × ${tint(LAWN, num(s.L, 1) + ' m')}`)},
      y: {at: [3, .5], n: '반대쪽에 올라간 높이', u: 'm', d: 2, c: ALL, f: Y1, tag: (s, b) => (stuck(s) ? '멈춤' : abs(s.h - b.h) + abs(s.L - b.L) + abs(s.f - b.f) < 1e-9 ? '' : Flow.times(Y1(s) / Y1(b))), e: s => (stuck(s) ? '남은 에너지가 없어요' : `남은 ${tint(HI, num(E1(s)))} − ${tint(HEAT, num(W1(s), 1))} = ${num(E1(s) - W1(s), 1)} J`)},
    },
    l: [['h', 'E', '높을수록 많이'], ['E', 'y', '남은 만큼만 올라가요'], ['f', 'W'], ['L', 'W', '1 m마다 똑같이'], ['W', 'y']],
    claim({s, b}) {
      if (stuck(s)) return `잃을 에너지가 더 커서<br>${s.f * s.L > E1(s) + 1e-9 ? '잔디 위에서' : '잔디 끝에서'} 멈춰요`;
      return `${num(E1(s))} J에서 ${trim(W1(s))} J을 잃고<br>${trim(Y1(s), 2)} m까지 올라가요`;
    },
    steps: [
      {
        k: '예상', h: '잔디를 2배로 깔면<br>반대쪽 높이도 절반이 될까요?', p: '1 m 높이에서 놓은 보드가 잔디 1 m를 지나면 0.8 m까지 올라갔어요. 이번에는 잔디가 2 m예요. 곡면은 매끈해서 마찰이 없어요.',
        s: {h: 1, f: 2, L: 2, m: 1}, show: [], fix: 1, ui: {wait: 1, ghost: 1, nt: 1}, ask: ['절반인 0.4 m', '0.6 m', '똑같이 0.8 m'], ok: 1,
        a: {h: '0.6 m까지 올라가요', p: ['2배가 되는 것은 올라간 높이가 아니라 낮아진 높이예요. 1 m에서 0.2 m 낮아지던 것이 0.4 m 낮아졌어요.', '맞아요. 낮아진 높이가 0.2 m에서 0.4 m로 2배가 됐어요.', '잔디에서 빠져나간 에너지가 있어요. 낮아진 높이가 0.2 m에서 0.4 m로 2배가 됐어요.'], show: ['y'], ui: {ghost: 1, mark: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '곡면', h: '매끈한 곡면에서는<br>높이와 빠르기가 자리만 바꿔요', p: '내려오면 높이 에너지가 줄고 그만큼 빨라져요. 둘을 더하면 언제나 10 J이에요. 이 합을 <b>역학적 에너지</b>라고 해요.',
        s: {h: 1, f: 2, L: 2, m: 1}, b: {L: 2}, act: 'h', show: ['E'], lit: ['h', 'E'], fix: 1, ui: {bar: 1, top: 1, hill: 1},
      },
      {
        k: '잔디', h: '잔디 위에서만<br>1 m마다 2 J씩 열로 빠져나가요', p: '마찰력 2 N이 1 m 동안 하는 일이 2 J이에요. 줄어든 에너지는 사라지지 않고 바퀴와 잔디를 데우는 열이 돼요.',
        s: {h: 1, f: 2, L: 2, m: 1}, b: {L: 2}, act: 'L', show: ['E', 'W'], lit: ['f', 'L', 'W'], fix: 1, ui: {bar: 1, each: 1},
      },
      {
        k: '합치기', h: '10 J에서 4 J을 잃고<br>남은 6 J만큼 0.6 m 올라가요', p: '1 kg을 1 m 올리는 데 10 J이 들어요. 그래서 6 J로는 0.6 m까지만 올라가요.',
        s: {h: 1, f: 2, L: 2, m: 1}, b: {L: 2}, act: 'L', fix: 1, ui: {bar: 1, each: 1, mark: 1, top: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => once.claim(m), p: '놓는 높이와 잔디의 끝을 끌어 보세요. <b>mgh′ = mgh − fL</b>', s: {h: 1, f: 2, L: 2, m: 1}, ui: {bar: 1, mark: 1, top: 1, k: 1, ghost: 1}},
      {
        k: '문제', tasks: [
          {
            h: '잔디의 마찰력은<br>몇 N일까요?', p: '모두 2 kg인 보드를 0.8 m에서 놓았더니, 1 m 길이의 잔디를 한 번 지나 0.5 m까지 올라갔어요.',
            s: {h: .8, f: 6, L: 1, m: 2}, b: {h: .8, f: 6, L: 1, m: 2}, show: [], lit: ['L'], fix: 1, keep: 1, ui: {mark: 1, top: 1, two: 1, nt: 1}, after: {bar: 1, each: 1},
            ask: ['3 N', '6 N', '16 N'], ok: 1, yes: '맞았어요. 6 N이에요', yp: '0.3 m 낮아졌으니 2 × 10 × 0.3 = 6 J을 잃었어요. 1 m 동안 6 J이니 마찰력은 6 N이에요.',
            why: ['1 kg일 때의 값이에요. 보드의 질량은 2 kg이에요.', '', '처음 에너지 16 J을 모두 잃었다고 본 값이에요. 0.5 m까지 올라갔으니 남은 에너지가 있어요.'],
          },
          {
            h: '반대쪽 0.4 m 깃발까지만<br>올라가게 해 보세요', p: '1.2 m 높이에서 1 kg 보드를 놓아요. 마찰력은 4 N이에요. 잔디의 끝을 끌어 길이를 정한 다음 놓아 보세요.',
            s: {h: 1.2, f: 4, L: 1, m: 1}, b: {h: 1.2, f: 4, L: 1, m: 1}, act: 'L', show: [], fix: ['h', 'f'], ui: {wait: 1, k: 2, goal: .4, top: 1, nt: 1}, btn: '보드 놓기', throw: m => endOf(m) / SP + .3, after: {bar: 1, each: 1, mark: 1, k: 0},
            ok: m => abs(Y1(m.s) - .4) < .021, yes: '맞았어요. 잔디 2 m예요', yp: '0.8 m 낮아지려면 8 J을 잃어야 해요. 1 m마다 4 J씩 잃으니 2 m예요.',
            no: ({s}) => (stuck(s) ? '잔디에서 멈췄어요. 잔디가 너무 길어요.' : Y1(s) > .4 ? '깃발보다 높이 올라갔어요. 몇 J을 잃어야 하는지 먼저 구해 보세요.' : '깃발까지 못 갔어요. 몇 J을 잃어야 하는지 먼저 구해 보세요.'),
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const tr = M.bowl(s.L), G = geo(m, SPAN, tr.D), z = [{id: 'L', x: G.X(tr.zones[0].x1), y: G.yb + (small ? 17 : 30), r: small ? 28 : 38}];
      if (ui.k === 1) z.push({id: 'h', x: G.X(tr.segs[0].xAt(s.h)) - (small ? 22 : 40), y: G.Y(s.h), r: small ? 28 : 38});
      return z;
    },
    pull(m, id, x, y) {
      const G = geo(m, SPAN, 0);
      if (id === 'h') m.set({h: clamp(round((G.yb - y) / G.k * 10) / 10, .4, 1.6)}, 'h');
      else m.set({L: clamp(round(2 * (x - G.cx) / G.k * 10) / 10, .5, 3)}, 'L');
    },
    enter(m) { m.mem = {}; },
    tick: watch,
    draw(g, w, h, m) { track(g, w, h, m, 1); },
  };
  const endOf = m => { const q = simOf(m); return q.turns.length ? q.turns[0].t : q.tEnd; };

  /* 곡면 두 개와 잔디가 있는 장면. part 1 은 한 번 지나 오를 때까지, 2 는 멈출 때까지 */
  function track(g, w, h, m, part) {
    const {s, b, ui, small, fs, mem} = m, sim = simOf(m), tr = mem.tr, G = geo(m, SPAN, tr.D), {X, Y, yb, k, z} = G, zn = tr.zones[0], aw = small ? 3.5 : 6;
    const T0 = ui.from ? sim.turns[0].t : 0, T1 = ui.hill ? sim.legs.find(q => q.rough).t0 : part === 1 ? endOf(m) : ui.upto ? sim.turns[1].t : sim.tEnd, hold = part === 1 ? 1.1 : 1.6;
    const p = still && !ui.wait ? 99 : m.t * SP % (T1 - T0 + hold), t = ui.wait || m.hold ? T0 : min(T1, T0 + p), fin = t >= T1 - 1e-6 && !ui.wait, st = M.stateAt(sim, t);
    hall(g, w, h, m, yb);
    ramp(g, G, tr, m);
    lawn(g, G, tr, zn.x0, zn.x1, small);
    /* 잔디의 길이 */
    const yl = yb + (small ? 17 : 30), xa = X(zn.x0), xb = X(zn.x1);
    pen.span(g, xa, yl, xb, yl, LAWN, small ? 2 : 2.8, small ? 4 : 6);
    if (!ui.flag) long(g, m, `${ui.ab && small ? '' : '잔디 '}${trim(s.L)} m`, xa, xb, yl, ui.k);
    /* 높이 */
    if (ui.top && small && ui.k === 1) pen.chip(g, `${trim(s.h, 2)} m`, X(tr.segs[0].xAt(s.h)) - 24, Y(s.h) - 24, fs, {c: HI, W: w});
    else if (ui.top) level(g, G, m, tr, -1, s.h, HI, `${trim(s.h, 2)} m`);
    if (ui.ghost && part === 1 && (abs(s.L - b.L) > 1e-9 || abs(s.h - b.h) > 1e-9 || abs(s.f - b.f) > 1e-9) && !stuck(b) && abs(Y1(b) - Y1(s)) * k > (small ? 22 : 30)) level(g, G, m, tr, 1, Y1(b), '#5f6c78', `${trim(Y1(b), 2)} m`, 1);
    if (ui.ghost && ui.wait) level(g, G, m, tr, 1, Y1(b), '#5f6c78', `${trim(Y1(b), 2)} m`, 1);
    if (ui.two) level(g, G, m, tr, 1, Y1(s), ALL, `${trim(Y1(s), 2)} m`);
    else if (part === 1 && ui.mark && fin && !stuck(s)) level(g, G, m, tr, 1, Y1(s), ALL, `${trim(Y1(s), 2)} m`);
    if (part === 2 && (ui.mark || ui.from)) sim.turns.slice(0, 2).forEach((q, i) => { if (t >= q.t - 1e-6 && (!i || !ui.from || fin)) level(g, G, m, tr, q.side === 'R' ? 1 : -1, q.y, ALL, `${trim(q.y, 2)} m`); });
    if (ui.goal) {
      const c0 = tr.segs[tr.segs.length - 1], x = X(c0.xAt(ui.goal)), y = Y(ui.goal), f = small ? 26 : 48;
      pen.line(g, [[x, y], [x, y - f]], C.ink, small ? 2.5 : 4);
      pen.area(g, [[x, y - f], [x + f * .6, y - f * .8], [x, y - f * .58]], ALL);
      pen.chip(g, `${ui.goal} m`, x + (small ? 16 : 26), y, fs, {al: 'left', c: ALL, W: w});
    }
    /* 1 m 마다 잃는 에너지 */
    if (ui.each) for (let q = 0; q < s.L - .01; q++) {
      const e = min(s.L, q + 1), on = st.sf >= e - .02 || (st.pass > 1), xx = X(zn.x0 + (q + e) / 2);
      if (on && (e - q) * k > (small ? 40 : 62)) pen.chip(g, `${trim(s.f * (e - q))} J`, xx, yb - (small ? 17 : 27), fs, {c: '#fff', bg: HEAT, W: w});
    }
    /* 보드 */
    const bx = X(st.x), by = Y(st.y), a = lean(tr, st.x);
    if (ui.rub && st.inZone && !fin) {
      const l = small ? 34 : 64, d = -st.sgn;
      pen.arrow(g, bx + d * (small ? 12 : 22), yb - (small ? 9 : 14), bx + d * (l + (small ? 12 : 22)), yb - (small ? 9 : 14), HEAT, aw);
      pen.chip(g, '마찰력', bx + d * (l * .6 + (small ? 14 : 24)), yb - (small ? 25 : 40), fs, {c: HEAT, W: w});
    }
    if (ui.rub && st.inZone && st.v > .3) pen.arrow(g, bx + st.sgn * (small ? 14 : 26) * cos(a), by - (small ? 38 : 66), bx + st.sgn * ((small ? 14 : 26) + st.v * (small ? 6 : 13)), by - (small ? 38 : 66), FAST, aw * .8);
    bear(g, bx, by, a, z, m.t);
    /* 잔디를 지날 때마다 쌓이는 열 */
    if (ui.pass) {
      const S = M.stopOnZone(sim.E0, s.f, s.L), n = S.parts.length;
      for (let i = 0; i < min(n, 4); i++) {
        const leg = sim.legs.filter(q => q.rough)[i], on = t >= leg.t1 - 1e-6 && t >= T0, q = i % 2 ? '←' : '→';
        if (!on) continue;
        pen.chip(g, `${q} ${trim(s.f * S.parts[i])} J`, (xa + xb) / 2 + (i - .5) * (small ? 62 : 104), yb - (small ? 58 : 108), fs, {c: '#fff', bg: HEAT, W: w});
      }
    }
    if (ui.bar) bar(g, m, sim.E0, st.U, st.K, st.Q);
    if (ui.strip) strip(g, m, sim, st);
    if (part === 2 && fin && !ui.upto && !ui.flag) {
      const x = X(sim.stop.x);
      pen.span(g, xa, yb - (small ? 44 : 82), x, yb - (small ? 44 : 82), ALL, small ? 2 : 2.8, small ? 4 : 6);
      pen.chip(g, `${trim(sim.stop.x - zn.x0, 2)} m`, max(xa + (small ? 18 : 30), (xa + x) / 2), yb - (small ? 57 : 102), fs, {c: ALL, W: w});
    }
    if (ui.flag) {
      const x = X(zn.x0 + s.flag), f = small ? 30 : 56;
      pen.line(g, [[x, yb], [x, yb - f]], C.ink, small ? 2.5 : 4);
      pen.area(g, [[x, yb - f], [x + f * .6, yb - f * .8], [x, yb - f * .58]], ALL);
      if (ui.flag === 1) pen.knob(g, x, yl, ALL, 'x', m.hot === 'flag' || m.hold === 'flag', small ? 11 : 13);
      pen.chip(g, `왼쪽 끝에서 ${num(s.flag, 1)} m`, x + (small ? 16 : 22), yl, fs, {al: 'left', c: ALL, W: w});
    }
    if (ui.ab) for (const [q, l, d] of [[zn.x0, 'A', -1], [zn.x1, 'B', 1]]) pen.text(g, l, X(q) + d * (small ? 9 : 14), yb + (small ? 17 : 30), fs + 2, {w: 700, c: LAWN});
    if (ui.k) {
      const hot = q => m.hot === q || m.hold === q, kr = small ? 11 : 13;
      pen.knob(g, xb, yl, LAWN, 'x', hot('L'), kr);
      if (ui.k === 1) pen.knob(g, X(tr.segs[0].xAt(s.h)) - (small ? 22 : 40), Y(s.h), HI, 'y', hot('h'), kr);
    }
  }
  /* 왕복한 잔디 길을 한 줄로 편 띠. 위의 빗금은 남은 에너지 */
  const strip = (g, m, sim, st) => {
    const {s, w, A, small, fs} = m, q = M.stopOnZone(sim.E0, s.f, s.L), x0 = A.x0 + (small ? 14 : 34), W = w - x0 - (small ? 16 : 48), u = min(small ? 60 : 120, W / q.S), H = small ? 30 : 56, y0 = A.y0 + (small ? 12 : 22), y1 = y0 + H, d = small ? 17 : 26;
    pen.area(g, [[x0, y0], [x0 + q.S * u, y1], [x0, y1]], 'rgba(35,96,196,.13)');
    const e = min(q.S, st.sf);
    pen.area(g, [[x0 + e * u, y0 + H * e / q.S], [x0 + q.S * u, y1], [x0 + e * u, y1]], 'rgba(35,96,196,.32)');
    pen.line(g, [[x0, y0], [x0 + q.S * u, y1]], HI, small ? 2 : 3);
    pen.text(g, `남은 에너지 ${num(sim.E0 - st.Q, 1)} J`, x0 + min(q.S * u * .34, W * .34) + (small ? 26 : 44), y0 + (small ? 2 : 4), fs, {al: 'left', c: HI, w: 600});
    let p = 0;
    q.parts.forEach((l, i) => {
      const x = x0 + p * u, z = l * u;
      pen.box(g, x + 1, y1 + 2, max(1, z - 2), d, 4, i % 2 ? '#bfe3b4' : '#d9f0cf');
      const done = clamp(st.sf - p, 0, l) * u;
      if (done > 2) pen.box(g, x + 1, y1 + 2, max(1, done - 2), d, 4, i % 2 ? '#5bab5a' : '#7cc476');
      if (z > (small ? 46 : 62)) pen.text(g, `${i % 2 ? '←' : '→'} ${trim(l, 2)} m`, x + z / 2, y1 + 2 + d / 2, fs, {halo: 0, w: 600, c: done > z * .55 ? '#0f3d1d' : '#2b6b36'});
      p += l;
    });
    pen.dot(g, x0 + e * u, y0 + H * e / q.S, small ? 4.5 : 7, '#fff');
    pen.dot(g, x0 + e * u, y0 + H * e / q.S, small ? 3.2 : 5, HI);
  };

  /* ── 바람과 견주기: 한쪽으로만 부는 바람 ── */
  const fan = (g, x, y, z, t) => at(g, x, y, 0, z, () => {
    pen.box(g, -26, -8, 52, 8, 4, '#6d7c8b');
    pen.line(g, [[0, -8], [0, -66]], '#8796a4', 8);
    oval(g, 0, -104, 15, 44, '#dbe5ee');
    g.save();
    g.beginPath(); g.ellipse(0, -104, 13, 41, 0, 0, 7); g.clip();
    for (let i = 0; i < 3; i++) { const a = (still ? .4 : t * 14) + i * 2.094; pen.line(g, [[0, -104], [cos(a) * 13, -104 + sin(a) * 40]], '#6fa7d8', 12); }
    g.restore();
    g.beginPath(); g.ellipse(0, -104, 15, 44, 0, 0, 7); g.strokeStyle = '#5b7288'; g.lineWidth = 4; g.stroke();
    pen.dot(g, 0, -104, 5, '#46596a');
  });
  const FT = M.simulateForce(1, 4, 3, 2), WIND = '#2b7fb8';
  const wind = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, yb = h - (small ? 30 : 56), x0 = A.x0 + W * (small ? .2 : .2), k = W * .56 / 1.6, X = q => x0 + q * k, z = small ? .42 : .82, aw = small ? 4 : 6;
    const T = FT.tEnd, sp = .5, p = still ? 99 : m.t * sp % (T + .9), t = min(T, p), q = M.stateAt(FT, t), back = t > FT.legs[0].t1, end = t >= T - 1e-6;
    pen.fade(g, 0, 0, w, h, '#eef3fa', '#f9fbfe');
    pen.area(g, [[0, yb], [w, yb], [w, h], [0, h]], '#cfe6bf');
    lawn(g, {X: v => v, Y: () => yb}, {segs: [{x0: -9, x1: 1e5, kind: 'flat'}], x0: 0}, small ? 0 : A.x0 * .0, w, small);
    /* 바람 줄기 */
    for (let i = 0; i < (small ? 7 : 11); i++) {
      const v = ((i * .37 + (still ? 0 : m.t * .55)) % 1), xx = w - (small ? 34 : 80) - v * W * .8, yy = yb - (small ? 14 : 26) - (i * 47 % (small ? 52 : 108));
      pen.line(g, [[xx, yy], [xx + (small ? 20 : 44), yy]], `rgba(90,160,210,${.5 * sin(v * PI)})`, small ? 1.6 : 2.6);
    }
    fan(g, w - (small ? 20 : 54), yb + 2, small ? .56 : 1.1, m.t);
    pen.line(g, [[X(0), yb + 4], [X(0), yb + (small ? 12 : 20)]], C.ink, 2);
    pen.span(g, X(0), yb + (small ? 17 : 30), X(1.6), yb + (small ? 17 : 30), C.ink, 2, small ? 4 : 6);
    pen.chip(g, ui.sym ? 's' : '1.6 m', (X(0) + X(1.6)) / 2, yb + (small ? 17 : 30), fs, {W: w});
    const x = X(q.x), d = back ? 1 : -1, yy = yb - (small ? 9 : 14);
    bear(g, x, yb, 0, z, m.t);
    if (!end) {
      pen.arrow(g, x + d * (small ? 14 : 30), yy, x + d * (small ? 40 : 86), yy, HEAT, aw);
      pen.chip(g, ui.sym ? 'f' : '잔디 2 N', x + d * (small ? 30 : 66), yy - (small ? 17 : 27), fs, {c: HEAT, W: w});
      const y2 = yb - (small ? 40 : 82);
      pen.arrow(g, x - (small ? 14 : 28), y2, x - (small ? 53 : 112), y2, WIND, aw);
      pen.chip(g, ui.sym ? 'F' : '바람 3 N', x - (small ? 36 : 74), y2 - (small ? 15 : 25), fs, {c: WIND, W: w});
    }
    /* 한 일의 표 */
    const n = 4, tw = min(W - (small ? 16 : 60), 620), tx = A.x0 + (W - tw) / 2 - (small ? 0 : 8), rh = small ? 22 : 36, ty = A.y0 + (small ? 0 : 12), cw = i => tx + tw * [.02, .3, .55, .8][i], go = !back ? q.x / 1.6 : 1, bk = back ? (1.6 - q.x) / 1.6 : 0;
    pen.box(g, tx, ty, tw, rh * 3 + 4, 8, 'rgba(255,255,255,.93)');
    ['한 일', '갈 때', '올 때', '더하면'].forEach((c, i) => pen.text(g, c, cw(i) + 4, ty + rh * .55, fs, {al: 'left', halo: 0, c: C.soft}));
    const val = v => `${v > 0 ? '+' : ''}${num(v, 1)} J`;
    const rows = [['바람', WIND, -4.8 * go, 4.8 * bk, 'wind'], ['잔디', HEAT, -3.2 * go, -3.2 * bk, 'rub']];
    rows.forEach(([name, c, a, b], r) => {
      const y = ty + rh * (r + 1.55) + 2, sum = a + b;
      pen.line(g, [[tx + 6, y - rh * .5], [tx + tw - 6, y - rh * .5]], '#e1e7ec', 1.4);
      pen.text(g, ui.sym ? ['바람 F', '잔디 f'][r] : name, cw(0) + 4, y, fs, {al: 'left', halo: 0, w: 600, c});
      const cell = ui.sym ? (ui.sym === 2 ? [['−Fs', '+Fs', '0'], ['−fs', '−fs', '−2fs']][r] : ['?', '?', '?']) : [val(a), back ? val(b) : '', end ? (abs(sum) < .05 ? '0' : val(sum)) : ''];
      cell.forEach((v, i) => pen.text(g, v, cw(i + 1) + 4, y, fs + (i === 2 ? 1 : 0), {al: 'left', halo: 0, w: i === 2 ? 700 : 500, c: i === 2 ? c : C.ink}));
    });
  };

  /* ══ 2. 멈추는 곳 ══ */
  const S2 = s => M.totalPath(E1(s), s.f), P2 = s => M.stopOnZone(E1(s), s.f, s.L);
  const halt = {
    k: '왕복', nick: '몇 번 지나고 멈출까',
    s: {flag: 1.5, h: 1, f: 2, L: 2, m: 1}, b: {h: 1, f: 2, L: 2, m: 1}, act: 'f', cols: '1fr 1.1fr 1.2fr',
    n: {
      h: {i: 1, at: [0, 0], n: '놓는 높이', u: 'm', d: 1, fmt: v => (abs(v * 10 - round(v * 10)) < 1e-6 ? num(v, 1) : num(v, 2)), min: .4, max: 1.6, step: .1, c: HI},
      f: {i: 1, at: [0, 1], n: '잔디의 마찰력', u: 'N', min: 1, max: 10, step: 1, x0: .6, c: RUB},
      S: {at: [1, 0], n: '잔디 위 총 거리', u: 'm', d: 1, c: HEAT, f: S2, e: s => `${tint(HI, num(E1(s)) + ' J')} ÷ ${tint(RUB, num(s.f) + ' N')}`},
      L: {i: 1, at: [1, 1], n: '잔디 길이', u: 'm', d: 1, min: .5, max: 3, step: .1, x0: .2, c: LAWN},
      P: {
        at: [2, .5], n: '왼쪽 끝에서 멈춘 자리까지', u: 'm', d: 1, c: ALL, plain: 1, f: s => P2(s).x, tag: s => `${P2(s).pass}번째에`,
        e: s => { const q = P2(s); return q.pass > 4 ? `${trim(s.L)} m씩 ${q.full}번, 그리고 ${trim(q.into, 2)} m` : `${num(q.S, 1)} = ${q.parts.map(v => trim(v, 2)).join(' + ')}`; },
      },
    },
    l: [['h', 'S', '에너지가 많을수록 멀리'], ['f', 'S'], ['S', 'P', '잔디 길이로 나눠 세요'], ['L', 'P', '한 번에 이만큼']],
    claim({s}) { const q = P2(s); return `잔디 위에서 ${trim(q.S, 1)} m를 가고<br>${q.pass}번째 지날 때 멈춰요`; },
    steps: [
      {
        k: '예상', h: '돌아온 보드는 왼쪽에서<br>어디까지 올라갈까요?', p: '1 m에서 놓은 보드가 잔디를 지나 오른쪽 0.6 m까지 올라갔어요. 이제 같은 길로 되돌아가요.',
        s: {h: 1, f: 2, L: 2, m: 1}, show: [], fix: 1, ui: {wait: 1, from: 1, upto: 1, nt: 1}, ask: ['다시 1 m까지', '똑같이 0.6 m까지', '0.2 m까지'], ok: 2,
        a: {h: '왼쪽에서는 0.2 m까지<br>올라가요', p: ['높이는 되찾을 수 없어요. 잔디를 또 지나면서 4 J을 더 잃었어요.', '잔디는 돌아올 때도 에너지를 가져가요. 갈 때처럼 4 J을 더 잃었어요.', '맞아요. 돌아올 때도 갈 때처럼 4 J을 잃어요.'], show: [], ui: {from: 1, upto: 1, bar: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '방향', h: '보드가 돌아서면<br>마찰력도 돌아서요', p: '마찰력은 언제나 움직이는 방향과 반대로 작용해요. 그래서 갈 때도 올 때도 에너지를 4 J씩 가져가요.',
        s: {h: 1, f: 2, L: 2, m: 1}, show: [], lit: ['f', 'L'], fix: 1, ui: {rub: 1, pass: 1, upto: 1, bar: 1, nt: 1},
      },
      {
        k: '바람', h: '한쪽으로만 부는 바람은<br>가져간 만큼 돌려줘요', p: '바람의 방향은 그대로라 갈 때는 막고 올 때는 밀어 줘요. 더하면 0이에요. 중력도 그래요. 잔디의 마찰력만 두 번 다 가져가요.',
        s: {h: 1, f: 2, L: 2, m: 1}, show: [], lit: [], fix: 1, ui: {wind: 1, nt: 1},
      },
      {
        k: '펴 보기', h: '왕복한 길을 한 줄로 펴면<br>에너지가 곧게 줄어요', p: '10 J은 1 m마다 2 J씩 줄어서 5 m에서 0이 돼요. 몇 번을 왕복해도 잔디 위에서 간 거리만 세면 돼요.',
        s: {h: 1, f: 2, L: 2, m: 1}, show: ['S'], lit: ['h', 'f', 'S'], fix: 1, ui: {strip: 1, nt: 1},
      },
      {
        k: '합치기', h: '5 m는 2 + 2 + 1이니<br>세 번째에 가운데서 멈춰요', p: '첫 번째와 두 번째는 2 m를 다 지나가요. 세 번째는 왼쪽에서 들어와 1 m만 가고 멈춰요.',
        s: {h: 1, f: 2, L: 2, m: 1}, fix: 1, ui: {strip: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => halt.claim(m), p: '놓는 높이, 마찰력, 잔디의 끝을 바꿔 보세요. <b>처음 에너지 = 마찰력 × 총 이동 거리</b>', s: {h: 1, f: 3, L: 2, m: 1}, ui: {strip: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '바람과 잔디가 왕복하는 동안<br>한 일을 모두 더하면?', p: '바람은 왼쪽으로만 F로 밀고, 잔디의 마찰력은 f예요. 오른쪽으로 s만큼 갔다가 같은 길로 되돌아왔어요.',
            s: {h: 1, f: 2, L: 2, m: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {wind: 1, sym: 1, nt: 1}, after: {sym: 2}, ask: ['0이다', '−2fs', '2Fs − 2fs', '−2Fs − 2fs'], ok: 1,
            yes: '맞았어요. −2fs예요', yp: '바람이 한 일은 갈 때 −Fs, 올 때 +Fs라서 0이에요. 마찰력은 두 번 다 −fs예요.',
            why: ['바람은 0이 맞아요. 마찰력도 돌아올 때 돌려줄까요?', '', '바람은 갈 때와 올 때 부호가 같을까요? 갈 때는 바람을 거슬러 갔어요.', '돌아올 때 바람은 가는 방향으로 밀어 줘요.'],
          },
          {
            h: '멈출 자리에<br>깃발을 꽂아 보세요', p: '1 kg 보드를 1.4 m에서 놓아요. 잔디는 2 m, 마찰력은 4 N이에요. 깃발을 끌어 옮긴 다음 놓아 보세요.',
            s: {h: 1.4, f: 4, L: 2, m: 1, flag: 1}, b: {h: 1.4, f: 4, L: 2, m: 1}, show: [], fix: 1, ui: {wait: 1, flag: 1, top: 1, nt: 1}, btn: '보드 놓기', throw: m => simOf(m).tEnd / SP + .3, after: {flag: 2, strip: 1},
            ok: m => abs(m.s.flag - .5) < .13, yes: '맞았어요. 왼쪽 끝에서 0.5 m예요', yp: '14 J ÷ 4 N = 3.5 m예요. 한 번 지나는 데 2 m를 쓰고, 돌아올 때 오른쪽 끝에서 1.5 m 와서 멈춰요.',
            no: ({s}) => (abs(s.flag - 1.5) < .13 ? '1.5 m를 가는 것은 맞아요. 두 번째에는 어느 쪽 끝에서 들어올까요?' : '다른 곳에 멈췄어요. 처음 에너지를 마찰력으로 나눠 잔디 위에서 갈 거리를 먼저 구해 보세요.'),
          },
          {
            h: '처음 B를 지날 때<br>얼마나 빠를까요?', p: '2 kg인 보드를 왼쪽 1.25 m에서 놓았어요. 1.6 m 길이의 잔디 AB를 처음 지난 뒤 오른쪽 0.45 m까지 올라갔어요.',
            s: {h: 1.25, f: 10, L: 1.6, m: 2}, b: {h: 1.25, f: 10, L: 1.6, m: 2}, show: [], lit: ['L'], fix: 1, keep: 1, ui: {wait: 1, ab: 1, top: 1, goal: .45, nt: 1}, ask: ['3 m/s', '4 m/s', '5 m/s'], ok: 0,
            yes: '맞았어요. 3 m/s예요', yp: 'B를 지난 뒤로는 마찰이 없으니 0.45 m 올라갈 만큼 빨라요. √(2 × 10 × 0.45) = 3이에요.',
            why: ['', '0.8 m에서 내려온 빠르기예요. 0.8 m는 잃어버린 높이예요.', '1.25 m에서 내려온 빠르기예요. A를 지날 때는 5 m/s이지만 잔디에서 느려져요.'],
          },
          {
            h: '같은 보드는<br>A에서 몇 m인 곳에 멈출까요?', p: '처음 1.25 m에서 놓았고, 1.6 m인 잔디를 한 번 지나 0.45 m까지 올라갔다가 되돌아와요. 질량은 2 kg이에요.',
            s: {h: 1.25, f: 10, L: 1.6, m: 2}, b: {h: 1.25, f: 10, L: 1.6, m: 2}, show: [], lit: ['L'], fix: 1, keep: 1, ui: {wait: 1, ab: 1, top: 1, goal: .45, nt: 1}, after: {wait: 0, strip: 1, goal: 0}, ask: ['0.7 m', '0.9 m', '1.6 m'], ok: 0,
            yes: '맞았어요. A에서 0.7 m예요', yp: '한 번에 16 J을 잃었으니 마찰력은 10 N이에요. 25 J ÷ 10 N = 2.5 m, 1.6 m를 지난 뒤 B에서 0.9 m를 되돌아와요.',
            why: ['', '0.9 m를 더 가는 것은 맞아요. 돌아올 때는 어느 쪽에서 들어올까요?', 'B까지 가면 1.6 m예요. 되돌아올 때 9 J이 남아 있어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (ui.flag === 1) { const tr = M.bowl(s.L), G = geo(m, SPAN, tr.D); return [{id: 'flag', x: G.X(tr.zones[0].x0 + s.flag), y: G.yb + (small ? 6 : 6), w: 40, h: small ? 40 : 66}]; }
      return once.knobs(m);
    },
    pull(m, id, x, y) {
      if (id !== 'flag') return once.pull(m, id, x, y);
      const tr = M.bowl(m.s.L), G = geo(m, SPAN, tr.D);
      m.set({flag: clamp(round(((x - G.X(tr.zones[0].x0)) / G.k) * 10) / 10, 0, m.s.L)});
    },
    enter(m) { m.mem = {}; if (m.s.flag == null) m.s.flag = 1; },
    tick(m) { if (!m.ui.wind) { const k = m.hold === 'flag'; if (k) m.mem.on = 0; watch(m); } },
    draw(g, w, h, m) { if (m.ui.wind) wind(g, w, h, m); else track(g, w, h, m, 2); },
  };

  /* ══ 3. 같은 빠르기로 내려오는 비탈 ══ */
  const WA = s => M.constLoss(1, s.d), WB = s => M.lossByLength(WA(s), 1, s.B), Y3 = s => max(0, (10 - WA(s) - WB(s)) / 10);
  const sim3 = m => {
    const {s, mem} = m, key = [s.d, s.B].join();
    if (mem.key !== key) { mem.key = key; mem.tr = M.slopeTrack(s.B, 1, s.d); mem.sim = M.simulate(mem.tr, 1, 1, M.constFriction(1, mem.tr.sA)); mem.moved = 1; }
    return mem.sim;
  };
  const end3 = m => { const q = sim3(m); return q.turns.length && q.turns[0].side === 'R' ? q.turns[0].t : q.tEnd; };
  const even = {
    k: '비탈', nick: '같은 빠르기로 내려오는 비탈',
    s: {d: .2, B: 1.5}, b: {d: .2, B: 1}, act: 'B', cols: '1fr 1fr 1fr 1.15fr',
    n: {
      d: {i: 1, at: [0, 0], n: 'A에서 내려온 높이', u: 'm', d: 2, min: .1, max: .3, step: .05, x0: 0, c: HI},
      B: {i: 1, at: [0, 1], n: '잔디 B의 길이', u: 'm', d: 1, min: .5, max: 3, step: .5, x0: 0, c: LAWN},
      W: {at: [1, 0], n: 'A에서 잃은 에너지', u: 'J', d: 1, c: HEAT, f: WA, e: s => `1 kg × 10 × ${tint(HI, trim(s.d, 2) + ' m')}`},
      Q: {at: [2, 1], n: 'B에서 잃은 에너지', u: 'J', d: 1, c: '#d06a1c', t: '#a8480c', f: WB, e: s => `${tint(HEAT, trim(WA(s)) + ' J')} × ${tint(LAWN, trim(s.B) + '배')}`},
      y: {at: [3, .5], n: '반대쪽에 올라간 높이', u: 'm', d: 2, c: ALL, f: Y3, e: s => (Y3(s) < 1e-9 ? 'B에서 멈춰요' : `10 − ${tint(HEAT, trim(WA(s)))} − ${tint('#a8480c', trim(WB(s)))} = ${trim(10 - WA(s) - WB(s))} J`)},
    },
    l: [['d', 'W', '낮아진 만큼 열로'], ['W', 'Q'], ['B', 'Q', 'A의 몇 배 길이인지'], ['W', 'y', '두 곳에서 잃어요'], ['Q', 'y']],
    claim({s}) { return Y3(s) < 1e-9 ? 'B를 다 지나지 못하고<br>멈춰요' : `A에서 ${trim(WA(s))} J, B에서 ${trim(WB(s))} J을 잃고<br>${trim(Y3(s), 2)} m까지 올라가요`; },
    steps: [
      {
        k: '예상', h: '빠르기가 그대로면<br>에너지도 그대로일까요?', p: '이번에는 비탈 A에도 잔디가 있어요. 보드가 비탈 A를 내려오는 동안 빠르기가 4 m/s로 똑같아요.',
        s: {d: .2, B: 1.5}, b: {d: .2, B: 1.5}, show: [], fix: 1, ui: {speed: 1, only: 1, nt: 1}, ask: ['그대로다', '줄어들었다', '늘어났다'], ok: 1,
        a: {h: '줄어들었어요.<br>높이가 낮아졌으니까요', p: ['빠르기는 같지만 0.2 m 낮아졌어요. 매끈한 비탈이었다면 더 빨라졌을 거예요.', '맞아요. 빠르기는 같은데 0.2 m 낮아졌어요. 매끈한 비탈이었다면 더 빨라졌을 거예요.', '내려왔는데도 빨라지지 않았어요. 높이만 0.2 m 낮아졌으니 줄어든 거예요.'], show: ['W'], ui: {speed: 1, only: 1, bar: 1, nt: 1}},
        go: '얼마나 줄었을까요?',
      },
      {
        k: '비탈 A', h: '줄어든 높이 에너지 2 J이<br>모두 열이 됐어요', p: '1 kg이 0.2 m 내려오면 2 J이에요. 빨라지는 데 쓰이지 않았으니 전부 잔디가 가져갔어요. 마찰력을 몰라도 잃은 에너지를 알 수 있어요.',
        s: {d: .2, B: 1.5}, b: {d: .2, B: 1.5}, act: 'd', show: ['W'], lit: ['d', 'W'], fix: 1, ui: {speed: 1, only: 1, bar: 1, drop: 1, nt: 1},
      },
      {
        k: '잔디 B', h: '같은 잔디가 1.5배 길면<br>잃는 에너지도 1.5배예요', p: '마찰력이 같으면 잃는 에너지는 길이만 따라가요. A 1 m에서 2 J이니 B 1.5 m에서는 3 J이에요.',
        s: {d: .2, B: 1.5}, b: {d: .2, B: 1.5}, act: 'B', show: ['W', 'Q'], lit: ['B', 'W', 'Q'], fix: 1, ui: {bar: 1, loss: 1, nt: 1},
      },
      {
        k: '합치기', h: '10 J에서 2 J과 3 J을 빼면<br>0.5 m까지 올라가요', p: '한 구간에서 잃은 에너지를 단위로 잡고, 다른 구간은 길이의 몇 배인지만 세면 돼요.',
        s: {d: .2, B: 1.5}, b: {d: .2, B: 1.5}, fix: 1, ui: {bar: 1, loss: 1, mark: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => even.claim(m), p: '비탈의 높이나 잔디 B의 길이를 바꿔 보세요. 비탈이 높아지면 같은 빠르기를 지키도록 마찰력도 함께 커져요.', s: {d: .2, B: 2}, ui: {bar: 1, loss: 1, mark: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '두 잔디에서 잃은 에너지는<br>모두 얼마일까요?', p: '비탈 A를 같은 빠르기로 내려오며 W를 잃었어요. B에는 같은 잔디가 A의 3배 길이로 깔려 있어요.',
            s: {d: .1, B: 3}, b: {d: .1, B: 3}, show: [], lit: [], fix: 1, keep: 1, ui: {sym: 1, nt: 1}, after: {sym: 2}, ask: ['1W', '3W', '4W'], ok: 2,
            yes: '맞았어요. 4W예요', yp: '마찰력이 같으니 B에서는 3W를 잃어요. A에서 잃은 W까지 더하면 4W예요.',
            why: ['A에서 잃은 에너지만 센 값이에요.', 'B에서 잃은 에너지만 센 값이에요.', ''],
          },
          {
            h: '반대쪽 0.25 m 깃발까지만<br>올라가게 해 보세요', p: '비탈 A에서 같은 빠르기로 0.25 m를 내려와요. B의 끝을 끌어 길이를 정한 다음 놓아 보세요. 처음 에너지는 10 J이에요.',
            s: {d: .25, B: 1}, b: {d: .25, B: 1}, act: 'B', show: [], fix: ['d'], ui: {wait: 1, k: 2, goal: .25, nt: 1}, btn: '보드 놓기', throw: m => end3(m) / SP + .3, after: {bar: 1, loss: 1, mark: 1, goal: 0, k: 0},
            ok: m => abs(m.s.B - 2) < .01, yes: '맞았어요. B는 2 m예요', yp: 'A에서 2.5 J을 잃었어요. 2.5 J이 남으려면 B에서 5 J을 잃어야 하니 A의 2배 길이예요.',
            no: ({s}) => (s.B > 2 ? '깃발까지 못 갔어요. B에서 몇 J을 잃어야 하는지 먼저 구해 보세요.' : '깃발보다 높이 올라갔어요. A에서 잃은 에너지의 몇 배를 B에서 잃어야 할까요?'),
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const tr = M.slopeTrack(s.B, 1, s.d), G = geo(m, 8.3, tr.D);
      return [{id: 'B', x: G.X(tr.zones[1].x1), y: G.yb + (small ? 17 : 30), r: small ? 28 : 38}];
    },
    pull(m, id, x) {
      /* 궤도가 가운데에 놓여서 길이가 늘면 양쪽으로 반씩 늘어난다 */
      const {s} = m, tr = M.slopeTrack(1, 1, s.d), G = geo(m, 8.3, 0), a = tr.zones[1].x0, D0 = tr.D - 1, B = 2 * ((x - G.cx) / G.k - a + D0 / 2);
      m.set({B: clamp(round(B * 2) / 2, .5, 3)}, 'B');
    },
    enter(m) { m.mem = {}; },
    tick(m) { sim3(m); if (m.mem.moved || m.hold) { m.mem.moved = 0; if (m.mem.on) m.t = 0; m.mem.on = 1; } },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, sim = sim3(m), tr = mem.tr, G = geo(m, 8.3, tr.D), {X, Y, yb, z} = G, [a, b] = tr.zones, leg = sim.legs.find(q => q.kind === 'slope');
      const T1 = ui.only ? leg.t1 + .1 : end3(m), hold = 1.2, p = still && !ui.wait ? 99 : m.t * SP * (ui.only ? .7 : 1) % (T1 + hold), t = ui.wait || m.hold ? 0 : min(T1, p), fin = t >= T1 - 1e-6 && !ui.wait, st = M.stateAt(sim, t);
      hall(g, w, h, m, yb);
      ramp(g, G, tr, m);
      lawn(g, G, tr, a.x0, a.x1, small);
      lawn(g, G, tr, b.x0, b.x1, small);
      const yl = yb + (small ? 17 : 30), ya = X(a.x0), yz = X(a.x1), xa = X(b.x0), xb = X(b.x1);
      pen.span(g, ya, yl, yz, yl, LAWN, small ? 2 : 2.8, small ? 4 : 6);
      pen.chip(g, ui.sym ? 'A' : small ? 'A 1 m' : 'A 길이 1 m', (ya + yz) / 2, yl, fs, {c: LAWN, W: w});
      pen.span(g, xa, yl, xb, yl, LAWN, small ? 2 : 2.8, small ? 4 : 6);
      long(g, m, ui.sym ? 'B, 3배 길이' : `B ${trim(s.B)} m`, xa, xb, yl, ui.k);
      if (ui.drop) {
        const x = ya - (small ? 12 : 22), y0 = Y(s.d);
        pen.line(g, [[x - 6, y0], [ya + 4, y0]], HI, 2, [4, 4]);
        pen.span(g, x, y0, x, yb, HI, small ? 2.4 : 3, small ? 4 : 6);
        pen.chip(g, `${trim(s.d, 2)} m`, x - (small ? 6 : 12), (y0 + yb) / 2, fs, {al: 'right', c: HI, W: w});
      }
      if (ui.loss || ui.sym === 2) {
        const pa = t >= leg.t1 - 1e-6, lb = sim.legs.find(q => q.zone === 'B'), pb = lb && t >= lb.t1 - 1e-6, hy = yb - (small ? 34 : 60);
        const chip = (x, v, on, dy) => on && pen.chip(g, v, x, hy - dy, fs, {c: '#fff', bg: HEAT, W: w});
        chip((ya + yz) / 2, ui.sym ? 'W' : `${trim(WA(s))} J`, pa || ui.sym, small ? 4 : 8);
        chip((xa + xb) / 2, ui.sym ? '3W' : `${trim(WB(s))} J`, pb || ui.sym, 0);
      }
      if (ui.mark && fin && Y3(s) > 1e-9) level(g, G, m, tr, 1, Y3(s), ALL, `${trim(Y3(s), 2)} m`);
      if (ui.goal) {
        const c0 = tr.segs[tr.segs.length - 1], x = X(c0.xAt(ui.goal)), y = Y(ui.goal), f = small ? 26 : 48;
        pen.line(g, [[x, y], [x, y - f]], C.ink, small ? 2.5 : 4);
        pen.area(g, [[x, y - f], [x + f * .6, y - f * .8], [x, y - f * .58]], ALL);
        pen.chip(g, `${ui.goal} m`, x + (small ? 14 : 26), y, fs, {al: 'left', c: ALL, W: w});
      }
      level(g, G, m, tr, -1, 1, HI, '1 m');
      const bx = X(st.x), by = Y(st.y), an = lean(tr, st.x);
      if (ui.speed) {
        /* 비탈을 내려오는 동안의 모습을 겹쳐 남긴다 */
        for (const q of [0, .5, 1]) {
          const tt = leg.t0 + leg.dur * q;
          if (t < tt - 1e-6) continue;
          const u = M.stateAt(sim, tt);
          if (t - tt > .06) { g.save(); g.globalAlpha = .28; bear(g, X(u.x), Y(u.y), lean(tr, u.x + (q ? -.02 : .02)), z, 0); g.restore(); }
        }
        pen.chip(g, `${num(st.v, 1)} m/s`, bx, by - z * 74 - (small ? 14 : 24), fs + 1, {c: st.kind === 'slope' || fin ? '#fff' : FASTT, bg: st.kind === 'slope' || fin ? FAST : '#fff', W: w});
      }
      bear(g, bx, by, an, z, m.t);
      if (ui.bar) bar(g, m, 10, st.U, st.K, st.Q);
      if (ui.k) pen.knob(g, xb, yl, LAWN, 'x', m.hot === 'B' || m.hold === 'B', small ? 11 : 13);
    },
  };

  Flow.add('A2-04', {parts: [once, halt, even]});
})();
