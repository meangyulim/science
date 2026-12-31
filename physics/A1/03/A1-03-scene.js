/* A1-03 무게중심과 안정성: 손가락에 올린 막대, 기울임 시험대에 올린 이층 버스, 벽에 기댄 사다리. 계산은 A1-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A1_03;
  const {min, max, abs, round, floor, exp, sqrt, PI, sin, cos, hypot, atan2} = Math, RAD = PI / 180;
  const INK = '#3a4a58', APPLE = C.red, G0 = C.plum, WT = '#46596a';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* k 가 처음 불린 뒤로 지난 시간. 답을 맞힌 뒤나 값을 바꾼 뒤에 처음부터 보여 줄 때 쓴다 */
  const since = (m, k) => { const z = m.mem; if (z[k] == null || z[k] > m.t) z[k] = m.t; return m.t - z[k]; };
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  /* 무게중심 표시: 네 칸으로 나눈 동그라미 */
  const mark = (g, x, y, r) => {
    pen.dot(g, x, y, r + 2, '#fff');
    pen.dot(g, x, y, r, '#fff');
    for (const a of [0, PI]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + PI / 2); g.closePath(); g.fillStyle = G0; g.fill(); }
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.strokeStyle = G0;
    g.lineWidth = max(1.6, r * .22);
    g.stroke();
  };

  /* ── 1. 손가락에 올린 막대 ── */
  const X1 = s => 100 * M.rodCm(1, 1, s.n, s.p / 100), side = s => M.tipSide(X1(s), s.f, .6);
  const LEAN = {'-1': '왼쪽', 0: '수평', 1: '오른쪽'};
  const geo1 = m => {
    const {w, h, A, small} = m, k = min(w - A.x0 - (small ? 44 : 110), 700), x0 = A.x0 + (w - A.x0 - k) / 2, y = A.y0 + (h - A.y0) * (small ? .3 : .32);
    return {k, x0, y, t: small ? 9 : 15, r: small ? 12 : 22, rope: small ? 16 : 30, X: c => x0 + k * c / 100};
  };
  const room = (g, w, h, m) => {
    const {A, small} = m;
    pen.fade(g, 0, 0, w, h, '#fff6e6', '#fdeed6');
    if (m.ui.hang || (m.small && m.ui.dist)) return;
    /* 삼각 깃발 */
    const x0 = small ? 0 : A.x0 + 20, y0 = small ? 5 : A.y0 + 2, W = w - x0, n = small ? 9 : 13, z = small ? 11 : 19, Y = q => y0 + sin(q * PI) * (small ? 8 : 18);
    const line = [];
    for (let i = 0; i <= 30; i++) line.push([x0 + W * i / 30, Y(i / 30)]);
    pen.line(g, line, '#c9b28a', 1.8);
    for (let i = 0; i < n; i++) { const q = (i + .5) / n, x = x0 + W * q, y = Y(q); pen.area(g, [[x - z * .62, y], [x + z * .62, y], [x, y + z * 1.25]], ['#f3b4a4', '#f6d38b', '#a9d3b4', '#abcdea'][i % 4]); }
  };
  const hand = (g, x, y, z, al = 1) => {
    g.save();
    g.globalAlpha = al;
    at(g, x, y, 0, z, () => {
      pen.box(g, -36, 128, 76, 420, 16, '#3f78b5');
      pen.box(g, -40, 116, 84, 24, 9, '#5b93cf');
      pen.box(g, -9.5, 0, 19, 82, 9.5, '#f3cba6');
      pen.box(g, -30, 60, 62, 64, 20, '#f3cba6');
      for (let i = 0; i < 3; i++) pen.box(g, 9 - i * 0, 58 + i * 17, 25, 18, 9, i % 2 ? '#ecbf96' : '#efc49d');
      pen.line(g, [[-24, 92], [-8, 74], [12, 80]], '#e6b48a', 14);
      pen.box(g, -5.5, 3, 11, 12, 5, '#fbe3d0');
    });
    g.restore();
  };
  const apple = (g, x, y, r, i) => {
    pen.ball(g, x, y, r, i % 2 ? '#d9483b' : '#e2574a');
    pen.line(g, [[x, y - r * .82], [x + r * .1, y - r * 1.25]], '#7a5230', max(1.6, r * .14));
    oval(g, x + r * .4, y - r * 1.1, r * .32, r * .15, '#5fa35a', -.5);
  };
  const stick = {
    k: '찾기', nick: '손가락에 올린 막대',
    s: {n: 1, p: 100, f: 75}, b: {n: 1, p: 100, f: 75}, act: 'p', cols: '1.1fr 1.15fr 1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '사과의 수', u: '개', min: 0, max: 3, step: 1, c: APPLE},
      p: {i: 1, at: [0, 1], n: '사과를 단 자리', u: 'cm', min: 0, max: 100, step: 5, c: C.orange, t: C.orangeT},
      X: {at: [1, 0], n: '전체의 무게중심', u: 'cm', c: G0, f: X1, fmt: x => trim(x, 1), e: s => (s.n ? `(50 + ${s.n > 1 ? tint(APPLE, s.n) + ' × ' : ''}${tint(C.orangeT, num(s.p))}) ÷ ${num(1 + s.n)}` : '막대의 한가운데'), lo: () => 0, hi: () => 100},
      f: {i: 1, at: [1, 1], n: '손가락의 자리', u: 'cm', min: 5, max: 95, step: 1, c: C.blue},
      S: {at: [2, .5], n: '막대가 기우는 쪽', c: INK, f: side, fmt: x => LEAN[x], plain: 1, e: s => (side(s) ? `무게중심이 손가락보다 ${side(s) > 0 ? '오른쪽' : '왼쪽'}` : '손가락 바로 위에 무게중심')},
    },
    l: [['n', 'X', '무거운 쪽으로 끌려가요'], ['p', 'X'], ['X', 'S', '손가락과 견줘요'], ['f', 'S']],
    claim: ({s}) => (side(s) ? `무게중심은 ${trim(X1(s), 1)} cm,<br>막대는 ${LEAN[side(s)]}으로 기울어요` : `무게중심 바로 아래를 받쳐서<br>막대가 수평이에요`),
    steps: [
      {
        k: '예상', h: '끝에 사과를 단 막대예요.<br>어디를 받치면 수평일까요?', p: '길이 1 m인 막대와 사과의 질량이 같아요. 손가락 하나로 받칠 거예요.',
        s: {n: 1, p: 100, f: 10}, show: [], lit: ['n', 'p', 'X'], fix: 1, ui: {rest: 1, ab: 1, nt: 1}, ask: ['가: 50 cm', '나: 75 cm', '다: 100 cm'], ok: 1,
        a: {h: '75 cm를 받치면<br>수평이 돼요', p: ['막대만 있을 때의 자리예요. 사과가 달리면 오른쪽이 무거워져요. 왜 하필 75 cm일까요?', '맞아요. 사과를 단 끝도 막대의 가운데도 아니에요. 왜 하필 75 cm일까요?', '사과만 있다면 맞아요. 막대도 무게가 있어서 조금 왼쪽이에요. 왜 하필 75 cm일까요?'], s: {f: 75}, show: ['X'], ui: {G: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '모으기', h: '무게를 모두 모은 자리가<br>무게중심이에요', p: '막대 조각마다, 사과에도 중력이 작용해요. 이 화살표들을 하나로 모으면 75 cm에 걸려요. 그 바로 아래를 받치면 어느 쪽으로도 돌지 않아요.',
        s: {n: 1, p: 100, f: 75}, show: ['X'], lit: ['X'], fix: 1, ui: {gather: 1},
      },
      {
        k: '평균', h: '사과를 하나 더 달면<br>사과 쪽으로 더 끌려가요', p: '막대의 가운데 50 cm와 사과의 100 cm를 질량만큼 쳐서 평균한 값이에요. 사과가 2배 무거우니 사과까지의 거리는 절반이에요.',
        s: {n: 2, p: 100, f: 83}, act: 'n', fix: ['p', 'f'], ui: {G: 1, dist: 1},
      },
      {
        k: '매달기', h: '모양이 복잡해도<br>두 번 매달면 찾아져요', p: '매달린 물체는 무게중심이 매단 못의 바로 아래에 와야 멈춰요. 추를 늘어뜨려 선을 긋고, 다른 구멍에 매달아 또 그어요. 두 선이 만나는 곳이 무게중심이에요.',
        s: {n: 1, p: 100, f: 75}, show: [], lit: [], fix: 1, ui: {hang: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => stick.claim(m), p: '손가락과 사과를 끌어 옮겨 보세요. <b>무게중심 = (질량 × 위치)의 합 ÷ 전체 질량</b>', ui: {G: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '사과 두 개를 80 cm에 달았어요.<br>수평이 되게 받쳐 보세요', p: '막대와 사과 하나의 질량은 같아요. 손가락을 끌어 옮기고, 막대를 붙잡은 손을 놓아 보세요.',
            s: {n: 2, p: 80, f: 50}, b: {n: 2, p: 80, f: 50}, act: 'f', show: [], fix: ['n', 'p'], ui: {rest: 2, k: 2}, btn: '놓아 보기', throw: () => 1, after: {rest: 0, G: 1, k: 0},
            ok: m => !side(m.s), yes: '맞았어요. 70 cm예요', yp: '(50 + 80 + 80) ÷ 3 = 70 cm예요. 사과 두 개를 100 cm에 달았을 때보다 왼쪽이에요.',
            no: ({s}) => `${LEAN[side(s)]}으로 기울었어요. 손가락을 ${LEAN[side(s)]}으로 옮겨 보세요.`,
          },
          {
            h: '망치의 무게중심은<br>어디일까요?', p: '쇠로 된 머리가 자루보다 3배 무거워요. 머리의 중심과 자루의 중심은 20 cm 떨어져 있어요.',
            s: {n: 1, p: 100, f: 75}, show: [], lit: [], fix: 1, keep: 1, ui: {hammer: 1}, after: {hammer: 2}, ask: ['머리에서 5 cm', '머리에서 10 cm', '머리에서 15 cm'], ok: 0,
            yes: '맞았어요. 머리에서 5 cm예요', yp: '무게중심까지의 거리는 질량과 반대로 나뉘어요. 3배 무거운 머리에 3배 가까우니 5 cm와 15 cm예요.',
            why: ['', '한가운데예요. 머리와 자루의 질량이 같을 때만 맞아요.', '자루 쪽에 더 가까운 자리예요. 무거운 쪽은 어디일까요?'],
          },
          {
            h: '물고기 판을 꼬리로 매달았어요.<br>무게중심은 어디일까요?', p: '흔들리지 않고 멈춰 있어요. 세 점 가운데 하나가 무게중심이에요.',
            s: {n: 1, p: 100, f: 75}, show: [], lit: [], fix: 1, keep: 1, ui: {hang: 2}, after: {hang: 3}, ask: ['가', '나', '다'].map(t => t + ' 점'), ok: 1,
            yes: '맞았어요. 나 점이에요', yp: '줄을 아래로 곧게 이은 선 위에 있는 점은 하나뿐이에요. 무게중심이 선에서 벗어나 있으면 판이 돌아가서 멈춰 있을 수 없어요.',
            why: ['매단 줄을 아래로 이어 보세요. 그 선에서 벗어나 있어요.', '', '매단 줄을 아래로 이어 보세요. 그 선에서 벗어나 있어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const G = geo1(m), a = (m.mem.a || 0) * RAD, d = G.X(s.p) - G.X(s.f);
      return [{id: 'f', x: G.X(s.f), y: G.y + (small ? 62 : 118), r: small ? 34 : 52}, ...(ui.k === 1 && s.n ? [{id: 'p', x: G.X(s.f) + d * cos(a), y: G.y + d * sin(a) + G.rope + G.r + (small ? 6 : 10), r: small ? 26 : 44}] : [])];
    },
    pull(m, id, x) {
      const G = geo1(m), c = (x - G.x0) / G.k * 100;
      if (id === 'f') m.set({f: clamp(round(c), 5, 95)}, 'f');
      else m.set({p: clamp(round(c / 5) * 5, 0, 100)}, 'p');
    },
    touch(m) { m.mem.z = null; },
    drop(m) { m.mem.z = null; },
    enter(m) { m.mem = {a: 0, v: 0, up: 0, sup: m.ui.rest ? 1 : 0}; },
    /* 장면에서만 쓰는 손가락의 자리와 사과의 수. 노선의 값은 그대로 둔다 */
    play(m) {
      const {ui, s, t} = m;
      if (still) return s;
      if (ui.ab) return {...s, f: key(t, [[0, 24], [2.7, 86], [3.1, 86], [5.8, 24], [6.2, 24]])};
      if (ui.G && ui.nt) return {...s, f: key(t, [[0, 50], [2, 50], [2.9, 75], [7.2, 75], [8, 50]])};
      if (ui.dist) return {...s, n: key(t, [[0, 1], [.9, 1], [1.6, 2], [7.4, 2], [8, 1]]), f: key(t, [[0, 75], [1.5, 75], [2.4, 83], [7.4, 83], [8, 75]])};
      return s;
    },
    tick(m, e) {
      const q = m.mem, {ui} = m, s = stick.play(m), on = ui.rest && ui.wait !== 0;
      if (still) { q.a = on ? 0 : side(s) * 13; q.sup = on ? 1 : 0; q.up = 0; q.f = s.f; return; }
      /* 받침대와 손가락은 툭 바뀌지 않고 이어서 움직인다 */
      if (ui.ab && q.f == null) q.up = 1.7;
      q.f = q.f == null || !ui.nt ? s.f : q.f + (s.f - q.f) * (1 - exp(-9 * e));
      q.up += ((ui.ab ? 1 : 0) - q.up) * (1 - exp(-6 * e));
      q.sup = on ? 1 : max(0, q.sup - e * 3);
      const d = on || q.up > .12 ? 0 : side({...s, f: q.f}), A = ui.dist ? 2.6 : 13;
      if (d) {
        q.v = (q.v || 0) + d * 70 * e;
        q.a = (q.a || 0) + q.v * e;
        if (abs(q.a) > A && q.a * d > 0) { q.a = A * d; q.v = 0; }
      } else { q.v = 0; q.a = abs(q.a || 0) < .05 ? 0 : q.a * exp(-5 * e); }
    },
    draw(g, w, h, m) {
      const {ui, small, mem} = m, fs = m.fs;
      room(g, w, h, m);
      if (ui.hang) return fish(g, w, h, m);
      if (ui.hammer) return hammer(g, w, h, m);
      const s = {...stick.play(m), f: still ? m.s.f : mem.f ?? m.s.f};
      const G = geo1(m), {X, y, t, r, rope, k} = G, a = (mem.a || 0) * RAD, fx = X(s.f), P = (c, d = 0) => { const q = X(c) - fx; return [fx + q * cos(a) - d * sin(a), y + q * sin(a) + d * cos(a)]; };
      const hz = small ? .52 : 1;
      if (!ui.ab || !still) hand(g, fx, y + t / 2 + (still ? 0 : mem.up) * (small ? 24 : 54), hz, ui.gather ? .28 : ui.ab ? min(1, m.t * 2.5) : 1);
      if (mem.sup > 0) {
        /* 양쪽 끝을 받친 나무 받침대 */
        g.globalAlpha = mem.sup;
        for (const c of ui.rest === 2 || 'k' in ui ? [2, 98] : [3, 97]) {
          const x = X(c);
          pen.line(g, [[x, y + t / 2], [x, h]], '#c9a26c', small ? 6 : 11);
          pen.line(g, [[x - (small ? 9 : 17), y + t / 2 + 2], [x + (small ? 9 : 17), y + t / 2 + 2]], '#b08a55', small ? 5 : 8);
        }
        g.globalAlpha = 1;
      }
      /* 막대: 10 cm 마다 눈금 */
      at(g, fx, y, a, 1, () => {
        const L = X(0) - fx;
        pen.box(g, L, -t / 2, k, t, 4, '#d9a763');
        pen.box(g, L, -t / 2, k, t * .3, 3, 'rgba(255,255,255,.3)');
        for (let i = 1; i < 10; i++) pen.line(g, [[L + k * i / 10, t / 2], [L + k * i / 10, t / 2 - t * (i === 5 ? .7 : .42)]], '#7d5a2e', i === 5 ? 2.4 : 1.5);
        for (const c of ui.ab ? [0] : [0, 50, 100]) pen.text(g, `${c}`, clamp(L + k * c / 100, L + 9, L + k - 13), -t / 2 - (small ? 9 : 13), fs - 1, {c: '#7a6440'});
      });
      /* 사과 */
      const [ax, ay] = P(s.p, t / 2);
      if (s.n) {
        pen.line(g, [[ax, ay], [ax, ay + rope + (s.n - 1) * r * 2]], '#8a7a62', small ? 1.8 : 2.6);
        for (let i = 0; i < s.n; i++) {
          /* 하나 더 다는 사과는 아래에서 올라온다 */
          const q = i ? clamp(s.n - i, 0, 1) : 1;
          g.globalAlpha = q;
          apple(g, ax, ay + rope + r + i * r * 2.05 + (1 - q) * r * 2, r, i);
          g.globalAlpha = 1;
        }
      }
      if (ui.ab) ['가', '나', '다'].forEach((q, i) => {
        const x = X([50, 75, 99.4][i]), z = small ? 11 : 17, Y = y - t / 2 - (small ? 19 : 31);
        pen.area(g, [[x - z * .5, Y + z * .6], [x + z * .5, Y + z * .6], [x, y - t / 2 - 1]], C.blue);
        pen.dot(g, x, Y, z, C.blue);
        pen.text(g, q, x, Y, fs + 1, {halo: 0, c: '#fff', w: 600});
      });
      const gq = still ? 1 : key(m.t, [[0, 0], [.9, 0], [2.6, 1], [6.8, 1], [7.8, 0]]);
      if (ui.gather) {
        const U = small ? 34 : 74, q = gq, gx = X(X1(s)), y0 = y + t / 2, aw = small ? 4 : 7, N = 5;
        const al = clamp(1.6 - q * 1.6, 0, 1), c = v => `rgba(70,89,106,${v.toFixed(2)})`;
        for (let i = 0; i < N; i++) { const x = mix(X((i + .5) * 100 / N), gx, q); if (al > .02) pen.arrow(g, x, y0, x, y0 + U / N + (small ? 7 : 12), c(al), aw - 1); }
        if (al > .02) { const x = mix(ax, gx, q), Y = mix(ay + rope + r, y0, q); pen.arrow(g, x, Y, x, Y + U, c(al), aw); }
        if (q > .35) { pen.arrow(g, gx, y0, gx, y0 + U * 2 * ease((q - .35) / .65), G0, aw + 2); if (q > .9) pen.chip(g, '모은 무게', gx - (small ? 40 : 68), y0 + U * 1.4, fs, {c: G0, W: w}); }
      }
      if (ui.dist) {
        const gx = X1(s), Y = y - (small ? 30 : 52), one = (c0, c1, c, txt) => { pen.span(g, X(c0), Y, X(c1), Y, c, small ? 2.6 : 4, small ? 5 : 8); pen.chip(g, txt, (X(c0) + X(c1)) / 2, Y - (small ? 14 : 22), fs, {c, W: w}); };
        one(50, gx, C.orangeT, `${trim(gx - 50, 0)} cm`);
        one(gx, 100, APPLE, `${trim(100 - gx, 0)} cm`);
        pen.text(g, '막대의 가운데', X(50), y + t / 2 + (small ? 13 : 22), fs, {c: '#7a5a2a', w: 600});
      }
      if (ui.k === 1 && s.n && !still && !m.hold && !m.tw) {
        /* 막대의 무게와 사과의 무게를 나타내는 점이 무게중심으로 모인다. 지나온 길이는 질량과 반대로 나뉜다 */
        const u = since(m, 'z'), q = key(u, [[0, 0], [1, 0], [2.6, 1], [5.6, 1], [6.8, 0]]), R0 = small ? 5 : 8.5;
        g.globalAlpha = min(1, u * 3);
        for (const [c, M0, col] of [[50, 1, '#7a5a2a'], [s.p, s.n, APPLE]]) { const p = P(mix(c, X1(s), q)), z = R0 * sqrt(M0); if (abs(c - X1(s)) * q > 1) pen.line(g, [P(c), p], col, small ? 4 : 7); pen.dot(g, ...p, z + 2, '#fff'); pen.dot(g, ...p, z, col); }
        g.globalAlpha = 1;
      }
      if (ui.G || (ui.gather && gq > .9)) { const [x, Y] = P(X1(s)); mark(g, x, Y, (small ? 7 : 12) * (ui.gather ? ease((gq - .9) * 10) : 1)); if (!ui.gather && !ui.dist) pen.chip(g, `무게중심 ${trim(X1(s), 1)}`, clamp(x, m.A.x0 + (small ? 50 : 80), w - (small ? 50 : 80)), Y - (small ? 32 : 50), fs, {c: G0, W: w}); }
      if (ui.k) for (const q of stick.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'f' ? C.blue : C.orange, 'x', m.hot === q.id || m.hold === q.id, small ? 10 : 13);
    },
  };
  /* 물고기 모양 판을 못에 매단다 (단위 1 은 판 길이의 절반쯤) */
  const FISH = [[-1.05, .02], [-.82, .3], [-.5, .5], [-.2, .58], [-.02, .98], [.28, .62], [.52, .34], [.78, .16], [1.2, .56], [1.08, .04], [1.22, -.42], [.8, -.1], [.45, -.32], [.05, -.46], [-.4, -.42], [-.82, -.22]], FG = M.polyCentroid(FISH);
  const HOLES = [[-.86, .1], [1.1, .4], [.0, .82]];
  function fish(g, w, h, m) {
    const {A, small, ui, mem, fs} = m, mode = ui.hang, cx = A.x0 + (w - A.x0) * .48, y0 = A.y0 + (small ? 26 : 44), k = min((h - y0 - (small ? 14 : 30)) / 2.35, (w - A.x0) / 3.2);
    const T = still ? 99 : m.t % 12, eq = i => M.hangAngle(HOLES[i], FG);
    let H = HOLES[1], a = eq(1), l1 = 0, l2 = 0, done = 0, fade = 1, env = 0;
    if (mode === 1) {
      const swing = (a0, a1, t) => a1 + (a0 - a1) * exp(-1.7 * t) * cos(5.2 * t), a0 = eq(0), a1 = eq(1);
      /* 멈춘 판을 떼어 다른 구멍에 걸었다가(u 0 → 1), 끝나면 처음 구멍에 다시 건다 */
      const u = still ? 1 : T < 11 ? ease((T - 3.8) / .9) : 1 - ease(T - 11);
      H = [0, 1].map(n => mix(HOLES[0][n], HOLES[1][n], u));
      a = T < 3.8 ? swing(a0 + 1, a0, T) : T < 4.7 ? mix(a0, a1 - 1.1, u) : T < 11 || still ? swing(a1 - 1.1, a1, T - 4.7) : mix(a0 + 1, a1, u);
      l1 = ease((T - 2.8) / .8);
      l2 = ease((T - 7.5) / .8);
      fade = still ? 1 : 1 - ease((T - 11) / .7);
      done = ease((T - 8.4) / .5) * fade;
    } else if (mode === 3) {
      /* 선을 그은 뒤에 판을 밀었다 놓으면, 흔들리다가 선이 곧게 섰을 때 멈춘다 */
      const t = still ? 99 : since(m, 'r'), u = (t - 1.8) % 6.5;
      l2 = ease(t / .9);
      done = ease((t - .8) / .5);
      if (!still && t > 1.8) { env = .34 * (u < .7 ? ease(u / .7) : exp(-1.1 * (u - .7))); a += env * (u < .7 ? 1 : cos(4.4 * (u - .7))); }
    }
    const Q = v => { const [x, y] = M.rotate([v[0] - H[0], v[1] - H[1]], a); return [cx + x * k, y0 + y * -k]; };
    /* 판자벽의 못 */
    const P = FISH.map(Q);
    pen.area(g, P.map(p => [p[0] + (small ? 3 : 6), p[1] + (small ? 4 : 8)]), 'rgba(120,85,40,.16)');
    pen.area(g, P, '#7fb6cf');
    g.lineJoin = 'round';
    pen.line(g, [...P, P[0]], '#5f9ab5', small ? 5 : 9);
    const E = Q([-.68, .14]), mo = [Q([-.98, -.06]), Q([-.84, -.1])];
    pen.dot(g, E[0], E[1], k * .065, '#fff');
    pen.dot(g, E[0], E[1], k * .034, '#23303b');
    pen.line(g, mo, '#4c839c', small ? 2 : 3);
    for (const [x, y] of [[-.3, .2], [-.1, .02], [-.3, -.14], [.12, .22], [.32, .02], [.12, -.16]]) { const o = [-.07, 0, .07].map(d => Q([x + (d ? .05 : 0) * 1, y + d])); pen.line(g, o, 'rgba(255,255,255,.55)', small ? 1.8 : 3); }
    /* 그어 둔 선: 판에 붙어서 같이 돈다 */
    const cut = (hi, q, c) => {
      if (q < .02) return;
      const s0 = HOLES[hi], d = [FG[0] - s0[0], FG[1] - s0[1]], n = hypot(...d), L = 1.75 * q, e = [s0[0] + d[0] / n * L, s0[1] + d[1] / n * L];
      g.globalAlpha = fade;
      pen.line(g, [Q(s0), Q(e)], c, small ? 2.6 : 4, [9, 6]);
      g.globalAlpha = 1;
    };
    if (mode === 1) { cut(0, l1, C.orange); cut(1, l2, C.red); } else if (mode === 3) cut(1, l2, C.red);
    for (const q of mode === 1 ? [0, 1] : [1]) { const p = Q(HOLES[q]); pen.dot(g, ...p, small ? 4 : 6.5, '#fff'); pen.dot(g, ...p, small ? 2.4 : 4, '#5b6873'); }
    /* 못과 추 */
    pen.dot(g, cx, y0, small ? 5 : 8, '#5b6873');
    pen.dot(g, cx - 1, y0 - 1, small ? 2 : 3, '#dfe5ea');
    if (mode === 1) {
      const yb = min(h - (small ? 9 : 18), y0 + k * 2.2);
      pen.line(g, [[cx, y0], [cx, yb]], '#46596a', small ? 1.4 : 2);
      pen.area(g, [[cx - (small ? 5 : 9), yb - (small ? 8 : 14)], [cx + (small ? 5 : 9), yb - (small ? 8 : 14)], [cx, yb + (small ? 5 : 10)]], '#d99a2b');
      if (done > .05) { const p = Q(FG); mark(g, ...p, (small ? 7 : 12) * done); if (done > .9) pen.chip(g, '무게중심', p[0] + (small ? 46 : 76), p[1], fs + 1, {c: G0, W: w}); }
    } else {
      pen.line(g, [[cx, y0], [cx, y0 - (small ? 22 : 42)]], '#46596a', small ? 1.6 : 2.4);
      const mid = [FG[0] - .4, FG[1] + .3], low = [FG[0] - .05, FG[1] - .32];
      [mid, FG, low].forEach((v, n) => { const p = Q(v), on = n === 1 && mode === 3 ? done : 0; if (on < 1) pen.dot(g, ...p, small ? 5 : 8, '#23303b'); if (on > 0) mark(g, ...p, (small ? 7 : 12) * on);
        /* 폰에서는 크게 흔들리는 동안 글자가 옆 점에 닿아서 잠깐 감춘다 */
        g.globalAlpha = small ? 1 - ease((env - .06) / .08) : 1;
        pen.text(g, '가나다'[n], p[0] + (n === 0 ? -1 : 1) * (small ? 14 : 23), p[1], fs + 3, {w: 600});
        g.globalAlpha = 1;
      });
    }
  }
  function hammer(g, w, h, m) {
    const {A, small, ui, fs} = m, k = min((w - A.x0) / 38, small ? 9 : 20), y = A.y0 + (h - A.y0) * .5, x = A.x0 + (w - A.x0) * .2, H = small ? .5 : 1;
    if (ui.hammer === 2) hand(g, x + 5 * k, y + k * 1.1, small ? .5 : .92);
    pen.box(g, x - 2 * k, y - k, 32 * k, k * 2, k * .9, '#c98a4b');
    pen.box(g, x - 2 * k, y - k, 32 * k, k * .6, k * .3, 'rgba(255,255,255,.28)');
    pen.box(g, x + 21 * k, y - 1.25 * k, 9.4 * k, k * 2.5, k * 1.1, '#3f78b5');
    pen.box(g, x - 2 * k, y - 4.2 * k, 4 * k, 8.4 * k, k * .7, '#6f7d88');
    pen.box(g, x - 2.6 * k, y - 5 * k, 5.2 * k, 2 * k, k * .5, '#8c99a3');
    pen.area(g, [[x - 2 * k, y + 4 * k], [x + 2 * k, y + 4 * k], [x + .4 * k, y + 6.6 * k], [x - .4 * k, y + 6.6 * k]], '#8c99a3');
    const Y = y - (small ? 60 : 124);
    for (const c of [0, 20]) { pen.dot(g, x + c * k, y, small ? 4 : 6.5, '#23303b'); pen.line(g, [[x + c * k, y - 6], [x + c * k, Y]], 'rgba(58,74,88,.45)', 1.6, [5, 5]); }
    /* 답: 머리의 무게 점과 자루의 무게 점이 무게중심으로 모인다. 3배 무거운 쪽은 3분의 1만 온다 */
    const q = ui.hammer === 1 ? 0 : still ? 1 : key(since(m, 'r'), [[0, 0], [.7, 0], [2.4, 1], [6.9, 1], [7.9, 0]]);
    if (q < 1) {
      pen.span(g, x, Y, x + 20 * k, Y, INK, small ? 2.6 : 4, small ? 5 : 8);
      if (ui.hammer === 1) pen.chip(g, '20 cm', x + 10 * k, Y, fs + 1, {c: INK, W: w});
    }
    if (q > 0) {
      const p = x + 5 * k * q, r = x + (20 - 15 * q) * k;
      if (q > .12) { pen.span(g, x, Y, p, Y, APPLE, small ? 2.6 : 4, small ? 5 : 8); pen.span(g, r, Y, x + 20 * k, Y, C.orangeT, small ? 2.6 : 4, small ? 5 : 8); }
      if (q < 1) for (const [X0, z, c] of [[p, 1.7, APPLE], [r, 1, C.orangeT]]) { pen.dot(g, X0, y, (small ? 4.5 : 7.5) * z + 2, '#fff'); pen.dot(g, X0, y, (small ? 4.5 : 7.5) * z, c); }
      if (q > .95) {
        pen.chip(g, '5 cm', x + 2.5 * k, Y - (small ? 15 : 24), fs, {c: APPLE, W: w});
        pen.chip(g, '15 cm', x + 12.5 * k, Y, fs, {c: C.orangeT, W: w});
        mark(g, x + 5 * k, y, (small ? 7 : 12) * ease((q - .95) * 20));
      }
    }
    pen.text(g, '머리 3', x + (small ? 26 : 52), y - (small ? 28 : 62), fs + 1, {al: 'left', w: 600});
    pen.text(g, '자루 1', x + 20 * k, y + (small ? 22 : 40), fs + 1, {w: 600});
  }

  /* ── 2. 기울임 시험대에 올린 이층 버스 ── */
  const TC = s => M.tipAngle(s.b, s.h), HOLD = s => M.verdict(s.b, s.h, s.th, 1e-9), DT = .02;
  /* 각도(°)가 a 만큼 기운 버스의 각가속도 (°/s²). 바퀴를 축으로 중력만 받는다 */
  const spin = (b, h, a) => M.tipAccel(b, h, a) / RAD;
  /* 시험대에 앉은 버스를 0.2초 동안 툭 밀면 들렸다가 중력으로 도로 앉는다. 가장 높이 들린 각이 pk 가 되는 세기를 찾아 0.02초마다의 각을 담는다 */
  const tap = (() => {
    let K = '', R = null;
    return (b, h, th, pk) => {
      const k = [b, h, th, pk].join();
      if (k === K) return R;
      const run = w1 => {
        const L = [0];
        let p = 0, w = 0, up = 0;
        for (let t = 0; t < 6; t += DT) { w += (t < .2 ? w1 / .2 : spin(b, h, th + p)) * DT; p += w * DT; up = max(up, p); if (p > pk * 1.5) break; L.push(max(0, p)); if (p <= 0) break; }
        return [L, up];
      };
      let lo = 0, hi = 90;
      for (let i = 0; i < 16; i++) { const w = (lo + hi) / 2; if (run(w)[1] > pk) hi = w; else lo = w; }
      K = k;
      return R = run(lo)[0];
    };
  })();
  /* 버스 옆구리를 미는 손 (x, y 가 손바닥) */
  const palm = (g, x, y, z, al = 1) => { if (al <= 0) return; g.save(); g.globalAlpha = min(1, al); at(g, x, y, 0, z, () => { pen.line(g, [[-92, 46], [-62, 14], [-14, 0]], '#3f8f5c', 22); pen.box(g, -24, -13, 24, 27, 10, '#f0c7a0'); }); g.restore(); };
  const city = (g, w, h, yb, small) => {
    pen.fade(g, 0, 0, w, h, '#d6e8f7', '#f7fafc');
    const z = small ? .5 : 1;
    [[0, 70, 90], [76, 60, 150], [140, 84, 74], [232, 56, 190], [292, 96, 110], [396, 60, 160], [462, 100, 84], [570, 58, 200], [634, 90, 120], [730, 64, 170], [800, 104, 92], [910, 60, 180], [976, 92, 116], [1074, 62, 150], [1142, 108, 88], [1256, 70, 170]].forEach(([x, W, H], i) => { pen.box(g, x * z, yb - H * z, W * z, H * z + 4, 3, i % 2 ? '#d5e1ec' : '#dfe9f2'); for (let r = 0; r < H / 34 - 1; r++) for (let c = 0; c < 3; c++) pen.box(g, (x + 10 + c * (W - 16) / 3) * z, yb + (-H + 12 + r * 30) * z, 9 * z, 13 * z, 1.5, 'rgba(255,255,255,.7)'); });
    g.fillStyle = '#c3ccd4';
    g.fillRect(0, yb, w, h - yb);
    pen.line(g, [[0, yb], [w, yb]], '#a9b4be', 2);
    for (let x = (small ? 10 : 30); x < w; x += small ? 60 : 120) pen.box(g, x, yb + (h - yb) * .62, small ? 30 : 60, small ? 3 : 6, 2, '#f4f6f8');
  };
  /* 뒤에서 본 버스. 원점은 오른쪽 바퀴가 닿은 곳, 1 m = k. up 은 위층 손님 수 (모두 5명) */
  const bus = (g, b, up, col) => {
    const c = -b / 2, W = b + .36, L = c - W / 2, H = 4.15;
    for (const x of [-b, -.34]) pen.box(g, x, -.62, .34, .62, .1, '#33404c');
    pen.box(g, L, -H, W, H - .3, .22, col);
    pen.box(g, L, -H, W, .2, .1, 'rgba(255,255,255,.35)');
    pen.box(g, L, -2.3, W, .24, .02, '#fff4d8');
    pen.box(g, L + .12, -.5, W - .24, .16, .05, '#33404c');
    for (const [y, n] of [[-3.72, up], [-1.86, 5 - up]]) {
      pen.box(g, L + .16, y, W - .32, 1.05, .1, '#dcefff');
      for (let i = 0; i < n; i++) {
        const x = L + .16 + (W - .32) * (i + .5) / 5 + (n < 5 ? (5 - n) * (W - .32) / 10 : 0), f = ['#f2c9a4', '#e6b48a', '#f5d3b3', '#d9a47a', '#f0c7a0'][(i + (y < -3 ? 0 : 2)) % 5];
        pen.box(g, x - .17, y + .62, .34, .43, .12, ['#3f78b5', '#3f8f5c', '#d9952b', '#8d5aa8', '#c2556a'][(i + (y < -3 ? 1 : 3)) % 5]);
        pen.dot(g, x, y + .46, .155, f);
        g.beginPath();
        g.arc(x, y + .43, .165, PI, 0);
        g.fillStyle = ['#4a3527', '#2f2a28', '#7a5230', '#54402f', '#c08a3e'][i % 5];
        g.fill();
      }
      pen.line(g, [[c, y], [c, y + 1.05]], 'rgba(120,140,155,.55)', .05);
    }
    for (const x of [L + .14, L + W - .4]) pen.box(g, x, -.86, .26, .16, .05, '#ffd25e');
  };
  const table = (g, x, y, k, b, a, small) => {
    /* 기울임 시험대와 밀어 올리는 기둥 */
    const L = (b + .9) * k, p = [x - L * .8 * cos(a), y - L * .8 * sin(a)], t = small ? 6 : 11;
    if (a > .01) { pen.line(g, [[p[0] + 8, y + t], p], '#8c99a3', small ? 5 : 10); pen.line(g, [[p[0] + 8, y + t], [mix(p[0] + 8, p[0], .55), mix(y + t, p[1], .55)]], '#5f6d79', small ? 8 : 16); }
    at(g, x, y, a, 1, () => { pen.box(g, -L, 0, L + (small ? 10 : 18), t, 3, '#e3a92f'); for (let i = 0; i < 9; i++) pen.area(g, [[-L + L * i / 9 + 4, 0], [-L + L * i / 9 + 4 + t, 0], [-L + L * i / 9 + 4 + t * .4, t], [-L + L * i / 9 + 4 - t * .6, t]], '#46515b'); });
    pen.dot(g, x + (small ? 6 : 11), y + t * .6, small ? 5 : 9, '#5f6d79');
  };
  const RED = '#d6503a', BLUE = '#3f86c4', upN = h => clamp(round((h - 1) / 1.1 * 5), 0, 5);
  const geo2 = m => { const {w, h, A, small} = m, k = min((h - A.y0 - (small ? 26 : 56)) / 4.95, small ? 44 : 76), yb = h - (small ? 22 : 46); return {k, yb, x: A.x0 + (w - A.x0) * (small ? .4 : .42)}; };
  const tilt = {
    k: '기울이기', nick: '이층 버스 기울이기',
    s: {h: 1.5, b: 2, th: 20}, b: {h: 1.5, b: 2, th: 20}, act: 'h', cols: '1.1fr 1.15fr 1fr',
    n: {
      h: {i: 1, at: [0, 0], n: '무게중심의 높이', u: 'm', d: 1, min: .8, max: 2.4, step: .1, x0: .8, c: G0},
      b: {i: 1, at: [0, 1], n: '바퀴 사이의 폭', u: 'm', d: 1, min: 1.6, max: 2.8, step: .1, c: C.green},
      T: {at: [1, 0], n: '넘어지기 시작하는 각', u: '°', c: C.red, f: TC, fmt: x => trim(x, 0), e: s => `tan θ = ${tint(C.green, trim(s.b / 2, 2))} ÷ ${tint(G0, num(s.h, 1))}`, lo: () => 0, hi: () => 60},
      th: {i: 1, at: [1, 1], n: '시험대를 기울인 각', u: '°', min: 0, max: 50, step: 1, c: C.orange, t: C.orangeT},
      S: {at: [2, .5], n: '버스는', c: INK, f: s => (HOLD(s) === 'tip' ? 1 : HOLD(s) === 'edge' ? .5 : 0), fmt: x => (x === 1 ? '넘어져요' : x ? '경계' : '버텨요'), plain: 1, e: s => (HOLD(s) === 'tip' ? '중력선이 바퀴 바깥' : HOLD(s) === 'edge' ? '중력선이 바퀴 바로 위' : '중력선이 두 바퀴 사이')},
    },
    l: [['h', 'T', '높을수록 작아요'], ['b', 'T'], ['T', 'S', '더 기울이면 넘어져요'], ['th', 'S']],
    claim({s}) { const v = HOLD(s); return v === 'tip' ? `${trim(TC(s), 0)}°를 넘겨 기울여서<br>버스가 넘어져요` : v === 'edge' ? '중력선이 바퀴에 딱 걸린<br>경계예요' : `${trim(TC(s), 0)}°보다 작게 기울여서<br>버스가 버텨요`; },
    steps: [
      {
        k: '예상', h: '똑같은 이층 버스 두 대예요.<br>어느 쪽이 먼저 넘어질까요?', p: '한 대는 손님이 모두 아래층에, 한 대는 모두 위층에 탔어요. 시험대를 천천히 기울일 거예요.',
        s: {h: 1.5, b: 2, th: 0}, show: [], lit: [], fix: 1, ui: {two: 1, nt: 1}, ask: ['아래층에 탄 버스', '위층에 탄 버스', '동시에 넘어진다'], ok: 1,
        a: {h: '위층에 탄 버스가<br>먼저 넘어져요', p: ['무게는 같아도 무게중심이 높은 버스가 먼저 넘어가요. 언제 넘어가는지 볼까요?', '맞아요. 두 버스의 무게는 같아요. 다른 것은 무게중심의 높이예요.', '무게는 같지만 무게중심의 높이가 달라요. 높은 쪽이 먼저 넘어가요.'], show: [], ui: {two: 2, nt: 1}},
        go: '언제 넘어갈까요?',
      },
      {
        k: '사이', h: '중력선이 바퀴 사이에 있으면<br>되돌아와요', p: '무게중심에서 아래로 곧게 그은 선을 보세요. 두 바퀴 사이에 있으면 중력은 버스를 시험대 쪽으로 돌려요. 그래서 다시 앉아요.',
        s: {h: 1.5, b: 2, th: 20}, act: 'th', show: ['S'], lit: ['th', 'S'], fix: 1, ui: {line: 1, turn: 1},
      },
      {
        k: '바깥', h: '선이 바퀴 바깥으로 나가면<br>넘어져요', p: '40°로 기울이면 선이 아래쪽 바퀴를 지나쳐요. 이제 중력은 버스를 바깥으로 돌려요. 조금이라도 넘어서면 스스로 돌아오지 못해요.',
        s: {h: 1.5, b: 2, th: 40}, act: 'th', show: ['S'], lit: ['th', 'S'], fix: 1, ui: {line: 1, loop: 1},
      },
      {
        k: '낮고 넓게', h: '무게중심이 낮고 폭이 넓으면<br>더 많이 기울여도 버텨요', p: '무게중심에서 바퀴까지 그은 선이 똑바로 설 때 넘어지기 시작해요. 그래서 넘어지는 각은 (폭의 절반) ÷ (높이)로 정해져요. 경주용 차가 낮고 넓은 까닭이에요.',
        s: {h: 1, b: 2.4, th: 0}, b: {h: 1.5, b: 2, th: 0}, show: ['T'], lit: ['h', 'b', 'T'], fix: ['th'], ui: {tri: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => tilt.claim(m), p: '무게중심을 위아래로 끌고, 시험대를 기울여 보세요. <b>tan θ = (폭의 절반) ÷ (무게중심의 높이)</b>', s: {h: 1.5, b: 2, th: 20}, ui: {line: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '막 넘어지기 시작하는 각에<br>시험대를 맞춰 보세요', p: '무게중심은 1.2 m 높이에 있고, 바퀴 사이는 2.4 m예요. 버스는 줄로 붙잡아 두었어요. 각을 정하고 줄을 풀어 보세요.',
            s: {h: 1.2, b: 2.4, th: 20}, b: {h: 1.2, b: 2.4, th: 20}, act: 'th', show: [], fix: ['h', 'b'], ui: {strap: 1, k: 2}, btn: '줄 풀기', after: {strap: 0, line: 1, k: 0}, throw: () => 1.6,
            ok: m => abs(m.s.th - 45) < .6, yes: '맞았어요. 45°예요', yp: '폭의 절반이 1.2 m, 높이도 1.2 m예요. 둘이 같으니 tan θ = 1, 45°예요. 이때 중력선이 바퀴가 닿은 곳을 지나요.',
            no: ({s}) => (s.th > 45 ? '이미 넘어졌어요. 폭의 절반과 높이를 견줘 보세요.' : '아직 버텨요. 폭의 절반과 높이를 견줘 보세요.'),
          },
          {
            h: '책장은 몇 도까지 기울여도<br>제자리로 돌아올까요?', p: '폭 0.4 m, 높이 1.2 m이고 무게중심은 한가운데예요. tan 18°는 약 1/3, tan 9°는 약 1/6, tan 34°는 약 2/3예요.',
            s: {h: 1.2, b: 2, th: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {shelf: 1}, after: {shelf: 2}, ask: ['약 9°', '약 18°', '약 34°'], ok: 1,
            yes: '맞았어요. 약 18°예요', yp: '폭의 절반 0.2 m를 무게중심의 높이 0.6 m로 나누면 1/3이에요. 키가 크고 좁은 책장은 벽에 고정해야 해요.',
            why: ['책장의 높이로 나눈 값이에요. 무게중심은 그 절반 높이에 있어요.', '', '폭 전체로 나눈 값이에요. 무게중심에서 모서리까지는 폭의 절반이에요.'],
          },
          {
            h: '버스가 10배 무거워지면<br>넘어지는 각은 어떻게 될까요?', p: '짐을 골고루 실어서 무게중심의 자리는 그대로예요.',
            s: {h: 1.5, b: 2, th: 0}, show: [], lit: [], fix: 1, ui: {heavy: 1}, after: {heavy: 2}, ask: ['작아진다', '그대로다', '커진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '넘어뜨리는 효과도 되돌리는 효과도 함께 10배가 돼요. 넘어지는 각은 무게중심의 높이와 폭으로만 정해져요.',
            why: ['넘어지는 각의 식에 질량이 들어 있었나요?', '', '무거우면 밀기는 힘들어요. 그런데 기울였을 때 중력선의 자리가 달라질까요?'],
          },
          {
            h: '오뚝이는 왜<br>다시 일어설까요?', p: '바닥이 둥글고, 아래쪽에 무거운 추가 들어 있어요.',
            s: {h: 1.5, b: 2, th: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {toy: 1}, after: {toy: 2}, ask: ['기울면 무게중심이 올라가서', '바닥에 달라붙어서', '전체가 가벼워서'], ok: 0,
            yes: '맞았어요. 무게중심이 올라가요', yp: '기울이면 무게중심이 바닥에 닿은 곳의 반대쪽에 놓여요. 중력이 늘 처음 자세로 되돌려요. 크레인도 뒤쪽에 무거운 추를 달아 무게중심을 받침 안에 두어요.',
            why: ['', '붙어 있다면 기울일 수도 없어요. 기울였을 때 무게중심이 어디로 가는지 보세요.', '가벼운 컵은 다시 일어서지 않아요. 무게가 어디에 몰려 있는지 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const G = geo2(m), a = (m.mem.th || 0) * RAD, L = (s.b + .9) * G.k * 1.02, z = [{id: 'th', x: G.x - L * cos(a), y: G.yb - L * sin(a), r: small ? 30 : 42}];
      if (ui.k === 1 && !m.mem.ph) { const A = a + (m.mem.nu || 0) * RAD, c = [-s.b / 2 * G.k, -s.h * G.k]; z.push({id: 'h', x: G.x + c[0] * cos(A) - c[1] * sin(A), y: G.yb + c[0] * sin(A) + c[1] * cos(A), r: small ? 28 : 38}); }
      return z;
    },
    pull(m, id, x, y) {
      const G = geo2(m), {s} = m;
      if (id === 'th') m.set({th: clamp(round(atan2(G.yb - y, G.x - x) / RAD), 0, 50)}, 'th');
      else { const a = (m.mem.th || 0) * RAD; m.set({h: clamp(round(((x - G.x) * sin(a) - (y - G.yb) * cos(a)) / G.k * 10) / 10, .8, 2.4)}, 'h'); }
    },
    touch(m) { m.mem.z = null; },
    drop(m) { m.mem.z = null; },
    enter(m) { m.mem = {th: 0, ph: 0, w: 0, a: 0, nu: 0, g: 0, gw: 0}; },
    tick(m, e) {
      const q = m.mem, {ui, s} = m, S = ui.two ? {h: 1.9, b: 2, th: ui.two === 2 ? 32 : still ? 0 : key(m.t, [[0, 0], [.7, 0], [2, 4], [3, 4], [4.3, 0], [5.2, 0]])} : s;
      q.a = (q.a || 0) + e;
      if (q.up > 0) {
        /* 넘어진 버스를 세우고 시험대도 도로 눕힌 다음에 되풀이한다 */
        q.up += e;
        const z = 1 - ease(q.up / 1.3);
        q.th = q.up0[0] * z;
        q.ph = q.up0[1] * z;
        if (q.up > 1.9) Object.assign(q, {up: 0, th: 0, ph: 0, w: 0, d: 0});
        return;
      }
      if (!still) tilt.sway(m, e);
      const go = S.th, v = m.hold === 'th' || still ? 1e4 : ui.two || ui.loop ? 15 : 40;
      q.th = (q.th || 0) + clamp(go - (q.th || 0), -v * e, v * e);
      const free = !(ui.strap && ui.wait !== 0) && !ui.shelf && !ui.toy;
      if (free && M.verdict(S.b, S.h, q.th, 1e-9) === 'tip') {
        if (still) q.ph = 90 - q.th;
        else {
          q.w = max(q.w || 0, 2) + spin(S.b, S.h, q.th + (q.ph || 0)) * e;
          q.ph = min(90 - q.th, (q.ph || 0) + q.w * e);
          if (q.ph >= 90 - q.th - .01) { q.d = (q.d || 0) + e; q.w = 0; if ((ui.loop || ui.two) && q.d > 2.6) { q.up = e; q.up0 = [q.th, q.ph]; } }
        }
      } else { q.ph = max(0, (q.ph || 0) - 160 * e); q.w = 0; q.d = 0; }
    },
    /* 저절로 하는 시험. nu: 버스가 바퀴를 축으로 시험대에서 들린 각, hx·ha: 미는 손의 물러난 거리와 진하기, g: 함께 민 회색 버스의 각 */
    sway(m, e) {
      const q = m.mem, {ui, s} = m, busy = m.hold || m.tw, edge = ui.tri || ui.heavy === 2;
      q.ha = 0;
      if (!busy && edge) {
        /* 넘어지기 시작하는 각까지 천천히 밀었다가 도로 앉힌다 */
        const u = since(m, 'z') % 8.2, tc = TC(s), g0 = TC(m.b), K = [[0, 0], [.9, 0], [3.7, tc], [7, tc], [8.2, 0]];
        q.nu += clamp(key(u, K) - q.nu, -90 * e, 90 * e);
        if (u < .9) { q.g = max(0, q.g - 150 * e); q.gw = 0; }
        if (u > 7) q.g = (q.g0 || 0) * (1 - ease((u - 7) / 1.2));
        else if (u >= .9) {
          if (q.g < g0) q.g = min(q.nu, g0 + .01);
          else if (q.g < 90) { q.gw = max(q.gw, 2) + spin(m.b.b, m.b.h, q.g) * e; q.g = min(90, q.g + q.gw * e); }
          q.g0 = q.g;
        }
        q.ha = u < .9 ? ease((u - .3) / .5) : 1 - ease((u - 7.9) / .3);
        q.hx = u < .9 ? 1 - ease((u - .3) / .5) : 0;
        return;
      }
      if (!busy && (ui.turn || ui.k === 1) && abs(q.th - s.th) < .01 && HOLD(s) === 'restore') {
        /* 넘어지지 않을 만큼만 툭 민다 */
        const L = tap(s.b, s.h, s.th, min(9, (TC(s) - s.th) * .65)), u = since(m, 'z') % max(5.2, L.length * DT + 3), i = (u - 1.1) / DT, n = floor(i);
        q.nu += clamp((n < 0 || n >= L.length - 1 ? 0 : mix(L[n], L[n + 1], i - n)) - q.nu, -90 * e, 90 * e);
        q.ha = u < 1.1 ? ease((u - .5) / .4) : 1 - ease((u - 1.5) / .4);
        q.hx = u < 1.1 ? 1 - ease((u - .5) / .55) : ease((u - 1.32) / .5) * .8;
        return;
      }
      q.z = null;
      q.nu = max(0, q.nu - 90 * e);
      q.g = max(0, q.g - 120 * e);
      q.gw = 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, fs = m.fs, G = geo2(m), {k, yb} = G, a = (mem.th || 0) * RAD, ph = (mem.ph || 0) * RAD;
      if (ui.shelf) return shelf(g, w, h, m);
      if (ui.toy) return toy(g, w, h, m);
      city(g, w, h, yb, small);
      if (ui.two) {
        const z = k * (small ? .66 : .68), W = w - A.x0;
        [[.3, 0, BLUE, '아래층에 탔어요'], [small ? .58 : .56, 5, RED, '위층에 탔어요']].forEach(([q, up, c, t], i) => {
          const x = A.x0 + W * q;
          table(g, x, yb, z, 2, a, small);
          at(g, x, yb, a + (i ? ph : 0), z, () => bus(g, 2, up, c));
          if (!mem.th || ui.two === 1) pen.chip(g, t, x - z * cos(a) + 4.15 * z * sin(a), yb - z * sin(a) - 4.15 * z * cos(a) - (small ? 14 : 24), fs, {c: '#33424f', W: w});
          else { const y = [1.3, 1.9][i], A2 = a + (i ? ph : 0), gx = x - cos(A2) * z + sin(A2) * y * z, gy = yb - sin(A2) * z - cos(A2) * y * z; mark(g, gx, gy, small ? 6 : 10); }
        });
        return;
      }
      const nu = still ? 0 : mem.nu || 0, x = G.x, tt = a + ph + nu * RAD, R = (u, v) => [x + u * k * cos(tt) + v * k * sin(tt), yb + u * k * sin(tt) - v * k * cos(tt)];
      table(g, x, yb, k, s.b, a, small);
      const gg = still ? 0 : (mem.g || 0) * RAD;
      if (ui.tri) at(g, x, yb, gg, k, () => { g.globalAlpha = .16; bus(g, 2, upN(1.5), '#55636f'); g.globalAlpha = 1; });
      if (!still && mem.ha > 0) { const p = R(-s.b - .2, 3.05); palm(g, p[0] - mem.hx * (small ? 24 : 46), p[1] + mem.hx * (small ? 6 : 12), small ? .5 : .9, mem.ha); }
      at(g, x, yb, tt, k, () => bus(g, s.b, upN(s.h), RED));
      const c = R(-s.b / 2, s.h);
      if (ui.strap && ui.wait !== 0) { const p = R(-s.b - .18, 3.1), e = [x - (s.b + 2.1) * k * 1, yb]; pen.line(g, [p, [max(A.x0 + 6, e[0]), e[1]]], '#6b5436', small ? 2.4 : 4); pen.dot(g, max(A.x0 + 6, e[0]), e[1], small ? 4 : 7, '#46515b'); pen.dot(g, ...p, small ? 3 : 5, '#46515b'); }
      if (ui.line) {
        const out = c[0] > x + .5, col = out ? C.red : C.green, y = yb + (small ? 12 : 24), l = [x - s.b * k * cos(a)];
        pen.line(g, [[c[0], c[1]], [c[0], y]], '#fff', small ? 5 : 8);
        pen.line(g, [[c[0], c[1]], [c[0], y]], col, small ? 2.6 : 4, [9, 6]);
        pen.arrow(g, c[0], c[1], c[0], c[1] + (small ? 34 : 64), WT, small ? 5 : 8);
        if (!ph) {
          pen.line(g, [[l[0], y], [x, y]], '#fff', small ? 9 : 15);
          pen.line(g, [[l[0], y], [x, y]], C.green, small ? 5 : 9);
          pen.dot(g, c[0], y, small ? 4.5 : 8, col);
        }
      }
      if (ui.turn && !ph && mem.th > 4) {
        const r = 4.5 * k / 1.9, a0 = -PI / 2 + tt - .02, a1 = a0 - .42;
        g.beginPath();
        g.arc(x, yb, r * 1.9, a1, a0);
        g.strokeStyle = C.green;
        g.lineWidth = small ? 4 : 7;
        g.stroke();
        const e = [x + cos(a1) * r * 1.9, yb + sin(a1) * r * 1.9], t = [sin(a1), -cos(a1)], n = [cos(a1), sin(a1)], z = small ? 9 : 16;
        pen.area(g, [[e[0] + t[0] * z, e[1] + t[1] * z], [e[0] + n[0] * z * .75, e[1] + n[1] * z * .75], [e[0] - n[0] * z * .75, e[1] - n[1] * z * .75]], C.green);
      }
      if (ui.tri) {
        const P = [x, yb], F = R(-s.b / 2, 0), tc = TC(s), r = small ? 26 : 48, bar = small ? 11 : 20;
        const B = [x - k * cos(gg) + 1.5 * k * sin(gg), yb - k * sin(gg) - 1.5 * k * cos(gg)];
        /* 바퀴에서 똑바로 올린 선: 빨간 선이 여기에 겹치면 넘어지기 시작한다 */
        if (nu > 1) { g.globalAlpha = ease((nu - 1) / 8); pen.line(g, [P, [x, yb - hypot(s.b / 2, s.h) * k - (small ? 16 : 30)]], '#33424f', small ? 1.6 : 2.2, [3, 5]); g.globalAlpha = 1; }
        pen.line(g, [B, P], 'rgba(85,99,111,.7)', small ? 2 : 3, [6, 6]);
        pen.dot(g, ...B, small ? 4.5 : 7.5, '#76838f');
        pen.line(g, [c, F], '#fff', small ? 5 : 8);
        pen.line(g, [c, F], G0, small ? 3 : 5);
        pen.line(g, [c, P], '#fff', small ? 5 : 8);
        pen.line(g, [c, P], C.red, small ? 3 : 5);
        pen.line(g, [R(-s.b / 2, -bar / k), R(0, -bar / k)], C.green, small ? 5 : 8);
        g.beginPath();
        g.arc(c[0], c[1], r, PI / 2 - tc * RAD + tt, PI / 2 + tt);
        g.strokeStyle = C.red;
        g.lineWidth = 2.4;
        g.stroke();
        pen.chip(g, `${trim(tc, 0)}°`, c[0] + r * 1.05 + (small ? 14 : 22), c[1] + r * .35, fs + 1, {c: C.red, W: w});
        const away = (small ? 40 : 66) + 9 * sin(tt);
        pen.chip(g, `높이 ${num(s.h, 1)} m`, (c[0] + F[0]) / 2 - away * cos(tt), (c[1] + F[1]) / 2 - away * sin(tt), fs, {c: G0, W: w});
        pen.chip(g, `폭의 절반 ${trim(s.b / 2, 2)} m`, x - s.b * k / 4 + (small ? 90 : 150), yb + bar, fs, {c: C.green, W: w});
      }
      if (ui.heavy) {
        at(g, x, yb, tt, 1, () => { for (let i = 0; i < 3; i++) pen.box(g, -s.b * k * (.86 - i * .27), -.98 * k, .5 * k, .5 * k, 3, ['#b98350', '#a5713b', '#c79355'][i]); });
        g.globalAlpha = 1 - ease(nu / 4);
        if (nu < 4) pen.chip(g, '짐을 가득 실은 버스', x - s.b * k / 2, yb - 4.15 * k - (small ? 2 : 6) + (small ? 12 : 18), fs, {c: '#33424f', W: w});
        g.globalAlpha = 1;
        if (nu > 1) {
          /* 답: 무거워도 같은 각에서 선이 똑바로 선다 */
          g.globalAlpha = ease((nu - 1) / 8);
          pen.line(g, [[x, yb], [x, yb - 1.803 * k - (small ? 16 : 30)]], '#33424f', small ? 1.6 : 2.2, [3, 5]);
          pen.line(g, [c, [x, yb]], '#fff', small ? 5 : 8);
          pen.line(g, [c, [x, yb]], C.red, small ? 3 : 5);
          pen.chip(g, `${trim(nu, 0)}°`, x + (small ? 40 : 66), yb - (small ? 14 : 24), fs + 1, {c: C.red, W: w});
          g.globalAlpha = 1;
        }
      }
      mark(g, ...c, small ? 7.5 : 13);
      if (ui.k) for (const q of tilt.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'th' ? C.orange : G0, q.id === 'th' ? a + PI / 2 : a + PI / 2, m.hot === q.id || m.hold === q.id, small ? 10 : 13);
    },
  };
  /* 책장 답: 15° 에서 놓으면 중력만으로 되돌아오고, 약 18° 에서는 선이 모서리에 걸린다 */
  const BACK = (() => { const L = []; let a = 15, w = 0; while (a > 0) { L.push(a); w += spin(.4, .6, a) * DT; a += w * DT; } return [...L, 0]; })();
  const lean = m => {
    const t = since(m, 'r'), u = t % 9, i = (u - 1.6) / DT, n = floor(i), v = u < 1.6 ? mix(t < 9 ? m.mem.sh ?? 11 : 0, 15, ease(u / 1.1)) : u < 3.6 ? (n < BACK.length - 1 ? mix(BACK[n], BACK[n + 1], i - n) : 0) : 18.43 * ease((u - 3.6) / 1.4) * (1 - ease((u - 8.2) / .8));
    return v;
  };
  function shelf(g, w, h, m) {
    const {A, small, ui, fs, mem} = m, yb = h - (small ? 20 : 44), k = (yb - A.y0 - (small ? 14 : 30)) / 1.42, x = A.x0 + (w - A.x0) * .52, th = (still ? 18.43 : ui.shelf === 2 ? lean(m) : mem.sh = 11 + 4 * sin((mem.a || 0) * 1.4)) * RAD;
    pen.fade(g, 0, 0, w, h, '#fdf3e2', '#fbead0');
    g.fillStyle = '#dcb988';
    g.fillRect(0, yb, w, h - yb);
    pen.line(g, [[0, yb], [w, yb]], '#c39c66', 2.5);
    for (let i = 0; i < 9; i++) pen.line(g, [[w * i / 8 - 40, h], [w * i / 8, yb]], 'rgba(120,80,30,.16)', 1.6);
    at(g, x, yb, th, k, () => {
      pen.box(g, -.4, -1.2, .4, 1.2, .015, '#a5713b');
      for (let r = 0; r < 4; r++) {
        pen.box(g, -.375, -1.175 + r * .292, .35, .27, .006, '#7f5429');
        for (let i = 0; i < 7; i++) { const H = .17 + ((i * 5 + r * 3) % 4) * .02; pen.box(g, -.368 + i * .048, -1.175 + r * .292 + .27 - H, .043, H, .004, ['#d9582f', '#3f78b5', '#3f8f5c', '#e0a63a', '#8d5aa8', '#f1ede4', '#c2556a'][(i + r * 2) % 7]); }
      }
    });
    const c = [x - .2 * k * cos(th) + .6 * k * sin(th), yb - .2 * k * sin(th) - .6 * k * cos(th)];
    if (ui.shelf === 2) { pen.line(g, [c, [c[0], yb + (small ? 10 : 22)]], '#fff', small ? 5 : 8); pen.line(g, [c, [c[0], yb + (small ? 10 : 22)]], th > 18.3 * RAD ? C.red : C.green, small ? 2.6 : 4, [9, 6]); }
    mark(g, ...c, small ? 7 : 12);
    const d = (u, v) => [x + u * k * cos(th) + v * k * sin(th), yb + u * k * sin(th) - v * k * cos(th)], p = d(-.2, 1.27), q = d(.07, .6);
    pen.chip(g, '폭 0.4 m', p[0], p[1], fs, {c: C.green, W: w});
    pen.chip(g, '높이 1.2 m', q[0] + (small ? 32 : 54), q[1], fs, {c: G0, W: w});
    if (ui.shelf === 2 && th > 18.3 * RAD) pen.chip(g, '18°', x - (small ? 74 : 130), yb - (small ? 10 : 18), fs + 1, {c: C.red, W: w});
  }
  function toy(g, w, h, m) {
    const {A, small, ui, mem, fs} = m, yb = h - (small ? 20 : 44), r = min((yb - A.y0) / 3.15, (w - A.x0) * .16), x = A.x0 + (w - A.x0) * .5, a = still ? .45 : .62 * cos((mem.a || 0) * 2.1), px = x + a * r;
    pen.fade(g, 0, 0, w, h, '#fdf3e2', '#fbead0');
    g.fillStyle = '#e9cfa2';
    g.fillRect(0, yb, w, h - yb);
    pen.line(g, [[0, yb], [w, yb]], '#cfae78', 2.5);
    oval(g, px, yb + 4, r * .8, small ? 4 : 8, 'rgba(120,85,40,.18)');
    at(g, px, yb - r, a, 1, () => {
      pen.dot(g, 0, 0, r, '#d6503a');
      g.beginPath();
      g.arc(0, 0, r, .18 * PI, .82 * PI);
      g.closePath();
      g.fillStyle = '#b93f2c';
      g.fill();
      pen.dot(g, 0, -r * 1.28, r * .68, '#f6d7b8');
      g.beginPath();
      g.arc(0, -r * 1.36, r * .72, PI * 1.02, PI * 1.98);
      g.closePath();
      g.fillStyle = '#d6503a';
      g.fill();
      pen.dot(g, 0, -r * 2.1, r * .12, '#f4c34a');
      for (const d of [-1, 1]) { pen.dot(g, d * r * .23, -r * 1.2, r * .055, '#33292a'); oval(g, d * r * .4, -r * 1.05, r * .1, r * .06, '#f0a48e'); }
      g.beginPath();
      g.arc(0, -r * 1.12, r * .16, .15 * PI, .85 * PI);
      g.strokeStyle = '#a0563c';
      g.lineWidth = max(2, r * .04);
      g.stroke();
      for (const y of [-.3, .02]) pen.dot(g, 0, r * y, r * .07, '#f4c34a');
    });
    const c = [px - sin(a) * r * .45, yb - r + cos(a) * r * .45];
    if (ui.toy === 2) {
      pen.line(g, [[px, yb], [px, yb - r * 1.1]], 'rgba(58,74,88,.6)', 2, [6, 6]);
      pen.arrow(g, c[0], c[1], c[0], c[1] + r * .72, WT, small ? 5 : 8);
      pen.chip(g, '닿은 곳', px + (a > 0 ? 1 : -1) * (small ? 40 : 66), yb + (small ? 9 : 20), fs, {c: INK, W: w});
      pen.dot(g, px, yb, small ? 4 : 7, INK);
    }
    mark(g, ...c, small ? 8 : 14);
  }

  /* ── 3. 벽에 기댄 사다리 ── */
  const LD = s => M.ladder(s.W / M.G, s.al), LEN = 4;
  const geo3 = m => { const {w, h, A, small} = m, yb = h - (small ? 26 : 62), k = min((yb - A.y0 - (small ? 10 : 22)) / 4.02, small ? 52 : 92), xw = A.x0 + (w - A.x0) * (small ? .74 : .77); return {yb, k, xw}; };
  const house = (g, w, h, m, G) => {
    const {yb, xw} = G, {small} = m;
    pen.fade(g, 0, 0, w, h, '#d3e7f7', '#f4f9f4');
    g.fillStyle = '#d3e4bd';
    g.beginPath();
    g.moveTo(0, yb - h * .08);
    g.bezierCurveTo(w * .2, yb - h * .2, w * .45, yb - h * .02, w * .75, yb - h * .12);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#cfc6b6';
    g.fillRect(0, yb, w, h - yb);
    pen.line(g, [[0, yb], [w, yb]], '#aea38f', 3);
    /* 매끈한 유리벽 */
    pen.fade(g, xw, 0, w - xw, yb, '#b9dcf0', '#d8edf7');
    const c = small ? 44 : 92;
    for (let y = yb - c; y > -c; y -= c) pen.line(g, [[xw, y], [w, y]], 'rgba(255,255,255,.85)', small ? 2 : 4);
    for (let x = xw + c; x < w; x += c) pen.line(g, [[x, 0], [x, yb]], 'rgba(255,255,255,.85)', small ? 2 : 4);
    pen.line(g, [[xw + c * .2, yb - c * 1.75], [xw + c * .7, yb - c * 2.6]], 'rgba(255,255,255,.55)', small ? 5 : 11);
    pen.line(g, [[xw, 0], [xw, yb]], '#8fb8cf', small ? 3 : 6);
  };
  const rungs = (g, a, b, c1, c2, small, al = 1) => {
    /* 옆에서 비스듬히 본 사다리: 두 기둥과 발판 */
    const d = [b[0] - a[0], b[1] - a[1]], L = hypot(...d), n = [d[1] / L * (small ? 7 : 13), -d[0] / L * (small ? 7 : 13)];
    g.save();
    g.globalAlpha = al;
    for (let i = 1; i < 11; i++) { const p = [a[0] + d[0] * i / 11, a[1] + d[1] * i / 11]; pen.line(g, [p, [p[0] + n[0], p[1] + n[1]]], c2, small ? 2.6 : 5); }
    pen.line(g, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]], c2, small ? 3 : 6);
    pen.line(g, [a, b], c1, small ? 4 : 8);
    g.restore();
  };
  /* 바닥이 100 N 으로만 붙잡을 때 α 로 기댄 200 N 사다리가 눕는 각가속도 (rad/s²). 45° 에서 딱 0 이 된다 */
  const slide = al => 1.5 * M.G / LEN * (cos(al * RAD) - sin(al * RAD));
  const lad = {
    k: '기대기', nick: '벽에 기댄 사다리',
    s: {al: 60, W: 200}, b: {al: 60, W: 200}, act: 'al', cols: '1.1fr 1.15fr 1.1fr',
    n: {
      al: {i: 1, at: [0, 0], n: '바닥과 이루는 각', u: '°', min: 30, max: 80, step: 5, x0: 30, c: C.green},
      W: {i: 1, at: [0, 1], n: '사다리의 무게', u: 'N', min: 100, max: 400, step: 50, x0: 0, c: WT},
      N1: {at: [1, 0], n: '벽이 미는 힘', u: 'N', c: C.orange, t: C.orangeT, f: s => LD(s).N1, fmt: x => trim(x, 0), e: s => `${num(s.W)} N ÷ (2 tan ${tint(C.green, num(s.al) + '°')})`, lo: () => 0},
      N2: {at: [1, 1], n: '바닥이 받치는 힘', u: 'N', c: C.blue, f: s => LD(s).N2, e: () => '무게와 같아요', lo: () => 0},
      f: {at: [2, .5], n: '바닥이 붙잡아야 하는 마찰력', u: 'N', c: C.red, f: s => LD(s).f, fmt: x => trim(x, 0), e: () => '벽이 미는 힘과 같아요', lo: () => 0},
    },
    l: [['al', 'N1', '누울수록 세져요'], ['W', 'N1'], ['W', 'N2'], ['N1', 'f', '서로 지워야 해요']],
    claim: ({s}) => `${num(s.al)}°로 기대면 바닥이<br>${trim(LD(s).f, 0)} N으로 붙잡아야 해요`,
    steps: [
      {
        k: '예상', h: '유리벽에 기댄 사다리예요.<br>어느 쪽이 더 잘 미끄러질까요?', p: '두 사다리의 무게와 길이는 같아요. 유리벽은 매끈해서 마찰이 없다고 보아요.',
        s: {al: 70, W: 200}, show: [], lit: [], fix: 1, ui: {two: 1, nt: 1}, ask: ['가: 가파르게 세운 것', '나: 비스듬히 눕힌 것', '똑같다'], ok: 1,
        a: {h: '눕힌 사다리가<br>더 잘 미끄러져요', p: ['반대예요. 눕힐수록 바닥이 더 세게 붙잡아야 해요. 화살표는 바닥의 마찰력이에요.', '맞아요. 바닥이 4배 가까이 세게 붙잡아야 해요. 화살표는 바닥의 마찰력이에요.', '무게는 같아도 바닥이 붙잡아야 하는 힘이 달라요. 화살표는 바닥의 마찰력이에요.'], show: [], ui: {two: 2, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '힘의 짝', h: '멈춰 있으려면<br>힘이 둘씩 짝을 지어 지워져요', p: '위아래로는 무게 200 N과 바닥이 받치는 힘 200 N이 짝이에요. 옆으로는 벽이 미는 힘과 바닥의 마찰력이 짝이에요. 매끈한 벽은 위로 받쳐 주지 못해요.',
        s: {al: 45, W: 200}, b: {al: 45, W: 200}, fix: 1, ui: {N: 1, pair: 1},
      },
      {
        k: '돌림힘', h: '바닥에 닿은 곳을 축으로 보면<br>벽이 미는 힘이 나와요', p: '무게는 사다리를 눕히고, 벽은 도로 세워요. 많이 누우면 무게까지의 거리는 길어지고 벽의 힘까지의 거리는 짧아져요. 그래서 벽도 바닥도 더 세게 버텨야 해요.',
        s: {al: 35, W: 200}, b: {al: 45, W: 200}, lit: ['al', 'N1', 'f'], fix: 1, ui: {arm: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => lad.claim(m), p: '사다리의 발을 끌어 눕히거나 세워 보세요. <b>마찰력 = 벽이 미는 힘 = 무게 ÷ (2 tan α)</b>', s: {al: 60, W: 200}, b: {al: 60, W: 200}, ui: {N: 1, k: 1, pair: 1}},
      {
        k: '문제', tasks: [
          {
            h: '미끄러지지 않게<br>가장 많이 눕혀 보세요', p: '사다리의 무게는 200 N이고, 이 바닥은 100 N까지만 붙잡을 수 있어요. 발을 끌어 각을 정하고 손을 떼어 보세요.',
            s: {al: 70, W: 200}, b: {al: 70, W: 200}, show: [], fix: ['W'], ui: {k: 1, held: 1}, btn: '손 떼기', after: {k: 0, N: 1, held: 0, pair: 1}, throw: () => 1.2,
            ok: m => abs(m.s.al - 45) < 1, yes: '맞았어요. 45°예요', yp: '200 ÷ (2 tan 45°) = 100 N이에요. 45°보다 더 눕히면 바닥이 더는 붙잡지 못해요.',
            no: ({s}) => (s.al < 45 ? `${trim(LD(s).f, 0)} N이 필요해서 미끄러졌어요. 더 세워 보세요.` : `${trim(LD(s).f, 0)} N이면 충분해요. 더 눕힐 수 있어요.`),
          },
          {
            h: '바닥이 위로 받치는 힘은<br>얼마일까요?', p: '무게 200 N인 사다리를 매끈한 벽에 60°로 기대어 놓았어요.',
            s: {al: 60, W: 200}, show: [], fix: 1, ui: {}, after: {N: 1, pair: 1}, ask: ['100 N', '약 173 N', '200 N'], ok: 2,
            yes: '맞았어요. 200 N이에요', yp: '벽은 옆으로만 밀어요. 위아래로 버티는 것은 바닥뿐이라서 각에 상관없이 무게와 같아요.',
            why: ['벽이 무게를 반쯤 나눠 받친다고 본 값이에요. 매끈한 벽은 어느 쪽으로 밀까요?', '무게를 비탈처럼 나눈 값이에요. 위로 받치는 힘이 또 있을까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m); return [{id: 'al', x: G.xw - LEN * G.k * cos(m.s.al * RAD), y: G.yb - 4, r: 46}]; },
    pull(m, id, x) { const G = geo3(m); m.set({al: clamp(round(Math.acos(clamp((G.xw - x) / (LEN * G.k), 0, 1)) / RAD / 5) * 5, 30, 80)}, 'al'); },
    touch(m) { m.mem.z = null; },
    drop(m) { m.mem.z = null; },
    enter(m) { m.mem = {al: 0, v: 0, n: 0}; },
    tick(m, e) {
      const q = m.mem, {ui, t} = m, slip = m.task && 'held' in ui && ui.wait === 0 && LD(m.s).f > 100.5;
      if (slip) { q.v = (q.v || 0) + max(8 * RAD, slide(m.s.al - (q.al || 0))) / RAD * e; q.al = still ? m.s.al - 6 : min(m.s.al - 6, (q.al || 0) + q.v * e); } else { q.al = still ? 0 : (q.al || 0) * exp(-9 * e); q.v = 0; }
      if (ui.two === 2 && !still) {
        /* 바닥이 100 N 까지만 붙잡으면 눕힌 사다리(나)는 미끄러지고, 도로 세운 다음에 되풀이한다 */
        const u = t % 9;
        if (u < 3.4) q.n = q.nv = 0;
        else if (u < 7.2) { q.nv += slide(35 - q.n) / RAD * e; q.n = min(31, q.n + q.nv * e); q.n0 = q.n; }
        else q.n = q.n0 * (1 - ease((u - 7.2) / 1.3));
      } else q.n = 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem} = m, fs = m.fs, G = geo3(m), {yb, k, xw} = G, aw = small ? 5 : 8, U = small ? .22 : .42;
      house(g, w, h, m, G);
      const ends = al => [[xw - LEN * k * cos(al * RAD) - 2, yb - 3], [xw - 3, yb - LEN * k * sin(al * RAD) - 3]];
      if (ui.two) {
        const u = m.t % 9, say = still || ui.two !== 2 ? 0 : ease((u - 3) / .3) * (1 - ease((u - 7) / .3));
        [[35, '나', 143], [70, '가', 36]].forEach(([al0, t, f0], i) => {
          /* 예상: 발은 그 자리에 두고 하나씩 세웠다가 벽에 기댄다 */
          const lift = still || ui.two === 2 ? 0 : key(m.t - i * 1.5, [[0, 0], [1, 0], [2.2, 1], [2.5, 1], [3.9, 0], [6.4, 0]]) * (m.t > i * 1.5 ? 1 : 0), foot = ends(al0)[0], al = al0 + (86 - al0) * lift;
          const [a, b] = lift ? [foot, [foot[0] + LEN * k * cos(al * RAD), foot[1] - LEN * k * sin(al * RAD)]] : ends(al0 - (i ? 0 : mem.n || 0));
          rungs(g, a, b, i ? '#d98a2b' : '#3f78b5', i ? '#f0bd74' : '#9dbfe0', small);
          const p = [mix(a[0], b[0], i ? .32 : .4), mix(a[1], b[1], i ? .32 : .4)];
          pen.dot(g, p[0] - (small ? 16 : 28), p[1] - (small ? 12 : 22), small ? 11 : 17, i ? '#b86f16' : '#2c619f');
          pen.text(g, t, p[0] - (small ? 16 : 28), p[1] - (small ? 12 : 22), fs + 1, {halo: 0, c: '#fff', w: 600});
          /* 붙잡을 수 있는 힘이 100 N 뿐이면 (나)의 화살표는 100 N 까지 줄고, 다 누우면 사라졌다가 도로 세우면 나타난다 */
          const on = i || still ? 1 : u < 7 ? 1 - ease(((mem.n || 0) - 28) / 3) : ease((u - 8.5) / .4), f = i || still || u > 7 ? f0 : round(mix(f0, 100, ease((u - 3) / .4)));
          if (ui.two === 2 && on > 0) { g.globalAlpha = on; const Y = yb + (small ? 11 : 24); pen.arrow(g, a[0], Y, a[0] + f * U * (small ? 1.6 : 1.4), Y, C.red, aw); pen.chip(g, `${f} N`, i ? a[0] + f * U * 1.4 + (small ? 34 : 46) : a[0] - (small ? 26 : 42), Y, fs, {c: C.red, W: w}); g.globalAlpha = 1; }
        });
        if (say > 0) { g.globalAlpha = say; pen.chip(g, '바닥이 100 N까지만 붙잡으면', m.A.x0 + (xw - m.A.x0) * .4, m.A.y0 + (small ? 20 : 46), fs, {c: C.red, W: w}); g.globalAlpha = 1; }
        return;
      }
      /* 돌림힘 단계: 55° 로 세웠다가 다시 눕히며 두 거리와 벽의 힘이 어떻게 달라지는지 본다 */
      const up = ui.arm && !still && !m.tw ? 20 * key(m.t, [[0, 0], [1.6, 0], [3, 1], [3.8, 1], [5.6, 0], [8.4, 0]]) : 0;
      const al = s.al + up - (mem.al || 0), [a, b] = ends(al), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], F = LD(up ? {...s, al} : s);
      rungs(g, a, b, '#d98a2b', '#f0bd74', small);
      if (ui.held && ui.wait !== 0) { const p = [mix(a[0], b[0], .3), mix(a[1], b[1], .3)], z = small ? .52 : .95; at(g, p[0], p[1], 0, z, () => { pen.line(g, [[-90, 60], [-64, 14], [-6, 0]], '#3f8f5c', 22); pen.box(g, -14, -12, 26, 25, 11, '#f0c7a0'); }); }
      if (!ui.arm) {
        const r = small ? 24 : 42;
        g.beginPath();
        g.arc(a[0], a[1], r, -al * RAD, 0);
        g.strokeStyle = C.green;
        g.lineWidth = 2.4;
        g.stroke();
        pen.text(g, `${num(s.al)}°`, a[0] + cos(al * RAD / 2) * r * 1.65, a[1] - sin(al * RAD / 2) * r * 1.65 + 1, fs, {c: '#17613a', w: 600});
      }
      if (ui.N) {
        const l = a[0] - (small ? 5 : 10), Y = yb + (small ? 12 : 26);
        /* 숫자표의 자리: 무게, 벽, 바닥, 마찰. 폰에서 많이 눕히고 무겁게 하면 서로 닿으므로 조금 비킨다 */
        const tags = [[c[0] + (small ? 42 : 66), min(c[1] + s.W * U * .5, Y - (small ? 27 : 34))], [b[0] - F.N1 * U - (small ? 34 : 52), b[1] + (small ? 2 : 0)], [max(l - (small ? 10 : 20), m.A.x0 + (small ? 38 : 56)), a[1] - F.N2 * U - (small ? 13 : 20)], [a[0] + F.f * U + (small ? 38 : 58), Y]];
        if (small && tags[1][0] - tags[2][0] < 74 && abs(tags[1][1] - tags[2][1]) < 27) tags[1][1] = tags[2][1] - 27;
        pen.arrow(g, c[0], c[1], c[0], c[1] + s.W * U, WT, aw);
        pen.chip(g, `무게 ${num(s.W)} N`, ...tags[0], fs, {c: WT, W: w});
        pen.arrow(g, b[0], b[1], b[0] - F.N1 * U, b[1], C.orange, aw);
        pen.chip(g, `벽 ${trim(F.N1, 0)} N`, ...tags[1], fs, {c: C.orangeT, W: w});
        pen.arrow(g, l, a[1], l, a[1] - F.N2 * U, C.blue, aw);
        pen.chip(g, `바닥 ${num(F.N2)} N`, ...tags[2], fs, {c: C.blue, W: w});
        pen.arrow(g, a[0], Y, a[0] + F.f * U, Y, C.red, aw);
        pen.chip(g, `마찰 ${trim(F.f, 0)} N`, ...tags[3], fs, {c: C.red, W: w});
        if (ui.pair && !still && !m.hold && !m.tw && !mem.al) {
          /* 화살표의 사본 둘이 빈 하늘로 옮겨 가 나란히 섰다가 하나로 겹치며 지워진다. 위아래 짝이 먼저, 옆 짝이 다음 */
          const t = since(m, 'z') % 8.6, S = [m.A.x0 + (small ? 52 : 120), m.A.y0 + (small ? 62 : 120)], gap = small ? 13 : 24;
          /* 가는 길에 숫자표를 덮지 않게 길을 나눈다. 0: 옆으로 먼저, 1: 위로 먼저, 2: 숫자표를 위나 아래로 비켜서 */
          const duo = (u, A1, A2, V) => {
            const j = 1 - ease((u - 2) / .7), al = ease(u / .25) * (1 - ease((u - 2.7) / .5)), f1 = ease(u / .75), f2 = ease((u - .45) / .75);
            if (u <= 0 || al <= 0) return;
            g.globalAlpha = al;
            for (const [P0, D, c, way, z] of [[...A1, -1], [...A2, 1]]) {
              const o = way === 2 ? (P0[1] > S[1] ? -1 : 1) * (small ? 26 : 42) * ease(u / .45) : 0;
              const x = mix(P0[0], S[0] + V[0] * z * gap * j - D[0] / 2, way ? f2 : f1), y = mix(P0[1] + o, S[1] + V[1] * z * gap * j - D[1] / 2, way === 1 ? f1 : f2);
              /* 숫자표에 닿을 만큼 가까우면 옅어진다 */
              const hw = small ? 37 : 54, hh = small ? 13 : 17, X0 = x + D[0] / 2, Y0 = y + D[1] / 2, free = min(...tags.map(([u, v]) => max(abs(X0 - u) - abs(D[0]) / 2 - hw, abs(Y0 - v) - abs(D[1]) / 2 - hh) - aw * 1.3));
              g.globalAlpha = al * clamp(free / 8, 0, 1);
              pen.arrow(g, x, y, x + D[0], y + D[1], c, aw);
            }
            g.globalAlpha = 1;
          };
          duo(t - .8, [[l, a[1]], [0, -F.N2 * U], C.blue, 0], [c, [0, s.W * U], WT, 1], [1, 0]);
          duo(t - 4.3, [b, [-F.N1 * U, 0], C.orange, 2], [[a[0], Y], [F.f * U, 0], C.red, 0], [0, 1]);
        }
      }
      if (ui.arm) {
        const Y = yb + (small ? 12 : 26);
        pen.line(g, [[c[0], c[1]], [c[0], Y]], 'rgba(70,89,106,.6)', 2, [6, 6]);
        pen.line(g, [b, [a[0], b[1]]], 'rgba(217,100,12,.6)', 2, [6, 6]);
        pen.arrow(g, c[0], c[1], c[0], c[1] + s.W * U * .7, WT, aw);
        pen.arrow(g, b[0], b[1], b[0] - F.N1 * U, b[1], C.orange, aw);
        pen.span(g, a[0], Y, c[0], Y, WT, small ? 3 : 4.5, small ? 5 : 8);
        /* 많이 세워서 선분이 글보다 짧아지면 글을 감춘다 */
        g.globalAlpha = up ? ease((c[0] - a[0] - (small ? 72 : 122)) / (small ? 8 : 16)) : 1;
        pen.chip(g, '무게까지의 거리', (a[0] + c[0]) / 2 - (small ? 6 : 0), Y, fs - (small ? 1 : 0), {c: WT, W: w});
        g.globalAlpha = 1;
        pen.span(g, a[0], a[1], a[0], b[1], C.orangeT, small ? 3 : 4.5, small ? 5 : 8);
        pen.chip(g, small ? '벽의 힘까지' : '벽의 힘까지의 거리', max(m.A.x0 + (small ? 40 : 86), a[0]), (a[1] + b[1]) / 2, fs - (small ? 1 : 0), {c: C.orangeT, W: w});
        pen.dot(g, a[0], a[1], small ? 7 : 11, '#fff');
        pen.dot(g, a[0], a[1], small ? 5 : 8, '#23303b');
        pen.text(g, '축', a[0] - (small ? 14 : 24), a[1] - (small ? 6 : 8), fs + 1, {w: 600});
      }
      if (ui.k) { const n = lad.knobs(m)[0]; pen.knob(g, n.x, n.y, C.green, 'x', m.hot === 'al' || m.hold === 'al', small ? 10 : 13); }
    },
  };
  Flow.add('A1-03', {parts: [stick, tilt, lad]});
})();
