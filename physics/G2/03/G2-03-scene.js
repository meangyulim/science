/* G2-03 전위와 전기장
   ① 기울기: 대전된 금속 공 둘레의 전위 그래프. 그래프와 그 아래 물체는 가로 자리가 같다. 실에 매단 알갱이가 전기장만큼 기운다.
   ② 더하기: 두 금속 공이 만든 전위는 수로, 전기장은 화살표로 더한다. 전위를 높이로 세운 모형과 위에서 본 지도.
   계산은 G2-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_03;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2} = Math;
  const VOL = C.blue, SLO = C.orange, SLOT = C.orangeT, EF = C.plum, POS = '#dd5644', NEG = '#2f6fc4', CHG = '#b8402f', WHERE = '#4d5f70', GREY = '#76838f', WORK = '#1f7f4c';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const veil = (g, m, h, c = '249,248,254') => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 70, 0, x + 14, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 84, h); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const kv = v => num(v, 1), clip = (g, x, y, w, h, f, r = 0) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const sign = (g, x, y, r, q, c = '#fff', w) => { w = w || max(1.4, r * .36); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const tone = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join()})`;
  /* 대전된 금속 공. by 가 있으면 유리 기둥에 세운다 */
  const globe = (g, x, y, r, q, by) => {
    const col = q > 0 ? [221, 86, 68] : q < 0 ? [47, 111, 196] : [150, 160, 170], k = clamp(abs(q) / 120, 0, 1), n = q ? clamp(round(abs(q) / 14), 1, 9) : 0;
    if (by != null) { pen.box(g, x - r * .95, by - r * .24, r * 1.9, r * .24, r * .08, '#7d8996'); pen.line(g, [[x, y + r * .8], [x, by - r * .2]], '#b5d5e6', r * .32); pen.line(g, [[x - r * .06, y + r * .9], [x - r * .06, by - r * .24]], 'rgba(255,255,255,.8)', r * .07); }
    const s = g.createRadialGradient(x - r * .36, y - r * .42, r * .06, x, y, r * 1.04);
    s.addColorStop(0, '#fff'); s.addColorStop(.3, tone([214, 221, 228], col, .22 + .4 * k)); s.addColorStop(1, tone([120, 131, 142], col, .5 + .36 * k)); pen.dot(g, x, y, r, s);
    for (let i = 0; i < n; i++) { const a = 2 * PI * i / n - PI / 2 + .3, z = r * (n > 1 ? .66 : 0); sign(g, x + z * cos(a), y + z * sin(a), r * .13, q); }
  };
  const room = (g, w, h, m, by) => { pen.fade(g, 0, 0, w, h, '#e6dff6', '#f8f6fd'); if (by) { pen.fade(g, 0, by, w, h - by, '#e3d2b6', '#d3bf9e'); g.fillStyle = '#c2ab86'; g.fillRect(0, by, w, m.small ? 2 : 3); } veil(g, m, h); };
  /* 그래프에서 물체까지 내린 점선. 가로 눈금의 글자는 비켜 간다 */
  const plumb = (g, m, G, x, y1, y2) => { const o = m.small ? [1, 18] : [3, 27]; for (const [a, b] of [[y1, G.g0 + o[0]], [G.g0 + o[1], y2]]) if (b > a) pen.line(g, [[x, a], [x, b]], 'rgba(77,95,112,.4)', 1.4, [3, 5]); };
  const curve = (f, a, b, X, Y, n = 90) => Array.from({length: n + 1}, (_, i) => { const x = a + (b - a) * i / n; return [X(x), Y(f(x))]; });

  /* ══ 1. 기울기 ══ 가로 자리 x 는 cm */
  const geo = (m, lo = -9, hi = 97) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 30 : 58), x1 = w - (small ? 10 : 40), by = h - (small ? 10 : 34), cy = by - (small ? 27 : 72), L = small ? 24 : 54, rail = cy - L, g0 = rail - (small ? 25 : 42), top = A.y0 + (small ? 14 : 34), k = (x1 - x0) / (hi - lo);
    return {x0, x1, by, cy, L, rail, g0, top, k, lo, hi, X: r => x0 + (r - lo) * k, Y: v => g0 - (g0 - top) * v / 6, R: 5 * k * (small ? 1.5 : 1.12), lx: x0 - (small ? 26 : 50)};
  };
  const frame = (g, m, G, o = {}) => {
    const {small, w} = m, {X, x0, x1, g0, top, lx} = G, px = small ? 13 : 15, hiV = o.hi || 6, Y = o.Y || G.Y;
    card(g, lx, top - (small ? 13 : 27), w - lx - (small ? 4 : 24), g0 - top + (small ? 30 : 58));
    for (const v of o.ticks || [2, 4, 6]) { pen.line(g, [[X(0), Y(v)], [x1, Y(v)]], '#efedf5', 1.2); pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, o.name || (small ? 'kV' : '전위 (kV)'), small ? lx + 5 : lx + 12, top - (small ? 4 : 9), px, {al: 'left', halo: 0, c: o.c || VOL, w: 600});
    pen.line(g, [[X(0), top - 2], [X(0), g0], [x1, g0]], '#8b97a2', 1.8);
    if (o.rt !== 0) for (const r of [30, 60, 90]) pen.text(g, r === 90 ? '90 cm' : `${r}`, X(r) - (r === 90 && small ? 8 : 0), g0 + (small ? 9 : 15), px, {halo: 0, c: C.soft});
    return {hiV, Y};
  };
  const potential = (g, m, G, q, c = VOL, w) => clip(g, G.X(0), G.top - 3, G.x1 - G.X(0) + 2, G.g0 - G.top + 5, () => pen.line(g, curve(r => M.V(q, r / 100), 3, 97, G.X, G.Y, 140), c, w || (m.small ? 3 : 5)));
  /* 실에 매단 알갱이: r 은 알갱이의 자리, e 는 전기장(+ 오른쪽) */
  const hang = (g, m, G, x, e, o = {}) => {
    const {small} = m, th = M.lean(e) + (o.sway || 0), X = x, hx = X - G.L * sin(th), y = G.rail + G.L * cos(th), r = small ? 4.6 : 8;
    g.save(); g.globalAlpha = o.a || 1;
    if (o.v !== 0) pen.line(g, [[hx, G.rail + 2], [hx, G.rail + G.L]], 'rgba(86,100,114,.35)', 1.2, [3, 4]);
    pen.box(g, hx - (small ? 3 : 6), G.rail - (small ? 2 : 4), small ? 6 : 12, small ? 4 : 8, 2, '#4d5b69'); pen.line(g, [[hx, G.rail + 2], [X, y]], '#5b4a78', small ? 1.2 : 1.8);
    pen.ball(g, X, y, r, o.c || '#e98b7c'); sign(g, X, y, r * .5, 1, '#fff', small ? 1.4 : 2.2);
    g.restore();
    return [X, y];
  };
  const railing = (g, m, G, a, b) => { const {small} = m; pen.line(g, [[a, G.rail], [b, G.rail]], '#9aa6b3', small ? 2 : 4); for (const x of [a, b]) pen.line(g, [[x, G.rail - 1], [x, G.by]], '#aeb8c2', small ? 2 : 4); };
  const arrowE = (g, m, x, y, e, o = {}) => { const {small} = m, L = e * (small ? 2.6 : 6.4) * (o.k || 1); pen.arrow(g, x, y, x + L, y, o.c || EF, small ? 4 : 7); return x + L; };
  /* 전위차를 재는 기계와 두 탐침 */
  const meter = (g, m, G, a, b, txt) => {
    const {small} = m, z = small ? .5 : 1, mx = G.X(83), my = G.by - 66 * z, W = 116 * z, tip = G.cy;
    for (const [r, c, d] of [[a, '#c23a2b', -1], [b, '#33404b', 1]]) { const x = G.X(r); g.beginPath(); g.moveTo(x, G.by - 8 * z); g.bezierCurveTo(x, G.by + 5 * z, mx - W * .7, G.by + 4 * z, mx - W / 2, G.by - (d < 0 ? 26 : 14) * z); g.strokeStyle = c; g.lineWidth = small ? 1.6 : 2.6; g.stroke(); pen.line(g, [[x, G.by - 8 * z], [x, tip + 18 * z]], c, 8 * z); pen.line(g, [[x, tip + 18 * z], [x, tip]], '#8b97a2', 3 * z); pen.dot(g, x, tip, 3.4 * z, C.ink); }
    pen.box(g, mx - W / 2, my, W, 66 * z, 8 * z, '#4a5966'); pen.box(g, mx - W * .42, my + 9 * z, W * .84, (small ? 40 : 34) * z, 4 * z, '#dff0dc'); pen.text(g, txt, mx, my + (small ? 29 : 26.5) * z, small ? 13 : 20, {halo: 0, w: 600, c: '#1e4030'});
    if (!small) for (const q of [-1, 0, 1]) pen.dot(g, mx + q * 24, my + 54, 4.6, q ? '#7d8c99' : '#e9b93c');
  };
  /* 두 자리를 이은 선과 삼각형 */
  const triangle = (g, m, G, q, a, b, o = {}) => {
    const {small, fs, w} = m, {X, Y} = G, va = M.V(q, a / 100), vb = M.V(q, b / 100), s = (vb - va) / (b - a || 1), x1 = max(4, a - 12), x2 = min(96, b + 16);
    clip(g, G.X(0), G.top - 4, G.x1 - G.X(0), G.g0 - G.top + 4, () => pen.line(g, [[X(x1), Y(va + s * (x1 - a))], [X(x2), Y(va + s * (x2 - a))]], SLO, small ? 2.2 : 3.6));
    pen.line(g, [[X(a), Y(va)], [X(a), Y(vb)], [X(b), Y(vb)]], SLOT, small ? 1.6 : 2.4, [5, 4]);
    for (const [r, v] of [[a, va], [b, vb]]) { plumb(g, m, G, X(r), Y(v), G.cy - (small ? 4 : 8)); pen.dot(g, X(r), Y(v), small ? 4.4 : 7, VOL); }
    if (o.t) { pen.text(g, `${num(va - vb, 1)} kV`, X(a) - (small ? 5 : 9), (Y(va) + Y(vb)) / 2, small ? 13 : 16, {al: 'right', c: SLOT, w: 600}); pen.text(g, `${num(b - a)} cm`, (X(a) + X(b)) / 2, Y(vb) + (small ? 10 : 16), small ? 13 : 16, {c: SLOT, w: 600}); }
  };
  const tangent = (g, m, G, q, r, o = {}) => { const {small} = m, {X, Y} = G, v = M.V(q, r / 100), s = M.slope(q, r / 100) / 100, L = o.L || 17; clip(g, G.X(0), G.top - 4, G.x1 - G.X(0), G.g0 - G.top + 4, () => pen.line(g, [[X(r - L), Y(v - s * L)], [X(r + L), Y(v + s * L)]], o.c || SLO, small ? 2.4 : 4)); pen.dot(g, X(r), Y(v), small ? 4.6 : 7.5, o.c || VOL); };

  /* 예상: 6 kV 인 금속 상자 속, 상자와 벽 사이, 벽 뒤 */
  const SPOT = [['A', 20], ['B', 60], ['C', 98]];
  const boxes = (g, m) => {
    const {small, fs, ui, w} = m, G = geo(m, -9, 110), {X, Y, by, cy, rail, g0, top} = G, z = small ? .5 : 1, a = X(1), b = X(40), wall = X(80), yT = rail - 16 * z, open = ui.box === 2;
    frame(g, m, G, {rt: 0});
    pen.line(g, curve(x => M.step(x / 100), 0, 112, X, Y, 224), VOL, small ? 3 : 5);
    if (open) { const s = small ? 2.6 : 4; pen.line(g, [[X(8), Y(6)], [X(32), Y(6)]], SLO, s); pen.line(g, [[X(47), Y(M.step(.47))], [X(73), Y(M.step(.73))]], SLO, s); }
    /* 상자: 앞면을 잘라 속이 보이게 */
    for (const x of [a + 14 * z, b - 14 * z]) { pen.box(g, x - 7 * z, by - 12 * z, 14 * z, 12 * z, 2, '#b5d5e6'); }
    pen.box(g, a, yT, b - a, by - 11 * z - yT, 5 * z, '#8d99a6'); pen.box(g, a + 8 * z, yT + 8 * z, b - a - 16 * z, by - 27 * z - yT, 2, '#f1effa'); pen.box(g, a + 2 * z, yT + 2 * z, b - a - 4 * z, 3 * z, 1, '#c8d1d9');
    pen.box(g, wall - 6 * z, yT, 12 * z, by - yT, 2, '#8d99a6'); pen.box(g, wall - 3 * z, yT + 2 * z, 3 * z, by - yT - 4 * z, 1, '#c8d1d9');
    for (let i = 0; i < 4; i++) { const y = mix(yT + 14 * z, by - 26 * z, i / 3); sign(g, b - 3 * z, y, small ? 2.6 : 4.4, 1, '#c23a2b', small ? 1.5 : 2.2); sign(g, wall - 3 * z, y, small ? 2.6 : 4.4, -1, '#2360c4', small ? 1.5 : 2.2); }
    const gx = wall + 22 * z; pen.line(g, [[wall + 6 * z, by - 12 * z], [gx, by - 12 * z], [gx, by + 6 * z]], '#4d5b69', 2 * (small ? .8 : 1)); for (let i = 0; i < 3; i++) pen.line(g, [[gx - (12 - i * 4) * z, by + (6 + i * 5) * z], [gx + (12 - i * 4) * z, by + (6 + i * 5) * z]], '#4d5b69', small ? 1.3 : 2);
    pen.line(g, [[b + 4, rail], [X(110), rail]], '#aeb8c2', small ? 1.6 : 3);
    SPOT.forEach(([n, x], i) => {
      const v = M.step(x / 100), e = M.stepE(x / 100), xx = X(x);
      pen.dot(g, xx, Y(v), small ? 4.4 : 7, VOL);
      pen.chip(g, small ? n : `${n} ${num(v)} kV`, xx + (i === 1 ? (small ? 15 : 46) : 0), Y(v) + (i === 0 ? (small ? 17 : 27) : i === 1 ? (small ? -9 : -14) : small ? -15 : -26), fs, {c: VOL, W: w});
      if (open) { const p = hang(g, m, G, xx, e * (still ? 1 : ease(m.t / 1.2)), {sway: still ? 0 : .02 * sin(m.t * 3 + i)}); if (e) { const q = arrowE(g, m, p[0] + (small ? 5 : 9), p[1], small ? 4 : 7, {}); if (!small) pen.text(g, `${num(e)} kV/m`, (p[0] + q) / 2 + 6, p[1] + 20, 15, {c: EF, w: 600}); } }
      else { pen.box(g, xx - 6 * z, rail - 4 * z, 12 * z, 8 * z, 2, '#4d5b69'); pen.line(g, [[xx, rail + 3], [xx, rail + 16 * z]], '#5b4a78', 1.6); pen.text(g, '?', xx, rail + G.L * .72, small ? 15 : 24, {c: EF, w: 600}); }
    });
  };
  const SEQ = [60, 45, 35, 31, 30], AT = [0, 2.6, 5, 7.2, 9.2], LONG = 13.5;
  const closer = t => { if (still) return {i: 4, b: 30.02}; const u = t % LONG; let i = 0; while (i < 4 && u >= AT[i + 1]) i++; const k = i < 4 ? ease((u - AT[i + 1] + .9) / .9) : 0; return {i, b: i === 4 ? 30.02 : mix(SEQ[i], max(30.02, SEQ[i + 1]), k)}; };
  /* 돋보기: 두 자리 둘레를 삼각형이 꽉 차게 늘려 본다 */
  const lens = (g, m, G, a, b, q) => {
    const {small} = m, x = G.X(small ? 54 : 58), r = small ? 33 : 62, y = G.top + (small ? 26 : 44), d = b - a, s = r * 1.05 / d, va = M.V(q, a / 100), vb = M.V(q, b / 100), sv = d > .1 ? r * .8 / (va - vb) : r * .8 / (M.E(q, a / 100) * d / 100), mx = (a + b) / 2, mv = (va + vb) / 2;
    pen.line(g, [[x - r * .72, y + r * .72], [G.X(a) + (small ? 5 : 9), G.Y(va) - 3]], '#a9b3bd', small ? 3 : 6);
    pen.dot(g, x, y, r + (small ? 2.5 : 5), '#8d99a6'); pen.dot(g, x, y, r, '#fff');
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    const X = v => x + (v - mx) * s, Y = v => y - (v - mv) * sv, D = d * 1.1;
    pen.line(g, curve(v => M.V(q, v / 100), max(3, mx - D), mx + D, X, Y, 60), VOL, small ? 3 : 5); pen.line(g, [[X(a - d), Y(va + (va - vb))], [X(b + d), Y(vb - (va - vb))]], SLO, small ? 2 : 3);
    pen.dot(g, X(a), Y(va), small ? 3.4 : 6, VOL); pen.dot(g, X(b), Y(vb), small ? 3.4 : 6, VOL);
    g.restore();
  };
  const NS = [3, 6, 24];
  const slopePart = {
    k: '기울기', nick: '전위의 기울기', s: {Q: 100, r: 30}, b: {Q: 100, r: 30}, act: 'r', cols: '1fr .95fr 1.1fr 1.2fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '금속 공의 전하', u: 'nC', min: 20, max: 120, step: 10, x0: 0, c: CHG},
      r: {i: 1, at: [0, 1], n: '공까지의 거리', u: 'cm', min: 20, max: 90, step: 5, x0: 15, c: WHERE},
      V: {at: [1, 0], n: '전위', u: 'kV', d: 1, fmt: v => trim(v, 2), c: VOL, f: s => M.V(s.Q, s.r / 100), e: s => `${tint(CHG, trim(M.kq(s.Q), 2))} ÷ ${tint(WHERE, trim(s.r / 100, 2) + ' m')}`},
      G: {at: [2, .5], n: '전위의 기울기', u: 'kV/m', d: 1, fmt: v => trim(v, 1), c: SLO, t: SLOT, f: s => M.slope(s.Q, s.r / 100), e: s => `−${tint(VOL, trim(M.V(s.Q, s.r / 100), 2) + ' kV')} ÷ ${tint(WHERE, trim(s.r / 100, 2) + ' m')}`, hi: () => .5},
      E: {at: [3, .5], n: '전기장', u: 'kV/m', d: 1, fmt: v => trim(v, 1), c: EF, f: s => M.E(s.Q, s.r / 100), e: () => '부호만 반대예요'},
    },
    l: [['Q', 'V'], ['r', 'V', '멀수록 낮아요'], ['V', 'G', '접선의 기울기'], ['G', 'E', '내려가는 쪽']],
    steps: [
      {
        k: '예상', h: '전기장이 가장 센 곳은<br>어디일까요?', p: '왼쪽 금속 상자는 6 kV, 오른쪽 금속 벽은 0 kV예요. 위 그래프는 자리마다 잰 전위예요. 가벼운 알갱이를 실에 매달면 전기장이 센 만큼 기울어요.',
        show: [], lit: [], fix: 1, ui: {box: 1}, ask: ['전위가 높은 A', '비탈인 B', '세 곳 모두 같다'],
        a: {h: '전위가 높은 A가 아니라<br>비탈인 B가 가장 세요', show: [], ui: {box: 2}, p: ['A는 가장 높지만 평평해요. 옆으로 가도 전위가 그대로라서 전기장이 0이에요. 높이가 아니라 기울기를 봐야 해요.', '맞아요. A와 C는 높이가 달라도 둘 다 평평해서 전기장이 0이에요. 높이가 아니라 기울기를 봐야 해요.', 'B에서만 알갱이가 기울었어요. A와 C는 평평해서 전기장이 0이에요. 높이가 아니라 기울기를 봐야 해요.']},
        go: '기울기는 어떻게 잴까요?',
      },
      {
        k: '재기', h: '두 자리의 전위차를<br>거리로 나누면 기울기예요', p: '30 cm는 3 kV, 60 cm는 1.5 kV예요. 0.3 m 가는 동안 1.5 kV가 떨어졌으니 1 m마다 5 kV꼴이에요. 그런데 이 값은 두 자리 사이의 평균일 뿐이에요.',
        s: {Q: 100, r: 30}, show: ['V'], lit: ['r', 'V'], fix: 1, ui: {two: 1},
      },
      {
        k: '좁히기', h: '두 자리를 바짝 좁히면<br>그 자리의 기울기가 돼요', p: '멀리 떨어진 두 자리를 이은 선은 곡선과 어긋나요. 좁힐수록 5, 6.7, 8.6, 9.7로 커지다가 <b>접선의 기울기</b> 10에 다가가요. 돋보기로 보면 곡선이 곧은 선처럼 보여요.',
        s: {Q: 100, r: 30}, show: ['V', 'G'], lit: ['r', 'V', 'G'], fix: 1, ui: {near: 1},
      },
      {
        k: '제곱', h: '전위는 거리로, 기울기는<br>거리의 제곱으로 나눠요', p: '두 자리의 평균 기울기는 0.9를 두 거리의 곱으로 나눈 값이에요. 두 자리가 겹치면 곱은 정사각형이 돼요. 그래서 0.9 ÷ 0.3² = 10 kV/m, <b>E = kq/r²</b>이에요.',
        s: {Q: 100, r: 30}, show: ['V', 'G', 'E'], lit: ['r', 'V', 'G'], fix: 1, ui: {sq: 1},
      },
      {
        k: '방향', h: '전기장은 전위가<br>내려가는 쪽을 향해요', p: '+전하 둘레는 바깥으로 갈수록 낮아져서 전기장도 바깥쪽이에요. −전하 둘레는 바깥이 더 높아서 전기장이 안쪽을 향해요. 그래서 기울기와 부호가 반대예요.',
        s: {Q: 100, r: 30}, show: ['V', 'G', 'E'], lit: ['G', 'E'], fix: 1, ui: {sign: 1},
      },
      {
        k: '모으기', h: '전기장을 거리만큼 모으면<br>다시 전위차가 돼요', p: '좁은 띠 하나의 넓이는 그 사이에서 떨어진 전위예요. 30 cm에서 60 cm까지 띠를 잘게 나눠 쌓을수록 전압계가 가리키는 1.5 kV에 딱 맞아요.',
        s: {Q: 100, r: 30}, show: ['V', 'G', 'E'], lit: ['V', 'E'], fix: 1, ui: {area: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.r)} cm에서 전위는 ${trim(M.V(s.Q, s.r / 100), 2)} kV,<br>전기장은 ${num(M.E(s.Q, s.r / 100), 1)} kV/m예요`, p: '알갱이를 좌우로 끌어 보세요. 거리가 2배면 전위는 절반, 전기장은 4분의 1이 돼요. <b>E = −dV/dr</b>',
        s: {Q: 100, r: 40}, b: {Q: 100, r: 30}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 자리의 전위를 쟀어요.<br>그 사이의 전기장은 얼마일까요?', p: '어느 물체에서 20 cm 떨어진 곳은 8 kV, 25 cm 떨어진 곳은 6 kV예요. 두 자리가 가까우니 그 사이는 곧은 비탈로 보아도 돼요.',
            s: {Q: 100, r: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {tab: 1}, after: {tab: 2}, ask: ['0.4 kV/m', '40 kV/m', '160 kV/m'], ok: 1,
            yes: '맞았어요. 40 kV/m예요', yp: '전위차는 8 − 6 = 2 kV, 거리는 0.05 m예요. 2 ÷ 0.05 = 40 kV/m이고, 전위가 낮은 25 cm 쪽을 향해요.',
            why: ['2를 5로 나눈 값이에요. 5 cm를 m로 바꾸면 얼마일까요?', '', '8 kV를 그대로 나눈 값이에요. 전기장은 높이가 아니라 떨어진 만큼으로 정해져요.'],
          },
          {
            h: '알갱이를 2배 멀리 옮겼어요.<br>처음과 똑같이 기울게 하세요', p: '30 nC에서 30 cm 떨어져 있던 알갱이를 60 cm로 옮겼더니 덜 기울었어요. 금속 공의 전하를 바꿔 보세요.',
            s: {Q: 30, r: 60}, b: {Q: 30, r: 60}, act: 'Q', show: [], fix: ['r'], ui: {same: 1}, btn: '확인', after: {same: 2}, ok: m => m.s.Q === 120,
            yes: '맞았어요. 120 nC이에요', yp: '거리가 2배면 기울기는 4분의 1이니 전하를 4배로 늘려야 해요. 1.08 ÷ 0.6² = 3 kV/m로 처음과 같아요. 전위는 0.9 kV에서 1.8 kV로 2배가 됐지요.',
            no: ({s}) => (s.Q === 60 ? '전위는 0.9 kV로 처음과 같아졌어요. 그런데 비탈은 아직 절반이에요.' : s.Q < 60 ? '아직 많이 모자라요. 거리가 2배면 기울기는 몇 분의 1이 될까요?' : `지금은 ${num(M.E(s.Q, .6), 1)} kV/m예요. 처음의 3 kV/m보다 약해요.`),
          },
          {
            h: '전위가 0인 곳에서는<br>전기장도 0일까요?', p: '그래프가 0 kV를 지나는 자리 P를 보세요. 왼쪽 판은 +2 kV, 오른쪽 판은 −2 kV이고 사이는 10 cm예요.',
            s: {Q: 100, r: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {zero: 1}, after: {zero: 2}, ask: ['0이다', '20 kV/m이다', '40 kV/m이다'], ok: 2,
            yes: '맞았어요. 40 kV/m예요', yp: 'P의 높이는 0이지만 비탈은 그대로예요. 4 kV가 0.1 m에 걸쳐 떨어지니 4 ÷ 0.1 = 40 kV/m예요. 어디를 0으로 잡아도 기울기는 바뀌지 않아요.',
            why: ['높이가 0이라는 뜻이에요. P에서 선이 평평한지 기울었는지 보세요.', '한쪽 판의 2 kV만 센 값이에요. +2 kV에서 −2 kV까지 모두 얼마나 떨어질까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'r', x: G.X(m.s.r), y: G.rail + G.L * cos(M.lean(M.E(m.s.Q, m.s.r / 100))), r: 36}]; },
    pull(m, id, x) { const G = geo(m); m.set({r: clamp(round(((x - G.x0) / G.k + G.lo) / 5) * 5, 20, 90)}, 'r'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, G = geo(m), {X, Y, by, cy, rail, g0, top} = G, q = s.Q, r = s.r, px = small ? 13 : 15;
      room(g, w, h, m, by);
      if (ui.box) return boxes(g, m);
      if (ui.sign) return twoSigns(g, w, h, m);
      if (ui.zero) return zero(g, w, h, m);
      if (ui.sq) return square(g, m, G);
      if (ui.area) return area(g, m, G);
      if (ui.tab) {
        const on = ui.tab === 2, X2 = v => mix(G.x0 + (small ? 10 : 20), G.x1, (v - 15) / 17), G2 = {...G, X: v => X2(v)};
        card(g, G.lx, top - (small ? 13 : 27), w - G.lx - (small ? 4 : 24), g0 - top + (small ? 30 : 58));
        const Y2 = v => g0 - (g0 - top) * (v - 4) / 5.4;
        pen.text(g, small ? 'kV' : '전위 (kV)', G.lx + (small ? 5 : 12), top - (small ? 4 : 9), px, {al: 'left', halo: 0, c: VOL, w: 600}); pen.line(g, [[G.x0, top], [G.x0, g0], [G.x1, g0]], '#8b97a2', 1.8);
        for (const v of [6, 8]) { pen.line(g, [[G.x0, Y2(v)], [G.x1, Y2(v)]], '#efedf5', 1.2); pen.text(g, `${v}`, G.x0 - (small ? 6 : 11), Y2(v), px, {al: 'right', halo: 0, c: C.soft}); }
        for (const v of [20, 25]) { pen.text(g, `${v} cm`, X2(v), g0 + (small ? 9 : 15), px, {halo: 0, c: C.soft}); plumb(g, m, G, X2(v), Y2(v === 20 ? 8 : 6), cy); }
        if (on) { pen.line(g, [[X2(17), Y2(9.2)], [X2(28.4), Y2(4.64)]], SLO, small ? 2.6 : 4); pen.line(g, [[X2(20), Y2(8)], [X2(20), Y2(6)], [X2(25), Y2(6)]], SLOT, small ? 1.8 : 2.6, [5, 4]); pen.chip(g, '2 kV', X2(20) - (small ? 6 : 12), Y2(7), fs, {al: 'right', c: SLOT}); pen.chip(g, '0.05 m', X2(22.5), Y2(6) + (small ? 12 : 20), fs, {c: SLOT}); }
        for (const [a, v] of [[20, 8], [25, 6]]) pen.dot(g, X2(a), Y2(v), small ? 5 : 8, VOL);
        meter(g, m, {...G2, X: v => (v === 83 ? X2(29.6) : X2(v))}, 20, 25, on ? '2 kV' : '?');
        if (on) pen.arrow(g, X2(20) + (small ? 8 : 16), cy, X2(25) - (small ? 8 : 16), cy, EF, small ? 4 : 7);
        return;
      }
      frame(g, m, G);
      if (ui.same) {
        potential(g, m, G, q); globe(g, X(0), cy, G.R, q, by); railing(g, m, G, X(17), X(95));
        const e0 = M.E(30, .3), e = M.E(q, .6);
        hang(g, m, G, X(30), e0, {a: .42, c: '#9aa6b1'}); pen.chip(g, small ? '처음' : '처음 자리', X(30) + (small ? 8 : 16), rail + (small ? 13 : 20), small ? 13 : 15, {al: 'left', c: GREY});
        const p = hang(g, m, G, X(60), e);
        for (const [x, th, c] of [[p[0], M.lean(e0), 'rgba(118,131,143,.9)']]) pen.line(g, [[x - G.L * sin(M.lean(e)), rail], [x - G.L * sin(M.lean(e)) + G.L * 1.15 * sin(th), rail + G.L * 1.15 * cos(th)]], c, small ? 1.6 : 2.4, [5, 4]);
        if (ui.same === 2) { tangent(g, m, G, 120, 60, {}); arrowE(g, m, p[0] + (small ? 5 : 9), p[1], e, {k: 1.6}); pen.chip(g, '3 kV/m', p[0] + (small ? 28 : 54), p[1], fs, {al: 'left', c: EF, W: w}); }
        return;
      }
      if (ui.two || ui.near) {
        const S = ui.two ? {i: 0, b: 60} : closer(m.t), dv = M.drop(q, .3, S.b / 100);
        potential(g, m, G, q); globe(g, X(0), cy, G.R, q, by);
        if (ui.near && S.i === 4) tangent(g, m, G, q, 30, {L: 22}); else triangle(g, m, G, q, 30, S.b, {t: ui.two || S.b > 44});
        meter(g, m, G, 30, S.b, ui.near && S.i === 4 ? '거의 0' : `${num(dv, dv < .3 ? 2 : 1)} kV`);
        if (ui.two) pen.chip(g, small ? '평균 5 kV/m' : '평균 기울기 1.5 ÷ 0.3 = 5 kV/m', X(small ? 76 : 74), Y(3.4), fs, {c: SLOT, W: w});
        else {
          lens(g, m, G, 30, S.b, q);
          const L = [['60', '5.0'], ['45', '6.7'], ['35', '8.6'], ['31', '9.7'], ['접선', '10']], x = X(small ? 74 : 74), y0 = top + (small ? 1 : 4), dy = small ? 17.5 : 25;
          L.forEach(([a, v], i) => { const on = i <= S.i, me = i === S.i, c = me ? SLOT : on ? C.soft : '#c3cbd2'; pen.text(g, i < 4 ? (small ? `${a} cm` : `30~${a} cm`) : a, x, y0 + i * dy, px, {al: 'left', halo: 0, c, w: me ? 600 : 400}); pen.text(g, on ? v : '', G.x1 - (small ? 2 : 14), y0 + i * dy, small ? 14 : 17, {al: 'right', halo: 0, c, w: 600}); });
        }
        return;
      }
      /* 바꿔 보기 */
      const e = M.E(q, r / 100), sway = still ? 0 : .012 * sin(m.t * 2.4);
      if (b.r !== r || b.Q !== q) { potential(g, m, G, b.Q, 'rgba(118,131,143,.35)', small ? 2 : 3); pen.dot(g, X(b.r), Y(min(6, M.V(b.Q, b.r / 100))), small ? 4 : 6, GREY); }
      potential(g, m, G, q); tangent(g, m, G, q, r); globe(g, X(0), cy, G.R, q, by); railing(g, m, G, X(12), X(95));
      const v = M.V(q, r / 100), p = hang(g, m, G, X(r), e, {sway, v: 0});
      plumb(g, m, G, X(r), Y(v), p[1] - 8);
      const far = r > 72, tip = arrowE(g, m, p[0] + (small ? 5 : 9), p[1], min(e, 27));
      pen.chip(g, `${trim(v, 2)} kV`, X(r) + (small ? 9 : 16), Y(v) - (small ? 13 : 20), fs, {al: 'left', c: VOL, W: w});
      pen.chip(g, `${num(e, 1)} kV/m`, far ? p[0] - (small ? 12 : 22) : max(tip, p[0] + 20) + (small ? 5 : 10), p[1] + (far ? (small ? 0 : 0) : 0), fs, {al: far ? 'right' : 'left', c: EF, W: w});
      for (const k of slopePart.knobs(m)) pen.knob(g, k.x, k.y, WHERE, 'x', m.hot === 'r' || m.hold === 'r', small ? 9 : 12);
    },
  };
  /* 두 거리의 곱이 정사각형이 되기까지 */
  const square = (g, m, G) => {
    const {small, fs, w} = m, {X, cy, by, rail, top, lx} = G, S = closer(m.t), b = S.b < 30.1 ? 30 : S.b, z = G.k * (small ? .92 : .82), y1 = G.g0 + (small ? 4 : 6), x0 = X(0), v = M.chord(100, .3, max(b / 100, .3 + 1e-9));
    card(g, lx, top - (small ? 13 : 27), w - lx - (small ? 4 : 24), G.g0 - top + (small ? 30 : 58));
    const H = 30 * z, W = b * G.k, on = b <= 30.1;
    pen.box(g, x0, y1 - H, W, H, 2, on ? 'rgba(160,58,148,.3)' : 'rgba(217,100,12,.2)'); g.strokeStyle = on ? EF : SLO; g.lineWidth = small ? 2 : 3; g.strokeRect(x0, y1 - H, W, H);
    for (let i = 10; i < b; i += 10) pen.line(g, [[x0 + i * G.k, y1 - H], [x0 + i * G.k, y1]], 'rgba(120,90,140,.25)', 1); for (let i = 10; i < 30; i += 10) pen.line(g, [[x0, y1 - i * z], [x0 + W, y1 - i * z]], 'rgba(120,90,140,.25)', 1);
    pen.text(g, small ? '0.3 m' : '첫 자리 0.3 m', x0 + (small ? 7 : 12), y1 - H * .8, small ? 13 : 16, {al: 'left', c: WHERE, w: 600}); pen.text(g, `${trim(b / 100, 2)} m`, x0 + W / 2, y1 - (small ? 11 : 17), small ? 13 : 16, {c: WHERE, w: 600});
    const tx = X(small ? 63 : 65), ty = top + (small ? 12 : 26), d = small ? 25 : 46, L = [`0.9 ÷ (0.3 × ${trim(b / 100, 2)})`, `= ${num(v, 1)} kV/m`];
    if (small) { pen.text(g, L[0], G.x1 - 2, top, 14, {al: 'right', halo: 0, w: 600, c: on ? EF : SLOT}); pen.text(g, L[1], G.x1 - 2, top + 22, 17, {al: 'right', halo: 0, w: 600, c: on ? EF : SLOT}); }
    else { pen.text(g, L[0], tx, ty, 21, {al: 'left', halo: 0, w: 600, c: on ? EF : SLOT}); pen.text(g, L[1], tx, ty + d, 28, {al: 'left', halo: 0, w: 600, c: on ? EF : SLOT}); }
    if (!small) pen.text(g, on ? '두 자리가 겹쳤어요' : '두 자리의 평균 기울기', tx, ty + d * 2, 16, {al: 'left', halo: 0, c: C.soft});
    globe(g, X(0), cy, G.R, 100, by);
    for (const r of [30, b]) { pen.line(g, [[X(r), y1], [X(r), by]], 'rgba(77,95,112,.45)', 1.4, [3, 5]); pen.box(g, X(r) - (small ? 2 : 4), cy, small ? 4 : 8, by - cy, 2, r === 30 ? '#c23a2b' : '#33404b'); }
      };
  /* 전기장 그래프의 띠를 쌓기 */
  const area = (g, m, G) => {
    const {small, fs, w} = m, {X, g0, top, cy, by, x1} = G, t = still ? 9 : m.t % 12, i = t < 4 ? 0 : t < 8 ? 1 : 2, n = NS[i], S = M.strips(100, .3, .6, n), T = M.total(S), Y = e => g0 - (g0 - top) * e / 14, go = still ? n : min(n, (t - i * 4) / 2.4 * n);
    frame(g, m, G, {Y, ticks: [5, 10], name: small ? 'kV/m' : '전기장 (kV/m)', c: EF});
    const bx = X(small ? 76 : 78), bw = small ? 40 : 74, bh = (g0 - top) * .92, U = v => g0 - bh * v / 1.6;
    clip(g, X(0), top - 3, X(small ? 72 : 73) - X(0), g0 - top + 5, () => {
      S.forEach((k, j) => { if (j < go) { pen.box(g, X(k.a * 100), Y(k.E), k.d * 100 * G.k - (n > 9 ? .6 : 1.4), g0 - Y(k.E), 0, j % 2 ? 'rgba(160,58,148,.42)' : 'rgba(160,58,148,.26)'); } });
      pen.line(g, curve(r => M.E(100, r / 100), 10, 74, X, Y, 90), EF, small ? 3 : 5);
    });
    pen.box(g, bx - 3, top + (small ? 0 : 0), bw + 6, g0 - top, 4, '#f3f1f8');
    let sum = 0; S.forEach((k, j) => { if (j < floor(go + 1e-6)) { const a = U(sum), c = U(sum + k.dV); g.fillStyle = j % 2 ? 'rgba(35,96,196,.62)' : 'rgba(35,96,196,.4)'; g.fillRect(bx, c + (n > 9 ? .3 : .8), bw, a - c - (n > 9 ? .3 : .8)); sum += k.dV; } });
    pen.line(g, [[bx - (small ? 6 : 12), U(1.5)], [bx + bw + (small ? 6 : 12), U(1.5)]], VOL, small ? 1.6 : 2.4, [5, 4]);
    pen.chip(g, `${num(sum, 2)} kV`, bx + bw / 2, mix(g0, U(sum), .5), small ? 13 : 17, {c: VOL, W: w});
    if (!small) pen.text(g, `띠 ${n}개`, X(45), Y(11.6), 17, {c: EF, w: 600}); else pen.text(g, `띠 ${n}개`, X(52), Y(9.4), 13, {c: EF, w: 600});
    globe(g, X(0), cy, G.R, 100, by); meter(g, m, G, 30, 60, '1.5 kV');
  };
  /* +공과 −공: 비탈의 방향과 전기장의 방향 */
  const twoSigns = (g, w, h, m) => {
    const {small, fs, A} = m, G0 = geo(m), x0 = A.x0 + (small ? 5 : 12), W = (w - x0 - (small ? 5 : 26)) / 2, z = small ? 4 : 10;
    [1, -1].forEach((q, i) => {
      const xa = x0 + i * (W + z / 2), pw = W - z / 2, X = r => xa + (small ? 24 : 52) + r * (pw - (small ? 30 : 70)) / 70, {cy, by, g0, top, rail} = G0, t0 = top - (small ? 10 : 20), b0 = g0 + (small ? 12 : 22), Y = v => (q > 0 ? b0 - 8 - (b0 - 8 - t0 - (small ? 16 : 30)) * v / 5 : t0 + (small ? 14 : 24) - (b0 - t0 - (small ? 26 : 50)) * v / 5), P = {...G0, X, R: G0.R * (small ? .9 : .95)};
      card(g, xa, t0, pw, b0 - t0 + (small ? 4 : 8));
      pen.line(g, [[X(0) - 4, Y(0)], [X(70), Y(0)]], '#8b97a2', 1.8); pen.text(g, '0', X(0) - (small ? 8 : 14), Y(0), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
      clip(g, xa + 2, t0 + 2, pw - 4, b0 - t0 + (small ? 0 : 4), () => pen.line(g, curve(r => q * M.V(100, r / 100), 12, 70, X, Y, 90), VOL, small ? 3 : 5));
      const v = q * 3, sl = -q * .1, L = 15; pen.line(g, [[X(30 - L), Y(v - sl * L)], [X(30 + L), Y(v + sl * L)]], SLO, small ? 2.4 : 4); pen.dot(g, X(30), Y(v), small ? 4.6 : 7.5, VOL);
      pen.chip(g, `${small ? '' : '기울기 '}${q > 0 ? '−10' : '+10'}`, X(30) + (small ? 9 : 18), Y(v) + (q > 0 ? -1 : 1) * (small ? 14 : 22), fs, {al: 'left', c: SLOT, W: xa + pw});
      if (!small) pen.text(g, q > 0 ? '바깥이 낮아요' : '바깥이 높아요', xa + pw - 14, q > 0 ? t0 + 20 : b0 - 10, 15, {al: 'right', halo: 0, c: C.soft});
      globe(g, X(0), cy, P.R, q * 100, by); railing(g, m, P, X(small ? 13 : 10), X(68));
      const p = hang(g, m, P, X(34), q * 10, {sway: still ? 0 : .015 * sin(m.t * 2.4 + i)}); const s = q * (small ? 5 : 9), tip = arrowE(g, m, p[0] + s, p[1], q * 10, {k: small ? .9 : .85});
      if (!small) pen.text(g, `${q > 0 ? '+' : '−'}100 nC`, X(0), by + 17, 15, {halo: 0, w: 600, c: '#5a4630'});
    });
  };
  /* 0 을 지나는 비탈 */
  const zero = (g, w, h, m) => {
    const {small, fs, ui} = m, G = geo(m, -1.5, 12), {X, top, g0, cy, by, rail, lx} = G, on = ui.zero === 2, Y = v => mix(g0 + (small ? 8 : 12), top + (small ? 2 : 0), (v + 2.6) / 5.2), z = small ? .5 : 1;
    card(g, lx, top - (small ? 13 : 27), w - lx - (small ? 4 : 24), g0 - top + (small ? 30 : 58));
    for (const v of [-2, 0, 2]) { pen.line(g, [[X(-.4), Y(v)], [X(11.6), Y(v)]], v ? '#efedf5' : '#8b97a2', v ? 1.2 : 1.8); pen.text(g, v > 0 ? '+2' : num(v), X(-.4) - (small ? 5 : 9), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, small ? 'kV' : '전위 (kV)', lx + (small ? 5 : 12), top - (small ? 4 : 9), small ? 13 : 15, {al: 'left', halo: 0, c: VOL, w: 600});
    pen.line(g, [[X(0), Y(2)], [X(10), Y(-2)]], on ? SLO : VOL, small ? 3 : 5); pen.dot(g, X(5), Y(0), small ? 5 : 8, VOL); pen.chip(g, small ? 'P' : 'P 0 kV', X(5) + (small ? 13 : 16), Y(0) - (small ? 13 : 22), fs, {al: 'left', c: VOL});
    if (on) { pen.line(g, [[X(0), Y(2)], [X(0), Y(-2)], [X(10), Y(-2)]], SLOT, small ? 1.8 : 2.6, [5, 4]); pen.chip(g, '4 kV', X(0) + (small ? 6 : 12), Y(-.9), fs, {al: 'left', c: SLOT}); pen.chip(g, '0.1 m', X(6.4), Y(-2) - (small ? 3 : 0), fs, {c: SLOT}); }
    for (const [x, q] of [[X(0), 1], [X(10), -1]]) { pen.box(g, x - (q > 0 ? 12 * z : 0), rail - 6 * z, 12 * z, by - rail + 6 * z, 2, '#8d99a6'); for (let i = 0; i < 4; i++) sign(g, x - q * 6 * z, mix(rail + 8 * z, by - 14 * z, i / 3), small ? 2.4 : 4.2, q, q > 0 ? '#b3301f' : '#1d50a8', small ? 1.5 : 2.2); }
    pen.line(g, [[X(0) + 1, rail], [X(10) - 1, rail]], '#b5d5e6', small ? 2 : 4);
    if (on) { const p = hang(g, m, G, X(5), 40 * (still ? 1 : ease(m.t / 1)), {v: 0}); pen.arrow(g, p[0] + (small ? 5 : 9), p[1], p[0] + (small ? 60 : 130), p[1], EF, small ? 4 : 7); pen.chip(g, '40 kV/m', p[0] + (small ? 34 : 70), p[1] + (small ? 15 : 24), fs, {c: EF}); }
    else { pen.line(g, [[X(5), rail], [X(5), rail + 16 * z]], '#5b4a78', 1.6); pen.text(g, '?', X(5), rail + G.L * .8, small ? 16 : 26, {c: EF, w: 600}); }
  };

  /* ══ 2. 더하기 ══ 자리는 m, 전위 kV. A 는 늘 +100 nC */
  const AQ = 100, cs = s => M.pair(AQ, s.b), here = s => M.at(cs(s), s.x / 100, s.y || 0), nq = v => `${v > 0 ? '+' : ''}${num(v)} nC`;
  const RAMP = {p: [[247, 244, 252], [244, 199, 190], [226, 110, 92], [196, 62, 46]], n: [[247, 244, 252], [190, 212, 242], [104, 153, 218], [44, 98, 184]]};
  const shade = (v, cap) => { const L = v >= 0 ? RAMP.p : RAMP.n, u = clamp(abs(v) / cap, 0, 1) ** .72 * 3, i = min(2, floor(u)); return L[i].map((c, j) => mix(c, L[i + 1][j], u - i)); };
  /* 전위를 높이로 세운 모형 */
  const geoL = m => { const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 4 : 6), x1 = w - (small ? 4 : 24), W = x1 - x0, H = h - A.y0, z = W / 1.5, all = ui.hill > 1; return {x0, x1, cx: (x0 + x1) / 2, cy: A.y0 + H * (all ? .8 : .49), z, sq: (small ? .3 : .34), up: H / (all ? 14.4 : 23), cap: 7, T: null}; };
  const skin = {};
  const terrain = (g, m, G, L) => {
    const q = m.q || 1, key = [L.map(c => [c.q, c.x, c.y].join()).join('/'), m.w, m.h, G.cx, G.cy, q].join();
    const cvs = skin.cv || (skin.cv = document.createElement('canvas'));
    if (skin.key !== key) {
      skin.key = key; cvs.width = max(1, round(m.w * q)); cvs.height = max(1, round(m.h * q));
      const c = cvs.getContext('2d'), nx = 120, ny = 48, X = i => -.74 + 1.48 * i / nx, Yy = j => .44 - .88 * j / ny, {cap, sq, up, z} = G, f = [];
      c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, m.w, m.h); c.lineJoin = 'round';
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = clamp(M.at(L, X(i), Yy(j)).V, -cap, cap); f.push([G.cx + X(i) * z, G.cy - Yy(j) * z * sq - v * up, v]); }
      const F = (i, j) => f[j * (nx + 1) + i];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = F(i, j), b = F(i + 1, j), d = F(i + 1, j + 1), e = F(i, j + 1), v = (a[2] + b[2] + d[2] + e[2]) / 4, lit = clamp(1 + (b[2] - a[2]) * .07 + (e[2] - a[2]) * -.05, .78, 1.1), col = shade(v, cap).map(k => round(min(255, k * lit)));
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); c.fillStyle = `rgb(${col.join()})`; c.fill(); c.strokeStyle = `rgb(${col.join()})`; c.lineWidth = .8; c.stroke();
        if (i % 3 === 0) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.strokeStyle = 'rgba(80,60,120,.2)'; c.lineWidth = .8; c.stroke(); }
        if (j % 3 === 0) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = 'rgba(80,60,120,.2)'; c.lineWidth = .8; c.stroke(); }
      }
    }
    g.drawImage(cvs, 0, 0, m.w, m.h);
  };
  const lift = (G, L, x, y) => { const v = clamp(M.at(L, x, y).V, -G.cap, G.cap); return [G.cx + x * G.z, G.cy - y * G.z * G.sq - v * G.up]; };
  const hills = (g, m) => {
    const {s, small, fs, ui, w} = m, G = geoL(m), L = cs(s), t = still ? .55 : m.t % 3.6;
    terrain(g, m, G, L); veil(g, m, m.h);
    for (const [q, x] of [[AQ, -.3], [s.b, .3]]) { const [X, Y] = [G.cx + x * G.z, G.cy - clamp(q, -1, 1) * G.cap * G.up]; g.save(); g.translate(X, Y); g.scale(1, .5); sign(g, 0, 0, small ? 8 : 15, q, '#fff', small ? 3 : 5); g.restore(); pen.chip(g, nq(q), X + (small ? 0 : 0), q > 0 ? Y - (small ? 24 : 42) : Y + (small ? 24 : 42), fs, {c: q > 0 ? CHG : NEG, W: w}); }
    const roll = s.b < 0, u = roll ? ease(clamp((t - .7) / 1.6, 0, 1)) * .15 : 0, [X, Y] = lift(G, L, u, 0), [X0, Y0] = lift(G, L, 0, 0), r = small ? 7 : 12;
    if (roll) { pen.line(g, [[X0, Y0], ...Array.from({length: 12}, (_, i) => lift(G, L, .15 * (i + 1) / 12, 0))], 'rgba(255,255,255,.75)', small ? 2 : 3, [4, 5]); }
    pen.ball(g, X, Y - r * .8, r, '#e98b7c'); sign(g, X, Y - r * .8, r * .5, 1);
    const cx = X0 - (small ? 8 : 0), ty = roll ? Y0 - (small ? 46 : 92) : Y0 + (small ? 24 : 34);
    pen.chip(g, `전위 ${kv(M.at(L, 0).V).replace('.0', '')} kV`, cx + (small ? 0 : 0), ty, fs + (small ? 0 : 1), {c: VOL, W: w}); pen.chip(g, `전기장 ${num(M.at(L, 0).E)} kV/m`, cx, ty + (small ? 24 : 32), fs + (small ? 0 : 1), {c: EF, W: w});
    if (!small) pen.text(g, '높이가 전위예요. 뾰족한 끝은 잘라 그렸어요', G.x1 - 10, m.h - 18, 14, {al: 'right', c: C.soft});
  };
  /* 위에서 본 지도: 색이 전위 */
  const geoM = (m, f) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 24), y0 = A.y0 - (small ? 2 : 0), y1 = h - (small ? 6 : 18), W = x1 - x0, H = y1 - y0, z = max(W / 1.5, H / .92), cy = y0 + H * (f || .66); return {x0, x1, y0, y1, W, H, z, cx: (x0 + x1) / 2 + (m.ui.dx || 0) * z, cy, X: v => (x0 + x1) / 2 + (m.ui.dx || 0) * z + v * z, Y: v => cy - v * z}; };
  const atlas = {};
  const map = (g, m, G, L, o = {}) => {
    const {small} = m, n = small ? 240 : 380, k = round(n * G.H / G.W), key = [L.map(c => [round(c.q * 10), c.x, c.y].join()).join('/'), n, k, G.cx.toFixed(1), G.cy.toFixed(1)].join(), cvs = atlas.cv || (atlas.cv = document.createElement('canvas'));
    if (atlas.key !== key) {
      atlas.key = key; cvs.width = n; cvs.height = k; const c = cvs.getContext('2d'), im = c.createImageData(n, k), d = im.data;
      for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const x = (G.x0 + (i + .5) / n * G.W - G.cx) / G.z, y = (G.cy - G.y0 - (j + .5) / k * G.H) / G.z; let v = 0; for (const q of L) v += M.K * q.q / max(.045, hypot(x - q.x, y - q.y)); const b = shade(round(v / .75) * .75, 9), p = 4 * (j * n + i); d[p] = b[0]; d[p + 1] = b[1]; d[p + 2] = b[2]; d[p + 3] = 255; }
      c.putImageData(im, 0, 0);
    }
    clip(g, G.x0, G.y0, G.W, G.H, () => { g.drawImage(cvs, G.x0, G.y0, G.W, G.H); }, small ? 10 : 16);
  };
  const ball2 = (g, m, G, c, n) => { const {small, fs, w} = m, R = (small ? 13 : 23) * (m.ui.plan ? 1.5 : 1); pen.dot(g, G.X(c.x), G.Y(c.y) + (small ? 2 : 4), R, 'rgba(40,30,80,.2)'); pen.dot(g, G.X(c.x), G.Y(c.y), R + (small ? 1.6 : 2.6), '#fff'); globe(g, G.X(c.x), G.Y(c.y), R, c.q); pen.chip(g, `${n} ${nq(c.q)}`, G.X(c.x), G.Y(c.y) + R + (small ? 13 : 20), small ? 13 : 15, {c: c.q > 0 ? CHG : c.q < 0 ? NEG : C.soft, W: w}); };
  const probe = (g, m, x, y, n = 'P', o = {}) => { const {small, fs} = m; pen.dot(g, x, y, small ? 6 : 10, '#fff'); pen.dot(g, x, y, small ? 4 : 7, C.ink); if (n) pen.text(g, n, x + (o.dx ?? (small ? -13 : -22)), y + (o.dy ?? 0), small ? 15 : 19, {w: 600}); };
  /* 화살표 여러 개를 이어 붙여 더한다. k 는 kV/m 마다 몇 px */
  const sumArrows = (g, m, x, y, P, k, o = {}) => {
    const {small, fs, w} = m, aw = small ? 3.6 : 6; let X = x, Y = y;
    P.parts.forEach((p, i) => { const c = p.q < 0 ? NEG : '#d9775f'; pen.arrow(g, x, y, x + p.Ex * k, y - p.Ey * k, i ? '#8e6fc0' : '#cf7a3a', aw); if (i) pen.line(g, [[X, Y], [X + p.Ex * k, Y - p.Ey * k]], 'rgba(142,111,192,.7)', small ? 1.6 : 2.4, [6, 5]); X += p.Ex * k; Y -= p.Ey * k; });
    if (o.all !== 0 && P.E * k > 4) pen.arrow(g, x, y, x + P.Ex * k, y - P.Ey * k, EF, small ? 5 : 9);
    return [X, Y];
  };
  /* 전하마다 전위를 쌓은 막대 */
  const stack = (g, m, x, y, W, H, vs, top, o = {}) => {
    const {small} = m, z = o.z || y + H; card(g, x, y, W, H + 0, 10);
    const y1 = y + H - (small ? 22 : 34), k = (H - (small ? 44 : 78)) / top, bx = x + W * .28, bw = W * .44; let v = 0;
    pen.text(g, '전위', x + W / 2, y + (small ? 12 : 20), small ? 13 : 15, {halo: 0, w: 600, c: VOL});
    vs.forEach((q, i) => { pen.box(g, bx, y1 - (v + q) * k + 1, bw, q * k - 1.4, 2, i % 2 ? '#b9a2e0' : '#e8ab82'); if (q * k > 15) pen.text(g, trim(q, 1), x + W / 2, y1 - (v + q / 2) * k, small ? 13 : 16, {halo: 0, w: 600}); v += q; });
    pen.line(g, [[bx - 5, y1], [bx + bw + 5, y1]], '#8b97a2', 1.8); pen.text(g, `${trim(v, 1)} kV`, x + W / 2, y1 + (small ? 11 : 17), small ? 13 : 17, {halo: 0, w: 600, c: VOL});
  };
  /* 두 공을 지나는 선 위의 전위 그래프 */
  const geoG = m => { const G = geo(m, -50, 50); G.cy = G.by - (m.small ? 26 : 62); const mid = mix(G.top, G.g0 + (m.small ? 10 : 18), .5), H = (G.g0 + (m.small ? 14 : 28) - G.top) / 2; G.Y = v => mid - v * H / 7.4; G.y0 = G.top - (m.small ? 10 : 24); G.y1 = G.g0 + (m.small ? 20 : 38); return G; };
  const bars = (g, m) => {
    const {small, fs, s, w} = m, G = geoG(m), {X, Y, lx, by, cy} = G, L = cs(s), t = still ? 9 : m.t % 8.5, u = ease((t - 2) / 1.8), c1 = still || t > 4.1 ? 1 : 0, bw = 3 * G.k;
    card(g, lx, G.y0, w - lx - (small ? 4 : 24), G.y1 - G.y0);
    pen.text(g, small ? 'kV' : '전위 (kV)', lx + (small ? 5 : 12), G.y0 + (small ? 11 : 19), small ? 13 : 15, {al: 'left', halo: 0, c: VOL, w: 600});
    for (const v of [-5, 5]) { pen.line(g, [[X(-48), Y(v)], [X(48), Y(v)]], '#efedf5', 1.2); if (v > 0 || !small) pen.text(g, num(v), X(-50) - (small ? 2 : 6), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, '0', X(-50) - (small ? 2 : 6), Y(0), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
    clip(g, X(-50), G.y0 + 3, X(50) - X(-50), G.y1 - G.y0 - 6, () => {
      for (let x = -46; x <= 46; x += 4) {
        const p = M.at(L, x / 100), a = p.parts[0].V, b = p.parts[1].V, lo = clamp(a, -9, 9), X1 = X(x) - bw / 2;
        if (min(p.parts[0].r, p.parts[1].r) < .055) continue;
        g.fillStyle = 'rgba(232,151,108,.85)'; g.fillRect(X1, Y(lo), bw, Y(0) - Y(lo));
        const o = lo * u, y1 = Y(o), y2 = Y(o + b); g.fillStyle = u > .98 ? 'rgba(120,140,215,.55)' : 'rgba(120,140,215,.78)'; g.fillRect(X1 + (u < .98 ? 0 : 0), min(y1, y2), bw, abs(y2 - y1));
      }
      if (c1) for (const [a, b] of [[-50, -34], [-26.4, 26.4], [33.4, 50]]) pen.line(g, curve(x => clamp(M.at(L, x / 100).V, -12, 12), a, b, X, Y, 60), VOL, small ? 3 : 5);
    });
    pen.line(g, [[X(-50), Y(0)], [X(50), Y(0)]], '#8b97a2', 1.8);
    globe(g, X(-30), cy, G.R, AQ, by); globe(g, X(30), cy, G.R, s.b, by); pen.line(g, [[X(0), Y(0)], [X(0), cy]], 'rgba(77,95,112,.4)', 1.4, [3, 5]); probe(g, m, X(0), cy, 'P');
    if (!small) { pen.text(g, nq(AQ), X(-30), by + 17, 15, {halo: 0, w: 600, c: '#5a4630'}); pen.text(g, nq(s.b), X(30), by + 17, 15, {halo: 0, w: 600, c: '#5a4630'}); }
    /* 막대의 뜻 */
    [['A의 몫 3 kV', 'rgba(232,151,108,.95)', '#a8531c'], ['B의 몫 −1.5 kV', 'rgba(120,140,215,.95)', '#4a4fa8']].forEach(([n, c, k], i) => { const x = X(small ? 6 : 8), y = G.y0 + (small ? 13 : 24) + i * (small ? 18 : 27); pen.box(g, x, y - (small ? 5 : 7), small ? 10 : 14, small ? 10 : 14, 3, c); pen.text(g, n, x + (small ? 15 : 22), y, small ? 13 : 16, {al: 'left', halo: 4, c: k, w: 600}); });
    if (c1) { pen.dot(g, X(0), Y(1.5), small ? 5 : 8, VOL); pen.chip(g, '3 − 1.5 = 1.5 kV', X(0) - (small ? 4 : 8), Y(small ? -3.6 : -3), fs, {al: 'right', c: VOL, W: w}); }
  };
  /* 두 갈래 길 */
  const knot = L => { const p = []; for (let i = 0; i < L.length - 1; i++) { const a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(L.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24; p.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } p.push(L[L.length - 1]); return p; };
  const WAY = [knot([[0, .4], [0, .2], [0, 0]]), knot([[0, .4], [-.3, .4], [-.56, .16], [-.52, -.14], [-.24, -.24], [0, -.16], [0, 0]])], DONE = WAY.map(p => M.along(M.pair(100, 100), p));
  const paths = (g, m) => {
    const {small, fs, w} = m, G = geoM(m, .66), L = M.pair(100, 100), t = still ? 99 : m.t % 9, col = ['#1f7f4c', '#d9640c'], tx = ['#1f7f4c', '#b34f05'];
    map(g, m, G, L); L.forEach((c, i) => ball2(g, m, G, c, 'AB'[i]));
    WAY.forEach((p, i) => {
      const q = p.map(([x, y]) => [G.X(x), G.Y(y)]); pen.line(g, q, 'rgba(255,255,255,.9)', small ? 5 : 8); pen.line(g, q, col[i], small ? 2.6 : 4.4);
      const u = clamp((t - .6) / (i ? 6 : 2.4), 0, 1), k = min(p.length - 1, round(u * (p.length - 1)));
      pen.dot(g, q[k][0], q[k][1], small ? 9 : 14, '#fff'); pen.ball(g, q[k][0], q[k][1], small ? 7 : 11, '#d9604e'); sign(g, q[k][0], q[k][1], small ? 3.4 : 5.5, 1);
      /* 지금까지 한 일 */
      const gw = small ? 40 : 66, x = G.x1 - (2 - i) * (gw + (small ? 5 : 10)), y = G.y0 + (small ? 8 : 16), H = small ? 116 : 226, y1 = y + H - (small ? 24 : 38), v = DONE[i][k], kk = (H - (small ? 50 : 84)) / 2.8;
      card(g, x, y, gw, H, 10); pen.text(g, i ? '돌아서' : '곧장', x + gw / 2, y + (small ? 12 : 20), small ? 13 : 15, {halo: 0, w: 600, c: tx[i]});
      pen.box(g, x + gw * .26, y1 - max(0, v) * kk, gw * .48, max(0, v) * kk, 3, col[i]); pen.line(g, [[x + gw * .14, y1], [x + gw * .86, y1]], '#8b97a2', 1.8); pen.line(g, [[x + gw * .1, y1 - 2.4 * kk], [x + gw * .9, y1 - 2.4 * kk]], '#76838f', 1.6, [4, 3]);
      pen.text(g, small ? num(v, 1) : `${num(v, 1)} μJ`, x + gw / 2, y1 + (small ? 11 : 18), small ? 13 : 16, {halo: 0, w: 600, c: tx[i]});
    });
    probe(g, m, G.X(0), G.Y(.4), '', {}); probe(g, m, G.X(0), G.Y(0), '');
    pen.chip(g, small ? '3.6 kV' : '출발 3.6 kV', G.X(0) + (small ? 9 : 16), G.Y(.4) + (small ? 0 : 0), small ? 13 : fs, {al: 'left', c: VOL, W: w}); pen.chip(g, small ? '6 kV' : '도착 6 kV', G.X(0) + (small ? 9 : 16), G.Y(0) - (small ? 11 : 18), small ? 13 : fs, {al: 'left', c: VOL, W: w});
  };
  const addPart = {
    k: '더하기', nick: '전위 더하기', s: {b: 100, x: 0, y: 0}, b: {b: 100, x: 0, y: 0}, act: 'b', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      b: {i: 1, at: [0, 0], n: '오른쪽 공 B의 전하', u: 'nC', min: -100, max: 100, step: 10, c: CHG, col: s => (s.b < 0 ? NEG : CHG), tag: () => ''},
      x: {i: 1, at: [0, 1], n: 'P의 가로 자리', u: 'cm', min: -15, max: 15, step: 5, c: WHERE, tag: () => ''},
      V: {at: [1, 0], n: '전위', u: 'kV', d: 2, fmt: v => trim(v, 2), c: VOL, f: s => here(s).V, e: s => { const [a, b] = here(s).parts; return `${trim(a.V, 2)} ${b.V < 0 ? '−' : '+'} ${trim(abs(b.V), 2)}`; }, tag: () => ''},
      E: {at: [1, 1], n: '전기장', u: 'kV/m', d: 1, fmt: v => trim(v, 1), c: EF, f: s => here(s).E, e: s => { const [a, b] = here(s).parts; return s.y ? '화살표로 더해요' : `${trim(a.E, 1)} ${b.Ex < 0 ? '−' : '+'} ${trim(b.E, 1)}`; }, tag: () => ''},
      W: {at: [2, 0], n: '+1 nC을 데려오는 일', u: 'μJ', d: 2, fmt: v => trim(v, 2), c: WORK, f: s => M.work(1, here(s).V), e: s => `1 nC × ${tint(VOL, trim(here(s).V, 2) + ' kV')}`, tag: () => ''},
      F: {at: [2, 1], n: '+1 nC이 받는 힘', u: 'μN', d: 1, fmt: v => trim(v, 1), c: C.orange, t: C.orangeT, f: s => here(s).E, e: s => `1 nC × ${tint(EF, trim(here(s).E, 1) + ' kV/m')}`, tag: () => ''},
    },
    l: [['b', 'V', '수로 더해요'], ['b', 'E'], ['x', 'V'], ['x', 'E', '화살표로 더해요'], ['V', 'W', '아주 먼 곳에서'], ['E', 'F']],
    steps: [
      {
        k: '예상', h: '+전하와 −전하의 한가운데,<br>전위와 전기장은 어떨까요?', p: '크기가 같은 +100 nC과 −100 nC이 60 cm 떨어져 있어요. P는 정확히 가운데예요.',
        s: {b: -100, x: 0, y: 0}, b: {b: -100, x: 0, y: 0}, show: [], fix: 1, ui: {plan: 1}, ask: ['둘 다 0이다', '전위만 0이다', '전기장만 0이다'],
        a: {h: '높이는 0인데<br>비탈은 가팔라요', show: ['V', 'E'], ui: {hill: 1}, p: ['전위는 3 − 3 = 0이 맞아요. 그런데 +는 밀고 −는 당겨서 두 전기장은 같은 쪽이에요. 10 + 10 = 20 kV/m예요.', '맞아요. 전위는 3 − 3 = 0이지만 +는 밀고 −는 당겨서 두 전기장은 같은 쪽이에요. 10 + 10 = 20 kV/m예요.', '거꾸로예요. 전위는 3 − 3 = 0이고, 전기장은 +가 미는 쪽과 −가 당기는 쪽이 같아서 10 + 10 = 20 kV/m예요.']},
        go: '왜 다르게 더할까요?',
      },
      {
        k: '수로', h: '전위는 방향이 없어서<br>수끼리 더하면 끝이에요', p: 'P에서 A의 몫은 0.9 ÷ 0.3 = 3 kV, B의 몫은 −0.45 ÷ 0.3 = −1.5 kV예요. 자리마다 막대를 이어 붙이면 두 공이 함께 만든 전위가 돼요.',
        s: {b: -50, x: 0, y: 0}, show: ['V'], lit: ['b', 'V'], fix: 1, ui: {bars: 1},
      },
      {
        k: '화살표', h: '전기장은 방향이 있어서<br>화살표를 이어야 해요', p: 'P는 두 공에서 똑같이 50 cm예요. 전위는 1.8 + 1.8 = 3.6 kV로 끝나요. 전기장은 3.6 + 3.6 = 7.2가 아니에요. 옆으로 가는 몫이 지워져서 5.8 kV/m만 남아요.',
        s: {b: 100, x: 0, y: .4}, show: ['V', 'E'], lit: ['V', 'E'], fix: 1, ui: {arrows: 1},
      },
      {
        k: '고개', h: '+전하 둘의 가운데는<br>높은데 평평해요', p: '두 산 사이의 고갯마루예요. 전위는 3 + 3 = 6 kV로 높지만 전기장은 10 − 10 = 0이라 +전하를 살며시 놓으면 가만히 있어요.',
        s: {b: 100, x: 0, y: 0}, show: ['V', 'E', 'F'], lit: ['V', 'E', 'F'], fix: 1, ui: {hill: 2},
      },
      {
        k: '한 일', h: '어느 길로 옮겨도<br>한 일은 똑같아요', p: '+1 nC을 3.6 kV에서 6 kV까지 옮기면 6 − 3.6 = 2.4 μJ의 일을 해요. 멀리 돌아도 끝은 같아요. 아주 먼 0 kV에서 데려왔다면 6 μJ이지요. <b>W = qΔV</b>',
        s: {b: 100, x: 0, y: 0}, show: ['V', 'E', 'F', 'W'], lit: ['V', 'W'], fix: 1, ui: {ways: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = here(s); return `P의 전위는 ${trim(p.V, 2)} kV,<br>전기장은 ${trim(p.E, 1)} kV/m예요`; }, p: 'P를 아무 데나 끌어 보고 B의 전하도 바꿔 보세요. 색이 같은 곳은 전위가 비슷한 곳이에요. <b>V = kq₁/r₁ + kq₂/r₂</b>',
        s: {b: -50, x: 0, y: .3}, b: {b: 100, x: 0, y: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전위가 0인 자리 P에서<br>전기장은 얼마일까요?', p: 'P에서 +80 nC은 40 cm, −60 nC은 30 cm 떨어져 있고 두 방향은 직각이에요. 전위는 0.72 ÷ 0.4 − 0.54 ÷ 0.3 = 0 kV예요. 두 전하의 전기장은 저마다 4.5와 6 kV/m예요.',
            s: {b: 100, x: 0, y: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {right: 1}, after: {right: 2}, ask: ['0 kV/m', '7.5 kV/m', '10.5 kV/m'], ok: 1,
            yes: '맞았어요. 7.5 kV/m예요', yp: '직각이니 √(4.5² + 6²) = 7.5예요. 전위가 0이라도 전기장은 남아 있을 수 있어요.',
            why: ['전위가 0이라고 본 값이에요. 높이가 0이라고 비탈까지 평평한 것은 아니에요.', '', '방향을 보지 않고 더한 값이에요. 두 화살표는 직각이에요.'],
          },
          {
            h: '100 nC을 고리에 고르게 펴면<br>가운데의 전위는 얼마일까요?', p: '고리의 반지름은 30 cm예요. 한 점에 모여 있을 때 30 cm 떨어진 곳의 전위는 3 kV였어요.',
            s: {b: 100, x: 0, y: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {ring: 1}, after: {ring: 2}, then: m => { m.t = 0; }, ask: ['0 kV', '1.5 kV', '3 kV'], ok: 2,
            yes: '맞았어요. 그대로 3 kV예요', yp: '조각마다 가운데까지 거리가 30 cm로 같아요. 전위는 방향이 없으니 조각의 몫을 모두 더하면 3 kV예요. 전기장은 마주 보는 조각끼리 지워져서 0이에요.',
            why: ['마주 보는 조각끼리 지워지는 것은 전기장이에요. 전위에도 방향이 있을까요?', '펴 놓아도 전하의 양과 거리는 그대로예요. 무엇이 줄었을까요?', ''],
          },
          {
            h: 'P의 전위가 0이 되도록<br>B의 전하를 정해 보세요', p: 'A는 +100 nC이고 P에서 40 cm, B는 P에서 20 cm 떨어져 있어요.',
            s: {b: 0, x: 10, y: 0}, b: {b: 0, x: 10, y: 0}, show: [], fix: ['x'], ui: {match: 1}, btn: '확인', after: {match: 2}, ok: m => m.s.b === -50,
            yes: '맞았어요. −50 nC이에요', yp: 'A의 몫은 0.9 ÷ 0.4 = 2.25 kV예요. B는 거리가 절반이라 전하도 절반이면 −0.45 ÷ 0.2 = −2.25 kV로 지워져요. 이때 전기장은 0이 아니라 16.9 kV/m예요.',
            no: ({s}) => { const v = here(s).V; return s.b === -100 ? `크기를 똑같이 맞췄더니 ${trim(v, 2)} kV예요. B가 더 가까이 있어요.` : `지금 P의 전위는 ${trim(v, 2)} kV예요. ${v > 0 ? 'B의 −전하를 더 늘려 보세요.' : 'B의 −전하를 조금 줄여 보세요.'}`; },
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geoM(m); return [{id: 'x', x: G.X(m.s.x / 100), y: G.Y(m.s.y), r: 36}]; },
    pull(m, id, x, y) {
      const G = geoM(m); let u = clamp((x - G.cx) / G.z, -.66, .66), v = clamp((G.cy - y) / G.z, -.26, .54);
      for (const c of [-.3, .3]) { const d = hypot(u - c, v); if (d < .13) { const k = d < 1e-6 ? 1 : .13 / d; u = c + (u - c) * k; v = d < 1e-6 ? .13 : v * k; } }
      if (abs(v) < .02) v = 0; if (abs(u) < .012) u = 0;
      m.set({x: round(u * 100), y: round(v * 100) / 100}, 'x');
    },
    touch(m, id) { if (id === 'x') m.set({y: 0}); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      room(g, w, h, m);
      if (ui.hill) return hills(g, m);
      if (ui.ways) { paths(g, m); veil(g, m, h); return; }
      if (ui.bars) { const G = geoG(m); room(g, w, h, m, G.by); return bars(g, m); }
      if (ui.match) {
        const G = geoG(m), {X, Y, cy, by, lx} = G, p = here(s), on = ui.match === 2; room(g, w, h, m, by);
        card(g, lx, G.y0, w - lx - (small ? 4 : 24), G.y1 - G.y0);
        pen.line(g, [[X(-50), Y(0)], [X(50), Y(0)]], '#8b97a2', 1.8); pen.text(g, small ? 'kV' : '전위 (kV)', lx + (small ? 5 : 12), G.y0 + (small ? 11 : 19), small ? 13 : 15, {al: 'left', halo: 0, c: VOL, w: 600});
        if (on) { clip(g, X(-50), G.y0 + 3, X(50) - X(-50), G.y1 - G.y0 - 6, () => { for (const [a, b] of [[-50, -34], [-26.4, 26.4], [33.4, 50]]) pen.line(g, curve(x => clamp(M.at(cs(s), x / 100).V, -12, 12), a, b, X, Y, 60), VOL, small ? 3 : 5); }); pen.dot(g, X(10), Y(0), small ? 5 : 8, VOL); pen.chip(g, '2.25 − 2.25 = 0', X(10) - (small ? 8 : 14), Y(-2.6), fs, {c: VOL, W: w}); }
        else { pen.box(g, lx + 10, G.y0 + (small ? 22 : 36), w - lx - (small ? 24 : 44), G.y1 - G.y0 - (small ? 30 : 48), 10, 'rgba(238,234,250,.96)'); pen.text(g, small ? 'P의 전위는?' : 'P의 전위는 얼마일까요?', (lx + w - (small ? 4 : 24)) / 2, (G.y0 + G.y1) / 2 + (small ? 6 : 8), fs + (small ? 1 : 4), {halo: 0, c: '#4a3492', w: 600}); }
        globe(g, X(-30), cy, G.R, AQ, by); globe(g, X(30), cy, G.R, s.b, by); probe(g, m, X(10), cy, 'P', {dx: 0, dy: small ? 15 : 26});
        const yy = small ? cy - 13 : cy - G.R - 10; pen.span(g, X(-30), yy, X(10), yy, WHERE, small ? 1.8 : 2.6, small ? 4 : 6); pen.span(g, X(10), yy, X(30), yy, WHERE, small ? 1.8 : 2.6, small ? 4 : 6); pen.chip(g, '40 cm', X(-10), yy, small ? 13 : 15, {c: WHERE}); pen.chip(g, '20 cm', X(20), yy, small ? 13 : 15, {c: WHERE});
        if (!small) { pen.text(g, `A ${nq(AQ)}`, X(-30), by + 17, 15, {halo: 0, w: 600, c: '#5a4630'}); pen.text(g, `B ${nq(s.b)}`, X(30), by + 17, 15, {halo: 0, w: 600, c: '#5a4630'}); }
        return;
      }
      if (ui.ring) return hoop(g, m);
      if (ui.plan) {
        const G = geoM(m, .5); G.z *= 1.36; G.X = v => G.cx + v * G.z; G.Y = v => G.cy - v * G.z; clip(g, G.x0, G.y0, G.W, G.H, () => { pen.fade(g, G.x0, G.y0, G.W, G.H, '#fbfaff', '#efeaf9'); }, small ? 10 : 16);
        pen.line(g, [[G.X(-.3), G.Y(0)], [G.X(.3), G.Y(0)]], 'rgba(90,80,130,.4)', small ? 1.4 : 2, [5, 6]);
        cs(s).forEach((c, i) => ball2(g, m, G, c, 'AB'[i])); probe(g, m, G.X(0), G.Y(0), 'P', {dx: 0, dy: small ? -18 : -30});
        const yy = G.Y(0) + (small ? -15 : 30); for (const d of [-1, 1]) pen.text(g, '30 cm', G.X(d * .13), yy, small ? 13 : 16, {c: WHERE, w: 600});
        veil(g, m, h); return;
      }
      if (ui.right) {
        const G = geoM(m, .5), on = ui.right === 2, X0 = G.cx + .16 * G.z, L = [{q: 80, x: -.4, y: 0}, {q: -60, x: 0, y: -.3}], G2 = {...G, cx: X0, cy: G.y0 + G.H * .36, X: v => X0 + v * G.z, Y: v => G.y0 + G.H * .36 - v * G.z}, P = M.at(L, 0, 0), k = small ? 9 : 16;
        map(g, m, G2, L); L.forEach((c, i) => { pen.line(g, [[G2.X(c.x), G2.Y(c.y)], [G2.X(0), G2.Y(0)]], 'rgba(60,50,100,.5)', small ? 1.4 : 2, [5, 5]); }); const a = small ? 9 : 16; pen.line(g, [[G2.X(0) - a, G2.Y(0)], [G2.X(0) - a, G2.Y(0) + a], [G2.X(0), G2.Y(0) + a]], C.ink, small ? 1.4 : 2);
        const R = small ? 13 : 23; globe(g, G2.X(-.4), G2.Y(0), R, 80); globe(g, G2.X(0), G2.Y(-.3), R, -60); pen.chip(g, '+80 nC', G2.X(-.4), G2.Y(0) + R + (small ? 13 : 20), small ? 13 : 15, {c: CHG, W: w}); pen.chip(g, '−60 nC', G2.X(0) - R - (small ? 6 : 12), G2.Y(-.3), small ? 13 : 15, {al: 'right', c: NEG, W: w});
        pen.text(g, '40 cm', G2.X(-.22), G2.Y(0) - (small ? 11 : 18), small ? 13 : 16, {c: WHERE, w: 600}); if (!on) pen.text(g, '30 cm', G2.X(0) + (small ? 25 : 38), G2.Y(-.15), small ? 13 : 16, {c: WHERE, w: 600});
        if (on) { sumArrows(g, m, G2.X(0), G2.Y(0), P, k); pen.text(g, '4.5', G2.X(0) + P.Ex * k * .6, G2.Y(0) - (small ? 11 : 18), small ? 13 : 17, {c: '#a8531c', w: 600}); pen.text(g, '6', G2.X(0) - (small ? 10 : 18), G2.Y(0) - P.Ey * k * .6, small ? 13 : 17, {c: '#5a3f98', w: 600}); pen.chip(g, '7.5 kV/m', G2.X(0) + P.Ex * k + (small ? 8 : 14), G2.Y(0) - P.Ey * k, fs + (small ? 0 : 1), {al: 'left', c: EF, W: w}); }
        probe(g, m, G2.X(0), G2.Y(0), 'P', {dx: 0, dy: small ? -16 : -26}); veil(g, m, h); return;
      }
      /* 지도 위의 P: 화살표 더하기와 바꿔 보기 */
      const G = geoM(m, ui.arrows ? .84 : .66), L = cs(s), P = here(s), x = G.X(s.x / 100), y = G.Y(s.y), step = !!ui.arrows, big = max(...P.parts.map(p => p.E), P.E), k0 = step ? (small ? 9 : 17) : small ? 4.6 : 9, cut = big * k0 > (small ? 76 : 150), k = cut ? (small ? 76 : 150) / big : k0;
      map(g, m, G, L); L.forEach((c, i) => { pen.line(g, [[G.X(c.x), G.Y(c.y)], [x, y]], 'rgba(60,50,100,.45)', small ? 1.3 : 1.9, [5, 5]); }); L.forEach((c, i) => ball2(g, m, G, c, 'AB'[i]));
      sumArrows(g, m, x, y, P, k);
      if (step) {
        for (const d of [-1, 1]) pen.text(g, '50 cm', G.X(d * .2), G.Y(.17), small ? 13 : 16, {c: WHERE, w: 600});
        const [ax, ay] = [P.parts[0].Ex * k, P.parts[0].Ey * k]; pen.text(g, '3.6', x + ax + (small ? 12 : 20), y - ay + (small ? 7 : 10), small ? 13 : 17, {c: '#a8531c', w: 600}); pen.text(g, '3.6', x - ax - (small ? 12 : 20), y - ay + (small ? 7 : 10), small ? 13 : 17, {c: '#5a3f98', w: 600});
        pen.chip(g, `${num(P.E, 1)} kV/m`, x, y - P.E * k - (small ? 13 : 20), fs + (small ? 0 : 1), {c: EF, W: w}); probe(g, m, x, y, 'P', {dx: 0, dy: small ? 17 : 27});
        const sw = small ? 66 : 118, sh = small ? 134 : 250; stack(g, m, G.x1 - sw - (small ? 6 : 16), G.y0 + (small ? 8 : 16), sw, sh, [1.8, 1.8], 3.8);
      } else {
        const up = P.Ey >= 0; pen.chip(g, `${trim(P.V, 2)} kV`, x - (small ? 14 : 24), y + (small ? 17 : 28), fs, {al: 'right', c: VOL, W: w}); pen.chip(g, `${trim(P.E, 1)} kV/m`, x + P.Ex * k + (P.Ex < 0 ? -1 : 1) * (small ? 8 : 14), y - P.Ey * k + (up ? -1 : 1) * (small ? 6 : 10), fs, {al: P.Ex < 0 ? 'right' : 'left', c: EF, W: w});
        if (cut) pen.text(g, small ? '화살표는 줄임' : '화살표를 줄여 그렸어요', G.x0 + (small ? 10 : 18), G.y0 + (small ? 14 : 24), small ? 13 : 14, {al: 'left', c: C.soft});
        pen.knob(g, x, y, C.ink, atan2(-1, 1), m.hot === 'x' || m.hold === 'x', small ? 10 : 13);
      }
      veil(g, m, h);
    },
  };
  /* 고리에 편 전하 */
  const hoop = (g, m) => {
    const {small, fs, ui, w, h} = m, G = geoM(m, .5), on = ui.ring === 2, cx = G.x0 + G.W * (small ? .36 : .4), cy = (G.y0 + G.y1) / 2, R = min(G.H * .4, G.W * .3), n = 24, k = on ? (still ? n : min(n, floor(m.t * 7))) : 0;
    clip(g, G.x0, G.y0, G.W, G.H, () => pen.fade(g, G.x0, G.y0, G.W, G.H, '#fbfaff', '#efeaf9'), small ? 10 : 16);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#8d99a6'; g.lineWidth = small ? 11 : 20; g.stroke(); g.strokeStyle = '#d5b1ab'; g.lineWidth = small ? 8 : 15; g.stroke();
    for (let i = 0; i < n; i++) { const a = 2 * PI * i / n - PI / 2, x = cx + R * cos(a), y = cy + R * sin(a), me = on && i < k; if (me) pen.line(g, [[x, y], [cx, cy]], 'rgba(35,96,196,.3)', small ? 1 : 1.6); pen.dot(g, x, y, small ? 4.4 : 7.6, me ? '#c23a2b' : '#dd7a6b'); sign(g, x, y, small ? 2.4 : 4, 1); }
    if (!on) { pen.line(g, [[cx, cy], [cx + R * .97, cy]], 'rgba(77,95,112,.6)', small ? 1.6 : 2.4, [6, 5]); pen.chip(g, '30 cm', cx + R * .52, cy, small ? 13 : 16, {c: WHERE}); }
    probe(g, m, cx, cy, 'P', {dx: 0, dy: small ? -16 : -26});
    const sw = small ? 74 : 130, sh = G.H - (small ? 16 : 60), sx = G.x1 - sw - (small ? 8 : 40), sy = (G.y0 + G.y1 - sh) / 2, y1 = sy + sh - (small ? 24 : 40), kk = (sh - (small ? 52 : 92)) / 3; card(g, sx, sy, sw, sh, 10);
    pen.text(g, small ? 'P의 전위' : 'P의 전위', sx + sw / 2, sy + (small ? 13 : 22), small ? 13 : 16, {halo: 0, w: 600, c: VOL}); pen.line(g, [[sx + sw * .2, y1], [sx + sw * .8, y1]], '#8b97a2', 1.8);
    for (let i = 0; i < k; i++) pen.box(g, sx + sw * .3, y1 - (i + 1) * 3 / n * kk + .6, sw * .4, 3 / n * kk - 1.2, 1, i % 2 ? 'rgba(35,96,196,.72)' : 'rgba(35,96,196,.48)');
    pen.text(g, on ? `${num(3 * k / n, 1)} kV` : '? kV', sx + sw / 2, y1 + (small ? 12 : 20), small ? 14 : 19, {halo: 0, w: 600, c: VOL});
    if (on && k === n) pen.chip(g, '전기장 0', cx, cy + (small ? 20 : 34), fs, {c: EF});
    veil(g, m, h);
  };
  Flow.add('G2-03', {parts: [slopePart, addPart]});
})();
