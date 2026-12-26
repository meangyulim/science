/* III1-10 중첩 원리: 줄 양 끝에서 보낸 두 혹, 마주 달리는 똑같은 두 물결. 계산은 III1-10-model.js
   혼자 왔을 때의 높이 둘을 자리마다 더하면 줄의 모양이 된다. 지나간 뒤에는 서로 흔적을 남기지 않는다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III1_10;
  const {min, max, abs, round, PI, cos, sin} = Math;
  const ONE = C.blue, TWO = C.plum, SUM = C.orange, SUMT = C.orangeT, PLACE = '#3f5468', RED = '#c8372d', NODE = C.green, SKIN = '#f0c8a4';
  const cm = v => num(v, 1) + ' cm', sign = v => (v < -.05 ? '−' : v > .05 ? '+' : '') + num(abs(v), 1);
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e0eefa', '#f3f9fe');
  const curve = (f, a, b, X, Y, n = 160) => Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [X(x), Y(f(x))]; });
  /* 꼬아 만든 주황색 줄 */
  const rope = (g, p, z, a = 1) => {
    g.save();
    g.globalAlpha = a;
    pen.line(g, p.map(q => [q[0] + z * .15, q[1] + z * .4]), 'rgba(40,50,70,.13)', z);
    pen.line(g, p, '#b9580f', z);
    pen.line(g, p, '#ee8a3a', z * .68);
    pen.line(g, p, 'rgba(255,236,214,.85)', z * .3, [z * .42, z * .74]);
    g.restore();
  };
  const hand = (g, x, y, h, z, side) => {
    g.save();
    g.translate(x, y);
    g.scale(side * z, z);
    const ey = max((h - y) / z + 20, 110), ex = -30, q = .42, ax = mix(0, ex, q), ay = mix(0, ey, q);
    pen.line(g, [[-5, 8], [ex, ey]], '#d9a57d', 27);
    pen.line(g, [[-5, 8], [ex, ey]], SKIN, 24);
    pen.line(g, [[ax, ay], [ex, ey]], side > 0 ? '#2f7fd0' : '#b04ba4', 36, [1e4]);
    pen.line(g, [[ax, ay], [mix(0, ex, q + .06), mix(0, ey, q + .06)]], side > 0 ? '#1f69b4' : '#8c3480', 37, [1e4]);
    pen.box(g, -19, -15, 35, 31, 12, '#d9a57d');
    pen.box(g, -18, -14, 33, 29, 11, SKIN);
    for (const a of [-7, 0, 7]) pen.line(g, [[3, a], [13, a]], '#d9a57d', 1.8);
    pen.line(g, [[-9, -9], [5, -12]], '#e3b48d', 7);
    g.restore();
  };
  const button = (g, t, k, px) => {
    g.save();
    g.shadowColor = 'rgba(30,60,90,.22)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 1.5;
    pen.box(g, k.x - k.w, k.y - k.h, k.w * 2, k.h * 2, 8, '#fff');
    g.restore();
    pen.text(g, t, k.x, k.y + .5, px, {w: 600, halo: 0});
  };
  const ring = (g, x, y, r, c) => { pen.dot(g, x, y, r, '#fff'); g.strokeStyle = c; g.lineWidth = r * .42; g.stroke(); };

  /* ── 1. 두 혹: 폭 4 cm, 1초에 1 cm, 처음 두 꼭대기 사이 10 cm ── */
  const LEN = 20, V = 1, pa = s => ({h: s.a, x0: 5, v: V, dir: 1, w: 4}), pb = s => ({h: s.b, x0: 15, v: V, dir: -1, w: 4});
  const ya = (s, x = s.x) => M.pulseY(x, s.t, pa(s)), yb = (s, x = s.x) => M.pulseY(x, s.t, pb(s)), RUN = 1.35;
  const state = (s, p) => { const [a, b] = M.visit(s.x, p); return s.t <= a ? 0 : s.t >= b ? 2 : 1; };
  const note = (s, p, who) => [`${who}가 아직 오지 않았어요`, `${who}가 지나가는 중이에요`, `${who}는 이미 지나갔어요`][state(s, p)];
  const top = s => max(1, s.a, s.b, s.a + s.b) * 1.12, low = s => min(-.35, s.a, s.b, s.a + s.b) * 1.12;
  const geo = m => {
    const {w, A, small, ui} = m, H = A.y1 - A.y0, X0 = A.x0 + (small ? 30 : 54), X1 = w - (small ? 30 : 60), k = (X1 - X0) / LEN;
    const yc = A.y0 + H * (ui.table ? .46 : ui.gap ? .6 : small ? .54 : .52), ky = min(k * 1.6, H * (ui.table ? .33 : ui.gap ? .44 : .43) / (ui.table ? 4.2 : ui.hs & 1 ? 6 : 4.7));
    return {X0, X1, k, ky, yc, X: x => X0 + x * k, Y: y => yc - y * ky, yk: A.y1 - (small ? 22 : 30), go: {x: w - (small ? 40 : 62), y: A.y0 + (small ? 10 : 14), w: small ? 34 : 48, h: small ? 14 : 18}};
  };
  /* P 에서 두 높이를 이어 붙인 화살표 */
  const vec = (g, m, x, G, a, b, o = {}) => {
    const {small, w, fs} = m, z = small ? 4.5 : 7, W = o.thin ? (small ? 2 : 3) : small ? 4 : 6, X = G.X(x), d = o.thin ? 0 : z;
    if (abs(a) > .06) pen.arrow(g, X - d, G.Y(0), X - d, G.Y(a), ONE, W);
    if (abs(b) > .06) pen.arrow(g, X + d, G.Y(a), X + d, G.Y(a + b), TWO, W);
    if (o.thin) return;
    if (abs(a) > .06 && abs(b) > .06) pen.line(g, [[X - d * 2, G.Y(a)], [X + d * 2.4, G.Y(a)]], 'rgba(63,84,104,.6)', 1.4, [4, 3]);
    if (small && G.ky < 13) return;
    if (abs(a) > .24) pen.chip(g, sign(a), X - d - (small ? 7 : 12), G.Y(a / 2), fs, {al: 'right', c: ONE, W: w});
    if (abs(b) > .24) pen.chip(g, sign(b), X + d + (small ? 7 : 12), G.Y(a + b / 2), fs, {al: 'left', c: TWO, W: w});
  };
  const pulse = {
    k: '두 혹', nick: '두 혹의 만남', s: {t: 0, x: 10, a: 3, b: 1}, b: {t: 0}, act: 't', fork: 't', cols: '1fr 1.15fr 1.25fr',
    n: {
      t: {i: 1, at: [0, .5], n: '지난 시간', u: '초', d: 1, min: 0, max: 10, step: .1, c: PLACE, tag: () => ''},
      A: {at: [1, 0], n: 'A만 왔다면 P의 높이', u: 'cm', d: 1, c: ONE, f: s => ya(s), tag: () => '', lo: low, hi: top, e: s => note(s, pa(s), 'A')},
      B: {at: [1, 1], n: 'B만 왔다면 P의 높이', u: 'cm', d: 1, c: TWO, f: s => yb(s), tag: () => '', lo: low, hi: top, e: s => note(s, pb(s), 'B')},
      y: {
        at: [2, .5], n: 'P에서 줄의 높이', u: 'cm', d: 1, c: SUM, t: SUMT, f: s => ya(s) + yb(s), tag: () => '', lo: low, hi: top,
        e: s => { const b = yb(s), n = b < -.05; return `${tint(ONE, num(ya(s), 1))} + ${n ? '(' : ''}${tint(TWO, num(b, 1))}${n ? ')' : ''}`; },
        under(g, x, y, w, h, m) { for (const [f, c] of [[ya, ONE], [yb, TWO]]) pen.line(g, Array.from({length: 61}, (_, i) => [x(i / 6), y(f({...m.s, t: i / 6}))]), c, 1.6, [4, 3]); },
      },
    },
    l: [['t', 'A', '두 혹이 따로 달려가요'], ['t', 'B'], ['A', 'y', '그 자리에서 더해요'], ['B', 'y']],
    claim({s}) {
      const a = state(s, pa(s)), b = state(s, pb(s));
      if (a === 1 && b === 1) return `두 높이를 더해서<br>P는 지금 ${cm(ya(s) + yb(s))}예요`;
      if (a === 1 || b === 1) return `P에는 지금<br>${a === 1 ? 'A' : 'B'}만 와 있어요`;
      return a === 0 && b === 0 ? 'P에는 아직<br>아무것도 오지 않았어요' : a && b ? '둘 다 지나가서<br>P는 제자리로 돌아왔어요' : `${a ? 'A' : 'B'}는 지나갔고<br>${a ? 'B' : 'A'}는 아직 오지 않았어요`;
    },
    enter(m, st) {
      const q = m.mem, ui = m.ui;
      q.run = !!ui.run && !still;
      q.wait = 0;
      if (ui.run && still && st && st.s) m.s.t = 5;
    },
    steps: [
      {
        k: '예상', h: '두 혹이 마주 달려와요.<br>만나면 어떻게 될까요?', p: '줄의 양 끝을 한 번씩 튕겨서 혹처럼 솟은 파동을 보냈어요. 이런 짧은 파동을 펄스라고 해요. 왼쪽 것이 더 높아요.',
        s: {t: 0, x: 10, a: 3, b: 1}, show: [], fix: 1, ui: {noP: 1, go: 0}, ask: ['부딪쳐 튕겨 나간다', '하나로 합쳐져 남는다', '서로 지나간다'],
        a: {
          h: '만난 순간 높아졌다가<br>서로 지나가요', show: [], ui: {noP: 1, run: 1, go: 0}, enter: m => { m.mem.run = !still; m.s.t = still ? 5 : 0; },
          p: ['튕겨 나갔다면 높은 혹이 왼쪽으로 돌아와야 해요. 그런데 높은 혹은 계속 오른쪽으로, 낮은 혹은 계속 왼쪽으로 가요.', '겹친 순간에는 하나처럼 보여요. 하지만 곧 둘로 갈라져서 저마다 가던 길을 가요.', '맞아요. 높은 혹은 계속 오른쪽으로, 낮은 혹은 계속 왼쪽으로 가요.'],
        },
        go: '겹친 순간 보기',
      },
      {
        k: '더하기', h: '겹친 자리의 높이는<br>두 높이를 더한 값이에요', p: '점선은 혼자 왔을 때의 모양이에요. 5초에 두 혹이 꼭 겹쳐서, 가운데의 줄은 3 + 1 = 4 cm까지 올라가요. 이것이 <b>중첩 원리</b>예요.',
        s: {t: 5, x: 10, a: 3, b: 1}, lit: ['A', 'B', 'y'], ui: {vec: 1, ghost: 1},
      },
      {
        k: '자리마다', h: '두 혹이 함께 받쳐 주는 자리로<br>P를 끌어 보세요', p: '6초에 멈춰 두었어요. 파란 점선과 보라 점선이 둘 다 솟은 자리를 찾아보세요.',
        s: {t: 6, x: 15, a: 3, b: 1}, fix: ['t'], lit: ['A', 'B', 'y'], ui: {vec: 1, ghost: 1, k: 1, go: 0, hint: 1}, need: m => !m.hold && m.used && abs(ya(m.s)) > .15 && abs(yb(m.s)) > .15,
        a: {h: '어느 자리에서나<br>두 높이를 더하면 줄이 돼요', p: '자리마다 두 화살표를 이어 붙인 끝을 따라가면 줄의 모양이에요. 한쪽만 와 있는 자리는 그 높이 그대로예요.', ui: {ghost: 1, comb: 1, k: 1, go: 0}},
      },
      {
        k: '골', h: '솟은 혹과 꺼진 혹이 만나면<br>그만큼 낮아져요', p: '위로 2 cm와 아래로 3 cm를 더하면 −1 cm예요. 아래쪽은 음수로 세요. 두 크기가 같으면 그 순간의 높이는 0이 돼요.',
        s: {t: 5, x: 10, a: 2, b: -3}, lit: ['A', 'B', 'y'], ui: {vec: 1, ghost: 1},
      },
      {
        k: '지나가면', h: '평평해진 다음 순간<br>두 혹이 다시 나타나요', p: '5초에는 더한 높이가 어디서나 0이에요. 그래도 줄은 화살표 쪽으로 움직이고 있어서 원래 모양이 되살아나요. 서로에게 흔적을 남기지 않는 이 성질이 <b>독립성</b>이에요.',
        s: {t: 1.5, x: 10, a: 2, b: -2}, jump: 1, show: [], ui: {film: 1, run: 1, noP: 1, from: 1.5, end: 8.5},
      },
      {
        k: '한 자리', h: 'P에는 3초부터 7초까지<br>둘이 함께 있어요', p: '혹이 P에 닿는 시각과 떠나는 시각을 적어 두면 언제 더할지 알 수 있어요. 두 막대가 겹친 동안에만 두 높이가 더해져요.',
        s: {t: 0, x: 10, a: 3, b: 1}, jump: 1, ui: {table: 1, run: 1, vec: 1, ghost: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => pulse.claim(m), p: '양 끝의 손잡이로 혹의 높이를 바꾸고, P도 끌어 보세요. 시간은 아래 막대로 앞뒤로 돌릴 수 있어요.', s: {t: 4.4, x: 10, a: 3, b: 1}, ui: {k: 1, hs: 3, vec: 1, ghost: 1}},
      {
        k: '문제', tasks: [
          {
            h: '10 cm 떨어진 두 혹은<br>언제 꼭 겹칠까요?', p: '높이는 3 cm와 1 cm이고, 둘 다 1초에 1 cm씩 가요.',
            s: {t: 0, x: 10, a: 3, b: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {gap: 1, noP: 1, go: 0}, after: {gap: 0, run: 1, end: 5, once: 1, top: 1}, then: m => { m.mem.run = !still; if (still) m.s.t = 5; }, ask: ['2.5초 뒤', '5초 뒤', '10초 뒤'], ok: 1,
            yes: '맞았어요. 5초 뒤예요', yp: '마주 오니까 1초에 2 cm씩 가까워져요. 10 ÷ 2 = 5초예요. 그때 줄은 3 + 1 = 4 cm까지 올라가요.',
            why: ['1초에 4 cm씩 가까워진다고 셈했어요. 한 혹은 1초에 1 cm만 가요.', '', '한쪽만 움직인다고 셈했어요. 두 혹이 서로에게 다가오고 있어요.'],
          },
          {
            h: '지나간 뒤 꺼진 혹의 깊이는<br>얼마일까요?', p: '위로 2 cm, 아래로 3 cm인 두 혹이 완전히 겹쳐서 지금은 1 cm만 꺼져 보여요.',
            s: {t: 5, x: 10, a: 2, b: -3}, show: [], keep: 1, lit: [], fix: 1, ui: {noP: 1, go: 0, top: 1}, after: {run: 1, end: 9, once: 1, top: 1}, then: m => { m.mem.run = !still; if (still) m.s.t = 9; }, ask: ['1 cm', '3 cm', '5 cm'], ok: 1,
            yes: '맞았어요. 3 cm 그대로예요', yp: '겹친 순간에만 −1 cm로 보인 거예요. 지나가고 나면 만나기 전의 모양 그대로 가요.',
            why: ['겹친 순간의 깊이예요. 겹쳤던 모양이 계속 남을까요?', '', '두 크기를 더한 값이에요. 지나간 뒤에도 더해져 있을까요?'],
          },
          {
            h: 'P 자리의 줄은<br>몇 cm까지 올라갈까요?', p: 'P는 왼쪽 끝에서 8 cm 떨어진 곳에 있어요. 두 혹의 높이는 3 cm와 1 cm, 폭은 똑같이 4 cm예요.',
            s: {t: 0, x: 8, a: 3, b: 1}, show: [], fix: 1, ui: {go: 0, w4: 1}, after: {table: 1, run: 1, vec: 1, ghost: 1, w4: 0}, then: m => { m.mem.run = !still; if (still) m.s.t = 3; }, ask: ['4 cm까지', '3 cm까지', '2 cm까지'], ok: 1,
            yes: '맞았어요. 3 cm까지예요', yp: 'A는 1초에서 5초까지, B는 5초에서 9초까지 P를 지나가요. 둘이 함께 있는 때가 없어서 더해지지 않아요.',
            why: ['가운데 자리에서 나오는 높이예요. 8 cm 자리에 둘이 함께 있는 때가 있을까요?', '', '가운데와 바깥의 어중간한 값으로 본 것 같아요. A가 이 자리를 혼자 지날 때의 높이를 떠올려 보세요.'],
          },
          {
            h: '겹친 순간 줄이 평평해지도록<br>B의 높이를 맞춰 보세요', p: 'A는 위로 2 cm예요. 오른쪽 손잡이를 위아래로 끌어 정한 다음 보내세요.',
            s: {t: 0, x: 10, a: 2, b: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {hs: 2, noP: 1, go: 0, end: 5, once: 1}, btn: '두 혹 보내기',
            throw: m => { m.s.t = still ? 5 : 0; m.mem.run = !still; return still ? .4 : 5 / RUN + .5; }, ok: m => abs(m.s.a + m.s.b) < .05,
            no: m => { const y = m.s.a + m.s.b; return `겹친 순간 줄이 ${y > 0 ? '위로' : '아래로'} ${trim(abs(y))} cm 남았어요. 2에 무엇을 더해야 0이 될까요?`; },
            after: {end: 10, ghost: 1}, then: m => { m.mem.run = !still; },
            yes: '맞았어요.<br>2 + (−2) = 0이에요', yp: '줄이 평평해도 파동이 사라진 것은 아니에요. 바로 다음 순간 두 혹이 다시 나타나 지나가요.',
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s} = m, G = geo(m), out = [];
      if (ui.k) out.push({id: 'P', x: G.X(s.x), y: G.yk, r: 34});
      if (ui.hs & 1) out.push({id: 'a', x: G.X0, y: G.Y(s.a), r: 32});
      if (ui.hs & 2) out.push({id: 'b', x: G.X1, y: G.Y(s.b), r: 32});
      if (ui.go !== 0) out.push({id: 'go', ...G.go});
      return out;
    },
    grab(m, id) { if (id === 'go') { const q = m.mem; q.run = !q.run; q.wait = 0; if (q.run && m.s.t >= (m.ui.end ?? 10) - .05) m.s.t = m.ui.from || 0; m.act = 't'; } m.ui.hint = 0; },
    pull(m, id, x, y) {
      const G = geo(m);
      if (id === 'P') m.set({x: clamp(round((x - G.X0) / G.k * 2) / 2, 1, 19)});
      else if (id !== 'go') m.set({[id]: clamp(round((G.yc - y) / G.ky * 2) / 2, -3, 3)});
    },
    touch(m, id) { if (id === 't') m.mem.run = false; },
    tick(m, e) {
      const q = m.mem, {ui, s} = m, end = ui.end ?? 10;
      if (ui.wait === 1 && !q.run) { s.t = 0; ui.wait = 0; m.dirty = true; }
      if (!q.run || m.tw || m.hold === 'P') return;
      if (s.t >= end) {
        q.wait += e;
        if (ui.once) q.run = false;
        else if (q.wait > 1.1) { s.t = ui.from || 0; q.wait = 0; }
        return;
      }
      s.t = min(end, s.t + e * RUN);
      m.dirty = true;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m;
      ground(g, w, h);
      if (ui.film) return film(g, w, h, m);
      const G = geo(m), {X, Y, k, X0, X1} = G, z = small ? 6.5 : 11, A1 = pa(s), B1 = pb(s), ca = M.center(A1, s.t), cb = M.center(B1, s.t), over = abs(ca - cb) < 4;
      pen.line(g, [[X0, Y(0)], [X1, Y(0)]], 'rgba(63,84,104,.35)', 1.5, [6, 6]);
      /* 혼자였을 때의 모양 */
      for (const [p, c, f, a] of [[A1, ca, ya, '35,96,196'], [B1, cb, yb, '160,58,148']]) {
        if (!p.h) continue;
        const u = curve(x => f(s, x), clamp(c - 2, 0, LEN), clamp(c + 2, 0, LEN), X, Y, 60);
        pen.area(g, [...u, [u.at(-1)[0], Y(0)], [u[0][0], Y(0)]], `rgba(${a},.17)`);
      }
      if (ui.comb) for (let x = 1; x < LEN; x++) { const a = ya(s, x), b = yb(s, x); if (abs(a) + abs(b) > .1 && x !== s.x) vec(g, m, x, G, a, b, {thin: 1}); }
      rope(g, curve(x => M.sumY(x, s.t, [A1, B1]), 0, LEN, X, Y, 240), z);
      if (over && (ui.ghost || ui.run)) for (const [c, f, col] of [[ca, ya, ONE], [cb, yb, TWO]]) pen.line(g, curve(x => f(s, x), clamp(c - 2, 0, LEN), clamp(c + 2, 0, LEN), X, Y, 60), col, small ? 2 : 3, small ? [5, 4] : [8, 6]);
      /* 손 또는 높이를 정하는 손잡이 */
      for (const [x, side, id, c, v] of [[X0, 1, 'a', ONE, s.a], [X1, -1, 'b', TWO, s.b]]) {
        if (ui.hs & (id === 'a' ? 1 : 2)) {
          pen.line(g, [[x, Y(3)], [x, Y(-3)]], 'rgba(255,255,255,.95)', small ? 8 : 11);
          pen.line(g, [[x, Y(3)], [x, Y(-3)]], '#b9c6d1', small ? 2.5 : 3.5);
          for (let i = -3; i <= 3; i++) pen.line(g, [[x - 4, Y(i)], [x + 4, Y(i)]], '#8fa0ae', 1.6);
          pen.line(g, [[x, Y(0)], [x, Y(v)]], c, small ? 4 : 6);
          pen.knob(g, x, Y(v), c, 'y', m.hot === id || m.hold === id, small ? 11 : 14);
        } else {
          g.save();
          g.beginPath();
          g.rect(0, 0, w, ui.table ? A.y1 - (small ? 70 : 130) : h);
          g.clip();
          hand(g, x, Y(0), h, small ? .62 : 1, side);
          g.restore();
        }
      }
      /* 혹의 이름과 가는 쪽 */
      const far = abs(ca - cb) > 3.4;
      for (const [c, v, col, t, d] of [[ca, s.a, ONE, 'A', 1], [cb, s.b, TWO, 'B', -1]]) {
        if (!v || c > LEN - .6 || c < .6 || !(far || ui.gap) || (ui.table && small)) continue;
        const y = Y(v) + (v > 0 ? -1 : 1) * (small ? 20 : 30), x = X(c), q = small ? 9 : 14;
        pen.text(g, t, x - d * q, y, fs + (small ? 1 : 3), {c: col, w: 600});
        pen.arrow(g, x + d * q * .2, y, x + d * q * 2.3, y, col, small ? 3 : 4.5);
      }
      if (ui.gap) {
        const y = Y(3) - (small ? 40 : 62);
        for (const [x, v] of [[5, 3], [15, 1]]) pen.line(g, [[X(x), y], [X(x), Y(v) - (small ? 30 : 42)]], 'rgba(63,84,104,.45)', 1.5, [4, 4]);
        pen.span(g, X(5), y, X(15), y, PLACE, 2.2, 5);
        pen.chip(g, '10 cm', X(10), y, fs + 1, {c: PLACE});
      }
      if (ui.w4) for (const [c, v, col] of [[ca, s.a, ONE], [cb, s.b, TWO]]) {
        const y = Y(0) + (small ? 17 : 26);
        pen.span(g, X(c - 2), y, X(c + 2), y, col, 2.2, 5);
        pen.text(g, '4 cm', X(c), y + (small ? 13 : 18), fs, {c: col, w: 600});
      }
      /* 겹친 순간의 높이 */
      if (ui.top && (abs(ca - cb) < .06 || (ui.once && s.t > 7.5))) for (const [x, y] of abs(ca - cb) < .06 ? [[ca, s.a + s.b]] : [[ca, s.a], [cb, s.b]]) {
        pen.line(g, [[X(x), Y(0)], [X(x), Y(y)]], PLACE, 1.6, [4, 4]);
        pen.chip(g, num(y) + ' cm', X(x), Y(y) + (y > 0 ? -1 : 1) * (small ? 20 : 30), fs + 1, {c: SUMT, W: w});
      }
      if (!ui.noP) {
        const y = ya(s) + yb(s), x = X(s.x), yt = ui.table ? Y(0) + (small ? 14 : 24) : G.yk;
        pen.line(g, [[x, Y(max(0, y))], [x, yt - (ui.k ? 14 : ui.table ? 0 : 10)]], RED, 1.6, [4, 4]);
        if (ui.vec) vec(g, m, s.x, G, ya(s), yb(s));
        ring(g, x, Y(y), small ? 6.5 : 10, RED);
        if (ui.k) {
          pen.knob(g, x, G.yk, RED, 'x', m.hot === 'P' || m.hold === 'P', small ? 12 : 15);
          pen.text(g, `P ${trim(s.x)} cm`, x + (small ? 20 : 26), G.yk, fs + 1, {al: 'left', c: RED, w: 600});
          if (ui.hint) pen.chip(g, '끌어 보세요', x - (small ? 22 : 30), G.yk, fs, {al: 'right', c: PLACE, W: w});
        } else pen.text(g, `P ${trim(s.x)} cm`, x + (ui.table ? (small ? 16 : 24) : 0), yt + (ui.table ? -2 : 4), fs + 1, {al: ui.table ? 'left' : 'center', c: RED, w: 600});
      }
      if (ui.table) table(g, w, h, m, G);
      if (ui.go !== 0) button(g, m.mem.run ? '멈추기' : '움직이기', G.go, small ? 13 : 15);
    },
  };
  /* 두 혹이 P 에 머무는 시간표 */
  function table(g, w, h, m, G) {
    const {s, small, A, fs} = m, x0 = G.X0 - (small ? 26 : 54), x1 = G.X1 + (small ? 26 : 52), H = small ? 82 : 142, y0 = A.y1 - H - (small ? 6 : 18), a = x0 + (small ? 26 : 44), b = x1 - (small ? 24 : 40), T = t => mix(a, b, t / 10);
    pen.box(g, x0, y0, x1 - x0, H, small ? 8 : 12, '#fff');
    const bh = small ? 17 : 32, r1 = y0 + (small ? 9 : 16), r2 = r1 + bh + (small ? 5 : 8), I = M.visit(s.x, pa(s)), J = M.visit(s.x, pb(s)), c = M.common(I, J), yb0 = r2 + bh + (small ? 6 : 9);
    for (let t = 0; t <= 10; t++) { pen.line(g, [[T(t), r1 - 3], [T(t), yb0]], '#dbe4eb', 1.2); if (!small || t % 2 === 0) pen.text(g, t === 10 ? '10초' : `${t}`, T(t), yb0 + (small ? 10 : 15), small ? 13 : 15, {c: C.soft, halo: 0}); }
    if (c) pen.box(g, T(c[0]), r1 - 5, T(c[1]) - T(c[0]), yb0 - r1 + 5, 5, 'rgba(217,100,12,.2)');
    for (const [q, r, col, t] of [[I, r1, ONE, 'A'], [J, r2, TWO, 'B']]) {
      pen.text(g, t, x0 + (small ? 13 : 22), r + bh / 2, fs + 2, {c: col, w: 600, halo: 0});
      const u = max(0, q[0]), v = min(10, q[1]);
      pen.box(g, T(u), r, T(v) - T(u), bh, 5, col);
      pen.text(g, small ? `${trim(u)}~${trim(v)}초` : `${trim(u)}초부터 ${trim(v)}초까지`, v > 7.4 ? T(u) - 9 : T(v) + 9, r + bh / 2 + .5, small ? 13 : 15, {al: v > 7.4 ? 'right' : 'left', c: col, w: 600});
    }
    pen.line(g, [[T(s.t), r1 - 7], [T(s.t), yb0 + 2]], C.ink, small ? 2 : 3);
    pen.dot(g, T(s.t), r1 - 7, small ? 4 : 5.5, C.ink);
  }
  /* 아래로 갈수록 나중인 사진들. 살아 있는 줄이 그 위를 내려간다 */
  function film(g, w, h, m) {
    const {s, small, A, fs} = m, X0 = A.x0 + (small ? 44 : 66), X1 = w - (small ? 12 : 34), k = (X1 - X0) / LEN, y0 = A.y0 + (small ? 26 : 30), y1 = A.y1 - (small ? 12 : 34), T = t => mix(y0, y1, (t - 1.5) / 7), X = x => X0 + x * k, ky = (y1 - y0) / 7 * .43 / max(1, abs(s.a), abs(s.b));
    for (const [p, c] of [[pa(s), 'rgba(35,96,196,.26)'], [pb(s), 'rgba(160,58,148,.26)']]) pen.line(g, [[X(M.center(p, 1.5)), y0 - 6], [X(M.center(p, 8.5)), y1 + 6]], c, small ? 9 : 17);
    for (const t of [2, 3, 4, 5, 6, 7, 8]) {
      const on = abs(s.t - t) < .5, S = {...s, t}, Y = y => T(t) - y * ky;
      pen.text(g, `${t}초`, X0 - (small ? 8 : 14), T(t), fs, {al: 'right', c: on ? C.ink : C.soft, w: on ? 600 : 400});
      rope(g, curve(x => ya(S, x) + yb(S, x), 0, LEN, X, Y, 120), small ? 3.4 : 5.5, t === 5 ? .9 : .5);
      if (t === 5) for (const d of [-1.6, -1, -.4, .4, 1, 1.6]) {
        const q = .02, F = u => M.sumY(10 + d, u, [pa(s), pb(s)]), v = (F(5 + q) - F(5 - q)) / (2 * q), L = v * (small ? 5 : 11);
        if (abs(L) > 3) pen.arrow(g, X(10 + d), T(5), X(10 + d), T(5) - L, PLACE, small ? 2 : 3);
      }
    }
    const t = clamp(s.t, 1.5, 8.5);
    rope(g, curve(x => ya({...s, t}, x) + yb({...s, t}, x), 0, LEN, X, y => T(t) - y * ky, 160), small ? 5 : 9);
    if (m.ui.go !== 0) button(g, m.mem.run ? '멈추기' : '움직이기', geo(m).go, small ? 13 : 15);
  }

  /* ── 2. 정상파: 24 cm 를 보여 준다. 가운데 12 cm 가 늘 마디 ── */
  const SPAN = 24, W0 = s => ({A: s.A, lambda: s.lam, xc: 12}), amp = s => M.ampAt(s.x, W0(s)), T0 = 2.8;
  const spot = s => M.kind(s.x, W0(s), .06), gapTo = s => { const d = s.lam / 2, u = abs((s.x - 12) % d); return min(u, d - u); };
  const lanes = m => {
    const {w, A, small} = m, H = A.y1 - A.y0, X0 = A.x0 + (small ? 0 : 14), k = (w - X0) / SPAN;
    return {X0, k, X: x => X0 + x * k, y1: A.y0 + H * (small ? .1 : .12), y2: A.y0 + H * (small ? .3 : .34), yc: A.y0 + H * (small ? .66 : .68), ky: H * (small ? .068 : .064) / 1.5 * 1.35, kr: H * (small ? .2 : .235) / 3, yk: A.y1 - (small ? 13 : 24)};
  };
  const pm = v => `${v > .05 ? '±' : ''}${num(v, 1)}`;
  const stand = {
    k: '정상파', nick: '마주 달리는 물결', s: {lam: 8, A: 1, x: 7}, b: {lam: 8, A: 1}, act: 'lam', cols: '1fr 1.1fr 1.3fr',
    n: {
      lam: {i: 1, at: [0, 0], n: '물결의 파장', u: 'cm', min: 4, max: 12, step: 1, x0: 0, c: PLACE},
      A: {i: 1, at: [0, 1], n: '물결 하나의 높이', u: 'cm', d: 1, min: .5, max: 1.5, step: .1, x0: 0, c: '#1f69b4'},
      d: {at: [1, 0], n: '마디에서 다음 마디까지', u: 'cm', d: 1, c: NODE, f: s => s.lam / 2, e: s => `${tint(PLACE, trim(s.lam) + ' cm')} ÷ 2`},
      H: {at: [1, 1], n: '배가 흔들리는 높이', u: 'cm', d: 1, c: SUM, t: SUMT, f: s => 2 * s.A, fmt: pm, e: s => `${tint('#1f69b4', cm(s.A))} × 2`},
      W: {
        at: [2, .5], n: 'P가 흔들리는 높이', u: 'cm', d: 1, c: RED, f: amp, fmt: pm, tag: s => ({node: '마디', antinode: '배'})[spot(s)] || '',
        e: s => ({node: '두 물결이 늘 반대예요', antinode: '두 물결이 늘 같아요', between: `마디에서 ${cm(gapTo(s))} 떨어진 자리`})[spot(s)],
        pic(g, w, h, m) {
          const s = m.s, X = x => 6 + (w - 12) * x / SPAN, z = h / 2, k = (z - 8) / 3;
          const up = curve(x => M.ampAt(x, W0(s)), 0, SPAN, X, v => z - v * k), dn = curve(x => -M.ampAt(x, W0(s)), 0, SPAN, X, v => z - v * k);
          pen.area(g, [...up, ...dn.reverse()], 'rgba(238,138,58,.28)');
          pen.line(g, [[X(0), z], [X(SPAN), z]], C.line, 1.6);
          for (const n of M.nodes(W0(s), 0, SPAN)) pen.dot(g, X(n), z, 3.4, NODE);
          const a = amp(s);
          if (a > .05) pen.line(g, [[X(s.x), z - a * k], [X(s.x), z + a * k]], RED, 3.4);
          pen.dot(g, X(s.x), z, 6.5, '#fff');
          pen.dot(g, X(s.x), z, 4.8, RED);
        },
      },
    },
    l: [['lam', 'd', '반파장마다 되풀이'], ['A', 'H', '둘이 힘을 합쳐요'], ['d', 'W', 'P가 어디에 있는지'], ['H', 'W']],
    claim({s}) {
      const n = spot(s);
      return n === 'node' ? 'P는 마디에 있어서<br>꼼짝하지 않아요' : n === 'antinode' ? `P는 배에 있어서<br>${pm(2 * s.A)} cm로 가장 크게 흔들려요` : `P는 마디와 배 사이에서<br>${pm(amp(s))} cm로 흔들려요`;
    },
    enter(m) { m.mem.T = m.mem.T || 0; m.mem.calm = 0; m.used = false; if (still) m.mem.T = .06; },
    steps: [
      {
        k: '예상', h: '똑같은 물결 둘이 마주 달려요.<br>더하면 어떻게 보일까요?', p: '파란 물결은 오른쪽으로, 보라 물결은 왼쪽으로 가요. 파장도 높이도 빠르기도 같아요.',
        s: {lam: 8, A: 1, x: 7}, show: [], fix: 1, ui: {what: 1}, ask: ['더 빠르게 달려간다', '제자리에서 출렁인다', '늘 평평하다'],
        a: {
          h: '제자리에서 출렁여요.<br>어느 쪽으로도 가지 않아요', show: [], ui: {rope: 1},
          p: ['둘 다 달리니 더한 것도 달릴 것 같지요. 그런데 꼭대기가 늘 같은 자리에서 솟았다 꺼져요. 이런 파동을 <b>정상파</b>라고 해요.', '맞아요. 꼭대기가 늘 같은 자리에서 솟았다 꺼져요. 이런 파동을 <b>정상파</b>라고 해요.', '평평한 순간도 있지만 잠깐이에요. 꼭대기가 늘 같은 자리에서 솟았다 꺼져요. 이런 파동을 <b>정상파</b>라고 해요.'],
        },
      },
      {
        k: '마디', h: '줄이 출렁여도<br>꼼짝하지 않는 자리를 찾아보세요', p: '붉은 고리 P를 끌어서 위아래로 움직이지 않는 곳에 놓아 보세요.',
        s: {lam: 8, A: 1, x: 6}, show: [], fix: 1, ui: {rope: 1, P: 1, k: 1, hint: 1}, need: m => m.mem.calm > .5,
        a: {h: '찾았어요. 여기서는<br>두 물결이 언제나 반대예요', p: '하나가 올라간 만큼 다른 하나가 내려가서 더하면 늘 0이에요. 이런 자리를 <b>마디</b>라고 해요. 초록 점이 모두 마디예요.', show: ['d', 'W'], ui: {rope: 1, P: 1, k: 1, vec: 1, node: 1}},
      },
      {
        k: '배', h: '마디와 마디의 한가운데는<br>가장 크게 흔들려요', p: '여기서는 두 물결의 높이가 언제나 같아서 ±2 cm까지 오르내려요. 이런 자리를 <b>배</b>라고 해요. 늘 높은 것이 아니라 0도 지나가요.',
        s: {lam: 8, A: 1, x: 10}, act: 'A', show: ['H', 'W'], lit: ['A', 'H', 'W'], ui: {rope: 1, P: 1, vec: 1, env: 1, node: 1},
      },
      {
        k: '사진', h: '¼주기마다<br>줄 전체가 평평해져요', p: '⅛주기마다 찍은 사진이에요. 파란 물결은 오른쪽으로, 보라 물결은 왼쪽으로 옮겨 가는데 마디는 언제나 제자리예요.',
        s: {lam: 8, A: 1, x: 10}, show: [], ui: {film: 1},
      },
      {
        k: '간격', h: '마디는<br>반파장마다 하나씩 있어요', p: '마디에서 반파장 옮겨 가면 두 물결이 모두 거꾸로 뒤집혀요. 그래도 서로 반대라서 또 마디예요. 마디에서 바로 옆 배까지는 그 절반이에요.',
        s: {lam: 8, A: 1, x: 10}, show: ['d', 'W'], lit: ['lam', 'd'], ui: {rope: 1, node: 1, env: 1, span: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => stand.claim(m), p: 'P를 끌고, 파장과 높이도 바꿔 보세요. 실제 줄은 이보다 훨씬 빠르게 떨려요.', s: {lam: 8, A: 1, x: 9}, ui: {rope: 1, P: 1, k: 1, vec: 1, env: 1, node: 1}},
      {
        k: '문제', tasks: [
          {
            h: '배에 있는 고리는<br>늘 2 cm 높이에 떠 있을까요?', p: '물결 하나의 높이는 1 cm예요.',
            s: {lam: 8, A: 1, x: 14}, show: [], fix: 1, ui: {rope: 1, P: 1, node: 1, stop: 1}, after: {stop: 0, vec: 1, env: 1}, ask: ['늘 2 cm 높이에 있다', '2 cm와 −2 cm 사이를 오르내린다'], ok: 1,
            yes: '맞았어요. 오르내려요', yp: '배는 가장 크게 흔들리는 자리예요. 반 주기에 한 번씩 높이 0도 지나가요. 늘 0인 자리는 마디예요.', why: ['지금은 멈춘 사진이에요. 반 주기 뒤에는 두 물결의 골이 함께 와요.', ''],
          },
          {
            h: '마디에서 배까지가 3 cm라면<br>물결의 파장은 얼마일까요?', p: '이번에는 다른 줄이에요. 마디에서 바로 옆에 있는 배까지를 재었더니 3 cm였어요.',
            s: {lam: 8, A: 1, x: 9}, show: [], keep: 1, lit: [], fix: 1, ui: {rope: 1, node: 1, env: 1}, after: {span: 1}, then: m => { m.show = ['d']; m.lit = ['lam', 'd']; m.to({lam: 12}); }, ask: ['3 cm', '6 cm', '12 cm'], ok: 2,
            yes: '맞았어요. 12 cm예요', yp: '마디에서 배까지 3 cm, 다음 마디까지는 6 cm예요. 마디 사이가 반파장이니 파장은 그 두 배예요.',
            why: ['마디에서 배까지의 거리예요. 파장은 마루에서 다음 마루까지예요.', '마디에서 다음 마디까지의 거리예요. 이것은 파장의 절반이에요.', ''],
          },
          {
            h: '마디 사이가 5 cm가 되도록<br>파장을 맞춰 보세요', p: '파장 막대를 옮긴 다음 확인을 눌러 보세요.',
            s: {lam: 6, A: 1, x: 9}, show: [], fix: ['A'], ui: {rope: 1, node: 1}, btn: '확인', ok: m => abs(m.s.lam - 10) < .1, after: {span: 1, env: 1},
            yes: '맞았어요. 파장이 10 cm예요', yp: '마디 사이는 반파장이에요. 5 cm의 두 배인 10 cm짜리 물결이 마주 달리면 돼요.',
            no: m => `파장이 ${trim(m.s.lam)} cm면 마디 사이는 ${trim(m.s.lam / 2)} cm예요. 초록 점의 간격을 살펴보세요.`,
          },
        ],
      },
    ],
    knobs(m) { const G = lanes(m); return m.ui.k ? [{id: 'P', x: G.X(m.s.x), y: G.yk, r: 34}, {id: 'P', x: G.X(m.s.x), y: G.yc, r: 34}] : []; },
    grab(m) { m.ui.hint = 0; },
    pull(m, id, x) { const G = lanes(m); m.set({x: clamp(round((x - G.X0) / G.k * 4) / 4, 1, 23)}); },
    tick(m, e) {
      const q = m.mem;
      if (m.ui.stop) q.T = 0;
      else q.T = (q.T || 0) + e / T0;
      q.calm = m.used && !m.hold && amp(m.s) < .1 * m.s.A ? (q.calm || 0) + e : 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, S = W0(s), tau = m.mem.T || 0;
      ground(g, w, h);
      if (ui.film) return shots(g, w, h, m);
      const G = lanes(m), {X, y1, y2, yc, ky, kr, yk} = G, R = x => M.waveR(x, tau, S), L = x => M.waveL(x, tau, S), a = small ? -1 : -.4, lw = small ? 2.6 : 4;
      const N = M.nodes(S, .3, SPAN - .3), clip = f => { g.save(); g.beginPath(); g.rect(A.x0 ? A.x0 - 6 : 0, 0, w, h); g.clip(); f(); g.restore(); };
      /* 위의 두 줄: 달리는 물결 하나씩 */
      clip(() => {
        for (const [y, f, c, d] of [[y1, R, ONE, 1], [y2, L, TWO, -1]]) {
          pen.line(g, [[X(a), y], [w, y]], 'rgba(63,84,104,.22)', 1.4);
          pen.line(g, curve(f, a, SPAN, X, v => y - v * ky, 200), c, lw);
          const x = d > 0 ? w - (small ? 44 : 74) : w - (small ? 12 : 24);
          pen.box(g, w - (small ? 52 : 88), y - (small ? 9 : 14), small ? 46 : 76, small ? 18 : 28, small ? 9 : 14, 'rgba(255,255,255,.9)');
          pen.arrow(g, x, y, x + d * (small ? 32 : 50), y, c, small ? 3 : 4.5);
        }
      });
      pen.text(g, small ? '더한 줄' : '두 물결을 더한 줄', X(small ? .3 : .1), yc - 3 * kr - (small ? 4 : 0), fs, {al: 'left', c: C.soft});
      if (ui.what) {
        g.save();
        g.setLineDash([7, 7]);
        g.beginPath();
        g.roundRect(X(.4), yc - 2.2 * kr, X(23.4) - X(.4), 4.4 * kr, 12);
        g.strokeStyle = '#8ba0b1';
        g.lineWidth = 2;
        g.stroke();
        g.restore();
        pen.text(g, '?', X(12), yc, small ? 34 : 56, {c: '#7c92a4', w: 600});
        return;
      }
      if (ui.env) clip(() => {
        const up = curve(x => M.ampAt(x, S), a, SPAN, X, v => yc - v * kr, 200), dn = curve(x => -M.ampAt(x, S), a, SPAN, X, v => yc - v * kr, 200);
        pen.area(g, [...up, ...dn.reverse()], 'rgba(238,138,58,.2)');
      });
      if (ui.node) for (const n of N) pen.line(g, [[X(n), y1 - (small ? 12 : 24)], [X(n), yc]], 'rgba(31,127,76,.45)', 1.5, [4, 5]);
      clip(() => { pen.line(g, [[X(a), yc], [w, yc]], 'rgba(63,84,104,.3)', 1.4, [6, 6]); rope(g, curve(x => M.standing(x, tau, S), a, SPAN, X, v => yc - v * kr, 220), small ? 6 : 10); });
      if (ui.node) for (const n of N) { pen.dot(g, X(n), yc, small ? 6 : 9, '#fff'); pen.dot(g, X(n), yc, small ? 4.4 : 6.6, NODE); }
      if (ui.span) {
        const y = yc + 2 * s.A * kr + (small ? 14 : 26), l = s.lam, d = l / 2, B = 12 + l / 4;
        pen.span(g, X(12 - d), y, X(12), y, NODE, 2.6, 5);
        pen.chip(g, small ? cm(d) : `마디 사이 ${cm(d)}`, X(12 - d / 2), y + (small ? 15 : 22), fs, {c: NODE});
        pen.span(g, X(12), y, X(B), y, SUMT, 2.6, 5);
        pen.chip(g, small ? cm(l / 4) : `배까지 ${cm(l / 4)}`, X(12 + l / 8) + (small ? 8 : 26), y + (small ? 15 : 22), fs, {c: SUMT, W: w});
        /* 파란 물결의 마루에서 다음 마루 */
        const c0 = 12 + l * (.25 + ((tau % 1) + 1) % 1), c1 = c0 > SPAN - 4 ? c0 - l * 2 : c0 - l, q = y1 - s.A * ky - (small ? 1 : 12);
        if (c1 > -.5 && !small) { pen.span(g, X(c1), q, X(c1 + l), q, ONE, 2.4, 5); pen.chip(g, `파장 ${trim(l)} cm`, X(c1 + l / 2), q, fs, {c: ONE, W: w}); }
      }
      if (ui.P) {
        const x = X(s.x), r = R(s.x), l = L(s.x), y = yc - (r + l) * kr, d = small ? 4 : 7;
        pen.line(g, [[x, y1 - (small ? 8 : 20)], [x, yk - (ui.k ? 12 : 4)]], RED, 1.6, [4, 4]);
        if (ui.vec) {
          const W = small ? 3 : 5;
          pen.arrow(g, x, y1, x, y1 - r * ky, ONE, W);
          pen.arrow(g, x, y2, x, y2 - l * ky, TWO, W);
          pen.arrow(g, x - d, yc, x - d, yc - r * kr, ONE, W);
          pen.arrow(g, x + d, yc - r * kr, x + d, y, TWO, W);
        }
        pen.dot(g, x, y1 - r * ky, small ? 4 : 5.5, ONE);
        pen.dot(g, x, y2 - l * ky, small ? 4 : 5.5, TWO);
        ring(g, x, y, small ? 6.5 : 10, RED);
        if (ui.k) {
          pen.knob(g, x, yk, RED, 'x', m.hot || m.hold, small ? 11 : 15);
          pen.text(g, 'P', x + (small ? 18 : 25), yk, fs + 2, {c: RED, w: 600});
          if (ui.hint) pen.chip(g, '끌어 보세요', x - (small ? 20 : 28), yk, fs, {al: 'right', c: PLACE, W: w});
        } else pen.text(g, 'P', x, yk + (small ? 4 : 8), fs + 2, {c: RED, w: 600});
      }
    },
  };
  /* ⅛주기마다 찍은 사진 다섯 장 */
  function shots(g, w, h, m) {
    const {s, small, A, fs} = m, S = W0(s), X0 = A.x0 + (small ? 51 : 74), X1 = w - (small ? 10 : 28), X = x => mix(X0, X1, x / SPAN), H = (A.y1 - A.y0 - (small ? 4 : 20)) / 5, kr = H * .43 / 2 / max(1, s.A), now = floor8(m.mem.T || 0);
    for (const n of M.nodes(S, 0, SPAN)) pen.line(g, [[X(n), A.y0 + 2], [X(n), A.y0 + H * 5]], 'rgba(31,127,76,.5)', small ? 1.6 : 2.4, [5, 5]);
    ['처음', '⅛주기', '¼주기', '⅜주기', '½주기'].forEach((t, i) => {
      const y = A.y0 + H * (i + .5), u = i / 8, on = i === now, F = f => curve(x => f(x, u, S), 0, SPAN, X, v => y - v * kr, 160);
      if (on) pen.box(g, X0 - (small ? 44 : 70), y - H * .49, X1 - X0 + (small ? 52 : 90), H * .98, 8, 'rgba(255,255,255,.72)');
      pen.text(g, t, X0 - (small ? 7 : 14), y, fs, {al: 'right', c: on ? C.ink : C.soft, w: on ? 600 : 400, halo: 0});
      pen.line(g, F(M.waveR), ONE, small ? 1.6 : 2.4);
      pen.line(g, F(M.waveL), TWO, small ? 1.6 : 2.4);
      rope(g, F(M.standing), small ? 3.6 : 6, on ? 1 : .8);
      for (const n of M.nodes(S, 0, SPAN)) pen.dot(g, X(n), y, small ? 2.6 : 4.2, NODE);
    });
  }
  /* 왔다 갔다 하며 한 장씩 밝힌다 */
  function floor8(T) { const i = Math.floor(T * 5) % 8; return i > 4 ? 8 - i : i; }

  Flow.add('III1-10', {parts: [pulse, stand]});
})();
