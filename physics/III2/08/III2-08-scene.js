/* III2-08 입자의 파동성: 두 틈에 하나씩 보낸 전자, 니켈 결정에서 튀어나온 전자, 금속박을 지난 전자.
   계산은 III2-08-model.js. 두 틈 사이 122 nm, 형광판까지 1 m. 무늬는 크게 넓혀 그렸다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III2_08;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, tan, hypot, random} = Math, TAU = PI * 2, RAD = PI / 180;
  const VOLT = C.orange, VOLTT = C.orangeT, FAST = C.blue, WAVE = C.green, MANY = '#46596a', ELEC = '#2f6fd0', NIGHT = '#15222f', GLOW = '255,226,150';
  const nm = V => M.lambdaV(V) * 1e9;
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee');
  const ring = (g, x, y, r, c, W, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = W; g.stroke(); };
  /* 전자총: 앞 끝이 (x, y) */
  const gun = (g, x, y, s, a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const c = g.createLinearGradient(0, -20 * s, 0, 20 * s);
    c.addColorStop(0, '#aab8c3');
    c.addColorStop(.5, '#e4ebf0');
    c.addColorStop(1, '#8a99a5');
    pen.box(g, -66 * s, -20 * s, 48 * s, 40 * s, 7 * s, c);
    pen.box(g, -20 * s, -12 * s, 20 * s, 24 * s, 3 * s, c);
    pen.box(g, -66 * s, -20 * s, 9 * s, 40 * s, 4 * s, '#c2542b');
    pen.box(g, -5 * s, -14 * s, 5 * s, 28 * s, 2 * s, '#5d6b77');
    g.restore();
  };

  /* ── 1. 두 틈: 하나씩 보낸 전자가 쌓인다 ── */
  const GAP = 122, speed = s => M.momentum(s.V) / M.m / 1e6, fringe = s => nm(s.V) / GAP * 1e3, wide = s => M.fringeScale(s.V / 100);
  /* 자리를 미리 뽑아 두고, 파장이 바뀌면 간격만 늘이고 줄인다 */
  let pool = null;
  const dots = () => pool || (pool = Array.from({length: 4000}, () => ({u: M.sample(M.slitWave, -7, 7, random), x: random()})));
  const PH = 4.15;
  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 8), B = w - (small ? 6 : 26) - X, y0 = A.y0 + (small ? 22 : 36), y1 = h - (small ? 10 : 40), y = (y0 + y1) / 2, F = (y1 - y0) / 2 / PH;
    const px = X + B * (small ? .44 : .5), pw = B * (small ? .29 : .27), plate = X + B * (small ? .2 : .23), gx = X + (small ? 34 : 74), L = px - plate, d = F * 1.9;
    return {X, B, y0, y1, y, F, px, pw, plate, gx, L, d, lam: F * d / L, hx: px + pw + (small ? 8 : 18), hw: w - (small ? 8 : 30) - px - pw - (small ? 8 : 18)};
  };
  const slit = {
    k: '두 틈', nick: '두 틈을 지난 전자', s: {V: 100, n: 200}, b: {V: 100, n: 200}, act: 'V', cols: '1.05fr 1.05fr 1.05fr 1.05fr',
    n: {
      V: {i: 1, at: [0, 0], n: '가속 전압', u: 'V', min: 50, max: 400, step: 10, x0: 50, c: VOLT, t: VOLTT},
      n: {i: 1, at: [0, 1], n: '1초에 보내는 전자', u: '개', min: 1, max: 400, step: 1, c: MANY},
      v: {at: [1, 0], n: '전자의 속력', u: '×10⁶ m/s', d: 1, c: FAST, f: speed, e: s => `전자마다 ${tint(VOLTT, num(s.V) + ' eV')}를 얻어요`},
      B: {at: [1, 1], n: '1초에 찍히는 점', u: '개', c: MANY, f: s => s.n, e: () => '간격은 그대로예요', plain: 1},
      L: {at: [2, 0], n: '물질파의 파장', u: 'nm', d: 3, c: WAVE, f: s => nm(s.V), e: s => `h ÷ (전자 질량 × ${tint(FAST, num(speed(s), 1))})`},
      D: {at: [3, .5], n: '밝은 줄 사이', u: 'mm', d: 2, c: C.plum, f: fringe, e: s => `${tint(WAVE, num(nm(s.V), 3) + ' nm')} × 1 m ÷ ${GAP} nm`},
    },
    l: [['V', 'v', '세게 당길수록'], ['v', 'L', '빠를수록 짧아요'], ['L', 'D', '짧을수록 촘촘해요'], ['n', 'B', '많이 보낼수록']],
    claim({s}) {
      const k = fringe(s) / fringe({V: 100});
      if (abs(k - 1) < .01) return `파장 ${num(nm(s.V), 3)} nm라서<br>${num(fringe(s), 2)} mm마다 한 줄이에요`;
      return k < 1 ? `더 빠른 전자라서<br>${num(fringe(s), 2)} mm로 촘촘해졌어요` : `더 느린 전자라서<br>${num(fringe(s), 2)} mm로 넓어졌어요`;
    },
    enter(m, st) {
      const q = m.mem, ui = st.ui || {};
      q.t = q.t || 0;
      q.fl = 0;
      q.N = ui.slow || ui.zero || ui.ask ? (still && !ui.ask ? (ui.slow ? 20 : 2400) : 0) : max(q.N || 0, 1600);
    },
    touch(m, id) { if (id === 'n') m.mem.N = 0; },
    steps: [
      {
        k: '예상', h: '전자를 한 개씩 보내면<br>형광판에 무엇이 쌓일까요?', p: '아주 좁은 틈 두 개를 향해 전자를 쏴요. 한 번에 하나씩만 보내고, 앞의 전자가 닿은 뒤에 다음 전자를 보내요.',
        s: {V: 100, n: 200}, show: [], lit: ['n', 'B'], ui: {ask: 1}, ask: ['틈 모양대로 두 줄', '여러 개의 줄', '고르게 퍼진 점'], ok: 1,
        a: {
          h: '틈은 둘인데<br>줄은 여러 개예요', show: ['B'], ui: {zero: 1}, enter: m => { m.mem.N = still ? 2400 : 0; },
          p: ['알갱이라면 틈 뒤에 두 줄만 생겨야 해요. 그런데 밝은 줄과 어두운 줄이 번갈아 생겼어요.', '맞아요. 하나씩만 보냈는데도 밝은 줄과 어두운 줄이 번갈아 생겼어요.', '아무 데나 가지는 않았어요. 밝은 줄과 어두운 줄이 번갈아 생겼어요.'],
        },
        go: '하나씩 자세히 볼까요?',
      },
      {
        k: '한 점', h: '전자 하나는<br>언제나 한 점에 찍혀요', p: '반쪽짜리 점도, 넓게 번진 점도 없어요. 한 자리에 하나씩 찍히는 것은 <b>알갱이</b>의 모습이에요. 스무 개쯤까지는 아무 데나 찍히는 것 같아요.',
        s: {V: 100, n: 2}, b: {n: 2}, show: ['B'], lit: ['n', 'B'], act: 'n', ui: {slow: 1},
      },
      {
        k: '쌓으면', h: '많이 쌓이면 자주 오는 곳과<br>안 오는 곳이 갈려요', p: '전자끼리 부딪쳐서 생긴 무늬가 아니에요. 한 번에 하나씩만 보냈거든요. 알갱이뿐이라면 점선처럼 틈 뒤에 두 줄만 쌓여야 해요.',
        s: {V: 100, n: 200}, show: ['B'], lit: ['n', 'B'], act: 'n', ui: {zero: 1, hist: 1, part: 1},
      },
      {
        k: '물결', h: '전자 하나하나가 물결처럼<br>두 틈을 함께 지나요', p: '두 틈에서 나온 물결이 마루끼리 만나는 곳에는 전자가 자주 오고, 마루와 골이 만나는 곳에는 거의 오지 않아요. 이 물결이 <b>물질파</b>예요.',
        s: {V: 100, n: 200}, show: ['B', 'L', 'D'], lit: ['L', 'D'], ui: {hist: 1, curve: 1, wave: 1, gap: 1},
      },
      {
        k: '빠르게', h: '전압이 4배면 2배 빨라지고<br>줄은 절반으로 촘촘해져요', p: '빠를수록 운동량이 커서 물질파의 파장이 짧아져요. 파장이 짧으면 마루끼리 만나는 자리도 가까워져요.',
        s: {V: 400, n: 200}, lit: ['V', 'v', 'L', 'D'], ui: {hist: 1, curve: 1, wave: 1, gap: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => slit.claim(m), p: '전압을 바꾸면 간격이, 보내는 수를 바꾸면 쌓이는 빠르기와 밝기가 달라져요. 회색은 100 V일 때예요. <b>λ = h ÷ mv</b>', s: {V: 200, n: 200}, ui: {hist: 1, curve: 1, wave: 1, gap: 1}},
      {
        k: '문제', tasks: [
          {
            h: '밝은 줄 사이를<br>딱 2배로 넓혀 보세요', p: '지금은 400 V로 쏘고 있어요. 가속 전압을 정하고 확인을 눌러 보세요.',
            s: {V: 400, n: 200}, b: {V: 400, n: 200}, show: [], fix: ['n'], ui: {}, btn: '확인', ok: m => m.s.V === 100, after: {wave: 1, gap: 1, hist: 1, curve: 1},
            yes: '맞았어요. 100 V예요', yp: '간격을 2배로 넓히려면 파장이 2배, 속력은 절반이어야 해요. 속력은 전압의 제곱근을 따라가니 전압은 4분의 1이에요.',
            no: ({s}) => (s.V === 400 ? '아직 400 V 그대로예요. 전자를 느리게 해 볼까요, 빠르게 해 볼까요?' : s.V === 200 ? '전압이 절반이면 속력은 절반이 아니라 0.71배예요. 간격은 1.41배만 넓어졌어요.' : `지금은 간격이 ${trim(sqrt(400 / s.V), 2)}배예요. 전압이 4배가 될 때 속력은 2배가 돼요.`),
          },
          {
            h: '전자를 내보내는 빛을 약하게 하면<br>무늬는 어떻게 될까요?', p: '금속에 빛을 비춰 나온 전자를 가속해서 두 틈으로 보내고 있어요. 가속 전압은 그대로예요.',
            s: {V: 100, n: 300}, b: {n: 300}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {dimmer: 1}, then: m => { m.mem.N = still ? 420 : 0; }, ask: ['촘촘해진다', '어두워진다', '넓어진다', '두 줄만 남는다'], ok: 1,
            yes: '맞았어요. 간격은 그대로이고 어두워져요', yp: '빛이 약하면 나오는 전자의 수가 줄 뿐이에요. 거꾸로 가속 전압을 높이면 줄이 촘촘해지지만 전자의 수는 늘지 않아요.',
            why: ['간격은 파장이 정해요. 전자의 속력이 바뀌었나요?', '', '간격은 파장이 정해요. 전자의 속력이 바뀌었나요?', '전자가 하나씩만 지나가도 여러 줄이 생겼어요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {ui, s} = m, cap = ui.slow ? 26 : ui.dimmer ? 420 : ui.part ? 3000 : clamp(s.n * 12, 12, 4000);
      q.t = (q.t || 0) + e;
      q.fl = (q.fl || 0) + e / (ui.slow ? 1.25 : 1);
      if (ui.ask) q.N = 0;
      else if (ui.slow) {
        /* 날아온 전자가 닿는 때에 맞춰 하나씩 */
        if (q.fl >= 1) { q.fl -= 1; q.N = q.N >= cap ? 0 : floor(q.N) + 1; q.hit = 0; }
      } else {
        q.N = q.N > cap ? max(cap, q.N - 9000 * e) : min(cap, (q.N || 0) + (ui.dimmer ? 60 : s.n) * e);
        q.fl %= 1;
      }
      q.hit = (q.hit ?? 9) + e;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {y0, y1, y, F, px, pw, plate, gx, L, d, hx, hw} = G, q = m.mem, fs = m.fs, r = wide(s), P = dots(), N = floor(q.N || 0), t = q.t || 0, lab = small ? 13 : 15;
      room(g, w, h);
      /* 날아가는 전자 */
      const fly = q.fl || 0, tip = gx + 2;
      if (!still || ui.ask) {
        const z = ui.slow ? fly / .32 : (t * 2.1) % 1, k = min(1, z);
        if (z < 1) pen.ball(g, mix(tip, plate - (small ? 6 : 12), k), y, small ? 4.5 : 7, ELEC);
      }
      gun(g, gx, y, small ? .5 : 1);
      /* 두 틈에서 퍼지는 물결 */
      const lam = G.lam * r, S = [y - d / 2, y + d / 2];
      if (ui.wave || ui.slow) {
        g.save();
        g.beginPath();
        g.rect(plate + (small ? 4 : 7), y0, L - (small ? 4 : 7), y1 - y0);
        g.clip();
        if (ui.wave) for (const [i, a] of S.entries()) for (let R = (t * 26) % lam; R < L * 1.35; R += lam) ring(g, plate, a, R, i ? 'rgba(160,58,148,.42)' : 'rgba(35,96,196,.42)', lam * .3, -PI / 2, PI / 2);
        else if (fly > .32 && fly < .98) {
          const R = (fly - .32) / .66 * L * 1.05;
          for (const a of S) for (const [o, al] of [[-1, .16], [0, .4], [1, .16]]) ring(g, plate, a, max(1, R + o * lam), `rgba(47,111,208,${al})`, lam * .34, -PI / 2, PI / 2);
        }
        g.restore();
      }
      /* 틈이 있는 판 */
      const pt = small ? 6 : 12, a = small ? 5 : 8, plank = (u, v) => pen.box(g, plate - pt / 2, u, pt, v - u, 2, '#6b7a87');
      plank(y0, S[0] - a / 2);
      plank(S[0] + a / 2, S[1] - a / 2);
      plank(S[1] + a / 2, y1);
      /* 형광판 */
      g.save();
      g.shadowColor = 'rgba(60,45,10,.35)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 3;
      pen.box(g, px, y0, pw, y1 - y0, small ? 5 : 8, NIGHT);
      g.restore();
      const z = small ? 1.7 : 2.3;
      g.fillStyle = `rgba(${GLOW},.82)`;
      for (let i = 0; i < min(N, P.length); i++) { const Y = y + P[i].u * r * F; if (Y > y0 + 3 && Y < y1 - 3) g.fillRect(px + 5 + P[i].x * (pw - 10) - z / 2, Y - z / 2, z, z); }
      if (ui.slow) for (let i = 0; i < N; i++) { const Y = y + P[i].u * r * F; if (Y > y0 + 3 && Y < y1 - 3) pen.dot(g, px + 5 + P[i].x * (pw - 10), Y, small ? 2 : 3, `rgb(${GLOW})`); }
      /* 방금 찍힌 점 */
      if (N && (ui.slow ? q.hit < .5 : !still)) {
        const p = P[(N - 1) % P.length], Y = y + p.u * r * F, k = ui.slow ? 1 - q.hit / .5 : .6;
        if (Y > y0 + 4 && Y < y1 - 4) { pen.dot(g, px + 5 + p.x * (pw - 10), Y, (small ? 5 : 9) * (.5 + k), `rgba(${GLOW},${.45 * k})`); pen.dot(g, px + 5 + p.x * (pw - 10), Y, small ? 2.4 : 3.6, '#fff'); }
      }
      if (ui.ask) pen.text(g, '?', px + pw / 2, y, small ? 38 : 64, {halo: 0, c: `rgba(${GLOW},.85)`, w: 600});
      else pen.chip(g, `전자 ${num(N)}개`, px + pw / 2, y0 - (small ? 9 : 17), small ? 12.5 : 15, {c: C.ink, W: w});
      if (!small) {
        pen.text(g, '전자총', gx - 40, y + 36, lab, {halo: 0, c: C.soft});
        pen.text(g, '틈 두 개', plate, y1 + 17, lab, {halo: 0, c: C.soft});
        pen.text(g, '형광판', px + pw / 2, y1 + 17, lab, {halo: 0, c: C.soft});
      }
      /* 줄 사이 재기 */
      if (ui.gap) {
        const x = px + pw + (small ? 5 : 10), D = F * r;
        pen.span(g, x, y, x, y - D, C.plum, small ? 2.2 : 3.2, small ? 3.5 : 5);
        pen.line(g, [[px + 4, y], [x, y]], 'rgba(255,255,255,.35)', 1);
        if (small) pen.chip(g, `${num(fringe(s), 2)} mm`, hx + hw / 2, y0 - 9, 12.5, {c: C.plum, W: w});
        else pen.chip(g, `${num(fringe(s), 2)} mm`, hx + hw / 2 + 8, y0 - 17, 15, {c: C.plum, W: w});
      }
      /* 자리마다 온 전자의 수 */
      if (ui.hist) {
        const n = small ? 46 : 74, H = (y1 - y0) / n, bin = Array(n).fill(0), x0 = hx + (ui.gap ? (small ? 4 : 10) : 0), W = hw - (ui.gap ? (small ? 4 : 10) : 0);
        for (let i = 0; i < min(N, P.length); i++) { const b = floor((P[i].u * r * F + (y1 - y0) / 2) / H); if (b >= 0 && b < n) bin[b]++; }
        /* 온 수가 적을 때는 막대가 짧고, 쌓일수록 길어진다 */
        const top = max(2, min(N, P.length) * H / F / r / 2), grow = min(1, .25 + N / 2000);
        bin.forEach((c, b) => { if (c) pen.box(g, x0, y0 + b * H + .6, min(1.12, c / top) * W * .86 * grow, H - 1.2, 1, 'rgba(201,154,0,.72)'); });
        if (ui.curve) pen.line(g, Array.from({length: 161}, (_, i) => { const Y = mix(y0, y1, i / 160); return [x0 + M.slitWave((Y - y) / F, s.V / 100) * W * .86 * grow, Y]; }), WAVE, small ? 2 : 3);
        if (ui.part) {
          const p = Array.from({length: 161}, (_, i) => { const Y = mix(y0, y1, i / 160); return [x0 + M.slitParticle((Y - y) / F * 1.5) * W * .8, Y]; });
          pen.line(g, p, '#5d6b77', small ? 1.8 : 2.4, [6, 5]);
          pen.text(g, small ? '알갱이라면' : '알갱이뿐이라면', x0 + W * .52, y1 - (small ? 10 : 18), small ? 12 : 14, {c: '#46596a', hc: 'rgba(255,248,226,.95)'});
        }
      }
    },
  };

  /* ── 2. 결정: 니켈 원자가 늘어선 줄에서 튀어나온 전자 ── */
  const diff = s => M.pathDiff(s.th) * 1e9, lap = s => M.pathRatio(s.th, s.V), part = s => M.surfCount(s.th, s.V) * 100;
  const tone = k => (abs(k - 1) < .06 ? '#c05200' : '#4a5866');
  const dg = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 6), yc = h - (small ? 34 : 66), R = min(yc - A.y0 - (small ? 26 : 44), (w - X) * (small ? .44 : .36)), cx = X + (small ? 30 : 70), px = cx + R + (small ? 22 : 66);
    return {X, yc, R, cx, px, pw: w - (small ? 8 : 30) - px, py: A.y0 + (small ? 4 : 8), ph: yc + (small ? 24 : 44) - A.y0 - (small ? 4 : 8), at: (a, r) => [cx + sin(a * RAD) * r, yc - cos(a * RAD) * r]};
  };
  const crystal = {
    k: '결정', nick: '결정에서 튀어나온 전자', s: {th: 20, V: 54}, b: {th: 50, V: 54}, act: 'th', cols: '1fr 1fr 1fr 1.05fr',
    n: {
      th: {i: 1, at: [0, 0], n: '검출기의 각도', u: '°', min: 15, max: 85, step: 1, x0: 15, c: MANY, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '가속 전압', u: 'V', min: 40, max: 100, step: 2, x0: 40, c: VOLT, t: VOLTT},
      D: {at: [1, 0], n: '이웃한 두 길의 차이', u: 'nm', d: 3, c: MANY, f: diff, e: s => `원자 사이 0.217 nm × sin ${tint(MANY, num(s.th) + '°')}`, tag: () => ''},
      L: {at: [1, 1], n: '물질파의 파장', u: 'nm', d: 3, c: WAVE, f: s => nm(s.V), e: s => `h ÷ √(2m × ${tint(VOLTT, num(s.V) + ' eV')})`},
      k: {at: [2, .5], n: '파장으로 재면', u: '배', d: 2, c: C.orange, col: s => tone(lap(s)), f: lap, e: s => `${tint(MANY, num(diff(s), 3))} ÷ ${tint(WAVE, num(nm(s.V), 3))}`, tag: s => (abs(lap(s) - 1) < .06 ? '한 파장' : '어긋남')},
      N: {at: [3, .5], n: '들어온 전자', u: '%', c: C.plum, f: part, hi: () => 112, e: () => '가장 많을 때가 100 %', tag: s => (part(s) > 85 ? '가장 많이' : part(s) > 45 ? '중간' : '조금')},
    },
    l: [['th', 'D', '기울수록 더 벌어져요'], ['V', 'L', '셀수록 짧아요'], ['D', 'k'], ['L', 'k'], ['k', 'N', '꼭 1배면 마루끼리']],
    claim({s}) {
      const k = lap(s);
      if (abs(k - 1) < .06) return `${num(s.th)}°에서 차이가 한 파장이라<br>전자가 많이 와요`;
      return `차이가 ${num(k, 2)}파장이라<br>${part(s) > 45 ? '조금 어긋나 줄었어요' : '서로 지워져 조금만 와요'}`;
    },
    enter(m, st) {
      const q = m.mem;
      Object.assign(q, {el: [], ac: 0, hit: 9, hold: 0, t: q.t || 0});
      q.seen = st.need ? {} : q.seen || {};
    },
    steps: [
      {
        k: '해 보기', h: '전자가 가장 많이 튀어나오는<br>쪽을 찾아보세요', p: '니켈 결정에 54 V로 가속한 전자를 똑바로 내리쏘고 있어요. 검출기를 끌어서 돌려 보세요.',
        s: {th: 20, V: 54}, show: [], fix: ['V'], ui: {k: 1, hint: 1, graph: 1}, need: m => m.mem.hold > .7,
        a: {h: '50° 쪽으로<br>유난히 많이 튀어나와요', p: '공처럼 튕겨 나온 것이라면 한쪽만 골라 갈 까닭이 없어요. 데이비슨과 거머가 실제로 찾아낸 결과예요.', show: ['N'], ui: {k: 1, graph: 1, all: 1, lobe: 1}},
        go: '왜 50°일까요?',
      },
      {
        k: '두 길', h: '이웃한 원자에서 나온 물결은<br>한쪽이 더 먼 길을 가요', p: '원자는 0.217 nm마다 하나씩 늘어서 있어요. 50° 쪽으로 나가면 왼쪽 원자에서 나온 물결이 0.166 nm 더 가요.',
        s: {th: 50, V: 54}, show: ['D', 'N'], lit: ['th', 'D'], ui: {path: 1},
      },
      {
        k: '한 파장', h: '그 차이가 꼭 한 파장이라<br>마루끼리 만나요', p: '54 V로 가속한 전자의 파장을 h ÷ 운동량으로 셈하면 0.166 nm예요. 실험에서 잰 차이와 똑같아서, 물질파가 정말 있다는 증거가 됐어요.',
        s: {th: 50, V: 54}, lit: ['D', 'L', 'k', 'N'], ui: {path: 1, one: 1},
      },
      {
        k: '어긋나면', h: '30°에서는 0.65파장이라<br>서로 지워져요', p: '이웃한 물결끼리 어긋난 채로 만나서 전자가 훨씬 적게 와요. X선을 결정에 쏘았을 때 몇몇 방향으로만 세게 나오는 것과 똑같아요.',
        s: {th: 30, V: 54}, lit: ['th', 'D', 'k', 'N'], ui: {path: 1, one: 1, lobe: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => crystal.claim(m), p: '검출기를 돌리고 전압도 바꿔 보세요. 맨 위에 늘어선 원자만 따져서 그렸어요. <b>d sin θ = λ</b>', s: {th: 40, V: 54}, ui: {k: 1, path: 1, one: 1, lobe: 1}},
      {
        k: '문제', tasks: [
          {
            h: '전압을 100 V로 올리면<br>많이 오는 각도는 어떻게 될까요?', p: '54 V일 때는 50°였어요. 니켈 결정은 그대로예요.',
            s: {th: 50, V: 54}, show: ['D', 'L', 'k', 'N'], fix: 1, ui: {path: 1, one: 1, lobe: 1}, then: m => m.to({V: 100, th: 34}, 1400), ask: ['더 작아진다', '50° 그대로다', '더 커진다'], ok: 0,
            yes: '맞았어요. 34°쯤으로 작아져요', yp: '빨라진 전자는 파장이 0.122 nm로 짧아요. 차이가 그만큼만 나면 되니까 덜 기울어도 마루끼리 만나요.',
            why: ['', '전압이 바뀌면 전자의 파장도 바뀌어요. 차이가 꼭 한 파장이 되는 각도를 다시 찾아보세요.', '기울수록 두 길의 차이가 커져요. 짧아진 파장에 맞추려면 어느 쪽일까요?'],
          },
          {
            h: '원자가 0.25\u00a0nm마다 있는 결정에서는<br>30°에서 처음으로 많이 왔어요', p: '이 전자의 물질파 파장은 얼마일까요? sin\u00a030°는 0.5예요.',
            s: {th: 30, V: 54}, show: [], keep: 1, lit: [], fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['0.125 nm', '0.25 nm', '0.5 nm'], ok: 0,
            yes: '맞았어요. 0.125 nm예요', yp: '이웃한 두 길의 차이는 0.25 × 0.5 = 0.125 nm예요. 처음으로 마루끼리 만났으니 이 차이가 바로 한 파장이에요.',
            why: ['', '원자 사이의 거리예요. 30° 쪽으로 나갈 때 두 길이 얼마나 차이 나는지 구해 보세요.', '0.25를 sin 30°로 나눈 값이에요. 두 길의 차이는 원자 사이보다 길 수 없어요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = dg(m), p = G.at(m.s.th, G.R); return m.ui.k ? [{id: 'th', x: p[0], y: p[1], r: m.small ? 44 : 56}] : []; },
    grab(m) { m.ui.hint = 0; },
    pull(m, id, x, y) { const G = dg(m); m.set({th: clamp(round(Math.atan2(x - G.cx, G.yc - y) / RAD), 15, 85)}, 'th'); },
    tick(m, e) {
      const q = m.mem, {s, ui} = m;
      q.t = (q.t || 0) + e;
      q.hit = (q.hit ?? 9) + e;
      q.hold = abs(s.th - 50) <= 2 && !m.tw ? (q.hold || 0) + e : 0;
      if (!q.el) return;
      const T = round(s.th);
      if (!m.tw && ui.graph) { const a = q.old ?? T; for (let i = min(a, T); i <= max(a, T); i++) q.seen[i] = 1; }
      q.old = T;
      q.ac = (q.ac || 0) + e * 26;
      while (q.ac >= 1) {
        q.ac--;
        let a = 0;
        for (let i = 0; i < 40; i++) { a = 8 + 80 * random(); if (random() < M.surfCount(a, s.V)) break; }
        q.el.push({a, r: 0});
      }
      q.el = q.el.filter(p => { p.r += e * .95; if (p.r > .93 && !p.d && abs(p.a - s.th) < 4.5) { p.d = 1; q.hit = 0; return false; } return p.r < 1.12; });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = dg(m), {yc, R, cx, px, pw, py, ph, at} = G, q = m.mem, fs = m.fs, t = q.t || 0, r0 = small ? 5.5 : 9.5, gap = small ? 13 : 23;
      room(g, w, h);
      if (!ui.calc) {
        /* 전자가 많이 가는 쪽 */
        if (ui.lobe) {
          const p = Array.from({length: 76}, (_, i) => at(12 + i, R * .86 * M.surfCount(12 + i, s.V)));
          pen.area(g, [[cx, yc], ...p], 'rgba(160,58,148,.14)');
          pen.line(g, p, 'rgba(160,58,148,.55)', small ? 1.8 : 2.6);
        }
        ring(g, cx, yc, R, 'rgba(93,107,119,.35)', small ? 2 : 3, -PI / 2 + 13 * RAD, -PI / 2 + 87 * RAD);
        if (!small) for (const a of [30, 50, 70]) { const p = at(a, R + 21); pen.text(g, a + '°', p[0], p[1], 14, {halo: 0, c: C.soft}); }
        /* 내리쏘는 전자 */
        const top = yc - R - (small ? 2 : 4);
        pen.line(g, [[cx, top], [cx, yc - r0]], 'rgba(47,111,208,.22)', small ? 5 : 9);
        for (let i = 0; i < 5; i++) { const z = (t * .9 + i / 5) % 1; pen.ball(g, cx, mix(top, yc - r0 * 1.5, z), small ? 3.2 : 5, ELEC); }
        gun(g, cx, top, small ? .42 : .72, PI / 2);
        for (const p of q.el || []) { const [x, y] = at(p.a, r0 + p.r * (R - r0)); pen.ball(g, x, y, small ? 2.8 : 4.4, ELEC, clamp((1.12 - p.r) * 6, 0, 1)); }
        /* 니켈 결정 */
        const n0 = small ? 2 : 3, n1 = small ? 7 : 6, bed = h - yc;
        g.save();
        g.beginPath();
        g.rect(cx - (n0 + .5) * gap - 2, yc - r0 - 1, (n0 + n1 + 1) * gap + 4, bed + r0);
        g.clip();
        for (let j = 3; j >= 0; j--) for (let i = -n0; i <= n1; i++) pen.ball(g, cx + (i + (j % 2) / 2) * gap, yc + j * gap * .86, r0, ['#9aa7b1', '#a9b4bd', '#b9c3ca', '#c8d0d6'][j]);
        g.restore();
        if (!small) pen.text(g, '니켈 결정', cx + (n1 + .9) * gap, yc + 16, 15, {al: 'left', halo: 4, hc: 'rgba(255,250,236,.95)', c: C.soft});
        /* 검출기 */
        const [X, Y] = at(s.th, R), a = s.th * RAD;
        pen.line(g, [[cx, yc], at(s.th, R - (small ? 10 : 18))], 'rgba(70,89,106,.45)', small ? 1.4 : 2, [5, 5]);
        g.save();
        g.translate(X, Y);
        g.rotate(a);
        const hot = q.hit < .16, k = small ? .62 : 1;
        pen.box(g, -15 * k, -36 * k, 30 * k, 46 * k, 7 * k, '#46596a');
        pen.box(g, -11 * k, -2 * k, 22 * k, 13 * k, 3 * k, hot ? '#ffcf5a' : '#dfe6eb');
        if (hot) { g.globalAlpha = .4; pen.dot(g, 0, 5 * k, 20 * k, '#ffcf5a'); }
        g.restore();
        if (ui.k) { const [u, v] = at(s.th, R + (small ? 20 : 36)); pen.knob(g, u, v, MANY, a, m.hot === 'th' || m.hold === 'th', small ? 10 : 13); }
        const side = small && !ui.hint, lab = side ? at(s.th - 13, R * .74) : at(s.th + (small ? 13 : 9), R + (small ? 24 : 34));
        pen.chip(g, ui.hint ? '끌어 보세요' : `${num(s.th)}°`, lab[0], max(small ? 14 : 74, lab[1]), fs, {al: side ? 'center' : 'left', c: MANY, W: w});
      }
      if (ui.graph) {
        /* 지나온 각도만 그려지는 그래프 */
        const pad = small ? 22 : 44, b = {x: px + (small ? 16 : pad), y: py + (small ? 27 : 44), w: pw - (small ? 26 : pad + 22), h: ph - (small ? 51 : 92)}, fx = v => b.x + b.w * (v - 15) / 70, fy = v => b.y + b.h * (1 - v / 1.08);
        pen.box(g, px, py, pw, ph, 12, 'rgba(255,255,255,.9)');
        pen.line(g, [[b.x, b.y - 4], [b.x, fy(0)], [b.x + b.w, fy(0)]], '#8b97a2', 2);
        pen.text(g, '들어온 전자', px + (small ? 8 : 20), py + (small ? 11 : 22), small ? 12 : 15, {al: 'left', halo: 0, c: C.soft});
        for (const v of small ? [30, 70] : [30, 50, 70]) pen.text(g, v + '°', fx(v), fy(0) + (small ? 12 : 18), small ? 12 : 14, {halo: 0, c: C.soft});
        if (ui.all) pen.line(g, Array.from({length: 71}, (_, i) => [fx(15 + i), fy(M.surfCount(15 + i, s.V))]), 'rgba(160,58,148,.35)', small ? 2.4 : 4);
        let run = [];
        for (let v = 15; v <= 86; v++) { if ((q.seen || {})[v]) run.push([fx(v), fy(M.surfCount(v, s.V))]); else { if (run.length > 1) pen.line(g, run, C.plum, small ? 2.6 : 4); run = []; } }
        pen.dot(g, fx(s.th), fy(M.surfCount(s.th, s.V)), small ? 5 : 7.5, C.plum);
        if (ui.all) pen.chip(g, '50°', fx(50), fy(1) - (small ? 11 : 20), fs, {c: C.plum});
      }
      if (ui.path || ui.calc) {
        /* 두 원자를 크게: 물결의 길이는 실제 비율 그대로 */
        const big = ui.calc && !small, x0 = big ? m.A.x0 + 20 : ui.calc ? 12 : px, W = big ? w - 36 - x0 : ui.calc ? w - 24 : pw;
        pen.box(g, x0, py, W, ph, 12, 'rgba(255,255,255,.92)');
        g.save();
        g.beginPath();
        g.rect(x0, py, W, ph);
        g.clip();
        const dd = min(W * (ui.calc ? .27 : .36), ph * (ui.calc ? .5 : .42)), rr = small ? 8 : 15, base = py + ph - (small ? 26 : 56), P = [[x0 + W * (ui.calc ? .26 : .2), base], [x0 + W * (ui.calc ? .26 : .2) + dd, base]], a = s.th * RAD, u = [sin(a), -cos(a)], v = [cos(a), sin(a)];
        const ratio = ui.calc ? .5 : M.lambdaV(s.V) / M.DG_D, l = dd * ratio, extra = dd * sin(a), far = hypot(W, ph), am = small ? 5 : 9, cols = [C.blue, C.plum];
        const F = [P[0][0] + u[0] * extra, P[0][1] + u[1] * extra];
        for (let i = -3; i < 9; i++) if (i !== 0 && i !== 1) pen.ball(g, P[0][0] + i * dd, base, rr, '#c3ccd3', .7);
        /* 내려오는 물결은 두 원자에 함께 닿는다 */
        P.forEach((p, i) => pen.line(g, Array.from({length: 70}, (_, j) => { const z = j / 69 * (base - py); return [p[0] + am * .8 * sin(TAU * (z / l + t * .9)), base - z]; }), i ? 'rgba(160,58,148,.24)' : 'rgba(35,96,196,.24)', small ? 1.6 : 2.4));
        P.forEach((p, i) => {
          pen.line(g, [p, [p[0] + u[0] * far, p[1] + u[1] * far]], i ? 'rgba(160,58,148,.2)' : 'rgba(35,96,196,.2)', small ? 1.4 : 2);
          pen.line(g, Array.from({length: 220}, (_, j) => { const z = j / 219 * far, y = am * sin(TAU * (z / l - t * .9)); return [p[0] + u[0] * z + v[0] * y, p[1] + u[1] * z + v[1] * y]; }), cols[i], small ? 2.2 : 3.6);
        });
        pen.line(g, [P[1], F], '#8b97a2', small ? 1.6 : 2.2, [5, 4]);
        pen.line(g, [P[0], F], 'rgba(217,100,12,.95)', small ? 5 : 8);
        P.forEach(p => pen.ball(g, p[0], p[1], rr, '#8f9daa'));
        g.restore();
        const mx = (P[0][0] + F[0]) / 2, my = (P[0][1] + F[1]) / 2, k = extra / l, say = ui.calc ? (ui.calc > 1 ? '0.125 nm = 한 파장' : '차이 = 한 파장') : ui.one ? `${num(k, 2)}파장` : `${num(diff(s), 3)} nm 더`;
        pen.chip(g, say, mx - (small ? 7 : 14), my - (small ? 10 : 12), fs, {al: P[0][0] - x0 > 110 ? 'right' : 'center', c: VOLTT, W: w});
        pen.span(g, P[0][0], base + rr + (small ? 5 : 10), P[1][0], base + rr + (small ? 5 : 10), MANY, small ? 1.8 : 2.4, 4);
        pen.text(g, ui.calc ? '0.25 nm' : small ? '0.217' : '0.217 nm', (P[0][0] + P[1][0]) / 2, base + rr + (small ? 13 : 26), small ? 12 : 15, {halo: 3, c: MANY, w: 600});
        if (ui.calc) pen.chip(g, '30°', P[1][0] + (small ? 24 : 40), base - (small ? 44 : 80), fs, {al: 'left', c: MANY, W: w});
        if (ui.one && !small) pen.chip(g, abs(k - 1) < .06 ? '마루끼리 나란해요' : '마루가 어긋나요', x0 + W - 12, py + 24, 15, {al: 'right', c: tone(k)});
      }
    },
  };

  /* ── 3. 금속박: 작은 결정이 제각각 누운 얇은 막 ── */
  const A0 = .405, bend = s => s.lam * sqrt(3) / A0, rad = s => 10 * tan(bend(s)), TOP = 1.16 * sqrt(11);
  let film = null;
  const grains = () => {
    if (film) return film;
    const f = r => M.ringProfile(r, 1) * r, hi = max(...Array.from({length: 400}, (_, i) => f(TOP * i / 399)));
    film = Array.from({length: 3600}, (_, i) => ({r: M.sample(f, 0, TOP, random, hi), a: (i * .618034 % 1) * TAU}));
    return film;
  };
  const tube = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 8), B = w - (small ? 8 : 28) - X, y = (A.y0 + h) / 2 + (small ? 2 : 6), Rs = min((h - A.y0) / 2 - (small ? 14 : 34), B * .27);
    return {X, B, y, Rs, sx: w - (small ? 10 : 36) - Rs, fx: X + B * (small ? .3 : .28), gx: X + (small ? 34 : 74), c: Rs * .97 / (.07 * sqrt(11))};
  };
  const foil = {
    k: '금속박', nick: '금속박을 지난 전자', s: {who: 0, lam: .05}, b: {who: 0, lam: .05}, act: 'lam', cols: '1.1fr 1fr 1.25fr',
    n: {
      who: {i: 1, at: [0, 0], n: '쏘는 것', opts: ['전자', 'X선'], c: FAST},
      lam: {i: 1, at: [0, 1], n: '파장', u: 'nm', d: 3, min: .03, max: .07, step: .002, x0: 0, c: WAVE},
      a: {at: [1, .5], n: '꺾이는 각도', u: '°', d: 1, c: C.orange, t: C.orangeT, f: s => bend(s) / RAD, e: () => '결정 속 원자 사이는 그대로'},
      R: {at: [2, .5], n: '첫 고리의 반지름', u: 'cm', d: 1, c: C.plum, f: rad, e: s => `형광판까지 10 cm × tan ${tint(C.orangeT, num(bend(s) / RAD, 1) + '°')}`},
    },
    l: [['who', 'a', '무엇을 쏘든 같아요'], ['lam', 'a', '길수록 크게 꺾여요'], ['a', 'R', '크게 꺾일수록']],
    claim({s, b}) {
      const n = s.who ? 'X선' : '전자', k = s.lam / b.lam;
      return abs(k - 1) < .005 ? `${n}의 첫 고리는<br>반지름 ${num(rad(s), 1)} cm예요` : `파장이 ${k > 1 ? '길어서' : '짧아서'} ${n}의 고리가<br>${num(rad(s), 1)} cm로 ${k > 1 ? '커졌어요' : '작아졌어요'}`;
    },
    enter(m, st) {
      const q = m.mem, ui = st.ui || {};
      q.t = q.t || 0;
      q.w ??= 0;
      q.v = 0;
      q.N = ui.zero || ui.ask ? (still && !ui.ask ? 2600 : 0) : max(q.N || 0, 1800);
    },
    touch(m, id) { if (id === 'who') m.mem.N = 0; },
    steps: [
      {
        k: '예상', h: '얇은 금속박에 전자를 쏘면<br>형광판에 무엇이 생길까요?', p: '같은 금속박에 X선을 쏘면 둥근 고리 무늬가 생겨요. X선은 파장이 아주 짧은 빛이에요.',
        s: {who: 0, lam: .05}, show: [], ui: {ask: 1}, ask: ['가운데 한 점만', 'X선 같은 고리', '고르게 퍼진 점'], ok: 1,
        a: {
          h: '전자도 X선과<br>똑같은 고리를 그려요', show: ['R'], ui: {half: 1, zero: 1}, enter: m => { m.mem.N = still ? 2600 : 0; },
          p: ['곧게 지나간 전자만 가운데에 모이고, 나머지는 고리 모양으로 꺾였어요. 톰슨이 1928년에 찍은 사진이에요.', '맞아요. 왼쪽은 X선, 오른쪽은 전자예요. 톰슨이 1928년에 찍은 사진과 같은 모양이에요.', '아무 데나 가지 않았어요. 왼쪽 X선의 고리와 오른쪽 전자의 고리가 이어져요.'],
        },
        go: '왜 고리일까요?',
      },
      {
        k: '왜 고리', h: '작은 결정이 제각각 누워 있어서<br>빙 둘러 꺾여요', p: '결정 하나는 정해진 각도로만 전자를 보내요. 금속박에는 온갖 방향으로 누운 결정이 있으니, 꺾인 전자들이 원뿔을 이루고 형광판에는 고리로 찍혀요.',
        s: {who: 0, lam: .05}, show: ['a', 'R'], lit: ['a', 'R'], ui: {cone: 1},
      },
      {
        k: '똑같은 크기', h: '파장이 같으면 X선이든 전자든<br>고리의 크기까지 같아요', p: '무엇을 쏘았는지는 상관없고 파장이 고리의 크기를 정해요. 그래서 전자에도 파장이 있다는 것을 알 수 있어요.',
        s: {who: 1, lam: .05}, act: 'who', lit: ['who', 'a', 'R'], ui: {half: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => foil.claim(m), p: '전자는 빠르게 쏠수록 파장이 짧아져요. 쏘는 것과 파장을 바꿔서 고리를 견주어 보세요.', s: {who: 0, lam: .064}, ui: {cone: 1, span: 1}},
      {
        k: '문제', tasks: [
          {
            h: '왼쪽 X선의 고리에<br>전자의 고리를 맞춰 보세요', p: 'X선의 파장은 몰라요. 전자의 파장을 바꿔서 고리의 크기를 맞추고 확인을 눌러 보세요.',
            s: {who: 0, lam: .04}, b: {lam: .04}, show: [], fix: ['who'], ui: {half: .06}, btn: '확인', ok: m => abs(m.s.lam - .06) < .0011, after: {cone: 1},
            yes: '맞았어요. 둘 다 0.060 nm예요', yp: '고리의 크기가 같으면 파장도 같아요. 이렇게 고리만 재어도 전자의 파장을 알 수 있어요.',
            no: ({s}) => (s.lam < .06 ? '전자의 고리가 더 작아요. 파장이 길수록 크게 꺾여요.' : '전자의 고리가 더 커요. 파장을 조금 줄여 보세요.'),
          },
          {
            h: '전자선이 바람개비를 돌렸어요.<br>전자의 어떤 성질일까요?', p: '공기를 빼낸 유리관 속이에요. 전자선은 바람개비의 위쪽 날개에 닿아요.',
            s: {who: 0, lam: .05}, show: [], keep: 1, lit: [], fix: 1, ui: {wheel: 1}, ask: ['알갱이의 성질', '물결의 성질'], ok: 0,
            yes: '맞았어요. 알갱이처럼 밀었어요', yp: '운동량을 가진 전자가 날개에 부딪혀 운동량을 넘겨줬어요. 전자는 무늬를 만들 때는 물결처럼, 부딪칠 때는 알갱이처럼 행동해요.',
            why: ['', '물결의 증거는 간섭이나 회절 무늬예요. 여기서는 무늬가 생겼나요, 아니면 부딪혔나요?'],
          },
          {
            h: '옳은 것만<br>고른 것은 무엇일까요?', p: 'ㄱ. 니켈 결정에서 튀어나온 전자는 특정한 각도에서 마루끼리 만났다.<br>ㄴ. 금속박을 지난 전자는 X선과 같은 모양의 고리를 그렸다.<br>ㄷ. 전자선을 맞은 바람개비가 도는 것은 전자의 파동성을 보여 준다.',
            s: {who: 0, lam: .05}, show: [], keep: 1, lit: [], fix: 1, ui: {three: 1}, after: {three: 2}, ask: ['ㄱ만', 'ㄱ, ㄴ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 1,
            yes: '맞았어요. ㄱ과 ㄴ이에요', yp: '간섭과 회절은 파동성, 부딪혀 운동량을 주는 것은 입자성이에요. 빛의 광전 효과가 입자성인 것과 헷갈리지 마세요.',
            why: ['ㄱ은 맞아요. 금속박의 고리도 회절 무늬예요.', '', '바람개비는 무늬를 만들지 않았어요. 무엇이 바람개비를 밀었을까요?', '바람개비는 무늬를 만들지 않았어요. 무엇이 바람개비를 밀었을까요?'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {ui} = m;
      q.t = (q.t || 0) + e;
      q.N = ui.ask ? 0 : min(3600, (q.N || 0) + 330 * e);
      q.v = ui.wheel || ui.three ? min(2.6, (q.v || 0) + e * 1.1) : 0;
      q.w = (q.w || 0) + (q.v || 0) * e;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, G = tube(m), {X, B, y, Rs, sx, fx, gx, c} = G, q = m.mem, fs = m.fs, t = q.t || 0, lab = small ? 13 : 15;
      room(g, w, h);
      if (ui.wheel) return wheel(g, m, X + B / 2, y, min(B * .92, small ? 360 : 640), min(h - A.y0 - (small ? 18 : 70), small ? 190 : 270), t, q.w || 0);
      if (ui.three) {
        /* 세 실험을 나란히 */
        const n = small ? 8 : 18, W = (B - n * 2) / 3, H = min(h - A.y0 - (small ? 40 : 110), W * 1.15), y0 = y - H / 2 - (small ? 8 : 6);
        ['ㄱ 니켈 결정', 'ㄴ 금속박', 'ㄷ 바람개비'].forEach((name, i) => {
          const a = X + i * (W + n), cx = a + W / 2, cy = y0 + H / 2, on = ui.three > 1;
          pen.box(g, a, y0, W, H, small ? 8 : 12, i === 1 ? NIGHT : 'rgba(255,255,255,.9)');
          g.save();
          g.beginPath();
          g.roundRect(a, y0, W, H, small ? 8 : 12);
          g.clip();
          if (i === 0) {
            const r = H * .72, cx0 = a + W * .2, cy0 = y0 + H * .86, p = Array.from({length: 76}, (_, j) => { const v = (12 + j) * RAD, k = r * M.surfCount(12 + j); return [cx0 + sin(v) * k, cy0 - cos(v) * k]; });
            pen.area(g, [[cx0, cy0], ...p], 'rgba(160,58,148,.16)');
            pen.line(g, p, C.plum, small ? 2 : 3);
            pen.arrow(g, cx0, y0 + H * .1, cx0, cy0 - (small ? 8 : 14), ELEC, small ? 3 : 5);
            for (let j = -2; j < 12; j++) pen.ball(g, cx0 + j * (small ? 11 : 19), cy0 + (small ? 4 : 7), small ? 5 : 8.5, '#9aa7b1');
          } else if (i === 1) spots(g, cx, cy, min(W, H) / 2 / TOP * .96, 2200, 0, TAU, small);
          else wheel(g, m, cx, cy, W * .96, H * .9, t, q.w || 0, 1);
          g.restore();
          pen.text(g, name, cx, y0 + H + (small ? 13 : 22), small ? 12.5 : 16, {halo: 0, c: C.ink, w: 600});
          if (on) pen.chip(g, i === 2 ? '입자성' : '파동성', cx, y0 - (small ? 4 : 18), small ? 12.5 : 16, {c: i === 2 ? C.blue : WAVE, W: w});
        });
        return;
      }
      const k = c * s.lam, ex = s.who && !ui.half, beam = ex ? 'rgba(125,87,194,.5)' : 'rgba(47,111,208,.24)';
      pen.line(g, [[gx, y], [fx, y]], beam, small ? 5 : 9);
      /* 꺾여 나가는 원뿔 */
      if (ui.cone) {
        const R1 = k * sqrt(3);
        pen.area(g, [[fx, y], [sx, y - R1], [sx, y + R1]], 'rgba(217,100,12,.13)');
        for (const z of [-1, 1]) pen.line(g, [[fx, y], [sx, y + z * R1]], 'rgba(217,100,12,.75)', small ? 1.8 : 2.6);
      }
      pen.line(g, [[fx, y], [sx - Rs, y]], beam, small ? 3 : 5);
      if (!still) for (let i = 0; i < 4; i++) {
        const z = (t * .8 + i / 4) % 1;
        if (ex) pen.line(g, Array.from({length: 13}, (_, j) => { const a = gx + (fx - gx) * z - (small ? 10 : 18) + j * (small ? 1.6 : 3); return [clamp(a, gx, fx), y + (small ? 2.5 : 4.5) * sin(j * 1.3)]; }), '#6a43b0', small ? 1.8 : 2.6);
        else pen.ball(g, mix(gx, fx - 4, z), y, small ? 3.6 : 6, ELEC);
      }
      gun(g, gx, y, small ? .5 : 1);
      if (!small) pen.text(g, ui.half ? '전자총' : s.who ? 'X선' : '전자총', gx - 40, y + 36, lab, {halo: 0, c: C.soft});
      /* 금속박 */
      const fh = small ? 40 : 74, fw = small ? 5 : 9, gold = g.createLinearGradient(0, y - fh, 0, y + fh);
      gold.addColorStop(0, '#e6bd4f');
      gold.addColorStop(.5, '#f7e19a');
      gold.addColorStop(1, '#c4942a');
      pen.box(g, fx - fw / 2, y - fh, fw, fh * 2, 2, gold);
      pen.text(g, small ? '금속박' : '얇은 금속박', fx, y + fh + (small ? 12 : 20), lab, {halo: 0, c: C.soft});
      /* 확대한 금속박: 제각각 누운 작은 결정 */
      if (ui.cone) {
        const r = small ? 26 : 52, bx = fx - (small ? 22 : 34), by = max(A.y0 + r + 2, y - fh - r - (small ? 2 : 6)), pts = [[-.45, -.4, .2], [.35, -.5, 1.1], [-.55, .35, 1.9], [.1, .05, .65], [.6, .3, 2.5], [.05, .65, 1.5]];
        pen.line(g, [[bx + r * .7, by + r * .7], [fx, y - 4]], 'rgba(125,87,0,.5)', 1.6);
        pen.dot(g, bx, by, r + 3, '#c4942a');
        pen.dot(g, bx, by, r, '#fff6d8');
        g.save();
        g.beginPath();
        g.arc(bx, by, r, 0, TAU);
        g.clip();
        for (const [a, b, d] of pts) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
          const n = r * .115, u = i * n, v = j * n;
          pen.dot(g, bx + a * r + u * cos(d) - v * sin(d), by + b * r + u * sin(d) + v * cos(d), r * .043, '#a87410');
        }
        g.restore();
      }
      /* 형광판 */
      g.save();
      g.shadowColor = 'rgba(60,45,10,.35)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 3;
      pen.dot(g, sx, y, Rs + (small ? 3 : 6), '#5d6b77');
      g.restore();
      pen.dot(g, sx, y, Rs, NIGHT);
      const N = q.N || 0;
      g.save();
      g.beginPath();
      g.arc(sx, y, Rs, 0, TAU);
      g.clip();
      if (ui.ask) pen.text(g, '?', sx, y, small ? 40 : 70, {halo: 0, c: `rgba(${GLOW},.85)`, w: 600});
      else if (ui.half) {
        g.save();
        g.beginPath();
        g.rect(sx - Rs, y - Rs, Rs, Rs * 2);
        g.clip();
        haze(g, sx, y, c * (ui.half === 1 ? s.lam : ui.half), Rs, 1);
        g.restore();
        spots(g, sx, y, k, N, -PI / 2, PI, small);
        pen.line(g, [[sx, y - Rs], [sx, y + Rs]], 'rgba(255,255,255,.55)', 1.4);
      } else if (s.who) haze(g, sx, y, k, Rs, min(1, N / 1500));
      else spots(g, sx, y, k, N, 0, TAU, small);
      if (ui.cone) ring(g, sx, y, k * sqrt(3), 'rgba(255,150,60,.9)', small ? 1.6 : 2.4);
      g.restore();
      if (ui.half) {
        pen.chip(g, 'X선', sx - Rs * .62, y + Rs * .74, fs, {c: '#6a43b0', W: w});
        pen.chip(g, '전자', sx + Rs * .62, y + Rs * .74, fs, {c: C.blue, W: w});
      }
      if (ui.span) { pen.line(g, [[sx, y], [sx + k * sqrt(3), y]], '#fff', small ? 2 : 3); pen.chip(g, `${num(rad(s), 1)} cm`, sx, y + Rs * .74, fs, {c: C.plum, W: w}); }
    },
  };
  /* 점으로 쌓이는 전자, 고르게 빛나는 X선 */
  const spots = (g, x, y, k, N, from, sweep, small) => {
    const P = grains(), z = small ? 1.6 : 2.2;
    g.fillStyle = `rgba(${GLOW},.8)`;
    for (let i = 0; i < min(N, P.length); i++) { const a = from + P[i].a / TAU * sweep; g.fillRect(x + cos(a) * P[i].r * k - z / 2, y + sin(a) * P[i].r * k - z / 2, z, z); }
  };
  const haze = (g, x, y, k, Rs, al) => {
    const R = k * TOP, s = g.createRadialGradient(x, y, 0, x, y, R);
    for (let i = 0; i <= 64; i++) s.addColorStop(i / 64, `rgba(214,196,255,${(clamp(M.ringProfile(i / 64 * TOP, 1) * .78, 0, 1) * al).toFixed(3)})`);
    pen.dot(g, x, y, min(R, Rs), s);
  };
  /* 진공 유리관 속 바람개비 */
  const wheel = (g, m, x, y, W, H, t, turn, mini) => {
    const small = m.small, s = mini ? H / 270 * .8 : H / 270, r = H * (mini ? .27 : .3), cy = y + (mini ? H * .06 : 0);
    if (!mini) {
      const c = g.createLinearGradient(0, y - H / 2, 0, y + H / 2);
      c.addColorStop(0, 'rgba(214,232,244,.95)');
      c.addColorStop(.3, 'rgba(246,251,254,.95)');
      c.addColorStop(1, 'rgba(196,218,232,.95)');
      pen.box(g, x - W / 2, y - H / 2, W, H, H * .42, '#9fb6c6');
      pen.box(g, x - W / 2 + 3, y - H / 2 + 3, W - 6, H - 6, H * .41, c);
      pen.line(g, [[x - W * .34, cy + r + 12 * s], [x + W * .34, cy + r + 12 * s]], '#7d8c98', 5 * s);
    }
    const y1 = cy - r * .72, x0 = x - W * (mini ? .46 : .36);
    pen.line(g, [[x0, y1], [x - r * .3, y1]], 'rgba(47,111,208,.24)', 16 * s);
    if (!mini) gun(g, x0 + 10 * s, y1, .8 * s);
    pen.line(g, [[x, cy], [x, cy + r + 12 * s]], '#7d8c98', 6 * s);
    for (let i = 0; i < 8; i++) {
      const a = turn + i * TAU / 8, u = cos(a), v = sin(a), n = r * .3, wd = r * .1;
      pen.line(g, [[x, cy], [x + u * r * .7, cy + v * r * .7]], '#8a98a4', 4 * s);
      pen.area(g, [[x + u * (r - n) - v * wd, cy + v * (r - n) + u * wd], [x + u * r - v * wd, cy + v * r + u * wd], [x + u * r + v * wd, cy + v * r - u * wd], [x + u * (r - n) + v * wd, cy + v * (r - n) - u * wd]], i % 2 ? '#e0a03a' : '#c9792a');
    }
    pen.dot(g, x, cy, r * .13, '#5d6b77');
    for (let i = 0; i < (mini ? 3 : 6); i++) { const z = (t * 1.1 + i / (mini ? 3 : 6)) % 1; pen.ball(g, mix(x0 + 12 * s, x - r * .5, z), y1 + (i % 3 - 1) * 6 * s, max(2.6, 7 * s), ELEC); }
    if (!mini) {
      const R = r + (small ? 10 : 20);
      ring(g, x, cy, R, C.plum, small ? 3 : 5, -1.1, .1);
      const a = .1, px = x + cos(a) * R, py = cy + sin(a) * R, q = small ? 7 : 12;
      pen.area(g, [[px - sin(a) * q * 1.3, py + cos(a) * q * 1.3], [px + cos(a) * q, py + sin(a) * q], [px - cos(a) * q, py - sin(a) * q]], C.plum);
      if (!small) pen.text(g, '전자선', x0 + W * .13, y1 - 26 * s, 15, {c: C.blue, w: 600, hc: 'rgba(246,251,254,.95)'});
    }
  };

  Flow.add('III2-08', {parts: [slit, crystal, foil]});
})();
