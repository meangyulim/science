/* G1-03 퍼텐셜 에너지 곡선: 용수철과 자석 사이를 오가는 수레, 그리고 아르곤 원자 둘.
   그래프와 그 아래의 물체는 가로 자리가 같다. 파랑은 퍼텐셜 에너지, 주황은 운동 에너지, 초록은 전체 에너지, 빨강은 힘, 보라는 갈 수 있는 곳. 계산은 G1-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_03;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math;
  const TOT = C.green, POT = C.blue, KIN = C.orange, KINT = C.orangeT, FOR = C.red, SPOT = '#4d5f70', GO = C.plum, GREY = '#76838f';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const veil = (g, m, h, c) => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 70, 0, x + 20, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 90, h); };
  const ease = k => k * k * (3 - 2 * k), cm = v => num(v);
  const line = (f, a, b, X, Y, n = 90) => Array.from({length: n + 1}, (_, i) => { const x = a + (b - a) * i / n; return [X(x), Y(f(x))]; });

  /* ══ 1. 골짜기: 에어트랙 위의 수레 ══ */
  const TOPJ = 4.7, KE = s => s.E - M.U(s.x), WD = s => { const [a, b] = M.reach(s.E); return b - a; };
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 34 : 66), x1 = w - (small ? 50 : 92), by = h - (small ? 19 : 46), g0 = by - (small ? 52 : 128), top = A.y0 + (small ? 14 : 36), k = (x1 - x0) / 176;
    return {x0, x1, by, g0, top, k, X: v => (x0 + x1) / 2 + v * k, Y: u => g0 - (g0 - top) * u / TOPJ, ch: small ? 20 : 46, hw: 11 * k};
  };
  const spring = (g, x1, x2, y, r, n, wd) => { const N = n * 2, d = (x2 - x1) / N; for (const q of [1, 0]) for (let i = 0; i < N; i++) if (i % 2 === q) pen.line(g, [[x1 + d * i, y + (i % 2 ? r : -r)], [x1 + d * (i + 1), y + (i % 2 ? -r : r)]], q ? '#8a96a3' : '#5f6d7b', wd * (q ? .8 : 1)); };
  const lab = (g, w, h, m, G) => {
    const {small, A} = m;
    pen.fade(g, 0, 0, w, h, '#eaf0f6', '#f7f9fb');
    pen.fade(g, 0, G.by + (small ? 8 : 20), w, h - G.by, '#d9c3a0', '#c9ae84'); pen.box(g, 0, G.by + (small ? 8 : 20), w, small ? 2 : 4, 0, '#b3946a');
    veil(g, m, h, '250,251,253');
  };
  /* 에어트랙: 양 끝의 용수철, 가운데 자석, 눈금 */
  const rail = (g, m, G, cart) => {
    const {small} = m, {X, by, hw, ch} = G, z = small ? .5 : 1, e = 84;
    pen.box(g, X(-e) - 8 * z, by, X(e) - X(-e) + 16 * z, 13 * z, 3 * z, '#aab6c2'); pen.box(g, X(-e) - 8 * z, by, X(e) - X(-e) + 16 * z, 4 * z, 2 * z, '#cdd6de');
    for (let v = -80; v <= 80; v += 4) pen.dot(g, X(v), by + 2 * z, 1.1 * z, '#7d8a97');
    for (const v of [-60, 60]) pen.box(g, X(v) - 5 * z, by + 13 * z, 10 * z, 12 * z, 2, '#7d8a97');
    pen.box(g, X(0) - 15 * z, by + 1 * z, 30 * z, 13 * z, 2 * z, '#c9463b'); pen.text(g, 'N', X(0), by + 8 * z, small ? 0.1 : 12, {c: '#fff', halo: 0, w: 600});
    for (const q of [-1, 1]) {
      const post = X(q * e), rest = X(q < 0 ? M.LEFT : M.RIGHT) + q * hw, edge = cart == null ? rest : q < 0 ? min(rest, X(cart) - hw) : max(rest, X(cart) + hw);
      pen.box(g, post - 5 * z, by - ch * .95, 10 * z, ch * .95, 2 * z, '#5d6b78');
      spring(g, post, edge, by - ch * .45, ch * .2, 6, small ? 1.6 : 3); pen.box(g, edge - 2 * z, by - ch * .72, 4 * z, ch * .54, 1, '#4b5865');
    }
  };
  const cartAt = (g, m, G, x, a = 1, col = '#3f7fc1') => {
    const {small} = m, z = small ? .5 : 1, X = G.X(x), y = G.by - 2 * z, W = G.hw * 2, H = G.ch;
    g.save(); g.globalAlpha *= a;
    pen.box(g, X - W / 2, y - H * .62, W, H * .56, 4 * z, col); pen.box(g, X - W / 2, y - H * .62, W, H * .14, 3 * z, 'rgba(255,255,255,.35)');
    pen.area(g, [[X - W * .5, y - H * .1], [X + W * .5, y - H * .1], [X + W * .42, y], [X - W * .42, y]], '#2c3a47');
    pen.box(g, X - 11 * z, y - H * .16, 22 * z, 9 * z, 1.5 * z, '#c9463b');
    pen.box(g, X - W * .3, y - H, W * .6, H * .4, 3 * z, '#d9b27c'); if (!small) pen.text(g, '1 kg', X, y - H * .81, 13, {halo: 0, c: '#5a4220', w: 600});
    g.restore();
  };
  const fist = (g, x, y, z, d) => { g.save(); g.translate(x, y); g.scale(d * z, z); pen.line(g, [[-2.2, .2], [-.5, .1]], '#e0793a', .55); pen.line(g, [[-.7, .1], [-.3, .05]], '#efc4a0', .42); pen.box(g, -.4, -.35, .62, .72, .2, '#f1c9a7'); for (let i = 0; i < 4; i++) pen.box(g, .02, -.35 + i * .18, .3, .155, .07, '#e6b48a'); g.restore(); };
  /* 그래프: 곡선, 전체 에너지 선, 틈 */
  const graph = (g, m, G, o = {}) => {
    const {small, w} = m, {X, Y, x0, x1, g0, top} = G, px = small ? 13 : 15, lx = x0 - (small ? 30 : 56), clip = f => { g.save(); g.beginPath(); g.rect(x0 - 4, top - (small ? 8 : 20), x1 - x0 + 8, g0 - top + (small ? 9 : 22)); g.clip(); f(); g.restore(); };
    card(g, lx, top - (small ? 14 : 28), w - lx - (small ? 5 : 26), g0 - top + (small ? 20 : 42));
    for (let u = 1; u <= 4; u++) { pen.line(g, [[x0, Y(u)], [x1, Y(u)]], '#eef2f5', 1.2); pen.text(g, `${u}`, x0 - (small ? 7 : 12), Y(u), px, {al: 'right', halo: 0, c: C.soft}); }
    small ? pen.text(g, 'J', x0 - 7, top - 3, px, {al: 'right', halo: 0, c: C.soft, w: 600}) : pen.text(g, '에너지 (J)', lx + 12, top - 9, px, {al: 'left', halo: 0, c: C.soft, w: 600});
    const pts = line(M.U, -88, 88, X, Y);
    clip(() => {
      if (o.fill !== 0) pen.area(g, [[X(-88), Y(0)], ...pts, [X(88), Y(0)]], 'rgba(35,96,196,.1)');
      if (o.gap) for (const [a, b] of o.all ? M.ranges(o.E) : [M.reach(o.E)]) pen.area(g, line(M.U, a, b, X, Y, 60), 'rgba(224,112,28,.24)');
    });
    pen.line(g, [[x0, Y(0)], [x1, Y(0)]], '#8b97a2', 1.8);
    if (o.under) clip(o.under);
    clip(() => pen.line(g, o.part == null ? pts : line(M.U, -88, o.part, X, Y), POT, small ? 3 : 5));
    if (o.E) {
      const y = Y(o.E), [a, b] = M.reach(o.E);
      pen.line(g, [[x0, y], [x1, y]], 'rgba(31,127,76,.45)', small ? 1.6 : 2.2, [7, 6]); pen.line(g, [[X(a), y], [X(b), y]], TOT, small ? 3 : 5);
      if (o.lab !== 0) pen.text(g, `${num(o.E, 1)} J`, x1 + (small ? 4 : 8), y, small ? 13 : 17, {al: 'left', c: TOT, w: 600, halo: 0});
    }
  };
  const ends = (g, m, G, E, o = {}) => { const [a, b] = M.reach(E), {small} = m; for (const v of [a, b]) { pen.line(g, [[G.X(v), G.Y(E)], [G.X(v), G.by - 2]], GO, small ? 1.4 : 2, [4, 4]); pen.dot(g, G.X(v), G.Y(E), small ? 4 : 7, GO); } if (o.bar !== 0) { const y = G.g0 + (small ? 13 : 30); pen.span(g, G.X(a), y, G.X(b), y, GO, small ? 2.4 : 4, small ? 4 : 7); if (o.t !== 0) pen.chip(g, `${num(b - a)} cm`, G.X((a + b) / 2), y, small ? 13 : 16, {c: GO, W: m.w}); } };
  const tangent = (g, m, G, x, o = {}) => {
    const {small} = m, {X, Y} = G, d = o.d || 10, s = M.slope(x) / 100, u = M.U(x), L = small ? 17 : 20;
    g.save(); g.beginPath(); g.rect(G.x0, G.top - 20, G.x1 - G.x0, G.g0 - G.top + 28); g.clip();
    pen.line(g, [[X(x - L), Y(u - s * L)], [X(x + L), Y(u + s * L)]], FOR, small ? 2 : 3); g.restore();
    if (o.tri && abs(s * d) > .16) { const q = s > 0 ? 1 : -1, ya = Y(u), xb = X(x + d * q), y1 = Y(u + abs(s) * d); pen.line(g, [[X(x), ya], [xb, ya], [xb, y1]], FOR, small ? 1.6 : 2.2, [4, 3]); if (!small) pen.text(g, `${d} cm`, (X(x) + xb) / 2, ya + 15, 14, {c: FOR, w: 600}); pen.text(g, `${num(abs(s) * d, 2)} J`, xb + (small ? 5 : 8) * q, (ya + y1) / 2, small ? 13 : 15, {al: q > 0 ? 'left' : 'right', c: FOR, w: 600}); }
  };
  const push = (g, m, G, x, k, o = {}) => { const f = M.force(x), {small} = m, q = f > 0 ? 1 : -1, y = G.by - G.ch * .45, xs = G.X(x) + q * G.hw * (o.in ? 0 : 1); if (abs(f) < .25) return; pen.arrow(g, xs, y, xs + f * k, y, FOR, small ? 4 : 8); if (o.t !== 0) pen.chip(g, `${num(abs(f), 1)} N`, xs + f * k + q * (small ? 5 : 10), y, small ? 13 : 17, {al: q > 0 ? 'left' : 'right', c: FOR, W: m.w}); };
  const bead = (g, m, G, x, E, a = 1) => { const {small} = m, X = G.X(x), y = G.Y(M.U(x)); g.save(); g.globalAlpha *= a; pen.line(g, [[X, y], [X, G.by - G.ch]], 'rgba(77,95,112,.6)', small ? 1.3 : 1.8, [3, 5]); pen.ball(g, X, y, small ? 6 : 11, '#3f7fc1'); g.restore(); };

  /* 힘 단계의 수레: −30 cm 에서 멈췄다가 바닥, −61 cm 로 천천히 옮겨 간다 */
  const glide = t => (still ? -30 : (u => (u < 3.4 ? -30 : u < 5 ? mix(-30, M.LEFT, ease((u - 3.4) / 1.6)) : u < 6.6 ? M.LEFT : u < 8 ? mix(M.LEFT, -61, ease((u - 6.6) / 1.4)) : u < 10.6 ? -61 : mix(-61, -30, ease((u - 10.6) / 1.4))))(t % 12));
  const well = {
    k: '골짜기', nick: '골짜기 읽기', s: {E: 2, x: -51}, b: {E: 2, x: -51}, act: 'E', cols: '1fr .95fr .95fr 1.35fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전체 에너지', u: 'J', d: 1, min: .5, max: 4.5, step: .1, x0: 0, c: TOT, tag: () => ''},
      x: {i: 1, at: [0, 1], n: '지금 자리', u: 'cm', min: -76, max: 72, step: 1, x0: -76, c: SPOT, tag: () => ''},
      U: {at: [1, 1], n: '퍼텐셜 에너지', u: 'J', d: 1, c: POT, f: s => M.U(s.x), e: s => `곡선에서 ${tint(SPOT, cm(s.x) + ' cm')} 자리`, tag: () => '', lo: () => 0, hi: () => 5},
      K: {at: [2, 0], n: '운동 에너지', un: s => (KE(s) < -.04 ? '' : 'J'), d: 1, c: KIN, t: KINT, f: KE, fmt: v => (v < -.04 ? '못 가요' : num(max(0, v), 1)), e: s => (KE(s) < -.04 ? `${tint(TOT, num(s.E, 1))} J보다 높은 자리` : `${tint(TOT, num(s.E, 1))} − ${tint(POT, num(M.U(s.x), 1))}`), tag: () => '', lo: () => 0},
      F: {at: [2, 1], n: '힘', u: 'N', fmt: v => num(abs(v), 1), c: FOR, f: s => M.force(s.x), e: () => '기울기의 반대쪽', tag: s => { const f = M.force(s.x); return abs(f) < .25 ? '' : f > 0 ? '오른쪽' : '왼쪽'; }, lo: () => -14, hi: () => 14},
      W: {at: [3, .5], n: '갈 수 있는 폭', u: 'cm', c: GO, f: WD, e: s => { const [a, b] = M.reach(s.E); return `${cm(a)} cm에서 ${cm(b)} cm까지`; }},
    },
    l: [['E', 'K'], ['x', 'U', '곡선에서 읽어요'], ['U', 'K'], ['U', 'F', '접선의 기울기'], ['K', 'W', '0이 되는 곳이 끝이에요']],
    steps: [
      {
        k: '예상', h: '2 J 높이에서 놓은 수레는<br>어디까지 갈까요?', p: '왼쪽 용수철을 눌렀다가 놓아요. 마찰은 없어요. 위의 그래프는 자리마다 쌓이는 에너지예요. 초록 선은 수레가 가진 전체 에너지예요.',
        s: {E: 2, x: -70}, show: [], fix: 1, ui: {wait: 1}, ask: ['‘가’에서 되돌아온다', '‘나’까지 넘어간다', '‘다’에서 멈춘다'],
        a: {h: '선과 곡선이 만나는<br>‘가’에서 되돌아와요', show: ['W'], ui: {run: 1, gap: 1, ends: 1}, p: ['맞아요. 2 J으로는 3 J짜리 봉우리를 넘을 수 없어요. 두 만나는 점 사이를 끝없이 오가요.', '봉우리는 3 J인데 수레는 2 J뿐이에요. 두 만나는 점 사이를 끝없이 오가요.', '마찰이 없으니 바닥에서는 오히려 가장 빨라요. 두 만나는 점 사이를 끝없이 오가요.']},
        go: '곡선은 어떻게 읽을까요?',
      },
      {
        k: '평평한 길', h: '수레의 길은 평평해요.<br>곡선은 에너지의 높이예요', p: '수레를 자석 쪽으로 밀면 자석이 버텨서 힘이 들어요. 그 일이 에너지로 쌓여요. 봉우리는 언덕이 아니라 밀어내는 자석이에요. 이 그래프를 <b>퍼텐셜 에너지 곡선</b>이라고 해요.',
        s: {E: 2, x: 2}, act: 'x', show: ['U'], lit: ['x', 'U'], fix: 1, ui: {map: 1},
      },
      {
        k: '틈', h: '선과 곡선 사이의 틈이<br>운동 에너지예요', p: '전체는 2 J 그대로예요. 틈이 넓은 바닥에서 가장 빠르고, 틈이 없는 두 끝에서 멈췄다가 돌아서요. 그래서 선과 곡선이 만나는 곳이 되돌아오는 자리예요.',
        s: {E: 2, x: -51}, show: ['U', 'K', 'W'], lit: ['E', 'U', 'K', 'W'], fix: 1, ui: {run: 1, gap: 1, ends: 1, bar: 1},
      },
      {
        k: '힘', h: '힘은 곡선이 내려가는 쪽,<br>가파를수록 세요', p: '−30 cm 자리에서는 10 cm 옆이 0.86 J만큼 높아요. 0.86 J ÷ 0.1 m = 8.6 N으로 왼쪽으로 밀려요. 접선이 평평한 곳에서는 힘이 0이에요. <b>F = −ΔU/Δx</b>',
        s: {E: 2, x: -30}, act: 'x', show: ['U', 'K', 'W', 'F'], lit: ['x', 'U', 'F'], fix: 1, ui: {slope: 1},
      },
      {
        k: '평형', h: '바닥에서는 돌아오고<br>봉우리에서는 멀어져요', p: '둘 다 접선이 평평해서 힘이 0이에요. 그런데 살짝 건드리면 달라요. 바닥은 되돌리는 힘이 생기는 <b>안정한 평형</b>, 봉우리는 더 밀어내는 <b>불안정한 평형</b>이에요.',
        s: {E: 3, x: 3}, show: ['U', 'K', 'W', 'F'], lit: ['U', 'F'], fix: 1, ui: {poise: 1},
      },
      {
        k: '넘기', h: '봉우리보다 높아지는 순간<br>갈 수 있는 곳이 확 넓어져요', p: '2 J, 2.8 J일 때는 왼쪽 골짜기에 갇혀 있어요. 3 J을 넘으면 오른쪽 골짜기까지 가요. 봉우리 위에서는 틈이 좁아 아주 느리게 지나가요.',
        s: {E: 3.2, x: -51}, lit: ['E', 'K', 'W'], fix: 1, ui: {run: 1, gap: 1, ends: 1, rise: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.E > 3 ? `${num(s.E, 1)} J이면 봉우리를 넘어<br>두 골짜기를 오가요` : `${num(s.E, 1)} J이면<br>왼쪽 골짜기에 갇혀요`), p: '초록 선을 위아래로 끌면 에너지가, 수레를 끌면 자리가 바뀌어요. 수레를 잡아 두면 그 자리의 힘이 보여요. <b>K = E − U, F = −dU/dx</b>',
        s: {E: 3.4, x: -51}, b: {E: 2, x: -51}, ui: {run: 1, gap: 1, ends: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전체 2.5 J인 1 kg 수레가<br>0.5 J 자리를 지나는 속력은?', p: '지금 수레가 있는 자리에서 곡선의 높이는 0.5 J이에요.',
            s: {E: 2.5, x: -38.9}, b: {E: 2.5, x: -38.9}, show: [], lit: [], keep: 1, fix: 1, ui: {ask: 1}, after: {ask: 2}, ask: ['1 m/s', '2 m/s', '약 2.2 m/s'], ok: 1,
            yes: '맞았어요. 2 m/s예요', yp: '운동 에너지는 2.5 − 0.5 = 2 J이에요. ½ × 1 × v² = 2에서 v² = 4, v = 2 m/s예요.',
            why: ['퍼텐셜 에너지 0.5 J을 운동 에너지로 본 값이에요. 운동 에너지는 선과 곡선 사이의 틈이에요.', '', '전체 2.5 J을 모두 운동 에너지로 본 값이에요. 이 자리에 0.5 J이 쌓여 있어요.'],
          },
          {
            h: '25 cm 자리에 가만히 놓은<br>수레는 어느 쪽으로 갈까요?', p: '봉우리의 오른쪽 비탈이에요. 곡선의 높이는 약 2.2 J이에요.',
            s: {E: 2.2, x: 25}, b: {E: 2.2, x: 25}, act: 'x', show: ['U'], lit: ['U'], keep: 1, fix: 1, ui: {drop: 1}, after: {drop: 2}, then: m => { m.t = 0; }, ask: ['왼쪽 봉우리 쪽으로', '오른쪽 골짜기 쪽으로', '그 자리에 그대로'], ok: 1,
            yes: '맞았어요. 오른쪽이에요', yp: '힘은 언제나 에너지가 낮아지는 쪽이에요. 기울기가 10 cm에 0.64 J이니 6.4 N으로 밀려요. 자석에서 멀어지는 쪽이지요.',
            why: ['에너지가 높은 쪽으로는 저절로 가지 않아요. 자석이 밀어내는 쪽을 생각해 보세요.', '', '접선이 기울어 있으면 힘이 있어요. 힘이 0인 곳은 바닥과 봉우리뿐이에요.'],
          },
          {
            h: '가장 적은 에너지로<br>오른쪽 골짜기까지 보내 보세요', p: '초록 선을 옮겨 전체 에너지를 정하고 수레를 놓아 보세요.',
            s: {E: 1.5, x: -51}, b: {E: 1.5, x: -51}, show: [], fix: ['x'], ui: {k: 1, only: 1, wait: 3, gap: 1}, btn: '놓기', throw: () => 3, after: {k: 0, wait: 0, ends: 1},
            ok: m => m.s.E > 3 && m.s.E < 3.25, yes: '맞았어요. 3 J을 조금 넘으면 돼요', yp: '봉우리가 3 J이니 그보다 조금만 많으면 넘어가요. 봉우리 위에서 거의 멈출 듯이 지나가지요. 오른쪽 바닥은 1 J이라 그곳에서는 2 J 남짓이 운동 에너지예요.',
            no: ({s}) => (s.E > 3 ? `넘어갔지만 ${num(s.E, 1)} J은 넉넉해요. 더 적은 에너지로도 넘을 수 있어요.` : `${num(s.E, 1)} J으로는 봉우리에 못 미쳐 되돌아왔어요. 선이 봉우리보다 높아야 해요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), {small} = m, L = [{id: 'E', x: G.x0 + (small ? 14 : 26), y: G.Y(m.s.E), r: small ? 26 : 32}]; if (!m.ui.only) L.push({id: 'x', x: G.X(m.s.x), y: G.by - G.ch * .5, w: G.hw + 8, h: G.ch}); return L; },
    grab(m, id) { if (id === 'x') m.mem.pin = 1; },
    touch(m, id) { m.mem.pin = id === 'x' ? 1 : 0; m.t = 0; },
    pull(m, id, x, y) { const G = geo(m); if (id === 'E') { m.mem.pin = 0; m.set({E: clamp(round((G.g0 - y) / (G.g0 - G.top) * TOPJ * 10) / 10, .5, 4.5)}, 'E'); } else { m.mem.pin = 1; m.set({x: clamp(round((x - (G.x0 + G.x1) / 2) / G.k), -76, 72)}, 'x'); } },
    enter(m) { m.mem = {pin: 0, ph: 0}; },
    tick(m, e) {
      const {ui, s, mem} = m;
      if (ui.rise) { const L = [2, 2.8, 3.2], T = [2.8, 3, 5.6], u = still ? 9 : m.t % 11.4, i = u < T[0] ? 0 : u < T[0] + T[1] ? 1 : 2; if (mem.lv !== i) { mem.lv = i; } s.E = L[i]; }
      if (ui.map) { s.x = still ? 2 : mix(-76, 72, min(1, (m.t % 9.6) / 7.4)); return; }
      if (ui.slope) { s.x = glide(m.t); return; }
      const go = ui.run || ui.wait === 0;
      if (!go || mem.pin || m.hold === 'x') { if (ui.wait === 1 || ui.wait === 3) { mem.ph = 0; s.x = M.reach(s.E)[0]; } return; }
      const S = M.swing(s.E);
      mem.ph = still ? .3 : (mem.ph || 0) + e * (s.E > 3 ? .55 : .42) / S.T;
      s.x = S.at(mem.ph * S.T);
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m, G = geo(m), {X, Y, by} = G, E = s.E, x = s.x;
      lab(g, w, h, m, G);
      if (ui.map) {
        const cx = still ? 72 : x, d = 6;
        graph(g, m, G, {fill: 0, part: cx, under: () => { for (let v = -78 + d / 2; v < cx; v += d) { const H = G.g0 - Y(M.U(v)); pen.box(g, X(v - d / 2) + 1, G.g0 - H, X(d) - X(0) - 2, H, 2, 'rgba(35,96,196,.28)'); } }});
        const f = M.force(cx), q = f < 0 ? 1 : -1, y = by - G.ch * .45;
        rail(g, m, G, cx); cartAt(g, m, G, cx); bead(g, m, G, cx, 2);
        if (abs(f) > .4) fist(g, X(cx) - q * (G.hw + (small ? 5 : 10)), y, small ? 11 : 24, q);
        pen.chip(g, `${num(M.U(cx), 1)} J`, X(cx) + (cx > 40 ? -1 : 1) * (small ? 12 : 20), Y(M.U(cx)) - (small ? 12 : 20), fs, {al: cx > 40 ? 'right' : 'left', c: POT, W: w});
        pen.text(g, small ? '밀어내는 자석' : '같은 극끼리 밀어내는 자석', X(0), by + (small ? 13 : 32), small ? 13 : 15, {c: '#a5342a', w: 600, hc: 'rgba(238,222,196,.95)'});
        return;
      }
      if (ui.slope) {
        const cx = x;
        graph(g, m, G, {}); tangent(g, m, G, cx, {tri: 1}); rail(g, m, G, cx); bead(g, m, G, cx); cartAt(g, m, G, cx); push(g, m, G, cx, small ? 4.6 : 9.5);
        if (abs(M.force(cx)) < .3) pen.chip(g, '힘 0', X(cx) + G.hw + (small ? 6 : 14), by - G.ch * .45, fs, {al: 'left', c: FOR});
        return;
      }
      if (ui.poise) {
        const t = still ? .9 : m.t % 6.4, a = t < .8 ? 0 : (t - .8), x1 = M.LEFT + 7 * sin(a * 3.4), S = M.swing(2.985, 1), x2 = t < .8 ? M.TOP : S.at(a * .5);
        graph(g, m, G, {});
        for (const v of [M.LEFT, M.TOP]) pen.line(g, [[X(v - 15), Y(M.U(v))], [X(v + 15), Y(M.U(v))]], FOR, small ? 1.8 : 2.6, [6, 5]);
        rail(g, m, G, null);
        for (const [v, c] of [[x1, '#3f9d74'], [x2, '#d0683a']]) { pen.line(g, [[X(v), Y(M.U(v))], [X(v), by - G.ch]], 'rgba(77,95,112,.5)', 1.6, [3, 5]); pen.ball(g, X(v), Y(M.U(v)), small ? 6 : 11, c); cartAt(g, m, G, v, 1, c); if (t > .8) push(g, m, G, v, small ? 4 : 8, {t: 0}); }
        pen.chip(g, small ? '안정' : '안정한 평형', X(M.LEFT), Y(0) - (small ? 30 : 56), fs, {c: '#1f7f4c'}); pen.chip(g, small ? '불안정' : '불안정한 평형', X(M.TOP), Y(3) - (small ? 17 : 32), fs, {c: '#b34f05'});
        return;
      }
      const hide = ui.wait === 1, stuck = M.U(x) > E + .04, free = ui.k && !ui.only;
      graph(g, m, G, {E, gap: ui.gap || ui.ask, all: free, lab: 1});
      if (ui.rise) for (const [e, i] of [[2, 0], [2.8, 1]]) if (mem.lv > i) { const [a, b] = M.reach(e); pen.line(g, [[X(a), Y(e)], [X(b), Y(e)]], 'rgba(31,127,76,.5)', small ? 2 : 3); }
      if (hide) for (const [t, v, u] of [['가', M.reach(2)[1], 2], ['나', M.RIGHT, 1], ['다', M.LEFT, 0]]) { pen.dot(g, X(v), Y(u), small ? 4 : 6, C.ink); pen.chip(g, t, X(v) + (t === '가' ? (small ? 13 : 24) : 0), Y(u) - (t === '가' ? (small ? 12 : 20) : small ? 15 : 26), fs, {}); }
      if (ui.ends) ends(g, m, G, E, {});
      rail(g, m, G, x);
      const v = M.speed(E, x), U = M.U(x);
      if (!stuck && (ui.gap || ui.ask) && E - U > .03) { pen.line(g, [[X(x), Y(U)], [X(x), Y(E)]], KIN, small ? 4 : 8); if (ui.ask === 1) pen.chip(g, '0.5 J', X(x) + (small ? 9 : 18), Y(.25) - (small ? 2 : 0), fs, {al: 'left', c: POT}); }
      if (ui.bar || ui.ask === 2) pen.line(g, [[X(x), Y(0)], [X(x), Y(U)]], POT, small ? 4 : 8);
      bead(g, m, G, x, E, stuck ? .4 : 1);
      cartAt(g, m, G, x, stuck ? .4 : 1);
      if (ui.bar || ui.ask === 2) { const L = ui.ask ? 1 : (x > M.LEFT ? 1 : 1); if (E - U > .35) pen.chip(g, `${num(E - U, 1)} J`, X(x) + L * (small ? 9 : 16), Y((E + U) / 2), small ? 13 : 16, {al: 'left', c: KINT, W: w}); if (U > .35 && !ui.ask) pen.chip(g, `${num(U, 1)} J`, X(x) + L * (small ? 9 : 16), Y(U / 2), small ? 13 : 16, {al: 'left', c: POT, W: w}); }
      /* 속도 화살표: 오가는 동안 */
      if ((ui.run || ui.wait === 0) && !mem.pin && v > .15) { const S = M.swing(E), q = (((mem.ph || 0) % 2) + 2) % 2 < 1 ? 1 : -1; pen.arrow(g, X(x) + q * G.hw, by - G.ch * .4, X(x) + q * (G.hw + v * (small ? 13 : 30)), by - G.ch * .4, KIN, small ? 4 : 7); }
      if (ui.ask === 2) { pen.arrow(g, X(x) + G.hw, by - G.ch * .4, X(x) + G.hw + (small ? 28 : 62), by - G.ch * .4, KIN, small ? 4 : 7); pen.chip(g, '2 m/s', X(x) + G.hw + (small ? 33 : 72), by - G.ch * .4, fs, {al: 'left', c: KINT}); }
      if (free && mem.pin) { if (stuck) pen.chip(g, small ? '못 오는 자리' : `${num(E, 1)} J으로는 올 수 없는 자리`, X(x), Y(U) - (small ? 16 : 28), fs, {c: FOR, W: w}); else { tangent(g, m, G, x); push(g, m, G, x, small ? 2 : 4.2); } }
      if (hide || ui.wait === 3) fist(g, X(x) + G.hw + (small ? 5 : 10), by - G.ch * .45, small ? 11 : 24, -1);
      if (ui.k) { const k = well.knobs(m)[0]; pen.knob(g, k.x, k.y, TOT, 'y', m.hot === 'E' || m.hold === 'E', small ? 11 : 14); if (!ui.only && (mem.pin || m.hot === 'x')) pen.knob(g, X(x), by - G.ch * .36, SPOT, 'x', m.hold === 'x', small ? 9 : 12); }
    },
  };
  /* 비탈에 놓는 문제: 답한 뒤에는 오른쪽 골짜기를 오간다 */
  const base = well.draw;
  well.draw = (g, w, h, m) => {
    if (!m.ui.drop) return base(g, w, h, m);
    const G = geo(m), S = M.swing(M.U(25), 1), go = m.ui.drop === 2, x = go ? S.at(still ? S.T * .4 : max(0, m.t - .9) * .42) : 25;
    lab(g, w, h, m, G); graph(g, m, G, {});
    if (go) tangent(g, m, G, x, {});
    rail(g, m, G, x); bead(g, m, G, x); cartAt(g, m, G, x);
    if (go) push(g, m, G, x, m.small ? 3 : 7, {t: m.t < 1.4 ? 1 : 0}); else { fist(g, G.X(x) + G.hw + (m.small ? 5 : 10), G.by - G.ch * .45, m.small ? 11 : 24, -1); pen.chip(g, '25 cm', G.X(x), G.g0 + (m.small ? 13 : 30), m.fs, {c: SPOT}); }
  };
  /* ══ 2. 두 원자 ══ 왼쪽 원자의 가운데가 r = 0, 오른쪽 원자의 가운데가 곡선 위 점의 바로 아래에 온다 */
  const DEEP = M.EPS, RM = M.RM, OUT = 12.29, DIST = '#4d5f70', TOTE = C.green, MID = C.plum, PUSH = '#c23a2b', PULL = '#2360c4', GAS = '#6f55b5';
  const EN = s => s.e - DEEP, gone = s => s.e > OUT, nm = v => num(v, 3);
  const geo2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 30 : 74), x1 = w - (small ? 14 : 48), by = h - (small ? 35 : 78), g0 = by - (small ? 42 : 92), top = A.y0 + (small ? 10 : 30), k = (x1 - x0) / .8, hi = 6.5, lo = -14.2;
    return {x0, x1, by, g0, top, k, X: r => x0 + r * k, Y: u => g0 - (g0 - top) * (u - lo) / (hi - lo), R: small ? 24 : 54};
  };
  const x0of = (m, G) => G.x0 - (m.small ? 25 : 60);
  const cold = (g, w, h, m) => {
    const {small} = m, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#ece9f7', '#f9f8fd');
    for (let i = 0; i < 26; i++) { const x = m.A.x0 + (w - m.A.x0) * ((i * .618 + .07) % 1), y = h * ((i * .377 + .13) % 1), r = (10 + i % 4 * 9) * q; const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(150,130,215,.16)'); s.addColorStop(1, 'rgba(150,130,215,0)'); pen.dot(g, x, y, r, s); }
    veil(g, m, h, '251,250,254');
  };
  const atom = (g, m, G, x, y, a = 1) => {
    const {small} = m, R = G.R;
    g.save(); g.globalAlpha *= a;
    const s = g.createRadialGradient(x, y, 0, x, y, R * 1.12); s.addColorStop(0, 'rgba(111,85,181,.85)'); s.addColorStop(.45, 'rgba(136,112,204,.6)'); s.addColorStop(.85, 'rgba(160,140,220,.28)'); s.addColorStop(1, 'rgba(160,140,220,0)');
    pen.dot(g, x, y, R * 1.12, s);
    for (let i = 0; i < 18; i++) { const t = i * 2.4 + m.t * (.5 + i % 3 * .2), q = R * (.35 + (i * .37 % .6)); pen.dot(g, x + cos(t) * q, y + sin(t * 1.3 + i) * q, small ? 1.1 : 1.9, 'rgba(255,255,255,.75)'); }
    pen.ball(g, x, y, small ? 4.4 : 8.5, '#4a3492');
    g.restore();
  };
  const both = (g, m, G, r, o = {}) => { atom(g, m, G, G.X(0), G.by); atom(g, m, G, G.X(r), G.by); };
  /* 두 원자에 걸린 힘: 밀면 바깥쪽, 당기면 안쪽. 원자마다 크기가 같다 */
  const forces = (g, m, G, r, o = {}) => {
    const {small} = m, f = M.pull(r), k = small ? 1.4 : 3, cut = abs(f) > 46, L = min(abs(f), 46) * k, q = f > 0 ? 1 : -1, c = f > 0 ? PUSH : PULL, aw = small ? 4 : 8, y = G.by;
    if (abs(f) < .6) { if (o.zero !== 0) pen.chip(g, '힘 0', (G.X(0) + G.X(r)) / 2, y - (small ? 0 : 0), m.fs, {c: '#4a3492'}); return; }
    const z = small && q > 0 ? max(0, L - 24) : 0;
    pen.arrow(g, G.X(0) + z, y, G.X(0) - q * L + z, y, c, aw); pen.arrow(g, G.X(r) - z, y, G.X(r) + q * L - z, y, c, aw);
    if (o.t !== 0) pen.chip(g, `${num(abs(f))} pN으로 ${f > 0 ? '밀어요' : '당겨요'}${cut ? ' (화살표는 줄임)' : ''}`, max(G.X(r) / 2 + G.X(0) / 2, G.X(0) + (small ? cut ? 90 : 60 : 110)), y - (small ? 19 : 44), small ? 13 : 16, {c, W: m.w});
  };
  const ruler = (g, m, G, r, t) => { const {small} = m, y = G.by + (small ? 25 : 58); pen.span(g, G.X(0), y, G.X(r), y, DIST, small ? 1.8 : 2.6, small ? 3 : 6); pen.chip(g, t || `${nm(r)} nm`, (G.X(0) + G.X(r)) / 2, y, small ? 13 : 16, {c: DIST}); };
  const dish = (g, m, G, o = {}) => {
    const {small, w} = m, {X, Y, x0, x1, g0, top} = G, px = small ? 13 : 15, lx = x0 - (small ? 25 : 60), y0 = top - (small ? 10 : 24), H = g0 - y0 + (small ? 6 : 12);
    card(g, lx, y0, w - lx - (small ? 5 : 24), H);
    for (const u of [-10, -5, 5]) { pen.line(g, [[x0, Y(u)], [x1, Y(u)]], '#f0f1f6', 1.2); if (!small || u < 0) pen.text(g, num(u), x0 - (small ? 4 : 10), Y(u), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, small ? 'meV' : '퍼텐셜 에너지 (meV)', lx + (small ? 4 : 12), y0 + (small ? 10 : 19), px, {al: 'left', halo: 0, c: POT, w: 600});
    pen.text(g, '0', x0 - (small ? 4 : 10), Y(0), px, {al: 'right', halo: 0, c: C.soft});
    pen.line(g, [[x0, Y(0)], [x1, Y(0)]], '#9aa6b2', 1.6, [6, 5]); pen.line(g, [[x0, y0 + (small ? 18 : 32)], [x0, g0]], '#8b97a2', 1.8);
    if (!small && o.zero !== 0) pen.text(g, '아주 멀리 떨어졌을 때', x1 - 4, Y(0) - 13, 14, {al: 'right', c: C.soft});
    g.save(); g.beginPath(); g.rect(x0, y0 + 4, x1 - x0 + 4, H - 8); g.clip();
    if (o.under) o.under();
    const pts = line(M.pair, .322, .8, X, Y, 200);
    if (o.two) { pen.line(g, line(M.pair, .322, RM, X, Y, 80), PUSH, small ? 3 : 5); pen.line(g, line(M.pair, RM, .8, X, Y, 120), PULL, small ? 3 : 5); }
    else pen.line(g, pts, POT, small ? 3 : 5);
    if (o.over) o.over();
    g.restore();
  };
  const level = (g, m, G, e, o = {}) => { const {small} = m, y = G.Y(e - DEEP), [a, b] = M.ends(e), B = e >= OUT ? .8 : b; pen.line(g, [[G.X(a), y], [G.X(B), y]], o.c || TOTE, o.w || (small ? 2.6 : 4)); if (o.dot !== 0) for (const v of e >= OUT ? [a] : [a, b]) pen.dot(g, G.X(v), y, small ? 3.6 : 6, o.c || TOTE); };
  const slopeAt = (g, m, G, r) => { const f = -M.pull(r) / M.PN, u = M.pair(r), L = .035; pen.line(g, [[G.X(r - L), G.Y(u - f * L)], [G.X(r + L), G.Y(u + f * L)]], M.pull(r) > 0 ? PUSH : PULL, m.small ? 2 : 3); };
  const drop = (g, m, G, r) => { pen.line(g, [[G.X(r), G.Y(M.pair(r))], [G.X(r), G.by]], 'rgba(77,95,112,.55)', m.small ? 1.3 : 1.8, [3, 5]); pen.ball(g, G.X(r), G.Y(M.pair(r)), m.small ? 6 : 10.5, GAS); };
  /* 힘 단계: 밀리는 곳 → 바닥 → 당기는 곳 */
  const tour = t => { if (still) return .43; const P = [[0, .354], [2.2, .354], [3.4, RM], [5, RM], [6.2, .43], [8.6, .43], [10, .6], [11.6, .6], [13, .354]], u = t % 13; for (let i = 1; i < P.length; i++) if (u <= P[i][0]) return mix(P[i - 1][1], P[i][1], ease((u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return .354; };
  const pairPart = {
    k: '두 원자', nick: '원자 사이의 골짜기', s: {e: 5, r: .376}, b: {e: 2, r: .376}, act: 'e', cols: '1fr 1fr .95fr 1.3fr',
    n: {
      e: {i: 1, at: [0, 0], n: '바닥에서 잰 에너지', u: 'meV', min: .5, max: 12, step: .5, d: 1, x0: 0, c: TOTE, tag: () => ''},
      r: {i: 1, at: [0, 1], n: '두 원자의 거리', u: 'nm', min: .332, max: .7, step: .004, d: 3, x0: .332, c: DIST, tag: () => ''},
      w: {at: [1, 0], n: '오가는 폭', u: 'nm', d: 3, c: C.orange, t: KINT, f: s => (gone(s) ? .8 : M.ends(s.e)[1] - M.ends(s.e)[0]), fmt: (v, s) => (gone(s) ? '끝없이' : nm(v)), un: s => (gone(s) ? '' : 'nm'), e: s => (gone(s) ? '떨어져 나가요' : `${nm(M.ends(s.e)[0])}에서 ${nm(M.ends(s.e)[1])}까지`), tag: (s, b) => (gone(s) || abs(s.e - b.e) < .01 ? '' : `${trim((M.ends(s.e)[1] - M.ends(s.e)[0]) / (M.ends(b.e)[1] - M.ends(b.e)[0]), 1)}배`)},
      U: {at: [1, 1], n: '퍼텐셜 에너지', u: 'meV', d: 1, c: POT, f: s => M.pair(s.r), e: s => `곡선에서 ${tint(DIST, nm(s.r) + ' nm')}`, tag: () => '', lo: () => -14, hi: () => 6},
      F: {at: [2, 1], n: '서로 주는 힘', u: 'pN', fmt: v => num(abs(v)), c: FOR, col: s => (M.pull(s.r) > 0 ? PUSH : PULL), f: s => M.pull(s.r), e: () => '접선의 기울기', tag: s => { const f = M.pull(s.r); return abs(f) < .6 ? '' : f > 0 ? '밀기' : '당기기'; }, lo: () => -20, hi: () => 60},
      B: {at: [3, .5], n: '두 끝의 가운데', u: 'nm', d: 3, c: MID, f: s => (gone(s) ? .8 : M.middle(s.e)), fmt: (v, s) => (gone(s) ? '없음' : nm(v)), un: s => (gone(s) ? '' : 'nm'), e: s => (gone(s) ? '돌아오지 않아요' : `결합 길이보다 ${num((M.middle(s.e) - RM) * 1000)} pm 길어요`), tag: (s, b) => (gone(s) || abs(s.e - b.e) < .01 ? '' : `${num(M.middle(s.e) / M.middle(b.e), 2)}배`), lo: () => .36, hi: () => .6},
    },
    l: [['e', 'w'], ['r', 'U', '곡선에서 읽어요'], ['U', 'F'], ['w', 'B', '먼 쪽으로 더 벌어져요']],
    steps: [
      {
        k: '예상', h: '조금 떨어뜨려 놓은 아르곤<br>원자 둘은 어떻게 될까요?', p: '아르곤은 다른 원자와 잘 결합하지 않는 기체예요. 두 원자를 0.5 nm(1 nm는 10억분의 1 m) 떨어뜨려 가만히 놓아요.',
        s: {e: 8.2, r: .5}, show: [], fix: 1, ui: {wait: 1}, ask: ['아무 일도 없다', '서로 끌려간다', '서로 밀려난다'],
        a: {h: '끌려가다가 너무 가까워지면<br>밀려나요', show: ['w'], ui: {run: 1}, p: ['아르곤도 아주 약하게는 서로 당겨요. 그러다 너무 가까워지면 세게 밀어내서 두 자리 사이를 오가요.', '맞아요. 그러다 너무 가까워지면 세게 밀어내서 두 자리 사이를 오가요.', '밀려나는 것은 더 가까울 때예요. 이 거리에서는 약하게 당겨요. 그래서 두 자리 사이를 오가요.']},
        go: '언제 밀고 언제 당길까요?',
      },
      {
        k: '힘', h: '가까우면 밀고<br>멀면 당겨요', p: '왼쪽 벽은 아주 가팔라서 조금만 가까워져도 세게 밀어요. 오른쪽 비탈은 완만해서 약하게 당겨요. 힘은 언제나 에너지가 낮아지는 쪽이에요.',
        s: {e: 5, r: .354}, act: 'r', show: ['U', 'F', 'w'], lit: ['r', 'U', 'F'], fix: 1, ui: {tour: 1},
      },
      {
        k: '결합', h: '가장 낮은 곳의 거리가<br>결합 길이예요', p: '0.376 nm에서는 힘이 0이고, 어느 쪽으로 밀려나도 되돌아와요. 안정한 평형이지요. 바닥은 멀리 떨어졌을 때보다 약 12.3 meV 낮아요.',
        s: {e: .5, r: .376}, act: 'r', show: ['U', 'F', 'w'], lit: ['r', 'U', 'F'], fix: 1, ui: {bond: 1},
      },
      {
        k: '끊기', h: '골짜기를 벗어날 만큼<br>에너지를 주면 떨어져요', p: '골짜기의 깊이가 결합을 끊는 데 드는 에너지예요. 방 안의 아르곤은 평균 약 39 meV로 날아다녀서 만나도 붙어 있지 못해요. 그래서 기체예요.',
        s: {e: 5, r: .376}, show: ['U', 'F', 'w'], lit: ['e', 'w'], fix: 1, ui: {cut: 1},
      },
      {
        k: '용수철', h: '바닥 근처의 작은 떨림은<br>용수철과 똑같아요', p: '바닥을 크게 보면 용수철의 곡선 ½kx²과 겹쳐요. 이 두 원자는 약 1 N/m인 아주 무른 용수철로 이어 놓은 셈이에요. 크게 떨리면 곡선이 벌어져서 맞지 않아요.',
        s: {e: .5, r: .376}, show: ['U', 'F', 'w'], lit: ['e', 'w'], fix: 1, ui: {zoom: 1, run: 1},
      },
      {
        k: '늘어남', h: '많이 떨릴수록<br>가운데가 바깥으로 밀려요', p: '가까워지는 쪽은 벽이 막고, 멀어지는 쪽은 완만해요. 그래서 에너지가 커지면 평균 거리가 늘어나요. 뜨거운 철로가 길어지는 열팽창도 이렇게 생겨요.',
        s: {e: 8, r: .376}, b: {e: 1, r: .376}, lit: ['e', 'w', 'B'], fix: 1, ui: {lean: 1, run: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `두 끝의 가운데가<br>${nm(M.middle(s.e))} nm예요`, p: '초록 선을 끌면 에너지가, 오른쪽 원자를 끌면 거리가 바뀌어요. 원자를 잡아 두면 그 자리의 힘이 보여요. <b>F = −dU/dr</b>',
        s: {e: 6, r: .376}, b: {e: 2, r: .376}, ui: {run: 1, k: 1, mid: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '바닥에서 4.3 meV만큼 떨리는<br>두 원자를 떼어 놓으려면?', p: '골짜기의 깊이는 12.3 meV예요. 에너지를 적어도 얼마나 더 주어야 할까요?',
            s: {e: 4.3, r: .376}, b: {e: 4.3, r: .376}, show: [], lit: [], keep: 1, fix: 1, ui: {run: 1, more: 1}, after: {more: 2}, ask: ['4.3 meV', '8.0 meV', '12.3 meV'], ok: 1,
            yes: '맞았어요. 8.0 meV예요', yp: '초록 선을 0까지 올리면 떨어져요. 12.3 − 4.3 = 8.0 meV만 더 주면 돼요.',
            why: ['이미 가지고 있는 에너지예요. 초록 선에서 점선 0까지가 얼마인지 보세요.', '', '바닥에 가만히 있을 때 드는 에너지예요. 이미 4.3 meV만큼 올라와 있어요.'],
          },
          {
            h: '떨어진 두 원자가 결합하면<br>에너지는 어떻게 될까요?', p: '멀리 있던 원자 둘이 만나 골짜기 바닥에 자리를 잡았어요.',
            s: {e: .5, r: .6}, b: {e: .5, r: .6}, show: [], lit: [], keep: 1, fix: 1, ui: {join: 1}, after: {join: 2}, then: m => { m.t = 0; }, ask: ['에너지를 내놓는다', '에너지를 받아들인다', '그대로다'], ok: 0,
            yes: '맞았어요. 에너지를 내놓아요', yp: '0에서 −12.3 meV로 내려갔으니 12.3 meV를 빛이나 다른 원자의 움직임으로 내놓아요. 거꾸로 결합을 끊을 때는 그만큼 받아야 해요. 끊을 때 에너지가 나오는 것이 아니에요.',
            why: ['', '결합을 끊을 때의 이야기예요. 곡선에서 어느 쪽으로 내려갔는지 보세요.', '곡선의 높이가 0에서 −12.3 meV로 바뀌었어요. 그 차이는 어디로 갔을까요?'],
          },
          {
            h: '두 원자를 가만히 두어도<br>움직이지 않는 거리에 놓으세요', p: '당기지도 밀지도 않는 자리예요. 오른쪽 원자를 끌어 보세요.',
            s: {e: 5, r: .5}, b: {e: 5, r: .5}, act: 'r', show: [], fix: ['e'], ui: {k: 1, only: 1, hold: 1}, btn: '놓기', throw: () => 2.2, after: {k: 0, hold: 0, set: 1},
            ok: m => abs(m.s.r - RM) < .003, yes: '맞았어요. 0.376 nm예요', yp: '골짜기의 바닥이에요. 접선이 평평해서 힘이 0이에요. 조금 밀려나도 되돌리는 힘이 생기니 그 둘레에 머물러요.',
            no: ({s}) => (s.r > RM ? '서로 당겨서 가까워졌어요. 곡선이 더 낮아지는 쪽으로 옮겨 보세요.' : '서로 밀어서 멀어졌어요. 조금 더 떨어뜨려 놓아 보세요.'),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m), L = [{id: 'r', x: G.X(m.s.r), y: G.by, r: G.R}]; if (!m.ui.only) L.unshift({id: 'e', x: G.X(.8) - (m.small ? 14 : 30), y: G.Y(EN(m.s)), r: 30}); return L; },
    grab(m, id) { if (id === 'r') m.mem.pin = 1; },
    touch(m, id) { m.mem.pin = id === 'r' ? 1 : 0; m.t = 0; },
    pull(m, id, x, y) { const G = geo2(m); if (id === 'e') { m.mem.pin = 0; m.set({e: clamp(round(((G.g0 - y) / (G.g0 - G.top) * 20.7 - 14.2 + DEEP) * 2) / 2, .5, 12)}, 'e'); } else { m.mem.pin = 1; m.set({r: clamp(.332 + round(((x - G.x0) / G.k - .332) / .004) * .004, .332, .7)}, 'r'); } },
    enter(m) { m.mem = {pin: 0, ph: 0, far: 0}; },
    tick(m, e) {
      const {ui, s, mem} = m;
      if (ui.tour) { s.r = tour(m.t); return; }
      if (ui.bond) { s.r = RM; return; }
      if (ui.cut) {
        const u = still ? 4 : m.t % 9;
        s.e = u < 2.6 ? 5 : u < 4.4 ? mix(5, 14, ease((u - 2.6) / 1.8)) : 14;
        if (s.e < OUT) { mem.ph = (mem.ph || 0) + e * .55; s.r = M.shake(min(s.e, 11.5)).at(mem.ph); mem.r = s.r; } else { const v = .1 + .05 * max(0, s.e - DEEP); mem.r = min(1.05, (mem.r || RM) + e * v * (mem.r < .42 ? 1.6 : 1)); s.r = still ? .72 : mem.r; }
        return;
      }
      if (ui.join) { const u = m.t; s.r = ui.join === 1 ? .7 : still || u > 3 ? RM + (still ? 0 : .008 * sin(u * 7)) : mix(.7, RM, ease(u / 3)); return; }
      if (ui.set || (ui.only && ui.wait === 0)) return;
      if (!ui.run || mem.pin || m.hold === 'r') return;
      mem.ph = still ? .2 : (mem.ph == null ? .5 : mem.ph) + e * (ui.zoom ? .5 : .4);
      s.r = M.shake(s.e).at(mem.ph);
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m, G = geo2(m), {X, Y, by, R} = G, r = s.r, e = s.e;
      cold(g, w, h, m);
      if (ui.zoom) return magnify(g, w, h, m, G);
      const vis = min(r, .92);
      if (ui.wait) {
        const y0 = G.top - (small ? 10 : 24), lx = x0of(m, G); card(g, lx, y0, w - lx - (small ? 5 : 24), G.g0 - y0 + (small ? 6 : 12));
        pen.box(g, lx + 10, y0 + 10, w - lx - (small ? 25 : 44), G.g0 - y0 - (small ? 14 : 8), 10, 'rgba(236,233,247,.96)'); pen.text(g, small ? '두 원자를 놓으면?' : '두 원자를 놓으면 어떻게 될까요?', (lx + w - (small ? 5 : 24)) / 2, (y0 + G.g0) / 2, fs + (small ? 1 : 4), {halo: 0, c: '#4a3492', w: 600});
        both(g, m, G, .5); ruler(g, m, G, .5); return;
      }
      if (ui.tour) {
        dish(g, m, G, {two: 1, over: () => slopeAt(g, m, G, r)}); drop(g, m, G, r); both(g, m, G, r); forces(g, m, G, r); ruler(g, m, G, r);
        pen.text(g, small ? '미는 벽' : '밀어내는 벽', X(small ? .17 : .22), Y(2.8), small ? 13 : 17, {c: PUSH, w: 600}); pen.text(g, '당기는 비탈', X(.6), Y(-6), small ? 13 : 17, {c: PULL, w: 600});
        return;
      }
      if (ui.bond) {
        dish(g, m, G, {over: () => { pen.line(g, [[X(.32), Y(-DEEP)], [X(.6), Y(-DEEP)]], GO, small ? 1.6 : 2.4, [6, 5]); pen.span(g, X(.56), Y(0), X(.56), Y(-DEEP), GO, small ? 2.4 : 4, small ? 4 : 7); }});
        pen.chip(g, '12.3 meV', X(.56) + (small ? 7 : 14), Y(-7.2), fs + (small ? 0 : 2), {al: 'left', c: GO, W: w}); pen.chip(g, '결합 길이', X(RM) - (small ? 22 : 40), Y(-DEEP) - (small ? 0 : 0), small ? 13 : 16, {al: 'right', c: DIST});
        drop(g, m, G, r); both(g, m, G, r); forces(g, m, G, r); ruler(g, m, G, r, small ? '0.376 nm' : '결합 길이 0.376 nm'); return;
      }
      if (ui.cut) {
        dish(g, m, G, {zero: e > 9 ? 0 : 1, over: () => { level(g, m, G, e, {}); if (r < .8) pen.line(g, [[X(r), Y(M.pair(r))], [X(r), Y(EN(s))]], KIN, small ? 3.4 : 6); }});
        if (r < .8) drop(g, m, G, r);
        atom(g, m, G, X(0), by); if (r < .95) atom(g, m, G, X(r), by);
        pen.chip(g, `바닥에서 ${num(e, 1)} meV`, X(small ? .6 : .62), Y(EN(s)) - (small ? 14 : 22), small ? 13 : 16, {c: TOTE, W: w});
        /* 방 안의 원자가 가진 에너지와 견주기 */
        if (small) for (const [v, y, c, k, t] of [[39, Y(-4), '#d9640c', KINT, '방 안 39'], [12.3, Y(-9.4), GO, GO, '깊이 12.3']]) { pen.text(g, t, X(.02), y, 13, {al: 'left', c: k, w: 600}); pen.box(g, X(.02), y + 9, 78 * v / 39, 6, 2, c); }
        else {
          const bx = X(.03), bw = 24, bh = 88, y1 = Y(-13.2);
          for (const [v, x, c, k, L] of [[39, bx, '#d9640c', KINT, ['방 안의', '원자']], [12.3, bx + bw * 2.4, GO, GO, ['깊이']]]) { const H = bh * v / 39; pen.box(g, x, y1 - H, bw, H, 3, c); pen.text(g, `${v}`, x + bw / 2, y1 - H - 12, 15, {c: k, w: 600}); L.forEach((t, i) => pen.text(g, t, x + bw / 2, y1 - H - 31 - 17 * (L.length - 1 - i), 14, {c: k})); }
        }
        return;
      }
      if (ui.join) {
        const on = ui.join === 2, d = still || m.t > 3;
        dish(g, m, G, {over: () => { if (on && d) pen.arrow(g, X(.6), Y(0), X(.6), Y(-DEEP), GO, small ? 4 : 7); }});
        if (on && d) pen.chip(g, small ? '12.3 meV' : '12.3 meV를 내놓아요', X(.6) + (small ? 8 : 14), Y(-7), small ? 13 : 16, {al: 'left', c: GO, W: w});
        drop(g, m, G, r); both(g, m, G, r); return;
      }
      /* 오가는 두 원자 */
      const pin = mem.pin || ui.only || ui.set, [a, b] = M.ends(e);
      const over = () => {
        if (ui.lean) for (const q of [2, 5, 8, 11]) level(g, m, G, q, {c: q === 8 ? TOTE : 'rgba(31,127,76,.4)', w: small ? 1.8 : 3, dot: q === 8 ? 1 : 0});
        else if (!ui.only && !ui.set) level(g, m, G, e);
        if (ui.lean || ui.mid) {
          const L = []; for (let q = .1; q <= 11.6; q += .3) L.push([X(M.middle(q)), Y(q - DEEP)]);
          pen.line(g, L, MID, small ? 2 : 3, [6, 4]); pen.line(g, [[X(RM), Y(-DEEP)], [X(RM), Y(.5)]], 'rgba(118,131,143,.8)', 1.6, [3, 4]);
          for (const q of ui.lean ? [2, 5, 8, 11] : [e]) pen.dot(g, X(M.middle(q)), Y(q - DEEP), small ? 4 : 7, MID);
        }
        if (!pin && EN(s) - M.pair(r) > .2) pen.line(g, [[X(r), Y(M.pair(r))], [X(r), Y(EN(s))]], KIN, small ? 3.4 : 6);
        if (mem.pin && !ui.set) slopeAt(g, m, G, r);
      };
      dish(g, m, G, {over});
      if (ui.more) { const x = X(.56); pen.arrow(g, x, Y(EN(s)), x, Y(0) + 1, GO, small ? 4 : 7); pen.chip(g, ui.more === 2 ? '8.0 meV' : '?', x + (small ? 8 : 16), Y(EN(s) / 2), fs + (small ? 0 : 2), {al: 'left', c: GO}); pen.chip(g, '4.3 meV', X(b) + (small ? 6 : 12), Y(EN(s)) + (small ? 11 : 18), small ? 13 : 16, {al: 'left', c: TOTE}); }
      let q = r;
      if (ui.only && ui.wait === 0 && !ui.set) { const D = M.pair(r) + DEEP, S = D < 11.8 && D > .02 ? M.shake(D) : null; if (S) q = S.at(r > RM ? .5 + m.t * .45 : m.t * .45); else if (D >= 11.8) q = r + m.t * (r > RM ? -.02 : .16); }
      if (ui.set) q = RM + (still ? 0 : .004 * sin(m.t * 6) * Math.exp(-m.t * .5));
      drop(g, m, G, q); both(g, m, G, q);
      if (ui.hold && ui.wait !== 0 || mem.pin && !ui.set && !(ui.only)) { if (!ui.only) forces(g, m, G, q); ruler(g, m, G, q); }
      else if (ui.set) { pen.chip(g, '힘 0', (X(0) + X(q)) / 2, by, fs, {c: '#4a3492'}); ruler(g, m, G, RM); }
      else if (ui.lean || ui.mid) { const y = by + (small ? 25 : 58), M0 = M.middle(e); pen.span(g, X(a), y, X(b), y, C.orange, small ? 2.2 : 3.6, small ? 4 : 7); pen.dot(g, X(M0), y, small ? 4 : 7, MID); pen.chip(g, `${nm(M0)} nm`, X(a) - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', c: MID}); }
      else if (ui.run && !ui.more) { const y = by + (small ? 25 : 58); pen.span(g, X(a), y, X(b), y, C.orange, small ? 2.2 : 3.6, small ? 4 : 7); pen.chip(g, `${num(a, 2)}~${num(b, 2)} nm`, X(a) - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', c: KINT}); }
      if (ui.k) { const L = pairPart.knobs(m); for (const k of L) if (k.id === 'e') pen.knob(g, k.x, k.y, TOTE, 'y', m.hot === 'e' || m.hold === 'e', small ? 11 : 14); else if (ui.only || mem.pin || m.hot === 'r') pen.knob(g, k.x, k.y, DIST, 'x', m.hold === 'r', small ? 10 : 13); }
    },
  };
  /* 바닥을 크게 본 모습: 용수철의 포물선과 겹친다 */
  const magnify = (g, w, h, m, G) => {
    const {s, small, fs} = m, r0 = .33, r1 = .436, u0 = -12.9, u1 = -5.2, {x0, x1, g0, top, by, R} = G, x = v => mix(x0, x1, (v - r0) / (r1 - r0)), y = u => mix(g0, top, (u - u0) / (u1 - u0)), r = s.r, lx = x0 - (small ? 25 : 60), y0 = top - (small ? 10 : 24), px = small ? 13 : 15;
    card(g, lx, y0, w - lx - (small ? 5 : 24), g0 - y0 + (small ? 6 : 12));
    pen.text(g, small ? '바닥을 크게' : '바닥 둘레를 크게 본 모습', lx + (small ? 6 : 14), y0 + (small ? 12 : 22), px, {al: 'left', halo: 0, c: POT, w: 600});
    g.save(); g.beginPath(); g.rect(x0, y0 + (small ? 18 : 34), x1 - x0, g0 - y0 - (small ? 18 : 34)); g.clip();
    pen.line(g, line(M.bowl, r0, r1, x, y, 90), C.orange, small ? 6 : 11); pen.line(g, line(M.pair, r0, r1, x, y, 90), POT, small ? 2.6 : 4.4);
    g.restore();
    const [a, b] = M.ends(s.e); pen.line(g, [[x(a), y(s.e - DEEP)], [x(b), y(s.e - DEEP)]], TOTE, small ? 2.6 : 4);
    pen.text(g, small ? '용수철' : '용수철의 곡선', x(.4175), y(small ? -6.4 : -6), px, {al: 'right', c: KINT, w: 600}); pen.text(g, small ? '두 원자' : '두 원자의 곡선', x(.4245), y(-8.2), px, {al: 'left', c: POT, w: 600});
    pen.ball(g, x(r), y(M.pair(r)), small ? 6 : 10.5, GAS);
    /* 아래: 용수철로 이은 두 원자. 떨림은 그래프와 같은 비율로 크게 */
    const cx = (x0 + x1) / 2, L = small ? 118 : 270, d = (r - RM) * (x1 - x0) / (r1 - r0) * .9, xa = cx - L / 2, xb = cx + L / 2 + d;
    spring(g, xa + R * .55, xb - R * .55, by, small ? 7 : 15, 8, small ? 2 : 3.6);
    atom(g, m, G, xa, by); atom(g, m, G, xb, by);
    pen.chip(g, '약 1 N/m', (xa + xb) / 2, by + (small ? 22 : 46), fs, {c: KINT});
    if (!small) pen.text(g, '떨림을 크게 그렸어요', x1, by + 58, 14, {al: 'right', c: C.soft});
  };
  Flow.add('G1-03', {parts: [well, pairPart]});
})();
