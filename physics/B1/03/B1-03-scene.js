/* B1-03 전기장의 중첩: 평면에 놓인 두 전하, 공간에 놓인 네 전하. 계산은 B1-03-model.js
   길이는 d, 전기장은 E₀(처음 자리에서 전하 하나가 P 에 만드는 세기)를 1 로 센다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, rt, clamp, mix, still} = Flow, M = window.B1_03;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp, hypot, atan2} = Math;
  const PLUS = C.orange, PLUST = C.orangeT, NEG = C.blue, SUM = C.plum, GHOST = '#8f9aa5';
  const tone = q => (q > 0 ? PLUS : NEG), toneT = q => (q > 0 ? PLUST : NEG);
  const E0 = v => (abs(v) < .005 ? '0' : num(v, 2).replace(/\.00$/, '') + 'E₀'), len = v => hypot(...v), sum = L => L.reduce((a, b) => a.map((v, i) => v + b[i]), [0, 0, 0]);
  /* 전하 하나가 P 에 만드는 전기장(E₀ 의 배수). 끌다가 겹칠 때만 거리를 0.3d 로 막는다 */
  const one = (c, P, F) => {
    const d = M.sub(M.v3(P), M.v3(c.at)), r = len(d);
    return (r < .3 ? M.scale(d, c.q / .027) : M.field(c.q, c.at, P)).map(v => v * F);
  };
  const dist = r => (abs(r * r - round(r * r)) < .002 && r * r < 30 ? (abs(r - round(r)) < .002 ? (round(r) === 1 ? '' : round(r)) + 'd' : `√${round(r * r)} d`) : num(r, 2) + 'd');
  const tag = f => (s, b) => { const a = f(s), z = f(b); return abs(a) < .005 ? '지워짐' : abs(z) < .005 || a * z < 0 || JSON.stringify(s) === JSON.stringify(b) ? '' : times(a / z); };

  /* ── 두 장면이 같이 쓰는 그림 ── */
  const board = (g, w, h, m) => {
    const {A, small} = m, b = {x0: A.x0 + (small ? 6 : 4), y0: A.y0 - (small ? 2 : 0), x1: w - (small ? 6 : 24), y1: h - (small ? 7 : 18)};
    pen.fade(g, 0, 0, w, h, '#e6dff6', '#f6f3fd');
    pen.box(g, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, small ? 10 : 16, 'rgba(255,255,255,.86)');
    return b;
  };
  const charge = (g, x, y, r, q, a = 1) => {
    g.save();
    g.globalAlpha = a;
    g.shadowColor = 'rgba(50,30,90,.32)';
    g.shadowBlur = 7;
    g.shadowOffsetY = 2.5;
    pen.dot(g, x, y, r, tone(q));
    g.restore();
    pen.ball(g, x, y, r, q > 0 ? '#e27a26' : '#3a78d8', a);
    pen.text(g, q > 0 ? '+' : '−', x, y + r * .06, r * 1.55, {c: '#fff', halo: 0, w: 600});
  };
  const spot = (g, x, y, r) => { pen.dot(g, x, y, r, '#fff'); g.strokeStyle = C.ink; g.lineWidth = r * .5; g.stroke(); };
  const clip = (g, b, small) => { g.beginPath(); g.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, small ? 10 : 16); g.clip(); };
  /* 장면의 자리: 단계마다 보여 줄 범위가 달라지면 부드럽게 옮겨 간다 */
  const settle = (m, T, snap = m.task) => {
    const q = m.mem, k = m.w + '×' + m.h;
    q.T = T;
    if (!q.V || q.k !== k || still || snap) { q.V = {...T}; q.k = k; }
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
  /* 문제를 맞히면 움직임을 처음부터 보여 준다 */
  const again = m => { m.t = 0; m.mem.own = 0; };
  /* 전하 c 하나만 있을 때 (x, y) 에 가만히 놓은 +1 C 이 지나는 자리. 힘은 1/r² 그대로이고 .8d 만큼 가면 멈춰 세운다 */
  const paths = {};
  const free = (c, x, y) => {
    const id = [c.q, ...c.at, x, y].join();
    if (paths[id]) return paths[id];
    const p = [[x, y]], h = 1 / 240, x0 = x, y0 = y;
    let u = 0, v = 0, on = true;
    for (let i = 1; i <= 480; i++) {
      if (on) { const e = one(c, [x, y], 1.5); u += e[0] * h; v += e[1] * h; x += u * h; y += v * h; on = hypot(x - x0, y - y0) < .8 && hypot(x - c.at[0], y - c.at[1]) > .34; }
      if (i % 4 === 0) p.push([x, y]);
    }
    return (paths[id] = p);
  };

  /* ── 1. 평면 ── */
  const S0 = {x: 1, q: 0, by: 0, ax: -1, ay: 0, px: 0, py: 1};
  /* qb: B 의 부호를 바꾸는 도중의 전하량 */
  const pair = s => [{q: 1, at: [s.ax, s.ay], n: 'A'}, {q: s.qb ?? (s.q ? 1 : -1), at: [s.x, s.by], n: 'B'}];
  const E = s => pair(s).map(c => one(c, [s.px, s.py], 2)), EX = s => E(s)[0][0] + E(s)[1][0], EY = s => E(s)[0][1] + E(s)[1][1], ES = s => hypot(EX(s), EY(s));
  const rB = s => max(.3, hypot(s.px - s.x, s.py - s.by)), EB = s => len(E(s)[1]);
  const adds = i => s => { const [a, b] = E(s).map(v => v[i]); return `${tint(PLUST, num(a, 2))} ${b < -.005 ? '−' : '+'} ${tint(toneT(s.q ? 1 : -1), num(abs(b), 2))}`; };
  /* 문제의 배치 */
  const PRE = {
    sq: {k: .95, box: [-3, 3, -2.75, 2.75], P: 'O', nm: [1, -1], off: 1},
    t345: {k: 1.1, box: [-3.9, 3.9, -1.15, 6.7], P: 'P', at: ['(−3d, 0)', '(3d, 0)']},
    chal: {k: .42, box: [-2.4, 4.2, -2.1, 4.9], P: 'O', nm: [-1, -1], at: ['+27q', '+64q']},
    chalC: {k: .42, box: [-2.4, 4.2, -2.1, 4.9], P: 'O', nm: [-1, -1], at: ['+27q', '+64q', '−125q']},
  };
  const set = (m, s = m.s) => {
    const {ui} = m, p = ui.pre && PRE[ui.pre];
    if (p) { const z = M.PRESETS[ui.pre], c = z.charges.map((c, i) => ({...c, n: c.id, t: p.at && p.at[i]})); return {c, P: z.P, E: c.map(c => one(c, z.P, z.r0 ** 2)), k: p.k, box: p.box, name: p.P, nm: p.nm, off: p.off}; }
    const c = pair(s), v = E(s), top = max(...v.map(len), ES(s));
    return {c, P: [s.px, s.py], E: v, k: (ui.K || 1) * (ui.K ? 1 : min(1, 1.75 / top)), cut: !ui.K && top > 1.8, box: ui.box || [-1.75, 2, -.6, 2.15], name: 'P'};
  };
  const place = (m, box, b) => {
    const p = m.small ? 6 : 14, x0 = b.x0 + p, x1 = b.x1 - p - (m.ui.tab && !m.small ? 232 : 0), y0 = b.y0 + p, y1 = b.y1 - p, U = min((x1 - x0) / (box[1] - box[0]), (y1 - y0) / (box[3] - box[2]));
    return {U, ox: (x0 + x1) / 2 - U * (box[0] + box[1]) / 2, oy: (y0 + y1) / 2 + U * (box[2] + box[3]) / 2};
  };
  const flat = {
    k: '평면', nick: '평면에 놓인 두 전하', s: S0, b: S0, act: 'x', cols: '1fr 1fr 1.1fr 1.05fr',
    n: {
      x: {i: 1, at: [0, 0], n: 'B의 가로 자리', u: 'd', d: 1, min: .2, max: 3, step: .1, c: C.ink},
      q: {i: 1, at: [0, 1], n: 'B의 전하', opts: ['−q', '+q'], c: C.ink},
      B: {at: [1, 0], n: 'B가 만든 전기장', u: 'E₀', d: 2, c: NEG, col: s => toneT(s.q ? 1 : -1), f: EB, hi: s => min(6, max(2.2, EB(s) * 1.15)), e: s => `kq ÷ (${dist(rB(s))})²`},
      X: {at: [2, 0], n: '가로끼리 더하면', u: 'E₀', d: 2, c: SUM, f: EX, tag: tag(EX), e: adds(0)},
      Y: {at: [2, 1], n: '세로끼리 더하면', u: 'E₀', d: 2, c: SUM, f: EY, tag: tag(EY), e: adds(1)},
      E: {at: [3, .5], n: 'P의 전기장', u: 'E₀', d: 2, c: SUM, f: ES, e: s => rt(`${num(abs(EX(s)), 2)}² + ${num(abs(EY(s)), 2)}²`)},
    },
    l: [['x', 'B', '가까울수록 세게'], ['B', 'X'], ['B', 'Y'], ['q', 'Y', '밀거나 당기거나'], ['q', 'X'], ['X', 'E'], ['Y', 'E']],
    claim({s}) {
      const x = EX(s), y = EY(s);
      if (ES(s) < .005) return '모두 지워져서<br>전기장이 0이에요';
      if (abs(y) < .005) return `세로는 지워지고<br>가로만 ${num(abs(x), 2)}E₀ 남았어요`;
      if (abs(x) < .005) return `가로는 지워지고<br>세로만 ${num(abs(y), 2)}E₀ 남았어요`;
      return `가로 ${num(x, 2)}, 세로 ${num(y, 2)},<br>합치면 ${num(ES(s), 2)}E₀이에요`;
    },
    enter(m) { m.mem.t = m.mem.t || 0; m.mem.own = 0; },
    /* 막대나 전하를 직접 움직이면 저절로 바뀌던 값은 멈추고 그 값을 따른다 */
    touch(m) { m.mem.own = 1; if (m.ui.k) m.t = 0; },
    steps: [
      {
        k: '예상', h: 'P에서 두 전기장을 합치면<br>얼마일까요?', p: 'A는 +q, B는 −q예요. P까지의 거리가 같아서 하나씩 재면 둘 다 E₀이에요. 먼저 골라 보세요.',
        s: S0, show: [], fix: 1, ui: {r: 1, ask: 1}, ask: ['2E₀', '서로 지워져 0', '그 사이 어딘가'], ok: 2,
        a: {
          h: '2E₀이 아니라<br>1.41E₀이 돼요', show: ['E'], ui: {a: 1, sum: 1, fan: 1},
          p: ['세기만 더하면 2E₀이지요. 그런데 두 화살표가 비스듬히 벌어져 있어서 1.41E₀이에요.', '부호가 반대라 지워질 것 같지요. 그런데 두 화살표가 반대쪽이 아니라 비스듬히 벌어져 있어요.', '맞아요. 두 화살표가 비스듬히 벌어져 있어서 1.41E₀이에요. 방향은 오른쪽이에요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '방향', h: '+q는 밀어내고<br>−q는 끌어당겨요', p: 'P에 +1 C을 놓았다고 생각해 보세요. 밀리는 쪽이 <b>전기장의 방향</b>이에요. 전하마다 화살표를 하나씩 따로 그려요.',
        s: S0, show: ['B'], lit: ['q', 'B'], act: 'q', ui: {a: 1, test: 1, flow: 1},
      },
      {
        k: '세기', h: '거리가 √2배면<br>세기는 절반이에요', p: '세기는 거리의 제곱에 반비례해요. √2를 두 번 곱하면 2라서, d에서 2E₀이던 것이 √2 d에서는 E₀이 돼요.',
        s: S0, show: ['B'], lit: ['x', 'B'], ui: {near: 1, box: [-1.5, 2.5, -.6, 2.15]},
      },
      {
        k: '나누기', h: '가로는 가로끼리,<br>세로는 세로끼리 더해요', p: '비스듬한 화살표 하나는 가로 0.71과 세로 0.71로 나뉘어요. 세로는 위와 아래로 반대라 지워지고, 가로만 두 번 더해져요.',
        s: S0, show: ['B', 'X', 'Y'], lit: ['B', 'X', 'Y'], ui: {a: 1, comp: 1, tab: 1},
      },
      {
        k: '합치기', h: '가로 1.41, 세로 0,<br>그래서 오른쪽으로 1.41E₀', p: 'B의 화살표를 A의 머리에 이어 붙여도 같은 곳에 닿아요. 정확한 값은 √2 E₀이에요.',
        s: S0, ui: {a: 1, chain: 1, sum: 1},
      },
      {
        k: '부호', h: 'B를 +q로 바꾸면<br>이번에는 가로가 지워져요', p: 'B의 화살표만 반대로 뒤집혀요. 세기는 그대로인데 합은 위쪽으로 90° 돌았어요. 문제를 풀 때도 <b>지워지는 쪽</b>부터 찾아보세요.',
        s: {...S0, q: 1}, act: 'q', ui: {a: 1, sum: 1, comp: 1, ghost: 1, flip: 1, box: [-1.75, 2, -.6, 2.95]},
      },
      {
        k: '하나만', h: 'B만 옮기면<br>B의 몫만 달라져요', p: '회색은 옮기기 전이에요. 합이 달라진 만큼과 B의 화살표가 달라진 만큼이 똑같아요. 움직이지 않은 A의 몫은 뺄 때 지워져요.',
        s: {...S0, x: 2}, show: ['B', 'X', 'Y', 'E'], lit: ['x', 'B', 'E'], ui: {a: 1, sum: 1, move: 1, box: [-1.4, 2.4, -.5, 2]},
      },
      {
        k: '바꿔 보기', free: 1, h: m => flat.claim(m), p: '전하와 P를 끌어 보세요. 회색은 처음 배치예요. 가로 몫은 <b>E<sub>x</sub> = kqΔx/r³</b>, 방향은 <b>tan θ = E<sub>y</sub>/E<sub>x</sub></b>예요.',
        s: {...S0, x: 1.6}, ui: {a: 1, sum: 1, ghost: 1, r: 1, k: 1, hook: 1, box: [-3.05, 3.05, -.62, 2.62]},
      },
      {
        k: '문제', tasks: [
          {
            h: 'P의 전기장이 똑바로<br>오른쪽을 보게 B를 옮겨 보세요', p: 'A는 +q이고 (−2d, 0)에, P는 (0, d)에 있어요. B는 −q예요. 자리를 맞추고 확인을 눌러 보세요.',
            s: {...S0, ax: -2, x: .8}, b: {...S0, ax: -2, x: .8}, show: [], fix: ['q'], ui: {a: 1, K: 1.05, box: [-2.5, 3.1, -.75, 2]}, btn: '확인', ok: ({s}) => abs(s.x - 2) < .01, after: {sum: 1, r: 1, hook: 1}, then: again,
            yes: '맞았어요. A의 정확히 맞은편이에요', yp: '두 거리가 같아야 위로 가는 몫과 아래로 가는 몫이 똑같아서 지워져요. 그러면 가로만 남아요.',
            no: ({s}) => (s.x > 2 ? 'B가 멀어서 아래로 당기는 몫이 약해요. 전기장이 아직 위로 기울어 있어요.' : 'B가 가까워서 아래로 당기는 몫이 너무 세요. 전기장이 아래로 기울어요.'),
          },
          {
            h: '정사각형의 가운데 O에서<br>전기장은 어느 쪽, 얼마일까요?', p: 'A, B, C에는 +q, D에는 −q가 있어요. 한 전하가 O에 만드는 세기는 E₀이에요.',
            s: S0, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 'sq'}, after: {a: 1, sum: 1, facing: 1}, then: again, ask: ['0이다', 'B 쪽으로 2E₀', 'D 쪽으로 2E₀', '4E₀'], ok: 2,
            yes: '맞았어요. D 쪽으로 2E₀이에요', yp: '마주 보는 A와 C는 서로 지워요. B는 D 쪽으로 밀고, D의 −q도 D 쪽으로 끌어당겨서 E₀이 두 번 더해져요.',
            why: ['A와 C는 서로 지워져요. B와 D도 지워질까요? D는 −q예요.', 'B는 +q라서 자기한테서 밀어내요. 어느 쪽으로 밀리는지 다시 보세요.', '', '세기만 네 번 더했어요. A와 C는 서로 반대쪽으로 밀어요.'],
          },
          {
            h: '양쪽 3d에 같은 +Q가 있어요.<br>높이 4d인 P의 전기장은?', p: '한 전하가 P에 만드는 세기는 E₀이에요.',
            s: S0, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 't345'}, after: {a: 1, sum: 1, tab: 1, r: 1, hook: 1}, then: again, ask: ['1.2E₀', '1.6E₀', '2E₀'], ok: 1,
            yes: '맞았어요. 위쪽으로 1.6E₀이에요', yp: '거리가 5d라서 화살표 하나가 가로 0.6, 세로 0.8로 나뉘어요. 가로는 지워지고 세로만 두 번 더해져요.',
            why: ['가로 0.6을 두 번 더한 값이에요. 두 가로는 서로 반대쪽이에요.', '', '세기만 더한 값이에요. 두 화살표는 같은 쪽을 보지 않아요.'],
          },
          {
            h: 'C에 전하를 놓아<br>O의 전기장을 0으로 만들려면?', p: 'A(3d, 0)에 +27q, B(0, 4d)에 +64q가 있어요. C는 (3d, 4d)예요.',
            s: S0, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 'chal', hole: [3, 4]}, after: {pre: 'chalC', hole: 0, a: 1, chain: 2}, then: again, ask: ['+125q', '−125q', '−91q', '−5q'], ok: 1,
            yes: '맞았어요. −125q예요', yp: 'A는 27 ÷ 3² = 3, B는 64 ÷ 4² = 4라서 합은 5kq/d²이에요. C는 5d 떨어져 있으니 5 × 5² = 125가 필요하고, 끌어당겨야 하니 음전하예요.',
            why: ['A와 B의 합은 C에서 멀어지는 쪽이에요. +q를 놓으면 그쪽으로 더 밀어요.', '', '두 전하를 그냥 더했어요. 거리가 달라서 O에 만드는 세기부터 구해야 해요.', '5는 O에 필요한 세기예요. C까지의 거리 5d도 세어야 해요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {V} = m.mem, {s} = m;
      return V && m.ui.k ? [['P', s.px, s.py], ['A', s.ax, s.ay], ['B', s.x, s.by]].map(([id, x, y]) => ({id, x: V.ox + x * V.U, y: V.oy - y * V.U, r: m.small ? 30 : 34})) : [];
    },
    pull(m, id, x, y) {
      const {V} = m.mem, {s} = m, at = v => { const a = round(v * 10) / 10; return abs(v - round(v)) < .11 ? round(v) : a; };
      let a = at((x - V.ox) / V.U), b = clamp(at((V.oy - y) / V.U), -.4, 2.5);
      a = id === 'A' ? clamp(a, -3, -.2) : id === 'B' ? clamp(a, .2, 3) : clamp(a, -2.8, 2.8);
      const to = id === 'A' ? {ax: a, ay: b} : id === 'B' ? {x: a, by: b} : {px: a, py: b}, z = {...s, ...to};
      if (hypot(z.px - z.ax, z.py - z.ay) < .55 || hypot(z.px - z.x, z.py - z.by) < .55) return;
      m.mem.own = 1;
      m.t = 0;
      m.set(to, id === 'B' ? 'x' : m.act === 'q' ? 'x' : undefined);
    },
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; glide(m, e); },
    draw(g, w, h, m) { g.save(); this.scene(g, w, h, m); g.restore(); },
    scene(g, w, h, m) {
      const {ui, small, fs} = m, T = m.t, own = still || m.mem.own, s = {...m.s};
      /* 하나만: B 가 처음 자리에서 옮긴 자리로 간다. 부호: B 의 전하가 −q 에서 0 을 지나 +q 가 된다 */
      if (ui.move && !own) s.x = key(T, [[0, 1], [1, 1], [3.2, s.x], [7.4, s.x], [8.4, 1]]);
      if (ui.flip && !own) s.qb = key(T, [[0, -1], [1.1, -1], [3.3, 1], [7.5, 1], [8.5, -1]]);
      const b = board(g, w, h, m), D = set(m, s), V = settle(m, place(m, D.box, b)), {U} = V, X = x => V.ox + x * U, Y = y => V.oy - y * U;
      const [px, py] = D.P, a0 = small ? 4.5 : 7, K = D.k * U, R = small ? 11 : 17, tip = (v, p = [0, 0]) => [X(px) + (v[0] + p[0]) * K, Y(py) - (v[1] + p[1]) * K];
      /* 답: 두 화살표가 나란하면 2E₀, 벌어질수록 합이 짧아진다 */
      const open = ui.fan && !still ? key(T, [[0, 0], [1.4, 0], [3.4, 1], [7.4, 1], [8.4, 0]]) : 1, apart = (1 - open) * (small ? 13 : 22);
      if (open < 1) D.E = D.E.map((v, i) => { const a = atan2(v[1], v[0]) * open; return [cos(a), sin(a), 0].map(z => z * len(v)); });
      const ray = (v, c, W = a0, p = [0, 0]) => pen.arrow(g, ...tip([0, 0], p), ...tip(v, p), c, W);
      /* 모눈: 한 칸이 d */
      clip(g, b, small);
      for (let i = Math.ceil((b.x0 - V.ox) / U); X(i) < b.x1; i++) pen.line(g, [[X(i), b.y0], [X(i), b.y1]], i ? '#ece7f7' : '#d3c9ec', i ? 1.4 : 2);
      for (let i = Math.ceil((V.oy - b.y1) / U); Y(i) > b.y0; i++) pen.line(g, [[b.x0, Y(i)], [b.x1, Y(i)]], i ? '#ece7f7' : '#d3c9ec', i ? 1.4 : 2);
      const total = sum(D.E), way = v => { const L = len(v) || 1; return [v[0] / L, v[1] / L]; };
      /* 예상: 자 하나를 P 에 꽂고 돌리면 두 전하에 똑같이 닿는다 */
      if (ui.ask && !still) {
        const [[ax, ay], [bx, by]] = D.c.map(c => c.at), r = hypot(ax - px, ay - py), a = mix(atan2(ay - py, ax - px), atan2(by - py, bx - px), key(T, [[0, 0], [1.2, 0], [3, 1], [4.4, 1], [6.2, 0]])), L = r * U - R - 3;
        pen.line(g, [[X(px), Y(py)], [X(px) + cos(a) * L, Y(py) - sin(a) * L]], 'rgba(160,58,148,.55)', small ? 3 : 4.5);
      }
      /* 거리 */
      if (ui.r || ui.flow || ui.near) D.c.forEach((c, i) => {
        if (ui.near && i) return;
        const [x, y] = c.at, a = way([px - x, py - y]);
        pen.line(g, [[X(x) + a[0] * R, Y(y) - a[1] * R], [X(px) - a[0] * 8, Y(py) + a[1] * 8]], 'rgba(86,100,114,.5)', small ? 1.5 : 2, [5, 5]);
        if (ui.r || ui.near) pen.text(g, dist(hypot(px - x, py - y)), mix(X(x), X(px), .4) + (x < px ? -1 : 1) * (small ? 14 : 22), mix(Y(y), Y(py), .4) - (small ? 2 : 4), fs, {c: '#4a5865'});
      });
      /* 전하 바로 옆이면 얼마나 센지: 가운데 자리와 견주기 */
      if (ui.near) {
        const v = one(D.c[0], [0, 0], 2);
        pen.line(g, [[X(-1) + R, Y(0)], [X(0) - 8, Y(0)]], 'rgba(86,100,114,.5)', 2, [5, 5]);
        pen.arrow(g, X(0), Y(0), X(0) + v[0] * K, Y(0), PLUS, a0);
        spot(g, X(0), Y(0), small ? 5 : 7);
        pen.text(g, 'd', X(-.5), Y(0) + (small ? 13 : 20), fs, {c: '#4a5865'});
      }
      if (ui.ghost && !m.task) {
        const v = sum(E(m.b)), k = ui.k ? K : K;
        if (hypot(v[0] - total[0], v[1] - total[1]) > .02 && s.px === m.b.px && s.py === m.b.py) { ray(v, 'rgba(120,132,144,.55)', a0 + 1); if (!small || !ui.k) pen.text(g, '처음', ...((q) => [q[0], q[1] + (small ? 13 : 19)])(tip(v)), fs - 1, {c: C.soft}); }
      }
      /* 재는 점이 d 에서 √2 d 로 옮겨 가는 동안 화살표가 거리의 제곱으로 짧아진다 */
      const far = ui.near && !still ? key(T, [[0, 0], [1.1, 0], [3.4, 1], [7.4, 1], [8.3, 0]]) : 1;
      if (far < .985) return this.balls(g, m, D, X, Y, R, () => {
        pen.chip(g, '2E₀', X(0) + 2 * K - (small ? 6 : 10), Y(0) - (small ? 17 : 26), fs, {c: PLUST});
        if (far < .02) return;
        const q = [0, far * py], v = one(D.c[0], q, 2), x = X(0) + v[0] * K, y = Y(q[1]) - v[1] * K;
        pen.line(g, [[X(-1) + R, Y(0)], [X(0), Y(q[1])]], 'rgba(217,100,12,.4)', 2, [5, 5]);
        pen.arrow(g, X(0), Y(q[1]), x, y, PLUS, a0);
        spot(g, X(0), Y(q[1]), small ? 5 : 7);
        if (far > .27) pen.chip(g, E0(len(v)), x + 6, y - 12, fs, {al: 'left', c: PLUST});
      });
      if (ui.near) return this.balls(g, m, D, X, Y, R, () => { ray(D.E[0], PLUS); pen.chip(g, 'E₀', tip(D.E[0])[0] + 6, tip(D.E[0])[1] - 12, fs, {al: 'left', c: PLUST}); pen.chip(g, '2E₀', X(0) + 2 * K - (small ? 6 : 10), Y(0) - (small ? 17 : 26), fs, {c: PLUST}); });
      /* 하나만 옮기기: 옮기기 전과 뒤, 그리고 차 */
      if (ui.move) {
        const old = E(S0), so = sum(old), c = 'rgba(120,132,144,.6)', d = C.green;
        ray(old[1], c, a0);
        ray(so, c, a0 + 1);
        g.save();
        g.globalAlpha = .3;
        charge(g, X(1), Y(0), R, -1, .5);
        g.restore();
        const way1 = Math.sign(s.x - 1) || 1, gap = (R + 5) * way1;
        if ((X(s.x) - X(1)) * way1 > R * 2 + 14) pen.arrow(g, X(1) + gap, Y(0), X(s.x) - gap, Y(0), GHOST, small ? 3 : 4);
        this.balls(g, m, D, X, Y, R, () => {
          ray(D.E[0], PLUS);
          ray(D.E[1], tone(D.c[1].q));
          ray(total, SUM, a0 + 2);
          const far = len(M.sub(D.E[1], old[1])) * K;
          if (own || far > 3) {
            pen.arrow(g, ...tip(old[1]), ...tip(D.E[1]), d, small ? 3.4 : 5);
            pen.arrow(g, ...tip(so), ...tip(total), d, small ? 3.4 : 5);
          }
          if (own || far > (small ? 26 : 46)) {
            pen.text(g, '차', tip(old[1])[0] + (small ? 11 : 17), mix(tip(old[1])[1], tip(D.E[1])[1], .4), fs, {c: d, w: 600});
            pen.text(g, '똑같은 차', tip(so)[0] + (small ? 9 : 14), mix(tip(so)[1], tip(total)[1], .5), fs, {c: d, w: 600, al: 'left'});
          }
        });
        return;
      }
      /* 가로와 세로로 나누기 */
      const parts = ui.tab && !still ? key(T, [[0, 0], [1, 0], [2.2, 1], [8.2, 1], [9, 0]]) : 1, lost = ui.tab && !still ? key(T, [[0, 0], [3.4, 0], [4.4, 1], [8.2, 1], [9, 0]]) : 0;
      const split = () => {
        const k = still ? 1 : ui.tab ? parts : clamp((T - .2) / .7, 0, 1), used = [[0, 0], [0, 0]], none = [0, 1].map(a => (abs(total[a]) < .01 ? 1 - .86 * lost : 1));
        if (k < .02) return;
        D.E.forEach((v, i) => {
          const [x, y] = tip(v), c = tone(D.c[i].q);
          pen.line(g, [[x, y], [x, Y(py)]], c, 1.6, [4, 4]);
          pen.line(g, [[x, y], [X(px), y]], c, 1.6, [4, 4]);
          for (const a of [0, 1]) {
            if (abs(v[a]) < .01) continue;
            const z = v[a] > 0 ? 1 : 0, from = used[a][z] * (v[a] > 0 ? 1 : -1), p = a ? [0, from] : [from, 0], d = a ? [0, v[a] * k] : [v[a] * k, 0];
            g.save();
            g.globalAlpha = none[a];
            ray(d, c, a0, p);
            g.restore();
            used[a][z] += abs(v[a]) * k;
          }
        });
      };
      this.balls(g, m, D, X, Y, R, () => {
        /* 이어 붙이기: link[i] 는 화살표 i 가 앞 화살표의 머리까지 옮겨 간 정도, whole 은 합이 그려진 정도 */
        const two = ui.chain === 1, rest = i => sum(D.E.slice(0, i).concat([[0, 0, 0]]));
        const link = !ui.chain ? [] : still ? [0, 1, 1] : two ? [key(T, [[0, 0], [6.8, 0], [8, 1], [11.4, 1], [12.2, 0]]), key(T, [[0, 0], [.8, 0], [2, 1], [5.4, 1], [6.2, 0], [12.2, 0]])]
          : [0, key(T, [[0, 0], [1, 0], [2, 1], [7.6, 1], [8.4, 0]]), key(T, [[0, 0], [2.4, 0], [3.6, 1], [7.6, 1], [8.4, 0]])];
        const whole = two && !still ? key(T, [[0, 0], [2, 0], [2.7, 1], [5.4, 1], [6.1, 0], [8, 0], [8.7, 1], [11.4, 1], [12.1, 0], [12.2, 0]]) : 1;
        /* 마주 보는 A 와 C 는 서로 지워지고, D 의 화살표를 B 의 머리에 잇는다 */
        const pale = ui.facing && !still ? key(T, [[0, 0], [1.2, 0], [2.2, 1], [7.8, 1], [8.7, 0]]) : 0, next = ui.facing && !still ? key(T, [[0, 0], [2.5, 0], [3.6, 1], [7.8, 1], [8.7, 0]]) : 0;
        /* 지금 값에서 B 의 화살표를 A 의 머리로 옮겨 보면 합의 끝에 닿는다 */
        const hook = ui.hook && ui.sum && !still && !m.hold && !m.tw ? key(T, [[0, 0], [1.4, 0], [2.8, 1], [6.6, 1], [7.6, 0]]) : 0;
        /* 방향: A 만 있을 때와 B 만 있을 때를 번갈아 보여 준다. 그동안 다른 쪽은 흐리게 */
        const turn = ui.test && !still ? floor(T % 8 / 4) : -1, tw = T % 4, dim = i => (turn < 0 || turn === i ? 1 : 1 - .74 * clamp(min(tw / .5, (4 - tw) / .5), 0, 1));
        if (ui.a) D.E.forEach((v, i) => {
          g.save();
          g.globalAlpha = ui.comp ? mix(1, .42, parts) : link[i] > 0 || (hook > .01 && i) ? .3 : ui.facing && !(i % 2) ? 1 - .85 * pale : dim(i);
          if (apart) pen.arrow(g, X(px), Y(py) + (i ? 1 : -1) * apart, tip(v)[0], tip(v)[1] + (i ? 1 : -1) * apart, tone(D.c[i].q), a0);
          else ray(v, tone(D.c[i].q), a0, i === 3 && ui.facing ? D.E[1].map(z => z * next) : [0, 0]);
          g.restore();
        });
        if (ui.comp) split();
        if (ui.chain) D.E.forEach((v, i) => { if (link[i] > 0) ray(v, tone(D.c[i].q), a0, (two && !i ? D.E[1] : rest(i)).map(z => z * link[i])); });
        if (hook > .01) ray(D.E[1], tone(D.c[1].q), a0, D.E[0].map(z => z * hook));
        if (ui.sum && len(total) > .01 && whole < 1) { if (whole > .02) ray(total.map(z => z * whole), SUM, a0 + 2.5); } else if (ui.sum && len(total) > .01) {
          const u = way(total), o = D.off ? (small ? 9 : 15) : 0, dx = -u[1] * o, dy = -u[0] * o, [ax, ay] = tip([0, 0]), [ex, ey] = tip(total), x = ex + dx, y = ey + dy;
          pen.arrow(g, ax + dx, ay + dy, x, y, SUM, a0 + 2.5);
          const t = open < .03 ? '같은 쪽이면 2E₀' : E0(len(total)), z = small ? 9 : 15;
          if (ui.chain) pen.chip(g, t, x + z, y, fs + (small ? 0 : 2), {c: SUM, W: w, al: 'left'});
          else if (D.off) pen.chip(g, t, (ax + x) / 2 + z, (ay + y) / 2 + z * 1.8, fs + (small ? 0 : 2), {c: SUM, W: w, al: 'left'});
          else if (ui.hook && !u.some(isNaN) && abs(u[0]) > .5) pen.chip(g, t, x + (u[0] > 0 ? 1 : -1) * z, y - u[1] * z, fs + (small ? 0 : 2), {c: SUM, W: w, al: u[0] > 0 ? 'left' : 'right'});
          else pen.chip(g, t, x + u[0] * z, y - u[1] * z * 1.7 - clamp((.32 - abs(u[1])) / .12, 0, 1) * z * 1.7 - (1 - open) * (small ? 22 : 18), fs + (small ? 0 : 2), {c: SUM, W: w});
        }
        if (ui.chain === 2 && link[2] > .985) pen.chip(g, '합은 0', X(px) + (small ? 12 : 20), Y(py) + (small ? 14 : 24), fs, {c: SUM, al: 'left'});
        /* 화살표 이름 */
        if (ui.a && !ui.comp && !ui.k && !m.task) D.E.forEach((v, i) => { const [x, y] = tip(v), u = way(v); g.save(); g.globalAlpha = dim(i); pen.text(g, ui.test ? `${D.c[i].n}가 ${D.c[i].q > 0 ? '밀어요' : '당겨요'}` : `${D.c[i].n}의 E₀`, x + u[0] * (small ? 10 : 16) + (ui.test ? Math.sign(u[0]) * (small ? 6 : 12) : 0), y + (i ? 1 : -1) * apart - (small && u[1] < 0 ? 3 : u[1] * (small ? 8 : 12)) - (ui.test ? u[1] * -(small ? 9 : 16) : 0), fs, {c: toneT(D.c[i].q), w: 600, al: u[0] > 0 ? 'left' : 'right'}); g.restore(); });
        /* 놓은 +1 C 이 힘을 받아 움직인다 */
        if (turn >= 0) {
          const L = free(D.c[turn], px, py), n = clamp(round((tw - .9) * 60), 0, L.length - 1), f = clamp(min(tw / .35, (4 - tw) / .35), 0, 1), q = L[n], [x, y] = [X(q[0]), Y(q[1])], c = `rgba(194,85,20,${.5 * f})`;
          if (n > 6) pen.line(g, [[X(px), Y(py)], [x, y]], c, small ? 2.4 : 3.4, [6, 5]);
          spot(g, X(px), Y(py), small ? 4 : 5.5);
          g.save();
          g.globalAlpha = f;
          pen.ball(g, x, y, small ? 8 : 12, '#f0a463');
          pen.text(g, '+1 C', x - (small ? 14 : 20), y, fs, {al: 'right', c: PLUST, w: 600});
          g.restore();
        }
      });
      if (ui.ask) pen.text(g, '?', X(px), Y(py) - (small ? 24 : 40), small ? 28 : 46, {c: SUM, w: 600});
      if (ui.hole) {
        const [x, y] = ui.hole;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.arc(X(x), Y(y), R, 0, 7);
        g.strokeStyle = C.soft;
        g.lineWidth = 2;
        g.stroke();
        g.setLineDash([]);
        pen.text(g, '?', X(x), Y(y) + 1, fs + 3, {halo: 0, w: 600});
        pen.text(g, 'C', X(x) - R - (small ? 8 : 12), Y(y), fs, {w: 600});
      }
      /* 성분표: 줄은 전하, 칸은 가로와 세로 */
      if (ui.tab && !small) {
        const W = 214, H = 34, x = b.x1 - W - 18, L = [...D.c.map((c, i) => [c.n, D.E[i], toneT(c.q)]), ['합', total, SUM]], y = b.y0 + 24;
        pen.box(g, x, y, W, H * (L.length + 1) + 8, 10, '#fff');
        g.strokeStyle = '#d9d1ee';
        g.lineWidth = 1.6;
        g.stroke();
        ['', '가로', '세로'].forEach((n, i) => pen.text(g, n, x + [28, 94, 170][i], y + 21, 15, {halo: 0, c: C.soft}));
        L.forEach(([n, v, c], i) => {
          const z = y + H * (i + 1) + 21, last = i === L.length - 1;
          if (last) pen.line(g, [[x + 12, z - 18], [x + W - 12, z - 18]], '#8b97a2', 1.6);
          pen.text(g, n, x + 28, z, 16, {halo: 0, c, w: 600});
          [0, 1].forEach(a => pen.text(g, num(v[a], 2), x + [94, 170][a], z, 16, {halo: 0, c, w: last ? 600 : 500}));
        });
      }
      if (ui.k) {
        if (!m.used) pen.chip(g, '전하와 P를 끌어 보세요', (b.x0 + b.x1) / 2, b.y0 + (small ? 15 : 22), fs, {c: C.ink, W: w});
        else if (D.cut) pen.text(g, '화살표를 줄여서 그렸어요', b.x1 - 12, b.y0 + (small ? 13 : 20), small ? 13 : 14, {al: 'right', c: C.soft});
      }
      if (!small && !ui.pre && !ui.tab) pen.text(g, '모눈 한 칸은 d', b.x1 - 14, b.y1 - 14, 14, {al: 'right', c: C.soft, halo: 0});
    },
    /* 전하 → 화살표 → P 차례로 */
    balls(g, m, D, X, Y, R, mid) {
      const {ui, small, fs} = m, [px, py] = D.P;
      D.c.forEach(c => {
        if (ui.near && c.n === 'B') return;
        const [x, y] = c.at, on = ui.k && (m.hot === c.n || m.hold === c.n);
        if (on) pen.dot(g, X(x), Y(y), R + 7, 'rgba(125,87,194,.22)');
        /* 부호를 바꾸는 도중에는 전하량만큼 옅게 */
        charge(g, X(x), Y(y), R, c.q, abs(c.q) < 1 ? .3 + .7 * abs(c.q) : 1);
        const up = y > py + .5, t = c.t && !/^[(]/.test(c.t) ? `${c.n} ${c.t}` : c.t ? `${c.n} ${c.t}` : c.n;
        pen.text(g, t, X(x), Y(y) + (up ? -1 : 1) * (R + (small ? 10 : 15)), fs, {c: '#3c4a56', w: 600});
      });
      mid();
      if (ui.k && (m.hot === 'P' || m.hold === 'P')) pen.dot(g, X(px), Y(py), small ? 14 : 18, 'rgba(125,87,194,.22)');
      if (ui.test && !still) return;
      if (ui.test) { pen.ball(g, X(px), Y(py), small ? 8 : 12, '#f0a463'); pen.text(g, '+1 C', X(px) - (small ? 14 : 20), Y(py), fs, {al: 'right', c: PLUST, w: 600}); } else {
        spot(g, X(px), Y(py), small ? 5 : 7);
        const [i, j] = D.nm || (ui.near ? [-1, -1] : [-1, 1]);
        pen.text(g, D.name, X(px) + i * (small ? 12 : 18), Y(py) + j * (small ? 9 : 14), fs + 1, {w: 600});
      }
    },
  };

  /* ── 2. 공간 ── */
  const four = s => [[2, 0, 0], [0, 2, 0], [-2, 0, 0], [0, -2, 0]].map((at, i) => ({q: i === 3 && s.q ? -1 : 1, at, n: 'ABCD'[i]}));
  const V3 = s => four(s).map(c => one(c, [0, 0, s.h], 5)), T3 = s => sum(V3(s)), E1 = s => 5 / (4 + s.h * s.h), H3 = s => hypot(T3(s)[0], T3(s)[1]), Z3 = s => T3(s)[2], up = s => E1(s) * s.h / sqrt(4 + s.h * s.h), side = s => E1(s) * 2 / sqrt(4 + s.h * s.h);
  const LOOK = {iso: [-28, 24], top: [0, 90], side: [-14, 4], cube: [250, 24], tet: [-20, 14]};
  const cubeN = {...M.PRESETS.cube, charges: M.PRESETS.cube.charges.map((c, i) => (i === 2 ? {...c, q: -1} : c))};
  /* 답을 고른 뒤 화살표를 차례로 이어 붙이는 정도: i 번째(0 은 제자리), 끝 */
  const link3 = (t, i, n) => (i ? key(t, [[0, 0], [.9 * i, 0], [.9 * i + .8, 1], [n * .9 + 5.2, 1], [n * .9 + 6, 0]]) : 0);
  const whole3 = (t, n) => key(t, [[0, 0], [n * .9, 0], [n * .9 + .7, 1], [n * .9 + 5.2, 1], [n * .9 + 5.9, 0], [n * .9 + 6, 0]]);
  const solid = (m, s = m.s) => {
    const {ui} = m;
    if (ui.pre) {
      const z = ui.pre === 'cubeN' ? cubeN : M.PRESETS[ui.pre], tet = ui.pre === 'tet', c = z.charges.map((c, i) => ({...c, n: '', q: i === 2 && s.qd != null ? s.qd : c.q}));
      return {c, P: z.P, E: c.map(c => one(c, z.P, z.r0 ** 2)), k: tet ? .75 : .95, mid: tet ? [0, 0, 2.05] : [1.35, 1.35, 1.45], size: tet ? 6.2 : 4.6, look: tet ? 'tet' : 'cube'};
    }
    const k = ui.look || 'iso';
    const far = ui.far;
    const c = four(s);
    if (s.qd != null) c[3].q = s.qd;
    return {c, P: [0, 0, s.h], E: c.map(c => one(c, [0, 0, s.h], 5)), k: far ? .8 : .95, mid: k === 'top' ? [0, 0, 0] : k === 'side' ? [0, 0, 1.35] : [0, 0, far ? 1.75 : 1], size: k === 'top' ? 5.6 : k === 'side' ? 3.8 : far ? 5.9 : 4.9, look: k};
  };
  const room = {
    k: '공간', nick: '공간에 놓인 네 전하', s: {h: 1, q: 0}, b: {h: 1, q: 0}, act: 'h', cols: '1fr 1.02fr 1.1fr 1.05fr',
    n: {
      h: {i: 1, at: [0, 0], n: 'P의 높이', u: 'd', d: 1, min: 0, max: 3, step: .1, c: C.ink},
      q: {i: 1, at: [0, 1], n: 'D의 전하', opts: ['+q', '−q'], c: C.ink},
      O: {at: [1, 0], n: '전하 하나의 세기', u: 'E₀', d: 2, c: PLUS, t: PLUST, f: E1, e: s => `kq ÷ (${dist(sqrt(4 + s.h * s.h))})²`},
      Z: {at: [2, 0], n: '위로 쌓인 몫', u: 'E₀', d: 2, c: SUM, f: Z3, tag: tag(Z3), e: s => (s.q ? `4 × ${tint(PLUST, num(up(s), 2))} − 2 × ${tint(NEG, num(up(s), 2))}` : `4 × ${tint(PLUST, num(up(s), 2))}`)},
      S: {at: [2, 1], n: '옆으로 남은 몫', u: 'E₀', d: 2, c: SUM, f: H3, tag: tag(H3), e: s => (s.q ? `${tint(PLUST, num(side(s), 2))} + ${tint(NEG, num(side(s), 2))}` : '마주 보는 것끼리 지워져요')},
      E: {at: [3, .5], n: 'P의 전기장', u: 'E₀', d: 2, c: SUM, f: s => len(T3(s)), e: s => rt(`${num(H3(s), 2)}² + ${num(abs(Z3(s)), 2)}²`)},
    },
    l: [['h', 'O', '멀수록 약하게'], ['O', 'Z'], ['O', 'S'], ['q', 'S', '밀거나 당기거나'], ['q', 'Z'], ['Z', 'E'], ['S', 'E']],
    claim({s}) {
      if (s.q) return `옆으로 ${num(H3(s), 2)}, 위로 ${num(Z3(s), 2)},<br>합치면 ${num(len(T3(s)), 2)}E₀이에요`;
      return s.h < .05 ? '네 전하의 한가운데에서는<br>모두 지워져 0이에요' : `높이 ${dist(s.h)}에서는<br>똑바로 위로 ${num(Z3(s), 2)}E₀이에요`;
    },
    enter(m, st) { const q = m.mem; q.t = q.t || 0; q.user = 0; q.own = 0; if (st.task) q.V = null; },
    /* 막대를 만지면 저절로 바뀌던 값은 멈추고 막대를 따른다 */
    touch(m) { m.mem.own = 1; if (m.ui.free) m.t = 0; },
    steps: [
      {
        k: '예상', h: '바닥에 +q가 넷 있어요. P에서<br>전기장은 어느 쪽일까요?', p: '네 전하는 모두 2d씩 떨어져 있고, P는 한가운데에서 d만큼 위에 있어요. 먼저 골라 보세요.',
        s: {h: 1, q: 0}, show: [], fix: 1, ui: {ask: 1}, ask: ['똑바로 위쪽', '서로 지워져 0', '한쪽 옆'], ok: 0,
        a: {
          h: '똑바로 위로<br>1.79E₀이 돼요', show: ['E'], ui: {a: 1, sum: 1, rot: 1, turn: 1},
          p: ['맞아요. 옆으로 가는 몫은 지워지고 위로 가는 몫만 남아요. 그림을 끌면 돌려 볼 수 있어요.', '마주 보고 있으니 지워질 것 같지요. 옆으로 가는 몫만 지워지고 위로 가는 몫은 남아요.', '네 전하가 똑같이 둘러싸고 있어서 한쪽으로 치우칠 까닭이 없어요. 위로 가는 몫만 남아요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '세기', h: '네 거리가 똑같으면<br>세기도 모두 똑같아요', p: '어느 전하에서든 옆으로 2d, 위로 d라서 거리는 √5\u00a0d예요. 이때의 세기를 E₀으로 세요. 화살표 넷은 방향만 달라요.',
        s: {h: 1, q: 0}, show: ['O'], lit: ['h', 'O'], ui: {a: 1, r: 1, rot: 1, reach: 1},
      },
      {
        k: '위에서', h: '위에서 내려다보면<br>마주 보는 것끼리 지워져요', p: 'A와 C, B와 D가 옆으로 미는 몫은 크기가 같고 방향이 반대예요. 그래서 옆으로는 아무것도 남지 않아요.',
        s: {h: 1, q: 0}, show: ['O', 'S'], lit: ['O', 'S'], ui: {a: 1, look: 'top', facing: 1},
      },
      {
        k: '옆에서', h: '옆에서 보면<br>위로 가는 몫이 쌓여요', p: '화살표 하나에서 위로 가는 몫은 1 ÷ √5인 0.45예요. 넷이 모두 위를 보니까 하나도 지워지지 않아요.',
        s: {h: 1, q: 0}, show: ['O', 'S', 'Z'], lit: ['O', 'Z'], ui: {a: 1, look: 'side', stack: 1},
      },
      {
        k: '합치기', h: '4 × 0.45, 그래서<br>위쪽으로 1.79E₀', p: '공간에서도 하는 일은 같아요. 가로, 세로, 높이로 나눠서 끼리끼리 더하면 돼요. 정확한 값은 4E₀\u00a0÷\u00a0√5예요.',
        s: {h: 1, q: 0}, ui: {a: 1, sum: 1, rot: 1, chain: 1},
      },
      {
        k: '부호', h: 'D만 −q로 바꾸면<br>D 쪽으로 크게 기울어요', p: 'A와 C는 여전히 위로 밀어요. B와 D는 위아래가 지워지고 옆으로 가는 몫이 더해져요. 합은 2E₀이에요.',
        s: {h: 1, q: 1}, act: 'q', ui: {a: 1, sum: 1, ghost: 1, rot: 1, flip: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => room.claim(m), p: '그림을 끌면 돌아가요. 높이와 D의 부호를 바꿔 보세요. 거리가 모두 같으면 세기는 전하량에만 비례해요.', s: {h: 2, q: 0}, ui: {a: 1, sum: 1, ghost: 1, rot: 1, r: 1, far: 1, chain: 2, free: 1}},
      {
        k: '문제', tasks: [
          {
            h: '전기장이 가장 센 높이를<br>찾아보세요', p: '전하 넷은 모두 +q예요. P를 위아래로 옮겨 맞추고 확인을 눌러 보세요.',
            s: {h: .3, q: 0}, b: {h: .3, q: 0}, show: [], fix: ['q'], ui: {a: 1, sum: 1, rot: 1, far: 1}, btn: '확인', ok: ({s}) => abs(s.h - 1.414) < .12, after: {peak: 1}, then: again,
            yes: '맞았어요. 1.4d쯤에서 가장 세요', yp: '낮으면 화살표가 옆으로 누워서 서로 지워지고, 높으면 전하에서 멀어져 약해져요. 그 사이 √2 d에서 가장 세요.',
            no: ({s}) => (s.h < 1.4 ? `${num(len(T3(s)), 2)}E₀이에요. 화살표가 아직 옆으로 많이 누워 있어요.` : `${num(len(T3(s)), 2)}E₀이에요. 네 전하에서 너무 멀어졌어요.`),
          },
          {
            h: '정육면체의 꼭짓점 P와<br>이웃한 세 꼭짓점에 +q가 있어요', p: '한 전하가 P에 만드는 세기는 E₀이에요. 셋을 합치면 얼마일까요? 그림을 끌어서 돌려 봐도 돼요.',
            s: {h: 1, q: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 'cube', rot: 1, turn: 1}, after: {a: 1, sum: 1, chain: 1, turn: 0}, then: again, ask: ['E₀', '√3 E₀', '3E₀'], ok: 1,
            yes: '맞았어요. √3 E₀이에요', yp: '세 화살표가 가로, 세로, 높이로 하나씩이라 겹치지 않아요. √(1² + 1² + 1²) = √3이고, 정육면체의 대각선 쪽을 향해요.',
            why: ['셋 가운데 하나의 세기예요. 서로 수직이라 지워지는 것이 없어요.', '', '세기만 세 번 더했어요. 세 화살표의 방향은 서로 수직이에요.'],
          },
          {
            h: '그 가운데 하나를 −q로 바꾸면<br>P의 전기장은 어떻게 될까요?', p: '아래쪽 전하 하나만 −q로 바꿔요. 크기는 그대로예요.',
            s: {h: 1, q: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 'cube', rot: 1, a: 1, sum: 1, turn: -.35}, after: {pre: 'cubeN', flip: 1, turn: 0}, then: again, ask: ['세기가 줄어든다', '방향만 바뀐다', '0이 된다'], ok: 1,
            yes: '맞았어요. 방향만 바뀌어요', yp: '높이 쪽 화살표만 아래로 뒤집혀요. 제곱해서 더하면 1² + 1² + 1²으로 똑같아서 세기는 그대로 √3 E₀이에요.',
            why: ['화살표 하나가 뒤집혀도 길이는 그대로예요. 세 방향을 제곱해서 더해 보세요.', '', '지워지려면 같은 직선 위에서 반대쪽을 봐야 해요. 셋은 서로 수직이에요.'],
          },
          {
            h: '정사면체의 꼭대기 P에서<br>전기장은 얼마일까요?', p: '바닥의 세 꼭짓점에 +q가 있어요. 한 전하가 P에 만드는 세기는 E₀이고, 그 가운데 위로 가는 몫은 0.82E₀이에요.',
            s: {h: 1, q: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {pre: 'tet', rot: 1, turn: 1}, after: {a: 1, sum: 1, chain: 1, turn: 0}, then: again, ask: ['0.82E₀', '2.45E₀', '3E₀'], ok: 1,
            yes: '맞았어요. 2.45E₀이에요', yp: '옆으로 가는 몫은 세 방향으로 고르게 벌어져서 모두 지워져요. 위로 가는 몫만 세 번 더하면 √6 E₀, 약 2.45E₀이에요.',
            why: ['전하 하나의 몫이에요. 위로 가는 몫은 셋이 모두 같은 쪽이에요.', '', '세기만 세 번 더했어요. 옆으로 가는 몫은 지워져요.'],
          },
        ],
      },
    ],
    knobs(m) { const {V} = m.mem; return V && m.ui.rot ? [{id: 'rot', x: V.cx, y: V.cy, w: V.U * 2.6, h: m.h * .42}] : []; },
    grab(m) { const {V} = m.mem; m.mem.g = {x: V.cx, y: V.cy, a: V.a, b: V.b}; },
    pull(m, id, x, y) { const q = m.mem, z = q.g; q.user = [z.a + (x - z.x) * .5, clamp(z.b + (y - z.y) * .35, 0, 90)]; q.V.a = q.user[0]; q.V.b = q.user[1]; },
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; if (!m.hold) glide(m, e); },
    draw(g, w, h, m) { g.save(); this.scene(g, w, h, m); g.restore(); },
    scene(g, w, h, m) {
      const {ui, small, fs} = m, q = m.mem, T = m.t, own = still || q.own, s = {...m.s};
      /* 부호: 전하 하나가 +q 에서 0 을 지나 −q 가 된다. 문제 1 의 답: P 가 낮은 곳과 높은 곳을 지나 본다 */
      if (ui.flip && !own) s.qd = key(T, [[0, 1], [1.1, 1], [3.3, -1], [7.5, -1], [8.5, 1]]);
      if (ui.peak && !own) s.h = key(T, [[0, s.h], [1.4, s.h], [2.8, .3], [3.3, .3], [4.8, s.h], [7.4, s.h], [9, 3], [9.5, 3], [11, s.h]]);
      /* 천천히 돌려 보기: 앞뒤가 눈에 들어온다. 직접 돌리면 멈춘다 */
      const bd = board(g, w, h, m), D = solid(m, s), L0 = LOOK[D.look], u = q.user || [L0[0] - (ui.turn && !still ? 17 * ui.turn * (1 - cos(T * .75)) : 0), L0[1]], W = bd.x1 - bd.x0, Hh = bd.y1 - bd.y0;
      const V = settle(m, {U: min(Hh / D.size, W / 5.6), cx: (bd.x0 + bd.x1) / 2, cy: (bd.y0 + bd.y1) / 2, a: u[0], b: u[1], mx: D.mid[0], my: D.mid[1], mz: D.mid[2]}, 0);
      const at = p => { const z = M.project([p[0] - V.mx, p[1] - V.my, p[2] - V.mz], V.a, V.b); return [V.cx + z.x * V.U, V.cy - z.y * V.U, z.depth]; }, ln = (a, b, c, W, d) => pen.line(g, [at(a), at(b)].map(p => p.slice(0, 2)), c, W, d);
      const a0 = small ? 4.2 : 6.5, R = small ? 10 : 15, P = D.P, total = sum(D.E), go = (v, k = D.k, p = P) => v.map((z, i) => p[i] + z * k);
      const ray = (v, c, W = a0, p = P) => { const [a, b] = [at(p), at(go(v, D.k, p))]; pen.arrow(g, a[0], a[1], b[0], b[1], c, W); return b; };
      clip(g, bd, small);
      if (ui.pre) {
        const cube = ui.pre !== 'tet', K = cube ? [0, 2].flatMap(x => [0, 2].flatMap(y => [0, 2].map(z => [x, y, z]))) : [...D.c.map(c => c.at), P];
        if (cube) pen.area(g, [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]].map(p => at(p).slice(0, 2)), 'rgba(125,87,194,.1)');
        else pen.area(g, D.c.map(c => at(c.at).slice(0, 2)), 'rgba(125,87,194,.1)');
        K.forEach((a, i) => K.slice(i + 1).forEach(b => { const d = len(M.sub(a, b)); if (!cube || d < 2.01) ln(a, b, '#b3a6d6', small ? 1.6 : 2.4); }));
      } else {
        /* 바닥의 모눈 */
        pen.area(g, [[-2.6, -2.6, 0], [2.6, -2.6, 0], [2.6, 2.6, 0], [-2.6, 2.6, 0]].map(p => at(p).slice(0, 2)), 'rgba(125,87,194,.09)');
        for (let i = -2; i <= 2; i++) { ln([i, -2.6, 0], [i, 2.6, 0], i ? '#ddd4f0' : '#c3b5e4', 1.4); ln([-2.6, i, 0], [2.6, i, 0], i ? '#ddd4f0' : '#c3b5e4', 1.4); }
        if (s.h > .05) ln([0, 0, 0], P, '#9c8cc9', small ? 1.6 : 2.2, [5, 4]);
        if (s.h > .3 && V.b < 60 && (ui.r || ui.ask)) { const z = at([0, 0, s.h * .32]); pen.text(g, dist(s.h), z[0] - (small ? 12 : 18), z[1], fs, {c: '#4a5865'}); }
      }
      /* 같은 길이의 자 하나로 네 전하까지 차례로 재 본다 */
      const tour = (ui.ask || ui.reach) && !still ? key(T, [[0, 0], [1, 0], [1.7, 1], [2.6, 1], [3.3, 2], [4.2, 2], [4.9, 3], [5.8, 3], [6.5, 4]]) * PI / 2 : null, foot = tour == null ? null : [2 * cos(tour), 2 * sin(tour), 0];
      if (foot) ln(ui.ask ? [0, 0, 0] : P, foot, 'rgba(160,58,148,.6)', small ? 3 : 4.5);
      if (ui.r || ui.ask) D.c.forEach((c, i) => {
        if (ui.r) ln(c.at, P, 'rgba(86,100,114,.45)', small ? 1.4 : 2, [5, 5]);
        if (i === (ui.ask ? 0 : 2)) {
          const a = at(c.at), b = at(ui.ask ? [0, 0, 0] : P), z = a[0] < b[0] ? -1 : 1;
          pen.text(g, ui.ask ? '2d' : dist(len(M.sub(P, c.at))), mix(a[0], b[0], .5) + z * (small ? 6 : 10), mix(a[1], b[1], .5) - (small ? 9 : 14), fs, {c: '#4a5865'});
        }
      });
      const ball = c => { const [x, y] = at(c.at); charge(g, x, y, R, c.q, abs(c.q) < 1 ? .3 + .7 * abs(c.q) : 1); if (c.n) pen.text(g, c.n, x + (x < V.cx - 6 ? -1 : 1) * (R + (small ? 8 : 12)), y + (small ? 6 : 8), fs, {c: '#3c4a56', w: 600}); };
      const p = at(P), order = D.c.map(c => [at(c.at)[2], c]).sort((a, b) => a[0] - b[0]);
      order.filter(o => o[0] < p[2]).forEach(o => ball(o[1]));
      if (ui.ghost && !m.task) { const v = T3(m.b); if (len(M.sub(v, total)) > .02 && (s.q !== m.b.q || abs(s.h - m.b.h) > .05)) { const z = ray(v, 'rgba(120,132,144,.5)', a0, [0, 0, m.b.h]); if (!small && len(M.sub(v, total)) > .4) pen.text(g, '처음', z[0] - (ui.chain && !still ? 46 : 20), z[1] + 2, fs - 1, {c: C.soft, al: 'right'}); } }
      /* 이어 붙이기: 화살표를 하나씩 앞 화살표의 머리로 옮긴다 */
      const N = D.E.length, chain = ui.chain && !still && !m.hold && !m.tw, ends = i => sum(D.E.slice(0, i).concat([[0, 0, 0]])).map((z, j) => P[j] + z * D.k * link3(T, i, N));
      /* 위에서 보기: 마주 보는 둘을 머리와 꼬리로 이으면 P 로 돌아온다 */
      const face = ui.facing && !still, slide = [0, 1].map(j => (face ? key(T, [[0, 0], [1 + j * 2.3, 0], [2 + j * 2.3, 1], [8, 1], [8.8, 0]]) : 0)), off = [0, 1].map(j => face && len(sum([D.E[j], D.E[j + 2]]).slice(0, 2)) < .01), gone = [0, 1].map(j => (off[j] ? key(T, [[0, 0], [2.3 + j * 2.3, 0], [3 + j * 2.3, 1], [8, 1], [8.8, 0]]) : 0));
      if (ui.a) D.E.map((v, i) => [at(go(v))[2], v, D.c[i].q, i]).sort((a, b) => a[0] - b[0]).forEach(o => {
        const [, v, z, i] = o, j = i % 2;
        g.save();
        if (ui.sum || ui.stack) g.globalAlpha = .55;
        if (chain && link3(T, i, N) > 0) g.globalAlpha = .25;
        if (face) {
          g.globalAlpha = 1 - .9 * gone[j];
          /* 겹치지 않게 옆으로 조금 비킨다 */
          const side = slide[j] * (i > 1 && off[j] ? 1 : 0) * (small ? 8 : 12), a = at(i > 1 ? go(D.E[i - 2], D.k * slide[j]) : P), b = at(i > 1 ? go(v, D.k, go(D.E[i - 2], D.k * slide[j])) : go(v)), dx = j ? side : 0, dy = j ? 0 : -side;
          pen.arrow(g, a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, tone(z), a0);
        } else ray(v, tone(z));
        g.restore();
      });
      if (chain) D.E.forEach((v, i) => { if (link3(T, i, N) > 0) ray(v, tone(D.c[i].q), a0, ends(i)); });
      if (face && gone[0] * gone[1] > .9) pen.chip(g, '옆으로는 0', p[0] + (small ? 10 : 22), p[1] - (small ? 31 : 34), fs, {al: 'left', c: SUM, W: w});
      /* 위로 가는 몫을 하나씩 쌓기 */
      if (ui.stack) {
        const z = D.E.map(v => v[2]), same = z.every(v => abs(v - z[0]) < .001), f = i => (still ? 1 : key(T, [[0, 0], [.7 + i * .55, 0], [1.3 + i * .55, 1], [7.4, 1], [8, 0]]));
        let y = 0, n = 0;
        for (let i = 0; i < 4; i++) { const k = f(i); if (k > .02) ray([0, 0, z[i]], z[i] < 0 ? NEG : i % 2 ? '#c2559f' : SUM, a0 + 2, [0, 0, s.h + y * k * D.k]); if (k > .97) { n++; y += z[i]; } else if (k > .02) break; }
        if (n) { const b = at([0, 0, s.h + y * D.k]); pen.chip(g, same ? `${n} × ${num(z[0], 2)}` : `위로 ${E0(y)}`, b[0] + (small ? 10 : 18), b[1] + (small ? 6 : 10), fs, {al: 'left', c: SUM, W: w}); }
      }
      const whole = ui.chain === 1 && !still ? whole3(T, N) : 1;
      if (ui.sum && len(total) > .01 && whole < 1) { if (whole > .02) ray(total.map(z => z * whole), SUM, a0 + 2.5); } else if (ui.sum && len(total) > .01) {
        const b = ray(total, SUM, a0 + 2.5), L = hypot(b[0] - p[0], b[1] - p[1]);
        if (L < 12) { spot(g, p[0], p[1], small ? 9 : 14); pen.dot(g, p[0], p[1], small ? 3 : 5, SUM); }
        const dx = b[0] - p[0], z = small ? 9 : 14, top = abs(dx) < 20 && b[1] < p[1];
        pen.chip(g, E0(len(total)), b[0] + (top ? 0 : dx < 0 ? -z : z), max(b[1] - (top ? z * 1.5 : z * .4), bd.y0 + (small ? 14 : 20)), fs + (small ? 0 : 2), {c: SUM, al: top ? 'center' : dx < 0 ? 'right' : 'left', W: w});
      } else if (ui.sum) pen.chip(g, '합은 0', p[0], p[1] - (small ? 24 : 36), fs, {c: SUM, W: w});
      if (ui.look === 'top') { pen.dot(g, p[0], p[1], small ? 9 : 14, '#fff'); g.strokeStyle = C.ink; g.lineWidth = small ? 2 : 3; g.stroke(); pen.dot(g, p[0], p[1], small ? 3 : 4.5, C.ink); } else spot(g, p[0], p[1], small ? 5 : 7);
      order.filter(o => o[0] >= p[2]).forEach(o => ball(o[1]));
      const [i, j] = !ui.pre ? [-1, 1] : ui.pre === 'tet' ? [-1.3, 0] : [1, 1];
      pen.text(g, 'P', p[0] + i * (small ? 11 : 17), p[1] + j * (small ? 9 : 14), fs + 1, {w: 600});
      if (ui.ask) pen.text(g, '?', p[0] + (small ? 4 : 6), p[1] - (small ? 28 : 44), small ? 28 : 46, {c: SUM, w: 600});
      if (ui.rot && !m.used && m.t < 9) pen.text(g, '↔ 끌어서 돌리기', bd.x1 - 14, bd.y1 - (small ? 12 : 18), small ? 13 : 15, {al: 'right', c: C.soft, halo: 0});
    },
  };

  Flow.add('B1-03', {parts: [flat, room]});
})();
