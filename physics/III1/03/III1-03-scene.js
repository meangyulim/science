/* III1-03 매질이 바뀔 때: 깊은 곳에서 얕은 곳으로 가는 물결, 그리고 소리·줄·빛. 계산은 III1-03-model.js
   마루는 경계에 하나 오면 하나가 나간다. 그래서 진동수는 그대로이고 속력과 파장이 함께 바뀐다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III1_03;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot} = Math, TAU = PI * 2;
  const PLACE = '#3f5468', WAVE = '#1f69b4', LAM = C.orange, LAMT = C.orangeT, RED = '#c8372d', V1 = 30, SLOW = 8;
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e0eefa', '#f3f9fe');
  const n2 = v => trim(v, 2);
  const crest = (g, x, y0, y1, c, W) => pen.line(g, [[x, y0], [x, y1]], c, W);
  const gauge = (g, m, a, b, y, t, c = LAMT) => { const {small, fs, w} = m; pen.span(g, a, y, b, y, LAM, small ? 2.6 : 3.4, small ? 5 : 7); pen.chip(g, t, (a + b) / 2, y + (small ? 16 : 25), fs, {c, W: w}); };

  /* ── 1. 물결: 위에서 본 모습과 옆에서 본 모습을 위아래로 맞춘다 ── */
  /* 왼쪽 매질과 오른쪽 매질의 속력. back 이면 얕은 곳에서 깊은 곳으로 */
  const sp = s => (s.back ? [s.v2, V1] : [V1, s.v2]);
  const tank = (m, s = m.s) => { const L = m.small ? 21 : 27, [a, b] = sp(s); return {L, xb: L / 2, l1: a / s.f, l2: b / s.f}; };
  const geo = m => {
    const {w, A, small} = m, T = tank(m), x0 = A.x0 + (small ? 16 : 30), x1 = w - (small ? 6 : 22), k = (x1 - x0) / T.L, H = A.y1 - A.y0, up = A.y0 + (small ? 26 : 44), mid = A.y0 + H * (small ? .56 : .58);
    return {T, x0, x1, k, X: x => x0 + x * k, up, mid, lo: mid + (small ? 26 : 46), bot: A.y1 - (small ? 8 : 18), A: T.L * .25, B: T.L * .75};
  };
  const RAMP = ['#eef8fd', '#b0d5ec', '#74afd8'];
  const fromTop = (g, G, n, T, s) => {
    const {X, up, mid} = G;
    [[0, T.xb], [T.xb, T.L]].forEach(([a, b], i) => {
      const q = g.createLinearGradient(X(a), 0, X(b), 0), Wa = M.waves(a, T), Wb = M.waves(b, T), st = [];
      for (let u = ceil((n - Wb) * 4 - 1e-9); u <= (n - Wa) * 4 + 1e-9; u++) st.push([clamp((M.waveX(n - u / 4, T) - a) / (b - a), 0, 1), RAMP[1 - round(cos(u * PI / 2))]]);
      st.sort((p, r) => p[0] - r[0]);
      if (!st.length) st.push([0, RAMP[1]]);
      for (const [p, c] of st) q.addColorStop(p, c);
      g.fillStyle = q;
      g.fillRect(X(a) - .5, up, X(b) - X(a) + 1, mid - up);
      const deep = !i === !s.back;
      g.fillStyle = deep ? 'rgba(31,90,160,.2)' : `rgba(250,226,170,${.24 * (1 - s.v2 / V1) / .5 + .02})`;
      g.fillRect(X(a), up, X(b) - X(a), mid - up);
    });
    pen.line(g, [[X(T.xb), up], [X(T.xb), mid]], '#fff', 2.4, [8, 6]);
  };
  const fromSide = (g, G, n, T, s, small) => {
    const {X, lo, bot, x0, x1} = G, D = bot - lo, d2 = D * (s.v2 / V1) ** 2, ys = lo, a = small ? 4.5 : 9, S = Array.from({length: 241}, (_, i) => { const x = T.L * i / 240; return [X(x), ys - a * M.disp(n, x, T)]; });
    pen.area(g, [[x0, bot], ...S, [x1, bot]], '#a9d0ea');
    const q = g.createLinearGradient(0, ys, 0, bot);
    q.addColorStop(0, 'rgba(31,105,180,0)');
    q.addColorStop(1, 'rgba(31,90,160,.38)');
    pen.area(g, [[x0, bot], ...S, [x1, bot]], q);
    /* 바닥의 턱 */
    if (D - d2 > 2) {
      const [a0, a1] = s.back ? [x0, X(T.xb)] : [X(T.xb), x1], y = lo + d2;
      pen.box(g, a0, y, a1 - a0, bot - y, 0, '#dcc48e');
      pen.line(g, [[a0, y], [a1, y]], '#b79a5b', 3);
      for (let x = a0 + 9; x < a1 - 4; x += small ? 13 : 19) pen.dot(g, x, y + 8 + (x * 7 % 11), 1.6, 'rgba(120,92,40,.45)');
    }
    pen.line(g, S, '#f7fcff', small ? 2.4 : 3.6);
    pen.line(g, [[x0, lo - a - 8], [x0, bot], [x1, bot], [x1, lo - a - 8]], '#8ea2b3', 2.4);
  };
  /* 두 측정선이 센 마루: 1초를 센 뒤 잠깐 쉰다 */
  const secs = m => min(1, m.mem.t || 0);
  const water = {
    k: '물결', nick: '물결의 경계', s: {f: 10, v2: 20, back: 0, hide: 0}, b: {f: 10, v2: 20, back: 0, hide: 0}, act: 'v2', cols: '1.1fr 1.1fr 1.1fr', fork: 'f',
    n: {
      f: {i: 1, at: [0, 0], n: '물결의 진동수', u: 'Hz', min: 5, max: 15, step: 1, x0: 5, c: C.blue},
      v2: {i: 1, at: [0, 1], n: '얕은 곳에서의 속력', min: 12, max: 30, step: 1, x0: 12, c: C.plum, fmt: (v, s) => (s.hide ? '?' : num(v)), un: s => (s.hide ? '' : 'cm/s')},
      l1: {at: [1, 0], n: '깊은 곳의 파장', u: 'cm', c: LAM, t: LAMT, f: s => V1 / s.f, fmt: n2, e: s => `${tint(PLACE, V1 + ' cm/s')} ÷ ${tint(C.blue, s.f + ' Hz')}`},
      l2: {at: [1, 1], n: '얕은 곳의 파장', u: 'cm', c: LAM, t: LAMT, f: s => s.v2 / s.f, fmt: n2, e: s => `${tint(C.plum, s.v2 + ' cm/s')} ÷ ${tint(C.blue, s.f + ' Hz')}`},
      q: {at: [2, .5], n: '얕은 곳은 깊은 곳의', u: '배', c: PLACE, f: s => s.v2 / V1, fmt: n2, tag: () => '', hi: () => 1.1, e: s => `속력 ${tint(C.plum, s.v2)} ÷ ${V1}, 파장도 같아요`},
    },
    l: [['f', 'l1'], ['f', 'l2'], ['v2', 'l2'], ['l1', 'q'], ['l2', 'q']],
    claim({s, b, act}) {
      if (s.v2 === V1) return '깊이가 같으면<br>아무것도 달라지지 않아요';
      if (act === 'f' && s.f !== b.f) return s.f > b.f ? '빨리 흔들면 양쪽 모두<br>파장이 짧아져요' : '천천히 흔들면 양쪽 모두<br>파장이 길어져요';
      if (s.v2 !== b.v2) return s.v2 < b.v2 ? '더 얕으면 더 느려서<br>더 촘촘해져요' : '덜 얕으면 덜 느려서<br>덜 촘촘해져요';
      return '느린 쪽에서<br>파장이 짧아요';
    },
    steps: [
      {
        k: '예상', h: '물결이 얕은 곳으로 들어가요.<br>1초에 지나가는 마루 수는?', p: '깊은 곳의 A에는 1초에 마루가 10개씩 지나가요. 얕은 곳의 B에는 몇 개가 지나갈까요?',
        s: {f: 10, v2: 20, back: 0, hide: 0}, show: [], lit: [], fix: 1, ui: {stop: 1, gate: 1}, ask: ['B에 더 많이', 'B에 더 적게', '똑같이 10개'], ok: 2,
        a: {
          h: 'A에도 10개,<br>B에도 10개가 지나가요', show: [], ui: {gate: 2},
          p: ['촘촘하니 더 많이 지나갈 것 같지요. 얕은 곳에서는 마루가 촘촘한 대신 느리게 와요. 그래서 1초에 지나가는 수, 곧 진동수가 같아요.', '느리니 더 적게 지나갈 것 같지요. 얕은 곳에서는 마루가 느린 대신 촘촘하게 와요. 그래서 1초에 지나가는 수, 곧 진동수가 같아요.', '맞아요. 얕은 곳에서는 마루가 느린 대신 촘촘하게 와요. 그래서 1초에 지나가는 수, 곧 진동수가 같아요.'],
          enter(m) { m.mem.t = 0; },
        },
        go: '왜 같을까요?',
      },
      {
        k: '하나씩', h: '경계에 하나가 오면<br>하나가 나가요', p: '경계에서 마루가 새로 생기거나 사라지지 않아요. 그래서 A와 B에 도착하는 간격, 곧 <b>주기와 진동수는 그대로</b>예요.',
        s: {f: 10, v2: 20, back: 0, hide: 0}, show: [], lit: ['f'], fix: 1, ui: {num: 1, gate: 1, tape: 1},
      },
      {
        k: '좁아지기', h: '앞 마루가 먼저 느려져서<br>사이가 좁아져요', p: '뒤 마루는 경계에 닿을 때까지 빠르게 따라와요. 그래서 얕은 곳의 <b>파장이 짧아져요</b>. 지진해일이 해안에 와서 느려지는 것도 같은 까닭이에요.',
        s: {f: 10, v2: 20, back: 0, hide: 0}, show: ['l1', 'l2'], fix: 1, ui: {duo: 1},
      },
      {
        k: '같은 비', h: '속력과 파장은<br>같은 비로 바뀌어요', p: '어느 쪽이든 한 주기에 한 파장을 가요. v = fλ에서 f가 같으니 <b>v₁ : v₂ = λ₁ : λ₂</b>예요.',
        s: {f: 10, v2: 20, back: 0, hide: 0}, fix: 1, ui: {cyc: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => water.claim(m), p: '깊은 곳의 속력은 30 cm/s로 두었어요. 물결의 높이는 키워 그렸고, 경계에서 되돌아오는 물결은 그리지 않았어요.', s: {f: 10, v2: 20, back: 0, hide: 0}, ui: {len: 1}},
      {
        k: '문제', tasks: [
          {
            h: '물결의 파장이 줄었어요.<br>속력은 어떻게 바뀌었을까요?', p: '10 Hz 물결이 깊은 곳에서 얕은 곳으로 들어가면서 파장이 3 cm에서 2 cm가 됐어요.',
            s: {f: 10, v2: 20, back: 0, hide: 1}, show: [], fix: 1, ui: {len: 1}, ask: ['30 → 20 cm/s', '20 → 30 cm/s', '30 cm/s 그대로'], ok: 0, then: m => m.set({hide: 0}),
            yes: '맞았어요.<br>30에서 20 cm/s가 됐어요', yp: '진동수는 두 곳에서 같은 10 Hz예요. 깊은 곳은 10 × 3 = 30, 얕은 곳은 10 × 2 = 20이에요. 속력도 파장도 3 : 2예요.',
            why: ['', '깊은 곳과 얕은 곳이 뒤바뀌었어요. 파장이 3 cm인 곳은 어느 쪽인가요?', '속력이 그대로라면 파장도 그대로여야 해요. 그대로인 것은 다른 값이에요.'],
          },
          {
            h: '진동수를 2배로 높이면<br>깊은 곳의 물결은 어떨까요?', p: '물의 깊이는 그대로예요. 지금은 5 Hz이고 파장은 6 cm예요.',
            s: {f: 5, v2: 20, back: 0, hide: 0}, show: [], fix: 1, ui: {len: 1}, ask: ['속력이 2배가 된다', '파장이 절반이 된다', '둘 다 2배가 된다'], ok: 1, then: m => { m.act = 'f'; m.to({f: 10}); },
            yes: '맞았어요.<br>속력은 30 cm/s 그대로예요', yp: '속력은 매질이 정해요. 1초에 나오는 마루가 두 배라서 파장이 6 cm에서 3 cm로 짧아졌어요. 같은 줄을 빨리 흔들 때도 똑같아요.',
            why: ['빨리 흔든다고 물결이 빨라지지는 않아요. 속력은 물의 깊이가 정했어요.', '', '깊이가 그대로면 속력도 그대로예요. 그럼 마루 사이는 어떻게 될까요?'],
          },
          {
            h: '얕은 곳에서 깊은 곳으로 가면<br>파장은 어떻게 될까요?', p: '이번에는 왼쪽이 얕은 곳이에요. 깊은 곳은 가려 두었어요.',
            s: {f: 10, v2: 20, back: 1, hide: 0}, show: [], lit: [], fix: 1, ui: {len: 1, veil: 1}, ask: ['길어진다', '짧아진다', '그대로다'], ok: 0, after: {veil: 0}, then: m => { m.lit = null; },
            yes: '맞았어요.<br>2 cm에서 3 cm로 길어져요', yp: '넘어가는 순서가 아니라 어느 쪽이 빠른지가 파장을 정해요. 빠른 쪽인 깊은 곳에서 언제나 더 길어요.',
            why: ['', '깊은 곳에서 물결은 더 빨라질까요, 느려질까요? 진동수가 같다는 점도 떠올려 보세요.', '진동수는 그대로지만 깊은 곳에서는 속력이 달라져요.'],
          },
          {
            h: '얕은 곳의 파장을 깊은 곳의<br>절반으로 만들어 보세요', p: '얕은 곳에서의 속력을 바꾸면 돼요. 속력이 느릴수록 더 얕은 곳이에요.',
            s: {f: 10, v2: 24, back: 0, hide: 0}, show: ['l1'], fix: ['f'], ui: {}, btn: '이 속력이에요', ok: m => m.s.v2 === 15, after: {len: 1},
            yes: '맞았어요. 15 cm/s예요', yp: '속력이 30의 절반인 15 cm/s가 되면 파장도 3 cm의 절반인 1.5 cm가 돼요.', no: m => `지금은 얕은 곳의 파장이 ${n2(m.s.v2 / m.s.f)} cm예요. 깊은 곳의 3 cm와 견주어 보세요.`,
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.t = 0;
      m.mem.c = 0;
      m.mem.d = null;
      /* 물결이 이미 끝까지 퍼져 있게 넉넉히 진동한 뒤부터 */
      m.mem.n = 40 + (st.ui && st.ui.stop ? .35 : 0);
      m.mem.n0 = m.mem.n;
    },
    tick(m, e) {
      const {s, ui, mem} = m;
      if (ui.stop) return;
      if (ui.cyc) { mem.c = (mem.c || 0) + e / 2; if (mem.c > 1.8) mem.c = 0; return; }
      const v = SLOW * (ui.duo ? 1.4 : 1), d = e / v;
      if (ui.gate === 2 || ui.tape) { mem.t += d; if (mem.t > 1.22) { mem.t = 0; mem.n = mem.n0; } else mem.n = mem.n0 + min(1, mem.t) * s.f; }
      else mem.n += d * s.f;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = geo(m), {T, X, up, mid, lo, bot, x0, x1, k} = G, cyc = ui.cyc ? min(1, mem.c || 0) : 0, z = small ? .7 : 1.1;
      const n = ui.cyc ? floor(M.waves(T.xb, T)) + 40 + (M.waves(T.xb, T) % 1) + cyc : mem.n || 0;
      ground(g, w, h);
      fromTop(g, G, n, T, s);
      /* 물결을 만드는 막대 */
      const bx = x0 - (small ? 8 : 15), by = sin(TAU * n) * (small ? 2 : 4);
      pen.box(g, bx - (small ? 4 : 7), up - 4, small ? 9 : 16, mid - up + 8, 4, '#5d6b77');
      pen.box(g, bx - (small ? 2 : 4), up - 4, small ? 3 : 5, mid - up + 8, 3, '#8b9aa7');
      if (!ui.tape) { fromSide(g, G, n, T, s, small); pen.box(g, bx - (small ? 4 : 7), lo - (small ? 16 : 28) + by, small ? 9 : 16, small ? 26 : 46, 4, '#5d6b77'); }
      const N = [s.back ? '얕은 곳' : '깊은 곳', s.back ? '깊은 곳' : '얕은 곳'];
      [X(T.xb / 2), X(T.xb * 1.5)].forEach((x, i) => pen.text(g, N[i], x, up - (small ? 12 : 20), fs + (small ? 0 : 1), {w: 600, c: (i === 0) === !s.back ? '#1b5a9e' : '#8a6a1f'}));
      /* 측정선 */
      if (ui.gate) {
        const t = secs(m), v = ui.gate === 2 || ui.tape;
        [[G.A, 'A'], [G.B, 'B']].forEach(([x, q], i) => {
          const c = v ? M.passed(x, mem.n0 / s.f, mem.n0 / s.f + t, s.f, T) : 0, lit = v && M.crests(n, T, max(0, x - .5), x + .5).some(u => u >= x && u - x < .45);
          crest(g, X(x), up - 3, ui.tape ? mid + 3 : bot, '#fff', small ? 5 : 7);
          crest(g, X(x), up - 3, ui.tape ? mid + 3 : bot, lit ? RED : PLACE, small ? 2.6 : 4);
          pen.chip(g, ui.gate === 2 ? `${q} ${c}개` : q, X(x), mid + (small ? 1 : 2), ui.gate === 2 ? fs + (small ? 2 : 6) : fs + 1, {c: lit ? RED : PLACE, W: w});
        });
        if (ui.gate === 2 && !small) pen.chip(g, `${num(t, 1)}초`, X(T.xb), mid + 2, fs + 2, {c: C.soft});
      }
      /* 도착한 때를 적은 띠 */
      if (ui.tape) {
        const t = secs(m), l = x0 + (small ? 14 : 30), r = x1 - (small ? 6 : 10), Y = [mix(lo, bot, small ? .1 : .16), mix(lo, bot, small ? .72 : .74)], H = small ? 20 : 34;
        [[G.A, 'A'], [G.B, 'B']].forEach(([x, q], i) => {
          const y = Y[i];
          pen.box(g, l - (small ? 24 : 44), y - H / 2 - 4, r - l + (small ? 28 : 52), H + 8, 6, '#fff');
          pen.text(g, q, l - (small ? 13 : 24), y, fs + 2, {w: 600, c: PLACE, halo: 0});
          pen.line(g, [[l, y + H / 2 - 2], [r, y + H / 2 - 2]], '#c4d2dd', 1.6);
          const ts = M.passTimes(x, mem.n0 / s.f, mem.n0 / s.f + t, s.f, T).map(u => u - mem.n0 / s.f);
          ts.forEach((u, j) => crest(g, mix(l, r, u), y - H / 2, y + H / 2 - 2, RED, small ? 3 : 5));
          if (i === 1 && ts.length > 4 && !small) { const a = mix(l, r, ts[2]), b = mix(l, r, ts[3]), yy = (Y[0] + Y[1]) / 2; pen.span(g, a, yy, b, yy, PLACE, 2.6, 5); pen.text(g, `${trim(1 / s.f, 2)}초 간격`, b + 12, yy, fs, {al: 'left', c: PLACE, w: 600}); }
        });
        const cx = mix(l, r, t);
        crest(g, cx, Y[0] - H / 2 - 4, Y[1] + H / 2 + 4, 'rgba(63,84,104,.45)', 2);
        if (small) pen.text(g, `간격은 둘 다 ${trim(1 / s.f, 2)}초`, X(T.xb), (Y[0] + Y[1]) / 2, 12.5, {c: PLACE, w: 600});
      }
      /* 번호를 단 마루 */
      if (ui.num) {
        for (const x of M.crests(n, T, .2, T.L - .3)) {
          const id = round(n - M.waves(x, T)), b = id - round(mem.n0) + 12;
          if (abs(id) % 2) continue;
          pen.box(g, X(x) - (small ? 9 : 14), up + (mid - up) * .42 - (small ? 9 : 14), small ? 18 : 28, small ? 18 : 28, 14, '#fff');
          pen.text(g, `${b}`, X(x), up + (mid - up) * .42 + .5, small ? 11.5 : 15, {w: 600, c: WAVE, halo: 0});
        }
      }
      /* 이웃한 두 마루를 따라간다 */
      if (ui.duo) {
        const wv = id => n - id, W0 = M.waves(T.L * .06, T);
        if (mem.d == null || M.waveX(wv(mem.d + 1), T) > T.L * .8) mem.d = floor(n - W0 - 1);
        const a = M.waveX(wv(mem.d + 1), T), b = M.waveX(wv(mem.d), T), y = up + (mid - up) * .4;
        [[b, '앞'], [a, '뒤']].forEach(([x, t]) => {
          crest(g, X(x), up, mid, LAM, small ? 4 : 7);
          pen.dot(g, X(x), lo - (small ? 4.5 : 9), small ? 5 : 8, '#fff');
          pen.dot(g, X(x), lo - (small ? 4.5 : 9), small ? 3.6 : 6, LAM);
          const v = x < T.xb ? T.l1 * s.f : T.l2 * s.f;
          pen.arrow(g, X(x), mid - (small ? 13 : 24), X(x) + v * (small ? 1.05 : 2.3) * (t === '앞' ? 1 : .98), mid - (small ? 13 : 24), C.plum, small ? 3.4 : 5.5);
        });
        pen.chip(g, `${trim(b - a, 1)} cm`, X((a + b) / 2), y, fs + (small ? 0 : 1), {c: LAMT, W: w});
        if (!small) { pen.span(g, X(a), y - 28, X(b), y - 28, LAM, 3, 6); pen.text(g, '보라 화살표: 마루의 속력', x1, bot + 0 - 14, 14, {al: 'right', c: C.plum, hc: 'rgba(255,255,255,.8)'}); }
      }
      /* 한 주기에 간 거리 */
      if (ui.cyc) {
        const y = up + (mid - up) * .3, a0 = T.xb - T.l1, a1 = a0 + T.l1 * cyc, b1 = T.xb + T.l2 * cyc, y2 = up + (mid - up) * .74;
        for (const x of [a0, T.xb, T.xb + T.l2]) pen.line(g, [[X(x), up], [X(x), mid]], 'rgba(179,79,5,.55)', 1.8, [4, 4]);
        [[a0, a1, y, T.l1], [T.xb, b1, y2, T.l2]].forEach(([p, q, yy, l]) => {
          crest(g, X(q), up, mid, LAM, small ? 3.6 : 6);
          if (cyc > .05) pen.arrow(g, X(p), yy, X(q), yy, C.plum, small ? 4.4 : 7);
          pen.chip(g, `${num(l * cyc, 1)} cm`, X(p) + (l === T.l1 ? -(small ? 8 : 12) : T.l2 * k + (small ? 8 : 12)), yy, fs + (small ? 0 : 1), {al: l === T.l1 ? 'right' : 'left', c: C.plum, W: w});
        });
        pen.chip(g, `${num(cyc / s.f, 2)}초 지남`, X(T.xb), mid + (small ? 1 : 4), fs + (small ? 0 : 1), {c: PLACE});
      }
      /* 양쪽의 파장 */
      if (ui.len) {
        const y = mix(up, mid, small ? .34 : .4);
        [[0, T.xb, T.l1], [T.xb, T.L, T.l2]].forEach(([a, b, l], i) => {
          if (i && ui.veil) return;
          const c = (a + b) / 2 - l / 2, pick = o => M.crests(n + o, T, a, b).filter(x => x + l <= b + 1e-6).sort((u, v) => abs(u - c) - abs(v - c))[0], p = pick(0) ?? pick(.5);
          if (p == null) return;
          for (const x of [p, p + l]) pen.line(g, [[X(x), up], [X(x), mid]], LAM, 1.8, [3, 4]);
          gauge(g, m, X(p), X(p + l), y, `${n2(l)} cm`);
        });
      }
      if (ui.veil) { pen.box(g, X(T.xb), up - 2, x1 - X(T.xb) + 2, bot - up + 4, 6, '#cfdbe5'); pen.text(g, '여기는 어떻게 될까요?', (X(T.xb) + x1) / 2, (up + bot) / 2, fs, {c: C.soft, halo: 0}); }
      if (!small && !ui.tape) { pen.text(g, '위에서 본 모습', x0 + 4, up + 16, 14, {al: 'left', c: '#1b5a9e', hc: 'rgba(255,255,255,.6)'}); pen.text(g, '옆에서 본 모습', x0 + 8, bot - 14, 14, {al: 'left', c: '#174a80', hc: 'rgba(255,255,255,.55)'}); }
    },
  };

  /* ── 2. 소리·줄·빛: 넘어가면 속력이 바뀌는 만큼 파장도 바뀐다 ── */
  const KIND = [
    {n: '소리', v: 1500 / 340, a: '공기', b: '물', e: '340 m/s에서 1500 m/s로'},
    {n: '줄', v: 1.5, a: '굵은 줄', b: '가는 줄', e: '2 m/s에서 3 m/s로'},
    {n: '빛', v: 1 / 1.33, a: '공기', b: '물', e: '물의 굴절률 1.33으로 나눠요'},
  ];
  const RACE = [['공기', 343, '#e3eef7', '#7d9cb8'], ['헬륨', 970, '#efe6f6', '#a487c2'], ['물', 1500, '#bcdcf1', '#2f7fd0'], ['철', 5100, '#c3ccd4', '#5d6b77']];
  const seed = Array.from({length: 1500}, (_, i) => { const a = sin(i * 12.9898) * 43758.5453, b = sin(i * 78.233 + 4) * 12543.123; return [a - floor(a), b - floor(b)]; });
  const field = m => {
    const {w, A, small, s} = m, q = KIND[s.kind], x0 = A.x0 + (small ? 44 : 84), W = w - x0, xb = W * (s.kind ? .5 : .32), l1 = s.kind ? (small ? [0, 66, 74] : [0, 140, 160])[s.kind] : min(64, W * .68 / 1.6 / q.v), H = A.y1 - A.y0;
    return {x0, W, T: {xb, l1, l2: l1 * q.v}, yc: A.y0 + H * .5, y0: A.y0 + H * (small ? .2 : .2), y1: A.y0 + H * (small ? .76 : .76)};
  };
  const fist = (g, x, y, h, z) => {
    const e = x - 38 * z, f = max(h + 20, y + 110 * z);
    pen.line(g, [[x - 5 * z, y + 8 * z], [e, f]], '#f0c8a4', 24 * z);
    pen.line(g, [[mix(x, e, .42), mix(y, f, .42)], [e, f]], '#2f7fd0', 36 * z, [1e4]);
    pen.box(g, x - 19 * z, y - 15 * z, 35 * z, 31 * z, 12 * z, '#d9a57d');
    pen.box(g, x - 18 * z, y - 14 * z, 33 * z, 29 * z, 11 * z, '#f0c8a4');
    for (const a of [-7, 0, 7]) pen.line(g, [[x + 3 * z, y + a * z], [x + 13 * z, y + a * z]], '#d9a57d', 1.8 * z);
  };
  const others = {
    k: '소리·줄·빛', nick: '소리와 줄과 빛', s: {kind: 0}, b: {kind: 0}, act: 'kind', cols: '1.05fr 1.2fr 1.1fr',
    n: {
      kind: {i: 1, at: [0, .5], n: '경계를 넘는 파동', opts: KIND.map(k => k.n), c: WAVE},
      v: {at: [1, 0], n: '속력', u: '배', d: 1, c: C.plum, f: s => KIND[s.kind].v, fmt: n2x, tag: s => (KIND[s.kind].v > 1 ? '빨라져요' : '느려져요'), e: s => KIND[s.kind].e},
      fr: {at: [1, 1], n: '진동수', c: C.blue, f: () => 1, fmt: () => '그대로', tag: () => '', e: () => '파원이 정한 값이에요', plain: 1},
      lam: {at: [2, .5], n: '파장', u: '배', d: 1, c: LAM, t: LAMT, f: s => KIND[s.kind].v, fmt: n2x, tag: s => (KIND[s.kind].v > 1 ? '길어져요' : '짧아져요'), e: () => '속력과 같은 비로 바뀌어요'},
    },
    l: [['kind', 'v'], ['kind', 'fr'], ['v', 'lam'], ['fr', 'lam']],
    claim: ({s}) => ['소리는 물에서 빨라져서<br>파장이 길어져요', '가는 줄에서 빨라져서<br>파장이 길어져요', '빛은 물에서 느려져서<br>파장이 짧아져요'][s.kind],
    steps: [
      {
        k: '예상', h: '소리가 공기에서 물로 들어가면<br>파장은 어떻게 될까요?', p: '얕은 곳에 들어간 물결은 느려져서 파장이 짧아졌어요. 소리는 물속에서 더 빠를까요, 느릴까요?',
        s: {kind: 0}, show: [], fix: 1, ui: {veil: 1}, ask: ['길어진다', '짧아진다'], ok: 0,
        a: {
          h: '물에서 약 4.4배 빨라져서<br>파장도 4.4배가 돼요', ui: {len: 1},
          p: ['맞아요. 진동수가 그대로라서 빨라진 만큼 마루 사이, 곧 밀과 밀 사이가 벌어져요.', '물결처럼 느려질 것 같지요. 소리는 물에서 오히려 훨씬 빨라요. 진동수가 그대로라서 빨라진 만큼 밀과 밀 사이가 벌어져요.'],
        },
        go: '소리는 어디서 빠를까요?',
      },
      {
        k: '소리의 속력', h: '소리는 대체로<br>고체에서 가장 빨라요', p: '고체, 액체, 기체 순으로 빨라요. 같은 공기라도 따뜻하면 더 빨라서 0 °C에서는 331 m/s, 20 °C에서는 343 m/s예요. 헬륨처럼 가벼운 기체에서도 빨라요.',
        s: {kind: 0}, show: [], lit: [], fix: 1, ui: {race: 1},
      },
      {
        k: '줄', h: '가는 줄로 넘어가면<br>빨라져서 파장이 길어져요', p: '재질이 같고 똑같이 팽팽하면 가는 줄이 가벼워서 파동이 더 빨라요. 매듭은 양쪽 줄과 함께 흔들려서 진동수가 같아요.',
        s: {kind: 1}, fix: 1, ui: {len: 1},
      },
      {
        k: '빛', h: '빛은 소리와 반대로<br>물에서 느려져요', p: '빛은 굴절률이 큰 물질일수록 느려요. 물의 굴절률은 1.33이라 속력도 파장도 1/1.33, 약 0.75배가 돼요. 색은 진동수가 정하니 그대로예요.',
        s: {kind: 2}, fix: 1, ui: {len: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => others.claim(m), p: '어느 파동이든 경계를 넘을 때 진동수는 그대로이고, 속력이 바뀐 만큼 파장이 바뀌어요.', s: {kind: 0}, ui: {len: 1}},
      {
        k: '문제', tasks: [
          {
            h: '음파가 물로 들어갈 때<br>바르게 짝지은 것은?', p: '공기에서 물로 들어가요. 진동수, 속력, 파장이 어떻게 되는지 골라 보세요.',
            s: {kind: 0}, show: [], lit: [], fix: 1, ui: {veil: 1}, ask: ['진동수 그대로, 속력과 파장은 커진다', '속력은 커지고 파장은 작아진다', '진동수도 속력도 파장도 커진다'], ok: 0, after: {veil: 0, len: 1}, then: m => { m.lit = null; },
            yes: '맞았어요.<br>그대로인 것은 진동수예요', yp: '물에서 소리는 약 4.4배 빨라요. 진동수가 같으니 파장도 약 4.4배로 길어져요.',
            why: ['', '진동수가 그대로일 때 속력이 커지면 한 주기에 가는 거리는 어떻게 될까요?', '경계에 밀한 곳이 하나 오면 하나가 나가요. 1초에 지나가는 수가 달라질까요?'],
          },
          {
            h: '파장이 600 nm인 빛이 유리로<br>들어가면 파장은 얼마일까요?', p: '유리의 굴절률은 1.5라서 빛의 속력이 1/1.5배로 줄어요.',
            s: {kind: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {glass: 1, veil: 1, len: 1}, ask: ['400 nm', '600 nm', '900 nm'], ok: 0, after: {veil: 0},
            yes: '맞았어요. 400 nm예요', yp: '속력이 1/1.5배가 되면 파장도 1/1.5배예요. 600 ÷ 1.5 = 400이에요.',
            why: ['', '그대로인 것은 진동수예요. 속력이 줄면 한 주기에 가는 거리도 달라져요.', '굴절률을 곱했어요. 유리에서 빛은 빨라질까요, 느려질까요?'],
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.n = 40;
      m.mem.r = 0;
    },
    tick(m, e) { m.mem.n += e * .55; m.mem.r += e / 3.2; if (m.mem.r > 1.7) m.mem.r = 0; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = field(m), {x0, W, T, yc, y0, y1} = G, n = mem.n || 40, z = small ? .7 : 1.1, X = x => x0 + x, xb = X(T.xb);
      if (ui.glass) T.l2 = T.l1 / 1.5;
      ground(g, w, h);
      if (ui.race) {
        /* 같은 시간 동안 간 거리 */
        const t = min(1, mem.r), l = A.x0 + (small ? 52 : 74), r = w - (small ? 14 : 30), Y = i => mix(A.y0 + (small ? 26 : 60), A.y1 - (small ? 26 : 56), i / 3), H = small ? 26 : 46;
        RACE.forEach(([t0, v, bg, c], i) => {
          const y = Y(i), x = l + (r - l) * v / 5100 * t;
          pen.box(g, l, y - H / 2, r - l, H, H * .3, bg);
          g.save();
          g.beginPath();
          g.roundRect(l, y - H / 2, r - l, H, H * .3);
          g.clip();
          pen.box(g, l, y - H / 2, x - l, H, 0, c + '55');
          for (let j = 0; j < 4; j++) crest(g, x - j * (small ? 4 : 7), y - H / 2, y + H / 2, c, (small ? 2.6 : 4.4) - j * .6);
          g.restore();
          pen.text(g, t0, l - (small ? 9 : 16), y, fs + (small ? 0 : 1), {al: 'right', w: 600});
          const far = x > l + (r - l) * .6;
          pen.chip(g, `${t < 1 ? round(v * t / 10) * 10 : v} m`, far ? x - (small ? 20 : 34) : x + (small ? 6 : 12), y, fs, {al: far ? 'right' : 'left', c: i === 1 ? '#7a5a9e' : i === 3 ? '#3d4a56' : i ? WAVE : '#4d6b85', W: w});
        });
        pen.text(g, small ? '1초 동안 간 거리' : '1초 동안 소리가 간 거리', r, A.y1 - (small ? 6 : 18), small ? 12.5 : 14, {al: 'right', c: C.soft, halo: 0});
        return;
      }
      const u = x => n - M.waves(x, T), names = ui.glass ? ['공기', '유리'] : [KIND[s.kind].a, KIND[s.kind].b];
      let yl = y1 + (small ? 12 : 26);
      if (s.kind !== 1) {
        pen.box(g, xb, y0, w - xb + 12, y1 - y0, 0, ui.glass ? '#cfe6e2' : s.kind ? '#b9dbf0' : '#a9d0ea');
        pen.fade(g, xb, y0, w - xb + 12, y1 - y0, 'rgba(255,255,255,.25)', 'rgba(31,105,180,.16)');
        crest(g, xb, y0 - 4, y1 + 4, ui.glass ? '#8fbdb4' : '#7f9db8', small ? 3 : 5);
      }
      if (s.kind === 0) {
        /* 소리: 알갱이의 촘촘함 */
        const draw = (a, b, l, cc, r, col) => {
          const nx = ceil((b - a) / cc) + 2, ny = floor((y1 - y0 - 10) / cc);
          g.beginPath();
          for (let i = 0, j = 0; i < nx; i++) for (let q = 0; q < ny; q++, j++) {
            const [p, v] = seed[j % 1500], x = a + (i + p - 1) * cc, d = l * .12 * sin(TAU * u(clamp(x, 0, W))), px = X(x + d), py = y0 + 5 + (q + v) * cc;
            if (x + d < a + 3 || x + d > b - 3) continue;
            g.moveTo(px + r, py);
            g.arc(px, py, r, 0, 7);
          }
          g.fillStyle = col;
          g.fill();
        };
        /* 밀한 곳을 옅게 칠해서 짧은 파장도 보이게 한다 */
        const bands = (a, b, l, c) => { const N = max(8, round((b - a) / 3)), q = g.createLinearGradient(X(a), 0, X(b), 0); for (let i = 0; i <= N; i++) q.addColorStop(i / N, `rgba(${c},${.34 * max(0, cos(TAU * u(mix(a + .01, b - .01, i / N)))) ** 2})`); g.fillStyle = q; g.fillRect(X(a), y0 + 3, X(b) - X(a), y1 - y0 - 6); };
        bands(0, T.xb, T.l1, '47,127,208');
        if (!ui.veil) bands(T.xb, W + 20, T.l2, '16,70,130');
        draw(0, T.xb, T.l1, small ? 6 : 8.6, small ? 1.3 : 2, '#4d86bf');
        if (!ui.veil) draw(T.xb, W + 20, T.l2, small ? 6.6 : 10, small ? 1.6 : 2.5, '#1f5f9f');
        const H = min(y1 - y0, small ? 86 : 160), d = sin(TAU * n) * 4 * z, q = x0 - 6 * z;
        pen.box(g, q - 46 * z, yc - H / 2, 42 * z, H, 6, '#46525d');
        pen.box(g, q - 41 * z, yc - H / 2 + 5, 32 * z, H - 10, 4, '#5d6b77');
        pen.area(g, [[q - 20 * z + d, yc - H * .14], [q + d, yc - H * .36], [q + d, yc + H * .36], [q - 20 * z + d, yc + H * .14]], '#8fb1ea');
      } else if (s.kind === 1) {
        const a = small ? 24 : 46, y = x => yc - a * cos(TAU * u(x)), part = (p, q) => Array.from({length: 121}, (_, i) => { const x = mix(p, q, i / 120); return [X(x), y(x)]; });
        pen.line(g, [[x0, yc], [w, yc]], '#9db1c2', 1.4, [6, 6]);
        const L = part(0, T.xb), R = part(T.xb, W + 6);
        pen.line(g, R, '#8a5f2c', small ? 4.4 : 6.6);
        pen.line(g, R, '#dcb77c', small ? 2.6 : 4);
        pen.line(g, L, '#7a5324', small ? 10 : 15);
        pen.line(g, L, '#c9984f', small ? 7 : 11);
        for (let x = 6; x < T.xb; x += small ? 9 : 13) pen.line(g, [[X(x) - 3 * z, y(x) - 5 * z], [X(x) + 3 * z, y(x) + 5 * z]], 'rgba(110,72,28,.6)', 1.6 * z);
        const k = y(T.xb);
        pen.dot(g, xb, k, 11 * z, '#7a5324');
        pen.dot(g, xb - z, k - z, 8 * z, '#d3a663');
        pen.line(g, [[xb - 7 * z, k + 5 * z], [xb + 5 * z, k - 7 * z]], '#7a5324', 2 * z);
        fist(g, x0, y(0), h, z);
        yl = yc + a + (small ? 22 : 44);
      } else {
        const a = small ? 20 : 38, S = Array.from({length: 261}, (_, i) => { const x = (W + 6) * i / 260; return [X(x), yc - a * cos(TAU * u(x))]; });
        pen.box(g, x0, yc - a - 8, W + 10, a * 2 + 16, 10, 'rgba(255,214,160,.38)');
        pen.line(g, S, 'rgba(229,84,40,.28)', small ? 9 : 15);
        pen.line(g, S, '#dd4a20', small ? 3 : 4.6);
        /* 손전등 */
        pen.box(g, x0 - 62 * z, yc - 15 * z, 44 * z, 30 * z, 5 * z, '#46525d');
        pen.area(g, [[x0 - 20 * z, yc - 15 * z], [x0 - 2 * z, yc - 26 * z], [x0 - 2 * z, yc + 26 * z], [x0 - 20 * z, yc + 15 * z]], '#5d6b77');
        pen.box(g, x0 - 4 * z, yc - 26 * z, 6 * z, 52 * z, 2, '#ffd9a0');
        pen.box(g, x0 - 48 * z, yc - 19 * z, 14 * z, 5 * z, 2, '#d9640c');
      }
      if (ui.veil) { pen.box(g, xb, y0, w - xb + 12, y1 - y0, 0, ui.glass ? '#d3e9e5' : '#a9d0ea'); pen.text(g, ui.glass ? (small ? '유리 속에서는?' : '유리 속에서는 어떻게 될까요?') : '물속에서는 어떻게 될까요?', (xb + w) / 2, yc, fs, {c: '#174a80', halo: 0}); }
      const top = s.kind === 1 ? yc - (small ? 24 : 46) - (small ? 24 : 46) : y0 - (small ? 13 : 22);
      pen.text(g, names[0], (x0 + xb) / 2, top, fs + (small ? 0 : 1), {w: 600, c: PLACE});
      pen.text(g, names[1], (xb + w) / 2, top, fs + (small ? 0 : 1), {w: 600, c: s.kind === 1 ? '#8a5f2c' : ui.glass ? '#2f7a6c' : '#1b5a9e'});
      if (ui.len) {
        [[0, T.xb, T.l1], [T.xb, W - 6, T.l2]].forEach(([a, b, l], i) => {
          if (i && ui.veil) return;
          const c = (a + b) / 2 - l / 2, pick = o => M.crests(n + o, T, a, b).filter(x => x + l <= b + 1).sort((q, v) => abs(q - c) - abs(v - c))[0], p = pick(0) ?? pick(.5);
          if (p == null) return;
          for (const x of [p, p + l]) pen.line(g, [[X(x), s.kind === 1 ? yc : s.kind ? yc - (small ? 20 : 38) : y0 + 4], [X(x), yl]], LAM, 1.8, [3, 4]);
          gauge(g, m, X(p), X(p + l), yl, ui.glass ? (i ? '400 nm' : '600 nm') : i ? `${n2x(KIND[s.kind].v)}배` : '파장');
        });
      }
    },
  };
  function n2x(v) { return v > 1 ? trim(v, 1) : trim(v, 2); }

  Flow.add('III1-03', {parts: [water, others]});
})();
