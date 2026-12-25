/* III2-06 물질파: 빠를수록 촘촘해지는 전자의 물결, 그리고 야구공의 물결이 보일 때까지 확대하기. 계산은 III2-06-model.js
   h = 6.6×10⁻³⁴ J·s, 전자 9.1×10⁻³¹ kg, 양성자는 그 1840배. 니켈 원자 하나의 폭은 0.25 nm */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.III2_06;
  const {min, max, abs, round, floor, ceil, sqrt, PI, sin, cos, exp, log10} = Math;
  const SPEED = C.blue, MASS = '#46596a', MOM = C.orange, MOMT = C.orangeT, GOLD = '#b98a00', GOLDT = '#7d5600', WAVE = C.plum;
  /* 지수: 글에서는 <sup>, 캔버스에서는 ^ 다음을 작게 올려 쓴다 */
  const ten = e => `10<sup>${String(e).replace('-', '−')}</sup>`, sub = t => t.replace('<sup>', '^').replace('</sup>', '^');
  const sci = (x, d = 1) => { let e = floor(log10(x)), a = x / 10 ** e; if (+a.toFixed(d) >= 10) { a /= 10; e++; } return `${a.toFixed(d)} × ${ten(e)}`; };
  const power = (g, t, x, y, px, o = {}) => {
    const a = sub(t).split('^'), w = a.map((q, i) => pen.wide(g, q, i % 2 ? px * .72 : px, o.w || 600)), W = w.reduce((i, k) => i + k, 0);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    if (o.chip) {
      const h = px * 1.85, pad = px * .55;
      X = clamp(X, 6 + pad, o.chip - W - pad - 6);
      g.save();
      g.shadowColor = 'rgba(30,50,70,.18)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 1.5;
      pen.box(g, X - pad, y - h / 2, W + pad * 2, h, h * .26, '#fff');
      g.restore();
    }
    a.forEach((q, i) => { pen.text(g, q, X, i % 2 ? y - px * .36 : y + .5, i % 2 ? px * .72 : px, {al: 'left', c: o.c, w: o.w || 600, halo: o.chip ? 0 : 5, hc: o.hc}); X += w[i]; });
  };
  const won = v => num(v).replace(/\B(?=(\d{3})+$)/g, v < 9999.5 ? '' : ',');

  const sky = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbeec4', '#fffaeb');
  /* 물결 한 줄기: L 파장(px), sh 옮긴 거리(px), env 는 자리마다의 세기 */
  const wave = (g, x0, x1, y, a, L, sh, c, W, env, dash) => {
    if (x1 - x0 < 2) return;
    if (L < 2.6) {
      const s = g.createLinearGradient(x0, 0, x1, 0);
      for (let i = 0; i <= 8; i++) s.addColorStop(i / 8, `rgba(160,58,148,${.34 * env(mix(x0, x1, i / 8))})`);
      g.fillStyle = s;
      g.fillRect(x0, y - a, x1 - x0, a * 2);
      return;
    }
    const d = clamp(L / 14, .7, 4), n = ceil((x1 - x0) / d), p = [];
    for (let i = 0; i <= n; i++) { const x = min(x1, x0 + i * d); p.push([x, y - a * env(x) * cos(2 * PI * (x - sh) / L)]); }
    pen.line(g, p, c, min(W, max(1.2, L * .2)), dash);
  };
  /* 입자를 내보내는 관 */
  const barrel = (g, x, y, small) => {
    const L = small ? 24 : 52, H = small ? 15 : 28, s = g.createLinearGradient(0, y - H, 0, y + H);
    s.addColorStop(0, '#7c8a96');
    s.addColorStop(.3, '#dfe6eb');
    s.addColorStop(1, '#66747f');
    pen.box(g, x - L, y - H, L * .78, H * 2, small ? 4 : 7, s);
    pen.box(g, x - L * .3, y - H * .62, L * .3, H * 1.24, 2, s);
    pen.box(g, x - 3, y - H * .3, 4, H * .6, 1, '#3b4852');
    if (!small) pen.box(g, x - L * .92, y - H * .34, L * .3, H * .68, 3, '#e2a93b');
  };
  const atom = (g, x, y, r, c) => pen.ball(g, x, y, r, c);

  /* ── 1. 전자: 속력을 바꾸면 물결이 바뀐다 ── */
  const KG = [M.ME, M.MP], WHO = ['전자', '양성자'], LOOK = ['#3f7fd6', '#c8553d'];
  const mom = s => KG[s.k] * s.v * 1e6 / 1e-24, lam = s => M.lambdaFromMV(KG[s.k], s.v * 1e6) * 1e9, ke = s => M.ekFromV(KG[s.k], s.v * 1e6) / M.EV;
  const kg = k => ['9.1 × 10<sup>−31</sup>', '1.7 × 10<sup>−27</sup>'][k];
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 30 : 66), side = ui.rect ? (small ? 150 : min(330, (w - x0) * .4)) : 0, x1 = w - side - (small ? 0 : side ? 20 : 0);
    const f = h - (small ? 10 : 18), nm = small ? 150 : clamp((w - x0) * .4, 250, 330), top = A.y0 + (small ? 12 : 22), row = small ? 40 : min(80, .25 * nm);
    const free = f - top - (ui.trap ? 0 : row + (small ? 8 : 20)), n = ui.trap ? 3 : 2, step = free / n;
    return {x0, x1, f, nm, row, top, ys: Array.from({length: n}, (_, i) => top + step * (i + .55)), amp: min(small ? 21 : 40, step * .3), step, box: {x: w - side - (small ? 2 : 0), y: A.y0 + (small ? 4 : 14), w: side - (small ? 6 : 24), h: f - A.y0 - (small ? 4 : 20)}};
  };
  /* 한 줄: 관에서 나온 입자들과 물결 */
  const lane = (g, m, G, y, o) => {
    const {small, fs, mem: q} = m, {x0, x1, nm, amp} = G, D = small ? 250 : 520, sg = D * .235, L = o.L * nm, sh = (q.d[o.i] || 0) % D, c = o.grey ? '#8f9ca7' : WAVE;
    const env = x => { let e = 0; for (let k = -1; k < 5; k++) { const z = (x - x0 - sh - k * D) / sg; e = max(e, exp(-z * z)); } return min(e, clamp((x - x0) / (small ? 14 : 30), 0, 1)); };
    pen.line(g, [[x0, y], [x1, y]], 'rgba(120,96,30,.16)', small ? 1.4 : 2);
    /* 마루의 자리가 입자와 함께 간다 */
    if (!o.hide) wave(g, x0, x1, y, amp, L, x0 + sh, c, small ? 3.4 : 5.5, env, o.dash);
    if (!o.dash) for (let k = -1; k < 5; k++) {
      const x = x0 + sh + k * D;
      if (x < x0 + 4 || x > x1 + 10) continue;
      const r = (small ? 5.5 : 9) * (o.k ? 1.35 : 1);
      if (o.arrow) pen.arrow(g, x, y, x + o.arrow * (small ? 15 : 31), y, MOM, small ? 4 : 7);
      pen.ball(g, x, y, r, o.grey ? '#8b98a3' : LOOK[o.k]);
    }
    if (o.hide) pen.text(g, '?', (x0 + x1) / 2, y, small ? 30 : 50, {c: '#b59a4a', w: 600, hc: '#fff8e2'});
    barrel(g, x0, y, small);
    /* 파장 자: 가운데 물결 하나 */
    if (!o.hide && L > (small ? 9 : 16)) {
      const k = [0, -1, 1].map(i => x0 + sh + i * D).find(x => x > x0 + L * .4 && x + L < x1) ?? null;
      if (k != null && !o.dash) {
        const Y = y - amp - (small ? 5 : 10);
        pen.span(g, k, Y, k + L, Y, c, small ? 2 : 3, small ? 4 : 6);
        if (o.lab) pen.text(g, o.lab, k + L / 2, Y - (small ? 10 : 15), fs, {c, w: 600, hc: '#fff6d8'});
      }
    }
    if (o.name) pen.text(g, o.name, x0 - (small ? 24 : 50), y + (small ? 22 : 42), small ? 12.5 : 15, {al: 'left', c: o.grey ? C.soft : C.ink, w: 600, hc: '#fff8e2'});
    /* 돋보기 */
    if (o.zoom) {
      const R = min(small ? 34 : 66, G.step * .46), X = mix(x0, x1, .62), l = L * o.zoom;
      g.save();
      pen.line(g, [[X + R * .7, y + R * .7], [X + R * 1.3, y + R * 1.3]], '#8a6a2a', small ? 6 : 11);
      g.beginPath();
      g.arc(X, y, R, 0, 7);
      g.fillStyle = '#fffdf6';
      g.fill();
      g.clip();
      wave(g, X - R, X + R, y, R * .5, l, X, WAVE, small ? 3.4 : 5.5, () => 1);
      g.restore();
      g.beginPath();
      g.arc(X, y, R, 0, 7);
      g.strokeStyle = '#8a6a2a';
      g.lineWidth = small ? 3 : 5;
      g.stroke();
      pen.chip(g, `${won(o.zoom)}배 확대`, X, y - R - (small ? 6 : 8), fs, {c: '#7d5600'});
    }
  };
  /* 높이가 운동량, 폭이 파장인 직사각형 */
  const board = G => { const b = G.box, sm = b.w < 200; return {x: b.x + (sm ? 24 : 46), y: b.y + (sm ? 24 : 44), w: b.w - (sm ? 32 : 66), h: b.h - (sm ? 46 : 88), sm, X: v => v / .8, Y: v => v / 8.6}; };
  const electron = {
    k: '전자의 물결', nick: '전자의 물결',
    s: {v: 6, k: 0}, b: {v: 3, k: 0}, act: 'v', cols: '1fr 1.15fr 1.1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '속력', u: 'km/s', min: 1, max: 9, step: .5, x0: 0, c: SPEED, fmt: x => won(x * 1000)},
      k: {i: 1, at: [0, 1], n: '날아가는 것', opts: WHO, c: MASS},
      p: {at: [1, 0], n: '운동량', u: '× 10⁻²⁴ kg·m/s', c: MOM, t: MOMT, f: mom, fmt: x => (x < 100 ? num(x, 2) : won(x)), e: s => `${tint(MASS, kg(s.k))} × ${tint(SPEED, num(s.v, 1) + ' × 10<sup>6</sup>')}`},
      E: {at: [1, 1], n: '운동 에너지', u: 'eV', c: GOLD, t: GOLDT, f: ke, fmt: won, e: s => `½ × ${tint(MASS, '질량')} × ${tint(SPEED, '속력')}²`},
      L: {at: [2, .5], n: '파장', u: 'nm', c: WAVE, f: lam, fmt: x => (x < .01 ? num(x, 6) : num(x, 3)), hi: s => lam({...s, v: .6}), e: s => `6.6 × 10<sup>−34</sup> ÷ (${tint(MOMT, `${mom(s) < 100 ? num(mom(s), 2) : won(mom(s))} × 10<sup>−24</sup>`)})`},
    },
    l: [['v', 'p', '빠를수록 커요'], ['k', 'p'], ['v', 'E'], ['k', 'E'], ['p', 'L', '클수록 촘촘해요']],
    claim({s, b}) {
      if (s.k) return `${WHO[s.k]}는 ${won(KG[s.k] / M.ME)}배 무거워서<br>물결이 그만큼 촘촘해요`;
      const r = mom(s) / mom(b);
      return abs(r - 1) < .01 ? '속력을 바꾸면<br>물결이 바뀌어요' : `운동량이 ${times(r)}면<br>파장은 ${times(1 / r)}예요`.replace('절반면', '절반이면').replace('절반예요', '절반이에요');
    },
    enter(m) { m.mem.d = m.mem.d || [150, 150, 150]; },
    steps: [
      {
        k: '예상', h: '전자를 2배 빠르게 쏘면<br>물결은 어떻게 될까요?', p: '날아가는 전자에는 물결이 따라요. 이것을 <b>물질파</b>라고 하고, 물결 하나의 길이가 파장이에요. 아래 구슬은 니켈 원자예요.',
        s: {v: 6, k: 0}, show: [], ui: {q: 1}, ask: ['길어진다', '그대로다', '짧아진다'], ok: 2,
        a: {
          h: '절반으로<br>짧아졌어요', show: ['L'], ui: {},
          p: ['빨리 지나가니 늘어날 것 같지요. 거꾸로 0.242 nm에서 0.121 nm로 줄었어요.', '빠르기는 물결과 상관없을 것 같지요. 그런데 0.242 nm에서 0.121 nm로 줄었어요.', '맞아요. 0.242 nm에서 0.121 nm로 줄었어요. 원자 하나의 절반만 해요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '운동량', h: '빠를수록<br>운동량이 커요', p: '운동량은 질량 × 속력이에요. 속력이 2배면 운동량도 2배예요. 주황 화살표의 길이가 운동량이에요.',
        s: {v: 6, k: 0}, show: ['p'], lit: ['v', 'p'], ui: {arrow: 1},
      },
      {
        k: '곱', h: '운동량과 파장을 곱하면<br>언제나 똑같아요', p: '직사각형의 높이가 운동량, 폭이 파장이에요. 높이가 2배면 폭은 절반이라 넓이가 그대로예요. 이 넓이가 <b>플랑크 상수 h</b>예요.',
        s: {v: 6, k: 0}, show: ['p', 'L'], lit: ['p', 'L'], ui: {rect: 1},
      },
      {
        k: '같은 운동량', h: '운동량이 같으면<br>누구든 물결이 똑같아요', p: '양성자는 전자보다 1840배 무거워요. 1840배 느리게 날면 운동량이 같아지고, 파장도 똑같아요.',
        s: {v: 3, k: 0}, show: ['p', 'L'], lit: ['p', 'L'], ui: {pair: 1},
      },
      {
        k: '에너지', h: '에너지가 4배여도<br>파장은 절반이에요', p: '속력이 2배면 운동 에너지는 2 × 2 = 4배예요. 하지만 파장을 정하는 운동량은 2배뿐이에요. 그래서 파장은 E가 아니라 ' + Flow.rt('E') + '에 반비례해요.',
        s: {v: 6, k: 0}, lit: ['v', 'p', 'E', 'L'], ui: {trap: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => electron.claim(m), p: '회색은 처음 전자예요. 직사각형의 모서리를 끌어도 돼요. <b>λ = h/p = h/mv</b>', s: {v: 4.5, k: 0}, ui: {rect: 1, kn: 1}},
      {
        k: '문제', tasks: [
          {
            h: '전자의 파장을<br>3분의 1로 줄여 보세요', p: '속력을 얼마로 해야 할까요? 속력을 정하고 쏘아 보세요.',
            s: {v: 2, k: 0}, b: {v: 2, k: 0}, show: [], fix: ['k'], ui: {q: 1}, btn: '쏘기', throw: m => { m.ui.q = 0; return 1.6; }, ok: m => abs(m.s.v - 6) < .1, after: {q: 0},
            yes: '맞았어요. 속력을 3배로 했어요', yp: '속력이 3배면 운동량이 3배라서 파장은 3분의 1이에요. 이때 운동 에너지는 3 × 3 = 9배예요.',
            no: ({s}) => (s.v < 2.1 ? '아직 처음 속력 그대로예요.' : `속력이 ${trim(s.v / 2, 2)}배라서 파장은 처음의 ${num(2 / s.v, 2)}배예요. ${s.v < 6 ? '더 짧아져야 해요.' : '너무 짧아졌어요.'}`),
          },
          {
            h: '운동 에너지가 4배가 되면<br>파장은 몇 배가 될까요?', p: '전자의 운동 에너지를 E에서 4E로 키웠어요. 운동 에너지는 속력의 제곱에 비례해요.',
            s: {v: 6, k: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {q: 1, energy: 1}, after: {q: 0}, ask: ['4분의 1배', '절반', '4배'], ok: 1,
            yes: '맞았어요. 절반이에요', yp: '에너지가 4배면 속력은 2배예요. 운동량도 2배라서 파장은 절반이에요. 25 eV에서 100 eV로 키우면 0.24 nm가 0.12 nm가 돼요.',
            why: ['에너지에 바로 반비례한다고 본 값이에요. 에너지가 4배일 때 속력은 몇 배일까요?', '', '빨라졌으니 운동량이 커졌어요. 운동량이 크면 파장은 길어질까요, 짧아질까요?'],
          },
          {
            h: '양성자의 운동 에너지도 4E예요.<br>파장은 이 전자의 몇 배일까요?', p: '양성자는 전자보다 약 1840배 무거워요. ' + Flow.rt('1840') + '은 약 43이에요.',
            s: {v: 6, k: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {same: 1, q: 1}, after: {q: 0}, ask: ['약 1840분의 1배', '약 43분의 1배', '똑같다'], ok: 1,
            yes: '맞았어요. 약 43분의 1배예요', yp: '에너지가 같으면 양성자는 43배 느려요. 1840배 무겁고 43배 느리니 운동량은 43배예요. 그래서 43배로 확대해야 전자의 물결과 똑같아 보여요.',
            why: ['속력이 같을 때의 값이에요. 에너지가 같으면 무거운 양성자는 더 느려요.', '', '에너지가 같다고 운동량까지 같지는 않아요. 무게가 다르면 어떻게 될까요?'],
          },
          {
            h: '두 입자의 파장이 같으면<br>또 무엇이 같을까요?', p: '전자와 양성자의 파장이 똑같아요. 양성자는 전자보다 1840배 무거워요.',
            s: {v: 3, k: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {pair: 1, mum: 1}, after: {mum: 0}, ask: ['운동 에너지', '속력', '운동량'], ok: 2,
            yes: '맞았어요. 운동량이에요', yp: 'λ = h/p라서 파장이 같으면 운동량이 같아요. 양성자는 1840배 무거우니 속력도, 운동 에너지도 전자의 1840분의 1이에요.',
            why: ['파장을 정하는 것은 에너지가 아니에요. 운동량이 같고 1840배 무거우면 에너지는 어떻게 될까요?', '속력이 같으면 양성자의 운동량이 1840배 커서 물결도 훨씬 촘촘해요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.kn || m.s.k) return []; const B = board(geo(m)); return [{id: 'c', x: B.x + B.w * B.X(min(lam(m.s), .8)), y: B.y + B.h * (1 - B.Y(mom(m.s))), r: 36}]; },
    pull(m, id, x, y) {
      const B = board(geo(m)), l = clamp((x - B.x) / B.w * .8, .05, .8), p = clamp((1 - (y - B.y) / B.h) * 8.6, .5, 8.4);
      /* 가로와 세로 가운데 많이 움직인 쪽을 따른다 */
      const a = .66 / l / .91, b = p / .91, v = abs(a - m.s.v) > abs(b - m.s.v) && l < .4 ? b : l < .4 ? b : a;
      m.set({v: clamp(round(v * 2) / 2, 1, 9)}, 'v');
    },
    tick(m, e) {
      const q = m.mem, {s, b, ui} = m, a = m.small ? 11 : 24;
      q.d = q.d || [150, 150, 150];
      const V = ui.pair ? [s.v, .35] : ui.same ? [s.v, s.v / 5] : [b.v, s.v, s.v];
      V.forEach((v, i) => { q.d[i] = ((q.d[i] || 0) + v * a * e) % 1e5; });
    },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m, G = geo(m), q = m.mem, {x0, x1, f, nm, row, ys} = G;
      q.d = q.d || [150, 150, 150];
      sky(g, w, h);
      g.save();
      g.beginPath();
      g.rect(0, 0, x1, h);
      g.clip();
      const nmT = L => `${num(L, 3)} nm`, sp = v => `${won(v * 1000)} km/s`;
      if (ui.pair) {
        lane(g, m, G, ys[0], {i: 0, k: 0, L: lam(s), lab: nmT(lam(s)), name: small || ui.mum ? '전자' : `전자 ${sp(s.v)}`, arrow: ui.mum ? 0 : 3});
        lane(g, m, G, ys[1], {i: 1, k: 1, L: lam(s), lab: nmT(lam(s)), name: small || ui.mum ? '양성자' : `양성자 ${num(s.v * 1e3 / 1840, 1)} km/s`, arrow: ui.mum ? 0 : 3});
      } else if (ui.same) {
        lane(g, m, G, ys[0], {i: 0, k: 0, L: lam(s), lab: nmT(lam(s)), name: small ? '전자' : '전자, 운동 에너지 4E'});
        lane(g, m, G, ys[1], {i: 1, k: 1, L: lam(s) / sqrt(1840), name: small ? '양성자' : '양성자, 운동 에너지 4E', hide: ui.q, zoom: ui.q ? 0 : 43});
      } else {
        const now = s.k ? 0 : lam(s), nm0 = ui.energy ? ['운동 에너지 E', '운동 에너지 4E'] : [sp(b.v), sp(s.v)];
        lane(g, m, G, ys[0], {i: 0, k: 0, L: lam(b), lab: nmT(lam(b)), name: small && !ui.energy ? '' : nm0[0], grey: 1, arrow: ui.arrow ? mom(b) : 0});
        lane(g, m, G, ys[1], {i: 1, k: s.k, L: lam(s), lab: now ? nmT(now) : '', name: small && !ui.energy ? '' : nm0[1], hide: ui.q, arrow: ui.arrow ? mom(s) : 0, zoom: s.k ? 1000 : 0});
        if (ui.trap) {
          lane(g, m, G, ys[2], {i: 2, k: 0, L: lam(b) / 4, dash: small ? [3, 3] : [6, 5], grey: 1});
          pen.chip(g, '4분의 1이라면 이런 모습', mix(x0, x1, .5), ys[2] + G.amp + (small ? 6 : 14), m.fs, {c: C.soft, W: x1});
        }
      }
      /* 같은 배율로 그린 원자들 */
      if (!ui.trap) {
        const r = .125 * nm, y = f - min(r, row / 2) - 1, n = ceil((x1 + r) / (r * 2)) + 1, R = min(r, row / 2);
        for (let i = 0; i < n; i++) atom(g, x0 - r * 3 + i * r * 2, y, R, '#b9c3cb');
        const X = x0 + r;
        pen.span(g, X - r, y - R - (small ? 4 : 8), X + r, y - R - (small ? 4 : 8), '#5d6a76', 2, 4);
        pen.text(g, small ? '원자 0.25 nm' : '니켈 원자 0.25 nm', X + r + 8, y - R - (small ? 4 : 8), small ? 12.5 : 14.5, {al: 'left', c: '#4b5863', hc: '#fff8e2'});
      }
      g.restore();
      if (!ui.rect) return;
      const B = board(G), o = {halo: 0, c: C.soft}, px = B.sm ? 12 : 14, bx = G.box, at = (l, p) => [B.x + B.w * B.X(l), B.y + B.h * (1 - B.Y(p))];
      pen.box(g, bx.x, bx.y, bx.w, bx.h, 12, 'rgba(255,255,255,.92)');
      const rect = (l, p, c) => { const [x, y] = at(min(l, .8), min(p, 8.6)); pen.box(g, B.x, y, x - B.x, B.y + B.h - y, 2, c); return [x, y]; };
      const [ax, ay] = rect(lam(b), mom(b), 'rgba(120,135,148,.3)');
      if (s.k) {
        pen.text(g, B.sm ? '너무 높고 좁아요' : '너무 높고 좁아서 안 보여요', B.x + B.w / 2 + 8, B.y + B.h * .3, px + 1, {halo: 0, c: MOMT, w: 600});
        pen.line(g, [[B.x + 1, B.y - 6], [B.x + 1, B.y + B.h]], WAVE, 2);
      } else {
        const [x, y] = rect(lam(s), mom(s), 'rgba(160,58,148,.3)');
        pen.line(g, Array.from({length: 50}, (_, i) => { const l = mix(.0785, .8, (i / 49) ** 1.6); return at(l, .66 / l); }), 'rgba(160,58,148,.5)', 2, [6, 5]);
        pen.line(g, [[B.x, y], [x, y]], WAVE, B.sm ? 3 : 4.5);
        pen.line(g, [[x, y], [x, B.y + B.h]], MOM, B.sm ? 3 : 4.5);
        pen.text(g, 'h', B.x + (x - B.x) / 2, (y + B.y + B.h) / 2, B.sm ? 14 : 20, {halo: 0, c: '#7a2a71', w: 600});
        if (abs(ax - x) > 24) pen.text(g, 'h', mix(max(x, B.x), ax, x < ax ? .6 : .5), ay + (B.y + B.h - ay) / 2, B.sm ? 14 : 20, {halo: 0, c: '#5d6a76', w: 600});
        if (ui.kn) pen.knob(g, x, y, WAVE, PI / 4, m.hot === 'c' || m.hold === 'c', B.sm ? 10 : 12);
        else pen.dot(g, x, y, B.sm ? 4 : 6, WAVE);
      }
      pen.line(g, [[B.x, B.y - 6], [B.x, B.y + B.h], [B.x + B.w + 4, B.y + B.h]], '#8b97a2', 2);
      pen.text(g, '운동량', B.x - (B.sm ? 18 : 34), B.y - (B.sm ? 13 : 24), px, {...o, al: 'left', c: MOMT, w: 600});
      pen.text(g, '파장', B.x + B.w + (B.sm ? 2 : 6), B.y + B.h + (B.sm ? 12 : 22), px, {...o, al: 'right', c: WAVE, w: 600});
    },
  };

  /* ── 2. 야구공: 물결이 보일 때까지 확대하기 ── */
  const OBJ = [
    {name: '전자', m: M.ME, E: 100 * M.EV, d: 2.5e-10, c: '#b9c3cb', nuc: 9e-15, n: 26},
    {name: '알파 입자', m: M.MA, E: 5e6 * M.EV, d: 2.9e-10, c: '#e0b64a', nuc: 1.4e-14, n: 44},
    {name: '야구공', m: .145, E: 120, d: 2.2e-10, c: '#c99b72', nuc: 5.4e-15, n: 12},
  ];
  OBJ.forEach(o => { o.p = M.momentum(o.m, o.E); o.L = M.wavelength(o.m, o.E); });
  const wide = s => 10 ** -s.z, count = s => wide(s) / OBJ[s.k].L, seen = s => count(s) > .8 && count(s) < 120;
  const hash = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
  const NUC = Array.from({length: 44}, (_, i) => { const r = ((i + .2) / 44) ** .5, a = i * 2.39996; return [r * cos(a), r * sin(a), i * 7 % 5 < 2]; });
  const frame = m => {
    const {w, h, A, small} = m, x = A.x0 + (small ? 8 : 10), y = A.y0 + (small ? 8 : 12), W = w - x - (small ? 8 : 24), rh = small ? 62 : 104;
    return {x, y, W, H: h - y - rh, rx: x + (small ? 10 : 20), rw: W - (small ? 20 : 40), ry: h - (small ? 34 : 54)};
  };
  const place = (z, F) => F.rx + F.rw * z / 35;
  const what = (z, k) => {
    if (k === 2) {
      if (z < 1.4) return '시속 146 km로 나는 야구공';
      if (z < 2.7) return '실밥';
      if (z < 4.4) return '가죽의 겉';
      if (z < 7.4) return '가죽을 이루는 섬유';
    } else if (z < 7.4) return k ? '얇게 편 금' : '니켈 결정';
    if (z < 10.6) return '원자';
    if (z < 12.4) return '원자 속은 거의 비어 있어요';
    if (z < 14.7) return '원자핵';
    if (z < 19) return '양성자 속';
    return z < 31.5 ? '사람이 잰 가장 작은 크기보다 작아요' : '';
  };
  /* 폭 10^-z m 만큼을 화면 가득 보여 준다. 가운데에 언제나 같은 원자핵이 있다 */
  const world = (g, F, z, k, t, small) => {
    const {x, y, W, H} = F, U = W * 10 ** z, cx = x + W / 2, cy = y + H / 2, o = OBJ[k], fade = (px, a, b) => clamp((px - a) / (b - a), 0, 1);
    if (k === 2) {
      pen.fade(g, x, y, W, H, '#bfe0f5', '#eaf6fd');
      const R = .0365 * U, by = cy + .018 * U;
      if (z < 1) for (let i = 0; i < 5; i++) { const u = (t * .35 + i * .23) % 1; pen.box(g, x + W * (1.1 - u * 1.4), y + H * (.12 + i * .19), W * .13, small ? 5 : 9, 5, 'rgba(255,255,255,.75)'); }
      if (R > W * 60) { g.fillStyle = '#f3ebdc'; g.fillRect(x, y, W, H); } else {
        g.save();
        const s = g.createRadialGradient(cx - R * .35, by - R * .4, R * .1, cx, by, R);
        s.addColorStop(0, '#fffdf8');
        s.addColorStop(.7, '#f3ebdc');
        s.addColorStop(1, '#d8ccb6');
        pen.dot(g, cx, by, R, s);
        g.restore();
      }
      /* 가죽 겉의 올록볼록한 결 */
      const gr = (d, a, f) => { const c = d * U; if (a <= .01 || c < 5) return; const I = ceil(W / 2 / c) + 1, K = ceil(H / 2 / c) + 1; g.save(); g.globalAlpha = a; for (let i = -I; i <= I; i++) for (let j = -K; j <= K; j++) f(i, j, c); g.restore(); };
      const p1 = 3e-4 * U;
      gr(3e-4, fade(p1, 12, 50) * (1 - fade(p1, W * .7, W * 2)), (i, j, c) => { const X = cx + (i + (j & 1) / 2 + (hash(i, j) - .5) * .4) * c, Q = cy + (j + (hash(j, i) - .5) * .4) * c * .86; g.beginPath(); g.ellipse(X, Q, c * .44, c * .36, hash(i, j) * 3, 0, 7); g.fillStyle = '#e9dcc4'; g.fill(); g.strokeStyle = '#d3c1a2'; g.lineWidth = max(1, c * .04); g.stroke(); });
      /* 실밥은 가죽 결 위에 그린다 */
      if (R <= W * 60) {
        g.save();
        g.beginPath();
        g.arc(cx, by, R, 0, 7);
        g.clip();
        /* 붉은 실밥: 가운데를 지나는 솔기 */
        const Y = d => cy - d * d * U / .11;
        if (z < 3) {
          pen.line(g, Array.from({length: 41}, (_, i) => { const d = mix(-.04, .04, i / 40); return [cx + d * U, Y(d)]; }), '#cdbfa6', max(1, .0006 * U));
          for (let i = -6; i < 6; i++) { const d = (i + .5) * .0062, X = cx + d * U, q = .0024 * U; pen.line(g, [[X - q * .7, Y(d) - q], [X, Y(d)], [X - q * .7, Y(d) + q]], '#c0392b', max(1, .0009 * U)); }
          /* 아래쪽 솔기 */
          if (z < 1.6) {
            const V = d => by * 2 - Y(d);
            pen.line(g, Array.from({length: 41}, (_, i) => { const d = mix(-.04, .04, i / 40); return [cx + d * U, V(d)]; }), '#cdbfa6', max(1, .0006 * U));
            for (let i = -6; i < 6; i++) { const d = (i + .5) * .0062, X = cx + d * U, q = .0024 * U; pen.line(g, [[X - q * .7, V(d) - q], [X, V(d)], [X - q * .7, V(d) + q]], '#c0392b', max(1, .0009 * U)); }
          }
        }
        g.restore();
      }
      /* 섬유: 굵은 것과 가는 것 */
      for (const [d, c1, c2, ang] of [[1.6e-5, '#dcc4a0', '#c7a97e', .35], [1.4e-7, '#d2b083', '#b48d5f', -.3]]) {
        const c = d * U, a = fade(c, 7, 30) * (1 - fade(c, H * 1.6, H * 5));
        if (a <= .01) continue;
        const n = min(40, ceil(max(W, H) / c) + 1);
        g.save();
        g.globalAlpha = a;
        g.fillStyle = c1;
        g.fillRect(x, y, W, H);
        g.translate(cx, cy);
        g.rotate(ang);
        for (let i = -n; i <= n; i++) {
          const p = Array.from({length: 17}, (_, j) => { const u = (j / 8 - 1) * W; return [u, i * c + sin(u / c * .5 + i * 1.7) * c * .16]; });
          pen.line(g, p, c2, c * .8);
          pen.line(g, p.map(([a1, b1]) => [a1, b1 - c * .14]), c1, c * .42);
        }
        g.restore();
      }
    } else {
      pen.fade(g, x, y, W, H, '#fdf3d6', '#fffbef');
      /* 결정 조각, 얇은 금박 */
      const R = .012 * U;
      if (R > W * 3) { pen.fade(g, x, y, W, H, k ? '#f2d684' : '#d9e0e5', k ? '#e3bd55' : '#bfc9d0'); } else {
        const P = [[-1, -.35], [-.4, -.8], [.55, -.75], [1, -.2], [.8, .6], [-.1, .85], [-.85, .5]].map(([a, b]) => [cx + a * R, cy + b * R]);
        pen.area(g, P, k ? '#e8c55f' : '#c3ccd3');
        [[0, 1], [2, 3], [4, 5]].forEach(([a, b], i) => pen.area(g, [[cx, cy], P[a], P[b]], ['rgba(255,255,255,.45)', 'rgba(255,255,255,.2)', 'rgba(40,50,60,.1)'][i]));
      }
    }
    /* 원자들. 가운데 원자의 핵이 화면 한가운데에 있다 */
    const c = o.d * U, a = fade(c, 9, 24);
    if (a > 0) {
      g.save();
      g.globalAlpha = a;
      const base = k === 1 ? '#f8e9bd' : k ? '#f3e2cd' : '#edf1f4';
      g.fillStyle = base;
      g.fillRect(x, y, W, H);
      if (c < W * 6) {
        const I = min(60, ceil(W / 2 / c) + 1), K = min(40, ceil(H / 2 / c / .87) + 1);
        for (let j = -K; j <= K; j++) for (let i = -I; i <= I; i++) {
          const X = cx + (i + (j & 1) / 2) * c + (c < 300 ? sin(t * 9 + i * 2 + j) * c * .015 : 0), Q = cy + j * c * .87;
          if (X < x - c || X > x + W + c || Q < y - c || Q > y + H + c) continue;
          if (c < W * .28) { g.globalAlpha = a * (1 - fade(c, W * .12, W * .28) * .7); atom(g, X, Q, c * .49, o.c); g.globalAlpha = a; }
          if (c > W * .12) { const s = g.createRadialGradient(X, Q, 0, X, Q, c * .5); s.addColorStop(0, o.c); s.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = a * fade(c, W * .12, W * .28) * (1 - fade(c, W, W * 6) * .8); pen.dot(g, X, Q, c * .5, s); g.globalAlpha = a; }
        }
      }
      /* 원자핵 */
      const nR = o.nuc / 2 * U;
      if (nR > .3) {
        if (nR < 9) pen.dot(g, cx, cy, max(small ? 2 : 3, nR), '#b8433a');
        else {
          const r = nR * 1.05 / sqrt(o.n) * 1.2, f1 = fade(r, W * .4, W * 3);
          /* 가운데 양성자 속으로 들어간다 */
          if (f1 < 1) for (const [a1, b1, q] of NUC.filter((_, i) => i < o.n)) { const X = cx + a1 * nR * (44 / o.n) ** .5 * .9 - NUC[0][0] * nR, Q = cy + b1 * nR * (44 / o.n) ** .5 * .9 - NUC[0][1] * nR; if (abs(X - cx) < W + r && abs(Q - cy) < H + r) pen.ball(g, X, Q, r, q ? '#c8553d' : '#8a97a3'); }
          if (f1 > 0) { g.globalAlpha = f1; pen.fade(g, x, y, W, H, '#fbeee4', '#fdf6ee'); g.globalAlpha = a; }
        }
      }
      g.restore();
    }
    /* 텅 빈 곳에서도 확대되는 느낌: 번져 나가는 고리 */
    if (z > 15.2) for (let i = 0; i < 4; i++) { const u = z - floor(z) + i - 2, r = W * 10 ** u * .3; if (r > 6 && r < W) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = `rgba(190,140,100,${.3 * (1 - r / W)})`; g.lineWidth = 2; g.stroke(); } }
  };
  const zoom = {
    k: '야구공의 물결', nick: '야구공의 물결',
    s: {k: 2, z: 0}, b: {k: 0, z: 9}, act: 'z', cols: '1.15fr 1.1fr 1.05fr 1.1fr',
    n: {
      k: {i: 1, at: [0, 0], n: '날아가는 것', opts: ['전자', '알파', '공'], c: MASS},
      z: {i: 1, at: [0, 1], n: '10배씩 확대한 횟수', u: '번', min: 0, max: 35, step: 1, c: SPEED, tag: () => ''},
      p: {at: [1, 0], n: '운동량', un: s => ['× 10⁻²⁴ kg·m/s', '× 10⁻¹⁹ kg·m/s', 'kg·m/s'][s.k], c: MOM, t: MOMT, plain: 1, f: s => OBJ[s.k].p, fmt: (x, s) => ['5.4', '1.0', '5.9'][s.k], tag: () => '', e: s => ['100 eV로 쏜 전자', '5 MeV, 전자의 약 2만 배', `시속 146 km, 전자의 ${ten(24)}배`][s.k]},
      L: {at: [2, 0], n: '파장', un: s => (s.k ? 'm' : 'nm'), c: WAVE, plain: 1, f: s => OBJ[s.k].L, fmt: (x, s) => ['0.12', '6.4 × 10⁻¹⁵', '1.1 × 10⁻³⁴'][s.k], tag: () => '', e: s => `6.6 × 10<sup>−34</sup> ÷ ${tint(MOMT, OBJ[s.k].p > .1 ? num(OBJ[s.k].p, 1) : `(${sci(OBJ[s.k].p)})`)}`},
      N: {at: [3, .5], n: '화면에 담긴 물결', u: '개', c: WAVE, plain: 1, f: count, fmt: x => (x > 1000 ? '1000 이상' : x < .1 ? '0.1 미만' : num(x, x < 20 ? 1 : 0)), tag: s => (seen(s) ? '보여요' : ''), e: s => `${tint(SPEED, s.z ? ten(-round(s.z)) + ' m' : '1 m')} ÷ ${tint(WAVE, sci(OBJ[s.k].L) + ' m')}`},
    },
    l: [['k', 'p'], ['p', 'L', '클수록 짧아요'], ['L', 'N'], ['z', 'N']],
    claim({s}) {
      const o = OBJ[s.k];
      if (seen(s)) return [`전자의 물결은<br>원자만 해요`, `알파 입자의 물결은<br>원자핵만 해요`, '야구공의 물결은<br>이만큼 확대해야 보여요'][s.k];
      return count(s) > 1 ? `아직 너무 촘촘해서<br>${o.name}의 물결이 안 보여요` : '너무 크게 확대해서<br>물결 하나도 다 못 담아요';
    },
    enter(m, st) { const q = m.mem; q.t = q.t || 0; if (q.z == null || st.jump || still) q.z = m.s.z; q.k = m.s.k; },
    steps: [
      {
        k: '해 보기', h: '야구공의 물결이 보일 때까지<br>확대해 보세요', p: '날아가는 야구공에도 물결이 있을까요? 아래 자의 손잡이를 오른쪽으로 끌면 10배씩 확대돼요.',
        s: {k: 2, z: 0}, show: [], ui: {kn: 1, hint: 1}, need: m => m.s.z >= 32.5 && m.s.z <= 34 && abs(m.mem.z - m.s.z) < .3,
        a: {h: '10배씩 서른세 번 확대해야<br>비로소 보여요', p: `야구공에도 물결이 있어요. 하지만 파장이 1.1 × ${ten(-34)} m라서, 원자핵보다도 ${ten(19)}배 넘게 짧아요.`, show: ['L', 'N'], ui: {kn: 1, all: 1}},
        go: '왜 이렇게 짧을까요?',
      },
      {
        k: '까닭', h: `야구공의 운동량은<br>전자의 ${ten(24)}배예요`, p: `파장은 h ÷ 운동량이에요. h가 6.6 × ${ten(-34)} J·s로 아주 작아서, 조금만 무거워도 파장이 터무니없이 짧아져요.`,
        s: {k: 2, z: 33}, act: 'k', show: ['p', 'L'], lit: ['k', 'p', 'L'], ui: {all: 1},
      },
      {
        k: '전자', h: '전자의 물결은<br>원자만 해요', p: '100 eV로 쏜 전자의 파장은 0.12 nm예요. 그래서 원자가 늘어선 결정에 쏘면 물결처럼 휘고 겹쳐요. 양성자, 중성자, 분자에서도 이런 파동성이 확인됐어요.',
        s: {k: 0, z: 9}, act: 'k', show: ['p', 'L', 'N'], ui: {all: 1},
      },
      {
        k: '틈', h: '물결만 한 틈을 만나야<br>휘는 것이 보여요', p: '전자는 원자 사이를 지나며 넓게 퍼져요. 야구공은 물결만 한 틈이 어디에도 없어서 곧게 날아가요. 그래서 야구공의 파동성은 볼 수 없어요.',
        s: {k: 0, z: 9}, show: ['L'], keep: 1, lit: ['L'], ui: {gap: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => zoom.claim(m), p: '물결이 보일 때까지 확대해 보세요. 알파는 5 MeV로 나온 알파 입자(헬륨 원자핵)예요. 그 물결은 어디쯤에서 보일까요?', s: {k: 1, z: 9}, ui: {kn: 1, all: 1}},
      {
        k: '문제', tasks: [
          {
            h: '알파 입자의 물결은<br>어디까지 확대해야 보일까요?', p: `운동량은 1.0 × ${ten(-19)} kg·m/s, h는 6.6 × ${ten(-34)} J·s예요. 물결이 한 개에서 스무 개쯤 담기게 맞춰 보세요.`,
            s: {k: 1, z: 6}, show: [], fix: ['k'], ui: {kn: 1, q: 1}, btn: '여기예요', ok: m => count(m.s) > .9 && count(m.s) < 30, after: {q: 0, all: 1},
            yes: '맞았어요. 원자핵이 보이는 곳이에요', yp: `6.6 × ${ten(-34)} ÷ (1.0 × ${ten(-19)}) = 6.4 × ${ten(-15)} m쯤이에요. 원자핵만 한 물결이라 원자핵을 살피기에 알맞아요.`,
            no: ({s}) => (count(s) > 1 ? '아직 물결이 너무 촘촘해서 안 보여요. h를 운동량으로 나누어 파장을 먼저 어림해 보세요.' : '너무 크게 확대했어요. 물결 하나도 다 담기지 않아요.'),
          },
          {
            h: '날아가는 야구공의 파동성은<br>왜 관측되지 않을까요?', p: '야구공은 0.145 kg이고 시속 146 km로 날아가요.',
            s: {k: 2, z: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {all: 1}, ask: ['물결이 없어서', '파장이 너무 짧아서', '너무 느려서'], ok: 1,
            yes: '맞았어요. 파장이 너무 짧아요', yp: `파장이 1.1 × ${ten(-34)} m라서 이만한 틈이나 장애물이 없어요. 모든 물체는 물결을 가지지만, 무거우면 드러나지 않아요.`,
            why: ['움직이는 것은 모두 물결을 가져요. 앞에서 끝까지 확대했을 때 무엇이 보였나요?', '', '느릴수록 운동량이 작아서 파장은 오히려 길어져요.'],
          },
          {
            h: '전자의 물결이 휘는 것을 보려면<br>무엇에 쏘아야 할까요?', p: '100 eV로 쏜 전자예요. 파장은 0.12 nm예요.',
            s: {k: 0, z: 9}, show: [], keep: 1, lit: [], fix: 1, ui: {q: 1, blank: 1}, after: {q: 0, blank: 0, all: 1}, ask: ['0.1 mm 폭의 틈', '원자가 늘어선 결정', '촘촘한 모기장'], ok: 1,
            yes: '맞았어요. 결정이에요', yp: '결정 속 원자 사이의 간격은 0.2 nm쯤이라 물결과 크기가 비슷해요. 그래서 전자가 휘고 겹쳐서 무늬를 만들어요.',
            why: ['0.1 mm는 이 물결보다 백만 배 가까이 넓어요. 물결이 거의 휘지 않고 지나가요.', '', '모기장 구멍은 1 mm쯤이에요. 물결보다 훨씬 넓어요.'],
          },
        ],
      },
    ],
    knobs(m) { const F = frame(m); return m.ui.kn ? [{id: 'z', x: place(m.s.z, F), y: F.ry, r: 60}] : []; },
    pull(m, id, x) { const F = frame(m); m.set({z: clamp(round((x - F.rx) / F.rw * 35), 0, 35)}, 'z'); },
    tick(m, e) {
      const q = m.mem, d = m.s.z - (q.z ?? m.s.z);
      q.t = (q.t || 0) + e;
      const v = max(5, abs(d) * 2.2) * e;
      q.z = abs(d) <= v || still ? m.s.z : q.z + Math.sign(d) * v;
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, F = frame(m), {x, y, W, H, rx, rw, ry} = F, q = m.mem, z = q.z ?? s.z, t = q.t || 0, o = OBJ[s.k];
      sky(g, w, h);
      if (ui.gap) return gap(g, w, h, m, t);
      g.save();
      g.shadowColor = 'rgba(110,80,20,.25)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 3;
      pen.box(g, x, y, W, H, small ? 10 : 16, '#fff');
      g.restore();
      g.save();
      g.beginPath();
      g.roundRect(x, y, W, H, small ? 10 : 16);
      g.clip();
      if (ui.blank) { pen.fade(g, x, y, W, H, '#fdf3d6', '#fffbef'); pen.text(g, '?', x + W / 2, y + H / 2, small ? 44 : 84, {c: '#c9ab55', w: 600, halo: 0}); } else world(g, F, z, s.k, t, small);
      /* 물결 */
      const L = o.L * W * 10 ** z;
      if (!ui.q && L > 3 && L < W * 30) {
        g.globalAlpha = clamp((L - 3) / 7, 0, 1) * clamp((W * 30 - L) / (W * 20), 0, 1);
        const a = H * .24, env = X => clamp((X - x) / (W * .1), 0, 1) * clamp((x + W - X) / (W * .1), 0, 1), sh = x + W / 2 + (t * (small ? 26 : 52)) % L;
        wave(g, x, x + W, y + H / 2, a, L, sh, 'rgba(255,255,255,.75)', small ? 7 : 11, env);
        wave(g, x, x + W, y + H / 2, a, L, sh, WAVE, small ? 4 : 6.5, env);
        g.globalAlpha = 1;
        if (L > (small ? 20 : 34) && L < W * .8 && !m.task) { const X = x + W / 2 - L / 2, Y = y + H / 2 - a - (small ? 8 : 14); pen.span(g, X, Y, X + L, Y, WAVE, small ? 2.4 : 3.2, small ? 4 : 7); power(g, `${sci(o.L)} m`, x + W / 2, Y - (small ? 14 : 22), fs, {c: WAVE, chip: w}); }
      }
      g.restore();
      const T = ui.blank ? '' : L > 3 && !ui.q && L < W * 3 ? (s.k === 2 ? '야구공의 물결' : '') : what(z, s.k);
      if (T) pen.chip(g, T, x + (small ? 8 : 14), y + (small ? 17 : 26), fs, {al: 'left'});
      if (ui.hint && z > 15.5 && L < 3) pen.text(g, z < 24 ? '아직도 안 보여요' : '조금만 더', x + W / 2, y + H / 2, small ? 18 : 28, {c: '#9a7a4a', w: 600, halo: 0});
      /* 크기의 자: 한 칸에 10배 */
      const px = small ? 12 : 14, X = v => place(v, F);
      pen.line(g, [[rx, ry], [rx + rw, ry]], '#c9b57c', small ? 4 : 6);
      for (let i = 0; i <= 35; i++) if (!small || i % 5 === 0) pen.line(g, [[X(i), ry - (i % 5 ? 4 : 8)], [X(i), ry + (i % 5 ? 4 : 8)]], '#a9945a', i % 5 ? 1.2 : 2);
      const bg = {hc: '#fff7de', c: '#6b5a2c'};
      for (const [v, n] of [[1.1, '야구공'], [9.6, '원자'], [14.2, '원자핵']]) { pen.dot(g, X(v), ry, small ? 3.5 : 5, '#7d5600'); pen.text(g, n, X(v), ry + (small ? 19 : 25), px, bg); }
      power(g, `${ten(-35)} m`, X(35) + (small ? 6 : 14), ry + (small ? 19 : 25), px, {...bg, al: 'right', w: 500});
      if (!small) power(g, `${ten(-25)} m`, X(25), ry + 25, px, {...bg, w: 500});
      if (ui.all) OBJ.forEach((v, i) => {
        const a = X(-log10(v.L)), on = i === s.k, Y = ry - (small ? 7 : 10);
        pen.area(g, [[a, Y], [a - (small ? 5 : 7), Y - (small ? 8 : 11)], [a + (small ? 5 : 7), Y - (small ? 8 : 11)]], on ? WAVE : '#cfa6c9');
        const nm = small ? ['전자', '알파', '야구공'][i] : `${v.name}의 물결`;
        pen.text(g, nm, a + (i === 2 ? (small ? 8 : 12) : 0), Y - (small ? 15 : 21), px, {al: i === 2 ? 'right' : i ? 'left' : 'right', c: on ? WAVE : '#a06a99', w: on ? 600 : 500, hc: '#fff7de'});
      });
      if (ui.kn) pen.knob(g, X(s.z), ry, SPEED, 'x', m.hot === 'z' || m.hold === 'z', small ? 12 : 14);
      else if (!ui.blank) pen.dot(g, X(z), ry, small ? 6 : 8, SPEED);
    },
  };
  /* 원자 사이를 지나는 전자와 문을 지나는 야구공 */
  const gap = (g, w, h, m, t) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 8 : 10), W = (w - x0 - (small ? 16 : 40)) / 2, y = A.y0 + (small ? 8 : 12), H = h - y - (small ? 12 : 26);
    [0, 1].forEach(i => {
      const x = x0 + i * (W + (small ? 8 : 16)), cy = y + H * .53, wx = x + W * .36, L = small ? 13 : 26;
      pen.box(g, x, y, W, H, small ? 10 : 16, '#fffdf6');
      g.save();
      g.beginPath();
      g.roundRect(x, y, W, H, small ? 10 : 16);
      g.clip();
      if (!i) {
        const R = L * .95, sh = t * (small ? 16 : 32) % L;
        for (let X = wx - L + sh; X > x - L; X -= L) if (X < wx - 2) pen.line(g, [[X, y + H * .24], [X, y + H * .82]], 'rgba(160,58,148,.6)', small ? 2.4 : 4);
        for (let r = sh; r < W * .8; r += L) {
          if (r < 3) continue;
          g.beginPath();
          g.arc(wx, cy, r, -1.25, 1.25);
          g.strokeStyle = `rgba(160,58,148,${.75 * (1 - r / (W * .85))})`;
          g.lineWidth = small ? 2.4 : 4;
          g.stroke();
        }
        for (let k = -8; k <= 8; k++) if (k) atom(g, wx, cy + (k - Math.sign(k) * .5) * R * 1.75 + Math.sign(k) * R * .45, R * .86, '#b9c3cb');
      } else {
        const gapH = H * .2, u = (t * .42) % 1.25, X = x + W * u;
        for (const z of [-1, 1]) { const a = z < 0 ? y : cy + gapH, b = z < 0 ? cy - gapH : y + H; pen.box(g, wx - (small ? 5 : 9), a, small ? 10 : 18, b - a, 2, '#c9a878'); }
        pen.line(g, [[x, cy], [x + W, cy]], 'rgba(90,104,118,.45)', small ? 1.6 : 2.4, [6, 6]);
        const r = small ? 11 : 21, s = g.createRadialGradient(X - r * .35, cy - r * .4, 1, X, cy, r);
        s.addColorStop(0, '#fff');
        s.addColorStop(.7, '#f3ebdc');
        s.addColorStop(1, '#cdbfa6');
        pen.dot(g, X, cy, r, s);
        for (const z of [-1, 1]) { g.beginPath(); g.arc(X + z * r * 1.15, cy, r * .85, z > 0 ? 2.3 : -.85, z > 0 ? 4 : .85); g.strokeStyle = '#c0392b'; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); }
      }
      g.restore();
      pen.text(g, i ? '야구공은 곧게' : '전자는 넓게', x + W * .7, y + (small ? 17 : 30), fs, {halo: 4, hc: '#fffdf6', c: i ? C.ink : WAVE, w: 600});
    });
  };

  Flow.add('III2-06', {parts: [electron, zoom]});
})();
