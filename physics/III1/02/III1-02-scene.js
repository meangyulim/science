/* III1-02 파동 그래프와 진행 방향: 한순간의 사진(위치 그래프)과 점 하나의 기록(시간 그래프), 살짝 밀어서 다음 순간 알기.
   계산은 III1-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III1_02;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot} = Math, TAU = PI * 2;
  const RED = '#c8372d', PLACE = '#3f5468', WAVE = '#1f69b4', UP = C.orange, UPT = C.orangeT, DOWN = C.blue, LAM = C.orange, TIME = C.plum;
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* k 가 처음 불린 뒤로 지난 시간. 답을 맞힌 뒤나 값을 바꾼 뒤에 처음부터 보여 줄 때 쓴다 */
  const since = (m, k) => { const z = m.mem; if (z[k] == null || z[k] > m.t) z[k] = m.t; return m.t - z[k]; };
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e0eefa', '#f3f9fe');
  const line = (g, f, x0, x1, c, W, dash) => pen.line(g, Array.from({length: 161}, (_, i) => f(mix(x0, x1, i / 160))), c, W, dash);

  /* ── 1. 두 그래프: 물결 하나를 사진과 기록으로 ── */
  const SLOW = 6, TMAX = 1.5, XMAX = 20, PX = 10, XC = 2;
  const water = s => ({A: 1, lambda: s.lam, T: s.T, dir: 1, xc: XC});
  const layA = m => {
    const {w, A, small} = m, x0 = A.x0 + (small ? 0 : 14), H = A.y1 - A.y0, gap = small ? 6 : 16, yc = A.y0 + H * (small ? .47 : .45), cw = (w - x0 - (small ? gap * 3 : gap * 2)) / 2, y = yc + (small ? 3 : 8);
    return {x0, k: (w - x0) / XMAX, X: x => x0 + (w - x0) * x / XMAX, y0: A.y0 + H * (small ? .19 : .235), yb: yc - (small ? 6 : 14), am: small ? 14 : 30,
      card: i => ({x: x0 + (small ? gap : 0) + i * (cw + gap), y, w: cw, h: A.y1 - y - (small ? 6 : 14)})};
  };
  /* 낚시찌 */
  const float = (g, x, y, z, tilt) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    pen.line(g, [[0, -26 * z], [0, -8 * z]], '#5b4630', 2.4 * z);
    pen.dot(g, 0, -27 * z, 3.4 * z, '#f7c62f');
    pen.dot(g, 0, 0, 12 * z, '#fff');
    g.beginPath(); g.arc(0, 0, 12 * z, PI, TAU); g.closePath(); g.fillStyle = RED; g.fill();
    pen.box(g, -12 * z, -1.6 * z, 24 * z, 3.2 * z, 1, '#7c1f18');
    pen.dot(g, -4 * z, -5 * z, 2.6 * z, 'rgba(255,255,255,.6)');
    g.restore();
  };
  const camera = (g, x, y, z) => {
    pen.box(g, x - 12 * z, y - 7 * z, 24 * z, 16 * z, 3 * z, '#46525d');
    pen.box(g, x - 5 * z, y - 11 * z, 10 * z, 6 * z, 2 * z, '#46525d');
    pen.dot(g, x, y + 1 * z, 5.6 * z, '#cfe0ee');
    pen.dot(g, x, y + 1 * z, 3.4 * z, '#2f7fd0');
  };
  /* 흰 종이 위의 축. 돌려주는 것은 자리 함수 */
  const paper = (g, m, c, o) => {
    const {small} = m, f = small ? 12 : 14, l = c.x + (small ? 12 : 20), r = c.x + c.w - (small ? 10 : 20), y = c.y + c.h * (small ? .56 : .555), X = v => l + (r - l) * v / o.max;
    pen.box(g, c.x + 1, c.y + 3, c.w, c.h, small ? 7 : 10, 'rgba(40,80,120,.12)');
    pen.box(g, c.x, c.y, c.w, c.h, small ? 7 : 10, o.off ? 'rgba(255,255,255,.55)' : '#fff');
    if (o.off) { pen.text(g, '아직 비어 있어요', c.x + c.w / 2, c.y + c.h / 2, f + 1, {c: C.mute, halo: 0}); return null; }
    const am = min(o.am, c.h * .23);
    for (const v of o.ticks) { pen.line(g, [[X(v), y - am], [X(v), y + am]], '#e6edf3', 1.2); if (!o.bare) pen.text(g, trim(v), X(v), c.y + c.h - (small ? 9 : 14), f, {c: C.soft, halo: 0}); }
    pen.line(g, [[l, y - am - 6], [l, y + am + 6]], '#9fb0be', 1.6);
    pen.line(g, [[l, y], [r + 4, y]], '#9fb0be', 1.6);
    const t = pen.wide(g, o.name, small ? 12.5 : 15);
    if (o.cam && !small) camera(g, c.x + 24, c.y + 21, .9);
    pen.text(g, o.name, c.x + (o.cam && !small ? 44 : small ? 8 : 16), c.y + (small ? 12 : 21), small ? 12.5 : 15, {al: 'left', w: 600, halo: 0});
    if (c.w - t > (small ? 92 : 150)) pen.text(g, o.axis, r + 2, c.y + (small ? 12 : 21), f, {al: 'right', c: o.c, halo: 0, w: 600});
    return {X, y, am, r, f};
  };
  const mark = (g, m, a, b, y, y1, t, c, tc) => {
    const {small, fs} = m;
    for (const x of [a, b]) pen.line(g, [[x, y1], [x, y]], c, 1.4, [3, 3]);
    pen.span(g, a, y, b, y, c, small ? 2.4 : 3, small ? 4 : 6);
    if (t) pen.chip(g, t, (a + b) / 2, y, small ? 12 : fs - 1, {c: tc});
  };
  const pair = {
    k: '두 그래프', nick: '두 그래프', s: {lam: 8, T: .5}, b: {lam: 8, T: .5}, act: 'lam', cols: '1.1fr 1.2fr',
    n: {
      lam: {i: 1, at: [0, 0], n: '사진에서 읽는 파장', u: 'cm', min: 4, max: 12, step: 1, x0: 4, c: LAM, t: UPT},
      T: {i: 1, at: [0, 1], n: '기록에서 읽는 주기', u: '초', d: 1, min: .2, max: 1, step: .1, x0: .2, c: TIME},
      v: {at: [1, .5], n: '물결의 속력', u: 'cm/s', c: WAVE, f: s => M.speed(s.lam, s.T), fmt: v => trim(v, 1), e: s => `${tint(UPT, s.lam + ' cm')} ÷ ${tint(TIME, trim(s.T) + '초')}`},
    },
    l: [['lam', 'v', '한 주기에 간 거리'], ['T', 'v', '그때 걸린 시간']],
    claim({s, b, act}) {
      if (act === 'T' && abs(s.T - b.T) > .01) return '주기를 바꾸면<br>기록의 간격만 달라져요';
      if (s.lam !== b.lam) return '파장을 바꾸면<br>사진의 간격만 달라져요';
      return '사진에서 파장을 읽고<br>기록에서 주기를 읽어요';
    },
    steps: [
      {
        k: '예상', h: '물결 하나를 두 번 그렸어요.<br>마루 사이는 같은 뜻일까요?', p: '두 그래프는 모양이 똑같아요. 가로축에 적힌 이름을 살펴보세요.',
        s: {lam: 8, T: .5}, show: [], lit: [], fix: 1, ui: {photo: 1, rec: 1, full: 1, ask: 1}, ask: ['둘 다 파장이다', '하나는 파장, 하나는 주기다'], ok: 1,
        a: {h: '모양은 같아도<br>가로축이 달라요', p: ['똑같이 생겨서 헷갈리지요. 왼쪽은 가로축이 위치라서 간격이 파장이고, 오른쪽은 가로축이 시간이라서 간격이 주기예요.', '맞아요. 왼쪽은 가로축이 위치라서 간격이 파장이고, 오른쪽은 가로축이 시간이라서 간격이 주기예요.'], show: [], ui: {photo: 1, rec: 1, full: 1, len: 1, per: 1}},
        go: '어떻게 그린 걸까요?',
      },
      {
        k: '사진', h: '위치 그래프는<br>한순간에 찍은 사진이에요', p: '같은 시각에 모든 자리의 높이를 한꺼번에 담았어요. 그래서 마루 사이의 <b>거리, 곧 파장</b>이 보여요. 다시 찍으면 마루가 옮겨 가 있어요.',
        s: {lam: 8, T: .5}, show: [], lit: ['lam'], fix: 1, ui: {photo: 2, len: 1},
      },
      {
        k: '기록', h: '시간 그래프는<br>점 하나를 지켜본 기록이에요', p: '낚시찌 P의 높이만 계속 적었어요. 그래서 다시 마루가 될 때까지의 <b>시간, 곧 주기</b>가 보여요. 물결이 옆으로 가는 모습은 담기지 않아요.',
        s: {lam: 8, T: .5}, show: [], lit: ['T'], fix: 1, ui: {rec: 2, only: 1, per: 1},
      },
      {
        k: '속력', h: '파장을 주기로 나누면<br>속력이 나와요', p: '한 주기 동안 물결은 한 파장을 가요. 사진 한 장만으로는 얼마나 빠른지 알 수 없어서 두 그래프가 다 있어야 해요.',
        s: {lam: 8, T: .5}, fix: 1, ui: {photo: 1, rec: 1, full: 1, len: 1, per: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => pair.claim(m), p: '파장과 주기를 하나씩 바꾸고 어느 그래프의 간격이 달라지는지 보세요. 물결은 6배 느리게 보여 줘요.', s: {lam: 8, T: .5}, ui: {photo: 1, rec: 1, full: 1, len: 1, per: 1}},
      {
        k: '문제', tasks: [
          {
            h: '파장 8 cm, 주기 0.5초예요.<br>속력은 얼마일까요?', p: '사진에서 마루 사이가 8 cm, 기록에서 주기가 0.5초인 물결이 오른쪽으로 나아가고 있어요.',
            s: {lam: 8, T: .5}, show: [], fix: 1, ui: {photo: 1, rec: 1, full: 1, len: 1, per: 1}, ask: ['4 cm/s', '8 cm/s', '16 cm/s'], ok: 2,
            yes: '맞았어요. 16 cm/s예요', yp: '0.5초에 8 cm를 가니 1초에는 16 cm를 가요. 8 ÷ 0.5 = 16이에요.', why: ['파장에 주기를 곱했어요. 0.5초에 8 cm를 가면 1초에는 얼마나 갈까요?', '8 cm는 0.5초 동안 간 거리예요. 1초 동안 간 거리를 구해 보세요.', ''],
          },
          {
            h: '주기만 2배로 늘리면<br>어느 그래프가 달라질까요?', p: '파장은 그대로예요. 물결은 더 천천히 나아가게 돼요.',
            s: {lam: 8, T: .5}, show: [], fix: 1, ui: {photo: 1, rec: 1, full: 1}, ask: ['사진만 달라진다', '기록만 달라진다', '둘 다 달라진다'], ok: 1, after: {len: 1, per: 1}, then: m => { m.act = 'T'; m.to({T: 1}); },
            yes: '맞았어요.<br>기록의 간격만 늘어났어요', yp: '사진은 거리를, 기록은 시간을 담아요. 파장이 그대로라서 사진의 마루 사이는 여전히 8 cm예요.', why: ['사진의 가로축은 위치예요. 바뀐 것은 거리일까요, 시간일까요?', '', '파장이 그대로라면 사진 속 마루 사이의 거리는 어떻게 될까요?'],
          },
          {
            h: '파장을 바꿔서<br>속력을 24 cm/s로 맞춰 보세요', p: '주기는 0.5초로 정해져 있어요.',
            s: {lam: 8, T: .5}, show: [], fix: ['T'], ui: {photo: 1, rec: 1, full: 1, len: 1, per: 1}, btn: '이 파장이에요', ok: m => m.s.lam === 12,
            yes: '맞았어요. 12 cm예요', yp: '1초에 24 cm를 가는 물결은 0.5초에 12 cm를 가요. 한 주기에 간 거리가 파장이에요.', no: m => `${m.s.lam} cm를 0.5초에 가면 1초에는 ${m.s.lam * 2} cm를 가요. ${m.s.lam < 12 ? '더 멀리 가야 해요.' : '너무 멀리 갔어요.'}`,
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.ph = st.task || (st.ui && st.ui.ask) ? .3 : 0;
      m.mem.shot = st.ui && st.ui.photo === 2 ? 0 : .25;
      m.mem.fl = 0;
    },
    tick(m, e) {
      const {s, mem, ui} = m;
      mem.ph += e / (s.T * SLOW);
      if (mem.ph * s.T > TMAX + .22) { mem.ph = 0; mem.shot = ui.photo === 2 ? 0 : .25; mem.fl = ui.photo === 2 ? 1 : 0; }
      /* 1¼ 주기마다 한 장씩 찍는다 */
      if (ui.photo === 2 && mem.ph - mem.shot >= 1.25) { mem.shot += 1.25; mem.fl = 1; }
      mem.fl = max(0, mem.fl - e * 1.8);
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = layA(m), {X, y0, yb, am, x0} = G, W = water(s), t = min(mem.ph || 0, TMAX / s.T) * s.T, z = small ? .62 : 1;
      ground(g, w, h);
      const y = x => y0 - am * M.disp(x, t, W);
      /* 진짜 물결 */
      const S = Array.from({length: 181}, (_, i) => { const x = -.5 + (XMAX + 1) * i / 180; return [X(x), y(x)]; });
      g.save();
      g.beginPath();
      g.rect(x0, 0, w, h);
      g.clip();
      pen.area(g, [[X(-.5), yb], ...S, [X(XMAX + .5), yb]], '#a9d0ea');
      pen.line(g, S, '#f5fbff', small ? 4 : 6);
      pen.line(g, S, WAVE, small ? 2 : 3);
      if (ui.only) {
        /* 기록하는 동안에는 P 말고는 가린다 */
        const a = X(PX), q = small ? 15 : 26;
        for (const [p, r] of [[x0, a - q], [a + q, w]]) { g.fillStyle = 'rgba(236,245,252,.72)'; g.fillRect(p, y0 - am - 14, r - p, yb - y0 + am + 16); }
        for (const p of [a - q, a + q]) pen.line(g, [[p, y0 - am - 14], [p, yb]], '#8ea2b3', 1.6);
      }
      g.restore();
      float(g, X(PX), y(PX) - 1, z, -M.slope(PX, t, W) * .25);
      pen.text(g, 'P', X(PX) + (small ? 15 : 24), y(PX) - (small ? 11 : 18), fs, {w: 600, c: RED});
      if (!ui.only) { const a = X(2.2), b = small ? 14 : A.y0 + 14; pen.arrow(g, a, b, a + (small ? 40 : 74), b, WAVE, small ? 3.4 : 5.5); if (!small) pen.text(g, '물결이 나아가는 방향', a + 86, b, 14, {al: 'left', c: WAVE}); }
      /* 사진 */
      const c0 = G.card(0), c1 = G.card(1), tp = mem.shot * s.T, a = paper(g, m, c0, {max: XMAX, ticks: [0, 4, 8, 12, 16, 20], off: !ui.photo, am, name: small ? '사진' : '한순간의 사진', axis: small ? '위치 (cm)' : '가로축: 위치 (cm)', c: UPT, cam: 1, bare: 0});
      if (a) {
        const f = x => [a.X(x), a.y - a.am * M.disp(x, tp, W)];
        line(g, f, 0, XMAX, WAVE, small ? 2.4 : 3.6);
        const p = f(PX);
        pen.dot(g, ...p, small ? 5 : 7.5, '#fff');
        pen.dot(g, ...p, small ? 3.6 : 5.6, RED);
        if (ui.len) { const q = M.crests(tp, W, 0, XMAX), i = max(0, q.length > 2 ? 1 : 0); if (q.length > 1) mark(g, m, a.X(q[i]), a.X(q[i + 1]), a.y - a.am - (small ? 9 : 17), a.y - a.am, `${s.lam} cm`, LAM, UPT); }
        if (mem.fl > 0) { g.fillStyle = `rgba(255,255,255,${mem.fl * .8})`; g.fillRect(x0, 0, w - x0, yb + 6); }
      }
      if (ui.photo === 2) { const q = small ? 14 : 24, x1 = x0 + (small ? 5 : 2), x2 = w - (small ? 5 : 12), u = small ? 28 : A.y0 + 34, v = yb - 4, c = mem.fl > .1 ? C.ink : PLACE; for (const [p, r, i, j] of [[x1, u, 1, 1], [x2, u, -1, 1], [x1, v, 1, -1], [x2, v, -1, -1]]) pen.line(g, [[p + i * q, r], [p, r], [p, r + j * q]], c, small ? 2.4 : 3.4); }
      /* 기록 */
      const b = paper(g, m, c1, {max: TMAX, ticks: [0, .5, 1, 1.5], off: !ui.rec, am, name: small ? 'P의 기록' : '점 P의 기록', axis: small ? '시간 (초)' : '가로축: 시간 (초)', c: TIME});
      if (b) {
        const f = u => [b.X(u), b.y - b.am * M.disp(PX, u, W)];
        if (ui.full) line(g, f, 0, TMAX, '#c9d6e1', small ? 2.2 : 3.2);
        line(g, f, 0, t, RED, small ? 2.4 : 3.6);
        const p = f(t);
        if (!small) { pen.line(g, [[p[0] + 5, p[1] - 6], [p[0] + 21, p[1] - 30]], '#5b4630', 7); pen.area(g, [[p[0], p[1]], [p[0] + 2, p[1] - 9], [p[0] + 9, p[1] - 5]], '#2f2418'); }
        pen.dot(g, ...p, small ? 4.4 : 6, RED);
        if (ui.per) {
          const q = [];
          for (let u = (((PX - XC) / s.lam) % 1) * s.T; u <= TMAX + 1e-6; u += s.T) q.push(u);
          if (q.length > 1 && (ui.full || t >= q[1])) mark(g, m, b.X(q[0]), b.X(q[1]), b.y - b.am - (small ? 9 : 17), b.y - b.am, `${trim(s.T)}초`, TIME, TIME);
        }
      }
    },
  };

  /* ── 2. 다음 순간: 파형을 진행 방향으로 살짝 민다 ── */
  const L0 = 8, T0 = .5, PUSH = .1, sgn = s => (s.dir === 1 ? -1 : 1);
  const wv = s => ({A: 1, lambda: s.lam || L0, T: s.T || T0, dir: sgn(s), xc: XC});
  const vel = s => M.vel(s.p, 0, wv(s)) / (TAU / (s.T || T0)), mv = s => (abs(vel(s)) < .02 ? 0 : vel(s) > 0 ? 1 : -1);
  const tone = s => [PLACE, UP, DOWN][mv(s) ? (mv(s) > 0 ? 1 : 2) : 0];
  /* 점선을 미는 정도 q(0~1)와 지금에서 지난 시간 t(주기의 배수)의 한 바퀴 */
  const PLAN = {
    /* 구슬들이 점선까지만 움직였다가 돌아온다 */
    near: u => [key(u, [[0, 0], [.4, 0], [1.5, 1], [7, 1], [7.9, 0], [8.2, 0]]), key(u, [[0, 0], [3.8, 0], [4.9, PUSH], [6.2, PUSH], [7.1, 0], [8.2, 0]])],
    /* 한 주기를 다 가면 처음과 같은 그림이 되므로 되감지 않는다 */
    full: u => { u %= 8.8; return [key(u, [[0, 0], [.4, 0], [1.5, 1], [8.1, 1], [8.8, 0]]), u < 3.9 || u >= 8 ? 0 : ease((u - 3.9) / 4.1)]; },
    /* 기록과 함께: 반 주기 뒤까지 갔다가, 같은 그림인 반 주기 전부터 지금까지 다시 온다 */
    both: u => { u %= 8.8; return [key(u, [[0, 0], [.4, 0], [1.5, 1], [8.1, 1], [8.8, 0]]), u < 3.6 || u >= 8 ? 0 : u < 5.8 ? ease((u - 3.6) / 1.9) / 2 : -.5 + ease((u - 6.1) / 1.9) / 2]; },
  };
  const layB = m => {
    const {w, A, small, ui} = m, x0 = A.x0 + (small ? 14 : 26), R = 18, H = A.y1 - A.y0;
    return {x0, X: x => x0 + (w - x0 - (small ? 12 : 30)) * x / R, R, y: A.y0 + H * (ui.card ? (small ? .3 : .32) : small ? .53 : .5), am: ui.card ? (small ? 32 : 56) : min(76, H * (small ? .24 : .2)),
      card: {x: small ? w * .2 : mix(A.x0, w, .2), y: A.y0 + H * (small ? .56 : .59), w: small ? w * .62 : (w - A.x0) * .62, h: H * (small ? .43 : .39)}};
  };
  const next = {
    k: '다음 순간', nick: '다음 순간 알기', s: {dir: 0, p: 8, lam: L0, T: T0}, b: {dir: 0, p: 8}, act: 'p', cols: '1.05fr 1.15fr 1.15fr',
    n: {
      dir: {i: 1, at: [0, 0], n: '파동이 나아가는 방향', opts: ['오른쪽 →', '← 왼쪽'], c: WAVE},
      p: {i: 1, at: [0, 1], n: '점 P의 자리', u: 'cm', min: 1, max: 17, step: 1, x0: 0, c: RED, tag: () => ''},
      move: {
        at: [1, .5], n: '다음 순간 P는', c: PLACE, col: tone, f: vel, fmt: (v, s) => ['아래로', '멈춤', '위로'][mv(s) + 1], tag: () => '',
        e: s => ['밀려온 파형이 더 낮아요', '파형이 거의 같은 높이예요', '밀려온 파형이 더 높아요'][mv(s) + 1],
        pic(g, w, h, m) {
          const s = m.s, x = w / 2, y = h / 2, L = min(30, h * .36), c = tone(s), k = mv(s);
          pen.line(g, [[x - 34, y], [x + 34, y]], '#c4d2dd', 1.6, [4, 4]);
          if (k) pen.arrow(g, x, y + k * L * .8, x, y - k * L, c, 6);
          pen.dot(g, x, y + k * L * .8, 8, RED);
        },
      },
      sl: {
        at: [2, .5], n: 'P의 기록에서 지금은', c: PLACE, col: tone, f: s => vel(s) * 1.001, fmt: (v, s) => ['내리막', '평평함', '오르막'][mv(s) + 1], tag: () => '', e: s => ['기울기가 −', '기울기가 0', '기울기가 +'][mv(s) + 1],
        pic(g, w, h, m) {
          const s = m.s, W = wv(s), T = W.T, X = u => 8 + (w - 16) * (u + T * .5) / (T * 1.5), y = h / 2, a = h * .3, f = u => [X(u), y - a * M.disp(s.p, u, W)], P = f(0), q = vel(s) * a * TAU / T, k = (w - 16) / (T * 1.5), n = hypot(1, q / k), r = 24 / n;
          pen.line(g, [[8, y], [w - 8, y]], C.line, 1.4);
          line(g, f, -T * .5, 0, '#8fa3b4', 2.4);
          line(g, f, 0, T, '#c9d6e1', 2.4);
          pen.line(g, [[P[0] - r, P[1] + r * q / k], [P[0] + r, P[1] - r * q / k]], tone(s), 3.6);
          pen.dot(g, ...P, 5, RED);
        },
      },
    },
    l: [['dir', 'move', '그쪽으로 살짝 밀면'], ['p', 'move'], ['move', 'sl', '시간으로 그리면']],
    claim({s}) {
      const k = M.sideOfCrest((s.p - XC) * sgn(s), L0);
      if (!k) return `${M.disp(s.p, 0, wv(s)) > 0 ? '마루' : '골'}에 있는 P는<br>이 순간 멈춰 있어요`;
      return k > 0 ? '마루 앞쪽에 있는 P는<br>위로 올라가요' : '마루 뒤쪽에 있는 P는<br>아래로 내려가요';
    },
    steps: [
      {
        k: '예상', h: '파동이 오른쪽으로 가요.<br>다음 순간 P는 어디로 갈까요?', p: '구슬 줄을 한순간 멈춘 모습이에요. 마루 사이는 8 cm이고, P는 골과 마루 사이의 8 cm 자리에 있어요.',
        s: {dir: 0, p: 8, lam: L0, T: T0}, show: [], fix: 1, ui: {go: 1, gap: 1}, ask: ['위로', '아래로', '오른쪽으로'], ok: 1,
        a: {
          h: '파형을 살짝 밀어 보면<br>P 자리는 더 낮아져요', show: ['move'], ui: {go: 1, push: 1, one: 1},
          p: ['P의 오른쪽이 높아서 올라갈 것 같지요. 그런데 오른쪽으로 가는 파동은 P에게 왼쪽 이웃의 모양을 가져와요. 왼쪽은 더 낮아요.', '맞아요. 오른쪽으로 가는 파동은 P에게 왼쪽 이웃의 모양을 가져와요. 왼쪽이 더 낮으니 P는 아래로 가요.', '구슬은 파동을 따라가지 않고 제자리에서 오르내려요. 왼쪽 이웃의 모양이 밀려오는데, 왼쪽이 더 낮으니 P는 아래로 가요.'],
        },
        go: '다른 구슬도 볼까요?',
      },
      {
        k: '모든 점', h: '마루 앞쪽은 올라가고<br>마루 뒤쪽은 내려가요', p: '점선은 조금 뒤의 모양이에요. 구슬마다 점선 쪽으로 움직여요. 마루와 골에 있는 구슬은 이 순간 멈춰 있어요. 움직임은 느리게 보여 줘요.',
        s: {dir: 0, p: 8, lam: L0, T: T0}, lit: ['dir', 'p', 'move'], fix: 1, ui: {go: 1, push: 1, all: 1, zone: 1},
      },
      {
        k: '반대로', h: '왼쪽으로 가는 파동이면<br>움직임이 모두 반대예요', p: '사진만 보면 두 파동은 똑같아요. 그래서 방향을 알려면 사진과 함께 나아가는 방향이나 한 점의 움직임을 알아야 해요.',
        s: {dir: 1, p: 8, lam: L0, T: T0}, act: 'dir', lit: ['dir', 'p', 'move'], fix: 1, ui: {go: 1, push: 1, all: 1, zone: 1},
      },
      {
        k: '기록과 잇기', h: '기록의 기울기가<br>P의 움직임을 알려 줘요', p: 'P의 기록이 지금 내리막이면 P는 아래로 가는 중이에요. 그렇게 되려면 파형을 어느 쪽으로 밀어야 하는지 보면 나아가는 방향도 알 수 있어요. 움직임은 느리게 보여 줘요.',
        s: {dir: 0, p: 8, lam: L0, T: T0}, fix: 1, ui: {go: 1, push: 1, one: 1, card: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => next.claim(m), p: 'P를 좌우로 끌고 나아가는 방향도 바꿔 보세요. 높이는 보기 좋게 키워 그렸고, 움직임은 느리게 보여 줘요.', s: {dir: 0, p: 5, lam: L0, T: T0}, ui: {go: 1, push: 1, one: 1, zone: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: 'B가 위로 움직이고 있어요.<br>파동은 어느 쪽으로 갈까요?', p: 'B는 마루 바로 왼쪽, 높이가 0인 자리에 있어요.',
            s: {dir: 2, p: 8, lam: L0, T: T0}, show: [], lit: [], fix: 1, ui: {up: 1, name: 'B'}, ask: ['오른쪽(+x)', '왼쪽(−x)', '위쪽(+y)'], ok: 1, after: {go: 1, push: 1, one: 1, up: 0}, then: m => { m.lit = null; m.set({dir: 1}); },
            yes: '맞았어요. 왼쪽이에요', yp: '왼쪽으로 밀면 B 자리에 오른쪽 마루의 높은 모양이 와요. 그래서 B가 올라가요.', why: ['오른쪽으로 밀면 B 자리에 왼쪽 골의 모양이 와요. 그러면 B는 어디로 갈까요?', '', '위쪽은 B가 움직이는 방향이에요. 파동은 줄을 따라 나아가요.'],
          },
          {
            h: 'P의 기록이 이렇게 시작했어요.<br>파동은 어느 쪽으로 갈까요?', p: '위의 사진은 0초의 모습이에요. P는 마루와 골 사이의 4 cm 자리에 있어요.',
            s: {dir: 2, p: 4, lam: L0, T: T0}, show: [], lit: [], fix: 1, ui: {card: 1, clue: 1}, ask: ['오른쪽', '왼쪽'], ok: 1, after: {go: 1, push: 1, one: 1, clue: 0}, then: m => { m.lit = null; m.set({dir: 1}); },
            yes: '맞았어요. 왼쪽이에요', yp: '기록이 내리막으로 시작하니 P는 아래로 가요. 왼쪽으로 밀어야 P 자리에 오른쪽 골의 낮은 모양이 와요.', why: ['오른쪽으로 밀면 P 자리에 왼쪽 마루의 높은 모양이 와요. 기록의 시작과 맞는지 보세요.', ''],
          },
          {
            h: '같은 P는 ¾주기 뒤에<br>어디에 있을까요?', p: '파동은 왼쪽으로 가고, P는 높이 0에서 아래로 움직이기 시작했어요.',
            s: {dir: 1, p: 4, lam: L0, T: T0}, show: [], lit: [], keep: 1, fix: 1, ui: {go: 1, card: 1, clue: 1}, ask: ['가장 높은 곳', '높이 0인 곳', '가장 낮은 곳'], ok: 0, after: {adv: .75, clue: 0},
            yes: '맞았어요. 마루가 돼요', yp: '¼주기에 가장 낮은 곳, ½주기에 다시 높이 0, ¾주기에 가장 높은 곳에 가요.', why: ['', '½주기나 한 주기 뒤의 자리예요. ¼주기씩 나누어 따라가 보세요.', '¼주기 뒤의 자리예요. 거기서 ½주기가 더 남았어요.'],
          },
          {
            h: '0.25초 동안 마루가<br>3 cm를 갔어요. 주기는?', p: '오른쪽으로 가는 파동의 마루가 2 cm에서 5 cm로 옮겨 갔어요. 파장은 12 cm이고, 0.25초는 주기보다 짧아요.',
            s: {dir: 0, p: 8, lam: 12, T: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {two: 1}, ask: ['0.75초', '1초', '4초'], ok: 1, after: {run: 1},
            yes: '맞았어요. 1초예요', yp: '3 cm를 0.25초에 가니 12 cm를 가는 데 1초가 걸려요. 0.25초가 주기보다 짧다는 말이 없으면 3 cm에 12 cm를 더 간 15 cm일 수도 있어요.',
            why: ['3 cm를 가는 데 0.25초예요. 12 cm는 3 cm의 몇 배인가요?', '', '12 cm가 3 cm의 4배라는 것까지 맞았어요. 3 cm마다 걸린 시간은 1초가 아니에요.'],
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.z = null;
      m.mem.adv = 0;
    },
    touch(m) { m.mem.z = null; },
    tick(m, e) {
      const {mem, ui, s} = m;
      /* 파동을 멈춘 지금(t 0)에서 시작해 정해진 순서로 움직인다. 값을 바꾸거나 단계를 옮겨도 그림이 튀지 않게 조금씩 따라간다 */
      const [q, t] = still ? [ui.push ? 1 : 0, 0] : !ui.push ? [0, 0] : m.hold ? [1, 0] : PLAN[ui.card ? 'both' : ui.zone ? 'full' : 'near'](since(m, 'z'));
      if (mem.dir !== s.dir) { if (mem.dir != null && s.dir < 2 && mem.dir < 2) mem.t = -mem.t; mem.dir = s.dir; }
      const d = t - (mem.t || 0), n = d - round(d), v = 1.6 * e;
      mem.t = still || abs(n) <= v ? t : (mem.t || 0) + clamp(n, -v, v);
      mem.q = still ? q : (mem.q || 0) + clamp(q - (mem.q || 0), -4 * e, 4 * e);
      mem.adv = ui.adv || ui.run ? min(1, (mem.adv || 0) + e / 3) : 0;
      if (still && (ui.adv || ui.run)) mem.adv = 1;
    },
    knobs(m) { if (!m.ui.k) return []; const G = layB(m); return [{id: 'p', x: G.X(m.s.p), y: G.y - G.am * M.disp(m.s.p, (m.mem.t || 0) * wv(m.s).T, wv(m.s)), r: 46}]; },
    drop(m) { m.mem.z = m.t - 1.6; },
    pull(m, id, x) { const G = layB(m), p = clamp(round((x - G.X(0)) / (G.X(1) - G.X(0))), 1, 17); if (p !== m.s.p) m.set({p}, 'p'); },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = layB(m), {X, y, am, R} = G, W = wv(s), z = small ? .7 : 1;
      const go = mem.t || 0, t = ui.adv ? ease(mem.adv) * ui.adv * W.T : ui.two ? (ui.run ? mix(.25, 1, ease(mem.adv)) : .25) : go * W.T;
      /* 파동이 나아가는 동안(run 0~1)에는 구슬이 지나는 자리의 글자를 감추고 몇 초 뒤인지 적는다 */
      const run = still || ui.adv || ui.two ? 0 : ease(min(abs(go), ui.zone ? 1 - abs(go) : 9) / .05), near = ui.push && !ui.card && !ui.zone;
      const q = mem.q || 0, d = W.lambda * (near ? max(0, PUSH * q - go) : PUSH * q), Y = x => y - am * M.disp(x, t, W), Yn = x => y - am * M.pushed(x, t, W, d), at = x => [X(x), Y(x)];
      ground(g, w, h);
      /* 올라가는 구간과 내려가는 구간 */
      if (ui.zone) {
        const H = W.lambda / 2, Z = XC + W.dir * W.lambda * go;
        for (let a = floor(-Z / H); Z + a * H < R; a++) {
          const x0 = max(0, Z + a * H), x1 = min(R, Z + (a + 1) * H), l = X(x0), r = X(x1), k = M.motion((x0 + x1) / 2, t, W), room = r - l - (small ? 60 : 110);
          if (r - l < 3) continue;
          pen.box(g, l + 1, y - am - (small ? 10 : 18), r - l - 2, am * 2 + (small ? 20 : 36), min(6, (r - l - 2) / 2), k > 0 ? 'rgba(255,176,96,.24)' : 'rgba(35,96,196,.1)');
          if (room > 0) { g.globalAlpha = mix(1, clamp(room / 14, 0, 1), run); pen.text(g, k > 0 ? (small ? '위로' : '올라가는 중') : small ? '아래로' : '내려가는 중', (l + r) / 2, y + am + (small ? 22 : 36), fs, {c: k > 0 ? UPT : DOWN, w: 600}); g.globalAlpha = 1; }
        }
      }
      /* 축과 눈금 */
      pen.line(g, [[X(0), y], [X(R) + 8, y]], '#8ea2b3', 1.8);
      for (let i = 0; i <= R; i += 2) { pen.line(g, [[X(i), y - 4], [X(i), y + 4]], '#8ea2b3', 1.6); }
      const lab = (v, dy = small ? 14 : 19) => pen.text(g, `${v}`, X(v), y + dy, small ? 12.5 : 14, {c: C.soft});
      g.globalAlpha = 1 - run;
      if (!ui.two && run < 1) for (const v of small ? [0, 8, 16] : [0, 4, 8, 12, 16]) if (v !== s.p) lab(v);
      g.globalAlpha = 1;
      if (!small) pen.text(g, '위치 (cm)', X(R) + 8, y + am + (ui.zone ? 66 : 28), 14, {al: 'right', c: C.soft});
      /* 처음 모습 */
      if (ui.two || ui.adv) line(g, x => [X(x), y - am * M.disp(x, 0, W)], 0, R, '#9fb0be', small ? 2 : 3, [7, 6]);
      if (near && go > .002) { g.globalAlpha = .3 * ease(go / .04); line(g, x => [X(x), y - am * M.disp(x, 0, W)], 0, R, '#7c93a8', small ? 2.4 : 3.4); g.globalAlpha = 1; }
      if (ui.push && q > .02) line(g, x => [X(x), Yn(x)], 0, R, WAVE, small ? 2 : 2.8, [7, 6]);
      /* P 는 이 세로선 위에서만 오르내린다 */
      if (run > 0 && !near) { g.globalAlpha = run; pen.line(g, [[X(s.p), y - am], [X(s.p), y + am]], RED, small ? 1.4 : 2, [3, 4]); g.globalAlpha = 1; }
      line(g, at, 0, R, '#7c93a8', small ? 2.4 : 3.4);
      const n = small ? 1 : .5;
      for (let x = 0; x <= R + .01; x += n) { const k = abs(x - s.p) < .01 && !ui.two; if (!k) { const a = at(x); pen.dot(g, ...a, small ? 4.4 : 7, '#2a5f93'); pen.dot(g, a[0] - 1.4 * z, a[1] - 1.6 * z, small ? 2.6 : 4.2, '#6ba3d6'); } }
      /* 다음 순간으로 가는 화살표 */
      if (ui.all) for (let x = 1; x < R; x++) { if (x === s.p) continue; const a = at(x), b = Yn(x); if (abs(b - a[1]) > 4) pen.arrow(g, a[0], a[1], a[0], b, b < a[1] ? UP : DOWN, small ? 2.6 : 4); }
      if (!ui.two) {
        /* 구슬들이 점선까지 움직일 때는 화살표를 처음 자리에 남겨 두고 P 가 그 화살표를 따라간다 */
        const a = at(s.p), b = Yn(s.p), a0 = near ? y - am * M.disp(s.p, 0, W) : a[1], far = abs(b - a0);
        if ((ui.one || ui.all) && far > 4) pen.arrow(g, a[0], a0, a[0], b + (b > a0 ? 1 : -1) * (small ? 8 : 14) * (still ? 1 : ease((far - 3) / 6)), run ? (b > a0 ? DOWN : UP) : tone(s), small ? 4.4 : 7);
        if (ui.up) pen.arrow(g, a[0], a[1], a[0], a[1] - (small ? 38 : 62), UP, small ? 4.4 : 7);
        pen.ball(g, ...a, small ? 8 : 12, RED);
        const v = (ui.adv ? Y(s.p) : y - am * M.disp(s.p, 0, W)) < y - 4, dn = tone(s) === DOWN && (ui.one || ui.all || ui.up);
        g.globalAlpha = near ? 1 : 1 - run;
        if (near || run < 1) pen.chip(g, `${ui.name || 'P'}${small ? '' : ` · ${s.p} cm`}`, a[0] + (small ? 11 : 18), a[1] + (dn || v ? -1 : 1) * (small ? 19 : 28), fs, {al: 'left', c: RED, W: w});
        g.globalAlpha = 1;
        if (ui.k) for (const u of [-1, 1]) { const x = a[0] + u * (small ? 17 : 25), yy = a[1]; pen.area(g, [[x + u * 9, yy], [x, yy - 8], [x, yy + 8]], m.hot || m.hold ? C.ink : RED); }
      }
      /* 예상: 마루에서 마루까지 잰다 */
      if (ui.gap && !still) {
        const u = m.t % 7.4, z = ease((u - .5) / 1.3), yy = y - am - (small ? 10 : 22);
        if (z > 0) {
          g.globalAlpha = 1 - ease((u - 6.6) / .6);
          mark(g, m, X(XC), X(XC + W.lambda * z), yy, y - am, '', LAM, UPT);
          /* 폰에서는 방향 화살표와 떨어지게 조금 왼쪽에 적는다 */
          if (z > .98) pen.chip(g, `${W.lambda} cm`, X(XC + W.lambda * (small ? .36 : .5)), yy, small ? 12.5 : fs - 1, {c: UPT, W: w});
          g.globalAlpha = 1;
        }
      }
      /* 지금에서 몇 초 뒤, 몇 초 전의 모습인지 */
      const edge = ui.card && !still ? ease((.5 - abs(go)) / .04) : 1;
      if (run > 0 && !near && (ui.card || go > 0)) { g.globalAlpha = run * edge; pen.chip(g, `${num(abs(t), 2)}초 ${t < 0 ? '전' : '뒤'}`, X(small ? 3 : 4), ui.card ? (small ? 15 : y - am - 28) : y - am - (small ? 26 : 46), fs, {c: PLACE, W: w}); g.globalAlpha = 1; }
      /* 나아가는 방향 */
      if (ui.go && s.dir < 2) {
        const c = X(R * (small ? .5 : .56)), L = small ? 34 : 60, yy = y - am - (small ? (ui.card ? 9 : 26) : ui.card ? 22 : 46), u = W.dir;
        if (!ui.card || !small) { pen.arrow(g, c - u * L, yy, c + u * L, yy, WAVE, small ? 4.4 : 7); if (!small) pen.text(g, '파동이 나아가는 방향', c + (L + 14), yy, fs, {al: 'left', c: WAVE, w: 600}); } else pen.arrow(g, w - (u > 0 ? 70 : 14), 13, w - (u > 0 ? 14 : 70), 13, WAVE, 4.4);
      }
      if (ui.push && !small && !ui.card) pen.text(g, '점선: 조금 뒤의 모양', X(R) + 8, h - 18, 14, {al: 'right', c: WAVE, halo: 0});
      /* 두 시점 */
      if (ui.two) {
        const c0 = XC, c1 = XC + M.speed(W.lambda, W.T) * t, yy = y - am - (small ? 20 : 34);
        pen.line(g, [[X(c0), y - am - 4], [X(c0), y]], '#8ea2b3', 1.6, [3, 4]);
        pen.line(g, [[X(c1), y - am - 4], [X(c1), y]], RED, 1.6, [3, 4]);
        pen.arrow(g, X(c0), yy, X(c1), yy, LAM, small ? 4 : 6);
        pen.chip(g, `${trim(c1 - c0)} cm`, (X(c0) + X(c1)) / 2, yy - (small ? 17 : 26), fs, {c: UPT});
        lab(2);
        if (!ui.run) lab(5); else lab(14);
        pen.ball(g, X(c1), Y(c1), small ? 7 : 11, RED);
        const yb = y + am + (small ? 24 : 40);
        pen.line(g, [[X(2), yb], [X(3.4), yb]], '#9fb0be', 3, [7, 6]);
        pen.text(g, '0초', X(3.4) + 8, yb, fs, {al: 'left', c: C.soft});
        pen.line(g, [[X(8), yb], [X(9.4), yb]], '#2a5f93', 4);
        pen.text(g, `${num(t, 2)}초`, X(9.4) + 8, yb, fs, {al: 'left', c: '#2a5f93', w: 600});
      }
      /* P 의 기록 */
      if (ui.card) {
        const T = W.T, c = G.card, now = t, x0 = ui.adv || ui.clue ? 0 : -T * .5, x1 = x0 + T * 1.25, b = paper(g, m, c, {max: 1, ticks: [], am, name: 'P의 기록', axis: '시간', c: TIME});
        const f = u => [b.X((u - x0) / (x1 - x0)), b.y - b.am * M.disp(s.p, u, s.dir === 2 ? {...W, dir: -1} : W)], p = f(now);
        if (ui.clue) line(g, f, 0, T * .09, RED, small ? 3 : 4.6);
        else if (ui.adv) { line(g, f, 0, now, RED, small ? 2.6 : 4); ['¼', '½', '¾', '1'].forEach((q, i) => { const X1 = f((i + 1) * T / 4)[0]; pen.line(g, [[X1, b.y - 4], [X1, b.y + 4]], '#8ea2b3', 1.6); pen.text(g, i === 3 ? '1주기' : q, X1, c.y + c.h - (small ? 9 : 15), b.f, {c: C.soft, halo: 0}); }); }
        else {
          line(g, f, x0, x1, '#d5dfe7', small ? 2.2 : 3.2);
          /* 반 주기 뒤에서 반 주기 전으로 넘어갈 때는 잉크가 옅어졌다가 새로 적힌다 */
          g.globalAlpha = edge;
          if (now > x0) line(g, f, x0, now, RED, small ? 2.6 : 4);
          const k = (b.X(1) - b.X(0)) / (x1 - x0), V = M.vel(s.p, now, W), v = V * b.am / k, L = (small ? 26 : 46) / hypot(1, v);
          pen.line(g, [[p[0] - L, p[1] + L * v], [p[0] + L, p[1] - L * v]], now ? (abs(V) < .3 ? PLACE : V > 0 ? UP : DOWN) : tone(s), small ? 3.4 : 5);
        }
        pen.dot(g, ...p, small ? 5 : 7.5, '#fff');
        pen.dot(g, ...p, small ? 3.8 : 5.8, RED);
        g.globalAlpha = 1;
        if (!ui.adv) pen.text(g, ui.clue ? '0초' : '지금', f(0)[0] + (ui.clue ? 4 : 0), c.y + c.h - (small ? 9 : 14), b.f, {al: ui.clue ? 'left' : 'center', c: RED, w: 600, halo: 0});
      }
    },
  };

  Flow.add('III1-02', {parts: [pair, next]});
})();
