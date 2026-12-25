/* A2-03 보존력과 비보존력: 과학관 벽의 구슬 길, 강아지를 돌아가는 상자, 눈 비탈을 배로 미끄러지는 펭귄, 줄로 끌어올리는 바구니.
   계산은 A2-03-model.js (g = 10 m/s²). 파랑은 높이(중력이 한 일, 퍼텐셜 에너지), 주황은 속력(운동 에너지), 빨강은 열, 초록은 손 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A2_03;
  const {min, max, abs, round, floor, PI, sin, cos, tan, hypot, atan2, sqrt} = Math, RAD = PI / 180;
  const POS = C.blue, KIN = C.orange, KINT = C.orangeT, HEAT = C.red, HAND = C.green, WAY = '#5d6b77';
  const signed = (v, d = 0) => (v > 1e-9 ? '+' : '') + num(v, d);

  /* ── 그림 도구 ── */
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const joint = (a, b, p, q, k) => {
    const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), 1e-3, (p + q) * .999), r = atan2(b[1] - a[1], b[0] - a[0]), c = clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1), t = r + k * Math.acos(c);
    return [a[0] + cos(t) * p, a[1] + sin(t) * p];
  };
  /* 장면의 시각: 물어보는 동안은 처음, 답을 본 뒤에는 한 번, 그 밖에는 되풀이 */
  const clock = (m, T, r = 1, gap = 1.5) => (m.ui.wait === 1 ? 0 : m.ui.wait === 0 ? min(m.t * r, T) : still ? T : min(m.t * r % (T + gap * r), T));
  const memo = new Map();
  const cache = (k, f) => { if (!memo.has(k)) { if (memo.size > 120) memo.clear(); memo.set(k, f()); } return memo.get(k); };
  const card = (g, x, y, w, h, on) => { g.save(); g.shadowColor = 'rgba(40,55,75,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, 12, '#fff'); g.restore(); if (on) { g.beginPath(); g.roundRect(x, y, w, h, 12); g.strokeStyle = on; g.lineWidth = 3; g.stroke(); } };
  const fist = (g, x, y, z, a = 0) => at(g, x, y, z, a, () => {
    pen.line(g, [[-1.5, .5], [-.35, .12]], '#e0793a', .42);
    pen.line(g, [[-.5, .18], [-.12, .04]], '#efc4a0', .32);
    pen.box(g, -.24, -.2, .42, .42, .14, '#f1c9a7');
    for (let i = 0; i < 4; i++) pen.box(g, .02, -.2 + i * .105, .2, .09, .045, '#e6b48a');
  });

  /* ── 1. 구슬 길 ── */
  const XB = 9, LOW = 1.25, COL = ['#d9583f', '#8a56b5', '#e39a1f'], NAME = ['빨간', '보라', '노란'];
  /* 노란 길이 도착점보다 D 만큼 더 내려가게 하는 처짐 */
  const sag = (h, D) => cache(`s${h},${D}`, () => { let a = 0, b = 3; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; -M.minY(M.pathPoints(3, {hA: h, xB: XB, dip: c})) < D ? a = c : b = c; } return D < .01 ? 0 : (a + b) / 2; });
  const way = (k, s) => cache(`w${k},${s.h},${k === 3 ? s.D : 0}`, () => {
    const p = M.pathPoints(k, {hA: s.h, xB: XB, dip: k === 3 ? sag(s.h, s.D) : 0, r: .7}), t = [0], v = q => sqrt(2 * M.G * max(0, s.h - q[1]) + .25);
    for (let i = 1; i < p.length; i++) t.push(t[i - 1] + 2 * hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / (v(p[i]) + v(p[i - 1])));
    return {p, t, T: t[t.length - 1]};
  });
  const spot = (W, u) => {
    let i = W.t.findIndex(q => q >= u);
    if (i < 0) i = W.t.length - 1;
    if (i < 1) i = 1;
    const a = W.p[i - 1], b = W.p[i], k = clamp((u - W.t[i - 1]) / max(1e-9, W.t[i] - W.t[i - 1]), 0, 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return {x: mix(a[0], b[0], k), y: mix(a[1], b[1], k), nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l};
  };
  const geo1 = m => {
    const {w, h, A, small} = m, top = A.y0 + (small ? 38 : 66), bot = h - (small ? 4 : 18), sy = (bot - top) / (5 + LOW), x0 = A.x0 + (small ? 40 : 92), gw = small ? 96 : 200;
    const sx = min((w - gw - x0 - (small ? 26 : 62)) / XB, sy * (small ? 2.4 : 1.3));
    return {sy, X: v => x0 + v * sx, Y: v => bot - (v + LOW) * sy, x0, gx: w - gw + (small ? 8 : 16), gw, r: small ? 6 : 11.5};
  };
  const museum = (g, w, h, m, G) => {
    const {A, small} = m, q = small ? 17 : 34;
    pen.fade(g, 0, 0, w, h, '#eceffb', '#f6f7fe');
    for (let y = q / 2; y < h; y += q) for (let x = w - q / 2; x > max(0, A.x0 - 50); x -= q) pen.dot(g, x, y, small ? 1.3 : 2.3, '#dadff0');
    /* 벽에 걸린 톱니바퀴 */
    for (const [a, b, r, c, k] of [[.44, .2, 1, '#e2e6f5', 1], [.545, .1, .62, '#e8ebf8', -1.6]]) at(g, A.x0 + (w - A.x0) * a, A.y0 + (h - A.y0) * b, (small ? 26 : 66) * r, m.t * .25 * k, () => {
      for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); pen.box(g, -.13, -1.18, .26, .4, .05, c); g.restore(); }
      pen.dot(g, 0, 0, 1, c); pen.dot(g, 0, 0, .62, '#f1f3fc'); pen.dot(g, 0, 0, .3, c);
    });
    veil(g, m, h, '248,249,254');
  };
  const rail = (g, p, c, small) => {
    const W = small ? 3.6 : 7;
    pen.line(g, p.map(q => [q[0] + W * .3, q[1] + W * .7]), 'rgba(50,60,100,.14)', W);
    for (let i = 14; i < p.length - 6; i += 21) { pen.dot(g, p[i][0], p[i][1] + W * .2, W * 1.05, '#c9cfdf'); pen.dot(g, p[i][0], p[i][1] + W * .2, W * .4, '#9aa3ba'); }
    pen.line(g, p, c, W);
    pen.line(g, p.map(q => [q[0], q[1] - W * .2]), 'rgba(255,255,255,.45)', W * .28);
  };
  const D1 = s => M.gravityWork(1, way(3, s).p);
  const marble = {
    k: '높이', nick: '세 갈래 구슬 길', s: {h: 5, D: .8}, b: {h: 5, D: .8}, act: 'h', cols: '1fr 1.15fr 1fr',
    n: {
      h: {i: 1, at: [0, 0], n: '출발점의 높이', u: 'm', d: 1, min: 2, max: 5, step: .5, c: POS},
      D: {i: 1, at: [0, 1], n: '노란 길의 깊이', u: 'm', d: 1, min: 0, max: 1, step: .1, c: COL[2], t: '#9a6206'},
      W: {at: [1, 0], n: '중력이 한 일', u: 'J', c: POS, f: D1, e: s => `10 N × ${tint(POS, trim(s.h) + ' m')}`, lo: () => 0},
      L: {at: [1, 1], n: '노란 길의 길이', u: 'm', d: 1, c: COL[2], t: '#9a6206', f: s => M.lengthOf(way(3, s).p), plain: 1, tag: () => ''},
      v: {at: [2, 0], n: '도착할 때의 속력', u: 'm/s', d: 1, c: KIN, t: KINT, f: s => M.speedOf(1, D1(s)), fmt: v => trim(v), e: s => `½ × 1 × v² = ${tint(POS, num(D1(s)))}`, plain: 1},
    },
    l: [['h', 'W', '높이만 봐요'], ['D', 'L', '길어져요'], ['W', 'v']],
    steps: [
      {
        k: '예상', h: '세 길로 구슬을 굴려요. 중력은<br>어느 구슬에 가장 많이 일할까요?', p: '1 kg 구슬 세 개가 5 m 아래로 가요. 노란 길은 도착점보다 더 내려갔다가 올라와요. 마찰은 없어요.',
        s: {h: 5, D: .8}, show: [], fix: 1, ui: {wait: 1}, ask: ['가장 짧은 보라 길', '깊이 내려간 노란 길', '셋이 똑같다'], ok: 2,
        a: {h: '도착하면 셋 다 50 J이에요', show: ['W'], p: ['길이는 달라도 똑같이 5 m를 내려왔어요. 중력이 한 일도 똑같아요.', '도중에는 더 많이 받았어요. 하지만 올라오면서 그만큼 돌려줬어요.', '맞아요. 오른쪽 막대를 보면 노란 구슬만 잠깐 더 받았다가 돌려줘요.']},
        go: '길이 다른데 왜 같을까요?',
      },
      {
        k: '나누기', h: '비탈을 잘게 나누면<br>내려가는 칸만 일이 돼요', p: '중력은 아래로만 끌어요. 옆으로 가는 칸에서는 0 J이에요. 내려가는 칸을 모두 모으면 어느 길이든 5 m예요.',
        s: {h: 5, D: .8}, show: ['W'], lit: ['h', 'W'], fix: ['D'], ui: {only: 1, stair: 1},
      },
      {
        k: '돌려주기', h: '더 내려가며 받은 일은<br>올라오며 그대로 돌려줘요', p: '가장 낮은 곳에서는 58 J을 받았어요. 다시 0.8 m를 올라오는 동안 중력이 −8 J의 일을 해서 50 J이 돼요.',
        s: {h: 5, D: .8}, show: ['W', 'L', 'v'], lit: ['D', 'L'], fix: ['h'], ui: {only: 2},
      },
      {
        k: '한 바퀴', h: '제자리로 돌아오면<br>중력이 한 일은 0 J이에요', p: '내려오며 +50 J, 올라가며 −50 J이에요. 이렇게 길과 상관없이 두 곳의 위치로 일이 정해지는 힘이 <b>보존력</b>이에요. 용수철의 힘도 그래요. 그래서 높은 곳의 몫을 퍼텐셜 에너지로 적어요. <b>W보존 = −ΔEp</b>',
        s: {h: 5, D: .8}, lit: ['h', 'W'], fix: 1, ui: {only: 2, loop: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(s.h - b.h) > .01 ? `${trim(s.h)} m를 내려오면<br>셋 다 ${num(D1(s))} J이에요` : abs(s.D - b.D) > .01 ? `노란 길이 ${num(M.lengthOf(way(3, s).p), 1)} m여도<br>중력이 한 일은 50 J이에요` : '깊이는 길이만 바꾸고<br>높이가 일을 바꿔요'), p: '출발점과 노란 길의 바닥을 끌어 보세요. 노란 길이 길어져도 도착할 때의 속력은 그대로예요.', ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '구슬을 5 m까지 올렸다가<br>4 m에 내려놓았어요', p: '1 kg 구슬이 처음에는 2 m 높이에 있었어요. 옮기는 동안 중력이 한 일은 모두 얼마일까요?',
            s: {h: 5, D: .8}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, hop: 1}, after: {wait: 0}, then: m => { m.t = 0; }, ask: ['−20 J', '−30 J', '−40 J'], ok: 0,
            yes: '맞았어요. −20 J이에요', yp: '올라가며 −30 J, 내려오며 +10 J이에요. 2 m에서 4 m로 바로 올린 것과 같아요. 처음과 나중의 높이만 보면 돼요.',
            why: ['', '가장 높은 곳까지 올라갈 때의 일이에요. 그 뒤에는 내려왔어요.', '올라갈 때와 내려올 때의 일은 부호가 반대예요.'],
          },
          {
            h: '노란 구슬이 도착할 때까지<br>중력이 35 J 일하게 해 보세요', p: '높이와 깊이를 모두 바꿀 수 있어요. 구슬은 1 kg이에요.',
            s: {h: 5, D: .8}, show: ['L'], ui: {wait: 1, k: 1, only: 2}, btn: '굴리기', throw: m => way(3, m.s).T / .55 + .3, after: {k: 0},
            ok: m => abs(m.s.h - 3.5) < .01, yes: '맞았어요. 3.5 m예요', yp: '10 N × 3.5 m = 35 J이에요. 노란 길을 얼마나 깊게 하든 답은 같아요.',
            no: ({s}) => `${num(D1(s))} J이었어요. ${D1(s) > 35 ? '일이 더 적어야 해요.' : '일이 더 많아야 해요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo1(m), p = way(3, m.s).p, q = p.reduce((a, b) => (b[1] < a[1] ? b : a));
      return [{id: 'h', x: G.X(0), y: G.Y(m.s.h), r: m.small ? 28 : 34}, {id: 'D', x: m.s.D < .05 ? G.X(6) : G.X(q[0]), y: G.Y(min(0, q[1])), r: m.small ? 28 : 34}];
    },
    pull(m, id, x, y) { const G = geo1(m), v = (G.Y(0) - y) / G.sy; if (id === 'h') m.set({h: clamp(round(v * 2) / 2, 2, 5)}, 'h'); else m.set({D: clamp(round(-v * 10) / 10, 0, 1)}, 'D'); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo1(m), {X, Y, r} = G, r0 = .55;
      museum(g, w, h, m, G);
      const list = ui.hop ? [] : ui.only != null ? [ui.only] : [0, 1, 2], WS = [1, 2, 3].map(k => way(k, s)), Hs = ui.hop ? 2 : s.h;
      const bw = small ? 14 : 32, step = small ? 25 : 56, n = ui.hop || ui.only != null ? 1 : 3, bx = i => G.gx + (G.gw - (small ? 14 : 34)) / 2 + (i - (n - 1) / 2) * step - bw / 2;
      /* 출발 높이와 도착 높이를 막대까지 잇는 선 */
      if (!ui.hop) for (const [v, t] of [[s.h, '출발'], [0, '도착']]) { pen.line(g, [[X(0) - (small ? 24 : 52), Y(v)], [w - (small ? 6 : 24), Y(v)]], v ? '#9fb3da' : '#b9c1d6', 1.6, [6, 6]); if (!small) pen.text(g, t, X(0) - 62, Y(v) + (v ? -13 : 14), 14, {c: '#5a6788', hc: 'rgba(246,247,254,.95)'}); }
      /* 일의 막대: 1 m 내려가면 10 J 이라 벽의 높이와 길이가 같다 */
      const bar = (i, y, col, lab) => {
        const x = bx(i), y0 = Y(Hs), y1 = Y(y), up = y > Hs + 1e-6;
        pen.box(g, x, ui.hop ? Y(5.2) : y0, bw, Y(-LOW + .12) - (ui.hop ? Y(5.2) : y0), small ? 4 : 7, '#e1e6f4');
        if (abs(y1 - y0) > .5) pen.box(g, x, min(y0, y1), bw, abs(y1 - y0), 0, up ? '#e0a49b' : '#7fa4e2');
        if (ui.stair) for (let k = 1; k * s.h / 10 < s.h - y - .01; k++) pen.line(g, [[x, Y(s.h - k * s.h / 10)], [x + bw, Y(s.h - k * s.h / 10)]], '#fff', small ? 1.2 : 2.4);
        pen.line(g, [[x - 3, y0], [x + bw + 3, y0]], '#5a6788', 2);
        pen.ball(g, x + bw / 2, y1, small ? 5 : 9, col);
        const v = (Hs - y) * 10;
        if (lab) pen.text(g, `${ui.hop ? signed(round(v)) : num(round(v))}${small && n > 1 ? '' : ' J'}`, x + bw / 2, (ui.hop ? Y(5.2) : y0) - (small ? 11 : 18), small ? 13 : 17, {c: up ? HEAT : POS, w: 600, hc: 'rgba(246,247,254,.95)'});
      };
      const title = y => pen.text(g, small && n > 1 ? '중력이 한 일(J)' : '중력이 한 일', G.gx + (G.gw - (small ? 14 : 34)) / 2, y - (small ? 27 : 44), small ? 13 : 16, {c: '#3f4d6e', w: 600, hc: 'rgba(246,247,254,.95)'});
      if (ui.hop) {
        const P = [[1, 2], [4.5, 5], [8, 4]], T = 3.4, t = clock(m, T), u = min(1, t / 1.9), k = clamp((t - 1.9) / 1.1, 0, 1), ez = q => q * q * (3 - 2 * q);
        const S = q => { const [a, b] = q < 1 ? [P[0], P[1]] : [P[1], P[2]], z = ez(q < 1 ? q : q - 1); return [mix(a[0], b[0], z), mix(a[1], b[1], z) + sin(z * PI) * .22]; };
        pen.line(g, Array.from({length: 41}, (_, i) => { const p = S(i / 20 - 1e-6 * (i === 40)); return [X(p[0]), Y(p[1]) - r]; }), '#a9b4d2', small ? 2 : 3, [7, 7]);
        for (const [i, [x, y]] of P.entries()) { if (i !== 1) { pen.box(g, X(x) - (small ? 22 : 46), Y(y), small ? 44 : 92, small ? 5 : 10, 3, '#c79a63'); } pen.chip(g, `${y} m`, X(x), i === 1 ? Y(y) - (small ? 24 : 46) : Y(y) + (small ? 18 : 32), fs, {c: POS, W: w}); }
        const q = S(min(1.99999, u + k)), bxx = X(q[0]), by = Y(q[1]) - r;
        pen.ball(g, bxx, by, r, '#8f9bb0');
        if (t < T - .3) fist(g, bxx - r * 1.1, by + r * .2, small ? 20 : 40, .12);
        title(Y(5.2)); bar(0, ui.wait === 1 ? 2 : q[1], '#8f9bb0', ui.wait !== 1);
        return;
      }
      for (const i of list) rail(g, WS[i].p.map(q => [X(q[0]), Y(q[1])]), COL[i], small);
      if (ui.stair) {
        const N = 10, t = clock(m, WS[1].T, r0), q = spot(WS[1], t);
        for (let i = 0; i < N; i++) {
          const a = [XB * i / N, s.h * (1 - i / N)], b = [XB * (i + 1) / N, s.h * (1 - (i + 1) / N)], on = q.x >= b[0] - .02;
          pen.line(g, [[X(a[0]), Y(a[1])], [X(b[0]), Y(a[1])]], '#9aa6c0', small ? 1.4 : 2.4, [4, 4]);
          pen.arrow(g, X(b[0]), Y(a[1]), X(b[0]), Y(b[1]), on ? POS : '#a9c0ea', small ? 2.4 : 4.2);
        }
        if (!small) { pen.chip(g, '옆으로 가는 칸은 0 J', X(1.6), Y(s.h * .93) - 26, fs, {al: 'left', c: WAY, W: w}); pen.chip(g, `내려가는 칸은 ${trim(s.h)} J`, X(5.6), Y(s.h * .42) - 22, fs, {al: 'left', c: POS, W: w}); }
        else pen.chip(g, `한 칸 내려갈 때마다 ${trim(s.h)} J`, X(3.4), Y(s.h * .82), fs, {al: 'left', c: POS, W: w});
      }
      /* 출발대와 도착 그릇 */
      pen.box(g, X(0) - (small ? 17 : 36), Y(s.h), small ? 17 : 36, small ? 5 : 9, 2, '#c79a63');
      pen.box(g, X(XB) - 2, Y(0) - (small ? 2 : 3), small ? 26 : 58, small ? 6 : 11, 3, '#c79a63'); pen.box(g, X(XB) + (small ? 22 : 51), Y(0) - (small ? 11 : 22), small ? 4 : 7, small ? 14 : 28, 2, '#b0834d');
      const T0 = max(...list.map(i => WS[i].T)), back = 1.5, T = ui.loop ? T0 + back : T0, t = clock(m, T, r0);
      title(Y(s.h));
      list.forEach((i, j) => {
        let q = spot(WS[i], t), x = X(q.x) + q.nx * r * 1.25, y = Y(q.y) - q.ny * r * 1.25;
        if (t <= 0 && !ui.loop) { x = X(0) - (small ? 2 : 6) - (list.length - 1 - j) * r * 1.1; y = Y(s.h) - r; }
        if (t >= WS[i].T) { x = X(XB) + (small ? 8 : 15) + (list.length > 1 ? j * r * 1.35 - r * .6 : 0); y = Y(0) - r - 2; }
        if (ui.loop && t > T0) { const k = clamp((t - T0 - .15) / (back - .3), 0, 1), z = k * k * (3 - 2 * k); q = {x: XB * (1 - z), y: s.h * z}; x = X(q.x); y = Y(q.y) - r * 2.2; if (z < 1) fist(g, x + r * .6, y + r * .4, small ? 18 : 36, .1 + PI); }
        pen.ball(g, x, y, r, COL[i]);
        bar(j, q.y, COL[i], 1);
        if (ui.only === 2 && !ui.loop && !ui.k && ui.wait !== 1) { const p = WS[2].p.reduce((a, b) => (b[1] < a[1] ? b : a)); if (t > WS[2].t[60] && !(small && t >= WS[2].T - 1e-6)) pen.chip(g, `가장 낮은 곳 ${num((s.h - p[1]) * 10)} J`, X(p[0]) - (small ? 10 : 20), Y(p[1]) - (small ? 24 : 44), fs, {c: POS, W: w}); if (t >= WS[2].T - 1e-6) pen.chip(g, `올라오며 −${num(-p[1] * 10)} J`, X(XB) - (small ? 2 : 4), Y(0) - (small ? 22 : 38), fs, {al: 'right', c: HEAT, W: w}); }
      });
      if (ui.loop) { if (t >= T0) pen.chip(g, `내려오며 +${num(s.h * 10)} J`, X(2), Y(s.h * .18), fs, {al: 'left', c: POS, W: w}); if (t >= T - 1e-6) pen.chip(g, `올라가며 −${num(s.h * 10)} J`, X(4), Y(s.h * .86), fs, {al: 'left', c: HEAT, W: w}); }
      const sx = X(0) - (small ? 24 : 52);
      pen.span(g, sx, Y(s.h), sx, Y(0), POS, 2.2, small ? 4 : 6);
      pen.chip(g, `${trim(s.h)} m`, sx, Y(s.h / 2), small ? 13 : fs, {c: POS, W: w});
      if (ui.k) for (const k of this.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'h' ? POS : '#9a6206', 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };

  /* ── 2. 거실: 강아지를 돌아가는 상자 ── */
  const LONG = 4, LANE = -.55;
  const trip = s => M.routes(LONG, s.w).long, lost = (f, L) => f * L;
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, pad = small ? 14 : 34, z = min((W - (small ? 126 : 250)) / LONG, (h - A.y0 - pad * 2) / 3.75), x0 = A.x0 + (W - LONG * z) / 2, y0 = h - pad - .95 * z;
    return {z, P: ([x, y]) => [x0 + x * z, y0 - y * z]};
  };
  const room = (g, w, h, m, G) => {
    const {A, small} = m, {z, P} = G, q = z * .5;
    g.fillStyle = '#f1f4f9'; g.fillRect(0, 0, w, h);
    const [ox, oy] = P([0, 0]);
    for (let x = ox % q; x < w; x += q) pen.line(g, [[x, 0], [x, h]], '#e4e9f1', 1);
    for (let y = oy % q; y < h; y += q) pen.line(g, [[0, y], [w, y]], '#e4e9f1', 1);
    veil(g, m, h, '249,250,253');
    /* 현관 깔개와 책장 */
    const [ax, ay] = P([0, -.28]), [bx] = P([4, 0]);
    pen.box(g, ax - z * .42, ay - z * .62, z * .84, z * 1.24, 5, '#c5d3e8');
    for (let i = 0; i < 6; i++) pen.box(g, ax - z * .42, ay - z * .53 + i * z * .2, z * .84, z * .06, 0, '#b1c3de');
    pen.box(g, bx - z * .42, ay - z * .62, z * .84, z * 1.24, 5, '#f3dfb7');
    pen.box(g, bx - z * .37, ay - z * .57, z * .74, z * 1.14, 4, '#f8eacb');
    /* 화분 */
    const [fx, fy] = P([4.72, 2.35]);
    for (let i = 0; i < 9; i++) oval(g, fx + cos(i * .7) * z * .2, fy + sin(i * .7) * z * .2, z * .2, z * .075, i % 2 ? '#7fb98a' : '#93c69b', i * .7);
    pen.dot(g, fx, fy, z * .1, '#c98a5a');
  };
  const dog = (g, x, y, z, t) => at(g, x, y, z, 0, () => {
    oval(g, .02, .03, .7, .3, 'rgba(40,55,80,.12)');
    oval(g, 0, 0, .68, .28, '#e58f86'); oval(g, 0, 0, .57, .21, '#f2b3ab');
    const b = 1 + sin(t * 2) * .02;
    oval(g, -.1, 0, .33 * b, .15 * b, '#d8a263'); oval(g, -.24, -.04, .13, .1, '#c48c4c');
    pen.line(g, [[-.4, .03], [-.47, -.08], [-.38, -.13]], '#d8a263', .07);
    oval(g, .27, .01, .15, .125, '#dfae72'); oval(g, .4, .03, .07, .065, '#f1d3a8'); pen.dot(g, .455, .03, .022, '#3a2c20');
    oval(g, .22, -.12, .1, .05, '#a8733a', .5); oval(g, .22, .14, .1, .05, '#a8733a', -.5);
    pen.line(g, [[.3, -.05], [.35, -.045]], '#3a2c20', .018); pen.line(g, [[.3, .06], [.35, .06]], '#3a2c20', .018);
    g.globalAlpha = .55; pen.text(g, 'z', .5 + (t * .12) % .2, -.2 - (t * .2) % .22, .18, {halo: 0, c: '#6a7a92'}); g.globalAlpha = 1;
  });
  /* 위에서 본 사람과 상자. a 는 가는 방향 */
  const pusher = (g, x, y, z, a, c, hair, walk) => at(g, x, y, z, a, () => {
    const k = sin(walk) * .1;
    oval(g, -.66 + k, .09, .11, .05, '#3a4a5c'); oval(g, -.66 - k, -.09, .11, .05, '#3a4a5c');
    for (const d of [-1, 1]) { pen.line(g, [[-.55, d * .19], [-.38, d * .2], [-.24, d * .13]], c, .1); pen.dot(g, -.235, d * .13, .05, '#efc4a0'); }
    oval(g, -.58, 0, .12, .25, c); pen.dot(g, -.54, 0, .125, hair); pen.dot(g, -.5, 0, .09, hair);
    pen.box(g, -.2, -.22, .44, .44, .03, '#cf9a5b'); pen.box(g, -.2, -.04, .44, .08, 0, '#e8cfa5'); pen.box(g, -.01, -.22, .02, .44, 0, '#b07f43');
  });
  /* 지나온 바닥에 남은 열: 1 m 마다 한 토막 */
  const warm = (g, G, pts, s, f, small, fs, lab = 1) => {
    const L = M.lengthOf(pts), cut = u => { const q = M.along(pts, u, 1); return G.P([q.x, q.y]); };
    for (let i = 0; i < min(L, s) - 1e-6; i++) {
      const a = i + .05, b = min(i + .95, s, L);
      if (b <= a) continue;
      const p = [cut(a)];
      let acc = 0;
      for (let j = 1; j < pts.length - 1; j++) { acc += hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); if (acc > a && acc < b) p.push(G.P(pts[j])); }
      p.push(cut(b));
      pen.line(g, p, '#f8c9bd', G.z * .4); pen.line(g, p, '#f3a491', G.z * .22);
    }
    if (lab) for (let i = 0; i < floor(min(L, s) + 1e-6); i++) pen.text(g, `${num(f)} J`, ...cut(i + .5), small ? 13 : fs, {c: '#9c2416', w: 600, halo: 3, hc: 'rgba(255,240,236,.9)'});
  };
  const cards = [['상자를 미는 손'], ['용수철의 힘'], ['공기 저항'], ['바닥의 마찰력']];
  const pick = (g, w, h, m) => {
    const {A, small, t} = m, W = w - A.x0, gap = small ? 6 : 16, cw = min(200, (W - (small ? 16 : 50) - gap * 3) / 4), ch = min(h - A.y0 - (small ? 20 : 70), cw * 1.45), x0 = A.x0 + (W - cw * 4 - gap * 3) / 2, y0 = A.y0 + (h - A.y0 - ch) / 2 + (small ? 0 : 6), z = cw / 2.4;
    cards.forEach(([n], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, fl = y0 + ch * .68;
      card(g, x, y0, cw, ch, m.ui.wait === 0 && i === 1 ? HAND : 0);
      g.save(); g.beginPath(); g.roundRect(x, y0, cw, ch, 12); g.clip();
      if (i !== 2) pen.box(g, x, fl, cw, ch, 0, '#eef1f6');
      const k = sin(t * 2.4);
      if (i === 0) { const q = cx + z * .15 + k * z * .12; pen.box(g, q - z * .1, fl - z * .72, z * .8, z * .72, 4, '#cf9a5b'); pen.box(g, q - z * .1, fl - z * .42, z * .8, z * .1, 0, '#e8cfa5'); fist(g, q - z * .26, fl - z * .4, z * .75); }
      if (i === 1) {
        const l = z * (.95 + .22 * k), a = x + cw * .08;
        pen.box(g, a - 4, fl - z * .95, 8, z * .95, 2, '#8b97a8');
        pen.line(g, Array.from({length: 81}, (_, j) => [a + 4 + l * j / 80, fl - z * .4 + sin(j / 80 * PI * 14) * z * .2]), '#5b6d86', small ? 2 : 3.4);
        pen.box(g, a + 4 + l, fl - z * .7, z * .62, z * .7, 4, '#5b8fd0');
      }
      if (i === 2) {
        const y = y0 + ch * .36 + k * z * .06;
        pen.box(g, x, y0, cw, ch, 0, '#e4f1fb');
        for (const d of [-.72, -.25, .25, .72]) pen.line(g, [[cx + d * z, y - z * .1], [cx, y + z * .85]], '#7d8ba0', 1.2);
        g.beginPath(); g.arc(cx, y, z * .82, PI, 0); g.closePath(); g.fillStyle = '#e8705c'; g.fill();
        g.beginPath(); g.ellipse(cx, y, z * .3, z * .82, 0, PI, 0); g.closePath(); g.fillStyle = '#fff'; g.fill();
        pen.box(g, cx - z * .2, y + z * .8, z * .4, z * .36, 3, '#cf9a5b');
      }
      if (i === 3) { const q = cx + k * z * .2; for (let j = 0; j < 5; j++) pen.line(g, [[cx - z * (.95 - j * .4), fl + 4], [cx - z * (.72 - j * .4), fl + 4]], '#ef8f7b', small ? 3 : 5); pen.box(g, q - z * .4, fl - z * .62, z * .8, z * .62, 4, '#9a7bc0'); pen.box(g, q - z * .4, fl - z * .16, z * .8, z * .16, 3, '#83639f'); }
      g.restore();
      const px = small ? 13 : 16, two = small && pen.wide(g, n, px) > cw - 8, [a, b] = two ? [n.slice(0, n.indexOf(' ')), n.slice(n.indexOf(' ') + 1)] : [n];
      pen.box(g, x + 2, y0 + ch - (small ? 40 : 46), cw - 4, small ? 38 : 44, [0, 0, 10, 10], '#fff');
      if (two) { pen.text(g, a, cx, y0 + ch - 29, px, {halo: 0, w: 600}); pen.text(g, b, cx, y0 + ch - 13, px, {halo: 0, w: 600}); } else pen.text(g, a, cx, y0 + ch - (small ? 21 : 24), px, {halo: 0, w: 600});
    });
  };
  const home = {
    k: '길이', nick: '돌아가는 길의 마찰', s: {w: 1.5, f: 5}, b: {w: 1.5, f: 5}, act: 'w', cols: '1fr 1fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '돌아가는 폭', u: 'm', d: 1, min: 1, max: 2.5, step: .5, c: '#7a5fb0'},
      f: {i: 1, at: [0, 1], n: '바닥의 마찰력', u: 'N', min: 1, max: 10, step: 1, c: KIN, t: KINT},
      L: {at: [1, 0], n: '돌아간 길의 길이', u: 'm', c: '#7a5fb0', f: trip, fmt: v => trim(v), e: s => `4 + 2 × ${tint('#7a5fb0', trim(s.w))}`, plain: 1},
      Q: {at: [2, 0], n: '돌아간 길에서 잃은 에너지', u: 'J', c: HEAT, f: s => lost(s.f, trip(s)), e: s => `${tint(KINT, num(s.f) + ' N')} × ${tint('#7a5fb0', trim(trip(s)) + ' m')}`, plain: 1},
      S: {at: [2, 1], n: '곧은 길에서 잃은 에너지', u: 'J', c: HEAT, f: s => lost(s.f, LONG), e: s => `${tint(KINT, num(s.f) + ' N')} × 4 m`, plain: 1},
    },
    l: [['w', 'L'], ['L', 'Q', '긴 만큼 더 잃어요'], ['f', 'Q'], ['f', 'S', '1 m마다 이만큼']],
    steps: [
      {
        k: '예상', h: '빙 돌아서 같은 자리로 밀면<br>잃는 에너지도 같을까요?', p: '책 상자를 4 m 떨어진 곳으로 옮겨요. 한 사람은 곧게, 한 사람은 자는 강아지를 돌아서 7 m를 밀어요. 마찰력은 5 N이에요.',
        s: {w: 1.5, f: 5}, show: ['L'], fix: 1, ui: {wait: 1}, ask: ['둘이 똑같다', '돌아간 길이 더 크다', '돌아간 길이 더 작다'], ok: 1,
        a: {h: '돌아간 길에서<br>15 J을 더 잃어요', show: ['L', 'Q', 'S'], p: ['중력이라면 똑같았을 거예요. 마찰력은 지나온 길이만큼 에너지를 가져가요.', '맞아요. 두 곳은 같아도 마찰력은 지나온 길이만큼 에너지를 가져가요.', '더 오래 문질렀으니 더 많이 잃어요. 마찰력은 지나온 길이만큼 에너지를 가져가요.']},
        go: '중력과 무엇이 다를까요?',
      },
      {
        k: '1 m마다', h: '마찰은 1 m 갈 때마다<br>5 J씩 열로 바꿔요', p: '마찰력은 늘 가는 방향의 반대예요. 옆으로 틀어도, 되돌아도 계속 −로 일해요. 그래서 한 일은 <b>−f × 지나온 길이</b>예요.',
        s: {w: 1.5, f: 5}, lit: ['f', 'Q', 'S'], fix: ['w'],
      },
      {
        k: '돌아오기', h: '제자리로 돌아와도<br>0 J이 되지 않아요', p: '갈 때 20 J, 올 때 또 20 J을 잃어요. 길에 따라 일이 달라지는 힘이 <b>비보존력</b>이에요. 위치만 보고 에너지를 적을 수 없으니 마찰력에는 퍼텐셜 에너지가 없어요.',
        s: {w: 1.5, f: 5}, lit: ['f', 'S'], fix: 1, ui: {way: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(trip(s))} m를 돌아가면<br>${num(lost(s.f, trip(s)))} J을 잃어요`, p: ({s}) => `곧은 길보다 ${trim(2 * s.w)} m 더 가서 ${num(lost(s.f, 2 * s.w))} J을 더 잃어요. 폭과 마찰력을 바꿔 보세요.`, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '강아지를 한 바퀴 돌아<br>제자리로 왔어요', p: '가로 4 m, 세로 1.5 m인 네모 길로 상자를 밀었어요. 마찰력이 5 N이면 마찰력이 한 일은 얼마일까요?',
            s: {w: 1.5, f: 5}, show: [], fix: 1, keep: 1, lit: [], ui: {wait: 1, way: 2}, after: {wait: 0}, then: m => { m.t = 0; }, ask: ['0 J', '−35 J', '−55 J'], ok: 2,
            yes: '맞았어요. −55 J이에요', yp: '한 바퀴는 4 + 1.5 + 4 + 1.5 = 11 m예요. −5 × 11 = −55 J이에요. 제자리로 와도 지나온 길이는 0이 아니에요.',
            why: ['보존력이라면 0이에요. 마찰력은 지나온 길이를 봐야 해요.', '마지막에 돌아온 길이 빠졌어요.', ''],
          },
          {
            h: '퍼텐셜 에너지를<br>정할 수 있는 힘은 무엇일까요?', p: '한 바퀴 돌아 제자리로 왔을 때 한 일이 늘 0이 되는 힘을 찾아보세요.',
            s: {w: 1.5, f: 5}, show: [], fix: 1, keep: 1, lit: [], ui: {wait: 1, cards: 1}, after: {wait: 0}, ask: ['상자를 미는 손', '용수철의 힘', '공기 저항', '바닥의 마찰력'], ok: 1,
            yes: '맞았어요.<br>용수철의 힘은 보존력이에요', yp: '늘어나며 빼앗은 에너지를 줄어들며 그대로 돌려줘요. 그래서 늘어난 길이만으로 퍼텐셜 에너지 ½kx²을 적을 수 있어요.',
            why: ['손은 같은 두 곳 사이에서도 마음대로 다르게 일할 수 있어요.', '', '공기도 늘 가는 방향의 반대로 버텨요. 제자리로 와도 돌려주지 않아요.', '갈 때도 올 때도 에너지를 가져가기만 해요.'],
          },
          {
            h: '돌아간 길에서 꼭 48 J을<br>잃게 폭을 맞춰 보세요', p: '바닥을 바꿔서 마찰력이 6 N이 되었어요. 곧은 길은 4 m예요.',
            s: {w: 1, f: 6}, b: {w: 1, f: 6}, show: [], fix: ['f'], ui: {wait: 1, k: 1}, btn: '밀어 보기', throw: m => trip(m.s) / 2.2 + .3, after: {k: 0},
            ok: m => m.s.w === 2, yes: '맞았어요. 2 m예요', yp: '48 ÷ 6 = 8 m를 가야 해요. 4 m에 위아래로 2 m씩 더하면 8 m예요.',
            no: ({s}) => `${num(lost(6, trip(s)))} J을 잃었어요. ${trip(s) > 8 ? '길이 더 짧아야 해요.' : '길이 더 길어야 해요.'}`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m), [x, y] = G.P([2, m.s.w]); return [{id: 'w', x, y, r: m.small ? 30 : 40}]; },
    pull(m, id, x, y) { const G = geo2(m); m.set({w: clamp(round((G.P([0, 0])[1] - y) / G.z * 2) / 2, 1, 2.5)}, 'w'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo2(m), {z, P} = G;
      if (ui.cards) { pen.fade(g, 0, 0, w, h, '#e9eef8', '#f7f9fd'); veil(g, m, h, '249,250,253'); return pick(g, w, h, m); }
      room(g, w, h, m, G);
      const loop = [[0, 0], [0, s.w], [4, s.w], [4, 0]], line = [[0, LANE], [4, LANE]], go = 2.2;
      const R = ui.way === 1 ? [[0, LANE], [4, LANE], [4, 0], [0, 0]] : ui.way === 2 ? [...loop, [0, 0]] : loop, gapL = ui.way === 1 ? .55 : 0, L = M.lengthOf(R), T = L / go, t = clock(m, T), u = min(L, t * go);
      for (const p of ui.way ? [R] : [line, loop]) pen.line(g, p.map(P), '#b9c4d6', small ? 2 : 3, [6, 7]);
      const [cx, cy] = P([2, s.w / 2]);
      const [nx, ny] = P([2, s.w]);
      if (!(ui.way === 1)) dog(g, cx, cy, z * min(1.5, .92 + .42 * (s.w - 1)), m.t);
      else dog(g, ...P([2, .95]), z * 1.1, m.t);
      const who = (pts, u, c, hair) => {
        const q = M.along(pts, clamp(u, 0, M.lengthOf(pts)), 1), b = M.along(pts, clamp(u + .16, 0, M.lengthOf(pts)), 1), a = M.along(pts, clamp(u - .16, 0, M.lengthOf(pts)), 1);
        const [x, y] = P([q.x, q.y]);
        /* 처음에는 상자 왼쪽에 서 있다가 돌아서 민다 */
        pusher(g, x, y, z, pts === R && !ui.way && u < .5 ? -PI / 2 * (u / .5) : hypot(b.x - a.x, b.y - a.y) > 1e-6 ? atan2(-(b.y - a.y), b.x - a.x) : 0, c, hair, u * 7);
      };
      if (ui.way === 1) {
        /* 갈 때는 아랫길, 올 때는 윗길. 옮겨 서는 0.55 m 는 세지 않는다 */
        const back = [[4, 0], [0, 0]], T1 = 4 / go, T2 = T1 + .5, u1 = min(4, t * go), u2 = clamp((t - T2) * go * 1.35, 0, 4);
        warm(g, G, line, u1, s.f, small, fs); warm(g, G, back, u2, s.f, small, fs);
        if (u2 <= 0) who(line, u1, '#4c7fc4', '#4a372b'); else who(back, u2, '#4c7fc4', '#4a372b');
        if (u1 >= 4) pen.chip(g, '갈 때 −20 J', ...P([3.3, LANE]).map((v, i) => v + (i ? z * .02 : z * .95)), fs, {al: 'left', c: HEAT, W: w});
        if (u2 >= 3.99) pen.chip(g, '올 때 −20 J, 모두 −40 J', P([.4, 0])[0], P([0, .46])[1], fs, {al: 'left', c: HEAT, W: w});
        return;
      }
      if (ui.way === 2) {
        if (ui.wait !== 1) warm(g, G, R, u, s.f, small, fs);
        who(R, u, '#8a63b8', '#7a4a2a');
        if (ui.wait === 1) { pen.chip(g, '4 m', nx, ny - z * .34, fs, {c: WAY, W: w}); pen.chip(g, '1.5 m', P([4.3, s.w / 2])[0], cy, fs, {al: 'left', c: WAY, W: w}); }
        else if (t >= T) pen.chip(g, '−55 J', P([-.3, 0])[0], P([0, .75])[1], fs + 2, {al: 'right', c: HEAT, W: w});
        return;
      }
      const u0 = min(4, t * go);
      warm(g, G, line, u0, s.f, small, fs); warm(g, G, loop, u, s.f, small, fs);
      who(loop, u, '#8a63b8', '#7a4a2a'); who(line, u0, '#4c7fc4', '#4a372b');
      const X1 = P([4.42, 0])[0];
      if (t > 0 && u0 >= 4) pen.chip(g, `${num(s.f * 4)} J`, X1, P([0, LANE])[1], fs + (small ? 0 : 3), {al: 'left', c: HEAT, W: w});
      if (t > 0 && u >= L) pen.chip(g, `${num(s.f * L)} J`, X1, P([0, .05])[1], fs + (small ? 0 : 3), {al: 'left', c: HEAT, W: w});
      if (t <= 0) { pen.chip(g, '곧은 길 4 m', P([2, 0])[0], P([0, LANE])[1], fs, {c: '#2f5f9f', W: w}); if (!ui.k) pen.chip(g, `돌아가는 길 ${trim(L)} m`, nx, ny, fs, {c: '#6b4a9c', W: w}); }
      if (ui.k) pen.knob(g, nx, ny, '#7a5fb0', 'y', m.hot === 'w' || m.hold === 'w', small ? 10 : 13);
    },
  };

  /* ── 3. 눈 비탈: 배로 미끄러지는 펭귄 ── */
  const MP = 2, TH = 30, V0 = 2;
  const run = s => M.slide(MP, TH, s.h, V0, s.f), end = s => M.slideAt(MP, TH, s.h, V0, s.f, 99);
  const runT = s => { const q = run(s); return q.a < 1e-9 ? q.L / V0 : (sqrt(V0 * V0 + 2 * q.a * q.L) - V0) / q.a; };
  const geo3 = m => {
    const {w, h, A, small} = m, gw = small ? 114 : clamp((w - A.x0) * .3, 205, 250), yb = h - (small ? 24 : 66), xr = w - gw - (small ? 42 : 104), z = min((xr - A.x0 - (small ? 32 : 70)) / 5.2, (yb - A.y0 - (small ? 30 : 74)) / 3.35);
    return {gw, yb, xr, z, gx: w - gw + (small ? 4 : 10)};
  };
  const snow = (g, w, h, m, G) => {
    const {A, small, s} = m, {yb, xr, z} = G, W = w - A.x0, xt = xr - s.h / tan(TH * RAD) * z, yt = yb - s.h * z;
    pen.fade(g, 0, 0, w, h, '#f9d6dc', '#fdeee6', '#fff8f2');
    pen.dot(g, A.x0 + W * .66, A.y0 + (yb - A.y0) * .34, small ? 15 : 34, '#fff3dc');
    for (const [a, b, c, d] of [[.36, .4, '#ecc3d3', 1], [.6, .3, '#e3b4ca', .8], [.86, .46, '#ecc3d3', 1.15]]) {
      const x = A.x0 + W * a, y = yb - (yb - A.y0) * b * 1.15, q = W * .24 * d;
      pen.area(g, [[x - q, yb], [x, y], [x + q, yb]], c);
      pen.area(g, [[x - q * .2, y + (yb - y) * .2], [x, y], [x + q * .2, y + (yb - y) * .2], [x + q * .07, y + (yb - y) * .14], [x - q * .05, y + (yb - y) * .22]], '#fff8fa');
    }
    /* 눈 비탈 */
    pen.area(g, [[0, yt], [xt, yt], [xr, yb], [w, yb], [w, h], [0, h]], '#fff');
    const q = g.createLinearGradient(0, yt, 0, h); q.addColorStop(0, 'rgba(180,205,235,.12)'); q.addColorStop(1, 'rgba(180,205,235,.5)');
    pen.area(g, [[0, yt], [xt, yt], [xr, yb], [w, yb], [w, h], [0, h]], q);
    pen.line(g, [[A.x0 - 40, yt], [xt, yt], [xr, yb], [w, yb]], '#cfdef0', small ? 2 : 3);
    for (const [a, b] of [[.35, .5], [.7, .62], [.15, .3]]) { const X = mix(xt, xr, a) - z * .7, Y = mix(yt, yb, a) + z * (.5 + b); if (Y < h - 8) pen.line(g, [[X, Y], [X + z * .5, Y + z * .04]], '#d6e3f2', small ? 2 : 4); }
    veil(g, m, h, '255,250,248');
  };
  const penguin = (g, x, y, z, a, t) => at(g, x, y, z, a, () => {
    oval(g, 0, 0, .5, .05, 'rgba(60,80,120,.18)');
    for (const d of [-.02, .06]) pen.area(g, [[-.46, -.14 + d], [-.66, -.2 + d], [-.63, -.08 + d]], '#f0962c');
    oval(g, -.02, -.19, .5, .185, '#2f3d57');
    oval(g, .05, -.12, .42, .12, '#fff');
    pen.area(g, [[.02, -.25], [-.34, -.44 + sin(t * 9) * .03], [-.2, -.22]], '#24304a');
    pen.dot(g, .45, -.3, .155, '#2f3d57'); oval(g, .5, -.265, .1, .095, '#fff');
    pen.area(g, [[.57, -.33], [.72, -.27], [.57, -.235]], '#f0962c');
    pen.dot(g, .5, -.33, .024, '#1d2636'); pen.dot(g, .47, -.245, .026, '#f6b9b0');
  });
  /* 처음 에너지를 셋으로 나눈 막대: 아래부터 운동 에너지, 퍼텐셜 에너지, 열 */
  const tower = (g, m, G, q) => {
    const {small, fs, A} = m, {gx, yb} = G, bw = small ? 26 : 54, k = (yb - A.y0 - (small ? 26 : 46)) / 64, x = gx + (small ? 0 : 6), lab = [];
    card(g, x - (small ? 6 : 18), A.y0 + (small ? 0 : 6), G.gw - (small ? 6 : 16), yb - A.y0 + (small ? 12 : 22));
    const E0 = q.E0 * k;
    pen.box(g, x, yb - E0, bw, E0, 4, '#e9edf2');
    let y = yb;
    for (const [n, v, c, tc] of [['운동', q.K, '#f3a765', KINT], ['퍼텐셜', q.U, '#86abe6', POS], ['열', q.Q, '#ee9585', HEAT]]) {
      const l = v * k;
      if (l > .4) pen.box(g, x, y - l, bw, l, 0, c);
      if (n === '열' && l > 3) { g.save(); g.beginPath(); g.rect(x, y - l, bw, l); g.clip(); for (let i = -bw; i < l + bw; i += small ? 7 : 11) pen.line(g, [[x, y - l + i + bw], [x + bw, y - l + i]], 'rgba(194,58,43,.45)', small ? 1.6 : 2.6); g.restore(); }
      lab.push([`${n} ${num(v)} J`, y - l / 2, tc, v]);
      y -= l;
    }
    if (q.Q > .5) { const ye = yb - (q.K + q.U) * k; pen.line(g, [[x - (small ? 3 : 8), ye], [x + bw + (small ? 3 : 8), ye]], '#33414f', small ? 2 : 3); }
    /* 이름이 겹치지 않게 벌린다 */
    const gap = small ? 19 : 28;
    for (let i = 1; i < 3; i++) lab[i][1] = min(lab[i][1], lab[i - 1][1] - gap);
    const over = A.y0 + (small ? 14 : 24) - lab[2][1];
    if (over > 0) { lab[2][1] += over; for (let i = 1; i >= 0; i--) lab[i][1] = max(lab[i][1], lab[i + 1][1] + gap); }
    for (const [n, yy, c, v] of lab) if (v > .4 || n[0] !== '열') pen.text(g, n, x + bw + (small ? 7 : 16), yy, small ? 13 : 17, {al: 'left', c, halo: 0, w: 600});
  };
  const slope = {
    k: '열', nick: '눈 비탈의 펭귄', s: {f: 4, h: 3}, b: {f: 4, h: 3}, act: 'f', cols: '1fr 1.25fr 1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '눈의 마찰력', u: 'N', min: 0, max: 10, step: 1, c: HEAT},
      h: {i: 1, at: [0, 1], n: '비탈의 높이', u: 'm', d: 1, min: 1, max: 3, step: .5, c: POS},
      Q: {at: [1, 0], n: '열이 된 에너지', u: 'J', c: HEAT, f: s => end(s).Q, e: s => `${tint(HEAT, num(s.f) + ' N')} × ${trim(2 * s.h)} m`, hi: () => 62},
      U: {at: [1, 1], n: '줄어든 퍼텐셜 에너지', u: 'J', c: POS, f: s => -end(s).dU, e: s => `20 N × ${tint(POS, trim(s.h) + ' m')}`, plain: 1},
      K: {at: [2, .5], n: '바닥에서의 운동 에너지', u: 'J', c: KIN, t: KINT, tag: () => '', f: s => end(s).K, e: s => `처음 4 + ${tint(POS, num(-end(s).dU))} − ${tint(HEAT, num(end(s).Q))}`, plain: 1},
    },
    l: [['f', 'Q', '비탈 길이만큼'], ['h', 'U'], ['Q', 'K', '빼요'], ['U', 'K', '더해요']],
    steps: [
      {
        k: '예상', h: '등속으로 내려오면 역학적<br>에너지는 어떻게 될까요?', p: '2 kg 펭귄이 2 m/s를 지키며 높이 3 m인 비탈을 내려와요. 역학적 에너지는 운동 에너지와 퍼텐셜 에너지의 합이에요.',
        s: {f: 10, h: 3}, show: [], fix: 1, ui: {wait: 1}, ask: ['그대로다', '줄어든다', '늘어난다'], ok: 1,
        a: {h: '60 J이 줄고<br>모두 열이 돼요', show: ['Q', 'U', 'K'], p: ['그대로인 것은 운동 에너지뿐이에요. 높이가 낮아진 몫은 어디로 갔는지 막대를 보세요.', '맞아요. 운동 에너지는 그대로인데 높이의 몫만 줄어요. 그만큼 눈이 따뜻해져요.', '운동 에너지는 그대로이고 높이의 몫은 줄어요. 둘을 더하면 줄어들어요.']},
        go: '마찰이 없을 때부터 볼까요?',
      },
      {
        k: '마찰 없이', h: '마찰이 없으면<br>더한 값이 그대로예요', p: '퍼텐셜 에너지 60 J이 모두 운동 에너지로 옮겨 가요. 처음 4 J과 더해 바닥에서도 64 J이에요. 보존력인 중력만 일하면 역학적 에너지가 보존돼요.',
        s: {f: 0, h: 3}, show: ['Q', 'U', 'K'], lit: ['h', 'U', 'K'], fix: ['f'],
      },
      {
        k: '열', h: '마찰력이 일한 만큼<br>역학적 에너지가 줄어요', p: '4 N으로 6 m를 문질러 24 J이 열이 돼요. 바닥에는 40 J만 남아요. 비보존력이 한 일이 곧 역학적 에너지의 변화예요. <b>W비보존 = ΔEk + ΔEp</b>',
        s: {f: 4, h: 3}, lit: ['f', 'Q', 'K'], ui: {q: 1},
      },
      {
        k: '등속', h: '마찰력이 10 N이면<br>빨라지지 않고 내려와요', p: '비탈 쪽으로 끄는 힘 20 × ½ = 10 N과 비겨요. 속력이 일정해도 마찰은 있어요. 운동 에너지가 그대로이니 줄어든 60 J이 모두 열이 돼요.',
        s: {f: 10, h: 3}, lit: ['f', 'Q', 'U', 'K'], fix: ['h'], ui: {q: 1, F: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = end(s); return s.f === 0 ? '마찰이 없으면<br>역학적 에너지는 그대로예요' : s.f === 10 ? `등속이면 줄어든 ${num(-q.dU)} J이<br>모두 열이 돼요` : `${num(q.Q)} J은 열이 되고<br>${num(q.K)} J은 속력으로 남아요`; },
        p: '마찰력과 높이를 바꿔 보세요. 세 가지를 모두 더하면 언제나 처음 값이에요.', ui: {q: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '높이 2.5 m를 일정한 속력으로<br>내려왔어요', p: '2 kg 펭귄이 비탈을 내려오는 동안 마찰력이 한 일은 얼마일까요?',
            s: {f: 10, h: 2.5}, b: {f: 10, h: 2.5}, show: [], fix: 1, ui: {wait: 1, mum: 1}, after: {wait: 0, q: 1, mum: 0}, then: m => { m.t = 0; }, ask: ['0 J', '−50 J', '비탈의 길이를 알아야 한다'], ok: 1,
            yes: '맞았어요. −50 J이에요', yp: '운동 에너지는 그대로이고 퍼텐셜 에너지가 20 × 2.5 = 50 J 줄었어요. 그만큼이 마찰력이 한 일이에요. 10 N × 5 m로 확인해도 같아요.',
            why: ['속력이 일정하다고 마찰이 없는 것은 아니에요. 높이의 몫이 어디로 갔을까요?', '', '길이를 몰라도 돼요. 에너지가 얼마나 줄었는지 먼저 세어 보세요.'],
          },
          {
            h: '마찰력이 3 N이면 바닥에서<br>운동 에너지는 얼마일까요?', p: '2 kg 펭귄이 2 m/s로 출발해요. 높이는 3 m, 비탈의 길이는 6 m예요.',
            s: {f: 3, h: 3}, b: {f: 3, h: 3}, show: [], fix: 1, ui: {wait: 1, mum: 1}, after: {wait: 0, q: 1, mum: 0}, then: m => { m.t = 0; }, ask: ['42 J', '46 J', '64 J'], ok: 1,
            yes: '맞았어요. 46 J이에요', yp: '처음 역학적 에너지 4 + 60 = 64 J에서 3 × 6 = 18 J이 열로 빠져나가요.',
            why: ['펭귄은 처음에도 움직이고 있었어요.', '', '마찰력이 한 일을 빼지 않았어요.'],
          },
          {
            h: '바닥에서 운동 에너지가<br>꼭 28 J이 되게 해 보세요', p: '비탈의 높이는 3 m, 길이는 6 m예요. 눈의 마찰력을 바꿀 수 있어요.',
            s: {f: 2, h: 3}, b: {f: 2, h: 3}, show: [], fix: ['h'], ui: {wait: 1, mum: 1}, btn: '미끄러지기', throw: m => runT(m.s) / .75 + .3, after: {q: 1, mum: 0},
            ok: m => m.s.f === 6, yes: '맞았어요. 6 N이에요', yp: '64 J에서 28 J만 남기려면 36 J을 열로 보내야 해요. 36 ÷ 6 = 6 N이에요.',
            no: ({s}) => `${num(end(s).K)} J이 남았어요. ${end(s).K > 28 ? '열로 더 보내야 해요.' : '열로 덜 보내야 해요.'}`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo3(m), {yb, xr, z} = G, q = run(s), cs = cos(TH * RAD), sn = .5, xt = xr - s.h / tan(TH * RAD) * z, yt = yb - s.h * z;
      snow(g, w, h, m, G);
      const T = runT(s), t = clock(m, T, .75), d = min(q.L, V0 * t + q.a * t * t / 2), S = M.slideAt(MP, TH, s.h, V0, s.f, d), P = u => [xt + u * cs * z, yt + u * sn * z];
      /* 문지른 자리: 1 m 마다 f 만큼 */
      if (s.f > 0 && d > .02 && !ui.mum) {
        const W = (small ? 2 : 4) + s.f * (small ? .55 : 1.3);
        for (let i = 0; i < d; i++) { const a = P(i + .04), b = P(min(d, i + .96)), o = W / 2 + 1; pen.line(g, [[a[0] - sn * o, a[1] + cs * o], [b[0] - sn * o, b[1] + cs * o]], '#f19a89', W); if (ui.q && i + 1 <= d + 1e-6) { const c = P(i + .5), l = W + (small ? 9 : 17); pen.text(g, `${num(s.f)} J`, c[0] - sn * l, c[1] + cs * l, small ? 13 : fs, {c: '#a62b1c', w: 600, halo: 0}); } }
      }
      const sx = xt - (small ? 8 : 26);
      pen.span(g, sx, yt, sx, yb, POS, 2.2, small ? 4 : 6);
      pen.line(g, [[sx, yb], [xr, yb]], '#b9cbe2', 1.6, [6, 6]);
      pen.chip(g, `${trim(s.h)} m`, sx, mix(yt, yb, .62), small ? 13 : fs, {c: POS, W: w});
      const p = P(d), zz = z * (small ? 1.15 : 1);
      penguin(g, p[0] + (d >= q.L - 1e-6 ? zz * .3 : 0), p[1], zz, d >= q.L - 1e-6 ? 0 : TH * RAD, d < q.L ? m.t : 0);
      if (ui.F && d < q.L) {
        const c = [p[0] + sn * zz * .22, p[1] - cs * zz * .22], l = small ? 34 : 84, a = [c[0] + cs * zz * .72, c[1] + sn * zz * .72], b = [c[0] - cs * zz * .62, c[1] - sn * zz * .62];
        const lr = max(0, min(l, (w - G.gw - 8 - a[0]) / cs)); pen.arrow(g, ...a, a[0] + cs * lr, a[1] + sn * lr, POS, small ? 4 : 6.5); pen.arrow(g, ...b, b[0] - cs * l, b[1] - sn * l, HEAT, small ? 4 : 6.5);
        pen.chip(g, '10 N', a[0] + cs * l * .7 + (small ? 10 : 18), a[1] + sn * l * .7 - (small ? 14 : 24), fs, {al: 'left', c: POS, W: w - G.gw}); pen.chip(g, '마찰력 10 N', b[0] - cs * l * .5, b[1] - sn * l * .5 - (small ? 18 : 32), fs, {c: HEAT, W: w});
      }
      if (!ui.F) pen.chip(g, `${num(S.v, 1)} m/s`, p[0] + (small ? 6 : 24), p[1] - zz * .72 - (small ? 8 : 14), fs, {c: KINT, W: w});
      if (!ui.mum) tower(g, m, G, S);
    },
  };

  /* ── 4. 줄로 끌어올리는 바구니 ── */
  const lifted = s => (s.v > 0 ? M.lift(1, s.h, 0, s.v) : {F: 10, W: 10 * s.h, dU: 10 * s.h, dK: 0, Wg: -10 * s.h}), CREEP = .8;
  const upT = s => (s.v > 0 ? M.liftTime(s.h, 0, s.v) : s.h / CREEP);
  const upAt = (s, t) => { if (s.v > 0) return M.liftAt(1, s.h, 0, s.v, t); const y = min(s.h, CREEP * t); return {y, v: t > 0 && y < s.h ? CREEP : 0, K: 0, U: 10 * y, WF: 10 * y}; };
  const geo4 = m => { const {h, A, small} = m, yg = h - (small ? 12 : 40), z = (yg - A.y0 - (small ? 4 : 10)) / 4.95; return {yg, z, Y: v => yg - v * z}; };
  const house = (g, w, h, m, G) => {
    const {A, small} = m, {z, Y, yg} = G, W = w - A.x0;
    pen.fade(g, 0, 0, w, h, '#fdeec4', '#fff6de');
    for (let r = 0; r < 12; r++) for (let i = 0; i < 4; i++) { const x = A.x0 + W * ((i * .27 + r * .37) % 1), y = Y(4.8 - r * .42); if (y < yg - 6) pen.box(g, x, y, z * .34, z * .1, 2, '#f8e3ae'); }
    /* 창과 화분 */
    for (const x of [.13, .87]) {
      const X = A.x0 + W * x, a = z * .42;
      pen.box(g, X - a, Y(2.3), a * 2, z * 1.15, 3, '#fff'); pen.box(g, X - a + z * .06, Y(2.24), a * 2 - z * .12, z * 1.03, 2, '#bfe0f2'); pen.line(g, [[X, Y(2.24)], [X, Y(1.21)]], '#fff', z * .05); pen.line(g, [[X - a, Y(1.75)], [X + a, Y(1.75)]], '#fff', z * .05);
      for (const d of [-1, 1]) { pen.box(g, d < 0 ? X - a - z * .3 : X + a + z * .02, Y(2.32), z * .28, z * 1.2, 2, '#5f8fc9'); for (let i = 0; i < 5; i++) pen.line(g, [[(d < 0 ? X - a - z * .26 : X + a + z * .06), Y(2.18 - i * .22)], [(d < 0 ? X - a - z * .06 : X + a + z * .26), Y(2.18 - i * .22)]], '#4d7ab3', z * .025); }
      pen.box(g, X - a, Y(1.13), a * 2, z * .16, 3, '#c56b4a');
      for (let i = 0; i < 5; i++) { pen.dot(g, X - a + z * (.1 + i * .16), Y(1.2), z * .1, '#6fae7c'); pen.dot(g, X - a + z * (.1 + i * .16), Y(1.27), z * .055, i % 2 ? '#e8637a' : '#f5a3b1'); }
    }
    pen.box(g, 0, yg, w, h, 0, '#eadfce'); pen.box(g, 0, yg, w, small ? 2 : 4, 0, '#d8c9b2');
    veil(g, m, h, '255,250,238');
  };
  const person = (g, x, y, z, top, hair, u) => at(g, x, y, z, 0, () => {
    const sk = '#efc4a0', sh = [.02, -1.34];
    pen.line(g, [[-.06, -.8], [-.08, 0]], '#3b5069', .15); pen.line(g, [[.04, -.8], [.06, 0]], '#2f4258', .15);
    pen.line(g, [[-.02, -.8], [.01, -1.26]], top, .28);
    pen.line(g, [[.02, -1.36], [.04, -1.46]], '#e3b48e', .09); pen.dot(g, .06, -1.56, .118, sk);
    g.beginPath(); g.arc(.045, -1.58, .128, PI * .7, PI * 1.9); g.closePath(); g.fillStyle = hair; g.fill(); pen.dot(g, -.07, -1.52, .07, hair);
    pen.dot(g, .125, -1.565, .016, '#26313b');
    for (const k of [0, .5]) { const q = (u + k) % 1, t = [.44, -1.32 + q * .34], e = joint(sh, t, .27, .27, 1); pen.line(g, [sh, e], top, .1); pen.line(g, [e, t], sk, .075); pen.dot(g, ...t, .052, sk); }
  });
  const basket = (g, x, y, z, grey) => at(g, x, y, z, 0, () => {
    g.beginPath(); g.moveTo(-.24, -.3); g.quadraticCurveTo(0, -.72, .24, -.3); g.strokeStyle = grey ? '#8d98a4' : '#8a5a2c'; g.lineWidth = .035; g.stroke();
    if (!grey) { pen.line(g, [[-.1, -.3], [-.2, -.58]], '#d99a4e', .09); pen.dot(g, .02, -.33, .09, '#d6453a'); pen.dot(g, .15, -.32, .085, '#8bbf5a'); } else { pen.line(g, [[-.1, -.3], [-.2, -.58]], '#b3bcc5', .09); pen.dot(g, .02, -.33, .09, '#aab4be'); pen.dot(g, .15, -.32, .085, '#bcc5cd'); }
    pen.area(g, [[-.28, -.32], [.28, -.32], [.22, 0], [-.22, 0]], grey ? '#a5afb9' : '#c98d4b');
    for (const v of [-.24, -.15, -.06]) pen.line(g, [[-.26 + (v + .32) * .18, v], [.26 - (v + .32) * .18, v]], grey ? '#8d98a4' : '#a86f33', .025);
    pen.line(g, [[-.29, -.32], [.29, -.32]], grey ? '#8d98a4' : '#a86f33', .05);
  });
  /* 중력을 적는 세 가지 장부 */
  const books = (g, w, h, m) => {
    const {A, small, fs, s} = m, q = lifted(s), W = w - A.x0, x0 = A.x0 + (small ? 8 : 24), cw = W - (small ? 16 : 60), y0 = A.y0 + (small ? 0 : 6), ch = h - y0 - (small ? 8 : 20), top = small ? 26 : 50, bot = small ? 26 : 50, k = (ch - top - bot) / q.double, bw = small ? 62 : 128, base = y0 + ch - bot, px = small ? 13 : fs;
    card(g, x0, y0, cw, ch);
    [['일로 적으면', [['속력 8 J', 8, '#f3a765'], ['중력의 일 20 J', 20, '#86abe6']]], ['퍼텐셜로 적으면', [['속력 8 J', 8, '#f3a765'], ['퍼텐셜 20 J', 20, '#86abe6']]], ['둘 다 적으면', [['속력 8 J', 8, '#f3a765'], ['퍼텐셜 20 J', 20, '#86abe6'], ['중력의 일 20 J', 20, '#e9a297']]]].forEach(([n, rows, ], i) => {
      const cx = x0 + cw * (i + .5) / 3, sum = rows.reduce((a, r) => a + r[1], 0);
      let y = base;
      for (const [t, v, c] of rows) { const l = v * k; pen.box(g, cx - bw / 2, y - l + 1, bw, l - 2, small ? 3 : 6, c); const short = pen.wide(g, t, px) > bw - 6; if (short && l > px * 2.3) { const j = t.lastIndexOf(' ', t.length - 3); pen.text(g, t.slice(0, j), cx, y - l / 2 - px * .62, px, {halo: 0, c: '#1f2c3a', w: 600}); pen.text(g, t.slice(j + 1), cx, y - l / 2 + px * .62, px, {halo: 0, c: '#1f2c3a', w: 600}); } else pen.text(g, short ? t.replace(/^.* (?=\d)/, '') : t, cx, y - l / 2, px, {halo: 0, c: '#1f2c3a', w: 600}); y -= l; }
      pen.text(g, `${num(sum)} J`, cx, y - (small ? 12 : 20), small ? 15 : 22, {halo: 0, c: i < 2 ? HAND : HEAT, w: 700});
      if (i === 2) pen.line(g, [[cx - (small ? 19 : 30), y - (small ? 12 : 20)], [cx + (small ? 19 : 30), y - (small ? 12 : 20)]], HEAT, small ? 1.8 : 2.6);
      pen.text(g, n, cx, base + (small ? 13 : 25), px, {halo: 0, c: i < 2 ? '#33414f' : HEAT, w: 600});
    });
    pen.line(g, [[x0 + 12, base], [x0 + cw - 12, base]], '#c9d2da', 1.6);
  };
  /* 세 문장을 떠올리게 하는 그림 */
  const trio = (g, w, h, m) => {
    const {A, small, t} = m, W = w - A.x0, gap = small ? 6 : 18, cw = (W - (small ? 16 : 60) - gap * 2) / 3, ch = min(h - A.y0 - (small ? 12 : 60), cw * 1.15), x0 = A.x0 + (small ? 8 : 24), y0 = A.y0 + (h - A.y0 - ch) / 2, u = still ? .6 : t * .4 % 1;
    pen.fade(g, 0, 0, w, h, '#eef1f8', '#f9fafd'); veil(g, m, h, '249,250,253');
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (cw + gap), z = cw / 4;
      card(g, x, y0, cw, ch, m.ui.wait === 0 && i === 2 ? HEAT : 0);
      g.save(); g.beginPath(); g.roundRect(x, y0, cw, ch, 12); g.clip();
      const cy = y0 + ch / 2;
      if (i === 0) {
        const p = Array.from({length: 41}, (_, j) => { const q = j / 40; return [x + cw * (.14 + .72 * q), cy - ch * .26 + ch * (.8 * q - .3 * q * q * q) + sin(q * PI) * ch * .08]; }), a = p[0], b = p[40], q = p[floor(u * 40)];
        pen.line(g, [[a[0] - 8, a[1]], [x + cw - 8, a[1]]], '#9fb3da', 1.4, [5, 5]); pen.line(g, [[x + 8, b[1]], [b[0] + 8, b[1]]], '#9fb3da', 1.4, [5, 5]);
        rail(g, p, COL[2], small); pen.arrow(g, x + cw * .88, a[1] + 2, x + cw * .88, b[1] - 2, POS, small ? 3 : 5); pen.ball(g, q[0] + 2, q[1] - (small ? 6 : 12), small ? 5 : 10, COL[1]);
      }
      if (i === 1) {
        const R = [[0, 0], [0, 1.5], [2.4, 1.5], [2.4, 0]], q = M.along(R, u * 5.4, 1), Z = cw / 4.4, P2 = ([a, b]) => [x + cw * .22 + a * Z, cy + Z * .75 - b * Z];
        pen.line(g, R.map(P2), '#cdd5e2', small ? 1.6 : 3, [6, 6]);
        const done = [R[0]]; let acc = 0; for (let j = 1; j < 4; j++) { const l = hypot(R[j][0] - R[j - 1][0], R[j][1] - R[j - 1][1]); if (acc + l < u * 5.4) done.push(R[j]); acc += l; } done.push([q.x, q.y]);
        pen.line(g, done.map(P2), '#f3a491', small ? 7 : 16); pusher(g, ...P2([q.x, q.y]), Z * .95, atan2(-q.ty, q.tx), '#8a63b8', '#7a4a2a', u * 30);
      }
      if (i === 2) {
        const a = [x, cy - ch * .2], b = [x + cw * .86, cy + ch * .3], k = atan2(b[1] - a[1], b[0] - a[0]);
        pen.box(g, x, y0, cw, ch, 0, '#fbe3e2'); pen.area(g, [a, b, [x + cw, b[1]], [x + cw, y0 + ch], [x, y0 + ch]], '#fff'); pen.line(g, [a, b, [x + cw, b[1]]], '#cfdef0', 2);
        const q = .18 + u * .62; pen.line(g, [[mix(a[0], b[0], .1), mix(a[1], b[1], .1) + 3], [mix(a[0], b[0], q), mix(a[1], b[1], q) + 3]], '#f19a89', small ? 3.4 : 7);
        penguin(g, mix(a[0], b[0], q), mix(a[1], b[1], q), z * 1.15, k, t); pen.chip(g, '등속', x + cw * .72, y0 + ch * .2, small ? 13 : 16, {c: KINT, W: w});
      }
      g.restore();
    }
  };
  const haul = {
    k: '손', nick: '손으로 끌어올리는 바구니', s: {h: 2, v: 4}, b: {h: 2, v: 4}, act: 'v', cols: '1fr 1.2fr 1fr',
    n: {
      h: {i: 1, at: [0, 0], n: '올린 높이', u: 'm', d: 1, min: 1, max: 3, step: .5, c: POS},
      v: {i: 1, at: [0, 1], n: '다 올랐을 때의 속력', u: 'm/s', min: 0, max: 4, step: 1, c: KIN, t: KINT},
      U: {at: [1, 0], n: '늘어난 퍼텐셜 에너지', u: 'J', c: POS, f: s => lifted(s).dU, e: s => `10 N × ${tint(POS, trim(s.h) + ' m')}`, plain: 1},
      K: {at: [1, 1], n: '늘어난 운동 에너지', u: 'J', c: KIN, t: KINT, f: s => lifted(s).dK, fmt: v => trim(v), e: s => `½ × 1 kg × (${tint(KINT, num(s.v) + ' m/s')})²`, plain: 1},
      W: {at: [2, .5], n: '손이 한 일', u: 'J', c: HAND, f: s => lifted(s).W, fmt: v => trim(v), e: s => `${tint(POS, trim(lifted(s).dU))} + ${tint(KINT, trim(lifted(s).dK))}`, plain: 1},
    },
    l: [['h', 'U'], ['v', 'K'], ['U', 'W', '더해요'], ['K', 'W', '더해요']],
    steps: [
      {
        k: '예상', h: '천천히 올릴 때와 빠르게 올릴 때<br>손이 한 일은 같을까요?', p: '1 kg 바구니를 똑같이 2 m 올려요. 한 사람은 아주 천천히, 한 사람은 끝에서 4 m/s가 되도록 당겨요.',
        s: {h: 2, v: 4}, show: [], fix: 1, ui: {wait: 1, two: 1}, ask: ['둘이 똑같다', '빠르게 올릴 때 더 크다', '천천히 올릴 때 더 크다'], ok: 1,
        a: {h: '빠르게 올린 손이<br>8 J을 더 넣었어요', show: ['U', 'K', 'W'], ui: {two: 1}, p: ['높이의 몫은 똑같아요. 빠르게 올린 바구니에는 속력의 몫이 더 들어 있어요.', '맞아요. 높이의 몫은 같고, 빠르게 올린 바구니에는 속력의 몫이 더 들어 있어요.', '오래 당겼어도 거리는 같고 힘은 더 작아요. 높이의 몫은 같고 속력의 몫이 없어요.']},
        go: '하나씩 나누어 볼까요?',
      },
      {
        k: '높이', h: '높이 올린 만큼<br>퍼텐셜 에너지가 늘어요', p: '아주 천천히, 일정한 빠르기로 올리면 손은 무게 10 N만큼만 당겨요. 2 m 동안 한 일 20 J이 모두 높이의 몫이 돼요.',
        s: {h: 2, v: 0}, b: {h: 2, v: 0}, show: ['U'], lit: ['h', 'U'], fix: ['v'],
      },
      {
        k: '속력', h: '빨라진 만큼<br>운동 에너지도 늘어요', p: '4 m/s까지 빨라지면 8 J이 더 들어요. 손의 힘도 비보존력이에요. 손이 한 일만큼 역학적 에너지가 늘어요. <b>W손 = ΔEk + ΔEp</b>',
        s: {h: 2, v: 4}, show: ['U', 'K', 'W'], lit: ['v', 'K', 'W'], fix: ['h'],
      },
      {
        k: '한 번만', h: '중력은 일과 퍼텐셜 에너지 중<br>한 곳에만 적어요', p: '중력이 빼앗은 일 20 J으로 적거나, 늘어난 퍼텐셜 에너지 20 J으로 적어요. 둘 다 적으면 중력을 두 번 세어 48 J이 나와요.',
        s: {h: 2, v: 4}, lit: ['U', 'W'], fix: 1, ui: {book: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = lifted(s); return s.v === 0 ? `천천히 올리면 ${num(q.W)} J이<br>모두 높이의 몫이에요` : `${num(q.dU)} J에 속력의 몫을 더해<br>손이 ${trim(q.W)} J을 넣어요`; }, p: '높이와 속력을 바꿔 보세요. 속력 0은 아주 천천히 올리는 거예요. 같은 빠르기로만 올리면 손이 한 일이 높이의 몫과 같아요.',
      },
      {
        k: '문제', tasks: [
          {
            h: '3 m를 올려 2 m/s가 되었어요.<br>손이 한 일은 얼마일까요?', p: '멈춰 있던 1 kg 바구니예요. 무게는 10 N이에요.',
            s: {h: 3, v: 2}, b: {h: 3, v: 2}, show: [], fix: 1, ui: {wait: 1}, after: {wait: 0}, then: m => { m.t = 0; }, ask: ['30 J', '32 J', '62 J'], ok: 1,
            yes: '맞았어요. 32 J이에요', yp: '높이의 몫 30 J에 속력의 몫 ½ × 1 × 2² = 2 J을 더해요. 줄 양 끝에 추를 걸면 한쪽 추가 잃은 에너지가 이렇게 줄을 거쳐 다른 추로 넘어가요.',
            why: ['높이의 몫만 세었어요. 바구니는 처음보다 빨라졌어요.', '', '중력을 일로도, 퍼텐셜 에너지로도 세었어요.'],
          },
          {
            h: '세 문장 가운데<br>틀린 것은 무엇일까요?', p: '마찰 없이 구르는 구슬, 바닥에서 미는 상자, 비탈을 등속으로 내려오는 펭귄이에요.',
            s: {h: 2, v: 4}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, trio: 1}, after: {wait: 0}, ask: ['중력이 구슬에 한 일은 높이차로 정해진다', '상자는 돌아갈수록 에너지를 더 잃는다', '펭귄의 역학적 에너지는 보존된다'], ok: 2,
            yes: '맞았어요. 펭귄의 역학적<br>에너지는 줄어요', yp: '등속이라 운동 에너지는 그대로인데 퍼텐셜 에너지가 줄어요. 줄어든 만큼 마찰 때문에 열이 돼요.',
            why: ['맞는 말이에요. 세 구슬은 길이 달라도 일이 같았어요.', '맞는 말이에요. 강아지를 돌아간 상자가 더 많이 잃었어요.', ''],
          },
          {
            h: '손이 한 일이 꼭 17 J이 되게<br>바구니를 올려 보세요', p: '높이와 속력을 모두 바꿀 수 있어요. 바구니는 1 kg이에요.',
            s: {h: 3, v: 2}, b: {h: 3, v: 2}, act: 'h', show: [], ui: {wait: 1}, btn: '끌어올리기', throw: m => upT(m.s) / rate(m.s) + .3,
            ok: m => abs(lifted(m.s).W - 17) < .01, yes: '맞았어요.<br>1.5 m, 2 m/s예요', yp: '높이의 몫 15 J에 속력의 몫 2 J을 더하면 17 J이에요.',
            no: ({s}) => `${trim(lifted(s).W)} J이었어요. 높이로 17 J에 가깝게 맞추고, 남은 몫을 속력으로 채워 보세요.`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.trio) return trio(g, w, h, m);
      const G = geo4(m), {z, Y, yg} = G, W = w - A.x0;
      house(g, w, h, m, G);
      if (ui.book) return books(g, w, h, m);
      const list = ui.two ? [[{h: s.h, v: 0}, .36, 1], [s, .74, 0]] : [[s, .54, 0]], T = max(...list.map(q => upT(q[0]) / rate(q[0]))), t = clock(m, T), fl = 3.15, half = z * (ui.two ? (W * .19 / z + .95) : .95), mid = A.x0 + W * (ui.two ? .55 : .54);
      /* 발코니 문 */
      pen.box(g, mid - z * .5, Y(fl + 1.72), z, z * 1.72, [z * .1, z * .1, 0, 0], '#fff'); pen.box(g, mid - z * .42, Y(fl + 1.64), z * .84, z * 1.64, 2, '#9cc6e0'); pen.line(g, [[mid, Y(fl + 1.64)], [mid, Y(fl)]], '#fff', z * .06);
      const st = list.map(([q, x, grey]) => ({q, X: A.x0 + W * x, grey, S: upAt(q, min(upT(q), t * rate(q)))}));
      for (const {X, S, grey} of st) person(g, X - z * .44, Y(fl), z, grey ? '#8f9aa6' : '#d9573f', grey ? '#6a5a4c' : '#4a372b', S.y / .34);
      pen.box(g, mid - half, Y(fl), half * 2, z * .16, 3, '#d9c39a'); pen.box(g, mid - half, Y(fl) + z * .16, half * 2, z * .05, 2, '#c4ab7c');
      for (let x = mid - half + z * .08; x < mid + half; x += z * .16) pen.line(g, [[x, Y(fl)], [x, Y(fl + .86)]], '#5f6f80', max(1.2, z * .02));
      pen.box(g, mid - half - z * .04, Y(fl + .92), half * 2 + z * .08, z * .08, 3, '#46566a');
      for (const {q, X, grey, S} of st) {
        const y = Y(S.y), bw = small ? 17 : 38, bx = X - z * (ui.two ? 1 : 1.5) - bw / 2, hu = S.U / 10 * z, hk = S.K / 10 * z, done = S.y >= q.h - 1e-6 && t > 0;
        pen.line(g, [[X, Y(fl + 1.0)], [X, y - z * .5]], '#8a7a5c', small ? 1.6 : 2.6); pen.dot(g, X, Y(fl + .98), z * .05, '#33414f');
        basket(g, X, y, z, grey);
        if (!grey) { const rx = X + z * (ui.two ? .5 : .78); pen.line(g, [[X - z * .1, Y(q.h)], [rx + z * .1, Y(q.h)]], '#7fa4e2', 1.6, [6, 6]); pen.span(g, rx, yg, rx, Y(q.h), POS, 2.2, small ? 4 : 6); pen.chip(g, `${trim(q.h)} m`, rx + (small ? 0 : 4), mix(yg, Y(q.h), ui.two ? .8 : .42), small ? 13 : fs, {al: small ? 'center' : 'left', c: POS, W: w}); }
        /* 10 J 을 1 m 길이로 그리면 높이의 몫이 바구니 높이와 같다 */
        if (t > 0) {
          pen.box(g, bx, yg - hu, bw, hu, 0, '#86abe6'); if (hk > .5) pen.box(g, bx, yg - hu - hk, bw, hk, 0, '#f3a765');
          if (hu > fs * 1.2) pen.text(g, num(S.U), bx + bw / 2, yg - hu / 2, fs, {halo: 0, c: '#12356f', w: 600});
          if (hk > fs * 1.05) pen.text(g, num(S.K), bx + bw / 2, yg - hu - hk / 2, fs, {halo: 0, c: '#6b2f02', w: 600});
          if (S.y > .15) pen.chip(g, `${small && !done ? '' : '손이 한 일 '}${num(S.WF, S.WF % 1 > .05 && done ? 1 : 0)} J`, ui.two ? bx + bw / 2 : bx + bw + 4, yg - hu - hk - (small ? 14 : 24), fs, {al: ui.two ? 'center' : 'right', c: grey ? '#4c5966' : HAND, W: w});
        }
        if (done && q.v > 0) pen.chip(g, `${num(q.v)} m/s`, X + z * .42, y - z * .2, fs, {al: 'left', c: KINT, W: w});
        if (ui.two && t <= 0) pen.chip(g, grey ? '아주 천천히' : '빠르게', X, yg - z * .98, fs, {c: grey ? '#4c5966' : '#b0402a', W: w});
      }
    },
  };
  function rate(s) { return max(.8, upT(s) / 3.4); }

  Flow.add('A2-03', {parts: [marble, home, slope, haul]});
})();
