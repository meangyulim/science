/* X43-01 페르마의 원리: ① 모래에서는 빨리, 물에서는 느리게 가는 구조 요원 ② 모든 길의 시간이 같은 렌즈, 뜨거운 땅, 휜 거울. 계산은 X43-01-model.js
   사람은 크게 그렸고 해변의 길이는 모두 같은 비율이다. 물에서 1초에 2 m 는 셈이 쉬운 빠르기(실제 선수의 빠르기쯤) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X43_01;
  const {min, max, abs, round, floor, hypot, PI, sin, cos, atan2, sqrt} = Math;
  const WAY = C.green, SAND = C.orange, SANDT = C.orangeT, SEA = C.blue, TIME = C.plum, VEL = '#1d6f8f', GREY = '#76838f', LIT = '#e09a12';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const card = (g, x, y, w, h, r = 12, c = '#fdfefe') => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  /* 흰 테를 두른 길 */
  const trail = (g, P, c, w, dash) => { pen.line(g, P, 'rgba(255,255,255,.85)', w + 3); pen.line(g, P, c, w, dash); };

  /* ══ 1. 구조 요원 ══ */
  const V1 = 6, R = s => M.rescue(s.x, V1, s.v2), ONE = {x: 36, v2: 2};
  /* 해변과 오른쪽 계기판의 자리. wide 이면 계기판 없이 */
  const beach = (m, pw = m.small ? 118 : 262) => {
    const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), bot = h - (small ? 7 : 24), gap = small ? 7 : 16, W = x1 - x0 - (pw ? pw + gap : 0), H = bot - top, k = min((W - (small ? 26 : 70)) / M.DX, (H - (small ? 48 : 104)) / (M.A + M.B));
    const ox = x0 + (W - M.DX * k) / 2, oy = top + (H - (M.A + M.B) * k) / 2 + M.A * k + (small ? 7 : 7);
    return {k, x0, top, W, H, bot, X: v => ox + v * k, Y: v => oy + v * k, b: {x: x0, y: top, w: W, h: H}, q: {x: x1 - pw, y: top, w: pw, h: H}, z: small ? .66 : 1.2, r: small ? 12 : 16, px: small ? 13 : 16};
  };
  const kept = {};
  const shore = (g, m, V, glass = 0) => {
    const q = min(2, window.devicePixelRatio || 1), {b} = V, K = [b.w, b.h, V.k, q].map(v => v.toFixed(2)).join();
    if (kept.K !== K) {
      const make = (top, low, sea) => {
        const c = document.createElement('canvas'), o = c.getContext('2d'); c.width = round(b.w * q); c.height = round(b.h * q); o.setTransform(q, 0, 0, q, 0, 0); const y = V.Y(0) - b.y;
        pen.fade(o, 0, 0, b.w, y, ...top); pen.fade(o, 0, y, b.w, b.h - y, ...low); let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
        if (sea) {
          for (let i = 0; i < b.w * y / 260; i++) pen.dot(o, rnd() * b.w, rnd() * (y - 9), .6 + rnd() * .9, rnd() > .5 ? 'rgba(160,120,60,.35)' : 'rgba(255,255,255,.6)');
          pen.fade(o, 0, y - 9 * V.z, b.w, 9 * V.z, 'rgba(196,158,98,0)', 'rgba(176,138,84,.55)');
          /* 파라솔 둘 */
          for (const [x, yy, r, c1] of [[.37, .3, 4.1, '#d9564a'], [.9, .34, 3.3, '#4b7fc4']]) { const X = b.w * x, Y = y * yy + 4, r1 = r * V.k; pen.dot(o, X + r1 * .25, Y + r1 * .3, r1, 'rgba(90,60,20,.16)'); for (let i = 0; i < 8; i++) pen.area(o, [[X, Y], [X + r1 * cos(i * PI / 4), Y + r1 * sin(i * PI / 4)], [X + r1 * cos((i + .5) * PI / 4) * 1.03, Y + r1 * sin((i + .5) * PI / 4) * 1.03], [X + r1 * cos((i + 1) * PI / 4), Y + r1 * sin((i + 1) * PI / 4)]], i % 2 ? '#fff6ea' : c1); pen.dot(o, X, Y, 1.6, '#fff'); }
        } else { pen.line(o, [[0, y], [b.w, y]], '#7ba0c0', 2); pen.area(o, [[b.w * .08, b.h], [b.w * .2, b.h], [b.w * .44, y], [b.w * .32, y]], 'rgba(255,255,255,.2)'); }
        return c;
      };
      kept.K = K; kept.s = make(['#f6e8c9', '#eed9ab'], ['#a9d2ee', '#5f9fd2'], 1); kept.g = make(['#f7fafc', '#eef4f8'], ['#cfe0ee', '#a9c5dd'], 0);
    }
    g.save(); g.shadowColor = 'rgba(40,50,70,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, V.r, '#dfe8ee'); g.restore();
    clip(g, b.x, b.y, b.w, b.h, V.r, () => {
      if (glass < 1) {
        g.drawImage(kept.s, b.x, b.y, b.w, b.h); const t = still ? .8 : m.t, y = V.Y(0);
        /* 물가의 거품과 잔물결 */
        const foam = d => Array.from({length: 41}, (_, i) => { const x = b.x + b.w * i / 40; return [x, y + d + (sin(i * .9 + t * 1.1) + sin(i * .37 - t * .8)) * 2.2 * V.z]; }); pen.line(g, foam(1), 'rgba(255,255,255,.95)', 4 * V.z); pen.line(g, foam(8 * V.z), 'rgba(255,255,255,.45)', 2 * V.z);
        for (let i = 0; i < 14; i++) { const x = b.x + ((i * 97.3 + t * 5) % (b.w + 30)) - 15, yy = y + 24 * V.z + (i * 53.7) % max(20, b.bot || b.y + b.h - y - 34 * V.z); pen.line(g, [[x - 9 * V.z, yy], [x - 3 * V.z, yy - 3 * V.z], [x + 3 * V.z, yy], [x + 9 * V.z, yy - 3 * V.z]], 'rgba(255,255,255,.42)', 1.6); }
      }
      if (glass > 0) { g.save(); g.globalAlpha *= glass; g.drawImage(kept.g, b.x, b.y, b.w, b.h); g.restore(); }
    });
  };
  /* 모래 위를 달리는 사람. (x, y) 는 발 */
  const runner = (g, x, y, z, ph, c = '#d8392b', on = 1) => {
    const s = sin(ph) * (on ? 1 : 0), L = (a, c1, w) => pen.line(g, a.map(q => [x + q[0] * z, y + q[1] * z]), c1, w * z); g.save(); g.beginPath(); g.ellipse(x, y + 1, 11 * z, 3.6 * z, 0, 0, 7); g.fillStyle = 'rgba(90,60,20,.22)'; g.fill(); g.restore();
    L([[0, -15], [-4 * s - 1, -8], [-8 * s - (on ? 3 * abs(s) : 2), -(s > 0 ? 3 * s : 0)]], '#e0a77c', 4.2); L([[0, -15], [4 * s + 1, -8], [8 * s + 2, -(s < 0 ? -3 * s : 0)]], '#efbd94', 4.2); L([[-.5, -17], [.5, -15]], c, 8.5); L([[0, -17], [1.5, -28]], c === '#d8392b' ? '#fff3df' : '#fff', 8); L([[0, -18], [1.5, -27]], c, 6.4);
    L([[1.5, -27], [6 * s + 2, -22], [9 * s + 4, -25]], '#efbd94', 3.4); L([[1.5, -27], [-6 * s + 1, -22], [-9 * s + 3, -24]], '#e0a77c', 3.4); pen.dot(g, x + 3 * z, y - 35 * z, 5.6 * z, '#efbd94'); g.beginPath(); g.arc(x + 2.4 * z, y - 36.4 * z, 5.8 * z, PI * .9, PI * 1.95); g.fillStyle = '#4b3526'; g.fill();
  };
  /* 물에서 헤엄치는 사람 */
  const swim = (g, x, y, z, ph, c = '#d8392b') => {
    const a = ph * 1; g.save(); g.beginPath(); g.ellipse(x - 3 * z, y + 2 * z, 15 * z, 5 * z, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.restore(); pen.line(g, [[x - 12 * z, y + 1 * z], [x + 1 * z, y - 1 * z]], c, 6 * z);
    pen.line(g, [[x, y - 2 * z], [x + 9 * z * cos(a), y - 3 * z - 9 * z * abs(sin(a))]], '#efbd94', 3.6 * z); pen.dot(g, x + 5 * z, y - 5 * z, 5.4 * z, '#efbd94'); g.beginPath(); g.arc(x + 4.4 * z, y - 6.4 * z, 5.6 * z, PI * .9, PI * 1.95); g.fillStyle = '#4b3526'; g.fill();
  };
  /* 물에 빠진 사람: 튜브를 잡고 손을 흔든다 */
  const lost = (g, V, t) => {
    const z = V.z, x = V.X(M.DX), y = V.Y(M.B) + (still ? 0 : sin(t * 2) * 1.6 * z), a = still ? .5 : sin(t * 5) * .5; g.save(); g.beginPath(); g.ellipse(x, y + 4 * z, 17 * z, 7 * z, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.restore();
    pen.line(g, [[x - 3 * z, y], [x - (7 + 3 * a) * z, y - 20 * z]], '#efbd94', 3.8 * z); pen.line(g, [[x + 3 * z, y], [x + (7 - 3 * a) * z, y - 20 * z]], '#efbd94', 3.8 * z); pen.dot(g, x, y - 8 * z, 6.2 * z, '#efbd94'); g.beginPath(); g.arc(x, y - 9.6 * z, 6.3 * z, PI * .98, PI * 2.02); g.fillStyle = '#8a4f22'; g.fill(); pen.line(g, [[x - 11 * z, y + 2 * z], [x + 11 * z, y + 2 * z]], '#f2c230', 7.5 * z);
  };
  const road = (V, x) => [[V.X(0), V.Y(-M.A)], [V.X(x), V.Y(0)], [V.X(M.DX), V.Y(M.B)]];
  const two = (g, V, x, o = {}) => { const P = road(V, x), w = (o.w || 4.5) * (V.z < 1 ? .72 : 1); g.save(); g.globalAlpha *= o.a ?? 1; trail(g, [P[0], P[1]], o.c || SAND, w, o.dash); trail(g, [P[1], P[2]], o.c2 || o.c || SEA, w, o.dash); g.restore(); };
  /* 떠난 지 t 초 뒤의 자리 */
  const spot = (x, t, v2 = 2, v1 = V1) => { const r = M.rescue(x, v1, v2); if (t <= r.t1) { const f = t / r.t1; return {x: x * f, y: -M.A * (1 - f), sea: 0}; } const f = min(1, (t - r.t1) / r.t2); return {x: mix(x, M.DX, f), y: M.B * f, sea: 1, end: f >= 1}; };
  const hero = (g, V, p, t, c, z = 1) => { const x = V.X(p.x), y = V.Y(p.y); if (p.sea) swim(g, x, y, V.z * z, still ? .9 : t * 5, c); else runner(g, x, y, V.z * z, still ? 1 : t * 11, c, p.x > .01); };
  const names = (g, m, V, a = '모래: 1초에 6 m', b = `물: 1초에 ${trim(m.s.v2)} m`) => {
    const {small, fs} = m, d = small ? 9 : 16; const f = v => (small ? v.replace(': 1초에', '').replace(/ m$/, ' m/s') : v); pen.text(g, f(a), V.b.x + V.b.w - d, V.b.y + d + 6, fs, {al: 'right', c: SANDT, w: 600, halo: 3}); pen.text(g, f(b), V.b.x + d, V.b.y + V.b.h - d - 5, fs, {al: 'left', c: '#163f86', w: 600, halo: 3});
  };
  const quick = (g, m, V, n) => pen.text(g, `${n}배 빠르게`, V.b.x + (m.small ? 9 : 16), V.b.y + V.b.h - (m.small ? 32 : 46), m.small ? 13 : 15, {al: 'left', c: '#3d5a78', halo: 3});
  const gate = (g, V, x, c = WAY) => { pen.dot(g, V.X(x), V.Y(0), 7 * (V.z < 1 ? .75 : 1), '#fff'); pen.dot(g, V.X(x), V.Y(0), 4.8 * (V.z < 1 ? .75 : 1), c); };
  /* 걸린 시간의 곡선. o.parts 이면 두 몫도, o.seen 이면 가 본 곳만 */
  const dial = (g, m, V, s, o = {}) => {
    const {small} = m, b = V.q, px = small ? 13 : 15, L = small ? 10 : 22, top = b.y + (small ? 52 : 88), bot = b.y + b.h - (small ? 32 : 52), lo = o.parts ? 0 : M.rescue(M.best(V1, s.v2), V1, s.v2).t, hi = max(M.rescue(0, V1, s.v2).t, M.rescue(M.DX, V1, s.v2).t), a = o.parts ? 0 : lo - (hi - lo) * .12, X = v => b.x + L + (b.w - L * 2) * v / M.DX, Y = v => bot - (bot - top) * (v - a) / (hi - a);
    card(g, b.x, b.y, b.w, b.h); pen.text(g, o.name || (small ? '걸린 시간' : '걸리는 시간'), b.x + b.w / 2, b.y + (small ? 12 : 22), px, {halo: 0, c: C.soft, w: 600}); if (o.big !== 0) pen.text(g, `${num(M.rescue(s.x, V1, s.v2).t, o.d ?? 1)}초`, b.x + b.w / 2, b.y + (small ? 32 : 54), small ? 18 : 28, {halo: 0, c: TIME, w: 700});
    pen.line(g, [[b.x + L - 3, bot], [b.x + b.w - L + 3, bot]], '#8b97a2', 1.8); pen.text(g, small ? '들어간 자리' : '물에 들어가는 자리 (m)', b.x + b.w / 2, b.y + b.h - (small ? 8 : 15), small ? 13 : 14, {halo: 0, c: WAY, w: 600});
    if (!small) for (const v of [0, 20, 40]) pen.text(g, `${v}`, X(v), bot + 15, 13, {halo: 0, c: C.soft});
    const cv = (f, c, w) => pen.line(g, Array.from({length: 89}, (_, i) => [X(i / 2), Y(f(M.rescue(i / 2, V1, s.v2)))]), c, w);
    if (o.parts) { cv(r => r.t1, SAND, small ? 2.4 : 3.4); cv(r => r.t2, SEA, small ? 2.4 : 3.4); }
    if (o.seen) { for (let i = 0; i < 88; i++) if (o.seen[i] && o.seen[i + 1]) pen.line(g, [[X(i / 2), Y(M.rescue(i / 2, V1, s.v2).t)], [X(i / 2 + .5), Y(M.rescue(i / 2 + .5, V1, s.v2).t)]], TIME, small ? 3 : 4.4); } else if (o.curve !== 0) cv(r => r.t, TIME, small ? 3 : 4.4);
    return {X, Y, bot, top, b, px, hi, lo};
  };
  const pin = (g, D, x, t, c, small) => { pen.line(g, [[D.X(x), D.Y(t)], [D.X(x), D.bot]], c, 1.3, [4, 4]); pen.dot(g, D.X(x), D.Y(t), small ? 5.5 : 8, '#fff'); pen.dot(g, D.X(x), D.Y(t), small ? 4 : 6, c); };
  const THREE = [[M.straight(), '#3d6fb8', '①'], [36, '#d8392b', '②'], [M.DX, '#7a5aa8', '③']];

  const guard = {
    k: '구조 요원', nick: '구조 요원의 길', s: {...ONE}, b: {...ONE}, act: 'x', cols: '1.1fr 1.1fr 1.05fr',
    n: {
      x: {i: 1, at: [0, 0], n: '물에 들어가는 자리', u: 'm', d: 1, min: 0, max: 44, step: .5, c: WAY},
      v2: {i: 1, at: [0, 1], n: '물에서 1초에 가는 거리', u: 'm', d: 1, min: 1, max: 6, step: .5, c: VEL},
      t1: {at: [1, 0], n: '모래에서 걸린 시간', u: '초', d: 1, c: SAND, t: SANDT, f: s => R(s).t1, lo: () => 0, e: s => `${tint(WAY, num(R(s).L1, 1) + ' m')} ÷ 6`},
      t2: {at: [1, 1], n: '물에서 걸린 시간', u: '초', d: 1, c: SEA, f: s => R(s).t2, lo: () => 0, e: s => `${tint(WAY, num(R(s).L2, 1) + ' m')} ÷ ${tint(VEL, trim(s.v2))}`},
      t: {at: [2, .5], n: '모두 걸린 시간', u: '초', d: 1, c: TIME, f: s => R(s).t, lo: s => M.rescue(M.best(V1, s.v2), V1, s.v2).t * .9, e: s => `${tint(SANDT, num(R(s).t1, 1))} + ${tint(SEA, num(R(s).t2, 1))}`},
    },
    l: [['x', 't1', '멀리 달릴수록 길어요'], ['x', 't2'], ['v2', 't2', '느릴수록 오래 걸려요'], ['t1', 't'], ['t2', 't']],
    steps: [
      {
        k: '예상', h: '어느 길로 가야<br>가장 먼저 닿을까요?', p: '구조 요원은 모래에서 1초에 6 m를 달리고, 물에서는 1초에 2 m를 헤엄쳐요. 셈이 쉬운 수로 정했어요. ①은 곧은 길, ③은 물길이 가장 짧은 길이에요.',
        s: {...ONE}, show: [], lit: [], fix: 1, ui: {race: 1}, ask: ['① 곧은 길', '② 그 사이', '③ 물길이 짧은 길'],
        a: {h: '사이로 간 ②가<br>19.5초로 가장 빨라요', show: ['t'], ui: {race: 2}, p: ['①은 거리가 가장 짧지만 느린 물에서 오래 헤엄쳐서 22.2초나 걸려요. 가장 짧은 길과 가장 빠른 길은 달라요.', '맞아요. ①은 물에서 오래 헤엄치고, ③은 모래를 너무 멀리 돌아가요. 가장 빠른 길은 그 사이에 있어요.', '③은 물길이 가장 짧지만 모래를 너무 멀리 돌아가서 20.1초가 걸려요. 아깝게 늦어요.']},
        go: '직접 찾아볼까요?',
      },
      {
        k: '찾기', h: '들어가는 자리를 끌어<br>가장 빠른 길을 찾아보세요', p: '물가의 초록 손잡이를 좌우로 끌어 보세요. 가 본 자리마다 걸린 시간이 오른쪽에 그려져요. 19.5초가 되면 성공이에요.',
        s: {x: 12, v2: 2}, jump: 1, b: {x: 12, v2: 2}, show: [], lit: ['x'], fix: ['v2'], ui: {hunt: 1}, need: m => m.mem.own && R(m.s).t < 19.56,
        a: {h: '19.5초보다 빠른 자리는<br>없어요', p: '물에 들어가는 자리만 바꿨는데 시간은 골짜기 모양으로 달라져요. 바닥은 36 m 근처예요.', show: ['t'], ui: {hunt: 2}},
      },
      {
        k: '두 시간', h: '모래를 더 달리면<br>물에서 덜 헤엄쳐요', p: '오른쪽으로 갈수록 모래에서 쓰는 시간은 늘고 물에서 쓰는 시간은 줄어요. 둘을 더한 보라색 곡선은 36 m에서 바닥이 돼요. 6.5초와 13초를 더해 19.5초예요.',
        s: {...ONE}, show: ['t1', 't2', 't'], fix: 1, ui: {duo: 1},
      },
      {
        k: '1 m 옮기기', h: '바닥에서는 번 시간과<br>더 쓴 시간이 같아요', p: '들어가는 자리를 1 m 옮기면 모래 길은 sin θ₁만큼 길어지고 물길은 sin θ₂만큼 짧아져요. 빠르기로 나누면 둘 다 0.15초예요. 그래서 시간이 더 줄지 않아요.',
        s: {...ONE}, show: ['t1', 't2', 't'], lit: ['x', 't1', 't2'], fix: 1, ui: {nudge: 1},
      },
      {
        k: '합치기', h: '빛이 유리에서 꺾이는 것도<br>가장 빠른 길이에요', p: '물에서 1초에 4 m를 간다면 빠르기가 공기와 유리 속의 빛처럼 3 : 2예요. 가장 빠른 길에서 <b>sin θ₁/v₁ = sin θ₂/v₂</b>이고, v = c/n을 넣으면 스넬 법칙이 돼요.',
        s: {x: 26.5, v2: 4}, b: {...ONE}, fix: 1, ui: {glass: 1},
      },
      {
        k: '바닥', h: '바닥에서는 이웃한 길들이<br>거의 함께 도착해요', p: '4 m나 빗나가도 0.15초 안에 모두 닿아요. 비탈에서는 2초에 걸쳐 흩어져요. 빛의 물결도 박자가 맞는 길들만 서로 더해져 남아요. 그 길이 우리가 보는 빛줄기예요.',
        s: {...ONE}, show: ['t1', 't2', 't'], lit: ['x', 't'], fix: 1, ui: {floor: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const r = R(s), b = M.best(V1, s.v2); return abs(s.x - b) < .6 ? `가장 빠른 길이에요<br>${num(r.t, 1)}초 걸려요` : `${s.x < b ? '모래를 더 달리면' : '물에 더 일찍 들어가면'}<br>더 빨라져요`; }, p: '자리와 물에서의 빠르기를 바꿔 보세요. 6 m로 맞추면 모래와 똑같아져서 곧은 길이 가장 빨라요. <b>dt/dx = sin θ₁/v₁ − sin θ₂/v₂ = 0</b>',
        s: {x: 20, v2: 2}, b: {...ONE}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '오리발을 신었어요.<br>어디로 들어가야 할까요?', p: '이제 물에서 1초에 3 m를 가요. 들어가는 자리를 정하고 출발시켜 보세요. 오른쪽의 두 sin 값을 살펴보면 계산으로도 맞출 수 있어요.',
            s: {x: 40, v2: 3}, b: {x: 40, v2: 3}, act: 'x', show: [], fix: ['v2'], ui: {aim: 1}, btn: '출발', throw: m => { m.ui.aim = 2; m.mem.c = 0; return 3.4; }, after: {aim: 3},
            ok: m => abs(m.s.x - 31.5) < 1.1, yes: '맞았어요. 약 31.5 m예요', yp: '빠르기가 6과 3이니 sin θ₁이 sin θ₂의 2배가 되는 자리예요. 0.90과 0.45로 딱 2배예요. 헤엄이 빨라지면 물에 더 일찍 들어가도 돼요.',
            no: m => { m.ui.aim = 1; const r = R(m.s); return `sin θ₁이 sin θ₂의 ${num(r.s1 / max(.01, r.s2), 1)}배예요. 빠르기는 몇 배인지 견주어 보세요.`; },
          },
          {
            h: '1 m 더 오른쪽으로 가면<br>시간은 어떻게 될까요?', p: '20 m 자리에서 sin θ₁ = 0.80, sin θ₂ = 0.70이에요. 모래에서는 1초에 6 m, 물에서는 1초에 2 m를 가요.',
            s: {x: 20, v2: 2}, b: {x: 20, v2: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {step: 1}, after: {step: 2}, then: m => { m.t = 0; }, ask: ['약 0.1초 늘어난다', '약 0.2초 줄어든다', '변하지 않는다'], ok: 1,
            yes: '맞았어요. 약 0.2초 줄어요', yp: 'dt/dx = 0.80/6 − 0.70/2 = 0.13 − 0.35 = −0.22예요. 1 m마다 약 0.2초씩 빨라지니 아직 더 가야 해요.',
            why: ['모래에서 더 쓰는 시간만 센 것이에요. 물길은 얼마나 짧아지나요?', '', '두 시간이 꼭 같아지는 곳은 바닥뿐이에요. 0.80/6과 0.70/2를 견주어 보세요.'],
          },
          {
            h: '모래에서 아주 빨리 달리면<br>물에서는 어떻게 갈까요?', p: '자동차를 타고 모래를 달린다고 생각해 보세요. 가장 빠른 길에서 물길은 어느 쪽으로 향할까요?',
            s: {...ONE}, b: {...ONE}, show: [], lit: [], keep: 1, fix: 1, ui: {limit: 1}, after: {limit: 2}, then: m => { m.t = 0; }, ask: ['물가에 거의 수직으로', '지금과 같은 각도로', '더 비스듬하게'], ok: 0,
            yes: '맞았어요. 거의 수직이에요', yp: 'sin θ₂ = (v₂/v₁) sin θ₁이라 v₁이 아주 커지면 θ₂는 0에 가까워져요. 굴절률이 아주 큰 물질에 들어간 빛도 이렇게 거의 곧장 들어가요.',
            why: ['', '각도의 비는 빠르기의 비를 따라요. 한쪽만 빨라지면 비도 달라져요.', '비스듬하면 느린 물에서 더 오래 헤엄쳐야 해요. 모래를 달리는 시간은 이제 거의 들지 않아요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {c: 0, own: 0, seen: []}; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; if (m.ui.hunt && m.mem.own && m.mem.seen) m.mem.seen[round(m.s.x * 2)] = 1; },
    knobs(m) { if (!(m.ui.hunt === 1 || m.ui.free || m.ui.aim === 1)) return []; const V = beach(m); return [{id: 'x', x: V.X(m.s.x), y: V.Y(0), r: 40}]; },
    pull(m, id, x) { const V = beach(m), a = m.s.x, v = clamp(round((x - V.X(0)) / V.k * 2) / 2, 0, 44); if (m.mem.seen) for (let i = min(a, v) * 2; i <= max(a, v) * 2; i++) m.mem.seen[round(i)] = 1; m.set({x: v}, 'x'); m.mem.own = 1; },

    /* 법선과 두 각 */
    angles(g, m, V, x, v2, o = {}) {
      const {small} = m, r = M.rescue(x, V1, v2), X = V.X(x), Y = V.Y(0), L = small ? 34 : 64, q = small ? 22 : 40, a1 = Math.asin(r.s1), a2 = Math.asin(r.s2); pen.line(g, [[X, Y - L], [X, Y + L]], 'rgba(60,72,84,.75)', 1.6, [5, 4]);
      const arc = (a, b, c) => { g.beginPath(); g.arc(X, Y, q, a, b); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); }; if (a1 > .05) arc(-PI / 2 - a1, -PI / 2, SANDT); if (a2 > .05) arc(PI / 2 - a2, PI / 2, SEA);
      if (o.t !== 0) { const z = q + (small ? 11 : 17); pen.text(g, 'θ₁', X - z * sin(min(a1 / 2, .6)) - 2, Y - z * cos(a1 / 2), small ? 14 : 18, {c: SANDT, w: 700}); pen.text(g, 'θ₂', X - (small ? 11 : 16), Y + q - (small ? 1 : 4), small ? 14 : 18, {c: SEA, w: 700}); }
    },
    /* 두 값을 견주는 기둥 */
    pair(g, m, V, a, b, hi, o = {}) {
      const {small} = m, q = V.q, y1 = q.y + q.h - (small ? 32 : 58), y0 = q.y + (small ? 50 : 92), H = y1 - y0, px = small ? 13 : 17, w = q.w * .25; card(g, q.x, q.y, q.w, q.h); pen.text(g, o.name, q.x + q.w / 2, q.y + (small ? 13 : 24), small ? 13 : 15, {halo: 0, c: C.soft, w: 600});
      [[.29, a, SAND, SANDT, o.a], [.71, b, SEA, SEA, o.b]].forEach(([f, v, c, t, nm]) => { const X = q.x + q.w * f, h = H * min(1, v / hi); pen.box(g, X - w / 2, y1 - h, w, h, 3, c); pen.text(g, num(v, o.d ?? 2), X, y1 - h - (small ? 11 : 17), small ? 15 : 21, {halo: 3, c: t, w: 700}); pen.text(g, nm, X, y1 + (small ? 15 : 24), px, {halo: 0, c: t, w: 600}); }); pen.line(g, [[q.x + 10, y1], [q.x + q.w - 10, y1]], '#8b97a2', 1.8);
      if (o.same && abs(a - b) < .002) { const y = y1 - H * a / hi; pen.line(g, [[q.x + q.w * .29 + w / 2, y], [q.x + q.w * .71 - w / 2, y]], TIME, small ? 2 : 3, [5, 4]); }
    },
    draw(g, w, h, m) {
      const {ui, s, small, fs, mem} = m, t = m.t, c = mem.c || 0, V = beach(m, ui.nudge ? (small ? 158 : 340) : undefined), r = R(s); g.clearRect(0, 0, w, h);
      if (ui.race) {
        shore(g, m, V); names(g, m, V); const done = ui.race === 2, z = 4, T = 22.2 / z + 2.6, u = still ? 99 : done ? t % T : 0, tm = u * z;
        for (const [x, col] of THREE) two(g, V, x, {c: col, a: .6, w: 3.4, dash: done ? undefined : [9, 6]}); lost(g, V, t);
        THREE.forEach(([x, col, n], i) => { const X = V.X(x) + (i === 2 ? -V.r * .2 : 0), Y = V.Y(0); pen.dot(g, X, Y, small ? 9 : 13, '#fff'); pen.text(g, n, X, Y + .5, small ? 15 : 21, {halo: 0, c: col, w: 700}); });
        if (done) THREE.forEach(([x, col]) => { const p = spot(x, tm); if (!p.end) hero(g, V, p, t, col); });
        else {
          hero(g, V, spot(36, 0), 0, '#d8392b');
          /* 1초에 가는 거리를 자로 */
          const f = still ? 1 : min(1, (t % 2) / 1), sh = (a, y, L, col, f1) => { pen.span(g, V.X(a), V.Y(y), V.X(a + L), V.Y(y), col, small ? 2 : 2.6, small ? 4 : 6); pen.text(g, '1초', V.X(a + L / 2), V.Y(y) + (small ? 11 : 16), small ? 13 : 15, {c: col, w: 600}); f1(V.X(a + L * f), V.Y(y) - (small ? 2 : 4)); };
          sh(25, -9.4, 6, SANDT, (x, y) => runner(g, x, y, V.z * .8, t * 11, '#d8392b', f < 1 && !still)); sh(5, 11.5, 2, SEA, (x, y) => swim(g, x, y - 2, V.z * .8, still ? .9 : t * 5));
        }
        const q = V.q, rh = (q.h - (small ? 44 : 92)) / 3; card(g, q.x, q.y, q.w, q.h); pen.text(g, done && !still ? (small ? '4배 빠르게' : '4배 빠르게 본 경주') : '걸린 시간', q.x + q.w / 2, q.y + (small ? 15 : 26), small ? 13 : 15, {halo: 0, c: C.soft, w: 600});
        THREE.forEach(([x, col, n], i) => { const y = q.y + (small ? 30 : 52) + rh * (i + .5), R1 = M.rescue(x).t, end = done && tm >= R1, v = done ? min(tm, R1) : 0; if (end && i === 1) pen.box(g, q.x + 7, y - rh * .42, q.w - 14, rh * .84, 8, '#fbe9e6'); pen.text(g, n, q.x + (small ? 20 : 44), y, small ? 17 : 26, {halo: 0, c: col, w: 700}); pen.text(g, done ? `${num(v, 1)}초` : '?', q.x + q.w - (small ? 12 : 34), y, small ? 17 : 28, {al: 'right', halo: 0, c: end ? col : C.mute, w: 700}); });
        return;
      }
      if (ui.hunt) {
        const own = mem.own || ui.hunt === 2; shore(g, m, V); names(g, m, V); two(g, V, s.x); lost(g, V, t); const T = r.t / 5 + 1, p = spot(s.x, still ? r.t1 * .55 : (t % T) * 5); if (!p.end) hero(g, V, p, t, '#d8392b'); if (!still) quick(g, m, V, 5);
        const D = dial(g, m, V, s, {curve: ui.hunt === 2 ? 1 : 0, seen: ui.hunt === 2 ? null : mem.seen || [], d: 2}); pin(g, D, s.x, r.t, WAY, small); for (const k of this.knobs(m)) pen.knob(g, k.x, k.y, WAY, 'x', m.hot === 'x' || m.hold === 'x', small ? 11 : 14); if (ui.hunt === 2) gate(g, V, s.x);
        if (!own && !small) pen.chip(g, '좌우로 끌기', V.X(s.x), V.Y(0) - 34, fs, {c: WAY}); return;
      }
      if (ui.duo) {
        const x = still ? 36 : key(t, [[0, 36], [1, 36], [3, 8], [3.8, 8], [6, 36], [8.4, 36]]), q = M.rescue(x, V1, s.v2); shore(g, m, V); names(g, m, V); two(g, V, x); hero(g, V, spot(x, 0), 0, '#d8392b'); lost(g, V, t); gate(g, V, x);
        const D = dial(g, m, V, {x, v2: s.v2}, {parts: 1}); pin(g, D, x, q.t, TIME, small); for (const [v, cc] of [[q.t1, SAND], [q.t2, SEA]]) { pen.dot(g, D.X(x), D.Y(v), small ? 4.4 : 6.5, '#fff'); pen.dot(g, D.X(x), D.Y(v), small ? 3 : 4.6, cc); }
        pen.chip(g, `${num(q.t2, 1)}초`, V.X(mix(x, M.DX, .45)) - (small ? 20 : 40), V.Y(M.B * .45) + (small ? 15 : 22), fs, {al: 'right', c: SEA}); pen.chip(g, `${num(q.t1, 1)}초`, V.X(x * .5) + (small ? 14 : 28), V.Y(-M.A * .5) - (small ? 14 : 26), fs, {al: 'left', c: SANDT}); return;
      }
      if (ui.nudge) {
        /* 들어가는 곳을 크게 본 그림 */
        shore(g, m, V); two(g, V, 36); hero(g, V, spot(36, 0), 0, '#d8392b'); lost(g, V, t); const q = V.q, d = still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [7, 1], [7.8, 0]]), U = small ? 52 : 112, ox = q.x + q.w * .5, oy = q.y + q.h * .5, e = [ox + U * d, oy], u1 = [r.s1, sqrt(1 - r.s1 ** 2)], u2 = [r.s2, sqrt(1 - r.s2 ** 2)], lw = small ? 3 : 4.6, hot = ease((d - .15) / .5);
        const cx = V.X(36), cy = V.Y(0), cr = small ? 13 : 22; pen.line(g, [[cx, cy - cr], [q.x + 6, q.y + 14]], 'rgba(90,104,118,.5)', 1.3); pen.line(g, [[cx, cy + cr], [q.x + 6, q.y + q.h - 14]], 'rgba(90,104,118,.5)', 1.3); g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.strokeStyle = '#5b6875'; g.lineWidth = 2; g.stroke();
        card(g, q.x, q.y, q.w, q.h, V.r); clip(g, q.x, q.y, q.w, q.h, V.r, () => {
          pen.fade(g, q.x, q.y, q.w, oy - q.y, '#f8eed6', '#f2e0b8'); pen.fade(g, q.x, oy, q.w, q.y + q.h - oy, '#c3dff3', '#8fbfe2'); pen.line(g, [[q.x, oy], [q.x + q.w, oy]], '#fff', 3); const F = 900;
          pen.line(g, [[ox - u1[0] * F, oy - u1[1] * F], [ox, oy], [ox + u2[0] * F, oy + u2[1] * F]], 'rgba(90,104,118,.55)', lw, [8, 6]); pen.line(g, [[e[0] - u1[0] * F, e[1] - u1[1] * F], e], SAND, lw); pen.line(g, [e, [e[0] + u2[0] * F, e[1] + u2[1] * F]], SEA, lw);
          if (d > .05) { const f = [e[0] - u1[0] * U * d * r.s1, e[1] - u1[1] * U * d * r.s1], k = [ox + u2[0] * U * d * r.s2, oy + u2[1] * U * d * r.s2]; g.save(); g.globalAlpha = hot; pen.line(g, [[ox, oy], f], 'rgba(60,72,84,.8)', 1.5, [4, 3]); pen.line(g, [e, k], 'rgba(60,72,84,.8)', 1.5, [4, 3]); pen.line(g, [f, e], '#fff', lw * 2.8); pen.line(g, [f, e], SANDT, lw * 1.9); pen.line(g, [[ox, oy], k], '#fff', lw * 2.8); pen.line(g, [[ox, oy], k], SEA, lw * 1.9); g.restore(); }
          pen.dot(g, ox, oy, small ? 4.5 : 7, '#fff'); pen.dot(g, ox, oy, small ? 3 : 4.8, GREY); pen.dot(g, ...e, small ? 6 : 9, '#fff'); pen.dot(g, ...e, small ? 4.4 : 6.6, WAY);
        });
        const X = q.x + (small ? 9 : 18), px = small ? 13 : 17; pen.text(g, small ? '모래 길 +0.92 m' : '모래 길이 0.92 m 길어져요', X, q.y + (small ? 15 : 28), px, {al: 'left', c: SANDT, w: 600}); pen.text(g, small ? '÷ 6 = +0.15초' : '0.92 ÷ 6 = 0.15초 더 걸려요', X, q.y + (small ? 32 : 53), px, {al: 'left', c: SANDT, w: 600});
        pen.text(g, small ? '물길 −0.31 m' : '물길이 0.31 m 짧아져요', X, q.y + q.h - (small ? 32 : 53), px, {al: 'left', c: SEA, w: 600}); pen.text(g, small ? '÷ 2 = −0.15초' : '0.31 ÷ 2 = 0.15초 덜 걸려요', X, q.y + q.h - (small ? 15 : 28), px, {al: 'left', c: SEA, w: 600}); if (d > .6) pen.text(g, '1 m', (ox + e[0]) / 2, oy + (small ? 25 : 48), small ? 13 : 16, {c: WAY, w: 700}); return;
      }
      if (ui.glass) {
        const B = M.best(V1, 4), x = still ? B : key(t, [[0, B], [.6, B], [2, 8], [2.4, 8], [4, B], [10.6, B]]), q = still ? 1 : key(t, [[0, 1], [.01, 0], [4.4, 0], [5.8, 1], [10.1, 1], [10.6, 0]]) * (t % 10.6 < .01 ? 0 : 1), k = M.rescue(x, V1, 4); shore(g, m, V, q);
        g.save(); g.globalAlpha = max(0, 1 - 2 * q); names(g, m, V, undefined, '물: 1초에 4 m'); g.restore(); g.save(); g.globalAlpha = max(0, 2 * q - 1); pen.text(g, '공기', V.b.x + V.b.w - 16, V.b.y + (small ? 15 : 24), fs, {al: 'right', c: SANDT, w: 600}); pen.text(g, small ? '유리' : '유리: 빛이 1.5배 느려요', V.b.x + 16, V.b.y + V.b.h - (small ? 15 : 24), fs, {al: 'left', c: SEA, w: 600}); g.restore();
        two(g, V, x, {a: 1 - q}); if (q > 0) { two(g, V, x, {c: LIT, w: 5, a: q}); const T = 3; if (!still) for (let i = 0; i < 6; i++) { const p = spot(x, ((t / T + i / 6) % 1) * k.t, 4); g.save(); g.globalAlpha = q; pen.dot(g, V.X(p.x), V.Y(p.y), 5.5 * V.z, '#fff6cf'); g.restore(); } }
        g.save(); g.globalAlpha = 1 - q; hero(g, V, spot(x, 0), 0, '#d8392b'); lost(g, V, t); g.restore(); if (q > 0) { g.save(); g.globalAlpha = q; for (const [X, Y] of [road(V, x)[0], road(V, x)[2]]) { pen.dot(g, X, Y, 8 * V.z, '#fff'); pen.dot(g, X, Y, 5.6 * V.z, LIT); } g.restore(); }
        this.angles(g, m, V, x, 4); gate(g, V, x); this.pair(g, m, V, k.k1, k.k2, .25, {name: small ? 'sin θ ÷ v' : 'sin θ를 빠르기로 나눈 값', a: small ? 'θ₁' : 'sin θ₁/v₁', b: small ? 'θ₂' : 'sin θ₂/v₂', same: 1, d: 3}); return;
      }
      if (ui.floor) {
        const T = 4.6, u = still ? 9 : t % (2 * T), grp = still ? 0 : floor(u / T), x0 = grp ? 16 : 36, L = [-4, -2, 0, 2, 4], tm = (still ? 9 : u % T) * 8.4, cols = ['#7a5aa8', '#a03a94', '#c23a7a', '#a03a94', '#7a5aa8']; shore(g, m, V); names(g, m, V);
        for (const d of L) two(g, V, x0 + d, {c: grp ? GREY : TIME, w: 2.6, a: .8}); lost(g, V, t); hero(g, V, spot(36, 0), 0, '#d8392b', 1); if (!still) for (let i = 0; i < 5; i++) { const p = spot(x0 + L[i], tm); if (!p.end) { pen.dot(g, V.X(p.x), V.Y(p.y), 8 * V.z, '#fff'); pen.dot(g, V.X(p.x), V.Y(p.y), 5.8 * V.z, cols[i]); } }
        const D = dial(g, m, V, {x: x0, v2: 2}, {big: 0, name: small ? '도착한 때' : '이웃한 다섯 길의 도착'}); const a = M.rescue(x0 - 4).t, b = M.rescue(x0 + 4).t, lo = min(a, b, M.rescue(x0).t), hi = max(a, b), yl = D.b.x + (small ? 8 : 14); pen.box(g, yl, D.Y(hi) - 2, D.b.w - (small ? 16 : 28), D.Y(lo) - D.Y(hi) + 4, 2, 'rgba(160,58,148,.14)');
        pen.line(g, Array.from({length: 33}, (_, i) => { const x = x0 - 4 + i / 4; return [D.X(x), D.Y(M.rescue(x).t)]; }), grp ? '#56626d' : TIME, small ? 5 : 8); for (let i = 0; i < 5; i++) { const x = x0 + L[i], q = M.rescue(x).t, on = tm >= q; pen.dot(g, D.X(x), D.Y(q), small ? 4.4 : 7, '#fff'); pen.dot(g, D.X(x), D.Y(q), small ? 3 : 5, on ? cols[i] : '#c5ced6'); }
        pen.text(g, grp ? '2초에 걸쳐' : small ? '0.15초 안에' : '0.15초 안에 함께', D.b.x + D.b.w / 2, D.b.y + (small ? 32 : 56), small ? 15 : 22, {halo: 0, c: grp ? '#56626d' : TIME, w: 700}); if (!still) quick(g, m, V, 8); return;
      }
      if (ui.free || ui.aim) {
        const ask = ui.aim === 1, run = ui.aim === 2, z = run ? r.t / 2.8 : 5, T = r.t / z + 1, u = run ? min(c, 2.8) : still ? r.t1 * .55 / z : t % T, B = M.best(V1, s.v2); shore(g, m, V); names(g, m, V); two(g, V, s.x); this.angles(g, m, V, s.x, s.v2); lost(g, V, t);
        const p = spot(s.x, ask ? 0 : u * z, s.v2); if (!p.end) hero(g, V, p, t, '#d8392b'); if (!still && !ask) quick(g, m, V, 5); if (ui.free || ask) for (const k of this.knobs(m)) pen.knob(g, k.x, k.y, WAY, 'x', m.hot === 'x' || m.hold === 'x', small ? 11 : 14); else gate(g, V, s.x);
        if (ui.free || ui.aim === 3) { const D = dial(g, m, V, s, {d: 1}); pen.line(g, [[D.X(B), D.Y(D.lo)], [D.X(B), D.bot]], 'rgba(31,127,76,.5)', 1.5, [3, 3]); pin(g, D, s.x, r.t, WAY, small); } else this.pair(g, m, V, r.s1, r.s2, 1.15, {name: small ? '두 sin 값' : '지금 자리의 두 sin 값', a: small ? 'θ₁' : 'sin θ₁', b: small ? 'θ₂' : 'sin θ₂'}); return;
      }
      if (ui.step) {
        const two2 = ui.step === 2, d = still ? 1 : key(t, [[0, 0], [.8, 0], [2, 1], [4.4, 1], [5.2, 0]]); shore(g, m, V); names(g, m, V); two(g, V, 20, {a: .45, w: 3}); two(g, V, 20 + d); this.angles(g, m, V, 20 + d, 2); hero(g, V, spot(20, 0), 0, '#d8392b'); lost(g, V, t); gate(g, V, 20 + d);
        if (two2) { const D = dial(g, m, V, {x: 20 + d, v2: 2}, {d: 2}), a = M.rescue(20), y = x => a.t + a.slope * (x - 20); pen.line(g, [[D.X(9), D.Y(y(9))], [D.X(31), D.Y(y(31))]], '#3b4854', small ? 1.6 : 2.4); pin(g, D, 20 + d, M.rescue(20 + d).t, WAY, small); } else this.pair(g, m, V, .8, .7, 1.15, {name: small ? '두 sin 값' : '20 m 자리의 두 sin 값', a: small ? 'θ₁' : 'sin θ₁', b: small ? 'θ₂' : 'sin θ₂'}); return;
      }
      if (ui.limit) {
        const on = ui.limit === 2, f = on ? (still ? 1 : key(t, [[0, 0], [.6, 0], [3.6, 1], [7, 1], [7.8, 0]])) : 0, v1 = 6 * 20 ** f, x = M.best(v1, 2), q = M.rescue(x, v1, 2), a = Math.asin(q.s2) * 180 / PI; shore(g, m, V); names(g, m, V, `모래: 1초에 ${round(v1)} m`); two(g, V, x); this.angles(g, m, V, x, 2); hero(g, V, spot(x, 0), 0, '#d8392b'); if (!on && !still) { const p = spot(36, (t % 5) * 5); if (!p.end) { pen.dot(g, V.X(p.x), V.Y(p.y), 7 * V.z, '#fff'); pen.dot(g, V.X(p.x), V.Y(p.y), 5 * V.z, WAY); } } lost(g, V, t); gate(g, V, x);
        const b = V.q; card(g, b.x, b.y, b.w, b.h); const px = small ? 13 : 16, l = [['모래에서', `${round(v1)} m`, SANDT], ['물에서', '2 m', SEA], ['θ₂', on ? `${num(a, 0)}°` : '?', SEA]]; l.forEach(([n, v, cc], i) => { const y = b.y + b.h * (i + .5) / 3; pen.text(g, n, b.x + b.w / 2, y - (small ? 15 : 24), px, {halo: 0, c: C.soft, w: 600}); pen.text(g, v, b.x + b.w / 2, y + (small ? 7 : 12), small ? 20 : 32, {halo: 0, c: cc, w: 700}); if (i) pen.line(g, [[b.x + 12, b.y + b.h * i / 3], [b.x + b.w - 12, b.y + b.h * i / 3]], '#e3e9ed', 1.4); });
      }
    },
  };

  /* ══ 2. 같은 시간의 렌즈 ══ */
  const AIR = C.orange, AIRT = C.orangeT, GL = C.blue, WARM = '#c9662a', YS = [6, 4, 2, 0, -2, -4, -6], LENS = {D: 4.8, n: 1.5}, NEED = {D: 3.2, n: 1.75};
  /* low: 아래에 막대를 놓을 높이 */
  const bench = (m, low = 0) => {
    const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), bot = h - (small ? 7 : 24), W = x1 - x0, H = bot - top, k = min((W - (small ? 26 : 70)) / 31.4, (H - low - (small ? 26 : 56)) / 12.6), ox = x0 + (W - 31.4 * k) / 2 + (low ? 0 : 1.3 * k), oy = top + (H - low) / 2 + (small ? 2 : 6);
    return {k, x0, x1, top, bot, W, H, low, X: v => ox + v * k, Y: v => oy - v * k, r: small ? 12 : 16, z: small ? .62 : 1};
  };
  const glassOf = (V, D, n) => { const q = M.lens(D, n), P = []; for (let y = -6; y <= 6; y += .4) P.push([V.X(q.x(y)), V.Y(y)]); for (let y = 6; y >= -6; y -= .4) P.push([V.X(2 * M.HALF - q.x(y)), V.Y(y)]); return P; };
  const glass = (g, V, D, n) => { if (D < .05) return; const P = glassOf(V, D, n), s = g.createLinearGradient(V.X(M.HALF - D / 2), 0, V.X(M.HALF + D / 2), 0); s.addColorStop(0, 'rgba(120,176,226,.5)'); s.addColorStop(.35, 'rgba(206,228,246,.55)'); s.addColorStop(1, 'rgba(94,152,210,.55)'); pen.area(g, P, s); pen.line(g, [...P, P[0]], '#4f8ac4', V.z < 1 ? 1.6 : 2.6); };
  const table = (g, V) => { card(g, V.x0, V.top, V.W, V.H, V.r, '#f6f9fc'); };
  const lamp = (g, V, t) => { const x = V.X(0), y = V.Y(0), r = 9 * V.z, s = g.createRadialGradient(x, y, 1, x, y, r * 2.8); s.addColorStop(0, 'rgba(255,214,110,.95)'); s.addColorStop(1, 'rgba(255,214,110,0)'); pen.dot(g, x, y, r * 2.8, s); pen.dot(g, x, y, r * .8, '#fff'); pen.dot(g, x, y, r * .55, LIT); };
  const goal = (g, V, hot = 0) => { const x = V.X(2 * M.HALF), y = V.Y(0), r = 9 * V.z; if (hot > 0) { const s = g.createRadialGradient(x, y, 1, x, y, r * 3.4); s.addColorStop(0, `rgba(255,190,60,${.9 * hot})`); s.addColorStop(1, 'rgba(255,190,60,0)'); pen.dot(g, x, y, r * 3.4, s); } pen.dot(g, x, y, r * .8, '#fff'); g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.strokeStyle = TIME; g.lineWidth = 3 * (V.z < 1 ? .7 : 1); g.stroke(); };
  /* 광학 거리 o 만큼 왔을 때의 자리 */
  const far = (y, o, D, n) => { const q = M.path(y, D, n), P = q.pts, a = q.air / 2, L = [a, q.glass * n, a]; let i = 0; while (i < 2 && o > L[i]) { o -= L[i]; i++; } const f = L[i] > 1e-6 ? min(1, o / L[i]) : 1; return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)]; };
  const ways = (g, V, D, n, c, w, dash) => { for (const y of YS) pen.line(g, M.path(y, D, n).pts.map(p => [V.X(p[0]), V.Y(p[1])]), c, w, dash); };
  const bullet = (g, V, p, c = LIT, k = 1) => { const r = 7.5 * (V.z < 1 ? .68 : 1) * k; pen.dot(g, V.X(p[0]), V.Y(p[1]), r, '#fff'); pen.dot(g, V.X(p[0]), V.Y(p[1]), r * .72, c); };
  const flock = (g, V, o, D, n, ys = YS) => { for (const y of ys) bullet(g, V, far(y, o, D, n)); };
  /* 길마다 공기로 바꾼 길이. o 까지만 채운다 */
  const bars = (g, m, V, D, n, o = 99, title = 1) => {
    const {small} = m, px = small ? 13 : 15, x0 = V.X(0), y0 = V.bot - V.low + (small ? 17 : 30), rh = (V.low - (small ? 23 : 44)) / 7, bh = rh * .66;
    if (title) { const t1 = small ? '공기 길 + ' : '공기로 바꾼 길이 = 공기 속 길 + ', t2 = `${trim(n, 2)} × 유리 속 길`, w1 = pen.wide(g, t1, px); pen.text(g, t1, x0, y0 - (small ? 9 : 15), px, {al: 'left', halo: 0, c: AIRT, w: 600}); pen.text(g, t2, x0 + w1, y0 - (small ? 9 : 15), px, {al: 'left', halo: 0, c: GL, w: 600}); }
    YS.forEach((y, i) => { const q = M.path(y, D, n), a = q.air / 2, L = [a, q.glass * n, a], Y = y0 + rh * (i + .5); let x = 0, left = o; pen.box(g, x0, Y - bh / 2, q.o * V.k, bh, 2, '#e6ebef'); L.forEach((l, j) => { const v = min(l, max(0, left)); if (v > 0) { g.fillStyle = j === 1 ? GL : AIR; g.fillRect(x0 + x * V.k, Y - bh / 2, v * V.k, bh); } x += l; left -= l; }); });
    const X = x0 + M.EDGE * V.k; pen.line(g, [[X, y0 - 2], [X, y0 + rh * 7 + 2]], TIME, small ? 1.6 : 2.2, [5, 4]); return {y0, rh, X};
  };
  /* 진짜 빛과 P 를 지나는 스크린 */
  const real = (g, m, V, D, n) => {
    const x = V.X(2 * M.HALF), H = []; g.save(); g.beginPath(); g.rect(V.x0 + 2, V.top + 2, V.W - 4, V.H - V.low - 4); g.clip(); for (const y of [6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6]) { const q = M.trace(y * .985, D, n); pen.line(g, q.pts.map(p => [V.X(p[0]), V.Y(p[1])]), 'rgba(224,154,18,.85)', m.small ? 1.3 : 2); if (q.hit != null) H.push(q.hit); }
    pen.box(g, x - 1, V.Y(6.2), m.small ? 4 : 7, 12.4 * V.k, 2, '#8693a0'); for (const v of H) if (abs(v) < 6.2) pen.dot(g, x, V.Y(v), m.small ? 2.6 : 4.5, '#ffb81f'); g.restore(); return max(...H.map(abs));
  };
  const caliper = (g, m, V, D, hot, grab) => { const a = V.X(M.HALF - D / 2), b = V.X(M.HALF + D / 2), y = V.Y(-6) + (m.small ? 11 : 20); pen.span(g, a, y, b, y, GL, m.small ? 2 : 3, m.small ? 4 : 6); pen.text(g, `${num(D, 1)} cm`, a - (m.small ? 7 : 12), y, m.small ? 14 : 18, {al: 'right', c: GL, w: 700}); if (grab) pen.knob(g, b + (m.small ? 12 : 17), y, GL, 'x', hot, m.small ? 10 : 13); };
  const slow = (g, m, V) => pen.text(g, m.small ? '50억 배 느리게' : '실제보다 50억 배 느리게 본 모습', V.x0 + (m.small ? 9 : 16), V.top + (m.small ? 13 : 22), m.small ? 13 : 15, {al: 'left', c: C.soft, halo: 0});

  /* 뜨거운 땅(dir 1)과 찬 바다(dir −1) 위의 두 점 */
  const field = (g, m, dir) => {
    const {A, w, h, small, t} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), W = x1 - x0, H = h - (small ? 7 : 24) - top, L = min(W - (small ? 84 : 190), H * 1.42), xa = x0 + (W - L) / 2, y0 = top + H * (dir > 0 ? .27 : .5), yg = y0 + L * (dir > 0 ? .28 : .15) + (small ? 13 : 28), z = small ? .6 : 1, r = small ? 12 : 16;
    card(g, x0, top, W, H, r); clip(g, x0, top, W, H, r, () => {
      if (dir > 0) pen.fade(g, x0, top, W, yg - top, '#cfe4f5', '#e6eff5', '#fbe3cd', '#f8c7a0'); else pen.fade(g, x0, top, W, yg - top, '#fbe9d6', '#eef2f4', '#c3dcf1', '#a3c8e8');
      if (dir > 0) { pen.fade(g, x0, yg, W, top + H - yg, '#6b727a', '#565d66'); for (let i = -1; i < 9; i++) pen.area(g, [[x0 + W * (i / 8) + 10 * z, yg + (top + H - yg) * .5], [x0 + W * (i / 8) + 62 * z, yg + (top + H - yg) * .5], [x0 + W * (i / 8) + 54 * z, yg + (top + H - yg) * .5 + 5 * z], [x0 + W * (i / 8), yg + (top + H - yg) * .5 + 5 * z]], '#f3ead2'); }
      else { pen.fade(g, x0, yg, W, top + H - yg, '#5c93c4', '#2f6699'); for (let i = 0; i < 14; i++) { const x = x0 + ((i * 83 + (still ? 0 : t * 6)) % (W + 30)) - 15, y = yg + 14 * z + (i * 37) % max(10, top + H - yg - 24 * z); pen.line(g, [[x - 10 * z, y], [x, y - 3 * z], [x + 10 * z, y]], 'rgba(255,255,255,.4)', 1.6); } }
      /* 아지랑이 */
      if (dir > 0) for (let i = 0; i < 9; i++) { const x = x0 + W * (i + .5) / 9; pen.line(g, Array.from({length: 9}, (_, j) => [x + sin(j * .9 + (still ? 0 : t * 2.2) + i) * 3.5 * z, yg - 3 - j * 4.4 * z]), 'rgba(255,255,255,.55)', 2 * z); }
    });
    const X = v => xa + v * L, Y = v => y0 - v * L * dir; return {X, Y, L, yg, z, x0, x1, top, W, H, bot: top + H, xa, y0};
  };
  const eye = (g, x, y, z) => { g.save(); g.beginPath(); g.ellipse(x + 15 * z, y, 17 * z, 11 * z, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#3b4854'; g.lineWidth = 2.4 * z; g.stroke(); g.restore(); pen.dot(g, x + 7 * z, y, 7 * z, '#5a7fa8'); pen.dot(g, x + 5 * z, y, 3.6 * z, '#1d2730'); };
  /* 불빛이 (x, y) 에 오는 가로등과 등대 */
  const post = (g, x, y, yg, z) => { pen.line(g, [[x - 26 * z, yg], [x - 26 * z, y - 12 * z]], '#4b5864', 5 * z); pen.line(g, [[x - 26 * z, y - 12 * z], [x + 3 * z, y - 12 * z]], '#4b5864', 4 * z); pen.box(g, x - 33 * z, yg - 9 * z, 14 * z, 9 * z, 2, '#3b4650'); pen.area(g, [[x - 11 * z, y - 2 * z], [x - 6 * z, y - 12 * z], [x + 6 * z, y - 12 * z], [x + 11 * z, y - 2 * z]], '#3b4650'); glow(g, x, y, z); };
  const glow = (g, x, y, z) => { const s = g.createRadialGradient(x, y, 1, x, y, 20 * z); s.addColorStop(0, 'rgba(255,205,90,.95)'); s.addColorStop(1, 'rgba(255,205,90,0)'); pen.dot(g, x, y, 20 * z, s); pen.dot(g, x, y, 6 * z, '#fff3c4'); };
  const tower = (g, x, y, yg, z, a = 1) => { const c = x - 16 * z, b = yg + 3 * z, W = v => 11 * z + 7 * z * (v - y) / max(1, b - y); g.save(); g.globalAlpha *= a; if (a === 1) { g.beginPath(); g.ellipse(c, b + 2 * z, 36 * z, 9 * z, 0, 0, 7); g.fillStyle = '#7b7266'; g.fill(); } const n = 5, y1 = y + 10 * z; for (let i = 0; i < n; i++) { const p = mix(y1, b, i / n), q = mix(y1, b, (i + 1) / n); pen.area(g, [[c - W(p), p], [c + W(p), p], [c + W(q), q], [c - W(q), q]], i % 2 ? '#fbfbf9' : '#cf4b3f'); } pen.box(g, c - 14 * z, y + 7 * z, 28 * z, 4 * z, 1, '#3b4650'); pen.box(g, c - 9 * z, y - 8 * z, 18 * z, 15 * z, 2, '#ffe9a8'); pen.area(g, [[c - 12 * z, y - 8 * z], [c, y - 19 * z], [c + 12 * z, y - 8 * z]], '#3b4650'); g.restore(); if (a === 1) glow(g, x, y, z * .8); };
  const TB = {}, tb = s => TB[s] || (TB[s] = M.run(s)), onway = (s, T) => { const P = tb(s); let i = 0; while (i < P.length - 1 && P[i + 1][2] < T) i++; const a = P[i], b = P[min(P.length - 1, i + 1)], f = b[2] > a[2] ? clamp((T - a[2]) / (b[2] - a[2]), 0, 1) : 1; return [mix(a[0], b[0], f), mix(a[1], b[1], f), T >= P[P.length - 1][2]]; };
  const bow = (F, s) => Array.from({length: 61}, (_, i) => [F.X(i / 60), F.Y(-4 * s * i / 60 * (1 - i / 60))]);

  /* 거울과 두 점 */
  const hall = (g, m, kind, x, o = {}) => {
    const {A, w, h, small} = m, pw = small ? 128 : 280, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), H = h - (small ? 7 : 24) - top, gap = small ? 7 : 16, W = x1 - x0 - pw - gap, k = min(W / 21, (H - (small ? 44 : 90)) / 6.6), cx = x0 + W / 2, oy = top + H / 2 + 3.1 * k + (small ? 6 : 10), X = v => cx + v * k, Y = v => oy - v * k, z = small ? .62 : 1;
    card(g, x0, top, W, H, small ? 12 : 16, '#f6f9fc'); const P = []; for (let i = -84; i <= 84; i++) { const a = i / 10; if (M.mirror(a, kind) > -.2) P.push([X(a), Y(M.mirror(a, kind))]); }
    clip(g, x0, top, W, H, small ? 12 : 16, () => { const q = (small ? 5 : 9); pen.line(g, P.map(p => [p[0], p[1] - q * .5]), '#a9b7c4', q * 1.3); pen.line(g, P.map(p => [p[0], p[1] + 1]), '#5f7f9f', small ? 2 : 3.2); });
    const at = [X(x), Y(M.mirror(x, kind)) + (small ? 2 : 3)], on = abs(x) < .04; for (const q of o.many || [x]) { const a = [X(q), Y(M.mirror(q, kind)) + (small ? 2 : 3)]; pen.line(g, [[X(-M.C), Y(0)], a, [X(M.C), Y(0)]], on || o.many ? LIT : '#8b97a2', small ? 2.4 : 3.8, on || o.many ? undefined : [8, 6]); }
    for (const [v, c] of [[-M.C, LIT], [M.C, TIME]]) { pen.dot(g, X(v), Y(0), 10 * z, '#fff'); pen.dot(g, X(v), Y(0), 7 * z, c); }
    return {X, Y, z, at, b: {x: x0, y: top, w: W, h: H}, q: {x: x1 - pw, y: top, w: pw, h: H}, on};
  };
  const hill = (g, m, V, kind, x, o = {}) => {
    const {small} = m, b = V.q, L = small ? 12 : 24, top = b.y + (small ? 42 : 76), bot = b.y + b.h - (small ? 30 : 50), Xx = v => b.x + b.w / 2 + v * (b.w / 2 - L) / 7, Y = v => bot - (bot - top) * (v - 16.6) / 7; card(g, b.x, b.y, b.w, b.h); pen.text(g, '길의 길이', b.x + b.w / 2, b.y + (small ? 13 : 24), small ? 13 : 16, {halo: 0, c: TIME, w: 600}); pen.line(g, [[b.x + L, bot], [b.x + b.w - L, bot]], '#8b97a2', 1.8); pen.text(g, small ? '반사하는 자리' : '거울에서 반사하는 자리', b.x + b.w / 2, b.y + b.h - (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: WAY, w: 600});
    if (o.ask) { pen.text(g, '?', b.x + b.w / 2, (top + bot) / 2, small ? 34 : 60, {halo: 0, c: C.mute, w: 700}); return; }
    pen.line(g, Array.from({length: 57}, (_, i) => { const v = -7 + i / 4; return [Xx(v), Y(M.bounce(v, kind))]; }), TIME, small ? 3 : 4.6); const y = Y(M.bounce(0, kind)); pen.line(g, [[Xx(-2.6), y], [Xx(2.6), y]], '#3b4854', small ? 1.4 : 2); const q = Y(M.bounce(x, kind)); pen.dot(g, Xx(x), q, small ? 6 : 9, '#fff'); pen.dot(g, Xx(x), q, small ? 4.4 : 6.8, WAY);
    pen.text(g, kind === 0 ? (small ? '가운데가 짧다' : '가운데가 가장 짧아요') : kind === 1 ? (small ? '모두 같다' : '어디든 똑같아요') : small ? '가운데가 길다' : '가운데가 가장 길어요', b.x + b.w / 2, b.y + (small ? 31 : 52), small ? 14 : 19, {halo: 0, c: TIME, w: 700});
  };

  const lensy = {
    k: '렌즈', nick: '같은 시간의 렌즈', s: {...LENS}, b: {...LENS}, act: 'D', cols: '1.1fr 1fr 1.15fr',
    n: {
      D: {i: 1, at: [0, 0], n: '렌즈의 가운데 두께', u: 'cm', d: 1, min: 0, max: 6, step: .1, c: GL},
      n: {i: 1, at: [0, 1], n: '유리의 굴절률 n', d: 2, min: 1.4, max: 2, step: .05, x0: 1.4, c: VEL},
      e: {at: [1, .5], n: '유리 때문에 늦는 길이', u: 'cm', d: 1, c: C.green, f: s => M.delay(s.D, s.n), lo: () => 0, hi: () => 4, e: s => `(${tint(VEL, trim(s.n, 2))} − 1) × ${tint(GL, num(s.D, 1))}`},
      gap: {at: [2, .5], n: s => (M.gap(s.D, s.n) < -.5 ? '가운데 빛이 늦는 시간' : '가운데 빛이 이른 시간'), u: '피코초', c: TIME, f: s => M.gap(s.D, s.n), fmt: v => num(abs(v)), tag: () => '', e: s => `(2.4 cm − ${tint(C.green, num(M.delay(s.D, s.n), 1) + ' cm')}) ÷ 빛의 빠르기`},
    },
    l: [['D', 'e', '두꺼울수록 늦어요'], ['n', 'e', '굴절률이 클수록 늦어요'], ['e', 'gap', '2.4 cm면 딱 맞아요']],
    steps: [
      {
        k: '예상', h: '가장자리로 돌아간 빛은<br>늦게 도착할까요?', p: '한 점을 떠난 빛이 렌즈를 지나 한 점에 모여요. 가장자리로 가는 길은 31.2 cm, 가운데로 곧게 가는 길은 28.8 cm예요.',
        s: {...LENS}, show: [], lit: [], fix: 1, ui: {cone: 1}, ask: ['가장자리가 늦다', '모두 함께 도착한다', '가운데가 늦다'],
        a: {h: '어느 길로 가든<br>똑같이 도착해요', show: [], ui: {cone: 2}, p: ['가장자리 길이 2.4 cm 더 길어요. 하지만 가운데로 간 빛은 두꺼운 유리를 지나느라 느려져요. 둘이 딱 맞아떨어져요.', '맞아요. 가장자리 길은 더 길지만, 가운데로 간 빛은 두꺼운 유리를 지나느라 느려져요. 둘이 딱 맞아떨어져요.', '가운데로 간 빛이 유리에서 느려지는 것은 맞아요. 그런데 가장자리 길은 2.4 cm 더 길어요. 둘이 딱 맞아떨어져요.']},
      },
      {
        k: '없으면', h: '렌즈가 없으면 가운데 빛이<br>80피코초 먼저 도착해요', p: '길마다 빛을 하나씩 보냈다고 생각해 보세요. 가장자리 길은 2.4 cm 더 길어서 늦어요. 이 차이를 메우려면 가운데 빛을 늦춰야 해요. 1피코초는 1조분의 1초예요.',
        s: {D: 0, n: 1.5}, b: {...LENS}, show: ['gap'], lit: ['gap'], fix: 1, ui: {none: 1},
      },
      {
        k: '유리', h: '유리 4.8 cm는<br>공기 7.2 cm와 같아요', p: '유리에서는 빛이 1.5배 느려요. 유리 4.8 cm를 지나는 동안 옆의 빛은 공기에서 7.2 cm를 가요. 이렇게 공기로 바꾼 길이 <b>n × 길이</b>를 광학 거리라고 해요.',
        s: {...LENS}, show: ['e'], lit: ['D', 'n', 'e'], fix: 1, ui: {slab: 1},
      },
      {
        k: '합치기', h: '길고 얇은 길과 짧고 두꺼운<br>길의 시간이 같아요', p: '막대 일곱 개는 일곱 길을 공기로 바꾼 길이예요. 주황은 공기, 파랑은 유리에서 온 몫이에요. 모두 31.2 cm라서 빛이 함께 도착해요. 렌즈의 둥근 모양은 이 시간을 맞추는 모양이에요.',
        s: {...LENS}, fix: 1, ui: {sum: 1},
      },
      {
        k: '맞추기', h: '두께를 바꿔 모든 막대의<br>끝을 맞춰 보세요', p: '렌즈 아래의 손잡이를 끌면 두께가 바뀌어요. 노란 선은 스넬 법칙대로 꺾이는 진짜 빛이에요. 막대의 끝이 나란해질 때 빛이 어떻게 되는지 보세요.',
        s: {D: 1.5, n: 1.5}, jump: 1, b: {D: 1.5, n: 1.5}, show: ['e'], fix: ['n'], ui: {fit: 1}, need: m => m.mem.own && abs(m.s.D - 4.8) < .06,
        a: {h: '시간이 모두 같아지자<br>빛이 한 점에 모였어요', p: '굴절 법칙을 하나하나 쓰지 않아도 시간만 맞추면 빛이 모여요. 모든 길의 시간이 같으니 어느 길도 더 빠르지 않고, 빛은 그 모든 길로 가요.', show: ['e', 'gap'], ui: {fit: 2}},
      },
      {
        k: '신기루', h: '뜨거운 길 위에서는<br>휜 길이 더 빨라요', p: '먼 가로등의 불빛이에요. 뜨거운 공기에서는 빛이 아주 조금 빨라서, 땅 쪽으로 휘어 가면 길어도 먼저 도착해요. 눈에는 보라 점선 쪽에서 온 것처럼 보여서, 불빛이 길바닥에 비친 듯해요. 이것이 신기루예요.',
        s: {...LENS}, show: [], lit: [], fix: 1, ui: {heat: 1},
      },
      {
        k: '거울', h: '가장 짧지 않아도 돼요.<br>평평한 곳이면 빛이 가요', p: '평평한 거울에서는 가운데 길이 가장 짧아요. 많이 휜 거울에서는 가운데 길이 오히려 가장 길어요. 그래도 빛은 가운데에서 반사해요. 두 곡선 모두 가운데의 기울기가 0이에요. <b>δ∫n ds = 0</b>',
        s: {...LENS}, show: [], lit: [], fix: 1, ui: {bend: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = M.gap(s.D, s.n); return abs(q) < 1.7 ? '모든 길의 시간이 같아서<br>한 점에 모여요' : q > 0 ? '가운데 빛이 일러요.<br>더 뒤에서 모여요' : '가운데 빛이 늦어요.<br>더 앞에서 모여요'; }, p: '두께와 굴절률을 바꿔 보세요. (n − 1) × 두께가 2.4 cm일 때 막대의 끝이 나란해져요. 굴절률이 크면 얇은 렌즈로도 충분해요. <b>∫n ds = 일정</b>',
        s: {D: 3, n: 1.5}, b: {...LENS}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '굴절률 1.75인 유리라면<br>두께가 몇 cm여야 할까요?', p: '가장자리 길은 31.2 cm, 두 점 사이의 곧은 거리는 28.8 cm예요. 가운데 빛과 가장자리 빛이 함께 도착하도록 두께를 정하고 빛을 보내 보세요.',
            s: {D: 5.5, n: 1.75}, b: {D: 5.5, n: 1.75}, act: 'D', show: [], fix: ['n'], ui: {swap: 1}, btn: '빛 보내기', throw: m => { m.ui.swap = 2; m.mem.c = 0; return 3.6; }, after: {swap: 3},
            ok: m => abs(m.s.D - 3.2) < .06, yes: '맞았어요. 3.2 cm예요', yp: '유리가 늦추는 길이는 (1.75 − 1) × D예요. 이것이 31.2 − 28.8 = 2.4 cm와 같아야 하니 D = 2.4 ÷ 0.75 = 3.2 cm예요.',
            no: m => { m.ui.swap = 1; const v = M.delay(m.s.D, 1.75); return `유리 때문에 늦은 길이가 ${num(v, 2)} cm예요. 가장자리 길이 더 긴 만큼과 견주어 보세요.`; },
          },
          {
            h: '타원 거울의 한 초점에서<br>나온 빛은 어떻게 될까요?', p: '두 점은 타원의 두 초점이에요. 거울의 여러 곳에서 반사해 다른 초점으로 가는 길들의 길이를 견주어 보세요.',
            s: {...LENS}, b: {...LENS}, show: [], lit: [], keep: 1, fix: 1, ui: {oval: 1}, after: {oval: 2}, then: m => { m.t = 0; }, ask: ['가운데 길만 빛이 간다', '모든 길이 같아 다 모인다', '가장자리 길이 가장 짧다'], ok: 1,
            yes: '맞았어요. 모두 모여요', yp: '타원은 두 초점까지 거리의 합이 같은 점들이에요. 곡선이 어디서나 평평하니 빛은 모든 길로 가서 다른 초점에 함께 도착해요.',
            why: ['가운데만 특별하다고 본 것이에요. 타원 위의 점에서 두 초점까지 거리의 합은 어떤가요?', '', '타원은 두 점에서 잰 거리의 합으로 그려요. 줄에 연필을 걸어 타원을 그리는 모습을 떠올려 보세요.'],
          },
          {
            h: '찬 바다 위에서는<br>빛이 어떤 길로 올까요?', p: '이번에는 바다 쪽 공기가 차갑고 위쪽 공기가 따뜻해요. 먼 등대의 불빛은 어떤 길로 눈에 들어올까요?',
            s: {...LENS}, b: {...LENS}, show: [], lit: [], keep: 1, fix: 1, ui: {sea: 1}, after: {sea: 2}, then: m => { m.t = 0; }, ask: ['위로 볼록한 길', '곧은 길', '아래로 처진 길'], ok: 0,
            yes: '맞았어요. 위로 볼록해요', yp: '이번에는 위쪽이 빨라서 위로 돌아가요. 눈에는 등대가 실제보다 높이 떠 보여요. 휜 정도는 크게 과장했어요.',
            why: ['', '곧은 길은 가장 짧을 뿐이에요. 어느 쪽 공기에서 빛이 더 빠른가요?', '뜨거운 길 위의 신기루와 같다고 본 것이에요. 이번에는 빠른 공기가 어느 쪽에 있나요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {c: 0, own: 0}; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; },
    low: m => (m.small ? 92 : 168),
    knobs(m) { if (!(m.ui.fit === 1 || m.ui.free || m.ui.swap === 1)) return []; const V = bench(m, m.ui.swap ? 0 : this.low(m)); return [{id: 'D', x: V.X(M.HALF + m.s.D / 2) + (m.small ? 12 : 17), y: V.Y(-6) + (m.small ? 11 : 20), r: 40}]; },
    pull(m, id, x) { const V = bench(m, m.ui.swap ? 0 : this.low(m)); m.set({D: clamp(round(((x - (m.small ? 12 : 17) - V.X(M.HALF)) / V.k) * 20) / 10, 0, 6)}, 'D'); m.mem.own = 1; },

    draw(g, w, h, m) {
      const {ui, s, small, fs, mem} = m, t = m.t, c = mem.c || 0, {D, n} = s, E = M.EDGE; g.clearRect(0, 0, w, h);
      if (ui.cone) {
        const V = bench(m), done = ui.cone === 2, u = still ? 4.2 : done ? t % 7.4 : t % 2.9, o = u * 6; table(g, V); if (done) ways(g, V, D, n, 'rgba(224,154,18,.45)', small ? 1.6 : 2.6); else for (const y of YS) pen.line(g, M.path(y, D, n).pts.slice(0, 2).map(p => [V.X(p[0]), V.Y(p[1])]), 'rgba(224,154,18,.35)', small ? 1.5 : 2.4); glass(g, V, D, n); goal(g, V, done && !still ? ease((o - E) / 1.5) * (1 - ease((u - 6.9) / .5)) : 0); lamp(g, V, t);
        g.save(); if (!done && !still) g.globalAlpha = 1 - ease((u - 2.2) / .5); if (o < E) flock(g, V, done ? o : min(o, 11.9), D, n); g.restore(); if (!still) slow(g, m, V);
        if (done) { pen.text(g, `${num(min(o, E) / 30, 2)}나노초`, V.X(M.HALF), V.bot - (small ? 13 : 24), small ? 15 : 20, {halo: 0, c: TIME, w: 700}); } return;
      }
      if (ui.none || ui.sum) {
        const V = bench(m, this.low(m)), d = ui.none ? 0 : D, T = 8.4, u = still ? 9 : t % T, o = u * 6; table(g, V); ways(g, V, d, n, 'rgba(224,154,18,.45)', small ? 1.4 : 2.2, ui.none ? [6, 5] : undefined); glass(g, V, d, n); goal(g, V, still ? .5 : ease((o - E) / 1.5) * (1 - ease((u - T + .5) / .5))); lamp(g, V, t); if (o < E) for (const y of YS) { const a = M.path(y, d, n).o; if (o < a) bullet(g, V, far(y, o, d, n)); } if (!still) slow(g, m, V);
        const B = bars(g, m, V, d, n, still ? 99 : o * 1); if (ui.none) { const x = V.X(0) + 28.8 * V.k, y = B.y0 + B.rh * 3.5; pen.text(g, '2.4 cm', B.X + (small ? 4 : 12), y, small ? 13 : 17, {al: 'left', halo: 0, c: TIME, w: 700}); pen.line(g, [[x, y], [B.X, y]], TIME, small ? 2 : 3); } else if (!small) pen.text(g, '31.2 cm', B.X + 10, B.y0 + B.rh * 3.5, 17, {al: 'left', halo: 0, c: TIME, w: 700}); return;
      }
      if (ui.slab) {
        /* 유리 막대와 나란한 공기 길. 1초에 3 cm */
        const {A} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), H = h - (small ? 7 : 24) - top, W = x1 - x0, k = (W - (small ? 50 : 150)) / 8.4, a = x0 + (W - 8.4 * k) / 2 + .6 * k, X = v => a + v * k, y1 = top + H * .3, y2 = top + H * .68, z = small ? .7 : 1.15, T = 5.2, u = still ? 2.4 : min(2.4, t % T), o = u * 3, hh = H * .13, B = {z, X, Y: v => v}; card(g, x0, top, W, H, small ? 12 : 16, '#f6f9fc');
        pen.line(g, [[X(-.6), y1], [X(7.8), y1]], 'rgba(224,154,18,.4)', small ? 2 : 3); pen.line(g, [[X(-.6), y2], [X(7.8), y2]], 'rgba(224,154,18,.4)', small ? 2 : 3); const s1 = g.createLinearGradient(0, y1 - hh, 0, y1 + hh); s1.addColorStop(0, 'rgba(206,228,246,.8)'); s1.addColorStop(1, 'rgba(110,166,220,.6)'); pen.box(g, X(0), y1 - hh, 4.8 * k, hh * 2, 5, s1); pen.line(g, [[X(0), y1 - hh], [X(4.8), y1 - hh], [X(4.8), y1 + hh], [X(0), y1 + hh], [X(0), y1 - hh]], '#4f8ac4', small ? 1.5 : 2.4);
        /* 1초(0.1나노초)마다 남는 자국 */
        for (let i = 0; i <= 4; i++) if (o >= i * 1.8 - .01) { pen.dot(g, X(i * 1.2), y1, small ? 3 : 5, GL); pen.dot(g, X(i * 1.8), y2, small ? 3 : 5, AIR); }
        bullet(g, B, [o / 1.5, y1]); bullet(g, B, [o, y2]); pen.line(g, [[X(0), y1 - hh], [X(0), y2 + (small ? 10 : 18)]], 'rgba(90,104,118,.45)', 1.4, [4, 4]);
        pen.span(g, X(0), y1 - hh - (small ? 11 : 20), X(4.8), y1 - hh - (small ? 11 : 20), GL, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '유리 4.8 cm', X(2.4), y1 - hh - (small ? 11 : 20), small ? 14 : 18, {c: GL}); pen.span(g, X(0), y2 + (small ? 17 : 34), X(7.2), y2 + (small ? 17 : 34), AIR, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '공기 7.2 cm', X(3.6), y2 + (small ? 17 : 34), small ? 14 : 18, {c: AIRT});
        if (!still) pen.text(g, small ? '100억 배 느리게' : '실제보다 100억 배 느리게 본 모습', X(7.8), top + (small ? 13 : 24), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); pen.text(g, small ? '점 사이의 시간은 모두 같아요' : '점과 점 사이의 시간은 위아래 모두 똑같아요', X(3.6), top + H - (small ? 12 : 26), small ? 13 : 16, {halo: 0, c: C.soft}); return;
      }
      if (ui.fit || ui.free) {
        const V = bench(m, this.low(m)), ok = abs(M.gap(D, n)) < 1.7; table(g, V); real(g, m, V, D, n); glass(g, V, D, n); if (!ok) goal(g, V, 0); if (ok) { const u = still ? 9 : t % 7, o = u * 6; if (o < E) flock(g, V, o, D, n); goal(g, V, still ? .6 : .35 + .65 * ease((o - E) / 1.5) * (1 - ease((u - 6.4) / .5))); } else if (!still) { const u = t % 7, o = u * 6; for (const y of [5, 3, 1, -1, -3, -5]) { const P = M.trace(y * .985, D, n).pts, L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1]) * (i === 1 && P.length > 3 ? n : 1)); let q = o, i = 0; while (i < L.length && q > L[i]) { q -= L[i]; i++; } if (i < L.length) { const f = q / L[i], e = [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)]; if (abs(e[1]) < 6.4) bullet(g, V, e); } } }
        lamp(g, V, t); const k = this.knobs(m).length, H0 = m.hot === 'D' || m.hold === 'D'; caliper(g, m, V, D, H0, k); if (!still) slow(g, m, V); bars(g, m, V, D, n, 99, !small); return;
      }
      if (ui.swap) {
        const V = bench(m), run = ui.swap === 2, done = ui.swap === 3, u = run ? min(c, 3.5) : still ? 2.2 : done ? t % 5 : t % 1.8, o = u * 10; table(g, V); if (!still) pen.text(g, small ? '30억 배 느리게' : '실제보다 30억 배 느리게 본 모습', V.x0 + (small ? 9 : 16), V.bot - (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); if (done) real(g, m, V, D, n); else for (const [y, cc] of [[6, AIR], [0, GL]]) { const P = M.path(y, D, n).pts; pen.line(g, P.map(p => [V.X(p[0]), V.Y(p[1])]), cc, small ? 2 : 3, [8, 6]); } glass(g, V, D, n); goal(g, V, done ? .6 : 0); lamp(g, V, t); const q = done ? YS : [6, 0];
        for (const y of q) { const a = M.path(y, D, n).o; if (run || done) { if (o < a || run) bullet(g, V, far(y, min(o, a), D, n), y ? LIT : GL, y ? 1 : 1.1); } else if (!still) { g.save(); g.globalAlpha = 1 - ease((u - 1.2) / .45); bullet(g, V, far(y, min(o, 11), D, n), y ? LIT : GL); g.restore(); } }
        caliper(g, m, V, D, m.hot === 'D' || m.hold === 'D', ui.swap === 1); pen.chip(g, small ? '31.2 cm' : '가장자리 길 31.2 cm', V.X(24), V.Y(4.9), small ? 13 : 16, {c: AIRT, W: w}); pen.chip(g, small ? 'n = 1.75' : '유리의 굴절률 1.75', V.x0 + (small ? 8 : 16), V.top + (small ? 17 : 28), small ? 13 : 16, {c: VEL, al: 'left'}); return;
      }
      if (ui.heat || ui.sea) {
        const dir = ui.sea ? -1 : 1, F = field(g, m, dir), ask = ui.sea === 1, {z, L} = F, W3 = [[0, '곧은 길', '#4d5965'], [.15, '휜 길', '#c9460e'], [.28, small ? '더 휜 길' : '더 많이 휜 길', '#4d5965']], T = 7.6, u = still ? 9 : t % T, tm = u / 4.4, lw = small ? 2.2 : 3.6, px = small ? 13 : 16;
        if (dir > 0) post(g, F.X(0), F.Y(0), F.yg, z); else tower(g, F.X(0), F.Y(0), F.yg, z); eye(g, F.X(1), F.Y(0), z * 1.05);
        const note = () => pen.text(g, small ? '빠르기의 차이는 수천 배 크게 그렸어요' : `위로 갈수록 공기가 고르게 ${dir > 0 ? '차가워진다고' : '따뜻해진다고'} 보았고, 빠르기의 차이는 수천 배 크게 그렸어요`, F.x0 + (small ? 9 : 16), F.bot - (small ? 11 : 18), small ? 13 : 15, {al: 'left', c: '#fff', halo: 0});
        if (ask) { const f = still ? .5 : (t % 2.4) / 2.4; for (const q of [-.15, 0, .15]) pen.line(g, bow(F, q), 'rgba(77,89,101,.55)', lw, [8, 7]); for (const q of [-.15, 0, .15]) { const e = [f, -4 * q * f * (1 - f)]; if (f < .22) { pen.dot(g, F.X(e[0]), F.Y(e[1]), 7 * z + 1, '#fff'); pen.dot(g, F.X(e[0]), F.Y(e[1]), 5 * z + 1, LIT); } } pen.chip(g, '따뜻한 공기', F.X(.5), F.top + (small ? 16 : 30), px, {c: '#b4491c'}); pen.chip(g, '차가운 공기', F.X(.5), F.yg + (small ? 15 : 30), px, {c: SEA}); note(); return; }
        const list = dir > 0 ? W3 : W3.slice(0, 2); for (const [q, , cc] of list) { const P = bow(F, q); if (q === .15) { pen.line(g, P, 'rgba(255,255,255,.9)', lw + 4); pen.line(g, P, '#ee8a1c', lw + 1); } else pen.line(g, P, cc, lw * .7, [8, 6]); }
        /* 눈에 들어오는 방향을 거꾸로 이은 선 */
        const a = ease((tm - .96) / .12) * (still ? 1 : 1 - ease((u - T + .6) / .5)); if (a > 0) { g.save(); g.globalAlpha = a; const v = dir > 0 ? .33 : .45; pen.line(g, [[F.X(1), F.Y(0)], [F.X(1 - v), F.Y(-.6 * v)]], TIME, small ? 1.6 : 2.4, [5, 5]); if (dir < 0) tower(g, F.X(1 - v), F.Y(-.6 * v), F.Y(-.6 * v) + 62 * z, z, .5); g.restore(); }
        list.forEach(([q, nm, cc], i) => { const e = onway(q, tm), Tq = tb(q)[200][2], got = tm >= Tq; if (!got) { pen.dot(g, F.X(e[0]), F.Y(e[1]), 8.5 * z + 1, '#fff'); pen.dot(g, F.X(e[0]), F.Y(e[1]), 6 * z + 1, q === .15 ? '#ee8a1c' : cc); } const cx = F.X(dir > 0 ? .5 : .36), cy = F.Y(-q * (dir > 0 ? 1 : .92)) + (i === 0 ? -(small ? 15 : 26) * dir : -(small ? 17 : 29)); pen.chip(g, got ? `${nm} ${num(Tq, 2)}` : nm, cx, cy, px, {c: q === .15 ? '#b4491c' : cc}); });
        pen.text(g, small ? '곧은 길의 시간을 1로' : '걸린 시간은 곧은 길을 1로 둔 값', F.x1 - (small ? 9 : 16), F.top + (small ? 13 : 22), small ? 13 : 15, {al: 'right', c: C.soft, halo: 0}); note(); return;
      }
      if (ui.bend || ui.oval) {
        const T = 12, u = still ? 5 : t % T, kind = ui.oval ? 1 : u < 6 ? 0 : 2, v = u % 6, seq = [[0, 0], [.5, 0], [1.5, -5.5], [3.3, 5.5], [4.2, 0], [6, 0]], x = ui.oval ? (still ? 0 : 6.5 * sin(t * .9)) : still ? 0 : key(v, seq), ans = ui.oval === 2, V = hall(g, m, kind, x, ans ? {many: [-8, -5, -2.5, 0, 2.5, 5, 8]} : {});
        if (ans) { if (!still) { const o = (t % 4) * 7; if (o < 20) for (const q of [-8, -5, -2.5, 0, 2.5, 5, 8]) { const y = M.mirror(q, 1), a = hypot(q + M.C, y), e = o < a ? [mix(-M.C, q, o / a), y * o / a] : [mix(q, M.C, (o - a) / (20 - a)), y * (1 - (o - a) / (20 - a))]; pen.dot(g, V.X(e[0]), V.Y(e[1]), 8 * V.z, '#fff'); pen.dot(g, V.X(e[0]), V.Y(e[1]), 5.8 * V.z, LIT); } } }
        else { pen.dot(g, ...V.at, 8 * V.z, '#fff'); pen.dot(g, ...V.at, 5.8 * V.z, WAY); }
        pen.text(g, ui.oval ? '타원 거울' : kind ? '많이 휜 거울' : '평평한 거울', V.b.x + V.b.w / 2, V.b.y + V.b.h - (small ? 14 : 26), small ? 14 : 18, {halo: 0, c: '#4b6a88', w: 600}); hill(g, m, V, kind, x, {ask: ui.oval === 1});
      }
    },
  };
  Flow.add('X43-01', {parts: [guard, lensy]});
})();
