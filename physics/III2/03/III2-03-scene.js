/* III2-03 광전 효과 식: 거꾸로 건 전압으로 전자의 에너지를 재고(멈추기), 진동수를 바꿔 hf = W + E 를 본다(진동수).
   계산은 III2-03-model.js, 빛의 색과 광자 그림은 kit/photon.js. 진동수는 10¹⁴ Hz 단위 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, light} = Flow, M = window.III2_03;
  const {min, max, abs, round, sqrt, PI, sin, cos, random, atan2} = Math;
  const GOLD = '#b98a00', GOLDT = '#7d5600', HILL = '#a35a12', FAST = C.orange, SUB = t => `<sub>${t}</sub>`;
  const lampC = E => light.css(light.rgb(E));

  /* ── 1. 멈추기: 거꾸로 건 전압은 오르막이다. 1 V 에 1 eV ── */
  const top = s => M.stopV(s.E, s.W), got = s => M.current(-s.V, s.E, s.W, s.n / 10), SPEED = 242;
  const hill = m => {
    const {w, h, A, small} = m, y0 = h - (small ? 42 : 66), xk = A.x0 + (small ? 58 : 104), xp = w - (small ? 40 : 92), kE = min((y0 - A.y0 - (small ? 34 : 60)) / 5, 54);
    return {y0, xk, xp, L: xp - xk, kE, Y: V => y0 - V * kE};
  };
  /* 전류와 전압의 관계 그래프: 문제에서 두 빛을 견준다 */
  const curves = (g, x, y, w, h, list, small) => {
    pen.box(g, x, y, w, h, 12, '#fff');
    const x0 = x + (small ? 14 : 26), x1 = x + w - (small ? 14 : 26), yb = y + h - (small ? 34 : 48), yt = y + (small ? 26 : 40), X = V => mix(x0, x1, (V + 4) / 7), Y = i => mix(yb, yt, i);
    pen.line(g, [[x0, yb], [x1, yb]], '#aeb9c2', 2);
    pen.line(g, [[X(0), yb], [X(0), yt - 8]], '#aeb9c2', 2);
    pen.text(g, '전류', X(0) + 8, yt - 10, small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    for (const [name, E, I, c] of list) {
      const Vs = M.stopV(E, 2), p = Array.from({length: 90}, (_, i) => { const V = mix(-Vs, 3, i / 89); return [X(V), Y(M.current(V, E, 2, I))]; });
      pen.line(g, p, c, small ? 3 : 4.5);
      pen.dot(g, X(-Vs), yb, small ? 5 : 7, c);
      pen.text(g, `−${trim(Vs)} V`, X(-Vs), yb + (small ? 15 : 20), small ? 13 : 15, {halo: 0, c, w: 600});
      pen.text(g, `빛 ${name}`, X(2.5), Y(I) - (small ? 11 : 16), small ? 13 : 16, {c, w: 600});
    }
    pen.text(g, '0', X(0), yb + (small ? 15 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.text(g, '바로 건 전압 →', x1, yb + (small ? 15 : 20), small ? 12.5 : 14, {al: 'right', halo: 0, c: C.soft});
  };
  const stop = {
    k: '멈추기', nick: '전자를 멈추는 전압', s: {V: 0, n: 50, E: 5, W: 2}, b: {V: 0, n: 50, E: 5, W: 2}, act: 'V', cols: '1.05fr 1fr 1.25fr',
    n: {
      V: {i: 1, at: [0, 0], n: '거꾸로 건 전압', u: 'V', d: 1, min: 0, max: 5, step: .1, c: HILL, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '빛의 밝기', u: '%', min: 10, max: 100, step: 10, c: GOLD, t: GOLDT},
      H: {at: [1, 0], n: '전자가 올라야 할 오르막', u: 'eV', d: 1, c: HILL, f: s => s.V, tag: () => '', e: s => `1 eV × ${tint(HILL, num(s.V, 1))}`},
      N: {at: [1, 1], n: '1초에 나오는 전자', u: '개', c: GOLD, t: GOLDT, f: s => s.n / 10, e: () => '밝기에 비례해요'},
      I: {
        at: [2, .5], n: '1초에 건너간 전자(전류)', u: '개', d: 1, c: C.plum, f: got, tag: s => (got(s) ? `${num(got(s) / (s.n / 10) * 100)} %` : '0 %'), hi: () => 10.6,
        e: s => (s.V < top(s) ? `${num(s.V, 1)} eV보다 많이 가진 전자만` : '가장 빠른 전자도 못 넘어요'),
        /* 처음 밝기의 곡선을 회색으로 같이 */
        under(g, x, y, w, h, m) { if (m.act === 'V' && m.s.n !== m.b.n) pen.line(g, Array.from({length: 61}, (_, i) => [x(i / 12), y(got({...m.s, V: i / 12, n: m.b.n}))]), '#b7c1c9', 2.4); },
      },
    },
    l: [['V', 'H', '1 V마다 1 eV'], ['H', 'I', '모자라면 되돌아가요'], ['n', 'N', '밝을수록 많이'], ['N', 'I']],
    claim({s}) {
      const t = top(s);
      if (s.V < t) return `${num(s.V, 1)} eV 오르막을<br>${num(got(s) / (s.n / 10) * 100)} %가 넘어가요`;
      return s.V < t + .05 ? '가장 빠른 전자가<br>꼭대기에서 멈춰요' : '오르막이 너무 높아서<br>모두 되돌아가요';
    },
    enter(m) { Object.assign(m.mem, {el: [], ph: [], ac: .7, hit: 9}); },
    steps: [
      {
        k: '해 보기', h: '전자가 하나도 못 건너가게<br>막아 보세요', p: '빛을 받은 금속에서 전자가 튀어나와 오른쪽 판으로 건너가요. 오른쪽 판을 끌어 올려서 오르막을 만들어 보세요.',
        s: {V: 0, n: 50, E: 5, W: 2}, show: [], ui: {k: 1, hint: 1}, need: m => m.s.V >= 3 - 1e-9,
        a: {h: '오르막이 3 eV가 되자<br>하나도 못 건너가요', p: '가장 빠른 전자도 꼭대기를 못 넘었어요. 가장 빠른 전자가 3 eV를 갖고 튀어나온 거예요.', show: ['H', 'I'], ui: {k: 1, max: 1}},
        go: '전압은 왜 오르막일까요?',
      },
      {
        k: '오르막', h: '거꾸로 1 V를 걸면<br>1 eV짜리 오르막이 돼요', p: '오른쪽 판을 (−)로 만들면 전자를 밀어내요. 전자는 1 V마다 1 eV씩 잃고, 1 eV보다 적게 가진 전자는 도중에 되돌아가요.',
        s: {V: 1, n: 50, E: 5, W: 2}, lit: ['V', 'H', 'I'], ui: {},
      },
      {
        k: '정지 전압', h: '가장 빠른 전자가 멈추면<br>그 전압이 정지 전압이에요', p: `오르막의 높이가 가장 빠른 전자의 에너지와 꼭 같아진 거예요. 전압계만 읽으면 전자의 에너지를 알 수 있어요. <b>eV${SUB('s')} = E${SUB('k')}</b>`,
        s: {V: 3, n: 50, E: 5, W: 2}, lit: ['V', 'H', 'I'], ui: {max: 1},
      },
      {
        k: '밝기', h: '빛을 2배로 밝게 해도<br>정지 전압은 3 V예요', p: '전자가 2배로 나와서 전류는 커져요. 하지만 가장 빠른 전자의 에너지는 그대로라, 그래프의 두 선이 같은 3 V에서 0이 돼요.',
        s: {V: 1.5, n: 100, E: 5, W: 2}, act: 'V', lit: ['V', 'H', 'n', 'N', 'I'], ui: {max: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => stop.claim(m), p: '오른쪽 판을 위아래로 끌어도 되고, 아래 막대로 바꿔도 돼요. 주황색이 가장 빠른 전자예요.', s: {V: 2, n: 50, E: 5, W: 2}, ui: {k: 1, max: 1}},
      {
        k: '문제', tasks: [
          {
            h: '가장 빠른 전자는<br>몇 eV를 갖고 나올까요?', p: '이번에는 다른 빛이에요. 전류가 막 0이 되는 전압을 찾아서 재어 보세요.',
            s: {V: 0, n: 100, E: 3.8, W: 2}, b: {V: 0, n: 100, E: 3.8}, fix: ['n'], ui: {k: 1}, btn: '여기예요', ok: ({s}) => abs(s.V - 1.8) < .06, after: {max: 1},
            yes: '맞았어요. 1.8 eV예요', yp: '정지 전압이 1.8 V니까 가장 빠른 전자가 1.8 eV를 갖고 나왔어요.',
            no: ({s}) => (s.V < 1.8 ? '아직 건너가는 전자가 있어요. 오르막을 조금 더 높여 보세요.' : '하나도 못 건너가지만 필요한 것보다 높아요. 막 0이 되는 곳까지 내려 보세요.'),
          },
          {
            h: '광자 하나의 에너지가<br>더 큰 빛은 어느 쪽일까요?', p: '같은 금속에 빛 A와 빛 B를 따로 비추고 전압을 바꾸며 전류를 쟀어요.',
            s: {V: 0, n: 50, E: 5, W: 2}, show: [], lit: [], fix: 1, ui: {quiz: 1}, ask: ['빛 A', '빛 B', '알 수 없다'], ok: 1,
            yes: '맞았어요. 빛 B예요', yp: 'B를 멈추는 데 3 V가 드니, B가 내보낸 전자의 에너지가 더 커요. A의 전류가 큰 것은 A가 더 밝아서 전자가 많이 나왔기 때문이에요.',
            why: ['전류의 크기는 전자의 수예요. 전자 하나의 에너지는 그래프의 어디에서 읽었나요?', '', '두 선이 가로축과 만나는 곳을 견주어 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = hill(m); return m.ui.k ? [{id: 'V', x: G.xp + (m.small ? 6 : 10), y: G.Y(m.s.V) - (m.small ? 24 : 36), w: 40, h: m.small ? 40 : 56}] : []; },
    grab(m) { m.ui.hint = 0; },
    pull(m, id, x, y) { const G = hill(m); m.set({V: clamp(round((G.y0 - y - (m.small ? 24 : 36)) / G.kE * 10) / 10, 0, 5)}, 'V'); },
    tick(m, e) {
      const q = m.mem, G = q.G, s = m.s, K = top(s);
      if (!G || !e || m.ui.quiz) return;
      q.T = (q.T || 0) + e;
      q.hit = (q.hit ?? 9) + e;
      q.ac = (q.ac || 0) + s.n / 10 * e;
      const S = SPEED * G.L / 640, a = S * S * s.V / (2 * G.L);
      while (q.ac >= 1) { q.ac--; q.no = (q.no || 0) + 1; q.ph.push({t: 0, y: random(), E: q.no % 5 ? M.sampleEf(random, s.E, s.W) : K, best: !(q.no % 5)}); }
      q.ph = q.ph.filter(p => { p.t += e / .5; if (p.t < 1) return true; if (p.E > .02) q.el.push({x: 0, v: S * sqrt(p.E), E: p.E, best: p.best}); return false; });
      q.el = q.el.filter(p => {
        p.v -= a * e;
        p.x += p.v * e;
        if (p.x >= G.L - 6 && p.E > s.V + .015) { q.hit = 0; return false; }
        p.x = min(p.x, G.L - 6);
        return p.x > 0;
      });
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, q = m.mem, G = q.G = hill(m), {y0, xk, xp, L, kE, Y} = G, fs = m.fs, r = small ? 5.5 : 9, T = q.T || 0, K = top(s);
      pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee');
      if (ui.quiz) {
        const x = A.x0 + (small ? 12 : 20), y = A.y0 + (small ? 2 : 14);
        return curves(g, x, y, w - x - (small ? 12 : 40), h - y - (small ? 12 : 26), [['A', 4, 1, C.orangeT], ['B', 5, .52, C.blue]], small);
      }
      q.el = q.el || [];
      q.ph = q.ph || [];
      const at = x => y0 - s.V * kE * x / L, kt = small ? 62 : 98, pt = small ? 48 : 72, pw = small ? 12 : 18;
      /* 오르막 */
      const k = g.createLinearGradient(0, Y(5), 0, y0 + 14);
      k.addColorStop(0, '#e9c79a');
      k.addColorStop(1, '#f1dcbd');
      pen.area(g, [[xk, y0], [xp + pw, Y(s.V)], [xp + pw, y0 + 14], [xk, y0 + 14]], k);
      pen.line(g, [[xk, y0], [xp, Y(s.V)]], '#b47b3c', small ? 2.4 : 3.4);
      if (s.V * kE > (small ? 34 : 46)) {
        const x = xp - (small ? 8 : 16);
        pen.span(g, x, y0 + 12, x, Y(s.V) + (small ? 6 : 12), HILL, small ? 2 : 3, small ? 4 : 6);
        pen.text(g, `${num(s.V, 1)} eV`, x - (small ? 6 : 12), mix(y0, Y(s.V), .32), fs, {al: 'right', c: HILL, w: 600, halo: 4, hc: 'rgba(244,224,195,.95)'});
      }
      /* 전선과 전지 */
      const yw = h - (small ? 14 : 22), xm = mix(xk, xp, .5), wire = '#7a8791';
      pen.line(g, [[xk - (small ? 14 : 24), y0 + 10], [xk - (small ? 14 : 24), yw], [xm - 9, yw]], wire, small ? 2 : 3);
      pen.line(g, [[xm + 9, yw], [xp + pw / 2, yw], [xp + pw / 2, y0 + 10]], wire, small ? 2 : 3);
      pen.line(g, [[xm - 9, yw - 13], [xm - 9, yw + 13]], C.red, 3);
      pen.line(g, [[xm + 9, yw - 7], [xm + 9, yw + 7]], C.blue, 5.5);
      pen.text(g, `${small ? '' : '거꾸로 건 '}전압 ${num(s.V, 1)} V`, xm + 24, yw - (small ? 9 : 13), small ? 13 : 15, {al: 'left', c: HILL});
      /* 가장 빠른 전자가 오를 수 있는 높이 */
      if (ui.max) {
        pen.line(g, [[xk, Y(K)], [xp - 4, Y(K)]], FAST, small ? 1.8 : 2.4, [8, 6]);
        pen.chip(g, `가장 빠른 전자 ${num(K, 1)} eV`, mix(xk, xp, .64), Y(K) - (small ? 14 : 20), fs, {c: C.orangeT, W: w});
      }
      /* 빛과 금속 */
      const lx = mix(xk, xp, small ? .5 : .36), ly = A.y0 + (small ? 18 : 40), fx = xk, fy = y0 - kt * .55, dir = atan2(fy - ly, fx - lx);
      pen.area(g, [[lx - 10, ly - 8], [lx + 8, ly + 10], [fx, y0 - kt * .18], [fx, y0 - kt * .92]], light.css(light.rgb(s.E), .08 + .0024 * s.n));
      pen.box(g, xk - (small ? 30 : 52), y0 - kt, small ? 30 : 52, kt + 14, [small ? 6 : 9, 3, 3, small ? 6 : 9], '#98a6b1');
      pen.box(g, xk - (small ? 5 : 8), y0 - kt, small ? 5 : 8, kt + 14, 3, '#c9d3da');
      pen.text(g, '금속', xk - (small ? 15 : 28), y0 - kt * .5, small ? 13 : 15, {halo: 0, c: '#2d3a45'});
      for (const p of q.ph) light.packet(g, mix(lx, fx, p.t), mix(ly, fy + (p.y - .5) * kt * .5, p.t), dir, s.E, T, small);
      light.lamp(g, lx, ly, dir, lampC(s.E), small ? .56 : .94);
      if (!small) pen.chip(g, `광자 하나 ${num(s.E, 1)} eV`, lx + 48, ly - 24, 15, {al: 'left', c: light.dark(s.E), W: w});
      /* 전자 */
      for (const p of q.el) {
        const x = xk + p.x, y = at(p.x) - r, c = p.best && ui.max ? FAST : C.blue, len = p.v * (small ? .1 : .12), al = clamp(p.x / 14, 0, 1);
        pen.line(g, [[x, y], [x - len, y + s.V * kE / L * len]], p.best && ui.max ? 'rgba(217,100,12,.3)' : 'rgba(35,96,196,.26)', r * 1.3);
        pen.ball(g, x, y, r, c, al);
      }
      /* 건너간 전자를 모으는 판 */
      const yp = Y(s.V), lit = clamp(1 - q.hit / .35, 0, 1);
      if (lit) pen.dot(g, xp + pw / 2, yp - pt * .45, (small ? 26 : 44) * (1.2 - lit * .3), `rgba(160,58,148,${.22 * lit})`);
      pen.box(g, xp, yp - pt, pw, pt + 4, 4, '#8794a0');
      pen.box(g, xp, yp - pt, small ? 4 : 6, pt + 4, 3, lit > .3 ? '#d9a3d2' : '#c9d3da');
      pen.text(g, '(−)', xp + pw + (small ? 11 : 20), yp - pt * .86, small ? 13 : 16, {c: C.blue, w: 600});
      pen.text(g, '(+)', xk - (small ? 42 : 70), y0 - kt * .5, small ? 13 : 16, {c: C.red, w: 600});
      if (ui.k) pen.knob(g, xp + pw / 2, yp - pt * .5, HILL, 'y', m.hot || m.hold, small ? 11 : 14);
      if (ui.hint) pen.chip(g, '위로 끌기', xp + pw / 2, yp - pt - (small ? 14 : 22), fs, {c: HILL, W: w});
    },
  };

  /* ── 2. 진동수: 가로가 진동수, 세로가 에너지. 금속의 두께가 일함수 ── */
  const U = M.photonEV(1e14), hf = s => U * s.f, left = s => max(0, hf(s) - s.W), FMAX = 15;
  const plot = m => {
    const {w, h, A, small} = m, ye = h - (small ? 34 : 50), x0 = A.x0 + (small ? 16 : 26), x1 = w - (small ? 16 : 44), kf = (x1 - x0) / FMAX, kE = min((ye - A.y0 - (small ? 18 : 34)) / 6.25, 58);
    return {ye, x0, x1, kE, X: f => x0 + f * kf, Y: E => ye - E * kE};
  };
  const freq = {
    k: '진동수', nick: '빛의 진동수', s: {f: 6.1, W: 2}, b: {f: 6.1, W: 2}, act: 'f', cols: '1.05fr 1fr 1.15fr 1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '빛의 진동수', u: '×10¹⁴ Hz', d: 1, min: 3, max: 15, step: .1, x0: 0, c: C.blue, col: s => light.dark(hf(s)), track: `linear-gradient(90deg,${Array.from({length: 17}, (_, i) => light.css(light.rgb(U * (3 + 12 * i / 16)))).join()})`},
      W: {i: 1, at: [0, 1], n: '금속의 일함수 W', u: 'eV', d: 1, min: 1.5, max: 4.5, step: .1, x0: 0, c: '#5a6874'},
      E: {at: [1, 0], n: '광자 하나의 에너지', u: 'eV', d: 1, c: C.blue, col: s => light.dark(hf(s)), f: hf, e: s => `h × ${tint(light.dark(hf(s)), num(s.f, 1))}×10<sup>14</sup> Hz`},
      K: {
        at: [2, .5], n: '가장 빠른 전자의 에너지', u: 'eV', d: 1, c: C.blue, f: left, hi: m => max(5, 6.2 - m.W) * 1.05,
        e: s => (left(s) > 0 ? `${tint(light.dark(hf(s)), num(hf(s), 1) + ' eV')} − ${tint('#5a6874', num(s.W, 1) + ' eV')}` : '모자라서 못 나와요'),
        under(g, x, y, w, h, m) { if (m.act === 'f' && abs(m.s.W - m.b.W) > .01) pen.line(g, Array.from({length: 61}, (_, i) => [x(i / 4), y(left({f: i / 4, W: m.b.W}))]), '#b7c1c9', 2.4); },
      },
      V: {at: [3, .5], n: '정지 전압', u: 'V', d: 1, c: HILL, f: left, plain: 1, e: () => '1 eV에 1 V'},
    },
    l: [['f', 'E', 'h를 곱해요'], ['E', 'K'], ['W', 'K', '떼어 내는 데 써요'], ['K', 'V']],
    claim({s}) {
      const E = num(hf(s), 1), W = num(s.W, 1);
      return left(s) > 0 ? `${E} eV에서 ${W} eV를 쓰고<br>${num(left(s), 1)} eV가 남아요` : `한 알이 ${E} eV라<br>${W} eV에 모자라요`;
    },
    enter(m) { m.mem.c = 0; },
    steps: [
      {
        k: '예상', h: '진동수를 2배로 하면<br>전자의 에너지도 2배일까요?', p: '진동수가 6.1×10¹⁴ Hz인 빛을 비추니, 가장 빠른 전자가 0.5 eV를 갖고 나왔어요.',
        s: {f: 6.1, W: 2}, show: ['K'], ui: {}, ask: ['꼭 2배다', '2배보다 작다', '2배보다 크다'], ok: 2,
        a: {
          h: '2배보다 훨씬 커요.<br>0.5 eV가 3.0 eV가 됐어요', show: ['K'], ui: {rest: 1}, s: {f: 12.2},
          p: ['광자의 에너지는 꼭 2배가 맞아요. 그런데 전자가 갖고 나오는 에너지는 6배쯤이에요.', '오히려 6배쯤으로 늘었어요. 광자의 에너지가 2배가 되는 동안 무엇이 그대로였을까요?', '맞아요, 6배쯤이에요. 광자의 에너지가 2배가 되는 동안 무엇이 그대로였을까요?'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '광자', h: '진동수에 h를 곱하면<br>광자 하나의 에너지예요', p: '진동수가 2배면 광자의 에너지도 꼭 2배예요. 비스듬한 선은 언제나 0에서 출발하고, 그 기울기가 h예요.',
        s: {f: 12.2, W: 2}, show: ['E'], lit: ['f', 'E'], ui: {line: 1},
      },
      {
        k: '일함수', h: '금속에서 나올 때<br>늘 같은 값을 써요', p: '떼어 내는 데 드는 이 값을 일함수 W라고 해요. 5 eV에서 2 eV를 빼면 3 eV, 2.5 eV에서 2 eV를 빼면 0.5 eV예요. 빼고 남은 것이라 2배가 아니었어요.',
        s: {f: 12.2, W: 2}, show: ['E', 'K'], lit: ['E', 'W', 'K'], ui: {line: 1, rest: 1, wall: 1},
      },
      {
        k: '문턱', h: '남는 것이 0이 되는 곳이<br>문턱 진동수예요', p: '광자의 에너지가 일함수와 꼭 같은 진동수예요. 이보다 낮은 빛은 아무리 밝아도 전자를 못 떼어 내요. <b>W = hf₀</b>',
        s: {f: 4.9, W: 2}, show: ['E', 'K'], lit: ['f', 'E', 'W', 'K'], ui: {line: 1, f0: 1, wall: 1},
      },
      {
        k: '다른 금속', h: '금속을 바꿔도<br>기울기는 그대로 h예요', p: '일함수만 2 eV에서 4 eV로 커졌어요. 진동수가 늘 때 에너지가 느는 정도는 어느 금속이나 같아서, 그래프의 두 선이 나란해요.',
        s: {f: 12.2, W: 4}, b: {f: 12.2, W: 2}, act: 'f', lit: ['f', 'E', 'W', 'K', 'V'], ui: {line: 1, f0: 1, rest: 1, wall: 1, old: 2},
      },
      {k: '바꿔 보기', free: 1, h: m => freq.claim(m), p: `막대를 좌우로 끌면 진동수가, 금속의 윗면을 끌면 일함수가 바뀌어요. <b>hf = W + E${SUB('k')}</b>`, s: {f: 9, W: 2}, ui: {k: 1, line: 1, f0: 1, rest: 1, wall: 1}},
      {
        k: '문제', tasks: [
          {
            h: '정지 전압이 2 V가 되게<br>진동수를 맞춰 보세요', p: '일함수가 2.3 eV인 나트륨이에요. 진동수가 1×10¹⁴ Hz 늘 때마다 광자의 에너지는 0.41 eV씩 늘어요.',
            s: {f: 6.1, W: 2.3}, show: ['E'], fix: ['W'], ui: {k: 1, line: 1, wall: 1}, btn: '확인', ok: ({s}) => abs(left(s) - 2) < .065, after: {rest: 1, f0: 1},
            yes: '맞았어요.<br>광자 하나가 4.3 eV면 돼요', yp: '떼어 내는 데 2.3 eV를 쓰고 2 eV가 남아요. 2 eV를 가진 전자는 2 V로 멈춰요.',
            no: ({s}) => (hf(s) < s.W ? '아직 전자가 나오지도 않아요. 진동수를 높여 보세요.' : `지금 광자 하나는 ${num(hf(s), 1)} eV예요. 2.3 eV를 쓰고 나면 얼마가 남나요?`),
          },
          {
            h: '3f₀인 빛을 비추면 금속 A의 전자는<br>금속 B의 몇 배를 갖고 나올까요?', p: '문턱 진동수가 A는 f₀, B는 2f₀예요. 가장 빠른 전자끼리 견주어요.',
            s: {f: 5.8, W: 1.6}, show: [], lit: [], fix: 1, ui: {f0: 1, line: 1}, ask: ['1.5배', '2배', '3배', '같다'], ok: 1, then: m => { Object.assign(m.ui, {rest: 1, old: 3.2}); m.to({f: 11.64}); },
            yes: '맞았어요. 2배예요', yp: 'A는 3 − 1 = 2, B는 3 − 2 = 1만큼 남아요. 비스듬한 선에서 각자의 문턱까지를 뺀 거예요.',
            why: ['3과 2를 견주었나요? 광자의 에너지에서 각자의 일함수를 먼저 빼 보세요.', '', 'A의 일함수가 B의 절반인 것은 맞지만, 남는 에너지를 물었어요.', '비추는 빛은 같지만 떼어 내는 데 쓰는 값이 달라요.'],
          },
          {
            h: '진동수를 2배로 하면 전자가<br>갖고 나오는 에너지는?', p: '일함수가 2 eV인 금속에 5 eV 광자를 비추니, 가장 빠른 전자가 3 eV를 갖고 나왔어요.',
            s: {f: 12.1, W: 2}, show: [], lit: [], fix: 1, ui: {line: 1, wall: 1, rest: 1}, ask: ['3 eV', '6 eV', '8 eV', '10 eV'], ok: 2,
            yes: '맞았어요. 8 eV예요', yp: '진동수가 2배면 광자 하나는 10 eV예요. 떼어 내는 2 eV는 그대로니까 10 − 2 = 8 eV, 2배보다 커요.',
            why: ['진동수가 바뀌면 광자 하나의 에너지도 바뀌어요.', '2배가 되는 것은 광자의 에너지예요. 떼어 내는 2 eV는 그대로예요.', '', '떼어 내는 데 쓰는 2 eV를 빼 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = plot(m), k = [{id: 'f', x: G.X(m.s.f), y: G.Y(hf(m.s))}];
      if (!m.task) k.push({id: 'W', x: G.X(1.3), y: G.Y(m.s.W)});
      return k;
    },
    pull(m, id, x, y) {
      const G = plot(m), r = v => round(v * 10) / 10;
      if (id === 'f') m.set({f: r(clamp((x - G.x0) / (G.x1 - G.x0) * FMAX, 3, 15))}, 'f');
      else m.set({W: r(clamp((G.ye - y) / G.kE, 1.5, 4.5))}, 'W');
    },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; m.mem.c = ((m.mem.c || 0) + e) % 2.1; },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, {ye, x0, x1, kE, X, Y} = plot(m), fs = m.fs, E = hf(s), K = E - s.W, x = X(s.f), T = m.mem.T || 0, c = m.mem.c || 0, r = small ? 5.5 : 9, bw = small ? 16 : 28, px = small ? 13 : 15;
      pen.fade(g, 0, 0, w, Y(s.W), '#fbf0cd', '#fffbee');
      /* 금속: 윗면의 높이가 일함수 */
      pen.fade(g, 0, Y(s.W), w, h - Y(s.W), '#c6d0d8', '#adbac4', '#93a2af');
      g.fillStyle = '#eef2f5';
      g.fillRect(0, Y(s.W), w, small ? 2 : 3);
      /* 진동수 눈금 */
      const tr = g.createLinearGradient(x0, 0, x1, 0), th = small ? 7 : 10, ty = ye + (small ? 9 : 14);
      for (let i = 0; i <= 30; i++) tr.addColorStop(i / 30, U * FMAX * i / 30 < 1.55 ? '#6d5a58' : light.css(light.rgb(U * FMAX * i / 30)));
      pen.box(g, x0, ty, x1 - x0, th, 4, tr);
      for (const f of [5, 10, 15]) pen.text(g, `${f}`, X(f), ty + th + (small ? 8 : 11), small ? 12.5 : 14, {halo: 0, c: '#1f2b35', al: f === 15 ? 'right' : 'center'});
      pen.text(g, small ? '×10¹⁴ Hz' : '진동수(×10¹⁴ Hz)', X(small ? 7.5 : 12.5), ty + th + (small ? 8 : 11), small ? 12.5 : 14, {halo: 0, c: '#1f2b35'});
      /* 견줄 금속의 윗면 */
      if (ui.old) {
        pen.line(g, [[x0, Y(ui.old)], [x1, Y(ui.old)]], ui.old > s.W ? '#7a8791' : 'rgba(255,255,255,.9)', small ? 2 : 3, [9, 7]);
        if (m.task) pen.text(g, '금속 B의 윗면', x0 + 4, Y(ui.old) - (small ? 10 : 14), px, {al: 'left', c: C.soft, hc: '#fffaea', halo: 4});
        else pen.text(g, `${small ? '처음 윗면' : '처음 금속의 윗면'} ${trim(ui.old)} eV`, s.f < 10 ? x1 : X(5.3), Y(ui.old) + (small ? 11 : 15), px, {al: s.f < 10 ? 'right' : 'left', c: ui.old > s.W ? C.soft : '#22303a', hc: ui.old > s.W ? '#fffaea' : 'rgba(205,214,221,.9)', halo: 4});
      }
      /* 광자의 에너지를 잇는 선: 0 에서 출발, 기울기 h */
      if (ui.line) {
        const f0 = s.W / U;
        pen.line(g, [[X(0), Y(0)], [X(min(f0, FMAX)), Y(min(s.W, U * FMAX))]], 'rgba(35,48,59,.5)', small ? 2 : 3);
        if (f0 < FMAX) pen.line(g, [[X(f0), Y(s.W)], [X(FMAX), Y(U * FMAX)]], C.blue, small ? 2.6 : 4);
      }
      if (ui.f0) {
        const f0 = s.W / U, a = X(f0), y = Y(s.W);
        pen.line(g, [[a, y], [a, ty]], '#fff', 2, [4, 4]);
        pen.dot(g, a, y, small ? 6 : 8.5, '#fff');
        pen.dot(g, a, y, small ? 3.6 : 5.2, C.ink);
        /* 막대가 가까우면 왼쪽 위에, 아니면 금속 안쪽에 적는다 */
        if (!m.task && !(small && ui.old)) { const n = abs(s.f - f0) < (small ? 2.4 : 1.8); pen.chip(g, `문턱 ${num(f0, 1)}`, a + (n ? -1 : 1) * (small ? 6 : 10), y + (n ? -1 : 1) * (small ? 17 : 26), px, {al: n ? 'right' : 'left', W: w}); }
        else if (ui.old) { pen.chip(g, 'f₀', a, y - (small ? 17 : 26), px, {W: w}); const b = X(ui.old / U); pen.dot(g, b, Y(ui.old), small ? 6 : 8.5, '#fff'); pen.dot(g, b, Y(ui.old), small ? 3.6 : 5.2, C.soft); pen.chip(g, '2f₀', b, Y(ui.old) - (small ? 17 : 26), px, {W: w, c: C.soft}); }
        else pen.chip(g, 'f₀', a, y - (small ? 17 : 26), px, {W: w});
      }
      /* 금속 속 전자들 */
      for (let q = x0 + 4, i = 0; q < x1; q += small ? 26 : 44, i++) if (abs(q - x) > bw) pen.ball(g, q + sin(T * 5 + i * 1.9), ye - r + cos(T * 4.3 + i * 2.7), r * .86, C.blue, .45);
      /* 지금 빛: 광자의 에너지만큼 높은 막대 */
      const over = K > .02;
      pen.box(g, x - bw / 2 - 3, Y(E) - 3, bw + 6, E * kE + 6, 5, '#fff');
      pen.box(g, x - bw / 2, Y(E), bw, E * kE, 3, light.css(light.rgb(E)));
      if (ui.rest && over) { pen.box(g, x - bw / 2, Y(E), bw, K * kE, 3, C.blue); pen.line(g, [[x - bw / 2 - 3, Y(s.W)], [x + bw / 2 + 3, Y(s.W)]], '#fff', 2.5); }
      /* 광자가 와서 전자를 띄운다 */
      if (c < .6) { const z = c / .6; light.packet(g, x, mix(A.y0 * .7, ye - r, z), PI / 2, E, T, small); pen.ball(g, x, ye - r, r, C.blue); }
      else {
        const z = c - .6, up = 1 - (1 - min(1, z / .28)) ** 2, H = E * kE;
        if (z < .28 || !over) pen.ball(g, x, ye - r - (H - r) * (z < .28 ? up : max(0, 1 - ((z - .28) / .45) ** 2)), r, C.blue);
        else {
          const v = (small ? .5 : 1) * (40 + 250 * sqrt(K)), t = z - .28, X1 = x + v * t * .8 * (s.f > 11 ? -1 : 1), Y1 = Y(E) - v * t * .52, a = clamp(min((Y1 - A.y0 * .5) / 30, 1.6 - t), 0, 1);
          if (a) { pen.line(g, [[X1, Y1], [X1 - v * .1 * (s.f > 11 ? -1 : 1), Y1 + v * .065]], `rgba(35,96,196,${.32 * a})`, r * 1.2); pen.ball(g, X1, Y1, r, C.blue, a); }
        }
      }
      /* 높이를 읽는 자 */
      const L = x + (small ? 112 : 160) > w ? -1 : 1, al = L > 0 ? 'left' : 'right';
      if (ui.rest && over) {
        const a = x + L * (bw / 2 + (small ? 9 : 16));
        if (K * kE > 12) pen.span(g, a, Y(E) + 1, a, Y(s.W) - 2, C.blue, small ? 2 : 3, small ? 4 : 6);
        pen.chip(g, `${m.task && ui.old ? 'A ' : ''}${num(K, 1)} eV 남음`, a + L * (small ? 6 : 12), mix(Y(E), Y(s.W), m.task && ui.old ? .8 : .5), fs, {al, c: C.blue, W: w});
        if (ui.old) {
          const b = x - L * (bw / 2 + (small ? 9 : 16)), v = E - ui.old;
          if (v > .1) { pen.span(g, b, Y(E) + 1, b, Y(ui.old) - 2, '#7a8791', small ? 2 : 3, small ? 4 : 6); pen.chip(g, m.task ? `B ${num(v, 1)} eV` : `처음 ${num(v, 1)} eV`, b - L * (small ? 6 : 12), Y(E) + v * kE * (m.task ? .4 : .72), px, {al: L > 0 ? 'right' : 'left', c: C.soft, W: w}); }
        }
      }
      if (ui.wall) {
        const a = X(1.3), y = Y(s.W) + (small ? 13 : 20), k = ui.k && !m.task ? (small ? 6 : 8) : 0;
        pen.span(g, a, Y(s.W) + 2, a, ye - 1, '#fff', small ? 6 : 8, small ? 5 : 8);
        pen.span(g, a, Y(s.W) + 2, a, ye - 1, '#2f3d49', small ? 2.4 : 3.2, small ? 4 : 7);
        pen.text(g, `W ${num(s.W, 1)} eV`, a + (small ? 8 : 14) + k, y, small ? 13 : 16, {al: 'left', w: 600, halo: 4, hc: 'rgba(215,223,229,.9)'});
      }
      if (!ui.rest || !over) pen.chip(g, `한 알 ${num(E, 1)} eV`, x + (s.f < 5.6 && ui.f0 ? (small ? 12 : 22) : 0), Y(E) - (small ? 16 : 24) - (ui.k ? 8 : 0), fs, {al: s.f < 5.6 && ui.f0 ? 'left' : 'center', c: light.dark(E), W: w});
      if (ui.k) {
        pen.knob(g, x, Y(E), light.dark(E), 'x', m.hot === 'f' || m.hold === 'f', small ? 11 : 13);
        if (!m.task) pen.knob(g, X(1.3), Y(s.W), '#5a6874', 'y', m.hot === 'W' || m.hold === 'W', small ? 11 : 13);
      }
    },
  };

  Flow.add('III2-03', {parts: [stop, freq]});
})();
