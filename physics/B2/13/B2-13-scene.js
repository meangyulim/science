/* B2-13 상호 유도와 변압기: 떨어져 있는 두 코일, 변압기, 송전. 계산은 B2-13-model.js
   두 코일: 1차 0~2 A, 2차 회로 1 Ω. 자체 유도: 전지 6 V, 갈래 저항 6 Ω. 변압기: 1차 220 V, 1000번. 송전: 11 kW, 전선 2 Ω */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.B2_13;
  const {min, max, abs, round, floor, sqrt, log10, PI, sin, cos, sign} = Math;
  const ONE = C.blue, TWO = C.plum, MAG = C.orange, MAGT = C.orangeT, WIRE = '#6b7884', LIGHT = '#a86a00';
  const won = v => num(v).replace(/\B(?=(\d{3})+$)/g, abs(v) < 9999.5 ? '' : ','), pm = (v, d = 1) => (v > .5 * 10 ** -d ? '+' : '') + num(v, d);
  const same = (a, b) => abs(a - b) < 1e-9;

  /* ── 같이 쓰는 그림 ── */
  const room = (g, w, h, small) => {
    const f = h - (small ? 12 : 22);
    pen.fade(g, 0, 0, w, h, '#e6def6', '#f8f5fd');
    g.fillStyle = '#d6caec';
    g.fillRect(0, f, w, h);
    return f;
  };
  const card = (g, x, y, w, h) => pen.box(g, x, y, w, h, 12, 'rgba(255,255,255,.9)');
  const bulb = (g, x, y, r, b) => {
    if (b > .02) {
      const G = r * (1.5 + 1.9 * b), s = g.createRadialGradient(x, y, r * .3, x, y, G);
      s.addColorStop(0, `rgba(255,206,64,${.25 + .6 * b})`);
      s.addColorStop(.5, `rgba(255,214,92,${.08 + .32 * b})`);
      s.addColorStop(1, 'rgba(255,220,110,0)');
      pen.dot(g, x, y, G, s);
    }
    const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
    s.addColorStop(0, '#fff');
    s.addColorStop(1, b > .02 ? `rgb(255,${round(mix(246, 212, b))},${round(mix(222, 90, b))})` : '#e4e9f0');
    pen.dot(g, x, y, r, s);
    g.strokeStyle = '#8794a0';
    g.lineWidth = r < 14 ? 1.8 : 2.5;
    g.stroke();
    pen.line(g, Array.from({length: 25}, (_, i) => [x - r * .6 + i / 24 * r * 1.2, y + sin(i / 24 * PI * 6) * r * .26]), b > .02 ? `rgb(${round(mix(190, 232, b))},${round(mix(110, 120, b))},20)` : '#7b8792', r < 14 ? 1.6 : 2.5);
  };
  /* 꺾은 전선을 따라 움직이는 전하. c 는 지금까지 간 길이 */
  const charges = (g, pts, c, col, small) => {
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / (small ? 24 : 36)));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1);
      pen.dot(g, mix(pts[z][0], pts[z + 1][0], u), mix(pts[z][1], pts[z + 1][1], u), small ? 2.8 : 4.2, '#fff');
      g.strokeStyle = col;
      g.lineWidth = small ? 1.6 : 2.2;
      g.stroke();
    }
  };
  /* 전지: 가운데 (x, y), 세로로 서 있다 */
  const cell = (g, x, y, small, t) => {
    const w = small ? 15 : 24, h = small ? 27 : 46;
    pen.box(g, x - w * .2, y - h / 2 - (small ? 3 : 5), w * .4, small ? 5 : 8, 2, '#8794a0');
    pen.box(g, x - w / 2, y - h / 2, w, h, small ? 3 : 5, '#3f4d59');
    pen.box(g, x - w / 2, y - h / 2, w, h * .32, small ? 3 : 5, '#d99a2b');
    if (t) pen.text(g, t, x + w / 2 + (small ? 4 : 7), y, small ? 12.5 : 14.5, {al: 'left', c: C.soft, w: 600});
  };
  /* 바늘이 있는 검류계 */
  const meter = (g, x, y, r, v, small) => {
    g.save();
    g.shadowColor = 'rgba(60,40,100,.28)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 2;
    pen.dot(g, x, y, r, '#fff');
    g.restore();
    g.strokeStyle = '#5d6a76';
    g.lineWidth = small ? 2.4 : 4;
    g.stroke();
    for (let i = -4; i <= 4; i++) { const a = -PI / 2 + i * .22; pen.line(g, [[x + cos(a) * r * .84, y + sin(a) * r * .84], [x + cos(a) * r * (i ? .74 : .66), y + sin(a) * r * (i ? .74 : .66)]], i ? '#9aa6b0' : C.ink, small ? 1.2 : 2); }
    const a = -PI / 2 + clamp(v, -4.4, 4.4) * .22;
    pen.line(g, [[x - cos(a) * r * .18, y + r * .2 - sin(a) * r * .18], [x + cos(a) * r * .72, y + r * .2 + sin(a) * r * .84]], TWO, small ? 2.2 : 3.6);
    pen.dot(g, x, y + r * .2, small ? 2.6 : 4.4, C.ink);
  };
  /* 가로가 시간인 작은 판. 세로 0 의 자리 z(0~1, 위에서) */
  const axes = (g, b, name, c, z, small) => {
    pen.line(g, [[b.x, b.y - 2], [b.x, b.y + b.h]], '#8b97a2', small ? 1.4 : 2);
    pen.line(g, [[b.x, b.y + b.h * z], [b.x + b.w, b.y + b.h * z]], '#8b97a2', small ? 1.4 : 2);
    pen.text(g, name, b.x + (small ? 4 : 7), b.y - (small ? 7 : 11), small ? 12 : 14.5, {al: 'left', halo: 0, c, w: 600});
  };

  /* ── 1. 떨어져 있는 두 코일 ── */
  const V2 = s => M.mutualEmf(s.M, s.k), way = v => (abs(v) < .05 ? '흐르지 않음' : v < 0 ? '1차와 반대로' : '1차와 같게');
  const TOP = 2, SPAN = 6;
  const g1 = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 6), B = w - (small ? 6 : 22) - X, cw = small ? 122 : clamp(B * .32, 200, 280), dw = B - cw - (small ? 8 : 26), ch = small ? 27 : 52, cy = A.y0 + (small ? 55 : (h - A.y0) * .33);
    const wd = dw * .25, c1 = X + dw * .29, c2 = X + dw * .72, L = X + (small ? 12 : 26), R = X + dw * .5 - (small ? 6 : 6), yR = h - (small ? 34 : 66);
    return {X, dw, ch, cy, wd, c1, c2, L, R, yR, x0: X + dw * .1, x1: X + dw * .91, up: small ? 34 : 74, dn: small ? 20 : 40, gr: small ? 25 : 45, gy: h - (small ? 41 : 76), ka: L + (small ? 13 : 24), kb: R - (small ? 13 : 24), P: {x: X + dw + (small ? 12 : 34), y: A.y0 + (small ? 2 : 6), w: cw, h: h - A.y0 - (small ? 20 : 40)}};
  };
  const E = 6, RB = 6;
  const two = {
    k: '두 코일', nick: '떨어져 있는 두 코일', s: {k: 0, M: 1}, b: {k: 1, M: 1}, act: 'k', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      k: {i: 1, at: [0, 0], n: '1초에 변하는 1차 전류', u: 'A', min: -4, max: 4, step: .5, x0: -4, c: ONE, fmt: x => pm(x)},
      M: {i: 1, at: [0, 1], n: '두 코일의 짝 M', u: 'H', d: 1, min: .5, max: 1.5, step: .1, x0: 0, c: MAG, t: MAGT},
      V: {at: [1, .5], n: '2차 코일의 전압', u: 'V', c: TWO, f: V2, fmt: x => pm(x), lo: () => -6.5, hi: () => 6.5, e: s => `−${tint(MAGT, num(s.M, 1))} × ${tint(ONE, s.k < -.04 ? `(${num(s.k, 1)})` : num(s.k, 1))}`},
      I: {at: [2, .5], n: '2차 전류', u: 'A', c: TWO, f: V2, fmt: x => num(abs(x), 1), lo: () => -6.5, hi: () => 6.5, e: s => `${tint(TWO, pm(V2(s)) + ' V')} ÷ 1 Ω`, tag: s => way(V2(s))},
    },
    l: [['k', 'V', '빨리 변할수록 커요'], ['M', 'V'], ['V', 'I', '2차 회로는 1 Ω']],
    touch(m, id) { const q = m.mem; if (id === 'k') Object.assign(q, {auto: 1, rest: 0, h: [], I: m.s.k < 0 ? TOP : m.s.k > 0 ? 0 : q.I}); else if (!q.auto) q.auto = 1; },
    claim({s, mem}) {
      const v = V2(s), a = num(abs(v), 1);
      if (abs(s.k) < .05) return `1차 전류가 ${num(mem.I || 0, 1)} A로 일정하면<br>2차 전류는 0이에요`;
      return s.k > 0 ? `1차가 늘어나는 동안<br>2차는 반대로 ${a} A 흘러요` : `1차가 줄어드는 동안<br>2차는 같은 쪽으로 ${a} A 흘러요`;
    },
    enter(m, st) {
      const q = m.mem, u = st.ui || {};
      Object.assign(q, {T: 0, h: [], hh: [], on: 0, auto: u.k && !u.hint && !st.need ? 1 : 0, rest: 0, cl: 0, I: u.I0 ?? 0, a: q.a || 0, z: q.z || 0, sw: 0, st: 0, Is: 0, IA: 0, IB: 0, free: 0, L: 3, sh: []});
    },
    steps: [
      {
        k: '예상', h: '왼쪽 코일에만 전류를 흘려 두면<br>오른쪽 코일은 어떻게 될까요?', p: '두 코일은 전선으로 이어져 있지 않아요. 왼쪽 1차 코일에 2 A를 계속 흘려 둘 거예요.',
        s: {k: 0, M: 1}, show: [], fix: 1, ui: {nt: 1}, ask: ['계속 흐른다', '흘리기 시작할 때만 흐른다', '전혀 흐르지 않는다'], ok: 1,
        a: {
          h: '시작할 때만 잠깐 흐르고<br>곧 0이 됐어요', show: ['V', 'I'], ui: {run: 'close', nt: 1}, enter: m => { m.mem.T = 0; m.mem.h = []; },
          p: ['1차에는 지금도 2 A가 흐르는데 바늘은 0이에요. 변하는 동안에만 흘렀어요.', '맞아요. 1차에는 지금도 2 A가 흐르는데 바늘은 0이에요.', '이어져 있지 않으니 그럴 것 같지요. 그런데 전류가 늘어나는 동안에는 바늘이 돌았어요.'],
        },
        go: '직접 해 볼까요?',
      },
      {
        k: '해 보기', h: '손잡이를 끌어서<br>바늘을 움직여 보세요', p: '왼쪽 아래 손잡이를 옮기면 1차 전류가 0에서 2 A 사이로 바뀌어요.',
        s: {k: 0, M: 1}, show: [], fix: 1, ui: {k: 1, hint: 1, nt: 1, I0: 1}, need: m => m.mem.on > .5,
        a: {h: '전류가 바뀌는 동안에만<br>바늘이 돌아요', p: '빨리 끌수록 크게 돌고, 멈추면 2 A라도 0으로 돌아와요. 더 끌어 보다가 넘어가도 돼요.', show: ['V', 'I'], ui: {k: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '자기력선', h: '오른쪽 코일은<br>자기력선이 변할 때 깨어나요', p: '1차 전류가 만든 자기력선이 철심을 따라 2차 코일도 지나가요. 자기력선이 늘거나 줄 때만 전압이 생기고, 그대로면 아무리 많아도 0이에요.',
        s: {k: 0, M: 1}, show: ['V'], lit: ['k', 'V'], fix: 1, ui: {run: 'ramp', nt: 1, cnt: 1},
      },
      {
        k: '기울기', h: '위 그래프의 기울기가<br>아래 그래프가 돼요', p: '1초에 1 A씩 변할 때 1 V가 생기면 두 코일의 짝 M이 1 H(헨리)예요. 이것이 <b>상호 유도</b>예요. ε₂ = −M × ΔI₁/Δt',
        s: {k: 0, M: 1}, show: ['V', 'I'], fix: 1, ui: {run: 'ramp', nt: 1, slope: 1},
      },
      {
        k: '방향', h: '늘어나면 막는 쪽으로,<br>줄어들면 채우는 쪽으로', p: '주황은 1차가 보낸 자기력선, 보라는 2차 전류가 만든 자기력선이에요. 늘어날 때는 서로 반대로, 줄어들 때는 같은 쪽으로 향해요.',
        s: {k: 0, M: 1}, show: ['V', 'I'], lit: ['V', 'I'], fix: 1, ui: {run: 'ramp', nt: 1, lenz: 1},
      },
      {
        k: '혼자서도', h: '코일은 자기 전류가<br>변하는 것도 막아요', p: '스위치를 눌러 보세요. 코일이 있는 A는 천천히 켜지고, 끌 때도 잠깐 더 빛나요. 이것이 <b>자체 유도</b>예요. ε = −L × ΔI/Δt',
        s: {k: 0, M: 1}, show: [], lit: [], fix: 1, ui: {self: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => two.claim(m), p: '왼쪽 아래 손잡이를 끌거나, 아래 막대로 1초에 변하는 전류를 정해 보세요. <b>ε₂ = −M × ΔI₁/Δt</b>', s: {k: 2, M: 1}, ui: {k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '2차 코일에 1차와 같은 방향으로<br>2 A를 흘려 보세요', p: 'M은 0.5 H, 2차 회로의 저항은 1 Ω이에요. 1차 전류를 1초에 몇 A씩 바꾸면 될까요?',
            s: {k: 0, M: .5}, show: [], fix: ['M'], ui: {hide: 1, I0: 1}, btn: '흘려 보기', throw: m => { Object.assign(m.mem, {auto: 1, rest: 0, h: [], I: m.s.k < 0 ? TOP : m.s.k > 0 ? 0 : 1}); m.ui.hide = 0; return 1.6; }, ok: m => abs(V2(m.s) - 2) < .05,
            yes: '맞았어요. 1초에 4 A씩 줄이면 돼요', yp: '−0.5 × (−4) = +2 V이고, 1 Ω이니까 2 A예요. 줄어드는 동안에만 1차와 같은 쪽으로 흘러요.',
            no: ({s}) => { const v = V2(s); return abs(v) < .05 ? '1차 전류가 일정하면 2차에는 아무것도 흐르지 않아요.' : v < 0 ? `${num(-v, 1)} A가 1차와 반대로 흘렀어요. 늘어나는 것을 막으려는 방향이에요.` : `방향은 맞았어요. 세기는 ${num(v, 1)} A예요.`; },
          },
          {
            h: '스위치를 닫는 순간과 여는 순간,<br>2차 전류의 방향은 어떨까요?', p: '1차 코일은 전지와 스위치에, 2차 코일은 검류계에 이어져 있어요.',
            s: {k: 0, M: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {run: 'sw', hide: 1, nt: 1}, after: {hide: 0}, ask: ['서로 같다', '서로 반대다', '여는 순간에는 흐르지 않는다'], ok: 1,
            yes: '맞았어요. 서로 반대예요', yp: '닫을 때는 1차 전류가 늘고, 열 때는 줄어요. 갑자기 끊을수록 전압이 커서, 자동차 점화 장치는 이것으로 불꽃을 튀겨요.',
            why: ['한쪽은 전류가 늘어나고 다른 쪽은 줄어들어요. 막으려는 방향도 같을까요?', '', '여는 순간에도 자기력선이 사라지면서 변해요.'],
          },
          {
            h: '패드에 직류를 계속 흘리면<br>스마트폰이 충전될까요?', p: '충전 패드 속에는 1차 코일이, 스마트폰 속에는 2차 코일이 있어요.',
            s: {k: 0, M: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {phone: 1, nt: 1}, after: {phone: 2}, ask: ['충전된다', '충전되지 않는다', '천천히 충전된다'], ok: 1,
            yes: '맞았어요. 일정하면 충전되지 않아요', yp: '자기력선이 변하지 않아 전압이 0이에요. 그래서 스마트폰과 전기 버스의 무선 충전, 변압기, 금속 탐지기, 교통 카드(RFID)는 모두 전류를 계속 바꿔요.',
            why: ['전류가 일정한 동안 2차 코일을 지나는 자기력선은 변할까요?', '', '느린 것이 아니라 전압이 아예 생기지 않아요. 자기력선이 변하는지 보세요.'],
          },
          {
            h: '코일의 L을 2배로 키우면<br>전구 A는 어떻게 될까요?', p: '코일에 철심을 더 넣으면 L이 커져요. 나머지는 그대로예요.',
            s: {k: 0, M: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {self: 1, nt: 1, L: 3}, after: {L: 6}, ask: ['더 천천히 켜지고 더 어둡다', '더 천천히 켜지고 밝기는 같다', '바로 켜진다'], ok: 1,
            yes: '맞았어요. 늦을 뿐이고<br>밝기는 같아요', yp: '회색 점선이 L을 키우기 전이에요. 전류가 일정해지면 코일은 더는 막지 않아서, 마지막은 언제나 6 V ÷ 6 Ω = 1 A예요.',
            why: ['다 켜진 뒤에는 전류가 변하지 않아요. 그때도 코일이 막을까요?', '', 'L이 크면 같은 변화를 더 세게 막아요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui} = m;
      if (ui.self) { const G = gs(m); return [{id: 'sw', x: G.sx, y: G.y2, w: m.small ? 34 : 50, h: m.small ? 26 : 38}]; }
      const G = g1(m);
      return ui.k ? [{id: 'I', x: mix(G.ka, G.kb, (m.mem.I || 0) / TOP), y: G.yR, r: 42}] : [];
    },
    grab(m, id) { const q = m.mem; if (id === 'sw') { flip(q); q.free = 1; } else { Object.assign(q, {auto: 0, rest: 0, hh: []}); m.act = 'k'; m.ui.hint = 0; } },
    pull(m, id, x) { if (id !== 'I') return; const G = g1(m); m.mem.I = clamp((x - G.ka) / (G.kb - G.ka), 0, 1) * TOP; },
    tick(m, e) {
      const q = m.mem, {ui, s} = m;
      if (!e) return;
      if (q.rest > 0) { q.rest -= e; if (q.rest > 0) return; Object.assign(q, {I: s.k > 0 ? 0 : TOP, h: []}); }
      q.T = (q.T || 0) + e;
      if (ui.self) {
        const L = ui.L || 3;
        if (L !== q.L) { Object.assign(q, {L, on2: 0, sw: 0, st: 0, Is: 0, IA: 0, sh: [], free: 0}); }
        q.st += e;
        if (!q.free && q.st > (q.sw ? 4.4 : q.T < 2 ? .8 : 2.4)) flip(q);
        const b = M.branches(E, RB, L, !!q.sw, q.Is, q.st);
        Object.assign(q, {IA: b.IA, IB: abs(b.IB) < 1e-3 ? 0 : b.IB, a: q.a + b.IA * e * 60, z: q.z + b.IB * e * 60});
        q.sh.push([q.T, q.IA, q.IB]);
        while (q.sh.length && q.sh[0][0] < q.T - SPAN) q.sh.shift();
        return;
      }
      if (ui.phone) { q.a += e; return; }
      let I = q.I || 0, k = s.k;
      if (m.hold === 'I') {
        /* 손으로 끄는 빠르기: 지난 0.14초 동안 바뀐 전류 */
        q.hh = q.hh.filter(z => z[0] > q.T - .14);
        q.hh.push([q.T, I]);
        const [t0, i0] = q.hh[0];
        q.v = mix(q.v || 0, q.T - t0 > .03 ? clamp((I - i0) / (q.T - t0), -4, 4) : 0, min(1, e * 22));
        k = q.v;
        if (abs(k) > .6) q.on += e;
      } else if (ui.run === 'ramp') { const r = M.ramp(q.T); I = r.I; k = r.dI; }
      else if (ui.run === 'close') { const r = q.T < .5 ? {I: 0, dI: 0} : M.rl(0, TOP, .55, q.T - .5); I = r.I; k = r.dI; q.cl = q.T >= .5; }
      else if (ui.run === 'sw') { const t = q.T % 6; const r = t < .6 ? {I: 0, dI: 0} : t < 3.6 ? M.rl(0, TOP, .55, t - .6) : M.rl(M.rl(0, TOP, .55, 3).I, 0, .4, t - 3.6); I = r.I; k = r.dI; q.cl = t >= .6 && t < 3.6; }
      else if (q.auto) {
        I += k * e;
        if (I >= TOP || I <= 0) { I = clamp(I, 0, TOP); if (k) q.rest = .9; }
      } else k = 0;
      if (!q.auto || m.hold) s.k = abs(k) < .04 ? 0 : k;
      Object.assign(q, {I, a: q.a + I * e * 26, z: q.z + V2(s) * e * 26});
      q.h.push([q.T, I, V2(s)]);
      while (q.h.length && q.h[0][0] < q.T - (ui.run === 'sw' ? 6 : 4)) q.h.shift();
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, q = m.mem;
      room(g, w, h, small);
      if (ui.self) return self(g, m);
      if (ui.phone) return phone(g, m);
      const G = g1(m), {ch, cy, wd, c1, c2, L, R, yR, x0, x1} = G, I = q.I || 0, v = V2(s), sw = small ? 2.6 : 4.5;
      /* 자기력선: 전류에 비례해 늘어난다 */
      const N = 8;
      const lines = back => {
        for (let i = 0; i < N; i++) {
          const a = clamp(I * 4 - i, 0, 1), up = i % 2 ? 1 : -1, r = (floor(i / 2) + 1) / 4, yi = cy + (i - 3.5) / N * ch * .84, yt = cy + up * (ch / 2 + (up < 0 ? G.up : G.dn) * r), e = (small ? 10 : 22) + (small ? 16 : 34) * r;
          if (a < .02) continue;
          g.strokeStyle = back ? `rgba(217,100,12,${a * (up < 0 ? .85 : .5)})` : `rgba(255,214,170,${a})`;
          g.lineWidth = small ? 1.5 : 2.2;
          g.beginPath();
          if (back) {
            g.moveTo(x1, yi);
            g.bezierCurveTo(x1 + e, yi, x1 + e, yt, x1 - 8, yt);
            g.lineTo(x0 + 8, yt);
            g.bezierCurveTo(x0 - e, yt, x0 - e, yi, x0, yi);
          } else { g.moveTo(x0, yi); g.lineTo(x1, yi); }
          g.stroke();
          if (back) { const mx = (x0 + x1) / 2 + (i - 3) * (small ? 6 : 13), z = small ? 4 : 6; pen.area(g, [[mx - z, yt], [mx + z * .7, yt - z * .75], [mx + z * .7, yt + z * .75]], `rgba(217,100,12,${a * (up < 0 ? 1 : .6)})`); }
        }
      };
      lines(1);
      /* 1차 회로 */
      const a1 = c1 - wd / 2, b1 = c1 + wd / 2, yj = cy + ch / 2 + (small ? 14 : 28), wire = [[b1, cy + ch / 2], [b1, yj], [R, yj], [R, yR], [L, yR], [L, yj], [a1, yj], [a1, cy + ch / 2]];
      pen.line(g, wire, WIRE, sw);
      charges(g, wire, q.a || 0, ONE, small);
      cell(g, L, (yj + yR) / 2, small);
      if (ui.run === 'close' || ui.run === 'sw') {
        /* 스위치 */
        const d = small ? 14 : 24, x = (L + R) / 2, a = q.cl ? 0 : -.6;
        pen.line(g, [[x - d, yR], [x + d, yR]], '#f1ecfa', small ? 5 : 9);
        pen.line(g, [[x - d, yR], [x - d + cos(a) * d * 2, yR + sin(a) * d * 2]], C.ink, small ? 4 : 7);
        pen.dot(g, x - d, yR, small ? 4 : 6.5, C.ink);
        pen.dot(g, x + d, yR, small ? 4 : 6.5, C.ink);
      } else {
      /* 가변 저항 */
      const kx = mix(G.ka, G.kb, I / TOP), rh = small ? 9 : 15;
      pen.box(g, G.ka - (small ? 8 : 14), yR - rh / 2, G.kb - G.ka + (small ? 16 : 28), rh, rh / 2, '#cbb8a2');
      for (let x = G.ka - (small ? 5 : 9); x < G.kb + (small ? 7 : 13); x += small ? 4 : 6) pen.line(g, [[x, yR - rh / 2 + 1], [x - 2, yR + rh / 2 - 1]], '#8d6f4f', small ? 1.4 : 2);
      if (ui.k) pen.knob(g, kx, yR, ONE, 'x', m.hot === 'I' || m.hold === 'I', small ? 11 : 13);
      else pen.box(g, kx - (small ? 4 : 6), yR - rh, small ? 8 : 12, rh * 2, 3, '#4c5a67');
      if (ui.hint) { const z = (small ? 10 : 16) * (1 + .25 * sin(q.T * 4)); pen.arrow(g, kx + (small ? 16 : 22), yR, kx + (small ? 16 : 22) + z * 1.5, yR, ONE, small ? 3 : 5); pen.arrow(g, kx - (small ? 16 : 22), yR, kx - (small ? 16 : 22) - z * 1.5, yR, ONE, small ? 3 : 5); }
      }
      pen.text(g, `1차 ${num(I, 1)} A`, (L + R) / 2 + (small ? 8 : 12), (yj + yR) / 2 - (small ? 4 : 8), fs + (small ? 0 : 3), {c: ONE, w: 600});
      /* 2차 회로 */
      const a2 = c2 - wd / 2, b2 = c2 + wd / 2, w2 = [[b2, cy + ch / 2], [b2, G.gy], [a2, G.gy], [a2, cy + ch / 2]];
      pen.line(g, w2, WIRE, sw);
      if (!ui.hide) charges(g, w2, q.z || 0, TWO, small);
      /* 철심과 코일 */
      const s1 = g.createLinearGradient(0, cy - ch / 2, 0, cy + ch / 2);
      s1.addColorStop(0, '#7b8894');
      s1.addColorStop(.3, '#aab6c0');
      s1.addColorStop(1, '#65727e');
      pen.box(g, x0, cy - ch / 2, x1 - x0, ch, small ? 4 : 7, s1);
      lines(0);
      const coil = (c, n, ph, col, v) => {
        const o = small ? 4 : 7, sl = wd / n;
        for (let i = 0; i < n; i++) {
          const x = c - wd / 2 + sl * (i + .2), p = [[x, cy - ch / 2 - o], [x + sl * .62, cy + ch / 2 + o]];
          pen.line(g, p, '#8f4a22', small ? 4.6 : 8.4);
          pen.line(g, p, '#d98c5c', small ? 3 : 5.6);
          if (v == null) continue;
          const u = (((ph / 40 + i * .37) % 1) + 1) % 1;
          pen.dot(g, mix(p[0][0], p[1][0], u), mix(p[0][1], p[1][1], u), small ? 2.7 : 4.2, '#fff');
          g.strokeStyle = col;
          g.lineWidth = small ? 1.6 : 2.2;
          g.stroke();
        }
      };
      coil(c1, small ? 6 : 8, q.a || 0, ONE, I);
      coil(c2, small ? 6 : 8, q.z || 0, TWO, ui.hide ? null : v);
      if (ui.lenz) {
        const L1 = wd * .72, y1 = cy - ch * .2, y2 = cy + ch * .22, k = s.k, W = small ? 4 : 7;
        const bar = (x, y, X, c) => { pen.arrow(g, x, y, X, y, 'rgba(255,255,255,.95)', W + (small ? 3 : 5)); pen.arrow(g, x, y, X, y, c, W); };
        pen.box(g, c2 - wd / 2 - 2, cy - ch * .47, wd + 4, ch * .94, 5, 'rgba(255,255,255,.72)');
        if (I > .05) bar(c2 - L1 / 2, y1, c2 + L1 / 2, MAG);
        if (abs(k) > .1) bar(c2 + (k > 0 ? L1 / 2 : -L1 / 2), y2, c2 + (k > 0 ? -L1 / 2 : L1 / 2), TWO);
        pen.chip(g, abs(k) < .1 ? '변하지 않아요' : k > 0 ? (small ? '늘어난다' : '자기력선이 늘어나요') : small ? '줄어든다' : '자기력선이 줄어들어요', c2, cy - ch / 2 - (small ? 17 : 30), fs - (small ? .5 : 1), {c: MAGT, W: w});
      }
      meter(g, c2, G.gy, G.gr, ui.hide ? 0 : v, small);
      if (ui.hide) pen.text(g, '?', c2, G.gy + G.gr * .35, small ? 22 : 34, {c: TWO, w: 600});
      const y2 = cy + ch / 2 + (small ? 18 : 30);
      pen.text(g, '2차', c2, y2, fs + (small ? 0 : 3), {c: TWO, w: 600});
      if (!small && !ui.hide) pen.text(g, way(v), c2, y2 + 21, 14.5, {c: TWO, w: 600});
      if (ui.cnt) pen.chip(g, s.k > .1 ? '늘어나는 중' : s.k < -.1 ? '줄어드는 중' : I > .1 ? '많지만 그대로' : '없음', (x0 + x1) / 2, cy - ch / 2 - G.up - (small ? 2 : 6), fs, {c: MAGT, W: w});
      /* 오른쪽: 두 전류의 그래프 */
      const P = G.P, gap = small ? 26 : 44, H = (P.h - gap * 2) / 2, b = [{x: P.x + (small ? 8 : 30), y: P.y + (small ? 20 : 34), w: P.w - (small ? 14 : 46), h: H - (small ? 2 : 4)}];
      b.push({...b[0], y: b[0].y + H + gap - (small ? 2 : 4)});
      card(g, P.x - (small ? 2 : 0), P.y, P.w + (small ? 4 : 0), P.h + (small ? 6 : 6));
      axes(g, b[0], '1차 전류', ONE, 1, small);
      axes(g, b[1], '2차 전류', TWO, .5, small);
      const Y1 = v => b[0].y + b[0].h * (1 - v / 2.3), Y2 = v => b[1].y + b[1].h * (.5 - clamp(v, -4.5, 4.5) / 9 * (ui.slope || ui.run === 'ramp' ? 1.7 : 1)), px = small ? 11.5 : 14;
      if (!small) { pen.text(g, '2 A', b[0].x - 5, Y1(2), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '0', b[1].x - 5, Y2(0), px, {al: 'right', halo: 0, c: C.soft}); }
      pen.line(g, [[b[0].x, Y1(2)], [b[0].x + b[0].w, Y1(2)]], '#e3dcf0', 1.4);
      if (ui.run === 'ramp') {
        /* 정해진 모양: 0~1 s 증가, 1~3 s 일정, 3~5 s 감소 */
        const u = q.T % M.RAMP_T, X = t => b[0].x + b[0].w * t / 6, fill = (a, z, c, y) => { g.fillStyle = c; g.fillRect(X(a), y.y, X(z) - X(a), y.h); };
        M.RAMP.forEach(r => { if (u >= r.t0 && u < r.t1) { fill(r.t0, r.t1, 'rgba(35,96,196,.09)', b[0]); fill(r.t0, r.t1, 'rgba(160,58,148,.09)', b[1]); } });
        const p1 = M.RAMP.flatMap(r => [[X(r.t0), Y1(r.I0)], [X(r.t1), Y1(r.I0 + r.k * (r.t1 - r.t0))]]);
        pen.line(g, p1, 'rgba(35,96,196,.3)', small ? 2.4 : 3.6);
        const cut = (f, c) => { const p = []; for (let t = 0; t <= u; t += .04) p.push([X(t), f(M.ramp(t))]); if (p.length > 1) pen.line(g, p, c, small ? 2.8 : 4.4); };
        cut(r => Y1(r.I), ONE);
        for (const r of M.RAMP) { const v = -s.M * r.k; pen.line(g, [[X(r.t0), Y2(v)], [X(r.t1), Y2(v)]], 'rgba(160,58,148,.3)', small ? 2.4 : 3.6); if (u > r.t0) pen.line(g, [[X(r.t0), Y2(v)], [X(min(u, r.t1)), Y2(v)]], TWO, small ? 2.8 : 4.4); }
        if (ui.slope) M.RAMP.slice(0, 3).forEach(r => {
          const c = (r.t0 + r.t1) / 2, v = -s.M * r.k, up = r.k > 0;
          pen.text(g, small ? pm(r.k, 0) : up ? '+2' : r.k ? '−1' : '0', X(c) + (up ? (small ? 9 : 16) : r.k ? (small ? 6 : 12) : 0), Y1(r.I0 + r.k * (c - r.t0)) + (up ? (small ? 7 : 10) : r.k ? -(small ? 9 : 14) : small ? 11 : 15), small ? 12.5 : 16, {c: ONE, w: 600});
          pen.text(g, `${pm(v, 0)}${small ? '' : ' A'}`, X(c) + (up ? (small ? 5 : 14) : 0), Y2(v) + (v < 0 ? 1 : -1) * (small ? 9 : 15), small ? 12.5 : 16, {c: TWO, w: 600});
        });
        if (ui.lenz) [['1차와 같게', small ? 2 : 6], ['반대로', b[1].h - (small ? 2 : 4)]].forEach(([t, y]) => pen.text(g, t, b[1].x + b[1].w, b[1].y + y, px - (small ? .5 : 0), {al: 'right', halo: 0, c: C.mute}));
        const r = M.ramp(q.T);
        pen.dot(g, X(u), Y1(r.I), small ? 3.6 : 6, ONE);
        pen.dot(g, X(u), Y2(-s.M * r.dI), small ? 3.6 : 6, TWO);
        return;
      }
      const H1 = q.h || [], X = t => b[0].x + b[0].w * (t - H1[0][0]) / (ui.run === 'sw' ? 6 : 4);
      if (H1.length > 1) {
        const z = H1[H1.length - 1];
        pen.line(g, H1.map(p => [X(p[0]), Y1(p[1])]), ONE, small ? 2.6 : 4);
        pen.dot(g, X(z[0]), Y1(z[1]), small ? 3.6 : 6, ONE);
        if (!ui.hide) { pen.line(g, H1.map(p => [X(p[0]), Y2(p[2])]), TWO, small ? 2.6 : 4); pen.dot(g, X(z[0]), Y2(z[2]), small ? 3.6 : 6, TWO); }
      }
      if (ui.hide) pen.text(g, '?', b[1].x + b[1].w / 2, Y2(0) - (small ? 12 : 22), small ? 24 : 38, {c: TWO, w: 600});
      else if (!small || ui.run) { pen.text(g, '1차와 같게', b[1].x + b[1].w, b[1].y + (small ? 2 : 6), px - (small ? .5 : 0), {al: 'right', halo: 0, c: C.mute}); pen.text(g, '반대로', b[1].x + b[1].w, b[1].y + b[1].h - (small ? 2 : 4), px - (small ? .5 : 0), {al: 'right', halo: 0, c: C.mute}); }
    },
  };
  const flip = q => { Object.assign(q, {Is: q.IA || 0, sw: q.sw ? 0 : 1, st: 0}); };

  /* 자체 유도: 코일과 전구 A, 저항과 전구 B 가 나란히 */
  const gs = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 10 : 26), B = w - (small ? 6 : 22) - X, cw = small ? 132 : clamp(B * .34, 210, 290), x1 = X + B - cw - (small ? 16 : 44);
    return {x0: X + (small ? 6 : 10), x1, y0: A.y0 + (small ? 30 : 52), y1: A.y0 + (h - A.y0) * (small ? .54 : .5), y2: h - (small ? 34 : 66), sx: X + (x1 - X) * .66, P: {x: x1 + (small ? 14 : 38), y: A.y0 + (small ? 8 : 26), w: cw, h: h - A.y0 - (small ? 32 : 76)}};
  };
  const self = (g, m) => {
    const {ui, small, fs} = m, q = m.mem, {x0, x1, y0, y1, y2, sx, P} = gs(m), W = small ? 2.8 : 5, r = small ? 13 : 24, bx = mix(x0, x1, .76), lx = mix(x0, x1, .34), cl = (x1 - x0) * .36, IA = q.IA || 0, IB = q.IB || 0;
    pen.line(g, [[x0, y0], [x1, y0]], WIRE, W);
    pen.line(g, [[x0, y1], [x1, y1]], WIRE, W);
    pen.line(g, [[x0, y0], [x0, y2], [sx - (small ? 15 : 26), y2]], WIRE, W);
    pen.line(g, [[x1, y0], [x1, y2], [sx + (small ? 15 : 26), y2]], WIRE, W);
    charges(g, [[x0, y0], [x1, y0]], q.a || 0, ONE, small);
    charges(g, [[x0, y1], [x1, y1]], q.z || 0, MAG, small);
    /* 코일과 철심, 저항 */
    const ch = small ? 18 : 32, n = small ? 7 : 9;
    pen.box(g, lx - cl / 2, y0 - ch * .36, cl, ch * .72, 4, ui.L === 6 ? '#5d6a76' : '#a9b5bf');
    for (let i = 0; i < n; i++) { const x = lx - cl * .42 + cl * .84 * i / (n - 1), p = [[x - cl * .035, y0 - ch * .62], [x + cl * .035, y0 + ch * .62]]; pen.line(g, p, '#8f4a22', small ? 4 : 7.4); pen.line(g, p, '#d98c5c', small ? 2.6 : 5); }
    pen.box(g, lx - cl * .36, y1 - ch * .34, cl * .72, ch * .68, ch * .3, '#e8d9b8');
    ['#a5372c', '#4a3a2c', '#c9962b'].forEach((c, i) => pen.box(g, lx - cl * .2 + i * cl * .16, y1 - ch * .34, cl * .06, ch * .68, 1, c));
    pen.text(g, small ? '코일' : `코일 L = ${ui.L || 3} H`, lx, y0 - ch * .62 - (small ? 10 : 16), small ? 12.5 : 15, {c: '#8f4a22', w: 600});
    if (!small) pen.text(g, '저항', lx, y1 - ch * .34 - 14, 15, {c: C.soft, w: 600});
    bulb(g, bx, y0, r, min(1, IA * IA));
    bulb(g, bx, y1, r, min(1, IB * IB));
    pen.text(g, 'A', bx + r + (small ? 8 : 13), y0 - (small ? 11 : 18), fs + 1, {c: ONE, w: 600});
    pen.text(g, 'B', bx + r + (small ? 8 : 13), y1 - (small ? 11 : 18), fs + 1, {c: MAGT, w: 600});
    /* 전지와 스위치 */
    const ex = mix(x0, sx, .42);
    g.save();
    g.translate(ex, y2);
    g.rotate(-PI / 2);
    cell(g, 0, 0, small);
    g.restore();
    if (!small) pen.text(g, '6 V', ex, y2 + 28, 14.5, {halo: 0, c: C.soft, w: 600});
    const d = small ? 15 : 26, a = q.sw ? 0 : -.6;
    pen.line(g, [[sx - d, y2], [sx - d + cos(a) * d * 2, y2 + sin(a) * d * 2]], C.ink, small ? 4 : 7);
    pen.dot(g, sx - d, y2, small ? 4 : 6.5, C.ink);
    pen.dot(g, sx + d, y2, small ? 4 : 6.5, C.ink);
    pen.chip(g, q.sw ? '열기' : '닫기', sx, y2 + (small ? 18 : 32), fs, {c: '#fff', bg: C.ink});
    /* 두 전류의 그래프 */
    card(g, P.x, P.y, P.w, P.h);
    const b = {x: P.x + (small ? 10 : 34), y: P.y + (small ? 22 : 40), w: P.w - (small ? 18 : 52), h: P.h - (small ? 30 : 58)}, Y = v => b.y + b.h * (.52 - v * .46), H = q.sh || [], X = t => b.x + b.w * (t - (H.length ? H[0][0] : q.T)) / SPAN, px = small ? 11.5 : 14;
    axes(g, b, '전구의 전류', C.ink, .52, small);
    if (!small) { pen.text(g, '1 A', b.x - 5, Y(1), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '0', b.x - 5, Y(0), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[b.x, Y(1)], [b.x + b.w, Y(1)]], '#e3dcf0', 1.4);
    /* L 을 키웠을 때 견줄 회색 곡선 */
    if (ui.L === 6 && q.sw && H.length) { const t0 = q.T - q.st, p = []; for (let t = 0; t < q.st; t += .06) if (t0 + t > q.T - SPAN) p.push([X(t0 + t), Y(M.branches(E, RB, 3, true, 0, t).IA)]); if (p.length > 1) pen.line(g, p, '#8b97a2', small ? 2.2 : 3.4, [6, 5]); }
    if (H.length > 1) { pen.line(g, H.map(p => [X(p[0]), Y(p[2])]), MAG, small ? 2.2 : 3.4); pen.line(g, H.map(p => [X(p[0]), Y(p[1])]), ONE, small ? 2.8 : 4.6); }
    pen.text(g, 'A', X(q.T) - (small ? 5 : 8), Y(IA) + (small ? 11 : 17), small ? 13 : 16, {c: ONE, w: 600});
    if (abs(IA - IB) > .12) pen.text(g, 'B', X(q.T) - (small ? 5 : 8), Y(IB) - (small ? 9 : 14) * sign(IB || 1), small ? 13 : 16, {c: MAGT, w: 600});
  };

  /* 무선 충전: 패드 속 1차 코일, 스마트폰 속 2차 코일 */
  const phone = (g, m) => {
    const {w, h, A, small, ui, fs} = m, t = m.mem.a || 0, both = ui.phone === 2, X = A.x0 + (small ? 6 : 10), B = w - (small ? 6 : 24) - X, W = min(B * (both ? .44 : .66), (h - A.y0) * (small ? 1.05 : 1.2)), k = W / 250, hp = 52 * k, yp = h - (small ? 16 : 34) - hp, ph = 30 * k, py = yp - 66 * k;
    (both ? [0, 1] : [0]).forEach(i => {
      const x = X + B * (both ? (i ? .76 : .24) : .5), I = i ? sin(t * 4.4) : 1;
      const turns = (y, c, v) => { for (let j = 0; j < 9; j++) { const X = x + (j - 4) * W * .082; if (j === 4) continue; pen.dot(g, X, y, 7 * k, c); if (v != null && abs(v) > .05) pen.text(g, (j < 4) === (v > 0) ? '•' : '×', X, y, 14 * k, {halo: 0, c: '#fff', w: 700}); } };
      pen.box(g, x - W * .45, py, W * .9, ph, 10 * k, '#fff');
      g.strokeStyle = '#7c8893';
      g.lineWidth = small ? 2 : 3;
      g.stroke();
      g.save();
      g.shadowColor = 'rgba(60,40,100,.3)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 4;
      pen.box(g, x - W / 2, yp, W, hp, 14 * k, '#3f4d59');
      g.restore();
      /* 자기력선 */
      g.save();
      g.beginPath();
      g.rect(x - W, 0, W * 2, yp + 34 * k);
      g.clip();
      for (const z of [-1, 1]) for (let j = 1; j <= 3; j++) {
        g.beginPath();
        g.ellipse(x + z * W * (.1 + .055 * j), yp - 12 * k, W * (.05 + .05 * j), (36 + j * 19) * k, 0, 0, 7);
        g.strokeStyle = `rgba(217,100,12,${.8 * abs(I)})`;
        g.lineWidth = small ? 1.6 : 2.6;
        g.stroke();
      }
      g.restore();
      turns(yp + 15 * k, '#d98c5c', I);
      turns(py + ph / 2, '#c88fc0', i ? -cos(t * 4.4) : null);
      pen.text(g, both ? (i ? '교류' : '직류') : '일정한 직류 2 A', x, yp + 38 * k, small ? 13 : 17, {halo: 0, c: '#fff', w: 600});
      const yc = py - (small ? 22 : 40) - 16 * k;
      pen.chip(g, !both ? '충전될까요?' : i ? '충전 중' : '충전 안 됨', x, yc, fs + (small ? 0 : 2), {c: !both ? TWO : i ? C.green : C.red, W: w});
      if (both) pen.text(g, i ? (small ? '계속 변해요' : '자기력선이 계속 변해요') : small ? '변하지 않아요' : '자기력선이 변하지 않아요', x, yc - (small ? 20 : 34), small ? 12.5 : 15, {c: MAGT, w: 600});
    });
  };

  /* ── 2. 변압기 ── */
  const U1 = 220, N1 = 1000, tr = s => M.transformer(U1, N1, s.N, s.R), amp = v => (v < .0995 ? num(v, 3).replace(/0$/, '') : trim(v, 2));
  const g2 = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 8), B = w - (small ? 6 : 22) - X, pw = small ? 124 : clamp(B * .3, 190, 260), dw = B - pw - (small ? 8 : 24), sw = small ? 38 : 82, lt = small ? 20 : 40, y0 = A.y0 + (small ? 12 : 34), y1 = h - (small ? 38 : 72);
    return {X, dw, lt, y0, y1, x0: X + sw, x1: X + dw - sw, cy: (y0 + y1) / 2, sx: X + (small ? 15 : 30), bx: X + dw - (small ? 15 : 30), P: {x: X + dw + (small ? 8 : 24), y: A.y0 + (small ? 4 : 14), w: pw, h: h - A.y0 - (small ? 24 : 52)}};
  };
  const trans = {
    k: '변압기', nick: '변압기', s: {N: 50, R: 11}, b: {N: 1000, R: 11}, act: 'N', cols: '1.05fr 1fr 1fr 1.05fr',
    n: {
      N: {i: 1, at: [0, 0], n: '2차 코일을 감은 수', u: '번', min: 50, max: 2000, step: 50, x0: 0, c: TWO},
      R: {i: 1, at: [0, 1], n: '전구의 저항', u: 'Ω', min: 11, max: 110, step: 11, x0: 0, c: LIGHT},
      V: {at: [1, 0], n: '2차 전압', u: 'V', c: TWO, f: s => tr(s).V2, e: s => `0.22 V × ${tint(TWO, num(s.N) + '번')}`},
      I: {at: [2, .5], n: '2차 전류', u: 'A', c: TWO, f: s => tr(s).I2, fmt: amp, tag: () => '', e: s => `${tint(TWO, num(tr(s).V2) + ' V')} ÷ ${tint(LIGHT, num(s.R) + ' Ω')}`},
      J: {at: [3, .5], n: '1차 전류', u: 'A', c: ONE, f: s => tr(s).I1, fmt: amp, tag: () => '', e: s => `${tint(TWO, `${num(tr(s).V2)} V × ${amp(tr(s).I2)} A`)} ÷ 220 V`},
    },
    l: [['N', 'V', '한 번에 0.22 V씩'], ['V', 'I'], ['R', 'I'], ['I', 'J', '전력이 같게']],
    claim({s}) {
      const k = tr(s).V2 / U1, say = k => (same(k, .5) ? '절반' : k < 1 && same(1 / k, round(1 / k)) ? `${round(1 / k)}분의 1` : `${trim(k, 2)}배`), be = k => say(k) + (say(k).endsWith('배') ? '예요' : '이에요');
      return same(k, 1) ? '감은 수가 똑같으면<br>전압도 전류도 똑같아요' : `2차 전압은 1차의 ${say(k)},<br>전류는 ${be(1 / k)}`;
    },
    enter(m) { m.mem.T = m.mem.T || 0; },
    steps: [
      {
        k: '예상', h: '50번만 감은 코일은<br>몇 V가 될까요?', p: '1000번 감은 1차 코일에 220 V 교류를 넣어요. 50번 감은 2차 코일은 전선으로 이어져 있지 않고, 철심만 함께 써요.',
        s: {N: 50, R: 11}, show: [], fix: 1, ui: {hide: 1, nt: 1}, ask: ['11 V', '220 V 그대로', '4400 V'], ok: 0,
        a: {
          h: '20분의 1인<br>11 V가 됐어요', show: ['V'], ui: {nt: 1, wave: 1},
          p: ['맞아요. 감은 수가 20분의 1이니까 전압도 20분의 1이에요.', '이어져 있지 않아서 전압이 그대로 오지는 않아요. 감은 수를 따라 20분의 1이 됐어요.', '적게 감았는데 커질 수는 없어요. 감은 수를 따라 20분의 1이 됐어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '한 바퀴', h: '한 바퀴마다<br>똑같이 0.22 V가 생겨요', p: '철심이 자기력선을 가두어서 모든 바퀴를 똑같은 자기력선이 지나가요. 1차는 1000바퀴에 220 V, 2차는 50바퀴에 11 V예요.',
        s: {N: 50, R: 11}, show: ['V'], lit: ['N', 'V'], ui: {turn: 1, wave: 1, nt: 1},
      },
      {
        k: '전류', h: '전압은 20분의 1인데<br>전류는 20배예요', p: '전구에는 11 V ÷ 11 Ω = 1 A가 흐르고, 1차에는 0.05 A만 흘러요. 전류도 감은 수에 비례한다고 보면 20 A라는 틀린 답이 나와요.',
        s: {N: 50, R: 11}, lit: ['V', 'I', 'J', 'R'], ui: {cur: 1, wave: 1, nt: 1},
      },
      {
        k: '전력', h: '전압 × 전류는<br>양쪽이 똑같아요', p: '높이가 전압, 폭이 전류인 네모예요. 220 × 0.05와 11 × 1은 모두 11 W예요. 변압기는 에너지를 만들지 않고 모양만 바꿔요.',
        s: {N: 50, R: 11}, ui: {cur: 1, rect: 1, nt: 1},
      },
      {
        k: '직류', h: '직류를 넣으면<br>2차 전압이 사라져요', p: '일정한 전류는 자기력선을 만들어도 바꾸지는 못해요. 그래서 변압기에는 교류만 써요.',
        s: {N: 50, R: 11}, show: [], lit: [], fix: 1, ui: {dc: 1, wave: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => trans.claim(m), p: '회색은 2차도 1000번 감았을 때예요. 감은 수와 전구를 바꿔 보세요. <b>V₁ : V₂ = N₁ : N₂ = I₂ : I₁</b>', s: {N: 2000, R: 110}, b: {N: 1000, R: 110}, ui: {cur: 1, rect: 1}},
      {
        k: '문제', tasks: [
          {
            h: '220 V를 55 V로<br>낮춰 보세요', p: '1차 코일은 1000번 감겨 있어요. 2차 코일을 감은 수를 정하고 확인을 눌러 보세요.',
            s: {N: 1000, R: 11}, show: [], fix: ['R'], ui: {hide: 1}, btn: '확인', ok: m => abs(tr(m.s).V2 - 55) < .5, after: {hide: 0, wave: 1, turn: 1},
            yes: '맞았어요. 250번이에요', yp: '전압이 4분의 1이 되려면 감은 수도 1000번의 4분의 1이면 돼요.',
            no: ({s}) => `${num(tr(s).V2)} V가 됐어요. ${tr(s).V2 > 55 ? '아직 높아요.' : '너무 낮아졌어요.'} 전압은 감은 수를 그대로 따라가요.`,
          },
          {
            h: '2차를 1차의 2배로 감으면<br>2차 전류는 1차의 몇 배?', p: '1차는 1000번, 2차는 2000번 감은 변압기예요. 잃는 에너지는 없어요.',
            s: {N: 2000, R: 110}, show: [], keep: 1, lit: [], fix: 1, ui: {hide: 1}, after: {hide: 0, cur: 1, rect: 1}, ask: ['절반', '똑같다', '2배'], ok: 0,
            yes: '맞았어요. 절반이에요', yp: '전압이 2배가 되니 전류는 절반이어야 전력이 같아요. 220 V × 8 A = 440 V × 4 A예요.',
            why: ['', '전류까지 같으면 2차 전력이 1차의 2배가 돼요. 에너지가 저절로 생긴 셈이에요.', '전압도 2배, 전류도 2배면 전력이 4배가 돼요. 그럴 수 있을까요?'],
          },
          {
            h: '전구의 저항이 2배가 되면<br>2차 전압은 어떻게 될까요?', p: '감은 수는 1000번과 50번 그대로예요. 전구만 11 Ω에서 22 Ω으로 바꿔요.',
            s: {N: 50, R: 22}, b: {N: 50}, act: 'R', show: [], fix: 1, ui: {hide: 1}, after: {hide: 0, cur: 1, rect: 1}, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로 11 V예요', yp: '전압은 감은 수만으로 정해져요. 달라지는 것은 전류예요. 2차 전류가 0.5 A로 줄고, 1차 전류도 따라서 절반이 돼요.',
            why: ['저항이 바꾸는 것은 전류예요. 한 바퀴에 생기는 전압이 달라졌을까요?', '', '저항이 바꾸는 것은 전류예요. 한 바퀴에 생기는 전압이 달라졌을까요?'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = g2(m), {lt, x0, x1, y0, y1, cy, sx, bx, P} = G, t = tr(s), T = m.mem.T || 0, W = 2 * PI * .5, ph = still ? .9 : sin(T * W), F = ui.dc ? 1 : ph, dF = ui.dc ? 0 : still ? .5 : cos(T * W), hide = ui.hide;
      room(g, w, h, small);
      /* 철심 */
      g.save();
      g.shadowColor = 'rgba(60,40,100,.28)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 4;
      g.beginPath();
      g.roundRect(x0, y0, x1 - x0, y1 - y0, small ? 6 : 10);
      g.roundRect(x0 + lt, y0 + lt, x1 - x0 - lt * 2, y1 - y0 - lt * 2, small ? 3 : 5);
      const c = g.createLinearGradient(x0, y0, x1, y1);
      c.addColorStop(0, '#a4b0ba');
      c.addColorStop(1, '#76838f');
      g.fillStyle = c;
      g.fill('evenodd');
      g.restore();
      /* 철심 속 자기력선: 두 코일을 똑같이 지나간다 */
      for (let i = 0; i < (small ? 3 : 4); i++) {
        const o = lt * (small ? (i + 1) / 4 : (i + 1) / 5), a = clamp(abs(F) * 1.25, 0, 1);
        g.beginPath();
        g.roundRect(x0 + o, y0 + o, x1 - x0 - o * 2, y1 - y0 - o * 2, small ? 5 : 9);
        g.strokeStyle = `rgba(255,190,130,${a})`;
        g.lineWidth = small ? 1.6 : 2.6;
        g.stroke();
      }
      const z = (small ? 5 : 10) * (abs(F) > .08 ? 1 : 0), mx = (x0 + x1) / 2, dr = sign(F);
      if (z) for (const [X, Y, d] of [[mx, y0 + lt / 2, dr], [mx, y1 - lt / 2, -dr]]) pen.area(g, [[X + z * d, Y], [X - z * d * .7, Y - z * .8], [X - z * d * .7, Y + z * .8]], `rgba(255,214,170,${clamp(abs(F) * 1.4, 0, 1)})`);
      /* 코일: 한 줄이 50번 */
      const coil = (X, n, side) => {
        const H = y1 - y0 - lt * 2.3, sp = min(H / n, small ? 5 : 11), o = small ? 5 : 9, lw = clamp(sp * .72, small ? 1.4 : 2, small ? 3.4 : 6.4);
        for (let i = 0; i < n; i++) {
          const y = cy + (i - (n - 1) / 2) * sp, p = [[X - lt / 2 - o, y - sp * .2], [X + lt / 2 + o, y + sp * .2]];
          pen.line(g, p, side ? '#7a3570' : '#1f4c92', lw);
          if (lw > 2.4) pen.line(g, p, side ? '#d690cc' : '#8fb2ea', lw * .42);
        }
        return [cy - (n - 1) / 2 * sp, cy + (n - 1) / 2 * sp];
      };
      const a1 = x0 + lt / 2, a2 = x1 - lt / 2, o = small ? 5 : 9, lw = small ? 2.4 : 4, e1 = [cy - (y1 - y0) * .3, cy + (y1 - y0) * .3], r = small ? 14 : 27;
      /* 전선 */
      pen.line(g, [[a1 - lt / 2 - o, e1[0]], [sx, e1[0]], [sx, e1[1]], [a1 - lt / 2 - o, e1[1]]], WIRE, lw);
      pen.line(g, [[a2 + lt / 2 + o, e1[0]], [bx, e1[0]], [bx, e1[1]], [a2 + lt / 2 + o, e1[1]]], WIRE, lw);
      const [p0, p1] = coil(a1, 20, 0), [q0, q1] = coil(a2, max(1, round(s.N / 50)), 1);
      pen.line(g, [[a1 - lt / 2 - o, e1[0]], [a1 - lt / 2 - o, min(p0, e1[0])]], WIRE, lw);
      pen.line(g, [[a2 + lt / 2 + o, e1[0]], [a2 + lt / 2 + o, q0]], WIRE, lw);
      pen.line(g, [[a2 + lt / 2 + o, e1[1]], [a2 + lt / 2 + o, q1]], WIRE, lw);
      if (p1 < 0) return;
      if (ui.cur && !still) {
        /* 전류의 크기만큼 크게 흔들린다 */
        const big = max(t.I1, t.I2), mv = I => (small ? 9 : 17) * sqrt(I / big) * -cos(T * W);
        charges(g, [[a1 - lt / 2 - o, e1[0]], [sx, e1[0]], [sx, e1[1]], [a1 - lt / 2 - o, e1[1]]], 8 + mv(t.I1), ONE, small);
        charges(g, [[a2 + lt / 2 + o, e1[0]], [bx, e1[0]], [bx, e1[1]], [a2 + lt / 2 + o, e1[1]]], 8 + mv(t.I2), TWO, small);
      }
      /* 전원과 전구 */
      pen.dot(g, sx, cy, r, '#fff');
      g.strokeStyle = ONE;
      g.lineWidth = small ? 2.4 : 4;
      g.stroke();
      if (ui.dc) { pen.line(g, [[sx - r * .5, cy - r * .16], [sx + r * .5, cy - r * .16]], ONE, small ? 2 : 3.4); pen.line(g, [[sx - r * .5, cy + r * .2], [sx + r * .5, cy + r * .2]], ONE, small ? 2 : 3.4, [r * .22, r * .18]); }
      else pen.line(g, Array.from({length: 21}, (_, i) => [sx - r * .55 + i / 20 * r * 1.1, cy - sin(i / 20 * PI * 2) * r * .34]), ONE, small ? 2 : 3.4);
      const pow = hide || ui.dc ? 0 : clamp((t.P2 / 40) ** .3, .25, 1);
      bulb(g, bx, cy, r, pow);
      pen.text(g, '1000번', a1, y1 + (small ? 10 : 18), small ? 12.5 : 16, {c: ONE, w: 600});
      pen.text(g, `${num(s.N)}번`, a2, y1 + (small ? 10 : 18), small ? 12.5 : 16, {c: TWO, w: 600});
      const yv = e1[0] - (small ? 13 : 24);
      pen.chip(g, ui.dc ? '직류' : '220 V', sx, yv, fs, {c: ONE, W: w});
      pen.chip(g, hide ? '? V' : ui.dc ? '0 V' : `${num(t.V2)} V`, bx, yv, fs, {c: TWO, W: w});
      if (ui.cur && !hide) { const ya = e1[1] + (small ? 14 : 24); pen.chip(g, `${amp(t.I1)} A`, sx, ya, fs, {c: ONE, W: w}); pen.chip(g, `${amp(t.I2)} A`, bx, ya, fs, {c: TWO, W: w}); }
      if (ui.turn) pen.chip(g, small ? '한 바퀴 0.22 V' : '한 바퀴마다 0.22 V', (x0 + x1) / 2, cy, fs, {c: MAGT, W: w});
      else if (ui.dc) pen.chip(g, small ? '그대로' : '변하지 않는 자기력선', (x0 + x1) / 2, cy, fs, {c: MAGT, W: w});
      if (!ui.dc && !ui.turn) ['그림 한 줄이 50번', '120배 느리게'].forEach((t, i) => pen.text(g, t, (x0 + x1) / 2, cy + (i - .5) * (small ? 18 : 24), small ? 12.5 : 14.5, {halo: 0, c: C.soft}));
      if (!ui.wave && !ui.rect) {
        card(g, P.x, P.y, P.w, P.h);
        pen.text(g, '?', P.x + P.w / 2, P.y + P.h / 2, small ? 34 : 60, {c: '#b9a6dc', halo: 0, w: 600});
        return;
      }
      card(g, P.x, P.y, P.w, P.h);
      if (ui.wave) {
        /* 두 전압의 물결 */
        const top = max(U1, t.V2) * 1.08, H = (P.h - (small ? 44 : 84)) / 2, b = {x: P.x + (small ? 9 : 18), y: P.y + (small ? 21 : 38), w: P.w - (small ? 18 : 36), h: H}, c2 = {...b, y: b.y + H + (small ? 21 : 38)};
        axes(g, b, '1차 전압', ONE, .5, small);
        axes(g, c2, '2차 전압', TWO, .5, small);
        const wv = (b, V, c, on) => pen.line(g, Array.from({length: 61}, (_, i) => { const u = i / 60, y = on ? cos(T * W - (1 - u) * PI * 4) * V / top : 0; return [b.x + b.w * u, b.y + b.h * (.5 - y * .48)]; }), c, small ? 2.6 : 4);
        if (ui.dc) pen.line(g, [[b.x, b.y + b.h * .06], [b.x + b.w, b.y + b.h * .06]], ONE, small ? 2.6 : 4); else wv(b, U1, ONE, 1);
        wv(c2, t.V2, TWO, !ui.dc);
        if (dF > 9) return;
      } else {
        /* 전압 × 전류: 넓이가 같은 두 네모 */
        const Vm = max(U1, t.V2), Im = max(t.I1, t.I2), b = {x: P.x + (small ? 12 : 22), w: P.w - (small ? 22 : 42), h: P.h - (small ? 72 : 122)}, gap = small ? 8 : 16, bw = (b.w - gap) * (Im > min(t.I1, t.I2) * 1.02 ? 1 : .5), tot = t.I1 + t.I2, kx = (b.w - gap) / tot, z = P.y + P.h - (small ? 26 : 46);
        pen.text(g, small ? '넓이가 전력' : '넓이가 전력이에요', P.x + (small ? 9 : 18), P.y + (small ? 14 : 24), small ? 12.5 : 15, {al: 'left', halo: 0, c: C.soft, w: 600});
        let X = b.x;
        [[U1, t.I1, ONE, '1차'], [t.V2, t.I2, TWO, '2차']].forEach(([V, I, c, n], i) => {
          const wd = max(3, I * kx), H = max(3, V / Vm * b.h), left = wd < 40;
          pen.box(g, X, z - H, wd, H, 2, c);
          pen.text(g, n, left ? X : X + wd / 2, z + (small ? 11 : 17), small ? 12.5 : 15, {al: left ? (i ? 'right' : 'left') : 'center', halo: 0, c, w: 600});
          if (!small && left && i) pen.text(g, '', X, z, 12);
          X += wd + gap;
        });
        if (bw < 0) return;
        pen.line(g, [[P.x + (small ? 8 : 14), z + 1], [P.x + P.w - (small ? 8 : 14), z + 1]], '#8b97a2', small ? 1.4 : 2);
        pen.chip(g, `둘 다 ${t.P2 < 100 ? trim(t.P2, 1) : won(t.P2)} W`, P.x + P.w / 2, P.y + (small ? 33 : 58), fs + (small ? 0 : 1), {c: C.ink, W: w});
      }
    },
  };

  /* ── 3. 송전 ── */
  const VS = [220, 330, 440, 660, 1100, 1650, 2200, 3300, 4400, 6600, 11000, 16500, 22000], TOPV = VS.length - 1;
  const volt = x => { const i = clamp(floor(x + 1e-9), 0, TOPV), j = min(TOPV, i + 1); return VS[i] * (VS[j] / VS[i]) ** (x - i); };
  const tx = s => M.transmission(s.P * 1000, volt(s.x), s.R), I3 = s => tx(s).I, loss = s => tx(s).loss, W3 = v => (v < 9.95 ? trim(v, 2) : won(v));
  const frac = k => (k > .995 ? times(k) : k > .4 ? times(k) : `${won(1 / k)}분의 1`);
  const still0 = (s, b) => (s.x === b.x && s.P === b.P && s.R === b.R ? '' : '그대로');
  const grid = {
    k: '송전', nick: '전기를 멀리 보내기', s: {x: 0, P: 11, R: 2}, b: {x: 0, P: 11, R: 2}, act: 'x', cols: '.95fr .9fr 1.35fr 1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '보내는 전압', u: 'V', min: 0, max: TOPV, step: 1, c: TWO, fmt: x => won(volt(x)), tag: (s, b) => (same(s.x, b.x) ? '' : times(volt(s.x) / volt(b.x)))},
      P: {i: 1, at: [0, 1], n: '보내는 전력', u: 'kW', min: 1, max: 11, step: 1, x0: 0, c: LIGHT},
      I: {at: [1, 0], n: '전선의 전류', u: 'A', c: ONE, f: I3, fmt: v => trim(v, v < 10 ? 2 : 0), e: s => `${tint(LIGHT, won(s.P * 1000) + ' W')} ÷ ${tint(TWO, won(volt(s.x)) + ' V')}`, tag: (s, b) => (same(I3(s), I3(b)) ? still0(s, b) : I3(s) < I3(b) ? frac(I3(s) / I3(b)) : times(I3(s) / I3(b)))},
      R: {i: 1, at: [1, 1], n: '전선의 저항', u: 'Ω', d: 1, min: .5, max: 4, step: .5, x0: 0, c: WIRE, t: '#46596a'},
      L: {at: [2, .5], n: '전선에서 잃는 전력', u: 'W', c: MAG, t: MAGT, f: loss, fmt: W3, e: s => `(${tint(ONE, trim(I3(s), 2) + ' A')})² × ${tint('#46596a', trim(s.R) + ' Ω')}`, tag: (s, b) => (same(loss(s), loss(b)) ? still0(s, b) : loss(s) < loss(b) ? frac(loss(s) / loss(b)) : times(loss(s) / loss(b)))},
      D: {at: [3, .5], n: '집에 닿는 전력', u: 'W', c: C.green, f: s => tx(s).delivered, fmt: v => (abs(v - round(v)) > .04 && v < 1e6 ? num(floor(v)).replace(/\B(?=\d{3}$)/, ',') + num(v % 1, 1).slice(1) : won(v)), tag: () => '', e: s => `${tint(LIGHT, won(s.P * 1000))} − ${tint(MAGT, W3(loss(s)))}`},
    },
    l: [['x', 'I', '높일수록 줄어요'], ['P', 'I'], ['I', 'L', '두 번 곱해요'], ['R', 'L'], ['L', 'D', '나머지가 집으로']],
    claim({s, b}) {
      const k = volt(s.x) / volt(b.x), one = abs(k - 1) < .005;
      if (one && s.P === b.P && s.R === b.R) return `보낸 전력의 ${num(tx(s).frac * 100)}%를<br>전선에서 잃어요`;
      if (s.P === b.P && s.R === b.R) return `전압이 ${times(k)}면<br>손실은 ${frac(1 / k / k)}이에요`.replace('배이에요', '배예요');
      return `${won(s.P * 1000)} W 가운데<br>${W3(loss(s))} W를 전선에서 잃어요`;
    },
    enter(m) { m.mem.T = m.mem.T || 0; },
    steps: [
      {
        k: '예상', h: '전압을 100배로 높여 보내면<br>전선에서 잃는 전력은?', p: '11 kW를 저항이 2 Ω인 전선으로 보내요. 220 V로 보내면 5000 W를 잃어요.',
        s: {x: 0, P: 11, R: 2}, show: [], fix: 1, ui: {}, ask: ['100배로 늘어난다', '100분의 1이 된다', '10,000분의 1이 된다'], ok: 2,
        a: {
          h: '5000 W에서 0.5 W로<br>10,000분의 1이 됐어요', s: {x: TOPV}, show: ['L'], ui: {},
          p: ['전압이 높으니 더 뜨거워질 것 같지요. 그런데 전선은 오히려 차가워졌어요.', '100배니까 100분의 1일 것 같지요. 그보다 훨씬 더, 100 × 100분의 1이 됐어요.', '맞아요. 100배 높였더니 100 × 100분의 1이 됐어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '전류', h: '전압을 높이면<br>전류가 적어도 돼요', p: '보내는 전력은 전압 × 전류예요. 11,000 W를 보내는 데 220 V면 50 A, 10배인 2200 V면 5 A만 흘리면 돼요.',
        s: {x: 6, P: 11, R: 2}, show: ['I'], lit: ['x', 'P', 'I'], ui: {},
      },
      {
        k: '열', h: '전선이 내는 열은<br>전류를 두 번 곱해요', p: '전류가 10분의 1이면 열은 100분의 1이에요. 50 × 50 × 2 = 5000 W가 5 × 5 × 2 = 50 W로 줄었어요.',
        s: {x: 6, P: 11, R: 2}, show: ['I', 'L'], lit: ['I', 'R', 'L'], ui: {},
      },
      {
        k: '함정', h: '220 V는<br>전선 양 끝의 전압이 아니에요', p: '220² ÷ 2로 구하면 24,200 W로, 보낸 11,000 W보다 커요. 전선에 걸리는 전압은 50 A × 2 Ω = 100 V뿐이고, 집에는 120 V가 닿아요.',
        s: {x: 0, P: 11, R: 2}, show: ['I', 'L', 'D'], lit: ['I', 'R', 'L'], ui: {drop: 1},
      },
      {
        k: '합치기', h: m => `${trim(I3(m.s), 2)} A만 흘리니까<br>${W3(loss(m.s))} W만 잃어요`, p: '그래서 발전소에서는 변압기로 전압을 높여 보내고, 집 가까이에서 다시 낮춰요.',
        s: {x: 6, P: 11, R: 2}, ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => grid.claim(m), p: '회색은 220 V로 보낼 때예요. 전압을 높여 보세요. <b>손실 = (P/V)² × R</b>', s: {x: 2, P: 11, R: 2}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '전압을 높여 손실을<br>200 W로 줄여 보세요', p: '11 kW를 2 Ω인 전선으로 보내요. 220 V로 보내면 5000 W를 잃어요.',
            s: {x: 0, P: 11, R: 2}, show: [], fix: ['P', 'R'], ui: {hide: 1}, btn: '보내 보기', ok: m => abs(loss(m.s) - 200) < 5, after: {hide: 0},
            yes: '맞았어요. 5배인 1100 V예요', yp: '손실이 25분의 1이 되려면 전류가 5분의 1이면 돼요. 전류는 11,000 ÷ 1100 = 10 A, 손실은 10² × 2 = 200 W예요.',
            no: ({s}) => `손실이 ${W3(loss(s))} W예요. ${loss(s) > 200 ? '전류가 아직 많아요.' : '너무 많이 높였어요.'} 전류를 몇 분의 1로 줄이면 열이 25분의 1이 될까요?`,
          },
          {
            h: '송전 전압을 2배로 높이면<br>손실은 어떻게 될까요?', p: '보내는 전력과 전선은 그대로예요.',
            s: {x: 2, P: 11, R: 2}, show: [], fix: 1, ui: {hide: 1}, after: {hide: 0}, ask: ['4배', '2배', '절반', '4분의 1'], ok: 3,
            yes: '맞았어요. 4분의 1이에요', yp: '전류가 절반이 되고, 그것을 두 번 곱하니까 4분의 1이에요. 5000 W가 1250 W로 줄어요.',
            why: ['V²/R에 송전 전압을 넣었어요. 그 전압은 전선 양 끝에 걸린 것이 아니에요.', '전압이 높아지면 전류는 줄어요. 전선은 전류 때문에 뜨거워져요.', '전류는 절반이 맞아요. 열은 그 전류를 두 번 곱한 만큼이에요.', ''],
          },
          {
            h: '2 Ω인 전선에 0.5 A가 흘러요.<br>전선에서 잃는 전력은?', p: '11 kW를 22,000 V로 보낼 때예요.',
            s: {x: TOPV, P: 11, R: 2}, show: [], fix: 1, ui: {hide: 1, amp: 1}, after: {hide: 0}, ask: ['0.5 W', '1 W', '11,000 W'], ok: 0,
            yes: '맞았어요. 0.5 W예요', yp: '0.5 × 0.5 × 2 = 0.5 W예요. 220 V로 보낼 때의 5000 W에 견주면 10,000분의 1이에요.',
            why: ['', '전류를 한 번만 곱했어요. 0.5 × 2는 전선에 걸린 전압 1 V예요.', '보내는 전력 전체예요. 전선에서는 전류와 저항만큼만 잃어요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, t = tx(s), T = m.mem.T || 0, hide = ui.hide, hot = hide ? 0 : clamp(log10(max(t.loss, .05) / 5) / 3, 0, 1), Pw = s.P * 1000;
      const X = A.x0 + (small ? 6 : 8), B = w - (small ? 6 : 24) - X, f = A.y0 + (h - A.y0) * (small ? .56 : .6), xa = X + (small ? 52 : 128), xb = X + B - (small ? 50 : 112), k = small ? .5 : 1;
      pen.fade(g, 0, 0, w, h, '#dcd3f2', '#f3effb');
      /* 언덕과 땅 */
      g.fillStyle = '#d3cbe9';
      g.beginPath();
      g.moveTo(0, f);
      for (let i = 0; i <= 40; i++) g.lineTo(w * i / 40, f - (small ? 14 : 34) - (small ? 9 : 22) * sin(i * .42 + .6) - (small ? 4 : 10) * sin(i * 1.1));
      g.lineTo(w, f);
      g.fill();
      g.fillStyle = '#e9e3f6';
      g.fillRect(0, f, w, h - f);
      g.fillStyle = '#b9add6';
      g.fillRect(0, f - 1, w, small ? 2 : 3);
      /* 발전소 */
      const px = X + (small ? 2 : 4);
      pen.box(g, px, f - 46 * k, 74 * k, 46 * k, 3, '#7d8a96');
      pen.box(g, px, f - 52 * k, 74 * k, 8 * k, 2, '#5d6a76');
      pen.area(g, [[px + 8 * k, f - 50 * k], [px + 14 * k, f - 112 * k], [px + 30 * k, f - 112 * k], [px + 36 * k, f - 50 * k]], '#a7b2bc');
      for (let i = 0; i < 3; i++) { const u = (T * .16 + i / 3) % 1; pen.dot(g, px + (22 + 26 * u) * k, f - (118 + 44 * u) * k, (7 + 11 * u) * k, `rgba(255,255,255,${.7 * (1 - u)})`); }
      for (let i = 0; i < 3; i++) pen.box(g, px + (12 + i * 20) * k, f - 34 * k, 11 * k, 13 * k, 2, '#ffe08a');
      /* 변압기 상자 */
      const box = (x, up) => { pen.box(g, x - 15 * k, f - 34 * k, 30 * k, 34 * k, 3, '#5f6f7d'); for (let i = 0; i < 3; i++) pen.line(g, [[x + (i - 1) * 9 * k, f - 34 * k], [x + (i - 1) * 9 * k, f - (up ? 48 : 48) * k]], '#cfd8df', 4 * k); };
      box(xa - 24 * k, 1);
      box(xb + 20 * k, 0);
      /* 철탑과 전선 */
      const np = small ? 3 : 4, tw = i => mix(xa + 6 * k, xb - 14 * k, (i + .5) / np), top = f - (small ? 66 : 148), arm = [0, small ? 9 : 22];
      const col = `rgb(${round(mix(96, 232, hot))},${round(mix(108, 66, hot))},${round(mix(122, 20, hot))})`;
      for (let i = 0; i < np; i++) {
        const x = tw(i), b = small ? 8 : 17;
        for (const z of [-1, 1]) pen.line(g, [[x + z * b, f], [x + z * b * .22, top - 6 * k]], '#6d7b88', small ? 1.6 : 2.6);
        for (let j = 0; j < 4; j++) { const u = j / 4, v = (j + 1) / 4, q = y => b * mix(1, .22, y), Y = y => mix(f, top, y); pen.line(g, [[x - q(u), Y(u)], [x + q(v), Y(v)]], '#8d9aa6', small ? 1 : 1.5); pen.line(g, [[x + q(u), Y(u)], [x - q(v), Y(v)]], '#8d9aa6', small ? 1 : 1.5); }
        arm.forEach(d => pen.line(g, [[x - (small ? 10 : 22), top + d], [x + (small ? 10 : 22), top + d]], '#6d7b88', small ? 1.8 : 3));
      }
      const P0 = [xa - 24 * k, f - 48 * k], P1 = [xb + 20 * k, f - 48 * k], sag = small ? 6 : 14;
      arm.forEach(d => {
        const pts = [P0, ...Array.from({length: np}, (_, i) => [tw(i), top + d]), P1], out = [];
        pts.slice(1).forEach((p, i) => { const a = pts[i]; for (let j = 0; j <= 12; j++) { const u = j / 12; out.push([mix(a[0], p[0], u), mix(a[1], p[1], u) + sag * 4 * u * (1 - u)]); } });
        if (hot > .05) { g.save(); g.shadowColor = `rgba(240,70,10,${hot})`; g.shadowBlur = (small ? 8 : 16) * hot; pen.line(g, out, col, small ? 2.2 : 3.6); g.restore(); }
        pen.line(g, out, col, small ? 2 : 3.2);
      });
      /* 열: 전선에서 올라가는 아지랑이 */
      if (hot > .3 && !still) for (let i = 0; i < (small ? 7 : 12); i++) { const u = (T * .5 + i * .618) % 1, x = mix(xa, xb, (i * .7549 + .08) % 1), y = top - (small ? 4 : 8) - u * (small ? 20 : 38); pen.line(g, [[x, y], [x + sin(T * 5 + i) * 3, y - (small ? 5 : 9)], [x, y - (small ? 9 : 18)]], `rgba(230,80,20,${(hot - .3) * 1.1 * (1 - u)})`, small ? 1.6 : 2.6); }
      /* 집 */
      const hx = X + B - (small ? 36 : 78), lit = hide ? .2 : t.delivered / 11000;
      pen.box(g, hx, f - 46 * k, 66 * k, 46 * k, 2, '#fff8ea');
      pen.area(g, [[hx - 8 * k, f - 44 * k], [hx + 33 * k, f - 78 * k], [hx + 74 * k, f - 44 * k]], '#b0574a');
      for (const i of [0, 1]) { const x = hx + (11 + i * 26) * k; if (lit > .3) { g.save(); g.shadowColor = 'rgba(255,200,60,.9)'; g.shadowBlur = 14 * lit; } pen.box(g, x, f - 33 * k, 17 * k, 17 * k, 2, `rgb(${round(mix(120, 255, lit))},${round(mix(130, 214, lit))},${round(mix(150, 84, lit))})`); if (lit > .3) g.restore(); }
      /* 전선의 전류 */
      const chipY = top + (small ? 27 : 62), cx = tw(np > 3 ? 1 : 0) + (tw(1) - tw(0)) / 2;
      pen.chip(g, hide && !ui.amp ? '? A' : `${trim(t.I, t.I < 10 ? 2 : 0)} A`, cx, chipY, fs + (small ? 0 : 2), {c: ONE, W: w});
      pen.chip(g, `${won(volt(s.x))} V`, xa - (small ? 16 : 24), top - (small ? 8 : 6), fs, {c: TWO, W: w});
      if (ui.drop) pen.chip(g, `${num(volt(s.x) - t.drop)} V`, xb + (small ? 12 : 20), top - (small ? 8 : 6), fs, {c: TWO, W: w});
      /* 아래: 보낸 전력이 전선을 지나며 줄어드는 띠 */
      const y0 = f + (small ? 26 : 46), H = (h - y0 - (small ? 25 : 42)) * s.P / 11, x0 = X + (small ? 2 : 4), x1 = X + B - (small ? 2 : 4), k0 = xa - 8 * k, k1 = xb, D = hide ? 1 : t.delivered / Pw, yb = y0 + (h - y0 - (small ? 25 : 42));
      pen.area(g, [[x0, yb], [x0, yb - H], [k0, yb - H], [k1, yb - H * D], [x1, yb - H * D], [x1, yb]], hide ? '#cfc4e6' : '#9cc7ac');
      if (!hide) {
        pen.area(g, [[k0, yb - H], [k1, yb - H], [k1, yb - H * D]], 'rgba(217,100,12,.75)');
        const v = floor(t.frac * 100 + .5);
        if (t.loss > 300) pen.text(g, small ? `잃은 ${W3(t.loss)} W` : `전선에서 잃은 ${W3(t.loss)} W${v > 2 ? ` (${v}%)` : ''}`, k1, yb - H - (small ? 9 : 14), small ? 12.5 : 16, {al: 'right', c: MAGT, w: 600, hc: '#efe9f8'});
        else pen.text(g, `잃은 ${W3(t.loss)} W`, k1, yb - H - (small ? 9 : 14), small ? 12.5 : 16, {al: 'right', c: MAGT, w: 600, hc: '#efe9f8'});
      } else pen.text(g, '얼마나 잃을까요?', (k0 + k1) / 2, yb - H - (small ? 9 : 14), small ? 12.5 : 16, {c: MAGT, w: 600, hc: '#efe9f8'});
      pen.text(g, `보낸 ${won(Pw)} W`, x0 + (small ? 1 : 2), yb + (small ? 11 : 19), small ? 12.5 : 16, {al: 'left', halo: 0, c: LIGHT, w: 600});
      pen.text(g, hide ? '집에 닿은 ? W' : `집에 닿은 ${grid.n.D.fmt(t.delivered)} W`, x1, yb + (small ? 11 : 19), small ? 12.5 : 16, {al: 'right', halo: 0, c: C.green, w: 600});
      if (ui.drop) {
        const y = top - (small ? 8 : 6);
        pen.span(g, xa + (small ? 14 : 22), y, xb - (small ? 18 : 22), y, TWO, small ? 2 : 3, small ? 4 : 6);
        pen.chip(g, small ? '전선에 100 V' : '전선에 걸린 전압 100 V', (xa + xb) / 2, y, fs, {c: TWO, W: w});
      }
    },
  };

  Flow.add('B2-13', {parts: [two, trans, grid]});
})();
