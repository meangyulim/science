/* A2-09 열역학 제1법칙: 데운 기체, 누른 기체. 계산은 A2-09-model.js
   처음 27 °C, 1×10⁵ Pa, 5 L 인 단원자 이상 기체: PV = 500 J, 분자를 1 °C 올리는 데 2.5 J */
(() => {
  'use strict';
  const {C, pen, num, times, tint, clamp, mix, still} = Flow, M = window.A2_09;
  const {min, max, abs, round, sqrt, PI, sin, cos, log, sign} = Math;
  const HEAT = C.orange, HEATT = C.orangeT, MOL = C.plum, WORK = C.blue;
  const P1 = 1e5, V1 = 5e-3, J = t => num(t) + ' J';

  /* 온도가 오른 만큼 파랑 → 자주 → 주황 */
  const heat = T => {
    const a = [58, 118, 205], k = clamp(T / 245, 0, 1);
    const [p, q, z] = T < 0 ? [a, [28, 58, 128], clamp(-T / 100, 0, 1)] : k < .5 ? [a, [178, 84, 156], k * 2] : [[178, 84, 156], [224, 84, 30], k * 2 - 1];
    return `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], z))).join()})`;
  };
  const crowd = () => Array.from({length: 34}, (_, i) => ({x: i * .7549 % 1, y: i * .5698 % 1, a: i * 2.399, f: 0}));
  /* 분자 움직이기. up 은 피스톤이 내려오는 중인지(부딪힌 분자가 반짝인다) */
  const fly = (L, e, T, W, H, small, up) => L.forEach(p => {
    const v = (small ? 46 : 84) * (max(60, 300 + T) / 300) ** .8;
    p.x += cos(p.a) * v * e / W;
    p.y += sin(p.a) * v * e / H;
    p.f = max(0, p.f - e * 1.6);
    if (p.x < 0 || p.x > 1) { p.a = PI - p.a; p.x = clamp(p.x, 0, 1); }
    if (p.y < 0 || p.y > 1) { if (p.y < 0 && up) p.f = 1; p.a = -p.a; p.y = clamp(p.y, 0, 1); }
  });
  const room = (g, w, h, small) => {
    const f = h - (small ? 20 : 26);
    pen.fade(g, 0, 0, w, h, '#fde4d6', '#fff7f1');
    g.fillStyle = '#e9cdbb';
    g.fillRect(0, f, w, h);
    g.fillStyle = '#d9b7a1';
    g.fillRect(0, f, w, 3);
    return f;
  };
  /* 통 속의 기체: 가운데 x, 폭 cw, 위 top 에서 바닥 yb 까지 */
  const gas = (g, L, x, cw, top, yb, T, small) => {
    const r = small ? 3.4 : 5.6, t = clamp(T / 330, 0, 1), c = heat(T);
    pen.fade(g, x - cw / 2, top, cw, yb - top, `rgba(${round(mix(226, 255, t))},${round(mix(238, 226, t))},${round(mix(250, 206, t))},.95)`,
      `rgba(${round(mix(210, 255, t))},${round(mix(228, 205, t))},${round(mix(246, 176, t))},.95)`);
    g.save();
    g.beginPath();
    g.rect(x - cw / 2, top, cw, yb - top);
    g.clip();
    (L || []).slice(0, small ? 22 : 34).forEach(p => {
      const a = x - cw / 2 + r + p.x * (cw - r * 2), b = top + r + p.y * (yb - top - r * 2), z = (small ? 5 : 9) * (max(60, 300 + T) / 300) ** 2 * (1 + p.f);
      pen.line(g, [[a - cos(p.a) * z, b - sin(p.a) * z], [a, b]], c.replace('rgb', 'rgba').replace(')', ',.35)'), r * 1.1);
      if (p.f) pen.dot(g, a, b, r * (1 + p.f * .9), `rgba(255,214,90,${p.f * .8})`);
      pen.ball(g, a, b, r, c);
    });
    g.restore();
  };
  const steel = (g, y, h) => { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#c3ced7'); s.addColorStop(1, '#7e8c98'); return s; };
  const degree = (g, x, y, T, m, hide) => pen.chip(g, hide ? '? °C' : `${num(27 + T)} °C`, x, y, m.fs + (m.small ? 0 : 3), {c: T > 1 ? '#a8321f' : '#3b5a86', bg: 'rgba(255,255,255,.94)'});

  /* 압력–부피 그래프 판: b 는 그래프 자리, top 은 압력 끝(10⁵ Pa) */
  const chart = (g, b, m, top, tx, ty) => {
    const {small} = m, px = small ? 12 : 14, X = v => b.x + b.w * v / 8.6, Y = p => b.y + b.h * (1 - p / top);
    pen.box(g, b.x - (small ? 26 : 46), b.y - (small ? 22 : 38), b.w + (small ? 34 : 64), b.h + (small ? 44 : 76), 12, 'rgba(255,255,255,.88)');
    const o = {halo: 0, c: C.soft};
    ty.forEach(p => { pen.line(g, [[X(0), Y(p)], [X(8.6), Y(p)]], '#e6ebef', 1.4); pen.text(g, p, X(0) - 7, Y(p), px, {...o, al: 'right'}); });
    pen.line(g, [[X(0), b.y - 4], [X(0), Y(0)], [X(8.6), Y(0)]], '#8b97a2', 2);
    tx.forEach(v => { pen.line(g, [[X(v), Y(0)], [X(v), Y(0) + 5]], '#8b97a2', 1.6); pen.text(g, v, X(v), Y(0) + (small ? 11 : 16), px, o); });
    pen.text(g, small ? '압력' : '압력 (10⁵ Pa)', X(0) - (small ? 20 : 34), b.y - (small ? 13 : 22), px, {...o, al: 'left'});
    pen.text(g, '부피 (L)', X(8.6) + (small ? 4 : 10), Y(0) + (small ? 11 : 16), px, {...o, al: 'right'});
    return {X, Y};
  };

  /* ── 1. 데우기: 피스톤이 움직이는 통과 고정한 통 ── */
  const go = (Q, lock) => (lock ? M.isochoric(P1, V1, Q) : M.isobaric(P1, V1, Q));
  const U = (Q, k) => go(Q, k).dU, W = (Q, k) => go(Q, k).W, DT = (Q, k) => U(Q, k) / 2.5, DV = (Q, k) => go(Q, k).dV * 1e3;
  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 4), B = w - (small ? 6 : 24) - X, cw = small ? 84 : min(172, B * .215), yb = h - (small ? 58 : 76);
    return {X, B, cw, yb, kL: (yb - A.y0 - (small ? 34 : 58)) / 8.4, cx: [X + B * (small ? .27 : .262), X + B * (small ? .76 : .772)], kJ: (yb - A.y0 - (small ? 40 : 66)) / 860};
  };
  const flame = (g, x, y, s, t) => {
    [[1, '#f0862b'], [.62, '#ffcf4a']].forEach(([k, c], i) => {
      const H = 46 * s * k * (1 + .08 * sin(t * 17 + i * 2 + x)), W = 15 * s * k;
      g.beginPath();
      g.moveTo(x - W, y);
      g.bezierCurveTo(x - W * 1.3, y - H * .45, x - W * .2, y - H * .6, x + W * .1 * sin(t * 9 + x), y - H);
      g.bezierCurveTo(x + W * .4, y - H * .6, x + W * 1.3, y - H * .4, x + W, y);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    });
  };
  const wd = f => s => max(4, abs(f(s)) * .04);
  const warm = {
    k: '데우기', nick: '데운 기체', s: {Q: 500, lock: 0}, b: {Q: 500, lock: 0}, act: 'Q', fork: 'Q', cols: '1fr 1.1fr 1.1fr', flow: 1,
    n: {
      Q: {i: 1, at: [0, 0], n: '준 열', u: 'J', min: 0, max: 800, step: 50, c: HEAT, t: HEATT},
      lock: {i: 1, at: [0, 1], n: '피스톤', opts: ['움직이게', '고정'], c: C.ink},
      U: {at: [1, 0], n: '분자를 빠르게 한 몫', u: 'J', c: MOL, f: s => U(s.Q, s.lock), e: s => `${tint(HEATT, J(s.Q))} − ${tint(WORK, J(W(s.Q, s.lock)))}`},
      W: {at: [1, 1], n: '피스톤을 민 몫', u: 'J', c: WORK, f: s => W(s.Q, s.lock), e: s => (s.lock ? '움직이지 않아서 0' : `10<sup>5</sup> Pa × ${num(DV(s.Q, 0) / 1000, 4)} m³`)},
      T: {at: [2, 0], n: '올라간 온도', u: '°C', c: MOL, f: s => DT(s.Q, s.lock), e: s => `${tint(MOL, J(U(s.Q, s.lock)))} ÷ 2.5 J/°C`},
      V: {at: [2, 1], n: '늘어난 부피', u: 'L', d: 1, c: WORK, f: s => DV(s.Q, s.lock), e: s => (s.lock ? '고정해서 그대로' : `${tint(WORK, J(W(s.Q, 0)))} ÷ 10<sup>5</sup> Pa`)},
    },
    l: [
      ['Q', 'U', '두 갈래로 나뉘어요', wd(s => U(s.Q, s.lock))],
      ['Q', 'W', '', wd(s => W(s.Q, s.lock))],
      ['lock', 'W'],
      ['U', 'T', '빨라진 만큼', wd(s => U(s.Q, s.lock))],
      ['W', 'V', '민 만큼', wd(s => W(s.Q, s.lock))],
    ],
    claim: ({s}) => (s.lock ? `고정하면 ${J(s.Q)}이<br>모두 분자에게 가요` : `${J(s.Q)} 가운데 ${J(W(s.Q, 0))}은<br>피스톤을 미는 데 썼어요`),
    enter(m, st) {
      const q = m.mem;
      q.q = (st.ui && st.ui.cold) || st.again ? 0 : q.q ?? 0;
      q.p = q.p || [crowd(), crowd()];
    },
    steps: [
      {
        k: '예상', h: '똑같이 열 500 J을 주면<br>어느 쪽이 더 뜨거워질까요?', p: '두 통에는 같은 기체가 똑같이 들어 있어요. 왼쪽 피스톤은 위로 움직이고, 오른쪽은 고정했어요.',
        s: {Q: 500, lock: 0}, show: [], ui: {cold: 1, both: 1}, ask: ['움직이는 쪽', '고정한 쪽', '똑같다'], ok: 1,
        a: {
          h: '고정한 쪽이<br>더 뜨거워졌어요', show: ['T'], ui: {both: 1}, enter: m => { m.mem.q = 0; },
          p: ['똑같이 500 J을 줬는데 움직이는 쪽은 120 °C, 고정한 쪽은 200 °C 올랐어요.', '맞아요. 움직이는 쪽은 120 °C, 고정한 쪽은 200 °C 올랐어요.', '같은 열을 줬으니 같을 것 같지요. 그런데 120 °C와 200 °C로 달라요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '분자', h: '받은 열은<br>분자를 빠르게 해요', p: '분자가 빨라지는 것이 곧 온도가 오르는 것이에요. 이만큼을 <b>내부 에너지 증가 ΔU</b>라고 해요.',
        s: {Q: 500, lock: 0}, show: ['U', 'T'], lit: ['Q', 'U', 'T'], ui: {bookU: 1}, again: 1,
      },
      {
        k: '피스톤', h: '피스톤을 미는 데도<br>에너지를 써요', p: '기체가 추를 들어 올리느라 200 J을 썼어요. 이만큼은 온도를 올리지 못해요. 기체가 <b>한 일 W</b>이고, 그래프에서는 압력 × 늘어난 부피인 <b>넓이</b>예요.',
        s: {Q: 500, lock: 0}, show: ['U', 'T', 'W', 'V'], lit: ['Q', 'W', 'V'], ui: {bookW: 1, pv: 1}, again: 1,
      },
      {
        k: '더하기', h: m => `${J(m.s.Q)} = ${J(U(m.s.Q, m.s.lock))} + ${J(W(m.s.Q, m.s.lock))}`, p: '받은 열은 사라지지 않고 두 갈래로 나뉠 뿐이에요. 이것이 열역학 제1법칙, <b>Q = ΔU + W</b>예요.',
        s: {Q: 500, lock: 0}, ui: {book: 1},
      },
      {
        k: '고정하면', h: '고정하면 밀 일이 없어서<br>500 J이 모두 분자에게', p: '나갈 갈래가 하나 막혔어요. 그래서 고정한 쪽이 더 뜨거워요.',
        s: {Q: 500, lock: 1}, act: 'lock', ui: {book: 1, both: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => warm.claim(m), p: '준 열을 바꾸고, 피스톤을 고정했다가 풀어 보세요. 통을 눌러도 바뀌어요.', ui: {book: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '고정한 통에 300 J을 줬어요.<br>왼쪽도 똑같이 데워 보세요', p: '움직이는 쪽에는 열을 얼마나 줘야 온도가 같아질까요? 준 열을 맞추고 확인을 눌러 보세요.',
            s: {Q: 300, lock: 0}, show: [], fix: ['lock'], ui: {q2: 300, both: 1, hide: 1}, btn: '확인', ok: m => m.s.Q === 500, after: {hide: 0, book: 1},
            yes: '맞았어요. 500 J을 줘야 해요', yp: '움직이는 쪽은 500 J 가운데 200 J을 피스톤에 쓰고, 분자에게 300 J을 줘요. 그래야 똑같이 120 °C 올라요.',
            no: ({s}) => (s.Q < 500 ? `${J(s.Q)}이면 분자 몫은 ${J(U(s.Q, 0))}이라 300 J보다 적어요. 피스톤에 쓰는 몫까지 더해 보세요.` : `${J(s.Q)}이면 분자 몫이 ${J(U(s.Q, 0))}이라 더 뜨거워져요.`),
          },
          {
            h: '기체가 2 × 10⁵ Pa에서<br>3 L 늘어났어요', p: '늘어나는 동안 압력은 그대로예요. 기체가 한 일은 얼마일까요? 1 L는 10⁻³ m³예요.',
            s: {Q: 500, lock: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {quiz: 1, bookW: 1, pv: 1}, after: {quiz: 2}, ask: ['200 J', '600 J', '6 J', '6 × 10⁵ J'], ok: 1,
            yes: '맞았어요. 600 J이에요', yp: '2 × 10⁵ Pa × 3 × 10⁻³ m³ = 600 J. 그래프에서는 높이가 2, 너비가 3인 직사각형의 넓이예요.',
            why: ['압력이 10⁵ Pa이고 2 L 늘었을 때의 값이에요. 이번 압력과 부피로 다시 곱해 보세요.', '', '10⁵이 빠졌어요. 압력은 2가 아니라 2 × 10⁵ Pa이에요.', '부피를 L 그대로 곱했어요. 3 L는 3 × 10⁻³ m³예요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = geo(m); return m.ui.k ? [0, 1].map(i => ({id: 'c' + i, x: G.cx[i], y: (m.A.y0 + G.yb) / 2, w: G.cw * .7, h: (G.yb - m.A.y0) / 2})) : []; },
    grab: (m, id) => m.set({lock: +id[1]}, 'lock'),
    tick(m, e) {
      const q = m.mem, Q = m.ui.cold ? 0 : m.s.Q;
      q.q ??= 0;
      const d = Q - q.q, v = (m.hold || abs(d) < 200 ? 900 : 330) * e;
      q.fire = d > 1;
      q.q = abs(d) <= v || still ? Q : q.q + sign(d) * v;
      q.t = (q.t || 0) + e;
      if (q.p && q.gw) q.p.forEach((L, i) => { const z = m.ui.q2 && i ? m.ui.q2 : q.q; fly(L, e, DT(z, i), q.gw, (5 + DV(z, i)) * q.kL, m.small); });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {cw, yb, kL, cx, kJ} = G, q = m.mem, fs = m.fs, fl = room(g, w, h, small), wl = small ? 4 : 7, quiz = ui.quiz;
      Object.assign(q, {gw: cw - (small ? 7 : 11), kL, q: q.q ?? 0});
      for (const i of ui.pv ? [0] : [0, 1]) {
        const X = cx[i], Q = i && ui.q2 ? ui.q2 : q.q, T = DT(Q, i), V = 5 + DV(Q, i), top = yb - V * kL, sel = ui.both || i === s.lock;
        g.save();
        if (!sel) g.globalAlpha = .42;
        pen.box(g, X - cw / 2 - wl - 4, yb + wl - 1, cw + wl * 2 + 8, small ? 5 : 7, 3, '#8b98a3');
        for (const z of [-1, 1]) pen.box(g, X + z * (cw / 2 - 4) - 3, yb + wl, 6, fl - yb - wl, 2, '#8b98a3');
        pen.box(g, X - (small ? 12 : 18), fl - (small ? 8 : 12), small ? 24 : 36, small ? 9 : 13, 3, '#5d6a76');
        if (q.fire && !(i && ui.q2)) for (const z of small ? [0] : [-.5, .5]) flame(g, X + z * 22, fl - (small ? 8 : 12), small ? .55 : .72, q.t);
        gas(g, q.p && q.p[i], X, cw, top, yb, T, small);
        const yi = yb - 5 * kL, yt = yb - 8.4 * kL, ph = small ? 9 : 15;
        if (!i && V > 5.05) pen.line(g, [[X - cw / 2, yi], [X + cw / 2, yi]], 'rgba(60,75,90,.55)', 2, [6, 5]);
        for (const z of [-1, 1]) pen.box(g, X + z * (cw / 2 + wl / 2) - wl / 2, yt, wl, yb - yt + wl, 2, '#b7c4ce');
        pen.box(g, X - cw / 2 - wl, yb, cw + wl * 2, wl, 2, '#b7c4ce');
        pen.box(g, X - cw / 2 + 1, top - ph, cw - 2, ph, 3, steel(g, top - ph, ph));
        if (i) {
          for (const z of [-1, 1]) pen.box(g, X + z * (cw / 2 + wl) - (small ? 8 : 13), top - ph * .86, small ? 16 : 26, ph * .72, 3, '#a5372c');
          pen.text(g, '고정', X, top - ph - (small ? 11 : 16), fs - 1, {c: '#8e2c22', w: 600});
        } else {
          const bw = small ? 34 : 58, bh = small ? 17 : 27;
          pen.box(g, X - bw / 2, top - ph - bh, bw, bh, 4, '#4f5d69');
          pen.text(g, '추', X, top - ph - bh / 2 + 1, small ? 13 : 15, {c: '#fff', halo: 0});
        }
        if (!i && V > 5.2 && (ui.bookW || ui.book) && !small) pen.arrow(g, X - cw / 2 - 26, yi, X - cw / 2 - 26, top, WORK, 5);
        if (!quiz) degree(g, X, yb - (small ? 16 : 22), T, m, ui.hide && !i);
        /* 장부: 받은 열이 나뉜 막대 */
        if (!quiz && (((ui.book || ui.bookU || ui.bookW) && sel) || (ui.both && !ui.cold && !ui.hide))) {
          const x = X + cw / 2 + wl + (small ? 8 : 20), bw = small ? 16 : 30, u = U(Q, i) * kJ, z = W(Q, i) * kJ, a = !ui.bookW, b = !ui.bookU;
          pen.box(g, x, yb - u, bw, u, 3, a ? MOL : '#dcc3d8');
          if (z > 1) pen.box(g, x, yb - u - z - 1.5, bw, z, 3, b ? WORK : '#c5d2ea');
          if (!small) {
            const t = (T, y, c, W) => pen.text(g, T, x + bw + 8, y, W ? 16 : 14, {al: 'left', c, w: W || 500});
            if (u > 16 && a) t(J(U(Q, i)), yb - u / 2, MOL, 600);
            if (z > 14 && b) t(J(W(Q, i)), yb - u - z / 2, WORK, 600);
            if (u > 34 && a && ui.book) t('분자', yb - u / 2 + 20, MOL);
            if (z > 34 && b && ui.book) t('피스톤', yb - u - z / 2 + 20, WORK);
          }
        }
        g.restore();
        if (!small && !quiz) pen.text(g, i ? '고정한 피스톤' : '움직이는 피스톤', X, h - 12.5, 15, {halo: 0, c: sel ? C.ink : '#8d7566', w: sel && !ui.both ? 600 : 500});
      }
      /* 압력 × 늘어난 부피 = 넓이 */
      if (ui.pv) {
        const x = cx[0] + cw / 2 + wl + (small ? 62 : 170), y = m.A.y0 + (small ? 26 : 54), b = {x, y, w: w - (small ? 18 : 50) - x, h: yb - y - (small ? 2 : 14)};
        const K = chart(g, b, m, quiz ? 3.2 : 1.7, quiz ? [] : [5], quiz ? [2] : [1]), p = quiz ? 2 : 1, a = 5, z = quiz ? 8 : 5 + DV(q.q, 0);
        g.fillStyle = 'rgba(35,96,196,.2)';
        g.fillRect(K.X(a), K.Y(p), K.X(z) - K.X(a), K.Y(0) - K.Y(p));
        pen.line(g, [[K.X(a), K.Y(p)], [K.X(z), K.Y(p)]], WORK, small ? 4 : 5);
        pen.dot(g, K.X(a), K.Y(p), small ? 4 : 5.5, C.mute);
        pen.dot(g, K.X(z), K.Y(p), small ? 5 : 7, WORK);
        const mid = (K.X(a) + K.X(z)) / 2;
        if (z > 5.3) {
          pen.span(g, K.X(a) + 1, K.Y(0) - 8, K.X(z) - 1, K.Y(0) - 8, WORK, 2.4, 5);
          pen.text(g, `${num(z - a, z === 8 ? 0 : 1)} L`, mid, K.Y(0) - (small ? 20 : 26), fs - 1, {c: WORK, w: 600});
          if (!quiz || quiz === 2) pen.chip(g, quiz ? '600 J' : J(W(q.q, 0)), mid, K.Y(p) - (small ? 18 : 26), fs + 1, {c: WORK, W: w});
        }
      }
    },
  };

  /* ── 2. 누르기: 빠르게(열이 드나들지 못함) · 천천히(온도가 그대로) ── */
  const on = s => (s.way ? 500 * log(5 / s.V) : -M.adiabatic(P1, V1, s.V / 1e3).W);   // 기체가 받은 일
  const out = s => (s.way ? on(s) : 0), got = s => on(s) - out(s), rise = s => got(s) / 2.5;
  const press = (V, way) => (way ? 5 / V : M.adiabatic(P1, V1, V / 1e3).P2 / P1);
  const more = s => s.V > 5.001, J2 = v => num(abs(v));
  const gp = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 4), B = w - (small ? 6 : 24) - X, cw = small ? 84 : min(172, B * .22), yb = h - (small ? 36 : 54), rod = small ? 26 : 46;
    const x = X + B * (small ? .25 : .22), kL = (yb - A.y0 - rod - (small ? 26 : 44)) / 8.2, px = x + cw / 2 + (small ? 62 : 118), py = A.y0 + (small ? 26 : 48);
    return {x, cw, yb, rod, kL, ph: small ? 9 : 15, wl: small ? 5 : 9, plot: {x: px, y: py, w: w - (small ? 18 : 50) - px, h: yb - py - (small ? 14 : 26)}};
  };
  const squeeze = {
    k: '누르기', nick: '누른 기체', s: {V: 5, way: 0}, b: {V: 5, way: 0}, act: 'V', cols: '1.05fr 1fr 1.1fr .95fr', flow: 1,
    n: {
      V: {i: 1, at: [0, 0], n: '기체의 부피', u: 'L', min: 2, max: 8, step: .1, d: 1, x0: 2, c: C.ink},
      way: {i: 1, at: [0, 1], n: '누르는 빠르기', opts: ['빠르게', '천천히'], c: C.ink},
      W: {at: [1, 0], n: s => (more(s) ? '기체가 한 일' : '기체가 받은 일'), u: 'J', c: WORK, f: on, fmt: J2, e: s => (abs(on(s)) < 1 ? '' : `W = ${more(s) ? '' : '−'}${J2(on(s))} J`)},
      U: {at: [2, 0], n: s => (more(s) && !s.way ? '분자가 잃은 에너지' : '분자가 얻은 에너지'), u: 'J', c: MOL, f: got, fmt: J2, e: s => `${tint(WORK, J2(on(s)))} − ${tint(HEATT, J2(out(s)))}`},
      Q: {at: [2, 1], n: s => (more(s) ? '들어온 열' : '빠져나간 열'), u: 'J', c: HEAT, t: HEATT, f: out, fmt: J2, e: s => (s.way ? '온도가 같아질 때까지' : '드나들 틈이 없어서 0')},
      T: {
        at: [3, 0], n: '온도', u: '°C', c: MOL, f: s => 27 + rise(s), e: s => `27 ${rise(s) < 0 ? '−' : '+'} ${tint(MOL, J2(got(s)) + ' J')} ÷ 2.5`,
        tag: s => (abs(rise(s)) < .5 ? '그대로' : `${rise(s) > 0 ? '+' : '−'}${J2(rise(s))}`),
      },
    },
    l: [['V', 'W', '피스톤이 움직인 만큼', wd(on)], ['W', 'U', '나가지 못하면 분자에게', wd(got)], ['W', 'Q', '', wd(out)], ['way', 'Q'], ['U', 'T', '빨라진 만큼', wd(got)]],
    claim({s}) {
      if (abs(s.V - 5) < .05) return '손잡이를 끌어<br>눌렀다 당겨 보세요';
      if (s.way) return more(s) ? '쓴 만큼 열이 들어와서<br>온도가 그대로예요' : '받은 일이 모두 열로 나가서<br>온도가 그대로예요';
      return more(s) ? `${J2(on(s))} J을 써서<br>${J2(rise(s))} °C 차가워졌어요` : `${J2(on(s))} J을 받아서<br>${J2(rise(s))} °C 뜨거워졌어요`;
    },
    enter(m, st) {
      m.mem.p = m.mem.p || crowd();
      if (st.from) { m.s.V = st.from; m.s.way = st.s.way; m.to({V: st.s.V}, st.s.way ? 2600 : 900); }
    },
    steps: [
      {
        k: '예상', h: '열을 주지 않고 빠르게 누르면<br>온도는 어떻게 될까요?', p: '5 L인 기체를 절반인 2.5 L까지 눌러요. 먼저 골라 보세요.',
        s: {V: 5, way: 0}, show: [], fix: 1, ui: {}, ask: ['그대로다', '올라간다', '내려간다'], ok: 1,
        a: {
          h: '열을 주지 않았는데도<br>176 °C 올랐어요', s: {V: 2.5}, show: ['T'], ui: {move: 1},
          p: ['열을 주지 않았으니 그대로일 것 같지요. 그런데 누르는 힘이 기체에 에너지를 넣었어요.', '맞아요. 열 대신 누르는 힘이 기체에 에너지를 넣었어요.', '줄어드니까 식을 것 같지요. 그런데 누르는 힘이 기체에 에너지를 넣었어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '일', h: '다가오는 피스톤에 부딪힌 분자는<br>더 빨라져서 튀어나와요', p: '날아오는 공을 라켓으로 마주 치는 것과 같아요. 누르는 힘이 한 일 441 J이 모두 분자에게 갔어요. 열이 드나들지 않게 누르는 것을 <b>단열 압축</b>이라고 해요.',
        s: {V: 2.5, way: 0}, from: 5, show: ['W', 'U', 'T'], lit: ['V', 'W', 'U', 'T'], ui: {move: 1},
      },
      {
        k: '넓이', h: '받은 일은<br>곡선 아래의 넓이예요', p: '눌릴수록 압력이 커져서, 똑같이 눌러도 뒤로 갈수록 일이 더 들어요. 부피를 조금씩 줄이면서 <b>압력 × 줄어든 부피</b>를 모두 더하면 441 J이에요.',
        s: {V: 2.5, way: 0}, from: 5, show: ['W', 'U', 'T'], lit: ['V', 'W'], ui: {move: 1, slice: 1},
      },
      {
        k: '천천히', h: '천천히 누르면<br>열이 빠져나갈 틈이 있어요', p: '받은 일 347 J이 그대로 물로 나가요. 분자에게 남는 몫이 없어서 온도가 그대로예요. 이것을 <b>등온 압축</b>이라고 해요.',
        s: {V: 2.5, way: 1}, from: 5, act: 'V', lit: ['way', 'W', 'Q', 'U', 'T'], ui: {move: 1},
      },
      {
        k: '늘리기', h: '기체가 스스로 밀어내면<br>차가워져요', p: '이번에는 기체가 일을 해요. 들어오는 열이 없으니 분자가 가진 에너지를 써요. 하늘로 올라간 공기가 늘어나며 차가워져 구름이 되는 것도 이 때문이에요.',
        s: {V: 8, way: 0}, from: 5, ui: {move: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => squeeze.claim(m), p: '손잡이를 끌거나 아래 막대를 움직여 보세요. W는 언제나 기체가 한 일이라서, 눌리면 음수로 써요. <b>ΔU = Q − W</b>',
        s: {V: 3.5, way: 0}, ui: {move: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '얼음을 쓰지 않고<br>기체를 0 °C 아래로 식혀 보세요', p: '지금은 27 °C예요. 부피와 빠르기를 정하고 확인을 눌러 보세요.',
            s: {V: 5, way: 1}, show: [], ui: {k: 1, hide: 1, move: 1}, btn: '확인', ok: ({s}) => 27 + rise(s) < 0, after: {hide: 0}, yes: m => `맞았어요. ${num(27 + rise(m.s))} °C까지 식었어요`,
            yp: '빠르게 늘어나면 열이 들어올 틈이 없어요. 기체는 분자의 에너지를 써서 피스톤을 밀어내요.',
            no: ({s}) => (abs(s.V - 5) < .05 ? '아직 피스톤이 그대로예요. 눌러 볼까요, 당겨 볼까요?' : s.V < 5 ? '누르면 기체가 일을 받아요. 에너지를 쓰게 하려면 반대로 해 보세요.' : s.way ? '천천히 당기면 바깥에서 열이 들어와 온도가 그대로예요.' : `${num(27 + rise(s))} °C예요. 조금 더 당겨 보세요.`),
          },
          {
            h: '기체를 눌러 300 J의 일을 해 주는 동안<br>열 100 J이 빠져나갔어요', p: '기체의 내부 에너지는 얼마나 변했을까요? W는 기체가 한 일이라서, 눌리면 음수예요.',
            s: {V: 3.2, way: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {hide: 1, noplot: 1, sum: 1}, after: {sum: 2}, ask: ['200 J 늘었다', '400 J 늘었다', '200 J 줄었다', '100 J 줄었다'], ok: 0,
            yes: '맞았어요. 200 J 늘었어요', yp: 'Q = −100 J, W = −300 J이에요. <b>ΔU = Q − W = −100 + 300 = 200 J</b>',
            why: ['', '나간 열 100 J은 빼야 해요. 들어온 300 J에서 100 J이 나갔어요.', '눌리면서 받은 일은 기체의 에너지를 늘려요.', '눌리면서 받은 일 300 J도 함께 세어 보세요.'],
          },
          {
            h: '5 L에서 2.5 L까지 눌렀어요.<br>파란 넓이는 무엇일까요?', p: '부피가 줄어드는 쪽으로 갔어요.',
            s: {V: 2.5, way: 0}, show: [], fix: 1, ui: {move: 1, hide: 1, area: 1}, after: {hide: 0, area: 0}, ask: ['기체가 한 일', '기체가 받은 일', '기체가 받은 열', '올라간 온도'], ok: 1,
            yes: '맞았어요. 기체가 받은 일이에요', yp: '부피가 늘어나는 쪽으로 가면 기체가 한 일, 줄어드는 쪽으로 가면 받은 일이에요. 식에 넣을 때는 W = −441 J로 써요.',
            why: ['기체가 피스톤을 밀어낸 것이 아니라 밀렸어요. 줄어드는 쪽으로 갔는지 보세요.', '', '빠르게 눌러서 열은 드나들지 않았어요.', '압력에 부피를 곱하면 J이 돼요. 온도가 아니에요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = gp(m); return m.ui.k ? [{id: 'V', x: G.x, y: G.yb - m.s.V * G.kL - G.ph - G.rod, r: 44}] : []; },
    pull(m, id, x, y) { const G = gp(m); m.set({V: clamp(round((G.yb - y - G.ph - G.rod) / G.kL * 10) / 10, 2, 8)}, 'V'); },
    tick(m, e) {
      const q = m.mem, {V} = m.s, d = V - (q.V ?? V);
      q.V = V;
      q.dn = d < -1e-4 ? .25 : max(0, (q.dn || 0) - e);
      if (q.p && q.gw) fly(q.p, e, rise(m.s), q.gw, V * q.kL, m.small, q.dn > 0);
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = gp(m), {x, cw, yb, kL, ph, rod, wl} = G, q = m.mem, fs = m.fs, top = yb - s.V * kL, yi = yb - 5 * kL, yt = yb - 8.2 * kL, T = rise(s), sum = ui.sum;
      room(g, w, h, small);
      Object.assign(q, {gw: cw - (small ? 7 : 11), kL});
      /* 천천히: 물에 담근 통, 빠르게: 열이 드나들지 못하는 벽 */
      if (s.way) {
        const d = small ? 24 : 46, yw = yb - 7.6 * kL;
        pen.box(g, x - cw / 2 - d - 4, yw - 6, cw + d * 2 + 8, yb + wl + 10 - yw, 6, '#a9bccb');
        pen.fade(g, x - cw / 2 - d, yw, cw + d * 2, yb + wl - yw, '#cfe6f6', '#a9d0ea');
      }
      for (const z of [-1, 1]) pen.box(g, x + z * (cw / 2 + wl / 2) - wl / 2, yt, wl, yb - yt + wl, 2, s.way ? '#b7c4ce' : '#e8c98e');
      pen.box(g, x - cw / 2 - wl, yb, cw + wl * 2, wl, 2, s.way ? '#b7c4ce' : '#e8c98e');
      if (s.way) { g.fillStyle = '#f4f8fb'; g.fillRect(x - cw / 2, yt, cw, yb - yt); }
      gas(g, q.p, x, cw, top, yb, sum ? 60 : T, small);
      if (abs(s.V - 5) > .05 && !sum) {
        pen.line(g, [[x - cw / 2, yi], [x + cw / 2, yi]], 'rgba(60,75,90,.6)', 2, [6, 5]);
        if (ui.move && !small) pen.arrow(g, x - cw / 2 - (s.way ? 62 : 28), yi, x - cw / 2 - (s.way ? 62 : 28), top, WORK, 5);
      }
      pen.box(g, x - (small ? 3 : 5), top - ph - rod, small ? 6 : 10, rod + 2, 2, '#96a4af');
      pen.box(g, x - cw / 2 + 1, top - ph, cw - 2, ph, 3, steel(g, top - ph, ph));
      pen.box(g, x - (small ? 24 : 42), top - ph - rod - (small ? 5 : 7), small ? 48 : 84, small ? 10 : 14, 6, '#4f5d69');
      if (ui.k) pen.knob(g, x, top - ph - rod, C.ink, 'y', m.hot === 'V' || m.hold === 'V', small ? 11 : 13);
      if (!sum) degree(g, x, yb - (small ? 15 : 22), T, m, ui.hide);
      /* 드나드는 열 */
      const heatOut = sum ? 100 : out(s);
      if (abs(heatOut) > 8 && !(ui.hide && !sum)) {
        const L = (small ? 13 : 20) + min(small ? 8 : 18, abs(heatOut) / 20), n = sum ? 1 : small ? 2 : 3;
        for (let i = 0; i < n; i++) for (const z of [-1, 1]) {
          const y = yb - (small ? 10 : 22) - i * min(small ? 22 : 34, s.V * kL / n), a = x + z * (cw / 2 + wl + 2), b = a + z * L;
          pen.arrow(g, heatOut > 0 ? a : b, y, heatOut > 0 ? b : a, y, HEAT, small ? 3.5 : 5);
        }
        if (sum) pen.chip(g, '열 100 J', x + cw / 2 + wl + L + 8, yb - (small ? 10 : 22), fs, {al: 'left', c: HEATT});
      }
      if (sum) {
        pen.arrow(g, x + (small ? 44 : 70), top - ph - rod - (small ? 8 : 16), x + (small ? 44 : 70), top - ph - 4, WORK, small ? 5 : 8);
        pen.chip(g, '일 300 J', x + (small ? 54 : 86), top - ph - rod / 2 - 4, fs, {al: 'left', c: WORK});
        pen.chip(g, sum === 2 ? '200 J 늘었어요' : '얼마나 늘었을까요?', x + cw / 2 + wl + (small ? 14 : 30), top + (small ? 18 : 34), fs, {al: 'left', c: MOL});
      }
      if (!small) pen.text(g, sum ? '' : !s.way ? '열이 드나들지 못하는 벽' : abs(heatOut) < 8 || ui.hide ? '물에 담근 통' : `물${heatOut > 0 ? '로 나간' : '에서 들어온'} 열 ${J2(heatOut)} J`, x, h - 12.5, 15, {halo: 0, c: C.ink});
      if (ui.noplot) return;
      /* 압력–부피 그래프 */
      const {X, Y} = chart(g, G.plot, m, 5, small ? [5] : [2.5, 5], small ? [1, 4] : [1, 2, 3, 4]), at = (a, b, way, n = 48) => Array.from({length: n + 1}, (_, i) => { const v = a + (b - a) * i / n; return [X(v), Y(press(v, way))]; });
      const P = press(s.V, s.way), area = on(s), known = !m.show || m.show.includes('W') || ui.area;
      pen.line(g, at(2, 8.4, 1 - s.way), 'rgba(80,96,112,.4)', small ? 1.6 : 2, [5, 5]);
      pen.line(g, at(2, 8.4, s.way), 'rgba(35,96,196,.35)', small ? 2 : 2.6);
      if (abs(s.V - 5) > .02) {
        const p = at(5, s.V, s.way);
        if (known) {
          pen.area(g, [[X(5), Y(0)], ...p, [X(s.V), Y(0)]], 'rgba(35,96,196,.2)');
          if (ui.slice) for (let v = 5; v > s.V + .01; v -= .25) pen.line(g, [[X(v), Y(0)], [X(v), Y(press(v, s.way))]], 'rgba(35,96,196,.55)', 1.4);
        }
        pen.line(g, p, WORK, small ? 4 : 5);
        if (known && abs(area) > 20) pen.chip(g, ui.area ? '?' : `${J2(area)} J`, (X(5) + X(s.V)) / 2, s.V > 5 ? Y(press((5 + s.V) / 2, s.way)) - (small ? 18 : 26) : Y(.5), fs, {c: WORK, W: w});
      }
      pen.dot(g, X(5), Y(1), small ? 4 : 5.5, C.mute);
      pen.dot(g, X(s.V), Y(P), small ? 5 : 7, '#fff');
      pen.dot(g, X(s.V), Y(P), small ? 3.8 : 5.4, WORK);
      if (!small) {
        pen.text(g, s.way ? '천천히' : '빠르게', X(2.1) + 4, Y(press(2.1, s.way)) - 14, 15, {al: 'left', c: WORK, w: 600});
        pen.text(g, s.way ? '빠르게' : '천천히', s.way ? X(2.21) + 10 : X(2) - 6, s.way ? Y(3.9) : Y(2.05), 14, {al: s.way ? 'left' : 'right', c: C.soft});
      }
    },
  };

  Flow.add('A2-09', {parts: [warm, squeeze]});
})();
