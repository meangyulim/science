/* A2-05 포물선 운동의 에너지: 체육관에서 공 쏘는 기계가 던진 공(0.2 kg). 같은 높이면 어느 방향으로 던져도 빠르기가 같고,
   꼭대기에는 옆으로 가는 몫의 운동 에너지가 남는다. 계산은 A2-05-model.js (g = 10 m/s², 공기 저항 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A2_05;
  const {min, max, abs, round, PI, sin, cos, atan2, sqrt} = Math, RAD = PI / 180;
  const SIDE = C.blue, VERT = C.orange, VERTT = C.orangeT, HI = C.green, INK = '#46596a', ALL = C.plum;
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const SP = .5;                                              /* 느린 화면 */

  /* ── 그림 조각 ── */
  const gym = (g, w, h, m, yb) => {
    const {A, small} = m;
    pen.fade(g, 0, 0, w, yb, '#eceff5', '#f8f8f7');
    /* 높은 창 */
    const n = small ? 4 : 5, ww = (w - A.x0) / n, wh = (yb - A.y0) * .3, y = A.y0 + (small ? 0 : 6);
    for (let i = 0; i < n; i++) { const x = A.x0 + ww * (i + .12); pen.box(g, x, y, ww * .76, wh, 4, '#dcecf8'); pen.box(g, x + ww * .37, y, small ? 2 : 3, wh, 0, '#f4f6f8'); }
    pen.box(g, 0, yb - (small ? 11 : 22), w, small ? 11 : 22, 0, '#e2dcd2');
    pen.fade(g, 0, yb, w, h - yb, '#ecc792', '#dcb27a');
    pen.line(g, [[0, yb], [w, yb]], '#c79a5f', small ? 2 : 3);
    for (let i = 1; i < 3; i++) pen.line(g, [[0, yb + (h - yb) * i / 3], [w, yb + (h - yb) * i / 3]], 'rgba(150,100,50,.18)', 1.5);
  };
  /* 벽에 그린 높이 자 */
  const ruler = (g, G, m, top) => {
    const {small} = m, x = G.X(G.r0);
    pen.line(g, [[x, G.Y(0)], [x, G.Y(top)]], '#a9b4bf', small ? 2 : 3);
    for (let i = 0; i <= top; i++) { pen.line(g, [[x - (small ? 4 : 7), G.Y(i)], [x + (small ? 4 : 7), G.Y(i)]], '#a9b4bf', 2); if (i) pen.text(g, i + (i === top && !small ? ' m' : ''), x - (small ? 6 : 12), G.Y(i), small ? 13 : 14, {al: 'right', c: '#6b7885', halo: 3}); }
  };
  const ball = (g, x, y, r, c, a = 1) => {
    g.save();
    g.globalAlpha *= a;
    pen.ball(g, x, y, r, c || '#f2c230');
    if (!c) for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 1.15, y, r * .85, s > 0 ? PI * .72 : -PI * .28, s > 0 ? PI * 1.28 : PI * .28); g.strokeStyle = '#c2453a'; g.lineWidth = max(1, r * .14); g.stroke(); }
    g.restore();
  };
  /* 공 쏘는 기계. ths: 통이 향한 각들. (x, y) 는 공이 나오는 축 */
  const gun = (g, x, y, z, ths, cs) => at(g, x, y, 0, z, () => {
    pen.box(g, -34, 2, 60, 36, 8, '#3f6f9f');
    pen.box(g, -28, 8, 22, 12, 4, '#8fb7dc');
    pen.dot(g, -20, 40, 8, '#2f3b46'); pen.dot(g, 14, 40, 8, '#2f3b46'); pen.dot(g, -20, 40, 3, '#aab6c1'); pen.dot(g, 14, 40, 3, '#aab6c1');
    ths.forEach((t, i) => { g.save(); g.rotate(-t * RAD); pen.box(g, -4, -9, 40, 18, 5, cs ? cs[i] : '#56697a'); pen.box(g, 30, -11, 8, 22, 3, cs ? '#33424f' : '#33424f'); g.restore(); });
    pen.dot(g, 0, 0, 12, '#2f3b46'); pen.dot(g, 0, 0, 5, '#c9d3dc');
  });
  const curve = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const clock = (m, T, hold = 1.1) => (m.ui.wait ? 0 : still ? T : min(T, m.t * SP % (T + hold)));

  /* ══ 1. 같은 높이, 같은 빠르기 ══ */
  const H0 = 2.2, MB = .2, DIR = [60, 0, -45], DC = [ALL, SIDE, C.red], DN = ['위로', '옆으로', '아래로'];
  const E1 = s => M.K0(MB, s.v) + MB * 10 * H0, U1 = s => MB * 10 * s.y, K1 = s => E1(s) - U1(s), V1 = s => sqrt(2 * K1(s) / MB);
  /* 높이 y 를 (내려오며) 지나는 시각 */
  const tAt = (v, th, y) => { const q = v * M.sinD(th); return (q + sqrt(max(0, q * q + 20 * (H0 - y)))) / 10; };
  const pos = (v, th, t) => { const q = M.state(MB, v, th, t); return {...q, y: H0 + q.y}; };
  const geo1 = m => {
    const {w, h, A, small} = m, W = w - A.x0, yb = h - (small ? 26 : 46), k = min((W - (small ? 6 : 24)) / 11.7, (yb - A.y0 - (small ? 4 : 10)) / 6.15), x0 = A.x0 + (W - 11.7 * k) / 2 + 1.45 * k;
    return {k, yb, r: small ? 5.5 : 10, X: x => x0 + x * k, Y: y => yb - y * k, r0: small ? -.95 : -1.05, a: small ? 2.6 : 5.2, xr: 10.1};
  };
  const tower = (g, G, m) => {
    const {X, Y, yb, k} = G, {small} = m, t = Y(H0 - .62), x0 = X(-.8), x1 = X(.42), W = small ? 3 : 6;
    for (const x of [x0 + W, x1 - W]) pen.line(g, [[x, yb], [x, t]], '#d08a3c', W * 1.3);
    pen.line(g, [[x0 + W, yb - (yb - t) * .08], [x1 - W, t + (yb - t) * .5]], '#e0a45c', W * .8);
    pen.line(g, [[x1 - W, yb - (yb - t) * .08], [x0 + W, t + (yb - t) * .5]], '#e0a45c', W * .8);
    pen.box(g, x0 - W, t, x1 - x0 + 2 * W, small ? 5 : 10, 3, '#b8742c');
    gun(g, X(0), Y(H0), k * .62 / 48, m.ui.one ? [0] : DIR, m.ui.one ? null : DC);
  };
  const fall = {
    k: '같은 높이', nick: '세 방향으로 던진 공',
    s: {y: 0, v: 10}, b: {y: 2.2, v: 10}, act: 'y', cols: '1.05fr 1fr 1.1fr 1.1fr',
    n: {
      y: {i: 1, at: [0, 0], n: '살펴볼 높이', u: 'm', d: 1, min: 0, max: 2.2, step: .1, c: HI},
      v: {i: 1, at: [0, 1], n: '던지는 속력', u: 'm/s', min: 4, max: 10, step: 1, x0: 0, c: INK},
      U: {at: [1, 0], n: '높이 에너지', u: 'J', d: 1, c: HI, f: U1, e: s => `0.2 kg × 10 × ${tint(HI, num(s.y, 1) + ' m')}`},
      E: {at: [1, 1], n: '처음 에너지', u: 'J', d: 1, c: INK, f: E1, e: s => `½ × 0.2 × ${tint(INK, num(s.v) + '²')} + 4.4`},
      K: {at: [2, .5], n: '운동 에너지', u: 'J', d: 1, c: VERT, t: VERTT, f: K1, e: s => `${tint(INK, trim(E1(s)))} − ${tint(HI, trim(U1(s)))}`},
      V: {at: [3, .5], n: '세 공의 속력', u: 'm/s', d: 1, c: ALL, f: V1, e: s => `√(2 × ${tint(VERTT, num(K1(s), 1))} ÷ 0.2)`},
    },
    l: [['y', 'U', '낮을수록 적게'], ['v', 'E'], ['U', 'K', '나머지는 모두 빠르기'], ['E', 'K'], ['K', 'V']],
    claim({s}) { return s.y > 2.15 ? `던진 높이에서는<br>셋 다 ${num(s.v)} m/s예요` : `${trim(s.y)} m 높이에서는<br>셋 다 ${trim(V1(s))} m/s예요`; },
    steps: [
      {
        k: '예상', h: '바닥에 닿을 때<br>어느 공이 가장 빠를까요?', p: '2.2 m 높이에서 똑같이 10 m/s로 위로, 옆으로, 아래로 던져요. 먼저 골라 보세요.',
        s: {y: 0, v: 10}, b: {y: 0, v: 10}, show: [], fix: 1, ui: {wait: 1, nt: 1}, ask: ['위로 던진 공', '아래로 던진 공', '셋 다 같다'], ok: 2,
        a: {h: '셋 다 12 m/s로 같아요', p: ['위로 던진 공은 올라가는 동안 느려졌다가 내려오며 되찾아요. 던진 높이로 돌아왔을 때 다시 10 m/s예요.', '아래로 던진 공은 일찍 닿지만 빨라질 시간이 짧아요. 셋 다 똑같이 2.2 m 낮아졌어요.', '맞아요. 닿는 때와 자리는 달라도 빠르기는 같아요.'], show: ['V'], ui: {land: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '높이', h: '같은 높이를 지날 때는<br>언제나 빠르기가 같아요', p: '초록 점선은 1 m 높이예요. 방향은 저마다 다르지만 화살표의 길이가 모두 같아요.',
        s: {y: 1, v: 10}, b: {y: 1, v: 10}, show: ['V'], lit: ['y', 'V'], fix: 1, ui: {line: 1, nt: 1},
      },
      {
        k: '까닭', h: '중력은 낮아진 높이만큼만<br>일을 해요', p: '공을 당기는 것은 중력뿐이에요. 길이 길든 짧든 2.2 m 낮아지면 4.4 J을 얻어요. 그래서 운동 에너지가 10 J에서 14.4 J이 돼요.',
        s: {y: 0, v: 10}, b: {y: 0, v: 10}, show: ['U', 'E', 'K'], lit: ['y', 'U', 'E', 'K'], fix: 1, ui: {drop: 1, nt: 1},
      },
      {
        k: '합치기', h: '14.4 J이 모두 빠르기가 되면<br>12 m/s예요', p: '던질 때의 10 J과 높이 에너지 4.4 J을 더한 값이에요. 던지는 방향은 식 어디에도 없어요.',
        s: {y: 0, v: 10}, b: {y: 0, v: 10}, fix: 1, ui: {land: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => fall.claim(m), p: '초록 점선을 위아래로 끌어 보세요. 세 공이 그 높이를 지날 때의 속력이에요. <b>½mv² + mgy = 일정</b>', s: {y: 1.4, v: 10}, ui: {line: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '세 공이 바닥에 닿는 순서는<br>어떨까요?', p: '빠르기는 셋 다 12 m/s로 같아요. 닿는 때도 같을까요?',
            s: {y: 0, v: 10}, b: {y: 0, v: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, nt: 1}, after: {wait: 0, time: 1}, ask: ['셋이 동시에', '아래로 던진 공이 먼저', '위로 던진 공이 먼저'], ok: 1,
            yes: '맞았어요. 아래로 던진 공이<br>먼저예요', yp: '0.3초, 0.7초, 2.0초로 모두 달라요. 에너지는 빠르기를 알려 주지만 걸린 시간은 알려 주지 않아요.',
            why: ['닿을 때의 빠르기만 같아요. 내려가는 길의 길이를 견줘 보세요.', '', '위로 던진 공은 올라갔다가 다시 내려와야 해요.'],
          },
          {
            h: '세 공이 모두 10 m/s가 되는<br>높이를 찾아보세요', p: '이번에는 2.2 m 높이에서 8 m/s로 던졌어요. 초록 점선을 끌어 옮긴 다음 확인해 보세요. 공은 0.2 kg이에요.',
            s: {y: 2, v: 8}, b: {y: 2, v: 8}, act: 'y', show: [], fix: ['v'], ui: {line: 1, k: 1, q: 1, nt: 1}, after: {q: 0, k: 0}, btn: '확인',
            ok: m => abs(m.s.y - .4) < .051, yes: '맞았어요. 0.4 m예요', yp: '운동 에너지가 6.4 J에서 10 J로 3.6 J 늘어야 해요. 1 m 낮아질 때마다 2 J이니 1.8 m 낮아진 곳이에요.',
            no: ({s}) => (s.y > .4 ? '아직 10 m/s보다 느려요. 운동 에너지가 몇 J 늘어야 하는지 구해 보세요.' : '10 m/s보다 빨라졌어요. 운동 에너지가 몇 J 늘어야 하는지 구해 보세요.'),
          },
        ],
      },
    ],
    knobs(m) { const G = geo1(m); return m.ui.k ? [{id: 'y', x: G.X(G.xr) + (m.small ? 0 : 6), y: G.Y(m.s.y), r: m.small ? 30 : 42}] : []; },
    pull(m, id, x, y) { const G = geo1(m); m.set({y: clamp(round((G.yb - y) / G.k * 10) / 10, 0, 2.2)}, 'y'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo1(m), {X, Y, yb, r, a} = G;
      gym(g, w, h, m, yb);
      ruler(g, G, m, 5);
      const ends = DIR.map(d => tAt(s.v, d, 0)), T = max(...ends), t = clock(m, T, 1.2), P = (d, u) => { const q = pos(s.v, d, u); return [X(q.x), Y(q.y)]; };
      if (ui.drop) {
        pen.line(g, [[X(0), Y(H0)], [X(G.xr), Y(H0)]], HI, 2, [6, 5]);
        DIR.forEach((d, i) => { const x = X(pos(s.v, d, ends[i]).x) + (small ? 9 : 17), on = t >= ends[i] - 1e-6; pen.span(g, x, Y(H0), x, yb - 2, on ? HI : 'rgba(31,127,76,.3)', small ? 2.4 : 3.4, small ? 4 : 6); pen.chip(g, on ? '+4.4 J' : '2.2 m', x + (i && !(small && i === 1) ? 1 : -1) * (small ? 5 : 10), (Y(H0) + yb) / 2, fs, {al: i && !(small && i === 1) ? 'left' : 'right', c: HI, W: w}); });
      }
      if (ui.line) {
        const y = Y(s.y);
        pen.line(g, [[X(-.9), y], [X(G.xr), y]], HI, small ? 2 : 2.6, [7, 5]);
        if (!ui.k) pen.chip(g, `${trim(s.y)} m`, small ? X(3) : X(G.xr) - 10, y - (small ? 9 : 0), fs, {c: HI, W: w});
      }
      DIR.forEach((d, i) => {
        const u = min(t, ends[i]), c = DC[i], fin = t >= ends[i] - 1e-6;
        pen.line(g, curve(q => P(d, q), 0, ends[i]), c + '38', small ? 2.5 : 4);
        if (!ui.wait) pen.line(g, curve(q => P(d, q), 0, u), c, small ? 2.5 : 4);
        if (ui.line) {
          /* 살펴보는 높이를 지나는 모습 */
          const tt = tAt(s.v, d, s.y), q = pos(s.v, d, tt), x = X(q.x), y = Y(q.y);
          ball(g, x, y, r, c);
          pen.arrow(g, x, y, x + q.vx * a, y - q.vy * a, c, small ? 3.5 : 5.5);
          if (!ui.q) { const n = Math.hypot(q.vx, q.vy) * a, ex = x + q.vx * a, ey = min(h - (small ? 12 : 16), y - q.vy * a); pen.chip(g, small ? trim(q.v) : `${trim(q.v)} m/s`, ex + (small ? 8 : 12), ey + (i === 2 ? 0 : small ? 2 : 6) - (n > 0 && i === 1 ? 4 : 0), fs, {al: 'left', c, W: w}); }
        } else {
          const [x, y] = P(d, u);
          ball(g, x, y, r, c);
          if (ui.land && fin) { const q = pos(s.v, d, u); pen.arrow(g, x - q.vx * a, y + q.vy * a, x, y, c, small ? 3.5 : 5.5); pen.chip(g, small ? '12 m/s' : '12 m/s', x + (small ? 2 : 10), yb + (small ? 13 : 24), fs, {c, W: w}); }
          else if (ui.time) { if (fin) pen.chip(g, `${num(ends[i], 1)}초`, x, yb + (small ? 13 : 24), fs, {c, W: w}); }
          else if (ui.wait) { const v = d * RAD, l = s.v * a; pen.arrow(g, X(0) + cos(v) * G.k * .5, Y(H0) - sin(v) * G.k * .5, X(0) + cos(v) * (G.k * .5 + l), Y(H0) - sin(v) * (G.k * .5 + l), c, small ? 3.5 : 6); pen.chip(g, DN[i], X(0) + cos(v) * (G.k * .5 + l) + (small ? 6 : 12), Y(H0) - sin(v) * (G.k * .5 + l), fs, {al: 'left', c, W: w}); }
        }
      });
      tower(g, G, m);
      if (ui.k) { pen.knob(g, X(G.xr) + (small ? 0 : 6), Y(s.y), HI, 'y', m.hot === 'y' || m.hold === 'y', small ? 11 : 13); pen.chip(g, `${trim(s.y)} m`, X(G.xr) - (small ? 16 : 18), Y(s.y) - (small ? 15 : 24), fs, {al: 'right', c: HI, W: w}); }
    },
  };

  /* ══ 2. 꼭대기에 남는 에너지 ══ */
  const KX = s => M.Kx(MB, s.v, s.th), KY = s => M.Ky0(MB, s.v, s.th), HT = s => M.maxHeight(s.v, s.th), KT = s => M.K0(MB, s.v), TH = '#8a6100';
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, yb = h - (small ? 26 : 46), k = min((W - (small ? 10 : 30)) / 11.9, (yb - A.y0 - (small ? 26 : 46)) / 5.05), x0 = A.x0 + (W - 11.9 * k) / 2 + 1.5 * k;
    return {k, yb, r: small ? 6 : 11, X: x => x0 + x * k, Y: y => yb - (small ? 7 : 14) - y * k, r0: small ? -.95 : -1.1, a: small ? 3.4 : 6.6};
  };
  const top = {
    k: '꼭대기', nick: '꼭대기에 남는 에너지',
    s: {p: 50, th: 30, v: 10}, b: {th: 30, v: 10}, act: 'th', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '던지는 각', u: '°', min: 10, max: 80, step: 1, x0: 0, c: TH, tag: () => ''},
      v: {i: 1, at: [0, 1], n: '던지는 속력', u: 'm/s', min: 5, max: 10, step: 1, x0: 0, c: INK},
      X: {at: [1, 0], n: '옆으로 가는 몫', u: 'J', d: 1, c: SIDE, f: KX, e: s => `${tint(INK, trim(KT(s)) + ' J')} × cos² ${tint(TH, num(s.th) + '°')}`},
      Y: {at: [1, 1], n: '위로 가는 몫', u: 'J', d: 1, c: VERT, t: VERTT, f: KY, e: s => `${tint(INK, trim(KT(s)) + ' J')} × sin² ${tint(TH, num(s.th) + '°')}`},
      K: {at: [2, 0], n: '꼭대기에 남은 운동 에너지', u: 'J', d: 1, c: SIDE, f: KX, e: () => '옆으로 가는 몫 그대로'},
      H: {at: [2, 1], n: '꼭대기의 높이', u: 'm', d: 2, c: HI, f: HT, e: s => `${tint(VERTT, num(KY(s), 1) + ' J')} ÷ 무게 2 N`},
    },
    l: [['th', 'X', '눕힐수록 많이'], ['th', 'Y'], ['v', 'X'], ['v', 'Y', '세울수록 많이'], ['X', 'K', '아무도 건드리지 않아요'], ['Y', 'H', '모두 높이로 바뀌어요']],
    claim({s}) { return `${num(s.th)}°로 던지면 꼭대기에<br>${num(KX(s), 1)} J이 남아 있어요`; },
    steps: [
      {
        k: '예상', h: '꼭대기에서 공의 운동 에너지는<br>0일까요?', p: '0.2 kg인 공을 30°로 10 m/s로 던졌어요. 처음 운동 에너지는 10 J이에요. 지금 공은 꼭대기에 있어요.',
        s: {p: 50, th: 30, v: 10}, show: [], fix: 1, ui: {stop: 1, nt: 1}, ask: ['0이다', '줄었지만 남아 있다', '처음과 똑같다'], ok: 1,
        a: {h: '7.5 J이나 남아 있어요', p: ['멈춘 것은 위아래 움직임뿐이에요. 꼭대기에서도 공은 옆으로 계속 가요.', '맞아요. 꼭대기에서도 공은 옆으로 계속 가요.', '높이 올라온 만큼은 줄었어요. 그래도 옆으로 가는 움직임은 그대로예요.'], show: ['K'], ui: {comp: 'x', slow: 1, nt: 1}},
        go: '왜 7.5 J일까요?',
      },
      {
        k: '나누기', h: '속도를 둘로 나누면<br>에너지도 둘로 나뉘어요', p: '정사각형의 넓이가 운동 에너지예요. 옆 속도의 7.5 J과 위 속도의 2.5 J을 더하면 꼭 10 J이에요. 직각삼각형의 세 변이라서 그래요.',
        s: {p: 50, th: 30, v: 10}, show: ['X', 'Y'], lit: ['th', 'v', 'X', 'Y'], fix: 1, ui: {sq: 1, nt: 1},
      },
      {
        k: '옆', h: '옆으로 가는 몫은<br>끝까지 그대로예요', p: '중력은 아래로만 당겨서 옆 속도를 바꾸지 못해요. 파란 화살표의 길이가 늘 같은 까닭이에요.',
        s: {p: 50, th: 30, v: 10}, show: ['X', 'Y', 'K'], lit: ['X', 'K'], fix: 1, ui: {comp: 'x', fill: 'x', nt: 1},
      },
      {
        k: '위', h: '높이와 주고받는 것은<br>위로 가는 몫뿐이에요', p: '올라가면 주황이 줄고 그만큼 초록이 늘어요. 내려올 때는 거꾸로예요. 공이 지나간 길이 곧 높이 에너지의 그래프예요. 시간으로 그려도 모양이 같아요.',
        s: {p: 50, th: 30, v: 10}, show: ['X', 'Y', 'H'], lit: ['Y', 'H'], fix: 1, ui: {comp: 'y', fill: 'xy', nt: 1},
      },
      {
        k: '합치기', h: '2.5 J은 1.25 m 높이로,<br>7.5 J은 꼭대기에 남아요', p: '똑바로 위로 던졌다면 10 J을 모두 써서 5 m까지 올라가요. 비스듬히 던지면 옆으로 가는 몫만큼 덜 올라가요.',
        s: {p: 50, th: 30, v: 10}, fix: 1, ui: {fill: 'xy', peak: 1, nt: 1},
      },
      {
        k: '각', h: '30°와 60°는<br>두 몫을 맞바꿔요', p: '60°로 던지면 옆 2.5 J, 위 7.5 J이에요. 그래서 3배 높이 올라가고 꼭대기에는 3분의 1만 남아요. 45°면 반반이에요.',
        s: {p: 50, th: 60, v: 10}, b: {th: 30, v: 10}, fix: 1, ui: {ghost: 1, fill: 'xy', peak: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => top.claim(m), p: '기계의 통 끝을 끌어 각을 바꿔 보세요. 회색은 30°로 던진 공이에요. <b>½mv₀² = ½m(v₀ cos θ)² + mgH</b>', s: {p: 50, th: 45, v: 10}, ui: {ghost: 1, fill: 'xy', peak: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '던지는 순간의 운동 에너지는<br>얼마였을까요?', p: '0.5 kg인 공을 비스듬히 던졌어요. 3.2 m 높이의 꼭대기에서 운동 에너지가 9 J이었어요.',
            s: {p: 50, th: 45, v: 8}, show: [], lit: [], fix: 1, keep: 1, ui: {q: {m: .5, th: Math.atan2(4, 3) / RAD, v: 10}, stop: 1, peak: 2, say: '9 J', nt: 1}, after: {stop: 0, fill: 'xy'}, ask: ['9 J', '16 J', '25 J'], ok: 2,
            yes: '맞았어요. 25 J이에요', yp: '올라오는 데 0.5 × 10 × 3.2 = 16 J을 썼고, 꼭대기에 9 J이 남았어요. 더하면 25 J이에요.',
            why: ['꼭대기에 남은 것만 센 값이에요. 올라오는 데 쓴 에너지가 있어요.', '꼭대기의 운동 에너지를 0으로 본 값이에요. 옆으로 가는 몫이 남아 있어요.', ''],
          },
          {
            h: 'A와 B의 비를<br>바르게 짝지은 것은?', p: '같은 공을 같은 속력으로 A는 30°, B는 60°로 던졌어요. 꼭대기에서의 운동 에너지와 꼭대기의 높이를 견줘 보세요.',
            s: {p: 50, th: 60, v: 10}, b: {th: 30, v: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1, nt: 1}, after: {pair: 2}, ask: ['운동 에너지 3 : 1, 높이 1 : 3', '운동 에너지 1 : 3, 높이 3 : 1', '운동 에너지 1 : 1, 높이 1 : 3'], ok: 0,
            yes: '맞았어요. 3 : 1과 1 : 3이에요', yp: '남는 것은 cos²θ, 올라가는 높이는 sin²θ에 비례해요. 7.5 J과 2.5 J, 1.25 m와 3.75 m예요.',
            why: ['', '그림에서 어느 공이 더 높이 올라갔나요? 높이 올라간 공은 옆으로 느려요.', '꼭대기에서 두 공의 옆 속력이 같을까요? 30°로 던진 공이 옆으로 더 빨라요.'],
          },
          {
            h: '올라가는 방향이 45°가 되는 곳으로<br>공을 옮겨 보세요', p: '60°로 10 m/s로 던진 0.2 kg 공이에요. 공을 길을 따라 끌어 옮긴 다음 확인해 보세요.',
            s: {p: 6, th: 60, v: 10}, b: {th: 60, v: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {drag: 1, nt: 1}, after: {drag: 2}, btn: '확인',
            ok: m => abs(phi(m.s) - 45) < 3.2, yes: '맞았어요. 높이 2.5 m인 곳이에요', yp: '45°면 옆 몫과 위 몫이 2.5 J로 같아요. 10 J에서 둘을 빼면 높이 에너지는 5 J, 그래서 2.5 m예요. <b>위 몫 ÷ 옆 몫 = tan² 45° = 1</b>',
            no: ({s}) => (phi(s) > 45 ? '아직 45°보다 가파르게 올라가요. 옆 화살표와 위 화살표의 길이가 같은 곳을 찾아보세요.' : phi(s) < 0 ? '이미 내려오고 있어요. 올라가는 쪽에서 찾아보세요.' : '45°보다 누웠어요. 옆 화살표와 위 화살표의 길이가 같은 곳을 찾아보세요.'),
          },
        ],
      },
    ],
    knobs(m) {
      const {s, ui, small} = m, G = geo2(m);
      if (ui.drag === 1) { const q = M.state(MB, s.v, s.th, M.flightTime(s.v, s.th) * clamp(s.p, 0, 100) / 100); return [{id: 'p', x: G.X(q.x), y: G.Y(q.y), r: small ? 30 : 44}]; }
      if (!ui.k) return [];
      const l = G.k * 1.05 + (small ? 6 : 10);
      return [{id: 'th', x: G.X(0) + l * M.cosD(s.th), y: G.Y(0) - l * M.sinD(s.th), r: small ? 30 : 42}];
    },
    pull(m, id, x, y) {
      const {s} = m, G = geo2(m);
      if (id === 'th') return m.set({th: clamp(round(atan2(G.Y(0) - y, x - G.X(0)) / RAD), 10, 80)}, 'th');
      m.set({p: clamp(round((x - G.X(0)) / G.k / M.range(s.v, s.th) * 200) / 2, 0, 100)});
    },
    enter(m) { if (m.s.p == null) m.s.p = 50; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, S = ui.q || {m: MB, th: s.th, v: s.v}, G = geo2(m), {X, Y, k, yb, r, a} = G, T = M.flightTime(S.v, S.th), R = M.range(S.v, S.th), H = M.maxHeight(S.v, S.th), top5 = S.v * S.v / 20, J = S.m * 10;
      gym(g, w, h, m, yb);
      if (ui.sq) return squares(g, w, h, m);
      ruler(g, G, m, 5);
      const at1 = u => M.state(S.m, S.v, S.th, u), P = u => { const q = at1(u); return [X(q.x), Y(q.y)]; };
      const u = ui.stop ? T / 2 : ui.drag ? T * clamp(s.p, 0, 100) / 100 : m.hold ? T : clock(m, T), q = at1(u), [x, y] = [X(q.x), Y(q.y)];
      const e = u > .001 ? u : .001;
      /* 바닥에서 공까지 높이 에너지, 공에서 꼭대기 높이까지 위아래 몫, 그 위 천장까지 옆 몫 */
      if (ui.fill) {
        const path = curve(P, 0, e), yT = Y(H), yC = Y(top5);
        if (ui.fill === 'xy') {
          pen.area(g, [[X(0), Y(0)], ...path, [x, Y(0)]], 'rgba(31,127,76,.34)');
          pen.area(g, [[X(0), yT], ...path, [x, yT]], 'rgba(217,100,12,.4)');
        }
        g.fillStyle = 'rgba(35,96,196,.3)';
        g.fillRect(X(0), yC, x - X(0), yT - yC);
        pen.line(g, [[X(0), yC], [X(max(R, 8.6)), yC]], INK, small ? 2 : 3);
        pen.line(g, [[X(0), yT], [X(R), yT]], 'rgba(70,89,106,.5)', 1.6, [5, 5]);
        const put = (t, c, yy, hh) => { if (hh > (small ? 15 : 22)) pen.text(g, t, X(0) + (x - X(0)) / 2, yy, fs, {c, w: 600, halo: 3}); };
        if (x - X(0) > (small ? 62 : 110)) {
          put(`옆 ${num(q.Kx, 1)} J`, SIDE, (yC + yT) / 2, yT - yC);
        }
        /* 지금 공이 있는 곳의 나눔 */
        pen.chip(g, `처음 ${trim(S.m * S.v * S.v / 2)} J${ui.peak ? `, ${trim(top5, 2)} m까지` : ''}`, X(max(R, 8.6)) + (small ? 6 : 14), yC + (small ? 14 : 24), fs, {al: 'right', c: INK, W: w});
        const it = [['옆', q.Kx, SIDE], ['위아래', q.Ky, VERTT], ['높이', q.U, HI]].slice(0, ui.fill === 'x' ? 1 : 3), st = small ? 92 : 150;
        it.forEach(([t, v, c], i) => { const xx = X(0) + (small ? 0 : 4) + i * st - (i === 2 ? (small ? 0 : 0) : 0), yy = min(yC - (small ? 11 : 20), Y(5) - (small ? 11 : 20)); pen.box(g, xx, yy - (small ? 5 : 7), small ? 9 : 13, small ? 9 : 13, 3, i === 1 ? VERT : c); pen.text(g, `${t} ${num(v, 1)} J`, xx + (small ? 13 : 19), yy, fs, {al: 'left', w: 600, c, halo: 4}); });
      }
      if (ui.ghost && (s.th !== b.th || s.v !== b.v)) { const Tb = M.flightTime(b.v, b.th), B = v => { const z = M.state(MB, b.v, b.th, v); return [X(z.x), Y(z.y)]; }; pen.line(g, curve(B, 0, Tb), 'rgba(70,89,106,.75)', 2.4, [7, 6]); pen.text(g, `${num(b.th)}°`, X(M.range(b.v, b.th) * .82), Y(M.maxHeight(b.v, b.th) * .59) + (small ? 12 : 18), fs, {c: '#4f5c68', w: 600}); }
      if (ui.pair) {
        for (const [th, c, l] of [[60, VERT, 'B'], [30, SIDE, 'A']]) {
          const F = v => { const z = M.state(MB, 10, th, v); return [X(z.x), Y(z.y)]; }, TT = M.flightTime(10, th), v = min(TT, still ? TT / 2 : m.t * SP % (1.733 + 1)), z = M.state(MB, 10, th, TT / 2), c2 = th > 45 ? VERTT : SIDE;
          pen.line(g, curve(F, 0, TT), c + '55', small ? 3 : 4.5);
          ball(g, ...F(v), r);
          if (ui.pair === 2) {
            pen.arrow(g, X(z.x), Y(z.y), X(z.x) + z.vx * a, Y(z.y), c, small ? 3.5 : 5.5);
            pen.chip(g, `${l}: ${num(z.Kx, 1)} J, ${trim(z.y, 2)} m`, X(z.x) + (small ? 0 : 0), Y(z.y) + (small ? 16 : 26), fs, {c: c2, W: w});
          } else pen.chip(g, `${l}: ${th}°`, X(z.x), Y(z.y) - (small ? 14 : 24), fs, {c: c2, W: w});
        }
        gun(g, X(0), Y(0), k * .8 / 62, [30, 60]);
        return;
      }
      pen.line(g, curve(P, 0, T), 'rgba(70,89,106,.3)', small ? 2.5 : 4);
      if (!ui.stop && !ui.drag) pen.line(g, curve(P, 0, e), INK, small ? 2.5 : 4);
      /* 같은 시간마다의 속도 성분 */
      if (ui.comp) {
        const n = 6;
        for (let i = 0; i <= n; i++) {
          const tt = T * i / n, z = at1(tt);
          if (tt > u + 1e-6) break;
          const [px, py] = P(tt);
          if (tt < u - .02) ball(g, px, py, r * .8, null, .5);
          if (ui.comp === 'x') pen.arrow(g, px, py, px + z.vx * a * .82, py, SIDE, small ? 3 : 5); else if (abs(z.vy) > .3) pen.arrow(g, px, py, px, py - z.vy * a, VERT, small ? 3 : 5);
        }
      }
      if (ui.peak) {
        const xp = X(R / 2), yp = Y(H);
        pen.line(g, [[xp, yp + r], [xp, Y(0)]], HI, 2, [5, 4]);
        pen.chip(g, `${trim(H, 2)} m`, xp, max(yp + (small ? 14 : 24), (yp + Y(0)) / 2), fs, {c: HI, W: w});
              }
      if (ui.stop) {
        pen.line(g, curve(P, 0, T / 2), INK, small ? 2.5 : 4);
        pen.chip(g, ui.say || '?', x, y - (small ? 18 : 30), fs + 2, {c: SIDE, W: w});
      }
      if (ui.drag) {
        const q0 = a * 1.25;
        pen.arrow(g, x, y, x + q.vx * q0, y, SIDE, small ? 3.5 : 5.5);
        pen.arrow(g, x, y, x, y - q.vy * q0, VERT, small ? 3.5 : 5.5);
        pen.arrow(g, x, y, x + q.vx * q0, y - q.vy * q0, ALL, small ? 3.5 : 5.5);
        if (ui.drag === 2) {
          pen.line(g, [[x, y + r], [x, Y(0)]], HI, 2.4, [5, 4]);
          pen.chip(g, '2.5 m', x + (small ? 4 : 8), (y + Y(0)) / 2, fs, {al: 'left', c: HI, W: w});
          pen.chip(g, '옆 2.5 J, 위 2.5 J, 높이 5 J', x + q.vx * q0 + (small ? 8 : 16), y - (small ? 4 : 8), fs, {al: 'left', c: ALL, W: w});
        }
      }
      ball(g, x, y, r);
      if (ui.drag === 1) { g.beginPath(); g.arc(x, y, r + (small ? 6 : 8), 0, 7); g.strokeStyle = m.hot || m.hold ? ALL : 'rgba(160,58,148,.55)'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
      gun(g, X(0), Y(0), k * .8 / 62, [S.th]);
      if (ui.k) {
        const l = k * 1.05 + (small ? 6 : 10), kx = X(0) + l * M.cosD(s.th), ky = Y(0) - l * M.sinD(s.th);
        pen.knob(g, kx, ky, TH, -s.th * RAD + PI / 2, m.hot === 'th' || m.hold === 'th', small ? 11 : 13);
        pen.chip(g, `${num(s.th)}°`, kx - (small ? 16 : 22), ky - (small ? 10 : 14), fs, {al: 'right', c: TH, W: w});
      }
    },
  };
  const phi = s => M.state(MB, s.v, s.th, M.flightTime(s.v, s.th) * clamp(s.p, 0, 100) / 100).phi;
  /* 속도 삼각형의 세 변에 세운 정사각형: 넓이가 운동 에너지 */
  function squares(g, w, h, m) {
    const {s, A, small, fs} = m, c = M.comps(s.v, s.th), W = w - A.x0, y0 = A.y0 + (small ? 2 : 8), y1 = h - (small ? 5 : 16), q = min((y1 - y0 - (small ? 8 : 24)) / (2 * c.vx + c.vy), W * .9 / (c.vx + 2 * c.vy)), a = c.vx * q, b = c.vy * q;
    const cw = a + 2 * b + (small ? 150 : 250), cx = A.x0 + (W - cw) / 2;
    pen.box(g, cx, y0, cw, y1 - y0, small ? 10 : 16, 'rgba(255,255,255,.93)');
    const P0 = [cx + (small ? 66 : 110) + b, y0 + (small ? 4 : 12) + a + b], P1 = [P0[0] + a, P0[1]], P2 = [P1[0], P0[1] - b];
    const box = (p, c0, c1) => { pen.area(g, p, c0); pen.line(g, [...p, p[0]], c1, small ? 1.6 : 2.4); };
    box([P0, P1, [P1[0], P1[1] + a], [P0[0], P0[1] + a]], 'rgba(35,96,196,.2)', SIDE);
    box([P1, P2, [P2[0] + b, P2[1]], [P1[0] + b, P1[1]]], 'rgba(217,100,12,.24)', VERT);
    box([P0, P2, [P2[0] - b, P2[1] - a], [P0[0] - b, P0[1] - a]], 'rgba(160,58,148,.17)', ALL);
    const mid = p => [p.reduce((z, v) => z + v[0], 0) / p.length, p.reduce((z, v) => z + v[1], 0) / p.length], F = small ? 16 : 24;
    const lab = (p, t, col, u, f = F) => { const [x, y] = mid(p); pen.text(g, t, x, y - (u && !small ? 11 : 0), f, {c: col, w: 700, halo: 0}); if (u && !small) pen.text(g, u, x, y + 17, fs, {c: col, halo: 0}); };
    lab([P0, [P1[0], P1[1] + a]], '7.5 J', SIDE, '옆으로 8.7 m/s');
    lab([P1, [P2[0] + b, P2[1]]], '2.5 J', VERTT, '', small ? 14 : 22);
    lab([P0, [P2[0] - b, P2[1] - a]], '10 J', ALL, '비스듬히 10 m/s');
    if (!small) pen.text(g, '위로 5 m/s', P1[0] + b + 12, (P1[1] + P2[1]) / 2, fs, {al: 'left', c: VERTT, halo: 0});
    const aw = small ? 4 : 7;
    pen.arrow(g, ...P0, ...P1, SIDE, aw);
    pen.arrow(g, ...P1, ...P2, VERT, aw);
    pen.arrow(g, ...P0, ...P2, ALL, aw);
    ball(g, ...P0, small ? 6 : 11);
  }

  Flow.add('A2-05', {parts: [fall, top]});
})();
