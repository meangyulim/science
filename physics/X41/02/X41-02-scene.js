/* X41-02 분산과 군속도: ① 물결의 무리(겹침, 물마루의 빠르기, 겹치는 자리, 태어나고 사라지는 물마루, 두 기울기, 깊이) ② 퍼지는 펄스(돌이 만든 물결, 여러 파의 합, 색마다 다른 빠르기, 짧은 펄스, 굽은 곡선, 뭉개지는 신호).
   물결은 실제 길이와 빠르기로 셈하고 높이만 크게 그린다. 빠르기를 바꾼 단계는 화면에 적는다. 계산은 X41-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X41_02;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, exp} = Math, TAU = PI * 2;
  const SHORT = C.orange, SHORTT = C.orangeT, LONG = C.blue, CREST = C.red, GROUP = C.plum, DEEP = '#3f6f8c', GREY = '#8b97a2', WET = '#5b93c7';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const mod = (a, b) => ((a % b) + b) % b;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const curve = (g, f, a, b, X, Y, c, wd, dash, n = 200) => { if (b - a > 1e-6) pen.line(g, Array.from({length: n + 1}, (_, i) => { const u = mix(a, b, i / n); return [X(u), Y(f(u))]; }), c, wd, dash); };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 14), bot = h - (small ? 8 : 20); return {x0, x1, W: x1 - x0, top, bot, H: bot - top}; };
  /* D 초 달리고 잠깐 멈췄다가 처음 모습으로 스며들며 바뀐다 */
  const again = (g, m, D, f, at = .8) => {
    if (still) return f(D * at);
    const u = (m.mem.r || 0) % (D + 1.9);
    if (u < D + 1.2) return f(min(u, D));
    const a = ease((u - D - 1.2) / .7); g.save(); g.globalAlpha = 1 - a; f(D); g.globalAlpha = a; f(0); g.restore();
  };
  const note = (g, m, t, on) => { const Z = zone(m); pen.text(g, t, Z.x1, Z.bot - (m.small ? 4 : 2), m.small ? 13 : 14, {al: 'right', c: on ? '#fff' : C.soft, halo: on ? 0 : 5}); };
  const sky = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eef3fa', '#fbfcfe');

  /* ══ 1. 물결의 무리 ══ 길이는 m, 시간은 초 */
  const AL = 8, P2 = s => M.two(AL, s.b, s.d);
  /* 물. f(x) 는 −1에서 1까지, X 는 화면의 자리, y 는 잔잔한 물의 높이 */
  const water = (g, m, f, y, amp, bot, o = {}) => {
    const n = m.small ? 150 : 300, a = o.a ?? 0, b = o.b ?? m.w, p = Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [x, y - amp * f(x)]; });
    const s = g.createLinearGradient(0, y - amp, 0, bot); s.addColorStop(0, '#a9cdec'); s.addColorStop(1, o.deep || '#6c9fce');
    pen.area(g, [[a, bot], ...p, [b, bot]], s); pen.line(g, p, WET, m.small ? 1.8 : 3);
  };
  const flag = (g, m, x, y, t, c, L, k = 1) => { const q = m.small ? .62 : 1; pen.line(g, [[x, y], [x, y - L]], c, 2.6 * q); pen.area(g, [[x, y - L], [x + 24 * q * k, y - L + 8 * q], [x, y - L + 16 * q]], c); pen.dot(g, x, y, 5 * q, c); if (t) pen.chip(g, t, x + (k > 0 ? 28 : -28) * q, y - L + 8 * q, m.small ? 13 : 15, {al: k > 0 ? 'left' : 'right', c, W: m.w}); };
  /* 무리를 감싸는 겉모양 */
  const hull = (g, m, p, t, X, x0, x1, y, amp) => { for (const e of [1, -1]) curve(g, x => e * M.env(p, x, t), x0, x1, X, v => y - amp * v, 'rgba(160,58,148,.55)', m.small ? 1.3 : 2, [6, 5], 180); };
  /* 달리는 물결 한 벌: 물마루 깃발과 무리 깃발이 함께 떠난다. R {y 잔잔한 높이, amp, bot, t 시간, start 떠나는 자리의 비율, view 폭(m)} */
  const race = (g, m, p, R) => {
    const Z = zone(m), {small} = m, v = R.view || (small ? 66 : 80), q = Z.W / v, X0 = Z.x0 + Z.W * (R.start ?? .2), X = x => X0 + x * q, t = R.t;
    water(g, m, x => M.eta(p, (x - X0) / q, t), R.y, R.amp, R.bot, {deep: R.deep});
    if (R.hull !== 0) hull(g, m, p, t, X, (Z.x0 - X0) / q, (m.w - X0) / q, R.y, R.amp);
    if (R.flags === 0) return X;
    const xc = X(p.c * t), xu = X(p.u * t), e = M.env(p, p.c * t, t), L = small ? 30 : 58, yb = R.y + R.amp + (small ? 12 : 24);
    const yc = R.y - R.amp * M.eta(p, p.c * t, t);
    flag(g, m, xc, yc, R.names === 0 ? '' : '물마루', CREST, R.y - R.amp - yc < 0 ? yc - (R.y - R.amp) + L * .75 : L * (R.names === 0 ? .7 : 1));
    pen.area(g, [[xu, R.y + R.amp + 2], [xu - (small ? 6 : 10), yb], [xu + (small ? 6 : 10), yb]], GROUP); if (R.names !== 0) pen.chip(g, '무리의 가운데', xu, yb + (small ? 10 : 14), small ? 13 : 15, {c: GROUP, W: m.w});
    return X;
  };
  /* 지나온 거리 두 줄 */
  const trail = (g, m, p, t, y, X) => { const {small} = m, d = small ? 13 : 26, w = small ? 3.4 : 6; [[p.c, CREST], [p.u, GROUP]].forEach(([v, c], i) => { const Y = y + i * d; pen.line(g, [[X(0), Y - d * .4], [X(0), Y + d * .4]], c, 2); pen.arrow(g, X(0), Y, X(v * t), Y, c, w); if (v * t > .5) pen.text(g, `${num(v * t, 0)} m`, X(v * t) + (small ? 6 : 10), Y, small ? 13 : 16, {al: 'left', w: 600, c}); }); };
  const lane = (g, m, k, w, t, X, a, b, y, amp, c, al = 1) => { g.save(); g.globalAlpha *= al; pen.line(g, [[X(a), y], [X(b), y]], '#d5dbe2', 1.2, [5, 4]); curve(g, x => cos(k * x - w * t), a, b, X, v => y - amp * v, c, m.small ? 2 : 3.4, 0, m.small ? 180 : 320); g.restore(); };

  const packs = {
    k: '물결 무리', nick: '물결의 무리',
    s: {b: 10, d: 10}, b: {b: 10, d: 10}, act: 'd', cols: '1.05fr 1.1fr 1.1fr',
    n: {
      b: {i: 1, at: [0, 0], n: '긴 물결의 길이 λ₂', u: 'm', d: 0, min: 9, max: 16, step: 1, c: LONG},
      d: {i: 1, at: [0, 1], n: '물의 깊이 h', u: 'm', d: 1, min: .5, max: 10, step: .5, x0: 0, c: DEEP},
      c: {at: [1, 0], n: '물마루의 빠르기', u: 'm/s', d: 2, c: CREST, f: s => P2(s).c, lo: () => 0, e: s => { const p = P2(s); return `(${num(p.w1, 2)} + ${num(p.w2, 2)}) ÷ (${num(p.k1, 2)} + ${num(p.k2, 2)})`; }},
      u: {at: [1, 1], n: '무리의 빠르기', u: 'm/s', d: 2, c: GROUP, f: s => P2(s).u, lo: () => 0, e: s => { const p = P2(s); return `(${num(p.w1, 2)} − ${num(p.w2, 2)}) ÷ (${num(p.k1, 2)} − ${num(p.k2, 2)})`; }},
      q: {at: [2, .5], n: '무리 ÷ 물마루', u: '배', d: 2, c: C.green, f: s => { const p = P2(s); return p.u / p.c; }, lo: () => 0, hi: () => 1.05, tag: () => '', e: s => { const p = P2(s); return `${tint(GROUP, num(p.u, 2))} ÷ ${tint(CREST, num(p.c, 2))}`; }},
    },
    l: [['b', 'c', '길수록 빨라요'], ['d', 'c'], ['b', 'u'], ['d', 'u', '얕으면 무리가 따라잡아요'], ['c', 'q'], ['u', 'q', '깊은 물에서는 절반']],
    enter(m) { m.mem.r = 0; m.mem.own = 0; },
    touch(m) { m.mem.r = 0; m.mem.own = 1; },
    tick(m, e) { m.mem.r = (m.mem.r || 0) + e; },
    steps: [
      {
        k: '예상', h: '이 무리는 물마루와<br>같은 빠르기로 갈까요?', p: '깊은 물에서 길이가 8 m와 10 m인 물결이 겹치면 높은 곳과 잔잔한 곳이 번갈아 생겨요. 높은 물결이 모인 한 덩어리를 무리라고 해요.',
        s: {b: 10, d: 10}, show: [], fix: 1, ui: {mix: 1}, ask: ['물마루와 나란히 간다', '물마루보다 느리게 간다', '물마루보다 빠르게 간다'],
        a: {h: '무리는 물마루보다<br>느리게 가요', ui: {run: 1}, enter: m => { m.mem.r = 0; }, p: ['함께 떠났지만 물마루가 무리를 앞질러 가요. 무리의 빠르기는 물마루의 절반쯤이에요.', '맞아요. 물마루가 무리를 앞질러 가요. 무리의 빠르기는 물마루의 절반쯤이에요.', '반대예요. 물마루가 무리를 앞질러 가요. 무리의 빠르기는 물마루의 절반쯤이에요.']},
        go: '왜 느릴까요?',
      },
      {
        k: '겹침', h: '마루끼리 만나는 곳이<br>무리의 가운데예요', p: '두 물결의 마루가 만나면 높아지고, 마루와 골이 만나면 잔잔해져요. 길이가 조금 다르니 만났다 어긋났다 해요. 8 m와 10 m가 다시 만날 때까지가 40 m예요.',
        s: {b: 10, d: 10}, show: ['b'], lit: ['b'], fix: 1, ui: {sum: 1},
      },
      {
        k: '물마루', h: '물결은 길수록<br>빨리 가요', p: '깊은 물에서 8 m 물결은 1초에 3.5 m, 10 m 물결은 4.0 m를 가요. 이렇게 길이에 따라 빠르기가 다른 것을 <b>분산</b>이라고 해요. 둘이 겹친 물마루는 그 사이인 3.7 m를 가요.',
        s: {b: 10, d: 10}, show: ['b', 'c'], lit: ['b', 'c'], fix: 1, ui: {duel: 1},
      },
      {
        k: '뒤로', h: '긴 물결이 앞지르면<br>만나는 자리는 뒤로 가요', p: '짧은 물결을 나란히 따라가며 본 모습이에요. 긴 물결이 조금 앞서가면 그 마루는 어긋나고, 바로 뒤의 마루끼리 만나요. 그래서 무리는 물마루보다 뒤처져요.',
        s: {b: 10, d: 10}, show: ['b', 'c', 'u'], lit: ['u'], fix: 1, ui: {vern: 1},
      },
      {
        k: '한살이', h: '물마루는 무리 뒤에서 생겨<br>앞에서 사라져요', p: '이번에는 무리를 나란히 따라가며 봐요. 빨간 물마루 하나만 지켜보세요. 뒤에서 작게 생겨 가운데에서 가장 높아지고, 앞으로 가며 사라져요.',
        s: {b: 10, d: 10}, show: ['b', 'c', 'u', 'q'], lit: ['c', 'u', 'q'], fix: 1, ui: {life: 1},
      },
      {
        k: '기울기', h: '두 빠르기는 그래프의<br>두 기울기예요', p: '파수 k = 2π/λ와 각진동수 ω를 이은 곡선이에요. 원점에서 그은 선의 기울기가 물마루의 빠르기예요. 두 점을 이은 선의 기울기는 무리의 빠르기예요. 두 물결이 비슷할수록 그 선은 접선이 돼요.',
        s: {b: 10, d: 10}, show: ['b', 'd', 'c', 'u', 'q'], lit: ['c', 'u'], fix: 1, ui: {graph: 1},
      },
      {
        k: '깊이', h: '아주 얕은 물에서는<br>무리와 물마루가 함께 가요', p: '깊이가 0.5 m이면 물결의 길이가 달라도 빠르기가 거의 같아요. 긴 물결이 앞지르지 않으니 만나는 자리도 물마루를 따라가요.',
        s: {b: 10, d: .5}, b: {b: 10, d: 10}, lit: ['d', 'c', 'u', 'q'], fix: 1, ui: {depth: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = P2(s), q = p.u / p.c; return q > .95 ? '무리가 물마루와<br>거의 함께 가요' : `무리는 물마루의<br>${num(q, 2)}배 빠르기로 가요`; },
        p: '긴 물결의 길이와 물의 깊이를 바꿔 보세요. 무리의 길이도 함께 봐요. 두 물결이 아주 비슷할 때의 무리의 빠르기를 <b>군속도</b>라고 해요. <b>v<sub>g</sub> = dω/dk</b>',
        s: {b: 10, d: 3}, b: {b: 10, d: 10}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '무리는 1초에<br>몇 m를 갈까요?', p: '두 파동의 k는 4와 6 rad/m이고, ω는 12와 14 rad/s예요. 물결이 아닌 다른 매질의 파동이에요.',
            s: {b: 10, d: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.mem.r = 0; }, ask: ['1 m', '2.6 m', '3 m'], ok: 0,
            yes: '맞았어요. 1 m를 가요', yp: '무리의 빠르기는 Δω/Δk = (14 − 12) ÷ (6 − 4) = 1 m/s예요. 물마루는 26 ÷ 10 = 2.6 m/s로 앞질러 가요.',
            why: ['', '2.6은 ω의 합을 k의 합으로 나눈 값이에요. 물마루의 빠르기예요.', '3은 k가 4인 파동 하나만의 빠르기예요.'],
          },
          {
            h: '무리의 길이를<br>24 m로 만들어 보세요', p: '짧은 물결은 8 m예요. 긴 물결의 길이를 바꿔서 잔잔한 곳에서 다음 잔잔한 곳까지가 24 m인 무리를 만들어 보세요.',
            s: {b: 10, d: 10}, show: ['b'], lit: ['b'], keep: 1, fix: ['d'], ui: {fit: 1}, after: {fit: 2}, btn: '확인',
            ok: ({s}) => abs(M.two(AL, s.b, 10).L - 24) < .1, yes: '맞았어요. 12 m예요', yp: '24 m 안에 8 m 물결은 3개, 12 m 물결은 2개 들어가요. 꼭 하나 차이가 나면 그 길이가 무리 하나예요. 식으로는 1/8 − 1/12 = 1/24이에요.',
            no: ({s}) => (M.two(AL, s.b, 10).L > 24 ? '무리가 24 m보다 길어요. 두 물결의 차이가 더 커야 해요.' : '무리가 24 m보다 짧아요. 두 물결의 차이가 더 작아야 해요.'),
          },
          {
            h: '이 무리는 몇 초 뒤에<br>부두에 닿을까요?', p: '깊은 바다에서 비슷한 물결이 모인 무리가 1 km 떨어져 있어요. 물마루는 1초에 4 m씩 가요.',
            s: {b: 10, d: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {pier: 1}, after: {pier: 2}, then: m => { m.mem.r = 0; }, ask: ['125초', '250초', '500초'], ok: 2,
            yes: '맞았어요. 500초예요', yp: '깊은 물에서 무리는 물마루의 절반인 2 m/s로 가요. 1000 ÷ 2 = 500초예요. 물결의 에너지도 무리와 함께 가요.',
            why: ['무리가 물마루의 2배로 간다고 셈한 값이에요.', '물마루의 빠르기로 나눈 값이에요. 눈여겨본 물마루는 무리의 앞에서 사라져요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m, Z = zone(m), px = small ? 13 : 16, p = P2(s), r = still ? 5 : m.mem.r || 0; sky(g, w, h);
      if (ui.mix) {
        /* 따로 있던 두 물결이 한자리에 모인다 */
        const e = still ? 1 : key(m.t, [[0, 0], [1, 0], [3, 1], [7, 1], [8, 0]]), q = Z.W / (small ? 66 : 80), X0 = Z.x0 + Z.W * .5, X = x => X0 + x * q, a = (Z.x0 - X0) / q, b = (w - X0) / q, y = Z.top + Z.H * .56, gap = Z.H * .24 * (1 - e), amp = Z.H * .11;
        g.save(); g.globalAlpha = ease((e - .6) / .4); water(g, m, x => M.eta(p, (x - X0) / q, 0), y, amp * 2, h); g.restore();
        [[p.k1, y - gap, SHORT], [p.k2, y + gap, LONG]].forEach(([k, Y, c]) => lane(g, m, k, 0, 0, X, a, b, Y, amp, c, 1 - ease((e - .55) / .4)));
        if (e < .25) { pen.chip(g, '8 m 물결', Z.x0 + Z.W * .5, y - gap - amp - (small ? 14 : 24), px, {c: SHORTT, W: w}); pen.chip(g, '10 m 물결', Z.x0 + Z.W * .5, y + gap + amp + (small ? 14 : 24), px, {c: LONG, W: w}); }
        if (e > .97) { pen.span(g, X(-20), y - amp * 2 - (small ? 10 : 22), X(20), y - amp * 2 - (small ? 10 : 22), GROUP, small ? 2 : 3); pen.chip(g, '무리 하나', X0, y - amp * 2 - (small ? 26 : 48), px, {c: GROUP, W: w}); }
      } else if (ui.run || ui.free) {
        const y = Z.top + Z.H * (small ? .52 : .5), amp = Z.H * (small ? .17 : .17), bot = ui.free ? min(h, y + amp * 1.1 + (small ? 30 : 56) + (Z.bot - y) * .05 * s.d) : h;
        if (ui.free) pen.fade(g, 0, bot - 30, w, h - bot + 30, '#d9c39a', '#bfa373');
        again(g, m, min(8, .95 * p.L / 2 / max(.01, p.c - p.u)), t => { const X = race(g, m, p, {y, amp, bot, t, start: .24}); trail(g, m, p, t, Z.top + (small ? 8 : 14), X); });
        if (ui.free) pen.text(g, `깊이 ${num(s.d, 1)} m, 무리의 길이 ${num(p.L, 0)} m`, Z.x1, Z.bot - (small ? 4 : 4), px, {al: 'right', w: 600, c: DEEP});
        else note(g, m, '높이는 크게 그렸어요', 1);
      } else if (ui.sum) {
        const q = Z.W / (small ? 62 : 74), t = r % 1e4, X0 = Z.x0 + Z.W * .28, off = p.u * t, X = x => X0 + (x + mod(off, 40) - off) * q, a = (Z.x0 - X0) / q - mod(off, 40) + off, b = (w - X0) / q - mod(off, 40) + off, amp = Z.H * .07, Y = [.17, .43, .77].map(f => Z.top + Z.H * f), cw = n => (n - 1) * 40 + off;
        lane(g, m, p.k1, p.w1, t, X, a, b, Y[0], amp, SHORT); lane(g, m, p.k2, p.w2, t, X, a, b, Y[1], amp, LONG);
        water(g, m, x => { const v = (x - X(0)) / q; return M.eta(p, v, t); }, Y[2], amp * 2, h); hull(g, m, p, t, X, a, b, Y[2], amp * 2);
        const cs = [-1, 0, 1, 2].map(n => X(off + n * 40)).filter(x => x > Z.x0 - 4 && x < w - 4);
        cs.forEach(x => pen.line(g, [[x, Y[0] - amp * 1.5], [x, Y[2] - amp * 2]], GROUP, small ? 1.5 : 2.2, [5, 5]));
        const yy = Y[2] + amp * 2 + (small ? 12 : 26); [-2, -1, 0, 1, 2].forEach(n => { const f = X(off + n * 40), c = f + 20 * q; pen.span(g, f, yy, f + 40 * q, yy, GROUP, small ? 2 : 3); if (c > Z.x0 && c < w - 4) pen.chip(g, '40 m', c, yy, px, {c: GROUP}); });
        const lx = Z.x0 + (small ? 2 : 6); pen.chip(g, '8 m', lx, Y[0] - amp - (small ? 11 : 20), px, {al: 'left', c: SHORTT}); pen.chip(g, '10 m', lx, Y[1] - amp - (small ? 11 : 20), px, {al: 'left', c: LONG}); pen.chip(g, '겹친 물결', lx, Y[2] - amp * 2 - (small ? 11 : 20), px, {al: 'left', c: DEEP});
      } else if (ui.duel) {
        const q = Z.W / (small ? 44 : 50), X0 = Z.x0 + Z.W * .12, X = x => X0 + x * q, a = (Z.x0 - X0) / q, b = (w - X0) / q, amp = Z.H * .1, Y = [Z.top + Z.H * .3, Z.top + Z.H * .74];
        again(g, m, 7, t => {
          pen.line(g, [[X(0), Y[0] - amp * 1.9], [X(0), Y[1] + amp * 1.4]], GREY, small ? 1.4 : 2, [6, 5]);
          [[p.k1, p.w1, SHORT, SHORTT, '8 m 물결'], [p.k2, p.w2, LONG, LONG, '10 m 물결']].forEach(([k, W, c, ct, n], i) => {
            lane(g, m, k, W, t, X, a, b, Y[i], amp, c); const d = W / k * t, yy = Y[i] - amp - (small ? 4 : 7); pen.ball(g, X(d), yy, small ? 5 : 9, c);
            const ya = Y[i] + amp + (small ? 13 : 26); pen.arrow(g, X(0), ya, X(d), ya, c, small ? 3.4 : 6); if (d > 1) pen.text(g, `${num(d, 0)} m`, X(d) + (small ? 6 : 12), ya, px, {al: 'left', w: 600, c: ct});
            pen.chip(g, n, Z.x1, Y[i] - amp - (small ? 14 : 28), px, {al: 'right', c: ct, W: w});
          });
        });
      } else if (ui.vern) {
        const q = Z.W / (small ? 62 : 74), X0 = Z.x0 + Z.W * .72, X = x => X0 + x * q, a = (Z.x0 - X0) / q, b = (w - X0) / q, amp = Z.H * .1, Y = [Z.top + Z.H * .3, Z.top + Z.H * .66], dv = p.w2 / p.k2 - p.w1 / p.k1, back = p.u - p.w1 / p.k1;
        again(g, m, 6.4, v => {
          const t = v * 3.2, x = back * t; lane(g, m, p.k1, 0, 0, X, a, b, Y[0], amp, SHORT); lane(g, m, p.k2, p.k2 * dv, t, X, a, b, Y[1], amp, LONG);
          const gx = X(x); pen.line(g, [[gx, Y[0] - amp * 1.7], [gx, Y[1] + amp * 1.3]], GROUP, small ? 2 : 3.2, [6, 5]);
          for (let n = -9; n < 5; n++) { const u = n * 8, v2 = n * 10 + dv * t; for (const [z, yy, c, L] of [[u, Y[0], SHORT, 8], [v2, Y[1], LONG, 10]]) { const o = L === 8 ? round((z - dv * t) / 10) * 10 + dv * t : round(z / 8) * 8, near = exp(-(((o - z) / 1) ** 2)); if (z > a && z < b) pen.ball(g, X(z), yy - amp - (small ? 4 : 7), (small ? 2.8 : 5) * (1 + .8 * near), near > .5 ? c : '#b9c3cc'); } }
          pen.chip(g, '마루끼리 만나는 자리', gx, Z.top + (small ? 6 : 12), px, {c: GROUP, W: w});
          const ya = Y[1] + amp + (small ? 16 : 34); pen.arrow(g, X(0), ya, gx, ya, GROUP, small ? 3.4 : 6); const xl = X(0) + (small ? 4 : 10); pen.arrow(g, xl, ya, xl + dv * t * q, ya, LONG, small ? 3.4 : 6);
        });
        note(g, m, '3.2배 빠르게');
      } else if (ui.life) {
        const v = small ? 54 : 62, q = Z.W / v, X0 = Z.x0 + Z.W * .5, X = x => X0 + x * q, y = Z.top + Z.H * .52, amp = Z.H * .24, rate = 3, t = (still ? 2 : r) * rate, dr = (p.c - p.u) * t, N = ceil(p.L / p.lam), x = mod(dr + (1.5 * N - 2) * p.lam, N * p.lam) - N / 2 * p.lam, E = u => abs(cos((p.k1 - p.k2) / 2 * u)), f = u => cos((p.k1 - p.k2) / 2 * u) * cos(TAU / p.lam * (u - dr));
        water(g, m, z => f((z - X0) / q), y, amp, h); for (const e of [1, -1]) curve(g, u => e * E(u), (Z.x0 - X0) / q, (w - X0) / q, X, V => y - amp * V, 'rgba(160,58,148,.55)', small ? 1.4 : 2.2, [6, 5]);
        const on = abs(x) < p.L / 2; if (on) { const yy = y - amp * E(x), al = clamp(E(x) * 4, 0, 1), c0 = max(-p.L / 2, x - p.lam / 4), c1 = min(p.L / 2, x + p.lam / 4); g.save(); g.globalAlpha = al; curve(g, f, c0, c1, X, V => y - amp * V, CREST, small ? 3.4 : 6, 0, 30); pen.ball(g, X(x), yy, small ? 5.5 : 9, CREST); g.restore(); }
        const yb = y + amp + (small ? 15 : 32); pen.chip(g, '뒤: 생기는 곳', X(-p.L / 2), yb, px, {c: C.soft, W: w}); pen.chip(g, '앞: 사라지는 곳', X(p.L / 2), yb, px, {c: C.soft, W: w}); if (!small) pen.chip(g, '무리의 가운데', X0, yb, px, {c: GROUP, W: w});
        note(g, m, `높이는 크게, ${rate}배 빠르게`, 1);
      } else if (ui.graph) {
        /* ω–k 곡선: 원점에서 그은 선과 두 점을 이은 선 */
        const B = {x: Z.x0, y: Z.top, w: Z.W, h: Z.H}, L2 = still ? 10 : key(m.t, [[0, 15], [.6, 15], [4, 8.3], [6.6, 8.3], [7.8, 15]]), e = M.two(AL, L2, s.d); card(g, B.x, B.y, B.w, B.h);
        const ox = B.x + (small ? 24 : 46), oy = B.y + B.h - (small ? 26 : 50), KM_ = 1.25, WM = 4.1, X = k => ox + (B.w - (small ? 120 : 250)) * k / KM_, Y = v => oy - (B.h - (small ? 42 : 80)) * v / WM;
        pen.arrow(g, ox, oy, X(KM_), oy, GREY, small ? 1.4 : 2); pen.arrow(g, ox, oy, ox, Y(WM), GREY, small ? 1.4 : 2); pen.text(g, small ? '파수 k' : '파수 k = 2π/λ (rad/m)', X(KM_), oy + (small ? 13 : 24), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, 'ω', ox - (small ? 11 : 20), Y(WM) + 6, px, {halo: 0, c: C.soft});
        curve(g, k => M.omega(k, s.d), 1e-4, KM_ * .94, X, Y, DEEP, small ? 2.4 : 4);
        const km = (e.k1 + e.k2) / 2, wm = (e.w1 + e.w2) / 2, kE = KM_ * .9; pen.line(g, [[X(0), Y(0)], [X(km), Y(wm)]], CREST, small ? 2 : 3.4); const wa = k => wm + e.u * (k - km), ka = .18; pen.line(g, [[X(ka), Y(wa(ka))], [X(kE), Y(wa(kE))]], GROUP, small ? 2 : 3.4);
        pen.dot(g, X(e.k1), Y(e.w1), small ? 4 : 7, SHORT); pen.dot(g, X(e.k2), Y(e.w2), small ? 4 : 7, LONG);
        /* 두 기울기를 막대로 */
        const bx = B.x + B.w - (small ? 76 : 160), bw = small ? 20 : 40, by = oy, H = (B.h - (small ? 74 : 150)) / 4; [[e.c, '물마루', CREST], [e.u, '무리', GROUP]].forEach(([v, n, c], i) => { const x = bx + i * (bw + (small ? 20 : 42)); pen.box(g, x, by - v * H, bw, v * H, 3, c); pen.text(g, num(v, 1), x + bw / 2, by - v * H - (small ? 9 : 16), px, {w: 600, halo: 0, c}); pen.text(g, n, x + bw / 2, by + (small ? 13 : 24), px, {w: 600, halo: 0, c}); }); pen.text(g, small ? 'm/s' : '기울기 (m/s)', bx + bw + (small ? 10 : 21), B.y + (small ? 14 : 26), px, {halo: 0, c: C.soft});
        pen.chip(g, 'ω/k', X(km * .55) + (small ? 9 : 18), Y(wm * .55) + (small ? 8 : 14), px, {al: 'left', c: CREST}); pen.chip(g, 'Δω/Δk', X(kE), Y(wa(kE)) - (small ? 16 : 30), px, {al: 'right', c: GROUP});
      } else if (ui.depth) {
        const H = h - Z.top, q = [[10, '깊이 10 m', Z.top + H * .17, H * .46], [s.d, `깊이 ${num(s.d, 1)} m`, Z.top + H * .74, H * .27]], amp = H * (small ? .085 : .09);
        again(g, m, 8, t => q.forEach(([d, n, y, D], i) => { const pp = M.two(AL, s.b, d), bot = i ? y + amp + (small ? 20 : 34) : y + D * .62; race(g, m, pp, {y: y + (small ? 4 : 10), amp, bot: bot + (small ? 4 : 10), t, start: .22, names: i || small ? 0 : 1}); pen.box(g, 0, bot + (small ? 4 : 10), w, small ? 7 : 14, 0, '#c9ae7c'); if (i) pen.box(g, 0, bot + 4, w, h, 0, '#c9ae7c'); pen.chip(g, n, Z.x1, i ? min(bot + (small ? 17 : 30), h - (small ? 14 : 24)) : bot - (small ? 6 : 8), px, {al: 'right', c: DEEP, W: w}); }));
        pen.text(g, '빨강은 물마루, 보라는 무리', Z.x0 + 2, Z.bot - (small ? 2 : 0), px, {al: 'left', c: C.ink, halo: 0});
      } else if (ui.calc) {
        const pp = M.pair(4, 12, 6, 14), v = 9, q = Z.W / v;
        if (ui.calc > 1) again(g, m, 4, t0 => { const t = t0 / 4, y = Z.top + Z.H * (small ? .52 : .5); const X = race(g, m, pp, {y, amp: Z.H * .17, bot: h, t, start: .14, view: 5}); [[pp.c, CREST, 0], [pp.u, GROUP, 1]].forEach(([V, c, i]) => { const Y = Z.top + (small ? 8 : 14) + i * (small ? 13 : 26); pen.arrow(g, X(0), Y, X(V * t), Y, c, small ? 3.4 : 6); if (V * t > .15) pen.text(g, `${num(V * t, 1)} m`, X(V * t) + (small ? 6 : 10), Y, px, {al: 'left', w: 600, c}); }); note(g, m, '0.25배로 느리게', 1); });
        else { const X = x => Z.x0 + x * q, t = still ? 0 : r, Y = [.32, .74]; [[4, 12, SHORT, SHORTT, 'k = 4, ω = 12'], [6, 14, LONG, LONG, 'k = 6, ω = 14']].forEach(([k, W, c, ct, n], i) => { const y = Z.top + Z.H * Y[i]; lane(g, m, k, W, t * .6, X, 0, (w - Z.x0) / q, y, Z.H * .1, c); pen.chip(g, n, Z.x0 + Z.W * .5, y - Z.H * .1 - (small ? 14 : 28), px, {c: ct, W: w}); }); note(g, m, '0.6배로 느리게'); }
      } else if (ui.fit) {
        const e = M.two(AL, s.b, 10), v = small ? 54 : 64, q = Z.W / v, X0 = Z.x0 + Z.W * .5, X = x => X0 + x * q, y = Z.top + Z.H * .56, amp = Z.H * .2, t = (still ? 0 : r) * 1.5, dr = (e.c - e.u) * t, f = u => cos((e.k1 - e.k2) / 2 * u) * cos(TAU / e.lam * (u - dr)), ok = ui.fit > 1;
        water(g, m, z => f((z - X0) / q), y, amp, h); for (const E of [1, -1]) curve(g, u => E * abs(cos((e.k1 - e.k2) / 2 * u)), (Z.x0 - X0) / q, (w - X0) / q, X, V => y - amp * V, 'rgba(160,58,148,.55)', small ? 1.4 : 2.2, [6, 5]);
        const yy = y - amp - (small ? 14 : 30), c = ok ? C.green : C.ink; for (const u of [-12, 12]) pen.line(g, [[X(u), yy], [X(u), y + amp]], c, small ? 1.4 : 2, [6, 5]); pen.span(g, X(-12), yy, X(12), yy, c, small ? 2 : 3); pen.chip(g, '24 m', X0, yy - (small ? 2 : 0), px, {c, W: w});
        if (ok) { const ya = y + amp + (small ? 16 : 34); pen.chip(g, '8 m × 3 = 12 m × 2', X0, ya, px, {c: C.green, W: w}); }
      } else if (ui.pier) {
        /* 아주 좁은 범위의 물결이 모인 무리 하나. 물마루 4 m/s, 무리 2 m/s */
        const y = Z.top + Z.H * .6, amp = Z.H * .17, go = ui.pier > 1, xp = Z.x1 - (small ? 46 : 96), q = small ? 6 : 11, k = M.G / 16, sg = 7.5;
        const scene = (d, t) => { const xg = mix(Z.x0 + Z.W * .24, xp, d); water(g, m, x => { const u = (x - xg) / q; return exp(-u * u / 2 / sg / sg) * cos(k * (u - 2 * t)); }, y, amp, h); pen.area(g, [[xg, y + amp + 3], [xg - (small ? 6 : 10), y + amp + (small ? 13 : 24)], [xg + (small ? 6 : 10), y + amp + (small ? 13 : 24)]], GROUP); return xg; };
        const pier = () => { for (let i = 0; i < 4; i++) pen.box(g, xp + i * (small ? 14 : 30), y - amp * 1.15, small ? 4 : 8, h, 1, '#8a6a45'); pen.box(g, xp - (small ? 5 : 10), y - amp * 1.15 - (small ? 7 : 14), w - xp + 20, small ? 7 : 14, 2, '#b08a57'); };
        if (go) again(g, m, 6, t => { const d = t / 6; scene(d, t); pier(); pen.chip(g, `${num(500 * d, 0)}초`, Z.x0 + Z.W * .5, Z.top + (small ? 12 : 24), small ? 15 : 22, {c: GROUP, W: w}); }, 1);
        else { const xg = scene(0, still ? 0 : r), yy = Z.top + (small ? 14 : 30); pier(); pen.span(g, xg, yy, xp, yy, C.ink, small ? 2 : 3); pen.chip(g, '1 km', (xg + xp) / 2, yy, px, {W: w}); pen.chip(g, '물마루 4 m/s', xg, y - amp - (small ? 14 : 30), px, {c: CREST, W: w}); }
        pen.text(g, go ? '시간은 줄이고 무리는 크게 그렸어요' : '무리를 크게 그리고 따라가며 봐요', Z.x0, Z.bot - 2, small ? 13 : 14, {al: 'left', c: '#fff', halo: 0});
      }
      veil(g, A.x0, h, '245,248,252');
    },
  };
  /* ══ 2. 퍼지는 펄스 ══ 시간은 ps, 거리는 km. 짧은 파장(파랑)이 먼저 온다 */
  const KM = M.KM, LATE = C.orange, EARLY = C.blue, SP = C.red, WID = C.plum, GLASS = '#4f7c9c';
  const rgb = [[217, 100, 12], [150, 96, 150], [35, 96, 196]], hue = k => { k = clamp(k, -1, 1) + 1; const i = min(1, floor(k)), f = k - i; return `rgb(${[0, 1, 2].map(j => round(mix(rgb[i][j], rgb[i + 1][j], f))).join()})`; };
  /* 펄스의 밝기. 오른쪽이 앞. q 는 1 ps 의 px, H 는 처음 봉우리의 높이 */
  const pulse = (g, m, x, y, T, B, z, q, H, o = {}) => {
    const W = M.width(T, B, z), n = o.n || 44, a = -2.7 * W, f = u => M.bright(u, T, B, z), d = -2 * a / n;
    if (!o.ghost) for (let i = 0; i < n; i++) { const u = a + d * i; pen.area(g, [[x + u * q, y], [x + u * q, y - H * f(u)], [x + (u + d) * q + .6, y - H * f(u + d)], [x + (u + d) * q + .6, y]], hue(M.tint(u + d / 2, T, B, z) * 1.15)); }
    curve(g, f, a, -a, u => x + u * q, v => y - H * v, o.ghost ? GREY : '#3c4650', (m.small ? 1.3 : 2), o.ghost ? [6, 5] : 0, 70);
    return W;
  };
  /* 유리 섬유 한 가닥 */
  const fiber = (g, m, y, x0 = 0, x1 = m.w) => { const t = m.small ? 10 : 20; pen.box(g, x0, y, x1 - x0, t, 0, '#c9d8e4'); pen.box(g, x0, y + t * .28, x1 - x0, t * .44, 0, '#e9f4fb'); pen.line(g, [[x0, y], [x1, y]], '#8fa9bb', m.small ? 1 : 1.6); pen.line(g, [[x0, y + t], [x1, y + t]], '#8fa9bb', m.small ? 1 : 1.6); return t; };
  const marks = (g, m, xs, y, zs) => xs.forEach((x, i) => { pen.line(g, [[x, y], [x, y + (m.small ? 5 : 9)]], GLASS, 2); pen.text(g, `${zs[i]} km`, x, y + (m.small ? 14 : 24), m.small ? 13 : 15, {c: C.soft}); });
  /* 그 값에서 펄스와 폭이 화면에 들어오는 배율 */
  const flight = (g, m, T, B, z1, y, H, q, t, o = {}) => {
    const Z = zone(m), {small} = m, a = Z.x0 + Z.W * (o.a ?? .14), b = Z.x0 + Z.W * (o.b ?? .74), z = z1 * t, x = mix(a, b, t), W = M.width(T, B, z); fiber(g, m, y);
    if (o.ghost !== 0 && t > .02) pulse(g, m, x, y - 1, T, B, 0, q, H, {ghost: 1}); pulse(g, m, x, y - 1, T, B, z, q, H);
    if (o.span !== 0) { const yy = y + (small ? 22 : 42); pen.span(g, x, yy, x + W * q, yy, WID, small ? 2 : 3); pen.chip(g, `폭 ${num(W, 0)} ps`, x + W * q + (small ? 6 : 12), yy, small ? 13 : 16, {al: 'left', c: WID, W: m.w}); }
    return {x, a, b, W};
  };
  let fld = null;
  /* 못의 물결. t 초 뒤의 높이를 폭 30 m 에 걸쳐 셈한다 */
  const pond = (m, t) => { const n = m.small ? 220 : 380, k = `${n}|${t.toFixed(4)}`; if (!fld || fld.k !== k) fld = {k, v: M.splash(t, 30, n), n}; return fld; };
  const stoneAt = (g, x, y, r) => { pen.area(g, [[x - r, y + r * .2], [x - r * .6, y - r * .6], [x + r * .3, y - r * .8], [x + r, y - r * .1], [x + r * .7, y + r * .6], [x - r * .5, y + r * .7]], '#7c858e'); pen.area(g, [[x - r * .6, y - r * .6], [x + r * .3, y - r * .8], [x + r * .1, y - r * .2], [x - r * .5, y - r * .1]], '#a3acb4'); };
  const boat = (g, m, x, y, a) => { const k = m.small ? .55 : 1; g.save(); g.translate(x, y); g.rotate(a); pen.area(g, [[-30 * k, -12 * k], [30 * k, -12 * k], [18 * k, 7 * k], [-18 * k, 7 * k]], '#fff'); pen.line(g, [[-30 * k, -12 * k], [30 * k, -12 * k], [18 * k, 7 * k], [-18 * k, 7 * k], [-30 * k, -12 * k]], '#8b97a2', 1.6); pen.area(g, [[-14 * k, -12 * k], [0, -40 * k], [14 * k, -12 * k]], '#f3e3c4'); pen.line(g, [[-14 * k, -12 * k], [0, -40 * k], [14 * k, -12 * k]], '#b59a66', 1.6); g.restore(); };
  const bitsOf = [1, 0, 1, 1, 0, 1], GAP = 100;
  const comp = {
    k: '퍼지는 펄스', nick: '퍼지는 펄스',
    s: {B: 20, T: 20}, b: {B: 20, T: 20}, act: 'T', cols: '1.05fr 1.1fr 1.1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '처음 폭 T₀', u: 'ps', d: 0, min: 6, max: 40, step: 2, x0: 6, c: WID},
      B: {i: 1, at: [0, 1], n: '분산의 세기 β', u: 'ps²/km', d: 0, min: 0, max: 40, step: 5, x0: 0, c: DEEP},
      s: {at: [1, 1], n: '벌어진 시간', u: 'ps', d: 1, c: SP, f: s => M.slip(s.T, s.B), lo: () => 0, e: s => `${tint(DEEP, num(s.B))} × 20 ÷ ${tint(WID, num(s.T))}`},
      W: {at: [2, .5], n: '20 km 뒤의 폭', u: 'ps', d: 1, c: WID, f: s => M.width(s.T, s.B), lo: () => 0, e: s => `√(${num(s.T)}² + ${tint(SP, num(M.slip(s.T, s.B), 1))}²)`},
    },
    l: [['T', 's', '짧을수록 여러 색이 섞여요'], ['B', 's'], ['T', 'W'], ['s', 'W', '처음 폭에 더해져요']],
    enter(m) { m.mem.r = 0; m.mem.own = 0; },
    touch(m) { m.mem.own = 1; m.mem.r = 0; m.ui.fly = 0; },
    tick(m, e) { m.mem.r = (m.mem.r || 0) + e; },
    steps: [
      {
        k: '예상', h: '종이배에는 어떤 물결이<br>먼저 닿을까요?', p: '잔잔한 못에 돌을 던졌어요. 돌이 떨어진 자리에서 길이가 여러 가지인 물결이 한꺼번에 생겨요.',
        s: {B: 20, T: 20}, show: [], fix: 1, ui: {stone: 1}, ask: ['긴 물결이 먼저', '짧은 물결이 먼저', '모두 함께'],
        a: {h: '긴 물결이 먼저 오고<br>짧은 물결이 뒤따라요', ui: {stone: 2}, enter: m => { m.mem.r = 0; }, p: ['맞아요. 깊은 물에서는 긴 물결의 무리가 더 빨라요. 처음에는 한곳에 모여 있던 물결이 길이 순서로 늘어서요.', '반대예요. 깊은 물에서는 긴 물결의 무리가 더 빨라요. 처음에는 한곳에 모여 있던 물결이 길이 순서로 늘어서요.', '빠르기가 서로 달라요. 긴 물결의 무리가 더 빨라서 처음에 모여 있던 물결이 길이 순서로 늘어서요.']},
        go: '짧은 신호는 어떨까요?',
      },
      {
        k: '더하기', h: '여러 물결을 더할수록<br>짧은 펄스가 돼요', p: '가운데에서는 마루가 모두 만나 높아요. 바깥으로 갈수록 서로 어긋나 지워져요. 길이가 더 다양한 물결을 더하면 더 빨리 지워져 펄스가 짧아져요.',
        s: {B: 20, T: 20}, show: ['T'], lit: ['T'], fix: 1, ui: {add: 1},
      },
      {
        k: '벌어짐', h: '색마다 빠르기가 달라<br>펄스가 벌어져요', p: '광섬유에 짧은 빛을 넣었어요. 이 유리에서는 파장이 짧은 빛의 무리가 조금 더 빨라요. 함께 떠난 세 색이 20 km를 가는 동안 앞뒤로 벌어지고, 합친 펄스는 낮고 넓어져요.',
        s: {B: 20, T: 10}, show: ['T', 'B', 's'], lit: ['B', 's'], fix: 1, ui: {three: 1},
      },
      {
        k: '짧을수록', h: '짧은 펄스가<br>더 많이 퍼져요', p: '위는 8 ps, 아래는 24 ps인 펄스예요. 짧은 펄스에는 색이 더 여러 가지 섞여 있어서 20 km 뒤에는 오히려 더 넓어져요. 폭은 가운데에서 밝기가 37%로 줄어든 곳까지 잰 시간이에요.',
        s: {B: 20, T: 8}, b: {B: 20, T: 24}, lit: ['T', 's', 'W'], fix: 1, ui: {two: 1},
      },
      {
        k: '굽은 곡선', h: 'ω(k)가 굽어 있으면<br>접선의 기울기가 달라요', p: '접선의 기울기는 그 색의 무리가 가는 빠르기예요. 곧은 선에서는 세 기울기가 같아 펄스의 모양이 그대로예요. 굽은 선에서는 기울기가 서로 달라 펄스가 퍼져요. <b>β는 굽은 정도</b>예요.',
        s: {B: 20, T: 10}, b: {B: 20, T: 20}, lit: ['B', 's'], fix: 1, ui: {bend: 1},
      },
      {
        k: '신호', h: '퍼진 펄스는<br>이웃 신호를 덮어요', p: '빛이 있으면 1, 없으면 0인 신호를 100 ps마다 보냈어요. 멀리 가면 0인 자리까지 빛이 번져 1과 0을 가리기 어려워요. 그래서 먼 길에는 분산을 되돌리는 장치를 넣어요.',
        s: {B: 20, T: 20}, lit: ['s', 'W'], fix: 1, ui: {sig: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const W = M.width(s.T, s.B), r = W / s.T; return r < 1.02 ? '펄스의 폭이<br>거의 그대로예요' : `20 km 뒤에 폭이<br>${num(r, 1)}배가 돼요`; },
        p: '처음 폭과 분산의 세기를 바꿔 보세요. β는 파장이 1.55 μm인 빛이 보통 광섬유를 지날 때 약 20이에요. <b>T = √(T₀² + (βz/T₀)²)</b> 종 모양 펄스에 맞는 식이에요.',
        s: {B: 20, T: 10}, b: {B: 20, T: 20}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20 km 뒤의 폭을<br>가장 좁게 만들어 보세요', p: '너무 짧으면 많이 퍼지고, 너무 길면 처음부터 넓어요. 분산의 세기는 20 ps²/km예요. 처음 폭을 정하고 보내 보세요.',
            s: {B: 20, T: 10}, b: {B: 20, T: 10}, show: ['T'], lit: ['T'], keep: 1, fix: ['B'], ui: {tune: 1}, after: {tune: 2}, btn: '보내기', throw: m => { m.mem.r = 0; m.ui.fly = 1; return 3.4; },
            ok: ({s}) => s.T === 20, yes: '맞았어요. 20 ps예요', yp: '벌어진 시간이 처음 폭과 같아질 때 가장 좁아요. T₀ = βz/T₀이니 T₀² = 20 × 20 = 400이고, 20 km 뒤의 폭은 28 ps예요.',
            no: ({s}) => `20 km 뒤의 폭은 ${num(M.width(s.T, s.B), 0)} ps예요. ${s.T < 20 ? '짧아서 많이 퍼졌어요.' : '조금 퍼졌지만 처음부터 넓었어요.'}`,
          },
          {
            h: '이 펄스의 폭은<br>몇 ps가 될까요?', p: '처음 폭 30 ps인 종 모양 펄스예요. 광섬유를 지나는 동안 색마다 앞뒤로 40 ps 벌어졌어요.',
            s: {B: 20, T: 30}, b: {B: 20, T: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.mem.r = 0; }, ask: ['40 ps', '50 ps', '70 ps'], ok: 1,
            yes: '맞았어요. 50 ps예요', yp: '√(30² + 40²) = 50 ps예요. 두 폭은 그냥 더하지 않고 제곱해서 더해요. β가 20 ps²/km이면 60 km를 간 거예요.',
            why: ['벌어진 시간만 센 값이에요. 처음 폭도 남아 있어요.', '', '두 폭을 그대로 더한 값이에요. 종 모양은 직각삼각형처럼 제곱해서 더해요.'],
          },
          {
            h: 'ω(k)가 비스듬한 직선이면<br>펄스는 어떻게 될까요?', p: '이 직선은 원점을 지나지 않아요. 그래서 물마루의 빠르기 ω/k와 무리의 빠르기 dω/dk가 서로 달라요.',
            s: {B: 0, T: 10}, b: {B: 20, T: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {line: 1}, after: {line: 2}, then: m => { m.mem.r = 0; }, ask: ['점점 퍼진다', '폭이 그대로다', '점점 좁아진다'], ok: 1,
            yes: '맞았어요. 폭이 그대로예요', yp: '어디에서나 접선의 기울기가 같으니 모든 색의 무리가 나란히 가요. 겉모양 속에서 물마루만 앞으로 지나가요. 퍼지려면 곡선이 굽어야 해요.',
            why: ['물마루와 무리의 빠르기가 달라도 그것만으로는 퍼지지 않아요. 색마다 무리의 빠르기가 같은지 보세요.', '', '좁아지려면 뒤처진 색이 더 빨라야 해요. 직선에서는 모든 색의 기울기가 같아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m, Z = zone(m), px = small ? 13 : 16, r = m.mem.r || 0; sky(g, w, h);
      const own = '색과 펄스의 길이는 알아보기 쉽게 바꿔 그렸어요', ownS = '색과 길이는 바꿔 그렸어요', tell = () => pen.text(g, small ? ownS : own, Z.x1, Z.bot - 2, small ? 13 : 14, {al: 'right', c: C.soft});
      if (ui.stone) {
        const y = Z.top + Z.H * .56, q = Z.W * .93 / 30, x0 = Z.x0 + Z.W * .07, R = small ? 9 : 17, XB = 22;
        if (ui.stone === 1) {
          /* 던지고 물에 닿을 때까지만 */
          const u = still ? .7 : m.t % 4.2, f = clamp(u / 1.5, 0, 1), dip = u > 1.5 ? ease((u - 1.5) / .25) * (1 - ease((u - 2) / 1.6)) : 0, al = u > 1.9 ? 0 : 1;
          water(g, m, x => -dip * exp(-(((x - x0) / q / .9) ** 2)), y, Z.H * .14, h); const sx = x0 - (1 - f) * (small ? 26 : 50), sy = mix(Z.top + R * 1.4, y, f * f);
          if (al) stoneAt(g, sx, sy + (u > 1.5 ? dip * Z.H * .1 : 0), R); boat(g, m, x0 + XB * q, y, 0); pen.chip(g, '종이배', x0 + XB * q, y + (small ? 26 : 50), px, {W: w}); if (u < 1.5) pen.chip(g, '돌', max(sx, Z.x0) + R + (small ? 6 : 12), min(sy, y - (small ? 16 : 30)), px, {al: 'left', W: w});
        } else {
          const D = 6.4, go = t0 => {
            const t = .5 + t0 * 1.9, F = pond(m, t), G = small ? 1.25 : 1.3, at = d => { const i = clamp(d / 30 * F.n, 0, F.n - 1), j = floor(i); return mix(F.v[j], F.v[j + 1], i - j); };
            water(g, m, x => G * at(abs(x - x0) / q), y, Z.H * .26, h); const b = XB, yb = at(b) * G, sl = (at(b + .8) - at(b - .8)) * G * Z.H * .26 / (1.6 * q); boat(g, m, x0 + b * q, y - Z.H * .26 * yb, clamp(-Math.atan(sl) * .6, -.3, .3));
            if (t > 4) { const e = ease((t - 4) / 1.5), yy = y - Z.H * (small ? .27 : .27); g.save(); g.globalAlpha *= e; [[7, '긴 물결', LONG], [1.6, '짧은 물결', SHORTT]].forEach(([L, n, c]) => { const d = M.group(M.K(L)) * t; pen.arrow(g, x0 + (d - .9) * q, yy + (small ? 15 : 28), x0 + (d + 1.1) * q, yy + (small ? 15 : 28), c, small ? 3.2 : 5); pen.chip(g, n, x0 + d * q, yy, px, {c, W: w}); }); g.restore(); }
          };
          again(g, m, D, go); note(g, m, '표면 장력은 빼고, 높이는 크게, 1.9배 빠르게', 1);
        }
      } else if (ui.add) {
        /* 물결을 하나씩 더한다. k = k₀(1 + j·δ) */
        const N = 7, e = still ? 1 : key(m.t, [[0, 0], [.8, 0], [4.6, 1], [7.4, 1], [8.4, 0]]), on = j => ease(e * 3.2 - (abs(j) - 1) * 1.02), W = Array.from({length: N}, (_, i) => (i === 3 ? 1 : on(i - 3))), tot = W.reduce((a, b) => a + b), k = j => TAU * (1 + j * .125), X = u => Z.x0 + Z.W * (.5 + u / 7.2), a = -3.6, b = (w - Z.x0) / Z.W * 7.2 - 3.6, H = Z.H * .54 / N;
        W.forEach((v, i) => { const y = Z.top + H * (i + .5); if (v > .01) { g.save(); g.globalAlpha = v; curve(g, u => cos(k(3 - i) * u), a, b, X, V => y - V * H * .34, hue((3 - i) / 3), small ? 1.4 : 2.4, 0, 260); g.restore(); } });
        const y = Z.top + Z.H * .84, H2 = Z.H * .13; pen.line(g, [[X(0), Z.top], [X(0), y + H2]], GREY, small ? 1.2 : 1.8, [5, 5]); pen.line(g, [[X(a), y], [X(b), y]], '#d5dbe2', 1.2, [5, 4]);
        curve(g, u => W.reduce((S, v, i) => S + v * cos(k(3 - i) * u), 0) / tot, a, b, X, V => y - V * H2, WID, small ? 2.2 : 3.8, 0, small ? 260 : 420); pen.chip(g, '모두 더한 모습', Z.x0 + (small ? 2 : 8), y - H2 - (small ? 11 : 24), px, {al: 'left', c: WID, W: w}); pen.chip(g, `물결 ${W.filter(v => v > .5).length}개`, Z.x1, y - H2 - (small ? 11 : 24), px, {al: 'right', W: w});
      } else if (ui.three) {
        again(g, m, 5.4, t0 => {
          const t = t0 / 5.4, T = s.T, q = small ? .95 : 2, x = mix(Z.x0 + Z.W * (small ? .31 : .2), Z.x0 + Z.W * .66, t), Y = [.24, .4, .56].map(f => Z.top + Z.H * f), d = M.slip(T, s.B) * t, H = Z.H * .11;
          [[1, '짧은 파장'], [0, '가운데'], [-1, '긴 파장']].forEach(([j, n], i) => { const c = hue(j), X = x + j * d * q; pen.line(g, [[Z.x0, Y[i]], [w, Y[i]]], '#d5dbe2', 1.4); pen.area(g, [[X - 32 * q, Y[i]], ...Array.from({length: 41}, (_, k) => { const u = -32 + k * 1.6; return [X + u * q, Y[i] - H * exp(-u * u / 150)]; }), [X + 32 * q, Y[i]]], c); pen.text(g, n, Z.x0 + (small ? 2 : 6), Y[i] - (small ? 9 : 15), px, {al: 'left', w: 600, c}); });
          const y = Z.top + Z.H * .84, W = M.width(T, s.B, KM * t); fiber(g, m, y); pulse(g, m, x, y - 1, T, s.B, KM * t, q, Z.H * .2); pen.line(g, [[x, Y[0] - H * 1.1], [x, y]], GREY, small ? 1.2 : 1.8, [5, 5]);
          pen.chip(g, `${num(KM * t, 0)} km`, x, Z.top + (small ? 5 : 8), px, {W: w}); pen.text(g, small ? '합친 펄스' : '합친 펄스의 밝기', Z.x0 + (small ? 2 : 6), small ? Z.bot + 1 : y + 40, px, {al: 'left', w: 600, c: WID});
        }, 1); if (!small) tell(); else pen.text(g, ownS, Z.x1, Z.bot + 1, 13, {al: 'right', c: C.soft});
      } else if (ui.two) {
        again(g, m, 5.4, t0 => { const t = t0 / 5.4, q = small ? .85 : 1.9; [[8, .32], [24, .8]].forEach(([T, f]) => { flight(g, m, T, s.B, KM, Z.top + Z.H * f, Z.H * .25, q, t, {a: small ? .31 : .22, b: .61}); pen.chip(g, `처음 ${T} ps`, Z.x0 + (small ? 2 : 6), Z.top + Z.H * f - Z.H * .24, px, {al: 'left', c: WID, W: w}); }); pen.chip(g, `${num(KM * t, 0)} km`, Z.x1, Z.top + (small ? 8 : 14), px, {al: 'right', W: w}); }, 1); pen.text(g, small ? ownS : own, Z.x1, Z.bot + (small ? 2 : 6), small ? 13 : 14, {al: 'right', c: C.soft});
      } else if (ui.bend || ui.line) {
        /* 왼쪽은 ω(k) 그래프, 오른쪽은 펄스 */
        const gw = Z.W * (small ? .46 : .47), B = {x: Z.x0, y: Z.top, w: gw, h: Z.H}, ln = ui.line, b = ln ? 0 : still ? 1 : key(m.t, [[0, 0], [1.6, 0], [3.2, 1], [7, 1], [8.2, 0]]); card(g, B.x, B.y, B.w, B.h);
        const ox = B.x + (small ? 16 : 34), oy = B.y + B.h - (small ? 22 : 42), X = k => ox + (B.w - (small ? 26 : 56)) * k, Y = v => oy - (B.h - (small ? 38 : 76)) * v, f0 = .36, sl = .42, cv = .62, f = k => f0 + sl * (k - .2) + b * cv * ((k - .55) ** 2 - .1225) * .9, df = k => sl + b * cv * 1.8 * (k - .55);
        pen.arrow(g, ox, oy, X(1), oy, GREY, small ? 1.4 : 2); pen.arrow(g, ox, oy, ox, Y(1), GREY, small ? 1.4 : 2); pen.text(g, 'k', X(1) - (small ? 4 : 8), oy + (small ? 12 : 20), px, {halo: 0, c: C.soft}); pen.text(g, 'ω', ox - (small ? 8 : 16), Y(1) + (small ? 6 : 10), px, {halo: 0, c: C.soft});
        curve(g, f, ln ? .02 : .16, .96, X, Y, '#aab4bd', small ? 2.4 : 4); if (ln) curve(g, k => f(.55) / .55 * k, 0, .55, X, Y, CREST, small ? 1.4 : 2.2, [6, 5]);
        const ks = [.27, .55, .83]; ks.forEach((k, i) => { const c = hue(i - 1), L = .11; pen.line(g, [[X(k - L), Y(f(k) - df(k) * L)], [X(k + L), Y(f(k) + df(k) * L)]], c, small ? 2.6 : 4.6); pen.dot(g, X(k), Y(f(k)), small ? 3.4 : 6, c); });
        if (ln) { pen.chip(g, 'ω/k', X(.3) + (small ? 8 : 14), Y(f(.55) / .55 * .3) + (small ? 12 : 22), px, {al: 'left', c: CREST}); pen.chip(g, 'dω/dk', X(.8), Y(f(.8)) - (small ? 18 : 34), px, {c: '#8a5a8e', W: w}); } else pen.chip(g, b < .5 ? '곧은 선' : '굽은 선', B.x + B.w * .5, B.y + (small ? 15 : 28), px, {W: w});
        const rx = B.x + gw + (small ? 8 : 24), rw = Z.x1 - rx, cx = rx + rw / 2, y = Z.top + Z.H * .62;
        if (ln) {
          /* 곧은 선: 겉모양은 그대로, 물마루만 지나간다 */
          const t = still ? 0 : r, go = ln > 1, D = 6, u = go && !still ? (r % (D + 1)) : 0, sg = small ? 15 : 30, xx = go ? mix(rx + sg * 2, rx + rw - sg * 2, still ? .5 : ease(u / D)) : rx + rw * .5, E = z => exp(-(((z - xx) / sg) ** 2) / 2), am = Z.H * .24; pen.line(g, [[rx, y], [rx + rw, y]], '#d5dbe2', 1.4, [5, 4]);
          const al = go && !still ? min(1, u * 3, (D + 1 - u) * 3) : 1; g.save(); g.globalAlpha = al; curve(g, z => E(z) * cos((z - xx) / sg * 5 - (go ? t * 3 : 0)), rx, rx + rw, z => z, v => y - v * am, WID, small ? 2 : 3.4, 0, 240); for (const e of [1, -1]) curve(g, z => e * E(z), rx, rx + rw, z => z, v => y - v * am, GREY, small ? 1.2 : 1.8, [6, 5], 80); g.restore(); pen.chip(g, go ? '폭이 그대로' : '처음 펄스', cx, y + am + (small ? 16 : 34), px, {c: go ? C.green : WID, W: w});
          if (!go && !still) { const k = ks[floor(m.t / 1.2) % 3]; pen.dot(g, X(k), Y(f(k)), small ? 6 : 10, hue(k * 3.57 - 1.96)); }
        } else { const q = min(rw / 2 / 130, small ? .6 : 1.9), d = M.slip(s.T, s.B) * b; fiber(g, m, y, rx, rx + rw); pulse(g, m, cx, y - 1, s.T, s.B, 0, q, Z.H * .4, {ghost: 1}); pulse(g, m, cx, y - 1, s.T, s.B, KM * b, q, Z.H * .4); [-1, 0, 1].forEach((j, i) => { const Y2 = y + (small ? 24 : 46) + i * (small ? 11 : 20); pen.line(g, [[cx, Y2], [cx + j * d * q, Y2]], hue(j), small ? 2 : 3.4); pen.dot(g, cx + j * d * q, Y2, small ? 4 : 7, hue(j)); }); pen.chip(g, '20 km 뒤', cx, Z.top + (small ? 15 : 28), px, {W: w}); pen.text(g, small ? ownS : '색과 펄스의 길이는 바꿔 그렸어요', cx, Z.bot - 2, small ? 13 : 14, {c: C.soft}); }
      } else if (ui.sig) {
        /* 처음 신호와 z km 뒤의 신호. 밝기를 더한다 */
        again(g, m, 6, t0 => {
          const z = 80 * ease(t0 / 6), span = GAP * 5 + 190, X = t => Z.x0 + Z.W * (t + 95) / span, tot = (t, zz) => bitsOf.reduce((S, b, i) => S + (b ? M.bright(t - i * GAP, s.T, s.B, zz) : 0), 0), H = Z.H * .24;
          [[.33, 0], [.84, z]].forEach(([f, zz], i) => { const y = Z.top + Z.H * f; card(g, Z.x0, y - H - (small ? 12 : 26), Z.W, H + (small ? 19 : 42)); const P = Array.from({length: 261}, (_, k) => { const t = -95 + span * k / 260; return [X(t), y - H * .92 * tot(t, zz)]; }); pen.area(g, [[X(-95), y], ...P, [X(span - 95), y]], i ? 'rgba(160,58,148,.28)' : 'rgba(35,96,196,.25)'); pen.line(g, P, i ? WID : LONG, small ? 2 : 3.4); pen.line(g, [[X(-95), y], [X(span - 95), y]], '#9aa5b0', 1.4);
            bitsOf.forEach((b, k) => { if (k) pen.line(g, [[X(k * GAP - 50), y - H], [X(k * GAP - 50), y]], '#d5dbe2', 1.2, [4, 4]); if (!i) pen.text(g, b, X(k * GAP), y - H * 1.02 - (small ? 3 : 6) - (b ? 0 : 0), px, {halo: 0, w: 600, c: C.ink}); else { const v = tot(k * GAP, zz); pen.box(g, X(k * GAP) - Z.W / span * 42, y + (small ? 2 : 5), Z.W / span * 84, small ? 4 : 9, 2, `rgba(160,58,148,${clamp(v, .06, 1)})`); } }); });
          pen.chip(g, '보낸 신호', Z.x1, Z.top + Z.H * .33 + (small ? 13 : 28), px, {al: 'right', c: LONG, W: w}); pen.chip(g, `${num(z, 0)} km 뒤`, Z.x0, Z.top + Z.H * .33 + (small ? 13 : 28), px, {al: 'left', c: WID, W: w});
        }, 1); pen.text(g, small ? '이웃 펄스와의 간섭은 뺐어요' : '막대는 그 자리의 밝기, 이웃 펄스와의 간섭은 빼고 더했어요', Z.x1, Z.bot + (small ? 1 : 8), small ? 13 : 14, {al: 'right', c: C.soft});
      } else if (ui.free || ui.tune || ui.calc) {
        const z1 = ui.calc ? 60 : KM, W1 = M.width(s.T, s.B, z1), q = min(small ? 1.1 : 2.2, Z.W * .115 / max(W1, s.T)), q1 = ui.tune ? (small ? .7 : 1.6) : q, y = Z.top + Z.H * .62, H = Z.H * .46, held = ui.calc === 1 || (ui.tune === 1 && !ui.fly), a = ui.tune ? .25 : .31, b = .65;
        const go = t => flight(g, m, s.T, s.B, z1, y, H, q1, t, {a, b});
        if (held) { const k = still ? 0 : (m.t % 5) / 5; go(0); const xs = mix(Z.x0 + Z.W * .36, Z.x1, k); pen.arrow(g, xs - (small ? 14 : 30), y + (small ? 5 : 10), xs, y + (small ? 5 : 10), GLASS, small ? 2.4 : 4); }
        else if (ui.tune === 1 || ui.fly && ui.tune < 2) go(ease(min(r, 3) / 3)); else again(g, m, 4.6, t => go(ease(t / 4.6)), 1);
        const xa = Z.x0 + Z.W * a, xb = Z.x0 + Z.W * b, yt = Z.top + (small ? 8 : 16); pen.chip(g, '0 km', xa, yt, px, {W: w}); if (ui.calc !== 1) pen.chip(g, `${z1} km`, xb, yt, px, {W: w}); pen.line(g, [[xa + (small ? 24 : 44), yt], [xb - (ui.calc === 1 ? -20 : small ? 28 : 50), yt]], GREY, small ? 1.2 : 1.8, [5, 5]);
        if (ui.calc === 1) pen.chip(g, '앞뒤로 40 ps 벌어져요', Z.x0 + Z.W * .7, y - H * .5, px, {c: SP, W: w});
        if (small) pen.text(g, '회색은 처음 모습, ' + ownS, Z.x1, Z.bot - 1, 13, {al: 'right', c: C.soft}); else pen.text(g, `회색은 처음 모습, ${own}`, Z.x1, Z.bot - 2, 14, {al: 'right', c: C.soft});
      }
      veil(g, A.x0, h, '245,248,252');
    },
  };

  Flow.add('X41-02', {parts: [packs, comp]});
})();
