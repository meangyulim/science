/* P21-01 전하와 전위차
   ① 전위차: 아래는 전원에 이은 두 금속판, 위는 높이가 전위인 비탈. (+)전하는 비탈 위를 구르고 (−)전하는 비탈 밑면을 따라 떠오른다.
   ② 전하 사이의 힘: 유리 막대에 세운 큰 공이 만든 전기장과 실에 매단 작은 공. 힘은 몇 배인지만 본다.
   계산은 P21-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P21_01;
  const {min, max, abs, round, PI, sin, cos, atan, tan, sign} = Math;
  const VOL = C.blue, POS = C.red, NEG = '#2a6fb0', CH = C.orange, CHT = C.orangeT, WK = C.plum, SPD = C.green, GREY = '#76838f';
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '252,251,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 80, 0, A.x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 79, h);
    g.fillStyle = s; g.fillRect(A.x0 - 80, 0, 90, h);
  };
  const plus = (g, x, y, r, c, neg, wd) => { pen.line(g, [[x - r, y], [x + r, y]], c, wd || max(1.6, r * .5)); if (!neg) pen.line(g, [[x, y - r], [x, y + r]], c, wd || max(1.6, r * .5)); };
  /* 전하를 띤 알갱이 */
  const grain = (g, x, y, r, q, a = 1, grey) => {
    pen.ball(g, x, y, r, grey ? '#aeb8c1' : q > 0 ? '#e0604f' : q < 0 ? '#4b8fd0' : '#c2cad1', a);
    if (abs(q) > .4) { g.save(); g.globalAlpha *= a; plus(g, x, y, r * .46, '#fff', q < 0, max(2, r * .24)); g.restore(); }
  };
  const pm = v => (v > .5 ? '+' : '') + num(v);

  /* ═══ ① 전위차 ═══ */
  const TMAX = 22, HOLD = .75, REST = 1.6;
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 45 : 74), x1 = w - (small ? 44 : ui.en ? 150 : 96), top = A.y0 + (small ? 24 : 26), bot = h - (small ? 6 : 14), H = bot - top;
    const y0 = top + H * .43, hs = (y0 - top) / 430, pT = top + H * (small ? .545 : .53), pB = top + H * (small ? .83 : .82);
    return {x0, x1, W: x1 - x0, top, bot, y0, Y: v => y0 - v * hs, hs, pT, pB, ym: (pT + pB) / 2, r: small ? 8.5 : 14};
  };
  const lab = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#e9e2f8', '#fbf9fe');
    const {small} = m, y = h - (small ? 24 : 50);
    pen.fade(g, 0, y, w, h - y, '#e2d3bd', '#d6c4a8');
    g.fillStyle = '#c4ae8c'; g.fillRect(0, y, w, small ? 2 : 3);
  };
  /* 전위의 비탈. V 높이, W 가로 길이의 몫, grey 처음 비탈 */
  const slope = (g, m, G, V, o = {}) => {
    const {small} = m, {x0, W, y0, Y} = G, x1 = x0 + W * (o.k || 1), t = small ? 4.5 : 8, dx = small ? 7 : 14, dy = small ? -5 : -9;
    if (o.grey) { pen.line(g, [[x0, Y(V)], [x1, y0]], 'rgba(120,132,145,.65)', small ? 2.4 : 4, [8, 6]); return; }
    /* 받침 기둥 */
    for (const u of [0, .33, .66]) { const x = mix(x0, x1, u), y = Y(V * (1 - u)); if (y0 - y > 6) { pen.line(g, [[x + dx * .5, y + dy * .5], [x + dx * .5, y0]], '#c9bfe0', small ? 2.4 : 4.5); } }
    const s = g.createLinearGradient(x0, 0, x1, 0);
    s.addColorStop(0, '#f2a493'); s.addColorStop(1, '#a9cdf0');
    pen.area(g, [[x0, Y(V)], [x1, y0], [x1 + dx, y0 + dy], [x0 + dx, Y(V) + dy]], s);
    pen.area(g, [[x0, Y(V)], [x1, y0], [x1, y0 + t], [x0, Y(V) + t]], '#8f7fb8');
  };
  const ruler = (g, m, G) => {
    const {small} = m, {x0, x1, y0, Y} = G, x = x0 - (small ? 7 : 16);
    pen.line(g, [[x, Y(415)], [x, y0]], '#8a7fa6', small ? 1.4 : 2);
    pen.line(g, [[x, y0], [x1 + (small ? 10 : 26), y0]], '#b9afd0', small ? 1.4 : 2);
    for (let v = 0; v <= 400; v += 100) { pen.line(g, [[x - (small ? 4 : 7), Y(v)], [x, Y(v)]], '#8a7fa6', small ? 1.4 : 2); if (!small || v % 200 === 0) pen.text(g, num(v), x - (small ? 6 : 11), Y(v), small ? 13 : 14, {al: 'right', c: C.soft, halo: 3}); }
    pen.text(g, small ? '전위(V)' : '전위 (V)', small ? x0 + 42 : x - 44, Y(400) - (small ? 16 : 22), small ? 13 : 15, {al: 'left', c: VOL, w: 600, halo: 3});
  };
  const plates = (g, m, G, V, q, o = {}) => {
    const {small, s} = m, {x0, pT, pB, bot, W} = G, x1 = x0 + W * (o.k || 1), pw = small ? 7 : 14, n = 2 + round(V / 100), cx = (x0 + x1) / 2, sw = small ? 82 : 150, sh = small ? 25 : 46, sy = bot - sh, d = small ? 7 : 14;
    /* 전선 */
    pen.line(g, [[x0 - pw, (pT + pB) / 2], [x0 - pw - d, (pT + pB) / 2], [x0 - pw - d, sy + sh * .55], [cx, sy + sh * .55]], '#c0483a', small ? 2.2 : 3.6);
    pen.line(g, [[x1 + pw, (pT + pB) / 2], [x1 + pw + d, (pT + pB) / 2], [x1 + pw + d, sy + sh * .55], [cx, sy + sh * .55]], '#4a5663', small ? 2.2 : 3.6);
    /* 두 판 사이의 공기 */
    const f = g.createLinearGradient(x0, 0, x1, 0);
    f.addColorStop(0, 'rgba(240,150,132,.28)'); f.addColorStop(.5, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(130,180,230,.28)');
    g.fillStyle = f; g.fillRect(x0, pT, x1 - x0, pB - pT);
    pen.box(g, x0 - pw, pT - 3, pw, pB - pT + 6, 2.5, '#9aa6b2');
    pen.box(g, x1, pT - 3, pw, pB - pT + 6, 2.5, '#9aa6b2');
    pen.box(g, x0 - pw, pT - 3, pw * .35, pB - pT + 6, 2, '#c8d0d8');
    pen.box(g, x1 + pw * .65, pT - 3, pw * .35, pB - pT + 6, 2, '#7d8995');
    for (let i = 0; i < n; i++) {
      const y = pT + (pB - pT) * (i + .5) / n, r = small ? 4 : 6.5;
      pen.dot(g, x0 - 1, y, r, '#fff'); pen.dot(g, x1 + 1, y, r, '#fff');
      plus(g, x0 - 1, y, r * .62, POS, 0, small ? 1.7 : 2.6); plus(g, x1 + 1, y, r * .62, NEG, 1, small ? 1.7 : 2.6);
    }
    /* 전원 장치 */
    pen.box(g, cx - sw / 2, sy, sw, sh, small ? 5 : 8, '#4c5966');
    pen.box(g, cx - sw * .26, sy + sh * .2, sw * .52, sh * .6, 4, '#1f2a33');
    pen.text(g, `${num(V)} V`, cx, sy + sh * .52, small ? 13 : 18, {halo: 0, c: '#9be7c0', w: 600});
    pen.dot(g, cx - sw * .39, sy + sh * .55, small ? 4 : 7, '#d9584a'); pen.dot(g, cx + sw * .39, sy + sh * .55, small ? 4 : 7, '#20272e');
    if (!small) pen.text(g, '전원', cx - sw / 2 - 12, sy + sh * .52, 15, {al: 'right', c: C.soft, halo: 4});
  };
  /* 지금 어디쯤인지. u 지나온 몫, v 빠르기 */
  const run = (m, W, from = 0, once) => {
    const v = M.speed(W), T = v ? TMAX / v * (from ? .8 : 1) : 9, all = HOLD + T + REST;
    if (still) return {u: 1, k: 1, v, end: 1, T};
    const t = m.hold ? 0 : once ? min(m.t, all - .1) : m.t % max(all, m.mem.all || 0), k = clamp((t - HOLD) / T, 0, 1);
    return {u: M.gone(k), k, v: v * k, vv: v, end: k >= 1, T, all};
  };

  const field = {
    k: '전위차', nick: '두 금속판 사이의 전하',
    s: {V: 400, q: 1}, b: {V: 400, q: 1}, act: 'V', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      V: {i: 1, at: [0, 0], n: '전위차', u: 'V', min: 100, max: 400, step: 50, x0: 0, c: VOL},
      q: {i: 1, at: [0, 1], n: '전하량', u: 'μC', min: -3, max: 3, step: 1, fmt: pm, c: CH, t: CHT},
      W: {at: [1, .5], n: '전기력이 한 일', u: 'μJ', c: WK, f: s => M.work(s.q, s.V), e: s => `${tint(CHT, trim(abs(s.q)) + ' μC')} × ${tint(VOL, num(s.V) + ' V')}`},
      v: {at: [2, .5], n: '도착할 때 속력', u: 'm/s', d: 1, fmt: x => trim(x, 1), c: SPD, f: s => M.speed(M.work(s.q, s.V)), e: s => `2 mg 알갱이가 ${tint(WK, num(M.work(s.q, s.V)) + ' μJ')}을 받으면`},
    },
    l: [['V', 'W', '비탈이 높을수록'], ['q', 'W', '전하가 많을수록'], ['W', 'v', '모두 운동 에너지로']],
    steps: [
      {
        k: '예상', h: '전위차가 4배가 되면<br>속력은 몇 배가 될까요?', p: '두 금속판을 전원에 잇고 (+)전하를 띤 알갱이를 놓았어요. 전위차가 100 V일 때는 10 m/s로 도착했어요. 400 V로 올리면요?',
        s: {V: 400, q: 1}, b: {V: 100, q: 1}, show: [], fix: 1, ui: {wait: 1, ghost: 1}, ask: ['그대로 10 m/s', '2배인 20 m/s', '4배인 40 m/s'],
        a: {h: '2배인 20 m/s로<br>도착해요', show: ['v'], ui: {run: 1, ghost: 1}, p: ['전위차가 클수록 더 세게 밀려서 더 빨라져요. 그런데 4배가 되지는 않아요.', '맞아요. 위에 그린 비탈과 함께 보면 까닭이 보여요.', '4배가 되는 것은 속력이 아니라 얻은 에너지예요. 하나씩 볼까요?']},
        go: '왜 2배일까요?',
      },
      {
        k: '비탈', h: '전위차는<br>비탈의 높이 차예요', p: '전원이 왼쪽 판을 오른쪽보다 400 V 높게 만들어요. (+)전하는 공이 비탈을 구르듯 높은 쪽에서 낮은 쪽으로 밀려요. 이 높이의 차를 <b>전위차</b>라고 해요. 전압과 같은 말이에요.',
        s: {V: 400, q: 1}, show: [], lit: ['V'], fix: 1, ui: {run: 1, force: 1, hl: 1},
      },
      {
        k: '(−)전하', h: '(−)전하는 거꾸로<br>높은 쪽으로 떠올라요', p: '전기력의 방향이 반대라서 그래요. 물속의 공기 방울이 위로 떠오르는 것과 닮았어요. 어느 쪽으로 가든 점점 빨라지는 것은 같아요.',
        s: {V: 400, q: -1}, b: {V: 400, q: -1}, act: 'q', show: [], lit: ['V', 'q'], fix: 1, ui: {run: 1, force: 1},
      },
      {
        k: '한 일', h: '내려온 전위차만큼<br>에너지를 얻어요', p: '1 μC이 100 V를 내려올 때마다 100 μJ씩 받아요. 400 V를 다 내려오면 400 μJ이에요. 전하량이 2배면 같은 비탈에서도 2배를 받아요. <b>W = qV</b>',
        s: {V: 400, q: 1}, show: ['W'], lit: ['V', 'q', 'W'], fix: 1, ui: {run: 1, en: 1},
      },
      {
        k: '속력', h: '에너지가 4배여도<br>속력은 2배예요', p: '운동 에너지는 속력의 제곱에 비례해요. 정사각형의 한 변이 속력이라면 넓이가 에너지예요. 넓이가 4배면 한 변은 2배지요. <b>½mv² = qV</b>',
        s: {V: 400, q: 1}, b: {V: 100, q: 1}, lit: ['V', 'W', 'v'], fix: 1, ui: {run: 1, ghost: 1, sq: 1},
      },
      {
        k: '쓰임새', h: '공기 청정기는 먼지를<br>전기로 끌어모아요', p: '먼지에 (+)전하를 띠게 한 다음 두 판 사이를 지나가게 해요. 먼지는 전위가 낮은 판으로 밀려가 달라붙고 깨끗한 공기만 나와요.',
        s: {V: 400, q: 1}, show: [], lit: [], fix: 1, ui: {air: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.q) < .5 ? '전하를 띠지 않으면<br>비탈이 있어도 가만히 있어요' : `${num(s.V)} V를 ${s.q > 0 ? '내려오면' : '떠오르면'}<br>${trim(M.speed(M.work(s.q, s.V)), 1)} m/s가 돼요`), p: '비탈 꼭대기의 손잡이를 위아래로 끌면 전위차가 바뀌어요. 전하량을 (−)로도 바꿔 보세요. <b>½mv² = qV</b>',
        s: {V: 300, q: 2}, b: {V: 400, q: 1}, ui: {run: 1, ghost: 1, k: 1, en: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '한가운데에서 놓으면<br>얻는 에너지는 얼마일까요?', p: '전위차가 400 V인 두 판의 한가운데에 2 μC인 알갱이를 가만히 놓았어요.',
            s: {V: 400, q: 2}, b: {V: 400, q: 2}, show: [], lit: ['V', 'q'], fix: 1, keep: 1, ui: {wait: 1, half: 1}, after: {wait: 0, run: 1, half: 1, en: 1}, then: m => { m.t = 0; }, ask: ['200 μJ', '400 μJ', '800 μJ'], ok: 1,
            yes: '맞았어요. 400 μJ이에요', yp: '한가운데의 전위는 200 V예요. 지나온 전위차가 200 V뿐이니 2 × 200 = 400 μJ이에요. 판에 붙어 있을 때와 견주면 절반이에요.',
            why: ['지나온 200 V만 적었어요. 1 μC마다 200 μJ인데 전하는 얼마였나요?', '', '왼쪽 판에서 출발했을 때의 값이에요. 한가운데의 높이는 얼마일까요?'],
          },
          {
            h: '두 판을 2배로 벌리면<br>도착할 때 속력은?', p: '전원은 400 V 그대로 두고 판 사이의 거리만 2배로 벌렸어요. 1 μC 알갱이를 왼쪽 판에서 놓아요.',
            s: {V: 400, q: 1}, b: {V: 400, q: 1}, show: [], fix: 1, ui: {wait: 1, gap: 1}, after: {wait: 0, run: 1}, then: m => { m.t = 0; }, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '비탈이 길고 완만해져서 약하게 밀리지만 그만큼 오래 밀려요. 내려온 높이가 400 V로 같으니 얻는 에너지도 속력도 같아요.',
            why: ['미는 힘이 약해지는 것은 맞아요. 그런데 밀리는 거리는 어떻게 됐나요?', '', '더 멀리 밀리는 것은 맞아요. 그런데 비탈의 기울기는 어떻게 됐나요?'],
          },
          {
            h: '알갱이가 30 m/s로<br>도착하게 하세요', p: '알갱이의 전하량은 3 μC이고 질량은 2 mg이에요. 100 μJ을 받으면 10 m/s가 되는 알갱이예요.',
            s: {V: 100, q: 3}, b: {V: 100, q: 3}, show: [], fix: ['q'], ui: {wait: 1, k: 1, goal: 1}, btn: '놓기', throw: m => { m.t = HOLD - .15; m.ui.once = 1; return TMAX / M.speed(M.work(m.s.q, m.s.V)) + .5; }, after: {wait: 0, run: 1, k: 0, goal: 0},
            ok: m => m.s.V === 300, yes: '맞았어요. 300 V예요', yp: '10 m/s의 3배가 되려면 에너지는 9배인 900 μJ이 필요해요. 3 μC이니 900 ÷ 3 = 300 V예요.',
            no: ({s}) => `${trim(M.speed(M.work(s.q, s.V)), 1)} m/s로 도착했어요. ${s.V < 300 ? '비탈을 더 높여' : '비탈을 조금 낮춰'} 보세요.`,
          },
        ],
      },
    ],
    touch(m) { m.t = 0; m.mem.all = 0; },
    enter(m) { m.mem.all = 0; },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'V', x: G.x0, y: G.Y(m.s.V), r: 34}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({V: clamp(round((G.y0 - y) / G.hs / 50) * 50, 100, 400)}, 'V'); m.t = 0; },
    drop(m) { m.t = HOLD - .2; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m;
      if (ui.air) return cleaner(g, w, h, m);
      lab(g, w, h, m);
      veil(g, m, h);
      const G = geo(m), {x0, W, y0, Y, ym, r} = G, d = s.q < 0 ? -1 : 1, half = ui.half ? .5 : 0, wk = M.work(s.q, s.V) * (half ? .5 : 1), bk = M.work(b.q, b.V), gk = ui.gap ? .5 : 1;
      const P = ui.wait && !ui.once ? {u: 0, k: 0, v: 0} : run(m, wk, half, ui.once), Q = ui.ghost && !ui.wait ? run(m, bk) : null;
      m.mem.all = max(P.all || 0, Q ? Q.all : 0);
      const at = u => (d > 0 ? half + (1 - half) * u : 1 - half - (1 - half) * u);      // 왼쪽 판에서 잰 자리
      ruler(g, m, G);
      if (ui.ghost && abs(b.V - s.V) > 1) slope(g, m, G, b.V, {grey: 1});
      if (ui.gap) slope(g, m, G, s.V, {grey: 1, k: gk});
      slope(g, m, G, s.V);
      if (ui.hl) {
        const X = G.x1 + (small ? 20 : 44);
        pen.line(g, [[x0 + (small ? 7 : 14), Y(s.V) - (small ? 5 : 9)], [X + 6, Y(s.V) - (small ? 5 : 9)]], VOL, 1.6, [5, 4]);
        pen.span(g, X, Y(s.V) - (small ? 5 : 9), X, y0, VOL, small ? 2.4 : 4, small ? 5 : 8);
        pen.chip(g, `${num(s.V)} V`, X, (Y(s.V) + y0) / 2, fs, {c: VOL, W: w});
      }
      /* 비탈의 알갱이: (+)는 위로 구르고 (−)는 밑면을 따라 떠오른다 */
      const onSlope = (u, V, q, a, grey) => {
        const x = x0 + W * u, y = Y(V * (1 - u)), f = q < 0 ? r + (small ? 6 : 10) : -r - (small ? 2 : 4);
        grain(g, x + (small ? 3 : 6), y + f, r * (.86 + .07 * abs(q)), q, a, grey);
        return [x, y + f];
      };
      if (Q) onSlope(Q.u, b.V, 1, .75, 1);
      /* 같은 시간마다 남긴 자국 */
      if (P.k > 0 && ui.run) for (let i = 1; i < 6; i++) { const k = i * .2; if (k < P.k - .02) onSlope(at(M.gone(k)), s.V, s.q, .24); }
      const p = onSlope(at(P.u), s.V, s.q, 1);
      if (ui.sq) {
        /* 한 변이 속력, 넓이가 에너지인 정사각형 */
        const U = small ? 27 : clamp((G.bot - G.pT) / 2.6, 40, 62), yb = G.bot - (small ? 17 : 26), xa = x0 + W * (small ? .02 : .06), xb = xa + U + (small ? 86 : 170);
        card(g, x0 - (small ? 26 : 30), G.pT - (small ? 12 : 14), W + (small ? 56 : 70), G.bot - G.pT + (small ? 14 : 20));
        for (const [x, n, V, c, tc] of [[xa, 1, b.V, 'rgba(120,132,145,.35)', GREY], [xb, M.speed(M.work(s.q, s.V)) / 10, s.V, 'rgba(160,58,148,.3)', WK]]) {
          const a = U * n;
          g.fillStyle = c; g.fillRect(x, yb - a, a, a);
          for (let i = 0; i <= round(n); i++) { pen.line(g, [[x + i * U, yb - a], [x + i * U, yb]], '#fff', 2); pen.line(g, [[x, yb - i * U], [x + a, yb - i * U]], '#fff', 2); }
          pen.text(g, `${trim(n * 10)} m/s`, x + a / 2, yb + (small ? 9 : 14), small ? 13 : 15, {c: tc === GREY ? GREY : SPD, w: 600, halo: 0});
          pen.text(g, `${num(V)} μJ`, x + a + (small ? 6 : 12), yb - a / 2, small ? 13.5 : 17, {al: 'left', c: tc, w: 600, halo: 0});
        }
        return;
      }
      if (ui.gap) { const x = x0 + W * gk; pen.box(g, x, G.pT - 3, small ? 5 : 9, G.pB - G.pT + 6, 2, 'rgba(120,132,145,.3)'); }
      plates(g, m, G, s.V, s.q);
      if (P.k > 0 && ui.run) for (let i = 1; i < 6; i++) { const k = i * .2; if (k < P.k - .02) grain(g, x0 + W * at(M.gone(k)), ym, r, s.q, .22); }
      const X = clamp(x0 + W * at(P.u), x0 + r + 3, G.x1 - r - 3);
      if (!small) pen.line(g, [[X, p[1] + r + 4], [X, ym - r - 4]], 'rgba(90,80,130,.28)', 1.5, [3, 5]);
      if ((ui.force || ui.run || ui.once) && abs(s.q) > .4 && !P.end) { const L = (small ? 14 : 24) + (small ? .035 : .06) * abs(s.q) * s.V; pen.arrow(g, X + d * r, ym, X + d * (r + min(L, small ? 50 : 96)), ym, CH, small ? 4 : 7); if (ui.force && !small) pen.text(g, '전기력', X + d * (r + L / 2), ym - 20, 15, {c: CHT, w: 600}); }
      grain(g, X, ym, r, s.q);
      if (ui.wait && !ui.once && !small) pen.chip(g, `${pm(s.q)} μC, 2 mg`, X + (half ? 0 : 50), ym - r - 20, fs, {c: CHT, W: w});
      /* 도착 */
      const tag = (t, x, y, c) => pen.chip(g, t, x, y, fs, {al: 'right', c, W: w});
      const ends = d > 0 ? G.x1 - r * 2 - (small ? 6 : 12) : x0 + r * 2 + (small ? 6 : 12);
      if ((ui.run || ui.once) && P.end && abs(s.q) > .4) pen.chip(g, `${trim(M.speed(wk), 1)} m/s`, ends, ym - (small && Q && Q.end && !ui.k ? 14 : 0), fs + (small ? 0 : 2), {al: d > 0 ? 'right' : 'left', c: SPD, W: w});
      if (ui.ghost && ui.wait) tag('100 V일 때 10 m/s', G.x1, ym - (small ? 18 : 30), GREY);
      if (Q && Q.end && !ui.k) tag(`${num(b.V)} V일 때 ${trim(M.speed(bk), 1)} m/s`, ends, ym + (small ? 14 : 38), GREY);
      if (ui.goal) tag('목표 30 m/s', G.x1 - (small ? 6 : 12), G.pT + (small ? 12 : 20), SPD);
      if (ui.run && !still && P.k > 0 && !P.end) pen.text(g, '아주 느리게', w - (small ? 8 : 20), A0(m), small ? 13 : 14, {al: 'right', c: C.soft});
      /* 받은 에너지 기둥 */
      if (ui.en) {
        const bw = small ? 13 : 26, bx = w - (small ? 25 : 62), y1 = G.pB, hh = small ? 128 : 270, mx = max(400, ceil100(M.work(s.q, s.V))), kk = hh / mx, now = wk * P.u, st = mx > 800 ? 300 : mx > 400 ? 200 : 100;
        pen.box(g, bx - 2, y1 - hh - 2, bw + 4, hh + 4, 5, '#fff');
        g.fillStyle = 'rgba(160,58,148,.75)'; g.fillRect(bx, y1 - now * kk, bw, now * kk);
        for (let v = 0; v <= mx; v += st) { pen.line(g, [[bx - (small ? 4 : 6), y1 - v * kk], [bx + (small ? 3 : 6), y1 - v * kk]], '#8a7fa6', 1.5); if (!small) pen.text(g, num(v), bx - 10, y1 - v * kk, 14, {al: 'right', c: C.soft, halo: 4}); }
        pen.text(g, small ? 'μJ' : '받은 에너지 (μJ)', small ? bx + bw / 2 : w - 18, y1 - hh - (small ? 12 : 20), small ? 13 : 15, {al: small ? 'center' : 'right', c: WK, w: 600});
        if (now > mx * .06) { if (small) pen.chip(g, num(now), bx - 4, y1 - now * kk, 13, {al: 'right', c: WK, W: w}); else pen.chip(g, num(now), bx + bw / 2, y1 - now * kk + (now > mx * .85 ? 20 : -18), 16, {c: WK, W: w}); }
      }
      for (const k of field.knobs(m)) pen.knob(g, k.x, k.y, VOL, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  const A0 = m => m.A.y0 + (m.small ? 8 : 14), ceil100 = v => Math.ceil(v / 400) * 400;

  /* 공기 청정기의 속: 먼지 → (+)전하를 붙이는 바늘 → 판 → 깨끗한 공기 */
  const cleaner = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 40 : 110), x1 = w - (small ? 42 : 110), y0 = A.y0 + (small ? 22 : 44), y1 = h - (small ? 34 : 46), W = x1 - x0, H = y1 - y0, t = still ? 6 : m.t;
    pen.fade(g, 0, 0, w, h, '#e9e2f8', '#fbf9fe');
    veil(g, m, h);
    /* 겉 상자 */
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, x0 - (small ? 8 : 16), y0 - (small ? 8 : 16), W + (small ? 16 : 32), H + (small ? 16 : 32), small ? 12 : 22, '#fff'); g.restore();
    pen.box(g, x0, y0, W, H, small ? 6 : 12, '#eef2f8');
    for (let i = 0; i < 6; i++) for (const x of [x0 - (small ? 6 : 12), x1 + (small ? 2 : 4)]) pen.box(g, x, y0 + H * (i + .3) / 6, small ? 4 : 8, H / 6 * .4, 2, '#c5cdd8');
    /* (+)전하를 붙이는 바늘 줄 */
    const xn = x0 + W * .2, N = 4;
    for (let i = 0; i < N; i++) { const y = y0 + H * (i + .5) / N; pen.line(g, [[xn, y - H * .07], [xn, y + H * .07]], '#d9584a', small ? 3 : 5); const s = g.createRadialGradient(xn, y, 1, xn, y, H * .12); s.addColorStop(0, `rgba(240,120,95,${.4 + .15 * sin(t * 9 + i)})`); s.addColorStop(1, 'rgba(240,120,95,0)'); pen.dot(g, xn, y, H * .12, s); }
    /* 판: (+), (−) 번갈아 */
    const xa = x0 + W * .36, xb = x0 + W * .84, n = 5, gap = H / (n - 1);
    const py = i => y0 + (i === 0 ? 3 : i === n - 1 ? H - 3 : i * gap);
    for (let i = 0; i < n; i++) {
      const lo = i % 2 === 1, y = py(i);
      pen.box(g, xa, y - (small ? 2 : 4), xb - xa, small ? 4 : 8, 2, lo ? '#7fa9d6' : '#e39a8d');
      const k = small ? 5 : 8;
      for (let j = 0; j < k; j++) plus(g, xa + (xb - xa) * (j + .5) / k, y, small ? 2.6 : 4, '#fff', lo, small ? 1.4 : 2.2);
      if (lo && !small) for (let j = 0; j < 16; j++) for (const q of [-1, 1]) pen.dot(g, xa + (xb - xa) * (.1 + .85 * ((j * .618 + q * .13) % 1 + 1) % 1), y + q * 6, 3 + (j % 3) * .6, '#8a7a68');
    }
    /* 먼지 */
    const D = small ? 26 : 44, sp = .13;
    for (let i = 0; i < D; i++) {
      const f = (t * sp + i / D + (i * .37) % 1 * .02) % 1, row = (i * .618) % 1, cell = Math.floor(row * (n - 1)), top = py(cell), bot = py(cell + 1), yy = top + (bot - top) * (.2 + .6 * ((i * .377) % 1)), x = x0 - (small ? 34 : 90) + f * (W + (small ? 70 : 180)), on = x > xn;
      const goal = cell % 2 === 0 ? bot - (small ? 4 : 8) : top + (small ? 4 : 8), reach = xa + (xb - xa) * (.15 + .75 * ((i * .29) % 1)), q = clamp((x - xa) / (reach - xa), 0, 1), y = mix(yy, goal, M.gone(q)), X = min(x, reach);
      if (x > reach + (small ? 60 : 160)) continue;
      const a = x > reach ? max(0, 1 - (x - reach) / (small ? 60 : 160)) : 1, r = (small ? 2.6 : 4.6) + (i % 3) * (small ? .5 : .9);
      g.save(); g.globalAlpha = a; pen.dot(g, X, y, r, '#8a7a68'); if (on && !small) { pen.dot(g, X + r, y - r, 5, '#fff'); plus(g, X + r, y - r, 3, POS, 0, 1.8); } g.restore();
    }
    /* 깨끗한 공기 */
    for (let i = 0; i < 3; i++) { const y = y0 + H * (.25 + i * .25), q = (t * .8 + i * .3) % 1; g.save(); g.globalAlpha = 1 - q * .7; pen.arrow(g, x1 + (small ? 6 : 14) + q * 10, y, x1 + (small ? 26 : 62) + q * 14, y, '#5aa9dc', small ? 3 : 5); g.restore(); }
    const ty = small ? y0 - 13 : y0 - 32;
    pen.chip(g, small ? '먼지' : '먼지 낀 공기', x0 - (small ? 4 : 20), small ? h - 13 : ty, fs, {c: '#6b5b48', W: w});
    pen.chip(g, small ? '(+)로' : '(+)전하를 붙여요', xn, small ? h - 13 : ty, fs, {c: POS, W: w});
    pen.chip(g, small ? '(−)판에 붙어요' : '(−)판에 달라붙어요', (xa + xb) / 2, small ? h - 13 : ty, fs, {c: NEG, W: w});
    pen.chip(g, small ? '깨끗' : '깨끗한 공기', x1 + (small ? 10 : 24), small ? h - 13 : ty, fs, {c: '#1f7a96', W: w});
  };

  /* ═══ ② 전하 사이의 힘 ═══ */
  const F = s => M.force(s.Q, s.q, s.r), FLD = '#8c62c4';
  const geo2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 40 : 92), U = (w - (small ? 26 : 60) - x0) / 4.25, table = h - (small ? 26 : 56), rod = A.y0 + (small ? 8 : 22), y = mix(rod, table, small ? .62 : .6);
    return {x0, U, table, rod, y, R: small ? 17 : 34, r: small ? 9 : 16, X: v => x0 + v / 10 * U};
  };
  const strong = x => (x >= .9 ? '강해요' : x >= .3 ? '조금 약해요' : x >= .12 ? '약해요' : '아주 약해요');
  const spray = (g, w, h, m) => {
    /* 같은 양이 퍼질 때: 거리 2배면 넓이 4배 */
    const {A, small, fs} = m, t = still ? 1 : m.t, x0 = A.x0 + (small ? 30 : 70), x1 = w - (small ? 40 : 96), cy = A.y0 + (h - A.y0) * .5, D = (x1 - x0) / 2.05, k = small ? 44 : 104, sk = .42;
    pen.fade(g, 0, 0, w, h, '#e9e2f8', '#fbf9fe');
    veil(g, m, h);
    const fr = (d, n) => { const X = x0 + D * d, a = k * d / 2; return [[X - a * sk, cy - a - a * sk * .5], [X + a * sk, cy - a + a * sk * .5], [X + a * sk, cy + a + a * sk * .5], [X - a * sk, cy + a - a * sk * .5]]; };
    const inP = (P, u, v) => { const a = [mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)], b = [mix(P[3][0], P[2][0], u), mix(P[3][1], P[2][1], u)]; return [mix(a[0], b[0], v), mix(a[1], b[1], v)]; };
    const P1 = fr(1), P2 = fr(2), O = [x0, cy];
    for (let i = 0; i < 4; i++) pen.line(g, [O, P2[i]], 'rgba(140,98,196,.35)', small ? 1.2 : 2);
    pen.area(g, P1, 'rgba(140,98,196,.42)'); pen.line(g, [...P1, P1[0]], FLD, small ? 2 : 3);
    /* 한 칸을 지난 화살이 네 칸으로 */
    for (let i = 0; i < 16; i++) { const u = ((i % 4) + .5) / 4, v = (Math.floor(i / 4) + .5) / 4, e = inP(P2, u, v), q = still ? .8 : (t * .28 + (i * .618) % 1) % 1, p = [mix(O[0], e[0], q), mix(O[1], e[1], q)], l = small ? 7 : 14, a = Math.atan2(e[1] - O[1], e[0] - O[0]); pen.arrow(g, p[0] - cos(a) * l, p[1] - sin(a) * l, p[0], p[1], 'rgba(120,70,185,.75)', small ? 2 : 3.2); }
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = [inP(P2, a / 2, b / 2), inP(P2, a / 2 + .5, b / 2), inP(P2, a / 2 + .5, b / 2 + .5), inP(P2, a / 2, b / 2 + .5)]; pen.area(g, q, 'rgba(140,98,196,.14)'); pen.line(g, [...q, q[0]], FLD, small ? 1.6 : 2.4); }
    grain(g, x0, cy, small ? 14 : 28, 1);
    const yb = min(h - (small ? 12 : 24), P2[2][1] + (small ? 14 : 28));
    pen.chip(g, small ? '10 cm, 한 칸' : '10 cm, 한 칸에 모두', x0 + D, yb, fs, {c: '#6b3fa8', W: w});
    pen.chip(g, small ? '20 cm, 네 칸' : '20 cm, 네 칸에 나눠서', x0 + D * 2, yb, fs, {c: '#6b3fa8', W: w});
  };
  /* 복사기: 드럼에 남은 전하와 까만 가루 */
  const copier = (g, w, h, m) => {
    const {A, small, fs, ui} = m, t = still ? 9 : m.t, on = ui.copy === 2, cx = (A.x0 + w) / 2 + (small ? 0 : 20), cy = A.y0 + (h - A.y0) * .5, H = (h - A.y0) * (small ? .6 : .6), W = min((w - A.x0) * .62, H * 1.7), x = cx - W / 2, y = cy - H / 2;
    pen.fade(g, 0, 0, w, h, '#e9e2f8', '#fbf9fe');
    veil(g, m, h);
    /* 원통 */
    const s = g.createLinearGradient(0, y, 0, y + H);
    s.addColorStop(0, '#7fa7b8'); s.addColorStop(.3, '#c9e0e8'); s.addColorStop(.7, '#a7c6d2'); s.addColorStop(1, '#6d93a4');
    pen.box(g, x - W * .07, cy - H * .09, W * 1.14, H * .18, 4, '#8794a0');
    pen.box(g, x, y, W, H, small ? 8 : 16, s);
    /* 글자 「가」 자리 */
    const u = H * .72, ox = cx - u * .42, oy = cy - u * .5, S = [[[0, .16], [.42, .16], [.42, .34], [.1, .92]], [[.72, 0], [.72, 1]], [[.72, .46], [.94, .46]]], pts = [];
    for (const L of S) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(d / .105)); for (let j = 0; j <= n; j++) pts.push([ox + u * mix(a[0], b[0], j / n), oy + u * mix(a[1], b[1], j / n)]); }
    for (const [a, b] of pts) { pen.dot(g, a, b, small ? 6 : 10.5, 'rgba(255,255,255,.75)'); plus(g, a, b, small ? 3.2 : 5.6, POS, 0, small ? 1.7 : 2.6); }
    /* 가루 */
    const N = pts.length * 4, rd = i => (sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
    for (let i = 0; i < N; i++) {
      const p = pts[i % pts.length], a = i * 2.4, st = [cx + W * (.6 + .16 * rd(i)) * cos(a), clamp(cy + H * (.62 + .22 * rd(i + 7)) * sin(a), A.y0 + 6, h - 8)], k = on ? clamp((t - (i % 17) * .06) / 1.5, 0, 1) : 0, wob = on ? 1 - k : 1, X = mix(st[0], p[0] + (small ? 4.6 : 8) * rd(i + 3) * cos(i), k * k) + wob * sin(t * 1.3 + i) * (small ? 3 : 6), Y = mix(st[1], p[1] + (small ? 4.6 : 8) * rd(i + 5) * sin(i * 1.7), k * k) + wob * cos(t * 1.1 + i * 2) * (small ? 3 : 6);
      pen.dot(g, X, Y, small ? 2.8 : 5, '#23303b');
      if (!small && k < .98) { pen.line(g, [[X - 2.4, Y], [X + 2.4, Y]], '#cfe0f2', 1.5); }
    }
    pen.chip(g, small ? '(−)전하를 띤 가루' : '(−)전하를 띤 까만 가루', x - (small ? 6 : 20), y - (small ? 2 : 6), fs, {al: 'left', c: NEG, W: w});
    if (!on) pen.chip(g, '글자 자리에만 (+)전하', x + W, y + H + (small ? 2 : 6), fs, {al: 'right', c: POS, W: w});
  };

  const pair = {
    k: '전하 사이의 힘', nick: '두 전하 사이의 힘',
    s: {Q: 1, r: 10, q: 1}, b: {Q: 1, r: 10, q: 1}, act: 'r', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '큰 공의 전하량', u: 'μC', min: 1, max: 3, step: 1, x0: 0, fmt: pm, c: POS},
      r: {i: 1, at: [0, 1], n: '두 전하의 거리', u: 'cm', min: 10, max: 40, step: 5, x0: 10, c: SPD},
      E: {at: [1, 0], n: '그 자리의 전기장', c: FLD, t: '#6b3fa8', f: s => s.Q / (s.r / 10) ** 2, fmt: strong, tag: () => '', e: () => '큰 공이 만들어요'},
      q: {i: 1, at: [1, 1], n: '작은 공의 전하량', u: 'μC', min: -2, max: 2, step: 1, fmt: pm, c: CH, t: CHT},
      F: {at: [2, .5], n: '받는 힘', d: 2, fmt: x => trim(abs(x), 2), un: s => 'F₀' + (F(s) > .004 ? ' 밀어내요' : F(s) < -.004 ? ' 끌어당겨요' : ''), c: WK, f: F, lo: s => min(0, F({...s, r: 10})), e: s => (abs(s.q) > .4 ? `${tint(POS, trim(s.Q))} × ${tint(CHT, trim(abs(s.q)))} ÷ ${tint(SPD, trim(s.r / 10) + '²')}` : '전하가 없으면 힘도 없어요'), tag: (s, b) => { const k = F(s) / F(b), i = round(1 / k); return !(k > 0) || (s.r === b.r && s.q === b.q && s.Q === b.Q) ? '' : i > 2 && abs(i * k - 1) < .01 ? `${i}분의 1` : Flow.times(k); }},
    },
    l: [['Q', 'E', '둘레를 바꿔요'], ['r', 'E', '멀수록 옅어져요'], ['E', 'F', '그 자리에서'], ['q', 'F']],
    steps: [
      {
        k: '예상', h: '거리를 2배로 벌리면<br>밀어내는 힘은?', p: '같은 종류의 전하를 띤 두 공이 서로 밀어내요. 실에 매단 작은 공이 밀려서 비스듬해요. 10 cm이던 거리를 20 cm로 벌리면 힘은 어떻게 될까요?',
        s: {Q: 1, r: 20, q: 1}, b: {Q: 1, r: 10, q: 1}, show: [], fix: 1, ui: {ball: 1, ghost: 1, hide: 1}, ask: ['그대로다', '절반이 된다', '4분의 1이 된다'],
        a: {h: '4분의 1로<br>줄어들어요', show: ['F'], ui: {ball: 1, ghost: 1}, p: ['닿지 않고 미는 힘이라 거리와 상관없을 것 같지요. 실의 기울기를 보면 훨씬 약해졌어요.', '약해지는 것은 맞아요. 그런데 절반보다 더 줄어요.', '맞아요. 거리의 제곱으로 약해져요. 왜 그런지 볼까요?']},
        go: '왜 4분의 1일까요?',
      },
      {
        k: '전기장', h: '전하가 있으면<br>둘레의 공간이 달라져요', p: '큰 공의 전하가 둘레에 <b>전기장</b>을 만들어요. 가까울수록 강하고 멀수록 약해요. 작은 공을 치워도 전기장은 그대로 있어요.',
        s: {Q: 1, r: 10, q: 1}, show: ['E'], lit: ['Q', 'E'], fix: 1, ui: {field: 1},
      },
      {
        k: '힘', h: '그 자리에 놓인 전하가<br>전기장에서 힘을 받아요', p: '닿지 않아도 밀리는 까닭이에요. 작은 공의 전하량이 2배면 같은 자리에서 힘도 2배예요. 회색은 1 μC일 때예요.',
        s: {Q: 1, r: 10, q: 2}, b: {Q: 1, r: 10, q: 1}, act: 'q', show: ['E', 'F'], lit: ['E', 'q', 'F'], fix: 1, ui: {field: 1, ball: 1, ghost: 1},
      },
      {
        k: '끌기', h: '종류가 다르면<br>서로 끌어당겨요', p: '작은 공을 (−)전하로 바꾸면 힘의 방향이 뒤집혀요. 같은 종류끼리는 밀어내고 다른 종류끼리는 끌어당겨요.',
        s: {Q: 1, r: 10, q: -1}, b: {Q: 1, r: 10, q: -1}, act: 'q', show: ['E', 'F'], lit: ['q', 'F'], fix: 1, ui: {field: 1, ball: 1},
      },
      {
        k: '거리', h: '2배 먼 곳에서는<br>4배 넓게 퍼져요', p: '전기장은 사방으로 고르게 퍼져 나가요. 10 cm에서 한 칸을 채운 것이 20 cm에서는 네 칸에 나뉘어요. 한 칸의 몫은 4분의 1이지요.',
        s: {Q: 1, r: 20, q: 1}, b: {Q: 1, r: 10, q: 1}, show: ['E', 'F'], lit: ['r', 'E', 'F'], fix: 1, ui: {spray: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.q) < .5 ? '전하를 띠지 않은 공은<br>전기장 속에서도 그대로예요' : `${num(s.r)} cm 떨어지면<br>${trim(abs(F(s)), 2)} F₀로 ${s.q > 0 ? '밀어내요' : '끌어당겨요'}`), p: '작은 공의 손잡이를 옆으로 끌어 보세요. 1 F₀는 1 μC인 두 공이 10 cm 떨어져 있을 때의 힘이에요. <b>F = kq₁q₂ / r²</b>',
        s: {Q: 2, r: 20, q: 1}, b: {Q: 1, r: 10, q: 1}, ui: {field: 1, ball: 1, ghost: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전하량도 3배, 거리도 3배면<br>힘은 몇 배일까요?', p: '1 μC인 두 공이 10 cm 떨어져 1 F₀로 밀어내고 있어요. 큰 공의 전하량을 3 μC으로, 거리를 30 cm로 바꿔요.',
            s: {Q: 3, r: 30, q: 1}, b: {Q: 1, r: 10, q: 1}, show: [], fix: 1, ui: {ball: 1, field: 1, ghost: 1, hide: 1}, after: {hide: 0}, ask: ['그대로다', '3분의 1', '9분의 1'], ok: 1,
            yes: '맞았어요. 3분의 1이에요', yp: '전하량이 3배라 힘이 3배가 되지만 거리가 3배라 9분의 1이 돼요. 3 ÷ 9 = 3분의 1이에요.',
            why: ['둘 다 3배니 서로 지워질 것 같지요. 거리는 한 번이 아니라 두 번 나눠요.', '', '거리만 셈한 값이에요. 전하량도 3배가 됐어요.'],
          },
          {
            h: '복사기의 까만 가루는<br>왜 글자 자리에만 붙을까요?', p: '복사기 속 원통에는 글자 자리에만 (+)전하가 남아 있어요. 여기에 (−)전하를 띤 가루를 뿌려요.',
            s: {Q: 1, r: 10, q: -1}, b: {Q: 1, r: 10, q: -1}, show: [], lit: [], keep: 1, fix: 1, ui: {copy: 1}, after: {copy: 2}, then: m => { m.t = 0; }, ask: ['글자 자리가 파여 있어서', '종류가 다른 전하끼리 끌어당겨서', '글자 자리가 뜨거워서'], ok: 1,
            yes: '맞았어요. 끌어당겨서예요', yp: '전하가 없는 자리에는 붙지 않아요. 이 가루를 종이로 옮기고 뜨겁게 눌러 붙이면 복사가 끝나요.',
            why: ['원통의 겉은 매끈해요. 그 자리에만 있는 것은 무엇이었나요?', '', '뜨겁게 하는 것은 종이에 옮긴 다음이에요.'],
          },
          {
            h: '밀어내는 힘이 1 F₀가 되게<br>작은 공을 옮겨 보세요', p: '두 공의 전하량은 모두 2 μC이에요. 40 cm 떨어진 지금은 0.25 F₀예요.',
            s: {Q: 2, r: 40, q: 2}, b: {Q: 2, r: 40, q: 2}, show: [], fix: ['Q', 'q'], ui: {field: 1, ball: 1, k: 1, hide: 1}, btn: '확인하기', after: {hide: 0, k: 0},
            ok: m => m.s.r === 20, yes: '맞았어요. 20 cm예요', yp: '힘이 4배가 되려면 거리는 절반이면 돼요. 40 cm의 절반인 20 cm예요. 전하량으로 셈해도 2 × 2 ÷ 2² = 1이에요.',
            no: ({s}) => `지금은 ${trim(F(s), 2)} F₀예요. ${F(s) < 1 ? '조금 더 가까이' : '조금 더 멀리'} 놓아 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'r', x: G.X(m.s.r), y: G.y + G.r + (m.small ? 19 : 32), r: 34}, {id: 'r', x: G.X(m.s.r), y: G.y, r: 30}]; },
    pull(m, id, x) { const G = geo2(m); m.set({r: clamp(round((x - G.x0) / G.U * 2) * 5, 10, 40)}, 'r'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m;
      if (ui.spray) return spray(g, w, h, m);
      if (ui.copy) return copier(g, w, h, m);
      const G = geo2(m), {x0, U, table, rod, y, R, r, X} = G, t = still ? 1 : m.t;
      pen.fade(g, 0, 0, w, h, '#e9e2f8', '#fbf9fe');
      pen.fade(g, 0, table, w, h - table, '#e2d3bd', '#d6c4a8');
      g.fillStyle = '#c4ae8c'; g.fillRect(0, table, w, small ? 2 : 3);
      /* 전기장: 옅어지는 빛무리와 화살표 */
      if (ui.field) {
        const s1 = g.createRadialGradient(x0, y, R * .6, x0, y, U * 2.6);
        s1.addColorStop(0, `rgba(160,110,225,${min(.62, .3 + .12 * s.Q)})`); s1.addColorStop(.35, `rgba(160,110,225,${.09 + .06 * s.Q})`); s1.addColorStop(1, 'rgba(160,110,225,0)');
        g.save(); g.beginPath(); g.rect(0, 0, w, table); g.clip();
        pen.dot(g, x0, y, U * 2.6, s1);
        for (let i = 1; i <= 8; i++) {
          const d = i * .5 + .12, n = min(26, max(8, round(d * 9)));
          for (let j = 0; j < n; j++) {
            const a = j / n * 2 * PI + (i % 2 ? 0 : PI / n), px = x0 + cos(a) * d * U, py = y + sin(a) * d * U, E = s.Q / d / d; if (py < rod + 8) continue; const L = clamp((small ? 9 : 19) * E ** .5, small ? 4 : 6, small ? 17 : 36) * (1 + .1 * sin(t * 3 - d * 3));
            g.save(); g.globalAlpha = clamp(.2 + E * .55, .16, .85); pen.arrow(g, px - cos(a) * L / 2, py - sin(a) * L / 2, px + cos(a) * L / 2, py + sin(a) * L / 2, FLD, small ? 1.7 : clamp(2 + E, 2, 4)); g.restore();
          }
        }
        g.restore();
      }
      veil(g, m, h);
      /* 자와 받침 */
      pen.box(g, x0 - R * .9, table - (small ? 5 : 9), R * 1.8, small ? 5 : 9, 3, '#6d5a48');
      pen.line(g, [[x0, y + R * .8], [x0, table - 4]], '#a9c4d6', small ? 5 : 9);
      const ry = table + (small ? 6 : 12);
      for (let v = 0; v <= 40; v += 5) { const big = v % 10 === 0; pen.line(g, [[X(v), ry - (small ? 3 : 6)], [X(v), ry + (big ? (small ? 4 : 8) : 0)]], '#7a6446', big ? 2 : 1.3); if (big) pen.text(g, v === 40 && !small ? '40 cm' : `${v}`, X(v), ry + (small ? 13 : 22), small ? 13 : 14, {c: '#5d4a30', halo: 0}); }
      if (ui.ball) {
        pen.box(g, (m.A.x0 ? m.A.x0 + 20 : 0), rod - (small ? 2 : 4), w, small ? 4 : 7, 3, '#a59a8a');
        const hang = (S, grey) => {
          const f = F(S), th = clamp(atan(f * .62), -.85, .85), bx = X(S.r), hx = max(bx - tan(th) * (y - rod), m.A.x0 + (small ? 8 : 28)), q = S.q;
          pen.line(g, [[hx, rod], [hx, y]], grey ? 'rgba(120,132,145,.0)' : 'rgba(120,110,140,.45)', 1.4, [4, 5]);
          pen.dot(g, hx, rod, small ? 4 : 7, grey ? '#b8c0c8' : '#7b6a52');
          pen.line(g, [[hx, rod], [bx, y - r * .8]], grey ? '#b8c0c8' : '#6b7884', small ? 1.6 : 2.4);
          grain(g, bx, y, r * (.88 + .1 * abs(q)), q, grey ? .7 : 1, grey);
          if (abs(q) > .4 && !(grey && ui.hide === 0)) {
            const L = (small ? 26 : 52) * abs(f) ** .75 + (small ? 6 : 9), d = sign(f);
            if (!grey) { if (!ui.hide) { pen.arrow(g, bx + d * r, y, bx + d * (r + min(L, U * (d < 0 ? .5 : 1.6))), y, CH, small ? 4.5 : 8); } }
            return {bx, L: min(L, U * 1.6), d, f};
          }
          return {bx, L: 0, d: 1, f};
        };
        const same = b.r === s.r && b.q === s.q && b.Q === s.Q;
        if (ui.ghost && !same) { const o = hang(b, 1); if (b.r !== s.r || abs(s.q) > 1) pen.chip(g, '1 F₀', o.bx, y + r + (small ? 14 : 26), fs, {c: GREY, W: w}); }
        const o = hang(s);
        if (!ui.k || ui.hide) { /* 거리 */ }
        const yy = y - r - (small ? 13 : 24);
        if (abs(s.q) > .4) pen.chip(g, ui.hide ? '? F₀' : `${trim(abs(o.f), 2)} F₀`, clamp(o.bx + (o.d > 0 ? r + (small ? 24 : 40) : -(small ? 4 : 0)), 0, w), yy, fs + (small ? 0 : 1), {c: CHT, W: w});
      }
      pen.ball(g, x0, y, R, '#e0604f');
      const n = round(s.Q);
      for (let i = 0; i < n * 2 + 1; i++) { const a = i / (n * 2 + 1) * 2 * PI - PI / 2, d = R * .58; plus(g, x0 + cos(a) * d, y + sin(a) * d, small ? 3 : 5.6, '#fff', 0, small ? 1.8 : 3); }
      if (!small || !ui.ball) pen.chip(g, `${pm(s.Q)} μC`, x0, y - R - (small ? 13 : 24), fs, {c: POS, W: w});
      const kn = pair.knobs(m)[0];
      if (kn) pen.knob(g, kn.x, kn.y, SPD, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    },
  };

  Flow.add('P21-01', {parts: [field, pair]});
})();
