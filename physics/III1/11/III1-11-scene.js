/* III1-11 물결파·소리의 간섭: 두 스피커 앞 걷기, 두 곳에서 두드린 물. 계산은 III1-11-model.js, 물결 그림은 kit/water.js
   두 길의 차이를 반파장 한 칸으로 재서 짝수 칸이면 크게, 홀수 칸이면 작게 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix} = Flow, M = window.III1_11;
  const {min, max, abs, round, PI, cos, sin, hypot} = Math, TAU = PI * 2;
  const CON = '#c05200', DES = '#4a5866', MID = '#8a6244', PLACE = '#3f5468', WAVE = '#1f69b4', ONE = C.blue, TWO = C.plum;

  /* 몇 칸 어긋났는지 → 크게(con) · 작게(des) · 그 사이(near, low, mid) */
  const kind = k => { const n = round(k); return abs(k - n) < .13 ? (n % 2 ? 'des' : 'con') : 'mid'; };
  const level = k => { const n = kind(k), i = cos(PI * k / 2) ** 2; return n !== 'mid' ? n : i >= .75 ? 'near' : i <= .25 ? 'low' : n; };
  const tone = k => ({con: CON, des: DES, mid: MID})[kind(k)];
  const PAIR = {con: '짝수', des: '홀수', near: '짝수 쪽', low: '홀수 쪽', mid: '그 사이'};
  const MEET = {con: '마루와 마루가 만나요', des: '마루와 골이 만나요', near: '거의 마루끼리 만나요', low: '거의 마루와 골이 만나요', mid: '반쯤 어긋나 만나요'};
  /* 짝수 칸에는 주황, 홀수 칸에는 회색 줄 */
  const stripes = (g, x, y, w) => {
    for (let i = 0; i < 12 && y(i) >= 4; i++) pen.line(g, [[7, y(i)], [w - 8, y(i)]], i % 2 ? 'rgba(74,88,102,.34)' : 'rgba(217,100,12,.4)', 1.6, i % 2 ? [2, 4] : 0);
  };
  /* 글이 놓이는 쪽은 하늘빛으로 옅게 */
  const veil = (g, w, h, x0, y0, x1, y1, stops) => {
    const q = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, a]) => q.addColorStop(o, `rgba(233,245,252,${a})`));
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  };
  /* 두 곳에서 점 P 까지의 길, 더 먼 쪽의 남는 길을 반파장 칸으로 */
  const ways = (g, m, S, P, R, lam, k, o) => {
    const {small, w, fs} = m, far = R[0] > R[1] ? 0 : 1, D = abs(R[0] - R[1]), cols = [ONE, TWO], out = far ? 1 : -1;
    S.forEach((a, i) => { pen.line(g, [a, P], 'rgba(255,255,255,.8)', small ? 6 : 9); pen.line(g, [a, P], cols[i], small ? 3 : 4.5); });
    if ((o.more || o.cells) && D > .04) {
      const a = S[far], n = hypot(P[0] - a[0], P[1] - a[1]) || 1, at = d => [a[0] + (P[0] - a[0]) / n * d * k, a[1] + (P[1] - a[1]) / n * d * k], W = small ? 9 : 14, c = at(D / 2);
      if (o.cells) {
        for (let d = 0, i = 0; d < D - 1e-6; d += lam / 2, i++) pen.line(g, [at(d + .015 * lam), at(min(D, d + lam / 2) - .015 * lam)], i % 2 ? '#f0a35e' : C.orange, W, [1e4]);
        pen.chip(g, `${trim(D / lam * 2)}칸`, c[0] + out * (small ? 26 : 44), c[1] - (small ? 2 : 4), fs + (small ? 0 : 2), {al: far ? 'left' : 'right', c: CON, W: w});
      } else {
        pen.line(g, [at(0), at(D)], C.orange, W, [1e4]);
        pen.chip(g, `${num(D, 1)} ${o.u} 더`, c[0] + out * (small ? 18 : 26), c[1], fs + (small ? 0 : 1), {al: far ? 'left' : 'right', c: CON, W: w});
      }
    }
    if (o.len) S.forEach((a, i) => {
      const q = i === far && (o.more || o.cells) ? .66 : .55, side = a[0] <= P[0] === (i === 0) || abs(a[0] - P[0]) < 2 ? (i ? 1 : -1) : i ? -1 : 1;
      pen.chip(g, `${num(R[i], 1)} ${o.u}`, mix(a[0], P[0], q) + side * (small ? 4 : 8), mix(a[1], P[1], q), fs, {al: side < 0 ? 'right' : 'left', c: cols[i], W: w});
    });
  };
  /* 만나는 두 물결과 더한 물결 */
  const sum = (g, w, h, m, R, lam, start, T, c, names) => {
    const {small, say} = m, below = say && h - say.y - 36 > 96 ? say : null, tiny = w < 520;
    const W = below ? min(below.w, 400) : tiny ? 118 : say ? 196 : 212, a = below ? below.x : w - W - (tiny ? 8 : say ? 16 : 10), b = below ? below.y + 18 : say ? 58 : 8, H = below ? min(158, h - b - 18) : tiny ? 66 : 122;
    pen.box(g, a, b, W, H, small ? 7 : 10, small ? 'rgba(255,255,255,.9)' : '#fff');
    const x0 = a + (small ? 8 : 16), x1 = a + W - (small ? 8 : 16), am = small ? 6.5 : min(17, (H - 50) / 6), y1 = b + (small ? 17 : 23 + am), y2 = b + H - (small ? 19 : 8 + am * 2);
    const f = i => u => sin(TAU * (u + R[i] / lam) - (i ? start * PI : 0)), one = f(0), two = f(1);
    const draw = (F, y, col, W) => pen.line(g, Array.from({length: 81}, (_, i) => [mix(x0, x1, i / 80), y - am * F(i / 80 * 2.5 - T * 1.4)]), col, W);
    for (const y of [y1, y2]) pen.line(g, [[x0, y], [x1, y]], '#dbe3e9', 1.4);
    draw(one, y1, ONE, small ? 2 : 3);
    draw(two, y1, TWO, small ? 2 : 3);
    draw(u => one(u) + two(u), y2, c, small ? 2.6 : 4);
    if (!small) {
      pen.text(g, names[0], x0, b + 14, 14, {al: 'left', c: C.soft, halo: 0});
      pen.text(g, names[1], x0, (y1 - am + y2) / 2 + 1, 14, {al: 'left', c: C.soft, halo: 3, hc: '#fff'});
    }
  };

  /* ── 1. 소리: 스피커 간격 3 m, 걷는 길은 4 m 앞 ── */
  const DS = 3, FAR = 4, r1 = x => M.r1(x, FAR, DS), r2 = x => M.r2(x, FAR, DS), dl = s => abs(r1(s.x) - r2(s.x)), kk = s => dl(s) / (s.lam / 2);
  const loud = s => M.loudness(M.pathDiff(r1(s.x), r2(s.x), s.lam), false) / 4 * 100;
  const HEAR = {con: '크게 들려요', des: '거의 안 들려요', near: '꽤 크게 들려요', low: '작게 들려요', mid: '중간 크기로 들려요'};
  const geo = m => {
    const {w, h, A, small} = m, X0 = A.x0 + (small ? 0 : 6), ys = A.y0 + (small ? 34 : 58), yp = h - (small ? 50 : 76), k = min((yp - ys) / FAR, (w - X0 - (small ? 24 : 46)) / 8.5);
    const cx = small ? w / 2 - (m.ui.sum ? (w < 520 ? 58 : 90) : 0) : (X0 + w - 24) / 2;
    return {k, cx, ys, yp: ys + FAR * k, X: x => cx + x * k};
  };
  const speaker = (g, x, y, s, c, z) => {
    pen.box(g, x - 20 * s + 3, y - 34 * s + 4, 40 * s, 38 * s, 6 * s, 'rgba(20,60,95,.2)');
    pen.box(g, x - 20 * s, y - 34 * s, 40 * s, 38 * s, 6 * s, '#46525d');
    pen.box(g, x - 16 * s, y - 30 * s, 32 * s, 30 * s, 4 * s, '#5d6b77');
    pen.area(g, [[x - 9 * s, y - 6 * s + z], [x + 9 * s, y - 6 * s + z], [x + 17 * s, y + 7 * s + z], [x - 17 * s, y + 7 * s + z]], c);
  };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const person = (g, x, y, s) => {
    oval(g, x + 3 * s, y + 5 * s, 21 * s, 11 * s, 'rgba(20,60,95,.24)');
    oval(g, x, y, 20 * s, 10 * s, '#e2574a');
    for (const z of [-1, 1]) oval(g, x + z * 10 * s, y - s, 3.4 * s, 4 * s, '#f0c8a4');
    pen.dot(g, x, y - s, 9.6 * s, '#4b3a30');
    pen.dot(g, x - 3 * s, y - 4 * s, 3.6 * s, 'rgba(255,255,255,.16)');
  };
  const sound = {
    k: '소리', nick: '겹친 소리', s: {x: -1.5, lam: 2}, b: {x: 0, lam: 2}, act: 'x', cols: '1.05fr 1fr 1.2fr 1.2fr',
    n: {
      x: {i: 1, at: [0, 0], n: '내가 선 자리', min: -4, max: 4, step: .1, x0: -4, c: PLACE, fmt: v => (abs(v) < .05 ? '가운데' : (v < 0 ? '왼쪽 ' : '오른쪽 ') + abs(v).toFixed(1)), un: s => (abs(s.x) < .05 ? '' : 'm'), tag: () => ''},
      lam: {i: 1, at: [0, 1], n: '소리의 파장', u: 'm', d: 1, min: .6, max: 3, step: .1, x0: .6, c: WAVE, tag: () => ''},
      dl: {
        at: [1, 0], n: '두 길의 차이', u: 'm', d: 1, c: PLACE, f: dl, tag: () => '',
        e(s) { const a = r1(s.x), b = r2(s.x), p = tint(ONE, num(a, 1) + ' m'), q = tint(TWO, num(b, 1) + ' m'); return a > b ? `${p} − ${q}` : `${q} − ${p}`; },
      },
      k: {at: [2, .5], n: '반파장으로 재면', u: '칸', d: 1, c: DES, col: s => tone(kk(s)), f: kk, tag: s => PAIR[level(kk(s))], e: s => `${tint(PLACE, num(dl(s), 1) + ' m')} ÷ ${tint(WAVE, num(s.lam / 2, 2) + ' m')}`, under: stripes},
      A: {at: [3, .5], n: '들리는 소리', u: '%', c: CON, col: s => tone(kk(s)), f: loud, hi: () => 112, tag: s => ({con: '크게', des: '거의 0', near: '꽤 크게', low: '작게', mid: '중간'})[level(kk(s))], e: s => MEET[level(kk(s))]},
    },
    l: [['x', 'dl', '한쪽이 더 멀어져요'], ['dl', 'k'], ['lam', 'k', '반파장 한 칸의 길이'], ['k', 'A', '짝수 칸, 홀수 칸']],
    claim({s}) {
      const k = kk(s), n = level(k), r = round(k), t = r % 2 ? '홀수' : '짝수';
      return `차이가 ${n === 'con' || n === 'des' ? `${r}칸, ${t}라서` : num(k, 1) + (n === 'mid' ? '칸이라서' : `칸, ${t}에 가까워서`)}<br>${HEAR[n]}`;
    },
    steps: [
      {
        k: '예상', h: '같은 소리가 두 군데서 나요.<br>여기서는 크게 들릴까요?', p: '스피커 두 대가 3 m 떨어져 있고, 나는 왼쪽 스피커의 4 m 앞에 서 있어요.',
        s: {x: -1.5, lam: 2}, show: [], ui: {who: 1}, ask: ['크게 들린다', '작게 들린다'], ok: 1,
        a: {
          h: '거의 안 들려요.<br>두 소리가 서로 지웠어요', show: ['A'], ui: {map: 1, res: 1},
          p: ['스피커가 둘이니 더 클 것 같지요. 아래 띠를 보세요. 띠가 굵은 자리는 크게, 가는 자리는 작게 들려요.', '맞아요. 아래 띠를 보세요. 띠가 굵은 자리는 크게, 가는 자리는 작게 들려요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '두 길', h: '두 소리는<br>다른 길이를 지나와요', p: '왼쪽 소리는 4.0 m, 오른쪽 소리는 5.0 m를 와요. 오른쪽 소리가 1.0 m 더 멀리서 와요.',
        s: {x: -1.5, lam: 2}, show: ['dl'], lit: ['x', 'dl'], ui: {len: 1, more: 1},
      },
      {
        k: '반파장', h: '차이가 반파장의<br>몇 칸인지 세어 봐요', p: '파장이 2 m인 소리는 1 m마다 마루와 골이 바뀌어요. 이 반파장을 한 칸으로 재면 차이는 꼭 1칸이에요.',
        s: {x: -1.5, lam: 2}, show: ['dl', 'k'], lit: ['dl', 'lam', 'k'], ui: {len: 1, cells: 1},
      },
      {
        k: '겹치기', h: '1칸 어긋나면<br>마루와 골이 만나요', p: '그래서 서로 지워져요. 2칸 어긋나면 다시 마루끼리 만나요. <b>홀수 칸이면 작게, 짝수 칸이면 크게</b> 들려요.',
        s: {x: -1.5, lam: 2}, lit: ['k', 'A'], ui: {cells: 1, sum: 1, res: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => sound.claim(m), p: '사람을 좌우로 끌거나 파장을 바꿔 보세요. 두 소리의 세기는 같다고 보았고, 가장 클 때가 100 %예요.', ui: {k: 1, len: 1, cells: 1, map: 1, res: 1, sum: 1}},
      {
        k: '문제', tasks: [
          {
            h: '소리가 가장 작은 자리를<br>찾아 서 보세요', p: '파장은 1.0 m예요. 지금 선 가운데는 두 길의 길이가 같아서 크게 들려요.',
            s: {x: 0, lam: 1}, show: [], fix: ['lam'], ui: {k: 1, len: 1}, btn: '여기예요', ok: m => kind(kk(m.s)) === 'des', after: {map: 1, res: 1, cells: 1}, yes: '찾았어요.<br>차이가 홀수 칸인 자리예요',
            yp: m => `두 길의 차이가 ${num(dl(m.s), 1)} m, 반파장 0.5 m로 재면 ${round(kk(m.s))}칸이에요. 가운데의 반대쪽에도 똑같은 자리가 있어요.`,
            no: m => `여기는 두 길의 차이가 ${num(dl(m.s), 1)} m예요. 반파장 0.5 m로 재서 홀수 칸이 되는 자리를 찾아보세요.`,
          },
          {
            h: '진동수를 2배로 높이면<br>이 자리의 소리는 어떨까요?', p: '170 Hz, 파장 2 m일 때는 거의 안 들리던 자리예요. 두 길은 4.0 m와 5.0 m 그대로예요.',
            s: {x: -1.5, lam: 2}, show: ['dl'], fix: 1, ui: {len: 1, more: 1}, ask: ['크게 들린다', '그대로 작게 들린다'], ok: 0, after: {map: 1, res: 1, cells: 1}, then: m => m.to({lam: 1}),
            yes: '맞았어요.<br>이제 2칸이라 크게 들려요', yp: '소리의 빠르기는 340 m/s 그대로라서 340 Hz의 파장은 1 m예요. 반파장이 0.5 m로 줄어 차이 1.0 m가 2칸이 됐어요.',
            why: ['', '진동수가 2배면 파장은 절반인 1 m예요. 차이 1.0 m가 이제 반파장 몇 칸인지 다시 세어 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = geo(m); return m.ui.k ? [{id: 'me', x: G.X(m.s.x), y: G.yp, w: 40, h: 38}] : []; },
    pull(m, id, x) { const G = geo(m); m.set({x: clamp(round((x - G.cx) / G.k * 10) / 10, -4, 4)}, 'x'); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e * .62; },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, G = geo(m), {k, cx, ys, yp, X} = G, T = m.mem.T || 0, fs = m.fs, l = s.lam, P = [X(s.x), yp], S = [[X(-1.5), ys], [X(1.5), ys]], K = kk(s), c = tone(K);
      Flow.water(g, w, h, {k, cx, cy: ys, A: [-1.5, 0], B: [1.5, 0], L: l, T, G: .95});
      if (A.x0) veil(g, w, h, 0, 0, A.x0 + 90, 0, [[0, 1], [.8, .97], [1, 0]]);
      veil(g, w, h, 0, 0, 0, ys + (small ? 14 : 30), [[0, 1], [small ? .45 : .5, .92], [1, 0]]);
      const q = g.createLinearGradient(small ? 0 : A.x0 - 10, 0, small ? 1 : A.x0 + 90, 0);
      q.addColorStop(0, 'rgba(255,255,255,0)');
      q.addColorStop(1, 'rgba(255,255,255,.84)');
      g.fillStyle = q;
      g.fillRect(small ? 0 : A.x0 - 10, yp, w + 10, h - yp);
      /* 자리마다의 소리 크기 */
      if (ui.map) {
        const y = yp + (small ? 33 : 47), H = small ? 9 : 13, n = 170, right = s.x > .3;
        for (let i = 0; i < n; i++) {
          const x = -4.2 + 8.4 * i / n, v = loud({x, lam: l}) / 100, t = 1.2 + H * v;
          g.fillStyle = `rgb(${round(mix(120, 226, v))},${round(mix(136, 112, v))},${round(mix(150, 20, v))})`;
          g.fillRect(X(x), y - t, 8.4 * k / n + .7, t * 2);
        }
        if (!small) pen.text(g, '굵을수록 크게 들려요', X(right ? -4.2 : 4.2), yp + 20, 14, {al: right ? 'left' : 'right', c: C.soft, halo: 0});
      } else if (!small) pen.text(g, '스피커에서 4 m 떨어진 길', X(4.2), yp + 26, 14, {al: 'right', c: C.soft, halo: 0});
      pen.line(g, [[X(-4.2), yp], [X(4.2), yp]], 'rgba(63,84,104,.75)', 2, [7, 6]);
      ways(g, m, S, P, [r1(s.x), r2(s.x)], l, k, {len: ui.len, more: ui.more, cells: ui.cells, u: 'm'});
      S.forEach((a, i) => speaker(g, a[0], a[1], small ? .72 : 1.15, ['#8fb1ea', '#d39acb'][i], sin(TAU * T) * (small ? 1 : 2)));
      if (ui.who && !small) {
        pen.span(g, S[0][0], ys - 58, S[1][0], ys - 58, PLACE, 2, 5);
        pen.chip(g, '3 m', cx, ys - 58, 15, {c: PLACE});
        pen.chip(g, '4 m', (S[0][0] + P[0]) / 2 - 10, (ys + yp) / 2, 15, {al: 'right', c: PLACE});
      }
      if (ui.res) {
        const v = loud(s) / 100;
        for (let i = 0; i < 3 && v > .12; i++) {
          const z = (T * 1.2 % 1 + i) / 3;
          g.beginPath();
          g.arc(P[0], P[1], (small ? 16 : 24) + z * (small ? 26 : 48) * (.25 + v), PI, TAU);
          g.strokeStyle = `rgba(217,100,12,${(1 - z) * .85 * v})`;
          g.lineWidth = small ? 2.5 : 4;
          g.stroke();
        }
      }
      person(g, ...P, small ? .86 : 1.3);
      if (ui.k) for (const z of [-1, 1]) {
        const x = P[0] + z * (small ? 28 : 42), a = small ? 8 : 11, b = small ? 7 : 9;
        pen.area(g, [[x + z * a, yp], [x, yp - b], [x, yp + b]], m.hot || m.hold ? C.ink : PLACE);
        g.strokeStyle = '#fff';
        g.lineWidth = 1.5;
        g.stroke();
      }
      if (ui.who) pen.chip(g, '나', P[0], P[1] + (small ? 22 : 32), fs, {c: '#a8321f'});
      if (ui.res && !small) pen.chip(g, HEAR[level(K)], P[0], yp + (ui.map ? 22 : 34), fs, {c, W: w});
      if (ui.sum) sum(g, w, h, m, [r1(s.x), r2(s.x)], l, 0, T, c, ['귀에 닿는 두 소리', '더한 소리']);
    },
  };

  /* ── 2. 물결: 두 곳을 두드린 물 위의 코르크. 파장 2 cm ── */
  const LAM = 2, W1 = s => M.r1(s.x, s.y, s.d), W2 = s => M.r2(s.x, s.y, s.d), gap = s => abs(W1(s) - W2(s)) / (LAM / 2), off = s => gap(s) + s.op;
  const swing = s => M.ampFactor(gap(s) / 2, !!s.op);
  const pond = m => {
    const {w, h, A, small} = m, W = w - A.x0, k = min(W / (small ? 9 : 13.4), (h - A.y0) / (small ? 5.4 : 7.4)), cx = A.x0 + W / 2 - (m.ui.sum && small ? (w < 520 ? 56 : 90) : 0), cy = A.y0 + (h - A.y0) * (m.ui.seg ? .5 : .34);
    return {k, cx, cy, X: x => cx + x * k, Y: y => cy + y * k, xm: min(6.2, (small ? w / 2 : W / 2) / k - .4), y0: (A.y0 - cy) / k + .5, y1: (h - cy) / k - .5};
  };
  const ripple = {
    k: '물결', nick: '겹친 물결', s: {x: 1.7, y: 2.4, d: 4, op: 0}, b: {x: 0, op: 0, y: 2.4, d: 4}, act: 'x', cols: '1.05fr 1.05fr 1.2fr 1.2fr',
    n: {
      x: {i: 1, at: [0, 0], n: '코르크의 자리', min: -5, max: 5, step: .1, x0: -5, c: PLACE, fmt: v => (abs(v) < .05 ? '가운데' : (v < 0 ? '왼쪽 ' : '오른쪽 ') + abs(v).toFixed(1)), un: s => (abs(s.x) < .05 ? '' : 'cm'), tag: () => ''},
      op: {i: 1, at: [0, 1], n: '두 곳을 두드릴 때', opts: ['함께', '반대로'], c: WAVE},
      dl: {at: [1, 0], n: '두 길의 차이', u: '칸', d: 1, c: PLACE, f: gap, tag: () => '', e(s) { const a = W1(s), b = W2(s), p = tint(ONE, num(a, 1) + ' cm'), q = tint(TWO, num(b, 1) + ' cm'); return a > b ? `${p} − ${q}` : `${q} − ${p}`; }},
      o: {at: [1, 1], n: '출발부터 어긋난 만큼', u: '칸', c: WAVE, f: s => +s.op, tag: () => '', e: s => (s.op ? '마루와 골이 함께 출발' : '마루끼리 함께 출발')},
      k: {at: [2, .5], n: '모두 더하면', u: '칸', d: 1, c: DES, col: s => tone(off(s)), f: off, tag: s => PAIR[level(off(s))], e: s => `${tint(PLACE, num(gap(s), 1))} + ${tint(WAVE, s.op)}`, under: stripes},
      A: {at: [3, .5], n: '출렁이는 크기', u: '배', d: 1, c: CON, col: s => tone(off(s)), f: swing, hi: () => 2.2, tag: s => ({con: '크게', des: '잠잠', near: '꽤 크게', low: '작게', mid: '중간'})[level(off(s))], e: s => MEET[level(off(s))]},
    },
    l: [['x', 'dl', '한쪽이 더 멀어져요'], ['op', 'o'], ['dl', 'k'], ['o', 'k'], ['k', 'A', '짝수 칸, 홀수 칸']],
    claim({s}) {
      const k = off(s), n = level(k), r = round(k);
      return `모두 ${n === 'con' || n === 'des' ? `${r}칸, ${r % 2 ? '홀수' : '짝수'}라서` : num(k, 1) + '칸이라서'}<br>${{con: '크게 출렁여요', des: '잠잠해요', near: '꽤 크게 출렁여요', low: '조금만 출렁여요', mid: '중간쯤 출렁여요'}[n]}`;
    },
    enter(m) { m.mem.calm = 0; },
    steps: [
      {
        k: '해 보기', h: '물결이 둘이나 오는데<br>잠잠한 곳을 찾아보세요', p: '두 막대가 물을 함께 두드리고 있어요. 코르크를 끌어서 거의 움직이지 않는 곳에 놓아 보세요.',
        s: {x: 0, y: 2.4, d: 4, op: 0}, show: [], ui: {k: 1, hint: 1, side: 1}, need: m => m.mem.calm > .5,
        a: {h: '찾았어요. 잠잠한 곳은<br>줄을 이루고 있어요', p: '회색 줄에서는 시간이 지나도 물이 거의 움직이지 않아요. 주황 줄에서는 두 배로 크게 출렁여요.', show: ['A'], ui: {k: 1, lines: 1, side: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '칸 세기', h: '잠잠한 줄은<br>차이가 홀수 칸인 곳이에요', p: '파장이 2 cm라서 반파장 1 cm가 한 칸이에요. 이 코르크까지 오는 두 길은 꼭 1칸 차이라 마루와 골이 만나요.',
        s: {x: .8, y: 2.4, d: 4, op: 0}, show: ['dl', 'o', 'k', 'A'], lit: ['x', 'dl', 'k', 'A'], ui: {len: 1, cells: 1, lines: 1, sum: 1},
      },
      {
        k: '사이', h: '두 곳을 잇는 선에서는<br>반파장마다 되풀이돼요', p: '가운데에서 오른쪽으로 0.5 cm 가면 한쪽 길은 0.5 cm 길어지고 다른 쪽은 0.5 cm 짧아져요. 차이는 두 배인 1 cm, 1칸이라 잠잠해요.',
        s: {x: .5, y: 0, d: 4, op: 0}, lit: ['x', 'dl', 'k', 'A'], ui: {seg: 1, len: 1},
      },
      {
        k: '반대로', h: '반대로 두드리면<br>출발부터 1칸 어긋나요', p: '그래서 크게 출렁이던 곳과 잠잠하던 곳이 모두 뒤바뀌어요. 소음을 지우는 헤드폰도 반대로 떨리는 소리를 만들어 보내요.',
        s: {x: 0, y: 2.4, d: 4, op: 1}, act: 'op', ui: {lines: 1, len: 1, sum: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => ripple.claim(m), p: '코르크는 어디로든 끌 수 있어요. 줄을 따라 움직이면 두 길의 차이가 변하지 않아요.', s: {x: 1.7, y: 2.4, d: 4, op: 0}, ui: {k: 1, lines: 1, len: 1, cells: 1, sum: 1}},
      {
        k: '문제', tasks: [
          {
            h: '두 곳이 4 cm 떨어져 있어요.<br>그 사이에 잠잠한 곳은 몇 군데일까요?', p: '파장은 2 cm이고, 두 곳을 함께 두드려요. 두 곳을 잇는 선 위에서 세어 보세요.',
            s: {x: 0, y: 0, d: 4, op: 0}, show: [], fix: 1, ui: {seg: 2}, after: {seg: 1}, ask: ['2군데', '3군데', '4군데', '5군데'], ok: 2,
            yes: '맞았어요. 4군데예요', yp: '가운데는 차이가 0칸이라 크게 출렁여요. 잠잠한 곳은 가운데에서 0.5 cm, 1.5 cm 떨어진 곳이고, 양쪽에 두 군데씩 있어요.',
            why: ['한쪽만 세었어요. 가운데의 양쪽을 모두 세어 보세요.', '크게 출렁이는 곳의 수예요. 가운데가 어느 쪽인지 먼저 정해 보세요.', '', '한 칸은 1 cm예요. 1.5 cm 다음은 2.5 cm라서 두 곳의 바깥이에요.'],
          },
          {
            h: '6 cm 떨어진 두 곳을 반대로 두드리면<br>잠잠한 곳은 몇 군데일까요?', p: '파장은 그대로 2 cm예요. 이번에는 가운데가 어떤 곳인지부터 정해 보세요.',
            s: {x: 0, y: 0, d: 6, op: 1}, show: [], fix: 1, ui: {seg: 2}, after: {seg: 1}, ask: ['4군데', '5군데', '6군데', '7군데'], ok: 1,
            yes: '맞았어요. 5군데예요', yp: '반대로 두드리면 가운데가 잠잠해요. 거기서 1 cm, 2 cm 떨어진 곳까지 양쪽에 두 군데씩, 모두 5군데예요. 3 cm는 두드리는 자리예요.',
            why: ['가운데를 빼고 세었어요. 반대로 두드리면 가운데도 잠잠해요.', '', '함께 두드릴 때의 수예요. 반대로 두드리면 출발부터 1칸 어긋나요.', '두드리는 자리까지 세었어요. 양 끝은 빼고 세어 보세요.'],
          },
          {
            h: '주황 줄 위의 물은<br>늘 높이 솟아 있을까요?', p: '마루와 마루가 만나는 곳이에요.',
            s: {x: 0, y: 2.4, d: 4, op: 0}, show: ['dl', 'o', 'k', 'A'], fix: 1, ui: {lines: 1}, after: {side: 1, sum: 1}, ask: ['늘 솟아 있다', '오르내린다'], ok: 1,
            yes: '맞았어요. 두 배로 크게 오르내려요', yp: '마루끼리 만나고 나면 반 주기 뒤에는 골끼리 만나요. 그 사이에는 물이 평평해지는 순간도 있어요.', why: ['코르크를 조금 더 지켜보세요. 마루 다음에는 무엇이 올까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { const G = pond(m); return m.ui.k ? [{id: 'P', x: G.X(m.s.x), y: G.Y(m.s.y), r: 42}] : []; },
    grab(m) { m.ui.hint = 0; },
    pull(m, id, x, y) { const G = pond(m), r = v => round(v * 10) / 10; m.set({x: r(clamp((x - G.cx) / G.k, -min(5, G.xm), min(5, G.xm))), y: r(clamp((y - G.cy) / G.k, G.y0, G.y1))}, 'x'); },
    tick(m, e) {
      m.mem.T = (m.mem.T || 0) + e * .62;
      m.mem.calm = m.used && swing(m.s) < .3 ? (m.mem.calm || 0) + e : 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, G = pond(m), {k, cx, cy, X, Y} = G, T = m.mem.T || 0, fs = m.fs, P = [X(s.x), Y(s.y)], S = [[X(-s.d / 2), cy], [X(s.d / 2), cy]], R = [W1(s), W2(s)], K = off(s), c = tone(K);
      Flow.water(g, w, h, {k, cx, cy, A: [-s.d / 2, 0], B: [s.d / 2, 0], L: LAM, T, F: s.op * PI});
      /* 잠잠한 줄과 크게 출렁이는 줄 */
      if (ui.lines) {
        const L = M.lineDiffs(s.d, LAM, !!s.op), y0 = -cy / k, y1 = (h - cy) / k;
        for (const [q, col] of [['con', 'rgba(217,100,12,.85)'], ['des', 'rgba(60,76,92,.85)']]) for (const D of L[q]) for (const z of D ? [-1, 1] : [1]) {
          pen.line(g, Array.from({length: 61}, (_, i) => { const y = mix(y0, y1, i / 60); return [X(M.xOnLine(z * D, s.d, y)), Y(y)]; }), col, small ? 2 : 2.8, q === 'des' ? [7, 6] : 0);
        }
      }
      if (A.x0) veil(g, w, h, 0, 0, A.x0 + 60, 0, [[0, 1], [.86, .97], [1, 0]]);
      if (!small) veil(g, w, h, 0, 0, 0, 74, [[0, 1], [.7, .85], [1, 0]]);
      /* 두 곳을 잇는 선 */
      if (ui.seg) {
        pen.line(g, S, 'rgba(255,255,255,.9)', small ? 7 : 10);
        pen.line(g, S, PLACE, small ? 2 : 3);
        if (ui.seg === 1) {
          const p = M.segmentPoints(s.d, LAM, !!s.op), y = cy - (small ? 22 : 34);
          for (const a of p.con) pen.dot(g, X(a), cy, small ? 6 : 9, C.orange);
          for (const a of p.des) { pen.dot(g, X(a), cy, small ? 6 : 9, '#fff'); g.strokeStyle = DES; g.lineWidth = small ? 3 : 4; g.stroke(); }
          for (const a of [...p.con, ...p.des]) { const n = round(abs(a) * 2 / (LAM / 2)); pen.text(g, `${n}`, X(a), y, small ? 13 : 15, {c: n % 2 === (s.op ? 1 : 0) ? CON : DES, w: 600}); }
          pen.text(g, small ? '차이(칸)' : '두 길의 차이(칸)', cx, y - (small ? 20 : 26), small ? 13 : 15, {c: C.ink});
          const q = p.des.filter(a => a > -.01).slice(0, 2);
          if (q.length > 1) { const y2 = cy + (small ? 24 : 38); pen.span(g, X(q[0]), y2, X(q[1]), y2, DES, 2.4, 5); pen.chip(g, '1 cm', X((q[0] + q[1]) / 2), y2 + (small ? 18 : 24), fs, {c: DES}); }
        }
      } else if (ui.len || ui.cells) ways(g, m, S, P, R, LAM, k, {len: ui.len, cells: ui.cells, u: 'cm'});
      /* 두드리는 막대 */
      S.forEach((a, i) => {
        const z = sin(TAU * T + (i ? s.op * PI : 0)), r = (small ? 9 : 13) * (1 - z * .16);
        pen.dot(g, a[0] + 2, a[1] + 3, r * 1.2, 'rgba(20,60,95,.25)');
        pen.dot(g, a[0], a[1], r * 1.2, '#fff');
        pen.dot(g, a[0], a[1], r, [ONE, TWO][i]);
      });
      /* 코르크: 물의 높이에 맞춰 커졌다 작아졌다 한다 */
      if (ui.seg !== 2) {
        const z = M.height(R[0], R[1], LAM, T, !!s.op), r = (small ? 10 : 15) * (1 + z * .13);
        pen.dot(g, P[0] + 3 + z * 2, P[1] + 5 + z * 3, r, 'rgba(20,60,95,.28)');
        pen.dot(g, ...P, r, '#c98a4b');
        pen.dot(g, ...P, r * .72, '#e3ac70');
        g.strokeStyle = '#8c5a28';
        g.lineWidth = 1.6;
        g.stroke();
        if (ui.k) for (const a of [0, 1, 2, 3]) { const t = a * PI / 2, q = r + (small ? 7 : 10), u = small ? 6 : 8, x = P[0] + cos(t) * q, y = P[1] + sin(t) * q; pen.area(g, [[x + cos(t) * u, y + sin(t) * u], [x - sin(t) * u * .8, y + cos(t) * u * .8], [x + sin(t) * u * .8, y - cos(t) * u * .8]], m.hot || m.hold ? C.ink : PLACE); }
        if (ui.hint) pen.chip(g, '끌어 보세요', P[0], P[1] + (small ? 36 : 50), fs, {c: PLACE, W: w});
        /* 옆에서 본 코르크 */
        if (ui.side) {
          const W = small ? 96 : 150, H = small ? 78 : 116, x = w - W - (small ? 8 : 20), y = h - H - (small ? 8 : 18), y0 = y + H / 2 + (small ? 8 : 12), q = (small ? 11 : 17) * z;
          pen.box(g, x, y, W, H, 10, 'rgba(255,255,255,.92)');
          g.save();
          g.beginPath();
          g.rect(x, y, W, H);
          g.clip();
          pen.area(g, [[x, y + H], ...Array.from({length: 21}, (_, i) => [x + W * i / 20, y0 - q * cos((i / 20 - .5) * PI * .9)]), [x + W, y + H]], '#a9d0ea');
          g.restore();
          pen.box(g, x + W / 2 - (small ? 8 : 12), y0 - q - (small ? 8 : 12), small ? 16 : 24, small ? 12 : 18, 4, '#c98a4b');
          pen.text(g, '옆에서 보면', x + W / 2, y + (small ? 12 : 16), small ? 12.5 : 14, {halo: 0, c: C.soft});
        }
      }
      if (ui.sum) sum(g, w, h, m, R, LAM, s.op, T, c, ['코르크에 닿는 두 물결', '더한 물결']);
    },
  };

  Flow.add('III1-11', {parts: [sound, ripple]});
})();
