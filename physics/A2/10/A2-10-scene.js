/* A2-10 열의 일당량: 추가 내려오며 날개를 돌리는 줄의 실험. 계산은 A2-10-model.js
   추가 한 번 내려오는 거리 2.1 m, g = 10 m/s², 1 cal = 4.2 J, 물 1 g 을 1 °C 올리는 데 1 cal */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A2_10;
  const {min, max, abs, round, floor, PI, sin, cos} = Math;
  const WORK = C.blue, HOT = C.orange, HOTT = C.orangeT, END = C.plum, WET = '#2b7fa8';
  const H = 2.1, DROP = 1.25, BACK = .55;
  const won = v => num(v).replace(/\B(?=\d{3}$)/, v < 9999.5 ? '' : ','), J = v => won(v) + ' J';
  const W = s => M.workDrops(s.N, s.M, H), cal = s => W(s) / 4.2, rise = s => M.dTof(W(s), 4200, s.m);
  const FAST = {M: 5, h: 2.2, v: 2, N: 21};
  /* 장면이 보여 줄 실험: 빠르게 떨어지는 추는 따로 */
  const run = m => (m.ui.fast ? {N: FAST.N, M: FAST.M, one: M.heatPerDrop(FAST.M, FAST.h, FAST.v), all: FAST.M * 10 * FAST.h, m: .5} : {N: m.s.N, M: m.s.M, one: W(m.s) / m.s.N, all: W(m.s) / m.s.N, m: m.s.m});
  /* 물이 데워진 정도의 색 */
  const rgb = (k, a = 1) => `rgba(${round(mix(58, 226, k))},${round(mix(128, 92, k))},${round(mix(205, 40, k))},${a})`;

  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 4), B = w - (small ? 8 : 26) - X, f = h - (small ? 20 : 30), top = A.y0 + (small ? 6 : 14);
    const cw = small ? 104 : min(232, B * .31), ch = small ? 84 : min(178, (f - top) * .46), cx = X + (small ? 46 + cw / 2 : 126 + cw / 2), wx = X + (small ? 18 : 38);
    const axis = small ? 34 : 62, wy = f - ch - axis + (small ? 8 : 14), px = cx + cw / 2 + (small ? 26 : 52);
    return {f, top, cw, ch, cx, wx, wy, y0: top + (small ? 22 : 42), y1: f - (small ? 26 : 46), px, pw: w - (small ? 10 : 30) - px, py: top + (small ? 8 : 26)};
  };

  const X = {
    s: {N: 10, M: 2, m: .5}, b: {N: 10, M: 2, m: .5}, act: 'N', cols: '1fr 1.05fr .95fr 1.1fr',
    n: {
      N: {i: 1, at: [0, 0], n: '추를 떨어뜨린 횟수', u: '번', min: 1, max: 30, step: 1, x0: 0, c: WORK},
      M: {i: 1, at: [0, 1], n: '추의 질량', u: 'kg', min: 1, max: 5, step: 1, x0: 0, c: '#46596a'},
      W: {at: [1, .5], n: '추가 한 일', u: 'J', c: WORK, f: W, fmt: won, e: s => `${tint(WORK, num(s.N) + '번')} × ${tint('#46596a', num(s.M * 10) + ' N')} × 2.1 m`},
      Q: {at: [2, 0], n: '물이 얻은 열', u: 'cal', c: HOT, t: HOTT, f: cal, e: s => `${tint(WORK, J(W(s)))} ÷ 4.2 J/cal`},
      m: {i: 1, at: [2, 1], n: '물의 양', u: 'g', min: .2, max: 2, step: .1, x0: 0, c: WET, fmt: v => num(v * 1000)},
      T: {at: [3, .5], n: '올라간 온도', u: '°C', d: 2, c: END, f: rise, e: s => `${tint(HOTT, num(cal(s)) + ' cal')} ÷ ${tint(WET, num(s.m * 1000) + ' g')}`},
    },
    l: [['N', 'W', '내려온 거리만큼'], ['M', 'W', '무거운 만큼'], ['W', 'Q', '1 cal에 4.2 J'], ['Q', 'T'], ['m', 'T', '많을수록 덜 올라요']],
    claim({s, b}) {
      const a = W(s) / W(b), q = s.m / b.m, k = rise(s) / rise(b), one = z => abs(z - 1) < .005;
      if (one(a) && one(q)) return '횟수나 추, 물의 양을<br>바꿔 보세요';
      if (one(q)) return `일이 ${times(a)}면<br>온도도 ${times(a)} 올라요`;
      if (one(a)) return `물이 ${times(q)}면<br>온도는 ${times(k)}${k > 1 ? '' : '만'} 올라요`;
      return `${J(W(s))}이 ${num(s.m * 1000)} g에 퍼져서<br>${num(rise(s), 2)} °C 올라요`;
    },
    enter(m, st) {
      const q = m.mem;
      q.k = st.ui && st.ui.full && !still ? 0 : still && !(st.ui && st.ui.wait) ? 99 : 0;
      q.a ??= 0;
      q.t ??= 0;
      q.old = null;
      q.p = q.p || Array.from({length: 46}, (_, i) => ({x: i * .7549 % 1, y: i * .5698 % 1, a: i * 2.399}));
    },
    steps: [
      {
        k: '예상', h: '불 없이 휘젓기만 해도<br>물이 뜨거워질까요?', p: '2 kg 추가 2.1 m를 내려오며 날개를 돌려요. 이것을 10번 되풀이해요. 통 밖으로는 열이 새지 않아요.',
        s: {N: 10, M: 2, m: .5}, show: [], ui: {wait: 1}, ask: ['그대로다', '조금 뜨거워진다', '오히려 식는다'], ok: 1,
        a: {
          h: '0.20 °C 올랐어요', show: ['T'], ui: {}, enter: m => { m.mem.k = still ? 99 : 0; },
          p: ['불을 쓰지 않았으니 그대로일 것 같지요. 아주 조금이지만 분명히 올랐어요. 온도계를 크게 보여 드렸어요.', '맞아요. 아주 조금이지만 분명히 올랐어요. 온도계를 크게 보여 드렸어요.', '저으면 식는 것은 열이 밖으로 새기 때문이에요. 새지 않는 통에서는 조금 올라요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '일', h: '추가 내려오면서<br>날개에 일을 해요', p: '20 N인 추가 2.1 m 내려오면 42 J이에요. 10번이면 420 J이에요. 일정한 빠르기로 내려오니, 추가 잃은 에너지가 모두 날개로 가요.',
        s: {N: 10, M: 2, m: .5}, show: ['W'], lit: ['N', 'M', 'W'], ui: {work: 1, dist: 1},
      },
      {
        k: '물', h: '물의 흐름은 곧 멈추고<br>분자들이 빨라져요', p: '날개가 민 물은 서로 스치다가 잔잔해져요. 그 움직임은 사라지지 않고 물 분자의 어지러운 움직임이 돼요. 온도가 오른 것이에요.',
        s: {N: 10, M: 2, m: .5}, show: ['W', 'T'], lit: ['W', 'T'], ui: {chain: 1},
      },
      {
        k: '환율', h: '1 cal를 얻으려면<br>언제나 4.2 J이 들어요', p: '일은 J, 열은 cal로 따로 재어 왔어요. 추를 바꾸고 횟수를 바꿔도 비율이 늘 같아서, 열도 <b>에너지</b>라는 것이 밝혀졌어요. 4.2 J/cal를 <b>열의 일당량</b>이라고 해요.',
        s: {N: 10, M: 2, m: .5}, show: ['W', 'Q'], lit: ['W', 'Q'], ui: {two: 1, full: 1},
      },
      {
        k: '합치기', h: m => `${J(W(m.s))}은 ${num(cal(m.s))} cal,<br>그래서 ${num(m.s.m * 1000)} g이 ${num(rise(m.s), 2)} °C`, p: '물 1 g을 1 °C 올리는 데 1 cal가 들어요. 100 cal를 500 g이 나눠 가지면 0.2 °C씩이에요.',
        s: {N: 10, M: 2, m: .5}, ui: {two: 1, full: 1},
      },
      {
        k: '빨라지면', h: '추가 점점 빨라지면<br>그만큼은 열이 되지 못해요', p: '5 kg 추가 2.2 m 내려오면 110 J을 잃어요. 바닥에 2 m/s로 닿으면 10 J은 추가 가진 채 바닥에 부딪혀 사라지고, 물에는 100 J만 가요.',
        s: {N: 10, M: 2, m: .5}, show: [], keep: 1, lit: [], ui: {fast: 1, dist: 1, split: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => X.claim(m), p: '회색은 2 kg 추를 10번 떨어뜨렸을 때예요. 그래프의 점은 한 번 떨어질 때마다 하나씩 찍혀요. <b>NMgh = cmΔT</b>', s: {N: 20, M: 2, m: .5}, ui: {plot: 1}},
      {
        k: '문제', tasks: [
          {
            h: '물 500 g을<br>딱 0.5 °C 올려 보세요', p: '횟수와 추를 정하고 떨어뜨려 보세요. 추는 2.1 m씩 내려와요. 답은 하나가 아니에요.',
            s: {N: 10, M: 2, m: .5}, show: [], fix: ['m'], ui: {wait: 1, goal: .5, quick: 1}, btn: '떨어뜨리기', throw: m => { m.mem.k = 0; return 3.4; }, ok: m => abs(rise(m.s) - .5) < .006, after: {goal: 0, plot: 1},
            yes: m => `맞았어요. ${num(m.s.M)} kg으로 ${num(m.s.N)}번이에요`, yp: '500 g을 0.5 °C 올리려면 250 cal, 곧 1050 J이 필요해요. 1 kg이 한 번 내려오면 21 J이라, 횟수 × 질량이 50이면 돼요.',
            no: ({s}) => `${num(rise(s), 2)} °C 올랐어요. ${rise(s) < .5 ? '일이 모자라요.' : '일이 너무 많아요.'} 필요한 일은 250 cal × 4.2예요.`,
          },
          {
            h: '줄을 50 N으로 42 m 당겨 물 500 g을 저었어요.<br>몇 °C 오를까요?', p: '한 일이 모두 물의 열이 돼요. 물 1 kg을 1 °C 올리는 데 4200 J이 들어요.',
            s: {N: 20, M: 5, m: .5}, show: [], fix: 1, lit: [], ui: {hand: 1}, after: {plot: 1}, ask: ['약 0.24 °C', '1 °C', '4.2 °C'], ok: 1,
            yes: '맞았어요. 1 °C예요', yp: '50 × 42 = 2100 J이고, 500 g을 1 °C 올리는 데 드는 것도 2100 J이에요. 5 kg 추를 20번 떨어뜨린 것과 같아요.',
            why: ['이미 J로 맞춘 값을 4.2로 한 번 더 나눴어요. 4200 J도 J이에요.', '', '이미 J로 맞춘 값에 4.2를 곱했어요. 일도 비열도 J이라 그대로 나누면 돼요.'],
          },
          {
            h: '무게가 같은 두 액체를 저었더니<br>A의 직선이 2배 가팔랐어요', p: '가로는 한 일, 세로는 올라간 온도예요. A의 비열은 B의 몇 배일까요?',
            s: {N: 20, M: 2, m: .5}, show: [], keep: 1, lit: [], fix: 1, ui: {plot: 2}, after: {plot: 3}, ask: ['2배', '같다', '절반'], ok: 2,
            yes: '맞았어요. 절반이에요', yp: '똑같이 일해 줬는데 A가 2배 올랐으니, 1 °C 올리는 데 드는 열은 절반이에요. 직선의 기울기는 1 ÷ (질량 × 비열)이에요.',
            why: ['잘 데워질수록 가팔라요. 잘 데워지는 것은 비열이 큰 쪽일까요, 작은 쪽일까요?', '비열이 같으면 두 직선이 겹쳐요.', ''],
          },
          {
            h: '5 kg 추를 2.2 m에서 21번 떨어뜨렸어요.<br>물 500 g은 몇 °C 오를까요?', p: '추는 점점 빨라져서 바닥에 닿기 직전마다 2 m/s였어요. (g = 10 m/s²)',
            s: {N: 21, M: 5, m: .5}, show: [], keep: 1, lit: [], fix: 1, ui: {fast: 1, dist: 1}, after: {split: 1}, ask: ['0.1 °C', '1 °C', '1.1 °C', '1.2 °C'], ok: 1,
            yes: '맞았어요. 1 °C예요', yp: '한 번에 110 J을 잃지만 ½ × 5 × 2² = 10 J은 추에 남아요. 물에는 100 J씩 21번, 2100 J이 가요.',
            why: ['추에 남은 10 J만 센 값이에요. 물로 간 쪽을 세어 보세요.', '', '추가 잃은 110 J을 모두 열로 셌어요. 빨라진 만큼은 빼야 해요.', '추에 남은 에너지를 더했어요. 물로 가지 못한 몫이니 빼야 해요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {ui, s} = m, R = run(m);
      q.t = (q.t || 0) + e;
      const key = [s.N, s.M, s.m].join();
      /* 막대를 움직이면 끝난 모습을 보이고, 손을 떼면 처음부터 */
      if (q.old != null && q.old !== key && !m.tw && !ui.wait) { q.k = 99; q.wake = still ? 0 : .9; }
      q.old = key;
      if (q.wake > 0 && (q.wake -= e) <= 0) q.k = 0;
      if (ui.wait) q.k = 0;
      else if (!(q.wake > 0)) q.k = (q.k ?? 0) + e * (ui.quick ? R.N * (DROP + BACK) / 3 : ui.dist || ui.chain ? 1 : max(1, R.N * (DROP + BACK) / 9)) / (DROP + BACK);
      if (!m.task && !still && q.k > R.N + 2.4 * (ui.dist || ui.chain ? 1 : R.N / 5) && q.k < 90) q.k = 0;
      /* k 는 지금까지 떨어진 횟수. 한 번은 내려오는 동안과 감아 올리는 동안으로 나뉜다 */
      const z = min(q.k, R.N), n = min(R.N, floor(z)), u = z - n, a = DROP / (DROP + BACK);
      q.n = n;
      q.go = n < R.N && u < a && !ui.wait && z < R.N;
      const p = n >= R.N ? 1 : min(1, u / a);
      q.d = ui.wait ? 0 : n >= R.N ? 1 : u < a ? (ui.fast ? p * p : p) : 1 - (u - a) / (1 - a);
      q.done = min(R.N, n + (n >= R.N ? 0 : ui.fast ? p * p : p));
      const spin = q.go ? (ui.fast ? 1.6 * p : 1) : 0;
      q.v = mix(q.v ?? 0, spin, min(1, e * (spin ? 8 : 2.2)));
      if (q.go) q.a += e * 9 * spin;
      if (!m.w || !q.p) return;
      const heat = clamp(q.done * R.one / (4200 * R.m) / .6, 0, 1), G = geo(m);
      q.p.forEach((o, i) => {
        const sp = (m.small ? 12 : 22) * (.55 + 1.6 * heat);
        o.x += (cos(o.a) * sp / G.cw + q.v * (o.y < .5 ? 1 : -1) * (.5 + .5 * sin(i)) * .9) * e;
        o.y += sin(o.a) * sp / G.ch * e;
        if (o.x < .02 || o.x > .98) { o.x = q.v > .3 ? (o.x < .5 ? .97 : .03) : clamp(o.x, .02, .98); o.a = PI - o.a; }
        if (o.y < .04 || o.y > .96) { o.a = -o.a; o.y = clamp(o.y, .04, .96); }
      });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {f, top, cw, ch, cx, wx, wy, y0, y1, px, pw, py} = G, q = m.mem, fs = m.fs, R = run(m), done = q.done ?? 0, d = q.d ?? 0, T = done * R.one / (4200 * R.m), heat = clamp(T / .6, 0, 1);
      pen.fade(g, 0, 0, w, h, '#fde4d6', '#fff7f1');
      g.fillStyle = '#e9cdbb';
      g.fillRect(0, f, w, h);
      g.fillStyle = '#d9b7a1';
      g.fillRect(0, f, w, 3);
      const wl = small ? 7 : 13, yb = f - wl - 1, yt = yb - ch, cap = yt - (small ? 5 : 9), drum = small ? 9 : 16, lw = small ? 1.6 : 2.4;
      const mw = (small ? 13 : 23) * (1 + (R.M - 1) * .12), mh = (small ? 12 : 22) * (1 + (R.M - 1) * .17), yw = mix(y0, y1 - mh, d);
      /* 기둥과 도르래 */
      const arm = top + (small ? 2 : 6);
      if (!ui.hand) pen.box(g, wx - (small ? 14 : 27), arm, small ? 4 : 7, f - arm, 2, '#c2a07e');
      if (!ui.hand) pen.box(g, wx - (small ? 14 : 27), arm, (small ? 20 : 38), small ? 4 : 7, 2, '#c2a07e');
      const pr = small ? 7 : 13, pyy = y0 - (small ? 8 : 16);
      if (!ui.hand) pen.line(g, [[wx + pr, arm + 3], [wx + pr, pyy]], '#a98663', small ? 3 : 5);
      /* 줄: 축의 실패에서 도르래를 지나 추로 */
      const dy = cap - (small ? 13 : 24);
      if (ui.hand) {
        const far = X0(m), y = dy - drum * .3;
        pen.line(g, [[cx, y], [far + (small ? 10 : 18), y]], '#7a5a3d', lw);
        pen.arrow(g, far + (small ? 34 : 72), y, far + (small ? 4 : 6), y, WORK, small ? 5 : 8);
        pen.chip(g, '50 N으로 42 m', far + (small ? 4 : 6), y - (small ? 18 : 28), fs, {al: 'left', c: WORK, W: w});
      } else {
        pen.line(g, [[cx, dy], [wx + pr, pyy - pr + 1]], '#7a5a3d', lw);
        pen.line(g, [[wx, pyy], [wx, yw]], '#7a5a3d', lw);
        pen.dot(g, wx + pr, pyy, pr, '#8b98a3');
        pen.dot(g, wx + pr, pyy, pr * .62, '#dfe6eb');
        const z = d * 11;
        pen.line(g, [[wx + pr - cos(z) * pr * .6, pyy + sin(z) * pr * .6], [wx + pr + cos(z) * pr * .6, pyy - sin(z) * pr * .6]], '#8b98a3', small ? 1.6 : 2.6);
        /* 추 */
        const c = g.createLinearGradient(wx - mw / 2, 0, wx + mw / 2, 0);
        c.addColorStop(0, '#46596a');
        c.addColorStop(.35, '#8fa1af');
        c.addColorStop(1, '#3c4c5a');
        if (d > .02 && ui.dist) { g.save(); g.globalAlpha = .22; pen.box(g, wx - mw / 2, y0, mw, mh, 3, '#46596a'); g.restore(); }
        pen.line(g, [[wx, yw - (small ? 3 : 5)], [wx, yw + 2]], '#46596a', small ? 3 : 5);
        pen.box(g, wx - mw / 2, yw, mw, mh, small ? 2 : 4, c);
        if (!small || !ui.dist) pen.text(g, `${R.M} kg`, wx + (small ? -6 : mw / 2 + 7), small ? yw + mh + 9 : yw + mh / 2, small ? 12.5 : 15, {al: 'left', c: '#3c4c5a', w: 600});
        if (ui.dist) {
          const x = wx + mw / 2 + (small ? 6 : 47), a = y0 + mh, b = y1;
          pen.span(g, x, a, x, b, '#c3d3ee', small ? 2 : 3, small ? 4 : 6);
          if (d > .03) pen.span(g, x, a, x, yw + mh, WORK, small ? 2.4 : 3.4, small ? 4 : 6);
          pen.chip(g, ui.fast ? '2.2 m' : '2.1 m', x + (small ? 5 : 10), a + (b - a) * (small ? .16 : .2), fs, {al: 'left', c: WORK, W: w});
          if (ui.fast && d > .9 && q.go) pen.chip(g, '2 m/s', x + (small ? 5 : 10), b - (small ? 8 : 12), fs, {al: 'left', c: HOTT, W: w});
        }
        if (q.go) pen.arrow(g, wx, yw + mh + (small && !ui.dist ? 17 : 4), wx, yw + mh + (small && !ui.dist ? 29 : small ? 16 : 26) + (ui.fast ? d * (small ? 10 : 22) : 0), WORK, small ? 3.4 : 5);
      }
      /* 통 */
      g.save();
      g.shadowColor = 'rgba(120,80,50,.25)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 3;
      pen.box(g, cx - cw / 2 - wl, cap - 2, cw + wl * 2, yb + wl - cap + 2, small ? 7 : 12, '#f7f4ee');
      g.restore();
      const lv = yb - ch * mix(.52, .94, (R.m - .2) / 1.8);
      pen.box(g, cx - cw / 2, yt, cw, ch, 4, '#fffdfa');
      pen.fade(g, cx - cw / 2, lv, cw, yb - lv, `rgba(${round(mix(176, 246, heat))},${round(mix(212, 214, heat))},${round(mix(240, 200, heat))},.85)`, `rgba(${round(mix(160, 244, heat))},${round(mix(202, 200, heat))},${round(mix(236, 182, heat))},1)`);
      g.fillStyle = rgb(heat, .35);
      g.fillRect(cx - cw / 2, lv + (q.v || 0) * sin((q.t || 0) * 13) * 1.5, cw, 2);
      /* 고정 날개와 축, 도는 날개 */
      for (const z of [-1, 1]) for (const k of [.3, .62]) pen.box(g, cx + z * cw / 2 - (z > 0 ? cw * .13 : 0), yb - ch * k - 2, cw * .13, small ? 3 : 5, 2, '#c5b9a6');
      pen.line(g, [[cx, dy - drum], [cx, yb - 4]], '#7d8a95', small ? 3.4 : 6);
      for (const k of [.18, .46]) {
        const c = cos(q.a + k * 7), W2 = cw * .33 * c, y = yb - ch * k, H2 = ch * .19;
        pen.area(g, [[cx, y - H2 / 2], [cx + W2, y - H2 / 2], [cx + W2, y + H2 / 2], [cx, y + H2 / 2]], c > 0 ? '#8795a1' : '#6d7b87');
        pen.area(g, [[cx, y - H2 / 2], [cx - W2, y - H2 / 2], [cx - W2, y + H2 / 2], [cx, y + H2 / 2]], c > 0 ? '#6d7b87' : '#8795a1');
      }
      const nw = round((small ? 14 : 22) + R.m * (small ? 6 : 11)), pr2 = small ? 2.6 : 4.2;
      (q.p || []).slice(0, nw).forEach(o => {
        const a = cx - cw / 2 + 4 + o.x * (cw - 8), b = lv + 4 + o.y * (yb - lv - 8), L = (small ? 3 : 6) * heat;
        if (L > .6) pen.line(g, [[a - cos(o.a) * L, b - sin(o.a) * L], [a, b]], rgb(heat, .4), pr2);
        pen.ball(g, a, b, pr2, rgb(heat));
      });
      if (q.v > .15) for (const z of [-1, 1]) {
        const a = q.v * .75, x = cx + z * cw * .4, y = yb - ch * .32, L = small ? 9 : 17;
        g.save();
        g.globalAlpha = a;
        pen.arrow(g, x, y + z * L, x, y - z * L, '#fff', small ? 2.4 : 4);
        g.restore();
      }
      pen.box(g, cx - cw / 2 - wl, cap - (small ? 3 : 5), cw + wl * 2, small ? 8 : 13, 4, '#e6ded1');
      pen.box(g, cx - drum, dy - drum, drum * 2, drum * 1.7, 3, '#b98f63');
      for (let i = 0; i < 4; i++) pen.line(g, [[cx - drum, dy - drum * .75 + i * drum * .42], [cx + drum, dy - drum * .66 + i * drum * .42]], '#8c6640', small ? 1 : 1.6);
      if (!ui.hand && !(small && ui.dist)) pen.chip(g, `${ui.wait ? 0 : min(R.N, q.n + (q.go ? 1 : 0))}번째`.replace(/^0번째/, `${R.N}번 예정`), cx, dy - drum - (small ? 13 : 22), fs, {c: C.ink, W: w});
      /* ── 오른쪽 판 ── */
      const panel = (y, hh) => pen.box(g, px, y, pw, hh, 12, 'rgba(255,255,255,.88)');
      const pad = small ? 9 : 20, full = f - py - (small ? 6 : 16), tt = small ? 12.5 : 15;
      const bar = (x, y, L, hh, k, c, bg = '#e8edf1') => { pen.box(g, x, y, L, hh, 4, bg); if (k > .002) pen.box(g, x, y, max(2, L * min(1, k)), hh, 4, c); };
      if (ui.split) {
        /* 추가 잃은 에너지의 갈래 */
        const hh = small ? 128 : 236, L = pw - pad * 2, k = ui.split && d, b = small ? 17 : 32, y = py + (small ? 24 : 46);
        panel(py, hh);
        pen.text(g, small ? '추가 잃은 110 J' : '한 번 내려오며 추가 잃은 110 J', px + pad, py + (small ? 13 : 24), tt, {al: 'left', halo: 0, c: '#3c4c5a', w: 600});
        bar(px + pad, y, L, b, k, '#6b7f90');
        const y2 = y + b + (small ? 26 : 52);
        pen.area(g, [[px + pad, y + b + 2], [px + pad + L * k * 10 / 11, y + b + 2], [px + pad + L * k * 10 / 11, y2 - 2], [px + pad, y2 - 2]], 'rgba(217,100,12,.16)');
        bar(px + pad, y2, L, b, k * 10 / 11, HOT);
        if (k > .02) pen.box(g, px + pad + L * k * 10 / 11 + 1.5, y2, max(1, L * k / 11 - 1.5), b, 3, '#6b7f90');
        pen.text(g, small ? '물로 100 J' : '물로 간 100 J', px + pad, y2 + b + (small ? 12 : 20), tt, {al: 'left', halo: 0, c: HOTT, w: 600});
        pen.text(g, small ? '10 J' : '추에 남은 10 J', px + pad + L, y2 + b + (small ? 12 : 20), tt, {al: 'right', halo: 0, c: '#3c4c5a', w: 600});
      } else if (ui.plot) {
        plot(g, {x: px + (small ? 30 : 52), y: py + (small ? 24 : 42), w: pw - (small ? 40 : 76), h: full - (small ? 44 : 82)}, m, R, done, () => panel(py, full));
      } else if (ui.two) {
        /* 같은 막대를 J 과 cal 로 */
        const hh = small ? 118 : 226, L = pw - pad * 2, top2 = max(W(s), 420) > 900 ? 3200 : 500, k = done * R.one / top2, b = small ? 20 : 38, y = py + (small ? 40 : 82), stepJ = top2 > 900 ? 840 : 84;
        panel(py, hh);
        bar(px + pad, y, L, b, k, HOT);
        for (let v = 0; v <= top2 + 1; v += stepJ) {
          const x = px + pad + L * v / top2, big = !small || round(v / stepJ) % 2 === 0;
          pen.line(g, [[x, y - 2], [x, y - (small ? 6 : 10)]], WORK, 2);
          pen.line(g, [[x, y + b + 2], [x, y + b + (small ? 6 : 10)]], HOTT, 2);
          if (big) { pen.text(g, num(v), x, y - (small ? 13 : 21), small ? 11.5 : 14, {halo: 0, c: WORK}); pen.text(g, num(v / 4.2), x, y + b + (small ? 13 : 21), small ? 11.5 : 14, {halo: 0, c: HOTT}); }
        }
        pen.text(g, `한 일 ${J(done * R.one)}`, px + pad, py + (small ? 13 : 25), tt + (small ? 0 : 1), {al: 'left', halo: 0, c: WORK, w: 600});
        pen.text(g, `얻은 열 ${num(done * R.one / 4.2)} cal`, px + pad, py + hh - (small ? 13 : 25), tt + (small ? 0 : 1), {al: 'left', halo: 0, c: HOTT, w: 600});
      } else {
        /* 크게 본 온도계 */
        const goal = ui.goal, V = ui.hand ? 0 : T, end = goal || ui.hand ? 1 : V > .4 ? 1.6 : .4, tw = small ? 13 : 24, x = px + (small ? 40 : 74), y = py + (small ? 18 : 34), hh = full - (small ? 44 : 84), Y = v => y + hh * (1 - v / end);
        panel(py, full);
        pen.box(g, x - tw / 2, y - 8, tw, hh + 14, tw / 2, '#eef2f5');
        pen.dot(g, x, y + hh + (small ? 8 : 16), tw * .85, '#d6504f');
        pen.box(g, x - tw * .26, Y(V), tw * .52, y + hh + (small ? 8 : 16) - Y(V), 3, '#d6504f');
        for (let i = 0; i <= 4; i++) {
          const v = end * i / 4;
          pen.line(g, [[x - tw / 2 - 3, Y(v)], [x - tw / 2 - (small ? 7 : 11), Y(v)]], '#8b97a2', 2);
          pen.text(g, trim(v, 2), x - tw / 2 - (small ? 9 : 15), Y(v), small ? 11.5 : 14, {al: 'right', halo: 0, c: C.soft});
        }
        const tx = x + tw / 2 + (small ? 8 : 18);
        if (goal) { pen.line(g, [[x - tw / 2, Y(goal)], [tx + (small ? 60 : 110), Y(goal)]], END, 2.4, [7, 5]); pen.text(g, `목표 ${goal} °C`, tx, Y(goal) - (small ? 10 : 14), tt, {al: 'left', halo: 0, c: END, w: 600}); }
        if (!ui.hand) pen.text(g, `+${num(T, 2)} °C`, tx, max(Y(T), y + 6) + (goal ? (small ? 12 : 18) : 0), fs + (small ? 1 : 5), {al: 'left', c: END, w: 600});
        else pen.text(g, '?', tx + (small ? 20 : 40), y + hh / 2, small ? 30 : 52, {c: '#c3a99b', w: 600});
        if (ui.work) { const yy = y + hh * .8; pen.text(g, '지금까지 한 일', tx, yy - (small ? 11 : 18), tt, {al: 'left', halo: 0, c: C.soft}); pen.text(g, J(done * R.one), tx, yy + (small ? 5 : 8), fs + (small ? 1 : 5), {al: 'left', halo: 0, c: WORK, w: 600}); }
        if (ui.chain) ['추', '날개', '물의 흐름', '물 분자'].forEach((t, i) => {
          const yy = y + hh * (.2 + i * .16), on = i < 3 ? q.v > .15 && (i || q.go) : heat > .02, c = [WORK, '#6d7b87', WET, HOTT][i];
          if (i) pen.line(g, [[tx + 6, yy - hh * .16 + 8], [tx + 6, yy - 8]], on ? c : '#d5dde3', small ? 2.6 : 4);
          pen.dot(g, tx + 6, yy, small ? 4 : 7, on ? c : '#c6d0d8');
          pen.text(g, t, tx + (small ? 14 : 22), yy, tt, {al: 'left', halo: 0, c: on ? c : C.mute, w: 600});
        });
      }
    },
  };
  const X0 = m => m.A.x0 + (m.small ? 4 : 8);
  /* 한 일과 올라간 온도: 떨어질 때마다 점 하나 */
  const plot = (g, b, m, R, done, back) => {
    const {ui, s, small} = m, px = small ? 11.5 : 14, two = ui.plot > 1, wMax = two ? 1000 : [500, 1000, 2000, 3200].find(v => v >= max(W(s), W(m.b)) * 1.02) || 3200, tMax = two ? .8 : [.2, .4, .8, 2, 4, 8].find(v => v >= max(rise(s), rise(m.b)) * 1.05) || 8;
    const fx = v => b.x + b.w * v / wMax, fy = v => b.y + b.h * (1 - v / tMax), o = {halo: 0, c: C.soft};
    back();
    for (let i = 1; i <= 4; i++) { const v = tMax * i / 4; pen.line(g, [[b.x, fy(v)], [b.x + b.w, fy(v)]], '#e6ebef', 1.4); if (!two) pen.text(g, trim(v, 2), b.x - 6, fy(v), px, {...o, al: 'right'}); }
    pen.line(g, [[b.x, b.y - 4], [b.x, fy(0)], [b.x + b.w, fy(0)]], '#8b97a2', 2);
    pen.text(g, small ? '온도 (°C)' : '올라간 온도 (°C)', b.x - (small ? 22 : 38), b.y - (small ? 13 : 22), px, {...o, al: 'left'});
    if (!two) { pen.line(g, [[fx(wMax / 2), fy(0)], [fx(wMax / 2), fy(0) + 5]], '#8b97a2', 1.6); pen.text(g, num(wMax / 2), fx(wMax / 2), fy(0) + (small ? 12 : 20), px, o); }
    pen.text(g, '한 일 (J)', b.x + b.w, fy(0) + (small ? 12 : 20), px, {...o, al: 'right'});
    if (two) {
      [[.5, HOT, 'A'], [1, C.blue, 'B']].forEach(([c, col, t]) => { const e = min(wMax, tMax * 4200 * c * .5), y = e / (2100 * c); pen.line(g, [[fx(0), fy(0)], [fx(e), fy(y)]], col, small ? 3 : 4.5); pen.text(g, t, fx(e) + (small ? 9 : 14), fy(y) + (small ? 3 : 4), small ? 15 : 20, {c: col === HOT ? HOTT : col, w: 600}); });
      if (ui.plot === 3) { const v = 600; pen.line(g, [[fx(v), fy(0)], [fx(v), fy(v / 1050)]], C.ink, 2, [5, 5]); pen.dot(g, fx(v), fy(v / 2100), small ? 4 : 6, C.blue); pen.dot(g, fx(v), fy(v / 1050), small ? 4 : 6, HOT); pen.chip(g, '2배', fx(v) - (small ? 5 : 10), fy(v / 1400), px + 2, {al: 'right', c: HOTT}); }
      return;
    }
    const mb = m.b, B = W(mb), same = s.m === mb.m;
    if (!same || W(s) !== B) { pen.line(g, [[fx(0), fy(0)], [fx(B), fy(rise(mb))]], '#a3aeb7', small ? 2 : 3); pen.dot(g, fx(B), fy(rise(mb)), small ? 4 : 6, '#7c8893'); }
    pen.line(g, [[fx(0), fy(0)], [fx(W(s)), fy(rise(s))]], 'rgba(160,58,148,.25)', small ? 2.6 : 4);
    const now = done * R.one, t = v => v / (4200 * R.m);
    pen.line(g, [[fx(0), fy(0)], [fx(now), fy(t(now))]], END, small ? 2.6 : 4);
    for (let i = 1; i <= floor(done + 1e-6); i++) pen.dot(g, fx(i * R.one), fy(t(i * R.one)), small ? 2.6 : 4.2, END);
    if (done > .3) pen.chip(g, `${num(t(now), 2)} °C`, max(fx(now), b.x + (small ? 34 : 44)), max(fy(t(now)) - (small ? 14 : 22), b.y + 4), small ? 13 : 16, {c: END, W: m.w - (small ? 10 : 30)});
  };

  Flow.add('A2-10', X);
})();
