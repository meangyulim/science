/* A1-12 케플러 법칙: 혜성 하나의 길(타원 · 같은 넓이), 궤도의 크기와 주기. 계산은 A1-12-model.js
   태양은 타원의 한 초점에 있고, 가까울 때 빠르다. 주기는 긴반지름만으로 정해진다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A1_12;
  const {min, max, abs, round, floor, PI, cos, sin, tan, atan, sqrt, hypot, atan2} = Math, TAU = 2 * PI;
  const NEAR = C.orange, NEART = C.orangeT, FARC = '#4a5fa8', AREA = C.plum, VEL = C.blue, TIME = C.green, GREY = '#76838f', PULL = C.red;
  const one = k => abs(k - 1) < .005, be = t => t + (/반$|0$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, a, b, c, w = 2, dash) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };

  /* ── 같이 쓰는 그림: 옅은 하늘과 별, 태양, 행성, 혜성 ── */
  const STAR = Array.from({length: 90}, (_, i) => [(i * .6180339 + .13) % 1, (i * .7548776 + .37) % 1, i % 7 ? 1.1 : 2]);
  const space = (g, w, h, m) => {
    const s = g.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, '#eef0fc'); s.addColorStop(.55, '#e3e6f9'); s.addColorStop(1, '#ece4f6');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (const [a, b, r] of STAR) { const x = a * w; if (x < m.A.x0 - 30) continue; pen.dot(g, x, b * h, m.small ? r * .8 : r, r > 1.5 ? 'rgba(255,255,255,1)' : 'rgba(126,134,190,.42)'); }
  };
  const sun = (g, x, y, r, t = 0) => {
    const s = g.createRadialGradient(x, y, r * .6, x, y, r * 3.4);
    s.addColorStop(0, 'rgba(255,196,60,.7)'); s.addColorStop(.35, 'rgba(255,214,120,.32)'); s.addColorStop(1, 'rgba(255,228,160,0)');
    pen.dot(g, x, y, r * 3.4, s);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .12, q = r * (i % 2 ? 1.52 : 1.7); pen.line(g, [[x + cos(a) * r * 1.22, y + sin(a) * r * 1.22], [x + cos(a) * q, y + sin(a) * q]], 'rgba(240,160,30,.75)', max(1.6, r * .11)); }
    pen.ball(g, x, y, r, '#f6b02c');
  };
  const globe = (g, x, y, r) => {
    pen.ball(g, x, y, r, '#4b8fd0');
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    for (const [a, b, c, d] of [[-.35, -.35, .5, .3], [.3, .3, .36, .42], [.5, -.45, .3, .2]]) oval(g, x + a * r, y + b * r, c * r, d * r, '#74b56b', .4);
    oval(g, x, y - r * .95, r * .6, r * .2, 'rgba(255,255,255,.8)');
    g.restore();
  };
  const planet = (g, x, y, r, c = '#d98a4e') => {
    pen.ball(g, x, y, r, c);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    for (const [a, b] of [[-.42, .16], [.05, .13], [.45, .2]]) pen.box(g, x - r, y + a * r, r * 2, b * r, 0, 'rgba(120,60,20,.2)');
    g.restore();
  };
  /* 혜성: 꼬리는 언제나 태양의 반대쪽, 가까울수록 길다 */
  const comet = (g, x, y, sx, sy, R, near) => {
    const a = atan2(y - sy, x - sx), L = R * clamp(9 / near, 3, 9), s = g.createLinearGradient(x, y, x + cos(a) * L, y + sin(a) * L), n = [-sin(a), cos(a)];
    s.addColorStop(0, 'rgba(72,122,220,.75)'); s.addColorStop(1, 'rgba(120,160,235,0)');
    g.beginPath(); g.moveTo(x + n[0] * R * .8, y + n[1] * R * .8); g.quadraticCurveTo(x + cos(a) * L * .5 + n[0] * R * 1.1, y + sin(a) * L * .5 + n[1] * R * 1.1, x + cos(a) * L + n[0] * R * 1.3, y + sin(a) * L + n[1] * R * 1.3);
    g.lineTo(x + cos(a) * L - n[0] * R * 1.3, y + sin(a) * L - n[1] * R * 1.3); g.quadraticCurveTo(x + cos(a) * L * .5 - n[0] * R * 1.1, y + sin(a) * L * .5 - n[1] * R * 1.1, x - n[0] * R * .8, y - n[1] * R * .8); g.closePath(); g.fillStyle = s; g.fill();
    pen.dot(g, x, y, R * 1.5, 'rgba(150,185,245,.4)');
    pen.ball(g, x, y, R, '#7f8ea6');
    pen.dot(g, x + R * .25, y + R * .2, R * .22, 'rgba(50,60,80,.35)'); pen.dot(g, x - R * .3, y + R * .35, R * .16, 'rgba(50,60,80,.35)');
  };
  /* 태양에서 본 각 → 시각(년). 가까운 곳이 0 */
  const timeOf = (f, r1, r2) => { const e = M.ecc(r1, r2), E = 2 * atan(sqrt((1 - e) / (1 + e)) * tan(f / 2)), T = M.period(M.semiMajor(r1, r2)); return ((E - e * sin(E)) / TAU * T % T + T) % T; };

  /* ══ 1. 혜성의 길 ══ */
  const A1 = s => M.semiMajor(s.r1, s.r2), P1 = s => M.period(A1(s)), S1 = s => M.arealRate(s.r1, s.r2), va = s => M.speedAt(s.r1, A1(s)), vb = s => M.speedAt(s.r2, A1(s));
  const geo = m => {
    const {w, h, A, small, s, ui} = m, W = w - A.x0, H = h - A.y0, fr = ui.k, a = fr ? 3 : A1(s), b = fr ? 2.83 : M.semiMinor(s.r1, s.r2);
    const k = min(W * (small ? .82 : .74) / (2 * a), (H - (small ? 34 : 84)) / (2 * b)), cx = A.x0 + W * (small ? .5 : .47), cy = A.y0 + H * .5;
    /* 태양의 자리: 타원의 가운데에서 오른쪽으로 c 만큼 */
    const c = (s.r2 - s.r1) / 2, sx = cx + c * k;
    return {k, cx, cy, sx, a: A1(s), b: M.semiMinor(s.r1, s.r2), c, X: x => sx + x * k, Y: y => cy - y * k, sr: small ? 9 : 17, R: small ? 7 : 13, av: k * (small ? .15 : .155), aw: small ? 4 : 6};
  };
  const pos = (s, t) => M.posAt(t, s.r1, s.r2);
  const way = (s, t) => { const q = pos(s, t), d = 1e-4 * P1(s), p = pos(s, t + d), L = hypot(p.x - q.x, p.y - q.y) || 1; return [(p.x - q.x) / L, (p.y - q.y) / L]; };
  const wedge = (G, s, t, dt, n = 26) => { const L = [[G.sx, G.cy]]; for (let i = 0; i <= n; i++) { const q = pos(s, t + dt * i / n); L.push([G.X(q.x), G.Y(q.y)]); } return L; };
  const comets = {
    k: '혜성의 길', nick: '혜성의 길',
    s: {r1: 1, r2: 3}, b: {r1: 1, r2: 3}, act: 'r2', cols: '1.1fr 1.15fr 1fr', fork: 'S',
    n: {
      r1: {i: 1, at: [0, 0], n: '태양에 가장 가까울 때', u: 'AU', min: .4, max: 2, step: .1, d: 1, c: NEAR, t: NEART},
      r2: {i: 1, at: [0, 1], n: '태양에서 가장 멀 때', u: 'AU', min: 2, max: 4, step: .1, d: 1, x0: 1.5, c: FARC},
      S: {at: [1, .5], n: '1년 동안 쓸고 가는 넓이', u: 'AU²', d: 2, c: AREA, f: S1, e: () => '이 궤도 어디에서나 같아요'},
      v1: {at: [2, 0], n: '가장 가까울 때 속력', u: 'km/s', d: 1, c: VEL, f: s => va(s) * M.KMS, e: s => `2 × ${tint(AREA, num(S1(s), 2))} ÷ ${tint(NEART, num(s.r1, 1))} = ${num(va(s), 1)} AU/년`},
      v2: {at: [2, 1], n: '가장 멀 때 속력', u: 'km/s', d: 1, c: VEL, f: s => vb(s) * M.KMS, e: s => `2 × ${tint(AREA, num(S1(s), 2))} ÷ ${tint(FARC, num(s.r2, 1))} = ${num(vb(s), 1)} AU/년`},
    },
    l: [['r1', 'S'], ['r2', 'S'], ['S', 'v1', '가까울수록 빨라야 해요'], ['S', 'v2']],
    claim(m) {
      const {s} = m, k = s.r2 / s.r1;
      return one(k) ? '거리가 늘 같으면 원이고,<br>속력도 늘 같아요' : `먼 쪽이 ${trim(k, 1)}배 머니까<br>가까운 쪽이 ${trim(k, 1)}배 빨라요`;
    },
    enter(m) { const o = m.mem; m.mem = {t: o.t ?? P1(m.s) * .5, seen: Array(48).fill(0), E: 2.2, n: 0}; if (m.ui.from != null) m.mem.t = P1(m.s) * m.ui.from; },
    tick(m, e) {
      const {mem, ui, s} = m;
      if (m.hold || ui.hush || ui.wait || ui.draw) return;
      mem.t += e * .36; mem.n += e * .36;
    },
    steps: [
      {
        k: '예상', h: '혜성은 언제<br>가장 빠를까요?', p: '혜성은 길쭉한 길을 따라 태양 둘레를 돌아요. 꼬리는 언제나 태양의 반대쪽으로 뻗어요. 먼저 골라 보세요.',
        s: {r1: 1, r2: 3}, show: [], ui: {hush: 1, from: .43}, ask: ['태양에 가까울 때', '태양에서 멀 때', '언제나 똑같다'], ok: 0,
        a: {
          h: '태양에 가까울수록<br>빨라져요', show: ['v1', 'v2'], ui: {v: 1, dots: 1}, enter: m => { m.mem.t = P1(m.s) * .5; },
          p: ['맞아요. 같은 시간마다 찍은 점이 태양 가까이에서는 듬성듬성하고, 멀리서는 촘촘해요.', '거꾸로예요. 같은 시간마다 찍은 점을 보세요. 태양에서 먼 곳에서는 촘촘해요. 조금씩밖에 못 간 거예요.', '원을 돈다면 그럴 거예요. 이 길에서는 같은 시간마다 찍은 점이 태양 가까이에서 듬성듬성해요.'],
        },
        go: '길의 모양부터',
      },
      {
        k: '타원', h: '연필을 끌어 한 바퀴 돌려<br>궤도를 그려 보세요', p: '압정 두 개에 실을 걸고 연필로 팽팽하게 당겨요. 실의 길이는 변하지 않아요.',
        s: {r1: 1, r2: 3}, show: [], ui: {draw: 1}, need: m => m.mem.seen.filter(Boolean).length >= 45,
        a: {
          h: '태양은 가운데가 아니라<br>압정 하나의 자리에 있어요', show: [], ui: {draw: 1, sun: 1},
          p: '두 압정까지의 거리를 더하면 어디서나 4 AU예요. 이런 모양이 <b>타원</b>이고 압정 자리가 초점이에요. 다른 초점에는 아무것도 없어요. 두 압정을 한곳에 모으면 원이 돼요.',
        },
      },
      {
        k: '같은 넓이', h: '같은 시간에 쓸고 가는<br>넓이는 언제나 같아요', p: '한 바퀴를 똑같은 시간 8개로 나누었어요. 태양 가까이에서는 부채꼴이 짧아요. 넓이가 같으려면 그만큼 많이 가야 해서 빨라져요.',
        s: {r1: 1, r2: 3}, show: ['S'], lit: ['S'], ui: {area: 1, from: 0},
      },
      {
        k: '까닭', h: '다가갈 때는 태양이<br>앞쪽으로 끌어당겨요', p: '태양은 늘 자기 쪽으로 당겨요. 다가가는 동안에는 이 힘에 앞으로 가는 몫이 있어서 빨라지고, 멀어지는 동안에는 뒤로 당겨서 느려져요. 혜성을 끌어 옮겨 보세요.',
        s: {r1: 1, r2: 3}, show: ['S', 'v1', 'v2'], lit: ['v1', 'v2'], ui: {pull: 1, v: 1, c: 1, from: .74},
      },
      {
        k: '합치기', h: m => `${trim(m.s.r2 / m.s.r1)}배 가까운 곳에서는<br>${trim(m.s.r2 / m.s.r1)}배 빨라요`, p: '두 끝에서 짧은 시간 동안 쓸고 간 삼각형의 넓이가 같아요. 그래서 거리와 속력을 곱한 값이 같아요. <b>r₁v₁ = r₂v₂</b>, 1 AU × 36.5 km/s = 3 AU × 12.2 km/s예요.',
        s: {r1: 1, r2: 3}, ui: {ends: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => comets.claim(m), p: '두 거리를 바꾸거나 혜성을 끌어 보세요. 넓이가 같은 것은 한 궤도 안에서만이에요. 궤도가 바뀌면 1년에 쓸고 가는 넓이도 달라져요.',
        s: {r1: 1, r2: 4}, ui: {k: 1, v: 1, area: 2, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '내내 같은 속력으로 도는<br>궤도를 만들어 보세요', p: '가장 가까울 때의 거리는 2 AU예요. 가장 멀 때의 거리를 맞추고 돌려 보세요.',
            s: {r1: 2, r2: 3.6}, b: {r1: 2, r2: 3.6}, show: [], fix: ['r1'], ui: {k: 1, wait: 1, from: 0}, btn: '돌려 보기', throw: () => 3.4, after: {v: 1},
            ok: m => abs(m.s.r2 - 2) < .06, yes: '맞았어요. 원이에요', yp: '거리가 늘 2 AU로 같으면 두 초점이 겹쳐 원이 돼요. 같은 시간에 쓸고 가는 부채꼴의 모양까지 같으니 속력도 그대로예요.',
            no: m => `가까울 때가 멀 때보다 ${trim(m.s.r2 / m.s.r1, 2)}배 빨라요. 거리가 변하지 않으려면 어떻게 해야 할까요?`,
          },
          {
            h: '가장 가까울 때의 속력은<br>가장 멀 때의 몇 배일까요?', p: '어떤 위성이 가장 가까울 때 r, 가장 멀 때 5r인 타원을 돌아요.',
            s: {r1: .8, r2: 4}, b: {r1: .8, r2: 4}, show: [], fix: 1, ui: {hush: 1, from: .5, two: 1}, after: {ends: 1, hush: 0},
            ask: ['같다', '√5배', '5배', '25배'], ok: 2, yes: '맞았어요. 5배예요', yp: '같은 시간에 쓸고 가는 넓이가 같으니 r × v₁ = 5r × v₂예요. 가까운 곳에서 먼 곳까지 가는 데는 한 바퀴의 꼭 절반이 걸려요.',
            why: ['거리가 다르면 같은 넓이를 쓸기 위해 가야 하는 길이가 달라요.', '넓이가 같다는 규칙에는 제곱근이 나오지 않아요. 가늘고 긴 삼각형의 넓이로 견주어 보세요.', '', '거리의 제곱으로 견준 값이에요. 삼각형의 넓이는 거리와 간 길이를 한 번씩만 곱해요.'],
          },
          {
            h: '혜성의 가속도는<br>두 끝에서 어떻게 다를까요?', p: '가장 가까울 때는 1 AU, 가장 멀 때는 3 AU예요. 태양이 당기는 힘은 거리의 제곱에 반비례해요.',
            s: {r1: 1, r2: 3}, b: {r1: 1, r2: 3}, show: [], fix: 1, ui: {hush: 1, from: .5, two: 1}, after: {gap: 1},
            ask: ['똑같다', '가까울 때 3배', '가까울 때 9배', '멀 때 3배'], ok: 2, yes: '맞았어요. 9배예요', yp: '거리가 3분의 1이면 당기는 힘은 9배예요. 그래서 가까운 곳에서 길이 훨씬 급하게 꺾여요.',
            why: ['같은 것은 쓸고 가는 넓이예요. 당기는 힘은 거리에 따라 달라요.', '속력의 비예요. 힘은 거리의 제곱에 반비례해요.', '', '멀수록 당기는 힘은 약해져요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, mem} = m, G = geo(m), L = [];
      if (ui.draw) { L.push({id: 'pen', x: G.cx + G.a * G.k * cos(mem.E), y: G.cy - G.b * G.k * sin(mem.E), r: 48}); return L; }
      if (ui.c) { const q = pos(s, mem.t); L.push({id: 'c', x: G.X(q.x), y: G.Y(q.y), r: 34}); }
      return L;
    },
    pull(m, id, x, y) {
      const G = geo(m), {mem, s} = m;
      if (id === 'pen') {
        const n = atan2((G.cy - y) / G.b, (x - G.cx) / G.a), a = mem.E, d = atan2(sin(n - a), cos(n - a)), k = max(1, floor(abs(d) / .05));
        for (let i = 0; i <= k; i++) mem.seen[floor(((a + d * i / k) % TAU + TAU) % TAU / TAU * 48) % 48] = 1;
        mem.E = n;
      }
      if (id === 'c') { const T = P1(s), n = timeOf(atan2(G.cy - y, x - G.sx), s.r1, s.r2), o = (mem.t % T + T) % T; let d = n - o; if (d > T / 2) d -= T; if (d < -T / 2) d += T; mem.t += d; }
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem} = m, G = geo(m), {k, cx, cy, sx, X, Y, a, b, c, sr, R, av, aw} = G, fs = m.fs, T = P1(s);
      if (ui.draw) return board(g, w, h, m, G);
      space(g, w, h, m);
      const orbit = (col, wd, dash) => ring(g, cx, cy, a * k, b * k, col, wd, dash);
      const q = pos(s, mem.t), x = X(q.x), y = Y(q.y), d = way(s, mem.t), v = M.speedAt(q.r, a), dt = T / 8;
      if (ui.area === 1) {
        /* 시간 8칸. 지나간 칸을 차례로 칠한다 */
        const n = still ? 8 : mem.n / dt, all = n >= 8;
        for (let i = 0; i < 8; i++) {
          const f = all ? 1 : clamp(n - i, 0, 1);
          if (f <= 0) continue;
          pen.area(g, wedge(G, s, i * dt, dt * f), i % 2 ? 'rgba(160,58,148,.3)' : 'rgba(160,58,148,.17)');
          const e = wedge(G, s, i * dt, dt * f).slice(1);
          pen.line(g, e, i % 2 ? VEL : '#6f9be0', small ? 4 : 6);
        }
        orbit('rgba(80,90,150,.35)', 1.6);
        for (const i of [7, 0, 3, 4]) if (all || n > i + 1) { const u = pos(s, (i + .5) * dt), z = i === 0 || i === 7 ? .6 : .62; if (i === 0 || i === 3) pen.chip(g, `${num(S1(s) * dt, 2)} AU²`, X(u.x * z), Y(u.y * z), fs, {c: AREA, W: w}); }
      } else orbit('rgba(74,95,168,.55)', small ? 2.4 : 3.4);
      if (ui.area === 2) {
        const t0 = mem.t - dt / 2, W1 = wedge(G, s, t0, dt / 2 * 2);
        pen.area(g, W1, 'rgba(160,58,148,.24)');
        pen.line(g, W1.slice(1), '#6f9be0', small ? 4 : 6);
      }
      if (ui.dots) for (let i = 0; i < 24; i++) { const u = pos(s, i * T / 24); pen.dot(g, X(u.x), Y(u.y), small ? 2.6 : 4.4, VEL); }
      const ends = [[s.r1, 0, 1], [-s.r2, 0, -1]];
      if (ui.ends) {
        const t = T * .045;
        for (const u of [0, .5]) pen.area(g, wedge(G, s, u * T - t, 2 * t), 'rgba(160,58,148,.42)');
      }
      sun(g, sx, cy, sr, m.t);
      if (ui.k || ui.ends || ui.two) {
        const yy = small ? 15 : 24;
        pen.line(g, [[sx, cy], [X(s.r1), cy]], NEAR, 2, [5, 4]);
        pen.line(g, [[sx, cy], [X(-s.r2), cy]], FARC, 2, [5, 4]);
        if (!ui.hush || ui.two) {
          const tm = ui.two && s.r2 > 3.5;
          pen.chip(g, tm ? 'r' : `${trim(s.r1)} AU`, (sx + X(s.r1)) / 2 + (small ? 6 : 10), cy + yy + sr * .6, fs, {c: NEART, W: w});
          pen.chip(g, tm ? '5r' : `${trim(s.r2)} AU`, (sx + X(-s.r2)) / 2, cy + yy, fs, {c: FARC, W: w});
        }
      }
      if (ui.ends) {
        for (const [ex, , sg] of ends) { const V = sg > 0 ? va(s) : vb(s), L = V * av; pen.arrow(g, X(ex), cy, X(ex), cy - sg * L, VEL, aw); }
        const pr = ui.two;
        pen.chip(g, pr ? '5배' : `${num(va(s) * M.KMS, 1)} km/s`, X(s.r1) + (small ? 8 : 14), cy - va(s) * av - (small ? 2 : 6), fs, {al: small ? 'center' : 'left', c: VEL, W: w});
        pen.chip(g, pr ? '1' : `${num(vb(s) * M.KMS, 1)} km/s`, X(-s.r2) - (small ? 0 : 12), cy + vb(s) * av + (small ? 14 : 16), fs, {al: small ? 'center' : 'right', c: VEL, W: w});
        if (!pr) pen.chip(g, '넓이가 같아요', cx, cy - b * k * .42, fs, {c: AREA, W: w});
        comet(g, X(s.r1), cy, sx, cy, R, s.r1); comet(g, X(-s.r2), cy, sx, cy, R, s.r2);
        return;
      }
      if (ui.gap) {
        /* 두 끝에서 당기는 힘 9 : 1 */
        const F = s.r1 * k * .9;
        for (const [ex, f, t] of [[s.r1, F, '9배'], [-s.r2, F * (s.r1 / s.r2) ** 2, '1']]) { const sg = ex > 0 ? -1 : 1; comet(g, X(ex), cy, sx, cy, R, abs(ex)); pen.arrow(g, X(ex), cy, X(ex) + sg * f, cy, PULL, aw); pen.chip(g, t, X(ex) + (ex > 0 ? (small ? 10 : 18) : 0), cy - (small ? 20 : 34), fs + 1, {c: PULL, W: w}); }
        return;
      }
      if (ui.pull) {
        const F = k * .95 / q.r ** 2 * .98, ux = -q.x / q.r, uy = -q.y / q.r, f = ux * d[0] + uy * d[1], ok = abs(f) > .06;
        pen.line(g, [[x, y], [sx, cy]], 'rgba(194,58,43,.4)', 1.8, [4, 5]);
        comet(g, x, y, sx, cy, R, q.r);
        pen.arrow(g, x, y, x + d[0] * v * av, y - d[1] * v * av, VEL, aw);
        if (ok) { const L = F * f; pen.line(g, [[x + ux * F, y - uy * F], [x + d[0] * L, y - d[1] * L]], 'rgba(194,58,43,.6)', 1.8, [4, 4]); pen.arrow(g, x, y, x + d[0] * L, y - d[1] * L, f > 0 ? TIME : '#8f1f13', aw * .8); }
        pen.arrow(g, x, y, x + ux * F, y - uy * F, PULL, aw);
        const lx = clamp(x - ux * (small ? 30 : 56), m.A.x0 + 60, w - 60), ly = clamp(y + uy * (small ? 24 : 40), m.A.y0 + 14, h - 16);
        pen.chip(g, !ok ? '옆으로만 당겨요' : f > 0 ? '앞으로 당겨 빨라져요' : '뒤로 당겨 느려져요', lx, ly, fs, {c: !ok ? C.soft : f > 0 ? TIME : PULL, W: w});
        return;
      }
      comet(g, x, y, sx, cy, R, q.r);
      if (ui.v) {
        const e = [x + d[0] * v * av, y - d[1] * v * av];
        pen.arrow(g, x, y, ...e, VEL, aw);
        pen.chip(g, `${num(v * M.KMS, 1)} km/s`, clamp(e[0] + d[0] * (small ? 26 : 42), m.A.x0 + 50, w - 50), clamp(e[1] - d[1] * (small ? 14 : 24), m.A.y0 + 14, h - 16), fs, {c: VEL, W: w});
      }
      if (ui.c && !small && !m.used) pen.chip(g, '혜성을 끌어 보세요', cx, cy + b * k * .5, 14, {c: C.soft, w: 500, W: w});
    },
  };
  /* 코르크판 위의 종이, 압정 두 개, 고리 실, 연필 */
  const board = (g, w, h, m, G) => {
    const {ui, small, mem, s, A} = m, {cx, cy, k, a, b, c, sr} = G, fs = m.fs, F = [cx + c * k, cy], F2 = [cx - c * k, cy], P = [cx + a * k * cos(mem.E), cy - b * k * sin(mem.E)];
    g.fillStyle = '#f3e4cb'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = (i * .6180339 % 1) * w, y = (i * .7548776 % 1) * h; oval(g, x, y, small ? 1.6 : 2.6, small ? 1 : 1.5, i % 3 ? 'rgba(176,132,78,.22)' : 'rgba(255,250,240,.6)', i); }
    const px = small ? 16 : 40, py = small ? 11 : 30;
    g.save(); g.shadowColor = 'rgba(90,60,20,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 4;
    pen.box(g, cx - a * k - px, cy - b * k - py, 2 * (a * k + px), 2 * (b * k + py), 6, '#fffdf8');
    g.restore();
    const on = i => mem.seen[(i + 48) % 48];
    for (let i = 0; i < 48; i++) if (on(i) || ui.sun) { const L = []; for (let j = -1; j <= 7; j++) { const E = (i + j / 6) / 48 * TAU; L.push([cx + a * k * cos(E), cy - b * k * sin(E)]); } pen.line(g, L, '#4a5fa8', small ? 2.6 : 4); }
    if (!ui.sun) ring(g, cx, cy, a * k, b * k, 'rgba(74,95,168,.14)', small ? 2 : 3, [3, 7]);
    /* 실: 두 압정과 연필을 도는 고리 */
    pen.line(g, [F, P, F2], '#c2453a', small ? 2 : 3);
    pen.line(g, [F, F2], 'rgba(194,69,58,.55)', small ? 1.6 : 2.4);
    const d1 = hypot(P[0] - F[0], P[1] - F[1]) / k, d2 = hypot(P[0] - F2[0], P[1] - F2[1]) / k, up = P[1] > cy ? -1 : 1, md = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const m1 = md(P, F), m2 = md(P, F2);
    pen.chip(g, `${num(d1, 1)} AU`, m1[0] + (small ? 14 : 26), m1[1], fs, {c: '#a8392f', W: w}); pen.chip(g, `${num(4 - round(d1 * 10) / 10, 1)} AU`, m2[0] - (small ? 14 : 26), m2[1], fs, {c: '#a8392f', W: w});
    pen.chip(g, `더하면 ${num(d1 + d2, 1)} AU`, cx, cy + up * b * k * .55, fs, {c: C.ink, W: w});
    const pin = (q, col) => { oval(g, q[0] + 3, q[1] + 4, small ? 6 : 10, small ? 3 : 5, 'rgba(60,40,20,.25)'); pen.ball(g, q[0], q[1], small ? 6 : 10, col); };
    if (ui.sun) { sun(g, ...F, sr, m.t); pen.chip(g, '태양', F[0], F[1] - up * -1 * (sr + (small ? 16 : 26)) * -1, fs, {c: NEART, W: w}); } else pin(F, '#d6574a');
    pin(F2, ui.sun ? '#a9b3bc' : '#d6574a');
    if (ui.sun && !small) pen.chip(g, '빈 초점', F2[0], F2[1] - up * (sr + 16), fs, {c: C.soft, W: w});
    /* 연필 */
    const z = small ? .55 : 1, hot = m.hot === 'pen' || m.hold === 'pen';
    g.save(); g.translate(...P); g.rotate(-.62); g.scale(z, z);
    pen.area(g, [[0, 0], [-7, -22], [7, -22]], '#f0d3a8'); pen.area(g, [[0, 0], [-2.4, -7], [2.4, -7]], '#33404b');
    pen.box(g, -7, -92, 5, 71, 0, '#e3a02f'); pen.box(g, -2, -92, 5, 71, 0, '#f0c145'); pen.box(g, 3, -92, 4, 71, 0, '#d39222');
    pen.box(g, -7, -102, 14, 11, 0, '#aab6c0'); pen.box(g, -7, -114, 14, 13, 4, '#e58a80');
    g.restore();
    if (!ui.sun && mem.seen.filter(Boolean).length < 6) pen.knob(g, P[0], P[1], '#4a5fa8', PI / 2 - mem.E, hot, small ? 11 : 13);
  };

  /* ══ 2. 궤도의 크기와 주기 ══ 지구(1 AU, 1년)와 함께 돌린다 */
  const T2 = s => M.period(s.a), ell = s => { const b = s.a * sqrt(1 - s.e * s.e), h = ((s.a - b) / (s.a + b)) ** 2; return PI * (s.a + b) * (1 + 3 * h / (10 + sqrt(4 - 3 * h))); }, v2 = s => ell(s) / T2(s);
  const YEAR = 1.05;
  const geo2 = m => {
    const {w, h, A, small, s, ui} = m, W = w - A.x0, H = h - A.y0, low = ui.laps ? (small ? 30 : 62) : (small ? 10 : 24), a = ui.k ? 4 : max(s.a, 1), k = min(W * (small ? .86 : .8) / (2 * a), (H - low - (small ? 10 : 24)) / (2 * (ui.k ? 4 : max(1, ui.pair ? s.a : s.a * sqrt(1 - s.e * s.e)))));
    const cx = A.x0 + W * (small ? .5 : .5) - (ui.pair ? s.a * s.e * k * .5 : 0), cy = A.y0 + (H - low) / 2 + (small ? 2 : 8);
    return {k, cx, cy, sx: cx + s.a * s.e * k, W, H, sr: ui.sat ? (small ? 12 : 22) : clamp(k * .28, small ? 5 : 9, small ? 9 : 17), R: small ? 6.5 : 12, aw: small ? 3.5 : 5};
  };
  const spot2 = (G, a, e, t) => { const q = M.posAt(t, a * (1 - e), a * (1 + e)); return [G.sx + q.x * G.k, G.cy - q.y * G.k, q]; };
  const sizes = {
    k: '궤도의 크기', nick: '궤도의 크기와 주기',
    s: {a: 4, e: 0}, b: {a: 1, e: 0}, act: 'a', cols: '1.1fr 1fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '긴반지름', u: 'AU', min: .5, max: 4, step: .1, d: 1, x0: 0, c: FARC},
      e: {i: 1, at: [0, 1], n: '납작한 정도', min: 0, max: .8, step: .1, d: 1, c: '#5a6874', fmt: v => (v < .05 ? '원' : trim(v, 2)), tag: () => ''},
      L: {at: [1, 0], n: '한 바퀴의 길이', u: 'AU', d: 1, c: NEAR, t: NEART, f: ell, e: s => (s.e < .05 ? `2π × ${tint(FARC, num(s.a, 1) + ' AU')}` : '납작할수록 짧아져요')},
      v: {at: [1, 1], n: '평균 속력', u: 'km/s', d: 1, c: VEL, f: s => v2(s) * M.KMS, e: s => (s.a > 1.05 ? '태양에서 멀수록 느려요' : s.a < .95 ? '태양에 가까울수록 빨라요' : '지구와 같은 거리예요')},
      T: {at: [2, .5], n: '한 바퀴 도는 시간', u: '년', d: 2, c: TIME, f: T2, e: s => `T² = a³: √(${tint(FARC, num(s.a, 1))}³) = √${num(s.a ** 3, 1)}`},
    },
    l: [['a', 'L', '길이 길어지고'], ['a', 'v'], ['e', 'L'], ['e', 'v'], ['L', 'T'], ['v', 'T', '느려지기까지 해요']],
    claim(m) {
      const {s, b} = m, k = s.a / b.a;
      if (one(k)) return s.e < .05 ? '크기나 납작한 정도를<br>바꿔 보세요' : '납작해져도 긴반지름이 같으면<br>한 바퀴 도는 시간은 같아요';
      return `긴반지름이 ${times(k)}면<br>한 바퀴 도는 시간은 ${be(times(M.periodRatio(k)))}`;
    },
    enter(m) { m.mem = {t: 0, rest: 0}; },
    tick(m, e) {
      const {mem, ui, s} = m;
      if (ui.hush || ui.plot) { if (ui.plot) mem.t += e; return; }
      if (mem.rest) { mem.rest += e; if (mem.rest > 1.6) { mem.rest = 0; mem.t = 0; } return; }
      const T = T2(s);
      mem.t += e / YEAR * (ui.pair ? .5 : 1);
      if (mem.t >= T && (ui.laps || ui.pair)) { mem.t = T; mem.rest = .01; }
    },
    steps: [
      {
        k: '예상', h: '궤도의 크기가 4배면<br>도는 시간은 몇 배일까요?', p: '지구는 태양에서 1 AU 떨어져 1년에 한 바퀴 돌아요. 주황 행성은 4 AU 떨어져 있어요.',
        s: {a: 4, e: 0}, show: [], ui: {hush: 1}, ask: ['2배', '4배', '8배', '64배'], ok: 2,
        a: {
          h: '지구가 8바퀴 도는 동안<br>겨우 한 바퀴 돌아요', show: ['T'], ui: {laps: 1},
          p: ['시간이 덜 걸린다고 보았네요. 길만 해도 4배로 길어요. 아래에 지구가 돈 바퀴 수를 세어 보세요.', '길이가 4배니까 4배일 것 같지요. 그런데 먼 행성은 느리기까지 해서 8배가 걸려요.', '맞아요. 길이 4배로 길고, 느리기까지 해서 8배가 걸려요.', '64배는 시간이 아니라 시간을 제곱한 값이에요. 8 × 8 = 64이니 시간은 8배예요.'],
        },
        go: '왜 8배일까요?',
      },
      {
        k: '길과 속력', h: '길은 4배 긴데<br>빠르기는 절반이에요', p: '화살표의 길이를 견주어 보세요. 4배 먼 길을 절반의 빠르기로 가니 4 × 2 = 8배가 걸려요.',
        s: {a: 4, e: 0}, lit: ['a', 'L', 'v', 'T'], ui: {v: 1, path: 1},
      },
      {
        k: '규칙', h: '태양 둘레의 행성은<br>모두 한 줄에 놓여요', p: '눈금 한 칸마다 10배예요. 가로로 2칸 갈 때 세로로 3칸 올라가요. 그래서 <b>T² = ka³</b>이에요. k는 가운데 천체가 정하니, 지구를 도는 위성은 위성끼리 견주어야 해요.',
        s: {a: 4, e: 0}, lit: ['a', 'T'], ui: {plot: 1},
      },
      {
        k: '납작해도', h: '긴반지름이 같으면<br>납작해도 같은 시간에 돌아요', p: '긴반지름은 타원에서 가장 긴 지름의 절반이에요. 납작한 궤도는 길이 짧지만 그만큼 평균 속력도 느려서 동시에 들어와요.',
        s: {a: 2, e: .5}, b: {a: 2, e: 0}, act: 'e', ui: {pair: 1}, lit: ['e', 'L', 'v', 'T'],
      },
      {
        k: '합치기', h: '가까울 때 1 AU, 멀 때 3 AU면<br>2.8년에 한 바퀴 돌아요', p: '긴반지름은 (1 + 3) ÷ 2 = 2 AU예요. T² = 2³ = 8이니 T = 2√2, 약 2.8년이에요. 가까울 때나 멀 때의 거리를 그대로 넣으면 틀려요. 긴반지름을 넣어요.',
        s: {a: 2, e: .5}, act: 'a', ui: {laps: 1, axis: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => sizes.claim(m), p: '파란 행성은 지구예요. 케플러 법칙은 어떻게 도는지를 알려 줘요. 왜 그런지는 다음 실험의 만유인력에서 봐요. <b>T² = ka³</b>',
        s: {a: 2.5, e: 0}, ui: {k: 1, laps: 1, v: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 혜성은 태양에서<br>얼마나 멀리까지 갈까요?', p: '8년에 한 바퀴 돌고, 가장 가까울 때는 태양에서 1 AU예요. (4³ = 64 = 8²)',
            s: {a: 4, e: .75}, b: {a: 4, e: .75}, show: ['T'], keep: 1, fix: 1, ui: {hush: 1, mask: 1, tail: 1}, after: {mask: 0, axis: 1, hush: 0},
            ask: ['4 AU', '7 AU', '8 AU', '15 AU'], ok: 1, yes: '맞았어요. 7 AU예요', yp: 'T² = a³에서 긴반지름은 4 AU예요. 가까운 거리와 먼 거리를 더하면 8 AU이니 먼 쪽은 8 − 1 = 7 AU예요.',
            why: ['긴반지름이에요. 가장 먼 거리가 아니라 두 거리의 평균이에요.', '', '두 거리를 더한 값이에요. 가까운 쪽 1 AU를 빼야 해요.', '긴반지름을 8 AU로 본 값이에요. T² = a³에 넣어 다시 확인해 보세요.'],
          },
          {
            h: '두 위성 가운데<br>누가 먼저 한 바퀴 돌까요?', p: '같은 행성을 도는 위성이에요. A는 반지름 3r인 원을, B는 가까울 때 r, 멀 때 5r인 타원을 돌아요.',
            s: {a: 3, e: 2 / 3}, b: {a: 3, e: 0}, show: [], fix: 1, ui: {pair: 1, sat: 1, hush: 1}, after: {hush: 0},
            ask: ['A가 먼저', 'B가 먼저', '동시에 돈다'], ok: 2, yes: '맞았어요. 동시에 돌아요', yp: 'B의 긴반지름도 (r + 5r) ÷ 2 = 3r이에요. B가 가장 가까울 때는 A보다 3배 가까워서 가속도가 A의 9배예요.',
            why: ['B가 멀리 다녀와서 오래 걸릴 것 같지요. B의 긴반지름을 구해 보세요.', 'B가 가까이에서 빠르기는 해요. 대신 먼 곳에서 느려요. 긴반지름을 견주어 보세요.', ''],
          },
          {
            h: '옳은 것만<br>모두 고른 것은 무엇일까요?', p: 'ㄱ. 가장 먼 곳에서 가장 가까운 곳으로 가는 동안 속력이 커져요.<br>ㄴ. 가장 가까운 곳과 가장 먼 곳에서 가속도의 크기는 같아요.<br>ㄷ. 긴반지름이 같으면 납작한 정도가 달라도 주기는 같아요.',
            s: {a: 2, e: .5}, b: {a: 2, e: .5}, show: [], fix: 1, ui: {hush: 1}, after: {hush: 0, v: 1, only: 1},
            ask: ['ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 1, yes: '맞았어요. ㄱ과 ㄷ이에요', yp: '당기는 힘은 거리의 제곱에 반비례해요. 1 AU와 3 AU라면 가까운 곳의 가속도가 9배예요.',
            why: ['가까울수록 태양이 세게 당겨요. ㄴ을 다시 살펴보세요.', '', '가까운 곳과 먼 곳에서 당기는 힘이 같을까요? 그리고 ㄱ도 살펴보세요.', '셋 가운데 하나는 틀렸어요. 거리에 따라 힘이 어떻게 달라지는지 떠올려 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, G = geo2(m), {k, cx, cy, sx, sr, R, aw} = G, fs = m.fs, T = T2(s), b = s.a * sqrt(1 - s.e * s.e), OR = '#d98a4e';
      if (ui.plot) return chart(g, w, h, m);
      space(g, w, h, m);
      const earth = !ui.sat && !ui.pair && !ui.only && !ui.mask, t = mem.t;
      ring(g, cx, cy, s.a * k, b * k, 'rgba(196,110,50,.6)', small ? 2.4 : 3.4, ui.mask ? [6, 6] : null);
      if (earth) ring(g, sx, cy, k, k, 'rgba(75,143,208,.75)', small ? 2 : 3);
      if (ui.pair) ring(g, sx, cy, s.a * k, s.a * k, 'rgba(74,95,168,.6)', small ? 2.4 : 3.4);
      if (ui.axis || ui.pair) {
        const yy = cy;
        pen.line(g, [[cx - s.a * k, yy], [cx + s.a * k, yy]], 'rgba(74,95,168,.75)', 2, [6, 5]);
        if (ui.axis) {
          const r1 = s.a * (1 - s.e), r2 = s.a * (1 + s.e), o = small ? 16 : 26;
          pen.chip(g, `${trim(r2)} AU`, (sx + cx - s.a * k) / 2, yy - o * .8, fs, {c: FARC, W: w});
          pen.chip(g, `${trim(r1)} AU`, max((sx + cx + s.a * k) / 2 + (small ? 4 : 8), sx + (small ? 26 : 40)), yy + o + sr * .5, fs, {c: NEART, W: w});
        }
      }
      if (ui.sat) globe(g, sx, cy, sr); else sun(g, sx, cy, sr, m.t);
      if (ui.path && !still) {
        /* 지난 1년 동안 간 길 */
        for (const [a, c] of [[1, '#4b8fd0'], [s.a, OR]]) { const L = []; for (let i = 0; i <= 30; i++) { const q = spot2(G, a, 0, t - min(t, .5) * i / 30); L.push([q[0], q[1]]); } pen.line(g, L, c, small ? 5 : 8); }
      }
      const arrow = (q, a, e, c) => { const n = spot2(G, a, e, t + 1e-4), L = hypot(n[0] - q[0], n[1] - q[1]) || 1, V = M.speedAt(q[2].r, a) * (small ? 6.6 : 12.5); const E = [q[0] + (n[0] - q[0]) / L * V, q[1] + (n[1] - q[1]) / L * V]; pen.arrow(g, q[0], q[1], ...E, c, aw); return E; };
      const p = spot2(G, s.a, s.e, t);
      if (earth) { const q = spot2(G, 1, 0, t); if (ui.v) arrow(q, 1, 0, VEL); globe(g, q[0], q[1], R); if (ui.path) pen.chip(g, '지구 29.8 km/s', q[0], q[1] - R - (small ? 12 : 20), fs, {c: VEL, W: w}); }
      if (ui.pair) {
        const q = spot2(G, s.a, 0, t);
        if (ui.sat) probe(g, q[0], q[1], R * 1.2, '#4a5fa8'); else planet(g, q[0], q[1], R * 1.1, '#7a93d6');
        const o = small ? 13 : 22;
        pen.chip(g, ui.sat ? 'A' : '원', q[0] + (q[0] > sx ? o : -o), q[1] - o, fs, {c: FARC, W: w});
        pen.chip(g, ui.sat ? 'B' : '타원', p[0] + (p[0] > sx ? -o * 1.4 : o * 1.2), p[1] + o * .9, fs, {c: NEART, W: w});
        if (mem.rest) pen.chip(g, ui.sat ? '동시에 한 바퀴' : `둘 다 ${num(T, 1)}년`, sx + s.a * k * .1, cy - s.a * k * .55, fs + 2, {c: TIME, W: w});
      }
      if (ui.v) { const e = arrow(p, s.a, s.e, VEL); if (ui.path) { const u = hypot(p[0] - sx, p[1] - cy) || 1, o = small ? 26 : 44; pen.chip(g, `${num(v2(s) * M.KMS, 1)} km/s`, p[0] - (p[0] - sx) / u * o * 1.4, p[1] - (p[1] - cy) / u * o, fs, {c: VEL, W: w}); } }
      if (ui.mask) { comet(g, p[0], p[1], sx, cy, R, 1); pen.chip(g, '1 AU', max((sx + p[0]) / 2, sx + (small ? 22 : 34)), cy + (small ? 22 : 38), fs, {c: NEART, W: w}); pen.chip(g, '? AU', (sx + cx - s.a * k) / 2, cy - (small ? 14 : 22), fs, {c: FARC, W: w}); pen.line(g, [[sx, cy], [cx - s.a * k, cy]], FARC, 2, [6, 5]); } else if (ui.sat) probe(g, p[0], p[1], R * 1.2, '#c46a2c'); else if (ui.tail) comet(g, p[0], p[1], sx, cy, R, p[2].r); else planet(g, p[0], p[1], ui.pair ? R * 1.1 : R * 1.35, OR);
      if (ui.laps) {
        /* 지구가 돈 바퀴 수를 작은 지구로 센다 */
        const n = T, y = h - (small ? 15 : 28), z = small ? 7 : 12, gap = z * 2 + (small ? 5 : 9), wd = Math.ceil(n - 1e-9) * gap, tx = pen.wide(g, `${num(min(t, T), 1)}년`, fs + 3) + (small ? 14 : 26), x0 = cx - (wd + tx) / 2;
        pen.box(g, x0 - (small ? 8 : 16), y - z - (small ? 5 : 9), wd + tx + (small ? 14 : 28), z * 2 + (small ? 10 : 18), 14, 'rgba(255,255,255,.9)');
        for (let i = 0; i < n - 1e-9; i++) {
          const x = x0 + z + i * gap, f = clamp(t - i, 0, 1), part = min(1, n - i);
          pen.dot(g, x, y, z, '#e4e9ee');
          if (f > 0) { g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, z, -PI / 2, -PI / 2 + TAU * min(f, part) - 1e-3); g.closePath(); g.clip(); globe(g, x, y, z); g.restore(); }
        }
        pen.text(g, `${num(min(t, T), 1)}년`, x0 + wd + (small ? 6 : 10), y, fs + 3, {al: 'left', halo: 0, c: TIME, w: 600});
      }
    },
  };
  /* 위성 */
  const probe = (g, x, y, r, c) => { pen.box(g, x - r * 1.7, y - r * .42, r * 3.4, r * .84, 2, '#7fa0d8'); pen.box(g, x - r * .62, y - r * .72, r * 1.24, r * 1.44, 3, c); pen.dot(g, x, y, r * .3, '#fff'); };
  /* 로그 눈금 위의 행성들 */
  const LOOK = {수성: ['#a59a8e', .62], 금성: ['#e0b26a', .85], 지구: [0, .9], 화성: ['#cf6b45', .7], 목성: ['#d9a673', 1.45], 토성: ['#dcc087', 1.2]};
  const chart = (g, w, h, m) => {
    const {A, small} = m, fs = m.fs, x0 = A.x0 + (small ? 52 : 84), x1 = w - (small ? 20 : 44), y0 = A.y0 + (small ? 12 : 22), y1 = h - (small ? 34 : 58), lx = v => x0 + (Math.log10(v) + .7) / 2.2 * (x1 - x0), ly = v => y1 - (Math.log10(v) + 1) / 3.05 * (y1 - y0);
    space(g, w, h, m);
    pen.box(g, x0, y0, x1 - x0, y1 - y0, 10, 'rgba(255,255,255,.86)');
    for (const v of [1, 10]) { pen.line(g, [[lx(v), y0], [lx(v), y1]], C.line, 1.6); pen.text(g, `${v} AU`, lx(v), y1 + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: C.soft}); }
    for (const v of [.1, 1, 10, 100]) { pen.line(g, [[x0, ly(v)], [x1, ly(v)]], C.line, 1.6); pen.text(g, `${v}년`, x0 - (small ? 6 : 10), ly(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, '긴반지름', x1, y1 + (small ? 12 : 18), small ? 13 : 15, {al: 'right', halo: 0, c: FARC, w: 600});
    pen.text(g, '주기', x0 + (small ? 6 : 10), y0 + (small ? 11 : 15), small ? 13 : 15, {al: 'left', halo: 0, c: TIME, w: 600});
    const f = still ? 1 : clamp(m.mem.t / 1.6, 0, 1), at = a => [lx(a), ly(a ** 1.5)], a0 = .25, a1 = a0 * (21 / a0) ** f;
    pen.line(g, [at(a0), at(a1)], TIME, small ? 3 : 4.5);
    M.PLANETS.forEach(([n, a, T], i) => {
      const [c, q] = LOOK[n], r = (small ? 7 : 12) * q, x = lx(a), y = ly(T);
      if (a > a1 * 1.02) return;
      if (n === '토성') oval(g, x, y, r * 1.9, r * .5, 'rgba(190,150,90,.75)', -.35);
      if (c) planet(g, x, y, r, c); else globe(g, x, y, r);
      const L = i % 2 === 0;
      pen.text(g, n, x + (L ? -1 : 1) * (r + (small ? 5 : 9)) * (n === '토성' ? 1.5 : 1), y + (L ? -6 : 7), fs, {al: L ? 'right' : 'left', c: C.ink, w: 600});
    });
  };

  Flow.add('A1-12', {parts: [comets, sizes]});
})();
