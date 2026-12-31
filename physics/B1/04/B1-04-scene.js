/* B1-04 전기력선: 선의 수, 촘촘한 정도, 전기장이 0인 점. 계산은 B1-04-model.js
   길이는 d, 전하는 q, 전기장은 kq/d² 을 1 로 센다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.B1_04;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp, hypot, atan2} = Math;
  const PLUS = C.orange, PLUST = C.orangeT, NEG = C.blue, SUM = C.plum, LINE = '#7a55c4', FAR = '#c2559f';
  const tone = q => (q > 0 ? PLUS : NEG), toneT = q => (q > 0 ? PLUST : NEG);
  const nq = q => (q < 0 ? '−' : '+') + (abs(q) === 1 ? '' : abs(q)) + 'q', at2 = v => num(v, 2).replace(/\.?0+$/, '');

  /* ── 같이 쓰는 그림 ── */
  const clip = (g, b, small) => { g.beginPath(); g.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, small ? 10 : 16); g.clip(); };
  const board = (g, w, h, m) => {
    const {A, small} = m, b = {x0: A.x0 + (small ? 6 : 4), y0: A.y0 - (small ? 2 : 0), x1: w - (small ? 6 : 24), y1: h - (small ? 7 : 18)};
    pen.fade(g, 0, 0, w, h, '#e6dff6', '#f6f3fd');
    pen.box(g, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, small ? 10 : 16, 'rgba(255,255,255,.88)');
    clip(g, b, small);
    return b;
  };
  const charge = (g, x, y, r, q, a = 1) => {
    g.save();
    g.globalAlpha = a;
    g.shadowColor = 'rgba(50,30,90,.32)';
    g.shadowBlur = 7;
    g.shadowOffsetY = 2.5;
    pen.dot(g, x, y, r, q ? tone(q) : '#8794a1');
    g.restore();
    pen.ball(g, x, y, r, q ? (q > 0 ? '#e27a26' : '#3a78d8') : '#8a97a4', a);
    pen.text(g, q ? (q > 0 ? '+' : '−') : '?', x, y + r * .06, r * (q ? 1.55 : 1.2), {c: '#fff', halo: 0, w: 600});
  };
  const spot = (g, x, y, r) => { pen.dot(g, x, y, r, '#fff'); g.strokeStyle = C.ink; g.lineWidth = r * .5; g.stroke(); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  const settle = (m, T) => {
    const q = m.mem, k = m.w + '×' + m.h;
    q.T = T;
    if (!q.V || q.k !== k || still || m.task) { q.V = {...T}; q.k = k; }
    return q.V;
  };
  const glide = (m, e) => { const {V, T} = m.mem; if (V && T) for (const i in T) V[i] = abs(T[i] - V[i]) < 1e-3 ? T[i] : mix(V[i], T[i], 1 - exp(-e * 6)); };

  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };

  /* 두 전하의 전기력선은 전하의 비가 같으면 모양도 같다. 거리 1 로 한 번만 그려 두고 돌리고 늘려 쓴다 */
  const kept = {};
  const lines = (a, b, n) => {
    const k = [a, b, n].join();
    if (kept[k]) return kept[k];
    const L = M.fieldLines([{q: a, x: 0, y: 0}, {q: b, x: 1, y: 0}], n, {hk: .06, hNear: .04, rHit: .03, r0: .04}).lines.map(({pts, from, to}) => {
      const p = [], cut = [0];
      for (const q of pts) if (abs(q[0]) < 14 && abs(q[1]) < 14) { const z = p[p.length - 1]; if (!z || hypot(q[0] - z[0], q[1] - z[1]) > .015) { if (z) cut.push(cut[cut.length - 1] + hypot(q[0] - z[0], q[1] - z[1])); p.push(q); } }
      return {p, cut, len: cut[cut.length - 1], link: typeof from === 'number' && typeof to === 'number', from, to};
    });
    return (kept[k] = L);
  };
  /* 전하 A(x, y) 와 B 사이에 맞춰 놓기. o: c 색(선 → 색), W 굵기, a 진하기, grow 0..1 자라는 정도, part 앞부분만,
     t 시각(초): 방향을 알려 주는 화살표가 밀리는 쪽으로 옮겨 간다 */
  const web = (g, A, B, L, o) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], D = hypot(dx, dy), turn = atan2(dy, dx), X = p => [A[0] + p[0] * dx - p[1] * dy, A[1] + p[0] * dy + p[1] * dx];
    g.save();
    g.globalAlpha = o.a || 1;
    for (const l of L) {
      const c = o.c ? o.c(l) : LINE, back = l.from === 'inf', lim = (o.part || 9e9) / (o.part ? D : 1), top = o.grow == null ? lim : min(lim, o.grow * 6);
      if (o.only != null && l.from !== o.only) continue;
      const p = [];
      for (let i = 0; i < l.p.length; i++) { if ((back ? l.len - l.cut[i] : l.cut[i]) <= top) p.push(X(l.p[i])); else if (!back) break; }
      if (p.length < 2) continue;
      pen.line(g, p, c, o.W);
      const mark = (s, k = 1) => {
        if (s > top || s < .05 || k <= .05) return;
        const z = back ? l.len - s : s;
        let i = 1;
        while (i < l.cut.length - 1 && l.cut[i] < z) i++;
        const [q, r] = [X(l.p[i - 1]), X(l.p[i])];
        head(g, r[0], r[1], atan2(r[1] - q[1], r[0] - q[0]), (o.r || 6) * k, c);
      };
      if (o.t != null && o.part) { for (const z of [0, .5]) { const f = (o.t * .42 + z) % 1; mark(lim * (.34 + .64 * f), min(1, f * 5, (1 - f) * 6)); } continue; }
      if (o.t != null) {
        const f = o.t * .36 % 1, end = l.link ? l.len - .2 : 6;
        for (let i = 0; i < 8; i++) { const s = .2 + .8 * (i + (back ? 1 - f : f)); mark(s, min(1, (s - .2) * 5, (end - s) * 5)); }
        continue;
      }
      if (o.part) { mark(lim * .96); continue; }
      mark(l.link ? min(l.len * .52, .8) : .8);
      if (l.link && l.len > 2.4) mark(l.len - .7);
    }
    g.restore();
    return turn;
  };

  /* (x, y) 에 가만히 놓은 +1 C 이 T 초 동안 지나는 자리. 힘은 전기장 그대로이고 k 는 화면에 맞춘 빠르기다 */
  const paths = {};
  const free = (cs, x, y, k, T) => {
    const id = [cs.map(c => [c.q, c.x, c.y].join()), x, y, k, T].join('|');
    if (paths[id]) return paths[id];
    const p = [[x, y]], h = 1 / 240;
    let u = 0, v = 0, on = true;
    for (let i = 1; i <= T * 240; i++) {
      if (on) { const e = M.field(cs, x, y); u += e[0] * k * h; v += e[1] * k * h; x += u * h; y += v * h; on = abs(x) < 30 && abs(y) < 30 && !cs.some(c => hypot(x - c.x, y - c.y) < .14); }
      if (i % 4 === 0) p.push([x, y, on]);
    }
    return (paths[id] = p);
  };

  /* ── 1. 선의 수 ── */
  const QA = [1, 2, 3], QB = [-2, -1, 1], N = 8, S1 = {a: 0, b: 1, ax: -1, ay: 0, bx: 1, by: 0, px: 0, py: .8};
  const qa = s => QA[round(s.a)], qb = s => QB[round(s.b)], both = s => [{q: qa(s), x: s.ax, y: s.ay}, {q: qb(s), x: s.bx, y: s.by}];
  const link = s => (qb(s) < 0 ? N * min(qa(s), -qb(s)) : 0), far = s => N * abs(qa(s) + qb(s));
  /* 멈춰 있던 +1 C 이 실제로 지나는 길: 밀리는 쪽으로 빨라질 뿐 선을 따라 꺾이지는 않는다 */
  let ran = null;
  const run = () => {
    if (ran) return ran;
    const cs = both(S1), p = [];
    let x = -.75, y = .62, u = 0, v = 0;
    for (let i = 0; i < 4200 && abs(x) < 5 && abs(y) < 4; i++) { const e = M.field(cs, x, y), h = .003; u += e[0] * h; v += e[1] * h; x += u * h; y += v * h; if (i % 14 === 0) p.push([x, y]); }
    return (ran = {p, l: M.lineThrough(cs, -.75, .62).pts});
  };
  const count = {
    k: '선의 수', nick: '전하와 선의 수', s: S1, b: S1, act: 'a', cols: '1fr 1fr 1.05fr',
    n: {
      a: {i: 1, at: [0, 0], n: 'A의 전하', opts: ['+q', '+2q', '+3q'], c: C.ink},
      b: {i: 1, at: [0, 1], n: 'B의 전하', opts: ['−2q', '−q', '+q'], c: C.ink},
      A: {at: [1, 0], n: 'A에서 나온 선', u: '개', d: 0, c: PLUS, t: PLUST, f: s => N * qa(s), e: s => `${N}개 × ${qa(s)}`},
      B: {at: [1, 1], n: s => (qb(s) < 0 ? 'B로 들어간 선' : 'B에서 나온 선'), u: '개', d: 0, c: NEG, col: s => toneT(qb(s)), f: s => N * abs(qb(s)), e: s => `${N}개 × ${abs(qb(s))}`},
      K: {at: [2, 0], n: 'A와 B를 이은 선', u: '개', d: 0, c: LINE, f: link, tag: s => (link(s) ? '' : '이어지지 않음'), e: s => (qb(s) < 0 ? '둘 가운데 적은 쪽만큼' : '둘 다 +라서 선이 나오기만 해요')},
      F: {at: [2, 1], n: '멀리 뻗은 선', u: '개', d: 0, c: FAR, f: far, tag: () => '', e: s => (qb(s) < 0 ? (qa(s) >= -qb(s) ? `${tint(PLUST, N * qa(s))} − ${tint(NEG, -N * qb(s))}` : `${tint(NEG, -N * qb(s))} − ${tint(PLUST, N * qa(s))}`) : `${N * qa(s)} + ${N * qb(s)}`)},
    },
    l: [['a', 'A', '전하만큼 나오고'], ['b', 'B', '전하만큼 들어가요'], ['A', 'K', '+에서 −로'], ['B', 'K'], ['A', 'F'], ['B', 'F', '남은 만큼']],
    claim({s}) {
      const a = qa(s), b = qb(s);
      if (b > 0) return a === b ? '부호가 같아서 이어지지 않고<br>사이가 비어요' : '부호가 같아서 이어지지 않아요.<br>큰 쪽의 선이 더 많아요';
      return a === -b ? `A에서 나온 ${N * a}개가<br>모두 B로 들어가요` : a > -b ? `${link(s)}개는 B로 들어가고<br>${far(s)}개는 멀리 뻗어요` : `B에는 멀리서 온 선도<br>${far(s)}개 들어가요`;
    },
    enter(m) { m.mem.t = m.mem.t || 0; m.mem.go = 0; },
    steps: [
      {
        k: '예상', h: '+2q에서 선이 16개 나와요.<br>−q에는 몇 개가 들어갈까요?', p: '전기장이 어느 쪽으로 미는지 선으로 이어 그린 그림이에요. 먼저 골라 보세요.',
        s: {...S1, a: 1}, show: ['A'], fix: 1, ui: {stub: 1}, ask: ['16개', '8개', '0개'], ok: 1,
        a: {
          h: '8개가 들어가고<br>8개는 멀리 뻗어요', show: ['A', 'B', 'K', 'F'], ui: {web: 1, two: 1},
          p: ['나온 선이 모두 들어가지는 않아요. −q의 크기는 +2q의 절반이라 선도 절반만 받아요.', '맞아요. −q의 크기는 +2q의 절반이라 선도 절반만 받아요. 남은 선은 멀리 뻗어요.', '−q는 +1 C을 끌어당기니까 선이 들어가요. 크기가 +2q의 절반이라 절반만 받아요.'],
        },
        go: '선은 어떻게 그릴까요?',
      },
      {
        k: '방향', h: '선은 +에서 나와<br>−로 들어가요', p: '+1 C이 밀리는 쪽으로 조금씩 옮겨 가며 이으면 선이 돼요. 선 위의 화살표는 <b>전기장의 방향</b>을 알려 주는 표시예요. 실제로 무엇이 흐르는 것은 아니에요.',
        s: S1, show: ['A', 'B', 'K'], lit: ['A', 'B', 'K'], fix: 1, ui: {web: 1, faint: 1, walk: 1},
      },
      {
        k: '한 줄기', h: '한 점을 지나는 선은<br>언제나 하나뿐이에요', p: '두 선이 만난다면 거기 놓은 +1 C은 두 쪽으로 한꺼번에 밀려야 해요. 그런 일은 없어서 선은 만나지도 갈라지지도 않아요. P를 끌어 확인해 보세요.',
        s: {...S1, px: .3, py: .66}, show: ['A', 'B', 'K'], lit: ['A', 'B', 'K'], fix: 1, ui: {web: 1, faint: 1, P: 1, k: 1, only: 1},
      },
      {
        k: '개수', h: '전하가 3배면<br>선도 3배로 그려요', p: 'q 하나에 8개씩 그리기로 약속했어요. +3q에서 나온 24개 가운데 −q가 받는 것은 8개뿐이라 16개가 멀리 뻗어요.',
        s: {...S1, a: 2}, ui: {web: 1, two: 1, num: 1},
      },
      {
        k: '같은 부호', h: '둘 다 +이면 이어지지 않고<br>사이가 비어요', p: '선이 이어지면 <b>다른 부호</b>, 사이가 비면 <b>같은 부호</b>예요. 왼쪽과 오른쪽이 똑같이 생겼으면 전하의 크기도 같아요.',
        s: {...S1, b: 2}, act: 'b', ui: {web: 1, two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => count.claim(m), p: '전하를 바꾸고, A와 B와 P를 끌어 보세요. 화살표는 P에 놓은 +1 C이 밀리는 쪽이고, 길수록 세게 밀려요.',
        s: {...S1, a: 1, px: .2, py: 1.05}, ui: {web: 1, two: 1, P: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'A에서 나온 선이 모두<br>B로 들어가게 해 보세요', p: 'A는 +2q예요. B의 전하를 고르고 확인을 눌러 보세요.',
            s: {...S1, a: 1, b: 2}, b: {...S1, a: 1, b: 2}, show: [], fix: ['a'], act: 'b', ui: {stub: 1}, btn: '확인', ok: ({s}) => round(s.b) === 0, after: {stub: 0, web: 1, two: 1},
            yes: '맞았어요. −2q예요', yp: '부호가 반대이고 크기가 같으면 나온 선 16개가 하나도 남지 않고 모두 들어가요.',
            no: ({s}) => (qb(s) > 0 ? 'B도 +라서 선이 나오기만 해요. 선이 들어가는 부호를 골라 보세요.' : '−q에는 8개만 들어가요. 8개가 남아 멀리 뻗어요.'),
          },
          {
            h: 'A에서 선 12개가 나와<br>8개가 B로 가요. 옳은 것은?', p: '나머지 4개는 멀리 뻗어요. 전하의 크기를 견주어 보세요.',
            s: S1, show: [], keep: 1, lit: [], fix: 1, ui: {pre: [3, -2, 4], hide: 1, web: 1}, after: {hide: 0}, ask: ['A가 B의 1.5배', 'A가 B의 2배', 'B는 양전하'], ok: 0,
            yes: '맞았어요. 12 ÷ 8, 1.5배예요', yp: '선의 수는 전하의 크기에 비례해요. 선이 나온 A는 양전하, 들어간 B는 음전하예요.',
            why: ['', '8과 4를 견준 값이에요. A에서 나온 선은 모두 12개예요.', '양전하에서는 선이 나와요. B에는 선이 들어가고 있어요.'],
          },
          {
            h: '선 위에 +1 C을 가만히 놓으면<br>그 선을 따라 움직일까요?', p: '다른 힘은 없다고 생각해요.',
            s: S1, show: [], keep: 1, lit: [], fix: 1, ui: {web: 1, faint: 1, drop: 1}, after: {drop: 2}, ask: ['선을 따라 간다', '선에서 벗어난다', '움직이지 않는다'], ok: 1,
            yes: '맞았어요. 선에서 벗어나요', yp: '선은 밀리는 쪽을 알려 줄 뿐 지나가는 길이 아니에요. 한번 빨라진 전하는 가던 쪽으로 계속 가려고 해서 굽은 선을 따라 꺾이지 못해요.',
            why: ['처음에는 선 쪽으로 밀려요. 그런데 빨라진 다음에 선이 굽으면 어떻게 될까요?', '', '그 점에는 전기장이 있어서 힘을 받아요.'],
          },
          {
            h: '어떤 전하 두 개를<br>놓은 그림일까요?', p: '왼쪽과 오른쪽이 똑같이 생긴 그림이에요. 화살표가 어느 쪽인지도 보세요.',
            s: S1, show: [], keep: 1, lit: [], fix: 1, ui: {pre: [1, 1, 8], hide: 1, web: 1}, after: {hide: 0}, ask: ['+q와 −q', '+q와 +q', '+2q와 +q', '−q와 −q'], ok: 1,
            yes: '맞았어요. +q와 +q예요', yp: '사이가 비었으니 같은 부호이고, 선이 나오니까 둘 다 +예요. 좌우가 똑같으니 크기도 같아요.',
            why: ['부호가 다르면 선이 이어져요. 가운데를 보세요.', '', '크기가 다르면 선이 많은 쪽이 있어요. 양쪽이 똑같아요.', '음전하라면 화살표가 전하 쪽으로 들어가야 해요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {V} = m.mem, {s, ui} = m, r = m.small ? 30 : 34;
      return V && ui.k ? [['P', s.px, s.py], ...(ui.only ? [] : [['A', s.ax, s.ay], ['B', s.bx, s.by]])].map(([id, x, y]) => ({id, x: V.ox + x * V.U, y: V.oy - y * V.U, r})) : [];
    },
    pull(m, id, x, y) {
      const {V} = m.mem, {s} = m, a = clamp((x - V.ox) / V.U, -2.5, 2.5), b = clamp((V.oy - y) / V.U, -1.4, 1.4), z = {...s, ...(id === 'A' ? {ax: a, ay: b} : id === 'B' ? {bx: a, by: b} : {px: a, py: b})}, n = min(...both(z).map(c => hypot(c.x - z.px, c.y - z.py)));
      if (hypot(z.ax - z.bx, z.ay - z.by) < .9 || n < .32) return;
      m.set(id === 'A' ? {ax: a, ay: b} : id === 'B' ? {bx: a, by: b} : {px: a, py: b});
    },
    tick(m, e) {
      m.mem.t = (m.mem.t || 0) + e;
      m.mem.go = (m.mem.go || 0) + e;
      /* 끌기 전에는 P 가 천천히 돌아다니며, 지나는 선이 언제나 하나뿐인 것을 보여 준다 */
      if (m.ui.only && !m.used && !still && !m.tw && !m.hold) { const a = (m.mem.go - .7) * .75; if (a > 0) { m.s.px = .3 + .72 * sin(a); m.s.py = .66 + (m.small ? .17 : .34) * (1 - cos(a)); } }
      glide(m, e);
    },
    draw(g, w, h, m) { g.save(); this.scene(g, w, h, m); g.restore(); },
    scene(g, w, h, m) {
      const {s, ui, small, fs} = m, b = board(g, w, h, m), W = b.x1 - b.x0, H = b.y1 - b.y0, V = settle(m, {U: min(W / 5.4, H / 3.45), ox: (b.x0 + b.x1) / 2, oy: (b.y0 + b.y1) / 2}), {U} = V, X = (x, y) => [V.ox + x * U, V.oy - y * U], t = m.mem.go || 0;
      const [a, c, n] = ui.pre || [qa(s), qb(s), N], A = X(ui.pre ? -1 : s.ax, ui.pre ? 0 : s.ay), B = X(ui.pre ? 1 : s.bx, ui.pre ? 0 : s.by), R = q => (small ? 11 : 16) * (.86 + .14 * abs(q)), lw = small ? 1.7 : 2.4, cs = both(s);
      if (ui.web) web(g, A, B, lines(a, c, n), {W: lw, r: small ? 5 : 7.5, a: ui.faint ? .38 : 1, c: ui.two ? l => (l.link ? LINE : FAR) : null, grow: still || m.hold || ui.pre || t > 1.2 ? null : max(.05, t / 1.2), t: still || ui.walk ? null : max(0, t - 1.2)});
      if (ui.stub) web(g, A, B, lines(a, c, n), {W: lw, r: small ? 5 : 7.5, c: () => PLUS, only: 0, part: U * .62, t: still ? null : t});
      /* 밀리는 쪽으로 옮겨 가며 선 긋기 */
      if (ui.walk) {
        const L = M.lineThrough(both(S1), 0, .72).pts, k = still ? .6 : clamp(((t - .3) / 4.2) % 1.25, .06, 1), i = clamp(floor(k * (L.length - 1)), 1, L.length - 2), p = L.slice(0, i + 1).map(q => X(...q)), z = p[p.length - 1], e = M.field(cs, ...L[i]), r = hypot(...e);
        if (k > .02) pen.line(g, p, LINE, small ? 3.4 : 5);
        if (hypot(L[i][0] - 1, L[i][1]) > .25) pen.arrow(g, ...z, z[0] + e[0] / r * U * .55, z[1] - e[1] / r * U * .55, SUM, small ? 4.4 : 6.5);
        pen.ball(g, ...z, small ? 7 : 10, '#f0a463');
        pen.text(g, '+1 C', z[0] - (small ? 11 : 16), z[1] - (small ? 9 : 14), fs, {al: 'right', c: PLUST, w: 600});
      }
      /* P 를 지나는 선 하나와 그 방향 */
      if (ui.P) {
        const P = X(s.px, s.py), e = M.field(cs, s.px, s.py), r = hypot(...e), key = [a, c, s.ax, s.ay, s.bx, s.by, s.px, s.py].join();
        if (m.mem.pk !== key) { m.mem.pk = key; m.mem.pl = r > .004 ? M.lineThrough(cs, s.px, s.py, {hk: .07, view: 7}).pts.filter(q => abs(q[0]) < 9 && abs(q[1]) < 9) : []; }
        if (m.mem.pl.length > 1) pen.line(g, m.mem.pl.map(q => X(...q)), ui.two ? '#3c2a78' : LINE, small ? 3 : 4.4);
        if (r > .004) { const L = U * (ui.only ? .7 : clamp(.62 * r ** .6, .16, 1.25)); pen.arrow(g, ...P, P[0] + e[0] / r * L, P[1] - e[1] / r * L, C.ink, small ? 4 : 6); }
        if (m.hot === 'P' || m.hold === 'P') pen.dot(g, ...P, small ? 14 : 19, 'rgba(125,87,194,.24)');
        spot(g, ...P, small ? 5.5 : 8);
        pen.text(g, 'P', P[0] - (small ? 12 : 18), P[1] + (small ? 10 : 15), fs + 1, {w: 600});
        if (r <= .004) pen.chip(g, '전기장이 0', P[0], P[1] - (small ? 20 : 30), fs, {c: C.ink, W: w});
      }
      if (ui.drop) {
        const {p, l} = run(), k = ui.drop === 2 ? (still ? 1 : clamp((t - .3) / 3, 0, 1)) : 0, i = floor(k * (p.length - 1)), z = X(...p[i]);
        pen.line(g, l.map(q => X(...q)), LINE, small ? 3 : 4.4);
        if (i > 1) pen.line(g, p.slice(0, i + 1).map(q => X(...q)), PLUST, small ? 3 : 4.4, [7, 6]);
        if (k > .55) pen.chip(g, '실제로 지나는 길', X(.7, 1.42)[0], X(.7, 1.42)[1], fs, {c: PLUST, W: w});
        pen.ball(g, ...z, small ? 8 : 11, '#f0a463');
        if (!i) pen.text(g, '+1 C', z[0] - (small ? 14 : 20), z[1] - (small ? 8 : 12), fs, {al: 'right', c: PLUST, w: 600});
      }
      [[A, a, 'A'], [B, c, 'B']].forEach(([p, q, k]) => {
        const r = R(q);
        if (ui.k && (m.hot === k || m.hold === k)) pen.dot(g, ...p, r + 7, 'rgba(125,87,194,.24)');
        const no = ui.hide || (ui.stub && k === 'B' && m.task);
        charge(g, ...p, no ? R(1.4) : r, no ? 0 : q);
        pen.chip(g, no ? k : `${k} ${nq(q)}`, p[0], p[1] + r + (small ? 14 : 21) + (ui.stub && k === 'A' ? U * .52 : 0), fs, {c: no ? C.ink : toneT(q)});
      });
      if (ui.num || (ui.two && !m.task && !ui.k)) {
        const f = far(s), y = b.y0 + (small ? 15 : 24);
        if (link(s)) pen.chip(g, `이어진 선 ${link(s)}개`, V.ox, y, fs, {c: '#5f3da3', W: w});
        if (f) pen.chip(g, `멀리 뻗은 선 ${f}개`, link(s) ? b.x0 + (small ? 8 : 16) : V.ox, link(s) ? b.y1 - (small ? 15 : 24) : y, fs, {c: '#a03a80', al: link(s) ? 'left' : 'center', W: w});
      }
      if (ui.k && !m.used) pen.chip(g, ui.only ? 'P를 끌어 보세요' : '전하와 P를 끌어 보세요', (b.x0 + b.x1) / 2, b.y0 + (small ? 15 : 22), fs, {c: C.ink, W: w});
    },
  };

  /* ── 2. 촘촘함 ── */
  const Q2 = [1, 2, 4], n0 = 36, q2 = s => Q2[round(s.q)];
  /* 창 하나(한 변 1) 안에서 선이 지나는 자리. 전하가 2배면 사이사이에 하나씩 더 */
  const grid = q => { const k = q === 4 ? 12 : 6, L = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { L.push([(i + .5) / k - .5, (j + .5) / k - .5]); if (q === 2) L.push([(i + .98) / k - .5 - (i === k - 1 ? .06 : 0), (j + .98) / k - .5 - (j === k - 1 ? .06 : 0)]); } return L; };
  const GR = {1: grid(1), 2: grid(2), 4: grid(4)};
  const dense = {
    k: '촘촘함', nick: '선이 퍼지는 정도', s: {q: 0, r: 1}, b: {q: 0, r: 1}, act: 'r', cols: '1fr 1fr 1.05fr 1.05fr',
    n: {
      q: {i: 1, at: [0, 0], n: '전하', opts: ['+q', '+2q', '+4q'], c: C.ink},
      r: {i: 1, at: [0, 1], n: '전하까지 거리', u: 'd', d: 1, x0: 1, min: 1, max: 3, step: .5, c: C.ink},
      N: {at: [1, 0], n: '창으로 나가는 선', u: '개', d: 0, c: LINE, f: s => n0 * q2(s), e: s => `${n0} × ${q2(s)}`},
      S: {at: [1, 1], n: '선이 퍼진 넓이', u: '칸', d: 2, fmt: at2, c: C.blue, f: s => s.r * s.r, e: s => `${trim(s.r, 1)} × ${trim(s.r, 1)}`},
      D: {at: [2, .5], n: '한 칸을 지나는 선', u: '개', d: 1, fmt: v => trim(v, 1), c: LINE, f: s => n0 * q2(s) / s.r ** 2, e: s => `${n0 * q2(s)} ÷ ${at2(s.r * s.r)}`},
      E: {at: [3, .5], n: '전기장의 세기', u: 'E₀', d: 2, fmt: at2, c: SUM, f: s => q2(s) / s.r ** 2, e: s => `k × ${q2(s) === 1 ? '' : q2(s)}q ÷ ${s.r === 1 ? 'd²' : `(${trim(s.r, 1)}d)²`}`},
    },
    l: [['q', 'N', '전하만큼 많이'], ['r', 'S', '거리의 제곱으로'], ['N', 'D', '나누면'], ['S', 'D'], ['D', 'E', '촘촘한 만큼 세게']],
    claim({s}) { return `한 칸에 ${trim(n0 * q2(s) / s.r ** 2, 1)}개,<br>전기장은 ${at2(q2(s) / s.r ** 2)}E₀이에요`; },
    enter(m) { m.mem.t = m.mem.t || 0; m.mem.own = 0; },
    /* 막대나 창을 직접 움직이면 저절로 움직이던 창은 그 자리에 선다 */
    touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '2배 멀어지면 한 칸을 지나는<br>선은 몇 개일까요?', p: '거리 d에서는 선 36개가 창 한 칸을 지나요. 같은 크기의 칸을 2d에 놓았어요.',
        s: {q: 0, r: 2}, show: ['N'], fix: 1, ui: {nt: 1, hide: 1, cell: 1}, ask: ['18개', '9개', '36개'], ok: 1,
        a: {
          h: '네 칸으로 퍼져서<br>한 칸에는 9개예요', show: ['N', 'S', 'D'], ui: {nt: 1, one: 1, fly: 1},
          p: ['거리만 보면 절반 같지요. 그런데 선은 가로로도 2배, 세로로도 2배 퍼져서 네 칸으로 나뉘어요.', '맞아요. 가로로 2배, 세로로 2배 퍼지니까 네 칸으로 나뉘어요.', '선의 수는 그대로인데 선이 퍼져요. 가로로 2배, 세로로 2배라서 네 칸으로 나뉘어요.'],
        },
        go: '왜 중요할까요?',
      },
      {
        k: '퍼짐', h: '선은 그대로 36개인데<br>넓이가 4배로 늘어요', p: '선은 중간에 생기거나 사라지지 않아요. 멀어질수록 더 넓은 곳에 나눠질 뿐이에요.',
        s: {q: 0, r: 2}, show: ['N', 'S'], lit: ['r', 'S', 'N'], ui: {fly: 1},
      },
      {
        k: '촘촘함', h: '36 ÷ 4,<br>한 칸에 9개로 줄어요', p: '한 칸을 지나는 선의 수가 바로 <b>촘촘한 정도</b>예요. 거리가 2배면 ¼, 3배면 1/9이 돼요.',
        s: {q: 0, r: 2}, show: ['N', 'S', 'D'], lit: ['N', 'S', 'D'], ui: {one: 1, fly: 1},
      },
      {
        k: '세기', h: '촘촘함이 ¼이면<br>전기장도 ¼이에요', p: 'kq/r²에서 거리를 2배로 해도 ¼이지요. 그래서 전기력선 그림에서는 <b>촘촘한 곳이 센 곳</b>이에요. 종이에 그린 그림에서는 선 사이 간격으로 어림해요.',
        s: {q: 0, r: 2}, lit: ['D', 'E', 'r', 'S'], ui: {one: 1, E: 1, fly: 1},
      },
      {
        k: '전하', h: '전하가 2배면 선도 2배라서<br>촘촘함도 세기도 2배예요', p: '거리는 그대로 d예요. 같은 칸을 지나는 선이 36개에서 72개로 늘었어요.',
        s: {q: 1, r: 1}, act: 'q', ui: {one: 1, E: 1, twice: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => dense.claim(m), p: '창을 끌어 거리를 바꿔 보세요. E₀은 +q에서 d만큼 떨어진 곳의 세기예요.', s: {q: 0, r: 3}, ui: {one: 1, E: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '한 칸을 지나는 선이<br>36개가 되게 해 보세요', p: '전하는 +4q예요. 거리를 맞추고 확인을 눌러 보세요.',
            s: {q: 2, r: 1}, b: {q: 2, r: 1}, show: [], fix: ['q'], ui: {hide: 1, k: 1}, btn: '확인', ok: ({s}) => abs(s.r - 2) < .01, after: {hide: 0, one: 1},
            yes: '맞았어요. 2d예요', yp: '+4q에서는 선이 144개 나가요. 2d에서 네 칸으로 퍼지면 한 칸에 36개예요. +q에서 d만큼 떨어진 곳과 전기장의 세기도 같아요.',
            no: ({s}) => (s.r < 2 ? '아직 너무 촘촘해요. 선 144개가 몇 칸으로 퍼져야 할까요?' : '너무 듬성듬성해요. 선 144개를 36으로 나누면 몇 칸일까요?'),
          },
          {
            h: '두 금속판 사이에서는 선이<br>나란하고 간격이 같아요', p: '판 사이에서 전기장은 어떨까요?',
            s: {q: 0, r: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {plate: 1}, after: {plate: 2}, ask: ['+판 가까이가 세다', '한가운데가 세다', '어디나 똑같다'], ok: 2,
            yes: '맞았어요. 어디나 똑같아요', yp: '간격이 같으니 세기가 같고, 나란하니 방향도 같아요. 이런 전기장을 <b>균일한 전기장</b>이라고 해요.',
            why: ['세려면 선이 더 촘촘해야 해요. +판 가까이에서 간격이 좁아지나요?', '세려면 선이 더 촘촘해야 해요. 한가운데에서 간격이 좁아지나요?', ''],
          },
          {
            h: 'P와 Q 가운데<br>전기장이 센 곳은 어디일까요?', p: '+q와 −q 둘레의 전기력선이에요.',
            s: {q: 0, r: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {pic: 1}, after: {pic: 2}, ask: ['P가 세다', 'Q가 세다', '둘이 같다'], ok: 0,
            yes: '맞았어요. P가 더 세요', yp: 'P 둘레에서는 선 사이가 좁고 Q 둘레에서는 넓어요. 계산하면 P에서 약 3배 세요.',
            why: ['', 'Q 둘레의 선 사이 간격을 P 둘레와 견주어 보세요.', '선 사이 간격이 서로 달라요.'],
          },
        ],
      },
    ],
    knobs(m) { const {F} = m.mem; return F && m.ui.k ? [{id: 'r', x: F.x0 + m.s.r * F.L, y: F.y, r: 60}] : []; },
    pull(m, id, x) { const {F} = m.mem; m.mem.own = 1; m.set({r: clamp(round((x - F.x0) / F.L * 2) / 2, 1, 3)}, 'r'); },
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) { g.save(); this.scene(g, w, h, m); g.restore(); },
    scene(g, w, h, m) {
      const {s, ui, small, fs} = m, b = board(g, w, h, m), W = b.x1 - b.x0, H = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (ui.plate) {
        const x0 = cx - min(W * .3, 240), x1 = cx + min(W * .3, 240), y0 = b.y0 + H * .15, y1 = b.y1 - H * .17, k = small ? 6 : 8, T = small ? 11 : 16;
        for (let i = 0; i < k; i++) { const y = mix(y0, y1, (i + .5) / k); pen.line(g, [[x0, y], [x1, y]], LINE, small ? 1.9 : 2.6); for (const z of [0, .5]) { const u = still ? .28 + z * .92 : (m.t * .13 + .25 + z) % 1; head(g, mix(x0, x1, u), y, 0, (small ? 5.5 : 8) * min(1, u * 14, (1 - u) * 14), LINE); } }
        [[x0 - T, '#e27a26', '+'], [x1, '#3a78d8', '−']].forEach(([x, c, t]) => { pen.box(g, x, y0 - 6, T, y1 - y0 + 12, 4, c); for (let i = 0; i < k; i++) pen.text(g, t, x + T / 2, mix(y0, y1, (i + .5) / k), small ? 12 : 17, {c: '#fff', halo: 0, w: 600}); });
        /* 세 곳에 가만히 놓은 +1 C: 전기장이 어디나 같아서 똑같이 빨라진다 */
        if (ui.plate === 2) {
          const z = still ? 0 : clamp(m.t % 3.4 - .9, 0, 1.7), go = (z / 1.7) ** 2 * (x1 - x0) * .2;
          for (const [u, i] of [[.1, 1], [.36, 4], [.6, 2]]) { const x = mix(x0, x1, u), y = mix(y0, y1, (i + 1) / k); if (go > 6) { pen.dot(g, x, y, small ? 3 : 4, 'rgba(194,85,20,.35)'); pen.line(g, [[x, y], [x + go, y]], 'rgba(194,85,20,.35)', small ? 2 : 3, [5, 5]); } pen.arrow(g, x + go, y, x + go + (small ? 34 : 60), y, SUM, small ? 4.4 : 6.5); pen.ball(g, x + go, y, small ? 6 : 9, '#f0a463'); }
        }
        return;
      }
      if (ui.pic) {
        const U = min(W / 5.4, H / 3.45), X = (x, y) => [cx + x * U, cy - y * U], A = X(-1, 0), B = X(1, 0), P = [0, .16], Q = [0, 1.12];
        web(g, A, B, lines(1, -1, 14), {W: small ? 1.7 : 2.4, r: small ? 5 : 7, t: still ? null : m.t});
        [[A, 1, 'A'], [B, -1, 'B']].forEach(([p, q]) => charge(g, ...p, small ? 11 : 16, q));
        [[P, 'P'], [Q, 'Q']].forEach(([p, k]) => {
          const cs = [{q: 1, x: -1, y: 0}, {q: -1, x: 1, y: 0}], z = X(...p);
          if (ui.pic === 2) {
            /* 같은 순간에 놓으면 센 곳의 전하가 훨씬 멀리 간다 */
            const L = free(cs, ...p, .15, 1.5), n = still ? 0 : round(clamp(m.t % 3.2 - .8, 0, 1.5) * 60), q = L[min(n, L.length - 1)], e = M.field(cs, q[0], q[1]), v = X(q[0], q[1]);
            if (n > 8) pen.line(g, L.slice(0, n + 1).map(q => X(q[0], q[1])), PLUST, small ? 2.4 : 3.4, [6, 5]);
            pen.arrow(g, ...v, v[0] + e[0] * U * .34, v[1] - e[1] * U * .34, SUM, small ? 4.4 : 6.5);
            spot(g, ...z, small ? 5 : 7);
            pen.ball(g, ...v, small ? 6.5 : 9, '#f0a463');
          } else spot(g, ...z, small ? 5 : 7);
          pen.text(g, k, z[0] - (small ? 12 : 17), z[1] - (small ? 9 : 13), fs + 1, {w: 600});
        });
        return;
      }
      /* 뿔 모양으로 퍼지는 선과 창 */
      const u = min((H - (small ? 34 : 64)) / 3.62, W / 6.2), L = (W - u * 1.5 - (small ? 40 : 92)) / 3, x0 = b.x0 + (small ? 26 : 56), y = cy - (small ? 4 : 6), X = (r, a, c) => [x0 + r * L + c * u * .55, y - a * u + c * u * .2], q = q2(s), dots = GR[q], T = m.t, own = still || m.mem.own;
      /* 창이 전하 곁 d 에서 지금 거리까지 멀어지는 움직임. 막대를 만지면 멈추고 막대를 따른다 */
      const fly = ui.fly && !own && s.r > 1, r = fly ? key(T, [[0, 1], [1.1, 1], [3.5, s.r], [7.4, s.r], [8.3, 1]]) : s.r;
      /* 전하가 2배가 되며 새로 나온 선이 창까지 뻗는 정도 */
      const more = ui.twice && !own && q === 2 ? key(T, [[0, 0], [1.2, 0], [2.6, 1], [7, 1], [7.7, 0]]) : 1, late = i => more < 1 && q === 2 && i % 2;
      m.mem.F = {x0, L, y};
      const pane = (r, c, W, d) => pen.line(g, [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [-.5, -.5]].map(([a, c]) => X(r, a * r, c * r)), c, W, d);
      const ray = (from, to, a) => { g.save(); g.globalAlpha = a; for (let i = 0; i < dots.length; i += q === 4 ? 5 : 1) { const [p, c] = dots[i], z = late(i) ? min(to, more * 3.35) : to; if (z > from) pen.line(g, [X(from, p * from, c * from), X(z, p * z, c * z)], LINE, small ? .9 : 1.3); } g.restore(); };
      /* 선이 나아가는 쪽을 알려 주는 짧은 토막. 멀어질수록 사이가 벌어진다 */
      const dash = (from, to) => {
        if (still || fly || ui.twice || ui.cell) return;
        g.beginPath();
        for (let z = T * .34 % .8; z < 3.3; z += .8) if (z > max(from, .16) && z <= to) for (let i = 0; i < dots.length; i += q === 4 ? 3 : 1) { const [p, c] = dots[i], v = z - .075; g.moveTo(...X(v, p * v, c * v)); g.lineTo(...X(z, p * z, c * z)); }
        g.strokeStyle = from ? 'rgba(122,85,196,.4)' : LINE;
        g.lineWidth = small ? 1.5 : 2.1;
        g.lineCap = 'round';
        g.stroke();
      };
      ray(r, 3.35, .2);
      dash(r, 3.3);
      /* 지나온 창 */
      for (const k of [1, 2, 3]) if (abs(k - r) > .2) pane(k, 'rgba(120,132,144,.42)', small ? 1.2 : 1.7, [5, 5]);
      /* 지금 창: 한 칸씩 나누고 선이 지나는 자리를 찍는다 */
      pen.area(g, [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([a, c]) => X(r, a * r, c * r)), 'rgba(222,235,252,.9)');
      const lo = -r / 2;
      if (ui.one || ui.hide) pen.area(g, [[lo + r - 1, lo], [lo + r, lo], [lo + r, lo + 1], [lo + r - 1, lo + 1]].map(([a, c]) => X(r, a, c)), ui.hide ? 'rgba(255,255,255,.95)' : '#fff3c9');
      if (!ui.hide || m.task) dots.forEach(([p, c], i) => { if (!late(i) || more * 3.35 > r) pen.dot(g, ...X(r, p * r, c * r), small ? (q > 1 ? 1.2 : 1.6) : q > 1 ? 1.9 : 2.5, '#4b2f97'); });
      if (!(ui.hide && !m.task)) for (let i = 1; i < r; i++) { pen.line(g, [X(r, lo, lo + i), X(r, -lo, lo + i)], C.blue, small ? 1.3 : 2); pen.line(g, [X(r, -lo - i, lo), X(r, -lo - i, -lo)], C.blue, small ? 1.3 : 2); }
      pane(r, C.blue, small ? 2 : 3);
      if (ui.one || ui.hide) pen.line(g, [[lo + r - 1, lo], [lo + r, lo], [lo + r, lo + 1], [lo + r - 1, lo + 1], [lo + r - 1, lo]].map(([a, c]) => X(r, a, c)), ui.hide ? SUM : '#c98a00', small ? 2.4 : 3.6);
      if (ui.hide && !m.task) pen.text(g, '?', ...X(r, r / 2 - .5, .5 - r / 2), small ? 24 : 36, {c: SUM, w: 600});
      ray(0, r, .42);
      dash(0, r);
      /* d 에서 36개가 지나는 칸과 크기가 같은 칸이 2d 로 옮겨 간다 */
      if (ui.cell) {
        for (const [p, c] of dots) pen.dot(g, ...X(1, p, c), small ? 1.4 : 2.2, '#4b2f97');
        pane(1, SUM, small ? 1.8 : 2.6);
        pen.chip(g, '36개', X(1, 0, 0)[0], X(1, .5, -.5)[1] - (small ? 13 : 21), fs, {c: '#5f3da3', W: w});
        const z = still ? 2 : key(T, [[0, 1], [.9, 1], [2.7, 2], [5.6, 2], [5.61, 1]]), k = z / 2 - .5;
        if (z > 1.02 && z < 1.98) pen.area(g, [[k - .5, -k - .5], [k + .5, -k - .5], [k + .5, .5 - k], [k - .5, .5 - k]].map(([a, c]) => X(z, a, c)), 'rgba(160,58,148,.2)');
      }
      charge(g, x0, y, small ? 11 : 17, q);
      pen.chip(g, nq(q), x0, y + (small ? 25 : 38), fs, {c: PLUST});
      /* 거리 자 */
      const yb = b.y1 - (small ? 13 : 22);
      pen.line(g, [[x0, yb], [x0 + 3.2 * L, yb]], '#a9b4bf', 1.6);
      for (const k of [1, 2, 3]) { pen.line(g, [[x0 + k * L, yb - 5], [x0 + k * L, yb + 5]], '#a9b4bf', 1.6); if (abs(k - r) > .34) pen.text(g, (k === 1 ? '' : k) + 'd', x0 + k * L, yb - (small ? 11 : 15), fs - 1, {c: C.soft}); }
      pen.line(g, [[x0, yb], [x0 + r * L, yb]], C.ink, small ? 3 : 4);
      pen.dot(g, x0 + r * L, yb, small ? 4 : 5.5, C.ink);
      pen.chip(g, (abs(r - 1) < .05 ? '' : trim(r, 1)) + 'd', x0 + r * L, yb - (small ? 1 : 2), fs, {c: C.ink, W: w});
      const top = X(r, r / 2, -r / 2);
      if (ui.one) pen.chip(g, `한 칸에 ${r === s.r && !m.tw ? trim(n0 * (more > .4 ? q : 1) / r ** 2, 1) : round(n0 * (more > .4 ? q : 1) / r ** 2)}개`, r < 1.6 ? X(r, 0, 0)[0] : top[0] - (small ? 6 : 10), max(top[1] + (r < 1.6 ? (small ? -15 : -24) : small ? 8 : 14), b.y0 + (small ? 15 : 22)), fs, {al: r < 1.6 ? 'center' : 'right', c: '#8a5f00', W: w});
      if (ui.E) { const p = X(r, 0, 0), e = mix(1, q, more) / r ** 2; pen.arrow(g, ...p, p[0] + max(e, .14) * L * .62, p[1], SUM, (small ? 5 : 8) * (e < .4 ? .6 : 1)); spot(g, ...p, small ? 4.5 : 6.5); pen.chip(g, at2(e) + 'E₀', p[0] + max(e, .14) * L * .62 + (small ? 8 : 14), p[1], fs, {al: 'left', c: SUM, W: w}); }
      if (ui.k && !m.used) pen.chip(g, '창을 끌어 보세요', b.x0 + (small ? 10 : 18), b.y0 + (small ? 15 : 24), fs, {al: 'left', c: C.ink});
    },
  };

  /* ── 3. 0인 점 ── */
  const S3 = {q: 1, g: 0, D: 3, p: 2}, k3 = s => round(s.q) + 1, none = s => round(s.g) === 1 && k3(s) === 1, q3 = s => [k3(s) ** 2, round(s.g) ? -1 : 1];
  const rB = s => (none(s) ? 0 : s.D / (round(s.g) ? k3(s) - 1 : k3(s) + 1)), xZ = s => k3(s) * rB(s), Ex = (s, x) => { const [a, c] = q3(s); return [a * Math.sign(x) / max(x * x, .02), c * Math.sign(x - s.D) / max((x - s.D) ** 2, .02)]; };
  const zero = {
    k: '0인 점', nick: '전기장이 0인 점', s: S3, b: S3, act: 'g', cols: '1fr 1.05fr 1fr 1.05fr',
    n: {
      q: {i: 1, at: [0, 0], n: 'A의 전하', opts: ['+q', '+4q', '+9q'], c: C.ink},
      g: {i: 1, at: [0, 1], n: 'B의 전하', opts: ['+q', '−q'], c: C.ink},
      k: {at: [1, 0], n: '비기는 거리의 비', u: '배', d: 0, c: PLUS, t: PLUST, f: k3, e: s => (k3(s) === 1 ? 'A와 B에서 똑같이' : `A에서 ${k3(s)}배 멀리`)},
      w: {at: [1, 1], n: '반대로 미는 곳', d: 0, c: C.blue, plain: 1, fmt: v => (v ? '바깥쪽' : '사이'), f: s => round(s.g), tag: () => '', e: s => (round(s.g) ? '사이에서는 같은 쪽으로 밀어요' : '바깥에서는 같은 쪽으로 밀어요')},
      r: {at: [2, .5], n: 'B에서 0인 점까지', un: s => (none(s) ? '' : 'd'), d: 1, c: LINE, plain: 1, fmt: (v, s) => (none(s) ? '없음' : at2(v)), f: rB, tag: () => '', e: s => (none(s) ? '비길 수 있는 곳이 없어요' : `${trim(s.D, 0)}d ÷ (${k3(s)} ${round(s.g) ? '−' : '+'} 1)`)},
      x: {at: [3, .5], n: 'A에서 0인 점까지', un: s => (none(s) ? '' : 'd'), d: 1, c: SUM, plain: 1, fmt: (v, s) => (none(s) ? '없음' : at2(v)), f: xZ, tag: () => '', e: s => (none(s) ? '' : `${k3(s)} × ${at2(rB(s))}d`)},
    },
    l: [['q', 'k', '클수록 멀리'], ['g', 'w', '부호를 보면'], ['k', 'r'], ['w', 'r', '사이면 더하고 바깥이면 빼요'], ['r', 'x']],
    claim({s}) { return none(s) ? '크기가 같은 +q와 −q에는<br>0인 점이 없어요' : round(s.g) ? `B의 바깥쪽,<br>A에서 ${at2(xZ(s))}d인 곳이 0이에요` : `A와 B 사이,<br>A에서 ${at2(xZ(s))}d인 곳이 0이에요`; },
    enter(m) { m.mem.t = m.mem.t || 0; m.mem.own = 0; },
    touch(m) { m.mem.own = 1; },
    /* P 가 0인 점을 지나 보는 자리: 센 쪽 → 비기는 곳(오래 머문다) → 약한 쪽 → 비기는 곳 */
    probe(s, t) {
      const Z = xZ(s), out = round(s.g), a = out ? s.D + max(.7, (Z - s.D) * .4) : max(.55, Z - 1), b = out ? Z + .85 : min(s.D - .55, Z + .45);
      return key(t, [[0, a], [.8, a], [2.9, Z], [6, Z], [7.2, b], [7.8, b], [9, Z], [11.8, Z], [13.2, a]]);
    },
    steps: [
      {
        k: '예상', h: '+4q와 +q 가까이에서<br>전기장이 0인 곳은 어디일까요?', p: 'A와 B는 3d 떨어져 있어요. 두 전기장이 딱 비겨서 서로 지워지는 곳을 골라 보세요.',
        s: S3, show: [], fix: 1, ui: {three: 1}, ask: ['A에 가까운 ①', '한가운데 ②', 'B에 가까운 ③'], ok: 2,
        a: {
          h: 'B에 가까운 곳이에요.<br>A에서 2d, B에서 d예요', show: ['r', 'x'], ui: {P: 1, z: 1, span: 1},
          p: ['A 쪽으로 가면 A의 전기장이 훨씬 세져요. 약한 B에 가까워야 비겨요.', '한가운데에서는 거리가 같아서 A가 4배 세요. 약한 B 쪽으로 더 가야 비겨요.', '맞아요. 전하가 작은 B에 가까이 가야 A와 비길 수 있어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '방향', h: '서로 반대로 미는 곳이라야<br>지워질 수 있어요', p: '둘 다 +이면 바깥에서는 같은 쪽으로 밀어서 더 세지기만 해요. <b>사이</b>에서만 서로 반대로 밀어요.',
        s: S3, show: ['w'], lit: ['g', 'w'], ui: {zones: 1},
      },
      {
        k: '세기', h: '4배 큰 전하와 비기려면<br>2배 멀리 있어야 해요', p: '세기는 거리의 제곱으로 약해져요. A는 4 ÷ 2² = 1, B는 1 ÷ 1² = 1로 똑같아져요. 거리의 비는 <b>√(전하의 비)</b>예요.',
        s: S3, show: ['k', 'w'], lit: ['q', 'k'], act: 'q', ui: {P: 1, span: 1},
      },
      {
        k: '자리', h: '3d를 2 : 1로 나누면<br>B에서 d만큼 떨어진 곳이에요', p: '세 토막으로 나눠 두 토막은 A 쪽, 한 토막은 B 쪽이에요. 0인 점은 언제나 전하가 <b>작은 쪽</b>에 가까워요.',
        s: S3, lit: ['k', 'w', 'r', 'x'], ui: {z: 1, span: 1, cut: 1},
      },
      {
        k: '빈 곳', h: '0인 점에는<br>지나가는 선이 없어요', p: '선이 두 갈래로 비켜 가면서 빈 곳이 생겨요. 아래 그래프는 가로축 위의 전기장이에요. 0인 점에서 가로축을 지나요.',
        s: S3, lit: ['x'], ui: {web: 1, z: 1, graph: 1},
      },
      {
        k: '부호', h: 'B를 −q로 바꾸면<br>0인 점이 바깥으로 나가요', p: '사이에서는 둘 다 오른쪽으로 밀어서 지워지지 않아요. 작은 B의 바깥쪽에서만 비겨요. 거리의 비 2\u00a0:\u00a01은 그대로라 A에서 6d, B에서 3d예요.',
        s: {...S3, g: 1, p: 6}, act: 'g', ui: {P: 1, z: 1, span: 1, old: 1},
      },
      {
        k: '없는 때', h: '크기가 같은 +q와 −q에는<br>0인 점이 없어요', p: '사이에서는 같은 쪽으로 밀고, 바깥에서는 언제나 가까운 쪽이 더 세요. 그래서 비기는 곳이 없어요.',
        s: {...S3, q: 0, g: 1}, act: 'q', ui: {zones: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => zero.claim(m), p: 'P를 가로로 끌어 보세요. 위 화살표는 A, 아래 화살표는 B가 만든 전기장이에요.', s: {...S3, p: 1.2}, ui: {P: 1, z: 1, web: 1, graph: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: 'P를 끌어서 전기장이<br>0인 곳에 놓아 보세요', p: 'A는 +9q, B는 +q이고 4d 떨어져 있어요. 자리를 맞추고 확인을 눌러 보세요.',
            s: {...S3, q: 2, D: 4, p: 2}, b: {...S3, q: 2, D: 4, p: 2}, show: [], fix: 1, ui: {k: 1, pt: 1}, btn: '확인', ok: ({s}) => abs(s.p - 3) < .06, after: {P: 1, z: 1, span: 1, k: 0, pt: 0},
            yes: '맞았어요. A에서 3d예요', yp: '전하가 9배면 3배 멀리 있어야 비겨요. 4d를 3 : 1로 나누면 A에서 3d, B에서 d예요.',
            no: ({s}) => (s.p < 0 || s.p > 4 ? '바깥쪽에서는 둘이 같은 쪽으로 밀어요.' : s.p < 3 ? 'A의 전기장이 더 세요. 약한 B 쪽으로 더 가 보세요.' : 'B의 전기장이 더 세요. A 쪽으로 조금 돌아가 보세요.'),
          },
          {
            h: '+9q와 −q가 2d 떨어져 있어요.<br>0인 점은 어디일까요?', p: '부호가 다르다는 데 주의하세요.',
            s: {...S3, q: 2, g: 1, D: 2, p: 3}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {P: 1, z: 1, span: 1}, ask: ['A에서 1.5d', 'A에서 3d', 'A에서 4d'], ok: 1,
            yes: '맞았어요. A에서 3d예요', yp: 'B의 바깥쪽에서 A까지가 B까지의 3배인 곳이에요. A에서 3d, B에서 d라서 9 ÷ 3² = 1 ÷ 1²로 비겨요.',
            why: ['그곳은 A와 B 사이예요. 사이에서는 둘이 같은 쪽으로 밀어요.', '', 'A에서 4d면 B에서 2d라 거리가 2배뿐이에요. 9배 큰 전하와 비기려면 3배여야 해요.'],
          },
          {
            h: 'A에서 선 12개가 나와 8개가<br>B로 가요. 0인 점은 어디일까요?', p: '나머지 4개는 멀리 뻗어요. 전하의 부호와 크기부터 생각해 보세요.',
            s: S3, show: [], keep: 1, lit: [], fix: 1, ui: {pre: [3, -2]}, after: {sign: 1}, ask: ['A와 B 사이', 'A의 바깥쪽', 'B의 바깥쪽'], ok: 2,
            yes: '맞았어요. B의 바깥쪽이에요', yp: 'A는 +, B는 −라서 사이에서는 같은 쪽으로 밀어요. 바깥에서는 전하가 작은 B 쪽에서만 비길 수 있어요. 오른쪽으로 멀리 떨어져 있어요.',
            why: ['선이 이어져 있으니 부호가 달라요. 사이에서는 둘이 같은 쪽으로 밀어요.', 'A의 바깥쪽에서는 크고 가까운 A가 언제나 더 세요.', ''],
          },
          {
            h: '+q 두 개의 한가운데에서는<br>전위도 0일까요?', p: '그곳의 전기장은 0이에요. 전위는 +1 C을 멀리서 그곳까지 옮길 때 해 준 일이에요.',
            s: {...S3, q: 0, D: 3, p: 1.5}, show: [], keep: 1, lit: [], fix: 1, ui: {web: 1, z: 1}, after: {volt: 1}, ask: ['전위도 0이다', '전위는 0보다 크다', '전위는 0보다 작다'], ok: 1,
            yes: '맞았어요. 전위는 0보다 커요', yp: '전기장은 방향이 있어서 서로 지워지지만 전위는 방향이 없는 양이라 더해져요. 두 +q가 미는 것을 이기며 옮겨야 하니까 0보다 커요.',
            why: ['전기장은 방향이 있어서 지워졌어요. 전위에도 방향이 있을까요?', '', '두 +q는 +1 C을 밀어내요. 가까이 옮기려면 일을 해 줘야 해요.'],
          },
        ],
      },
    ],
    knobs(m) { const {V} = m.mem; return V && m.ui.k ? [{id: 'P', x: V.ox + m.s.p * V.U, y: V.oy, r: m.small ? 34 : 40}] : []; },
    pull(m, id, x) { const {V} = m.mem, {s} = m; let p = clamp(round((x - V.ox) / V.U * 10) / 10, -1.2, m.task ? 5.2 : round(s.g) ? 7 : 4.2); for (const c of [0, s.D]) if (abs(p - c) < .3) p = c + (p < c ? -.3 : .3); m.mem.own = 1; m.set({p}); },
    tick(m, e) {
      m.mem.t = (m.mem.t || 0) + e;
      if (m.ui.k && !m.task && !still && !m.mem.own && !m.tw && !m.hold && !none(m.s)) m.s.p = zero.probe(m.s, m.t);
      glide(m, e);
    },
    draw(g, w, h, m) { g.save(); this.scene(g, w, h, m); g.restore(); },
    scene(g, w, h, m) {
      const {s, ui, small, fs} = m, b = board(g, w, h, m), W = b.x1 - b.x0, H = b.y1 - b.y0, pad = small ? 10 : 24;
      const wide = !m.task && round(s.g) && !none(s), out = m.task && round(s.g) && !ui.pre, lo = out ? -1.9 : wide ? -1 : -1.35, hi = ui.pre ? 4.35 : out ? s.D + 2.5 : wide ? max(5, xZ(s)) + 1 : s.D + 1.35, gh = ui.graph ? H * (small ? .36 : .34) : 0;
      const V = settle(m, {U: (W - pad * 2) / (hi - lo), ox: b.x0 + pad - lo * (W - pad * 2) / (hi - lo), oy: b.y0 + (H - gh) * (ui.span && !ui.graph ? .47 : .5)}), {U, ox, oy} = V, X = x => ox + x * U, [a, c] = ui.pre || q3(s), R = q => (small ? 11 : 16) * (.86 + .14 * min(4, abs(q))), A = [X(0), oy], B = [X(s.D), oy];
      const big = ui.span ? max(1, (small ? .8 : .85) / max(...Ex(s, s.p).map(v => abs(v) ** .45))) : 1, L = E => clamp(abs(E) ** .45 * big, .12, 2.2) * (small ? 34 : 62), push = (x, E, y, c, W) => pen.arrow(g, x, y, x + Math.sign(E) * L(E), y, c, W || (small ? 4.4 : 7));
      /* 저절로 움직이는 P. 막대를 만진 뒤에도 0인 점 앞뒤를 오간다 */
      const T = m.t, go = !still && !m.tw && !none(s) && ui.span && ui.P, both2 = [{q: a, x: 0, y: 0}, {q: c, x: s.D, y: 0}], P = !go ? s.p : ui.old && T % 15.4 < 2.2 ? s.D / 2 : zero.probe(s, ui.old ? T % 15.4 - 2.2 : T);
      /* 세 구간 */
      if (ui.zones) {
        const z = [[lo - 1, 0, -.72, '왼쪽 바깥'], [0, s.D, s.D / 2, '사이'], [s.D, hi + 1, s.D + .72, '오른쪽 바깥']];
        z.forEach(([p, q, x, t]) => {
          const [e, f] = Ex(s, x), op = e * f < 0, y0 = max(b.y0, 0);
          if (op) pen.box(g, X(p), b.y0, X(q) - X(p), H, 0, 'rgba(255,236,170,.45)');
          pen.text(g, t, clamp(X(x), b.x0 + 46, b.x1 - 46), b.y0 + (small ? 16 : 26), fs, {c: '#3c4a56', w: 600});
          pen.text(g, op ? (none(s) ? (small ? '비기지 않음' : '반대쪽이지만 비기지 않아요') : '서로 반대쪽') : '같은 쪽', clamp(X(x), b.x0 + (op && none(s) && !small ? 100 : 42), b.x1 - (op && none(s) && !small ? 100 : 42)), b.y1 - (small ? 14 : 26), small && op && none(s) ? 13 : fs, {c: op ? '#8a5f00' : C.soft, w: 600});
        });
        for (const x of [0, s.D]) pen.line(g, [[X(x), b.y0 + (small ? 26 : 44)], [X(x), b.y1 - (small ? 26 : 44)]], '#d3c9ec', 1.6, [5, 5]);
      }
      if (ui.web || ui.pre) web(g, A, B, lines(a, c, ui.pre ? 4 : a === 1 ? 8 : 4), {W: small ? 1.4 : 2, r: small ? 4.5 : 6.5, a: ui.P ? .42 : .85, t: still ? null : T});
      pen.line(g, [[b.x0, oy], [b.x1, oy]], '#c3b5e4', small ? 1.6 : 2.2);
      const Z = xZ(s), zp = [X(Z), oy], arrows = x => { const [e, f] = Ex(s, x), y = small ? 13 : 22; push(X(x), e, oy - y, PLUS); push(X(x), f, oy + y, tone(c)); return [e, f, y]; };
      /* 세 구간에 가만히 놓은 +1 C 이 두 힘을 받아 움직인다: 바깥이면 밀려나고, 사이에서 비기는 곳이 있으면 그 둘레를 오간다 */
      if (ui.zones) [-.72, s.D / 2, s.D + .72].forEach(x => {
        const end = none(s) ? 3.1 : 5, u = T % end, n = still ? 0 : round(clamp(u - 1.1, 0, 3.6) * 60), at = free(both2, x, 0, 1.4, 3.6)[n] || [x, 0], on = at[2] !== false, y = small ? 13 : 22, [e, f] = Ex(s, at[0]), k = v => clamp(abs(v) ** .45, .5, 1.1) * (small ? 27 : 54), z = X(at[0]);
        g.save();
        g.globalAlpha = still ? 1 : clamp(min(u * 4, on ? 1 : 0, (end - u) * 4), 0, 1);
        [[e, -y, PLUS], [f, y, tone(c)]].forEach(([v, d, c]) => pen.arrow(g, z - Math.sign(v) * k(v) / 2, oy + d, z + Math.sign(v) * k(v) / 2, oy + d, c, small ? 4.4 : 7));
        pen.ball(g, z, oy, small ? 6 : 9, '#f0a463');
        g.restore();
      });
      /* 두 전하가 저마다 미는 쪽. 세기는 알려 주지 않는다 */
      if ((ui.three || ui.pt) && !ui.P && !still) for (const [p, y, d] of [[0, -1, 1], [s.D, 1, -1]]) for (let i = 0; i < 5; i++) { const f = (T * .22 + i / 5) % 1, x = p + d * s.D * f; head(g, X(x), oy + y * (small ? 10 : 15), d > 0 ? 0 : PI, (small ? 5 : 7.5) * min(1, f * 9, (1 - f) * 9), 'rgba(217,100,12,.55)'); }
      if (ui.three) ['①', '②', '③'].forEach((t, i) => { const x = X([1, 1.5, 2][i]), f = still ? 0 : clamp(T * 1.1 % 4 - i, 0, 1); if (f > 0 && f < 1) pen.dot(g, x, oy, (small ? 7 : 10) + f * (small ? 8 : 13), `rgba(160,58,148,${.34 * (1 - f)})`); spot(g, x, oy, small ? 5 : 7); pen.text(g, t, x, oy - (small ? 20 : 30), fs + 3, {w: 600, c: SUM}); });
      /* 길이 자 */
      const span = (p, q, t, y, c) => { const x = X(p), z = X(q); pen.line(g, [[x, y - 6], [x, y + 6]], c, 1.8); pen.line(g, [[z, y - 6], [z, y + 6]], c, 1.8); pen.line(g, [[x, y], [z, y]], c, small ? 2 : 2.6); pen.chip(g, t, (x + z) / 2, y, fs, {c, W: w}); };
      if (ui.span && !none(s)) {
        const y = oy + (small ? 58 : 92), k = v => (abs(v - 1) < .01 ? '' : at2(v)) + 'd';
        if (round(s.g)) { span(0, Z, k(Z), y + (small ? 22 : 34), PLUST); span(s.D, Z, k(Z - s.D), y - (small ? 6 : 4), toneT(c)); } else { span(0, Z, k(Z), y, PLUST); span(Z, s.D, k(s.D - Z), y, toneT(c)); }
      }
      /* 같은 토막을 하나씩 놓아 본다: A 쪽에 거리의 비만큼, B 쪽에 하나 */
      if (ui.cut && !none(s)) {
        const n = k3(s), r = rB(s), f = i => (still ? 1 : clamp((T % (3.6 + n) - .5 - i) / .7, 0, 1)), W = small ? 7 : 11;
        for (let i = 0; i <= n; i++) { const k = f(i), p = i < n ? i * r : s.D, q = i < n ? p + r * k : p + (Z - s.D) * k, c1 = i < n ? PLUS : tone(c); if (k > 0) { g.save(); g.globalAlpha = .5; pen.line(g, [[X(p), oy], [X(q), oy]], i < n ? (i % 2 ? '#f3b27a' : c1) : '#8c5bd0', W); g.restore(); } }
        for (let i = 1; i < n; i++) pen.line(g, [[X(i * r), oy - (small ? 8 : 12)], [X(i * r), oy + (small ? 8 : 12)]], '#8b97a2', 2);
      }
      if (ui.old) { const x = X(xZ(m.b)); pen.dot(g, x, oy, small ? 6 : 9, 'rgba(120,132,144,.6)'); if (P > s.D) pen.text(g, '처음', x, oy - (small ? 15 : 23), fs - 1, {c: C.soft}); }
      if (ui.z && !none(s)) {
        pen.dot(g, ...zp, small ? 12 : 18, 'rgba(194,85,159,.22)');
        const by = ui.P && !ui.span && abs(s.p - Z) < .2;
        pen.text(g, '0', zp[0] + (by && small ? 16 : 0), zp[1] - (small ? (ui.k ? 31 : 25) : 40) - (ui.P && ui.span ? (small ? 10 : 27) : by && !small ? 28 : 0), fs + 5, {c: SUM, w: 600});
      }
      if (ui.P || ui.pt) {
        const x = X(P), hot = m.hot === 'P' || m.hold === 'P';
        if (ui.P) { const [e, f, y] = arrows(P); if (!ui.span) { const n = e + f; if (abs(n) > .02 && !ui.graph) push(x, n, oy, SUM); } else if (!small) { pen.text(g, 'A가 밀어요', x + Math.sign(e) * L(e) / 2, oy - y - 18, fs, {c: PLUST}); if (c > 0 || abs(P - s.D) * U > 150 || P < s.D) pen.text(g, c > 0 ? 'B가 밀어요' : 'B가 당겨요', x + Math.sign(f) * L(f) / 2, oy + y + 19, fs, {c: toneT(c)}); } }
        if (hot) pen.dot(g, x, oy, small ? 14 : 19, 'rgba(125,87,194,.24)');
        spot(g, x, oy, small ? 6 : 8.5);
        if (ui.k) pen.text(g, 'P', x, oy - (small ? 28 : 44) + (ui.pt ? (small ? 10 : 18) : 0), fs + 1, {w: 600});
        if (ui.pt) pen.chip(g, `A에서 ${at2(s.p)}d`, x, oy + (small ? 26 : 40), fs, {W: w});
      }
      const ask = ui.pre && !ui.sign;
      [[A, a, 'A'], [B, c, 'B']].forEach(([p, q, k]) => {
        charge(g, ...p, R(q), ask ? 0 : q);
        pen.chip(g, ask ? k : `${k} ${nq(q)}`, p[0], p[1] + R(q) + (small ? 14 : 21), fs, {c: ask ? C.ink : toneT(q), W: w});
      });
      if (!ui.span && !ui.zones && !ui.web && !ui.pre && !ui.three && !ui.pt) span(0, s.D, at2(s.D) + 'd', oy + (small ? 58 : 92), C.soft);
      if (ui.three) span(0, s.D, '3d', oy + (small ? 62 : 96), C.soft);
      if (ui.pt) span(0, s.D, '4d', oy + (small ? 62 : 96), C.soft);
      if (ui.sign) { pen.chip(g, '0인 점은 이쪽으로 더 가야 있어요', b.x1 - (small ? 10 : 20), oy - (small ? 62 : 110), fs, {al: 'right', c: SUM, W: w}); pen.arrow(g, b.x1 - (small ? 60 : 110), oy - (small ? 40 : 78), b.x1 - (small ? 14 : 28), oy - (small ? 40 : 78), SUM, small ? 4 : 6); }
      /* 멀리 있던 +1 C 을 한가운데로 옮길 때: 다 올 때까지 두 전하가 밀어낸다 */
      if (ui.volt && !still) {
        const y = key(T, [[0, -1.5], [.6, -1.5], [3.6, -.12], [5, -.12], [5.01, -1.5]]), z = [X(s.D / 2), oy - y * U], e = M.field(both2, s.D / 2, y)[1];
        pen.arrow(g, ...z, z[0], z[1] - e * U * .7, SUM, small ? 4 : 6);
        pen.ball(g, ...z, small ? 7 : 10, '#f0a463');
      }
      if (ui.volt) pen.chip(g, '전기장 0, 전위는 0보다 커요', zp[0], b.y0 + (small ? 18 : 28), fs, {c: SUM, W: w});
      /* 가로축 위의 전기장 그래프 */
      if (ui.graph) {
        const y0 = b.y1 - gh, ym = y0 + gh * .54, k = gh * .36, F = v => ym - v / (abs(v) + 1.1) * 1.28 * k;
        pen.box(g, b.x0, y0, W, gh, 0, '#fdfcff');
        pen.line(g, [[b.x0, y0], [b.x1, y0]], '#d9d1ee', 1.6);
        pen.line(g, [[b.x0, ym], [b.x1, ym]], '#a9b4bf', 1.8);
        for (const [p, q] of [[lo - .5, -.06], [.06, s.D - .06], [s.D + .06, hi + .5]]) { const pts = []; for (let i = 0; i <= 70; i++) { const x = mix(p, q, i / 70), [e, f] = Ex(s, x); pts.push([X(x), F(e + f)]); } pen.line(g, pts, SUM, small ? 2.4 : 3.6); }
        for (const x of [0, s.D]) pen.line(g, [[X(x), y0], [X(x), b.y1]], '#c3b5e4', 1.4, [4, 4]);
        if (!none(s)) { pen.line(g, [[zp[0], oy], [zp[0], ym]], SUM, 1.6, [4, 4]); pen.dot(g, zp[0], ym, small ? 5 : 7.5, SUM); }
        /* 가로축을 훑는 점: 화살표가 줄다가 0인 점에서 사라지고, 지나면 반대로 커진다 */
        const scan = !ui.P && !still && !none(s) && !round(s.g), v = scan ? key(T, [[0, .45], [.5, .45], [3.4, Z], [4.9, Z], [6.6, s.D - .3], [7.2, s.D - .3], [8.8, Z], [9.9, Z], [12.4, .45]]) : s.p;
        if (ui.P || scan) {
          const [e, f] = Ex(s, v);
          if (scan) { if (abs(e + f) > .02) push(X(v), e + f, oy, SUM); spot(g, X(v), oy, small ? 5 : 7); }
          pen.line(g, [[X(v), oy], [X(v), F(e + f)]], C.ink, 1.4, [3, 4]);
          spot(g, X(v), F(e + f), small ? 4 : 5.5);
        }
        pen.text(g, '오른쪽으로', b.x0 + (small ? 6 : 12), y0 + (small ? 11 : 16), small ? 13 : 14, {al: 'left', c: C.soft});
        pen.text(g, '왼쪽으로', round(s.g) ? X(s.D / 2) : b.x1 - (small ? 6 : 12), b.y1 - (small ? 10 : 14), small ? 13 : 14, {al: round(s.g) ? 'center' : 'right', c: C.soft});
      }
      if (ui.k && !m.used) pen.chip(g, 'P를 끌어 보세요', (b.x0 + b.x1) / 2, b.y0 + (small ? 15 : 22), fs, {c: C.ink, W: w});
    },
  };

  Flow.add('B1-04', {parts: [count, dense, zero]});
})();
