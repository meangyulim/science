/* A2-07 일-에너지와 운동학: 길을 따라가는 동안은 에너지로, 공중에서는 시간으로 센다. 둘을 잇는 것은 떠나는 속도 하나다.
   1. 물놀이장 미끄럼틀(출발 0.8 m, 출구 1.25 m → 4 m/s, 0.5초, 2 m)  2. 비탈을 올라 매트에 수직으로 닿는 장난감 자동차(1 kg, 6 m/s → 12 m/s, 72 J)
   수치는 개념서 예제. 계산은 A2-07-model.js (g = 10 m/s², 공기 저항 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A2_07;
  const {min, max, abs, round, PI, sin, cos, atan2, sqrt, hypot} = Math, RAD = PI / 180;
  const HI = C.green, SPD = C.blue, DN = C.orange, DNT = C.orangeT, END = C.plum, HEAT = C.red, INK = '#46596a';
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };

  /* ══ 1. 물놀이장 미끄럼틀 ══ */
  const LX = 2.9, S1 = .8, SHAPE = [u => 1.5 * u * u - .5 * u ** 3, u => u * u + .16 * u * sin(3 * PI * u)];
  const VQ = s => sqrt(20 * s.h), TF = s => sqrt(s.d / 5), RR = s => VQ(s) * TF(s);
  /* 미끄럼틀을 내려오는 시간: 짧은 토막마다 평균 속력으로 센다 */
  const memo = {};
  const ride = (h, q = 0) => {
    const key = `${h.toFixed(3)}/${q}`;
    if (memo[key]) return memo[key];
    const N = 120, p = [];
    let t = 0, a = null;
    for (let i = 0; i <= N; i++) {
      const u = 1 - i / N, y = h * SHAPE[q](u), x = -LX * u, v = sqrt(max(0, 20 * (h - y)));
      if (a) t += 2 * hypot(x - a.x, y - a.y) / max(1e-6, v + a.v);
      a = {x, y, v, t};
      p.push(a);
    }
    if (Object.keys(memo).length > 200) for (const k of Object.keys(memo)) delete memo[k];
    return (memo[key] = {p, T: t});
  };
  const where = (s, t, q = 0) => {
    const r = ride(s.h, q);
    if (t >= r.T) { const u = min(t - r.T, TF(s)); return {x: VQ(s) * u, y: s.d - 5 * u * u, vx: VQ(s), vy: -10 * u, air: 1, u, done: t - r.T >= TF(s) - 1e-6}; }
    let i = r.p.findIndex(e => e.t > t);
    i = max(1, i);
    const a = r.p[i - 1], b = r.p[i], f = (t - a.t) / max(1e-9, b.t - a.t);
    return {x: a.x + (b.x - a.x) * f, y: s.d + a.y + (b.y - a.y) * f, air: 0};
  };
  const geo1 = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, yw = h - (small ? 24 : 54), ape = ui.ape, [wd, ht] = ape ? [6.3, 2.95] : ui.z === 2 ? [6.5, 2.75] : ui.z ? [7.1, 3.3] : [8.7, 5.35], k = min(W / wd, (yw - A.y0 - (small ? 4 : 10)) / ht), x0 = A.x0 + (W - wd * k) / 2 + (ape ? 1.75 : 3.4) * k;
    return {k, yw, X: x => x0 + x * k, Y: y => yw - y * k, r: (small ? 6 : 10.5) * (ui.z ? 1.25 : 1)};
  };
  const pool = (g, w, h, m, G) => {
    const {small, t} = m, {X, yw} = G, edge = X(m.ui.ape ? -.95 : .16);
    pen.fade(g, 0, 0, w, yw, '#dceefc', '#f7fbff');
    /* 먼 야자나무와 언덕 */
    g.beginPath(); g.moveTo(0, yw); g.quadraticCurveTo(w * .3, yw - (small ? 34 : 76), w * .62, yw - (small ? 12 : 26)); g.quadraticCurveTo(w * .86, yw - (small ? 40 : 84), w, yw - (small ? 22 : 46)); g.lineTo(w, yw); g.closePath(); g.fillStyle = '#dbe9d5'; g.fill();
    for (const [x, z] of [[.93, 1], [.985, .74]]) at(g, w * x, yw, 0, z * (small ? .5 : 1), () => {
      pen.line(g, [[0, 0], [-3, -52], [-10, -96]], '#cfb999', 7);
      for (const a of [-2.7, -2.1, -1.3, -.6, .1]) { g.beginPath(); g.moveTo(-10, -96); g.quadraticCurveTo(-10 + cos(a) * 26, -96 + sin(a) * 34 - 8, -10 + cos(a) * 46, -96 + sin(a) * 26 + 14); g.quadraticCurveTo(-10 + cos(a) * 24, -96 + sin(a) * 22, -10, -96); g.fillStyle = '#b5d2a8'; g.fill(); }
    });
    pen.fade(g, 0, yw, w, h - yw, '#8fcdee', '#5aaedb');
    for (let j = 0; j < (small ? 2 : 3); j++) for (let i = 0; i < 9; i++) { const x = (i * w / 8 + j * 47 + (still ? 0 : t * (8 + j * 4))) % (w + 60) - 30, y = yw + (small ? 7 : 13) + j * (small ? 8 : 14); pen.line(g, [[x, y], [x + (small ? 12 : 24), y]], 'rgba(255,255,255,.5)', small ? 1.5 : 2.5); }
    pen.box(g, -8, yw - (small ? 4 : 8), edge + 8, h - yw + 20, 4, '#e6d8c1');
    pen.box(g, -8, yw - (small ? 4 : 8), edge + 8, small ? 5 : 9, 4, '#f6eee0');
  };
  const splash = (g, x, y, z) => { for (const [a, l] of [[-2.5, 15], [-2, 24], [-1.57, 29], [-1.14, 24], [-.64, 15]]) { const p = [x + cos(a) * l * z, y + sin(a) * l * z]; pen.line(g, [[x + cos(a) * 7 * z, y + sin(a) * 5 * z], p], '#8ecbec', 3.4 * z); pen.dot(g, p[0], p[1], 2.6 * z, '#8ecbec'); } g.beginPath(); g.ellipse(x, y + 2 * z, 20 * z, 4.5 * z, 0, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2.4 * z; g.stroke(); };
  const rubber = (g, x, y, r, a = 0, al = 1) => {
    g.save();
    g.globalAlpha *= al;
    pen.ball(g, x, y, r, '#ef6a4c');
    g.beginPath(); g.ellipse(x, y, r * .96, r * .34, a, 0, 7); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = max(1.4, r * .2); g.stroke();
    g.restore();
  };
  /* 물에 뜬 튜브 */
  const ring = (g, x, y, z, hot) => at(g, x, y + 1, 0, z, () => {
    g.beginPath(); g.ellipse(0, 0, 27, 9, 0, 0, 7); g.strokeStyle = hot ? '#f3a83a' : '#f7bd55'; g.lineWidth = 9; g.stroke();
    for (const a of [.3, 1.35, 2.4, 3.6, 4.7, 5.8]) { g.beginPath(); g.ellipse(0, 0, 27, 9, 0, a, a + .36); g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(); }
  });
  const chute = (g, m, G, s, q, col, al = 1) => {
    const {X, Y, k, yw} = G, {small} = m, p = ride(s.h, q).p, W = small ? 5 : 9, off = G.r + W * .35, P = p.map(e => [X(e.x), Y(s.d + e.y) + off]);
    g.save();
    g.globalAlpha *= al;
    const foot = yw - (small ? 3 : 6);
    for (const i of [8, 44, 80, 114]) if (foot - P[i][1] > 6) { pen.line(g, [[P[i][0], P[i][1]], [P[i][0], foot]], '#9fb0c1', small ? 2.4 : 4.4); }
    pen.line(g, [...P, [X(0) + (small ? 3 : 6), Y(s.d) + off]], col, W);
    pen.line(g, P.map(([x, y]) => [x, y - W * .42]), 'rgba(190,228,248,.95)', W * .34);
    g.restore();
    return k;
  };
  const tower = (g, m, G, s) => {
    const {X, Y, yw, r} = G, {small} = m, x1 = X(-LX) - (small ? 3 : 6), x0 = x1 - (small ? 15 : 34), y = Y(s.d + s.h) + r + (small ? 3 : 5), f = yw - (small ? 3 : 6), W = small ? 2.4 : 4.4;
    pen.line(g, [[x0, f], [x0, y - (small ? 12 : 27)]], '#7f93a8', W); pen.line(g, [[x1, f], [x1, y]], '#7f93a8', W);
    for (let q = f - (small ? 7 : 15); q > y + 3; q -= small ? 8 : 17) pen.line(g, [[x0, q], [x1, q]], '#a9b8c7', W * .7);
    pen.box(g, x0 - 3, y - 1, x1 - x0 + 8, small ? 4 : 7, 2, '#5f7489');
  };
  const slide = {
    k: '미끄럼틀', nick: '미끄럼틀을 떠난 공',
    s: {flag: 3.2, h: .8, d: 1.25}, b: {h: .8, d: 1.25}, act: 'h', cols: '1.05fr 1.05fr 1.2fr',
    n: {
      h: {i: 1, at: [0, 0], n: '출발한 높이', u: 'm', d: 1, min: .2, max: 3.2, step: .1, x0: 0, c: HI},
      d: {i: 1, at: [0, 1], n: '출구의 높이', u: 'm', d: 2, min: .2, max: 1.8, step: .05, x0: 0, c: DN, t: DNT},
      v: {at: [1, 0], n: '떠나는 속력', u: 'm/s', d: 1, c: SPD, f: VQ, e: s => `√(2 × 10 × ${tint(HI, num(s.h, 1))})`},
      t: {at: [1, 1], n: '공중에 있는 시간', u: '초', d: 2, c: DN, t: DNT, f: TF, e: s => `√(2 × ${tint(DNT, num(s.d, 2))} ÷ 10)`},
      R: {at: [2, .5], n: '날아간 거리', u: 'm', d: 2, c: END, f: RR, e: s => `${tint(SPD, num(VQ(s), 1) + ' m/s')} × ${tint(DNT, num(TF(s), 2) + '초')}`},
    },
    l: [['h', 'v', '내려온 높이가 빠르기로'], ['d', 't', '높을수록 오래'], ['v', 'R'], ['t', 'R', '그동안 옆으로 가요']],
    claim({s}) { return `${trim(s.h)} m 위에서 출발하면<br>${trim(RR(s))} m 날아가요`; },
    steps: [
      {
        k: '예상', h: '2배 높은 곳에서 출발하면<br>2배 멀리 갈까요?', p: '출구보다 0.8 m 높은 곳에서 출발한 공은 2 m 앞에 떨어졌어요. 이번에는 1.6 m 높은 곳에서 놓아요.',
        s: {flag: 3.2, h: 1.6, d: 1.25}, b: {h: .8, d: 1.25}, show: [], fix: 1, ui: {wait: 1, ghost: 1, z: 1, nt: 1}, ask: ['2배인 4 m', '2배보다 가까운 곳', '똑같이 2 m'], ok: 1,
        a: {h: '2.83 m까지 갔어요<br>1.41배예요', p: ['더 멀리 갔지만 2배는 아니에요. 높이가 2배여도 빠르기가 2배는 아니거든요.', '맞아요. 멀어지기는 했지만 2배는 아니에요.', '높은 곳에서 출발하면 더 빠르게 떠나요. 그래서 더 멀리 가요.'], show: ['R'], ui: {ghost: 1, mark: 1, z: 1, nt: 1}},
        go: '왜 1.41배일까요?',
      },
      {
        k: '미끄럼틀', h: '길 모양이 달라도<br>떠나는 속력은 같아요', p: '둘 다 0.8 m를 내려와 4 m/s가 돼요. 휘어진 길에서는 가속도가 계속 변해서 등가속도 운동 공식을 쓸 수 없어요. 에너지로 세면 높이만 알면 돼요.',
        s: {flag: 3.2, h: .8, d: 1.25}, show: ['v'], lit: ['h', 'v'], fix: 1, ui: {two: 1, z: 2, nt: 1},
      },
      {
        k: '출구', h: '공중으로 넘어가는 것은<br>떠나는 속도 하나예요', p: '출구를 지나면 미끄럼틀은 더 밀어 주지 않아요. 어떤 길로 왔는지는 상관없어요. 출구가 향한 쪽으로 4 m/s, 이것만 이어받아요.',
        s: {flag: 3.2, h: .8, d: 1.25}, show: ['v'], lit: ['v', 't'], fix: 1, ui: {cut: 1, z: 2, nt: 1},
      },
      {
        k: '공중', h: '떨어지는 시간은<br>출구의 높이가 정해요', p: '가만히 놓은 회색 공과 함께 떨어져요. 1.25 m니까 둘 다 0.5초예요. 그동안 옆으로는 4 m/s 그대로 가요.',
        s: {flag: 3.2, h: .8, d: 1.25}, act: 'd', show: ['v', 't'], lit: ['d', 't'], fix: 1, ui: {air: 1, z: 2, nt: 1},
      },
      {
        k: '합치기', h: '4 m/s로 0.5초,<br>그래서 2 m예요', p: '출발한 높이가 2배면 v²이 2배, 그래서 속력은 √2배예요. 시간은 그대로니 거리도 √2배, 곧 1.41배였어요.',
        s: {flag: 3.2, h: .8, d: 1.25}, fix: 1, ui: {mark: 1, tag: 1, z: 2, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => slide.claim(m), p: '출발하는 곳을 위아래로 끌어 보세요. 거리를 2배로 늘리려면 얼마나 높아야 하나요? <b>mgh = ½mv², R = vt = 2√(hd)</b>', s: {flag: 3.2, h: 1.8, d: 1.25}, b: {h: .8, d: 1.25}, ui: {ghost: 1, mark: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '원숭이가 떨어질 곳에<br>튜브를 옮겨 놓으세요', p: '0.8 m 덩굴을 수평으로 당겨 잡고 출발해요. 맨 아래에서 손을 놓는데, 그곳은 물에서 1.25 m 높이예요.',
            s: {flag: 3.2, h: .8, d: 1.25}, b: {h: .8, d: 1.25}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, ape: 1, k: 2, nt: 1}, after: {k: 0, tag: 1}, btn: '출발', throw: () => (M.quarter(.8, PI / 2) + .5) / .5 + .25,
            ok: m => abs(m.s.flag - 2) < .16, yes: '맞았어요. 2 m 앞이에요', yp: '덩굴이 당기는 힘은 일을 하지 않아요. 0.8 m 내려와 4 m/s, 1.25 m 떨어지는 데 0.5초예요. 손을 놓는 순간의 속도가 옆으로 향해서 미끄럼틀과 똑같아요.',
            no: ({s}) => (s.flag > 2 ? '튜브가 너무 멀어요. ' : '튜브가 너무 가까워요. ') + '맨 아래에서 몇 m/s인지, 물까지 몇 초 걸리는지 차례로 구해 보세요.',
          },
          {
            h: '4 m 앞의 튜브에<br>공을 넣어 보세요', p: '출구의 높이는 1.25 m 그대로예요. 출발하는 곳을 위아래로 끌어 옮긴 다음 공을 놓으세요.',
            s: {flag: 4, h: 1.6, d: 1.25}, b: {h: .8, d: 1.25}, act: 'h', show: [], lit: ['h'], fix: ['d'], ui: {wait: 1, k: 1, goal: 1, nt: 1}, after: {k: 0, goal: 1, tag: 1}, btn: '공 놓기', throw: m => (ride(m.s.h).T + TF(m.s)) / S1 + .2,
            ok: m => abs(RR(m.s) - 4) < .04, yes: '맞았어요. 3.2 m예요', yp: '0.5초 동안 4 m를 가려면 8 m/s로 떠나야 해요. v² = 64 = 2 × 10 × h라서 h = 3.2 m예요. 거리가 2배면 높이는 4배예요.',
            no: ({s}) => (RR(s) < 4 ? '튜브에 못 미쳤어요. ' : '튜브를 넘어갔어요. ') + '물까지 0.5초 걸려요. 그동안 4 m를 가려면 몇 m/s로 떠나야 할까요?',
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo1(m), {s, ui, small} = m;
      if (ui.k === 2) return [{id: 'flag', x: G.X(s.flag), y: G.yw, r: small ? 32 : 46}];
      return ui.k ? [{id: 'h', x: G.X(-LX), y: G.Y(s.d + s.h), r: small ? 32 : 46}] : [];
    },
    pull(m, id, x, y) {
      const G = geo1(m);
      if (id === 'flag') m.set({flag: clamp(round((x - G.X(0)) / G.k * 20) / 20, .4, 4.2)});
      else m.set({h: clamp(round(((G.yw - y) / G.k - m.s.d) * 10) / 10, .2, 3.2)}, 'h');
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, G = geo1(m), {X, Y, k, yw, r} = G, z = small ? .6 : 1;
      pool(g, w, h, m, G);
      if (ui.ape) return monkey(g, w, h, m, G);
      const T1 = ride(s.h).T, Ta = T1 + TF(s), R = RR(s), hold = 1.3;
      const lap = ui.air ? TF(s) : ui.two ? max(Ta, ride(s.h, 1).T + TF(s)) : Ta, sp = ui.air ? .32 : ui.cut ? .5 : S1, p = ui.wait || m.hold ? 0 : still ? lap : min(lap, m.t * sp % (lap + hold * sp)), t = ui.air ? T1 + p : p;
      if (ui.cut) {
        const x = X(0), y0 = m.A.y0 + (small ? 0 : 6);
        g.fillStyle = 'rgba(31,127,76,.09)'; g.fillRect(X(-3.35), y0, x - X(-3.35), yw - y0);
        g.fillStyle = 'rgba(35,96,196,.09)'; g.fillRect(x, y0, X(ui.z ? 3.05 : 5) - x, yw - y0);
        pen.line(g, [[x, y0], [x, yw]], INK, small ? 2 : 2.6, [7, 6]);
        pen.chip(g, small ? '에너지로 세요' : '미끄럼틀은 에너지로 세요', (X(-3.35) + x) / 2, y0 + (small ? 14 : 24), fs, {c: HI, W: w});
        pen.chip(g, small ? '시간으로 세요' : '공중은 시간으로 세요', (X(ui.z ? 3.05 : 5) + x) / 2, y0 + (small ? 14 : 24), fs, {c: SPD, W: w});
      }
      const arc = q => { const V = VQ(q), T = TF(q); return Array.from({length: 41}, (_, i) => { const u = T * i / 40; return [X(V * u), Y(q.d - 5 * u * u)]; }); };
      if (ui.ghost && (b.h !== s.h || b.d !== s.d)) { chute(g, m, G, b, 0, '#9aa7b4', .4); pen.line(g, arc(b), '#77848f', 2.2, [6, 5]); const x = X(RR(b)); pen.line(g, [[x, yw], [x, yw - (small ? 15 : 30)]], '#77848f', 2.4); pen.text(g, `${trim(RR(b))} m`, x - (small ? 2 : 0), yw - (small ? 23 : 42), fs, {c: '#4f5c68', w: 600}); }
      if (ui.goal) { ring(g, X(4), yw, z); pen.chip(g, '4 m', X(4), yw + (small ? 14 : 32), fs, {c: '#9a6410', W: w}); }
      tower(g, m, G, s);
      if (ui.two) chute(g, m, G, s, 1, '#8b9ee0');
      chute(g, m, G, s, 0, '#f0a43c');
      if (!(ui.wait && (ui.goal || ui.ghost))) pen.line(g, arc(s), 'rgba(160,58,148,.28)', small ? 2.4 : 4);
      const Q = where(s, t), done = Q.air && Q.done && !ui.wait;
      if (ui.air) {
        const n = Q.u || 0;
        for (let i = 0; i <= 5; i++) { const u = i * .1; if (u > n + 1e-6) break; const y = Y(s.d - 5 * u * u); pen.line(g, [[X(0), y], [X(VQ(s) * u), y]], 'rgba(70,89,106,.35)', 1.5, [4, 4]); rubber(g, X(VQ(s) * u), y, r, 0, .4); pen.dot(g, X(0), y, r * .9, 'rgba(120,132,144,.4)'); }
        pen.ball(g, X(0), Y(Q.y), r, '#93a0ad');
        const xs = X(-.42);
        pen.span(g, xs, Y(s.d), xs, yw - 2, DN, small ? 2.4 : 3.4, small ? 4 : 6);
        pen.chip(g, `${trim(s.d, 2)} m`, xs - (small ? 4 : 10), (Y(s.d) + yw) / 2 + (small ? 0 : 6), fs, {al: 'right', c: DNT, W: w});
        pen.chip(g, `${num(n, 2)}초`, X(1.15), Y(s.d) - (small ? 16 : 30), fs, {c: DNT, W: w});
      }
      if (ui.two) { const Z = where(s, t, 1); if (!(Z.air && Z.done)) pen.ball(g, X(Z.x), Y(Z.y), r, '#6f84d6'); }
      if (ui.two || ui.cut || ui.tag) { const x = X(0), y = Y(s.d), l = VQ(s) * k * .2; if (!ui.goal || !ui.wait) { pen.arrow(g, x, y, x + l, y, SPD, small ? 4 : 7); pen.chip(g, `${ui.two ? '둘 다 ' : ''}${trim(VQ(s))} m/s`, x + (small ? 4 : 10), y - (small ? 18 : 28), fs, {al: 'left', c: SPD, W: w}); } }
      if (ui.tag && !ui.wait) pen.chip(g, `${trim(TF(s), 2)}초`, X(R * .84) + (small ? 6 : 14), Y(s.d * .62), fs, {al: 'left', c: DNT, W: w});
      if (done) splash(g, X(Q.x), yw, z);
      else rubber(g, X(Q.x), Y(Q.y), r, t * 5);
      if (ui.mark && !ui.wait) { const y = yw + (small ? 13 : 28); pen.span(g, X(0), y, X(R), y, END, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, `${trim(R, 2)} m`, X(R / 2), y, fs, {c: END, W: w}); }
      if (ui.k || (ui.mark && !ui.ghost)) { const y0 = Y(s.d + s.h), y1 = Y(s.d), xs = X(-LX) - (small ? 24 : 56); pen.line(g, [[xs, y1], [X(0), y1]], 'rgba(31,127,76,.5)', 1.6, [5, 5]); pen.span(g, xs, y0, xs, y1, HI, small ? 2.4 : 3.4, small ? 4 : 6); pen.chip(g, `${trim(s.h)} m`, xs + (small ? 4 : 8), (y0 + y1) / 2, fs, {al: 'left', c: HI, W: w}); }
      if (ui.k) pen.knob(g, X(-LX), Y(s.d + s.h), HI, 'y', m.hot === 'h' || m.hold === 'h', small ? 11 : 14);
    },
  };
  /* 덩굴을 타는 원숭이 */
  function monkey(g, w, h, m, G) {
    const {s, ui, small, fs} = m, {X, Y, k, yw} = G, l = .8, py = 2.05, T0 = M.quarter(l, PI / 2), t = ui.wait || m.hold ? 0 : still ? 9 : min(T0 + .5, m.t * .5 % (T0 + .5 + (m.after ? 9 : .8))), z = small ? .6 : 1.05;
    const swing = t < T0, a = swing ? M.swingAt(t, l, PI / 2).th : 0, u = max(0, t - T0), x = swing ? -l * sin(a) : 4 * u, y = swing ? py - l * cos(a) : 1.25 - 5 * u * u, fin = u >= .5 - 1e-6;
    /* 나무와 가지 */
    pen.line(g, [[X(-1.25), yw], [X(-1.2), Y(1.2)], [X(-1.24), Y(2.7)]], '#a98055', small ? 15 : 30);
    g.beginPath(); g.moveTo(X(-1.25), Y(2.28)); g.quadraticCurveTo(X(-.5), Y(2.2), X(.45), Y(2.1)); g.strokeStyle = '#a98055'; g.lineWidth = small ? 6 : 12; g.lineCap = 'round'; g.stroke();
    for (const [lx, ly, q] of [[-1.3, 2.62, .3], [-.86, 2.52, .24], [.42, 2.2, .15], [.2, 2.26, .12]]) pen.dot(g, X(lx), Y(ly), q * k, '#9ccb8a');
    if (!ui.wait) { g.beginPath(); g.arc(X(0), Y(py), l * k, PI / 2, PI); g.strokeStyle = 'rgba(70,89,106,.25)'; g.lineWidth = small ? 2 : 3; g.stroke(); }
    pen.span(g, X(-.16), Y(1.25), X(-.16), yw - 2, DN, small ? 2.4 : 3.4, small ? 4 : 6);
    pen.chip(g, '1.25 m', X(-.16) - (small ? 5 : 10), Y(.62), fs, {al: 'right', c: DNT, W: w});
    ring(g, X(s.flag), yw, small ? .7 : 1.15, m.hot === 'flag' || m.hold === 'flag');
    pen.chip(g, `${trim(s.flag, 2)} m`, X(s.flag), yw + (small ? 14 : 34), fs, {c: '#9a6410', W: w});
    if (ui.k === 2) { const q = small ? 22 : 40; for (const d of [-1, 1]) pen.arrow(g, X(s.flag) + d * q, yw - (small ? 15 : 26), X(s.flag) + d * (q + (small ? 13 : 22)), yw - (small ? 15 : 26), '#c98318', small ? 3 : 4.5); }
    pen.line(g, [[X(0), Y(py + .08)], swing ? [X(x), Y(y)] : [X(.06), Y(1.28)]], '#6d9a55', small ? 2.4 : 4);
    if (ui.wait) pen.chip(g, '0.8 m', X(-.36), Y(py) + (small ? 27 : 32), fs, {c: '#4b7436', W: w});
    if (ui.tag) {
      pen.line(g, Array.from({length: 31}, (_, i) => [X(2 * i / 30), Y(1.25 - 5 * (.5 * i / 30) ** 2)]), 'rgba(160,58,148,.35)', small ? 2.4 : 4);
      pen.arrow(g, X(0), Y(1.25), X(.72), Y(1.25), SPD, small ? 4 : 7); pen.chip(g, '4 m/s', X(.5), Y(1.25) - (small ? 17 : 28), fs, {al: 'left', c: SPD, W: w}); pen.chip(g, '0.5초', X(1.85), Y(.72), fs, {al: 'left', c: DNT, W: w});
    }
    if (fin && !ui.wait) return splash(g, X(2), yw, z * 1.2);
    const lean = swing ? a * .8 : -.25 - u;
    at(g, X(x), Y(y), lean, z, () => {
      const B = '#8a5a3a', F = '#e9c39c';
      g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(-22, 44, -24, 22); g.quadraticCurveTo(-25, 12, -17, 14); g.strokeStyle = B; g.lineWidth = 3.4; g.stroke();
      pen.line(g, [[0, 0], [-7, 13], [-3, 23]], B, 5); pen.line(g, [[0, 0], [8, 12], [4, 23]], B, 5);
      pen.line(g, [[-3, 36], [-7, 48]], B, 5.5); pen.line(g, [[4, 36], [10, 47]], B, 5.5);
      g.beginPath(); g.ellipse(0, 30, 9, 12, 0, 0, 7); g.fillStyle = B; g.fill(); g.beginPath(); g.ellipse(2, 31, 5.5, 8, 0, 0, 7); g.fillStyle = F; g.fill();
      pen.dot(g, -10, 13, 4.4, B); pen.dot(g, 11, 13, 4.4, B); pen.dot(g, -10, 13, 2.3, F); pen.dot(g, 11, 13, 2.3, F);
      pen.dot(g, 0, 13, 10, B); g.beginPath(); g.ellipse(1, 15, 7.4, 6.6, 0, 0, 7); g.fillStyle = F; g.fill();
      pen.dot(g, -2, 12, 1.4, '#2a2320'); pen.dot(g, 4, 12, 1.4, '#2a2320'); g.beginPath(); g.arc(1, 15.5, 3, .2, PI - .2); g.strokeStyle = '#7a3f2c'; g.lineWidth = 1.4; g.stroke();
    });
  }

  /* ══ 2. 거꾸로 풀기 ══ */
  const TAN = [.5, .75, 1], TN = ['½', '¾', '1'], CELL = [[2, 1], [4, 3], [1, 1]], Rm = M.RAMP, S2 = .5;
  const LD = s => M.ledger(1, s.u, s.f), OK = s => LD(s).vq > .05, FL = s => M.flight(LD(s).vq, TAN[s.p]), VY = s => (OK(s) ? -FL(s).vy : 0), ON = s => OK(s) && FL(s).on === 'slope';
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, yb = h - (small ? 18 : 40), k = min(W / 22.4, (yb - A.y0 - (small ? 30 : 62)) / 8.3), x0 = A.x0 + (W - 22.4 * k) / 2 + 1.4 * k;
    return {k, yb, X: x => x0 + x * k, Y: y => yb - y * k};
  };
  const car = (g, x, y, a, z) => at(g, x, y, a, z, () => {
    pen.box(g, -24, -17, 48, 11, 5, '#f0b429'); pen.box(g, -24, -11, 48, 3.4, 1, '#d79414');
    g.beginPath(); g.moveTo(-14, -16); g.lineTo(-8, -26); g.lineTo(7, -26); g.lineTo(15, -16); g.closePath(); g.fillStyle = '#f7c64f'; g.fill();
    pen.area(g, [[-10, -17], [-6, -24], [-1, -24], [-1, -17]], '#cfe6f7'); pen.area(g, [[2, -17], [2, -24], [6, -24], [11, -17]], '#cfe6f7');
    pen.box(g, -27, -21, 6, 4, 1, '#d79414');
    for (const q of [-14, 14]) { pen.dot(g, q, -6, 6.6, '#2f3a45'); pen.dot(g, q, -6, 2.8, '#c9d3dc'); }
    pen.dot(g, 22, -13, 2, '#fff');
  });
  /* 한 번 달리는 동안의 때: 비탈 → 꼭대기 → 공중 */
  const trip = (s, flat) => {
    const L = LD(s), run = M.rampRun(1, s.u, s.f), go = run.end === 'top' && L.vq > .05, tr = run.tEnd, tp = go ? min(3, Rm.plat / L.vq) : 0, fl = M.flight(go ? L.vq : 0, flat ? 0 : TAN[s.p]);
    return {L, run, go, tr, tq: tr + tp, tp, fl, end: go ? tr + tp + fl.t : tr};
  };
  const pose = (s, q, t) => {
    if (t < q.tr || !q.go) { const e = M.rampAt(q.run, t), x = e.s * Rm.cos, y = e.s * Rm.sin; return {x, y, a: -atan2(Rm.sin, Rm.cos), K: .5 * e.v * e.v, U: 10 * y, Q: s.f * M.bandPath(q.run, t), Ky: 0, ph: 0}; }
    const v = q.L.vq;
    if (t < q.tq) return {x: 6 + Rm.plat * (t - q.tr) / q.tp, y: 8, a: 0, K: .5 * v * v, U: 80, Q: q.L.loss, Ky: 0, ph: 1};
    const u = min(t - q.tq, q.fl.t), vy = 10 * u;
    return {x: Rm.qx + v * u, y: 8 - 5 * u * u, a: atan2(vy, v), K: .5 * v * v, Ky: .5 * vy * vy, U: 80 - .5 * vy * vy, Q: q.L.loss, ph: 2, u, vy, f: u / q.fl.t};
  };
  const yard = (g, w, h, m, G, s) => {
    const {small, ui} = m, {X, Y, yb, k} = G;
    pen.fade(g, 0, 0, w, yb, '#fdeedd', '#fffaf3');
    g.beginPath(); g.moveTo(0, yb); for (let i = 0; i <= 12; i++) g.lineTo(w * i / 12, yb - (small ? 14 : 30) - (small ? 9 : 20) * sin(i * 1.7) - (small ? 4 : 8) * cos(i * 3.1)); g.lineTo(w, yb); g.closePath(); g.fillStyle = '#f4dfc6'; g.fill();
    pen.fade(g, 0, yb, w, h - yb, '#cfc6bd', '#bdb2a7');
    pen.line(g, [[0, yb], [w, yb]], '#a99d91', small ? 2 : 3);
    if (ui.card) return;
    /* 비탈 */
    pen.area(g, [[X(0), yb], [X(6), Y(8)], [X(7), Y(8)], [X(7), yb]], '#e6ebf2');
    const W = small ? 1.6 : 3;
    for (let i = 1; i <= 7; i++) { const x = i, y = min(8, x * 4 / 3); pen.line(g, [[X(x), yb], [X(x), Y(y)]], '#b4c0cf', W); if (i > 1) { const x1 = i - 1, y1 = min(8, x1 * 4 / 3); pen.line(g, [[X(x1), yb - (yb - Y(y1)) * .02], [X(x), Y(y * .72)]], '#cbd4df', W * .8); } }
    pen.line(g, [[X(0), yb], [X(6), Y(8)], [X(7), Y(8)]], '#5b7493', small ? 4 : 7);
    if (s.f > 0 && !ui.bare) { const a = [X(2.5 * .6), Y(2.5 * .8)], b = [X(7.5 * .6), Y(7.5 * .8)]; pen.line(g, [a, b], HEAT, small ? 5 : 8); pen.line(g, [a, b], '#f0b5aa', small ? 1.8 : 3, [small ? 3 : 6, small ? 4 : 8]); }
    if (ui.flat) return;
    /* 푹신한 매트 */
    const t = TAN[s.p], x1 = 20, y1 = (x1 - Rm.foot) * t;
    pen.area(g, [[X(Rm.foot), yb], [X(x1), Y(y1)], [X(x1), yb]], '#efdcee');
    for (let x = 14; x < x1; x += 1.5) pen.line(g, [[X(x), yb], [X(x), Y((x - Rm.foot) * t)]], '#e0c3de', W);
    const n = small ? 3 : 6, sl = Math.atan(t), ox = sin(sl) * n, oy = cos(sl) * n;
    pen.line(g, [[X(Rm.foot) + ox, yb + oy - 1], [X(x1) + ox, Y(y1) + oy]], '#b766ad', n * 2);
  };
  /* 에너지 장부: 처음 에너지가 어디로 갔는지 한 줄로 */
  const book = (g, m, G, it) => {
    const {w, A, small, fs} = m, x0 = small ? 10 : max(A.x0 + 16, G.X(.2)), x1 = small ? w - 10 : G.X(20), y = A.y0 + (small ? 2 : 14), H = small ? 23 : 32, sum = it.reduce((a, e) => a + max(0, e[1]), 0) || 1;
    pen.box(g, x0 - 3, y - 3, x1 - x0 + 6, H + 6, 7, '#fff');
    let x = x0;
    for (const [n, v, c, t] of it) {
      const W = (x1 - x0) * max(0, v) / sum;
      if (W < .5) continue;
      g.fillStyle = c; g.fillRect(x, y, W, H);
      const full = `${n} ${num(v)} J`, q = pen.wide(g, full, fs) + 8 < W ? full : pen.wide(g, `${num(v)} J`, fs) + 4 < W ? `${num(v)} J` : '';
      if (q) pen.text(g, q, x + W / 2, y + H / 2 + .5, fs, {c: t, w: 600, halo: 0});
      x += W;
    }
  };
  const LIST = p => [['옆', p.K, 'rgba(35,96,196,.24)', '#1b4ea3'], ['아래', p.Ky, 'rgba(217,100,12,.3)', DNT], ['높이', p.U, 'rgba(31,127,76,.24)', '#17663c'], ['마찰', p.Q, 'rgba(201,58,46,.24)', '#a52d22']];
  const back = {
    k: '거꾸로', nick: '거꾸로 풀기',
    s: {u: 16, f: 6, p: 0}, b: {u: 16, f: 6, p: 0}, act: 'u', cols: '1fr 1fr 1.1fr 1.05fr',
    n: {
      u: {i: 1, at: [0, 0], n: '처음 속력', u: 'm/s', d: 1, min: 14, max: 18, step: .5, c: INK},
      f: {i: 1, at: [0, 1], n: '마찰력', u: 'N', min: 0, max: 8, step: 1, c: HEAT},
      v: {at: [1, 0], n: '떠나는 속력', u: 'm/s', d: 1, c: SPD, plain: 1, f: s => LD(s).vq, e: s => `√(${tint(INK, trim(s.u) + '²')} − 160 − 10 × ${tint(HEAT, num(s.f))})`},
      p: {i: 1, at: [1, 1], n: '매트의 기울기', opts: TN, c: END},
      y: {at: [2, .5], n: '닿을 때 아래 속력', u: 'm/s', d: 1, c: DN, t: DNT, plain: 1, f: VY, e: s => (OK(s) ? `10 × ${num(FL(s).t, 2)}초` : '떠나지 못해요')},
      a: {at: [3, 0], n: '매트와 이루는 각', c: END, un: s => (ON(s) ? '°' : ''), f: s => (ON(s) ? FL(s).angle / RAD : 0), fmt: (x, s) => (ON(s) ? num(x) : '안 닿음'), tag: () => '', plain: 1, e: s => `아래 속력이 옆의 ${OK(s) ? trim(VY(s) / LD(s).vq) : '0'}배`},
      W: {at: [3, 1], n: '중력이 한 일', u: 'J', d: 1, c: DN, t: DNT, plain: 1, f: s => VY(s) ** 2 / 2, e: s => `½ × 1 × ${tint(DNT, num(VY(s), 1) + '²')}`},
    },
    l: [['u', 'v', '높이와 마찰을 빼고'], ['f', 'v'], ['v', 'y'], ['p', 'y'], ['y', 'a'], ['y', 'W']],
    claim({s}) { return !OK(s) ? '꼭대기까지<br>올라가지 못해요' : !ON(s) ? '매트에 못 미쳐<br>바닥에 떨어져요' : `매트와 ${num(FL(s).angle / RAD)}°를 이루며<br>닿아요`; },
    steps: [
      {
        k: '예상', h: '매트에 똑바로 닿을 때<br>어느 쪽 속력이 더 클까요?', p: '1 kg인 장난감 자동차가 꼭대기를 옆으로 6 m/s로 떠나 기울기가 ½인 매트에 수직으로 닿아요.',
        s: {u: 16, f: 6, p: 0}, show: [], fix: 1, ui: {wait: 1, from: 'q', bare: 1, nt: 1}, ask: ['옆으로 가는 속력', '아래로 가는 속력', '둘이 같다'], ok: 1,
        a: {h: '아래로 12 m/s<br>옆의 2배예요', p: ['옆은 6 m/s 그대로예요. 떨어지는 동안 아래로만 점점 빨라져요.', '맞아요. 옆은 6 m/s 그대로이고 아래로만 점점 빨라져요.', '매트의 기울기가 1일 때만 둘이 같아요. 이 매트는 더 완만해요.'], show: ['y'], ui: {from: 'q', tri: 1, bare: 1, nt: 1}},
        go: '왜 2배일까요?',
      },
      {
        k: '방향', h: '똑바로 닿으면<br>두 속력의 비가 정해져요', p: '매트는 옆으로 2칸 갈 때 1칸 올라가요. 여기에 수직인 화살표는 옆으로 1칸, 아래로 2칸이에요. 그래서 옆이 6 m/s면 아래는 12 m/s예요.',
        s: {u: 16, f: 6, p: 0}, show: ['y'], lit: ['p', 'y'], fix: 1, ui: {card: 1, nt: 1},
      },
      {
        k: '시간', h: '아래로 12 m/s가 되려면<br>1.2초가 걸려요', p: '1초에 10 m/s씩 빨라지니까요. 자동차를 0.2초마다 그렸어요. 옆 화살표는 그대로이고 아래 화살표만 2 m/s씩 길어져요.',
        s: {u: 16, f: 6, p: 0}, show: ['v', 'y'], lit: ['v', 'y'], fix: 1, ui: {from: 'q', strobe: 1, bare: 1, nt: 1},
      },
      {
        k: '일', h: '중력이 한 일 72 J은<br>모두 아래 속력으로 가요', p: '옆 몫 18 J은 그대로예요. 7.2 m 떨어지며 높이 에너지가 72 J 줄었는데, 이것이 바로 중력이 한 일이에요. 같은 것을 두 이름으로 부르니 둘 다 더하면 두 번 세는 거예요.',
        s: {u: 16, f: 6, p: 0}, show: ['v', 'y', 'W'], lit: ['y', 'W'], fix: 1, ui: {from: 'q', book: 1, tri: 1, bare: 1, fall: 1, nt: 1},
      },
      {
        k: '비탈', h: '비탈에서는 높이와 마찰이<br>에너지를 가져가요', p: '처음 128 J에서 높이로 80 J, 마찰로 6 N × 5 m = 30 J이 나가고 18 J이 남아요. 그래서 6 m/s예요. 마찰은 내려올 때도 똑같이 에너지를 가져가요.',
        s: {u: 16, f: 6, p: 0}, show: ['v', 'y', 'W'], lit: ['u', 'f', 'v'], fix: 1, ui: {to: 'q', book: 1, ramp: 1, nt: 1},
      },
      {
        k: '합치기', h: '뒤에서부터 풀면<br>한 줄로 이어져요', p: '닿는 방향에서 아래 속력을, 아래 속력에서 시간과 일을 구해요. 비탈은 떠나는 속력 6 m/s만 알면 따로 풀 수 있어요.',
        s: {u: 16, f: 6, p: 0}, fix: 1, ui: {book: 1, tri: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => back.claim(m), p: '처음 속력과 마찰력, 매트의 기울기를 바꿔 90°로 닿게 해 보세요. <b>½mv₁² − mgH − f × 5 m = ½mv²</b>', s: {u: 17, f: 6, p: 0}, ui: {book: 1, tri: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '공중에서 중력이 한 일은<br>몇 J일까요?', p: '1 kg인 자동차가 옆으로 6 m/s로 떠나 이 매트에 수직으로 닿았어요. 매트는 옆으로 4칸 갈 때 3칸 올라가요.',
            s: {u: 16, f: 6, p: 1}, b: {u: 16, f: 6, p: 0}, act: 'p', show: [], lit: [], fix: 1, keep: 1, ui: {card: 1, q: 1, nt: 1}, after: {q: 0}, ask: ['18 J', '32 J', '50 J'], ok: 1,
            yes: '맞았어요. 32 J이에요', yp: '수직인 화살표는 옆으로 3칸, 아래로 4칸이라 아래 속력이 8 m/s예요. ½ × 1 × 8² = 32 J이 중력이 한 일이에요.',
            why: ['옆으로 가는 몫이에요. 중력은 옆 속력을 바꾸지 못해요.', '', '닿을 때의 운동 에너지를 모두 센 값이에요. 떠날 때 이미 가지고 있던 몫이 있어요.'],
          },
          {
            h: '마찰 구간에서 받은<br>마찰력은 몇 N일까요?', p: '1 kg인 자동차가 14 m/s로 출발해 8 m 높이의 꼭대기를 4 m/s로 떠났어요. 마찰 구간은 5 m예요.',
            s: {u: 14, f: 2, p: 0}, b: {u: 16, f: 6, p: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, flat: 1, given: 1, nt: 1}, after: {wait: 0, given: 0, book: 1, to: 'q', ramp: 1}, ask: ['2 N', '3.6 N', '10 N'], ok: 0,
            yes: '맞았어요. 2 N이에요', yp: '처음 98 J에서 높이로 80 J이 나가고 8 J이 남았으니 마찰로 10 J을 잃었어요. 10 J ÷ 5 m = 2 N이에요.',
            why: ['', '꼭대기를 떠날 때 남은 운동 에너지도 빼야 해요.', '마찰로 잃은 에너지예요. 힘은 여기에서 한 번 더 구해야 해요.'],
          },
          {
            h: '꼭대기를 떠날 때<br>속력은 얼마였을까요?', p: '매트를 치웠더니 8 m 아래 바닥에 14 m/s로 떨어졌어요. 어느 쪽으로 비스듬히 닿았는지는 몰라요.',
            s: {u: 16, f: 6, p: 0}, b: {u: 16, f: 6, p: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, flat: 1, from: 'q', drop: 1, bare: 1, nt: 1}, after: {wait: 0, drop: 2}, ask: ['6 m/s', '약 13 m/s', '약 19 m/s'], ok: 0,
            yes: '맞았어요. 6 m/s예요', yp: 'v² = 14² − 2 × 10 × 8 = 36이에요. 운동 에너지에는 방향이 없어서 닿는 각을 몰라도 빠르기만으로 구할 수 있어요.',
            why: ['', '8 m를 떨어지며 얻은 아래 속력이에요. 떠날 때의 속력은 닿을 때의 에너지에서 이만큼을 빼야 나와요.', '떨어지며 얻은 에너지를 더했어요. 떠날 때는 닿을 때보다 에너지가 적었을까요, 많았을까요?'],
          },
          {
            h: '매트에 똑바로 닿도록<br>처음 속력을 맞춰 보세요', p: '마찰 구간을 없애고 매트를 옆으로 4칸에 3칸 올라가게 세웠어요. 아래의 처음 속력을 바꾼 다음 출발시켜 보세요.',
            s: {u: 17, f: 0, p: 1}, b: {u: 16, f: 6, p: 0}, act: 'u', show: [], lit: ['u'], fix: ['f', 'p'], ui: {wait: 1, nt: 1}, after: {tri: 1, book: 1}, btn: '출발', throw: m => trip(m.s).end / S2 + .9,
            ok: m => ON(m.s) && abs(FL(m.s).angle / RAD - 90) < 2, yes: '맞았어요. 15 m/s예요', yp: '떠나는 속력이 약 8.1 m/s, 닿을 때 아래 속력이 약 10.7 m/s예요. 둘의 비가 3 : 4라서 매트에 똑바로 닿아요.',
            no: ({s}) => (!ON(s) ? '매트에 닿지 못했어요. 더 빠르게 출발해 보세요.' : LD(s).vq > 8.06 ? '너무 누워서 닿았어요. 옆 속력이 아래 속력의 ¾배가 되어야 해요.' : '너무 서서 닿았어요. 옆 속력이 아래 속력의 ¾배가 되어야 해요.'),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'p', x: G.X(20), y: G.Y((20 - Rm.foot) * TAN[m.s.p]), r: m.small ? 30 : 44}]; },
    pull(m, id, x, y) { const G = geo2(m), t = (G.yb - y) / G.k / (20 - Rm.foot); m.set({p: t < .625 ? 0 : t < .875 ? 1 : 2}, 'p'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo2(m), {X, Y, k, yb} = G, q = trip(s, ui.flat), cz = small ? .56 : 1.02, a = small ? 4.6 : 8.6;
      yard(g, w, h, m, G, s);
      if (ui.card) return card(g, w, h, m);
      const t0 = ui.from === 'q' ? q.tq : 0, t1 = ui.to === 'q' ? q.tq : q.end, lead = ui.from === 'q' ? .25 : .3, sp = S2;
      const lap = t1 - t0, pp = ui.wait ? 0 : still ? lap : clamp((m.t * sp) % (lap + lead + 1.1) - lead, 0, lap), t = t0 + pp, e = pose(s, q, t), fin = !ui.wait && pp >= lap - 1e-6;
      const F = q.fl, Lx = X(F.x), Ly = Y(F.y), v = q.L.vq;
      if (q.go && !ui.wait && !ui.ramp) {
        const pt = u => [X(7 + v * u), Y(8 - 5 * u * u)];
        pen.line(g, Array.from({length: 41}, (_, i) => pt(F.t * i / 40)), 'rgba(70,89,106,.28)', small ? 2.4 : 4);
      }
      if (ui.strobe) for (let i = 0; i <= 6; i++) {
        const u = i * .2, x = X(7 + v * u), y = Y(8 - 5 * u * u);
        if (u > (e.u || 0) + 1e-6) break;
        pen.arrow(g, x, y, x + v * a * .62, y, SPD, small ? 3 : 5);
        if (i) pen.arrow(g, x, y, x, y + 10 * u * a * .62, DN, small ? 3 : 5);
        pen.dot(g, x, y, small ? 3 : 5, INK);
      }
      /* 자동차. 공중에서는 앞코가 길을 따라간다 */
      const hl = 25 * cz * (e.ph === 2 ? e.f : 0);
      if (!(ui.strobe && fin)) car(g, X(e.x) - cos(e.a) * hl, Y(e.y) - sin(e.a) * hl, e.a, cz);
      if (ui.tri && fin && q.go) {
        const x0 = Lx - v * a, y0 = Ly + F.vy * a, sm = small ? 4 : 7;
        pen.arrow(g, x0, y0, Lx, y0, SPD, sm);
        pen.arrow(g, Lx, y0, Lx, Ly, DN, sm);
        pen.arrow(g, x0, y0, Lx, Ly, END, sm);
        pen.chip(g, `${num(v, 1)} m/s`, (x0 + Lx) / 2 + (small ? 6 : 0), y0 - (small ? 13 : 21), fs, {c: SPD, W: w});
        pen.chip(g, `${num(-F.vy, 1)} m/s`, Lx + (small ? 6 : 12), y0 + (Ly - y0) * .42, fs, {al: 'left', c: DNT, W: w});
        if (F.on === 'slope') pen.chip(g, `${num(F.angle / RAD)}°`, x0 + (Lx - x0) * .3 - (small ? 8 : 16), y0 + (Ly - y0) * .72, fs, {al: 'right', c: END, W: w});
      }
      if (ui.wait && ui.from === 'q' && !ui.drop) { pen.arrow(g, X(7.7), Y(8.35), X(7.7) + 6 * a, Y(8.35), SPD, small ? 4 : 7); pen.chip(g, '6 m/s', X(7.7) + 6 * a + (small ? 5 : 10), Y(8.35), fs, {al: 'left', c: SPD, W: w}); pen.chip(g, '1 kg', X(6.2), Y(8) + (small ? 15 : 28), fs, {c: INK, W: w}); pen.text(g, '?', Lx, Ly - (small ? 16 : 26), small ? 22 : 34, {c: END, w: 700}); }
      if (ui.strobe && fin) { pen.chip(g, '1.2초, 12 m/s', Lx + (small ? 6 : 14), Ly - (small ? 22 : 34), fs, {al: 'left', c: DNT, W: w}); }
      if (ui.fall) { const x = X(small ? 8 : 7.7); pen.line(g, [[x, Ly], [Lx, Ly]], 'rgba(31,127,76,.55)', 1.6, [5, 5]); pen.span(g, x, Y(8), x, Ly, HI, small ? 2.4 : 3.4, small ? 4 : 6); pen.chip(g, '7.2 m', x + (small ? 5 : 10), (Y(8) + Ly) / 2 + (small ? 14 : 24), fs, {al: 'left', c: HI, W: w}); }
      if (ui.ramp || ui.given) {
        const x = X(7) + (small ? 10 : 24);
        pen.span(g, x, Y(8), x, yb, HI, small ? 2.4 : 3.4, small ? 4 : 6);
        pen.chip(g, '8 m', x + (small ? 5 : 10), Y(4), fs, {al: 'left', c: HI, W: w});
        pen.chip(g, small ? '5 m' : `마찰 구간 5 m`, X(3) - (small ? 8 : 18), Y(4) - (small ? 14 : 26), fs, {al: 'right', c: HEAT, W: w});
        pen.chip(g, `${trim(s.u)} m/s`, X(-.2), yb + (small ? 5 : 20), fs, {c: INK, W: w});
        if (ui.given || fin) { pen.arrow(g, X(7) + (small ? 2 : 4), Y(8.35), X(7) + (small ? 2 : 4) + v * a, Y(8.35), SPD, small ? 4 : 7); pen.chip(g, `${trim(v)} m/s`, X(7) + v * a + (small ? 8 : 16), Y(8.35), fs, {al: 'left', c: SPD, W: w}); }
      }
      if (ui.drop) {
        const x = X(small ? 8 : 7.8);
        pen.span(g, x, Y(8), x, yb, HI, small ? 2.4 : 3.4, small ? 4 : 6);
        pen.chip(g, '8 m', x + (small ? 5 : 10), Y(4), fs, {al: 'left', c: HI, W: w});
        pen.arrow(g, X(7.7), Y(8.35), X(7.7) + 6 * a, Y(8.35), SPD, small ? 4 : 7);
        pen.chip(g, ui.drop === 2 ? '6 m/s' : '? m/s', X(7.7) + 6 * a + (small ? 5 : 10), Y(8.35), fs, {al: 'left', c: SPD, W: w});
        if (ui.wait) { for (let i = 0; i < 7; i++) pen.dot(g, X(14.6) + (small ? 9 : 17) * cos(PI + i * PI / 6), yb - (small ? 9 : 17) * abs(sin(PI + i * PI / 6)), small ? 1.8 : 3, '#a99d91'); pen.chip(g, '14 m/s', X(14.6), yb - (small ? 24 : 42), fs, {c: END, W: w}); }
        else if (fin) { pen.arrow(g, Lx - v * a, Ly + F.vy * a, Lx, Ly, END, small ? 4 : 7); pen.chip(g, '14 m/s', Lx + (small ? 6 : 14), Ly - (small ? 22 : 42), fs, {al: 'left', c: END, W: w}); }
      }
      if (ui.book) book(g, m, G, LIST(e).slice(0, ui.from === 'q' ? 3 : 4).map((r, i) => (i === 0 && e.ph === 0 ? ['운동', ...r.slice(1)] : r)));
      if (ui.k) { const x = X(20), y = Y((20 - Rm.foot) * TAN[s.p]); pen.knob(g, x, y, END, 'y', m.hot === 'p' || m.hold === 'p', small ? 11 : 14); pen.chip(g, `기울기 ${TN[s.p]}`, x + (small ? 0 : 10), min(yb - 10, y + (small ? 25 : 38)), fs, {al: 'right', c: END, W: w}); }
      if (!small && !ui.wait) pen.text(g, '자동차는 크게 그렸어요', X(20.1), yb + 21, 13, {al: 'right', c: '#6a5f55', halo: 0});
    },
  };
  /* 모눈 위에 매트와 속도를 크게 그린 그림 */
  function card(g, w, h, m) {
    const {s, A, ui, small, fs} = m, t = TAN[s.p], W = w - A.x0, y0 = A.y0 + (small ? 2 : 8), y1 = h - (small ? 5 : 16), U = min((y1 - y0 - 8) / 3.3, W / 5.2), cw = min(W - 12, 5.1 * U), cx = A.x0 + (W - cw) / 2, ox = cx + cw * .44, oy = y0 + (y1 - y0) * .73, X = x => ox + x * U, Y = y => oy - y * U, r = small ? 1.6 : 1;
    pen.box(g, cx, y0, cw, y1 - y0, small ? 10 : 16, 'rgba(255,255,255,.96)');
    g.save();
    g.beginPath(); g.roundRect(cx, y0, cw, y1 - y0, small ? 10 : 16); g.clip();
    for (let i = -8; i <= 8; i++) { pen.line(g, [[X(i / 2), y0], [X(i / 2), y1]], '#e6ebf0', 1.4 / r); pen.line(g, [[cx, Y(i / 2)], [cx + cw, Y(i / 2)]], '#e6ebf0', 1.4 / r); }
    pen.area(g, [[X(-4), Y(-4 * t)], [X(4), Y(4 * t)], [X(4), y1 + 40], [X(-4), y1 + 40]], '#f3e3f2');
    pen.line(g, [[X(-4), Y(-4 * t)], [X(4), Y(4 * t)]], '#b766ad', small ? 5 : 9);
    g.restore();
    /* 매트의 기울기 */
    const mx = 2, my = 2 * t, [c1, c2] = CELL[s.p], z = small ? 4 : 6.5;
    pen.line(g, [[X(0), Y(0)], [X(mx), Y(0)]], '#8c4a83', small ? 2 : 3, [6, 5]); pen.line(g, [[X(mx), Y(0)], [X(mx), Y(my)]], '#8c4a83', small ? 2 : 3, [6, 5]);
    pen.chip(g, `${c1}칸`, X(mx / 2), Y(0) + (small ? 14 : 24), fs, {c: '#8c4a83', W: w}); pen.chip(g, `${c2}칸`, X(mx) + (small ? 5 : 10), Y(my * .42), fs, {al: 'left', c: '#8c4a83', W: w});
    /* 닿는 속도 */
    const vx = 2 * t, vy = 2, sl = Math.atan(t), q = (small ? 11 : 20);
    pen.arrow(g, X(-vx), Y(vy), X(0), Y(vy), SPD, z); pen.arrow(g, X(0), Y(vy), X(0), Y(0), DN, z); pen.arrow(g, X(-vx), Y(vy), X(0), Y(0), END, z);
    const n = [-sin(sl) * q, -cos(sl) * q], d = [cos(sl) * q, -sin(sl) * q];
    pen.line(g, [[X(0) - d[0], Y(0) - d[1]], [X(0) - d[0] + n[0], Y(0) - d[1] + n[1]], [X(0) + n[0], Y(0) + n[1]]], INK, 2);
    const Vy = 6 / t;
    pen.chip(g, ui.q ? '6 m/s' : `${c2}칸, 6 m/s`, X(-vx / 2), Y(vy) - (small ? 14 : 23), fs, {c: SPD, W: w});
    pen.chip(g, ui.q ? '? m/s' : `${c1}칸, ${trim(Vy)} m/s`, X(0) + (small ? 6 : 13), Y(vy * .62), fs, {al: 'left', c: DNT, W: w});
    if (!ui.q && ui.after !== 0 && s.p === 1) pen.chip(g, '32 J', X(0) + (small ? 6 : 13), Y(vy * .62) + (small ? 27 : 38), fs, {al: 'left', c: DNT, W: w});
  }

  Flow.add('A2-07', {parts: [slide, back]});
})();
