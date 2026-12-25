/* A2-08 열평형: 물에 넣은 금속, 똑같은 열로 데운 물과 철. 계산은 A2-08-model.js
   금속 2 kg(420 J/(kg·K)), 물 20 °C(4200 J/(kg·K)), 철 450 J/(kg·K). 온도 차라서 K 대신 °C 로 적는다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A2_08;
  const {min, max, abs, round, sqrt, cbrt, PI, sin, cos, exp} = Math;
  const HOT = C.orange, HOTT = C.orangeT, WET = C.blue, END = C.plum;
  const T2 = 20, CM = M.heatCap(M.MAT.metal.c, 2), TAU = 1.3;
  const won = v => num(v).replace(/\B(?=\d{3}$)/, v < 9999.5 ? '' : ','), J = v => won(v) + ' J', deg = v => trim(v) + ' °C';

  /* 온도의 색: 20 °C 파랑 → 자주 → 90 °C 주황 */
  const rgb = (T, a = 1) => {
    const k = clamp((T - 20) / 70, 0, 1), [p, q, z] = k < .5 ? [[58, 118, 205], [178, 84, 156], k * 2] : [[178, 84, 156], [226, 84, 30], k * 2 - 1];
    return `rgba(${[0, 1, 2].map(i => round(mix(p[i], q[i], z))).join()},${a})`;
  };
  const wet = (T, a) => { const k = clamp((T - 20) / 60, 0, 1); return `rgba(${round(mix(176, 246, k))},${round(mix(212, 206, k))},${round(mix(240, 190, k))},${a})`; };
  const room = (g, w, h, small) => {
    const f = h - (small ? 20 : 30);
    pen.fade(g, 0, 0, w, h, '#fde4d6', '#fff7f1');
    g.fillStyle = '#e9cdbb';
    g.fillRect(0, f, w, h);
    g.fillStyle = '#d9b7a1';
    g.fillRect(0, f, w, 3);
    return f;
  };
  /* 금속 덩어리: 제자리에서 떠는 원자들. 온도가 높을수록 크게 떤다 */
  const lump = (g, x, y, w, h, T, t, small, tone = '#a9b3bc') => {
    g.save();
    g.shadowColor = 'rgba(60,40,30,.28)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
    pen.box(g, x - w / 2, y, w, h, 4, tone);
    g.restore();
    pen.box(g, x - w / 2, y, w, h, 4, rgb(T, .2));
    const d = small ? 11 : 19, r = small ? 3 : 5, nx = max(2, round(w / d)), ny = max(2, round(h / d)), a = (small ? .5 : .8) + (small ? 1.2 : 2.6) * clamp((T - 20) / 60, 0, 1.3);
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) {
      const z = i * 2.4 + k * 4.1;
      pen.ball(g, x - w / 2 + w * (i + .5) / nx + a * sin(t * 21 + z), y + h * (k + .5) / ny + a * cos(t * 18 + z * 1.7), r, rgb(T));
    }
  };
  /* 온도 눈금이 있는 흰 판. b 는 그래프 자리, top 은 끝 눈금 */
  const board = (g, b, m, top, marks, name) => {
    const {small} = m, px = small ? 12 : 14, Y = v => b.y + b.h * (1 - v / top);
    pen.box(g, b.x - (small ? 27 : 44), b.y - (small ? 21 : 36), b.w + (small ? 34 : 60), b.h + (small ? 41 : 78), 12, 'rgba(255,255,255,.88)');
    marks.forEach(v => { pen.line(g, [[b.x, Y(v)], [b.x + b.w, Y(v)]], '#e6ebef', 1.4); pen.text(g, v, b.x - (small ? 7 : 12), Y(v), px, {halo: 0, c: C.soft, al: 'right'}); });
    pen.line(g, [[b.x, b.y - 3], [b.x, Y(0)], [b.x + b.w, Y(0)]], '#8b97a2', 2);
    pen.text(g, name, b.x - (small ? 22 : 34), b.y - (small ? 12 : 20), px, {halo: 0, c: C.soft, al: 'left'});
    return Y;
  };

  /* ── 1. 물에 넣은 금속 ── */
  const CW = s => M.heatCap(M.MAT.water.c, s.m), gap = s => s.T - T2, Tf = s => M.equilibrium(420, 2, s.T, 4200, s.m, T2), up = s => Tf(s) - T2, down = s => s.T - Tf(s);
  const both = m => (m.ui.mix ? {C1: 4200, C2: 12600, T1: 80} : {C1: CM, C2: CW(m.s), T1: m.s.T});
  const now = m => { const {C1, C2, T1} = both(m), T = (C1 * T1 + C2 * T2) / (C1 + C2), f = m.ui.wait ? 1 : exp(-(m.mem.c || 0) / TAU); return {T1, C1, C2, T, a: T + (T1 - T) * f, b: T + (T2 - T) * f, f}; };
  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 8 : 6), B = w - (small ? 8 : 26) - X, wl = small ? 7 : 13, cw = small ? 112 : min(214, B * .3), yb = h - (small ? 20 : 30) - wl;
    const kV = min((yb - A.y0 - (small ? 58 : 118)) / 1.256, small ? 104 : 235), bw = cw * .74, bh = .256 * kV / .74, x = X + wl + cw / 2 + (small ? 0 : B * .015);
    const px = x + cw / 2 + wl + (small ? 95 : 138), py = A.y0 + (small ? 22 : 44);
    return {x, cw, wl, yb, kV, bw, bh, top: yb - (.256 + m.s.m) * kV, by: m.ui.wait ? A.y0 + (small ? 6 : 34) : yb - bh, plot: {x: px, y: py, w: w - (small ? 16 : 46) - px, h: yb - py - (small ? 8 : 24)}};
  };
  const put = {
    k: '물에 넣기', nick: '물에 넣은 금속',
    s: {m: 1, T: 80}, b: {m: .2, T: 80}, act: 'm', cols: '1fr 1fr 1.06fr 1.12fr',
    n: {
      m: {i: 1, at: [0, 0], n: '물의 양', u: 'kg', d: 1, min: .1, max: 1, step: .1, c: WET},
      T: {i: 1, at: [0, 1], n: '금속의 처음 온도', u: '°C', min: 40, max: 100, step: 5, x0: 20, c: HOT, t: HOTT, tag: () => ''},
      C: {at: [1, 0], n: '물의 열용량', u: 'J/°C', c: WET, f: CW, e: s => `4200 × ${tint(WET, num(s.m, 1) + ' kg')}`},
      d: {at: [1, 1], n: '처음 온도 차', u: '°C', c: HOT, t: HOTT, f: gap, e: s => `${tint(HOTT, num(s.T))} − 20`},
      up: {at: [2, 0], n: '물이 올라간 온도', u: '°C', d: 1, c: WET, f: up, e: s => `${tint(HOTT, num(gap(s)))} × 840 ÷ (840 + ${tint(WET, num(CW(s)))})`},
      down: {at: [2, 1], n: '금속이 내려간 온도', u: '°C', d: 1, c: HOT, t: HOTT, f: down, e: s => `${tint(HOTT, num(gap(s)))} × ${tint(WET, num(CW(s)))} ÷ (840 + ${tint(WET, num(CW(s)))})`},
      F: {at: [3, .5], n: '만나는 온도', u: '°C', d: 1, c: END, f: Tf, lo: () => 0, hi: () => 105, e: s => `20 + ${tint(WET, num(up(s), 1))}`, tag: (s, b) => { const k = Tf(s) - Tf(b); return s.m === b.m && s.T === b.T ? '' : abs(k) < .05 ? '그대로' : `${trim(abs(k))}° ${k > 0 ? '높음' : '낮음'}`; }},
    },
    l: [['m', 'C', '1 kg에 4200 J씩'], ['T', 'd', '물은 20 °C'], ['C', 'up'], ['C', 'down'], ['d', 'up'], ['d', 'down'], ['up', 'F', '올라가다가'], ['down', 'F', '내려가다가']],
    claim({s}) {
      const k = CW(s) / CM;
      if (abs(k - 1) < .01) return `열용량이 똑같으면<br>딱 가운데인 ${deg(Tf(s))}예요`;
      return k > 1 ? `물의 열용량이 금속의 ${times(k)}라서<br>물 쪽에 가까운 ${deg(Tf(s))}예요` : `물의 열용량이 금속의 ${times(k)}이라<br>금속 쪽에 가까운 ${deg(Tf(s))}예요`;
    },
    enter(m, st) {
      const q = m.mem;
      q.c = still && !(st.ui && st.ui.wait) ? 99 : 0;
      q.t = q.t || 0;
      q.old = null;
      q.p = q.p || Array.from({length: 64}, (_, i) => ({x: i * .7549 % 1, y: i * .5698 % 1, a: i * 2.399}));
    },
    steps: [
      {
        k: '예상', h: '80 °C 금속을 20 °C 물에 넣으면<br>몇 도에서 멈출까요?', p: '금속은 2 kg, 물은 1 kg이에요. 통 밖으로는 열이 새지 않아요. 먼저 골라 보세요.',
        s: {m: 1, T: 80}, b: {m: 1}, show: [], ui: {wait: 1, graph: 1}, ask: ['50 °C보다 높다', '딱 가운데인 50 °C', '50 °C보다 낮다'], ok: 2,
        a: {
          h: '30 °C에서 멈췄어요.<br>가운데보다 훨씬 낮아요', show: ['F'], ui: {graph: 1}, enter: m => { m.mem.c = still ? 99 : 0; },
          p: ['금속이 더 무거우니 높을 것 같지요. 그런데 물은 10 °C만 오르고 금속이 50 °C나 내려갔어요.', '두 온도의 가운데일 것 같지요. 그런데 물은 10 °C만 오르고 금속이 50 °C나 내려갔어요.', '맞아요. 물은 10 °C만 오르고 금속이 50 °C나 내려갔어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '열', h: '빠르게 떠는 금속 원자가<br>물 분자를 두드려요', p: '온도는 알갱이들이 얼마나 세차게 움직이는지 나타내요. 온도가 달라서 넘어가는 에너지가 <b>열</b>이에요. 빠르기 차이는 실제보다 크게 그렸어요.',
        s: {m: 1, T: 80}, b: {m: 1}, show: ['d'], lit: ['T', 'd'], act: 'T', ui: {graph: 1, slow: 1},
      },
      {
        k: '멈춤', h: '온도가 같아지면<br>더 넘어가지 않아요', p: '온도 차가 줄수록 열이 천천히 넘어가다가 30 °C에서 만나요. 이것이 <b>열평형</b>이에요. 알갱이들은 멈추지 않고 계속 움직여요.',
        s: {m: 1, T: 80}, b: {m: 1}, show: ['d', 'F'], lit: ['d', 'F'], ui: {graph: 1, meet: 1},
      },
      {
        k: '열용량', h: '물 1 kg은<br>금속보다 5배 데우기 어려워요', p: '1 °C 올리는 데 금속 2 kg은 840 J, 물 1 kg은 4200 J이 들어요. 이것이 <b>열용량</b>이에요. 오른쪽 기둥은 열용량만큼 넓게 그렸어요.',
        s: {m: 1, T: 80}, b: {m: 1}, show: ['C', 'd'], lit: ['m', 'C'], ui: {wait: 1, col: 1, wide: 1},
      },
      {
        k: '같은 열', h: '금속이 잃은 열을<br>물이 고스란히 얻어요', p: '기둥의 <b>넓이가 열</b>이에요. 넓이가 같으니, 5배 넓은 물기둥은 높이가 5분의 1만 변해요. 금속이 50 °C 내려갈 때 물은 10 °C 올라요.',
        s: {m: 1, T: 80}, b: {m: 1}, show: ['C', 'd', 'up', 'down'], lit: ['C', 'd', 'up', 'down'], ui: {col: 1, area: 1},
      },
      {
        k: '합치기', h: m => `20 + ${trim(up(m.s))} = ${num(m.s.T)} − ${trim(down(m.s))},<br>그래서 ${deg(Tf(m.s))}에서 만나요`, p: '나중 온도는 두 온도의 가운데가 아니라, 열용량이 큰 쪽에 더 가까워요.',
        s: {m: 1, T: 80}, b: {m: 1}, ui: {col: 1, area: 1, meet: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => put.claim(m), p: '물의 양과 금속의 온도를 바꿔 보세요. 회색은 물이 0.2 kg일 때예요. <b>c₁m₁(T₁ − T) = c₂m₂(T − T₂)</b>', ui: {col: 1, area: 1, meet: 1}},
      {
        k: '문제', tasks: [
          {
            h: '80 °C 금속을 넣어<br>물을 40 °C로 만들어 보세요', p: '물의 양을 맞추고 금속을 넣어 보세요. 금속의 열용량은 840 J/°C, 물은 1 kg에 4200 J/°C예요.',
            s: {m: 1, T: 80}, b: {m: 1}, show: [], fix: ['T'], ui: {wait: 1, graph: 1, goal: 40}, btn: '금속 넣기', throw: m => { m.mem.c = 0; return 5.4; }, ok: m => abs(Tf(m.s) - 40) < .3, after: {graph: 0, goal: 0, col: 1, area: 1, meet: 1},
            yes: '맞았어요. 물이 0.4 kg일 때예요', yp: '물은 20 °C 올라가고 금속은 40 °C 내려가야 해요. 물의 열용량이 금속의 2배인 1680 J/°C면 돼요.',
            no: ({s}) => (Tf(s) < 40 ? `${deg(Tf(s))}에서 멈췄어요. 물이 많아서 덜 데워졌어요.` : `${deg(Tf(s))}까지 올랐어요. 물의 열용량을 조금 더 키워 보세요.`),
          },
          {
            h: '80 °C 금속 2 kg을 20 °C 물 0.2 kg에 넣으면<br>몇 °C가 될까요?', p: '1 kg을 1 °C 올리는 데 금속은 420 J, 물은 4200 J이 들어요. 밖으로 새는 열은 없어요.',
            s: {m: .2, T: 80}, show: [], fix: 1, ui: {wait: 1, col: 1}, after: {wait: 0, wide: 1, area: 1, meet: 1}, ask: ['약 25 °C', '50 °C', '약 75 °C'], ok: 1,
            yes: '맞았어요. 열용량이 똑같아서<br>딱 가운데인 50 °C예요', yp: '420 × 2 = 840, 4200 × 0.2 = 840이에요. 금속이 30 °C 내려가는 동안 물이 30 °C 올라요. 오간 열은 840 × 30 = 25,200 J이에요.',
            why: ['1 kg에 드는 열만 견주면 나오는 값이에요. 물이 0.2 kg뿐인 것도 세어 보세요.', '', '무게만 견주면 나오는 값이에요. 물은 1 kg에 드는 열이 금속의 10배예요.'],
          },
          {
            h: '80 °C 물 1 kg과 20 °C 물 3 kg이 만나면<br>몇 °C가 될까요?', p: '얇은 벽을 사이에 두고 열만 오가요.',
            s: {m: 1, T: 80}, show: [], keep: 1, lit: [], fix: 1, ui: {wait: 1, mix: 1, col: 1}, after: {wait: 0, area: 1, meet: 1}, ask: ['35 °C', '50 °C', '65 °C'], ok: 0,
            yes: '맞았어요. 35 °C예요', yp: '찬물의 열용량이 3배라서 온도는 3분의 1만 변해요. 뜨거운 물이 45 °C 내려가는 동안 찬물은 15 °C 올라요.',
            why: ['', '두 온도의 가운데예요. 물의 양이 같을 때만 맞아요.', '뜨거운 물에 더 가까운 값이에요. 양이 많은 쪽이 덜 변해요.'],
          },
          {
            h: '열평형이 된 두 물체에서<br>반드시 같은 것은 무엇일까요?', p: '금속 2 kg과 물 1 kg이 30 °C에서 만났어요.',
            s: {m: 1, T: 80}, fix: 1, ui: {col: 1, end: 1}, after: {wide: 1, meet: 1}, ask: ['온도', '열용량', '지금까지 변한 온도'], ok: 0,
            yes: '맞았어요. 온도예요', yp: '열용량은 840과 4200 J/°C로 다르고, 변한 온도도 50 °C와 10 °C로 달라요. 같아진 것은 온도뿐이에요.',
            why: ['', '금속은 840, 물은 4200 J/°C예요. 만나도 바뀌지 않아요.', '금속은 50 °C 내려가고 물은 10 °C 올라갔어요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {ui, s} = m;
      q.t = (q.t || 0) + e;
      const key = s.m + '/' + s.T;
      /* 막대를 움직이는 동안에는 끝난 모습을, 손을 떼면 처음부터 다시 */
      if (q.old != null && q.old !== key && !m.tw && !ui.wait) { q.c = 99; q.wake = still ? 0 : .9; }
      q.old = key;
      if (q.wake > 0 && (q.wake -= e) <= 0) q.c = 0;
      if (ui.wait) q.c = 0;
      else if (ui.end) q.c = 99;
      else if (!(q.wake > 0)) q.c = (q.c || 0) + e * (ui.slow ? .55 : 1);
      if (q.c > 10 && q.c < 60 && !m.task && !still) q.c = 0;
      if (!m.w || !q.p) return;
      const G = geo(m), n = now(m), v = (m.small ? 15 : 30) * (.45 + 2 * clamp((n.b - 20) / 60, 0, 1)), W = G.cw, H = G.yb - G.top, bx = (1 - G.bw / W) / 2, by = ui.wait ? 9 : 1 - G.bh / H;
      if (!ui.mix) q.p.forEach(p => {
        p.x += cos(p.a) * v * e / W;
        p.y += sin(p.a) * v * e / H;
        if (p.x < .03 || p.x > .97) { p.a = PI - p.a; p.x = clamp(p.x, .03, .97); }
        if (p.y < .04 || p.y > .97) { p.a = -p.a; p.y = clamp(p.y, .04, .97); }
        /* 금속에 부딪히면 튀어나온다 */
        if (p.y > by && p.x > bx && p.x < 1 - bx) { if (p.y - by < .12) { p.y = max(.02, by - .01); p.a = -abs(p.a % PI); } else { p.x = p.x < .5 ? bx - .01 : 1 - bx + .01; p.a = p.x < .5 ? PI : 0; } }
      });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {x, cw, wl, yb, bw, bh, top, by, plot} = G, q = m.mem, fs = m.fs, t = q.t || 0, n = now(m);
      room(g, w, h, small);
      const lip = yb - 1.256 * G.kV - (small ? 8 : 16);
      if (ui.mix) {
        /* 얇은 벽으로 나눈 통: 폭 1 : 3 */
        const x0 = x - cw / 2, y0 = yb - 1.05 * G.kV, a = x0 + cw / 4;
        pen.box(g, x0 - wl, y0 - (small ? 10 : 18), cw + wl * 2, yb + wl - y0 + (small ? 10 : 18), 8, '#f7f4ee');
        pen.box(g, x0, y0 - (small ? 10 : 18), cw, yb - y0 + (small ? 10 : 18), 3, '#fffdfa');
        for (const [X, W, T] of [[x0, cw / 4, n.a], [a, cw * 3 / 4, n.b]]) {
          pen.box(g, X, y0, W, yb - y0, 2, wet(T, .95));
          const k = round(W / (small ? 9 : 14));
          for (let i = 0; i < k * 3; i++) pen.ball(g, X + 6 + (W - 12) * ((i * .618 + .05 * sin(t * (1.4 + T / 30) + i)) % 1), y0 + 8 + (yb - y0 - 16) * ((i * .37 + .04 * cos(t * (1.2 + T / 30) + i * 2)) % 1), small ? 2.6 : 4.2, rgb(T));
        }
        pen.line(g, [[a, y0 - (small ? 10 : 18)], [a, yb]], '#8b98a3', small ? 2.5 : 4);
        if (n.a - n.b > 1) for (let i = 0; i < 3; i++) { const y = y0 + (yb - y0) * (.25 + i * .25), L = (small ? 8 : 12) + (small ? 12 : 26) * n.f; pen.arrow(g, a - L * .3, y, a + L, y, HOT, small ? 3 : 5); }
        pen.chip(g, `1 kg ${num(n.a)} °C`, a - (small ? 4 : 10), y0 - (small ? 26 : 40), fs, {c: HOTT, al: 'center', W: w});
        pen.chip(g, `3 kg ${num(n.b)} °C`, x0 + cw + wl - 4, y0 + (yb - y0) / 2, fs, {c: WET, al: 'right'});
      } else {
        /* 열이 새지 않는 통 */
        g.save();
        g.shadowColor = 'rgba(120,80,50,.25)';
        g.shadowBlur = 10;
        g.shadowOffsetY = 3;
        pen.box(g, x - cw / 2 - wl, lip, cw + wl * 2, yb + wl - lip, small ? 7 : 12, '#f7f4ee');
        g.restore();
        pen.box(g, x - cw / 2, lip, cw, yb - lip, small ? 3 : 5, '#fffdfa');
        const lv = ui.wait ? yb - s.m * G.kV : top;
        pen.fade(g, x - cw / 2, lv, cw, yb - lv, wet(n.b, .85), wet(n.b, 1));
        g.fillStyle = rgb(n.b, .35);
        g.fillRect(x - cw / 2, lv, cw, small ? 1.5 : 2.5);
        const N = round((small ? 7 : 9) + s.m * (small ? 28 : 50)), r = small ? 2.6 : 4.2;
        (q.p || []).slice(0, N).forEach(p => {
          const a = x - cw / 2 + p.x * cw, b = lv + p.y * (yb - lv);
          if (b > lv + r && b < yb - r) pen.ball(g, a, b, r, rgb(n.b));
        });
        if (ui.wait) pen.line(g, [[x, 0], [x, by]], '#7c8893', 2);
        lump(g, x, by, bw, bh, n.a, t, small);
        /* 넘어가는 열 */
        if (!ui.wait) {
          const k = round(clamp((n.a - n.b) / 60, 0, 1.3) * (small ? 9 : 16));
          for (let i = 0; i < k; i++) {
            const z = (t * .8 + i * .618) % 1, u = (i * .7549 + .1) % 1, d = z * (small ? 13 : 26), side = i % 4;
            const [a, b] = side === 0 ? [x - bw / 2 - d * .8, by + bh * u] : side === 1 ? [x + bw / 2 + d * .8, by + bh * u] : [x - bw / 2 + bw * u, by - d];
            if (b > lv - 4) pen.dot(g, a, b, (small ? 3 : 5) * (1 - z * .4), `rgba(236,120,20,${1 - z})`);
          }
        }
        pen.chip(g, `${num(n.a)} °C`, x, by + bh / 2, fs + (small ? 0 : 1), {c: HOTT, bg: 'rgba(255,255,255,.94)'});
        const cx = x + cw / 2 + wl + (small ? 4 : 8), cy = max(lv + (small ? 11 : 14), lip + 14);
        pen.chip(g, `물 ${num(n.b)} °C`, cx, cy, fs + (small ? 0 : 1), {al: 'left', c: WET});
        if (!small && ui.wait) pen.text(g, '금속 2 kg', x + bw / 2 + 10, by + bh / 2, 15, {al: 'left', c: HOTT, w: 600});
      }
      /* 시간에 따른 온도 */
      if (ui.graph) {
        const Y = board(g, plot, m, 100, [20, 40, 60, 80], small ? '°C' : '온도 (°C)'), X = z => plot.x + plot.w * z / 7, z = ui.wait ? 0 : min(7, q.c || 0), line = (T0, c, a, W) => pen.line(g, Array.from({length: 41}, (_, i) => { const k = a * i / 40; return [X(k), Y(n.T + (T0 - n.T) * exp(-k / TAU))]; }), c, W);
        pen.text(g, '시간', plot.x + plot.w, Y(0) + (small ? 11 : 18), small ? 12 : 14, {halo: 0, c: C.soft, al: 'right'});
        if (ui.goal) { pen.line(g, [[X(0), Y(ui.goal)], [X(7), Y(ui.goal)]], END, 2.4, [8, 6]); pen.chip(g, `목표 ${ui.goal} °C`, X(7), Y(ui.goal) - (small ? 14 : 20), fs, {al: 'right', c: END, W: w}); }
        if (ui.meet) pen.line(g, [[X(0), Y(n.T)], [X(7), Y(n.T)]], END, 2, [6, 5]);
        if (z > .02) { line(n.T1, HOT, z, small ? 3 : 5); line(T2, WET, z, small ? 3 : 5); }
        const a = n.T + (n.T1 - n.T) * exp(-z / TAU), b = n.T + (T2 - n.T) * exp(-z / TAU), r = small ? 4.5 : 7;
        pen.dot(g, X(z), Y(a), r, HOT);
        pen.dot(g, X(z), Y(b), r, WET);
        if (!z) { pen.text(g, '금속', X(0) + 12, Y(n.T1), fs, {al: 'left', c: HOTT, w: 600}); pen.text(g, '물', X(0) + 12, Y(T2), fs, {al: 'left', c: WET, w: 600}); if (!ui.goal) pen.text(g, '?', X(5), Y(50), small ? 30 : 52, {c: '#c3a99b', w: 600}); }
        if (z > 4.6) pen.chip(g, deg(n.T), X(z > 6 ? 6.2 : z), Y(n.T) - (small ? 16 : 24), fs + 1, {c: END, W: w});
      }
      /* 폭이 열용량, 높이가 온도인 기둥 */
      if (ui.col) {
        const b = plot, Y = board(g, b, m, 100, [20, 40, 60, 80], small ? '°C' : '온도 (°C)'), pad = small ? 5 : 12, sp = small ? 6 : 12, k = (b.w - pad - sp) / (ui.mix ? 16800 : CM + 4200), a0 = b.x + pad, a1 = n.C1 * k, b0 = a0 + a1 + sp, b1 = n.C2 * k, z = Y(0);
        for (const [X, W, T] of [[a0, a1, n.a], [b0, b1, n.b]]) pen.box(g, X, Y(T), W, z - Y(T), 2, rgb(T, .42));
        if (ui.area) {
          pen.box(g, a0, Y(n.T1), a1, Y(n.a) - Y(n.T1), 2, 'rgba(217,100,12,.16)');
          pen.line(g, [[a0, Y(n.a)], [a0, Y(n.T1)], [a0 + a1, Y(n.T1)], [a0 + a1, Y(n.a)]], HOT, 1.8, [5, 4]);
          pen.box(g, b0, Y(n.b), b1, Y(T2) - Y(n.b), 2, 'rgba(217,100,12,.75)');
        }
        pen.line(g, [[a0, Y(n.a)], [a0 + a1, Y(n.a)]], rgb(n.a), small ? 3 : 4.5);
        pen.line(g, [[b0, Y(n.b)], [b0 + b1, Y(n.b)]], rgb(n.b), small ? 3 : 4.5);
        const mark = small ? 12 : 14.5, names = ui.mix ? ['1 kg', '물 3 kg'] : ['금속', '물'];
        pen.text(g, names[0], a0 + a1 / 2, z + (small ? 11 : 17), mark, {halo: 0, c: HOTT, w: 600});
        pen.text(g, names[1], b0 + max(b1 / 2, 9), z + (small ? 11 : 17), mark, {halo: 0, c: WET, w: 600});
        if (ui.wide) {
          const y = Y(n.b) - (small ? 13 : 20), y1 = Y(n.a) - (small ? 12 : 18);
          pen.span(g, a0, y1, a0 + a1, y1, HOTT, 2.4, 5);
          pen.span(g, b0, y, b0 + b1, y, WET, 2.4, 5);
          pen.text(g, `${num(n.C1)}`, a0 + (small ? -1 : 0), y1 - (small ? 11 : 16), fs, {al: 'left', c: HOTT, w: 600});
          pen.text(g, `${num(n.C2)}${small ? '' : ' J/°C'}`, b0 + b1 / 2, y - (small ? 11 : 16), fs, {c: WET, w: 600, al: b1 < 90 ? 'left' : 'center'});
        }
        if (ui.area && !ui.wide) {
          const Q = n.C1 * (n.T1 - n.a);
          pen.chip(g, `${small ? '' : '잃은 열 '}${J(Q)}`, a0 + a1 + (small ? 4 : 8), Y(n.T1) + (small ? 11 : 15), fs, {al: 'left', c: HOTT, W: w});
          pen.chip(g, `${small ? '' : '얻은 열 '}${J(Q)}`, b0 + max(0, b1 / 2 - (small ? 30 : 70)), Y(n.b) - (small ? 15 : 22), fs, {al: 'left', c: HOTT, W: w});
        }
        if (ui.meet && n.f < .03) {
          pen.line(g, [[b.x, Y(n.T)], [b.x + b.w, Y(n.T)]], END, 2, [6, 5]);
          pen.chip(g, deg(n.T), b.x + b.w + (small ? 4 : 8), Y(n.T) + (small ? 15 : 22), fs + 1, {al: 'right', c: END, W: w});
        }
      }
    },
  };

  /* ── 2. 똑같은 열로 데우기 ── */
  const MAT = [M.MAT.water, M.MAT.iron], NAME = ['물', '철'], TONE = [WET, '#5b6771'];
  const cap = s => M.heatCap(MAT[s.k].c, s.m), rise = s => s.Q / cap(s);
  const geo2 = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 6), B = w - (small ? 8 : 26) - X, f = h - (small ? 20 : 30), px = X + B * (small ? .6 : .57), py = A.y0 + (small ? 22 : 44);
    return {f, z: small ? 4.6 : min(10.5, B / 78), cx: [X + B * (small ? .135 : .13), X + B * (small ? .4 : .385)], yp: f - (small ? 17 : 28), plot: {x: px, y: py, w: w - (small ? 16 : 46) - px, h: f - py - (small ? 16 : 34)}};
  };
  const heatUp = {
    k: '데우기', nick: '똑같은 열로 데우기',
    s: {Q: 8400, k: 1, m: 1}, b: {Q: 8400, k: 0, m: 1}, act: 'k', cols: '1fr .95fr 1.05fr 1.1fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '준 열', u: 'J', min: 0, max: 16800, step: 840, c: HOT, t: HOTT, fmt: won},
      k: {i: 1, at: [0, 1], n: '데울 것', opts: NAME, c: C.ink},
      m: {i: 1, at: [1, 1], n: '양', u: 'kg', d: 1, min: .5, max: 2, step: .5, x0: 0, c: C.ink},
      C: {at: [2, 1], n: '열용량', u: 'J/°C', c: WET, f: cap, e: s => `${NAME[s.k]} ${MAT[s.k].c} × ${num(s.m, 1)} kg`},
      T: {at: [3, .5], n: '올라간 온도', u: '°C', d: 1, c: END, f: rise, e: s => `${tint(HOTT, J(s.Q))} ÷ ${tint(WET, num(cap(s)))}`},
    },
    l: [['Q', 'T', '받은 만큼 올라가요'], ['k', 'C'], ['m', 'C'], ['C', 'T']],
    claim({s, b}) {
      if (!s.Q) return '열을 주지 않으면<br>온도도 그대로예요';
      const k = rise(s) / (s.Q / 4200), kg = trim(s.m);
      if (abs(k - 1) < .01) return `물 1 kg은<br>${deg(rise(s))} 올라요`;
      return `${NAME[s.k]} ${kg} kg은 물 1 kg의<br>${trim(k)}배인 ${deg(rise(s))} 올라요`;
    },
    enter(m, st) { m.mem.q = st.ui && st.ui.cold ? 0 : st.again ? 0 : m.mem.q ?? 0; m.mem.t = m.mem.t || 0; },
    steps: [
      {
        k: '예상', h: '똑같은 열을 주면<br>어느 쪽이 더 뜨거워질까요?', p: '물 1 kg과 철 1 kg에 똑같이 8400 J을 줘요. 먼저 골라 보세요.',
        s: {Q: 8400, k: 1, m: 1}, show: [], ui: {cold: 1}, ask: ['물 1 kg', '철 1 kg', '똑같다'], ok: 1,
        a: {
          h: '철이 훨씬<br>뜨거워졌어요', show: ['T'], ui: {deg: 1}, enter: m => { m.mem.q = 0; },
          p: ['물이 잘 데워질 것 같지요. 그런데 물은 2 °C, 철은 18.7 °C 올랐어요.', '맞아요. 물은 2 °C 오르는 동안 철은 18.7 °C 올랐어요.', '무게도 열도 같으니 같을 것 같지요. 그런데 물은 2 °C, 철은 18.7 °C 올랐어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '비열', h: '1 kg을 1 °C 올리는 데<br>물은 4200 J, 철은 450 J', p: '물질마다 드는 열이 달라요. 이것이 <b>비열</b>이에요. 물은 유난히 커서 잘 데워지지도, 잘 식지도 않아요.',
        s: {Q: 8400, k: 1, m: 1}, show: ['C'], lit: ['k', 'C'], ui: {deg: 1, col: 1, wide: 1},
      },
      {
        k: '양', h: '양이 2배면<br>드는 열도 2배예요', p: '물 2 kg을 1 °C 올리려면 8400 J이 들어요. 비열에 질량을 곱한 것이 <b>열용량</b>이에요. 비열은 물질마다, 열용량은 물체마다 정해져요.',
        s: {Q: 8400, k: 0, m: 2}, act: 'm', show: ['C'], lit: ['m', 'C'], ui: {deg: 1, col: 1, wide: 1},
      },
      {
        k: '합치기', h: m => `${J(m.s.Q)} ÷ ${num(cap(m.s))} J/°C,<br>그래서 ${deg(rise(m.s))} 올라요`, p: '두 기둥의 넓이는 똑같이 8400 J이에요. 좁은 기둥은 높이 올라가고, 넓은 기둥은 조금만 올라가요.',
        s: {Q: 8400, k: 1, m: 1}, ui: {deg: 1, col: 1, area: 1}, again: 1,
      },
      {k: '바꿔 보기', free: 1, h: m => heatUp.claim(m), p: '왼쪽은 언제나 물 1 kg이에요. 오른쪽에 데울 것과 양을 바꿔 보세요. <b>Q = cmΔT</b>', s: {Q: 8400, k: 1, m: .5}, ui: {deg: 1, col: 1, area: 1}},
      {
        k: '문제', tasks: [
          {
            h: '16,800 J을 주고도<br>딱 2 °C만 올려 보세요', p: '무엇을 얼마나 데워야 할까요? 데울 것과 양을 정하고 확인을 눌러 보세요.',
            s: {Q: 16800, k: 1, m: 1}, show: [], fix: ['Q'], ui: {cold: 1}, btn: '데우기', throw: m => { m.ui.cold = 0; m.mem.q = 0; return 2.6; }, ok: m => abs(rise(m.s) - 2) < .05, after: {deg: 1, col: 1, wide: 1},
            yes: '맞았어요. 물 2 kg이에요', yp: '16,800 ÷ 2 = 8400이라 열용량이 8400 J/°C여야 해요. 물 2 kg이 4200 × 2 = 8400이에요.',
            no: ({s}) => `${deg(rise(s))} 올랐어요. 2 °C만 오르려면 1 °C에 8400 J이 드는 것이어야 해요.`,
          },
          {
            h: '물 1 kg과 물 2 kg에서<br>똑같은 것은 무엇일까요?', p: '두 물에 똑같이 8400 J을 줬어요.',
            s: {Q: 8400, k: 0, m: 2}, show: [], fix: 1, ui: {}, after: {deg: 1, col: 1, wide: 1}, ask: ['비열', '열용량', '올라간 온도'], ok: 0,
            yes: '맞았어요. 비열이에요', yp: '비열은 물질 1 kg에 드는 열이라 양과 상관없어요. 열용량은 2배가 되고, 그래서 온도는 절반만 올라요.',
            why: ['', '열용량은 비열에 질량을 곱한 값이에요. 2 kg이면 2배가 돼요.', '받은 열은 같지만 2 kg은 1 °C 올리는 데 열이 2배로 들어요.'],
          },
          {
            h: '바닷가는 왜 내륙보다<br>낮과 밤의 기온 차가 작을까요?', p: '햇빛을 받는 양은 비슷해요. 바닷물과 땅을 견주어 보세요.',
            s: {Q: 8400, k: 1, m: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {sea: 1}, after: {sea: 2}, ask: ['물의 비열이 커서', '물의 비열이 작아서', '바다가 더 뜨거워서'], ok: 0,
            yes: '맞았어요. 물은 비열이 커요', yp: '똑같은 열을 받아도 바닷물은 조금만 데워지고, 밤에 열을 잃어도 조금만 식어요.',
            why: ['', '비열이 작으면 조금만 열을 받아도 온도가 많이 변해요.', '낮에는 땅이 더 뜨거워져요. 얼마나 쉽게 데워지는지 견주어 보세요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, Q = m.ui.cold ? 0 : m.s.Q, d = Q - (q.q ?? 0), v = (m.task || abs(d) > 4000 ? 7600 : 5200) * e;
      q.t = (q.t || 0) + e;
      q.fire = d > 1 ? .4 : max(0, (q.fire || 0) - e);
      q.q = abs(d) <= v || still ? Q : (q.q ?? 0) + Math.sign(d) * v;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo2(m), {f, z, cx, yp} = G, q = m.mem, fs = m.fs, t = q.t || 0, Q = q.q ?? 0;
      room(g, w, h, small);
      const two = [{k: 0, m: 1}, {k: s.k, m: s.m}].map(o => ({...o, C: cap(o), T: 20 + Q / cap(o)}));
      two.forEach((o, i) => {
        const X = cx[i], hw = z * 7.4, on = q.fire > 0;
        /* 전열기 */
        pen.box(g, X - hw, yp, hw * 2, f - yp - (small ? 3 : 5), small ? 4 : 7, '#55626e');
        pen.box(g, X - hw * .86, yp - (small ? 2 : 4), hw * 1.72, small ? 4 : 7, 3, on ? '#ee6a2a' : '#8a96a0');
        if (on) { g.save(); g.globalAlpha = .28; pen.box(g, X - hw * .95, yp - (small ? 6 : 12), hw * 1.9, small ? 9 : 17, 6, '#ff9a4a'); g.restore(); }
        pen.dot(g, X + hw * .74, (yp + f) / 2, small ? 1.8 : 3, on ? '#ffb347' : '#8a96a0');
        const y0 = yp - (small ? 2 : 4), side = !o.k ? 0 : ui.sea ? 9 * z : cbrt(o.m * 1000 / 7.9) * z, tall = o.k ? side : o.m * 1000 / 169 * z, bw = 13 * z;
        if (o.k) lump(g, X, y0 - side, side, side, o.T, t, small, ui.sea ? '#b98d58' : '#8f9aa4');
        else {
          const H = 14.5 * z, wl = small ? 2 : 3;
          pen.box(g, X - bw / 2, y0 - tall, bw, tall, 3, wet(o.T, .92));
          const n = round((small ? 9 : 17) * o.m);
          for (let j = 0; j < n; j++) pen.ball(g, X - bw / 2 + 5 + (bw - 10) * ((j * .618 + .06 * sin(t * (1 + (o.T - 20) / 14) + j)) % 1), y0 - 5 - (tall - 10) * ((j * .37 + .06 * cos(t * (.9 + (o.T - 20) / 14) + j * 2)) % 1), small ? 2.2 : 3.6, rgb(o.T));
          pen.line(g, [[X - bw / 2, y0 - H], [X - bw / 2, y0], [X + bw / 2, y0], [X + bw / 2, y0 - H]], '#a9bccb', wl);
        }
        /* 올라가는 열 */
        if (on && !still) for (let j = 0; j < 5; j++) { const u = (t * 1.1 + j * .2) % 1, W = (o.k ? side : bw) * .7; pen.dot(g, X + (j / 4 - .5) * W, y0 + 2 - u * tall * .8, (small ? 2.4 : 4) * (1 - u * .4), `rgba(236,110,20,${.9 * (1 - u)})`); }
        const top = y0 - (o.k ? side : max(tall, 14.5 * z)), lab = ui.sea ? ['바닷물', '땅'][i] : `${NAME[o.k]} ${trim(o.m)} kg`;
        if (ui.sea ? ui.sea === 2 : ui.deg || Q > 0) pen.chip(g, ui.sea ? ['조금 데워져요', '많이 데워져요'][i] : `+${trim(o.T - 20)} °C`, X, top - (small ? 15 : 24), fs + (small ? 0 : 2), {c: END, W: w});
        pen.text(g, lab, X, f + (small ? 10 : 15), small ? 12.5 : 15, {halo: 0, c: C.ink, w: 600});
      });
      const b = G.plot;
      if (ui.sea || !ui.col) {
        /* 받은 열: 두 쪽에 똑같이 */
        const Y = b.y + b.h * .5, L = min(b.w * .8, small ? 110 : 230), H = small ? 15 : 24, x = b.x + (b.w - L) / 2;
        pen.text(g, ui.sea ? '똑같이 받은 햇빛' : '똑같이 준 열', x, Y - (small ? 38 : 60), small ? 13 : 16, {al: 'left', c: HOTT, w: 600, hc: '#fff4ec'});
        [0, 1].forEach(i => { const y = Y - (small ? 24 : 38) + i * (small ? 22 : 36); pen.box(g, x, y, L, H, 4, 'rgba(217,100,12,.16)'); pen.box(g, x, y, max(1, L * Q / 16800), H, 4, HOT); });
        if (Q > 0 && !ui.sea) pen.text(g, J(Q), x, Y + (small ? 32 : 54), fs + 1, {al: 'left', c: HOTT, w: 600, hc: '#fff4ec'});
        return;
      }
      /* 폭이 열용량, 높이가 올라간 온도, 넓이가 받은 열 */
      const big = max(rise(s), s.Q / 4200) > 21, top = big ? 80 : 20, Y = board(g, b, m, top, big ? [20, 40, 60] : [5, 10, 15], small ? '°C' : '올라간 온도 (°C)'), pad = small ? 6 : 14, k = (b.w - pad * 3) / 12600, z0 = Y(0);
      let X = b.x + pad;
      two.forEach((o, i) => {
        const W = max(small ? 3 : 4, o.C * k), T = o.T - 20, y = Y(T), mid = X + W / 2;
        pen.box(g, X, y, W, z0 - y, 1.5, i ? HOT : 'rgba(217,100,12,.55)');
        pen.text(g, `${NAME[o.k]}${small ? '' : ` ${trim(o.m)} kg`}`, i && W < 40 ? X - 2 : mid, z0 + (small ? 11 : 17), small ? 12 : 14.5, {halo: 0, c: i ? C.ink : C.soft, w: 600, al: i && W < 40 ? 'left' : 'center'});
        if (ui.wide) {
          const u = y - (small ? 9 : 14);
          pen.span(g, X, u, X + W, u, TONE[o.k], 2.4, small ? 4 : 5);
          pen.text(g, `${num(o.C)}${small ? '' : ' J/°C'}`, W < 60 ? X : mid, u - (small ? 11 : 16), fs, {c: TONE[o.k], w: 600, al: W < 60 ? 'left' : 'center'});
        } else if (ui.area && Q > 0) pen.chip(g, J(Q), W < 60 ? X + W + 6 : mid, W < 60 ? (Y(s.Q / o.C) + z0) / 2 : y - (small ? 14 : 21), fs, {al: W < 60 ? 'left' : 'center', c: HOTT, W: w});
        X += W + pad;
      });
    },
  };

  Flow.add('A2-08', {parts: [put, heatUp]});
})();
