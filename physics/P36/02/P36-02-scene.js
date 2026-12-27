/* P36-02 길이 수축: ① 별까지의 여행 ② 지나가는 우주선과 뮤온.
   우주선과 별의 크기는 거리와 비례하지 않게 크게 그린다. 그림은 눈에 비친 모습이 아니라 잰 길이를 나타낸다. 계산은 P36-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P36_02;
  const {min, max, abs, floor, PI, sin} = Math;
  const VEL = C.blue, EARTH = C.orange, EARTHT = C.orangeT, OWN = C.green, DIST = C.plum, MU = '#a03a94', TICK = '#b57605', LIGHT = '#f0a818';
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const SKY = '248,248,254';
  const stars = (g, w, h, a = 1) => { for (let i = 0; i < 46; i++) pen.dot(g, (i * 137.5 + 40) % w, (i * 71.3 + 13) % h, i % 5 ? 1.1 : 1.9, `rgba(255,255,255,${.9 * a})`); };

  /* 사람. suit 1 이면 우주복 */
  const person = (g, x, y, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s), c = o.suit ? '#ee935a' : o.c || '#5a8fc8', q = o.face || 1;
    L([-.09, .03], [-.05, .38], o.suit ? '#d97b42' : '#3b4a5c', .12); L([.09, .03], [.05, .38], o.suit ? '#d97b42' : '#3b4a5c', .12);
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c);
    L([-.11 * q, .64], [-.2 * q, .42], c, .09); L([.1 * q, .64], o.up ? [.27 * q, .82] : [.24 * q, .5], c, .09);
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1');
    if (o.suit) { g.beginPath(); g.arc(x, y - .82 * s, .16 * s, 0, 7); g.fillStyle = 'rgba(196,222,246,.45)'; g.fill(); g.strokeStyle = '#8fa3bd'; g.lineWidth = .04 * s; g.stroke(); }
    else { g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill(); }
  };
  const glow = (g, x, y, r) => { const s = g.createRadialGradient(x, y, 0, x, y, r * 3); s.addColorStop(0, 'rgba(255,196,60,.85)'); s.addColorStop(1, 'rgba(255,196,60,0)'); pen.dot(g, x, y, r * 3, s); pen.dot(g, x, y, r, '#fff4c8'); pen.dot(g, x, y, r * .62, LIGHT); };
  /* 우주선: 가운데는 속이 보이는 방 */
  const ship = (g, x, y, L, H, o = {}) => {
    const a = L / 2, b = H / 2, P = (u, v) => [x + u * a, y + v * b];
    if (o.fire) { const f = still ? 1 : 1 + .12 * sin(o.t * 30); g.beginPath(); g.moveTo(...P(-.94, -.34)); g.quadraticCurveTo(...P(-1.2, -.2), ...P(-1.28 * f - .1 * o.fire, 0)); g.quadraticCurveTo(...P(-1.2, .2), ...P(-.94, .34)); g.closePath(); g.fillStyle = '#f59a3a'; g.fill(); g.beginPath(); g.moveTo(...P(-.94, -.18)); g.quadraticCurveTo(...P(-1.08, 0), ...P(-1.14 * f, 0)); g.quadraticCurveTo(...P(-1.08, 0), ...P(-.94, .18)); g.closePath(); g.fillStyle = '#ffe08a'; g.fill(); }
    pen.area(g, [P(-.9, -.62), P(-1.02, -1.18), P(-.78, -1.18), P(-.5, -.8)], '#4d6fb0'); pen.area(g, [P(-.9, .62), P(-1.02, 1.18), P(-.78, 1.18), P(-.5, .8)], '#3f5f9c');
    g.beginPath(); g.moveTo(...P(-.94, -.56)); g.quadraticCurveTo(...P(-.9, -1), ...P(-.6, -1)); g.lineTo(...P(.42, -1)); g.quadraticCurveTo(...P(.84, -.86), ...P(1, 0)); g.quadraticCurveTo(...P(.84, .86), ...P(.42, 1)); g.lineTo(...P(-.6, 1)); g.quadraticCurveTo(...P(-.9, 1), ...P(-.94, .56)); g.closePath();
    const s = g.createLinearGradient(0, y - b, 0, y + b); s.addColorStop(0, '#ffffff'); s.addColorStop(.55, '#e9edf5'); s.addColorStop(1, '#c3ccda'); g.fillStyle = s; g.fill(); g.strokeStyle = '#a9b5c6'; g.lineWidth = max(1.2, H * .012); g.stroke();
    g.beginPath(); g.moveTo(...P(.62, -.72)); g.quadraticCurveTo(...P(.86, -.5), ...P(.93, 0)); g.lineTo(...P(.62, 0)); g.closePath(); g.fillStyle = '#9cc6ee'; g.fill();
    pen.box(g, x - .56 * a, y - .82 * b, 1.06 * a, 1.64 * b, H * .06, '#eef4fd');
    g.strokeStyle = '#8ea3c4'; g.lineWidth = max(1.2, H * .014); g.beginPath(); g.roundRect(x - .56 * a, y - .82 * b, 1.06 * a, 1.64 * b, H * .06); g.stroke();
    pen.box(g, x - .56 * a, y + .72 * b, 1.06 * a, .1 * b, 1, '#b4c2d6');
    pen.box(g, x - .92 * a, y - .1 * b, .3 * a, .2 * b, 3, '#4d6fb0');
  };
  const earth = (g, x, y, r, k = 1) => {
    g.save(); g.translate(x, y); g.scale(k, 1); const s = g.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); s.addColorStop(0, '#8fd0f5'); s.addColorStop(1, '#3179c4'); pen.dot(g, 0, 0, r, s);
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); for (const [a, b, u, v, q] of [[-.35, -.35, .42, .3, .4], [.1, .32, .3, .4, -.2], [.62, -.1, .26, .4, .3]]) { g.beginPath(); g.ellipse(a * r, b * r, u * r, v * r, q, 0, 7); g.fillStyle = '#74b27a'; g.fill(); } g.restore();
  };
  const star = (g, x, y, r, k = 1) => { g.save(); g.translate(x, y); g.scale(k, 1); const s = g.createRadialGradient(0, 0, r * .3, 0, 0, r * 2); s.addColorStop(0, 'rgba(255,196,84,.95)'); s.addColorStop(1, 'rgba(255,196,84,0)'); pen.dot(g, 0, 0, r * 2, s); const q = g.createRadialGradient(-r * .3, -r * .3, 1, 0, 0, r); q.addColorStop(0, '#fff3c4'); q.addColorStop(1, '#f2a22c'); pen.dot(g, 0, 0, r, q); g.restore(); };
  const crew = (g, x, y, L, H, o = {}) => { g.save(); g.translate(x, y); g.scale(o.k || 1, 1); ship(g, 0, 0, L, H, o); if (o.man !== 0) person(g, -L * .04, H * .36, H * .5, {suit: 1}); g.restore(); };

  /* ── 별까지의 여행 ── */
  const TT = 3.4;                       // 땅에서 본 여행을 화면에서 보여 주는 시간(초)
  const trip = (g, w, h, m, o) => {
    const {A, small, s} = m, b = s.v / 100, k = 1 / M.gamma(b), E = M.earth(s.D, b), px = small ? 13 : 16, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 14), top = A.y0 + (small ? 2 : 6), yb = h - (small ? 6 : 16), gap = small ? 6 : 12;
    pen.fade(g, 0, 0, w, h, '#e9ecfa', '#f8f3f6');
    const both = o.ship, H = both ? (yb - top - gap) / 2 : yb - top, cyc = TT + 1.8, tt = still ? TT * .62 : min(m.t % cyc, TT), yr = tt / TT * E;   // 지난 햇수(두 그림이 같은 빠르기로 흐른다)
    const r = small ? 13 : both ? 24 : 34, L = small ? 58 : both ? 116 : 150, Hs = L / 1.9, ex = x0 + (small ? 40 : both ? 84 : 100), U = (x1 - ex - (small ? 34 : 70)) / max(s.D, 8);
    const pane = (y, n, c, f) => { g.save(); g.beginPath(); g.roundRect(x0, y, x1 - x0, H, small ? 10 : 16); g.clip(); pen.fade(g, x0, y, x1 - x0, H, '#a9b6ea', '#d9dcf5'); g.translate(x0, y); stars(g, x1 - x0, H); g.translate(-x0, -y); f(y); g.restore(); pen.chip(g, n, x0 + (small ? 6 : 14), y + (small ? 13 : 24), px, {al: 'left', c}); };
    const rule = (a, z, y, T, c) => { pen.span(g, a, y, z, y, c, small ? 2 : 3, small ? 4 : 7); pen.chip(g, T, (a + z) / 2, y, small ? 13.5 : 18, {c, W: w}); };
    pane(top, '땅에서 재면', EARTHT, y => {
      const c0 = y + H * (both ? .48 : .46), up = c0 - Hs * (both ? .3 : .5), cy = c0 + Hs * (both ? .3 : .5), sx = ex + s.D * U * (yr / E), z = ex + s.D * U, lx = ex + min(yr, s.D) * U;
      pen.line(g, [[ex, up], [z, up]], 'rgba(255,255,255,.75)', small ? 1.4 : 2.4, [6, 6]); earth(g, ex, up, r); star(g, z, up, r * .95);
      if (yr < s.D) { pen.line(g, [[max(ex, lx - (small ? 24 : 60)), up], [lx, up]], 'rgba(255,214,92,.9)', small ? 3 : 5); glow(g, lx, up, small ? 4 : 7); if (!both) pen.text(g, '빛', lx, up - (small ? 14 : 26), px, {c: '#8a5a00', w: 600}); }
      crew(g, clamp(sx, ex, z), cy, L * k, Hs, {fire: yr < E ? .8 : 0, t: m.t, man: small ? 0 : 1, k: 1});
      rule(ex, z, y + H - (small ? 14 : 28), `${num(s.D)}광년`, EARTHT);
      if (o.E) pen.chip(g, `땅의 시계 ${num(yr, 1)}년`, x0 + (small ? 88 : 122), y + (small ? 13 : 24), small ? 13 : 17, {al: 'left', c: EARTHT, W: w});
      if (o.S) pen.chip(g, `${small ? '' : '우주선의 시계 '}${num(yr * k, 1)}년`, clamp(sx, ex + 30, z - 10), both ? up - (small ? 24 : 42) : cy + Hs / 2 + (small ? 14 : 24), small ? 13 : 16, {c: OWN, W: w});
    });
    if (both) pane(top + H + gap, '우주선에서 재면', OWN, y => {
      const S = M.ship(s.D, b), X = M.seen(s.D, b), t = min(yr, S), d = b * t * U, c0 = y + H * .48, up = c0 - Hs * .3, cy = c0 + Hs * .3;
      pen.line(g, [[ex - d, up], [ex - d + X * U, up]], 'rgba(255,255,255,.75)', small ? 1.4 : 2.4, [6, 6]); earth(g, ex - d, up, r, k); star(g, ex - d + X * U, up, r * .95, k);
      if (t < S) pen.arrow(g, ex - d + X * U - r - (small ? 4 : 10), up + (small ? 11 : 22), ex - d + X * U - r - (small ? 28 : 60), up + (small ? 11 : 22), VEL, small ? 2.6 : 4.5);
      crew(g, ex, cy, L, Hs, {fire: 0, t: m.t, man: small ? 0 : 1});
      rule(ex, ex + X * U, y + H - (small ? 14 : 28), `${trim(X, 1)}광년`, DIST);
      pen.chip(g, `우주선의 시계 ${num(t, 1)}년`, x0 + (small ? 106 : 148), y + (small ? 13 : 24), small ? 13 : 17, {al: 'left', c: OWN, W: w});
    });
  };
  /* 비행기로 서울에서 부산까지 */
  const plane = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 20 : 60), x1 = w - (small ? 20 : 70), yb = h - (small ? 34 : 80), k = small ? .5 : 1, T = 5, u = still ? .55 : (m.t % T) / T, x = mix(x0, x1, u), y = yb - (small ? 86 : 210) * sin(PI * clamp(u * .94 + .03, 0, 1)) ** .6;
    pen.fade(g, 0, 0, w, yb, '#a9d2f4', '#eef7fc');
    for (const [a, b, q] of [[.15, .3, 1], [.52, .2, .8], [.84, .4, .9]]) for (const [i, j, r] of [[-.6, .1, .6], [0, 0, 1], [.7, .1, .7]]) { g.beginPath(); g.ellipse(mix(x0, x1, a) + i * 56 * k * q, A.y0 + (yb - A.y0) * b + j * 30 * k, 48 * k * r * q, 20 * k * r * q, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
    pen.fade(g, 0, yb, w, h - yb, '#a3cd97', '#86b67d');
    for (const [X, n, H] of [[x0, '서울', 1], [x1, '부산', .8]]) { for (const [i, q] of [[-1.2, .6], [-.4, 1], [.5, .75], [1.2, .5]]) pen.box(g, X + i * 20 * k - 8 * k, yb - 52 * k * q * H, 17 * k, 52 * k * q * H, 2, '#7f97b5'); pen.chip(g, n, X, yb + (small ? 15 : 28), small ? 13.5 : 17); }
    pen.span(g, x0 + 34 * k, yb + (small ? 15 : 28), x1 - 34 * k, yb + (small ? 15 : 28), EARTHT, small ? 2 : 3, small ? 4 : 7); pen.chip(g, '325 km', (x0 + x1) / 2, yb + (small ? 15 : 28), small ? 13.5 : 18, {c: EARTHT});
    g.save(); g.translate(x, y); g.rotate((u - .5) * .5); g.scale(k, k);
    pen.area(g, [[-62, -4], [-82, -34], [-66, -34], [-42, -6]], '#3f68b0'); g.beginPath(); g.moveTo(-74, -2); g.quadraticCurveTo(-60, -14, 44, -13); g.quadraticCurveTo(78, -9, 82, 3); g.quadraticCurveTo(70, 14, 30, 13); g.lineTo(-40, 11); g.closePath(); g.fillStyle = '#f7f9fc'; g.fill(); g.strokeStyle = '#a9b8c9'; g.lineWidth = 1.4; g.stroke();
    for (let i = 0; i < 9; i++) pen.dot(g, -34 + i * 10, -4, 2.4, '#6f93bd'); pen.area(g, [[18, 4], [-22, 36], [-38, 36], [-14, 4]], '#c6d2e0'); pen.area(g, [[60, -8], [74, -3], [58, -2]], '#53657c'); g.restore();
    pen.chip(g, '초속 250 m', x, y - (small ? 24 : 50), small ? 13 : 16, {c: VEL, W: w});
  };

  const travel = {
    k: '별 여행', nick: '별 여행',
    s: {v: 80, D: 8}, b: {v: 80, D: 8}, act: 'v', cols: '1.05fr 1.1fr 1.1fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', u: '', min: 30, max: 90, step: 10, x0: 30, c: VEL, fmt: x => `빛의 ${num(x)}%`},
      D: {i: 1, at: [0, 1], n: '땅에서 잰 별까지 거리', u: '광년', min: 4, max: 12, step: 2, x0: 0, c: EARTH, t: EARTHT},
      E: {at: [1, .5], n: '땅의 시계로 걸린 시간', u: '년', d: 1, fmt: x => trim(x, 1), c: EARTH, t: EARTHT, f: s => M.earth(s.D, s.v / 100), lo: () => 0, e: s => `${num(s.D)}광년 ÷ ${tint(VEL, trim(s.v / 100, 1))}`},
      S: {at: [2, .5], n: '우주선의 시계로 걸린 시간', u: '년', d: 1, fmt: x => trim(x, 1), c: OWN, f: s => M.ship(s.D, s.v / 100), lo: () => 0, e: s => `${tint(EARTHT, trim(M.earth(s.D, s.v / 100), 1) + '년')}의 ${trim(1 / M.gamma(s.v / 100), 2)}배`},
      X: {at: [3, .5], n: '우주선에서 잰 별까지 거리', u: '광년', d: 1, fmt: x => trim(x, 1), c: DIST, f: s => M.seen(s.D, s.v / 100), lo: () => 0, e: s => `${tint(VEL, trim(s.v / 100, 1))} × ${tint(OWN, trim(M.ship(s.D, s.v / 100), 1) + '년')}`},
    },
    l: [['v', 'E'], ['D', 'E', '멀수록 오래'], ['E', 'S', '시간 팽창'], ['S', 'X', '속력 × 시간']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '빛도 8년 걸리는 별에<br>6년 만에 갈 수 있을까요?', p: '8광년은 빛이 8년 동안 가는 거리예요. 우주선은 빛의 80% 속력으로 날아요. 우주선에 탄 사람의 시계로 6년 만에 도착할 수 있을까요?',
        s: {v: 80, D: 8}, show: [], fix: 1, ui: {}, ask: ['갈 수 없다', '갈 수 있다'],
        a: {h: '우주선의 시계로는<br>6년 만에 도착해요', show: ['S'], ui: {S: 1, E: 1}, p: ['땅의 시계로는 10년이 걸려요. 그런데 우주선의 시계로는 6년밖에 지나지 않아요. 빛보다 빨리 간 것도 아니에요.', '맞아요. 땅의 시계로는 10년이 걸리지만 우주선의 시계로는 6년밖에 지나지 않아요. 빛보다 빨리 간 것은 아니에요.']},
        go: '어떻게 된 일일까요?',
      },
      {
        k: '땅 시계', h: '땅에서 보면<br>10년이 걸려요', p: '우주선은 1년에 0.8광년씩 가요. 8광년을 가려면 8 ÷ 0.8 = 10년이 걸려요. 빛보다 2년 늦게 도착해요.',
        s: {v: 80, D: 8}, show: ['E'], lit: ['v', 'D', 'E'], fix: 1, ui: {E: 1},
      },
      {
        k: '우주선 시계', h: '우주선의 시계는 천천히 가서<br>6년만 지나요', p: '땅에서 보면 빠르게 나는 우주선의 시계가 느리게 가요. 그래서 땅에서 10년이 지나는 동안 우주선의 시계는 6년만 가요.',
        s: {v: 80, D: 8}, show: ['E', 'S'], lit: ['E', 'S'], fix: 1, ui: {E: 1, S: 1},
      },
      {
        k: '짧아진 거리', h: '우주선에서 재면 별까지<br>4.8광년밖에 안 돼요', p: '우주선에 탄 사람에게는 별이 빛의 80% 속력으로 다가와요. 6년 만에 닿았으니 거리는 0.8 × 6 = 4.8광년이에요. 이렇게 짧아지는 것을 <b>길이 수축</b>이라고 해요.',
        s: {v: 80, D: 8}, show: ['S', 'X'], lit: ['S', 'X'], fix: 1, ui: {E: 1, S: 1, ship: 1},
      },
      {
        k: '합치기', h: '시간이 느려진 만큼<br>거리도 짧아져요', p: '땅에서는 우주선의 시계가 느리게 간다고 말해요. 우주선에서는 별까지의 거리가 짧다고 말해요. 말은 달라도 6년 만에 도착한다는 결과는 같아요.',
        s: {v: 80, D: 8}, fix: 1, ui: {E: 1, S: 1, ship: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `땅에서 잰 ${num(s.D)}광년이<br>우주선에서는 ${trim(M.seen(s.D, s.v / 100), 1)}광년이에요`, p: '속력을 바꿔 보세요. 느릴 때는 두 거리가 거의 같아요. 빛의 속력에 가까워질수록 우주선에서 잰 거리가 크게 짧아져요.',
        s: {v: 60, D: 8}, b: {v: 60, D: 8}, ui: {E: 1, S: 1, ship: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10광년 떨어진 별이 우주선에서<br>8광년으로 재어지게 하세요', p: '우주선의 속력을 정하고 출발해 보세요.',
            s: {v: 30, D: 10}, b: {v: 30, D: 10}, show: ['E'], fix: ['D'], ui: {wait: 1}, btn: '출발', throw: m => { m.t = 0; m.ui.wait = 0; m.ui.E = 1; m.ui.S = 1; m.ui.ship = 1; return TT + .3; }, after: {E: 1, S: 1, ship: 1, wait: 0},
            ok: m => m.s.v === 60, yes: '맞았어요. 빛의 60%예요', yp: '땅의 시계로는 16.7년, 우주선의 시계로는 13.3년이 걸려요. 0.6 × 13.3 = 8광년이에요.',
            no: ({s}) => `우주선에서 재면 ${trim(M.seen(s.D, s.v / 100), 1)}광년이에요. ${s.v < 60 ? '더 빨라야 해요.' : '조금 느려야 해요.'}`,
          },
          {
            h: '비행기를 타면 서울에서<br>부산까지도 짧아질까요?', p: '비행기는 1초에 250 m쯤 날아요. 비행기에서 재면 325 km가 얼마나 짧아질까요?',
            s: {v: 30, D: 8}, b: {v: 30, D: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {plane: 1}, ask: ['머리카락 굵기보다 훨씬 적게', '1 m쯤', '하나도 안 짧아진다'], ok: 0,
            yes: '맞았어요. 거의 표가 안 나요', yp: '1만분의 1 mm쯤 짧아져요. 머리카락 굵기의 수백분의 1이에요. 일상에서 길이 수축을 느낄 수 없는 까닭이에요.',
            why: ['', '비행기의 속력은 빛의 100만분의 1도 안 돼요. 그보다 훨씬 적게 짧아져요.', '움직이면 언제나 짧아져요. 다만 너무 적을 뿐이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.plane) plane(g, w, h, m); else if (ui.wait) { const t = m.t; m.t = 0; trip(g, w, h, m, {}); m.t = t; } else trip(g, w, h, m, ui);
      veil(g, A.x0, h, SKY);
    },
  };

  /* ── 지나가는 우주선 ── */
  const pass = (g, w, h, m, o) => {
    const {A, small, s} = m, b = s.v / 100, k = 1 / M.gamma(b), x0 = A.x0 + (small ? 2 : 0), W = w - x0, cx = x0 + W * .5, yb = h - (small ? 24 : 48), top = A.y0, px = small ? 13 : 16, U = W * .84 / 200, Hs = min((yb - top) * .3, W * .16), L0 = s.L0 * U, y1 = top + (yb - top) * .31, y2 = yb - Hs * .56, me = o.me;   // me: 우주선에서 잰 그림
    pen.fade(g, 0, 0, w, yb, '#b9c3ec', '#e6e2f5', '#fdf0e6'); stars(g, w, yb * .5); pen.fade(g, 0, yb, w, h - yb, '#c4c3d6', '#adabc6');
    const sp = b * W * (o.post ? .26 : .5), La = me ? L0 : L0 * k, Lb = me ? L0 * k : L0, span = W + L0 * 1.1, off = b && !still ? ((m.t * sp + span * (o.from ?? .42)) % span) - span / 2 : 0;
    const xa = me ? cx : cx + off, xb = me ? cx - off : cx;
    /* 땅의 물건: 정거장 표지와 서 있는 우주선 */
    for (let i = -6; i <= 6; i++) { const X = me ? cx + ((((i * 50 * U * k - off + 325 * U * k) % (650 * U * k)) + 650 * U * k) % (650 * U * k)) - 325 * U * k : cx + i * 50 * U; pen.box(g, X - (small ? 1.5 : 2.5) * (me ? k : 1), yb, (small ? 3 : 5) * (me ? k : 1), small ? 7 : 13, 1, '#7b7996'); }
    if (o.post) {
      const X = cx, nose = off + La / 2, tail = off - La / 2, v = clamp(nose / La, 0, 1), T = M.pass(s.L0, b), on = nose > 0 && tail < 0;
      pen.line(g, [[X, yb], [X, y1 - Hs * .95]], on ? C.red : '#7b7996', small ? 2 : 3.4); pen.dot(g, X, y1 - Hs * .95, small ? 4 : 7, on ? C.red : '#7b7996');
      crew(g, xa, y1, La, Hs, {fire: .8, t: m.t, k: 1, man: 0});
      g.save(); g.globalAlpha = .55; pen.line(g, [[X, y1 + Hs * .5], [X, y1 - Hs * .5]], C.red, small ? 1.6 : 2.6, [5, 4]); g.restore();
      person(g, X + (small ? 24 : 52), yb, small ? 40 : 78, {up: 1, face: -1});
      const cy = y1 + Hs * (small ? .95 : 1.02), P = small ? 13.5 : 20; pen.chip(g, `지나간 시간 ${num(v * T, 2)} μs`, X, cy + (small ? 4 : 8), P, {c: OWN, W: w});
      if (tail >= 0 || still) pen.chip(g, `초속 24만 km × ${num(T, 2)} μs = ${num(M.length(s.L0, b))} m`, X, cy + (small ? 28 : 50), P, {c: DIST, W: w});
      return;
    }
    crew(g, xb, y2, Lb, Hs, {t: m.t, man: small ? 0 : 1});
    crew(g, xa, y1, La, Hs, {fire: b && !me ? .8 : 0, t: m.t, man: small ? 0 : 1});
    if (b) { const Y = y1 - Hs * .72, d = b * (small ? 60 : 110); if (!me) pen.arrow(g, xa - d / 2, Y, xa + d / 2, Y, VEL, small ? 3 : 5); else pen.arrow(g, xb + d / 2, y2 - Hs * .66, xb - d / 2, y2 - Hs * .66, VEL, small ? 3 : 5); }
    if (o.high) for (const [X, Y, l] of [[xa, y1, La], [xb, y2, Lb]]) { const q = X + l * .5 + (small ? 9 : 18); pen.span(g, q, Y - Hs / 2, q, Y + Hs / 2, C.soft, small ? 1.6 : 2.6, small ? 3 : 6); if (!small && Y === y1) pen.text(g, '높이는 그대로', q + 10, Y, 15, {al: 'left', c: C.soft}); }
    if (o.len) for (const [X, Y, l, c, n, v] of [[xa, y1 + Hs * .5 + (small ? 10 : 20), La, DIST, me ? '내 우주선' : '지나가는 우주선', me ? s.L0 : s.L0 * k], [xb, yb + (small ? 12 : 24), Lb, me ? DIST : EARTHT, me ? '땅에 있는 우주선' : '서 있는 우주선', me ? s.L0 * k : s.L0]]) { const cc = me && n[0] !== '땅' ? OWN : c; pen.span(g, X - l / 2, Y, X + l / 2, Y, cc, small ? 2 : 3, small ? 4 : 7); pen.chip(g, `${small ? '' : n + ' '}${o.q && c === DIST ? '?' : num(v) + ' m'}`, clamp(X, x0 + 40, w - 40), Y, small ? 13.5 : 17, {c: cc, W: w}); }
    if (me) pen.chip(g, '우주선에 탄 사람이 재면', w - (small ? 6 : 14), top + (small ? 12 : 22), px, {al: 'right', c: OWN, W: w});
  };
  /* 뮤온: 땅에서 재면 10 km, 뮤온이 재면 약 450 m. 두 그림의 눈금은 같다 */
  const sky = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 14), top = A.y0 + (small ? 2 : 6), yb = h - (small ? 6 : 16), gap = small ? 6 : 12, W = (x1 - x0 - gap) / 2, H = yb - top, px = small ? 13 : 16, gr = small ? 12 : 26, y0 = top + (small ? 34 : 66), Hk = yb - gr - y0, T = 3.2, u = still ? .5 : clamp((m.t % T) / 1.8, 0, 1), hk = M.length(10, .999) / 10;
    pen.fade(g, 0, 0, w, h, '#e9ecfa', '#f8f3f6');
    ['땅에서 재면', small ? '뮤온이 재면' : '뮤온이 자기 자리에서 재면'].forEach((n, i) => {
      const x = x0 + i * (W + gap), cx = x + W * .5; g.save(); g.beginPath(); g.roundRect(x, top, W, H, small ? 10 : 16); g.clip(); pen.fade(g, x, top, W, H, '#a7b6ea', '#e3eaf8'); g.translate(x, top); stars(g, W, H * .8); g.translate(-x, -top);
      if (!i) {
        const g0 = g.createLinearGradient(0, y0, 0, yb); g0.addColorStop(0, 'rgba(160,212,248,.35)'); g0.addColorStop(1, 'rgba(120,190,240,.95)'); g.fillStyle = g0; g.fillRect(x, y0, W, yb - y0); pen.fade(g, x, yb - gr, W, gr, '#93b184', '#7f9f72');
        const y = mix(y0, yb - gr, u); pen.line(g, [[cx, y0], [cx, y]], 'rgba(160,58,148,.35)', small ? 2 : 3); pen.dot(g, cx, y, small ? 5 : 9, MU); pen.arrow(g, cx + (small ? 14 : 26), y - (small ? 16 : 30), cx + (small ? 14 : 26), y + (small ? 6 : 12), MU, small ? 2.6 : 4);
        const q = x + W * (small ? .24 : .22); pen.span(g, q, y0, q, yb - gr, EARTHT, small ? 2 : 3, small ? 4 : 7); pen.chip(g, '10 km', q, y0 + Hk * .45, small ? 13.5 : 18, {c: EARTHT, W: w});
        if (!small) pen.chip(g, '뮤온의 시계가 느려져요', cx + 18, y0 + Hk * .8, px, {c: MU, W: w});
      } else {
        const my = y0 + Hk * .42, d = max(3, Hk * hk), k = clamp(u, 0, 1), sy = my + d * (1 - k);   // 땅이 올라와 뮤온에 닿는다
        const g0 = g.createLinearGradient(0, sy - d, 0, sy); g0.addColorStop(0, 'rgba(120,190,240,.5)'); g0.addColorStop(1, 'rgba(84,160,226,1)'); g.fillStyle = g0; g.fillRect(x, sy - d, W, d); pen.fade(g, x, sy, W, yb - sy, '#93b184', '#7f9f72');
        pen.dot(g, cx, my, small ? 5 : 9, MU); for (const q of [-.3, .3]) pen.arrow(g, cx + q * W, sy + (small ? 40 : 82), cx + q * W, sy + (small ? 14 : 26), VEL, small ? 2.8 : 5);
        pen.chip(g, small ? '대기 450 m' : '대기의 두께 약 450 m', cx, my - (small ? 24 : 48), small ? 13.5 : 18, {c: DIST, W: w}); pen.chip(g, small ? '땅이 다가와요' : '땅이 빛의 99.9%로 다가와요', cx, sy + (small ? 56 : 112), px, {c: VEL, W: w});
      }
      g.restore(); pen.chip(g, n, x + (small ? 6 : 14), top + (small ? 14 : 26), px, {al: 'left', c: i ? MU : EARTHT, W: w});
    });
  };
  /* 위로 솟는 로켓 */
  const rocket = (g, w, h, m, o) => {
    const {A, small} = m, yb = h - (small ? 16 : 36), cx = mix(A.x0, w, .5), H = yb - A.y0, k = o.show ? .6 : 1, L = H * .62, wd = L * .5, d = small ? 78 : 190;
    pen.fade(g, 0, 0, w, yb, '#a9b6ea', '#e6e2f5', '#fdf0e6'); stars(g, w, yb * .6); pen.fade(g, 0, yb, w, h - yb, '#c4c3d6', '#adabc6');
    const up = (x, y, l, f) => { g.save(); g.translate(x, y); g.rotate(-PI / 2); ship(g, 0, 0, l, wd, {fire: f, t: m.t}); g.restore(); };
    up(cx - d, yb - L * .52, L, 0); const y = A.y0 + H * .46 + (still ? 0 : (small ? 3 : 7) * sin(m.t * 2)); up(cx + d, y, L * k, .8);
    pen.arrow(g, cx + d + wd * .95, y + L * .2, cx + d + wd * .95, y - L * .2, VEL, small ? 4 : 7);
    pen.chip(g, '멈춘 로켓', cx - d, yb + (small ? 0 : 4), small ? 13 : 16); pen.chip(g, '빛의 80%로 솟는 로켓', cx + d, yb + (small ? 0 : 4), small ? 13 : 16, {c: VEL, W: w});
  };
  const by = {
    k: '우주선 길이', nick: '우주선 길이',
    s: {v: 80, L0: 100}, b: {v: 80, L0: 100}, act: 'v', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '우주선의 속력', u: '', min: 0, max: 90, step: 10, x0: 0, c: VEL, fmt: x => (abs(x) < .5 ? '멈춤' : `빛의 ${num(x)}%`)},
      L0: {i: 1, at: [0, 1], n: '멈춰 있을 때의 길이', u: 'm', min: 50, max: 200, step: 50, x0: 0, c: EARTH, t: EARTHT},
      k: {at: [1, 0], n: '진행 방향으로 줄어든 정도', u: '배', d: 2, fmt: x => trim(x, 2), c: TICK, f: s => 1 / M.gamma(s.v / 100), lo: () => 0, tag: () => '', e: () => '높이는 줄어들지 않아요'},
      L: {at: [2, .5], n: '땅에서 잰 길이', u: 'm', c: DIST, f: s => M.length(s.L0, s.v / 100), lo: () => 0, e: s => `${tint(EARTHT, num(s.L0) + ' m')} × ${tint(TICK, trim(1 / M.gamma(s.v / 100), 2))}`},
    },
    l: [['v', 'k', '빠를수록 짧아져요'], ['k', 'L'], ['L0', 'L']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '빛의 80%로 지나가는<br>우주선의 길이를 재면?', p: '길이가 100 m인 우주선이 있어요. 똑같은 우주선이 빛의 80% 속력으로 지나갈 때 땅에서 길이와 높이를 재어 봐요.',
        s: {v: 80, L0: 100}, show: [], fix: 1, ui: {len: 1, q: 1}, ask: ['길이와 높이가 그대로다', '길이만 짧아진다', '길이와 높이가 함께 줄어든다'],
        a: {h: '길이만 60 m로<br>짧아져요', show: ['k', 'L'], ui: {len: 1, high: 1}, p: ['멈춰 있을 때와 똑같을 것 같지요. 그런데 땅에서 재면 앞뒤 길이가 60 m로 짧아져요. 높이는 그대로예요.', '맞아요. 움직이는 방향의 길이만 짧아져요. 높이는 그대로예요.', '짧아지는 것은 맞아요. 하지만 움직이는 방향으로만 짧아지고 높이는 그대로예요.']},
      },
      {
        k: '재는 법', h: '지나가는 시간에<br>속력을 곱하면 길이예요', p: '기둥 옆에 서서 앞부분이 올 때 시계를 누르고 뒷부분이 지나갈 때 멈춰요. 0.25 μs가 걸렸으니 길이는 60 m예요. 그림은 눈에 비친 모습이 아니라 이렇게 잰 길이예요.',
        s: {v: 80, L0: 100}, show: ['L'], lit: ['L'], fix: 1, ui: {post: 1},
      },
      {
        k: '서로 짧다', h: '우주선에서 재면<br>땅에 있는 것이 짧아요', p: '우주선에 탄 사람에게는 자기 우주선이 그대로 100 m예요. 오히려 뒤로 지나가는 땅의 우주선이 60 m로 짧아요. 움직이는 쪽이 짧게 재어져요.',
        s: {v: 80, L0: 100}, show: [], lit: [], fix: 1, ui: {me: 1, len: 1},
      },
      {
        k: '뮤온', h: '뮤온에게는 대기가<br>450 m로 얇아요', p: '뮤온은 660 m쯤 가면 사라져요. 땅에서는 뮤온의 시계가 느려져서 10 km를 온다고 말해요. 뮤온에게는 10 km가 450 m로 짧아서 사라지기 전에 땅에 닿아요.',
        s: {v: 80, L0: 100}, show: [], lit: [], fix: 1, ui: {sky: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < .5 ? '멈춰 있으면<br>길이가 똑같아요' : `${num(s.L0)} m 우주선을 땅에서 재면<br>${num(M.length(s.L0, s.v / 100))} m예요`), p: '속력을 바꿔 보세요. 원래 길이가 두 배면 잰 길이도 두 배예요. 줄어드는 정도는 속력만으로 정해져요.',
        s: {v: 60, L0: 100}, b: {v: 60, L0: 100}, ui: {len: 1, high: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '위로 솟는 로켓은<br>어디가 짧아질까요?', p: '로켓이 빛의 80% 속력으로 곧장 위로 날아가요. 땅에서 재면 어디가 짧아질까요?',
            s: {v: 80, L0: 100}, b: {v: 80, L0: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {rocket: 1}, after: {show: 1}, ask: ['로켓의 폭', '로켓의 높이', '폭과 높이 모두'], ok: 1,
            yes: '맞았어요. 높이가 짧아져요', yp: '움직이는 방향의 길이만 짧아져요. 위로 날면 높이가, 옆으로 날면 앞뒤 길이가 짧아져요.',
            why: ['폭은 움직이는 방향일까요?', '', '움직이는 방향으로만 짧아져요.'],
          },
          {
            h: '200 m 우주선이 땅에서<br>120 m로 재어지게 하세요', p: '우주선의 속력을 정하고 길이를 재어 보세요.',
            s: {v: 40, L0: 200}, b: {v: 40, L0: 200}, show: ['k'], fix: ['L0'], ui: {len: 1, q: 1}, btn: '재어 보기', throw: m => { m.t = 0; return 1.2; }, after: {q: 0},
            ok: m => m.s.v === 80, yes: '맞았어요. 빛의 80%예요', yp: '0.6배로 줄어드니 200 × 0.6 = 120 m예요.',
            no: ({s}) => `땅에서 재니 ${num(M.length(s.L0, s.v / 100))} m예요. ${s.v < 80 ? '더 빨라야 해요.' : '조금 느려야 해요.'}`,
          },
          {
            h: '뮤온은 왜 땅에 닿는다고<br>말할까요?', p: '땅에 있는 사람은 “뮤온의 시계가 느려져서 멀리 온다”고 말해요. 뮤온과 함께 움직이는 사람은 뭐라고 말할까요?',
            s: {v: 80, L0: 100}, b: {v: 80, L0: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {sky: 1}, ask: ['내 수명이 길어져서', '빛보다 빨라서', '땅까지 거리가 짧아져서'], ok: 2,
            yes: '맞았어요. 거리가 짧아져요', yp: '함께 움직이는 사람에게는 뮤온의 시계가 평소대로 가요. 대신 다가오는 대기가 얇아요. 시간 팽창과 길이 수축은 같은 일을 다른 자리에서 말한 거예요.',
            why: ['함께 움직이면 뮤온의 시계는 평소대로 가요.', '무엇도 빛보다 빠를 수 없어요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.sky) sky(g, w, h, m);
      else if (ui.rocket) rocket(g, w, h, m, {show: ui.show});
      else pass(g, w, h, m, {len: ui.len, q: ui.q, high: ui.high, me: ui.me, post: ui.post, from: ui.post ? .22 : ui.me ? .2 : .36});
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('P36-02', {parts: [travel, by]});
})();
