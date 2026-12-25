/* A1-10 등속 원운동: 줄에 매단 해머(위에서 본 모습), 자전거의 체인과 바퀴. 계산은 A1-10-model.js
   속도 화살표는 길이가 그대로인데 방향이 계속 돌고, 그 변화는 언제나 원의 중심을 가리킨다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, still} = Flow, M = window.A1_10;
  const {min, max, abs, round, floor, PI, cos, sin, hypot, atan2} = Math, RAD = PI / 180, TAU = 2 * PI;
  const VEL = C.blue, ACC = C.plum, LEN = C.orange, LENT = C.orangeT, TIME = C.green, TURN = '#8a6100', GREY = '#76838f';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash, a = 0, b = TAU) => {
    g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  };

  /* ══ 1. 줄에 매단 해머 ══
     위에서 본 던지기 경기장. 해머는 시계 반대 방향으로 돈다 */
  const v1 = s => M.speed(s.r, s.T), w1 = s => M.omega(s.T), a1 = s => M.accel(s.r, s.T);
  const DEG30 = -30 * RAD, GOAL = -60 * RAD, FAR = 4.3;
  const geo = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, z = small ? 11 : 24;
    const rm = ui.toy ? .72 : ui.wall ? 2.55 : ui.k ? 3.02 : 2.3, k = min((H / 2 - z) / rm, W * (ui.wall ? .26 : ui.hodo ? .27 : .36) / rm * (small && !ui.k ? 1.15 : 1.25));
    const cx = A.x0 + W * (ui.toy ? .5 : ui.wall ? .26 : ui.hodo ? .31 : ui.k ? .47 : .37), cy = A.y0 + H / 2;
    return {k, cx, cy, W, H, av: k * .235, aa: k * .047, R: max(small ? 6 : 9, k * .105), aw: small ? 4 : 6};
  };
  const at = (G, p, r) => [G.cx + G.k * r * cos(p), G.cy - G.k * r * sin(p)];
  const go = (q, p, L) => [q[0] - sin(p) * L, q[1] - cos(p) * L];                         /* 접선 쪽으로 L */
  const into = (q, p, L) => [q[0] - cos(p) * L, q[1] + sin(p) * L];                       /* 중심 쪽으로 L */

  const field = (g, w, h, m, G) => {
    const {cx, cy, k} = G, small = m.small, q = small ? 44 : 84;
    g.fillStyle = '#e9f2db';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#dfebcc';
    for (let x = cx % (2 * q) - 2 * q; x < w; x += 2 * q) g.fillRect(x, 0, q, h);
    /* 던지는 구역의 금과 거리 금 */
    for (const a of [27.5, 62.5]) pen.line(g, [[cx, cy], [cx + 2000 * cos(a * RAD), cy - 2000 * sin(a * RAD)]], 'rgba(255,255,255,.85)', small ? 2 : 3);
    for (const r of [4, 5.5, 7]) ring(g, cx, cy, r * k, 'rgba(255,255,255,.85)', small ? 1.5 : 2, null, -62.5 * RAD, -27.5 * RAD);
    /* 콘크리트 원판 */
    pen.dot(g, cx, cy, k * 1.12, '#fff');
    pen.dot(g, cx, cy, k * 1.07, '#e9e4da');
    ring(g, cx, cy, k * 1.09, '#b8b2a6', small ? 1.2 : 1.8);
  };
  /* 위에서 본 사람. p 쪽을 보고 두 팔을 뻗는다. hand 는 손까지의 거리(m) */
  const thrower = (g, G, p, hand, ghost) => {
    const z = G.k * 1.35, f = hand * G.k / z;
    g.save();
    g.translate(G.cx, G.cy);
    g.rotate(-p);
    g.scale(z, z);
    if (ghost) g.globalAlpha = ghost;
    oval(g, .02, .03, .2, .3, 'rgba(40,50,40,.16)');
    oval(g, .1, -.15, .14, .052, '#2d3b48', .2);
    oval(g, .05, .15, .14, .052, '#2d3b48', -.35);
    for (const s of [-1, 1]) {
      pen.line(g, [[.02, s * .215], [f * .55, s * .13], [f, s * .015]], '#c98f63', .1);
      pen.line(g, [[.02, s * .215], [f * .55, s * .13], [f, s * .015]], '#eec39c', .082);
    }
    oval(g, 0, 0, .125, .27, '#c2453a');
    oval(g, -.02, 0, .035, .245, '#f3f0ea');
    oval(g, .075, 0, .06, .07, '#eec39c');
    pen.dot(g, .015, 0, .108, '#46352a');
    oval(g, -.005, -.035, .05, .03, 'rgba(255,255,255,.14)');
    pen.dot(g, f, 0, .045, '#eec39c');
    g.restore();
  };
  /* 해머: 손잡이, 줄, 쇠공. 손 h → 공 b */
  const hammer = (g, G, h, b, a = 1) => {
    const n = atan2(b[1] - h[1], b[0] - h[0]), u = G.k * .1;
    g.save();
    g.globalAlpha *= a;
    pen.line(g, [[b[0] + 2, b[1] + 4], [h[0] + 2, h[1] + 4]], 'rgba(40,60,30,.16)', 3);
    oval(g, b[0] + 3, b[1] + 5, G.R, G.R, 'rgba(40,60,30,.22)');
    pen.line(g, [h, b], '#fff', 4);
    pen.line(g, [h, b], '#66737e', 2);
    pen.line(g, [[h[0] + cos(n) * u, h[1] + sin(n) * u], [h[0] - sin(n) * u * .8, h[1] + cos(n) * u * .8], [h[0] + sin(n) * u * .8, h[1] - cos(n) * u * .8], [h[0] + cos(n) * u, h[1] + sin(n) * u]], '#39444e', 2.4);
    pen.ball(g, b[0], b[1], G.R, '#4a5764');
    g.restore();
  };
  const grip = r => clamp(r - .3, .24, .74);
  const spin = (g, G, p, r, a = 1) => { hammer(g, G, at(G, p, grip(r)), at(G, p, r), a); };
  /* 장난감 기차: 앞머리는 p 자리, 뒤로 두 칸 */
  const train = (g, G, p, r) => {
    const {cx, cy, k} = G;
    for (const q of [-.045, .045]) ring(g, cx, cy, (r + q) * k, '#8a94a0', m0(G) ? 2 : 3);
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; pen.line(g, [at(G, a, r - .075), at(G, a, r + .075)], 'rgba(134,94,54,.5)', m0(G) ? 2.4 : 4); }
    for (const q of [-.045, .045]) ring(g, cx, cy, (r + q) * k, '#7a8692', m0(G) ? 2 : 3);
    [['#d9640c', 0], ['#e9b949', .3], ['#4b86c8', .6]].forEach(([c, d], i) => {
      const a = p - d, [x, y] = at(G, a, r), L = k * .125, W = k * .055;
      g.save();
      g.translate(x, y);
      g.rotate(-a - PI / 2);
      if (i < 2) pen.line(g, [[-L * 1.35, 0], [-L * .9, 0]], '#46535f', 3);
      pen.box(g, -L + 2, -W + 4, L * 2, W * 2, W * .5, 'rgba(60,40,20,.2)');
      pen.box(g, -L, -W, L * 2, W * 2, W * .5, c);
      pen.box(g, -L * .8, -W * .62, L * (i ? 1.6 : .7), W * 1.24, W * .3, 'rgba(255,255,255,.35)');
      if (!i) { pen.dot(g, L * .45, 0, W * .5, '#33414e'); pen.box(g, L * .8, -W * .8, L * .22, W * 1.6, 2, '#33414e'); }
      g.restore();
    });
  };
  const m0 = G => G.k < 170;
  const vArrow = (g, G, p, r, v, c = VEL, w = G.aw) => { const q = at(G, p, r), e = go(q, p, v * G.av); pen.arrow(g, ...q, ...e, c, w); return e; };
  const aArrow = (g, G, p, r, a, c = ACC, w = G.aw) => { const q = at(G, p, r), e = into(q, p, a * G.aa); pen.arrow(g, ...q, ...e, c, w); return e; };
  /* 깃발. 놓은 해머가 떨어질 자리 */
  const spot = (G, r) => { const p = at(G, GOAL, r), d = GOAL + PI / 2; return [p[0] + FAR * G.k * cos(d), p[1] - FAR * G.k * sin(d)]; };
  const put = s => (s.rel - 90) * RAD;   /* 놓을 자리: 아래에서 시계 반대 방향으로 잰 각 */
  const twist = a => atan2(sin(a), cos(a));

  const swing = {
    k: '줄에 매단 공', nick: '줄에 매단 공',
    s: {r: 2, T: 2, rel: 110}, b: {r: 2, T: 2}, act: 'T', cols: '1.1fr .95fr 1fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '줄의 길이', u: 'm', min: .5, max: 3, step: .1, d: 1, c: LEN, t: LENT},
      T: {i: 1, at: [0, 1], n: '한 바퀴 도는 시간', u: '초', min: 1.5, max: 4, step: .1, d: 1, x0: 1, c: TIME},
      w: {at: [1, 1], n: '각속도', u: 'rad/s', d: 1, c: TURN, f: w1, e: s => `1초에 도는 각: 2π ÷ ${tint(TIME, num(s.T, 1) + '초')}`},
      v: {at: [2, 0], n: '속력', u: 'm/s', d: 1, c: VEL, f: v1, e: s => `${tint(LENT, num(s.r, 1) + ' m')} × ${tint(TURN, num(w1(s), 1) + ' rad/s')}`},
      a: {at: [3, .5], n: '구심 가속도', u: 'm/s²', d: 1, c: ACC, f: a1, e: s => `${tint(VEL, num(v1(s), 1) + ' m/s')} × ${tint(TURN, num(w1(s), 1) + ' rad/s')}`},
    },
    l: [['r', 'v', '길수록 먼 길을 돌아요'], ['T', 'w'], ['w', 'v'], ['w', 'a'], ['v', 'a', '화살표가 길수록']],
    claim(m) {
      const {s, b} = m, r = s.r / b.r, T = s.T / b.T, v = r / T, a = v / T;
      if (one(r) && one(T)) return '줄의 길이나 시간을<br>바꿔 보세요';
      if (one(v)) return `속력은 그대로인데<br>가속도는 ${be(times(a))}`;
      if (one(T)) return `도는 시간이 같으면<br>속력도 가속도도 ${be(times(r))}`;
      if (one(r)) return `속력은 ${times(v)},<br>가속도는 그 제곱인 ${be(times(a))}`;
      return `속력은 ${times(v)},<br>가속도는 ${be(times(a))}`;
    },
    enter(m) { m.mem = {p: 100 * RAD, q: 100 * RAD, d: 70 * RAD, off: null}; },
    tick(m, e) {
      const {mem, ui} = m;
      if (m.hold === 'mark' || ui.aim) return;
      mem.p = (mem.p + w1(m.s) * e) % TAU;
      mem.q = (mem.q + w1(m.b) * e) % TAU;
    },
    steps: [
      {
        k: '예상', h: '지금 줄을 놓으면<br>해머는 어디로 갈까요?', p: '위에서 내려다본 해머던지기예요. 동그라미 자리에서 손을 놓아요. 먼저 골라 보세요.',
        s: {r: 2, T: 2}, show: [], ui: {pick: 1}, ask: ['가: 계속 휘면서', '나: 가던 쪽으로 곧게', '다: 바깥으로 곧게'], ok: 1,
        a: {
          h: '놓는 순간 가던 쪽으로<br>곧게 날아가요', show: ['w', 'v'], ui: {fly: 1},
          p: ['돌던 버릇은 남지 않아요. 줄이 당기지 않으면 놓는 순간의 속도 그대로 곧게 가요.', '맞아요. 줄이 당기지 않으면 놓는 순간의 속도 그대로 곧게 가요. 이 방향을 접선 방향이라고 해요.', '바깥으로 튕겨 나갈 것 같지요. 그런데 놓는 순간 해머는 바깥이 아니라 원을 스치는 접선 쪽으로 가고 있었어요.'],
        },
        go: '그럼 돌 때는요?',
      },
      {
        k: '방향', h: '속력은 그대로인데<br>가는 쪽이 계속 바뀌어요', p: '같은 시간마다 찍은 점의 간격이 모두 같아요. 화살표의 길이도 같아요. 하지만 방향은 한순간도 같지 않아요. 그래서 속도는 계속 변해요.',
        s: {r: 2, T: 2}, show: ['w', 'v'], lit: ['r', 'T', 'v', 'w'], ui: {marks: 1, v: 1},
      },
      {
        k: '속도의 변화', h: '두 화살표를 한곳에 모으면<br>변한 만큼이 보여요', p: '보라색이 두 순간 사이에 속도가 변한 양이에요. 뒤쪽 해머를 앞쪽 해머 가까이 끌어 보세요.',
        s: {r: 2, T: 2}, show: ['w', 'v'], lit: ['v'], ui: {two: 1, hodo: 1}, need: m => m.mem.d <= 16 * RAD && !m.hold,
        a: {
          h: '속도의 변화는<br>언제나 원의 중심을 가리켜요', show: ['w', 'v', 'a'], ui: {two: 1, hodo: 1, sure: 1},
          p: '두 순간이 가까울수록 변한 양을 걸린 시간으로 나눈 값이 19.7 m/s²에 다가가요. 이것이 중심을 향하는 구심 가속도예요.',
        },
      },
      {
        k: '크기', h: '화살표가 길수록, 빨리 돌수록<br>속도가 많이 변해요', p: '모아 놓은 화살표의 끝도 원을 그려요. 그 끝이 움직이는 빠르기가 가속도예요. 길이 v인 화살표가 1초에 ω만큼 돌아서 <b>a = vω</b>예요.',
        s: {r: 2, T: 2}, lit: ['w', 'v', 'a'], ui: {v: 1, a: 1, hodo: 1, clock: 1},
      },
      {
        k: '합치기', h: m => `${num(v1(m.s), 1)} m/s로 도는 해머의<br>가속도는 ${num(a1(m.s), 1)} m/s²예요`,
        p: '2 m 줄로 2초에 한 바퀴 돌 때예요. ω = 2π ÷ 2 = π rad/s, v = rω = 2π m/s, a = vω = 2π² m/s². 빠르기가 한결같아도 가속도는 0이 아니에요. 떨어지는 물체의 2배쯤 돼요.',
        s: {r: 2, T: 2}, ui: {v: 1, a: 1, name: 1},
      },
      {
        k: '그림자', h: '옆에서 빛을 비추면<br>그림자는 왔다 갔다 해요', p: '그림자는 끝에서 잠깐 멈추고 가운데에서 가장 빨라요. 가속도는 거꾸로 끝에서 가장 커요. 지나간 자취는 사인 곡선이에요. 나중에 배울 단진동이에요.',
        s: {r: 2, T: 2}, lit: ['T'], ui: {wall: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => swing.claim(m), p: '회색은 처음 모습이에요. 주황 손잡이로 줄의 길이도 바꿔 보세요. <b>a = v²/r = rω²</b>, T = 2πr/v',
        s: {r: 3, T: 2}, ui: {k: 1, v: 1, a: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '해머가 깃발로 날아가게<br>줄을 놓아 보세요', p: '파란 손잡이를 끌어 줄을 놓을 자리를 정하고 던져 보세요. 해머는 시계 반대 방향으로 돌아요.',
            s: {r: 2, T: 2, rel: 110}, b: {r: 2, T: 2}, show: [], fix: 1, ui: {aim: 1, wait: 1}, btn: '줄 놓기', throw: m => m.s.T * .75 + FAR / v1(m.s) + .25,
            ok: m => abs(twist(put(m.s) - GOAL)) < 5.5 * RAD, yes: '맞혔어요. 접선이 깃발을<br>지나는 자리예요',
            yp: '줄이 세로에서 30도쯤 기운 자리예요. 속도는 줄과 수직이라 가로에서 똑같이 30도 기울어요.',
            no: m => { const a = twist(put(m.s) - GOAL); return (a > 0 && a < 2.4 ? '깃발의 왼쪽으로 지나갔어요. 조금 더 일찍 놓아 보세요.' : '깃발의 오른쪽으로 지나갔어요. 조금 더 늦게 놓아 보세요.') + ' 놓는 순간 줄과 수직인 쪽으로 날아가요.'; },
          },
          {
            h: '같은 속력에서 줄만 절반이면<br>구심 가속도는 몇 배일까요?', p: '회색 해머의 줄은 2 m, 지금 해머의 줄은 1 m예요. 두 해머의 속력은 3.1 m/s로 똑같아요.',
            s: {r: 1, T: 2}, b: {r: 2, T: 4}, show: ['v'], fix: 1, ui: {ghost: 1, v: 1, nt: 1}, after: {a: 1},
            ask: ['절반', '그대로', '2배', '4배'], ok: 2, yes: '맞았어요. 2배예요',
            yp: '작은 원에서는 같은 속력으로도 두 배 빨리 돌아서요. a = v²/r에서 v가 같으니 반지름에 반비례해요.',
            why: ['반지름에 비례하는 것은 도는 시간이 같을 때예요. 지금은 속력이 같아요.', '속력이 같아도 작은 원에서는 방향이 더 빨리 바뀌어요.', '', '제곱이 붙는 것은 속력이에요. 속력은 바뀌지 않았어요.'],
          },
          {
            h: '장난감 기차의<br>구심 가속도는 얼마일까요?', p: '반지름 0.5 m인 둥근 길을 π초(약 3.1초)에 한 바퀴 돌아요. 속력은 한결같아요.',
            s: {r: .5, T: PI}, b: {r: .5, T: PI}, show: [], fix: 1, ui: {toy: 1}, after: {a: 1, v: 1},
            ask: ['0 m/s²', '1 m/s²', '2 m/s²', '4 m/s²'], ok: 2, yes: '맞았어요. 2 m/s²예요', yp: 'ω = 2π ÷ π = 2 rad/s예요. a = rω² = 0.5 × 2² = 2 m/s²이고, 중심을 향해요.',
            why: ['속력이 한결같아도 방향이 바뀌면 속도는 변해요. 그래서 가속도가 있어요.', '속력 v = rω의 값이에요. 여기에 각속도를 한 번 더 곱해야 해요.', '', '각속도의 제곱만 센 값이에요. 반지름도 곱해 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo(m), {ui, s, mem} = m;
      if (ui.aim && ui.wait) { const q = at(G, put(s), s.r); return [{id: 'rel', x: q[0], y: q[1], r: 46}]; }
      if (ui.two) { const q = at(G, 40 * RAD + mem.d, s.r); return [{id: 'mark', x: q[0], y: q[1], r: 44}]; }
      if (ui.k) return [{id: 'r', x: G.cx - s.r * G.k, y: G.cy, r: 34}];
      return [];
    },
    pull(m, id, x, y) {
      const G = geo(m), a = atan2(G.cy - y, x - G.cx);
      if (id === 'rel') m.set({rel: round(twist(a + PI / 2) / RAD)});
      if (id === 'mark') { let d = twist(a - 40 * RAD); if (d < -1) d += TAU; m.mem.d = clamp(d, 8 * RAD, 100 * RAD); }
      if (id === 'r') m.set({r: clamp(round((G.cx - x) / G.k * 10) / 10, .5, 3)}, 'r');
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, mem} = m, G = geo(m), {cx, cy, k, av, aa, aw, R} = G, fs = m.fs, v = v1(s), a = a1(s), r = s.r;
      const hot = i => m.hot === i || m.hold === i, kr = small ? 11 : 13;
      if (ui.toy) {
        /* 마룻바닥 */
        g.fillStyle = '#f6e9d3';
        g.fillRect(0, 0, w, h);
        for (let y = 0, i = 0; y < h; y += small ? 26 : 46, i++) {
          pen.line(g, [[0, y], [w, y]], 'rgba(160,120,70,.2)', 1.4);
          for (let x = (i % 2) * 90 + 60; x < w; x += 210) pen.line(g, [[x, y], [x, y + (small ? 26 : 46)]], 'rgba(160,120,70,.16)', 1.4);
        }
        train(g, G, mem.p, r);
        pen.dot(g, cx, cy, 4, C.soft);
        pen.line(g, [[cx, cy], at(G, 215 * RAD, r - .08)], C.soft, 1.8, [5, 4]);
        const q = at(G, 215 * RAD, r * .45);
        pen.chip(g, '0.5 m', q[0], q[1], fs, {c: LENT});
        if (ui.v) { const e = vArrow(g, G, mem.p, r, v * 1.6); pen.chip(g, '1 m/s', e[0], e[1] - 16, fs, {c: VEL, W: w}); }
        if (ui.a) { const e = into(at(G, mem.p, r), mem.p, k * .26); pen.arrow(g, ...at(G, mem.p, r), ...e, ACC, aw); pen.chip(g, '2 m/s²', e[0], e[1], fs, {c: ACC, W: w}); }
        return;
      }
      field(g, w, h, m, G);
      ring(g, cx, cy, r * k, 'rgba(35,96,196,.28)', small ? 3 : 4);

      /* 놓은 해머: 한 바퀴 돌다가 p0 에서 놓는다 */
      const fly = (p0, lead, u, mark) => {
        const wt = w1(s), T0 = lead * s.T, q0 = at(G, p0, r), far = Math.min(max(0, u - T0) * v, 9) * k;
        if (mark && u > T0) {
          pen.line(g, [q0, go(q0, p0, far)], 'rgba(35,96,196,.45)', small ? 3 : 4);
          for (let i = 0; i <= (u - T0) / (s.T / 12); i++) pen.dot(g, ...go(q0, p0, i * v * s.T / 12 * k), small ? 3 : 4, VEL);
        }
        if (mark) for (let i = 1; i < 12 * lead; i++) if (T0 - i * s.T / 12 <= u + 1e-6) pen.dot(g, ...at(G, p0 - i * 30 * RAD, r), small ? 3 : 4, 'rgba(35,96,196,.5)');
        if (u <= T0) {
          const p = p0 - wt * (T0 - u);
          spin(g, G, p, r);
          thrower(g, G, p, grip(r));
          return at(G, p, r).concat(p, 0);
        }
        const L = (r - grip(r)) * k, q = go(q0, p0, far), back = go(q0, p0, max(0, far - L)), hand = at(G, p0, grip(r)), f = min(1, far / L);
        /* 줄과 손잡이는 쇠공 뒤로 끌려간다 */
        const tail = [hand[0] * (1 - f) + back[0] * f, hand[1] * (1 - f) + back[1] * f], z = hypot(tail[0] - q[0], tail[1] - q[1]) || 1;
        thrower(g, G, p0 + min(.9, (u - T0) * 1.6), .6);
        hammer(g, G, [q[0] + (tail[0] - q[0]) / z * L, q[1] + (tail[1] - q[1]) / z * L], q);
        return q.concat(p0, 1);
      };

      if (ui.pick) {
        const q = at(G, DEG30, r), out = [q[0] + cos(DEG30) * k * 2.1, q[1] - sin(DEG30) * k * 2.1], arc = [];
        for (let i = 0; i <= 26; i++) arc.push(at(G, DEG30 + i * .075, r * (1 + .022 * i)));
        const c = '#51606d', lw = small ? 2.4 : 3, tan = go(q, DEG30, k * 2.7);
        const way = (P, t) => { P = P.filter(z => z[1] > m.A.y0 + (small ? 22 : 34)); const n = P.length; pen.line(g, P.slice(0, -1), c, lw, [8, 6]); pen.arrow(g, ...P[n - 2], ...P[n - 1], c, lw); pen.chip(g, t, P[n - 1][0], P[n - 1][1] - (small ? 13 : 19), fs + 1, {c: C.ink, W: w}); };
        way(arc, '가');
        way([q, [q[0] + (tan[0] - q[0]) * .9, q[1] + (tan[1] - q[1]) * .9], tan], '나');
        way([q, [q[0] + (out[0] - q[0]) * .88, q[1] + (out[1] - q[1]) * .88], out], '다');
        spin(g, G, mem.p, r);
        thrower(g, G, mem.p, grip(r));
        ring(g, ...q, R + (small ? 6 : 9), C.red, small ? 2.5 : 3.5);
        pen.chip(g, '여기서 놓기', q[0] - (small ? 16 : 24), q[1] + (small ? 30 : 44), fs, {c: C.red, W: w});
        return;
      }
      if (ui.fly) {
        const u = still ? s.T + .55 : m.t % (s.T + 1.9), [x, y, p, free] = fly(DEG30, 1, u, 1), e = [x - sin(p) * v * av, y - cos(p) * v * av];
        pen.arrow(g, x, y, ...e, VEL, aw);
        pen.chip(g, `${num(v, 1)} m/s`, e[0] + (small ? 6 : 10), e[1] - (small ? 6 : 8), fs, {al: 'left', c: VEL, W: w});
        if (free) { const q = at(G, DEG30, r); pen.line(g, [[cx, cy], q], 'rgba(60,75,90,.5)', 2, [5, 5]); pen.chip(g, '접선 방향', ...go(q, DEG30, k * 1.35).map((z, i) => z + (i ? 0 : small ? 12 : 18)), fs, {al: 'left', c: C.ink, W: w}); }
        return;
      }
      if (ui.aim) {
        const q = at(G, put(s), r), F = spot(G, r), f = small ? 34 : 54;
        oval(g, F[0], F[1] + 2, small ? 10 : 16, small ? 4 : 6, 'rgba(60,80,40,.25)');
        pen.line(g, [F, [F[0], F[1] - f]], '#5a4632', small ? 3 : 4);
        pen.area(g, [[F[0], F[1] - f], [F[0] + f * .62, F[1] - f * .78], [F[0], F[1] - f * .56]], C.red);
        if (ui.wait) {
          spin(g, G, put(s), r);
          thrower(g, G, put(s), grip(r));
          pen.knob(g, ...q, VEL, PI / 2 - put(s), hot('rel'), kr);
          pen.chip(g, '놓을 자리', q[0] + cos(put(s)) * (small ? 30 : 46), q[1] - sin(put(s)) * (small ? 28 : 40), fs, {al: cos(put(s)) > -.3 ? 'left' : 'right', c: VEL, W: w});
        } else {
          pen.line(g, [[cx, cy], q], 'rgba(60,75,90,.45)', 2, [5, 5]);
          fly(put(s), .75, min(m.t, s.T * .75 + FAR / v), 1);
          if (m.t > s.T * .75 + .3 && hypot(q[0] - at(G, GOAL, r)[0], q[1] - at(G, GOAL, r)[1]) < k * .22) {
            pen.line(g, [[cx, cy], [cx, cy + r * k * 1.05]], 'rgba(60,75,90,.6)', 1.8, [4, 4]);
            pen.chip(g, `${num(s.rel)}°`, cx + (small ? 14 : 24), cy + r * k * .82, fs, {c: C.ink});
          }
        }
        return;
      }
      if (ui.two) {
        const p1 = 40 * RAD, d = mem.d, p2 = p1 + d, pm = p1 + d / 2, q1 = at(G, p1, r), q2 = at(G, p2, r), qm = at(G, pm, r);
        for (const [p, z] of [[p1, .55], [p2, 1]]) spin(g, G, p, r, z);
        thrower(g, G, p2, grip(r));
        ring(g, cx, cy, r * k, VEL, small ? 4 : 5, null, -p2, -p1);
        const L = 2 * v * sin(d / 2) * av, e1 = go(q1, p1, v * av), e2 = go(q2, p2, v * av);
        pen.line(g, [qm, [cx, cy]], 'rgba(160,58,148,.6)', 2, [5, 5]);
        pen.dot(g, cx, cy, small ? 3.5 : 5, ACC);
        pen.arrow(g, ...q1, ...e1, '#6f9be0', aw);
        pen.arrow(g, ...q2, ...e2, VEL, aw);
        pen.arrow(g, ...qm, ...into(qm, pm, L), ACC, aw);
        pen.ball(g, ...q1, R, '#4a5764');
        pen.knob(g, ...q2, VEL, PI / 2 - p2, hot('mark'), kr);
        /* 한곳에 모은 화살표 */
        const [ox, oy, z] = panel(g, w, h, m, G, '한곳에 모으면', 1), t1 = [ox - sin(p1) * v * z, oy - cos(p1) * v * z], t2 = [ox - sin(p2) * v * z, oy - cos(p2) * v * z];
        pen.arrow(g, ox, oy, ...t1, '#6f9be0', aw);
        pen.arrow(g, ox, oy, ...t2, VEL, aw);
        pen.arrow(g, ...t1, ...t2, ACC, aw);
        pen.dot(g, ox, oy, small ? 3 : 4.5, C.ink);
        const T = `변화 ÷ 시간 = ${num(M.avgAccel(r, s.T, d), 1)}${small ? '' : ' m/s²'}`;
        pen.chip(g, T, ox, oy + v * z * .42 + (small ? 14 : 26), fs - (small ? .5 : 0), {c: ACC, W: w});
        return;
      }
      if (ui.wall) {
        const p = mem.p, q = at(G, p, r), x = cx + r * k + (small ? 26 : 52), wd = small ? 8 : 14, y = q[1], x2 = w - (small ? 6 : 24), sp = (x2 - x - wd) / (s.T * 1.6);
        const L = g.createLinearGradient(m.A.x0, 0, x, 0);
        L.addColorStop(0, 'rgba(255,214,92,0)');
        L.addColorStop(.3, 'rgba(255,214,92,.42)');
        L.addColorStop(1, 'rgba(255,214,92,.3)');
        g.fillStyle = L;
        g.fillRect(m.A.x0, cy - r * k * 1.12, x - m.A.x0, r * k * 2.24);
        ring(g, cx, cy, r * k, 'rgba(35,96,196,.3)', small ? 3 : 4);
        for (const o of [-1, 0, 1]) pen.arrow(g, cx - r * k - (small ? 6 : 34), cy + o * r * k * .82, cx - r * k + (small ? 16 : 12) - abs(o) * 0, cy + o * r * k * .82, '#d99a00', small ? 2.5 : 3.5);
        /* 담과 자취가 남는 종이 */
        pen.box(g, x + wd, cy - r * k * 1.14, x2 - x - wd, r * k * 2.28, 6, 'rgba(255,255,255,.86)');
        pen.line(g, [[x + wd, cy], [x2, cy]], C.line, 2);
        const path = [];
        for (let i = 0; i <= 70; i++) { const u = i / 70 * s.T * 1.6; path.push([x + wd + u * sp, cy - r * k * sin(p - w1(s) * u)]); }
        pen.line(g, path, VEL, small ? 3 : 4);
        pen.box(g, x, cy - r * k * 1.14, wd, r * k * 2.28, 3, '#c9a77c');
        pen.line(g, [q, [x, y]], 'rgba(90,70,20,.55)', 2, [5, 5]);
        spin(g, G, p, r);
        thrower(g, G, p, grip(r));
        oval(g, x + wd / 2, y, wd * .7, R * 1.05, '#33404b');
        const vy = -cos(p) * v * av * .8, ay = sin(p) * a * aa * 1.1, xa = x + wd + (small ? 12 : 22);
        if (abs(vy) > 5) pen.arrow(g, x - (small ? 9 : 14), y, x - (small ? 9 : 14), y + vy, VEL, aw);
        if (abs(ay) > 5) pen.arrow(g, xa, y, xa, y + ay, ACC, aw);
        pen.chip(g, '그림자의 자취', (x + wd + x2) / 2, cy - r * k * 1.14 + (small ? 2 : 4), fs, {c: VEL, W: w});
        pen.chip(g, abs(cos(p)) < .22 ? '잠깐 멈춤' : abs(sin(p)) < .3 ? '가장 빠름' : '그림자', x + wd + (small ? 24 : 42), clamp(y, cy - r * k + (small ? 14 : 20), cy + r * k), fs, {al: 'left', c: abs(cos(p)) < .22 ? ACC : C.ink, W: w});
        return;
      }

      /* 도는 해머와 화살표 */
      const p = mem.p, q = at(G, p, r), diff = s.r !== b.r || s.T !== b.T;
      if (ui.ghost && diff) {
        const pb = mem.q;
        ring(g, cx, cy, b.r * k, 'rgba(80,96,112,.6)', 2.2, [7, 6]);
        const e = at(G, pb, b.r);
        pen.line(g, [[cx, cy], e], 'rgba(80,96,112,.5)', 1.8);
        if (ui.a) aArrow(g, G, pb, b.r, a1(b), '#a3aeb7', small ? 3 : 4.5);
        vArrow(g, G, pb, b.r, v1(b), '#a3aeb7', small ? 3 : 4.5);
        pen.ball(g, ...e, R * .9, GREY);
      }
      if (ui.marks) {
        for (let i = 0; i < 12; i++) pen.dot(g, ...at(G, i * 30 * RAD, r), small ? 3.4 : 5, VEL);
        for (let i = 0; i < 6; i++) vArrow(g, G, i * 60 * RAD + 10 * RAD, r, v, 'rgba(35,96,196,.3)', small ? 3 : 4.5);
      }
      spin(g, G, p, r);
      thrower(g, G, p, grip(r));
      if (ui.a) {
        const e = aArrow(g, G, p, r, a);
        pen.ball(g, ...q, R, '#4a5764');
        if (ui.name || ui.k) pen.chip(g, `${num(a, 1)} m/s²`, e[0] + sin(p) * (small ? 26 : 44), e[1] + cos(p) * (small ? 18 : 28), fs, {c: ACC, W: w});
      }
      if (ui.v && ui.clock && small) vArrow(g, G, p, r, v);
      else if (ui.v) {
        const e = vArrow(g, G, p, r, v), o = small ? 24 : 40;
        pen.chip(g, ui.name || ui.k || ui.marks || ui.ghost ? `${num(v, 1)} m/s` : '속도', clamp(e[0] + cos(p) * o, m.A.x0 + 40, w - 40), clamp(e[1] - sin(p) * o * .7, m.A.y0 + 12, h - 14), fs, {c: VEL, W: w});
      }
      if (ui.clock) {
        const [ox, oy, z] = panel(g, w, h, m, G, '속도 화살표만 모으면'), tip = [ox - sin(p) * v * z, oy - cos(p) * v * z];
        ring(g, ox, oy, v * z, 'rgba(160,58,148,.3)', small ? 3 : 4);
        ring(g, ox, oy, v * z, ACC, small ? 3 : 4, null, -p - PI / 2, -p - PI / 2 + .9);
        pen.arrow(g, ox, oy, ...tip, VEL, aw);
        pen.arrow(g, ...tip, tip[0] - cos(p) * a * z * .3, tip[1] + sin(p) * a * z * .3, ACC, aw);
        pen.dot(g, ox, oy, small ? 3 : 4.5, C.ink);
      }
      if (ui.k) {
        const x = cx - r * k;
        pen.line(g, [[cx - k * .42, cy], [x, cy]], LEN, small ? 2.5 : 3.5);
        pen.chip(g, `${num(r, 1)} m`, cx - max(r * k * .62, k * .7), cy + (small ? 17 : 24), fs, {c: LENT});
        pen.knob(g, x, cy, LEN, 'x', hot('r'), kr);
      }
    },
  };
  /* 속도 화살표를 모아 그리는 흰 판. 가운데와 배율을 돌려준다 */
  const panel = (g, w, h, m, G, t, low) => {
    const {small} = m, R = min(G.W * .165, G.H * (small ? .3 : .27)), x = w - R - (small ? 20 : 44), y = G.cy + (small ? 4 : 0) + (low ? R * .28 : 0);
    const pad = small ? 14 : 28;
    g.save();
    g.shadowColor = 'rgba(40,60,40,.16)';
    g.shadowBlur = 12;
    pen.box(g, x - R - pad, y - R - pad - (small ? 12 : 16), (R + pad) * 2, (R + pad) * 2 + (small ? 12 : 16), 16, 'rgba(255,255,255,.92)');
    g.restore();
    pen.text(g, t, x, y - R - (small ? 13 : 24), small ? 13 : 15, {halo: 0, c: C.soft});
    return [x, y, R / v1(m.s) * (low ? .95 : .86)];
  };

  /* ══ 2. 자전거의 톱니와 바퀴 ══
     오른쪽으로 달리는 자전거를 옆에서 본다. 길이는 cm, 앞 톱니 10 cm, 바퀴 35 cm. 실제보다 5배 천천히 보여 준다 */
  const RA = 10, RW = 35, GAP = 43, SLOW = .2, FAST = '#17458f', MILL = 62;
  const bt = s => M.belt(RA, s.rB, 1 / s.n), cv = s => bt(s).v, fB = s => 1 / bt(s).TB, big = s => (s.mill ? s.rB : RW), rim = s => M.speed(big(s), bt(s).TB) / 100;
  const geoB = m => {
    const {w, h, A, small, s, mem} = m, W = w - A.x0, H = h - A.y0, gb = small ? 24 : 46;
    if (s.mill) { const z = min(W / (MILL + 40 + 12), H / 70); return {z, x: A.x0 + W / 2 - (MILL + 40) / 2 * z + 10 * z, y: A.y0 + H / 2 + (small ? 0 : 8), yg: h - (small ? 12 : 30), d: MILL}; }
    const z0 = (H - gb - (small ? 6 : 10)) / 72, z1 = min(W / 71, H / 41), z2 = min(W / 71, (H - (small ? 74 : 124)) / 35.5), q = mem.z || 0, zz = mem.bars ? mix(z1, z2, mem.bars) : z1, z = mix(z0, zz, q);
    const xf = A.x0 + 36.5 * z0 + (small ? 4 : 20), xz = A.x0 + W / 2 - GAP / 2 * zz, yf = h - gb - 36.4 * z0, yz = A.y0 + mix(H / 2, 17.6 * z2 + (small ? 2 : 8), mem.bars || 0);
    return {z, x: mix(xf, xz, q), y: mix(yf, yz, q), yg: mix(h - gb, h + 40, q * q), d: GAP};
  };
  const mix = Flow.mix;
  /* 두 바퀴에 걸린 체인: 길이 u 인 곳의 자리와 방향. 위쪽 줄이 앞으로 간다. b 뒤, a 앞 */
  const loop = (G, b, a, d = G.d) => {
    const be0 = Math.asin((a - b) / d), L = d * cos(be0), F = a * (PI + 2 * be0), B = b * (PI - 2 * be0), all = 2 * L + F + B, t = -(PI / 2 + be0), {x, y, z} = G;
    return {
      all, at(u) {
        u = (u % all + all) % all;
        let q, o, r;
        if (u < L) { const k = u / L; return [x + z * mix(b * cos(t), d + a * cos(t), k), y + z * mix(b * sin(t), a * sin(t), k), -be0]; }
        if ((u -= L) < F) { q = t + u / a; o = d; r = a; } else if ((u -= F) < L) { const k = u / L; return [x + z * mix(d + a * cos(t), b * cos(t), k), y - z * mix(a * sin(t), b * sin(t), k), PI + be0]; } else { u -= L; q = -t + u / b; o = 0; r = b; }
        return [x + z * (o + r * cos(q)), y + z * r * sin(q), q + PI / 2];
      },
    };
  };
  const cog = (g, x, y, r, n, p, c, z, dark) => {
    const P = [], t = min(.75, r * .12) * z;
    for (let i = 0; i < n; i++) for (const [k, q] of [[0, -1], [.28, 1], [.5, 1], [.78, -1]]) { const a = p + (i + k) / n * TAU; P.push([x + cos(a) * (r * z + q * t * .5), y + sin(a) * (r * z + q * t * .5)]); }
    pen.area(g, P, c);
    if (dark) { g.beginPath(); g.arc(x, y, r * z * .72, 0, 7); g.fillStyle = dark; g.fill(); }
  };
  /* f 를 주면 그 자리에서 왼쪽(글이 있는 쪽)으로 옅어진다 */
  const wheel = (g, x, y, z, p, a = 1, f = 0) => {
    const tone = c => { if (!f) return c; const q = g.createLinearGradient(f - 30, 0, f + 130, 0); q.addColorStop(0, c + '00'); q.addColorStop(1, c + 'ff'); return q; };
    g.save();
    g.globalAlpha *= a;
    for (let i = 0; i < 18; i++) { const q = p + i / 18 * TAU, o = (i % 2 ? 1 : -1) * .32; pen.line(g, [[x + cos(q + o) * 2.4 * z, y + sin(q + o) * 2.4 * z], [x + cos(q) * 32 * z, y + sin(q) * 32 * z]], tone('#a3afb8'), max(1, z * .16)); }
    ring(g, x, y, 32.2 * z, tone('#c4ced5'), max(2, z * 1));
    ring(g, x, y, 34 * z, tone('#38444f'), max(3, z * 2.2));
    pen.dot(g, x, y, 2.6 * z, '#8a96a0');
    g.restore();
  };
  const FRAME = '#e3a02f', FRAMED = '#c07f16';
  const still0 = (g, w, h, m) => !!m.s.mill;   /* 벨트 문제에서는 작은 그래프를 그리지 않는다 */
  const cross = (x, y, q, L) => [x + cos(q) * L, y + sin(q) * L];
  const bike = {
    k: '톱니와 바퀴', nick: '자전거의 톱니와 바퀴',
    s: {n: 1, rB: 5, mill: 0}, b: {n: 1, rB: 5, mill: 0}, act: 'rB', cols: '1.15fr 1fr 1fr 1.1fr',
    n: {
      n: {i: 1, at: [0, 0], n: s => (s.mill ? '작은 바퀴 회전수' : '페달 회전수'), u: '바퀴/초', min: .5, max: 2, step: .1, d: 1, c: TIME, tag: (s, b) => (s.mill || s.n === b.n ? '' : times(s.n / b.n))},
      rB: {i: 1, at: [0, 1], n: s => (s.mill ? '큰 바퀴의 반지름' : '뒤 톱니의 반지름'), u: 'cm', min: 2.5, max: 10, step: .5, d: 1, c: LEN, t: LENT},
      c: {at: [1, 0], n: s => (s.mill ? '벨트의 빠르기' : '체인의 빠르기'), u: 'cm/s', d: 1, c: VEL, f: cv, pic: still0, e: s => `둘레 62.8 cm × ${tint(TIME, num(s.n, 1) + '바퀴')}`},
      f: {at: [2, 0], n: s => (s.mill ? '큰 바퀴 회전수' : '뒷바퀴 회전수'), u: '바퀴/초', d: 1, c: TURN, f: fB, pic: still0, e: s => `${tint(VEL, num(cv(s), 1) + ' cm/s')} ÷ 둘레 ${tint(LENT, num(TAU * s.rB, 1) + ' cm')}`},
      V: {at: [3, .5], n: s => (s.mill ? '큰 바퀴 가장자리의 빠르기' : '자전거의 빠르기'), u: 'm/s', d: 1, c: FAST, f: rim, pic: still0, e: s => `둘레 ${num(TAU * big(s) / 100, 1)} m × ${tint(TURN, num(fB(s), 1) + '바퀴')}`},
    },
    l: [['n', 'c'], ['c', 'f'], ['rB', 'f', '작을수록 여러 번 돌아요'], ['f', 'V']],
    claim(m) {
      const {s, b} = m, q = s.n / b.n, r = s.rB / b.rB, f = q / r;
      if (one(q) && one(r)) return '뒤 톱니나 페달의 빠르기를<br>바꿔 보세요';
      if (one(q)) return `뒤 톱니가 ${times(r)}면<br>뒷바퀴는 ${times(f)}로 돌아요`;
      if (one(r)) return `페달을 ${times(q)}로 밟으면<br>모두 ${be(times(q))}`;
      return one(f) ? '더 밟아도 톱니가 커서<br>뒷바퀴는 그대로예요' : `뒷바퀴가 도는 빠르기는<br>처음의 ${be(times(f))}`;
    },
    enter(m) {
      const {ui, mem} = m, z = ui.zoom ? 1 : 0, first = mem.p === undefined;
      Object.assign(mem, {p: 0, q: 0, u: 0, x: first ? 0 : mem.x, zt: z, bt: ui.bars ? 1 : 0, off: 0});
      if (first || still) { mem.z = z; mem.bars = mem.bt; }
    },
    tick(m, e) {
      const {mem, s, ui} = m, k = min(1, e * 5);
      mem.zt = ui.zoom ? 1 : 0;
      mem.z += (mem.zt - mem.z) * k;
      mem.bars += ((ui.bars ? 1 : 0) - mem.bars) * k;
      if (ui.hush || ui.wait) return;
      /* 예상과 둘레 재기는 페달 한 바퀴마다 잠깐 멈춘다 */
      if (ui.once) { mem.off += e; const T = 1 / s.n / SLOW; if (mem.off > T + 1.6) { mem.off = 0; mem.p = mem.q = mem.u = 0; } if (mem.off > T) { mem.p = TAU; mem.q = TAU * RA / s.rB; mem.u = TAU * RA; return; } }
      const d = e * SLOW * TAU * s.n;
      mem.p += d;
      mem.q += d * RA / s.rB;
      mem.u += d * RA;
      mem.x += d * RA / s.rB * RW;
    },
    steps: [
      {
        k: '예상', h: '페달을 한 바퀴 돌리면<br>뒷바퀴는 몇 바퀴 돌까요?', p: '앞 톱니의 반지름은 10 cm, 뒤 톱니는 5 cm예요. 둘은 체인으로 이어져 있어요.',
        s: {n: 1, rB: 5, mill: 0}, show: [], ui: {hush: 1, size: 1}, ask: ['반 바퀴', '한 바퀴', '두 바퀴'], ok: 2,
        a: {
          h: '두 바퀴 돌아요.<br>작은 톱니가 더 바빠요', show: ['c', 'f'], ui: {once: 1, count: 1},
          p: ['거꾸로예요. 체인이 앞 톱니를 한 바퀴 지나는 동안, 작은 뒤 톱니는 두 번 돌아야 해요.', '체인으로 이으면 똑같이 돌 것 같지요. 그런데 똑같은 것은 도는 수가 아니라 체인이 지나가는 빠르기예요.', '맞아요. 체인이 앞 톱니를 한 바퀴 지나는 동안, 작은 뒤 톱니는 두 번 돌아요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '체인', h: '체인에 걸린 곳은<br>모두 같은 빠르기로 움직여요', p: '체인은 늘어나지도 미끄러지지도 않아요. 그래서 두 톱니의 가장자리와 체인의 속력이 모두 같아요. 크기가 달라도 화살표의 길이가 같아요.',
        s: {n: 1, rB: 5, mill: 0}, show: ['c'], lit: ['n', 'c'], ui: {zoom: 1, vel: 1},
      },
      {
        k: '도는 수', h: '둘레가 절반이면<br>같은 길이에 두 번 돌아요', p: '체인 62.8 cm가 지나가면 앞 톱니는 한 번, 뒤 톱니는 두 번 돌아요. 가장자리의 속력이 같으면 각속도는 반지름에 반비례해요. 두 톱니의 각속도가 같다고 여기기 쉬워요.',
        s: {n: 1, rB: 5, mill: 0}, show: ['c', 'f'], lit: ['c', 'rB', 'f'], ui: {zoom: 1, bars: 1, once: 1},
      },
      {
        k: '한 축', h: '한 축에서는 함께 돌고<br>바깥쪽일수록 빨라요', p: '뒤 톱니와 뒷바퀴는 한 축에 붙어 있어서 각속도가 같아요. 반지름이 7배인 바퀴 가장자리는 톱니보다 7배 빨라요. <b>v = rω</b>',
        s: {n: 1, rB: 5, mill: 0}, lit: ['f', 'V'], ui: {spoke: 1},
      },
      {
        k: '구심 가속도', h: '속력이 같으면<br>작은 원에서 더 급하게 꺾여요', p: '체인으로 이은 두 톱니는 속력이 같아서 a = v²/r, 작은 쪽이 2배예요. 한 축에서는 거꾸로 a = rω²이라 바깥쪽일수록 커요.',
        s: {n: 1, rB: 5, mill: 0}, lit: ['c', 'rB'], ui: {zoom: 1, vel: 1, acc: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => bike.claim(m), p: '회색은 처음 크기의 톱니예요. 실제보다 5배 천천히 보여 줘요. 체인으로 이으면 <b>v가 같고</b>, 한 축이면 <b>ω가 같아요</b>.',
        s: {n: 1, rB: 2.5, mill: 0}, ui: {k: 1, size: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '뒷바퀴가 1초에 4바퀴 돌게<br>뒤 톱니를 골라 보세요', p: '페달은 1초에 한 바퀴 돌고, 앞 톱니의 반지름은 10 cm예요. 뒤 톱니의 막대를 옮기고 밟아 보세요.',
            s: {n: 1, rB: 7, mill: 0}, b: {n: 1, rB: 7}, show: ['c'], fix: ['n'], act: 'rB', ui: {zoom: 1, wait: 1}, btn: '밟아 보기', throw: () => 2.2,
            ok: m => abs(fB(m.s) - 4) < .05, yes: '맞았어요. 2.5 cm예요', yp: '반지름이 앞 톱니의 4분의 1이면 둘레도 4분의 1이에요. 같은 체인 길이에 네 번 돌아요.',
            no: m => `뒷바퀴가 1초에 ${trim(fB(m.s))}바퀴 돌았어요. ${fB(m.s) < 4 ? '둘레가 더 작아야 여러 번 돌아요.' : '너무 많이 돌았어요.'} 앞 톱니 반지름의 몇 분의 1이어야 할까요?`,
          },
          {
            h: '작은 바퀴가 1초에 3바퀴 돌면<br>큰 바퀴 한 바퀴는 몇 초일까요?', p: '벨트로 이은 두 바퀴예요. 반지름은 10 cm와 30 cm이고, 벨트는 미끄러지지 않아요.',
            s: {n: 3, rB: 30, mill: 1}, b: {n: 2, rB: 10, mill: 1}, show: [], fix: 1, ui: {hush: 1, size: 1}, after: {hush: 0, vel: 1}, jump: 1,
            ask: ['1/9초', '1/3초', '1초', '3초'], ok: 2, yes: '맞았어요. 1초예요', yp: '가장자리의 속력이 같으니 각속도는 반지름에 반비례해요. 큰 바퀴는 3분의 1만큼, 1초에 한 바퀴 돌아요.',
            why: ['큰 바퀴가 더 빨리 돈다고 본 값이에요. 둘레가 길수록 한 바퀴에 오래 걸려요.', '두 바퀴가 함께 돈다고 본 값이에요. 그것은 한 축에 붙어 있을 때예요.', '', '작은 바퀴가 한 바퀴 도는 시간을 다시 구해 보세요. 1초에 3바퀴 돌아요.'],
          },
          {
            h: '바퀴 가장자리의 구심 가속도는<br>반사판의 몇 배일까요?', p: '주황 반사판은 축과 가장자리의 가운데에 붙어 있어요. 둘은 한 축에서 함께 돌아요.',
            s: {n: 1, rB: 5, mill: 0}, b: {n: 1, rB: 5}, show: [], fix: 1, ui: {tag: 1, slow: 1}, after: {tag: 2}, jump: 1,
            ask: ['절반', '같다', '2배', '4배'], ok: 2, yes: '맞았어요. 2배예요', yp: '함께 돌면 각속도가 같아서 a = rω², 반지름에 비례해요. 속력도 2배예요.',
            why: ['반지름에 반비례하는 것은 속력이 같을 때예요. 한 축에서는 각속도가 같아요.', '함께 돌아도 바깥쪽은 더 큰 원을 그려요.', '', '속력이 2배라 v²은 4배지만 반지름도 2배예요. a = v²/r로 다시 견주어 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, b, ui, small, mem, A} = m, G = geoB(m), {x, y, z, yg, d} = G, fs = m.fs, rB = s.rB, fx = x + d * z, aw = small ? 4 : 6, q0 = mem.z || 0;
      const big0 = s.mill, chain = loop(G, big0 ? RA : rB, big0 ? rB : RA), belt = big0 ? '#9a6a3c' : '#4b5761', vel = cv(s), av = z * (big0 ? .062 : .16);
      if (big0) {
        /* 벨트로 도는 작업장 */
        pen.fade(g, 0, 0, w, h, '#fbf3e4', '#f4e6cd');
        for (let i = 0; i * 74 < w; i++) pen.line(g, [[i * 74 + 20, 0], [i * 74 + 20, yg]], 'rgba(150,110,60,.14)', 1.6);
        pen.box(g, 0, yg, w, h - yg, 0, '#d9c19a');
        pen.box(g, 0, yg, w, 3, 0, '#c4a877');
        pen.area(g, [[x - 7 * z, yg], [x - 3 * z, y - 2 * z], [x + 3 * z, y - 2 * z], [x + 7 * z, yg]], '#a9794a');
        pen.area(g, [[fx - 9 * z, yg], [fx - 3.4 * z, y - 2 * z], [fx + 3.4 * z, y - 2 * z], [fx + 9 * z, yg]], '#a9794a');
        const iron = (X, r, p, n, c) => {
          for (let i = 0; i < n; i++) { const a = p + i / n * TAU; pen.line(g, [[X, y], cross(X, y, a, (r - 1) * z)], c, z * 1.7); }
          ring(g, X, y, (r - 1) * z, c, z * 2.1);
          pen.dot(g, X, y, 2.8 * z, c);
          pen.dot(g, X, y, 1.2 * z, '#e9edf0');
          pen.dot(g, ...cross(X, y, p, (r - 1) * z), max(4, z * .9), '#ffd34d');
        };
        iron(x, RA, mem.p, 4, '#5f7488');
        iron(fx, rB, mem.p * RA / rB, 6, '#48647c');
      } else {
        /* 하늘과 길. 달리는 만큼 뒤로 흐른다 */
        pen.fade(g, 0, 0, w, h, '#c5e0f7', '#eff8fe');
        const go1 = mem.x * z, hill = yg - (small ? 10 : 18);
        g.fillStyle = '#d3e8f4';
        g.beginPath();
        g.moveTo(0, h);
        for (let i = 0; i <= 40; i++) { const X = w * i / 40, u = (X + go1 * .04) / (small ? 90 : 170); g.lineTo(X, hill - (small ? 34 : 70) * (1 + .5 * sin(u) + .3 * sin(u * 2.3 + 1)) * (1 - q0 * .4)); }
        g.lineTo(w, h);
        g.fill();
        const step = small ? 170 : 330;
        for (let i = -1; i * step < w + step * 2; i++) {
          const X = i * step - go1 * .22 % step, H = (small ? 52 : 104) * (1 + .18 * sin((i + floor(go1 * .22 / step)) * 2.1));
          if (yg - H > h) continue;
          g.globalAlpha = A.x0 ? clamp((X - A.x0 + 40) / 120, 0, 1) : 1;
          pen.box(g, X - H * .035, yg - H * .5, H * .07, H * .5, 2, '#9a7a58');
          for (const [a, c, r] of [[-.17, .55, .2], [.16, .57, .2], [0, .78, .23]]) pen.dot(g, X + a * H, yg - c * H, r * H, '#a9cd8d');
        }
        g.globalAlpha = 1;
        pen.box(g, 0, yg - (small ? 3 : 5), w, small ? 8 : 12, 0, '#b9d79c');
        pen.box(g, 0, yg, w, max(1, h - yg), 0, '#c8ced3');
        pen.box(g, 0, yg, w, small ? 2 : 3, 0, '#a9b2b9');
        const ds = small ? 60 : 120;
        for (let X = -(go1 % ds); X < w; X += ds) pen.box(g, X, yg + (h - yg) * .55, ds * .5, small ? 3 : 5, 2, '#fff');
        /* 자전거: 뒤쪽 크랭크, 바퀴, 뼈대 */
        const bx = fx, X = c => x + c * z, Y = c => y + c * z, tw = max(3, z * 2.6), faint = 1 - q0 * .72;
        g.globalAlpha = faint;
        oval(g, X(0), yg + 3, 26 * z, small ? 2.5 : 4, 'rgba(40,50,60,.2)');
        oval(g, X(103), yg + 3, 26 * z, small ? 2.5 : 4, 'rgba(40,50,60,.2)');
        g.globalAlpha = 1;
        const back = cross(bx, y, mem.p + PI, 17 * z);
        pen.line(g, [[bx, y], back], '#7d8a95', z * 1.7);
        pen.box(g, back[0] - 4.5 * z, back[1] - .9 * z, 9 * z, 1.9 * z, z * .6, '#5b6671');
        wheel(g, X(0), y, z, mem.q, faint, q0 > .02 && A.x0);
        wheel(g, X(103), y, z, mem.q, faint);
        g.globalAlpha = mix(1, .5, q0);
        pen.line(g, [[X(GAP + 47), Y(-52)], [X(GAP + 51), Y(-36)], [X(103), y]], '#6d7a85', tw * .8);
        pen.line(g, [[X(0), y], [X(29), Y(-50)]], FRAMED, tw * .6);
        pen.line(g, [[X(29), Y(-50)], [X(GAP + 47), Y(-50)]], FRAME, tw);
        pen.line(g, [[bx, y], [X(GAP + 50), Y(-38)]], FRAME, tw * 1.15);
        pen.line(g, [[bx, y], [X(27), Y(-60)]], FRAME, tw);
        pen.line(g, [[X(0), y], [bx, y]], FRAMED, tw * .7);
        g.globalAlpha = 1;
        /* 맨 위 막대의 글자가 보이게 하늘로 덮는다 */
        if (A.x0) { const q = g.createLinearGradient(0, 34, 0, 82); q.addColorStop(0, 'rgba(201,227,248,.94)'); q.addColorStop(1, 'rgba(201,227,248,0)'); g.fillStyle = q; g.fillRect(0, 0, w, 82); }
      }
      /* 톱니와 체인 */
      const pq = big0 ? mem.p * RA / rB : mem.p;
      if (!big0) {
        cog(g, fx, y, RA, 38, mem.p, '#5d6b77', z, '#eef3f7');
        for (let i = 0; i < 5; i++) pen.line(g, [[fx, y], cross(fx, y, mem.p + i / 5 * TAU, 7.6 * z)], '#5d6b77', z * 1.1);
        cog(g, x, y, rB, max(9, round(rB * 3.8)), mem.q, '#d9640c', z, rB > 3 ? '#ffe2c9' : null);
        for (let i = 0; i < 4 && rB > 3; i++) pen.line(g, [[x, y], cross(x, y, mem.q + i / 4 * TAU, rB * .76 * z)], '#d9640c', z * .8);
        if ((ui.k || ui.wait === 0) && !one(rB / b.rB)) ring(g, x, y, b.rB * z, '#5c6a76', 2, [5, 4]);
      }
      const N = 150, P = [];
      for (let i = 0; i <= N; i++) P.push(chain.at(chain.all * i / N));
      pen.line(g, P, belt, big0 ? max(3, z * 1.3) : max(2.6, z * 1.05));
      g.beginPath();
      P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.strokeStyle = big0 ? 'rgba(255,240,215,.5)' : '#aebac3';
      g.lineWidth = big0 ? 1.4 : max(1.2, z * .42);
      g.lineCap = 'butt';
      g.setLineDash(big0 ? [z * 2, z * 4] : [z * .75, z * .9]);
      g.lineDashOffset = -mem.u * z;
      g.stroke();
      g.setLineDash([]);
      g.lineDashOffset = 0;
      if (!big0) {
        /* 앞쪽 크랭크와 페달 */
        const e = cross(fx, y, mem.p, 17 * z);
        pen.line(g, [[fx, y], e], '#8f9ca6', z * 2);
        pen.line(g, [[fx, y], e], '#c3ccd3', z * 1.1);
        pen.box(g, e[0] - 4.8 * z, e[1] - 1 * z, 9.6 * z, 2.1 * z, z * .6, '#39454f');
        pen.dot(g, fx, y, 2 * z, '#5d6b77');
        pen.dot(g, x, y, min(1.5, rB * .4) * z, '#5d6b77');
        /* 도는 것을 알아보게 하는 점 */
        if (!ui.tag && !(q0 > .3 && A.x0)) pen.dot(g, ...cross(x, y, mem.q - PI / 2, 32.2 * z), max(3.4, z * 1.1), C.red);
        pen.dot(g, ...cross(x, y, mem.q - PI / 2, rB * .82 * z), max(2.4, z * .42), '#fff');
        pen.dot(g, ...cross(fx, y, mem.p - PI / 2, 8.4 * z), max(2.4, z * .42), '#fff');
      }

      /* ── 이름표와 화살표 ── */
      const near = big0 ? [x, RA] : [x, rB], far = big0 ? [fx, rB] : [fx, RA];
      if (ui.size) for (const [X, r] of [near, far]) {
        const e = cross(X, y, PI * .5, r * z);
        pen.line(g, [[X, y], e], C.ink, 2);
        pen.chip(g, `${trim(r)} cm`, X, r * z > (small ? 60 : 110) ? y + r * z * .5 : e[1] + (small ? 14 : 20), fs, {c: X === x ? (big0 ? '#3f5468' : LENT) : C.ink, W: w});
      }
      const tip = (X, r, p, L, c, o) => { const e = cross(X, y, p, r * z), f = [e[0] - sin(p) * L, e[1] + cos(p) * L]; pen.arrow(g, ...e, ...f, c, o || aw); pen.dot(g, ...e, small ? 3 : 4.5, c); return f; };
      if (ui.vel) {
        const L = vel * av, pa = mem.p - PI * .3, pb = (big0 ? mem.p : mem.q) + PI * .9, [r1, r2] = [near[1], far[1]];
        if (ui.acc) {
          const k = 1.7 * 25 * z, ia = (X, r, p) => { const e = cross(X, y, p, r * z), f = cross(X, y, p, r * z - k / r); pen.arrow(g, ...e, ...f, ACC, aw); return f; };
          ia(x, r1, pb);
          ia(fx, r2, pq - PI * .3);
        }
        tip(x, r1, pb, L, VEL);
        tip(fx, r2, big0 ? pq - PI * .3 : pa, L, VEL);
        /* 이름표는 화살표보다 나중에 그려서 가려지지 않게 한다 */
        if (ui.acc) {
          pen.chip(g, `구심 가속도 ${trim(r2 / r1)}배`, x, y + r1 * z + (small ? 16 : 28), fs, {c: ACC, W: w});
          pen.chip(g, '구심 가속도', fx, y + r2 * z + (small ? 16 : 28), fs, {c: ACC, W: w});
        }
        if (!ui.acc) {
          const u = mem.u % (d * .72) + d * .1, c = chain.at(u);
          pen.arrow(g, c[0], c[1], c[0] + cos(c[2]) * L, c[1] + sin(c[2]) * L, VEL, aw);
          pen.dot(g, c[0], c[1], small ? 4 : 6, C.red);
          pen.chip(g, `${num(vel, 1)} cm/s`, c[0] + L * .45, c[1] - (small ? 20 : 32), fs, {c: VEL, W: w});
        }
      }
      if (ui.count) {
        const u = min(1, mem.p / TAU), arcs = (X, r, turn, c, t) => { ring(g, X, y, r, c, small ? 3.5 : 6, null, -PI / 2, -PI / 2 + TAU * min(.9999, turn % 1 || (turn ? .9999 : 0))); pen.chip(g, t, X, y - r - (small ? 11 : 18), fs + 1, {c, W: w}); };
        arcs(fx, 13 * z, u, TIME, `${num(u, 1)}바퀴`);
        arcs(x, 22 * z, u * RA / rB, TURN, `${num(u * RA / rB, 1)}바퀴`);
      }
      if (ui.bars) {
        const L = min(w - A.x0 - (small ? 36 : 90), 640), X = A.x0 + (w - A.x0 - L) / 2, u = min(1, mem.p / TAU), bh = small ? 12 : 18, Y = h - (small ? 66 : 112), k = L / RA, n = RA / rB;
        g.globalAlpha = mem.bars;
        pen.box(g, X - (small ? 10 : 22), Y - (small ? 6 : 12), L + (small ? 20 : 44), small ? 68 : 108, 14, 'rgba(255,255,255,.93)');
        const bar = (yy, seg, c, t) => {
          pen.box(g, X, yy, L, bh, 4, '#e7ecef');
          pen.box(g, X, yy, max(.1, L * u), bh, 4, c);
          for (let i = 1; i * seg < RA - 1e-6; i++) pen.box(g, X + i * seg * k - 1.5, yy - 3, 3, bh + 6, 1, '#fff');
          for (let i = 0; i * seg < RA - 1e-6; i++) pen.text(g, t(i + 1), X + (i + .5) * seg * k, yy + bh + (small ? 10 : 15), small ? 13 : 15, {halo: 0, c: C.ink, w: 600});
        };
        bar(Y, RA, '#6b7a87', () => '앞 톱니 한 바퀴 62.8 cm');
        bar(Y + (small ? 31 : 48), rB, '#d9640c', i => `뒤 톱니 ${i}바퀴째`);
        g.globalAlpha = 1;
      }
      if (ui.spoke || ui.tag) {
        const p = mem.q - PI / 2, k = (small ? 56 : 112) / 35 * z / (small ? 2.8 : 5.6);
        if (ui.spoke) {
          pen.line(g, [[x, y], cross(x, y, p, 35 * z)], FAST, small ? 2 : 3);
          const T = [rB, 15, 25, 35].map(r => tip(x, r, p, r * k, r === 35 ? FAST : VEL, small ? 3 : 4.5));
          pen.line(g, [[x, y], T[3]], 'rgba(35,96,196,.35)', 2, [5, 4]);
          pen.chip(g, `${trim(RW / rB)}배`, T[3][0] - sin(p) * (small ? 20 : 30), clamp(T[3][1] + cos(p) * (small ? 14 : 22), A.y0 + 12, h - 14), fs, {c: FAST, W: w});
        } else {
          const e = cross(x, y, p, 17.5 * z), f = cross(x, y, p, 35 * z);
          g.save();
          g.translate(...e);
          g.rotate(p);
          pen.box(g, -3.4 * z, -1.5 * z, 6.8 * z, 3 * z, z, '#e0701c');
          pen.box(g, -2.6 * z, -.8 * z, 5.2 * z, 1.6 * z, z * .5, '#ffc48f');
          g.restore();
          pen.dot(g, ...f, small ? 5 : 8, C.red);
          if (ui.tag === 2) {
            pen.arrow(g, ...f, ...cross(x, y, p, 35 * z - 30 * z * .62), ACC, aw);
            pen.arrow(g, ...e, ...cross(x, y, p, 17.5 * z - 15 * z * .62), ACC, aw);
            tip(x, 35, p, 35 * k * .8, VEL, small ? 3 : 4.5);
            tip(x, 17.5, p, 17.5 * k * .8, VEL, small ? 3 : 4.5);
          }
        }
      }
      if (ui.k && !small) pen.chip(g, '5배 천천히 보여 줘요', w - 24, A.y0 + 18, 14, {al: 'right', c: C.soft, w: 500, W: w});
    },
  };

  Flow.add('A1-10', {parts: [swing, bike]});
})();
