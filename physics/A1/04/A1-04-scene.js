/* A1-04 한계 조건과 연결된 강체: 호수 위 널빤지를 걷는 학생, 모래주머니를 묶은 널빤지 위의 페인트공. 계산은 A1-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A1_04;
  const {min, max, abs, round, PI, sin, cos, hypot} = Math, RAD = PI / 180;
  const INK = '#3a4a58', WT = '#46596a', AC = '#1f7f4c', BC = C.blue, TC = C.red, WHO = C.orange;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const board = (g, x0, x1, y, t, small) => {
    pen.box(g, x0, y, x1 - x0, t, 3, '#b67d43');
    pen.box(g, x0, y, x1 - x0, t * .34, 3, 'rgba(255,255,255,.3)');
    for (let i = 1; i < 4; i++) pen.line(g, [[mix(x0, x1, i / 4), y + 2], [mix(x0, x1, i / 4), y + t - 1]], 'rgba(90,55,20,.35)', 1.4);
  };
  /* 사람. 발끝이 원점, 키 150. step 은 걸음의 위상, sway 는 두 팔의 흔들림 */
  const LOOK = {
    kid: {top: '#f08a2c', top2: '#d9731a', leg: '#3f6fa5', leg2: '#33598a', skin: '#f2c9a4', hair: '#4a3527'},
    man: {top: '#fbfbf7', top2: '#e4e6e2', leg: '#fbfbf7', leg2: '#dfe3e2', skin: '#eec09a', hair: '#3f86c4'},
  };
  const person = (g, x, y, z, who, step, o = {}) => at(g, x, y, o.a || 0, z, () => {
    const c = LOOK[who], s = sin(step) * (o.still ? 0 : 1), leg = (q, col) => { const f = [q * 19, -4 - max(0, cos(step) * q > 0 ? abs(cos(step)) * 7 * abs(s) : 0)], k = [q * 11 + 4, -34]; pen.line(g, [[0, -66], k, f], col, 15); pen.line(g, [[f[0] - 4, f[1]], [f[0] + 11, f[1]]], '#4a3b30', 9); };
    const sw = o.sway || 0;
    if (who === 'kid') pen.line(g, [[0, -106], [-30, -100 - sw * 9], [-54, -112 - sw * 16]], c.top2, 10);
    leg(o.still ? -.5 : -s, c.leg2);
    leg(o.still ? .5 : s, c.leg);
    pen.box(g, -17, -118, 34, 58, 13, c.top);
    if (who === 'kid') { pen.line(g, [[-15, -98], [15, -98]], '#fff3d6', 4); pen.line(g, [[-15, -82], [15, -82]], '#fff3d6', 4); pen.line(g, [[2, -116], [2, -64]], '#b95e12', 2); }
    else { pen.line(g, [[-15, -84], [15, -84]], '#ccd2d0', 2.5); for (const [a, b, d] of [[-7, -100, '#3f86c4'], [8, -74, '#e0a63a'], [-5, -70, '#d6503a']]) pen.dot(g, a, b, 3, d); }
    pen.dot(g, 3, -135, 17, c.skin);
    g.beginPath();
    g.arc(1, -138, 18, PI * .92, PI * 1.98);
    g.fillStyle = c.hair;
    g.fill();
    if (who === 'man') pen.line(g, [[2, -139], [27, -138]], c.hair, 5);
    pen.dot(g, 12, -133, 2.3, '#33292a');
    if (o.wow) pen.dot(g, 13, -124, 3.4, '#a0563c'); else pen.line(g, [[8, -125], [14, -126]], '#a0563c', 2.4);
    if (who === 'kid') { pen.line(g, [[0, -106], [30, -102 + sw * 9], [54, -112 + sw * 16]], c.top, 10); pen.dot(g, 56, -113 + sw * 16, 5.5, c.skin); pen.dot(g, -56, -113 - sw * 16, 5.5, c.skin); }
    else {
      /* 긴 롤러 */
      pen.line(g, [[2, -106], [22, -86], [38, -100]], '#eceeea', 11);
      pen.line(g, [[30, -80], [58, -168]], '#8c99a3', 4);
      pen.box(g, 47, -186, 26, 15, 5, '#f0a63e');
      pen.dot(g, 38, -101, 6, c.skin);
    }
  });

  /* ── 1. 호수 위의 널빤지 ── */
  const P1 = s => ({Lb: 4, a: 0, b: 3, W: 200, w: s.w}), N1 = s => M.supports(P1(s), s.x), LIM1 = s => M.xMax(P1(s)), over = s => s.x > LIM1(s) + 1e-6;
  const A1 = s => { const v = N1(s).NA; return abs(v) < 1e-6 ? 0 : v; };
  const geo1 = m => { const {w, h, A, small} = m, k = min((w - A.x0 - (small ? 10 : 30)) / 5.35, small ? 74 : 148), x0 = A.x0 + (w - A.x0 - 5.35 * k) / 2 + k * .62, yw = h - (small ? 26 : 56), y = yw - k * .82; return {k, x0, yw, y, t: small ? 8 : 14, X: v => x0 + v * k, z: k * 1.42 / 150}; };
  const lake = (g, w, h, yw, small, t) => {
    pen.fade(g, 0, 0, w, h, '#d9ecfa', '#fdf7ea');
    const z = small ? .5 : 1, yh = yw - (small ? 16 : 34);
    g.fillStyle = '#cfe0ea';
    g.beginPath();
    g.moveTo(0, yh - 60 * z);
    for (const [a, b] of [[.12, 120], [.25, 62], [.42, 138], [.58, 70], [.74, 112], [.88, 52], [1, 92]]) g.lineTo(w * a, yh - b * z);
    g.lineTo(w, yh);
    g.lineTo(0, yh);
    g.fill();
    g.fillStyle = '#b9d3bd';
    g.beginPath();
    g.moveTo(0, yh);
    for (let x = 0; x <= w + 20; x += 20 * z) g.lineTo(x, yh - (16 + 7 * sin(x / (31 * z)) + 6 * sin(x / (13 * z) + 2)) * z);
    g.lineTo(w, yh);
    g.fill();
    pen.fade(g, 0, yh, w, h - yh, '#a9d6ec', '#7fbbdc');
    for (let i = 0; i < 9; i++) { const y = yh + (h - yh) * (.12 + i * .1), x = (i * 211 + t * 9 * (i % 2 ? 1 : -1)) % w; pen.line(g, [[(x + w) % w, y], [(x + w) % w + (30 + i * 5) * z, y]], 'rgba(255,255,255,.5)', small ? 1.4 : 2.4); }
  };
  const pier = (g, m, G) => {
    /* 왼쪽 선착장, 오른쪽 말뚝 B */
    const {X, y, t, k, yw} = G, {h, small, A} = m, L = small ? 0 : max(A.x0 - 40, X(-.75)), z = small ? .5 : 1, top = y + t + (small ? 11 : 21);
    for (const p of [X(-.5), X(-.02)]) pen.box(g, p - 8 * z, top, 16 * z, h - top, 2, '#8d6b45');
    pen.box(g, L, top, X(.2) - L, 15 * z, 3, '#a9814f');
    pen.box(g, L, top, X(.2) - L, 5 * z, 3, '#c79e68');
    pen.box(g, X(3) - 11 * z, top, 22 * z, h - top, 3, '#8d6b45');
    pen.box(g, X(3) - 11 * z, top, 7 * z, h - top, 3, '#a9814f');
    pen.box(g, X(3) - 24 * z, top - 1, 48 * z, 10 * z, 3, '#a9814f');
    for (const [v, c, n] of [[0, AC, 'A'], [3, BC, 'B']]) { pen.area(g, [[X(v), y + t], [X(v) - 15 * z, top], [X(v) + 15 * z, top]], c); pen.text(g, n, X(v) + (v ? 1 : -1) * 32 * z, top - 9 * z, small ? 12 : 17, {c, w: 600}); }
  };
  const FALLT = .5;
  const walkTick = (m, e, lim, pace, start) => {
    /* mem.x 가 s.x 까지 걸어간다. 한계를 넘으면 f(넘어간 뒤의 시간)가 흐른다 */
    const q = m.mem, {s, ui} = m, wait = ui.wait === 1 || (ui.flag && ui.wait !== 0), goal = wait ? start : s.x;
    if (q.x == null) q.x = goal;
    if (still || m.hold === 'x') { q.x = goal; q.v = 0; } else if (!(q.f > 0)) { const d = clamp(goal - q.x, -pace * e, pace * e); q.x += d; q.v = d / max(e, 1e-6); q.st = (q.st || 0) + abs(d) * 5.2; }
    const bad = lim(q.x);
    if (bad && (goal === q.x || lim(goal))) { q.f = still ? 9 : (q.f || 0) + e; q.d = bad; } else if (q.f > 0) q.f = max(0, min(q.f, .6) - e * 1.6);
    if (ui.loop && q.f > 4) { q.f = 0; q.x = ui.loop; }
  };
  const walk = {
    k: '걷기', nick: '호수 위의 널빤지',
    s: {x: 1, w: 400}, b: {x: 1, w: 400}, act: 'x', cols: '1.1fr 1.15fr 1fr',
    n: {
      x: {i: 1, at: [0, 0], n: 'A에서 학생까지', u: 'm', d: 1, min: 0, max: 4, step: .1, c: WHO, t: C.orangeT},
      w: {i: 1, at: [0, 1], n: '학생의 무게', u: 'N', min: 200, max: 800, step: 50, x0: 200, c: WT},
      A: {at: [1, 0], n: 'A가 받치는 힘', u: 'N', c: AC, f: s => max(0, A1(s)), fmt: x => trim(x, 0), e: s => (over(s) ? `식의 답은 −${trim(-A1(s), 0)} N` : `(200 × 1 + ${num(s.w)} × ${tint(C.orangeT, `(3 − ${num(s.x, 1)})`)}) ÷ 3`), lo: () => 0},
      B: {at: [1, 1], n: 'B가 받치는 힘', u: 'N', c: BC, f: s => min(N1(s).NB, 200 + s.w), fmt: x => trim(x, 0), e: s => (over(s) ? '혼자서는 못 버텨요' : `${num(200 + s.w)} − ${tint(AC, trim(A1(s), 0))}`), lo: () => 0},
      S: {at: [2, .5], n: '널빤지는', c: INK, f: s => (over(s) ? 1 : 0), fmt: x => (x ? '넘어가요' : '버텨요'), plain: 1, e: s => (over(s) ? 'A에서 떨어졌어요' : A1(s) < .5 ? '막 떨어지려는 순간' : 'A와 B에 모두 닿아 있어요')},
    },
    l: [['x', 'A', '걸어갈수록 줄어요'], ['x', 'B'], ['w', 'A'], ['w', 'B'], ['A', 'S', '0이 되면 한계예요'], ['B', 'S']],
    claim({s}) { return over(s) ? `${trim(LIM1(s), 2)} m를 지나서<br>널빤지가 넘어가요` : A1(s) < .5 ? 'A가 받치는 힘이 0,<br>여기가 한계예요' : `A가 아직 ${trim(A1(s), 0)} N으로<br>받치고 있어요`; },
    steps: [
      {
        k: '예상', h: '널빤지 끝까지 걸어가도<br>괜찮을까요?', p: '길이 4 m, 무게 200 N인 널빤지를 받침대 A와 B에 올려만 두었어요. B는 A에서 3 m 떨어져 있고, 학생의 무게는 400 N이에요.',
        s: {x: 4, w: 400}, show: [], lit: ['w', 'A', 'B'], fix: 1, ui: {nt: 1, wait: 1}, ask: ['끝까지 괜찮다', 'B를 조금 지나 넘어간다', 'B에 닿자마자 넘어간다'], ok: 1,
        a: {h: 'B를 지나 0.5 m 더 가면<br>널빤지가 넘어가요', p: ['끝에 닿기 전에 널빤지가 기울었어요. 왜 하필 3.5 m일까요?', '맞아요. B를 지났는데도 조금은 버텼어요. 왜 하필 3.5 m일까요?', 'B를 지나도 조금은 버텨요. 왜 하필 3.5 m일까요?'], show: [], ui: {nt: 1, mark: 1, loop: 1}},
        go: '왜 3.5 m일까요?',
      },
      {
        k: '나눠 받기', h: '걸어갈수록<br>A는 가벼워지고 B는 무거워져요', p: '두 받침대가 널빤지와 학생의 무게 600 N을 나눠 받쳐요. 학생이 0.5 m에서 2 m로 가면 A는 400 N에서 200 N으로 줄어요. 합은 늘 600 N이에요.',
        s: {x: 2, w: 400}, b: {x: .5, w: 400}, fix: ['w'], ui: {N: 1, k: 1},
      },
      {
        k: '한계', h: 'A가 받치는 힘이 0이 되는 곳,<br>여기가 한계예요', p: '3.5 m에 서면 B 혼자 600 N을 모두 받쳐요. A는 닿아 있을 뿐 힘을 주지 않아요. <b>막 떨어지려는 순간</b>은 받치는 힘이 0인 순간이에요.',
        s: {x: 3.5, w: 400}, b: {x: 2, w: 400}, fix: 1, ui: {N: 1, mark: 1, nt: 1},
      },
      {
        k: '돌림힘', h: 'B를 축으로 보면<br>두 무게가 딱 비겨요', p: '널빤지의 무게는 가운데에 걸려서 200 N × 1 m로 왼쪽을 눌러요. 학생은 400 N × 0.5 m로 오른쪽을 눌러요. 둘이 200 N·m로 같아서 A의 도움이 필요 없어요.',
        s: {x: 3.5, w: 400}, show: ['A'], lit: ['x', 'w', 'A'], fix: 1, ui: {arms: 1, nt: 1},
      },
      {
        k: '음수', h: '답이 음수로 나오면<br>이미 넘어간 뒤예요', p: '끝에 섰다고 치고 식을 풀면 A의 힘은 −67 N이에요. A가 아래로 잡아당겨야 한다는 뜻인데, 올려만 둔 받침대는 밀기만 할 수 있어요.',
        s: {x: 4, w: 400}, b: {x: 3.5, w: 400}, fix: 1, ui: {loop: 2.6, mark: 1, nt: 1},
      },
      {
        k: '무게중심', h: '합친 무게중심이<br>B 위에 오는 순간과 같아요', p: '널빤지와 학생을 한 덩어리로 보면 무게중심은 (200 × 2 + 400 × 3.5) ÷ 600 = 3 m예요. 두 받침대 사이에 있을 때만 버틸 수 있어요.',
        s: {x: 3.5, w: 400}, show: ['S'], lit: ['x', 'w', 'S'], fix: 1, ui: {G: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => walk.claim(m), p: '학생을 끌어 옮기고 무게도 바꿔 보세요. <b>막 떨어지려는 순간 → 받치는 힘 = 0</b>', s: {x: 2, w: 400}, b: {x: 2, w: 400}, ui: {N: 1, k: 1, G: 2}},
      {
        k: '문제', tasks: [
          {
            h: '500 N인 학생은<br>어디까지 갈 수 있을까요?', p: '널빤지는 그대로 200 N이에요. 깃발을 끌어 가장 먼 곳에 꽂고, 걸어가 보세요.',
            s: {x: 2.5, w: 500}, b: {x: 2.5, w: 500}, show: [], fix: ['w'], ui: {flag: 1, k: 2}, btn: '걸어가기', throw: () => 3.6, after: {flag: 0, k: 0, N: 1, mark: 1},
            ok: m => abs(m.s.x - 3.4) < .04, yes: '맞았어요. 3.4 m예요', yp: 'B를 축으로 200 N × 1 m = 500 N × 0.4 m예요. 무거운 사람일수록 B를 지나 멀리 가지 못해요.',
            no: ({s}) => (over(s) ? '널빤지가 넘어갔어요. B를 축으로 두 무게의 돌림힘을 견줘 보세요.' : `A가 아직 ${trim(A1(s), 0)} N을 받치고 있어요. 더 갈 수 있어요.`),
          },
          {
            h: '넘어가지 않고<br>걸을 수 있는 곳은 어디일까요?', p: '길이 6 m인 널빤지를 2 m와 4 m인 곳에서 받쳤어요. 널빤지와 학생의 무게는 똑같이 400 N이에요.',
            s: {x: 1, w: 400}, show: [], lit: [], fix: 1, keep: 1, ui: {beam: 1}, after: {beam: 2}, ask: ['2 m에서 4 m까지', '1 m에서 5 m까지', '끝에서 끝까지'], ok: 1,
            yes: '맞았어요.<br>1 m에서 5 m까지예요', yp: 'B를 축으로 널빤지의 무게는 1 m 떨어져 있어요. 학생의 무게도 같으니 B에서 1 m 더 갈 수 있어요. 왼쪽도 A를 축으로 똑같이 따져요.',
            why: ['받침대를 조금 지나도 널빤지의 무게가 반대쪽을 눌러 줘요.', '', 'B에서 2 m 더 간 끝에 서면 널빤지의 무게로는 모자라요. 돌림힘을 견줘 보세요.'],
          },
          {
            h: '학생이 2배 무거워지면<br>걸을 수 있는 곳은?', p: '같은 6 m 널빤지예요. 이번에는 학생의 무게가 800 N이에요.',
            s: {x: 1, w: 800}, show: [], lit: [], fix: 1, keep: 1, ui: {beam: 3}, after: {beam: 4}, ask: ['좁아진다', '그대로다', '넓어진다'], ok: 0,
            yes: '맞았어요.<br>1.5 m에서 4.5 m까지예요', yp: '받침대를 지나 0.5 m밖에 못 가요. 반대로 200 N인 학생은 2 m씩 더 갈 수 있어서 끝에서 끝까지 걸을 수 있어요.',
            why: ['', '반대쪽을 누르는 널빤지의 무게는 그대로인데 학생만 무거워졌어요.', '무거울수록 받침대를 지나서 버티기가 어려워요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const G = geo1(m), y = ui.k === 2 ? G.y - (small ? 34 : 64) : G.y - 92 * G.z;
      return [{id: 'x', x: G.X(s.x) + (ui.k === 2 ? (small ? 8 : 15) : 0), y, r: small ? 34 : 52}];
    },
    pull(m, id, x) { const G = geo1(m); m.set({x: clamp(round((x - G.x0) / G.k * 10) / 10, 0, 4)}, 'x'); },
    enter(m) { const q = m.mem || {}; m.mem = {x: m.ui.wait === 1 || m.ui.flag ? 1 : m.ui.loop > 1 ? m.ui.loop : q.f > 0 || q.x == null || q.two ? m.b.x : q.x, f: 0, st: 0}; },
    tick(m, e) { walkTick(m, e, x => (x > LIM1(m.s) + 1e-6 ? 1 : 0), 1.15, 1); },
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, fs = m.fs;
      if (ui.beam) return beam(g, w, h, m);
      const G = geo1(m), {X, y, t, k, yw, z} = G, f = mem.f || 0, ph = min(34, 78 * f * f) * (f > 0 ? 1 : 0) * RAD, x = mem.x == null ? s.x : mem.x, aw = small ? 5 : 8;
      lake(g, w, h, yw, small, m.t);
      pier(g, m, G);
      const c = X(3), R = (v, d = 0) => [c + (v - 3) * k * cos(ph) + d * sin(ph), y + t + (v - 3) * k * sin(ph) - d * cos(ph)];
      if (ui.mark || ui.G) {
        const L = X(LIM1(s));
        if (ui.mark) { pen.line(g, [[L, y - (small ? 116 : 218)], [L, y - 2]], C.red, small ? 1.8 : 2.6, [6, 6]); pen.chip(g, `${trim(LIM1(s), 1)} m`, L, y - (small ? 126 : 230), fs, {c: C.red, W: w}); }
      }
      /* 사람: 널빤지 위, 또는 물로 */
      const [px, py] = R(min(x, 4), t), g0 = 9.8 * k * .55;
      let who = [px, py, ph * .8], wet = 0;
      if (f > FALLT) { const q = f - FALLT, p0 = [px, py], X1 = p0[0] + q * k * .3, Y1 = p0[1] + g0 * q * q; if (Y1 > yw + 118 * z) wet = q; who = [min(X1, w - (small ? 36 : 84)), min(Y1, yw + 100 * z + (Y1 > yw + 100 * z ? sin(m.t * 2.6) * 3 * z * 2 : 0)), .25]; }
      const body = () => person(g, who[0], who[1], z, 'kid', mem.st || 0, {still: abs(mem.v || 0) < .02, a: who[2], wow: f > .05, sway: still ? .2 : sin(m.t * 2.1) * (.25 + (x > 3 ? .5 : 0))});
      if (f <= FALLT) body();
      at(g, c, y + t, ph, 1, () => board(g, -3 * k - (small ? 5 : 9), k, -t, t, small));
      if (f > FALLT) {
        body();
        /* 물 앞면으로 몸을 덮는다 */
        g.save();
        g.globalAlpha = .86;
        g.fillStyle = '#93cae5';
        g.fillRect(X(3.12), yw, w - X(3.12), h - yw);
        g.restore();
        pen.line(g, [[X(3.12), yw], [w, yw]], 'rgba(255,255,255,.7)', small ? 1.6 : 2.6);
        const q = f - FALLT - .42;
        if (q > 0 && q < 1.1) for (let i = 0; i < 11; i++) { const a = PI * (1.12 + .76 * i / 10), v = k * (1.5 + (i * 7 % 5) * .28); pen.dot(g, who[0] + cos(a) * v * q, min(yw, yw + sin(a) * v * 1.7 * q + g0 * q * q), (small ? 2.4 : 5) * (1 - q * .6), '#d9f0fb'); }
        if (q > .1) for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(who[0], yw + 3, k * .3 * i * (.8 + .1 * sin(m.t * 2 + i)), k * .05 * i, 0, 0, 7); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); }
      }
      if (ui.flag) {
        const X0 = X(s.x);
        pen.line(g, [[X0, y], [X0, y - (small ? 58 : 112)]], '#6b5436', small ? 2.4 : 4);
        pen.area(g, [[X0, y - (small ? 58 : 112)], [X0 + (small ? 26 : 48), y - (small ? 49 : 94)], [X0, y - (small ? 40 : 76)]], C.red);
        pen.chip(g, `${num(s.x, 1)} m`, X0, y - (small ? 70 : 132), fs, {c: C.red, W: w});
      }
      if (ui.N) {
        /* 아래에서 밀어 올리는 힘 */
        const U = (k * .74 - (small ? 2 : 6)) / 800, n = N1({...s, x}), na = f > 0 ? 0 : max(0, n.NA), nb = min(n.NB, 200 + s.w), y1 = y + t + 1;
        if (na > 4) pen.arrow(g, X(0), y1 + max(na * U, small ? 9 : 16), X(0), y1, AC, aw);
        if (nb > 4) pen.arrow(g, X(3), y1 + max(nb * U, small ? 9 : 16), X(3), y1, BC, aw);
        pen.chip(g, f > .05 ? '떨어짐' : `${trim(na, 0)} N`, X(0) + (small ? 32 : 58), y1 + (small ? 17 : 30), fs + 1, {c: AC, W: w});
        pen.chip(g, `${trim(nb, 0)} N`, X(3) - (small ? 34 : 62), y1 + (small ? 17 : 30), fs + 1, {c: BC, W: w});
      }
      if (ui.arms) {
        const Y = y + t + (small ? 24 : 40), aY = y + t, H = small ? 30 : 56;
        pen.arrow(g, X(2), aY, X(2), aY + H * .72, WT, aw);
        pen.arrow(g, X(3.5), aY, X(3.5), aY + H * 1.45, WHO, aw);
        const Z = y - (small ? 15 : 26);
        pen.span(g, X(2), Z, X(3), Z, WT, small ? 3 : 4.5, small ? 5 : 8);
        pen.span(g, X(3), Z, X(3.5), Z, WHO, small ? 3 : 4.5, small ? 5 : 8);
        pen.chip(g, '1 m', X(2.5), Z - (small ? 15 : 24), fs, {c: WT, W: w});
        pen.chip(g, '0.5 m', X(3.25), Z - (small ? 15 : 24), fs, {c: C.orangeT, W: w});
        pen.chip(g, '널빤지 200 N', X(2) - (small ? 44 : 76), Y, fs, {c: WT, W: w});
        pen.chip(g, '학생 400 N', X(3.5) + (small ? 34 : 64), Y + (small ? 8 : 16), fs, {c: C.orangeT, W: w});
        pen.dot(g, X(3), y + t, small ? 7 : 11, '#fff');
        pen.dot(g, X(3), y + t, small ? 5 : 8, '#23303b');
        pen.text(g, '축', X(3) - (small ? 21 : 36), y + t + (small ? 9 : 14), fs + 1, {w: 600});
      }
      if (ui.G && !f) {
        const xc = M.xcm(P1(s), x), p = X(xc), Y = y + t / 2;
        if (ui.G === 1) {
          pen.line(g, [[X(2), Y], [X(3.5), Y]], C.plum, small ? 3 : 5);
          pen.dot(g, X(2), Y, small ? 5 : 8, WT); pen.dot(g, X(3.5), Y, small ? 5 : 8, WHO);
          pen.chip(g, '널빤지 200 N', X(2) - (small ? 16 : 20), y - (small ? 15 : 26), fs, {c: WT, W: w});
          pen.line(g, [[p, Y], [p, yw + (small ? 8 : 20)]], C.plum, small ? 2 : 3, [7, 6]);
          pen.chip(g, '합친 무게중심 3 m', p - (small ? 66 : 116), y + t + (small ? 30 : 56), fs, {c: C.plum, W: w});
        }
        pen.dot(g, p, Y, small ? 8 : 13, '#fff');
        pen.dot(g, p, Y, small ? 6 : 10.5, C.plum);
        if (ui.G === 2 && !small) pen.chip(g, '합친 무게중심', p, y + t + 66, fs - 1, {c: C.plum, W: w});
      }
      if (ui.k) for (const q of walk.knobs(m)) pen.knob(g, q.x, q.y, ui.k === 2 ? C.red : WHO, 'x', m.hot === 'x' || m.hold === 'x', small ? 10 : 13);
    },
  };
  /* 6 m 널빤지: 양쪽 한계 */
  function beam(g, w, h, m) {
    const {A, small, ui, fs} = m, k = min((w - A.x0 - (small ? 26 : 70)) / 6, small ? 62 : 126), x0 = A.x0 + (w - A.x0 - 6 * k) / 2, yw = h - (small ? 26 : 56), y = yw - k * (small ? .9 : .78), t = small ? 8 : 14, X = v => x0 + v * k, z = small ? .5 : 1, W2 = ui.beam > 2 ? 800 : 400;
    lake(g, w, h, yw, small, m.t);
    for (const [v, c, n] of [[2, AC, 'A'], [4, BC, 'B']]) {
      const top = y + t + 20 * z;
      pen.box(g, X(v) - 11 * z, top, 22 * z, h - top, 3, '#8d6b45');
      pen.box(g, X(v) - 24 * z, top - 1, 48 * z, 10 * z, 3, '#a9814f');
      pen.area(g, [[X(v), y + t], [X(v) - 15 * z, top], [X(v) + 15 * z, top]], c);
      pen.text(g, n, X(v) + (v > 3 ? 1 : -1) * 32 * z, top - 8 * z, small ? 12 : 17, {c, w: 600});
    }
    const q = ui.beam % 2 ? 0 : ui.beam > 2 ? .5 : 1, x = q ? mix(2 - q, 4 + q, still ? .8 : .5 - .5 * cos(m.t * .8)) : 3;
    person(g, X(x), y, k * 1.3 / 150, 'kid', m.t * 4, {still: !q || still, sway: sin(m.t * 2) * .2});
    board(g, X(0), X(6), y, t, small);
    if (q) {
      pen.box(g, X(2 - q), y, X(4 + q) - X(2 - q), t, 3, C.green);
      for (const [a, b] of [[0, 2 - q], [4 + q, 6]]) pen.box(g, X(a), y, X(b) - X(a), t, 3, '#dc6a5c');
      for (const v of [2 - q, 4 + q]) { pen.line(g, [[X(v), y - (small ? 12 : 22)], [X(v), y + t + (small ? 4 : 8)]], C.green, small ? 2.4 : 4); pen.chip(g, `${num(v, q === 1 ? 0 : 1)} m`, X(v), y - (small ? 24 : 42), fs, {c: '#17613a', W: w}); }
    }
    const Y = y + t + (small ? 10 : 18);
    for (const v of [0, 6]) pen.text(g, `${v} m`, X(v) + (v ? -1 : 1) * (small ? 9 : 14), Y + (small ? 2 : 4), fs, {c: '#33424f'});
    pen.arrow(g, X(3), y + t, X(3), y + t + (small ? 26 : 50), WT, small ? 5 : 8);
    pen.text(g, '400 N', X(3) + (small ? 8 : 14), y + t + (small ? 17 : 32), fs, {al: 'left', c: '#33424f', w: 600});
    pen.chip(g, `학생 ${W2} N`, X(x), y - k * 1.3 - (small ? 12 : 22), fs, {c: C.orangeT, W: w});
  }

  /* ── 2. 모래주머니를 묶은 널빤지 ── */
  const P2 = s => ({Lb: 8, a: 2, b: 5, W: 200, w: 500, s: 0, M: s.M}), F2 = s => M.forces(P2(s), s.x), FAR = s => M.xMax(P2(s)), NEAR = M.xMin(P2({M: 0}));
  const T2 = s => { const f = F2(s); return f.state === 'rope' ? f.T : f.state === 'tipB' ? s.M : 0; }, A2 = s => { const f = F2(s); return f.state === 'ok' ? max(0, f.NA) : f.state === 'tipA' ? 700 : 0; };
  const down = s => { const q = F2(s).state; return q === 'tipB' ? 1 : q === 'tipA' ? -1 : 0; };
  const geo2 = m => { const {w, h, A, small} = m, k = min((w - A.x0 - (small ? 8 : 24)) / 8.95, small ? 48 : 96), x0 = A.x0 + (w - A.x0 - 8 * k) / 2 - k * .16, yg = h - (small ? 16 : 34), y = yg - k * (small ? 1.25 : 1.15); return {k, x0, yg, y, t: small ? 7 : 12, X: v => x0 + v * k, z: k * (small ? 1.72 : 1.72) / 150}; };
  const street = (g, w, h, yg, small, G) => {
    /* 칠하던 담벼락: 아래는 새 색, 위는 낡은 색 */
    pen.fade(g, 0, 0, w, h, '#fbf4e8', '#f7ecd9');
    const c = small ? 15 : 28, x0 = small ? 0 : G.x0 - G.k * .4;
    for (let r = 0; r * c < yg; r++) for (let i = 0; i * c * 2.4 < w - x0 + c * 3; i++) { const x = x0 + i * c * 2.4 - (r % 2 ? c * 1.2 : 0); if (x + c * 2.4 < x0) continue; pen.box(g, max(x0, x) + 1, yg - (r + 1) * c + 1, min(c * 2.4 - 2, x + c * 2.4 - x0 - 2), c - 2, 2, (i * 5 + r * 3) % 4 ? '#f6e6cc' : '#f2dfc1'); }
    g.save();
    g.globalAlpha = .55;
    const e = G.X(6.9), y1 = G.y - 150 * G.z * 1.27, y2 = G.y - 150 * G.z * .1;
    g.beginPath();
    g.moveTo(x0, y1);
    for (let i = 0; i <= 14; i++) g.lineTo(mix(x0, e, i / 14), y1 + (i % 2 ? 3 : -3) * (small ? .6 : 1));
    for (let i = 0; i <= 8; i++) g.lineTo(e + (i % 2 ? 9 : -4) * (small ? .6 : 1.3), mix(y1, y2, i / 8));
    g.lineTo(x0, y2);
    g.fillStyle = '#f7c987';
    g.fill();
    g.restore();
    g.fillStyle = '#cdbfa8';
    g.fillRect(0, yg, w, h - yg);
    pen.line(g, [[0, yg], [w, yg]], '#b09f84', 2.4);
  };
  const horse = (g, x, y, yg, k, c, n, small) => {
    /* 작업대 다리 */
    const t = small ? 4 : 8, d = k * .27;
    pen.line(g, [[x - t * .4, y + t], [x - d, yg]], '#7f8c97', t);
    pen.line(g, [[x + t * .4, y + t], [x + d, yg]], '#93a0aa', t);
    pen.line(g, [[x - d * .55, mix(y, yg, .6)], [x + d * .55, mix(y, yg, .6)]], '#93a0aa', t * .6);
    pen.box(g, x - k * .16, y, k * .32, small ? 6 : 11, 2, c);
    pen.text(g, n, x, mix(y, yg, .82), small ? 12 : 17, {c, w: 600});
  };
  const sack = (g, x, y, z, M0) => at(g, x, y, 0, z, () => {
    pen.area(g, [[-27, 0], [-33, -16], [-26, -38], [-9, -46], [9, -46], [26, -38], [33, -16], [27, 0]], '#c9a46a');
    pen.area(g, [[-9, -44], [9, -44], [15, -58], [-15, -58]], '#b98f52');
    pen.line(g, [[-10, -45], [10, -45]], '#8a6434', 5);
    pen.line(g, [[-20, -12], [-22, -28]], 'rgba(255,255,255,.35)', 4);
    pen.text(g, `${num(M0)}`, 0, -19, 19, {halo: 0, c: '#4a3414', w: 600});
  });
  const tie = {
    k: '줄로 묶기', nick: '모래주머니를 묶은 널빤지',
    s: {x: 3.5, M: 150}, b: {x: 3.5, M: 150}, act: 'x', cols: '1.1fr 1.15fr 1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '왼쪽 끝에서 사람까지', u: 'm', d: 1, min: 0, max: 8, step: .1, c: WHO, t: C.orangeT},
      M: {i: 1, at: [0, 1], n: '모래주머니의 무게', u: 'N', min: 0, max: 400, step: 10, c: '#8a6434'},
      A: {at: [1, 0], n: 'A가 받치는 힘', u: 'N', c: AC, f: A2, fmt: x => trim(x, 0), e: s => { const q = F2(s).state; return q === 'ok' ? (A2(s) < .5 ? '막 떨어지려는 순간' : `(200 × 1 + 500 × ${tint(C.orangeT, `(5 − ${num(s.x, 1)})`)}) ÷ 3`) : q === 'tipA' ? 'A 혼자 받쳐요' : '더는 받치지 않아요'; }, lo: () => 0},
      T: {at: [1, 1], n: '줄이 당기는 힘', u: 'N', c: TC, f: T2, fmt: x => trim(x, 0), e: s => { const q = F2(s).state; return q === 'rope' ? `${num(s.M)} N까지 버텨요` : q === 'tipB' ? '주머니가 들렸어요' : '느슨해서 당기지 않아요'; }, lo: () => 0},
      S: {at: [2, .5], n: '널빤지는', c: INK, f: s => abs(down(s)), fmt: x => (x ? '넘어가요' : '버텨요'), plain: 1, e: s => (down(s) > 0 ? '줄로도 모자라요' : down(s) < 0 ? '왼쪽으로 넘어가요' : F2(s).state === 'rope' ? '줄이 붙잡고 있어요' : 'A와 B가 받치고 있어요')},
    },
    l: [['x', 'A', '오른쪽으로 갈수록 줄어요'], ['x', 'T'], ['M', 'T'], ['A', 'S', '0이 되면 줄이 당겨요'], ['T', 'S']],
    claim({s}) { const q = F2(s).state; return q === 'tipB' ? `${trim(min(8, FAR(s)), 1)} m를 지나서<br>주머니가 들렸어요` : q === 'tipA' ? '왼쪽 끝에서는<br>줄이 도와주지 못해요' : q === 'rope' ? `A 대신 줄이<br>${trim(T2(s), 0)} N으로 당기고 있어요` : A2(s) < .5 ? '줄 없이 갈 수 있는<br>가장 먼 곳이에요' : '아직은 줄이 느슨해요.<br>받침대만으로 버텨요'; },
    steps: [
      {
        k: '예상', h: '지금 줄은 널빤지를<br>몇 N으로 당기고 있을까요?', p: '8 m 널빤지(200 N)의 왼쪽 끝을 바닥에 놓인 150 N짜리 모래주머니와 줄로 이었어요. 500 N인 사람이 받침대 A와 B 사이에 서 있어요.',
        s: {x: 3.5, M: 150}, show: [], fix: 1, ui: {ask: 1, nt: 1}, ask: ['0 N', '75 N', '150 N'], ok: 0,
        a: {h: '0 N이에요.<br>줄은 아직 할 일이 없어요', p: ['맞아요. 줄은 널빤지가 들리려고 할 때만 당겨요. 언제부터 당기기 시작할까요?', '반만 당길 까닭도 없어요. 줄은 널빤지가 들리려고 할 때만 당겨요. 언제부터 당기기 시작할까요?', '주머니의 무게는 바닥이 받치고 있어요. 줄은 널빤지가 들리려고 할 때만 당겨요. 언제부터 당기기 시작할까요?'], show: ['T'], ui: {nt: 1}},
        go: '오른쪽으로 가 보기',
      },
      {
        k: '느슨할 때', h: '5.4 m까지는<br>줄이 없어도 버텨요', p: 'B를 축으로 널빤지는 200 N × 1 m, 사람은 500 N × 0.4 m예요. 둘이 비겨서 A가 받치는 힘이 0이 됐어요. 줄은 이제부터 필요해요.',
        s: {x: 5.4, M: 150}, fix: 1, ui: {N: 1, nt: 1},
      },
      {
        k: '당기기', h: 'A에서 떨어지려 하면<br>줄이 대신 당겨요', p: '6 m에 서면 B를 축으로 500 × 1 − 200 × 1 = 300 N·m가 모자라요. 줄은 5 m 떨어져 있어서 60 N만 당기면 돼요. 멀리 묶을수록 작은 힘으로 버텨요.',
        s: {x: 6, M: 150}, b: {x: 5.4, M: 150}, fix: 1, ui: {N: 1, nt: 1},
      },
      {
        k: '한계', h: '당기는 힘이 주머니 무게와<br>같아지면 끝이에요', p: '6.9 m에서 줄은 150 N으로 당겨요. 그보다 세게 당기면 주머니가 바닥에서 들려요. 그래서 이 줄의 한계는 <b>당기는 힘 = 모래주머니의 무게</b>예요.',
        s: {x: 6.9, M: 150}, b: {x: 6, M: 150}, fix: 1, ui: {N: 1, nt: 1, far: 1},
      },
      {
        k: '왼쪽 끝', h: '왼쪽으로 갈 때는<br>줄이 도와주지 못해요', p: 'A를 축으로 널빤지는 200 N × 2 m, 사람은 500 N × 0.8 m예요. 그래서 1.2 m가 한계예요. 왼쪽 끝이 내려가면 줄은 더 느슨해질 뿐이에요.',
        s: {x: 1.2, M: 150}, b: {x: 3.5, M: 150}, fix: 1, ui: {N: 1, nt: 1, far: 2},
      },
      {k: '바꿔 보기', free: 1, h: m => tie.claim(m), p: '사람을 끌어 옮기고 모래주머니의 무게도 바꿔 보세요. 한계는 둘이에요. <b>받치는 힘 = 0</b>, <b>당기는 힘 = 주머니의 무게</b>', s: {x: 6, M: 150}, b: {x: 6, M: 150}, ui: {N: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '오른쪽 끝까지 가려면<br>주머니는 몇 N이어야 할까요?', p: '8 m 끝에 서도 넘어가지 않는 가장 가벼운 주머니를 골라 보세요. 널빤지는 200 N, 사람은 500 N이에요.',
            s: {x: 8, M: 100}, b: {x: 8, M: 100}, act: 'M', show: [], fix: ['x'], ui: {flag: 1}, btn: '걸어가기', throw: () => 5, after: {flag: 0, N: 1},
            ok: m => abs(m.s.M - 260) < 4, yes: '맞았어요. 260 N이에요', yp: 'B를 축으로 500 × 3 = 200 × 1 + 260 × 5예요. 줄이 B에서 5 m나 떨어져 있어서 사람의 무게보다 가벼운 주머니로도 돼요.',
            no: ({s}) => (s.M < 260 ? `${trim(FAR(s), 1)} m에서 주머니가 들렸어요. 더 무거워야 해요.` : '끝까지 갔어요. 그런데 더 가벼운 주머니로도 갈 수 있어요.'),
          },
          {
            h: '줄이 당기는 힘은 왜<br>150 N을 넘지 못할까요?', p: '바닥에 놓인 150 N짜리 모래주머니에 묶은 줄이에요.',
            s: {x: 6.9, M: 150}, show: [], lit: [], fix: 1, keep: 1, ui: {}, after: {N: 1}, ask: ['주머니가 들려서', '줄이 끊어져서', '받침대 B가 부러져서'], ok: 0,
            yes: '맞았어요. 주머니가 들려요', yp: '줄이 150 N으로 당기면 바닥이 주머니를 받치는 힘이 0이 돼요. 여기서도 한계는 받치는 힘이 0이 되는 순간이에요.',
            why: ['', '줄은 아주 튼튼하다고 보아요. 줄의 반대쪽 끝에는 무엇이 있나요?', '받침대는 튼튼하다고 보아요. 줄의 반대쪽 끝에는 무엇이 있나요?'],
          },
          {
            h: '널빤지 두 장을 겹쳤어요.<br>어느 것부터 따질까요?', p: '위 널빤지의 한쪽 끝이 아래 널빤지에 얹혀 있고, 사람은 위 널빤지에 서 있어요. 받침대마다 드는 힘을 알고 싶어요.',
            s: {x: 3.5, M: 150}, show: [], lit: [], fix: 1, keep: 1, ui: {pile: 1}, after: {pile: 2}, ask: ['위 널빤지부터', '아래 널빤지부터', '어느 쪽이든 같다'], ok: 0,
            yes: '맞았어요. 위 널빤지부터예요', yp: '위 널빤지에는 사람과 자기 무게, 두 받침뿐이라 바로 풀려요. 여기서 구한 힘이 아래 널빤지를 누르는 힘이 돼요.',
            why: ['', '아래 널빤지는 위 널빤지가 얼마나 세게 누르는지 알아야 풀 수 있어요.', '아래 널빤지를 먼저 풀려고 하면 모르는 힘이 하나 더 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'x', x: G.X(m.s.x), y: G.y - 92 * G.z, r: m.small ? 34 : 50}]; },
    pull(m, id, x) { const G = geo2(m); m.set({x: clamp(round((x - G.x0) / G.k * 10) / 10, 0, 8)}, 'x'); },
    enter(m) { const q = m.mem || {}; m.mem = {x: m.ui.flag ? 4 : q.f > 0 || q.x == null || !q.two ? m.b.x : q.x, f: 0, st: 0, two: 1}; },
    tick(m, e) { walkTick(m, e, x => { const q = M.forces(P2(m.s), x).state; return q === 'tipB' ? 1 : q === 'tipA' ? -1 : 0; }, 1.7, 4); },
    draw(g, w, h, m) {
      const {s, ui, small, mem} = m, fs = m.fs, G = geo2(m), {X, y, t, k, yg, z} = G;
      street(g, w, h, yg, small, G);
      if (ui.pile) return pile(g, w, h, m, G);
      const f = mem.f || 0, d = mem.d || 1, piv = d > 0 ? 5 : 2, H = yg - y - t, lim = Math.asin(min(.9, H / (k * (d > 0 ? 3 : 2)))), ph = f > 0 ? min(lim, 1.6 * f * f) * d : 0, x = mem.x == null ? s.x : mem.x, aw = small ? 5 : 8;
      const R = (v, o = 0) => [X(piv) + (v - piv) * k * cos(ph) + o * sin(ph), y + t + (v - piv) * k * sin(ph) - o * cos(ph)];
      horse(g, X(2), y + t, yg, k, AC, 'A', small);
      horse(g, X(5), y + t, yg, k, BC, 'B', small);
      /* 모래주머니와 줄 */
      const e0 = R(0), sz = (small ? .5 : .92) * (.72 + s.M / 520), top = 56 * sz, lift = ph > 0 ? max(0, y + t - e0[1]) : 0, by = yg - lift, st = M.forces(P2(s), x), slack = st.state === 'ok' && f <= 0 || ph < 0, rx = (lift ? e0[0] : X(0)) + (small ? 4 : 8);
      if (s.M > 0) {
        const p = [e0[0] + (small ? 4 : 8), e0[1]], q = [rx, by - top];
        if (slack) { g.beginPath(); g.moveTo(...p); g.bezierCurveTo(p[0] - (small ? 9 : 17), mix(p[1], q[1], .4), q[0] + (small ? 9 : 17), mix(p[1], q[1], .6), ...q); g.strokeStyle = '#8a7a62'; g.lineWidth = small ? 1.8 : 3; g.stroke(); } else pen.line(g, [p, q], TC, small ? 2 : 3.4);
        sack(g, rx, by, sz, s.M);
      }
      const pos = f > .35 ? mix(x, d > 0 ? 7.6 : .3, ease((f - .35) / .7)) : x, [px, py] = R(pos, t), wow = f > .05;
      /* 넘어간 페인트 */
      if (f > .9) { const q = ease((f - .9) / .8), cx = d > 0 ? min(X(8) + (small ? 2 : 6), w - (small ? 30 : 60)) : X(-.1); oval(g, cx, yg + (small ? 4 : 9), (small ? 26 : 56) * q, (small ? 4 : 8) * q, '#f0a63e'); }
      if (ui.far) {
        const v = ui.far === 1 ? FAR(s) : NEAR;
        pen.line(g, [[X(v), y - 150 * z * 1.42], [X(v), y - 2]], C.red, small ? 1.8 : 2.6, [6, 6]);
        pen.chip(g, `${trim(v, 1)} m`, X(v), y - 150 * z * 1.42 - (small ? 9 : 16), fs, {c: C.red, W: w});
      }
      person(g, px, py, z, 'man', mem.st || 0, {still: abs(mem.v || 0) < .02, a: ph * .75, wow});
      at(g, X(piv), y + t, ph, 1, () => board(g, -piv * k, (8 - piv) * k, -t, t, small));
      if (ui.flag) { const X0 = X(8) - 3, yy = y; pen.line(g, [[X0, yy], [X0, yy - (small ? 50 : 104)]], '#6b5436', small ? 2.4 : 4); pen.area(g, [[X0, yy - (small ? 50 : 104)], [X0 - (small ? 24 : 46), yy - (small ? 42 : 88)], [X0, yy - (small ? 34 : 72)]], C.red); }
      if (ui.ask && ui.wait !== 0) pen.chip(g, '줄 ? N', X(0) + (small ? 34 : 60), y + t + (yg - y - t) * .3, fs + 1, {c: TC, W: w});
      if (ui.N) {
        const q = f > 0 ? {NA: d > 0 ? 0 : 700, NB: d > 0 ? 700 + s.M : 0, T: d > 0 ? s.M : 0} : st, U = small ? .072 : .17, one = (v, n, c) => { const o = abs(x - v) < 1 && n > 6 ? (x > v ? -1 : 1) * (small ? 24 : 42) : 0; if (n > 6) pen.arrow(g, X(v), y - 1, X(v), y - 1 - max(n * U, small ? 9 : 16), c, aw); pen.chip(g, `${trim(n, 0)} N`, X(v) + o, y - 1 - (n > 6 ? max(n * U, small ? 9 : 16) : 0) - (small ? 12 : 20), fs + 1, {c, W: w}); };
        one(2, max(0, q.NA), AC);
        one(5, max(0, q.NB), BC);
        if (s.M > 0 && ph >= 0) {
          if (q.T > 4) pen.arrow(g, e0[0] + (small ? 4 : 8), e0[1], e0[0] + (small ? 4 : 8), e0[1] + max(q.T * U, small ? 9 : 14), TC, small ? 3 : 4.5);
          pen.chip(g, q.T > .5 ? `줄 ${trim(q.T, 0)} N` : '줄 0 N', e0[0] + (small ? 38 : 66), e0[1] + (small ? 17 : 32), fs, {c: TC, W: w});
        }
      }
      if (ui.k) for (const q of tie.knobs(m)) pen.knob(g, q.x, q.y, WHO, 'x', m.hot === 'x' || m.hold === 'x', small ? 10 : 13);
    },
  };
  function pile(g, w, h, m, G) {
    const {small, ui, fs} = m, {X, y, t, k, yg, z} = G, y2 = y - t - (small ? 6 : 11), aw = small ? 5 : 8, U = small ? 22 : 44;
    horse(g, X(.7), y + t, yg, k, AC, 'A', small);
    horse(g, X(3.6), y + t, yg, k, BC, 'B', small);
    horse(g, X(7.4), y2 + t, yg, k, C.plum, 'C', small);
    board(g, X(.2), X(4.6), y, t, small);
    pen.box(g, X(4.2) - (small ? 5 : 9), y2 + t, small ? 10 : 18, y - y2 - t, 2, '#5f6d79');
    person(g, X(5.8), y2, z * .92, 'man', 0, {still: 1});
    board(g, X(3.9), X(8), y2, t, small);
    pen.text(g, '아래 널빤지', X(1.9), y - (small ? 10 : 18), fs, {w: 600, c: '#33424f'});
    pen.text(g, '위 널빤지', X(7), y2 - (small ? 10 : 18), fs, {w: 600, c: '#33424f'});
    if (ui.pile === 2) {
      pen.arrow(g, X(4.2), y2, X(4.2), y2 - U, C.orange, aw);
      pen.arrow(g, X(4.2), y + t, X(4.2), y + t + U, C.orange, aw);
      pen.chip(g, '① 위를 받치는 힘', X(4.2) - (small ? 34 : 60), y2 - U - (small ? 11 : 18), fs, {c: C.orangeT, W: w});
      pen.chip(g, '② 아래를 누르는 힘', X(4.2) + (small ? 62 : 110), y + t + U * .6, fs, {c: C.orangeT, W: w});
    }
  }
  Flow.add('A1-04', {parts: [walk, tie]});
})();
