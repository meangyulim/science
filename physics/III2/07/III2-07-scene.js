/* III2-07 물질파와 운동 에너지: 똑같이 민 두 입자의 물결, 그리고 축이 바뀌는 그래프 읽기. 계산은 III2-07-model.js
   질량 m, 운동 에너지 E 인 입자의 속력 · 운동량 · 파장을 1로 하는 상대 단위: p = √(mE), v = √(E/m), λ = 1/p */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, rt, clamp, mix, still} = Flow, M = window.III2_07;
  const {min, max, abs, round, ceil, sqrt, cbrt, PI, cos, exp} = Math;
  const SPEED = C.blue, MASS = '#46596a', MOM = C.orange, MOMT = C.orangeT, GOLD = '#b98a00', GOLDT = '#7d5600', WAVE = C.plum, OTHER = '#7c8893';
  const n2 = v => trim(v, 2), ofm = v => (v === 1 ? 'm' : `${n2(v)}m`), ofE = v => (v === 1 ? 'E' : `${n2(v)}E`);

  const sky = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbeec4', '#fffaeb');
  /* 물결 한 줄기. at 은 마루의 자리, env 는 자리마다의 세기 */
  const wave = (g, x0, x1, y, a, L, at, c, W, env) => {
    if (x1 - x0 < 2) return;
    const d = clamp(L / 14, .8, 4), n = ceil((x1 - x0) / d), p = [];
    for (let i = 0; i <= n; i++) { const x = min(x1, x0 + i * d); p.push([x, y - a * env(x) * cos(2 * PI * (x - at) / L)]); }
    pen.line(g, p, c, min(W, max(1.3, L * .2)));
  };
  const body = (g, x, y, r, c) => pen.ball(g, x, y, r, c);

  /* ── 1. 똑같이 밀기: 같은 힘 × 같은 거리 = 같은 운동 에너지 ── */
  const V = s => M.v(s.m, s.E), P = s => M.p(s.m, s.E), L = s => M.lambda(s.m, s.E);
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 8 : 14), xs = x0 + (small ? 14 : 26), La = small ? 86 : clamp((w - x0) * .23, 150, 225), top = A.y0 + (small ? 10 : 20), f = h - (small ? 12 : 26), step = (f - top) / 2;
    return {x0, xs, xg: xs + La, La, x1: w, xe: w - (ui.vel || ui.arrow ? (small ? 74 : 150) : small ? 22 : 54), ys: [0, 1].map(i => top + step * (i + .56)), step, l0: small ? 58 : 118, amp: min(small ? 24 : 44, step * .27), v0: small ? 110 : 250};
  };
  /* 두 입자: 회색은 견줄 입자(b), 색은 지금 입자(s). 문제에서는 따로 정한 둘 */
  const duo = m => m.ui.duo || [m.b, m.s];
  /* 느린 쪽이 너무 오래 걸리지 않게 시간의 빠르기를 맞춘다 */
  const pace = (m, G) => { const v = min(...duo(m).map(V)); return max(1, 2 * G.La / (v * G.v0) / 2.6); };
  const spot = (o, G, t) => { const u = V(o) * G.v0, ta = 2 * G.La / u; return G.xs + (t < ta ? u * u / (4 * G.La) * t * t : G.La + u * (t - ta)); };
  const push = {
    k: '똑같이 밀기', nick: '똑같이 민 두 입자',
    s: {m: 4, E: 1}, b: {m: 1, E: 1}, act: 'm', cols: '1fr .95fr 1.1fr 1.05fr',
    n: {
      m: {i: 1, at: [0, 0], n: '질량', min: 1, max: 9, step: 1, x0: 0, c: MASS, fmt: ofm},
      E: {i: 1, at: [0, 1], n: '운동 에너지', min: 1, max: 9, step: 1, x0: 0, c: GOLD, t: GOLDT, fmt: ofE},
      v: {at: [1, 1], n: '속력', d: 2, c: SPEED, f: V, fmt: n2, hi: () => 3.2, e: s => rt(`${tint(GOLDT, n2(s.E))} ÷ ${tint(MASS, n2(s.m))}`)},
      p: {at: [2, .5], n: '운동량', d: 2, c: MOM, t: MOMT, f: P, fmt: n2, e: s => `${tint(MASS, n2(s.m))} × ${tint(SPEED, n2(V(s)))}`},
      L: {at: [3, .5], n: '파장', d: 2, c: WAVE, f: L, fmt: n2, hi: () => 1.6, e: s => `1 ÷ ${tint(MOMT, n2(P(s)))}`},
    },
    l: [['m', 'v'], ['E', 'v', '셀수록 빨라요'], ['m', 'p', '무거운 만큼'], ['v', 'p'], ['p', 'L', '클수록 짧아요']],
    claim({s, b}) {
      const k = s.m * s.E / (b.m * b.E);
      if (abs(k - 1) < .001) return s.m === b.m ? '질량이나 에너지를<br>바꿔 보세요' : '질량 × 에너지가 같으니<br>파장도 같아요';
      const r = times(1 / sqrt(k));
      return `질량 × 에너지가 ${n2(k)}배라서<br>파장은 ${r}${r === '절반' ? '이에요' : '예요'}`;
    },
    enter(m, st) { const q = m.mem; q.t = still && !(st.ui && st.ui.wait) ? 99 : 0; q.old = null; q.end = 0; },
    steps: [
      {
        k: '예상', h: '운동 에너지가 같으면<br>파장도 같을까요?', p: '질량이 m과 4m인 두 입자를 똑같은 힘으로 똑같은 거리만큼 밀어요. 그러면 둘의 운동 에너지가 같아요.',
        s: {m: 4, E: 1}, show: [], ui: {wait: 1}, ask: ['똑같다', '무거운 쪽이 짧다', '무거운 쪽이 길다'], ok: 1,
        a: {
          h: '무거운 쪽의 파장이<br>절반이에요', show: ['L'], ui: {}, enter: m => { m.mem.t = still ? 99 : 0; },
          p: ['에너지가 같으니 똑같을 것 같지요. 그런데 4배 무거운 쪽의 물결이 2배 촘촘해요.', '맞아요. 4배 무거운 쪽의 물결이 2배 촘촘해요.', '느리니까 길 것 같지요. 그런데 4배 무거운 쪽의 물결이 2배 촘촘해요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '속력', h: '4배 무거우면<br>절반으로 느려요', p: '똑같이 밀어도 무거우면 천천히 빨라져요. 운동 에너지는 ½mv²이라서, 질량이 4배면 속력은 4분의 1이 아니라 절반이에요.',
        s: {m: 4, E: 1}, show: ['v'], lit: ['m', 'E', 'v'], ui: {vel: 1, bare: 1},
      },
      {
        k: '운동량', h: '4배 무겁고 절반 느리니<br>운동량은 2배예요', p: '4m은 질량 m짜리 넷이 함께 가는 것과 같아요. 넷의 화살표를 이으면 하나의 2배가 돼요.',
        s: {m: 4, E: 1}, show: ['v', 'p'], lit: ['m', 'v', 'p'], ui: {sum: 1},
      },
      {
        k: '파장', h: '운동량이 2배라서<br>파장은 절반이에요', p: 'λ = h/p예요. 파장을 정하는 것은 에너지가 아니라 운동량이에요. 그래서 운동 에너지가 같아도 파장은 달라요.',
        s: {m: 4, E: 1}, lit: ['p', 'L'], ui: {arrow: 1},
      },
      {
        k: '맞바꾸기', h: '질량 × 에너지가 같으면<br>파장이 같아요', p: `4m에 E인 입자와 m에 4E인 입자예요. 운동량은 <b>${rt('질량 × 에너지')}</b>에 비례해서, 곱이 같으면 운동량도 같아요. 파장이 같다고 운동 에너지까지 같지는 않아요. 속력도 가벼운 쪽이 4배예요.`,
        s: {m: 1, E: 4}, b: {m: 4, E: 1}, act: 'E', ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => push.claim(m), p: `회색은 질량 m, 에너지 E인 입자예요. 숫자는 이 입자의 속력, 운동량, 파장을 1로 놓고 적었어요. <b>λ&nbsp;=&nbsp;h/${rt('2mE')}</b>`, s: {m: 2, E: 2}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '에너지를 바꿔서<br>두 파장을 똑같게 맞춰 보세요', p: '회색은 질량 m, 에너지 6E인 입자예요. 아래 입자의 질량은 2m이에요. 에너지를 정하고 밀어 보세요.',
            s: {m: 2, E: 1}, b: {m: 1, E: 6}, act: 'E', show: [], fix: ['m'], ui: {wait: 1}, btn: '밀기', throw: m => { m.ui.wait = 0; m.mem.t = still ? 99 : 0; return 4.2; }, ok: m => m.s.E === 3, after: {wait: 0},
            yes: '맞았어요. 3E예요', yp: '질량 × 에너지가 회색은 1 × 6, 아래는 2 × 3으로 같아요. 운동량이 같으니 파장도 같아요.',
            no: ({s}) => (s.E < 3 ? '아래 입자의 운동량이 모자라서 파장이 더 길어요.' : '아래 입자의 운동량이 너무 커서 파장이 더 짧아요.'),
          },
          {
            h: 'A의 파장은<br>B의 몇 배일까요?', p: 'A는 질량 2m에 운동 에너지 E, B는 질량 m에 운동 에너지 8E예요.',
            s: {m: 2, E: 1}, b: {m: 1, E: 8}, show: [], fix: 1, ui: {wait: 1, ab: 'BA'}, after: {wait: 0}, ask: ['8배', '4배', '2배', '절반'], ok: 2,
            yes: '맞았어요. 2배예요', yp: `질량 × 에너지는 A가 2, B가 8이에요. 운동량은 ${rt('2')}와 ${rt('8')}이라 B가 2배고, 파장은 거꾸로 A가 2배예요.`,
            why: ['에너지만 견준 값이에요. 질량도 함께 세어 보세요.', '질량 × 에너지의 비예요. 운동량은 여기에 제곱근을 씌워야 해요.', '', '운동량의 비예요. 파장은 운동량과 거꾸로예요.'],
          },
          {
            h: 'X와 Y의 운동량은 같은데<br>운동 에너지는 X가 3배예요', p: 'X는 Y와 어떻게 다를까요?',
            s: {m: 1, E: 1}, show: [], fix: 1, lit: [], keep: 1, ui: {wait: 1, ab: 'YX', mum: 1, duo: [{m: 3, E: 1}, {m: 1, E: 3}]}, after: {wait: 0, mum: 0}, ask: ['무겁고 느리다', '가볍고 빠르다', '질량은 같고 빠르다'], ok: 1,
            yes: '맞았어요. 가볍고 빨라요', yp: 'v&nbsp;=&nbsp;2E/p라서 운동량이 같으면 속력도 3배예요. m&nbsp;=&nbsp;p²/2E라서 질량은 3분의 1이에요. 운동량이 같으니 파장은 똑같아요.',
            why: ['에너지가 크면 무거울 것 같지요. 운동량이 같은데 더 무거우면 속력은 어떻게 될까요?', '', '질량이 같은데 더 빠르면 운동량도 더 커져요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {s, ui} = m;
      const key = s.m + '/' + s.E;
      if (q.old != null && q.old !== key && !m.tw && !ui.wait) { q.t = 99; q.wake = still ? 0 : 1; }
      q.old = key;
      if (q.wake > 0 && (q.wake -= e) <= 0) { q.t = 0; q.end = 0; }
      if (ui.wait) { q.t = 0; return; }
      if (!m.w || q.wake > 0) return;
      const G = geo(m);
      q.t = min(99, (q.t || 0) + e * (still ? 0 : pace(m, G)));
      /* 둘 다 끝까지 가면 잠시 보여 주고 다시 */
      if (duo(m).every(o => spot(o, G, q.t) > G.xe)) { q.end = (q.end || 0) + e; if (q.end > 3.4 && !m.task && !still) { q.t = 0; q.end = 0; } } else q.end = 0;
    },
    draw(g, w, h, m) {
      const {ui, small, fs} = m, G = geo(m), {xs, xg, xe, x1, ys, l0, amp, step} = G, t = m.mem.t || 0;
      sky(g, w, h);
      const two = duo(m), pMax = max(...two.map(P)), vMax = max(...two.map(V)), fl = small ? 12 : 26;
      two.forEach((o, i) => {
        const y = ys[i], c = i ? WAVE : OTHER, X = min(xe, spot(o, G, t)), r = (ui.mum ? 1.3 : cbrt(o.m)) * (small ? 5.5 : 9.5), Lp = L(o) * l0, H = min(step * .37, small ? 34 : 62), col = i ? '#c8553d' : '#8b98a3';
        /* 미는 구간: 왼쪽 판과 구멍 뚫린 오른쪽 판 */
        const s = g.createLinearGradient(xs, 0, xg, 0);
        s.addColorStop(0, 'rgba(201,154,0,.34)');
        s.addColorStop(1, 'rgba(201,154,0,.08)');
        g.fillStyle = s;
        g.fillRect(xs, y - H, G.La, H * 2);
        pen.line(g, [[xg, y], [x1, y]], 'rgba(120,96,30,.18)', small ? 1.4 : 2);
        const mt = g.createLinearGradient(0, y - H, 0, y + H);
        mt.addColorStop(0, '#8794a0');
        mt.addColorStop(.4, '#d8e0e6');
        mt.addColorStop(1, '#6c7a86');
        const pw = small ? 5 : 9;
        pen.box(g, xs - r - pw - 2, y - H, pw, H * 2, 2, mt);
        for (let k = -2; k <= 2; k++) if (k) pen.box(g, xg - pw / 2, y + k * H / 2 - (k > 0 ? 0 : H / 2 - 3) + (k > 0 ? 3 : 0) - (abs(k) === 2 ? Math.sign(k) * H / 2 : 0), pw, H / 2 - 6, 2, mt);
        /* 이름 */
        const nm = ui.ab ? ui.ab[i] : '', who = ui.mum ? nm : `${nm ? nm + ': ' : ''}${small ? '' : '질량 '}${ofm(o.m)}, ${small ? '' : '에너지 '}${ofE(o.E)}`;
        pen.text(g, who, xs - r, y - H - (small ? 9 : 14), small ? 13 : 16, {al: 'left', c: i ? C.ink : C.soft, w: 600, hc: '#fff5d6'});
        if (ui.sum) {
          /* 질량 m 짜리마다 화살표 하나. 끝에 이어 붙인다 */
          const U = min((x1 - xg - (small ? 30 : 70)) / pMax, small ? 84 : 210), v = V(o) * U, x = xg + (small ? 16 : 34);
          for (let k = 0; k < o.m; k++) {
            pen.arrow(g, x + k * v, y, x + (k + 1) * v - 2, y, i ? MOM : OTHER, small ? 5 : 9);
            pen.ball(g, x + k * v, y, small ? 5.5 : 9.5, col);
          }
          pen.span(g, x, y + (small ? 16 : 30), x + P(o) * U, y + (small ? 16 : 30), i ? MOMT : OTHER, small ? 2 : 3, small ? 4 : 6);
          pen.text(g, `운동량 ${n2(P(o))}`, x + P(o) * U / 2, y + (small ? 28 : 50), small ? 13 : 16, {c: i ? MOMT : C.soft, w: 600, hc: '#fff8e2'});
          pen.text(g, `${o.m === 1 ? '하나가' : `${o.m}개가`} 속력 ${n2(V(o))}로`, x, y - (small ? 17 : 30), small ? 13 : 15.5, {al: 'left', c: i ? C.ink : C.soft, hc: '#fff8e2'});
          return;
        }
        if (ui.wait) {
          body(g, xs, y, r, col);
          pen.arrow(g, xs + r + 3, y, xs + r + 3 + (ui.mum ? (small ? 22 : 44) : min(G.La * .7, sqrt(o.E) * (small ? 20 : 42))), y, GOLD, small ? 4 : 7);
          pen.text(g, '?', mix(xg, x1, .5), y, small ? 30 : 52, {c: '#b59a4a', w: 600, hc: '#fff8e2'});
          return;
        }
        /* 물결: 판을 나온 뒤에 그린다 */
        if (X > xg + 2 && !ui.bare) {
          wave(g, xg, min(x1, X + Lp * 1.6), y, amp, Lp, X, c, small ? 3.4 : 5.5, x => clamp((x - xg) / (small ? 12 : 26), 0, 1) * (x < X ? 1 : exp(-(((x - X) / (Lp * .7)) ** 2))));
          if (X - xg > Lp * 1.3 && Lp > 8) {
            const k = max(1, round((X - mix(xg, xe, .5)) / Lp)), a = X - Lp * k, Y = y - amp - (small ? 5 : 10), z = X < xe ? X - Lp : a;
            pen.span(g, z, Y, z + Lp, Y, c, small ? 2 : 3, small ? 4 : 6);
            pen.text(g, `파장 ${n2(L(o))}`, z + Lp / 2, Y - (small ? 10 : 16), small ? 13 : 16, {c, w: 600, hc: '#fff5d6'});
          }
        }
        if (X < xg) pen.arrow(g, X + r, y, X + r + min(G.La * .6, sqrt(o.E) * (small ? 18 : 38)), y, GOLD, small ? 4 : 7);
        else if (ui.vel || ui.arrow) {
          const k = ui.vel ? V(o) / vMax : P(o) / pMax;
          pen.arrow(g, X, y, X + r + k * (small ? 46 : 104), y, ui.vel ? SPEED : MOM, small ? 5 : 8);
          if (ui.vel) pen.text(g, `속력 ${n2(V(o))}`, X, y - r - (small ? 12 : 20), small ? 13 : 16, {c: SPEED, w: 600, hc: '#fff5d6'});
          else pen.text(g, `운동량 ${n2(P(o))}`, min(X, x1 - (small ? 40 : 70)), y + amp + (small ? 12 : 22), small ? 13 : 16, {c: MOMT, w: 600, hc: '#fff8e2'});
        }
        body(g, X, y, r, col);
      });
      if (!ui.sum && !ui.duo && two[0].E === two[1].E && ys[1] - ys[0] > 90) pen.text(g, small ? '똑같이 밀기' : '같은 힘으로 같은 거리', (xs + xg) / 2, ys[1] + min(step * .37, small ? 34 : 62) + (small ? 9 : 15), small ? 12.5 : 15, {c: GOLDT, hc: '#fff8e2'});
    },
  };

  /* ── 2. 그래프 읽기: 축이 바뀌어도 두 눈금 → 운동량 → 나머지 ── */
  const mass = s => s.p * s.p / s.E, vel = s => s.E / s.p, lam = s => 1 / s.p;
  /* 축: 가로 · 세로의 이름, 점의 자리, 되돌리기 */
  const AX = {
    lp: {n: ['운동량', '파장'], t: 'λ–p', at: s => [s.p, 1 / s.p], back: x => ({p: x})},
    lE: {n: ['에너지', '파장'], t: 'λ–E', at: s => [s.E, 1 / s.p], back: (x, y) => ({E: x, p: 1 / max(y, .05)})},
    pE: {n: ['에너지', '운동량'], t: 'p–E', at: s => [s.E, s.p], back: (x, y) => ({E: x, p: y})},
    iv: {n: ['속력', '1/파장'], t: '1/λ–v', at: s => [vel(s), s.p], back: (x, y) => ({p: y, E: x * y})},
    Ev: {n: ['속력', '에너지'], t: 'E–v', at: s => [vel(s), s.E], back: (x, y) => ({E: y, p: y / max(x, .05)})},
    im: {n: ['질량', '1/파장'], t: '1/λ–m', at: s => [mass(s), s.p], back: (x, y) => ({p: y, E: y * y / max(x, .05)})},
  };
  const KEYS = Object.keys(AX), NT = KEYS.length;
  /* 끝 눈금: 두 점이 다 들어오게 */
  const rangeOf = (k, m) => {
    const a = AX[k].at(m.s), b = AX[k].at(m.b), full = {파장: 1.18, 운동량: 4.5, '1/파장': 4.5, 에너지: 9}, fit = i => { const t = full[AX[k].n[i]]; return t || max(AX[k].n[i] === '질량' ? 5 : 2.4, max(a[i], b[i]) * 1.25); };
    return [fit(0), fit(1)];
  };
  const pad = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 24), th = ui.tabs ? (small ? 32 : 46) : 0, y0 = A.y0 + (small ? 6 : 12), gw = W * (small ? .585 : .57), H = h - y0 - th - (small ? 8 : 18);
    const box = {x: x0, y: y0 + th, w: gw, h: H};
    return {box, plot: {x: x0 + (small ? 26 : 48), y: y0 + th + (small ? 26 : 46), w: gw - (small ? 38 : 72), h: H - (small ? 50 : 92)}, side: {x: x0 + gw + (small ? 6 : 18), y: y0 + th, w: W - gw - (small ? 6 : 18), h: H}, tabs: {x: x0, y: y0, w: small ? W : gw, h: th - (small ? 6 : 12)}};
  };
  const where = (m, s) => { const G = pad(m).plot, q = m.mem, one = (k, r) => { const [x, y] = AX[k].at(s); return [G.x + G.w * clamp(x / r[0], 0, 1.4), G.y + G.h * (1 - clamp(y / r[1], 0, 1.4))]; }, b = one(m.ui.ax || 'pE', q.r), k = q.k ?? 1; if (k >= 1 || !q.from) return b; const a = one(q.from, q.r0), z = k * k * (3 - 2 * k); return [mix(a[0], b[0], z), mix(a[1], b[1], z)]; };
  const SAY = {
    lp: '질량이 달라도<br>모두 한 곡선 위에 있어요',     lE: '같은 에너지에서는<br>파장이 짧은 쪽이 무거워요', pE: '같은 높이에서는<br>왼쪽이 무겁고 느려요', iv: '가파른 직선일수록<br>무거운 입자예요', Ev: '좁은 포물선일수록<br>무거운 입자예요', im: '원점과 이은 기울기가<br>클수록 빨라요',
  };
  const read = {
    k: '그래프 읽기', nick: '그래프 읽기',
    s: {p: 2, E: 1}, b: {p: 1, E: 1}, act: 'p', cols: '1fr 1fr 1.05fr',
    n: {
      p: {i: 1, at: [0, 0], n: 'A의 운동량', min: 1, max: 4, step: .5, x0: 0, c: MOM, t: MOMT, fmt: n2},
      E: {i: 1, at: [0, 1], n: 'A의 운동 에너지', min: 1, max: 8, step: 1, x0: 0, c: GOLD, t: GOLDT, fmt: n2},
      v: {at: [1, 1], n: '속력', d: 2, c: SPEED, f: vel, fmt: n2, hi: s => max(3, vel({...s, p: 1}) * 1.05), e: s => `${tint(GOLDT, n2(s.E))} ÷ ${tint(MOMT, n2(s.p))}`},
      L: {at: [2, 0], n: '파장', d: 2, c: WAVE, f: lam, fmt: n2, hi: () => 1.6, e: s => `1 ÷ ${tint(MOMT, n2(s.p))}`},
      m: {at: [2, 1], n: '질량', d: 2, c: MASS, f: mass, fmt: n2, e: s => `${tint(MOMT, n2(s.p))} ÷ ${tint(SPEED, n2(vel(s)))}`},
    },
    l: [['p', 'L', '파장은 h ÷ 운동량'], ['p', 'v'], ['E', 'v'], ['v', 'm'], ['p', 'm']],
    enter(m, st) { const q = m.mem; if (!q.ax || st.jump) { q.ax = null; } },
    steps: [
      {
        k: '예상', h: '에너지가 같은데<br>A의 파장이 더 짧아요', p: '가로가 운동 에너지, 세로가 파장인 그래프예요. A는 B보다 무거울까요, 가벼울까요?',
        s: {p: 2, E: 1}, show: [], ui: {ax: 'lE', mum: 1}, ask: ['무겁다', '가볍다', '알 수 없다'], ok: 0,
        a: {
          h: 'A가<br>4배 무거워요', show: ['L', 'm'], ui: {ax: 'lE'},
          p: ['맞아요. 파장이 절반이니 운동량이 2배고, 에너지가 같으니 질량은 4배예요.', '파장이 짧으니 작을 것 같지요. 파장이 절반이면 운동량은 2배예요. 에너지가 같으니 질량이 4배예요.', '점의 두 눈금만 읽으면 알 수 있어요. 파장이 절반이면 운동량은 2배고, 질량은 4배예요.'],
        },
        go: '어떻게 읽을까요?',
      },
      {
        k: '운동량부터', h: '파장을 보면<br>먼저 운동량으로 바꿔요', p: '세로를 운동량으로 바꾸면 A와 B의 위아래가 뒤집혀요. 파장이 짧은 A가 운동량이 큰 쪽이에요.',
        s: {p: 2, E: 1}, show: ['L'], lit: ['p', 'L'], ui: {ax: 'pE'},
      },
      {
        k: '두 눈금', h: '눈금 두 개만 읽으면<br>나머지가 다 나와요', p: '운동량과 에너지를 읽어요. 속력은 <b>v&nbsp;=&nbsp;2E/p</b>, 질량은 <b>m&nbsp;=&nbsp;p²/2E</b>예요. 숫자는 B를 1로 놓고 적었어요.',
        s: {p: 2, E: 1}, ui: {ax: 'pE', guide: 1},
      },
      {
        k: '같은 높이', h: '같은 높이에서는<br>왼쪽이 무겁고 느려요', p: '높이가 같으면 운동량이 같고, 파장도 같아요. 그런데 A는 에너지가 작아서 느려요. 느린데 운동량이 같으니 더 무거운 거예요.',
        s: {p: 2, E: 1}, b: {p: 2, E: 4}, act: 'E', ui: {ax: 'pE', level: 1},
      },
      {
        k: '기울기', h: '이 그래프에서는<br>기울기가 질량이에요', p: '가로가 속력, 세로가 1/λ예요. 1/λ&nbsp;=&nbsp;mv/h라서 원점을 지나는 직선이고, 기울기는 m/h예요. 가파를수록 무거워요.',
        s: {p: 2, E: 2}, lit: ['v', 'L', 'm', 'p'], ui: {ax: 'iv', slope: 1},
      },
      {
        k: '포물선', h: '한 점만 읽으면<br>파장까지 갈 수 있어요', p: '가로가 속력, 세로가 운동 에너지예요. E&nbsp;=&nbsp;½mv²이라 포물선이에요. 한 점에서 m&nbsp;=&nbsp;2E/v²을 구하고, λ&nbsp;=&nbsp;h/mv로 파장을 구해요.',
        s: {p: 2, E: 2}, ui: {ax: 'Ev', guide: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => SAY[m.ui.ax] || '', p: '위의 단추로 축을 바꾸고, A를 끌어 옮겨 보세요. 어떤 축이든 읽은 값을 운동량으로 바꾸면 돼요. <b>p&nbsp;=&nbsp;h/λ, E&nbsp;=&nbsp;p²/2m = pv/2</b>', s: {p: 2, E: 2}, ui: {ax: 'lE', tabs: 1, kn: 1, guide: 1}},
      {
        k: '문제', tasks: [
          {
            h: 'B와 파장은 같고 2배 빠른<br>자리로 옮겨 보세요', p: 'A를 끌거나 아래 막대로 옮기고 확인을 눌러 보세요.',
            s: {p: 1, E: 1}, b: {p: 2, E: 2}, show: [], ui: {ax: 'pE', kn: 1, mum: 1}, btn: '확인', ok: m => m.s.p === 2 && m.s.E === 4, after: {mum: 0, level: 1, kn: 0},
            yes: '맞았어요. B와 같은 높이, 에너지는 2배예요', yp: '파장이 같으려면 운동량이 같아야 해요. v&nbsp;=&nbsp;2E/p라서 운동량이 같을 때 속력이 2배면 에너지도 2배예요.',
            no: ({s}) => (s.p !== 2 ? '파장이 B와 달라요. 파장이 같으려면 무엇이 같아야 할까요?' : `파장은 같아요. 그런데 속력은 B의 ${n2(vel(s))}배예요.`),
          },
          {
            h: '속력이 같을 때<br>λ<sub>A</sub> : λ<sub>B</sub>는 얼마일까요?', p: '가로가 속력, 세로가 1/λ인 그래프예요. A의 기울기가 B의 2배예요.',
            s: {p: 2, E: 2}, b: {p: 1, E: 1}, show: [], fix: 1, ui: {ax: 'iv', mum: 1, plumb: 1}, after: {mum: 0}, ask: ['1 : 2', '2 : 1', '1 : 1'], ok: 0,
            yes: '맞았어요. 1 : 2예요', yp: '기울기가 2배면 질량이 2배예요. 속력이 같으니 운동량도 2배고, 파장은 절반이에요.',
            why: ['', '세로가 파장이 아니라 1/파장이에요. 높은 쪽의 파장은 길까요, 짧을까요?', '속력이 같아도 질량이 달라요. 운동량도 같을까요?'],
          },
          {
            h: '에너지는 같고<br>A의 속력은 B의 절반이에요', p: '가로가 속력, 세로가 운동 에너지인 그래프예요. A의 파장은 B의 몇 배일까요?',
            s: {p: 2, E: 2}, b: {p: 1, E: 2}, show: [], fix: 1, ui: {ax: 'Ev', mum: 1, level: 1}, after: {mum: 0}, ask: ['절반', '똑같다', '2배'], ok: 0,
            yes: '맞았어요. 절반이에요', yp: 'p&nbsp;=&nbsp;2E/v라서 A의 운동량이 2배예요. 그래서 파장은 절반이에요. 질량은 A가 4배예요.',
            why: ['', '에너지가 같다고 파장이 같지는 않아요. 운동량을 견주어 보세요.', '느린 쪽의 파장이 길 것 같지요. 에너지가 같은데 느리면 얼마나 무거울까요?'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.w || !m.ui.ax || !m.mem.r) return [];
      const T = pad(m).tabs, out = [];
      if (m.ui.tabs) KEYS.forEach((k, i) => out.push({id: 't' + i, x: T.x + T.w * (i + .5) / NT, y: T.y + T.h / 2, w: T.w / NT / 2 - 1, h: T.h / 2 + 3}));
      if (m.ui.kn) { const [x, y] = where(m, m.s); out.push({id: 'A', x, y, r: 34}); }
      return out;
    },
    grab(m, id) { if (id[0] === 't') { m.ui.ax = KEYS[+id[1]]; m.dirty = true; } },
    pull(m, id, x, y) {
      if (id !== 'A') return;
      const G = pad(m).plot, r = m.mem.r, o = AX[m.ui.ax || 'pE'].back(max(.02, (x - G.x) / G.w) * r[0], max(.02, 1 - (y - G.y) / G.h) * r[1]);
      if (o.E == null) o.E = m.s.E;
      m.set({p: clamp(round(o.p * 2) / 2, 1, 4), E: clamp(round(o.E), 1, 8)}, abs(o.p - m.s.p) > abs(o.E - m.s.E) / 2 ? 'p' : 'E');
    },
    tick(m, e) {
      const q = m.mem, k = m.ui.ax;
      q.t = (q.t || 0) + e;
      if (!k) return;
      if (q.ax !== k) { q.from = q.ax && !still ? q.ax : null; q.r0 = q.r; q.ax = k; q.k = q.from ? 0 : 1; q.r = rangeOf(k, m); }
      q.k = min(1, (q.k ?? 1) + e / 1.1);
      /* 끄는 동안에는 눈금을 바꾸지 않는다 */
      if (!m.hold) { const r = rangeOf(k, m), z = min(1, e * 6); q.r = still ? r : q.r.map((v, i) => mix(v, r[i], z)); }
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, q = m.mem, {box, plot: G, side, tabs: T} = pad(m), px = small ? 12.5 : 15;
      sky(g, w, h);
      const ax = ui.ax || 'pE';
      if (!q.r || q.ax !== ax) { q.r = rangeOf(ax, m); q.ax = ax; q.k = 1; }
      const A = AX[ax], done = (q.k ?? 1) >= .6;
      if (ui.tabs) KEYS.forEach((k, i) => {
        const x = T.x + T.w * i / NT, on = k === ax, hot = m.hot === 't' + i;
        pen.box(g, x + 2, T.y, T.w / NT - 4, T.h, 8, on ? C.ink : hot ? '#fff' : 'rgba(255,255,255,.72)');
        pen.text(g, AX[k].t, x + T.w / NT / 2, T.y + T.h / 2 + 1, small ? 13.5 : 16, {halo: 0, c: on ? '#fff' : C.ink, w: 600});
      });
      pen.box(g, box.x, box.y, box.w, box.h, small ? 10 : 14, 'rgba(255,255,255,.93)');
      /* 눈금 */
      const [rx, ry] = q.r, X = v => G.x + G.w * v / rx, Y = v => G.y + G.h * (1 - v / ry), o = {halo: 0, c: C.soft}, gap = r => (r < 1.5 ? .5 : r < 5.6 ? 1 : r < 12 ? 2 : 5), id = {운동량: MOMT, '1/파장': WAVE, 파장: WAVE, 에너지: GOLDT, 속력: SPEED, 질량: MASS};
      const at = A.at(s), near = (d) => ui.guide && d < (small ? 15 : 22);
      for (let v = gap(ry); v < ry; v += gap(ry)) { pen.line(g, [[G.x, Y(v)], [G.x + G.w, Y(v)]], '#edf1f4', 1.3); if (done && !near(abs(Y(v) - Y(at[1])))) pen.text(g, trim(v), G.x - (small ? 5 : 8), Y(v), small ? 12 : 14, {...o, al: 'right'}); }
      for (let v = gap(rx); v < rx; v += gap(rx)) { pen.line(g, [[X(v), G.y], [X(v), G.y + G.h]], '#edf1f4', 1.3); if (done && !near(abs(X(v) - X(at[0]))) && X(v) < G.x + G.w - (small ? 34 : 56)) pen.text(g, trim(v), X(v), G.y + G.h + (small ? 11 : 17), small ? 12 : 14, o); }
      pen.line(g, [[G.x, G.y - 6], [G.x, G.y + G.h], [G.x + G.w + 6, G.y + G.h]], '#8b97a2', 2);
      if (done) {
        pen.text(g, A.n[1], box.x + (small ? 7 : 14), box.y + (small ? 12 : 20), px, {al: 'left', halo: 0, c: id[A.n[1]], w: 600});
        pen.text(g, A.n[0], G.x + G.w + (small ? 6 : 12), G.y + G.h + (small ? 11 : 18), px, {al: 'right', halo: 0, c: id[A.n[0]], w: 600});
      }
      /* 곡선: 질량이 같은 입자들이 놓이는 자리 */
      const ma = mass(s), mb = mass(b), list = [[mb, '#a3aeb7', small ? 3 : 4], [ma, '#e58a45', small ? 3 : 4.5]];
      g.save();
      g.beginPath();
      g.rect(G.x, G.y - 4, G.w + 6, G.h + 4);
      g.clip();
      for (const [mm, c0, W] of list) {
        const c = ax === 'lp' && (q.k ?? 1) >= 1 ? '#b07aa6' : c0;
        if (abs(ma - mb) < 1e-6 && c0 !== '#e58a45') continue;
        const p = [];
        if (ax === 'im' && (q.k ?? 1) >= 1) { const u = c0 === '#e58a45' ? s : b, [x, y] = where(m, u); p.push([G.x, G.y + G.h], [G.x + (x - G.x) * 4, G.y + G.h + (y - G.y - G.h) * 4]); } else for (let i = 0; i <= 90; i++) { const E = .004 + (i / 90) ** 2.4 * max(60, 24 / mm); p.push(where(m, {p: sqrt(mm * E), E})); }
        pen.line(g, p, c, W, ax === 'im' && (q.k ?? 1) >= 1 ? [8, 6] : null);
      }
      g.restore();
      const a = where(m, s), z = where(m, b), r = small ? 6 : 9;
      if (ui.level) pen.line(g, [[G.x, a[1]], [G.x + G.w, a[1]]], '#7d5600', small ? 1.8 : 2.4, [7, 6]);
      if (ui.plumb) pen.line(g, [[a[0], G.y], [a[0], G.y + G.h]], '#7d5600', small ? 1.8 : 2.4, [7, 6]);
      if (ui.guide && done) {
        const [vx, vy] = A.at(s);
        pen.line(g, [[a[0], a[1]], [a[0], G.y + G.h]], id[A.n[0]], 2, [5, 5]);
        pen.line(g, [[a[0], a[1]], [G.x, a[1]]], id[A.n[1]], 2, [5, 5]);
        pen.chip(g, n2(vx), a[0], G.y + G.h + (small ? 11 : 17), small ? 12.5 : 15, {c: id[A.n[0]]});
        pen.chip(g, n2(vy), G.x - (small ? 5 : 8), a[1], small ? 12.5 : 15, {c: id[A.n[1]]});
      }
      if (ui.slope && done) {
        /* 기울기: 직선마다 바로 곁에 */
        const ux = min(rx * .86, ry * .84 / ma), uy = rx * .8;
        pen.chip(g, `기울기 ${n2(ma)}`, X(ux) - (small ? 8 : 14), Y(ma * ux), small ? 12.5 : 15, {al: 'right', c: MOMT, W: box.x + box.w});
        pen.chip(g, `기울기 ${n2(mb)}`, X(uy), Y(mb * uy) + (small ? 20 : 34), small ? 12.5 : 15, {c: C.soft, W: box.x + box.w});
      }
      const same = abs(a[0] - z[0]) < 3 && abs(a[1] - z[1]) < 3;
      pen.dot(g, z[0], z[1], r + 2, '#fff');
      pen.dot(g, z[0], z[1], r, OTHER);
      pen.dot(g, a[0], a[1], r + 2, '#fff');
      if (ui.kn) {
        /* 좌우로도 위아래로도 끌 수 있다. 한 곡선뿐인 λ–p 에서는 좌우로만 */
        const k = small ? 11 : 13;
        pen.knob(g, a[0], a[1], MOM, 0, m.hot === 'A' || m.hold === 'A', k);
        if (ax !== 'lp') {
          pen.dot(g, a[0], a[1], k * .62, '#fff');
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pen.area(g, [[.6, 0], [.26, .24], [.26, -.24]].map(([u, v]) => [a[0] + k * (u * dx - v * dy), a[1] + k * (u * dy + v * dx)]), MOM);
        }
      }
      else pen.dot(g, a[0], a[1], r, MOM);
      const up = a[1] <= z[1];
      pen.text(g, 'A', a[0] + (small ? 13 : 20), a[1] - (small ? 12 : 17) * (same || up ? 1 : -1), small ? 15 : 20, {c: MOMT, w: 600});
      pen.text(g, 'B', z[0] + (small ? 13 : 20) * (same ? -1 : 1), z[1] - (small ? 12 : 17) * (up && !same ? -1 : 1), small ? 15 : 20, {c: C.soft, w: 600});
      /* ── 오른쪽: 두 입자의 실제 모습 ── */
      const l0 = small ? 54 : min(120, side.w * .36), H = side.h / 2;
      [[s, 'A', MOM, WAVE, '#c8553d'], [b, 'B', OTHER, OTHER, '#8b98a3']].forEach(([u, name, c, wc, bc], i) => {
        const y = side.y + H * i, cy = y + H * (small ? .56 : .55), v = vel(u), vv = max(vel(s), vel(b)), R = clamp(cbrt(mass(u)) * (small ? 6.5 : 11), small ? 4 : 6, small ? 15 : 27);
        g.save();
        g.beginPath();
        g.rect(side.x, y, side.w + 30, H);
        g.clip();
        if (ui.mum) pen.text(g, '?', side.x + side.w / 2, cy, small ? 28 : 48, {c: '#b59a4a', w: 600, hc: '#fff8e2'});
        else {
          const sp = small ? 13 : 34, off = (q.t || 0) * v / max(1, vv / 2) * sp, Lp = lam(u) * l0, x = side.x + side.w * .42, am = small ? min(20, H * .2) : min(36, H * .2);
          wave(g, side.x, side.x + side.w + 30, cy, am, Lp, x + off % Lp, wc, small ? 3 : 5, X1 => exp(-(((X1 - x) / (side.w * .44)) ** 2)));
          pen.arrow(g, x, cy, x + R + v / vv * (small ? 38 : 96), cy, SPEED, small ? 4 : 7);
          body(g, x, cy, R, bc);
        }
        pen.text(g, small || ui.mum ? name : `${name}  질량 ${n2(mass(u))}`, side.x + (small ? 2 : 4), y + (small ? 12 : 22), small ? 14 : 17, {al: 'left', c: i ? C.soft : MOMT, w: 600, hc: '#fff5d6'});
        if (!ui.mum) pen.text(g, small ? `파장 ${n2(lam(u))}` : `파장 ${n2(lam(u))}, 속력 ${n2(v)}`, small ? side.x + 18 : side.x + 4, small ? y + 12 : y + 46, small ? 12.5 : 15, {al: 'left', c: C.ink, hc: '#fff5d6'});
        g.restore();
      });
    },
  };

  Flow.add('III2-07', {parts: [push, read]});
})();
